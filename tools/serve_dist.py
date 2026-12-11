"""Local stand-in for CloudFront in front of the built site (tools/precompress.py --out dist), for speed measurements
(Phase 1 numbers, Phase 2 B9 Lighthouse budgets in CI and B12).
python tools/serve_dist.py <root> <port> <mode>   mode 'after': a file with a .br/.gz copy is sent as that copy when the browser
accepts it (the hosting template's viewer-request function). Every other file CloudFront would compress (1 KB..10 MB,
a text type) is compressed on the fly, as CloudFront does, in both modes. 'before': no pre-compressed copies, so
index.html (over 10 MB) and pglite.data (binary) go out uncompressed, as they do in production today.
index.html: Cache-Control no-cache + ETag (304 on a warm load); /assets/vendor and /b (hashed bundles): one year,
immutable; other: 1 day. A 404 carries Content-Length 0: without it the keep-alive response never ended, so
Lighthouse saw a request in flight forever and every run waited the full --max-wait-for-load. Needs the brotli module (pip install brotli)."""
import gzip, hashlib, os, sys, brotli
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
ROOT, PORT, MODE = os.path.abspath(sys.argv[1]), int(sys.argv[2]), sys.argv[3] if len(sys.argv) > 3 else 'after'
TYPES = {'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm','.data':'application/octet-stream','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain'}
COMP = {'.html','.js','.mjs','.css','.json','.svg','.wasm','.txt'}
CACHE = {}
class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"   # as CloudFront: browsers keep and revalidate what it sends
    def log_message(self, *a): pass
    def do_GET(self):
        p = self.path.split('?')[0].split('#')[0]
        if p == '/': p = '/index.html'
        f = os.path.normpath(os.path.join(ROOT, p.lstrip('/')))
        if not f.startswith(ROOT) or not os.path.isfile(f): self.send_response(404); self.send_header('Content-Length', '0'); self.end_headers(); return
        ext = os.path.splitext(f)[1]; ae = self.headers.get('Accept-Encoding', '')
        accepts = lambda e: any(x.strip().split(';')[0] == e for x in ae.split(','))
        enc, body = None, None
        if MODE == 'after' and accepts('br') and os.path.exists(f + '.br'): enc, body = 'br', open(f + '.br', 'rb').read()
        elif MODE == 'after' and accepts('gzip') and os.path.exists(f + '.gz'): enc, body = 'gzip', open(f + '.gz', 'rb').read()
        else:
            raw = open(f, 'rb').read()
            if ext in COMP and 1000 <= len(raw) <= 10_000_000 and (accepts('br') or accepts('gzip')):
                key = (f, 'br' if accepts('br') else 'gzip')
                if key not in CACHE: CACHE[key] = brotli.compress(raw, quality=5) if key[1] == 'br' else gzip.compress(raw, 6)
                enc, body = key[1], CACHE[key]
            else: body = raw
        tag = '"' + hashlib.md5(body).hexdigest() + '"'
        cache = 'no-cache' if p == '/index.html' else 'public, max-age=31536000, immutable' if p.startswith(('/assets/vendor/', '/b/')) else 'public, max-age=86400'
        if self.headers.get('If-None-Match') == tag:
            self.send_response(304); self.send_header('ETag', tag); self.send_header('Cache-Control', cache); self.end_headers(); return
        self.send_response(200)
        self.send_header('Content-Type', TYPES.get(ext, 'application/octet-stream'))
        if enc: self.send_header('Content-Encoding', enc)
        self.send_header('Vary', 'Accept-Encoding'); self.send_header('Content-Length', str(len(body)))
        self.send_header('ETag', tag); self.send_header('Cache-Control', cache); self.end_headers(); self.wfile.write(body)
ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
