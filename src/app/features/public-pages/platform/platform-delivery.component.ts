import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { publicSections } from '../../../core/models/public-navigation.model';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { AvatarComponent } from '../../../shared/ui/avatar/avatar.component';
import { BadgeComponent } from '../../../shared/ui/badge/badge.component';
import { ProgressComponent } from '../../../shared/ui/progress/progress.component';

@Component({
  selector: 'nx-platform-delivery',
  standalone: true,
  imports: [CommonModule, RouterModule, RevealDirective, AvatarComponent, BadgeComponent, ProgressComponent],
  templateUrl: './platform-delivery.component.html',
  styleUrls: ['./platform-delivery.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PlatformDeliveryComponent {
  readonly sections = publicSections;
  readonly teams = [
    { name: 'Noor Bell', role: 'Project manager', handoff: 'Aligns scope and owners' },
    { name: 'Leo Mensah', role: 'Engineering', handoff: 'Prepares the release' },
    { name: 'Maya Chen', role: 'Design', handoff: 'Reviews the workflow' },
    { name: 'Ravi Silveira', role: 'Quality assurance', handoff: 'Validates the checkpoint' },
    { name: 'Inez Brooks', role: 'Operations', handoff: 'Coordinates rollout' },
    { name: 'Ari Reyes', role: 'Administration', handoff: 'Maintains demo setup' }
  ];
  readonly layers = [
    { name: 'User experience', description: 'Angular serves independent public pages and a protected demo workspace shell.' },
    { name: 'Workspace navigation', description: 'The shell exposes demo role visibility, search, the command palette, notifications, and theme settings.' },
    { name: 'Business capabilities', description: 'Onboarding and the overview are available. Full projects, tasks, and team modules are planned.' },
    { name: 'Shared data and services', description: 'Browser services hold demo identity and preferences. The dashboard reads a synthetic repository. JSON Server is planned for mock API reads.' },
    { name: 'Presentation and visualization', description: 'The shared design system provides accessible controls. The protected overview loads ECharts separately.' }
  ];
  layer = this.layers[0];
}
