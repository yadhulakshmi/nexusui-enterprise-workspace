import { createEnterpriseDemo } from '../data/demo-enterprise-data';
import { enterprisePayload, restoreEnterprise } from '../data/enterprise-persistence';
import { currentDashboardData, projectScope } from '../../features/dashboard/filters/dashboard-scope';
import { executiveOverview } from '../../features/dashboard/executive-model';
import { operationalOverview } from '../../features/dashboard/operations/operational-model';
import { DemoRole } from './auth.model';
import { applyProjectCommand } from './project-management.model';
import { applyTaskCommand, blockers, scheduleConflicts, TaskCommand, TaskInput, validateTaskState } from './task-management.model';

describe('Enterprise task and scheduling rules', () => {
  const seed = createEnterpriseDemo('2026-11-30');
  const project = seed.projects.find(item => item.status === 'active')!;
  const timestamp = '2026-11-30T18:00:00.000Z';
  const input: TaskInput = { projectId: project.id, title: 'Release checklist', description: 'Coordinate the launch.', assigneeId: project.managerId,
    priority: 'urgent', start: '2026-11-30', due: '2026-12-02', estimatedHours: 2, tags: ['release'], dependencyIds: [] };
  let counter: number;
  const actor = (role: DemoRole = 'administrator', identity = 'admin@example.com') =>
    ({ role, actor: 'Demo lead', identity, timestamp, makeId: () => String(++counter) });
  const run = (command: TaskCommand, data = seed, role?: DemoRole, identity?: string) => {
    const result = applyTaskCommand(data, command, actor(role, identity));
    validateTaskState(result.data);
    return result;
  };
  const create = (data = seed, change: Partial<TaskInput> = {}) => run({ type: 'task-create', input: { ...input, ...change } }, data);
  beforeEach(() => { counter = 300; });

  it('preserves phase 6 projects, milestones, finance and IDs while initializing version 2 fields', () => {
    const original = applyProjectCommand(seed, { type: 'create', input: { ...project, code: 'P7-MIGRATION', budget: 120 }, milestones: [] }, actor());
    const archived = applyProjectCommand(original.data, { type: 'archive', id: original.id }, actor());
    const { projects, milestones, risks, events } = enterprisePayload(archived.data);
    const migrated = restoreEnterprise({ version: 1, seedDay: seed.asOf, projects, milestones, risks, events });
    expect(migrated?.data.projects.find(item => item.id === original.id)).toEqual(jasmine.objectContaining({ archived: true, budget: 120 }));
    expect(migrated?.data.tasks.map(item => item.id)).toEqual(seed.tasks.map(item => item.id));
    const raw = { version: 2, seedDay: seed.asOf, ...enterprisePayload(migrated!.data) };
    expect(restoreEnterprise(raw)?.data.projects).toEqual(migrated?.data.projects);
    expect(restoreEnterprise({ ...raw, version: 99 })).toBeUndefined();
    expect(restoreEnterprise({ ...raw, tasks: [null] })).toBeUndefined();
  });

  it('creates a task and its initial checklist in the same change', () => {
    const draft = run({ type: 'task-create', input, status: 'active', checklist: [' Review scope ', 'Confirm date'] });
    const task = draft.data.tasks.find(item => item.id === draft.id);
    expect(task?.status).toBe('active');
    expect(task?.checklist?.map(item => item.title)).toEqual(['Review scope', 'Confirm date']);
    expect(new Set(task?.checklist?.map(item => item.id)).size).toBe(2);
    expect(() => run({ type: 'task-create', input, status: 'completed' })).toThrowError(/open starting status/);
    expect(() => run({ type: 'task-create', input, checklist: ['   '] })).toThrowError(/initial checklist/);
  });

  it('creates and edits tasks immutably and rejects out-of-project assignees and read-only roles', () => {
    validateTaskState(seed);
    const draft = create();
    const updated = run({ type: 'task-edit', id: draft.id, input: { ...input, priority: 'high', due: '2026-12-05' } }, draft.data);
    expect(updated.data.tasks.find(item => item.id === draft.id)?.due).toBe('2026-12-05');
    expect(seed.tasks.some(item => item.id === draft.id)).toBeFalse();
    expect(() => create(seed, { assigneeId: seed.members.find(item => !project.memberIds.includes(item.id))!.id })).toThrowError(/eligible assignee/);
    expect(() => run({ type: 'task-create', input }, seed, 'team-member')).toThrowError(/read-only/);
    expect(() => create(seed, { due: '2026-02-29' })).toThrowError(/valid UTC dates/);
  });

  it('rejects self, duplicate, circular and mixed dependency and parent relationships', () => {
    const a = create();
    const b = create(a.data, { parentId: a.id });
    expect(() => run({ type: 'task-edit', id: b.id, input: { ...input, parentId: a.id, dependencyIds: [b.id] } }, b.data)).toThrow();
    expect(() => run({ type: 'task-edit', id: b.id, input: { ...input, parentId: a.id, dependencyIds: [a.id, a.id] } }, b.data)).toThrowError(/unique predecessors/);
    expect(() => run({ type: 'task-edit', id: b.id, input: { ...input, parentId: a.id, dependencyIds: [a.id] } }, b.data)).toThrowError(/cycles/);
    expect(() => run({ type: 'task-edit', id: a.id, input: { ...input, parentId: b.id } }, b.data)).toThrowError(/cycles/);
  });

  it('enforces blockers and checklist completion and records reopening in UTC', () => {
    const a = create();
    const b = create(a.data, { dependencyIds: [a.id] });
    const child = b.data.tasks.find(item => item.id === b.id)!;
    expect(blockers(child, b.data.tasks).map(item => item.id)).toEqual([a.id]);
    expect(scheduleConflicts(child, b.data.tasks).map(item => item.id)).toEqual([a.id]);
    expect(() => run({ type: 'task-move', id: b.id, status: 'completed' }, b.data)).toThrowError(/Resolve predecessors/);
    const aDone = run({ type: 'task-move', id: a.id, status: 'completed' }, b.data);
    const withItem = run({ type: 'task-check', id: b.id, title: 'Get sign-off' }, aDone.data);
    expect(() => run({ type: 'task-move', id: b.id, status: 'completed' }, withItem.data)).toThrow();
    const item = withItem.data.tasks.find(task => task.id === b.id)!.checklist![0];
    const checked = run({ type: 'task-check', id: b.id, itemId: item.id, title: 'Record sign-off', done: true }, withItem.data);
    const completed = run({ type: 'task-move', id: b.id, status: 'completed' }, checked.data);
    expect(completed.data.tasks.find(task => task.id === b.id)?.completed).toBe(seed.asOf);
    expect(() => run({ type: 'task-move', id: a.id, status: 'active' }, completed.data)).toThrowError(/successor/);
    const reopened = run({ type: 'task-move', id: b.id, status: 'active' }, completed.data);
    expect(reopened.data.tasks.find(task => task.id === b.id)?.completed).toBeUndefined();
  });

  it('validates archive, restore, duplication and safe deletion rules', () => {
    const a = create();
    const b = create(a.data, { parentId: a.id });
    expect(() => run({ type: 'task-archive', id: a.id }, b.data)).toThrowError(/still references/);
    expect(() => run({ type: 'task-delete', id: a.id }, b.data)).toThrowError(/Protected/);
    const archived = run({ type: 'task-archive', id: b.id }, b.data);
    expect(currentDashboardData(archived.data).tasks.some(task => task.id === b.id)).toBeFalse();
    const restored = run({ type: 'task-restore', id: b.id }, archived.data);
    expect(restored.data.tasks.find(task => task.id === b.id)?.parentId).toBe(a.id);
    const duplicate = run({ type: 'task-duplicate', id: b.id }, restored.data);
    expect(duplicate.data.tasks.find(task => task.id === duplicate.id)).toEqual(jasmine.objectContaining({ status: 'planned', actualHours: 0, dependencyIds: [] }));
    expect(() => run({ type: 'task-delete', id: duplicate.id }, duplicate.data, 'project-manager')).toThrowError(/administrators/);
    const deleted = run({ type: 'task-delete', id: duplicate.id }, duplicate.data);
    expect(deleted.data.tasks.some(task => task.id === duplicate.id)).toBeFalse();
    const closed = seed.projects.find(item => item.status === 'completed')!;
    expect(() => create(seed, { projectId: closed.id, assigneeId: closed.managerId })).toThrowError(/Reopen or restore/);
  });

  it('enforces comment ownership and writes plain text with an audit event', () => {
    const a = create();
    const added = run({ type: 'task-comment', id: a.id, text: '<b>Demo note</b>' }, a.data);
    const comment = added.data.tasks.find(task => task.id === a.id)!.comments![0];
    expect(comment.text).toBe('<b>Demo note</b>');
    expect(() => run({ type: 'task-comment', id: a.id, commentId: comment.id, text: 'Overwrite' }, added.data,
      'project-manager', 'manager@example.com')).toThrowError(/Only the author/);
    const edit = run({ type: 'task-comment', id: a.id, commentId: comment.id, text: 'Updated' }, added.data);
    const repeat = run({ type: 'task-comment', id: a.id, commentId: comment.id, text: 'Updated' }, edit.data);
    expect(repeat.data).toBe(edit.data);
    const removed = run({ type: 'task-comment', id: a.id, commentId: comment.id, remove: true }, edit.data);
    expect(removed.data.tasks.find(task => task.id === a.id)?.comments).toEqual([]);
    expect(removed.data.activity.at(-1)?.category).toBe('task-comment');
  });

  it('reorders cards by stable visible anchors without changing hidden card order', () => {
    const a = create();
    const hidden = create(a.data);
    const b = create(hidden.data);
    const move = run({ type: 'task-move', id: b.id, status: 'planned', beforeId: a.id }, b.data);
    expect(move.data.tasks.filter(item => [a.id, hidden.id, b.id].includes(item.id)).map(item => item.id)).toEqual([b.id, a.id, hidden.id]);
    const active = run({ type: 'task-move', id: b.id, status: 'active' }, move.data);
    expect(active.data.tasks.find(item => item.id === b.id)?.status).toBe('active');
    const same = run({ type: 'task-move', id: b.id, status: 'active' }, active.data);
    expect(same.data).toBe(active.data);
  });

  it('blocks project completion until current tasks and milestones are resolved', () => {
    const closed = seed.projects.find(item => item.status === 'completed')!;
    const open = applyProjectCommand(seed, { type: 'state', id: closed.id, status: 'active' }, actor()).data;
    const draft = create(open, { projectId: closed.id, assigneeId: closed.managerId });
    expect(() => applyProjectCommand(draft.data, { type: 'state', id: closed.id, status: 'completed' }, actor())).toThrowError(/open tasks/);
    const archived = run({ type: 'task-archive', id: draft.id }, draft.data);
    expect(applyProjectCommand(archived.data, { type: 'state', id: closed.id, status: 'completed' }, actor()).data.projects
      .find(item => item.id === closed.id)?.status).toBe('completed');
  });

  it('validates and round-trips custom calendar entries with leap-day UTC dates', () => {
    const entry = { title: 'Checkpoint', description: '', start: '2028-02-29', end: '2028-03-01', startTime: '23:00', endTime: '01:00',
      projectId: project.id, category: 'Planning' as const };
    const saved = run({ type: 'calendar-save', input: entry });
    expect(restoreEnterprise({ version: 2, seedDay: seed.asOf, ...enterprisePayload(saved.data) })?.data.calendar?.[0]?.start).toBe(entry.start);
    expect(() => run({ type: 'calendar-save', input: { ...entry, end: entry.start } })).toThrowError(/chronological order/);
    expect(() => run({ type: 'calendar-delete', id: saved.id }, saved.data, 'project-manager')).toThrowError(/administrators/);
  });

  it('updates scoped project tasks, workload, deadlines and actor history from committed changes', () => {
    const draft = create();
    const scoped = projectScope(draft.data, { projectId: project.id });
    const overview = executiveOverview(scoped);
    const operational = operationalOverview(scoped, overview.metrics.workload);
    expect(operational.deadlines.some(item => item.id === 'task-' + draft.id)).toBeTrue();
    expect(operational.activity.some(item => item.entity.id === draft.id && item.actor === 'Demo lead')).toBeTrue();
    expect(operational.team.find(item => item.id === input.assigneeId)?.open).toBeGreaterThan(0);
  });
});

