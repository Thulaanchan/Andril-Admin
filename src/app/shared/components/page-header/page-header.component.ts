import { Component, input } from '@angular/core';
@Component({
  selector: 'app-page-header',
  standalone: true,
  template: `<div class="page-header">
    <div>
      <ng-content select="[breadcrumbs]" />
      <div class="title-row">
        <h1 class="page-title" id="dashboard-title">{{ heading() }}</h1>
        <span class="screen-badge">{{ screen() }}</span>
      </div>
      <p class="page-subtitle">{{ subtitle() }}</p>
    </div>
    <ng-content select="[actions]" />
  </div>`,
})
export class PageHeaderComponent {
  readonly heading = input.required<string>();
  readonly subtitle = input('');
  readonly screen = input('');
}
