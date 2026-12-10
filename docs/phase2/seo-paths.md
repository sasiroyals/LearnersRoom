# Crawlable path addresses (Phase 2 B6 proposal, not built: waits for the owner)

## Where things stand

Every page now sets its own title and description, and the site has `robots.txt` and a sitemap (LR-SEO-001,
`check_titles`, `test_seo`). Each lesson, problem and question has a distinct title (route crawl: 1,331 distinct titles
plus the questions and problems fixed after it).

That still does not make lessons findable in search. Pages live after `#` (`/#/dsa/learn/binary-search`). The part after
`#` never reaches the server, and search engines treat every such address as the same document: `/`. That is why
the sitemap lists only `/` and why route-level SEO stays "partially resolved".

## Proposal

**1. Path addresses.** `https://learners-room.com/dsa/learn/binary-search` becomes the canonical address. The
`#/...` form keeps working forever: the router reads both and writes the path form.

**2. CDN rewrite.** The existing viewer-request function maps any path that is not a file (no extension, not
`/b/`, `/assets/`, `/api/`, `/config/`) to `/index.html`.
- Today: 0 extra cost. A CloudFront Function runs on every request already: 2 million free per month, then $0.10 per million.
- S3 errors are no longer turned into the page, so a typo address can answer 404 with the site's "not found" view.

**3. Pre-rendered metadata per address.** A crawler that does not run JavaScript must still see the right title,
description, canonical link and a short summary.
- `build.py` writes one small HTML file per lesson, problem and question (`/dsa/learn/binary-search/index.html`).
  Each holds the shell page with the title, description, `<link rel="canonical">` and the lesson's one-paragraph idea, server-side.
- About 2,900 files of about 3 KB each beside the shell (the shell code and bundles stay shared and cached).
- The sitemap lists them. The function serves the file when it exists, else `/index.html`.

**4. Migration.**
- Old `#/` links keep working.
- The page rewrites them to the path form with `history.replaceState`, with no reload and no lost progress, because progress keys are ids, not addresses.
- The canonical link stops `/` and `/#/x` from competing.
- The GitHub Pages redirect (PR #64) keeps its `#` hand-over.

## Cost and risk

| | |
|---|---|
| AWS cost | about $0: one more function branch; about 9 MB more in S3 (cents a month) |
| Build | +2 to 3 s; files are content-derived, so unchanged pages keep their ETags |
| Risk | a wrong rewrite could hide a real 404 or serve the page for a missing file. Mitigated by an explicit extension/prefix list, the route crawl on path addresses, and the post-deploy smoke check. |
| Effort | about 2 days: router, function, build step, crawl and tests |
| Content exposure | the pre-rendered summary is text the lesson already shows publicly. For future premium content (LR-SEC-004), premium items would pre-render only the title and description, never the body. |

## What it would take to call route-level SEO resolved

- Path addresses live.
- The sitemap listing them.
- Search Console showing them indexed. That needs the owner's Google account, and verifying it is a separate step.

Until then, LR-SEO-001 stays "partially resolved".
