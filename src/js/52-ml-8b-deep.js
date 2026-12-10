/* 52-ml-8b-deep.js: simulations for the "Deep learning" track, part 2 (images, sequences and attention). Convolution,
   the tiny CNN, the recurrent cell, the LSTM and attention all come from 52-ml-0d-deep.js; tests/ml/check_ml.py checks
   them against SciPy, NumPy and finite differences. */

/* a small picture drawn on a 12 × 12 grid: a house with a door and a window (1 = ink) */
import { ML } from './52-ml-0-engine.js';
import { ML_SIMS, mlE, mlNum, mlPctS, mlPlot, mlStage } from './52-ml-1-kit.js';
import { mlLegend } from './52-ml-3-how.js';
import { mlNNMemo } from './52-ml-8a-nets.js';
export const ML_HOUSE = (()=>{ const g = Array.from({length:12}, ()=> new Array(12).fill(0));
  for(let i = 0; i < 5; i++) for(let j = 5 - i; j <= 6 + i; j++) g[1 + i][j] = 1;
  for(let i = 6; i < 11; i++) for(let j = 2; j < 10; j++) g[i][j] = 1;
  for(let i = 8; i < 11; i++) for(let j = 4; j < 6; j++) g[i][j] = 0;
  for(let i = 7; i < 9; i++) for(let j = 7; j < 9; j++) g[i][j] = 0;
  return g; })();
export const ML_KERNELS = {vertical:[[1, 0, -1], [1, 0, -1], [1, 0, -1]], horizontal:[[1, 1, 1], [0, 0, 0], [-1, -1, -1]], blur:[[1, 1, 1], [1, 1, 1], [1, 1, 1]].map(r=> r.map(v=> +(v/9).toFixed(4))), sharpen:[[0, -1, 0], [-1, 5, -1], [0, -1, 0]]};
/* a grid of numbers as coloured squares; lit = [i, j, h, w] outlines a window */
export function mlGrid(G, o={}){ const cs = o.cs || 20, H = G.length, W = G[0].length, lo = o.lo!=null ? o.lo : Math.min(...G.flat()), hi = o.hi!=null ? o.hi : Math.max(...G.flat()), k = o.k || 'g';
  const top = o.title ? 22 : 0;
  let s = `<svg class="ml-svg ml-gridsvg" width="${Math.max(W*cs + 2, o.title ? 7.5*o.title.length : 0)}" viewBox="0 ${-top} ${Math.max(W*cs + 2, o.title ? 7.5*o.title.length : 0)} ${H*cs + 2 + top}" role="img" aria-label="${mlE(o.label || o.title || 'A grid of numbers')}">`
    + (o.title ? `<text class="ml-tick" x="1" y="-8">${mlE(o.title)}</text>` : '');
  G.forEach((row, i)=> row.forEach((v, j)=>{ const t = v==null ? 0 : hi > lo ? (v - lo)/(hi - lo) : 0, neg = o.signed && v < 0;
    s += `<rect class="ml-px${v==null ? ' none' : neg ? ' neg' : ''}" x="${1 + j*cs}" y="${1 + i*cs}" width="${cs - 1}" height="${cs - 1}" style="--t:${(o.signed ? Math.abs(v)/Math.max(Math.abs(lo), Math.abs(hi), 1e-9) : t).toFixed(3)}"/>`;
    if(o.nums && v!=null) s += `<text class="ml-px-t" x="${1 + j*cs + cs/2}" y="${1 + i*cs + cs/2 + 4}" text-anchor="middle">${mlNum(Math.abs(v) < .05 ? 0 : v, 1)}</text>`; }));
  if(o.lit) s += `<rect data-k="${k}-win" class="ml-win" x="${1 + o.lit[1]*cs}" y="${1 + o.lit[0]*cs}" width="${o.lit[3]*cs - 1}" height="${o.lit[2]*cs - 1}"/>`;
  return s + '</svg>'; }

/* ---------- 10. Convolution ---------- */
ML_SIMS['convolution'] = {
  title:'Slide a small window over the picture', engine:'maths',
  controls:[{k:'kernel', type:'seg', label:'Filter', opts:[['vertical', 'Vertical edges'], ['horizontal', 'Horizontal edges'], ['blur', 'Blur'], ['sharpen', 'Sharpen']], def:'vertical'}],
  run(p){
    const K = ML_KERNELS[p.kernel], O = ML.conv2d(ML_HOUSE, K), oh = O.length, steps = [], part = r=> O.map((row, i)=> row.map((v, j)=> i*row.length + j < r ? v : null));
    const at = [3, 1], win = ML_HOUSE.slice(at[0], at[0] + 3).map(r=> r.slice(at[1], at[1] + 3)), v = O[at[0]][at[1]];
    steps.push({note:'A 12 × 12 picture of a house: 1 where there is ink, 0 where there is not. And a 3 × 3 filter: nine numbers.', view:{K, O:part(0), name:p.kernel}});
    steps.push({note:`Place the filter on a 3 × 3 patch, multiply the nine pairs and add them up: <b>${mlNum(v, 2)}</b>. That is one output pixel.`,
      why:'This is a dot product between the filter and the patch: large when the patch looks like the filter.', view:{K, O:part(at[0]*oh + at[1] + 1), lit:[at[0], at[1], 3, 3], name:p.kernel},
      calc:[`patch: ${win.map(r=> r.join(' ')).join(' | ')}`, `sum of patch × filter = ${mlNum(v, 3)}`]});
    [Math.round(oh*oh/3), oh*oh].forEach((r, i)=> steps.push({note: i ? `Every position done: a ${oh} × ${oh} feature map. Values run from ${mlNum(Math.min(...O.flat()), 2)} to ${mlNum(Math.max(...O.flat()), 2)}.` : 'Slide one pixel at a time, left to right, top to bottom.', view:{K, O:part(r), lit:i ? null : [Math.floor((r - 1)/oh), (r - 1) % oh, 3, 3], name:p.kernel},
      why: i ? (p.kernel==='vertical' ? 'Bright and dark stripes mark the left and right sides of walls, door and window: vertical edges.' : p.kernel==='horizontal' ? 'The map lights up along the roof\'s steps, the floor and the window\'s top and bottom: horizontal edges.' : p.kernel==='blur' ? 'Each pixel becomes the average of its neighbourhood: edges soften.' : 'Each pixel minus its neighbours: edges get stronger.') : undefined}));
    const pool = ML.maxPool(O.map(r=> r.map(x=> Math.max(0, x))), 2).out;
    const lit = pool.flat().filter(x=> x > 1e-9).length;
    steps.push({note:`Finally keep only positives (ReLU) and take the largest value in each 2 × 2 block (max pooling): ${oh} × ${oh} becomes ${pool.length} × ${pool.length}. The feature shows up in ${lit} of the ${pool.length*pool.length} blocks.`,
      why:'Pooling keeps "is the feature here, roughly?" and throws away the exact position, so small shifts of the picture do not matter.', view:{K, O, pool, name:p.kernel},
      deep:'The same 9 numbers are reused at every position (weight sharing), so a convolution layer has very few parameters and finds a pattern wherever it appears. Here the filters are made by hand; in a CNN they are learned (next lesson).'});
    return {steps};
  },
  draw(v){
    const lo = Math.min(...v.K.flat()), hi = Math.max(...v.K.flat());
    const panels = [[mlGrid(ML_HOUSE, {cs:22, lit:v.lit ? [v.lit[0], v.lit[1], 3, 3] : null, k:'img', title:'The picture'}), 1.1], [mlGrid(v.K, {cs:34, nums:true, signed:lo < 0, lo, hi, title:'The filter'}), .5]];
    const flat = v.O.flat().filter(x=> x!=null), all = ML.conv2d(ML_HOUSE, v.K).flat();
    panels.push([mlGrid(v.pool || v.O, {cs:v.pool ? 44 : 22, signed:true, lo:Math.min(...all), hi:Math.max(...all), lit:!v.pool && v.lit ? [v.lit[0], v.lit[1], 1, 1] : null, k:'out', title:v.pool ? 'After ReLU and pooling' : 'The feature map'}), 1]);
    void flat;
    return mlStage(panels) + mlLegend([['px', 'ink / strong positive'], ['px neg', 'strong negative']]);
  },
};

/* ---------- 11. A tiny CNN learns its own filters ---------- */
export function mlBars(n, seed){ const r = ML.rng(seed), imgs = [], ys = [];
  for(let s = 0; s < n; s++){ const vert = s % 2, g = Array.from({length:6}, ()=> Array.from({length:6}, ()=> +(.25*r()).toFixed(3))), at = 1 + Math.floor(r()*4), len = 3 + Math.floor(r()*2), st = Math.floor(r()*(7 - len));
    for(let k = st; k < st + len; k++){ if(vert) g[k][at] = +(.8 + .2*r()).toFixed(3); else g[at][k] = +(.8 + .2*r()).toFixed(3); }
    imgs.push(g); ys.push(vert); }
  return {imgs, ys}; }
export const ML_BARS = mlBars(40, 3), ML_BARS_T = mlBars(120, 4);
ML_SIMS['convolutional-networks'] = {
  title:'Filters that learn what to look for', engine:'train',
  controls:[{k:'K', type:'seg', label:'Filters', opts:[['1', '1'], ['2', '2'], ['4', '4']], def:'2'}],
  run(p){ p = Object.assign({}, p, {K:+p.K});
    const R = mlNNMemo('cnn' + p.K, ()=> ML.cnnTrain(ML.cnnInit(p.K, 5), ML_BARS.imgs, ML_BARS.ys, 150, .05, [0, 15, 150])), acc = (net, S)=> ML.mean(S.imgs.map((g, i)=> +((ML.cnnForward(net, g).p >= .5)===(S.ys[i]===1)))), steps = [];
    steps.push({note:'40 tiny 6 × 6 pictures with a short bar: vertical (label 1) or horizontal (label 0), at random places, with faint noise.', view:{net:R.snaps[0], show:'data'}});
    steps.push({note:`A convolutional network: ${p.K} ${p.K===1 ? 'filter' : 'filters'} of 3 × 3, then ReLU, then the maximum over the whole map, then one output neuron. The filters start random.`,
      why:'Max pooling over the whole map asks one question per filter: "did this pattern appear anywhere?" So the bar\'s position does not matter.', view:{net:R.snaps[0], show:'filters', e:0}, metrics:[['Training accuracy', mlPctS(acc(R.snaps[0], ML_BARS), 0)]]});
    [15, 150].forEach(e=> steps.push({note:`After ${e} training steps: loss ${mlNum(R.hist[e], 3)}, training accuracy ${mlPctS(acc(R.snaps[e], ML_BARS), 0)}.`, view:{net:R.snaps[e], show:'filters', e},
      metrics:[['Steps', e], ['Training accuracy', mlPctS(acc(R.snaps[e], ML_BARS), 0)]], why: e===150 ? 'Look at the filters: training shaped them into bar detectors, a column or a row of strong weights.' : undefined}));
    const te = acc(R.net, ML_BARS_T), ex = ML_BARS_T.imgs[1], F = ML.cnnForward(R.net, ex);
    steps.push({note:`On 120 new pictures: <b>${mlPctS(te, 0)}</b> correct. One new picture (a ${ML_BARS_T.ys[1] ? 'vertical' : 'horizontal'} bar): each filter's strongest response is ${F.feats.map(v=> mlNum(v, 2)).join(', ')}, and the network says vertical with ${mlPctS(F.p, 0)}.`,
      why: p.K===1 && te >= .9 ? 'One filter is enough for this task: it detects one direction, and "no response" means the other. Harder pictures need many more filters.' : te >= .9 ? 'Each filter reports whether its pattern appeared anywhere; the output neuron weighs those reports.' : 'Not enough filters or training for this task.',
      view:{net:R.net, show:'maps', ex, F}, calc:[`z = ${mlNum(R.net.b, 2)} ${F.feats.map((f, k)=> `${R.net.w[k] < 0 ? '−' : '+'} ${mlNum(Math.abs(R.net.w[k]), 2)} × ${mlNum(f, 2)}`).join(' ')} = ${mlNum(R.net.b + F.feats.reduce((s, f, k)=> s + f*R.net.w[k], 0), 3)}`, `chance vertical = σ(z) = ${mlNum(F.p, 3)}`, `weights: ${p.K} × 9 filter + ${p.K} filter biases + ${p.K} output weights + 1 bias = ${p.K*10 + p.K + 1}`], metrics:[['New pictures', mlPctS(te, 0), te >= .9 ? 'ok' : 'bad'], ['Weights', p.K*10 + p.K + 1]],
      deep:`The whole network has ${p.K*10 + p.K + 1} numbers to learn. Real CNNs stack many such layers: early filters find edges, later ones combine them into textures, parts and objects. Gradients flow back through the max to the winning position only.`});
    return {steps};
  },
  draw(v){
    if(v.show==='data') return mlStage([[`<div class="ml-cthumbs">${ML_BARS.imgs.slice(0, 16).map((g, i)=> `<div class="ml-cthumb ${ML_BARS.ys[i] ? 'b' : 'a'}">${mlGrid(g, {cs:9, lo:0, hi:1})}</div>`).join('')}</div>`, 1, 'ml-pane-html']]) + mlLegend([['a', 'horizontal (0)'], ['b', 'vertical (1)']]);
    const big = v.show==='filters', filt = `${big ? '' : '<p class="ml-cthumbs-t">The learned filters</p>'}<div class="ml-cthumbs">${v.net.F.map((f, k)=> `<div class="ml-cthumb">${mlGrid(f, {cs:big ? (v.net.F.length > 2 ? 40 : 52) : 26, signed:true, nums:true, k:'f' + k, label:'Filter ' + (k + 1)})}<span>filter ${k + 1} · weight ${mlNum(v.net.w[k], 2)}</span></div>`).join('')}</div>`;
    if(v.show==='filters') return mlStage([[filt, 1, 'ml-pane-html']]) + mlLegend([['px', 'positive weight'], ['px neg', 'negative weight']]);
    const maps = `<p class="ml-cthumbs-t">Each filter's map</p><div class="ml-cthumbs">${v.F.maps.map((m, k)=> `<div class="ml-cthumb">${mlGrid(m, {cs:18, signed:true, lit:[...v.F.where[k], 1, 1], k:'m' + k})}<span>max ${mlNum(v.F.feats[k], 2)}</span></div>`).join('')}</div>`;
    return mlStage([[mlGrid(v.ex, {cs:26, lo:0, hi:1, title:'A new picture'}), .6], [filt, 1, 'ml-pane-html'], [maps, 1, 'ml-pane-html']]) + `<p class="ml-note-out">Chance it is vertical: <b>${mlPctS(v.F.p, 0)}</b></p>`;
  },
};

/* ---------- 12 and 13. Recurrent networks and LSTMs: remember the first number ---------- */
export function mlSeqs(n, L, seed){ const r = ML.rng(seed), seqs = [], ys = [];
  for(let s = 0; s < n; s++){ const y = s % 2, xs = [[y ? 1 : -1]]; for(let t = 1; t < L; t++) xs.push([+(r()*2 - 1).toFixed(3)]); seqs.push(xs); ys.push(y); }
  return {seqs, ys}; }
export const mlSeqAcc = (P, S)=> ML.mean(S.seqs.map((xs, i)=> +((ML.rnnRun(P, xs).p >= .5)===(S.ys[i]===1))));
export const ML_SEQ_STARTS = [1, 2, 3, 4, 5, 6];
export const mlSeqInit = (kind, seed)=> ML.rnnInit(1, 4, seed, kind, 3);   /* LSTM forget gates start open (bias 3) */
/* six networks from six random starts, each trained on the same 20 sequences (Adam, lr 0.1, 60 passes) and tested on 100 new ones */
export function mlSeqRun(kind, L){ return mlNNMemo(`seq${kind}${L}`, ()=>{ const S = mlSeqs(20, L, 7), T = mlSeqs(100, L, 8);
  const runs = ML_SEQ_STARTS.map(seed=>{ const R = ML.rnnTrain(mlSeqInit(kind, seed), S.seqs, S.ys, 60, .1); return {P:R.P, te:mlSeqAcc(R.P, T)}; });
  const ok = runs.filter(r=> r.te >= .9).length; return {S, T, runs, ok, show:runs[0]}; }); }
/* average size (log10) of the learning signal |dL/dh_t| at each step, over the six untrained starts and 10 sequences */
export function mlSeqSignal(kind, L){ return mlNNMemo(`sig${kind}${L}`, ()=>{ const S = mlSeqs(10, L, 9), lg = new Array(L).fill(0); let c = 0;
  ML_SEQ_STARTS.forEach(seed=>{ const P = mlSeqInit(kind, seed); S.seqs.forEach((xs, i)=>{ ML.rnnGrad(P, xs, S.ys[i]).norms.forEach((v, t)=> lg[t] += Math.log10(v)); c++; }); });
  return lg.map(v=> Math.pow(10, v/c)); }); }
export function mlSeqView(P, xs){ const R = ML.rnnRun(P, xs); return {xs:xs.map(x=> x[0]), H:R.steps.map(s=> s.h), F:P.kind==='lstm' ? R.steps.map(s=> s.fg) : null, C:P.kind==='lstm' ? R.steps.map(s=> s.c) : null, p:R.p}; }
export function mlSeqDraw(v){
  const L = v.xs.length, cw = Math.min(30, 560/L), W = 90 + L*cw, rows = [['input', [v.xs]], ['hidden state', v.H[0].map((_, j)=> v.H.map(h=> h[j]))]].concat(v.C ? [['memory cell', v.C[0].map((_, j)=> v.C.map(c=> c[j]))], ['forget gate', v.F[0].map((_, j)=> v.F.map(f=> f[j]))]] : []);
  let y = 6, s = '';
  rows.forEach(([name, M])=>{ s += `<text class="ml-tick" x="84" y="${y + 14}" text-anchor="end">${name}</text>`; M.forEach((row, i)=>{ row.forEach((val, t)=>{ const show = t < v.upto; s += `<rect class="ml-px${val < 0 ? ' neg' : ''}${show ? '' : ' none'}" x="${90 + t*cw}" y="${y + i*14}" width="${cw - 1.5}" height="12" style="--t:${Math.min(1, Math.abs(val)).toFixed(3)}"/>`; }); }); y += M.length*14 + 12; });
  let svg = `<svg class="ml-svg" viewBox="0 0 ${W} ${y + 18}" role="img" aria-label="The sequence and the network's state at each step">${s}<text class="ml-tick" x="90" y="${y + 12}">step 1</text><text class="ml-tick" x="${W - 4}" y="${y + 12}" text-anchor="end">step ${L}</text></svg>`;
  const panels = [[svg, 1.6]];
  if(v.norms){ const lg = v.norms.map(x=> Math.log10(Math.max(x, 1e-12))), Q = mlPlot({W:Math.max(420, W), H:210, x:[.5, L + .5], y:[Math.floor(Math.min(-2, ...lg, ...(v.norms2 || []).map(x=> Math.log10(Math.max(x, 1e-12))))), .3], pad:[16, 10, 36, 44]}); let q = Q.axes({nox:true, ny:3, yl:'size of the learning signal (log₁₀)'});
    const two = !!v.norms2, l2 = two ? v.norms2.map(x=> Math.log10(Math.max(x, 1e-12))) : [], bw = Math.min(14, (Q.X(2) - Q.X(1))*(two ? .36 : .5));
    const bar = (k, x, t, cls, off)=> `<rect data-k="${k}${t}" class="ml-bar on ${cls}" x="${(Q.X(t + 1) + off).toFixed(1)}" y="${Q.Y(Math.max(x, Q.y0)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, Q.Y(Q.y0) - Q.Y(Math.max(x, Q.y0))).toFixed(1)}"/>`;
    lg.forEach((x, t)=> q += bar('gn', x, t, two ? 'c' : 'd', two ? -bw : -bw/2)); l2.forEach((x, t)=> q += bar('gr', x, t, 'd', 0));
    q += `<text class="ml-tick" x="${Q.X(1)}" y="${Q.b + 16}" text-anchor="middle">1</text><text class="ml-tick" x="${Q.X(L)}" y="${Q.b + 16}" text-anchor="middle">${L}</text>`; panels.push([Q.svg(q, 'Learning signal reaching each step') + (v.norms2 ? mlLegend([['c', 'LSTM'], ['d', 'plain RNN']]) : ''), 1]); }
  return mlStage(panels, 'col') + mlLegend([['px', 'positive value'], ['px neg', 'negative value']]);
}
export const mlTimes = r=> r >= 100 ? Math.round(r).toLocaleString('en-US') : mlNum(r, r >= 10 ? 0 : 1);
export const mlStartList = X=> X.runs.map((r, i)=> `start ${i + 1}: ${mlPctS(r.te, 0)}`);
ML_SIMS['recurrent-networks'] = {
  title:'A loop that carries memory', engine:'train',
  controls:[{k:'L', type:'seg', label:'Sequence length', opts:[['5', '5'], ['10', '10'], ['20', '20']], def:'20'}],
  run(p){ const L = +p.L, X = mlSeqRun('rnn', L), xs = X.T.seqs[1], V = mlSeqView(X.show.P, xs), sig = mlSeqSignal('rnn', L), ratio = sig[L - 1]/sig[0], steps = [];
    steps.push({note:`Sequences of ${L} numbers. The first is +1 or −1; the rest are random noise. Task: at the end, say what the first number was.`, why:'To answer, the network must carry one fact through every step of noise.', view:{...V, upto:1}});
    steps.push({note:'A recurrent network reads one number per step. Its hidden state (4 numbers) is updated from the new input and its own previous state: h = tanh(Wx·x + Wh·h + b).',
      why:'The same weights are used at every step: the loop is what lets it handle sequences of any length.', view:{...V, upto:Math.ceil(L/2)}});
    steps.push({note:`After the last step, one output neuron reads the hidden state: chance the first number was +1 = ${mlPctS(V.p, 0)} (it was ${xs[0][0] > 0 ? '+1' : '−1'}).`, view:{...V, upto:L}});
    steps.push({note:`Now train 6 networks from 6 different random starts, on the same 20 sequences. Tested on 100 new sequences, <b>${X.ok} of 6</b> learned the task (90% or more right).`,
      why: X.ok===6 ? 'At this length the memory survives: every start learns it.' : X.ok >= 3 ? 'Some starts never find the trick. As sequences get longer, training a plain recurrent network gets unreliable.' : 'Most starts never learn it: the fact from step 1 is lost in the noise.',
      view:{...V, upto:L}, calc:mlStartList(X), metrics:[['Length', L], ['Networks that learned', `${X.ok} of 6`, X.ok===6 ? 'ok' : 'bad']]});
    steps.push({note:`Why: at the start of training, the learning signal that reaches step 1 is <b>${mlTimes(ratio)} times weaker</b> than at the last step (average over the 6 starts).`,
      why:'Backpropagation through time multiplies by the recurrent weights and tanh slopes at every step back. Over many steps the signal shrinks towards zero: the vanishing gradient. Step 1 barely gets a vote in training.',
      view:{...V, upto:L, norms:sig}, calc:sig.map((n, t)=> `step ${t + 1}: ${mlNum(n, 4)}`).filter((_, t)=> t < 2 || t >= L - 2),
      deep:'Plain recurrent networks learn short-range patterns well but struggle beyond 10 to 20 steps. LSTMs (next lesson) and then attention were invented to fix exactly this.'});
    return {steps};
  },
  draw:mlSeqDraw,
};
ML_SIMS['lstm'] = {
  title:'A memory cell with gates', engine:'train',
  controls:[{k:'L', type:'seg', label:'Sequence length', opts:[['5', '5'], ['10', '10'], ['20', '20']], def:'20'}],
  run(p){ const L = +p.L, X = mlSeqRun('lstm', L), Y = mlSeqRun('rnn', L), xs = X.T.seqs[1], V = mlSeqView(X.show.P, xs), sl = mlSeqSignal('lstm', L), sr = mlSeqSignal('rnn', L), steps = [];
    steps.push({note:`The same task: remember the first of ${L} numbers. Now with an LSTM: next to its hidden state it keeps a memory cell, guarded by gates.`, view:{...V, upto:1}});
    steps.push({note:'Forget gate: how much of the old memory to keep (0 to 1). Input gate: how much new information to write. Output gate: how much of the memory to show.',
      why:'The memory cell is updated by adding, not by squashing through a tanh every step: c = forget × c + input × new. So a fact can pass through many steps almost unchanged.', view:{...V, upto:Math.ceil(L/2)},
      calc:[`forget gate after step 2 (4 cells): ${V.F[Math.min(1, L - 1)].map(v=> mlNum(v, 2)).join(', ')}`]});
    steps.push({note:`After the last step: chance the first number was +1 = ${mlPctS(V.p, 0)} (it was ${xs[0][0] > 0 ? '+1' : '−1'}).`, view:{...V, upto:L}});
    steps.push({note:`Same 6 random starts, same 20 sequences, same training. Networks that learned the task: LSTM <b>${X.ok} of 6</b>, plain recurrent network ${Y.ok} of 6.`,
      why: X.ok > Y.ok ? 'The gated memory makes learning reliable where the plain loop often fails.' : X.ok===6 && Y.ok===6 ? 'At this length both manage every time; try 20.' : X.ok===Y.ok ? 'No difference at this length.' : 'Here the plain network did better.',
      view:{...V, upto:L}, calc:mlStartList(X), metrics:[['LSTM', `${X.ok} of 6`, X.ok===6 ? 'ok' : 'bad'], ['Plain RNN', `${Y.ok} of 6`]]});
    steps.push({note:`Learning signal reaching step 1 at the start of training: LSTM ${mlNum(sl[0], 3)}, plain recurrent network ${mlNum(sr[0], 3)}. At the last step: ${mlNum(sl[L - 1], 3)} and ${mlNum(sr[L - 1], 3)}.`,
      why: sl[0] > sr[0] ? 'Through the memory cell the signal stays roughly level from end to start, so the first step still gets a say in training.' : 'At this length the plain network\'s signal has not faded yet.',
      view:{...V, upto:L, norms:sl, norms2:sr},
      deep:'LSTMs (Hochreiter and Schmidhuber, 1997) powered speech recognition and translation until transformers. Starting the forget gate open (bias 3 here) is a standard trick. The GRU is a slimmer variant with two gates. Learners Room checks this LSTM\'s gradients against finite differences.'});
    return {steps};
  },
  draw:mlSeqDraw,
};

/* ---------- 14. Attention: a soft lookup ---------- */
/* hand-made vectors (not learned). Key = what a word offers: [is a living thing, is a place or object]. Query = what a word is looking for. Values = keys here. */
export const ML_WORDS = ['the', 'cat', 'sat', 'on', 'the', 'mat', 'because', 'it', 'was', 'tired'];
export const ML_WKEY = {the:[.1, .1], cat:[1.6, .2], sat:[.3, .3], on:[.1, .4], mat:[.2, 1.6], because:[.1, .1], it:[.5, .5], was:[.1, .1], tired:[.6, 0]};
/* where each word's label sits, relative to its point (the cluster near the origin needs room) */
export const ML_WLAB = {the:[.5, -.3], on:[-.12, .1], sat:[.2, .04], it:[0, .14], tired:[.32, .02], cat:[0, .14], mat:[0, .14]};
export const ML_WQ = {it:{q:[2.4, .4], asks:'which thing "it" means: something that can be tired'}, on:{q:[.2, 2.4], asks:'on what: a place or object'}, the:{q:[.6, .6], asks:'nothing in particular'}};
ML_SIMS['attention'] = {
  title:'Look back at the words that matter', engine:'maths',
  controls:[{k:'q', type:'seg', label:'Word asking', opts:[['it', '"it"'], ['on', '"on"'], ['the', '"the"']], def:'it'}, {k:'temp', type:'seg', label:'Sharpness', opts:[['2', 'Soft'], ['1', 'Normal'], ['0.3', 'Sharp']], def:'1'}],
  run(p){
    const K = ML_WORDS.map(w=> ML_WKEY[w]), Q = ML_WQ[p.q], q = Q.q, A = ML.attend(q, K, K, +p.temp), top = A.w.indexOf(Math.max(...A.w)), steps = [], v = s=> ({A, q, show:s, qw:p.q});
    steps.push({note:`A sentence of ${ML_WORDS.length} words. Each word offers a key: two made-up numbers, roughly "is a living thing" and "is a place or object". The word "${p.q}" sends a query asking ${Q.asks}.`,
      why:'A recurrent network must squeeze the whole past into one state. Attention instead lets each word look at every word directly.', view:v(0)});
    steps.push({note:`Score every word: dot product of the query with the word's key, divided by √2 (the vector size). "${ML_WORDS[top]}" scores highest (${mlNum(A.scores[top], 2)}).`, view:v(1),
      calc:ML_WORDS.map((w, i)=> `${w}: ${mlNum(A.scores[i], 3)}`)});
    steps.push({note:`Softmax turns the scores into weights that add up to 1${+p.temp===1 ? '' : ` (after dividing them by the sharpness setting, ${p.temp})`}. "${ML_WORDS[top]}" gets <b>${mlPctS(A.w[top], 0)}</b> of the attention.`,
      why: +p.temp < 1 ? 'Sharp: almost all the weight on one word, like a hard lookup.' : +p.temp > 1 ? 'Soft: the weight spreads over many words.' : A.w[top] < .25 ? 'No word matches well, so the weight spreads out.' : 'Most weight on the best match, some on the rest.',
      view:v(2), calc:ML_WORDS.map((w, i)=> `${w}: ${mlPctS(A.w[i], 1)}`), metrics:[['Top word', ML_WORDS[top]], ['Its weight', mlPctS(A.w[top], 0)]]});
    steps.push({note:`The output is the weighted average of the words' values: (${A.out.map(x=> mlNum(x, 2)).join(', ')}). This is what "${p.q}" carries forward.`,
      why:'Attention is a soft lookup: instead of fetching one item, it blends all items by how well they match the question.', view:v(3),
      deep:'Here the vectors are chosen by hand to show the mechanism. In a transformer, learned matrices turn each word into its query, key and value, and many attention "heads" run side by side. The LLM module builds this out in full.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:380, H:340, x:[-.3, 2.6], y:[-.3, 2.6], clip:true}); let g = P.axes({nx:4, ny:4, xl:'living thing', yl:'place or object'});
    const seen = new Set(); ML_WORDS.forEach((w, i)=>{ const k = ML_WKEY[w], wt = v.show >= 2 ? v.A.w[i] : 0; if(v.show >= 3) g += P.line('ln' + i, k[0], k[1], v.A.out[0], v.A.out[1], 'ml-attn-line" style="stroke-width:' + (.5 + 8*wt).toFixed(2));
      const at = k.join(); if(seen.has(at)) return; seen.add(at); const same = ML_WORDS.filter((x, j)=> ML_WKEY[x].join()===at && ML_WORDS.indexOf(x)===j); g += P.dot('w' + i, k[0], k[1], 'ml-pt k', 5); const off = ML_WLAB[w] || [0, .12]; g += P.text('wl' + i, k[0] + off[0], k[1] + off[1], same.join(' / '), 'ml-lab'); });
    g += P.line('qa', 0, 0, v.q[0], v.q[1], 'ml-attn-line q') + P.dot('qd', v.q[0], v.q[1], 'ml-pt q', 6) + P.text('ql', v.q[0], v.q[1] + .14, 'query', 'ml-lab');
    if(v.show >= 3) g += P.dot('out', v.A.out[0], v.A.out[1], 'ml-star', 8);
    const B = mlPlot({W:300, H:340, x:[0, 1], y:[-.5, ML_WORDS.length - .5], pad:[14, 30, 30, 70]}); let b = '';
    const smax = Math.max(...v.A.scores.map(s=> Math.max(s, 1e-9)));
    ML_WORDS.forEach((w, i)=>{ const y = ML_WORDS.length - 1 - i, val = v.show >= 2 ? v.A.w[i] : v.show >= 1 ? Math.max(0, v.A.scores[i])/smax : 0;
      b += `<text class="ml-tick" x="${B.l - 6}" y="${(B.Y(y) + 4).toFixed(1)}" text-anchor="end">${w}</text><rect data-k="ab${i}" class="ml-bar on ${v.show >= 2 ? 'b' : 'k'}" x="${B.l}" y="${(B.Y(y) - 10).toFixed(1)}" width="${(B.X(val) - B.l).toFixed(1)}" height="20" rx="4"/>`;
      if(v.show >= 1) b += `<text class="ml-tick" x="${(B.X(val) + 4).toFixed(1)}" y="${(B.Y(y) + 4).toFixed(1)}">${v.show >= 2 ? mlPctS(v.A.w[i], 0) : mlNum(v.A.scores[i], 2)}</text>`; });
    return mlStage([[P.svg(g, 'Keys and the query') + mlLegend([['k', 'word key'], ['q', 'query']].concat(v.show >= 3 ? [['star', 'attention output']] : [])), 1.25], [B.svg(b, v.show >= 2 ? 'Attention weights' : 'Match scores'), .8]]);
  },
};
