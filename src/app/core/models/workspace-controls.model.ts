import { DemoRole } from './auth.model';
import { workspaceNavigation, workspaceRoleAllows } from './workspace-navigation.model';

export type WorkspacePanel = 'search' | 'notifications' | 'profile';
export type WorkspaceAction = 'route' | 'light' | 'dark' | 'system' | 'profile' | 'notifications' | 'sign-out';

export interface WorkspaceCommand {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly group: typeof commandGroups[number];
  readonly action?: WorkspaceAction;
  readonly route?: string;
  readonly keywords?: string;
  readonly searchOnly?: boolean;
}

export const commandGroups = ['Quick actions', 'Navigation', 'Appearance', 'Account'] as const;

const actions: readonly WorkspaceCommand[] = [
  { id: 'configuration', title: 'Review workspace configuration', description: 'Open your saved setup and preferences.', group: 'Quick actions', action: 'route', route: '/onboarding/complete', keywords: 'organization methodology template setup' },
  { id: 'account', title: 'View account information', description: 'See your demo profile, role, and workspace.', group: 'Quick actions', action: 'profile', keywords: 'profile email identity' },
  { id: 'notifications', title: 'Open notification center', description: 'Review local workspace updates.', group: 'Quick actions', action: 'notifications', keywords: 'bell unread alerts' },
  { id: 'light', title: 'Switch to Light theme', description: 'Use light appearance.', group: 'Appearance', action: 'light' },
  { id: 'dark', title: 'Switch to Dark theme', description: 'Use dark appearance.', group: 'Appearance', action: 'dark' },
  { id: 'system', title: 'Use System theme', description: 'Follow your device appearance.', group: 'Appearance', action: 'system' },
  { id: 'sign-out', title: 'Sign out', description: 'End your current demo session.', group: 'Account', action: 'sign-out', keywords: 'logout log out' }
];

export function workspaceCommands(role: DemoRole): readonly WorkspaceCommand[] {
  return [
    ...workspaceNavigation.filter(item => workspaceRoleAllows(item, role)).map((item): WorkspaceCommand => ({
      id: 'nav-' + item.id,
      title: item.availability === 'available' ? 'Open Workspace ' + item.title : item.title,
      description: item.description,
      group: 'Navigation',
      action: item.availability === 'available' ? 'route' : undefined,
      route: item.availability === 'available' ? item.route : undefined,
      keywords: item.category + (item.group ? ' ' + item.group.replace(/-/g, ' ') : '')
    })),
    ...actions
  ];
}

export function matchesWorkspaceCommand(command: WorkspaceCommand, query: string, configuration = ''): boolean {
  const source = [command.title, command.description, command.keywords,
    command.id === 'configuration' ? configuration : ''].join(' ').toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every(term => source.includes(term));
}

export interface WorkspaceHistory {
  readonly commands: readonly string[];
  readonly terms: readonly string[];
  readonly destinations: readonly string[];
}

export interface WorkspaceNotice {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: 'Workspace' | 'System' | 'Project' | 'Task' | 'Timesheet';
  readonly timestamp: number;
  readonly read: boolean;
  readonly commandId?: string;
}
