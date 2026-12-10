// Several learners on one browser (audit findings LR-DATA-001, LR-SEC-001, LR-SEC-002). Without Google sign-in,
// each learner has a profile on this device: a name, no password. Learner A adds a profile and uses every learning
// module through the real pages (Python course, DSA, Important 150, System Design, SQL, NoSQL, ML, LLM, Tony, the
// interview room). Then, on the same browser:
//   sign-out    nothing of A's is left in the browser's plain keys;
//   B           a second profile sees none of A's work, on screen (Tony's past conversations) or in storage;
//   switching   A and B switch straight from one to the other and each gets exactly their own work back;
//   two tabs    a tab still showing A after B was opened elsewhere reloads, and cannot write into B's keys;
//   interrupted a switch cut off after parking, or half way through bringing work back, finishes on the next load;
//   full        when the browser refuses to store the parked work, nothing is moved and nothing is lost;
//   guest       a guest who adds a profile can keep their work, or leave it with the guest;
//   migration   an old password profile (SHA-256 hash) loses the hash, keeps its id and work, and opens without one;
//   wording     no password field, no "continue anywhere", and the page says a profile is not a secure account.
const chromium = require('playwright')[process.env.BROWSER || 'chromium'];   // BROWSER=firefox or webkit: the same checks in that engine
const { serve, context, loadAll } = require('./lib/site.cjs');

// keys that belong to the browser itself (LR_KEYS.device in src/js/00b-learner.js), not to a learner
const DEVICE = /^lr\.(users|session|acct|switch|theme|cloud|flash|moved|ai|bak|schema)(\.|$)/;
const TONY_A = 'zebra mnemonic 4417 what is a hash table', TONY_B = 'okapi 9031 what is a linked list';

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const B = site.base, bad = [], errors = [];
  const ctx = await context(browser, { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(String(e)));
  const storage = (p = page) => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
  const who = (p = page) => p.evaluate(() => LR_LEARNER.who() ? LR_LEARNER.who().name : null);
  const addProfile = async (name, keep) => {
    await page.goto(B + '/#/signup'); await page.waitForSelector('#au-name');
    await page.fill('#au-name', name);
    if (keep === false) await page.uncheck('#au-keep');
    await Promise.all([page.waitForNavigation(), page.click('#au-submit')]);
    await page.waitForSelector('#acct-btn');
  };
  const signOut = async () => {
    await page.click('#acct-btn');
    await Promise.all([page.waitForNavigation(), page.click('#acct-out')]);
    await page.waitForSelector('#acct [data-go="signup"]');
  };
  const open = async name => {   // the profile list, as a learner would use it
    await page.goto(B + '/#/login'); await page.waitForSelector('#au-profiles .au-prof');
    await Promise.all([page.waitForNavigation(), page.click(`#au-profiles .au-prof:has-text("${name}")`)]);
    await page.waitForSelector('#acct-btn');
    if (await who() !== name) bad.push(`opening ${name}'s profile shows ${await who()}`);
  };
  const toEnd = async (hash, scope) => {   // open a stepped lesson and jump to its last step (marks it watched)
    await page.goto(B + '/' + hash);
    await page.waitForFunction(sc => [...document.querySelectorAll(sc + ' .lr-steps')].some(e => e.offsetParent && +e.dataset.n > 0), scope, { timeout: 20000 });
    await page.evaluate(sc => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent); const seg = bar.querySelector('.lr-seg');
      seg.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })); }, scope);
    await page.waitForTimeout(400);
  };
  const tony = async text => {
    await page.goto(B + '/#/tony'); await page.waitForSelector('#cx-text');
    await page.fill('#cx-text', text); await page.press('#cx-text', 'Enter'); await page.waitForTimeout(800);
  };
  const seesTony = async secret => {
    await page.goto(B + '/#/tony'); await page.waitForSelector('#cx-text');
    if (await page.isVisible('#tn-hist') && await page.getAttribute('#tn-hist', 'aria-expanded') !== 'true') { await page.click('#tn-hist'); await page.waitForTimeout(300); }
    return page.evaluate(s => document.body.innerText.includes(s), secret);
  };
  const learnerKeys = s => Object.keys(s).filter(k => /^(lr|cs)\./.test(k) && !DEVICE.test(k));

  // ---- wording: a profile is a name on this browser, not a secure account
  await page.goto(B + '/#/signup'); await page.waitForSelector('#au-name');
  const page1 = await page.evaluate(() => ({ text: document.querySelector('#auth').innerText, pw: document.querySelectorAll('#auth input[type=password]').length }));
  if (page1.pw) bad.push('the profile page still asks for a password');
  if (/continue anywhere/i.test(page1.text)) bad.push('the profile page still promises "Continue anywhere"');
  if (!/not a secure account/.test(page1.text) || !/no password/.test(page1.text) || !/this browser only/.test(page1.text)) bad.push('the profile page does not say a profile is not a secure account, has no password and stays in this browser');

  // ---- A uses every module
  await addProfile('Asha');
  await page.click('#acct-btn');
  if (!/Profile on this browser, no password/.test(await page.textContent('#acct-menu'))) bad.push('the account menu does not say this is a profile on this browser');
  await page.keyboard.press('Escape');
  const before = await storage();
  await loadAll(page);   // the split build loads each track on first use; the checks below call several tracks' code
    await page.evaluate(() => { LR_COURSE.map('py'); LR_COURSE.open('py-print'); });
  await page.evaluate(() => LR_COURSE.go(LR_COURSE.trace().length)); await page.waitForTimeout(200);
  await toEnd('#/dsa/learn/binary-search', '#dsa');
  await toEnd('#/sql/learn/select', '#sql');
  await toEnd('#/nosql/quorum', '#nosql');
  await toEnd('#/learnml/bayes', '#learnml');
  await toEnd('#/llms/bpe', '#llms');
  await page.goto(B + '/#/dsa/150/best-trade'); await page.waitForTimeout(800);
  await page.goto(B + '/#/system-design/url-shortener'); await page.waitForTimeout(800);
  await tony(TONY_A);
  await page.goto(B + '/#/interview/py'); await page.waitForTimeout(500);
  const used = await storage();
  const mine = learnerKeys(used).filter(k => used[k] !== before[k]);
  console.log(`learner A wrote ${mine.length} learning keys`);
  for (const m of ['lr.course', 'lr.dsa', 'lr.sql', 'lr.nosql', 'lr.ml', 'lr.llm', 'lr.tony', 'lr.last'])
    if (!mine.some(k => k.startsWith(m))) bad.push(`using the ${m.slice(3)} module wrote nothing under ${m}* (the test did not exercise it)`);
  const aWork = Object.fromEntries(learnerKeys(used).map(k => [k, used[k]]));
  const sameAs = (s, ref) => Object.keys(ref).filter(k => s[k] !== ref[k]);

  // ---- sign-out: nothing of A's left in the plain keys
  await signOut();
  const out = await storage();
  const left = mine.filter(k => out[k] === used[k]);
  if (left.length) bad.push(`after A signs out, ${left.length} of A's keys are still in the browser: ${left.join(', ')}`);
  if (await seesTony(TONY_A)) bad.push("a guest after A's sign-out can see A's Tony conversation");

  // ---- B
  await addProfile('Ben');
  const ben = await storage();
  const seen = mine.filter(k => ben[k] === used[k]);
  if (seen.length) bad.push(`B inherits ${seen.length} of A's keys: ${seen.join(', ')}`);
  if (await seesTony(TONY_A)) bad.push("B can see A's Tony conversation");
  await tony(TONY_B);
  await page.goto(B + '/#/dsa/learn/stack'); await page.waitForTimeout(600);
  const bUsed = await storage();
  const bWork = Object.fromEntries(learnerKeys(bUsed).map(k => [k, bUsed[k]]));

  // ---- switching straight from B to A and back, without signing out
  await page.click('#acct-btn'); await page.click('#acct-switch'); await page.waitForSelector('#au-profiles .au-prof');
  await Promise.all([page.waitForNavigation(), page.click('#au-profiles .au-prof:has-text("Asha")')]); await page.waitForSelector('#acct-btn');
  let s = await storage();
  let lost = sameAs(s, aWork).filter(k => k !== 'lr.last');
  if (lost.length) bad.push(`A switches back from B and ${lost.length} of A's keys are not A's: ${lost.slice(0, 8).join(', ')}`);
  if (await seesTony(TONY_B)) bad.push("A can see B's Tony conversation");
  if (!await seesTony(TONY_A)) bad.push("A's own Tony conversation did not come back");
  await open('Ben');
  s = await storage();
  lost = sameAs(s, bWork).filter(k => k !== 'lr.last');
  if (lost.length) bad.push(`B switches back from A and ${lost.length} of B's keys are not B's: ${lost.slice(0, 8).join(', ')}`);
  if (await seesTony(TONY_A)) bad.push("after switching, B can see A's Tony conversation");

  // ---- two tabs: tab 2 shows Ben; tab 1 switches to Asha; tab 2 must reload to Asha and never write into her keys
  await page.goto(B + '/#/'); await page.waitForSelector('#acct-btn');
  const tab2 = await ctx.newPage(); tab2.on('pageerror', e => errors.push('tab 2: ' + e));
  await tab2.goto(B + '/#/'); await tab2.waitForSelector('#acct-btn');
  if (await who(tab2) !== 'Ben') bad.push('a second tab does not show the profile open in the first');
  await open('Asha');
  await tab2.waitForFunction(() => LR_LEARNER.who() && LR_LEARNER.who().name === 'Asha', null, { timeout: 8000 }).catch(() => bad.push("the other tab still shows Ben after Asha's profile was opened in this tab"));
  // the write guard itself: a page whose learner changed under it keeps its writes in memory only
  const guard = await page.evaluate(() => {
    const real = localStorage.getItem('lr.session');
    localStorage.setItem('lr.session', 'someone-else');   // as another tab would
    LR_LEARNER.set('lr.dsa.guard-probe', 'stale');
    const landed = localStorage.getItem('lr.dsa.guard-probe');
    localStorage.setItem('lr.session', real);
    return landed;
  });
  if (guard !== null) bad.push('a tab whose learner was switched elsewhere still writes into the new learner\'s keys');
  await tab2.close();

  // ---- interrupted switch, cut off after A's work was parked and before B was signed in
  await page.goto(B + '/#/'); await page.waitForSelector('#acct-btn');
  const ids = await page.evaluate(() => Object.fromEntries(LR_LEARNER.profiles().map(p => [p.name, p.id])));
  await page.evaluate(([a, b]) => { localStorage.setItem('lr.switch', JSON.stringify({ from: a, to: b, keep: false })); LR_LEARNER.park(a); }, [ids.Asha, ids.Ben]);
  await page.reload(); await page.waitForSelector('#acct-btn');
  s = await storage();
  if (await who() !== 'Ben' || s['lr.switch']) bad.push(`a switch cut off after parking did not finish on reload (now ${await who()})`);
  lost = sameAs(s, bWork).filter(k => k !== 'lr.last');
  if (lost.length) bad.push(`after an interrupted switch, ${lost.length} of B's keys are wrong: ${lost.slice(0, 8).join(', ')}`);
  // ---- cut off half way through bringing A's work back
  await page.evaluate(([a, b]) => {
    localStorage.setItem('lr.switch', JSON.stringify({ from: b, to: a, keep: false })); LR_LEARNER.park(b);
    localStorage.setItem('lr.session', a);
    const box = JSON.parse(localStorage.getItem('lr.acct.' + a)); Object.keys(box).slice(0, Math.floor(Object.keys(box).length / 2)).forEach(k => localStorage.setItem(k, box[k]));
  }, [ids.Asha, ids.Ben]);
  await page.reload(); await page.waitForSelector('#acct-btn');
  s = await storage();
  lost = sameAs(s, aWork).filter(k => k !== 'lr.last');
  if (await who() !== 'Asha' || s['lr.switch'] || s['lr.acct.' + ids.Asha]) bad.push('a switch cut off while bringing work back did not finish on reload');
  if (lost.length) bad.push(`after a switch cut off half way, ${lost.length} of A's keys are wrong: ${lost.slice(0, 8).join(', ')}`);

  // ---- the browser refuses to store the parked work: nothing moves, nothing is lost
  const full = await page.evaluate(() => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (/^lr\.acct\./.test(k)) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, k, v); };
    window.__restore = () => { Storage.prototype.setItem = real; };
    return null;
  });
  await page.goto(B + '/#/login'); await page.waitForSelector('#au-profiles .au-prof');
  await page.click('#au-profiles .au-prof:has-text("Ben")'); await page.waitForSelector('#au-err:not([hidden])', { timeout: 5000 }).catch(() => bad.push('a switch the browser cannot store shows no message'));
  const errText = await page.textContent('#au-err');
  await page.evaluate(() => { window.__restore(); localStorage.removeItem('lr.switch'); });
  s = await storage();
  lost = sameAs(s, aWork).filter(k => k !== 'lr.last');
  if (!/storage is full/.test(errText)) bad.push(`storage full: the message does not say what happened (${errText})`);
  if (lost.length || await who() !== 'Asha') bad.push(`storage full: ${lost.length} of A's keys changed or the profile changed`);
  void full;

  // ---- guest keeps work when adding a profile, or leaves it with the guest
  await page.reload(); await page.waitForSelector('#acct-btn');
  await signOut();
  await page.evaluate(() => LR_LEARNER.set('lr.dsa.guest-work', 'g1'));
  await addProfile('Cara');
  if (await page.evaluate(() => localStorage.getItem('lr.dsa.guest-work')) !== 'g1') bad.push("a guest who adds a profile and keeps their work does not find it in the profile");
  await signOut();
  await page.evaluate(() => LR_LEARNER.set('lr.dsa.guest-two', 'g2'));
  await addProfile('Dev', false);
  if (await page.evaluate(() => localStorage.getItem('lr.dsa.guest-two')) !== null) bad.push("unticking 'keep' still moves the guest's work into the new profile");
  await signOut();
  if (await page.evaluate(() => localStorage.getItem('lr.dsa.guest-two')) !== 'g2') bad.push("the guest's own work did not come back after signing out");
  if (await page.evaluate(() => localStorage.getItem('lr.dsa.guest-work')) !== null) bad.push("Cara's kept work is still shown to the guest");

  // ---- old password profiles move over: hash and salt go, the profile and its work stay
  const ctx2 = await context(browser, { viewport: { width: 390, height: 844 } });
  const old = await ctx2.newPage(); old.on('pageerror', e => errors.push('migration: ' + e));
  await old.goto(B + '/#/'); await old.waitForSelector('#acct');
  await old.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('lr.users', JSON.stringify({ 'old@example.com': { name: 'Olu', salt: '1-2', hash: 'ab'.repeat(32), created: 1 }, 'kim@example.com': { name: 'Kim', salt: '3-4', hash: 'cd'.repeat(32), created: 2 } }));
    localStorage.setItem('lr.acct.old@example.com', JSON.stringify({ 'lr.dsa.old-lesson': '{"seen":3}', 'lr.tony.chats': '[{"t":"olu chat"}]' }));
    localStorage.setItem('lr.session', 'kim@example.com'); localStorage.setItem('lr.dsa.kim-lesson', 'k');
  });
  await old.reload(); await old.waitForSelector('#acct-btn');
  const users = await old.evaluate(() => JSON.parse(localStorage.getItem('lr.users')));
  if (Object.values(users).some(u => 'hash' in u || 'salt' in u)) bad.push('old profiles still hold a password hash after migration');
  if (Object.keys(users).length !== 2) bad.push('migration lost a profile');
  if (await who(old) !== 'Kim' || await old.evaluate(() => localStorage.getItem('lr.dsa.kim-lesson')) !== 'k') bad.push('the learner signed in before the migration is not still signed in with their work');
  const flash = await old.evaluate(() => document.querySelector('#toast') && document.querySelector('#toast').innerText);
  if (!/no longer use passwords/.test(flash || '')) bad.push(`the migration does not tell the learner passwords are gone (toast: ${flash})`);
  await old.goto(B + '/#/login'); await old.waitForSelector('#au-profiles .au-prof');
  await Promise.all([old.waitForNavigation(), old.click('#au-profiles .au-prof:has-text("Olu")')]); await old.waitForSelector('#acct-btn');
  const o = await storage(old);
  if (o['lr.dsa.old-lesson'] !== '{"seen":3}' || o['lr.dsa.kim-lesson'] !== undefined) bad.push('an old profile opened without a password does not get exactly its own work back');
  if (!o['lr.acct.kim@example.com'] || !JSON.parse(o['lr.acct.kim@example.com'])['lr.dsa.kim-lesson']) bad.push("Kim's work was not parked when Olu's profile was opened");
  await ctx2.close();

  if (errors.length) bad.push('page errors: ' + errors.slice(0, 3).join(' | '));
  await browser.close(); site.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`learners on one browser: ${bad.length} problems`); process.exit(1); }
  console.log(`learners on one browser: A's ${mine.length} learning keys never reach B or a guest; switching, two tabs, interrupted switches, full storage, guest work and old password profiles all keep each learner's work`);
})().catch(e => { console.error(e); process.exit(1); });
