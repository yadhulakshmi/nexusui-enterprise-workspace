import { DOCUMENT } from '@angular/common';
import { Directive, ElementRef, HostListener, inject, Input, NgZone, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';

import { MotionPreference } from '../ui/motion-preference';

export type RevealEffect = 'fade' | 'slide-up' | 'scale';

const effects: Record<RevealEffect, Keyframe> = {
  fade: { opacity: 0 },
  'slide-up': { opacity: 0, transform: 'translateY(12px)' },
  scale: { opacity: 0, transform: 'scale(.97)' }
};

@Directive({ selector: '[nxReveal]', standalone: true })
export class RevealDirective implements OnInit, OnDestroy {
  @Input('nxReveal') effect: RevealEffect = 'fade';
  @Input() revealDelay = 0;
  @Input() revealDuration = 360;
  @Input() revealOnce = true;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly zone = inject(NgZone);
  private readonly motion = inject(MotionPreference);
  private observer?: IntersectionObserver;
  private animation?: Animation;
  private changes?: Subscription;
  private revealed = false;
  private inView = false;

  ngOnInit(): void {
    if (!this.browser?.IntersectionObserver || typeof this.host.animate !== 'function') {
      return;
    }
    this.zone.runOutsideAngular(() => {
      this.changes = this.motion.changes.subscribe(reduced => {
        this.disconnect();
        if (!reduced && Number.isFinite(this.revealDuration) && this.revealDuration > 0 && !(this.revealOnce && this.revealed)) {
          this.observe();
        }
      });
    });
  }

  ngOnDestroy(): void {
    this.changes?.unsubscribe();
    this.disconnect();
  }

  @HostListener('focusin')
  stopAnimation(): void {
    this.animation?.cancel();
    this.animation = undefined;
  }

  private observe(): void {
    const observer = new this.browser!.IntersectionObserver(entries => {
      if (this.observer !== observer) {
        return;
      }
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          this.inView = false;
          this.stopAnimation();
          continue;
        }
        if (this.inView || this.host.matches(':focus-within')) {
          continue;
        }

        this.inView = true;
        this.revealed = true;
        this.animation = this.host.animate([effects[this.effect], { opacity: 1, transform: 'none' }], {
          duration: Math.min(this.revealDuration, 2000),
          delay: Number.isFinite(this.revealDelay) ? Math.min(500, Math.max(0, this.revealDelay)) : 0,
          fill: 'backwards',
          easing: 'cubic-bezier(.2, 0, 0, 1)'
        });
        if (this.revealOnce) {
          this.observer?.disconnect();
          this.observer = undefined;
        }
      }
    });
    this.observer = observer;
    observer.observe(this.host);
  }

  private disconnect(): void {
    this.observer?.disconnect();
    this.observer = undefined;
    this.inView = false;
    this.stopAnimation();
  }
}
