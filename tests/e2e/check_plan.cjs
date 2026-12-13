// Checks My Plan in a real browser:
//   1. onboarding builds a plan from the real lessons and problems,
//   2. tasks land only on study days, never on rest days, and no day is overfilled,
//   3. moving a task (drag and drop, and the keyboard) changes its day,
//   4. missed tasks are offered a catch-up, and "spread" puts them on coming study days,
//   5. finishing a lesson for real marks its task done on its own,
//   6. day, week, month and roadmap views draw without errors.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await require('./lib/site.cjs').openSite(page);
  await page.evaluate(() => { window.LR_PLAN.store = store; });
  const bad = [];
  await page.evaluate(() => { location.hash = '#/plan'; });
  await page.waitForSelector('.pl-setup');
  await page.click('[data-role="job"]'); await page.click('[data-goal="interview"]'); await page.click('#pl-next');
  // "First job" starts with Python and algorithms picked; add system design
  await page.click('[data-topic="sd"]'); await page.click('#pl-next');
  await page.click('[data-level="some"]'); await page.click('#pl-next');
  await page.click('[data-mins="60"]'); await page.click('#pl-next');
  await page.click('[data-day="6"]');   // add Saturday
  await page.click('#pl-next');
  await page.waitForSelector('.pl-road');
  const R = await page.evaluate(() => {
    const X = window.LR_PLAN, P = X.plan, pd = X.pd, out = [];
    const kinds = {}; P.tasks.forEach(t => kinds[t.kind] = (kinds[t.kind] || 0) + 1);
    const per = {};
    P.tasks.forEach(t => { per[t.date] = (per[t.date] || 0) + t.mins; if (!P.days.includes(pd.dow(t.date))) out.push(`${t.title} is on a non-study day ${t.date}`); if (t.date < pd.today()) out.push(`${t.title} is planned in the past`); });
    Object.entries(per).forEach(([d, m]) => { const one = P.tasks.filter(t => t.date === d); if (one.length > 1 && m > P.mins * 1.1) out.push(`${d} has ${m} min, budget ${P.mins}`); });
    if (!kinds.lesson || !kinds.problem || !kinds.sd || !kinds.i150) out.push('missing kinds: ' + JSON.stringify(kinds));
    return { bad: out, n: P.tasks.length, kinds };
  });
  bad.push(...R.bad);

  /* views */
  for (const v of ['day', 'week', 'month', 'road']) { await page.click(`[data-v="${v}"]`); await page.waitForTimeout(80); }

  /* drag a chip to another day in the week view */
  await page.click('[data-v="week"]');
  /* late in the week (on a Sunday the whole week is past or today, and its days may be off) there may be nothing to
     move in this week, or nowhere to move it: then use next week */
  const movable = () => page.evaluate(() => { const T = window.LR_PLAN.pd.today(), cols = [...document.querySelectorAll('.pl-col')].filter(c => c.dataset.drop >= T);
    return cols.length > 1 && [...document.querySelectorAll('.pl-chip')].some(c => window.LR_PLAN.plan.tasks.find(t => t.id === c.dataset.t).kind !== 'daily'); });
  if (!await movable()) { await page.click('#pl-nw'); await page.waitForTimeout(80); }
  /* the first chip that can move (a daily fix belongs to its own day) */
  const id = await page.evaluate(() => [...document.querySelectorAll('.pl-chip')].map(c => c.dataset.t).find(i => window.LR_PLAN.plan.tasks.find(t => t.id === i).kind !== 'daily'));
  const before = await page.evaluate(i => window.LR_PLAN.plan.tasks.find(t => t.id === i).date, id);
  const cols = await page.$$('.pl-col');
  let target = null;
  const today = await page.evaluate(() => window.LR_PLAN.pd.today());
  /* a day that is not in the past (late in the week, the first columns are) */
  for (const c of cols) { const d = await c.getAttribute('data-drop'); if (d !== before && d >= today) { target = d; await page.dragAndDrop(`.pl-chip[data-t="${id}"]`, `.pl-col[data-drop="${d}"]`); break; } }
  const after = await page.evaluate(i => window.LR_PLAN.plan.tasks.find(t => t.id === i).date, id);
  if (after !== target) bad.push(`drag: task stayed on ${after}, expected ${target}`);
  /* keyboard: select, then arrow right */
  await page.focus(`.pl-chip[data-t="${id}"]`); await page.keyboard.press('ArrowRight');
  const kb = await page.evaluate(i => window.LR_PLAN.plan.tasks.find(t => t.id === i).date, id);
  if (kb !== await page.evaluate(([d]) => window.LR_PLAN.pd.add(d, 1), [target])) bad.push(`keyboard move: ${kb}`);

  /* missed tasks: pretend the plan started 10 days ago and nothing was done */
  await page.evaluate(() => { const X = window.LR_PLAN, P = X.plan, pd = X.pd; P.start = pd.add(pd.today(), -10); P.tasks.slice(0, 6).forEach((t, i) => { t.date = pd.add(pd.today(), -1 - i); t.pin = true; }); X.save(); location.hash = '#/plan/week'; location.hash = '#/plan'; });
  await page.click('[data-v="day"]');
  await page.waitForSelector('#pl-spread');
  await page.click('#pl-spread');
  const late = await page.evaluate(() => { const X = window.LR_PLAN; return X.plan.tasks.filter(t => !t.done && t.date < X.pd.today()).length; });
  if (late) bad.push(`after spreading, ${late} tasks are still in the past`);
  if (await page.$('#pl-spread')) bad.push('the catch-up banner is still showing');

  /* real progress: finish the first planned lesson and the plan notices */
  const lid = await page.evaluate(() => { const t = window.LR_PLAN.plan.tasks.find(t => t.kind === 'lesson' && !t.done); window.LR_PLAN.store.set('lr.course.done.' + t.ref, '1'); return t.id; });
  await page.click('[data-v="week"]'); await page.click('[data-v="day"]');
  const auto = await page.evaluate(i => window.LR_PLAN.plan.tasks.find(t => t.id === i), lid);
  if (!auto.done || !auto.auto) bad.push('a finished lesson was not marked done');

  if (errors.length) bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log(`My Plan: ${R.n} tasks planned (${Object.entries(R.kinds).map(([k, v]) => v + ' ' + k).join(', ')}), moves, catch-up and real progress checked`);
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
})();
