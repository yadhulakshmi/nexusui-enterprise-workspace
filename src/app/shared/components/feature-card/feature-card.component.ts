import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CardComponent } from '../../ui/card/card.component';

@Component({
  selector: 'nx-feature-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './feature-card.component.html',
  styleUrls: ['./feature-card.component.scss'],
  imports: [CardComponent]
})
export class FeatureCardComponent {
  @Input({ required: true }) title!: string;
  @Input() description = '';
  @Input() layout: 'stacked' | 'split' = 'stacked';
}

