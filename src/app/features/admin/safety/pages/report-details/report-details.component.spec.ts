import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ReportDetailsComponent } from './report-details.component';
import {
  ADMIN_REVIEW_REQUIREMENTS,
  AdminReviewBoundary,
} from '../../../../../core/api/adapters/admin-review-boundary';
import { AdminAuthApi } from '../../../../../core/api/adapters/admin-auth-api';
import { HttpModerationActionsApi } from '../../../../../core/api/adapters/http-moderation-actions-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { AuthState } from '../../../../../core/models/auth/auth-state';
import { ModuleScope } from '../../../../../core/models/module-scope/module-scope';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

const id = '11111111-1111-4111-8111-111111111111';
const otherId = '22222222-2222-4222-8222-222222222222';
const receipt = {
  caseId: id,
  moduleScope: 'social',
  caseRevision: 8,
  decisionKind: 'NoViolation',
  decidedAtUtc: '2026-12-01T00:00:00Z',
};

describe('AD14 human moderation', () => {
  function setup({
    module = 'social',
    routeScope = null as ModuleScope | null,
    returnedCase = id,
    evidenceRevision = '3',
    assignmentRevision = '2',
    caseState = 'Assigned',
    writesEnabled = true,
    historyFields = {},
  } = {}) {
    const state = signal<AuthState>({ status: 'authenticated' });
    const revalidate = vi.fn().mockResolvedValue(true);
    const permission = vi.fn().mockResolvedValue({ kind: 'verified', value: true });
    const decide = vi.fn().mockResolvedValue({ kind: 'verified', value: receipt });
    const verify = vi.fn().mockResolvedValue(true);
    const verifyAssignment = vi.fn().mockResolvedValue(true);
    const assign = vi.fn().mockResolvedValue({
      kind: 'verified',
      value: { caseId: id, caseRevision: 8, assignmentRevision: 3 },
    });
    const inspect = vi.fn().mockResolvedValue({ kind: 'verified', value: 3 });
    const reload = vi.fn();
    TestBed.configureTestingModule({
      imports: [ReportDetailsComponent],
      providers: [
        {
          provide: SessionBoundary,
          useValue: {
            state,
            revalidate,
            logoutWarning: () => false,
            hasSession: () => state().status === 'authenticated',
            allows: (key: string, scope: string) =>
              state().status === 'authenticated' &&
              key === 'moderation.case.read' &&
              scope === module,
          },
        },
        {
          provide: ADMIN_REVIEW_REQUIREMENTS,
          useValue: {
            AD14: { permission: 'moderation.case.read', module: 'social' },
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => 'aaa.bbb.ccc' },
        { provide: AdminAuthApi, useValue: { permission } },
        { provide: AdminReviewBoundary, useValue: { load: reload } },
        {
          provide: HttpModerationActionsApi,
          useValue: {
            queueAvailable: writesEnabled,
            assignCase: assign,
            recordCaseDecision: decide,
            verifyCaseReceipt: verify,
            verifyCaseAssignment: verifyAssignment,
            inspectEvidence: inspect,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(ReportDetailsComponent);
    const showCase = (caseRevision = '7') => {
      fixture.componentRef.setInput('resourceId', id);
      fixture.componentRef.setInput('view', {
        status: 'ready',
        data: {
          screen: 'AD14',
          resourceId: id,
          resourceModule: routeScope ?? 'social',
          authorizedModules: [routeScope ?? 'social'],
          rows: [],
          fields: {
            caseId: { value: returnedCase },
            status: { value: caseState },
            caseRevision: { value: caseRevision },
            assignmentRevision: { value: assignmentRevision },
            evidenceRevision: { value: evidenceRevision },
            ...historyFields,
          },
        },
      });
      fixture.detectChanges();
    };
    fixture.componentRef.setInput('moduleScope', routeScope);
    showCase();
    const component = fixture.componentInstance;
    const confirm = () => {
      component.selectDecision(1);
      component.openConfirmation();
    };
    return {
      fixture,
      component,
      showCase,
      confirm,
      state,
      permission,
      decide,
      verify,
      verifyAssignment,
      revalidate,
      inspect,
      assign,
      reload,
    };
  }

  it('requires human review and submits the three loaded revisions with a verified case receipt', async () => {
    const { component, fixture, permission, decide, verify } = setup();
    await component.submitConfirmedDecision();
    expect(decide).not.toHaveBeenCalled();
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLInputElement>('input[name="case-decision"]')!.click();
    fixture.detectChanges();
    const review = [...page.querySelectorAll<HTMLButtonElement>('button.btn-danger-action')]
      .find((button) => button.textContent?.trim() === 'Review decision')!;
    review.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('dialog[open] .btn-danger-action')!.click();
    await fixture.whenStable();
    expect(permission).toHaveBeenCalledWith('aaa.bbb.ccc', 'moderation.case.decide', 'social');
    expect(decide).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ caseId: id, moduleScope: 'social' }),
      {
        decisionId: expect.any(String),
        decisionKind: 1,
        expectedCaseRevision: 7,
        expectedAssignmentRevision: 2,
        expectedEvidenceRevision: 3,
      },
      'aaa.bbb.ccc',
    );
    expect(verify).toHaveBeenCalledTimes(1);
    expect(component.receipt()).toEqual(receipt);
    expect(component.actionStatus()).toBe('applied');
  });

  it('binds Learning case decisions to the explicit Learning route scope', async () => {
    const { component, confirm, permission, decide } = setup({
      module: 'learning',
      routeScope: 'learning',
    });
    expect(component.boundCase()?.moduleScope).toBe('learning');

    confirm();
    await component.submitConfirmedDecision();

    expect(permission).toHaveBeenCalledWith('aaa.bbb.ccc', 'moderation.case.decide', 'learning');
    expect(decide).toHaveBeenCalledWith(
      expect.objectContaining({ caseId: id, moduleScope: 'learning' }),
      expect.anything(),
      'aaa.bbb.ccc',
    );
  });

  it.each(['learning', 'hobbies'] as const)(
    'provides a return link for the dedicated %s case lookup route',
    (routeScope) => {
      const { component } = setup({ module: routeScope, routeScope });
      expect(component.caseLookupPath()).toBe(`/moderation/cases/${routeScope}`);
    },
  );

  it('provides a Social lookup route for the approved Social investigation flow', () => {
    const { component } = setup();
    expect(component.caseLookupPath()).toBe('/moderation/cases/social');
  });

  it('uses the dialog cancel control without sending an authenticated decision', async () => {
    const { fixture, component, confirm, decide } = setup();
    confirm();
    fixture.detectChanges();
    const button = [...fixture.nativeElement.querySelectorAll('dialog button')].find(
      (candidate) => (candidate as HTMLButtonElement).textContent?.trim() === 'Cancel',
    ) as HTMLButtonElement;
    button.click();
    await component.submitConfirmedDecision();
    expect(component.confirming()).toBeNull();
    expect(decide).not.toHaveBeenCalled();
  });

  it.each([
    ['wrong module grant', { module: 'learning' }],
    ['substituted case', { returnedCase: otherId }],
    ['missing revision', { evidenceRevision: '' }],
  ])('disables confirmation for %s', async (_label, input) => {
    const { component, confirm, decide } = setup(input);
    confirm();
    expect(component.confirming()).toBeNull();
    await component.submitConfirmedDecision();
    expect(decide).not.toHaveBeenCalled();
  });

  it('rejects unrecognized decisions before opening confirmation', () => {
    const { component } = setup();
    component.selectDecision(99);
    component.openConfirmation();
    expect(component.confirming()).toBeNull();
  });

  it('denies a caller whose current server grant does not include case decisions', async () => {
    const { component, confirm, permission, decide } = setup();
    permission.mockResolvedValue({ kind: 'verified', value: false });
    confirm();
    await component.submitConfirmedDecision();
    expect(component.actionStatus()).toBe('denied');
    expect(decide).not.toHaveBeenCalled();
  });

  it('expires a confirmation before submission', async () => {
    const { component, confirm, state, decide } = setup();
    confirm();
    state.set({ status: 'expired' });
    await component.submitConfirmedDecision();
    expect(component.confirming()).toBeNull();
    expect(component.stateMessage()).toContain('Session expired');
    expect(decide).not.toHaveBeenCalled();
  });

  it('rechecks permission after confirmation and handles HTTP permission revocation during the write', async () => {
    const { component, confirm, decide } = setup();
    decide.mockResolvedValue({ kind: 'denied' });
    confirm();
    await component.submitConfirmedDecision();
    expect(component.actionStatus()).toBe('denied');
    expect(component.receipt()).toBeUndefined();
  });

  it('discards a pending response and blocks parallel submission when the session changes', async () => {
    const { component, confirm, state, decide, verify } = setup();
    let release!: (value: unknown) => void;
    decide.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    confirm();
    const pending = component.submitConfirmedDecision();
    await vi.waitFor(() => expect(decide).toHaveBeenCalledTimes(1));
    await component.submitConfirmedDecision();
    expect(decide).toHaveBeenCalledTimes(1);
    state.set({ status: 'authenticated' });
    release({ kind: 'verified', value: receipt });
    await pending;
    expect(component.receipt()).toBeUndefined();
    expect(component.currentCase()).toBeNull();
    expect(verify).not.toHaveBeenCalled();
  });

  it.each(['conflict', 'unavailable'] as const)(
    'locks a snapshot after %s until an explicit authorized reload',
    async (kind) => {
      const { component, confirm, decide, reload } = setup();
      decide.mockResolvedValue({ kind });
      confirm();
      await component.submitConfirmedDecision();
      expect(component.actionStatus()).toBe(kind);
      confirm();
      await component.submitConfirmedDecision();
      expect(decide).toHaveBeenCalledTimes(1);
      expect(component.receipt()).toBeUndefined();
      await component.reloadCase();
      expect(reload).toHaveBeenCalledWith({
        screen: 'AD14',
        resourceId: id,
        moduleScope: 'social',
      });
    },
  );

  it('withholds success when the scoped read cannot verify the receipt', async () => {
    const { component, confirm, verify } = setup();
    verify.mockResolvedValue(false);
    confirm();
    await component.submitConfirmedDecision();
    expect(component.actionStatus()).toBe('unavailable');
    expect(component.receipt()).toBeUndefined();
  });

  it('keeps a known case readable with assignment and decision controls disabled without runtime opt-in', async () => {
    const { component, fixture, confirm, decide, assign } = setup({ writesEnabled: false });
    expect(component.boundCase()).not.toBeNull();
    confirm();
    await component.submitConfirmedDecision();
    component.reviewerId.set(otherId);
    component.openAssignmentConfirmation();
    await component.submitConfirmedAssignment();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('fieldset.option-list').disabled).toBe(true);
    expect(decide).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });

  it('requires a newer case revision after an ambiguous write and a reload', async () => {
    const { component, confirm, decide, showCase } = setup();
    decide.mockResolvedValue({ kind: 'unavailable' });
    confirm();
    await component.submitConfirmedDecision();
    await component.reloadCase();
    showCase();
    confirm();
    await component.submitConfirmedDecision();
    expect(decide).toHaveBeenCalledTimes(1);
    showCase('8');
    confirm();
    await component.submitConfirmedDecision();
    expect(decide).toHaveBeenCalledTimes(2);
  });

  it('withholds a matching decision receipt when server decision permission is lost during readback', async () => {
    const { component, confirm, permission, verify } = setup();
    verify.mockImplementation(async () => {
      permission.mockResolvedValue({ kind: 'verified', value: false });
      return true;
    });
    confirm();
    await component.submitConfirmedDecision();
    expect(component.actionStatus()).toBe('denied');
    expect(component.receipt()).toBeUndefined();
  });

  it('withholds assignment success when fresh scoped readback disagrees', async () => {
    const { component, verifyAssignment } = setup({ caseState: 'Open' });
    verifyAssignment.mockResolvedValue(false);
    component.reviewerId.set(otherId);
    component.openAssignmentConfirmation();
    await component.submitConfirmedAssignment();
    expect(component.assignmentReceipt()).toBeUndefined();
    expect(component.actionStatus()).toBe('unavailable');
    expect(verifyAssignment).toHaveBeenCalledWith(
      expect.objectContaining({ caseId: id, moduleScope: 'social' }), otherId,
      { caseId: id, caseRevision: 8, assignmentRevision: 3 }, 'aaa.bbb.ccc',
    );
  });

  it('projects only evidence inspection status and clears it with the session', async () => {
    const { fixture, component, inspect, state } = setup();
    await component.inspectCaseEvidence();
    expect(inspect).toHaveBeenCalledWith(
      expect.objectContaining({ caseId: id, moduleScope: 'social' }),
      3,
      'aaa.bbb.ccc',
    );
    expect(component.evidenceStatus()).toBe('verified');
    state.set({ status: 'expired' });
    fixture.detectChanges();
    expect(component.evidenceStatus()).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('minimized evidence inspected');
  });

  it('confirms assignment of an Open case with its exact revisions and hides reviewer identity afterward', async () => {
    const { fixture, component, assign, permission } = setup({ caseState: 'Open' });
    component.reviewerId.set(otherId);
    await component.submitConfirmedAssignment();
    expect(assign).not.toHaveBeenCalled();
    component.openAssignmentConfirmation();
    await component.submitConfirmedAssignment();
    expect(permission).toHaveBeenCalledWith('aaa.bbb.ccc', 'moderation.case.assign', 'social');
    expect(assign).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ caseId: id, moduleScope: 'social' }),
      {
        assigneeReviewerAccountId: otherId,
        expectedCaseRevision: 7,
        expectedAssignmentRevision: 2,
      },
      'aaa.bbb.ccc',
    );
    expect(component.assignmentReceipt()).toEqual({
      caseId: id,
      caseRevision: 8,
      assignmentRevision: 3,
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Reviewer assignment confirmed');
    expect(fixture.nativeElement.innerHTML).not.toContain(otherId);
    component.reviewerId.set(otherId);
    component.openAssignmentConfirmation();
    expect(component.confirmingAssignment()).toBeNull();
  });

  it.each(['Decided', 'Closed'])('blocks transitions from %s', async (caseState) => {
    const { component, assign, decide, confirm } = setup({ caseState });
    confirm();
    component.reviewerId.set(otherId);
    component.openAssignmentConfirmation();
    await component.submitConfirmedAssignment();
    await component.submitConfirmedDecision();
    expect(assign).not.toHaveBeenCalled();
    expect(decide).not.toHaveBeenCalled();
  });

  it('cancels assignment and denies a revoked assignment grant', async () => {
    const { component, assign, permission } = setup();
    component.reviewerId.set(otherId);
    component.openAssignmentConfirmation();
    component.cancelConfirmation();
    await component.submitConfirmedAssignment();
    expect(permission).not.toHaveBeenCalled();
    component.reviewerId.set(otherId);
    component.openAssignmentConfirmation();
    permission.mockResolvedValue({ kind: 'verified', value: false });
    await component.submitConfirmedAssignment();
    expect(assign).not.toHaveBeenCalled();
    expect(component.actionStatus()).toBe('denied');
  });

  it('releases no receipt from a pending assignment after session expiry and sends one command', async () => {
    const { component, assign, state } = setup();
    let respond!: (value: unknown) => void;
    assign.mockReturnValue(
      new Promise((resolve) => {
        respond = resolve;
      }),
    );
    component.reviewerId.set(otherId);
    component.openAssignmentConfirmation();
    const pending = component.submitConfirmedAssignment();
    await vi.waitFor(() => expect(assign).toHaveBeenCalledTimes(1));
    await component.submitConfirmedAssignment();
    state.set({ status: 'expired' });
    respond({ kind: 'verified', value: { caseId: id, caseRevision: 8, assignmentRevision: 3 } });
    await pending;
    expect(assign).toHaveBeenCalledTimes(1);
    expect(component.assignmentReceipt()).toBeUndefined();
    expect(component.confirmingAssignment()).toBeNull();
  });

  it('locks the case snapshot after an assignment conflict until reload', async () => {
    const { component, assign, confirm, reload } = setup();
    component.reviewerId.set(otherId);
    component.openAssignmentConfirmation();
    assign.mockResolvedValue({ kind: 'conflict' });
    await component.submitConfirmedAssignment();
    expect(component.actionStatus()).toBe('conflict');
    confirm();
    expect(component.confirming()).toBeNull();
    await component.reloadCase();
    expect(reload).toHaveBeenCalledWith({
      screen: 'AD14',
      resourceId: id,
      moduleScope: 'social',
    });
  });

  it('keeps decisions available at the safe assignment revision limit and disables reassignment', async () => {
    const { component, confirm, decide } = setup({
      assignmentRevision: String(Number.MAX_SAFE_INTEGER),
    });
    expect(component.assignmentCase()).toBeNull();
    confirm();
    await component.submitConfirmedDecision();
    expect(decide).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ expectedAssignmentRevision: Number.MAX_SAFE_INTEGER }),
      'aaa.bbb.ccc',
    );
  });

  const recordedFields = {
    historyState: { value: 'recorded' },
    decisionKind: { value: 'AccountRestricted' },
    decidedAtUtc: { value: '2026-12-01T10:20:30Z' },
  };

  it('renders a verified historical decision separately from a Closed case and current-action receipts', async () => {
    const { fixture, component, confirm, assign, decide } = setup({
      caseState: 'Closed',
      historyFields: {
        ...recordedFields,
        evidence: { value: 'private-chat-canary', disclosure: 'evidence' },
        reason: { value: 'private-reason-canary', restricted: true },
      },
    });
    const root = fixture.nativeElement as HTMLElement;
    const section = root.querySelector('[aria-labelledby="ad14-decision-history"]');
    expect(root.querySelector('.status-badge-active')?.textContent).toContain('Closed');
    expect(section?.querySelector('h2')?.textContent).toContain('Recorded decision');
    expect(section?.textContent).toContain('Account restricted');
    expect(section?.querySelector('time')?.getAttribute('datetime')).toBe('2026-12-01T10:20:30Z');
    expect(root.textContent).not.toContain('confirmed');
    expect(root.innerHTML).not.toContain('private-');
    expect(component.receipt()).toBeUndefined();

    confirm();
    component.reviewerId.set(otherId);
    component.openAssignmentConfirmation();
    await component.submitConfirmedDecision();
    await component.submitConfirmedAssignment();
    expect(decide).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });

  it.each([
    ['none', 'No previous decision is recorded'],
    ['invalid', 'incomplete or could not be verified'],
    ['unavailable', 'Recorded decision information is unavailable'],
  ])('renders the %s decision history state without a timestamp', (status, message) => {
    const { fixture } = setup({
      caseState: 'Closed',
      historyFields: { historyState: { value: status } },
    });
    const section = fixture.nativeElement.querySelector(
      '[aria-labelledby="ad14-decision-history"]',
    );
    expect(section.textContent).toContain(message);
    expect(section.querySelector('time')).toBeNull();
  });

  it('withholds a previous decision when the case changes or the session expires', () => {
    const { fixture, component, state, showCase } = setup({
      caseState: 'Decided',
      historyFields: recordedFields,
    });
    expect(component.history().status).toBe('recorded');
    fixture.componentRef.setInput('resourceId', otherId);
    fixture.detectChanges();
    expect(component.history().status).toBe('denied');
    expect(fixture.nativeElement.textContent).not.toContain('Account restricted');
    showCase();
    expect(component.history().status).toBe('recorded');
    state.set({ status: 'expired' });
    fixture.detectChanges();
    expect(component.history().status).toBe('expired');
    expect(fixture.nativeElement.textContent).not.toContain('Account restricted');
  });

  it.each([
    ['loading', 'Loading recorded decision'],
    ['denied', 'Access to the recorded decision was denied'],
    ['error', 'The recorded decision could not be loaded'],
  ])('shows the safe history message for a %s case lookup', (status, message) => {
    const { fixture } = setup();
    fixture.componentRef.setInput('view', { status });
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[aria-labelledby="ad14-decision-history"]').textContent,
    ).toContain(message);
  });
});
