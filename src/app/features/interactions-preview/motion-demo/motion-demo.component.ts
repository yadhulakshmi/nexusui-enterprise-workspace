import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

import { HeadingComponent } from '../../../shared/components/heading/heading.component';
import { ExpandableCardComponent } from '../../../shared/components/expandable-card/expandable-card.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { AnimatedNumberComponent } from '../../../shared/ui/animated-number/animated-number.component';
import { ButtonComponent } from '../../../shared/ui/button/button.component';

@Component({
  selector: 'app-motion-demo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './motion-demo.component.html',
  styleUrls: ['./motion-demo.component.scss'],
  imports: [CommonModule, HeadingComponent, ExpandableCardComponent, RevealDirective, AnimatedNumberComponent, ButtonComponent]
})
export class MotionDemoComponent {
  readonly diagrams = [
    { id: 'workspace', label: 'Workspace', alt: 'Workspace sketch with summary, milestones, and project cards.', detail: 'A workspace brings the project summary and delivery signals together.' },
    { id: 'collaboration', label: 'Collaboration', alt: 'Four teammates connected to a shared project.', detail: 'Team members coordinate through a shared project and defined ownership.' },
    { id: 'analytics', label: 'Analytics', alt: 'Illustrative delivery trend rising across six observations.', detail: 'Progress trends help a team notice changes worth investigating.' },
    { id: 'workflow', label: 'Workflow', alt: 'A review checkpoint connects three workflow stages.', detail: 'The approval checkpoint makes the handoff between review and delivery explicit.' },
    { id: 'scheduling', label: 'Scheduling', alt: 'Two marked milestones on a calendar.', detail: 'Teams can plan key dates around a pilot and rollout window.' }
  ];
  laterPeriod = false;
  selected = 0;
  detailAction = '';

  get diagram() { return this.diagrams[this.selected]; }
}

