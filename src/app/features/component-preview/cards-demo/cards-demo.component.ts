import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatureCardComponent } from '../../../shared/components/feature-card/feature-card.component';
import { HeadingComponent } from '../../../shared/components/heading/heading.component';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { ProjectCardComponent, ProjectFavoriteChange, ProjectSummary } from '../../../shared/components/project-card/project-card.component';
import { AvatarComponent } from '../../../shared/ui/avatar/avatar.component';
import { AvatarGroupComponent } from '../../../shared/ui/avatar-group/avatar-group.component';
import { BadgeComponent } from '../../../shared/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { CardComponent } from '../../../shared/ui/card/card.component';
import { health, people, priorities, projects, statuses } from '../preview-data';

@Component({
  selector: 'app-cards-demo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cards-demo.component.html',
  styleUrls: ['./cards-demo.component.scss'],
  imports: [CommonModule, FeatureCardComponent, HeadingComponent, KpiCardComponent, ProjectCardComponent, AvatarComponent, AvatarGroupComponent, BadgeComponent, ButtonComponent, CardComponent]
})
export class CardsDemoComponent {
  readonly people = people;
  readonly statuses = statuses;
  readonly health = health;
  readonly priorities = priorities;
  readonly volume = [21, 18, 24, 22, 33, 31, 39, 42];
  readonly cycle = [11, 10, 12, 8, 7, 8, 6];
  projects = projects;
  activity = '';

  select(project: ProjectSummary): void {
    this.activity = 'Selected ' + project.title + '.';
  }

  favorite(change: ProjectFavoriteChange): void {
    this.projects = this.projects.map(project => project.id === change.id ? { ...project, favorite: change.favorite } : project);
  }

  trackProject(_index: number, project: ProjectSummary): string {
    return project.id;
  }
}

