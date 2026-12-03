import { CommonModule, ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { distinctUntilChanged, map } from 'rxjs';

import { DemoAuthService } from '../../core/services/demo-auth.service';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { NotificationService } from '../../core/services/notification.service';
import { WorkspaceBreadcrumbService } from '../../core/services/workspace-breadcrumb.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';
import { WorkspaceBreadcrumbComponent } from '../../shared/components/breadcrumb/workspace-breadcrumb.component';
import { WorkspaceHeaderComponent } from '../header/workspace-header.component';

@Component({ selector: "app-workspace-layout", standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: "./workspace-layout.component.html", styleUrls: ["./workspace-layout.component.scss"], imports: [CommonModule, RouterModule, WorkspaceBreadcrumbComponent, WorkspaceHeaderComponent] })
export class WorkspaceLayoutComponent implements OnInit, OnDestroy {
  @ViewChild('content', { read: ElementRef }) private content?: ElementRef<HTMLElement>;
  @ViewChild(WorkspaceHeaderComponent, { read: ElementRef }) private header?: ElementRef<HTMLElement>;
  private readonly scroller = inject(ViewportScroller);
  private readonly auth = inject(DemoAuthService);
  private readonly router = inject(Router);
  private readonly feedback = inject(NotificationService);
  private readonly repository = inject(EnterpriseDataService);
  readonly storageNotice = this.repository.data$.pipe(map(() => this.repository.storageNotice), distinctUntilChanged());
  readonly context = inject(WorkspaceContextService).context$;
  readonly breadcrumbs = inject(WorkspaceBreadcrumbService).breadcrumbs$;

  ngOnInit(): void {
    this.scroller.setOffset(() => [0, this.headerOffset()]);
  }

  ngOnDestroy(): void {
    this.scroller.setOffset([0, 0]);
  }

  private headerOffset(): number {
    const header = this.header?.nativeElement;
    const sticky = header && header.ownerDocument.defaultView?.getComputedStyle(header).position === 'sticky';
    return sticky ? header.offsetHeight + 8 : 0;
  }

  skip(event: MouseEvent): void {
    event.preventDefault();
    const main = this.content?.nativeElement;
    if (main) {
      main.style.scrollMarginBlockStart = this.headerOffset() + 'px';
      main.focus({ preventScroll: true });
      main.scrollIntoView({ block: 'start' });
    }
  }

  logout(): void {
    this.auth.logout();
    const notice = this.auth.takeStorageNotice();
    this.feedback.show(notice ?? 'Signed out of the workspace demo.', { tone: notice ? 'warning' : 'success' });
    void this.router.navigateByUrl('/auth/login', { replaceUrl: true });
  }
}
