import { DashboardView } from '../../src/app/features/admin/dashboard/models/dashboard-view';
// ISOLATED_DASHBOARD_PRESENTATION_ONLY. Canonical design values, never real telemetry.
export const DASHBOARD_FIXTURE: DashboardView = {
  status: 'ready',
  data: {
    stats: [
      { value: '248,320', note: '↑ +6.8% MoM' },
      { value: '3 of 3 Active', note: '100% Online' },
      { value: '184', note: '36 High Priority' },
      { value: '$56,189', note: 'SYNTHETIC FINANCE' },
    ],
    modules: [
      { module: 'learning', status: 'ONLINE', values: ['1,420', '10 Pending', '4.3M XP'] },
      {
        module: 'hobbies',
        status: 'ONLINE',
        values: ['126', '38 Pending (+5/+10/+15 FP)', '548k FP'],
      },
      { module: 'social', status: 'ONLINE', values: ['12,684', '18 Urgent', '6 Escalate'] },
    ],
    series: [
      {
        module: 'learning',
        path: 'M 0,130 Q 150,110 300,95 T 600,60 T 850,45 T 1000,30',
        total: '124,560 MAU',
      },
      {
        module: 'hobbies',
        path: 'M 0,140 Q 180,130 350,115 T 650,85 T 850,75 T 1000,65',
        total: '86,430 MAU',
      },
      {
        module: 'social',
        path: 'M 0,150 Q 200,145 400,135 T 700,110 T 850,105 T 1000,98',
        total: '37,330 MAU',
      },
    ],
    reviews: [
      {
        reference: 'DESIGN-ONLY-AD03-A',
        module: 'social',
        tag: 'SCAM & HARASSMENT (AI-03)',
        description: 'Synthetic safety review summary. No private evidence is included.',
        age: 'Flagged 12m ago',
        action: 'Examine Evidence',
        tone: 'danger',
      },
      {
        reference: 'DESIGN-ONLY-AD03-B',
        module: 'hobbies',
        tag: 'MAP CONTRIBUTION',
        description: 'Synthetic Map review summary. No location or reward decision is asserted.',
        age: 'Submitted 24m ago',
        action: 'Approve / Reject',
        tone: 'warning',
      },
      {
        reference: 'DESIGN-ONLY-AD03-C',
        module: 'learning',
        tag: 'CONTENT REVIEW',
        description: 'Synthetic classroom content report. No learner identity is included.',
        age: 'Reported 45m ago',
        action: 'Review Notes',
        tone: 'info',
      },
    ],
    audit: [
      {
        actor: 'Test reviewer A',
        description: 'synthetic Map review entry; no reward was issued.',
        age: '2m ago',
      },
      { actor: 'Test reviewer B', description: 'synthetic Social review entry.', age: '8m ago' },
      { actor: 'Test reviewer C', description: 'synthetic Learning review entry.', age: '22m ago' },
      {
        actor: 'Test system',
        description: 'synthetic advisory flag; no sanction was executed.',
        age: '35m ago',
      },
    ],
  },
};
