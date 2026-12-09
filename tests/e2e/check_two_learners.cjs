// Two learners on one browser (audit finding LR-DATA-001). Learner A signs up and uses every learning module
// through the real pages: the Python course, DSA, Important 150, System Design, SQL, NoSQL, ML, LLM, Tony and the
// interview room. A signs out; then learner B signs up on the same browser. Nothing A created may be left in the
// browser after sign-out, B must see none of it (storage or screen, including Tony's past conversations), and A's
// state must come back when A signs in again.
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');

// keys that belong to the browser or the sign-in itself, not to a learner's learning state
const NOT_LEARNING = /^(lr\.(users|acct\..*|theme|auth.*|session.*|flash|cookie.*|consent.*|cx\.live)$)|^theme$/;
const TONY_SECRET = 'zebra mnemonic 4417 what is a hash table';

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const ctx = await context(browser, { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  const B = site.base;
  const storage = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
  const signUp = async (name, email) => {
    await page.goto(B + '/#/signup'); await page.waitForSelector('#au-name');
    await page.fill('#au-name', name); await page.fill('#au-email', email); await page.fill('#au-pass', 'correct horse 1');
    await page.click('#au-submit'); await page.waitForSelector('#acct-btn');
  };
  const logOut = async () => {
    await page.click('#acct-btn');
    await Promise.all([page.waitForNavigation(), page.click('#acct-out')]);
    await page.waitForSelector('#acct [data-go="login"]');
  };
  const logIn = async email => {
    await page.goto(B + '/#/login'); await page.waitForSelector('#au-email');
    await page.fill('#au-email', email); await page.fill('#au-pass', 'correct horse 1');
    await Promise.all([page.waitForNavigation(), page.click('#au-submit')]);
    await page.waitForSelector('#acct-btn');
  };
  const toEnd = async (hash, scope) => {   // open a stepped lesson and jump to its last step (marks it watched)
    await page.goto(B + '/' + hash);
    await page.waitForFunction(sc => [...document.querySelectorAll(sc + ' .lr-steps')].some(e => e.offsetParent && +e.dataset.n > 0), scope, { timeout: 20000 });
    await page.evaluate(sc => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent); const seg = bar.querySelector('.lr-seg');
      seg.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })); }, scope);
    await page.waitForTimeout(400);
  };

  await page.goto(B + '/'); await page.waitForTimeout(300);
  await signUp('Asha', 'asha@example.com');
  const before = await storage();

  // A uses every module
  await page.evaluate(() => { LR_COURSE.map('py'); LR_COURSE.open('py-print'); });
  await page.evaluate(() => LR_COURSE.go(LR_COURSE.trace().length)); await page.waitForTimeout(200);
  await toEnd('#/dsa/learn/binary-search', '#dsa');
  await toEnd('#/sql/learn/select', '#sql');
  await toEnd('#/nosql/quorum', '#nosql');
  await toEnd('#/learnml/bayes', '#learnml');
  await toEnd('#/llms/bpe', '#llms');
  await page.goto(B + '/#/dsa/150/best-trade'); await page.waitForTimeout(800);
  await page.goto(B + '/#/system-design/url-shortener'); await page.waitForTimeout(800);
  await page.goto(B + '/#/tony'); await page.waitForSelector('#cx-text');
  await page.fill('#cx-text', TONY_SECRET); await page.press('#cx-text', 'Enter'); await page.waitForTimeout(800);
  await page.goto(B + '/#/interview/py'); await page.waitForTimeout(500);
  const used = await storage();
  const mine = Object.keys(used).filter(k => !NOT_LEARNING.test(k) && used[k] !== before[k]);
  const modules = ['lr.course', 'lr.dsa', 'lr.sql', 'lr.nosql', 'lr.ml', 'lr.llm', 'lr.tony', 'lr.last'];
  console.log(`learner A wrote ${mine.length} learning keys: ${mine.join(', ')}`);
  const bad = [];
  for (const m of modules) if (!mine.some(k => k.startsWith(m))) bad.push(`using the ${m.slice(3)} module wrote nothing under ${m}* (the test did not exercise it)`);

  await logOut();
  const afterOut = await storage();
  const left = mine.filter(k => afterOut[k] != null && afterOut[k] === used[k]);
  if (left.length) bad.push(`after A signs out, ${left.length} of A's keys are still in the browser: ${left.join(', ')}`);

  await signUp('Ben', 'ben@example.com');
  const ben = await storage();
  const seen = mine.filter(k => ben[k] != null && ben[k] === used[k]);
  if (seen.length) bad.push(`B inherits ${seen.length} of A's keys: ${seen.join(', ')}`);
  await page.goto(B + '/#/tony'); await page.waitForSelector('#cx-text');
  if (await page.locator('#tn-hist').count()) { await page.click('#tn-hist'); await page.waitForTimeout(300); }
  if (await page.evaluate(s => document.body.innerText.includes(s), TONY_SECRET)) bad.push("B can see A's Tony conversation");

  await logOut();
  await logIn('asha@example.com');
  const back = await storage();
  const lost = mine.filter(k => back[k] !== used[k] && !/^lr\.last$/.test(k));
  if (lost.length) bad.push(`A signs in again and ${lost.length} keys did not come back: ${lost.join(', ')}`);
  if (errors.length) bad.push('page errors: ' + errors.slice(0, 3).join(' | '));

  await browser.close(); site.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`two learners: ${bad.length} problems`); process.exit(1); }
  console.log(`two learners: none of A's ${mine.length} learning keys reach B, in every module; A gets them back`);
})().catch(e => { console.error(e); process.exit(1); });
