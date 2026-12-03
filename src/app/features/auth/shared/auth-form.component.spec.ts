import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { demoProfiles, demoPassword } from '../../../core/models/auth.model';
import { DemoAuthService } from '../../../core/services/demo-auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { WorkspaceSetupService } from '../../../core/services/workspace-setup.service';
import { AuthFormComponent } from './auth-form.component';

describe('Auth form simulations', () => {
  let page: { mode: string };
  let show: jasmine.Spy;
  let register: jasmine.Spy;
  let login: jasmine.Spy;
  let navigate: jasmine.Spy;
  let openSetup: jasmine.Spy;

  beforeEach(() => {
    page = { mode: 'login' };
    show = jasmine.createSpy('show');
    register = jasmine.createSpy('register');
    login = jasmine.createSpy('login').and.returnValue({ ok: false, reason: 'invalid-credentials' });
    openSetup = jasmine.createSpy('open').and.returnValue({ completed: false });
    TestBed.configureTestingModule({ providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { data: page, queryParamMap: convertToParamMap({}) } } },
      { provide: NotificationService, useValue: { show } },
      { provide: WorkspaceSetupService, useValue: { open: openSetup } },
      { provide: DemoAuthService, useValue: { localProfiles: [], register, login, takeStorageNotice: () => null } }
    ] });
    navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
  });

  it('fills a preset, reveals the demo password on request, and announces an invalid login', fakeAsync(() => {
    const fixture = TestBed.createComponent(AuthFormComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const select = host.querySelector<HTMLSelectElement>('#auth-demo-identity')!;
    select.value = demoProfiles[1].email;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const password = host.querySelector<HTMLInputElement>('#auth-password')!;
    expect(password.value).toBe(demoPassword);
    host.querySelector<HTMLButtonElement>('button[aria-controls="auth-password"]')!.click();
    fixture.detectChanges();
    expect(password.type).toBe('text');

    fixture.componentInstance.submit();
    tick(280);
    fixture.detectChanges();
    expect(login).toHaveBeenCalledOnceWith(demoProfiles[1].email, demoPassword, false);
    expect(host.textContent).toContain('Sign-in failed');
    expect(password.value).toBe('');
    expect(navigate).not.toHaveBeenCalled();
  }));

  it('requires matching passwords and acknowledgment before passing only profile fields to registration', fakeAsync(() => {
    page.mode = 'register';
    register.and.returnValue({ ok: true, session: { profile: demoProfiles[2] } });
    const fixture = TestBed.createComponent(AuthFormComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.form.patchValue({ name: 'Casey Demo', email: 'casey@example.com', password: 'TestDemo!26', confirm: 'DifferentDemo!26' });
    component.submit();
    expect(component.fieldMessage('confirm')).toBe('The passwords must match.');
    expect(register).not.toHaveBeenCalled();

    component.form.patchValue({ confirm: 'TestDemo!26', acknowledge: true });
    component.submit();
    tick(280);
    expect(register).toHaveBeenCalledOnceWith('Casey Demo', 'casey@example.com');
    expect(navigate).toHaveBeenCalledOnceWith('/onboarding');
    expect(component.form.controls.password.value).toBe('');
  }));

  it('defaults a completed demo identity to its workspace after sign-in', fakeAsync(() => {
    login.and.returnValue({ ok: true, session: { profile: demoProfiles[0] } });
    openSetup.and.returnValue({ completed: true });
    const fixture = TestBed.createComponent(AuthFormComponent);
    fixture.detectChanges();
    fixture.componentInstance.choosePreset(demoProfiles[0].email);
    fixture.componentInstance.submit();
    tick(280);
    expect(openSetup.calls.mostRecent().args[0]).toBe(demoProfiles[0]);
    expect(navigate).toHaveBeenCalledOnceWith('/workspace/overview');
  }));

  it('shows a neutral recovery confirmation and an explicit reset link after one submission', fakeAsync(() => {
    page.mode = 'forgot';
    const fixture = TestBed.createComponent(AuthFormComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.form.controls.email.setValue('unknown@example.com');
    component.submit();
    component.submit();
    expect(component.busy()).toBeTrue();
    tick(280);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h1')?.textContent).toContain('Recovery simulation complete');
    expect(host.textContent).toContain('same confirmation for every sample email');
    expect(host.querySelector('a[href="/auth/reset-password"]')).not.toBeNull();
    expect(show).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  }));

  it('validates and clears the new password and provides a way back to login', fakeAsync(() => {
    page.mode = 'reset';
    const fixture = TestBed.createComponent(AuthFormComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.form.patchValue({ password: 'TestDemo!26', confirm: 'TestDemo!26' });
    component.submit();
    tick(280);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h1')?.textContent).toContain('Reset simulation complete');
    expect(host.querySelector('a[href="/auth/login"]')).not.toBeNull();
    expect(component.form.controls.password.value).toBe('');
    expect(component.form.controls.confirm.value).toBe('');
    expect(login).not.toHaveBeenCalled();
    expect(register).not.toHaveBeenCalled();
  }));
});
