import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { FieldComponent } from '../../../shared/ui/field/field.component';
import { NgIf } from '@angular/common';

@Component({
  selector: 'app-auth-field',
  standalone: true,
  imports: [ButtonComponent, FieldComponent, NgIf, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-field.component.html',
  styleUrls: ['./auth-field.component.scss']
})
export class AuthFieldComponent {
  @Input({ required: true }) control!: FormControl<string>;
  @Input({ required: true }) controlId!: string;
  @Input({ required: true }) label!: string;
  @Input() type: 'email' | 'text' | 'password' = 'text';
  @Input() autocomplete = 'off';
  @Input() error = '';
  shown = false;
}
