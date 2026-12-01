import { Component, input, signal } from '@angular/core';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectSettingsReview } from '../../services/settings-review-policy';

@Component({
  selector: 'app-admin-system-settings',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent],
  templateUrl: './system-health.component.html',
  styleUrl: './system-health.component.scss',
})
export class SystemHealthComponent {
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectSettingsReview(raw) },
  );
  readonly reviewOpen = signal(false);

  saveConfiguration(): boolean {
    return false;
  }
  setMaintenanceMode(_enabled: boolean): boolean {
    return false;
  }
  changeFeatureFlag(_key: string, _enabled: boolean): boolean {
    return false;
  }
  publishConfiguration(): boolean {
    return false;
  }
  runHealthProbe(): boolean {
    return false;
  }

  openConfigurationReview(): void {
    this.reviewOpen.set(true);
  }
  closeConfigurationReview(): void {
    this.reviewOpen.set(false);
  }
}
