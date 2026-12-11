import { Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { NavbarComponent } from '../components/navbar/navbar.component';
import {
  ADMIN_NAVIGATION,
  NavigationItem,
  SidebarComponent,
} from '../components/sidebar/sidebar.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [NavbarComponent, SidebarComponent, ModalComponent],
  template: `<div class="andril-admin">
    <a class="skip-link" href="#admin-content" (click)="skipToContent($event)">Skip to main content</a
    ><app-admin-navbar
      [health]="health()"
      [incidents]="incidents()"
      [sessionLabel]="sessionLabel()"
      (helpRequested)="helpOpen.set(true)"
      (logoutRequested)="logout()"
    />
    <div class="layout-body">
      <app-admin-sidebar
        [active]="activeNavigation()"
        [items]="navigation()"
        [sessionLabel]="sessionLabel()"
      />
      <main #mainContent id="admin-content" class="main-content" tabindex="-1"><ng-content /></main>
    </div>
    <app-modal [open]="helpOpen()" heading="Admin interface help" (closed)="helpOpen.set(false)"
      ><p>
        Learning, Hobbies and Social are separate product modules. Available navigation and data
        depend on your authorized access.
      </p>
      <p>
        Unavailable values do not mean zero. Contact platform support if access or data remains
        unavailable.
      </p></app-modal
    >
  </div>`,
})
export class AdminShellComponent {
  readonly activeNavigation = input('dashboard');
  readonly navigation = input<readonly NavigationItem[]>(ADMIN_NAVIGATION);
  readonly health = input<string | null>(null);
  readonly incidents = input<string | null>(null);
  readonly sessionLabel = input('No verified session');
  readonly logoutRequested = output<void>();
  readonly helpOpen = signal(false);
  private readonly mainContent = viewChild.required<ElementRef<HTMLElement>>('mainContent');
  private readonly session = inject(SessionBoundary);
  private readonly router = inject(Router, { optional: true });

  skipToContent(event: MouseEvent): void {
    event.preventDefault();
    this.mainContent().nativeElement.focus();
  }

  logout(): void {
    this.session.logout();
    this.logoutRequested.emit();
    void this.router?.navigateByUrl('/auth/login', { replaceUrl: true });
  }
}
