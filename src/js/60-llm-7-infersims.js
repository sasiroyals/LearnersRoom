/* 60-llm-7-infersims.js: simulations for track 4, "Inference". Lessons 1 to 8 run the teaching model for real; lessons
   9 to 14 add the Serving model (60-llm-6-infer.js), a stated cost model for large models. */

/* ---------- 1. Logits ---------- */
import { esc } from './00-core.js';
import { LMM, LM_CTX, LM_D, LM_DH, LM_H, LM_V, LM_W, lmFilter, lmForward, lmNext, lmSoftmax } from './60-llm-0-engine.js';
import { LM_SIMS, lmCheck, lmChip, lmCurve, lmF, lmOdds, lmPc, lmRow, lmSafe, lmTone, lmVec } from './60-llm-1-kit.js';
import { lmLab } from './60-llm-3-xf.js';
import { LM_SHAPE_OPTS, lmA, lmBeam, lmBig, lmCacheStep, lmDraws, lmEntropy, lmGB, lmGreedy, lmNum, lmOpsAll, lmOpsOne, lmSent, lmServe, lmTime, lmTimeline } from './60-llm-6-infer.js';
LM_SIMS['logits'] = {
  title:'A score for every word', engine:'model',
  controls:[{k:'text', type:'text', label:'Text (words from the stories)', def:'the sky is'}],
  run(p){
    const P = lmCheck(p.text), F = lmForward(P.ids), f = F.f[F.f.length - 1], z = F.logits[F.logits.length - 1], steps = [];
    const all = z.map((x, i)=> ({w:LM_V[i], id:i, logit:x})).sort((a, b)=> b.logit - a.logit), top = all[0], second = all[1];
    const col = LM_W.wout.map(r=> r[top.id]), terms = f.map((x, i)=> x*col[i]), dot = terms.reduce((a, b)=> a + b, 0);
    steps.push({note:`After reading "${esc(P.words.slice(1).join(' '))}", the model's last position holds one vector of ${LM_D} numbers. Everything it will say next comes from this vector.`, view:{s:'vec', f}, metrics:[['Numbers in the vector', LM_D]]});
    steps.push({note:`Each word has its own column of ${LM_D} weights in the output layer. The score (logit) for "${esc(top.w)}" is the vector times that column, plus a bias: ${lmF(dot)} + ${lmF(LM_W.bout[top.id])} = ${lmF(top.logit)}.`, view:{s:'dot', f, col, w:top.w},
      metrics:[['Vector · column', lmF(dot)], ['Bias', lmF(LM_W.bout[top.id])], ['Logit for ' + top.w, lmF(top.logit)]], log:[['first terms', terms.slice(0, 5).map(x=> lmF(x, 3)).join(' + ') + ' + …']]});
    steps.push({note:`All ${LM_V.length} words get a score this way, in one matrix multiply. Scores can be any size and sign: "${esc(top.w)}" ${lmF(top.logit)}, "${esc(all[all.length - 1].w)}" ${lmF(all[all.length - 1].logit)}.`, view:{s:'list', list:all.slice(0, 6).concat(all.slice(-2)), lo:all[all.length - 1].logit},
      metrics:[['Highest', `${top.w} ${lmF(top.logit)}`], ['Lowest', `${all[all.length - 1].w} ${lmF(all[all.length - 1].logit)}`]]});
    const d = top.logit - second.logit, P1 = lmSoftmax(z), ratio = P1[top.id]/P1[second.id], shifted = lmSoftmax(z.map(x=> x + 10)), diff = Math.max(...shifted.map((x, i)=> Math.abs(x - P1[i])));
    steps.push({note:`Only differences matter. "${esc(top.w)}" beats "${esc(second.w)}" by ${lmF(d)}, so it is e^${lmF(d)} = ${lmF(Math.exp(d), 1)} times as likely. Adding 10 to every score changes no odds at all.`, view:{s:'list', list:all.slice(0, 6).concat(all.slice(-2)), lo:all[all.length - 1].logit, mark:[top.w, second.w]},
      metrics:[['Score gap', lmF(d)], ['Odds ratio', lmF(ratio, 1) + '×'], ['Largest change after +10', diff < 1e-12 ? '0' : diff.toExponential(1)]],
      why:'Logits are log-odds up to a constant: a gap of 1 means e ≈ 2.7 times as likely, a gap of 5 about 148 times.'});
    return {steps};
  },
  draw(v){
    if(v.s==='vec') return `<div class="lm-pad">${lmRow('Last vector', lmVec(v.f, {k:'f'}), 'a')}</div>`;
    if(v.s==='dot') return `<div class="lm-pad">${lmRow('Last vector', lmVec(v.f, {k:'f'}), 'a')}${lmRow('Column for ' + lmSafe(v.w), lmVec(v.col, {k:'c'}), 'b')}${lmRow('Products', lmVec(v.f.map((x, i)=> x*v.col[i]), {k:'m'}), 'c')}</div>`;
    return `<div class="lm-pad">${lmOdds(v.list.map(x=> ({...x, show:x.logit - v.lo})), {k:'l', fmt:x=> lmF(x.logit), mark:v.mark || []})}</div>`;
  },
};

/* ---------- 2. Softmax ---------- */
LM_SIMS['softmax'] = {
  title:'Turning scores into odds', engine:'model',
  controls:[{k:'text', type:'text', label:'Text (words from the stories)', def:'maya ate the'}],
  run(p){
    const P = lmCheck(p.text), F = lmForward(P.ids), z = F.logits[F.logits.length - 1], steps = [];
    const all = z.map((x, i)=> ({w:LM_V[i], id:i, logit:x})).sort((a, b)=> b.logit - a.logit), m = all[0].logit;
    const e = all.map(x=> ({...x, e:Math.exp(x.logit - m)})), Z = e.reduce((s, x)=> s + x.e, 0), pr = e.map(x=> ({...x, p:x.e/Z}));
    steps.push({note:`Start from the scores. The top five here: ${all.slice(0, 5).map(x=> `${esc(x.w)} ${lmF(x.logit)}`).join(', ')}.`, view:{s:'z', list:all.slice(0, 5), lo:Math.min(...all.slice(0, 5).map(x=> x.logit))}});
    steps.push({note:`Subtract the largest score (${lmF(m)}) from all of them, so the top one becomes 0. This keeps the numbers safe and changes nothing in the result.`, view:{s:'sub', list:e.slice(0, 5)}, log:[['why', 'e^1000 is too big for a computer; e^0 = 1 is not']]});
    steps.push({note:`Raise e to each: ${e.slice(0, 5).map(x=> `${esc(x.w)} ${lmF(x.e, 3)}`).join(', ')}. Every result is positive. Added over all ${LM_V.length} words they make ${lmF(Z, 3)}.`, view:{s:'exp', list:e.slice(0, 5)}, metrics:[['Sum of e^score', lmF(Z, 3)]]});
    steps.push({note:`Divide each by ${lmF(Z, 3)}: ${pr.slice(0, 5).map(x=> `${esc(x.w)} ${lmPc(x.p)}`).join(', ')}. The odds of all ${LM_V.length} words add up to exactly 100%.`, view:{s:'p', list:pr.slice(0, 5)}, metrics:pr.slice(0, 3).map(x=> [x.w, lmPc(x.p)]).concat([['Total', lmPc(pr.reduce((s, x)=> s + x.p, 0))]])});
    const naive = [1000, 999].map(x=> Math.exp(x)), nv = naive.map(x=> x/(naive[0] + naive[1])), safe = lmSoftmax([1000, 999]);
    steps.push({note:`Why subtract first? Scores 1000 and 999 done naively give e^1000 = ${naive[0]} in this browser, and the odds come out as ${nv.map(String).join(' and ')}. Subtracting first gives ${lmPc(safe[0])} and ${lmPc(safe[1])}.`, view:{s:'p', list:pr.slice(0, 5)},
      why:'Every real implementation subtracts the maximum before exponentiating.', deep:'Softmax exaggerates gaps: a score 2 higher becomes e² ≈ 7.4 times as likely. Temperature (the next lesson) divides the scores first to soften or sharpen that.'});
    return {steps};
  },
  draw(v){
    if(v.s==='z') return `<div class="lm-pad">${lmOdds(v.list.map(x=> ({...x, show:x.logit - v.lo + .5})), {k:'s', fmt:x=> lmF(x.logit)})}</div>`;
    if(v.s==='sub') return `<div class="lm-pad">${lmOdds(v.list.map(x=> ({...x, show:Math.max(.05, 8 + x.logit - v.list[0].logit)})), {k:'s', fmt:x=> lmF(x.logit - v.list[0].logit)})}</div>`;
    if(v.s==='exp') return `<div class="lm-pad">${lmOdds(v.list.map(x=> ({...x, show:x.e})), {k:'s', fmt:x=> lmF(x.e, 3)})}</div>`;
    return `<div class="lm-pad">${lmOdds(v.list, {k:'s'})}</div>`;
  },
};

/* ---------- 3. Temperature ---------- */
LM_SIMS['temperature'] = {
  title:'Sharper or flatter odds', engine:'model',
  controls:[
    {k:'text', type:'text', label:'Text (words from the stories)', def:'maya ate the'},
    {k:'T', type:'seg', label:'Temperature', opts:[['0.3', '0.3'], ['0.7', '0.7'], ['1', '1'], ['1.5', '1.5'], ['3', '3']], def:'1.5'},
    {k:'seed', type:'range', label:'Random seed', min:1, max:30, def:7},
  ],
  run(p){
    const P = lmCheck(p.text), T = +p.T, a = lmNext(P.ids), b = lmNext(P.ids, T), steps = [];
    const H1 = Math.exp(lmEntropy(a.map(x=> x.p))), HT = Math.exp(lmEntropy(b.map(x=> x.p)));
    const d1 = lmDraws(lmFilter(a, {}), 20, p.seed), dT = lmDraws(lmFilter(b, {}), 20, p.seed);
    steps.push({note:`At temperature 1 (the scores as they are): ${a.slice(0, 4).map(x=> `${esc(x.w)} ${lmPc(x.p)}`).join(', ')}.`, view:{s:'one', list:a.slice(0, 6)}, metrics:[['Effective choices', lmF(H1, 1)]]});
    steps.push({note:`Divide every score by ${T} before softmax. ${T < 1 ? 'Gaps grow, so the top word takes more' : T > 1 ? 'Gaps shrink, so the odds even out' : 'Nothing changes at 1'}: ${b.slice(0, 4).map(x=> `${esc(x.w)} ${lmPc(x.p)}`).join(', ')}.`, view:{s:'two', a:a.slice(0, 6), b:b.slice(0, 6), T},
      metrics:[['Effective choices at 1', lmF(H1, 1)], [`Effective choices at ${T}`, lmF(HT, 1)]], why:'"Effective choices" is e to the entropy: about how many words the model is really choosing between.'});
    steps.push({note:`Draw 20 words with seed ${p.seed}. At 1: ${d1.map(([w, n])=> `${esc(w)} ×${n}`).join(', ')}. At ${T}: ${dT.map(([w, n])=> `${esc(w)} ×${n}`).join(', ')}.`, view:{s:'draws', d1, dT, T},
      metrics:[['Different words at 1', d1.length], [`Different words at ${T}`, dT.length]],
      deep:'Low temperature suits facts, code and extraction; higher temperature suits brainstorming. Temperature 0 is usually treated as "always take the top word" (greedy).'});
    return {steps};
  },
  draw(v){
    if(v.s==='one') return `<div class="lm-pad">${lmOdds(v.list, {k:'a', max:1})}</div>`;
    if(v.s==='two') return `<div class="lm-pad lm-two"><div><p class="lm-cap">Temperature 1</p>${lmOdds(v.a, {k:'a', max:1})}</div><div><p class="lm-cap">Temperature ${v.T}</p>${lmOdds(v.b, {k:'b', max:1})}</div></div>`;
    const bars = d => lmOdds(d.map(([w, n])=> ({w, p:n})), {fmt:x=> '×' + x.p, max:20, k:'d' + d.length});
    return `<div class="lm-pad lm-two"><div><p class="lm-cap">20 draws at 1</p>${bars(v.d1)}</div><div><p class="lm-cap">20 draws at ${v.T}</p>${bars(v.dT)}</div></div>`;
  },
};

/* ---------- 4. Top-k ---------- */
LM_SIMS['top-k'] = {
  title:'Keep only the k most likely words', engine:'model',
  controls:[
    {k:'text', type:'text', label:'Text (words from the stories)', def:'maya ate the'},
    {k:'k', type:'seg', label:'k', opts:[['1', '1'], ['2', '2'], ['3', '3'], ['5', '5'], ['60', 'all 60']], def:'3'},
    {k:'seed', type:'range', label:'Random seed', min:1, max:30, def:7},
  ],
  run(p){
    const P = lmCheck(p.text), k = +p.k, odds = lmNext(P.ids, 1.5), kept = lmFilter(odds, {k}), cut = odds.slice(k), steps = [];
    const lost = cut.reduce((s, x)=> s + x.p, 0), dr = lmDraws(kept, 20, p.seed);
    steps.push({note:`The odds after "${esc(P.words.slice(1).join(' '))}" (at temperature 1.5, so there is real choice): ${odds.slice(0, 5).map(x=> `${esc(x.w)} ${lmPc(x.p)}`).join(', ')}, and a long tail of unlikely words.`, view:{s:'all', list:odds.slice(0, 8)}});
    steps.push({note: k >= LM_V.length ? 'With k = 60 nothing is removed: every word, however unlikely, can still be drawn.' : `Keep the top ${k} and drop the other ${LM_V.length - k}. Together they held ${lmPc(lost)} of the odds.`, view:{s:'cut', list:odds.slice(0, 8), cut:cut.slice(0, 8).map(x=> x.w)}, metrics:[['Words kept', kept.length], ['Odds removed', lmPc(lost)]]});
    steps.push({note:`Share the odds out again over the ${kept.length} kept word${kept.length===1 ? '' : 's'}: ${kept.slice(0, 5).map(x=> `${esc(x.w)} ${lmPc(x.q)}`).join(', ')}.`, view:{s:'kept', kept:kept.slice(0, 8)}, metrics:kept.slice(0, 3).map(x=> [x.w, lmPc(x.q)])});
    steps.push({note:`20 draws with seed ${p.seed}: ${dr.map(([w, n])=> `${esc(w)} ×${n}`).join(', ')}. ${k===1 ? 'With k = 1 every draw is the same word: this is greedy picking.' : k >= LM_V.length ? 'Nothing was cut, so unlikely words from the tail can still turn up.' : 'Unlikely words from the tail can no longer appear.'}`, view:{s:'draws', d:dr},
      metrics:[['Different words drawn', dr.length]], deep:'Top-k is simple and fast. Its weakness: the same k is too many when the model is sure and too few when it is not. Top-p (next lesson) adapts.'});
    return {steps};
  },
  draw(v){
    if(v.s==='all') return `<div class="lm-pad">${lmOdds(v.list, {k:'o'})}</div>`;
    if(v.s==='cut') return `<div class="lm-pad">${lmOdds(v.list, {k:'o', cut:v.cut})}</div>`;
    if(v.s==='kept') return `<div class="lm-pad">${lmOdds(v.kept.map(x=> ({...x, p:x.q})), {k:'o', max:1})}</div>`;
    return `<div class="lm-pad">${lmOdds(v.d.map(([w, n])=> ({w, p:n})), {fmt:x=> '×' + x.p, max:20, k:'d'})}</div>`;
  },
};

/* ---------- 5. Top-p ---------- */
export const LM_TOPP_PROMPTS = [['the dog found its', 'A sure prompt: "the dog found its"'], ['maya ate the', 'An open prompt: "maya ate the"']];
LM_SIMS['top-p'] = {
  title:'Keep the smallest set that covers p of the odds', engine:'model',
  controls:[{k:'p', type:'seg', label:'p', opts:[['0.5', '0.5'], ['0.8', '0.8'], ['0.9', '0.9'], ['0.95', '0.95']], def:'0.9'}],
  run(p){
    const pp = +p.p, steps = [];
    const R = LM_TOPP_PROMPTS.map(([t])=>{ const odds = lmNext(lmCheck(t).ids, 1.5); let s = 0; const cum = odds.map(x=> ({...x, c:(s += x.p)})); return {t, odds, cum, kept:lmFilter(odds, {p:pp})}; });
    R.forEach((r, i)=>{
      steps.push({note:`"${esc(r.t)}" (temperature 1.5): add the odds from the top down: ${r.cum.slice(0, 4).map(x=> `${esc(x.w)} → ${lmPc(x.c)}`).join(', ')}.`, view:{s:'cum', r, pp}});
      steps.push({note:`Stop as soon as the total reaches ${pp}: here that keeps ${r.kept.length} word${r.kept.length===1 ? '' : 's'} (${r.kept.map(x=> esc(x.w)).join(', ')}).`, view:{s:'cut', r, pp}, metrics:[['Words kept', r.kept.length], ['Odds covered', lmPc(r.kept.reduce((s, x)=> s + x.p, 0))]],
        why: i===0 ? '' : 'The same p keeps few words when the model is sure and more when it is not. That is the point of top-p (also called nucleus sampling).'});
    });
    steps.push({note:`Same p = ${pp}, different prompts: ${R.map(r=> `${r.kept.length} word${r.kept.length===1 ? '' : 's'} for "${esc(r.t)}"`).join(', ')}. Top-k would keep the same number for both.`, view:{s:'both', R, pp},
      deep:'Most APIs offer temperature and top-p together. A common default is top-p around 0.9 to 0.95; change one at a time.'});
    return {steps};
  },
  draw(v){
    if(v.s==='both') return `<div class="lm-pad lm-two">${v.R.map(r=> `<div><p class="lm-cap">${lmSafe(r.t)} · ${r.kept.length} kept</p>${lmOdds(r.odds.slice(0, 6), {k:'b' + r.t, cut:r.odds.slice(r.kept.length).map(x=> x.w)})}</div>`).join('')}</div>`;
    const r = v.r;
    return `<div class="lm-pad"><p class="lm-cap">${lmSafe(r.t)}: running total of the odds</p>${lmOdds(r.cum.slice(0, 7).map(x=> ({...x, show:x.c})), {k:'c', max:1, fmt:x=> lmPc(x.c), cut:v.s==='cut' ? r.odds.slice(r.kept.length).map(x=> x.w) : []})}</div>`;
  },
};

/* ---------- 6. Greedy decoding ---------- */
export const lmPc1 = x => (100*x).toFixed(1) + '%';
LM_SIMS['greedy'] = {
  title:'Always take the top word', engine:'model',
  controls:[{k:'text', type:'text', label:'Start (words from the stories)', def:'ben'}],
  run(p){
    const P = lmCheck(p.text), g = lmGreedy(P.ids), b = lmBeam(P.ids, 5).best, steps = [];
    let ids = P.ids.slice();
    steps.push({note:`Start with "${esc(P.words.slice(1).join(' '))}". At each step greedy decoding takes the single most likely next word.`, view:{ids, n0:P.ids.length}});
    g.picks.forEach(o=>{ ids = ids.concat(o.id); steps.push({note:`Top word: "${esc(o.w)}" at ${lmPc(o.p)}.`, view:{ids, n0:P.ids.length, pick:o}, metrics:[['Odds of this word', lmPc(o.p)]]}); });
    const gp = Math.exp(g.lp), bp = Math.exp(b.lp), better = b.lp > g.lp + 1e-9;
    steps.push({note:`Greedy wrote "${esc(lmSent(g.ids))}". The whole sentence has odds ${lmPc1(gp)} (all its steps multiplied). Run it again and you get exactly the same.`, view:{ids:g.ids, n0:P.ids.length}, metrics:[['Sentence odds', lmPc1(gp)]]});
    steps.push({note: better ? `A wider search finds "${esc(lmSent(b.ids))}" at ${lmPc1(bp)}: more likely as a whole. Taking the best word at each step does not always give the best sentence.` : `A wider search (beam of 5) finds nothing more likely: here greedy's sentence is also the best whole sentence (${lmPc1(bp)}).`,
      view:{ids:g.ids, n0:P.ids.length, alt:better ? b.ids : null}, metrics:[['Greedy sentence odds', lmPc1(gp)], ['Best found by beam 5', lmPc1(bp)]],
      why:'Greedy is fast and repeatable, which suits short factual answers. It can paint itself into a corner and, in longer text, repeat itself.'});
    return {steps};
  },
  draw(v){
    const chips = (ids, home)=> ids.map((i, j)=> lmChip(lmLab(LM_V[i]), {k:home + j, tone:lmTone(i), cls:j >= v.n0 ? 'gen' : ''})).join('');
    return `<div class="lm-pad">${lmRow('Greedy', chips(v.ids, 'g'), 'g')}${v.alt ? lmRow('Beam of 5', chips(v.alt, 'b'), 'b') : ''}${v.pick ? `<p class="lm-cap">picked at ${lmPc(v.pick.p)}</p>` : ''}</div>`;
  },
};

/* ---------- 7. Beam search ---------- */
LM_SIMS['beam'] = {
  title:'Keep several candidate sentences at once', engine:'model',
  controls:[
    {k:'text', type:'text', label:'Start (words from the stories)', def:'ben'},
    {k:'width', type:'seg', label:'Beam width', opts:[['1', '1'], ['2', '2'], ['3', '3'], ['5', '5']], def:'3'},
  ],
  run(p){
    const P = lmCheck(p.text), w = +p.width, B = lmBeam(P.ids, w), g = lmGreedy(P.ids), steps = [];
    steps.push({note: w===1 ? 'A beam of width 1 keeps a single partial sentence, the most likely one: that is exactly greedy decoding.' : `Keep the ${w} most likely partial sentences at every step, not just one. Each is scored by the odds of all its words multiplied.`, view:{beams:[{ids:P.ids, lp:0}], n0:P.ids.length}});
    B.rounds.forEach((r, i)=> steps.push({note:`Step ${i + 1}: ${r.considered} candidate${r.considered===1 ? '' : 's'}, keep ${r.beams.length}. Best so far: "${esc(lmSent(r.beams[0].ids))}" (${lmPc1(Math.exp(r.beams[0].lp))}).`, view:{beams:r.beams, n0:P.ids.length}, metrics:[['Candidates scored', r.considered], ['Kept', r.beams.length]]}));
    steps.push({note:`Beam ${w} ends with "${esc(lmSent(B.best.ids))}" at ${lmPc1(Math.exp(B.best.lp))}. Greedy gave "${esc(lmSent(g.ids))}" at ${lmPc1(Math.exp(g.lp))}.`, view:{beams:B.rounds[B.rounds.length - 1].beams, n0:P.ids.length},
      metrics:[['Beam sentence odds', lmPc1(Math.exp(B.best.lp))], ['Greedy sentence odds', lmPc1(Math.exp(g.lp))], ['Model passes used', B.rounds.reduce((s, r)=> s + r.beams.length, 0)]],
      why:'A wider beam finds more likely sentences but costs about width times as much work.', deep:'Beam search is common in translation and speech recognition, where one best answer is wanted. Chat models usually sample instead, because the most likely text tends to be bland and repetitive. Real beam search also divides by length so short sentences are not unfairly favoured.'});
    return {steps};
  },
  draw(v){
    return `<div class="lm-pad">${v.beams.map((b, j)=> lmRow(lmPc1(Math.exp(b.lp)), b.ids.map((i, x)=> lmChip(lmLab(LM_V[i]), {k:`b${j}-${x}`, tone:lmTone(i), cls:x >= v.n0 ? 'gen' : ''})).join(''), 'b' + j)).join('')}</div>`;
  },
};

/* ---------- 8. KV cache ---------- */
LM_SIMS['kv-cache'] = {
  title:'Remembering keys and values instead of recomputing them', engine:'model',
  controls:[{k:'text', type:'text', label:'Start (words from the stories)', def:'leo'}],
  run(p){
    const P = lmCheck(p.text), ids = P.ids.slice(), C = {k:[], v:[]}, steps = [];
    let z = null; ids.forEach(i=> z = lmCacheStep(C, i));
    let full = 0, cached = lmOpsAll(ids.length), worst = 0; const rows = [];
    while(ids.length < LM_CTX){
      const o = z.indexOf(Math.max(...z)); ids.push(o);
      const zc = lmCacheStep(C, o), zf = lmForward(ids).logits[ids.length - 1];
      worst = Math.max(worst, ...zc.map((x, j)=> Math.abs(x - zf[j])));
      full += lmOpsAll(ids.length); cached += lmOpsOne(ids.length); rows.push({n:ids.length, w:LM_V[o], full:lmOpsAll(ids.length), one:lmOpsOne(ids.length)});
      z = zc; if(LM_V[o]==='.') break;
    }
    const prefill = lmOpsAll(P.ids.length);
    full += prefill;
    steps.push({note:`Generating means one model pass per new word. Each pass needs a key and a value for every earlier token, and those never change once computed.`, view:{s:'cache', ids:P.ids, n:P.ids.length}});
    rows.forEach((r, i)=> steps.push({note:`Word ${i + 1}, "${esc(r.w)}": without a cache, rerun all ${r.n} tokens (${lmNum(r.full)} multiply-adds). With the cache, only the new token (${lmNum(r.one)}), reusing ${r.n - 1} stored keys and values.`, view:{s:'cache', ids:ids.slice(0, r.n), n:r.n},
      metrics:[['Tokens in the cache', r.n], ['Without cache', lmNum(r.full)], ['With cache', lmNum(r.one)]]}));
    steps.push({note:`"${esc(lmSent(ids))}": ${lmNum(full)} multiply-adds without a cache, ${lmNum(cached)} with it. Both give the same scores: the largest difference is ${worst < 1e-12 ? '0' : worst.toExponential(1)}.`, view:{s:'sum', full, cached, ids, n:ids.length},
      metrics:[['Work saved', lmPc(1 - cached/full)], ['Largest score difference', worst < 1e-12 ? '0' : worst.toExponential(1)], ['Cache size', `${ids.length} × 2 × ${LM_D} numbers`]],
      why:'The cache trades memory for compute: it stores two vectors per token per layer so they are never recomputed.', deep:'For a large model the cache is big: every layer stores a key and a value for every token of every conversation being served. Its size, not the weights, often limits how many users one server can handle (see the throughput lesson).'});
    return {steps};
  },
  draw(v){
    if(v.s==='sum') return `<div class="lm-pad">${lmOdds([{w:'without cache', p:v.full}, {w:'with cache', p:v.cached}], {fmt:x=> lmNum(x.p), k:'s'})}</div>`;
    return `<div class="lm-pad">${lmRow('Tokens', v.ids.map((i, j)=> lmChip(lmLab(LM_V[i]), {k:'t' + j, tone:lmTone(i), cls:j===v.n - 1 ? 'new' : ''})).join(''), 'a')}${lmRow('Cached K, V', v.ids.slice(0, v.n - 1).map((i, j)=> `<span class="lm-kv" data-k="kv${j}">K V</span>`).join(''), 'b')}</div>`;
  },
};

/* ---------- 9. Context processing ---------- */
LM_SIMS['context-processing'] = {
  title:'Reading the whole prompt in one pass', engine:'model',
  controls:[{k:'text', type:'text', label:'Prompt (words from the stories)', def:'the bird lost its nest'}],
  run(p){
    const P = lmCheck(p.text), F = lmForward(P.ids), T = P.ids.length, steps = [];
    const sur = P.ids.slice(1).map((id, t)=> ({w:LM_V[id], p:F.probs[t][id]}));
    const lin = T*(4*LM_D*LM_D + 2*LM_D*LMM.hidden + LM_D*LM_V.length), att = 2*LM_H*(T*(T + 1)/2)*LM_DH;
    steps.push({note:`The prompt is ${T} tokens including the start marker. All of them go through the model in one pass, side by side, as one matrix.`, view:{s:'toks', ids:P.ids}, metrics:[['Tokens', T]]});
    steps.push({note:`On the way the model scores every prompt word as if predicting it: ${sur.map(x=> `"${esc(x.w)}" ${lmPc(x.p)}`).join(', ')}. That is how training reads text too.`, view:{s:'sur', sur}, why:'The same pass that reads a prompt measures how surprising each word was, which is how training and evaluation work.'});
    steps.push({note:`Work for this pass: ${lmNum(lin)} multiply-adds that grow in step with the length, plus ${lmNum(att)} for attention, which grows with the square of the length (every token looks at every earlier one).`, view:{s:'ops', lin, att}, metrics:[['Per-token parts', lmNum(lin)], ['Attention', lmNum(att)], ['Total', lmNum(lin + att)]]});
    const T2 = 4096, lin2 = T2*(4*LM_D*LM_D + 2*LM_D*LMM.hidden + LM_D*LM_V.length), att2 = 2*LM_H*(T2*(T2 + 1)/2)*LM_DH;
    steps.push({note:`With the same shapes, a 4,096-token prompt would need ${lmNum(lin2)} for the per-token parts and ${lmNum(att2)} for attention: attention takes over as prompts get long.`, view:{s:'ops', lin:lin2, att:att2}, metrics:[['Attention share at ' + T + ' tokens', lmPc(att/(lin + att))], ['Attention share at 4,096 tokens', lmPc(att2/(lin2 + att2))]],
      deep:'Only the last position\'s scores are needed to pick the next word, but every position\'s keys and values are kept for the KV cache. Long prompts are why context length is priced and limited.'});
    return {steps};
  },
  draw(v){
    if(v.s==='toks') return `<div class="lm-pad">${lmRow('One pass', v.ids.map((i, j)=> lmChip(lmLab(LM_V[i]), {k:'t' + j, tone:lmTone(i)})).join(''), 'a')}</div>`;
    if(v.s==='sur') return `<div class="lm-pad">${lmOdds(v.sur, {k:'s', max:1})}</div>`;
    return `<div class="lm-pad">${lmOdds([{w:'per-token parts', p:v.lin}, {w:'attention', p:v.att}], {fmt:x=> lmNum(x.p), k:'o'})}</div>`;
  },
};

/* ---------- 10. Prefill and decode ---------- */
LM_SIMS['prefill-decode'] = {
  title:'Two phases: read the prompt, then write', engine:'serve',
  controls:[
    {k:'shape', type:'seg', label:'Model size', opts:LM_SHAPE_OPTS, def:'8b'},
    {k:'prompt', type:'seg', label:'Prompt tokens', opts:[['100', '100'], ['1000', '1,000'], ['8000', '8,000']], def:'1000'},
    {k:'answer', type:'seg', label:'Answer tokens', opts:[['50', '50'], ['300', '300']], def:'300'},
  ],
  run(p){
    const S = lmServe(p.shape), P = +p.prompt, A = +p.answer, steps = [];
    const pre = S.prefill(P), preC = 2*S.n*P/S.ops, preM = S.wBytes/S.bw, one = S.step(1, P + A/2), dec = A*one;
    steps.push({note:`${lmA(S.label)} model in 16-bit takes ${lmGB(S.wBytes)}, so it runs on ${S.acc} accelerator${S.acc===1 ? '' : 's'} (${lmGB(S.mem)} of memory).`, view:{s:'shape', S}, metrics:[['Weights', lmGB(S.wBytes)], ['Accelerators', S.acc]]});
    steps.push({note:`Prefill: all ${lmNum(P)} prompt tokens in one pass. That is ${lmBig(2*S.n*P/1e12)} trillion operations (${lmTime(preC)}) against reading the weights once (${lmTime(preM)}). ${preC >= preM ? 'Compute' : 'Reading memory'} is the limit: about ${lmTime(pre)}.`, view:{s:'two', a:['compute', preC], b:['reading weights', preM]},
      metrics:[['Prefill time', lmTime(pre)], ['Limited by', preC >= preM ? 'compute' : 'memory']], why: preC >= preM ? 'Many tokens share one read of the weights, so the arithmetic units stay busy.' : 'With so few prompt tokens even prefill waits on memory; with longer prompts compute takes over.'});
    steps.push({note:`Decode: one token per pass. Each pass still reads all ${lmGB(S.wBytes)} of weights (${lmTime(S.wBytes/S.bw)}) but does only ${lmBig(2*S.n/1e9)} billion operations (${lmTime(2*S.n/S.ops)}). Memory is the limit: about ${lmTime(one)} per token.`, view:{s:'two', a:['compute', 2*S.n/S.ops], b:['reading weights and cache', one]},
      metrics:[['Time per output token', lmTime(one)], ['Limited by', 'memory']]});
    steps.push({note:`So ${lmNum(P)} prompt tokens take ${lmTime(pre)} and ${lmNum(A)} answer tokens take ${lmTime(dec)}. Per token, writing is ${lmNum(one/(pre/P))} times slower than reading.`, view:{s:'tl', parts:[['prefill', pre, 'a'], ['decode', dec, 'b']]},
      metrics:[['Prefill', lmTime(pre)], ['Decode', lmTime(dec)], ['Total', lmTime(pre + dec)]],
      deep:'This is why output tokens usually cost more than input tokens in API prices, and why serving systems batch many users\' decode steps together (see batching).'});
    return {steps};
  },
  draw(v){
    if(v.s==='shape') return `<div class="lm-pad"><div class="lm-flow"><span class="lm-box">${lmSafe(v.S.label)}</span><span class="lm-ar"></span><span class="lm-box">${lmGB(v.S.wBytes)} at 16 bits</span><span class="lm-ar"></span><span class="lm-box">${v.S.acc} × 80 GB accelerator</span></div></div>`;
    if(v.s==='tl') return `<div class="lm-pad">${lmTimeline(v.parts, {k:'p'})}</div>`;
    return `<div class="lm-pad">${lmOdds([{w:v.a[0], p:v.a[1]}, {w:v.b[0], p:v.b[1]}], {fmt:x=> lmTime(x.p), k:'pd'})}</div>`;
  },
};

/* ---------- 11. Streaming ---------- */
LM_SIMS['streaming'] = {
  title:'Showing words as they are written', engine:'serve',
  controls:[
    {k:'stream', type:'seg', label:'Delivery', opts:[['on', 'Stream each token'], ['off', 'Send when finished']], def:'on'},
    {k:'answer', type:'seg', label:'Answer tokens', opts:[['50', '50'], ['300', '300'], ['1000', '1,000']], def:'300'},
  ],
  run(p){
    const S = lmServe('8b'), P = 1000, A = +p.answer, pre = S.prefill(P), one = S.step(1, P + A/2), total = pre + A*one, first = p.stream==='on' ? pre + one : total, steps = [];
    const g = lmGreedy(lmCheck('anna').ids);
    steps.push({note:`${lmA(S.label)} model gets a 1,000-token prompt and writes ${lmNum(A)} tokens. Prefill takes ${lmTime(pre)}, then each token about ${lmTime(one)}.`, view:{s:'tl', parts:[['prefill', pre, 'a'], ['writing', A*one, 'b']]}, metrics:[['Prefill', lmTime(pre)], ['Per token', lmTime(one)]]});
    steps.push({note: p.stream==='on' ? `Streaming sends each token the moment it exists. The first word appears after ${lmTime(first)}; the rest keep arriving.` : `Without streaming the reader sees nothing until all ${lmNum(A)} tokens are done: ${lmTime(total)}.`, view:{s:'tl', parts:[['waiting', first, 'w'], ['reading', total - first, 'b']], total},
      metrics:[['First word on screen', lmTime(first)], ['Last word', lmTime(total)]], why:'The total time is the same either way. Streaming changes when the reader starts reading.'});
    steps.push({note:`As a feel for it, the teaching model's own greedy sentence "${esc(lmSent(g.ids))}" would arrive word by word at ${g.picks.map((o, i)=> lmTime(pre + (i + 1)*one)).join(', ')}.`, view:{s:'words', g, pre, one}, metrics:[['Words', g.picks.length]],
      deep:'APIs stream with server-sent events: the reply arrives as many small chunks. Apps that check the whole answer first (for safety or valid JSON) must buffer, which gives up some of the benefit.'});
    return {steps};
  },
  draw(v){
    if(v.s==='words') return `<div class="lm-pad">${lmRow('Arrives', v.g.picks.map((o, i)=> lmChip(lmLab(o.w), {k:'w' + i, tone:lmTone(o.id), cls:'gen', id:lmTime(v.pre + (i + 1)*v.one)})).join(''), 'a')}</div>`;
    return `<div class="lm-pad">${lmTimeline(v.parts, {k:'s', total:v.total})}</div>`;
  },
};

/* ---------- 12. Batching ---------- */
LM_SIMS['batching'] = {
  title:'Serving many requests in each step', engine:'serve',
  controls:[
    {k:'shape', type:'seg', label:'Model size', opts:LM_SHAPE_OPTS, def:'8b'},
    {k:'batch', type:'seg', label:'Requests per step', opts:[['8', '8'], ['32', '32'], ['128', '128'], ['512', '512']], def:'32'},
  ],
  run(p){
    const S = lmServe(p.shape), B = +p.batch, ctx = 1000, steps = [];
    const t1 = S.step(1, ctx), tB = S.step(B, ctx), cross = S.wBytes*S.ops/(2*S.n*S.bw), slope = 2*S.n/S.ops - ctx*S.kvTok/S.bw, crossKV = slope > 0 ? S.wBytes/S.bw/slope : 0;
    steps.push({note:`${lmA(S.label)} model, one decode step for one request: read ${lmGB(S.wBytes)} of weights (${lmTime(S.wBytes/S.bw)}) to compute one token. The arithmetic units sit mostly idle.`, view:{s:'bars', B:1, S, ctx}, metrics:[['Step time', lmTime(t1)], ['Tokens per second', lmNum(1/t1)]]});
    steps.push({note:`Batch ${B} requests: the weights are read once and used for all ${B} tokens. Each request also reads its own KV cache (${lmGB(S.kvTok*ctx)} at ${lmNum(ctx)} tokens). Step time: ${lmTime(tB)}.`, view:{s:'bars', B, S, ctx},
      metrics:[['Step time', lmTime(tB)], ['Tokens per second, total', lmNum(B/tB)], ['Tokens per second, each user', lmNum(1/tB)]]});
    steps.push({note:`Compared with one at a time: ${lmF(B/tB/(1/t1), 1)} times the total output, while each user's speed drops from ${lmNum(1/t1)} to ${lmNum(1/tB)} tokens a second. ${crossKV > 0 ? `Compute becomes the limit at about ${lmNum(crossKV)} requests per step.` : `Ignoring the caches, compute would become the limit at about ${lmNum(cross)} requests per step; but every request adds its own cache to read, so here memory stays the limit.`}`, view:{s:'curve', S, ctx, B},
      metrics:[['Speed-up in total', lmF(B/tB/(1/t1), 1) + '×'], ['Compute-bound from', crossKV > 0 ? 'about ' + lmNum(crossKV) + ' requests' : 'never, at this context']],
      why:'Decode is limited by reading memory, so sharing each read across many requests is nearly free throughput.', deep:'Real servers use continuous batching: requests join and leave the batch at every step instead of waiting for a whole batch to finish. Paged KV caches let them pack many conversations into memory.'});
    return {steps};
  },
  draw(v){
    if(v.s==='curve'){ const bs = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024]; return `<div class="lm-pad">${lmCurve([{pts:bs.map(b=> [Math.log2(b), b/v.S.step(b, v.ctx)])}], {y0:0, at:[Math.log2(v.B), v.B/v.S.step(v.B, v.ctx)], atLabel:lmNum(v.B/v.S.step(v.B, v.ctx)) + ' tok/s', y:'tokens per second', x:'requests per step (1 to 1,024, doubling) →', label:'throughput against batch size'})}</div>`; }
    const S = v.S, comp = 2*S.n*v.B/S.ops, mem = (S.wBytes + v.B*v.ctx*S.kvTok)/S.bw;
    return `<div class="lm-pad">${lmOdds([{w:'compute', p:comp}, {w:'reading weights', p:S.wBytes/S.bw}, {w:'reading KV caches', p:v.B*v.ctx*S.kvTok/S.bw}], {fmt:x=> lmTime(x.p), k:'b', max:Math.max(comp, mem)})}</div>`;
  },
};

/* ---------- 13. Inference latency ---------- */
LM_SIMS['inference-latency'] = {
  title:'Where the waiting time goes', engine:'serve',
  controls:[
    {k:'shape', type:'seg', label:'Model size', opts:LM_SHAPE_OPTS, def:'8b'},
    {k:'prompt', type:'seg', label:'Prompt tokens', opts:[['500', '500'], ['4000', '4,000'], ['32000', '32,000']], def:'4000'},
    {k:'answer', type:'seg', label:'Answer tokens', opts:[['20', '20'], ['200', '200'], ['1000', '1,000']], def:'200'},
    {k:'busy', type:'seg', label:'Server', opts:[['idle', 'Idle'], ['busy', 'Busy: 64 others']], def:'idle'},
  ],
  run(p){
    const S = lmServe(p.shape), P = +p.prompt, A = +p.answer, B = p.busy==='busy' ? 65 : 1, steps = [];
    const queue = p.busy==='busy' ? S.prefill(4000) : 0, ttft = queue + S.prefill(P) + S.step(B, P), tpot = S.step(B, P + A/2), total = ttft + (A - 1)*tpot;
    steps.push({note:`Time to first token (TTFT): ${p.busy==='busy' ? `wait ${lmTime(queue)} for another request's prefill, then ` : ''}read the ${lmNum(P)}-token prompt and write one token: ${lmTime(ttft)}.`, view:{s:'tl', parts:[['queue', queue, 'w'], ['prefill', ttft - queue, 'a']].filter(x=> x[1] > 0)}, metrics:[['TTFT', lmTime(ttft)]]});
    steps.push({note:`Time per output token (TPOT): ${lmTime(tpot)}${B > 1 ? `, shared with ${B - 1} other requests in the same step` : ''}. That is ${lmNum(1/tpot)} tokens a second for this reader.`, view:{s:'tl', parts:[['queue', queue, 'w'], ['prefill', ttft - queue, 'a'], ['writing', (A - 1)*tpot, 'b']].filter(x=> x[1] > 0)}, metrics:[['TPOT', lmTime(tpot)], ['Tokens per second', lmNum(1/tpot)]]});
    steps.push({note:`Total = TTFT + (answer tokens − 1) × TPOT = ${lmTime(ttft)} + ${A - 1} × ${lmTime(tpot)} = ${lmTime(total)}. ${(A - 1)*tpot > ttft ? 'Writing the answer is most of it: shorter answers are the biggest lever.' : 'Reading the prompt is most of it: a shorter prompt or a cached prompt prefix helps most.'}`, view:{s:'tl', parts:[['queue', queue, 'w'], ['prefill', ttft - queue, 'a'], ['writing', (A - 1)*tpot, 'b']].filter(x=> x[1] > 0)},
      metrics:[['Total', lmTime(total)], ['Share spent writing', lmPc((A - 1)*tpot/total)]],
      why:'Users feel TTFT as responsiveness and TPOT as reading speed; both matter, for different reasons.', deep:'Real latency adds the network, tokenizing, queueing under load and any tool calls or retrieval before the model runs. Measure the 95th or 99th percentile, not only the average.'});
    return {steps};
  },
  draw(v){ return `<div class="lm-pad">${lmTimeline(v.parts, {k:'l'})}</div>`; },
};

/* ---------- 14. Token throughput ---------- */
LM_SIMS['token-throughput'] = {
  title:'How many tokens a server can produce', engine:'serve',
  controls:[
    {k:'shape', type:'seg', label:'Model size', opts:LM_SHAPE_OPTS, def:'8b'},
    {k:'ctx', type:'seg', label:'Tokens per conversation', opts:[['2000', '2,000'], ['8000', '8,000'], ['32000', '32,000']], def:'8000'},
  ],
  run(p){
    const S = lmServe(p.shape), ctx = +p.ctx, free = S.mem - S.wBytes, perReq = S.kvTok*ctx, maxB = Math.max(0, Math.floor(free/perReq)), steps = [];
    if(maxB < 1) throw new Error('One conversation of this length does not fit next to the weights.');
    const tp = maxB/S.step(maxB, ctx), user = 1/S.step(maxB, ctx), one = 1/S.step(1, ctx);
    steps.push({note:`${lmA(S.label)} model on ${S.acc} accelerator${S.acc===1 ? '' : 's'}: ${lmGB(S.mem)} of memory in all, ${lmGB(S.wBytes)} for the weights, leaving ${lmGB(free)} for KV caches.`, view:{s:'mem', S, free, perReq, maxB}, metrics:[['Free for caches', lmGB(free)]]});
    steps.push({note:`Each conversation of ${lmNum(ctx)} tokens needs ${lmGB(perReq)} of cache (${lmNum(S.kvTok/1024)} KB per token). So at most ${lmNum(maxB)} conversations fit at once.`, view:{s:'mem', S, free, perReq, maxB}, metrics:[['Cache per conversation', lmGB(perReq)], ['Conversations that fit', lmNum(maxB)]]});
    steps.push({note:`With ${lmNum(maxB)} in each step the server makes about ${lmNum(tp)} tokens a second in total, but each reader gets ${lmNum(user)} a second (alone they would get ${lmNum(one)}).`, view:{s:'curve', S, ctx, maxB},
      metrics:[['Total tokens per second', lmNum(tp)], ['Per reader', lmNum(user)], ['Alone', lmNum(one)]],
      why:'Throughput (tokens per second for the whole server) and latency (speed for one reader) pull against each other. Operators choose a batch size that keeps each reader fast enough.', deep:'Ways to fit more: shorter contexts, quantized KV caches, fewer key/value heads (grouped-query attention), paging the cache, or more accelerators. Cost per token falls as throughput rises.'});
    return {steps};
  },
  draw(v){
    if(v.s==='curve'){ const bs = []; for(let b = 1; b <= v.maxB; b = Math.max(b + 1, Math.round(b*1.6))) bs.push(b); if(bs[bs.length - 1]!==v.maxB) bs.push(v.maxB);
      return `<div class="lm-pad">${lmCurve([{pts:bs.map(b=> [b, b/v.S.step(b, v.ctx)])}], {y0:0, at:[v.maxB, v.maxB/v.S.step(v.maxB, v.ctx)], atLabel:lmNum(v.maxB/v.S.step(v.maxB, v.ctx)) + ' tok/s', y:'tokens per second', x:'conversations in each step →', label:'throughput as conversations are added'})}</div>`; }
    return `<div class="lm-pad">${lmTimeline([['weights', v.S.wBytes, 'a'], ['KV caches', v.maxB*v.perReq, 'b'], ['unused', v.S.mem - v.S.wBytes - v.maxB*v.perReq, 'w']].filter(x=> x[1] > 0), {k:'m', label:'accelerator memory', fmt:lmGB})}</div>`;
  },
};
