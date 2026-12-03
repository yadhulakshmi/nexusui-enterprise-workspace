import { createEnterpriseDemo } from '../../core/data/demo-enterprise-data';
import { addDays, EnterpriseData } from '../../core/models/enterprise-data.model';
import { deliveryPeriod, executiveOverview, sparklinePoints } from './executive-model';

describe('Executive dashboard selectors', () => {
  const data = createEnterpriseDemo('2026-06-15');

  it('reconciles portfolio, task, and department breakdowns with the source', () => {
    const model = executiveOverview(data);
    expect(model.health.reduce((count, row) => count + row.value, 0)).toBe(32);
    expect(model.status.reduce((count, row) => count + row.value, 0)).toBe(32);
    expect(model.taskPriority.reduce((count, row) => count + row.value, 0)).toBe(240);
    expect(model.departments.reduce((count, dept) => count + dept.total, 0)).toBe(240);
    expect(model.departments.reduce((count, dept) => count + dept.done, 0)).toBe(model.metrics.tasks.completed);
    expect(model.departments.reduce((sum, dept) => sum + dept.budget, 0)).toBe(model.finance.budget);
  });

  it('buckets completed work over inclusive UTC dates and labels every interval', () => {
    for (const period of [7, 30, 90] as const) {
      const result = deliveryPeriod(data, period);
      expect(result.start).toBe(addDays(data.asOf, 1 - period));
      expect(result.end).toBe(data.asOf);
      expect(result.chart.rows.length).toBe(period === 7 ? 7 : 6);
      expect(result.chart.rows.reduce((total, row) => total + row.value, 0)).toBe(result.completed);
      expect(result.completed).toBe(data.tasks.filter(task =>
        task.status === 'completed' && !!task.completed && task.completed >= result.start && task.completed <= result.end).length);
    }
  });

  it('handles zero budget and applies distinct health, schedule, and financial flags', () => {
    const project = { ...data.projects[0], status: 'active', health: 'at-risk', budget: 0, actualCost: 125.75,
      target: addDays(data.asOf, 14), completed: undefined } as const;
    const task = { ...data.tasks[0], projectId: project.id, status: 'completed', due: addDays(data.asOf, -2) } as const;
    const model = executiveOverview({ ...data, projects: [project], tasks: [task] });
    expect(model.metrics.tasks.overdue).toBe(0);
    expect(model.finance.utilization).toBeNull();
    expect(model.finance.variance).toBe(-125.75);
    expect(model.finance.remaining).toBe(0);
    expect(model.finance.overBudget).toBe(1);
    expect(model.risk).toEqual([{ id: project.id, name: project.name,
      reasons: ['Health: At risk', 'Project target within 14 days'], overrun: true }]);
  });

  it('selects stable priority-led featured projects and resolves their existing relationships', () => {
    const model = executiveOverview(data);
    expect(model.featured.length).toBe(4);
    expect(model.featured.map(item => item.project.id)).toEqual(executiveOverview({ ...data, projects: [...data.projects].reverse() })
      .featured.map(item => item.project.id));
    for (const item of model.featured) {
      expect(['active', 'on-hold']).toContain(item.project.status);
      expect(item.manager).toBe(data.members.find(member => member.id === item.project.managerId)!.name);
      expect(item.milestone?.projectId).toBe(item.project.id);
    }
  });

  it('returns finite empty metrics and draws a safe constant sparkline', () => {
    const empty: EnterpriseData = { ...data, projects: [], tasks: [], milestones: [], allocations: [], departments: [], members: [], activity: [] };
    const model = executiveOverview(empty);
    expect(model.metrics.tasks.completionRate).toBe(0);
    expect(model.risk).toEqual([]);
    expect(model.featured).toEqual([]);
    expect(deliveryPeriod(empty, 30).completed).toBe(0);
    expect(sparklinePoints([])).toBe('');
    expect(sparklinePoints([0, 0])).toBe('2,28 118,28');
    expect(sparklinePoints([Number.NaN, 3])).toBe('2,28 118,4');
  });
});
