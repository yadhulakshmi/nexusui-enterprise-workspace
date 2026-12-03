import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { publicPages } from '../../../core/models/public-navigation.model';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { CarouselComponent } from '../../../shared/ui/carousel/carousel.component';
import { ProductPageEndComponent } from '../product-page-end.component';
import { FeaturePreviewsComponent } from './feature-previews.component';

const categories = ['All features', 'Project management', 'Task management', 'Planning', 'Collaboration', 'Analytics', 'Productivity'] as const;
type Category = typeof categories[number];
interface Capability { readonly title: string; readonly category: Exclude<Category, 'All features'>; readonly status: 'Implemented' | 'Illustrative' | 'Planned'; readonly description: string; }

@Component({
  selector: 'app-features-page',
  standalone: true,
  imports: [CommonModule, RouterModule, RevealDirective, CarouselComponent, ProductPageEndComponent, FeaturePreviewsComponent],
  templateUrl: './features-page.component.html',
  styleUrls: ['./features-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FeaturesPageComponent {
  readonly pages = publicPages;
  readonly categories = categories;
  readonly capabilities: readonly Capability[] = [
    { title: 'Portfolio preview', category: 'Project management', status: 'Illustrative', description: 'Compare sample project health, owners, progress, and milestones.' },
    { title: 'Project editing', category: 'Project management', status: 'Planned', description: 'Create and maintain projects with saved delivery data.' },
    { title: 'Sample Kanban', category: 'Task management', status: 'Illustrative', description: 'Filter urgent sample tasks and move a card between stages.' },
    { title: 'Milestones and scheduling', category: 'Planning', status: 'Illustrative', description: 'Read a fictional release timeline, calendar, and review checkpoints.' },
    { title: 'Team and capacity views', category: 'Collaboration', status: 'Illustrative', description: 'See how roles, availability, and assignments can inform coordination.' },
    { title: 'Portfolio overview', category: 'Analytics', status: 'Implemented', description: 'Review delivery trends, project health, and workload using synthetic data.' },
    { title: 'Workspace controls', category: 'Productivity', status: 'Implemented', description: 'Set up a workspace, choose a theme, and open supported actions from the command palette.' }
  ];
  readonly slides = [
    { id: 'portfolio', label: 'Portfolio', image: 'assets/landing/delivery.svg', detail: 'Use health and a milestone together to identify what to review.' },
    { id: 'handoff', label: 'Team handoff', image: 'assets/landing/people.svg', detail: 'See how an engineering review becomes an operations handoff.' },
    { id: 'reporting', label: 'Reporting', image: 'assets/landing/signals.svg', detail: 'Compare completion signals with workload before choosing the next review.' }
  ];
  readonly questions = [
    { question: 'Do task moves change the workspace data?', answer: 'Task moves only affect this public sample and reset when you leave the Features page.' },
    { question: 'Which analytics are available in the demo?', answer: 'The signed-in Overview includes a delivery trend, a health distribution, and department workload. It uses synthetic records.' },
    { question: 'Can I use the command palette here?', answer: 'Sign in and enter the workspace to open the palette with Ctrl+K or Command+K.' }
  ];
  category: Category = 'All features';

  get visible(): readonly Capability[] {
    return this.category === 'All features' ? this.capabilities : this.capabilities.filter(item => item.category === this.category);
  }
}
