import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';

import { roleLabels } from '../../core/models/auth.model';
import { workspaceIdentifier } from '../../core/models/workspace-setup.model';
import { DemoAuthService } from '../../core/services/demo-auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { WorkspaceSetupService } from '../../core/services/workspace-setup.service';
import { ButtonComponent } from '../../shared/ui/button/button.component';

@Component({
  selector: 'app-workspace-ready',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workspace-ready.component.html',
  styleUrls: ['./workspace-ready.component.scss']
})
export class WorkspaceReadyComponent {
  private readonly auth = inject(DemoAuthService);
  private readonly router = inject(Router);
  private readonly notices = inject(NotificationService);
  readonly profile = this.auth.session!.profile;
  readonly role = roleLabels[this.profile.role];
  readonly config = inject(WorkspaceSetupService).current!.config;
  readonly identifier = workspaceIdentifier(this.config.workspace.name);

  logout(): void {
    this.auth.logout();
    const notice = this.auth.takeStorageNotice();
    this.notices.show(notice ?? 'Signed out of the demo.', { tone: notice ? 'warning' : 'success' });
    void this.router.navigateByUrl('/auth/login', { replaceUrl: true });
  }
}
