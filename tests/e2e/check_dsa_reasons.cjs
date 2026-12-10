// Explanation-mismatch scan for DSA lessons (audit finding LR2-EDU-001).
// A step's "Why" reason must belong to the branch the step actually took. Every simulation of every DSA lesson is
// traced on its default input and on 80 seeded random inputs; a step is a branch point when the same code line is
// followed by different lines in different runs (lt -> right in one run, lt -> left in another). At a branch point:
//   - reasons that differ by outcome pass (they were written per branch),
//   - one reason shown for every outcome passes only if it was reviewed as true for every branch and recorded in
//     tests/dsa/why_reviewed.json with its exact text (edit the text and it must be reviewed again).
// It also checks the two cases the audit found in the real player: binary search "too big" steps must give a
// right-half reason, and two pointers "too big" steps must not give the "too small" reason.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { serve, context } = require('./lib/site.cjs');

const REVIEWED = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'dsa', 'why_reviewed.json'), 'utf8'));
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

  const scan = await page.evaluate(() => {
    // the reason the player shows at step i (LR_DSA.whyFor once reasons can depend on the outcome)
    const whyFor = (L, S, i) => (window.LR_DSA.whyFor ? window.LR_DSA.whyFor(L, S, i) : (L.why && L.why[S[i].tag])) || '';
    const points = [];
    let steps = 0;
    for (const L of window.LR_DSA.lessons) {
      if (!L.why) continue;
      for (const sid of L.sims || []) {
        const A = window.LR_ALGO.ALGOS.find(a => a.id === sid); if (!A) continue;
        const raws = [Object.fromEntries(A.inputs.map(f => [f.k, f.def])), ...(L.tries || []).map(t => t.set || t), ...Array.from({ length: A.rand ? 80 : 0 }, () => A.rand())];
        const by = {};   // tag -> outcome (next tag) -> set of reasons shown
        for (const raw of raws) {
          const p = window.LR_ALGO.parse(A, raw); if (p.err) continue;
          let run; try { run = window.LR_ALGO.trace(A, p.I); } catch (e) { continue; }
          run.steps.forEach((s, i) => {
            steps++;
            const w = whyFor(L, run.steps, i); if (!w) return;
            const nx = run.steps[i + 1] ? run.steps[i + 1].tag : 'end';
            ((by[s.tag] = by[s.tag] || {})[nx] = by[s.tag][nx] || new Set()).add(w);
          });
        }
        for (const [tag, outs] of Object.entries(by)) {
          const keys = Object.keys(outs); if (keys.length < 2) continue;
          // a reason shown after more than one outcome is outcome-blind
          const seen = {};
          for (const k of keys) for (const w of outs[k]) (seen[w] = seen[w] || []).push(k);
          for (const [w, ks] of Object.entries(seen)) if (ks.length > 1) points.push({ lesson: L.id, sim: sid, tag, outcomes: ks, why: w });
        }
      }
    }
    return { points, steps };
  });
  const unreviewed = scan.points.filter(p => REVIEWED[`${p.lesson}/${p.sim}/${p.tag}`] !== p.why);
  console.log(`${scan.steps} traced steps; ${scan.points.length} reasons shown for more than one outcome; ${unreviewed.length} not reviewed as true for every outcome`);
  unreviewed.slice(0, 400).forEach(p => console.log(`  ${p.lesson}/${p.sim} [${p.tag}] after ${p.outcomes.join(' | ')}: ${p.why}`));
  if (unreviewed.length) bad.push(`${unreviewed.length} branch-point reasons are neither written per outcome nor reviewed (tests/dsa/why_reviewed.json)`);
  for (const k of Object.keys(REVIEWED)) if (!scan.points.some(p => `${p.lesson}/${p.sim}/${p.tag}` === k)) bad.push(`why_reviewed.json lists ${k}, which is no longer a shared reason at a branch point`);

  // the two cases from the audit, read from the real player
  const walk = async id => {
    await page.evaluate(id => { location.hash = '#/dsa/learn/' + id; }, id);
    await page.waitForFunction(() => window.LR_DSA.state.player && window.LR_DSA.state.player.run);
    return page.evaluate(() => {
      const P = window.LR_DSA.state.player; P.stop && P.stop();
      const S = P.run.steps, out = [];
      for (let i = 0; i < S.length; i++) { P.go(i, true); const wy = document.querySelector('#ds-player .ds-why');
        out.push({ tag: S[i].tag, next: S[i + 1] && S[i + 1].tag, note: document.querySelector('#ds-player .ds-what').textContent, why: wy && !wy.hidden ? wy.textContent : '' }); }
      return out;
    });
  };
  const bs = (await walk('binary-search')).filter(s => s.tag === 'lt');
  const big = bs.filter(s => /is bigger than/.test(s.note)), small = bs.filter(s => /is smaller than/.test(s.note));
  if (!big.length || !small.length) bad.push(`binary search default run should compare both ways (bigger ${big.length}, smaller ${small.length})`);
  big.filter(s => !/right/i.test(s.why) || /left of mid is even smaller/i.test(s.why)).forEach(s => bad.push(`binary search: "${s.note.trim()}" shows the reason "${s.why.trim()}"`));
  small.filter(s => !/left/i.test(s.why)).forEach(s => bad.push(`binary search: "${s.note.trim()}" shows the reason "${s.why.trim()}"`));
  const tp = (await walk('two-pointers')).filter(s => s.tag === 'lt' && /too big/i.test(s.note));
  tp.filter(s => /too-small sum/i.test(s.why)).forEach(s => bad.push(`two pointers: "${s.note.trim().slice(0, 60)}" shows the reason "${s.why.trim()}"`));
  if (errors.length) bad.push('page errors: ' + errors.slice(0, 3).join(' | '));

  await browser.close(); site.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`DSA reasons: ${bad.length} problems`); process.exit(1); }
  console.log(`DSA reasons: every reason at a branch point belongs to its branch (${scan.points.length} reviewed as true for every outcome)`);
})().catch(e => { console.error(e); process.exit(1); });
