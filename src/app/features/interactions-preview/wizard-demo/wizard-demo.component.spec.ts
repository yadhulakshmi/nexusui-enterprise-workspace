import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatStepperHarness } from '@angular/material/stepper/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { WizardDemoComponent } from './wizard-demo.component';

describe('Project setup wizard', () => {
  it('enforces required details and date, supports the optional team step, and returns to earlier steps', async () => {
    TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    const fixture = TestBed.createComponent(WizardDemoComponent);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const workflow = await loader.getHarness(MatStepperHarness);
    const [project, team, schedule, review] = await workflow.getSteps();

    const button = (label: string): HTMLButtonElement => {
      const panel = root.querySelector<HTMLElement>('nx-stepper .content:not([inert])')!;
      return Array.from(panel.querySelectorAll('button')).find(item => item.textContent?.trim() === label)!;
    };
    const setValue = (selector: string, value: string): void => {
      const input = root.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };

    expect(await project.isSelected()).toBeTrue();
    expect(button('Next step').disabled).toBeTrue();
    await review.select();
    expect(await project.isSelected()).toBeTrue();

    setValue('#wizard-name', 'Atlas review');
    button('Next step').click();
    fixture.detectChanges();
    expect(await team.isSelected()).toBeTrue();
    expect(await team.isOptional()).toBeTrue();

    button('Next step').click();
    fixture.detectChanges();
    expect(await schedule.isSelected()).toBeTrue();
    expect(button('Next step').disabled).toBeTrue();

    setValue('#wizard-date', '2027-02-18');
    button('Next step').click();
    fixture.detectChanges();
    expect(await review.isSelected()).toBeTrue();
    expect(root.textContent).toContain('Atlas review');

    button('Back').click();
    fixture.detectChanges();
    expect(await schedule.isSelected()).toBeTrue();
  });
});
