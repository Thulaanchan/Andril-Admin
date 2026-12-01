import { ModuleScope } from '../../../core/models/module-scope/module-scope';
// Internal presentation model. This is not an API DTO or an authorization contract.
export interface DisplayField {
  readonly value: string;
  readonly module?: ModuleScope;
  readonly restricted?: boolean;
}
export interface ReviewRow {
  readonly id: string;
  readonly variant: number;
  readonly categories?: readonly string[];
  readonly module?: ModuleScope;
  readonly filters?: Readonly<Record<string, readonly string[]>>;
  readonly fields: Readonly<Record<string, DisplayField>>;
}
export interface ReviewData {
  readonly screen: string;
  readonly resourceId?: string | null;
  readonly fields: Readonly<Record<string, DisplayField>>;
  readonly rows: readonly ReviewRow[];
  readonly authorizedModules: readonly ModuleScope[];
}
export interface ReviewView {
  readonly status: 'ready' | 'loading' | 'empty' | 'unavailable' | 'denied' | 'error' | 'not-found';
  readonly data?: ReviewData;
}
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
// Drop restricted material before it can enter component signals, summaries or the DOM.
export function minimizeReview(view: ReviewView, modules: readonly ModuleScope[]): ReviewView {
  if (view.status !== 'ready' || !view.data)
    return freeze({ status: view.status === 'ready' ? 'unavailable' : view.status });
  const allowed = modules.filter((m) => view.data!.authorizedModules.includes(m));
  const fields = (items: Readonly<Record<string, DisplayField>>) =>
    Object.fromEntries(
      Object.entries(items)
        .filter(([, v]) => !v.restricted && (!v.module || allowed.includes(v.module)))
        .map(([k, v]) => [k, { value: v.value, ...(v.module ? { module: v.module } : {}) }]),
    );
  return freeze({
    status: 'ready',
    data: {
      screen: view.data.screen,
      resourceId: view.data.resourceId,
      authorizedModules: [...allowed],
      fields: fields(view.data.fields),
      rows: view.data.rows
        .filter((r) => !r.module || allowed.includes(r.module))
        .map((r) => ({
          id: r.id,
          variant: r.variant,
          categories: r.categories ? [...r.categories] : [],
          filters: r.filters ? structuredClone(r.filters) : {},
          ...(r.module ? { module: r.module } : {}),
          fields: fields(r.fields),
        })),
    },
  });
}
