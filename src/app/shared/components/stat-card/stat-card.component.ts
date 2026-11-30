import { Component, input } from '@angular/core';
import { LoadingSkeletonComponent } from '../loading-skeleton/loading-skeleton.component';
@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [LoadingSkeletonComponent],
  template: `<article [class]="'kpi-card kpi-' + tone()" [attr.aria-label]="label()">
    <div class="kpi-top">
      <h2 class="kpi-title">{{ label() }}</h2>
      <span class="kpi-icon-box" aria-hidden="true">{{ icon() }}</span>
    </div>
    <div class="kpi-bottom">
      @if (loading()) {
        <app-loading-skeleton height="32px" width="150px" />
      } @else {
        <span class="kpi-val" [class.missing]="value() === null">{{
          value() ?? 'Unavailable'
        }}</span>
      }
      @if (note()) {
        <span
          [class]="
            'kpi-badge ' +
            (tone() === 'queue' ? 'kpi-alert' : tone() === 'finance' ? 'kpi-mock-tag' : 'kpi-up')
          "
          >{{ note() }}</span
        >
      }
    </div>
  </article>`,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input<string | null>(null);
  readonly note = input<string | null>(null);
  readonly icon = input('');
  readonly tone = input<'users' | 'modules' | 'queue' | 'finance'>('users');
  readonly loading = input(false);
}
