import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { AvatarComponent } from '../../../shared/ui/avatar/avatar.component';
import { AvatarGroupComponent } from '../../../shared/ui/avatar-group/avatar-group.component';
import { BadgeComponent, ProjectHealth, TaskPriority } from '../../../shared/ui/badge/badge.component';
import { ProgressComponent } from '../../../shared/ui/progress/progress.component';
import { SampleKanbanComponent } from './sample-kanban.component';

@Component({
  selector: 'nx-feature-previews',
  standalone: true,
  imports: [CommonModule, RouterModule, RevealDirective, AvatarComponent, AvatarGroupComponent, BadgeComponent, ProgressComponent, SampleKanbanComponent],
  templateUrl: './feature-previews.component.html',
  styleUrls: ['./feature-previews.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FeaturePreviewsComponent {
  readonly members = [
    { name: 'Noor Bell', role: 'Delivery', capacity: 72, availability: 'Available' },
    { name: 'Maya Chen', role: 'Design', capacity: 93, availability: 'Limited' },
    { name: 'Ravi Silveira', role: 'Quality assurance', capacity: 58, availability: 'Available' }
  ];
  readonly projects: readonly { name: string; milestone: string; progress: number; health: ProjectHealth; priority: TaskPriority }[] = [
    { name: 'Customer portal refresh', milestone: 'Pilot review · Week 3', progress: 72, health: 'on-track', priority: 'high' },
    { name: 'Support intake redesign', milestone: 'Readiness check · Week 4', progress: 49, health: 'at-risk', priority: 'urgent' },
    { name: 'Reporting handoff', milestone: 'Acceptance · Week 5', progress: 88, health: 'on-track', priority: 'medium' }
  ];
  readonly checkpoints = [
    { day: 'Monday', detail: 'Scope sign-off' }, { day: 'Tuesday', detail: 'Design handoff' },
    { day: 'Wednesday', detail: 'Release review' }, { day: 'Thursday', detail: 'Pilot checkpoint' },
    { day: 'Friday', detail: 'Readiness decision' }
  ];
  readonly tools = [
    { label: 'Global search and command palette', description: 'Use Ctrl+K or Command+K inside the workspace to find available destinations, actions, and theme preferences.' },
    { label: 'Notifications', description: 'Review and mark local setup and welcome notices as read. Demo identity scopes the saved read state.' },
    { label: 'Role-aware navigation', description: 'The menu reflects the fictional role. A frontend visibility setting does not enforce server authorization.' },
    { label: 'Workspace preferences', description: 'Save a configuration during onboarding and switch between Light, Dark, or System through the theme control.' }
  ];
}
