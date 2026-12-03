import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';

import { RouterModule } from '@angular/router';
import { taskPath } from '../../../core/models/task-management.model';
import { projectPath } from '../../../core/models/project-management.model';
import { addDays, Day } from '../../../core/models/enterprise-data.model';
import { filterOperationalActivity, OperationalOverview } from './operational-model';

type ActivityRow = OperationalOverview['activity'][number];

@Component({
  selector: 'nx-operational-history', standalone: true, imports: [CommonModule, RouterModule], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './operational-history.component.html', styleUrls: ['./operational-history.component.scss']
})
export class OperationalHistoryComponent implements OnChanges {
  @Input({ required: true }) model!: OperationalOverview;
  @Input() showFinancials = false;
  readonly path = projectPath;
  readonly tasks = taskPath;
  readonly activityCategories = ['task-completed', 'task-planned', 'task-updated', 'task-comment', 'project', 'lifecycle', 'milestone', 'team', 'risk', 'financial'];
  milestoneProject = '';
  milestoneStatus = '';
  milestonePeriod = '';
  activityProject = '';
  activityType = '';
  activityPeriod = 30;
  actor = '';
  milestoneLimit = 6;
  activityLimit = 6;
  milestones: OperationalOverview['milestones'] = [];
  activities: OperationalOverview['activity'] = [];
  groups: { day: Day; rows: readonly ActivityRow[] }[] = [];

  ngOnChanges(): void {
    if (!this.model.projects.some(item => item.id === this.milestoneProject)) { this.milestoneProject = ''; }
    if (!this.model.projects.some(item => item.id === this.activityProject)) { this.activityProject = ''; }
    this.filterMilestones();
    this.filterActivity();
  }

  filterMilestones(): void {
    this.milestoneLimit = 6;
    const from = this.milestonePeriod === 'past' ? addDays(this.model.asOf, -30) : this.model.asOf;
    const through = this.milestonePeriod === 'past' ? addDays(this.model.asOf, -1) : addDays(this.model.asOf, 29);
    this.milestones = this.model.milestones.filter(item => (!this.milestoneProject || item.projectId === this.milestoneProject) &&
      (!this.milestoneStatus || item.classification === this.milestoneStatus) &&
      (!this.milestonePeriod || (item.target >= from && item.target <= through)));
  }

  filterActivity(): void {
    this.activityLimit = 6;
    this.activities = filterOperationalActivity(this.model.activity.filter(item => this.showFinancials || item.category !== 'financial'), this.activityPeriod, this.activityType,
      this.activityProject, this.actor);
    this.groupActivity();
  }

  toggleActivity(): void {
    this.activityLimit = this.activityLimit === 6 ? this.activities.length : 6;
    this.groupActivity();
  }

  private groupActivity(): void {
    const days = new Map<Day, ActivityRow[]>();
    for (const item of this.activities.slice(0, this.activityLimit)) {
      const group = days.get(item.day) ?? [];
      group.push(item);
      days.set(item.day, group);
    }
    this.groups = [...days].map(([day, rows]) => ({ day, rows }));
  }

  readonly track = (_: number, item: { id: string }): string => item.id;
}
