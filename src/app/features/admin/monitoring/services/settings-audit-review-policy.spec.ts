import { describe, expect, it } from 'vitest';
import { projectSettingsReview } from './settings-review-policy';
import { projectAuditReview } from '../../audit-logs/services/audit-review-policy';

describe('Verified AD26/AD34 and AD27 review policies', () => {
  it('projectSettingsReview preserves AD26/AD34 ready fields while discarding unverified payloads', () => {
    const ready = projectSettingsReview({
      status: 'ready',
      data: {
        screen: 'AD26',
        resourceId: null,
        fields: {
          status: { value: 'ok' },
          checkedAtUtc: { value: '2026-12-07T00:00:00Z' },
          secretExtra: { value: 'must-be-dropped' },
        },
        rows: [],
        authorizedModules: ['social'],
      },
    });
    expect(ready.status).toBe('ready');
    expect(ready.data?.fields?.['status']?.value).toBe('ok');
    expect(ready.data?.fields?.['secretExtra']).toBeUndefined();

    expect(
      projectSettingsReview({
        status: 'ready',
        data: { screen: 'AD35', resourceId: null, fields: {}, rows: [], authorizedModules: [] },
      }).status,
    ).toBe('unavailable');
    expect(projectSettingsReview({ status: 'denied' }).status).toBe('denied');
    expect(projectSettingsReview({ status: 'unavailable' }).status).toBe('unavailable');
  });

  it('projectAuditReview preserves AD27 ready entries while discarding unverified payloads', () => {
    const ready = projectAuditReview({
      status: 'ready',
      data: {
        screen: 'AD27',
        resourceId: null,
        fields: {},
        rows: [
          {
            id: 'entry-1',
            variant: 0,
            fields: {
              permission: { value: 'admin.audit.read' },
              outcome: { value: 'allowed' },
              rawBody: { value: 'must-be-dropped' },
            },
          },
        ],
        authorizedModules: ['social'],
      },
    });
    expect(ready.status).toBe('ready');
    expect(ready.data?.rows).toHaveLength(1);
    expect(ready.data?.rows?.[0]?.fields?.['permission']?.value).toBe('admin.audit.read');
    expect(ready.data?.rows?.[0]?.fields?.['rawBody']).toBeUndefined();

    expect(
      projectAuditReview({
        status: 'ready',
        data: { screen: 'AD05', resourceId: null, fields: {}, rows: [], authorizedModules: [] },
      }).status,
    ).toBe('unavailable');
    expect(projectAuditReview({ status: 'denied' }).status).toBe('denied');
    expect(projectAuditReview({ status: 'unavailable' }).status).toBe('unavailable');
  });
});
