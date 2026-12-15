// Lighthouse budgets in CI (Phase 2 B9; Phase 2B: every track): Home and one page of every track, mobile and desktop.
//
//   python3 build.py && python3 tools/precompress.py --out /tmp/dist     the site as CloudFront serves it
//   node tools/lighthouse_budget.cjs /tmp/dist [--runs 3] [--out results.json]
//
// Serves the built site with tools/serve_dist.py (pre-compressed copies, CloudFront's cache headers), runs the
// pinned Lighthouse (package.json) with its default settings (mobile: simulated slow 4G and a 4x slower CPU; desktop:
// --preset=desktop), takes the median of the runs per page and checks it against the Phase 2 budgets below.
// The budgets are the brief's; they are not tuned to today's numbers. A budget the site does not meet yet is listed in
// tools/lighthouse-known-misses.json with the finding it belongs to and is reported every run with its number. The
// job fails on any miss that is not listed, and on a listed miss that now passes (so the list is kept exact), the
// same rule as tests/e2e/expected-failures.json. Phone (mobile) budgets are report only (REPORT_ONLY below).
// Lab numbers on a shared CI machine move from run to run; the median of several runs is what is compared.
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PAGES = { home: '/', lesson: '/#/learn/py/py-print', i150: '/#/dsa/150/pair-for-target',
  /* Phase 2B: every track (LR-PERF-001: Lighthouse >= 70 on each mobile track), the pages of the phase's own measurements */
  java: '/#/learn/java/java-hello', practice: '/#/practice/py/banner', dsa: '/#/dsa/learn/binary-search', sd: '/#/system-design/url-shortener',
  sql: '/#/sql/learn/what-is-a-database', nosql: '/#/nosql/why-nosql', ml: '/#/learnml/linear-algebra', llm: '/#/llms/what-is-nlp',
  build: '/#/build/c/url-shortener', aisd: '/#/ai-system-design/ai-request-path', mock: '/#/interview/py/mock', tony: '/#/tony' };
const TRACKS = Object.keys(PAGES).filter(k => k !== 'home');
const KB = 1024;
// [check, preset, pages, test(median) -> number, limit, unit]; one budget = one case key "preset | page | check"
const BUDGETS = [
  ['score', 'mobile', ['home'], 80], ['score', 'mobile', TRACKS, 70], ['score', 'desktop', ['home', ...TRACKS], 90],   // Phase 4: every page (was Home, a lesson and I150)
  ['lcp', 'both', 'all', 2500], ['tbt', 'both', 'all', 200], ['cls', 'both', 'all', 0.1],
  ['bytes', 'both', ['home'], 350 * KB],
];
const MORE_IS_BETTER = { score: true };
// Owner decision 2026-12-11: the site is used mostly on desktops and laptops, so the phone (mobile preset) numbers are
// measured and reported every run but never fail the job. Desktop budgets still fail it. Phone results also vary with
// the speed of the CI machine (Lighthouse slows its CPU by a fixed 4x), which made this job pass or fail by runner.
const REPORT_ONLY = new Set(['mobile']);
const blocking = key => !REPORT_ONLY.has(key.split(' | ')[0]);

function args() {
  const a = process.argv.slice(2), o = { dist: a[0], runs: 3, out: null };
  for (let i = 1; i < a.length; i++) { if (a[i] === '--runs') o.runs = +a[++i]; else if (a[i] === '--out') o.out = a[++i]; }
  if (!o.dist || !fs.existsSync(path.join(o.dist, 'index.html'))) { console.error('usage: node tools/lighthouse_budget.cjs <built site from tools/precompress.py --out> [--runs N] [--out file]'); process.exit(2); }
  return o;
}
const median = xs => { const s = xs.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

function chrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  return require('playwright').chromium.executablePath();
}

function run(cmd, argv, env) {
  return new Promise((ok, no) => {
    const c = spawn(cmd, argv, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let err = ''; c.stderr.on('data', d => { err += d; }); c.stdout.on('data', () => {});
    c.on('close', code => code ? no(new Error(`${path.basename(cmd)} exited ${code}: ${err.slice(-400)}`)) : ok());
  });
}

async function lighthouse(url, preset, file) {
  const bin = path.join(ROOT, 'node_modules', '.bin', 'lighthouse');
  const a = [url, '--only-categories=performance', '--output=json', `--output-path=${file}`, '--quiet', '--max-wait-for-load=120000',
    '--chrome-flags=--headless=new --no-sandbox'];
  if (preset === 'desktop') a.push('--preset=desktop');
  await run(bin, a, { CHROME_PATH: chrome() });
  const r = JSON.parse(fs.readFileSync(file, 'utf8')), A = r.audits;
  if (r.runtimeError) throw new Error(`${url}: ${r.runtimeError.message}`);
  return { score: Math.round(r.categories.performance.score * 100), lcp: A['largest-contentful-paint'].numericValue,
    tbt: A['total-blocking-time'].numericValue, cls: A['cumulative-layout-shift'].numericValue,
    fcp: A['first-contentful-paint'].numericValue, bytes: A['total-byte-weight'].numericValue, warnings: r.runWarnings || [] };
}

function cases(results) {
  const out = [];
  for (const [check, presets, pages, limit] of BUDGETS) {
    for (const preset of presets === 'both' ? ['mobile', 'desktop'] : [presets]) {
      for (const page of pages === 'all' ? Object.keys(PAGES) : pages) {
        const m = results[preset] && results[preset][page]; if (!m) continue;
        const v = m.median[check], pass = MORE_IS_BETTER[check] ? v >= limit : v <= limit;
        out.push({ key: `${preset} | ${page} | ${check}`, value: v, limit, pass });
      }
    }
  }
  return out;
}

function judge(list, known) {
  list = list.filter(c => blocking(c.key));
  const failing = list.filter(c => !c.pass).map(c => c.key);
  const listed = Object.keys(known.misses || {});
  return { failing, unexpected: failing.filter(k => !listed.includes(k)), fixed: listed.filter(k => list.some(c => c.key === k) && !failing.includes(k)) };
}

async function main() {
  const o = args();
  const port = 8700 + Math.floor(Math.random() * 200);
  const server = spawn('python3', [path.join(ROOT, 'tools', 'serve_dist.py'), o.dist, String(port), 'after'], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 50; i++) { try { execFileSync('curl', ['-sf', '-o', '/dev/null', `http://127.0.0.1:${port}/`]); break; } catch (e) { await new Promise(r => setTimeout(r, 200)); } }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lr-lh-')), results = {};
    for (const preset of ['mobile', 'desktop']) {
      results[preset] = {};
      for (const [page, p] of Object.entries(PAGES)) {
        const runs = [];
        for (let r = 0; r < o.runs; r++) runs.push(await lighthouse(`http://127.0.0.1:${port}${p}`, preset, path.join(tmp, `${preset}-${page}-${r}.json`)));
        const med = {}; for (const k of ['score', 'lcp', 'tbt', 'cls', 'fcp', 'bytes']) med[k] = median(runs.map(x => x[k]));
        results[preset][page] = { median: med, runs: runs.map(({ warnings, ...x }) => x) };
        console.log(`${preset.padEnd(7)} ${page.padEnd(6)} score ${med.score}  LCP ${Math.round(med.lcp)} ms  TBT ${Math.round(med.tbt)} ms  CLS ${med.cls.toFixed(3)}  ${Math.round(med.bytes / KB)} KB  (runs: ${runs.map(x => x.score).join(', ')})`);
      }
    }
    const list = cases(results), known = JSON.parse(fs.readFileSync(path.join(__dirname, 'lighthouse-known-misses.json'), 'utf8'));
    const j = judge(list, known);
    const show = c => `${c.key}: ${c.key.endsWith('bytes') ? Math.round(c.value / KB) + ' KB' : c.key.endsWith('cls') ? c.value.toFixed(3) : Math.round(c.value)} (budget ${c.key.endsWith('bytes') ? c.limit / KB + ' KB' : c.limit})`;
    const gate = list.filter(c => blocking(c.key)), phone = list.filter(c => !blocking(c.key));
    console.log(`\n${gate.length} desktop budgets (these fail the job), ${gate.length - j.failing.length} met`);
    gate.filter(c => !c.pass).forEach(c => console.log(`  ${j.unexpected.includes(c.key) ? 'MISS (new)' : `known miss (${known.misses[c.key]})`}  ${show(c)}`));
    console.log(`${phone.length} phone budgets (report only, never fail the job), ${phone.filter(c => c.pass).length} met`);
    phone.filter(c => !c.pass).forEach(c => console.log(`  phone, over budget  ${show(c)}`));
    j.fixed.forEach(k => console.log(`  now met, remove from tools/lighthouse-known-misses.json: ${k}`));
    if (o.out) fs.writeFileSync(o.out, JSON.stringify({ results, budgets: list }, null, 1));
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, ['| budget | median | limit | result |', '|---|---|---|---|',
      ...list.map(c => `| ${c.key} | ${show(c).split(': ')[1].split(' (')[0]} | ${c.key.endsWith('bytes') ? c.limit / KB + ' KB' : c.limit} | ${c.pass ? 'met' : !blocking(c.key) ? 'over (report only)' : j.unexpected.includes(c.key) ? '**MISS**' : 'known miss'} |`)].join('\n') + '\n');
    return j.unexpected.length || j.fixed.length ? 1 : 0;
  } finally { server.kill(); }
}

if (require.main === module) main().then(c => process.exit(c), e => { console.error(e); process.exit(2); });
module.exports = { cases, judge, median, BUDGETS, PAGES, REPORT_ONLY };
