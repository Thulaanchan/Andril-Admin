import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ModuleOverviewComponent } from './module-overview.component';
import { HttpLearningCatalogueAdminApi } from '../../../../../core/api/adapters/http-learning-catalogue-admin-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

const REV_ID = '11111111-1111-4111-8111-111111111111';
const IDEM_KEY = '22222222-2222-4222-8222-222222222222';

describe('ModuleOverviewComponent catalogue runtime wiring', () => {
  function setup(authorized: boolean, publishSpy = vi.fn()) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ModuleOverviewComponent],
      providers: [
        {
          provide: SessionBoundary,
          useValue: {
            hasSession: () => authorized,
            allows: (perm: string, mod?: string) =>
              authorized && perm === 'learning.catalogue.publish' && mod === 'learning',
            state: () => ({ status: authorized ? 'authenticated' : 'unauthenticated' }),
            logoutWarning: () => false,
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => (authorized ? 'aaa.bbb.ccc' : null) },
        {
          provide: HttpLearningCatalogueAdminApi,
          useValue: {
            publishCatalogue: publishSpy.mockResolvedValue({ kind: 'verified', value: { revision: REV_ID } }),
          },
        },
      ],
    });
    return TestBed.createComponent(ModuleOverviewComponent).componentInstance;
  }

  it('denies catalogue publication without learning.catalogue.publish grant', async () => {
    const publishSpy = vi.fn();
    const cmp = setup(false, publishSpy);
    const res = await cmp.publishLearningCatalogue(
      {
        revision: REV_ID,
        approvalReference: 'PROD-APPROVAL-001',
        categories: [],
        skills: [],
      },
      IDEM_KEY,
    );
    expect(res.kind).toBe('denied');
    expect(cmp.publishStatus()).toBe('denied');
    expect(publishSpy).not.toHaveBeenCalled();
  });

  it('delegates catalogue publication when authorized', async () => {
    const publishSpy = vi.fn();
    const cmp = setup(true, publishSpy);
    const res = await cmp.publishLearningCatalogue(
      {
        revision: REV_ID,
        approvalReference: 'PROD-APPROVAL-001',
        categories: [],
        skills: [],
      },
      IDEM_KEY,
    );
    expect(res.kind).toBe('verified');
    expect(cmp.publishStatus()).toBe('verified');
    expect(publishSpy).toHaveBeenCalledTimes(1);
  });
});
