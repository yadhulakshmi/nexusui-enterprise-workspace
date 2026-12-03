import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ButtonComponent } from '../button/button.component';

export interface AccordionItem {
  readonly disabled: boolean;
  readonly isExpanded: () => boolean;
  setExpanded(value: boolean, notify?: boolean): void;
}

@Component({
  selector: 'nx-accordion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './accordion.component.html',
  styleUrls: ['./accordion.component.scss'],
  imports: [CommonModule, ButtonComponent]
})
export class AccordionComponent {
  @Input() multiple = false;
  @Input() bulkActions = false;
  private readonly items = new Set<AccordionItem>();

  register(item: AccordionItem, initiallyExpanded: boolean): void {
    if (initiallyExpanded && !item.disabled
      && (this.multiple || !Array.from(this.items).some(panel => panel.isExpanded()))) {
      item.setExpanded(true, false);
    }
    this.items.add(item);
  }

  remove(item: AccordionItem): void {
    this.items.delete(item);
  }

  toggle(item: AccordionItem): void {
    if (item.disabled) {
      return;
    }
    const expanded = !item.isExpanded();
    if (expanded && !this.multiple) {
      // Close any open panel before opening the requested one.
      for (const panel of this.items) {
        if (panel !== item) {
          panel.setExpanded(false);
        }
      }
    }
    item.setExpanded(expanded);
  }

  setAll(expanded: boolean): void {
    if (this.multiple) {
      for (const panel of this.items) {
        if (!panel.disabled) {
          panel.setExpanded(expanded);
        }
      }
    }
  }
}

