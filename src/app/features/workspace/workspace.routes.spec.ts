import { ESCAPE } from '@angular/cdk/keycodes';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { BehaviorSubject, of } from 'rxjs';

import { createEnterpriseDemo } from '../../core/data/demo-enterprise-data';
import { demoProfiles, DemoSession } from '../../core/models/auth.model';
import { emptyWorkspace, WorkspaceSetup } from '../../core/models/workspace-setup.model';
import { ENTERPRISE_CLOCK, EnterpriseDataService } from '../../core/services/enterprise-data.service';
import { DemoAuthService } from '../../core/services/demo-auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemePreference, ThemeService } from '../../core/services/theme.service';
import { WorkspaceContextService } from '../../core/services/workspace-context.service';
import { WorkspaceSetupService } from '../../core/services/workspace-setup.service';
import { ConfirmationService } from '../../shared/components/confirmation-dialog/confirmation.service';
import { LOAD_CHART } from '../../shared/charts/enterprise-chart.component';
import { WorkspaceReadyComponent } from '../onboarding/workspace-ready.component';
import { WorkspaceLibrary } from '../insights/workspace-library.service';
import { workspaceRoutes } from './workspace.routes';

@Component({ standalone: true, template: '<p>Destination</p>' })
class Destination {}

function setup(name: string, completed: boolean): WorkspaceSetup {
  const config = emptyWorkspace('system');
  config.workspace.name = name;
  config.workspace.organization = 'Demo Studio';
  config.workspace.industry = 'Education';
  config.methodology = 'Hybrid';
  config.template = 'Product launch';
  return { config, step: 6, furthest: 6, completed };
}

describe('Workspace entry', () => {
  const preference = signal<ThemePreference>('system');
  let session: BehaviorSubject<DemoSession | null>;
  let records: Map<string, WorkspaceSetup>;
  let logout: jasmine.Spy;
  let active: WorkspaceSetup | null;
  const originalStorage = new Map<string, string | null>();

  beforeEach(() => {
    preference.set('system');
    for (const profile of demoProfiles) {
      for (const prefix of ['nexusui.workspace-controls.v1.', 'nexusui.dashboard-views.', 'nexusui.enterprise.', 'nexusui.project-view.', 'nexusui.task-view.v1.', 'nexusui.kanban.v1.', 'nexusui.workspace-library.v1.']) {
        const key = prefix + profile.email;
        originalStorage.set(key, localStorage.getItem(key));
        localStorage.removeItem(key);
      }
    }
    session = new BehaviorSubject<DemoSession | null>(null);
    records = new Map();
    active = null;
    logout = jasmine.createSpy('logout').and.callFake(() => session.next(null));
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideRouter([
          { path: 'workspace', loadChildren: () => Promise.resolve(workspaceRoutes) },
          { path: 'auth/login', component: Destination },
          { path: 'onboarding', component: Destination },
          { path: 'onboarding/complete', component: WorkspaceReadyComponent },
          { path: '', pathMatch: 'full', component: Destination }
        ]),
        { provide: ENTERPRISE_CLOCK, useValue: () => new Date('2026-11-30T12:00:00Z') },
        { provide: LOAD_CHART, useValue: async () => ({
          createChart: () => ({ setOption: () => {}, resize: () => {}, dispose: () => {} })
        }) },
        { provide: DemoAuthService, useValue: { session$: session.asObservable(), get session() { return session.value; }, logout, takeStorageNotice: () => null } },
        { provide: ThemeService, useValue: { preference, setPreference: (value: ThemePreference) => preference.set(value) } },
        { provide: NotificationService, useValue: { show: jasmine.createSpy('show') } },
        { provide: WorkspaceSetupService, useValue: { open: (profile: typeof demoProfiles[number]) => active = records.get(profile.email) ?? setup('', false), get current() { return active; }, storageIssue: false } }
      ]
    });
  });

  afterEach(() => {
    for (const [key, value] of originalStorage) {
      if (value === null) { localStorage.removeItem(key); } else { localStorage.setItem(key, value); }
    }
    originalStorage.clear();
  });

  function pressEscape(target: Element): void {
    // Material 16 checks the legacy key code supplied by real Escape events.
    const options = { key: 'Escape', code: 'Escape', keyCode: ESCAPE, bubbles: true, cancelable: true };
    const event = new KeyboardEvent('keydown', options);
    target.dispatchEvent(event);
    expect(event.defaultPrevented).toBeTrue();
  }

  function overlays(): HTMLElement {
    return TestBed.inject(OverlayContainer).getContainerElement();
  }

  function buttonNamed(root: Element, name: string): HTMLButtonElement {
    return Array.from(root.querySelectorAll('button')).find(button => button.textContent?.trim() === name)!;
  }

  async function settle(harness: RouterTestingHarness): Promise<void> {
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  function signIn(index: number): void {
    session.next({ profile: demoProfiles[index], persistence: 'tab', startedAt: 1 });
  }

  it('preserves an unsupported enterprise snapshot when a mutation is attempted', async () => {
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    signIn(0);
    const key = 'nexusui.enterprise.' + demoProfiles[0].email;
    const original = JSON.stringify({ version: 99, seedDay: '2026-12-03', projects: [{ id: 'future-project' }] });
    localStorage.setItem(key, original);
    const harness = await RouterTestingHarness.create('/workspace/overview');
    const repository = harness.fixture.debugElement.query(By.css('app-workspace-overview')).injector.get(EnterpriseDataService);
    const snapshot = repository.current!;
    expect(repository.storageNotice).toContain('read-only');
    expect(harness.routeNativeElement?.querySelector('main > [role="status"]')?.textContent).toContain('read-only');
    expect(() => repository.execute({ type: 'archive', id: snapshot.projects[0].id })).toThrowError(/preserve its stored record/);
    expect(repository.current).toBe(snapshot);
    expect(localStorage.getItem(key)).toBe(original);
  });

  it('versions and archives local documents without publishing a failed storage write', async () => {
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/documents');
    const injector = harness.fixture.debugElement.query(By.css('nx-local-documents')).injector;
    const library = injector.get(WorkspaceLibrary);
    const repository = injector.get(EnterpriseDataService);
    const project = repository.execute({ type: 'create', input: { ...repository.current!.projects[0], code: 'NX-PHASE12' }, milestones: [] });
    const id=library.saveDocument({title:'Demo brief',body:'First revision',folder:'',project,tags:'demo'});
    library.saveDocument({title:'Demo brief',body:'Second revision',folder:'',project,tags:'demo'},id);
    await harness.navigateByUrl('/workspace/documents/'+id);
    expect(harness.routeNativeElement!.querySelector('nx-local-documents pre')?.textContent).toContain('Second revision');
    expect(library.data().documents.find(item=>item.id===id)?.versions[0].body).toBe('First revision');
    const detail = harness.routeNativeElement!.querySelector('nx-local-documents')!;
    const projectLink = 'a[href="/workspace/projects/' + project + '"]';
    expect(detail.querySelector(projectLink)).not.toBeNull();
    repository.execute({ type: 'delete', id: project });
    harness.detectChanges();
    expect(detail.querySelector(projectLink)).toBeNull();
    expect(detail.textContent).toContain('Project unavailable');
    expect(library.data().documents.find(item=>item.id===id)?.project).toBe(project);
    expect(()=>library.removeDocument(id)).toThrowError(/Archive/);
    library.setDocumentFlag(id,'archived',true);
    spyOn(Storage.prototype,'setItem').and.throwError('Quota reached');
    expect(()=>library.removeDocument(id)).toThrow();
    expect(library.data().documents.find(item=>item.id===id)?.archived).toBeTrue();
  });

  it('protects reports while leaving document, help and personal settings routes available', async () => {
    for (const profile of demoProfiles) { records.set(profile.email, setup('Atlas Operations', true)); }
    signIn(2);
    const harness = await RouterTestingHarness.create('/workspace/reports/new');
    expect(TestBed.inject(Router).url).toBe('/workspace/overview');
    await harness.navigateByUrl('/workspace/documents');
    expect(harness.routeNativeElement!.querySelector('nx-local-documents h1')?.textContent).toContain('Document library');
    expect(harness.routeNativeElement!.querySelector('nx-local-documents input[type="file"]')).toBeNull();
    await harness.navigateByUrl('/workspace/help/getting-started');
    expect(harness.routeNativeElement!.querySelector('nx-workspace-help h1')?.textContent).toContain('Getting started');
    await harness.navigateByUrl('/workspace/settings');
    expect(harness.routeNativeElement!.querySelector('nx-workspace-settings')?.textContent).toContain('Appearance');
    expect(harness.routeNativeElement!.querySelector('nx-workspace-settings form')).toBeNull();
  });

  it('exposes directory and department routes and restricts people mutations and capacity routes', async () => {
    for (const profile of demoProfiles) { records.set(profile.email, setup('Atlas Operations', true)); }
    signIn(2);
    const harness = await RouterTestingHarness.create('/workspace/resources/schedule');
    expect(TestBed.inject(Router).url).toBe('/workspace/team');
    expect(harness.routeNativeElement!.querySelector('nx-team-directory')?.textContent).toContain('Team directory');
    await harness.navigateByUrl('/workspace/departments');
    expect(harness.routeNativeElement!.querySelector('nx-departments')?.textContent).toContain('Organizational structure');
    await harness.navigateByUrl('/workspace/timesheets/approvals');
    expect(TestBed.inject(Router).url).toBe('/workspace/team');
    await harness.navigateByUrl('/workspace/team/new');
    expect(TestBed.inject(Router).url).toBe('/workspace/team');
    signIn(0);
    await harness.navigateByUrl('/workspace/team/new');
    expect(harness.routeNativeElement!.querySelector('nx-team-directory h1')?.textContent).toContain('Create member');
  });

  it('shows submitted timesheets in the approval route and restores the committed decision', async () => {
    for (const profile of demoProfiles) { records.set(profile.email, setup('Atlas Operations', true)); }
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/timesheets');
    const repo = harness.fixture.debugElement.query(By.css('nx-timesheets')).injector.get(EnterpriseDataService);
    const data = repo.current!;
    const project = data.projects.find(item=>item.status==='active')!;
    const id = repo.execute({type:'people-sheet-open',memberId:project.managerId,day:data.asOf});
    repo.execute({type:'people-entry-save',id,input:{day:data.asOf,projectId:project.id,minutes:30,note:'Review demo planning.'}});
    repo.execute({type:'people-sheet-state',id,status:'submitted'});
    await harness.navigateByUrl('/workspace/timesheets/approvals');
    const page = harness.routeNativeElement!.querySelector('nx-timesheets')!;
    buttonNamed(page,'Open').click();
    harness.detectChanges();
    buttonNamed(page,'Approve timesheet').click();
    harness.detectChanges();
    expect(page.textContent).toContain('Status · Approved');
    signIn(1);
    expect(repo.current!.timesheets?.some(item=>item.id===id) ?? false).toBeFalse();
    signIn(0);
    expect(repo.current!.timesheets?.find(item=>item.id===id)?.status).toBe('approved');
  });

  it('uses the shared task repository and keeps a successful migration after returning to an identity', async () => {
    for (const profile of demoProfiles) { records.set(profile.email, setup('Atlas Operations', true)); }
    const seed = createEnterpriseDemo('2026-11-30');
    const project = seed.projects.find(item => item.status === 'active')!;
    const key = 'nexusui.enterprise.' + demoProfiles[0].email;
    localStorage.setItem(key, JSON.stringify({ version: 1, seedDay: seed.asOf, projects: seed.projects, milestones: seed.milestones, risks: [], events: [] }));
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/tasks?project=' + project.id);
    const repository = harness.fixture.debugElement.query(By.css('nx-task-portfolio')).injector.get(EnterpriseDataService);
    const input = { projectId: project.id, title: 'Review release plan', description: 'Fictional release scope.', start: seed.asOf, due: seed.asOf,
      estimatedHours: 2, assigneeId: project.managerId, priority: 'urgent' as const, tags: [], dependencyIds: [] };
    const id = repository.execute({ type: 'task-create', input });
    expect(JSON.parse(localStorage.getItem(key)!).version).toBe(3);
    await harness.navigateByUrl('/workspace/tasks/' + id);
    expect(harness.routeNativeElement!.querySelector('nx-task-detail h1')?.textContent).toContain(input.title);
    await harness.navigateByUrl('/workspace/kanban?project=' + project.id);
    const board = harness.routeNativeElement!.querySelector('nx-kanban')!;
    const card = Array.from(board.querySelectorAll('article.card')).find(item => item.textContent?.includes(input.title))!;
    buttonNamed(card, 'Move to Active').click();
    harness.detectChanges();
    expect(repository.current!.tasks.find(item => item.id === id)?.status).toBe('active');
    await harness.navigateByUrl('/workspace/timeline?project=' + project.id);
    expect(harness.routeNativeElement!.querySelector('nx-task-timeline h1')?.textContent).toContain('Gantt');
    signIn(1);
    expect(repository.current!.tasks.some(item => item.id === id)).toBeFalse();
    signIn(0);
    expect(repository.current!.tasks.find(item => item.id === id)?.status).toBe('active');
    spyOn(Storage.prototype, 'setItem').and.throwError('quota');
    const persisted = repository.current;
    expect(() => repository.execute({ type: 'task-move', id, status: 'blocked' })).toThrowError(/storage/);
    expect(repository.current).toBe(persisted);
  });

  it('uses explicit UTC headings for the scheduling calendar and follows week, day and agenda views', async () => {
    TestBed.overrideProvider(ENTERPRISE_CLOCK, { useValue: () => new Date('2024-02-29T12:00:00Z') });
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/calendar');
    const calendar = harness.routeNativeElement!.querySelector('nx-workspace-calendar')!;
    expect(calendar.querySelector('h2')?.textContent).toContain('February 2024');
    expect(calendar.querySelector('button[aria-current="date"]')?.getAttribute('aria-label')).toContain('2024-02-29 UTC');
    buttonNamed(calendar, 'Next period').click();
    harness.detectChanges();
    expect(calendar.querySelector('h2')?.textContent).toContain('March 2024');
    buttonNamed(calendar, 'Week').click();
    harness.detectChanges();
    expect(calendar.querySelectorAll('tbody td').length).toBe(7);
    buttonNamed(calendar, 'Day').click();
    harness.detectChanges();
    expect(calendar.querySelector('table')).toBeNull();
    buttonNamed(calendar, 'Agenda').click();
    harness.detectChanges();
    expect(calendar.textContent).toContain('Next 30 UTC days');
  });

  it('requires an explicit personal work profile and keeps task management restricted for Team Members', async () => {
    records.set(demoProfiles[2].email, setup('Atlas Operations', true));
    signIn(2);
    const harness = await RouterTestingHarness.create('/workspace/tasks/new');
    expect(TestBed.inject(Router).url).toBe('/workspace/tasks');
    await harness.navigateByUrl('/workspace/my-tasks');
    const page = harness.routeNativeElement!.querySelector('nx-task-portfolio')!;
    expect(page.textContent).toContain('0 matching tasks');
    const profile = page.querySelector<HTMLSelectElement>('section select')!;
    profile.selectedIndex = 1;
    profile.dispatchEvent(new Event('change', { bubbles: true }));
    harness.detectChanges();
    expect(page.querySelectorAll('tbody tr').length).toBeGreaterThan(0);
    expect(page.querySelector('a[href$="/edit"]')).toBeNull();
    expect(localStorage.getItem('nexusui.task-view.v1.' + demoProfiles[2].email)).toContain(profile.value);
  });

  it('opens the project portfolio and supports searching, paging and switching views', async () => {
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/projects');
    const portfolio = harness.routeNativeElement!.querySelector('nx-project-portfolio')!;
    expect(portfolio.querySelectorAll('nx-progress').length).toBe(8);
    buttonNamed(portfolio, 'Next page').click();
    harness.detectChanges();
    expect(portfolio.textContent).toContain('Page 2 of 4');
    const search = portfolio.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'NX-101';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    buttonNamed(portfolio, 'Table').click();
    harness.detectChanges();
    expect(portfolio.querySelectorAll('tbody tr').length).toBe(1);
    expect(portfolio.querySelector('tbody a')?.getAttribute('href')).toBe('/workspace/projects/project-1');
    await harness.navigateByUrl('/workspace/projects/project-1');
    expect(harness.routeNativeElement!.querySelector('#project-overview')).not.toBeNull();
    await harness.navigateByUrl('/workspace/projects/unknown');
    expect(harness.routeNativeElement!.textContent).toContain('Project not found');
  });

  it('validates a blank wizard and initializes and protects a dirty edit', async () => {
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/projects/new');
    const root = harness.routeNativeElement!;
    buttonNamed(root, 'Next').click();
    harness.detectChanges();
    expect(root.querySelector('nx-project-editor [role="alert"]')?.textContent).toContain('unique project code');
    await harness.navigateByUrl('/workspace/projects/project-1/edit');
    const name = root.querySelector<HTMLInputElement>('input[formControlName="name"]')!;
    expect(name.value).toBe(createEnterpriseDemo('2026-11-30').projects[0].name);
    name.value = 'Changed without saving';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    const editor = harness.fixture.debugElement.query(By.css('nx-project-editor'));
    const confirmation = spyOn(editor.injector.get(ConfirmationService), 'confirm').and.returnValues(of(false), of(true));
    const router = TestBed.inject(Router);
    expect(await router.navigateByUrl('/workspace/projects/project-1')).toBeFalse();
    expect(router.url).toBe('/workspace/projects/project-1/edit');
    expect(await router.navigateByUrl('/workspace/projects/project-1')).toBeTrue();
    expect(confirmation).toHaveBeenCalledTimes(2);
  });

  it('protects management routes and excludes financial sections for team members', async () => {
    records.set(demoProfiles[2].email, setup('Atlas Operations', true));
    signIn(2);
    const harness = await RouterTestingHarness.create('/workspace/projects/new');
    expect(TestBed.inject(Router).url).toBe('/workspace/projects');
    expect(harness.routeNativeElement!.querySelector('nx-project-portfolio a[href$="/new"]')).toBeNull();
    await harness.navigateByUrl('/workspace/projects/project-1');
    expect(harness.routeNativeElement!.querySelector('#project-financials')).toBeNull();
    await harness.navigateByUrl('/workspace/projects/project-1/edit');
    expect(TestBed.inject(Router).url).toBe('/workspace/projects');
  });

  it('updates overview counts after mutations, isolates identities and rejects a failed storage commit', async () => {
    for (const profile of demoProfiles) { records.set(profile.email, setup('Atlas Operations', true)); }
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/overview');
    const repository = harness.fixture.debugElement.query(By.css('nx-dashboard-preview')).injector.get(EnterpriseDataService);
    const source = repository.current!.projects[0];
    const id = repository.execute({ type: 'create', input: { ...source, code: 'NX-PHASE6' }, milestones: [] });
    harness.detectChanges();
    expect(harness.routeNativeElement!.textContent).toContain('33 across the portfolio');
    repository.execute({ type: 'archive', id });
    harness.detectChanges();
    expect(harness.routeNativeElement!.textContent).toContain('32 across the portfolio');
    signIn(1);
    expect(repository.current!.projects.some(item => item.id === id)).toBeFalse();
    signIn(0);
    const snapshot = repository.current;
    expect(snapshot!.projects.find(item => item.id === id)?.archived).toBeTrue();
    spyOn(Storage.prototype, 'setItem').and.throwError('quota');
    expect(() => repository.execute({ type: 'restore', id })).toThrowError(/storage/);
    expect(repository.current).toBe(snapshot);
  });

  it('preserves a safe return for anonymous entry and redirects incomplete setup', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/workspace/overview', Destination);
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/auth/login?returnTo=%2Fworkspace%2Foverview');
    signIn(1);
    await harness.navigateByUrl('/workspace');
    expect(router.url).toBe('/onboarding');
  });

  it('changes executive delivery periods, opens project summaries, and follows reporting visibility', async () => {
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    records.set(demoProfiles[2].email, setup('Atlas Operations', true));
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/overview');
    const root = harness.routeNativeElement!;
    const period = root.querySelector('[aria-label="Delivery period"]')!;
    const button = Array.from(period.querySelectorAll('button')).find(item => item.textContent?.trim() === '7 days')!;
    button.click();
    harness.detectChanges();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    const trend = root.querySelector('nx-enterprise-chart')!;
    expect(trend.querySelectorAll('tbody tr').length).toBe(7);
    expect(root.querySelector('#financials')).not.toBeNull();
    const summary = root.querySelector<HTMLElement>('nx-executive-projects article summary')!;
    summary.click();
    harness.detectChanges();
    expect(summary.closest('details')?.open).toBeTrue();
    expect(summary.closest('details')?.textContent).toContain('Next open milestone');
    signIn(2);
    harness.detectChanges();
    expect(root.querySelector('#financials')).toBeNull();
    expect(root.querySelector('a[href$="#financials"]')).toBeNull();
    expect(root.querySelector('#department-insights')).not.toBeNull();
  });

  it('navigates operational calendar months and retains task access when capacity visibility changes', async () => {
    TestBed.overrideProvider(ENTERPRISE_CLOCK, { useValue: () => new Date('2024-02-29T12:00:00Z') });
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    records.set(demoProfiles[2].email, setup('Atlas Operations', true));
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/overview');
    const root = harness.routeNativeElement!;
    const operations = root.querySelector('nx-operational-dashboard')!;
    const calendar = operations.querySelector('nx-operational-calendar')!;
    expect(calendar.querySelector('.month-tools h3')?.textContent).toContain('February 2024');
    const today = calendar.querySelector<HTMLButtonElement>('[aria-current="date"]')!;
    expect(today.textContent).toContain('29');
    expect(today.getAttribute('aria-label')).toContain('February 29, 2024');
    expect(today.getAttribute('aria-pressed')).toBe('true');
    calendar.querySelector<HTMLButtonElement>('[aria-label="Next month"]')!.click();
    harness.detectChanges();
    expect(calendar.querySelector('.month-tools h3')?.textContent).toContain('March 2024');
    expect(calendar.querySelector('caption')?.textContent).toContain('March 2024');
    const march = calendar.querySelector('[aria-pressed="true"].day')!;
    expect(march.getAttribute('aria-label')).toContain('March 1, 2024');
    calendar.querySelector<HTMLButtonElement>('[aria-label="Next month"]')!.click();
    harness.detectChanges();
    expect(calendar.querySelector('.month-tools h3')?.textContent).toContain('April 2024');
    calendar.querySelector<HTMLButtonElement>('[aria-label="Previous month"]')!.click();
    harness.detectChanges();
    expect(calendar.querySelector('.month-tools h3')?.textContent).toContain('March 2024');
    buttonNamed(calendar, 'Snapshot month').click();
    harness.detectChanges();
    const cell = calendar.querySelector<HTMLButtonElement>('.day:not(.adjacent):not([aria-current])')!;
    cell.focus();
    cell.click();
    harness.detectChanges();
    expect(document.activeElement).toBe(cell);
    expect(cell.getAttribute('aria-pressed')).toBe('true');
    const milestone = createEnterpriseDemo('2024-02-29').milestones.find(item => item.status !== 'completed')!;
    const date = calendar.querySelector<HTMLInputElement>('input[type="date"]')!;
    date.value = milestone.target;
    date.dispatchEvent(new Event('change'));
    harness.detectChanges();
    const category = calendar.querySelector<HTMLSelectElement>('select')!;
    category.value = 'Milestone';
    category.dispatchEvent(new Event('change'));
    harness.detectChanges();
    expect(calendar.querySelector('.events')?.textContent).toContain(milestone.title);
    expect(Array.from(calendar.querySelectorAll('.events .tag')).every(tag => tag.textContent?.trim() === 'Milestone')).toBeTrue();
    calendar.querySelector<HTMLButtonElement>('[aria-label="Next month"]')!.click();
    harness.detectChanges();
    expect(category.value).toBe('Milestone');
    expect(calendar.querySelector<HTMLInputElement>('input[type="date"]')?.value.endsWith('-01')).toBeTrue();
    expect(operations.querySelector('option[value="utilization"]')).not.toBeNull();
    signIn(2);
    harness.detectChanges();
    expect(operations.querySelector('option[value="utilization"]')).toBeNull();
    expect(operations.querySelector('#team-workload')).not.toBeNull();
    expect(root.querySelectorAll('nx-enterprise-chart').length).toBe(3);
  });

  it('synchronizes scope and keeps saved views separate across demo identities', async () => {
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    records.set(demoProfiles[2].email, setup('Atlas Operations', true));
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/overview');
    const root = harness.routeNativeElement!;
    const filters = root.querySelector('nx-dashboard-filter-panel')!;
    const select = (label: string): HTMLSelectElement => Array.from(filters.querySelectorAll('label'))
      .find(item => item.textContent?.trim().startsWith(label))!.querySelector('select')!;
    const change = (control: HTMLSelectElement, value: string): void => {
      control.value = value;
      control.dispatchEvent(new Event('change'));
      harness.detectChanges();
    };
    const calendar = root.querySelector('nx-operational-calendar')!;
    calendar.querySelector<HTMLButtonElement>('[aria-label="Next month"]')!.click();
    harness.detectChanges();
    const month = calendar.querySelector('.month-tools h3')?.textContent;
    change(select('Quick view'), '2');
    const projectTotal = root.querySelector('nx-dashboard-preview > div > p[role="status"]')!;
    expect(projectTotal.textContent).not.toContain('32 matching projects');
    expect(calendar.querySelector('.month-tools h3')?.textContent).toBe(month);
    expect(root.querySelectorAll('nx-enterprise-chart').length).toBe(3);
    const name = filters.querySelector<HTMLInputElement>('input[type="text"]')!;
    name.value = 'Risk review';
    name.dispatchEvent(new Event('input'));
    buttonNamed(filters, 'Save new view').click();
    harness.detectChanges();
    expect(select('Saved view').value).toBe('Risk review');
    filters.querySelector<HTMLButtonElement>('button[aria-label^="Remove Project health"]')!.click();
    harness.detectChanges();
    expect(projectTotal.textContent).toContain('32 matching projects');
    buttonNamed(filters, 'Apply view').click();
    harness.detectChanges();
    expect(projectTotal.textContent).not.toContain('32 matching projects');

    signIn(2);
    harness.detectChanges();
    expect(select('Saved view').options.length).toBe(1);
    expect(root.querySelector('#financials')).toBeNull();
    expect(root.querySelector('option[value="utilization"]')).toBeNull();
    expect(projectTotal.textContent).toContain('32 matching projects');
    signIn(0);
    harness.detectChanges();
    change(select('Saved view'), 'Risk review');
    buttonNamed(filters, 'Delete view').click();
    await settle(harness);
    buttonNamed(overlays(), 'Delete view').click();
    await settle(harness);
    expect(select('Saved view').options.length).toBe(1);
  });

  it('enters the overview, renders breadcrumbs and reserves upcoming destinations as text', async () => {
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    signIn(0);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/workspace');
    const root = harness.routeNativeElement!;
    expect(TestBed.inject(Router).url).toBe('/workspace/overview');
    expect(root.textContent).toContain('Atlas Operations');
    expect(root.textContent).toContain('Shared synthetic demo data');
    expect(root.textContent).toContain('32 across the portfolio');
    expect(Array.from(root.querySelectorAll('nx-enterprise-chart h3')).map(item => item.textContent?.trim()))
      .toEqual(['Delivery trend', 'Project health', 'Department workload']);
    expect(root.querySelectorAll('nx-enterprise-chart table').length).toBe(3);
    expect(root.querySelector('nav[aria-label="Breadcrumb"] [aria-current="page"]')?.textContent).toContain('Overview');
    expect(root.querySelector('nav[aria-label="Breadcrumb"] a')?.getAttribute('href')).toBe('/workspace');
    expect(Array.from(root.querySelectorAll('nav[aria-label="Workspace navigation"] a')).map(link => link.getAttribute('href')))
      .toEqual(['/workspace/overview', '/workspace/my-tasks', '/workspace/activity', '/workspace/projects', '/workspace/projects/new', '/workspace/tasks', '/workspace/kanban', '/workspace/timeline', '/workspace/calendar', '/workspace/team', '/workspace/departments',
        '/workspace/resources', '/workspace/resources/schedule', '/workspace/timesheets', '/workspace/timesheets/approvals', '/workspace/analytics', '/workspace/reports',
        '/workspace/documents', '/workspace/help', '/workspace/settings']);
    expect(root.textContent).toContain('Project Portfolio');
    expect(root.textContent).toContain('Activity Center');
    const category = root.querySelector<HTMLButtonElement>('#workspace-trigger-workspace')!;
    expect(category.classList.contains('current-category')).toBeTrue();
    root.querySelector<HTMLButtonElement>('#workspace-trigger-projects')!.click();
    harness.detectChanges();
    expect(category.classList.contains('current-category')).toBeTrue();
    expect(root.querySelector('#workspace-panel-workspace a')?.getAttribute('aria-current')).toBe('page');
    expect(TestBed.inject(Router).url).toBe('/workspace/overview');
  });

  it('switches visible context with the authenticated identity without leaking a previous setup', async () => {
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    records.set(demoProfiles[1].email, setup('Pulse Studio', true));
    signIn(0);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/workspace');
    expect(harness.routeNativeElement?.textContent).toContain('Atlas Operations');
    const settingsLink = 'nav[aria-label="Workspace navigation"] a[href="/workspace/settings"]';
    expect(harness.routeNativeElement!.querySelector(settingsLink)).not.toBeNull();

    signIn(1);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Pulse Studio');
    expect(harness.routeNativeElement?.textContent).not.toContain('Atlas Operations');
    expect(harness.routeNativeElement!.querySelector(settingsLink)).not.toBeNull();

    await harness.navigateByUrl('/workspace/settings');
    const settings = harness.fixture.debugElement.query(By.css('nx-workspace-settings'));
    const page: HTMLElement = settings.nativeElement;
    expect(TestBed.inject(Router).url).toBe('/workspace/settings');
    expect(page.textContent).toContain('Appearance and accessibility');
    expect(page.querySelector('form')).toBeNull();
    const buttons = Array.from(page.querySelectorAll('button')).map(button => button.textContent?.trim());
    expect(buttons).not.toContain('Export demo summary');
    expect(buttons).not.toContain('Reset demo dataset');
    expect(() => settings.injector.get(WorkspaceContextService).updateWorkspace({
      name: 'Restricted change', description: '', methodology: 'Agile', identity: 'Indigo'
    })).toThrowError(/Only administrators/);
    expect(() => settings.injector.get(EnterpriseDataService).resetDemo()).toThrowError(/Only administrators/);
  });

  it('opens workspace details, restores Escape focus, and uses the shared theme preference', async () => {
    records.set(demoProfiles[2].email, setup('Atlas Operations', true));
    signIn(2);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/workspace');
    const root = harness.routeNativeElement!;
    const toggle = root.querySelector<HTMLButtonElement>('.workspace-toggle')!;
    toggle.click();
    harness.detectChanges();
    const panel = root.querySelector<HTMLElement>('#workspace-context-panel')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(panel.textContent).toContain('One workspace');
    const link = panel.querySelector('a')!;
    link.focus();
    link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    harness.detectChanges();
    expect(panel.hidden).toBeTrue();
    expect(document.activeElement).toBe(toggle);

    toggle.click();
    harness.detectChanges();
    root.querySelector<HTMLButtonElement>('#workspace-trigger-people')!.click();
    harness.detectChanges();
    expect(panel.hidden).toBeTrue();
    expect(root.querySelector('#workspace-trigger-people')?.getAttribute('aria-expanded')).toBe('true');
    toggle.click();
    harness.detectChanges();
    expect(root.querySelector('#workspace-trigger-people')?.getAttribute('aria-expanded')).toBe('false');
    root.querySelector('main')!.click();
    harness.detectChanges();
    expect(panel.hidden).toBeTrue();

    const theme = root.querySelector<HTMLSelectElement>('app-theme-switcher select')!;
    theme.value = 'dark';
    theme.dispatchEvent(new Event('change'));
    expect(preference()).toBe('dark');
  });

  it('uses one keyboard palette with grouped search, native result focus and safe Escape restoration', async () => {
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    signIn(0);
    const harness = await RouterTestingHarness.create('/workspace/overview');
    const root = harness.routeNativeElement!;
    const switcher = root.querySelector<HTMLButtonElement>('.workspace-toggle')!;
    switcher.click();
    switcher.focus();
    const key = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true });
    switcher.dispatchEvent(key);
    await settle(harness);
    expect(key.defaultPrevented).toBeTrue();
    expect(switcher.getAttribute('aria-expanded')).toBe('false');
    const overlay = overlays();
    const search = overlay.querySelector<HTMLInputElement>('#workspace-search-input')!;
    expect(document.activeElement).toBe(search);
    expect(overlay.textContent).toContain('Quick actions');

    const update = (query: string): void => {
      search.value = query;
      search.dispatchEvent(new Event('input'));
      harness.detectChanges();
    };
    update('team directory');
    expect(overlay.textContent).toContain('Open Workspace Team Directory');
    expect(overlay.querySelector('.control-item button, button.control-item, .control-item a')).not.toBeNull();
    update('no result here');
    expect(overlay.querySelector('[role="status"]')?.textContent).toContain('No matching');
    buttonNamed(overlay, 'Clear search').click();
    harness.detectChanges();
    expect(search.value).toBe('');
    update('dArK');
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(document.activeElement?.textContent).toContain('Switch to Dark theme');
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(search);
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await settle(harness);
    expect(preference()).toBe('dark');
    expect(document.activeElement).toBe(switcher);

    const searchTrigger = root.querySelector<HTMLButtonElement>('[aria-keyshortcuts]')!;
    searchTrigger.click();
    await settle(harness);
    expect(overlay.textContent).toContain('Recent activity');
    expect(searchTrigger.getAttribute('aria-expanded')).toBe('true');
    pressEscape(overlay.querySelector('input')!);
    await settle(harness);
    expect(overlay.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(searchTrigger);
    expect(searchTrigger.getAttribute('aria-expanded')).toBe('false');

    searchTrigger.click();
    await settle(harness);
    const result = overlay.querySelector<HTMLButtonElement>('button.control-item')!;
    result.focus();
    expect(document.activeElement).toBe(result);
    result.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true }));
    await settle(harness);
    expect(overlay.querySelectorAll('[role="dialog"]').length).toBe(1);
    pressEscape(result);
    await settle(harness);
    expect(overlay.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(searchTrigger);
    expect(searchTrigger.getAttribute('aria-expanded')).toBe('false');

    searchTrigger.click();
    await settle(harness);
    overlay.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
    await settle(harness);
    expect(overlay.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(searchTrigger);
  });

  it('filters and reads local notifications and coordinates account, search, and route dismissal', async () => {
    records.set(demoProfiles[2].email, setup('Atlas Operations', true));
    signIn(2);
    const harness = await RouterTestingHarness.create('/workspace/overview');
    const root = harness.routeNativeElement!;
    expect(root.querySelector('#workspace-trigger-insights')).toBeNull();
    const bell = root.querySelector<HTMLButtonElement>('[aria-label^="Notifications,"]')!;
    expect(bell.getAttribute('aria-label')).toBe('Notifications, 2 unread');
    bell.click();
    await settle(harness);
    const overlay = overlays();
    const categories = overlay.querySelector<HTMLSelectElement>('select')!;
    categories.value = 'System';
    categories.dispatchEvent(new Event('change'));
    harness.detectChanges();
    expect(overlay.textContent).toContain('Welcome to NexusUI');
    expect(overlay.textContent).not.toContain('Workspace setup completed');
    categories.value = 'All categories';
    categories.dispatchEvent(new Event('change'));
    buttonNamed(overlay, 'Unread').click();
    harness.detectChanges();
    buttonNamed(overlay, 'Mark as read').click();
    await settle(harness);
    expect(bell.getAttribute('aria-label')).toBe('Notifications, 1 unread');
    buttonNamed(overlay, 'Mark all as read').click();
    await settle(harness);
    expect(bell.getAttribute('aria-label')).toBe('Notifications, 0 unread');
    expect(overlay.textContent).toContain('No notifications match these filters');
    overlay.querySelector('button')!.dispatchEvent(new KeyboardEvent('keydown',
      { key: 'k', metaKey: true, bubbles: true, cancelable: true }));
    await settle(harness);
    expect(overlay.querySelectorAll('[role="dialog"]').length).toBe(1);
    expect(overlay.querySelector('input')).not.toBeNull();
    const search = overlay.querySelector<HTMLInputElement>('input')!;
    search.value = 'view account';
    search.dispatchEvent(new Event('input'));
    harness.detectChanges();
    overlay.querySelector<HTMLButtonElement>('button.control-item')!.click();
    await settle(harness);
    expect(overlay.textContent).toContain('member@example.com');
    expect(overlay.textContent).toContain('Team Member');
    expect(overlay.textContent).toContain('Atlas Operations');
    buttonNamed(overlay, 'Review workspace configuration').click();
    await settle(harness);
    expect(TestBed.inject(Router).url).toBe('/onboarding/complete');
    expect(overlay.querySelector('[role="dialog"]')).toBeNull();

    const outside = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true });
    document.body.dispatchEvent(outside);
    expect(outside.defaultPrevented).toBeFalse();
  });

  it('links from completed onboarding to the workspace and signs out through its header', async () => {
    records.set(demoProfiles[0].email, setup('Atlas Operations', true));
    signIn(0);
    active = records.get(demoProfiles[0].email)!;
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/onboarding/complete', WorkspaceReadyComponent);
    const entry = Array.from(harness.routeNativeElement!.querySelectorAll('a')).find(link => link.textContent?.trim() === 'Enter workspace');
    expect(entry?.getAttribute('href')).toBe('/workspace/overview');
    await harness.navigateByUrl(entry!.getAttribute('href')!);

    const router = TestBed.inject(Router);
    const navigate = spyOn(router, 'navigateByUrl').and.resolveTo(true);
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('[aria-label="Open account menu"]')!.click();
    await settle(harness);
    const signOut = buttonNamed(overlays(), 'Sign out');
    signOut.click();
    await settle(harness);
    expect(logout).not.toHaveBeenCalled();
    buttonNamed(overlays(), 'Sign out').click();
    await settle(harness);
    expect(overlays().querySelector('[role="dialog"]')).toBeNull();
    expect(logout).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledOnceWith('/auth/login', { replaceUrl: true });
  });
});
