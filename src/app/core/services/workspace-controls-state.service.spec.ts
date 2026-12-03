import { DOCUMENT } from '@angular/common';
import { Injector } from '@angular/core';

import { matchesWorkspaceCommand, workspaceCommands } from '../models/workspace-controls.model';
import { workspaceGroupsForRole } from '../models/workspace-navigation.model';
import { WorkspaceControlsState } from './workspace-controls-state.service';

describe('Workspace controls state', () => {
  const key = 'nexusui.workspace-controls.v1.demo@example.com';
  let storage: Map<string, string>;

  function state(): WorkspaceControlsState {
    return Injector.create({
      providers: [WorkspaceControlsState, { provide: DOCUMENT, useValue: {
        defaultView: { localStorage: {
          getItem: (id: string) => storage.get(id),
          setItem: (id: string, value: string) => storage.set(id, value)
        } }
      } }]
    }).get(WorkspaceControlsState);
  }

  beforeEach(() => { storage = new Map(); });

  it('persists bounded and deduplicated history for the matching identity', () => {
    const controls = state();
    controls.remember(' DEMO@example.com ', 'commands', 'dark');
    controls.remember('demo@example.com', 'commands', 'light');
    controls.remember('demo@example.com', 'commands', 'dark');
    controls.remember('demo@example.com', 'terms', 'configuration');
    for (let index = 0; index < 9; index++) {
      controls.remember('demo@example.com', 'destinations', 'destination-' + index);
    }

    const reloaded = state();
    const history = reloaded.history('demo@example.com');
    expect(history.commands).toEqual(['dark', 'light']);
    expect(history.terms).toEqual(['configuration']);
    expect(history.destinations).toEqual(['destination-8', 'destination-7', 'destination-6',
      'destination-5', 'destination-4', 'destination-3']);
    expect(reloaded.history('other@example.com').commands).toEqual([]);
    reloaded.clearHistory('demo@example.com');
    expect(state().history('demo@example.com')).toEqual({ commands: [], terms: [], destinations: [] });
  });

  it('recovers from malformed storage and discards invalid fields individually', () => {
    storage.set(key, '{broken');
    expect(state().history('demo@example.com').terms).toEqual([]);
    storage.set(key, JSON.stringify({ history: { commands: [3, 'dark', 'dark'], terms: true } }));
    const reloaded = state();
    expect(reloaded.history('demo@example.com').commands).toEqual(['dark']);
    expect(reloaded.history('demo@example.com').terms).toEqual([]);
    expect(reloaded.notifications('demo@example.com').every(notice => !notice.read)).toBeTrue();
  });

  it('preserves stable notification IDs and read state across reload without mixing identities', () => {
    const controls = state();
    const original = controls.notifications('demo@example.com');
    expect(original.filter(notice => !notice.read).length).toBe(2);
    controls.markRead('demo@example.com', original[0].id);
    const reloaded = state();
    const notices = reloaded.notifications('demo@example.com');
    expect(notices[0]).toEqual({ ...original[0], read: true });
    expect(notices[1]).toEqual(original[1]);
    expect(reloaded.notifications('other@example.com').filter(notice => !notice.read).length).toBe(2);
    reloaded.markRead('demo@example.com');
    expect(state().notifications('demo@example.com').every(notice => notice.read)).toBeTrue();
  });

  it('keeps navigation and search visibility aligned across roles', () => {
    for (const role of ['administrator', 'project-manager', 'team-member'] as const) {
      const menu = workspaceGroupsForRole(role).flatMap(category => category.groups.flatMap(group => group.destinations));
      const commands = workspaceCommands(role);
      expect(commands.filter(command => command.group === 'Navigation').map(command => command.id).sort())
        .toEqual(menu.map(destination => 'nav-' + destination.id).sort());
      expect(commands.find(item => item.id === 'nav-overview')?.action).toBe('route');
      expect(commands.find(item => item.id === 'sign-out')?.action).toBe('sign-out');
      expect(commands.find(item => item.id === 'nav-settings')?.route).toBe('/workspace/settings');
      expect(commands.find(item => item.id === 'nav-analytics') !== undefined).toBe(role !== 'team-member');
      expect(commands.find(item => item.id === 'nav-calendar')?.route).toBe('/workspace/calendar');
      expect(commands.find(item => item.id === 'nav-activity')?.route).toBe('/workspace/activity');
    }
  });

  it('matches case-insensitive partial terms across keywords, description and configuration', () => {
    const commands = workspaceCommands('administrator');
    const configuration = commands.find(item => item.id === 'configuration')!;
    expect(matchesWorkspaceCommand(configuration, 'AtLa Edu PREF', 'Atlas Education')).toBeTrue();
    expect(matchesWorkspaceCommand(configuration, 'secret', 'Atlas Education')).toBeFalse();
    const account = commands.find(item => item.id === 'account')!;
    expect(matchesWorkspaceCommand(account, 'ema role')).toBeTrue();
  });
});
