import { ProjectSummary } from '../../shared/components/project-card/project-card.component';
import { TimelineEvent } from '../../shared/components/timeline/timeline.component';
import { Person } from '../../shared/ui/avatar/avatar.component';

export const team: readonly Person[] = [
  { name: 'Mira Chen', image: 'assets/ui/team-mira.svg', presence: 'online' },
  { name: 'Sam Okafor', presence: 'away' },
  { name: 'Alex Rivera', presence: 'online' },
  { name: 'Jo Patel', presence: 'offline' }
];

export const projects: readonly ProjectSummary[] = [
  { id: 'atlas', title: 'Atlas rollout', description: 'Prepare the pilot and secure review before release.', category: 'Delivery', status: 'in-progress', health: 'on-track', progress: 72, dueDate: '2027-02-18', team, favorite: false },
  { id: 'pulse', title: 'Pulse reporting', description: 'Confirm reporting owners and close readiness gaps.', category: 'Analytics', status: 'planned', health: 'at-risk', progress: 38, dueDate: '2027-02-25', team: team.slice(1), favorite: false }
];

export const milestones: readonly TimelineEvent[] = [
  { id: 'scope', title: 'Align the scope', description: 'Confirm owners and review criteria.', datetime: '2027-02-04', dateLabel: 'Feb 4', state: 'completed' },
  { id: 'pilot', title: 'Review the pilot', description: 'Check feedback before approving rollout.', datetime: '2027-02-11', dateLabel: 'Feb 11', state: 'current' },
  { id: 'release', title: 'Release to teams', datetime: '2027-02-18', dateLabel: 'Feb 18', state: 'upcoming' }
];
