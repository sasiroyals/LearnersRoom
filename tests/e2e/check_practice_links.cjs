// Practice problems lead to the right lesson, and the lesson leads back (audit finding LR2-FUNC-002).
// The 119 practice problems were written against the first lesson set (content/python) and kept those ids after the
// course (content/course/py) replaced it, so "Review the lesson" opened the chapter list. Each problem now names the
// lesson to review (review = a course lesson id, or "dsa:<id>"); build.py refuses an id that names no lesson.
//   1. every problem: the button names a real lesson, and clicking it opens exactly that lesson (course or DSA);
//   2. every lesson that a problem reviews: its end (course) or its Takeaways (DSA) offers that problem, and the
//      button opens it in the side editor beside the lesson (Phase 2, owner: lessons stop rerouting to Practice).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { ROOT, serve, context, loadAll } = require('./lib/site.cjs');

const probs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'content', 'problems')).filter(f => f.endsWith('.toml')).sort()) {
  const s = fs.readFileSync(path.join(ROOT, 'content', 'problems', f), 'utf8');
  for (const m of s.matchAll(/^id = "([^"]+)"\nlesson = "[^"]+"\nreview = "([^"]+)"\ntitle = "([^"]+)"/gm)) probs.push({ id: m[1], review: m[2], title: m[3] });
}

(async () => {
  const bad = [];
  if (probs.length !== 119) bad.push(`expected 119 practice problems with a review lesson, found ${probs.length}`);
  const { base, close } = await serve();
  const browser = await chromium.launch();
  const page = await (await context(browser, { viewport: { width: 1440, height: 900 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(base + '/#/practice/py');
  await loadAll(page);   // the walk below opens every track's code directly
  await page.waitForFunction(() => window.LR_WS && window.LR_COURSE && window.LR_DSA);

  // 1. problem -> lesson
  for (const p of probs) {
    await page.evaluate(id => window.LR_WS.open(id), p.id);
    const btn = page.locator('#pd-lesson');
    if (!(await btn.count())) { bad.push(`${p.id}: no "Review the lesson" button`); continue; }
    const label = (await btn.innerText()).replace(/^Review the lesson:\s*/, '').trim();
    await btn.click();
    const got = await page.evaluate(() => {
      const ds = window.LR_DSA.state, co = window.LR_COURSE.state();
      const h1 = document.querySelector(location.hash.startsWith('#/dsa') ? '.ds-lh h1' : '.co-title');
      return { hash: location.hash, ds: ds.tab === 'learn' ? ds.id : null, co: co.view === 'lesson' ? co.id : null, h1: h1 && h1.offsetParent !== null ? h1.textContent.trim() : '' };
    });
    const want = p.review.replace(/^dsa:/, '');
    const opened = p.review.startsWith('dsa:') ? got.ds : got.co;
    if (opened !== want) bad.push(`${p.id}: Review the lesson opened ${JSON.stringify(got)}, wanted ${p.review}`);
    else if (!label || label !== got.h1) bad.push(`${p.id}: button says "${label}" but the lesson is "${got.h1}"`);
  }

  // 2. lesson -> problem
  const byReview = {};
  probs.forEach(p => (byReview[p.review] = byReview[p.review] || []).push(p));
  for (const [rv, ps] of Object.entries(byReview)) {
    const isDsa = rv.startsWith('dsa:');
    const offered = await page.evaluate(([rv, isDsa]) => {
      if (isDsa) {
        window.LR_DSA.open(rv.slice(4), 'takeaways');
        return [...document.querySelectorAll('[data-pprob]')].filter(b => b.offsetParent !== null).map(b => b.dataset.pprob);
      }
      window.LR_COURSE.open(rv);
      window.LR_COURSE.go(window.LR_COURSE.trace().length);
      return [...document.querySelectorAll('#co-endcard [data-pprob]')].filter(b => b.offsetParent !== null).map(b => b.dataset.pprob);
    }, [rv, isDsa]);
    const want = ps.map(p => p.id).sort();
    if (JSON.stringify(offered.slice().sort()) !== JSON.stringify(want)) { bad.push(`${rv}: offers ${JSON.stringify(offered)}, wanted ${JSON.stringify(want)}`); continue; }
    // owner (Phase 2): a lesson's problem opens in the side editor beside the lesson, not in Practice
    const before = await page.evaluate(() => location.hash);
    const first = page.locator(`[data-pprob="${ps[0].id}"]`).first();
    await first.click();
    const got = await page.evaluate(() => ({ at: location.hash, open: !!document.querySelector('#tryit:not([hidden])'), t: (document.querySelector('#ty-t') || {}).textContent, mode: document.body.dataset.mode }));
    if (got.at !== before || !got.open || got.t !== ps[0].title) bad.push(`${rv}: "Solve it here" gave ${JSON.stringify(got)}, wanted the side editor with "${ps[0].title}" and the address to stay ${before}`);
    await page.keyboard.press('Escape');
    if (await page.locator('#tryit:not([hidden])').count()) bad.push(`${rv}: Escape did not close the side editor`);
  }

  // 3. LR2-UX-001: a Python lesson with no problem of its own ends with "Now try it" on its own program
  const own = await page.evaluate(rv => window.LR_COURSE.lessons('py').map(l => l.id).filter(id => !rv.includes(id)), Object.keys(byReview));
  for (const id of own) {
    const got = await page.evaluate(id => {
      window.LR_COURSE.open(id);
      window.LR_COURSE.go(window.LR_COURSE.trace().length);
      const b = document.querySelector('#co-endcard #co-tryown');
      if (!b || b.offsetParent === null) return null;
      b.click();
      return { open: !!document.querySelector('#tryit:not([hidden])'), t: (document.querySelector('#ty-t') || {}).textContent, code: (document.querySelector('#ty-code') || {}).value || '' };
    }, id);
    if (!got || !got.open || !got.code.trim()) bad.push(`${id}: no working "Now try it" on its own program: ${JSON.stringify(got)}`);
    await page.keyboard.press('Escape');
  }
  console.log(`checked ${own.length} Python lessons without a problem`);

  if (errs.length) bad.push('page errors: ' + errs.slice(0, 3).join(' | '));
  await browser.close(); close();
  console.log(`checked ${probs.length} problems and ${Object.keys(byReview).length} lessons`);
  if (bad.length) { console.log(bad.length + ' problem(s):\n  ' + bad.slice(0, 40).join('\n  ')); process.exit(1); }
  console.log('check_practice_links: OK');
})();
