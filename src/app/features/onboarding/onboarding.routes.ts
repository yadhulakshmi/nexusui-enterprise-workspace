import { importProvidersFrom, inject } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { CanActivateFn, Router, Routes } from '@angular/router';

import { onboardingCompletePath, onboardingPath, requireDemoSession } from '../../core/guards/demo-auth.guard';
import { DemoAuthService } from '../../core/services/demo-auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';
import { WorkspaceSetupService } from '../../core/services/workspace-setup.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { OnboardingComponent } from './onboarding.component';
import { WorkspaceReadyComponent } from './workspace-ready.component';

function setupStatus(expectComplete: boolean): CanActivateFn {
  return () => {
    const profile = inject(DemoAuthService).session?.profile;
    const router = inject(Router);
    if (!profile) {
      return router.createUrlTree(['/auth/login'], {
        queryParams: { returnTo: expectComplete ? onboardingCompletePath : onboardingPath }
      });
    }
    const state = inject(WorkspaceSetupService).open(profile, inject(ThemeService).preference());
    return state.completed === expectComplete || router.parseUrl(expectComplete ? onboardingPath : onboardingCompletePath);
  };
}

export const onboardingRoutes: Routes = [{
  path: '',
  canActivateChild: [requireDemoSession],
  providers: [importProvidersFrom(MatDialogModule, MatSnackBarModule), ConfirmationService, NotificationService],
  children: [
    { path: '', pathMatch: 'full', title: 'Set up your workspace | NexusUI', component: OnboardingComponent, canActivate: [setupStatus(false)] },
    { path: 'complete', title: 'Workspace ready | NexusUI', component: WorkspaceReadyComponent, canActivate: [setupStatus(true)] }
  ]
}];
