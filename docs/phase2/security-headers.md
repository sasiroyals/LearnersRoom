# Security headers and content policy (Phase 2 B4, rest of LR-SEC-003)

Status: prepared in `infra/aws/learnersroom-hosting.yaml` (resource `SiteHeaders`, output `SecurityHeaders: v2`) and the
staging template. Nothing changes on the live site until the owner updates the hosting stack. The content policy is
**report-only** and names **no report address**, so nothing is collected; a violation shows only in the visitor's own
browser console. Enforcing it needs the owner's approval after a week of clean reports on the live site.

## What the page needed first

The app's code used to sit inline in `index.html` (one 2.8 MB `<script>`), which a policy can only allow with
`'unsafe-inline'`. The split build now writes the shell's code to `b/shell.<hash>.js` (SRI, preloaded); the bundle
manifest and the shell's metadata travel as a JSON data block (`<script type="application/json" id="lr-data">`),
which browsers never run. Two tiny inline scripts remain and are allowed by hash:

| Script | Why inline | Hash kept in step by |
|---|---|---|
| Old-address move (GitHub Pages to learners-room.com) | must run before anything else on the old host | `tests/test_headers.py` |
| First-paint theme (B7) | must run before the first paint, or the page flashes | `tests/test_headers.py` |

## What each engine needs (measured, `tests/e2e/check_csp.cjs`)

| Engine | Needs | Why |
|---|---|---|
| Skulpt 1.2.0 (Python in lessons, practice, tracer) | `'unsafe-eval'` | compiles the learner's Python to JavaScript with `new Function()` at run time |
| Pyodide 0.29.5 (Important 150 judge) | `blob:` worker, `'wasm-unsafe-eval'` | runs in a worker made from a checked blob; loads its WebAssembly and standard library from our own site |
| PGlite (SQL) | `'wasm-unsafe-eval'` | WebAssembly Postgres, self-hosted under `assets/vendor` |
| ML and LLM pages | nothing extra | plain JavaScript |
| Styles | `style-src 'unsafe-inline'` | 183 `style="..."` attributes in the sources (positions and colours of simulations); no `<style>` from code |

The site's own code has no `eval`, `new Function`, string timers or inline event handlers (`test_unsafe_eval_is_there_only_for_skulpt`).

Result: with the policy below, opening 27 sections and running Skulpt, Pyodide and PGlite reports **0 violations**
(Chromium). `node tests/e2e/run_all.cjs --csp` runs every browser suite under the policy and fails on any violation.

## The policy (accounts API off; when on, its origin is added to `connect-src`)

```
default-src 'self';
script-src 'self' 'sha256-JPVD…' 'sha256-jsmh…' blob: 'wasm-unsafe-eval' 'unsafe-eval';
style-src 'self' 'unsafe-inline'; font-src 'self';
img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self';
frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'
```

## The other headers

| Header | Before (Managed-SecurityHeadersPolicy) | Prepared |
|---|---|---|
| Strict-Transport-Security | max-age 1 year, this host | unchanged (subdomains/preload: owner decision, browsers remember it) |
| X-Content-Type-Options | nosniff | unchanged |
| Referrer-Policy | strict-origin-when-cross-origin | unchanged |
| X-Frame-Options | SAMEORIGIN | DENY (the site is never framed) + CSP `frame-ancestors 'none'` |
| Permissions-Policy | missing | camera, microphone, geolocation, payment, USB, serial, HID, Bluetooth, MIDI, motion sensors, topics all off. Full screen and clipboard stay allowed (simulations go full screen; links are copied). |
| Cross-Origin-Opener-Policy | missing | same-origin. Google sign-in is a full-page redirect (Cognito, PKCE), not a popup, so COOP does not break it. |
| Content-Security-Policy-Report-Only | missing | above |

The `/api/*` route keeps Managed-SecurityHeadersPolicy. Each deploy now checks the live headers
(`deploy-aws.yml`, step "the site sends its security headers …"): the four old ones always; the new ones once the
stack reports `SecurityHeaders: v2`; no report address; every inline boot script on the live page allowed by hash.

## Before the policy can be enforced: isolate Skulpt (proposal, not built)

`'unsafe-eval'` exists only for Skulpt. To drop it from the page, run Skulpt in a same-origin worker file
(`b/skulpt-worker.<hash>.js`) served by its own CloudFront path behaviour with a policy that allows eval only there.
The tracer would post snapshots back instead of writing them in place; `input()` would ask the page through messages.
Effort: about 2 days with the tracer, practice and lesson suites as the safety net. A worker is a separate scope,
not a full sandbox (it can still fetch same-origin URLs), which is acceptable because the code is the learner's own.

## Fonts: self-hosted too (B12, not separately asked)

The Geist and Geist Mono typefaces came from Google Fonts: a render-blocking stylesheet on another origin, then the
font files from a third. Lighthouse put the cost at about 1 s on a phone (slow 4G) on every page, and each visit told
Google the visitor's address. They are now the unchanged woff2 files of the npm packages `@fontsource-variable/geist`
and `@fontsource-variable/geist-mono` 5.3.1 (OFL-1.1) in `assets/vendor/`, declared in `app.css` with `font-display: swap`,
the Latin file preloaded; `tools/sri.py --npm` checks their bytes in CI. The policy no longer names any Google host.

## Skulpt and Pyodide: self-hosted (owner chose 2026-12-10, over keeping jsDelivr)

Done in the Phase 2 branch: `assets/vendor/skulpt-1.2.0/` and `assets/vendor/pyodide-0.29.5/` hold the npm files, byte for byte
(`python tools/sri.py --npm` in CI); jsDelivr is gone from the code and from the policy. The comparison the choice was made on:

| | Keep jsDelivr (today) | Self-host under `assets/vendor` |
|---|---|---|
| Integrity | Skulpt: SRI on both files. Pyodide: `pyodide.js` checked by hash in the worker; **its WebAssembly (2.1 MB br) and standard library (2.4 MB) are not checked** | every file is ours, uploaded by the deploy, byte-identical to the npm packages (checked in CI) |
| Size on first use | Skulpt 195 KB br; Pyodide core about 4.7 MB | same bytes |
| Cache | shared jsDelivr cache (browsers now partition caches per site, so no cross-site reuse) | CloudFront, immutable, 1 year |
| Availability | depends on jsDelivr as well as CloudFront | one provider |
| Policy | jsDelivr stays in `script-src` and `connect-src` | `'self'` only |
| Cost | none | about 4.9 MB more in S3 (cents per month); CloudFront transfer for Python runs |
| Licence | Skulpt MIT, Pyodide MPL-2.0 | same; ship their licence files with the copies and list them on #/credits (MPL-2.0 needs the source offer, which npm satisfies) |


