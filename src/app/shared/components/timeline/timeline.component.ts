import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ButtonComponent } from '../../ui/button/button.component';
import { SemanticTone } from '../../ui/ui-values';

export type TimelineState = 'completed' | 'current' | 'upcoming' | 'error';

export interface TimelineEvent {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly datetime: string;
  readonly dateLabel: string;
  readonly state: TimelineState;
  readonly icon?: string;
  readonly actionLabel?: string;
}

@Component({
  selector: 'nx-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './timeline.component.html',
  styleUrls: ['./timeline.component.scss'],
  imports: [CommonModule, ButtonComponent]
})
export class TimelineComponent {
  @Input({ required: true }) label!: string;
  @Input({ required: true }) events: readonly TimelineEvent[] = [];
  @Input() orientation: 'vertical' | 'horizontal' = 'vertical';
  @Output() readonly actionSelected = new EventEmitter<TimelineEvent>();

  readonly states: Record<TimelineState, { label: string; icon: string; tone: SemanticTone }> = {
    completed: { label: 'Completed', icon: '✓', tone: 'success' },
    current: { label: 'Current', icon: '●', tone: 'info' },
    upcoming: { label: 'Upcoming', icon: '○', tone: 'neutral' },
    error: { label: 'Needs attention', icon: '!', tone: 'danger' }
  };

  readonly trackEvent = (_: number, event: TimelineEvent): string => event.id;
}

