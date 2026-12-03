import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, inject, ViewChild } from '@angular/core';
import { FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { Project, utcDay } from '../../core/models/enterprise-data.model';
import { projectHealth, ProjectInput, projectPath, projectPriorities, validProjectDay } from '../../core/models/project-management.model';
import { ENTERPRISE_CLOCK, EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { NotificationService } from '../../core/services/notification.service';
import { AvatarGroupComponent } from '../../shared/ui/avatar-group/avatar-group.component';

@Component({
  selector: 'nx-project-editor', standalone: true, imports: [CommonModule, ReactiveFormsModule, RouterModule, AvatarGroupComponent],
  templateUrl: './project-editor.component.html', styleUrls: ['./project-editor.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectEditorComponent {
  private readonly builder = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly repository = inject(EnterpriseDataService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly feedback = inject(NotificationService);
  readonly data = this.repository.current;
  readonly id = this.route.snapshot.paramMap.get('projectId');
  readonly project: Project | undefined = this.data?.projects.find(item => item.id === this.id);
  readonly path = projectPath;
  readonly steps = ['Identity', 'Ownership', 'Schedule', 'Budget', 'Team', 'Milestones', 'Review'];
  readonly priorities = projectPriorities;
  readonly health = projectHealth;
  readonly form = this.builder.group({
    name: [this.project?.name ?? '', [Validators.required, Validators.maxLength(100)]],
    description: [this.project?.description ?? '', [Validators.required, Validators.maxLength(1200)]],
    code: [this.project?.code ?? '', [Validators.required, Validators.pattern(/^[a-z0-9-]{2,24}$/i)]],
    departmentId: [this.project?.departmentId ?? '', Validators.required],
    managerId: [this.project?.managerId ?? '', Validators.required],
    priority: [this.project?.priority ?? 'normal', Validators.required],
    health: [this.project?.health ?? 'on-track', Validators.required],
    start: [this.project?.start ?? utcDay(inject(ENTERPRISE_CLOCK)()), Validators.required],
    target: [this.project?.target ?? '', Validators.required],
    budget: [this.project?.budget ?? 0, [Validators.required, Validators.min(0), Validators.max(100000000)]],
    memberIds: this.builder.control<readonly string[]>(this.project?.memberIds ?? []),
    milestones: this.builder.array<ReturnType<ProjectEditorComponent['draft']>>([])
  });
  @ViewChild('stepHeading') private heading?: ElementRef<HTMLElement>;
  step = 0;
  error = '';
  saving = false;
  search = '';
  teamDepartment = '';
  get effectiveTeam(): readonly string[] {
    return [...new Set([...this.form.controls.memberIds.value, this.form.controls.managerId.value].filter(Boolean))];
  }
  get team() { return (this.data?.members ?? []).filter(item => this.effectiveTeam.includes(item.id)); }
  get members() { return (this.data?.members ?? []).filter(item =>
    (item.active || this.effectiveTeam.includes(item.id)) && (!this.teamDepartment || item.departmentId === this.teamDepartment) &&
    item.name.toLowerCase().includes(this.search.trim().toLowerCase())); }
  get managers() { return (this.data?.members ?? []).filter(item => item.active && item.departmentId === this.form.controls.departmentId.value); }
  get cancelPath(): string[] { return this.id ? [this.path, this.id] : [this.path]; }

  private draft(): FormGroup<{ title: FormControl<string>; target: FormControl<string>; memberId: FormControl<string> }> { return this.builder.group({ title: ['', Validators.required], target: ['', Validators.required],
    memberId: [this.form.controls.managerId.value, Validators.required] }); }

  changeDepartment(): void {
    if (!this.managers.some(item => item.id === this.form.controls.managerId.value)) { this.form.controls.managerId.setValue(''); }
  }

  toggleMember(id: string): void {
    const control = this.form.controls.memberIds;
    control.setValue(control.value.includes(id) ? control.value.filter(item => item !== id) : [...control.value, id]);
    control.markAsDirty();
  }

  addMilestone(): void { this.form.controls.milestones.push(this.draft()); this.form.markAsDirty(); }
  removeMilestone(index: number): void { this.form.controls.milestones.removeAt(index); this.form.markAsDirty(); }

  previous(): void {
    if (this.step > 0) { this.step--; this.error = ''; this.heading?.nativeElement.focus(); }
  }

  next(): void {
    if (this.step === this.steps.length - 1) { this.save(); return; }
    const value = this.form.getRawValue();
    const problems = [
      !value.name.trim() || !value.description.trim() || this.form.controls.name.invalid || this.form.controls.description.invalid || this.form.controls.code.invalid ||
        this.data?.projects.some(item => item.id !== this.id && item.code.toLowerCase() === value.code.trim().toLowerCase())
        ? 'Enter a name, description, and unique project code.' : '',
      !value.departmentId || !this.managers.some(item => item.id === value.managerId) ? 'Select a department and its project manager.' : '',
      !validProjectDay(value.start) || !validProjectDay(value.target) || value.start > value.target ? 'Enter a valid start and target in chronological order.' : '',
      this.form.controls.budget.invalid || !Number.isFinite(value.budget) || Math.abs(value.budget * 100 - Math.round(value.budget * 100)) > .00001
        ? 'Enter a nonnegative budget with at most two decimals.' : '',
      '',
      value.milestones.some(item => !item.title.trim() || item.title.length > 120 || !validProjectDay(item.target) ||
        item.target < value.start || item.target > value.target || !this.effectiveTeam.includes(item.memberId))
        ? 'Each milestone needs a title, a target within the schedule and an assigned owner.' : ''
    ];
    this.error = problems[this.step] ?? '';
    if (this.error) { return; }
    this.step++;
    this.heading?.nativeElement.focus();
  }

  canLeave() {
    return !this.form.dirty || this.confirmation.confirm({ title: 'Discard project changes?', description: 'Unsaved changes will be lost.',
      confirmLabel: 'Discard changes', variant: 'destructive' });
  }

  private save(): void {
    if (this.saving) { return; }
    this.saving = true;
    const { milestones, ...rest } = this.form.getRawValue();
    const input: ProjectInput = { ...rest, memberIds: this.effectiveTeam };
    try {
      const id = this.repository.execute(this.id ? { type: 'edit', id: this.id, input } : { type: 'create', input, milestones });
      this.form.markAsPristine();
      this.feedback.show(this.id ? 'Project updated.' : 'Project created.', { tone: 'success' });
      void this.router.navigate([this.path, id]);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Project could not be saved.';
      this.saving = false;
    }
  }
}
