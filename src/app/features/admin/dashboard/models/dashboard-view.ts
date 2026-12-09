import type { HealthSummary } from '../../../../core/api/adapters/admin-read-result';
import { ModuleScope } from '../../../../core/models/module-scope/module-scope';
export interface DashboardStat {
  readonly value: string | null;
  readonly note?: string | null;
}
export interface ModuleSummary {
  readonly module: ModuleScope;
  readonly status: string | null;
  readonly values: readonly (string | null)[];
}
export interface UsageSeries {
  readonly module: ModuleScope;
  readonly path: string;
  readonly total: string | null;
}
export interface ReviewSummary {
  readonly reference: string;
  readonly module: ModuleScope;
  readonly tag: string;
  readonly description: string;
  readonly age: string;
  readonly action: string;
  readonly tone: 'danger' | 'warning' | 'info';
}
export interface AuditSummary {
  readonly actor: string;
  readonly description: string;
  readonly age: string;
}
// Internal presentation models only. No backend DTO or permission vocabulary is assumed.
export interface DashboardPayload {
  readonly stats: readonly DashboardStat[];
  readonly modules: readonly ModuleSummary[];
  readonly series: readonly UsageSeries[];
  readonly reviews: readonly ReviewSummary[];
  readonly audit: readonly AuditSummary[];
}
export type DashboardView = {
  readonly status:
    | 'initial'
    | 'loading'
    | 'empty'
    | 'unavailable'
    | 'denied'
    | 'ready'
    | 'expired'
    | 'invalid-response';
  readonly readiness?: HealthSummary;
  readonly data?: DashboardPayload;
};
export const MODULE_PRESENTATION = [
  {
    module: 'learning',
    name: 'Learning',
    icon: '🎓',
    metrics: ['Active Classrooms:', 'Open Content Reports:', 'Independent XP Earned:'],
    action: 'Open Classroom Moderation →',
  },
  {
    module: 'hobbies',
    name: 'Hobbies & Map',
    icon: '📷',
    metrics: ['Active Interest Clubs:', 'Map Photo Queue:', 'Flight Points Ledger:'],
    action: 'Review Andril Map Queue →',
  },
  {
    module: 'social',
    name: 'Social (18+)',
    icon: '❤️',
    metrics: ['Active Profiles:', 'Harassment Reports:', 'AI Safety Flags:'],
    action: 'Open Social Safety Queue →',
  },
] as const;
