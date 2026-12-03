import { DemoRole } from './auth.model';

export const workspaceOverviewSegment = 'overview';
export const workspaceOverviewPath = '/workspace/' + workspaceOverviewSegment;

export const workspaceCategories = ['Workspace', 'Projects', 'People', 'Insights', 'Resources'] as const;
export type WorkspaceCategory = typeof workspaceCategories[number];

export interface WorkspaceDestination {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly icon: string;
  readonly route: string;
  readonly category: WorkspaceCategory;
  readonly availability: 'available' | 'upcoming';
  readonly roles: readonly DemoRole[];
  readonly breadcrumb: string;
  readonly group?: 'project-management' | 'planning';
}

export function workspaceRoleAllows(item: Pick<WorkspaceDestination, 'roles'>, role: DemoRole): boolean {
  return item.roles.includes(role);
}

const everyone: readonly DemoRole[] = ['administrator', 'project-manager', 'team-member'];
const leads: readonly DemoRole[] = ['administrator', 'project-manager'];

function upcoming(category: WorkspaceCategory, id: string, title: string, description: string, icon: string,
  roles = everyone, group?: WorkspaceDestination['group']): WorkspaceDestination {
  return { category, id, title, description, icon, route: '/workspace/' + id, availability: 'upcoming', roles, breadcrumb: title, group };
}

export const workspaceOverview: WorkspaceDestination = {
  id: workspaceOverviewSegment, title: 'Overview', description: 'Review your workspace and saved preferences.',
  icon: 'grid', route: workspaceOverviewPath, category: 'Workspace', availability: 'available', roles: everyone, breadcrumb: 'Overview'
};

export const workspaceNavigation: readonly WorkspaceDestination[] = [
  workspaceOverview,
  { ...upcoming('Workspace', 'my-tasks', 'My Tasks', 'Review assigned work for a demo profile.', 'check'), availability: 'available' },
  { ...upcoming('Workspace', 'activity', 'Activity Center', 'Follow workspace updates.', 'activity'), availability:'available' },
  { ...upcoming('Projects', 'projects', 'Project Portfolio', 'Browse and manage workspace projects.', 'folder', everyone, 'project-management'), availability: 'available' },
  { ...upcoming('Projects', 'create-project', 'Create project', 'Set up a new workspace project.', 'folder', leads, 'project-management'),
    route: '/workspace/projects/new', availability: 'available' },
  { ...upcoming('Projects', 'tasks', 'Tasks', 'Search, organize and manage project tasks.', 'check', everyone, 'project-management'), availability: 'available' },
  { ...upcoming('Projects', 'board', 'Kanban Board', 'See work move through stages.', 'board', everyone, 'project-management'),
    route: '/workspace/kanban', availability: 'available' },
  { ...upcoming('Projects', 'timeline', 'Timeline and Gantt', 'Plan milestones and dependencies.', 'timeline', everyone, 'planning'), availability: 'available' },
  { ...upcoming('Projects', 'calendar', 'Calendar', 'Compare dates and commitments.', 'calendar', everyone, 'planning'), availability: 'available' },
  { ...upcoming('People', 'directory', 'Team Directory', 'Find colleagues and responsibilities.', 'people'), route: '/workspace/team', availability: 'available' },
  { ...upcoming('People', 'departments', 'Departments', 'Explore leadership and organizational structure.', 'people'), availability: 'available' },
  { ...upcoming('People', 'resources', 'Resource Management', 'Plan staffing and capacity.', 'capacity', leads), availability: 'available' },
  { ...upcoming('People', 'resource-schedule', 'Resource Schedule', 'Review planned allocation dates.', 'calendar', leads), route: '/workspace/resources/schedule', availability: 'available' },
  { ...upcoming('People', 'timesheets', 'Timesheets', 'Manage fictional work logs.', 'clock', leads), availability: 'available' },
  { ...upcoming('People', 'timesheet-approvals', 'Timesheet Approvals', 'Review submitted work logs.', 'check', leads), route: '/workspace/timesheets/approvals', availability: 'available' },
  { ...upcoming('Insights', 'analytics', 'Analytics', 'Explore delivery and workload trends.', 'chart', leads), availability:'available' },
  { ...upcoming('Insights', 'reports', 'Reports', 'Review and share workspace reports.', 'report', leads), availability:'available' },
  { ...upcoming('Resources', 'documents', 'Documents', 'Organize workspace reference files.', 'file'), availability:'available' },
  { ...upcoming('Resources', 'help', 'Help Center', 'Find workspace guidance.', 'help'), availability:'available' },
  { ...upcoming('Resources', 'settings', 'Settings', 'Manage appearance, preferences and demo data.', 'settings'), availability:'available' }
];

export interface WorkspaceMenuGroup {
  readonly id: string;
  readonly title: string;
  readonly collapsible?: boolean;
  readonly destinations: readonly WorkspaceDestination[];
}

export interface WorkspaceMenuCategory {
  readonly id: string;
  readonly category: WorkspaceCategory;
  readonly groups: readonly WorkspaceMenuGroup[];
  readonly featured: { readonly title: string; readonly description: string; readonly image: string };
}

const featured: Readonly<Record<WorkspaceCategory, WorkspaceMenuCategory['featured']>> = {
  Workspace: { title: 'Your workspace at a glance', description: 'Review your identity, organization, and the preferences saved during setup.', image: 'assets/workspace/workspace-overview.svg' },
  Projects: { title: 'From plans to delivery', description: 'Review project portfolios, task boards, milestones, and schedules.', image: 'assets/landing/delivery.svg' },
  People: { title: 'Make ownership visible', description: 'Explore departments, find teammates, and review planning tools available to your role.', image: 'assets/landing/people.svg' },
  Insights: { title: 'Understand delivery signals', description: 'Analytics and reports will help teams read progress in context.', image: 'assets/landing/signals.svg' },
  Resources: { title: 'Keep knowledge within reach', description: 'Documents and guidance will give each workspace a reliable reference point.', image: 'assets/workspace/knowledge-network.svg' }
};

export function workspaceGroupsForRole(role: DemoRole): readonly WorkspaceMenuCategory[] {
  return workspaceGroups.map(category => ({
    ...category,
    groups: category.groups.map(group => ({
      ...group,
      destinations: group.destinations.filter(item => workspaceRoleAllows(item, role))
    })).filter(group => group.destinations.length > 0)
  })).filter(category => category.groups.length > 0);
}

export const workspaceGroups: readonly WorkspaceMenuCategory[] = workspaceCategories.map(category => {
  const destinations = workspaceNavigation.filter(item => item.category === category);
  const id = category.toLowerCase();
  const groups: readonly WorkspaceMenuGroup[] = category === 'Projects'
    ? [
      { id: 'project-management', title: 'Project management', destinations: destinations.filter(item => item.group === 'project-management') },
      { id: 'planning', title: 'Planning and scheduling', collapsible: true, destinations: destinations.filter(item => item.group === 'planning') }
    ]
    : [{ id: id + '-destinations', title: category, destinations }];
  return { id, category, groups, featured: featured[category] };
});
