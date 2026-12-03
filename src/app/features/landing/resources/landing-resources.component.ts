import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TimelineComponent, TimelineEvent } from '../../../shared/components/timeline/timeline.component';
import { AccordionComponent } from '../../../shared/ui/accordion/accordion.component';
import { AccordionPanelComponent } from '../../../shared/ui/accordion/accordion-panel.component';
import { AvatarComponent, Person } from '../../../shared/ui/avatar/avatar.component';
import { CarouselComponent, CarouselSlide } from '../../../shared/ui/carousel/carousel.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

interface Testimonial extends CarouselSlide {
  readonly quote: string;
  readonly person: Person;
  readonly role: string;
}

import { themeFaq } from '../../public-pages/faq/faq.data';
import { publicPages } from '../../../core/models/public-navigation.model';

@Component({
  selector: 'app-landing-resources',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-resources.component.html',
  styleUrls: ['./landing-resources.component.scss'],
  imports: [CommonModule, RouterModule, TimelineComponent, AccordionComponent, AccordionPanelComponent, AvatarComponent, CarouselComponent, RevealDirective]
})
export class LandingResourcesComponent {
  readonly pages = publicPages;
  readonly workflow: readonly TimelineEvent[] = [
    { id: 'workspace', title: '1. Create a workspace', datetime: '2027-02-01', dateLabel: 'Feb 1', state: 'completed', description: 'Give the team a shared home for delivery.' },
    { id: 'projects', title: '2. Organize projects', datetime: '2027-02-03', dateLabel: 'Feb 3', state: 'completed', description: 'Define milestones and project scope.' },
    { id: 'assign', title: '3. Assign tasks and teams', datetime: '2027-02-06', dateLabel: 'Feb 6', state: 'current', description: 'Match priorities to owners and capacity.' },
    { id: 'track', title: '4. Track progress', datetime: '2027-02-11', dateLabel: 'Feb 11', state: 'upcoming', description: 'Review what is ready and what needs help.' },
    { id: 'review', title: '5. Review performance', datetime: '2027-02-18', dateLabel: 'Feb 18', state: 'upcoming', description: 'Capture lessons for the next delivery cycle.' }
  ];
  readonly stories: readonly Testimonial[] = [
    { id: 'ria', label: 'Delivery planning', quote: 'I could explain what was ready for review and what still needed a decision without pulling up three different views.', person: { name: 'Ria Desai' }, role: 'Fictional delivery lead' },
    { id: 'eli', label: 'Team handoffs', quote: 'Seeing the owner and the next milestone together made the handoff easier to explain during our planning exercise.', person: { name: 'Eli Morgan' }, role: 'Fictional team coordinator' },
    { id: 'jana', label: 'Reporting context', quote: 'The completion trend told us where to look. The project notes explained what changed.', person: { name: 'Jana Ortiz' }, role: 'Fictional operations analyst' }
  ];
  readonly faqs = [
    { question: 'What is NexusUI?', answer: 'NexusUI is an independent portfolio project for an enterprise workspace and project intelligence platform. This public site introduces the concept and includes interactive examples.' },
    { question: 'What project management features are planned?', answer: 'The design connects project milestones, task priorities, scheduling, and reporting. The current project cards and boards use sample data for exploration.' },
    { question: 'How would teams collaborate?', answer: 'Planned team views show project ownership, availability, handoffs, and workload. The rollout example illustrates how those views relate.' },
    { question: 'Can I customize a workspace?', answer: 'Yes. Sign in to the demo, complete workspace setup, and review your saved choices in the overview. The public product preview also supports sample views, filters, and favorites.' },
    themeFaq,
    { question: 'Does the demo use real project data?', answer: 'The people, tasks, and metrics shown here are synthetic. The authentication demonstration uses fictional identities and browser-only sessions.' },
    { question: 'How do I get started?', answer: 'Explore the workspace demo or use Get started to create a fictional profile and set up a sample workspace.' }
  ];
}
