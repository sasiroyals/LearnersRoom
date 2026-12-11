# Cost and scale after the Phase 2B chunking (mandatory addition 13)

The Phase 2 model (`docs/phase2/scalability.md`, `tools/scale_model.py`) still holds. The new chunk layout changes
two of its inputs. The model now uses measured values for them; `python3 tools/scale_model.py --release p2` prints the
old assumptions next to the new ones.

## What changed (measured, phone profile)

| Per session | Phase 2 model | Phase 2 measured (6ddb9ca) | Phase 2B measured |
|---|---|---|---|
| Cold: Home + first track, transfer | 0.90 MB (assumed) | 268 KB + 315 KB = 0.58 MB | 247 KB + 252 KB = 0.50 MB |
| Cold: requests | 18 (assumed) | 5 + about 4 | 5 + about 24 |
| Returning: transfer / requests | 0.06 MB / 4 | — | 0.08 MB / 8 (assumed: index check plus about 4 lessons not opened before) |

Sources: `tools/nav_timings.cjs` (nav0 = 6ddb9ca, nav7 = ae52468, 15 tracks, median of 5), Lighthouse network
requests (lh0, lh4, lh5).

- Requests per cold track page rose from about 9 to about 28, because each lesson is its own bundle and its chunks are
  fetched and verified separately.
- Bytes fell 3 to 38% per page.
- A deploy that changes one lesson now invalidates only that lesson's bundle. Before, it invalidated the whole track bundle (300 to 640 KB), so returning learners re-download less after each release.

## Cost

Prices: CloudFront pay-as-you-go, read 2026-12-11
([pricing](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/)):
- US/Canada: first 1 TB free, then $0.085 per GB
- India: $0.109 per GB
- HTTPS: $0.0100 per 10,000 requests (US), $0.0120 (India)
- first 10 million requests a month free

| Registered (10% daily active) | CDN out / month, P2 → P2B | CDN requests / month, P2 → P2B | Site cost / month, P2 → P2B |
|---|---|---|---|
| 10,000 | 16 → 14 GB | 0.24 M → 0.45 M | $0.05 → $0.05 |
| 100,000 | 163 → 140 GB | 2.4 M → 4.5 M | $0.05 → $0.05 |
| 1,000,000 | 1,628 → 1,403 GB | 24 M → 45 M | $76 → $76 |
| 10,000,000 | 16,277 → 14,027 GB | 245 M → 446 M | $1,774 → $1,772 |

At every scale, the extra requests cost about what the saved bytes save. The free tier's 10 M requests are now reached at about 220,000 registered learners (Phase 2 model: about 410,000); the
free terabyte at about 730,000 (Phase 2 model: about 630,000). In between, the requests above the free 10 M cost
cents to a few dollars a month. Above that, the bill is the same within $2 a month.

## Latency, networks and devices

- **More requests per page.** They ride one HTTP/2 connection and are fetched in parallel by the loader. The phone
  first-switch measurements (1.6 Mbps, 150 ms RTT) improved on every track: the slowest went from 3.92 s to 2.52 s. So
  the extra round trips did not cost more than the saved bytes on a slow, far link.
- **Low-memory devices.** The 60-minute session test shows no growth in heap, DOM, listeners, workers or WebAssembly
  memory (`check_long_session.cjs`). The SQL engine (about 190 MB) is the largest single allocation, as in Phase 2.
- **Runtime assets** (Skulpt, Pyodide, PGlite) are unchanged in size and are fetched only when used.

## Not claimed

- No load test was run against production (not approved).
- The model is a model. "Supports N learners" means the CDN and the (future) API have the modelled headroom. It does not mean the claim was measured.
