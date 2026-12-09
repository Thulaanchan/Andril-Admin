import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { AdminReviewBoundary } from '../../../../../core/api/adapters/admin-review-boundary';
import { HttpAiSafetyDecisionApi } from '../../../../../core/api/adapters/http-ai-safety-decision-api';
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

describe('AD16 human decision confirmation', () => {
  function setup(record = vi.fn(), load = vi.fn().mockResolvedValue(undefined)) {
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
        { provide: AdminReviewBoundary, useValue: { load } },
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

    component.selectDecision('ContentRemoved');
    component.reviewSelectedDecision();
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
});
