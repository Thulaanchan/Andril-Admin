import {
  projectDeniedReview,
  ReviewProjectionPolicy,
} from '../../../../core/api/adapters/admin-review-projection';
import { ReviewView } from '../../../../shared/components/review-presentation/review-view';
import { ModuleScope } from '../../../../core/models/module-scope/module-scope';
const policies: Readonly<Record<string, ReviewProjectionPolicy>> = {
  AD17: {
    screen: 'AD17',
    fields: [
      'f0',
      'f1',
      'f2',
      'f3',
      'f4',
      'f5',
      'f6',
      'f7',
      'f8',
      'f9',
      'f10',
      'f11',
      'f12',
      'f13',
      'f14',
      'f15',
      'f16',
      'f17',
      'f18',
      'f19',
      'f20',
      'f21',
      'f22',
      'f23',
      'f24',
      'f25',
      'f26',
      'f27',
      'f28',
      'f29',
      'f30',
      'f31',
      'f32',
      'f33',
    ],
    rowFields: {
      '0': ['f34', 'f35', 'f36'],
      '1': ['f37', 'f38', 'f39'],
      '2': ['f40', 'f41', 'f42'],
      '3': ['f43', 'f44', 'f45'],
      '4': ['f46', 'f47', 'f48'],
    },
  },
};
export function projectReview(view: ReviewView, modules: readonly ModuleScope[]): ReviewView {
  const policy = policies[view?.data?.screen ?? ''];
  return policy
    ? projectDeniedReview(view, modules, policy)
    : Object.freeze({
        status: view?.status === 'ready' ? 'not-found' : (view?.status ?? 'unavailable'),
      });
}
