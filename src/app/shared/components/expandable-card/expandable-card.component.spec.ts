import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ExpandableCardComponent } from './expandable-card.component';

@Component({
  standalone: true,
  imports: [ExpandableCardComponent],
  template: `
    <nx-expandable-card label="Pilot notes" (openChange)="changes.push($event)">
      <button type="button" (click)="actions = actions + 1">Review</button>
    </nx-expandable-card>
  `
})
class DisclosureHost {
  changes: boolean[] = [];
  actions = 0;
}

describe('ExpandableCardComponent', () => {
  it('opens and closes with native disclosure and keeps contextual actions independent', async () => {
    const fixture = TestBed.createComponent(DisclosureHost);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const details = root.querySelector('details')!;
    const summary = details.querySelector('summary')!;
    const action = details.querySelector('button')!;
    expect(details.open).toBeFalse();

    async function toggle(): Promise<void> {
      const next = new Promise<void>(resolve => details.addEventListener('toggle', () => resolve(), { once: true }));
      summary.click();
      await next;
      fixture.detectChanges();
    }
    await toggle();
    expect(details.open).toBeTrue();
    action.click();
    expect(fixture.componentInstance.actions).toBe(1);
    expect(details.open).toBeTrue();
    await toggle();
    expect(details.open).toBeFalse();
    expect(fixture.componentInstance.changes).toEqual([true, false]);
  });
});
