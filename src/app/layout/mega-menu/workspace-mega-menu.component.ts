import { BreakpointObserver } from '@angular/cdk/layout';
import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, EventEmitter, inject, Input, OnDestroy, Output, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { DemoRole } from '../../core/models/auth.model';
import { workspaceGroups, workspaceGroupsForRole, workspaceNavigation } from '../../core/models/workspace-navigation.model';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { WorkspaceMegaPanelComponent } from './workspace-mega-panel.component';

export const desktopQuery = '(min-width: 48rem)';
export const hoverQuery = '(min-width: 48rem) and (any-hover: hover) and (any-pointer: fine)';
export const openDelay = 120;
export const closeDelay = 180;

@Component({
  selector: 'app-workspace-mega-menu',
  standalone: true,
  imports: [CommonModule, ButtonComponent, WorkspaceMegaPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workspace-mega-menu.component.html',
  styleUrls: ['./workspace-mega-menu.component.scss']
})
export class WorkspaceMegaMenuComponent implements OnDestroy {
  @Input() hoverBlocked = false;
  @Output() readonly opened = new EventEmitter<void>();
  @ViewChild('mobileToggle', { read: ElementRef }) private mobileToggle?: ElementRef<HTMLButtonElement>;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly breakpoint = inject(BreakpointObserver);
  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private timer?: number;

  categories = workspaceGroups;
  @Input() set role(role: DemoRole) {
    this.categories = workspaceGroupsForRole(role);
    this.closeAll();
  }
  active: string | null = null;
  currentCategory: string | null = null;
  mobileOpen = false;

  constructor() {
    this.updateCurrentCategory();
    this.router.events.pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.updateCurrentCategory();
        this.closeAll();
      });
    this.breakpoint.observe(desktopQuery).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.closeAll());
  }

  toggleMobile(): void {
    if (this.mobileOpen) {
      this.closeAll();
    } else {
      this.mobileOpen = true;
      this.opened.emit();
    }
  }

  toggle(id: string): void {
    this.keepOpen();
    if (this.active === id) {
      this.closeCategory();
    } else {
      this.openCategory(id);
    }
  }

  pointerEntered(event: PointerEvent, id: string): void {
    if (this.hoverBlocked || event.pointerType !== 'mouse' || !this.breakpoint.isMatched(hoverQuery)) {
      return;
    }
    this.keepOpen();
    if (id !== this.active && !this.hasKeyboardFocus()) {
      this.timer = this.document.defaultView?.setTimeout(() => {
        this.timer = undefined;
        if (!this.hoverBlocked && !this.hasKeyboardFocus()) { this.openCategory(id); }
      }, openDelay);
    }
  }

  pointerLeft(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || !this.breakpoint.isMatched(hoverQuery)) {
      return;
    }
    this.keepOpen();
    if (this.active && !this.hasKeyboardFocus()) {
      this.timer = this.document.defaultView?.setTimeout(() => {
        this.timer = undefined;
        if (!this.hasKeyboardFocus()) { this.closeCategory(); }
      }, closeDelay);
    }
  }

  keepOpen(): void {
    if (this.timer !== undefined) {
      this.document.defaultView?.clearTimeout(this.timer);
      this.timer = undefined;
    }
  }

  focusLeft(event: FocusEvent): void {
    if (event.relatedTarget instanceof Node && !this.host.contains(event.relatedTarget)) {
      this.closeAll();
    }
  }

  dismissOutside(target: Node): void {
    if (!this.host.contains(target)) { this.closeAll(); }
  }

  navigated(): void {
    const trigger = this.breakpoint.isMatched(desktopQuery) && this.active
      ? this.host.querySelector<HTMLButtonElement>('#workspace-trigger-' + this.active)
      : this.mobileToggle?.nativeElement;
    this.closeAll();
    this.restoreFocus(trigger);
  }

  escape(event: Event): void {
    if (!this.active && !this.mobileOpen) { return; }
    event.preventDefault();
    event.stopPropagation();
    if (this.active) {
      const trigger = this.host.querySelector<HTMLButtonElement>('#workspace-trigger-' + this.active);
      this.closeCategory();
      this.restoreFocus(trigger);
    } else {
      this.closeAll();
      this.restoreFocus(this.mobileToggle?.nativeElement);
    }
  }

  closeAll(): void {
    this.mobileOpen = false;
    this.closeCategory();
  }

  ngOnDestroy(): void { this.keepOpen(); }

  private openCategory(id: string): void {
    this.active = id;
    this.opened.emit();
    this.changeDetector.markForCheck();
  }

  private closeCategory(): void {
    this.keepOpen();
    this.active = null;
    this.changeDetector.markForCheck();
  }

  private hasKeyboardFocus(): boolean {
    const focused = this.document.activeElement;
    return !!focused && !!this.active && (focused.closest('#workspace-panel-' + this.active) !== null ||
      (focused.id === 'workspace-trigger-' + this.active && focused.matches(':focus-visible')));
  }

  private restoreFocus(trigger?: HTMLButtonElement | null): void {
    if (trigger?.isConnected && !trigger.disabled && trigger.getClientRects().length > 0) {
      trigger.focus();
    }
  }

  private updateCurrentCategory(): void {
    this.currentCategory = workspaceNavigation.find(item => item.availability === 'available' &&
      this.router.isActive(item.route, { paths: 'subset', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' }))
      ?.category.toLowerCase() ?? null;
  }
}
