import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type SkeletonVariant = 'text' | 'avatar' | 'card' | 'kpi' | 'table';

@Component({
  selector: 'nx-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './skeleton.component.html',
  styleUrls: ['./skeleton.component.scss'],
  imports: [CommonModule]
})
export class SkeletonComponent {
  @Input() variant: SkeletonVariant = 'text';
  @Input() count = 3;
  @Input() width?: string;
  @Input() height?: string;

  get items(): number[] {
    const count = Number.isFinite(this.count) ? Math.max(1, Math.min(20, Math.floor(this.count))) : 3;
    return Array.from({ length: count }, (_, index) => index);
  }
}

