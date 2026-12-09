// Java answers in Important 150 (ivJavaJudge / ivJavaTrace in src/js/29-i150.js), end to end against real servers:
// the Java runner (infra/java-runner/runner.py: real javac, real JVM, real debugger) behind the accounts API, and
// tests/e2e/accounts_backend.py for the Google sign-in. Checks:
//   1. with the runner switched on but the learner logged out, Java says it needs a login and runs nothing,
//   2. logged in: a right Java answer passes every test and the problem counts as solved in Java,
//   3. a wrong answer shows the failed input, expected and actual, and Visualize my code on that test,
//   4. Visualize my code records the learner's own Java, line by line, with its variables, and says where it went wrong,
//   5. a compile error names the line, and an endless loop is stopped and says so.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const PORT = 8000 + Math.floor(Math.random() * 900), JPORT = PORT + 1000;
const B = `http://127.0.0.1:${PORT}`, J = `http://127.0.0.1:${JPORT}`;
const CFG = { site: 'https://lr.test', authDomain: 'auth.lr.test', clientId: 'test-client', api: 'https://api.lr.test', session: '/api/v1/session', java: 'on' };

async function relay(r, base) {
  const q = r.request(), u = new URL(q.url());
  const res = await fetch(base + u.pathname + u.search, { method: q.method(), headers: q.headers(), body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postDataBuffer(), redirect: 'manual' });
  if (res.status === 302) return r.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(res.headers.get('location'))})</script>` });
  const headers = {}; res.headers.forEach((v, k) => { if (k !== 'set-cookie') headers[k] = v; });
  const sc = res.headers.getSetCookie(); if (sc.length) headers['set-cookie'] = sc.join('\n');
  await r.fulfill({ status: res.status, headers, body: Buffer.from(await res.arrayBuffer()) });
}
const started = (proc, name) => new Promise((ok, no) => { proc.stdout.once('data', ok); proc.once('exit', c => no(new Error(name + ' exited ' + c))); });

const RIGHT = `class Solution {
    public int[] pairForTarget(int[] prices, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < prices.length; i++) {
            Integer j = seen.get(target - prices[i]);
            if (j != null) return new int[]{j, i};
            seen.put(prices[i], i);
        }
        return new int[]{-1, -1};
    }
}
`;
const WRONG = `class Solution {
    public int[] pairForTarget(int[] prices, int target) {
        int[] best = {0, 0};
        for (int i = 1; i < prices.length; i++) {
            if (prices[i - 1] + prices[i] == target) best = new int[]{i - 1, i};
        }
        return best;
    }
}
`;

(async () => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(JAVA_TOOL_OPTIONS|_JAVA_OPTIONS)$/.test(k)));
  const acc = spawn('python3', [path.join(__dirname, 'accounts_backend.py'), String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
  const run = spawn('python3', [path.join(ROOT, 'infra', 'java-runner', 'runner.py'), 'serve', String(JPORT)], { stdio: ['ignore', 'pipe', 'inherit'], env });
  await Promise.all([started(acc, 'accounts backend'), started(run, 'java runner')]);
  const browser = await chromium.launch();
  const bad = [], errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.route('https://lr.test/**', r => r.fulfill({ body: html, contentType: 'text/html' }));
    await ctx.route('https://lr.test/config/accounts.json', r => r.fulfill({ body: JSON.stringify(CFG), contentType: 'application/json' }));
    await ctx.route('https://auth.lr.test/**', r => relay(r, B));
    await ctx.route('https://lr.test/api/**', r => relay(r, B));   // CloudFront's /api/* behaviour: the sign-in session (LR-SEC-003)
    // the API: /v1/java/* is the Java runner (the JWT is checked by API Gateway in AWS; here, by the test below), the rest the accounts backend
    const seenAuth = [];
    await ctx.route('https://api.lr.test/**', r => {
      if (/\/v1\/java\//.test(r.request().url())) { seenAuth.push(r.request().headers().authorization || ''); return relay(r, J); }
      return relay(r, B);
    });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));

    // 1. logged out
    await page.goto('https://lr.test/#/dsa/150/pair-for-target/solve');
    await page.waitForSelector('#ix-code');
    await page.click('[data-lg="java"]');
    await page.waitForSelector('#ix-login', { timeout: 10000 }).catch(() => bad.push('logged out, Java does not offer a login'));
    if (!/needs you to be logged in/.test(await page.textContent('#ix-foot'))) bad.push('logged out, Java does not say it needs a login: ' + await page.textContent('#ix-foot'));
    if (await page.locator('#ix-sub').count()) bad.push('logged out, Java still offers Submit');

    // sign in through the stand-in Cognito, then back to the problem
    if (process.env.DEBUG) console.log('foot:', await page.textContent('#ix-foot'), bad);
    await page.click('#ix-login');
    await page.waitForSelector('#au-google:not([hidden])');
    await Promise.all([page.waitForURL(u => /^https:\/\/lr\.test\/\?code=/.test(u.href)), page.click('#au-google')]);
    await page.waitForSelector('#acct-btn', { timeout: 15000 });
    await page.goto('https://lr.test/#/dsa/150/pair-for-target/solve');
    await page.waitForSelector('#ix-sub', { timeout: 15000 });
    if (!(await page.isVisible('[data-lg="java"][aria-selected="true"]'))) bad.push('the Java tab is not kept');

    // 2. a right answer
    await page.fill('#ix-code', RIGHT);
    await page.click('#ix-sub');
    await page.waitForFunction(() => !document.querySelector('#ix-stop') && /tests/.test(document.querySelector('#ix-res').textContent), null, { timeout: 60000 });
    const res = await page.textContent('#ix-res');
    const total = await page.evaluate(() => window.LR_I150.byId['pair-for-target'].tests.length).catch(() => null);
    if (!/passed|All/.test(res) || /fail/i.test(res.split('\n')[0])) bad.push('a right Java answer does not pass: ' + res.slice(0, 200));
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('lr.i150.pair-for-target') || '{}'));
    if (!st.solved || st.slang !== 'java') bad.push('the problem is not saved as solved in Java: ' + JSON.stringify(st));
    if (!seenAuth.length || !seenAuth.every(a => /^Bearer \S+/.test(a))) bad.push('Java requests do not carry the learner\'s sign-in token');

    // 3. a wrong answer
    await page.fill('#ix-code', WRONG);
    await page.click('#ix-sub');
    await page.waitForFunction(() => !document.querySelector('#ix-stop') && document.querySelector('#ix-dbg-watch'), null, { timeout: 60000 })
      .catch(() => bad.push('a wrong Java answer does not offer Visualize my code on the failed test'));
    const wr = await page.textContent('#ix-res');
    if (!/Expected/i.test(wr)) bad.push('a wrong Java answer does not show the expected answer: ' + wr.slice(0, 300));

    // 4. Visualize my code: the learner's own Java, recorded
    if (await page.locator('#ix-dbg-watch').count()) {
      await page.click('#ix-dbg-watch');
      await page.waitForSelector('.iw-end', { state: 'attached', timeout: 60000 });
      await page.waitForFunction(() => window.LR_I150.watch.state.P && window.LR_I150.watch.state.run && window.LR_I150.watch.state.run.lang === 'java', null, { timeout: 60000 });
      const head = await page.textContent('.ds-codep .al-ph');
      if (!/Your code · Java/.test(head)) bad.push('the code panel does not say it is your Java: ' + head);
      const code = await page.textContent('.ds-code');
      if (!/prices\[i - 1\] \+ prices\[i\]/.test(code)) bad.push('the trace does not show the learner\'s own code');
      const n = await page.evaluate(() => window.LR_I150.watch.state.run.steps.length);
      if (!(n > 5)) bad.push('the Java trace has too few steps: ' + n);
      for (let k = 0; k < 4; k++) await page.evaluate(() => window.LR_I150.watch.state.P.act('fwd'));
      if (!/prices/.test(await page.textContent('.ds-vars'))) bad.push('the variables panel does not show prices');
      await page.evaluate(() => window.LR_I150.watch.state.P.act('last'));
      const end = await page.textContent('.iw-end');
      if (!/Your code returned/.test(end) || !/expected answer is/.test(end)) bad.push('the end of the Java run does not compare with the expected answer: ' + end.slice(0, 200));
      if (!/last changed|returned/.test(end)) bad.push('the Java run does not say where the answer came from: ' + end.slice(0, 300));
    }

    // 5. a compile error, then an endless loop
    await page.goto('https://lr.test/#/dsa/150/pair-for-target/solve');
    await page.waitForSelector('#ix-sub', { timeout: 15000 });
    await page.fill('#ix-code', RIGHT.replace('return new int[]{-1, -1};', 'return nothing;'));
    await page.click('#ix-run');
    await page.waitForFunction(() => /Compile error/.test(document.querySelector('#ix-res').textContent), null, { timeout: 60000 })
      .catch(async () => bad.push('a compile error is not shown: ' + (await page.textContent('#ix-res')).slice(0, 200)));
    if (!/line 9/.test(await page.textContent('#ix-res'))) bad.push('the compile error does not name line 9');
    await page.fill('#ix-code', RIGHT.replace('for (int i = 0; i < prices.length; i++) {', 'for (int i = 0; i < prices.length; i *= 1) {'));
    await page.click('#ix-run');
    await page.waitForFunction(() => !document.querySelector('#ix-stop') && /time limit|seconds|stopped/i.test(document.querySelector('#ix-res').textContent), null, { timeout: 60000 })
      .catch(async () => bad.push('an endless loop is not stopped and named: ' + (await page.textContent('#ix-res')).slice(0, 200)));
    await ctx.close();
  } finally {
    await browser.close();
    acc.kill(); run.kill();
  }
  if (errors.length) bad.push('page errors: ' + errors.join(' | '));
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log('Java in Important 150: login needed, a right answer solves it in Java, a wrong one shows expected vs actual, Visualize my code records the learner\'s own Java, compile errors name the line, endless loops stop: all checks pass');
})().catch(e => { console.error(e); process.exit(1); });
