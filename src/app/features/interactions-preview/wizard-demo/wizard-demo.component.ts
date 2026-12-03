import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { HeadingComponent } from '../../../shared/components/heading/heading.component';
import { StepperComponent } from '../../../shared/components/stepper/stepper.component';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { CardComponent } from '../../../shared/ui/card/card.component';
import { FieldComponent } from '../../../shared/ui/field/field.component';

@Component({
  selector: 'app-wizard-demo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './wizard-demo.component.html',
  styleUrls: ['./wizard-demo.component.scss'],
  imports: [ReactiveFormsModule, HeadingComponent, StepperComponent, ButtonComponent, CardComponent, FieldComponent]
})
export class WizardDemoComponent {
  readonly details = this.builder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]]
  });
  readonly team = this.builder.nonNullable.group({ owner: [''] });
  readonly schedule = this.builder.nonNullable.group({ date: ['', Validators.required] });
  activeStep = 0;
  result = '';

  constructor(private readonly builder: FormBuilder) {}

  finish(): void {
    if (this.details.valid && this.schedule.valid) {
      this.result = 'Sample setup reviewed for ' + this.details.controls.name.value.trim() + '.';
    }
  }
}

