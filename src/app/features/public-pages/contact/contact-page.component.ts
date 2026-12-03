import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { publicPages, publicSections } from '../../../core/models/public-navigation.model';
import { AccordionComponent } from '../../../shared/ui/accordion/accordion.component';
import { AccordionPanelComponent } from '../../../shared/ui/accordion/accordion-panel.component';

const guidance = {
  'General enquiry': 'Describe what you would like to learn about the portfolio demo.',
  'Product information': 'Name the page or example you are exploring.',
  'Account and workspace help': 'Describe the setup step. Use fictional details and leave out credentials.',
  'Technical feedback': 'List the page, what you tried, and the outcome you expected.',
  'Feature suggestion': 'Explain which workflow you would like the example to illustrate.',
  'Accessibility feedback': 'Describe the interaction and the input method you used.'
} as const;
export type EnquiryCategory = keyof typeof guidance;
export interface ContactEnquiry {
  name: string;
  email: string;
  category: EnquiryCategory | '';
  subject: string;
  message: string;
}
type Field = keyof ContactEnquiry;

const trimmedLength = (min: number, max: number): ValidatorFn => control => {
  const length = typeof control.value === 'string' ? control.value.trim().length : 0;
  return length >= min && length <= max ? null : { trimmedLength: true };
};
const validCategory: ValidatorFn = control => Object.prototype.hasOwnProperty.call(guidance, control.value)
  ? null : { category: true };

@Component({
  selector: 'app-contact-page', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, AccordionComponent, AccordionPanelComponent],
  templateUrl: './contact-page.component.html', styleUrls: ['./contact-page.component.scss']
})
export class ContactPageComponent {
  readonly categories = Object.keys(guidance) as EnquiryCategory[];
  readonly help = [publicPages.faq, publicPages.resources, publicSections.workflow];
  readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [trimmedLength(1, 80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    category: ['' as ContactEnquiry['category'], [validCategory]],
    subject: ['', [trimmedLength(5, 100)]],
    message: ['', [trimmedLength(20, 1000)]]
  });
  readonly errors: Record<Field, string> = {
    name: 'Enter a fictional name of 1 to 80 characters.',
    email: 'Enter a valid example email address.',
    category: 'Select one of the listed enquiry categories.',
    subject: 'Enter a subject of 5 to 100 characters.',
    message: 'Enter a message of 20 to 1,000 characters.'
  };
  readonly fields = [
    { id: 'name', label: 'Fictional name', type: 'text', example: 'Avery Example', max: 80 },
    { id: 'email', label: 'Example email', type: 'email', example: 'avery@example.com', max: 120 },
    { id: 'subject', label: 'Subject', type: 'text', example: 'Keyboard navigation in the demo', max: 100 }
  ] as const;
  submitted = false;
  confirmed = false;

  get categoryHelp(): string {
    const category = this.form.controls.category.value;
    return (category && guidance[category]) || 'Choose a category for a writing prompt.';
  }

  invalid(field: Field): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted);
  }

  submit(form: HTMLFormElement): void {
    this.submitted = true;
    this.confirmed = false;
    if (this.form.invalid) {
      const first = (Object.keys(this.form.controls) as Field[]).find(field => this.form.controls[field].invalid);
      if (first) { form.querySelector<HTMLElement>('#enquiry-' + first)?.focus(); }
      return;
    }
    this.reset();
    this.confirmed = true;
  }

  reset(): void {
    this.form.reset();
    this.submitted = false;
    this.confirmed = false;
  }
}
