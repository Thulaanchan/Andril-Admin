import { Component, inject, input, signal } from '@angular/core';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectProfileReview } from '../../services/profile-review-policy';

@Component({
  selector: 'app-admin-profile',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent],
  templateUrl: './admin-profile.component.html',
  styleUrl: './admin-profile.component.scss',
})
export class AdminProfileComponent {
  private readonly sessionBoundary = inject(SessionBoundary);
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectProfileReview(raw) },
  );
  readonly sessionsOpen = signal(false);
  readonly securityNoticeOpen = signal(false);

  openSessionDetails(): void {
    this.sessionsOpen.set(true);
  }
  closeSessionDetails(): void {
    this.sessionsOpen.set(false);
  }
  openSecurityNotice(): void {
    this.securityNoticeOpen.set(true);
  }
  closeSecurityNotice(): void {
    this.securityNoticeOpen.set(false);
  }
  requestPasswordChange(): boolean {
    return false;
  }
  requestMfaChange(): boolean {
    return false;
  }
  revokeSession(_sessionId: string): boolean {
    return false;
  }
  revokeOtherSessions(): boolean {
    return false;
  }

  signOutLocally(): void {
    this.sessionBoundary.logout();
  }
}
