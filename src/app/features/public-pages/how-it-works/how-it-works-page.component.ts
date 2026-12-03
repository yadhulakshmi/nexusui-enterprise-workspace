import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { publicAccount, publicPages, publicSections } from '../../../core/models/public-navigation.model';
import { TimelineComponent, TimelineEvent } from '../../../shared/components/timeline/timeline.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { ProductPageEndComponent } from '../product-page-end.component';
import { GuidedDeliveryComponent } from './guided-delivery.component';
import { WorkflowStagesComponent } from './workflow-stages.component';

@Component({
  selector: 'app-how-it-works-page',
  standalone: true,
  imports: [CommonModule, RouterModule, TimelineComponent, RevealDirective, ProductPageEndComponent, GuidedDeliveryComponent, WorkflowStagesComponent],
  templateUrl: './how-it-works-page.component.html',
  styleUrls: ['./how-it-works-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HowItWorksPageComponent {
  readonly page = publicPages['how-it-works'];
  readonly platform = publicPages.platform;
  readonly account = publicAccount;
  readonly nextLinks = [publicSections.workspace, publicSections.planning, publicSections.board, publicSections.engineering, publicSections.analytics];
  readonly timeline: readonly TimelineEvent[] = [
    { id: 'kickoff', title: 'Project kickoff', datetime: '2027-03-01', dateLabel: 'Day 1', state: 'completed', description: 'Agree the project objective and name the delivery owner.' },
    { id: 'plan', title: 'Planning checkpoint', datetime: '2027-03-03', dateLabel: 'Day 3', state: 'completed', description: 'Review priorities, dependencies, and acceptance criteria.' },
    { id: 'execute', title: 'Execution', datetime: '2027-03-06', dateLabel: 'Day 6', state: 'current', description: 'Prepare the pilot and make review assignments visible.' },
    { id: 'review', title: 'Review', datetime: '2027-03-09', dateLabel: 'Day 9', state: 'upcoming', description: 'Compare readiness with open work and available capacity.' },
    { id: 'delivery', title: 'Delivery', datetime: '2027-03-12', dateLabel: 'Day 12', state: 'upcoming', description: 'Record the checkpoint decision and summarize the outcome.' }
  ];
  readonly questions = [
    { question: 'Does the walkthrough save my workspace setup?', answer: 'The public walkthrough is fictional and resets when you leave. Sign in to use the separate onboarding experience and save a demo configuration.' },
    { question: 'Can the walkthrough launch a real project?', answer: 'The walkthrough only shows sample decisions. Real project editing and milestone actions remain planned.' }
  ];
}
