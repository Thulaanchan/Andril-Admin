import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { FlagDetailsComponent } from './flag-details.component';
import { HttpModerationActionsApi } from '../../../../../core/api/adapters/http-moderation-actions-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

const FLAG_ID = '11111111-1111-4111-8111-111111111111';
const DECISION_ID = '22222222-2222-4222-8222-222222222222';

describe('FlagDetailsComponent runtime wiring', () => {
  function setup(authorized: boolean, decisionSpy = vi.fn()) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [FlagDetailsComponent],
      providers: [
        {
          provide: SessionBoundary,
          useValue: {
            hasSession: () => authorized,
            allows: (perm: string, mod?: string) =>
              authorized && perm === 'safety.ai.review' && mod === 'hobbies',
            state: () => ({ status: authorized ? 'authenticated' : 'unauthenticated' }),
            logoutWarning: () => false,
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => (authorized ? 'aaa.bbb.ccc' : null) },
        {
          provide: HttpModerationActionsApi,
          useValue: {
            recordAiSafetyDecision: decisionSpy.mockResolvedValue({ kind: 'verified', value: {} }),
          },
        },
      ],
    });
    return TestBed.createComponent(FlagDetailsComponent).componentInstance;
  }

  it('denies AI safety decisions without safety.ai.review grant', async () => {
    const decisionSpy = vi.fn();
    const cmp = setup(false, decisionSpy);
    const res = await cmp.submitDecision(FLAG_ID, {
      decisionId: DECISION_ID,
      moduleScope: 'hobbies',
      outcome: 'dismissed',
    });
    expect(res.kind).toBe('denied');
    expect(cmp.actionStatus()).toBe('denied');
    expect(decisionSpy).not.toHaveBeenCalled();
  });

  it('submits AI safety decision when authorized', async () => {
    const decisionSpy = vi.fn();
    const cmp = setup(true, decisionSpy);
    const res = await cmp.submitDecision(FLAG_ID, {
      decisionId: DECISION_ID,
      moduleScope: 'hobbies',
      outcome: 'dismissed',
    });
    expect(res.kind).toBe('verified');
    expect(cmp.actionStatus()).toBe('verified');
    expect(decisionSpy).toHaveBeenCalledTimes(1);
  });
});
