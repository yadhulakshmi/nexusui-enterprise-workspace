import { TestBed } from '@angular/core/testing';

import { AvatarGroupComponent } from './avatar-group.component';

describe('AvatarGroupComponent', () => {
  it('counts overflow while retaining the names of hidden participants', () => {
    const fixture = TestBed.createComponent(AvatarGroupComponent);
    fixture.componentRef.setInput('people', [{ name: 'Mira Chen' }, { name: 'Sam Okafor' }, { name: 'Jo Patel' }]);
    fixture.componentRef.setInput('maxVisible', 1);
    fixture.detectChanges();
    const group: HTMLElement = fixture.nativeElement.querySelector('[role="img"]');
    expect(group.querySelectorAll('nx-avatar').length).toBe(1);
    expect(group.textContent).toContain('+2');
    expect(group.getAttribute('aria-label')).toContain('Sam Okafor');
    expect(group.getAttribute('aria-label')).toContain('Jo Patel');
  });
});
