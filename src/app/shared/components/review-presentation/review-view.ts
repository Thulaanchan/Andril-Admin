import { ModuleScope, isModuleScope } from '../../../core/models/module-scope/module-scope';
// Internal presentation model. This is not an API DTO or an authorization contract.
export interface DisplayField {
  readonly value: string;
  readonly module?: ModuleScope;
  readonly restricted?: boolean;
  readonly disclosure?: 'reporter' | 'resource' | 'evidence' | 'derived';
}
export interface ReviewRow {
  readonly id: string;
  readonly variant: number;
  readonly channelKind?: 'chat' | 'live-stream' | 'call';
  readonly categories?: readonly string[];
  readonly module?: ModuleScope;
  readonly filters?: Readonly<Record<string, readonly string[]>>;
  readonly fields: Readonly<Record<string, DisplayField>>;
}
export interface ReviewData {
  readonly screen: string;
  readonly resourceId?: string | null;
  readonly resourceModule?: ModuleScope;
  readonly fields: Readonly<Record<string, DisplayField>>;
  readonly rows: readonly ReviewRow[];
  readonly authorizedModules: readonly ModuleScope[];
}
export interface ReviewView {
  readonly status:
    | 'ready'
    | 'loading'
    | 'empty'
    | 'unavailable'
    | 'denied'
    | 'error'
    | 'not-found'
    | 'invalid-input'
    | 'invalid-response';
  readonly data?: ReviewData;
}
const REVIEW_CATEGORIES: readonly string[] = [
  'Learning',
  'Hobbies',
  'Social',
  'Discussions',
  'Shared Notes',
  'Quiz Solutions',
  'Flashcards',
  'Connection Portfolios',
  'Club Forums',
  'Hobby Chats',
  'Scam & Wire Solicit',
  'Harassment & Abuse',
  '18+ Eligibility',
  'First Explorer Candidates',
  'Pending Review',
  'Map POIs',
  'Chat Misconduct Queue',
  'Live Stream Safety Flags',
  'Call Disputes',
];
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
// Drop restricted material before it can enter component signals, summaries or the DOM.
export interface ReviewDisclosure {
  readonly reporter: boolean;
  readonly resource: boolean;
  readonly evidence: boolean;
}
export const DENY_REVIEW_DISCLOSURE: ReviewDisclosure = Object.freeze({
  reporter: false,
  resource: false,
  evidence: false,
});
export function minimizeReview(
  view: ReviewView,
  modules: readonly ModuleScope[],
  authority: ReviewDisclosure = DENY_REVIEW_DISCLOSURE,
): ReviewView {
  if (view.status !== 'ready' || !view.data)
    return freeze({ status: view.status === 'ready' ? 'unavailable' : view.status });
  const allowed = modules.filter(
    (m) => isModuleScope(m) && view.data!.authorizedModules.includes(m),
  );
  if (view.data.resourceModule && !allowed.includes(view.data.resourceModule))
    return freeze({ status: 'denied' });
  const disclosed = (field: DisplayField) =>
    !field.disclosure ||
    (field.disclosure === 'reporter'
      ? authority.reporter
      : field.disclosure === 'resource'
        ? authority.resource
        : authority.resource && authority.evidence);
  const fields = (items: Readonly<Record<string, DisplayField>>) =>
    Object.fromEntries(
      Object.entries(items)
        .filter(
          ([, v]) => !v.restricted && disclosed(v) && (!v.module || allowed.includes(v.module)),
        )
        .map(([k, v]) => [
          k,
          {
            value: v.value,
            ...(v.module ? { module: v.module } : {}),
            ...(v.disclosure ? { disclosure: v.disclosure } : {}),
          },
        ]),
    );
  return freeze({
    status: 'ready',
    data: {
      screen: view.data.screen,
      resourceModule: view.data.resourceModule,
      resourceId: view.data.resourceId,
      authorizedModules: [...allowed],
      fields: fields(view.data.fields),
      rows: view.data.rows
        .filter((r) => !r.module || allowed.includes(r.module))
        .map((r) => ({
          id: r.id,
          variant: r.variant,
          ...(['chat', 'live-stream', 'call'].includes(r.channelKind ?? '')
            ? { channelKind: r.channelKind }
            : {}),
          categories: (r.categories ?? []).filter((category) =>
            REVIEW_CATEGORIES.includes(category),
          ),
          filters: Object.fromEntries(
            Object.entries(r.filters ?? {})
              .filter(([key]) => /^\d+$/.test(key))
              .map(([key, values]) => [key, values.filter((value) => /^\d+$/.test(value))]),
          ),
          ...(r.module ? { module: r.module } : {}),
          fields: fields(r.fields),
        })),
    },
  });
}
