import {
  EconomyReviewPolicy,
  projectEconomyReview,
} from '../../../../core/api/adapters/economy-review-projection';
import { ReviewView } from '../../../../shared/components/review-presentation/review-view';
import { ModuleScope } from '../../../../core/models/module-scope/module-scope';
const policies: Readonly<Record<string, EconomyReviewPolicy>> = {
  AD19: {
    screen: 'AD19',
    fields: [],
    moduleScoped: true,
    rowFields: {
      '0': ['f37', 'f38', 'f39'],
      '1': ['f40', 'f41', 'f42'],
      '2': ['f43', 'f44', 'f45'],
      '3': ['f46', 'f47', 'f48'],
      '4': ['f49', 'f50', 'f51'],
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
