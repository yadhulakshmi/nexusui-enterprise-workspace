import { addDays, DateRange, Day, EnterpriseData, Task } from '../../../core/models/enterprise-data.model';
import { DashboardFilter } from '../dashboard-metrics';

export type ScopeKey = Exclude<keyof DashboardFilter, 'dates'>;
export const scopeKeys = ['departmentId', 'projectId', 'status', 'health', 'taskPriority', 'memberId', 'taskStatus'] as const satisfies readonly ScopeKey[];
export interface ScopeOption { readonly id: string; readonly label: string; }
export const scopeLabels: Readonly<Record<ScopeKey, string>> = {
  departmentId: 'Department', projectId: 'Project', status: 'Project status', health: 'Project health',
  taskPriority: 'Task priority', memberId: 'Team member', taskStatus: 'Task status'
};

export const quickViews = [
  { label: 'All records', scope: {} },
  { label: 'Active portfolio', scope: { status: 'active' } },
  { label: 'At-risk projects', scope: { health: 'at-risk' } },
  { label: 'High-priority tasks', scope: { taskPriority: 'high' } },
  { label: 'Completed tasks', scope: { taskStatus: 'completed' } }
] as const satisfies readonly { label: string; scope: DashboardFilter }[];

const named = (options: ScopeOption[]): readonly ScopeOption[] => options.sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));
const values = (ids: string[]): readonly ScopeOption[] => named([...new Set(ids)].map(id => ({
  id, label: id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, ' ')
})));

export function scopeOptions(data: EnterpriseData, scope: DashboardFilter): Readonly<Record<ScopeKey, readonly ScopeOption[]>> {
  const project = data.projects.find(item => item.id === scope.projectId);
  return {
    departmentId: named(data.departments.filter(item => !item.archived).map(item => ({ id: item.id, label: item.name }))),
    projectId: named(data.projects.filter(item => !scope.departmentId || item.departmentId === scope.departmentId)
      .map(item => ({ id: item.id, label: item.name }))),
    memberId: named(data.members.filter(item => item.active && (!scope.departmentId || item.departmentId === scope.departmentId) &&
      (!project || project.memberIds.includes(item.id))).map(item => ({ id: item.id, label: item.name }))),
    status: values(data.projects.map(item => item.status)),
    health: values(data.projects.map(item => item.health)),
    taskPriority: values(data.tasks.map(item => item.priority)),
    taskStatus: values(data.tasks.map(item => item.status))
  };
}

function validDay(day: unknown): day is Day {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day;
}

export function validateDates(dates: unknown, asOf: Day): dates is DateRange {
  if (!dates || typeof dates !== 'object') { return false; }
  const { start, end } = dates as Partial<DateRange>;
  return validDay(start) && validDay(end) && start >= '1900-01-01' && start <= end && end <= asOf;
}

export function lastDays(asOf: Day, days: number): DateRange {
  return { start: addDays(asOf, 1 - days), end: asOf };
}

export function normalizeScope(input: unknown, data: EnterpriseData): DashboardFilter {
  if (!input || typeof input !== 'object' || Array.isArray(input)) { return {}; }
  const scope = input as DashboardFilter;
  const picked: Partial<Record<ScopeKey, string>> = {};
  for (const key of scopeKeys) {
    const id = scope[key];
    if (typeof id === 'string' && scopeOptions(data, picked as DashboardFilter)[key].some(item => item.id === id)) {
      picked[key] = id;
    }
  }
  return { ...picked, ...(validateDates(scope.dates, data.asOf) ? { dates: { start: scope.dates.start, end: scope.dates.end } } : {}) } as DashboardFilter;
}

export function currentDashboardData(data: EnterpriseData): EnterpriseData {
  if (!data.projects.some(project => project.archived) && !data.tasks.some(task => task.archived)) { return data; }
  const projects = data.projects.filter(project => !project.archived);
  const ids = new Set(projects.map(project => project.id));
  const tasks = data.tasks.filter(task => !task.archived && ids.has(task.projectId));
  const taskIds = new Set(tasks.map(task => task.id));
  return { ...data, projects, tasks, milestones: data.milestones.filter(item => ids.has(item.projectId)),
    allocations: data.allocations.filter(item => ids.has(item.projectId)),
    ...(data.risks ? { risks: data.risks.filter(item => ids.has(item.projectId)) } : {}),
    activity: data.activity.filter(item => (item.entity.type === 'project' ? ids : taskIds).has(item.entity.id)) };
}

export function projectScope(data: EnterpriseData, scope: DashboardFilter): EnterpriseData {
  const projects = data.projects.filter(item => (!scope.departmentId || item.departmentId === scope.departmentId) &&
    (!scope.projectId || item.id === scope.projectId) && (!scope.status || item.status === scope.status) &&
    (!scope.health || item.health === scope.health));
  const ids = new Set(projects.map(item => item.id));
  const projectScoped = !!(scope.departmentId || scope.projectId || scope.status || scope.health);
  const departments = new Set(projects.map(item => item.departmentId));
  const eligibleTask = (item: Task): boolean => ids.has(item.projectId) &&
    (!scope.taskPriority || item.priority === scope.taskPriority) && (!scope.taskStatus || item.status === scope.taskStatus);
  const relatedTasks = data.tasks.filter(eligibleTask);
  const taskIds = new Set(relatedTasks.map(item => item.id));
  return {
    ...data, projects,
    ...(data.risks ? { risks: data.risks.filter(item => ids.has(item.projectId) && (!scope.memberId || item.memberId === scope.memberId)) } : {}),
    departments: projectScoped ? data.departments.filter(item => departments.has(item.id)) : data.departments,
    tasks: relatedTasks.filter(item => !scope.memberId || item.assigneeId === scope.memberId),
    milestones: data.milestones.filter(item => ids.has(item.projectId) && (!scope.memberId || item.memberId === scope.memberId)),
    allocations: data.allocations.filter(item => ids.has(item.projectId) && (!scope.memberId || item.memberId === scope.memberId)),
    activity: data.activity.filter(item =>
      (item.entity.type === 'project' ? ids.has(item.entity.id) && !scope.taskPriority && !scope.taskStatus :
        ((!projectScoped && !scope.taskPriority && !scope.taskStatus) || taskIds.has(item.entity.id))) &&
      (!scope.memberId || item.actorId === scope.memberId) &&
      (!scope.dates || (item.timestamp.slice(0, 10) >= scope.dates.start && item.timestamp.slice(0, 10) <= scope.dates.end)))
  };
}
