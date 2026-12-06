import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { MapReviewQueueComponent } from './map-review-queue.component';
import { HttpMapModerationApi } from '../../../../../core/api/adapters/http-map-moderation-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

const ATTRACTION_ID = '11111111-1111-4111-8111-111111111111';
const CONTRIBUTION_ID = '22222222-2222-4222-8222-222222222222';
const DECISION_ID = '33333333-3333-4333-8333-333333333333';

describe('MapReviewQueueComponent runtime wiring', () => {
  function setup(authorized: boolean, decideSpy = vi.fn()) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [MapReviewQueueComponent],
      providers: [
        {
          provide: SessionBoundary,
          useValue: {
            hasSession: () => authorized,
            allows: (perm: string, mod?: string) =>
              authorized && perm === 'hobbies.map.moderation' && mod === 'hobbies',
            state: () => ({ status: authorized ? 'authenticated' : 'unauthenticated' }),
            logoutWarning: () => false,
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => (authorized ? 'aaa.bbb.ccc' : null) },
        {
          provide: HttpMapModerationApi,
          useValue: {
            getPendingContribution: vi.fn().mockResolvedValue({ kind: 'verified', value: {} }),
            decideContribution: decideSpy.mockResolvedValue({ kind: 'verified', value: {} }),
          },
        },
      ],
    });
    return TestBed.createComponent(MapReviewQueueComponent).componentInstance;
  }

  it('denies map moderation actions when session or hobbies.map.moderation grant is absent', async () => {
    const decideSpy = vi.fn();
    const cmp = setup(false, decideSpy);
    const res = await cmp.decideContribution(ATTRACTION_ID, CONTRIBUTION_ID, {
      decisionId: DECISION_ID,
      action: 1,
      expectedRevision: 1,
    });
    expect(res.kind).toBe('denied');
    expect(cmp.actionStatus()).toBe('denied');
    expect(decideSpy).not.toHaveBeenCalled();
  });

  it('delegates map moderation decisions when authorized', async () => {
    const decideSpy = vi.fn();
    const cmp = setup(true, decideSpy);
    const res = await cmp.decideContribution(ATTRACTION_ID, CONTRIBUTION_ID, {
      decisionId: DECISION_ID,
      action: 1,
      expectedRevision: 1,
    });
    expect(res.kind).toBe('verified');
    expect(cmp.actionStatus()).toBe('verified');
    expect(decideSpy).toHaveBeenCalledTimes(1);
  });
});
