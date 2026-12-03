import { Route, Routes } from '@angular/router';

import { PublicPageId, publicPages } from '../../core/models/public-navigation.model';
import { PublicLayoutComponent } from '../../layout/public-layout/public-layout.component';

const pages: Record<PublicPageId, NonNullable<Route['loadComponent']>> = {
  platform: () => import('./platform/platform-page.component').then(module => module.PlatformPageComponent),
  features: () => import('./features/features-page.component').then(module => module.FeaturesPageComponent),
  solutions: () => import('./solutions/solutions-page.component').then(module => module.SolutionsPageComponent),
  'how-it-works': () => import('./how-it-works/how-it-works-page.component').then(module => module.HowItWorksPageComponent),
  faq: () => import('./faq/faq-page.component').then(module => module.FaqPageComponent),
  resources: () => import('./resources/resources-page.component').then(module => module.ResourcesPageComponent),
  about: () => import('./about/about-page.component').then(module => module.AboutPageComponent),
  contact: () => import('./contact/contact-page.component').then(module => module.ContactPageComponent)
};

export const publicRoutes: Routes = [{
  path: '',
  component: PublicLayoutComponent,
  children: [
    { path: '', pathMatch: 'full', title: 'NexusUI | Enterprise Workspace & Project Intelligence',
      loadComponent: () => import('../landing/landing.component').then(module => module.LandingComponent) },
    {
      path: 'resources/:slug',
      title: route => import('./resources/resource.data').then(module =>
        (module.resourceBySlug(route.paramMap.get('slug'))?.title ?? 'Resource not found') + ' | NexusUI'),
      loadComponent: () => import('./resources/resource-detail.component').then(module => module.ResourceDetailComponent)
    },
    ...Object.entries(publicPages).map(([key, page]) => ({
      path: page.route.slice(1),
      title: page.label + ' | NexusUI',
      loadComponent: pages[key as PublicPageId]
    }))
  ]
}];
