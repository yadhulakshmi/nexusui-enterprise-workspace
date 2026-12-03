import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { publicPages } from '../../../core/models/public-navigation.model';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { TabsComponent } from '../../../shared/ui/tabs/tabs.component';
import { ProductPageEndComponent } from '../product-page-end.component';
import { PlatformDeliveryComponent } from './platform-delivery.component';
import { WorkspaceEcosystemComponent } from './workspace-ecosystem.component';

@Component({
  selector: 'app-platform-page',
  standalone: true,
  imports: [CommonModule, RouterModule, RevealDirective, TabsComponent, ProductPageEndComponent, PlatformDeliveryComponent, WorkspaceEcosystemComponent],
  templateUrl: './platform-page.component.html',
  styleUrls: ['./platform-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PlatformPageComponent {
  readonly pages = publicPages;
  readonly experiences = [
    { label: 'Workspace', status: 'Implemented', image: 'assets/workspace/workspace-overview.svg',
      title: 'A home for the portfolio', detail: 'Save the demo workspace configuration and revisit its methodology, role, and preferences from the Overview.' },
    { label: 'Projects', status: 'Illustrative', image: 'assets/landing/delivery.svg',
      title: 'Read delivery at a glance', detail: 'The public portfolio shows milestones, priorities, progress, and ownership. Full project editing is planned.' },
    { label: 'Tasks', status: 'Illustrative', image: 'assets/public/features-console.svg',
      title: 'Find the next action', detail: 'Try priority filtering and moving a fictional task on the Features board. These changes stay in the preview.' },
    { label: 'Teams', status: 'Illustrative', image: 'assets/landing/people.svg',
      title: 'See who owns the handoff', detail: 'Fictional teams demonstrate roles and available capacity. Organization-wide collaboration remains planned.' },
    { label: 'Analytics', status: 'Implemented', image: 'assets/landing/signals.svg',
      title: 'Understand delivery signals', detail: 'The protected overview computes delivery, health, and workload from the synthetic dataset and provides accessible data tables.' }
  ];
  readonly questions = [
    { question: 'What can I try in the workspace today?', answer: 'Try demo sign-in, configure a workspace, search available actions, and explore the synthetic dashboard.' },
    { question: 'Does the platform connect to a production backend?', answer: 'The current workspace runs in the browser with fictional identities and local state. A future JSON Server integration is planned for mock API reads.' },
    { question: 'Are the delivery metrics from real teams?', answer: 'No. The examples and dashboard illustrate how the views work with synthetic records.' }
  ];
  selected = 0;
}
