import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatTabGroupHarness } from '@angular/material/tabs/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { TabsComponent } from './tabs.component';

@Component({
  standalone: true,
  imports: [TabsComponent],
  template: `
    <nx-tabs label="Demo views" [selectedIndex]="selected" (selectionChange)="selected = $event" [tabs]="[
      { id: 'a', label: 'Overview', template: overview },
      { id: 'b', label: 'Disabled', disabled: true, template: overview },
      { id: 'c', label: 'Tasks', badge: 3, template: tasks }
    ]"></nx-tabs>
    <ng-template #overview>Overview panel</ng-template><ng-template #tasks>Tasks panel</ng-template>
  `
})
class TabsHost { selected = 0; }

describe('TabsComponent', () => {
  it('moves focus with arrows and Home or End, activates with Enter, and skips disabled tabs', async () => {
    TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    const fixture = TestBed.createComponent(TabsHost);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const group = await loader.getHarness(MatTabGroupHarness);
    const [overview, disabled, tasks] = await group.getTabs();
    const first = await overview.host();
    const last = await tasks.host();

    expect(await disabled.isDisabled()).toBeTrue();
    await first.focus();
    await first.sendKeys(TestKey.RIGHT_ARROW);
    expect(await last.isFocused()).toBeTrue();
    expect(await overview.isSelected()).toBeTrue();

    await last.sendKeys(TestKey.HOME);
    expect(await first.isFocused()).toBeTrue();
    await first.sendKeys(TestKey.END);
    expect(await last.isFocused()).toBeTrue();
    await last.sendKeys(TestKey.ENTER);
    expect(await tasks.isSelected()).toBeTrue();
    expect(await tasks.getTextContent()).toContain('Tasks panel');
    expect(fixture.componentInstance.selected).toBe(2);

    await last.sendKeys(TestKey.LEFT_ARROW);
    expect(await first.isFocused()).toBeTrue();
    expect(await tasks.isSelected()).toBeTrue();

    await first.sendKeys(' ');
    expect(await overview.isSelected()).toBeTrue();
    expect(await overview.getTextContent()).toContain('Overview panel');
    expect(fixture.componentInstance.selected).toBe(0);
  });
});
