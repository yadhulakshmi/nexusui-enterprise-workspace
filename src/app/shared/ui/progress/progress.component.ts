import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { percentage, SemanticTone, UiSize } from '../ui-values';

@Component({
  selector: 'nx-progress',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './progress.component.html',
  styleUrls: ['./progress.component.scss'],
  imports: [CommonModule]
})
export class ProgressComponent {
  @Input() value?: number | null;
  @Input() shape: 'linear' | 'circular' = 'linear';
  @Input() size: UiSize = 'md';
  @Input() tone: SemanticTone = 'info';
  @Input() showLabel = false;
  @Input({ required: true }) label!: string;
  get percent(): number { return percentage(this.value); }
}

