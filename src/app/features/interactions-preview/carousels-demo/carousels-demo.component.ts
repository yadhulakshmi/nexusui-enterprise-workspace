import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CarouselComponent, CarouselSlide } from '../../../shared/ui/carousel/carousel.component';
import { HeadingComponent } from '../../../shared/components/heading/heading.component';
import { CardComponent } from '../../../shared/ui/card/card.component';
import { FeatureCardComponent } from '../../../shared/components/feature-card/feature-card.component';
import { ButtonComponent } from '../../../shared/ui/button/button.component';

interface StorySlide extends CarouselSlide {
  readonly description: string;
  readonly image?: string;
  readonly alt?: string;
  readonly person?: string;
}

@Component({
  selector: 'app-carousels-demo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './carousels-demo.component.html',
  styleUrls: ['./carousels-demo.component.scss'],
  imports: [CarouselComponent, HeadingComponent, CardComponent, FeatureCardComponent, ButtonComponent]
})
export class CarouselsDemoComponent {
  readonly hero: readonly StorySlide[] = [
    { id: 'workspace', label: 'Plan work in one place', description: 'Connect project goals, commitments, and milestones in a shared workspace.', image: 'workspace', alt: 'Workspace sketch with summary, milestones, and project cards.' },
    { id: 'team', label: 'Keep teams aligned', description: 'Make shared ownership and cross-team handoffs visible as work changes.', image: 'collaboration', alt: 'Four teammates connected to a shared project.' },
    { id: 'analytics', label: 'See how delivery changes', description: 'Follow progress over time and review the signals that matter to a team.', image: 'analytics', alt: 'Illustrative delivery trend rising across six observations.' }
  ];
  readonly announcements: readonly StorySlide[] = [
    { id: 'planning', label: 'Planning review', description: 'Review the synthetic Atlas milestones before Friday’s planning session.' },
    { id: 'notes', label: 'Delivery notes', description: 'The sample workstream now includes owners and a clear handoff point.' }
  ];
  readonly features: readonly StorySlide[] = [
    { id: 'schedule', label: 'Milestone scheduling', description: 'Group key dates and handoffs into a shared plan.', image: 'scheduling' },
    { id: 'workflow', label: 'Connected workflows', description: 'Make review and approval steps visible as a project progresses.', image: 'workflow' }
  ];
  readonly testimonials: readonly StorySlide[] = [
    { id: 'ava', label: 'Planning clarity', description: 'Our mock team could see what was ready for review at a glance.', person: 'Ava Lin, fictional delivery lead' },
    { id: 'noah', label: 'Handoff confidence', description: 'The sample timeline gave us one place to explain the handoff.', person: 'Noah Patel, fictional project coordinator' }
  ];
  selectedFeature = '';

  showFeature(label: string): void { this.selectedFeature = 'Selected ' + label + '.'; }
}

