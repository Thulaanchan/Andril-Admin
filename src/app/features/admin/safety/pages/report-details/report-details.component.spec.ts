import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ReportDetailsComponent } from './report-details.component';
import { HttpModerationActionsApi } from '../../../../../core/api/adapters/http-moderation-actions-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

const CASE_ID = '11111111-1111-4111-8111-111111111111';
const DECISION_ID = '22222222-2222-4222-8222-222222222222';

describe('ReportDetailsComponent runtime wiring', () => {
  function setup(authorized: boolean, decideSpy = vi.fn()) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ReportDetailsComponent],
      providers: [
        {
          provide: SessionBoundary,
          useValue: {
            hasSession: () => authorized,
            allows: (perm: string, mod?: string) =>
              authorized && perm === 'moderation.case.decide' && mod === 'social',
            state: () => ({ status: authorized ? 'authenticated' : 'unauthenticated' }),
            logoutWarning: () => false,
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => (authorized ? 'aaa.bbb.ccc' : null) },
        {
          provide: HttpModerationActionsApi,
          useValue: {
            assignCase: vi.fn().mockResolvedValue({ kind: 'verified', value: {} }),
            inspectEvidence: vi.fn().mockResolvedValue({ kind: 'verified', value: {} }),
            recordCaseDecision: decideSpy.mockResolvedValue({ kind: 'verified', value: {} }),
          },
        },
      ],
    });
    return TestBed.createComponent(ReportDetailsComponent).componentInstance;
  }

  it('denies moderation decisions when unauthorized', async () => {
    const decideSpy = vi.fn();
    const cmp = setup(false, decideSpy);
    const res = await cmp.recordDecision(CASE_ID, {
      decisionId: DECISION_ID,
      moduleScope: 'social',
      decisionKind: 1,
    });
    expect(res.kind).toBe('denied');
    expect(cmp.actionStatus()).toBe('denied');
    expect(decideSpy).not.toHaveBeenCalled();
  });

  it('delegates moderation decisions when authorized', async () => {
    const decideSpy = vi.fn();
    const cmp = setup(true, decideSpy);
    const res = await cmp.recordDecision(CASE_ID, {
      decisionId: DECISION_ID,
      moduleScope: 'social',
      decisionKind: 1,
    });
    expect(res.kind).toBe('verified');
    expect(cmp.actionStatus()).toBe('verified');
    expect(decideSpy).toHaveBeenCalledTimes(1);
  });
});
