import { TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';

import { fieldError } from '../field/validation';
import { SearchFieldComponent } from './search-field.component';

describe('SearchFieldComponent', () => {
  it('clears the supplied form control, marks it dirty, and returns focus to the search input', () => {
    const control = new FormControl('', { nonNullable: true });
    const fixture = TestBed.createComponent(SearchFieldComponent);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('controlId', 'search-test');
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const clear = root.querySelector<HTMLButtonElement>('button')!;
    expect(clear.disabled).toBeTrue();

    control.setValue('Atlas');
    fixture.detectChanges();
    expect(clear.disabled).toBeFalse();
    clear.click();
    fixture.detectChanges();

    expect(control.value).toBe('');
    expect(control.dirty).toBeTrue();
    expect(document.activeElement).toBe(root.querySelector('input'));
    expect(clear.disabled).toBeTrue();

    control.setValue('Pulse');
    control.disable();
    fixture.detectChanges();
    expect(clear.disabled).toBeTrue();
    expect(root.querySelector('input')!.disabled).toBeTrue();
  });

  it('exposes an error description and shows validation after touch or submit', () => {
    const control = new FormControl('', { nonNullable: true, validators: Validators.required });
    const messages = { required: 'Enter a query.' };
    expect(fieldError(control, messages)).toBe('');
    expect(fieldError(control, messages, true)).toBe('Enter a query.');
    control.markAsTouched();

    const fixture = TestBed.createComponent(SearchFieldComponent);
    fixture.componentRef.setInput('controlId', 'search-validation');
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('helper', 'Search by title.');
    fixture.componentRef.setInput('error', fieldError(control, messages));
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('search-validation-help search-validation-error');
    expect(fixture.nativeElement.querySelector('#search-validation-error').textContent).toBe('Enter a query.');

    control.disable();
    expect(fieldError(control, messages, true)).toBe('');
  });
});
