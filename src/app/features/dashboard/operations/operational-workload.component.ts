import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';

import { RouterModule } from '@angular/router';
import { AvatarComponent } from '../../../shared/ui/avatar/avatar.component';
import { OperationalOverview } from './operational-model';

@Component({
  selector: 'nx-operational-workload', standalone: true, imports: [CommonModule, RouterModule, AvatarComponent],
  templateUrl: './operational-workload.component.html', styleUrls: ['./operational-workload.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OperationalWorkloadComponent implements OnChanges {
  @Input({ required: true }) model!: OperationalOverview;
  @Input() showCapacity = false;
  department = '';
  category = '';
  sort = 'open';
  query = '';
  limit = 6;
  people: OperationalOverview['team'] = [];

  ngOnChanges(): void {
    if (!this.model.departments.some(item => item.id === this.department)) { this.department = ''; }
    if (!this.showCapacity) {
      if (this.category === 'capacity') { this.category = ''; }
      if (this.sort === 'utilization') { this.sort = 'open'; }
    }
    this.refresh();
  }

  refresh(): void {
    const needle = this.query.trim().toLowerCase();
    this.limit = 6;
    this.people = this.model.team.filter(item => (!this.department || item.departmentId === this.department) &&
      (!needle || item.name.toLowerCase().includes(needle)) &&
      (!this.category || (this.category === 'overdue' && item.overdue > 0) ||
        (this.category === 'upcoming' && item.upcoming > 0) ||
        (this.showCapacity && this.category === 'capacity' && item.over)));
    const value = (item: OperationalOverview['team'][number]): number =>
      this.sort === 'overdue' ? item.overdue : this.sort === 'utilization' ? item.utilization ?? -1 : this.sort === 'open' ? item.open : 0;
    this.people.sort((a, b) => value(b) - value(a) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  }

  bar(value: number | null): number { return Math.min(100, value ?? 0); }

  readonly track = (_: number, item: { id: string }): string => item.id;
}
