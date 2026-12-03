import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { SemanticTone } from '../ui-values';

export type ProjectStatus = 'planned' | 'in-progress' | 'completed' | 'on-hold' | 'archived' | 'overdue';
export type ProjectHealth = 'on-track' | 'at-risk' | 'critical';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type Indicator = ProjectStatus | ProjectHealth | TaskPriority;

export const indicators: Record<Indicator, { label: string; tone: SemanticTone }> = {
  planned: { label: 'Planned', tone: 'neutral' },
  'in-progress': { label: 'In progress', tone: 'info' },
  completed: { label: 'Completed', tone: 'success' },
  'on-hold': { label: 'On hold', tone: 'warning' },
  archived: { label: 'Archived', tone: 'neutral' },
  overdue: { label: 'Overdue', tone: 'danger' },
  'on-track': { label: 'On track', tone: 'success' },
  'at-risk': { label: 'At risk', tone: 'warning' },
  critical: { label: 'Critical', tone: 'danger' },
  low: { label: 'Low', tone: 'neutral' },
  medium: { label: 'Medium', tone: 'info' },
  high: { label: 'High', tone: 'warning' },
  urgent: { label: 'Urgent', tone: 'danger' }
};

@Component({
  selector: 'nx-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './badge.component.html',
  styleUrls: ['./badge.component.scss']
})
export class BadgeComponent {
  @Input({ required: true }) value!: Indicator;
  get indicator() { return indicators[this.value]; }
}

