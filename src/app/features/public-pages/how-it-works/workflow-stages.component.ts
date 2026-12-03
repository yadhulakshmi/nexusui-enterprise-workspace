import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { publicSections } from '../../../core/models/public-navigation.model';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { BadgeComponent } from '../../../shared/ui/badge/badge.component';
import { ProgressComponent } from '../../../shared/ui/progress/progress.component';

@Component({
  selector: 'nx-workflow-stages',
  standalone: true,
  imports: [CommonModule, RouterModule, RevealDirective, ProgressComponent, BadgeComponent],
  templateUrl: './workflow-stages.component.html',
  styleUrls: ['./workflow-stages.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkflowStagesComponent {
  readonly links = publicSections;
  readonly stages = [
    { id: 'configure-workspace', title: 'Configure workspace', status: 'Implemented',
      detail: 'Choose an identity, team preferences, methodology, a sample project template, and a theme. Onboarding saves the configuration in this browser.',
      evidence: ['Workspace identity', 'Team preferences', 'Methodology and template', 'Theme personalization'] },
    { id: 'organize-teams', title: 'Organize teams', status: 'Illustrative',
      detail: 'Organize a sample release around delivery, engineering, quality assurance, and operations. Name a person for every handoff.',
      evidence: ['Noor Bell · delivery coordination', 'Maya Chen · design review', 'Ravi Silveira · quality checkpoint'] },
    { id: 'plan-projects', title: 'Plan projects', status: 'Illustrative',
      detail: 'Agree a project objective, rank the priorities, then schedule build and pilot checkpoints. Project editing is planned.',
      evidence: ['Objective · launch the portal pilot', 'High priority · resolve access issues', 'Checkpoint · review before rollout'] },
    { id: 'assign-tasks', title: 'Assign tasks', status: 'Illustrative',
      detail: 'Give the readiness task an owner, deadline and priority. Public Kanban moves illustrate how it reaches review.',
      evidence: ['Owner · Ravi Silveira', 'Priority · High', 'Deadline · before pilot review'] },
    { id: 'monitor-progress', title: 'Monitor progress', status: 'Implemented',
      detail: 'The protected Overview shows project health, task completion, and overdue counts using a shared synthetic portfolio.',
      evidence: ['Portfolio health', 'Open and overdue tasks', 'Upcoming checkpoints'] },
    { id: 'review-performance', title: 'Review performance', status: 'Implemented',
      detail: 'Compare the six-week delivery trend with department workload before deciding what needs attention.',
      evidence: ['Delivery trend', 'Department workload', 'Accessible chart tables'] },
    { id: 'complete-delivery', title: 'Complete delivery', status: 'Illustrative',
      detail: 'Record the milestone decision, collect lessons, and share a final report. Editing live milestones is planned.',
      evidence: ['Confirm readiness', 'Review outstanding work', 'Summarize outcomes'] }
  ];
  selected = 0;
}
