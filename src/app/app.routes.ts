import { Routes } from '@angular/router';
// All paths remain unavailable until approved authentication and features exist.
export const routes: Routes = [{
  path: '**',
  loadComponent: () => import('./features/errors/service-unavailable-page/service-unavailable-page.component')
    .then(m => m.ServiceUnavailablePageComponent),
  title: 'Service unavailable | Andril Admin',
}];
