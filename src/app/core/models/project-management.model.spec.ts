import { currentDashboardData, normalizeScope, projectScope } from '../../features/dashboard/filters/dashboard-scope';
import { executiveOverview } from '../../features/dashboard/executive-model';
import { operationalOverview } from '../../features/dashboard/operations/operational-model';
import { createEnterpriseDemo } from '../data/demo-enterprise-data';
import { applyProjectCommand, ProjectCommand, restoreProjects } from './project-management.model';

describe('Project management repository rules', () => {
  const seed = createEnterpriseDemo('2026-11-30');
  const source = seed.projects[0];
  const input = { ...source, name: 'Portfolio update', code: 'NX-P6', start: '2026-11-01', target: '2026-12-15' };
  let sequence: number;
  const apply = (command: ProjectCommand, data = seed, role: 'administrator' | 'project-manager' | 'team-member' = 'administrator') =>
    applyProjectCommand(data, command, { role, actor: 'Demo User', timestamp: '2026-11-30T00:00:00.000Z', makeId: () => String(++sequence) });
  beforeEach(() => { sequence = 1000; });

  it('creates stable linked records and appends actor and timestamp without modifying the seed', () => {
    const { data, id } = apply({ type: 'create', input, milestones: [{ title: 'Kickoff', target: input.start, memberId: source.managerId }] });
    expect(id).toBe('project-1001');
    expect(data.projects.find(item => item.id === id)?.status).toBe('planned');
    expect(data.milestones.find(item => item.projectId === id)?.status).toBe('overdue');
    expect(data.activity.at(-1)).toEqual(jasmine.objectContaining({ demoActor: 'Demo User', timestamp: '2026-11-30T00:00:00.000Z', entity: { type: 'project', id } }));
    expect(seed.projects.some(item => item.id === id)).toBeFalse();
    expect(() => apply({ type: 'create', input, milestones: [] }, data)).toThrowError(/code already exists/);
  });

  it('rejects invalid schedules, whitespace-only names, unknown team members and unauthorized changes', () => {
    for (const invalid of [{ ...input, name: '  ' }, { ...input, target: '2026-02-30' }, { ...input, memberIds: ['removed'] }]) {
      expect(() => apply({ type: 'create', input: invalid, milestones: [] })).toThrow();
    }
    expect(() => apply({ type: 'create', input, milestones: [] }, seed, 'team-member')).toThrowError(/read-only/);
    expect(() => apply({ type: 'edit', id: source.id, input: { ...source, memberIds: [] } })).toThrowError(/referenced/);
  });

  it('duplicates configuration without copying dependent work or actual costs', () => {
    const { data, id } = apply({ type: 'duplicate', id: source.id });
    expect(data.projects.find(item => item.id === id)).toEqual(jasmine.objectContaining({ status: 'planned', actualCost: 0, progress: 0, budget: source.budget }));
    expect([...data.milestones, ...data.tasks, ...data.allocations].some(item => item.projectId === id)).toBeFalse();
  });

  it('handles lifecycle, archive and restore while keeping dependency-protected records', () => {
    const draft = apply({ type: 'create', input, milestones: [] });
    const id = draft.id;
    const active = apply({ type: 'state', id, status: 'active' }, draft.data);
    const done = apply({ type: 'state', id, status: 'completed' }, active.data);
    expect(done.data.projects.find(item => item.id === id)?.completed).toBe('2026-11-30');
    const archived = apply({ type: 'archive', id }, done.data);
    expect(() => apply({ type: 'state', id, status: 'active' }, archived.data)).toThrowError(/Restore/);
    const restored = apply({ type: 'restore', id }, archived.data);
    expect(restored.data.projects.find(item => item.id === id)?.status).toBe('completed');
    expect(() => apply({ type: 'delete', id }, restored.data, 'project-manager')).toThrowError(/administrators/);
    expect(() => apply({ type: 'delete', id: source.id })).toThrowError(/still reference/);
    expect(apply({ type: 'delete', id }, restored.data).data.projects.some(item => item.id === id)).toBeFalse();
  });

  it('propagates scoped project and milestone changes to executive and operational selectors', () => {
    const draft = apply({ type: 'create', input, milestones: [{ title: 'Release', target: '2026-12-07', memberId: source.managerId }] });
    const id = draft.id;
    let data = apply({ type: 'edit', id, input: { ...input, name: 'Updated release' } }, draft.data).data;
    data = apply({ type: 'state', id, status: 'active' }, data).data;
    data = apply({ type: 'finance', id, budget: 200, actualCost: 250 }, data).data;
    const scope = projectScope(currentDashboardData(data), { projectId: id });
    const executive = executiveOverview(scope);
    const operational = operationalOverview(scope, executive.metrics.workload);
    expect(executive.featured[0].project.name).toBe('Updated release');
    expect(executive.finance.variance).toBe(-50);
    expect(operational.deadlines.some(item => item.title === 'Release')).toBeTrue();
    expect(operational.activity.some(item => item.projectId === id && item.actor === 'Demo User')).toBeTrue();
    const archived = currentDashboardData(apply({ type: 'archive', id }, data).data);
    expect(normalizeScope({ projectId: id }, archived)).toEqual({});
    expect(archived.milestones.some(item => item.projectId === id)).toBeFalse();
    expect(archived.activity.some(item => item.entity.type === 'project' && item.entity.id === id)).toBeFalse();
  });

  it('updates milestones, manual risks and financials and restores only valid snapshots', () => {
    const draft = apply({ type: 'create', input, milestones: [] });
    const id = draft.id;
    let data = apply({ type: 'milestone', id, input: { title: 'Review', target: input.start, memberId: source.managerId } }, draft.data).data;
    const milestone = data.milestones.find(item => item.projectId === id)!;
    data = apply({ type: 'milestone-state', id, recordId: milestone.id, complete: true }, data).data;
    data = apply({ type: 'risk', id, input: { title: 'Delay', description: 'Dependencies pending', mitigation: '', severity: 'high' } }, data).data;
    const risk = data.risks!.find(item => item.projectId === id)!;
    data = apply({ type: 'risk-state', id, recordId: risk.id, status: 'resolved' }, data).data;
    data = apply({ type: 'finance', id, actualCost: 190, budget: 200 }, data).data;
    const saved = { projects: data.projects, milestones: data.milestones, risks: data.risks, events: data.activity.filter(item => item.entity.type === 'project') };
    const restored = restoreProjects(seed, saved);
    expect(restored?.milestones.find(item => item.id === milestone.id)?.status).toBe('completed');
    expect(restored?.risks?.find(item => item.id === risk.id)?.status).toBe('resolved');
    expect(restored?.projects.find(item => item.id === id)?.actualCost).toBe(190);
    expect(restoreProjects(seed, { ...saved, projects: saved.projects.slice(1) })).toBeUndefined();
  });
});

