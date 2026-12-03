import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { WorkspaceContextService } from '../services/workspace-context.service';
import { onboardingPath, requireDemoSession } from './demo-auth.guard';

export const requireCompletedWorkspace: CanActivateFn = (route, state) => {
  const authorized = requireDemoSession(route, state);
  if (authorized !== true) {
    return authorized;
  }

  return !!inject(WorkspaceContextService).current || inject(Router).parseUrl(onboardingPath);
};
