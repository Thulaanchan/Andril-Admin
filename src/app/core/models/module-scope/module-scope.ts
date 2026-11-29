// Canonical values verified against backend AdminModuleScope. Admin is not a module.
export const PRODUCT_MODULES = ['learning', 'hobbies', 'social'] as const;
export type ModuleScope = (typeof PRODUCT_MODULES)[number];
export function isModuleScope(value: unknown): value is ModuleScope {
  return typeof value === 'string' && PRODUCT_MODULES.some((module) => module === value);
}
