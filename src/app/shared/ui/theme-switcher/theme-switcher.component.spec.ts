import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ThemePreference, ThemeService } from '../../../core/services/theme.service';
import { ThemeSwitcherComponent } from './theme-switcher.component';

describe('ThemeSwitcherComponent', () => {
  it('renders the current choice and sends a native select change to the service', () => {
    const preference = signal<ThemePreference>('light');
    const setPreference = jasmine.createSpy('setPreference').and.callFake(
      (value: ThemePreference) => preference.set(value)
    );
    TestBed.configureTestingModule({
      imports: [ThemeSwitcherComponent],
      providers: [{ provide: ThemeService, useValue: { preference, setPreference } }]
    });

    const fixture = TestBed.createComponent(ThemeSwitcherComponent);
    fixture.detectChanges();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');

    expect(select.labels?.[0].textContent).toContain('Theme');
    expect(Array.from(select.options, option => option.value)).toEqual(['system', 'light', 'dark']);
    expect(select.value).toBe('light');

    select.value = 'dark';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(setPreference).toHaveBeenCalledOnceWith('dark');
    expect(select.value).toBe('dark');
  });
});
