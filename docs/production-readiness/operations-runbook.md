# Operations runbook

Every alarm emails the address in the hosting stack's `AlertEmail` (SNS topic `learnersroom-alerts`). Each section
says what the alarm means, what to look at first, and what to do. Commands run in AWS CloudShell, us-east-1.

## learnersroom-site-errors: more than 5% server errors for 10 minutes (live)

1. Open the site in a private window. If it loads, the errors may be one file or one track.
2. CloudFront → the distribution → **Monitoring**: which status codes, since when.
3. If it started with a deploy: GitHub → Actions → **deploy to AWS**, the latest run. Roll back (rollback plan) if a
   release caused it.
4. If S3 or CloudFront itself is failing: check the AWS Health Dashboard. Nothing to roll back; wait and watch.

## Monthly cost budget email (live)

1. Billing → **Cost Explorer**, group by service, this month.
2. CloudFront data growing: normal with more learners (cost model). Sudden jump: CloudFront → **Reports** → top
   referrers and URLs, in case someone hotlinks or scrapes.
3. Lambda (Java runner) high: the runner is capped at 3 runs at once; set `javaConcurrency` to 1 or switch it off
   (README).
4. Cognito high: the cost model says this is the largest line above 10,000 signed-in learners. Expected, not an
   incident.

## API errors: ApiErrors / Api5xx / ApiLatency / PremiumErrors / PayErrors (when the accounts stack is live)

Every request writes one JSON log line: `{"req": <API Gateway request id>, "fn", "route", "status", "ms"}` (and
`"error": <type>` when it failed). A learner's browser sees the same id in the `apigw-requestid` response header, so
one complaint can be traced to one line. CloudWatch Logs Insights on the function's log group:
`fields @timestamp, req, route, status, ms, error | filter status >= 500 | sort @timestamp desc | limit 50`.

1. CloudWatch → Log groups → `ApiLogs`: the newest errors.
2. A throttled table or a quota: Service Quotas → Lambda concurrent executions.
3. Learners keep working: progress waits in the browser and saves when the API is back (`Auth.sync` "offline").

## PayUnapplied: a payment could not be matched (when payments are on)

Someone may have paid and not received Full Access. Act the same day.

1. CloudWatch → `PayLogs`: the `unknown_transaction` or `wrong_items` line gives the `txn_` id (no personal data in
   logs).
2. Paddle dashboard → Transactions → that id: the customer's email and what they bought.
3. If they bought Full Access through a checkout the site did not create: ask them (from Paddle's dashboard) which
   Google account they use, then grant by hand:

   ```bash
   aws dynamodb put-item --table-name <TableName output> --item '{"pk":{"S":"USER#<their sub>"},"sk":{"S":"ENT#full_access"},"level":{"S":"full"},"since":{"N":"'$(date +%s000)'"},"source":{"S":"<txn id>"}}'
   ```

   Their `sub` is in Cognito → user pool → Users (search by email). Or refund them in Paddle.
4. `wrong_items` means a transaction with another price or quantity: check Paddle for discounts or prices you did not
   create.

## PayBadSignatures: webhooks with a wrong signature

1. If you just rotated the webhook secret in Paddle: update the `learnersroom/paddle` secret's `webhook_secret`. The
   function reads it on a cold start; to force it, redeploy the stack or update the function's description.
2. Otherwise someone is sending forged events. They are refused and change nothing. Paddle's real events keep
   arriving; check Paddle → Notifications → the destination's delivery log for failures.

## PremiumErrors: the Full Access pass fails (when premium locks are on)

Members cannot open premium lessons. Most likely the signing secret or key id is wrong.

1. CloudWatch → `PremiumLogs`.
2. Compare the secret's `key_id` with the hosting stack output `PremiumKeyId`.
3. Fast relief: switch the locks off (rollback plan, "Premium locks"). Nothing is lost.

## A learner says they paid but has no access

Same as PayUnapplied steps 1 to 3, starting from the email they give you (Paddle → Customers).

## A learner asks for a refund

Refund in Paddle (full). The webhook removes Full Access within a minute; their premium pass expires within the hour.
Their progress stays.

## Database: TableThrottles / TableErrors

1. On-demand tables throttle only on a sudden jump above twice the previous peak, or on one very hot key. Logs Insights
   on `ApiLogs` for the routes with errors; a single learner hammering one route is the usual hot key (the per-learner
   rate counters should stop it; check `RATE#` items).
2. `TableErrors` (DynamoDB system errors) are AWS-side: check the AWS Health Dashboard. Learners' progress waits in
   the browser; purchases are retried by Paddle.

## Quotas: ApiThrottles / PayThrottles / PremiumThrottles / JavaThrottles

A Lambda reached its concurrency limit. Service Quotas → AWS Lambda → Concurrent executions (us-east-1): request
1,000 if it is still 10 (new accounts). Java has its own reserved limit (`javaConcurrency` in cdk.json).

## Lost or late payment webhooks: reconciliation

Run weekly, and after any payment incident (CloudShell, with the stack's TableName output):
`python3 tools/reconcile_entitlements.py --table <TableName> --paddle-env production --secret learnersroom/paddle`
It lists `missing_access` (paid, no access: fix with `--apply`, which only adds those), `unknown_transaction`,
`access_without_payment` and `refunded_with_access` (decide by hand; the tool never removes access).

## Disaster recovery

- **Restore test** (before launch, then every 3 months): `bash tools/dr/restore_test.sh <TableName>`. Restores into a
  separate table, compares, records the time, deletes the copy. Keep the JSON it writes with the release records.
- **Table damaged or deleted rows:** restore to the minute before the damage
  (`aws dynamodb restore-table-to-point-in-time --source-table-name <T> --target-table-name <T>-restored
  --restore-date-time <UTC>`), check it with the restore script's counts, then set the stack's table to the restored
  one (CDK change + deploy) or copy the lost items back. Then run the reconciliation above.
- **Sign-in pool lost:** redeploy the stack (new pool, new account ids). For each Paddle transaction, find the
  customer email in Paddle, ask the learner to sign in once, take their new account id from the table (`USER#<id>`),
  and grant with the reconciliation tool. Progress tied to the old id can be moved by copying its `PROG#` items.
- **Site broken:** rollback plan, "Site release".

## Rotating secrets

- **Paddle webhook secret:** Paddle → Notifications → the destination → rotate. Paddle signs with both secrets for a
  while; put the new one in `learnersroom/paddle` (`webhook_secret`) during that window. No downtime.
- **Paddle API key / client token:** create the new one in Paddle, update the secret, then revoke the old one.
- **Google client secret:** add a new secret in Google Cloud, update `learnersroom/google-oauth`, redeploy the
  accounts stack, then delete the old one in Google.
- **Premium signing key:** add the new public key to the hosting stack's key group next to the old one, switch the
  secret to the new private key, and remove the old public key after an hour (passes last one hour).
