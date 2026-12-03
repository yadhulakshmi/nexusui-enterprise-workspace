import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';

import { roleLabels } from '../../../core/models/auth.model';
import { DemoAuthService } from '../../../core/services/demo-auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ThemeService } from '../../../core/services/theme.service';
import { WorkspaceSetupService } from '../../../core/services/workspace-setup.service';
import { ButtonComponent } from '../../../shared/ui/button/button.component';

@Component({
  selector: 'app-auth-welcome',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-welcome.component.html',
  styleUrls: ['./auth-welcome.component.scss']
})
export class AuthWelcomeComponent {
  private readonly auth = inject(DemoAuthService);
  private readonly router = inject(Router);
  private readonly notices = inject(NotificationService);
  private readonly setup = inject(WorkspaceSetupService);
  private readonly theme = inject(ThemeService);

  readonly session = this.auth.session$;
  readonly roles = roleLabels;
  readonly workspaceSetup = this.auth.session ? this.setup.open(this.auth.session.profile, this.theme.preference()) : null;

  logout(): void {
    this.auth.logout();
    const notice = this.auth.takeStorageNotice();
    this.notices.show(notice ?? 'Signed out of the demo.', { tone: notice ? 'warning' : 'success' });
    void this.router.navigateByUrl('/auth/login', { replaceUrl: true });
  }
}
