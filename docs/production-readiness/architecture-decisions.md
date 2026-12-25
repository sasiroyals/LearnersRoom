# Architecture decisions (production readiness, December 2026)

Each record says what was decided, why, what was rejected, and how it is checked. Status "Proposed" means built
locally and waiting for the owner's go; nothing here is deployed unless it says so.

## ADR-001 Premium lessons are delivered only with a CloudFront signed cookie

**Status:** Proposed (local commit 9955e6b). **Finding:** LR-SEC-004.

**Context.** On 12 Dec 2026 every premium lesson bundle was public: `b/i150-p-1.*.js` answered 200 from
learners-room.com and from the GitHub Pages copy. The page's locks (`LR_LOCKS_ON`) were off, and even when on they
were only in the browser.

**Decision.**
- `build.py` writes each premium lesson's bundle (and premium interview answers `iq-prem`, and Tony passages taken
  from premium lessons `tony-q0..3`) into `p/` instead of `b/`. Which items are premium comes from the same free
  lists the page uses (`LR_META.free`, `premium_item()`).
- CloudFront's `/p/*` behaviour has `TrustedKeyGroups`: without a valid signed cookie it answers 403 before the
  cache or the bucket is asked.
- `POST /api/v1/premium/pass` (accounts stack) reads the purchase record with a consistent read and, only for
  `level = full`, sets the three CloudFront cookies (`Path=/p/; Secure; HttpOnly; SameSite=Strict`, 1 hour, renewed
  at 50 minutes). The signing key lives in Secrets Manager; only that function can read it.
- The page keeps whole lists visible with a lock mark, and a refused lesson shows "This lesson is part of Full
  Access", never "check your connection".

**Rejected.** Per-request Lambda@Edge entitlement checks (cost and latency on every file); signed URLs (they would
have to be minted per file and break the bundle integrity graph); encrypting bundles in the browser (the key would
be in the browser).

**Consequences.** One cache copy serves every member (no cookie in the cache key). A refund takes effect within an
hour at most. Text that the free pages need stays public (tracked as PR-SEC-003). The repository must become private,
or the sources stay readable on GitHub (PR-SEC-001, owner decision).

**Checks.** `tests/test_premium_split.py`, `infra/cdk/tests/test_premium.py` (signature compared byte-for-byte with
the `cryptography` package), `tests/e2e/check_premium_locks.cjs` (the stand-in CDN refuses `p/` without the cookie
even after the page's own locks are switched off by hand).

## ADR-002 Purchases: hosted checkout of a merchant of record, access only from signed webhooks

**Status:** Proposed, provider choice open (recommended Paddle). Backend built for Paddle sandbox, off by default
(local commit 98a369f). **Finding:** LR-COM-001.

**Decision.**
- The server creates the transaction (`POST /v1/checkout`) with the single Full Access price and remembers which
  account it is for. The learner cannot change the price or the account.
- Access is written only by the webhook, after checking the HMAC signature, that the transaction was made by this
  API, and that it holds exactly the Full Access price. Reaching a success page grants nothing.
- Every event is applied once. Approved full refunds and chargebacks remove access (only access that came from that
  transaction). A refund that arrives before its payment wins.
- Test mode only. A live secret is refused unless the stack was deployed with `paymentsLive: on`.
- Locks cannot be switched on without payments (`premium` without `payments` fails to deploy).

**Why a merchant of record.** The owner sells worldwide for $29.99 and has no tax registrations. A merchant of
record collects and remits sales tax and VAT. Net per sale (checked 12 Dec 2026): Paddle about $27.99, Stripe
Managed Payments about $27.77, plain Stripe about $28.82 but the owner then handles tax.

## ADR-003 Account deletion keeps only the purchase record

**Status:** Proposed (local commit c29ef64). **Finding:** PR-PRIV-001.

`DELETE /v1/me` (typed confirmation in the page) deletes the account's progress and rate counters and the Cognito
user. The purchase record (`ENT#full_access`: payment id, date, level) is kept and marked `account_deleted_at`,
because a sale must stay on record for refunds and accounts. **Open for the owner and legal review:** how long it is
kept. `GET /v1/export` gives the learner everything the account holds as one JSON file.

## ADR-004 Tony stays without a hosted model

**Status:** Accepted (owner's choice, 7 Dec 2026; on-device prototype not shipped, 11 Dec 2026). Tony answers from
the site's own library, judge and simulator. No inference cost, no learner text leaves the browser. Accuracy on the
sealed set 3 is 72.2% top-1, below the 90% goal; any model-based retrieval needs the owner's decision and a new
blind test set.

## ADR-005 Purchases and progress belong to the Google account number

**Status:** Accepted (24 Dec 2026).

Items are keyed `USER#g.<Google account number>`, not by Cognito's own id, which changes when an account is deleted and
made again. So a learner who comes back with the same Google account still has what they bought. Each purchase says which
Paddle environment it came from; one made with test cards counts only where test payments are on.

## ADR-006 One list decides what is free

**Status:** Accepted (owner's prices, 24 Dec 2026). `content/plan.json` holds the price and the preview size, and
`free_lists()` in `build.py` turns them into the free ids that the build, the page's locks and Tony all use. Changing
what is free is one number and a build.
