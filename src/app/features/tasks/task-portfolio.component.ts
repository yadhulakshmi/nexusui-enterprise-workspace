import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { addDays, Task } from '../../core/models/enterprise-data.model';
import { projectPriorities } from '../../core/models/project-management.model';
import { taskPath, taskStatuses } from '../../core/models/task-management.model';
import { taskAccess } from './task-access';

interface PersonalView { member: string; stars: string[]; view: 'table' | 'list'; order: string; }
const initial = (): PersonalView => ({ member: '', stars: [], view: 'table', order: 'due' });
const dates = ['all', 'overdue', 'today', 'week', 'completed', 'recent', 'starred'];

@Component({
  standalone: true, imports: [CommonModule, RouterModule], selector: 'nx-task-portfolio',
  templateUrl: './task-portfolio.component.html', styleUrls: ['./task-pages.component.scss'], changeDetection: ChangeDetectionStrategy.OnPush
})
export class TaskPortfolioComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  readonly access = taskAccess();
  readonly personal = !!this.route.snapshot.data['personal'];
  readonly path = taskPath;
  readonly statuses = taskStatuses;
  readonly priorities = projectPriorities;
  readonly dateOptions = dates;
  readonly projects = computed(() => this.access.data()?.projects.filter(item => !item.archived) ?? []);
  readonly stats = computed(() => {
    const data = this.access.data();
    const member = this.policy().member;
    const tasks = data?.tasks.filter(item => !item.archived && this.projects().some(project => project.id === item.projectId) && (!this.personal || item.assigneeId === member)) ?? [];
    const open = tasks.filter(item => item.status !== 'completed');
    const today = data?.asOf ?? '';
    const week = today ? addDays(today, 6) : '';
    return { total: tasks.length, open: open.length, active: tasks.filter(item => item.status === 'active').length,
      overdue: open.filter(item => item.due < today).length, today: open.filter(item => item.due === today).length,
      upcoming: open.filter(item => item.due >= today && item.due <= week).length, completed: tasks.length - open.length,
      priorities: this.priorities.map(priority => ({ priority, count: tasks.filter(item => item.priority === priority).length })),
      projects: new Set(tasks.map(item => item.projectId)).size };
  });
  readonly people = computed(() => this.access.data()?.members.filter(item => item.active) ?? []);
  readonly policy = signal<PersonalView>(initial());
  readonly filter = signal({ query: '', project: this.route.snapshot.queryParamMap.get('project') ?? '', person: '', department: '',
    status: '', priority: '', label: '', due: 'all', archive: this.route.snapshot.queryParamMap.get('archive') === 'archived' ? 'archived' : 'current', from: '', through: '', blocked: '' });
  readonly page = signal(0);
  readonly size = signal(15);
  readonly descending = signal(false);
  readonly notice = signal('');
  readonly error = signal('');
  readonly chips = computed(() => {
    const filter = this.filter();
    const data = this.access.data();
    const labels: Record<keyof typeof filter, string> = { query:'Search', project:'Project', person:'Assignee', department:'Department',
      status:'Status', priority:'Priority', label:'Label', due:'Focus', archive:'Archive', from:'Due from', through:'Due through', blocked:'Blocked' };
    return (Object.keys(filter) as (keyof typeof filter)[]).filter(key => filter[key] && filter[key] !== this.defaultFor(key)).map(key => ({ key,
      label: labels[key] + ' · ' + (key === 'project' ? data?.projects.find(item => item.id === filter.project)?.name ?? filter.project :
        key === 'department' ? data?.departments.find(item => item.id === filter.department)?.name ?? filter.department :
        key === 'person' ? data?.members.find(item => item.id === filter.person)?.name ?? filter.person : filter[key]) }));
  });
  private lastIdentity = '';
  readonly labels = computed(() => [...new Set(this.access.data()?.tasks.flatMap(task => task.tags))].sort());
  readonly results = computed(() => {
    const data = this.access.data();
    if (!data) { return []; }
    const f = this.filter();
    const p = this.policy();
    if (this.personal && !this.people().some(item => item.id === p.member)) { return []; }
    const query = f.query.trim().toLowerCase();
    const names = new Map(data.projects.map(item => [item.id, item.name]));
    const people = new Map(data.members.map(item => [item.id, item.name]));
    const departments = new Map(data.projects.map(item => [item.id, item.departmentId]));
    const unfinished = new Set(data.tasks.filter(item => item.status !== 'completed').map(item => item.id));
    const waiting = (task: Task) => task.dependencyIds.some(id => unfinished.has(id));
    const projectIds = new Set(this.projects().map(item => item.id));
    const person = this.personal ? p.member : f.person;
    const validProject = data.projects.some(item => item.id === f.project);
    const nextWeek = addDays(data.asOf, 6);
    const previousWeek = addDays(data.asOf, -6);
    const active = (task: Task) => !task.archived && projectIds.has(task.projectId);
    const due = (task: Task) => f.due === 'all' || (f.due === 'starred' && p.stars.includes(task.id)) ||
      (f.due === 'completed' && task.status === 'completed') ||
      (f.due === 'recent' && !!task.completed && task.completed >= previousWeek && task.completed <= data.asOf) ||
      (task.status !== 'completed' && ((f.due === 'overdue' && task.due < data.asOf) ||
        (f.due === 'today' && task.due === data.asOf) ||
        (f.due === 'week' && task.due >= data.asOf && task.due <= nextWeek)));
    const rows = data.tasks.filter(task => (f.archive === 'all' && !this.personal || (f.archive === 'archived' && !this.personal ? !active(task) : active(task))) &&
      (!query || [task.id, task.title, task.description, names.get(task.projectId)].join(' ').toLowerCase().includes(query)) &&
      (!validProject || task.projectId === f.project) && (!f.department || departments.get(task.projectId) === f.department) &&
      (!person || (person === 'unassigned' ? !task.assigneeId : task.assigneeId === person)) &&
      (!f.status || f.status === task.status) && (!f.priority || f.priority === task.priority) &&
      (!f.label || task.tags.includes(f.label)) && (!f.from || task.due >= f.from) && (!f.through || task.due <= f.through) &&
      (!f.blocked || task.status === 'blocked' || waiting(task)) && due(task));
    return rows.sort((a, b) => this.compare(a, b, p.order) * (this.descending() ? -1 : 1) || a.id.localeCompare(b.id))
      .map(task => ({ task, project: names.get(task.projectId), member: people.get(task.assigneeId) ?? 'Unassigned',
        archived: !active(task), overdue: active(task) && task.status !== 'completed' && task.due < data.asOf,
        blocked: waiting(task), starred: p.stars.includes(task.id),
        editable: active(task) && this.access.manage() && data.projects.some(project => project.id === task.projectId && project.status !== 'completed'),
        checked: task.checklist?.filter(item => item.done).length ?? 0 }));
  });
  readonly currentPage = computed(() => Math.min(this.page(), this.lastPage()));
  readonly lastPage = computed(() => Math.max(0, Math.ceil(this.results().length / this.size()) - 1));
  readonly visible = computed(() => this.results().slice(this.currentPage() * this.size(), (this.currentPage() + 1) * this.size()));

  constructor() {
    effect(() => {
      const key = this.key();
      if (key === this.lastIdentity) { return; }
      this.lastIdentity = key;
      let next = initial();
      try {
        const saved = JSON.parse(this.document.defaultView?.localStorage.getItem(key) ?? 'null');
        if (saved && ['table', 'list'].includes(saved.view) && typeof saved.member === 'string' &&
            Array.isArray(saved.stars) && typeof saved.order === 'string') {
          next = { member: saved.member, view: saved.view, order: saved.order, stars: saved.stars.filter((item: unknown) => typeof item === 'string').slice(0, 500) };
        }
      } catch { this.notice.set('Stored task preferences could not be read.'); }
      this.policy.set(next);
    }, { allowSignalWrites: true });
  }
  private key(): string { return 'nexusui.task-view.v1.' + (this.access.context()?.profile.email.toLowerCase() ?? ''); }
  private compare(a: Task, b: Task, order: string): number {
    if (order === 'priority') { return projectPriorities.indexOf(b.priority) - projectPriorities.indexOf(a.priority); }
    if (order === 'title') { return a.title.localeCompare(b.title); }
    if (order === 'start') { return a.start.localeCompare(b.start); }
    if (order === 'status') { return a.status.localeCompare(b.status); }
    return a.due.localeCompare(b.due);
  }
  update(change: Partial<PersonalView>): void {
    const next = { ...this.policy(), ...change };
    const ids = new Set(this.access.data()?.tasks.filter(item => !item.archived && this.projects().some(project => project.id === item.projectId)).map(item => item.id));
    next.stars = [...new Set(next.stars.filter(id => ids.has(id)))].slice(0, 500);
    if (!this.people().some(item => item.id === next.member)) { next.member = ''; }
    this.policy.set(next);
    try { this.document.defaultView?.localStorage.setItem(this.key(), JSON.stringify(next)); this.notice.set(''); }
    catch { this.notice.set('Preferences are available for this visit. Browser storage could not save them.'); }
  }
  star(id: string): void {
    const stars = this.policy().stars;
    this.update({ stars: stars.includes(id) ? stars.filter(item => item !== id) : [...stars, id] });
  }
  set(key: keyof ReturnType<typeof this.filter>, value: string): void {
    this.filter.update(current => ({ ...current, [key]: value }));
    this.page.set(0);
  }
  defaultFor(key: keyof ReturnType<typeof this.filter>): string { return key === 'archive' ? 'current' : key === 'due' ? 'all' : ''; }
  complete(id: string): void {
    this.error.set('');
    try { this.access.repository.execute({ type: 'task-move', id, status: 'completed' }); this.notice.set('Task completed.'); }
    catch (error) { this.error.set(error instanceof Error ? error.message : 'Task could not be completed.'); }
  }
  reset(): void {
    this.filter.set({ query: '', project: '', person: '', department: '', status: '', priority: '', label: '', due: 'all', archive: 'current', from: '', through: '', blocked: '' });
    this.page.set(0);
  }
  track(_index: number, row: { task: Task }): string { return row.task.id; }
}

