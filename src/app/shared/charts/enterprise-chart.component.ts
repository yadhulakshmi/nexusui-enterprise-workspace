import { CommonModule, DOCUMENT } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, inject, InjectionToken, Input, NgZone, OnChanges, OnDestroy, ViewChild } from '@angular/core';

import type { ChartInstance, createChart } from './chart-engine';
import { chartColors, ChartData, chartOptions } from './chart-options';

export const LOAD_CHART = new InjectionToken<() => Promise<{ createChart: typeof createChart }>>('Chart engine loader', {
  providedIn: 'root', factory: () => () => import('./chart-engine')
});

@Component({
  selector: 'nx-enterprise-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './enterprise-chart.component.html',
  styleUrls: ['./enterprise-chart.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EnterpriseChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) data!: ChartData;
  @Input({ required: true }) title!: string;
  @Input({ required: true }) description!: string;
  @Input() height = 280;
  @Input() loading = false;
  @Input() empty = false;
  @Input() animate = true;
  @ViewChild('plot') private plot?: ElementRef<HTMLElement>;

  private readonly document = inject(DOCUMENT);
  private readonly zone = inject(NgZone);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly load = inject(LOAD_CHART);
  private chart?: ChartInstance;
  private resizeObserver?: ResizeObserver;
  private themeObserver?: MutationObserver;
  private motion?: MediaQueryList;
  private pending = false;
  private destroyed = false;
  private readonly update = (): void => this.render(true);
  private readonly resize = (): void => this.render(false);
  failed = false;
  ready = false;
  private previousKind?: ChartData['kind'];

  ngAfterViewInit(): void {
    const host = this.plot?.nativeElement;
    const browser = this.document.defaultView as (Window & typeof globalThis) | null;
    if (!host || !browser) { return; }

    this.zone.runOutsideAngular(() => {
      if (browser.ResizeObserver) {
        this.resizeObserver = new browser.ResizeObserver(this.resize);
        this.resizeObserver.observe(host);
      } else {
        browser.addEventListener('resize', this.resize);
      }
      if (browser.MutationObserver) {
        this.themeObserver = new browser.MutationObserver(this.update);
        this.themeObserver.observe(this.document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      }
      this.motion = browser.matchMedia?.('(prefers-reduced-motion: reduce)');
      this.motion?.addEventListener('change', this.update);
      this.update();
    });
  }

  ngOnChanges(): void {
    // Wait for bound visibility and size changes to reach the host.
    this.zone.runOutsideAngular(() => queueMicrotask(this.update));
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    this.themeObserver?.disconnect();
    this.document.defaultView?.removeEventListener('resize', this.resize);
    this.motion?.removeEventListener('change', this.update);
    this.zone.runOutsideAngular(() => this.chart?.dispose());
  }

  private render(optionsChanged: boolean): void {
    const host = this.plot?.nativeElement;
    const browser = this.document.defaultView;
    if (this.destroyed || this.failed || this.loading || this.empty || !this.data?.rows.length ||
      !host?.clientWidth || !host.clientHeight || !browser) { return; }

    if (this.chart) {
      if (optionsChanged) {
        const colors = chartColors(browser.getComputedStyle(host));
        this.chart.setOption(chartOptions(this.data, colors, this.animate && !this.motion?.matches),
          { notMerge: this.previousKind !== this.data.kind });
        this.previousKind = this.data.kind;
      } else {
        this.chart.resize({ animation: { duration: 0 } });
      }
      return;
    }
    if (this.pending) { return; }

    this.pending = true;
    void this.load().then(engine => {
      this.pending = false;
      if (this.destroyed || this.loading || this.empty || !this.data.rows.length || !host.clientWidth || !host.clientHeight) { return; }
      this.chart = engine.createChart(host);
      this.update();
      this.zone.run(() => {
        this.ready = true;
        this.changes.markForCheck();
      });
    }).catch(() => {
      this.chart?.dispose();
      this.chart = undefined;
      if (!this.destroyed) {
        this.zone.run(() => {
          this.failed = true;
          this.changes.markForCheck();
        });
      }
    });
  }
}
