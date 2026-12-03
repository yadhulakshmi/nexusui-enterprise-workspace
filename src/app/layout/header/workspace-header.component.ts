import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, effect, ElementRef, EventEmitter, HostListener, inject, Input, OnChanges, OnDestroy, Output, SimpleChanges, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { NavigationEnd, NavigationStart, Router, RouterModule } from '@angular/router';

import { WorkspaceCommand, WorkspaceHistory, WorkspaceNotice, WorkspacePanel, workspaceCommands } from '../../core/models/workspace-controls.model';
import { workspaceOverviewPath } from '../../core/models/workspace-navigation.model';
import { BusinessMember, Department, Project, Task } from '../../core/models/enterprise-data.model';
import { taskPath } from '../../core/models/task-management.model';
import { projectPath } from '../../core/models/project-management.model';
import { EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { helpArticles } from '../../features/insights/help-content';
import { WorkspaceLibrary } from '../../features/insights/workspace-library.service';
import { ThemeService } from '../../core/services/theme.service';
import { WorkspaceContext } from '../../core/services/workspace-context.service';
import { WorkspaceControlsState } from '../../core/services/workspace-controls-state.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { AvatarComponent } from '../../shared/ui/avatar/avatar.component';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { ThemeSwitcherComponent } from '../../shared/ui/theme-switcher/theme-switcher.component';
import { WorkspaceCommandPaletteComponent } from '../command-palette/workspace-command-palette.component';
import { WorkspaceMegaMenuComponent } from '../mega-menu/workspace-mega-menu.component';
import { WorkspaceNotificationCenterComponent } from '../notification-center/workspace-notification-center.component';

@Component({
  selector: 'app-workspace-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workspace-header.component.html',
  styleUrls: ['./workspace-header.component.scss'],
  imports: [CommonModule, RouterModule, MatDialogModule, AvatarComponent, ButtonComponent, ThemeSwitcherComponent,
    WorkspaceMegaMenuComponent, WorkspaceCommandPaletteComponent, WorkspaceNotificationCenterComponent]
})
export class WorkspaceHeaderComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) context!: WorkspaceContext;
  @Output() readonly signOut = new EventEmitter<void>();
  @ViewChild('workspaceToggle', { read: ElementRef }) private toggle?: ElementRef<HTMLButtonElement>;
  @ViewChild('switcher', { read: ElementRef }) private switcher?: ElementRef<HTMLElement>;
  @ViewChild('searchToggle', { read: ElementRef }) private searchToggle?: ElementRef<HTMLButtonElement>;
  @ViewChild('panelTemplate') private panelTemplate?: TemplateRef<void>;
  @ViewChild(WorkspaceMegaMenuComponent) private mega?: WorkspaceMegaMenuComponent;

  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly view = inject(ViewContainerRef);
  private readonly confirmation = inject(ConfirmationService);
  private readonly state = inject(WorkspaceControlsState);
  private readonly theme = inject(ThemeService);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly destroyed = inject(DestroyRef);
  private readonly library = inject(WorkspaceLibrary, {optional:true});
  private readonly repository = inject(EnterpriseDataService, { optional: true });
  private panelRef?: MatDialogRef<void, WorkspaceCommand>;
  private panelOrigin?: HTMLElement;
  private pendingPanel?: WorkspacePanel;
  private confirmationRef?: MatDialogRef<unknown>;
  private resetVersion = 0;

  readonly overviewPath = workspaceOverviewPath;
  readonly titles: Readonly<Record<WorkspacePanel, string>> = {
    search: 'Command palette', notifications: 'Notifications', profile: 'Account'
  };
  readonly isMac = /Mac/i.test(this.document.defaultView?.navigator.platform ?? '');
  workspaceOpen = false;
  panel: WorkspacePanel | null = null;
  commands: readonly WorkspaceCommand[] = [];
  notices: readonly WorkspaceNotice[] = [];
  unreadCount = 0;
  get history(): WorkspaceHistory {
    return this.state.history(this.context.profile.email);
  }

  constructor() {
    effect(()=>{
      this.library?.data();
      const data=this.repository?.current;
      if(this.context && data){this.updateCommands(data.projects,data.tasks,data.members,data.departments);this.changes.markForCheck();}
    });
    this.repository?.data$.pipe(takeUntilDestroyed(this.destroyed)).subscribe(data => {
      if (this.context) {
        this.updateCommands(data.projects, data.tasks, data.members, data.departments);
        this.refreshNotices();
        this.changes.markForCheck();
      }
    });
    this.state.changes$.pipe(takeUntilDestroyed(this.destroyed)).subscribe(identity=>{
      if(this.context?.profile.email===identity){this.refreshNotices();this.changes.markForCheck();}
    });
    this.router.events.pipe(takeUntilDestroyed(this.destroyed)).subscribe(event => {
      if (event instanceof NavigationStart) { this.resetPanels(); }
      if (event instanceof NavigationEnd && this.context) {
        this.recordDestination(event.urlAfterRedirects);
        this.changes.markForCheck();
      }
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    const previous: WorkspaceContext | undefined = changes['context']?.previousValue;
    if (previous && (previous.profile.email !== this.context.profile.email || previous.profile.role !== this.context.profile.role)) {
      this.resetPanels();
    }
    this.updateCommands(this.repository?.current?.projects ?? [], this.repository?.current?.tasks ?? [],
      this.repository?.current?.members ?? [], this.repository?.current?.departments ?? []);
    this.refreshNotices();
    this.recordDestination(this.router.url);
  }

  private updateCommands(projects: readonly Project[], tasks: readonly Task[], members: readonly BusinessMember[], departments: readonly Department[]): void {
    const current = new Set(projects.filter(item => !item.archived).map(item => item.id));
    this.commands = [...workspaceCommands(this.context.profile.role),
      ...projects.filter(project => !project.archived).map((project): WorkspaceCommand => ({
        id: 'project-record-' + project.id, title: project.name, description: project.code,
        group: 'Navigation', action: 'route', route: projectPath + '/' + project.id,
        keywords: 'project ' + project.status + ' ' + project.id, searchOnly: true
      })),
      ...tasks.filter(task => !task.archived && current.has(task.projectId)).map((task): WorkspaceCommand => ({
        id: 'task-record-' + task.id, title: task.title, description: task.id,
        group: 'Navigation', action: 'route', route: taskPath + '/' + task.id, keywords: 'task ' + task.status, searchOnly: true
      })),
      ...members.filter(item => item.active).map((item): WorkspaceCommand => ({
        id: 'member-record-' + item.id, title: item.name, description: item.jobTitle, route: '/workspace/team/' + item.id,
        group: 'Navigation', action: 'route', keywords: 'member ' + (item.skills ?? []).join(' '), searchOnly: true
      })),
      ...departments.filter(item => !item.archived).map((item): WorkspaceCommand => ({
        id: 'department-record-' + item.id, title: item.name, description: item.label, route: '/workspace/departments/' + item.id,
        group: 'Navigation', action: 'route', keywords: 'department', searchOnly: true
      })),
      ...(this.library?.data().documents ?? []).map((item):WorkspaceCommand=>({
        id:'document-record-'+item.id,title:item.title,description:'Local document',route:'/workspace/documents/'+item.id,
        group:'Navigation',action:'route',keywords:'document '+item.tags,searchOnly:true
      })),
      ...(this.context.profile.role==='team-member'?[]:this.library?.data().reports ?? []).map((item):WorkspaceCommand=>({
        id:'report-record-'+item.id,title:item.name,description:'Saved report configuration',route:'/workspace/reports/'+item.id,
        group:'Navigation',action:'route',keywords:'report '+item.subject,searchOnly:true
      })),
      ...helpArticles.filter(item=>!item.planner || this.context.profile.role!=='team-member').map((item):WorkspaceCommand=>({
        id:'help-record-'+item.id,title:item.title,description:item.category,route:'/workspace/help/'+item.id,
        group:'Navigation',action:'route',keywords:'help',searchOnly:true
      }))];
  }

  ngOnDestroy(): void {
    this.resetPanels();
  }

  get configurationSearch(): string {
    const config = this.context.configuration;
    return [config.workspace.name, config.workspace.organization, config.workspace.industry, config.methodology, config.template].join(' ');
  }

  @HostListener('document:click', ['$event'])
  dismissOutside(event: MouseEvent): void {
    if (!(event.target instanceof Node)) { return; }
    if (this.workspaceOpen && !this.switcher?.nativeElement.contains(event.target)) {
      this.closeWorkspace(false);
    }
    this.mega?.dismissOutside(event.target);
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKey(event: KeyboardEvent): void {
    if (event.defaultPrevented) { return; }
    if (event.key === 'Escape' && !this.panel && event.target instanceof Node) {
      this.closeWorkspace(false);
      this.mega?.dismissOutside(event.target);
    }
    if (event.key.toLowerCase() !== 'k' || event.ctrlKey === event.metaKey || event.altKey ||
      event.shiftKey || event.repeat || event.isComposing || (this.dialog.openDialogs.length && !this.panelRef)) { return; }
    if (this.openPanel('search', this.document.activeElement, true)) {
      event.preventDefault();
    }
  }

  openFromTrigger(panel: WorkspacePanel, event: MouseEvent): void {
    this.openPanel(panel, event.currentTarget instanceof HTMLElement ? event.currentTarget : undefined);
  }

  private openPanel(panel: WorkspacePanel, origin?: Element | null, fromShortcut = false): boolean {
    if (this.panelRef) {
      if (this.panel !== panel) {
        this.pendingPanel = panel;
        this.closePanel();
      }
      return true;
    }
    if (!this.panelTemplate || this.dialog.openDialogs.length) { return false; }
    this.closeWorkspace(false);
    this.mega?.closeAll();
    this.panel = panel;
    const originElement = origin instanceof HTMLElement ? origin : undefined;
    const closingDisclosure = originElement?.closest('#workspace-context-panel, #workspace-categories');
    this.panelOrigin = fromShortcut && (!originElement || !this.usable(originElement) || closingDisclosure)
      ? this.searchToggle?.nativeElement : originElement;
    const version = this.resetVersion;
    const reduced = this.document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ref = this.dialog.open<void, void, WorkspaceCommand>(this.panelTemplate, {
      id: 'workspace-global-controls',
      panelClass: 'nx-workspace-controls',
      viewContainerRef: this.view,
      ariaLabel: this.titles[panel],
      ariaModal: true,
      autoFocus: panel === 'search' ? '#workspace-search-input' : 'first-tabbable',
      restoreFocus: false,
      width: panel === 'search' ? '42rem' : '28rem',
      maxWidth: 'calc(100vw - 2rem)',
      maxHeight: 'min(85vh, 46rem)',
      enterAnimationDuration: reduced ? 0 : 140,
      exitAnimationDuration: reduced ? 0 : 100,
      position: panel === 'search' ? undefined : { top: '1rem', right: '1rem' }
    });
    this.panelRef = ref;
    ref.afterClosed().pipe(takeUntilDestroyed(this.destroyed)).subscribe(command => {
      const trigger = this.panelOrigin;
      const pending = this.pendingPanel;
      this.pendingPanel = undefined;
      this.panelRef = undefined;
      this.panelOrigin = undefined;
      this.panel = null;
      this.changes.markForCheck();
      if (version !== this.resetVersion) { return; }
      if (pending) {
        this.openPanel(pending, this.searchToggle?.nativeElement);
        return;
      }
      this.focus(trigger);
      if (command) { this.execute(command, trigger); }
    });
    this.changes.markForCheck();
    return true;
  }

  closePanel(): void {
    this.panelRef?.close();
  }

  choose(command: WorkspaceCommand, searched = false): void {
    const available = this.commands.find(candidate => candidate.id === command.id && candidate.action);
    if (!available || !this.panelRef) { return; }
    const identity = this.context.profile.email;
    if (available.action !== 'sign-out') { this.state.remember(identity, 'commands', available.id); }
    if (searched) { this.state.remember(identity, 'terms', available.id); }
    this.panelRef.close(available);
  }

  quickAction(id: string): void {
    const command = this.commands.find(candidate => candidate.id === id);
    if (command) { this.choose(command); }
  }

  markRead(id?: string): void {
    this.state.markRead(this.context.profile.email, id);
    this.refreshNotices();
  }

  clearHistory(): void {
    this.state.clearHistory(this.context.profile.email);
  }

  closeWorkspace(restoreFocus: boolean): void {
    if (!this.workspaceOpen) { return; }
    this.workspaceOpen = false;
    if (restoreFocus) { this.focus(this.toggle?.nativeElement); }
  }

  toggleWorkspace(): void {
    this.workspaceOpen = !this.workspaceOpen;
    this.mega?.closeAll();
  }

  private execute(command: WorkspaceCommand, trigger?: HTMLElement): void {
    switch (command.action) {
      case 'route':
        if (command.route) {
          const identity = this.context.profile.email;
          void this.router.navigateByUrl(command.route).then(visited => {
            if (visited) { this.state.remember(identity, 'destinations', command.id); }
          });
        }
        break;
      case 'light':
      case 'dark':
      case 'system':
        this.theme.setPreference(command.action);
        break;
      case 'profile':
      case 'notifications':
        this.openPanel(command.action, trigger);
        break;
      case 'sign-out': {
        const identity = this.context.profile.email;
        const version = this.resetVersion;
        const decision = this.confirmation.confirm({
          title: 'Sign out of NexusUI?',
          description: 'Your saved workspace setup stays on this browser.',
          confirmLabel: 'Sign out',
          variant: 'destructive'
        });
        this.confirmationRef = this.dialog.openDialogs[this.dialog.openDialogs.length - 1];
        decision.pipe(takeUntilDestroyed(this.destroyed)).subscribe(confirmed => {
          this.confirmationRef = undefined;
          if (confirmed && version === this.resetVersion && identity === this.context.profile.email) {
            this.resetPanels();
            this.signOut.emit();
          }
        });
        break;
      }
    }
  }

  private resetPanels(): void {
    this.resetVersion++;
    this.pendingPanel = undefined;
    this.confirmationRef?.close();
    this.closeWorkspace(false);
    this.mega?.closeAll();
    this.closePanel();
  }

  private recordDestination(url: string): void {
    const path = url.split(/[?#]/, 1)[0];
    const command = this.commands.find(candidate => candidate.action === 'route' && candidate.route === path);
    if (command) { this.state.remember(this.context.profile.email, 'destinations', command.id); }
  }

  private refreshNotices(): void {
    this.notices = this.state.notifications(this.context.profile.email);
    this.unreadCount = this.notices.filter(notice => !notice.read).length;
  }

  private usable(trigger: HTMLElement): boolean {
    return trigger.isConnected && !trigger.matches(':disabled') && !trigger.closest('[hidden], [inert]') &&
      trigger.getClientRects().length > 0;
  }

  private focus(trigger?: HTMLElement): void {
    if (trigger && this.usable(trigger)) { trigger.focus({ preventScroll: true }); }
  }
}
