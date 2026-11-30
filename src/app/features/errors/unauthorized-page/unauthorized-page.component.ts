import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
@Component({
  selector: 'app-unauthorized-page',
  standalone: true,
  imports: [RouterLink],
  template: `<main class="error-page">
    <p class="error-code">{{ expired ? 'Session' : '403' }}</p>
    <h1>{{ expired ? 'Session expired' : 'Administrative access denied' }}</h1>
    <p>
      {{
        expired
          ? 'Your local session has expired. Sign in again when administrative access is available.'
          : 'A verified session and the required permissions are needed.'
      }}
    </p>
    <a routerLink="/auth/login">Return to Admin Login</a>
  </main>`,
  styles: [
    `
      .error-page {
        max-width: 640px;
        margin: 15vh auto;
        padding: 32px;
      }
      h1 {
        font-size: 30px;
      }
      p,
      a {
        display: block;
        margin-top: 20px;
        line-height: 1.6;
      }
      .error-code {
        color: #006d77;
        font-weight: 700;
      }
      a {
        color: #006d77;
      }
      a:focus-visible {
        outline: 3px solid #006d77;
        outline-offset: 4px;
      }
    `,
  ],
})
export class UnauthorizedPageComponent {
  readonly expired = inject(ActivatedRoute).snapshot.data['reason'] === 'expired';
}
