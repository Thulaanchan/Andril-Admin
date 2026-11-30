import { Component, input } from '@angular/core';
@Component({
  selector: 'app-admin-breadcrumbs',
  standalone: true,
  template: `<nav class="breadcrumb" aria-label="Breadcrumb">
    <span>Admin Portal</span><span aria-hidden="true">/</span
    ><span aria-current="page">{{ current() }}</span>
  </nav>`,
})
export class BreadcrumbsComponent {
  readonly current = input('Operational Dashboard');
}
