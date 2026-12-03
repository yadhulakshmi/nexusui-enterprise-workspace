import { Component } from '@angular/core';

import { isThemePreference, ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-theme-switcher',
  standalone: true,
  templateUrl: './theme-switcher.component.html',
  styleUrls: ['./theme-switcher.component.scss']
})
export class ThemeSwitcherComponent {
  readonly preference = this.theme.preference;

  constructor(private readonly theme: ThemeService) {}

  selectTheme(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (isThemePreference(value)) {
      this.theme.setPreference(value);
    }
  }
}
