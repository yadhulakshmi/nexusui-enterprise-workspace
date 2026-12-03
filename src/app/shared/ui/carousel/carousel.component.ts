import { ChangeDetectionStrategy, Component, ChangeDetectorRef, DestroyRef, ElementRef, EventEmitter, inject, Input, NgZone, OnChanges, OnDestroy, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ButtonComponent } from '../button/button.component';
import { MotionPreference } from '../motion-preference';

export interface CarouselSlide {
  readonly id: string;
  readonly label: string;
}

export interface CarouselContext<T extends CarouselSlide> {
  readonly $implicit: T;
  readonly index: number;
}

export interface CarouselChange<T extends CarouselSlide> {
  readonly slide: T;
  readonly index: number;
  readonly source: 'control' | 'keyboard' | 'swipe' | 'autoplay';
}

@Component({
  selector: 'nx-carousel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './carousel.component.html',
  styleUrls: ['./carousel.component.scss'],
  imports: [CommonModule, ButtonComponent],
  host: {
    tabindex: '-1',
    '(pointerenter)': 'hover(true)',
    '(pointerleave)': 'hover(false)',
    '(focusin)': 'focus(true)',
    '(focusout)': 'focus(false, $event)',
    '(keydown)': 'keydown($event)'
  }
})
export class CarouselComponent<T extends CarouselSlide> implements OnChanges, OnInit, OnDestroy {
  @Input({ required: true }) label!: string;
  @Input({ required: true }) slides: readonly T[] = [];
  @Input({ required: true }) slideTemplate!: TemplateRef<CarouselContext<T>>;
  @Input() autoplay = false;
  @Input() interval = 6000;
  @Input() loop = true;
  @Input() presentation: 'standard' | 'showcase' = 'standard';
  @Output() readonly slideChange = new EventEmitter<CarouselChange<T>>();

  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly motion = inject(MotionPreference);
  private readonly zone = inject(NgZone);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: number;
  private hovering = false;
  private focused = false;
  private gesture?: { id: number; x: number; y: number };
  private viewport?: HTMLElement;

  @ViewChild('viewport')
  set slideViewport(view: ElementRef<HTMLElement> | undefined) { this.viewport = view?.nativeElement; }

  index = 0;
  paused = false;
  reduced = this.motion.reduced;
  announcement = '';

  get active(): T | undefined { return this.slides[this.index]; }
  get canPrevious(): boolean { return this.slides.length > 1 && (this.loop || this.index > 0); }
  get canNext(): boolean { return this.slides.length > 1 && (this.loop || this.index < this.slides.length - 1); }

  ngOnChanges(): void {
    this.index = Math.min(this.index, Math.max(0, this.slides.length - 1));
    this.schedule();
  }

  ngOnInit(): void {
    this.motion.changes.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(reduced => {
      this.reduced = reduced;
      this.schedule();
      this.changeDetector.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  select(index: number, source: CarouselChange<T>['source'] = 'control'): void {
    const count = this.slides.length;
    if (count < 2 || !Number.isInteger(index)) {
      return;
    }

    const next = this.loop ? ((index % count) + count) % count : Math.min(count - 1, Math.max(0, index));
    if (next !== this.index) {
      // A touch gesture can start on the slide while a control inside it still has focus.
      if (this.viewport?.contains(this.browser?.document.activeElement ?? null)) {
        this.host.nativeElement.focus();
      }
      this.index = next;
      const slide = this.slides[next];
      if (source !== 'autoplay') {
        this.announcement = (next + 1) + ' of ' + count + '. ' + slide.label;
      }
      this.slideChange.emit({ slide, index: next, source });
    }
    this.schedule();
  }

  toggleAutoplay(): void {
    this.paused = !this.paused;
    this.schedule();
  }

  hover(value: boolean): void {
    this.hovering = value;
    this.schedule();
  }

  focus(value: boolean, event?: FocusEvent): void {
    const target = event?.relatedTarget;
    if (!value && target instanceof Node && this.host.nativeElement.contains(target)) {
      return;
    }
    this.focused = value;
    this.schedule();
  }

  keydown(event: KeyboardEvent): void {
    if (this.viewport?.contains(event.target as Node) || this.slides.length < 2
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    switch (event.key) {
      case 'ArrowLeft': this.select(this.index - 1, 'keyboard'); break;
      case 'ArrowRight': this.select(this.index + 1, 'keyboard'); break;
      case 'Home': this.select(0, 'keyboard'); break;
      case 'End': this.select(this.slides.length - 1, 'keyboard'); break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  swipeStart(event: PointerEvent): void {
    if (event.isPrimary && event.pointerType === 'touch'
      && !(event.target as Element).closest('a, button, input, textarea, select, [contenteditable]')) {
      this.gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  }

  swipeEnd(event: PointerEvent): void {
    const start = this.gesture;
    if (!start || start.id !== event.pointerId) {
      return;
    }
    this.gesture = undefined;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.abs(x) >= 45 && Math.abs(x) > Math.abs(y) * 1.3) {
      this.select(this.index + (x < 0 ? 1 : -1), 'swipe');
    }
  }

  cancelSwipe(): void {
    this.gesture = undefined;
  }

  readonly trackSlide = (_: number, slide: T): string => slide.id;

  private schedule(): void {
    this.clearTimer();
    const browser = this.browser;
    if (!browser || !this.autoplay || this.reduced || this.paused || this.hovering || this.focused || !this.canNext) {
      return;
    }

    const delay = Number.isFinite(this.interval) ? Math.max(1000, this.interval) : 6000;
    this.timer = this.zone.runOutsideAngular(() => browser.setTimeout(() => this.zone.run(() => {
      this.timer = undefined;
      this.select(this.index + 1, 'autoplay');
      this.changeDetector.markForCheck();
    }), delay));
  }

  private clearTimer(): void {
    if (this.timer !== undefined) {
      this.browser?.clearTimeout(this.timer);
      this.timer = undefined;
    }
  }
}

