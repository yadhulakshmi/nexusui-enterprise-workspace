import { ChangeDetectionStrategy, Component, Input } from '@angular/core';


@Component({
  selector: 'nx-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './card.component.html',
  styleUrls: ['./card.component.scss'],
  host: {
    '[attr.data-padding]': 'padding',
    '[attr.data-elevation]': 'elevation',
    '[class.bordered]': 'bordered',
    '[class.interactive]': 'interactive'
  }
})
export class CardComponent {
  @Input() padding: 'none' | 'compact' | 'comfortable' = 'comfortable';
  @Input() elevation: 'flat' | 'low' | 'raised' = 'low';
  @Input() bordered = true;
  @Input() interactive = false;
}

