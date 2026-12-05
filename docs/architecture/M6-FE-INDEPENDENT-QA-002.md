# M6-FE-INDEPENDENT-QA-002

QA-002 started from Admin commit bbaddbadf7660103ff9eaf640c83d9edadc30d08. The QA-001 standalone presentation harness reproduced AD05 and AD07 with authorized empty fields at four desktop viewport sizes.

## AD04, AD05, AD06 and AD07 regressions

AD05 passed the full fallback string to a 72px avatar. AD07 passed the same fallback to three 52px module avatars and four 36px KPI icons. The placeholder is now a decorative dash. Each box retains its dimensions and contains long authorized icon strings. The surrounding text keeps its readable unavailable state. A review of other fixed-width display fields confirmed the same overlap in the 44px AD06 restrictions avatar. AD06 uses the same fallback and containment. Comparing the recovered AD04 original revealed the same KPI icon overflow in the account directory. AD04 applies the bounded presentation to KPI icons and row avatars.

AD07 used constant bar widths even when the authorized value was absent. The chart retains its tracks and text. Explicit, bounded percentages drive the bar widths, explicit zero renders at zero width, and unavailable values have no fill. Each row still requires its module grant and reads through the minimized presentation boundary.

Fresh isolated Edge captures cover 1920×1080, 1440×900, 1366×768 and 1280×720. The external harness supplies empty authorized fields and recorded visible keyboard focus, zero document overflow, zero broken assets and zero page errors across the targeted captures.

## Navigation timeout

The QA-001 timeout occurred in the AD37 test named “uses the current exact incident and denies malformed and query-supplied resource IDs.” Its setup creates the router harness and awaits consecutive route changes. The test uses a resolved in-memory provider and normal TestBed teardown. Two full runs on the QA-001 baseline passed. The timeout recurred after fast-forwarding to 7929295e77ac17e154ec8231e016c5c1dccf0481. The spec now resolves the real review boundary eagerly and uses an empty outlet template. It keeps the registered guards, paths, route data and boundary assertions. Production lazy loading and the five-second timeout are unchanged. Three isolated reruns and two full runs with 594 tests passed after the test correction.

## Verification and design limitations

The live Admin branch added a runtime backend endpoint configuration after the original QA baseline. The verification was repeated after fast-forwarding. The production verifier, 20 isolation tests and three targeted login redirects passed on the integrated tip.

Both builds, six new visual regression cases, two 592-test Angular runs, the production verifier, 18 production isolation tests, both zero-vulnerability npm audits and the diff check passed locally.

Authorized Drive downloads recovered 7 of 29 missing PNGs. The evidence inventory lists 57 available originals and 22 missing PNGs. The downloaded filenames match the register and have recorded SHA-256 hashes. No authoritative checksum manifest was available. AD47, AD77 and AD79 retain documented structural differences. R2-B architecture records the deliberate fail-closed presentation choices. Their layout differences remain conditional pending design acceptance.
