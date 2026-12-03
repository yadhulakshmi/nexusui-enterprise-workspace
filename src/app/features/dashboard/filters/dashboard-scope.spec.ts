import { createEnterpriseDemo } from '../../../core/data/demo-enterprise-data';
import { addDays } from '../../../core/models/enterprise-data.model';
import { deliveryPeriod, executiveOverview } from '../executive-model';
import { operationalOverview } from '../operations/operational-model';
import { readViews, validViewName } from './dashboard-saved-views';
import { lastDays, normalizeScope, projectScope, scopeOptions, validateDates } from './dashboard-scope';

describe('Dashboard filter scope', () => {
  const data = createEnterpriseDemo('2024-02-29');

  it('retains the baseline collections and executive values when filters are clear', () => {
    expect(projectScope(data, {})).toEqual(data);
    expect(executiveOverview(projectScope(data, {})).metrics).toEqual(executiveOverview(data).metrics);
  });

  it('narrows dependent options and discards incompatible project and member selections only', () => {
    const dept = data.departments[0];
    const elsewhere = data.projects.find(item => item.departmentId !== dept.id)!;
    const options = scopeOptions(data, { departmentId: dept.id });
    expect(options.projectId.map(item => item.id)).not.toContain(elsewhere.id);
    expect(options.memberId.map(item => item.id)).not.toContain(elsewhere.managerId);
    expect(normalizeScope({ departmentId: dept.id, projectId: elsewhere.id, memberId: elsewhere.managerId,
      taskPriority: 'high' }, data)).toEqual({ departmentId: dept.id, taskPriority: 'high' });
    const project = data.projects.find(item => item.departmentId === dept.id)!;
    expect(scopeOptions(data, { departmentId: dept.id, projectId: project.id }).memberId.every(
      option => project.memberIds.includes(option.id))).toBeTrue();
  });

  it('combines project and task dimensions without changing financial denominators', () => {
    const project = data.projects.find(item => item.status === 'active')!;
    const selected = projectScope(data, { projectId: project.id, status: 'active', health: project.health,
      taskStatus: 'completed' });
    const executive = executiveOverview(selected);
    expect(selected.projects).toEqual([project]);
    expect(selected.tasks.length).toBeGreaterThan(0);
    expect(selected.tasks.every(item => item.projectId === project.id && item.status === 'completed')).toBeTrue();
    expect(executive.metrics.tasks.completionRate).toBe(100);
    expect(executive.finance.budget).toBe(project.budget);
    expect(executive.featured.map(item => item.project.id)).toEqual([project.id]);
    expect(projectScope(data, { projectId: project.id, status: 'completed' }).projects).toEqual([]);
  });

  it('keeps reference entities while applying member ownership and retaining the capacity window', () => {
    const member = data.members[0];
    const scope = { memberId: member.id, dates: lastDays(data.asOf, 7) };
    const selected = projectScope(data, scope);
    const exec = executiveOverview(selected, member.id);
    const ops = operationalOverview(selected, exec.metrics.workload, member.id, false, data);
    expect(selected.projects).toEqual(data.projects);
    expect(selected.members).toBe(data.members);
    expect(selected.tasks.every(item => item.assigneeId === member.id)).toBeTrue();
    expect(selected.milestones.every(item => item.memberId === member.id)).toBeTrue();
    expect(selected.allocations.every(item => item.memberId === member.id)).toBeTrue();
    expect(ops.team.map(item => item.id)).toEqual([member.id]);
    expect(ops.end).toBe(addDays(data.asOf, 6));
    expect(exec.finance.budget).toBe(executiveOverview(data).finance.budget);
  });

  it('validates leap-day ranges and intersects delivery periods without trimming forward-looking records', () => {
    const dates = { start: '2024-02-29', end: '2024-02-29' };
    const selected = projectScope(data, { dates });
    expect(validateDates(dates, data.asOf)).toBeTrue();
    expect(validateDates({ start: '2024-02-30', end: '2024-03-01' }, data.asOf)).toBeFalse();
    expect(validateDates({ start: '2024-02-29', end: '2024-02-28' }, data.asOf)).toBeFalse();
    expect(validateDates({ start: '2024-03-01', end: '2024-03-02' }, data.asOf)).toBeFalse();
    expect(selected.tasks).toEqual(data.tasks);
    expect(selected.milestones).toEqual(data.milestones);
    expect(selected.activity.every(item => item.timestamp.startsWith(dates.start))).toBeTrue();
    expect(executiveOverview(selected, undefined, dates).weekly.length).toBe(1);
    expect(deliveryPeriod(selected, 30, dates).chart.rows.map(row => row.label)).toEqual([dates.start + ' – ' + dates.end]);
    expect(deliveryPeriod(data, 7, { start: '2024-01-01', end: '2024-01-07' }).chart.rows).toEqual([]);
  });

  it('handles empty filtered task results without changing the source project cohort', () => {
    const project = data.projects[0];
    const scope = { projectId: project.id, memberId: 'missing' };
    const selected = projectScope(data, scope);
    const exec = executiveOverview(selected, scope.memberId);
    expect(exec.metrics.tasks.total).toBe(0);
    expect(exec.metrics.tasks.completionRate).toBe(0);
    expect(exec.metrics.projects.total).toBe(1);
    expect(exec.workload.rows.every(row => row.value === 0)).toBeTrue();
  });

  it('validates version, names, and known filters when reading preferences', () => {
    expect(readViews('{bad json', data)).toEqual([]);
    expect(readViews('{"version":2,"views":[]}', data)).toEqual([]);
    const restored = readViews(JSON.stringify({ version: 1, views: [
      { name: '  Open work  ', scope: { status: 'active', departmentId: 'missing', dates: {
        start: '2024-02-29', end: '2024-02-29', unwanted: 'extra'
      } } },
      { name: 'open work', scope: {} }, { name: ' ', scope: {} }, { name: 'Array', scope: [] }
    ] }), data);
    expect(restored).toEqual([{ name: 'Open work', scope: { status: 'active', dates: { start: data.asOf, end: data.asOf } } }]);
    expect(validViewName(' open work ', restored)).toBeFalse();
    expect(validViewName('OPEN WORK', restored, 'Open work')).toBeTrue();
  });
});
