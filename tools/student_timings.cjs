#!/usr/bin/env node
/* tools/student_timings.cjs (Phase 2B): how long a learner waits, measured from the learner's side rather than by a
   page-load score. Each experience is opened cold by its address on a throttled phone (Lighthouse's slow 4G:
   150 ms round trip, 1.6 Mbit/s down, 750 kbit/s up, 4x slower CPU; 412x823) and timed from navigation to:

     content   the lesson's own words are on screen (not a spinner)
     explain   the explanation of the current step is readable
     sim       the simulation (or picture) is drawn
     step      the first press of Next (or Play) is answered: the step and its explanation change
     run       for runnable experiences: the learner's own code / query / question gets its first real answer
               (custom Python in practice, a typed SQL query on PostgreSQL, Tony's first answer, the mock
               interview's first question). Heavy runtimes (Skulpt, PGlite) load inside this window: their cost
               is shown, not hidden.

   Five runs per experience (STUDENT_RUNS), median and range. node tools/student_timings.cjs <base> <out.json>
   STUDENT_ONLY=dsa,sd limits the experiences; STUDENT_DESKTOP=1 runs unthrottled at 1350x940 instead. */
'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const [, , BASE = 'http://127.0.0.1:8720', OUT = '/tmp/student.json'] = process.argv;
const RUNS = +process.env.STUDENT_RUNS || 5;
const DESK = !!process.env.STUDENT_DESKTOP;

const kit = sc => ({ content: `${sc} .ds-say`, explain: `${sc} .ds-say`, sim: `${sc} .ds-canvas`, bar: `${sc} .lr-steps`, say: `${sc} .ds-say` });
const EXP = [
  { name: 'home', hash: '', marks: { content: '.modes', sim: '#h-rig canvas' } },
  { name: 'course', hash: '#/learn/py/py-print', marks: { content: '#co-cap', explain: '#co-cap', sim: '#co-stage', next: '#co-fw', say: '#co-cap' } },
  { name: 'java', hash: '#/learn/java/java-hello', marks: { content: '#co-cap', explain: '#co-cap', sim: '#co-stage', next: '#co-fw', say: '#co-cap' } },
  { name: 'dsa', hash: '#/dsa/learn/binary-search', marks: kit('#dsa') },
  { name: 'i150', hash: '#/dsa/150/pair-for-target', marks: { content: '#dsa .i150-q, #dsa .iv-desc, #dsa h1', explain: '#dsa .iv-desc, #dsa .i150-q, #dsa p' } },
  { name: 'sd', hash: '#/system-design/url-shortener', marks: { content: '#sd-cap', explain: '#sd-cap', sim: '#sd-canvas .sd-svg', next: '#sd-ctl [data-s="next"]', say: '#sd-cap' } },
  { name: 'aisd', hash: '#/ai-system-design/ai-request-path', marks: { content: '#sd-cap', explain: '#sd-cap', sim: '#sd-canvas .sd-svg', next: '#sd-ctl [data-s="next"]', say: '#sd-cap' } },
  { name: 'build', hash: '#/build/c/url-shortener', marks: { content: '#build h1, #build h2, #build .ch-brief', sim: '#build svg' } },
  { name: 'sql', hash: '#/sql/learn/what-is-a-database', marks: kit('#sql'), run: 'sql' },
  { name: 'nosql', hash: '#/nosql/why-nosql', marks: kit('#nosql') },
  { name: 'ml', hash: '#/learnml/linear-algebra', marks: kit('#learnml') },
  { name: 'llm', hash: '#/llms/what-is-nlp', marks: kit('#llms') },
  { name: 'practice', hash: '#/practice/py/banner', marks: { content: 'h1', sim: '#pr-code' }, run: 'practice' },
  { name: 'tony', hash: '#/tony', marks: { content: '#cx-text' }, run: 'tony' },
  { name: 'mock', hash: '#/interview/py/mock', marks: { content: '#cx-start, #interview h1, #interview h2' }, run: 'mock' },
];

/* in the page from the first byte: the time each mark is first visible with something in it */
function watch(marks) {
  const seen = {}; window.__lrSeen = seen;
  const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; };
  const full = (sel, key) => [...document.querySelectorAll(sel)].some(e => vis(e) && (key === 'sim' ? e.querySelector('*') || e.tagName === 'CANVAS' || e.tagName === 'TEXTAREA' : (e.value || e.textContent || '').trim().length > 2 || e.tagName === 'TEXTAREA' || e.tagName === 'BUTTON'));
  const tick = () => {
    for (const k of ['content', 'explain', 'sim']) if (marks[k] && seen[k] == null && document.body && full(marks[k], k)) seen[k] = performance.now();
    if (['content', 'explain', 'sim'].filter(k => marks[k]).every(k => seen[k] != null)) return;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  /* press Next as soon as it can be pressed; the time the step (or its words) changes */
  if (!marks.next && !marks.bar) return;
  const bar = () => marks.bar ? [...document.querySelectorAll(marks.bar)].find(e => e.offsetParent) : null;
  const nextBtn = () => { if (marks.next) { const b = document.querySelector(marks.next); return b && b.offsetParent && !b.disabled ? b : null; } const b = bar(); const n = b && b.querySelector('[data-s="next"]'); return n && !n.disabled && +b.dataset.n > 0 ? n : null; };
  const sayText = () => { const s = marks.say && [...document.querySelectorAll(marks.say)].find(e => e.offsetParent); return s ? s.textContent : ''; };
  let pressed = null, before = '', k0 = null;
  const f = () => {
    if (performance.now() > 90000) return;
    if (!document.body) return requestAnimationFrame(f);
    if (!pressed) { const b = nextBtn(); if (b) { before = sayText(); const br = bar(); k0 = br ? br.dataset.k : null; pressed = performance.now(); b.click(); } return requestAnimationFrame(f); }
    const br = bar();
    if ((br && br.dataset.k !== k0) || (sayText() && sayText() !== before)) { seen.step = performance.now(); return; }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

async function session(browser) {
  const ctx = await browser.newContext(DESK ? { viewport: { width: 1350, height: 940 } } : { viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1.75 });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  if (!DESK) { await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8 * 0.9, uploadThroughput: 750e3 / 8 * 0.9 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  return { ctx, p };
}

async function runIt(p, kind) {
  return p.evaluate(async kind => {
    const until = (fn, ms = 120000) => new Promise(ok => { const t0 = performance.now(); const f = () => { let v; try { v = fn(); } catch (e) { v = null; } if (v) return ok(performance.now()); if (performance.now() - t0 > ms) return ok(null); requestAnimationFrame(f); }; f(); });
    if (kind === 'sql') {
      await until(() => document.querySelector('#sql [data-a="edit"]'));
      document.querySelector('#sql [data-a="edit"]').click();
      const ta = document.querySelector('#sql .sq-form textarea'); ta.value = ta.value.replace(/;?\s*$/, '') + ';'; ta.dispatchEvent(new Event('input'));
      document.querySelector('#sql .sq-form').requestSubmit();
      return until(() => /Real PostgreSQL/.test((document.querySelector('#sql .sq-badge') || {}).textContent || ''));
    }
    if (kind === 'practice') {
      await until(() => { const b = document.querySelector('#pr-test'); return b && !b.hidden && !b.disabled; });
      const b = document.querySelector('#pr-test'); b.click();
      await until(() => b.disabled, 5000);
      return until(() => !b.disabled && (document.querySelector('#pr-console') || {}).textContent.trim().length > 3);
    }
    if (kind === 'tony') {
      await until(() => document.querySelector('#cx-text'));
      const ta = document.querySelector('#cx-text'); ta.value = 'what is a hash table'; ta.dispatchEvent(new Event('input'));
      ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return until(() => document.querySelector('.tn-lib, .cx-m.ai .tn-prov'));
    }
    if (kind === 'mock') {
      await until(() => document.querySelector('#cx-start'));
      const n = document.querySelectorAll('.cx-m.ai').length;
      document.querySelector('#cx-start').click();
      return until(() => document.querySelectorAll('.cx-m.ai').length > n);
    }
    return null;
  }, kind);
}

const med = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const rng = a => { const s = a.filter(x => x != null); return s.length ? [Math.min(...s), Math.max(...s)] : null; };

(async () => {
  const browser = await chromium.launch(), R = {};
  const only = process.env.STUDENT_ONLY ? process.env.STUDENT_ONLY.split(',') : null;
  for (const E of EXP.filter(e => !only || only.includes(e.name))) {
    const r = R[E.name] = { content: [], explain: [], sim: [], step: [], run: [], errors: 0 };
    for (let run = 0; run < RUNS; run++) {
      const s = await session(browser);
      s.p.on('pageerror', () => r.errors++);
      await s.p.addInitScript(watch, E.marks);
      await s.p.goto(BASE + '/' + E.hash, { waitUntil: 'commit' });
      const stepping = !!(E.marks.next || E.marks.bar);
      if (stepping) await s.p.waitForFunction(() => window.__lrSeen && window.__lrSeen.step != null, null, { timeout: 60000 }).catch(() => {});
      const rn = E.run ? await runIt(s.p, E.run).catch(() => null) : null;
      await s.p.waitForFunction(m => { const S = window.__lrSeen || {}; return ['content', 'explain', 'sim'].filter(k => m[k]).every(k => S[k] != null); }, E.marks, { timeout: 60000 }).catch(() => {});
      const seen = await s.p.evaluate(() => window.__lrSeen || {});
      for (const k of ['content', 'explain', 'sim']) if (E.marks[k]) r[k].push(seen[k] == null ? null : Math.round(seen[k]));
      if (stepping) r.step.push(seen.step == null ? null : Math.round(seen.step));
      if (E.run) r.run.push(rn == null ? null : Math.round(rn));
      await s.ctx.close();
    }
    console.log(E.name, JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k, v]) => Array.isArray(v) && v.length).map(([k, v]) => [k, med(v)]))), r.errors ? `(${r.errors} page errors)` : '');
  }
  const sum = {}; for (const [k, v] of Object.entries(R)) sum[k] = Object.fromEntries(Object.entries(v).filter(([, a]) => Array.isArray(a) && a.length).map(([m, a]) => [m, { median: med(a), range: rng(a), missing: a.filter(x => x == null).length }]));
  fs.writeFileSync(OUT, JSON.stringify({ base: BASE, phone: !DESK, runs: RUNS, raw: R, summary: sum }, null, 1));
  await browser.close();
})();
