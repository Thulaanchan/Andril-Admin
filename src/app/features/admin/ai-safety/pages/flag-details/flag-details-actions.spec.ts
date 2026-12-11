import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { AdminReviewBoundary } from '../../../../../core/api/adapters/admin-review-boundary';
import { HttpAiSafetyDecisionApi } from '../../../../../core/api/adapters/http-ai-safety-decision-api';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { FlagDetailsComponent } from './flag-details.component';

const flagId = '11111111-1111-4111-8111-111111111111';
const sessionOwner = Object.freeze({ status: 'authenticated' });
const readyView = {
  status: 'ready' as const,
  data: {
    screen: 'AD16',
    resourceId: flagId,
    resourceModule: 'social' as const,
    authorizedModules: ['social' as const],
    rows: [],
    fields: {
      decisionStatus: { value: 'PendingHumanReview', module: 'social' as const },
      stage: { value: 'UserInput', module: 'social' as const },
      revision: { value: '7', module: 'social' as const },
      evidenceRevision: { value: '4', module: 'social' as const },
      createdAtUtc: { value: '2026-12-08T08:00:00Z', module: 'social' as const },
    },
  },
};
const receipt = { decisionStatus: 'ContentRemoved', revision: 8, decidedAtUtc: '2026-12-09T08:00:00Z' };
const recordedView: ReviewView = {
  ...readyView,
  data: {
    ...readyView.data,
    fields: {
      ...readyView.data.fields,
      decisionStatus: { value: receipt.decisionStatus, module: 'social' },
      revision: { value: String(receipt.revision), module: 'social' },
      decidedAtUtc: { value: receipt.decidedAtUtc, module: 'social' },
    },
  },
};

describe('AD16 human decision confirmation', () => {
  function setup(record = vi.fn(), load = vi.fn().mockResolvedValue(undefined), refreshed: ReviewView = recordedView) {
    TestBed.resetTestingModule();
    let currentOwner: object = sessionOwner;
    const session = {
      state: () => currentOwner,
      hasSession: () => true,
      allows: (permission: string, module: string) => permission === 'safety.ai.review' && module === 'social',
      setOwner: (owner: object) => { currentOwner = owner; },
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionBoundary, useValue: session },
        { provide: HttpAiSafetyDecisionApi, useValue: { enabled: true, record } },
        { provide: AdminReviewBoundary, useValue: { load, state: () => refreshed } },
      ],
    });
    const fixture = TestBed.createComponent(FlagDetailsComponent);
    fixture.componentRef.setInput('view', readyView);
    fixture.componentRef.setInput('resourceId', flagId);
    fixture.detectChanges();
    return { fixture, session, record, load };
  }

  it('requires a human to select and confirm a supported status, then shows only a verified receipt', async () => {
    const record = vi.fn().mockResolvedValue({
      kind: 'verified',
      receipt: { decisionStatus: 'ContentRemoved', revision: 8, decidedAtUtc: '2026-12-09T08:00:00Z' },
    });
    const { fixture, load } = setup(record);
    const component = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('AI flags are advisory');
    expect(fixture.nativeElement.textContent).toContain('source content');
    expect(fixture.nativeElement.querySelectorAll('.ai-decision-option')).toHaveLength(4);
    expect(record).not.toHaveBeenCalled();

    const element: HTMLElement = fixture.nativeElement;
    element.querySelector<HTMLInputElement>('input[value="ContentRemoved"]')!.click();
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>('.ai-review-confirm')!.click();
    fixture.detectChanges();
    expect(component.confirmationOpen()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Expected revision');
    await component.confirmDecision();
    fixture.detectChanges();
    expect(record).toHaveBeenCalledWith(expect.objectContaining({
      flagId,
      moduleScope: 'social',
      decisionStatus: 'ContentRemoved',
      expectedRevision: 7,
    }));
    expect(load).toHaveBeenCalledWith({ screen: 'AD16', resourceId: flagId });
    expect(component.receipt()).toEqual({
      decisionStatus: 'ContentRemoved', revision: 8, decidedAtUtc: '2026-12-09T08:00:00Z',
    });
    expect(fixture.nativeElement.textContent).toContain('Human decision recorded and verified against a fresh flag read.');
    expect(fixture.nativeElement.textContent).not.toContain('must-not');
  });

  it('does not send a decision unless the selected action was reviewed', async () => {
    const { fixture, record } = setup(vi.fn().mockResolvedValue({ kind: 'denied' }));
    fixture.componentInstance.selectDecision('Escalated');
    await fixture.componentInstance.confirmDecision();
    expect(record).not.toHaveBeenCalled();
  });

  it('closes a confirmation when the loaded flag revision changes', async () => {
    const { fixture, record } = setup(vi.fn().mockResolvedValue({ kind: 'denied' }));
    const component = fixture.componentInstance;
    component.selectDecision('Escalated');
    component.reviewSelectedDecision();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog[open]')).toBeTruthy();
    fixture.componentRef.setInput('view', {
      ...readyView,
      data: {
        ...readyView.data,
        fields: {
          ...readyView.data.fields,
          revision: { value: '8', module: 'social' },
        },
      },
    });
    fixture.detectChanges();
    await component.confirmDecision();
    expect(fixture.nativeElement.querySelector('dialog[open]')).toBeNull();
    expect(record).not.toHaveBeenCalled();
  });

  it('drops an obsolete response if a different flag opens in the same session', async () => {
    let finish!: (value: unknown) => void;
    const { fixture, load } = setup(
      vi.fn().mockReturnValue(new Promise((resolve) => { finish = resolve; })),
    );
    const component = fixture.componentInstance;
    component.selectDecision('Cleared');
    component.reviewSelectedDecision();
    const pending = component.confirmDecision();
    const nextId = '22222222-2222-4222-8222-222222222222';
    fixture.componentRef.setInput('resourceId', nextId);
    fixture.componentRef.setInput('view', {
      ...readyView,
      data: { ...readyView.data, resourceId: nextId },
    });
    fixture.detectChanges();
    finish({
      kind: 'verified',
      receipt: { decisionStatus: 'Cleared', revision: 8, decidedAtUtc: '2026-12-09T08:00:00Z' },
    });
    await pending;
    expect(component.receipt()).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it('supports cancellation without an HTTP decision', () => {
    const { fixture, record } = setup();
    const component = fixture.componentInstance;
    component.selectDecision('Escalated');
    component.reviewSelectedDecision();
    component.cancelConfirmation();
    expect(component.confirmationOpen()).toBe(false);
    expect(component.selectedDecision()).toBeNull();
    expect(record).not.toHaveBeenCalled();
  });

  it('prevents duplicate submissions while a decision request is in flight', async () => {
    let resolve!: (value: unknown) => void;
    const record = vi.fn().mockReturnValue(new Promise((done) => { resolve = done; }));
    const { fixture } = setup(record);
    const component = fixture.componentInstance;
    component.selectDecision('Cleared');
    component.reviewSelectedDecision();
    const first = component.confirmDecision();
    const second = component.confirmDecision();
    expect(record).toHaveBeenCalledTimes(1);
    resolve({ kind: 'conflict' });
    await Promise.all([first, second]);
    expect(record).toHaveBeenCalledTimes(1);
  });

  it('refreshes the exact flag after a stale revision conflict and gives no success receipt', async () => {
    const record = vi.fn().mockResolvedValue({ kind: 'conflict' });
    const { fixture, load } = setup(record);
    const component = fixture.componentInstance;
    component.selectDecision('Cleared');
    component.reviewSelectedDecision();
    await component.confirmDecision();
    expect(load).toHaveBeenCalledWith({ screen: 'AD16', resourceId: flagId });
    expect(component.receipt()).toBeNull();
    expect(component.notice()?.text).toContain('changed before');
    expect(component.canDecide()).toBe(false);
  });

  it('requires fresh flag data after an ambiguous decision and a failed refresh', async () => {
    const record = vi.fn().mockResolvedValue({ kind: 'unavailable' });
    const load = vi.fn().mockRejectedValue(new Error('test-only refresh failure'));
    const { fixture } = setup(record, load);
    const component = fixture.componentInstance;
    component.selectDecision('Cleared');
    component.reviewSelectedDecision();
    await component.confirmDecision();
    fixture.detectChanges();

    expect(component.submitting()).toBe(false);
    expect(component.canDecide()).toBe(false);
    expect(component.receipt()).toBeNull();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.textContent).toContain('The flag could not be refreshed.');
    expect(page.querySelector<HTMLButtonElement>('.ai-review-confirm')!.disabled).toBe(true);
    await component.confirmDecision();
    expect(record).toHaveBeenCalledOnce();
  });

  it('drops an obsolete response after the local session owner changes', async () => {
    let resolve!: (value: unknown) => void;
    const record = vi.fn().mockReturnValue(new Promise((done) => { resolve = done; }));
    const { fixture, session, load } = setup(record);
    const component = fixture.componentInstance;
    component.selectDecision('Cleared');
    component.reviewSelectedDecision();
    const pending = component.confirmDecision();
    session.setOwner(Object.freeze({ status: 'unauthenticated' }));
    resolve({ kind: 'verified', receipt: { decisionStatus: 'Cleared', revision: 8, decidedAtUtc: '2026-12-09T08:00:00Z' } });
    await pending;
    expect(component.receipt()).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it.each([{ status: 'unavailable' } as const, readyView])(
    'withholds success when the refreshed page has no matching decision', async (refreshed) => {
      const record = vi.fn().mockResolvedValue({ kind: 'verified', receipt });
      const { fixture } = setup(record, undefined, refreshed);
      const component = fixture.componentInstance;
      component.selectDecision('ContentRemoved');
      component.reviewSelectedDecision();
      await component.confirmDecision();

      expect(component.receipt()).toBeNull();
      expect(component.notice()?.kind).toBe('error');
    },
  );

  it('blocks a second ambiguous decision after refreshing the same revision', async () => {
    const record = vi.fn().mockResolvedValue({ kind: 'unavailable' });
    const { fixture } = setup(record, undefined, readyView);
    const component = fixture.componentInstance;
    component.selectDecision('Cleared');
    component.reviewSelectedDecision();
    await component.confirmDecision();
    fixture.componentRef.setInput('view', { ...readyView, data: { ...readyView.data } });
    fixture.detectChanges();
    expect(component.canDecide()).toBe(false);
    component.selectDecision('Cleared');
    component.reviewSelectedDecision();
    await component.confirmDecision();
    expect(record).toHaveBeenCalledOnce();
  });

  it('keeps decision controls unavailable without the verified evidence revision', async () => {
    const { fixture, record } = setup();
    const { evidenceRevision, ...fields } = readyView.data.fields;
    fixture.componentRef.setInput('view', { ...readyView, data: { ...readyView.data, fields } });
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component.canDecide()).toBe(false);
    component.selectDecision('AccountRestricted');
    component.reviewSelectedDecision();
    await component.confirmDecision();
    expect(record).not.toHaveBeenCalled();
  });
});
