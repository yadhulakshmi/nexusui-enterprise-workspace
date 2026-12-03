import { isThemePreference } from '../services/theme.service';
import {
  dateFormats, fictionalEmail, identities, industries, inviteRoles, landingPages, maxTeammates,
  methods, reviewStep, sizes, structures, templates, views, weekStarts, WorkspaceConfiguration, WorkspaceSetup
} from './workspace-setup.model';

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function text(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length <= max;
}

function choice<T extends string>(value: unknown, options: readonly T[]): value is T {
  return typeof value === 'string' && options.some(option => value === option);
}

function optional<T extends string>(value: unknown, options: readonly T[]): value is T | '' {
  return value === '' || choice(value, options);
}

export function parseConfiguration(value: unknown): WorkspaceConfiguration | null {
  const entry = record(value);
  const w = record(entry['workspace']);
  const t = record(entry['team']);
  const p = record(entry['preferences']);
  const rawTeammates = t['teammates'];
  const methodology = entry['methodology'];
  const template = entry['template'];
  if (!text(w['name'], 60) || !text(w['organization'], 80) || !optional(w['industry'], industries)
    || !text(w['description'], 240) || !choice(w['identity'], identities)
    || !optional(t['size'], sizes) || !text(t['department'], 60) || !optional(t['structure'], structures)
    || !Array.isArray(rawTeammates) || rawTeammates.length > maxTeammates
    || !optional(methodology, methods) || !optional(template, templates)
    || !isThemePreference(p['theme']) || !choice(p['view'], views) || !choice(p['dateFormat'], dateFormats)
    || !choice(p['weekStart'], weekStarts) || typeof p['notifications'] !== 'boolean' || !optional(p['landing'], landingPages)) {
    return null;
  }

  const teammates: WorkspaceConfiguration['team']['teammates'] = [];
  for (const item of rawTeammates) {
    const person = record(item);
    const name = person['name'];
    const email = person['email'];
    const role = person['role'];
    if (!text(name, 60) || !text(email, 120) || !choice(role, inviteRoles)) {
      return null;
    }
    teammates.push({ name, email, role });
  }
  return {
    workspace: { name: w['name'], organization: w['organization'], industry: w['industry'], description: w['description'], identity: w['identity'] },
    team: { size: t['size'], department: t['department'], structure: t['structure'], teammates },
    methodology, template,
    preferences: { theme: p['theme'], view: p['view'], dateFormat: p['dateFormat'], weekStart: p['weekStart'], notifications: p['notifications'], landing: p['landing'] }
  };
}

export function firstIncompleteStep(config: WorkspaceConfiguration): number {
  if (!config.workspace.name.trim() || !config.workspace.organization.trim() || !config.workspace.industry) {
    return 1;
  }
  const emails = config.team.teammates.map(person => person.email.trim().toLowerCase());
  if (config.team.teammates.some((person, index) => !person.name.trim() || !fictionalEmail.test(emails[index]))
    || new Set(emails).size !== emails.length) {
    return 2;
  }
  if (!config.methodology) { return 3; }
  if (!config.template) { return 4; }
  return reviewStep;
}

export function parseSetup(value: unknown): WorkspaceSetup | null {
  const entry = record(value);
  const config = parseConfiguration(entry['config']);
  const step = entry['step'];
  const furthest = entry['furthest'];
  const completed = entry['completed'];
  if (!config || typeof step !== 'number' || typeof furthest !== 'number' || typeof completed !== 'boolean'
    || !Number.isInteger(step) || !Number.isInteger(furthest) || step < 0 || step > furthest || furthest > reviewStep) {
    return null;
  }
  const maximum = Math.min(firstIncompleteStep(config), furthest);
  return { config, step: Math.min(step, maximum), furthest: maximum,
    completed: completed && maximum === reviewStep && step === reviewStep };
}
