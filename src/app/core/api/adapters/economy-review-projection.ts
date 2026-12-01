import {
  ReviewView,
  ReviewRow,
  DisplayField,
  minimizeReview,
} from '../../../shared/components/review-presentation/review-view';
import { ModuleScope, isModuleScope } from '../../models/module-scope/module-scope';

// Internal presentation policy, never an API DTO, financial permission or settlement contract.
export interface EconomyReviewPolicy {
  readonly screen: string;
  readonly fields: readonly string[];
  readonly rowFields: Readonly<Record<string, readonly string[]>>;
  readonly moduleScoped?: boolean;
  readonly requiredModule?: ModuleScope;
}
const statuses = ['ready', 'loading', 'empty', 'unavailable', 'denied', 'error', 'not-found'];
const identifier = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value);
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
export function projectEconomyReview(
  raw: ReviewView,
  modules: readonly ModuleScope[],
  policy: EconomyReviewPolicy,
): ReviewView {
  const unavailable = (): ReviewView => Object.freeze({ status: 'unavailable' });
  if (!raw || !statuses.includes(raw.status)) return unavailable();
  if (raw.status !== 'ready') return Object.freeze({ status: raw.status });
  const data = raw.data;
  if (!data || data.screen !== policy.screen) return Object.freeze({ status: 'not-found' });
  if (!object(data.fields) || !Array.isArray(data.rows) || !Array.isArray(data.authorizedModules))
    return unavailable();
  if (data.resourceId != null && !identifier(data.resourceId))
    return Object.freeze({ status: 'not-found' });
  const allowed = [
    ...new Set(modules.filter((m) => isModuleScope(m) && data.authorizedModules.includes(m))),
  ];
  if (
    (policy.requiredModule && !allowed.includes(policy.requiredModule)) ||
    (policy.moduleScoped && allowed.length === 0) ||
    (data.resourceModule && !allowed.includes(data.resourceModule))
  )
    return Object.freeze({ status: 'denied' });
  const fields: Record<string, DisplayField> = {};
  // Only explicitly scoped numeric reward telemetry is supported. Prices, currency, SKUs,
  // Premium entitlements and financial totals have no approved presentation contract.
  for (const key of policy.fields) {
    const field = data.fields[key];
    if (
      field &&
      !field.restricted &&
      !field.disclosure &&
      typeof field.value === 'string' &&
      /^\d[\d,]*(?: (?:FP|Awards|POIs))?$/.test(field.value)
    )
      fields[key] = { value: field.value };
  }
  const rows: ReviewRow[] = [];
  const seen = new Set<string>();
  for (const row of data.rows) {
    if (
      !row ||
      !identifier(row.id) ||
      seen.has(row.id) ||
      !Number.isInteger(row.variant) ||
      !object(row.fields)
    )
      return unavailable();
    seen.add(row.id);
    const keys = policy.rowFields[String(row.variant)];
    if (!keys) continue;
    if (
      (policy.requiredModule || policy.moduleScoped) &&
      (!row.module ||
        !allowed.includes(row.module) ||
        (policy.requiredModule && row.module !== policy.requiredModule))
    )
      continue;
    const safe: Record<string, DisplayField> = {};
    // A row can expose only its own opaque reference, a valid display timestamp and its
    // independently scoped product-module label; no account/private metadata is retained.
    safe[keys[0]] = { value: row.id };
    const timestamp = row.fields[keys[1]];
    if (
      timestamp &&
      !timestamp.restricted &&
      !timestamp.disclosure &&
      typeof timestamp.value === 'string' &&
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(?::\d{2})? UTC$/.test(timestamp.value)
    )
      safe[keys[1]] = { value: timestamp.value };
    if (keys[2] && policy.moduleScoped && row.module)
      safe[keys[2]] = {
        value: row.module[0].toUpperCase() + row.module.slice(1),
        module: row.module,
      };
    rows.push({
      id: row.id,
      variant: row.variant,
      ...((policy.requiredModule || policy.moduleScoped) && row.module
        ? { module: row.module }
        : {}),
      fields: safe,
    });
  }
  return minimizeReview(
    {
      status: 'ready',
      data: {
        screen: policy.screen,
        resourceId: data.resourceId,
        resourceModule: policy.requiredModule ?? data.resourceModule,
        authorizedModules: allowed,
        fields,
        rows,
      },
    },
    allowed,
  );
}
