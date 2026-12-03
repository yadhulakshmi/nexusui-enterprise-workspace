import { CommonModule, DOCUMENT } from '@angular/common';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, effect, inject, Injector, signal } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { Task, TaskStatus } from '../../core/models/enterprise-data.model';
import { projectPriorities } from '../../core/models/project-management.model';
import { blockers, taskPath, taskStatuses, taskTransitions } from '../../core/models/task-management.model';
import { AvatarComponent } from '../../shared/ui/avatar/avatar.component';
import { taskAccess } from './task-access';

interface Column { id: string; status: TaskStatus; laneId: string; tasks: readonly Task[]; }
const limits: Readonly<Partial<Record<TaskStatus, number>>> = { active: 8, blocked: 4 };

@Component({
  standalone: true, selector: 'nx-kanban', imports: [CommonModule, RouterModule, DragDropModule, AvatarComponent],
  templateUrl: './kanban.component.html', styleUrls: ['./kanban.component.scss'], changeDetection: ChangeDetectionStrategy.OnPush
})
export class KanbanComponent {
  readonly access = taskAccess();
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly route = inject(ActivatedRoute);
  readonly path = taskPath;
  readonly transitions = taskTransitions;
  readonly priorities = projectPriorities;
  readonly limits = limits;
  readonly grouping = signal('none');
  private readonly routeProject = this.route.snapshot.queryParamMap.get('project') ?? '';
  readonly project = signal(this.routeProject);
  readonly assignee = signal('');
  readonly department = signal('');
  readonly priority = signal('');
  readonly query = signal('');
  readonly error = signal('');
  readonly status = signal('');
  readonly projects = computed(() => this.access.data()?.projects.filter(item => !item.archived) ?? []);
  readonly people = computed(() => this.access.data()?.members ?? []);
  readonly editableProjects = computed(() => new Set(this.projects().filter(item => item.status !== 'completed').map(item => item.id)));
  readonly lanes = computed(() => {
    const projects = this.projects();
    const people = this.people();
    const valid = new Set(projects.filter(project => !this.department() || project.departmentId === this.department()).map(project => project.id));
    const selected = projects.some(project => project.id === this.project());
    const search = this.query().trim().toLowerCase();
    const tasks = (this.access.data()?.tasks ?? []).filter(item => !item.archived && valid.has(item.projectId) &&
      (!selected || item.projectId === this.project()) && (!this.assignee() || item.assigneeId === this.assignee()) &&
      (!this.priority() || item.priority === this.priority()) && (!search || (item.title + ' ' + item.id + ' ' + item.tags.join(' ')).toLowerCase().includes(search)));
    const lanes = this.grouping() === 'assignee' ? [...people, { id: '', name: 'Unassigned' }] :
      this.grouping() === 'project' ? projects : [{ id: 'all', name: 'All tasks' }];
    return lanes.map((lane, index) => {
      const rows = this.grouping() === 'none' ? tasks : tasks.filter(item =>
        (this.grouping() === 'assignee' ? item.assigneeId : item.projectId) === lane.id);
      return { id: lane.id, name: lane.name, connections: taskStatuses.map(state => 'lane-' + index + '-' + state), columns: taskStatuses.map((status): Column =>
        ({ id: 'lane-' + index + '-' + status, status, laneId: lane.id, tasks: rows.filter(item => item.status === status) })) };
    }).filter(item => item.columns.some(column => column.tasks.length) || this.grouping() === 'none');
  });
  private identity = '';

  constructor() {
    effect(() => {
      const identity = this.access.context()?.profile.email ?? '';
      if (identity === this.identity) { return; }
      this.identity = identity;
      this.grouping.set('none');
      try {
        const saved = JSON.parse(this.document.defaultView?.localStorage.getItem(this.preferenceKey()) ?? 'null');
        if (saved?.grouping === 'assignee' || saved?.grouping === 'project') { this.grouping.set(saved.grouping); }
        const project = this.routeProject || saved?.project;
        this.project.set(this.projects().some(item => item.id === project) ? project : '');
      } catch { this.error.set('The saved board view is unavailable.'); }
    }, { allowSignalWrites: true });
  }
  private preferenceKey(): string { return 'nexusui.kanban.v1.' + this.identity.toLowerCase(); }
  group(value: string): void {
    if (!['none', 'assignee', 'project'].includes(value)) { return; }
    this.grouping.set(value);
    this.saveView();
  }
  selectProject(value: string): void { this.project.set(value); this.saveView(); }
  private saveView(): void {
    try { this.document.defaultView?.localStorage.setItem(this.preferenceKey(), JSON.stringify({ grouping: this.grouping(), project: this.project() })); }
    catch { this.error.set('The board view could not be saved in this browser.'); }
  }
  person(id: string) { return this.people().find(person => person.id === id); }
  projectName(id: string): string { return this.projects().find(project => project.id === id)?.name ?? 'Project unavailable'; }
  checklist(task: Task): string {
    const items = task.checklist ?? [];
    return items.length ? items.filter(item => item.done).length + '/' + items.length + ' checklist items' : '';
  }
  trackLane(_index: number, item: { id: string }): string { return item.id; }
  trackColumn(_index: number, item: Column): string { return item.id; }
  canMove(task: Task): boolean { return this.access.manage() && this.editableProjects().has(task.projectId); }
  isBlocked(task: Task): boolean { return blockers(task, this.access.data()?.tasks ?? []).length > 0; }
  track(_index: number, task: Task): string { return task.id; }

  move(task: Task, status: TaskStatus, beforeId?: string, toEnd = false, focus = false): void {
    if (!this.canMove(task)) { return; }
    this.error.set('');
    this.status.set('');
    try {
      this.access.repository.execute({ type: 'task-move', id: task.id, status, beforeId, toEnd });
      this.status.set(task.title + ' saved in ' + status + '.');
      if (focus) { afterNextRender(() => this.document.getElementById('board-task-' + task.id)?.focus(), { injector: this.injector }); }
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'The board move could not be saved.'); }
  }
  shift(column: Column, task: Task, offset: number): void {
    const index = column.tasks.findIndex(item => item.id === task.id);
    const others = column.tasks.filter(item => item !== task);
    const next = index + offset;
    if (next >= 0 && next < column.tasks.length) { this.move(task, column.status, others[next]?.id, true, true); }
  }
  drop(event: CdkDragDrop<Column, Column, Task>): void {
    const source = event.previousContainer.data;
    const destination = event.container.data;
    if (source.laneId !== destination.laneId || (source === destination && event.previousIndex === event.currentIndex)) { return; }
    const task = event.item.data;
    const ordered = destination.tasks.filter(item => item.id !== task.id);
    this.move(task, destination.status, ordered[event.currentIndex]?.id, true);
  }
}

