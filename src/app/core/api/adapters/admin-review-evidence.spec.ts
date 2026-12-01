import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import {
  AdminReviewBoundary,
  ADMIN_REVIEW_PROVIDER,
  ADMIN_REVIEW_REQUIREMENTS,
  ADMIN_REVIEW_MINIMIZER,
  AdminReviewProvider,
} from './admin-review-boundary';
import { SessionBoundary } from '../../state/session/session-boundary';
import { projectReview } from '../../../features/admin/ai-safety/models/review-policy';
import { AD16_FIXTURE } from '../../../../../tests/fixtures/ad16.fixture';
import { ReviewView } from '../../../shared/components/review-presentation/review-view';
describe('AI evidence minimization and existing session lifecycle', () => {
  let auth: ReturnType<typeof signal<any>>,
    allow: boolean,
    provider: AdminReviewProvider,
    boundary: AdminReviewBoundary;
  const raw = () => ({
    ...structuredClone(AD16_FIXTURE),
    dossier: 'I-FIX01-PRIVATE-ROOT',
    data: {
      ...structuredClone(AD16_FIXTURE.data!),
      fields: { f0: { value: 'I-FIX01-PRIVATE-UNMARKED' } },
      notes: 'I-FIX01-PRIVATE-NOTES',
      tokens: ['I-FIX01-PRIVATE-TOKENS'],
      attachmentName: 'I-FIX01-PRIVATE-ATTACHMENT',
    },
  });
  beforeEach(() => {
    auth = signal({ status: 'authenticated' });
    allow = true;
    provider = { available: true, load: vi.fn(async () => raw()) };
    TestBed.configureTestingModule({
      providers: [
        AdminReviewBoundary,
        {
          provide: SessionBoundary,
          useValue: {
            state: auth.asReadonly(),
            hasSession: () => auth().status === 'authenticated',
            allows: () => allow,
          },
        },
        { provide: ADMIN_REVIEW_PROVIDER, useValue: provider },
        {
          provide: ADMIN_REVIEW_REQUIREMENTS,
          useValue: { AD16: { permission: 'test.ai.review', module: 'social' } },
        },
        { provide: ADMIN_REVIEW_MINIMIZER, useValue: projectReview },
      ],
    });
    boundary = TestBed.inject(AdminReviewBoundary);
  });
  it('minimizes the first response before caching and does not cancel initial route loading', async () => {
    await boundary.load({ screen: 'AD16', resourceId: 'TEST-AI-001' });
    TestBed.tick();
    expect(boundary.state().status).toBe('ready');
    expect(JSON.stringify(boundary.state())).not.toContain('I-FIX01-PRIVATE');
    expect(boundary.state().data?.fields).toEqual({});
    expect(Object.isFrozen(boundary.state().data)).toBe(true);
  });
  it.each(['unauthenticated', 'expired'])(
    'clears completed case state after %s',
    async (status) => {
      await boundary.load({ screen: 'AD16' });
      auth.set({ status });
      TestBed.tick();
      expect(boundary.state().data).toBeUndefined();
    },
  );
  it.each(['unauthenticated', 'expired'])(
    'rejects an asynchronous evidence payload after %s',
    async (status) => {
      let finish!: (v: ReviewView) => void;
      vi.mocked(provider.load).mockReturnValue(new Promise((r) => (finish = r)));
      const pending = boundary.load({ screen: 'AD16' });
      auth.set({ status });
      TestBed.tick();
      finish(raw());
      await pending;
      expect(boundary.state().data).toBeUndefined();
      expect(JSON.stringify(boundary.state())).not.toContain('I-FIX01-PRIVATE');
    },
  );
  it('rechecks permission when an asynchronous response arrives', async () => {
    let finish!: (v: ReviewView) => void;
    vi.mocked(provider.load).mockReturnValue(new Promise((r) => (finish = r)));
    const pending = boundary.load({ screen: 'AD16' });
    allow = false;
    finish(raw());
    await pending;
    expect(boundary.state().data).toBeUndefined();
  });
  it('does not call any provider for absent or unregistered permission', async () => {
    allow = false;
    await boundary.load({ screen: 'AD16' });
    allow = true;
    await boundary.load({ screen: 'AD17' });
    expect(provider.load).not.toHaveBeenCalled();
  });
  it('rejects an authorized response for a different case instead of selecting a fixture', async () => {
    await boundary.load({ screen: 'AD16', resourceId: 'unknown' });
    expect(boundary.state()).toEqual({ status: 'not-found' });
  });
  it('does not disclose provider error details or private diagnostic metadata', async () => {
    vi.mocked(provider.load).mockRejectedValue(new Error('I-FIX01-PRIVATE-ERROR'));
    await boundary.load({ screen: 'AD16' });
    expect(boundary.state()).toEqual({ status: 'error' });
  });
});
