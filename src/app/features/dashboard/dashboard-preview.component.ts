import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, Input, OnChanges, SimpleChanges } from '@angular/core';
import { RouterModule } from '@angular/router';
import { BehaviorSubject, combineLatest, distinctUntilChanged, map } from 'rxjs';

import { workspaceNavigation, workspaceOverviewPath, workspaceRoleAllows } from '../../core/models/workspace-navigation.model';
import { WorkspaceContext } from '../../core/services/workspace-context.service';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { EnterpriseChartComponent } from '../../shared/charts/enterprise-chart.component';
import { WorkspacePageHeaderComponent } from '../../shared/components/workspace-page-header/workspace-page-header.component';
import { CardComponent } from '../../shared/ui/card/card.component';
import { ExecutiveBreakdownComponent } from './executive-breakdown.component';
import { ExecutiveDepartmentsComponent } from './executive-departments.component';
import { ExecutiveProjectsComponent } from './executive-projects.component';
import { ExecutiveSparklineComponent } from './executive-sparkline.component';
import { OperationalDashboardComponent } from './operations/operational-dashboard.component';
import { operationalOverview } from './operations/operational-model';
import { DashboardFilter } from './dashboard-metrics';
import { DashboardFilterPanelComponent } from './filters/dashboard-filter-panel.component';
import { currentDashboardData, normalizeScope, projectScope } from './filters/dashboard-scope';
import { deliveryPeriod, DeliveryPeriod, deliveryPeriods, executiveOverview } from './executive-model';

const resourceRoles = workspaceNavigation.find(item => item.id === 'resources')?.roles ?? [];
const reportingRoles = workspaceNavigation.find(item => item.id === 'reports')?.roles ?? [];

@Component({
  selector: 'nx-dashboard-preview',
  standalone: true,
  imports: [CommonModule, RouterModule, CardComponent, EnterpriseChartComponent, WorkspacePageHeaderComponent,
    ExecutiveBreakdownComponent, ExecutiveDepartmentsComponent, ExecutiveProjectsComponent, ExecutiveSparklineComponent, OperationalDashboardComponent, DashboardFilterPanelComponent],
  templateUrl: './dashboard-preview.component.html',
  styleUrls: ['./dashboard-preview.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardPreviewComponent implements OnChanges {
  @Input({ required: true }) context!: WorkspaceContext;
  readonly overviewPath = workspaceOverviewPath;
  readonly periods = deliveryPeriods;
  period: DeliveryPeriod = 30;
  private readonly scope = new BehaviorSubject<DashboardFilter>({});
  readonly model$ = combineLatest([
    inject(EnterpriseDataService).data$.pipe(map(currentDashboardData)),
    this.scope.pipe(distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)))
  ]).pipe(map(([data, selection]) => {
    const scope = normalizeScope(selection, data);
    const scoped = projectScope(data, scope);
    const executive = executiveOverview(scoped, scope.memberId, scope.dates);
    const scopedTeam = !!(scope.departmentId || scope.projectId || scope.status || scope.health);
    return { ...executive, scope, data, departmentCount: scoped.departments.length,
      operations: operationalOverview(scoped, executive.metrics.workload, scope.memberId, scopedTeam, data),
      periods: { 7: deliveryPeriod(scoped, 7, scope.dates), 30: deliveryPeriod(scoped, 30, scope.dates),
        90: deliveryPeriod(scoped, 90, scope.dates) } };
  }));

  ngOnChanges(changes: SimpleChanges): void {
    const previous = changes['context']?.previousValue as WorkspaceContext | undefined;
    if (previous && previous.profile.email !== this.context.profile.email) {
      this.setScope({});
    }
  }

  setScope(scope: DashboardFilter): void { this.scope.next(scope); }
  readonly sections = [
    { id: 'dashboard-filters', title: 'Filters' }, { id: 'delivery', title: 'Delivery' }, { id: 'portfolio-health', title: 'Project health' },
    { id: 'task-intelligence', title: 'Tasks' }, { id: 'featured-projects', title: 'Projects' },
    { id: 'delivery-risk', title: 'Delivery risks' }, { id: 'financials', title: 'Financials' },
    { id: 'department-insights', title: 'Departments' },
    { id: 'action-center', title: 'Action center' }, { id: 'upcoming-deadlines', title: 'Deadlines' },
    { id: 'team-workload', title: 'Workload' }, { id: 'operations-calendar', title: 'Calendar' },
    { id: 'milestone-intelligence', title: 'Milestones' }, { id: 'recent-activity', title: 'Activity' }
  ];

  get showCapacity(): boolean {
    return workspaceRoleAllows({ roles: resourceRoles }, this.context.profile.role);
  }

  get showFinancials(): boolean {
    return workspaceRoleAllows({ roles: reportingRoles }, this.context.profile.role);
  }
}
