import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ButtonComponent } from './button.component';

@Component({
  standalone: true,
  imports: [ButtonComponent],
  template: '<button nxButton [loading]="loading" [disabled]="disabled" (click)="actions = actions + 1">Save</button>'
})
class ButtonHost {
  loading = false;
  disabled = false;
  actions = 0;
}

describe('ButtonComponent', () => {
  it('preserves native click and button type while blocking disabled or busy actions', () => {
    const fixture = TestBed.createComponent(ButtonHost);
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.type).toBe('button');

    button.click();
    expect(fixture.componentInstance.actions).toBe(1);

    fixture.componentInstance.loading = true;
    fixture.detectChanges();
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.disabled).toBeTrue();
    button.click();

    fixture.componentInstance.loading = false;
    fixture.componentInstance.disabled = true;
    fixture.detectChanges();
    expect(button.disabled).toBeTrue();
    expect(button.hasAttribute('aria-busy')).toBeFalse();
    button.click();
    expect(fixture.componentInstance.actions).toBe(1);
  });
});
