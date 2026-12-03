import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges, SimpleChanges } from '@angular/core';

import { RouterModule } from '@angular/router';
import { Day } from '../../../core/models/enterprise-data.model';
import { calendarDays, Deadline, deadlineKinds, moveMonth, OperationalOverview } from './operational-model';

interface DayCell { readonly date: Day; readonly day: number; readonly adjacent: boolean; readonly events: readonly Deadline[]; readonly summary: string; }

@Component({
  selector: 'nx-operational-calendar', standalone: true, imports: [CommonModule, RouterModule], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './operational-calendar.component.html', styleUrls: ['./operational-calendar.component.scss']
})
export class OperationalCalendarComponent implements OnChanges {
  @Input({ required: true }) model!: OperationalOverview;
  readonly kinds = deadlineKinds;
  readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  month: Day = '';
  selected: Day = '';
  kind = '';
  weeks: readonly (readonly DayCell[])[] = [];
  events: readonly Deadline[] = [];
  private indexed = new Map<Day, Deadline[]>();

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['model']) { return; }
    this.indexEvents();
    this.weeks = [];
    if (this.selected) {
      this.pick(this.selected, false);
    } else {
      this.today();
    }
  }

  today(): void { this.pick(this.model.asOf); }

  navigate(offset: number): void { this.pick(moveMonth(this.month, offset)); }

  pick(day: Day, revealMonth = true): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day))) { return; }
    if (new Date(day).toISOString().slice(0, 10) !== day) { return; }
    const next = revealMonth ? moveMonth(day, 0) : this.month;
    if (next !== this.month || !this.weeks.length) {
      this.month = next;
      this.refreshWeeks();
    }
    this.selected = day;
    this.events = this.indexed.get(day) ?? [];
  }

  filter(kind: string): void {
    this.kind = kind;
    this.indexEvents();
    this.refreshWeeks();
    this.events = this.indexed.get(this.selected) ?? [];
  }

  private indexEvents(): void {
    this.indexed = new Map<Day, Deadline[]>();
    for (const event of this.model.deadlines) {
      if (this.kind && event.kind !== this.kind) { continue; }
      const group = this.indexed.get(event.date) ?? [];
      group.push(event);
      this.indexed.set(event.date, group);
    }
  }

  private refreshWeeks(): void {
    const cells = calendarDays(this.month).map(date => {
      const events = this.indexed.get(date) ?? [];
      const summary = this.kinds.map(kind => ({ kind, count: events.filter(item => item.kind === kind).length }))
        .filter(group => group.count).map(group => group.count + ' ' + group.kind.toLowerCase() + ' events').join(', ');
      return { date, day: Number(date.slice(-2)), adjacent: date.slice(0, 7) !== this.month.slice(0, 7), events, summary };
    });
    this.weeks = Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
  }

  readonly trackWeek = (index: number): number => index;
  readonly trackDay = (_: number, cell: DayCell): Day => cell.date;
}
