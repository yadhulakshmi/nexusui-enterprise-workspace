import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';

import { WorkspaceContextService } from '../../core/services/workspace-context.service';
import { CardComponent } from '../../shared/ui/card/card.component';
import { DashboardPreviewComponent } from '../dashboard/dashboard-preview.component';

@Component({ selector: "app-workspace-overview", standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: "./workspace-overview.component.html", styleUrls: ["./workspace-overview.component.scss"], imports: [CommonModule, RouterModule, CardComponent, DashboardPreviewComponent] })
export class WorkspaceOverviewComponent {
  readonly context = inject(WorkspaceContextService).context$;
}
