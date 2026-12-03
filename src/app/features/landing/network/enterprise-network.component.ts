import { DOCUMENT } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, inject, Input, NgZone, OnChanges, OnDestroy, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';

import { MotionPreference } from '../../../shared/ui/motion-preference';
import { networkPose, networkScenes, NetworkStop } from './network-motion';

@Component({
  selector: 'app-enterprise-network',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enterprise-network.component.html',
  styleUrls: ['./enterprise-network.component.scss'],
  host: { 'aria-hidden': 'true' }
})
export class EnterpriseNetworkComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) track!: HTMLElement;
  @Input() paused = false;
  @ViewChild('scene', { static: true }) private scene!: ElementRef<HTMLElement>;

  private readonly document = inject(DOCUMENT);
  private readonly browser = this.document.defaultView;
  private readonly zone = inject(NgZone);
  private readonly motion = inject(MotionPreference);
  private readonly subscriptions = new Subscription();
  private resizeObserver?: ResizeObserver;
  private frame?: number;
  private stops: NetworkStop[] = [];
  private top = 0;
  private bottom = 0;
  private reduced = this.motion.reduced;
  private initialized = false;
  private measurePending = true;

  ngAfterViewInit(): void {
    const browser = this.browser;
    if (!browser?.requestAnimationFrame) {
      return;
    }
    this.initialized = true;
    this.zone.runOutsideAngular(() => {
      browser.addEventListener('scroll', this.update, { passive: true });
      browser.addEventListener('resize', this.invalidate, { passive: true });
      this.document.addEventListener('visibilitychange', this.update);
      if (browser.ResizeObserver) {
        this.resizeObserver = new browser.ResizeObserver(this.invalidate);
        this.resizeObserver.observe(this.track);
      }
      this.subscriptions.add(this.motion.changes.subscribe(reduced => {
        this.reduced = reduced;
        this.update();
      }));
    });
  }

  ngOnChanges(): void {
    if (this.initialized) {
      this.update();
    }
  }

  ngOnDestroy(): void {
    this.initialized = false;
    this.cancelFrame();
    this.resizeObserver?.disconnect();
    this.browser?.removeEventListener('scroll', this.update);
    this.browser?.removeEventListener('resize', this.invalidate);
    this.document.removeEventListener('visibilitychange', this.update);
    this.subscriptions.unsubscribe();
  }

  private readonly invalidate = (): void => {
    this.measurePending = true;
    this.update();
  };

  private readonly update = (): void => {
    if (!this.initialized || !this.browser) {
      return;
    }
    const scene = this.scene.nativeElement;
    const active = !this.paused && !this.reduced && !this.document.hidden
      && (this.measurePending || this.isVisible(this.browser.scrollY, this.browser.innerHeight));
    if (!active) {
      this.cancelFrame();
      scene.classList.remove('moving');
      if (this.reduced) {
        scene.removeAttribute('style');
      }
      return;
    }
    if (this.frame === undefined) {
      this.zone.runOutsideAngular(() => {
        this.frame = this.browser!.requestAnimationFrame(this.render);
      });
    }
  };

  private readonly render = (): void => {
    this.frame = undefined;
    if (!this.initialized || !this.browser) {
      return;
    }
    const y = this.browser.scrollY;
    const viewport = this.browser.innerHeight;
    if (this.measurePending) {
      const bounds = this.track.getBoundingClientRect();
      this.top = bounds.top + y;
      this.bottom = bounds.bottom + y;
      this.stops = networkScenes.flatMap(({ anchor, pose }) => {
        const target = anchor === null ? this.track : this.track.querySelector('#' + anchor);
        return target ? [{ at: target.getBoundingClientRect().top + y, pose }] : [];
      });
      this.measurePending = false;
    }
    const scene = this.scene.nativeElement;
    const visible = this.isVisible(y, viewport);
    scene.classList.toggle('moving', visible);
    if (!visible) {
      return;
    }
    const pose = networkPose(y + viewport * .28, this.stops);
    const compact = this.browser.innerWidth < 768;
    scene.style.setProperty('--network-pose', compact ? 'scale(1.04)' :
      'perspective(1100px) translate3d(' + pose.x + '%, ' + pose.y + '%, 0) rotateX(' + (pose.tilt * .45) +
      'deg) rotateZ(' + pose.tilt + 'deg) scale(' + pose.scale + ')');
    scene.style.setProperty('--network-opacity', String(pose.opacity));
    scene.style.setProperty('--network-light', 'translateX(' + (pose.glowX - 50) + 'vw)');
  };

  private isVisible(y: number, viewport: number): boolean {
    return y < this.bottom && y + viewport > this.top;
  }

  private cancelFrame(): void {
    if (this.frame !== undefined) {
      this.browser?.cancelAnimationFrame(this.frame);
      this.frame = undefined;
    }
  }
}
