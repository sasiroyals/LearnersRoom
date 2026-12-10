// Phase 2 B5 (LR2-OPS-001): monitoring is prepared but OFF. Off means no observer and no request at all. When a config
// switches it on (only in this test), the one report it sends holds the route template, coarse device, build, four
// timings and error kinds: no ids, no query strings, no error text (it can quote learner code), no cookies.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const site = require('./lib/site.cjs');
const bad = [];

(async () => {
  const browser = await chromium.launch();
  // 1. off: the real build
  {
    const ctx = await site.context(browser, { viewport: { width: 1280, height: 800 } });
    await ctx.addInitScript(() => { const P = window.PerformanceObserver; window.__po = 0; window.PerformanceObserver = class extends P { constructor(f) { super(f); window.__po++; } }; });
    await site.routeSite(ctx, 'https://lr.test');
    const page = await ctx.newPage();
    const posts = []; page.on('request', r => { if (r.method() === 'POST' || !/^https:\/\/lr\.test\/|^data:|^blob:|^https:\/\/fonts\.g/.test(r.url())) posts.push(r.method() + ' ' + r.url()); });
    await page.goto('https://lr.test/#/dsa/learn/binary-search');
    await page.waitForTimeout(1500);
    await page.evaluate(() => { setTimeout(() => { throw new TypeError('x'); }); });
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.waitForTimeout(500);
    const st = await page.evaluate(() => ({ on: LR_MON.on, meta: LR_META.monitor, po: window.__po }));
    if (st.on !== false || st.meta !== null) bad.push('monitoring is not off in the real build: ' + JSON.stringify(st));
    if (st.po) bad.push(`with monitoring off, ${st.po} performance observers were created`);
    if (posts.length) bad.push('with monitoring off, the page sent: ' + posts.join(', '));
    await ctx.close();
  }
  // 2. on (a test config): what the report holds
  {
    const ctx = await site.context(browser, { viewport: { width: 390, height: 844 } });
    await site.routeSite(ctx, 'https://lr.test');
    const page0 = fs.readFileSync(path.join(site.ROOT, 'index.html'), 'utf8');
    const page1 = page0.replace(/("meta":\{)/, '$1"monitor":{"endpoint":"/api/rum","sample":1},').replace(/,"monitor":null/, '');
    if (page1 === page0) bad.push('could not switch the test page on');
    await ctx.route(/^https:\/\/lr\.test\/(\?[^#]*)?$/, r => r.fulfill({ body: page1, contentType: 'text/html' }));
    const firstBundle = JSON.parse(page0.match(/id="lr-data">(.*?)<\/script>/s)[1]).bundles.nosql.src;
    await ctx.route('https://lr.test/' + firstBundle, r => r.fulfill({ status: 404, body: '' }));
    const reports = [];
    await ctx.route('https://lr.test/api/rum', r => { reports.push({ body: r.request().postData(), headers: r.request().headers() }); r.fulfill({ status: 204, body: '' }); });
    await ctx.addCookies([{ name: 'lr_test', value: 'secret-cookie', url: 'https://lr.test/' }]);
    const page = await ctx.newPage();
    await page.goto('https://lr.test/?utm=secret-query#/dsa/learn/binary-search');
    await page.waitForTimeout(1500);
    await page.click('.ds-hero-pp').catch(() => {});
    await page.evaluate(() => { location.hash = '#/interview/py/pyq-list-tuple'; });
    const tpl = await page.evaluate(() => [lrMonRoute('#/dsa/learn/binary-search?x=secret'), lrMonRoute('#/learn/py/py-alias/3'), lrMonRoute('#/sql/practice/e01-pune-customers')]);
    if (tpl.join(' ') !== '#/dsa/learn/:id #/learn/py/:id/:id #/sql/practice/:id') bad.push('route templates ' + tpl.join(' '));
    await page.waitForTimeout(800);
    await page.evaluate(() => { setTimeout(() => { throw new TypeError('print(secret_code_of_the_learner)'); }); });
    await page.evaluate(() => lrNeed('nosql').catch(() => {}));
    await page.waitForTimeout(500);
    const on = await page.evaluate(() => LR_MON.on);
    if (!on) bad.push('the test config did not switch monitoring on');
    await page.evaluate(() => LR_MON.send());
    await page.waitForTimeout(800);
    if (reports.length !== 1) bad.push(`expected one report, got ${reports.length}`);
    const rep = reports[0];
    if (rep) {
      const b = JSON.parse(rep.body);
      if (/secret/.test(rep.body)) bad.push('the report carries a secret: ' + rep.body);
      if (rep.headers.cookie) bad.push('the report sent cookies');
      const keys = Object.keys(b).sort().join(',');
      if (keys !== 'b,d,e,m,r,v') bad.push('report keys ' + keys);
      if (b.r !== '#/interview/py/:id') bad.push('route not reduced to a template: ' + b.r);
      if (b.d !== 'phone') bad.push('device ' + b.d);
      if (!/^\w{10}$/.test(b.b)) bad.push('build ' + b.b);
      if (!Object.keys(b.m).every(k => ['lcp', 'cls', 'inp', 'ttfb'].includes(k)) || typeof b.m.ttfb !== 'number') bad.push('timings ' + JSON.stringify(b.m));
      if (!b.e.some(x => x.k === 'error' && x.x === 'TypeError')) bad.push('the thrown error is not reported by kind: ' + JSON.stringify(b.e));
      if (!b.e.some(x => x.k === 'bundle' && x.x === 'nosql')) bad.push('the failed bundle is not reported: ' + JSON.stringify(b.e));
      if (b.e.some(x => Object.keys(x).sort().join(',') !== 'k,l,s,x')) bad.push('error entries carry more than kind, file, line, name');
    }
    await ctx.close();
  }
  await browser.close();
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
  console.log('monitoring: off in the build (no observer, no request); when on, one report with no ids, text, query or cookies');
})().catch(e => { console.error(e); process.exit(1); });
