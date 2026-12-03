import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

import { canPlanResources } from '../../core/models/people.model';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';
import { reportNames, subjects } from './insight-model';

const reports:CanActivateFn=()=>canPlanResources(inject(WorkspaceContextService).current?.profile.role) ||
  inject(Router).parseUrl('/workspace/overview');
const insights=()=>import('./insights.component').then(item=>item.InsightsComponent);
const docs=()=>import('./documents.component').then(item=>item.DocumentsComponent);
const help=()=>import('./help.component').then(item=>item.HelpComponent);
export const insightRoutes:Routes=[
  {path:'analytics',canActivate:[reports],data:{breadcrumb:'Analytics',breadcrumbLink:true},children:[
    {path:'',pathMatch:'full',title:'Analytics | NexusUI',loadComponent:insights},
    ...subjects.map(subject=>({path:subject,title:reportNames[subject]+' | NexusUI',data:{subject,breadcrumb:reportNames[subject]},loadComponent:insights}))
  ]},
  {path:'reports',canActivate:[reports],data:{breadcrumb:'Reports',breadcrumbLink:true,reports:true},children:[
    {path:'',pathMatch:'full',title:'Reports | NexusUI',data:{reports:true},loadComponent:insights},
    {path:'new',title:'New report | NexusUI',data:{reports:true,builder:true,breadcrumb:'New report'},loadComponent:insights},
    {path:':reportId',title:'Saved report | NexusUI',data:{reports:true,breadcrumb:'Saved report'},loadComponent:insights}
  ]},
  {path:'documents',data:{breadcrumb:'Documents',breadcrumbLink:true},children:[
    {path:'',pathMatch:'full',title:'Documents | NexusUI',loadComponent:docs},
    {path:':documentId',title:'Document details | NexusUI',data:{breadcrumb:'Document details'},loadComponent:docs}
  ]},
  {path:'activity',data:{breadcrumb:'Activity center'},title:'Activity center | NexusUI',loadComponent:()=>import('./activity.component').then(item=>item.ActivityComponent)},
  {path:'settings',data:{breadcrumb:'Settings'},title:'Workspace settings | NexusUI',loadComponent:()=>import('./settings.component').then(item=>item.SettingsComponent)},
  {path:'help',data:{breadcrumb:'Workspace help',breadcrumbLink:true},children:[
    {path:'',pathMatch:'full',title:'Workspace help | NexusUI',loadComponent:help},
    {path:':articleSlug',title:'Help article | NexusUI',data:{breadcrumb:'Help article'},loadComponent:help}
  ]}
];
