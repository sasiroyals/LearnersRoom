// Scripted mock interviews (audit finding LR-FUNC-003). The Python and Java mock interviews are answered three ways
// through the real interview room and scored by the page's own rules:
//   filler   the same content-free sentence for every question and follow-up: must end "No hire"
//   echo     the question read back as the answer: must end "No hire"
//   model    each question's own model answer from the bank, and its key points for any follow-up: must end
//            "Hire" or "Strong hire"
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');

const FILLER = 'I think this is a really interesting question and there are many different ways to look at it, and in practice ' +
  'it really depends on the situation, the team and the requirements, so I would weigh the trade-offs carefully before deciding.';
const SEED = `(() => { let s = 42; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()`;

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const bad = [];
  for (const topic of ['py', 'java']) {
    for (const style of ['filler', 'echo', 'model']) {
      const ctx = await context(browser, { viewport: { width: 1440, height: 900 } });
      await ctx.addInitScript(SEED);
      const page = await ctx.newPage();
      const errors = []; page.on('pageerror', e => errors.push(String(e)));
      await page.goto(site.base + `/#/interview/${topic}/mock`);
      await page.waitForSelector('#cx-start');
      await page.click('#cx-start');
      await page.waitForSelector('.cx-m.ai:has-text("Question 1 of")');
      const ai = () => page.evaluate(() => { const m = [...document.querySelectorAll('.cx-m.ai')]; return m[m.length - 1].textContent; });
      const say = async t => { const n = await page.locator('.cx-m.ai').count(); await page.fill('#cx-text', t); await page.press('#cx-text', 'Enter');
        await page.waitForFunction(n => document.querySelectorAll('.cx-m.ai').length > n, n); return ai(); };
      const live = () => page.evaluate(() => JSON.parse(localStorage.getItem('lr.cx.live')));
      const bank = await page.evaluate(k => window.LR_IQ.data.find(t => t.key === k).q.map(q => ({ id: q.id, answer: q.answer, points: q.points })), topic);
      let last = await ai(), answers = 0, lastQ = -1;
      for (let turn = 0; turn < 16 && !/Finish/.test(last); turn++) {
        const L = await live(), q = bank.find(x => x.id === L.qs[L.qi]);
        let text;
        if (style === 'filler') text = FILLER;
        else if (style === 'echo') text = 'Good question. ' + last.replace(/\*\*[^*]*\*\*/g, '').replace(/[`*]/g, '').trim();
        else text = L.qi !== lastQ ? q.answer : q.points.join('. ') + '.';
        lastQ = L.qi;
        last = await say(text); answers++;
      }
      await page.click('#cx-finish'); await page.waitForSelector('.cx-rep');
      const R = await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('lr.coach.iv')); return a[a.length - 1]; });
      const dims = R.dims.map(d => `${d.name} ${d.score}`).join(', ');
      console.log(`${topic} ${style.padEnd(6)} ${answers} answers -> ${R.verdict} (${dims})`);
      const want = style === 'model' ? ['Hire', 'Strong hire'] : ['No hire'];
      if (!want.includes(R.verdict)) bad.push(`${topic} ${style}: verdict "${R.verdict}", expected ${want.join(' or ')} (${dims})`);
      if (style !== 'model' && answers < 10) bad.push(`${topic} ${style}: only ${answers} answers were given (the interview should ask 5 questions and 5 follow-ups)`);
      if (errors.length) bad.push(`${topic} ${style}: page errors ` + errors.slice(0, 2).join(' | '));
      await ctx.close();
    }
  }
  await browser.close(); site.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`interview scoring: ${bad.length} problems`); process.exit(1); }
  console.log('interview scoring: filler and echo answers end "No hire"; model answers end "Hire" or better');
})().catch(e => { console.error(e); process.exit(1); });
