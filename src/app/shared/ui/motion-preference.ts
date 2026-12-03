import { DOCUMENT } from '@angular/common';
import { inject, Injectable, NgZone } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class MotionPreference {
  private readonly zone = inject(NgZone);
  private readonly query = inject(DOCUMENT).defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');

  get reduced(): boolean {
    return this.query?.matches ?? false;
  }

  readonly changes = new Observable<boolean>(subscriber => {
    subscriber.next(this.reduced);
    const update = (event: MediaQueryListEvent): void => this.zone.run(() => subscriber.next(event.matches));
    this.query?.addEventListener('change', update);
    return () => this.query?.removeEventListener('change', update);
  }).pipe(shareReplay({ bufferSize: 1, refCount: true }));
}
