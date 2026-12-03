import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { DemoSession, demoProfiles } from '../models/auth.model';
import { DemoAuthService } from '../services/demo-auth.service';
import { requireDemoGuest, requireDemoSession, safeDemoReturn } from './demo-auth.guard';

describe('Demo authentication guards', () => {
  let session: DemoSession | null;
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/auth/welcome' } as RouterStateSnapshot;

  beforeEach(() => {
    session = null;
    TestBed.configureTestingModule({ providers: [
      provideRouter([]),
      { provide: DemoAuthService, useValue: { get session() { return session; } } }
    ] });
  });

  it('redirects anonymous visitors to login and allows a restored session', () => {
    const router = TestBed.inject(Router);
    const redirect = TestBed.runInInjectionContext(() => requireDemoSession(route, state)) as UrlTree;
    expect(router.serializeUrl(redirect)).toBe('/auth/login?returnTo=%2Fauth%2Fwelcome');
    session = { profile: demoProfiles[0], persistence: 'tab', startedAt: 1 };
    expect(TestBed.runInInjectionContext(() => requireDemoSession(route, state))).toBeTrue();
  });

  it('allows guests and redirects authenticated users away from guest screens', () => {
    expect(TestBed.runInInjectionContext(() => requireDemoGuest(route, state))).toBeTrue();
    session = { profile: demoProfiles[0], persistence: 'remembered', startedAt: 1 };
    const redirect = TestBed.runInInjectionContext(() => requireDemoGuest(route, state)) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(redirect)).toBe('/auth/welcome');
  });

  it('resolves external and unimplemented return targets to the protected welcome route', () => {
    for (const target of [null, 'https://example.com', '//example.com', '/auth/register', '/auth/welcome?next=/outside']) {
      expect(safeDemoReturn(target)).toBe('/auth/welcome');
    }
    expect(safeDemoReturn('/auth/welcome')).toBe('/auth/welcome');
    expect(safeDemoReturn('/onboarding')).toBe('/onboarding');
    expect(safeDemoReturn('/onboarding/complete')).toBe('/onboarding/complete');
    expect(safeDemoReturn('/onboarding/complete?next=https://example.com')).toBe('/auth/welcome');
    expect(safeDemoReturn('/workspace')).toBe('/workspace/overview');
    expect(safeDemoReturn('/workspace/overview')).toBe('/workspace/overview');
    expect(safeDemoReturn('/workspace/projects')).toBe('/auth/welcome');
  });
});
