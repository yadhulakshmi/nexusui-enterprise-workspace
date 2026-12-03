import { TestBed } from '@angular/core/testing';

import { AvatarComponent } from './avatar.component';

describe('AvatarComponent', () => {
  it('keeps the accessible name and presence when an image falls back to initials', () => {
    const fixture = TestBed.createComponent(AvatarComponent);
    const fixtureImage = 'data:image/svg+xml,%3Csvg%20xmlns=%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width=%221%22%20height=%221%22%2F%3E';
    fixture.componentRef.setInput('person', { name: 'Mira Chen', image: fixtureImage, presence: 'away' });
    fixture.detectChanges();

    const avatar: HTMLElement = fixture.nativeElement.querySelector('[role="img"]');
    avatar.querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(avatar.querySelector('img')).toBeNull();
    expect(avatar.textContent).toContain('MC');
    expect(avatar.getAttribute('aria-label')).toBe('Mira Chen, away');
  });
});
