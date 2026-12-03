import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, inject, OnDestroy, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { finalize, timer } from 'rxjs';

import { onboardingPath, safeDemoReturn } from '../../../core/guards/demo-auth.guard';
import { AuthResult, demoPassword, demoProfiles, roleLabels } from '../../../core/models/auth.model';
import { workspaceOverviewPath } from '../../../core/models/workspace-navigation.model';
import { DemoAuthService } from '../../../core/services/demo-auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ThemeService } from '../../../core/services/theme.service';
import { WorkspaceSetupService } from '../../../core/services/workspace-setup.service';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { fieldError } from '../../../shared/ui/field/validation';
import { AuthFieldComponent } from './auth-field.component';
import { demoPasswordRules, matchingPasswords } from './password-validation';
import { PasswordStrengthComponent } from './password-strength.component';

type FormMode = 'login' | 'register' | 'forgot' | 'reset';
type TextField = 'name' | 'email' | 'password' | 'confirm';

@Component({
  selector: 'app-auth-form',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, AuthFieldComponent, ButtonComponent, PasswordStrengthComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-form.component.html',
  styleUrls: ['./auth-form.component.scss']
})
export class AuthFormComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly builder = inject(FormBuilder).nonNullable;
  private readonly auth = inject(DemoAuthService);
  private readonly notices = inject(NotificationService);
  private readonly setup = inject(WorkspaceSetupService);
  private readonly theme = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly mode = this.route.snapshot.data['mode'] as FormMode;
  readonly requiresStrength = this.mode === 'register' || this.mode === 'reset';
  readonly presets = demoProfiles;
  readonly localProfiles = this.auth.localProfiles;
  readonly roles = roleLabels;
  readonly credential = demoPassword;
  readonly copy: Record<FormMode, { title: string; action: string; description: string }> = {
    login: { title: 'Sign in to the demo', action: 'Sign in', description: 'Choose a fictional identity to start a NexusUI session.' },
    register: { title: 'Create a demo profile', action: 'Create demo profile', description: 'Use a made-up name, email, and password to try registration.' },
    forgot: { title: 'Try password recovery', action: 'Simulate recovery request', description: 'Enter a sample email to see the confirmation screen. This demo sends no email.' },
    reset: { title: 'Try a password reset', action: 'Simulate password reset', description: 'Use a made-up password to try the validation flow. A demo reset does not change sign-in credentials.' }
  };

  readonly form = this.builder.group({
    name: this.builder.control({ value: '', disabled: this.mode !== 'register' },
      [Validators.required, Validators.maxLength(80), Validators.pattern(/\S/)]),
    email: this.builder.control({ value: '', disabled: this.mode === 'reset' },
      [Validators.required, Validators.email, Validators.maxLength(254)]),
    password: this.builder.control({ value: '', disabled: this.mode === 'forgot' },
      this.requiresStrength ? [Validators.required, demoPasswordRules] : Validators.required),
    confirm: this.builder.control({ value: '', disabled: !this.requiresStrength }, Validators.required),
    remember: false,
    acknowledge: this.builder.control({ value: false, disabled: this.mode !== 'register' }, Validators.requiredTrue)
  }, { validators: matchingPasswords });

  readonly busy = signal(false);
  readonly completed = signal(false);
  readonly message = signal('');
  submitted = false;

  fieldMessage(field: TextField): string {
    const control = this.form.controls[field];
    const error = fieldError(control, {
      required: 'This field is required.',
      email: 'Enter an email address in the correct format.',
      maxlength: 'This value is too long.',
      pattern: 'Enter a name with at least one visible character.',
      passwordRules: 'Meet all five demo password requirements.'
    }, this.submitted);
    if (!error && field === 'confirm' && (control.touched || this.submitted) && this.form.hasError('passwordMismatch')) {
      return 'The passwords must match.';
    }
    return error;
  }

  choosePreset(email: string): void {
    if (!this.busy() && this.presets.some(profile => profile.email === email)) {
      this.form.patchValue({ email, password: this.credential });
      this.message.set('');
    }
  }

  resume(email: string): void {
    this.run(() => this.finish(this.auth.useLocalProfile(email, this.form.controls.remember.value), 'Demo session started.'));
  }

  submit(): void {
    if (this.busy() || this.completed()) {
      return;
    }
    this.submitted = true;
    this.message.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.changeDetector.detectChanges();
      this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }

    this.run(() => {
      const { name, email, password, remember } = this.form.getRawValue();
      switch (this.mode) {
        case 'login':
          this.finish(this.auth.login(email, password, remember), 'Signed in to the demo.');
          break;
        case 'register':
          this.finish(this.auth.register(name, email), 'Demo profile created.');
          break;
        case 'forgot':
        case 'reset':
          this.completed.set(true);
          this.notices.show(this.mode === 'forgot' ? 'Recovery simulation completed.' : 'Reset simulation completed.', { tone: 'success' });
          this.changeDetector.detectChanges();
          this.host.nativeElement.querySelector<HTMLElement>('#auth-complete')?.focus();
          break;
      }
      this.clearPasswords();
    });
  }

  ngOnDestroy(): void {
    this.clearPasswords();
  }

  private run(action: () => void): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    timer(280).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busy.set(false))
    ).subscribe(action);
  }

  private finish(result: AuthResult, success: string): void {
    if (!result.ok) {
      const error = result.reason === 'duplicate-identity' ? 'That email already belongs to a demo identity.'
        : result.reason === 'invalid-profile' ? 'Enter a fictional name and a valid sample email.'
        : 'Sign-in failed. Check the sample email and demo password.';
      this.message.set(error);
      this.notices.show(error, { tone: 'error' });
      return;
    }
    this.notices.show(success, { tone: 'success' });
    const storageNotice = this.auth.takeStorageNotice();
    if (storageNotice) {
      this.notices.show(storageNotice, { tone: 'warning' });
    }
    const returnTo = this.route.snapshot.queryParamMap.get('returnTo');
    if (this.mode === 'register') {
      void this.router.navigateByUrl(onboardingPath);
    } else {
      const completed = returnTo === null && this.setup.open(result.session.profile, this.theme.preference()).completed;
      void this.router.navigateByUrl(completed ? workspaceOverviewPath : safeDemoReturn(returnTo));
    }
  }

  private clearPasswords(): void {
    this.form.patchValue({ password: '', confirm: '' }, { emitEvent: false });
  }
}
