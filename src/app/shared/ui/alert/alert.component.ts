import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonComponent } from '../button/button.component';
import { SemanticTone } from '../ui-values';

@Component({
  selector: 'nx-alert',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './alert.component.html',
  styleUrls: ['./alert.component.scss'],
  imports: [CommonModule, ButtonComponent]
})
export class AlertComponent {
  @Input() tone: Exclude<SemanticTone, 'neutral'> = 'info';
  @Input() title = '';
  @Input({ required: true }) description!: string;
  @Input() dismissible = false;
  @Input() showIcon = true;
  @Output() readonly dismissed = new EventEmitter<void>();

  readonly labels = { info: 'Information', success: 'Success', warning: 'Warning', danger: 'Error' };
  readonly icons = { info: 'i', success: '✓', warning: '!', danger: '×' };
}

