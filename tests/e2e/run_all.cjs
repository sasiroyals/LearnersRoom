// Runs every browser suite in tests/e2e (each check_*.cjs) and reports every result, so one failing suite
// no longer hides the ones after it (LR2-TEST-001).
//
//   node tests/e2e/run_all.cjs                      every suite, one after another
//   node tests/e2e/run_all.cjs --shard 2/4          the second of four balanced shards (CI runs four in parallel)
//   node tests/e2e/run_all.cjs check_sql check_ml   only suites whose file name contains one of these words
//   node tests/e2e/run_all.cjs --list               print the suites (with their shard) and stop
//   node tests/e2e/run_all.cjs --csp                every suite under the live report-only content policy; any
//                                                   violation fails the run (Phase 2 B4, see lib/site.cjs)
//   node tests/e2e/run_all.cjs --no-diag            do not run a failed suite again for evidence (below)
//
// Time limits (Phase 2B, mandatory addition 12): a suite may run 4x its measured time in timings.json, at least 5 and
// at most LR_SUITE_MIN minutes (default 30). Over that, it gets
// SIGTERM (so it can save its traces), and 20 s later its whole process group (the suite and every browser it started)
// gets SIGKILL. The runner waits for the suite process to exit, not for its output pipes to close, so a browser left
// running by a killed suite can no longer hold the job open (a shard once ran for 6 hours that way).
// Evidence for failures: a suite that does not end as expected runs once more, only to collect evidence, with
// lib/diag.cjs (Playwright traces with screenshots, console, page errors and failed requests) into
// LR_DIAG_ROOT/<suite>/ (default <tmp>/lr-diag), next to the first run's output. The first result stands: a suite that
// passes the second time is reported as FAILED (flaky), never as passed. There are no other retries.
//
// Suites are found by file name, so a new check_*.cjs runs in CI without editing package.json.
// expected-failures.json lists suites that are written to fail until a named audit finding is fixed, with the exact
// failing cases (see lib/cases.cjs). Such a suite must fail on exactly those cases: a new failing case, a listed case
// that now passes, or a crash (no case list) fails the run, so neither a new problem nor a fix can hide behind an old
// marker. timings.json holds measured seconds per suite for balancing.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { parse } = require('./lib/cases.cjs');

const DIR = __dirname;
const LIMIT_MS = (+process.env.LR_SUITE_MIN || 30) * 60 * 1000;   // one suite may run at most this long
const GRACE_MS = 20000;   // between SIGTERM (save traces) and SIGKILL of the suite's process group
const DIAG_ROOT = process.env.LR_DIAG_ROOT || path.join(require('os').tmpdir(), 'lr-diag');

function parseArgs(argv) {
  const out = { shard: null, only: [], list: false, csp: false, diag: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list') out.list = true;
    else if (a === '--csp') out.csp = true;
    else if (a === '--no-diag') out.diag = false;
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

/* a suite's own limit: 4x its measured time (timings.json), at least 5 minutes, at most LIMIT_MS */
let TIMINGS = {};
const limitOf = file => Math.min(LIMIT_MS, Math.max(5 * 60000, 4 * 1000 * (TIMINGS[file] || 0)));

function run(file, env = process.env, echo = true) {
  const LIMIT = limitOf(file);
  return new Promise(resolve => {
    const t0 = Date.now();
    const child = spawn(process.execPath, [path.join(DIR, file)], { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    let out = '', done = false, timedOut = false;
    const take = d => { out += d; if (echo) process.stdout.write(d); };
    child.stdout.on('data', take); child.stderr.on('data', take);
    const group = sig => { try { process.kill(-child.pid, sig); } catch (e) {} };
    const timer = setTimeout(() => {
      timedOut = true; out += `\n(stopped after ${(LIMIT / 60000).toFixed(1)} minutes, its time limit)\n`;
      try { child.kill('SIGTERM'); } catch (e) {}
      setTimeout(() => group('SIGKILL'), GRACE_MS).unref();
    }, LIMIT);
    const finish = code => {
      if (done) return; done = true;
      clearTimeout(timer);
      group('SIGKILL');   // anything the suite left running (a browser) goes with it
      child.stdout.destroy(); child.stderr.destroy();
      const last = out.trim().split('\n').filter(Boolean).pop() || '';
      resolve({ file, code: timedOut ? 124 : code == null ? 1 : code, secs: Math.round((Date.now() - t0) / 1000), last, out, timedOut });
    };
    /* 'exit', then a moment for the last output; never wait for pipes a leftover browser may hold open */
    child.on('exit', code => { let left = false; const t = setTimeout(() => { left = true; finish(code); }, 3000); child.on('close', () => { if (!left) { clearTimeout(t); finish(code); } }); });
    child.on('error', () => finish(1));
  });
}

/* the failed suite once more, only for evidence (traces, console); its result never replaces the first one */
async function evidence(r) {
  const dir = path.join(DIAG_ROOT, r.file.replace(/\.cjs$/, ''));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'first-run.log'), r.out);
  const env = { ...process.env, LR_DIAG_DIR: dir, NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --require ${path.join(DIR, 'lib', 'diag.cjs')}`.trim() };
  console.log(`\n--- ${r.file}: running it once more to collect traces and console output in ${dir} (the first result stands)`);
  const again = await run(r.file, env, false);
  fs.writeFileSync(path.join(dir, 'evidence-run.log'), again.out);
  return again;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const all = suites(), expected = readJson('expected-failures.json'), timings = readJson('timings.json');
  TIMINGS = timings;
  for (const f of Object.keys(expected)) if (!all.includes(f)) throw new Error(`expected-failures.json names ${f}, which does not exist`);
  const at = args.shard ? shardOf(all, timings, args.shard[1]) : null;
  let pick = all.filter(f => !args.only.length || args.only.some(w => f.includes(w)));
  if (at) pick = pick.filter(f => at[f] === args.shard[0]);
  if (args.list) { pick.forEach(f => console.log(`${f}${at ? '  shard ' + at[f] : ''}${expected[f] ? '  expected to fail: ' + expected[f].finding : ''}`)); return 0; }
  if (!pick.length) { console.error('no suite matches'); return 1; }
  if (args.csp) {
    process.env.LR_CSP = '1';
    process.env.LR_CSP_LOG = path.join(require('os').tmpdir(), `lr-csp-run-${process.pid}.log`);
    try { fs.unlinkSync(process.env.LR_CSP_LOG); } catch (e) {}
  }

  const results = [];
  for (const f of pick) {
    console.log(`\n=== ${f}${expected[f] ? ` (expected to fail on ${expected[f].cases.length} cases until ${expected[f].finding} is fixed)` : ''}`);
    const r = await run(f);
    r.status = expected[f] ? judge(r, expected[f]) : (r.code ? 'FAILED' : 'passed');
    if (r.timedOut) r.status = 'TIMED OUT';
    if (args.diag && (r.status === 'FAILED' || r.status === 'TIMED OUT')) {
      const again = await evidence(r);
      const same = expected[f] ? judge(again, expected[f]) : (again.code ? 'FAILED' : 'passed');
      if (same === 'passed' || same === 'expected failure') { r.status += ' (flaky)'; (r.notes = r.notes || []).push('passed on the evidence run: flaky, see ' + path.join(DIAG_ROOT, f.replace(/\.cjs$/, ''))); }
      else (r.notes = r.notes || []).push('failed again on the evidence run; traces and console in ' + path.join(DIAG_ROOT, f.replace(/\.cjs$/, '')));
    }
    delete r.out;
    results.push(r);
  }

  const w = Math.max(...results.map(r => r.file.length));
  const lines = results.map(r => `${r.file.padEnd(w)}  ${r.status.padEnd(16)} ${String(r.secs).padStart(4)} s  ${r.last.slice(0, 140)}`);
  console.log('\n=== summary\n' + lines.join('\n'));
  const bad = results.filter(r => r.status !== 'passed' && r.status !== 'expected failure');
  results.filter(r => r.status === 'UNEXPECTED PASS').forEach(r =>
    console.log(`${r.file} now passes: remove it from tests/e2e/expected-failures.json (${expected[r.file].finding}).`));
  results.filter(r => r.notes).forEach(r => console.log(`${r.file}:\n  ${r.notes.join('\n  ')}`));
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
    const planted = log.filter(v => PLANTS.includes(v.suite));
    const tooling = log.filter(v => !PLANTS.includes(v.suite) && (TOOLING[v.suite] || []).some(re => re.test(v.text)));
    const real = log.filter(v => !PLANTS.includes(v.suite) && !tooling.includes(v));
    const distinct = new Map();
    for (const v of real) { const k = `${v.suite}  ${v.text.replace(/:\d+ /, ' ')}`; distinct.set(k, (distinct.get(k) || 0) + 1); }
    console.log(`\n=== content policy (report-only): ${real.length} violations (${distinct.size} distinct) in ${results.length} suites; ${planted.length} from planted scripts in ${PLANTS.join(', ')}; ${tooling.length} from test tools (${Object.keys(TOOLING).join(', ')})`);
    for (const [k, n] of distinct) console.log(`  ${n}x ${k}`);
    cspBad = real.length;
  }
  return bad.length || cspBad ? 1 : 0;
}
const PLANTS = ['check_xss.cjs'];
// axe-core is test tooling, not the site: the suite injects it as an inline script, and axe fetches the font stylesheet
// to read its rules. The same pages load under the policy in the other suites, where these would still count.
const TOOLING = { 'check_axe.cjs': [/^report script-src-elem inline\b/] };

// An expected-failure suite passes the run only when it fails on exactly its listed cases.
function judge(r, E) {
  const got = parse(r.out);
  if (!r.code) return got.failing.length ? 'FAILED' : 'UNEXPECTED PASS';
  if (got.checked == null) { r.notes = ['ended without its case list: it crashed or stopped before checking (see the log above)']; return 'FAILED'; }
  const extra = got.failing.filter(k => !E.cases.includes(k)), fixed = E.cases.filter(k => !got.failing.includes(k));
  r.notes = [...extra.map(k => `new failing case: ${k}`), ...fixed.map(k => `now passes, remove from expected-failures.json: ${k}`)];
  if (!r.notes.length) delete r.notes;
  return extra.length ? 'FAILED' : fixed.length ? 'CASES NOW PASS' : 'expected failure';
}

if (require.main === module) {
  main().then(c => process.exit(c), e => { console.error(e.message); process.exit(2); });
}
module.exports = { parseArgs, shardOf, suites, judge };
