import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterModule } from '@angular/router';

import { PublicCategory } from '../../core/models/public-navigation.model';

@Component({
  selector: 'app-public-mega-panel',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './public-mega-panel.component.html',
  styleUrls: ['./public-mega-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PublicMegaPanelComponent {
  @Input({ required: true }) category!: PublicCategory;
  readonly match = { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'exact' } as const;
}
