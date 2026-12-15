// desktop-only Lighthouse on every page of tools/lighthouse_budget.cjs; node lhd.cjs <dist> <port> <runs> <out> [pages]
const L = require('/home/user/learnersroom/tools/lighthouse_budget.cjs');
const { spawn, execFileSync } = require('child_process'); const fs = require('fs'), path = require('path');
const [, , dist, port, runs, out, only] = process.argv;
const chrome = require('playwright').chromium.executablePath();
function lh(url, file) { return new Promise((ok, no) => { const c = spawn('/home/user/learnersroom/node_modules/.bin/lighthouse', [url, '--only-categories=performance', '--output=json', `--output-path=${file}`, '--quiet', '--max-wait-for-load=120000', '--chrome-flags=--headless=new --no-sandbox', '--preset=desktop'], { env: { ...process.env, CHROME_PATH: chrome }, stdio: 'ignore' }); c.on('close', code => code ? no(new Error('lh ' + code)) : ok()); }); }
(async () => {
  const srv = spawn('python3', ['/home/user/learnersroom/tools/serve_dist.py', dist, port, 'after'], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { execFileSync('curl', ['-sf', '-o', '/dev/null', `http://127.0.0.1:${port}/`]); break; } catch (e) { await new Promise(r => setTimeout(r, 200)); } }
  const res = {}; const dir = out + '.d'; fs.mkdirSync(dir, { recursive: true });
  for (const [page, p] of Object.entries(L.PAGES)) {
    if (only && !only.split(',').includes(page)) continue;
    const rs = [];
    for (let r = 0; r < +runs; r++) { const f = path.join(dir, `${page}-${r}.json`); await lh(`http://127.0.0.1:${port}${p}`, f); const j = JSON.parse(fs.readFileSync(f)), A = j.audits;
      rs.push({ score: Math.round(j.categories.performance.score * 100), lcp: A['largest-contentful-paint'].numericValue, tbt: A['total-blocking-time'].numericValue, cls: A['cumulative-layout-shift'].numericValue, bytes: A['total-byte-weight'].numericValue, lcpEl: (A['largest-contentful-paint-element'] && JSON.stringify(A['largest-contentful-paint-element'].details || '').slice(0, 300)) }); }
    const m = {}; for (const k of ['score', 'lcp', 'tbt', 'cls', 'bytes']) { const s = rs.map(x => x[k]).sort((a, b) => a - b); m[k] = s[s.length >> 1]; m[k + 'Range'] = [s[0], s[s.length - 1]]; }
    res[page] = { median: m, runs: rs }; fs.writeFileSync(out, JSON.stringify(res, null, 1));
    console.log(page.padEnd(9), 'score', m.score, m.scoreRange, 'LCP', Math.round(m.lcp), 'TBT', Math.round(m.tbt), m.tbtRange.map(Math.round), 'CLS', m.cls.toFixed(3), Math.round(m.bytes / 1024) + 'KB');
  }
  srv.kill();
})().catch(e => { console.error(e); process.exit(1); });
