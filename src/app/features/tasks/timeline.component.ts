import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, TemplateRef } from '@angular/core';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { addDays, daysBetween, Project, Task } from '../../core/models/enterprise-data.model';
import { blockers, scheduleConflicts, scheduleDay, taskPath } from '../../core/models/task-management.model';
import { taskAccess } from './task-access';

const scales = { Day: 14, Week: 56, Month: 168 };
type Scale = keyof typeof scales;

@Component({
  standalone: true, selector: 'nx-task-timeline', imports: [CommonModule, RouterModule, MatDialogModule],
  templateUrl: './timeline.component.html', styleUrls: ['./timeline.component.scss'], changeDetection: ChangeDetectionStrategy.OnPush
})
export class TimelineComponent {
  readonly access = taskAccess();
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  constructor() { inject(DestroyRef).onDestroy(() => this.dialogRef?.close()); }
  private dialogRef?: MatDialogRef<unknown>;
  readonly path = taskPath;
  readonly scales: readonly Scale[] = ['Day', 'Week', 'Month'];
  readonly scale = signal<Scale>('Week');
  readonly selected = signal(this.route.snapshot.queryParamMap.get('project') ?? '');
  readonly start = signal('');
  readonly fitWindow = signal(0);
  readonly hideChildren = signal(false);
  readonly selectedTask = signal('');
  readonly error = signal('');
  readonly notice = signal('');
  readonly projects = computed(() => this.access.data()?.projects.filter(item => !item.archived) ?? []);
  readonly project = computed<Project | undefined>(() => this.projects().find(item => item.id === this.selected()) ??
    this.projects().find(item => item.status === 'active') ?? this.projects()[0]);
  readonly milestones = computed(() => this.access.data()?.milestones.filter(item => item.projectId === this.project()?.id) ?? []);
  readonly tasks = computed(() => (this.access.data()?.tasks ?? []).filter(item => !item.archived && item.projectId === this.project()?.id)
    .sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id)));
  readonly detail = computed(() => this.tasks().find(item => item.id === this.selectedTask()));
  readonly editable = computed(() => this.access.manage() && this.project()?.status !== 'completed');
  readonly origin = computed(() => this.start() || this.access.data()?.asOf || '');
  readonly days = computed(() => this.fitWindow() || scales[this.scale()]);
  readonly chart = computed(() => {
    const origin = this.origin();
    if (!origin) { return { rows: [], ticks: [], edges: [], milestones: [], reference: -1 }; }
    const days = this.days();
    const end = addDays(origin, days - 1);
    const point = (day: string) => daysBetween(origin, day) / days * 100;
    const inWindow = (day: string) => day >= origin && day <= end;
    const rows = this.tasks().filter(task => !this.hideChildren() || !task.parentId).map(task => ({
      task, left: Math.max(0, point(task.start)), end: Math.min(100, point(task.due) + 100 / days),
      visible: task.start <= end && task.due >= origin
    }));
    const byId = new Map(rows.map((row, index) => [row.task.id, { ...row, index }]));
    const edges = rows.flatMap((row, index) => row.visible ? row.task.dependencyIds.flatMap(id => {
      const from = byId.get(id);
      if (!from?.visible) { return []; }
      const y = from.index * 48 + 24;
      const targetY = index * 48 + 24;
      const left = Math.min(998, Math.max(2, from.end * 10));
      const right = Math.min(998, Math.max(2, row.left * 10));
      const bend = Math.min(998, left + 16);
      return [{ id: id + '-' + row.task.id, points: [left + ',' + y, bend + ',' + y, bend + ',' + targetY, right + ',' + targetY].join(' '),
        arrow: [right + ',' + targetY, (right + (bend <= right ? -8 : 8)) + ',' + (targetY - 3), (right + (bend <= right ? -8 : 8)) + ',' + (targetY + 3)].join(' ') }];
    }) : []);
    const tickWidth = days <= 14 ? 2 : days <= 56 ? 7 : Math.ceil(days / 8);
    const ticks = Array.from({ length: Math.ceil(days / tickWidth) }, (_, index) => ({
      day: addDays(origin, index * tickWidth), left: index * tickWidth / days * 100
    }));
    const today = this.access.data()?.asOf ?? '';
    return { rows, ticks, edges, reference: inWindow(today) ? point(today) : -1,
      milestones: this.milestones().filter(item => inWindow(item.target)).map(item => ({ ...item, left: point(item.target) })) };
  });

  changeProject(id: string): void { this.selected.set(id); this.selectedTask.set(''); this.fit(); }
  chooseScale(scale: Scale): void { this.scale.set(scale); this.fitWindow.set(0); }
  navigate(offset: number): void {
    if (!this.origin()) { return; }
    const next = addDays(this.origin(), offset * this.days());
    if (scheduleDay(next)) { this.start.set(next); }
  }
  today(): void { this.start.set(''); this.fitWindow.set(0); }
  fit(): void {
    const dates = [...this.tasks().flatMap(item => [item.start, item.due]), ...this.milestones().map(item => item.target)].sort();
    if (!dates.length) { this.today(); return; }
    this.start.set(dates[0]);
    this.fitWindow.set(Math.max(7, daysBetween(dates[0], dates[dates.length - 1]) + 1));
  }
  conflicts(task: Task): readonly Task[] { return scheduleConflicts(task, this.tasks()); }
  blocked(task: Task): boolean { return blockers(task, this.tasks()).length > 0; }

  openSchedule(template: TemplateRef<unknown>): void {
    if (!this.editable() || !this.detail()) { return; }
    this.error.set('');
    this.dialogRef = this.dialog.open(template, { ariaLabel: 'Edit task schedule', maxWidth: 'min(90vw, 40rem)' });
  }
  save(start: string, due: string): void {
    const task = this.detail();
    if (!task || !this.editable()) { return; }
    if (!scheduleDay(start) || !scheduleDay(due) || start > due) { this.error.set('Enter valid UTC dates in chronological order.'); return; }
    try {
      const updated = { ...task, start, due };
      this.access.repository.execute({ type: 'task-edit', id: task.id, input: updated });
      this.notice.set(this.conflicts(updated).length ? 'Schedule saved with an overlapping predecessor.' : 'Schedule saved.');
      this.dialogRef?.close();
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'Schedule could not be saved.'); }
  }
}

