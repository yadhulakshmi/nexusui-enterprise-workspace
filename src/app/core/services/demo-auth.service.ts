import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { AuthResult, demoPassword, demoProfiles, DemoProfile, DemoSession } from '../models/auth.model';

export const demoSessionKey = 'nexus-ui.demo-session.v1';
type StorageName = 'sessionStorage' | 'localStorage';

function normalizedEmail(value: string): string {
  return value.trim().toLowerCase();
}

function validEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function restoreProfile(value: unknown): DemoProfile | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const candidate = value as Partial<DemoProfile>;
  if (typeof candidate.email !== 'string') {
    return null;
  }
  const email = normalizedEmail(candidate.email);
  const preset = demoProfiles.find(profile => profile.email === email);
  if (candidate.source === 'preset') {
    return preset ?? null;
  }
  if (candidate.source !== 'registration' || preset || candidate.role !== 'team-member'
    || !validEmail(email) || typeof candidate.name !== 'string'
    || !candidate.name.trim() || candidate.name.length > 80) {
    return null;
  }
  return { name: candidate.name.trim(), email, role: 'team-member', source: 'registration' };
}

@Injectable({ providedIn: 'root' })
export class DemoAuthService {
  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly registered = new Map<string, DemoProfile>();
  private notice: string | null = null;
  private readonly state = new BehaviorSubject<DemoSession | null>(this.restore());

  readonly session$ = this.state.asObservable();

  get session(): DemoSession | null {
    return this.state.value;
  }

  get localProfiles(): readonly DemoProfile[] {
    return Array.from(this.registered.values());
  }

  takeStorageNotice(): string | null {
    const notice = this.notice;
    this.notice = null;
    return notice;
  }

  login(email: string, password: string, remember: boolean): AuthResult {
    const profile = demoProfiles.find(item => item.email === normalizedEmail(email));
    return profile && password === demoPassword
      ? this.start(profile, remember)
      : { ok: false, reason: 'invalid-credentials' };
  }

  register(name: string, address: string): AuthResult {
    const email = normalizedEmail(address);
    const displayName = name.trim();
    if (!displayName || displayName.length > 80 || !validEmail(email)) {
      return { ok: false, reason: 'invalid-profile' };
    }
    if (demoProfiles.some(profile => profile.email === email) || this.registered.has(email)) {
      return { ok: false, reason: 'duplicate-identity' };
    }
    const profile: DemoProfile = { name: displayName, email, role: 'team-member', source: 'registration' };
    this.registered.set(email, profile);
    return this.start(profile, false);
  }

  useLocalProfile(email: string, remember: boolean): AuthResult {
    const profile = this.registered.get(normalizedEmail(email));
    return profile ? this.start(profile, remember) : { ok: false, reason: 'invalid-credentials' };
  }

  logout(): void {
    this.clearStoredSessions();
    this.state.next(null);
  }

  private start(profile: DemoProfile, remember: boolean): AuthResult {
    this.clearStoredSessions();
    const session: DemoSession = {
      profile, persistence: remember ? 'remembered' : 'tab', startedAt: Date.now()
    };
    try {
      this.browser?.[remember ? 'localStorage' : 'sessionStorage'].setItem(demoSessionKey, JSON.stringify(session));
    } catch {
      this.notice = 'Browser storage is unavailable. This demo session may not survive a refresh.';
    }
    this.state.next(session);
    return { ok: true, session };
  }

  private restore(): DemoSession | null {
    return this.read('sessionStorage', 'tab') ?? this.read('localStorage', 'remembered');
  }

  private read(storage: StorageName, persistence: DemoSession['persistence']): DemoSession | null {
    try {
      const entry = this.browser?.[storage].getItem(demoSessionKey);
      if (entry == null) {
        return null;
      }
      const saved = JSON.parse(entry) as Partial<DemoSession> | null;
      const profile = restoreProfile(saved?.profile);
      if (profile && saved?.persistence === persistence
        && typeof saved.startedAt === 'number' && Number.isSafeInteger(saved.startedAt)
        && saved.startedAt > 0 && saved.startedAt <= 8.64e15) {
        if (profile.source === 'registration') {
          this.registered.set(profile.email, profile);
        }
        return { profile, persistence, startedAt: saved.startedAt };
      }
    } catch {
      // Keep other storage available when one area is blocked or contains invalid JSON.
    }
    this.remove(storage);
    this.notice = 'A saved demo session could not be read. You can continue with a demo identity.';
    return null;
  }

  private clearStoredSessions(): void {
    this.remove('sessionStorage');
    this.remove('localStorage');
  }

  private remove(storage: StorageName): void {
    try {
      this.browser?.[storage].removeItem(demoSessionKey);
    } catch {
      this.notice = 'Browser storage could not be updated. Saved demo session changes may not persist.';
    }
  }
}
