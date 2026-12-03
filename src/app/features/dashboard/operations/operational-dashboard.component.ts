import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';
import { RouterModule } from '@angular/router';

import { workspaceOverviewPath } from '../../../core/models/workspace-navigation.model';
import { OperationalActionComponent } from './operational-action.component';
import { OperationalCalendarComponent } from './operational-calendar.component';
import { OperationalHistoryComponent } from './operational-history.component';
import { OperationalOverview, upcomingDeadlines } from './operational-model';
import { OperationalWorkloadComponent } from './operational-workload.component';

@Component({
  selector: 'nx-operational-dashboard', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, OperationalActionComponent, OperationalCalendarComponent, OperationalHistoryComponent, OperationalWorkloadComponent],
  templateUrl: './operational-dashboard.component.html', styleUrls: ['./operational-dashboard.component.scss']
})
export class OperationalDashboardComponent implements OnChanges {
  @Input({ required: true }) model!: OperationalOverview;
  @Input() showCapacity = false;
  readonly overviewPath = workspaceOverviewPath;
  attention = 0;
  upcoming = 0;
  @Input() showFinancials = false;
  recent = 0;

  ngOnChanges(): void {
    this.attention = this.model.actions.filter(item => this.showCapacity || item.kind !== 'Capacity').length;
    this.upcoming = upcomingDeadlines(this.model.deadlines, this.model.asOf, 7).length;
    this.recent = this.model.activity.filter(item => item.age < 30 && (this.showFinancials || item.category !== 'financial')).length;
  }
}
