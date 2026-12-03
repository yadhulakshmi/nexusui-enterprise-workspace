import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterModule } from '@angular/router';

import { WorkspaceCrumb } from '../../../core/services/workspace-breadcrumb.service';

@Component({ selector: "nx-workspace-breadcrumb", standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: "./workspace-breadcrumb.component.html", styleUrls: ["./workspace-breadcrumb.component.scss"], imports: [CommonModule, RouterModule] })
export class WorkspaceBreadcrumbComponent {
  @Input({ required: true }) items: readonly WorkspaceCrumb[] = [];
}
