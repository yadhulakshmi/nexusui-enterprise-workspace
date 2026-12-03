import { TestBed } from '@angular/core/testing';

import { ContentStateComponent } from './content-state.component';

describe('ContentStateComponent', () => {
  it('lets the consumer handle retry and secondary actions separately', () => {
    const fixture = TestBed.createComponent(ContentStateComponent);
    fixture.componentRef.setInput('variant', 'error');
    fixture.componentRef.setInput('heading', 'Report couldn’t load');
    fixture.componentRef.setInput('description', 'Try again.');
    fixture.componentRef.setInput('primaryLabel', 'Retry');
    fixture.componentRef.setInput('secondaryLabel', 'View details');
    const retry = jasmine.createSpy('retry');
    const details = jasmine.createSpy('details');
    fixture.componentInstance.primaryAction.subscribe(retry);
    fixture.componentInstance.secondaryAction.subscribe(details);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const [primary, secondary] = Array.from(root.querySelectorAll('button'));

    expect(primary.textContent?.trim()).toBe('Retry');
    primary.click();
    expect(retry).toHaveBeenCalledTimes(1);
    expect(details).not.toHaveBeenCalled();

    expect(secondary.textContent?.trim()).toBe('View details');
    secondary.click();
    expect(details).toHaveBeenCalledTimes(1);
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
