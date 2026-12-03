import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { DemoProfile } from '../models/auth.model';
import { emptyWorkspace, reviewStep, WorkspaceConfiguration, WorkspaceSetup } from '../models/workspace-setup.model';
import { firstIncompleteStep, parseSetup } from '../models/workspace-setup.validation';
import { ThemePreference } from './theme.service';

export const workspaceSetupKey = (profile: DemoProfile): string =>
  'nexus-ui.workspace-setup.v1.' + encodeURIComponent(profile.email.trim().toLowerCase());

@Injectable({ providedIn: 'root' })
export class WorkspaceSetupService {
  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly memory = new Map<string, WorkspaceSetup>();
  private readonly storageProblems = new Set<string>();
  private readonly state = new BehaviorSubject<WorkspaceSetup | null>(null);
  private activeKey?: string;

  readonly state$ = this.state.asObservable();
  get storageIssue(): boolean { return !!this.activeKey && this.storageProblems.has(this.activeKey); }
  get current(): WorkspaceSetup | null { return this.state.value; }

  open(profile: DemoProfile, theme: ThemePreference): WorkspaceSetup {
    const key = workspaceSetupKey(profile);
    this.activeKey = key;
    const fallback = this.memory.get(key);
    let restored: WorkspaceSetup | null = null;
    if (!fallback) {
      try {
        const saved = this.browser?.localStorage.getItem(key);
        if (saved != null) {
          restored = parseSetup(JSON.parse(saved));
          if (!restored) { throw new Error('Invalid demo setup'); }
        }
      } catch {
        this.storageProblems.add(key);
      }
    }
    const current = fallback ?? restored ?? { config: emptyWorkspace(theme), step: 0, furthest: 0, completed: false };
    this.memory.set(key, current);
    this.state.next(current);
    return current;
  }

  save(draft: WorkspaceSetup): void {
    const checked = parseSetup({ ...draft, completed: false });
    if (checked && !this.current?.completed) {
      this.write(checked);
    }
  }

  complete(draft: WorkspaceSetup): boolean {
    const checked = parseSetup(draft);
    if (!this.activeKey || this.current?.completed || !checked || checked.step !== reviewStep
      || firstIncompleteStep(checked.config) !== reviewStep) {
      return false;
    }
    this.write({ ...checked, completed: true });
    return true;
  }

  updateCompleted(config: WorkspaceConfiguration): void {
    const current = this.current;
    const checked = current && parseSetup({ ...current, config });
    if (!this.activeKey || !current?.completed || !checked?.completed || !this.browser) { throw new Error('Enter a valid completed workspace configuration.'); }
    this.browser.localStorage.setItem(this.activeKey, JSON.stringify(checked));
    this.memory.set(this.activeKey, checked);
    this.storageProblems.delete(this.activeKey);
    this.state.next(checked);
  }

  reset(theme: ThemePreference): void {
    if (this.activeKey && !this.current?.completed) {
      this.write({ config: emptyWorkspace(theme), step: 0, furthest: 0, completed: false });
    }
  }

  private write(value: WorkspaceSetup): void {
    if (!this.activeKey) { return; }
    this.memory.set(this.activeKey, value);
    try {
      if (!this.browser) { throw new Error('Storage unavailable'); }
      this.browser.localStorage.setItem(this.activeKey, JSON.stringify(value));
      this.storageProblems.delete(this.activeKey);
    } catch {
      this.storageProblems.add(this.activeKey);
    }
    this.state.next(value);
  }
}
