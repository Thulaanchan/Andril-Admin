import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ModuleOverviewComponent } from './module-overview.component';
import { HttpLearningCatalogueAdminApi } from '../../../../../core/api/adapters/http-learning-catalogue-admin-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { AuthState } from '../../../../../core/models/auth/auth-state';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

const REV_ID = '11111111-1111-4111-8111-111111111111';
const IDEM_KEY = '22222222-2222-4222-8222-222222222222';
const publication = {
  revision: REV_ID,
  approvalReference: 'test-injected-approval-reference',
  categories: [],
  skills: [],
};

describe('ModuleOverviewComponent catalogue runtime wiring', () => {
  function setup(authorized: boolean, publishSpy = vi.fn()) {
    TestBed.resetTestingModule();
    const state = signal<AuthState>({ status: authorized ? 'authenticated' : 'unauthenticated' });
    const hasSession = () => state().status === 'authenticated';
    TestBed.configureTestingModule({
      imports: [ModuleOverviewComponent],
      providers: [
        {
          provide: SessionBoundary,
          useValue: {
            hasSession,
            allows: (perm: string, mod?: string) =>
              hasSession() && perm === 'learning.catalogue.publish' && mod === 'learning',
            state,
            logoutWarning: () => false,
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => (hasSession() ? 'aaa.bbb.ccc' : null) },
        {
          provide: HttpLearningCatalogueAdminApi,
          useValue: {
            publishCatalogue: publishSpy.mockResolvedValue({ kind: 'verified', value: { revision: REV_ID } }),
          },
        },
      ],
    });
    return { cmp: TestBed.createComponent(ModuleOverviewComponent).componentInstance, state };
  }

  it('denies catalogue publication without learning.catalogue.publish grant', async () => {
    const publishSpy = vi.fn();
    const { cmp } = setup(false, publishSpy);
    const res = await cmp.publishLearningCatalogue(publication, IDEM_KEY);
    expect(res.kind).toBe('denied');
    expect(cmp.publishStatus()).toBe('denied');
    expect(publishSpy).not.toHaveBeenCalled();
  });

  it('delegates catalogue publication when authorized', async () => {
    const publishSpy = vi.fn();
    const { cmp } = setup(true, publishSpy);
    const res = await cmp.publishLearningCatalogue(publication, IDEM_KEY);
    expect(res.kind).toBe('verified');
    expect(cmp.publishStatus()).toBe('verified');
    expect(publishSpy).toHaveBeenCalledTimes(1);
  });

  it('blocks a duplicate publication and discards the response after sign-out', async () => {
    const publishSpy = vi.fn();
    const { cmp, state } = setup(true, publishSpy);
    let finish!: (reply: unknown) => void;
    publishSpy.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const pending = cmp.publishLearningCatalogue(publication, IDEM_KEY);
    expect((await cmp.publishLearningCatalogue(publication, IDEM_KEY)).kind).toBe('denied');
    expect(cmp.publishStatus()).toBe('submitting');
    expect(publishSpy).toHaveBeenCalledOnce();
    state.set({ status: 'unauthenticated' });
    finish({ kind: 'verified', value: { revision: REV_ID } });
    expect(await pending).toEqual({ kind: 'unavailable' });
    expect(cmp.publishStatus()).toBe('idle');
  });
});
