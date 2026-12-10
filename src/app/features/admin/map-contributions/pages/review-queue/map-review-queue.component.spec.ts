import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { AD10_FIXTURE } from '../../../../../../../tests/fixtures/ad10.fixture';
import { routes } from '../../../../../app.routes';
import { MapReviewQueueComponent } from './map-review-queue.component';
import { HttpMapModerationApi, MapModerationResult } from '../../../../../core/api/adapters/http-map-moderation-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { AuthState } from '../../../../../core/models/auth/auth-state';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

const attractionId = '11111111-1111-4111-8111-111111111111';
const contributionId = '22222222-2222-4222-8222-222222222222';
const record = { scope: { attractionId, contributionId }, isPending: true, revision: 17 };

describe('Map moderation workflow', () => {
  function setup(authorized = true) {
    const active = signal(authorized);
    const scoped = signal(authorized);
    const state = signal<AuthState>({ status: authorized ? 'authenticated' : 'unauthenticated' });
    const api = {
      getPendingContribution: vi.fn().mockResolvedValue({ kind: 'verified', value: record }),
      decideContribution: vi.fn().mockResolvedValue({ kind: 'verified', value: { outcome: 'Applied' } }),
    };
    TestBed.configureTestingModule({
      imports: [MapReviewQueueComponent],
      providers: [
        provideRouter(routes),
        {
          provide: SessionBoundary,
          useValue: {
            hasSession: active, revalidate: async () => active(), allowsRoute: () => true,
            allows: (permission: string, module?: string) =>
              scoped() && permission === 'hobbies.map.moderation' && module === 'hobbies',
            state, logoutWarning: () => false,
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => active() ? 'aaa.bbb.ccc' : null },
        { provide: HttpMapModerationApi, useValue: api },
      ],
    });
    const fixture = TestBed.createComponent(MapReviewQueueComponent);
    const component = fixture.componentInstance;
    component.selectedAttractionId.set(attractionId);
    component.selectedContributionId.set(contributionId);
    return { fixture, component, api, active, scoped, state };
  }

  it('requires a pending read, explicit confirmation and the exact server revision', async () => {
    const { component, api, fixture } = setup();
    await component.submitContributionDecision();
    expect(api.decideContribution).not.toHaveBeenCalled();

    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const operator = page.querySelector<HTMLElement>('section[aria-labelledby=map-operator-heading]')!;
    operator.querySelector<HTMLButtonElement>('.operator-action-bar .btn-secondary')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Review revision');
    expect(fixture.nativeElement.textContent).toContain('17');
    await component.submitContributionDecision();
    expect(api.decideContribution).not.toHaveBeenCalled();

    const decision = operator.querySelector<HTMLSelectElement>('select')!;
    decision.value = '2';
    decision.dispatchEvent(new Event('change', { bubbles: true }));
    operator.querySelector<HTMLButtonElement>('.operator-action-bar .btn-primary')!.click();
    fixture.detectChanges();
    const dialog = page.querySelector<HTMLDialogElement>('dialog[open]')!;
    expect(dialog.textContent).toContain('Reject contribution');
    const confirm = dialog.querySelector<HTMLButtonElement>('.btn-primary')!;
    confirm.click();
    confirm.click();
    await fixture.whenStable();
    expect(api.decideContribution).toHaveBeenCalledExactlyOnceWith(
      attractionId, contributionId, { decisionId: expect.any(String), action: 2, expectedRevision: 17 },
      'aaa.bbb.ccc',
    );
    expect(component.actionStatus()).toBe('applied');
    expect(component.pending()).toBeUndefined();
  });

  it('filters authorized tab rows without displaying an invented Explorer count', () => {
    const { fixture, component, api } = setup();
    fixture.componentRef.setInput('view', AD10_FIXTURE);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const [pending, explorer, approved] = page.querySelectorAll<HTMLButtonElement>(
      '.queue-toolbar .pill-tab',
    );
    expect(pending.getAttribute('aria-pressed')).toBe('true');
    expect(explorer.textContent?.trim()).toBe('First Explorer Candidates');

    explorer.click();
    fixture.detectChanges();
    expect(explorer.getAttribute('aria-pressed')).toBe('true');
    expect(pending.getAttribute('aria-pressed')).toBe('false');
    expect(component.visibleRows().map((row) => row.id)).toEqual(['TEST-AD10-001', 'TEST-AD10-006']);

    approved.click();
    fixture.detectChanges();
    expect(approved.getAttribute('aria-pressed')).toBe('true');
    expect(component.visibleRows()).toEqual([]);
    expect(api.getPendingContribution).not.toHaveBeenCalled();
    expect(api.decideContribution).not.toHaveBeenCalled();
  });

  it('rejects a substituted response and disables confirmation after a record selection changes', async () => {
    const { component, api } = setup();
    api.getPendingContribution.mockResolvedValueOnce({ kind: 'verified', value: {
      ...record, scope: { attractionId, contributionId: attractionId },
    } });
    await component.inspectSelectedContribution();
    expect(component.actionStatus()).toBe('unavailable');
    expect(component.pending()).toBeUndefined();
    await component.inspectSelectedContribution();
    component.openDecisionConfirmation();
    component.selectedContributionId.set(attractionId);
    await component.submitContributionDecision();
    expect(api.decideContribution).not.toHaveBeenCalled();
  });

  it('drops a pending response when the session expires during the request', async () => {
    const { component, api, active, state } = setup();
    let finish!: (result: MapModerationResult) => void;
    api.getPendingContribution.mockReturnValueOnce(new Promise<MapModerationResult>((resolve) => { finish = resolve; }));
    const lookup = component.inspectSelectedContribution();
    active.set(false);
    state.set({ status: 'expired' });
    finish({ kind: 'verified', value: record });
    await lookup;
    expect(component.pending()).toBeUndefined();
    expect(component.actionStatus()).toBe('idle');
    await component.submitContributionDecision();
    expect(api.decideContribution).not.toHaveBeenCalled();
  });

  it('ignores an older lookup after its selection was cleared and a new request started', async () => {
    const { component, api } = setup();
    let finishOld!: (result: MapModerationResult) => void;
    let finishNew!: (result: MapModerationResult) => void;
    api.getPendingContribution
      .mockReturnValueOnce(new Promise<MapModerationResult>((resolve) => { finishOld = resolve; }))
      .mockReturnValueOnce(new Promise<MapModerationResult>((resolve) => { finishNew = resolve; }));

    const old = component.inspectSelectedContribution();
    component.clearPending();
    const current = component.inspectSelectedContribution();
    finishOld({ kind: 'verified', value: record });
    await old;
    expect(component.actionStatus()).toBe('loading');
    expect(component.pending()).toBeUndefined();

    finishNew({ kind: 'verified', value: { ...record, revision: 18 } });
    await current;
    expect(component.pending()?.revision).toBe(18);
  });

  it('shows invalid identifiers without contacting the backend', async () => {
    const { component, api, fixture } = setup();
    component.selectedContributionId.set('invalid');
    await component.inspectSelectedContribution();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const [attraction, contribution] = page.querySelectorAll<HTMLInputElement>(
      'section[aria-labelledby=map-operator-heading] input',
    );
    expect(attraction.getAttribute('aria-invalid')).toBeNull();
    expect(contribution.getAttribute('aria-invalid')).toBe('true');
    const guidance = contribution.getAttribute('aria-describedby');
    expect(guidance).toBeTruthy();
    expect(page.querySelector('#' + guidance)?.textContent).toContain('UUID');
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent)
      .toContain('Enter a valid UUID');
    expect(api.getPendingContribution).not.toHaveBeenCalled();
  });

  it.each([
    ['unavailable', 'The operation could not be confirmed'],
    ['conflict', 'The contribution changed'],
    ['ineligible', 'The contribution is ineligible'],
  ] as const)('shows %s and requires a fresh lookup before retry', async (kind, message) => {
    const { component, api, fixture } = setup();
    await component.inspectSelectedContribution();
    component.openDecisionConfirmation();
    api.decideContribution.mockResolvedValueOnce({ kind });
    await component.submitContributionDecision();
    expect(component.actionStatus()).toBe(kind);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain(message);
    expect(component.pending()).toBeUndefined();
    await component.submitContributionDecision();
    expect(api.decideContribution).toHaveBeenCalledTimes(1);
  });

  it('opens the lookup for an authorized Hobbies moderator without preloading any contribution', async () => {
    const { api } = setup();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/map-contributions');
    expect(TestBed.inject(Router).url).toBe('/map-contributions');
    expect(harness.routeNativeElement?.textContent).toContain('Review a pending contribution');
    expect(api.getPendingContribution).not.toHaveBeenCalled();
  });

  it('cancelling confirmation leaves the loaded record unchanged and sends no decision', async () => {
    const { component, api } = setup();
    await component.inspectSelectedContribution();
    component.openDecisionConfirmation();
    component.closeDecisionConfirmation();
    await component.submitContributionDecision();
    expect(api.decideContribution).not.toHaveBeenCalled();
    expect(component.pending()?.revision).toBe(17);
  });

  it('denies an ordinary session at the route and sends no lookup without the Hobbies grant', async () => {
    const { component, api, scoped } = setup();
    scoped.set(false);
    await component.inspectSelectedContribution();
    expect(component.actionStatus()).toBe('denied');
    expect(api.getPendingContribution).not.toHaveBeenCalled();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/map-contributions');
    expect(TestBed.inject(Router).url).toBe('/auth/access-denied');
  });
});
