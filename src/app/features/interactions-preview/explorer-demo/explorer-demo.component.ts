import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AccordionComponent } from '../../../shared/ui/accordion/accordion.component';
import { AccordionPanelComponent } from '../../../shared/ui/accordion/accordion-panel.component';
import { TabsComponent } from '../../../shared/ui/tabs/tabs.component';
import { HeadingComponent } from '../../../shared/components/heading/heading.component';
import { TimelineComponent, TimelineEvent } from '../../../shared/components/timeline/timeline.component';
import { BadgeComponent } from '../../../shared/ui/badge/badge.component';
import { CardComponent } from '../../../shared/ui/card/card.component';

@Component({
  selector: 'app-explorer-demo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './explorer-demo.component.html',
  styleUrls: ['./explorer-demo.component.scss'],
  imports: [AccordionComponent, AccordionPanelComponent, TabsComponent, HeadingComponent, TimelineComponent, BadgeComponent, CardComponent]
})
export class ExplorerDemoComponent {
  readonly milestones: readonly TimelineEvent[] = [
    { id: 'scope', title: 'Scope agreed', datetime: '2027-02-04', dateLabel: 'Feb 4', state: 'completed', description: 'Owners signed off on delivery goals.' },
    { id: 'review', title: 'Pilot review', datetime: '2027-02-11', dateLabel: 'Feb 11', state: 'current', description: 'Review the pilot with the rollout team.' },
    { id: 'launch', title: 'Rollout window', datetime: '2027-02-18', dateLabel: 'Feb 18', state: 'upcoming', description: 'Release after pilot approval.' }
  ];
  readonly activity: readonly TimelineEvent[] = [
    { id: 'shared', title: 'Mira shared the pilot brief', datetime: '2027-02-10T09:00:00Z', dateLabel: 'Feb 10, 09:00 UTC', state: 'completed' },
    { id: 'blocked', title: 'Review checklist is missing an owner', datetime: '2027-02-10T11:15:00Z', dateLabel: 'Feb 10, 11:15 UTC', state: 'error', actionLabel: 'Inspect issue' },
    { id: 'handoff', title: 'Team is reviewing the handoff', datetime: '2027-02-11T13:30:00Z', dateLabel: 'Feb 11, 13:30 UTC', state: 'current' }
  ];
  readonly delivery: readonly TimelineEvent[] = [
    { id: 'brief', title: 'Brief', datetime: '2027-02-05', dateLabel: 'Feb 5', state: 'completed' },
    { id: 'pilot', title: 'Pilot', datetime: '2027-02-09', dateLabel: 'Feb 9', state: 'completed' },
    { id: 'approval', title: 'Approval', datetime: '2027-02-12', dateLabel: 'Feb 12', state: 'current', icon: '◇' },
    { id: 'release', title: 'Release', datetime: '2027-02-18', dateLabel: 'Feb 18', state: 'upcoming' }
  ];
  selectedTab = 0;
  timelineResult = '';

  inspect(event: TimelineEvent): void { this.timelineResult = event.title + '. Assign a reviewer before approval.'; }
}

