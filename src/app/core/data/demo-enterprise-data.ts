import { addDays, Activity, BusinessMember, Day, Department, EnterpriseData, Milestone, Priority, Project, ProjectHealth, ProjectStatus, ResourceAllocation, Task } from '../models/enterprise-data.model';

const areas = [
  ['Product Engineering', 'Engineering', 'Release pipeline', 'Identity migration', 'API reliability', 'Billing platform'],
  ['UI/UX Design', 'Design', 'Design system rollout', 'Accessibility review', 'Research operations', 'Navigation redesign'],
  ['Quality Assurance', 'Quality', 'Regression automation', 'Device coverage', 'Performance baseline', 'Release certification'],
  ['Operations', 'Operations', 'Service desk migration', 'Incident readiness', 'Supplier onboarding', 'Continuity exercises'],
  ['Marketing', 'Marketing', 'Campaign operations', 'Launch communications', 'Content governance', 'Attribution refresh'],
  ['Customer Success', 'Success', 'Account health program', 'Onboarding academy', 'Support handoff', 'Renewal playbook'],
  ['Finance', 'Finance', 'Forecast controls', 'Spend reconciliation', 'Quarterly close', 'Procurement review'],
  ['Business Development', 'Development', 'Partner portal', 'Alliance readiness', 'Proposal library', 'Market expansion']
] as const;
const given = ['Amina', 'Diego', 'Evelyn', 'Hana', 'Idris', 'Jun', 'Leila', 'Mateo'];
const family = ['Tan', 'Bennett', 'Okafor', 'Silva', 'Malik', 'Novak'];
const stages = ['Scope review', 'Requirements', 'Delivery plan', 'Implementation', 'Quality review', 'Stakeholder sign-off', 'Rollout', 'Handover'];
const statuses: readonly ProjectStatus[] = ['completed', 'active', 'on-hold', 'planned'];
const healthStates: readonly ProjectHealth[] = ['on-track', 'at-risk', 'delayed'];
const priorities: readonly Priority[] = ['low', 'normal', 'high', 'urgent'];

export function createEnterpriseDemo(asOf: Day): EnterpriseData {
  const day = (offset: number): Day => addDays(asOf, offset);
  const stamp = (offset: number): string => day(offset) + 'T12:00:00Z';
  const memberId = (area: number, member: number): string => 'member-' + (area * 6 + member + 1);
  const departments: Department[] = areas.map(([name, label], index) => ({
    id: 'dept-' + (index + 1), name, label, description: 'Owns ' + name.toLowerCase() + ' initiatives.', leadId: memberId(index, 0)
  }));
  const projects: Project[] = areas.flatMap((area, department) => area.slice(2).map((name, index) => {
    const n = department * 4 + index;
    const status = statuses[(index + department) % 4];
    const start = status === 'planned' ? 4 + department : -105 - department;
    const target = status === 'completed' ? -12 - department * 3 : status === 'planned' ? 70 : 24 + department;
    return {
      id: 'project-' + (n + 1), name, description: name + ' for the ' + area[1] + ' portfolio.',
      code: 'NX-' + (101 + n), departmentId: departments[department].id, managerId: memberId(department, 0),
      memberIds: Array.from({ length: 6 }, (_, m) => memberId(department, m)),
      status, health: status === 'completed' ? (department % 3 === 2 ? 'delayed' : 'on-track')
        : status === 'planned' ? 'on-track' : healthStates[(n + department) % 3],
      priority: priorities[n % 4], progress: status === 'completed' ? 100 : status === 'planned' ? 0 : 35 + n % 45,
      start: day(start), target: day(target), completed: status === 'completed' ? day(target + (department % 3) - 1) : undefined,
      budget: 48000 + n * 3700, actualCost: status === 'planned' ? 0 : 23500 + n * 2900,
      tags: [area[1].toLowerCase()], createdAt: stamp(start - 14 < 0 ? start - 14 : -2), updatedAt: stamp(-1)
    };
  }));
  const members: BusinessMember[] = departments.flatMap((department, area) => family.map((last, index) => ({
    id: memberId(area, index), name: given[area] + ' ' + last,
    email: (given[area] + '.' + last + '@example.com').toLowerCase(), initials: given[area][0] + last[0],
    departmentId: department.id, jobTitle: index === 0 ? department.label + ' lead' : department.label + ' specialist',
    availability: index % 3 === 2 ? 'limited' : 'available', weeklyCapacity: index % 3 === 2 ? 24 : 40, active: true,
    projectIds: projects.filter(project => project.departmentId === department.id).map(project => project.id)
  })));
  const tasks: Task[] = projects.flatMap((project, n) => stages.slice(0, n % 2 ? 8 : 7).map((stage, index) => {
    const planned = project.status === 'planned';
    const done = project.status === 'completed' || (!planned && index < 3);
    const start = planned ? addDays(project.start, index) : day(-77 + index * 4);
    const due = planned ? addDays(start, 19) : project.status === 'completed'
      ? addDays(project.completed!, index - 8) : day(index < 5 ? -12 + index : 4 + index);
    const completed = done ? addDays(due, -(n + index) % 6) : undefined;
    return {
      id: project.id + '-task-' + (index + 1), projectId: project.id, title: stage + ' · ' + project.name,
      description: 'Coordinate ' + stage.toLowerCase() + ' with the delivery team.',
      assigneeId: project.memberIds[(index + n) % 6],
      status: done ? 'completed' : planned ? 'planned' : index === 4 ? 'blocked' : 'active',
      priority: priorities[(n + index) % 4], start, due, completed, estimatedHours: 8 + index * 4,
      actualHours: done ? 9 + index * 4 : planned ? 0 : 4 + index, progress: done ? 100 : planned ? 0 : 30 + index * 7,
      tags: project.tags, dependencyIds: index > 0 ? [project.id + '-task-' + index] : []
    };
  }));
  const milestones: Milestone[] = projects.flatMap((project, index) => ['Delivery checkpoint', 'Launch approval'].map((title, step) => {
    const target = step === 0 ? addDays(project.target, -20) : project.target;
    const completed = project.status === 'completed'
      ? step === 0 ? addDays(target, -2) : project.completed
      : project.status !== 'planned' && step === 0 && index % 3 === 0 ? day(-2) : undefined;
    return {
      id: project.id + '-milestone-' + (step + 1), projectId: project.id, title, target, completed,
      status: completed ? 'completed' : target < asOf ? 'overdue' : 'upcoming',
      progress: completed ? 100 : project.progress, memberId: project.managerId
    };
  }));
  const historic = [...tasks.filter(task => task.completed), ...tasks.filter(task => !task.completed)].slice(0, 120);
  const activity: Activity[] = historic.map((task, index) => ({
    id: 'activity-' + (index + 1), category: task.completed ? 'task-completed' : 'task-planned',
    entity: { type: 'task', id: task.id }, actorId: task.assigneeId,
    description: (task.completed ? 'Completed ' : 'Scheduled ') + task.title,
    timestamp: (task.completed ?? addDays(task.start < asOf ? task.start : asOf, -1)) + 'T12:00:00Z'
  }));
  const allocations: ResourceAllocation[] = projects.filter(project => project.status !== 'planned').flatMap(project =>
    project.memberIds.slice(0, project.status === 'active' ? 6 : 2).map((id, index) => {
      const end = project.completed ? addDays(project.completed, -index) : day(6);
      return { id: project.id + '-allocation-' + (index + 1), projectId: project.id, memberId: id,
        dates: { start: addDays(end, -6), end }, hours: project.status === 'active' ? 13 + (index + Number(project.code.slice(3))) % 21 : 6 + index };
    }));
  return { asOf, projects, tasks, members, departments, milestones, activity, allocations };
}
