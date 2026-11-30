import { Component, input } from '@angular/core';
@Component({
  selector: 'app-loading-skeleton',
  standalone: true,
  template: `<span
    class="skeleton"
    aria-hidden="true"
    [style.height]="height()"
    [style.width]="width()"
  ></span>`,
  styles: [
    `
      :host {
        display: block;
      }
      .skeleton {
        display: block;
        border-radius: 8px;
        background: linear-gradient(90deg, #e2eceb, #f8fafc, #e2eceb);
        background-size: 200% 100%;
        animation: shimmer 1.5s infinite;
      }
      @keyframes shimmer {
        to {
          background-position: 200% 0;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .skeleton {
          animation: none;
        }
      }
    `,
  ],
})
export class LoadingSkeletonComponent {
  readonly height = input('20px');
  readonly width = input('100%');
}
