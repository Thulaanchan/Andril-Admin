import { describe, expect, it } from 'vitest';
import { routes } from './app.routes';
import {
  authenticatedGuard,
  moderationCaseQueueGuard,
  permissionGuard,
} from './core/guards/auth.guards';

describe('AD14 module-scoped investigation routes', () => {
  it.each(['learning', 'hobbies', 'social'])(
    'guards %s queue and detail routes with exact module scope',
    (scope) => {
      const queue = routes.find((route) => route.path === `moderation/cases/${scope}`);
      const detail = routes.find((route) => route.path === `moderation/cases/${scope}/:id`);
      const guards =
        scope === 'social'
          ? [authenticatedGuard, moderationCaseQueueGuard, permissionGuard]
          : [authenticatedGuard, permissionGuard];
      expect(queue?.canActivate).toEqual(guards);
      expect(queue?.data).toMatchObject({
        permission: 'moderation.case.read',
        module: scope,
        moduleScope: scope,
      });
      expect(detail?.canActivate).toEqual(guards);
      expect(detail?.data).toMatchObject({
        screen: 'AD14',
        permission: 'moderation.case.read',
        module: scope,
        moduleScope: scope,
      });
    },
  );
});
