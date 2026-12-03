import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { map } from 'rxjs';

import { Activity, addDays, Milestone, ProjectRisk } from '../../core/models/enterprise-data.model';
import { canManageProjects, ProjectCommand, projectDeletionReason, projectPath, projectPriorities, riskStates, transitions } from '../../core/models/project-management.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { NotificationService } from '../../core/services/notification.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { AvatarGroupComponent } from '../../shared/ui/avatar-group/avatar-group.component';
import { ProgressComponent } from '../../shared/ui/progress/progress.component';
import { executiveOverview } from '../dashboard/executive-model';
import { allocationHoursInWindow } from '../dashboard/dashboard-metrics';

@Component({
  selector: 'nx-project-detail', standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, AvatarGroupComponent, ProgressComponent],
  templateUrl: './project-detail.component.html', styleUrls: ['./project-detail.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly repository = inject(EnterpriseDataService);
  private readonly context = toSignal(inject(WorkspaceContextService).context$);
  private readonly feedback = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly destroy = inject(DestroyRef);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly forms = inject(NonNullableFormBuilder);
  readonly data = toSignal(this.repository.data$);
  readonly id = toSignal(this.route.paramMap.pipe(map(params => params.get('projectId'))), { requireSync: true });
  readonly manage = computed(() => !!this.context() && canManageProjects(this.context()!.profile.role));
  readonly admin = computed(() => this.context()?.profile.role === 'administrator');
  readonly path = projectPath;
  readonly priorities = projectPriorities;
  readonly riskStates = riskStates;
  readonly states = transitions;
  readonly activityTypes: readonly Activity['category'][] = ['task-completed', 'task-planned', 'task-updated', 'task-comment', 'project', 'lifecycle', 'team', 'milestone', 'risk', 'financial'];
  readonly sections = [
    { id: 'project-overview', label: 'Overview' }, { id: 'project-tasks', label: 'Tasks' }, { id: 'project-milestones', label: 'Milestones' },
    { id: 'project-team', label: 'Team' }, { id: 'project-financials', label: 'Financials', manage: true },
    { id: 'project-risks', label: 'Risks' }, { id: 'project-activity', label: 'Activity' }, { id: 'project-settings', label: 'Settings', manage: true }
  ];
  readonly model = computed(() => {
    const data = this.data();
    const project = data?.projects.find(item => item.id === this.id());
    if (!data || !project) { return null; }
    const projectTasks = data.tasks.filter(item => item.projectId === project.id);
    const tasks = projectTasks.filter(item => !item.archived);
    const taskIds = new Set(projectTasks.map(item => item.id));
    const people = data.members.filter(item => project.memberIds.includes(item.id));
    const milestones = data.milestones.filter(item => item.projectId === project.id).sort((a, b) => a.target.localeCompare(b.target));
    const enabledActivity = this.manage();
    const activity = data.activity.filter(item => (item.entity.type === 'project' ? item.entity.id === project.id : taskIds.has(item.entity.id)) &&
      (enabledActivity || item.category !== 'financial')).sort((a, b) => b.timestamp.localeCompare(a.timestamp) || a.id.localeCompare(b.id));
    const rules = executiveOverview(data).risk.find(item => item.id === project.id);
    const allocationEnd = addDays(data.asOf, 6);
    return { project, tasks, milestones, activity, people, risks: (data.risks ?? []).filter(item => item.projectId === project.id),
      department: data.departments.find(item => item.id === project.departmentId)?.name,
      manager: data.members.find(item => item.id === project.managerId)?.name,
      completed: tasks.filter(item => item.status === 'completed').length,
      overdue: tasks.filter(item => item.status !== 'completed' && item.due < data.asOf).length,
      openMilestones: milestones.filter(item => item.status !== 'completed').length, asOf: data.asOf, rules,
      deletionReason: projectDeletionReason(data, project.id),
      team: people.map(person => ({ ...person, tasks: tasks.filter(item => item.assigneeId === person.id).length,
        department: data.departments.find(item => item.id === person.departmentId)?.name,
        allocated: data.allocations.filter(item => item.projectId === project.id && item.memberId === person.id)
          .reduce((sum, item) => sum + allocationHoursInWindow(item, { start: data.asOf, end: allocationEnd }), 0) })) };
  });
  readonly money = this.forms.group({ budget: [0], actualCost: [0] });
  readonly milestoneForm = this.forms.group({ title: [''], target: [''], memberId: [''] });
  readonly riskForm = this.forms.group({ title: [''], description: [''], severity: this.forms.control<ProjectRisk['severity']>('normal'),
    mitigation: [''], memberId: [''] });
  financing = false;
  milestoneEditor: string | null = null;
  riskEditor: string | null = null;
  taskQuery = '';
  taskStatus = '';
  taskOrder = 'due';
  milestoneStatus = '';
  activityType = '';
  memberQuery = '';
  error = '';
  confirming = false;

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroy)).subscribe(() => {
      this.financing = false; this.milestoneEditor = null; this.riskEditor = null; this.error = '';
    });
  }

  get tasks() {
    return (this.model()?.tasks ?? []).filter(item => (!this.taskStatus || item.status === this.taskStatus) &&
      item.title.toLowerCase().includes(this.taskQuery.trim().toLowerCase()))
      .sort((a, b) => this.taskOrder === 'title' ? a.title.localeCompare(b.title) || a.id.localeCompare(b.id) : a.due.localeCompare(b.due) || a.id.localeCompare(b.id));
  }
  get candidates() {
    const assigned = new Set(this.model()?.project.memberIds ?? []);
    const query = this.memberQuery.trim().toLowerCase();
    return (this.data()?.members ?? []).filter(item => item.active && !assigned.has(item.id) && item.name.toLowerCase().includes(query));
  }

  personName(id?: string): string {
    return this.data()?.members.find(item => item.id === id)?.name ?? 'Unassigned';
  }

  remaining(budget: number, actual: number): number {
    return Math.max(0, budget - actual);
  }

  actor(event: Activity): string {
    return event.demoActor ?? this.data()?.members.find(item => item.id === event.actorId)?.name ?? 'Unknown actor';
  }

  run(command: ProjectCommand): boolean {
    this.error = '';
    try { this.repository.execute(command); this.feedback.show('Project changes saved.', { tone: 'success' }); return true; }
    catch (error) { this.error = error instanceof Error ? error.message : 'Could not save changes.'; return false; }
  }

  openFinance(): void {
    const project = this.model()?.project;
    if (!project) { return; }
    this.money.reset({ budget: project.budget, actualCost: project.actualCost }); this.financing = true;
  }
  saveFinance(id: string): void { if (this.run({ type: 'finance', id, ...this.money.getRawValue() })) { this.financing = false; } }
  openMilestone(item?: Milestone): void {
    this.milestoneForm.reset({ title: item?.title ?? '', target: item?.target ?? '', memberId: item?.memberId ?? this.model()?.project.managerId ?? '' });
    this.milestoneEditor = item?.id ?? '';
  }
  saveMilestone(id: string): void {
    if (this.run({ type: 'milestone', id, recordId: this.milestoneEditor || undefined, input: this.milestoneForm.getRawValue() })) { this.milestoneEditor = null; }
  }
  openRisk(item?: ProjectRisk): void {
    this.riskForm.reset({ title: item?.title ?? '', description: item?.description ?? '', mitigation: item?.mitigation ?? '',
      severity: item?.severity ?? 'normal', memberId: item?.memberId ?? '' });
    this.riskEditor = item?.id ?? '';
  }
  saveRisk(id: string): void {
    if (this.run({ type: 'risk', id, recordId: this.riskEditor || undefined, input: this.riskForm.getRawValue() })) { this.riskEditor = null; }
  }
  updateTeam(member: string, add: boolean): void {
    const project = this.model()?.project;
    if (!project || !member) { return; }
    this.run({ type: 'edit', id: project.id, input: { ...project, memberIds: add ? [...project.memberIds, member] : project.memberIds.filter(id => id !== member) } });
  }

  confirm(command: ProjectCommand, title: string, description: string): void {
    if (this.confirming) { return; }
    this.confirming = true;
    const id = this.id();
    const identity = this.context()?.profile.email;
    this.confirmation.confirm({ title, description, variant: command.type === 'delete' ? 'destructive' : 'standard' })
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(accepted => {
        this.confirming = false;
        if (accepted && id === this.id() && identity === this.context()?.profile.email) {
          if (command.type === 'duplicate') {
            try { void this.router.navigate([this.path, this.repository.execute(command)]); }
            catch (error) { this.error = error instanceof Error ? error.message : 'Could not duplicate project.'; }
          } else if (this.run(command) && command.type === 'delete') { void this.router.navigateByUrl(this.path); }
        }
        this.changes.markForCheck();
      });
  }
}
