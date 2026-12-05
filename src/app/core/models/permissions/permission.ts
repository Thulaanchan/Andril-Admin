import { ModuleScope } from '../module-scope/module-scope';
export interface PermissionGrant {
  readonly permission: string;
  readonly module?: ModuleScope;
}
export interface PermissionDefinition {
  readonly permission: string;
  readonly moduleScoped: boolean;
  readonly accountWideAllowed?: boolean;
  readonly fixedModule?: ModuleScope;
}
