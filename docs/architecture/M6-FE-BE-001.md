# M6-FE-BE-001 Admin authentication and session integration

**Verdict · CONDITIONAL.** R2 implements the configuration-gated browser provider and passes local frontend verification. Live authenticated acceptance and authoritative server revocation across Admin endpoints remain pending.

## Verified backend authority

Develop was checked against the remote and matched bd72b70aee39dc87c6f1034d60b80f820bb0f6ca. The accepted frontend baseline was e0af20d7758db94efe62187d7a8f8947fa8d35fe under AND-M6-FE-FINAL-ACCEPTANCE-20261205.

| Contract | Observed behavior |
| --- | --- |
| M2 Supabase authentication | Feature 07 documents password sign-in through the Supabase Flutter SDK for the M2 mobile flow. Backend middleware validates the configured issuer, asymmetric signature, audience, and verified subject. Current confirmed-user evidence comes from the pinned Supabase user endpoint. |
| GET /api/v1/account/sessions/current | The opt-in account-session runtime checks the same verified subject and session against the provider projection and owned active revision. The published response contains sessionId, valid, validUntilUtc, checkpoint and revision. |
| GET /api/v1/admin/access-control/me/permissions | The opt-in Admin runtime checks one approved permission and optional moduleScope for the confirmed bearer caller. It returns the normalized scope and allowed result. The permission reader checks current MFA and uses the restricted Postgres grant reader. |
| Current Admin MFA | The backend uses session-bound verified factor evidence, aal2, freshness and current provider session standing. A positive permission decision requires that evidence. The permission endpoint supplies no MFA challenge or browser token-acquisition operation. |
| POST /api/v1/account/sessions/revoke | The opt-in owner endpoint requires the verified bearer, expectedRevision and a UUID Idempotency-Key. The server verifies ownership and coordinates the authority writer. Frontend logout in this batch clears local state. |
| Runtime activation | Program.cs registers and maps the Admin and Admin AI safety runtimes. The Admin and account-session runtimes depend on explicit configuration and restricted database authorities. Public GET /health is a liveness check. |

Approved global-only keys are admin.grant.read, admin.audit.read, system.health.read, users.standing.read, users.standing.restrict, finance.reconciliation.read and finance.reconciliation.resolve. Admin grant issue and revoke allow either global or module scope. Learning catalogue publication requires learning and map moderation requires hobbies. Moderation case read, assign and decide, safety report read, AI review and enforcement require a valid learning, hobbies or social scope according to ApprovedAdminPermissions.cs. The frontend does not register any of these keys as local authority.

- [Published OpenAPI](https://github.com/Thulaanchan/Andril-Backend/blob/bd72b70aee39dc87c6f1034d60b80f820bb0f6ca/contracts/openapi/andril-api.v1.yaml)
- [Host registration](https://github.com/Thulaanchan/Andril-Backend/blob/bd72b70aee39dc87c6f1034d60b80f820bb0f6ca/src/Andril.API/Program.cs)
- [Admin runtime and endpoint handlers](https://github.com/Thulaanchan/Andril-Backend/blob/bd72b70aee39dc87c6f1034d60b80f820bb0f6ca/src/Andril.API/Extensions/AdminRuntimeExtensions.cs)
- [Approved permission catalog](https://github.com/Thulaanchan/Andril-Backend/blob/bd72b70aee39dc87c6f1034d60b80f820bb0f6ca/src/Andril.API/Authorization/Admin/ApprovedAdminPermissions.cs)
- [Postgres permission reader](https://github.com/Thulaanchan/Andril-Backend/blob/bd72b70aee39dc87c6f1034d60b80f820bb0f6ca/src/Andril.API/Authorization/Admin/PostgresAdminPermissionReader.cs)
- [Admin grant and MFA contracts](https://github.com/Thulaanchan/Andril-Backend/blob/bd72b70aee39dc87c6f1034d60b80f820bb0f6ca/src/Andril.API/Authorization/Admin/AdminGrantAuthorityContracts.cs)
- [Server current MFA evidence](https://github.com/Thulaanchan/Andril-Backend/blob/bd72b70aee39dc87c6f1034d60b80f820bb0f6ca/src/Andril.API/Authorization/Admin/SupabaseCurrentMfaEvidenceReader.cs)
- [Owner current-session and revocation runtime](https://github.com/Thulaanchan/Andril-Backend/blob/bd72b70aee39dc87c6f1034d60b80f820bb0f6ca/src/Andril.API/Extensions/AccountSessionRuntimeExtensions.cs)
- [M2 Feature 07](https://github.com/Thulaanchan/Andril-Backend/blob/bd72b70aee39dc87c6f1034d60b80f820bb0f6ca/docs/M2_FEATURE07.md)

## Frontend implementation

The existing provider seam now requires a verified subject and provider session ID, an unexpired deadline, and at least one recognized scope-correct Admin grant before retaining local Admin state. The permission definition supports account-wide, module-required, fixed-module and global-or-module scope. Unknown and wildcard grants contribute no Admin authority.

A guarded navigation with an active local session asks the existing provider to revalidate current standing. Concurrent checks share one read. A changed subject or session, missing grants, provider denial or failure clears authority. The new result may shorten the local deadline and update grants. Logout and expiry reject in-flight results. Existing review boundaries observe changes in session state and retain their own permission checks.

The unavailable provider and empty default catalog remain in effect. The existing HTTPS endpoint configuration still probes only public liveness. Browser credential submission, MFA challenge, bearer acquisition and server revocation remain pending. No new browser storage or network client was registered.

## Acceptance evidence

- Development and production builds passed. Angular passed 601 tests and production isolation passed 20. The production verifier and diff check passed.
- Focused regressions exercised an authenticated identity with no Admin grants, fixed and cross-module scope, current-provider revocation and failure, substituted sessions, shared verification requests, logout during verification, and revocation of individual grants. Existing tests cover invalid credentials, missing or expired verification, expiry, and denied routing. These are local test results.
- The actual Angular production build ran on loopback. AD01 displayed unavailable sign-in and disabled credential entry. Both AD02 URLs and a direct protected user route redirected to AD01. Protected content did not render. No application exceptions or non-loopback requests were observed.
- Authenticated HTTP acceptance was not run. No authorized isolated Admin host, identity configuration or test accounts were supplied. Live valid-staff acceptance, ordinary-user denial, missing or expired MFA, revoked sessions and server logout remain pending.

## Handoff to M2 and M6

Provide the approved Admin browser use of the existing Supabase identity broker. Confirm the pinned project and public client configuration, credential and MFA challenge lifecycle, factor selection and verified token handoff. Confirm the approved criteria for entering the Admin shell and the per-route permission assignments. The published permission endpoint evaluates one key and scope per call.

Provide an isolated HTTPS acceptance origin with the exact Admin CORS allowlist, confirmed-user validation, verified current MFA, the current provider session projection, the owned session revision reader and, for logout acceptance, the owner-session writer. Confirm the intended Admin runtime flags and restricted database grants. Supply isolated ordinary-user and staff test accounts with reviewed test grants through the approved secure channel. Endpoint registrations and public liveness do not establish this readiness.

The next operational screen batch is pending that handoff and actual authenticated HTTP acceptance.

## Publication

Frontend source commit b6ba4719517b4071f9203bb130ed25d11126a0f8 was verified on remote Admin. [Exact-SHA Foundation checks passed](https://github.com/Thulaanchan/Andril-Admin/actions/runs/47491512935).


## R1 · Approved transport implementation

Authority is AND-M2-M6-ADMIN-AUTH-INTEGRATION-APPROVAL-20261205. Backend Develop was inspected at 88343cc65c34f40f5208cbac405025426d5c291e. The changes since the earlier backend checkpoint did not alter the three Admin authentication transport contracts. Member-2 was last inspected at cfe9997c7f142457c1c4d0fc1dc4861da633802b.

The frontend adds AdminAuthApi in src/app/core/api/adapters/admin-auth-api.ts. Its currentSession method checks the same provider session ID, validity, expiry and owned revision through GET /api/v1/account/sessions/current. Its permission method checks one exact permission and optional module scope through GET /api/v1/admin/access-control/me/permissions. Its revoke method sends the verified standing revision and a caller-supplied UUID idempotency key to POST /api/v1/account/sessions/revoke and requires a matching receipt. These calls use the configured HTTPS BackendEndpoint, reject redirects, omit cookies, and keep bearer material out of URLs and storage.

No Admin browser provider is registered in this increment. The authorization permits an implementation, but the verified nonsecret Supabase project and publishable client configuration, isolated HTTPS origin, and approved shell-entry and per-route grant mapping were not present locally. M2 owns identity configuration and the enrolled factor policy. M2 and M6 own the shell and route grant mapping and isolated staff and ordinary-user provisioning. The intended provider should obtain enrollment and challenge evidence from Supabase and require positive server permission evidence before setting Admin state. [Supabase browser MFA reference](https://supabase.com/docs/guides/auth/auth-mfa)

The isolated host still needs exact-origin CORS, confirmed identity, a current-session projection, an active owned revision reader and owner-session writer, and the restricted Admin grant reader. M2 owns provision of the consolidated migrations and restricted roles. M5 retains backend merge authority. No backend migration or role change was made. Revocation of previously issued access tokens must be proven against the isolated server. In particular, the current-session endpoint checks the owned active revision, while the Admin permission reader independently checks the provider projection and fresh MFA.

No authenticated HTTP or MFA acceptance was recorded. Isolated frontend contract tests cover matching and substituted session IDs, expiry, scope mismatch, denied requests, transport failure and the revisioned revoke request and receipt. They exercise the client seam with controlled responses. Existing local logout still clears the frontend state. Server revocation has a transport method and remains unwired to the inactive provider.
R1 verification passed both frontend builds, all 609 Angular tests, all 20 production-isolation tests, the production verifier and the diff check. The actual Angular build displayed unavailable sign-in on AD01 and redirected direct AD02 and protected user navigation to AD01. Exact-SHA Foundation checks are recorded on the Admin commit that adds this section.


## R2 · Configuration-driven browser provider

Authority is AND-M2-M6-ADMIN-AUTH-INTEGRATION-APPROVAL-20261205. The frontend started at ad024c7c0d3abe9a8edad17f075854fe6d237e06. Backend Develop was verified at 6ac0926299d6bc42a22932cd0d1eaf992c703546. The R1 account-session, Admin permission and owner-revocation contracts remain the frontend transport. [Current backend permission catalog](https://github.com/Thulaanchan/Andril-Backend/blob/6ac0926299d6bc42a22932cd0d1eaf992c703546/src/Andril.API/Authorization/Admin/ApprovedAdminPermissions.cs)

The registered AUTH_PROVIDER uses the auth client from the official @supabase/supabase-js 2.120.0 package and pins browser auth requests to the configured provider's HTTPS Auth origin. Provider sessions live in memory. Persistence, automatic refresh and URL session detection are disabled. AD01 uses Supabase password sign-in. AD02 offers verified TOTP factor selection and, where the explicit policy permits, TOTP enrollment and verification. Challenges have a provider deadline and are tied to the selected factor. [Supabase JavaScript initialization](https://supabase.com/docs/reference/javascript/initializing) · [Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa)

AdminAuthApi checks current standing and the owned session revision through the existing account-session endpoint. Before retaining Admin access, the provider binds the MFA result and verified user to the same subject and provider session, requires a positive exact-scope Admin decision for the mapped landing route, and rechecks the session revision. Other mapped routes require their own approved grant. Unmapped routes, mismatched identities, expired or revoked sessions, and stale responses deny access.

Logout clears local auth state before requesting remote revocation. The provider requests an owned-session revoke with the current revision and a UUID idempotency key, then requires the account-session endpoint to deny the retained bearer before reporting remote confirmation. Unconfirmed remote logout is reported without exposing credentials or provider errors.

### Configuration and owners

The existing public backend-config.json supports an optional adminAuth object. Its projectUrl is the approved HTTPS Supabase project origin and publishableKey is its sb_publishable_ client key. enrollment is pre-enrolled or allow-totp-enrollment. landingPath is a configured static route beginning with a slash. routePermissions maps exact Angular route patterns without their leading slash to an approved permission and, where required, a module. Missing or invalid auth settings disable browser sign-in. No operational route assignments or project settings were committed.

- M2 supplies the verified project origin, publishable key, approved TOTP enrollment policy and isolated staff and ordinary-user accounts.
- M2 and M6 supply the approved landing and per-route permission mappings with exact module scope.
- The isolated host needs exact-origin CORS, confirmed Supabase users, current MFA and provider projection, the restricted Admin grant reader, an active owned-session revision reader and the owner-session writer. Provide approved accounts through the secure channel.

### Verification and remaining acceptance

Both frontend builds, 619 Angular tests, 20 production-isolation tests, the production verifier and diff check passed. Full and production-only npm audits reported zero known vulnerabilities. Controlled SDK and transport tests cover identity, MFA, permission scope, expiry, failure and logout. The actual production Angular build on loopback displayed unavailable sign-in on AD01 and redirected direct AD02 and protected user navigation to AD01. No page exceptions or non-loopback requests were observed.

Live authenticated HTTP and browser acceptance remain pending the isolated configuration and accounts above. Backend source review found that the Admin MFA session validator consults the provider projection, while owner revocation updates the local owned session. The isolated backend correction candidate adds the restricted owned-session active check to the Admin validator. Four focused backend security tests passed, including a new regression requiring an active owned session even when the provider reports the session active. M2 and M5 own backend review and the isolated proof that a revoked bearer loses Admin access. The frontend logout check proves only what the current-session endpoint reports. No backend change was merged or deployed.

Exact-SHA Foundation CI is tracked on the Admin commit carrying R2. Operational activation remains conditional on the isolated acceptance and backend revocation proof.

## R3 · Isolated acceptance configuration

Use this nonsecret template for the isolated environment's public backend-config.json. Replace every placeholder with a value approved for the same environment. Supply module only for an approved scoped permission and use the exact approved module. Repeat the route entry only for approved Angular route patterns. The landing path must have its own mapped admission grant. The placeholders are intentionally invalid and leave sign-in disabled.

```json
{
  "apiBaseUrl": "<approved-isolated-https-backend-origin>",
  "adminAuth": {
    "projectUrl": "<verified-https-supabase-project-origin>",
    "publishableKey": "<verified-sb_publishable-client-key>",
    "enrollment": "<pre-enrolled-or-allow-totp-enrollment>",
    "landingPath": "<approved-absolute-angular-landing-path>",
    "routePermissions": {
      "<approved-angular-route-pattern-without-leading-slash>": {
        "permission": "<approved-permission-key>"
      }
    }
  }
}
```

- M2 provides the isolated HTTPS origin, exact Angular CORS allowlist, verified Supabase project and publishable key, TOTP policy, and a host with the consolidated migrations, confirmed-user and MFA evidence, provider projection, restricted Admin grant and owned-session readers, and owner-session writer.
- M2 and M6 provide the landing and per-route permission matrix and authorize dedicated staff and ordinary-user test accounts with scoped and expirable test grants through the approved secure channel. Credentials and TOTP setup material belong in the secure channel.
- Live acceptance requires a fresh browser sign-in and MFA run, session and route checks, and server logout verification against permission evaluation and an authorized read endpoint. Record only sanitized outcomes and the exact deployed backend SHA.

### R3 · Backend publication and current verdict

The correction was reconciled against Develop at c5ea6660d030f1ccf97afbb7e58807cd2d7f230a and published as [backend PR 886](https://github.com/Thulaanchan/Andril-Backend/pull/886) at a23524110e7633d6a3a3a41743802a75f60517b6. It connects the Admin validator to the canonical restricted owned-session revision reader in addition to the provider authority. M5 merge acceptance and independent review were requested. The PR remains open pending those approvals and CI closure.

Twelve focused security tests passed, including the existing four-test Admin MFA suite. Twenty-one integration and PostgreSQL tests passed on a disposable loopback instance with zero skips. The new production-composition regression required active owned evidence and denied missing, expired, revoked, foreign, elevated-reader and unavailable evidence.

[Exact-head backend CI](https://github.com/Thulaanchan/Andril-Backend/actions/runs/47508724440) built successfully and failed the same five test cases as [Develop baseline CI](https://github.com/Thulaanchan/Andril-Backend/actions/runs/47505988473). [Member-02 QA](https://github.com/Thulaanchan/Andril-Backend/actions/runs/47508724369) failed its report because the protected jobs skipped under the branch allowlist. M5 and the workflow owners must resolve the baseline failures and provide the approved CI path.

**Integration acceptance remains conditional.** The isolated HTTPS origin, approved project and route values, and test accounts were unavailable. Live browser MFA, authenticated permission and navigation checks, and denial of previously issued bearer access to the permission endpoint and an authorized Admin read were not run. The local PostgreSQL result verifies the session authority boundary. The browser provider and transport are unchanged in R3.

### Targeted Admin reads

The existing authenticated HTTP transport reads the bounded health summary and Admin grant/revocation ledger. The reads require current provider and owned-session standing, exact global authorization, and the same owned revision at response release. The screens discard data when their authenticated session changes. The health read displays the endpoint status, reported modules and the server check time. The grant audit read displays operation, permission, scope and recorded time. Actor and subject IDs, request keys, intent hashes and resulting revisions are omitted from presentation.

After owner confirmation, deployment configuration may add adminAuth.readReviews with health and/or grantAudit. Each enabled read requires its exact global route mapping in routePermissions. Health uses admin/system/health-monitoring with system.health.read. Grant audit uses security/audit-logs with admin.audit.read. Omit readReviews to keep both views gated. The displayed audit history is confined to Admin grant and revoke events.
