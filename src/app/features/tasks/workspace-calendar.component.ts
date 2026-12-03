import { CommonModule } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, Injector, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { addDays, CalendarEntry, EnterpriseData } from '../../core/models/enterprise-data.model';
import { calendarCategories, scheduleDay, taskPath } from '../../core/models/task-management.model';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { calendarDays, moveMonth } from '../dashboard/operations/operational-model';
import { taskAccess } from './task-access';

const views = ['Month', 'Week', 'Day', 'Agenda'] as const;
type View = typeof views[number];
const kinds = ['Task starts', 'Task deadlines', 'Task completions', 'Project targets', 'Milestones', 'Custom'] as const;
type Kind = typeof kinds[number];
interface EventRow {
  id: string; title: string; start: string; end: string; kind: Kind; projectId?: string; assignee?: string;
  taskId?: string; custom?: CalendarEntry; fragment?: string;
}

@Component({
  standalone: true, selector: 'nx-workspace-calendar', imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './workspace-calendar.component.html', styleUrls: ['./workspace-calendar.component.scss'], changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkspaceCalendarComponent {
  readonly access = taskAccess();
  @ViewChild('editorTitle') private editorTitle?: ElementRef<HTMLElement>;
  private readonly injector = inject(Injector);
  private readonly builder = inject(NonNullableFormBuilder);
  private readonly confirmation = inject(ConfirmationService);
  private readonly destroy = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  readonly path = taskPath;
  readonly views = views;
  readonly kinds = kinds;
  readonly categories = calendarCategories;
  readonly view = signal<View>('Month');
  readonly day = signal(this.initialDay());
  readonly projectId = signal(this.route.snapshot.queryParamMap.get('project') ?? '');
  readonly person = signal('');
  readonly kind = signal('');
  readonly eventId = signal('');
  readonly editor = signal<string | null>(null);
  readonly error = signal('');
  readonly notice = signal('');
  readonly projects = computed(() => this.access.data()?.projects.filter(item => !item.archived) ?? []);
  readonly selected = computed(() => this.day() || this.access.data()?.asOf || '');
  readonly events = computed(() => {
    const data = this.access.data();
    if (!data) { return []; }
    const projects = this.projects();
    const ids = new Set(projects.map(item => item.id));
    const events: EventRow[] = [];
    for (const task of data.tasks) {
      if (!ids.has(task.projectId) || task.archived) { continue; }
      const base = { title: task.title, projectId: task.projectId, taskId: task.id, assignee: task.assigneeId };
      events.push({ ...base, id: task.id + '-start', start: task.start, end: task.start, kind: 'Task starts' },
        { ...base, id: task.id + '-due', start: task.due, end: task.due, kind: 'Task deadlines' });
      if (task.completed) { events.push({ ...base, id: task.id + '-done', start: task.completed, end: task.completed, kind: 'Task completions' }); }
    }
    for (const project of projects) {
      events.push({ id: project.id, projectId: project.id, title: project.name, start: project.target, end: project.target, kind: 'Project targets' });
    }
    for (const milestone of data.milestones) {
      if (ids.has(milestone.projectId)) { events.push({ id: milestone.id, title: milestone.title, projectId: milestone.projectId, assignee: milestone.memberId,
        start: milestone.target, end: milestone.target, kind: 'Milestones', fragment: 'project-milestones' }); }
    }
    for (const event of data.calendar ?? []) {
      if (!event.projectId || ids.has(event.projectId)) { events.push({ ...event, kind: 'Custom', custom: event }); }
    }
    return events.filter(item => (!this.projectId() || item.projectId === this.projectId()) &&
      (!this.person() || item.assignee === this.person()) && (!this.kind() || item.kind === this.kind()))
      .sort((a, b) => a.start.localeCompare(b.start) || (a.custom?.startTime ?? '').localeCompare(b.custom?.startTime ?? '') || a.id.localeCompare(b.id));
  });
  private initialDay(): string { const day = this.route.snapshot.queryParamMap.get('date'); return scheduleDay(day) ? day : ''; }
  canReschedule(id: string): boolean {
    const data: EnterpriseData | undefined = this.access.data();
    const task = data?.tasks.find(item => item.id === id);
    return this.access.manage() && !!task && !!data?.projects.some(item => item.id === task.projectId && !item.archived && item.status !== 'completed');
  }
  readonly selectedEvent = computed(() => this.events().find(item => item.id === this.eventId()));
  readonly cells = computed(() => {
    const selected = this.selected();
    if (!selected) { return []; }
    const first = this.view() === 'Week' ? addDays(selected, -new Date(selected + 'T00:00:00Z').getUTCDay()) : selected;
    const days = this.view() === 'Month' ? calendarDays(moveMonth(selected, 0)) :
      Array.from({ length: this.view() === 'Week' ? 7 : 1 }, (_, index) => addDays(first, index));
    return days.map(day => ({ day, label: Number(day.slice(-2)), adjacent: this.view() === 'Month' && day.slice(0, 7) !== selected.slice(0, 7),
      count: this.events().filter(event => event.start <= day && event.end >= day).length }));
  });
  readonly weeks = computed(() => {
    const cells = this.cells();
    return Array.from({ length: Math.ceil(cells.length / 7) }, (_, index) => cells.slice(index * 7, index * 7 + 7));
  });
  readonly visible = computed(() => {
    const day = this.selected();
    if (!day) { return []; }
    const anchor = this.view() === 'Week' ? this.cells()[0]?.day ?? day : day;
    const end = this.view() === 'Agenda' ? addDays(day, 29) : this.view() === 'Week' ? addDays(anchor, 6) : day;
    return this.events().filter(item => item.start <= end && item.end >= anchor);
  });
  readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  readonly form = this.builder.group({
    title: '', description: '', start: '', end: '', startTime: '', endTime: '', projectId: '',
    category: this.builder.control<CalendarEntry['category']>('Other')
  });
  private confirmOpen = false;

  pick(day: string): void { if (scheduleDay(day)) { this.day.set(day); this.eventId.set(''); } }
  navigate(offset: number): void {
    const day = this.selected();
    if (!day) { return; }
    this.pick(this.view() === 'Month' ? moveMonth(day, offset) :
      addDays(day, offset * (this.view() === 'Week' ? 7 : this.view() === 'Agenda' ? 30 : 1)));
  }
  today(): void { const date = this.access.data()?.asOf; if (date) { this.pick(date); } }
  track(_index: number, item: EventRow): string { return item.id; }

  open(event?: CalendarEntry): void {
    if (!this.access.manage()) { return; }
    this.error.set('');
    this.editor.set(event?.id ?? '');
    this.form.reset({ title: event?.title ?? '', description: event?.description ?? '', start: event?.start ?? this.selected(),
      end: event?.end ?? this.selected(), startTime: event?.startTime ?? '', endTime: event?.endTime ?? '',
      projectId: event?.projectId ?? this.projectId(), category: event?.category ?? 'Other' });
    afterNextRender(() => this.editorTitle?.nativeElement.focus(), { injector: this.injector });
  }
  save(): void {
    const editing = this.editor();
    if (editing === null || !this.access.manage()) { return; }
    const fields = this.form.getRawValue();
    try {
      const id = this.access.repository.execute({ type: 'calendar-save', id: editing || undefined,
        input: { ...fields, projectId: fields.projectId || undefined, startTime: fields.startTime || undefined, endTime: fields.endTime || undefined } });
      this.pick(fields.start);
      this.eventId.set(id);
      this.editor.set(null);
      this.notice.set('Calendar event saved.');
      this.error.set('');
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'Calendar event could not be saved.'); }
  }
  remove(id: string): void {
    if (!this.access.admin() || this.confirmOpen) { return; }
    this.confirmOpen = true;
    const identity = this.access.context()?.profile.email;
    this.confirmation.confirm({ title: 'Delete calendar event?', description: 'This removes the custom event from this demo workspace.', variant: 'destructive' })
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(confirmed => {
        this.confirmOpen = false;
        if (!confirmed || identity !== this.access.context()?.profile.email) { return; }
        try { this.access.repository.execute({ type: 'calendar-delete', id }); this.eventId.set(''); this.notice.set('Calendar event deleted.'); }
        catch (error) { this.error.set(error instanceof Error ? error.message : 'Calendar event could not be deleted.'); }
      });
  }
}

