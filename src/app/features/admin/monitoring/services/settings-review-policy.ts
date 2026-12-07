import { ReviewView } from '../../../../shared/components/review-presentation/review-view';

const statuses = new Set<ReviewView['status']>([
  'loading',
  'empty',
  'unavailable',
  'denied',
  'error',
  'not-found',
]);

/** Allowlists verified AD26/AD34 system health fields and discards unverified ready payloads. */
export function projectSettingsReview(raw: ReviewView): ReviewView {
  if (!raw) return Object.freeze({ status: 'unavailable' });
  if (raw.status === 'ready') {
    const screen = raw.data?.screen;
    if (screen !== 'AD26' && screen !== 'AD34') {
      return Object.freeze({ status: 'unavailable' });
    }
    const fields: Record<string, { readonly value: string }> = {};
    const statusField = raw.data?.fields?.['status']?.value;
    if (typeof statusField === 'string') {
      fields['status'] = { value: statusField };
    }
    const checkedField = raw.data?.fields?.['checkedAtUtc']?.value;
    if (typeof checkedField === 'string') {
      fields['checkedAtUtc'] = { value: checkedField };
    }
    return Object.freeze({
      status: 'ready',
      data: Object.freeze({
        screen,
        resourceId: null,
        fields: Object.freeze(fields),
        rows: Object.freeze([]),
        authorizedModules: raw.data?.authorizedModules ?? Object.freeze([]),
      }),
    });
  }
  return Object.freeze({ status: statuses.has(raw.status) ? raw.status : 'unavailable' });
}
