import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';

import { demoProfiles } from '../../core/models/auth.model';
import { emptyWorkspace } from '../../core/models/workspace-setup.model';
import { DemoAuthService } from '../../core/services/demo-auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemePreference, ThemeService } from '../../core/services/theme.service';
import { WorkspaceSetupService } from '../../core/services/workspace-setup.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { OnboardingComponent } from './onboarding.component';

describe('Onboarding wizard', () => {
  let confirmation: Subject<boolean>;
  let store: jasmine.SpyObj<WorkspaceSetupService>;
  const preference = signal<ThemePreference>('system');

  beforeEach(() => {
    preference.set('system');
    confirmation = new Subject<boolean>();
    store = jasmine.createSpyObj<WorkspaceSetupService>('Workspace setup', ['save', 'complete', 'reset'], {
      current: { config: emptyWorkspace('system'), step: 0, furthest: 0, completed: false }
    });
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: DemoAuthService, useValue: { session: { profile: demoProfiles[1] } } },
        { provide: WorkspaceSetupService, useValue: store },
        { provide: ThemeService, useValue: { preference, setPreference: (theme: ThemePreference) => preference.set(theme) } },
        { provide: NotificationService, useValue: { show: jasmine.createSpy('show') } },
        { provide: ConfirmationService, useValue: { confirm: () => confirmation } }
      ]
    });
  });

  it('blocks invalid progress, preserves fields when going back, and skips partially filled team setup', () => {
    const fixture = TestBed.createComponent(OnboardingComponent);
    fixture.detectChanges();
    const wizard = fixture.componentInstance;
    wizard.next();
    wizard.complete();
    expect(store.complete).not.toHaveBeenCalled();
    expect(wizard.index).toBe(1);
    wizard.next();
    expect(wizard.index).toBe(1);
    expect(wizard.error).toContain('required');

    wizard.fields.controls.workspace.patchValue({ name: 'Atlas Studio', organization: 'Demo Company', industry: 'Education' });
    wizard.next();
    expect(wizard.index).toBe(2);
    wizard.addTeammate();
    wizard.previous();
    expect(wizard.index).toBe(1);
    expect(wizard.fields.controls.workspace.controls.name.value).toBe('Atlas Studio');
    wizard.next();
    wizard.skipTeam();
    expect(wizard.index).toBe(3);
    expect(wizard.teammates.length).toBe(0);
    expect(store.save).toHaveBeenCalled();
  });

  it('selects a methodology, changes the shared theme, edits from review, and completes only once', () => {
    const fixture = TestBed.createComponent(OnboardingComponent);
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    store.complete.and.returnValue(true);
    fixture.detectChanges();
    const wizard = fixture.componentInstance;
    wizard.next();
    wizard.fields.controls.workspace.patchValue({ name: 'Atlas', organization: 'Demo Company', industry: 'Education' });
    wizard.next();
    wizard.skipTeam();
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(wizard.index).toBe(3);
    const kanban = root.querySelector<HTMLInputElement>('.content:not([inert]) input[type="radio"][value="Kanban"]');
    if (!kanban) {
      fail('The active methodology step must render the Kanban radio.');
      return;
    }
    kanban.click();
    expect(wizard.fields.controls.methodology.value).toBe('Kanban');
    wizard.next();
    wizard.fields.controls.template.setValue('Client delivery');
    wizard.next();
    wizard.fields.controls.preferences.controls.theme.setValue('dark');
    expect(preference()).toBe('dark');
    wizard.next();
    expect(wizard.index).toBe(6);
    wizard.go(1);
    expect(wizard.fields.controls.workspace.controls.name.value).toBe('Atlas');
    wizard.go(6);
    expect(wizard.fields.controls.methodology.value).toBe('Kanban');
    wizard.complete();
    wizard.complete();
    expect(store.complete).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledOnceWith('/onboarding/complete', { replaceUrl: true });
  });

  it('clears the draft only after a confirmation result', () => {
    const fixture = TestBed.createComponent(OnboardingComponent);
    fixture.detectChanges();
    const wizard = fixture.componentInstance;
    wizard.next();
    wizard.fields.controls.workspace.controls.name.setValue('Atlas');
    wizard.confirmReset();
    confirmation.next(false);
    expect(store.reset).not.toHaveBeenCalled();
    expect(wizard.fields.controls.workspace.controls.name.value).toBe('Atlas');
    wizard.confirmReset();
    confirmation.next(true);
    expect(store.reset).toHaveBeenCalledOnceWith('system');
    expect(wizard.fields.controls.workspace.controls.name.value).toBe('');
    expect(wizard.index).toBe(0);
  });
});
