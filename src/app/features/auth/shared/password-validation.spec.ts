import { FormControl, FormGroup } from '@angular/forms';

import { demoPasswordRules, matchingPasswords, passwordStrength } from './password-validation';

describe('Demo password validation', () => {
  it('scores all five requirements and rejects a password that lacks a symbol', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('GoodDemo26')).toBe(4);
    const password = new FormControl('GoodDemo26', { nonNullable: true, validators: demoPasswordRules });
    expect(password.hasError('passwordRules')).toBeTrue();
    password.setValue('GoodDemo!26');
    expect(passwordStrength(password.value)).toBe(5);
    expect(password.valid).toBeTrue();
  });

  it('flags unequal entries and leaves missing confirmation to the required field validator', () => {
    const form = new FormGroup({
      password: new FormControl('GoodDemo!26', { nonNullable: true }),
      confirm: new FormControl('', { nonNullable: true })
    }, { validators: matchingPasswords });
    expect(form.hasError('passwordMismatch')).toBeFalse();
    form.controls.confirm.setValue('OtherDemo!26');
    expect(form.hasError('passwordMismatch')).toBeTrue();
    form.controls.confirm.setValue('GoodDemo!26');
    expect(form.hasError('passwordMismatch')).toBeFalse();
  });
});
