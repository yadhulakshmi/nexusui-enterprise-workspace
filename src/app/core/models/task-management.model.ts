import { DemoRole } from './auth.model';
import { Activity, CalendarEntry, EnterpriseData, Task, TaskStatus, utcDay } from './enterprise-data.model';
import { canManageProjects, projectPriorities, validProjectDay } from './project-management.model';

export const taskPath = '/workspace/tasks';
export const taskStatuses: readonly TaskStatus[] = ['planned', 'active', 'blocked', 'completed'];
export const taskTransitions: Readonly<Record<TaskStatus, readonly TaskStatus[]>> = {
  planned: ['active', 'blocked', 'completed'], active: ['planned', 'blocked', 'completed'],
  blocked: ['planned', 'active', 'completed'], completed: ['active']
};
export const calendarCategories = ['Review', 'Meeting', 'Planning', 'Reminder', 'Other'] as const;
export type TaskInput = Pick<Task, 'projectId' | 'title' | 'description' | 'assigneeId' | 'priority' | 'start' | 'due' | 'estimatedHours' | 'tags' | 'parentId' | 'dependencyIds'>;
export type CalendarInput = Omit<CalendarEntry, 'id' | 'creator'>;
export type TaskCommand =
  | { type: 'task-create'; input: TaskInput; status?: TaskStatus; checklist?: readonly string[] }
  | { type: 'task-edit'; id: string; input: TaskInput }
  | { type: 'task-duplicate' | 'task-archive' | 'task-restore' | 'task-delete'; id: string }
  | { type: 'task-move'; id: string; status: TaskStatus; beforeId?: string; toEnd?: boolean }
  | { type: 'task-check'; id: string; itemId?: string; title?: string; done?: boolean; remove?: boolean }
  | { type: 'task-comment'; id: string; text?: string; commentId?: string; remove?: boolean }
  | { type: 'calendar-save'; id?: string; input: CalendarInput }
  | { type: 'calendar-delete'; id: string };

interface Actor { role: DemoRole; actor: string; identity: string; timestamp: string; makeId: () => string; }
function requireValue(value: unknown, message: string): asserts value {
  if (!value) { throw new Error(message); }
}
const text = (value: unknown, min: number, max: number): value is string =>
  typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
const hours = (value: unknown): boolean => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10000;
const stamp = (value: unknown): boolean => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
const time = (value: unknown): boolean => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
export function scheduleDay(day: unknown): day is string {
  return validProjectDay(day) && day >= '1900-01-01' && day <= '2399-12-31';
}
export function blockers(task: Task, tasks: readonly Task[]): readonly Task[] {
  return tasks.filter(item => task.dependencyIds.includes(item.id) && item.status !== 'completed');
}
export function scheduleConflicts(task: Task, tasks: readonly Task[]): readonly Task[] {
  return tasks.filter(item => task.dependencyIds.includes(item.id) && item.due > task.start);
}
export function calendarInput(data: EnterpriseData, input: CalendarInput): CalendarInput {
  requireValue(text(input.title, 1, 100) && text(input.description, 0, 1000), 'Enter a title and a description within their limits.');
  requireValue(scheduleDay(input.start) && scheduleDay(input.end) && input.start <= input.end, 'Enter a valid UTC date range in years 1900–2399.');
  requireValue((!input.startTime && !input.endTime) || (time(input.startTime) && time(input.endTime) &&
    (input.start < input.end || input.startTime! < input.endTime!)), 'Enter both UTC times in chronological order.');
  requireValue(calendarCategories.includes(input.category) &&
    (input.projectId === undefined || (typeof input.projectId === 'string' && data.projects.some(item => item.id === input.projectId))), 'Choose a valid calendar category and project.');
  return { ...input, title: input.title.trim(), description: input.description.trim() };
}

function taskInput(data: EnterpriseData, input: TaskInput, previousAssignee?: string): TaskInput {
  const project = data.projects.find(item => item.id === input.projectId);
  requireValue(project && typeof input.assigneeId === 'string' && (!input.assigneeId || (project.memberIds.includes(input.assigneeId) &&
    data.members.some(member => member.id === input.assigneeId && (member.active || previousAssignee === member.id)))), 'Choose an existing project and an eligible assignee.');
  requireValue(text(input.title, 1, 120) && text(input.description, 1, 1600), 'Enter a title and description within their limits.');
  requireValue(scheduleDay(input.start) && scheduleDay(input.due) && input.start <= input.due, 'Enter valid UTC dates in chronological order in years 1900–2399.');
  requireValue(projectPriorities.includes(input.priority) && hours(input.estimatedHours), 'Choose a valid priority and estimate.');
  requireValue(Array.isArray(input.tags) && input.tags.length <= 10 && input.tags.every(tag => text(tag, 1, 30)) &&
    new Set(input.tags.map(tag => tag.trim().toLowerCase())).size === input.tags.length, 'Use up to ten unique labels, each at most 30 characters.');
  requireValue(Array.isArray(input.dependencyIds) && new Set(input.dependencyIds).size === input.dependencyIds.length, 'Choose unique predecessors.');
  return { projectId: input.projectId, title: input.title.trim(), description: input.description.trim(), assigneeId: input.assigneeId,
    priority: input.priority, start: input.start, due: input.due, estimatedHours: input.estimatedHours,
    tags: input.tags.map(tag => tag.trim()), parentId: input.parentId || undefined, dependencyIds: input.dependencyIds };
}

function acyclic(tasks: readonly Task[], edges: (task: Task) => readonly string[]): void {
  const indegree = new Map(tasks.map(task => [task.id, edges(task).length]));
  const followers = new Map<string, string[]>();
  for (const task of tasks) {
    for (const id of edges(task)) {
      const next = followers.get(id) ?? [];
      next.push(task.id);
      followers.set(id, next);
    }
  }
  const queue = tasks.filter(task => indegree.get(task.id) === 0).map(task => task.id);
  for (let index = 0; index < queue.length; index++) {
    for (const follower of followers.get(queue[index]) ?? []) {
      const count = indegree.get(follower)! - 1;
      indegree.set(follower, count);
      if (!count) { queue.push(follower); }
    }
  }
  requireValue(queue.length === tasks.length, 'Task relationships cannot contain cycles.');
}

export function validateTaskState(data: EnterpriseData): void {
  requireValue(Array.isArray(data.tasks) && data.tasks.length <= 5000, 'Invalid task collection.');
  const indexed = new Map(data.tasks.map(task => [task.id, task]));
  requireValue(indexed.size === data.tasks.length, 'Task IDs must be unique.');
  const related = (task: Task, id: string): boolean => {
    const other = indexed.get(id);
    return !!other && other.id !== task.id && other.projectId === task.projectId && (task.archived || !other.archived);
  };
  for (const task of data.tasks) {
    taskInput(data, task, task.assigneeId);
    requireValue(text(task.id, 1, 100) && taskStatuses.includes(task.status) && hours(task.actualHours) &&
      Number.isFinite(task.progress) && task.progress >= 0 && task.progress <= 100 &&
      (task.status === 'completed' ? validProjectDay(task.completed) && task.completed >= task.start : !task.completed) &&
      (task.archived === undefined || typeof task.archived === 'boolean') &&
      (task.createdAt === undefined || stamp(task.createdAt)) && (task.updatedAt === undefined || stamp(task.updatedAt)), 'Invalid task fields.');
    requireValue((!task.parentId || related(task, task.parentId)) && task.dependencyIds.every((id: string) => related(task, id)), 'Task relationships require current records in the same project.');
    const checklist = task.checklist ?? [];
    const comments = task.comments ?? [];
    requireValue(Array.isArray(checklist) && checklist.length <= 50 && new Set(checklist.map(item => item.id)).size === checklist.length &&
      checklist.every(item => text(item.id, 1, 100) && text(item.title, 1, 120) && typeof item.done === 'boolean'), 'Invalid checklist.');
    requireValue(Array.isArray(comments) && comments.length <= 100 && new Set(comments.map(item => item.id)).size === comments.length &&
      comments.every(item => text(item.id, 1, 100) && text(item.text, 1, 1000) && text(item.actor, 1, 100) && stamp(item.timestamp) && (item.authorId === undefined || text(item.authorId, 1, 254)) &&
        (item.editedAt === undefined || stamp(item.editedAt))), 'Invalid discussion.');
  }
  acyclic(data.tasks, task => task.dependencyIds);
  acyclic(data.tasks, task => task.parentId ? [task.parentId] : []);
  const children = new Map<string, string[]>();
  for (const task of data.tasks) {
    if (!task.parentId || task.archived) { continue; }
    const siblings = children.get(task.parentId) ?? [];
    siblings.push(task.id);
    children.set(task.parentId, siblings);
  }
  acyclic(data.tasks, task => [...task.dependencyIds, ...(children.get(task.id) ?? [])]);
  const calendar = data.calendar ?? [];
  requireValue(Array.isArray(calendar) && calendar.length <= 500 && new Set(calendar.map(item => item.id)).size === calendar.length, 'Invalid calendar records.');
  for (const entry of calendar) {
    requireValue(text(entry.id, 1, 100) && text(entry.creator, 1, 100), 'Invalid event identity.');
    calendarInput(data, entry);
  }
  requireValue(new Set(data.activity.map(item => item.id)).size === data.activity.length &&
    data.activity.every(event => event.entity.type !== 'task' || (indexed.has(event.entity.id) &&
      ['task-planned', 'task-completed', 'task-updated', 'task-comment'].includes(event.category) && text(event.id, 1, 100) &&
      text(event.description, 1, 200) && stamp(event.timestamp) &&
      (event.demoActor === undefined || text(event.demoActor, 1, 100)))), 'Invalid task history.');
}

export function applyTaskCommand(data: EnterpriseData, command: TaskCommand, actor: Actor): { data: EnterpriseData; id: string } {
  requireValue(canManageProjects(actor.role), 'Your demo role has read-only task access.');
  if (command.type === 'calendar-save' || command.type === 'calendar-delete') {
    const calendar = data.calendar ?? [];
    const current = calendar.find(item => item.id === command.id);
    requireValue(!command.id || current, 'Calendar event not found.');
    if (command.type === 'calendar-delete') {
      requireValue(actor.role === 'administrator', 'Only administrators can delete calendar events.');
      return { id: command.id, data: { ...data, calendar: calendar.filter(item => item.id !== command.id) } };
    }
    const input = calendarInput(data, command.input);
    requireValue(!input.projectId || data.projects.some(item => item.id === input.projectId && !item.archived), 'Choose a current project.');
    const id = current?.id ?? 'calendar-' + actor.makeId();
    return { id, data: { ...data, calendar: [...calendar.filter(item => item !== current), { ...input, id, creator: current?.creator ?? actor.actor }] } };
  }

  const id = 'id' in command ? command.id : '';
  const original = data.tasks.find(item => item.id === id);
  requireValue(command.type === 'task-create' || original, 'Task not found.');
  const projectId = command.type === 'task-create' ? command.input.projectId : original!.projectId;
  const project = data.projects.find(item => item.id === projectId);
  requireValue(project && !project.archived && project.status !== 'completed', 'Reopen or restore the project before changing its tasks.');
  requireValue(!original?.archived || ['task-restore', 'task-delete', 'task-duplicate'].includes(command.type), 'Restore this task before changing it.');
  const today = utcDay(new Date(actor.timestamp));
  const related = data.tasks.filter(task => task.parentId === id || task.dependencyIds.includes(id));
  let task = original!;
  let description = '';
  let category: Activity['category'] = 'task-updated';
  switch (command.type) {
    case 'task-create':
    case 'task-duplicate': {
      const input = taskInput(data, command.type === 'task-create' ? command.input : {
        projectId, title: task.title.slice(0, 115) + ' copy', description: task.description, priority: task.priority,
        start: task.start, due: task.due, estimatedHours: task.estimatedHours, assigneeId: task.assigneeId, tags: task.tags, dependencyIds: []
      });
      if (input.parentId) { requireValue(data.tasks.some(item => item.id === input.parentId && item.status !== 'completed'), 'Choose an unfinished parent task.'); }
      const status = command.type === 'task-create' ? command.status ?? 'planned' : 'planned';
      requireValue(taskStatuses.includes(status) && status !== 'completed', 'Choose an open starting status.');
      const titles = command.type === 'task-create' ? command.checklist ?? [] : [];
      requireValue(titles.length <= 50 && titles.every(title => text(title, 1, 120)), 'Use up to 50 initial checklist items of at most 120 characters.');
      const checklist = titles.map(title => ({ id: 'check-' + actor.makeId(), title: title.trim(), done: false }));
      task = { ...input, id: 'task-' + actor.makeId(), status, progress: 0, actualHours: 0, createdAt: actor.timestamp,
        ...(checklist.length ? { checklist } : {}) };
      requireValue(!data.tasks.some(item => item.id === task.id), 'Task ID already exists.');
      description = command.type === 'task-create' ? 'Task created.' : 'Task configuration duplicated.';
      category = 'task-planned';
      break;
    }
    case 'task-edit': {
      requireValue(command.input.projectId === task.projectId, 'Task projects cannot be changed after creation.');
      const input = taskInput(data, command.input, task.assigneeId);
      requireValue(!task.completed || input.start <= task.completed, 'Start cannot follow the recorded completion date.');
      if (input.parentId !== task.parentId && input.parentId) {
        requireValue(data.tasks.some(item => item.id === input.parentId && item.status !== 'completed'), 'Choose an unfinished parent task.');
      }
      if (task.status === 'completed') {
        requireValue(input.dependencyIds.every(dependency => task.dependencyIds.includes(dependency) ||
          data.tasks.some(item => item.id === dependency && item.status === 'completed')), 'A completed task cannot gain an unfinished predecessor.');
      }
      if (JSON.stringify(taskInput(data, task, task.assigneeId)) === JSON.stringify(input)) { return { data, id }; }
      const changes = [
        task.assigneeId !== input.assigneeId ? 'assignment' : '',
        task.start !== input.start || task.due !== input.due ? 'schedule' : '',
        task.parentId !== input.parentId ? 'parent task' : '',
        task.dependencyIds.join(',') !== input.dependencyIds.join(',') ? 'predecessors' : ''
      ].filter(Boolean);
      task = { ...task, ...input };
      description = changes.length ? 'Task ' + changes.join(', ') + ' updated.' : 'Task details updated.';
      break;
    }
    case 'task-move': {
      if (task.status === command.status && !command.beforeId && !command.toEnd) { return { data, id }; }
      if (task.status !== command.status) {
        requireValue(taskTransitions[task.status].includes(command.status), 'This task transition is unavailable.');
        if (command.status === 'completed') {
          requireValue(today >= task.start && !blockers(task, data.tasks).length &&
            !related.some(item => item.parentId === id && !item.archived && item.status !== 'completed') &&
            !(task.checklist ?? []).some(item => !item.done), 'Resolve predecessors, subtasks and checklist items before completing. Completion cannot precede start.');
        }
        if (task.status === 'completed') {
          requireValue(!data.tasks.some(item => !item.archived && item.status === 'completed' &&
            (item.id === task.parentId || item.dependencyIds.includes(id))), 'Reopen the completed parent or successor first.');
        }
        task = { ...task, status: command.status, completed: command.status === 'completed' ? today : undefined,
          progress: command.status === 'completed' ? 100 : task.status === 'completed' ? 0 : task.progress };
        category = command.status === 'completed' ? 'task-completed' : 'task-updated';
        description = 'Task moved to ' + command.status + '.';
      }
      break;
    }
    case 'task-archive':
    case 'task-restore':
      requireValue(!!task.archived !== (command.type === 'task-archive'), 'Task is already in this archive state.');
      requireValue(command.type !== 'task-archive' || !related.some(item => !item.archived), 'A current subtask or successor still references this task.');
      requireValue(command.type !== 'task-restore' || !data.tasks.some(item => item.id === task.parentId && item.status === 'completed' && task.status !== 'completed'),
        'Reopen the parent task before restoring unfinished work.');
      task = { ...task, archived: command.type === 'task-archive' };
      description = task.archived ? 'Task archived.' : 'Task restored.';
      break;
    case 'task-delete':
      requireValue(actor.role === 'administrator', 'Only administrators can permanently delete tasks.');
      requireValue(!related.length && !task.parentId && !task.dependencyIds.length && !task.comments?.length && !task.checklist?.length &&
        !data.activity.some(event => event.entity.type === 'task' && event.entity.id === id && event.category !== 'task-planned'),
        'Protected task relationships, discussion, checklist or history still exist. Archive the task instead.');
      return { id, data: { ...data, tasks: data.tasks.filter(item => item.id !== id),
        activity: data.activity.filter(item => eventIsOtherTask(item, id)) } };
    case 'task-check': {
      requireValue(task.status !== 'completed', 'Reopen the task before changing its checklist.');
      const items = task.checklist ?? [];
      const previous = items.find(item => item.id === command.itemId);
      requireValue(!command.itemId || previous, 'Checklist item not found.');
      const title = command.title ?? previous?.title;
      requireValue(command.remove ? previous : text(title, 1, 120), 'Enter a checklist item within 120 characters.');
      const entry = { id: previous?.id ?? 'check-' + actor.makeId(), title: title?.trim() ?? '', done: command.done ?? previous?.done ?? false };
      if (!command.remove && previous?.title === entry.title && previous.done === entry.done) { return { data, id }; }
      task = { ...task, checklist: previous ? items.flatMap(item => item !== previous ? [item] : command.remove ? [] : [entry]) : [...items, entry] };
      description = 'Task checklist updated.';
      break;
    }
    case 'task-comment': {
      const comments = task.comments ?? [];
      const previous = comments.find(item => item.id === command.commentId);
      requireValue(!command.commentId || previous, 'Comment not found.');
      requireValue(!previous || previous.authorId === actor.identity || (command.remove && actor.role === 'administrator'),
        'Only the author can edit this comment. The author or an administrator can remove it.');
      requireValue(command.remove ? previous : text(command.text, 1, 1000), 'Enter a comment within 1,000 characters.');
      const message = command.text?.trim() ?? '';
      if (!command.remove && previous?.text === message) { return { data, id }; }
      const entry = previous ? { ...previous, text: message, editedAt: actor.timestamp } :
        { id: 'comment-' + actor.makeId(), text: message, actor: actor.actor, authorId: actor.identity, timestamp: actor.timestamp };
      task = { ...task, comments: previous ? comments.flatMap(item => item !== previous ? [item] : command.remove ? [] : [entry]) :
        [...comments, entry] };
      category = 'task-comment';
      description = command.remove ? 'A task comment was removed.' : previous ? 'A task comment was edited.' : 'A task comment was added.';
      break;
    }
  }
  const changed = { ...task, updatedAt: actor.timestamp };
  const tasks = data.tasks.filter(item => item.id !== changed.id);
  const before = command.type === 'task-move' && command.beforeId ?
    tasks.findIndex(item => item.id === command.beforeId && item.status === changed.status && !item.archived) : -1;
  requireValue(command.type !== 'task-move' || !command.beforeId || before >= 0, 'Choose a valid board position.');
  const previousIndex = original ? data.tasks.indexOf(original) : tasks.length;
  const index = before >= 0 ? before : command.type === 'task-move' ? tasks.length : previousIndex;
  tasks.splice(Math.min(index, tasks.length), 0, changed);
  const activity = description ? [...data.activity, { id: 'event-' + actor.makeId(), category, entity: { type: 'task' as const, id: changed.id },
    actorId: '', demoActor: actor.actor, timestamp: actor.timestamp, description }] : data.activity;
  return { id: changed.id, data: { ...data, tasks, activity } };
}

function eventIsOtherTask(event: Activity, id: string): boolean {
  return event.entity.type !== 'task' || event.entity.id !== id;
}

