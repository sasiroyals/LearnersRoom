/* 60-llm-5-trainsims.js: simulations for track 3, "Training". Each trains something for real in the browser with
   60-llm-4-train.js, or measures the teaching model; the inputs change what is trained and the results follow. */
import { esc } from './00-core.js';
import { LM, LMM, LM_BOS, LM_CTX, LM_D, LM_DH, LM_H, LM_IX, LM_V, LM_W, lmAdd, lmForward, lmLen, lmNext, lmSoftmax, lmVM, lmWords } from './60-llm-0-engine.js';
import { LM_SIMS, LM_WORD_OPTS, lmCheck, lmChip, lmCurve, lmF, lmOdds, lmPc, lmRow, lmSafe, lmTone, lmVec } from './60-llm-1-kit.js';
import { lmBigramPairs, lmBigramTrain, lmHead0, lmHeadOdds, lmPairs, lmQuantWeights, lmTrainHead, lmWithWeights } from './60-llm-4-train.js';
export const lmTop = (p, n)=> p.map((x, i)=> ({w:LM_V[i], id:i, p:x})).sort((a, b)=> b.p - a.p || a.id - b.id).slice(0, n || 4);
export const lmLastF = text => { const F = lmForward(lmCheck(text).ids); return F.f[F.f.length - 1]; };
export const lmLossTxt = x => x < .0005 ? 'below 0.001' : x.toFixed(3);
export let LM_CORPUS_PAIRS = null;
export const lmCorpusPairs = ()=> LM_CORPUS_PAIRS || (LM_CORPUS_PAIRS = lmPairs(LM.corpus));

/* ---------- 1. Training data ---------- */
LM_SIMS['data'] = {
  title:'What the model could learn from', engine:'text',
  controls:[{k:'look', type:'text', label:'Look up a word in the training text', def:'blue'}],
  run(p){
    const C = LM.corpus, words = C.flatMap(s=> s.split(' ')), cnt = {}; words.forEach(w=> cnt[w] = (cnt[w] || 0) + 1);
    const dup = {}; C.forEach(s=> dup[s] = (dup[s] || 0) + 1);
    const repeated = Object.entries(dup).filter(([, n])=> n > 1).sort((a, b)=> b[1] - a[1]);
    const freq = Object.entries(cnt).sort((a, b)=> b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const w = String(p.look || '').trim().toLowerCase(), hits = C.filter(s=> s.split(' ').includes(w)), steps = [];
    steps.push({note:`The teaching model learned from ${C.length} short sentences, ${words.length} words in all. That is every scrap of "knowledge" it has.`, view:{s:'sample', C:C.slice(0, 10)}, metrics:[['Sentences', C.length], ['Words', words.length], ['Different words', Object.keys(cnt).length]]});
    steps.push({note:`Some words are everywhere: "${esc(freq[0][0])}" appears ${freq[0][1]} times. Others appear only a few times, so the model sees far fewer examples of them.`, view:{s:'freq', freq:freq.slice(0, 10), rare:freq.slice(-6)}, metrics:freq.slice(0, 4).map(([x, n])=> [x, n])});
    steps.push({note:`${repeated.length} sentences appear more than once, like "${esc(repeated[0][0])}" (${repeated[0][1]} times). Repeated facts get learned firmly, and repeated text can be memorised word for word.`, view:{s:'dup', repeated:repeated.slice(0, 6)}, metrics:[['Sentences seen more than once', repeated.length]],
      why:'Real training sets are cleaned for exactly this: duplicates removed, junk filtered, private data stripped.'});
    steps.push({note: hits.length ? `"${esc(w)}" appears in ${hits.length} sentence${hits.length===1 ? '' : 's'}. Whatever the model "knows" about it comes from these alone.` : `"${esc(w)}" never appears, so the model knows nothing about it and cannot even read it.`, view:{s:'hits', hits:hits.slice(0, 8), w},
      metrics:[['Sentences with this word', hits.length]], deep:'Production models train on trillions of tokens of web pages, books, code and licensed or synthetic text. What is missing or wrong in that data is missing or wrong in the model.'});
    return {steps};
  },
  draw(v){
    if(v.s==='sample') return `<div class="lm-pad"><div class="lm-sent">${v.C.map((s, i)=> `<span data-k="s${i}">${lmSafe(s)}</span>`).join('')}<span>…</span></div></div>`;
    if(v.s==='freq') return `<div class="lm-pad lm-two"><div><p class="lm-cap">Most common words</p>${lmOdds(v.freq.map(([w, n])=> ({w, p:n})), {fmt:x=> String(x.p), k:'f'})}</div><div><p class="lm-cap">Rarest words</p>${lmOdds(v.rare.map(([w, n])=> ({w, p:n})), {fmt:x=> String(x.p), max:v.freq[0][1], k:'r'})}</div></div>`;
    if(v.s==='dup') return `<div class="lm-pad"><p class="lm-cap">Sentences that repeat</p>${lmOdds(v.repeated.map(([w, n])=> ({w, p:n})), {fmt:x=> x.p + '×', k:'d'})}</div>`;
    return `<div class="lm-pad"><div class="lm-sent">${v.hits.length ? v.hits.map((s, i)=> `<span data-k="h${i}">${s.split(' ').map(x=> x===v.w ? `<span class="hit">${lmSafe(x)}</span>` : lmSafe(x)).join(' ')}</span>`).join('') : '<span>No sentence contains this word.</span>'}</div></div>`;
  },
};

/* ---------- 2. Pretraining: next-word prediction from zero ---------- */
/* the lowest loss any bigram table can reach on these pairs: the average −log of each word's share after its previous word */
export function lmBigramFloor(pairs){
  const c = new Map(), n = new Map();
  pairs.forEach(([a, b])=>{ c.set(a + ' ' + b, (c.get(a + ' ' + b) || 0) + 1); n.set(a, (n.get(a) || 0) + 1); });
  return pairs.reduce((s, [a, b])=> s - Math.log(c.get(a + ' ' + b)/n.get(a)), 0) / pairs.length;
}
LM_SIMS['pretrain'] = {
  title:'A model learning to predict the next word', engine:'model',
  controls:[
    {k:'lr', type:'seg', label:'Learning rate', opts:[['5', '5 (slow)'], ['20', '20'], ['60', '60 (fast)']], def:'20'},
    {k:'after', type:'select', label:'Watch the odds after', opts:LM_WORD_OPTS(), def:'is'},
  ],
  run(p){
    const pairs = lmBigramPairs(LM.corpus), floor = lmBigramFloor(pairs), marks = [0, 1, 3, 6, 12, 25, 40], B = lmBigramTrain(pairs, {lr:+p.lr, steps:40, snaps:marks}), a = LM_IX[p.after], steps = [];
    marks.forEach((m, i)=>{
      const odds = lmTop(lmSoftmax(B.snaps[m][a]), 5);
      steps.push({note: m===0 ? `A brand-new model knows nothing: after "${esc(p.after)}" every one of the ${LM_V.length} words gets the same odds (${lmPc(1/LM_V.length)}). Its loss is ${B.curve[0].toFixed(2)}.` : `After ${m} training step${m===1 ? '' : 's'} the loss is ${B.curve[m].toFixed(2)}. After "${esc(p.after)}" it now favours "${esc(odds[0].w)}" (${lmPc(odds[0].p)}).`,
        view:{curve:B.curve, m, odds, after:p.after}, metrics:[['Training steps', m], ['Loss', B.curve[m].toFixed(3)], ['Top word after ' + p.after, m===0 ? 'none, all equal' : odds[0].w]],
        why: i===1 ? 'Each step: predict every next word in the text, measure how wrong (the loss), and nudge every score in the direction that lowers it. That is gradient descent.' : ''});
    });
    steps.push({note:`After 40 steps the loss is ${B.curve[40].toFixed(2)}. This little model only looks at one previous word (a bigram model), so even with endless training its loss cannot go below ${floor.toFixed(2)} (the best any one-word-back table can do on these stories). The teaching transformer sees the whole sentence and reached ${LMM.loss}.`, view:{curve:B.curve, m:40, odds:lmTop(lmSoftmax(B.S[a]), 5), after:p.after, cmp:true},
            metrics:[['Bigram loss now', B.curve[40].toFixed(3)], ['Best a bigram can do', floor.toFixed(3)], ['Teaching transformer', String(LMM.loss)]], deep:`Pretraining is exactly this at scale: trillions of next-word predictions, billions of weights, weeks on thousands of GPUs. The teaching transformer took ${LMM.steps} steps of Adam on its ${LMM.sentences} sentences (tools/llm/train_tiny.py).`});
    return {steps};
  },
  draw(v){
    const series = [{pts:v.curve.slice(0, v.m + 1).map((y, i)=> [i, y]), name:'bigram loss'}];
    if(v.cmp) series.push({pts:LMM.curve.map(([s, y])=> [s*40/LMM.steps, y]), cls:'alt', name:'teaching transformer (scaled)'});
    return `<div class="lm-pad lm-two">${lmCurve(series, {y0:0, at:[v.m, v.curve[v.m]], atLabel:v.curve[v.m].toFixed(2), y:'loss', x:'training steps →', label:'loss going down'})}<div><p class="lm-cap">Odds after "${lmSafe(v.after)}"</p>${lmOdds(v.odds, {k:'o'})}</div></div>`;
  },
};

/* ---------- 3. Supervised fine-tuning ---------- */
export const LM_PROBES = ['the sky is', 'the sea is', 'the snow is', 'the dog found its'];
LM_SIMS['finetune'] = {
  title:'Fine-tuning on a new example', engine:'model',
  controls:[
    {k:'mix', type:'seg', label:'Train on', opts:[['new', 'Only the new example'], ['mix', 'New example + the old stories']], def:'new'},
    {k:'fact', type:'select', label:'New example', opts:[['the sky is green .', 'the sky is green'], ['the snow is dark .', 'the snow is dark'], ['the dog found its toy .', 'the dog found its toy']], def:'the sky is green .'},
  ],
  run(p){
    const ex = lmPairs([p.fact]).slice(-2), pairs = p.mix==='mix' ? ex.concat(lmCorpusPairs()) : ex, marks = [0, 1, 2, 4, 8, 20];
    const R = lmTrainHead(pairs, {lr:.01, steps:20, snaps:marks}), probes = LM_PROBES.map(t=> [t, lmLastF(t)]), steps = [];
    const prompt = p.fact.split(' ').slice(0, -2).join(' '), want = p.fact.split(' ').slice(-2)[0];
    R.snaps.forEach((S, i)=>{
      const rows = probes.map(([t, f])=> ({t, top:lmTop(lmHeadOdds(S.H, f), 1)[0]})), mine = lmHeadOdds(S.H, lmLastF(prompt))[LM_IX[want]];
      steps.push({note: i===0 ? `Before fine-tuning, after "${esc(prompt)}" the model gives "${esc(want)}" only ${mine < .001 ? 'under 0.1%' : lmPc(mine)}. We train its last layer on ${p.mix==='mix' ? `the new example plus all ${LM.corpus.length} old sentences` : 'just the new example'}.` : `Step ${S.step}: "${esc(want)}" now has ${lmPc(mine)} after "${esc(prompt)}".`,
        view:{rows, step:S.step}, metrics:[['Step', S.step], ['Odds of ' + want, lmPc(mine)], ['Loss on the training set', S.loss.toFixed(3)]]});
    });
    const fin = probes.map(([t, f])=> [t, lmTop(lmHeadOdds(R.H, f), 1)[0]]), base = probes.map(([t, f])=> [t, lmNext(lmCheck(t).ids)[0]]);
    const changed = fin.filter(([t, x], i)=> x.w!==base[i][1].w && !p.fact.startsWith(t)).map(([t])=> t);
    steps.push({note: changed.length ? `It learned the new example, and something else changed too: ${changed.map(t=> `"${esc(t)}"`).join(', ')} now also ${changed.length===1 ? 'gets' : 'get'} a new answer (${changed.map(t=> `${esc(base.find(b=> b[0]===t)[1].w)} → ${esc(fin.find(f=> f[0]===t)[1].w)}`).join(', ')}). The model blurs similar prompts together.` : p.mix==='mix' ? `Mixed in with ${LM.corpus.length} old sentences, one new example barely moves the model: the old pattern still wins.` : 'It learned the new example and the other prompts kept their answers.',
      view:{rows:fin.map(([t, top])=> ({t, top})), base, step:20, done:true}, metrics:[['Prompts whose answer changed by accident', changed.length, changed.length ? 'bad' : 'good']],
      why:'Fine-tuning changes shared weights, so it can spill over onto related prompts, or be drowned out when the new data is a tiny share of the mix.', deep:'Here only the output layer (1,500 weights) is trained, on top of the frozen transformer. Real supervised fine-tuning usually trains all weights on thousands of example conversations written or checked by people.'});
    return {steps};
  },
  draw(v){
    return `<div class="lm-pad"><div class="lm-cmp">${v.rows.map((r, i)=> `<div class="lm-card"><h4>${lmSafe(r.t)} …</h4><span class="lm-big" data-k="p${i}">${lmSafe(r.top.w)} <small class="tnum">${lmPc(r.top.p)}</small></span>${v.base ? `<span class="lm-cap">before: ${lmSafe(v.base[i][1].w)}</span>` : ''}</div>`).join('')}</div></div>`;
  },
};

/* ---------- 4. Instruction tuning: answer, then stop ---------- */
export let LM_INSTRUCT_R = null;
export const LM_INSTRUCT = ['one two three .', 'two three four .', 'three four five .', 'four five six .'];
LM_SIMS['instruct'] = {
  title:'Teaching a format: three numbers, then stop', engine:'model',
  controls:[
    {k:'start', type:'select', label:'Prompt', opts:[['one', 'one'], ['two', 'two'], ['three', 'three']], def:'one'},
  ],
  run(p){
    /* the 4 examples are shown 4 times each (as a small dataset would repeat them over epochs), mixed with the stories
       that have no numbers, so the rest of what the model knows is kept. Trained once, then cached. */
    const R = LM_INSTRUCT_R || (LM_INSTRUCT_R = lmTrainHead([].concat(...Array(4).fill(lmPairs(LM_INSTRUCT))).concat(lmPairs(LM.corpus.filter(s=> !/\b(one|two|three|four|five|six)\b/.test(s)))), {lr:.1, steps:60}));
    const gen = (H, start)=>{ const ids = [LM_IX[LM_BOS], LM_IX[start]], log = [];
      while(ids.length < LM_CTX){ const F = lmForward(ids), pr = H ? lmHeadOdds(H, F.f[F.f.length - 1]) : F.probs[F.probs.length - 1], t = lmTop(pr, 2); ids.push(t[0].id); log.push(t); if(t[0].w==='.') break; }
      return {words:ids.slice(1).map(i=> LM_V[i]), log}; };
    const base = gen(null, p.start), tuned = gen(R.H, p.start), steps = [];
    steps.push({note:`The training examples all show the same format: three numbers, then a full stop. ${LM_INSTRUCT.map(s=> `"${esc(s)}"`).join(', ')}.`, view:{s:'ex'}});
    steps.push({note:`Before tuning, from "${esc(p.start)}" the model writes "${esc(base.words.join(' '))}": it simply continues the pattern it saw most.`, view:{s:'gen', base, tuned:null}, metrics:[['Words written', base.words.length - 1]]});
    steps.push({note:`After tuning on those ${LM_INSTRUCT.length} examples (plus the old stories so nothing else is forgotten), it writes "${esc(tuned.words.join(' '))}".`, view:{s:'gen', base, tuned}, metrics:[['Words written', tuned.words.length - 1], ['Training loss before → after', `${R.snaps[0].loss.toFixed(2)} → ${R.snaps[1].loss.toFixed(2)}`]],
      why:'Instruction tuning teaches a model how to answer (the format, the length, when to stop), using example requests paired with good replies.'});
    steps.push({note:'The same idea, at scale, turns a base model that rambles on into an assistant: it is trained on many thousands of (instruction, good response) pairs, usually in a chat format with roles.', view:{s:'gen', base, tuned, chat:true},
      deep:'Only the output layer of the teaching model is tuned here. Real instruction tuning trains all weights, and the examples are chat transcripts such as: system message, user question, assistant answer.'});
    return {steps};
  },
  draw(v){
    if(v.s==='ex') return `<div class="lm-pad"><div class="lm-sent">${LM_INSTRUCT.map((s, i)=> `<span data-k="e${i}">${lmSafe(s)}</span>`).join('')}</div></div>`;
    const row = (lab, g, home)=> lmRow(lab, g.words.map((w, i)=> lmChip(w, {k:home + i, tone:lmTone(LM_IX[w]), cls:i ? 'gen' : ''})).join(''), home);
    return `<div class="lm-pad">${row('Before tuning', v.base, 'b')}${v.tuned ? row('After tuning', v.tuned, 't') : ''}${v.chat ? `<div class="lm-flow"><span class="lm-box">system: answer briefly</span><span class="lm-ar"></span><span class="lm-box">user: count from one</span><span class="lm-ar"></span><span class="lm-box">assistant: one two three.</span></div>` : ''}</div>`;
  },
};

/* ---------- 5 and 6. Preferences: RLHF and DPO on one prompt ---------- */
/* the preference data: people compared two endings for "maya ate the …" and picked one. Both lessons use the same
   pairs; RLHF first fits a reward to them, DPO uses them directly. */
export const LM_PREF_PROMPT = 'maya ate the';
export const LM_PREFS = [['fresh', 'big'], ['fresh', 'warm'], ['sweet', 'big'], ['fresh', 'sweet'], ['warm', 'big'], ['sweet', 'warm'], ['fresh', 'big'], ['sweet', 'big']];
export function lmRewardFit(){
  const ws = [...new Set(LM_PREFS.flat())], r = Object.fromEntries(ws.map(w=> [w, 0]));
  for(let it = 0; it < 400; it++){ const g = Object.fromEntries(ws.map(w=> [w, 0]));
    LM_PREFS.forEach(([a, b])=>{ const s = 1/(1 + Math.exp(-(r[a] - r[b]))); g[a] += (1 - s); g[b] -= (1 - s); });
    ws.forEach(w=> r[w] += .1*g[w] - .01*r[w]); }
  return r;
}
LM_SIMS['rlhf'] = {
  title:'A reward model, then training toward it', engine:'model',
  controls:[{k:'beta', type:'seg', label:'How far it may drift (β, the KL penalty)', opts:[['0.2', '0.2: far'], ['1', '1'], ['5', '5: stay close']], def:'1'}],
  run(p){
    const beta = +p.beta, f = lmLastF(LM_PREF_PROMPT), ref = lmHeadOdds(lmHead0(), f), r = lmRewardFit(), ws = Object.keys(r).sort((a, b)=> r[b] - r[a]), steps = [];
    const R = w => r[w] || 0;
    /* the policy is the output layer's scores for this one prompt; ascend E[reward] − β·KL(π‖π_ref) by its exact gradient */
    let z = lmAdd(lmVM(f, LM_W.wout), LM_W.bout); const hist = [];
    for(let it = 0; it <= 60; it++){
      const pi = lmSoftmax(z), kl = pi.reduce((s, x, j)=> s + (x > 0 ? x*Math.log(x/ref[j]) : 0), 0), er = pi.reduce((s, x, j)=> s + x*R(LM_V[j]), 0);
      hist.push({pi, kl, er});
      const g = pi.map((x, j)=> x*((R(LM_V[j]) - beta*(Math.log(x/ref[j]) + 1)) - (er - beta*(kl + 1))));
      z = z.map((v, j)=> v + .5*g[j]);
    }
    const opt = (()=>{ const u = ref.map((x, j)=> x*Math.exp(R(LM_V[j])/beta)), s = u.reduce((a, b)=> a + b, 0); return u.map(x=> x/s); })();
    const show = pi => ws.map(w=> ({w, p:pi[LM_IX[w]]}));
    steps.push({note:`People compared endings for "${esc(LM_PREF_PROMPT)} …" ${LM_PREFS.length} times and picked the one they liked better, for example "${esc(LM_PREFS[0][0])}" over "${esc(LM_PREFS[0][1])}".`, view:{s:'prefs'}});
    steps.push({note:`First, fit a reward model so that preferred endings score higher (the Bradley-Terry rule: chance a beats b = sigmoid(reward a − reward b)). Here: ${ws.map(w=> `${esc(w)} ${lmF(r[w])}`).join(', ')}.`, view:{s:'reward', r, ws}, metrics:ws.map(w=> ['Reward ' + w, lmF(r[w])])});
    [0, 5, 20, 60].forEach(i=> steps.push({note: i===0 ? `Then start from the model as it is. It gives ${show(hist[0].pi).map(x=> `${esc(x.w)} ${lmPc(x.p)}`).join(', ')}.` : `Training step ${i}: expected reward ${lmF(hist[i].er)}, drift from the original (KL) ${lmF(hist[i].kl, 3)}.`,
      view:{s:'policy', cur:show(hist[i].pi), ref:show(ref)}, metrics:[['Expected reward', lmF(hist[i].er)], ['KL from original', lmF(hist[i].kl, 3)]]}));
    steps.push({note:`With β = ${p.beta} the trained odds settle at ${show(hist[60].pi).map(x=> `${esc(x.w)} ${lmPc(x.p)}`).join(', ')}. A bigger β keeps the model closer to where it started.`, view:{s:'policy', cur:show(hist[60].pi), ref:show(ref)},
      metrics:[['Expected reward', lmF(hist[60].er)], ['KL from original', lmF(hist[60].kl, 3)], ['Best possible at this β: ' + ws[0], lmPc(opt[LM_IX[ws[0]]])]],
      why:'Without the penalty the model would put everything on the top-reward answer, and would learn to exploit flaws in the reward model.', deep:'Real RLHF fits the reward model as a neural network over whole answers, and updates every weight with an algorithm such as PPO, sampling answers as it goes. This is the same objective on one prompt\'s next word, solved exactly.'});
    return {steps};
  },
  draw(v){
    if(v.s==='prefs') return `<div class="lm-pad"><div class="lm-sent">${LM_PREFS.map(([a, b], i)=> `<span data-k="q${i}">${lmSafe(LM_PREF_PROMPT)} <span class="hit">${lmSafe(a)}</span> … preferred over ${lmSafe(b)}</span>`).join('')}</div></div>`;
    if(v.s==='reward') return `<div class="lm-pad">${lmOdds(v.ws.map(w=> ({w, p:v.r[w] - Math.min(...v.ws.map(x=> v.r[x])) + .2})), {fmt:x=> lmF(v.r[x.w]), k:'r'})}</div>`;
    return `<div class="lm-pad lm-two"><div><p class="lm-cap">Original model</p>${lmOdds(v.ref, {k:'ref', max:1})}</div><div><p class="lm-cap">After preference training</p>${lmOdds(v.cur, {k:'cur', max:1, mark:[v.cur.slice().sort((a, b)=> b.p - a.p)[0].w]})}</div></div>`;
  },
};
LM_SIMS['dpo'] = {
  title:'Learning from preferences directly', engine:'model',
  controls:[{k:'beta', type:'seg', label:'β (how strongly to stay near the original)', opts:[['0.2', '0.2'], ['1', '1'], ['5', '5']], def:'1'}],
  run(p){
    const beta = +p.beta, f = lmLastF(LM_PREF_PROMPT), ref = lmHeadOdds(lmHead0(), f), lr = Math.log, steps = [];
    let z = lmAdd(lmVM(f, LM_W.wout), LM_W.bout); const hist = [];
    const lossOf = pi => LM_PREFS.reduce((s, [a, b])=>{ const m = beta*((lr(pi[LM_IX[a]]) - lr(ref[LM_IX[a]])) - (lr(pi[LM_IX[b]]) - lr(ref[LM_IX[b]]))); return s + Math.log(1 + Math.exp(-m)); }, 0) / LM_PREFS.length;
    for(let it = 0; it <= 80; it++){
      const pi = lmSoftmax(z); hist.push({pi, loss:lossOf(pi)});
      const g = new Array(z.length).fill(0);
      LM_PREFS.forEach(([a, b])=>{ const ia = LM_IX[a], ib = LM_IX[b], m = beta*((lr(pi[ia]) - lr(ref[ia])) - (lr(pi[ib]) - lr(ref[ib]))), s = 1/(1 + Math.exp(m));
        /* d log π(a)/dz = onehot(a) − π, so the difference of the two is onehot(a) − onehot(b) */
        g[ia] += beta*s/LM_PREFS.length; g[ib] -= beta*s/LM_PREFS.length; });
      z = z.map((v, j)=> v + 2*g[j]);
    }
    const ws = [...new Set(LM_PREFS.flat())], show = pi => ws.map(w=> ({w, p:pi[LM_IX[w]]})).sort((a, b)=> b.p - a.p);
    [0, 5, 20, 80].forEach(i=> steps.push({note: i===0 ? `DPO skips the reward model. It reads each pair (preferred, rejected) and nudges the model to raise the preferred ending's odds relative to the rejected one's, measured against the original model. Loss now: ${lmLossTxt(hist[0].loss)}.` : `Step ${i}: loss ${lmLossTxt(hist[i].loss)}. ${show(hist[i].pi).map(x=> `${esc(x.w)} ${lmPc(x.p)}`).join(', ')}.`,
      view:{cur:show(hist[i].pi), ref:show(ref), i}, metrics:[['DPO loss', lmLossTxt(hist[i].loss)], ...show(hist[i].pi).slice(0, 2).map(x=> [x.w, lmPc(x.p)])],
      why: i===0 ? 'The loss for a pair is −log sigmoid(β × (how much more the model now likes the preferred ending than the original did − the same for the rejected one)).' : ''}));
    const fin = show(hist[80].pi), best = Object.entries(lmRewardFit()).sort((a, b)=> b[1] - a[1])[0][0];
    steps.push({note: fin[0].w===best ? `One training loop, no separate reward model and no sampling, yet the ending people preferred most ends up on top: ${fin.map(x=> `${esc(x.w)} ${lmPc(x.p)}`).join(', ')}.` : `The loss is already tiny, yet "${esc(fin[0].w)}" is still on top (${fin.map(x=> `${esc(x.w)} ${lmPc(x.p)}`).join(', ')}). DPO only asks each preferred ending to gain compared with the original model; with β = ${p.beta} a small gain already counts as enough, so training stops pushing.`, view:{cur:fin, ref:show(ref), i:80},
      deep:'DPO (Direct Preference Optimization, 2023) is popular because it is simpler and more stable than RLHF with PPO. Here only one prompt\'s next-word scores are trained, by exact gradients.'});
    return {steps};
  },
  draw(v){ return `<div class="lm-pad lm-two"><div><p class="lm-cap">Original model</p>${lmOdds(v.ref, {k:'ref', max:1})}</div><div><p class="lm-cap">After step ${v.i}</p>${lmOdds(v.cur, {k:'cur', max:1, mark:[v.cur[0].w]})}</div></div>`; },
};

/* ---------- 7. Transfer learning: reuse what the model learned for a new job ---------- */
export const LM_TOPICS = {animals:['the cat slept in the house', 'the fox ran in the park', 'the bee found its hive', 'the bird lost its nest'], food:['anna ate the warm soup', 'ben ate the big apple', 'leo ate the fresh bread', 'maya ate the sweet egg'], colours:['the sky is blue', 'the grass is green', 'the snow is white', 'the sun is yellow'], numbers:['one two three', 'two three four five', 'three four five', 'four five six']};
export const LM_TOPIC_TEST = [['the dog loved its bone', 'animals'], ['maya ate the big cake', 'food'], ['the night is dark', 'colours'], ['five six', 'numbers'], ['the fox played in the river', 'animals'], ['ben ate the sweet apple', 'food'], ['the sea is blue', 'colours'], ['six five four', 'numbers'], ['the cat lost its toy', 'animals'], ['the grass is dark', 'colours'], ['leo fed the bee', 'animals'], ['anna saw the white snow', 'colours']];
LM_SIMS['transfer'] = {
  title:'Reusing the model for a new job', engine:'model',
  controls:[{k:'n', type:'seg', label:'Training examples per topic', opts:[['1', '1'], ['2', '2'], ['4', '4']], def:'1'}],
  run(p){
    const T = Object.keys(LM_TOPICS), n = +p.n, steps = [];
    /* the feature for a sentence: the average of the frozen model's final vectors over its words, scaled to length 1 */
    const feat = s => { const F = lmForward(lmCheck(s).ids); const v = new Array(LM_D).fill(0); F.f.slice(1).forEach(x=> x.forEach((y, i)=> v[i] += y/(F.f.length - 1))); const n = lmLen(v) || 1; return v.map(x=> x/n); };
    const bow = s => { const v = new Array(LM_V.length).fill(0); lmWords(s).ids.forEach(i=> v[i] = 1); return v; };
    const train = (fx, dim)=>{ const W = Array.from({length:dim}, ()=> new Array(T.length).fill(0)), data = T.flatMap((t, k)=> LM_TOPICS[t].slice(0, n).map(s=> [fx(s), k]));
      for(let it = 0; it < 300; it++){ const G = W.map(r=> r.map(()=> 0)); data.forEach(([x, k])=>{ const pr = lmSoftmax(lmVM(x, W)); x.forEach((xi, i)=>{ if(xi) pr.forEach((q, c)=> G[i][c] += xi*(q - (c===k ? 1 : 0))/data.length); }); }); W.forEach((r, i)=> r.forEach((_, c)=> W[i][c] -= .5*G[i][c])); }
      return s => lmSoftmax(lmVM(fx(s), W)); };
    const mT = train(feat, LM_D), mB = train(bow, LM_V.length);
    const score = m => LM_TOPIC_TEST.map(([s, t])=>{ const pr = m(s), k = pr.indexOf(Math.max(...pr)); return {s, want:t, got:T[k], ok:T[k]===t}; });
    const rT = score(mT), rB = score(mB), acc = r => r.filter(x=> x.ok).length;
    steps.push({note:`A new job: sort sentences into ${T.length} topics (${T.join(', ')}). We have only ${n} labelled example${n===1 ? '' : 's'} per topic.`, view:{s:'ex', n}});
    steps.push({note:`From scratch: a classifier that only sees which words appear. On ${LM_TOPIC_TEST.length} new sentences it gets ${acc(rB)} right.`, view:{s:'res', r:rB, lab:'From scratch (word list)'}, metrics:[['Correct, from scratch', `${acc(rB)} of ${LM_TOPIC_TEST.length}`]]});
    steps.push({note:`Transfer: keep the teaching model frozen, use its final vectors as features, and train only a tiny new layer on top. It gets ${acc(rT)} right.`, view:{s:'res', r:rT, lab:'Reusing the model (transfer)'}, metrics:[['Correct, transfer', `${acc(rT)} of ${LM_TOPIC_TEST.length}`], ['Correct, from scratch', `${acc(rB)} of ${LM_TOPIC_TEST.length}`]],
      why:'The model already learned that apple and cake behave alike, so a label on one helps the other. A classifier from scratch has no such head start.'});
    steps.push({note: acc(rT) > acc(rB) ? `Reusing what the model learned wins, ${acc(rT)} to ${acc(rB)}, with the same few examples.` : acc(rT)===acc(rB) ? `With this many examples both get ${acc(rT)}. Reuse helps most when examples are scarce: try 1 per topic.` : `Here the word list does better, ${acc(rB)} to ${acc(rT)}: this teaching model is tiny and its vectors are rough. With fewer examples per topic the picture changes.`,
      view:{s:'both', rT, rB}, deep:'This is transfer learning: pretraining once, then reusing the model for many jobs with little data. Fine-tuning, LoRA and embedding-based search are all forms of it.'});
    return {steps};
  },
  draw(v){
    if(v.s==='ex') return `<div class="lm-pad lm-cmp">${Object.entries(LM_TOPICS).map(([t, ss])=> `<div class="lm-card"><h4>${lmSafe(t)}</h4><div class="lm-sent">${ss.slice(0, v.n).map(s=> `<span>${lmSafe(s)}</span>`).join('')}</div></div>`).join('')}</div>`;
    const tbl = (r, lab)=> `<div class="lm-card"><h4>${lmSafe(lab)} · ${r.filter(x=> x.ok).length} of ${r.length}</h4><div class="lm-sent">${r.map(x=> `<span>${x.ok ? '✓' : '✗'} ${lmSafe(x.s)} → ${lmSafe(x.got)}</span>`).join('')}</div></div>`;
    if(v.s==='res') return `<div class="lm-pad">${tbl(v.r, v.lab)}</div>`;
    return `<div class="lm-pad lm-cmp">${tbl(v.rB, 'From scratch')}${tbl(v.rT, 'Transfer')}</div>`;
  },
};

/* ---------- 8. LoRA ---------- */
LM_SIMS['lora'] = {
  title:'Fine-tuning with a small low-rank update', engine:'model',
  controls:[{k:'r', type:'seg', label:'Rank r', opts:[['1', '1'], ['2', '2'], ['4', '4'], ['8', '8']], def:'2'}],
  run(p){
    const r = +p.r, ex = lmPairs(['the sky is green .']).slice(-2), full = lmTrainHead(ex, {lr:.01, steps:20}), lo = lmTrainHead(ex, {mode:'lora', r, lr:.02, steps:30, snaps:[0, 2, 5, 10, 30]});
    const nFull = LM_D*LM_V.length + LM_V.length, nLo = r*(LM_D + LM_V.length), probes = LM_PROBES.map(t=> [t, lmLastF(t)]), steps = [];
    steps.push({note:`Full fine-tuning of the output layer changes all ${nFull.toLocaleString('en-US')} of its numbers. LoRA freezes them and learns two thin matrices instead: A (${LM_D}×${r}) and B (${r}×${LM_V.length}), whose product is added to the layer.`, view:{s:'shape', r}, metrics:[['Numbers trained, full', nFull.toLocaleString('en-US')], ['Numbers trained, LoRA r=' + r, nLo], ['Share', lmPc(nLo/nFull)]]});
    lo.snaps.forEach(S=> steps.push({note:`LoRA step ${S.step}: loss ${S.loss.toFixed(3)}. "the sky is" → ${esc(lmTop(lmHeadOdds(S.H, probes[0][1]), 1)[0].w)} ${lmPc(lmTop(lmHeadOdds(S.H, probes[0][1]), 1)[0].p)}.`, view:{s:'probes', rows:probes.map(([t, f])=> ({t, a:lmTop(lmHeadOdds(S.H, f), 1)[0], b:lmTop(lmHeadOdds(full.H, f), 1)[0]})), r},
      metrics:[['LoRA step', S.step], ['Loss', S.loss.toFixed(3)]]}));
    steps.push({note:`Both reach the new answer. LoRA trained ${nLo} numbers, ${lmPc(nLo/nFull)} as many, and its update can be stored separately and switched on or off.`, view:{s:'probes', rows:probes.map(([t, f])=> ({t, a:lmTop(lmHeadOdds(lo.H, f), 1)[0], b:lmTop(lmHeadOdds(full.H, f), 1)[0]})), r},
      why:'Changes needed for a new task tend to be "low rank": a few directions matter. So a thin A·B can capture them with far fewer numbers.', deep:'For a 7-billion-weight model, LoRA with r = 8 on the attention matrices often trains well under 1% of the weights, so one GPU can fine-tune a model that would otherwise need many, and one base model can serve many small adapters.'});
    return {steps};
  },
  draw(v){
    if(v.s==='shape') return `<div class="lm-pad"><div class="lm-flow"><span class="lm-box">W: ${LM_D} × ${LM_V.length} (frozen)</span><span class="lm-ar"></span><span class="lm-box">+ A: ${LM_D} × ${v.r}</span><span class="lm-ar"></span><span class="lm-box">· B: ${v.r} × ${LM_V.length}</span></div>
      <div class="lm-two"><div><p class="lm-cap">A (${LM_D}×${v.r})</p><div class="lm-grid" style="--n:${v.r}">${Array.from({length:LM_D*v.r}, ()=> '<i class="on"></i>').join('')}</div></div><div><p class="lm-cap">B (${v.r}×${LM_V.length})</p><div class="lm-grid" style="--n:${LM_V.length};grid-template-columns:repeat(${LM_V.length},5px)">${Array.from({length:LM_V.length*v.r}, ()=> '<i class="on" style="height:8px"></i>').join('')}</div></div></div></div>`;
    return `<div class="lm-pad"><div class="lm-cmp">${v.rows.map((x, i)=> `<div class="lm-card"><h4>${lmSafe(x.t)} …</h4><span class="lm-big" data-k="a${i}">${lmSafe(x.a.w)} <small class="tnum">${lmPc(x.a.p)}</small></span><span class="lm-cap">LoRA r=${v.r} · full fine-tune: ${lmSafe(x.b.w)}</span></div>`).join('')}</div></div>`;
  },
};

/* ---------- 9. Quantization ---------- */
LM_SIMS['quant'] = {
  title:'Storing the weights in fewer bits', engine:'model',
  controls:[{k:'bits', type:'seg', label:'Bits per weight', opts:[['8', '8'], ['4', '4'], ['3', '3'], ['2', '2']], def:'4'}],
  run(p){
    const bits = +p.bits, W2 = lmQuantWeights(bits), probes = ['the sky is', 'the dog found its', 'anna ate the sweet', 'one two three'], steps = [];
    const mats = Object.keys(W2), n = mats.reduce((s, k)=> s + LM_W[k].flat().length, 0), rows = mats.reduce((s, k)=> s + LM_W[k].length, 0);
    const row = LM_W.wq[0], q = 2**(bits - 1) - 1, sc = Math.max(...row.map(Math.abs))/q;
    const base = probes.map(t=> lmNext(lmCheck(t).ids)[0]), after = lmWithWeights(W2, ()=> probes.map(t=> lmNext(lmCheck(t).ids)));
    const agree = (()=>{ let same = 0, tot = 0; const full = LM.corpus.map(s=> lmForward(lmCheck(s).ids).probs); lmWithWeights(W2, ()=> LM.corpus.forEach((s, i)=>{ lmForward(lmCheck(s).ids).probs.forEach((pr, t)=>{ tot++; const a = full[i][t]; if(pr.indexOf(Math.max(...pr))===a.indexOf(Math.max(...a))) same++; }); })); return same/tot; })();
    steps.push({note:`Each weight is normally a 32-bit number. Quantizing to ${bits} bits keeps one scale per row and rounds every weight to one of ${2*q + 1} whole steps.`, view:{s:'row', row, sc, bits}, metrics:[['Levels per weight', 2*q + 1], ['Scale of this row', lmF(sc, 4)]], log:[['first weights of Wq row 0', row.slice(0, 6).map(x=> lmF(x, 3)).join(' ')], [`as ${bits}-bit steps`, row.slice(0, 6).map(x=> Math.round(x/sc)).join(' ')]]});
    steps.push({note:`The ${n.toLocaleString('en-US')} matrix weights shrink from ${(n*4/1024).toFixed(1)} KB to ${(n*bits/8/1024 + rows*2/1024).toFixed(1)} KB (including the ${rows} row scales).`, view:{s:'size', n, bits, rows}, metrics:[['Size at 32 bits', (n*4/1024).toFixed(1) + ' KB'], [`Size at ${bits} bits`, (n*bits/8/1024 + rows*2/1024).toFixed(1) + ' KB']]});
    steps.push({note:`Same prompts, quantized weights: ${probes.map((t, i)=> `"${esc(t)}" → ${esc(after[i][0].w)} ${lmPc(after[i][0].p)}`).join(', ')}.`, view:{s:'cmp', probes, base, after:after.map(a=> a[0])},
      metrics:[['Top word unchanged, over the whole corpus', lmPc(agree), agree > .95 ? 'good' : agree < .8 ? 'bad' : '']], why: bits <= 2 ? 'At 2 bits each weight can only be −1, 0 or +1 times its scale: too coarse, and answers break.' : 'Rounding adds a little noise to every weight. Down to about 4 bits most answers survive.',
      deep:'Real models are often served in 8 or 4 bits to fit on smaller GPUs and run faster, using smarter schemes (per-group scales, outlier handling, GPTQ, AWQ). The teaching model uses simple per-row rounding.'});
    return {steps};
  },
  draw(v){
    if(v.s==='row'){ const r = v.row.slice(0, 12); return `<div class="lm-pad">${lmRow('32-bit', lmVec(r, {nums:true, dec:2, k:'r'}), 'a')}${lmRow(v.bits + '-bit', lmVec(r.map(x=> Math.round(x/v.sc)*v.sc), {nums:true, dec:2, k:'q'}), 'b')}</div>`; }
    if(v.s==='size') return `<div class="lm-pad">${lmOdds([{w:'32-bit', p:v.n*4}, {w:v.bits + '-bit', p:v.n*v.bits/8 + v.rows*2}], {fmt:x=> (x.p/1024).toFixed(1) + ' KB', k:'s'})}</div>`;
    return `<div class="lm-pad"><div class="lm-cmp">${v.probes.map((t, i)=> `<div class="lm-card${v.after[i].w!==v.base[i].w ? ' on' : ''}"><h4>${lmSafe(t)} …</h4><span class="lm-big" data-k="q${i}">${lmSafe(v.after[i].w)} <small class="tnum">${lmPc(v.after[i].p)}</small></span><span class="lm-cap">full precision: ${lmSafe(v.base[i].w)} ${lmPc(v.base[i].p)}</span></div>`).join('')}</div></div>`;
  },
};

/* ---------- 10. Distillation ---------- */
export const LM_DISTILL = {};
LM_SIMS['distill'] = {
  title:'A small student learning from a teacher', engine:'model',
  controls:[{k:'from', type:'seg', label:'The student learns from', opts:[['hard', 'The text: one right word'], ['soft', 'The teacher\'s odds']], def:'soft'}],
  run(p){
    /* the student is a bigram model (it sees one previous word); the teacher is the teaching transformer (it sees all) */
    const hard = lmBigramPairs(LM.corpus), soft = [];
    LM.corpus.forEach(s=>{ const ids = lmCheck(s).ids, F = lmForward(ids); for(let t = 0; t + 1 < ids.length; t++) soft.push([ids[t], ids[t + 1], F.probs[t]]); });
    const agreeOf = S => soft.filter(([a, , t])=>{ const s = lmSoftmax(S[a]); return s.indexOf(Math.max(...s))===t.indexOf(Math.max(...t)); }).length / soft.length;
    /* both students are trained (cached), so the lesson can compare them */
    const fit = k => LM_DISTILL[k] || (LM_DISTILL[k] = lmBigramTrain(k==='soft' ? soft : hard, {lr:40, steps:40}).S);
    const S = fit(p.from), other = p.from==='soft' ? 'hard' : 'soft', agree = agreeOf(S), agree2 = agreeOf(fit(other)), steps = [];
    const a = LM_IX['ate'], tAvg = (()=>{ const rows = soft.filter(x=> x[0]===a); const m = new Array(LM_V.length).fill(0); rows.forEach(r=> r[2].forEach((x, j)=> m[j] += x/rows.length)); return m; })();
    steps.push({note:'The teacher is the teaching transformer. The student is a much smaller model that only looks at the previous word.', view:{s:'who'}, metrics:[['Teacher weights', LMM.params.toLocaleString('en-US')], ['Student scores', (LM_V.length*LM_V.length).toLocaleString('en-US')]]});
    steps.push({note: p.from==='soft' ? 'Instead of only the one word that came next, the student copies the teacher\'s whole spread of odds. After "ate", the teacher\'s odds say "the" is almost certain, and which other words are plausible.' : 'The student learns from the text alone: after each word, the one word that really came next, and nothing about what else was plausible.',
      view:{s:'tgt', t:lmTop(tAvg, 5)}, why:'Soft odds carry more information per example: they say which wrong answers are nearly right.'});
    steps.push({note:`After training, the student picks the same top word as the teacher ${lmPc(agree)} of the time over the stories. A student trained on ${p.from==='soft' ? 'the text alone' : 'the teacher\'s odds'} agrees ${lmPc(agree2)} of the time.`, view:{s:'res', st:lmTop(lmSoftmax(S[a]), 5), t:lmTop(tAvg, 5)}, metrics:[['Agrees with the teacher', lmPc(agree)], ['Trained on', p.from==='soft' ? "teacher's odds" : 'the text']],
      deep:'Distillation is how small, fast models (for phones or cheap high-volume jobs) are made from large ones. The student can never see more context than its own design allows, which is why it cannot match the teacher everywhere.'});
    return {steps};
  },
  draw(v){
    if(v.s==='who') return `<div class="lm-pad"><div class="lm-flow"><span class="lm-box">Teacher: transformer, reads the whole sentence</span><span class="lm-ar"></span><span class="lm-box">its odds</span><span class="lm-ar"></span><span class="lm-box">Student: reads one previous word</span></div></div>`;
    if(v.s==='tgt') return `<div class="lm-pad"><p class="lm-cap">Teacher's average odds after "ate"</p>${lmOdds(v.t, {k:'t'})}</div>`;
    return `<div class="lm-pad lm-two"><div><p class="lm-cap">Teacher after "ate"</p>${lmOdds(v.t, {k:'t'})}</div><div><p class="lm-cap">Student after "ate"</p>${lmOdds(v.st, {k:'s'})}</div></div>`;
  },
};

/* ---------- 11. Model evaluation ---------- */
export const LM_HELDOUT = ['the cat played in the river .', 'maya saw the fox in the garden .', 'leo fed the bird .', 'ben ate the sweet bread .', 'the bee walked in the house .', 'anna slept in the garden .'];
LM_SIMS['evaluate'] = {
  title:'Measuring a model on text it has not seen', engine:'model',
  controls:[{k:'set', type:'seg', label:'Measure on', opts:[['train', 'Training sentences'], ['held', 'New sentences']], def:'held'}],
  run(p){
    const known = new Set(LM.corpus);
    const measure = list=>{ let nll = 0, n = 0, hit = 0; list.forEach(s=>{ const ids = lmCheck(s).ids, F = lmForward(ids); for(let t = 0; t + 1 < ids.length; t++){ const pr = F.probs[t]; nll -= Math.log(pr[ids[t + 1]]); n++; if(pr.indexOf(Math.max(...pr))===ids[t + 1]) hit++; } }); return {loss:nll/n, ppl:Math.exp(nll/n), acc:hit/n, n}; };
    const tr = measure(LM.corpus), ho = measure(LM_HELDOUT), use = p.set==='train' ? tr : ho, steps = [];
    const mc = [['the sky is', ['blue', 'green', 'dark']], ['the fox loved its', ['den', 'nest', 'bone']], ['one two three', ['four', 'six', 'two']], ['anna ate the', ['warm', 'river', 'bee']]];
    const mcr = mc.map(([q, opts])=>{ const pr = lmNext(lmCheck(q).ids); const sc = opts.map(o=> pr.find(x=> x.w===o).p); return {q, opts, sc, pick:opts[sc.indexOf(Math.max(...sc))], ok:sc.indexOf(Math.max(...sc))===0}; });
    steps.push({note:`The ${LM_HELDOUT.length} held-out sentences use only words the model knows, but none of them is in its training text.`, view:{s:'sets'}, metrics:[['Held-out sentences also in the training text', LM_HELDOUT.filter(s=> known.has(s)).length]]});
    steps.push({note:`On ${p.set==='train' ? 'its training sentences' : 'the new sentences'}: average loss ${use.loss.toFixed(3)}, perplexity ${use.ppl.toFixed(2)}, top-word accuracy ${lmPc(use.acc)} over ${use.n} predictions.`, view:{s:'num', tr, ho, on:p.set},
      metrics:[['Loss', use.loss.toFixed(3)], ['Perplexity', use.ppl.toFixed(2)], ['Top-word accuracy', lmPc(use.acc)]], why:'Perplexity is e^loss: roughly how many words the model is choosing between at each step. Lower is better.'});
    steps.push({note:`Perplexity ${tr.ppl.toFixed(2)} on its training text against ${ho.ppl.toFixed(2)} on new text: the model is ${ho.ppl > tr.ppl*1.2 ? 'noticeably worse on text it has not seen, a sign it partly memorised' : 'about as good on new text'}.`, view:{s:'num', tr, ho, on:'both'}, metrics:[['Perplexity, training', tr.ppl.toFixed(2)], ['Perplexity, new', ho.ppl.toFixed(2)]]});
    steps.push({note:`A tiny benchmark: ${mc.length} multiple-choice questions, answered by picking the option the model gives the highest odds. It gets ${mcr.filter(x=> x.ok).length} of ${mc.length}.`, view:{s:'mc', mcr},
      metrics:[['Benchmark score', `${mcr.filter(x=> x.ok).length} of ${mc.length}`]], deep:'Real evaluations combine held-out loss, benchmarks (knowledge, maths, code), human or model-graded comparisons, and safety tests. A benchmark that leaked into the training data scores falsely high.'});
    return {steps};
  },
  draw(v){
    if(v.s==='sets') return `<div class="lm-pad lm-cmp"><div class="lm-card"><h4>Training (sample)</h4><div class="lm-sent">${LM.corpus.slice(0, 6).map(s=> `<span>${lmSafe(s)}</span>`).join('')}</div></div><div class="lm-card on"><h4>New, held out</h4><div class="lm-sent">${LM_HELDOUT.map(s=> `<span>${lmSafe(s)}</span>`).join('')}</div></div></div>`;
    if(v.s==='num') return `<div class="lm-pad">${lmOdds([{w:'training', p:v.tr.ppl}, {w:'new', p:v.ho.ppl}].filter(x=> v.on==='both' || (v.on==='train' ? x.w==='training' : x.w==='new')), {fmt:x=> 'perplexity ' + x.p.toFixed(2), k:'pp', max:Math.max(v.tr.ppl, v.ho.ppl)})}</div>`;
    return `<div class="lm-pad"><div class="lm-cmp">${v.mcr.map(x=> `<div class="lm-card${x.ok ? '' : ' on'}"><h4>${lmSafe(x.q)} … (answer: ${lmSafe(x.opts[0])})</h4>${lmOdds(x.opts.map((o, i)=> ({w:o, p:x.sc[i]})), {mark:[x.pick], k:'m' + x.q})}</div>`).join('')}</div></div>`;
  },
};

/* ---------- 12. Training versus inference ---------- */
LM_SIMS['train-infer'] = {
  title:'What training costs compared with using the model', engine:'model',
  controls:[{k:'tokens', type:'range', label:'Tokens in one input', min:2, max:LM_CTX, def:8}],
  run(p){
    const T = p.tokens, D = LM_D, Hd = LMM.hidden, V = LM_V.length;
    /* exact multiply-adds of one forward pass of the teaching model, from its shapes */
    const proj = T*D*D*4, attn = 2*LM_H*(T*(T + 1)/2)*LM_DH, mlp = T*(D*Hd + Hd*D), out = T*D*V, fwd = proj + attn + mlp + out;
    const steps = [];
    steps.push({note:`Using the model (inference) on ${T} tokens is one forward pass: ${fwd.toLocaleString('en-US')} multiply-adds, counted from the model's shapes.`, view:{parts:[['Q, K, V, output projections', proj], ['attention scores and blending', attn], ['feed-forward', mlp], ['output layer', out]], s:'fwd'},
      metrics:[['Forward multiply-adds', fwd.toLocaleString('en-US')]], log:[['Q,K,V,O', `${T} × ${D} × ${D} × 4 = ${proj}`], ['attention', `2 × ${LM_H} heads × ${T*(T + 1)/2} pairs × ${LM_DH} = ${attn}`], ['feed-forward', `${T} × (${D}×${Hd} + ${Hd}×${D}) = ${mlp}`], ['output', `${T} × ${D} × ${V} = ${out}`]]});
    steps.push({note:`Training also needs the backward pass, which costs about twice the forward pass, so each training example costs about ${(3*fwd).toLocaleString('en-US')}: three times as much.`, view:{parts:[['forward', fwd], ['backward (about 2×)', 2*fwd]], s:'train'},
      metrics:[['Training multiply-adds per example', (3*fwd).toLocaleString('en-US')]], why:'Backward computes how each weight affected the loss: roughly one pass for the gradients of the activations and one for the weights.'});
    steps.push({note:`Memory differs too. Inference keeps the ${LMM.params.toLocaleString('en-US')} weights (${(LMM.params*4/1024).toFixed(1)} KB at 32 bits). Training also keeps a gradient and two Adam numbers for every weight, and every intermediate result of the forward pass: about 4× the weights before activations.`, view:{parts:[['weights', LMM.params*4], ['gradients', LMM.params*4], ['Adam moments', LMM.params*8]], s:'mem'},
      metrics:[['Inference: weights', (LMM.params*4/1024).toFixed(1) + ' KB'], ['Training: weights + gradients + Adam', (LMM.params*16/1024).toFixed(1) + ' KB']],
      deep:'A widely used estimate for large models: training costs about 6 × weights × training tokens floating-point operations, and generating one token costs about 2 × weights. Training happens once; inference happens for every request, which is why serving costs dominate for popular models.'});
    return {steps};
  },
  draw(v){ return `<div class="lm-pad">${lmOdds(v.parts.map(([w, n])=> ({w, p:n})), {fmt:x=> v.s==='mem' ? (x.p/1024).toFixed(1) + ' KB' : x.p.toLocaleString('en-US'), k:v.s})}</div>`; },
};
