import { addDays, DateRange, Day, daysBetween, EnterpriseData, Priority, ProjectStatus, TaskStatus } from '../../core/models/enterprise-data.model';
import { ChartData } from '../../shared/charts/chart-options';
import { calculateDashboard, healthLabels } from './dashboard-metrics';

export const deliveryPeriods = [7, 30, 90] as const;
export type DeliveryPeriod = typeof deliveryPeriods[number];

export function sparklinePoints(values: readonly number[]): string {
  const finite = values.map(value => Number.isFinite(value) ? Math.max(0, value) : 0);
  const max = Math.max(1, ...finite);
  return finite.map((value, index) => (2 + 116 * index / Math.max(1, finite.length - 1)) + ',' + (28 - 24 * value / max)).join(' ');
}

export function percentage(part: number, whole: number): number {
  return whole > 0 ? Math.round(100 * part / whole) : 0;
}

export function deliveryPeriod(data: EnterpriseData, period: DeliveryPeriod, dates?: DateRange) {
  const width = period === 7 ? 1 : period / 6;
  const localStart = addDays(data.asOf, 1 - period);
  const start = dates && dates.start > localStart ? dates.start : localStart;
  const end = dates && dates.end < data.asOf ? dates.end : data.asOf;
  const inRange = (day?: Day): boolean => !!day && day >= start && day <= end;
  const tasks = data.tasks.filter(task => task.status === 'completed' && inRange(task.completed));
  const rows = Array.from({ length: Math.max(0, Math.ceil((daysBetween(start, end) + 1) / width)) }, (_, index) => {
    const from = addDays(start, width * index);
    const last = addDays(from, width - 1);
    const through = last < end ? last : end;
    return { label: width === 1 ? through : from + ' – ' + through,
      value: tasks.filter(task => task.completed! >= from && task.completed! <= through).length };
  });
  const chart: ChartData = { kind: 'line', valueLabel: 'Tasks completed', rows,
    axisLabels: rows.map(row => row.label.slice(-5).replace('-', '/')) };
  return { start, end, chart, completed: tasks.length,
    projects: data.projects.filter(project => project.status === 'completed' && inRange(project.completed)).length,
    milestones: data.milestones.filter(milestone => milestone.status === 'completed' && inRange(milestone.completed)).length };
}

const projectStatuses: Readonly<Record<ProjectStatus, string>> = {
  planned: 'Planned', active: 'Active', 'on-hold': 'On hold', completed: 'Completed'
};
const taskStatuses: Readonly<Record<TaskStatus, string>> = {
  planned: 'Pending', active: 'In progress', blocked: 'Blocked', completed: 'Completed'
};
const priorities: Readonly<Record<Priority, string>> = { low: 'Low', normal: 'Normal', high: 'High', urgent: 'Urgent' };
const byPriority: Readonly<Record<Priority, number>> = { urgent: 0, high: 1, normal: 2, low: 3 };

function distribution<K extends string, T>(labels: Readonly<Record<K, string>>, records: readonly T[], key: (item: T) => K) {
  return (Object.keys(labels) as K[]).map(id => {
    const value = records.filter(item => key(item) === id).length;
    return { id, label: labels[id], value, percent: percentage(value, records.length) };
  });
}

export function executiveOverview(data: EnterpriseData, memberId?: string, dates?: DateRange) {
  const base = calculateDashboard(data);
  const metrics = memberId ? { ...base, workload: calculateDashboard(data, { memberId }).workload } : base;
  const health = distribution(healthLabels, data.projects, project => project.health);
  const status = distribution(projectStatuses, data.projects, project => project.status);
  const projectPriority = distribution(priorities, data.projects, project => project.priority);
  const taskStatus = distribution(taskStatuses, data.tasks, task => task.status);
  const taskPriority = distribution(priorities, data.tasks, task => task.priority);
  const budget = metrics.projects.budget;
  const actual = metrics.projects.actualCost;
  const variance = budget - actual;
  const overBudget = data.projects.filter(project => project.actualCost > project.budget).length;
  const utilization = budget > 0 ? percentage(actual, budget) : null;
  const taskGroups = new Map<string, typeof data.tasks[number][]>();
  for (const task of data.tasks) {
    const group = taskGroups.get(task.projectId) ?? [];
    group.push(task);
    taskGroups.set(task.projectId, group);
  }
  const members = new Map(data.members.map(member => [member.id, member]));
  const deptMap = new Map(data.departments.map(dept => [dept.id, dept]));
  const upcomingThrough = addDays(data.asOf, 14);
  const upcomingTasks = data.tasks.filter(task => task.status !== 'completed' && task.due >= data.asOf && task.due <= upcomingThrough).length;
  const risk = data.projects.flatMap(project => {
    const overdue = (taskGroups.get(project.id) ?? []).filter(task => task.status !== 'completed' && task.due < data.asOf).length;
    const schedule = project.status !== 'completed' && project.target <= upcomingThrough
      ? project.target < data.asOf ? 'Project target passed' : 'Project target within 14 days' : '';
    const healthReason = project.health === 'on-track' ? '' : 'Health: ' + healthLabels[project.health];
    const reasons = [healthReason, overdue ? overdue + ' overdue open tasks' : '', schedule].filter(Boolean);
    const manual = data.risks?.filter(item => item.projectId === project.id && item.status === 'open') ?? [];
    if (manual.length) { reasons.push(manual.length + (manual.length === 1 ? ' open project risk' : ' open project risks')); }
    const overrun = project.actualCost > project.budget;
    return reasons.length || overrun ? [{ id: project.id, name: project.name, reasons, overrun }] : [];
  });
  const featured = [...data.projects].filter(project => project.status === 'active' || project.status === 'on-hold')
    .sort((a, b) => byPriority[a.priority] - byPriority[b.priority] || a.target.localeCompare(b.target) || a.id.localeCompare(b.id))
    .slice(0, 4).map(project => ({
      project, department: deptMap.get(project.departmentId)?.name ?? 'Unassigned department',
      manager: members.get(project.managerId)?.name ?? 'Unassigned manager',
      team: project.memberIds.flatMap(id => {
        const person = members.get(id);
        return person ? [{ name: person.name }] : [];
      }),
      state: projectStatuses[project.status], health: healthLabels[project.health], priority: priorities[project.priority],
      milestone: data.milestones.filter(item => item.projectId === project.id && item.status !== 'completed')
        .sort((a, b) => a.target.localeCompare(b.target) || a.id.localeCompare(b.id)).at(0)
    }));
  const departments = data.departments.map(department => {
    const projects = data.projects.filter(project => project.departmentId === department.id);
    const tasks = projects.flatMap(project => taskGroups.get(project.id) ?? []);
    const done = tasks.filter(task => task.status === 'completed').length;
    const existing = metrics.workload.departments.find(item => item.id === department.id);
    return { name: department.name, label: department.label, active: existing?.active ?? 0,
      total: tasks.length, done, completion: percentage(done, tasks.length),
      atRisk: projects.filter(project => project.health === 'at-risk').length,
      budget: existing?.budget ?? 0, actual: existing?.actualCost ?? 0 };
  });
  const weekly = metrics.delivery.flatMap(week => {
    if (!dates) { return [week.completed]; }
    const start = addDays(week.end, -6);
    if (week.end < dates.start || start > dates.end) { return []; }
    return [data.tasks.filter(task => task.status === 'completed' && task.completed &&
      task.completed >= start && task.completed <= week.end && task.completed >= dates.start && task.completed <= dates.end).length];
  });
  const portfolio: ChartData = { kind: 'donut', valueLabel: 'Projects', rows: health };
  const workload: ChartData = { kind: 'bar', valueLabel: 'Allocated hours', comparisonLabel: 'Capacity hours',
    rows: metrics.workload.departments.map(dept => ({ label: dept.label, value: dept.allocated, comparison: dept.capacity })) };
  return { asOf: data.asOf, metrics, health, status, projectPriority, taskStatus, taskPriority, upcomingTasks,
    risk, featured, departments, portfolio, workload, finance: { budget, actual, variance, utilization, overBudget, remaining: Math.max(0, variance),
      scale: Math.max(1, ...departments.flatMap(dept => [dept.budget, dept.actual])) },
    weekly };
}

export type ExecutiveOverview = ReturnType<typeof executiveOverview>;
