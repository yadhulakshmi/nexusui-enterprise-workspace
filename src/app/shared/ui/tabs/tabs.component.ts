import { Directionality } from '@angular/cdk/bidi';
import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, EventEmitter, inject, Input, OnDestroy, Output, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTabGroup, MatTabsModule } from '@angular/material/tabs';

import { MotionPreference } from '../motion-preference';

export interface TabItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: string;
  readonly badge?: number;
  readonly disabled?: boolean;
  readonly template: TemplateRef<unknown>;
}

@Component({
  selector: 'nx-tabs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tabs.component.html',
  styleUrls: ['./tabs.component.scss'],
  imports: [CommonModule, MatTabsModule]
})
export class TabsComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) label!: string;
  @Input({ required: true }) tabs: readonly TabItem[] = [];
  @Input() selectedIndex = 0;
  @Output() readonly selectionChange = new EventEmitter<number>();
  @ViewChild(MatTabGroup, { static: true }) private group!: MatTabGroup;
  @ViewChild(MatTabGroup, { static: true, read: ElementRef }) private groupHost!: ElementRef<HTMLElement>;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly direction = inject(Directionality, { optional: true });

  readonly reduced = inject(MotionPreference).changes;
  readonly trackTab = (_: number, tab: TabItem): string => tab.id;

  get activeIndex(): number {
    const index = !this.tabs[this.selectedIndex] || this.tabs[this.selectedIndex].disabled
      ? this.tabs.findIndex(tab => !tab.disabled) : this.selectedIndex;
    return Math.max(0, index);
  }

  ngAfterViewInit(): void {
    this.host.addEventListener('keydown', this.skipDisabledTab, true);
  }

  ngOnDestroy(): void {
    this.host.removeEventListener('keydown', this.skipDisabledTab, true);
  }

  private readonly skipDisabledTab = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) {
      return;
    }

    const target = event.target;
    if (!(target instanceof Element) || target.closest('nx-tabs') !== this.host) {
      return;
    }

    const tab = target.closest('[role="tab"]');
    const tabList = tab?.closest('[role="tablist"]');
    if (!tab || !tabList || tabList.closest('mat-tab-header')?.parentElement !== this.groupHost.nativeElement) {
      return;
    }

    const labels = Array.from(tabList.querySelectorAll('[role="tab"]'));
    const current = labels.indexOf(tab);
    if (current < 0) {
      return;
    }
    const count = labels.length;
    const forward = this.direction?.value === 'rtl' ? -1 : 1;
    let next: number;
    let step: number;

    switch (event.key) {
      case 'ArrowLeft': step = -forward; next = current + step; break;
      case 'ArrowRight': step = forward; next = current + step; break;
      case 'Home': step = 1; next = 0; break;
      case 'End': step = -1; next = count - 1; break;
      default: return;
    }

    const wrap = (index: number) => (index + count) % count;
    next = wrap(next);
    // Material 16 deliberately allows focus on disabled labels. Intercept only those moves.
    if (labels[next].getAttribute('aria-disabled') !== 'true') {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    for (let visited = 0; visited < count; visited++, next = wrap(next + step)) {
      if (labels[next].getAttribute('aria-disabled') !== 'true') {
        this.group.focusTab(next);
        return;
      }
    }
  };
}

