// Production readiness, LR-SEC-004: premium lessons are locked on the server, and the page says so honestly.
// The stand-in CDN answers p/ (the premium bundles) only with the CloudFront signed-cookie set, as the hosting stack's
// /p/* behaviour does (TrustedKeyGroups). The page's own locks are switched on with LR_ACCESS.previewLocks (what
// "premium": "on" in /config/accounts.json does), for a learner without Full Access.
//   1. lists keep every item; premium ones carry a lock, free ones do not (Important 150, DSA lessons, SD concepts,
//      playground challenges, interview questions, and the lessons, problems and questions of SQL, NoSQL, ML and LLMs)
//   2. opening a premium item shows the Full Access note, never "check your connection", and fetches nothing from p/
//   3. free items open as before, with no request to p/
//   4. tampering in the page (turning the locks off) still gets nothing: the CDN refuses p/ without the cookie, and the
//      page shows the Full Access note
//   5. with the signed cookies the same premium item opens (the server decides, not the page)
//   6. a learner who buys in another tab: locks off again remove every lock mark
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');

const bad = [], ok = m => console.log('ok   ' + m), fail = m => { bad.push(m); console.log('FAIL ' + m); };
const COOKIES = ['CloudFront-Policy', 'CloudFront-Signature', 'CloudFront-Key-Pair-Id'];

async function openPage(browser) {
  const ctx = await site.context(browser, { viewport: { width: 1440, height: 900 } });
  await site.routeSite(ctx, 'https://lr.test');
  const p = { ctx, served: [], refused: [], errs: [] };
  /* the CDN's /p/* behaviour: the file with all three signed cookies, else 403 (CloudFront answers MissingKey) */
  await ctx.route('https://lr.test/p/**', r => {
    const cookie = r.request().headers().cookie || '';
    const has = COOKIES.every(c => cookie.includes(c + '='));
    const f = new URL(r.request().url()).pathname;
    if (!has) { p.refused.push(f); return r.fulfill({ status: 403, contentType: 'text/xml', body: '<Error><Code>MissingKey</Code></Error>' }); }
    p.served.push(f);
    return site.fulfillSite(r);
  });
  const page = p.page = await ctx.newPage();
  page.on('pageerror', e => p.errs.push(String(e).slice(0, 200)));
  await page.goto('https://lr.test/');
  await page.waitForFunction(() => window.LR_ACCESS && document.querySelector('.modes'));
  return p;
}
/* [list address, its items, one item's address] */
const MODULES = [
  ['#/sql', '#sql [data-sqles]', id => '#/sql/learn/' + id], ['#/sql/practice', '#sql [data-sqp]', id => '#/sql/practice/' + id], ['#/sql/interview', '#sql [data-sqiopen]'],
  ['#/nosql', '#nosql [data-les]', id => '#/nosql/' + id], ['#/nosql/practice', '#nosql [data-nqp]', id => '#/nosql/practice/' + id], ['#/nosql/interview', '#nosql [data-nqiopen]', id => '#/nosql/interview/' + id],
  ['#/learnml', '#learnml [data-les]', id => '#/learnml/' + id], ['#/learnml/practice', '#learnml [data-ch]', id => '#/learnml/practice/' + id], ['#/learnml/practice', '#learnml [data-cx]', id => '#/learnml/practice/' + id], ['#/learnml/interview', '#learnml [data-mliopen]'],
  ['#/llms', '#llms [data-lmles]', id => '#/llms/' + id], ['#/llms/practice', '#llms [data-lmp]', id => '#/llms/practice/' + id], ['#/llms/interview', '#llms [data-lmiopen]'],
];
const go = (page, hash) => page.evaluate(h => { location.hash = h; }, hash);
const locked = page => page.locator('#lr-retry.lr-locked');

(async () => {
  const browser = await chromium.launch();
  try {
    /* ---------- 1-3: locks on, no Full Access ---------- */
    let P = await openPage(browser), { page } = P;
    await page.evaluate(() => LR_ACCESS.previewLocks(true));
    const META = await page.evaluate(() => ({ free: LR_ACCESS && JSON.parse(document.getElementById('lr-data').textContent).meta.free }));
    const free150 = META.free.i150;
    await go(page, '#/dsa/150');
    await page.locator('[data-iv]').first().waitFor();
    await page.waitForTimeout(100);
    const rows = await page.$$eval('[data-iv]', els => els.map(e => [e.dataset.iv, !!e.querySelector('.lr-lock')]));
    const wrong = rows.filter(([id, l]) => l === free150.includes(id)), open = new Set(rows.filter(r => !r[1]).map(r => r[0]));
    if (rows.length >= 150 && !wrong.length && open.size === free150.length) ok(`Important 150 list: ${rows.length} problems, ${rows.filter(r => r[1]).length} with a lock, the ${free150.length} free ones without`);
    else fail(`Important 150 locks wrong: ${rows.length} rows, wrong ${JSON.stringify(wrong.slice(0, 5))}`);

    const prem = rows.find(r => r[1])[0];
    await page.locator(`[data-iv="${prem}"]`).click();
    await locked(page).waitFor({ timeout: 10000 }).catch(() => {});
    const note = await locked(page).count() ? await locked(page).innerText() : '';
    if (/Full Access/.test(note) && !/connection/i.test(note) && !P.served.length && !P.refused.length) ok(`premium problem ${prem}: Full Access note, nothing asked of p/`);
    else fail(`premium problem ${prem}: note "${note.slice(0, 80)}", p/ served ${P.served.length} refused ${P.refused.length}`);
    if (await page.locator('#lr-retry.lr-locked a[href="#/login"]').count()) ok('signed out: the note offers Google sign-in (no checkout button while there is none)');
    else fail('signed-out note has no sign-in link');
    if (!await page.locator('#lr-retry [data-a="buy"]').count()) ok('no "Get Full Access" button without a checkout (no dead buttons)');
    else fail('a buy button is shown with no checkout');
    await page.locator('#lr-retry [data-a="close"]').click();

    await go(page, '#/dsa/150/' + free150[0]);
    await page.waitForTimeout(1500);
    const title = await page.locator('h1:visible').first().innerText().catch(() => '');
    if (!(await locked(page).count()) && title && !P.served.length && !P.refused.length) ok(`free problem ${free150[0]} opens ("${title.slice(0, 40)}"), no request to p/`);
    else fail(`free problem ${free150[0]}: locked ${await locked(page).count()}, title "${title}", p/ ${P.served.length}/${P.refused.length}`);

    for (const [hash, sel, kind] of [['#/dsa', '[data-les]', 'dsa'], ['#/system-design/concepts', '[data-sd]', 'sd'], ['#/build/challenges', '[data-ch]', 'build'], ['#/interview/dsa', '[data-iqq]', 'iq']]) {
      await go(page, hash);
      await page.locator(sel).first().waitFor({ timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(150);
      const r = await page.$$eval(sel, (els, k) => els.map(e => { const a = { dsa: 'les', sd: 'sd', build: 'ch', iq: 'iqq' }[k]; const id = e.dataset[a];
        return [id, !!e.querySelector('.lr-lock'), LR_ACCESS.tierOf(k, id)]; }), kind);
      const off = r.filter(([, l, t]) => l !== (t === 'premium'));
      if (r.length && !off.length) ok(`${hash}: ${r.length} items, ${r.filter(x => x[1]).length} locked, each by its tier`);
      else fail(`${hash}: ${r.length} items, ${off.length} marked against their tier ${JSON.stringify(off.slice(0, 3))}`);
    }

    /* the other modules: the first 3 of each list free, the rest locked; a premium one gives the note over its list (by a
       click and by its own address, which must not leave an empty page), a free one opens */
    for (const [hash, sel, item] of MODULES) {
      await go(page, hash);
      await page.locator(sel).first().waitFor({ timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(200);
      const attr = sel.match(/\[([\w-]+)\]/)[1];
      const r = await page.$$eval(sel, (els, a) => [...new Map(els.map(e => [e.getAttribute(a), !!e.querySelector('.lr-lock')]))], attr);
      const shut = r.filter(x => x[1]).map(x => x[0]), free = r.filter(x => !x[1]).map(x => x[0]);
      if (free.length === 3 && shut.length > 10) ok(`${hash}: ${r.length} items, the first ${free.length} free, ${shut.length} locked`);
      else { fail(`${hash}: free ${JSON.stringify(free.slice(0, 8))}, ${shut.length} locked`); continue; }
      const root = sel.split(' ')[0];
      await page.locator(`${root} [${attr}="${shut[0]}"]`).first().click();
      await locked(page).waitFor({ timeout: 5000 }).catch(() => {});
      const a = await locked(page).count(), list = await page.locator(sel).count();
      if (a && list) await page.locator('#lr-retry [data-a="close"]').click();
      let b = 1, body = 99;
      if (item) {
        await go(page, '#/'); await page.waitForTimeout(150);
        await go(page, item(shut[1]));
        await locked(page).waitFor({ timeout: 5000 }).catch(() => {});
        b = await locked(page).count(); body = (await page.locator(root).innerText()).trim().length;
        if (b) await page.locator('#lr-retry [data-a="close"]').click();
        await go(page, item(free[0])); await page.waitForTimeout(700);
      }
      const freeOpen = !item || (!await locked(page).count() && (await page.locator(root).innerText()).length > 200);
      if (a && list && b && body > 90 && freeOpen) ok(`${hash}: ${shut[0]} gives the Full Access note over its list, a link to ${shut[1]} too, and ${free[0]} opens`);
      else fail(`${hash}: click note ${a} list ${list}, link note ${b} page text ${body}, free opens ${freeOpen}`);
    }
    if (!P.served.length && !P.refused.length) ok('no premium file was asked for in all of that');
    else fail(`p/ was asked for: ${P.refused.slice(0, 5)} ${P.served.slice(0, 5)}`);

    await go(page, '#/interview/dsa');
    await page.locator('[data-iqq] .lr-lock').first().waitFor({ timeout: 15000 });
    const iqId = await page.$eval('[data-iqq]:has(.lr-lock)', e => e.dataset.iqq);
    await page.locator(`[data-iqq="${iqId}"]`).click();
    await locked(page).waitFor({ timeout: 5000 }).catch(() => {});
    if (await locked(page).count() && !await page.locator('.iq-ask').count() && !P.served.length) ok(`premium interview question ${iqId}: Full Access note, no answer page`);
    else fail(`premium interview question ${iqId}: locked ${await locked(page).count()}, question page ${await page.locator('.iq-ask').count()}`);
    await page.locator('#lr-retry [data-a="close"]').click();

    /* ---------- 4: the page's locks turned off by hand: the CDN still refuses ---------- */
    await page.evaluate(() => LR_ACCESS.previewLocks(false));
    if (!await page.locator('.lr-lock').count()) ok('locks off: every lock mark is gone');
    else fail('lock marks stayed after the locks went off');
    await go(page, '#/dsa/150');
    await page.locator(`[data-iv="${prem}"]`).click();
    await locked(page).waitFor({ timeout: 10000 }).catch(() => {});
    if (await locked(page).count() && P.refused.length && !P.served.length) ok(`tampered page (locks off) on ${prem}: CDN refused ${P.refused.length} p/ request(s), the page shows the Full Access note`);
    else fail(`tampered page: locked ${await locked(page).count()}, refused ${P.refused.length}, served ${P.served.length}`);
    if (P.errs.length) fail('page errors: ' + P.errs.join(' | '));
    await P.ctx.close();

    /* ---------- 5: with the signed cookies (what POST /api/v1/premium/pass sets for a paying account) ---------- */
    P = await openPage(browser); page = P.page;
    await P.ctx.addCookies(COOKIES.map(name => ({ name, value: 'x', domain: 'lr.test', path: '/p/', secure: true, httpOnly: true, sameSite: 'Strict' })));
    await go(page, '#/dsa/150/' + prem);
    await page.waitForTimeout(2500);
    if (!await locked(page).count() && P.served.length && !P.refused.length) ok(`with the Full Access cookies ${prem} opens (${P.served.length} file(s) from p/)`);
    else fail(`with cookies: locked ${await locked(page).count()}, served ${P.served.length}, refused ${P.refused.join(',')}`);
    await go(page, '#/interview/dsa/' + iqId);
    await page.locator('#iq-show').waitFor({ timeout: 10000 }).catch(() => {});
    if (await page.locator('#iq-show').count()) { await page.locator('#iq-show').click(); await page.locator('.iq-reveal').waitFor(); }
    const ans = await page.locator('.iq-reveal .ds-card').first().innerText().catch(() => '');
    if (ans.length > 80 && !await locked(page).count()) ok(`with the cookies the interview answer of ${iqId} arrives from p/ (${ans.length} characters)`);
    else fail(`with cookies interview ${iqId}: answer "${ans.slice(0, 60)}"`);
    if (P.errs.length) fail('page errors: ' + P.errs.join(' | '));
    await P.ctx.close();
  } finally { await browser.close(); }
  if (bad.length) { console.log(`\ncheck_premium_locks: ${bad.length} failure(s)`); process.exit(1); }
  console.log('\nok check_premium_locks');
})();
