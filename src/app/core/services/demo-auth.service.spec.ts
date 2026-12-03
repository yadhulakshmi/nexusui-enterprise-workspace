import { DOCUMENT } from '@angular/common';
import { Injector } from '@angular/core';

import { demoPassword } from '../models/auth.model';
import { DemoAuthService, demoSessionKey } from './demo-auth.service';

function memoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() { return entries.size; },
    clear: () => entries.clear(),
    getItem: key => entries.get(key) ?? null,
    key: index => Array.from(entries.keys())[index] ?? null,
    removeItem: key => { entries.delete(key); },
    setItem: (key, value) => { entries.set(key, value); }
  };
}

describe('DemoAuthService', () => {
  let tabStorage: Storage;
  let rememberedStorage: Storage;

  function create(browser = { sessionStorage: tabStorage, localStorage: rememberedStorage }): DemoAuthService {
    return Injector.create({ providers: [
      DemoAuthService,
      { provide: DOCUMENT, useValue: { defaultView: browser } }
    ] }).get(DemoAuthService);
  }

  beforeEach(() => {
    tabStorage = memoryStorage();
    rememberedStorage = memoryStorage();
  });

  it('publishes a normalized preset login and restores the tab session without credentials', () => {
    const auth = create();
    const seen: Array<string | undefined> = [];
    const subscription = auth.session$.subscribe(session => seen.push(session?.profile.role));
    expect(auth.login(' MANAGER@EXAMPLE.COM ', demoPassword, false).ok).toBeTrue();
    expect(seen).toEqual([undefined, 'project-manager']);
    const saved = tabStorage.getItem(demoSessionKey)!;
    expect(saved).not.toContain(demoPassword);
    expect(rememberedStorage.getItem(demoSessionKey)).toBeNull();
    expect(create().session?.profile.email).toBe('manager@example.com');
    subscription.unsubscribe();
  });

  it('rejects unknown identities and invalid passwords without creating a session', () => {
    const auth = create();
    expect(auth.login('other@example.com', demoPassword, false)).toEqual({ ok: false, reason: 'invalid-credentials' });
    expect(auth.login('admin@example.com', 'wrong', true)).toEqual({ ok: false, reason: 'invalid-credentials' });
    expect(auth.session).toBeNull();
    expect(rememberedStorage.length).toBe(0);
    expect(tabStorage.length).toBe(0);
  });

  it('creates a team-member profile, detects duplicate identities, and resumes a local demo profile', () => {
    const auth = create();
    expect(auth.register(' ', 'sample@example.com').ok).toBeFalse();
    expect(auth.register('Sample', 'bad-address').ok).toBeFalse();
    expect(auth.register('Sample', ' MEMBER@EXAMPLE.COM ')).toEqual({ ok: false, reason: 'duplicate-identity' });
    expect(auth.register(' Casey Demo ', 'Casey@example.com').ok).toBeTrue();
    expect(auth.session?.profile).toEqual({ name: 'Casey Demo', email: 'casey@example.com', role: 'team-member', source: 'registration' });
    auth.logout();
    expect(auth.register('Other Casey', 'casey@example.com')).toEqual({ ok: false, reason: 'duplicate-identity' });
    expect(auth.useLocalProfile('casey@example.com', false).ok).toBeTrue();
    expect(auth.session?.profile.role).toBe('team-member');
  });

  it('remembers an opted-in session and removes both storage copies on sign-out', () => {
    const auth = create();
    auth.login('member@example.com', demoPassword, false);
    auth.login('admin@example.com', demoPassword, true);
    expect(tabStorage.getItem(demoSessionKey)).toBeNull();
    expect(rememberedStorage.getItem(demoSessionKey)).not.toBeNull();
    const restored = create();
    expect(restored.session?.persistence).toBe('remembered');
    expect(restored.session?.profile.role).toBe('administrator');
    restored.logout();
    expect(restored.session).toBeNull();
    expect(create().session).toBeNull();
  });

  it('removes corrupted entries and prevents an elevated registration role from being restored', () => {
    tabStorage.setItem(demoSessionKey, 'invalid-json');
    rememberedStorage.setItem(demoSessionKey, JSON.stringify({
      profile: { name: 'Fictional', email: 'fictional@example.com', role: 'administrator', source: 'registration' },
      persistence: 'remembered', startedAt: 1
    }));
    const auth = create();
    expect(auth.session).toBeNull();
    expect(tabStorage.length).toBe(0);
    expect(rememberedStorage.length).toBe(0);
    expect(auth.takeStorageNotice()).toContain('could not be read');
    rememberedStorage.setItem(demoSessionKey, JSON.stringify({
      profile: { email: 'admin@example.com', source: 'preset' },
      persistence: 'remembered', startedAt: Number.MAX_SAFE_INTEGER
    }));
    expect(create().session).toBeNull();
  });

  it('keeps a usable in-memory session when the browser denies storage access', () => {
    const auth = create({
      get sessionStorage(): Storage { throw new Error('Storage unavailable'); },
      get localStorage(): Storage { throw new Error('Storage unavailable'); }
    });
    expect(auth.session).toBeNull();
    expect(auth.takeStorageNotice()).toBeTruthy();
    expect(auth.login('member@example.com', demoPassword, true).ok).toBeTrue();
    expect(auth.session?.profile.email).toBe('member@example.com');
    expect(auth.takeStorageNotice()).toContain('may not survive');
    auth.logout();
    expect(auth.session).toBeNull();
  });
});
