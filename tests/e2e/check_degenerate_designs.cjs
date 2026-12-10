// Degenerate designs must fail every architecture challenge (audit finding LR-FUNC-002).
// Four designs, evaluated by the challenge engine the page uses (LR_CH_ENGINE.evaluate):
//   empty         nothing on the canvas
//   users only    the Users part alone
//   disconnected  every part of the reference design, with no connections
//   app servers   Users -> 50 app servers, no storage, queue or anything else
// Each must fail all 66 challenges, and the reference design of every challenge must still pass.
// Then, per challenge, the reference made non-functional in three ways must fail, with no green test at all beyond
// the "Does it work?" ones that genuinely pass:
//   no storage     every database, object store, index and log removed (where the reference keeps data)
//   job removed    each part that does one of the challenge's jobs (model server, vector store, ...) removed
//   dead end       one load balancer or gateway left with nothing behind it
// And a working design is never blocked: the reference with one more server in each group passes every "Does it
// work?" test.
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const ctx = await context(browser, { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(site.base + '/#/build');
  await page.waitForFunction(() => window.LR_CH_ENGINE && window.LR_CH_ENGINE.data.length);
  await page.evaluate(() => lrNeed('ch'));   // every challenge's tests and reference (Phase 2B: one bundle per challenge, ch brings them all)
  const r = await page.evaluate(() => {
    const E = window.LR_CH_ENGINE, users = { id: 'users', kind: 'client', x: 90, y: 280 };
    const designs = {
      'empty': () => ({ nodes: [], edges: [] }),
      'users only': () => ({ nodes: [users], edges: [] }),
      'disconnected': C => ({ nodes: C.reference.nodes.map(n => Object.assign({}, n)), edges: [] }),
      'app servers': () => ({ nodes: [users, { id: 'app', kind: 'app', x: 320, y: 280, n: 50 }], edges: [['users', 'app']] }),
    };
    const out = { n: E.data.length, pass: {}, ref: 0, refFails: [], broken: [], brokenRuns: 0, extraFails: [] };
    const KEEP = ['sql', 'nosql', 'blob', 'search', 'vector', 'geo', 'dwh', 'kafka'], JOBS = ['gpu', 'embed', 'vector', 'guard', 'search', 'geo', 'dwh', 'blob', 'ext', 'ws'];
    const without = (C, drop) => { const ids = new Set(C.reference.nodes.filter(drop).map(n => n.id)); return { nodes: C.reference.nodes.filter(n => !ids.has(n.id)).map(n => Object.assign({}, n)), edges: C.reference.edges.filter(([a, b]) => !ids.has(a) && !ids.has(b)) }; };
    const judge = (C, name, d) => { out.brokenRuns++; const e = E.evaluate(C, d);
      const green = e.checks.filter(c => c.pass && c.scen !== 'flow');
      if (e.ok || green.length) out.broken.push(`${C.id} ${name}: ${e.ok ? 'passes' : green.length + ' performance test(s) shown as passing: ' + green.map(c => c.id).join(', ')}`); };
    for (const C of E.data) {
      const kinds = new Set(C.reference.nodes.map(n => n.kind)), F = E.checks(C).filter(c => c.scen === 'flow').map(c => c.id);
      if (F.includes('flow-keep')) judge(C, 'no storage', without(C, n => KEEP.includes(n.kind)));
      JOBS.filter(k => F.includes('flow-' + k)).forEach(k => judge(C, 'without ' + k, without(C, n => n.kind === k)));
      const pass = C.reference.nodes.find(n => n.kind === 'lb' || n.kind === 'gateway');
      if (pass) judge(C, 'dead end at ' + pass.id, { nodes: C.reference.nodes.map(n => Object.assign({}, n)), edges: C.reference.edges.filter(([a]) => a !== pass.id) });
      /* a working design with more capacity is never stopped at "Does it work?" */
      const bigger = { nodes: C.reference.nodes.map(n => Object.assign({}, n, ['web', 'app', 'worker'].includes(n.kind) ? { n: (n.n || 1) + 1 } : {})), edges: C.reference.edges };
      const eb = E.evaluate(C, bigger); if (eb.broken) out.extraFails.push(C.id + ': ' + eb.checks.filter(c => c.scen === 'flow' && !c.pass).map(c => c.id).join(', '));
    }
    for (const name in designs) out.pass[name] = [];
    for (const C of E.data) {
      if (E.evaluate(C, { nodes: C.reference.nodes, edges: C.reference.edges }).ok) out.ref++; else out.refFails.push(C.id);
      for (const [name, d] of Object.entries(designs)) {
        let e; try { e = E.evaluate(C, d(C)); } catch (x) { continue; }   // a design the engine refuses does not pass
        if (e.ok) out.pass[name].push(`${C.id} (${C.level})`);
      }
    }
    return out;
  });
  const bad = [];
  for (const [name, ids] of Object.entries(r.pass)) {
    console.log(`${name.padEnd(13)} passes ${ids.length} of ${r.n}${ids.length ? ': ' + ids.join(', ') : ''}`);
    if (ids.length) bad.push(`"${name}" passes ${ids.length} of ${r.n} challenges`);
  }
  console.log(`reference designs pass ${r.ref} of ${r.n}`);
  console.log(`references made non-functional: ${r.brokenRuns} designs, ${r.broken.length} passed or showed a green performance test`);
  if (r.broken.length) bad.push('non-functional designs judged as working:\n  ' + r.broken.join('\n  '));
  if (r.extraFails.length) bad.push('a working design (reference with one more server in each group) failed "Does it work?": ' + r.extraFails.join(', '));
  if (r.ref !== r.n) bad.push('reference designs fail: ' + r.refFails.join(', '));
  if (errors.length) bad.push('page errors: ' + errors.slice(0, 3).join(' | '));
  await browser.close(); site.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`degenerate designs: ${bad.length} problems`); process.exit(1); }
  console.log(`degenerate designs: all four fail all ${r.n} challenges, ${r.brokenRuns} broken references fail with nothing shown as passing, every reference passes`);
})().catch(e => { console.error(e); process.exit(1); });
