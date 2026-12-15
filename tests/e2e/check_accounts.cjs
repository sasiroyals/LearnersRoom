// Sign in with Google and progress that follows the learner (src/js/10-auth.js), against
// tests/e2e/accounts_backend.py: the real progress Lambda on an in-memory DynamoDB, behind a stand-in for
// Cognito's OAuth endpoints. Checks:
//   1. with no /config/accounts.json the site keeps browser-only accounts and shows no Google button,
//   2. a guest sees "Guest"; Continue with Google sends PKCE (S256) to Cognito with identity_provider=Google,
//      comes back, and the guest's progress is now in the account; the learner is a Free Member,
//   3. sign-in returns to the page the learner was on,
//   4. a change while signed in reaches the account within a few seconds,
//   5. a second device gets the progress on sign-in, and later changes from the first device on reload,
//   6. progress in both places is combined, not overwritten,
//   7. log out saves, revokes the sign-in, clears the page and goes through Cognito's logout,
//   8. a cancelled Google sign-in and an out-of-date sign-in link say so and change nothing,
//   9. an expired sign-in turns the learner back into a guest and keeps their progress in the browser,
//  10. an account made on this browser before moves into the Google account with its progress; one made with the
//      same email as the Google account moves only after the learner says yes (10b), or stays separate (10c),
//  11. Full Access shows once the server says so (the payment webhook writes it; nothing in the browser can).
//  13. Get Full Access: the server makes the checkout; Paddle's "completed" alone opens nothing; Full Access
//      shows once the server's purchase record says so (the webhook's job)
//  12. Download my account data gives the account's progress as a file; Delete my account needs the typed word,
//      then removes the account's progress on the server (the purchase record stays), forgets it in this browser
//      and leaves through Cognito's logout.
const chromium = require('playwright')[process.env.BROWSER || 'chromium'];   // BROWSER=firefox or webkit: the same checks in that engine
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const PORT = 8000 + Math.floor(Math.random() * 900);
const B = `http://127.0.0.1:${PORT}`;
const CFG = { site: 'https://lr.test', authDomain: 'auth.lr.test', clientId: 'test-client', api: 'https://api.lr.test', session: '/api/v1/session', checkout: 'paddle' };

// passes a request for Cognito's domain or the API to the stand-in backend (Node's fetch, so no proxy is involved)
async function relayTo(r) {
  const q = r.request(), u = new URL(q.url()), sent = q.headers();
  // WebKit does not show a routed request's Cookie header to the route (check_session_engines.cjs checks WebKit's real
  // cookie handling without routes), so the cookies the browser holds for this address are passed on here
  if (!sent.cookie && process.env.BROWSER === 'webkit') {
    const jar = await q.frame().page().context().cookies(q.url());
    if (jar.length) sent.cookie = jar.map(c => c.name + '=' + c.value).join('; ');
  }
  const res = await fetch(B + u.pathname + u.search, { method: q.method(), headers: sent, body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postDataBuffer(), redirect: 'manual' });
  // Chromium does not route the target of a redirect that a route answered, so the redirect is made by the page instead
  if (res.status === 302) return r.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(res.headers.get('location'))})</script>` });
  const headers = {}; res.headers.forEach((v, k) => { if (k !== 'set-cookie') headers[k] = v; });
  const sc = res.headers.getSetCookie(); if (sc.length) headers['set-cookie'] = sc.join('\n');
  await r.fulfill({ status: res.status, headers, body: Buffer.from(await res.arrayBuffer()) });
}
async function context(browser, accounts = true) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 } });
  await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
  await ctx.route('https://lr.test/config/accounts.json', r => accounts
    ? r.fulfill({ body: JSON.stringify(CFG), contentType: 'application/json' })
    : r.fulfill({ status: 403, body: '<Error>AccessDenied</Error>', contentType: 'application/xml' }));
  // the stand-in backend answers for both Cognito's domain and the API's
  const relay = relayTo;
  await ctx.route('https://auth.lr.test/**', relay);
  await ctx.route('https://api.lr.test/**', relay);
  await ctx.route('https://lr.test/api/**', relay);   // CloudFront's /api/* behaviour: the sign-in session
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(/cdn\.jsdelivr\.net/, r => r.abort());
  return ctx;
}
const post = (p, form) => fetch(B + p, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form) }).then(r => r.json());
const next = who => post('/test/next', { json: JSON.stringify(who) });
const toastText = page => page.textContent('#toast');
const keys = page => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => /^(lr\.(i150|notes|course|dsa|plan)|cs\.(trophy|last|solved|draft)\.)/.test(k)).map(k => [k, localStorage.getItem(k)])));
async function inAccount(page) {   // what the account holds, read through the real API with a token from the page's own session
  return page.evaluate(async () => {
    const t = await (await fetch('/api/v1/session/refresh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).json();
    const r = await fetch('https://api.lr.test/v1/progress?since=0', { headers: { authorization: 'Bearer ' + t.access_token } });
    return Object.fromEntries(Object.entries((await r.json()).items).map(([k, v]) => [k, v.v]));
  });
}
async function google(page) {
  await page.waitForSelector('#au-google:not([hidden])');
  await Promise.all([page.waitForURL(u => /^https:\/\/lr\.test\/\?code=/.test(u.href) || /error=/.test(u.href)), page.click('#au-google')]);
}
// a real way to change progress while signed in: "Load progress from a file" (it then reloads the page)
const load = async (page, progress) => {
  await page.evaluate(p => window.LR_PROG.import(JSON.stringify({ app: 'learnersroom', version: 1, progress: p })), progress);
  await page.waitForNavigation({ timeout: 10000 });
};
const signedIn = page => page.waitForSelector('#acct-btn', { timeout: 15000 });

(async () => {
  const server = spawn('python3', [path.join(__dirname, 'accounts_backend.py'), String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', c => no(new Error('backend exited ' + c))); });
  const browser = await chromium.launch();
  const bad = [], errors = [];
  const watch = p => { p.on('pageerror', e => errors.push(process.env.DEBUG ? e.stack : e.message)); if (process.env.DEBUG) p.on('console', m => console.log('console', m.text().slice(0, 300))); if (process.env.DEBUG) p.on('requestfailed', q => console.log('failed', q.url(), q.failure().errorText)); };
  try {
    // 1. no accounts stack: browser-only, no Google button
    {
      const ctx = await context(browser, false); const page = await ctx.newPage(); watch(page);
      await page.goto('https://lr.test/#/login'); await page.waitForSelector('#auth:not([hidden])');
      if (await page.isVisible('#au-google')) bad.push('without /config/accounts.json the Google button shows');
      const note = await page.textContent('#auth-note');
      if (!/stays in this browser only/.test(note) || !/not a secure account/.test(note)) bad.push('browser-only mode does not say a profile is not a secure account and progress stays in this browser');
      await ctx.close();
    }

    // 2-4. a guest signs in with Google
    const ctx1 = await context(browser); const p1 = await ctx1.newPage(); watch(p1);
    await p1.goto('https://lr.test/'); await p1.waitForSelector('#acct .acct-tier');
    if ((await p1.textContent('#acct .acct-tier')).trim() !== 'Guest') bad.push('a guest is not shown as Guest');
    await p1.evaluate(() => { localStorage.setItem('cs.solved.two-sum', '1'); localStorage.setItem('lr.notes.blank', 'guest note'); localStorage.setItem('lr.i150.p', JSON.stringify({ a: { solved: 1 } })); });
    await p1.goto('https://lr.test/#/system-design/concepts'); await p1.waitForTimeout(400);
    await p1.click('#acct [data-go="login"]');
    if (await p1.isVisible('#au-profiles') || await p1.isVisible('#au-name')) bad.push('with Google accounts on, the profile list or form shows (no profiles exist on this browser)');
    await google(p1); await signedIn(p1);
    const auth = (await (await fetch(B + '/test/state')).json()).log.find(x => x.authorize).authorize;
    if (auth.code_challenge_method !== 'S256' || auth.identity_provider !== 'Google' || auth.scope !== 'openid email profile') bad.push('the authorize request is not PKCE S256 to Google: ' + JSON.stringify(auth));
    if (/code=|state=/.test(p1.url())) bad.push('the code stays in the address after signing in: ' + p1.url());
    if (!p1.url().endsWith('#/system-design/concepts')) bad.push('sign-in did not return to the page the learner was on: ' + p1.url());
    if (!/Signed in as Asha Rao/.test(await toastText(p1))) bad.push('signing in does not say who: ' + await toastText(p1));
    // LR-SEC-003: the refresh token is only in an HttpOnly cookie for /api/v1/session, never where page scripts can read it
    const rts = (await (await fetch(B + '/test/state')).json()).refresh;
    const readable = await p1.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage), document.cookie]));
    if (!rts.length) bad.push('the stand-in issued no refresh token');
    if (rts.some(t => readable.includes(t))) bad.push('the refresh token is readable by the page (storage or document.cookie)');
    const ck = (await ctx1.cookies('https://lr.test/api/v1/session/refresh')).find(c => c.name === 'lr_rt');
    if (!ck || !ck.httpOnly || !ck.secure || ck.sameSite !== 'Strict' || ck.path !== '/api/v1/session') bad.push('the sign-in cookie is not HttpOnly, Secure, SameSite=Strict on /api/v1/session: ' + JSON.stringify(ck));
    if ((await ctx1.cookies('https://lr.test/')).some(c => c.name === 'lr_rt')) bad.push('the sign-in cookie is sent to every page, not only to /api/v1/session');
    let acc = await inAccount(p1);
    if (acc['cs.solved.two-sum'] !== '1' || acc['lr.notes.blank'] !== 'guest note') bad.push('the guest\'s progress did not move into the account: ' + JSON.stringify(acc));
    await p1.click('#acct-btn');
    if ((await p1.textContent('.tier-pill')).trim() !== 'Free Member') bad.push('a new account is not shown as Free Member');
    await p1.waitForFunction(() => /All progress saved/.test(document.querySelector('#acct-sync').textContent), null, { timeout: 8000 }).catch(() => bad.push('the menu does not say progress is saved: ' + 'x'));
    await p1.keyboard.press('Escape');
    await load(p1, { 'lr.notes.two': 'second note' }); await signedIn(p1);
    await p1.waitForTimeout(1500);
    if ((await inAccount(p1))['lr.notes.two'] !== 'second note') bad.push('a change while signed in did not reach the account');

    // 5-6. a second device with its own guest progress
    const ctx2 = await context(browser); const p2 = await ctx2.newPage(); watch(p2);
    await p2.goto('https://lr.test/'); await p2.waitForSelector('#acct .acct-tier');
    await p2.evaluate(() => { localStorage.setItem('lr.i150.p', JSON.stringify({ b: { solved: 1 } })); localStorage.setItem('cs.draft.py.x', 'device two draft'); });
    await p2.click('#acct [data-go="signup"]'); await google(p2); await signedIn(p2);
    const k2 = await keys(p2);
    if (k2['lr.notes.two'] !== 'second note' || k2['cs.solved.two-sum'] !== '1') bad.push('the second device did not get the account\'s progress: ' + JSON.stringify(k2));
    const merged = JSON.parse(k2['lr.i150.p'] || '{}');
    if (!merged.a || !merged.b) bad.push('progress on both devices was overwritten instead of combined: ' + k2['lr.i150.p']);
    if ((await inAccount(p2))['cs.draft.py.x'] !== 'device two draft') bad.push('the second device\'s own progress did not reach the account');
    await load(p1, { 'lr.notes.blank': 'edited on device one' }); await signedIn(p1);
    await p1.waitForTimeout(1500);
    await p2.reload(); await signedIn(p2);
    await p2.waitForFunction(() => localStorage.getItem('lr.notes.blank') === 'edited on device one', null, { timeout: 8000 }).catch(() => bad.push('a later change on device one did not reach device two'));
    // the toast comes after the reload that brought the progress in (slower in Firefox and WebKit than in Chromium)
    await p2.waitForFunction(() => /another device/.test(document.querySelector('#toast').textContent), null, { timeout: 8000 }).catch(async () => bad.push('device two does not say it brought in progress: ' + await toastText(p2)));

    // 7. log out; Tony's conversations never go to the account and are put away for this account's next sign-in here
    await p2.evaluate(() => localStorage.setItem('lr.tony.chats', '[{"t":"device two chat"}]'));
    await p2.click('#acct-btn');
    await Promise.all([p2.waitForURL('https://lr.test/', { timeout: 10000 }), p2.click('#acct-out')]);
    await p2.waitForSelector('#acct [data-go="login"]');
    if (Object.keys(await keys(p2)).length) bad.push('progress stays on the page after logging out: ' + Object.keys(await keys(p2)).join(', '));
    if (await p2.evaluate(() => localStorage.getItem('lr.cloud.who'))) bad.push('who was signed in stays after logging out');
    if ((await ctx2.cookies('https://lr.test/api/v1/session/refresh')).some(c => c.name === 'lr_rt')) bad.push('the sign-in cookie stays after logging out');
    const st = await (await fetch(B + '/test/state')).json();
    if (!st.revoked || !st.log.some(x => x.logout)) bad.push('logging out did not revoke the sign-in and go through Cognito logout');
    if (!/logged out/i.test(await toastText(p2))) bad.push('logging out does not say so');
    const parked = await p2.evaluate(() => Object.keys(localStorage).filter(k => /^lr\.acct\.g\./.test(k)).map(k => localStorage.getItem(k)).join(''));
    if (await p2.evaluate(() => localStorage.getItem('lr.tony.chats')) !== null || !/device two chat/.test(parked)) bad.push('after logging out, Tony conversations are left on the page or lost instead of put away');
    await p2.goto('https://lr.test/#/login'); await google(p2); await signedIn(p2);
    if (await p2.evaluate(() => localStorage.getItem('lr.tony.chats')) !== '[{"t":"device two chat"}]') bad.push('signing in again on this browser does not bring back its Tony conversations');
    await p2.click('#acct-btn');
    await Promise.all([p2.waitForURL('https://lr.test/', { timeout: 10000 }), p2.click('#acct-out')]);
    await p2.waitForSelector('#acct [data-go="login"]');

    // 8. cancelled and out-of-date sign-ins
    await post('/test/next', { json: JSON.stringify({ deny: true }) });
    await p2.goto('https://lr.test/#/login'); await google(p2);
    await p2.waitForSelector('#au-err:not([hidden])');
    if (!/cancelled/.test(await p2.textContent('#au-err'))) bad.push('a cancelled Google sign-in does not say so: ' + await p2.textContent('#au-err'));
    await post('/test/next', { json: JSON.stringify({ deny: false }) });
    await p2.goto('https://lr.test/?code=forged&state=forged'); await p2.waitForSelector('#au-err:not([hidden])');
    if (!/out of date/.test(await p2.textContent('#au-err'))) bad.push('a forged sign-in link is not refused: ' + await p2.textContent('#au-err'));
    if (await p2.isVisible('#acct-btn')) bad.push('a forged sign-in link signed someone in');
    await ctx2.close();

    // 9. the sign-in ends (refresh token expired or revoked)
    await post('/test/expire', {});
    await p1.reload(); await p1.waitForSelector('#acct [data-go="login"]', { timeout: 10000 });
    if (!/sign-in has ended/.test(await toastText(p1))) bad.push('an ended sign-in does not say so: ' + await toastText(p1));
    if ((await keys(p1))['lr.notes.two'] !== 'second note') bad.push('an ended sign-in lost the progress in this browser');
    await ctx1.close();

    // 10. an account made on this browser before
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 } });
      let on = false;
      await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
      await ctx.route('https://lr.test/config/accounts.json', r => on ? r.fulfill({ body: JSON.stringify(CFG), contentType: 'application/json' }) : r.fulfill({ status: 403, body: 'no' }));
      await ctx.route('https://auth.lr.test/**', relayTo); await ctx.route('https://api.lr.test/**', relayTo); await ctx.route('https://lr.test/api/**', relayTo);
      await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
      const p = await ctx.newPage(); watch(p);
      await p.goto('https://lr.test/#/signup'); await p.waitForSelector('#au-name');
      await p.fill('#au-name', 'Ben');
      await Promise.all([p.waitForNavigation(), p.click('#au-submit')]); await signedIn(p);
      await p.evaluate(() => localStorage.setItem('cs.trophy.py.loops', '1'));
      await p.click('#acct-btn'); await Promise.all([p.waitForNavigation(), p.click('#acct-out')]); await p.waitForSelector('#acct [data-go="login"]');
      on = true; await next({ next: { sub: 'g-ben', email: 'ben.k@gmail.com', name: 'Ben K' } });
      await p.goto('about:blank'); await p.goto('https://lr.test/#/login'); await p.waitForSelector('#au-google:not([hidden])');
      if (!await p.isVisible('#au-profiles [data-move]') || !/Ben/.test(await p.textContent('#au-profiles'))) bad.push('a profile made on this browser is not offered a way to move to Google sign-in');
      if (await p.locator('#auth input[type=password]').count()) bad.push('moving a profile still asks for a password');
      await Promise.all([p.waitForURL(/\?code=/), p.click('#au-profiles [data-move]')]); await signedIn(p);
      if (Object.keys(await p.evaluate(() => JSON.parse(localStorage.getItem('lr.users') || '{}'))).length) bad.push('the moved profile is still listed on this browser');
      if ((await inAccount(p))['cs.trophy.py.loops'] !== '1') bad.push('the old browser account\'s progress did not move into the Google account');
      // 10b. storage from the real d0f4f8b build (tests/fixtures/d0f4f8b-storage/google-email.json): an old password
      // account, logged out, whose email is the Google account that now signs in with Continue with Google. A matching
      // email does not show the profile is this learner's, so the page asks before its work joins the account (owner's
      // choice, 2026-12-10; it used to join silently). "Move it into my account" moves it; 10c: "Keep it separate" keeps it.
      const F = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'd0f4f8b-storage', 'google-email.json'), 'utf8')).localStorage;
      const old = JSON.parse(F['lr.users'])['ben.k@gmail.com'];
      const seeded = async sub => {
        const c2 = await browser.newContext({ viewport: { width: 1440, height: 860 } });
        await c2.route('https://lr.test/**', r => new URL(r.request().url()).pathname === '/seed' ? r.fulfill({ body: '<!doctype html>', contentType: 'text/html' }) : require('./lib/site.cjs').fulfillSite(r));
        await c2.route('https://lr.test/config/accounts.json', r => r.fulfill({ body: JSON.stringify(CFG), contentType: 'application/json' }));
        await c2.route('https://auth.lr.test/**', relayTo); await c2.route('https://api.lr.test/**', relayTo); await c2.route('https://lr.test/api/**', relayTo);
        await c2.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
        const q = await c2.newPage(); watch(q);
        await q.goto('https://lr.test/seed'); await q.evaluate(s => Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)), F);
        await next({ next: { sub, email: 'ben.k@gmail.com', name: 'Ben K' } });
        await q.goto('https://lr.test/#/login'); await google(q); await signedIn(q);
        return { c2, q, st: () => q.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))) };
      };
      {
        const { c2, q, st } = await seeded('g-benk');
        const asked = await q.waitForSelector('#lr-ask', { timeout: 10000 }).then(() => true, () => false);
        if (!asked) bad.push('10b: signing in with Google does not ask before moving the profile made with the same email');
        else if (!/ben\.k@gmail\.com/.test(await q.textContent('#lr-ask'))) bad.push('10b: the question does not name the email the profile was made with');
        let acc = await inAccount(q), s1 = await st();
        if (acc['lr.notes.trie'] === 'ben note' || acc['cs.trophy.py.loops'] === '1') bad.push('10b: the same-email profile\'s work reached the Google account before the learner said yes');
        if (!JSON.parse(s1['lr.users'] || '{}')['ben.k@gmail.com']) bad.push('10b: the same-email profile left this browser before the learner said yes');
        if (Object.values(s1).some(v => v.includes(old.hash) || v.includes(old.salt))) bad.push('10b: the old password hash or salt is still in the browser after signing in with Google');
        if (asked) {
          await Promise.all([q.waitForNavigation(), q.click('#lr-ask [data-a="join"]')]); await signedIn(q);
          const s2 = await st();
          if (JSON.parse(s2['lr.users'] || '{}')['ben.k@gmail.com']) bad.push('10b: the old account is still listed as a profile on this browser after its work moved into the Google account');
          if (s2['lr.acct.ben.k@gmail.com']) bad.push('10b: the old account\'s parked work is still in its box');
          acc = await inAccount(q);
          if (acc['cs.trophy.py.loops'] !== '1' || acc['lr.notes.trie'] !== 'ben note') bad.push('10b: after yes, the old account\'s work did not reach the Google account: ' + JSON.stringify(acc));
          if (!/now in your account/.test(await toastText(q))) bad.push('10b: moving the profile does not say so');
          if (await q.isVisible('#lr-ask')) bad.push('10b: the question comes back after it was answered');
        }
        await c2.close();
      }
      {   // 10c. "Keep it separate": nothing moves, the profile stays and can still be moved from the Log in page
        const { c2, q, st } = await seeded('g-benk-other');
        if (await q.waitForSelector('#lr-ask', { timeout: 10000 }).then(() => true, () => false)) {
          await q.click('#lr-ask [data-a="keep"]');
          const s3 = await st(), acc = await inAccount(q);
          if (!JSON.parse(s3['lr.users'] || '{}')['ben.k@gmail.com'] || !s3['lr.acct.ben.k@gmail.com']) bad.push('10c: "Keep it separate" removed the profile or its work from this browser');
          if (acc['lr.notes.trie'] === 'ben note') bad.push('10c: "Keep it separate" still moved the work into the account');
          await q.reload(); await signedIn(q); await q.waitForTimeout(800);
          if (await q.isVisible('#lr-ask')) bad.push('10c: the question is asked again on every page load');
        } else bad.push('10c: no question after signing in');
        await c2.close();
      }
      // 11. Full Access comes only from the server
      await p.evaluate(() => localStorage.setItem('lr.access', 'full'));
      await p.reload(); await signedIn(p); await p.click('#acct-btn');
      if ((await p.textContent('.tier-pill')).trim() !== 'Free Member') bad.push('a value in the browser changed the access level');
      // 13. buying: Paddle's script is a stand-in here; the checkout comes from the server
      {
        await p.route('https://cdn.paddle.com/**', r => r.fulfill({ contentType: 'text/javascript', body:
          'window.Paddle={Environment:{set:function(e){window.__pEnv=e}},Initialize:function(o){window.__pInit=o},Checkout:{open:function(o){window.__pOpen=o},close:function(){window.__pClosed=1}}};' }));
        let made = 0;
        await p.route('https://api.lr.test/v1/checkout', r => { made++; r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': 'https://lr.test' },
          body: JSON.stringify({ transaction_id: 'txn_test', client_token: 'test_ctok', environment: 'sandbox' }) }); });
        await p.reload(); await signedIn(p); await p.click('#acct-btn');
        if (!await p.isVisible('#acct-buy')) bad.push('13: a Free Member has no "Get Full Access" in the menu');
        await p.click('#acct-buy');
        await p.waitForFunction(() => window.__pOpen, null, { timeout: 10000 }).catch(() => bad.push('13: the checkout did not open'));
        const o = await p.evaluate(() => ({ open: window.__pOpen, env: window.__pEnv, token: window.__pInit && window.__pInit.token }));
        if (made !== 1 || !o.open || o.open.transactionId !== 'txn_test' || o.env !== 'sandbox' || o.token !== 'test_ctok') bad.push('13: the checkout was not the server-made one: ' + JSON.stringify(o));
        await p.evaluate(() => window.__pInit.eventCallback({ name: 'checkout.completed' }));
        await p.waitForTimeout(4000);
        if (await p.evaluate(() => LR_ACCESS.full)) bad.push('13: Paddle\'s "completed" alone opened Full Access');
        await post('/test/access', { sub: 'g-ben' });   // what the signed webhook writes
        await p.waitForFunction(() => LR_ACCESS.full, null, { timeout: 10000 }).catch(() => bad.push('13: Full Access did not open after the purchase record was written'));
        await p.waitForFunction(() => /Full Access is open/.test(document.querySelector('#toast') && document.querySelector('#toast').textContent), null, { timeout: 5000 }).catch(() => bad.push('13: no "Full Access is open" message'));
        await p.unroute('https://cdn.paddle.com/**'); await p.unroute('https://api.lr.test/v1/checkout');
      }
      await post('/test/access', { sub: 'g-ben' });
      await p.reload(); await signedIn(p); await p.click('#acct-btn');
      await p.waitForFunction(() => /Full Access Member/.test(document.querySelector('.tier-pill') && document.querySelector('.tier-pill').textContent), null, { timeout: 5000 }).catch(() => bad.push('Full Access from the server is not shown'));
      // 12. the learner's own data: a copy, then deletion
      {
        const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }), p.click('#acct-export')]);
        const j = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
        if (dl.suggestedFilename() !== 'learners-room-data.json' || j.format !== 'learners-room-export/1' || j.account.sub !== 'g-ben' || !Object.keys(j.progress).length || !j.purchase)
          bad.push('12: the data download is not the account\'s data: ' + JSON.stringify(j).slice(0, 200));
        if (Object.keys(j.progress).some(k => !/^(cs|lr)\./.test(k))) bad.push('12: the download holds something that is not progress');
        await p.click('#acct-btn'); await p.click('#acct-delete');
        await p.waitForSelector('#lr-ask input');
        if (!await p.isDisabled('#lr-ask [data-a="del"]')) bad.push('12: Delete is possible before the word is typed');
        await p.fill('#lr-ask input', 'delete');
        if (!await p.isDisabled('#lr-ask [data-a="del"]')) bad.push('12: a different word enables Delete');
        await p.fill('#lr-ask input', 'DELETE');
        const before = (await post('/test/items', { sub: 'g-ben' })).sk, outs = (await (await fetch(B + '/test/state')).json()).log.filter(x => x.logout).length;
        await Promise.all([p.waitForNavigation({ timeout: 15000 }), p.click('#lr-ask [data-a="del"]')]);
        const after = (await post('/test/items', { sub: 'g-ben' })).sk;
        if (!before.some(k => k.startsWith('PROG#')) || after.join() !== 'ENT#full_access') bad.push('12: on the server before ' + before.length + ' items, after ' + after.join(','));
        const left = await p.evaluate(() => Object.keys(localStorage));
        if (left.some(k => k === 'lr.acct.g.g-ben' || k === 'lr.cloud.who')) bad.push('12: this browser still holds the deleted account: ' + left.join(','));
        const log = (await (await fetch(B + '/test/state')).json()).log;
        if (log.filter(x => x.logout).length !== outs + 1) bad.push('12: deleting the account did not go through Cognito logout');
        await p.waitForSelector('#acct [data-go="login"]', { timeout: 10000 }).catch(() => bad.push('12: after deletion the page is not signed out'));
      }
      await ctx.close();
    }
  } catch (e) {
    bad.push('the check stopped: ' + e.stack);
  } finally {
    await browser.close(); server.kill();
  }
  errors.forEach(e => bad.push('page error: ' + e));
  if (bad.length) { console.log('FAIL check_accounts\n  ' + bad.join('\n  ')); process.exit(1); }
  console.log('ok check_accounts: Google sign-in, progress sync across devices, merge, logout, failures, old accounts, access level');
})();
