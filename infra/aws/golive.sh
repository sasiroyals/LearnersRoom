#!/usr/bin/env bash
# Learners Room on AWS, one step at a time. Run it in AWS CloudShell (us-east-1), signed in as the owner:
#
#   bash infra/aws/golive.sh                        what is set up, and the next command to run
#   bash infra/aws/golive.sh quota                  ask AWS for more Lambda runs at once (free, once)
#   bash infra/aws/golive.sh staging-site           make staging.learners-room.com
#   bash infra/aws/golive.sh sign-in  <site>        Sign in with Google and saved progress
#   bash infra/aws/golive.sh payments <site>        Paddle checkout: test cards on staging, REAL money on production
#   bash infra/aws/golive.sh premium  <site>        lock the paid lessons on the server ("off" at the end unlocks them)
#   bash infra/aws/golive.sh deploy   <site>        put newer backend code live, changing no switch
#
# <site> is staging or production. Every step can be run again. Secrets are typed at a hidden prompt and go straight to
# AWS Secrets Manager: never into this script, the repository, the terminal's history or CloudFormation. Which parts are on
# is kept in SSM Parameter Store (/learnersroom/<site>/switches), so a later deploy never turns something off by accident.
# Tested against stand-ins for aws and cdk by tests/test_golive.py.
set -euo pipefail
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1 AWS_PAGER=""
umask 077
export JSII_RUNTIME_PACKAGE_CACHE=disabled   # CloudShell's home folder is open to its group, and CDK refuses to keep a cache there
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
DOMAIN=learners-room.com
STEP=${1:-status} SITE=${2:-} ARG=${3:-}
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT

say() { printf '%s\n' "$*"; }
head_() { printf '\n\033[1m%s\033[0m\n' "$*"; }
stop() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }

# ---------- names for each site ----------
use() {
  case "$1" in
    production) HOSTING=learnersroom-hosting ACCOUNTS=learnersroom-accounts PREFIX=learnersroom
                TEMPLATE=learnersroom-hosting.yaml URL="https://$DOMAIN" AUTH="auth.$DOMAIN" ;;
    staging)    HOSTING=learnersroom-staging ACCOUNTS=learnersroom-staging-accounts PREFIX=learnersroom-staging
                TEMPLATE=learnersroom-staging.yaml URL="https://staging.$DOMAIN" AUTH="auth-staging.$DOMAIN" ;;
    *) stop "say which site: staging or production (for example: bash infra/aws/golive.sh $STEP staging)" ;;
  esac
  SITE=$1 PARAM="/learnersroom/$1/switches"
}

# ---------- reading what exists ----------
output() {   # stack, output name -> its value, or nothing
  local v; v=$(aws cloudformation describe-stacks --stack-name "$1" --query "Stacks[0].Outputs[?OutputKey=='$2'].OutputValue" --output text 2>/dev/null) || return 0
  [ "$v" = None ] || printf '%s' "$v"
}
stack_status() { aws cloudformation describe-stacks --stack-name "$1" --query "Stacks[0].StackStatus" --output text 2>/dev/null || true; }
switches() { aws ssm get-parameter --name "$PARAM" --query Parameter.Value --output text 2>/dev/null || printf '{}'; }
switch_is() { switches | python3 -c 'import json,sys; print(json.load(sys.stdin).get(sys.argv[1], ""))' "$1"; }
set_switch() {   # name value [name value ...]
  local v; v=$(switches | python3 -c 'import json,sys; d=json.load(sys.stdin); a=sys.argv[1:]; d.update(zip(a[::2], a[1::2])); print(json.dumps(d, sort_keys=True))' "$@")
  aws ssm put-parameter --name "$PARAM" --type String --overwrite --value "$v" >/dev/null
}
concurrency() { aws lambda get-account-settings --query AccountLimit.ConcurrentExecutions --output text 2>/dev/null || printf 0; }

# ---------- asking ----------
ask() {   # variable, question, pattern, what it looks like [, hidden]
  local v tries=0
  while :; do
    if [ "${5:-}" = hidden ]; then read -rsp "$2: " v || stop "no answer"; echo; else read -rp "$2: " v || stop "no answer"; fi
    v=$(printf '%s' "$v" | tr -d '[:space:]')
    if [[ $v =~ $3 ]]; then printf -v "$1" '%s' "$v"; return; fi
    say "  That does not look right: it should look like $4."
    tries=$((tries + 1)); [ $tries -lt 5 ] || stop "too many tries; nothing was changed"
  done
}
confirm() { local v; read -rp "$1 Type $2 to go on: " v || true; [ "$v" = "$2" ] || stop "nothing was changed"; }
put_secret() {   # name; the JSON is read from standard input. Leaves the new version id in $TMP/version
  cat > "$TMP/s.json"
  if aws secretsmanager describe-secret --secret-id "$1" >/dev/null 2>&1; then
    aws secretsmanager put-secret-value --secret-id "$1" --secret-string "file://$TMP/s.json" --query VersionId --output text > "$TMP/version"
  else
    aws secretsmanager create-secret --name "$1" --secret-string "file://$TMP/s.json" --query VersionId --output text > "$TMP/version"
  fi
  rm -f "$TMP/s.json"
  say "  Saved in Secrets Manager as $1."
}

# ---------- changing AWS ----------
hosting() {   # Parameter=value ...: updates the site's stack; every other setting keeps its value
  say "Updating $HOSTING (CloudFront takes 3 to 10 minutes)…"
  aws cloudformation deploy --stack-name "$HOSTING" --template-file "$ROOT/infra/aws/$TEMPLATE" \
    --capabilities CAPABILITY_NAMED_IAM --no-fail-on-empty-changeset ${1:+--parameter-overrides "$@"}
}
cdk_ready() {
  [ -n "${CDK_READY:-}" ] && return
  local py; py=$(command -v python3.11 || true)
  if [ -z "$py" ] && command -v dnf >/dev/null; then say "Installing Python 3.11…"; sudo dnf install -y -q python3.11 >/dev/null; py=$(command -v python3.11); fi
  VENV=${LR_VENV:-/tmp/learnersroom-venv}      # CloudShell keeps only 1 GB in the home folder
  [ -x "$VENV/bin/python" ] || "${py:-python3}" -m venv "$VENV"
  "$VENV/bin/pip" install -q -r "$ROOT/infra/cdk/requirements.txt"
  if [ -z "$(stack_status CDKToolkit)" ]; then
    say "Preparing this AWS account for CDK (once)…"
    (cd "$ROOT/infra/cdk" && PATH="$VENV/bin:$PATH" npx -y aws-cdk@2 bootstrap)
  fi
  CDK_READY=1
}
accounts() {   # deploys the accounts stack with the switches that are on
  cdk_ready
  local flags=()
  while IFS= read -r f; do flags+=(-c "$f"); done < <(switches | python3 -c 'import json,sys; [print(k+"="+v) for k, v in sorted(json.load(sys.stdin).items())]')
  say "Deploying $ACCOUNTS (the first time takes 10 to 25 minutes)…"
  (cd "$ROOT/infra/cdk" && PATH="$VENV/bin:$PATH" npx -y aws-cdk@2 deploy --require-approval never -c "env=$SITE" "${flags[@]}")
}
publish_settings() {   # /config/accounts.json: what the page reads to know which parts are on (the site deploy does the same)
  output "$ACCOUNTS" SiteConfig > "$TMP/accounts.json"
  python3 - "$TMP/accounts.json" "$URL" <<'PY'
import json, sys
c = json.load(open(sys.argv[1]))
assert c["site"] == sys.argv[2] and all(c.get(k) for k in ("authDomain", "clientId", "api")), c
PY
  aws s3 cp "$TMP/accounts.json" "s3://$(output "$HOSTING" SiteBucketName)/config/accounts.json" --content-type application/json --cache-control no-cache >/dev/null
  aws cloudfront create-invalidation --distribution-id "$(output "$HOSTING" DistributionId)" --paths "/config/accounts.json" >/dev/null
  say "$URL now reads its new settings (within a minute)."
}
need_site() { [ -n "$(stack_status "$HOSTING")" ] || stop "$URL does not exist yet. Run: bash infra/aws/golive.sh staging-site"; }
need_sign_in() { need_site; [ -n "$(output "$ACCOUNTS" SiteConfig)" ] || stop "set up sign-in first: bash infra/aws/golive.sh sign-in $SITE"; }

# ---------- the steps ----------
do_quota() {
  local n; n=$(concurrency)
  if [ "$n" -ge 1000 ] 2>/dev/null; then say "This account may already run $n Lambda functions at once. Nothing to ask for."; return; fi
  aws service-quotas request-service-quota-increase --service-code lambda --quota-code L-B99A9384 --desired-value 1000 >/dev/null
  say "Asked AWS to raise the limit from $n to 1000. It is free; AWS emails you, usually within a day or two."
}

do_staging_site() {
  use staging
  local zone; zone=$(aws route53 list-hosted-zones-by-name --dns-name "$DOMAIN" --query "HostedZones[?Name=='$DOMAIN.'].Id | [0]" --output text)
  zone=${zone#/hostedzone/}; [[ $zone == Z* ]] || stop "no hosted zone for $DOMAIN in this AWS account"
  hosting "HostedZoneId=$zone"
  head_ "The staging site exists. Now in GitHub:"
  say "  1. Settings > Environments > New environment, named: staging"
  say "  2. In it, add the variable AWS_STAGING_DEPLOY_ROLE_ARN with this value:"
  say "       $(output "$HOSTING" DeployRoleArn)"
  say "  3. Actions > deploy staging > Run workflow"
  say "Then run: bash infra/aws/golive.sh sign-in staging"
}

do_sign_in() {
  need_site
  head_ "Sign in with Google for $URL"
  say "In Google Cloud > Clients, the Web application client must have:"
  say "  Authorized JavaScript origin   https://$AUTH"
  say "  Authorized redirect URI        https://$AUTH/oauth2/idpresponse"
  local id secret
  ask id "Google Client ID" '^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$' "1234567890-abc.apps.googleusercontent.com"
  ask secret "Google Client secret (hidden)" '^[A-Za-z0-9_-]{20,}$' "GOCSPX-…" hidden
  LR_A=$id LR_B=$secret python3 "$ROOT/tools/check_google_client.py" "https://$AUTH/oauth2/idpresponse" || stop "copy the Client ID and secret again from Google Cloud > Clients (a new secret: Add secret), then run this step again. Nothing was changed"
  LR_A=$id LR_B=$secret python3 -c 'import json,os; print(json.dumps({"client_id": os.environ["LR_A"], "client_secret": os.environ["LR_B"]}))' | put_secret "$PREFIX/google-oauth"
  # Cognito is given a named version of the secret: with only its name, CloudFormation would not notice a new one
  set_switch googleSecretVersion "$(cat "$TMP/version")"
  accounts
  hosting "AccountsApiDomain=$(output "$ACCOUNTS" ApiOriginDomain)"
  publish_settings
  head_ "Done. Try it: open $URL in a private window > Log in > Continue with Google."
}

do_payments() {
  need_sign_in
  local env word key token price hook
  if [ "$SITE" = production ]; then
    env=production word=live
    grep -q '^published = true' "$ROOT/content/legal/owner.toml" || stop "the pricing, terms, privacy and refund pages are not published yet: fill in content/legal/owner.toml first (content/legal/README.md)"
    head_ "REAL payments on $URL"
    say "After this, a learner's card is charged. Before you go on, all of these must be true:"
    say "  - staging worked from start to finish: buy with a test card, lessons open, refund, lessons lock again"
    say "  - Paddle has approved your account and $DOMAIN"
    say "  - the pricing, terms, privacy and refund pages are on the site and say what you want them to say"
    confirm "Switch on real payments?" "GO LIVE"
    set_switch payments sandbox paymentsLive on      # "payments" switches the checkout in; paymentsLive lets it take live keys
  else
    env=sandbox word=sdbx
    head_ "Test-card payments on $URL (no real money)"
    set_switch payments sandbox
  fi
  accounts
  head_ "In Paddle ($([ $env = production ] && echo vendors.paddle.com || echo sandbox-vendors.paddle.com)):"
  say "  1. Developer tools > Notifications > New destination, type URL:"
  say "       $(output "$ACCOUNTS" PaddleWebhookURL)"
  say "     Events: transaction.completed, adjustment.created, adjustment.updated. Copy its secret key."
  say "  2. Developer tools > Authentication: an API key (transactions: write; prices: read) and a client-side token."
  say "  3. Catalog: the Full Access product with one one-time price. Copy the price id."
  local tok=test; [ $env = production ] && tok=live
  ask key   "API key (hidden)" "^pdl_${word}_apikey_[A-Za-z0-9_]+$" "pdl_${word}_apikey_…" hidden
  ask hook  "Webhook secret key (hidden)" '^pdl_ntfset_[A-Za-z0-9_/+=-]+$' "pdl_ntfset_…" hidden
  ask token "Client-side token" "^${tok}_[A-Za-z0-9]+$" "${tok}_…"
  ask price "Price id" '^pri_[a-z0-9]+$' "pri_…"
  LR_KEY=$key python3 "$ROOT/tools/check_paddle_price.py" "$env" "$price" "$ROOT/content/plan.json" || stop "fix the price in Paddle, then run this step again. No keys were saved"
  LR_KEY=$key LR_HOOK=$hook python3 -c 'import json,os,sys; print(json.dumps({"api_key": os.environ["LR_KEY"], "webhook_secret": os.environ["LR_HOOK"], "client_token": sys.argv[1], "price_id": sys.argv[2], "environment": sys.argv[3]}))' "$token" "$price" "$env" | put_secret "$PREFIX/paddle"
  publish_settings
  if [ "$SITE" = production ]; then
    head_ "Real payments are on. Buy once yourself with a 100% discount code, then run: bash infra/aws/golive.sh premium production"
  else
    head_ "Done. Buy on $URL with card 4242 4242 4242 4242, then run: bash infra/aws/golive.sh premium staging"
  fi
}

do_premium() {
  need_sign_in
  if [ "$ARG" = off ]; then
    say "Unlocking every lesson on $URL…"
    hosting "PremiumPublicKeyPem="
    set_switch premium off; accounts; publish_settings
    head_ "Done: nothing is locked."; return
  fi
  [ "$(switch_is payments)" = sandbox ] || stop "with lessons locked and no checkout nobody could open them. Run first: bash infra/aws/golive.sh payments $SITE"
  if [ "$SITE" = production ]; then confirm "Lock the paid lessons for everyone who has not bought Full Access?" LOCK; fi
  set_switch premium on; accounts
  if [ "$(output "$HOSTING" PremiumProtected)" != yes ]; then
    # the private half exists only in this temporary folder until it is in Secrets Manager
    openssl genrsa -out "$TMP/premium.pem" 2048 2>/dev/null
    openssl rsa -pubout -in "$TMP/premium.pem" -out "$TMP/premium.pub.pem" 2>/dev/null
    hosting "PremiumPublicKeyPem=$(awk 'NF {printf "%s\\n", $0}' "$TMP/premium.pub.pem")"
    python3 -c 'import json,sys; print(json.dumps({"private_key_pem": open(sys.argv[1]).read(), "key_id": sys.argv[2]}))' "$TMP/premium.pem" "$(output "$HOSTING" PremiumKeyId)" | put_secret "$PREFIX/premium-signing"
  fi
  publish_settings
  head_ "Done: the paid lessons on $URL open only with Full Access."
}

do_deploy() { need_sign_in; accounts; hosting; publish_settings; head_ "Done: the newest backend is live for $URL."; }

do_status() {
  local next=""
  head_ "Learners Room on AWS (account $(aws sts get-caller-identity --query Account --output text))"
  say "  Lambda runs at once allowed: $(concurrency)$([ "$(concurrency)" -ge 100 ] || echo "  (ask for more before many learners sign in: golive.sh quota)")"
  for s in staging production; do
    use "$s"; head_ "$URL"
    local site sign api pay prem
    site=$(stack_status "$HOSTING"); sign=$(output "$ACCOUNTS" SiteConfig)
    say "  site              ${site:-not made yet}"
    if [ -z "$site" ]; then next=${next:-staging-site}; continue; fi
    if [ -z "$sign" ]; then say "  Sign in with Google  off"; next=${next:-sign-in $s}; continue; fi
    pay=off; [ "$(switch_is payments)" = sandbox ] && pay="on, test cards"; [ "$(switch_is paymentsLive)" = on ] && pay="on, REAL money"
    prem=$(output "$HOSTING" PremiumProtected)
    say "  Sign in with Google  on"; say "  payments          $pay"; say "  paid lessons      $([ "$prem" = yes ] && echo locked || echo open to everyone)"
    [ "$pay" = off ] && next=${next:-payments $s}
    [ "$prem" = yes ] || next=${next:-premium $s}
  done
  if [ -n "$next" ]; then head_ "Next: bash infra/aws/golive.sh $next"; else head_ "Everything is on."; fi
}

command -v aws >/dev/null || stop "run this in AWS CloudShell (the >_ button at the top of the AWS console)"
aws sts get-caller-identity >/dev/null 2>&1 || stop "this terminal is not signed in to AWS; use CloudShell"
case "$STEP" in
  status) do_status ;;
  quota) do_quota ;;
  staging-site) do_staging_site ;;
  sign-in|payments|premium|deploy) use "$SITE"; "do_${STEP//-/_}" ;;
  *) sed -n '2,12p' "$0"; exit 1 ;;
esac
