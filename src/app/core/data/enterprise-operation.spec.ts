import { createEnterpriseDemo } from './demo-enterprise-data';
import { EnterpriseOperationRequest, prepareEnterpriseOperation } from './enterprise-operation';
import { restoreEnterprise } from './enterprise-persistence';

describe('In-process enterprise operations', () => {
  const data = createEnterpriseDemo('2026-12-03');
  const project = data.projects.find(item => item.status === 'active')!;
  const task = data.tasks.find(item => item.projectId === project.id)!;
  const actor: EnterpriseOperationRequest['actor'] = {
    role: 'administrator', actor: 'Demo admin', identity: 'admin@example.com',
    timestamp: '2026-12-03T12:00:00Z', makeId: () => 'operation-test'
  };

  it('returns a prepared schema 3 payload without mutating the source snapshot', () => {
    const result = prepareEnterpriseOperation({ data, seed: data, actor,
      command: { type: 'task-comment', id: task.id, text: 'A fictional review note.' } });
    expect(result.kind).toBe('prepared');
    if (result.kind !== 'prepared') { return; }
    const restored = restoreEnterprise({ version: 3, seedDay: data.asOf, ...result.payload });
    expect(restored?.data.tasks.find(item => item.id === task.id)?.comments?.[0].text).toBe('A fictional review note.');
    expect(data.tasks.find(item => item.id === task.id)?.comments).toBeUndefined();
  });

  it('returns typed role rejections and avoids writes for unchanged commands', () => {
    const command = { type: 'task-move', id: task.id, status: task.status } as const;
    const rejected = prepareEnterpriseOperation({ data, seed: data, command, actor: { ...actor, role: 'team-member' } });
    expect(rejected.kind).toBe('rejected');
    if (rejected.kind === 'rejected') { expect(rejected.error.code).toBe('operation-rejected'); }
    expect(prepareEnterpriseOperation({ data, seed: data, actor, command })).toEqual({ kind: 'unchanged', id: task.id });
  });
});
