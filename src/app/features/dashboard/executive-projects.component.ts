import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { RouterModule } from '@angular/router';
import { projectPath } from '../../core/models/project-management.model';
import { AvatarGroupComponent } from '../../shared/ui/avatar-group/avatar-group.component';
import { ProgressComponent } from '../../shared/ui/progress/progress.component';
import { ExecutiveOverview, percentage } from './executive-model';

@Component({
  selector: 'nx-executive-projects', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, AvatarGroupComponent, ProgressComponent],
  templateUrl: './executive-projects.component.html', styleUrls: ['./executive-projects.component.scss']
})
export class ExecutiveProjectsComponent {
  @Input({ required: true }) model!: ExecutiveOverview;
  @Input() showFinancials = false;
  readonly path = projectPath;
  readonly percentage = percentage;

  get risks(): ExecutiveOverview['risk'] {
    return this.model.risk.filter(item => item.reasons.length || (this.showFinancials && item.overrun));
  }
}
