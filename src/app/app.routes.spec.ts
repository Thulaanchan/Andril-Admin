import { describe, expect, it } from 'vitest';
import { routes } from './app.routes';

describe('AD14 module-scoped investigation routes', () => {
  it.each(['learning', 'hobbies', 'social'])(
    'guards %s queue and detail routes with exact module scope',
    (scope) => {
      const queue = routes.find((route) => route.path === `moderation/cases/${scope}`);
      const detail = routes.find((route) => route.path === `moderation/cases/${scope}/:id`);
      expect(queue?.canActivate).toHaveLength(2);
      expect(queue?.data).toMatchObject({
        permission: 'moderation.case.read',
        module: scope,
        moduleScope: scope,
      });
      expect(detail?.canActivate).toHaveLength(2);
      expect(detail?.data).toMatchObject({
        screen: 'AD14',
        permission: 'moderation.case.read',
        module: scope,
        moduleScope: scope,
      });
    },
  );
});
