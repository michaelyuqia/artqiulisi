# Studio engineering tracker · 14 December 2026

Blueprint V2.1 p.10 defines the architecture. Page 11 defines the six work packages. Acceptance uses p.24, sequencing uses p.25. Count a package only after its full acceptance checks pass in the intended environment. All six have prototype coverage. Zero have production sign-off.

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

## Architecture rehearsal · 14 December 2026

The studio will supply confirmed series and object information later. No catalogue import, inventory registration or real media in this phase.

| Package | PDF / tests | Evidence and scope |
|---|---|---|
| E01 | 13–15 / T01–03, T11 | e1e77ad adds schema and dry-run validation. References and reservations remain unbound. Multiple sources and invalid dates tested. |
| E02 | 16–18, 23 / T06–08 | 628bb8e checks assignment, file type, checksum, EXIF removal and private access in temporary storage. No production credentials or buckets. |
| E03 | 19 / T04, T07 | Local interface on this branch. Upload, bilingual revisions, submission, return, artist confirmation, reviewer release. Confirmation is simulated. |
| E04 | 21–22 / T04–05 | 6083937 exercises a local build, approved display copy, bilingual pages, short route, SVG and withdrawal. No live deployment job yet. |
| E05 | 14, 22 / T03, T09 | 6d47e5f passed PostgreSQL 17 on GitHub Actions with five sessions, one retry, 200 unique units, cap enforcement. Physical label and batch QR tests pending. |
| E06 | 20 / T06 | 628bb8e tests one-time invitation, membership, quote, private photo and revocation for two simulated clients. |

Run npm ci and npm run studio on Node 22. Open http://127.0.0.1:4181/ locally. Never expose this simulator over a network. Anyone on the machine can switch roles. All test data is temporary. Use generated test images under 12 MB. No real client or studio data. The public Vercel build excludes the simulator.

Rehearse with a TEST-XX code and invented series labels. An archivist can assign the test photographer, select a lead image, enter bilingual text and save a revision. Submit, switch to artist to confirm, then reviewer to preview. Client relations can generate a temporary code for A or B. Copy it before switching roles. Revocation takes effect on the next request. Restart to clear the rehearsal.

Local Node tests passed (5), static build produced 414 pages and 26 QR, 587 internal paths checked. Production preview variables were scoped to a different branch. The signed-in dashboard showed the intended catalogue, but the API connection lacked project access. Retest with isolated Supabase Auth, storage and database policies before rollout. T10 and T12 recovery and security sign-off remain open.

## Remaining delivery order

1. **P0-A / E01 · pp. 13–15** — In progress. Reconcile each catalogue reference and each reservation before linking UUIDs. Complete structured fields, conflicting imports and reconcile approved mappings. Confirm the target project and permanent domain. Keep db/registry.sql outside auto-migrations until reviewed. Use controlled writes only.
2. **P0-B / E02 · pp. 16–18, 23** — Separate approved display files, client images and archive originals. Test anonymous access, two clients, staff roles, revocation and backup restoration before real uploads.
3. **P0-B / E03 · pp. 16, 19** — Import preview, missing shots and checksums, review, sign-off and audit trail. Staff must complete one record without Git access.
4. **P0-C / E04 · pp. 21–22** — In progress. Rehearse publish, withdraw, rebuild failure and safe restore. Verify actual routes, assets, cache and deployment receipts.
5. **P0-C/D / E05 · pp. 14, 22** — Issuance and single-work QR prototype. Connect tokens, test 200 SVGs, confirm five real works, test printed labels on two phone platforms. Keep historical routes stable.
6. **P0-D / E06 · pp. 18, 20** — Invitation-only viewing and scoped quotes. Verify cross-client denial, expiry and revocation. Extend to collections and orders in P1. Defer long-term asset operations to P2.

## Before the shoot · pp. 2–5 and 16

Match temporary cards to physical objects with the studio. Keep the card stable across filenames and the intake sheet. Confirm series codes before permanent issuance. Capture front, calibration, sides, back, angle, details, signature, marks, condition, scale and installation when feasible. Record exceptions, photographer, date, rights, measurements and uncertain facts. Keep originals and completed intake outside the public repository and public directories. No final QR printing before domain and object approval.

Each build update records date, operator, revision, environment, PDF pages and test IDs, evidence, remaining checks and release decision.

## Production integration · 16 December 2026 · PR #5

This update supersedes the local-only status above. Page 24 acceptance remains open for all six packages.

- E01 (pp. 13–15) — Applied the registry and workflow schema in Supabase. Verified RLS on 28 tables and no new works. Keep existing catalogue entries separate until studio reconciliation.
- E02 (pp. 16–18, 23) — Created archive-private and client-private. The staff adapter checks confirmed identity, live session and active role. Admin and archivist can store and retrieve private intake by checksum. Client access remains closed. Test an authenticated file round trip after account activation.
- E03 (p. 19) — /studio/ uses invitation and email links on the canonical production domain. Staff, works and release lists are read-only. Assignment, editing and sign-off remain in the local rehearsal.
- E04 (pp. 21–22) — GitHub checks the deployed main revision, staff configuration, bilingual routes and QR. Publication from signed CMS revisions and rollback rehearsal remain open.
- E05/E06 (pp. 14, 18, 20, 22) — No production issuance or collector invitations in this release.

Use scripts/assemble-studio.mjs only for an empty registry. Never rerun the bootstrap against the installed schema. Revoke a staff role by disabling the corresponding registry.staff row. No service key is needed by the browser or build.

### Live verification · 16 December · dd13ab8

Six tests passed. Vercel served the staff login, production callback and catalogue. Supabase confirmed one active invited administrator, two private buckets and zero registry assets. Account activation and authenticated upload verification remain pending. GitHub caught missing CSP on the trailing-slash login route. This follow-up explicitly matches /studio/ and keeps the deployment check mandatory.

## 16 December · P0-B · private photography review · pp. 16–19

Use one temporary card per physical object. Upload a batch with one card, view and credit. Check individual images, correct the card or angle and record feedback. Admin decides photo acceptance or return. An archivist can prepare pending files. Decisions retain history and reject stale saves. Original uploads are limited to 50 MB per file. Keep larger masters separately until resumable ingest is available. A card is not a catalogue ID. Neither upload nor photo acceptance creates, publishes or offers a work.

Upgrade an existing access.sql installation once with db/photo-review.sql before deploying the new staff app. Fresh installations include it through assemble-studio. Local fixtures cover 2,000 works and 3,001 objects, search beyond row 200, conflicting reviews and role restrictions. Still pending live staff testing, binding to confirmed works, bilingual revision editing, independent sign-off and public release.

### Collection policy for the next stages

Maintain one private record per object. Separate the series, original, design and physical edition. Give an untitled work a stable reference without inventing a title. Put approved highlights on the public site by series and year. Treat Baker House as an ordered exhibition checklist linking to permanent records. Prepare Dallas as an expiring client-specific selection. Supply auction specialists with separately authorized object documentation, condition, provenance and rights-cleared images. Keep quotes and ownership evidence private. Reuse the object ID across these contexts. Do not treat selection in one as permission to appear in another.

Production migration verified with no new works or reviews, row security enabled and anonymous photo-list execution denied. The studio CSP permits local blob images for on-demand previews.

## 16 December · P0-B · artwork photography folders · pp. 16–19

Upgrade existing photo-review installations once with db/folders.sql. Verified RLS, no anonymous folder listing, active administrator and zero production works/folders on installation. No other accounts added.

In Photography, use New folder for a physical work, enter the temporary reference exactly once and choose a working name. Add series, date, medium, technique, height, width, depth, unit, specifications and private notes. Batch select files, check the angles and credit, then upload. Review accepts, returns and flags are independent of publication. Use All photos to locate older files and enter an existing folder reference when saving. Staff comments remain private. Names and credits are display attributes. File paths and original filenames are preserved. Only admins and archivists access this library. Only admins can accept or return. Photographer-only assignment remains pending.

Local synthetic checks cover rename, size validation, duplicate cards, comments, stale edits, role revocation, flags, 2,000 works and 3,001 files. The editor was checked with a local simulated login. TIFF and larger files use on-demand opening instead of automatic full-size grid downloads. Live upload acceptance, resumable transfer above 50 MB, full-resolution thumbnail generation and binding to approved catalogue records remain open.

### Studio interface · pp. 16–19
Photography folders and the batch editor are deployed through PR #7. The next visual pass uses the public catalogue detail of Dragon and Phoenix (2018), cobalt controls, celadon status accents and neutral photo surrounds. Public catalogue styling remains separate.

## P0-B · pp. 16–19 · private media intake

Apply db/media.sql once after folders.sql. Sign in via the discreet public header, menu or footer. The authenticated workspace selects capabilities by live role. Photographer-only accounts land in My uploads. They can insert and retrieve files under their own user folder and see review status. No review notes, folder directory, staff list, client records or approval permissions. Admin and archivist can open Incoming uploads and assign an item by existing folder reference. Only admins approve. Revocation disables future access, not copies already downloaded. Collector access and buyer orders require separate future interfaces.

Images and MP4, MOV or WebM videos up to 50 MB per file. Prefer MP4 with H.264. Browser support varies. No transcoding or resumable upload. Local simulation used the studio film with a mock storage adapter. DB tests exercise role isolation, cross-account denials and revocation. Production confirmed three storage policies, anonymous RPC denied and bucket accepts MP4. Real remote transfer remains to be tested.

### Pilot acceptance
Production CI passed after PR #8. External pilot remains blocked by an Auth email HTTP 429 and the built-in mail provider's team-only recipient restriction. No external account was provisioned. Configure approved external SMTP before inviting contributors. Do not grant dashboard membership. Confirm invited identity and assign only the photographer role, then test one photo and one short video from the recipient account. The UI resend delay is a duplicate-click safeguard, not an estimate of provider reset time.

## P0-B · pp. 16–19 · preview intake and review

Apply db/covers.sql after media.sql. Root-level SHA-256 WebP files are private reference previews. Originals uploaded through the studio stay under intake/. The folder grid resolves covers from live assignments, skips returns and reshoots, and prefers picks. Check a multi-file folder, back navigation, search and preview download before accepting this milestone. Photography review alone never creates or publishes an artwork.

## P0-B · pp. 16–19 · source and work metadata

Apply db/preview-details.sql after covers.sql. Imports store provenance and preview orientation privately. The work description belongs to the folder, photographer credit to the image, and feedback to the review. An absent credit is unconfirmed. Works searches permanent records and offers a separate search in Media. Assigning permanent identities remains a separate registry operation.

## P0-A / P0-B · pp. 13–19 · registration from a reviewed folder

Apply db/registration.sql after preview-details.sql. Open Media, accept individual files privately, then open Identity & history. The administrator can create an original, register a design with a parent original or associate a shoot with an existing ID. Confirm the permanent series prefix and document the physical comparison. A title match is only a suggestion. File conflicts compare stored filenames by checksum and extension, not visual similarity.

Folder edits remain working changes until the admin saves a new registration snapshot. The primary source owns the bilingual revision. Other shoots add evidence only. Works links back to the source history. An individual edition copy still needs the separate batch workflow.

The unlisted Provenire entry opens this same private workspace. Visible read-only views poll for changes every 15 seconds and on tab return. Open editors use optimistic conflict checks. The marketplace receives no files, names or licence grants. Provider authentication, AI suggestions, per-field claim review and marketplace submission remain separate milestones.

## P0-B · private field evidence pilot

Apply db/claims.sql after registration.sql. The Evidence dialog projects private folder fields through Provenire's Artwork field groups, verificationFor, uploadRefusal and readiness. Run node scripts/sync-provenire.mjs /path/to/provenire from a reviewed clean checkout when updating the pinned rule module. Only a subset of browser rules and field mappings is bundled. No external requests are required to evaluate a draft.

Attribution, materials, measurements, context, credit line, provenance, ownership and permissions can be supplemented independently. A later entry supersedes the earlier value in this view and retains the older evidence. Only visible inscriptions tied to a currently accepted matching media revision can be observed. Recorded statements cannot grant permission, validate ownership or replace the master fields automatically. Expert adjudication, licensing and AI extraction are outside this pilot.
