import { describe, it, expect } from 'vitest';
import { minimizeReview, ReviewView } from './review-view';
describe('FIX-01 independent reporter, resource and evidence disclosure', () => {
  const view: ReviewView = {
    status: 'ready',
    data: {
      screen: 'AD14',
      resourceId: 'test-case',
      resourceModule: 'social',
      authorizedModules: ['social'],
      rows: [],
      fields: {
        public: { value: 'Case' },
        reporter: { value: 'PRIVATE-REPORTER', disclosure: 'reporter' },
        resource: { value: 'PRIVATE-RESOURCE', disclosure: 'resource' },
        evidence: { value: 'PRIVATE-SNIPPET', disclosure: 'evidence' },
        derived: { value: 'PRIVATE-DERIVED-NOTE', disclosure: 'derived' },
      },
    },
  };
  it('defaults to independent deny-all and drops evidence, notes and derived metadata', () => {
    expect(JSON.stringify(minimizeReview(view, ['social']))).not.toContain('PRIVATE');
  });
  it('reporter authority does not imply reported-resource or evidence authority', () => {
    const text = JSON.stringify(
      minimizeReview(view, ['social'], { reporter: true, resource: false, evidence: false }),
    );
    expect(text).toContain('PRIVATE-REPORTER');
    expect(text).not.toContain('PRIVATE-RESOURCE');
    expect(text).not.toContain('PRIVATE-SNIPPET');
    expect(text).not.toContain('PRIVATE-DERIVED');
  });
  it('reported-resource authority does not imply reporter or evidence authority', () => {
    const text = JSON.stringify(
      minimizeReview(view, ['social'], { reporter: false, resource: true, evidence: false }),
    );
    expect(text).toContain('PRIVATE-RESOURCE');
    expect(text).not.toContain('PRIVATE-REPORTER');
    expect(text).not.toContain('PRIVATE-SNIPPET');
    expect(text).not.toContain('PRIVATE-DERIVED');
  });
  it('evidence requires its reported-resource scope independently', () => {
    expect(
      JSON.stringify(
        minimizeReview(view, ['social'], { reporter: false, resource: false, evidence: true }),
      ),
    ).not.toContain('PRIVATE');
  });
  it('denies an inaccessible case module before exposing case metadata', () => {
    expect(minimizeReview(view, ['learning'])).toEqual({ status: 'denied' });
  });
  it('retains disclosure classification after an authorized projection is re-minimized', () => {
    const allowed = minimizeReview(view, ['social'], {
      reporter: true,
      resource: true,
      evidence: true,
    });
    expect(JSON.stringify(minimizeReview(allowed, ['social']))).not.toContain('PRIVATE');
  });
  it('does not retain evidence canaries in derived filter or category metadata', () => {
    const input: ReviewView = {
      ...view,
      data: {
        ...view.data!,
        rows: [
          {
            id: 'safe-case',
            variant: 0,
            module: 'social',
            categories: ['PRIVATE-DERIVED', 'Social'],
            filters: { '0': ['1', 'PRIVATE-FILTER'], notes: ['PRIVATE-NOTE'] },
            fields: { evidence: { value: 'PRIVATE-EVIDENCE', disclosure: 'evidence' } },
          },
        ],
      },
    };
    const output = minimizeReview(input, ['social']);
    expect(JSON.stringify(output)).not.toContain('PRIVATE');
    expect(output.data!.rows[0].categories).toEqual(['Social']);
  });
});
