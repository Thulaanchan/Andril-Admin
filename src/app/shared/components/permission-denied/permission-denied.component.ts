import { Component } from '@angular/core';
@Component({
  selector: 'app-permission-denied',
  standalone: true,
  template: `<section class="denial" role="status">
    <h2>Dashboard access denied</h2>
    <p>A verified session and the required module permissions are needed.</p>
  </section>`,
  styles: [
    `
      .denial {
        padding: 28px;
        background: #fff;
        border: 1px solid #fecaca;
        border-radius: 18px;
      }
      h2 {
        font-size: 20px;
        color: #991b1b;
      }
      p {
        margin-top: 12px;
        color: #64748b;
        font-size: 14px;
      }
    `,
  ],
})
export class PermissionDeniedComponent {}
