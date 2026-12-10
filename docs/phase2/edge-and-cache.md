# Edge locations and caching (Phase 2 B8)

Status: the owner chose **all edge locations** (decision card, 2026-12-10). The edge set is a parameter,
`EdgeLocations`, in `infra/aws/learnersroom-hosting.yaml`; its default is now `PriceClass_All`. Nothing changes on the
live site until the owner updates the hosting stack with this template (infra/aws/README.md); `PriceClass_200` stays
allowed as the way back.

## Caching (the B1 plan, now in place)

| What | Name | Cache-Control | Why |
|---|---|---|---|
| The page (`index.html`) | fixed | `no-cache` | Browsers check it on every visit (a 304 when unchanged), so a deploy reaches everyone at once. |
| Shell and track bundles (`b/<name>.<hash>.js`) | content hash | `public, max-age=31536000, immutable` | A new version is a new name. After a deploy, only changed bundles download; unchanged tracks stay cached (tested by `tests/test_bundles.py`). |
| Vendor runtimes (`assets/vendor/<lib>-<version>/`) | version in folder | same, a year, immutable | PGlite, Skulpt and Pyodide download once per browser per version. |
| Other assets | fixed | one day | Icons and licence texts. |

CloudFront uses Managed-CachingOptimized, which honours these headers and keys the cache on the compression a
browser accepts (Brotli/gzip/none, tested in `check_decoding`). Old bundles stay on the bucket for 30 days and the last
3 deploys (owner's choice), so a tab opened before a deploy keeps working. `tests/test_hosting.py` checks the headers.

## Edge locations: what PriceClass_200 leaves out

Source: [CloudFront pay-as-you-go pricing](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go), read 2026-12-10.

| Price class | Serves from edges in |
|---|---|
| 100 | US, Mexico, Canada; Europe, Israel, Türkiye |
| **200 (today)** | the above, plus South Africa, Kenya, Nigeria, Egypt, Middle East; Japan; Hong Kong, Indonesia, Philippines, Singapore, South Korea, Taiwan, Thailand, Malaysia, Vietnam; India |
| All | the above, plus **South America** and **Australia and New Zealand** |

A visitor in an excluded region is still served, from the nearest included edge. Australian and New Zealand
learners are typically served from Singapore or Japan, and South American learners from the US. That costs a long
round trip on every uncached request: the page check on each visit, then each bundle on a first visit.

Pakistan is not named in CloudFront's price list. We found no public confirmation of a CloudFront edge inside Pakistan
(third-party PoP lists show other CDNs in Karachi, Lahore and Islamabad). Pakistani visitors are therefore served from
nearby Middle East or India edges, which PriceClass_200 already includes. Switching to All changes nothing for them.

## Cost per GB after the free tier (first 10 TB per month, US dollars, list prices 2026-12-10)

| Region | Data out per GB | HTTPS per 10,000 | In PriceClass_200? |
|---|---|---|---|
| United States, Mexico, Canada | 0.085 | 0.0100 | yes |
| Europe, Israel, Türkiye | 0.085 | 0.0120 | yes |
| India | 0.109 | 0.0120 | yes |
| South Africa, Kenya, Nigeria, Egypt, Middle East | 0.110 | 0.0120 | yes |
| Japan | 0.114 | 0.0120 | yes |
| Hong Kong, Indonesia, Philippines, Singapore, South Korea, Taiwan, Thailand, Malaysia, Vietnam | 0.120 | 0.0120 | yes |
| **South America** | **0.110** | **0.0220** | no |
| **Australia and New Zealand** | **0.114** | **0.0125** | no |

Always free every month: 1 TB out, 10 million requests, 2 million CloudFront Function runs.

## What switching to all edges would cost (modelled, not measured)

Bytes per learner session use the Phase 2 numbers. A first visit to Home plus one track is about 0.6 to 0.9 MB
compressed. A returning visit is a few KB (the page check) plus any changed bundles. Pyodide (about 4.7 MB) downloads
once per browser, and only for learners who run the Important 150 judge. A month is modelled at 1.5 MB per session
on average.

| Learners (20 sessions each a month) | Total out | Share from South America + AU/NZ (assumed 10%) | Extra cost of All vs 200 |
|---|---|---|---|
| 1,000 | 30 GB | 3 GB | $0 (inside the free terabyte) |
| 10,000 | 300 GB | 30 GB | $0 (inside the free terabyte) |
| 100,000 | 3 TB | 300 GB | at most about $9 a month: 300 GB × (0.114 − 0.085), and less where those learners were already served from Asian edges at 0.114 to 0.120 |
| 1,000,000 | 30 TB | 3 TB | at most about $90 a month; above 10 TB the per-GB prices fall in every region |

The first-day saving for those learners is latency, not money. Lab numbers cannot measure that from here. The way to
know is real-visitor timings by country (B5, prepared and switched off) before and after the switch.

## Recommendation

Recommended and chosen: `PriceClass_All`. At today's traffic the cost is nil (inside the free terabyte), and
learners in Australia, New Zealand and South America get a nearby edge. Real-visitor timings by country (B5, off)
would show the gain once monitoring is approved.
