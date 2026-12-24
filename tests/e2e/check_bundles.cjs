// Phase 2 B2: the split site. index.html is the shell; every track is a bundle in b/ fetched when a page needs it.
//   1. Home fetches no bundle, and every address opens its page with only the bundles that page needs, no errors
//   2. a bundle that fails to download, or whose bytes do not match its integrity value, shows "Try again", and
//      Try again opens the page once the bundle arrives
//   3. a slow bundle that arrives after the learner moved on does not pull them back
//   4. search finds lessons of tracks not loaded yet
//   5. a returning learner's last track is fetched while Home is idle (owner's choice: "Prefetch the last track")
//   6. LR_META (what the shell shows before a bundle arrives) agrees with the tracks' own data (single-file build)
//   8. B12, the first screen before the code arrives: Home's words and action are painted from the page itself, the
//      old lesson view stays hidden, a deep link shows "Opening the page…" and never draws Home on its way to its
//      page; the typefaces come from our own site (no request leaves it)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const site = require('./lib/site.cjs');

const ROUTES = [
  ['#/', 'home'], ['#/learn/py', 'lesson'], ['#/learn/py/py-alias', 'lesson'], ['#/learn/java', 'lesson'],
  ['#/practice', 'practice'], ['#/practice/py', 'practice'], ['#/practice/py/editor', 'practice'],
  ['#/system-design/concepts', 'design'], ['#/system-design/problems', 'design'], ['#/system-design/url-shortener', 'design'],
  ['#/system-design/evolution', 'design'], ['#/ai-system-design', 'design'],
  ['#/dsa', 'dsa'], ['#/dsa/150', 'dsa'], ['#/dsa/150/pair-for-target/solve', 'dsa'], ['#/dsa/play', 'dsa'],
  ['#/interview', 'interview'], ['#/interview/py/mock', 'interview'], ['#/drills', 'drills'], ['#/plan', 'plan'],
  ['#/tony', 'tony'], ['#/build', 'build'], ['#/sql', 'sql'], ['#/sql/practice', 'sql'], ['#/nosql', 'nosql'],
  ['#/learnml', 'learnml'], ['#/llms', 'llms'], ['#/credits', 'credits'], ['#/databases', 'databases'], ['#/coach', 'tony'],
];
// bundles a route may fetch besides its page's bundle and that bundle's dependencies
const EXTRA = { '#/dsa/150': ['i150'], '#/dsa/150/pair-for-target/solve': ['i150', '@i150:pair-for-target'], '#/system-design/url-shortener': ['@url-shortener'], '#/interview/py/mock': ['mock'], '#/databases': ['sql', 'nosql'], '#/coach': ['mock'] };

const lrData = JSON.parse(fs.readFileSync(path.join(site.ROOT, 'index.html'), 'utf8').match(/<script type="application\/json" id="lr-data">(.*?)<\/script>/s)[1]);
// Phase 2B: the one bundle per lesson (System Design, DSA, Important 150) and the deck umbrellas are in second manifests (b/more-<family>.<hash>.js)
const more = { bundles: {} };
Object.values(lrData.more.files).forEach(f => Object.assign(more.bundles, JSON.parse(fs.readFileSync(path.join(site.ROOT, f), 'utf8').replace(/^export default /, '').replace(/;\n$/, '')).bundles));
const manifest = { ...lrData.bundles, ...more.bundles };
const slotOf = id => Object.keys(more.bundles).find(b => more.bundles[b].item === (id.includes(':') ? id : 'sd:' + id));
Object.values(EXTRA).forEach(l => l.forEach((b, i) => { if (b[0] === '@') l[i] = slotOf(b.slice(1)); }));
const closure = (b, out = new Set()) => { if (!b || out.has(b)) return out; out.add(b); manifest[b].deps.forEach(d => closure(d, out)); return out; };
const pageBundle = p => Object.keys(manifest).find(b => manifest[b].pages.includes(p));
// Phase 2B: a bundle is an entry file plus the chunks it imports (shared with other bundles). Requests are file names;
// a bundle counts as fetched when its entry file is, and a route may fetch only the files of the bundles it needs.
const entryOf = Object.fromEntries(Object.entries(manifest).filter(([, M]) => M.src).map(([b, M]) => [M.src.replace(/^b\//, ''), b]));
const bundlesIn = files => files.map(f => f.startsWith('shell.') ? 'shell' : entryOf[f]).filter(Boolean);
const filesOf = bs => new Set([...bs].flatMap(b => b === 'shell' ? [] : manifest[b].files.map(f => f.replace(/^b\//, ''))));
const notShell = files => files.filter(f => !f.startsWith('shell.') && !f.startsWith('more-'));   // more-<family>.<hash>.js: the second manifests

const bad = [];
let checked = 0;

async function open(browser, s, hash, setup, waitUntil = 'load') {
  const ctx = await site.context(browser, { viewport: { width: 1280, height: 800 } });
  if (setup) await setup(ctx);
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.__sawHome = false;
    const watch = () => new MutationObserver(() => { if (document.body && document.body.dataset.mode === 'home') window.__sawHome = true; })
      .observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-mode'] });
    if (document.documentElement) watch(); else new MutationObserver((_, o) => { if (document.documentElement) { o.disconnect(); watch(); } }).observe(document, { childList: true }); });
  const errs = [], fetched = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  page.on('request', q => { const u = new URL(q.url()); if (u.pathname.startsWith('/b/')) fetched.push(u.pathname.split('/')[2]); });
  await page.goto(s.base + '/' + hash, { waitUntil });
  return { ctx, page, errs, fetched };
}
const settled = page => page.waitForFunction(() => !document.body.classList.contains('lr-fetching'), null, { timeout: 20000 });

(async () => {
  const s = await site.serve();
  const browser = await chromium.launch();

  // 1. every address, each in a fresh browser (no last track to prefetch)
  for (const [hash, want] of ROUTES) {
    const { ctx, page, errs, fetched } = await open(browser, s, hash);
    await page.waitForTimeout(300);
    await settled(page).catch(() => errs.push('still fetching after 20 s'));
    await page.waitForTimeout(300);
    const st = await page.evaluate(() => ({ mode, retry: !!document.getElementById('lr-retry'), shown: (() => { const P = PAGES[mode]; const el = P && P.el ? document.querySelector(P.el) : document.querySelector('#home'); return !!(el && el.offsetParent && el.innerText.trim().length > 20); })() }));
    const allowed = new Set(['shell', ...closure(pageBundle(want))].concat((EXTRA[hash] || []).flatMap(b => [...closure(b)])));
    // a course lesson brings its own chapter's recorded runs, and may fetch the next chapter ahead (build.py course_split)
    const lesson = hash.match(/^#\/learn\/(?:py|java)\/([\w-]+)$/), co = bundlesIn(fetched).filter(b => /^co-/.test(b));
    if (lesson) {
      const own = await page.evaluate(id => lrLessonBundle(id), lesson[1]);
      if (!co.includes(own)) bad.push(`${hash}: did not fetch its chapter's bundle ${own} (${co.join(' ')})`);
      if (co.length > 2) bad.push(`${hash}: fetched ${co.length} chapter bundles (its own and the next at most): ${co.join(' ')}`);
      co.forEach(b => allowed.add(b));
    }
    const ok = filesOf(allowed), extra = notShell(fetched).filter(f => !ok.has(f));
    if (await page.evaluate(() => startDeep && window.__sawHome)) bad.push(`${hash}: drew Home before its page (a deep link must not flash Home)`);
    if (hash === '#/' && notShell(fetched).length) bad.push(`Home fetched bundles: ${fetched.join(' ')}`);
    if (st.mode !== want) bad.push(`${hash}: page ${st.mode}, expected ${want}`);
    if (!st.shown && want !== 'home') bad.push(`${hash}: the ${want} page is empty`);
    if (st.retry) bad.push(`${hash}: shows "Try again"`);
    if (extra.length) bad.push(`${hash}: fetched files of bundles it does not need: ${extra.join(' ')}`);
    if (new Set(fetched).size !== fetched.length) bad.push(`${hash}: fetched a file twice: ${fetched.join(' ')}`);
    errs.forEach(e => bad.push(`${hash}: ${e}`));
    checked++;
    await ctx.close();
  }

  // 1b. a deep link asks for its track and everything that track needs at once, not one after another
  {
    const seen = [];
    // Every bundle answers 400 ms late, so "one after another" (each asked for when the one before arrived) shows as
    // 400 ms gaps between the requests, however busy the machine is. Against a local server that answers at once, a
    // few ms of browser scheduling on a loaded CPU could look the same as fetching in sequence.
    const HOLD = 400;
    const { ctx, page, errs } = await open(browser, s, '#/dsa/150/pair-for-target', async c => {
      c.on('request', q => { const u = new URL(q.url()); if (u.pathname.startsWith('/b/')) { const b = bundlesIn([u.pathname.split('/')[2]])[0]; if (b) seen.push({ b, t: Date.now() }); } });
      await c.route(/\/b\/(?!shell\.)/, async r => { await new Promise(ok => setTimeout(ok, HOLD)); await r.fallback(); });
    });
    await settled(page);
    const need = await page.evaluate(() => { const out = [], add = b => { if (b === 'shell' || out.includes(b)) return; LR_BUNDLES[b].deps.forEach(add); out.push(b); }; add('i150'); return out; });
    const first = new Map(); seen.forEach(x => { if (need.includes(x.b) && !first.has(x.b)) first.set(x.b, x.t); });
    const starts = [...first.values()], spread = Math.max(...starts) - Math.min(...starts);
    if (first.size !== need.length) bad.push(`deep link: asked for ${[...first.keys()].join(' ')}, needs ${need.join(' ')}`);
    else if (spread >= HOLD * 0.75) bad.push(`deep link: ${need.join(' ')} were fetched one after another, not together (first to last request ${spread} ms, each answer held ${HOLD} ms)`);
    errs.forEach(e => bad.push('deep link: ' + e));
    checked++;
    await ctx.close();
  }

  // 1c. a System Design lesson's deep link fetches the lesson's own bundle while the track is still downloading, not
  // after it runs (Phase 2B). The lesson's bundle is named in the second manifest (more.<hash>.js), which the shell asks
  // for with the track: the track's files are held three times as long as the rest, so a lesson bundle asked for only
  // once the track has arrived shows up late.
  {
    const HOLD = 400, slot = slotOf('url-shortener'), times = {};
    const { ctx, page, errs, fetched } = await open(browser, s, '#/system-design/url-shortener', async c => {
      c.on('request', q => { const f = new URL(q.url()).pathname.split('/')[2] || ''; if (!(f in times)) times[f] = { ask: Date.now() }; });
      c.on('requestfinished', q => { const f = new URL(q.url()).pathname.split('/')[2] || ''; if (times[f]) times[f].done = Date.now(); });
      await c.route(/\/b\/(?!shell\.)/, async r => {
        const f = new URL(r.request().url()).pathname.split('/')[2], b = entryOf[f];
        await new Promise(ok => setTimeout(ok, b && closure('sd').has(b) && b !== slot ? 3 * HOLD : HOLD)); await r.fallback(); });
    });
    await settled(page);
    await page.waitForSelector('#sd-back', { timeout: 20000 }).catch(() => bad.push('SD deep link: the lesson never opened'));
    const sdf = manifest.sd.src.replace(/^b\//, ''), slf = manifest[slot].src.replace(/^b\//, '');
    if (!times[slf] || !times[sdf]) bad.push(`SD deep link: did not fetch ${slot} and sd (fetched ${fetched.join(' ')})`);
    else if (!(times[slf].ask < times[sdf].done)) bad.push(`SD deep link: ${slot} was asked for ${times[slf].ask - times[sdf].done} ms after the sd track arrived, not while it downloaded`);
    const other = bundlesIn(fetched).filter(b => /^(sd|ai)-[pc]-\d+$/.test(b) && b !== slot);
    if (other.length) bad.push(`SD deep link: fetched other lessons' bundles: ${other.join(' ')}`);
    errs.forEach(e => bad.push('SD deep link: ' + e));
    checked++;
    await ctx.close();
  }

  // 2a. a bundle that does not download: Try again, then the page
  {
    let block = true;
    const { ctx, page } = await open(browser, s, '#/', async c => c.route(/\/b\/sql\./, r => block ? r.abort() : r.continue()));
    await page.waitForTimeout(300);
    await page.evaluate(() => { location.hash = '#/sql'; });
    const retry = await page.waitForSelector('#lr-retry', { timeout: 10000 }).catch(() => null);
    if (!retry) bad.push('blocked bundle: no "Try again" panel');
    else {
      const txt = await retry.innerText();
      if (!/did not load/.test(txt) || !/progress is safe/i.test(txt)) bad.push(`blocked bundle: panel says "${txt}"`);
      if (!await page.evaluate(() => document.activeElement && document.activeElement.closest('#lr-retry') !== null)) bad.push('blocked bundle: Try again does not have focus');
      block = false;
      await page.click('#lr-retry button');
      await settled(page).catch(() => {});
      await page.waitForTimeout(300);
      const st = await page.evaluate(() => ({ mode, retry: !!document.getElementById('lr-retry') }));
      if (st.mode !== 'sql' || st.retry) bad.push(`blocked bundle: after Try again page ${st.mode}, panel ${st.retry ? 'still there' : 'gone'}`);
    }
    checked++;
    await ctx.close();
  }
  // 2b. a bundle whose bytes changed (a tampered copy or a half-deployed file): the integrity check refuses it
  {
    const { ctx, page, errs } = await open(browser, s, '#/', async c => c.route(/\/b\/nosql\./, async r => {
      const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()) + '\n/* changed */' });
    }));
    await page.waitForTimeout(300);
    await page.evaluate(() => { location.hash = '#/nosql'; });
    if (!await page.waitForSelector('#lr-retry', { timeout: 10000 }).catch(() => null)) bad.push('tampered bundle: no "Try again" panel');
    if (await page.evaluate(() => lrLoaded.has('nosql'))) bad.push('tampered bundle: it ran');
    errs.filter(e => !/integrity|Could not load/i.test(e)).forEach(e => bad.push('tampered bundle: ' + e));
    checked++;
    await ctx.close();
  }

  // 3. the learner moves on while a slow bundle downloads
  {
    let release;
    const gate = new Promise(r => { release = r; });
    const { ctx, page, errs } = await open(browser, s, '#/', async c => c.route(/\/b\/ml\./, async r => { await gate; r.continue(); }));
    await page.waitForTimeout(300);
    await page.evaluate(() => { location.hash = '#/learnml'; });
    await page.waitForTimeout(300);
    await page.evaluate(() => { location.hash = '#/credits'; });
    await page.waitForTimeout(300);
    release();
    await page.waitForFunction(() => lrLoaded.has('ml'), null, { timeout: 15000 }).catch(() => bad.push('slow bundle never arrived'));
    await page.waitForTimeout(500);
    const st = await page.evaluate(() => ({ mode, hash: location.hash, fetching: document.body.classList.contains('lr-fetching') }));
    if (st.mode !== 'credits' || st.hash !== '#/credits') bad.push(`slow bundle pulled the learner back: page ${st.mode}, address ${st.hash}`);
    if (st.fetching) bad.push('slow bundle: page still dimmed');
    errs.forEach(e => bad.push('slow bundle: ' + e));
    checked++;
    await ctx.close();
  }

  // 3b. inside System Design: the learner opens a lesson, then picks the other list before its lesson bundle arrives
  {
    let release;
    const gate = new Promise(r => { release = r; });
    const { ctx, page, errs } = await open(browser, s, '#/system-design/concepts', async c => c.route(new RegExp('/b/' + slotOf('request-lifecycle') + '\\.'), async r => { await gate; r.continue(); }));
    await page.waitForSelector('.pset-row[data-sd]');
    await page.click('.pset-row[data-sd="request-lifecycle"]');
    await page.waitForTimeout(300);
    await page.click('[data-cat="problems"]');
    await page.waitForTimeout(300);
    release();
    await page.waitForFunction(b => lrLoaded.has(b), slotOf('request-lifecycle'), { timeout: 15000 }).catch(() => bad.push('slow lesson bundle never arrived'));
    await page.waitForTimeout(500);
    const st = await page.evaluate(() => ({ board: !!document.querySelector('#sd-back'), cat: (document.querySelector('[data-cat][aria-selected="true"]') || {}).dataset?.cat, hash: location.hash }));
    if (st.board || st.cat !== 'problems' || st.hash !== '#/system-design/problems') bad.push(`slow lesson bundle pulled the learner back into the lesson: board ${st.board}, list ${st.cat}, address ${st.hash}`);
    errs.forEach(e => bad.push('slow lesson bundle: ' + e));
    checked++;
    await ctx.close();
  }

  // 4. search: titles of tracks that are not loaded yet
  {
    const { ctx, page, errs } = await open(browser, s, '#/');
    await page.waitForTimeout(300);
    const want = await page.evaluate(() => Object.values(LR_META.titles.nosql)[3]);
    await page.keyboard.press('/');
    await page.waitForTimeout(300);
    const box = await page.$('#sx-q, #search input, [role="search"] input, input[type="search"]');
    if (!box) bad.push('search: no search box after pressing /');
    else {
      await box.fill(want);
      await settled(page).catch(() => {});
      await page.waitForTimeout(500);
      const found = await page.evaluate(w => document.body.innerText.includes(w), want);
      if (!found) bad.push(`search: "${want}" (NoSQL, not loaded) not found`);
    }
    errs.forEach(e => bad.push('search: ' + e));
    checked++;
    await ctx.close();
  }

  // 5. prefetch the last track while Home is idle; not on Save-Data
  for (const saveData of [false, true]) {
    const ctx = await site.context(browser, { viewport: { width: 1280, height: 800 } });
    if (saveData) await ctx.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' } }));
    const first = await ctx.newPage();
    await first.goto(s.base + '/#/');
    await first.waitForTimeout(300);
    await first.evaluate(() => lrMark('sql', 'select-basics'));   // what opening an SQL lesson records
    await first.close();
    const page = await ctx.newPage();
    const fetched = [];
    page.on('request', q => { const u = new URL(q.url()); if (u.pathname.startsWith('/b/')) fetched.push(u.pathname.split('/')[2]); });
    await page.goto(s.base + '/#/');
    await page.waitForTimeout(6000);
    if (!saveData && !bundlesIn(fetched).includes('sql')) bad.push(`prefetch: the last track (sql) was not fetched while Home was idle (fetched: ${fetched.join(' ') || 'nothing'})`);
    if (saveData && notShell(fetched).length) bad.push(`prefetch: fetched ${fetched.join(' ')} although the browser asked to save data`);
    if (await page.evaluate(() => mode) !== 'home') bad.push('prefetch: left Home');
    checked++;
    await ctx.close();
  }

  // 7. My Plan opens without the tracks it schedules: a Python-only plan fetches only the plan; a plan with system
  //    design also fetches the Playground (its daily fix). Tasks finished in a track count without that track's code.
  for (const [topics, want] of [[['py'], ['shell', 'plan']], [['py', 'dsa', 'sd'], ['shell', 'plan', 'build', 'sd', 'kit']]]) {
    const ctx = await site.context(browser, { viewport: { width: 1280, height: 800 } });
    const first = await ctx.newPage();
    await first.goto(s.base + '/#/');
    await first.waitForTimeout(300);
    await first.evaluate(t => {
      const T = pd.today();
      const tasks = [{ kind: 'lesson', ref: 'py-alias', title: 'Lists', sub: 'Python', mins: 15 }, { kind: 'dsa', ref: 'binary-search', title: 'Binary search', sub: 'DSA lesson', mins: 20 }, { kind: 'i150', ref: Object.keys(LR_META.i150)[0], title: 'x', sub: 'Important 150', mins: 20 }]
        .map((x, i) => Object.assign(x, { id: 'k' + i, ord: i, date: T, done: 0 }));
      store.set('lr.plan', JSON.stringify({ v: 1, start: T, role: 'job', topics: t, level: 'some', target: pd.add(T, 60), mins: 60, days: [0, 1, 2, 3, 4, 5, 6], rest: [], goals: ['interview'], tasks }));
      store.set('lr.dsa.binary-search', JSON.stringify({ watched: 1 }));   // finished in the DSA track
    }, topics);
    await first.close();
    const page = await ctx.newPage(), fetched = [], errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    page.on('request', q => { const u = new URL(q.url()); if (u.pathname.startsWith('/b/')) fetched.push(u.pathname.split('/')[2]); });
    await page.goto(s.base + '/#/plan');
    await page.waitForSelector('.pl-head', { timeout: 15000 }).catch(() => errs.push('My Plan did not open'));
    await settled(page).catch(() => {});
    const done = await page.evaluate(() => JSON.parse(store.get('lr.plan')).tasks.filter(t => t.done).map(t => t.ref));
    const okf = filesOf(want), got = bundlesIn(fetched);
    const extra = notShell(fetched).filter(f => !okf.has(f)), missing = want.filter(b => !got.includes(b));
    if (extra.length || missing.length) bad.push(`My Plan (${topics.join('+')}): fetched ${got.join(' ')} (+ ${extra.length} files of other bundles), expected ${want.join(' ')}`);
    if (!done.includes('binary-search')) bad.push(`My Plan (${topics.join('+')}): the DSA lesson finished in its track is not marked done`);
    if (topics.includes('sd') && !await page.evaluate(() => JSON.parse(store.get('lr.plan')).tasks.some(t => t.kind === 'daily'))) bad.push('My Plan with system design: no daily fix task today');
    errs.forEach(e => bad.push(`My Plan (${topics.join('+')}): ${e}`));
    checked++;
    await ctx.close();
  }

  // 8. the first screen before the shell's code runs (its download held back), and where the typefaces come from
  for (const [hash, w] of [['#/', 390], ['#/', 1280], ['#/learn/py/py-print', 390]]) {
    let release; const held = new Promise(r => { release = r; }), urls = [];
    const { ctx, page } = await open(browser, s, hash, async c => { c.on('request', q => urls.push(q.url())); await c.route(/\/b\/shell\./, async r => { await held; r.continue(); }); }, 'commit');
    await page.setViewportSize({ width: w, height: 844 });
    await page.waitForTimeout(400);
    const pre = await page.evaluate(() => { const vis = q => { const e = document.querySelector(q); return !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); };
      return { lede: vis('#h-hero .h-lede'), cta: vis('#home-start'), where: (document.getElementById('home-start-where') || {}).textContent || '', oldLesson: vis('#main'), boot: vis('#lr-boot'), langTabs: vis('.top .tabs') }; });
    if (hash === '#/') {
      if (!pre.lede || !pre.cta || !pre.where.trim()) bad.push(`before the code (${w} px): Home's words or action are not painted (${JSON.stringify(pre)})`);
      if (pre.boot || pre.langTabs) bad.push(`before the code (${w} px): Home shows "Opening the page…" or the language switch (${JSON.stringify(pre)})`);
    } else if (pre.lede || !pre.boot) bad.push(`before the code, ${hash} should show "Opening the page…" and not Home (${JSON.stringify(pre)})`);
    if (pre.oldLesson) bad.push(`before the code (${hash}, ${w} px): the old lesson view is on screen`);
    release(); await page.waitForTimeout(1500); await settled(page).catch(() => {});
    const fonts = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family); });
    if (!fonts.some(f => /^"?Geist"?$/.test(f))) bad.push(`${hash}: the Geist typeface did not load (${fonts.join(', ')})`);
    const away = urls.filter(u => !u.startsWith(s.base) && !/^(data|blob):/.test(u));
    if (away.length) bad.push(`${hash}: requests left the site: ${away.slice(0, 3).join(' ')}`);
    checked++;
    await ctx.close();
  }

  // 6. LR_META against the tracks' own data, in the single-file page where both are present
  {
    const ctx = await site.context(browser);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.route('https://lr.test/**', r => r.fulfill({ body: site.singleHtml(), contentType: 'text/html' }));
    await page.goto('https://lr.test/');
    await page.waitForTimeout(800);
    const diffs = await page.evaluate(() => {
      const out = [], M = LR_META;
      const same = (what, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) out.push(`${what}: META ${x.slice(0, 160)} vs data ${y.slice(0, 160)}`); };
      same('DSA titles', M.dsa, Object.fromEntries(DSA_LESSONS.map(L => [L.id, L.title])));
      same('Important 150 titles', M.i150, Object.fromEntries(I150.map(p => [p.id, p.title])));
      same('System Design concepts', Object.keys(M.sd.concepts).sort(), Object.keys(SD_CONCEPTS).sort());
      same('System Design problems', Object.keys(M.sd.problems).sort(), Object.keys(SD_PROBLEMS).sort());
      same('Python practice ids', M.practice.py, Object.keys(PROBLEMS).sort().flatMap(t => PROBLEMS[t].map(p => p.id)));
      same('challenge ids', M.practice.sd, CH_DATA.map(c => c.id));
      for (const [key, [id]] of Object.entries(M.chl)) { const [k, ...rest] = key.split(':'); const c = chForLesson(k, rest.join(':')); if (!c || c.id !== id) out.push(`chl ${key}: META ${id} vs chForLesson ${c && c.id}`); }
      same('Important 150 topics', M.i150topics, I150_TOPICS.map(t => [t.id, t.title]));
      same('System Design levels', M.sdlevel, Object.fromEntries(Object.entries(SD_PROBLEMS).map(([k, p]) => [k, p.level || ''])));
      const rel = {}; Object.values(SD_CONCEPTS).forEach(c => ((c.learn || {}).related || []).forEach(pid => (rel[pid] = rel[pid] || []).push(c.id)));
      same('concepts related to each System Design problem', M.sdrel, rel);
      same('the DSA lesson of each simulation', M.dssim, DS_SIM_LESSON);
      same('System Design labs', M.ops, Object.keys(OPS).sort());
      same('Important 150 levels', M.i150lv, Object.fromEntries(I150.map(p => [p.id, p.level])));
      same('Playground challenge level and minutes', M.ch, Object.fromEntries(CH_DATA.map(c => [c.id, [c.level, c.minutes]])));
      // the free previews: the first ones of each list, in the order the page shows them
      const N = M.plan.preview, first = xs => xs.slice(0, N).map(x => x.id);
      same('free DSA lessons', M.free.dsa, first(DSA_LESSONS));
      same('free Important 150', M.free.i150, first(I150.filter(p => p.level === 'Easy')));
      same('free SQL lessons', M.free.sql, SQL_ORDER.slice(0, N));
      same('free NoSQL lessons', M.free.nosql, first(NOSQL_DATA.lessons));
      same('free ML lessons', M.free.ml, first(ML_DATA.lessons));
      same('free LLM lessons', M.free.llm, first(LLM_DATA.lessons));
      // each catalog track's counts: META (shown before the track loads) vs the track's own stats()
      for (const t of CATALOG) if (t.bundle) { if (!t.live) out.push(`${t.id}: its bundle did not register it`); else same(`${t.id} counts`, M.tracks[t.id], t.stats()); }
      return out;
    });
    diffs.forEach(d => bad.push('LR_META ' + d));
    errs.forEach(e => bad.push('single page: ' + e));
    checked++;
    await ctx.close();
  }

  await browser.close();
  s.close();
  if (bad.length) { console.log(`check_bundles: ${bad.length} problem(s)\n  ` + bad.join('\n  ')); process.exit(1); }
  console.log(`ok check_bundles: ${ROUTES.length} addresses (Home fetches nothing, each page only its own bundles), Try again on a blocked and a tampered bundle, slow bundle after moving on, search before tracks load, last-track prefetch (and not on Save-Data), My Plan without the tracks it schedules, LR_META agrees with the data, the first screen before the code arrives and our own typefaces (${checked} checks)`);
})().catch(e => { console.error(e); process.exit(1); });
