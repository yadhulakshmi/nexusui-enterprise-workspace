import { addDays, EnterpriseData } from './enterprise-data.model';
import { withProjectMembership } from './project-management.model';
import { scheduleDay } from './task-management.model';
import { canPlanResources, PeopleActivity, PeopleCommand, TimeEntry, Timesheet } from './people.model';
import { DemoRole } from './auth.model';

interface Actor { role: DemoRole; actor: string; timestamp: string; makeId: () => string; }
function ensure(value: unknown, message: string): asserts value { if (!value) { throw new Error(message); } }
const clean = (value: unknown, min: number, max: number): value is string =>
  typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
const number = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const dates = (start: string, end: string): boolean => scheduleDay(start) && scheduleDay(end) && start <= end;
const stamp = (value: string): boolean => /^\d{4}-\d{2}-\d{2}T.*Z$/.test(value) && Number.isFinite(Date.parse(value));
const replace = <T extends { readonly id: string }>(rows: readonly T[], item: T): readonly T[] =>
  rows.some(row => row.id === item.id) ? rows.map(row => row.id === item.id ? item : row) : [...rows, item];

export function weekStart(day: string): string {
  ensure(scheduleDay(day), 'Choose a supported UTC work date.');
  return addDays(day, -(new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7);
}

export function memberReferences(data: EnterpriseData, id: string): boolean {
  return data.departments.some(item => item.leadId === id) || data.projects.some(item => item.managerId === id || item.memberIds.includes(id)) ||
    data.tasks.some(item => item.assigneeId === id) || data.allocations.some(item => item.memberId === id) ||
    data.milestones.some(item => item.memberId === id) || data.risks?.some(item => item.memberId === id) === true ||
    data.timesheets?.some(item => item.memberId === id) === true || data.availabilityAdjustments?.some(item => item.memberId === id) === true ||
    data.activity.some(item => item.actorId === id);
}

function departmentReferences(data: EnterpriseData, id: string): boolean {
  return data.members.some(item => item.departmentId === id) || data.projects.some(item => item.departmentId === id) ||
    data.departments.some(item => item.parentId === id);
}

function validateEntry(data: EnterpriseData, sheet: Timesheet, entry: TimeEntry, current: boolean): void {
  const project = data.projects.find(item => item.id === entry.projectId);
  const task = data.tasks.find(item => item.id === entry.taskId);
  ensure(project && project.memberIds.includes(sheet.memberId) && (!current || !project.archived) &&
    (!entry.taskId || (task?.projectId === project.id && (!current || !task.archived))), 'Choose a project assignment and a task in that project.');
  ensure(scheduleDay(entry.day) && entry.day >= sheet.start && entry.day <= addDays(sheet.start, 6), 'Work date must be within this UTC week.');
  ensure(Number.isInteger(entry.minutes) && number(entry.minutes, 1, 1440) && clean(entry.note, 1, 500), 'Enter 1–1440 whole minutes and a work description.');
}

export function validatePeople(data: EnterpriseData): void {
  const adjustments = data.availabilityAdjustments ?? [];
  const sheets = data.timesheets ?? [];
  const events = data.peopleActivity ?? [];
  for (const group of [data.members, data.departments, data.allocations, adjustments, sheets, events]) {
    ensure(Array.isArray(group) && group.length <= 10000 && group.every(item => item && clean(item.id, 1, 100)) &&
      new Set(group.map(item => item.id)).size === group.length, 'Invalid people record collection.');
  }
  const depts = new Map(data.departments.map(item => [item.id, item]));
  const members = new Map(data.members.map(item => [item.id, item]));
  const projects = new Map(data.projects.map(item => [item.id, item]));
  ensure(new Set(data.members.map(item => item.email.toLowerCase())).size === data.members.length, 'Member demo email must be unique.');
  ensure(new Set(data.departments.map(item => item.name.trim().toLowerCase())).size === data.departments.length, 'Department name must be unique.');
  for (const member of data.members) {
    ensure(clean(member.name, 1, 100) && clean(member.jobTitle, 1, 100) && /^[a-z0-9._+-]+@example\.com$/i.test(member.email) &&
      depts.has(member.departmentId) && number(member.weeklyCapacity, 0, 168) && ['available','limited'].includes(member.availability) &&
      typeof member.active === 'boolean' && (member.profile === undefined || clean(member.profile, 0, 1000)) &&
      (member.skills === undefined || (Array.isArray(member.skills) && member.skills.length <= 20 && member.skills.every(skill => clean(skill, 1, 40)))),
      'Enter a valid member profile, fictional example.com email and weekly capacity.');
    ensure(!member.active || !depts.get(member.departmentId)?.archived, 'Active members require a current department.');
  }
  for (const dept of data.departments) {
    const lead = members.get(dept.leadId);
    ensure(clean(dept.name, 1, 100) && clean(dept.label, 1, 50) && clean(dept.description, 1, 1000) &&
      (!dept.leadId || (lead?.departmentId === dept.id && (dept.archived || lead.active))) &&
      (dept.archived === undefined || typeof dept.archived === 'boolean'), 'Choose a valid department profile and an active lead from that department.');
    const ancestors = new Set([dept.id]);
    let parent = dept.parentId;
    while (parent) {
      const ancestor = depts.get(parent);
      ensure(ancestor && ancestors.size <= 32 && !ancestors.has(parent) && (dept.archived || !ancestor.archived), 'Department hierarchy contains a cycle or an unavailable parent.');
      ancestors.add(parent);
      parent = ancestor.parentId;
    }
  }
  for (const row of data.allocations) {
    ensure(projects.get(row.projectId)?.memberIds.includes(row.memberId) && members.has(row.memberId) &&
      dates(row.dates.start, row.dates.end) && number(row.hours, 0, 10000) && (row.note === undefined || clean(row.note, 0, 500)), 'Invalid allocation relationship or hours.');
  }
  const endByMember = new Map<string, string>();
  for (const row of [...adjustments].sort((a, b) => a.start.localeCompare(b.start))) {
    ensure(members.has(row.memberId) && dates(row.start, row.end) && number(row.dailyHours, 0, 24) && clean(row.note, 0, 500) &&
      row.start > (endByMember.get(row.memberId) ?? ''), 'Availability adjustments for one member cannot overlap.');
    endByMember.set(row.memberId, row.end);
  }
  const weekKeys = new Set<string>();
  for (const sheet of sheets) {
    const key = sheet.memberId + '|' + sheet.start;
    ensure(members.has(sheet.memberId) && weekStart(sheet.start) === sheet.start && !weekKeys.has(key) &&
      ['draft','submitted','approved','rejected'].includes(sheet.status) && Array.isArray(sheet.entries) && sheet.entries.length <= 250 &&
      Array.isArray(sheet.history) && sheet.history.length <= 250 && sheet.history.at(-1)?.status === sheet.status, 'Invalid or duplicate timesheet.');
    weekKeys.add(key);
    const totals = new Map<string, number>();
    ensure(new Set(sheet.entries.map(item => item.id)).size === sheet.entries.length, 'Duplicate time-entry ID.');
    for (const entry of sheet.entries) {
      validateEntry(data, sheet, entry, false);
      const total = (totals.get(entry.day) ?? 0) + entry.minutes;
      ensure(clean(entry.id, 1, 100) && total <= 1440, 'Combined daily entries cannot exceed 1440 minutes.');
      totals.set(entry.day, total);
    }
    ensure(sheet.history.every((item, index) => {
      const prior = sheet.history[index - 1];
      const transition = !prior ? item.status === 'draft' :
        (prior.status === 'draft' || prior.status === 'rejected') ? item.status === 'submitted' :
          prior.status === 'submitted' && (item.status === 'approved' || item.status === 'rejected');
      return transition && clean(item.actor, 1, 100) && stamp(item.timestamp) &&
        (item.status !== 'rejected' || clean(item.reason, 3, 500));
    }) && (sheet.status === 'draft' || sheet.status === 'rejected' || sheet.entries.length > 0), 'Invalid timesheet decision history.');
  }
  ensure(events.every(item => ['member','department','allocation','availability','timesheet'].includes(item.kind) &&
    clean(item.recordId, 1, 100) && clean(item.actor, 1, 100) && stamp(item.timestamp) && clean(item.message, 1, 120)), 'Invalid people activity.');
}

export function applyPeopleCommand(data: EnterpriseData, command: PeopleCommand, actor: Actor): { data: EnterpriseData; id: string } {
  ensure(canPlanResources(actor.role), 'Your demo role has read-only people access.');
  const admin = actor.role === 'administrator';
  const key = 'id' in command ? command.id : undefined;
  const id = key ?? 'people-' + actor.makeId();
  let next = data;
  let kind: PeopleActivity['kind'];
  let message: string;
  const liveProject = (projectId: string) => data.projects.some(item => item.id === projectId && !item.archived && item.status !== 'completed');
  const activeMember = (memberId: string) => data.members.some(item => item.id === memberId && item.active);
  const adjustments = data.availabilityAdjustments ?? [];
  const sheets = data.timesheets ?? [];
  if (/^people-(member|department|availability)-/.test(command.type)) { ensure(admin, 'Only administrators can manage this record.'); }
  switch (command.type) {
    case 'people-member-save': {
      const prior = data.members.find(item => item.id === key);
      ensure(!key || prior, 'Member not found.');
      const input = command.input;
      ensure(data.departments.some(item => item.id === input.departmentId && !item.archived), 'Choose a current department.');
      const name = input.name.trim();
      next = withProjectMembership({ ...data, members: replace(data.members, { ...input, name, email: input.email.trim().toLowerCase(),
        initials: name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase(), id, active: prior?.active ?? true,
        projectIds: prior?.projectIds ?? [] }) });
      kind = 'member'; message = prior ? 'Member updated.' : 'Member created.'; break;
    }
    case 'people-member-state':
    case 'people-member-delete': {
      const member = data.members.find(item => item.id === key);
      ensure(member, 'Member not found.');
      if (command.type === 'people-member-delete') {
        ensure(!member.active && !memberReferences(data, id), 'Deactivate and clear protected relationships before deleting.');
        next = { ...data, members: data.members.filter(item => item !== member) };
        message = 'Member deleted.';
      } else {
        if (member.active === command.active) { return { data, id }; }
        ensure(command.active || (!data.departments.some(item => !item.archived && item.leadId === id) &&
          !data.projects.some(item => liveProject(item.id) && item.managerId === id) &&
          !data.tasks.some(item => item.assigneeId === id && !item.archived && item.status !== 'completed' && liveProject(item.projectId)) &&
          !data.allocations.some(item => item.memberId === id && item.dates.end >= data.asOf && liveProject(item.projectId))),
          'Reassign current leadership, open tasks and current allocations before deactivation.');
        next = { ...data, members: replace(data.members, { ...member, active: command.active }) };
        message = command.active ? 'Member activated.' : 'Member deactivated.';
      }
      kind = 'member'; break;
    }
    case 'people-department-save': {
      const prior = data.departments.find(item => item.id === key);
      ensure(!key || prior, 'Department not found.');
      const { input } = command;
      next = { ...data, departments: replace(data.departments, { ...input, name: input.name.trim(), label: input.label.trim(),
        description: input.description.trim(), id, archived: prior?.archived }) };
      kind = 'department'; message = prior ? 'Department updated.' : 'Department created.'; break;
    }
    case 'people-department-state':
    case 'people-department-delete': {
      const dept = data.departments.find(item => item.id === key);
      ensure(dept, 'Department not found.');
      if (command.type === 'people-department-delete') {
        ensure(dept.archived && !departmentReferences(data, id), 'Archive the department and clear protected relationships before deletion.');
        next = { ...data, departments: data.departments.filter(item => item !== dept) };
        message = 'Department deleted.';
      } else {
        if (!!dept.archived === command.archived) { return { data, id }; }
        ensure(!command.archived || (!data.members.some(item => item.active && item.departmentId === id) &&
          !data.projects.some(item => item.departmentId === id && liveProject(item.id)) &&
          !data.departments.some(item => !item.archived && item.parentId === id)), 'Move active members, projects and child departments before archiving.');
        next = { ...data, departments: replace(data.departments, { ...dept, archived: command.archived }) };
        message = command.archived ? 'Department archived.' : 'Department restored.';
      }
      kind = 'department'; break;
    }
    case 'people-allocation-save':
      ensure(!key || data.allocations.some(item => item.id === key), 'Allocation not found.');
      ensure(liveProject(command.input.projectId) && activeMember(command.input.memberId), 'Choose a current project and an active member.');
      next = { ...data, allocations: replace(data.allocations, { ...command.input, id }) };
      kind = 'allocation'; message = key ? 'Allocation updated.' : 'Allocation created.'; break;
    case 'people-allocation-delete':
      ensure(data.allocations.some(item => item.id === id), 'Allocation not found.');
      next = { ...data, allocations: data.allocations.filter(item => item.id !== id) };
      kind = 'allocation'; message = 'Allocation removed.'; break;
    case 'people-availability-save':
      ensure(!key || adjustments.some(item => item.id === key), 'Adjustment not found.');
      ensure(activeMember(command.input.memberId), 'Choose an active member.');
      next = { ...data, availabilityAdjustments: replace(adjustments, { ...command.input, id }) };
      kind = 'availability'; message = key ? 'Availability updated.' : 'Availability added.'; break;
    case 'people-availability-delete':
      ensure(adjustments.some(item => item.id === id), 'Adjustment not found.');
      next = { ...data, availabilityAdjustments: adjustments.filter(item => item.id !== id) };
      kind = 'availability'; message = 'Availability removed.'; break;
    case 'people-sheet-open': {
      const start = weekStart(command.day);
      const found = sheets.find(item => item.memberId === command.memberId && item.start === start);
      if (found) { return { data, id: found.id }; }
      ensure(activeMember(command.memberId), 'Choose an active fictional member.');
      next = { ...data, timesheets: [...sheets, { id, memberId: command.memberId, start, status: 'draft', entries: [],
        history: [{ status: 'draft', actor: actor.actor, timestamp: actor.timestamp }] }] };
      kind = 'timesheet'; message = 'Timesheet draft opened.'; break;
    }
    case 'people-entry-save':
    case 'people-entry-delete':
    case 'people-sheet-state': {
      const sheet = sheets.find(item => item.id === key);
      ensure(sheet, 'Timesheet not found.');
      const editable = sheet.status === 'draft' || sheet.status === 'rejected';
      let updated: Timesheet;
      if (command.type === 'people-sheet-state') {
        const status = command.status;
        const reason = command.reason?.trim();
        ensure(status === 'submitted' ? editable && activeMember(sheet.memberId) : sheet.status === 'submitted' && ['approved','rejected'].includes(status),
          'This decision is unavailable for the current status.');
        if (status === 'submitted') {
          ensure(sheet.entries.length, 'Add a time entry before submitting.');
          sheet.entries.forEach(entry => validateEntry(data, sheet, entry, true));
        }
        ensure(status !== 'rejected' || clean(reason, 3, 500), 'Enter a rejection reason of 3–500 characters.');
        updated = { ...sheet, status, history: [...sheet.history, { status, reason, actor: actor.actor, timestamp: actor.timestamp }] };
        message = 'Timesheet ' + status + '.';
      } else {
        ensure(editable, 'Only draft or rejected timesheets can be edited.');
        const prior = sheet.entries.find(item => item.id === command.entryId);
        ensure(!command.entryId || prior, 'Time entry not found.');
        if (command.type === 'people-entry-save') {
          const entry = { ...command.input, id: prior?.id ?? 'entry-' + actor.makeId(), note: command.input.note.trim() };
          validateEntry(data, sheet, entry, true);
          ensure(!sheet.entries.some(item => item.id !== entry.id && item.day === entry.day && item.projectId === entry.projectId &&
            item.taskId === entry.taskId && item.minutes === entry.minutes && item.note === entry.note), 'That time entry already exists.');
          updated = { ...sheet, entries: replace(sheet.entries, entry) };
          message = prior ? 'Time entry updated.' : 'Time entry added.';
        } else {
          updated = { ...sheet, entries: sheet.entries.filter(item => item !== prior) };
          message = 'Time entry removed.';
        }
      }
      next = { ...data, timesheets: replace(sheets, updated) };
      kind = 'timesheet'; break;
    }
    default: throw new Error('Unknown people operation.');
  }
  return { id, data: { ...next, peopleActivity: [...(next.peopleActivity ?? []), { id: 'people-event-' + actor.makeId(),
    kind, recordId: id, actor: actor.actor, timestamp: actor.timestamp, message }] } };
}
