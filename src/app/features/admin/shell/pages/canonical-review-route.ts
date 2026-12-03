import { Route } from '@angular/router';
import { authenticatedGuard, businessUnavailableGuard } from '../../../../core/guards/auth.guards';
import { CanonicalReview } from '../../../../shared/components/canonical-review/canonical-review.model';

export function canonicalReviewRoute(
  path: string,
  review: CanonicalReview,
  segmentTabs?: Readonly<Record<'usage' | 'history', CanonicalReview>>,
): Route {
  const lastSegment = path.split('/').at(-1);
  const resourceParameter = lastSegment?.startsWith(':') ? lastSegment.slice(1) : undefined;
  return {
    path,
    title: review.title,
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
    loadComponent: () =>
      import('./canonical-review-route.component').then(
        (module) => module.CanonicalReviewRouteComponent,
      ),
    data: {
      screen: review.id,
      review,
      resource: resourceParameter !== undefined,
      resourceParameter,
      segmentTabs,
    },
  };
}
