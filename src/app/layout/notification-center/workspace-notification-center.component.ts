import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { WorkspaceNotice } from '../../core/models/workspace-controls.model';
import { ButtonComponent } from '../../shared/ui/button/button.component';

@Component({
  selector: 'app-workspace-notification-center',
  standalone: true,
  imports: [CommonModule, ButtonComponent],
  styleUrls: ['./workspace-notification-center.component.scss'],
  templateUrl: './workspace-notification-center.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkspaceNotificationCenterComponent {
  @Input({ required: true }) notices: readonly WorkspaceNotice[] = [];
  @Output() readonly read = new EventEmitter<string | undefined>();
  @Output() readonly command = new EventEmitter<string>();
  readonly categories = ['All categories', 'Workspace', 'System', 'Project', 'Task', 'Timesheet'] as const;
  category: string = this.categories[0];
  unreadOnly = false;

  get visible(): readonly WorkspaceNotice[] {
    return this.notices.filter(notice => (!this.unreadOnly || !notice.read) &&
      (this.category === this.categories[0] || notice.category === this.category));
  }
}
