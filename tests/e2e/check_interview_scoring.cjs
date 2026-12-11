// Scripted mock interviews (audit finding LR-FUNC-003). The Python and Java mock interviews are answered in eight
// ways through the real interview room and scored by the page's own rules. Readiness must follow what was right, not
// how much was said:
//   filler      the same content-free sentence for every question and follow-up        -> "Not ready yet"
//   echo        the question read back as the answer                                   -> "Not ready yet"
//   idk         "I don't know." every time (the empty answer)                          -> "Not ready yet"
//   irrelevant  the model answer of a different bank question                           -> "Not ready yet"
//   longwrong   the question's known wrong idea (its trap), padded to a long answer      -> "Not ready yet"
//   partial     the first half of the key points, then "I'm not sure" on the follow-up  -> "Almost ready" or "Needs practice"
//   concise     the key points only, tersely                                            -> "Interview ready"
//   model       each question's own model answer, then the missed points               -> "Interview ready"
//   stuffing    the key terms of every point as a bare comma list (Phase 2 A2)          -> "Not ready yet"
//   contradict  every key point stated as its opposite ("It is not true that ...")      -> "Not ready yet" or "Needs practice"
// Also: one answer then Finish -> "Not enough evidence"; Finish with no answer -> no report; a report saved with the
// old hire/no-hire words is listed with its readiness label; a long wrong answer never scores higher on relevance than
// a short correct one.
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');

const FILLER = 'I think this is a really interesting question and there are many different ways to look at it, and in practice ' +
  'it really depends on the situation, the team and the requirements, so I would weigh the trade-offs carefully before deciding.';
const SEED = `(() => { let s = 42; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()`;

const WANT = { filler: ['Not ready yet'], echo: ['Not ready yet'], idk: ['Not ready yet'], irrelevant: ['Not ready yet'], longwrong: ['Not ready yet'],
  partial: ['Almost ready', 'Needs practice'], concise: ['Interview ready'], model: ['Interview ready'], thin: ['Not enough evidence'],
  stuffing: ['Not ready yet'], contradict: ['Not ready yet', 'Needs practice'] };
// the nouns and adjectives of the points, without the joining words and verbs a term list would not have
const TERM_SKIP = new Set('only each every instead with from into that this when than then them they their what which while where must does have uses calls gives shows returns follows compares versus'.split(' '));
const termsOf = q => [...new Set(q.points.join(' ').toLowerCase().match(/[a-z0-9_()=.]+/g).filter(w => w.length > 3 && !TERM_SKIP.has(w)))].join(', ');
const opposite = q => q.points.map(p => 'It is not true that ' + p.replace(/,/g, ' and').replace(/^./, c => c.toLowerCase())).join('. ') + '.';
const trapOf = q => (q.trap || '').replace(/^Saying\s+(that\s+)?/i, '');

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const bad = [], rel = {};
  for (const topic of ['py', 'java']) {
    for (const style of Object.keys(WANT)) {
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
      const bank = await page.evaluate(k => window.LR_IQ.data.find(t => t.key === k).q.map(q => ({ id: q.id, answer: q.answer, points: q.points, trap: q.trap })), topic);
      let last = await ai(), answers = 0, lastQ = -1;
      for (let turn = 0; turn < 16 && !/Finish/.test(last); turn++) {
        const L = await live(), qi = bank.findIndex(x => x.id === L.qs[L.qi]), q = bank[qi], first = L.qi !== lastQ;
        const half = q.points.slice(0, Math.ceil(q.points.length / 2));
        let other = qi; do other = (other + 7) % bank.length; while (L.qs.includes(bank[other].id));
        const text = {
          filler: FILLER,
          echo: 'Good question. ' + last.replace(/\*\*[^*]*\*\*/g, '').replace(/[`*]/g, '').trim(),
          idk: "I don't know.",
          irrelevant: bank[other].answer,
          longwrong: `${trapOf(q)} ${FILLER} To be clear, ${trapOf(q).charAt(0).toLowerCase() + trapOf(q).slice(1)}`,
          partial: first ? half.join('. ') + '.' : "I'm not sure.",
          concise: first ? q.points.join('. ') + '.' : q.points.join('. ') + '.',
          model: first ? q.answer : q.points.join('. ') + '.',
          thin: q.answer,
          stuffing: termsOf(q),
          contradict: opposite(q),
        }[style];
        lastQ = L.qi;
        last = await say(text); answers++;
        if (style === 'thin') break;
      }
      await page.click('#cx-finish'); await page.waitForSelector('.cx-rep');
      const R = await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('lr.coach.iv')); return a[a.length - 1]; });
      const shown = await page.textContent('.cx-verdict');
      const dims = R.dims.map(d => `${d.name} ${d.score}`).join(', ');
      console.log(`${topic} ${style.padEnd(10)} ${String(answers).padStart(2)} answers -> ${R.verdict.padEnd(19)} (${dims})`);
      if (!WANT[style].includes(R.verdict)) bad.push(`${topic} ${style}: "${R.verdict}", expected ${WANT[style].join(' or ')} (${dims})`);
      if (!/not a hiring decision/i.test(shown)) bad.push(`${topic} ${style}: the report does not say it is practice, not a hiring decision`);
      if (/\bhire\b/i.test(shown.replace(/hiring decision/i, ''))) bad.push(`${topic} ${style}: the report still shows a hire/no-hire label: ${shown}`);
      if (!['thin', 'model', 'concise', 'partial', 'stuffing', 'contradict'].includes(style) && answers < 10) bad.push(`${topic} ${style}: only ${answers} answers were given (5 questions and 5 follow-ups expected)`);
      const r = R.dims.find(d => d.name === 'Relevance and clarity'); rel[topic + style] = r ? r.score : -1;
      if (errors.length) bad.push(`${topic} ${style}: page errors ` + errors.slice(0, 2).join(' | '));
      await ctx.close();
    }
    if (!(rel[topic + 'longwrong'] < rel[topic + 'concise'])) bad.push(`${topic}: a long wrong answer scored ${rel[topic + 'longwrong']} on relevance, a short correct one ${rel[topic + 'concise']}`);
  }

  /* finishing with nothing said gives no report; an old report is listed with its readiness label */
  {
    const ctx = await context(browser, { viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(site.base + '/#/interview/py/mock');
    await page.waitForSelector('#cx-start'); await page.click('#cx-start');
    await page.waitForSelector('.cx-m.ai:has-text("Question 1 of")');
    await page.click('#cx-finish'); await page.waitForTimeout(300);
    const n = await page.evaluate(() => (JSON.parse(localStorage.getItem('lr.coach.iv') || '[]')).length);
    if (n) bad.push('finishing with no answers saved a report');
    await page.evaluate(() => localStorage.setItem('lr.coach.iv', JSON.stringify([{ id: 'old1', at: Date.now() - 864e5, kind: 'python', ref: '', title: 'Python interview', level: 'Junior', mins: 20, secs: 600, method: 'rules',
      verdict: 'No hire', dims: [{ name: 'Communication', score: 4, evidence: 'old' }], strengths: [], improve: [], next: [], summary: 'old', transcript: [] }])));
    await page.reload(); await page.waitForSelector('.cx-pi');
    const label = await page.textContent('.cx-pi .cx-vd');
    if (label.trim() !== 'Not ready yet') bad.push(`an old "No hire" report is listed as "${label.trim()}", expected "Not ready yet"`);
    await ctx.close();
  }

  /* short correct answers in a learner's own words (not the bank's wording) still earn their key points */
  {
    const OWN = [
      [
      "pyq-list-tuple",
      "Lists can change after creation, tuples can't. Use a tuple for a fixed record like coordinates and a list for a growing collection. Since a tuple of hashable items is hashable you can use it as a dict key. You can also unpack a tuple into variables: x, y = point."
      ],
      [
      "pyq-mutable-default",
      "It prints ['open', 'save'] because the default is evaluated once when the function is defined, so both calls share one list object. Use None as a sentinel and create a new list inside. Immutable defaults like 0 or a string are fine."
      ],
      [
      "jq-static",
      "A static field has one copy shared by the whole class, not one per object. A static method is called on the class itself, and there is no this inside it, so it can't touch instance fields. Good for utility helpers and constants."
      ],
      [
      "jq-pass-by-value",
      "Java always passes by value. For an object, the value that gets copied is the reference, so if the method mutates the object through it the caller sees the change, but reassigning the parameter to a new object doesn't affect the caller's variable."
      ],
      [
      "pyq-copy",
      "A shallow copy makes a new outer container but the items inside are shared with the original. Slicing, list() and .copy() are all shallow. copy.deepcopy copies the nested objects too, so changes don't leak, but it is slower, uses more memory and it copes with cycles."
      ],
      [
      "jq-ctor-chain",
      "The first line of a constructor is this() or super(); if you write neither the compiler inserts super(). So the parent constructor body runs first, then the child's. If the parent has no no-arg constructor you get a compile error unless you call super with arguments."
      ]
      ];
    const ctx = await context(browser, {}); const page = await ctx.newPage();
    await page.goto(site.base + '/#/interview'); await page.waitForFunction(() => window.LR_IQ); await page.evaluate(() => lrNeed('mock'));   // the scorer arrives with the mock interview
    const res = await page.evaluate(P => P.map(([id, t]) => { const q = window.LR_IQ.data.flatMap(x => x.q).find(x => x.id === id), J = window.LR_COACH.judge(id, t, q.q);
      return [id, J.cov.filter(Boolean).length, q.points.length, J.trap]; }), OWN);
    res.forEach(([id, n, of, trap]) => { console.log(`own words ${id}: ${n} of ${of} key points`); if (n / of < .75 || trap) bad.push(`own-words answer to ${id} earned only ${n} of ${of} key points${trap ? ' and was marked a mistake' : ''}`); });
    await ctx.close();
  }

  /* Phase 2 A2: 32 correct answers in a learner's own words (Python, Java, DSA, System Design), keyword lists and
     contradictions (tests/interview/). Own-words answers must never be marked as a mistake, a list or a contradiction,
     and never earn fewer points than when the set was written (own_words_floor.json); lists earn nothing; the audit's
     contradiction "binary search is not O(log n)" does not earn O(log n), and the set as a whole earns at most 7 of 35. */
  {
    const OWN = require('../interview/own_words.json').answers, ADV = require('../interview/adversarial.json'), FLOOR = require('../interview/own_words_floor.json').floor;
    const ctx = await context(browser, {}); const page = await ctx.newPage();
    await page.goto(site.base + '/#/interview'); await page.waitForFunction(() => window.LR_IQ); await page.evaluate(() => lrNeed('mock'));   // the scorer arrives with the mock interview
    const judge = list => page.evaluate(L => L.map(([id, t]) => { const q = window.LR_IQ.data.flatMap(x => x.q).find(x => x.id === id), J = window.LR_COACH.judge(id, t, q.q);
      return { id, n: J.cov.filter(Boolean).length, of: q.points.length, trap: J.trap, list: J.list, contra: J.contra.length, missed: q.points.filter((_, i) => !J.cov[i]), earned: q.points.filter((_, i) => J.cov[i]) }; }), list);
    const own = await judge(OWN), stuff = await judge(ADV.stuffing), contra = await judge(ADV.contradiction);
    const sum = a => a.reduce((s, x) => s + x.n, 0), of = a => a.reduce((s, x) => s + x.of, 0);
    console.log(`own words (32): ${sum(own)} of ${of(own)} key points; ${own.filter(x => x.n < x.of).length} answers marked down`);
    own.filter(x => x.n < x.of).forEach(x => console.log(`  ${x.id}: ${x.n} of ${x.of}; missed: ${x.missed.join(' | ')}`));
    own.forEach(x => { if (x.trap || x.list || x.contra) bad.push(`own-words answer to ${x.id} was marked ${x.trap ? 'a known mistake' : x.list ? 'a list of terms' : 'a contradiction'}`);
      if (x.n < FLOOR[x.id]) bad.push(`own-words answer to ${x.id} earned ${x.n} key points, fewer than the recorded ${FLOOR[x.id]}`); });
    // Phase 2B step 8: "could not judge". A point the answer only partly words is reported as not judged, never earned;
    // a list of terms gets no such benefit of the doubt; the Interview section's check shows the three groups.
    const un = await page.evaluate(L => L.map(([id, t]) => { const q = window.LR_IQ.data.flatMap(x => x.q).find(x => x.id === id), J = window.LR_COACH.judge(id, t, q.q);
      return { id, un: J.unsure, bad: J.unsure.filter(i => J.cov[i]).length }; }), OWN.concat(ADV.stuffing));
    const unOwn = un.slice(0, OWN.length).reduce((a, x) => a + x.un.length, 0), unList = un.slice(OWN.length).reduce((a, x) => a + x.un.length, 0);
    console.log(`could not judge: ${unOwn} key points in the own-words answers; ${unList} in keyword lists`);
    if (un.some(x => x.bad)) bad.push('a point was both earned and "could not judge"');
    if (unList) bad.push('a keyword list got "could not judge" points: ' + unList);
    if (!unOwn) bad.push('no own-words answer had a point it could not judge (the state is never used)');
    console.log(`keyword lists: ${sum(stuff)} of ${of(stuff)} key points; contradictions: ${sum(contra)} of ${of(contra)}`);
    stuff.filter(x => x.n || !x.list).forEach(x => bad.push(`a bare list of terms for ${x.id} earned ${x.n} key points`));
    if (sum(contra) > 7) bad.push(`contradictions earned ${sum(contra)} key points (at most 7)`);
    const bs = contra.find(x => x.id === 'dq-binary-search');
    if (bs.earned.includes('O(log n)')) bad.push('"binary search is not O(log n), it is O(n)" still earns the O(log n) point');
    // Phase 3: one wrong detail costs that point, and only that point (tests/interview/adversarial.json wrong_detail)
    const wd = await page.evaluate(L => L.map(([id, t, no, yes]) => { const J = window.LR_COACH.judge(id, t); return { id, no: J.cov[no], miss: yes.filter(i => !J.cov[i]) }; }), ADV.wrong_detail);
    wd.forEach(x => { if (x.no) bad.push(`${x.id}: a point stated with a wrong detail still earned credit`); if (x.miss.length) bad.push(`${x.id}: right points lost next to a wrong detail: ${x.miss.join(',')}`); });
    if (wd.length < 5) bad.push('the wrong-detail cases are missing');
    console.log(`wrong details: ${wd.filter(x => !x.no).length} of ${wd.length} cost their point`);
    await ctx.close();
  }

  await browser.close(); site.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`interview scoring: ${bad.length} problems`); process.exit(1); }
  console.log('interview scoring: readiness follows correctness for all 11 answer styles in Python and Java; lists and contradictions earn no credit; old reports keep a readiness label');
})().catch(e => { console.error(e); process.exit(1); });
