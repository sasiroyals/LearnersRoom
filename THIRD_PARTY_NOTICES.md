# Third-party notices

Learners Room's own code and content are covered by [LICENSE](LICENSE). The software, fonts and materials below
belong to their authors and stay under their own licences; nothing in Learners Room's licence changes or limits them.

This file is written by `python tools/licenses.py` from `third_party/inventory.toml`. Do not edit it by hand.
The full licence texts are in [assets/licenses/](assets/licenses/) and are served at
`https://learners-room.com/assets/licenses/`. The site lists the same credits at `#/credits`.


## Served from learners-room.com

### @anthropic-ai/sdk 1.17.0

- **What it does:** Official Anthropic TypeScript SDK. The AI Coach uses it to call Claude. Bundled into one browser module.
- **Source:** https://github.com/anthropics/anthropic-sdk-typescript
- **Licence:** Apache-2.0
- **Copyright:** Copyright 2023 Anthropic, PBC.
- **Licence text:** assets/licenses/anthropic-sdk-1.17.0-Apache-2.0.txt
- **Licence text taken from:** LICENSE in the npm package @anthropic-ai/sdk@1.17.0 (identical to assets/vendor/anthropic-sdk-LICENSE.txt)
- **Modified by us:** No source changes. Bundled and minified with esbuild 0.28.2 (rebuilt on 2026-12-05 from the steps in assets/vendor/README.md: byte-identical).
- **Obligations:** Keep a copy of the Apache-2.0 licence with the copy we serve; keep copyright notices; the package has no NOTICE file.

### @electric-sql/pglite 0.6.2

- **What it does:** PostgreSQL compiled to WebAssembly. The SQL lessons, Playground and practice problems run students' queries on it inside their own browser. Loaded only when a SQL page opens. Includes its pageinspect extension, which lets the indexing lessons draw real B-tree pages.
- **Source:** https://github.com/electric-sql/pglite
- **Licence:** Apache-2.0
- **Copyright:** Copyright ElectricSQL contributors
- **Licence text:** assets/licenses/pglite-0.6.2-Apache-2.0.txt
- **Licence text taken from:** LICENSE in the npm package @electric-sql/pglite@0.6.2. PGlite is dual-licensed Apache-2.0 or PostgreSQL; we use it under Apache-2.0.
- **Modified by us:** No. The package's dist files (index.js, its chunk files, the WebAssembly, data files and contrib/pageinspect.js) are copied as published; source maps, CommonJS and type files are left out.
- **Obligations:** Keep a copy of the Apache-2.0 licence with the copy we serve; keep copyright notices; the package has no NOTICE file.

### PostgreSQL 19.0

- **What it does:** The PostgreSQL database server that PGlite compiles to WebAssembly (pglite.wasm, pglite.data, initdb.wasm, pageinspect.tar.gz).
- **Source:** https://github.com/electric-sql/postgres-pglite
- **Licence:** PostgreSQL
- **Copyright:** Portions Copyright (c) 1996-2021, PostgreSQL Global Development Group; Portions Copyright (c) 1994, The Regents of the University of California
- **Licence text:** assets/licenses/postgresql-19.0-PostgreSQL.txt
- **Licence text taken from:** POSTGRES-LICENSE in the PGlite repository (main branch, 2026-12-07); PGlite's own changes to the Postgres source are under the same licence.
- **Modified by us:** Not by us. Built by the PGlite project; the version string reads 'PostgreSQL 19.0 (PGlite 0.6.2)'.
- **Inside:** @electric-sql/pglite
- **Obligations:** Keep the copyright notice and the licence's paragraphs with the copy we serve.

### @opentelemetry/api 1.10.0

- **What it does:** Tracing interface the Anthropic SDK imports. esbuild placed it inside the same bundle.
- **Source:** https://github.com/open-telemetry/opentelemetry-js
- **Licence:** Apache-2.0
- **Copyright:** Copyright The OpenTelemetry Authors
- **Licence text:** assets/licenses/opentelemetry-api-1.10.0-Apache-2.0.txt
- **Licence text taken from:** LICENSE in the npm package @opentelemetry/api@1.10.0
- **Modified by us:** No. Bundled and minified with the SDK.
- **Inside:** @anthropic-ai/sdk
- **Obligations:** Keep the Apache-2.0 licence with the bundle; no NOTICE file in the package.

### standardwebhooks 1.3.0

- **What it does:** Webhook signature helper the Anthropic SDK imports; inside the same bundle.
- **Source:** https://github.com/standard-webhooks/standard-webhooks/tree/main/libraries/javascript
- **Licence:** MIT
- **Copyright:** Copyright (c) 2023 Standard Webhooks
- **Licence text:** assets/licenses/standardwebhooks-1.3.0-MIT.txt
- **Licence text taken from:** The npm package (1.3.0) has no licence file and declares MIT in package.json. Text taken from libraries/javascript/LICENSE on the repository's main branch (package 1.4.2 on 2026-12-05). Note: the repository root LICENSE is Apache-2.0; the JavaScript library's own folder is MIT.
- **Modified by us:** No. Bundled and minified with the SDK.
- **Inside:** @anthropic-ai/sdk
- **Obligations:** Include the copyright and permission notice.

### @stablelib/base64 1.0.1

- **What it does:** Base64 helper used by standardwebhooks; inside the same bundle.
- **Source:** https://github.com/StableLib/stablelib
- **Licence:** MIT
- **Copyright:** Copyright (C) 2016 Dmitry Chestnykh
- **Licence text:** assets/licenses/stablelib-base64-1.0.1-MIT.txt
- **Licence text taken from:** LICENSE in the npm package @stablelib/base64@1.0.1
- **Modified by us:** No. Bundled and minified with the SDK.
- **Inside:** standardwebhooks
- **Obligations:** Include the copyright and permission notice.

### fast-sha256 1.3.0

- **What it does:** SHA-256 used by standardwebhooks; inside the same bundle.
- **Source:** https://github.com/dchest/fast-sha256-js
- **Licence:** Unlicense
- **Copyright:** Dedicated to the public domain by its author (Dmitry Chestnykh)
- **Licence text:** assets/licenses/fast-sha256-1.3.0-Unlicense.txt
- **Licence text taken from:** LICENSE in the npm package fast-sha256@1.3.0
- **Modified by us:** No. Bundled and minified with the SDK.
- **Inside:** standardwebhooks
- **Obligations:** None. Credited as a courtesy.

### @mlc-ai/web-llm 0.2.89

- **What it does:** WebLLM: runs an open-weight language model in the browser on WebGPU. Tony's on-device model uses it; it is downloaded only after a learner turns the model on in Tony's settings. Bundled into one browser module.
- **Source:** https://github.com/mlc-ai/web-llm
- **Licence:** Apache-2.0
- **Copyright:** Copyright 2023-2026 WebLLM Team
- **Licence text:** assets/licenses/web-llm-0.2.89-Apache-2.0.txt
- **Licence text taken from:** LICENSE in the npm package @mlc-ai/web-llm@0.2.89 (also copied to assets/vendor/web-llm-LICENSE.txt)
- **Modified by us:** No source changes. The package's own bundle (lib/index.js) re-exported and minified with esbuild 0.28.2 on 2026-12-07; steps in assets/vendor/README.md.
- **Obligations:** Keep the Apache-2.0 licence with the copy we serve; keep copyright notices; the package's LICENSE lists the third-party parts it bundles.

### @mlc-ai/web-runtime 0.28.0-dev2

- **What it does:** Apache TVM's WebGPU/WebAssembly runtime, built into WebLLM's bundle.
- **Source:** https://github.com/apache/tvm/tree/main/web
- **Licence:** Apache-2.0
- **Copyright:** The Apache Software Foundation and TVM contributors
- **Licence text:** assets/licenses/web-llm-0.2.89-Apache-2.0.txt
- **Licence text taken from:** The npm package @mlc-ai/web-runtime@0.28.0-dev2 ships no licence file; its package.json says Apache-2.0. Standard Apache-2.0 text, as in WebLLM's LICENSE.
- **Modified by us:** No. Inside WebLLM's own bundle.
- **Inside:** @mlc-ai/web-llm
- **Obligations:** Apache-2.0 notice with the bundle; credited here.

### @mlc-ai/web-tokenizers 0.1.6

- **What it does:** Tokenizers compiled to WebAssembly (from mlc-ai/tokenizers-cpp, which wraps Hugging Face tokenizers and SentencePiece, both Apache-2.0), built into WebLLM's bundle.
- **Source:** https://github.com/mlc-ai/tokenizers-cpp
- **Licence:** Apache-2.0
- **Copyright:** MLC contributors; Hugging Face; Google (SentencePiece)
- **Licence text:** assets/licenses/web-llm-0.2.89-Apache-2.0.txt
- **Licence text taken from:** The npm package @mlc-ai/web-tokenizers@0.1.6 ships no licence file; its package.json says Apache-2.0. Standard Apache-2.0 text, as in WebLLM's LICENSE.
- **Modified by us:** No. Inside WebLLM's own bundle.
- **Inside:** @mlc-ai/web-llm
- **Obligations:** Apache-2.0 notice with the bundle; credited here.

### @mlc-ai/web-xgrammar 0.1.27

- **What it does:** XGrammar compiled to WebAssembly: keeps a model's output to a JSON schema. Built into WebLLM's bundle.
- **Source:** https://github.com/mlc-ai/xgrammar
- **Licence:** Apache-2.0
- **Copyright:** XGrammar contributors
- **Licence text:** assets/licenses/web-llm-0.2.89-Apache-2.0.txt
- **Licence text taken from:** The npm package @mlc-ai/web-xgrammar@0.1.27 ships no licence file; its package.json says Apache-2.0. Standard Apache-2.0 text, as in WebLLM's LICENSE.
- **Modified by us:** No. Inside WebLLM's own bundle.
- **Inside:** @mlc-ai/web-llm
- **Obligations:** Apache-2.0 notice with the bundle; credited here.

### loglevel 1.9.2

- **What it does:** Small logging helper WebLLM imports; inside the same bundle.
- **Source:** https://github.com/pimterry/loglevel
- **Licence:** MIT
- **Copyright:** Copyright (c) 2013 Tim Perry
- **Licence text:** assets/licenses/loglevel-1.9.2-MIT.txt
- **Licence text taken from:** LICENSE-MIT in the npm package loglevel@1.9.2
- **Modified by us:** No. Inside WebLLM's own bundle.
- **Inside:** @mlc-ai/web-llm
- **Obligations:** Include the MIT notice where redistributed; credited here.

## Downloaded by the browser from public CDNs (we do not host copies)

### Qwen3.5 0.8B, 2B and 4B (MLC q4f16_1 / q4f32_1 builds) mlc-ai/Qwen3.5-*-MLC as listed by WebLLM 0.2.89

- **What it does:** Open-weight language models from the Qwen team. When a learner turns on Tony's on-device model, their browser downloads the chosen size (0.42 GB, 1.06 GB or 2.37 GB, read from each model's tensor-cache.json on 2026-12-07) from Hugging Face into its own storage. We do not host a copy.
- **Source:** https://huggingface.co/Qwen/Qwen3.5-2B
- **Licence:** Apache-2.0
- **Copyright:** Copyright 2026 Alibaba Cloud
- **Licence text:** assets/licenses/qwen3.5-Apache-2.0.txt
- **Licence text taken from:** LICENSE of Qwen/Qwen3.5-0.8B, Qwen/Qwen3.5-2B and Qwen/Qwen3.5-4B on Hugging Face (byte-identical, SHA-256 50cbab8a...6b32 on 2026-12-07). The mlc-ai conversion repositories state no licence of their own; they are quantised conversions of these Apache-2.0 weights.
- **Modified by us:** Quantised to 4 bits and compiled for WebGPU by the MLC project; we use their builds unchanged.
- **Obligations:** Apache-2.0: keep the licence and notices when redistributing. We do not redistribute the weights; learners download them from Hugging Face. Credited here.

### WebLLM model libraries (binary-mlc-llm-libs) v0_2_87/base, as referenced by WebLLM 0.2.89

- **What it does:** Compiled WebGPU kernels for each Qwen3.5 model, downloaded with the model from GitHub when a learner turns it on.
- **Source:** https://github.com/mlc-ai/binary-mlc-llm-libs
- **Licence:** Apache-2.0
- **Copyright:** MLC contributors
- **Licence text:** assets/licenses/web-llm-0.2.89-Apache-2.0.txt
- **Licence text taken from:** OPEN ITEM: the repository declares no licence and has no LICENSE file (GitHub API, checked 2026-12-07). The files are build output of MLC-LLM and Apache TVM (both Apache-2.0), published by the MLC project for WebLLM. Recorded as Apache-2.0 pending confirmation from the MLC project, or until we compile the libraries ourselves with MLC-LLM; see docs/tony/README.md.
- **Modified by us:** No.
- **Obligations:** Apache-2.0 notice; credited here.

### Skulpt 1.2.0

- **What it does:** Python in the browser. Runs and traces lesson code and Practice problems.
- **Source:** https://github.com/skulpt/skulpt
- **Licence:** MIT
- **Copyright:** Copyright (c) 2009-2016 Scott Graham and contributors to the Skulpt Project
- **Licence text:** assets/licenses/skulpt-1.2.0.txt
- **Licence text taken from:** LICENSE in the npm package skulpt@1.2.0
- **Modified by us:** No. Our own Python modules in src/shims/ are given to it at run time; Skulpt itself is unchanged.
- **Obligations:** Include the copyright and permission notice where the software is redistributed. We link to the public CDN copy; credited here.

### JSBI 3.x (built into Skulpt 1.2.0, which declares ^3.1.4)

- **What it does:** BigInt library compiled into skulpt.min.js.
- **Source:** https://github.com/GoogleChromeLabs/jsbi
- **Licence:** Apache-2.0
- **Copyright:** Copyright Google Chrome Labs (the JSBI licence file itself has no copyright line)
- **Licence text:** assets/licenses/jsbi-Apache-2.0.txt
- **Licence text taken from:** LICENSE in the npm package jsbi@3.1.4. Skulpt's minified file does not name the exact 3.x version.
- **Modified by us:** No.
- **Inside:** Skulpt
- **Obligations:** Apache-2.0 notice where redistributed; credited here.

### Pyodide 0.29.5

- **What it does:** CPython compiled to WebAssembly. Runs the Important 150 judge in the browser.
- **Source:** https://github.com/pyodide/pyodide
- **Licence:** MPL-2.0
- **Copyright:** The Pyodide contributors (the MPL-2.0 licence file has no copyright line)
- **Licence text:** assets/licenses/pyodide-0.29.5-MPL-2.0.txt
- **Licence text taken from:** LICENSE at the 0.29.5 tag of github.com/pyodide/pyodide. The npm package pyodide@0.29.5 ships no licence file; its package.json says MPL-2.0.
- **Modified by us:** No. We load the unmodified files from jsDelivr; our judge harness (src/judge/harness.py) is our own code run inside it.
- **Obligations:** MPL-2.0 is file-level copyleft: if we ever changed and distributed Pyodide's own files, those files' source would have to be available under MPL-2.0. We do not modify or host them.

### CPython 3.13.2 (inside Pyodide 0.29.5)

- **What it does:** The Python interpreter and standard library that Pyodide runs.
- **Source:** https://github.com/python/cpython
- **Licence:** PSF-2.0
- **Copyright:** Copyright (c) 2001 Python Software Foundation; All Rights Reserved
- **Licence text:** assets/licenses/cpython-3.13.2-PSF.txt
- **Licence text taken from:** LICENSE at the v3.13.2 tag of github.com/python/cpython (version read from pyodide-lock.json)
- **Modified by us:** Built for WebAssembly by the Pyodide project; not changed by us.
- **Inside:** Pyodide
- **Obligations:** Keep the PSF licence and copyright notice where redistributed; credited here.

### Emscripten runtime 4.0.9 (inside Pyodide 0.29.5)

- **What it does:** The WebAssembly toolchain whose runtime code is compiled into Pyodide.
- **Source:** https://github.com/emscripten-core/emscripten
- **Licence:** MIT OR NCSA
- **Copyright:** Copyright (c) 2010-2014 Emscripten authors
- **Licence text:** assets/licenses/emscripten-4.0.9.txt
- **Licence text taken from:** LICENSE at the 4.0.9 tag of github.com/emscripten-core/emscripten (version read from pyodide-lock.json)
- **Modified by us:** No.
- **Inside:** Pyodide
- **Obligations:** Keep the notice where redistributed; credited here.

### Geist and Geist Mono Google Fonts v5

- **What it does:** The site's typefaces, served by Google Fonts.
- **Source:** https://github.com/vercel/geist-font
- **Licence:** OFL-1.1
- **Copyright:** Copyright 2024 The Geist Project Authors
- **Licence text:** assets/licenses/geist-OFL-1.1.txt
- **Licence text taken from:** ofl/geist/OFL.txt in github.com/google/fonts (Geist Mono's OFL.txt is identical)
- **Modified by us:** No. Fonts are not changed, renamed or sold on their own.
- **Obligations:** OFL-1.1: the fonts may be used commercially; they may not be sold by themselves; keep the copyright and licence with any copy of the font files (we host none).

## Used as guidance only (nothing redistributed)

### unslop skill used 2026-12-01 to 2026-12-04

- **What it does:** A Claude design-review skill used to plan the site's visual direction. None of its text or code is in the site.
- **Source:** https://github.com/heydamir/unslop
- **Licence:** CC-BY-4.0
- **Copyright:** Damir Sokolovsky
- **Licence text:** assets/licenses/unslop-CC-BY-4.0.txt
- **Licence text taken from:** LICENSE in github.com/heydamir/unslop (main branch, 2026-12-05)
- **Modified by us:** Not redistributed.
- **Obligations:** CC BY 4.0 asks for attribution when the material or an adaptation of it is shared. We credit it on the Open-source credits page and in docs/homepage-redesign/README.md and docs/dsa-visual-lessons/README.md.

## Build, test and deploy tools (never sent to visitors)

### playwright 1.47.2

- **What it does:** Browser tests (npm run test:e2e).
- **Source:** https://github.com/microsoft/playwright
- **Licence:** Apache-2.0
- **Copyright:** Copyright (c) Microsoft Corporation
- **Licence text taken from:** LICENSE and NOTICE in the npm package playwright@1.47.2
- **Modified by us:** No.

### mingo 7.2.8

- **What it does:** Test oracle only: an independent MongoDB query implementation the NoSQL document engine is compared with (tests/nosql/doc.test.cjs). Not shipped in the site.
- **Source:** https://github.com/kofrasa/mingo
- **Licence:** MIT
- **Copyright:** Copyright (c) 2013-2025 Francis Asante
- **Licence text taken from:** LICENSE in the npm package mingo@7.2.8
- **Modified by us:** No.

### aws-cdk-lib 2.278.0

- **What it does:** Defines the accounts backend (infra/cdk).
- **Source:** https://github.com/aws/aws-cdk
- **Licence:** Apache-2.0
- **Copyright:** Copyright Amazon.com, Inc. or its affiliates
- **Licence text taken from:** PyPI metadata for aws-cdk-lib 2.278.0
- **Modified by us:** No.

### constructs >=10.0.0,<11.0.0

- **What it does:** Required by aws-cdk-lib.
- **Source:** https://github.com/aws/constructs
- **Licence:** Apache-2.0
- **Copyright:** Copyright Amazon.com, Inc. or its affiliates
- **Licence text taken from:** PyPI metadata for constructs 10.8.1
- **Modified by us:** No.

### boto3 unpinned (AWS Lambda's built-in copy at run time)

- **What it does:** AWS SDK for Python. The progress API Lambda uses the copy AWS provides; tests use pip's copy.
- **Source:** https://github.com/boto/boto3
- **Licence:** Apache-2.0
- **Copyright:** Copyright Amazon.com, Inc. or its affiliates
- **Licence text taken from:** PyPI metadata for boto3 1.44.19
- **Modified by us:** No. Not packaged with our Lambda code.

### moto >=5

- **What it does:** Local AWS stand-in for the accounts tests.
- **Source:** https://github.com/getmoto/moto
- **Licence:** Apache-2.0
- **Copyright:** Copyright 2012 Steve Pulec
- **Licence text taken from:** PyPI metadata for moto 5.2.6
- **Modified by us:** No.

### pytest unpinned

- **What it does:** Runs the Python test suites.
- **Source:** https://github.com/pytest-dev/pytest
- **Licence:** MIT
- **Copyright:** Copyright (c) 2004 Holger Krekel and others
- **Licence text taken from:** PyPI metadata for pytest 9.2.0
- **Modified by us:** No.

### actions/checkout v4

- **What it does:** GitHub Actions step.
- **Source:** https://github.com/actions/checkout
- **Licence:** MIT
- **Copyright:** Copyright (c) 2018 GitHub, Inc. and contributors
- **Licence text taken from:** LICENSE in github.com/actions/checkout
- **Modified by us:** No.

### actions/setup-node v4

- **What it does:** GitHub Actions step.
- **Source:** https://github.com/actions/setup-node
- **Licence:** MIT
- **Copyright:** Copyright (c) 2018 GitHub, Inc. and contributors
- **Licence text taken from:** LICENSE in github.com/actions/setup-node
- **Modified by us:** No.

### actions/setup-python v5

- **What it does:** GitHub Actions step.
- **Source:** https://github.com/actions/setup-python
- **Licence:** MIT
- **Copyright:** Copyright (c) 2018 GitHub, Inc. and contributors
- **Licence text taken from:** LICENSE in github.com/actions/setup-python
- **Modified by us:** No.

### aws-actions/configure-aws-credentials v5

- **What it does:** GitHub Actions step that signs the deploy in to AWS.
- **Source:** https://github.com/aws-actions/configure-aws-credentials
- **Licence:** MIT
- **Copyright:** Copyright (c) 2019-2022 Amazon.com, Inc. or its affiliates
- **Licence text taken from:** LICENSE in github.com/aws-actions/configure-aws-credentials
- **Modified by us:** No.

### aws-cdk 2

- **What it does:** CDK command-line tool; CI runs `npx -y aws-cdk@2 synth` to check the accounts stack.
- **Source:** https://github.com/aws/aws-cdk-cli
- **Licence:** Apache-2.0
- **Copyright:** Copyright Amazon.com, Inc. or its affiliates
- **Licence text taken from:** npm metadata for aws-cdk 2.1149.0
- **Modified by us:** No.

### esbuild 0.28.2

- **What it does:** Bundled the Anthropic SDK into assets/vendor/anthropic-sdk-1.17.0.mjs (steps in assets/vendor/README.md).
- **Source:** https://github.com/evanw/esbuild
- **Licence:** MIT
- **Copyright:** Copyright (c) 2020 Evan Wallace
- **Licence text taken from:** npm metadata for esbuild 0.28.2
- **Modified by us:** No.

### wrangler unpinned (run with npx when deploying the optional Coach proxy)

- **What it does:** Cloudflare's tool for deploying tools/coach-proxy (optional; not part of the AWS deploy).
- **Source:** https://github.com/cloudflare/workers-sdk
- **Licence:** MIT OR Apache-2.0
- **Copyright:** Copyright Cloudflare, Inc.
- **Licence text taken from:** npm metadata for wrangler 4.171.0
- **Modified by us:** No.
