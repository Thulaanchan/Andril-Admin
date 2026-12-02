import { CanonicalReview } from '../../../../../shared/components/canonical-review/canonical-review.model';

export const activity: CanonicalReview = {
  id: 'AD65',
  actions: ['Open selected user timeline'],
  title: 'User Activity & Behavioral Telemetry Analytics',
  navigation: 'analytics',
  section: 'Analytics',
  metrics: [
    'Active users (30 days)',
    'Total monthly activities',
    'Average activities per active user',
    'Average session duration',
  ],
  policyNote:
    'Identifiable user activity and private module personas require a verified resource grant.',
  panels: [
    {
      title: 'Active User Directory',
      columns: [
        'Persona / account ID',
        'Module display name',
        'Scoped module persona',
        'Monthly activities',
        'Last active time',
        'Action',
      ],
      span: 8,
      minHeight: 275,
    },
    {
      title: 'Selected User Activity',
      kind: 'fields',
      labels: ['Module scope', 'Activity summary', 'Session overview', 'Recent activity'],
      span: 4,
      minHeight: 205,
    },
  ],
  overlays: [
    {
      source: 'AD65_User_DetailDrawer',
      trigger: 'Inspect selected user',
      title: 'Selected User Activity',
      layout: 'drawer',
      width: 540,
      presentation: 'metrics',
      detailTitle: 'Selected User Activity',
      labels: ['Module scope', 'Activity metrics', 'Tenure', 'Module engagement'],
      note: 'Individual activity requires authority for the exact user and module.',
    },
    {
      source: 'AD65_Export_ActivityModal',
      trigger: 'Export directory aggregates',
      title: 'Export Activity Aggregates',
      layout: 'dialog',
      width: 620,
      presentation: 'export',
      detailTitle: 'Export Activity Aggregates',
      labels: ['Module scope', 'Date range', 'Export format'],
      note: 'Recipient identifiers and individual activity are excluded.',
      action: 'Request aggregate export',
    },
  ],
  links: [
    {
      label: 'Analytics reports',
      path: '/analytics/reports',
    },
  ],
};

export const activityTimeline: CanonicalReview = {
  id: 'AD66',
  title: 'Individual User Action Event Timeline',
  navigation: 'analytics',
  section: 'Analytics',
  summary: ['Identity context', 'Module scope', 'Timeline access'],
  panels: [
    {
      title: 'Chronological Event Timeline',
      kind: 'timeline',
      labels: ['Session boundary', 'Module activity', 'Event lifecycle'],
      span: 8,
      minHeight: 330,
    },
    {
      title: 'Selected Event Details',
      kind: 'fields',
      labels: [
        'Event category',
        'Module scope',
        'Timestamp',
        'Session context',
        'Investigation status',
      ],
      span: 4,
      minHeight: 205,
    },
  ],
  overlays: [
    {
      source: 'AD66_Event_DetailDrawer',
      trigger: 'Inspect event details',
      title: 'Event Details',
      layout: 'drawer',
      width: 540,
      presentation: 'diagnostic',
      detailTitle: 'Event Details',
      labels: ['Event category', 'Module scope', 'Event parameters', 'Client context'],
      note: 'Raw event payloads and telemetry identifiers are restricted.',
    },
    {
      source: 'AD66_Filter_CategoryModal',
      trigger: 'Filter event categories',
      title: 'Filter Event Categories',
      layout: 'dialog',
      width: 560,
      presentation: 'form',
      detailTitle: 'Filter Event Categories',
      labels: ['Event category', 'Module scope', 'Time range'],
      note: 'Category filtering requires authorized events.',
      action: 'Apply filters',
    },
  ],
  links: [
    {
      label: 'User activity',
      path: '/analytics/user-activity',
    },
  ],
};

export const eventInvestigation: CanonicalReview = {
  id: 'AD67',
  actions: ['Escalate event'],
  title: 'Specific User Action Event Deep-Dive Investigation',
  navigation: 'analytics',
  section: 'Analytics',
  summary: ['Event reference', 'Module scope', 'Case status'],
  panels: [
    {
      title: 'Event Parameters & Milestone',
      kind: 'fields',
      labels: ['Event category', 'Module scope', 'Event time', 'Evidence availability'],
      span: 4,
      minHeight: 205,
    },
    {
      title: 'Event Lifecycle Audit Trail',
      kind: 'timeline',
      labels: ['Event received', 'Processing', 'Review status'],
      span: 4,
      minHeight: 330,
    },
    {
      title: 'Client Context & Verdict',
      kind: 'fields',
      labels: ['Client context', 'Signal availability', 'Review status', 'Human review'],
      span: 4,
      minHeight: 205,
    },
  ],
  overlays: [
    {
      source: 'AD67_Investigation_NoteDrawer',
      trigger: 'Add investigation note',
      title: 'Investigation Note',
      layout: 'drawer',
      width: 540,
      presentation: 'form',
      detailTitle: 'Investigation Note',
      labels: ['Event reference', 'Investigation note', 'Reviewer scope'],
      note: 'Note creation requires verified event authority and an approved audit contract.',
      action: 'Save note',
    },
    {
      source: 'AD67_Event_ReviewModal',
      trigger: 'Mark as reviewed',
      title: 'Event Review Decision',
      layout: 'dialog',
      width: 560,
      presentation: 'policy',
      detailTitle: 'Event Review Decision',
      labels: ['Review status', 'Decision', 'Review rationale'],
      note: 'An AI signal may inform a review. An authorized human must make any major sanction decision.',
      action: 'Submit review',
    },
  ],
  links: [
    {
      label: 'User activity timeline',
      path: '/analytics/user-timeline',
    },
  ],
};
