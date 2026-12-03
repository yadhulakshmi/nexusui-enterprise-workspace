import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { map } from 'rxjs';

import { resourceBySlug, resources } from './resource.data';

@Component({
  selector: 'app-resource-detail', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule], templateUrl: './resource-detail.component.html',
  styleUrls: ['./resource-detail.component.scss']
})
export class ResourceDetailComponent {
  readonly model = inject(ActivatedRoute).paramMap.pipe(map(params => {
    const article = resourceBySlug(params.get('slug'));
    return { article, related: article?.related.flatMap(id => resources.filter(item => item.id === id)) ?? [] };
  }));
}
