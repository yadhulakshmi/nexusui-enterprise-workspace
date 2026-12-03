import { importProvidersFrom } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { Routes } from '@angular/router';

import { requireCompletedWorkspace } from '../../core/guards/workspace.guard';
import { workspaceOverview, workspaceOverviewSegment } from '../../core/models/workspace-navigation.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { NotificationService } from '../../core/services/notification.service';
import { WorkspaceControlsState } from '../../core/services/workspace-controls-state.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';
import { WorkspaceBreadcrumbService } from '../../core/services/workspace-breadcrumb.service';
import { WorkspaceLibrary } from '../insights/workspace-library.service';
import { WorkspaceLayoutComponent } from '../../layout/workspace-layout/workspace-layout.component';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';

export const workspaceRoutes: Routes = [{
  path: '',
  component: WorkspaceLayoutComponent,
  canActivateChild: [requireCompletedWorkspace],
  providers: [WorkspaceLibrary, WorkspaceBreadcrumbService, WorkspaceContextService, WorkspaceControlsState, EnterpriseDataService, importProvidersFrom(MatDialogModule, MatSnackBarModule), ConfirmationService, NotificationService],
  data: { breadcrumb: 'Workspace', breadcrumbLink: true },
  children: [
    { path: '', pathMatch: 'full', redirectTo: workspaceOverviewSegment },
    {
      path: workspaceOverviewSegment,
      title: 'Workspace overview | NexusUI',
      data: { breadcrumb: workspaceOverview.breadcrumb },
      loadComponent: () => import('./workspace-overview.component').then(module => module.WorkspaceOverviewComponent)
    },
    { path: 'tasks', data: { breadcrumb: 'Tasks', breadcrumbLink: true },
      loadChildren: () => import('../tasks/task-routes').then(m => m.taskRoutes) },
    { path: 'kanban', title: 'Kanban board | NexusUI', data: { breadcrumb: 'Kanban board' },
      loadComponent: () => import('../tasks/kanban.component').then(m => m.KanbanComponent) },
    { path: 'timeline', title: 'Timeline and Gantt | NexusUI', data: { breadcrumb: 'Timeline and Gantt' },
      loadComponent: () => import('../tasks/timeline.component').then(m => m.TimelineComponent) },
    { path: 'calendar', title: 'Workspace calendar | NexusUI', data: { breadcrumb: 'Calendar' },
      loadComponent: () => import('../tasks/workspace-calendar.component').then(m => m.WorkspaceCalendarComponent) },
    { path: 'my-tasks', title: 'My Tasks | NexusUI', data: { breadcrumb: 'My Tasks', personal: true },
      loadComponent: () => import('../tasks/task-portfolio.component').then(m => m.TaskPortfolioComponent) },
    { path: 'team', data: { breadcrumb: 'Team directory', breadcrumbLink: true },
      loadChildren: () => import('../people/people.routes').then(m => m.teamRoutes) },
    { path: 'departments', data: { breadcrumb: 'Departments', breadcrumbLink: true },
      loadChildren: () => import('../people/people.routes').then(m => m.departmentRoutes) },
    { path: 'resources', data: { breadcrumb: 'Resource planning', breadcrumbLink: true },
      loadChildren: () => import('../people/people.routes').then(m => m.resourceRoutes) },
    { path: 'timesheets', data: { breadcrumb: 'Timesheets', breadcrumbLink: true },
      loadChildren: () => import('../people/people.routes').then(m => m.timesheetRoutes) },
    { path: 'projects', data: { breadcrumb: 'Projects', breadcrumbLink: true },
      loadChildren: () => import('../projects/project.routes').then(module => module.projectRoutes) },
    { path: '', loadChildren: () => import('../insights/insight.routes').then(item=>item.insightRoutes) }
  ]
}];
