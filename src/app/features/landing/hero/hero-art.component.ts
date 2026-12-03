import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { AvatarGroupComponent } from '../../../shared/ui/avatar-group/avatar-group.component';
import { BadgeComponent } from '../../../shared/ui/badge/badge.component';
import { ProgressComponent } from '../../../shared/ui/progress/progress.component';
import { team } from '../landing-data';

export type HeroArtwork = 'delivery' | 'people' | 'signals';

@Component({
  selector: 'app-hero-art',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AvatarGroupComponent, BadgeComponent, ProgressComponent],
  templateUrl: './hero-art.component.html',
  styleUrls: ['./hero-art.component.scss']
})
export class HeroArtComponent {
  @Input({ required: true }) artwork!: HeroArtwork;
  @Input({ required: true }) description!: string;
  readonly team = team;
}
