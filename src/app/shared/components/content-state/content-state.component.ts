import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonComponent } from '../../ui/button/button.component';

export type ContentState = 'projects' | 'search' | 'notifications' | 'data' | 'error';

@Component({
  selector: 'nx-content-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './content-state.component.html',
  styleUrls: ['./content-state.component.scss'],
  imports: [CommonModule, ButtonComponent]
})
export class ContentStateComponent {
  @Input({ required: true }) variant!: ContentState;
  @Input({ required: true }) heading!: string;
  @Input({ required: true }) description!: string;
  @Input() primaryLabel = '';
  @Input() secondaryLabel = '';
  @Output() readonly primaryAction = new EventEmitter<void>();
  @Output() readonly secondaryAction = new EventEmitter<void>();
}

