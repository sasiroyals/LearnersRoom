# Remaining risks (updated 24 Dec 2026)

Ordered by what would hurt a paid launch most. "Blocker" means: do not take money before it is closed. None of these
blocks a **free public** launch of what is live today (premium locks, accounts and payments are switched off).

| Risk | Blocker | Why it matters | What closes it | Owner |
|---|---|---|---|---|
| Repository and GitHub Pages copy are public (PR-SEC-001) | Yes | Anyone can read every premium lesson's source and built bundle there, whatever CloudFront does | Create the public `sasiroyals.github.io` forwarder repo (files ready in project files `launch/forwarder/`), then make LearnersRoom private | You |
| Premium protection live but switched off (LR-SEC-004) | Yes | Production still serves every premium file to anyone until `premium=on` | `golive.sh premium production`, after sign-in and payments | You |
| Accounts stack not deployed (PR-AUTH-001) | Yes | No sign-in in production, so no purchase can be tied to an account | `golive.sh sign-in production` | You |
| Checkout never run end to end (LR-COM-001) | Yes | Paddle is chosen; the backend is tested against simulated signed events only, and Paddle's hosts in the page policy come from general knowledge | Sandbox account, `golive.sh payments staging`, one test purchase and refund | You + me |
| Legal pages written but unpublished; owner details blank (PR-LEGAL-001) | Yes | Selling needs terms, privacy and refund policy with a named seller | Your details in `content/legal/owner.toml` and a lawyer's review | You |
| No branch protection on main (PR-SEC-002) | Yes | One mistaken merge deploys production | GitHub settings | You |
| Lambda concurrency quota may be 10 (PR-INFRA-001) | Yes | A busy hour could throttle sign-in and checkout | Service Quotas request (free) | You |
| Restore never run on AWS (PR-DR-001) | Yes | Purchase records must survive a mistake | `tools/dr/restore_test.sh` once the accounts table exists (rehearsed on moto: passed) | Me, with your go |
| Staging copy of the accounts stack not created yet (PR-INFRA-002) | No | Backend changes would go straight to production | `golive.sh staging-site`, then `sign-in staging` (about $1 a month) | You |
| Monitoring for the accounts stack built but not deployed (PR-OPS-001) | No (deploys with the stack) | Alarms only exist once the stack exists | Comes with `golive.sh sign-in production` | You |
| Premium-derived text still public (PR-SEC-003) | No | Previews (summaries, stories, the algorithm library) can be read without paying | Decide which previews stay free | You |
| Purchase record kept after account deletion (ADR-003) | No, before launch | The draft privacy policy says so: it holds no name or email | Your lawyer's review | You |
| Tony accuracy 72.2% top-1 vs 90% goal; interview judge gives false credit (PR-TONY-001) | No | Learners may get a wrong pointer | Owner decision on model-based retrieval (new blind set needed) | You |
| First SQL engine start freezes the tab 1.2–2 s (PR-PERF-006) | No | A short pause the first time SQL opens | Accepted as is (owner, 15 Dec) | — |
| Page CSP report-only in production (S9) | No | Weaker defence against injected script | Enforce after a clean report period, with your go | You |
| Nightly full visibility sweep red on known gaps (PR-SWEEP-001) | No | Some steps need scrolling at 1280x800 | Listed gaps, no visual change | Me |
| Firefox and WebKit not run in this sandbox | No | Engine-specific breaks would only show in CI | CI runs all three engines on every PR | CI |
