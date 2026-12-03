import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardComponent } from '../../ui/card/card.component';

export type TrendDirection = 'up' | 'down' | 'flat';

@Component({
  selector: 'nx-kpi-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './kpi-card.component.html',
  styleUrls: ['./kpi-card.component.scss'],
  imports: [CommonModule, CardComponent]
})
export class KpiCardComponent {
  @Input({ required: true }) label!: string;
  @Input() value?: number | null;
  @Input() prefix = '';
  @Input() suffix = '';
  @Input() trend?: TrendDirection;
  @Input() change?: number | null;
  @Input() description = '';
  @Input() sparkline: readonly number[] = [];

  readonly trendLabels: Record<TrendDirection, string> = { up: 'Up', down: 'Down', flat: 'Steady' };

  get metric(): number | null {
    return typeof this.value === 'number' && Number.isFinite(this.value) ? this.value : null;
  }

  get changeAmount(): number | null {
    return typeof this.change === 'number' && Number.isFinite(this.change) ? Math.abs(this.change) : null;
  }

  get points(): string {
    const values = this.sparkline.slice(-40).filter(Number.isFinite);
    if (values.length < 2) {
      return '';
    }

    const scale = Math.max(1, ...values.map(Math.abs));
    const scaled = values.map(value => value / scale);
    const low = Math.min(...scaled);
    const range = Math.max(...scaled) - low;
    return scaled.map((value, index) => {
      const x = 2 + index * 92 / (scaled.length - 1);
      const y = range ? 34 - (value - low) * 30 / range : 19;
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
  }
}

