# Studio collector integration · Review 08

The existing Studio sign-in resolves qs_access. A collector now opens the buyer workspace in /studio/ using the same client, a reverified user and the Studio language. The private works and certificate section remains below. The separate /collect/ entry still uses its own session. The user can choose a personal or commercial project, explore options, study dimensions and framing, then save and revise an inquiry. The first question guides browsing. The chosen type and submitted items go to the CRM. Browsing hints alone are not permanent customer attributes.

Members & CRM uses the current owner workflow. Each inquiry links to a verified buyer and an unambiguous contact where available. The selected offer version traces to a registered source. Internal approval alone never adds a buyer offer. Check the registration, accepted image, approved display rendition, current curation and explicit offer separately. Do not map by title. The catalog is shared among eligible viewers. Individual restricted media sharing requires separate design. Staff must publish a response explicitly. Artist and management review are recorded by the owner. No new artist login, automated alerts or sales agreement.

## Reproduce locally

Use an isolated checkout with the existing Node dependencies. Run from the repo root with no production variables. Use an empty temporary parent for generated outputs.

```sh
env -u SUPABASE_URL -u SUPABASE_PUBLISHABLE_KEY node src/build.mjs
node scripts/validate-content.mjs
node scripts/check-links.mjs
node --liftoff-only --no-wasm-async-compilation --test --test-concurrency=1 --test-timeout=90000 tests/*.test.mjs
node tests/buyer-preview/studio-build.mjs
node --liftoff-only --no-wasm-async-compilation tests/buyer-preview/local.mjs --studio
```

Open http://127.0.0.1:8507/matrix.html once per fresh server. The test submits one fictional case, claims it, adds a private note, publishes a question, replies as the buyer and reopens the case. PGlite serializes transactions. Identity and object bytes are simulated. Stop the local server after use. Never apply buyer-seed.mjs to a real database.

The protected owner preview contains only the five static files generated in ../preview-08i. Only fictional data is allowed. External connections are blocked. Use sample collector, choose Collector, A limited edition, View work, Study size & frame, save and edit, submit, then switch to Qiuli Si CRM. Open and claim the case, preview and publish a reply. Return to buyer and open the receipt. Signing out resets this tab. No live identity, storage, payment or email. The sample switch is absent from the Studio application bundle. The review branch explicitly opts out of automatic Git builds. Preserve the existing Studio origin and project restrictions.

## Release gates and rollback

1. Verify an empty isolated project, required approvals and a zero-cost budget. Check tests/buyer-preview/empty.sql before installation. Rehearse the existing Studio chain through archive numbers, intake, feedback, admin photographer, work proof, authorized test owner, portal, portal-project, member-media, viewing, room-review, curation and archive-actions. Verify storage buckets and policies independently. Use db/buyer.sql once on a compatible database with no buyer objects. For an exact 07 database only, generate paired scripts with tests/buyer-upgrade.mjs and the archived version 07 source. Stop on drift. Inspect ownership, RPC grants, policies and tests/buyer-preview/ready.sql. Do not use production client configuration for QA.
2. Require separate real test sessions, controlled inboxes, real authorized and denied storage reads, catalog withdrawal, matching contacts, private-note isolation, retries, independent PostgreSQL races and rollback. tests/buyer-postgres.mjs requires a dedicated disposable manual CI service. It does not run automatically. Embedded tests do not prove concurrency or capacity. Get owner feedback on both languages, question order, frame and size choices and business terms.
3. After approval recheck main and the deployment, review the branch-specific preview rule, back up database and original objects separately and rehearse restoration. Approve the additive migration separately before enabling the UI. Merge only after approval and monitor the existing main deployment. Test authorized paths and rollback with no customer data in the test environment.
4. On failure pause writes, retain receipts and audit history, restore the last compatible build and review a Git revert. UI rollback alone leaves RPCs active. Use the guarded 07 rollback only for the exact upgrade with no incompatible events. Otherwise preserve records and prepare a corrective forward migration. Never drop buyer data to undo a release.
