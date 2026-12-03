import { ThemePreference } from '../services/theme.service';

export const industries = ['Information technology', 'Financial services', 'Healthcare', 'Education', 'Retail', 'Manufacturing', 'Professional services', 'Other'] as const;
export const identities = ['Indigo', 'Violet', 'Cyan'] as const;
export const sizes = ['Individual', '2–10', '11–50', '51–200', 'More than 200'] as const;
export const structures = ['Cross-functional', 'Department-led', 'Project-based'] as const;
export const inviteRoles = ['Collaborator', 'Reviewer', 'Observer'] as const;
export const methods = ['Agile', 'Kanban', 'Traditional', 'Hybrid'] as const;
export const templates = ['Software development', 'Product launch', 'Marketing campaign', 'Business operations', 'Research and development', 'Client delivery', 'Blank project'] as const;
export const views = ['Board', 'List', 'Timeline', 'Calendar'] as const;
export const dateFormats = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] as const;
export const weekStarts = ['Monday', 'Sunday'] as const;
export const landingPages = ['Overview', 'Projects', 'My work'] as const;

type Choice<T extends readonly string[]> = T[number];

export interface DemoTeammate {
  name: string;
  email: string;
  role: Choice<typeof inviteRoles>;
}

export interface WorkspaceConfiguration {
  workspace: {
    name: string; organization: string; industry: Choice<typeof industries> | '';
    description: string; identity: Choice<typeof identities>;
  };
  team: {
    size: Choice<typeof sizes> | ''; department: string; structure: Choice<typeof structures> | '';
    teammates: DemoTeammate[];
  };
  methodology: Choice<typeof methods> | '';
  template: Choice<typeof templates> | '';
  preferences: {
    theme: ThemePreference; view: Choice<typeof views>; dateFormat: Choice<typeof dateFormats>;
    weekStart: Choice<typeof weekStarts>; notifications: boolean; landing: Choice<typeof landingPages> | '';
  };
}

export interface WorkspaceSetup {
  config: WorkspaceConfiguration;
  step: number;
  furthest: number;
  completed: boolean;
}

export const reviewStep = 6;
export const maxTeammates = 5;
export const fictionalEmail = /^[^\s@]+@example\.com$/i;

export function emptyWorkspace(theme: ThemePreference): WorkspaceConfiguration {
  return {
    workspace: { name: '', organization: '', industry: '', description: '', identity: 'Indigo' },
    team: { size: '', department: '', structure: '', teammates: [] },
    methodology: '', template: '',
    preferences: { theme, view: 'Board', dateFormat: 'YYYY-MM-DD', weekStart: 'Monday', notifications: true, landing: '' }
  };
}

export function workspaceIdentifier(name: string): string {
  return name.trim().normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 48).replace(/-$/, '') || 'demo-workspace';
}
