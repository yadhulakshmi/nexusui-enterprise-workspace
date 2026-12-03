import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'nx-heading',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './heading.component.html',
  styleUrls: ['./heading.component.scss'],
  imports: [CommonModule]
})
export class HeadingComponent {
  @Input({ required: true }) title!: string;
  @Input() level: 1 | 2 = 2;
  @Input() description = '';
  @Input() headingId?: string;
}

