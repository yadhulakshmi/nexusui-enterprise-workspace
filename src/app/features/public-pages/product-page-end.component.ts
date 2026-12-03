import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterModule } from '@angular/router';

import { PublicLink, publicAccount, publicPages } from '../../core/models/public-navigation.model';
import { AccordionComponent } from '../../shared/ui/accordion/accordion.component';
import { AccordionPanelComponent } from '../../shared/ui/accordion/accordion-panel.component';

@Component({
  selector: 'nx-product-page-end',
  standalone: true,
  imports: [CommonModule, RouterModule, AccordionComponent, AccordionPanelComponent],
  templateUrl: './product-page-end.component.html',
  styleUrls: ['./product-page-end.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductPageEndComponent {
  @Input({ required: true }) questions: readonly { question: string; answer: string }[] = [];
  @Input({ required: true }) next!: PublicLink;
  readonly faq = publicPages.faq;
  readonly start = publicAccount.start;
}
