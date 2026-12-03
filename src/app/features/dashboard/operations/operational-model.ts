import { addDays, Day, daysBetween, EnterpriseData, Priority } from '../../../core/models/enterprise-data.model';
import { allocationHoursInWindow, DashboardMetrics, healthLabels } from '../dashboard-metrics';

export const deadlineKinds = ['Task', 'Project', 'Milestone'] as const;
export type DeadlineKind = typeof deadlineKinds[number];
const priorityOrder: Readonly<Record<Priority, number>> = { urgent: 0, high: 1, normal: 2, low: 3 };

export interface Deadline {
  readonly id: string; readonly kind: DeadlineKind; readonly title: string; readonly project: string;
  readonly date: Day; readonly priority: Priority; readonly status: string; readonly remaining: number;
}
export interface Attention {
  readonly id: string; readonly kind: DeadlineKind | 'Capacity'; readonly title: string; readonly project: string;
  readonly date: Day; readonly priority?: Priority; readonly reasons: readonly string[];
  readonly band: number;
}

export function compareDeadlines(a: Deadline, b: Deadline): number {
  return a.date.localeCompare(b.date) || priorityOrder[a.priority] - priorityOrder[b.priority] || a.id.localeCompare(b.id);
}

export function upcomingDeadlines(items: readonly Deadline[], asOf: Day, days: number): readonly Deadline[] {
  const end = addDays(asOf, days - 1);
  return items.filter(item => item.date >= asOf && item.date <= end);
}

export function moveMonth(month: Day, offset: number): Day {
  const value = new Date(month.slice(0, 7) + '-01T00:00:00Z');
  value.setUTCMonth(value.getUTCMonth() + offset);
  return value.toISOString().slice(0, 10);
}

export function calendarDays(month: Day): readonly Day[] {
  const first = moveMonth(month, 0);
  const before = new Date(first + 'T00:00:00Z').getUTCDay();
  const length = daysBetween(first, moveMonth(first, 1));
  return Array.from({ length: Math.ceil((before + length) / 7) * 7 }, (_, index) => addDays(first, index - before));
}

export function operationalOverview(data: EnterpriseData, workload: DashboardMetrics['workload'], memberId?: string, scopedTeam = false,
  references: Pick<EnterpriseData, 'tasks' | 'departments'> = data) {
  const { asOf } = data;
  const end = addDays(asOf, 6);
  const dueSoon = addDays(asOf, 13);
  const projects = new Map(data.projects.map(project => [project.id, project]));
  const members = new Map(data.members.map(member => [member.id, member]));
  const departments = new Map(references.departments.map(department => [department.id, department]));
  const tasks = new Map(references.tasks.map(task => [task.id, task]));
  const assigned = new Map<string, typeof data.tasks[number][]>();
  for (const task of data.tasks) {
    const group = assigned.get(task.assigneeId) ?? [];
    group.push(task);
    assigned.set(task.assigneeId, group);
  }
  const capacityByMember = new Map(workload.members.map(member => [member.id, member]));
  const participants = new Set(data.projects.flatMap(project => project.memberIds));
  const team = data.members.filter(member => member.active && (!memberId || member.id === memberId) &&
    (!scopedTeam || participants.has(member.id) || assigned.has(member.id))).map(member => {
    const work = assigned.get(member.id) ?? [];
    const open = work.filter(task => task.status !== 'completed');
    const allocation = capacityByMember.get(member.id);
    const available = allocation?.capacity;
    return {
      id: member.id, name: member.name, departmentId: member.departmentId,
      department: departments.get(member.departmentId)?.name ?? 'Unassigned department',
      open: open.length, active: open.filter(task => task.status === 'active').length,
      completed: work.length - open.length, overdue: open.filter(task => task.due < asOf).length,
      upcoming: open.filter(task => task.due >= asOf && task.due <= dueSoon).length,
      allocated: allocation?.allocated ?? 0, capacity: available ?? null,
      utilization: available && available > 0 ? (allocation!.allocated / available) * 100 : null,
      over: available !== undefined && allocation!.allocated > available
    };
  });
  const allocationsByDept = new Map<string, number>();
  for (const item of data.allocations) {
    const departmentId = members.get(item.memberId)?.departmentId;
    if (departmentId && projects.has(item.projectId) && capacityByMember.has(item.memberId) &&
        allocationHoursInWindow(item, { start: asOf, end }) > 0) {
      allocationsByDept.set(departmentId, (allocationsByDept.get(departmentId) ?? 0) + 1);
    }
  }
  const departmentRows = data.departments.map(department => {
    const people = team.filter(member => member.departmentId === department.id);
    const sum = (key: 'open' | 'overdue' | 'upcoming' | 'allocated' | 'capacity') =>
      people.reduce((total, item) => total + (item[key] ?? 0), 0);
    const capacity = sum('capacity');
    const allocated = sum('allocated');
    const unknownCapacity = people.filter(member => member.capacity === null).length;
    return { id: department.id, name: department.name, members: people.length,
      open: sum('open'), overdue: sum('overdue'), upcoming: sum('upcoming'),
      allocated, capacity, unknownCapacity, allocations: allocationsByDept.get(department.id) ?? 0,
      utilization: capacity > 0 && unknownCapacity === 0 ? (allocated / capacity) * 100 : null };
  });
  const milestoneRows = data.milestones.map(item => ({
    ...item, project: projects.get(item.projectId)?.name ?? 'Unknown project', priority: projects.get(item.projectId)?.priority ?? 'normal',
    classification: item.status === 'completed' ? 'Completed' as const : item.target < asOf ? 'Overdue' as const : 'Upcoming' as const
  })).sort((a, b) => a.target.localeCompare(b.target) || a.id.localeCompare(b.id));
  const deadlines: Deadline[] = [
    ...data.tasks.filter(task => task.status !== 'completed').map((task): Deadline => ({
      id: 'task-' + task.id, kind: 'Task', title: task.title, project: projects.get(task.projectId)?.name ?? 'Unknown project',
      date: task.due, priority: task.priority, status: task.status, remaining: daysBetween(asOf, task.due)
    })),
    ...data.projects.filter(project => project.status === 'active').map((project): Deadline => ({
      id: 'project-' + project.id, kind: 'Project', title: project.name, project: project.name,
      date: project.target, priority: project.priority, status: project.status, remaining: daysBetween(asOf, project.target)
    })),
    ...milestoneRows.filter(item => item.classification !== 'Completed').map((item): Deadline => ({
      id: 'milestone-' + item.id, kind: 'Milestone', title: item.title, project: item.project,
      date: item.target, priority: item.priority, status: item.classification, remaining: daysBetween(asOf, item.target)
    }))
  ].sort(compareDeadlines);

  const attention = new Map<string, Attention>();
  const add = (item: Omit<Attention, 'reasons' | 'band'>, reason: string, band: number): void => {
    const previous = attention.get(item.id);
    attention.set(item.id, { ...item, band: Math.min(band, previous?.band ?? band), reasons: [...(previous?.reasons ?? []), reason] });
  };
  const unfinished = new Set(references.tasks.filter(task => task.status !== 'completed').map(task => task.id));
  for (const item of deadlines) {
    if (item.kind === 'Task' && tasks.get(item.id.slice(5))?.dependencyIds.some(id => unfinished.has(id))) {
      add(item, 'Finish-to-start predecessor remains open', 1);
    }
    if (item.remaining < 0) { add(item, 'Target date passed', 0); }
    else if (item.kind !== 'Milestone' && item.remaining <= 6) { add(item, 'Due in the next seven days, including today', 2); }
    else if (item.kind === 'Milestone' && item.remaining <= 13 && priorityOrder[item.priority] <= 1) {
      add(item, 'High or urgent project milestone within 14 days', 2);
    }
  }
  for (const project of data.projects) {
    if (project.status !== 'completed' && project.health !== 'on-track') {
      add({ id: 'project-' + project.id, kind: 'Project', title: project.name, project: project.name,
        date: project.target, priority: project.priority }, 'Health: ' + healthLabels[project.health], 1);
    }
  }
  const openRiskProjects = new Set(data.risks?.filter(item => item.status === 'open' && ['high', 'urgent'].includes(item.severity))
    .map(item => item.projectId));
  for (const project of data.projects) {
    if (project.status !== 'completed' && openRiskProjects.has(project.id)) {
      add({ id: 'project-' + project.id, kind: 'Project', title: project.name, project: project.name,
        date: project.target, priority: project.priority }, 'High or urgent open project risk', 1);
    }
  }
  for (const member of team) {
    if (member.over) {
      add({ id: 'member-' + member.id, kind: 'Capacity', title: member.name, project: member.department,
        date: asOf }, 'Allocated hours exceed available weekly capacity', 1);
    }
  }
  const actions = [...attention.values()].sort((a, b) => a.band - b.band ||
    (a.priority ? priorityOrder[a.priority] : 4) - (b.priority ? priorityOrder[b.priority] : 4) ||
    a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const activity = data.activity.map(item => {
    const task = item.entity.type === 'task' ? tasks.get(item.entity.id) : undefined;
    const projectId = item.entity.type === 'project' ? item.entity.id : task?.projectId ?? '';
    const day = item.timestamp.slice(0, 10);
    return { ...item, day, age: daysBetween(day, asOf), task: item.entity.type === 'project' ? 'Project record' : task?.title ?? 'Task unavailable',
      projectId, project: projects.get(projectId)?.name ?? 'Project unavailable',
      actor: item.demoActor ?? members.get(item.actorId)?.name ?? 'Unknown actor' };
  }).filter(item => Number.isFinite(item.age) && item.age >= 0)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp) || a.id.localeCompare(b.id));
  return { asOf, end, team, departments: departmentRows, deadlines, actions, milestones: milestoneRows, activity,
    projects: [...data.projects].sort((a, b) => a.name.localeCompare(b.name)),
    milestoneCounts: { total: milestoneRows.length, completed: milestoneRows.filter(item => item.classification === 'Completed').length,
      overdue: milestoneRows.filter(item => item.classification === 'Overdue').length,
      upcoming: milestoneRows.filter(item => item.classification === 'Upcoming').length } };
}

export type OperationalOverview = ReturnType<typeof operationalOverview>;

export function filterOperationalActivity(rows: OperationalOverview['activity'], days: number,
  category = '', projectId = '', actor = ''): OperationalOverview['activity'] {
  const needle = actor.trim().toLowerCase();
  return rows.filter(item => (!days || item.age < days) && (!category || item.category === category) &&
    (!projectId || item.projectId === projectId) && (!needle || item.actor.toLowerCase().includes(needle)));
}
