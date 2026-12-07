import { ReviewView } from '../../../../shared/components/review-presentation/review-view';

const statuses = new Set<ReviewView['status']>([
  'loading',
  'empty',
  'unavailable',
  'denied',
  'error',
  'not-found',
]);

/** Allowlists verified AD27 audit entries and discards unverified ready payloads. */
export function projectAuditReview(raw: ReviewView): ReviewView {
  if (!raw) return Object.freeze({ status: 'unavailable' });
  if (raw.status === 'ready') {
    if (raw.data?.screen !== 'AD27') {
      return Object.freeze({ status: 'unavailable' });
    }
    const rows = (raw.data.rows ?? []).map((row, index) =>
      Object.freeze({
        id: String(index),
        variant: 0,
        fields: Object.freeze({
          permission: { value: String(row.fields?.['permission']?.value ?? '') },
          outcome: { value: String(row.fields?.['outcome']?.value ?? '') },
        }),
      }),
    );
    return Object.freeze({
      status: 'ready',
      data: Object.freeze({
        screen: 'AD27',
        resourceId: null,
        fields: Object.freeze({}),
        rows: Object.freeze(rows),
        authorizedModules: raw.data.authorizedModules ?? Object.freeze([]),
      }),
    });
  }
  return Object.freeze({ status: statuses.has(raw.status) ? raw.status : 'unavailable' });
}
