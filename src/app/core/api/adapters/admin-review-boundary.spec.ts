import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import {
  AdminReviewBoundary,
  ADMIN_REVIEW_PROVIDER,
  ADMIN_REVIEW_REQUIREMENTS,
  AdminReviewProvider,
} from './admin-review-boundary';
import { SessionBoundary } from '../../state/session/session-boundary';
import { AD05_FIXTURE } from '../../../../../tests/fixtures/ad05.fixture';
import { ReviewView } from '../../../shared/components/review-presentation/review-view';
describe('Admin review authority and request lifecycle', () => {
  let auth: ReturnType<typeof signal<any>>,
    allow: boolean,
    provider: AdminReviewProvider,
    boundary: AdminReviewBoundary;
  beforeEach(() => {
    auth = signal({ status: 'authenticated' });
    allow = true;
    provider = { available: true, load: vi.fn(async () => AD05_FIXTURE) };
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
          useValue: {
            AD05: { permission: 'test.review.read' },
            AD14: { permission: 'moderation.case.read', module: 'social' },
          },
        },
      ],
    });
    boundary = TestBed.inject(AdminReviewBoundary);
    TestBed.tick();
  });
  it('defaults to unavailable with no invented permission vocabulary', () => {
    TestBed.resetTestingModule();
    expect(TestBed.inject(ADMIN_REVIEW_PROVIDER).available).toBe(false);
    expect(TestBed.inject(ADMIN_REVIEW_REQUIREMENTS)).toEqual({});
  });
  it('never calls providers for denied or unregistered screen authority', async () => {
    allow = false;
    await boundary.load({ screen: 'AD05' });
    allow = true;
    await boundary.load({ screen: 'unknown' });
    expect(provider.load).not.toHaveBeenCalled();
    expect(boundary.state().status).toBe('denied');
  });
  it('does not treat an account read as module authority', async () => {
    await boundary.load({ screen: 'AD05' });
    expect(boundary.state().data?.authorizedModules).toEqual([]);
    expect(Object.values(boundary.state().data!.fields).every((f) => !f.module)).toBe(true);
  });
  it('uses the explicit AD14 route scope for permission checks and projection', async () => {
    const view: ReviewView = {
      status: 'ready',
      data: {
        screen: 'AD14',
        resourceId: '33333333-3333-4333-8333-333333333333',
        resourceModule: 'learning',
        fields: {},
        rows: [],
        authorizedModules: ['learning', 'hobbies'],
      },
    };
    provider.load = vi.fn(async () => view);

    await boundary.load({
      screen: 'AD14',
      resourceId: '33333333-3333-4333-8333-333333333333',
      moduleScope: 'learning',
    });

    expect(provider.load).toHaveBeenCalledWith({
      screen: 'AD14',
      resourceId: '33333333-3333-4333-8333-333333333333',
      moduleScope: 'learning',
    });
    expect(boundary.state().data?.authorizedModules).toEqual(['learning']);
    expect(boundary.state().data?.resourceModule).toBe('learning');
  });
  it('does not allow a scope override on other screens', async () => {
    await boundary.load({ screen: 'AD05', moduleScope: 'learning' });
    expect(provider.load).not.toHaveBeenCalled();
    expect(boundary.state()).toEqual({ status: 'denied' });
  });
  it('returns genuine not-found for a mismatched resource or screen', async () => {
    await boundary.load({ screen: 'AD05', resourceId: 'unknown' });
    expect(boundary.state()).toEqual({ status: 'not-found' });
    vi.mocked(provider.load).mockResolvedValue({
      ...AD05_FIXTURE,
      data: { ...AD05_FIXTURE.data!, screen: 'AD14' },
    });
    await boundary.load({ screen: 'AD05' });
    expect(boundary.state()).toEqual({ status: 'not-found' });
  });
  it('clears completed data on expiry or logout', async () => {
    await boundary.load({ screen: 'AD05' });
    auth.set({ status: 'expired' });
    expect(boundary.state().data).toBeUndefined();
    TestBed.tick();
    expect(boundary.state().data).toBeUndefined();
  });
  it('rejects a response arriving after expiry', async () => {
    let finish!: (v: ReviewView) => void;
    vi.mocked(provider.load).mockReturnValue(new Promise((r) => (finish = r)));
    const pending = boundary.load({ screen: 'AD05' });
    auth.set({ status: 'expired' });
    TestBed.tick();
    finish(AD05_FIXTURE);
    await pending;
    expect(boundary.state().data).toBeUndefined();
  });
  it('rejects results after permission removal', async () => {
    let finish!: (v: ReviewView) => void;
    vi.mocked(provider.load).mockReturnValue(new Promise((r) => (finish = r)));
    const pending = boundary.load({ screen: 'AD05' });
    allow = false;
    finish(AD05_FIXTURE);
    await pending;
    expect(boundary.state().data).toBeUndefined();
  });
  it('only accepts the most recent request', async () => {
    let finish!: (v: ReviewView) => void;
    vi.mocked(provider.load)
      .mockReturnValueOnce(new Promise((r) => (finish = r)))
      .mockResolvedValueOnce({ status: 'empty' });
    const pending = boundary.load({ screen: 'AD05' });
    await boundary.load({ screen: 'AD05' });
    finish(AD05_FIXTURE);
    await pending;
    expect(boundary.state()).toEqual({ status: 'empty' });
  });
  it('does not leak provider exception details', async () => {
    vi.mocked(provider.load).mockRejectedValue(new Error('SECRET-ENDPOINT'));
    await boundary.load({ screen: 'AD05' });
    expect(boundary.state()).toEqual({ status: 'error' });
  });
  it.each([
    'AD23',
    'AD24',
    'AD25',
    'AD26',
    'AD27',
    'AD28',
    'AD34',
    'AD35',
    'AD36',
    'AD37',
    'AD39',
    'AD40',
    'AD42',
    'AD43',
  ])('keeps %s default-deny until an exact verified requirement is registered', async (screen) => {
    await boundary.load({ screen });
    expect(provider.load).not.toHaveBeenCalled();
    expect(boundary.state()).toEqual({ status: 'denied' });
  });

  it('does not clear a new session lookup while the session-change effect catches up', async () => {
    await boundary.load({ screen: 'AD05' });
    auth.set({ status: 'authenticated' });
    expect(boundary.state().data).toBeUndefined();
    const lookup = boundary.load({ screen: 'AD05' });
    TestBed.tick();
    await lookup;
    expect(boundary.state().status).toBe('ready');
  });
});
