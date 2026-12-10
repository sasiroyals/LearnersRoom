// Every DSA simulation step agrees with itself (LR2-EDU-001, LR2-EDU-010; owner's Phase 1 requirement 2).
// For every simulation on its default input and 40 seeded random inputs:
//   - each step's tag points at a real line in Python, Java and pseudocode, so the highlighted line exists,
//   - each step has a sentence saying what happened, and its picture renders,
//   - the variables shown are the ones the line could have produced (no NaN, no undefined).
// Then binary search is walked through every case the owner listed, in the real player:
//   bigger, smaller and equal comparisons; lo and hi moves; a target that is not there; a single box (found and not
//   found); the first and last box; empty input refused with a message; step 1 defining lo and hi; every "cross out"
//   step giving the reason for the half that was dropped; and the end of the default run offering the not-found run.
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');

const SEED = `(() => { let s = 20261209; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()`;

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const ctx = await context(browser, { viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(SEED);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(site.base + '/');
  await page.evaluate(() => Promise.all([lrNeed('dsa'), lrNeed('dsa-l'), lrNeed('i150'), lrNeed('i150-p')]));   // the DSA lessons and simulations with every lesson's and problem's text (dsa-l, i150-p: Phase 2B lesson bundles) (test hooks below)
  await page.waitForFunction(() => window.LR_DSA && window.LR_ALGO);
  const bad = [];

  const all = await page.evaluate(() => {
    const out = [], sims = new Set(window.LR_DSA.lessons.flatMap(L => L.sims || []));
    let steps = 0;
    for (const A of window.LR_ALGO.ALGOS) {
      if (!sims.has(A.id)) continue;
      const raws = [Object.fromEntries(A.inputs.map(f => [f.k, f.def])), ...Array.from({ length: A.rand ? 40 : 0 }, () => A.rand())];
      for (const raw of raws) {
        const p = window.LR_ALGO.parse(A, raw); if (p.err) continue;
        let run; try { run = window.LR_ALGO.trace(A, p.I); } catch (e) { out.push(`${A.id}: the trace throws on ${JSON.stringify(raw)}: ${e.message}`); continue; }
        run.steps.forEach((s, i) => {
          steps++;
          if (!A.L[s.tag]) out.push(`${A.id} step ${i + 1}: no Python line for ${s.tag}`);
          if (A.J && !A.J.L[s.tag]) out.push(`${A.id} step ${i + 1}: no Java line for ${s.tag}`);
          if (A.P && !A.P.L[s.tag]) out.push(`${A.id} step ${i + 1}: no pseudocode line for ${s.tag}`);
          if (!String(s.note || '').replace(/<[^>]+>/g, '').trim()) out.push(`${A.id} step ${i + 1}: no sentence for ${s.tag}`);
          if (/undefined|NaN/.test(String(s.note))) out.push(`${A.id} step ${i + 1}: the sentence says "${String(s.note).replace(/<[^>]+>/g, '').slice(0, 80)}"`);
          Object.entries(s.vars).forEach(([k, v]) => { if (v === null && k !== 'mid' || (typeof v === 'number' && Number.isNaN(v))) out.push(`${A.id} step ${i + 1}: variable ${k} is ${v}`); });
          let html = ''; try { html = A.view(s.view); } catch (e) { out.push(`${A.id} step ${i + 1}: the picture throws: ${e.message}`); }
          if (html !== undefined && !String(html).trim()) out.push(`${A.id} step ${i + 1}: the picture is empty`);
        });
      }
    }
    return { out: [...new Set(out)], steps };
  });
  console.log(`${all.steps} steps checked across every DSA simulation`);
  all.out.slice(0, 40).forEach(o => bad.push(o));
  if (all.out.length > 40) bad.push(`... and ${all.out.length - 40} more`);

  // binary search, in the real lesson player
  const NUMS = '2, 5, 8, 12, 16, 23, 38, 56, 72, 91';
  const walk = async raw => page.evaluate(raw => {
    const A = window.LR_ALGO.ALGOS.find(a => a.id === 'binary-search'), L = window.LR_DSA.lessons.find(l => l.id === 'binary-search');
    const p = window.LR_ALGO.parse(A, raw); if (p.err) return { err: p.err };
    const run = window.LR_ALGO.trace(A, p.I);
    return { out: run.out, steps: run.steps.map((s, i) => ({ tag: s.tag, next: run.steps[i + 1] && run.steps[i + 1].tag, note: s.note.replace(/<[^>]+>/g, ''), vars: s.vars, why: window.LR_DSA.whyFor(L, run.steps, i) })) };
  }, raw);
  const cases = [
    ['found in the middle', { nums: NUMS, target: '23' }, '5'],
    ['found at the first box', { nums: NUMS, target: '2' }, '0'],
    ['found at the last box', { nums: NUMS, target: '91' }, '9'],
    ['not found, between values', { nums: NUMS, target: '40' }, '-1'],
    ['not found, below every value', { nums: NUMS, target: '1' }, '-1'],
    ['not found, above every value', { nums: NUMS, target: '99' }, '-1'],
    ['single box, found', { nums: '7', target: '7' }, '0'],
    ['single box, not found', { nums: '7', target: '3' }, '-1'],
  ];
  const seen = { bigger: 0, smaller: 0, equal: 0, right: 0, left: 0, none: 0 };
  for (const [name, raw, want] of cases) {
    const r = await walk(raw);
    if (r.err) { bad.push(`binary search ${name}: refused (${r.err})`); continue; }
    if (r.out !== want) bad.push(`binary search ${name}: returns ${r.out}, expected ${want}`);
    const t = +raw.target, a = raw.nums.split(',').map(Number);
    if (!/lo.*hi.*first and last box still in play/.test(r.steps[0].note)) bad.push(`binary search ${name}: step 1 does not say what lo and hi are`);
    r.steps.forEach((s, i) => {
      const v = s.vars;
      if (s.tag === 'eq') { if (a[v.mid] === t) { seen.equal++; if (s.next !== 'found') bad.push(`binary search ${name} step ${i + 1}: equal but does not return`); } }
      if (s.tag === 'lt') {
        const big = a[v.mid] > t;
        big ? seen.bigger++ : seen.smaller++;
        if (big !== /bigger than/.test(s.note)) bad.push(`binary search ${name} step ${i + 1}: the sentence "${s.note}" does not match ${a[v.mid]} vs ${t}`);
        if (big && (s.next !== 'left' || !/right of mid is bigger/.test(s.why))) bad.push(`binary search ${name} step ${i + 1}: ${a[v.mid]} > ${t} should drop the right half and say why; next ${s.next}, reason "${s.why}"`);
        if (!big && (s.next !== 'right' || !/left of mid is smaller/.test(s.why))) bad.push(`binary search ${name} step ${i + 1}: ${a[v.mid]} < ${t} should drop the left half and say why; next ${s.next}, reason "${s.why}"`);
      }
      if (s.tag === 'right') { seen.right++; const prev = r.steps[i - 1].vars; if (v.lo !== prev.mid + 1) bad.push(`binary search ${name} step ${i + 1}: lo should become mid + 1`); }
      if (s.tag === 'left') { seen.left++; const prev = r.steps[i - 1].vars; if (v.hi !== prev.mid - 1) bad.push(`binary search ${name} step ${i + 1}: hi should become mid - 1`); }
      if (s.tag === 'none') { seen.none++; if (!(v.lo > v.hi)) bad.push(`binary search ${name}: "not found" while lo ${v.lo} <= hi ${v.hi}`); }
      if (s.tag === 'loop' && !(v.lo <= v.hi) && r.steps[i + 1].tag !== 'none') bad.push(`binary search ${name} step ${i + 1}: the loop goes on after lo passed hi`);
    });
    const comps = r.steps.filter(s => s.tag === 'eq').length;
    if (comps > Math.floor(Math.log2(a.length)) + 1) bad.push(`binary search ${name}: ${comps} comparisons, more than log2(n) + 1`);
  }
  Object.entries(seen).forEach(([k, n]) => { if (!n) bad.push(`binary search: no case exercised "${k}"`); });
  const empty = await walk({ nums: '', target: '5' });
  if (!empty.err) bad.push('binary search: empty input should be refused with a message');

  // the end of the default run offers the not-found run, and pressing it shows "not found"
  await page.evaluate(() => { localStorage.removeItem('lr.algo.binary-search'); location.hash = '#/dsa/learn/binary-search'; });
  await page.waitForFunction(() => window.LR_DSA.state.player && window.LR_DSA.state.player.run && window.LR_DSA.state.player.A.id === 'binary-search');
  const endText = await page.evaluate(() => { const P = window.LR_DSA.state.player; P.stop(); P.go(P.run.steps.length - 1, true); const b = document.querySelector('#ds-player .ds-what [data-try]'); return b ? b.textContent : ''; });
  if (!/not in the list/.test(endText)) bad.push(`binary search: the end of the default run does not offer the not-found run (found "${endText}")`);
  else {
    await page.click('#ds-player .ds-what [data-try]');
    const out = await page.evaluate(() => { const P = window.LR_DSA.state.player; return P.run.out; });
    if (out !== '-1') bad.push(`binary search: the offered run returns ${out}, expected -1`);
  }
  await page.screenshot({ path: process.env.SHOTS ? process.env.SHOTS + '/binary-search-not-found.png' : '/tmp/binary-search-not-found.png' });
  if (errors.length) bad.push('page errors: ' + errors.slice(0, 3).join(' | '));

  await browser.close(); site.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`DSA steps: ${bad.length} problems`); process.exit(1); }
  console.log(`DSA steps: every step has its line, sentence and picture; binary search covers ${cases.length} cases (${JSON.stringify(seen)})`);
})().catch(e => { console.error(e); process.exit(1); });
