/* 60-llm-3-xf.js: simulations for track 2, "Inside a transformer". Every number is from a real forward pass of the
   teaching model (lmForward), so changing the sentence changes every picture. */
import { esc } from './00-core.js';
import { LMM, LM_BOS, LM_CTX, LM_D, LM_DH, LM_H, LM_IX, LM_V, lmDraw, lmFilter, lmForward, lmLen, lmNext, lmRng } from './60-llm-0-engine.js';
import { LM_SIMS, lmCheck, lmChip, lmF, lmHeat, lmOdds, lmPc, lmRow, lmSafe, lmTone, lmVec } from './60-llm-1-kit.js';
export const lmLab = w => w===LM_BOS ? 'start' : w;
export const LM_HEAD_OPTS = [['0', 'Head 1'], ['1', 'Head 2']];
/* the head that puts the most weight on one earlier word for the last token: the clearest one to show first */
export function lmSharpHead(F){ const n = F.ids.length - 1; let best = 0, bv = -1; F.heads.forEach((H, h)=>{ const m = Math.max(...H.att[n].slice(1)); if(m > bv){ bv = m; best = h; } }); return best; }

/* ---------- 10. Attention: which earlier words matter for this one? ---------- */
LM_SIMS['attention'] = {
  title:'Which earlier words does the last word look at?', engine:'model',
  controls:[{k:'text', type:'text', label:'Text (words from the stories)', def:'the dog found its'}],
  run(p){
    const P = lmCheck(p.text), F = lmForward(P.ids), n = F.ids.length - 1, h = lmSharpHead(F), row = F.heads[h].att[n], nx = lmNext(P.ids).slice(0, 4), steps = [];
    const order = row.map((w, j)=> [w, j]).sort((a, b)=> b[0] - a[0]), top = order[0][1];
    steps.push({note:`To guess what comes after "${esc(F.words[n])}", the model needs to know which earlier words matter. Attention gives each earlier word a weight, and the weights add up to 100%.`, view:{F, h, n, show:false}});
    steps.push({note:`Head ${h + 1} of the model puts ${lmPc(row[top])} of its attention on "${esc(lmLab(F.words[top]))}".`, view:{F, h, n, show:true},
      metrics:row.map((w, j)=> [lmLab(F.words[j]) + ' (' + j + ')', lmPc(w)]), why:'Nobody wrote this rule. The model learned that looking back at that word made its guesses better on the training sentences.'});
    steps.push({note:`The words' information is blended by those weights and passed on. Now the model expects "${esc(nx[0].w)}" (${lmPc(nx[0].p)}).`, view:{F, h, n, show:true, odds:nx}, metrics:[['Best guess', nx[0].w], ['Its odds', lmPc(nx[0].p)]],
      deep:'The other head attends differently. Lesson "Multi-head attention" shows both side by side, and "Query, key and value" shows how each weight is calculated.'});
    return {steps};
  },
  draw(v){
    const {F, h, n} = v, row = F.heads[h].att[n];
    return `<div class="lm-pad"><div class="lm-arcs" style="--n:${F.ids.length}">${F.words.map((w, j)=> `<div class="lm-arc-c${j===n ? ' me' : ''}">
        <span class="lm-arc-w" style="--a:${v.show && j <= n ? (row[j]*100).toFixed(0) : 0}%">${v.show && j < n + 1 ? `<i class="tnum">${lmPc(row[j])}</i>` : ''}</span>${lmChip(lmLab(w), {k:'w' + j, tone:lmTone(F.ids[j]), cls:j===n ? 'cur' : ''})}</div>`).join('')}</div>
      ${v.odds ? lmRow('Next word odds', lmOdds(v.odds), 'b') : ''}</div>`;
  },
};

/* ---------- 11. Self-attention: every word attends to every earlier word ---------- */
LM_SIMS['self-attention'] = {
  title:'The whole attention table, row by row', engine:'model',
  controls:[
    {k:'text', type:'text', label:'Text (words from the stories)', def:'the bee lost its hive'},
    {k:'head', type:'seg', label:'Head', opts:LM_HEAD_OPTS, def:'1'},
  ],
  run(p){
    const P = lmCheck(p.text), F = lmForward(P.ids), h = +p.head, H = F.heads[h], T = F.ids.length, steps = [];
    steps.push({note:`Self-attention: every word, not just the last, looks back at the words before it. With ${T} tokens that is a ${T}×${T} table.`, view:{F, h, upto:-1, s:'empty'}});
    steps.push({note:'First, a score for every pair (row word looking at column word). A word may only look at itself and earlier words; later words are hidden, because when the model writes text they do not exist yet.', view:{F, h, upto:T - 1, s:'scores'},
      metrics:[['Scores computed', T*(T + 1)/2], ['Hidden (later words)', T*(T - 1)/2]], why:'This hiding is called the causal mask.'});
    for(let i = 1; i < T; i++){
      const r = H.att[i], top = r.indexOf(Math.max(...r));
      steps.push({note:`Row "${esc(lmLab(F.words[i]))}": softmax turns its scores into weights that add up to 100%. It looks mostly at "${esc(lmLab(F.words[top]))}" (${lmPc(r[top])}).`, view:{F, h, upto:i, s:'weights'}, metrics:[['Row', lmLab(F.words[i])], ['Largest weight', lmPc(r[top])]]});
    }
    steps.push({note:'Each word\'s output is the weighted sum of the value vectors of the words it looks at. All rows are computed at once, which is why transformers train fast on GPUs.', view:{F, h, upto:T - 1, s:'weights'},
      deep:'The start marker often collects attention when a word has nothing useful to look at: it is a safe place to park weight. Large models show the same habit.'});
    return {steps};
  },
  draw(v){
    const {F, h} = v, H = F.heads[h], lab = F.words.map(lmLab);
    if(v.s==='empty') return `<div class="lm-pad">${lmHeat(lab, lab, H.att.map(r=> r.map(()=> 0)), {nums:false, corner:'looks at →'})}</div>`;
    const M = v.s==='scores' ? H.scores : H.att.map((r, i)=> r.map((x, j)=> j > i ? null : i <= v.upto ? x : 0));
    return `<div class="lm-pad">${lmHeat(lab, lab, M, {corner:v.s==='scores' ? 'score' : 'weight', rowHi:v.s==='weights' ? v.upto : null, k:'att', dec:v.s==='scores' ? 1 : 2, max:v.s==='scores' ? null : 1})}</div>`;
  },
};

/* ---------- 12. Query, key and value ---------- */
LM_SIMS['qkv'] = {
  title:'Query, key and value, with real numbers', engine:'model',
  controls:[
    {k:'text', type:'text', label:'Text (words from the stories)', def:'the dog found its'},
    {k:'head', type:'seg', label:'Head', opts:LM_HEAD_OPTS, def:'1'},
  ],
  run(p){
    const P = lmCheck(p.text), F = lmForward(P.ids), h = +p.head, H = F.heads[h], n = F.ids.length - 1, me = lmLab(F.words[n]), steps = [];
    const sc = H.scores[n], at = H.att[n];
    steps.push({note:`The word "${esc(me)}" enters as a vector of ${LM_D} numbers (its embedding plus position, normalised).`, view:{F, h, n, s:'x'}});
    steps.push({note:`Multiply it by three learned matrices. Its query (${LM_DH} numbers for this head) says what it is looking for.`, view:{F, h, n, s:'q'}, log:[[`q = x · Wq   (${me}, head ${h + 1})`, H.q[n].map(x=> lmF(x)).join(' ')]]});
    steps.push({note:'Every word, including this one, also gets a key: what it offers to anyone looking.', view:{F, h, n, s:'k'}});
    F.words.forEach((w, j)=>{ if(j > n) return;
      steps.push({note:`Score with "${esc(lmLab(w))}": multiply query and key number by number, add up, divide by √${LM_DH} = ${Math.sqrt(LM_DH).toFixed(2)}. Score ${lmF(sc[j])}.`, view:{F, h, n, s:'dot', j},
        log:[[`q · k(${lmLab(w)}) / √${LM_DH}`, lmF(sc[j], 4)]], metrics:[['Score', lmF(sc[j])]], why: j===0 ? 'Dividing by √d keeps scores from growing with vector size, so softmax does not become all-or-nothing.' : ''}); });
    steps.push({note:`Softmax turns the scores into weights: ${F.words.map((w, j)=> `${esc(lmLab(w))} ${lmPc(at[j])}`).join(', ')}.`, view:{F, h, n, s:'soft'}, metrics:F.words.map((w, j)=> [lmLab(w), lmPc(at[j])])});
    steps.push({note:`Each word's value is what it hands over. The output is the weighted sum of the values: mostly "${esc(lmLab(F.words[at.indexOf(Math.max(...at))]))}"'s value.`, view:{F, h, n, s:'out'}, log:[['output = Σ weight × v', H.out[n].map(x=> lmF(x)).join(' ')]],
      deep:'Query, key and value are three different views of the same word, learned separately. That lets a word look for one thing (say, an animal) while offering another (its own meaning).'});
    return {steps};
  },
  draw(v){
    const {F, h, n} = v, H = F.heads[h], at = H.att[n], lab = F.words.map(lmLab), mx = 3;
    const rows = [];
    rows.push(lmRow(`x · ${lmSafe(lab[n])}`, lmVec(F.aIn[n], {k:'x', max:mx}), 'x'));
    if(v.s!=='x') rows.push(lmRow(`query · ${lmSafe(lab[n])}`, lmVec(H.q[n], {k:'q', max:mx, nums:true, dec:1}), 'q'));
    if(['k', 'dot', 'soft', 'out'].includes(v.s)) F.words.forEach((w, j)=>{ if(j > n) return;
      const lit = v.s==='dot' && v.j===j;
      rows.push(lmRow(`key · ${lmSafe(lab[j])}`, lmVec(H.k[j], {k:'k' + j, max:mx, cls:lit ? 'lit' : '', nums:lit, dec:1}) + (['dot', 'soft', 'out'].includes(v.s) && (v.s!=='dot' || j <= v.j) ? `<b class="lm-score tnum">${v.s==='dot' ? lmF(H.scores[n][j]) : lmPc(at[j])}</b>` : ''), 'k' + j)); });
    if(v.s==='out'){ F.words.forEach((w, j)=> rows.push(lmRow(`value · ${lmSafe(lab[j])} × ${lmPc(at[j])}`, lmVec(H.v[j].map(x=> x*at[j]), {k:'v' + j, max:mx}), 'v' + j))); rows.push(lmRow('= output', lmVec(H.out[n], {k:'o', max:mx, nums:true, dec:1, cls:'lit'}), 'o')); }
    if(v.s==='dot'){ const pr = H.q[n].map((x, i)=> x*H.k[v.j][i]); rows.push(lmRow('q × k', lmVec(pr, {k:'pr', nums:true, dec:1}), 'pr')); }
    return `<div class="lm-pad lm-qkv">${rows.join('')}</div>`;
  },
};

/* ---------- 13. Multi-head attention ---------- */
LM_SIMS['multi-head'] = {
  title:'Two heads look for different things', engine:'model',
  controls:[{k:'text', type:'text', label:'Text (words from the stories)', def:'anna ate the sweet'}],
  run(p){
    const P = lmCheck(p.text), F = lmForward(P.ids), T = F.ids.length, steps = [];
    steps.push({note:`This model has ${LM_H} attention heads. Each has its own query, key and value matrices and works on its own ${LM_DH} of the ${LM_D} numbers.`, view:{F, upto:0}});
    for(let i = 1; i < T; i++){
      const t = F.heads.map(H=>{ const r = H.att[i]; return r.indexOf(Math.max(...r)); });
      steps.push({note:`"${esc(lmLab(F.words[i]))}": head 1 looks most at "${esc(lmLab(F.words[t[0]]))}", head 2 at "${esc(lmLab(F.words[t[1]]))}".`, view:{F, upto:i}, metrics:F.heads.map((H, h)=> [`Head ${h + 1} top`, `${lmLab(F.words[t[h]])} ${lmPc(H.att[i][t[h]])}`])});
    }
    steps.push({note:`The heads' outputs (${LM_DH} + ${LM_DH} numbers) are joined into ${LM_D} numbers and mixed by one more matrix (Wo). Then they are added to the word's vector, so nothing it had is lost.`, view:{F, upto:T - 1, cat:true},
      why:'Several heads let one layer track several relations at once: in large models, some heads follow grammar, some copy names, some track position.', deep:'GPT-3 had 96 heads in each of 96 layers. The idea is the same as these two.'});
    return {steps};
  },
  draw(v){
    const {F} = v, lab = F.words.map(lmLab), n = v.upto;
    const heat = h => lmHeat(lab, lab, F.heads[h].att.map((r, i)=> r.map((x, j)=> j > i ? null : i <= n ? x : 0)), {rowHi:n || null, max:1, k:'h' + h, label:'head ' + (h + 1) + ' weights'});
    return `<div class="lm-pad"><div class="lm-two"><div><p class="lm-cap">Head 1</p>${heat(0)}</div><div><p class="lm-cap">Head 2</p>${heat(1)}</div></div>
      ${v.cat ? lmRow(`joined · ${lmSafe(lab[n])}`, lmVec(F.cat[n], {k:'cat', max:3}), 'c') + lmRow('× Wo', lmVec(F.attn[n], {k:'wo', max:3}), 'd') : ''}</div>`;
  },
};

/* ---------- 14. The transformer block ---------- */
LM_SIMS['block'] = {
  title:'One word\'s trip through the whole model', engine:'model',
  controls:[{k:'text', type:'text', label:'Text (words from the stories)', def:'the sky is'}],
  run(p){
    const P = lmCheck(p.text), F = lmForward(P.ids), n = F.ids.length - 1, me = lmLab(F.words[n]), act = F.hid[n].filter(x=> x > 0).length, nx = lmNext(P.ids).slice(0, 5), steps = [];
    const L = (k, v)=> [k, lmF(lmLen(v))];
    const S = [
      ['x0', `"${esc(me)}" starts as its embedding plus its position pattern.`, L('Vector length', F.x0[n])],
      ['ln1', 'Layer norm rescales it to an even size so the next step gets steady inputs.', L('Length after norm', F.aIn[n])],
      ['attn', `Attention mixes in information from earlier words (here mostly "${esc(lmLab(F.words[F.heads[lmSharpHead(F)].att[n].indexOf(Math.max(...F.heads[lmSharpHead(F)].att[n]))]))}").`, L('Attention output length', F.attn[n])],
      ['x1', 'Residual: the attention output is added to the original vector, not swapped in. The word keeps what it had.', L('Vector length', F.x1[n])],
      ['mlp', `The feed-forward network works on this word alone: ${LM_D} numbers grow to ${LMM.hidden}, ReLU zeroes the negative ones (${act} of ${LMM.hidden} stay on), and they shrink back to ${LM_D}.`, ['Hidden units on', act + ' of ' + LMM.hidden]],
      ['x2', 'Residual again: the feed-forward output is added on.', L('Vector length', F.x2[n])],
      ['f', `A final layer norm, then the output layer scores all ${LM_V.length} words.`, L('Length after norm', F.f[n])],
      ['out', `Softmax turns scores into odds: "${esc(nx[0].w)}" ${lmPc(nx[0].p)}.`, ['Best guess', nx[0].w]],
    ];
    S.forEach(([s, note, m], i)=> steps.push({note, view:{F, n, s, i, odds:nx}, metrics:[m], why: s==='x1' ? 'Residual connections let very deep models train: each layer only adds a correction.' : s==='mlp' ? 'Attention moves information between words; the feed-forward network processes it. Much of a model\'s stored knowledge lives in these weights.' : ''}));
    steps[steps.length - 1].deep = `This is one block. The teaching model has 1; GPT-2 small stacks 12, large models stack around 100, each feeding the next. The shape never changes: ${LM_D} numbers per word in, ${LM_D} out.`;
    return {steps};
  },
  draw(v){
    const {F, n, i} = v, mx = 3.2;
    const stages = [['x0', 'embedding + position', F.x0[n]], ['ln1', 'layer norm', F.aIn[n]], ['attn', 'attention output', F.attn[n]], ['x1', 'after adding back', F.x1[n]], ['mlp', `feed-forward (${LMM.hidden} hidden)`, F.hid[n], 'tight'], ['x2', 'after adding back', F.x2[n]], ['f', 'final layer norm', F.f[n]]];
    return `<div class="lm-pad lm-block">${stages.map(([s, t, vec, cls], j)=> `<div class="lm-stage${j===i ? ' now' : j < i ? ' done' : ''}" data-home="st${j}"><span class="lm-st-t">${t}</span>${j <= i ? lmVec(vec, {k:'v' + j, max:s==='mlp' ? Math.max(...vec, 1e-9) : mx, cls}) : '<span class="lm-wait">…</span>'}</div>`).join('')}
      ${i >= 7 ? lmRow('Next word odds', lmOdds(v.odds), 'o') : ''}</div>`;
  },
};

/* ---------- 15. Encoders and decoders ---------- */
LM_SIMS['enc-dec'] = {
  title:'Looking only back, or both ways', engine:'model',
  controls:[
    {k:'text', type:'text', label:'Text (words from the stories)', def:'the cat found its toy'},
    {k:'mode', type:'seg', label:'Attention', opts:[['dec', 'Decoder: only earlier words'], ['enc', 'Encoder: every word']], def:'dec'},
  ],
  run(p){
    const P = lmCheck(p.text), D = lmForward(P.ids), E = lmForward(P.ids, {causal:false}), h = lmSharpHead(D), steps = [], T = P.ids.length;
    const fut = E.heads[h].att.map((r, i)=> r.slice(i + 1).reduce((s, x)=> s + x, 0));
    steps.push({note:'A decoder (GPT, Claude, Llama) lets each word see only earlier words. That is what lets it write text one word at a time.', view:{F:D, h, enc:false}, metrics:[['Pairs each layer computes', T*(T + 1)/2]]});
    steps.push({note:`An encoder (BERT and similar) lets every word see every word, before and after. Same weights here, mask removed: "${esc(lmLab(P.words[1]))}" now puts ${lmPc(fut[1])} of its attention on later words.`, view:{F:E, h, enc:true}, metrics:[['Pairs each layer computes', T*T], ['Attention on later words (2nd token)', lmPc(fut[1])]],
      why:'Seeing both sides suits understanding tasks: classifying, searching, tagging. It cannot write, because when writing, later words do not exist yet.'});
    steps.push({note:'Encoder-decoder models (the original transformer, T5) use both: an encoder reads the whole input, and a decoder writes the output while also attending to the encoder\'s vectors (cross-attention). That suits translation and summaries.', view:{F:p.mode==='enc' ? E : D, h, enc:p.mode==='enc', diagram:true},
      deep:'Honest note: this teaching model was trained only as a decoder. Removing its mask shows the mechanics of encoder attention with real numbers, but its predictions are not trained for it, so we do not show any.'});
    return {steps};
  },
  draw(v){
    const lab = v.F.words.map(lmLab);
    return `<div class="lm-pad">${lmHeat(lab, lab, v.F.heads[v.h].att.map(r=> r.slice()), {max:1, corner:v.enc ? 'encoder' : 'decoder', k:'m', label:(v.enc ? 'encoder' : 'decoder') + ' attention weights'}).replace(/lm-hx m"/g, 'lm-hx m"')}
      ${v.diagram ? `<div class="lm-flow"><span class="lm-box">input words</span><span class="lm-ar"></span><span class="lm-box">encoder · sees all</span><span class="lm-ar"></span><span class="lm-box">decoder · sees earlier output + encoder</span><span class="lm-ar"></span><span class="lm-box">output words</span></div>` : ''}</div>`;
  },
};

/* ---------- 16. Next-token prediction ---------- */
LM_SIMS['next-token'] = {
  title:'Scores for every word, then odds', engine:'model',
  controls:[{k:'text', type:'text', label:'Text (words from the stories)', def:'the sky is'}],
  run(p){
    const P = lmCheck(p.text), all = lmNext(P.ids), byScore = all.slice().sort((a, b)=> b.logit - a.logit), steps = [];
    steps.push({note:`The model's last vector goes through the output layer, which gives a score (a logit) to every one of the ${LM_V.length} words. Here are the 8 highest.`, view:{s:'logits', list:byScore.slice(0, 8)}, metrics:[['Highest score', `${byScore[0].w} ${lmF(byScore[0].logit)}`], ['Lowest score', `${byScore[byScore.length - 1].w} ${lmF(byScore[byScore.length - 1].logit)}`]]});
    const ex = all.map(x=> Math.exp(x.logit - byScore[0].logit)), z = ex.reduce((a, b)=> a + b, 0);
    steps.push({note:'Softmax: raise e to each score, then divide by the total so everything adds up to 100%. A score just a few points higher becomes many times more likely.', view:{s:'probs', list:all.slice(0, 8)}, log:[['softmax(z)_i = e^z_i / Σ e^z_j', `Σ over ${LM_V.length} words = ${lmF(z, 3)} (after subtracting the top score)`]],
      metrics:all.slice(0, 4).map(x=> [x.w, lmPc(x.p)])});
    steps.push({note:`"${esc(all[0].w)}" is the model's top choice at ${lmPc(all[0].p)}. The model does not pick; it only gives odds. A sampling rule (track 4) picks the word.`, view:{s:'probs', list:all.slice(0, 8), pick:all[0].w},
      deep:`Training pushes up the odds of the word that really came next in the training text, by gradient descent on −log(odds). This model reached an average of ${LMM.loss} on its corpus.`});
    return {steps};
  },
  draw(v){
    if(v.s==='logits'){ const mn = Math.min(0, ...v.list.map(x=> x.logit)); return `<div class="lm-pad">${lmOdds(v.list.map(x=> ({...x, show:x.logit - mn})), {k:'n', fmt:x=> lmF(x.logit)})}</div>`; }
    return `<div class="lm-pad">${lmOdds(v.list, {k:'n', mark:v.pick ? [v.pick] : []})}</div>`;
  },
};

/* ---------- 17. Autoregressive generation ---------- */
LM_SIMS['generate'] = {
  title:'Writing one word at a time', engine:'model',
  controls:[
    {k:'text', type:'text', label:'Start (words from the stories)', def:'maya'},
    {k:'how', type:'seg', label:'Pick', opts:[['greedy', 'Always the top word'], ['sample', 'Draw by the odds']], def:'greedy'},
    {k:'seed', type:'range', label:'Random seed (draw only)', min:1, max:30, def:4},
  ],
  run(p){
    const P = lmCheck(p.text), ids = P.ids.slice(), rnd = lmRng(p.seed), steps = [];
    steps.push({note:`Start with "${esc(P.words.slice(1).join(' '))}". The model will add one word, then read everything again to add the next.`, view:{words:ids.map(i=> LM_V[i]), odds:null, n0:P.ids.length}});
    while(ids.length < LM_CTX){
      const odds = lmNext(ids), kept = lmFilter(odds, {}), pick = p.how==='greedy' ? odds[0] : lmDraw(kept, rnd());
      ids.push(pick.id);
      steps.push({note:`Odds for the next word: ${odds.slice(0, 3).map(x=> `${esc(x.w)} ${lmPc(x.p)}`).join(', ')}. ${p.how==='greedy' ? 'Take the top one' : 'Draw one by its odds'}: "${esc(pick.w)}".`, view:{words:ids.map(i=> LM_V[i]), odds:odds.slice(0, 5), pick:pick.w, n0:P.ids.length},
        metrics:[['Words written', ids.length - P.ids.length], ['Odds of the chosen word', lmPc(pick.p)]], log:[[`step ${ids.length - P.ids.length}`, `${pick.w} (${lmPc(pick.p)})`]]});
      if(pick.w==='.') break;
    }
    const done = LM_V[ids[ids.length - 1]]==='.';
    steps.push({note: done ? `The model wrote a full stop, so the sentence is done: "${esc(ids.slice(1).map(i=> LM_V[i]).join(' '))}".` : `The window is full (${LM_CTX} tokens), so generation stops.`, view:{words:ids.map(i=> LM_V[i]), odds:null, n0:P.ids.length},
      why:'Every word costs one full pass through the model. That is why long answers take longer, and why a mistake early on is built upon later.', deep:p.how==='greedy' ? 'Greedy picking always gives the same text. Switch to "Draw by the odds" and change the seed to see other sentences the model finds likely.' : 'The seed fixes the random draws, so the same seed always writes the same sentence.'});
    return {steps};
  },
  draw(v){
    return `<div class="lm-pad">${lmRow('Text so far', v.words.map((w, i)=> lmChip(lmLab(w), {k:'w' + i, tone:lmTone(LM_IX[w]), cls:i >= v.n0 ? (i===v.words.length - 1 && v.pick ? 'new' : 'gen') : ''})).join(''), 'a')}
      ${v.odds ? lmRow('Odds it chose from', lmOdds(v.odds, {mark:[v.pick], k:'g' + v.words.length}), 'b') : ''}</div>`;
  },
};
