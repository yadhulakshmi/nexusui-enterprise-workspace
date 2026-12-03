import { createEnterpriseDemo } from './demo-enterprise-data';
import { EnterpriseData } from '../models/enterprise-data.model';
import { restoreProjects, validProjectDay } from '../models/project-management.model';
import { validatePeople } from '../models/people-operations';
import { validateTaskState } from '../models/task-management.model';

export function enterprisePayload(data: EnterpriseData) {
  return { projects: data.projects, milestones: data.milestones, risks: data.risks ?? [],
    events: data.activity.filter(item => item.entity.type === 'project'),
    taskEvents: data.activity.filter(item => item.entity.type === 'task' && item.demoActor),
    tasks: data.tasks, calendar: data.calendar ?? [], members: data.members, departments: data.departments, allocations: data.allocations,
    availabilityAdjustments: data.availabilityAdjustments ?? [], timesheets: data.timesheets ?? [], peopleActivity: data.peopleActivity ?? [] };
}

export function restoreEnterprise(value: unknown): { seed: EnterpriseData; data: EnterpriseData } | undefined {
  if (!value || typeof value !== 'object') { return undefined; }
  const stored = value as Partial<ReturnType<typeof enterprisePayload>> & { version?: number; seedDay?: unknown };
  if (!validProjectDay(stored.seedDay) || (stored.version !== 1 && stored.version !== 2 && stored.version !== 3)) { return undefined; }
  try {
    const seed = createEnterpriseDemo(stored.seedDay);
    if (stored.version === 1) {
      const data = restoreProjects(seed, stored);
      if (data) { validateTaskState(data); validatePeople(data); return { seed, data }; }
      return undefined;
    }
    const { tasks, calendar, taskEvents } = stored;
    if (!Array.isArray(tasks) || !Array.isArray(calendar) || !Array.isArray(taskEvents) ||
        tasks.length > 5000 || calendar.length > 500 || taskEvents.length > 20000 ||
        !taskEvents.every(item => item?.entity?.type === 'task' && !!item.demoActor)) { return undefined; }
    const ids = new Set(tasks.map(item => item.id));
    const seedHistory = seed.activity.filter(item => item.category !== 'task-planned' || ids.has(item.entity.id));
    const { members, departments, allocations, availabilityAdjustments, timesheets, peopleActivity } = stored;
    if (stored.version === 3 && ![members, departments, allocations, availabilityAdjustments, timesheets, peopleActivity].every(Array.isArray)) {
      return undefined;
    }
    const organization = stored.version === 3 ? { members: members!, departments: departments!, allocations: allocations!,
      availabilityAdjustments, timesheets, peopleActivity } : {};
    const data = restoreProjects({ ...seed, ...organization, tasks, calendar, activity: [...seedHistory, ...taskEvents] }, stored);
    if (!data) { return undefined; }
    validateTaskState(data);
    validatePeople(data);
    return { seed, data };
  } catch { return undefined; }
}

