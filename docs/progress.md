# Studio engineering tracker · 14 December 2026

Blueprint V2.1 p.10 defines the architecture. Page 11 defines the six work packages. Acceptance uses p.24, sequencing uses p.25. Count a package only after its full acceptance checks pass in the intended environment. Three started, zero signed off.

| Page 10 component | Existing at a1cb3eb | Current change |
|---|---|---|
| Public website and static build | Bilingual catalogue, series, exhibitions, stories, inquiries, QR | Filter drafts before rendering or resolving links |
| Publication layer | Public catalogue table plus local inputs | Still needs one authoritative approved snapshot and withdrawal handling |
| Asset registry and identity | Catalogue references and reservations | Isolated SQL prototype, no live migration |
| Protected access and media | Public display assets | Staff roles, client grants, private media and audit pending |
| Admin CMS and API | Spreadsheet intake | Pending |
| Client portal and API | Public inquiries | Pending |

## Build evidence

Engineer · 2026-12-14 · Node 22.6, local PGlite 0.5.8. Run npm ci, npm run validate, npm test, npm run build, npm run check-links in a clean checkout. Tests regenerate dist using synthetic inputs. Do not publish test output.

| Revision | PDF | Result |
|---|---|---|
| a1cb3eb production | 12 | Vercel READY, 434 generated pages, 31 QR, 2 remote entries. Reproduced five reserved routes locally. |
| 148a125 local and preview | 12, 21–22, T01/T05 partial | Final build 414 pages and 26 QR. Local checks covered 587 paths, both language pages and short routes for all 26 catalogue IDs. No draft canaries or five reservation IDs in scanned output. Preview read zero remote rows. Verify parity using sanitized fixtures before production. |
| 148a125 isolated database | 11, 13–14, T01–03 partial | One synthetic original, design and batch, 200 unique units. Exact retry, conflicting retry, duplicate alias, wrong source type, deletion and limit tested. No real stock, approvals, or production data. |

## Delivery order

1. **P0-A / E01 · pp. 13–15** — In progress. Reconcile each catalogue reference and each reservation before linking UUIDs. Test multi-source designs, structured fields, conflicting imports and real concurrent PostgreSQL sessions. Confirm the target project and permanent domain. Keep db/registry.sql outside auto-migrations until reviewed. Use controlled writes only.
2. **P0-B / E02 · pp. 16–18, 23** — Separate approved display files, client images and archive originals. Test anonymous access, two clients, staff roles, revocation and backup restoration before real uploads.
3. **P0-B / E03 · pp. 16, 19** — Import preview, missing shots and checksums, review, sign-off and audit trail. Staff must complete one record without Git access.
4. **P0-C / E04 · pp. 21–22** — In progress. Rehearse publish, withdraw, rebuild failure and safe restore. Verify actual routes, assets, cache and deployment receipts.
5. **P0-C/D / E05 · pp. 14, 22** — Issuance prototype only. Connect tokens, test 200 SVGs, confirm five real works, test printed labels on two phone platforms. Keep historical routes stable.
6. **P0-D / E06 · pp. 18, 20** — Invitation-only viewing and scoped quotes. Verify cross-client denial, expiry and revocation. Extend to collections and orders in P1. Defer long-term asset operations to P2.

## Before the shoot · pp. 2–5 and 16

Match temporary cards to physical objects with the studio. Keep the card stable across filenames and the intake sheet. Confirm series codes before permanent issuance. Capture front, calibration, sides, back, angle, details, signature, marks, condition, scale and installation when feasible. Record exceptions, photographer, date, rights, measurements and uncertain facts. Keep originals and completed intake outside the public repository and public directories. No final QR printing before domain and object approval.

Each build update records date, operator, revision, environment, PDF pages and test IDs, evidence, remaining checks and release decision.
