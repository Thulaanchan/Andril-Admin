import { CanonicalReview } from '../../../../../shared/components/canonical-review/canonical-review.model';

export const audienceInsights: CanonicalReview = {
  id: 'AD62',
  title: 'Audience Behavioral Demographics & Module Distribution',
  navigation: 'analytics',
  section: 'Analytics',
  metrics: [
    'Persona subscriptions',
    'Total segments configured',
    'Used in campaigns',
    'Cumulative dispatches',
    'Total engagements',
  ],
  filters: ['Date range', 'Product module', 'Audience scope'],
  policyNote: 'Only approved module-level aggregate data is eligible for display.',
  panels: [
    {
      title: 'Audience Composition by Module & User Level',
      kind: 'composition',
      labels: ['Learning', 'Hobbies', 'Social'],
      span: 8,
      minHeight: 205,
    },
    {
      title: 'Macro Audience Insights',
      kind: 'fields',
      labels: ['Module distribution', 'Audience composition', 'Cohort coverage'],
      span: 4,
      minHeight: 205,
    },
    {
      title: 'Segment Performance Overview',
      columns: [
        'Cohort name',
        'Target module',
        'Campaign invocations',
        'Average engagement rate',
        '30-day growth',
        'Cohort size',
        'Actions',
      ],
      span: 12,
      minHeight: 275,
    },
  ],
  overlays: [
    {
      source: 'AD62_Segment_DetailDrawer',
      trigger: 'Inspect segment telemetry',
      title: 'Segment Telemetry Detail',
      layout: 'drawer',
      width: 540,
      presentation: 'metrics',
      detailTitle: 'Segment Telemetry Detail',
      labels: ['Cohort scope', 'Channel preferences', 'Execution totals'],
      note: 'Module-isolated aggregate telemetry requires a verified source.',
    },
    {
      source: 'AD62_Export_InsightsModal',
      trigger: 'Export aggregates',
      title: 'Export Audience Insights',
      layout: 'dialog',
      width: 620,
      presentation: 'export',
      detailTitle: 'Export Audience Insights',
      labels: ['Date range', 'Module scope', 'Export format'],
      note: 'Raw identifiers and private targeting data are excluded.',
      action: 'Request aggregate export',
    },
  ],
  links: [
    {
      label: 'Engagement',
      path: '/analytics/engagement',
    },
    {
      label: 'Audience comparison',
      path: '/analytics/audience-comparison',
    },
  ],
};

export const engagement: CanonicalReview = {
  id: 'AD63',
  title: 'Multi-Module Engagement Funnel & Interaction Telemetry',
  navigation: 'analytics',
  section: 'Analytics',
  metrics: [
    'Total engagements',
    'Click-through rate',
    'Average session duration',
    'Repeat return rate',
  ],
  policyNote: 'Module totals and cross-module transitions require independently verified scope.',
  panels: [
    {
      title: 'Four-stage Engagement Funnel',
      kind: 'funnel',
      labels: ['Dispatch attempts', 'Delivered', 'Opened', 'Clicked'],
      span: 7,
      minHeight: 205,
    },
    {
      title: 'Module Engagement Contribution',
      kind: 'distribution',
      labels: ['Learning', 'Hobbies', 'Social'],
      span: 5,
      minHeight: 205,
    },
    {
      title: 'Telemetry Interaction Event Stream',
      columns: [
        'Event ID',
        'Timestamp (UTC)',
        'Campaign context',
        'Module context',
        'Interaction type',
        'Latency to open',
        'Resulting action',
      ],
      span: 12,
      minHeight: 275,
    },
  ],
  overlays: [
    {
      source: 'AD63_Funnel_DetailDrawer',
      trigger: 'Inspect funnel diagnostics',
      title: 'Funnel Diagnostics',
      layout: 'drawer',
      width: 540,
      presentation: 'metrics',
      detailTitle: 'Funnel Diagnostics',
      labels: ['Delivery', 'Drop-off', 'Latency', 'Client share'],
      note: 'Stage diagnostics require approved aggregate telemetry.',
    },
    {
      source: 'AD63_Export_EngagementModal',
      trigger: 'Export telemetry',
      title: 'Export Engagement Telemetry',
      layout: 'dialog',
      width: 620,
      presentation: 'export',
      detailTitle: 'Export Engagement Telemetry',
      labels: ['Period', 'Module scope', 'Export format'],
      note: 'The export requires independent authorization.',
      action: 'Request telemetry export',
    },
  ],
  links: [
    {
      label: 'Audience insights',
      path: '/analytics/audience-insights',
    },
    {
      label: 'Cohort retention',
      path: '/analytics/retention',
    },
  ],
};

export const retention: CanonicalReview = {
  id: 'AD64',
  title: 'Longitudinal Cohort Retention & Churn Analysis',
  navigation: 'analytics',
  section: 'Analytics',
  metrics: [
    'Mature day-1 retention',
    'Mature day-7 retention',
    'Mature day-30 retention',
    'Average active days per month',
  ],
  policyNote:
    'Observed and unmatured intervals are different states. Cohort maturity is unavailable.',
  panels: [
    {
      title: 'Weekly Cohort Retention Matrix',
      kind: 'cohort',
      labels: ['Day 0', 'Day 1', 'Day 3', 'Day 7', 'Day 14', 'Day 21', 'Day 30'],
      span: 12,
      minHeight: 205,
    },
    {
      title: 'Historical Benchmark Decay Trajectory by Module',
      kind: 'trend',
      labels: ['Learning', 'Hobbies', 'Social'],
      span: 12,
      minHeight: 205,
    },
  ],
  overlays: [
    {
      source: 'AD64_Cohort_DrilldownDrawer',
      trigger: 'Inspect mature cohort',
      title: 'Cohort Retention Detail',
      layout: 'drawer',
      width: 540,
      presentation: 'metrics',
      detailTitle: 'Cohort Retention Detail',
      labels: ['Maturity status', 'Observed intervals', 'Module breakdown'],
      note: 'Unobserved or unmatured intervals do not represent zero retention.',
    },
    {
      source: 'AD64_Export_RetentionModal',
      trigger: 'Export retention matrix',
      title: 'Export Retention Matrix',
      layout: 'dialog',
      width: 620,
      presentation: 'export',
      detailTitle: 'Export Retention Matrix',
      labels: ['Cohort period', 'Maturity scope', 'Export format'],
      note: 'Cohort export is pending verified authority.',
      action: 'Request retention export',
    },
  ],
  links: [
    {
      label: 'Engagement',
      path: '/analytics/engagement',
    },
  ],
};
