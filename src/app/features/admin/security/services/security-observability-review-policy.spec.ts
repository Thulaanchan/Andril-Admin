import { describe, expect, it } from 'vitest';
import { projectSecurityObservabilityReview } from './security-observability-review-policy';

describe('projectSecurityObservabilityReview', () => {
  it('discards incident, event, address, and evidence payloads before presentation', () => {
    const result = projectSecurityObservabilityReview({
      status: 'ready',
      data: {
        screen: 'AD37',
        resourceId: 'PRIVATE-INCIDENT-MARKER',
        authorizedModules: ['learning'],
        fields: {
          origin: { value: 'PRIVATE-IP-MARKER' },
          evidence: { value: 'PRIVATE-EVIDENCE-MARKER' },
        },
        rows: [
          {
            id: 'PRIVATE-EVENT-MARKER',
            variant: 1,
            fields: { detail: { value: 'PRIVATE-DETAIL-MARKER' } },
          },
        ],
      },
    });
    expect(result).toEqual({ status: 'unavailable' });
    expect(JSON.stringify(result)).not.toMatch(
      /PRIVATE-(INCIDENT|IP|EVIDENCE|EVENT|DETAIL)-MARKER/,
    );
  });

  it('retains only the safe state tag and drops provider error details', () => {
    expect(projectSecurityObservabilityReview({ status: 'error', data: undefined })).toEqual({
      status: 'error',
    });
  });
});
