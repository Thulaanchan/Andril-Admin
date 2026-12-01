import { describe, it, expect } from 'vitest';
import { minimizeReview, ReviewView } from './review-view';
describe('Admin data minimization before presentation', () => {
  const view: ReviewView = {
    status: 'ready',
    data: {
      screen: 'AD05',
      resourceId: 'test-resource',
      authorizedModules: ['learning', 'social'],
      fields: {
        public: { value: 'Account' },
        private: { value: 'SECRET-NOTE', restricted: true },
        social: { value: 'SECRET-PERSONA', module: 'social' },
      },
      rows: [
        {
          id: 'social-case',
          variant: 0,
          module: 'social',
          fields: { context: { value: 'SECRET-CASE' } },
        },
        {
          id: 'learning-case',
          variant: 0,
          module: 'learning',
          fields: { label: { value: 'Classroom' } },
        },
      ],
    },
  };
  it('removes denied evidence and derived fields from the snapshot, not just CSS', () => {
    const result = minimizeReview(view, ['learning']);
    expect(JSON.stringify(result)).not.toContain('SECRET');
    expect(result.data?.rows.map((r) => r.id)).toEqual(['learning-case']);
  });
  it('denied states discard attached data entirely', () => {
    expect(minimizeReview({ ...view, status: 'denied' }, ['social'])).toEqual({ status: 'denied' });
  });
  it('a global account view grants no module data', () => {
    const result = minimizeReview(view, []);
    expect(result.data?.authorizedModules).toEqual([]);
    expect(result.data?.rows).toEqual([]);
    expect(Object.keys(result.data!.fields)).toEqual(['public']);
  });
  it('copies and recursively freezes all retained data', () => {
    const result = minimizeReview(view, ['learning']);
    expect(result.data).not.toBe(view.data);
    expect(Object.isFrozen(result.data!.fields['public'])).toBe(true);
    expect(Object.isFrozen(result.data!.rows)).toBe(true);
  });
});
