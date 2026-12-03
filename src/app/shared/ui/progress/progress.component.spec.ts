import { TestBed } from '@angular/core/testing';

import { ProgressComponent } from './progress.component';

describe('ProgressComponent', () => {
  it('clamps finite values and supplies valid accessible values for invalid input', () => {
    const fixture = TestBed.createComponent(ProgressComponent);
    fixture.componentRef.setInput('label', 'Delivery progress');
    fixture.componentRef.setInput('showLabel', true);

    for (const [input, expected] of [[130, 100], [-10, 0], [NaN, 0], [45.5, 45.5]]) {
      fixture.componentRef.setInput('value', input);
      fixture.detectChanges();
      const progress: HTMLElement = fixture.nativeElement.querySelector('[role="progressbar"]');
      expect(progress.getAttribute('aria-valuenow')).toBe(String(expected));
      expect(progress.getAttribute('aria-label')).toBe('Delivery progress');
      expect(progress.textContent).toContain(expected + '%');
    }
  });
});
