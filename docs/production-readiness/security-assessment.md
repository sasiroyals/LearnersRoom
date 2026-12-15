# Security assessment (production readiness, December 2026)

**Scope:** the static site (S3 + CloudFront), the accounts stack (Cognito, HTTP API, Lambdas, DynamoDB), the
learners' Python sandbox, the new premium pass and the payment backend.
**Method:** OWASP Top 10 (2021) and OWASP API Security Top 10 (2023), using the `owasp-security` and
`cc-skill-security-review` skills from davila7/claude-code-templates at commit bf08a34. Code review plus the tests
named below.
**Not done:** no active testing against production (the brief forbids destructive or unauthorized tests). The
sandbox's proxy blocks learners-room.com, so live headers were read through the owner's built-in browser on
12 Dec 2026.

Status words: **Fixed locally** means committed on `claude/project-thread-dfntxl` and tested, not deployed.
**Open** means not fixed. **Owner** means it needs the owner's decision or action.

## Findings

| # | Risk (OWASP) | Finding | Status | Evidence |
|---|---|---|---|---|
| S1 | A01 Broken access control | Premium lessons were public files; the locks were in the browser only (LR-SEC-004) | Fixed locally (ADR-001); deploy needs owner steps | `check_premium_locks.cjs`, `test_premium_split.py`, `test_premium.py` |
| S2 | A01 / A05 | Repository is public, so content sources and built premium bundles are readable on GitHub; GitHub Pages serves `b/` (PR-SEC-001) | Owner (repo-exposure card) | `gh api repos/...` visibility=public on 12 Dec 2026 |
| S3 | A01 | Some premium-derived text stays in public files: catalog summaries, I150 stories, challenge briefs, DSA algorithm library, SD evolution track, 329 Tony passages (PR-SEC-003) | Open, counted | `tests/fixtures/premium_residue.json`; the test fails if it grows |
| S4 | API1 BOLA | Every account route keys on the JWT `sub`; no route takes an account id from the request | Verified | `test_learners_never_see_each_others_progress`, export and delete tests |
| S5 | A04 Insecure design | Access granted from a payment success page | Not possible: only the signed webhook writes `ENT#`, for a transaction this API made with the Full Access price | `test_pay.py` (12 tests) |
| S6 | A08 Data integrity | Webhook replay, forged or stale signature, other secret, client-made transaction, other price, quantity 2 | Refused | `test_pay.py` |
| S7 | API4 Resource consumption | Per-account limits on API requests and writes; 10 checkouts per account per hour; API stage throttle 50 rps / burst 100 | Verified in code and tests | `test_api.py`, `test_pay.py` |
| S8 | A07 Authentication | Google only through Cognito with PKCE; refresh token only in an HttpOnly, Secure, SameSite=Strict cookie on `/api/v1/session` | Verified locally; not live (accounts stack not deployed, PR-AUTH-001) | `check_accounts.cjs`, `check_session_engines.cjs` |
| S9 | A05 Misconfiguration | Page Content-Security-Policy is report-only in production; enforced only on the Python runner frame | Open (enforcing needs the owner's go, Phase 2B rule) | Live headers 12 Dec 2026 |
| S10 | A05 | `main` has no branch protection, and a merge deploys production (PR-SEC-002) | Owner (settings change) | `gh api .../branches/main/protection` 404 |
| S11 | A03 Injection / XSS | 486 HTML writes; every value escaped or reviewed (`tools/check_html_sinks.cjs`), planted-script probes | Verified locally | `check_html_sinks`, `check_xss.cjs` |
| S12 | A06 Components | npm audit: 0 vulnerabilities (12 Dec 2026). Licences checked in CI; SBOM `third_party/sbom.cdx.json` | Verified | `npm audit`, `tools/licenses.py --check` |
| S13 | A08 | Whole-graph SRI: every bundle, chunk and engine file is hash-checked before it runs, including `p/` | Verified (Chromium here; Firefox and WebKit in CI) | `check_sri_graph.cjs`, `check_premium_locks.cjs` |
| S14 | A09 Logging | Payment logs hold ids and event types only; no names, emails, tokens or card data | Verified | `test_events_expire_and_logs_hold_no_personal_data` |
| S15 | A09 Monitoring | Live: CloudFront 5xx alarm and monthly cost budget email. Accounts stack: Lambda errors, API 5xx. Payment alarms (unapplied payment, bad signatures) added locally. No runbook yet (PR-OPS-001) | Partly fixed locally | `learnersroom-hosting.yaml`, `stack.py`, `test_payment_problems_email_at_once` |
| S16 | Privacy | No account deletion or data export (PR-PRIV-001) | Fixed locally (ADR-003); retention period of purchase records is the owner's and legal's call | `test_api.py`, `check_accounts.cjs` step 12 |
| S17 | A04 | Learners' Python runs in a sandboxed frame with no same-origin access and an enforced frame CSP | Verified (Phase 2B, live) | `check_sandbox.cjs` |
| S18 | A02 Crypto | Premium signing key only in Secrets Manager, readable by one function; signing is RSA SHA-1 PKCS #1 v1.5 because CloudFront requires it | Accepted (CloudFront's scheme) | `test_premium.py` |

## Kept as they were

- No analytics, tracking or session recording was added.
- No test was skipped or weakened. The two suites that could not run here are environment limits, not skips: Firefox
  and WebKit cannot be downloaded in this sandbox (`cdn.playwright.dev` is blocked). CI runs all three engines.
