# Learners Room on AWS — Phase 0 (hosting only)

This puts the same site that GitHub Pages serves onto AWS:

```
GitHub (push to main) ──OIDC──▶ GitHub Actions ──▶ S3 bucket (private) ──▶ CloudFront (HTTPS, worldwide) ──▶ students
                                                                                  │
                                                         CloudWatch alarm + monthly cost alert ──▶ your email
```

* `learnersroom-hosting.yaml` — one CloudFormation template. It creates the private bucket, the CloudFront
  address, an error alarm, a monthly cost alert, and a deploy role that **only** GitHub Actions runs on the
  `main` branch of `sasiroyals/LearnersRoom` can use. No AWS keys are created or stored anywhere.
* `../../.github/workflows/deploy-aws.yml` — on every push to `main`, uploads `index.html` and `assets/`,
  refreshes CloudFront, then checks that the live page is byte-for-byte this commit's `index.html`.
  It is skipped (not failed) until you finish step 4 below.

Nothing here takes payments, creates user accounts, or runs servers. GitHub Pages keeps running unchanged.

## One-time setup (about 15 minutes, all clicks)

**1. Sign in to AWS.** Go to <https://console.aws.amazon.com/>. If you sign in as the root user (your email),
please turn on MFA first: top-right account name → *Security credentials* → *Assign MFA device*.
Never paste passwords or access keys into chat or into GitHub; this setup does not need any.

**2. Pick the region.** Top-right, next to your account name, choose **US East (N. Virginia) us-east-1**.
(The template refuses any other region. Students everywhere are still served from the nearest CloudFront location.)

**3. Create the stack.**
1. Download the template: open
   [learnersroom-hosting.yaml](https://raw.githubusercontent.com/sasiroyals/LearnersRoom/main/infra/aws/learnersroom-hosting.yaml)
   and save it (Ctrl+S / Cmd+S) as `learnersroom-hosting.yaml`.
2. In the AWS search bar type **CloudFormation** and open it → **Create stack** → **With new resources (standard)**.
3. *Choose an existing template* → **Upload a template file** → choose the file → **Next**.
4. **Stack name:** `learnersroom-hosting` (exactly this; the deploy looks for this name).
5. **AlertEmail:** your email. Leave the other fields as they are → **Next**.
   (If CloudFormation later says the GitHub identity provider *already exists*, delete the failed stack and
   create it again with **CreateGitHubOidcProvider = no**.)
6. On *Configure stack options* change nothing → **Next**.
7. At the bottom tick **"I acknowledge that AWS CloudFormation might create IAM resources with custom names"** → **Submit**.
8. Wait until the status says **CREATE_COMPLETE** (CloudFront takes about 5–10 minutes).
9. Check your inbox for **"AWS Notification - Subscription Confirmation"** and click *Confirm subscription*,
   so the error alarm can reach you.

**4. Let GitHub deploy.**
1. In the stack, open the **Outputs** tab and copy the **DeployRoleArn** value
   (looks like `arn:aws:iam::123456789012:role/learnersroom-github-deploy`).
2. On GitHub open the repository → **Settings** → **Secrets and variables** → **Actions** → **Variables** tab →
   **New repository variable**.
   Name: `AWS_DEPLOY_ROLE_ARN` · Value: the ARN you copied → **Add variable**.
   (This is a variable, not a secret: the ARN is only a name. It does not grant anything to anyone but this repository's `main` branch.)

**5. First deploy.** GitHub → **Actions** → **deploy to AWS** → **Run workflow** → **Run workflow**.
When it turns green, the run's summary shows the live address, the same as **SiteURL** in the stack outputs
(`https://<something>.cloudfront.net`). From now on every merge to `main` deploys automatically.

## Good to know

* **Progress does not jump between addresses.** Accounts are browser-only today, so progress saved on
  `sasiroyals.github.io` is not visible on the CloudFront address (browsers keep each address separate).
  Use **Save progress file** on the old address and **Load progress file** on the new one.
* **Roll back a bad deploy:** revert the commit on `main`; the deploy runs again. The bucket also keeps old file
  versions for 30 days.
* **Turn it all off:** CloudFormation → `learnersroom-hosting` → **Delete**. The bucket is kept on purpose so nothing
  is lost; empty and delete it in S3 afterwards if you want it gone.

## Your own domain (learners-room.com)

**A. Buy it (you pay AWS directly; about $16 a year for .com).**
1. AWS search bar → **Route 53** → left menu **Registered domains** → **Register domains**.
2. Search `learners-room.com` → **Select** → **Proceed to checkout**. Duration 1 year; leave **Auto-renew** on → **Next**.
3. Fill in the contact details. Keep **Privacy protection** on (hides your address from the public lookup) → **Next** → accept the terms → **Submit**.
4. AWS emails a link to confirm your email address; click it, or the domain is suspended after 15 days.
5. Wait for **Requests** to say *Successful* (usually 15 minutes, sometimes a few hours). Route 53 creates a **Hosted zone**
   for the domain by itself ($0.50 a month).

**B. Point it at the site.**
1. Route 53 → **Hosted zones** → `learners-room.com` → copy the **Hosted zone ID** (starts with `Z`).
2. CloudFormation → `learnersroom-hosting` → **Update** → **Use existing template** (or upload the newest file if the template changed) → **Next**.
3. Set **DomainName** = `learners-room.com` and **HostedZoneId** = the ID → **Next** → **Next** → tick the IAM box → **Submit**.
4. This takes 5–30 minutes: AWS issues a free HTTPS certificate for `learners-room.com` and `www.learners-room.com`,
   attaches both names to CloudFront, and adds the DNS records. `www.` always forwards to `learners-room.com`.
5. When it says **UPDATE_COMPLETE**, open <https://learners-room.com>. The cloudfront.net address keeps working too.

## Updating the stack after the template changes

CloudFormation → `learnersroom-hosting` → **Update** (*Update stack → Make a direct update*) → **Replace existing template**
→ **Upload a template file** → choose the new `learnersroom-hosting.yaml` → **Next** → leave the values as they are → **Next** →
**Next** → tick the IAM box → **Submit**. Wait for **UPDATE_COMPLETE**.

**"Not authorized to perform sts:AssumeRoleWithWebIdentity"** in the deploy means the role does not recognise the
GitHub token. Repositories created after 15 July 2026 identify themselves as
`repo:owner@ownerId/name@repoId:...` instead of `repo:owner/name:...`
([GitHub changelog](https://github.blog/changelog/2026-04-23-immutable-subject-claims-for-github-actions-oidc-tokens)).
The template accepts both; if the repository is ever renamed or moved, update `GitHubRepository` and
`GitHubRepositoryImmutable` (ids from `https://api.github.com/repos/<owner>/<name>`).

## What it costs

Checked against AWS pricing in December 2026. CloudFront's always-free allowance is **1 TB of data and
10 million requests every month**, on any account, new or old.

| Piece | Price | Learners Room today |
|---|---|---|
| CloudFront | first 1 TB + 10 M requests / month free; then about $0.085–$0.11 per GB (US/Europe/India) | `index.html` is 6.4 MB, about 1.7 MB after compression, so roughly 600,000 page loads a month before any charge |
| S3 | $0.023 per GB-month + about $0.005 per 1,000 uploads | under 10 MB stored, about 10 uploads per deploy: under $0.01 |
| CloudWatch alarm | first 10 alarms free | 1 alarm: $0 |
| SNS email | first 1,000 emails free | $0 |
| AWS Budgets | first 2 budgets free | 1 budget: $0 |
| Domain (only if added) | `.com` about $16 a year at Route 53 | paid once a year |
| Route 53 hosted zone (only with a domain) | $0.50 a month; lookups that point at CloudFront are free | $0.50 |
| HTTPS certificate (ACM) | free for CloudFront | $0 |
| CloudFront refresh (invalidation) | first 1,000 paths a month free | 1 path (`/*`) per deploy: $0 |

**Expected bill: $0 a month at today's traffic**, and a few cents at most. The budget alert emails you if the month
is forecast to pass **$5** (change `MonthlyBudgetUSD` to adjust).
