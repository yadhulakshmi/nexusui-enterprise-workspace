import { TestBed } from '@angular/core/testing';

import { chartColors, ChartData, chartOptions } from './chart-options';
import { EnterpriseChartComponent, LOAD_CHART } from './enterprise-chart.component';

const data: ChartData = { kind: 'line', valueLabel: 'Completed', rows: [{ label: '06/15', value: 5 }] };

describe('Enterprise chart', () => {
  it('generates safe options, clamps non-finite data and reads active theme tokens', () => {
    const style = { getPropertyValue: (key: string) => key === '--text' ? '#ffffff' : '' };
    const colors = chartColors(style);
    const option = chartOptions({ ...data, rows: [{ label: '<sample>', value: Number.NaN }] }, colors, false);
    expect(option).toEqual(jasmine.objectContaining({
      animation: false, textStyle: jasmine.objectContaining({ color: '#ffffff' })
    }));
    expect(option.tooltip).toEqual(jasmine.objectContaining({ renderMode: 'richText', confine: true }));
    expect(option.series).toEqual([jasmine.objectContaining({ type: 'line', data: [0] })]);
    expect(chartOptions({ kind: 'donut', valueLabel: 'Projects', rows: data.rows }, colors, true).aria)
      .toEqual(jasmine.objectContaining({ enabled: true, decal: { show: true } }));
    expect(chartOptions({ kind: 'bar', valueLabel: 'Hours', comparisonLabel: 'Capacity', rows: data.rows }, colors, false).series)
      .toEqual([jasmine.objectContaining({ type: 'bar', data: [0] }), jasmine.objectContaining({ type: 'bar', data: [5] })]);
  });

  it('waits for dimensions, initializes once, updates options, resizes, and disposes with reduced motion', async () => {
    let resized!: ResizeObserverCallback;
    const observer = { observe: jasmine.createSpy('observe'), unobserve: jasmine.createSpy('unobserve'),
      disconnect: jasmine.createSpy('disconnect') };
    spyOn(window, 'ResizeObserver').and.callFake(function mockResizeObserver(callback: ResizeObserverCallback) {
      resized = callback;
      return observer;
    });
    const media = { matches: true, addEventListener: jasmine.createSpy('add'), removeEventListener: jasmine.createSpy('remove') };
    spyOn(window, 'matchMedia').and.returnValue(media as unknown as MediaQueryList);
    const chart = { setOption: jasmine.createSpy('setOption'), resize: jasmine.createSpy('resize'),
      dispose: jasmine.createSpy('dispose') };
    const createChart = jasmine.createSpy('createChart').and.returnValue(chart);
    const load = jasmine.createSpy('load').and.callFake(() => Promise.resolve({ createChart }));
    TestBed.configureTestingModule({ providers: [{ provide: LOAD_CHART, useValue: load }] });
    const fixture = TestBed.createComponent(EnterpriseChartComponent);
    (fixture.nativeElement as HTMLElement).style.display = 'none';
    fixture.componentRef.setInput('data', data);
    fixture.componentRef.setInput('title', 'Delivery');
    fixture.componentRef.setInput('description', 'Tasks completed');
    fixture.detectChanges();
    await Promise.resolve();
    expect(load).not.toHaveBeenCalled();

    const plot: HTMLElement = fixture.nativeElement.querySelector('.plot');
    expect(observer.observe).toHaveBeenCalledOnceWith(plot);
    Object.defineProperties(plot, { clientWidth: { value: 640 }, clientHeight: { value: 280 } });
    resized([], observer);
    resized([], observer);
    await Promise.resolve();
    expect(load).toHaveBeenCalledTimes(1);
    expect(createChart).toHaveBeenCalledOnceWith(plot);
    expect(chart.setOption.calls.mostRecent().args[0].animation).toBeFalse();
    resized([], observer);
    expect(chart.resize).toHaveBeenCalledTimes(1);

    fixture.componentRef.setInput('data', { ...data, rows: [{ label: '06/15', value: 8 }] });
    fixture.detectChanges();
    await Promise.resolve();
    expect(chart.setOption.calls.mostRecent().args[0].series[0].data).toEqual([8]);
    expect(createChart).toHaveBeenCalledTimes(1);
    fixture.destroy();
    expect(observer.disconnect).toHaveBeenCalledTimes(1);
    expect(media.removeEventListener).toHaveBeenCalledTimes(1);
    expect(chart.dispose).toHaveBeenCalledTimes(1);
  });
});
