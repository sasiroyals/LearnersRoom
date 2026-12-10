// Profiles on this device lose their password, reversibly (Phase 2 A6, LR-SEC-002 closeout). The storage comes from
// the real d0f4f8b build (tests/fixtures/d0f4f8b-storage, written by tools/capture_old_storage.cjs through that
// build's own sign-up and log-out): one old account, two old accounts, an old account plus guest work, and an old
// account whose email is also a Google account (the Google part is in check_accounts.cjs, step 10b). Checks:
//   migrate    no password hash or salt is left anywhere; every profile, its name and its id stay; the learner who
//              was signed in still is, with their work; every other profile opens with exactly its own work;
//   backup     lr.bak.profiles.1 (v 1, names and ids, the session, no hash or salt) and lr.schema = 2 are written once;
//   restore    a lost or unreadable profile list comes back from the backup;
//   rollback   the plain d0f4f8b build cannot open a migrated profile once it is logged out (why the reader exists);
//              d0f4f8b with tools/rollback/d0f4f8b-profile-reader.patch opens it, the first password typed becomes
//              its password again, a wrong one is refused after that, its work comes back, and guest work that this
//              release parked in lr.acct.~guest returns when the profile logs out.
// Old builds: OLD_HTML (default /tmp/wt_audit/index.html) and ROLLBACK_HTML (default /tmp/wt_rollback/index.html);
// the rollback part is skipped with a note when they are not built (see tools/rollback/README.md).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const NEW = 'the split site';   // served from the repository (lib/site.cjs fulfillSite)
const OLD_PATH = process.env.OLD_HTML || '/tmp/wt_audit/index.html';
const RB_PATH = process.env.ROLLBACK_HTML || '/tmp/wt_rollback/index.html';
const FIX = path.join(ROOT, 'tests', 'fixtures', 'd0f4f8b-storage');
const DEVICE = /^lr\.(users|session|acct|switch|theme|cloud|flash|moved|ai|bak|schema)(\.|$)/;
const mineOf = s => Object.fromEntries(Object.entries(s).filter(([k]) => /^(lr|cs)\./.test(k) && !DEVICE.test(k)));
const DEFAULTS = new Set(['cs.lang', 'lr.last']);   // written by the site for whoever is there (the language tab, the last page)
const PW = { 'asha@example.com': 'correct horse 1', 'ravi@example.com': 'battery staple 2', 'ben.k@gmail.com': 'tr0ub4dor 3' };

(async () => {
  const bad = [], notes = [], errors = [];
  const browser = await chromium.launch();
  let html = NEW;
  const ctx0 = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    await ctx.route('https://lr.test/**', r => new URL(r.request().url()).pathname === '/seed'
      ? r.fulfill({ body: '<!doctype html><title>seed</title>', contentType: 'text/html' })
      : html === NEW ? require('./lib/site.cjs').fulfillSite(r) : r.fulfill({ body: html, contentType: 'text/html' }));
    await ctx.route('https://lr.test/config/accounts.json', r => r.fulfill({ status: 403, body: 'no' }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
    return ctx;
  };
  const seed = async (p, s) => { await p.goto('https://lr.test/seed'); await p.evaluate(s => { localStorage.clear(); Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)); }, s); };
  const storage = p => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
  const loaded = async p => { await p.waitForFunction(() => window.LR_LEARNER || window.Auth, null, { timeout: 20000 }); await p.waitForSelector('#acct > *'); };
  const who = p => p.evaluate(() => window.LR_LEARNER.who() ? window.LR_LEARNER.who().name : null);
  const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

  for (const file of fs.readdirSync(FIX).filter(f => f.endsWith('.json')).sort()) {
    const name = file.replace('.json', ''), F = JSON.parse(fs.readFileSync(path.join(FIX, file), 'utf8')), S = F.localStorage;
    const oldUsers = JSON.parse(S['lr.users']), session = S['lr.session'] || '';
    const secrets = Object.values(oldUsers).flatMap(u => [u.hash, u.salt]);
    // each learner's work as d0f4f8b left it: the one signed in in the plain keys, the others in their boxes
    const work = { '': session ? {} : mineOf(S) };
    Object.keys(oldUsers).forEach(id => { work[id] = id === session ? mineOf(S) : JSON.parse(S['lr.acct.' + id] || '{}'); });
    const tag = m => bad.push(`${name}: ${m}`);

    html = NEW;
    const ctx = await ctx0(), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(`${name}: ${e}`));
    await seed(p, S); await p.goto('https://lr.test/'); await loaded(p);
    let st = await storage(p);
    // migrate
    const all = JSON.stringify(st);
    if (/"(hash|salt)\\?"/.test(all) || secrets.some(x => all.includes(x))) tag('a password hash or salt is still in the browser after migration');
    const users = JSON.parse(st['lr.users'] || '{}');
    if (!same(Object.fromEntries(Object.entries(users).map(([k, u]) => [k, u.name + '|' + u.created])), Object.fromEntries(Object.entries(oldUsers).map(([k, u]) => [k, u.name + '|' + u.created])))) tag(`profiles changed: ${st['lr.users']}`);
    if (await who(p) !== (session ? oldUsers[session].name : null)) tag(`signed in as ${await who(p)} after migration, was ${session || 'guest'}`);
    if (!same(mineOf(st), work[session])) tag(`the plain keys after migration are not the work of ${session || 'the guest'}: ${JSON.stringify(mineOf(st))}`);
    // backup
    let bak = null; try { bak = JSON.parse(st['lr.bak.profiles.1']); } catch (e) { }
    if (!bak || bak.v !== 1 || bak.session !== session || !same(Object.fromEntries(Object.entries(bak.users || {}).map(([k, u]) => [k, u.name])), Object.fromEntries(Object.entries(oldUsers).map(([k, u]) => [k, u.name])))) tag(`no usable backup: ${st['lr.bak.profiles.1']}`);
    if (st['lr.schema'] !== '2') tag(`lr.schema is ${st['lr.schema']}, not 2`);
    const at = bak && bak.at;
    await p.reload(); await loaded(p);
    if ((JSON.parse((await storage(p))['lr.bak.profiles.1'] || '{}')).at !== at) tag('the backup is written again on the next load');
    const migrated = await storage(p);
    let parked = null;   // a profile open while guest work waits in lr.acct.~guest (only this release does that)
    // every profile opens with exactly its own work, and the guest gets theirs back
    for (const id of Object.keys(oldUsers)) {
      await p.goto('https://lr.test/#/login'); await p.waitForSelector('#au-profiles .au-prof');
      await Promise.all([p.waitForNavigation(), p.click(`#au-profiles .au-prof:has-text("${oldUsers[id].name}")`)]); await loaded(p);
      if (await who(p) !== oldUsers[id].name) tag(`opening ${oldUsers[id].name} shows ${await who(p)}`);
      const now = await storage(p), mine = mineOf(now);
      if (!parked && Object.keys(work['']).some(k => !DEFAULTS.has(k)) && now['lr.acct.~guest']) parked = now;
      Object.entries(work[id]).forEach(([k, v]) => { if (mine[k] !== v) tag(`${oldUsers[id].name}'s ${k} is ${mine[k]}, was ${v}`); });
      Object.entries(work).forEach(([o, w]) => { if (o !== id) Object.entries(w).forEach(([k, v]) => { if (!(k in work[id]) && !DEFAULTS.has(k) && mine[k] === v) tag(`${oldUsers[id].name} sees ${o || 'the guest'}'s ${k}`); }); });
    }
    await p.click('#acct-btn'); await Promise.all([p.waitForNavigation(), p.click('#acct-out')]); await loaded(p);
    const g = mineOf(await storage(p));
    Object.entries(work['']).forEach(([k, v]) => { if (g[k] !== v) tag(`the guest's ${k} is ${g[k]} after signing out, was ${v}`); });
    // restore
    for (const [how, f] of [['unreadable', () => localStorage.setItem('lr.users', '{"asha@exa')], ['lost', () => localStorage.removeItem('lr.users')]]) {
      await p.evaluate(f); await p.reload(); await loaded(p);
      let back = {}; try { back = JSON.parse((await storage(p))['lr.users'] || '{}'); } catch (e) { back = { unreadable: { name: 'still unreadable' } }; }
      if (!same(Object.fromEntries(Object.entries(back).map(([k, u]) => [k, u.name])), Object.fromEntries(Object.entries(oldUsers).map(([k, u]) => [k, u.name])))) tag(`a ${how} profile list does not come back from the backup: ${JSON.stringify(back)}`);
    }
    await ctx.close();

    // rollback to d0f4f8b, from the storage this release wrote
    if (!fs.existsSync(OLD_PATH) || !fs.existsSync(RB_PATH)) { notes.push(`${name}: rollback skipped, old builds not found`); continue; }
    for (const [build, hp] of [['plain d0f4f8b', OLD_PATH], ['d0f4f8b + rollback reader', RB_PATH]]) {
      html = fs.readFileSync(hp, 'utf8');
      const c = await ctx0(), q = await c.newPage();
      q.on('pageerror', e => errors.push(`${name} ${build}: ${e}`));
      await seed(q, migrated); await q.goto('https://lr.test/'); await q.waitForSelector('#acct > *');
      const oldWho = () => q.evaluate(() => { const s = document.querySelector('#acct-menu .menu-who span'); return document.querySelector('#acct-btn') && s ? s.textContent.trim() : ''; });   // that build keeps Auth inside its bundle
      const logOut = async () => { await q.click('#acct-btn'); await Promise.all([q.waitForNavigation(), q.click('#acct-out')]); await q.waitForSelector('#acct [data-go="login"]'); await q.waitForTimeout(300); await q.waitForSelector('#acct [data-go="login"]'); };
      const logIn = async (id, pw) => {
        await q.goto('https://lr.test/#/login'); await q.waitForSelector('#au-email');
        await q.fill('#au-email', id); await q.fill('#au-pass', pw); await q.click('#au-submit');
        await Promise.race([q.waitForSelector('#acct-btn', { timeout: 8000 }), q.waitForSelector('#au-err:not([hidden])', { timeout: 8000 })]).catch(() => { });
        await q.waitForTimeout(500); await q.waitForSelector('#acct > *');
        return (await oldWho()) === id;
      };
      if ((await oldWho()) !== session) tag(`${build}: signed in as "${await oldWho()}" on rollback, was "${session}"`);
      if (session) await logOut();
      const results = [];
      for (const id of Object.keys(oldUsers)) {
        const first = await logIn(id, PW[id]);
        let worked = first;
        if (first) {
          const mine = mineOf(await storage(q));
          Object.entries(work[id]).forEach(([k, v]) => { if (/^lr\.(notes|dsa)|^cs\./.test(k) && mine[k] !== v) tag(`${build}: ${id}'s ${k} is ${mine[k]} after rolling back, was ${v}`); });
          await logOut();
          const wrong = await logIn(id, 'not the password');
          if (wrong) { tag(`${build}: a wrong password opens ${id} after the first log-in`); await logOut(); }
          worked = await logIn(id, PW[id]);
          if (!worked) tag(`${build}: ${id} does not open again with the password set on its first log-in`);
          await logOut();
        }
        results.push(`${id} ${first ? 'opens' : 'refused'}`);
      }
      // that release gives work done before logging in to whoever logs in next, so the guest's work is in the plain
      // keys or in that profile's box; it must not be gone
      const end = await storage(q), kept = [mineOf(end), ...Object.keys(end).filter(k => /^lr\.acct\./.test(k)).map(k => JSON.parse(end[k]))];
      const lost = Object.entries(work['']).filter(([k, v]) => !DEFAULTS.has(k) && !kept.some(b => b[k] === v)).map(([k]) => k);
      if (lost.length) tag(`${build}: the guest's ${lost.join(', ')} is gone after rolling back`);
      if (build.includes('reader')) {
        if (results.some(r => /refused/.test(r))) tag(`${build}: ${results.join(', ')}`);
      } else if (!results.some(r => /refused/.test(r))) tag(`${build}: expected the plain old build to refuse a migrated profile (the reason for the reader), got ${results.join(', ')}`);
      // guest work this release parked in lr.acct.~guest while a profile was open
      let guestBack = '';
      if (parked) {
        await seed(q, parked); await q.goto('https://lr.test/'); await q.waitForSelector('#acct > *');
        await logOut(); await q.waitForTimeout(800); await q.waitForSelector('#acct > *');
        const g = mineOf(await storage(q)), back = Object.entries(work['']).every(([k, v]) => DEFAULTS.has(k) || g[k] === v);
        guestBack = `; guest work parked by this release ${back ? 'comes back' : 'does not come back'} when the profile logs out`;
        if (build.includes('reader') && !back) tag(`${build}: guest work parked in lr.acct.~guest does not come back: ${JSON.stringify(g)}`);
      }
      notes.push(`${name} / ${build}: ${results.join(', ')}${guestBack}`);
      await c.close();
    }
  }
  await browser.close();
  errors.filter(e => !/Failed to fetch|net::ERR|accounts\.json/.test(e)).forEach(e => bad.push('page error: ' + e));
  notes.forEach(n => console.log('  ' + n));
  if (bad.length) { console.log('FAIL check_profile_migration\n  ' + bad.join('\n  ')); process.exit(1); }
  console.log('ok check_profile_migration: real d0f4f8b storage migrates with a backup, restores, and rolls back with the reader');
})().catch(e => { console.log('FAIL check_profile_migration\n  the check stopped: ' + e.stack); process.exit(1); });
