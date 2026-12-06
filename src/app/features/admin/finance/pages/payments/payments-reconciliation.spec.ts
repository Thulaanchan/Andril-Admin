import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PaymentsComponent } from './payments.component';
import { HttpEconomyReconciliationApi } from '../../../../../core/api/adapters/http-economy-reconciliation-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

describe('PaymentsComponent reconciliation runtime wiring', () => {
  function setup(authorized: boolean, readSpy = vi.fn()) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [PaymentsComponent],
      providers: [
        {
          provide: SessionBoundary,
          useValue: {
            hasSession: () => authorized,
            allows: (perm: string) =>
              authorized && perm === 'finance.reconciliation.read',
            state: () => ({ status: authorized ? 'authenticated' : 'unauthenticated' }),
            logoutWarning: () => false,
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => (authorized ? 'aaa.bbb.ccc' : null) },
        {
          provide: HttpEconomyReconciliationApi,
          useValue: {
            readReconciliation: readSpy.mockResolvedValue({ kind: 'verified', value: { entries: [] } }),
          },
        },
      ],
    });
    return TestBed.createComponent(PaymentsComponent).componentInstance;
  }

  it('denies reconciliation reads without finance.reconciliation.read', async () => {
    const readSpy = vi.fn();
    const cmp = setup(false, readSpy);
    const res = await cmp.loadReconciliation({ limit: 10, offset: 0 });
    expect(res.kind).toBe('denied');
    expect(cmp.reconciliationStatus()).toBe('denied');
    expect(readSpy).not.toHaveBeenCalled();
  });

  it('loads reconciliation when authorized', async () => {
    const readSpy = vi.fn();
    const cmp = setup(true, readSpy);
    const res = await cmp.loadReconciliation({ limit: 10, offset: 0 });
    expect(res.kind).toBe('verified');
    expect(cmp.reconciliationStatus()).toBe('verified');
    expect(readSpy).toHaveBeenCalledTimes(1);
  });
});
