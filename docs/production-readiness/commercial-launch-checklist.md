# Commercial launch checklist (Full Access, $29.99 one-time)

Tick a box only with evidence. State on 24 Dec 2026: everything below that is ticked is in the code, with
locks, accounts and payments switched off. `infra/aws/README.md`, "Going live", has the steps in order.

## Before taking any money

- [x] Payment provider chosen: Paddle, merchant of record (owner, 24 Dec 2026)
- [x] Price and free preview decided: $29.99 for everything except Python and Java, first 3 lessons of each module free (owner, 24 Dec 2026; `content/plan.json`)
- [ ] Paddle sandbox account, Full Access price $29.99 one-time, keys in Secrets Manager (`golive.sh payments staging`)
- [x] Server-made checkout; access only from signed webhooks; replay, refund, chargeback handling (tested against simulated signed events, `infra/cdk/tests/test_pay.py`)
- [ ] Sandbox purchase end to end: pay, webhook, Full Access shown, premium lesson opens, refund removes it
- [x] Checkout button in the page (shown only when the site config says `"checkout"`, `check_accounts.cjs` step 13; production has no accounts config yet, so no button)
- [x] Premium lessons built apart (`p/`) and served only with the signed cookie (tested locally; in production since 15 Dec, protection off)
- [ ] Premium protection switched on in production (`golive.sh premium production`)
- [ ] Repository private; GitHub Pages copy no longer serves bundles
- [ ] Google sign-in live in production (`golive.sh sign-in production`)
- [x] Account data download and account deletion (tested locally)
- [x] Pricing, terms, privacy, refund and contact pages written (`content/legal/`, hidden until published)
- [ ] Those pages published with the seller's real details (owner + lawyer)
- [x] Purchases follow the Google account, and a test purchase never counts on the real site
- [x] Java runs limited per learner
- [ ] Refund window decided by the owner (nothing invented here)
- [ ] Branch protection on `main`
- [x] Alarms in code: site errors and spend (live); API errors and latency, Lambda errors and throttles, table throttles and errors, unapplied payments, forged webhooks (local, each names its runbook section)
- [x] Operations runbook written (`operations-runbook.md`)
- [ ] Restore of the purchase records tested on AWS (rehearsed on moto: passed, `evidence/phase5/`)
- [x] Reconciliation of payments against access (`tools/reconcile_entitlements.py`, tested)
- [ ] Owner's explicit go for live payments (`golive.sh payments production`, typed `GO LIVE`)

## After launch, first week

- [ ] Compare real CloudFront and Cognito usage with the cost model
- [ ] Check every payment event was applied once (`EVT#` items vs Paddle's event log)
- [ ] Check no premium file is served without the cookie (the deploy checks it on every release)
