# Dependency licence compliance report

Date: 2026-12-05. Scope: everything Learners Room serves, loads or is built with, at commit time of this report.
This is an engineering review, not legal advice. Items marked **Legal review** need a lawyer's opinion.

> **Update 2026-12-07.** The site no longer uses any AI model. The Anthropic SDK bundle (with `@opentelemetry/api`,
> `standardwebhooks`, `@stablelib/base64` and `fast-sha256` inside it), WebLLM and its `loglevel` dependency, the
> Qwen3.5 weights and WebLLM model libraries, the Coach proxy (`tools/coach-proxy/`) and the build tools used only for
> them (esbuild, wrangler) were removed, with their licence texts and inventory entries. The rows below for those
> packages are historical. The current list is `third_party/inventory.toml` (21 entries) and `THIRD_PARTY_NOTICES.md`.

## How the inventory was built

- **Served from our site.** `assets/vendor/anthropic-sdk-1.17.0.mjs` was rebuilt from `@anthropic-ai/sdk@1.17.0`
  with esbuild 0.28.2 using the steps in `assets/vendor/README.md`. The result was **byte-identical** to the file
  we serve, and esbuild's metafile listed every package inside it: the SDK plus `@opentelemetry/api` 1.10.0,
  `standardwebhooks` 1.3.0, `@stablelib/base64` 1.0.1 and `fast-sha256` 1.3.0.
- **Loaded from CDNs.** Every CDN address in `src/` was collected: Skulpt 1.2.0 and Pyodide 0.29.5 from jsDelivr,
  Geist and Geist Mono from Google Fonts (served as Google Fonts v5). The npm tarballs of the exact versions were
  downloaded and unpacked. Skulpt's minified file contains JSBI; Pyodide's `pyodide-lock.json` names CPython 3.13.2
  and Emscripten 4.0.9. The judge loads no extra Pyodide packages (no `loadPackage` or `micropip` in `src/`).
- **Our own code checked for copied third-party code.** `src/shims/*.py` (heapq, dataclasses, contextlib, abc,
  functools, typing, memfs), `src/judge/harness.py`, `tools/JTrace.java` and `tools/coach-proxy/worker.js` are
  written for this project. The heapq shim, for example, uses its own `_up`/`_down` helpers, not CPython's code.
  The Coach proxy imports nothing.
- **Build and test tools.** From `package.json`, `infra/cdk/requirements*.txt`, every `uses:` and `npx -y` in
  `.github/workflows/`, `assets/vendor/README.md` (esbuild) and `tools/coach-proxy/README.md` (wrangler).
- **Licence texts were read from the files of the versions we use**, not from package metadata, wherever such a
  file exists. Where it does not, the record says so (see findings 2 and 3).

The result is `third_party/inventory.toml` (25 entries), `THIRD_PARTY_NOTICES.md`, `third_party/sbom.cdx.json`
(CycloneDX 1.5) and the licence texts in `assets/licenses/`.

## Inventory

| Name | Version | How it reaches visitors | Licence | Changed by us | What we must do | Status |
| --- | --- | --- | --- | --- | --- | --- |
| @anthropic-ai/sdk | 1.17.0 | served (bundle) | Apache-2.0 | no (bundled, minified) | ship licence text; keep notices; no NOTICE file exists | Fixed (text already shipped; now credited) |
| @opentelemetry/api | 1.10.0 | served (inside SDK bundle) | Apache-2.0 | no | ship licence text | **Fixed**: text was missing, now in `assets/licenses/` |
| standardwebhooks | 1.3.0 | served (inside SDK bundle) | MIT | no | include copyright and permission notice | **Fixed**: was missing |
| @stablelib/base64 | 1.0.1 | served (inside SDK bundle) | MIT | no | include notice | **Fixed**: was missing |
| fast-sha256 | 1.3.0 | served (inside SDK bundle) | Unlicense | no | none | credited |
| Skulpt | 1.2.0 | jsDelivr | MIT | no | notice where redistributed (we link, do not host) | credited |
| JSBI | 3.x inside Skulpt | jsDelivr | Apache-2.0 | no | as above | credited |
| Pyodide | 0.29.5 | jsDelivr | MPL-2.0 | no | file-level copyleft only if we change and distribute its files | credited; no source obligation today |
| CPython | 3.13.2 inside Pyodide | jsDelivr | PSF-2.0 | no | keep PSF notice where redistributed | credited |
| Emscripten runtime | 4.0.9 inside Pyodide | jsDelivr | MIT OR NCSA | no | keep notice where redistributed | credited |
| Geist, Geist Mono | Google Fonts v5 | Google Fonts | OFL-1.1 | no | do not sell the fonts on their own; keep licence with any copy we host | credited |
| unslop | skill, Dec 2026 | not shipped (design guidance) | CC-BY-4.0 | n/a | attribute if material is shared | credited on site and in docs |
| playwright, aws-cdk-lib, constructs, aws-cdk CLI, boto3, moto, pytest, esbuild, wrangler, 4 GitHub Actions | see inventory | never sent to visitors | Apache-2.0 / MIT / MIT OR Apache-2.0 | no | none for use; listed for completeness | listed |

All licences are permissive or weak (file-level) copyleft and all allow commercial use. No GPL, AGPL, SSPL,
"non-commercial" or unknown licences were found, so **no dependency needs replacing**.

## Findings

1. **Bundled transitive licences were missing (Fixed).** The SDK bundle contains four other packages, but only
   the SDK's own licence was shipped. Apache-2.0 and MIT both require the licence or notice to travel with copies.
   Their texts are now in `assets/licenses/`, deployed with the site and linked from the credits page.
2. **`standardwebhooks` licence ambiguity (Requires human verification, low risk).** The npm package (1.3.0)
   contains no licence file and declares MIT. The repository's root `LICENSE` is Apache-2.0, while
   `libraries/javascript/LICENSE` is MIT ("Copyright (c) 2023 Standard Webhooks"); that MIT file was taken from the
   main branch (package 1.4.2), not the 1.3.0 tag. Both licences are permissive, so either way we comply by
   shipping notices. The text we ship is the MIT one, matching the package's declaration.
3. **Pyodide's npm package has no licence file (Recorded).** Its `package.json` says MPL-2.0; the text was taken
   from the 0.29.5 tag of the Pyodide repository. MPL-2.0 only obliges us to publish source for Pyodide files we
   change and distribute. We neither change nor host them.
4. **JSBI version is not stated in Skulpt's bundle (Recorded).** Skulpt 1.2.0 declares `jsbi ^3.1.4`; every 3.x
   release is Apache-2.0 from Google Chrome Labs, so the exact patch version does not change the obligation.
5. **Unslop (Verified).** Its repository licence is CC BY 4.0 (Damir Sokolovsky). It was used as a design-review
   skill; no unslop text or code is in the site. Attribution is given on the credits page and in
   `docs/homepage-redesign/README.md` and `docs/dsa-visual-lessons/README.md`, which goes beyond what CC BY 4.0
   strictly requires for unshared material.
6. **Third-party CDNs see visitors' IP addresses (Legal review, privacy).** Google Fonts and jsDelivr receive the
   visitor's IP address and user agent when a page loads fonts or the Python runtimes. The Privacy Policy draft
   discloses this. Courts in some EU countries have found loading Google Fonts without consent unlawful under GDPR.
   Self-hosting Geist (allowed by the OFL) and the two runtimes would remove this. It is recommended, not done,
   because it changes deployment size and caching.
7. **No hidden third-party code found** in shims, the judge harness, the Java tracer or the Coach proxy.
8. **Images.** `assets/home/*.webp` are screenshots of Learners Room itself (earlier audit); icons are inline SVG
   drawn for the site. No stock images, logos or icon packs are used.

## Automated check (CI)

`python tools/licenses.py --check` runs in the `checks` workflow. It fails the build when:

- `src/` loads a jsDelivr package or Google Fonts family that no "loaded" entry lists, version included;
- `assets/vendor/` holds a file no "shipped" entry lists, or a listed file's version differs;
- `package.json`, `infra/cdk/requirements*.txt` or a workflow uses a package or action the inventory lacks, or a
  pinned version differs;
- a licence is not on the allowed list (MIT, Apache-2.0, MPL-2.0, OFL-1.1, PSF-2.0, Unlicense, NCSA, CC-BY-4.0);
- a shipped, loaded or guidance entry has no licence text;
- `THIRD_PARTY_NOTICES.md` or the SBOM are out of date.

`tests/test_licenses.py` proves the check catches a missing entry, a version drift, a disallowed licence and an
unlisted build tool. `tests/e2e/check_credits.cjs` opens the credits page and fetches every linked licence text.

## Limits

- The check reads what the code declares. A library pasted into a source file by hand would not be caught; code
  review still matters.
- Licence texts for build-only tools were not copied into the repository, since they are never distributed;
  their records cite package metadata or the upstream `LICENSE`.
- This report does not cover content (lesson text, problem statements, curriculum selection). That is covered by
  the copyright review and the System Design, Important 150 and book-reference work.
