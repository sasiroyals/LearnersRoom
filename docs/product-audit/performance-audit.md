# Performance notes (d0f4f8b)
- index.html raw 12,333,713 B. Compressed sizes measured locally: gzip -9 3,489,579 B; Brotli q5 3,149,497 B; q9 2,963,316 B (1.5 s to compress); q11 2,708,583 B (28 s). Previous audit (aaf53e0): 9,376,007 B raw, 3,089,846 B as served by CloudFront (Brotli), 2,208,481 B at q9.
- Production currently serves it UNCOMPRESSED (12,334,013 B transferred) because the object exceeds CloudFront's 10,000,000-byte compression limit (AWS docs). Deploy uploads index.html with cache-control "no-cache" (deploy-aws.yml), so every visit revalidates and every deploy forces a full 12.3 MB download.
- Fix that needs no architecture change: pre-compress at deploy (Brotli q11 = 2.71 MB) and upload with Content-Encoding: br (+ gzip variant), or split the page so no object is over 10 MB.
- Self-hosted PGlite: pglite.wasm 9,465,583 B (535 KB under the 10 MB limit) and pglite.data 6,298,042 B; cached 1 day (max-age=86400).
## Production read-only check, 2026-12-09 02:58 UTC (built-in browser, HTTP/3)
- /index.html: 200, content-length 12,333,713, NO content-encoding, cache-control no-cache, x-cache RefreshHit; SHA-256 f1671dee... = frozen commit (re-verified).
- /assets/vendor/pglite-0.6.2/pglite.wasm: content-encoding br, 3,440,296 B on the wire (9,465,583 decoded).
- /assets/vendor/pglite-0.6.2/pglite.data: content-type binary/octet-stream, NO compression, 6,298,042 B on the wire.
- First visit to a SQL lesson in production today = 12.33 MB page + 3.44 MB + 6.30 MB = about 22.1 MB transferred (plus fonts; Skulpt/Pyodide when used).
- Security headers present: HSTS max-age=31536000 (no includeSubDomains/preload), X-Frame-Options SAMEORIGIN, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin. Absent: Content-Security-Policy, Permissions-Policy, Cross-Origin-Opener-Policy.
- 403 (S3 XML) for /config/accounts.json, /robots.txt, /sitemap.xml, /privacy, /terms, /pricing, /favicon.ico; source paths (/src, /content, /build.py, /.git) not exposed (403). /assets/vendor/README.md is public (harmless).
- Timing on this fast link (hidden pane; indicative only): TTFB 174 ms, DOMContentLoaded 458 ms with the page in HTTP cache (transfer 300 B = 304 revalidation).
