import { Component, input } from '@angular/core';
export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'subdued' | 'rose';
@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="badge" [class]="'badge ' + tone()">{{ text() }}</span>`,
  styles: [
    `
      .badge {
        display: inline-flex;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 7px;
        border-radius: 5px;
        white-space: nowrap;
      }
      .success {
        background: #ecfdf5;
        color: #047857;
      }
      .warning {
        background: #fffbeb;
        color: #92400e;
      }
      .danger {
        background: #fef2f2;
        color: #b91c1c;
      }
      .info {
        background: #e0f2fe;
        color: #0369a1;
      }
      .rose {
        background: #fce7f3;
        color: #be185d;
      }
      .subdued {
        background: #f1f5f9;
        color: #475569;
      }
    `,
  ],
})
export class StatusBadgeComponent {
  readonly text = input('Unavailable');
  readonly tone = input<BadgeTone>('subdued');
}
