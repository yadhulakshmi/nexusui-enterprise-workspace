import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, OnDestroy, PLATFORM_ID, signal } from '@angular/core';

export type ThemePreference = 'light' | 'dark' | 'system';
type ResolvedTheme = Exclude<ThemePreference, 'system'>;

const storageKey = 'nexus-ui.theme';
const colorSchemeQuery = '(prefers-color-scheme: dark)';

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

@Injectable({ providedIn: 'root' })
export class ThemeService implements OnDestroy {
  private readonly preferenceState = signal<ThemePreference>('system');
  readonly preference = this.preferenceState.asReadonly();

  private readonly browser: Window | null;
  private readonly colorScheme: MediaQueryList | undefined;
  private readonly onColorSchemeChange = (): void => {
    if (this.preference() === 'system') {
      this.applyTheme();
    }
  };

  constructor(
    @Inject(DOCUMENT) private readonly document: Document,
    @Inject(PLATFORM_ID) platformId: object | string
  ) {
    this.browser = isPlatformBrowser(platformId) ? document.defaultView : null;
    this.colorScheme = this.browser?.matchMedia?.(colorSchemeQuery);

    try {
      const stored = this.browser?.localStorage.getItem(storageKey);
      if (isThemePreference(stored)) {
        this.preferenceState.set(stored);
      }
    } catch {
      // The in-memory preference still works when storage is blocked.
    }

    this.applyTheme();
    this.colorScheme?.addEventListener('change', this.onColorSchemeChange);
  }

  setPreference(preference: ThemePreference): void {
    this.preferenceState.set(preference);
    this.applyTheme();

    try {
      this.browser?.localStorage.setItem(storageKey, preference);
    } catch {
      // Keep the active choice for this session.
    }
  }

  ngOnDestroy(): void {
    this.colorScheme?.removeEventListener('change', this.onColorSchemeChange);
  }

  private applyTheme(): void {
    if (!this.browser) {
      return;
    }

    const preference = this.preference();
    const theme: ResolvedTheme = preference === 'system'
      ? (this.colorScheme?.matches ? 'dark' : 'light')
      : preference;

    // CDK overlays are attached to the body and share this document-level theme.
    this.document.documentElement.dataset['theme'] = theme;
  }
}
