import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { sparklinePoints } from './executive-model';

@Component({
  selector: 'nx-executive-sparkline', standalone: true, imports: [CommonModule], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<figure *ngIf="values.length"><svg viewBox="0 0 120 30" width="120" height="30" aria-hidden="true">
    <polyline [attr.points]="points" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  </svg><figcaption>Weekly task completions <span class="sr-only">from oldest to newest: {{ values.join(', ') }}</span></figcaption></figure>`,
  styles: ['figure{margin:.35rem 0 0;color:var(--secondary-action-fg)}svg{display:block;max-inline-size:100%}figcaption{font-size:var(--text-caption)}']
})
export class ExecutiveSparklineComponent {
  private series: readonly number[] = [];
  points = '';

  @Input({ required: true }) set values(values: readonly number[]) {
    this.series = values;
    this.points = sparklinePoints(values);
  }

  get values(): readonly number[] { return this.series; }
}
