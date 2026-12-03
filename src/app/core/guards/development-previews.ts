import { inject, InjectionToken, isDevMode } from '@angular/core';

export const DEVELOPMENT_PREVIEWS = new InjectionToken<boolean>('Development previews enabled', {
  providedIn: 'root',
  factory: isDevMode
});

export function canMatchDevelopmentPreviews(): boolean {
  return inject(DEVELOPMENT_PREVIEWS);
}
