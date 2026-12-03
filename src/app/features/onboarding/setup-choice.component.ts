import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { ButtonComponent } from '../../shared/ui/button/button.component';
import { SetupOption } from './setup-options';

@Component({
  selector: 'app-setup-choice',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './setup-choice.component.html',
  styleUrls: ['./setup-choice.component.scss']
})
export class SetupChoiceComponent {
  @Input({ required: true }) options!: readonly SetupOption[];
  @Input({ required: true }) control!: FormControl<string>;
  @Input({ required: true }) group!: string;
  preview?: SetupOption;
}
