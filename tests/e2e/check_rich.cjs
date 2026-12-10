// Phase 2 owner ask ("every module more easy to understand, visually beautiful, very very rich"):
// - every chapter list (DSA, SQL, NoSQL, ML, LLM) and the Python/Java course cards show the chapter number on a ring in
//   the subject's colour that fills with the learner's real progress, and turns solid when the chapter is finished;
// - the DSA page has a live binary search beside its title: it really searches (the cell it lands on holds the target),
//   moves on its own, stops on Pause, starts paused under reduced motion, and stops its timer when the learner leaves;
// - nothing of it overflows or overlaps at the six audit viewports, in both themes.
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');
const bad = [];
const SIZES = [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844], [320, 568]];
const SUBJ = { dsa: '#7C3AED', sql: '#0B87C9', nosql: '#15803D', learnml: '#C98A0B', llms: '#DB2777' };
const hex = c => '#' + c.match(/\d+/g).slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase();

(async () => {
  const s = await site.serve();
  const browser = await chromium.launch();

  // 1. rings follow progress: seed one finished chapter and one half chapter per subject, read the rings back
  {
    const ctx = await site.context(browser, { viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    await page.goto(s.base + '/#/dsa');
    await page.waitForFunction(() => typeof DSA_CURRICULUM !== 'undefined', null, { timeout: 30000 });
    const plan = await page.evaluate(async () => {
      await Promise.all(['dsa', 'sql', 'nosql', 'ml', 'llm', 'course'].map(lrNeed));
      const mark = (k, ids) => ids.forEach(id => store.set(k(id), JSON.stringify({ watched: true })));
      const dsaMods = DSA_CURRICULUM.map(m => [...new Set(m.topic.map(t => t.lesson).filter(Boolean))]).filter(x => x.length > 1);
      mark(id => 'lr.dsa.' + id, dsaMods[0]); mark(id => 'lr.dsa.' + id, dsaMods[1].slice(0, 1));
      const sqlLv = SQL_LEVELS.map(l => l.concepts.filter(id => SQL_CONCEPTS[id])).filter(x => x.length > 1);
      mark(id => 'lr.sql.p.' + id, sqlLv[0]); mark(id => 'lr.sql.p.' + id, sqlLv[1].slice(0, 1));
      const first = (T, k) => { const t = T.filter(x => x.lessons.length > 1); mark(k, t[0].lessons); mark(k, t[1].lessons.slice(0, 1)); return [t[0].lessons.length, t[1].lessons.length]; };
      const out = { dsa: [dsaMods[0].length, dsaMods[1].length], sql: [sqlLv[0].length, sqlLv[1].length] };
      out.nosql = first(NQ.tracks, id => 'lr.nosql.' + id);
      out.learnml = first(MLD.tracks, id => 'lr.ml.' + id);
      out.llms = first(LM.tracks, id => 'lr.llm.' + id);
      const ch = COURSE.py.filter(c => c.lessons.length > 1);
      ch[0].lessons.forEach(l => store.set('lr.course.done.' + l.id, '1')); store.set('lr.course.done.' + ch[1].lessons[0].id, '1');
      out.py = [ch[0].lessons.length, ch[1].lessons.length];
      return out;
    }).catch(e => { bad.push('seeding progress: ' + e.message.split('\n')[0]); return null; });
    if (plan) {
      for (const [m, [n0, n1]] of Object.entries(plan)) {
        const hash = m === 'py' ? '#/learn/py' : '#/' + m;
        await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(200);   // leave, so the page draws again
        await page.evaluate(h => { location.hash = h; }, hash);
        await page.waitForFunction(() => !document.body.classList.contains('lr-fetching'), null, { timeout: 30000 }).catch(() => {});
        await page.waitForTimeout(600);
        const rings = await page.evaluate(() => [...document.querySelectorAll('.lr-ring')].filter(e => e.getClientRects().length).map(e => ({
          p: +getComputedStyle(e).getPropertyValue('--p'), full: e.classList.contains('full'), title: e.title, color: getComputedStyle(e).color })));
        if (rings.length < 3) { bad.push(`${hash}: ${rings.length} chapter rings`); continue; }
        if (!rings.some(r => r.full && r.p === 1)) bad.push(`${hash}: the finished chapter (${n0} lessons) has no solid ring: ${JSON.stringify(rings.slice(0, 3))}`);
        if (!rings.some(r => !r.full && Math.abs(r.p - 1 / n1) < 0.002)) bad.push(`${hash}: no ring at 1/${n1}: ${JSON.stringify(rings.slice(0, 3))}`);
        const open = rings.find(r => !r.full);
        if (SUBJ[m] && open && hex(open.color) !== SUBJ[m]) bad.push(`${hash}: ring colour ${hex(open.color)}, want the subject's ${SUBJ[m]}`);
      }
    }
    await ctx.close();
  }

  // 2. the DSA hero really searches, moves, pauses, and stops when the learner leaves
  {
    const ctx = await site.context(browser, { viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    await page.goto(s.base + '/#/dsa');
    await page.waitForSelector('.ds-hero', { timeout: 30000 });
    const read = () => page.evaluate(() => ({ say: document.querySelector('.ds-hero-say').textContent, goal: +document.querySelector('.ds-hero-goal b').textContent,
      mid: (document.querySelector('.ds-hero-row li.mid b, .ds-hero-row li.hit b') || {}).textContent, hit: !!document.querySelector('.ds-hero-row li.hit') }));
    const seen = [];
    for (let i = 0; i < 12; i++) { seen.push(await read()); await page.waitForTimeout(700); }
    if (new Set(seen.map(x => x.say)).size < 3) bad.push('the DSA hero did not move on its own: ' + JSON.stringify(seen.slice(0, 3)));
    const hits = seen.filter(x => x.hit);
    if (!hits.length) bad.push('the DSA hero never found its target in 8 s');
    hits.forEach(x => { if (+x.mid !== x.goal) bad.push(`the DSA hero "found" ${x.mid} while looking for ${x.goal}`); });
    await page.click('.ds-hero-pp');
    const a = await read(); await page.waitForTimeout(2000); const b = await read();
    if (a.say !== b.say) bad.push('the DSA hero kept moving after Pause');
    if (await page.getAttribute('.ds-hero-pp', 'aria-pressed') !== 'true') bad.push('Pause does not report aria-pressed=true');
    await page.click('.ds-hero-pp');
    await page.evaluate(() => { location.hash = '#/sql'; });
    await page.waitForTimeout(1500);
    if (await page.evaluate(() => dsHero.timer !== null)) bad.push('the DSA hero timer still runs after leaving DSA');
    await page.evaluate(() => { location.hash = '#/dsa'; });
    await page.waitForSelector('.ds-hero');
    await page.click('.ds-hero-go');
    await page.waitForTimeout(800);
    if (!/#\/dsa\/learn\/binary-search/.test(page.url())) bad.push('"Watch the lesson" opened ' + page.url());
    await ctx.close();
    const rm = await site.context(browser, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const p2 = await rm.newPage();
    await p2.goto(s.base + '/#/dsa'); await p2.waitForSelector('.ds-hero');
    const x = await p2.textContent('.ds-hero-say'); await p2.waitForTimeout(2000);
    if (x !== await p2.textContent('.ds-hero-say')) bad.push('the DSA hero moves although the learner prefers reduced motion');
    if (await p2.textContent('.ds-hero-pp') !== 'Play') bad.push('under reduced motion the hero should offer Play');
    await rm.close();
  }

  // 3. no overflow, nothing overlapping, at the six sizes in both themes
  for (const theme of ['light', 'dark']) for (const [w, h] of SIZES) {
    const ctx = await site.context(browser, { viewport: { width: w, height: h }, colorScheme: theme });
    const page = await ctx.newPage();
    for (const hash of ['#/dsa', '#/learn/py', '#/sql', '#/learnml']) {
      await page.goto(s.base + '/' + hash);
      await page.waitForFunction(() => !document.body.classList.contains('lr-fetching') && document.querySelector('.lr-ring'), null, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const out = [], over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        if (over > 0) out.push('page scrolls sideways by ' + over + ' px');
        const box = e => e.getBoundingClientRect();
        document.querySelectorAll('.lr-ring').forEach(e => {
          const a = box(e); if (!a.width) return;
          const row = e.closest('.ds-mh, .co-ch-head'); if (!row) return;
          row.querySelectorAll('b, h3').forEach(t => { const c = box(t); if (c.width && a.right > c.left + 1 && a.left < c.right && a.bottom > c.top && a.top < c.bottom) out.push('ring overlaps the title "' + t.textContent.slice(0, 30) + '"'); });
        });
        const hero = document.querySelector('.ds-hero');
        if (hero && hero.getClientRects().length) {
          const H = box(hero); if (H.right > innerWidth + 0.5 || H.left < -0.5) out.push('hero outside the screen');
          document.querySelectorAll('.ds-hero-row li b').forEach(c => { const b = box(c); if (b.width < 14) out.push('hero cell ' + b.width.toFixed(1) + ' px wide'); if (c.scrollWidth > c.clientWidth + 1) out.push('hero number clipped: ' + c.textContent); });
          const title = box(document.querySelector('.ds-head h1')); if (title.right > H.left + 1 && title.bottom > H.top && title.top < H.bottom && title.left < H.right) out.push('hero overlaps the title');
        }
        return [...new Set(out)].slice(0, 4);
      });
      r.forEach(x => bad.push(`${hash} ${w}x${h} ${theme}: ${x}`));
    }
    await ctx.close();
  }

  await browser.close(); s.close();
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
  console.log('rings follow progress in 6 subjects; DSA hero searches, pauses, stops; 6 sizes x 2 themes clean');
})().catch(e => { console.error(e); process.exit(1); });
