import { ChangeDetectionStrategy, Component, Input } from '@angular/core';


@Component({
  selector: 'nx-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './field.component.html',
  styleUrls: ['./field.component.scss'],
  exportAs: 'nxField'
})
export class FieldComponent {
  @Input({ required: true }) controlId!: string;
  @Input({ required: true }) label!: string;
  @Input() helper = '';
  @Input() error = '';
  @Input() required = false;

  get describedBy(): string | null {
    return [this.helper ? this.controlId + '-help' : '', this.error ? this.controlId + '-error' : '']
      .filter(Boolean).join(' ') || null;
  }
}

