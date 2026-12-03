import type { AvailabilityAdjustment, PeopleActivity, Timesheet } from './people.model';

export type Day = string; // ISO calendar day in UTC.
export interface DateRange { readonly start: Day; readonly end: Day; }
export type ProjectStatus = 'planned' | 'active' | 'on-hold' | 'completed';
export type ProjectHealth = 'on-track' | 'at-risk' | 'delayed';
export type Priority = 'low' | 'normal' | 'high' | 'urgent';
export type TaskStatus = 'planned' | 'active' | 'blocked' | 'completed';

export interface Project {
  readonly id: string; readonly name: string; readonly description: string; readonly code: string;
  readonly departmentId: string; readonly managerId: string; readonly memberIds: readonly string[];
  readonly status: ProjectStatus; readonly health: ProjectHealth; readonly priority: Priority;
  readonly progress: number; readonly start: Day; readonly target: Day; readonly completed?: Day;
  readonly budget: number; readonly actualCost: number; readonly tags: readonly string[];
  readonly createdAt: string; readonly updatedAt: string; readonly archived?: boolean;
}

export interface Task {
  readonly id: string; readonly projectId: string; readonly title: string; readonly description: string;
  readonly assigneeId: string; readonly status: TaskStatus; readonly priority: Priority;
  readonly start: Day; readonly due: Day; readonly completed?: Day; readonly estimatedHours: number;
  readonly actualHours: number; readonly progress: number; readonly tags: readonly string[];
  readonly dependencyIds: readonly string[];
  readonly archived?: boolean; readonly parentId?: string;
  readonly createdAt?: string; readonly updatedAt?: string;
  readonly checklist?: readonly { readonly id: string; readonly title: string; readonly done: boolean }[];
  readonly comments?: readonly { readonly id: string; readonly text: string; readonly actor: string; readonly timestamp: string; readonly authorId?: string; readonly editedAt?: string }[];
}

export interface BusinessMember {
  readonly id: string; readonly name: string; readonly email: string; readonly initials: string;
  readonly departmentId: string; readonly jobTitle: string; readonly availability: 'available' | 'limited';
  readonly weeklyCapacity: number; readonly active: boolean; readonly projectIds: readonly string[];
  readonly skills?: readonly string[]; readonly profile?: string;
}

export interface Department {
  readonly id: string; readonly name: string; readonly label: string; readonly description: string;
  readonly leadId: string; readonly parentId?: string; readonly archived?: boolean;
}

export interface Milestone {
  readonly id: string; readonly projectId: string; readonly title: string; readonly target: Day;
  readonly completed?: Day; readonly status: 'upcoming' | 'overdue' | 'completed';
  readonly progress: number; readonly memberId: string;
}

export interface CalendarEntry {
  readonly id: string; readonly title: string; readonly description: string;
  readonly start: Day; readonly end: Day; readonly startTime?: string; readonly endTime?: string;
  readonly projectId?: string; readonly category: 'Review' | 'Meeting' | 'Planning' | 'Reminder' | 'Other'; readonly creator: string;
}

export interface Activity {
  readonly id: string; readonly category: 'task-completed' | 'task-planned' | 'task-updated' | 'task-comment' | 'project' | 'lifecycle' | 'team' | 'milestone' | 'risk' | 'financial';
  readonly entity: { readonly type: 'task' | 'project'; readonly id: string }; readonly actorId: string;
  readonly description: string; readonly timestamp: string; readonly demoActor?: string;
}

export interface ProjectRisk {
  readonly id: string; readonly projectId: string; readonly title: string; readonly description: string;
  readonly severity: Priority; readonly status: 'open' | 'mitigated' | 'resolved'; readonly mitigation: string;
  readonly memberId?: string; readonly createdAt: string; readonly updatedAt: string;
}

export interface ResourceAllocation {
  readonly id: string; readonly projectId: string; readonly memberId: string; readonly dates: DateRange;
  readonly hours: number; readonly note?: string;
}

export interface EnterpriseData {
  readonly asOf: Day; readonly projects: readonly Project[]; readonly tasks: readonly Task[];
  readonly members: readonly BusinessMember[]; readonly departments: readonly Department[];
  readonly milestones: readonly Milestone[]; readonly activity: readonly Activity[];
  readonly allocations: readonly ResourceAllocation[];
  readonly risks?: readonly ProjectRisk[];
  readonly calendar?: readonly CalendarEntry[];
  readonly availabilityAdjustments?: readonly AvailabilityAdjustment[];
  readonly timesheets?: readonly Timesheet[];
  readonly peopleActivity?: readonly PeopleActivity[];
}

export function utcDay(date: Date): Day {
  return date.toISOString().slice(0, 10);
}

export function addDays(day: Day, offset: number): Day {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return utcDay(date);
}

export function daysBetween(start: Day, end: Day): number {
  return (Date.parse(end) - Date.parse(start)) / 86_400_000;
}
