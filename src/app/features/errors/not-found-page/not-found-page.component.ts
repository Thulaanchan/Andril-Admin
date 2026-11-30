import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink],
  template: `<main class="error-page">
    <p class="error-code">404</p>
    <h1>Page not found</h1>
    <p>The requested page does not exist.</p>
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
      .error-code,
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
export class NotFoundPageComponent {}
