# Path addresses with a pre-rendered first response (proposal, not built)

Phase 2B, plan step 9. This updates the Phase 2 proposal (`docs/phase2/seo-paths.md`). That proposal still stands.
Phase 2B adds a second reason for it: the phone LCP budget.

## Why speed now depends on it

Measured with Lighthouse 13.7, mobile profile, median of 5 (`final-audit/phase2b/perf/`):

- After Phase 2B, every page scores 70 or more.
- LCP is still 3.6 to 4.7 s on every lesson page. The budget is ≤ 2.5 s (LR-PERF-001).

The System Design lesson (`/#/system-design/url-shortener`, run lh4) shows why.

**The LCP element.** It is the lesson's summary paragraph (`p.sd-sum`). It lives in the lesson's data, so the page can
draw it only after the shell and the lesson's chunks have arrived:
- `index.html`: 127 KB compressed, including the inline CSS
- shell: 72 KB
- SD chunks and the lesson bundle: about 210 KB

**The first paint.** First contentful paint is 1.86 s: the header and the page frame. LCP comes at 4.26 s, once the
lesson text exists.

**The cause is the address.** Everything after `#` stays in the browser, so the first response from the CDN cannot
contain the lesson. Smaller bundles shorten the wait but cannot remove it. On the simulated 1.6 Mbps, 150 ms phone
link, the bytes before the lesson text add up to more than 2.5 s.

## Proposal

1. **Path addresses**, as in the Phase 2 proposal.
   - `https://learners-room.com/system-design/url-shortener` is canonical.
   - `#/` links keep working and are rewritten without a reload.
   - Progress keys are ids, so they do not change. Proven by `check_releases.cjs`: no stored key depends on the address.
2. **One small HTML file per public lesson, problem and question**, written by `build.py`. It is the shell page plus,
   server-side:
   - the title, description and canonical link
   - the lesson's heading and summary paragraph, in the same markup the page later draws, so there is no layout shift
   - `<link rel="modulepreload">` of nothing new: the loader still verifies every chunk (SRI design unchanged)

   With that file, the LCP element is in the first response, and LCP should fall to about FCP: 1.9 to 2.2 s on the
   same profile. **This is an estimate, not a measurement.** It must be measured on staging before the budget is called met.
3. **CloudFront function** maps a path without a file extension to its pre-rendered file when it exists, else to
   `/index.html`. One more branch in the existing viewer-request function, which already runs on every request.
4. **Premium items** (when payments go live) pre-render the title and description only, never the body.

## What it changes

| | |
|---|---|
| Learner-visible | the lesson heading and summary appear about 2 s sooner on a phone; the address bar shows a normal path |
| Search | each public lesson becomes its own document (LR-SEO-001 can close once Search Console shows them indexed) |
| Files | about 2,900 files of about 3 to 4 KB (about 10 MB in S3, cents a month) |
| CDN cost | none measurable: same number of requests per visit (the HTML file replaces `index.html`) |
| Build | +3 s |
| Risk | a wrong rewrite could hide a real 404. Mitigation: explicit prefix/extension list, a route crawl on path addresses, the post-deploy smoke |
| Rollback | the function branch and the files can stay. Reverting the router only stops writing path addresses; both forms keep working |
| Effort | about 3 days: router, build step, function, crawl, tests, LCP measurement on staging |

## Needs

- The owner's yes: path addresses change every public URL.
- A hosting stack update: the function branch. That is infrastructure.
