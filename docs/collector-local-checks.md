# Collector and CRM local checks

Run from a clean checkout of the proposed revision, with locked packages installed and no hosted configuration. These commands use disposable in-memory PostgreSQL (PGlite), synthetic identities and the existing public catalogue photograph of 《天坑》. They accept no target database, URL or credentials. All offer, placement and inquiry data is fictional. Never run the fixture SQL against a Studio project.

```sh
node --liftoff-only --no-wasm-async-compilation --test --test-concurrency=1 --test-timeout=90000 tests/*.test.mjs
node --liftoff-only --no-wasm-async-compilation tests/collector-performance.mjs
```

## Reproduce the database baseline

1. [The fixture](../tests/buyer-seed.mjs) creates synthetic Auth sessions, Storage metadata and a private archive bucket. It loads `assemble-studio.mjs`, then the SQL for studio-intake, shoot-feedback, admin-photographer and work-proof. It creates synthetic users with one active administrator.
2. Load portal, portal-project, member-media, viewing, room-review, curation and archive-actions in that order. The buyer first-install generator builds from assemble-buyer through buyer-release11 and buyer-release13, including named contacts. [The rehearsal](../tests/buyer-preview/linked-db.mjs) registers a test work and opens a specific offer for A.
3. [The recovery test](../tests/collector-recovery.test.mjs) applies salon-admin and then collector-service to that disposable snapshot. [The upgrade test](../tests/collector-service.test.mjs) also checks older drafts, submissions, conflicting edits, reverse and reapplication.

The following SHA-256 values cover **exact stdout**, including the final newline when present. Run `node scripts/collector-service.mjs | shasum -a 256` or substitute the invocation in the first column. The generated command output stays local. Recheck any changed digest against the reviewed revision before release.

| Generator after `node scripts/` | SHA-256 |
|---|---|
| `assemble-studio.mjs` | `3f5e933adc5aa4d1cc535c39f101207254b5835baea0b20c5c8eaf1d6407ac8a` |
| `buyer-release13.mjs` | `6b68fd82f9f845f6b1cdf01b53c68aaf2b1fd544d5464ebfc55e665cece1b95c` |
| `salon-admin.mjs` | `f878a053385afabb77913dba75f43632c7b1acf3b73a0ea088b330fe2595fb86` |
| `collector-service.mjs` | `4f233cbca5151ac52d892cefdc3319860fabc47be36fa559ee857876c362136c` |
| `collector-service.mjs reverse` | `4f0009224aa9f9e7d632e19715381462df41f82df484ed85f7d16abc2169ae57` |

Never replay initial setup on an existing registry. The service upgrade checks the existing RPC body and access before applying changes. Its reverse restores the previous RPC and preserves named drafts, project links and older receipts. Restore the compatible application first. Any production SQL requires separate approval.

## Evidence from the local rehearsal

- The Tier 3 study accepted 200 cm and 78.74 in before framing. It rejected 200.01 cm and 78.75 in. A named project was saved, submitted and retried after discarding the first result.
- Staff claimed the receipt, wrote an internal note, scheduled a follow-up and published a question. The collector answered. A stale repeat publication failed. B could read neither the project nor the receipt.
- One receipt, six events, one project and one project link survived a database restart. A separate compressed copy of the catalogue photo exercised the buyer image reader. Missing bytes and mismatched bytes failed. The recovered image matched the pinned digest for A and remained unavailable to B. A second restart after withdrawal preserved the receipt and denied the old image and a new submission.
- The optional [load check](../tests/collector-performance.mjs) exercised 10,000 one-line receipts, including 9,999 with the same timestamp. Each side traversed 100 pages with no missing or repeated IDs. The oldest receipt had the only overdue follow-up and new buyer reply. It appeared once at the top of the combined action list.

The same fixture ran the filtered first-page requests. Both returned the oldest receipt in a single call. The staff action filter counted its one overdue reminder and one new reply as a single action. Collector search used the complete receipt ID. Neither response included message text or the reminder body.

| Node 24.24.0, one reader | SQL first / p95 | Local RPC first / p95 | Scan page p95 | Full scan and checks |
|---|---:|---:|---:|---:|
| CRM actions | 490 / 348 ms | 499 / 356 ms | 444 ms | 21.881 s |
| Collector receipt ID | 51 / 39 ms | 54 / 40 ms | 43 ms | 3.148 s |

SQL timings measure the function inside PostgreSQL. Local RPC timings include the database call and client decoding. Each first-page request ran once and then 20 more times to calculate the 95th percentile. Full scans used 100 pages per role, including the client checks for missing or repeated receipts. These local timings exclude network latency, parallel writes and rendering. Broader searches may need more pages.

The embedded database serializes requests. Auth sessions and object delivery here are fixtures. Require a separate isolated run of real Supabase Auth, Storage and competing database connections before release. A fresh native PostgreSQL 17.12 bootstrap on this Mac was denied shared memory at startup. Verify an independent backup and object-store restore before relying on operational recovery. Record only counts, timings and revision identifiers in shared reports.
