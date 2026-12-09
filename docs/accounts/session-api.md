# Sign-in session API: one page for review (LR-SEC-003)

State: built and tested locally, **not deployed**. Google sign-in is not switched on in production (owner steps A to E in `infra/aws/README.md`). Code: `infra/cdk/lambda/session/handler.py`, settings in `infra/cdk/learnersroom_backend/stack.py`, routing in `infra/aws/learnersroom-hosting.yaml`, page side in `src/js/10-auth.js`.

## Which domain the API uses

The session API is served from the site's own address: `https://learners-room.com/api/v1/session/...`. CloudFront has a path behaviour `/api/*` that forwards to the API Gateway origin (`AccountsApiDomain`, the `*.execute-api.us-east-1.amazonaws.com` name). That behaviour is turned on by the hosting stack parameter `AccountsApiDomain` (README step D2, which must come before step E).

- Cache policy: CachingDisabled. Origin request policy: AllViewerExceptHostHeader, so the cookie, the `Origin` header and the body reach the Lambda.
- The browser only ever talks to `learners-room.com`, so the cookie is first-party. It is not set on, or sent to, an AWS-owned domain.
- Because `/api/*` is served by the same CloudFront distribution as the page, it answers from the same addresses as the page. WebKit's 7-day cap on cookies from first-party subdomains that resolve to another party's addresses (CNAME cloaking, IP mismatch) therefore does not apply.

The progress API (`GET /v1/me`, `GET`/`PUT /v1/progress`) is a different case. It stays on the API Gateway address and uses an `Authorization: Bearer` access token, not cookies, so third-party cookie rules do not affect it.

## Endpoints

All three are `POST`. Each one requires `Origin: https://learners-room.com` (exact string match, otherwise 403 `wrong_origin`) and `Content-Type: application/json` (otherwise 415 `json_only`).

| Endpoint | Input | What it does | Reply |
|---|---|---|---|
| `/api/v1/session/start` | `{code, verifier, redirect_uri}` | Exchanges Google/Cognito's one-time code (PKCE) at Cognito `/oauth2/token`. `redirect_uri` must be exactly `https://learners-room.com/`. | 200 `{id_token, access_token, expires_in}` and sets the cookie. 400 if the code is bad. 502 if Cognito is unreachable. |
| `/api/v1/session/refresh` | the cookie | Trades the refresh token for new id and access tokens. | 200 `{id_token, access_token, expires_in}`. 401 `invalid_grant` (and the cookie is cleared) when the session has ended or been revoked. |
| `/api/v1/session/end` | the cookie | Revokes the refresh token at Cognito `/oauth2/revoke`. | 200 `{revoked: true or false}`. The cookie is cleared either way. |

The access and id tokens live only in the page's memory (never in localStorage). `lr.cloud.who` stores the learner's display name only.

## The cookie

`lr_rt=<refresh token>; Max-Age=7776000; Path=/api/v1/session; Secure; HttpOnly; SameSite=Strict`

- **Domain:** none is set, so the cookie is host-only. It goes to `learners-room.com` only, not to `www.` or `auth.` or any other subdomain.
- **Path:** `/api/v1/session`. It is not sent with page, asset or progress requests (checked in `check_accounts.cjs`).
- **HttpOnly:** page scripts, including any injected script, cannot read it.
- **Secure:** sent over HTTPS only.
- **SameSite=Strict:** sent only on requests that start from `learners-room.com` itself.

## Allowed origins

There is exactly one: `https://learners-room.com` (the `SITE` setting), with no wildcard anywhere.

- The Lambda compares `Origin` to that string.
- The API Gateway CORS settings list the same single origin, and `allow_credentials` is not set. No cross-origin script can read a response with credentials.
- `www.learners-room.com` redirects to the bare domain before any script runs.

## Why another site cannot use the refresh endpoint

1. **SameSite=Strict:** a request started by another site's page (fetch, form or link) goes without the cookie, so there is nothing to refresh.
2. **Origin check:** browsers always send `Origin` on a cross-site `POST`. Anything other than the site gets 403 before the cookie is even read.
3. **JSON only:** a plain HTML form cannot send `application/json`, so it gets 415. A script that sends JSON to another origin must first pass a CORS preflight, and only the site's origin passes.
4. **Tokens only in the body:** even if a request got through, the new tokens come back in the response body, which the browser shows only to `learners-room.com` scripts.

A script running on the site itself (XSS) could call refresh and use the tokens while the page is open. It still cannot read or carry away the refresh token. LR-SEC-001/002 (escaping, SRI) reduce that risk.

## What logout does on the server

- The page calls `/end`. The Lambda sends the refresh token to Cognito's revoke endpoint. Token revocation is enabled on the app client (`enable_token_revocation=True`), so access tokens issued from that refresh token stop being accepted by Cognito-protected APIs.
- The Lambda then clears the cookie (`Max-Age=0`).
- The page drops its in-memory tokens and puts the learner's local data away (see `00b-learner.js`).
- If Cognito is unreachable, the cookie is still cleared and the reply says `revoked: false`. The refresh token would then stay valid until it expires.
- The progress API checks tokens with API Gateway's JWT authorizer. That authorizer checks only the signature and expiry, so an access token copied before logout keeps working there for up to its 1-hour life.

## Rotation and lifetimes

| Token | Lifetime | Where it lives |
|---|---|---|
| Access token | 1 hour (`stack.py:109`) | page memory |
| Id token | 1 hour (`stack.py:110`) | page memory |
| Refresh token | 90 days (`stack.py:111`) | the HttpOnly cookie |

- **Rotation:** refresh tokens are **not rotated**. `/refresh` reuses the same refresh token until it expires (90 days after sign-in, not after last use) or is revoked. Cognito has offered refresh-token rotation since April 2025. It is a client setting, and plan-tier availability has to be checked against our Lite pool before turning it on. That is a later owner decision, not part of Phase 1.
- **Shorter life:** a shorter refresh lifetime (for example 30 days) is a one-line change in `stack.py` plus the matching `REFRESH_DAYS` on the session Lambda.

## Tests

- `infra/cdk/tests/test_session.py`: start (short tokens in the body, refresh token only in the HttpOnly cookie), a bad code or another redirect refused, refresh reads only the cookie and ends cleanly, end revokes and removes the cookie, and only the site's origin with JSON gets in (another origin or no origin: 403; a form body: 415). A failed revoke (`revoked: false`) is not tested yet.
- `tests/e2e/check_accounts.cjs` runs the real session and progress Lambdas behind a fake Cognito in the browser. It covers:
  - sign-in, and the cookie's path and flags;
  - the cookie not being sent to other paths;
  - reload while signed in;
  - a second device;
  - logout clearing the cookie;
  - a forged code being refused.
- The same suites in Firefox and WebKit: see the Phase 2 closeout report (A8).
