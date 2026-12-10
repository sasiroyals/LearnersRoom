# Route crawl on the split site (Phase 2 B2)

`node tools/crawl_routes.cjs --workers 2` visits the 4,072 addresses the audit crawled on d0f4f8b
(`docs/product-audit/data/routes.json`) at 1440x900. It runs one page session per worker and moves by hash, as a learner clicking
through would. It runs under the live report-only content policy. The split build was at commit eed0d63 (shell + bundles, B4 headers).
Full results: project files `final-audit/phase2/crawl/crawl_1440_split.json`.

| | Audit (d0f4f8b, one-file build) | Phase 2 split |
|---|---|---|
| Routes visited | 4,072 | 4,072 (9.4 min, 2 workers) |
| Navigation errors | 2 | 0 |
| Page errors / console errors | not reported / 2 routes with a 404 | 0 / 0 |
| Failed or 4xx/5xx requests | 2 (console 404) | 0 |
| Blank pages (under 80 characters below the top bar) | not measured | 0 |
| Horizontal overflow at 1440 | 0 | 0 |
| Content-policy reports | no policy | 0 |
| Title | "Learners Room" on every route | 1,331 distinct titles; 0 generic |
| Legacy redirects | 4 | 6 (the same 4, plus `#/drills/predict` and `#/plan/week`, which open their page) |
| Routes without a visible h1 | 15 | 14 (SQL playground x6, plan views x5, practice editors x2, one drill): Phase 4 accessibility |
| Routes with more than one visible h1 | 100 SQL problem pages | 100 (the same): Phase 4 accessibility |
| Slowest route to settle | SQL, 11-24 s (6 workers on 2 cores) | SQL lesson 3.3 s (PGlite start, 2 workers on 2 busy cores) |

## Shared titles the crawl found, and what changed

At eed0d63, 3,279 routes shared a title with another route:
- 743 interview questions carried their topic's title.
- 186 SQL, NoSQL and ML practice problems carried "Practice · …".
- 1,333 lesson chapter positions (`…/<lesson>/<chapter>`) and 600 Important 150 mode routes carried their lesson's or problem's title.

Fixed after the crawl, with tests in `tests/e2e/check_titles.cjs`:
- Every interview question and every SQL, NoSQL and ML practice problem now has its own title, for example "Customers in Pune · Practice · SQL · Databases · Learners Room".
- Important 150 modes add the mode, for example "… · Solve · Important 150 · DSA".

Chapter positions keep their lesson's title on purpose: they are places in one lesson, not separate documents.

Route-level SEO stays "partially resolved". Hash addresses are one document to a search engine. The path-URL proposal is in `seo-paths.md`.
