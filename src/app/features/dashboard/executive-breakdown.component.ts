import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CardComponent } from '../../shared/ui/card/card.component';

@Component({
  selector: 'nx-executive-breakdown', standalone: true, imports: [CommonModule, CardComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<nx-card padding="compact"><h3 class="type-card">{{ title }}</h3>
    <ul><li *ngFor="let row of rows">
      <div>{{ row.label }} <strong>{{ row.value }} · {{ row.percent }}%</strong></div>
      <span class="track" aria-hidden="true"><span [style.inline-size.%]="row.percent"></span></span>
    </li></ul>
    <p *ngIf="empty">No records in this breakdown.</p>
  </nx-card>`,
  styles: ['h3{margin:0}ul{list-style:none;margin:0;padding:0}li{margin-block:.5rem}li div{display:flex;justify-content:space-between;flex-wrap:wrap;gap:.25rem}.track,.track span{display:block;block-size:.35rem;border-radius:1rem}.track{background:var(--surface-hover)}.track span{background:var(--primary)}']
})
export class ExecutiveBreakdownComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) rows: readonly { label: string; value: number; percent: number }[] = [];
  get empty(): boolean { return !this.rows.some(row => row.value); }
}
