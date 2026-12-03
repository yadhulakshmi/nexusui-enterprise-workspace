import { EnterpriseData } from '../../../core/models/enterprise-data.model';
import { DashboardFilter } from '../dashboard-metrics';
import { normalizeScope } from './dashboard-scope';

export interface SavedDashboardView { readonly name: string; readonly scope: DashboardFilter; }
export const viewLimit = 8;
export const viewNameLimit = 40;

export function validViewName(name: string, views: readonly SavedDashboardView[], current?: string): boolean {
  const trimmed = name.trim();
  return !!trimmed && trimmed.length <= viewNameLimit &&
    !views.some(view => view.name !== current && view.name.toLowerCase() === trimmed.toLowerCase());
}

export function readViews(value: string | null, data: EnterpriseData): readonly SavedDashboardView[] {
  let decoded: unknown;
  try { decoded = JSON.parse(value ?? 'null'); } catch { return []; }
  if (!decoded || typeof decoded !== 'object') { return []; }
  const { version, views } = decoded as { version?: unknown; views?: unknown };
  if (version !== 1 || !Array.isArray(views)) { return []; }
  const result: SavedDashboardView[] = [];
  for (const row of views.slice(0, viewLimit)) {
    if (!row || typeof row.name !== 'string' || !validViewName(row.name, result) || !row.scope ||
      typeof row.scope !== 'object' || Array.isArray(row.scope)) { continue; }
    result.push({ name: row.name.trim(), scope: normalizeScope(row.scope, data) });
  }
  return result;
}
