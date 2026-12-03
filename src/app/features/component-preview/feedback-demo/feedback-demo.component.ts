import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService, NotificationTone } from '../../../core/services/notification.service';
import { ConfirmationService } from '../../../shared/components/confirmation-dialog/confirmation.service';
import { ContentState, ContentStateComponent } from '../../../shared/components/content-state/content-state.component';
import { HeadingComponent } from '../../../shared/components/heading/heading.component';
import { AlertComponent } from '../../../shared/ui/alert/alert.component';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { CardComponent } from '../../../shared/ui/card/card.component';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

interface StateExample {
  readonly variant: ContentState;
  readonly heading: string;
  readonly description: string;
  readonly action: string;
  readonly secondary?: string;
}

@Component({
  selector: 'app-feedback-demo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './feedback-demo.component.html',
  styleUrls: ['./feedback-demo.component.scss'],
  imports: [CommonModule, ContentStateComponent, HeadingComponent, AlertComponent, ButtonComponent, CardComponent, SkeletonComponent]
})
export class FeedbackDemoComponent {
  readonly states: readonly StateExample[] = [
    { variant: 'projects', heading: 'No projects', description: 'This workspace has no projects yet.', action: 'Plan a project' },
    { variant: 'search', heading: 'No search matches', description: 'Try a shorter search or clear your filters.', action: 'Clear filters' },
    { variant: 'notifications', heading: 'You’re caught up', description: 'New workspace updates will appear here.', action: 'Check again' },
    { variant: 'data', heading: 'No report data', description: 'Choose another reporting period to see results.', action: 'Change period' },
    { variant: 'error', heading: 'Report couldn’t load', description: 'Retry to request the report again.', action: 'Retry', secondary: 'View details' }
  ];

  alertVisible = true;
  loading = true;
  readonly dialogResult = signal('');
  stateResult = '';

  constructor(readonly notifications: NotificationService, private readonly confirmation: ConfirmationService) {}

  toast(tone: NotificationTone): void {
    const messages: Record<NotificationTone, string> = {
      success: 'Preview preferences saved.',
      error: 'The sample report could not be loaded.',
      warning: 'Two sample records need review.',
      info: 'A new preview is available.'
    };
    this.notifications.show(messages[tone], { tone, action: 'Dismiss' });
  }

  confirm(destructive: boolean): void {
    this.confirmation.confirm({
      title: destructive ? 'Discard sample changes?' : 'Approve sample view?',
      description: destructive ? 'This demonstration records your choice only.' : 'Confirm to preview the approval result.',
      confirmLabel: destructive ? 'Discard sample' : 'Approve sample',
      variant: destructive ? 'destructive' : 'standard'
    }).subscribe(confirmed => {
      this.dialogResult.set(confirmed ? 'Confirmed the sample action.' : 'Cancelled the sample action.');
    });
  }

  stateAction(label: string, heading: string): void {
    this.stateResult = label + ' selected for “' + heading + '”.';
  }
}

