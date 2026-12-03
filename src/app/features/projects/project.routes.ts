import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, CanDeactivateFn, Router, Routes } from '@angular/router';

import { projectPath, canManageProjects } from '../../core/models/project-management.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';
import type { ProjectEditorComponent } from './project-editor.component';

const manage: CanActivateFn = () => {
  const context = inject(WorkspaceContextService).current;
  return !!context && canManageProjects(context.profile.role) || inject(Router).parseUrl(projectPath);
};

const discard: CanDeactivateFn<ProjectEditorComponent> = editor => editor.canLeave();
const title = (route: ActivatedRouteSnapshot): string =>
  inject(EnterpriseDataService).current?.projects.find(item => item.id === route.paramMap.get('projectId'))?.name ?? 'Project not found';

export const projectRoutes: Routes = [
  { path: '', pathMatch: 'full', title: 'Project portfolio | NexusUI', data: { breadcrumb: 'Portfolio' },
    loadComponent: () => import('./project-portfolio.component').then(m => m.ProjectPortfolioComponent) },
  { path: 'new', title: 'Create project | NexusUI', data: { breadcrumb: 'Create project' }, canActivate: [manage], canDeactivate: [discard],
    loadComponent: () => import('./project-editor.component').then(m => m.ProjectEditorComponent) },
  { path: ':projectId/edit', title: route => 'Edit ' + title(route) + ' | NexusUI', data: { breadcrumb: 'Edit project' },
    canActivate: [manage], canDeactivate: [discard],
    loadComponent: () => import('./project-editor.component').then(m => m.ProjectEditorComponent) },
  { path: ':projectId', title: route => title(route) + ' | NexusUI',
    data: { breadcrumb: (route: ActivatedRouteSnapshot) => route.title?.replace(/ \| NexusUI$/, '') ?? 'Project details' },
    loadComponent: () => import('./project-detail.component').then(m => m.ProjectDetailComponent) }
];
