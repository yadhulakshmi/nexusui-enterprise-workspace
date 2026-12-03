import { inject, Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, PRIMARY_OUTLET, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

export interface WorkspaceCrumb {
  readonly label: string;
  readonly url?: string;
}

export function workspaceBreadcrumbs(root: ActivatedRouteSnapshot): readonly WorkspaceCrumb[] {
  const crumbs: WorkspaceCrumb[] = [];
  const segments: string[] = [];
  let route: ActivatedRouteSnapshot | undefined = root;
  while (route) {
    segments.push(...route.url.map(segment => segment.toString()));
    const metadata = route.routeConfig?.data;
    const value = metadata?.['breadcrumb'];
    const label: unknown = typeof value === 'function' ? value(route) : value;
    if (typeof label === 'string' && label.trim()) {
      crumbs.push({ label, url: metadata?.['breadcrumbLink'] ? '/' + segments.join('/') : undefined });
    }
    route = route.children.find(child => child.outlet === PRIMARY_OUTLET);
  }
  return crumbs;
}

@Injectable()
export class WorkspaceBreadcrumbService {
  private readonly router = inject(Router);

  readonly breadcrumbs$ = this.router.events.pipe(
    filter(event => event instanceof NavigationEnd),
    startWith(null),
    map(() => workspaceBreadcrumbs(this.router.routerState.snapshot.root))
  );
}
