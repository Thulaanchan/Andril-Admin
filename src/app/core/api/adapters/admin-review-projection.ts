import {
  ReviewView,
  minimizeReview,
} from '../../../shared/components/review-presentation/review-view';
import { ModuleScope } from '../../models/module-scope/module-scope';
export interface ReviewProjectionPolicy {
  readonly screen: string;
  readonly fields: readonly string[];
  readonly rowFields: Readonly<Record<string, readonly string[]>>;
}
// Explicit allowlist for denied presentation. No raw dossier, private notes, media, tokens or extra metadata is copied.
export function projectDeniedReview(
  raw: ReviewView,
  modules: readonly ModuleScope[],
  policy: ReviewProjectionPolicy,
): ReviewView {
  if (
    !raw ||
    !['ready', 'loading', 'empty', 'denied', 'error', 'unavailable', 'not-found'].includes(
      raw.status,
    )
  )
    return Object.freeze({ status: 'unavailable' });
  const clean = minimizeReview(raw, modules);
  if (clean.status !== 'ready' || !clean.data) return clean;
  if (clean.data.screen !== policy.screen) return Object.freeze({ status: 'not-found' });
  const allowedFields = (fields: typeof clean.data.fields, keys: readonly string[]) =>
    Object.fromEntries(
      Object.entries(fields).filter(
        ([k, v]) => keys.includes(k) && typeof v.value === 'string' && v.value.length <= 512,
      ),
    );
  return minimizeReview(
    {
      status: 'ready',
      data: {
        screen: policy.screen,
        resourceId: clean.data.resourceId,
        resourceModule: clean.data.resourceModule,
        authorizedModules: clean.data.authorizedModules,
        // These queue totals span all three modules; partial authority cannot reveal global aggregates.
        fields:
          clean.data.authorizedModules.length === 3 || policy.screen === 'AD16'
            ? allowedFields(clean.data.fields, policy.fields)
            : {},
        rows: clean.data.rows
          .filter(
            (row) =>
              !!row.module &&
              clean.data!.authorizedModules.includes(row.module) &&
              Object.hasOwn(policy.rowFields, String(row.variant)),
          )
          .map((row) => ({
            ...row,
            filters: Object.fromEntries(
              Object.entries(row.filters ?? {}).filter(([key]) => key === '0'),
            ),
            categories:
              policy.screen === 'AD17' && row.channelKind
                ? [
                    {
                      chat: 'Chat Misconduct Queue',
                      'live-stream': 'Live Stream Safety Flags',
                      call: 'Call Disputes',
                    }[row.channelKind],
                  ]
                : [],
            fields: allowedFields(row.fields, policy.rowFields[String(row.variant)] ?? []),
          })),
      },
    },
    modules,
  );
}
