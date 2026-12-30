// The SQL track (src/js/41-45*) against the real PostgreSQL engine (PGlite in assets/vendor), in Chromium. Checks:
//   1. #/sql lists every written concept, and the Databases tab and hub show the track,
//   2. every lesson builds its simulation from real PostgreSQL with no error, the authored expectations hold
//      (a statement the lesson says is rejected really is, and the reverse), it reaches its last step, and the
//      lesson is then marked watched; pipeline lessons end on exactly PostgreSQL's own result,
//   3. editing a lesson's SQL rebuilds the simulation, and SQL the simulation can't follow gets a plain message,
//   4. the Playground: runs SQL on every dataset, reports a real error with its position, Explain draws a plan with
//      real numbers, Compare reports both queries, Relationships draws a line per foreign key, Reset rebuilds,
//      the transaction chip follows BEGIN/ROLLBACK, generated rows insert, and nothing scrolls sideways on a phone.
// SQL_ONLY=<id,id> limits step 2 to some lessons.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, reducedMotion: 'reduce' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));

  // 1
  await page.goto(B + '/#/sql');
  await page.waitForSelector('#sql [data-sqles]');
  const ids = await page.evaluate(() => [...document.querySelectorAll('#sql .ds-topics [data-sqles]')].map(b => b.dataset.sqles));
  const expected = await page.evaluate(() => window.LR_SQL_DATA.order);
  ok(ids.length === expected.length && ids.every((x, i) => x === expected[i]), `the curriculum lists all ${expected.length} written lessons in order`);
  ok(await page.isVisible('.modes .tab[data-mode="databases"]'), 'the Databases tab is shown');
  ok(await page.getAttribute('.modes .tab[data-mode="databases"]', 'aria-selected') === 'true', 'the Databases tab is lit on #/sql');
  await page.click('.modes .tab[data-mode="databases"]');
  await page.waitForSelector('#hub [data-lr-track="sql"]');
  ok((await page.textContent('#hub [data-lr-track="sql"]')).includes(`${expected.length} lessons`), 'the hub lists the SQL track with its real lesson count');

  // 2
  const only = process.env.SQL_ONLY ? process.env.SQL_ONLY.split(',') : null;
  for (const id of expected.filter(x => !only || only.includes(x))) {
    await page.evaluate(i => { location.hash = '#/sql/learn/' + i; }, id);
    const t0 = Date.now();
    // the lesson is drawn once its recorded run's bundle is here (first lesson of a level): wait for this lesson's player
    await page.waitForFunction(i => { if (typeof sqx === 'undefined' || !sqx.player || sqx.player.C.id !== i) return false; const c = document.querySelector('#sq-player .lr-steps'); const e = document.querySelector('#sq-player .ds-err'); return (c && +c.dataset.n > 0) || (e && !e.hidden); }, id, { timeout: 60000 }).catch(() => {});
    const st = await page.evaluate(() => ({ err: (() => { const e = document.querySelector('#sq-player .ds-err'); return e && !e.hidden ? e.textContent : ''; })(), count: ((e => e ? e.dataset.k + ' / ' + e.dataset.n : '')(document.querySelector('#sq-player .lr-steps'))) }));
    const n = +(st.count.split('/')[1] || 0);
    ok(!st.err && n >= 3, `${id}: ${n} steps from real PostgreSQL (${await page.evaluate(() => sqx.player && sqx.player.recorded ? "recorded run" : "live")}) in ${Date.now() - t0} ms${st.err ? ' — ' + st.err : ''}`);
    if (!n) continue;
    await page.evaluate(() => document.querySelector('#sq-player .lr-seg').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })));
    await page.waitForTimeout(150);
    const watched = await page.evaluate(i => JSON.parse(localStorage.getItem('lr.sql.p.' + i) || '{}').watched === 1, id);
    ok(watched, `${id}: reaching the last step marks it watched`);
    const sim = await page.evaluate(i => window.LR_SQL_DATA.concept(i).sim, id);
    if (sim === 'pipeline') {
      const same = await page.evaluate(async i => {
        const C = window.LR_SQL_DATA.concept(i);
        const shown = [...document.querySelectorAll('#sq-player .sq-t.res .sq-t-r:not(.hd)')].map(r => [...r.querySelectorAll('span')].map(s => s.textContent).join('|'));
        const real = await window.LR_SQL.lab(window.LR_SQL_DATA.setup(C), db => db.query(C.sql, [], { rowMode: 'array' }));
        const want = real.rows.map(r => r.map(v => v === null ? 'NULL' : window.LR_SQL_DATA.fmt(v)).join('|'));
        return { ok: shown.length === want.length && shown.every((s, k) => s === want[k]), shown, want };
      }, id);
      ok(same.ok, `${id}: the last step shows exactly PostgreSQL's result, in its order` + (same.ok ? '' : ` (shown ${JSON.stringify(same.shown)} vs ${JSON.stringify(same.want)})`));
    }
  }

  // 3
  await page.evaluate(() => { localStorage.removeItem('lr.sql.q.where'); location.hash = '#/sql/learn/where'; });
  await page.waitForFunction(() => /\d+ \/ \d+/.test(((e => e ? e.dataset.k + ' / ' + e.dataset.n : '')(document.querySelector('#sq-player .lr-steps')))), null, { timeout: 60000 });
  const before = await page.evaluate(() => ((e => e ? e.dataset.k + ' / ' + e.dataset.n : '')(document.querySelector('#sq-player .lr-steps'))));
  await page.click('#sq-player [data-a="edit"]');
  await page.fill('#sq-player .sq-form textarea', "SELECT name, price FROM plants WHERE price < 10 ORDER BY price DESC LIMIT 2");
  await page.click('#sq-player .sq-form [type="submit"]');
  await page.waitForFunction(b => ((e => e ? e.dataset.k + ' / ' + e.dataset.n : '')(document.querySelector('#sq-player .lr-steps'))) !== b, before, { timeout: 30000 });
  await page.evaluate(() => document.querySelector('#sq-player .lr-seg').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })));
  const edited = await page.$$eval('#sq-player .sq-t.res .sq-t-r:not(.hd)', rs => rs.map(r => r.querySelector('span').textContent));
  ok(JSON.stringify(edited) === JSON.stringify(['Pothos', 'Lavender']), `an edited query rebuilds the simulation from the new run: ${JSON.stringify(edited)}`);
  await page.fill('#sq-player .sq-form textarea', "SELECT kind, count(*) FROM plants GROUP BY kind");
  await page.click('#sq-player .sq-form [type="submit"]');
  await page.waitForSelector('#sq-player .ds-err:not([hidden])');
  ok(/GROUP BY/.test(await page.textContent('#sq-player .ds-err')), 'SQL the simulation cannot follow gets a plain message');
  await page.fill('#sq-player .sq-form textarea', "SELECT * FROM plantz");
  await page.click('#sq-player .sq-form [type="submit"]');
  await page.waitForFunction(() => /plantz/.test(document.querySelector('#sq-player .ds-err').textContent));
  ok(/does not exist/.test(await page.textContent('#sq-player .ds-err')), 'a real PostgreSQL error reaches the learner');
  await page.click('#sq-player [data-a="example"]');
  await page.evaluate(() => localStorage.removeItem('lr.sql.q.where'));

  // 4
  await page.evaluate(() => { localStorage.removeItem('lr.sql.ed.bank'); location.hash = '#/sql/play/bank'; });
  await page.waitForSelector('#sp-tables [data-sptbl]', { timeout: 60000 });
  const tbls = await page.$$eval('#sp-tables [data-sptbl]', b => b.map(x => x.dataset.sptbl));
  ok(['accounts', 'branches', 'clients', 'transfers'].every(t => tbls.includes(t)), 'the bank dataset lists its tables');
  for (const d of await page.evaluate(() => window.LR_SQL_DATA.datasets)) {
    await page.click(`[data-spds="${d.id}"]`);
    await page.waitForFunction(id => [...document.querySelectorAll('#sp-tables [data-sptbl]')].some(b => b.dataset.sptbl === window.LR_SQL_DATA.datasets.find(x => x.id === id).tables[0]), d.id, { timeout: 30000 });
    await page.fill('#sp-ed', `SELECT count(*) AS n FROM ${d.tables[0]};`);
    await page.click('#sp-run');
    await page.waitForSelector('#sp-out .sq-grid td');
    const n = +(await page.textContent('#sp-out .sq-grid td'));
    ok(n > 0, `${d.id}: ${d.tables[0]} has ${n} rows in the Playground`);
  }
  await page.click('[data-spds="shop"]');
  await page.waitForSelector('#sp-tables [data-sptbl="orders"]');
  await page.fill('#sp-ed', 'SELECT 1;\nSELECT nam FROM products;');
  await page.click('#sp-run');
  await page.waitForSelector('#sp-out .sq-errbox');
  const errText = await page.textContent('#sp-out .sq-errbox');
  ok(/column "nam" does not exist/.test(errText) && /\^/.test(errText), 'a failing statement shows PostgreSQL\'s message and a caret at the position');
  const sel = await page.evaluate(() => { const t = document.querySelector('#sp-ed'); return t.value.slice(t.selectionStart, t.selectionStart + 3); });
  ok(sel === 'nam', `the editor selects the error position (${sel})`);
  await page.fill('#sp-ed', 'SELECT o.order_id, c.full_name FROM orders o JOIN customers c USING (customer_id) WHERE o.status = \'returned\';');
  await page.click('#sp-plan');
  await page.waitForSelector('#sp-out .sq-pn');
  const plan = await page.textContent('#sp-out .sq-plan');
  ok(/Join|Nested Loop/.test(plan) && /ms/.test(plan) && /pages/.test(plan), 'Explain draws the real plan with times and pages');
  await page.click('#sp-cmp');
  await page.waitForSelector('#sp-ed2');
  await page.fill('#sp-ed', 'SELECT * FROM orders WHERE customer_id = 8;');
  await page.fill('#sp-ed2', 'SELECT * FROM orders WHERE customer_id + 0 = 8;');
  await page.click('#sp-run');
  await page.waitForSelector('#sp-out .sq-cmpt');
  ok((await page.textContent('#sp-out .sq-cmpt')).includes('Yes: both return exactly the same rows'), 'Compare checks both queries return the same rows');
  await page.click('#sp-cmp');
  await page.click('[data-spv="er"]');
  await page.waitForSelector('#sp-er .sq-er-tb');
  await page.waitForTimeout(300);
  const lines = await page.$$eval('#sp-er svg path', p => p.length);
  const fks = await page.evaluate(async () => { const db = await window.LR_SQL.play(); return (await db.query("SELECT count(*)::int AS n FROM pg_constraint k JOIN pg_namespace n ON n.oid = k.connamespace WHERE n.nspname = 'shop' AND k.contype = 'f'")).rows[0].n; });
  ok(lines === fks, `Relationships draws one line per foreign key (${lines} of ${fks})`);
  await page.click('[data-spv="res"]');
  await page.fill('#sp-ed', 'BEGIN;\nDELETE FROM reviews;');
  await page.click('#sp-run');
  await page.waitForSelector('#sp-state .sq-chip.tx');
  ok(true, 'the transaction chip appears inside BEGIN');
  await page.fill('#sp-ed', 'ROLLBACK;\nSELECT count(*) FROM reviews;');
  await page.click('#sp-run');
  await page.waitForFunction(() => !document.querySelector('#sp-state .sq-chip.tx'));
  ok(+(await page.textContent('#sp-out .sq-stmt:last-child td')) > 0, 'ROLLBACK brings the deleted rows back and the chip goes');
  await page.click('#sp-gen');
  await page.click('[data-gt="reviews"]');
  await page.fill('#sp-gn', '25');
  await page.evaluate(() => spTables());   // the tables read again meanwhile (after a statement that changes data): the choices stay
  ok(await page.inputValue('#sp-gn') === '25' && await page.getAttribute('[data-gt="reviews"]', 'aria-checked') === 'true', 'Generate rows keeps the chosen table and number when the tables are read again');
  await page.click('#sp-gw');
  ok(/INSERT INTO reviews/.test(await page.inputValue('#sp-ed')), 'Generate rows writes an INSERT into the editor for the learner to read');
  await page.evaluate(() => { document.querySelector('#sp-out').innerHTML = ''; });
  await page.click('#sp-run');
  await page.waitForSelector('#sp-out .sq-stmt');
  const gen = await page.$$eval('#sp-out .sq-stmt', s => s.map(x => x.textContent));
  ok(gen.length === 2 && /25 rows inserted/.test(gen[0]) && !/PostgreSQL said/.test(gen.join('')), 'generated rows insert without breaking a rule: ' + gen[0].replace(/\s+/g, ' ').slice(0, 80));
  // Generate rows opened before another dataset is ready: it waits for that dataset's tables and never writes for the last one's
  // (the last dataset's tables are still being read when the other one is chosen)
  await page.evaluate(() => { spTables(); document.querySelector('[data-spds]:not([aria-selected="true"])').click(); });
  await page.click('#sp-gen');
  await page.waitForSelector('#sp-genbox [data-gt]');
  const offered = await page.$$eval('#sp-genbox [data-gt]', b => b.map(x => x.dataset.gt));
  await page.waitForSelector('#sp-tables [data-sptbl]');
  const real = await page.$$eval('#sp-tables [data-sptbl]', b => b.map(x => x.dataset.sptbl));
  await page.click('#sp-gw');
  ok(offered.join() === real.join() && new RegExp('INSERT INTO ' + real[0]).test(await page.inputValue('#sp-ed')), 'Generate rows offers the tables of the dataset just chosen: ' + offered.join(', '));
  await page.click('[data-spds="shop"]');
  await page.waitForSelector('#sp-tables [data-sptbl="reviews"]');
  await page.click('#sp-reset');
  await page.waitForFunction(() => /built again/.test(document.querySelector('#sp-out').textContent), null, { timeout: 30000 });
  await page.fill('#sp-ed', 'SELECT count(*) FROM reviews;');
  await page.click('#sp-run');
  await page.waitForSelector('#sp-out .sq-grid td');
  ok(+(await page.textContent('#sp-out .sq-grid td')) === 55, 'Reset rebuilds the original rows (55 reviews)');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'the Playground has no sideways scroll on a phone');
  await page.evaluate(() => { location.hash = '#/sql/learn/foreign-keys'; });
  await page.waitForFunction(() => /\d+ \/ \d+/.test(((e => e ? e.dataset.k + ' / ' + e.dataset.n : '')(document.querySelector('#sq-player .lr-steps')))), null, { timeout: 60000 });
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'a lesson has no sideways scroll on a phone');

  // 5 (Phase 4, LR-PERF-005): coming back to a lesson from the Playground starts the lab from a wiped copy of a clean
  // database instead of running initdb again; the copy behaves like a fresh lab, and none is kept when the learner
  // made something the wipe cannot remove (a role)
  for (const role of [false, true]) {
    const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push(String(e)));
    await p2.goto(B + '/#/sql/learn/select'); await p2.waitForFunction(() => window.LR_SQL, null, { timeout: 30000 });
    const r = await p2.evaluate(async role => {
      const S = window.LR_SQL, tables = db => db.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY 1").then(x => x.rows.map(y => y.tablename));
      await S.lab('CREATE TABLE left_over (x int); CREATE SCHEMA extra;', async db => { if (role) await db.exec('CREATE ROLE lr_check_role'); return 1; });
      await S.play(); const kept = S.labState().image;
      const t0 = performance.now();
      const got = await S.lab('CREATE TABLE t (x int); INSERT INTO t VALUES (7);', async db => ({ x: (await db.query('SELECT x FROM t')).rows[0].x, tables: await tables(db),
        schemas: (await db.query("SELECT nspname FROM pg_namespace WHERE nspname = 'extra'")).rows.length,
        pageinspect: (await db.exec('CREATE EXTENSION IF NOT EXISTS pageinspect'), (await db.query("SELECT count(*)::int AS n FROM pg_extension WHERE extname = 'pageinspect'")).rows[0].n),   // as sqInspect does
        page: (await db.query("SELECT lower FROM page_header(get_raw_page('t', 0))")).rows.length,
        role: (await db.query("SELECT count(*)::int AS n FROM pg_roles WHERE rolname = 'lr_check_role'")).rows[0].n }));
      return { kept, from: S.labState().fromImage, ms: Math.round(performance.now() - t0), ...got };
    }, role);
    if (!role) ok(r.kept && r.from && r.x === 7 && JSON.stringify(r.tables) === '["t"]' && !r.schemas && r.pageinspect === 1 && r.page === 1,
      `back from the Playground, the lab starts from the saved clean copy in ${r.ms} ms: lesson setup runs, nothing left from before, pageinspect works (${JSON.stringify(r)})`);
    else ok(!r.kept && !r.from && r.x === 7 && r.role === 0, `a lab where the learner made a role is not saved; the next lab is a fresh one (${JSON.stringify(r)})`);
    await p2.close();
  }

  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close(); server.close();
  console.log(fails ? `${fails} check(s) failed` : 'all SQL checks passed');
  process.exit(fails ? 1 : 0);
})();
