import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { Priority, TaskStatus } from '../../core/models/enterprise-data.model';
import { projectPriorities } from '../../core/models/project-management.model';
import { taskPath, taskStatuses } from '../../core/models/task-management.model';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { taskAccess } from './task-access';

@Component({
  standalone: true, imports: [CommonModule, ReactiveFormsModule, RouterModule], selector: 'nx-task-editor',
  templateUrl: './task-editor.component.html', styleUrls: ['./task-pages.component.scss'], changeDetection: ChangeDetectionStrategy.OnPush
})
export class TaskEditorComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmationService);
  private readonly notices = inject(NotificationService);
  private readonly builder = inject(NonNullableFormBuilder);
  readonly access = taskAccess();
  readonly path = taskPath;
  readonly priorities = projectPriorities;
  readonly createStatuses = taskStatuses.filter(item => item !== 'completed');
  private readonly contextStatus = this.route.snapshot.queryParamMap.get('status');
  readonly id = this.route.snapshot.paramMap.get('taskId');
  readonly task = this.access.repository.current?.tasks.find(item => item.id === this.id);
  private readonly selectedProject = this.route.snapshot.queryParamMap.get('project');
  readonly invalidProject = !!this.selectedProject && !this.task && !this.access.repository.current?.projects.some(item =>
    item.id === this.selectedProject && !item.archived && item.status !== 'completed');
  readonly form = this.builder.group({
    projectId: [this.task?.projectId ?? (this.invalidProject ? '' : this.selectedProject ?? ''), Validators.required],
    title: [this.task?.title ?? '', [Validators.required, Validators.maxLength(120)]],
    description: [this.task?.description ?? '', [Validators.required, Validators.maxLength(1600)]],
    assigneeId: this.task?.assigneeId ?? '', priority: this.builder.control<Priority>(this.task?.priority ?? 'normal'),
    start: [this.task?.start ?? this.access.repository.current?.asOf ?? '', Validators.required],
    due: [this.task?.due ?? this.access.repository.current?.asOf ?? '', Validators.required],
    estimatedHours: [this.task?.estimatedHours ?? 0, [Validators.required, Validators.min(0), Validators.max(10000)]],
    labels: this.task?.tags.join(', ') ?? '',
    status: this.builder.control<TaskStatus>(this.createStatuses.find(item => item === this.contextStatus) ?? 'planned'),
    checklist: '',
    parentId: this.task?.parentId ?? this.route.snapshot.queryParamMap.get('parent') ?? '',
    dependencyIds: this.builder.control<readonly string[]>(this.task?.dependencyIds ?? [])
  });
  saving = false;
  error = '';

  get project() { return this.access.data()?.projects.find(item => item.id === this.form.controls.projectId.value); }
  get candidates() { return this.access.data()?.tasks.filter(item => !item.archived && item.projectId === this.project?.id && item.id !== this.id) ?? []; }
  get members() { return this.access.data()?.members.filter(item => item.active && this.project?.memberIds.includes(item.id)) ?? []; }

  changeProject(): void {
    this.form.patchValue({ assigneeId: '', parentId: '', dependencyIds: [] });
  }

  predecessor(id: string, checked: boolean): void {
    const control = this.form.controls.dependencyIds;
    control.setValue(checked ? [...control.value, id] : control.value.filter(item => item !== id));
    control.markAsDirty();
  }

  canLeave() {
    return !this.form.dirty || this.confirm.confirm({ title: 'Discard task changes?', description: 'Unsaved changes will be lost.',
      confirmLabel: 'Discard changes', variant: 'destructive' });
  }

  save(): void {
    if (this.saving) { return; }
    if (this.form.invalid) { this.error = 'Check the required fields and estimated hours.'; return; }
    const { labels, status, checklist, ...values } = this.form.getRawValue();
    const input = { ...values, tags: labels.split(',').map(item => item.trim()).filter(Boolean) };
    this.saving = true;
    try {
      const id = this.access.repository.execute(this.id ? { type: 'task-edit', id: this.id, input } : { type: 'task-create', input, status, checklist: checklist.split(/\r?\n/).map(item => item.trim()).filter(Boolean) });
      this.form.markAsPristine();
      this.notices.show('Task saved.', { tone: 'success' });
      void this.router.navigate([taskPath, id]);
    } catch (error) {
      this.saving = false;
      this.error = error instanceof Error ? error.message : 'The task could not be saved.';
    }
  }
}

