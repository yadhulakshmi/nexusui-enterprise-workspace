import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AnimatedNumberComponent } from '../../../shared/ui/animated-number/animated-number.component';
import { FeatureCardComponent } from '../../../shared/components/feature-card/feature-card.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

import { publicPages } from '../../../core/models/public-navigation.model';

@Component({
  selector: 'app-landing-platform',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-platform.component.html',
  styleUrls: ['./landing-platform.component.scss'],
  imports: [CommonModule, RouterModule, AnimatedNumberComponent, FeatureCardComponent, RevealDirective]
})
export class LandingPlatformComponent {
  readonly pages = publicPages;
  readonly metrics = [
    { label: 'Active projects', value: 24, mark: 'M3 5h7l2 2h9v12H3z' },
    { label: 'Tasks in motion', value: 128, mark: 'm4 12 4 4L20 5' },
    { label: 'Team members', value: 32, mark: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8v-2a7 7 0 0 1 14 0v2' },
    { label: 'On-time delivery', value: 92, suffix: '%', mark: 'm4 17 5-5 4 2 7-8' }
  ];
  readonly features = [
    { title: 'Project management', description: 'Organize scope, ownership, and milestones in one project view.', icon: '◇', image: 'delivery' },
    { title: 'Task organization', description: 'Group tasks by stage, priority, and assignee.', icon: '✓' },
    { title: 'Team collaboration', description: 'Give handoffs a clear owner and keep decisions close to the work.', icon: '◎' },
    { title: 'Calendar and scheduling', description: 'Coordinate milestones with a shared delivery calendar.', icon: '◫' },
    { title: 'Resource planning', description: 'Compare team capacity before committing to new work.', icon: '▥' },
    { title: 'Analytics and reporting', description: 'Review delivery signals and identify changes that need attention.', icon: '⌁', image: 'signals' },
    { title: 'Timesheets', description: 'Plan to track effort against project work.', icon: '◷' },
    { title: 'Document organization', description: 'Keep briefs, decisions, and handoff notes close to projects.', icon: '▤' }
  ];
}
