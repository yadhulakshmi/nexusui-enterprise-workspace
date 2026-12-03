import { TestBed } from '@angular/core/testing';

import { BadgeComponent, Indicator } from './badge.component';

describe('BadgeComponent', () => {
  it('provides distinct textual labels for project status, health, and task priorities', () => {
    const fixture = TestBed.createComponent(BadgeComponent);
    const cases: ReadonlyArray<readonly [Indicator, string, string]> = [
      ['in-progress', 'In progress', 'info'], ['at-risk', 'At risk', 'warning'],
      ['urgent', 'Urgent', 'danger'], ['archived', 'Archived', 'neutral']
    ];

    for (const [value, label, tone] of cases) {
      fixture.componentRef.setInput('value', value);
      fixture.detectChanges();
      const badge: HTMLElement = fixture.nativeElement.querySelector('[data-tone]');
      expect(badge.textContent).toBe(label);
      expect(badge.getAttribute('data-tone')).toBe(tone);
    }
  });
});
