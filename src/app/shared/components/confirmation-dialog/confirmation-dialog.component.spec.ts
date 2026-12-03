import { OverlayContainer } from '@angular/cdk/overlay';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialogModule } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { ConfirmationService } from './confirmation.service';

@Component({
  standalone: true,
  template: '<button type="button" (click)="ask()">Open confirmation</button>'
})
class ConfirmationHost {
  result?: boolean;

  constructor(private readonly confirmation: ConfirmationService) {}

  ask(): void {
    this.result = undefined;
    this.confirmation.confirm({
      title: 'Discard sample?',
      description: 'This is a preview.',
      variant: 'destructive',
      confirmLabel: 'Discard'
    }).subscribe(result => this.result = result);
  }
}

describe('Confirmation dialog', () => {
  it('focuses cancel, inherits theme changes, returns results, and restores focus', async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmationHost, MatDialogModule, NoopAnimationsModule],
      providers: [ConfirmationService]
    }).compileComponents();
    const fixture = TestBed.createComponent(ConfirmationHost);
    fixture.detectChanges();
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    const overlay = TestBed.inject(OverlayContainer).getContainerElement();
    const loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const dataset = document.documentElement.dataset;
    const previous = dataset['theme'];

    try {
      dataset['theme'] = 'dark';
      trigger.focus();
      trigger.click();
      const dialog = await loader.getHarness(MatDialogHarness);
      const panel = overlay.querySelector<HTMLElement>('[role="dialog"]')!;
      const cancel = panel.querySelector<HTMLButtonElement>('button[data-cancel]')!;
      expect(await dialog.getTitleText()).toBe('Discard sample?');
      expect(document.activeElement).toBe(cancel);
      expect(panel.getAttribute('aria-describedby')).toBe(panel.querySelector('mat-dialog-content')!.id);
      expect(getComputedStyle(panel).getPropertyValue('--surface').trim()).toBe('#1E293B');
      dataset['theme'] = 'light';
      expect(getComputedStyle(panel).getPropertyValue('--surface').trim()).toBe('#FFFFFF');

      await dialog.close();
      expect(fixture.componentInstance.result).toBeFalse();
      expect(document.activeElement).toBe(trigger);

      trigger.click();
      await loader.getHarness(MatDialogHarness);
      overlay.querySelector<HTMLButtonElement>('mat-dialog-actions button:last-child')!.click();
      await fixture.whenStable();
      expect(fixture.componentInstance.result).toBeTrue();

      trigger.click();
      await loader.getHarness(MatDialogHarness);
      overlay.querySelector<HTMLButtonElement>('button[data-cancel]')!.click();
      await fixture.whenStable();
      expect(fixture.componentInstance.result).toBeFalse();
    } finally {
      if (previous === undefined) {
        delete dataset['theme'];
      } else {
        dataset['theme'] = previous;
      }
    }
  });
});
