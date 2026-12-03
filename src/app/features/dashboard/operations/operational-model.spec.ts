import { createEnterpriseDemo } from '../../../core/data/demo-enterprise-data';
import { addDays, EnterpriseData } from '../../../core/models/enterprise-data.model';
import { calculateDashboard } from '../dashboard-metrics';
import { calendarDays, filterOperationalActivity, moveMonth, operationalOverview, upcomingDeadlines } from './operational-model';

describe('Operational dashboard selectors', () => {
  const data = createEnterpriseDemo('2024-02-29');
  const model = (snapshot: EnterpriseData = data) => operationalOverview(snapshot, calculateDashboard(snapshot).workload);

  it('aggregates task workload by active assignee and member department', () => {
    const overview = model();
    expect(overview.team.length).toBe(48);
    expect(overview.departments.length).toBe(8);
    expect(overview.departments.reduce((total, dept) => total + dept.open, 0)).toBe(calculateDashboard(data).tasks.open);
    for (const member of overview.team) {
      const open = data.tasks.filter(task => task.assigneeId === member.id && task.status !== 'completed');
      expect(member.open).toBe(open.length);
      expect(member.overdue).toBe(open.filter(task => task.due < data.asOf).length);
    }
  });

  it('adds overlapping allocations by inclusive day and distinguishes zero from unavailable capacity', () => {
    const project = data.projects[0];
    const member = data.members.find(item => item.id === project.memberIds[0])!;
    const other = data.members.find(item => !project.memberIds.includes(item.id))!;
    const snapshot: EnterpriseData = { ...data, projects: [project],
      members: [{ ...member, weeklyCapacity: 0 }, other], allocations: [
        { id: 'x', projectId: project.id, memberId: member.id, hours: 70,
          dates: { start: addDays(data.asOf, -3), end: addDays(data.asOf, 3) } },
        { id: 'y', projectId: project.id, memberId: member.id, hours: 35,
          dates: { start: data.asOf, end: addDays(data.asOf, 6) } }
      ] };
    const overview = model(snapshot);
    const first = overview.team.find(item => item.id === member.id)!;
    expect(first.allocated).toBe(75);
    expect(first.capacity).toBe(0);
    expect(first.utilization).toBeNull();
    expect(first.over).toBeTrue();
    expect(overview.team.find(item => item.id === other.id)?.capacity).toBeNull();
    expect(overview.departments.find(item => item.id === member.departmentId)?.allocations).toBe(2);
    expect(overview.actions.find(item => item.id === 'member-' + member.id)?.kind).toBe('Capacity');
  });

  it('merges project reasons and sorts attention stably when inputs are reordered', () => {
    const first = { ...data.projects[0], status: 'active', health: 'at-risk', target: addDays(data.asOf, -1) } as const;
    const projects = [first, ...data.projects.slice(1)];
    const overview = model({ ...data, projects });
    const flags = overview.actions.filter(item => item.id === 'project-' + first.id);
    expect(flags.length).toBe(1);
    expect(flags[0].reasons).toEqual(['Target date passed', 'Health: At risk']);
    expect(flags[0].band).toBe(0);
    const reversed = model({ ...data, projects: [...projects].reverse(), tasks: [...data.tasks].reverse() });
    expect(reversed.actions.map(item => item.id)).toEqual(overview.actions.map(item => item.id));
  });

  it('includes today and the last day of the deadline window and excludes closed or passed work', () => {
    const task = data.tasks[0];
    const cases = [
      { ...task, id: 'passed', due: addDays(data.asOf, -1), status: 'active' },
      { ...task, id: 'today', due: data.asOf, status: 'active' },
      { ...task, id: 'last', due: addDays(data.asOf, 6), status: 'active' },
      { ...task, id: 'outside', due: addDays(data.asOf, 7), status: 'active' },
      { ...task, id: 'closed', due: data.asOf, status: 'completed' }
    ] as const;
    const overview = model({ ...data, tasks: cases, projects: [], milestones: [] });
    expect(upcomingDeadlines(overview.deadlines, data.asOf, 7).map(item => item.id)).toEqual(['task-today', 'task-last']);
    expect(overview.deadlines.some(item => item.id === 'task-closed')).toBeFalse();
    expect(overview.actions.find(item => item.id === 'task-passed')?.band).toBe(0);
  });

  it('includes the leap day and fills adjacent week cells across month and year boundaries', () => {
    const days = calendarDays('2024-02-29');
    expect(days.length).toBe(35);
    expect(days[0]).toBe('2024-01-28');
    expect(days.at(-1)).toBe('2024-03-02');
    expect(days).toContain('2024-02-29');
    expect(calendarDays('2025-02-01')).not.toContain('2025-02-29');
    expect(moveMonth('2024-12-20', 1)).toBe('2025-01-01');
    expect(moveMonth('2025-01-01', -1)).toBe('2024-12-01');
  });

  it('reconciles milestone classifications and retains completion details on past targets', () => {
    const overview = model();
    const counts = overview.milestoneCounts;
    expect(counts.total).toBe(64);
    expect(counts.completed + counts.upcoming + counts.overdue).toBe(counts.total);
    expect(overview.milestones.every(item => item.status !== 'completed' || item.classification === 'Completed')).toBeTrue();
    expect(overview.deadlines.filter(item => item.kind === 'Milestone').length).toBe(counts.upcoming + counts.overdue);
    expect(overview.milestones.every((item, index, rows) => !index || rows[index - 1].target <= item.target)).toBeTrue();
  });

  it('orders equal-time activity by ID, combines filters, and handles missing relationships and empty collections', () => {
    const event = { ...data.activity[0], timestamp: data.asOf + 'T12:00:00Z' };
    const overview = model({ ...data, activity: [
      { ...event, id: 'z' }, { ...event, id: 'a' },
      { ...event, id: 'older', timestamp: addDays(data.asOf, -7) + 'T12:00:00Z', actorId: 'missing', entity: { type: 'task', id: 'missing' } }
    ] });
    expect(overview.activity.map(item => item.id)).toEqual(['a', 'z', 'older']);
    expect(filterOperationalActivity(overview.activity, 7, event.category, overview.activity[0].projectId,
      overview.activity[0].actor.toUpperCase()).map(item => item.id)).toEqual(['a', 'z']);
    expect(overview.activity.at(-1)?.actor).toBe('Unknown actor');
    expect(overview.activity.at(-1)?.project).toBe('Project unavailable');
    const empty = model({ ...data, projects: [], tasks: [], milestones: [], activity: [], departments: [], members: [], allocations: [] });
    expect(empty.actions).toEqual([]);
    expect(empty.departments).toEqual([]);
    expect(empty.activity).toEqual([]);
  });
});
