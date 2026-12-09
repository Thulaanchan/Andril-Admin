import { Component, computed, inject } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import {
  ADMIN_REVIEW_REQUIREMENTS,
  AdminReviewBoundary,
} from '../../../../../core/api/adapters/admin-review-boundary';
import {
  accountStandingPermission,
  projectAccountStanding,
} from '../../../../../core/api/adapters/account-standing';
import { isNonEmptyUuid } from '../../../../../core/api/adapters/api-field-validation';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

@Component({
  selector: 'app-user-details',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './user-details.component.html',
  styleUrl: './user-details.component.scss',
})
export class UserDetailsComponent extends ReviewPresentation {
  private readonly requirement = inject(ADMIN_REVIEW_REQUIREMENTS)['AD05'];
  private readonly boundary = inject(AdminReviewBoundary, { optional: true });
  private readonly session = inject(SessionBoundary);

  readonly standingConfigured = !!this.requirement;
  private readonly standingAllowed = computed(() => {
    const session = this.session.state();
    return (
      session.status === 'authenticated' &&
      (session.session?.expiresAt ?? 0) > Date.now() &&
      this.requirement?.permission === accountStandingPermission &&
      this.requirement.module === undefined &&
      this.session.allows(accountStandingPermission)
    );
  });

  readonly loadingStanding = computed(
    () =>
      this.standingAllowed() &&
      isNonEmptyUuid(this.resourceId()) &&
      this.view().status === 'loading',
  );

  readonly standing = computed(() => {
    const id = this.resourceId();
    const view = this.view();
    if (
      !isNonEmptyUuid(id) ||
      !this.standingAllowed() ||
      this.boundary?.state() !== view ||
      view.status !== 'ready' ||
      !this.resourceMatches()
    )
      return null;

    const data = this.minimized().data;
    if (data?.screen !== 'AD05' || data.resourceModule || data.authorizedModules.length)
      return null;
    const fields = data.fields;
    const revision = fields['ownerRevision']?.value ?? '';
    if (!/^\d+$/.test(revision)) return null;
    return projectAccountStanding(id, {
      accountId: fields['accountId']?.value,
      ownerState: fields['ownerState']?.value,
      ownerRevision: Number(revision),
      changedAtUtc: fields['changedAtUtc']?.value,
    });
  });

  readonly standingMessage = computed(() => {
    if (this.session.state().status === 'expired')
      return 'Session expired. Sign in to view account standing.';
    const id = this.resourceId();
    const status = this.view().status;
    if (
      status === 'invalid-input' ||
      (id !== null && !isNonEmptyUuid(id)) ||
      (id === null && status === 'not-found')
    )
      return 'Enter a valid account identifier.';
    if (id === null) return 'Select an account to look up its standing.';
    if (!this.standingAllowed() || status === 'denied')
      return 'Access to account standing was denied.';
    if (this.standing()) return 'Account standing loaded.';
    switch (status) {
      case 'loading':
        return 'Loading account standing…';
      case 'empty':
        return 'No account standing was returned.';
      case 'not-found':
        return 'No accessible account was found for this identifier.';
      case 'ready':
      case 'invalid-response':
        return 'The account-standing response could not be verified.';
      default:
        return 'Account standing is unavailable. Try a fresh lookup.';
    }
  });

  readonly canReloadStanding = computed(
    () =>
      !!this.boundary &&
      this.standingAllowed() &&
      isNonEmptyUuid(this.resourceId()) &&
      this.boundary.state().status !== 'loading',
  );

  async reloadStanding(): Promise<void> {
    const id = this.resourceId();
    if (!this.canReloadStanding() || !isNonEmptyUuid(id)) return;
    await this.boundary?.load({ screen: 'AD05', resourceId: id });
  }
}
