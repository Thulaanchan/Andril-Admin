import {
  EconomyReviewPolicy,
  projectEconomyReview,
} from '../../../../core/api/adapters/economy-review-projection';
import { ReviewView } from '../../../../shared/components/review-presentation/review-view';
import { ModuleScope } from '../../../../core/models/module-scope/module-scope';
const policies: Readonly<Record<string, EconomyReviewPolicy>> = {
  AD18: {
    screen: 'AD18',
    fields: [],
    rowFields: {
      '0': ['f35', 'f36'],
      '1': ['f37', 'f38'],
      '2': ['f39', 'f40'],
      '3': ['f41', 'f42'],
      '4': ['f43', 'f44'],
    },
  },
  AD29: {
    screen: 'AD29',
    fields: [],
    rowFields: {
      '0': ['f32', 'f33'],
      '1': ['f34', 'f35'],
      '2': ['f36', 'f37'],
      '3': ['f38', 'f39'],
      '4': ['f40', 'f41'],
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
