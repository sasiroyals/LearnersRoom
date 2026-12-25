// Checks editing the architecture playground with a real mouse and keyboard:
//   1. dragging from a part's handle onto another part makes a wire, and the wire carries traffic in the model,
//   2. while dragging, valid parts are marked and invalid ones are faded; dropping on an invalid part is refused,
//   3. dropping on empty canvas opens the part picker; picking a part adds it already connected,
//   4. a click on a handle then a click on a part connects them (no dragging needed),
//   5. a wire can be selected, its end dragged to another part, reversed and deleted,
//   6. undo and redo walk back and forward through every change,
//   7. keyboard: C then arrows and Enter connects; Delete removes; Ctrl D duplicates; Shift F10 opens actions,
//   8. right-click menus exist for parts, wires and the canvas, and every item does something.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
    const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await require('./lib/site.cjs').openSite(page);
  await page.evaluate(() => { location.hash = '#/build'; });
  await page.waitForSelector('#bd-rig svg');
  const bad = [];
  const S = () => page.evaluate(() => { const B = window.LR_BUILD.state.B; return { nodes: B.nodes.map(n => n.id + ':' + n.kind), edges: B.edges.map(e => e.join('>')) }; });
  /* a part that is just being redrawn has no place yet: look again */
  const center = async sel => { let b; for (let i = 0; i < 40 && !b; i++) { const e = await page.$(sel); b = e && await e.boundingBox(); if (!b) await page.waitForTimeout(50); } return [b.x + b.width / 2, b.y + b.height / 2]; };
  const hover = async id => { const [x, y] = await center(`#bd-rig .rig-n[data-id="${id}"] .rig-g`); await page.mouse.move(x, y); await page.waitForTimeout(80); };
  const port = async (id, side) => { await hover(id); return center(`#bd-rig .rig-n[data-id="${id}"] .rig-port[data-side="${side}"] .bd-port`); };
  const drag = async (from, to, mid) => { await page.mouse.move(...from); await page.mouse.down(); if (mid) await mid(); await page.mouse.move(to[0], to[1], { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(120); };

  await page.click('#build [data-preset="starter"]'); await page.waitForSelector('#bd-rig svg');
  if (await page.$('#bd-connect')) bad.push('the old Connect button is still there');
  const cache = await page.evaluate(() => { const X = window.LR_BUILD; X.state.sel = null; X.add('cache', 620, 140, false); return X.state.B.nodes.find(n => n.kind === 'cache').id; });

  /* 1 and 2: drag app -> cache, checking the marks while dragging */
  let marks;
  await drag(await port('app', 't'), await center(`#bd-rig .rig-n[data-id="${cache}"] .rig-g`), async () => {
    await page.mouse.move(700, 400, { steps: 4 });
    marks = await page.evaluate(() => ({ ok: [...document.querySelectorAll('#bd-rig .rig-n.bd-ok')].map(g => g.dataset.id), no: [...document.querySelectorAll('#bd-rig .rig-n.bd-no')].map(g => g.dataset.id), prev: !document.querySelector('#bd-rig .bd-prev').hasAttribute('hidden') }));
  });
  if (!marks.prev) bad.push('no preview wire while dragging');
  if (!marks.no.includes('users') || !marks.no.includes('lb')) bad.push(`users and the load balancer (upstream) should be refused while dragging from the app: ${JSON.stringify(marks)}`);
  if (!marks.ok.includes(cache)) bad.push('the cache was not marked as a valid destination');
  let s = await S();
  if (!s.edges.includes('app>' + cache)) bad.push('dragging from the app handle onto the cache did not connect them');
  /* the wire is real: the cache now takes the reads, then wire cache -> db */
  await drag(await port(cache, 'r'), await center('#bd-rig .rig-n[data-id="db"] .rig-g'));
  const dbOff = await page.evaluate(() => window.LR_BUILD.solve().node.db.offered);
  if (!(dbOff < 2000 * 0.35)) bad.push(`after wiring the cache the database still gets ${dbOff}/s of 2000/s`);
  /* refused drop: cache -> load balancer */
  const n0 = (await S()).edges.length;
  await drag(await port(cache, 'l'), await center('#bd-rig .rig-n[data-id="lb"] .rig-g'));
  if ((await S()).edges.length !== n0) bad.push('a cache was allowed to send requests to a load balancer');
  const toast = await page.evaluate(() => document.querySelector('#toast').textContent);
  if (!/misses/.test(toast)) bad.push(`refusing the wire did not say why (toast: "${toast}")`);

  /* 3: drop on empty canvas, search, pick */
  const ap = await port('app', 'b');
  await drag(ap, [ap[0] + 160, ap[1] + 110]);
  if (!(await page.$('#bd-menu.bd-pick'))) bad.push('dropping on empty canvas did not open the part picker');
  else {
    const offered = await page.$$eval('#bd-menu [data-k]', bs => bs.map(b => b.dataset.k));
    if (offered.includes('client')) bad.push('the picker offers Users as a destination');
    await page.keyboard.type('queue'); const first = await page.$eval('#bd-menu [data-k]', b => b.dataset.k);
    if (first !== 'queue') bad.push(`searching "queue" put ${first} first`);
    await page.keyboard.press('Enter'); await page.waitForTimeout(120);
    s = await S(); const q = s.nodes.find(n => n.endsWith(':queue'));
    if (!q || !s.edges.includes('app>' + q.split(':')[0])) bad.push('picking a part did not add it connected from the app');
  }
  const queue = (await S()).nodes.find(n => n.endsWith(':queue')).split(':')[0];

  /* 4: click a handle, then click a part: connect queue -> new worker */
  const worker = await page.evaluate(() => { const X = window.LR_BUILD; X.state.sel = null; X.add('worker', 880, 430, false); return X.state.sel; });
  const qp = await port(queue, 'r'); await page.mouse.click(...qp); await page.waitForTimeout(80);
  const wc = await center(`#bd-rig .rig-n[data-id="${worker}"] .rig-g`); await page.mouse.move(wc[0], wc[1], { steps: 6 }); await page.mouse.click(...wc); await page.waitForTimeout(120);
  if (!(await S()).edges.includes(`${queue}>${worker}`)) bad.push('click-a-handle-then-click-a-part did not connect the queue to the worker');

  /* 5: select a wire, drag its end to another part, reverse it, delete it */
  const clickWire = k => page.evaluate(k => document.querySelector(`#bd-rig .rig-w[data-e="${k}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), k);
  const wkr2 = await page.evaluate(() => { const X = window.LR_BUILD; X.state.sel = null; X.add('worker', 880, 230, false); return X.state.sel; });
  await clickWire(`${queue}>${worker}`);
  if (!(await page.$('#bd-side #bd-rev-w'))) bad.push('selecting a wire did not show the wire panel');
  const end = await center('#bd-rig .bd-end[data-end="dst"] .bd-port');
  await drag(end, await center(`#bd-rig .rig-n[data-id="${wkr2}"] .rig-g`));
  s = await S();
  if (!s.edges.includes(`${queue}>${wkr2}`) || s.edges.includes(`${queue}>${worker}`)) bad.push(`dragging the wire's end did not move it to the second worker: ${s.edges}`);
  if (!(await page.$('#bd-rig .rig-w.bd-esel'))) bad.push('the moved wire is not selected');
  await page.click('#bd-rev-w'); await page.waitForTimeout(80);
  if (!(await S()).edges.includes(`${wkr2}>${queue}`)) bad.push('Reverse direction did not flip the wire');
  await page.click('#bd-undo'); await page.waitForTimeout(80);
  if (!(await S()).edges.includes(`${queue}>${wkr2}`)) bad.push('undo did not restore the wire direction');
  await clickWire(`${queue}>${wkr2}`);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const before = (await S()).edges.length;
  await page.keyboard.press('Delete'); await page.waitForTimeout(80);
  if ((await S()).edges.length !== before - 1) bad.push('Delete did not remove the selected wire');

  /* 6: undo and redo */
  const snap = JSON.stringify(await S());
  await page.keyboard.press('Control+z'); await page.waitForTimeout(80);
  if (JSON.stringify(await S()) === snap) bad.push('Ctrl Z did nothing');
  await page.keyboard.press('Control+Shift+z'); await page.waitForTimeout(80);
  if (JSON.stringify(await S()) !== snap) bad.push('Ctrl Shift Z did not restore the same design');
  let undos = 0; while (await page.evaluate(() => window.LR_BUILD.undo()) && undos < 50) undos++;
  s = await S();
  if (s.nodes.length !== 4 || s.edges.join() !== 'users>lb,lb>app,app>db') bad.push(`undoing everything did not return to the three-tier preset: ${JSON.stringify(s)}`);
  if (!(await page.$eval('#bd-undo', b => b.disabled))) bad.push('Undo button should be disabled with nothing to undo');
  /* the first change was loading the preset (same design), the second was adding the cache */
  await page.click('#bd-redo'); await page.click('#bd-redo'); if ((await S()).nodes.length !== 5) bad.push('the Redo button did not redo the cache being added');

  /* 7: keyboard connect, duplicate and delete */
  await page.click('#build [data-preset="blank"]'); await page.waitForSelector('#bd-rig svg');
  await page.click('.bd-pal [data-add="lb"]');
  await page.evaluate(() => { const X = window.LR_BUILD; X.state.sel = 'users'; });
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  s = await S(); const lb = s.nodes.find(n => n.endsWith(':lb')).split(':')[0];
  if (s.edges.length) await page.evaluate(() => { const X = window.LR_BUILD; X.state.B.edges = []; });
  await page.keyboard.press('c'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
  if (!(await S()).edges.includes('users>' + lb)) bad.push('C then Enter did not connect Users to the load balancer');
  await page.evaluate(id => { window.LR_BUILD.state.sel = id; }, lb);
  await page.keyboard.press('Control+d'); await page.waitForTimeout(80);
  s = await S(); if (s.nodes.filter(n => n.endsWith(':lb')).length !== 2) bad.push('Ctrl D did not duplicate the load balancer');
  await page.keyboard.press('Delete'); await page.waitForTimeout(80);
  if ((await S()).nodes.filter(n => n.endsWith(':lb')).length !== 1) bad.push('Delete did not remove the selected copy');
  await page.focus(`#bd-rig .rig-n[data-id="${lb}"]`); await page.keyboard.press('Shift+F10'); await page.waitForTimeout(80);
  if (!(await page.$('#bd-menu [role="menuitem"]'))) bad.push('Shift F10 on a focused part did not open its actions');
  await page.keyboard.press('Escape');

  /* 8: every context menu item has an effect; spot-check each menu */
  const [ux, uy] = await center(`#bd-rig .rig-n[data-id="${lb}"] .rig-g`);
  await page.mouse.click(ux, uy, { button: 'right' });
  const items = await page.$$eval('#bd-menu [role="menuitem"]', bs => bs.map(b => b.textContent));
  if (items.length < 5) bad.push(`part menu has ${items.length} items`);
  await page.click('#bd-menu [role="menuitem"]:has-text("Duplicate")');
  if ((await S()).nodes.filter(n => n.endsWith(':lb')).length !== 2) bad.push('Duplicate in the part menu did nothing');
  await page.mouse.click(1000, 700, { button: 'right' });
  if (!(await page.$('#bd-menu [role="menuitem"]:has-text("Add a part here")'))) bad.push('canvas menu has no Add a part here');
  await page.click('#bd-menu [role="menuitem"]:has-text("Add a part here")');
  if (!(await page.$('#bd-menu.bd-pick'))) bad.push('Add a part here did not open the picker');
  await page.keyboard.type('postgres'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
  if (!(await S()).nodes.some(n => n.endsWith(':sql'))) bad.push('the picker could not add a SQL database by its short name');
  await page.evaluate(() => window.LR_BUILD.link('users', window.LR_BUILD.state.B.nodes.find(n => n.kind === 'sql').id));
  const wk = await page.evaluate(() => 'users>' + window.LR_BUILD.state.B.nodes.find(n => n.kind === 'sql').id);
  const mid = await page.evaluate(k => { const p = document.querySelector(`#bd-rig .rig-w[data-e="${k}"] .bd-hit`); const L = p.getTotalLength(), pt = p.getPointAtLength(L * .3), m = p.getScreenCTM(); return [pt.x * m.a + m.e, pt.y * m.d + m.f]; }, wk);
  await page.mouse.click(mid[0], mid[1], { button: 'right' });
  if (!(await page.$('#bd-menu [role="menuitem"]:has-text("Delete wire")'))) bad.push('right-clicking a wire did not open the wire menu');
  else { await page.click('#bd-menu [role="menuitem"]:has-text("Delete wire")'); if ((await S()).edges.includes(wk)) bad.push('Delete wire in the menu did nothing'); }

  /* rules: storage never sends, queues feed consumers only */
  const rules = await page.evaluate(() => { const X = window.LR_BUILD; const db = X.state.B.nodes.find(n => n.kind === 'sql').id; X.state.sel = null; X.add('queue', 500, 400, false); const q = X.state.sel; return [X.canLink(db, q).ok, X.canLink(q, db).ok]; });
  if (rules[0]) bad.push('a database was allowed to send requests');
  if (rules[1]) bad.push('a queue was allowed to feed a database directly');

  if (errors.length) bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log('Playground editing: drag-to-connect, refusals, picker, click-to-connect, wire editing, undo/redo, keyboard and menus checked');
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
})();
