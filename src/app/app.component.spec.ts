import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { AppComponent } from './app.component';
import { AppModule } from './app.module';
import { ThemePreference, ThemeService } from './core/services/theme.service';

describe('AppComponent', () => {
  it('creates the root and renders the design preview through the router', async () => {
    await TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [{
        provide: ThemeService,
        useValue: { preference: signal<ThemePreference>('system'), setPreference: jasmine.createSpy() }
      }]
    }).compileComponents();

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    expect(await fixture.ngZone!.run(() => router.navigateByUrl('/dev/foundations'))).toBeTrue();
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;

    expect(fixture.componentInstance).toBeTruthy();
    expect(root.querySelector('main h1')?.textContent).toMatch(/Connect\. Collaborate\.\s*Deliver\./);
    expect(root.querySelector('app-theme-switcher select')).not.toBeNull();
  });
});
