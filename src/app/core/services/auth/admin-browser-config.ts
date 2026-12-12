import { AdminRead, adminReads } from './admin-reads';
import { isModuleScope } from '../../models/module-scope/module-scope';
import { PermissionDefinition, PermissionGrant } from '../../models/permissions/permission';

const globalOnly = [
  'admin.grant.read', 'admin.audit.read', 'system.health.read', 'users.standing.read',
  'users.standing.restrict', 'finance.reconciliation.read', 'finance.reconciliation.resolve',
];
const moduleRequired = [
  'moderation.case.read', 'moderation.case.assign', 'moderation.case.decide',
  'safety.report.read', 'safety.ai.review', 'safety.enforcement.apply',
];
// Keep scope semantics aligned with backend ApprovedAdminPermissions.cs.
export const approvedAdminPermissions: readonly PermissionDefinition[] = Object.freeze([
  ...globalOnly.map((permission) => ({ permission, moduleScoped: false })),
  ...moduleRequired.map((permission) => ({ permission, moduleScoped: true })),
  ...['admin.grant.issue', 'admin.grant.revoke'].map((permission) => ({
    permission, moduleScoped: true, accountWideAllowed: true,
  })),
  { permission: 'learning.catalogue.publish', moduleScoped: true, fixedModule: 'learning' },
  { permission: 'hobbies.map.moderation', moduleScoped: true, fixedModule: 'hobbies' },
].map((entry) => Object.freeze(entry as PermissionDefinition)));

export interface AdminBrowserConfig {
  readonly projectUrl: string;
  readonly publishableKey: string;
  readonly enrollment: 'pre-enrolled' | 'allow-totp-enrollment';
  readonly landingPath: string;
  readonly readReviews?: readonly AdminRead[];
  readonly aiSafetyReviewEnabled: boolean;
  readonly moderationCaseQueueEnabled?: boolean;
  readonly routePermissions: Readonly<Record<string, PermissionGrant>>;
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function parseAdminBrowserConfig(value: unknown): AdminBrowserConfig | null {
  if (!object(value) || Object.keys(value).some((key) =>
    !['projectUrl', 'publishableKey', 'enrollment', 'landingPath', 'routePermissions', 'readReviews', 'aiSafetyReviewEnabled', 'moderationCaseQueueEnabled'].includes(key)))
    return null;
  const { projectUrl, publishableKey, enrollment, landingPath, routePermissions, readReviews } = value;
  if (
    typeof projectUrl !== 'string' || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(projectUrl) ||
    typeof publishableKey !== 'string' || !/^sb_publishable_[A-Za-z0-9_-]{12,200}$/.test(publishableKey) ||
    (enrollment !== 'pre-enrolled' && enrollment !== 'allow-totp-enrollment') ||
    typeof landingPath !== 'string' || !/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(landingPath) ||
    !object(routePermissions) ||
    (value['aiSafetyReviewEnabled'] !== undefined && typeof value['aiSafetyReviewEnabled'] !== 'boolean') ||
    (value['moderationCaseQueueEnabled'] !== undefined && typeof value['moderationCaseQueueEnabled'] !== 'boolean')
  ) return null;
  const entries = Object.entries(routePermissions);
  if (!entries.length || entries.length > 79) return null;
  const approved: Record<string, PermissionGrant> = Object.create(null);
  for (const [path, grant] of entries) {
    if (!/^[a-z0-9-]+(?:\/(?:[a-z0-9-]+|:[a-zA-Z][a-zA-Z0-9]*))*$/.test(path) ||
        path === 'auth' || path.startsWith('auth/') || !object(grant) ||
        Object.keys(grant).some((key) => key !== 'permission' && key !== 'module')) return null;
    const def = approvedAdminPermissions.find((item) => item.permission === grant['permission']);
    const module = grant['module'];
    if (!def) return null;
    if (module === undefined) {
      if (def.moduleScoped && !def.accountWideAllowed) return null;
      approved[path] = Object.freeze({ permission: def.permission });
    } else {
      if (!def.moduleScoped || !isModuleScope(module) || (def.fixedModule && def.fixedModule !== module))
        return null;
      approved[path] = Object.freeze({ permission: def.permission, module });
    }
  }
  if (!approved[landingPath.slice(1)]) return null;
  const enabled: AdminRead[] = [];
  if (readReviews !== undefined) {
    if (!Array.isArray(readReviews) || readReviews.length > 2) return null;
    for (const read of readReviews) {
      if ((read !== 'health' && read !== 'grantAudit') || enabled.includes(read)) return null;
      const { route, permission } = adminReads[read as AdminRead];
      if (approved[route]?.permission !== permission || approved[route]?.module !== undefined)
        return null;
      enabled.push(read);
    }
  }
  const aiSafetyReviewEnabled = value['aiSafetyReviewEnabled'] === true;
  if (aiSafetyReviewEnabled) {
    const expected = { permission: 'safety.ai.review', module: 'social' };
    for (const path of ['ai-safety', 'ai-safety/:id', 'ai-safety/:id/review']) {
      const grant = approved[path];
      if (grant?.permission !== expected.permission || grant.module !== expected.module) return null;
    }
  }
  return Object.freeze({
    ...(readReviews !== undefined ? { readReviews: Object.freeze(enabled) } : {}),
    ...(value['moderationCaseQueueEnabled'] === true ? { moderationCaseQueueEnabled: true } : {}),
    projectUrl: new URL(projectUrl).origin, publishableKey, enrollment, landingPath,
    aiSafetyReviewEnabled, routePermissions: Object.freeze(approved),
  });
}
