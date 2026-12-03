import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { publicPages } from '../../../core/models/public-navigation.model';
import { AccordionComponent } from '../../../shared/ui/accordion/accordion.component';
import { AccordionPanelComponent } from '../../../shared/ui/accordion/accordion-panel.component';
import { faqGroups } from './faq.data';

@Component({
  selector: 'app-faq-page', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, AccordionComponent, AccordionPanelComponent],
  templateUrl: './faq-page.component.html', styleUrls: ['./faq-page.component.scss']
})
export class FaqPageComponent {
  readonly topics = faqGroups.map(group => group.category);
  readonly links = [publicPages['how-it-works'], publicPages.resources, publicPages.platform, publicPages.features, publicPages.contact];
  query = '';
  category = '';
  groups = faqGroups;
  count = faqGroups.reduce((sum, group) => sum + group.entries.length, 0);

  filter(query: string, category = this.category): void {
    this.query = query;
    this.category = category;
    const terms = query.toLowerCase().trim().split(/\s+/);
    this.groups = faqGroups.filter(group => !category || group.category === category)
      .map(group => ({ ...group, entries: group.entries.filter(entry => {
        const text = [entry.question, entry.answer, entry.keywords, group.category].join(' ').toLowerCase();
        return terms.every(term => text.includes(term));
      }) })).filter(group => group.entries.length);
    this.count = this.groups.reduce((sum, group) => sum + group.entries.length, 0);
  }
}
