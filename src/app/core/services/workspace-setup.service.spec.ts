import { DOCUMENT } from '@angular/common';
import { Injector } from '@angular/core';

import { demoProfiles } from '../models/auth.model';
import { emptyWorkspace, reviewStep, WorkspaceConfiguration } from '../models/workspace-setup.model';
import { WorkspaceSetupService, workspaceSetupKey } from './workspace-setup.service';

function configured(): WorkspaceConfiguration {
  const config = emptyWorkspace('dark');
  config.workspace.name = 'Atlas Studio';
  config.workspace.organization = 'Demo Company';
  config.workspace.industry = 'Information technology';
  config.methodology = 'Hybrid';
  config.template = 'Product launch';
  return config;
}

describe('WorkspaceSetupService', () => {
  let entries: Map<string, string>;
  function create(blocked = false): WorkspaceSetupService {
    return Injector.create({ providers: [
      WorkspaceSetupService,
      { provide: DOCUMENT, useValue: { defaultView: {
        get localStorage() {
          if (blocked) { throw new Error('Storage unavailable'); }
          return { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => entries.set(key, value) };
        }
      } } }
    ] }).get(WorkspaceSetupService);
  }

  beforeEach(() => { entries = new Map(); });

  it('restores the latest draft after reload and isolates drafts by demo identity', () => {
    const store = create();
    store.open(demoProfiles[0], 'system');
    const draft = { config: configured(), step: 4, furthest: 5, completed: false };
    store.save(draft);
    const reload = create();
    expect(reload.open(demoProfiles[0], 'light')).toEqual(draft);
    expect(reload.open(demoProfiles[1], 'light').config.workspace.name).toBe('');
    expect(reload.open(demoProfiles[0], 'light').config.preferences.theme).toBe('dark');
  });

  it('keeps invalid progress on the first incomplete step and rejects incomplete or duplicate completion', () => {
    const store = create();
    store.open(demoProfiles[0], 'system');
    const invalid = emptyWorkspace('system');
    const attempt = { config: invalid, step: reviewStep, furthest: reviewStep, completed: false };
    store.save(attempt);
    expect(store.current?.step).toBe(1);
    expect(store.complete(attempt)).toBeFalse();
    const ready = { ...attempt, config: configured() };
    expect(store.complete(ready)).toBeTrue();
    expect(store.complete(ready)).toBeFalse();
    expect(create().open(demoProfiles[0], 'system').completed).toBeTrue();
  });

  it('rejects invalid or duplicate fictional teammate entries before completion', () => {
    const store = create();
    store.open(demoProfiles[0], 'system');
    const config = configured();
    config.team.teammates.push(
      { name: 'Casey', email: 'casey@example.com', role: 'Collaborator' },
      { name: 'Morgan', email: 'CASEY@example.com', role: 'Reviewer' }
    );
    const draft = { config, step: reviewStep, furthest: reviewStep, completed: false };
    expect(store.complete(draft)).toBeFalse();
    config.team.teammates[1].email = 'morgan@elsewhere.com';
    expect(store.complete(draft)).toBeFalse();
    config.team.teammates[1].email = 'morgan@example.com';
    expect(store.complete(draft)).toBeTrue();
  });

  it('recovers from corrupt storage and retains an editable draft when storage is blocked', () => {
    entries.set(workspaceSetupKey(demoProfiles[0]), '{"invalid":true}');
    const restored = create();
    expect(restored.open(demoProfiles[0], 'light').step).toBe(0);
    expect(restored.storageIssue).toBeTrue();
    const restricted = create(true);
    restricted.open(demoProfiles[0], 'system');
    restricted.save({ config: configured(), step: 4, furthest: 4, completed: false });
    expect(restricted.storageIssue).toBeTrue();
    expect(restricted.open(demoProfiles[0], 'system').config.workspace.name).toBe('Atlas Studio');
    restricted.reset('light');
    expect(restricted.current?.config.workspace.name).toBe('');
  });
});
