import { methods, templates } from '../../core/models/workspace-setup.model';

export interface SetupOption {
  readonly label: string;
  readonly icon: string;
  readonly description: string;
  readonly stages?: string;
  readonly categories?: string;
}

const methodDetails = [
  ['↻', 'Work in short cycles and make room for changing requirements. Useful for product engineering.'],
  ['▥', 'Visualize flow and limit work in progress. Useful for service and operations teams.'],
  ['◇', 'Plan work as sequenced milestones. Useful when deliverables and dependencies are known.'],
  ['⤧', 'Combine milestone planning with iterative delivery. Useful across multiple departments.']
] as const;

export const methodOptions: readonly SetupOption[] = methods.map((label, i) => ({
  label, icon: methodDetails[i][0], description: methodDetails[i][1]
}));

const templateDetails = [
  ['⌘', 'Turn a backlog into a release.', 'Backlog · In development · Review · Released', 'Features, bugs, testing'],
  ['◈', 'Coordinate a cross-functional launch.', 'Scope · Prepare · Launch · Measure', 'Readiness, communications, launch metrics'],
  ['✳', 'Plan creative work and channel delivery.', 'Brief · Produce · Approve · Publish', 'Creative, copy, distribution'],
  ['▤', 'Standardize repeatable operational work.', 'Intake · Assign · Deliver · Audit', 'Requests, approvals, follow-ups'],
  ['⌁', 'Collect evidence and track experiments.', 'Question · Experiment · Analyze · Document', 'Research, experiments, findings'],
  ['◎', 'Align deliverables with client expectations.', 'Kickoff · Build · Review · Handover', 'Deliverables, feedback, approvals'],
  ['□', 'Define your own workflow when projects are available.', 'To do · In progress · Done', 'Custom categories']
] as const;

export const templateOptions: readonly SetupOption[] = templates.map((label, i) => ({
  label, icon: templateDetails[i][0], description: templateDetails[i][1],
  stages: templateDetails[i][2], categories: templateDetails[i][3]
}));
