/* 52-ml-4-fit.js: simulations for the "How machine learning works" track, part 2 (preparing features, judging a
   model fairly, overfitting and its cures, and the first classifier). Every model is really fitted with ML
   (52-ml-0-engine.js) on seeded, invented data generated below. */

/* a wavy truth, y = sin(3x), sampled at n points across −1..1 with seeded noise */
import { ML } from './52-ml-0-engine.js';
import { ML_SIMS, mlNum, mlPctS, mlPlot, mlStage } from './52-ml-1-kit.js';
import { mlHeat } from './52-ml-2-maths.js';
import { ML_CL, mlLegend, mlRegion } from './52-ml-3-how.js';
export const mlTruth = x => Math.sin(3*x);
export function mlWave(n, seed, noise=.25){ const r = ML.rng(seed), xs = [], ys = []; for(let i = 0; i < n; i++){ const x = +(-1 + 2*(i + .15 + .7*r())/n).toFixed(3); xs.push(x); ys.push(+(mlTruth(x) + noise*ML.gauss(r)).toFixed(3)); } return {xs, ys}; }
export const mlPolyMse = (m, S)=> ML.mse(S.ys, S.xs.map(x=> ML.polyAt(m, x)));
/* draw a fitted polynomial with a fixed number of points, so changing the degree morphs one curve into the next */
export const mlPolyPath = (P, m, k, cls)=> P.curve(x=> ML.polyAt(m, x), k, cls || 'ml-curve a', 90, -1.05, 1.05);

/* ---------- 10. Feature scaling: round bowls train fast, long valleys train slowly ---------- */
export function mlHomes(){ const r = ML.rng(11), X = [], y = []; for(let i = 0; i < 30; i++){ const rooms = 1 + Math.floor(r()*6), area = Math.round(25 + rooms*22 + 18*ML.gauss(r)); X.push([area, rooms]); y.push(Math.round(30 + 1.1*area + 18*rooms + 15*ML.gauss(r))); } return {X, y}; }
ML_SIMS['feature-scaling'] = {
  title:'Same data, different shape of valley', engine:'train',
  controls:[{k:'mode', type:'seg', label:'Features', opts:[['raw', 'As measured (m² and rooms)'], ['scaled', 'Standardised']], def:'raw'}],
  run(p){
    const H0 = mlHomes(), my = ML.mean(H0.y), y = H0.y.map(v=> v - my), Sd = ML.standardize(H0.X);
    /* both versions are centred (each column minus its average) so the intercept is exactly zero and the loss can be drawn over the two weights */
    const X = p.mode==='raw' ? H0.X.map(r=> r.map((v, j)=> v - Sd.mu[j])) : Sd.Z, n = X.length;
    const C = [0, 1].map(i=> [0, 1].map(j=> ML.sum(X.map(r=> r[i]*r[j]))/n)), tr = C[0][0] + C[1][1], dt = ML.det2(C), disc = Math.sqrt(tr*tr/4 - dt), lmax = tr/2 + disc, lmin = tr/2 - disc;
    const rate = +(.9/lmax).toPrecision(2), N = 100, H = ML.linearGD(X, y, [0, 0], 0, rate, N), best = ML.linearFit(X, y), bestL = ML.mse(y, ML.linearPredict(best, X));
    const hit = H.findIndex(h=> h.loss - bestL < .01*bestL), steps = [];
    const names = p.mode==='raw' ? ['w for area (per m²)', 'w for rooms'] : ['w for area (scaled)', 'w for rooms (scaled)'];
    steps.push({note: p.mode==='raw' ? `30 homes: floor area runs from ${Math.min(...H0.X.map(r=> r[0]))} to ${Math.max(...H0.X.map(r=> r[0]))} m², rooms only from 1 to 6. Their spreads differ about ${mlNum(Math.sqrt(C[0][0]/C[1][1]), 0)} times.` : `The same 30 homes, with each feature <b>standardised</b>: minus its average, divided by its spread. Now both have spread 1.`,
      why: p.mode==='raw' ? 'Gradient descent does not know what a square metre is. It only sees that one column has much bigger numbers.' : 'Standardising changes the units, not the information: the model can still predict exactly as well.',
      view:{X, y, H, u:0, best}, calc: p.mode==='raw' ? [`spread of area = ${mlNum(Math.sqrt(C[0][0]), 2)} m²`, `spread of rooms = ${mlNum(Math.sqrt(C[1][1]), 2)}`] : [`area: (m² − ${mlNum(Sd.mu[0], 1)}) ÷ ${mlNum(Sd.sd[0], 2)}`, `rooms: (rooms − ${mlNum(Sd.mu[1], 2)}) ÷ ${mlNum(Sd.sd[1], 2)}`]});
    steps.push({note:`The loss over the two weights is a ${lmax/lmin > 20 ? '<b>long, thin valley</b>' : '<b>round bowl</b>'}: it is ${mlNum(lmax/lmin, 0)} times steeper across than along.`,
      why:'The safe learning rate is set by the steepest direction. In a long valley that rate is tiny for the gentle direction, so progress along it crawls.',
      view:{X, y, H, u:0, best}, calc:[`steepness: ${mlNum(lmax, 3)} and ${mlNum(lmin, 4)}`, `ratio = ${mlNum(lmax/lmin, 1)}`, `largest safe rate ≈ 1 ÷ ${mlNum(lmax, 3)}, so use ${rate}`], metrics:[['Steepness ratio', mlNum(lmax/lmin, 0)], ['Learning rate', rate]]});
    [1, 5, 20, 100].forEach(i=>{ const h = H[i]; steps.push({note:`Step ${i}: loss ${mlNum(h.loss, 1)} (best possible ${mlNum(bestL, 1)}).`,
      why: i===5 ? (lmax/lmin > 20 ? 'The path drops quickly into the valley floor, then barely moves along it.' : 'The path heads almost straight for the bottom.') : i===100 ? (hit > 0 ? `It got within 1% of the best loss at step ${hit}.` : 'After 100 steps it is still far from the best loss.') : '',
      view:{X, y, H, u:i, best}, metrics:[['Step', i], [names[0], mlNum(h.w[0], 3)], [names[1], mlNum(h.w[1], 3)], ['Loss', mlNum(h.loss, 1)], ['Within 1% of best', hit > 0 && i >= hit ? 'at step ' + hit : 'not yet', hit > 0 && i >= hit ? 'ok' : 'bad']],
      deep: i===100 ? 'Standardise before gradient descent, k-nearest neighbours, SVMs and neural networks. Trees do not care about scale. Always compute the average and spread on the training data only, then apply them to new data.' : ''}); });
    return {steps};
  },
  draw(v){
    /* the window holds the start, the best weights and the whole path walked in N steps, with a margin */
    const bw = v.best.w, pts = v.H.map(h=> h.w).concat([bw, [0, 0]]), ext = j=>{ const a = Math.min(...pts.map(q=> q[j])), b = Math.max(...pts.map(q=> q[j])), m = (b - a)*.12 || 1; return [a - m, b + m]; };
    const Q = mlPlot({W:560, H:420, x:ext(0), y:ext(1), clip:true});
    const S = {f:(a, b)=> Math.log1p(ML.mse(v.y, v.X.map(r=> a*r[0] + b*r[1])))};
    let q = mlHeat(Q, S, 'bowl', 34) + Q.axes({nx:5, ny:5, xl:'weight for area', yl:'weight for rooms'}) + `<circle class="ml-star" cx="${Q.X(bw[0]).toFixed(1)}" cy="${Q.Y(bw[1]).toFixed(1)}" r="6"/>`;
    q += `<path class="ml-path" d="M${v.H.slice(0, v.u + 1).map(h=> Q.X(h.w[0]).toFixed(1) + ' ' + Q.Y(h.w[1]).toFixed(1)).join('L')}"/>` + Q.dot('wb', v.H[v.u].w[0], v.H[v.u].w[1], 'ml-pt a', 7);
    return mlStage([[Q.svg(q, 'Loss over the two weights, and the path of gradient descent'), 1]]);
  },
};

/* ---------- 11. Feature engineering: a better column beats a cleverer model ---------- */
export const mlRingFeat = (r, mode)=> mode==='r' ? [r[0], r[1], r[0]*r[0] + r[1]*r[1]] : r.slice();
ML_SIMS['feature-engineering'] = {
  title:'Add the right column', engine:'train',
  controls:[
    {k:'feat', type:'seg', label:'Features the model sees', opts:[['xy', 'x and y'], ['r', 'x, y and x² + y²']], def:'xy'},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:1},
  ],
  run(p){
    const D = ML.rings(40, p.seed), T = ML.rings(100, p.seed + 50), X = D.X.map(r=> mlRingFeat(r, p.feat)), H = ML.logisticGD(X, D.y, X[0].map(()=> 0), 0, .5, 2000), fin = H[H.length - 1], steps = [];
    const predict = m => r=> ML.sigmoid(ML.dot(m.w, mlRingFeat(r, p.feat)) + m.b) >= .5 ? 1 : 0;
    const tacc = ML.accuracy(T.y, T.X.map(predict(fin)));
    steps.push({note:'80 points: one class in a small ring, the other in a wide ring around it. The model is logistic regression, which can only draw a <b>straight</b> boundary through the features it is given.', why:'Many real patterns are not straight: "too hot or too cold", "too far from normal".', view:{D, feat:p.feat}});
    if(p.feat==='r') steps.push({note:'Add one new column: <b>x² + y²</b>, the squared distance from the centre. Laid out on that one number, the two rings already sit apart.', why:'This is feature engineering: using what you know about the problem to compute a more useful input.', view:{D, feat:p.feat, strip:true}, calc:D.X.slice(0, 3).map(r=> `(${r[0]}, ${r[1]}) → ${mlNum(r[0]*r[0] + r[1]*r[1], 2)}`)});
    [0, 20, 2000].forEach(i=>{ const h = H[i]; steps.push({note: i===0 ? 'Train it: every weight starts at 0, so the model says 50% everywhere.' : i===2000 ? (p.feat==='xy' ? `After 2,000 steps the best straight line gets only <b>${mlPctS(h.acc, 0)}</b> right. No straight line can split a ring from its middle.` : `After 2,000 steps it gets <b>${mlPctS(h.acc, 0)}</b> right. A straight cut on x² + y² is a <b>circle</b> back on the map.`) : `Step ${i}: log loss ${mlNum(h.loss, 3)}, accuracy ${mlPctS(h.acc, 0)}.`,
      why: i===2000 && p.feat==='r' ? 'The model is still "linear", but linear in the new column. Choosing columns well often matters more than choosing a fancier model.' : '',
      view:{D, feat:p.feat, h, strip:p.feat==='r'}, calc:[`score = ${h.w.map((w, j)=> `${mlNum(w, 3)}×${['x', 'y', '(x²+y²)'][j]}`).join(' + ')} ${h.b < 0 ? '−' : '+'} ${mlNum(Math.abs(h.b), 3)}`], metrics:[['Step', i], ['Log loss', mlNum(h.loss, 3)], ['Accuracy', mlPctS(h.acc, 0), i===2000 ? (h.acc > .9 ? 'ok' : 'bad') : '']]}); });
    steps.push({note:`On 200 new points from the same rings it scores <b>${mlPctS(tacc, 0)}</b>.`, view:{D, feat:p.feat, h:fin, strip:p.feat==='r', T}, metrics:[['Accuracy on new points', mlPctS(tacc, 0), tacc > .9 ? 'ok' : 'bad']],
      deep:'Other everyday feature engineering: one-hot columns for categories (colour = red becomes is_red = 1), day of week from a date, price per m² from price and area, the log of a skewed amount. Neural networks learn many such features on their own, which is a big part of why they work.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:440, H:420, x:[-3.6, 3.6], y:[-3.6, 3.6], clip:true});
    let g = (v.h ? mlRegion(P, (x, y)=> ({p:ML.sigmoid(ML.dot(v.h.w, mlRingFeat([x, y], v.feat)) + v.h.b)}), 32) : '') + P.axes({nx:6, ny:6, xl:'x', yl:'y'});
    if(v.T) v.T.X.forEach((r, i)=> g += P.dot('t' + i, r[0], r[1], 'ml-pt t ' + ML_CL[v.T.y[i]], 3));
    v.D.X.forEach((r, i)=> g += P.dot('p' + i, r[0], r[1], 'ml-pt ' + ML_CL[v.D.y[i]], 5));
    const map = P.svg(g, 'The two rings and the model\'s answer at every spot') + mlLegend([['a', 'inner ring'], ['b', 'outer ring']]);
    if(!v.strip) return mlStage([[map, 1]]);
    const R = mlPlot({W:300, H:420, x:[-.5, 1.5], y:[0, 11], pad:[18, 12, 34, 40]});
    let s = R.axes({nx:1, ny:5, nox:true, yl:'x² + y²'});
    v.D.X.forEach((r, i)=> s += R.dot('s' + i, v.D.y[i]*.8 + .1 + ((i*37) % 10)/40, Math.min(10.8, r[0]*r[0] + r[1]*r[1]), 'ml-pt ' + ML_CL[v.D.y[i]], 4.5));
    if(v.h && Math.abs(v.h.w[2]) > 1e-9){ /* where the score is 0 at x = y = 0, read along the new column */ const c = -v.h.b/v.h.w[2]; if(c > 0 && c < 11) s += R.line('cut', -.5, c, 1.5, c, 'ml-mark b'); }
    return mlStage([[map, 1.4], [R.svg(s, 'Each point by its distance from the centre'), 1]]);
  },
};

/* ---------- 12. Train and test: never mark your own homework ---------- */
ML_SIMS['train-test-split'] = {
  title:'Hold some data back', engine:'train',
  controls:[
    {k:'model', type:'seg', label:'Model', opts:[['1', 'Straight line'], ['3', 'Gentle curve (degree 3)'], ['9', 'Wiggly curve (degree 9)']], def:9},
    {k:'test', type:'range', label:'Share kept for testing', min:.1, max:.5, step:.1, def:.3, fmt:v=> Math.round(v*100) + '%'},
    {k:'seed', type:'range', label:'Shuffle (seed)', min:1, max:8, def:1},
  ],
  run(p){ p = Object.assign({}, p, {model:+p.model});
    const D = mlWave(30, 3, .3), S = ML.split(30, p.test, p.seed), tr = {xs:S.train.map(i=> D.xs[i]), ys:S.train.map(i=> D.ys[i])}, te = {xs:S.test.map(i=> D.xs[i]), ys:S.test.map(i=> D.ys[i])};
    const m = ML.polyFit(tr.xs, tr.ys, p.model), eTr = mlPolyMse(m, tr), eTe = mlPolyMse(m, te), steps = [];
    const name = p.model===1 ? 'a straight line' : `a degree-${p.model} curve`;
    steps.push({note:'30 measurements. We want a model that predicts well on measurements we have <b>not</b> taken yet. How can we check that today?', view:{D, S, stage:0}});
    steps.push({note:`Shuffle, then set aside ${S.test.length} of them (${Math.round(p.test*100)}%) as the <b>test set</b>. The model never sees these during training.`, why:'A shuffle stops the test set being, say, only the newest or the biggest examples.', view:{D, S, stage:1}, calc:[`training: ${S.train.length} points`, `test: ${S.test.length} points (numbers ${S.test.map(i=> i + 1).join(', ')})`], metrics:[['Training', S.train.length], ['Test', S.test.length]]});
    steps.push({note:`Fit ${name} to the ${S.train.length} training points only. Its error on them is <b>${mlNum(eTr, 3)}</b>.`, why:'This number is flattering: the model was tuned to exactly these points.', view:{D, S, stage:2, m}, calc:[`training MSE = ${mlNum(eTr, 4)}`], metrics:[['Training error', mlNum(eTr, 3)]]});
    steps.push({note:`Now score it on the test points it never saw: <b>${mlNum(eTe, 3)}</b>. ${eTe > 2*eTr ? `That is ${mlNum(eTe/eTr, 1)} times worse. The training score was hiding the truth.` : 'Close to the training error: this model generalises well.'}`,
      why:'The test error is your best estimate of how the model will do on tomorrow\'s data.', view:{D, S, stage:3, m}, calc:[`test MSE = ${mlNum(eTe, 4)}`], metrics:[['Training error', mlNum(eTr, 3)], ['Test error', mlNum(eTe, 3), eTe > 2*eTr ? 'bad' : 'ok']],
      deep:'Rules that keep the test honest: split before looking at the data closely; never tune settings on the test set (use a third "validation" set or cross-validation, in the Evaluation track); for time series, test on the future, not a random shuffle.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:620, H:400, x:[-1.1, 1.1], y:[-2, 2], clip:true}), te = new Set(v.S.test);
    let g = P.axes({nx:4, ny:4, xl:'x', yl:'y'});
    if(v.m) g += mlPolyPath(P, v.m, 'cv');
    v.D.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.D.ys[i], 'ml-pt' + (v.stage >= 1 ? (te.has(i) ? ' b' + (v.stage===2 ? ' dim' : '') : ' a') : ''), 6));
    return mlStage([[P.svg(g, 'Training and test points with the fitted model') + (v.stage >= 1 ? mlLegend([['a', 'training'], ['b', 'test']]) : ''), 1]]);
  },
};

/* ---------- 13. Underfitting and overfitting: too simple, just right, memorised ---------- */
ML_SIMS['overfitting'] = {
  title:'Too simple, just right, too wiggly', engine:'train',
  controls:[
    {k:'deg', type:'range', label:'Model complexity (curve degree)', min:0, max:9, step:1, def:3},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:2},
  ],
  run(p){
    const D = mlWave(12, p.seed), T = mlWave(60, p.seed + 40), fits = Array.from({length:10}, (_, d)=> ML.polyFit(D.xs, D.ys, d)), steps = [];
    const tr = fits.map(m=> mlPolyMse(m, D)), te = fits.map(m=> mlPolyMse(m, T)), best = te.indexOf(Math.min(...te)), d = p.deg;
    const kind = d <= 1 ? 'under' : te[d] > 2*te[best] ? 'over' : 'ok';
    steps.push({note:'12 training points from a wavy pattern plus noise. The model is a curve whose <b>degree</b> sets how much it can bend.', view:{D, deg:null}});
    steps.push({note:`Degree ${d}: ${d===0 ? 'a flat line' : d===1 ? 'a straight line' : `a curve with up to ${d - 1} bends`}. Training error: <b>${mlNum(tr[d], 3)}</b>.`,
      why: kind==='under' ? 'Too simple to follow the wave: it misses the pattern itself. That is underfitting.' : d >= 9 ? 'It threads almost every training point, noise included.' : 'It follows the broad wave without chasing every point.', view:{D, deg:d, m:fits[d]}, calc:[`training MSE = ${mlNum(tr[d], 4)}`]});
    steps.push({note:`60 new points from the same pattern (hollow). Test error: <b>${mlNum(te[d], 3)}</b>.`,
      why: kind==='over' ? 'Between the training points the curve swings wildly, so new points land far from it. That is overfitting: it memorised the noise.' : kind==='under' ? 'Bad on old and new points alike: a sign of underfitting.' : 'Nearly as good on new points as on the training points: it learned the pattern, not the noise.',
      view:{D, T, deg:d, m:fits[d]}, calc:[`test MSE = ${mlNum(te[d], 4)}`], metrics:[['Training error', mlNum(tr[d], 3)], ['Test error', mlNum(te[d], 3), kind==='ok' ? 'ok' : 'bad']]});
    steps.push({note:`Fit every degree from 0 to 9. Training error only ever falls; test error falls, then rises. The best degree on the test points is <b>${best}</b>.`,
      why:'The bottom of the test curve is the sweet spot between underfitting (left) and overfitting (right).', view:{D, T, deg:d, m:fits[d], chart:{tr, te, best}},
      calc:tr.map((e, k)=> `degree ${k}: train ${mlNum(e, 3)}, test ${mlNum(te[k], 3)}`), metrics:[['Your degree', d], ['Best degree', best, 'ok']]});
    steps.push({note:'The true pattern (dashed green) was y = sin(3x). A good model finds it; an overfitted one adds a story about the noise.', view:{D, T, deg:d, m:fits[d], chart:{tr, te, best}, truth:true},
      deep:'With 12 points, degree 9 has 10 numbers to set: enough to pass almost exactly through every point. Degree 11 would hit all 12 exactly (training error 0). More data, a simpler model, or regularisation (two lessons on) all fight overfitting.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:520, H:400, x:[-1.1, 1.1], y:[-2, 2], clip:true});
    let g = P.axes({nx:4, ny:4, xl:'x', yl:'y'});
    if(v.truth) g += P.curve(mlTruth, 'tr', 'ml-true', 80, -1.05, 1.05);
    if(v.m) g += mlPolyPath(P, v.m, 'cv');
    if(v.T) v.T.xs.forEach((x, i)=> g += P.dot('t' + i, x, v.T.ys[i], 'ml-pt t', 3.5));
    v.D.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.D.ys[i], 'ml-pt', 6));
    const main = P.svg(g, 'Training points and the fitted curve');
    if(!v.chart) return mlStage([[main, 1]]);
    const c = v.chart, top = Math.min(1.2, Math.max(...c.te.slice(0, 8))*1.1), R = mlPlot({W:340, H:300, x:[-.5, 9.5], y:[0, top], pad:[16, 12, 30, 40], clip:true});
    let r = R.axes({nx:9, ny:3, xl:'degree', yl:'error'});
    r += `<path class="ml-curve" d="M${c.tr.map((e, k)=> R.X(k).toFixed(1) + ' ' + R.clampY(R.Y(e)).toFixed(1)).join('L')}"/><path class="ml-curve b" d="M${c.te.map((e, k)=> R.X(k).toFixed(1) + ' ' + R.clampY(R.Y(Math.min(e, top*1.5))).toFixed(1)).join('L')}"/>`;
    r += R.line('yd', v.deg, 0, v.deg, top, 'ml-mark a') + R.dot('bd', c.best, c.te[c.best], 'ml-star', 6);
    return mlStage([[main, 1.4], [R.svg(r, 'Training and test error for every degree') + mlLegend([['line', 'training'], ['b line', 'test'], ['a line', 'your degree']]), 1]]);
  },
};

/* ---------- 14. Bias and variance: wrong on average, or different every time ---------- */
ML_SIMS['bias-variance'] = {
  title:'Wrong on average, or different every time', engine:'train',
  controls:[{k:'deg', type:'seg', label:'Model', opts:[['1', 'Straight line'], ['3', 'Degree 3'], ['9', 'Degree 9']], def:3}],
  run(p){ p = Object.assign({}, p, {deg:+p.deg});
    const K = 8, sets = Array.from({length:K}, (_, s)=> mlWave(12, 100 + s)), fits = sets.map(S=> ML.polyFit(S.xs, S.ys, p.deg)), grid = Array.from({length:41}, (_, i)=> -.95 + 1.9*i/40), steps = [];
    const P = fits.map(m=> grid.map(x=> ML.polyAt(m, x))), avg = grid.map((_, j)=> ML.mean(P.map(r=> r[j])));
    const bias2 = ML.mean(grid.map((x, j)=> (avg[j] - mlTruth(x))**2)), vari = ML.mean(grid.map((_, j)=> ML.mean(P.map(r=> (r[j] - avg[j])**2))));
    [1, 2, 4, 8].forEach(k=> steps.push({note: k===1 ? `Collect 12 points and fit a ${p.deg===1 ? 'straight line' : 'degree-' + p.deg + ' curve'}.` : `Collect a fresh set of 12 points from the same pattern and fit again. ${k} fits so far.`,
      why: k===1 ? 'Imagine you could repeat the whole data collection. Every time, the noise would come out differently.' : k===2 ? 'Same pattern, same model, different noise: the fitted curve changes.' : '',
      view:{sets, k, deg:p.deg}, metrics:[['Datasets', k]]}));
    steps.push({note:`The thick line is the <b>average</b> of the 8 fits; the green dashes are the truth. The gap between them is the <b>bias</b>: ${mlNum(bias2, 4)}.`,
      why: p.deg===1 ? 'A straight line cannot bend with the wave, so even on average it is wrong. High bias.' : 'On average the curve lands close to the truth: low bias.', view:{sets, k:K, deg:p.deg, avg:true}, calc:[`bias² = average over x of (mean fit − truth)² = ${mlNum(bias2, 5)}`]});
    steps.push({note:`How far the 8 fits scatter around their average is the <b>variance</b>: ${mlNum(vari, 4)}.`,
      why: p.deg===9 ? 'Each fit chases its own noise, so they disagree wildly. High variance: the model depends too much on which data it happened to get.' : p.deg===1 ? 'The lines barely differ: low variance, but they are all wrong in the same way.' : 'The fits stay close to each other: modest variance.',
      view:{sets, k:K, deg:p.deg, avg:true}, calc:[`variance = average over x of the spread of the 8 fits = ${mlNum(vari, 5)}`],
      metrics:[['Bias²', mlNum(bias2, 4), bias2 > .05 ? 'bad' : 'ok'], ['Variance', mlNum(vari, 4), vari > .05 ? 'bad' : 'ok'], ['Bias² + variance', mlNum(bias2 + vari, 4)]],
      deep:'Expected test error = bias² + variance + the noise nobody can remove (here 0.25² = 0.0625). Simple models: high bias, low variance. Flexible models: low bias, high variance. More data lowers variance; regularisation trades a little bias for a lot less variance.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:620, H:420, x:[-1.05, 1.05], y:[-2, 2], clip:true});
    let g = P.axes({nx:4, ny:4, xl:'x', yl:'y'});
    const fits = v.sets.map(S=> ML.polyFit(S.xs, S.ys, v.deg));
    if(v.avg) g += P.curve(mlTruth, 'tr', 'ml-true', 80, -.95, .95);
    fits.slice(0, v.k).forEach((m, s)=> g += P.curve(x=> ML.polyAt(m, x), 'f' + s, 'ml-curve thin' + (s===v.k - 1 && !v.avg ? ' a' : ''), 80, -.95, .95));
    if(v.avg) g += P.curve(x=> ML.mean(fits.map(m=> ML.polyAt(m, x))), 'avg', 'ml-curve a thick', 80, -.95, .95);
    const S = v.sets[v.k - 1]; if(!v.avg) S.xs.forEach((x, i)=> g += P.dot('p' + i, x, S.ys[i], 'ml-pt', 5.5));
    return mlStage([[P.svg(g, 'Fits from different datasets') + (v.avg ? mlLegend([['line', 'one fit each'], ['a line', 'average fit'], ['true', 'truth']]) : ''), 1]]);
  },
};

/* ---------- 15. Regularisation: a fine on big weights ---------- */
export const ML_LAMS = ['0', '0.00001', '0.0001', '0.001', '0.01', '0.1', '1'];
ML_SIMS['regularization'] = {
  title:'Calm a wiggly model down', engine:'train',
  controls:[
    {k:'lam', type:'seg', label:'Penalty strength λ', opts:ML_LAMS.map(l=> [l, l]), def:'0.001'},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:2},
  ],
  run(p){
    const D = mlWave(12, p.seed), T = mlWave(60, p.seed + 40), deg = 9, lam = +p.lam, steps = [];
    const all = ML_LAMS.map(l=> ML.polyFit(D.xs, D.ys, deg, +l)), m0 = all[0], m = all[ML_LAMS.indexOf(p.lam)];
    const te = all.map(f=> mlPolyMse(f, T)), tr = all.map(f=> mlPolyMse(f, D)), big = f=> Math.max(...f.w.map(Math.abs)), best = te.indexOf(Math.min(...te));
    steps.push({note:'A degree-9 curve on 12 points, fitted with no penalty: it overfits, swinging hard between points.', view:{D, m:m0, m0}, calc:[`biggest weight = ${mlNum(big(m0), 1)}`], metrics:[['Training error', mlNum(tr[0], 3)], ['Test error', mlNum(te[0], 3), 'bad']]});
    steps.push({note:'Look at its weights: some are huge, pushing and pulling against each other to hit every point.', why:'Wild wiggles need big weights. Small weights can only make gentle curves.', view:{D, m:m0, m0, bars:true}, calc:m0.w.map((w, j)=> `x^${j + 1}: ${mlNum(w, 2)}`)});
    steps.push({note:`Add a <b>penalty</b> to the loss: λ × (sum of squared weights), with λ = ${p.lam}. Training now balances fitting the points against keeping weights small.`, why:'This is ridge (L2) regularisation. The intercept is not penalised.',
      view:{D, m, m0, bars:true}, calc:[`loss = mean squared error + ${p.lam} × Σ w²`, `biggest weight: ${mlNum(big(m0), 1)} → ${mlNum(big(m), 2)}`], metrics:[['λ', p.lam], ['Biggest weight', mlNum(big(m), 2)]]});
    steps.push({note:`${lam===0 ? 'With no penalty nothing changes.' : 'The curve calms down.'} Training error ${mlNum(tr[0], 3)} → ${mlNum(tr[ML_LAMS.indexOf(p.lam)], 3)}; test error ${mlNum(te[0], 3)} → <b>${mlNum(te[ML_LAMS.indexOf(p.lam)], 3)}</b>.`,
      why: lam===0 ? 'λ = 0 is no penalty at all: still overfitting.' : lam >= .1 ? 'So strong that the curve is flattened too far: now it underfits.' : 'The training error rose a little, the test error fell a lot: a good trade.',
      view:{D, T, m, m0, bars:true}, metrics:[['Training error', mlNum(tr[ML_LAMS.indexOf(p.lam)], 3)], ['Test error', mlNum(te[ML_LAMS.indexOf(p.lam)], 3), te[ML_LAMS.indexOf(p.lam)] < te[0]/2 ? 'ok' : 'bad']]});
    steps.push({note:`Across every λ, the best test error here is at λ = <b>${ML_LAMS[best]}</b>.`, why:'λ is a setting you choose, not a weight the model learns. Choose it on validation data, never on the test set.', view:{D, T, m, m0, bars:true}, calc:ML_LAMS.map((l, k)=> `λ = ${l}: train ${mlNum(tr[k], 3)}, test ${mlNum(te[k], 3)}`), metrics:[['Best λ', ML_LAMS[best], 'ok']],
      deep:'Lasso (L1) fines the absolute size of weights instead, and drives some of them to exactly zero, which also picks features. Neural networks use the same idea as "weight decay", plus dropout and early stopping.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:500, H:400, x:[-1.1, 1.1], y:[-2, 2], clip:true});
    let g = P.axes({nx:4, ny:4, xl:'x', yl:'y'}) + mlPolyPath(P, v.m, 'cv');
    if(v.T) v.T.xs.forEach((x, i)=> g += P.dot('t' + i, x, v.T.ys[i], 'ml-pt t', 3.5));
    v.D.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.D.ys[i], 'ml-pt', 6));
    const main = P.svg(g, 'Training points and the fitted curve');
    if(!v.bars) return mlStage([[main, 1]]);
    /* weights on a signed square-root scale, so 0.5 and 5,000 can share one chart */
    /* one scale for every step: set by the unpenalised fit, so shrinking is visible */
    const sq = w => Math.sign(w)*Math.sqrt(Math.abs(w)), top = Math.max(1, ...v.m0.w.map(w=> Math.sqrt(Math.abs(w))))*1.08, R = mlPlot({W:340, H:400, x:[-.5, 8.5], y:[-top, top], pad:[18, 10, 30, 44]});
    let r = R.axes({nx:1, ny:2, nox:true, noy:true}) + R.line('z', -.5, 0, 8.5, 0, 'ml-grid zero');
    v.m.w.forEach((w, j)=>{ const t = R.Y(Math.max(0, sq(w))), b = R.Y(Math.min(0, sq(w))); r += `<rect data-k="w${j}" class="ml-bar on" x="${(R.X(j) - 12).toFixed(1)}" y="${t.toFixed(1)}" width="24" height="${Math.max(1, b - t).toFixed(1)}"/><text class="ml-tick" x="${R.X(j).toFixed(1)}" y="${R.b + 18}" text-anchor="middle">x${'¹²³⁴⁵⁶⁷⁸⁹'[j]}</text>`; });
    return mlStage([[main, 1.3], [`<div class="ml-stack"><p class="ml-cap">Weights (square-root scale)</p>${R.svg(r, 'The curve\'s weights')}</div>`, 1]]);
  },
};

/* ---------- 16. Logistic regression: a probability from a straight line ---------- */
ML_SIMS['logistic-regression'] = {
  title:'A straight line that gives chances', engine:'train',
  controls:[
    {k:'rate', type:'seg', label:'Learning rate', opts:[['0.05', '0.05'], ['0.5', '0.5'], ['2', '2']], def:'0.5'},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:3},
  ],
  run(p){
    const D = ML.blobs([[2, 2], [4.5, 4]], 20, 1, p.seed), H = ML.logisticGD(D.X, D.y, [0, 0], 0, +p.rate, 1000), steps = [];
    steps.push({note:'40 emails described by two scores (links and shouting); 20 are spam (violet), 20 are not (orange). Can a model give each email a <b>chance</b> of being spam?', view:{D, h:null}});
    steps.push({note:'Logistic regression first adds up a weighted score, like linear regression: z = w₁x₁ + w₂x₂ + b. Then it squeezes z into 0 to 1 with the <b>sigmoid</b>: 1 ÷ (1 + e^−z).', why:'Big positive z gives nearly 1 (surely spam), big negative z nearly 0, and z = 0 exactly 50%.',
      view:{D, h:H[0]}, calc:['σ(−4) = 0.018, σ(0) = 0.5, σ(4) = 0.982'], metrics:[['Weights', '0, 0, 0'], ['Every chance', '50%']]});
    [1, 10, 100, 1000].forEach(i=>{ const h = H[i]; steps.push({note:`Step ${i}: log loss ${mlNum(h.loss, 3)}, ${mlPctS(h.acc, 0)} correct. The line where the chance is exactly 50% is the <b>decision boundary</b>.`,
      why: i===1 ? 'Each step nudges the weights against the gradient of the log loss, which is (chance − truth) × features, averaged.' : i===1000 ? 'Far from the boundary the colour is deep (confident); near it, pale (unsure).' : '',
      view:{D, h}, calc:[`z = ${mlNum(h.w[0], 3)}x₁ ${h.w[1] < 0 ? '−' : '+'} ${mlNum(Math.abs(h.w[1]), 3)}x₂ ${h.b < 0 ? '−' : '+'} ${mlNum(Math.abs(h.b), 3)}`, `∂loss/∂b = average(chance − truth) = ${mlNum(h.gb, 4)}`], metrics:[['Step', i], ['Log loss', mlNum(h.loss, 3)], ['Accuracy', mlPctS(h.acc, 0)]],
      deep: i===1000 ? 'Log loss punishes confident mistakes hardest: saying 1% for an email that is spam costs −ln(0.01) = 4.6, saying 40% costs only 0.92. Despite the name, logistic regression is a classifier.' : ''}); });
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:460, H:420, x:[-.5, 7], y:[-.5, 7], clip:true});
    let g = (v.h ? mlRegion(P, (x, y)=> ({p:ML.sigmoid(v.h.w[0]*x + v.h.w[1]*y + v.h.b)}), 30) : '') + P.axes({nx:7, ny:7, xl:'links', yl:'shouting'});
    if(v.h && Math.abs(v.h.w[1]) > 1e-9) g += P.line('bd', -.5, -(v.h.b + v.h.w[0]*-.5)/v.h.w[1], 7, -(v.h.b + v.h.w[0]*7)/v.h.w[1], 'ml-fit a');
    v.D.X.forEach((r, i)=> g += P.dot('p' + i, r[0], r[1], 'ml-pt ' + ML_CL[v.D.y[i]], 5.5));
    const map = P.svg(g, 'Emails and the chance of spam at every spot') + mlLegend([['a', 'not spam'], ['b', 'spam']]);
    if(!v.h) return mlStage([[map, 1]]);
    const S = mlPlot({W:320, H:420, x:[-8, 8], y:[-.1, 1.1], pad:[18, 12, 34, 40], clip:true});
    let s = S.axes({nx:4, ny:2, xl:'score z', yl:'chance of spam'}) + S.curve(ML.sigmoid, 'sg', 'ml-curve a');
    v.D.X.forEach((r, i)=>{ const z = Math.max(-7.8, Math.min(7.8, v.h.w[0]*r[0] + v.h.w[1]*r[1] + v.h.b)); s += S.dot('z' + i, z, ML.sigmoid(z), 'ml-pt ' + ML_CL[v.D.y[i]], 4.5); });
    return mlStage([[map, 1.4], [S.svg(s, 'Every email on the sigmoid'), 1]]);
  },
};

/* ---------- 17. Decision boundaries: where a model changes its mind ---------- */
export const ML_DB_DATA = {blobs:s=> ML.blobs([[-1, -.6], [1, .8]], s.n, .8, s.seed), moons:s=> ML.moons(s.n, .18, s.seed), rings:s=> ML.rings(s.n, s.seed)};
export const ML_DB_BOX = {blobs:[-3.5, 3.5, -3, 3.5], moons:[-1.6, 2.6, -1.2, 1.7], rings:[-3.6, 3.6, -3.6, 3.6]};
ML_SIMS['decision-boundary'] = {
  title:'Where a model changes its mind', engine:'train',
  controls:[
    {k:'data', type:'seg', label:'Data', opts:[['blobs', 'Two clouds'], ['moons', 'Two moons'], ['rings', 'Rings']], def:'moons'},
    {k:'model', type:'seg', label:'Model', opts:[['lin', 'Logistic regression'], ['k1', '1 nearest neighbour'], ['k15', '15 nearest neighbours']], def:'lin'},
  ],
  run(p){
    const D = ML_DB_DATA[p.data]({n:30, seed:6}), T = ML_DB_DATA[p.data]({n:100, seed:60}), steps = [];
    let predict, desc, how;
    if(p.model==='lin'){ const H = ML.logisticGD(D.X, D.y, [0, 0], 0, .5, 2000), h = H[H.length - 1]; predict = (x, y)=> +(ML.sigmoid(h.w[0]*x + h.w[1]*y + h.b) >= .5); desc = 'Logistic regression: one straight cut.';
      how = [`trained: z = ${mlNum(h.w[0], 3)}x₁ ${h.w[1] < 0 ? '−' : '+'} ${mlNum(Math.abs(h.w[1]), 3)}x₂ ${h.b < 0 ? '−' : '+'} ${mlNum(Math.abs(h.b), 3)}`, 'class B wherever z ≥ 0 (a chance of 50% or more)']; }
    else { const k = p.model==='k1' ? 1 : 15; predict = (x, y)=> ML.knn(D.X, D.y, [x, y], k).label; desc = k===1 ? 'One nearest neighbour: copy the label of the closest training point.' : '15 nearest neighbours: a vote among the 15 closest.';
      const q = [(ML_DB_BOX[p.data][0] + ML_DB_BOX[p.data][1])/2, (ML_DB_BOX[p.data][2] + ML_DB_BOX[p.data][3])/2], R = ML.knn(D.X, D.y, q, k);
      how = [`at the centre (${mlNum(q[0], 2)}, ${mlNum(q[1], 2)}): ${R.votes[0] || 0} vote A, ${R.votes[1] || 0} vote B → ${'AB'[R.label]}`, 'the same vote at every spot of the map']; }
    const tr = ML.accuracy(D.y, D.X.map(r=> predict(r[0], r[1]))), te = ML.accuracy(T.y, T.X.map(r=> predict(r[0], r[1])));
    steps.push({note:`60 training points, two classes. ${desc}`, view:{D, map:0}});
    steps.push({note:'Ask the trained model about every spot on the map and colour it by the answer. The edge between the colours is the <b>decision boundary</b>.', why:'Every classifier carves the space of inputs into regions. Its boundary shows what it has really learned.', view:{D, map:1, predict}, calc:how});
    steps.push({note:`On its own training points it is right <b>${mlPctS(tr, 0)}</b> of the time.${tr===1 && p.model==='k1' ? ' Of course: each point is its own nearest neighbour.' : ''}`, view:{D, map:1, predict, miss:true}, calc:[`right on ${Math.round(tr*60)} of 60 training points`], metrics:[['Training accuracy', mlPctS(tr, 0)]]});
    steps.push({note:`On 200 new points from the same shapes: <b>${mlPctS(te, 0)}</b>.`,
      why: p.model==='lin' ? (p.data!=='blobs' ? 'A straight boundary cannot follow curved classes: underfitting.' : 'Two clouds really are split by a straight line, so the simplest model is enough.')
        : p.model==='k1' ? (te >= .97 ? 'The classes here sit far apart, so copying the nearest point works. On noisier data its little islands around single points cost accuracy.' : 'The boundary bends round single noisy points, little islands that new points fall into: overfitting.')
        : te < .85 ? 'A vote of 15 blurs small shapes away: the inner ring is too small for it, so it is now too smooth.' : 'Smoother than one neighbour, yet still free to bend with the data.',
      view:{D, T, map:1, predict}, calc:[`right on ${Math.round(te*200)} of 200 new points`], metrics:[['Training accuracy', mlPctS(tr, 0)], ['Accuracy on new points', mlPctS(te, 0), te >= .9 ? 'ok' : 'bad']],
      deep:'Trees cut the map into rectangles, neural networks into smooth curved shapes, SVMs with kernels into curves with the widest margin. The Algorithms track draws each of them on these same datasets.'});
    return {steps};
  },
  draw(v, p){
    const [a, b, c, d] = ML_DB_BOX[p.data], P = mlPlot({W:560, H:440, x:[a, b], y:[c, d], clip:true});
    let g = (v.map ? mlRegion(P, v.predict, 34) : '') + P.axes({nx:6, ny:6, xl:'x₁', yl:'x₂'});
    if(v.T) v.T.X.forEach((r, i)=> g += P.dot('t' + i, r[0], r[1], 'ml-pt t ' + ML_CL[v.T.y[i]], 3));
    v.D.X.forEach((r, i)=>{ const wrong = v.miss && v.predict(r[0], r[1])!==v.D.y[i]; g += P.dot('p' + i, r[0], r[1], 'ml-pt ' + ML_CL[v.D.y[i]] + (wrong ? ' miss' : ''), wrong ? 7.5 : 5.5); });
    return mlStage([[P.svg(g, 'Training points and the model\'s regions') + mlLegend([['a', 'class A'], ['b', 'class B']].concat(v.miss ? [['miss', 'wrong']] : [])), 1]]);
  },
};
