import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { workspaceOverviewPath } from '../models/workspace-navigation.model';

import { DemoAuthService } from '../services/demo-auth.service';

export const demoWelcomePath = '/auth/welcome';
export const onboardingPath = '/onboarding';
export const onboardingCompletePath = '/onboarding/complete';

export function safeDemoReturn(value: string | null): string {
  if (value === '/workspace' || value === workspaceOverviewPath) { return workspaceOverviewPath; }
  return value === onboardingPath || value === onboardingCompletePath ? value : demoWelcomePath;
}

export const requireDemoSession: CanActivateFn = (_route, state) =>
  !!inject(DemoAuthService).session || inject(Router).createUrlTree(['/auth/login'], {
    queryParams: { returnTo: safeDemoReturn(state.url) }
  });

export const requireDemoGuest: CanActivateFn = () =>
  !inject(DemoAuthService).session || inject(Router).parseUrl(demoWelcomePath);
