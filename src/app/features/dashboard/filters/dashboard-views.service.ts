import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';

import { EnterpriseData } from '../../../core/models/enterprise-data.model';
import { readViews, SavedDashboardView } from './dashboard-saved-views';

@Injectable({ providedIn: 'root' })
export class DashboardViewsService {
  private readonly document = inject(DOCUMENT);
  private readonly fallback = new Map<string, string>();

  read(identity: string, data: EnterpriseData): readonly SavedDashboardView[] {
    const key = this.key(identity);
    if (this.fallback.has(key)) { return readViews(this.fallback.get(key) ?? null, data); }
    try { return readViews(this.document.defaultView?.localStorage.getItem(key) ?? null, data); }
    catch { return []; }
  }

  write(identity: string, views: readonly SavedDashboardView[]): boolean {
    const key = this.key(identity);
    const encoded = JSON.stringify({ version: 1, views });
    this.fallback.set(key, encoded);
    try {
      const storage = this.document.defaultView?.localStorage;
      if (!storage) { return false; }
      storage.setItem(key, encoded);
      return true;
    } catch { return false; }
  }

  private key(identity: string): string {
    return 'nexusui.dashboard-views.' + identity.trim().toLowerCase();
  }
}
