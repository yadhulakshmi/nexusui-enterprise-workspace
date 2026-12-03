import { ProjectSummary } from '../../shared/components/project-card/project-card.component';
import { Person } from '../../shared/ui/avatar/avatar.component';
import { ProjectHealth, ProjectStatus, TaskPriority } from '../../shared/ui/badge/badge.component';

export const people: readonly Person[] = [
  { name: 'Mira Chen', image: 'assets/ui/team-mira.svg', presence: 'online' },
  { name: 'Sam Okafor', presence: 'away' },
  { name: 'Alex Rivera', presence: 'online' },
  { name: 'Jo Patel', presence: 'offline' },
  { name: 'Taylor Brooks' }
];

export const projects: readonly ProjectSummary[] = [
  {
    id: 'atlas', title: 'Atlas rollout', category: 'Platform',
    description: 'Coordinate the rollout across design, engineering, and customer success.',
    status: 'in-progress', health: 'on-track', progress: 72, dueDate: '2027-02-18',
    team: people, favorite: false, illustration: 'assets/ui/project-cover.svg'
  },
  {
    id: 'pulse', title: 'Pulse reporting', category: 'Analytics',
    description: 'Validate the inventory of reports and follow up on the remaining data gaps.',
    status: 'on-hold', health: 'at-risk', progress: 38, dueDate: '2027-03-04',
    team: people.slice(1, 4), favorite: true
  }
];

export const statuses: readonly ProjectStatus[] = ['planned', 'in-progress', 'completed', 'on-hold', 'archived', 'overdue'];
export const health: readonly ProjectHealth[] = ['on-track', 'at-risk', 'critical'];
export const priorities: readonly TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
