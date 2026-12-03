import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AvatarGroupComponent } from '../../ui/avatar-group/avatar-group.component';
import { Person } from '../../ui/avatar/avatar.component';
import { BadgeComponent, ProjectHealth, ProjectStatus } from '../../ui/badge/badge.component';
import { ButtonComponent } from '../../ui/button/button.component';
import { CardComponent } from '../../ui/card/card.component';
import { ProgressComponent } from '../../ui/progress/progress.component';

export interface ProjectSummary {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: string;
  readonly status: ProjectStatus;
  readonly health: ProjectHealth;
  readonly progress: number;
  /** Calendar date in YYYY-MM-DD format. */
  readonly dueDate: string;
  readonly team: readonly Person[];
  readonly favorite: boolean;
  readonly illustration?: string;
}

export interface ProjectFavoriteChange {
  readonly id: string;
  readonly favorite: boolean;
}

@Component({
  selector: 'nx-project-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-card.component.html',
  styleUrls: ['./project-card.component.scss'],
  imports: [CommonModule, AvatarGroupComponent, BadgeComponent, ButtonComponent, CardComponent, ProgressComponent]
})
export class ProjectCardComponent {
  @Input({ required: true }) project!: ProjectSummary;
  @Output() readonly selected = new EventEmitter<ProjectSummary>();
  @Output() readonly favoriteChange = new EventEmitter<ProjectFavoriteChange>();

  toggleFavorite(): void {
    this.favoriteChange.emit({ id: this.project.id, favorite: !this.project.favorite });
  }
}

