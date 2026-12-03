export type DemoRole = 'administrator' | 'project-manager' | 'team-member';

export const roleLabels: Readonly<Record<DemoRole, string>> = {
  administrator: 'Administrator',
  'project-manager': 'Project Manager',
  'team-member': 'Team Member'
};

export interface DemoProfile {
  readonly name: string;
  readonly email: string;
  readonly role: DemoRole;
  readonly source: 'preset' | 'registration';
}

export interface DemoSession {
  readonly profile: DemoProfile;
  readonly persistence: 'remembered' | 'tab';
  readonly startedAt: number;
}

export type AuthResult =
  | { readonly ok: true; readonly session: DemoSession }
  | { readonly ok: false; readonly reason: 'invalid-credentials' | 'duplicate-identity' | 'invalid-profile' };

export const demoPassword = 'NexusDemo!26';

export const demoProfiles: readonly DemoProfile[] = [
  { name: 'Riya Patel', email: 'admin@example.com', role: 'administrator', source: 'preset' },
  { name: 'Morgan Reed', email: 'manager@example.com', role: 'project-manager', source: 'preset' },
  { name: 'Avery Chen', email: 'member@example.com', role: 'team-member', source: 'preset' }
];
