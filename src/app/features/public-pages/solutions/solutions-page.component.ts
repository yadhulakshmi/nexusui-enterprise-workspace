import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { publicPages, publicSections } from '../../../core/models/public-navigation.model';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { BadgeComponent } from '../../../shared/ui/badge/badge.component';
import { ProgressComponent } from '../../../shared/ui/progress/progress.component';
import { ProductPageEndComponent } from '../product-page-end.component';
import { SolutionScenariosComponent } from './solution-scenarios.component';

@Component({
  selector: 'app-solutions-page',
  standalone: true,
  imports: [CommonModule, RouterModule, RevealDirective, BadgeComponent, ProgressComponent, ProductPageEndComponent, SolutionScenariosComponent],
  templateUrl: './solutions-page.component.html',
  styleUrls: ['./solutions-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SolutionsPageComponent {
  readonly pages = publicPages;
  readonly roles = [
    { link: publicSections.managers, target: publicSections.planning, image: 'assets/landing/delivery.svg',
      challenge: 'Find which milestone needs a decision when project updates arrive in different places.',
      approach: 'Start with portfolio health, compare completion trends and workload, then identify a workstream to review.',
      details: 'The signed-in dashboard displays synthetic health and delivery signals today. Project plans, task prioritization, and milestone editing are planned.',
      activities: ['Check the release milestone', 'Review a delayed workstream', 'Share the reporting view'] },
    { link: publicSections.engineering, target: publicSections.board, image: 'assets/public/features-console.svg',
      challenge: 'Keep work priorities and dependencies visible while reviews happen across a release.',
      approach: 'Trace a sample sprint from ready tasks to build, review, and completion.',
      details: 'The public board supports sample priority filtering and stage moves. Sprint management and source-control integration remain planned.',
      activities: ['Confirm a dependency', 'Prioritize a fix', 'Send a sample card for review'] },
    { link: publicSections.designQa, target: publicSections.workspace, image: 'assets/public/solution-relay.svg',
      challenge: 'A design decision and its acceptance criteria can separate during development.',
      approach: 'Carry design intent through engineering review and a named quality checkpoint.',
      details: 'The handoff is illustrative. It shows ownership, evidence and sign-off without sending files or messages.',
      activities: ['Review the design handoff', 'Validate keyboard and text behavior', 'Escalate a blocker to the project manager'] },
    { link: publicSections.operations, target: publicSections.analytics, image: 'assets/landing/signals.svg',
      challenge: 'A release may fit the schedule while exceeding an operations team’s capacity.',
      approach: 'Compare allocated hours with capacity before confirming a delivery window.',
      details: 'The protected overview displays department workload from synthetic records. Booking resources and editing schedules are planned.',
      activities: ['Compare department workload', 'Move a sample checkpoint', 'Report remaining readiness risks'] },
    { link: publicSections.administrators, target: publicSections.productivity, image: 'assets/workspace/workspace-overview.svg',
      challenge: 'People need a usable workspace and a clear starting point for their demo role.',
      approach: 'Set workspace preferences, inspect role-aware navigation, and use the palette and notification center.',
      details: 'The demo includes theme preferences and local notifications. Central organization management is planned. Client-side visibility provides no server authorization.',
      activities: ['Review workspace setup', 'Switch appearance', 'Open configuration from the command palette'] }
  ];
  readonly sampleProjects = [
    { title: 'Portal pilot', milestone: 'Readiness review', progress: 74, health: 'on-track' },
    { title: 'Support handoff', milestone: 'Acceptance review', progress: 48, health: 'at-risk' }
  ] as const;
  readonly questions = [
    { question: 'Can several teams use the same live project?', answer: 'The examples illustrate shared ownership. Live project collaboration requires future backend and business modules.' },
    { question: 'Where can I review portfolio health?', answer: 'Sign in with a demo identity and open Overview after workspace setup. Its charts use synthetic project and workload data.' }
  ];
  selected = this.roles[0];
}
