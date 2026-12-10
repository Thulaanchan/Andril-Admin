import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectRolesReview } from '../../services/roles-review-policy';
import {
  AccessControlMutationResult,
  HttpAccessControlMutationsApi,
} from '../../../../../core/api/adapters/http-access-control-mutations-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { isNonEmptyUuid } from '../../../../../core/api/adapters/api-field-validation';
import { AuthState } from '../../../../../core/models/auth/auth-state';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { ModuleScope } from '../../../../../core/models/module-scope/module-scope';

@Component({
  selector: 'app-admin-roles',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, RouterLink],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss',
})
export class RolesComponent {
  private readonly accessControlApi = inject(HttpAccessControlMutationsApi);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);
  private readonly sessionBoundary = inject(SessionBoundary);

  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectRolesReview(raw) },
  );
  readonly detailsOpen = signal(false);
  private readonly mutation = signal<{
    readonly owner: AuthState;
    readonly status: 'submitting' | AccessControlMutationResult['kind'];
  } | null>(null);
  readonly mutationStatus = computed(() => {
    const mutation = this.mutation();
    return mutation?.owner === this.sessionBoundary.state() ? mutation.status : 'idle';
  });
  readonly targetSubject = signal('');
  readonly targetPermission = signal('');
  readonly targetModuleScope = signal<ModuleScope>('social');
  readonly validSubject = computed(() => isNonEmptyUuid(this.targetSubject().trim()));
  readonly validTarget = computed(() => this.validSubject() && !!this.targetPermission().trim());

  canMutateGrant(permission: 'admin.grant.issue' | 'admin.grant.revoke'): boolean {
    return !!this.authorizedToken(permission, this.targetModuleScope());
  }

  async submitGrant(): Promise<AccessControlMutationResult> {
    if (!this.validTarget()) return { kind: 'denied' };
    return this.grantPermission({
      requestKey: crypto.randomUUID(),
      targetSubject: this.targetSubject().trim(),
      permission: this.targetPermission().trim(),
      moduleScope: this.targetModuleScope(),
    });
  }

  async submitRevoke(): Promise<AccessControlMutationResult> {
    if (!this.validTarget()) return { kind: 'denied' };
    return this.revokePermission({
      requestKey: crypto.randomUUID(),
      targetSubject: this.targetSubject().trim(),
      permission: this.targetPermission().trim(),
      moduleScope: this.targetModuleScope(),
    });
  }

  private authorizedToken(permission: string, moduleScope?: ModuleScope | null): string | null {
    if (
      !this.sessionBoundary.hasSession() ||
      !this.sessionBoundary.allows(permission, moduleScope ?? undefined)
    ) {
      return null;
    }
    return this.accessToken();
  }

  async grantPermission(payload: {
    requestKey: string;
    targetSubject: string;
    permission: string;
    moduleScope?: ModuleScope | null;
    expiresAtUtc?: string | null;
  }): Promise<AccessControlMutationResult> {
    return this.runMutation('admin.grant.issue', payload.moduleScope, (token) =>
      this.accessControlApi.grantPermission(payload, token),
    );
  }

  async revokePermission(payload: {
    requestKey: string;
    targetSubject: string;
    permission: string;
    moduleScope?: ModuleScope | null;
  }): Promise<AccessControlMutationResult> {
    return this.runMutation('admin.grant.revoke', payload.moduleScope, (token) =>
      this.accessControlApi.revokePermission(payload, token),
    );
  }

  private async runMutation(
    permission: 'admin.grant.issue' | 'admin.grant.revoke',
    scope: ModuleScope | null | undefined,
    send: (token: string) => Promise<AccessControlMutationResult>,
  ): Promise<AccessControlMutationResult> {
    if (this.mutationStatus() === 'submitting') return { kind: 'denied' };
    const token = this.authorizedToken(permission, scope);
    const owner = this.sessionBoundary.state();
    if (!token) {
      this.mutation.set({ owner, status: 'denied' });
      return { kind: 'denied' };
    }

    const request = { owner, status: 'submitting' } as const;
    this.mutation.set(request);
    let result: AccessControlMutationResult;
    try {
      result = await send(token);
    } catch {
      result = { kind: 'unavailable' };
    }
    if (this.mutation() !== request) return { kind: 'unavailable' };
    if (this.sessionBoundary.state() !== owner || this.authorizedToken(permission, scope) !== token) {
      this.mutation.set(null);
      return { kind: 'unavailable' };
    }
    this.mutation.set({ owner, status: result.kind });
    return result;
  }

  clearMutationFeedback(): void {
    if (this.mutationStatus() !== 'submitting') this.mutation.set(null);
  }

  stateMessage(): string {
    if (this.view().status === 'denied')
      return 'No independently authorized role catalog is available to this session.';
    if (this.view().status === 'error')
      return 'The role catalog could not be reviewed. Details are withheld.';
    return 'Role definitions, grants and assigned accounts are unavailable.';
  }

  openCatalogDetails(): void {
    this.detailsOpen.set(true);
  }

  closeCatalogDetails(): void {
    this.detailsOpen.set(false);
  }

  requestPermissionChange(_attempt?: unknown): boolean {
    return false;
  }
}
