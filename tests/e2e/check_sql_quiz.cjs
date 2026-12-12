// SQL lessons' check questions against real PostgreSQL (PGlite in assets/vendor, in Chromium): audit finding
// LR2-EDU-009. A question that says what a query returns carries the query (`run`, run after the lesson's setup) and
// either the exact rows (`rows`, NULL written as "NULL") or a piece of the error PostgreSQL must give (`error`). This
// suite runs each one in a fresh lab database and fails when PostgreSQL disagrees with what the question teaches.
// It also holds every lesson to the floor: at least two check questions and a common-mistake note.
//   SQL_QUIZ_ONLY=<id,id> limits it to some lessons.
const { chromium } = require('playwright');
const { serve, context, loadAll } = require('./lib/site.cjs');

let fails = 0, checked = 0;
const ok = (c, msg) => { if (!c) { console.log('FAIL ' + msg); fails++; } else if (process.env.SQL_QUIZ_VERBOSE) console.log('ok   ' + msg); };

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const ctx = await context(browser, { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(site.base + '/#/sql');
  await page.waitForTimeout(400);
  await loadAll(page);
  await page.waitForFunction(() => window.LR_SQL && window.LR_SQL_DATA, null, { timeout: 30000 });
  const only = process.env.SQL_QUIZ_ONLY ? process.env.SQL_QUIZ_ONLY.split(',') : null;
  const ids = (await page.evaluate(() => window.LR_SQL_DATA.order)).filter(id => !only || only.includes(id));
  let floor = 0;
  for (const id of ids) {
    const c = await page.evaluate(i => { const c = window.LR_SQL_DATA.concept(i); return { setup: c.setup || '', mistake: c.mistake || '', quiz: c.quiz || [] }; }, id);
    ok(c.quiz.length >= 2 && c.mistake.trim(), `${id}: ${c.quiz.length} check questions${c.mistake.trim() ? '' : ', no common-mistake note'} (needs 2 and a note)`);
    if (c.quiz.length >= 2 && c.mistake.trim()) floor++;
    for (const [n, q] of c.quiz.entries()) {
      if (!q.run) continue;
      checked++;
      const got = await page.evaluate(async ([setup, run]) => {
        try {
          return await window.LR_SQL.lab(setup, async db => {
            const out = await window.LR_SQL.run(db, run);
            const last = out[out.length - 1] || {};
            const fmt = v => v === null || v === undefined ? 'NULL' : v instanceof Date ? (v.toISOString().endsWith('T00:00:00.000Z') ? v.toISOString().slice(0, 10) : v.toISOString()) : typeof v === 'object' ? JSON.stringify(v) : String(v);
            const bad = out.find(r => r.err);
            return bad ? { err: String(bad.err.message || bad.err.msg || JSON.stringify(bad.err)) } : { rows: (last.rows || []).map(r => r.map(fmt)) };
          });
        } catch (e) { return { err: 'lab failed: ' + String(e && e.message || e) }; }
      }, [c.setup, q.run]);
      const tag = `${id} question ${n + 1}`;
      if (q.error) ok(got.err && got.err.includes(q.error), `${tag}: expected an error containing "${q.error}", PostgreSQL gave ${got.err ? 'the error "' + got.err + '"' : 'rows ' + JSON.stringify(got.rows)}`);
      else ok(!got.err && JSON.stringify(got.rows) === JSON.stringify(q.rows), `${tag}: expected ${JSON.stringify(q.rows)}, PostgreSQL gave ${got.err ? 'the error "' + got.err + '"' : JSON.stringify(got.rows)}`);
    }
  }
  ok(!errors.length, `no page errors (${errors.slice(0, 2).join(' | ')})`);
  await browser.close(); site.close();
  console.log(`SQL check questions: ${checked} run against PostgreSQL, ${floor}/${ids.length} lessons meet the floor (2 questions + a mistake note), ${fails} problems`);
  process.exitCode = fails ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
