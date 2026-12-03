import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterModule } from '@angular/router';

import { publicFooterGroups } from '../../core/models/public-navigation.model';

@Component({
  selector: 'app-public-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './public-footer.component.html',
  styleUrls: ['./public-footer.component.scss'],
  imports: [CommonModule, RouterModule]
})
export class PublicFooterComponent {
  @Input() showPreviews = false;
  readonly groups = publicFooterGroups;
}
