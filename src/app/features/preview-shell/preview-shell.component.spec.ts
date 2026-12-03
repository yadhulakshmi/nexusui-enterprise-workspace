import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { filter, firstValueFrom, of } from 'rxjs';

import { AppComponent } from '../../app.component';
import { AppModule } from '../../app.module';
import { ThemeService } from '../../core/services/theme.service';
import { MotionPreference } from '../../shared/ui/motion-preference';

describe('Development preview navigation', () => {
  it('links all previews through one shell and marks only the exact route active', async () => {
    await TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [
        { provide: ThemeService, useValue: { preference: signal('system'), setPreference: jasmine.createSpy() } },
        { provide: MotionPreference, useValue: { reduced: true, changes: of(true) } }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    expect(await fixture.ngZone!.run(() => router.navigateByUrl('/dev/foundations'))).toBeTrue();
    fixture.detectChanges();
    await fixture.whenStable();

    const root: HTMLElement = fixture.nativeElement;
    const nav = root.querySelector('nav[aria-label="Development previews"]')!;
    const links = Array.from(nav.querySelectorAll('a'));
    expect(links.map(link => link.textContent?.trim())).toEqual(['Foundations', 'Components', 'Interactions', 'Return to website']);
    expect(nav.querySelector('[aria-current="page"]')).toBe(links[0]);

    async function navigate(link: HTMLAnchorElement, url: string): Promise<void> {
      const navigation = firstValueFrom(router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)));
      fixture.ngZone!.run(() => link.click());
      expect((await navigation).urlAfterRedirects).toBe(url);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(root.querySelector('nav[aria-label="Development previews"]')).toBe(nav);
      expect(root.querySelectorAll('app-theme-switcher').length).toBe(1);
      expect(nav.querySelectorAll('[aria-current="page"]').length).toBe(1);
      expect(nav.querySelector('[aria-current="page"]')).toBe(link);
    }

    await navigate(links[1], '/dev/components');
    expect(root.querySelector('main h1')?.textContent).toContain('UI components');
    await navigate(links[2], '/dev/interactions');
    expect(root.querySelector('main h1')?.textContent).toContain('Interactive components');
    expect(root.querySelectorAll('nx-carousel').length).toBe(4);
    expect(root.querySelector('nx-stepper')).not.toBeNull();
    await navigate(links[0], '/dev/foundations');
    expect(root.querySelector('main h1')?.textContent).toContain('Connect. Collaborate.');
    const returned = firstValueFrom(router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)));
    fixture.ngZone!.run(() => links[3].click());
    expect((await returned).urlAfterRedirects).toBe('/');
    fixture.detectChanges();
    expect(root.querySelector('app-public-layout')).not.toBeNull();
  });
});
