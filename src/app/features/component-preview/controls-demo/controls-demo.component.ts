import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { HeadingComponent } from '../../../shared/components/heading/heading.component';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { CardComponent } from '../../../shared/ui/card/card.component';
import { FieldComponent } from '../../../shared/ui/field/field.component';
import { fieldError } from '../../../shared/ui/field/validation';
import { ProgressComponent } from '../../../shared/ui/progress/progress.component';
import { SearchFieldComponent } from '../../../shared/ui/search-field/search-field.component';

@Component({
  selector: 'app-controls-demo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './controls-demo.component.html',
  styleUrls: ['./controls-demo.component.scss'],
  imports: [CommonModule, ReactiveFormsModule, MatCheckboxModule, MatFormFieldModule, MatRadioModule, MatSelectModule, MatSlideToggleModule, HeadingComponent, ButtonComponent, CardComponent, FieldComponent, ProgressComponent, SearchFieldComponent]
})
export class ControlsDemoComponent {
  readonly filters = this.builder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    search: [''],
    scope: ['all'],
    notes: [''],
    includeArchived: [false],
    grouping: ['project'],
    reminders: [true]
  });
  readonly messages = { required: 'Enter a view name.', minlength: 'Use at least three characters.' };
  loading = false;
  disabled = false;
  progress = 62;
  submitted = false;
  activity = '';
  formStatus = '';

  constructor(private readonly builder: FormBuilder) {}

  get nameError(): string {
    return fieldError(this.filters.controls.name, this.messages, this.submitted);
  }

  report(action: string): void {
    this.activity = action + ' activated.';
  }

  submit(nameInput: HTMLInputElement): void {
    if (this.filters.disabled) {
      return;
    }
    this.submitted = true;
    if (this.filters.invalid) {
      this.filters.markAllAsTouched();
      this.formStatus = this.nameError;
      nameInput.focus();
      return;
    }

    this.formStatus = 'View “' + this.filters.controls.name.value + '” validated.';
  }
}

