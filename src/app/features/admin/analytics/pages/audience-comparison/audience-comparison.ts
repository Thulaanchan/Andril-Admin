import { CanonicalReview } from '../../../../../shared/components/canonical-review/canonical-review.model';

const area = { navigation: 'analytics', section: 'Analytics' } as const;

export const audienceComparison: CanonicalReview = {
  ...area,
  id: 'AD61',
  title: 'Audience Cohort Version Comparison Matrix',
  metrics: [
    'Total persona subscriptions',
    'Engagement rate',
    'Active base accounts',
    'New accounts',
  ],
  filters: ['Snapshot A', 'Snapshot B', 'Product module', 'Date range'],
  panels: [
    { title: 'Audience distribution by segment', kind: 'chart', span: 7, minHeight: 245 },
    {
      title: 'Release growth drivers',
      kind: 'fields',
      labels: ['Segment reach', 'Engagement delta', 'Scope'],
      span: 5,
      minHeight: 245,
    },
    {
      title: 'Version comparison — key segment metrics',
      columns: [
        'Audience segment',
        'Module scope',
        'Snapshot A',
        'Snapshot B',
        'Absolute change',
        'Growth delta',
        'Engagement',
        'Actions',
      ],
      span: 12,
      minHeight: 345,
    },
  ],
  overlays: [
    {
      source: 'AD61_Segment_DrilldownDrawer',
      presentation: 'metrics',
      detailTitle: 'Snapshot comparison',
      note: 'Compare authorized aggregates without exposing individual membership.',
      width: 640,
      trigger: 'Review segment comparison',
      title: 'Segment Comparison Drilldown',
      layout: 'drawer',
      labels: ['Snapshot A', 'Snapshot B', 'Predicate differences', 'Reach delta'],
    },
    {
      source: 'AD61_Export_ReportModal',
      presentation: 'export',
      detailTitle: 'Comparison export format',
      note: 'Only verified aggregate comparison data may be exported.',
      width: 520,
      trigger: 'Review comparison export',
      title: 'Export Comparison Report',
      layout: 'dialog',
      labels: ['Comparison scope', 'Format'],
      action: 'Export report',
    },
  ],
  links: [
    {
      label: 'Audience segments',
      path: '/notifications/audience',
    },
  ],
};
