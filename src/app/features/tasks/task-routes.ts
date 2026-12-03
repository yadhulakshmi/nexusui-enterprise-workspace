import { inject } from '@angular/core';
import { CanActivateFn, CanDeactivateFn, Router, Routes } from '@angular/router';

import { canManageProjects } from '../../core/models/project-management.model';
import { taskPath } from '../../core/models/task-management.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';

import type { TaskEditorComponent } from './task-editor.component';

const discard: CanDeactivateFn<TaskEditorComponent> = editor => editor.canLeave();
const manage: CanActivateFn = () => {
  const role = inject(WorkspaceContextService).current?.profile.role;
  return !!role && canManageProjects(role) || inject(Router).parseUrl(taskPath);
};

export const taskRoutes: Routes = [
  { path: '', pathMatch: 'full', title: 'Tasks | NexusUI', data: { breadcrumb: 'Task portfolio' },
    loadComponent: () => import('./task-portfolio.component').then(m => m.TaskPortfolioComponent) },
  { path: 'new', canActivate: [manage], title: 'Create task | NexusUI', data: { breadcrumb: 'Create task' },
    canDeactivate: [discard],
    loadComponent: () => import('./task-editor.component').then(m => m.TaskEditorComponent) },
  { path: ':taskId/edit', canActivate: [manage], title: 'Edit task | NexusUI', data: { breadcrumb: 'Edit task' },
    canDeactivate: [discard],
    loadComponent: () => import('./task-editor.component').then(m => m.TaskEditorComponent) },
  { path: ':taskId', title: route => (inject(EnterpriseDataService).current?.tasks.find(item =>
      item.id === route.paramMap.get('taskId'))?.title ?? 'Task not found') + ' | NexusUI',
    data: { breadcrumb: 'Task details' }, loadComponent: () => import('./task-detail.component').then(m => m.TaskDetailComponent) }
];

