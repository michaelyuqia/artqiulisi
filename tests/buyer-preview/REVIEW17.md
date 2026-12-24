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
- tests/buyer-preview/local-service.mjs --fresh-qs-local-17 accepts a private stdin JSON object with local publishable and passwords (collector, other, crm). No hosted endpoint, service key, command-line secrets or email sends. Keep credentials outside Git and logs. Requires a real loopback stack at 127.0.0.1:54321. This opt-in test signs into those synthetic users, writes an inquiry, note and replies and hides the fixture. Use a fresh fixture per run. The SDK contract test uses a simulated transport. Local Auth, email, Storage, PostgREST and independent PostgreSQL transactions are outstanding.
- Keep the Studio project read-only pending correct connector authorization. Verify its schema, current grants, media lineage, backups and restore rehearsal, separate approved artwork visibility and all CRM access tests. No migration or release until authorized. Review owner acceptance before enabling privateInquiries and reviewing the change to main, which can publish production. No public bucket or blanket buyer grant.
- For rollback, stop the test service or revisit the earlier protected snapshot. Revert this review commit through normal review if needed. For any future production incident restore the previous Vercel release and separately review the containment SQL from scripts/buyer-release11.mjs contain. Keep archive records, inquiries and objects. A UI rollback alone does not revoke database access.
