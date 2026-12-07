# Vendored libraries

`anthropic-sdk-1.17.0.mjs` is the official Anthropic TypeScript SDK (`@anthropic-ai/sdk` 1.17.0, Apache-2.0, see
`anthropic-sdk-LICENSE.txt`) bundled as one browser ES module. The AI Coach (`src/js/30-coach.js`) imports it only
when someone opens the Coach, so other pages do not download it.

esbuild also places four of the SDK's own dependencies inside the bundle: `@opentelemetry/api` 1.10.0 (Apache-2.0),
`standardwebhooks` 1.3.0 (MIT), `@stablelib/base64` 1.0.1 (MIT) and `fast-sha256` 1.3.0 (Unlicense). Their licence
texts are in `assets/licenses/`, and all five are listed in `third_party/inventory.toml` and on the site's
Open-source credits page. The bundle was rebuilt with esbuild 0.28.2 on 2026-12-05 using the steps below and came
out byte-identical, so no source changes were made.

To rebuild it (for example, to update the SDK):

```bash
mkdir /tmp/sdk && cd /tmp/sdk && npm init -y && npm i @anthropic-ai/sdk@<version> esbuild
echo 'export { default } from "@anthropic-ai/sdk"; export * from "@anthropic-ai/sdk";' > entry.mjs
npx esbuild entry.mjs --bundle --format=esm --platform=browser --minify --outfile=anthropic-sdk-<version>.mjs
```

Then copy the file here, update `CX_SDK` in `src/js/30-coach.js` and the test in `tests/e2e/check_tony.cjs`.
Add `--metafile=meta.json` to the esbuild command to see which packages went into the bundle, and update their
entries (versions and licence texts) in `third_party/inventory.toml`; `python tools/licenses.py --check` must pass.

## WebLLM (Tony's on-device model runtime)

`web-llm-0.2.89.mjs` is `@mlc-ai/web-llm` 0.2.89 (Apache-2.0, see `web-llm-LICENSE.txt`) bundled as one browser ES
module. Tony (`src/js/35-tony-llm.js`) imports it only when a learner turns the on-device model on, and the worker
`assets/tony/llm-worker.mjs` imports the same file. The bundle also contains `@mlc-ai/web-runtime`,
`@mlc-ai/web-tokenizers`, `@mlc-ai/web-xgrammar` and `loglevel`; all are listed in `third_party/inventory.toml`.
Model weights and compiled model libraries are not shipped: the browser downloads them from Hugging Face and the
`mlc-ai/binary-mlc-llm-libs` repository when the learner chooses a model.

To rebuild it:

```bash
mkdir /tmp/wlb && cd /tmp/wlb && npm init -y && npm i @mlc-ai/web-llm@<version> esbuild
echo 'export * from "@mlc-ai/web-llm";' > entry.mjs
npx esbuild entry.mjs --bundle --format=esm --platform=browser --minify --metafile=meta.json --outfile=web-llm-<version>.mjs
```

Then copy the file here and update `TL_VENDOR` in `src/js/35-tony-llm.js`, the import in
`assets/tony/llm-worker.mjs`, and the inventory entries.
