import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const passwordRules = [
  { label: 'At least 10 characters', check: (value: string) => value.length >= 10 },
  { label: 'An uppercase letter', check: (value: string) => /[A-Z]/.test(value) },
  { label: 'A lowercase letter', check: (value: string) => /[a-z]/.test(value) },
  { label: 'A number', check: (value: string) => /[0-9]/.test(value) },
  { label: 'A special character', check: (value: string) => /[^A-Za-z0-9\s]/.test(value) }
] as const;

export function passwordStrength(value: string): number {
  return passwordRules.filter(rule => rule.check(value)).length;
}

export const demoPasswordRules: ValidatorFn = (control: AbstractControl<string>): ValidationErrors | null =>
  passwordStrength(control.value) === passwordRules.length ? null : { passwordRules: true };

export const matchingPasswords: ValidatorFn = (control): ValidationErrors | null => {
  const password = control.get('password');
  const confirm = control.get('confirm');
  return password?.enabled && confirm?.enabled && confirm.value && password.value !== confirm.value
    ? { passwordMismatch: true } : null;
};
