# Commercial launch checklist (Full Access, $19.99 one-time)

Tick a box only with evidence. State on 16 Dec 2026: Phases 0, 1 and 4 are in production (PR 131) with locks,
accounts and payments switched off; Phases 5 to 7 are local.

## Before taking any money

- [ ] Payment provider chosen (card open; recommended Paddle, merchant of record)
- [ ] Paddle sandbox account, Full Access price $19.99 one-time, keys in Secrets Manager
- [x] Server-made checkout; access only from signed webhooks; replay, refund, chargeback handling (tested against simulated signed events, `infra/cdk/tests/test_pay.py`)
- [ ] Sandbox purchase end to end: pay, webhook, Full Access shown, premium lesson opens, refund removes it
- [x] Checkout button in the page (shown only when the site config says `"checkout"`, `check_accounts.cjs` step 13; production has no accounts config yet, so no button)
- [x] Premium lessons built apart (`p/`) and served only with the signed cookie (tested locally; in production since 15 Dec, protection off)
- [ ] Premium protection switched on in production (README "Premium lessons")
- [ ] Repository private; GitHub Pages copy no longer serves bundles
- [ ] Google sign-in live in production (accounts stack, parts A–F)
- [x] Account data download and account deletion (tested locally)
- [ ] Terms, Privacy Policy and Refund Policy published with the seller's real details (owner + lawyer)
- [ ] Refund window decided by the owner (nothing invented here)
- [ ] Branch protection on `main`
- [x] Alarms in code: site errors and spend (live); API errors and latency, Lambda errors and throttles, table throttles and errors, unapplied payments, forged webhooks (local, each names its runbook section)
- [x] Operations runbook written (`operations-runbook.md`)
- [ ] Restore of the purchase records tested on AWS (rehearsed on moto: passed, `evidence/phase5/`)
- [x] Reconciliation of payments against access (`tools/reconcile_entitlements.py`, tested)
- [ ] Owner's explicit go for live payments (`"paymentsLive": "on"`)

## After launch, first week

- [ ] Compare real CloudFront and Cognito usage with the cost model
- [ ] Check every payment event was applied once (`EVT#` items vs Paddle's event log)
- [ ] Check no premium file is served without the cookie (the deploy checks it on every release)
