"""Builds docs/production-readiness/production-readiness-tracker.csv from the Phase 2B tracker plus the new launch items."""
import csv, sys
src = sys.argv[2] if len(sys.argv) > 2 else '/mnt/project-files/final-audit/phase2b/tracker-phase2b.csv'
out = sys.argv[1]
P3_DONE = {'LR2-VIS-002','LR2-VIS-004','LR2-VIS-005','LR2-EDU-002','LR2-EDU-003','LR2-EDU-004','LR2-EDU-005','LR2-EDU-006','LR2-EDU-007','LR2-EDU-008','LR2-EDU-009','LR2-EDU-011','LR2-UX-001'}
P4 = {'LR-A11Y-001','LR-A11Y-002','LR-A11Y-003','LR-MOB-001','LR-UI-001','LR-UX-001','LR-UX-004','LR-UX-006','LR2-A11Y-001','LR-FUNC-004','LR-FUNC-005','LR-MOB-002','LR-UI-002','LR-UNSLOP-001','LR-UNSLOP-002','LR-UX-003','LR2-UX-002'}
OVR = {
 'LR2-VIS-001': ('Partially implemented','PR 129 in production; full sweep 1280x800: NoSQL 93.6%, ML 97.5%, LLM 92.2%, SQL 88.7%, SD 73.6% of steps fully visible; nightly sweep.yml red on 6 listed gaps (run 48899337281)','Checklist 4'),
 'LR2-VIS-003': ('Verified complete','Phone light-only fix in PR 129; owner: phone is secondary (2026-12-11)','Checklist 4'),
 'LR-FUNC-003': ('Partially implemented','Sealed set 3 (Phase 3): recall 906/1128, false credit 188/394; lexical judge at its limit; model-based judge needs owner decision','Checklist 9'),
 'LR2-FUNC-003': ('Partially implemented','Sealed set 3: Tony top-1 72.2%, top-3 85.0%; 84/180 answerable told "not covered"; target 90% not met','Checklist 9'),
 'LR-SEC-003': ('Partially implemented','Prod index.html sends Content-Security-Policy-Report-Only (checked 2026-12-12 21:48Z); session cookie code not live (accounts stack not deployed)','Checklist 5'),
 'LR-SEC-005': ('Blocked','Code only; accounts stack not deployed (prod /config/accounts.json 403, 2026-12-12)','Checklist 5'),
 'LR-PERF-001': ('Partially implemented','Phase 4 (15 Dec, local build of launch-phase4): desktop LH 99-100 on all 15 pages, LCP 0.41-1.00 s, TBT 0-46 ms, CLS <= 0.052, Home 253 KB, track entry 198-358 KB (performance-report.md); desktop score >= 90 now gated on all 15 pages. Phone LCP 3.5-4.7 s (Phase 2B) stays report-only by owner decision','Checklist 10'),
 'LR2-OPS-001': ('Requires approval','Own monitoring endpoint built, off; needs privacy notice + owner go','Checklist 12'),
 'LR-SEO-001': ('Requires approval','Path addresses proposal waits for owner','-'),
 'LR-COM-001': ('Missing','No checkout, no webhook, no purchase records; provider card posted 2026-12-12','Checklist 7'),
 'LR-CONTENT-001': ('Requires approval','I150 names/links need legal review; brief now says no competitor names or external problem links on the customer-facing site: re-check','Checklist 14'),
 'LR-FUNC-001': ('Blocked','Java runner code in main, javaRunner off; needs accounts stack, Lambda quota, owner yes (cost)','Checklist 8'),
 'LR-SEC-004': ('Partially implemented','Baseline 2026-12-12: LR_LOCKS_ON=false; b/i150-p-1 served 200 from learners-room.com and GitHub Pages; repo public. Local branch claude/project-thread-dfntxl: 465 premium lesson bundles + iq-prem + tony-q0..3 built into p/; /p/* TrustedKeyGroups in hosting+staging templates; premium pass Lambda (14 tests incl. signature checked by cryptography); tests/test_premium_split.py; tests/e2e/check_premium_locks.cjs (CDN refuses p/ without cookie even with page locks switched off). Not deployed: needs owner steps (infra/aws/README.md Premium lessons) and a checkout','Checklist 6'),
 'LR-SEC-002': ('Verified complete','Device profiles without passwords (Phase 1/2); in production','Checklist 5'),
 'LR2-TEST-001': ('Verified complete','CI checks green on 614d552 (run 48982571271); job timeouts in checks.yml','-'),
 'LR-ENG-001': ('Verified complete','ES modules + whole-graph SRI in production (PR 124)','-'),
}
rows = list(csv.DictReader(open(src)))
w = csv.writer(open(out, 'w', newline=''))
w.writerow(['ID','Source','Severity','Module','Classification','Evidence (2026-12-12 baseline unless dated)','Checklist item','Launch blocker','Next action'])
for r in rows:
    i = r['Finding ID']
    if not r['Severity'] and not r['Status now']:
        continue
    st = r['Status now'] or ''
    if i in OVR:
        cls, ev, ck = OVR[i]
    elif i in P3_DONE:
        cls, ev, ck = 'Verified complete', 'Phase 3 (PR 129, deploy run 48986070757 success); suites in CI on 614d552 green', 'Checklist 3'
    elif i in P4:
        cls, ev, ck = 'Missing' if 'not started' in st else 'Partially implemented', 'Audit Phase 4 (UI/UX/a11y) never started: ' + st, 'Checklist 4'
    elif 'in production' in st or 'deployed' in st or 'merged to main' in st:
        cls, ev, ck = 'Verified complete', st, '-'
    elif st.startswith('Implemented and locally verified on branch phase2b'):
        cls, ev, ck = 'Verified complete', 'Shipped in PR 124 (merged 2026-12-11), deployed 2026-12-11 20:28Z', '-'
    elif i.startswith(('All CloudFront','Own monitoring','Phase 2B mandatory 10')):
        cls, ev, ck = 'Requires approval', st, 'Checklist 11'
    elif i.startswith('Phase 2B mandatory 13'):
        cls, ev, ck = 'Partially implemented', st + ' (no load test)', 'Checklist 11'
    else:
        cls, ev, ck = 'Requires external verification', st, '-'
    sev = r['Severity'] or 'add-on'
    blocker = 'Yes' if i in ('LR-SEC-004','LR-COM-001','LR-FUNC-001','LR-SEC-003','LR-SEC-005','LR-CONTENT-001') else 'No'
    w.writerow([i, 'Final audit 2026-12-09 / Phase 2B tracker' if r['Severity'] else 'Owner add-on', sev, r['Module'] or '', cls, ev, ck, blocker, r['Remaining risk / blocker'] or ''])
NEW = [
 ('PR-SEC-001','P0','Premium content / repository','Missing','Repository sasiroyals/learnersroom is PUBLIC (API: visibility=public) so content/*.toml and built premium bundles are readable on GitHub; GitHub Pages serves b/* (fetched b/i150-p-1 200 from the github.io copy)','6','Yes','Owner approval: make repo private; move the github.io forwarding page to a separate tiny public repo first'),
 ('PR-SEC-002','P1','Delivery','Missing','main has no branch protection (API 404 "Branch not protected"); merge to main deploys production automatically','15','Yes','Owner: enable required checks + PR review on main (settings change)'),
 ('PR-AUTH-001','P0','Accounts','Blocked','Accounts stack not deployed: /config/accounts.json and /api/* return 403 AccessDenied from S3 on prod (2026-12-12)','5','Yes','Owner actions: Google OAuth client, secret, CloudShell cdk deploy, hosting stack AccountsApiDomain'),
 ('PR-COM-002','P0','Payments','Requires approval','Payment provider not chosen; card posted 2026-12-12 (recommend Paddle)','7','Yes','Build provider-agnostic entitlement + webhook after choice'),
 ('PR-PRIV-001','P1','Accounts / privacy','Partially implemented','Baseline: no deletion/export. Local: GET /v1/export + DELETE /v1/me (typed DELETE; progress + Cognito user removed; purchase record kept, marked) with moto tests and check_accounts.cjs step 12. Not deployed (accounts stack not live)','5','Yes','Deploy with the accounts stack; owner decides purchase-record retention period (legal)'),
 ('PR-SEC-003','P1','Premium content','Partially implemented','After the p/ split, public files still hold: the DSA algorithm library used by the free Playground (alDef), SD catalog summaries, I150 problem stories, challenge briefs, the SD evolution track, 4 premium interview questions in other bundles, 329 Tony passages from catalog text (tests/fixtures/premium_residue.json; test fails if this grows)','6','No','Owner decision: which of these previews stay free; move the rest to p/'),
 ('PR-COM-003','P1','Payments','Partially implemented','Page checkout (local): "Get Full Access" in the account menu and the Full Access note; server-made transaction; access only after the server record (check_accounts step 13 with a stand-in Paddle script). Not verified against real Paddle: the page Content-Security-Policy (report-only today) does not list Paddle script/frame hosts yet; Paddle domain approval for learners-room.com needed','7','Yes','Sandbox run: record the hosts Paddle.js uses, add them to the hosting CSP; owner approves domain in Paddle'),
 ('PR-OPS-001','P1','Monitoring','Partially implemented','Hosting stack (live): CloudFront 5xx alarm + monthly cost budget email. Accounts stack (code, not live): every alarm names failure + runbook section; API 5xx, p95 latency, DynamoDB throttles/errors, per-Lambda errors + throttles, payment unapplied/bad signatures (a11db44); one JSON log line per request with API Gateway request id (correlation id); runbook covers each alarm (2514656)','12','Yes','Deploy accounts stack; confirm SNS email subscription'),
 ('PR-DR-001','P1','Disaster recovery','Partially implemented','RPO/RTO defined (aws-infrastructure-review.md); PITR on in code; tools/dr/restore_test.sh rehearsed against a local DynamoDB emulator (passed, evidence/phase5); entitlement rebuild from Paddle via tools/reconcile_entitlements.py (tested). Real AWS restore test not run: accounts stack not deployed','13','Yes','After accounts stack deploy: owner go, run restore_test.sh in CloudShell'),
 ('PR-INFRA-001','P1','Infrastructure','Requires approval','Lambda concurrent executions quota may be 10 on a new account (not readable from here); throttle alarms added','11','Yes','Owner: Service Quotas -> Lambda concurrent executions us-east-1 -> request 1000'),
 ('PR-INFRA-002','P2','Infrastructure','Missing','No staging copy of the accounts stack (site staging template exists)','11','No','Deploy learnersroom-accounts-staging with Paddle sandbox before live payments'),
 ('PR-LEGAL-001','P1','Legal','Requires approval','Terms/Privacy/Refund drafts unpublished; owner name, address, jurisdiction, refund window blank','14','Yes','Owner details + lawyer review'),
 ('PR-SWEEP-001','P2','Desktop visibility','Partially implemented','Nightly full sweep red on b8669c8 (6 listed gaps: ML/NoSQL 1280, SQL, SD)','4','No','Close gaps without changing visuals'),
 ('PR-PERF-004','P2','Lesson players','Partially implemented','Next press re-measured the stage several times (forced layouts). Fixed (8137ed1): one fit per press; CPU 4x Next median DSA 96->64-72 ms, ML 80->56, LLM 88->64, SQL 112->96. New check_responsiveness.cjs (CPU 2x, median <= 100 ms) passes 24-56 ms','10','No','Verified locally; merge + deploy needed for production'),
 ('PR-PERF-005','P2','SQL','Partially implemented','Lesson after the SQL Playground froze the page ~1.1 s each time (initdb). Fixed (9ec3606): later lab engines load a wiped data-dir copy; 1.3-1.4 s -> 0.35-0.41 s, longest task <= 170 ms; check_sql step 5','10','No','Verified locally; merge + deploy needed for production'),
 ('PR-PERF-006','P2','SQL','Verified complete','First PostgreSQL start of a visit still freezes the page 1.2-2 s (PGlite on the main thread). Owner chose 2026-12-15 15:55Z: leave as is (accepted residual; no Web Worker)','10','No','None (accepted)'),
 ('PR-PERF-007','P3','Measurement','Requires approval','Field INP cannot be measured: no real-user performance data is collected','10','No','Owner decision on privacy-reviewed performance telemetry'),
 ('PR-TONY-001','P1','Tony','Requires approval','Hosted inference: none (by owner choice); on-device prototype unshipped; accuracy below target','9','No','Owner decision on model-based retrieval/judge'),
]
for n in NEW:
    w.writerow([n[0],'Production readiness 2026-12-12',n[1],n[2],n[3],n[4],'Checklist '+n[5],n[6],n[7]])
print('ok')
