import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';

import { MotionPreference } from '../ui/motion-preference';
import { RevealDirective } from './reveal.directive';

@Component({
  standalone: true,
  imports: [RevealDirective],
  template: '<div nxReveal="slide-up" [revealOnce]="false"><button>Open details</button></div>'
})
class RevealHost {}

describe('RevealDirective', () => {
  let descriptor: PropertyDescriptor | undefined;
  let motion: BehaviorSubject<boolean>;
  let observe: jasmine.Spy;
  let disconnect: jasmine.Spy;
  let callback: IntersectionObserverCallback;
  let cancel: jasmine.Spy;

  beforeEach(() => {
    descriptor = Object.getOwnPropertyDescriptor(window, 'IntersectionObserver');
    motion = new BehaviorSubject(false);
    observe = jasmine.createSpy('observe');
    disconnect = jasmine.createSpy('disconnect');
    class Observer {
      readonly observe = observe;
      readonly disconnect = disconnect;
      constructor(listener: IntersectionObserverCallback) { callback = listener; }
    }
    Object.defineProperty(window, 'IntersectionObserver', { configurable: true, value: Observer });
    cancel = jasmine.createSpy('cancel');
    spyOn(Element.prototype, 'animate').and.returnValue({ cancel } as unknown as Animation);
    TestBed.configureTestingModule({ providers: [{ provide: MotionPreference, useValue: { changes: motion } }] });
  });

  afterEach(() => {
    if (descriptor) {
      Object.defineProperty(window, 'IntersectionObserver', descriptor);
    } else {
      Reflect.deleteProperty(window, 'IntersectionObserver');
    }
  });

  it('keeps content visible when IntersectionObserver is unavailable', () => {
    Object.defineProperty(window, 'IntersectionObserver', { configurable: true, value: undefined });
    const fixture = TestBed.createComponent(RevealHost);
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(getComputedStyle(button.parentElement!).opacity).toBe('1');
    expect(observe).not.toHaveBeenCalled();
    expect(Element.prototype.animate).not.toHaveBeenCalled();
  });

  it('animates on intersection, cancels on reduced motion, and disconnects on destroy', () => {
    const fixture = TestBed.createComponent(RevealHost);
    fixture.detectChanges();
    expect(observe).toHaveBeenCalledTimes(1);
    callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);

    motion.next(true);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
    callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);
    motion.next(false);
    expect(observe).toHaveBeenCalledTimes(2);
    fixture.destroy();
    expect(disconnect).toHaveBeenCalledTimes(2);
  });
});
