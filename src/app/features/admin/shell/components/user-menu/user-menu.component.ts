import { Component, input, output, signal } from '@angular/core';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
@Component({
  selector: 'app-admin-user-menu',
  standalone: true,
  imports: [ModalComponent],
  template: `<button
      class="user-profile"
      type="button"
      [attr.aria-expanded]="opened()"
      aria-haspopup="dialog"
      (click)="opened.set(true)"
    >
      <span class="user-avatar" aria-hidden="true">—</span
      ><span class="user-meta"
        ><span class="user-name">{{ label() }}</span
        ><span class="user-role">{{ sessionLabel() }}</span></span
      ><svg
        aria-hidden="true"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="m6 9 6 6 6-6" />
      </svg></button
    ><app-modal [open]="opened()" heading="Account and session" (closed)="opened.set(false)"
      ><p>{{ sessionLabel() }}</p>
      <button type="button" class="btn-outline" (click)="logout()">
        Clear local session
      </button></app-modal
    >`,
})
export class UserMenuComponent {
  readonly label = input('Account unavailable');
  readonly sessionLabel = input('No verified session');
  readonly logoutRequested = output<void>();
  readonly opened = signal(false);
  logout(): void {
    this.opened.set(false);
    this.logoutRequested.emit();
  }
}
