import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { ProjectCardComponent, ProjectFavoriteChange } from '../../../shared/components/project-card/project-card.component';
import { TimelineComponent } from '../../../shared/components/timeline/timeline.component';
import { AvatarGroupComponent } from '../../../shared/ui/avatar-group/avatar-group.component';
import { BadgeComponent } from '../../../shared/ui/badge/badge.component';
import { ProgressComponent } from '../../../shared/ui/progress/progress.component';
import { LandingReportComponent } from '../report/landing-report.component';
import { milestones, projects, team } from '../landing-data';

import { publicPages } from '../../../core/models/public-navigation.model';

@Component({
  selector: 'app-landing-solutions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-solutions.component.html',
  styleUrls: ['./landing-solutions.component.scss'],
  imports: [CommonModule, RouterModule, KpiCardComponent, ProjectCardComponent, TimelineComponent, AvatarGroupComponent, BadgeComponent, ProgressComponent, LandingReportComponent, RevealDirective]
})
export class LandingSolutionsComponent {
  readonly pages = publicPages;
  readonly milestones = milestones;
  readonly team = team;
  project = projects[0];
  selectedProject = '';
  favorite(change: ProjectFavoriteChange): void {
    this.project = { ...this.project, favorite: change.favorite };
  }
}
