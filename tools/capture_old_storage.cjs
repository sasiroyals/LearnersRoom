// Captures browser storage written by the real d0f4f8b build (the release before Phase 1), for the profile
// migration test (Phase 2 A6). Run once against a build of that commit:
//   git worktree add /tmp/wt_audit d0f4f8b && (cd /tmp/wt_audit && python3 build.py)
//   node tools/capture_old_storage.cjs /tmp/wt_audit/index.html tests/fixtures/d0f4f8b-storage
// Accounts are made through that build's own sign-up form and log-out menu (password hashes and the parking of
// progress in lr.acct.<email> boxes are that code's). Progress keys are written straight to localStorage the
// way its store does. No Google sign-in (that build's cloud config is absent, as in production then).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , HTML, OUT] = process.argv;
const html = fs.readFileSync(HTML, 'utf8');

const SCEN = {
  'one-account': [['signup', 'Asha', 'asha@example.com', 'correct horse 1'], ['work', { 'lr.notes.binary-search': 'mid splits the range', 'cs.solved.py.loops': '1', 'lr.dsa.binary-search': '{"watched":true}' }]],
  'two-accounts': [['signup', 'Asha', 'asha@example.com', 'correct horse 1'], ['work', { 'lr.notes.binary-search': 'asha note', 'cs.solved.py.loops': '1' }], ['logout'],
                   ['signup', 'Ravi', 'ravi@example.com', 'battery staple 2'], ['work', { 'lr.notes.binary-search': 'ravi note', 'lr.dsa.two-pointers': '{"watched":true}' }]],
  'account-and-guest': [['signup', 'Asha', 'asha@example.com', 'correct horse 1'], ['work', { 'lr.notes.binary-search': 'asha note', 'cs.solved.py.loops': '1' }], ['logout'],
                        ['work', { 'lr.notes.kadane': 'guest note', 'lr.sql.p.select-basics': '{"watched":true}' }]],
  'google-email': [['signup', 'Ben', 'ben.k@gmail.com', 'tr0ub4dor 3'], ['work', { 'cs.trophy.py.loops': '1', 'lr.notes.trie': 'ben note' }], ['logout']]
};

(async () => {
  const browser = await chromium.launch();
  for (const [name, steps] of Object.entries(SCEN)) {
    const ctx = await browser.newContext();
    await ctx.route('https://lr.test/**', r => r.fulfill({ body: html, contentType: 'text/html' }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
    const p = await ctx.newPage();
    await p.goto('https://lr.test/');
    for (const [op, ...a] of steps) {
      if (op === 'signup') {
        await p.goto('https://lr.test/#/signup'); await p.waitForSelector('#au-name');
        await p.fill('#au-name', a[0]); await p.fill('#au-email', a[1]); await p.fill('#au-pass', a[2]);
        await p.click('#au-submit'); await p.waitForSelector('#acct-btn');
      } else if (op === 'work') {
        await p.evaluate(kv => Object.entries(kv).forEach(([k, v]) => localStorage.setItem(k, v)), a[0]);
      } else if (op === 'logout') {
        await p.click('#acct-btn'); await Promise.all([p.waitForNavigation(), p.click('#acct-out')]);
        await p.waitForSelector('#acct [data-go="login"]');
      }
    }
    const dump = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
    fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify({ captured: 'd0f4f8b build, ' + new Date().toISOString().slice(0, 10), steps, localStorage: dump }, null, 1) + '\n');
    console.log(name, Object.keys(dump).length, 'keys');
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
