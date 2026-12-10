import { ActivatedRoute, Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { HttpModerationActionsApi } from '../../../../../core/api/adapters/http-moderation-actions-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { ScopedCaseLookupComponent } from './scoped-case-lookup.component';

describe('ScopedCaseLookupComponent', () => {
  function setup(moduleScope: unknown) {
    const navigate = vi.fn().mockResolvedValue(true);
    const sessionState = { status: 'authenticated', session: { expiresAt: Date.now() + 60_000 } };
    let allowed = true;
    const session = {
      state: () => sessionState,
      hasSession: () => allowed,
      allows: (_permission: string, scope: string) => allowed && scope === moduleScope,
      allowsRoute: (path: string) => path === `moderation/cases/${moduleScope}`,
      revalidate: async () => allowed,
    };
    const moderationApi = {
      queueAvailable: true,
      listCases: vi.fn().mockResolvedValue({ kind: 'verified', value: [] }),
    };
    TestBed.overrideComponent(ScopedCaseLookupComponent, { set: { template: '' } });
    TestBed.configureTestingModule({
      imports: [ScopedCaseLookupComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: { moduleScope } } } },
        { provide: Router, useValue: { navigate } },
        { provide: SessionBoundary, useValue: session },
        { provide: HttpModerationActionsApi, useValue: moderationApi },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => 'aaa.bbb.ccc' },
      ],
    });
    return {
      fixture: TestBed.createComponent(ScopedCaseLookupComponent),
      navigate,
      moderationApi,
      revoke: () => {
        allowed = false;
      },
    };
  }

  it.each(['learning', 'hobbies'] as const)(
    'routes a valid %s case ID to the matching scoped detail route',
    async (moduleScope) => {
      const { fixture, navigate } = setup(moduleScope);
      const id = 'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA';
      fixture.componentInstance.caseId.set(id);

      expect(fixture.componentInstance.validCaseId()).toBe(true);
      expect(await fixture.componentInstance.openCase()).toBe(true);
      expect(navigate).toHaveBeenCalledExactlyOnceWith([
        `/moderation/cases/${moduleScope}`,
        id.toLowerCase(),
      ]);
    },
  );

  it('does not navigate for malformed IDs or unknown module scopes', async () => {
    const { fixture, navigate } = setup('payments');
    fixture.componentInstance.caseId.set('unknown-case');

    expect(fixture.componentInstance.moduleScope()).toBeNull();
    expect(await fixture.componentInstance.openCase()).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('enables the Social scope and opens Social cases without changing other module routes', async () => {
    const { fixture, navigate } = setup('social');
    const id = '33333333-3333-4333-8333-333333333333';
    fixture.componentInstance.caseId.set(id);
    expect(fixture.componentInstance.moduleScope()).toBe('social');
    expect(fixture.componentInstance.availableModules()).toEqual([
      { scope: 'social', label: 'Social' },
    ]);
    expect(await fixture.componentInstance.openCase()).toBe(true);
    expect(navigate).toHaveBeenCalledWith(['/moderation/cases/social', id]);
  });

  it('does not navigate a queued record from another module', () => {
    const { fixture, navigate } = setup('social');
    fixture.componentInstance.openQueuedCase({
      caseId: '11111111-1111-4111-8111-111111111111',
      sourceReportId: '22222222-2222-4222-8222-222222222222',
      moduleScope: 'learning',
      state: 'Open',
      caseRevision: 1,
      assignmentRevision: 1,
      evidenceRevision: 1,
      assignedReviewerAccountId: null,
      decisionKind: null,
      decidedAtUtc: null,
    });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('loads only the route-bound module queue', async () => {
    const { fixture, moderationApi } = setup('learning');
    await fixture.componentInstance.refreshQueue();
    expect(moderationApi.listCases).toHaveBeenLastCalledWith('learning', 'aaa.bbb.ccc');
  });

  it('discards a queue response if reviewer authority is revoked while it is in flight', async () => {
    const { fixture, moderationApi, revoke } = setup('social');
    let release!: (value: { kind: 'verified'; value: readonly never[] }) => void;
    moderationApi.listCases.mockReturnValueOnce(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    const pending = fixture.componentInstance.refreshQueue();
    await Promise.resolve();
    expect(moderationApi.listCases).toHaveBeenCalledTimes(1);
    revoke();
    release({ kind: 'verified', value: [] });
    await pending;
    expect(fixture.componentInstance.queue()).toEqual({ status: 'denied', cases: [] });
  });

  it('leaves known case lookup usable when the queue is unavailable', async () => {
    const { fixture, moderationApi, navigate } = setup('hobbies');
    moderationApi.queueAvailable = false;
    const component = fixture.componentInstance;
    await component.refreshQueue();
    expect(component.queue()).toEqual({ status: 'unavailable', cases: [] });
    expect(moderationApi.listCases).not.toHaveBeenCalled();
    component.caseId.set('11111111-1111-4111-8111-111111111111');
    expect(await component.openCase()).toBe(true);
    expect(navigate).toHaveBeenCalledTimes(1);
  });
});
