import { AsyncPipe, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

import { DemoAuthService } from '../../../core/services/demo-auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ThemeSwitcherComponent } from '../../../shared/ui/theme-switcher/theme-switcher.component';

type Scene = 'login' | 'register' | 'forgot' | 'reset' | 'welcome';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [AsyncPipe, NgIf, RouterModule, ThemeSwitcherComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-layout.component.html',
  styleUrls: ['./auth-layout.component.scss']
})
export class AuthLayoutComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(DemoAuthService);
  private readonly notifications = inject(NotificationService);

  readonly scenes: Record<Scene, { label: string; title: string; detail: string; chips: readonly [string, string] }> = {
    login: { label: 'Project delivery', title: 'All your work, in context.', detail: 'Pick a fictional identity and see how work looks from another role.', chips: ['Atlas rollout', 'Delivery team'] },
    register: { label: 'Team collaboration', title: 'Start with the people.', detail: 'Create a fictional profile for the next workspace demonstration.', chips: ['Team Member', 'New profile'] },
    forgot: { label: 'Recovery demonstration', title: 'Keep the next step clear.', detail: 'Explore the recovery journey without sending an email.', chips: ['Recovery request', 'Demo confirmation'] },
    reset: { label: 'Form validation', title: 'Practice a fresh start.', detail: 'Try the password checklist and see how confirmation works.', chips: ['Password checklist', 'Match confirmation'] },
    welcome: { label: 'Workspace preview', title: 'Plan your workspace.', detail: 'Set up a fictional workspace or return to the configuration you saved.', chips: ['Demo session', 'Workspace setup'] }
  };

  readonly mode = this.router.events.pipe(
    filter(event => event instanceof NavigationEnd),
    startWith(null),
    map(() => (this.route.firstChild?.snapshot.data['mode'] ?? 'login') as Scene)
  );

  ngOnInit(): void {
    const notice = this.auth.takeStorageNotice();
    if (notice) {
      this.notifications.show(notice, { tone: 'warning' });
    }
  }
}
