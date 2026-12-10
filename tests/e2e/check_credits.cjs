// The footer's copyright line and the Open-source credits page (src/js/31-credits.js). Checks:
//   1. the home footer says "© 2026 Learners Room. All rights reserved." and has an Open-source credits link,
//   2. in a later year the line reads "© 2026–<year>" (the clock is moved, nothing else),
//   3. the link opens #/credits, which lists every shipped and loaded entry of third_party/inventory.toml,
//   4. every licence link on the page opens a real licence text served from this site,
//   5. #/credits works as a direct address, Back returns home, and the page has no sideways scroll on a phone,
//   6. the page reads in the dark theme too (text colour differs from the background).
// The site is served from the repository folder so the licence links resolve exactly as they do on learners-room.com.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const SHOTS = process.env.CREDITS_SHOTS || '';
const types = { '.html': 'text/html', '.txt': 'text/plain; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const inv = fs.readFileSync(path.join(ROOT, 'third_party', 'inventory.toml'), 'utf8');
const entries = inv.split('[[dep]]').slice(1).map(b => ({ name: /name = "([^"]+)"/.exec(b)[1], use: /use = "([^"]+)"/.exec(b)[1], file: (/licence_file = "([^"]+)"/.exec(b) || [])[1] }));
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));

  // 1
  await page.goto(B + '/');
  await page.waitForSelector('.foot-copy', { state: 'attached' });
  const copy = (await page.textContent('.foot-copy')).trim();
  const now = new Date().getFullYear();
  ok(copy === (now > 2026 ? `© 2026–${now} Learners Room. All rights reserved.` : '© 2026 Learners Room. All rights reserved.'), `footer copyright line: "${copy}"`);
  ok(await page.isVisible('.foot-credit'), 'footer has an Open-source credits link');

  // 2
  const later = await browser.newPage();
  await later.clock.setFixedTime(new Date('2028-03-01T12:00:00Z'));
  await later.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  await later.goto(B + '/');
  ok((await later.textContent('.foot-copy')).trim() === '© 2026–2028 Learners Room. All rights reserved.', 'in 2028 the line reads 2026–2028');
  await later.close();

  // 3
  await page.click('.foot-credit');
  await page.waitForSelector('#credits .oc-item');
  ok(page.url().endsWith('#/credits'), 'the link opens #/credits');
  ok(await page.isHidden('#home'), 'the home page is hidden while credits show');
  const shown = await page.$$eval('#credits .oc-name b', els => els.map(e => e.textContent));
  for (const e of entries.filter(e => e.use !== 'build')) ok(shown.includes(e.name), `credits list ${e.name}`);
  ok(!shown.includes('playwright'), 'build-only tools are not on the public page');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'credits-light.png'), fullPage: false });

  // 4
  const links = await page.$$eval('#credits .oc-meta a[href^="assets/licenses/"]', as => [...new Set(as.map(a => a.getAttribute('href')))]);
  const wantLinks = new Set(entries.filter(e => e.use !== 'build' && e.file).map(e => e.file)).size;
  ok(links.length === wantLinks, `${links.length} licence texts linked (inventory lists ${wantLinks})`);
  for (const l of links) {
    const r = await page.request.get(B + '/' + l);
    const t = await r.text();
    ok(r.status() === 200 && t.length > 500 && /licen[sc]e|public domain|permission to use, copy, modify/i.test(t), `${l} is served and is a licence text`);
  }

  // 5
  await page.goBack();
  await page.waitForFunction(() => !document.querySelector('#home').hidden);
  ok(true, 'Back returns to the home page');
  const phone = await browser.newPage({ viewport: { width: 375, height: 800 } });
  await phone.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  await phone.goto(B + '/#/credits');
  await phone.waitForSelector('#credits .oc-item');
  ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll on a 375px phone');
  if (SHOTS) await phone.screenshot({ path: path.join(SHOTS, 'credits-phone.png') });
  await phone.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await phone.close();

  // 6
  await page.goto(B + '/#/credits');
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await page.waitForSelector('#credits .oc-item');
  const [fg, bg] = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('#credits .oc-what')); return [s.color, getComputedStyle(document.querySelector('#credits')).backgroundColor]; });
  ok(fg !== bg, `dark theme: text ${fg} on ${bg}`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'credits-dark.png') });
  await page.goto(B + '/');
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await page.locator('.foot').scrollIntoViewIfNeeded();
  if (SHOTS) await page.locator('.foot').screenshot({ path: path.join(SHOTS, 'footer-dark.png') });
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  if (SHOTS) await page.locator('.foot').screenshot({ path: path.join(SHOTS, 'footer-light.png') });

  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close(); server.close();
  if (fails) { console.log(`\n${fails} check(s) failed`); process.exit(1); }
  console.log('\nfooter and credits checks passed');
})().catch(e => { console.error(e); process.exit(1); });
