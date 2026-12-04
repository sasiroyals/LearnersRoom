# Vendored libraries

`anthropic-sdk-1.17.0.mjs` is the official Anthropic TypeScript SDK (`@anthropic-ai/sdk` 1.17.0, Apache-2.0, see
`anthropic-sdk-LICENSE.txt`) bundled as one browser ES module. The AI Coach (`src/js/30-coach.js`) imports it only
when someone opens the Coach, so other pages do not download it.

To rebuild it (for example, to update the SDK):

```bash
mkdir /tmp/sdk && cd /tmp/sdk && npm init -y && npm i @anthropic-ai/sdk@<version> esbuild
echo 'export { default } from "@anthropic-ai/sdk"; export * from "@anthropic-ai/sdk";' > entry.mjs
npx esbuild entry.mjs --bundle --format=esm --platform=browser --minify --outfile=anthropic-sdk-<version>.mjs
```

Then copy the file here, update `CX_SDK` in `src/js/30-coach.js` and the test in `tests/e2e/check_coach.cjs`.
