# Learners Room on AWS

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

## Going live: accounts, payments, locks and Java

One script does the AWS side, one step at a time: [`golive.sh`](golive.sh). It says what is already set up and which
command comes next, and every step can be run again. Each part stays off until you run its step. Staging comes
first: it is a full copy of the site with its own accounts and Paddle's test cards, so nothing there touches real money
or a real learner.

**Open it once in AWS CloudShell** (the `>_` button at the top of the AWS console, region **us-east-1**):

1. On GitHub: the repository → **Code** → **Download ZIP**. (This works while the repository is public and after it is private.)
2. In CloudShell: **Actions** → **Upload file** → the ZIP. Then paste:
   ```bash
   rm -rf ~/LearnersRoom-main && unzip -q -o ~/LearnersRoom-main.zip -d ~ && cd ~/LearnersRoom-main && bash infra/aws/golive.sh
   ```

After a newer version is merged, upload a new ZIP the same way before running a step.

| Step | Command | What you need at hand |
|---|---|---|
| 1. Room for Java | `bash infra/aws/golive.sh quota` | nothing; free, AWS answers in a day or two |
| 2. The staging site | `bash infra/aws/golive.sh staging-site` | GitHub open, for the three clicks it prints |
| 3. Sign-in on staging | `bash infra/aws/golive.sh sign-in staging` | the Google client from "The Google sign-in" below |
| 4. Test payments | `bash infra/aws/golive.sh payments staging` | a Paddle **sandbox** account |
| 5. Locks on staging | `bash infra/aws/golive.sh premium staging` | nothing |
| 6. Sign-in for everyone | `bash infra/aws/golive.sh sign-in production` | the same Google client |
| 7. Java (when AWS has said yes) | `bash infra/aws/golive.sh java production on` | nothing |
| 8. **Real payments** | `bash infra/aws/golive.sh payments production` | Paddle's approval, the published pages, live keys |
| 9. **Lock the paid lessons** | `bash infra/aws/golive.sh premium production` | nothing |

Between 5 and 6, try the whole path on staging: buy with card `4242 4242 4242 4242`, open a paid lesson, refund it in
Paddle's sandbox, and see the lesson lock again. Steps 8 and 9 ask you to type `GO LIVE` and `LOCK`.

**Undo:** `golive.sh premium <site> off` opens every lesson again, and `golive.sh java <site> off` stops the Java
runner. To stop selling, archive the price in Paddle. To remove staging: delete the stacks `learnersroom-staging-accounts`
and then `learnersroom-staging` (empty its bucket first).

**What it costs a month:** accounts and payments about $1 at 1,000 active learners and up to about $7 at 10,000 (Cognito
is free for the first 10,000), $0.40 for each secret (up to 3 a site), staging about $1. Java: below.

### The Google sign-in (Google Cloud, free, about 10 minutes, once)

1. Open <https://console.cloud.google.com/> with the Google account that should own the app. Top bar → project picker →
   **New project** → `Learners Room` → **Create**, then select it.
2. ☰ → **APIs & Services** → **OAuth consent screen** (or **Google Auth Platform**) → **Get started**: app name
   `Learners Room`, your support email, audience **External**, your contact email → **Create**.
3. **Branding** → **Authorized domains** → `learners-room.com`; home page `https://learners-room.com` → **Save**. Once the
   privacy policy is published, add `https://learners-room.com/#/legal/privacy` too.
4. **Audience** → **Publish app** → **Confirm**. Learners Room asks only for name, email and picture, so Google has nothing to review.
5. **Clients** → **Create client** → **Web application** → `Learners Room`, with both sites in it:
   * **Authorized JavaScript origins:** `https://auth.learners-room.com` and `https://auth-staging.learners-room.com`
   * **Authorized redirect URIs:** `https://auth.learners-room.com/oauth2/idpresponse` and `https://auth-staging.learners-room.com/oauth2/idpresponse`
   * **Create**. Keep the **Client ID** and **Client secret** for steps 3 and 6: the script asks for them, and the
     secret goes straight to AWS Secrets Manager.

### Paddle

Price, product and currency are in [`content/plan.json`](../../content/plan.json); the script checks that Paddle's price
is the same before it saves any key. In Paddle (sandbox first, then live): **Catalog** → a product `Full Access` with one
**one-time** price. The script prints the webhook address to paste and names each key it needs. Before Paddle approves
the live account it looks at the site, so publish the pricing, terms, privacy and refund pages first
([`content/legal/README.md`](../../content/legal/README.md)). The script refuses real payments until they are published.

### What is locked

Python and Java are free. Every other module is in Full Access, with the first 3 lessons, problems and interview questions
of each free (`preview` in `content/plan.json`; `build.py` `free_lists`). A paid lesson's files are in `p/`, which
CloudFront sends only to a browser holding a cookie that the accounts API signs for an account with a purchase. Each
deploy checks that `p/` answers 403 without it.

While the repository or its GitHub Pages copy is public, anyone can read the paid lessons there. **Make it private
before step 8.**

### Java answers for Important 150

Python runs in the learner's browser. Java needs a server: a Lambda function (`infra/java-runner`) that only signed-in
learners reach, up to **150 runs a day and 10 a minute each**.

* About **$1 to $1.50 per 10,000 runs**; Lambda's free tier covers roughly the first 50,000 to 80,000 a month.
* **Worst case about $260 a month**, because at most 3 runs happen at once (`javaConcurrency` in `infra/cdk/cdk.json`; 1 gives about
  $90). An alarm emails you when runs are turned away because all 3 are busy.

### If something goes wrong

* **"redirect_uri_mismatch" from Google:** the redirect address in the Google client must be exactly the one the script
  prints, with no slash at the end.
* **"parent domain has no A record":** the site itself must open first ("Your own domain" above, or step 2 for staging).
* **A step stopped halfway:** run the same command again. It carries on from what exists.
* **CloudShell closed during a deploy:** the deploy goes on. Look at **CloudFormation** → **Stacks**, then run the step again.
* **New backend code** (a pull request changed `infra/`): `bash infra/aws/golive.sh deploy staging`, try it, then `deploy production`.
* **Change a key:** run the site's `sign-in` or `payments` step again with the new one.
* **Remove accounts altogether:** delete the stack `learnersroom-accounts`, then run the **deploy to AWS** workflow. The list of learners, their
  progress and purchases are kept on purpose (deletion protection).

### Good to know

* A learner stays signed in on a browser for up to 90 days. **Log out** saves their progress and clears that browser.
* A purchase belongs to the Google account, not to the sign-in record: someone who deletes their account and comes back
  with the same Google account still has Full Access. A test purchase never counts on the real site.
* When something was changed on two devices before signing in, the account keeps both where it can (lists are joined, the
  larger number kept); for a code draft the account's copy wins.
* Google shows its account chooser only when more than one Google account is signed in on the device.
* `EnableWaf` in the hosting stack adds per-address rate limits for about $7 a month. It is off. Without it the API
  still limits each learner (120 requests a minute) and the whole API (50 requests a second).

### The staging site

`learnersroom-staging.yaml` is its own bucket, CloudFront address, certificate and DNS records for
`staging.learners-room.com`, hidden from search engines. Its deploy role trusts only this repository's **staging**
environment on GitHub and can write only to the staging bucket. **Actions → deploy staging → Run workflow** puts any
branch there, with the same upload rules as production, and checks that staging serves exactly that commit.
