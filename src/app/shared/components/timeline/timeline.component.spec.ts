import { TestBed } from '@angular/core/testing';

import { TimelineComponent, TimelineEvent } from './timeline.component';

describe('TimelineComponent', () => {
  it('preserves order and dates, marks the current item, and emits the action event', () => {
    const events: TimelineEvent[] = [
      { id: 'a', title: 'Brief', datetime: '2027-02-01', dateLabel: 'Feb 1', state: 'completed' },
      { id: 'b', title: 'Review', datetime: '2027-02-02', dateLabel: 'Feb 2', state: 'current' },
      { id: 'c', title: 'Approval', datetime: '2027-02-03', dateLabel: 'Feb 3', state: 'error', actionLabel: 'Inspect' },
      { id: 'd', title: 'Release', datetime: '2027-02-04', dateLabel: 'Feb 4', state: 'upcoming' }
    ];
    const fixture = TestBed.createComponent(TimelineComponent);
    fixture.componentRef.setInput('label', 'Delivery');
    fixture.componentRef.setInput('orientation', 'horizontal');
    fixture.componentRef.setInput('events', events);
    const action = jasmine.createSpy('action');
    fixture.componentInstance.actionSelected.subscribe(action);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;

    expect(Array.from(root.querySelectorAll('time'), time => time.dateTime)).toEqual(events.map(entry => entry.datetime));
    expect(root.querySelector('[aria-current="step"]')?.textContent).toContain('Review');
    expect(root.textContent).toContain('Completed');
    expect(root.textContent).toContain('Upcoming');
    expect(root.textContent).toContain('Needs attention');
    root.querySelector<HTMLButtonElement>('button')!.click();
    expect(action).toHaveBeenCalledOnceWith(events[2]);
  });
});
