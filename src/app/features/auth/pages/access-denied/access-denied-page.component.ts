import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-access-denied-page',
  standalone: true,
  imports: [RouterLink],
  template: `<main>
    <h1>Administrative access denied</h1>
    <p>A verified session and the required permissions are needed.</p>
    <a routerLink="/auth/login">Return to Admin Login</a>
  </main>`,
  styles: [
    `
      main {
        max-width: 640px;
        margin: 15vh auto;
        padding: 32px;
      }
      p,
      a {
        display: block;
        margin-top: 20px;
      }
    `,
  ],
})
export class AccessDeniedPageComponent {}
