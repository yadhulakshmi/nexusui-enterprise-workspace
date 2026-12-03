import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { publicAccount, publicPages } from '../../../core/models/public-navigation.model';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { AccordionComponent } from '../../../shared/ui/accordion/accordion.component';
import { AccordionPanelComponent } from '../../../shared/ui/accordion/accordion-panel.component';

@Component({
  selector: 'app-about-page', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, RevealDirective, AccordionComponent, AccordionPanelComponent],
  templateUrl: './about-page.component.html', styleUrls: ['./about-page.component.scss']
})
export class AboutPageComponent {
  readonly pages = publicPages;
  readonly start = publicAccount.start;
  readonly principles = [
    { title: 'Make project context visible', body: 'Keep ownership, milestones, and progress together so reviewers can identify the next decision.' },
    { title: 'Keep interactions accessible', body: 'Use labelled native controls, visible focus, reduced-motion support, and text alternatives for data.' },
    { title: 'Design for the device at hand', body: 'Keep the same navigation and essential content when layouts wrap, stack, or switch to disclosures.' },
    { title: 'Use fictional data responsibly', body: 'Label illustrative workflows, use deterministic examples, and keep demo roles separate from real authorization.' }
  ];
  readonly milestones = [
    { phase: 'Foundation', text: 'Established the Angular workspace and design tokens.' },
    { phase: 'Design system', text: 'Built reusable forms, cards, tabs, carousels, and feedback controls.' },
    { phase: 'Public experience', text: 'Added the landing page and connected network illustration.' },
    { phase: 'Account and onboarding', text: 'Introduced simulated sign-in and browser-local workspace setup.' },
    { phase: 'Enterprise navigation', text: 'Added the protected shell, mega menus, and workspace productivity tools.' },
    { phase: 'Dashboard foundation', text: 'Connected synthetic records to metrics and accessible chart views.' },
    { phase: 'Multi-page public site', text: 'Expanded product stories and built the resource catalog.' },
    { phase: 'Planned business modules', text: 'Project and task operations and mock API integration remain future work.' }
  ];
  readonly technology = [
    { title: 'Angular, TypeScript, and Angular Material', body: 'Angular 16 renders typed, lazy-loaded pages. Angular Material and reusable components support consistent interaction and accessibility.' },
    { title: 'RxJS and SCSS', body: 'RxJS coordinates session and data flows. SCSS and CSS tokens provide consistent spacing, appearance, and responsive layout.' },
    { title: 'Synthetic data and ECharts', body: 'The protected overview computes metrics from a deterministic repository and dynamically loads ECharts. Public pages use lightweight local SVGs instead.' },
    { title: 'Historical stack and deployment gate', body: 'Angular 16 and Node.js 18 are retained for controlled local portfolio development. Public deployment requires dependency remediation and framework and runtime modernization.' }
  ];
}
