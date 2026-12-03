import { ChangeDetectionStrategy, Component, ElementRef, Input } from '@angular/core';
import { UiSize } from '../ui-values';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'icon';

@Component({
  selector: 'button[nxButton]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.scss'],
  host: {
    '[attr.type]': 'type',
    '[attr.data-variant]': 'variant',
    '[attr.data-size]': 'size',
    '[attr.aria-label]': 'label || null',
    '[attr.aria-busy]': 'loading ? "true" : null',
    '[disabled]': 'disabled || loading',
    '[class.full]': 'fullWidth'
  }
})
export class ButtonComponent {
  @Input() variant: ButtonVariant = 'primary';
  @Input() size: UiSize = 'md';
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() loading = false;
  @Input() disabled = false;
  @Input() fullWidth = false;
  @Input() label?: string;

  constructor(private readonly host: ElementRef<HTMLButtonElement>) {}

  focus(): void {
    this.host.nativeElement.focus();
  }
}

