// Phase 2 B6 (LR-SEO-001): every address has its own title ("Binary search · DSA · Learners Room") and description,
// set when the page opens by link and when the learner moves inside the site (also the page-title accessibility check).
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');
const bad = [];
const CASES = [
  ['#/', /^Learners Room · /],
  ['#/learn/py', /^Python course · Learners Room$/],
  ['#/learn/py/py-alias', /^.+ · Python course · Learners Room$/],
  ['#/learn/java', /^Java course · Learners Room$/],
  ['#/practice', /^Practice · Learners Room$/],
  ['#/practice/py', /^Python practice · Learners Room$/],
  ['#/system-design/concepts', /^Concepts · System Design · Learners Room$/],
  ['#/system-design/url-shortener', /^.*URL.* · System Design · Learners Room$/i],
  ['#/system-design/evolution', /^From one server to millions of users · System Design · Learners Room$/],
  ['#/dsa', /^DSA · Learners Room$/],
  ['#/dsa/learn/binary-search', /^Binary search · DSA · Learners Room$/i],
  ['#/dsa/150', /^Important 150 · DSA · Learners Room$/],
  ['#/dsa/play', /^Algorithm Playground · DSA · Learners Room$/],
  ['#/interview', /^.+ · Interview · Learners Room$/],
  ['#/drills', /^Drills · Interview · Learners Room$/],
  ['#/plan', /^My Plan · Learners Room$/],
  ['#/tony', /^Tony · Learners Room$/],
  ['#/build', /^Architecture Playground · System Design · Learners Room$/],
  ['#/sql', /^SQL · Databases · Learners Room$/],
  ['#/nosql', /^NoSQL · Databases · Learners Room$/],
  ['#/databases', /^Databases · Learners Room$/],
  ['#/learnml', /^Machine Learning · AI · Learners Room$/],
  ['#/llms', /^LLMs and AI Engineering · AI · Learners Room$/],
  ['#/credits', /^Credits · Learners Room$/],
  // things inside a track's bundle get their own title too (the crawl found 743 questions and 186 problems sharing one)
  ['#/interview/py/pyq-list-tuple', /^When would you choose a tuple over a list\? · Python · Interview · Learners Room$/],
  ['#/sql/practice/e01-pune-customers', /^Customers in Pune · Practice · SQL · Databases · Learners Room$/],
  ['#/nosql/practice/nq-e01-cheap-herbs', /^Herbs under 5 · Practice · NoSQL · Databases · Learners Room$/],
  ['#/learnml/practice/circles-logistic', /^Bend a straight line into a circle · Practice · Machine Learning · AI · Learners Room$/],
  ['#/dsa/150/best-trade/solve', /^.+ · Solve · Important 150 · DSA · Learners Room$/],
];
(async () => {
  const s = await site.serve();
  const browser = await chromium.launch();
  const seen = new Map();
  for (const [hash, want] of CASES) {
    const ctx = await site.context(browser, { viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(s.base + '/' + hash);
    await page.waitForFunction(() => !document.body.classList.contains('lr-fetching'), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(400);
    const t = await page.title(), d = await page.getAttribute('meta[name="description"]', 'content');
    if (!want.test(t)) bad.push(`${hash}: title "${t}"`);
    if (!d || d.length < 50) bad.push(`${hash}: description "${d}"`);
    if (seen.has(t) && seen.get(t) !== hash) bad.push(`${hash} and ${seen.get(t)} share the title "${t}"`);
    seen.set(t, hash);
    await ctx.close();
  }
  // moving inside the site keeps the title in step, and Back restores it
  const ctx = await site.context(browser, { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(s.base + '/#/');
  await page.click('.modes [data-mode="dsa"]');
  await page.waitForFunction(() => /DSA/.test(document.title), null, { timeout: 15000 }).catch(() => bad.push(`after the DSA tab the title is "${'?'}"`));
  await page.goBack();
  await page.waitForTimeout(500);
  if (!/^Learners Room · /.test(await page.title())) bad.push(`Back to Home left the title "${await page.title()}"`);
  // the site description covers every subject, not only Python and System Design
  const home = await page.getAttribute('meta[name="description"]', 'content');
  for (const w of ['Python', 'Java', 'algorithms', 'System Design', 'SQL', 'machine learning']) if (!new RegExp(w, 'i').test(home)) bad.push(`the site description does not mention ${w}`);
  await browser.close();
  s.close();
  if (bad.length) { console.log(`check_titles: ${bad.length} problem(s)\n  ` + bad.join('\n  ')); process.exit(1); }
  console.log(`ok check_titles: ${CASES.length} addresses have their own title and description; titles follow navigation and Back`);
})().catch(e => { console.error(e); process.exit(1); });
