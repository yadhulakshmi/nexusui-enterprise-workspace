import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';

import { BadgeComponent, TaskPriority } from '../../../shared/ui/badge/badge.component';

const stages = ['To do', 'In progress', 'In review', 'Completed'] as const;
type Stage = typeof stages[number];
interface SampleTask { readonly id: string; readonly title: string; readonly owner: string; readonly detail: string; readonly priority: TaskPriority; readonly stage: Stage; }

@Component({
  selector: 'nx-sample-kanban',
  standalone: true,
  imports: [CommonModule, BadgeComponent],
  templateUrl: './sample-kanban.component.html',
  styleUrls: ['./sample-kanban.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SampleKanbanComponent {
  readonly stages = stages;
  tasks: readonly SampleTask[] = [
    { id: 'handoff', title: 'Draft the support handoff', owner: 'Noor Bell', detail: 'Summarize the expected customer questions and name a support owner.', priority: 'high', stage: 'To do' },
    { id: 'check', title: 'Check accessibility fixes', owner: 'Maya Chen', detail: 'Review keyboard handling and focus indicators before the release rehearsal.', priority: 'urgent', stage: 'In progress' },
    { id: 'pilot', title: 'Review pilot notes', owner: 'Ravi Silveira', detail: 'Confirm which findings must be resolved before launch.', priority: 'urgent', stage: 'In review' },
    { id: 'scope', title: 'Agree on release scope', owner: 'Inez Brooks', detail: 'Record the scope agreed for the first rollout.', priority: 'medium', stage: 'Completed' }
  ];
  selectedId: string | null = null;
  urgentOnly = false;
  message = '';

  get selected(): SampleTask | undefined {
    return this.tasks.find(task => task.id === this.selectedId);
  }

  visible(stage: Stage): readonly SampleTask[] {
    return this.tasks.filter(task => task.stage === stage && (!this.urgentOnly || task.priority === 'urgent'));
  }

  toggleUrgent(): void {
    this.urgentOnly = !this.urgentOnly;
    if (this.urgentOnly && this.selected?.priority !== 'urgent') { this.selectedId = null; }
    this.message = this.urgentOnly ? 'Showing urgent sample tasks.' : 'Showing all sample tasks.';
  }

  move(task: SampleTask, value: string): void {
    const stage = this.stages.find(item => item === value);
    if (!stage || stage === task.stage) { return; }
    this.tasks = this.tasks.map(item => item.id === task.id ? { ...item, stage } : item);
    this.message = task.title + ' moved to ' + stage + '.';
  }
}
