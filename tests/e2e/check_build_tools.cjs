// Checks the playground's building tools in a real browser:
//   library groups and search, the rate limiter and the metrics collector in the traffic model,
//   multi-select (Shift-click and a Shift-drag box), moving/duplicating/aligning/removing a group,
//   Tidy, Reset and undo, saving and reopening designs, rejecting broken design files,
//   SVG/PNG/JSON export, and the bottleneck tag.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await page.setContent(html);
  await page.evaluate(() => { location.hash = '#/build'; });
  await page.waitForSelector('#bd-rig svg');
  const bad = [];
  const X = (f, a) => page.evaluate(f, a);
  const center = async sel => { const b = await (await page.$(sel)).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const load = async k => { await page.selectOption('#bd-preset', k); await page.click('#bd-load'); await page.waitForSelector('#bd-rig svg'); };

  /* library */
  const cats = await page.$$eval('.bd-pal-g h3', hs => hs.map(h => h.textContent));
  if (cats.join() !== 'Networking,Compute,Caching,Storage,Messaging,Security,Reliability,Observability,Outside services,AI') bad.push('library groups: ' + cats);
  await page.fill('#bd-pal-q', 'limit');
  let shown = await page.$$eval('.bd-part:not([hidden])', bs => bs.map(b => b.dataset.add));
  if (!shown.includes('ratelimit') || shown.length > 3) bad.push('searching "limit" shows ' + shown);
  await page.fill('#bd-pal-q', 'zzzz');
  if (await page.$eval('#bd-pal-none', e => e.hidden)) bad.push('no "nothing matches" note for an empty search');
  await page.fill('#bd-pal-q', 'metrics'); await page.press('#bd-pal-q', 'Enter');
  if (!(await X(() => window.LR_BUILD.state.B.nodes.some(n => n.kind === 'monitor')))) bad.push('Enter in the library search did not add the first match');
  await page.fill('#bd-pal-q', '');

  /* rate limiter: caps what reaches the app and its rejections count as failures */
  await load('starter');
  const rl = await X(() => { const L = window.LR_BUILD, B = L.state.B; B.rps = B.rpsBase = 20000; L.state.sel = null; L.add('ratelimit', 200, 140, false); const id = L.state.sel; B.nodes.find(n => n.id === id).cap = 3000;
    B.edges = B.edges.filter(e => e.join('>') !== 'users>lb'); B.edges.push(['users', id], [id, 'lb']); const M = L.solve(); return [M.node.app.offered, M.node[id].failed, M.errPct]; });
  if (!(Math.abs(rl[0] - 3000) < 1)) bad.push(`a 3k/s limiter let ${rl[0]}/s through`);
  if (!(rl[1] > 16000 && rl[2] > 80)) bad.push(`limiter rejections not counted: ${rl}`);
  /* metrics collector: gets a copy, and its overload is not a user failure */
  const mon = await X(() => { const L = window.LR_BUILD, B = L.state.B; B.rps = B.rpsBase = 2000; L.state.sel = null; L.add('monitor', 600, 450, false); const id = L.state.sel; B.nodes.find(n => n.id === id).cap = 100;
    L.link('app', id); const M = L.solve(); return [M.node[id].offered, M.node.db.offered, M.errPct, M.edge['app>' + id].rate]; });
  if (!(mon[0] > 1900)) bad.push(`collector did not get a copy of the app's traffic: ${mon}`);
  if (!(Math.abs(mon[1] - 2000) < 1)) bad.push(`adding a collector changed what reaches the database: ${mon}`);
  if (!(mon[2] < 1)) bad.push(`an overloaded collector counted as failed user requests: ${mon[2]}%`);
  if (!(await X(() => !window.LR_BUILD.canLink(window.LR_BUILD.state.B.nodes.find(n => n.kind === 'monitor').id, 'db').ok))) bad.push('the collector was allowed to send requests');

  /* multi-select by Shift-click, group drag, duplicate with inner wires, align, remove */
  await load('starter');
  const ac = await center('#bd-rig .rig-n[data-id="app"] .rig-g'), dc = await center('#bd-rig .rig-n[data-id="db"] .rig-g');
  await page.mouse.click(...ac); await page.keyboard.down('Shift'); await page.mouse.click(...dc); await page.keyboard.up('Shift');
  let multi = await X(() => window.LR_BUILD.state.multi);
  if (multi.sort().join() !== 'app,db') bad.push('Shift-click did not select two parts: ' + multi);
  if (!(await page.$('#bd-m-row'))) bad.push('no group panel for two parts');
  const before = await X(() => window.LR_BUILD.state.B.nodes.filter(n => ['app', 'db'].includes(n.id)).map(n => [n.x, n.y]));
  await page.mouse.move(...ac); await page.mouse.down(); await page.mouse.move(ac[0], ac[1] + 90, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(80);
  const after = await X(() => window.LR_BUILD.state.B.nodes.filter(n => ['app', 'db'].includes(n.id)).map(n => [n.x, n.y]));
  if (!(after[0][1] > before[0][1] + 40 && after[1][1] - before[1][1] === after[0][1] - before[0][1])) bad.push(`the group did not move together: ${JSON.stringify(before)} -> ${JSON.stringify(after)}`);
  const dup = await X(() => { const L = window.LR_BUILD; const ids = L.duplicateMany(['app', 'db']); return [ids.length, L.state.B.edges.some(e => e[0] === ids[0] && e[1] === ids[1])]; });
  if (!(dup[0] === 2 && dup[1])) bad.push('duplicating app + database did not copy the wire between them');
  await X(() => window.LR_BUILD.undo());
  await X(() => { window.LR_BUILD.selectMany(['lb', 'app', 'db']); window.LR_BUILD.align('row'); });
  const ys = await X(() => window.LR_BUILD.state.B.nodes.filter(n => ['lb', 'app', 'db'].includes(n.id)).map(n => n.y));
  if (new Set(ys).size !== 1) bad.push('Line up in a row left different heights: ' + ys);
  /* Shift-drag box selects what is inside */
  const sb = await (await page.$('#bd-rig svg')).boundingBox();
  await X(() => window.LR_BUILD.selectMany([]));
  await page.keyboard.down('Shift'); await page.mouse.move(sb.x + 4, sb.y + 4); await page.mouse.down(); await page.mouse.move(sb.x + sb.width - 4, sb.y + sb.height - 4, { steps: 6 }); await page.mouse.up(); await page.keyboard.up('Shift');
  multi = await X(() => window.LR_BUILD.state.multi);
  if (multi.length !== 4) bad.push('a box over the whole canvas selected ' + multi.length + ' parts');
  await page.keyboard.press('Delete');
  const left = await X(() => window.LR_BUILD.state.B.nodes.map(n => n.kind));
  if (left.join() !== 'client') bad.push('removing everything selected should keep only the users: ' + left);
  await page.keyboard.press('Control+z');
  if ((await X(() => window.LR_BUILD.state.B.nodes.length)) !== 4) bad.push('undo did not bring back the removed group');

  /* tidy: every wire runs left to right afterwards */
  await X(() => { const B = window.LR_BUILD.state.B; B.nodes.forEach((n, i) => { n.x = 900 - i * 200; n.y = 100 + i * 90; }); });
  await page.click('#bd-tidy');
  const wires = await X(() => { const B = window.LR_BUILD.state.B, at = id => B.nodes.find(n => n.id === id); return B.edges.every(([a, b]) => at(a).x < at(b).x) && at('users').x === Math.min(...B.nodes.map(n => n.x)); });
  if (!wires) bad.push('after Tidy some wire runs right to left or the users are not leftmost');
  /* reset and undo */
  await page.click('#bd-reset');
  if ((await X(() => window.LR_BUILD.state.B.nodes.length)) !== 1) bad.push('Reset did not leave only the users');
  await page.click('#bd-undo');
  if ((await X(() => window.LR_BUILD.state.B.nodes.length)) !== 4) bad.push('undo after Reset did not restore the design');

  /* saved designs */
  await load('cached');
  await page.click('#bd-designs'); await page.fill('#bd-save-n', 'Cached v1'); await page.click('.bd-save button');
  if (!(await page.$('.bd-saved .bd-open'))) bad.push('the saved design is not listed');
  await page.keyboard.press('Escape');
  await load('starter');
  await page.click('#bd-designs'); await page.click('.bd-saved .bd-open');
  const reopened = await X(() => window.LR_BUILD.state.B.nodes.map(n => n.kind).sort().join());
  if (reopened !== 'app,cache,cdn,client,sql,lb'.split(',').sort().join()) bad.push('reopening the saved design gave ' + reopened);
  await page.click('#bd-designs'); await page.click('.bd-saved [data-del]');
  if (!(await page.$('.bd-saved'))) bad.push('the first press of × deleted without asking');
  await page.click('.bd-saved [data-del]');
  if (await page.$('.bd-saved')) bad.push('the second press of × did not delete');
  await page.keyboard.press('Escape');
  /* design files are checked */
  const chk = await X(() => { const L = window.LR_BUILD; return [L.check({ nodes: [{ id: 'u', kind: 'client', x: 1, y: 1 }, { id: 'd', kind: 'sql', x: 5, y: 5 }, { id: 'a', kind: 'app', x: 3, y: 3 }], edges: [['u', 'a'], ['a', 'd'], ['d', 'u'], ['a', 'nope']] }), L.check({ nodes: [{ id: 'x', kind: 'rocket' }], edges: [] }), L.check({ nodes: [{ id: 'a', kind: 'app' }], edges: [] }), L.check('nonsense')]; });
  if (!(chk[0].design && chk[0].design.edges.length === 2 && chk[0].dropped === 2)) bad.push('a file with two bad wires was not trimmed to the two good ones: ' + JSON.stringify(chk[0]));
  if (!chk[1].err || !chk[2].err || !chk[3].err) bad.push('unknown parts, missing users or junk were accepted');

  /* export */
  const svg = await X(() => window.LR_BUILD.svg().svg);
  const parsed = await X(s => { const d = new DOMParser().parseFromString(s, 'image/svg+xml'); return [!d.querySelector('parsererror'), (s.match(/data-drop|bd-port|class=/g) || []).length]; }, svg);
  if (!parsed[0]) bad.push('exported SVG is not valid XML');
  if (parsed[1]) bad.push('exported SVG still holds editor handles or classes');
  for (const [label, ext] of [['SVG', 'svg'], ['PNG', 'png'], ['JSON', 'json']]) {
    const dl = page.waitForEvent('download', { timeout: 8000 }).catch(() => null);
    await page.click('#bd-export'); await page.click(`#bd-menu [role="menuitem"]:has-text("${label}")`);
    const d = await dl; if (!d) { bad.push(`no ${label} download`); continue; }
    if (!d.suggestedFilename().endsWith('.' + ext)) bad.push(`${label} download named ${d.suggestedFilename()}`);
    const p = await d.path(); const size = fs.statSync(p).size; if (size < 500) bad.push(`${label} file is only ${size} bytes`);
    if (ext === 'json') { const j = JSON.parse(fs.readFileSync(p, 'utf8')); const back = await X(d => window.LR_BUILD.check(d.design), j); if (!back.design || back.dropped) bad.push('the exported JSON does not reopen cleanly'); }
  }

  /* bottleneck tag */
  await load('starter');
  await X(() => { const B = window.LR_BUILD.state.B; B.rps = B.rpsBase = 9000; });
  await page.waitForTimeout(400);
  const tag = await page.$eval('#bd-rig .bd-bn', g => g.textContent);
  if (!/Bottleneck/.test(tag)) bad.push('no bottleneck tag at 9k/s on three app servers: ' + tag);
  await X(() => { const B = window.LR_BUILD.state.B; B.rps = B.rpsBase = 500; }); await page.waitForTimeout(400);
  if ((await page.$eval('#bd-rig .bd-bn', g => g.textContent)).trim()) bad.push('bottleneck tag shown at a calm 500/s');

  if (errors.length) bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log('Playground tools: library, limiter, collector, multi-select, tidy, reset, saved designs, file checks, export and bottleneck tag checked');
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
})();
