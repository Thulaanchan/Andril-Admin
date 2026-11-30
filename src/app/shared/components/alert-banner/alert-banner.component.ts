import { Component, input } from '@angular/core';
@Component({
  selector: 'app-alert-banner',
  standalone: true,
  template: `<p class="alert-banner" [attr.role]="urgent() ? 'alert' : 'status'">
    {{ message() }}
  </p>`,
  styles: [
    `
      .alert-banner {
        padding: 14px 18px;
        border: 1px solid #fde68a;
        border-radius: 12px;
        color: #784914;
        background: #fffbeb;
        font-size: 14px;
        line-height: 1.5;
      }
    `,
  ],
})
export class AlertBannerComponent {
  readonly message = input.required<string>();
  readonly urgent = input(false);
}
