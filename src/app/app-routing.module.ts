import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { canMatchDevelopmentPreviews } from './core/guards/development-previews';

const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then(module => module.authRoutes)
  },
  {
    path: 'onboarding',
    loadChildren: () => import('./features/onboarding/onboarding.routes').then(module => module.onboardingRoutes)
  },
  {
    path: 'workspace',
    loadChildren: () => import('./features/workspace/workspace.routes').then(module => module.workspaceRoutes)
  },
  {
    path: 'dev',
    canMatch: [canMatchDevelopmentPreviews],
    loadComponent: () => import('./features/preview-shell/preview-shell.component')
      .then(module => module.PreviewShellComponent),
    children: [
      {
        path: 'foundations',
        title: 'Design Foundations | NexusUI',
        loadComponent: () => import('./features/brand-preview/brand-preview.component')
          .then(module => module.BrandPreviewComponent)
      },
      {
        path: 'components',
        loadChildren: () => import('./features/component-preview/component-preview.routes')
          .then(module => module.componentPreviewRoutes)
      },
      {
        path: 'interactions',
        title: 'Interactions | NexusUI',
        loadComponent: () => import('./features/interactions-preview/interactions-preview.component')
          .then(module => module.InteractionsPreviewComponent)
      }
    ]
  },
  { path: '', loadChildren: () => import('./features/public-pages/public.routes').then(module => module.publicRoutes) }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, {
    anchorScrolling: 'enabled',
    onSameUrlNavigation: 'reload',
    scrollPositionRestoration: 'enabled'
  })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
