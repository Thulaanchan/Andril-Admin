import { isModuleScope, ModuleScope } from '../../models/module-scope/module-scope';
import { AdminRead } from '../../services/auth/admin-reads';
import { isUtcTimestamp } from './api-field-validation';

export interface HealthSummary {
  readonly checkedAtUtc: string;
  readonly modules: readonly ModuleScope[];
}

interface GrantAuditRow {
  readonly permission: string;
  readonly moduleScope: ModuleScope | null;
  readonly operation: 'Grant' | 'Revoke';
  readonly recordedAtUtc: string;
}

export type AdminReadResult =
  | { kind: 'ready'; health: HealthSummary }
  | { kind: 'ready'; entries: readonly GrantAuditRow[] }
  | { kind: 'empty' | 'unauthorized' | 'forbidden' | 'unavailable' };

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) &&
    Number.isFinite(Date.parse(value));
}

export function projectAdminRead(read: AdminRead, body: Record<string, unknown>): AdminReadResult {
  if (read === 'health') {
    const { status, checkedAtUtc, modules } = body;
    if (status !== 'ready' || !isUtcTimestamp(checkedAtUtc) ||
        !Array.isArray(modules) || !modules.every(isModuleScope)) return { kind: 'unavailable' };
    return { kind: 'ready', health: { checkedAtUtc, modules: [...new Set(modules)] } };
  }

  if (!Array.isArray(body['entries']) || body['entries'].length > 100) return { kind: 'unavailable' };
  const entries: GrantAuditRow[] = [];
  for (const value of body['entries']) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { kind: 'unavailable' };
    const { permission, moduleScope, operation, recordedAtUtc } = value;
    if (typeof permission !== 'string' || !/^[a-z][a-z0-9.]{1,79}$/.test(permission) ||
        (moduleScope !== null && !isModuleScope(moduleScope)) ||
        (operation !== 'Grant' && operation !== 'Revoke') || !isTimestamp(recordedAtUtc))
      return { kind: 'unavailable' };
    // Only authorization history metadata enters presentation state.
    entries.push({ permission, moduleScope, operation, recordedAtUtc });
  }
  return entries.length ? { kind: 'ready', entries } : { kind: 'empty' };
}
