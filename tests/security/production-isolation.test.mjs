import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
const repository = resolve(import.meta.dirname, '../..');
function check(change) {
  const root = mkdtempSync(join(tmpdir(), 'andril-auth-gate-'));
  try {
    mkdirSync(join(root, 'src/app/core/services/auth'), { recursive: true });
    mkdirSync(join(root, 'dist/andril-admin/browser'), { recursive: true });
    writeFileSync(
      join(root, 'src/app/core/services/auth/auth-provider.ts'),
      readFileSync(join(repository, 'src/app/core/services/auth/auth-provider.ts')),
    );
    writeFileSync(
      join(root, 'dist/andril-admin/browser/main.js'),
      '/* clean unavailable application fixture */',
    );
    change?.(root);
    return spawnSync(process.execPath, [join(repository, 'tools/verify-production.mjs')], {
      cwd: root,
      encoding: 'utf8',
    });
  } finally {
    assert.ok(root.startsWith(join(tmpdir(), 'andril-auth-gate-')));
    rmSync(root, { recursive: true, force: true });
  }
}
test('accepts the unavailable production provider', () => assert.equal(check().status, 0));
test('accepts only the vetted public backend endpoint loader', () =>
  assert.equal(
    check((root) => {
      mkdirSync(join(root, 'src/app/core/api'), { recursive: true });
      writeFileSync(
        join(root, 'src/app/core/api/backend-endpoint.ts'),
        readFileSync(join(repository, 'src/app/core/api/backend-endpoint.ts')),
      );
    }).status,
    0,
  ));
test('rejects an extra unreviewed fetch in the backend endpoint loader', () =>
  assert.notEqual(
    check((root) => {
      mkdirSync(join(root, 'src/app/core/api'), { recursive: true });
      writeFileSync(
        join(root, 'src/app/core/api/backend-endpoint.ts'),
        readFileSync(join(repository, 'src/app/core/api/backend-endpoint.ts'), 'utf8') +
          '\nfetch("https://unexpected.example.test");\n',
      );
    }).status,
    0,
  ));
test('rejects prototype authentication markers in production', () =>
  assert.notEqual(
    check((root) =>
      writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), 'andril_mock_session'),
    ).status,
    0,
  ));
test('rejects isolated presentation data in production', () =>
  assert.notEqual(
    check((root) =>
      writeFileSync(
        join(root, 'dist/andril-admin/browser/main.js'),
        'ISOLATED_AUTH_PRESENTATION_ONLY',
      ),
    ).status,
    0,
  ));
test('rejects external font dependencies', () =>
  assert.notEqual(
    check((root) =>
      writeFileSync(
        join(root, 'dist/andril-admin/browser/main.js'),
        'https://fonts.googleapis.com',
      ),
    ).status,
    0,
  ));
test('rejects browser authorization storage and network clients', () => {
  for (const value of ['sessionStorage', 'localStorage', 'provideHttpClient', 'fetch('])
    assert.notEqual(
      check((root) => writeFileSync(join(root, 'src/unexpected.ts'), value)).status,
      0,
    );
});
test('rejects test-provider imports from application source', () =>
  assert.notEqual(
    check((root) =>
      writeFileSync(join(root, 'src/unexpected.ts'), "import { provider } from './test-provider';"),
    ).status,
    0,
  ));
test('rejects enabling the default authentication provider', () =>
  assert.notEqual(
    check((root) => {
      const file = join(root, 'src/app/core/services/auth/auth-provider.ts');
      writeFileSync(
        file,
        readFileSync(file, 'utf8').replace(
          'readonly available = false',
          'readonly available = true',
        ),
      );
    }).status,
    0,
  ));

test('rejects dashboard visual fixtures in production', () => {
  for (const marker of ['ISOLATED_DASHBOARD_PRESENTATION_ONLY', 'DESIGN-ONLY-AD03'])
    assert.notEqual(
      check((root) => writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), marker))
        .status,
      0,
    );
});
test('rejects dashboard fixture imports from application source', () =>
  assert.notEqual(
    check((root) =>
      writeFileSync(
        join(root, 'src/unexpected.ts'),
        "import { data } from '../tests/fixtures/dashboard.fixture';",
      ),
    ).status,
    0,
  ));

test('rejects Admin review presentation markers and synthetic identities', () => {
  for (const marker of [
    'ISOLATED_ADMIN_REVIEW_PRESENTATION_ONLY',
    'TEST-AD04-001',
    'account@example.invalid',
  ]) {
    assert.notEqual(
      check((root) => writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), marker))
        .status,
      0,
    );
  }
});

test('rejects AI/communication fixtures and distinctive restricted evidence markers', () => {
  for (const marker of [
    'ISOLATED_AI_COMMUNICATION_PRESENTATION_ONLY',
    'I-FIX01-PRIVATE-TOKENS',
    'TEST-AI-001',
    'TEST-INCIDENT-001',
  ])
    assert.notEqual(
      check((root) => writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), marker))
        .status,
      0,
    );
});

test('rejects finance and reward fixtures and private financial markers', () => {
  for (const marker of [
    'ISOLATED_FINANCE_REWARDS_PRESENTATION_ONLY',
    'J-FIX-PRIVATE-PAYMENT',
    'TEST-FIN-AD18-001',
  ])
    assert.notEqual(
      check((root) => writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), marker))
        .status,
      0,
    );
});

test('rejects notification, analytics and support presentation canaries in production', () => {
  for (const marker of [
    'ISOLATED_NOTIFICATIONS_ANALYTICS_SUPPORT_PRESENTATION_ONLY',
    'K-FIX-PRIVATE-NOTIFICATION-PAYLOAD',
    'K-FIX-PRIVATE-UNVERIFIED-AGGREGATE',
    'K-FIX-PRIVATE-TICKET-EVIDENCE',
    'K-FIX-PRIVATE-UNAPPROVED-ARTICLE',
    'K-FIX-PRIVATE-FEEDBACK-TEXT',
    'TEST-K-TICKET-01',
  ])
    assert.notEqual(
      check((root) => writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), marker))
        .status,
      0,
    );
  assert.notEqual(
    check((root) =>
      writeFileSync(
        join(root, 'src/unexpected.ts'),
        "import { data } from '../tests/fixtures/notifications-analytics-support.fixture';",
      ),
    ).status,
    0,
  );
});

test('rejects access-control, settings, audit and profile presentation canaries in production', () => {
  for (const marker of [
    'ISOLATED_ACCESS_CONTROL_SETTINGS_AUDIT_PROFILE_PRESENTATION_ONLY',
    'L-FIX-PRIVATE-ROLE-GRANT',
    'L-FIX-PRIVATE-SETTINGS-VALUE',
    'L-FIX-PRIVATE-AUDIT-EVIDENCE',
    'L-FIX-PRIVATE-PROFILE-SESSION',
    'TEST-L-ROLE-001',
    'TEST-L-SETTING-001',
    'TEST-L-AUDIT-001',
    'TEST-L-PROFILE-001',
    'BK-1078',
    'THR-2026-089',
    'INC-2026-0017',
    'social-webrtc-signaling',
  ])
    assert.notEqual(
      check((root) => writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), marker))
        .status,
      0,
    );
  assert.notEqual(
    check((root) =>
      writeFileSync(
        join(root, 'src/unexpected.ts'),
        "import { data } from '../tests/fixtures/access-control-settings-audit-profile.fixture';",
      ),
    ).status,
    0,
  );
});

test('rejects the R2-B restricted presentation canary in the production bundle', () => {
  assert.notEqual(
    check((root) =>
      writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), 'R2B-TEST-PRIVATE-ROW'),
    ).status,
    0,
  );
});

test('rejects R2-C restricted activity evidence in the production bundle', () => {
  assert.notEqual(
    check((root) =>
      writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), 'R2C-TEST-PRIVATE-EVIDENCE'),
    ).status,
    0,
  );
});

test('rejects R2-D restricted report evidence in the production bundle', () => {
  assert.notEqual(
    check((root) =>
      writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), 'R2D-TEST-PRIVATE-REPORT'),
    ).status,
    0,
  );
});

test('rejects R2-E private access reviews in the production bundle', () => {
  assert.notEqual(
    check((root) =>
      writeFileSync(join(root, 'dist/andril-admin/browser/main.js'), 'R2E-TEST-PRIVATE-PERMISSION'),
    ).status,
    0,
  );
});
