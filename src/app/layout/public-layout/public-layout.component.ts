import { CommonModule, DOCUMENT, ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, HostListener, inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, PRIMARY_OUTLET, Router, RouterModule, UrlTree } from '@angular/router';

import { DEVELOPMENT_PREVIEWS } from '../../core/guards/development-previews';
import { publicAccount, publicNavigation } from '../../core/models/public-navigation.model';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { ThemeSwitcherComponent } from '../../shared/ui/theme-switcher/theme-switcher.component';
import { PublicFooterComponent } from '../footer/public-footer.component';
import { PublicMegaPanelComponent } from './public-mega-panel.component';

const desktopHover = '(min-width: 72rem) and (any-hover: hover) and (any-pointer: fine)';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './public-layout.component.html',
  styleUrls: ['./public-layout.component.scss'],
  imports: [CommonModule, RouterModule, ThemeSwitcherComponent, ButtonComponent, PublicFooterComponent, PublicMegaPanelComponent]
})
export class PublicLayoutComponent implements OnInit, OnDestroy {
  @ViewChild('header', { static: true }) private header!: ElementRef<HTMLElement>;
  @ViewChild('main', { static: true }) private main?: ElementRef<HTMLElement>;
  @ViewChild('menuToggle', { read: ElementRef }) private menuToggle?: ElementRef<HTMLButtonElement>;
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly scroller = inject(ViewportScroller);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly destroyed = inject(DestroyRef);
  private timer?: number;
  private lastPath = '/';
  private desktop?: MediaQueryList;
  private readonly reset = (): void => this.closeMenu();
  readonly showPreviews = inject(DEVELOPMENT_PREVIEWS);
  readonly categories = publicNavigation;
  readonly account = publicAccount;
  get activeRoute(): string {
    return this.lastPath.startsWith('/resources/') ? '/resources' : this.lastPath;
  }
  menuOpen = false;
  categoryOpen: string | null = null;

  ngOnInit(): void {
    this.scroller.setOffset(() => [0, this.header.nativeElement.offsetHeight + 12]);
    this.desktop = this.document.defaultView?.matchMedia?.('(min-width: 72rem)');
    this.desktop?.addEventListener('change', this.reset);
    // The shell's first check can occur after its initial NavigationEnd.
    this.lastPath = this.pathOf(this.router.getCurrentNavigation()?.finalUrl ?? this.router.parseUrl(this.router.url));
    this.router.events.pipe(takeUntilDestroyed(this.destroyed)).subscribe(event => {
      if (event instanceof NavigationEnd) {
        const url = this.router.parseUrl(event.urlAfterRedirects);
        const path = this.pathOf(url);
        const changedPage = this.lastPath !== path;
        this.lastPath = path;
        this.closeMenu();
        if (changedPage && !url.fragment) { this.focusIfUsable(this.main?.nativeElement); }
      }
    });
  }

  ngOnDestroy(): void {
    this.cancelHover();
    this.desktop?.removeEventListener('change', this.reset);
    this.scroller.setOffset([0, 0]);
  }

  skip(event: MouseEvent): void {
    event.preventDefault();
    this.closeMenu();
    this.focusIfUsable(this.main?.nativeElement);
    this.scroller.scrollToAnchor('main-content');
  }

  toggleMenu(): void {
    if (this.menuOpen) {
      this.closeMenu();
    } else {
      this.menuOpen = true;
    }
  }

  toggleCategory(id: string): void {
    this.cancelHover();
    this.categoryOpen = this.categoryOpen === id ? null : id;
  }

  hoverCategory(event: PointerEvent, id?: string): void {
    if (!this.canHover(event)) { return; }
    this.cancelHover();
    const current = this.openElement();
    const active = this.document.activeElement;
    if (active && (current?.querySelector('.dropdown')?.contains(active) ||
      (current?.contains(active) && active.matches(':focus-visible')))) { return; }
    this.timer = this.document.defaultView?.setTimeout(() => {
      this.timer = undefined;
      this.categoryOpen = id ?? null;
      this.changes.markForCheck();
    }, id ? 120 : 180);
  }

  holdPanel(event: PointerEvent): void {
    if (this.canHover(event)) { this.cancelHover(); }
  }

  focusLeft(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (!(next instanceof Node)) { return; }
    if (!this.header.nativeElement.contains(next)) {
      this.closeMenu();
    } else if (this.categoryOpen && !this.openElement()?.contains(next)) {
      this.cancelHover();
      this.categoryOpen = null;
    }
  }

  @HostListener('document:click', ['$event'])
  dismissOutside(event: MouseEvent): void {
    if (!(event.target instanceof Node)) { return; }
    if (!this.header.nativeElement.contains(event.target)) {
      this.closeMenu();
    } else if (!this.openElement()?.contains(event.target)) {
      this.cancelHover();
      this.categoryOpen = null;
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  escape(event: Event): void {
    if (event.defaultPrevented || (!this.categoryOpen && !this.menuOpen)) { return; }
    event.preventDefault();
    this.cancelHover();
    if (this.categoryOpen) {
      const trigger = this.openElement()?.querySelector<HTMLButtonElement>('.disclosure');
      this.categoryOpen = null;
      this.restore(trigger);
    } else {
      this.closeMenu(true);
    }
  }

  closeMenu(restoreFocus = false): void {
    const wasOpen = this.menuOpen;
    this.cancelHover();
    this.menuOpen = false;
    this.categoryOpen = null;
    if (wasOpen && restoreFocus) { this.restore(this.menuToggle?.nativeElement); }
    this.changes.markForCheck();
  }

  private canHover(event: PointerEvent): boolean {
    return event.pointerType === 'mouse' && !!this.document.defaultView?.matchMedia?.(desktopHover).matches;
  }

  private openElement(): HTMLElement | undefined {
    return this.categoryOpen
      ? this.header.nativeElement.querySelector<HTMLElement>('#public-category-' + this.categoryOpen) ?? undefined
      : undefined;
  }

  private cancelHover(): void {
    if (this.timer !== undefined) {
      this.document.defaultView?.clearTimeout(this.timer);
      this.timer = undefined;
    }
  }

  currentState(route: string): 'page' | 'location' | null {
    if (route !== this.activeRoute) { return null; }
    return route === this.lastPath ? 'page' : 'location';
  }

  private pathOf(url: UrlTree): string {
    return '/' + (url.root.children[PRIMARY_OUTLET]?.segments.map(segment => segment.path).join('/') ?? '');
  }

  private restore(trigger?: HTMLButtonElement | null): void {
    if (!trigger?.disabled) { this.focusIfUsable(trigger); }
  }

  private focusIfUsable(target?: HTMLElement | null): void {
    if (target?.isConnected && !target.closest('[hidden], [inert]') && target.getClientRects().length > 0 &&
      target.ownerDocument.defaultView?.getComputedStyle(target).visibility === 'visible') {
      target.focus({ preventScroll: true });
    }
  }
}
