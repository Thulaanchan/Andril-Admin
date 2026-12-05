# M6-FE-BE-001 Admin authentication and session integration

**Verdict · CONDITIONAL.** The frontend session and navigation safeguards passed. Live Admin authentication and authenticated HTTP acceptance remain pending an approved browser identity flow and a provisioned acceptance environment.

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
