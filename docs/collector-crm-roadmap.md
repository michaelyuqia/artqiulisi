# Collector’s Salon and Studio CRM
## A release proposal for the next 90 days

**26 December 2026 · For review · Engineering and Studio operations**

**Decision requested.** Keep the registry, Salon and CRM together. Make every inquiry actionable before expanding distribution to more collectors, architects or hotels. Start with accurate buying guidance, a full staff inbox and repeatable proof that private conversations stay private. Defer automated outreach, enterprise identity integrations and transactions until a measured need justifies them.

This proposal changes no application, data, identity, grant or deployment setting. Each implementation below needs its own review. The proposed time windows are planning estimates for one engineer with part-time Studio operations and QA support. They assume no paid service change.

## 1. System of record

Baseline [fde1318](https://github.com/michaelyuqia/artqiulisi/commit/fde1318c17bfc3a1eb2fb4b3ee6fd46db49a25f5) served both [Studio](https://qiulisistudio.vercel.app/) and [the second production domain](https://artqiulisi.vercel.app/) at inspection. [PR #43](https://github.com/michaelyuqia/artqiulisi/pull/43) is a separate review candidate. Its history search and refreshed CRM reads were absent from that production revision.

| Boundary | What exists | Contract to preserve |
|---|---|---|
| Public catalogue | The [site builder](../src/build.mjs) produces bilingual pages. [Inquiries](https://qiulisistudio.vercel.app/inquiries/) opens a mail draft. | Keep the promise that email drafts are not stored. A public page or catalogue number never confers Salon access. |
| Entry | [Legacy Collector entry](../buyer/live.mjs) retains existing sessions and verification links. [Studio](../staff/app.js) resolves access and [mounts the buyer experience](../staff/collector.mjs). | Keep one primary entry with return to the selected work after sign-in, subject to a fresh eligibility check. Retain existing links. |
| Curation | The [approval workflow](../db/buyer-visibility.sql), [named recipients](../db/buyer-links.sql) and [scoped admin controls](../scripts/salon-admin.mjs) work together. | Registration, internal approval, an approved offer and opening that offer are different decisions. Bind recipients to the exact version and permitted use. Preserve expiry and revocation where applicable. |
| Service | [Buyer UI](../buyer/app.mjs) and [staff desk](../staff/buyer-desk.mjs) call the same database function, `qs_buyer`. [Receipts and events](../db/buyer.sql) preserve the submission, retry key and versioned history. | Keep a single receipt for one submission. Responsibility is held at receipt level. Follow-up, review and replies can differ by artwork line. A staff note is never a published reply. |

The read-only backend check confirmed that the buyer entry point and recipient-binding function bodies matched the expected post-migration definitions. That check does not certify all dependent functions, policies, storage operations or user journeys. Older [review notes](collector-integration.md) describe a historical fixture and cannot serve as the current deployment runbook.

## 2. Findings that change the order of work

### A. Correct the buyer promise first

The live [English](https://qiulisistudio.vercel.app/editions/) and [Chinese](https://qiulisistudio.vercel.app/zh/editions/) guides describe a Tier 3 option over 2 m. The [model](../buyer/model.mjs) and [database validation](../db/buyer.sql) cap the unframed longest side at 200 cm. A named offer can impose a smaller limit.

Proposed guide copy

> Tier 3 works measure up to 200 cm (78.74 in) on the longest side, excluding the frame. Some works have a lower limit. The Studio confirms framing and overall dimensions.

> 第三档限量作品的画面长边最长为 200 厘米（约 78.74 英寸），不含外框。部分作品可选尺寸更小。装框方案及成品外径由工作室确认。

Use one tested product rule for the guide and configurator. Retain independent database enforcement. Leave Tier 2 terms separate. Add a second action beside email, **Track an inquiry in the Salon / 进入藏家雅集，提交并跟进咨询**. Explain that tracking starts after submission. Avoid copying draft text or contact details into a URL.

### B. Make the whole queue visible

The queue query orders receipts by creation. The desk displays 20 at a time and explicitly labels filters as applying to loaded requests. An old receipt can hold today's only buyer reply. In a synthetic check of the existing filter, 20 recent receipts returned zero waiting and zero overdue lines. All 51 returned one of each, both on the oldest receipt. This demonstrates discoverability risk. No conclusion about missed customer messages follows.

The buyer history returns 12 receipts per page. PR #43 improves navigation within loaded results and refreshes a case on reopen. A synthetic English title, Chinese title and reference search each found the older item only after it was loaded. Ship the benefit independently after its own release checks. Keep the loaded-results language until search covers the entire authorized history.

**Proposed query contract**

1. Start with the caller's authorized receipt set. Resolve current line state, coordinator, latest customer-facing activity, follow-up date and whether a buyer reply awaits action. Never infer a reply from a note, ownership change or reminder.
2. Apply role-specific filters before paging. Return staff counts for the same filter scope, clearly marked as *items* or *requests*. A mixed receipt with one closed and one open line contributes exactly one open item. Count a waiting and overdue item once in the combined action list.
3. Sort staff actions by agreed priority, then relevant activity and stable receipt and line identifiers. Use an opaque cursor tied to the sort, filter and snapshot. If membership changes mid-page, refresh with a visible notice. Test identical timestamps and an incoming reply during pagination.
4. For collectors, search only their own receipt reference, permitted bilingual snapshot titles and per-line status. Return minimal summaries and a next cursor. Keep conversations out of search. Recheck current access and revision on open, reply and every image read.
5. Begin with a bounded database query over existing facts. Measure plans and latency on synthetic history. Add a rebuildable read model only if justified. Compare it to the underlying events before cutover and retain the previous queue for rollback.

### C. Design for a returning commercial client

A designer may handle a lobby and guest floors for one hotel while quoting a second client. The current draft is keyed by buyer. A project type, quantity and placement already exist. Make the project the organizing unit while retaining the verified person as the access boundary.

- **Project** — Add a stable project ID, owner, name, purpose and revision. Present the current draft as the default project without altering prior receipts. Preserve the user's saved selection.
- **Room schedule** — Record room, selected work/version, intended orientation, usable width and height, quantity, finish and review state. [Today's fit prompt](../buyer/study.mjs) warns only when the longest side exceeds both wall dimensions. A landscape work 180 × 90 cm on a 120 × 250 cm wall needs review. Compare each known axis, keep the frame separate and request a site review for missing data. Never silently rotate the art.
- **Client brief** — Preview a versioned summary of buyer-visible specifications before submission. Make a quotation a separately approved document with currency, validity and revision only after the Studio decides the terms. An inquiry never reserves a work or certifies its availability.
- **Collaboration** — Keep projects single-owner initially. Require separately approved, expiring and revocable membership before a colleague can see a project. A shared employer, email domain or CRM match conveys no rights.

## 3. Delivery sequence and release criteria

| Window | Lead | Change and evidence required |
|---|---|---|
| Days 1–10 | Product + QA | Correct both guides. Distinguish email from tracked inquiry. At a 200 cm offer limit, accept 200 cm and 78.74 in, reject 200.01 cm and 78.75 in. Test a lower recipient limit. Review PR #43 separately. |
| Days 1–15 | Engineering | Establish an isolated release rehearsal and reproducible schema baseline. Document the build order for the SQL generators, dependencies, checksums and expected state. Never replay an initial install against existing records. |
| Days 11–30 | CRM lead + engineering | Deliver the staff query and authorized history search. Reproduce the 51-receipt case and find the older response from page one. Test duplicate timestamps, two coordinators racing to claim, stale edits, switching accounts and the same title held by different collectors. |
| Days 31–60 | Studio operations | Introduce a daily action list with owner, last buyer activity, age and next action. Agree the service timezone and holiday calendar. Start with in-app reminders. Preserve the current transfer rule. Design a separately approved absence procedure with reason, former owner, new owner, actor and time. |
| Days 61–90 | Commercial lead | Pilot two named projects with different clients and mixed rooms. Verify draft isolation, orientation warnings, no automatic sharing, immutable submitted versions and loading of old receipts. Pilot a brief before designing a formal quote workflow. |

**Notifications come after queue accuracy.** [Application mail](../db/portal-mail.sql) and [room notices](../db/room-notices.sql) have other purposes. A future optional notification should originate only from an explicitly published, buyer-visible event. Persist consent, a deduplication key, delivery attempts and the result. Recheck permission before dispatch. Include a neutral sign-in link only. A retry, suppressed recipient, closed project and failed delivery must leave the committed reply intact.

## 4. Proof before wider access

The [main workflow](../.github/workflows/registry.yml) verifies selected pushes and manual runs. The successful [baseline run](https://github.com/michaelyuqia/artqiulisi/actions/runs/52048359211) includes [public production checks](../scripts/verify-live.mjs). The [disposable buyer race suite](../tests/buyer-postgres.mjs) is separately gated in [concurrency.mjs](../tests/concurrency.mjs) to a manual historical branch. A hosted preview by itself supplies no proof of data isolation.

| Gate | Required evidence |
|---|---|
| Candidate checks | On proposed code changes run the existing Node suite, build, generated bilingual page assertions and link checks without production variables. Add a reviewed release job for the exact candidate SHA, preserving the disposable-only guard. |
| Independent sessions | Isolated Supabase Auth, PostgreSQL and private Storage with fictional A, B and staff. A opens an eligible work, submits, reconnects and receives one receipt. Staff adds a note and explicitly publishes a reply. A sees only the reply and responds. B sees neither the work, receipt, messages nor media. |
| Withdrawal and retries | Approved but unopened remains absent. Hide a previously open work and test new listing, detail, image and submission requests. Preserve prior receipt history without restoring image access. Double submit, two simultaneous claims, a stale publish and a lost response each have one unambiguous outcome. |
| Operational recovery | Rehearse separate restoration of database records and stored files in isolation. Match receipt/event counts and file digests. Recheck recipient restrictions and publication state after restoration. A website rollback alone cannot reverse a database change. |

**Release order.** Introduce backward-compatible reads, validate alongside the old path, then switch the interface. Require explicit approval for changes affecting access, credentials, migrations or spending. Pause rollout on a visibility error, a duplicate receipt or inconsistent counts. Restore the last compatible application, preserve receipts and events, and use a corrective migration if needed. Never drop an inquiry to undo a deployment.

**Reproduction record, 26 December.** On Node 24.24.0 the baseline passed 112 of 112 tests. An isolated copy of the same tree with the seven verified file blobs from [PR #43 at 1212e29](https://github.com/michaelyuqia/artqiulisi/commit/1212e29c4d0d19e7c34e74a7f407068f00492c4a) passed 115 of 115. No candidate merge was performed. To repeat the offline checks in a clean checkout with installed dependencies and without hosted configuration, run

```sh
node --liftoff-only --no-wasm-async-compilation --test --test-concurrency=1 --test-timeout=90000 tests/*.test.mjs
```

For the loaded-results check, pass the newest 20 and then all 51 synthetic receipts to `queueRows` with the waiting and due filters separately. Use one open line per receipt and make the oldest line the only one with a buyer reply and a past follow-up date. For the PR #43 check, search the first 12 and then all 51 with `matchingItems`. Give only the oldest a unique bilingual title and reference. The observed pattern in both cases was zero then one. These are local function tests. They do not measure production traffic or actual omissions.

## 5. Decide whether it worked

For two weeks collect aggregate counts only. Do not put contact data, artwork interests, note text or message bodies in analytics. Suppress small segments where an individual could be inferred.

| Measure | Definition | Proposed decision rule |
|---|---|---|
| Queue accuracy | Compare authorized open-line IDs with an independent event replay on synthetic fixtures. | Zero missing or duplicate IDs before rollout. |
| First response | Business time from submission to first explicit staff response per line. Include the age of unanswered lines separately. | After baseline, evaluate a target of 90% within one business day. No customer promise yet. |
| Ownership | Open receipts older than one business day without an active coordinator. | Review every exception daily. |
| Reliability | 95th-percentile queue response for 10,000 synthetic receipts, with filter and concurrency recorded. | Initial goal under one second server-side. Tune against measured results. |
| Delivery integrity | Duplicate receipts per retry key, unauthorized results and note disclosures in the release matrix. | Any occurrence blocks release. |

**Defer** a separate CRM, general file sharing, automated pricing, payment collection, third-party lead sync and AI scoring. Revisit when measured volume, a signed client requirement or staffing makes a specific investment worthwhile.

Implementation references — [Supabase environments](https://supabase.com/docs/guides/deployment/managing-environments) · [Storage access control](https://supabase.com/docs/guides/storage/security/access-control) · [Database backup scope](https://supabase.com/docs/guides/platform/backups) · [Vercel environments](https://vercel.com/docs/environment-variables/manage-across-environments)
