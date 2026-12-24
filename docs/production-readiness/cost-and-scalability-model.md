# Cost and scalability model

**These are modelled numbers, not measurements.** Production has no accounts or API yet, so there is no real usage to
read. The assumptions are listed so they can be replaced with CloudFront and CloudWatch figures one month after
launch. Prices are AWS list prices for us-east-1, read on 11 to 12 Dec 2026:
[CloudFront](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go),
[Cognito](https://aws.amazon.com/cognito/pricing/),
[DynamoDB on-demand](https://aws.amazon.com/dynamodb/pricing/on-demand),
[API Gateway](https://aws.amazon.com/api-gateway/pricing/), Lambda arm64 $0.20 per million requests and
$0.0000133334 per GB-second.

## Assumptions per monthly active learner

| Item | Assumed | Basis |
|---|---|---|
| Bytes from CloudFront | 20 MB | Phase 1 measured a cold first visit at 2.78 MB compressed; about 10 visits a month with half the files cached |
| Requests to CloudFront | 500 | bundle files per visit, cached ones skipped |
| API requests | 300 | progress saves (at most one every 2 s while working), loads, premium pass renewals every 50 min |
| DynamoDB writes | 1,000 write units | each save writes several progress items |
| Signed in (Cognito MAU) | every active learner | upper bound: guests cost nothing |
| Python and SQL runs | $0 | run in the learner's browser |
| Java runs | 0 by default | the runner is off; README: about $1 to $1.50 per 10,000 runs, capped near $260 a month |

## Monthly cost

| Learners a month | CloudFront data | CloudFront requests | Cognito | API Gateway | Lambda | DynamoDB | Secrets (4) | **Total** |
|---|---|---|---|---|---|---|---|---|
| 1,000 | $0 (20 GB, free tier 1 TB) | $0 (0.5 M, free 10 M) | $0 | $0.30 | $0 | $0.63 | $1.60 | **about $3** |
| 10,000 | $0 (200 GB) | $0 (5 M) | $0 (free 10,000) | $3 | about $0.40 | $6.25 | $1.60 | **about $11** |
| 100,000 | about $85 (2 TB: 1 TB over the free tier) | about $40 (50 M) | about $495 (90,000 over the free tier at $0.0055) | $30 | about $6 | $62.50 | $1.60 | **about $720** |

Paddle's fee is per sale (5% + $0.50, about $2.00 on $29.99) and is not in the table. At 100,000 learners the bill is
covered by about 26 sales a month.

**The biggest line at scale is Cognito**, and it counts only learners who sign in. Guests (who keep progress in the
browser) cost almost nothing.

## Scalability

- Static files: CloudFront and S3 scale without changes. One cached copy of each premium file serves every member.
- API: HTTP API stage throttle 50 requests a second (burst 100) caps cost. At 100,000 learners the average is about
  12 requests a second, with peaks maybe 5 to 10 times that, so **raise the throttle to about 200 before passing
  roughly 30,000 active learners**. Per-learner limits stay.
- Lambda: account concurrency (10 on a new account) must be raised before launch. The quota request in the README
  (to 1,000) covers this.
- DynamoDB on-demand: no capacity planning; each learner is one partition.

## What was not done

No load test against production (the brief forbids it). A load test belongs on staging, with your approval, once it
exists.
