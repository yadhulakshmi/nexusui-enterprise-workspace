import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { EnterpriseChartComponent } from '../../shared/charts/enterprise-chart.component';
import { CardComponent } from '../../shared/ui/card/card.component';
import { ExecutiveOverview, percentage } from './executive-model';

@Component({
  selector: 'nx-executive-departments', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, EnterpriseChartComponent, CardComponent],
  templateUrl: './executive-departments.component.html', styleUrls: ['./executive-departments.component.scss']
})
export class ExecutiveDepartmentsComponent {
  @Input({ required: true }) model!: ExecutiveOverview;
  @Input() showFinancials = false;
  readonly percentage = percentage;
}
