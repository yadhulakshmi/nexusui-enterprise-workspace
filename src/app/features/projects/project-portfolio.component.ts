import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterModule } from '@angular/router';

import { addDays, EnterpriseData, Project } from '../../core/models/enterprise-data.model';
import { canManageProjects, projectHealth, projectPath, projectPriorities, projectStatuses } from '../../core/models/project-management.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';
import { AvatarGroupComponent } from '../../shared/ui/avatar-group/avatar-group.component';
import { ProgressComponent } from '../../shared/ui/progress/progress.component';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';

interface PortfolioFilter { query: string; departmentId: string; managerId: string; status: string; health: string; priority: string; from: string; through: string; archive: string; }
const defaults: PortfolioFilter = { query: '', departmentId: '', managerId: '', status: '', health: '', priority: '', from: '', through: '', archive: 'current' };
type Order = 'name' | 'code' | 'target' | 'progress' | 'status';

export function portfolioRecords(data: EnterpriseData, filters: PortfolioFilter, order: Order, descending = false): readonly Project[] {
  const query = filters.query.trim().toLowerCase();
  return data.projects.filter(item => (filters.archive === 'all' || !!item.archived === (filters.archive === 'archived')) &&
    (!query || [item.name, item.code, item.id, item.description].join(' ').toLowerCase().includes(query)) &&
    (!filters.departmentId || item.departmentId === filters.departmentId) && (!filters.managerId || item.managerId === filters.managerId) &&
    (!filters.status || item.status === filters.status) && (!filters.health || item.health === filters.health) &&
    (!filters.priority || item.priority === filters.priority) &&
    (!filters.from || item.target >= filters.from) && (!filters.through || item.target <= filters.through))
    .sort((a, b) => (order === 'progress' ? a.progress - b.progress : String(a[order]).localeCompare(String(b[order]))) *
      (descending ? -1 : 1) || a.id.localeCompare(b.id));
}

@Component({
  selector: 'nx-project-portfolio', standalone: true, imports: [CommonModule, RouterModule, AvatarGroupComponent, ProgressComponent],
  templateUrl: './project-portfolio.component.html', styleUrls: ['./project-portfolio.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectPortfolioComponent {
  readonly repository = inject(EnterpriseDataService);
  private readonly contexts = inject(WorkspaceContextService);
  private readonly document = inject(DOCUMENT);
  private readonly confirmation = inject(ConfirmationService);
  private readonly destroy = inject(DestroyRef);
  private readonly router = inject(Router);
  readonly snapshot = toSignal(this.repository.data$);
  private readonly context = toSignal(this.contexts.context$);
  readonly manage = computed(() => !!this.context() && canManageProjects(this.context()!.profile.role));
  readonly filter = signal(defaults);
  readonly order = signal<Order>('name');
  readonly descending = signal(false);
  readonly page = signal(0);
  readonly pageSize = signal(8);
  readonly path = projectPath;
  readonly statuses = projectStatuses;
  readonly priorities = projectPriorities;
  readonly health = projectHealth;
  readonly sorts: readonly Order[] = ['name', 'code', 'target', 'progress', 'status'];
  readonly result = computed(() => {
    const data = this.snapshot();
    return data ? portfolioRecords(data, this.filter(), this.order(), this.descending()) : [];
  });
  readonly visible = computed(() => {
    const data = this.snapshot();
    const index = this.currentPage() * this.pageSize();
    return data ? this.result().slice(index, index + this.pageSize()).map(project => ({
      project, department: data.departments.find(item => item.id === project.departmentId)?.name,
      manager: data.members.find(item => item.id === project.managerId)?.name,
      team: data.members.filter(item => project.memberIds.includes(item.id)),
      open: data.tasks.filter(item => item.projectId === project.id && !item.archived && item.status !== 'completed').length,
      milestones: data.milestones.filter(item => item.projectId === project.id && item.status !== 'completed').length
    })) : [];
  });
  readonly summary = computed(() => {
    const data = this.snapshot();
    const source = data?.projects ?? [];
    const live = source.filter(project => !project.archived);
    return { total: live.length, active: live.filter(project => project.status === 'active').length,
      completed: live.filter(project => project.status === 'completed').length, risk: live.filter(project => project.health === 'at-risk').length,
      archived: source.length - live.length, due: data ? live.filter(project => project.target >= data.asOf && project.target <= addDays(data.asOf, 13)).length : 0,
      milestones: (data?.milestones ?? []).filter(item =>
        item.status !== 'completed' && live.some(project => project.id === item.projectId)).length };
  });
  readonly chips = computed(() => {
    const data = this.snapshot();
    return (Object.keys(defaults) as (keyof PortfolioFilter)[]).filter(key => this.filter()[key] !== defaults[key]).map(key => ({
      key, label: (key === 'departmentId' ? data?.departments.find(item => item.id === this.filter()[key])?.name :
        key === 'managerId' ? data?.members.find(item => item.id === this.filter()[key])?.name : this.filter()[key]) ?? this.filter()[key]
    }));
  });
  readonly invalidRange = computed(() => !!this.filter().from && !!this.filter().through && this.filter().from > this.filter().through);
  readonly lastPage = computed(() => Math.max(0, Math.ceil(this.result().length / this.pageSize()) - 1));
  readonly currentPage = computed(() => Math.min(this.page(), this.lastPage()));
  view: 'grid' | 'table' = 'grid';
  readonly message = signal('');
  private confirming = false;
  constructor() {
    try { if (this.document.defaultView?.localStorage.getItem(this.viewKey()) === 'table') { this.view = 'table'; } } catch { }
  }
  viewMode(mode: 'grid' | 'table'): void {
    this.view = mode;
    try { this.document.defaultView?.localStorage.setItem(this.viewKey(), mode); } catch { }
  }
  private viewKey(): string { return 'nexusui.project-view.' + (this.context()?.profile.email.toLowerCase() ?? 'demo'); }
  set(key: keyof PortfolioFilter, value: string): void { this.filter.update(current => ({ ...current, [key]: value })); this.page.set(0); }
  nextDeadlines(): void {
    const today = this.snapshot()?.asOf;
    if (!today) { return; }
    this.filter.set({ ...defaults, from: today, through: addDays(today, 13) });
    this.page.set(0);
  }
  reset(): void { this.filter.set(defaults); this.page.set(0); }
  clear(key: keyof PortfolioFilter): void { this.set(key, defaults[key]); }
  trackRecord(_index: number, item: { project: Project }): string { return item.project.id; }
  sort(value: string): void {
    const key = this.sorts.find(item => item === value);
    if (!key) { return; }
    this.descending.set(this.order() === key && !this.descending());
    this.order.set(key); this.page.set(0);
  }
  duplicate(id: string): void {
    if (this.confirming) { return; }
    this.confirming = true;
    const identity = this.context()?.profile.email;
    this.confirmation.confirm({ title: 'Duplicate project configuration?', description: 'A new planned project will copy ownership, schedule and planned budget. Tasks, milestones, costs and history stay with the original.' })
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(confirmed => {
        this.confirming = false;
        if (!confirmed || identity !== this.context()?.profile.email) { return; }
        try { void this.router.navigate([this.path, this.repository.execute({ type: 'duplicate', id })]); }
        catch (error) { this.message.set(error instanceof Error ? error.message : 'Unable to duplicate project.'); }
      });
  }
}
