import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';

import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { AvatarComponent } from '../../../shared/ui/avatar/avatar.component';

@Component({
  selector: 'nx-solution-scenarios',
  standalone: true,
  imports: [CommonModule, RevealDirective, AvatarComponent],
  templateUrl: './solution-scenarios.component.html',
  styleUrls: ['./solution-scenarios.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SolutionScenariosComponent {
  readonly scenarios = [
    { title: 'Product release', challenge: 'A pilot date depends on the availability of engineering and quality reviewers.',
      steps: ['Name a release owner', 'Set the pilot checkpoint', 'Review task priorities', 'Confirm readiness'],
      capability: 'The public calendar and Kanban illustrate checkpoints and task stages.', benefit: 'Teams can see which decision comes next and who owns it.' },
    { title: 'Cross-department delivery', challenge: 'Design, engineering, and operations need the same handoff status.',
      steps: ['Record acceptance criteria', 'Review a sample build', 'Assign an operations owner'],
      capability: 'Portfolio and role previews show how teams can interpret the same work.', benefit: 'Each group can identify the responsibility it inherits.' },
    { title: 'Capacity coordination', challenge: 'Operations has overlapping commitments for two launches.',
      steps: ['Compare department workload', 'Identify a limited team', 'Agree the next available window'],
      capability: 'The signed-in dashboard compares synthetic allocations with capacity.', benefit: 'Reviewers can discuss timing with workload context.' },
    { title: 'Deadline risk', challenge: 'An incomplete readiness check threatens an upcoming milestone.',
      steps: ['Check project health', 'Review open work', 'Name the milestone decision owner'],
      capability: 'The overview pairs portfolio health with completion and workload trends.', benefit: 'Decision makers can surface the risk at the next review.' }
  ];
  readonly comparison = [
    { label: 'Task visibility', separate: 'Status lives in messages.', connected: 'Owners and stages are visible in the board concept.' },
    { label: 'Project information', separate: 'Each team tracks a separate plan.', connected: 'The portfolio preview groups health, progress, and milestones.' },
    { label: 'Team responsibilities', separate: 'The next owner is inferred.', connected: 'Handoff examples show who reviews or receives work.' },
    { label: 'Milestones', separate: 'Checkpoints are copied manually.', connected: 'The planning preview puts decisions on a shared timeline.' },
    { label: 'Reporting', separate: 'Updates are reconciled at review time.', connected: 'The synthetic dashboard reads health, delivery, and workload from one dataset.' }
  ];
  readonly relay = [
    { name: 'Noor Bell', role: 'Delivery', handoff: 'Confirms the release scope' },
    { name: 'Maya Chen', role: 'Design', handoff: 'Shares acceptance criteria' },
    { name: 'Ravi Silveira', role: 'Quality assurance', handoff: 'Checks the pilot build' },
    { name: 'Inez Brooks', role: 'Operations', handoff: 'Reviews rollout readiness' }
  ];
  selected = this.scenarios[0];
}
