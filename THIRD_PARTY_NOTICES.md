# Third-party notices

Learners Room's own code and content are covered by [LICENSE](LICENSE). The software, fonts and materials below
belong to their authors and stay under their own licences; nothing in Learners Room's licence changes or limits them.

This file is written by `python tools/licenses.py` from `third_party/inventory.toml`. Do not edit it by hand.
The full licence texts are in [assets/licenses/](assets/licenses/) and are served at
`https://learners-room.com/assets/licenses/`. The site lists the same credits at `#/credits`.


## Served from learners-room.com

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

### Skulpt 1.2.0

- **What it does:** Python in the browser. Runs and traces lesson code and Practice problems.
- **Source:** https://github.com/skulpt/skulpt
- **Licence:** MIT
- **Copyright:** Copyright (c) 2009-2016 Scott Graham and contributors to the Skulpt Project
- **Licence text:** assets/licenses/skulpt-1.2.0.txt
- **Licence text taken from:** LICENSE in the npm package skulpt@1.2.0
- **Modified by us:** No. Our own Python modules in src/shims/ are given to it at run time; Skulpt itself is unchanged.
- **Obligations:** Include the copyright and permission notice where the software is redistributed. We serve unchanged copies of the npm files (since Phase 2); the licence text is served with them and credited here.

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
- **Modified by us:** No. We serve unmodified copies of the npm package's runtime files from our own site (since Phase 2; tools/sri.py checks them byte for byte against npm); our judge harness (src/judge/harness.py) is our own code run inside it.
- **Obligations:** MPL-2.0 is file-level copyleft. We distribute Pyodide's files unmodified, with the licence text and a pointer to their source (github.com/pyodide/pyodide and the npm package pyodide@0.29.5) on the credits page. If we ever changed one of its files, that file's source would have to be available under MPL-2.0.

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

### Geist and Geist Mono 5.3.1

- **What it does:** The site's typefaces: the variable woff2 files of the npm packages @fontsource-variable/geist and @fontsource-variable/geist-mono 5.3.1, served from our own site since Phase 2 (they were loaded from Google Fonts before).
- **Source:** https://github.com/vercel/geist-font (packaged by https://github.com/fontsource/font-files)
- **Licence:** OFL-1.1
- **Copyright:** Copyright 2024 The Geist Project Authors
- **Licence text:** assets/licenses/geist-5.3.1.txt
- **Licence text taken from:** LICENSE in the npm packages @fontsource-variable/geist@5.3.1 (geist-5.3.1.txt) and @fontsource-variable/geist-mono@5.3.1 (geist-mono-5.3.1.txt)
- **Modified by us:** No. Unchanged copies of the npm files; not renamed, not sold on their own.
- **Obligations:** OFL-1.1: the fonts may be used commercially; they may not be sold by themselves; keep the copyright and licence with any copy of the font files (assets/licenses/, credited here).

## Downloaded by the browser from public CDNs (we do not host copies)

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

### playwright 1.63.0

- **What it does:** Browser tests (npm run test:e2e).
- **Source:** https://github.com/microsoft/playwright
- **Licence:** Apache-2.0
- **Copyright:** Copyright (c) Microsoft Corporation
- **Licence text taken from:** LICENSE and NOTICE in the npm package playwright@1.63.0
- **Modified by us:** No.

### axe-core 4.14.1

- **What it does:** Test only: the accessibility rules engine the axe browser suite runs on key screens (tests/e2e/check_axe.cjs). Not shipped in the site.
- **Source:** https://github.com/dequelabs/axe-core
- **Licence:** MPL-2.0
- **Copyright:** Copyright (c) 2015 - 2026 Deque Systems, Inc.
- **Licence text taken from:** LICENSE in the npm package axe-core@4.14.1
- **Modified by us:** No.

### lighthouse 13.7.0

- **What it does:** CI only: measures Home, a lesson and an Important 150 problem against the Phase 2 speed budgets (tools/lighthouse_budget.cjs). Not shipped in the site.
- **Source:** https://github.com/GoogleChrome/lighthouse
- **Licence:** Apache-2.0
- **Copyright:** Copyright Google LLC
- **Licence text taken from:** LICENSE in the npm package lighthouse@13.7.0
- **Modified by us:** No.

### mingo 7.2.8

- **What it does:** Test oracle only: an independent MongoDB query implementation the NoSQL document engine is compared with (tests/nosql/doc.test.cjs). Not shipped in the site.
- **Source:** https://github.com/kofrasa/mingo
- **Licence:** MIT
- **Copyright:** Copyright (c) 2013-2025 Francis Asante
- **Licence text taken from:** LICENSE in the npm package mingo@7.2.8
- **Modified by us:** No.

### acorn 8.15.0

- **What it does:** Build check only: parses src/js so tools/check_modules.cjs can enforce the bundle rules (no cross-file wrapping, no duplicate names). Not shipped in the site.
- **Source:** https://github.com/acornjs/acorn
- **Licence:** MIT
- **Copyright:** Copyright (C) 2012-2022 by various contributors (see AUTHORS)
- **Licence text taken from:** LICENSE in the npm package acorn@8.15.0
- **Modified by us:** No.

### esbuild 0.28.2

- **What it does:** Build only: build.py bundles src/js (ES modules) into the shell module, the track bundles and their shared chunks (Phase 2B, owner's choice). Its output is our own code; esbuild itself is not shipped in the site.
- **Source:** https://github.com/evanw/esbuild
- **Licence:** MIT
- **Copyright:** Copyright (c) 2020 Evan Wallace
- **Licence text taken from:** LICENSE.md in the npm package esbuild@0.28.2
- **Modified by us:** No.

### acorn-walk 8.3.4

- **What it does:** Build check only: walks the syntax trees acorn makes, for tools/check_modules.cjs. Not shipped in the site.
- **Source:** https://github.com/acornjs/acorn
- **Licence:** MIT
- **Copyright:** Copyright (C) 2012-2020 by various contributors (see AUTHORS)
- **Licence text taken from:** LICENSE in the npm package acorn-walk@8.3.4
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

### cryptography 50.0.1

- **What it does:** Test-only: checks the premium pass signature (infra/cdk/lambda/premium) against an independent RSA implementation. Not shipped.
- **Source:** https://github.com/pyca/cryptography
- **Licence:** Apache-2.0
- **Copyright:** Copyright (c) Individual contributors
- **Licence text taken from:** PyPI metadata for cryptography 50.0.1 (dual-licensed Apache-2.0 OR BSD-3-Clause; used under Apache-2.0)
- **Modified by us:** No.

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

### actions/checkout 11d5960a326750d5838078e36cf38b85af677262

- **What it does:** GitHub Actions step (release v4, pinned by commit).
- **Source:** https://github.com/actions/checkout
- **Licence:** MIT
- **Copyright:** Copyright (c) 2018 GitHub, Inc. and contributors
- **Licence text taken from:** LICENSE in github.com/actions/checkout
- **Modified by us:** No.

### actions/setup-node 49933ea5288caeca8642d1e84afbd3f7d6820020

- **What it does:** GitHub Actions step (release v4, pinned by commit).
- **Source:** https://github.com/actions/setup-node
- **Licence:** MIT
- **Copyright:** Copyright (c) 2018 GitHub, Inc. and contributors
- **Licence text taken from:** LICENSE in github.com/actions/setup-node
- **Modified by us:** No.

### actions/setup-python a26af69be951a213d495a4c3e4e4022e16d87065

- **What it does:** GitHub Actions step (release v5, pinned by commit).
- **Source:** https://github.com/actions/setup-python
- **Licence:** MIT
- **Copyright:** Copyright (c) 2018 GitHub, Inc. and contributors
- **Licence text taken from:** LICENSE in github.com/actions/setup-python
- **Modified by us:** No.

### actions/upload-artifact ea165f8d65b6e75b540449e92b4886f43607fa02

- **What it does:** GitHub Actions step (release v4.6.2, pinned by commit): uploads test evidence when a CI suite fails.
- **Source:** https://github.com/actions/upload-artifact
- **Licence:** MIT
- **Copyright:** Copyright (c) 2018 GitHub, Inc. and contributors
- **Licence text taken from:** LICENSE in github.com/actions/upload-artifact
- **Modified by us:** No.

### aws-actions/configure-aws-credentials 61815dcd50bd041e203e49132bacad1fd04d2708

- **What it does:** GitHub Actions step that signs the deploy in to AWS (release v5, pinned by commit).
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
