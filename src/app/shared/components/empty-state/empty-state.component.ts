import { Component, input } from '@angular/core';
@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `<div class="empty-state-box">
    <span aria-hidden="true" class="empty-icon">{{ icon() }}</span>
    <h3>{{ heading() }}</h3>
    <p>{{ description() }}</p>
  </div>`,
  styles: [
    `
      .empty-state-box {
        padding: 32px 20px;
        text-align: center;
        border: 1.5px dashed #d9e9e8;
        border-radius: 14px;
        background: #fff;
        color: #64748b;
      }
      .empty-icon {
        display: block;
        font-size: 32px;
        margin-bottom: 12px;
      }
      h3 {
        font-size: 16px;
        color: #163238;
        margin-bottom: 8px;
      }
      p {
        font-size: 14px;
        line-height: 1.5;
      }
    `,
  ],
})
export class EmptyStateComponent {
  readonly heading = input('No records available');
  readonly description = input('There are no records in this view.');
  readonly icon = input('📭');
}
