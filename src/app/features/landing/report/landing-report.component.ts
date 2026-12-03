import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-landing-report',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-report.component.html',
  styleUrls: ['./landing-report.component.scss'],
  imports: [CommonModule]
})
export class LandingReportComponent {
  @Input() kind: 'trend' | 'volume' = 'trend';
  readonly bars = [
    { x: 50, label: 'Plan', value: 18 }, { x: 126, label: 'Build', value: 32 },
    { x: 202, label: 'Review', value: 24 }, { x: 278, label: 'Ship', value: 38 }
  ];
}
