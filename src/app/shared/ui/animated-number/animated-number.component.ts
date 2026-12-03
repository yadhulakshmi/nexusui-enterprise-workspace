import { ChangeDetectionStrategy, Component, ChangeDetectorRef, DestroyRef, inject, Input, NgZone, OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MotionPreference } from '../motion-preference';

@Component({
  selector: 'nx-animated-number',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './animated-number.component.html',
  styleUrls: ['./animated-number.component.scss'],
  imports: [CommonModule]
})
export class AnimatedNumberComponent implements OnChanges, OnInit, OnDestroy {
  @Input() start = 0;
  @Input({ required: true }) value = 0;
  @Input() duration = 600;
  @Input() precision = 0;
  @Input() prefix = '';
  @Input() suffix = '';

  readonly motion = inject(MotionPreference);
  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly zone = inject(NgZone);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private frame?: number;
  private initialized = false;

  display = 0;
  target = 0;

  get digitsInfo(): string {
    const digits = Number.isFinite(this.precision) ? Math.min(8, Math.max(0, Math.floor(this.precision))) : 0;
    return '1.' + digits + '-' + digits;
  }

  ngOnChanges(changes: SimpleChanges): void {
    this.target = Number.isFinite(this.value) ? this.value : 0;
    if (!this.initialized || changes['start']) {
      this.display = Number.isFinite(this.start) ? this.start : 0;
      this.initialized = true;
    }
    if (changes['value'] || changes['duration'] || changes['start']) {
      this.animate();
    }
  }

  ngOnInit(): void {
    this.motion.changes.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(reduced => {
      if (reduced) {
        this.stop();
        this.display = this.target;
        this.changeDetector.markForCheck();
      }
    });
  }

  ngOnDestroy(): void { this.stop(); }

  private animate(): void {
    this.stop();
    const browser = this.browser;
    const duration = this.duration;
    const to = this.target;
    const from = this.display;
    if (!browser?.requestAnimationFrame || this.motion.reduced || !Number.isFinite(duration) || duration <= 0 || from === to) {
      this.display = to;
      return;
    }

    let started: number | undefined;
    const draw = (time: number): void => {
      this.frame = undefined;
      started ??= time;
      const fraction = Math.min(1, Math.max(0, (time - started) / duration));
      const eased = 1 - Math.pow(1 - fraction, 3);
      this.display = from * (1 - eased) + to * eased;
      this.changeDetector.detectChanges();
      if (fraction < 1) {
        this.frame = browser.requestAnimationFrame(draw);
      }
    };
    this.zone.runOutsideAngular(() => this.frame = browser.requestAnimationFrame(draw));
  }

  private stop(): void {
    if (this.frame !== undefined) {
      this.browser?.cancelAnimationFrame(this.frame);
      this.frame = undefined;
    }
  }
}

