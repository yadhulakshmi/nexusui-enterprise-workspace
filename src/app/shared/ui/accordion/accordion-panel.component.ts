import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, inject, Input, OnDestroy, OnInit, Output, signal, ViewChild } from '@angular/core';
import { DOCUMENT } from '@angular/common';

import { AccordionComponent, AccordionItem } from './accordion.component';

let nextPanelId = 0;

@Component({
  selector: 'nx-accordion-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './accordion-panel.component.html',
  styleUrls: ['./accordion-panel.component.scss']
})
export class AccordionPanelComponent implements AccordionItem, OnInit, OnDestroy {
  @Input({ required: true }) label!: string;
  @Input() status = '';
  @Input() disabled = false;
  @Input() initiallyExpanded = false;
  @Input() headingLevel: 2 | 3 | 4 | 5 | 6 = 3;
  @Output() readonly expandedChange = new EventEmitter<boolean>();
  @ViewChild('trigger', { static: true }) private trigger!: ElementRef<HTMLButtonElement>;
  @ViewChild('body', { static: true }) private body!: ElementRef<HTMLElement>;

  private readonly parent = inject(AccordionComponent);
  private readonly document = inject(DOCUMENT);
  private readonly expanded = signal(false);
  readonly isExpanded = this.expanded.asReadonly();
  readonly id = 'nx-accordion-' + nextPanelId++;

  ngOnInit(): void { this.parent.register(this, this.initiallyExpanded); }
  ngOnDestroy(): void { this.parent.remove(this); }
  toggle(): void { this.parent.toggle(this); }

  setExpanded(value: boolean, notify = true): void {
    if (value === this.isExpanded()) {
      return;
    }
    if (!value && this.body?.nativeElement.contains(this.document.activeElement)) {
      this.trigger.nativeElement.focus();
    }
    this.expanded.set(value);
    if (notify) {
      this.expandedChange.emit(value);
    }
  }
}

