# Architecture notes
## Current (verified from repo + production)
- Static: one S3 object index.html (12.3 MB, inline JS+CSS+content) behind CloudFront (PriceClass_200, HTTP/2+3, OAC, managed security headers policy, Managed-CachingOptimized, Compress on but ineffective above 10 MB), us-east-1 stack; assets/ (PGlite 15.8 MB) cached 1 day; third-party: cdn.jsdelivr.net (Skulpt 1.2.0, Pyodide 0.29.5, no SRI), Google Fonts.
- Accounts backend defined in infra/cdk (NOT live: /config/accounts.json 403): Cognito user pool (Lite plan, Google sign-in via PreSignUp trigger, deletion protection, access token 1 h, refresh 90 d), API Gateway HTTP API with JWT authorizer (CORS = site origin, stage throttle 50 rps / burst 100), Python 3.13 ARM Lambda 256 MB 10 s, DynamoDB single table on-demand (pk USER#sub, sk PROG#key / ENT#full_access), PITR on, RETAIN; Java runner: container Lambda x86 2 GB 30 s, reserved concurrency 3, private subnets without NAT; SNS alarms. Single region us-east-1.
- All learning (Python via Skulpt/Pyodide, SQL via PGlite, simulations, Tony, interview scoring) runs in the browser => per-user server cost is near zero and the app already "scales" for anonymous use; the only server workloads are sync and Java.
## Capacity limits found in the current definition (under the model assumptions in tools/cost.py)
- Stage throttle 50 rps: peak API rate = DAU x 25 req/day x 6 (peak factor) / 86,400 -> 50 rps is reached at about 28,800 DAU = about 288,000 registered users.
- Java runner reserved concurrency 3: with 20% of DAU running Java 10 times a day at about 3 s per run and a 6x peak, 3 concurrent runs are reached at about 7,200 DAU = about 72,000 registered users.
- Cognito Lite does not support multi-Region replication (needs Essentials/Plus + multi-Region KMS key + custom domain).
- PriceClass_200 excludes Australia/NZ and South America edge locations.
## Cost model (data/cost_model.json; assumptions explicit; prices from AWS pages 2026-12-08). Monthly USD:
registered | today (static only, uncompressed) | stage 1 (compressed + accounts us-east-1, Lite) | stage 2 (split bundles, 2 regions, Essentials+replica) | stage 3 (3 regions)
100        | 0 | 0.09 | 0.30 | 0.33
1,000      | 0 | 0.86 | 2.97 | 3.29
10,000     | 0 (298 GB, inside the 1 TB free tier) | 8.57 | 29.72 | 32.87
100,000    | 199 (2.98 TB) | 252 (0.90 TB) | 748 | 780
1,000,000  | 2,950 (29.8 TB) | 3,861 (9.0 TB) | 8,932 (1.2 TB) | 9,247
10,000,000 | 30,541 (298 TB) | 40,206 (90 TB) | 91,772 (11.7 TB) | 94,922
- Dominant cost at scale is Cognito (Essentials $0.015/MAU + $0.0045/MAU replication = $7,650/month at 400k MAU; Lite would be $2,145). A third DynamoDB region adds only about $225 per million registered users. CDN transfer drops 25x from today's uncompressed page to split bundles.
- Excluded (not re-verified today): Route 53 zones/queries/health checks, CloudWatch logs and alarms, KMS, WAF, ACM, S3 storage/requests, data transfer between regions for non-DynamoDB traffic, payment provider fees, email.
## Sync semantics today (handler.py + 10-auth.js)
- PUT /v1/progress: unconditional batch put per key {pk USER#sub, sk PROG#key, v, t=server ms}; up to 400 items x 380 KB per call. GET: Query of the whole PROG# partition, filtered by t > since in code (reads everything each pull). First sign-in merges local and remote in the client (lists joined, records merged, larger number kept; drafts keep the account copy). After that: per-key last writer wins between devices; "a key changed here and not yet saved keeps this device's value".
- Several keys are whole JSON documents (lr.plan, lr.tony.chats, lr.build designs, quiz logs) => concurrent edits on two devices overwrite each other already in one region; multi-Region eventual consistency (last writer wins per item) widens the window.
- Entitlement: ENT#full_access read with ConsistentRead=True (single region).
