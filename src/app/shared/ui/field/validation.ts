import { AbstractControl } from '@angular/forms';

export function fieldError(control: AbstractControl, messages: Record<string, string>, submitted = false): string {
  if (control.disabled || !control.errors || (!control.touched && !submitted)) {
    return '';
  }

  const [first] = Object.keys(control.errors);
  return messages[first] ?? 'Check this field.';
}
