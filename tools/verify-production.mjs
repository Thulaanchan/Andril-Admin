import { readdir, readFile } from 'node:fs/promises';
async function files(dir) {
  return (
    await Promise.all(
      (await readdir(dir, { withFileTypes: true })).map((e) =>
        e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
      ),
    )
  ).flat();
}
const forbidden =
  /R2E-TEST-PRIVATE-|R2D-TEST-PRIVATE-|R2C-TEST-PRIVATE-|R2B-TEST-PRIVATE-|ISOLATED_ACCESS_CONTROL_SETTINGS_AUDIT_PROFILE_PRESENTATION_ONLY|L-FIX-PRIVATE-(?:ROLE|SETTINGS|AUDIT|PROFILE)-|TEST-L-(?:ROLE|SETTING|AUDIT|PROFILE)-|BK-1078|THR-2026-089|INC-2026-0017|social-webrtc-signaling|ISOLATED_NOTIFICATIONS_ANALYTICS_SUPPORT_PRESENTATION_ONLY|K-FIX-PRIVATE-|TEST-K-(?:NOTICE|ANALYTICS|TICKET|ARTICLE|FEEDBACK)|andril_mock_session|mock_session_token_|ephemeral_jwt_challenge_|MOCK SIMULATION|MOCK-MAP-|MOCK-REF-ADJ-|ISOLATED_AUTH_PRESENTATION_ONLY|ISOLATED_DASHBOARD_PRESENTATION_ONLY|ISOLATED_ADMIN_REVIEW_PRESENTATION_ONLY|TEST-AD\d|TEST-USER-|TEST-CASE-|account@example\.invalid|ISOLATED_FINANCE_REWARDS_PRESENTATION_ONLY|J-FIX-PRIVATE-|TEST-FIN-|ISOLATED_AI_COMMUNICATION_PRESENTATION_ONLY|I-FIX01-PRIVATE-|TEST-AI-|TEST-INCIDENT-|DESIGN-ONLY-AD03|test\.module\.read|isolated-test-subject|review@example\.invalid|Password123!/i;
for (const file of await files('dist/andril-admin/browser')) {
  if (!/\.(js|html|css)$/.test(file)) continue;
  const text = await readFile(file, 'utf8');
  if (forbidden.test(text) || /https?:\/\/(?:fonts\.googleapis|fonts\.gstatic)/i.test(text))
    throw new Error(`Forbidden demo or external font content: ${file}`);
}
const source = await files('src');
for (const file of source.filter((f) => /\.(ts|html)$/.test(f) && !f.endsWith('.spec.ts'))) {
  const text = await readFile(file, 'utf8');
  const approvedBackendEndpoint = file === 'src/app/core/api/backend-endpoint.ts';
  const approvedSupabaseProvider = file === 'src/app/core/services/auth/supabase-admin-provider.ts';
  const approvedAdminAuthApi = file === 'src/app/core/api/adapters/admin-auth-api.ts';
  const endpointFetches = approvedBackendEndpoint
    ? [...text.matchAll(/fetch\([\s\S]*?\);/g)].map(([call]) => call)
    : [];
  if (
    /sessionStorage|localStorage|provideHttpClient|HttpClient|WebSocket|XMLHttpRequest/.test(text) ||
    (/fetch\(/.test(text) && !approvedBackendEndpoint && !approvedAdminAuthApi && !approvedSupabaseProvider) ||
    (approvedSupabaseProvider &&
      ([...text.matchAll(/fetch\(/g)].length !== 1 ||
        !text.includes("persistSession: false") ||
        !text.includes("autoRefreshToken: false") ||
        !text.includes("detectSessionInUrl: false") ||
        !text.includes("url.origin !== config.projectUrl") ||
        !text.includes("redirect: 'error'") ||
        !text.includes("credentials: 'omit'"))) ||
    (approvedAdminAuthApi &&
      (!text.includes("const origin = this.endpoint.apiBaseUrl;") ||
        !text.includes("fetch(origin + path, {") ||
        [...text.matchAll(/fetch\(/g)].length !== 1 ||
        !text.includes("credentials: 'omit'") ||
        !text.includes("redirect: 'error'") ||
        !text.includes("cache: 'no-store'") ||
        !text.includes("AbortSignal.timeout("))) ||
    (approvedBackendEndpoint &&
      (endpointFetches.length !== 2 ||
        endpointFetches.some((call) =>
          !call.includes("credentials: 'omit'") || !call.includes("redirect: 'error'"))))
  )
    throw new Error(`Unexpected identity storage or network client: ${file}`);
  if (
    forbidden.test(text) ||
    /(?:from\s*|import\s*\()["'][^"']*(?:\.spec|test-provider|fixtures|vitest|testing|preview)[^"']*["']/.test(
      text,
    )
  )
    throw new Error(`Test-only content in runtime source: ${file}`);
}
const provider = await readFile('src/app/core/services/auth/auth-provider.ts', 'utf8');
if (
  !provider.includes('factory: () => new UnavailableAuthProvider()') ||
  !provider.includes('readonly available = false') ||
  !provider.includes('factory: () => Object.freeze([])')
)
  throw new Error('Production defaults must remain unavailable and default-deny.');
console.log(
  'Authentication source graph and production marker checks passed. This is not backend security certification.',
);
