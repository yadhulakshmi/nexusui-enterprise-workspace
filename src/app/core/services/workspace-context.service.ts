import { inject, Injectable } from '@angular/core';
import { combineLatest, map, shareReplay, startWith, Subject } from 'rxjs';

import { DemoProfile, roleLabels } from '../models/auth.model';
import { identities, methods, WorkspaceConfiguration, workspaceIdentifier } from '../models/workspace-setup.model';
import { DemoAuthService } from './demo-auth.service';
import { ThemeService } from './theme.service';
import { WorkspaceSetupService } from './workspace-setup.service';

export interface WorkspaceContext {
  readonly profile: DemoProfile;
  readonly role: string;
  readonly identifier: string;
  readonly configuration: WorkspaceConfiguration;
  readonly storageIssue: boolean;
}

@Injectable()
export class WorkspaceContextService {
  private readonly auth = inject(DemoAuthService);
  private readonly theme = inject(ThemeService);
  private readonly setup = inject(WorkspaceSetupService);

  private readonly refresh = new Subject<void>();
  readonly context$ = combineLatest([this.auth.session$, this.refresh.pipe(startWith(undefined))]).pipe(
    map(([session]) => this.forProfile(session?.profile ?? null)),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  get current(): WorkspaceContext | null {
    return this.forProfile(this.auth.session?.profile ?? null);
  }

  updateWorkspace(input: {name:string;description:string;methodology:string;identity:string}): void {
    const context = this.current;
    if (context?.profile.role !== 'administrator') { throw new Error('Only administrators can update workspace configuration.'); }
    const methodology = methods.find(item => item === input.methodology);
    const identity = identities.find(item => item === input.identity);
    if (!methodology || !identity || !input.name.trim()) { throw new Error('Enter a workspace name, methodology and accent.'); }
    this.setup.updateCompleted({ ...context.configuration, methodology,
      workspace: { ...context.configuration.workspace, name:input.name.trim(), description:input.description.trim(), identity } });
    this.refresh.next();
  }

  private forProfile(profile: DemoProfile | null): WorkspaceContext | null {
    if (!profile) {
      return null;
    }
    const state = this.setup.open(profile, this.theme.preference());
    return state.completed ? {
      profile,
      role: roleLabels[profile.role],
      identifier: workspaceIdentifier(state.config.workspace.name),
      configuration: state.config,
      storageIssue: this.setup.storageIssue
    } : null;
  }
}
