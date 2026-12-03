import { Routes } from '@angular/router';

// Register design URLs as exact aliases without changing published destinations.
export const canonicalRouteAliases: Routes = [
  { path: 'auth/verify-2fa', pathMatch: 'full', redirectTo: 'auth/verification' },
  { path: 'modules/learning', pathMatch: 'full', redirectTo: 'groups/classrooms' },
  { path: 'modules/hobbies', pathMatch: 'full', redirectTo: 'groups/clubs' },
  { path: 'maps/approvals', pathMatch: 'full', redirectTo: 'map-contributions' },
  { path: 'modules/social', pathMatch: 'full', redirectTo: 'groups/zones' },
  { path: 'moderation/queue', pathMatch: 'full', redirectTo: 'moderation' },
  { path: 'moderation/reports', pathMatch: 'full', redirectTo: 'reports' },
  { path: 'moderation/investigation/:id', pathMatch: 'full', redirectTo: 'reports/:id' },
  { path: 'safety/ai-cockpit', pathMatch: 'full', redirectTo: 'ai-safety' },
  { path: 'safety/cases/:id', pathMatch: 'full', redirectTo: 'ai-safety/:id' },
  { path: 'moderation/live-chat', pathMatch: 'full', redirectTo: 'moderation/chat-live' },
  { path: 'finance/payments', pathMatch: 'full', redirectTo: 'finance/transactions' },
  { path: 'gamification/xp-rules', pathMatch: 'full', redirectTo: 'rewards/xp-rules' },
  { path: 'settings/roles', pathMatch: 'full', redirectTo: 'settings/roles-permissions' },
  { path: 'admin/profile', pathMatch: 'full', redirectTo: 'security/profile' },
  { path: 'settings/health', pathMatch: 'full', redirectTo: 'admin/system/health-monitoring' },
  { path: 'settings/backup', pathMatch: 'full', redirectTo: 'settings/backups' },
  { path: 'security/threats', pathMatch: 'full', redirectTo: 'security/threat-monitoring' },
  { path: 'support/kb', pathMatch: 'full', redirectTo: 'support/knowledge-base' },
];
