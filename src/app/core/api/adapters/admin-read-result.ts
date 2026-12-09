import { isModuleScope, ModuleScope } from '../../models/module-scope/module-scope';
import { AdminRead } from '../../services/auth/admin-reads';
import { approvedAdminPermissions } from '../../services/auth/admin-browser-config';
import { isNonEmptyUuid, isUtcTimestamp } from './api-field-validation';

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
  | { kind: 'empty' | 'unauthorized' | 'forbidden' | 'unavailable' | 'invalid-response' };

export function projectAdminRead(read: AdminRead, body: Record<string, unknown>): AdminReadResult {
  if (read === 'health') {
    const { status, checkedAtUtc, modules } = body;
    if (
      status !== 'ready' ||
      !isUtcTimestamp(checkedAtUtc) ||
      !Array.isArray(modules) ||
      !modules.every(isModuleScope)
    )
      return { kind: 'invalid-response' };
    return { kind: 'ready', health: { checkedAtUtc, modules: [...new Set(modules)] } };
  }

  const invalid = { kind: 'invalid-response' } as const;
  if (!Array.isArray(body['entries']) || body['entries'].length > 100) return invalid;

  const seen = new Set<string>();
  const entries: GrantAuditRow[] = [];
  for (const value of body['entries']) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid;
    const {
      requestKey,
      subjectId,
      operatorSubjectId,
      permission,
      moduleScope,
      operation,
      intentHash,
      resultingRevision,
      recordedAtUtc,
    } = value;
    const definition = approvedAdminPermissions.find((item) => item.permission === permission);
    if (
      !isNonEmptyUuid(requestKey) ||
      seen.has(requestKey.toLowerCase()) ||
      !isNonEmptyUuid(subjectId) ||
      !isNonEmptyUuid(operatorSubjectId) ||
      typeof intentHash !== 'string' ||
      !/^[0-9A-F]{64}$/.test(intentHash) ||
      !Number.isSafeInteger(resultingRevision) ||
      resultingRevision <= 0 ||
      !definition ||
      (moduleScope === null
        ? definition.moduleScoped && !definition.accountWideAllowed
        : !definition.moduleScoped ||
          !isModuleScope(moduleScope) ||
          (!!definition.fixedModule && definition.fixedModule !== moduleScope)) ||
      (operation !== 'Grant' && operation !== 'Revoke') ||
      !isUtcTimestamp(recordedAtUtc)
    )
      return invalid;

    seen.add(requestKey.toLowerCase());
    entries.push({ permission: definition.permission, moduleScope, operation, recordedAtUtc });
  }
  return entries.length ? { kind: 'ready', entries } : { kind: 'empty' };
}
