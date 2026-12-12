import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import {
  ADMIN_REVIEW_REQUIREMENTS,
  AdminReviewBoundary,
} from '../../../../../core/api/adapters/admin-review-boundary';
import { AdminAuthApi } from '../../../../../core/api/adapters/admin-auth-api';
import {
  CaseAssignmentReceipt,
  CaseDecisionKind,
  CaseDecisionReceipt,
  CaseReference,
  HttpModerationActionsApi,
  caseDecisionKinds,
  isCaseDecision,
  isCaseDecisionName,
  isCaseDecisionTime,
  isModerationId,
  isModerationRevision,
} from '../../../../../core/api/adapters/http-moderation-actions-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { AuthState } from '../../../../../core/models/auth/auth-state';
import { isModuleScope, ModuleScope } from '../../../../../core/models/module-scope/module-scope';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

interface CaseSnapshot extends CaseReference {
  readonly view: ReviewView;
  readonly owner: AuthState;
  readonly expectedCaseRevision: number;
  readonly expectedAssignmentRevision: number;
}

interface LoadedCase extends CaseSnapshot {
  readonly expectedEvidenceRevision: number;
}

type DecisionState = 'idle' | 'submitting' | 'denied' | 'conflict' | 'unavailable' | 'applied';

@Component({
  selector: 'app-report-details',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './report-details.component.html',
  styleUrl: './report-details.component.scss',
})
export class ReportDetailsComponent extends ReviewPresentation {
  private readonly lifetime = inject(DestroyRef);
  private readonly moderationApi = inject(HttpModerationActionsApi);
  private readonly authApi = inject(AdminAuthApi);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);
  private readonly session = inject(SessionBoundary);
  private readonly boundary = inject(AdminReviewBoundary, { optional: true });
  private readonly requirement = inject(ADMIN_REVIEW_REQUIREMENTS)['AD14'];
  private readonly loaded = signal<{ view: ReviewView; owner: AuthState } | null>(null);
  private readonly confirmation = signal<{ record: LoadedCase; kind: CaseDecisionKind } | null>(
    null,
  );
  private readonly assignment = signal<{ record: CaseSnapshot; assignee: string } | null>(null);
  private readonly submittedCase = signal<Pick<CaseSnapshot, 'owner' | 'caseId' | 'moduleScope' | 'expectedCaseRevision'> | null>(null);
  private readonly outcome = signal<{
    record: CaseSnapshot;
    status: DecisionState;
    operation?: 'assign';
    assignmentReceipt?: CaseAssignmentReceipt;
    receipt?: CaseDecisionReceipt;
  } | null>(null);
  private readonly inspection = signal<{
    record: LoadedCase;
    status: 'verified' | 'denied' | 'unavailable';
  } | null>(null);

  readonly reviewerId = signal('');
  readonly moduleScope = input<ModuleScope | null>(null);
  private readonly reviewScope = computed(() => {
    const requested = this.moduleScope();
    if (requested !== null) return isModuleScope(requested) ? requested : null;
    return this.requirement?.module ?? null;
  });
  readonly caseLookupPath = computed(() => {
    const scope = this.reviewScope();
    return scope === 'learning' || scope === 'hobbies' || scope === 'social'
      ? `/moderation/cases/${scope}`
      : null;
  });
  readonly reviewerIdValid = computed(() => isModerationId(this.reviewerId().trim()));
  readonly selectedDecision = signal<CaseDecisionKind | null>(null);
  readonly busy = signal(false);
  readonly canRefresh = !!this.boundary;
  readonly configuredCaseReview = !!this.requirement;
  readonly choices = [
    { kind: 1, label: 'No violation' },
    { kind: 2, label: 'Content removed' },
    { kind: 3, label: 'Account restricted' },
    { kind: 4, label: 'Escalated' },
  ] as const;

  readonly boundCase = computed(() => {
    const view = this.view();
    const owner = this.session.state();
    const loaded = this.loaded();
    const scope = this.reviewScope();
    const permission = this.requirement?.permission;
    const id = this.resourceId();
    const data = this.minimized().data;
    if (
      loaded?.view !== view ||
      loaded.owner !== owner ||
      !scope ||
      !permission ||
      !this.session.allows(permission, scope) ||
      !isModerationId(id) ||
      data?.resourceId !== id ||
      data.screen !== 'AD14' ||
      data.resourceModule !== scope ||
      !data.authorizedModules.includes(scope) ||
      data.fields['caseId']?.value.toLowerCase() !== id.toLowerCase()
    )
      return null;
    return { view, owner, caseId: id.toLowerCase(), moduleScope: scope };
  });

  readonly history = computed(() => {
    if (this.session.state().status === 'expired') return { status: 'expired' } as const;
    if (this.view().status === 'loading') return { status: 'loading' } as const;
    if (
      this.view().status === 'denied' ||
      (this.configuredCaseReview && this.view().status === 'ready' && !this.boundCase())
    )
      return { status: 'denied' } as const;
    if (this.view().status === 'error') return { status: 'error' } as const;
    if (!this.boundCase()) return { status: 'unavailable' } as const;

    const historyState = this.text('historyState');
    if (historyState === 'none' || historyState === 'invalid') return { status: historyState };
    if (historyState !== 'recorded') return { status: 'unavailable' } as const;

    const kind = this.text('decisionKind');
    const time = this.text('decidedAtUtc');
    if (!isCaseDecisionName(kind) || !isCaseDecisionTime(time))
      return { status: 'invalid' } as const;
    const label = this.choices.find((choice) => caseDecisionKinds[choice.kind] === kind)?.label;
    return { status: 'recorded', label: label ?? kind, time } as const;
  });

  private readonly caseSnapshot = computed<CaseSnapshot | null>(() => {
    const bound = this.boundCase();
    const state = this.text('status');
    if (!bound || (state !== 'Open' && state !== 'Assigned')) return null;
    const expectedCaseRevision = Number(this.text('caseRevision'));
    const expectedAssignmentRevision = Number(this.text('assignmentRevision'));
    if (
      !isModerationRevision(expectedCaseRevision) ||
      expectedCaseRevision >= Number.MAX_SAFE_INTEGER ||
      !isModerationRevision(expectedAssignmentRevision)
    )
      return null;
    return { ...bound, expectedCaseRevision, expectedAssignmentRevision };
  });

  readonly assignmentCase = computed(() => {
    const snapshot = this.caseSnapshot();
    return snapshot && snapshot.expectedAssignmentRevision < Number.MAX_SAFE_INTEGER
      ? snapshot
      : null;
  });

  readonly currentCase = computed<LoadedCase | null>(() => {
    const snapshot = this.caseSnapshot();
    const expectedEvidenceRevision = Number(this.text('evidenceRevision'));
    if (
      !snapshot ||
      this.text('status') !== 'Assigned' ||
      !isModerationRevision(expectedEvidenceRevision)
    )
      return null;
    return { ...snapshot, expectedEvidenceRevision };
  });

  readonly confirmingAssignment = computed(() => {
    const confirmation = this.assignment();
    return confirmation?.record === this.assignmentCase() ? confirmation : null;
  });

  readonly confirming = computed(() => {
    const confirmation = this.confirmation();
    return confirmation?.record === this.currentCase() ? confirmation : null;
  });
  private readonly currentOutcome = computed(() => {
    const outcome = this.outcome();
    return outcome && this.hasSnapshot(outcome.record) ? outcome : null;
  });
  readonly actionStatus = computed(() => this.currentOutcome()?.status ?? 'idle');
  readonly assigning = computed(() => this.currentOutcome()?.operation === 'assign');
  readonly assignmentReceipt = computed(() => this.currentOutcome()?.assignmentReceipt);
  readonly receipt = computed(() => this.currentOutcome()?.receipt);
  readonly evidenceStatus = computed(() => {
    const inspection = this.inspection();
    return inspection?.record === this.currentCase() ? inspection.status : null;
  });

  constructor() {
    super();
    effect(() => {
      const view = this.view();
      this.loaded.set({ view, owner: untracked(() => this.session.state()) });
    });
    effect(() => {
      const id = this.resourceId()?.toLowerCase();
      this.view();
      const owner = this.session.state();
      const scope = this.reviewScope();
      const submitted = untracked(this.submittedCase);
      if (submitted && (submitted.owner !== owner || submitted.caseId !== id || submitted.moduleScope !== scope))
        this.submittedCase.set(null);
      this.confirmation.set(null);
      this.outcome.set(null);
      this.inspection.set(null);
      this.selectedDecision.set(null);
      this.assignment.set(null);
      this.reviewerId.set('');
    });
  }

  get moderationWritesAvailable(): boolean {
    return this.moderationApi.queueAvailable;
  }

  canWriteCase(): boolean {
    const record = this.caseSnapshot();
    const submitted = this.submittedCase();
    return this.moderationWritesAvailable && record !== null && (
      submitted?.owner !== record.owner || submitted.caseId !== record.caseId ||
      submitted.moduleScope !== record.moduleScope ||
      record.expectedCaseRevision > submitted.expectedCaseRevision
    );
  }

  private markSubmitted({ owner, caseId, moduleScope, expectedCaseRevision }: CaseSnapshot): void {
    this.submittedCase.set({ owner, caseId, moduleScope, expectedCaseRevision });
  }

  override stateMessage(): string {
    if (this.session.state().status === 'expired') return 'Session expired. Sign in to continue.';
    if (this.boundCase()) return 'Authorized case details';
    if (this.loaded()?.view === this.view() && this.loaded()?.owner !== this.session.state())
      return 'Session changed. Reload the case to continue.';
    if (this.configuredCaseReview && this.view().status === 'ready' && this.resourceMatches())
      return 'Administrative access denied';
    return super.stateMessage();
  }

  selectDecision(value: number): void {
    this.selectedDecision.set(isCaseDecision(value) ? value : null);
  }

  openConfirmation(): void {
    const record = this.currentCase();
    const kind = this.selectedDecision();
    if (!this.busy() && this.actionStatus() === 'idle' && this.canWriteCase() && record && kind && isCaseDecision(kind)) {
      this.assignment.set(null);
      this.confirmation.set({ record, kind });
    }
  }

  cancelConfirmation(): void {
    this.confirmation.set(null);
    this.assignment.set(null);
  }

  async reloadCase(): Promise<void> {
    const id = this.resourceId();
    const moduleScope = this.reviewScope();
    if (!this.busy() && isModerationId(id) && moduleScope)
      await this.boundary?.load({ screen: 'AD14', resourceId: id, moduleScope });
  }

  async inspectCaseEvidence(): Promise<void> {
    const record = this.currentCase();
    const token = this.accessToken();
    if (
      !record ||
      !token ||
      this.busy() ||
      this.actionStatus() !== 'idle' ||
      !this.isCurrent(record, token)
    )
      return;
    this.busy.set(true);
    this.inspection.set(null);
    try {
      const result = await this.moderationApi.inspectEvidence(
        record,
        record.expectedEvidenceRevision,
        token,
      );
      if (this.isCurrent(record, token))
        this.inspection.set({
          record,
          status:
            result.kind === 'verified' || result.kind === 'denied' ? result.kind : 'unavailable',
        });
    } catch {
      if (this.isCurrent(record, token)) this.inspection.set({ record, status: 'unavailable' });
    } finally {
      this.busy.set(false);
    }
  }

  async submitConfirmedDecision(): Promise<void> {
    const confirmation = this.confirming();
    const token = this.accessToken();
    if (!confirmation || !token || this.busy() || this.actionStatus() !== 'idle' || !this.canWriteCase()) return;
    const { record, kind } = confirmation;
    this.busy.set(true);
    this.confirmation.set(null);
    this.outcome.set({ record, status: 'submitting' });
    try {
      const denial = await this.authorizationFailure(record, token, 'moderation.case.decide');
      if (denial) {
        if (this.hasSnapshot(record)) this.outcome.set({ record, status: denial });
        return;
      }
      if (!this.isCurrent(record, token)) return;
      const decisionId = crypto.randomUUID();
      this.markSubmitted(record);
      const result = await this.moderationApi.recordCaseDecision(
        record,
        {
          decisionId,
          decisionKind: kind,
          expectedCaseRevision: record.expectedCaseRevision,
          expectedAssignmentRevision: record.expectedAssignmentRevision,
          expectedEvidenceRevision: record.expectedEvidenceRevision,
        },
        token,
      );
      if (!this.isCurrent(record, token)) return;
      if (result.kind !== 'verified') {
        this.outcome.set({
          record,
          status: result.kind === 'not-found' ? 'unavailable' : result.kind,
        });
        return;
      }
      const confirmed = await this.moderationApi.verifyCaseReceipt(record, result.value, token);
      const finalDenial = confirmed
        ? await this.authorizationFailure(record, token, 'moderation.case.decide')
        : 'unavailable';
      if (this.isCurrent(record, token))
        this.outcome.set(
          finalDenial ? { record, status: finalDenial } : { record, status: 'applied', receipt: result.value },
        );
    } catch {
      if (this.currentCase() === record) this.outcome.set({ record, status: 'unavailable' });
    } finally {
      if (this.currentCase() === record && this.actionStatus() === 'submitting')
        this.outcome.set({ record, status: 'unavailable' });
      this.busy.set(false);
    }
  }

  openAssignmentConfirmation(): void {
    const record = this.assignmentCase();
    const assignee = this.reviewerId().trim().toLowerCase();
    if (!record || !isModerationId(assignee) || this.busy() || this.actionStatus() !== 'idle' || !this.canWriteCase())
      return;
    this.confirmation.set(null);
    this.assignment.set({ record, assignee });
    this.reviewerId.set('');
  }

  async submitConfirmedAssignment(): Promise<void> {
    const confirmation = this.confirmingAssignment();
    const token = this.accessToken();
    if (!confirmation || !token || this.busy() || this.actionStatus() !== 'idle' || !this.canWriteCase()) return;
    const { record, assignee } = confirmation;
    this.assignment.set(null);
    this.busy.set(true);
    this.outcome.set({ record, status: 'submitting', operation: 'assign' });
    try {
      const denial = await this.authorizationFailure(record, token, 'moderation.case.assign');
      if (denial) {
        if (this.hasSnapshot(record))
          this.outcome.set({ record, status: denial, operation: 'assign' });
        return;
      }
      if (!this.isCurrent(record, token)) return;
      this.markSubmitted(record);
      const result = await this.moderationApi.assignCase(
        record,
        {
          assigneeReviewerAccountId: assignee,
          expectedCaseRevision: record.expectedCaseRevision,
          expectedAssignmentRevision: record.expectedAssignmentRevision,
        },
        token,
      );
      if (!this.isCurrent(record, token)) return;
      if (result.kind === 'verified') {
        const confirmed = await this.moderationApi.verifyCaseAssignment(record, assignee, result.value, token);
        const finalDenial = confirmed
          ? await this.authorizationFailure(record, token, 'moderation.case.assign')
          : 'unavailable';
        if (this.isCurrent(record, token))
          this.outcome.set(finalDenial
            ? { record, status: finalDenial, operation: 'assign' }
            : { record, status: 'applied', operation: 'assign', assignmentReceipt: result.value });
      } else {
        this.outcome.set({
          record,
          status: result.kind === 'not-found' ? 'unavailable' : result.kind,
          operation: 'assign',
        });
      }
    } catch {
      if (this.hasSnapshot(record))
        this.outcome.set({ record, status: 'unavailable', operation: 'assign' });
    } finally {
      if (this.hasSnapshot(record) && this.actionStatus() === 'submitting')
        this.outcome.set({ record, status: 'unavailable', operation: 'assign' });
      this.busy.set(false);
    }
  }

  private async authorizationFailure(
    record: CaseSnapshot,
    token: string,
    permission: 'moderation.case.assign' | 'moderation.case.decide',
  ): Promise<'denied' | 'unavailable' | null> {
    if (!this.moderationWritesAvailable || !this.isCurrent(record, token) ||
        !(await this.session.revalidate()) || !this.isCurrent(record, token)) return 'unavailable';
    const authority = await this.authApi.permission(token, permission, record.moduleScope);
    if (!this.moderationWritesAvailable || !this.isCurrent(record, token) || authority.kind === 'unavailable') return 'unavailable';
    return authority.kind === 'verified' && authority.value ? null : 'denied';
  }

  private hasSnapshot(record: CaseSnapshot): boolean {
    return record === this.currentCase() || record === this.assignmentCase();
  }

  private isCurrent(record: CaseSnapshot, token: string): boolean {
    return (
      !this.lifetime.destroyed &&
      this.session.hasSession() &&
      this.hasSnapshot(record) &&
      this.accessToken() === token
    );
  }
}
