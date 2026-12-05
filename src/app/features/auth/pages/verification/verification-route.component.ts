import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { VerificationPageComponent } from './verification-page.component';
@Component({
  selector: 'app-verification-route',
  standalone: true,
  imports: [VerificationPageComponent],
  template: `<app-verification-page
    [challenge]="session.state().challenge || null"
    [view]="
      session.state().status === 'verification-required'
        ? 'challenge'
        : session.state().status === 'authenticating'
          ? 'loading'
          : session.state().status === 'expired'
            ? 'expired'
            : session.state().status === 'denied'
              ? 'invalid'
              : 'unavailable'
    "
    [remaining]="remaining()"
    [resendAvailable]="resendAvailable()"
    (verifyRequested)="verify($event)"
    (factorSelected)="session.selectFactor($event)"
    (resendRequested)="session.resend()"
    (cancelled)="cancel()"
  />`,
})
export class VerificationRouteComponent {
  readonly session = inject(SessionBoundary);
  private readonly router = inject(Router);
  private readonly now = signal(Date.now());
  readonly remaining = computed(() => {
    const challenge = this.session.state().challenge;
    if (!challenge) return 'Unavailable';
    const seconds = Math.max(0, Math.ceil((challenge.expiresAt - this.now()) / 1000));
    return `${Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
  });
  readonly resendAvailable = computed(
    () =>
      this.session.state().status === 'verification-required' &&
      (this.session.state().challenge?.resendAt ?? Infinity) <= this.now(),
  );
  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
  async verify(code: string): Promise<void> {
    await this.session.verify(code);
    const landing = this.session.landingPath;
    if (this.session.hasSession() && landing) await this.router.navigateByUrl(landing);
  }

  async cancel(): Promise<void> {
    this.session.logout();
    await this.router.navigateByUrl('/auth/login');
  }
}
