import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { Credentials } from '../../../../core/models/auth/auth-state';
import { LoginFormComponent } from '../../components/login-form/login-form.component';
@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [LoginFormComponent],
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  readonly session = inject(SessionBoundary);
  private readonly router = inject(Router);
  async signIn(credentials: Credentials): Promise<void> {
    await this.session.signIn(credentials);
    if (this.session.hasChallenge()) await this.router.navigateByUrl('/auth/verification');
  }
}
