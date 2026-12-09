// Degenerate designs must fail every architecture challenge (audit finding LR-FUNC-002).
// Four designs, evaluated by the challenge engine the page uses (LR_CH_ENGINE.evaluate):
//   empty         nothing on the canvas
//   users only    the Users part alone
//   disconnected  every part of the reference design, with no connections
//   app servers   Users -> 50 app servers, no storage, queue or anything else
// Each must fail all 66 challenges, and the reference design of every challenge must still pass.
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
  const r = await page.evaluate(() => {
    const E = window.LR_CH_ENGINE, users = { id: 'users', kind: 'client', x: 90, y: 280 };
    const designs = {
      'empty': () => ({ nodes: [], edges: [] }),
      'users only': () => ({ nodes: [users], edges: [] }),
      'disconnected': C => ({ nodes: C.reference.nodes.map(n => Object.assign({}, n)), edges: [] }),
      'app servers': () => ({ nodes: [users, { id: 'app', kind: 'app', x: 320, y: 280, n: 50 }], edges: [['users', 'app']] }),
    };
    const out = { n: E.data.length, pass: {}, ref: 0, refFails: [] };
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
  if (r.ref !== r.n) bad.push('reference designs fail: ' + r.refFails.join(', '));
  if (errors.length) bad.push('page errors: ' + errors.slice(0, 3).join(' | '));
  await browser.close(); site.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`degenerate designs: ${bad.length} problems`); process.exit(1); }
  console.log(`degenerate designs: all four fail all ${r.n} challenges; every reference passes`);
})().catch(e => { console.error(e); process.exit(1); });
