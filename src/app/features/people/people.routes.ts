import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

import { canPlanResources } from '../../core/models/people.model';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';

function guard(admin: boolean): CanActivateFn {
  return () => {
    const role = inject(WorkspaceContextService).current?.profile.role;
    return (admin ? role === 'administrator' : canPlanResources(role)) || inject(Router).parseUrl('/workspace/team');
  };
}
const directory = () => import('./team.component').then(m => m.TeamComponent);
const department = () => import('./departments.component').then(m => m.DepartmentsComponent);
const resource = () => import('./resources.component').then(m => m.ResourcesComponent);
const timesheet = () => import('./timesheets.component').then(m => m.TimesheetsComponent);
export const teamRoutes: Routes = [
  { path: '', pathMatch: 'full', title: 'Team directory | NexusUI', loadComponent: directory },
  { path: 'new', title: 'New member | NexusUI', data: { breadcrumb: 'New member', editor: true }, canActivate: [guard(true)], loadComponent: directory },
  { path: ':memberId/edit', title: 'Edit member | NexusUI', data: { breadcrumb: 'Edit member', editor: true }, canActivate: [guard(true)], loadComponent: directory },
  { path: ':memberId', title: 'Member profile | NexusUI', data: { breadcrumb: 'Member profile' }, loadComponent: directory }
];
export const departmentRoutes: Routes = [
  { path: '', pathMatch: 'full', title: 'Departments | NexusUI', loadComponent: department },
  { path: ':departmentId', title: 'Department profile | NexusUI', data: { breadcrumb: 'Department profile' }, loadComponent: department }
];
export const resourceRoutes: Routes = [
  { path: '', pathMatch: 'full', title: 'Resource planning | NexusUI', canActivate: [guard(false)], loadComponent: resource },
  { path: 'schedule', title: 'Resource schedule | NexusUI', data: { breadcrumb: 'Schedule', schedule: true }, canActivate: [guard(false)], loadComponent: resource }
];
export const timesheetRoutes: Routes = [
  { path: '', pathMatch: 'full', title: 'Timesheets | NexusUI', canActivate: [guard(false)], loadComponent: timesheet },
  { path: 'approvals', title: 'Timesheet approvals | NexusUI', data: { breadcrumb: 'Approvals', approvals: true }, canActivate: [guard(false)], loadComponent: timesheet }
];
