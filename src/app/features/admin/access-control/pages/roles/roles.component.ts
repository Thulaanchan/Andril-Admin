import { Component, inject, input, signal } from '@angular/core';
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
  readonly mutationStatus = signal<
    'idle' | 'submitting' | 'verified' | 'denied' | 'not-found' | 'unavailable'
  >('idle');
  readonly targetSubject = signal('');
  readonly targetPermission = signal('');
  readonly targetModuleScope = signal<ModuleScope>('social');

  canMutateGrant(permission: 'admin.grant.issue' | 'admin.grant.revoke'): boolean {
    return !!this.authorizedToken(permission, this.targetModuleScope());
  }

  async submitGrant(): Promise<AccessControlMutationResult> {
    return this.grantPermission({
      requestKey: crypto.randomUUID(),
      targetSubject: this.targetSubject().trim(),
      permission: this.targetPermission().trim(),
      moduleScope: this.targetModuleScope(),
    });
  }

  async submitRevoke(): Promise<AccessControlMutationResult> {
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
    const token = this.authorizedToken('admin.grant.issue', payload.moduleScope);
    if (!token) {
      this.mutationStatus.set('denied');
      return { kind: 'denied' };
    }
    this.mutationStatus.set('submitting');
    const res = await this.accessControlApi.grantPermission(payload, token);
    this.mutationStatus.set(res.kind);
    return res;
  }

  async revokePermission(payload: {
    requestKey: string;
    targetSubject: string;
    permission: string;
    moduleScope?: ModuleScope | null;
  }): Promise<AccessControlMutationResult> {
    const token = this.authorizedToken('admin.grant.revoke', payload.moduleScope);
    if (!token) {
      this.mutationStatus.set('denied');
      return { kind: 'denied' };
    }
    this.mutationStatus.set('submitting');
    const res = await this.accessControlApi.revokePermission(payload, token);
    this.mutationStatus.set(res.kind);
    return res;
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
