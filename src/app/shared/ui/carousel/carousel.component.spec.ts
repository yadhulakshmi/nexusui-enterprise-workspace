import { Component } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';

import { MotionPreference } from '../motion-preference';
import { CarouselChange, CarouselComponent, CarouselSlide } from './carousel.component';

@Component({
  standalone: true,
  imports: [CarouselComponent],
  template: `
    <nx-carousel label="Stories" [slides]="slides" [slideTemplate]="slide" [loop]="loop"
      [autoplay]="autoplay" [interval]="1000" (slideChange)="changes.push($event)"></nx-carousel>
    <ng-template #slide let-story><button type="button">{{ story.label }} action</button></ng-template>
  `
})
class CarouselHost {
  slides: CarouselSlide[] = [{ id: 'one', label: 'First' }, { id: 'two', label: 'Second' }, { id: 'three', label: 'Third' }];
  autoplay = false;
  loop = true;
  changes: CarouselChange<CarouselSlide>[] = [];
}

describe('CarouselComponent', () => {
  let reduced: BehaviorSubject<boolean>;

  beforeEach(() => {
    reduced = new BehaviorSubject(false);
    TestBed.configureTestingModule({
      providers: [{ provide: MotionPreference, useValue: { get reduced() { return reduced.value; }, changes: reduced } }]
    });
  });

  function button(root: HTMLElement, label: string): HTMLButtonElement {
    return Array.from(root.querySelectorAll('button')).find(item => item.textContent?.trim() === label)!;
  }

  it('changes slides with next, previous, and keyboard controls with only one slide in the DOM', () => {
    const fixture = TestBed.createComponent(CarouselHost);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;

    button(root, 'Next').click();
    fixture.detectChanges();
    expect(root.querySelector('[aria-roledescription="slide"]')?.textContent).toContain('Second action');
    expect(root.textContent).not.toContain('First action');
    expect(fixture.componentInstance.changes[0]?.source).toBe('control');

    button(root, 'Previous').click();
    fixture.detectChanges();
    expect(root.querySelector('[aria-roledescription="slide"]')?.textContent).toContain('First action');

    button(root, 'Next').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(root.querySelector('[aria-roledescription="slide"]')?.textContent).toContain('Third action');
    expect(fixture.componentInstance.changes[2]?.source).toBe('keyboard');
  });

  it('pauses on hover and focus, honors a manual pause, and clears the pending timer on destroy', fakeAsync(() => {
    const fixture = TestBed.createComponent(CarouselHost);
    fixture.componentInstance.autoplay = true;
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const carousel = root.querySelector('nx-carousel')!;
    const changes = fixture.componentInstance.changes;

    carousel.dispatchEvent(new Event('pointerenter'));
    tick(2000);
    expect(changes.length).toBe(0);
    carousel.dispatchEvent(new Event('pointerleave'));
    button(root, 'Next').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    tick(2000);
    expect(changes.length).toBe(0);
    button(root, 'Next').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    tick(1000);
    fixture.detectChanges();
    expect(changes.map(change => change.source)).toEqual(['autoplay']);

    button(root, 'Pause autoplay').click();
    fixture.detectChanges();
    carousel.dispatchEvent(new Event('pointerenter'));
    carousel.dispatchEvent(new Event('pointerleave'));
    tick(2000);
    expect(changes.length).toBe(1);

    button(root, 'Resume autoplay').click();
    tick(1000);
    expect(changes.length).toBe(2);
    fixture.destroy();
    tick(2000);
    expect(changes.length).toBe(2);
  }));

  it('disables autoplay when reduced motion is enabled and handles one or zero slides', fakeAsync(() => {
    reduced.next(true);
    const fixture = TestBed.createComponent(CarouselHost);
    fixture.componentInstance.autoplay = true;
    fixture.detectChanges();
    tick(3000);
    const root: HTMLElement = fixture.nativeElement;
    expect(fixture.componentInstance.changes.length).toBe(0);
    expect(button(root, 'Pause autoplay')).toBeUndefined();

    fixture.componentInstance.slides = fixture.componentInstance.slides.slice(0, 1);
    fixture.detectChanges();
    expect(button(root, 'Next')).toBeUndefined();
    expect(root.textContent).toContain('First action');

    fixture.componentInstance.slides = [];
    fixture.detectChanges();
    expect(root.querySelector('[aria-roledescription="slide"]')).toBeNull();
    expect(root.textContent).toContain('No slides available.');
    fixture.destroy();
  }));
});
