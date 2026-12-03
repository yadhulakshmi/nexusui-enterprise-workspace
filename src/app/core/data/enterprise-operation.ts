import { DemoRole } from '../models/auth.model';
import { EnterpriseData } from '../models/enterprise-data.model';
import { applyPeopleCommand, validatePeople } from '../models/people-operations';
import { PeopleCommand } from '../models/people.model';
import { applyProjectCommand, ProjectCommand, restoreProjects } from '../models/project-management.model';
import { applyTaskCommand, TaskCommand, validateTaskState } from '../models/task-management.model';
import { enterprisePayload } from './enterprise-persistence';

export type EnterpriseCommand = ProjectCommand | TaskCommand | PeopleCommand;
export type EnterpriseFailureCode = 'workspace-unavailable' | 'operation-rejected' | 'invalid-state' | 'storage-write-failed';

export class EnterpriseOperationError extends Error {
  constructor(readonly code: EnterpriseFailureCode, message: string) {
    super(message);
    this.name = 'EnterpriseOperationError';
  }
}

export interface EnterpriseOperationRequest {
  readonly command: EnterpriseCommand;
  readonly data: EnterpriseData;
  readonly seed: EnterpriseData;
  readonly actor: { role: DemoRole; actor: string; identity: string; timestamp: string; makeId: () => string };
}

export type EnterpriseOperationResult =
  | { kind: 'unchanged'; id: string }
  | { kind: 'prepared'; id: string; data: EnterpriseData; payload: ReturnType<typeof enterprisePayload> }
  | { kind: 'rejected'; error: EnterpriseOperationError };

function peopleCommand(command: EnterpriseCommand): command is PeopleCommand {
  return command.type.startsWith('people-');
}
function projectCommand(command: Exclude<EnterpriseCommand, PeopleCommand>): command is ProjectCommand {
  return !/^(task|calendar)-/.test(command.type);
}

export function prepareEnterpriseOperation(request: EnterpriseOperationRequest): EnterpriseOperationResult {
  const { command, data, seed, actor } = request;
  let mutation: { id: string; data: EnterpriseData };
  try {
    mutation = peopleCommand(command) ? applyPeopleCommand(data, command, actor) :
      projectCommand(command) ? applyProjectCommand(data, command, actor) : applyTaskCommand(data, command, actor);
  } catch (error) {
    return { kind: 'rejected', error: new EnterpriseOperationError('operation-rejected',
      error instanceof Error ? error.message : 'The operation was rejected.') };
  }
  if (mutation.data === data) { return { kind: 'unchanged', id: mutation.id }; }
  const candidate = mutation.data;
  try {
    validateTaskState(candidate);
    validatePeople(candidate);
    const payload = enterprisePayload(candidate);
    if (payload.taskEvents.length > 20000) { throw new Error('The local task activity limit has been reached.'); }
    if (!restoreProjects({ ...seed, tasks: candidate.tasks, members: candidate.members, departments: candidate.departments,
      allocations: candidate.allocations }, payload)) { throw new Error('The change would invalidate project relationships.'); }
    return { kind: 'prepared', id: mutation.id, data: candidate, payload };
  } catch (error) {
    return { kind: 'rejected', error: new EnterpriseOperationError('invalid-state',
      error instanceof Error ? error.message : 'The proposed workspace state is invalid.') };
  }
}
