import { addDays, DateRange, Day, EnterpriseData, Priority, ProjectHealth, ProjectStatus, TaskStatus } from '../../core/models/enterprise-data.model';
import { allocationHoursInWindow, effectiveCapacity } from '../../core/models/resource-capacity';

export interface DashboardFilter {
  readonly dates?: DateRange;
  readonly projectId?: string;
  readonly departmentId?: string;
  readonly status?: ProjectStatus;
  readonly health?: ProjectHealth;
  readonly taskPriority?: Priority;
  readonly taskStatus?: TaskStatus;
  readonly memberId?: string;
}

export const healthLabels: Readonly<Record<ProjectHealth, string>> = {
  'on-track': 'On track', 'at-risk': 'At risk', delayed: 'Delayed'
};

export interface DashboardMetrics {
  readonly projects: { total: number; active: number; completed: number; planned: number; averageProgress: number;
    health: Readonly<Record<ProjectHealth, number>>; budget: number; actualCost: number };
  readonly tasks: { total: number; completed: number; open: number; overdue: number; completionRate: number };
  readonly upcomingMilestones: number;
  readonly workload: { allocated: number; capacity: number; utilization: number; members: readonly MemberWorkload[];
    departments: readonly DepartmentSummary[] };
  readonly delivery: readonly { end: Day; completed: number }[];
}
export interface MemberWorkload { readonly id: string; readonly allocated: number; readonly capacity: number; }
export interface DepartmentSummary {
  readonly id: string; readonly label: string; readonly name: string; readonly projects: number; readonly active: number;
  readonly budget: number; readonly actualCost: number; readonly allocated: number; readonly capacity: number;
}


function overlaps(start: Day, end: Day, range?: DateRange): boolean {
  return !range || (range.start <= range.end && start <= range.end && end >= range.start);
}
export { allocationHoursInWindow };


function percent(part: number, total: number): number {
  return total > 0 ? Math.round(part / total * 100) : 0;
}
function sum<T>(items: readonly T[], value: (item: T) => number): number {
  return items.reduce((total, item) => total + value(item), 0);
}

export function calculateDashboard(data: EnterpriseData, filter: DashboardFilter = {}): DashboardMetrics {
  const projects = data.projects.filter(project =>
    (!filter.projectId || project.id === filter.projectId) &&
    (!filter.departmentId || project.departmentId === filter.departmentId) &&
    (!filter.status || project.status === filter.status) && (!filter.health || project.health === filter.health) &&
    (!filter.memberId || project.memberIds.includes(filter.memberId)) &&
    overlaps(project.start, project.completed && project.completed > project.target ? project.completed : project.target, filter.dates)
  );
  const ids = new Set(projects.map(project => project.id));
  const tasks = data.tasks.filter(task => ids.has(task.projectId) &&
    (!filter.taskPriority || task.priority === filter.taskPriority) && (!filter.taskStatus || task.status === filter.taskStatus) &&
    (!filter.memberId || task.assigneeId === filter.memberId) && overlaps(task.start, task.due, filter.dates));
  const completedTasks = tasks.filter(task => task.status === 'completed');
  const openTasks = tasks.filter(task => task.status !== 'completed');
  const through = addDays(data.asOf, 30);
  const upcomingMilestones = data.milestones.filter(milestone => ids.has(milestone.projectId) &&
    milestone.status !== 'completed' && milestone.target >= data.asOf && milestone.target <= through &&
    (!filter.memberId || milestone.memberId === filter.memberId) &&
    overlaps(milestone.target, milestone.target, filter.dates)).length;

  const window = filter.dates ?? { start: data.asOf, end: addDays(data.asOf, 6) };
  const memberIds = new Set(projects.flatMap(project => project.memberIds));
  const eligible = data.members.filter(member => member.active && memberIds.has(member.id) &&
    (!filter.memberId || member.id === filter.memberId));
  const hours = new Map<string, number>();
  for (const allocation of data.allocations) {
    if (!ids.has(allocation.projectId)) { continue; }
    const allocated = allocationHoursInWindow(allocation, window);
    hours.set(allocation.memberId, (hours.get(allocation.memberId) ?? 0) + allocated);
  }
  const members: MemberWorkload[] = eligible.map(member => ({
    id: member.id, allocated: hours.get(member.id) ?? 0, capacity: effectiveCapacity(data, member.id, window).effective ?? 0
  }));
  const departments: DepartmentSummary[] = data.departments.filter(dept => projects.some(project => project.departmentId === dept.id))
    .map(dept => {
      const portfolio = projects.filter(project => project.departmentId === dept.id);
      const assigned = new Set(eligible.filter(member => member.departmentId === dept.id).map(member => member.id));
      const workload = members.filter(member => assigned.has(member.id));
      return { id: dept.id, label: dept.label, name: dept.name, projects: portfolio.length,
        active: portfolio.filter(project => project.status === 'active').length,
        budget: sum(portfolio, project => project.budget), actualCost: sum(portfolio, project => project.actualCost),
        allocated: sum(workload, member => member.allocated), capacity: sum(workload, member => member.capacity) };
    });
  const allocated = sum(members, member => member.allocated);
  const capacity = sum(members, member => member.capacity);
  const anchor = filter.dates?.end ?? data.asOf;
  const delivery = Array.from({ length: 6 }, (_, index) => {
    const end = addDays(anchor, (index - 5) * 7);
    const start = addDays(end, -6);
    return { end, completed: completedTasks.filter(task => task.completed && task.completed >= start && task.completed <= end &&
      overlaps(task.completed, task.completed, filter.dates)).length };
  });
  return {
    projects: {
      total: projects.length, active: projects.filter(project => project.status === 'active').length,
      completed: projects.filter(project => project.status === 'completed').length,
      planned: projects.filter(project => project.status === 'planned').length,
      health: { 'on-track': projects.filter(project => project.health === 'on-track').length,
        'at-risk': projects.filter(project => project.health === 'at-risk').length,
        delayed: projects.filter(project => project.health === 'delayed').length },
      averageProgress: projects.length ? Math.round(sum(projects, project => project.progress) / projects.length) : 0,
      budget: sum(projects, project => project.budget), actualCost: sum(projects, project => project.actualCost)
    },
    tasks: { total: tasks.length, completed: completedTasks.length, open: openTasks.length,
      overdue: openTasks.filter(task => task.due < data.asOf).length, completionRate: percent(completedTasks.length, tasks.length) },
    upcomingMilestones,
    workload: { allocated, capacity, utilization: percent(allocated, capacity), members, departments },
    delivery
  };
}
