// Runs every browser suite in tests/e2e (each check_*.cjs) and reports every result, so one failing suite
// no longer hides the ones after it (LR2-TEST-001).
//
//   node tests/e2e/run_all.cjs                      every suite, one after another
//   node tests/e2e/run_all.cjs --shard 2/4          the second of four balanced shards (CI runs four in parallel)
//   node tests/e2e/run_all.cjs check_sql check_ml   only suites whose file name contains one of these words
//   node tests/e2e/run_all.cjs --list               print the suites (with their shard) and stop
//   node tests/e2e/run_all.cjs --csp                every suite under the live report-only content policy; any
//                                                   violation fails the run (Phase 2 B4, see lib/site.cjs)
//
// Suites are found by file name, so a new check_*.cjs runs in CI without editing package.json.
// expected-failures.json lists suites that are written to fail until a named audit finding is fixed. Such a
// suite must fail (it is reported as "expected failure"); if it starts passing, the run fails until its entry is
// removed, so a fix cannot hide behind an old marker. timings.json holds measured seconds per suite for balancing.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const LIMIT_MS = 30 * 60 * 1000;   // one suite may run at most this long

function parseArgs(argv) {
  const out = { shard: null, only: [], list: false, csp: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list') out.list = true;
    else if (a === '--csp') out.csp = true;
    else if (a === '--shard' || a.startsWith('--shard=')) {
      const v = a.includes('=') ? a.split('=')[1] : argv[++i];
      const m = /^(\d+)\/(\d+)$/.exec(v || '');
      if (!m || +m[1] < 1 || +m[1] > +m[2]) throw new Error(`--shard wants i/n with 1 <= i <= n, got ${v}`);
      out.shard = [+m[1], +m[2]];
    } else if (a.startsWith('-')) throw new Error(`unknown option ${a}`);
    else out.only.push(a);
  }
  return out;
}

function suites() {
  return fs.readdirSync(DIR).filter(f => /^check_.*\.cjs$/.test(f)).sort();
}

function readJson(name) {
  const p = path.join(DIR, name);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
}

// Longest suites first, each to the shard with the least work so far.
function shardOf(all, timings, n) {
  const load = Array(n).fill(0), at = {};
  [...all].sort((a, b) => (timings[b] || 30) - (timings[a] || 30) || a.localeCompare(b)).forEach(f => {
    const i = load.indexOf(Math.min(...load));
    at[f] = i + 1; load[i] += timings[f] || 30;
  });
  return at;
}

function run(file) {
  return new Promise(resolve => {
    const t0 = Date.now();
    const child = spawn(process.execPath, [path.join(DIR, file)], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    const take = d => { out += d; process.stdout.write(d); };
    child.stdout.on('data', take); child.stderr.on('data', take);
    const timer = setTimeout(() => { out += `\n(stopped after ${LIMIT_MS / 60000} minutes)\n`; child.kill('SIGKILL'); }, LIMIT_MS);
    child.on('close', code => {
      clearTimeout(timer);
      const last = out.trim().split('\n').filter(Boolean).pop() || '';
      resolve({ file, code: code == null ? 1 : code, secs: Math.round((Date.now() - t0) / 1000), last });
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const all = suites(), expected = readJson('expected-failures.json'), timings = readJson('timings.json');
  for (const f of Object.keys(expected)) if (!all.includes(f)) throw new Error(`expected-failures.json names ${f}, which does not exist`);
  const at = args.shard ? shardOf(all, timings, args.shard[1]) : null;
  let pick = all.filter(f => !args.only.length || args.only.some(w => f.includes(w)));
  if (at) pick = pick.filter(f => at[f] === args.shard[0]);
  if (args.list) { pick.forEach(f => console.log(`${f}${at ? '  shard ' + at[f] : ''}${expected[f] ? '  expected to fail: ' + expected[f] : ''}`)); return 0; }
  if (!pick.length) { console.error('no suite matches'); return 1; }
  if (args.csp) {
    process.env.LR_CSP = '1';
    process.env.LR_CSP_LOG = path.join(require('os').tmpdir(), `lr-csp-run-${process.pid}.log`);
    try { fs.unlinkSync(process.env.LR_CSP_LOG); } catch (e) {}
  }

  const results = [];
  for (const f of pick) {
    console.log(`\n=== ${f}${expected[f] ? ` (expected to fail until ${expected[f]} is fixed)` : ''}`);
    const r = await run(f);
    r.status = expected[f] ? (r.code ? 'expected failure' : 'UNEXPECTED PASS') : (r.code ? 'FAILED' : 'passed');
    results.push(r);
  }

  const w = Math.max(...results.map(r => r.file.length));
  const lines = results.map(r => `${r.file.padEnd(w)}  ${r.status.padEnd(16)} ${String(r.secs).padStart(4)} s  ${r.last.slice(0, 140)}`);
  console.log('\n=== summary\n' + lines.join('\n'));
  const bad = results.filter(r => r.status === 'FAILED' || r.status === 'UNEXPECTED PASS');
  results.filter(r => r.status === 'UNEXPECTED PASS').forEach(r =>
    console.log(`${r.file} now passes: remove it from tests/e2e/expected-failures.json (${expected[r.file]}).`));
  console.log(`${results.length - bad.length} of ${results.length} suites as expected${bad.length ? `; ${bad.length} not: ${bad.map(r => r.file).join(', ')}` : ''}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const md = ['| suite | result | seconds | last line |', '|---|---|---|---|',
      ...results.map(r => `| ${r.file} | ${r.status} | ${r.secs} | ${r.last.replace(/\|/g, '\\|').slice(0, 160)} |`)].join('\n');
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
  }
  let cspBad = 0;
  if (args.csp) {
    const log = fs.existsSync(process.env.LR_CSP_LOG) ? fs.readFileSync(process.env.LR_CSP_LOG, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
    // check_xss plants scripts in learner data on purpose; a report there is the policy doing its job
    const planted = log.filter(v => PLANTS.includes(v.suite)), real = log.filter(v => !PLANTS.includes(v.suite));
    const distinct = new Map();
    for (const v of real) { const k = `${v.suite}  ${v.text.replace(/:\d+ /, ' ')}`; distinct.set(k, (distinct.get(k) || 0) + 1); }
    console.log(`\n=== content policy (report-only): ${real.length} violations (${distinct.size} distinct) in ${results.length} suites; ${planted.length} from planted scripts in ${PLANTS.join(', ')}`);
    for (const [k, n] of distinct) console.log(`  ${n}x ${k}`);
    cspBad = real.length;
  }
  return bad.length || cspBad ? 1 : 0;
}
const PLANTS = ['check_xss.cjs'];

if (require.main === module) {
  main().then(c => process.exit(c), e => { console.error(e.message); process.exit(2); });
}
module.exports = { parseArgs, shardOf, suites };
