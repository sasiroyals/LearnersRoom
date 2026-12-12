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
(`https://learners-room.com` once the domain below is set; `https://<something>.cloudfront.net` before that).
From now on every merge to `main` deploys automatically.

## Good to know

* **One address.** Browsers keep saved progress per address. The old GitHub Pages address carries a learner's
  progress to `learners-room.com` when it forwards them. The `cloudfront.net` name forwards at the edge and does not
  carry progress; it was only public for about an hour on 2026-12-05, before the domain existed.
  **Save progress file** / **Load progress file** still move progress by hand.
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
5. When it says **UPDATE_COMPLETE**, open <https://learners-room.com>. From then on it is the only address:
   `www.learners-room.com` and the `<something>.cloudfront.net` name answer with a permanent redirect (301) to it,
   and the old GitHub Pages address forwards there too (with the learner's progress; see the first script in `src/index.html`).
   Keep GitHub Pages switched on: it is what does that forwarding.

## Updating the stack after the template changes

CloudFormation → `learnersroom-hosting` → **Update** (*Update stack → Make a direct update*) → **Replace existing template**
→ **Upload a template file** → choose the new `learnersroom-hosting.yaml` → **Next** → leave the values as they are → **Next** →
**Next** → tick the IAM box → **Submit**. Wait for **UPDATE_COMPLETE**.

**December 2026 update (compressed page).** The page is now over 10 MB, which is more than CloudFront compresses
on its own, so visitors were downloading 12.3 MB. The deploy now uploads Brotli and gzip copies (`index.html.br`,
`index.html.gz`, and the same for PGlite's `pglite.data`), and the template's existing viewer-request function
sends each browser the copy it accepts (about 2.7 MB instead of 12.3 MB). Updating the stack as above switches it on;
the function keeps its name, so nothing is replaced. Until then the deploy shows a warning and the site works as
before. After the update, the next deploy checks that `/` arrives as Brotli and under 2.9 MB.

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

## Sign in with Google (Phase 1: accounts)

Learners press **Continue with Google**, pick their Google account on Google's own page, and come back signed in.
Their progress is then saved to their account and follows them to every device. The first time someone signs in
on a browser, whatever progress that browser already has moves into their account.

```
learner ─▶ learners-room.com ─"Continue with Google"─▶ auth.learners-room.com (Amazon Cognito) ─▶ Google's sign-in page
              ▲                                                                                      │
              └──────────────────────────── back with a one-time code ───────────────────────────────┘
learners-room.com ─(signed-in token)─▶ API Gateway ─▶ Python Lambda ─▶ DynamoDB (each learner's progress)
```

The backend is a CDK app in [`infra/cdk`](../cdk). Learners Room never sees a Google password, and the Google
client secret is kept in AWS Secrets Manager: you paste it into the AWS console, never into chat or GitHub.

**What it costs:** Cognito is free for the first 10,000 learners who sign in each month. The API, the Lambda
and the table cost about $1 a month at 1,000 active learners and up to about $7 at 10,000. The secret in Secrets
Manager is $0.40 a month. Your $5 budget alert covers this.

Do the parts below in order. All of it is clicks, except part D, where you paste four lines into AWS's own
browser terminal.

### A. Create the Google sign-in (Google Cloud, free, about 10 minutes)

1. Open <https://console.cloud.google.com/> and sign in with the Google account that should own the app.
2. Top bar → project picker → **New project** → name `Learners Room` → **Create**, then select that project.
3. Left menu (☰) → **APIs & Services** → **OAuth consent screen** (Google may call it **Google Auth Platform**)
   → **Get started**.
   * **App name:** `Learners Room` · **User support email:** your email → **Next**
   * **Audience:** **External** → **Next**
   * **Contact information:** your email → **Next** → tick the agreement → **Create**
4. Left menu → **Branding**. Under **Authorized domains** → **Add domain** → `learners-room.com`.
   **Application home page:** `https://learners-room.com` → **Save**.
5. Left menu → **Audience** → **Publish app** → **Confirm**. (Learners Room only asks for name, email and
   profile picture, so Google does not need to review it. Without this step only test users you list could sign in.)
6. Left menu → **Clients** → **Create client**.
   * **Application type:** **Web application** · **Name:** `Learners Room`
   * **Authorized JavaScript origins** → **Add URI** → `https://auth.learners-room.com`
   * **Authorized redirect URIs** → **Add URI** → `https://auth.learners-room.com/oauth2/idpresponse`
   * **Create**. A box shows the **Client ID** and **Client secret**. Leave it open for part B
     (or press **Download JSON** and keep that file private).

### B. Put the Google keys in AWS Secrets Manager (about 3 minutes)

1. Open <https://console.aws.amazon.com/>, region **US East (N. Virginia) us-east-1** (top right).
2. Search bar → **Secrets Manager** → **Store a new secret**.
3. **Secret type:** **Other type of secret**. Under **Key/value pairs** add two rows:
   * key `client_id`, value: the Client ID from Google
   * **Add row** → key `client_secret`, value: the Client secret from Google
4. **Next** → **Secret name:** `learnersroom/google-oauth` (exactly this) → **Next** → **Next** → **Store**.

### C. Check the alert email (no clicks if you already confirmed it)

The account API sends its error alarms to the same `learnersroom-alerts` email as the website. If you never
clicked *Confirm subscription* in the AWS email from Phase 0, search your inbox for it and click it now.

### D. Create the accounts backend (AWS CloudShell, about 20 minutes, mostly waiting)

1. In the AWS console (still **us-east-1**), click the **CloudShell** icon (a `>_` square) in the top bar.
   A terminal opens at the bottom of the page. It is already signed in as you.
2. Paste these lines and press Enter. They download this repository, install the tools, prepare CDK in your
   account once (`bootstrap`), and create the stack:
   ```bash
   sudo dnf install -y -q python3.11 && git clone -q --depth 1 https://github.com/sasiroyals/LearnersRoom.git && cd LearnersRoom/infra/cdk
   python3.11 -m venv .venv && . .venv/bin/activate && pip install -q -r requirements.txt
   npx -y aws-cdk@2 bootstrap
   npx -y aws-cdk@2 deploy --require-approval never
   ```
3. Wait until it prints **✅ learnersroom-accounts** and a list of **Outputs** (10–25 minutes: AWS issues a
   certificate for `auth.learners-room.com` and sets up the sign-in domain). If CloudShell is closed meanwhile,
   the work carries on; check **CloudFormation → Stacks → learnersroom-accounts** for **CREATE_COMPLETE**.

### D2. Send learners-room.com/api to the accounts backend (3 minutes)

Sign-in keeps its long-lived token in a secure cookie on the site's own address, so the page's scripts never see it.
For that, CloudFront must pass `https://learners-room.com/api/...` to the accounts backend:

1. **CloudFormation → Stacks → learnersroom-accounts → Outputs**: copy the value of **ApiOriginDomain**
   (it looks like `abc123.execute-api.us-east-1.amazonaws.com`).
2. **CloudFormation → learnersroom-hosting → Update** (*Make a direct update*) → **Replace existing template** →
   upload the newest `learnersroom-hosting.yaml` → **Next** → paste it into **AccountsApiDomain**, leave the other
   values as they are → **Next** → **Next** → **Submit**. Wait for **UPDATE_COMPLETE** (CloudFront takes a few minutes).

The site turns Google sign-in on only when its settings name this route, so do this before step E.

The same update can switch on **EnableWaf** (per-address rate limits in front of the whole site). It costs about
7 US dollars a month, so it stays **no** unless you decide otherwise. Without it, the account API still limits each
learner (120 requests a minute, 2,000 saved items a minute, 20,000 a day) and caps the whole API at 50 requests a second.

### E. Turn it on in the site (1 minute)

GitHub → repository → **Actions** → **deploy to AWS** → **Run workflow** → **Run workflow**. When it turns green,
its summary says **Sign in with Google: on**. From now on every deploy keeps it on.

### F. Try it

Open <https://learners-room.com> in a private window → **Log in** → **Continue with Google** → choose your
account. You come back signed in, the avatar menu says **Free Member** and **All progress saved to your account**.
Open the site on your phone, sign in with the same Google account, and your progress is there.

### If something goes wrong

* **Google says "redirect_uri_mismatch"**: in Google Cloud → Clients → your client, the redirect URI must be
  exactly `https://auth.learners-room.com/oauth2/idpresponse` (no slash at the end).
* **The deploy in part D stops with "Secrets Manager can't find the specified secret"**: the secret name in part B
  must be exactly `learnersroom/google-oauth`, in us-east-1.
* **The deploy says the domain is not valid / parent domain has no A record**: `learners-room.com` itself must open
  the site first (Phase 0, "Your own domain").
* **Update the backend later** (after a pull request changes `infra/cdk`): open CloudShell and paste
  ```bash
  cd LearnersRoom && git pull -q && cd infra/cdk && . .venv/bin/activate && pip install -q -r requirements.txt && npx -y aws-cdk@2 deploy --require-approval never
  ```
  (If CloudShell was reset, run all of part D step 2 again; it updates the stack instead of making a new one.)
* **Turn accounts off:** CloudFormation → `learnersroom-accounts` → **Delete**, then run the **deploy to AWS**
  workflow once. The learner list and the progress table are kept on purpose (deletion protection), so nobody's
  progress is lost.

### Good to know

* Signing in keeps a learner signed in on that browser for up to 90 days. **Log out** saves their progress, ends
  the sign-in, and clears this browser, so the next person starts clean.
* When the same item was changed on two devices before signing in, the account keeps both where it can (lists are
  joined, records merged, the larger number kept); for a code draft the account's copy wins.
* Accounts made earlier with an email and password on one browser are still offered on that browser's
  **Log in** page under *move an account made on this browser*: entering the old password moves its progress into
  the Google account. No new email/password accounts can be made once Google sign-in is on.
* Google shows its account chooser when more than one Google account is signed in on the device; with only one,
  it continues with that account (Cognito's free tier cannot force the chooser).

## Java answers for Important 150 (off until you say yes)

Python answers run in the learner's browser for free. Java answers need a server: the Java runner
(`infra/java-runner`) is a Lambda function behind the accounts API, so the accounts backend (above) must be on first,
and only signed-in learners can run Java.

**What it costs** (Lambda x86 in us-east-1, 2 GB of memory, [AWS Lambda pricing](https://aws.amazon.com/lambda/pricing/)):

* One run is about 3 to 6 GB-seconds (javac, then the program, or the debugger for Visualize): roughly **$1 to $1.50
  per 10,000 Java runs**, plus $0.01 for the API calls.
* Lambda's free tier (400,000 GB-seconds a month) covers roughly the first 50,000 to 80,000 runs every month.
* The image is stored in ECR: about $0.07 a month. The network is private subnets with no NAT gateway: $0.
* **Worst case:** at most 3 runs at once (`javaConcurrency`), so even if someone kept it busy around the clock the
  bill cannot pass about **$260 a month**; set `javaConcurrency` to 1 for a cap of about $90. An alarm emails you when
  runs are being turned away because all 3 are busy.

**Before you switch it on: ask AWS for more Lambda runs (free, once).** A new AWS account may run only 10 Lambda
functions at once, and the runner needs room for 3 of its own. In the AWS console (us-east-1): **Service Quotas** →
**AWS services** → **AWS Lambda** → **Concurrent executions** → **Request increase at account level** → **1000** →
**Request**. AWS usually approves within a day and emails you. Until then the deploy below leaves the Java runner
off by itself and prints a note saying so; Google sign-in deploys as usual.

**Switch it on** (`cdk.json` already says `"javaRunner": "on"`). Use CloudShell; it takes about 15 minutes, mostly building the image, and CloudShell has Docker:

```bash
cd LearnersRoom && git pull -q && cd infra/cdk && . .venv/bin/activate && pip install -q -r requirements.txt
npx -y aws-cdk@2 deploy --require-approval never
```

Then run the **deploy to AWS** workflow once, so that the site's `config/accounts.json` says `"java": "on"`.
If CloudShell was reset since part D, run part D step 2 again instead; it does the same.

**Switch it off:** set `"javaRunner": "off"` in `infra/cdk/cdk.json`, deploy as above, then run the **deploy to AWS** workflow. The page goes back
to saying Java is not run.

## Premium lessons (LR-SEC-004): locked on the server (off until you say yes)

Today every lesson file is public. The build already keeps premium lessons apart: they are in `p/` (DSA lessons
outside Foundations, Important 150 problems after the first four Easy ones, System Design and AI System Design
chapters outside the free ones, playground challenges other than the URL shortener, premium interview answers and
Tony's passages from them). These steps make CloudFront send `p/` only to a browser holding a cookie signed by the
accounts API, which signs it only for an account whose purchase record says Full Access.

**Switch it on only together with a checkout** (payments, next phase): with the locks on and no way to buy, premium
lessons cannot be opened by anyone. Google sign-in (parts A–F above) must be on first.

1. **Make the key pair** (CloudShell, us-east-1). The private half never leaves AWS:

   ```bash
   openssl genrsa -out premium.pem 2048 && openssl rsa -pubout -in premium.pem -out premium.pub.pem
   awk 'NF {printf "%s\\n", $0}' premium.pub.pem; echo     # the public half as one line, for step 2
   ```

2. **Give the public half to the hosting stack**: CloudFormation → `learnersroom-hosting` → **Update** → **Use
   existing template** → parameter **PremiumPublicKeyPem** = the line from step 1 → Submit. From now on `/p/*`
   answers 403 without the cookie. Copy the output **PremiumKeyId**.

3. **Keep the private half in Secrets Manager**, then delete the file:

   ```bash
   python3 -c "import json,sys; print(json.dumps({'private_key_pem': open('premium.pem').read(), 'key_id': sys.argv[1]}))" KEY_ID_FROM_STEP_2 > s.json
   aws secretsmanager create-secret --name learnersroom/premium-signing --secret-string file://s.json
   shred -u premium.pem s.json
   ```

4. **Turn on the pass**: set `"premium": "on"` in `infra/cdk/cdk.json`, deploy the accounts stack as in part D, then
   run the **deploy to AWS** workflow. The site's `config/accounts.json` now says `"premium": "on"`, the page shows
   locks, and the deploy checks that the live `p/` files answer 403 without the cookie.

**Rotate the key**: repeat steps 1–3 with a new secret value (update-secret) and the new public key; the
`CallerReference` in the template must change too (`-premium-2`). **Switch it off**: empty **PremiumPublicKeyPem**,
set `"premium": "off"`, deploy both, run the deploy workflow.

## Staging site (staging.learners-room.com) — ready, not created yet

A second, separate copy of the site where any branch can be checked before it reaches learners-room.com.
Nothing here is created until you run these steps; the owner approved the idea on 2026-12-09, and creating it
needs a separate go.

* `learnersroom-staging.yaml` — its own private bucket, CloudFront address (cheapest edge set, `PriceClass_100`),
  certificate and DNS records for `staging.learners-room.com`. Every page carries `X-Robots-Tag: noindex` and the
  deploy writes a `robots.txt` that blocks crawlers, so staging never shows up in search results. No sign-in, no API,
  no WAF. Its deploy role `learnersroom-staging-deploy` trusts only GitHub jobs in the repository's **staging**
  environment and can write only to the staging bucket.
* `../../.github/workflows/deploy-staging.yml` — manual only: **Actions → deploy staging → Run workflow**, pick a
  branch. It builds, uploads with the same rules as production (`publish-site.sh`), refreshes CloudFront and checks
  that staging serves exactly that commit, Brotli-compressed and not indexed.
* Cost: about $0 to $1 a month. CloudFront's always-free tier (1 TB and 10 million requests a month) and the CloudFront
  Functions free tier cover a checking site; S3 holds about 40 MB; DNS alias records in the existing zone are free.
  The production stack's monthly cost alert covers the whole account, staging included.

**Steps (about 15 minutes, once you say go):**
1. Route 53 → **Hosted zones** → `learners-room.com` → copy the **Hosted zone ID**.
2. CloudFormation (us-east-1) → **Create stack** → upload `learnersroom-staging.yaml` → stack name
   `learnersroom-staging` → **HostedZoneId**: the id from step 1 → tick the IAM acknowledgement → **Submit**.
   Wait for **CREATE_COMPLETE** (about 10 minutes; the certificate is checked through DNS by itself).
3. GitHub → repository **Settings → Environments → New environment** → name it `staging`. Optional: under
   *Deployment branches* allow only the branches you want to try. Add the environment **variable**
   `AWS_STAGING_DEPLOY_ROLE_ARN` = the stack's **DeployRoleArn** output.
4. **Actions → deploy staging → Run workflow**, pick a branch. The summary shows the address.

To remove it later: empty the staging bucket, then delete the `learnersroom-staging` stack.
