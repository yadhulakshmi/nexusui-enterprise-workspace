import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';

import { AppComponent } from '../../app.component';
import { AppModule } from '../../app.module';
import { NotificationService } from '../../core/services/notification.service';
import { ThemePreference, ThemeService } from '../../core/services/theme.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';

describe('Component preview route', () => {
  it('lazy-loads the sections and demonstrates form validation through the submit button', async () => {
    await TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [{ provide: ThemeService, useValue: { preference: signal<ThemePreference>('system') } }]
    }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    expect(await fixture.ngZone!.run(() => router.navigateByUrl('/dev/components'))).toBeTrue();
    fixture.detectChanges();

    const preview = fixture.debugElement.query(By.css('app-component-preview'));
    const feedback = preview.query(By.css('app-feedback-demo'));
    expect(feedback.injector.get(NotificationService)).toBe(preview.injector.get(NotificationService));
    expect(feedback.injector.get(ConfirmationService)).toBe(preview.injector.get(ConfirmationService));
    expect(TestBed.inject(NotificationService, null)).toBeNull();
    expect(TestBed.inject(ConfirmationService, null)).toBeNull();

    const root: HTMLElement = fixture.nativeElement;
    const text = root.textContent ?? '';
    expect(text).toContain('UI components');
    expect(text).toContain('Cards and indicators');
    expect(text).toContain('Buttons and forms');
    expect(text).toContain('Feedback and states');
    expect(root.querySelector('app-theme-switcher select')).not.toBeNull();

    const input = root.querySelector<HTMLInputElement>('input[formcontrolname="name"]')!;
    const submit = root.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    submit.click();
    fixture.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(root.textContent).toContain('Enter a view name.');

    input.value = 'Release signals';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    submit.click();
    fixture.detectChanges();
    expect(input.hasAttribute('aria-invalid')).toBeFalse();
    expect(root.textContent).toContain('Release signals” validated.');
  });
});
