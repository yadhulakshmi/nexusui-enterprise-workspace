import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { WorkspaceCrumb } from '../../../core/services/workspace-breadcrumb.service';
import { HeadingComponent } from '../heading/heading.component';
import { WorkspaceBreadcrumbComponent } from '../breadcrumb/workspace-breadcrumb.component';

@Component({ selector: "nx-workspace-page-header", standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: "./workspace-page-header.component.html", styleUrls: ["./workspace-page-header.component.scss"], imports: [CommonModule, HeadingComponent, WorkspaceBreadcrumbComponent] })
export class WorkspacePageHeaderComponent {
  @Input({ required: true }) title!: string;
  @Input() description = '';
  @Input() accent = '';
  @Input() status = '';
  @Input() breadcrumbs: readonly WorkspaceCrumb[] = [];
}
