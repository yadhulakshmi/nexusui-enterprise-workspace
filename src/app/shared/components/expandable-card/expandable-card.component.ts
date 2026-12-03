import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CardComponent } from '../../ui/card/card.component';

@Component({
  selector: 'nx-expandable-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './expandable-card.component.html',
  styleUrls: ['./expandable-card.component.scss'],
  imports: [CardComponent]
})
export class ExpandableCardComponent {
  @Input({ required: true }) label!: string;
  @Input() open = false;
  @Output() readonly openChange = new EventEmitter<boolean>();

  toggled(open: boolean): void {
    if (open !== this.open) {
      this.open = open;
      this.openChange.emit(open);
    }
  }
}

