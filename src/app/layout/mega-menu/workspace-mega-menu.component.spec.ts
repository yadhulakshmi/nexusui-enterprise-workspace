import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import { closeDelay, desktopQuery, hoverQuery, openDelay, WorkspaceMegaMenuComponent } from './workspace-mega-menu.component';

describe('Workspace mega menu', () => {
  let fixture: ComponentFixture<WorkspaceMegaMenuComponent>;
  let root: HTMLElement;
  let menu: WorkspaceMegaMenuComponent;
  let matches: BehaviorSubject<BreakpointState>;
  let canHover: boolean;

  beforeEach(() => {
    canHover = true;
    matches = new BehaviorSubject<BreakpointState>({ matches: true, breakpoints: {} });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: BreakpointObserver, useValue: { observe: () => matches, isMatched: (query: string) =>
          query === hoverQuery ? canHover : query === desktopQuery && matches.value.matches } }
      ]
    });
    fixture = TestBed.createComponent(WorkspaceMegaMenuComponent);
    fixture.detectChanges();
    root = fixture.nativeElement;
    menu = fixture.componentInstance;
  });

  function trigger(id: string): HTMLButtonElement {
    return root.querySelector<HTMLButtonElement>('#workspace-trigger-' + id)!;
  }

  function pointer(node: Element, type: 'pointerenter' | 'pointerleave', pointerType = 'mouse'): void {
    node.dispatchEvent(new PointerEvent(type, { pointerType }));
  }

  it('opens on hover intent, stays open on panel entry, switches categories, and dismisses after departure', fakeAsync(() => {
    const nav = root.querySelector('nav')!;
    pointer(trigger('workspace'), 'pointerenter');
    tick(openDelay - 1);
    expect(menu.active).toBeNull();
    tick(1);
    fixture.detectChanges();
    expect(trigger('workspace').getAttribute('aria-expanded')).toBe('true');

    pointer(nav, 'pointerleave');
    pointer(root.querySelector('#workspace-panel-workspace')!, 'pointerenter');
    tick(closeDelay);
    expect(menu.active).toBe('workspace');
    pointer(trigger('projects'), 'pointerenter');
    tick(openDelay);
    fixture.detectChanges();
    expect(trigger('projects').getAttribute('aria-expanded')).toBe('true');
    expect(trigger('workspace').getAttribute('aria-expanded')).toBe('false');

    pointer(nav, 'pointerleave');
    tick(closeDelay);
    expect(menu.active).toBeNull();
  }));

  it('preserves click and outside dismissal on touch and suppresses hover when the switcher is open', fakeAsync(() => {
    pointer(trigger('projects'), 'pointerenter', 'touch');
    tick(openDelay);
    expect(menu.active).toBeNull();
    fixture.componentRef.setInput('hoverBlocked', true);
    pointer(trigger('projects'), 'pointerenter');
    tick(openDelay);
    expect(menu.active).toBeNull();

    trigger('projects').click();
    expect(menu.active).toBe('projects');
    trigger('projects').click();
    expect(menu.active).toBeNull();
    trigger('people').click();
    menu.dismissOutside(root.querySelector('nav')!);
    expect(menu.active).toBe('people');
    menu.dismissOutside(document.body);
    expect(menu.active).toBeNull();
  }));

  it('operates mobile categories and nested disclosure, then restores focus with Escape', () => {
    canHover = false;
    matches.next({ matches: false, breakpoints: {} });
    const mobile = root.querySelector<HTMLButtonElement>('.mobile-toggle')!;
    mobile.style.display = 'inline-flex';
    mobile.click();
    fixture.detectChanges();
    expect(mobile.getAttribute('aria-expanded')).toBe('true');

    trigger('projects').click();
    fixture.detectChanges();
    const nested = root.querySelector<HTMLDetailsElement>('#workspace-panel-projects details')!;
    const summary = nested.querySelector('summary')!;
    summary.click();
    expect(nested.open).toBeTrue();
    summary.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(nested.open).toBeFalse();
    expect(menu.active).toBe('projects');
    expect(document.activeElement).toBe(summary);

    summary.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(menu.active).toBeNull();
    expect(document.activeElement).toBe(trigger('projects'));
    trigger('projects').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(mobile.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(mobile);
  });

  it('does not try to focus a detached trigger and closes on a layout change', () => {
    trigger('resources').click();
    fixture.detectChanges();
    const button = trigger('resources');
    const focus = spyOn(button, 'focus');
    button.remove();
    expect(() => menu.escape(new KeyboardEvent('keydown', { key: 'Escape' }))).not.toThrow();
    expect(focus).not.toHaveBeenCalled();
    trigger('people').click();
    matches.next({ matches: false, breakpoints: {} });
    expect(menu.active).toBeNull();
  });

  it('cancels pending hover work on destroy', fakeAsync(() => {
    const opened = jasmine.createSpy('opened');
    menu.opened.subscribe(opened);
    pointer(trigger('workspace'), 'pointerenter');
    fixture.destroy();
    tick(openDelay + closeDelay);
    expect(opened).not.toHaveBeenCalled();
  }));
});
