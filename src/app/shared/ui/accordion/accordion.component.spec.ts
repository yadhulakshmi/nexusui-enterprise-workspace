import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AccordionComponent } from './accordion.component';
import { AccordionPanelComponent } from './accordion-panel.component';

@Component({
  standalone: true,
  imports: [AccordionComponent, AccordionPanelComponent],
  template: `
    <nx-accordion [multiple]="multiple" [bulkActions]="true">
      <nx-accordion-panel label="First" [initiallyExpanded]="true" (expandedChange)="changes.push($event)">
        <button type="button">Nested action</button>
      </nx-accordion-panel>
      <nx-accordion-panel label="Second">More details</nx-accordion-panel>
      <nx-accordion-panel label="Unavailable" [disabled]="true">Disabled details</nx-accordion-panel>
    </nx-accordion>
  `
})
class AccordionHost {
  multiple = false;
  changes: boolean[] = [];
}

describe('AccordionComponent', () => {
  it('opens one panel at a time and immediately excludes collapsed controls', () => {
    const fixture = TestBed.createComponent(AccordionHost);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const [first, second, disabled] = Array.from(root.querySelectorAll<HTMLButtonElement>('[aria-expanded]'));
    const firstPanel = root.querySelector('#' + first.getAttribute('aria-controls'))!;
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(firstPanel.getAttribute('aria-labelledby')).toBe(first.id);

    second.click();
    fixture.detectChanges();
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(firstPanel.hasAttribute('inert')).toBeTrue();
    expect(second.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.componentInstance.changes).toEqual([false]);

    disabled.click();
    fixture.detectChanges();
    expect(disabled.disabled).toBeTrue();
    expect(disabled.getAttribute('aria-expanded')).toBe('false');
    expect(second.getAttribute('aria-expanded')).toBe('true');
  });

  it('expands and collapses multiple panels together without enabling disabled panels', () => {
    const fixture = TestBed.createComponent(AccordionHost);
    fixture.componentInstance.multiple = true;
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const action = (label: string) => Array.from(root.querySelectorAll('button')).find(button => button.textContent?.trim() === label)!;

    action('Expand all').click();
    fixture.detectChanges();
    expect(root.querySelectorAll('[aria-expanded="true"]').length).toBe(2);
    action('Collapse all').click();
    fixture.detectChanges();
    expect(root.querySelectorAll('[aria-expanded="true"]').length).toBe(0);
  });
});
