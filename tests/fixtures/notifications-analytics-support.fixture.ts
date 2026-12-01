import { ReviewView } from '../../src/app/shared/components/review-presentation/review-view';

// ISOLATED_NOTIFICATIONS_ANALYTICS_SUPPORT_PRESENTATION_ONLY. Distinctive canaries never ship.
export const AD23_PRIVATE_VIEW: ReviewView = {
  status: 'ready',
  data: {
    screen: 'AD23',
    resourceId: 'TEST-K-NOTICE-01',
    fields: {
      payload: { value: 'K-FIX-PRIVATE-NOTIFICATION-PAYLOAD', disclosure: 'evidence' },
      recipient: { value: 'K-FIX-PRIVATE-RECIPIENT-IDENTITY', disclosure: 'reporter' },
    },
    rows: [
      {
        id: 'TEST-K-NOTICE-ROW',
        variant: 0,
        module: 'social',
        fields: { handle: { value: 'K-FIX-PRIVATE-SOCIAL-HANDLE', module: 'social' } },
      },
    ],
    authorizedModules: ['learning', 'hobbies', 'social'],
  },
};

export const AD24_PRIVATE_VIEW: ReviewView = {
  status: 'ready',
  data: {
    screen: 'AD24',
    fields: {
      metric: { value: 'K-FIX-PRIVATE-UNVERIFIED-AGGREGATE' },
      zero: { value: '0' },
      trend: { value: 'K-FIX-PRIVATE-FABRICATED-TREND' },
    },
    rows: [
      {
        id: 'TEST-K-ANALYTICS-ROW',
        variant: 0,
        module: 'learning',
        fields: { subject: { value: 'K-FIX-PRIVATE-ACCOUNT-BEHAVIOR', disclosure: 'derived' } },
      },
    ],
    authorizedModules: ['learning', 'hobbies', 'social'],
  },
};

export const AD40_PRIVATE_VIEW: ReviewView = {
  status: 'ready',
  data: {
    screen: 'AD40',
    resourceId: 'TEST-K-TICKET-01',
    resourceModule: 'hobbies',
    fields: {
      inquiry: { value: 'K-FIX-PRIVATE-TICKET-EVIDENCE', disclosure: 'evidence' },
      user: { value: 'K-FIX-PRIVATE-ACCOUNT-IDENTITY', disclosure: 'reporter' },
    },
    rows: [
      {
        id: 'TEST-K-TICKET-ROW',
        variant: 0,
        module: 'hobbies',
        fields: { message: { value: 'K-FIX-PRIVATE-TICKET-MESSAGE', disclosure: 'evidence' } },
      },
    ],
    authorizedModules: ['learning', 'hobbies', 'social'],
  },
};

export const AD42_PRIVATE_VIEW: ReviewView = {
  ...AD40_PRIVATE_VIEW,
  data: {
    ...AD40_PRIVATE_VIEW.data!,
    screen: 'AD42',
    resourceId: 'TEST-K-ARTICLE-01',
    fields: { article: { value: 'K-FIX-PRIVATE-UNAPPROVED-ARTICLE' } },
  },
};

export const AD43_PRIVATE_VIEW: ReviewView = {
  ...AD40_PRIVATE_VIEW,
  data: {
    ...AD40_PRIVATE_VIEW.data!,
    screen: 'AD43',
    resourceId: 'TEST-K-FEEDBACK-01',
    fields: { feedback: { value: 'K-FIX-PRIVATE-FEEDBACK-TEXT', disclosure: 'reporter' } },
  },
};
