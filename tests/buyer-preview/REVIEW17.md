## Release update for PR #10

The historical rehearsal notes below describe the protected test build only. The production project has recorded migration `20261224045420` (assembled SHA-256 `6b68fd82f9f845f6b1cdf01b53c68aaf2b1fd544d5464ebfc55e665cece1b95c`). Do not repeat the first install. The release enables the same private inquiry RPC in /studio/ and /collect/. No test identities or sample offers ship in the browser bundles.

- The owner uses Members / CRM → Inquiry paths. Verify current registration, bilingual details, dimensions, current front media and its separately staged private display copy. A work without the required evidence remains unavailable. Never publish a private picture just to make it eligible.
- Confirm linked CRM contact and audience, approve the exact version and then open separately. Hide to revoke. Check Requests for inquiries. Keep internal notes separate from published replies.
- Run Registry checks manually on review/buyer-crm-08 for the PostgreSQL 17 concurrency test in a new disposable database on the isolated GitHub runner. Verify the seven observed waits in its output. Auth and Storage in this test are fixtures. The main workflow separately verifies the deployment revision, public entries and anonymous denial. Never seed production to test these controls.
- To roll back the UI, restore the previous Vercel deployment from main `0e0cc2d` and revert the merge in Git. Preserve the database and private objects. Review containment separately if database access must be suspended. Never drop Studio or inquiry records to reverse a release.

---

# Studio collector and CRM verification

This branch remains in review. No activation, data changes or role grants accompany this commit. The Studio build keeps privateInquiries false. Live code uses the existing Studio session (staff/workflow.js → staff/collector.mjs) and Members & CRM (staff/portal.mjs → staff/buyer-desk.mjs). A login by itself must never reveal a work. The existing owner must select a current registered work and eligible media, approve a version with named, verified CRM contacts, purpose and customization limits, then explicitly open it. Recheck access for each request and object download. Hiding cannot recall a copy already delivered.

## Owner check

[Protected review](https://artqiulisi-jzu1rw4hk-yuqia5888-7029.vercel.app/) uses the project's existing Vercel sign-in. The release-14 SQL runs inside PGlite in one browser tab. All reviewers can select any fixture role and can inspect all fixture bytes. No real authentication or confidential records belong here. Only the existing 《天坑》 catalogue image is authentic. Its use conveys no commercial permission or live eligibility. Status and scenario data reset on reload. Tier 3 uses a separate study to respect composition rules.

1. Choose Collector A, open the artwork, study 150 cm and light wood, add to inquiry, edit, save and send. Keep the receipt number.
2. Open Members & CRM in the same tab. Open the request and match the number. Claim it, save a private note, preview the buyer message, then publish the private reply.
3. Return to A → My requests → View receipt. Reply and reopen CRM to verify the response. Buyer B starts without artwork or inquiries.
4. Under CRM → Inquiry paths, approve the T1 original for user3 (B). Check B before opening. Separately open the work and check B again. B still cannot see A’s inquiry. Hide the work and verify both paths disappear. The receipt remains.
5. Switch to Tier 3 after testing the first study. Choose Commercial Projects. The maximum is 200 cm / 78.74 in before framing. All finishes and sizes are examples.

## Reproduction in a separate working copy

Use installed, locked dependencies with Node 22. Run from repository root. No voice build is needed. Keep the parent directory dedicated to these tests. The build creates a new ../review17 folder and refuses overwrite.

```sh
node --liftoff-only --no-wasm-async-compilation --test --test-concurrency=1 --test-timeout=90000 tests/*.test.mjs
node --liftoff-only --no-wasm-async-compilation tests/buyer-preview/linked-build.mjs
node --liftoff-only --no-wasm-async-compilation tests/buyer-preview/linked-local.mjs
```

The local server on 127.0.0.1:8586 uses synthetic identities and keeps a PGlite database beside the checkout per study. Open the same study in separate tabs and use Refresh to see changes. Use --check for fresh in-memory fixtures on 8587. Stop with Control-C. Never expose either port. Only the manual review build belongs behind Vercel SSO. Do not upload local database folders, the source directory or test credentials.

## Real integration gates

- The native Supabase CLI downloaded successfully. Local stack startup failed at owner SQLite and native PostgreSQL initdb lacked shared memory permission. No working native stack is implied. Never provision fake Auth or Storage SQL on Supabase. The CI-only tests/buyer-postgres.mjs needs an empty disposable PG17 cluster and separate manual job. The current registry workflow does not dispatch this test. Its fixture now exercises named access. The embedded tests cannot demonstrate lock contention.
- On a verified isolated local stack check loopback binding, local mail capture and no production configuration before provisioning. Run empty.sql read-only before any fixture writes. Provision the existing Studio migrations and private buckets in order (see tests/buyer-seed.mjs for order only). Use the real Auth and Storage APIs. Create local-only confirmed user1 (fixture Studio owner), user2 (A) and user3 (B) at example.invalid and verify email capture. Never seed test roles in the real project. Verify the current access stamp, policies, bucket privacy and schema with preinstall10.sql and the release precheck before migration.
- Generate the first-install transaction with node scripts/buyer-release13.mjs. Expected SHA-256 is 6b68fd82f9f845f6b1cdf01b53c68aaf2b1fd544d5464ebfc55e665cece1b95c. Only apply to an approved clean baseline. Stop on existing buyer objects or drift. Check ready09.sql plus named links, owner, authenticated grants, private objects and negative access. Register a synthetic version through Studio and upload only the approved catalogue file in this isolated test. Mirror linked-db.mjs T2 study through the UI and real storage API. Ensure the two buyers have CRM contacts, an empty queue, draft revision 0 and a single T2 opening for A.
- tests/buyer-preview/local-service.mjs --fresh-qs-local-17 accepts a private stdin JSON object with a numeric port, local publishable and passwords (collector, other, crm). No hosted endpoint, service key, command-line secrets or email sends. Keep credentials outside Git and logs. Use only the API port verified against the running CLI stack and its owning process on 127.0.0.1. No default port is assumed. Port 54321 is refused because it conflicted with another application. Verify isolation and mail capture first. The client checks email settings before login. A settings response alone cannot authenticate a server. This opt-in test signs into those synthetic users, writes an inquiry, note and replies and hides the fixture. Use a fresh fixture per run. The SDK contract test uses a simulated transport. Local Auth, email, Storage, PostgREST and independent PostgreSQL transactions are outstanding.
- Studio connector authorization was restored. The 16 first-install prechecks passed in a read-only transaction. No buyer migration applied. Recheck current grants and run preflight09.sql in a read-only transaction for each owner-confirmed code. An empty result blocks review. For private media check both titles, dimensions, current accepted front WebP evidence and its separately staged private copy. The existing Studio upload policy only covers site and Dallas displays. Do not make a public copy to resolve this. Review the restricted staging process separately. Verify backups, restore rehearsal, separate approval and opening, and all CRM access tests. No migration or release until authorized. Review owner acceptance before enabling privateInquiries and reviewing the change to main, which can publish production. No public bucket or blanket buyer grant.
- For rollback, stop the test service or revisit the earlier protected snapshot. Revert this review commit through normal review if needed. For any future production incident restore the previous Vercel release and separately review the containment SQL from scripts/buyer-release11.mjs contain. Keep archive records, inquiries and objects. A UI rollback alone does not revoke database access.
