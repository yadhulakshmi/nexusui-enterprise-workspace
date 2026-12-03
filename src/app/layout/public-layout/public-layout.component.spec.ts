import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideLocationMocks } from '@angular/common/testing';
import { ApplicationRef, NgZone, signal } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { MatTabGroup } from '@angular/material/tabs';
import { By } from '@angular/platform-browser';
import { MatTabGroupHarness } from '@angular/material/tabs/testing';
import { NavigationEnd, provideRouter, Router, Scroll } from '@angular/router';
import { filter, firstValueFrom, of } from 'rxjs';

import { AppComponent } from '../../app.component';
import { AppModule } from '../../app.module';
import { DEVELOPMENT_PREVIEWS } from '../../core/guards/development-previews';
import { ThemePreference, ThemeService } from '../../core/services/theme.service';
import { DemoAuthService } from '../../core/services/demo-auth.service';
import { MotionPreference } from '../../shared/ui/motion-preference';
import { publicNavigation, publicPages } from '../../core/models/public-navigation.model';
import { resourceBySlug, resources } from '../../features/public-pages/resources/resource.data';
import { PublicLayoutComponent } from './public-layout.component';

describe('Public landing', () => {
  let fixture: ComponentFixture<AppComponent>;
  let root: HTMLElement;
  let router: Router;
  const preference = signal<ThemePreference>('system');

  async function configure(showPreviews: boolean, bootstrap = false): Promise<void> {
    preference.set('system');
    await TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [
        ...(bootstrap ? provideLocationMocks() : []),
        { provide: DEVELOPMENT_PREVIEWS, useValue: showPreviews },
        { provide: ThemeService, useValue: { preference, setPreference: (value: ThemePreference) => preference.set(value) } },
        { provide: MotionPreference, useValue: { reduced: true, changes: of(true) } }
      ]
    }).compileComponents();
  }

  async function open(showPreviews = true): Promise<void> {
    await configure(showPreviews);
    fixture = TestBed.createComponent(AppComponent);
    router = TestBed.inject(Router);
    fixture.detectChanges();
    expect(await fixture.ngZone!.run(() => router.navigateByUrl('/'))).toBeTrue();
    fixture.detectChanges();
    await fixture.whenStable();
    root = fixture.nativeElement;
  }

  async function follow(link: HTMLAnchorElement, url: string,
    view: Pick<ComponentFixture<AppComponent>, 'ngZone' | 'detectChanges' | 'whenStable'> = fixture): Promise<void> {
    const navigation = firstValueFrom(router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)));
    view.ngZone!.run(() => link.click());
    expect((await navigation).urlAfterRedirects).toBe(url);
    view.detectChanges();
    await view.whenStable();
    view.detectChanges();
  }

  it('renders the public root when development previews are disabled and guards all preview routes', async () => {
    await open(false);
    expect(root.querySelector('main h1')?.textContent).toContain('Enterprise Workspace');
    expect(root.querySelector('a[href="/dev/foundations"]')).toBeNull();
    for (const path of ['/dev/foundations', '/dev/components', '/dev/interactions']) {
      await expectAsync(fixture.ngZone!.run(() => router.navigateByUrl(path))).toBeRejectedWithError(/Cannot match any routes/);
    }
    expect(router.url).toBe('/');
  });

  it('links the public site to the development foundations preview when enabled', async () => {
    await open();
    await follow(root.querySelector<HTMLAnchorElement>('a[href="/dev/foundations"]')!, '/dev/foundations');
    expect(root.querySelector('nav[aria-label="Development previews"]')).not.toBeNull();
    expect(root.querySelector('main h1')?.textContent).toContain('Connect. Collaborate.');
  });

  it('opens the mobile menu, closes on Escape and navigation, and shares the theme switcher', async () => {
    await open();
    const toggle = root.querySelector<HTMLButtonElement>('[aria-controls="public-menu"]')!;
    const menu = root.querySelector<HTMLElement>('#public-menu')!;
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(menu.classList.contains('open')).toBeTrue();

    const theme = menu.querySelector('select')!;
    theme.value = 'dark';
    theme.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(preference()).toBe('dark');

    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    fixture.detectChanges();
    const features = menu.querySelector<HTMLAnchorElement>('a[href="/features"]')!;
    await follow(features, '/features');
    expect(features.getAttribute('aria-current')).toBe('page');
    expect(root.querySelector('main h1')?.textContent).toContain('Follow work from planning');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('opens the Platform page independently of its disclosure and follows nested links', async () => {
    await configure(true, true);
    router = TestBed.inject(Router);
    const app = TestBed.inject(ApplicationRef);
    const ngZone = TestBed.inject(NgZone);
    const initialNavigation = firstValueFrom(router.events.pipe(filter(event => event instanceof NavigationEnd)));
    root = document.createElement('div');
    document.body.appendChild(root);
    // Real bootstrap starts RouterScroller. Fixture creation alone does not run the bootstrap listener.
    const component = ngZone.run(() => app.bootstrap(AppComponent, root));
    try {
      const view = {
        ngZone,
        detectChanges: () => component.changeDetectorRef.detectChanges(),
        whenStable: () => firstValueFrom(app.isStable.pipe(filter(Boolean)))
      };
      await initialNavigation;
      await view.whenStable();
      view.detectChanges();
      const toggle = root.querySelector<HTMLButtonElement>('.menu-toggle')!;
      toggle.click();
      view.detectChanges();
      const category = root.querySelector('#public-category-platform')!;
      const disclosure = category.querySelector<HTMLButtonElement>('.disclosure')!;
      disclosure.click();
      view.detectChanges();
      expect(router.url).toBe('/');
      expect(disclosure.getAttribute('aria-expanded')).toBe('true');
      const platform = category.querySelector<HTMLAnchorElement>('.entry a')!;
      await follow(platform, '/platform', view);
      expect(platform.getAttribute('aria-current')).toBe('page');
      expect(root.querySelector('main h1')?.textContent).toContain('A connected workspace');
      expect(document.activeElement).toBe(root.querySelector('main'));
      expect(disclosure.getAttribute('aria-expanded')).toBe('false');

      toggle.click();
      disclosure.click();
      view.detectChanges();
      const fragmentScroll = firstValueFrom(router.events.pipe(filter(event =>
        event instanceof Scroll && event.anchor === 'connected-workspace')));
      await follow(category.querySelector<HTMLAnchorElement>('a[href="/platform#connected-workspace"]')!,
        '/platform#connected-workspace', view);
      await fragmentScroll;
      const section = root.querySelector('#connected-workspace');
      expect(section?.textContent).toContain('Connected workspace');
      expect(document.activeElement).toBe(section);
      expect(disclosure.getAttribute('aria-expanded')).toBe('false');
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
    } finally {
      component.destroy();
      root.remove();
    }
  });

  it('renders all public destinations and resolves each registered nested link to real content', async () => {
    await open();
    const headings = new Set<string>();
    for (const page of Object.values(publicPages)) {
      expect(await fixture.ngZone!.run(() => router.navigateByUrl(page.route))).toBeTrue();
      fixture.detectChanges();
      const heading = root.querySelector('main h1')?.textContent?.trim();
      expect(heading).toBeTruthy();
      headings.add(heading!);
      expect(document.title).toBe(page.label + ' | NexusUI');
      expect(root.querySelector('app-public-footer')).not.toBeNull();
      for (const link of publicNavigation.flatMap(category => category.groups?.flatMap(group => group.links) ?? [])) {
        if (link.route === page.route && link.fragment) { expect(root.querySelector('#' + link.fragment)).not.toBeNull(); }
      }
    }
    expect(headings.size).toBe(8);
    const demoForm = root.querySelector<HTMLFormElement>('main form')!;
    expect(demoForm.hasAttribute('action')).toBeFalse();
    expect(root.querySelector('main')?.textContent).toContain('It sends no message');
  });

  it('routes homepage calls to action and grouped footer links through the shared layout', async () => {
    await open();
    expect(root.querySelector('app-enterprise-network')).not.toBeNull();
    await follow(root.querySelector<HTMLAnchorElement>('app-landing-platform a[href="/features"]')!, '/features');
    expect(root.querySelector('app-enterprise-network')).toBeNull();
    await follow(root.querySelector<HTMLAnchorElement>('app-public-footer a[href="/about"]')!, '/about');
    expect(root.querySelector('main h1')?.textContent).toContain('About NexusUI');
    await follow(root.querySelector<HTMLAnchorElement>('app-public-footer a[href="/solutions#operations"]')!,
      '/solutions#operations');
    expect(root.querySelector('#operations')?.textContent).toContain('Operations teams');
  });

  it('explores platform ecosystem nodes, architecture layers, and reduced-motion product tabs', async () => {
    await open();
    await follow(root.querySelector<HTMLAnchorElement>('header a[href="/platform"]')!, '/platform');
    const platform = root.querySelector('app-platform-page')!;
    const node = Array.from(platform.querySelectorAll<HTMLButtonElement>('nx-workspace-ecosystem button'))
      .find(button => button.textContent?.trim() === 'Documents')!;
    node.click();
    fixture.detectChanges();
    expect(node.getAttribute('aria-pressed')).toBe('true');
    expect(platform.querySelector('nx-workspace-ecosystem [aria-live]')?.textContent).toContain('Planned');
    const dataLayer = Array.from(platform.querySelectorAll<HTMLButtonElement>('.layers button'))
      .find(button => button.textContent?.trim() === 'Shared data and services')!;
    dataLayer.click();
    fixture.detectChanges();
    expect(dataLayer.getAttribute('aria-pressed')).toBe('true');
    expect(platform.querySelector('nx-platform-delivery [aria-live]')?.textContent).toContain('JSON Server is planned');

    const group = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatTabGroupHarness);
    const [analytics] = await group.getTabs({ label: 'Analytics' });
    await analytics.select();
    expect(await analytics.isSelected()).toBeTrue();
    expect(await analytics.getTextContent()).toContain('Understand delivery signals');
    expect(fixture.debugElement.query(By.directive(MatTabGroup)).injector.get(MatTabGroup).animationDuration).toBe('0ms');
  });

  it('filters features, moves an isolated task, and supports the showcase and FAQ controls', async () => {
    await open();
    await follow(root.querySelector<HTMLAnchorElement>('header a[href="/features"]')!, '/features');
    const features = root.querySelector('app-features-page')!;
    const click = (scope: Element, text: string): HTMLButtonElement => {
      const button = Array.from(scope.querySelectorAll<HTMLButtonElement>('button'))
        .find(item => item.textContent?.includes(text))!;
      button.click();
      fixture.detectChanges();
      return button;
    };
    const explorer = features.querySelector('[aria-labelledby="feature-explorer"]')!;
    expect(click(explorer, 'Analytics').getAttribute('aria-pressed')).toBe('true');
    expect(explorer.querySelector('.cards')?.textContent).toContain('Portfolio overview');
    expect(explorer.querySelector('.cards')?.textContent).not.toContain('Sample Kanban');

    const board = features.querySelector('nx-sample-kanban')!;
    expect(click(board, 'Urgent tasks only').getAttribute('aria-pressed')).toBe('true');
    expect(board.textContent).not.toContain('Draft the support handoff');
    expect(click(board, 'Check accessibility fixes').getAttribute('aria-pressed')).toBe('true');
    const move = board.querySelector('select')!;
    expect(move.value).toBe('In progress');
    move.value = 'Completed';
    move.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(board.querySelector('[role="status"]')?.textContent).toContain('moved to Completed');
    expect(Array.from(board.querySelectorAll('.board section')).find(item => item.querySelector('h3')?.textContent === 'Completed')
      ?.textContent).toContain('Check accessibility fixes');

    const carousel = features.querySelector('nx-carousel')!;
    click(carousel, 'Next');
    expect(carousel.querySelector('[aria-roledescription="slide"]')?.textContent).toContain('Team handoff');
    expect(carousel.querySelector('[aria-current="true"]')?.getAttribute('aria-label')).toContain('Slide 2');
    const faq = click(features, 'Do task moves change the workspace data?');
    expect(faq.getAttribute('aria-expanded')).toBe('true');
    expect(features.querySelector('#' + faq.getAttribute('aria-controls'))?.textContent).toContain('reset when you leave');

    await follow(root.querySelector<HTMLAnchorElement>('header a[href="/platform"]')!, '/platform');
    expect(root.querySelector('nx-sample-kanban')).toBeNull();
    await follow(root.querySelector<HTMLAnchorElement>('header a[href="/features"]')!, '/features');
    const resetBoard = root.querySelector('nx-sample-kanban')!;
    expect(resetBoard.querySelector('select')).toBeNull();
    expect(Array.from(resetBoard.querySelectorAll('.board section')).find(item => item.querySelector('h3')?.textContent === 'In progress')
      ?.textContent).toContain('Check accessibility fixes');
  });

  it('explores team roles and business scenarios through the Solutions route and its mega menu', async () => {
    await open();
    const link = root.querySelector<HTMLAnchorElement>('header a[href="/solutions"]')!;
    await follow(link, '/solutions');
    const page = root.querySelector('app-solutions-page')!;
    expect(page.querySelector('h1')?.textContent).toContain('Coordinate delivery across teams');
    const role = Array.from(page.querySelectorAll<HTMLButtonElement>('.choices button'))
      .find(button => button.textContent?.trim() === 'Design and quality assurance')!;
    role.click();
    fixture.detectChanges();
    expect(role.getAttribute('aria-pressed')).toBe('true');
    expect(page.querySelector('.preview[aria-live]')?.textContent).toContain('Validate keyboard and text behavior');
    expect(page.querySelector('#operations')?.textContent).toContain('Operations teams');

    root.querySelector<HTMLButtonElement>('.menu-toggle')!.click();
    root.querySelector<HTMLButtonElement>('#public-category-solutions .disclosure')!.click();
    fixture.detectChanges();
    await follow(root.querySelector<HTMLAnchorElement>('#public-panel-solutions a[href="/solutions#business-scenarios"]')!,
      '/solutions#business-scenarios');
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(root.querySelector('#public-panel-solutions')?.hasAttribute('hidden')).toBeTrue();

    const scenarios = page.querySelector('nx-solution-scenarios')!;
    const option = Array.from(scenarios.querySelectorAll<HTMLButtonElement>('button'))
      .find(button => button.textContent?.trim() === 'Deadline risk')!;
    option.click();
    fixture.detectChanges();
    expect(option.getAttribute('aria-pressed')).toBe('true');
    expect(scenarios.querySelector('[aria-live]')?.textContent).toContain('readiness check threatens');
    expect(scenarios.querySelector('.comparison')?.textContent).toContain('Connected workspace example');
  });

  it('validates and completes the guided delivery with reduced motion and resets local choices', async () => {
    await open();
    const observer = spyOn(window, 'IntersectionObserver');
    await follow(root.querySelector<HTMLAnchorElement>('header a[href="/how-it-works"]')!, '/how-it-works');
    const page = root.querySelector('app-how-it-works-page')!;
    expect(page.querySelector('h1')?.textContent).toContain('From workspace setup to delivery review');
    expect(observer).not.toHaveBeenCalled();
    const stage = Array.from(page.querySelectorAll<HTMLButtonElement>('.stages button'))
      .find(button => button.textContent?.includes('Review performance'))!;
    stage.click();
    fixture.detectChanges();
    expect(stage.getAttribute('aria-pressed')).toBe('true');
    expect(page.querySelector('.detail[aria-live]')?.textContent).toContain('six-week delivery trend');

    const guide = page.querySelector('nx-guided-delivery')!;
    const submit = (): void => {
      guide.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      fixture.detectChanges();
    };
    submit();
    expect(guide.querySelector('[role="alert"]')?.textContent).toContain('Choose an option');
    expect(guide.querySelector('select')?.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(guide.querySelector('select'));
    const choose = (value: string): void => {
      const select = guide.querySelector<HTMLSelectElement>('select')!;
      select.value = value;
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    const button = (name: string): HTMLButtonElement => Array.from(guide.querySelectorAll('button'))
      .find(item => item.textContent?.trim() === name)!;
    choose('Hybrid');
    submit();
    button('Previous').click();
    fixture.detectChanges();
    expect(guide.querySelector('select')?.value).toBe('Hybrid');
    submit();
    for (const option of ['Customer portal pilot', 'Urgent', 'Noor Bell', 'Completed', 'Ready for delivery']) {
      choose(option);
      submit();
    }
    expect(guide.querySelector('h3')?.textContent).toContain('Your delivery summary');
    expect(guide.querySelector('dl')?.textContent).toContain('Ready for delivery');
    button('Reset demonstration').click();
    fixture.detectChanges();
    expect(guide.querySelector('select')?.value).toBe('');

    const faq = Array.from(page.querySelectorAll<HTMLButtonElement>('nx-accordion-panel button'))
      .find(item => item.textContent?.includes('Does the walkthrough save'))!;
    faq.click();
    fixture.detectChanges();
    expect(faq.getAttribute('aria-expanded')).toBe('true');
    choose('Hybrid');
    submit();
    await follow(root.querySelector<HTMLAnchorElement>('header a[href="/solutions"]')!, '/solutions');
    expect(root.querySelector('nx-guided-delivery')).toBeNull();
    await follow(root.querySelector<HTMLAnchorElement>('header a[href="/how-it-works"]')!, '/how-it-works');
    expect(root.querySelector<HTMLSelectElement>('#delivery-choice')?.value).toBe('');
  });

  it('combines FAQ search with categories and supports expansion and reset', async () => {
    await open();
    await follow(root.querySelector<HTMLAnchorElement>('header a[href="/faq"]')!, '/faq');
    const page = root.querySelector('app-faq-page')!;
    const search = page.querySelector<HTMLInputElement>('#faq-search')!;
    search.value = 'RESET TOKEN';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('1 question');
    const recovery = Array.from(page.querySelectorAll<HTMLButtonElement>('nx-accordion-panel button'))
      .find(item => item.textContent?.includes('Does password recovery'))!;
    recovery.click();
    fixture.detectChanges();
    expect(recovery.getAttribute('aria-expanded')).toBe('true');
    const category = page.querySelector<HTMLSelectElement>('#faq-category')!;
    category.value = 'Projects';
    category.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('0 questions');
    expect(page.textContent).toContain('No questions match');
    Array.from(page.querySelectorAll('button')).find(item => item.textContent?.trim() === 'Reset filters')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('30 questions');
  });

  it('keeps resource slugs, anchors, and related identifiers valid', () => {
    expect(resources.length).toBe(8);
    expect(new Set(resources.map(item => item.slug)).size).toBe(resources.length);
    expect(new Set(resources.map(item => item.id)).size).toBe(resources.length);
    for (const item of resources) {
      expect(resourceBySlug(item.slug)).toBe(item);
      expect(item.sections.length).toBeGreaterThan(1);
      expect(new Set(item.sections.map(section => section.id)).size).toBe(item.sections.length);
      expect(item.related.every(id => id !== item.id && resources.some(resource => resource.id === id))).toBeTrue();
    }
  });

  it('filters resources and follows article, fragment, related and missing routes', async () => {
    await open();
    await follow(root.querySelector<HTMLAnchorElement>('header a[href="/resources"]')!, '/resources');
    const library = root.querySelector('app-resources-page')!;
    const active = root.querySelector('header a[href="/resources"]')!;
    expect(active.getAttribute('aria-current')).toBe('page');
    const input = library.querySelector<HTMLInputElement>('#resource-search')!;
    input.value = 'keyboard';
    input.dispatchEvent(new Event('input'));
    const type = library.querySelector<HTMLSelectElement>('select')!;
    type.value = 'Reference';
    type.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(library.querySelector('.cards')?.textContent).toContain('Keyboard Shortcuts Guide');
    expect(library.querySelector('.cards')?.textContent).not.toContain('Getting Started');
    await follow(library.querySelector<HTMLAnchorElement>('.cards a[href="/resources/keyboard-shortcuts"]')!,
      '/resources/keyboard-shortcuts');
    expect(active.classList.contains('active')).toBeTrue();
    expect(active.getAttribute('aria-current')).toBe('location');
    expect(document.title).toBe('Keyboard Shortcuts Guide | NexusUI');
    await follow(root.querySelector<HTMLAnchorElement>('main a[href="/resources/keyboard-shortcuts#palette"]')!,
      '/resources/keyboard-shortcuts#palette');
    expect(root.querySelector('#palette')?.textContent).toContain('workspace palette');
    expect(active.getAttribute('aria-current')).toBe('location');
    expect(root.querySelector('main [aria-label="Breadcrumb"] [aria-current="page"]')?.textContent).toContain('Keyboard Shortcuts Guide');
    await follow(root.querySelector<HTMLAnchorElement>('main a[href="/resources/themes-and-accessibility"]')!,
      '/resources/themes-and-accessibility');
    expect(root.querySelector('main h1')?.textContent).toContain('Themes and Accessibility');
    expect(document.activeElement).toBe(root.querySelector('main'));
    expect(active.getAttribute('aria-current')).toBe('location');
    expect(await fixture.ngZone!.run(() => router.navigateByUrl('/resources/missing-resource'))).toBeTrue();
    fixture.detectChanges();
    expect(root.querySelector('main h1')?.textContent).toContain('Resource not found');
    expect(document.title).toBe('Resource not found | NexusUI');
    expect(active.getAttribute('aria-current')).toBe('location');
  });

  it('validates and clears contact data using browser-only simulation', async () => {
    await open();
    await follow(root.querySelector<HTMLAnchorElement>('footer a[href="/contact"]')!, '/contact');
    const form = root.querySelector<HTMLFormElement>('main form')!;
    const fetch = spyOn(window, 'fetch');
    const send = spyOn(XMLHttpRequest.prototype, 'send');
    const storage = spyOn(Storage.prototype, 'setItem');
    const set = (id: string, value: string): void => {
      const input = form.querySelector<HTMLInputElement>('#enquiry-' + id)!;
      input.value = value;
      input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
    };
    const submit = (): void => {
      const event = new Event('submit', { bubbles: true, cancelable: true });
      form.dispatchEvent(event);
      fixture.detectChanges();
      expect(event.defaultPrevented).toBeTrue();
    };
    set('name', '   ');
    submit();
    expect(form.querySelector('[role="alert"]')).not.toBeNull();
    expect(form.querySelector('#enquiry-name')?.getAttribute('aria-invalid')).toBe('true');
    set('name', 'Avery Example');
    set('email', 'avery@example.com');
    set('category', 'Technical feedback');
    set('subject', 'Keyboard walkthrough');
    set('message', 'The example keyboard steps were easy to follow.');
    submit();
    expect(form.querySelector('[role="status"]')?.textContent).toContain('No message was sent');
    expect(form.querySelector<HTMLInputElement>('input')?.value).toBe('');
    set('name', 'Temporary example');
    Array.from(form.querySelectorAll('button')).find(item => item.textContent?.trim() === 'Reset form')!.click();
    fixture.detectChanges();
    expect(form.querySelector<HTMLInputElement>('input')?.value).toBe('');
    expect(fetch).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
    expect(storage).not.toHaveBeenCalled();
  });

  it('shows the About development journey and expandable technology with reduced motion', async () => {
    await open();
    const observer = spyOn(window, 'IntersectionObserver');
    await follow(root.querySelector<HTMLAnchorElement>('footer a[href="/about"]')!, '/about');
    const page = root.querySelector('app-about-page')!;
    expect(page.querySelector('.timeline')?.textContent).toContain('Planned business modules');
    const technology = Array.from(page.querySelectorAll<HTMLButtonElement>('nx-accordion-panel button'))
      .find(item => item.textContent?.includes('Historical stack'))!;
    technology.click();
    fixture.detectChanges();
    expect(technology.getAttribute('aria-expanded')).toBe('true');
    expect(observer).not.toHaveBeenCalled();
  });

  it('switches the hero slide and filters urgent tasks in the product demo', async () => {
    await open();
    const hero = root.querySelector('app-landing-hero')!;
    const next = Array.from(hero.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Next')!;
    next.click();
    fixture.detectChanges();
    expect(hero.querySelector('h2')?.textContent).toContain('Make ownership clear.');
    expect(hero.querySelector('img')?.getAttribute('src')).toContain('people.svg');

    const loader = TestbedHarnessEnvironment.loader(fixture);
    const group = await loader.getHarness(MatTabGroupHarness);
    const [projects, tasks] = await group.getTabs();
    expect(await projects.isSelected()).toBeTrue();
    await tasks.select();
    expect(await tasks.getTextContent()).toContain('Check pilot access');
    const urgent = Array.from(root.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Urgent only')!;
    urgent.click();
    fixture.detectChanges();
    expect(await tasks.getTextContent()).not.toContain('Check pilot access');
    expect(await tasks.getTextContent()).toContain('Validate the rollout checklist');
  });

  it('restores focus on Escape only when the mobile trigger is visible and the menu is open', async () => {
    await open();
    const toggle = root.querySelector<HTMLButtonElement>('[aria-controls="public-menu"]')!;
    toggle.style.display = 'inline-flex';
    toggle.click();
    fixture.detectChanges();
    const link = root.querySelector<HTMLAnchorElement>('#public-menu nav a')!;
    link.focus();
    expect(document.activeElement).toBe(link);
    const escape = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
    link.dispatchEvent(escape());
    fixture.detectChanges();
    expect(document.activeElement).toBe(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    const focus = spyOn(toggle, 'focus').and.callThrough();
    toggle.dispatchEvent(escape());
    expect(focus).not.toHaveBeenCalled();
    toggle.click();
    fixture.detectChanges();
    toggle.style.display = 'none';
    link.dispatchEvent(escape());
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(focus).not.toHaveBeenCalled();
  });

  it('opens an FAQ, follows account routes, and keeps the demo CTA working', async () => {
    await open();
    const faq = Array.from(root.querySelectorAll<HTMLButtonElement>('nx-accordion-panel button'))
      .find(button => button.textContent?.includes('Can I switch themes?'))!;
    faq.click();
    fixture.detectChanges();
    expect(faq.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector('#' + faq.getAttribute('aria-controls'))?.textContent).toContain('Choose Light, Dark, or System');

    const demo = root.querySelector<HTMLAnchorElement>('app-landing-resources .cta a[href="/#demo"]')!;
    await follow(demo, '/#demo');
    expect(root.querySelector('#demo')?.textContent).toContain('sample workspace');

    TestBed.inject(DemoAuthService).logout();
    const signIn = root.querySelector<HTMLAnchorElement>('header a[href="/auth/login"]')!;
    await follow(signIn, '/auth/login');
    expect(root.querySelector('main h1')?.textContent).toContain('Sign in to the demo');
    await follow(root.querySelector<HTMLAnchorElement>('header a[aria-label="NexusUI home"]')!, '/');
    const start = root.querySelector<HTMLAnchorElement>('header a[href="/auth/register"]')!;
    await follow(start, '/auth/register');
    expect(root.querySelector('main h1')?.textContent).toContain('Create a demo profile');
  });
});

describe('Public layout disclosures', () => {
  it('delays desktop hover, holds the panel on entry, and cleans up pending hover on destroy', fakeAsync(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const stop = jasmine.createSpy('removeEventListener');
    spyOn(window, 'matchMedia').and.callFake(query => ({
      matches: query.includes('72rem'), addEventListener: jasmine.createSpy('addEventListener'), removeEventListener: stop
    } as unknown as MediaQueryList));
    const fixture = TestBed.createComponent(PublicLayoutComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const platform = root.querySelector('#public-category-platform')!;
    const resources = root.querySelector('#public-category-resources')!;
    const pointer = (target: Element, type: string): void => {
      target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse' }));
    };
    pointer(platform, 'pointerenter');
    tick(119);
    expect(component.categoryOpen).toBeNull();
    tick(1);
    fixture.detectChanges();
    expect(component.categoryOpen).toBe('platform');

    pointer(root.querySelector('nav')!, 'pointerleave');
    pointer(platform.querySelector('.dropdown')!, 'pointerenter');
    tick(180);
    expect(component.categoryOpen).toBe('platform');

    pointer(resources, 'pointerenter');
    tick(120);
    expect(component.categoryOpen).toBe('resources');
    root.querySelector('main')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(component.categoryOpen).toBeNull();

    pointer(platform, 'pointerenter');
    fixture.destroy();
    tick(180);
    expect(component.categoryOpen).toBeNull();
    expect(stop).toHaveBeenCalledWith('change', jasmine.any(Function));
  }));

  it('closes a nested mobile disclosure on Escape before closing the mobile menu', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PublicLayoutComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const toggle = root.querySelector<HTMLButtonElement>('.menu-toggle')!;
    toggle.style.display = 'inline-flex';
    toggle.click();
    fixture.detectChanges();
    const trigger = root.querySelector<HTMLButtonElement>('#public-category-platform .disclosure')!;
    trigger.click();
    fixture.detectChanges();
    const link = root.querySelector<HTMLAnchorElement>('#public-panel-platform a')!;
    link.focus();
    link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(trigger);
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });

  it('closes an open menu safely when no trigger is present', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    TestBed.overrideComponent(PublicLayoutComponent, { set: { template: '<header #header></header>' } });
    const fixture = TestBed.createComponent(PublicLayoutComponent);
    fixture.detectChanges();
    fixture.componentInstance.menuOpen = true;
    expect(() => fixture.componentInstance.closeMenu(true)).not.toThrow();
    expect(fixture.componentInstance.menuOpen).toBeFalse();
    fixture.destroy();
  });
});
