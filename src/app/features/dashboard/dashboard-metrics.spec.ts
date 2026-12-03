import { createEnterpriseDemo } from '../../core/data/demo-enterprise-data';
import { EnterpriseData } from '../../core/models/enterprise-data.model';
import { calculateDashboard } from './dashboard-metrics';

describe('Enterprise demo and dashboard metrics', () => {
  const data = createEnterpriseDemo('2026-06-15');

  it('recreates the same snapshot and generates the documented record counts with unique IDs', () => {
    expect(createEnterpriseDemo(data.asOf)).toEqual(data);
    const collections = [data.projects, data.tasks, data.members, data.departments, data.milestones, data.activity, data.allocations];
    expect(collections.map(items => items.length)).toEqual([32, 240, 48, 8, 64, 120, 80]);
    expect(collections.every(items => new Set(items.map(item => item.id)).size === items.length)).toBeTrue();
    const tomorrow = createEnterpriseDemo('2026-06-16');
    expect(tomorrow.projects.map(project => project.id)).toEqual(data.projects.map(project => project.id));
    expect(calculateDashboard(tomorrow).tasks).toEqual(calculateDashboard(data).tasks);
  });

  it('validates cross-entity membership, ownership and same-project task dependencies', () => {
    const projects = new Map(data.projects.map(project => [project.id, project]));
    const members = new Map(data.members.map(member => [member.id, member]));
    const departments = new Map(data.departments.map(department => [department.id, department]));
    const tasks = new Map(data.tasks.map((task, index) => [task.id, { task, index }]));
    for (const department of data.departments) {
      expect(members.get(department.leadId)?.departmentId).toBe(department.id);
    }
    for (const project of data.projects) {
      expect(departments.has(project.departmentId)).toBeTrue();
      expect(project.memberIds).toContain(project.managerId);
      expect(project.memberIds.every(id => members.get(id)?.projectIds.includes(project.id))).toBeTrue();
    }
    for (const member of data.members) {
      expect(member.email.endsWith('@example.com')).toBeTrue();
      expect(member.projectIds.every(id => projects.get(id)?.memberIds.includes(member.id))).toBeTrue();
    }
    data.tasks.forEach((task, index) => {
      expect(projects.get(task.projectId)?.memberIds).toContain(task.assigneeId);
      for (const id of task.dependencyIds) {
        expect(tasks.get(id)?.task.projectId).toBe(task.projectId);
        expect(tasks.get(id)!.index).toBeLessThan(index);
      }
    });
    for (const item of [...data.milestones, ...data.allocations]) {
      expect(projects.get(item.projectId)?.memberIds).toContain(item.memberId);
    }
    for (const event of data.activity) {
      expect(tasks.get(event.entity.id)?.task.assigneeId).toBe(event.actorId);
    }
  });

  it('keeps lifecycle, completion, dates, and amounts internally consistent', () => {
    const projects = new Map(data.projects.map(project => [project.id, project]));
    for (const project of data.projects) {
      expect(project.start <= project.target && project.createdAt <= project.updatedAt).toBeTrue();
      expect(project.progress >= 0 && project.progress <= 100 && project.budget >= 0 && project.actualCost >= 0).toBeTrue();
      expect(!!project.completed).toBe(project.status === 'completed');
      if (project.completed) { expect(project.start <= project.completed && project.completed <= data.asOf).toBeTrue(); }
    }
    for (const task of data.tasks) {
      const project = projects.get(task.projectId)!;
      expect(project.start <= task.start && task.start <= task.due && task.due <= project.target).toBeTrue();
      expect(task.progress >= 0 && task.progress <= 100 && task.actualHours >= 0 && task.estimatedHours >= 0).toBeTrue();
      expect(!!task.completed).toBe(task.status === 'completed');
      if (task.completed) {
        expect(task.start <= task.completed && task.completed <= (project.completed ?? data.asOf)).toBeTrue();
        expect(task.progress).toBe(100);
      }
    }
    for (const milestone of data.milestones) {
      const project = projects.get(milestone.projectId)!;
      expect(project.start <= milestone.target && milestone.target <= project.target).toBeTrue();
      expect(!!milestone.completed).toBe(milestone.status === 'completed');
      if (milestone.completed) { expect(project.start <= milestone.completed && milestone.completed <= data.asOf).toBeTrue(); }
    }
    for (const allocation of data.allocations) {
      const project = projects.get(allocation.projectId)!;
      expect(project.start <= allocation.dates.start && allocation.dates.start <= allocation.dates.end &&
        allocation.dates.end <= (project.completed ?? project.target) && allocation.hours >= 0).toBeTrue();
    }
  });

  it('derives portfolio, tasks and overdue metrics from a selected project', () => {
    const project = data.projects.find(item => item.status === 'active')!;
    const metrics = calculateDashboard(data, { projectId: project.id });
    const taskCount = data.tasks.filter(task => task.projectId === project.id).length;
    expect(metrics.projects).toEqual(jasmine.objectContaining({ total: 1, active: 1, completed: 0, planned: 0,
      averageProgress: project.progress, budget: project.budget, actualCost: project.actualCost }));
    expect(metrics.projects.health[project.health]).toBe(1);
    expect(metrics.tasks).toEqual({ total: taskCount, completed: 3, open: taskCount - 3,
      overdue: 2, completionRate: Math.round(300 / taskCount) });
  });

  it('prorates allocation and capacity and keeps the department totals aligned', () => {
    const project = data.projects.find(item => item.status === 'active')!;
    const memberId = project.memberIds[0];
    const hours = data.allocations.find(entry => entry.projectId === project.id && entry.memberId === memberId)!.hours;
    const capacity = data.members.find(member => member.id === memberId)!.weeklyCapacity;
    const metrics = calculateDashboard(data, { projectId: project.id, memberId,
      dates: { start: data.asOf, end: data.asOf } });
    expect(metrics.workload.allocated).toBeCloseTo(hours / 7);
    expect(metrics.workload.capacity).toBeCloseTo(capacity / 7);
    expect(metrics.workload.utilization).toBe(Math.round(hours / capacity * 100));
    expect(metrics.workload.departments.map(department => department.allocated)).toEqual([metrics.workload.allocated]);
  });

  it('applies priority to tasks without changing the project cohort and handles empty or inverted ranges', () => {
    const scoped = calculateDashboard(data, { taskPriority: 'urgent' });
    expect(scoped.projects.total).toBe(32);
    expect(scoped.tasks.total).toBe(56);
    const empty: EnterpriseData = { asOf: data.asOf, projects: [], tasks: [], milestones: [], members: [],
      departments: [], allocations: [], activity: [] };
    for (const metrics of [calculateDashboard(empty),
      calculateDashboard(data, { dates: { start: '2026-07-01', end: data.asOf } })]) {
      expect(metrics.projects.averageProgress).toBe(0);
      expect(metrics.tasks.completionRate).toBe(0);
      expect(metrics.workload.utilization).toBe(0);
      expect(metrics.upcomingMilestones).toBe(0);
      expect(metrics.delivery.every(bucket => bucket.completed === 0)).toBeTrue();
    }
  });
});
