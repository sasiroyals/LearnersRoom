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

## ApiErrors / Api5xx: account API failing (when the accounts stack is live)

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
