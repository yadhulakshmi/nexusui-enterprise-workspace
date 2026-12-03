import { TestBed } from '@angular/core/testing';

import { ProjectCardComponent, ProjectSummary } from './project-card.component';

describe('ProjectCardComponent', () => {
  it('emits the selected project and sends favorite changes independently', () => {
    const project: ProjectSummary = {
      id: 'atlas', title: 'Atlas rollout', category: 'Platform', description: '',
      status: 'in-progress', health: 'on-track', dueDate: '2027-02-18',
      progress: 72, favorite: false, team: []
    };
    const fixture = TestBed.createComponent(ProjectCardComponent);
    const selected = jasmine.createSpy('selected');
    const favorite = jasmine.createSpy('favorite');
    fixture.componentInstance.selected.subscribe(selected);
    fixture.componentInstance.favoriteChange.subscribe(favorite);
    fixture.componentRef.setInput('project', project);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;

    root.querySelector<HTMLButtonElement>('[aria-pressed]')!.click();
    expect(favorite).toHaveBeenCalledOnceWith({ id: 'atlas', favorite: true });
    expect(selected).not.toHaveBeenCalled();

    root.querySelector<HTMLButtonElement>('h3 button')!.click();
    expect(selected).toHaveBeenCalledOnceWith(project);
    expect(favorite).toHaveBeenCalledTimes(1);
  });
});
