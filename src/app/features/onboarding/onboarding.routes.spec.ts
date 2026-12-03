import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { demoProfiles, DemoSession } from '../../core/models/auth.model';
import { emptyWorkspace, WorkspaceSetup } from '../../core/models/workspace-setup.model';
import { DemoAuthService } from '../../core/services/demo-auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { WorkspaceSetupService } from '../../core/services/workspace-setup.service';
import { onboardingRoutes } from './onboarding.routes';

@Component({ standalone: true, template: '<p>Login destination</p>' })
class LoginDestination {}

describe('Onboarding routes', () => {
  let session: DemoSession | null;
  let state: WorkspaceSetup;

  beforeEach(() => {
    session = null;
    state = { config: emptyWorkspace('system'), step: 0, furthest: 0, completed: false };
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideRouter([
          { path: 'onboarding', loadChildren: () => Promise.resolve(onboardingRoutes) },
          { path: 'auth/login', component: LoginDestination }
        ]),
        { provide: DemoAuthService, useValue: { get session() { return session; } } },
        { provide: ThemeService, useValue: { preference: signal('system'), setPreference: jasmine.createSpy() } },
        { provide: WorkspaceSetupService, useValue: { open: () => state, get current() { return state; }, storageIssue: false } }
      ]
    });
  });

  it('redirects anonymous visitors to login with the protected return destination', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/onboarding/complete', LoginDestination);
    expect(TestBed.inject(Router).url).toBe('/auth/login?returnTo=%2Fonboarding%2Fcomplete');
  });

  it('blocks direct completion for an unfinished draft and skips the wizard for a completed setup', async () => {
    session = { profile: demoProfiles[2], persistence: 'tab', startedAt: 1 };
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/onboarding/complete');
    expect(TestBed.inject(Router).url).toBe('/onboarding');
    expect(harness.routeNativeElement?.textContent).toContain('Set up your workspace');

    state = { ...state, config: { ...state.config, workspace: { ...state.config.workspace, name: 'Atlas' } },
      step: 6, furthest: 6, completed: true };
    await harness.navigateByUrl('/onboarding/complete');
    expect(TestBed.inject(Router).url).toBe('/onboarding/complete');
    expect(harness.routeNativeElement?.textContent).toContain('Atlas');
    await harness.navigateByUrl('/onboarding');
    expect(TestBed.inject(Router).url).toBe('/onboarding/complete');
  });
});
