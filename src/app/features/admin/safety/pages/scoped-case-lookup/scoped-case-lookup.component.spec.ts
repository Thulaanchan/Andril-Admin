import { signal } from '@angular/core';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { routes } from '../../../../../app.routes';
import { HttpModerationActionsApi } from '../../../../../core/api/adapters/http-moderation-actions-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { AdminReviewRouteComponent } from '../../../shell/pages/admin-review-route.component';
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
      allowsRoute: (path: string) =>
        path === `moderation/cases/${moduleScope}` || path === `moderation/cases/${moduleScope}/:id`,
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

describe('Scoped case lookup control interactions', () => {
  const caseId = '11111111-1111-4111-8111-111111111111';
  const caseRecord = {
    caseId,
    sourceReportId: '22222222-2222-4222-8222-222222222222',
    moduleScope: 'learning',
    state: 'Open',
    caseRevision: 1,
    assignmentRevision: 1,
    evidenceRevision: 1,
    assignedReviewerAccountId: null,
    decisionKind: null,
    decidedAtUtc: null,
  };

  async function openQueue() {
    const path = '/moderation/cases/learning';
    const scopeGranted = signal(true);
    const detailMapped = signal(true);
    const active = { status: 'authenticated' } as const;
    const session = {
      state: () => active,
      hasSession: () => true,
      allows: (permission: string, module: string) =>
        scopeGranted() && permission === 'moderation.case.read' && module === 'learning',
      allowsRoute: (route: string) =>
        route === path.slice(1) || (route === path.slice(1) + '/:id' && detailMapped()),
      revalidate: async () => true,
    };
    const moderationApi = {
      queueAvailable: true,
      listCases: vi.fn().mockResolvedValue({ kind: 'verified', value: [] }),
    };
    const interactionRoutes = routes.map((route) =>
      route.path === path.slice(1) + '/:id'
        ? { ...route, component: AdminReviewRouteComponent, loadComponent: undefined }
        : route,
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter(interactionRoutes),
        { provide: SessionBoundary, useValue: session },
        { provide: HttpModerationActionsApi, useValue: moderationApi },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => 'aaa.bbb.ccc' },
      ],
    });
    const harness = await RouterTestingHarness.create(path);
    const element = harness.routeNativeElement!;
    async function rendered(selector: string, text: string) {
      await vi.waitFor(() => {
        harness.detectChanges();
        expect(element.querySelector(selector)?.textContent).toContain(text);
      });
    }
    await rendered('.case-queue [role="status"]', 'No cases');
    return { harness, element, path, moderationApi, detailMapped, scopeGranted, rendered };
  }

  it('validates the rendered lookup form and disables submission when authority changes', async () => {
    const { harness, element, detailMapped, scopeGranted, path } = await openQueue();
    const form = element.querySelector<HTMLFormElement>('.lookup-form')!;
    const input = form.querySelector<HTMLInputElement>('input')!;
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');
    expect(element.querySelectorAll('main')).toHaveLength(1);
    expect(element.querySelector('.case-lookup')?.getAttribute('aria-labelledby')).toBe('case-lookup-title');

    input.value = 'invalid';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    harness.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(submit.disabled).toBe(true);
    input.value = caseId;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    harness.detectChanges();
    expect(submit.disabled).toBe(false);

    detailMapped.set(false);
    harness.detectChanges();
    expect(submit.disabled).toBe(true);
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(navigate).not.toHaveBeenCalled();
    expect(router.url).toBe(path);

    detailMapped.set(true);
    scopeGranted.set(false);
    harness.detectChanges();
    expect(submit.disabled).toBe(true);
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('retries a queue error from the Refresh button and opens a returned case', async () => {
    const { element, path, moderationApi, rendered, detailMapped, harness } = await openQueue();
    const refresh = element.querySelector<HTMLButtonElement>('.queue-heading button')!;
    moderationApi.listCases.mockResolvedValueOnce({ kind: 'unavailable' });
    refresh.click();
    harness.detectChanges();
    expect(refresh.disabled).toBe(true);
    await rendered('.case-queue [role="alert"]', 'moderation queue is unavailable');

    moderationApi.listCases.mockResolvedValueOnce({ kind: 'verified', value: [caseRecord] });
    refresh.click();
    await rendered('.case-row', caseId);
    const row = element.querySelector<HTMLButtonElement>('.case-row')!;
    detailMapped.set(false);
    harness.detectChanges();
    expect(row.disabled).toBe(true);
    detailMapped.set(true);
    harness.detectChanges();
    expect(row.disabled).toBe(false);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');
    row.click();
    expect(navigate).toHaveBeenCalledExactlyOnceWith([path, caseId]);
    expect(await navigate.mock.results[0].value).toBe(true);
    expect(router.url).toBe(path + '/' + caseId);
  });
});
