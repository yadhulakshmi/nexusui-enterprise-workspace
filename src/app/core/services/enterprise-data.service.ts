import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, InjectionToken, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, filter } from 'rxjs';

import { createEnterpriseDemo } from '../data/demo-enterprise-data';
import { EnterpriseCommand, EnterpriseOperationError, prepareEnterpriseOperation } from '../data/enterprise-operation';
import { restoreEnterprise } from '../data/enterprise-persistence';
import { EnterpriseData, utcDay } from '../models/enterprise-data.model';
import { WorkspaceContext, WorkspaceContextService } from './workspace-context.service';

export const ENTERPRISE_CLOCK = new InjectionToken<() => Date>('Enterprise demo clock', {
  providedIn: 'root', factory: () => () => new Date()
});

function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

@Injectable()
export class EnterpriseDataService {
  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly clock = inject(ENTERPRISE_CLOCK);
  private readonly context = inject(WorkspaceContextService);
  private readonly state = new BehaviorSubject<EnterpriseData | null>(null);
  readonly data$ = this.state.pipe(filter((data): data is EnterpriseData => !!data));
  private identity?: string;
  private seed?: EnterpriseData;
  private storedStateUnreadable = false;
  storageNotice = '';

  constructor() {
    this.context.context$.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(context => this.open(context));
  }

  get current(): EnterpriseData | null { return this.state.value; }

  execute(command: EnterpriseCommand): string {
    const context = this.context.current;
    const data = this.current;
    const seed = this.seed;
    if (!context || !data || !seed || this.key(context) !== this.identity) { throw new EnterpriseOperationError('workspace-unavailable', 'The demo workspace is unavailable.'); }
    if (this.storedStateUnreadable) {
      throw new EnterpriseOperationError('invalid-state', 'Existing workspace data could not be read. Changes were blocked to preserve its stored record.');
    }
    const actor = {
      role: context.profile.role, actor: context.profile.name, identity: context.profile.email.trim().toLowerCase(), timestamp: this.clock().toISOString(),
      makeId: () => this.browser!.crypto.randomUUID()
    };
    const mutation = prepareEnterpriseOperation({ command, data, seed, actor });
    if (mutation.kind === 'rejected') { throw mutation.error; }
    if (mutation.kind === 'unchanged') { return mutation.id; }
    try {
      const storage = this.browser?.localStorage;
      if (!storage) { throw new Error('Storage unavailable'); }
      storage.setItem(this.identity, JSON.stringify({ version: 3, seedDay: seed.asOf, ...mutation.payload }));
    } catch {
      throw new EnterpriseOperationError('storage-write-failed', 'Browser storage could not save the changes. No changes were applied.');
    }
    this.storageNotice = '';
    this.state.next(freeze(mutation.data));
    return mutation.id;
  }

  resetDemo(): void {
    const context = this.context.current;
    if (!context || context.profile.role !== 'administrator' || this.key(context) !== this.identity) {
      throw new Error('Only administrators can reset the current demo dataset.');
    }
    const seed = freeze(createEnterpriseDemo(utcDay(this.clock())));
    try {
      const storage = this.browser?.localStorage;
      if (!storage) { throw new Error('Storage unavailable'); }
      storage.removeItem(this.key(context));
    } catch {
      throw new EnterpriseOperationError('storage-write-failed', 'Browser storage could not reset the demo. No changes were applied.');
    }
    this.seed = seed;
    this.storedStateUnreadable = false;
    this.storageNotice = '';
    this.state.next(seed);
  }

  private open(context: WorkspaceContext | null): void {
    const key = context ? this.key(context) : undefined;
    if (key === this.identity) { return; }
    this.identity = key;
    this.storedStateUnreadable = false;
    this.storageNotice = '';
    if (!key) { this.seed = undefined; this.state.next(null); return; }
    const asOf = utcDay(this.clock());
    let restored: ReturnType<typeof restoreEnterprise>;
    try {
      const storage = this.browser?.localStorage;
      if (!storage) { throw new Error('Storage unavailable'); }
      const raw = storage.getItem(key);
      if (raw !== null) {
        restored = restoreEnterprise(JSON.parse(raw));
        if (!restored) { this.storedStateUnreadable = true; }
      }
    } catch { this.storedStateUnreadable = true; }
    if (this.storedStateUnreadable) {
      this.storageNotice = 'Saved workspace data could not be read. The original demo dataset is displayed as read-only.';
    }
    this.seed = freeze(restored?.seed ?? createEnterpriseDemo(asOf));
    this.state.next(freeze(restored ? { ...restored.data, asOf } : this.seed));
  }

  private key(context: WorkspaceContext): string {
    return 'nexusui.enterprise.' + context.profile.email.trim().toLowerCase();
  }
}
