/* 52-ml-5-algo.js: simulations for the "Algorithms" track, part 1 (the supervised classics). Each model is fitted
   with ML (52-ml-0-engine.js and 52-ml-0b-algo.js), which tests/ml/check_ml.py compares with scikit-learn. */
import { ML } from './52-ml-0-engine.js';
import { ML_SIMS, mlNum, mlPctS, mlPlot, mlStage } from './52-ml-1-kit.js';
import { ML_CL, mlLegend, mlRegion } from './52-ml-3-how.js';
import { mlWave } from './52-ml-4-fit.js';

export const mlAcc = (predict, D)=> ML.accuracy(D.y, D.X.map(r=> predict(r)));
export const ML_MOONS = {box:[-1.6, 2.6, -1.2, 1.7]};
export const mlMoonPlot = (W=520, H=400)=> { const [a, b, c, d] = ML_MOONS.box; return mlPlot({W, H, x:[a, b], y:[c, d], clip:true}); };
export const mlDots = (P, D, cls='', r=5.5, k='p')=> D.X.map((x, i)=> P.dot(k + i, x[0], x[1], 'ml-pt ' + ML_CL[D.y[i]] + cls, r)).join('');

/* ---------- 1. k-nearest neighbours: how many neighbours should vote? ---------- */
ML_SIMS['k-nearest-neighbours'] = {
  title:'Ask the neighbours', engine:'train',
  controls:[{k:'k', type:'range', label:'Neighbours that vote (k)', min:1, max:25, step:2, def:5}, {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:2}],
  run(p){
    const D = ML.moons(30, .25, p.seed), T = ML.moons(100, .25, p.seed + 50), q = [.5, .25], R = ML.knn(D.X, D.y, q, p.k), steps = [];
    const ks = Array.from({length:13}, (_, i)=> 1 + 2*i), tr = ks.map(k=> mlAcc(r=> ML.knn(D.X, D.y, r, k).label, D)), te = ks.map(k=> mlAcc(r=> ML.knn(D.X, D.y, r, k).label, T));
    const i = ks.indexOf(p.k), best = ks[te.indexOf(Math.max(...te))];
    steps.push({note:'60 labelled points in two interlocking moons. k-nearest neighbours does no training at all: it simply keeps them.', why:'All the work happens when a question arrives, so it is called a "lazy" learner.', view:{D, k:p.k}});
    steps.push({note:`A new point arrives at (${q.join(', ')}). Draw the smallest circle that holds its ${p.k} nearest ${p.k===1 ? 'neighbour' : 'neighbours'}: ${R.votes[0] || 0} orange, ${R.votes[1] || 0} violet. It is labelled <b>${R.label ? 'violet' : 'orange'}</b>.`,
      view:{D, k:p.k, q, R}, calc:R.nbrs.slice(0, 5).map(o=> `${mlNum(o.d, 3)} away: ${D.y[o.i] ? 'violet' : 'orange'}`).concat(R.nbrs.length > 5 ? ['…'] : []), metrics:[['Orange votes', R.votes[0] || 0], ['Violet votes', R.votes[1] || 0]]});
    steps.push({note:`Ask the same question at every spot on the map. With k = ${p.k} the boundary is ${p.k===1 ? 'jagged, with islands around single points' : p.k >= 15 ? 'very smooth' : 'fairly smooth'}.`,
      why:'Small k listens to the closest point only, noise included. Large k averages over a wide area and can blur real detail.', view:{D, k:p.k, map:true}});
    steps.push({note:`Training accuracy ${mlPctS(tr[i], 0)}, accuracy on 200 new points <b>${mlPctS(te[i], 0)}</b>. Across every odd k from 1 to 25, the best on new points is k = ${best}.`,
      why: p.k===1 ? 'k = 1 is always 100% on its own training points: each point is its own nearest neighbour.' : 'Pick k by checking new (validation) points, never by the training score.',
      view:{D, k:p.k, map:true, T, chart:{ks, tr, te, best}}, calc:ks.map((k, j)=> `k = ${k}: training ${mlPctS(tr[j], 0)}, new ${mlPctS(te[j], 0)}`),
      metrics:[['Training accuracy', mlPctS(tr[i], 0)], ['New points', mlPctS(te[i], 0), te[i] >= Math.max(...te) - .02 ? 'ok' : ''], ['Best k', best]],
      deep:'Distances need features on similar scales, or the widest feature decides everything. Finding neighbours among millions of points uses index structures (k-d trees, or approximate search as in vector databases).'});
    return {steps};
  },
  draw(v){
    const P = mlMoonPlot();
    let g = (v.map ? mlRegion(P, (x, y)=> ML.knn(v.D.X, v.D.y, [x, y], v.k).label, 30) : '') + P.axes({nx:4, ny:3, xl:'x₁', yl:'x₂'});
    if(v.T) g += mlDots(P, v.T, ' t', 2.5, 't');
    if(v.R){ const rad = v.R.nbrs[v.R.nbrs.length - 1].d; g += `<circle data-k="ring" class="ml-reach" cx="${P.X(v.q[0]).toFixed(1)}" cy="${P.Y(v.q[1]).toFixed(1)}" r="${(P.X(v.q[0] + rad) - P.X(v.q[0])).toFixed(1)}"/>`;
      v.R.nbrs.forEach(o=> g += P.line('l' + o.i, v.q[0], v.q[1], v.D.X[o.i][0], v.D.X[o.i][1], 'ml-link on')); }
    g += mlDots(P, v.D);
    if(v.q) g += P.dot('q', v.q[0], v.q[1], 'ml-pt q ' + ML_CL[v.R.label], 9);
    const map = P.svg(g, 'Points and the neighbours\' vote') + mlLegend([['a', 'orange class'], ['b', 'violet class']]);
    if(!v.chart) return mlStage([[map, 1]]);
    const c = v.chart, R = mlPlot({W:320, H:300, x:[0, 26], y:[.6, 1.02], pad:[16, 12, 30, 44]});
    let r = R.axes({nx:5, ny:4, xl:'k', yl:'accuracy'}) + `<path class="ml-curve" d="M${c.ks.map((k, j)=> R.X(k).toFixed(1) + ' ' + R.Y(Math.max(.6, c.tr[j])).toFixed(1)).join('L')}"/><path class="ml-curve b" d="M${c.ks.map((k, j)=> R.X(k).toFixed(1) + ' ' + R.Y(Math.max(.6, c.te[j])).toFixed(1)).join('L')}"/>`;
    r += R.line('kk', v.k, .6, v.k, 1.02, 'ml-mark a');
    return mlStage([[map, 1.4], [R.svg(r, 'Accuracy for every k') + mlLegend([['line', 'training'], ['b line', 'new points']]), 1]]);
  },
};

/* ---------- 2. Naive Bayes: a bell curve per feature, per class, multiplied ---------- */
ML_SIMS['naive-bayes'] = {
  title:'Multiply the clues', engine:'train',
  controls:[{k:'links', type:'range', label:'New email: links', min:0, max:7, step:.5, def:3}, {k:'caps', type:'range', label:'New email: shouting', min:0, max:7, step:.5, def:3.5}],
  run(p){
    const D = ML.blobs([[1.8, 2], [4, 4.2]], 25, 1, 7), m = ML.nbFit(D.X, D.y), x = [p.links, p.caps], s = ML.nbScores(m, x), pr = ML.nbProba(m, x), steps = [];
    const nm = ['normal', 'spam'], h = (c, j, v)=> ML.normPdf(v, m.cls[c].mu[j], Math.sqrt(m.cls[c].v[j]));
    steps.push({note:'50 emails, each scored for links and shouting: 25 normal (orange), 25 spam (violet).', view:{D}});
    steps.push({note:'Naive Bayes looks at one feature at a time. For each class it fits a bell curve to that feature alone: these are the curves along the edges.', why:'"Naive" because it pretends the features are unrelated within a class. That is rarely true, yet it often works well.',
      view:{D, curves:true}, calc:m.cls.map(c=> `${nm[c.k]}: links ~ mean ${mlNum(c.mu[0], 2)}, spread ${mlNum(Math.sqrt(c.v[0]), 2)}; shouting ~ mean ${mlNum(c.mu[1], 2)}, spread ${mlNum(Math.sqrt(c.v[1]), 2)}`)});
    steps.push({note:`A new email: ${mlNum(p.links)} links, shouting ${mlNum(p.caps)}. Read the height of each curve at those values.`, view:{D, curves:true, x},
      calc:[0, 1].map(c=> `${nm[c]}: height for links ${mlNum(h(c, 0, x[0]), 4)}, for shouting ${mlNum(h(c, 1, x[1]), 4)}`)});
    steps.push({note:`Multiply: share of emails in the class × height for links × height for shouting. Normal ${mlNum(Math.exp(s[0]), 5)}, spam ${mlNum(Math.exp(s[1]), 5)}. Scaled to add up to 1: <b>${mlPctS(pr[1], 0)} spam</b>.`,
      why:'This is Bayes\' rule: prior times evidence, then normalise. Real filters add up logarithms instead of multiplying tiny numbers.',
      view:{D, curves:true, x, pr}, calc:[0, 1].map(c=> `${nm[c]}: 0.5 × ${mlNum(h(c, 0, x[0]), 4)} × ${mlNum(h(c, 1, x[1]), 4)} = ${mlNum(Math.exp(s[c]), 6)}`).concat([`spam = ${mlNum(Math.exp(s[1]), 6)} ÷ (${mlNum(Math.exp(s[0]), 6)} + ${mlNum(Math.exp(s[1]), 6)}) = ${mlNum(pr[1], 4)}`]),
      metrics:[['Chance of spam', mlPctS(pr[1], 0)], ['Answer', nm[ML.nbPredict(m, x)]]]});
    const acc = mlAcc(r=> ML.nbPredict(m, r), D);
    steps.push({note:`The same sum at every spot gives the map. On these emails it is right ${mlPctS(acc, 0)} of the time.`, why:'With bell curves the boundary is a smooth curve, not always a straight line, because each class has its own spreads.', view:{D, curves:true, x, pr, map:m},
      metrics:[['Training accuracy', mlPctS(acc, 0)]], deep:'Naive Bayes trains in one pass (just counts, means and spreads), so it handles millions of words. Text versions count words instead of fitting bell curves (multinomial naive Bayes), the classic early spam filter.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:540, H:440, x:[-1, 7.5], y:[-1, 7.5], pad:[18, 70, 70, 44]});
    let g = (v.map ? mlRegion(P, (x, y)=> ({p:ML.nbProba(v.map, [x, y])[1]}), 30) : '') + P.axes({nx:4, ny:4, xl:'links', yl:'shouting'});
    if(v.curves){ const m = ML.nbFit(v.D.X, v.D.y);
      [0, 1].forEach(c=>{ const mu = m.cls[c].mu, sd = m.cls[c].v.map(Math.sqrt);
        /* bell curves for links along the bottom edge, for shouting along the right edge */
        let d = ''; for(let i = 0; i <= 60; i++){ const x = -1 + 8.5*i/60; d += (i ? 'L' : 'M') + P.X(x).toFixed(1) + ' ' + (P.b + 62 - 120*ML.normPdf(x, mu[0], sd[0])).toFixed(1); } g += `<path data-k="bx${c}" class="ml-curve ${ML_CL[c]}" d="${d}"/>`;
        d = ''; for(let i = 0; i <= 60; i++){ const y = -1 + 8.5*i/60; d += (i ? 'L' : 'M') + (P.r + 8 + 120*ML.normPdf(y, mu[1], sd[1])).toFixed(1) + ' ' + P.Y(y).toFixed(1); } g += `<path data-k="by${c}" class="ml-curve ${ML_CL[c]}" d="${d}"/>`; });
      if(v.x) g += `<line class="ml-mark b" x1="${P.X(v.x[0]).toFixed(1)}" y1="${P.t}" x2="${P.X(v.x[0]).toFixed(1)}" y2="${P.b + 64}"/><line class="ml-mark b" x1="${P.l}" y1="${P.Y(v.x[1]).toFixed(1)}" x2="${P.r + 64}" y2="${P.Y(v.x[1]).toFixed(1)}"/>`; }
    g += mlDots(P, v.D);
    if(v.x) g += P.dot('q', v.x[0], v.x[1], 'ml-pt q' + (v.pr ? ' ' + ML_CL[v.pr[1] >= .5 ? 1 : 0] : ''), 9);
    return mlStage([[P.svg(g, 'Emails, the bell curves and the chance of spam') + mlLegend([['a', 'normal'], ['b', 'spam']]), 1]]);
  },
};

/* ---------- 3. Decision trees: twenty questions, learned ---------- */
export function mlTreeDiagram(T, upTo, names){
  const shown = T.nodes.filter(n=> n.id===0 || (n.parent!=null && n.parent < upTo && T.nodes[n.parent].f!=null)), pos = {}, rowH = 62;
  const depth = Math.max(...shown.map(n=> n.depth)), on = new Set(shown.map(n=> n.id)), kids = n=> [n.l, n.r].filter(c=> c!=null && on.has(c));
  /* leaves sit side by side in reading order; every question sits above the middle of its two branches, so boxes never overlap */
  let leaf = 0; const place = id=>{ const n = T.nodes[id], c = kids(n); pos[id] = c.length ? c.map(place).reduce((a, b)=> a + b)/c.length : 46 + 92*leaf++; return pos[id]; };
  place(0); const W = Math.max(460, 92*leaf); if(92*leaf < W) Object.keys(pos).forEach(k=> pos[k] += (W - 92*leaf)/2);
  let s = '';
  shown.forEach(n=>{ if(n.id){ s += `<line class="ml-edge" x1="${pos[n.parent].toFixed(1)}" y1="${(T.nodes[n.parent].depth*rowH + 34).toFixed(1)}" x2="${pos[n.id].toFixed(1)}" y2="${(n.depth*rowH + 12).toFixed(1)}"/>`; } });
  shown.forEach(n=>{ const split = n.f!=null && n.id < upTo, x = pos[n.id], y = n.depth*rowH + 12;
    s += `<g data-k="n${n.id}"><rect class="ml-node-box ${split ? '' : ML_CL[n.label]}" x="${(x - 42).toFixed(1)}" y="${y}" width="84" height="24" rx="6"/><text class="ml-node-t" x="${x.toFixed(1)}" y="${y + 16}" text-anchor="middle">${split ? `${names[n.f]} ≤ ${mlNum(n.t, 2)}?` : n.c.join(' : ')}</text></g>`; });
  return `<svg class="ml-svg" viewBox="0 0 ${W} ${(depth + 1)*rowH}" role="img" aria-label="The tree of questions">${s}</svg>`;
}
ML_SIMS['decision-trees'] = {
  title:'Twenty questions, learned', engine:'train',
  controls:[{k:'depth', type:'range', label:'Maximum depth', min:1, max:6, step:1, def:3}, {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:3}],
  run(p){
    const D = ML.moons(30, .25, p.seed), T = ML.moons(100, .25, p.seed + 50), M = ML.treeFit(D.X, D.y, {depth:p.depth}), n = ML.treeSplits(M), steps = [];
    steps.push({note:'60 points, two classes. A decision tree will split the map with yes/no questions, one feature at a time.', why:'Trees are easy to read, need no feature scaling, and handle mixed kinds of data.', view:{D, M, upTo:0}});
    const splits = M.nodes.filter(nd=> nd.f!=null), show = splits.length <= 6 ? splits : splits.slice(0, 3).concat(splits.slice(-1));
    show.forEach((nd, j)=>{ const upTo = nd.id + 1;
      steps.push({note: j===0 ? `The first question is the one that best separates the classes: <b>is x${nd.f===0 ? '₁' : '₂'} ≤ ${mlNum(nd.t, 2)}?</b> It lowers the impurity by ${mlNum(nd.gain, 3)}.` : `Split ${splits.indexOf(nd) + 1} of ${n}: inside one region, ask <b>x${nd.f===0 ? '₁' : '₂'} ≤ ${mlNum(nd.t, 2)}?</b>`,
        why: j===0 ? 'The tree tries every feature and every cut, and keeps the one whose two sides are purest (lowest Gini impurity, next lesson).' : j===1 ? 'Each region is split on its own, so the tree builds up a staircase boundary.' : '',
        view:{D, M, upTo}, calc:[`region before: ${nd.c.join(' orange : ')} violet, impurity ${mlNum(nd.imp, 3)}`, `gain = ${mlNum(nd.gain, 4)}`], metrics:[['Splits so far', splits.indexOf(nd) + 1], ['Depth limit', p.depth]]}); });
    const tr = mlAcc(r=> ML.treePredict(M, r), D), te = mlAcc(r=> ML.treePredict(M, r), T);
    steps.push({note:`The full tree has ${n} ${n===1 ? 'question' : 'questions'}. Training accuracy ${mlPctS(tr, 0)}, on 200 new points <b>${mlPctS(te, 0)}</b>.`,
      why: p.depth <= 1 ? 'One question cannot follow the moons: underfitting.' : p.depth >= 6 ? 'Deep trees carve out boxes around single points: near-perfect training accuracy, worse on new points.' : 'A few questions capture the shape without memorising the noise.',
      view:{D, M, upTo:Infinity, T}, metrics:[['Questions', n], ['Training accuracy', mlPctS(tr, 0)], ['New points', mlPctS(te, 0)]],
      deep:'Without a depth limit a tree keeps splitting until every leaf is pure, which is pure memorisation. Limits on depth, leaf size or pruning stop that; forests and boosting (two lessons on) combine many trees instead.'});
    return {steps};
  },
  draw(v){
    const P = mlMoonPlot(460, 400);
    let g = (v.upTo ? mlRegion(P, (x, y)=> ML.treePredict(v.M, [x, y], v.upTo), 34) : '') + P.axes({nx:4, ny:3, xl:'x₁', yl:'x₂'});
    if(v.T) g += mlDots(P, v.T, ' t', 2.5, 't');
    g += mlDots(P, v.D);
    return mlStage([[P.svg(g, 'Points and the tree\'s regions'), 1.15], [`<div class="ml-stack"><p class="ml-cap">The questions (counts are orange : violet)</p>${mlTreeDiagram(v.M, v.upTo, ['x₁', 'x₂'])}</div>`, 1]]);
  },
};

/* ---------- 4. Split quality: Gini and entropy ---------- */
ML_SIMS['split-quality'] = {
  title:'Which cut is best?', engine:'maths',
  controls:[{k:'crit', type:'seg', label:'Impurity measure', opts:[['gini', 'Gini'], ['entropy', 'Entropy']], def:'gini'}, {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:1}],
  run(p){
    const r = ML.rng(p.seed), X = [], y = [];
    for(let i = 0; i < 16; i++){ const x = +(10*(i + .2 + .6*r())/16).toFixed(2); X.push([x]); y.push(+(x + 2.2*ML.gauss(r) > 5)); }
    const all = y.map((_, i)=> i), I = p.crit==='gini' ? ML.gini : ML.entropy, c0 = [y.filter(v=> !v).length, y.filter(v=> v).length], C = ML.cuts(X, y, all, 0, 2, p.crit), best = C.reduce((a, b)=> b.w < a.w - 1e-12 ? b : a), steps = [];
    const nm = p.crit==='gini' ? 'Gini impurity' : 'entropy';
    steps.push({note:`16 sensor readings along one line, ${c0[0]} labelled "ok" (orange) and ${c0[1]} "fault" (violet). Where should a tree cut the line?`, view:{X, y, C}});
    steps.push({note:`Measure how mixed the whole group is. ${p.crit==='gini' ? 'Gini: the chance two random picks disagree' : 'Entropy: how many yes/no questions, on average, to learn a label'}. Here it is <b>${mlNum(I(c0), 3)}</b>.`,
      why: p.crit==='gini' ? 'Gini is 0 for a pure group and 0.5 for a 50:50 mix of two classes.' : 'Entropy is 0 for a pure group and 1 bit for a 50:50 mix of two classes.', view:{X, y, C},
      calc:[p.crit==='gini' ? `1 − (${c0[0]}/16)² − (${c0[1]}/16)² = ${mlNum(I(c0), 4)}` : `−(${c0[0]}/16)·log₂(${c0[0]}/16) − (${c0[1]}/16)·log₂(${c0[1]}/16) = ${mlNum(I(c0), 4)}`]});
    [C[0], C[Math.floor(C.length/2)]].forEach((c, j)=> steps.push({note:`Try a cut at ${mlNum(c.t, 2)}: left ${c.L.join(':')}, right ${c.R.join(':')}. The weighted ${nm} of the two sides is ${mlNum(c.w, 3)}.`,
      why: j===0 ? 'Each side is scored on its own, then weighted by how many points it holds. Lower is better.' : '', view:{X, y, C, cut:c},
      calc:[`left ${nm} = ${mlNum(c.il, 4)} (${c.nl} points)`, `right ${nm} = ${mlNum(c.ir, 4)} (${c.nr} points)`, `weighted = (${c.nl}×${mlNum(c.il, 3)} + ${c.nr}×${mlNum(c.ir, 3)}) ÷ 16 = ${mlNum(c.w, 4)}`]}));
    steps.push({note:`Try every cut between neighbouring readings (${C.length} of them). The lowest weighted ${nm} is at <b>${mlNum(best.t, 2)}</b>: ${mlNum(best.w, 3)}, a gain of ${mlNum(I(c0) - best.w, 3)}.`,
      why:'Trees do exactly this for every feature at every node, then keep the overall best.', view:{X, y, C, cut:best, curve:true},
      calc:[`best cut ${mlNum(best.t, 3)}: left ${best.L.join(':')}, right ${best.R.join(':')}`, `gain = ${mlNum(I(c0), 4)} − ${mlNum(best.w, 4)} = ${mlNum(I(c0) - best.w, 4)}`], metrics:[['Best cut', mlNum(best.t, 2)], ['Weighted ' + nm, mlNum(best.w, 3)], ['Gain', mlNum(I(c0) - best.w, 3), 'ok']],
      deep:'Gini and entropy nearly always pick the same cut; Gini is a little cheaper (no logarithm), so it is scikit-learn\'s default. For predicting numbers, trees use the drop in squared error instead.'});
    return {steps};
  },
  draw(v, p){
    const I = p.crit==='gini' ? ML.gini : ML.entropy, top = p.crit==='gini' ? .55 : 1.05, P = mlPlot({W:620, H:380, x:[0, 10], y:[-.25, top], pad:[18, 18, 34, 48]});
    let g = P.axes({nx:10, ny:4, xl:'reading', yl:'weighted impurity'});
    if(v.curve) g += `<path class="ml-curve a" d="M${v.C.map(c=> P.X(c.t).toFixed(1) + ' ' + P.Y(c.w).toFixed(1)).join('L')}"/>`;
    if(v.cut) g += P.line('cut', v.cut.t, -.25, v.cut.t, top, 'ml-mark b') + P.dot('cw', v.cut.t, v.cut.w, 'ml-pt a', 6);
    v.X.forEach((x, i)=> g += P.dot('p' + i, x[0], -.14, 'ml-pt ' + ML_CL[v.y[i]], 7));
    return mlStage([[P.svg(g, 'Readings on a line and the impurity of every cut') + mlLegend([['a', 'ok'], ['b', 'fault']]), 1]]);
  },
};

/* ---------- 5. Random forests: many different trees, one vote ---------- */
ML_SIMS['random-forests'] = {
  title:'A crowd of trees', engine:'train',
  controls:[{k:'trees', type:'seg', label:'Trees', opts:[['1', '1'], ['5', '5'], ['25', '25']], def:25}, {k:'seed', type:'range', label:'Bootstrap (seed)', min:1, max:8, def:3}],
  run(p){ p = Object.assign({}, p, {trees:+p.trees});
    const D = ML.moons(40, .32, 5), T = ML.moons(150, .32, 55), F = ML.forestFit(D.X, D.y, p.trees, 6, p.seed), steps = [];
    const one = mlAcc(r=> ML.treePredict(F.trees[0].T, r), T), all = mlAcc(r=> ML.forestPredict(F, r), T);
    const uniq = F.trees[0].pick.filter((v, i, a)=> a.indexOf(v)===i).length;
    steps.push({note:'80 noisy points. One deep tree (depth 6) memorises the noise. Can many trees do better than one?', view:{D, F, upto:0}});
    steps.push({note:`Tree 1 learns from a <b>bootstrap sample</b>: 80 picks with replacement, so some points come twice and ${80 - uniq} are left out. Its map has odd islands.`,
      why:'Each tree sees slightly different data, so each makes different mistakes.', view:{D, F, upto:1, pick:F.trees[0].pick}, calc:[`distinct points in sample = ${uniq} of 80`], metrics:[['One tree on new points', mlPctS(one, 0)]]});
    if(p.trees > 1){ steps.push({note:'Tree 2 gets a different sample, and draws different islands.', view:{D, F, upto:1, only:1, pick:F.trees[1].pick}});
      steps.push({note:`All ${p.trees} trees vote at every spot; the majority wins. Islands that only one tree drew are outvoted.`, why:'Averaging many noisy but independent guesses cancels much of the noise. This is bagging (bootstrap aggregating).',
        view:{D, F, upto:p.trees}}); }
    steps.push({note:`On 300 new points: one tree ${mlPctS(one, 0)}, the forest of ${p.trees} <b>${mlPctS(all, 0)}</b>.`,
      why: p.trees===1 ? 'A forest of one is just a tree. Try 25.' : all > one ? 'The crowd beats its typical member: lower variance, the same low bias.' : 'Here the vote did not help; with more trees it usually does.',
      view:{D, F, upto:p.trees, T}, metrics:[['One tree', mlPctS(one, 0)], [`Forest of ${p.trees}`, mlPctS(all, 0), all >= one ? 'ok' : 'bad']],
      deep:'Real random forests also let each split consider only a random few of the features, which makes the trees even more different. With two features here, every split may use both. Forests are a strong default for table data.'});
    return {steps};
  },
  draw(v){
    const P = mlMoonPlot();
    let g = (v.upto ? mlRegion(P, (x, y)=> v.only!=null ? ML.treePredict(v.F.trees[v.only].T, [x, y]) : ML.forestPredict(v.F, [x, y], v.upto), 30) : '') + P.axes({nx:4, ny:3, xl:'x₁', yl:'x₂'});
    if(v.T) g += mlDots(P, v.T, ' t', 2.2, 't');
    const inS = v.pick ? new Set(v.pick) : null;
    g += v.D.X.map((x, i)=> P.dot('p' + i, x[0], x[1], 'ml-pt ' + ML_CL[v.D.y[i]] + (inS && !inS.has(i) ? ' out' : ''), 5)).join('');
    return mlStage([[P.svg(g, 'Points and the forest\'s vote') + mlLegend([['a', 'class A'], ['b', 'class B']].concat(v.pick ? [['out', 'left out of this sample']] : [])), 1]]);
  },
};

/* ---------- 6. Gradient boosting: each small tree fixes what is still wrong ---------- */
ML_SIMS['gradient-boosting'] = {
  title:'Fix the leftovers, one small tree at a time', engine:'train',
  controls:[{k:'rate', type:'seg', label:'Learning rate', opts:[['0.1', '0.1'], ['0.3', '0.3'], ['1', '1']], def:'0.3'}, {k:'depth', type:'seg', label:'Tree depth', opts:[['1', '1 (stumps)'], ['2', '2']], def:1}],
  run(p){ p = Object.assign({}, p, {depth:+p.depth});
    const D = mlWave(40, 9, .2), T = mlWave(80, 99, .2), X = D.xs.map(x=> [x]), G = ML.boost(X, D.ys, 60, +p.rate, p.depth), steps = [];
    const te = m => ML.mse(T.ys, T.xs.map(x=> G.at([x], m)));
    steps.push({note:`40 points. Round 0: predict the average, ${mlNum(G.base, 3)}, everywhere. Squared error ${mlNum(G.hist[0].loss, 3)}.`, why:'Boosting starts with something simple and improves it step by step.', view:{D, G, m:0}});
    [1, 2, 3, 10, 60].forEach((m, j)=>{ const h = G.hist[m], T0 = G.trees[m - 1], sp = T0.nodes.filter(n=> n.f!=null).map(n=> mlNum(n.t, 2));
      steps.push({note: j===0 ? `Round 1: fit a tiny tree (${p.depth===1 ? 'one question' : 'two levels of questions'}) to the <b>leftovers</b>, the gaps between the data and the current prediction. Add ${p.rate} of it.` : `Round ${m}: error ${mlNum(h.loss, 4)} on the training points, ${mlNum(te(m), 4)} on new ones.`,
        why: j===0 ? 'The leftovers show what is still wrong. Each tree only has to fix part of it.' : j===1 ? 'Each round the prediction gains one more step in its staircase, in the place where it was most wrong.' : j===4 ? (+p.rate===1 ? 'A full-size step each round chases the noise quickly: watch the training error fall below the new-point error.' : 'Small steps over many rounds build a smooth fit.') : '',
        view:{D, G, m, T: m===60 ? T : null}, calc:[`tree ${m} cuts at x = ${sp.join(', ')}`, `prediction ← prediction + ${p.rate} × tree ${m}`, `training squared error = ${mlNum(h.loss, 4)}`], metrics:[['Round', m], ['Training error', mlNum(h.loss, 4)], ['New points', mlNum(te(m), 4)]],
        deep: m===60 ? 'Gradient boosting libraries (XGBoost, LightGBM, CatBoost) win most competitions on table data. They add tricks such as random row samples, careful regularisation and early stopping on validation data.' : ''}); });
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:620, H:400, x:[-1.05, 1.05], y:[-1.8, 1.8], clip:true});
    let g = P.axes({nx:4, ny:4, xl:'x', yl:'y'});
    const F = v.D.xs.map(x=> v.G.at([x], v.m));
    v.D.xs.forEach((x, i)=> g += P.line('r' + i, x, v.D.ys[i], x, F[i], 'ml-res bad'));
    g += P.curve(x=> v.G.at([x], v.m), 'fit', 'ml-curve a thick', 120, -1.05, 1.05);
    if(v.T) v.T.xs.forEach((x, i)=> g += P.dot('t' + i, x, v.T.ys[i], 'ml-pt t', 3));
    v.D.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.D.ys[i], 'ml-pt k', 5));
    return mlStage([[P.svg(g, 'Data and the boosted prediction'), 1]]);
  },
};

/* ---------- 7. Support vector machines: the widest street ---------- */
export const ML_SVM_C = [['0.01', '0.01'], ['0.1', '0.1'], ['1', '1'], ['100', '100']];
ML_SIMS['svm'] = {
  title:'The widest street between the classes', engine:'train',
  controls:[{k:'C', type:'seg', label:'Penalty for points in the street (C)', opts:ML_SVM_C, def:'1'}, {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:4}],
  run(p){
    const D = ML.blobs([[2, 2], [4.3, 4.1]], 20, 1, p.seed), S = ML.svmFit(D.X, D.y, +p.C), steps = [];
    const width = 2/Math.hypot(...S.w), inside = D.X.filter(x=> Math.abs(S.f(x)) < 1 - 1e-6).length, wrong = D.X.filter((x, i)=> (S.f(x) >= 0)!==(D.y[i]===1)).length;
    /* other lines that also separate the training points: the SVM line turned and shifted, kept only if every point stays on its side */
    const cx = ML.mean(S.sv.map(i=> D.X[i][0])), cy = ML.mean(S.sv.map(i=> D.X[i][1])), tries = [];
    [[-14, .35], [11, -.3], [-6, -.45], [18, .2]].forEach(([deg, off])=>{ const a = Math.atan2(S.w[1], S.w[0]) + deg*Math.PI/180, w = [Math.cos(a), Math.sin(a)], b = -(w[0]*cx + w[1]*cy) + off;
      if(tries.length < 3 && D.X.every((x, i)=> (w[0]*x[0] + w[1]*x[1] + b >= 0)===(D.y[i]===1))) tries.push({w, b}); });
    steps.push({note: tries.length ? `40 points in two classes. Many straight lines separate them: here are ${tries.length} that all get every point right. Which one should we trust?` : '40 points in two classes. Which straight line between them should we trust?', view:{D, tries}});
    steps.push({note:'A support vector machine picks the line with the <b>widest street</b> around it: the biggest gap to the nearest points on each side.', why:'A wide margin leaves room for new points that land a little off from the training ones.', view:{D, S}});
    steps.push({note:`The street is ${mlNum(width, 2)} wide. Only the points on its edges or inside it (ringed) hold it in place: the <b>${S.sv.length} support vectors</b>. Move any other point and nothing changes.`,
      why:'The solution depends on a handful of points, which is what makes SVMs efficient and gave them their name.', view:{D, S, sv:true}, calc:[`line: ${mlNum(S.w[0], 3)}·x₁ ${S.w[1] < 0 ? '−' : '+'} ${mlNum(Math.abs(S.w[1]), 3)}·x₂ ${S.b < 0 ? '−' : '+'} ${mlNum(Math.abs(S.b), 3)} = 0`, `street width = 2 ÷ |w| = ${mlNum(width, 3)}`],
      metrics:[['Street width', mlNum(width, 2)], ['Support vectors', S.sv.length]]});
    steps.push({note:`C sets the price of points inside the street or on the wrong side. With C = ${p.C}: ${inside} ${inside===1 ? 'point sits' : 'points sit'} in the street and ${wrong} ${wrong===1 ? 'is' : 'are'} misclassified.`,
      why: +p.C <= .1 ? 'A low C accepts many points in the street in return for a wide, calm boundary.' : +p.C >= 100 ? 'A high C allows almost no violations: a narrow street squeezed between the closest points.' : 'A middle C trades a few violations for a wider street.',
      view:{D, S, sv:true}, metrics:[['C', p.C], ['Points in the street', inside], ['Misclassified', wrong], ['Street width', mlNum(width, 2)]],
      deep:'The solver (the same pair-at-a-time method as LIBSVM, which scikit-learn uses) found this in ' + S.iters + ' steps. Next lesson: kernels let the same machine draw curved streets.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:560, H:440, x:[-.5, 7], y:[-.5, 7], clip:true});
    let g = P.axes({nx:7, ny:7, xl:'x₁', yl:'x₂'});
    if(v.S){ const [w1, w2] = v.S.w, b = v.S.b, L = c=> [[-.5, (c - b - w1*-.5)/w2], [7, (c - b - w1*7)/w2]];
      const [a1, a2] = L(1), [c1, c2] = L(-1);
      g += `<path data-k="street" class="ml-street" d="M${P.X(a1[0]).toFixed(1)} ${P.Y(a1[1]).toFixed(1)}L${P.X(a2[0]).toFixed(1)} ${P.Y(a2[1]).toFixed(1)}L${P.X(c2[0]).toFixed(1)} ${P.Y(c2[1]).toFixed(1)}L${P.X(c1[0]).toFixed(1)} ${P.Y(c1[1]).toFixed(1)}Z"/>`;
      [[1, 'up'], [-1, 'dn']].forEach(([c, k])=>{ const [e1, e2] = L(c); g += P.line(k, e1[0], e1[1], e2[0], e2[1], 'ml-mark b'); });
      const [m1, m2] = L(0); g += P.line('bd', m1[0], m1[1], m2[0], m2[1], 'ml-fit a'); }
    else (v.tries || []).forEach((t, i)=> g += P.line('try' + i, -.5, -(t.b + t.w[0]*-.5)/t.w[1], 7, -(t.b + t.w[0]*7)/t.w[1], 'ml-fit b'));
    if(v.sv) v.S.sv.forEach(i=> g += P.dot('s' + i, v.D.X[i][0], v.D.X[i][1], 'ml-ring k', 10));
    g += mlDots(P, v.D);
    return mlStage([[P.svg(g, 'Two classes and the widest street') + (v.sv ? mlLegend([['a', 'class A'], ['b', 'class B'], ['ring k', 'support vector']]) : ''), 1]]);
  },
};

/* ---------- 8. The kernel trick: curved streets ---------- */
ML_SIMS['kernel-trick'] = {
  title:'Curved boundaries from the same machine', engine:'train',
  controls:[{k:'kernel', type:'seg', label:'Kernel', opts:[['linear', 'Straight (linear)'], ['rbf', 'Curved (RBF)']], def:'rbf'}, {k:'gamma', type:'seg', label:'Reach of each point (γ)', opts:[['0.3', '0.3 (wide)'], ['2', '2'], ['20', '20 (narrow)']], def:'2'}],
  run(p){
    const D = ML.moons(30, .2, 6), T = ML.moons(100, .2, 60), S = ML.svmFit(D.X, D.y, 3, p.kernel, +p.gamma), steps = [];
    const tr = mlAcc(r=> +(S.f(r) >= 0), D), te = mlAcc(r=> +(S.f(r) >= 0), T);
    steps.push({note:'Two moons: no straight street separates them.', view:{D}});
    steps.push({note: p.kernel==='linear' ? 'A linear SVM still draws the widest straight street it can, and many points end up on the wrong side.' : `An RBF kernel measures similarity as a bump around each point: e^(−γ·distance²). Here γ = ${p.gamma}. The SVM builds its boundary out of these bumps.`,
      why: p.kernel==='linear' ? 'Linear: the decision is a weighted sum of the features themselves.' : 'Mathematically this is a straight street in a space with infinitely many features, without ever computing them: the kernel trick.',
      view:{D, S, map:true}, calc: p.kernel==='rbf' ? [`similarity of two points 1 apart = e^(−${p.gamma}) = ${mlNum(Math.exp(-p.gamma), 4)}`] : []});
    steps.push({note: p.kernel==='linear' ? `${S.sv.length} of the 60 points are support vectors (ringed). A straight line is the best this kernel can do.` : `${S.sv.length} of the 60 points are support vectors (ringed): the boundary is a weighted sum of bumps around just these.`, view:{D, S, map:true, sv:true}, metrics:[['Support vectors', S.sv.length]]});
    steps.push({note:`Training accuracy ${mlPctS(tr, 0)}; on 200 new points <b>${mlPctS(te, 0)}</b>.`,
      why: p.kernel==='linear' ? 'Too simple for this shape.' : +p.gamma >= 20 ? 'Narrow bumps hug each training point: islands appear and new points suffer. That is overfitting.' : +p.gamma <= .3 ? 'Wide bumps blur together into an almost straight boundary.' : 'Bumps of the right reach follow the moons smoothly.',
      view:{D, S, map:true, sv:true, T}, metrics:[['Training accuracy', mlPctS(tr, 0)], ['New points', mlPctS(te, 0), Math.round(te*100) >= 90 ? 'ok' : 'bad'], ['Support vectors', S.sv.length]],
      deep:'Kernels work for any method written in terms of dot products between examples. They shine on small and medium datasets; with millions of points the n × n similarity table becomes too big, and neural networks usually take over.'});
    return {steps};
  },
  draw(v){
    const P = mlMoonPlot();
    let g = (v.map ? mlRegion(P, (x, y)=> ({p:ML.sigmoid(2*v.S.f([x, y]))}), 34) : '') + P.axes({nx:4, ny:3, xl:'x₁', yl:'x₂'});
    if(v.T) g += mlDots(P, v.T, ' t', 2.5, 't');
    if(v.sv) v.S.sv.forEach(i=> g += P.dot('s' + i, v.D.X[i][0], v.D.X[i][1], 'ml-ring k', 9));
    g += mlDots(P, v.D);
    return mlStage([[P.svg(g, 'Moons and the SVM\'s boundary') + (v.sv ? mlLegend([['a', 'class A'], ['b', 'class B'], ['ring k', 'support vector']]) : ''), 1]]);
  },
};
