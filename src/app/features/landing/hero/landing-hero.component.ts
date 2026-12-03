import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { RouterModule } from '@angular/router';

import { CarouselComponent, CarouselSlide } from '../../../shared/ui/carousel/carousel.component';
import { MotionPreference } from '../../../shared/ui/motion-preference';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { HeroArtComponent, HeroArtwork } from './hero-art.component';

interface HeroSlide extends CarouselSlide {
  readonly id: HeroArtwork;
  readonly description: string;
  readonly alt: string;
  readonly action: string;
  readonly section: string;
}

@Component({
  selector: 'app-landing-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-hero.component.html',
  styleUrls: ['./landing-hero.component.scss'],
  imports: [AsyncPipe, ButtonComponent, CarouselComponent, HeroArtComponent, RouterModule]
})
export class LandingHeroComponent {
  @Input() networkPaused = false;
  @Output() readonly networkPausedChange = new EventEmitter<boolean>();
  readonly reduced = inject(MotionPreference).changes;
  readonly slides: readonly HeroSlide[] = [
    { id: 'delivery', label: 'Keep every project in view.', description: 'Connect project plans, decisions, and daily work in a single workspace built around delivery.', alt: 'Illustrative workspace showing task columns and a project progress bar.', action: 'Explore project delivery', section: 'solutions' },
    { id: 'people', label: 'Make ownership clear.', description: 'Plan across teams, see who is available, and give each handoff a clear owner.', alt: 'Four team members connected to a shared workspace.', action: 'Explore team collaboration', section: 'team' },
    { id: 'signals', label: 'See where delivery is headed.', description: 'Bring workload, milestone, and completion signals together so teams can act when plans change.', alt: 'Illustrative report showing six observations and a rising overall trend.', action: 'Explore project intelligence', section: 'analytics' }
  ];
}
