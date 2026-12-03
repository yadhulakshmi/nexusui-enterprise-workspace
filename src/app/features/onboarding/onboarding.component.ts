import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { take } from 'rxjs';

import { onboardingCompletePath } from '../../core/guards/demo-auth.guard';
import { roleLabels } from '../../core/models/auth.model';
import {
  dateFormats, DemoTeammate, emptyWorkspace, fictionalEmail, identities, industries, inviteRoles, landingPages,
  maxTeammates, reviewStep, sizes, structures, views, weekStarts, WorkspaceConfiguration, WorkspaceSetup, workspaceIdentifier
} from '../../core/models/workspace-setup.model';
import { firstIncompleteStep } from '../../core/models/workspace-setup.validation';
import { DemoAuthService } from '../../core/services/demo-auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';
import { WorkspaceSetupService } from '../../core/services/workspace-setup.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { StepperComponent } from '../../shared/components/stepper/stepper.component';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { ProgressComponent } from '../../shared/ui/progress/progress.component';
import { SetupChoiceComponent } from './setup-choice.component';
import { methodOptions, templateOptions } from './setup-options';

type TeammateForm = FormGroup<{ name: FormControl<string>; email: FormControl<string>; role: FormControl<DemoTeammate['role']> }>;

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, StepperComponent, ButtonComponent, ProgressComponent, SetupChoiceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './onboarding.component.html',
  styleUrls: ['./onboarding.component.scss']
})
export class OnboardingComponent implements OnInit, OnDestroy {
  private readonly auth = inject(DemoAuthService);
  private readonly store = inject(WorkspaceSetupService);
  private readonly theme = inject(ThemeService);
  private readonly builder = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly notices = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly destroyed = inject(DestroyRef);
  private readonly change = inject(ChangeDetectorRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  @ViewChild(StepperComponent) private stepper!: StepperComponent;

  readonly profile = this.auth.session!.profile;
  readonly role = roleLabels[this.profile.role];
  private readonly saved = this.store.current ?? this.store.open(this.profile, this.theme.preference());
  private readonly config = this.saved.config;
  readonly initialIndex = this.saved.step;
  index = this.initialIndex;
  furthest = this.saved.furthest;
  error = '';
  saving = false;
  resetting = false;
  private alive = true;

  readonly industries = industries;
  readonly identities = identities;
  readonly sizes = sizes;
  readonly structures = structures;
  readonly inviteRoles = inviteRoles;
  readonly views = views;
  readonly dates = dateFormats;
  readonly weeks = weekStarts;
  readonly landings = landingPages;
  readonly methodOptions = methodOptions;
  readonly templateOptions = templateOptions;
  readonly maxTeammates = maxTeammates;
  readonly review = reviewStep;
  readonly stepNames = ['Welcome', 'Workspace', 'Team', 'Method', 'Template', 'Preferences', 'Review'];
  readonly descriptions = ['Connect your work', 'Create an identity', 'Work together', 'Set your approach', 'Choose a starting point', 'Make it yours', 'Confirm your workspace'];
  readonly artwork = [
    'assets/onboarding/workspace-network.svg', 'assets/interactions/workspace.svg', 'assets/interactions/collaboration.svg',
    'assets/interactions/workflow.svg', 'assets/interactions/scheduling.svg', 'assets/interactions/analytics.svg',
    'assets/onboarding/workspace-ready.svg'
  ];
  readonly fields = this.builder.group({
    workspace: this.builder.group({
      name: [this.config.workspace.name, [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)]],
      organization: [this.config.workspace.organization, [Validators.required, Validators.pattern(/\S/), Validators.maxLength(80)]],
      industry: [this.config.workspace.industry, Validators.required],
      description: [this.config.workspace.description, Validators.maxLength(240)],
      identity: this.config.workspace.identity
    }),
    team: this.builder.group({
      size: this.config.team.size, department: [this.config.team.department, Validators.maxLength(60)],
      structure: this.config.team.structure,
      teammates: this.builder.array<TeammateForm>(this.config.team.teammates.map(person => this.teammate(person)))
    }),
    methodology: [this.config.methodology, Validators.required],
    template: [this.config.template, Validators.required],
    preferences: this.builder.group({ ...this.config.preferences })
  });

  get teammates() { return this.fields.controls.team.controls.teammates; }
  get identifier(): string { return workspaceIdentifier(this.fields.controls.workspace.controls.name.value); }
  get storageIssue(): boolean { return this.store.storageIssue; }

  ngOnInit(): void {
    this.theme.setPreference(this.config.preferences.theme);
    this.fields.controls.preferences.controls.theme.valueChanges.pipe(takeUntilDestroyed(this.destroyed))
      .subscribe(theme => this.theme.setPreference(theme));
    this.fields.valueChanges.pipe(takeUntilDestroyed(this.destroyed)).subscribe(() => this.save());
  }

  ngOnDestroy(): void { this.alive = false; }

  addTeammate(): void {
    if (this.teammates.length < maxTeammates) {
      this.teammates.push(this.teammate({ name: '', email: '', role: 'Collaborator' }));
    }
  }

  previous(): void { this.go(this.index - 1); }

  skipTeam(): void {
    this.teammates.clear({ emitEvent: false });
    this.fields.controls.team.patchValue({ size: '', department: '', structure: '' }, { emitEvent: false });
    this.next();
  }

  next(): void {
    if (this.index >= reviewStep || this.saving) { return; }
    const invalid = firstIncompleteStep(this.fields.getRawValue());
    if (this.index >= invalid || (this.index === 1 && this.fields.controls.workspace.invalid)
      || (this.index === 2 && this.fields.controls.team.invalid)) {
      this.error = invalid === 2
        ? 'Give each teammate a name and a unique @example.com address, or skip team setup.'
        : 'Complete the required fields on this step to continue.';
      this.fields.markAllAsTouched();
      this.focusLater('setup-error');
      return;
    }
    this.furthest = Math.max(this.furthest, this.index + 1);
    this.go(this.index + 1);
  }

  go(index: number): void {
    if (index < 0 || index > this.furthest || index === this.index) { return; }
    this.change.detectChanges();
    this.stepper.moveTo(index);
  }

  selected(index: number): void {
    this.index = index;
    this.error = '';
    this.save();
    this.focusLater('setup-step-' + index);
  }

  exit(): void {
    this.save();
    this.notices.show(this.storageIssue ? 'Draft kept for this app run.' : 'Draft saved. Resume from your welcome page.', { tone: this.storageIssue ? 'warning' : 'success' });
    void this.router.navigateByUrl('/auth/welcome');
  }

  confirmReset(): void {
    if (this.resetting || this.saving) { return; }
    this.resetting = true;
    this.confirmation.confirm({ title: 'Reset workspace draft?', description: 'Your saved setup choices will be cleared.', confirmLabel: 'Reset draft', variant: 'destructive' })
      .pipe(take(1), takeUntilDestroyed(this.destroyed)).subscribe(confirmed => {
        this.resetting = false;
        if (!confirmed) { return; }
        this.go(0);
        this.furthest = 0;
        this.error = '';
        this.teammates.clear({ emitEvent: false });
        this.fields.reset(emptyWorkspace(this.theme.preference()), { emitEvent: false });
        this.store.reset(this.theme.preference());
        this.notices.show('Workspace draft reset.', { tone: 'success' });
        this.focusLater('setup-step-0');
      });
  }

  complete(): void {
    if (this.saving) { return; }
    if (this.fields.invalid || !this.store.complete(this.draft())) {
      this.error = 'Review required workspace, team, methodology, and template details before completing setup.';
      this.focusLater('setup-error');
      return;
    }
    this.saving = true;
    this.notices.show(this.storageIssue ? 'Workspace ready for this app run.' : 'Demo workspace setup complete.', { tone: this.storageIssue ? 'warning' : 'success' });
    void this.router.navigateByUrl(onboardingCompletePath, { replaceUrl: true });
  }

  private save(): void {
    const allowed = firstIncompleteStep(this.fields.getRawValue());
    this.furthest = Math.min(this.furthest, allowed);
    this.store.save(this.draft());
  }

  private draft(): WorkspaceSetup {
    return { config: this.fields.getRawValue(), step: this.index, furthest: this.furthest, completed: false };
  }

  private teammate(person: DemoTeammate): TeammateForm {
    return this.builder.group({
      name: [person.name, [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)]],
      email: [person.email, [Validators.required, Validators.pattern(fictionalEmail), Validators.maxLength(120)]],
      role: person.role
    });
  }

  private focusLater(id: string): void {
    queueMicrotask(() => {
      if (this.alive) {
        this.change.detectChanges();
        this.host.nativeElement.querySelector<HTMLElement>('#' + id)?.focus();
      }
    });
  }
}
