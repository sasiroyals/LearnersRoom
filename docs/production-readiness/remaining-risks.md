# Remaining risks (12 Dec 2026)

Ordered by what would hurt a paid launch most. "Blocker" means: do not take money before it is closed.

| Risk | Blocker | Why it matters | What closes it | Owner |
|---|---|---|---|---|
| Repository and GitHub Pages copy are public (PR-SEC-001) | Yes | Anyone can read every premium lesson's source and built bundle there, whatever CloudFront does | Make the repo private, keep the github.io forwarder in a separate tiny repo | You (card open) |
| Premium protection not deployed (LR-SEC-004) | Yes | Production still serves every premium file to anyone | Merge, then README "Premium lessons" steps | You, after the merge |
| Accounts stack not deployed (PR-AUTH-001) | Yes | No sign-in in production, so no purchase can be tied to an account | Google sign-in parts A–F | You |
| Payment provider not chosen; checkout never run end to end (LR-COM-001) | Yes | Backend is tested against simulated signed events only | Choose provider, sandbox account, end-to-end test | You + me |
| Legal pages unpublished; owner details blank (PR-LEGAL-001) | Yes | Selling needs terms, privacy and refund policy with a named seller | Your details and a lawyer's review | You |
| No branch protection on main (PR-SEC-002) | Yes | One mistaken merge deploys production | GitHub settings | You |
| Monitoring partial: site errors and spend alarms are live; payment alarms built locally; no runbook (PR-OPS-001) | Yes | A payment problem could go unnoticed | Deploy with payments; write the runbook | Me, then your go to deploy |
| No tested restore (PR-DR-001) | Yes | Purchase records must survive a mistake | Restore test into a separate table | Me + your go |
| Premium-derived text still public (PR-SEC-003) | No | Previews (summaries, stories, the algorithm library) can be read without paying | Decide which previews stay free | You |
| Purchase-record retention after account deletion undecided (ADR-003) | No, before launch | Privacy policy must state it | Your decision with legal | You |
| AI System Design chapters are premium under the existing free lists, while AI SD pricing was left open | No | Could lock content you meant to keep free | Confirm, or say which AI SD chapters are free | You |
| Tony accuracy 72.2% top-1 vs 90% goal; interview judge gives false credit (PR-TONY-001) | No | Learners may get a wrong pointer | Owner decision on model-based retrieval (new blind set needed) | You |
| Nightly full visibility sweep red on 6 known gaps (PR-SWEEP-001) | No | Some steps need scrolling at 1280x800 | Phase 4 fixes without changing visuals | Me |
| Firefox and WebKit not run in this sandbox | No | Engine-specific breaks would only show in CI | CI runs all three engines on the PR | CI |
