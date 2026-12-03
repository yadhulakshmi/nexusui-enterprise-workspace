import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { CarouselComponent } from '../../../shared/ui/carousel/carousel.component';
import { resources } from './resource.data';

@Component({
  selector: 'app-resources-page', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, CarouselComponent],
  templateUrl: './resources-page.component.html', styleUrls: ['./resources-page.component.scss']
})
export class ResourcesPageComponent {
  readonly categories = [...new Set(resources.map(item => item.category))];
  readonly types = [...new Set(resources.map(item => item.type))];
  readonly featured = resources.slice(0, 3).map(item => ({ ...item, label: item.title }));
  query = '';
  category = '';
  type = '';
  sort = 'featured';
  results = resources;

  filter(query: string, category: string, type: string, sort: string): void {
    this.query = query;
    this.category = category;
    this.type = type;
    this.sort = sort;
    const terms = query.trim().toLowerCase().split(/\s+/);
    this.results = resources.filter(item => (!category || item.category === category) && (!type || item.type === type) &&
      terms.every(term => [item.title, item.summary, ...item.tags].join(' ').toLowerCase().includes(term)));
    if (sort === 'title') { this.results = [...this.results].sort((a, b) => a.title.localeCompare(b.title)); }
  }
}
