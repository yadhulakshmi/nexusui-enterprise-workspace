import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';

import { MotionPreference } from '../../../shared/ui/motion-preference';
import { EnterpriseNetworkComponent } from './enterprise-network.component';

describe('EnterpriseNetworkComponent', () => {
  it('pauses, restores a static reduced-motion scene, and cleans up frames, observation, and scroll listeners', () => {
    const reduced = new BehaviorSubject(false);
    const callbacks = new Map<number, FrameRequestCallback>();
    let lastId = 0;
    spyOn(window, 'requestAnimationFrame').and.callFake(callback => {
      callbacks.set(++lastId, callback);
      return lastId;
    });
    const cancel = spyOn(window, 'cancelAnimationFrame').and.callFake(id => { callbacks.delete(id); });
    const listen = spyOn(window, 'addEventListener').and.callThrough();
    const remove = spyOn(window, 'removeEventListener').and.callThrough();
    const disconnect = spyOn(ResizeObserver.prototype, 'disconnect').and.callThrough();
    spyOnProperty(document, 'hidden', 'get').and.returnValue(false);
    TestBed.configureTestingModule({
      providers: [{ provide: MotionPreference, useValue: { get reduced() { return reduced.value; }, changes: reduced } }]
    });
    const fixture = TestBed.createComponent(EnterpriseNetworkComponent);
    const track = document.createElement('div');
    const bounds = new DOMRect(0, 0, 1000, 2400);
    spyOn(track, 'getBoundingClientRect').and.returnValue(bounds);
    fixture.componentRef.setInput('track', track);
    fixture.detectChanges();
    const scene: HTMLElement = fixture.nativeElement.querySelector('.scene');
    const listener = listen.calls.allArgs().find(args => args[0] === 'scroll')?.[1];
    expect(listener).toBeDefined();

    const frame = callbacks.get(lastId)!;
    callbacks.delete(lastId);
    frame(0);
    expect(scene.classList.contains('moving')).toBeTrue();
    expect(scene.style.getPropertyValue('--network-pose')).toBeTruthy();

    fixture.componentRef.setInput('paused', true);
    fixture.detectChanges();
    window.dispatchEvent(new Event('scroll'));
    expect(scene.classList.contains('moving')).toBeFalse();
    expect(callbacks.size).toBe(0);

    fixture.componentRef.setInput('paused', false);
    fixture.detectChanges();
    expect(callbacks.size).toBe(1);
    reduced.next(true);
    expect(callbacks.size).toBe(0);
    expect(scene.style.getPropertyValue('--network-pose')).toBe('');

    reduced.next(false);
    const pendingFrame = lastId;
    fixture.destroy();
    expect(cancel).toHaveBeenCalledWith(pendingFrame);
    expect(disconnect).toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith('scroll', listener!);
    expect(callbacks.size).toBe(0);
  });
});
