#!/usr/bin/env node
/* check_edu_state.cjs (Phase 2B): the teaching state of every stepped simulation, step by step, compared with a
   recorded golden copy, so that a change in how the code is built or loaded cannot quietly change what a learner sees.

   For each lesson it walks every step with the lesson's own controls and records, per step:
     - the step bar: step k of n, the step's name, which of Restart / Previous / Play / Next can be pressed, Next's label
     - the explanation under the picture, the running code line, the variables and memory panels (the stage's text)
     - the picture's labels (SVG text) and which parts are marked active, visited, current, wrong... (state classes)
     - a guess-first question when the step holds one: the question, its options and the feedback for the first option
   and, after the last step, what the lesson shows at the end and which progress keys it wrote.

   AI System Design concepts and problems run on the System Design player and are in sd-concepts / sd-problems.
   The page runs with a seeded Math.random, a fixed date and reduced motion, so the same build gives the same record.
   Live runs are recorded too (EDU_ONLY=live): Important 150 "Watch it run" of our solution in the Python judge
   (needs PYODIDE_DIR), Visualize My Code on a learner's own code and input, a course lesson's own code in Skulpt
   (needs SKULPT_DIR), and a SQL query typed by the learner on real PostgreSQL. A live run that turned into a fixed
   animation would lose its custom-input record and fail here.

   EDU_RECORD=1 writes tests/golden/edu/<module>.json; otherwise each lesson that differs from the golden copy is a
   failing case (CASE-FAIL edu|<module>|<lesson>) with the first differing field printed. EDU_ONLY=dsa,sd limits the
   modules; EDU_EVERY=n takes one lesson in n (default 1 = every lesson); EDU_BASE=http://127.0.0.1:port checks a
   running server instead of the repository. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { chromium } = require('playwright');
const { serve, context, loadAll, ROOT } = require('./lib/site.cjs');
const cases = require('./lib/cases.cjs');

const GOLD = path.join(ROOT, 'tests', 'golden', 'edu');
const RECORD = !!process.env.EDU_RECORD;
const ONLY = process.env.EDU_ONLY ? process.env.EDU_ONLY.split(',') : null;
const EVERY = +process.env.EDU_EVERY || 1;

/* in the page before anything runs: one fixed random sequence and one fixed day */
function seed() {
  let s = 0x2b5f3a17;
  Math.random = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const T0 = Date.UTC(2026, 0, 15, 9, 0, 0), R = Date, p0 = performance.now();
  const now = () => T0 + Math.round(performance.now() - p0);
  function D(...a) { return a.length ? new R(...a) : new R(now()); }
  D.prototype = R.prototype; D.now = now; D.UTC = R.UTC; D.parse = R.parse;
  window.Date = D;
}

/* in the page: the record of the step on screen. kind: course | sd | kit */
function snap(o) {
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
  const STATE = /^(hot|act|active|cur|current|on|lit|sel|selected|done|err|error|ok|bad|good|now|seen|visit|visited|path|focus|hit|miss|swap|cmp|pivot|found|live|dim|faint|ghost|fail|pass|warn|is-ran|is-call|is-err|is-next|c|d|next|new|gone|full|empty|hl|mark|win|lose|top|bottom|read|write|used|free|busy|idle|down|up|slow|fast|drop|ret|tgt|src|in|out)$/;
  const root = document.querySelector(o.scope) || document.body;
  let bar, stage, say;
  if (o.kind === 'course') { bar = document.querySelector('#co-ctl, #course .lr-steps'); stage = document.querySelector('#course'); say = document.querySelector('#co-cap'); }
  else if (o.kind === 'sd') { bar = document.querySelector('#sd-ctl'); stage = document.querySelector('#sd-canvas') && document.querySelector('#sd-canvas').closest('.sd-watch, .sd-watchbody, #sd') || document.querySelector('#sd'); say = document.querySelector('#sd-cap'); }
  else { bar = [...root.querySelectorAll('.lr-steps')].find(e => e.offsetParent); stage = bar && bar.parentElement; say = stage && stage.querySelector('.ds-say'); }
  /* System Design: what a part says (a step's talk) shows in a speech bubble on the board, or, when no spot near the part
     leaves the other names clear, in the caption. Which of the two depends on the text's measured size, which differs
     between machines (CI failed on one lesson where the golden copy had the bubble), so the words are recorded once as
     `talk` from wherever they are visible, and both places are left out of the caption and stage text. A step whose
     talk is visible in neither place records none and differs from the golden copy. */
  let talk, hid = [];
  if (o.kind === 'sd') {
    const bub = document.querySelector('#sd-bubble'), line = say && say.querySelector('.sd-talk');
    const words = e => { const w = e.querySelector('b'); return norm((w ? w.textContent.replace(/:\s*$/, '') : '') + ': ' + [...e.childNodes].filter(n => n !== w).map(n => n.textContent).join(' ')); };
    talk = bub && !bub.hidden && bub.getClientRects().length ? words(bub) : line && !line.classList.contains('sr-only') && line.getClientRects().length ? words(line) : '';
    hid = [bub, line].filter(Boolean).map(e => [e, e.style.cssText]);
    hid.forEach(([e]) => e.style.setProperty('display', 'none', 'important'));
  }
  const b = bar && (bar.classList.contains('lr-steps') ? bar : bar.querySelector('.lr-steps')) || bar;
  const btn = s => { const x = b && b.querySelector(`[data-s="${s}"]`); return x ? (x.disabled ? 0 : 1) : null; };
  const out = {
    k: b ? +b.dataset.k || 0 : null, n: b ? +b.dataset.n || 0 : null,
    title: norm(b && b.querySelector('.lr-steps-t') && b.querySelector('.lr-steps-t').textContent),
    can: [btn('restart'), btn('back'), btn('play'), btn('next')].join(''),
    next: norm(b && b.querySelector('[data-s="next"]') && b.querySelector('[data-s="next"]').textContent),
    say: norm(say && say.innerText),
  };
  if (stage) {
    const clone = stage.cloneNode(true);
    clone.querySelectorAll('.lr-steps, svg, script, style, .lr-retry, #sd-bubble, .sd-talk').forEach(e => e.remove());
    out.text = norm(stage.innerText === undefined ? clone.textContent : (() => { const t = []; const w = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && (n.parentElement.closest('.lr-steps, svg, script, style, #sd-bubble, .sd-talk') ? NodeFilter.FILTER_REJECT : (n.parentElement.offsetParent || n.parentElement.closest('pre, code') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)) }); while (w.nextNode()) t.push(w.currentNode.nodeValue); return t.join(' '); })());
    out.svg = [...stage.querySelectorAll('svg text')].map(t => norm(t.textContent)).filter(Boolean).join(' | ');
    const st = [];
    for (const e of stage.querySelectorAll('[class]')) {
      if (e.closest('.lr-steps')) continue;
      const cl = typeof e.className === 'string' ? e.className : e.getAttribute('class') || '';
      const hits = cl.split(/\s+/).filter(c => STATE.test(c));
      if (hits.length) st.push(e.tagName.toLowerCase() + '.' + hits.sort().join('.') + (e.childElementCount ? '' : ':' + norm(e.textContent).slice(0, 24)));
    }
    out.state = st.join(' ');
    const line = stage.querySelector('.ln.active, #co-code .is-ran, #co-code .is-call, #co-code .is-err, #co-code .is-next');
    out.line = line ? norm(line.textContent) : '';
  }
  const ask = (say && say.querySelector('.sd-ask')) || (stage && stage.querySelector('.sd-ask, .ds-ask, .lr-guess'));
  if (ask) out.ask = norm(ask.innerText);
  if (talk !== undefined && !o.gate) out.talk = talk;   /* while a guess-first question holds the step, the caption is the question; the shown step's talk is in its own record */
  hid.forEach(([e, css]) => { e.style.cssText = css; });
  return out;
}

const progressKeys = () => Object.keys(localStorage).filter(k => /^(lr|cs)\./.test(k) && !/(\.t$|sync|seen|switch|bak|schema|theme|last)/.test(k)).sort();

async function walkKit(page, scope, kind = 'kit') {
  const steps = [];
  const ctl = (s) => page.evaluate(([sc, s]) => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent); const b = bar && bar.querySelector(`[data-s="${s}"]`); if (!b || b.disabled) return false; b.click(); return true; }, [scope, s]);
  await page.evaluate(sc => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent); const p = bar && bar.querySelector('[data-s="play"]'); if (p && /Pause/.test(p.textContent)) p.click(); }, scope);
  await ctl('restart'); await page.waitForTimeout(120);
  for (let guard = 0; guard < 500; guard++) {
    const s = await page.evaluate(snap, { kind, scope });
    steps.push(s);
    if (s.ask && await page.evaluate(sc => !!document.querySelector(sc + ' .lr-guess'), scope)) {   // LR2-EDU-008: a lesson's one guess
      await page.evaluate(sc => document.querySelector(sc + ' .lr-guess [data-g="0"]').click(), scope);
      await page.waitForTimeout(60);
      steps.push({ feedback: await page.evaluate(sc => document.querySelector(sc + ' .lr-guess-r').innerText.replace(/\s+/g, ' ').trim(), scope) });
      await page.evaluate(sc => document.querySelector(sc + ' .lr-guess [data-gx="go"]').click(), scope);
      await page.waitForTimeout(90);
      continue;
    }
    if (s.ask) {   // a guess-first question: answer with the first option and record the feedback
      const fb = await page.evaluate(sc => { const a = document.querySelector(sc + ' .sd-ask [data-a], ' + sc + ' .ds-ask [data-a]'); if (!a) return null; a.click(); return true; }, scope);
      if (fb) { await page.waitForTimeout(80); steps.push({ feedback: (await page.evaluate(snap, { kind, scope })).say }); }
    }
    const k = s.k;
    if (!(await ctl('next'))) break;
    // the step moved, or the lesson's one guess holds it (LR2-EDU-008): without the second test every guess waited the full 5 s
    await page.waitForFunction(([sc, k]) => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent); return (bar && +bar.dataset.k !== k) || !!document.querySelector(sc + ' .lr-guess'); }, [scope, k], { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(70);
  }
  return steps;
}

async function readyKit(page, scope, ms = 15000) {
  return page.waitForFunction(sc => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent); return bar && +bar.dataset.n > 0; }, scope, { timeout: ms }).then(() => true, () => false);
}

const KIT = (name, scope, list, route) => ({ name, scope, list, route });
const MODULES = {
  dsa: KIT('dsa', '#dsa', () => window.LR_DSA.lessons.map(L => L.id), id => '#/dsa/learn/' + id),
  sql: KIT('sql', '#sql', () => window.LR_SQL_DATA.order, id => '#/sql/learn/' + id),
  nosql: KIT('nosql', '#nosql', () => window.LR_NOSQL.data.lessons.map(L => L.id), id => '#/nosql/' + id),
  ml: KIT('ml', '#learnml', () => window.LR_ML.data.lessons.map(L => L.id), id => '#/learnml/' + id),
  llm: KIT('llm', '#llms', () => window.LR_LLM.data.lessons.map(L => L.id), id => '#/llms/' + id),
};

async function runKit(page, base, M) {
  await page.goto(base + '/'); await loadAll(page);
  const ids = (await page.evaluate(`(${M.list})()`)).filter((x, i) => i % EVERY === 0);
  const out = {};
  for (const id of ids) {
    await page.evaluate(h => { localStorage.clear(); location.hash = h; }, M.route(id));
    if (!(await readyKit(page, M.scope))) { out[id] = { none: true }; continue; }
    const before = await page.evaluate(progressKeys);
    const steps = await walkKit(page, M.scope);
    const after = await page.evaluate(progressKeys);
    out[id] = { steps, wrote: after.filter(k => !before.includes(k)) };
  }
  return out;
}

async function runCourse(page, base) {
  await page.goto(base + '/'); await loadAll(page);
  const out = {};
  for (const lg of ['py', 'java']) {
    await page.evaluate(lg => LR_COURSE.map(lg), lg);
    const ids = (await page.$$eval('#course [data-lesson]', bs => bs.map(b => b.dataset.lesson))).filter((x, i) => i % EVERY === 0);
    for (const id of ids) {
      await page.evaluate(([lg, id]) => { LR_COURSE.map(lg); LR_COURSE.open(id); }, [lg, id]);
      await page.waitForSelector('#co-fw', { timeout: 20000 }).catch(() => {});
      await page.waitForFunction(() => LR_COURSE.state().steps !== undefined || document.querySelector('#co-cap'), null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(120);
      const steps = [];
      for (let guard = 0; guard < 700; guard++) {
        const s = await page.evaluate(snap, { kind: 'course', scope: '#course' });
        s.k = await page.evaluate(() => LR_COURSE.state().k);
        steps.push(s);
        const gate = await page.evaluate(() => !!document.querySelector('#co-cap .sd-ask'));
        if (gate) { await page.evaluate(() => document.querySelector('#co-cap [data-a="0"]').click()); await page.waitForTimeout(60); steps.push({ feedback: (await page.evaluate(snap, { kind: 'course', scope: '#course' })).say }); continue; }
        const moved = await page.evaluate(() => { const b = document.querySelector('#co-fw'); if (!b || b.disabled) return false; b.click(); return true; });
        if (!moved) break;
        await page.waitForFunction(k => LR_COURSE.state().k !== k || !!document.querySelector('#co-cap .sd-ask'), s.k, { timeout: 5000 }).catch(() => {});
      }
      out[lg + '/' + id] = { steps };
    }
  }
  return out;
}

async function runSD(page, base, which) {
  await page.goto(base + '/#/system-design/url-shortener'); await loadAll(page);
  await page.waitForSelector('#sd-canvas .sd-svg', { timeout: 30000 });
  const ids = (await page.evaluate(w => w === 'concepts' ? window.LR_SD.concepts() : window.LR_SD.problems(), which)).filter((x, i) => i % EVERY === 0);
  const out = {};
  for (const id of ids) {
    const sims = await page.evaluate(id => { window.LR_SD.open(id); if (window.LR_SD.state().mode !== 'watch') window.LR_SD.mode('watch'); const p = window.LR_SD.prob(); return document.querySelector('#sd-canvas .sd-svg') && p && p.sim ? p.sim.map(s => s.step.length) : []; }, id);
    const rec = [];
    for (let j = 0; j < sims.length; j++) {
      await page.evaluate(j => window.LR_SD.scen(j), j);
      for (let k = 1; k <= sims[j]; k++) {
        const held = await page.evaluate(k => { window.LR_SD.go(k); return window.LR_SD.state().k !== k; }, k);
        if (held) {
          rec.push({ j, k, gate: await page.evaluate(snap, { kind: 'sd', scope: '#sd', gate: true }) });
          await page.evaluate(k => { const a = document.querySelector('#sd-cap [data-a]'); if (a) a.click(); window.LR_SD.go(k); }, k);
          await page.waitForTimeout(40);
        }
        await page.waitForTimeout(30);
        // a live chapter plays the traffic of a step right after it shows the step: the record is of both
        await page.waitForFunction(() => !document.querySelector('#sd-canvas #st-stage') || window.LR_LIVE.state().ready, null, { timeout: 20000 });
        rec.push({ j, ...(await page.evaluate(snap, { kind: 'sd', scope: '#sd' })) });
      }
    }
    out[id] = { steps: rec };
  }
  return out;
}

/* live runs: what the learner types runs for real, and the record follows their input */
async function runLive(page, base) {
  const out = {};
  await page.goto(base + '/'); await loadAll(page);
  if (process.env.PYODIDE_DIR) {
    for (const id of ['kth-biggest', 'sort-the-chain']) {
      await page.evaluate(id => { localStorage.clear(); window.LR_I150.open(id, 'optimal'); }, id);
      await page.waitForSelector('#ix-saw', { timeout: 20000 });
      await page.click('#ix-mt-optimal').catch(() => {}); await page.click('#ix-saw').catch(() => {});
      await page.click('[data-o="watch"]');
      const ok = await page.waitForFunction(() => window.LR_I150.watch.state.P && document.querySelector('.iw-canvas *'), null, { timeout: 60000 }).then(() => true, () => false);
      out['i150-optimal/' + id] = ok ? { steps: await walkKit(page, '#dsa') } : { none: true };
    }
    // Visualize the run on the learner's own input: the record has to follow that input
    await page.click('[data-t="own"]');
    await page.fill('.iw-form input', '[15, 4, 8]');
    await page.click('.iw-form [type="submit"]');
    const ok = await page.waitForFunction(() => window.LR_I150.watch.state.P && window.LR_I150.watch.state.custom && document.querySelector('.iw-canvas .al-node'), null, { timeout: 60000 }).then(() => true, () => false);
    out['i150-own-input/sort-the-chain'] = ok ? { steps: await walkKit(page, '#dsa') } : { none: true };
  }
  if (process.env.SKULPT_DIR) {   // the learner's own Python, run by Skulpt against the problem's examples
    await page.evaluate(() => { localStorage.clear(); location.hash = '#/practice/py/banner'; });
    await page.waitForSelector('#pr-test:not([hidden])', { timeout: 20000 });
    await page.fill('#pr-code', 'print("*****")\nprint("Hi!")\nprint("****")\n');
    await page.click('#pr-test');
    await page.waitForFunction(() => { const b = document.querySelector('#pr-test'); return b && !b.disabled && document.querySelector('#pr-console').textContent.trim().length > 3; }, null, { timeout: 60000 }).catch(() => {});
    out['practice-run/banner'] = { console: await page.evaluate(() => document.querySelector('#pr-console').innerText.replace(/\s+/g, ' ').trim()) };
  }
  // a query the learner runs: PostgreSQL (PGlite) runs it and the simulation is built from what it did
  await page.evaluate(() => { localStorage.clear(); location.hash = '#/sql/learn/where'; });
  if (await readyKit(page, '#sql', 30000)) {
    await page.click('#sql [data-a="edit"]');
    await page.evaluate(() => { const t = document.querySelector('#sql .sq-form textarea'); t.value = t.value.replace(/;?\s*$/, '') + ';'; document.querySelector('#sql .sq-form').requestSubmit(); });
    const live = await page.waitForFunction(() => /Real PostgreSQL/.test((document.querySelector('#sql .sq-badge') || {}).textContent || ''), null, { timeout: 90000 }).then(() => true, () => false);
    await readyKit(page, '#sql', 30000);
    out['sql-live/where'] = live ? { steps: await walkKit(page, '#sql') } : { none: true };
  }
  return out;
}

function firstDiff(a, b, p = '') {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return `${p || '.'}: ${String(JSON.stringify(a)).slice(0, 160)} -> ${String(JSON.stringify(b)).slice(0, 160)}`;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = firstDiff(a[k], b[k], p + '/' + k); if (d) return d; }
  return null;
}

(async () => {
  const srv = process.env.EDU_BASE ? { base: process.env.EDU_BASE.replace(/\/$/, ''), close() {} } : await serve();
  const browser = await chromium.launch();
  const jobs = [['course', runCourse], ...Object.keys(MODULES).map(n => [n, (p, b) => runKit(p, b, MODULES[n])]),
    ['sd-concepts', (p, b) => runSD(p, b, 'concepts')], ['sd-problems', (p, b) => runSD(p, b, 'problems')], ['live', runLive]]
    .filter(([n]) => !ONLY || ONLY.includes(n) || ONLY.includes(n.split('-')[0]));
  const failing = []; let checked = 0;
  fs.mkdirSync(GOLD, { recursive: true });
  for (const [name, fn] of jobs) {
    const ctx = await context(browser, { viewport: { width: 1280, height: 800 } });
    await ctx.addInitScript(seed);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    const t0 = Date.now();
    const rec = await fn(page, srv.base);
    await ctx.close();
    const file = path.join(GOLD, name + '.json.gz');   // gzip: the records are ~14 MB as text
    const steps = Object.values(rec).reduce((s, x) => s + (x.steps ? x.steps.length : 0), 0);
    console.log(`${name}: ${Object.keys(rec).length} lessons, ${steps} steps, ${errors.length} page errors, ${Math.round((Date.now() - t0) / 1000)} s`);
    errors.slice(0, 3).forEach(e => console.log('  error: ' + e));
    if (RECORD) { fs.writeFileSync(file, zlib.gzipSync(JSON.stringify({ about: 'check_edu_state.cjs golden record', every: EVERY, lessons: rec }, null, 0) + '\n', { level: 9, mtime: 0 })); continue; }
    if (!fs.existsSync(file)) { failing.push({ key: `edu|${name}|no-golden` }); continue; }
    const gold = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'));
    for (const id of Object.keys(gold.lessons)) {
      if (gold.every !== EVERY && !(id in rec)) continue;
      checked++;
      const d = firstDiff(gold.lessons[id], rec[id]);
      if (d) { failing.push({ key: `edu|${name}|${id}` }); console.log(`  ${name} ${id} differs at ${d}`); }
    }
    for (const id of Object.keys(rec)) if (!(id in gold.lessons) && gold.every === EVERY) { failing.push({ key: `edu|${name}|${id}|new` }); }
  }
  await browser.close(); srv.close();
  if (RECORD) { console.log('recorded in ' + path.relative(ROOT, GOLD)); return; }
  cases.report(failing, checked);
  process.exit(failing.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
