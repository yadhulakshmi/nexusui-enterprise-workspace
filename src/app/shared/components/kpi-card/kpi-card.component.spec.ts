import { TestBed } from '@angular/core/testing';

import { KpiCardComponent } from './kpi-card.component';

describe('KpiCardComponent', () => {
  it('renders a finite metric and a textual trend alongside the chart', () => {
    const fixture = TestBed.createComponent(KpiCardComponent);
    fixture.componentRef.setInput('label', 'Cycle time');
    fixture.componentRef.setInput('value', 6.2);
    fixture.componentRef.setInput('suffix', ' days');
    fixture.componentRef.setInput('trend', 'down');
    fixture.componentRef.setInput('change', -8);
    fixture.componentRef.setInput('sparkline', [12, NaN, 8]);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.textContent).toContain('6.2 days');
    expect(root.textContent).toContain('Down 8%');
    expect(root.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('polyline')?.getAttribute('points')).not.toContain('NaN');
  });

  it('shows no data for non-finite values and suppresses unusable charts', () => {
    const fixture = TestBed.createComponent(KpiCardComponent);
    fixture.componentRef.setInput('label', 'Tasks closed');
    fixture.componentRef.setInput('value', Infinity);
    fixture.componentRef.setInput('sparkline', [NaN, 8, Infinity]);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.textContent).toContain('No data');
    expect(root.querySelector('polyline')).toBeNull();
  });
});
