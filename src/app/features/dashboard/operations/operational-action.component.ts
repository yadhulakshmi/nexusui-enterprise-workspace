import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';

import { RouterModule } from '@angular/router';
import { taskPath } from '../../../core/models/task-management.model';
import { Attention, Deadline, deadlineKinds, OperationalOverview, upcomingDeadlines } from './operational-model';

@Component({
  selector: 'nx-operational-action', standalone: true, imports: [CommonModule, RouterModule], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './operational-action.component.html', styleUrls: ['./operational-action.component.scss']
})
export class OperationalActionComponent implements OnChanges {
  @Input({ required: true }) model!: OperationalOverview;
  @Input() showCapacity = false;
  readonly taskPath = taskPath;
  readonly kinds = deadlineKinds;
  readonly priorities = ['urgent', 'high', 'normal', 'low'];
  readonly windows = [7, 14, 30];
  kind = '';
  priority = '';
  days = 7;
  limit = 5;
  deadlineLimit = 5;
  actions: readonly Attention[] = [];
  deadlines: readonly Deadline[] = [];

  ngOnChanges(): void {
    if (!this.showCapacity && this.kind === 'Capacity') { this.kind = ''; }
    this.filter(this.kind, this.priority);
    this.window(this.days);
  }

  filter(kind: string, priority: string): void {
    this.kind = kind;
    this.priority = priority;
    this.limit = 5;
    this.actions = this.model.actions.filter(item => (this.showCapacity || item.kind !== 'Capacity') &&
      (!kind || item.kind === kind) && (!priority || item.priority === priority));
  }

  window(days: number): void {
    this.days = days;
    this.deadlineLimit = 5;
    this.deadlines = upcomingDeadlines(this.model.deadlines, this.model.asOf, days);
  }

  readonly trackItem = (_: number, item: { id: string }): string => item.id;
}
