import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectRolesReview } from '../../services/roles-review-policy';

@Component({
  selector: 'app-admin-roles',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, RouterLink],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss',
})
export class RolesComponent {
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectRolesReview(raw) },
  );
  readonly detailsOpen = signal(false);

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
