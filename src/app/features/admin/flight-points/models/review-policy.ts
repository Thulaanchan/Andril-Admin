import {
  EconomyReviewPolicy,
  projectEconomyReview,
} from '../../../../core/api/adapters/economy-review-projection';
import { ReviewView } from '../../../../shared/components/review-presentation/review-view';
import { ModuleScope } from '../../../../core/models/module-scope/module-scope';
const policies: Readonly<Record<string, EconomyReviewPolicy>> = {
  AD20: {
    screen: 'AD20',
    fields: ['f15', 'f18', 'f22', 'f25'],
    requiredModule: 'hobbies',
    rowFields: {
      '0': ['f44', 'f45'],
      '1': ['f49', 'f50'],
      '2': ['f54', 'f55'],
      '3': ['f59', 'f60'],
      '4': ['f64', 'f65'],
    },
  },
};
export function projectReview(
  raw: ReviewView,
  modules: readonly ModuleScope[],
  expectedScreen = raw?.data?.screen ?? '',
): ReviewView {
  const policy = policies[expectedScreen];
  return policy
    ? projectEconomyReview(raw, modules, policy)
    : Object.freeze({ status: 'not-found' });
}
