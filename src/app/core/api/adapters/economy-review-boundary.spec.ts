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
import { projectReview } from '../../../features/admin/finance/models/review-policy';
import { AD18_FIXTURE } from '../../../../../tests/fixtures/ad18.fixture';
import { ReviewView } from '../../../shared/components/review-presentation/review-view';
describe('Independent finance minimization and existing session lifecycle', () => {
  let auth: ReturnType<typeof signal<any>>,
    allow: boolean,
    provider: AdminReviewProvider,
    boundary: AdminReviewBoundary;
  const raw = () => ({
    ...structuredClone(AD18_FIXTURE),
    dossier: 'J-FIX-PRIVATE-ROOT',
    data: {
      ...structuredClone(AD18_FIXTURE.data!),
      resourceId: 'TEST-FIN-AD18-001',
      fields: { f0: { value: 'J-FIX-PRIVATE-UNMARKED' } },
      notes: 'J-FIX-PRIVATE-NOTES',
      tokens: ['J-FIX-PRIVATE-TOKENS'],
      attachmentName: 'J-FIX-PRIVATE-ATTACHMENT',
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
            allows: (permission: string) => permission === 'test.finance.independent' && allow,
          },
        },
        { provide: ADMIN_REVIEW_PROVIDER, useValue: provider },
        {
          provide: ADMIN_REVIEW_REQUIREMENTS,
          useValue: { AD18: { permission: 'test.finance.independent' } },
        },
        { provide: ADMIN_REVIEW_MINIMIZER, useValue: projectReview },
      ],
    });
    boundary = TestBed.inject(AdminReviewBoundary);
  });
  it('minimizes the first response before caching and does not cancel initial route loading', async () => {
    await boundary.load({ screen: 'AD18', resourceId: 'TEST-FIN-AD18-001' });
    TestBed.tick();
    expect(boundary.state().status).toBe('ready');
    expect(JSON.stringify(boundary.state())).not.toContain('J-FIX-PRIVATE');
    expect(boundary.state().data?.fields).toEqual({});
    expect(Object.isFrozen(boundary.state().data)).toBe(true);
  });
  it.each(['unauthenticated', 'expired'])(
    'clears completed case state after %s',
    async (status) => {
      await boundary.load({ screen: 'AD18' });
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
      const pending = boundary.load({ screen: 'AD18' });
      auth.set({ status });
      TestBed.tick();
      finish(raw());
      await pending;
      expect(boundary.state().data).toBeUndefined();
      expect(JSON.stringify(boundary.state())).not.toContain('J-FIX-PRIVATE');
    },
  );
  it('rechecks permission when an asynchronous response arrives', async () => {
    let finish!: (v: ReviewView) => void;
    vi.mocked(provider.load).mockReturnValue(new Promise((r) => (finish = r)));
    const pending = boundary.load({ screen: 'AD18' });
    allow = false;
    finish(raw());
    await pending;
    expect(boundary.state().data).toBeUndefined();
  });
  it('does not call any provider for absent or unregistered permission', async () => {
    allow = false;
    await boundary.load({ screen: 'AD18' });
    allow = true;
    await boundary.load({ screen: 'AD17' });
    expect(provider.load).not.toHaveBeenCalled();
  });
  it('rejects an authorized response for a different case instead of selecting a fixture', async () => {
    await boundary.load({ screen: 'AD18', resourceId: 'unknown' });
    expect(boundary.state()).toEqual({ status: 'not-found' });
  });
  it('does not disclose provider error details or private diagnostic metadata', async () => {
    vi.mocked(provider.load).mockRejectedValue(new Error('J-FIX-PRIVATE-ERROR'));
    await boundary.load({ screen: 'AD18' });
    expect(boundary.state()).toEqual({ status: 'error' });
  });
});
