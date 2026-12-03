import { DemoRole } from './auth.model';
import { Activity, Day, EnterpriseData, Milestone, Priority, Project, ProjectRisk, ProjectStatus, utcDay } from './enterprise-data.model';

export const projectStatuses: readonly ProjectStatus[] = ['planned', 'active', 'on-hold', 'completed'];
export const projectHealth = ['on-track', 'at-risk', 'delayed'] as const;
export const projectPriorities: readonly Priority[] = ['low', 'normal', 'high', 'urgent'];
export const riskStates = ['open', 'mitigated', 'resolved'] as const;
export const canManageProjects = (role: DemoRole): boolean => role === 'administrator' || role === 'project-manager';
export const projectPath = '/workspace/projects';
export type ProjectInput = Pick<Project, 'name' | 'description' | 'code' | 'departmentId' | 'managerId' | 'memberIds' |
  'health' | 'priority' | 'start' | 'target' | 'budget'>;
export type MilestoneInput = Pick<Milestone, 'title' | 'target' | 'memberId'>;
export type RiskInput = Pick<ProjectRisk, 'title' | 'description' | 'severity' | 'mitigation' | 'memberId'>;

export type ProjectCommand =
  | { type: 'create'; input: ProjectInput; milestones: readonly MilestoneInput[] }
  | { type: 'edit'; id: string; input: ProjectInput }
  | { type: 'duplicate'; id: string }
  | { type: 'state'; id: string; status: ProjectStatus }
  | { type: 'archive' | 'restore' | 'delete'; id: string }
  | { type: 'finance'; id: string; budget: number; actualCost: number }
  | { type: 'milestone'; id: string; recordId?: string; input: MilestoneInput }
  | { type: 'milestone-state'; id: string; recordId: string; complete: boolean }
  | { type: 'delete-milestone'; id: string; recordId: string }
  | { type: 'delete-risk'; id: string; recordId: string }
  | { type: 'risk'; id: string; recordId?: string; input: RiskInput }
  | { type: 'risk-state'; id: string; recordId: string; status: ProjectRisk['status'] };

interface MutationContext { role: DemoRole; actor: string; timestamp: string; makeId: () => string; }
export interface ProjectMutation { readonly data: EnterpriseData; readonly id: string; }

export const transitions: Readonly<Record<ProjectStatus, readonly ProjectStatus[]>> = {
  planned: ['active'], active: ['on-hold', 'completed'], 'on-hold': ['active'], completed: ['active']
};

function check(condition: unknown, message: string): asserts condition {
  if (!condition) { throw new Error(message); }
}

function text(value: unknown, min: number, max: number): value is string {
  return typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
}
export function validProjectDay(day: unknown): day is Day {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
}
function validStamp(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T.*Z$/.test(value) && Number.isFinite(Date.parse(value));
}
function money(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100_000_000 &&
    Math.abs(Math.round(value * 100) - value * 100) < 0.00001;
}

function projectInput(data: EnterpriseData, input: ProjectInput, id?: string): ProjectInput {
  check(text(input.name, 1, 100) && text(input.description, 1, 1200), 'Enter a name and description within their limits.');
  check(text(input.code, 2, 24) && /^[a-z0-9-]+$/i.test(input.code.trim()), 'Use a 2–24 character project code with letters, numbers or hyphens.');
  const code = input.code.trim().toUpperCase();
  check(!data.projects.some(item => item.id !== id && item.code.toUpperCase() === code), 'This project code already exists.');
  check(data.departments.some(item => item.id === input.departmentId), 'Choose a valid department.');
  check(data.members.some(item => item.id === input.managerId && item.departmentId === input.departmentId),
    'Choose a project manager from the project department.');
  check(Array.isArray(input.memberIds) && input.memberIds.every(id => data.members.some(item => item.id === id)), 'Choose existing team members.');
  check(projectHealth.includes(input.health) && projectPriorities.includes(input.priority), 'Choose a valid health and priority.');
  check(validProjectDay(input.start) && validProjectDay(input.target) && input.start <= input.target, 'Target must be on or after a valid start date.');
  check(money(input.budget), 'Budget must be nonnegative USD with at most two decimals, up to $100 million.');
  const memberIds = [...new Set([input.managerId, ...input.memberIds])];
  const required = [
    ...data.tasks.filter(item => item.projectId === id).map(item => item.assigneeId),
    ...data.allocations.filter(item => item.projectId === id).map(item => item.memberId),
    ...data.milestones.filter(item => item.projectId === id).map(item => item.memberId),
    ...(data.risks ?? []).filter(item => item.projectId === id).map(item => item.memberId)
  ];
  check(required.every(member => !member || memberIds.includes(member)), 'Keep members referenced by tasks, allocations, milestones or risks.');
  return { name: input.name.trim(), description: input.description.trim(), code, departmentId: input.departmentId,
    managerId: input.managerId, memberIds, health: input.health, priority: input.priority, start: input.start, target: input.target, budget: input.budget };
}

export function projectDeletionReason(data: EnterpriseData, id: string): string | undefined {
  if (!data.projects.some(item => item.id === id)) { return 'Project not found.'; }
  return [...data.tasks, ...data.milestones, ...data.allocations, ...(data.risks ?? []), ...(data.calendar ?? [])].some(item => item.projectId === id)
    ? 'Tasks, milestones, allocations, risks or events still reference this project. Archive it to retain its history.' : undefined;
}

export function milestoneInput(project: Project, input: MilestoneInput): MilestoneInput {
  check(text(input.title, 1, 120), 'Enter a milestone title within 120 characters.');
  check(validProjectDay(input.target) && input.target >= project.start && input.target <= project.target,
    'Choose a milestone target within the project schedule.');
  check(project.memberIds.includes(input.memberId), 'Choose an assigned member to own the milestone.');
  return { title: input.title.trim(), target: input.target, memberId: input.memberId };
}

function riskInput(project: Project, input: RiskInput): RiskInput {
  check(text(input.title, 1, 120) && text(input.description, 1, 1200) && text(input.mitigation, 0, 1200), 'Enter risk details within their limits.');
  check(projectPriorities.includes(input.severity), 'Choose a valid risk severity.');
  check(!input.memberId || project.memberIds.includes(input.memberId), 'Choose an assigned risk owner.');
  return { title: input.title.trim(), description: input.description.trim(), mitigation: input.mitigation.trim(), severity: input.severity,
    memberId: input.memberId || undefined };
}

export function withProjectMembership(data: EnterpriseData): EnterpriseData {
  const memberships = new Map<string, string[]>();
  for (const project of data.projects) {
    for (const id of project.memberIds) {
      const list = memberships.get(id) ?? [];
      list.push(project.id);
      memberships.set(id, list);
    }
  }
  return { ...data, members: data.members.map(member => ({ ...member, projectIds: memberships.get(member.id) ?? [] })) };
}

export function applyProjectCommand(data: EnterpriseData, command: ProjectCommand, context: MutationContext): ProjectMutation {
  check(canManageProjects(context.role), 'Your demo role has read-only project access.');
  const today = utcDay(new Date(context.timestamp));
  const id = 'id' in command ? command.id : '';
  const original = data.projects.find(item => item.id === id);
  if (command.type !== 'create') { check(original, 'Project not found.'); }
  if (original?.archived && !['restore', 'delete', 'duplicate'].includes(command.type)) {
    throw new Error('Restore this archived project before changing it.');
  }
  let project = original!;
  let projects = data.projects;
  let milestones = data.milestones;
  let risks = data.risks ?? [];
  let activity = data.activity;
  let category: Activity['category'] = 'project';
  let description = '';
  const fresh = (prefix: string): string => {
    const generated = prefix + '-' + context.makeId();
    check(![...data.projects, ...data.milestones, ...risks, ...activity].some(item => item.id === generated), 'A record ID collided. Try again.');
    return generated;
  };
  const stamp = context.timestamp;
  switch (command.type) {
    case 'create':
    case 'duplicate': {
      const key = fresh('project');
      const input = command.type === 'create' ? command.input : {
        ...project, name: project.name.slice(0, 95) + ' copy', code: 'NX-' + key.slice(-16)
      };
      check(data.departments.some(item => item.id === input.departmentId && !item.archived) &&
        data.members.some(item => item.id === input.managerId && item.active), 'Choose a current department and active manager.');
      project = { ...projectInput(data, input), id: key, status: 'planned', progress: 0, actualCost: 0,
        createdAt: stamp, updatedAt: stamp, tags: [] };
      const draft = command.type === 'create' ? command.milestones : [];
      const added = draft.map(item => {
        const input = milestoneInput(project, item);
        return { ...input, id: fresh('milestone'), projectId: project.id,
          status: input.target < today ? 'overdue' as const : 'upcoming' as const, progress: 0 };
      });
      check(new Set(added.map(item => item.id)).size === added.length, 'Milestone IDs collided. Try again.');
      milestones = [...milestones, ...added];
      projects = [...projects, project];
      description = command.type === 'create' ? 'Project created.' : 'Project configuration duplicated.';
      break;
    }
    case 'edit': {
      check(data.departments.some(item => item.id === command.input.departmentId && !item.archived) &&
        data.members.some(item => item.id === command.input.managerId && item.active), 'Choose a current department and active manager.');
      const input = projectInput(data, command.input, id);
      check(!project.completed || project.completed >= input.start, 'Start cannot follow the recorded completion date.');
      check(milestones.every(item => item.projectId !== id || (item.target >= input.start && item.target <= input.target &&
        (!item.completed || item.completed >= input.start))), 'Keep existing milestone targets and completion dates within the project start and target rules.');
      check(input.memberIds.every(memberId => project.memberIds.includes(memberId) || data.members.some(item => item.id === memberId && item.active)),
        'Choose active members for new project assignments.');
      const teamChanged = project.managerId !== input.managerId || [...project.memberIds].sort().join() !== [...input.memberIds].sort().join();
      category = teamChanged ? 'team' : project.budget !== input.budget ? 'financial' : 'project';
      description = teamChanged ? 'Project ownership or team updated.' : category === 'financial' ? 'Project budget updated.' : 'Project details updated.';
      project = { ...project, ...input };
      break;
    }
    case 'state': {
      check(transitions[project.status].includes(command.status), 'This lifecycle transition is not available.');
      if (command.status === 'active') {
        check(data.departments.some(item => item.id === project.departmentId && !item.archived) &&
          data.members.some(item => item.id === project.managerId && item.active), 'Choose a current department and active manager before starting or reopening.');
      }
      if (command.status === 'completed') {
        check(today >= project.start, 'Completion cannot precede the project start.');
        check(!data.tasks.some(item => item.projectId === id && !item.archived && item.status !== 'completed') &&
          !milestones.some(item => item.projectId === id && item.status !== 'completed'), 'Complete or resolve all open tasks and milestones before closing the project.');
      }
      project = { ...project, status: command.status, completed: command.status === 'completed' ? today : undefined,
        progress: command.status === 'completed' ? 100 : project.progress };
      category = 'lifecycle';
      description = 'Project moved to ' + command.status + '.';
      break;
    }
    case 'archive':
    case 'restore':
      check(!!project.archived !== (command.type === 'archive'), 'Project is already in this archive state.');
      project = { ...project, archived: command.type === 'archive' };
      category = 'lifecycle';
      description = command.type === 'archive' ? 'Project archived.' : 'Project restored.';
      break;
    case 'delete':
      check(context.role === 'administrator', 'Only demo administrators can permanently delete projects.');
      check(!projectDeletionReason(data, id), projectDeletionReason(data, id) ?? '');
      return { id, data: withProjectMembership({ ...data, projects: projects.filter(item => item.id !== id),
        activity: activity.filter(item => item.entity.type !== 'project' || item.entity.id !== id) }) };
    case 'finance':
      check(money(command.budget) && money(command.actualCost), 'Enter nonnegative USD amounts with at most two decimals, up to $100 million.');
      project = { ...project, budget: command.budget, actualCost: command.actualCost };
      category = 'financial'; description = 'Project financial figures updated.';
      break;
    case 'milestone':
    case 'milestone-state':
    case 'delete-milestone': {
      const previous = milestones.find(item => item.id === command.recordId && item.projectId === id);
      check((command.type === 'milestone' && !command.recordId) || previous, 'Milestone not found.');
      if (command.type === 'delete-milestone') {
        check(previous!.status !== 'completed', 'Reopen a completed milestone before deleting it.');
        milestones = milestones.filter(item => item !== previous);
        description = 'Milestone removed.';
      } else if (command.type === 'milestone-state') {
        check(project.status !== 'completed', 'Reopen the project before changing milestone completion.');
        check(command.complete !== (previous!.status === 'completed'), 'Milestone is already in this state.');
        check(!command.complete || today >= project.start, 'Completion cannot precede the project start.');
        milestones = milestones.map(item => item === previous ? { ...item,
          completed: command.complete ? today : undefined, progress: command.complete ? 100 : 0,
          status: command.complete ? 'completed' : item.target < today ? 'overdue' : 'upcoming' } : item);
        description = command.complete ? 'Milestone completed.' : 'Milestone reopened.';
      } else {
        check(previous || project.status !== 'completed', 'Reopen the project to add an open milestone.');
        const input = milestoneInput(project, command.input);
        const changed: Milestone = { ...input, id: previous?.id ?? fresh('milestone'), projectId: id,
          completed: previous?.completed, progress: previous?.progress ?? 0,
          status: previous?.status === 'completed' ? 'completed' : input.target < today ? 'overdue' : 'upcoming' };
        milestones = previous ? milestones.map(item => item === previous ? changed : item) : [...milestones, changed];
        description = previous ? 'Milestone edited.' : 'Milestone created.';
      }
      category = 'milestone';
      break;
    }
    case 'risk':
    case 'risk-state':
    case 'delete-risk': {
      const previous = risks.find(item => item.id === command.recordId && item.projectId === id);
      check((command.type === 'risk' && !command.recordId) || previous, 'Risk not found.');
      if (command.type === 'delete-risk') {
        risks = risks.filter(item => item !== previous);
        description = 'Risk removed.';
      } else if (command.type === 'risk-state') {
        check(riskStates.includes(command.status) && previous!.status !== command.status, 'Choose a different valid risk status.');
        risks = risks.map(item => item === previous ? { ...item, status: command.status, updatedAt: stamp } : item);
        description = 'Risk moved to ' + command.status + '.';
      } else {
        const input = riskInput(project, command.input);
        const changed: ProjectRisk = { ...input, id: previous?.id ?? fresh('risk'), projectId: id,
          status: previous?.status ?? 'open', createdAt: previous?.createdAt ?? stamp, updatedAt: stamp };
        risks = previous ? risks.map(item => item === previous ? changed : item) : [...risks, changed];
        description = previous ? 'Risk edited.' : 'Risk recorded.';
      }
      category = 'risk';
      break;
    }
  }
  projects = projects.map(item => item.id === project.id ? { ...project, updatedAt: stamp } : item);
  activity = [...activity, { id: fresh('event'), category, entity: { type: 'project', id: project.id },
    actorId: '', demoActor: context.actor, description, timestamp: stamp }];
  return { id: project.id, data: withProjectMembership({ ...data, projects, milestones, risks, activity }) };
}

export function restoreProjects(seed: EnterpriseData, value: unknown): EnterpriseData | undefined {
  try {
    check(value && typeof value === 'object', 'Invalid state.');
    const saved = value as Pick<EnterpriseData, 'projects' | 'milestones' | 'risks'> & { events: Activity[] };
    const risks = saved.risks;
    check(Array.isArray(saved.projects) && Array.isArray(saved.milestones) && Array.isArray(risks) && Array.isArray(saved.events),
      'Invalid collections.');
    check(saved.projects.length <= 500 && saved.milestones.length <= 5000 && risks.length <= 5000 && saved.events.length <= 20000, 'Storage limit exceeded.');
    for (const group of [saved.projects, saved.milestones, risks, saved.events]) {
      check(group.every(item => item && text(item.id, 1, 100)) && new Set(group.map(item => item.id)).size === group.length, 'Invalid IDs.');
    }
    const data = { ...seed, projects: saved.projects, milestones: saved.milestones, risks, activity: [...seed.activity, ...saved.events] };
    for (const project of data.projects) {
      const normalized = projectInput(data, project, project.id);
      check(normalized.memberIds.length === project.memberIds.length && project.memberIds.includes(project.managerId), 'Invalid team.');
      check(projectStatuses.includes(project.status) && money(project.actualCost) && Number.isFinite(project.progress) &&
        project.progress >= 0 && project.progress <= 100 && validStamp(project.createdAt) && validStamp(project.updatedAt) &&
        Array.isArray(project.tags) && project.tags.every((tag: unknown) => text(tag, 0, 100)) &&
        (project.archived === undefined || typeof project.archived === 'boolean'), 'Invalid project fields.');
      check(project.status === 'completed' ? validProjectDay(project.completed) && project.completed >= project.start : !project.completed,
        'Invalid completion.');
    }
    const lookup = new Map(data.projects.map(item => [item.id, item]));
    check([...seed.tasks, ...seed.allocations].every(item => lookup.has(item.projectId)), 'Missing project references.');
    for (const milestone of data.milestones) {
      const project = lookup.get(milestone.projectId);
      check(project, 'Missing milestone project.');
      milestoneInput(project, milestone);
      check(['upcoming', 'overdue', 'completed'].includes(milestone.status) && Number.isFinite(milestone.progress) &&
        milestone.progress >= 0 && milestone.progress <= 100 && (milestone.status === 'completed'
          ? validProjectDay(milestone.completed) && milestone.completed >= project.start : !milestone.completed), 'Invalid milestone.');
    }
    for (const risk of risks) {
      const project = lookup.get(risk.projectId);
      check(project, 'Missing risk project.');
      riskInput(project, risk);
      check(riskStates.includes(risk.status) && validStamp(risk.createdAt) && validStamp(risk.updatedAt), 'Invalid risk.');
    }
    check(saved.events.every(event => event.entity?.type === 'project' && lookup.has(event.entity.id) &&
      ['project', 'lifecycle', 'team', 'milestone', 'risk', 'financial'].includes(event.category) &&
      text(event.description, 1, 200) && text(event.demoActor, 1, 100) && validStamp(event.timestamp)), 'Invalid activity.');
    return withProjectMembership(data);
  } catch { return undefined; }
}
