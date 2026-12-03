import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';

import { MotionPreference } from '../motion-preference';
import { AnimatedNumberComponent } from './animated-number.component';

describe('AnimatedNumberComponent', () => {
  let motion: BehaviorSubject<boolean>;
  let frames: Map<number, FrameRequestCallback>;
  let nextFrame: number;
  let cancel: jasmine.Spy;

  beforeEach(() => {
    motion = new BehaviorSubject(false);
    frames = new Map();
    nextFrame = 0;
    spyOn(window, 'requestAnimationFrame').and.callFake(callback => {
      frames.set(++nextFrame, callback);
      return nextFrame;
    });
    cancel = spyOn(window, 'cancelAnimationFrame').and.callFake(id => { frames.delete(id); });
    TestBed.configureTestingModule({
      providers: [{ provide: MotionPreference, useValue: { get reduced() { return motion.value; }, changes: motion } }]
    });
  });

  function draw(time: number): void {
    const [id, callback] = Array.from(frames.entries())[0];
    frames.delete(id);
    callback(time);
  }

  it('formats the target accessibly, animates updates, and cancels the pending frame on destruction', () => {
    const fixture = TestBed.createComponent(AnimatedNumberComponent);
    fixture.componentRef.setInput('start', 10);
    fixture.componentRef.setInput('value', 24.5);
    fixture.componentRef.setInput('precision', 1);
    fixture.componentRef.setInput('suffix', '%');
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const visual = root.querySelector('[aria-hidden="true"]')!;
    expect(visual.textContent).toBe('10.0%');
    expect(root.querySelector('.sr-only')?.textContent).toBe('24.5%');

    draw(100);
    draw(700);
    expect(visual.textContent).toBe('24.5%');
    expect(frames.size).toBe(0);

    fixture.componentRef.setInput('value', 30);
    fixture.detectChanges();
    expect(visual.textContent).toBe('24.5%');
    expect(frames.size).toBe(1);
    fixture.destroy();
    expect(cancel).toHaveBeenCalled();
    expect(frames.size).toBe(0);
  });

  it('snaps to the target for reduced motion and falls back safely for invalid values', () => {
    const fixture = TestBed.createComponent(AnimatedNumberComponent);
    fixture.componentRef.setInput('value', 50);
    fixture.detectChanges();
    expect(frames.size).toBe(1);

    motion.next(true);
    fixture.detectChanges();
    expect(fixture.componentInstance.display).toBe(50);
    expect(frames.size).toBe(0);

    fixture.componentRef.setInput('value', NaN);
    fixture.detectChanges();
    expect(fixture.componentInstance.display).toBe(0);
    expect(frames.size).toBe(0);
  });
});
