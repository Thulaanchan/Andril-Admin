import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectAuditReview } from '../../services/audit-review-policy';

@Component({
  selector: 'app-admin-audit-log-list',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, RouterLink],
  templateUrl: './audit-log-list.component.html',
  styleUrl: './audit-log-list.component.scss',
})
export class AuditLogListComponent {
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectAuditReview(raw) },
  );
  readonly detailOpen = signal(false);

  stateMessage(): string {
    if (this.view().status === 'denied')
      return 'No independently authorized audit registry is available to this session.';
    if (this.view().status === 'error')
      return 'Audit history could not be reviewed. Details are withheld.';
    return 'Audit records, event identities and timestamps are unavailable.';
  }

  openRegistryDetails(): void {
    this.detailOpen.set(true);
  }
  closeRegistryDetails(): void {
    this.detailOpen.set(false);
  }
  exportEvidence(): boolean {
    return false;
  }
  deleteAuditRecord(_recordId: string): boolean {
    return false;
  }
}
