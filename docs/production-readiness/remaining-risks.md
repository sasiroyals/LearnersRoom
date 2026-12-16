# Remaining risks (updated 16 Dec 2026, Phase 6)

Ordered by what would hurt a paid launch most. "Blocker" means: do not take money before it is closed. None of these
blocks a **free public** launch of what is live today (premium locks, accounts and payments are switched off).

| Risk | Blocker | Why it matters | What closes it | Owner |
|---|---|---|---|---|
| Repository and GitHub Pages copy are public (PR-SEC-001) | Yes | Anyone can read every premium lesson's source and built bundle there, whatever CloudFront does | Create the public `sasiroyals.github.io` forwarder repo (files ready in project files `launch/forwarder/`), then make LearnersRoom private | You |
| Premium protection live but switched off (LR-SEC-004) | Yes | Production still serves every premium file to anyone until `premium=on` | README "Premium lessons" steps, after sign-in and payments | You |
| Accounts stack not deployed (PR-AUTH-001) | Yes | No sign-in in production, so no purchase can be tied to an account | Google sign-in parts A–F | You |
| Payment provider not chosen; checkout never run end to end (LR-COM-001) | Yes | Backend is tested against simulated signed events only | Choose provider (Paddle recommended), sandbox account, end-to-end test-mode purchase | You + me |
| Legal pages unpublished; owner details blank (PR-LEGAL-001) | Yes | Selling needs terms, privacy and refund policy with a named seller | Your details and a lawyer's review | You |
| No branch protection on main (PR-SEC-002) | Yes | One mistaken merge deploys production | GitHub settings | You |
| Lambda concurrency quota may be 10 (PR-INFRA-001) | Yes | A busy hour could throttle sign-in and checkout | Service Quotas request (free) | You |
| Restore never run on AWS (PR-DR-001) | Yes | Purchase records must survive a mistake | `tools/dr/restore_test.sh` once the accounts table exists (rehearsed on moto: passed) | Me, with your go |
| No staging copy of the accounts stack (PR-INFRA-002) | No | Backend changes go straight to production | Second CDK stack (small extra cost) | You |
| Monitoring for the accounts stack built but not deployed (PR-OPS-001) | No (deploys with the stack) | Alarms only exist once the stack exists | Comes with Google sign-in A–F | You |
| Premium-derived text still public (PR-SEC-003) | No | Previews (summaries, stories, the algorithm library) can be read without paying | Decide which previews stay free | You |
| Purchase-record retention after account deletion undecided (ADR-003) | No, before launch | Privacy policy must state it | Your decision with legal | You |
| AI System Design chapters are premium under the existing free lists, while AI SD pricing was left open | No | Could lock content you meant to keep free | Confirm, or say which AI SD chapters are free | You |
| Tony accuracy 72.2% top-1 vs 90% goal; interview judge gives false credit (PR-TONY-001) | No | Learners may get a wrong pointer | Owner decision on model-based retrieval (new blind set needed) | You |
| First SQL engine start freezes the tab 1.2–2 s (PR-PERF-006) | No | A short pause the first time SQL opens | Accepted as is (owner, 15 Dec) | — |
| Page CSP report-only in production (S9) | No | Weaker defence against injected script | Enforce after a clean report period, with your go | You |
| Nightly full visibility sweep red on known gaps (PR-SWEEP-001) | No | Some steps need scrolling at 1280x800 | Listed gaps, no visual change | Me |
| Firefox and WebKit not run in this sandbox | No | Engine-specific breaks would only show in CI | CI runs all three engines on every PR | CI |
