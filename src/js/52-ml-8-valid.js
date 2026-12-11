/* 52-ml-8-valid.js: simulations for the "Is the model any good?" track, part 2 (regression errors and honest
   validation). Fits use ML.polyFit and ML.centroidFit; folds, errors and feature ranking come from 52-ml-0c-eval.js,
   which tests/ml/check_ml.py compares with scikit-learn. */

/* ---------- 7. Regression metrics: MAE, RMSE and R² ---------- */
import { ML } from './52-ml-0-engine.js';
import { ML_SIMS, mlNum, mlPctS, mlPlot, mlStage } from './52-ml-1-kit.js';
import { mlLegend } from './52-ml-3-how.js';
import { mlPolyMse, mlPolyPath, mlWave } from './52-ml-4-fit.js';
export const ML_FLATS = (()=>{ const r = ML.rng(21), xs = [], ys = []; for(let i = 0; i < 16; i++){ const a = +(30 + 90*(i + r())/16).toFixed(0); xs.push(a); ys.push(+(40 + 2.1*a + 18*ML.gauss(r)).toFixed(0)); } return {xs, ys}; })();
ML_SIMS['regression-metrics'] = {
  title:'How far off, on average?', engine:'train',
  controls:[{k:'model', type:'seg', label:'Prediction', opts:[['mean', 'Always the average'], ['line', 'Fitted line']], def:'line'}, {k:'odd', type:'seg', label:'One flat priced far off', opts:[['0', 'No'], ['1', 'Yes']], def:'0'}],
  run(p){
    const xs = ML_FLATS.xs, ys = ML_FLATS.ys.map((v, i)=> i===11 && p.odd==='1' ? v + 150 : v);
    const m = p.model==='mean' ? {b:ML.mean(ys), w:[0]} : ML.polyFit(xs, ys, 1), pr = xs.map(x=> m.b + m.w[0]*x), e = ys.map((v, i)=> v - pr[i]);
    const mae = ML.mae(ys, pr), rmse = ML.rmse(ys, pr), r2 = ML.r2(ys, pr), steps = [];
    steps.push({note:`16 flats: size (m²) and price (thousands). The prediction is ${p.model==='mean' ? 'the average price for every flat' : 'a fitted straight line'}${p.odd==='1' ? '; one flat sold for 150 more than its neighbours' : ''}.`, view:{xs, ys, pr, show:0}});
    steps.push({note:'Each vertical bar is one error: the real price minus the prediction.', view:{xs, ys, pr, show:1}, calc:e.slice(0, 4).map((v, i)=> `flat ${i + 1}: ${ys[i]} − ${mlNum(pr[i], 1)} = ${mlNum(v, 1)}`).concat(['…'])});
    steps.push({note:`<b>MAE</b>, the mean absolute error: the average size of the bars, <b>${mlNum(mae, 1)}</b>. "Typically about ${mlNum(mae, 0)} thousand off."`,
      why:'Easy to explain and in the same units as the price. Every error counts in proportion to its size.', view:{xs, ys, pr, show:2}, calc:[`MAE = (|e₁| + … + |e₁₆|) ÷ 16 = ${mlNum(mae, 2)}`], metrics:[['MAE', mlNum(mae, 1)]]});
    steps.push({note:`<b>RMSE</b> squares the errors, averages, then takes the root: <b>${mlNum(rmse, 1)}</b>. It is always at least the MAE${rmse > 1.3*mae ? '; here much bigger, because one error is huge' : ''}.`,
      why:'Squaring makes big errors count far more. Use RMSE when a few large misses are worse than many small ones.', view:{xs, ys, pr, show:3}, calc:[`RMSE = √((e₁² + … + e₁₆²) ÷ 16) = ${mlNum(rmse, 2)}`], metrics:[['MAE', mlNum(mae, 1)], ['RMSE', mlNum(rmse, 1)]]});
    steps.push({note:`<b>R²</b> compares the squared errors with those of always guessing the average: <b>${mlNum(r2, 3)}</b>.`,
      why: p.model==='mean' ? 'Always guessing the average scores exactly 0: R² measures how much better than that a model does.' : r2 > .8 ? 'Close to 1: the line explains most of how prices vary.' : 'The odd flat adds variation no line can explain, so R² falls.',
      view:{xs, ys, pr, show:4}, calc:[`R² = 1 − Σe² ÷ Σ(y − ȳ)² = ${mlNum(r2, 4)}`], metrics:[['MAE', mlNum(mae, 1)], ['RMSE', mlNum(rmse, 1)], ['R²', mlNum(r2, 3), r2 > .7 ? 'ok' : '']],
      deep:'scikit-learn: mean_absolute_error, mean_squared_error (take the root for RMSE) and r2_score; Learners Room tests that the numbers match. R² can be negative on new data: a model worse than the average. MAPE (percentage error) is popular in forecasting but breaks near zero.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:600, H:400, x:[20, 130], y:[0, 480], clip:true});
    let g = P.axes({nx:6, ny:6, xl:'size (m²)', yl:'price (thousands)'});
    if(v.show >= 1) v.xs.forEach((x, i)=> g += P.line('e' + i, x, v.ys[i], x, v.pr[i], v.show===3 ? 'ml-res big' : 'ml-res'));
    g += `<path data-k="fit" class="ml-fit a" d="M${v.xs.map((x, i)=> P.X(x).toFixed(1) + ' ' + P.Y(v.pr[i]).toFixed(1)).join('L')}"/>`;
    v.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.ys[i], 'ml-pt k', 5));
    if(v.show===4){ const m = ML.mean(v.ys); g += P.line('avg', 20, m, 130, m, 'ml-mark k'); }
    return mlStage([[P.svg(g, 'Flats, the prediction and each error') + mlLegend([['k', 'flat'], ['line a', 'prediction']].concat(v.show===4 ? [['line', 'the average price']] : [])), 1]]);
  },
};

/* ---------- 8. Cross-validation ---------- */
export const ML_CVDATA = mlWave(30, 9, .3);
export const mlCvScore = (S, deg, lam=0)=> (tr, te)=>{ const m = ML.polyFit(tr.map(i=> S.xs[i]), tr.map(i=> S.ys[i]), deg, lam); return ML.mse(te.map(i=> S.ys[i]), te.map(i=> ML.polyAt(m, S.xs[i]))); };
ML_SIMS['cross-validation'] = {
  title:'Every point gets a turn as the test', engine:'train',
  controls:[{k:'k', type:'seg', label:'Folds', opts:[['3', '3'], ['5', '5'], ['10', '10']], def:'5'}, {k:'deg', type:'seg', label:'Polynomial degree', opts:[['1', '1'], ['3', '3'], ['9', '9']], def:'3'}],
  run(p){
    const k = +p.k, deg = +p.deg, S = ML_CVDATA, CV = ML.crossVal(30, k, 3, mlCvScore(S, deg)), steps = [];
    const single = [1, 2, 3, 4, 5].map(seed=>{ const f = ML.split(30, .2, seed); return mlCvScore(S, deg)(f.train, f.test); });
    steps.push({note:`30 points. One train/test split gives one score, and a different split can give a very different one: across 5 random 80/20 splits the test error ranged from ${mlNum(Math.min(...single), 3)} to ${mlNum(Math.max(...single), 3)}.`,
      why:'With little data, a single test set is a small, lucky or unlucky sample.', view:{S, folds:CV.folds, f:-1, deg}, calc:single.map((e, i)=> `split ${i + 1}: test error ${mlNum(e, 3)}`)});
    steps.push({note:`<b>${k}-fold cross-validation</b>: shuffle once and cut the data into ${k} folds (colours).`, view:{S, folds:CV.folds, f:-1, deg, col:true}});
    const show = k===10 ? [0, 1, 9] : CV.folds.map((_, i)=> i);
    show.forEach(f=> steps.push({note:`Round ${f + 1}: train on the other ${k - 1} folds, test on fold ${f + 1} (ringed). Test error ${mlNum(CV.scores[f], 3)}.`,
      view:{S, folds:CV.folds, f, deg, col:true}, metrics:[['Round', `${f + 1} of ${k}`], ['Fold error', mlNum(CV.scores[f], 3)]]}));
    steps.push({note:`Average over the ${k} rounds: <b>${mlNum(CV.mean, 3)}</b> (spread ± ${mlNum(CV.sd, 3)}). Every point was tested exactly once.`,
      why: deg===9 ? 'The wiggly degree-9 curve does badly on held-out folds: cross-validation exposes overfitting.' : deg===1 ? 'A straight line is too simple for this wave: every fold sees a large error.' : 'Degree 3 follows the wave without chasing noise, so its folds agree.',
      view:{S, folds:CV.folds, f:-1, deg, col:true, scores:CV.scores}, calc:CV.scores.map((s, i)=> `fold ${i + 1}: ${mlNum(s, 3)}`), metrics:[['Cross-validated error', mlNum(CV.mean, 3)], ['Spread', '± ' + mlNum(CV.sd, 3)]],
      deep:'scikit-learn: cross_val_score(model, X, y, cv=KFold(5, shuffle=True)). k = 5 or 10 is the usual choice; leave-one-out (k = n) is the extreme. For time series, folds must respect time order; for rare classes use stratified folds.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:620, H:330, x:[-1.1, 1.1], y:[-1.9, 1.9], clip:true});
    let g = P.axes({nx:4, ny:4, xl:'x', yl:'y'}), fold = Array(30).fill(0);
    v.folds.forEach((f, j)=> f.test.forEach(i=> fold[i] = j));
    if(v.f >= 0){ const tr = v.folds[v.f].train, m = ML.polyFit(tr.map(i=> v.S.xs[i]), tr.map(i=> v.S.ys[i]), v.deg); g += mlPolyPath(P, m, 'fit'); }
    v.S.xs.forEach((x, i)=>{ const out = v.f >= 0 && fold[i]===v.f; g += P.dot('p' + i, x, v.S.ys[i], 'ml-pt ' + (v.col ? 'f' + (fold[i] % 10) : 'k') + (v.f >= 0 && !out ? ' dim2' : ''), 5.5); if(out) g += P.dot('r' + i, x, v.S.ys[i], 'ml-ring k', 10); });
    let strip = '';
    if(v.col){ const W = 620, cw = (W - 40)/v.folds.length; strip = `<svg class="ml-svg" viewBox="0 0 ${W} 54" role="img" aria-label="The folds">` + v.folds.map((f, j)=> `<rect data-k="fs${j}" class="ml-fold f${j % 10}${j===v.f ? ' on' : ''}" x="${(20 + j*cw + 2).toFixed(1)}" y="8" width="${(cw - 4).toFixed(1)}" height="22" rx="5"/><text class="ml-tick" x="${(20 + j*cw + cw/2).toFixed(1)}" y="46" text-anchor="middle">${v.scores ? mlNum(v.scores[j], 2) : 'fold ' + (j + 1)}</text>`).join('') + '</svg>'; }
    return mlStage([[P.svg(g, 'The data, coloured by fold') + strip, 1]]);
  },
};

/* ---------- 9. Learning curves ---------- */
export const ML_LC = mlWave(160, 12, .3), ML_LC_VAL = mlWave(200, 13, .3), ML_LC_N = [10, 15, 20, 30, 45, 70, 100, 160];
ML_SIMS['learning-curves'] = {
  title:'Would more data help?', engine:'train',
  controls:[{k:'deg', type:'seg', label:'Polynomial degree', opts:[['1', '1 (too simple)'], ['4', '4'], ['9', '9 (very flexible)']], def:'4'}],
  run(p){
    const deg = +p.deg, order = ML.shuffle(160, 5), steps = [];
    const pts = ML_LC_N.map(n=>{ const I = order.slice(0, n), S = {xs:I.map(i=> ML_LC.xs[i]), ys:I.map(i=> ML_LC.ys[i])}, m = ML.polyFit(S.xs, S.ys, deg); return {n, m, tr:mlPolyMse(m, S), va:mlPolyMse(m, ML_LC_VAL), I}; });
    const last = pts[pts.length - 1], first = pts[0], gap = last.va - last.tr;
    steps.push({note:`Train a degree-${deg} curve on just ${first.n} points: training error ${mlNum(first.tr, 3)}, error on 200 fresh points ${mlNum(first.va, 3)}.`, view:{pts, j:0}, metrics:[['Training points', first.n], ['Training error', mlNum(first.tr, 3)], ['Fresh-data error', mlNum(first.va, 3)]]});
    [2, 4, 7].forEach(j=> steps.push({note:`${pts[j].n} points: training error ${mlNum(pts[j].tr, 3)}, fresh-data error ${mlNum(pts[j].va, 3)}.`, view:{pts, j}, metrics:[['Training points', pts[j].n], ['Training error', mlNum(pts[j].tr, 3)], ['Fresh-data error', mlNum(pts[j].va, 3)]]}));
    steps.push({note: deg===1 ? `Both errors settle high and close together (${mlNum(last.tr, 3)} and ${mlNum(last.va, 3)}). More data will not help: the model is too simple (high bias).`
        : deg===9 && first.va > 3*last.va ? `With few points the flexible curve overfits wildly; with ${last.n} the two errors are within ${mlNum(Math.abs(gap), 3)} of each other. Here more data is exactly what helps (high variance).`
        : `The two curves meet near the noise level (${mlNum(last.va, 3)}). This model is about right for the data.`,
      why:'The noise in this data is 0.3, so no model can get the error much below 0.09.', view:{pts, j:7, done:true},
      calc:pts.map(o=> `${o.n} points: train ${mlNum(o.tr, 3)}, fresh ${mlNum(o.va, 3)}`), metrics:[['Gap at 160 points', mlNum(Math.abs(gap), 3)], ['Fresh-data error', mlNum(last.va, 3)]],
      deep:'scikit-learn\'s learning_curve does this with cross-validation at each size. A big, closing gap says "collect more data"; two high, flat curves say "use a richer model or better features".'});
    return {steps};
  },
  draw(v){
    const o = v.pts[v.j], P = mlPlot({W:330, H:300, x:[-1.1, 1.1], y:[-1.9, 1.9], clip:true});
    let g = P.axes({nx:4, ny:4, xl:'x', yl:'y'}) + mlPolyPath(P, o.m, 'fit');
    ML_LC.xs.forEach((x, i)=>{ const on = o.I.includes(i); g += P.dot('p' + i, x, ML_LC.ys[i], on ? 'ml-pt k' : 'ml-pt ghost', on ? 4 : 2.5); });
    const C = mlPlot({W:360, H:300, x:[0, 170], y:[0, .5], pad:[18, 14, 40, 44], clip:true}); let c = C.axes({nx:4, ny:5, xl:'training points', yl:'error'});
    const shown = v.pts.slice(0, v.j + 1), path = k => 'M' + shown.map(q=> C.X(q.n).toFixed(1) + ' ' + C.Y(Math.min(q[k], .6)).toFixed(1)).join('L');
    c += C.line('noise', 0, .09, 170, .09, 'ml-mark k') + `<path class="ml-curve" d="${path('tr')}"/><path class="ml-curve b" d="${path('va')}"/>` + shown.map((q, i)=> C.dot('t' + i, q.n, Math.min(q.tr, .6), 'ml-pt k', 4) + C.dot('v' + i, q.n, Math.min(q.va, .6), 'ml-pt b', 4)).join('');
    return mlStage([[P.svg(g, 'The fit on the points used so far'), 1], [C.svg(c, 'Learning curves') + mlLegend([['line', 'training error'], ['b line', 'fresh-data error']]), 1.1]]);
  },
};

/* ---------- 10. Hyperparameter tuning: a grid of settings, judged by cross-validation ---------- */
export const ML_TUNE = mlWave(40, 17, .3), ML_TUNE_TEST = mlWave(200, 18, .3), ML_TDEGS = [1, 2, 3, 5, 7, 9], ML_TLAMS = [0, .001, .01, .1, 1];
ML_SIMS['hyperparameter-tuning'] = {
  title:'Search the settings, test once', engine:'train',
  controls:[{k:'k', type:'seg', label:'Folds', opts:[['3', '3'], ['5', '5']], def:'5'}],
  run(p){
    const k = +p.k, grid = ML_TDEGS.map(d=> ML_TLAMS.map(l=> ML.crossVal(40, k, 2, mlCvScore(ML_TUNE, d, l)).mean)), steps = [];
    let bi = 0, bj = 0; grid.forEach((row, i)=> row.forEach((v, j)=>{ if(v < grid[bi][bj]) { bi = i; bj = j; } }));
    const bm = ML.polyFit(ML_TUNE.xs, ML_TUNE.ys, ML_TDEGS[bi], ML_TLAMS[bj]), test = mlPolyMse(bm, ML_TUNE_TEST), worst = Math.max(...grid.flat());
    steps.push({note:`Two settings to choose before training: the polynomial degree and the ridge penalty λ. ${ML_TDEGS.length} × ${ML_TLAMS.length} = ${ML_TDEGS.length*ML_TLAMS.length} combinations.`,
      why:'Settings chosen before training are hyperparameters. The data cannot learn them directly; we have to try them.', view:{grid, upto:0}});
    [2, 4, 6].forEach(r=> steps.push({note:`Score each combination by ${k}-fold cross-validation on the 40 training points only (darker cell = lower error). ${r*ML_TLAMS.length} of ${ML_TDEGS.length*ML_TLAMS.length} done.`, view:{grid, upto:r*ML_TLAMS.length}}));
    steps.push({note:`Best: degree ${ML_TDEGS[bi]} with λ = ${ML_TLAMS[bj]}, cross-validated error <b>${mlNum(grid[bi][bj], 3)}</b> (the worst cell: ${mlNum(worst, 3)}).`,
      why:'High degrees overfit unless λ reins them in; a large λ flattens every model. The good cells sit in between.', view:{grid, upto:30, best:[bi, bj]},
      calc:grid.map((row, i)=> `degree ${ML_TDEGS[i]}: ` + row.map(v=> mlNum(v, 3)).join(' · ')), metrics:[['Best degree', ML_TDEGS[bi]], ['Best λ', ML_TLAMS[bj]], ['CV error', mlNum(grid[bi][bj], 3), 'ok']]});
    steps.push({note:`Refit that choice on all 40 points and only now open the test set (200 fresh points): error <b>${mlNum(test, 3)}</b>.`,
      why:'The test set was never used to choose anything, so this number is an honest estimate. Choosing by test score would make it optimistic.',
      view:{grid, upto:30, best:[bi, bj], fit:bm}, metrics:[['CV error', mlNum(grid[bi][bj], 3)], ['Test error', mlNum(test, 3), 'ok']],
      deep:'scikit-learn: GridSearchCV tries every cell; RandomizedSearchCV samples cells, which finds good settings faster when there are many hyperparameters. Bayesian optimisation picks the next cell to try from the scores so far.'});
    return {steps};
  },
  draw(v){
    const cw = 74, ch = 38, W = 90 + cw*ML_TLAMS.length + 10, H = 40 + ch*ML_TDEGS.length + 10, lo = Math.log(Math.min(...v.grid.flat())), hi = Math.log(Math.max(...v.grid.flat()));
    let s = `<svg class="ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cross-validated error for every setting">`;
    ML_TLAMS.forEach((l, j)=> s += `<text class="ml-tick" x="${90 + j*cw + cw/2}" y="24" text-anchor="middle">λ ${l}</text>`);
    ML_TDEGS.forEach((d, i)=>{ s += `<text class="ml-tick" x="80" y="${40 + i*ch + ch/2 + 4}" text-anchor="end">degree ${d}</text>`;
      ML_TLAMS.forEach((l, j)=>{ const idx = i*ML_TLAMS.length + j, on = idx < v.upto, val = v.grid[i][j], t = (Math.log(val) - lo)/(hi - lo || 1), best = v.best && v.best[0]===i && v.best[1]===j;
        s += `<rect data-k="g${idx}" class="ml-heat${best ? ' best' : ''}" x="${90 + j*cw + 2}" y="${40 + i*ch + 2}" width="${cw - 4}" height="${ch - 4}" rx="5" style="--t:${on ? (1 - t).toFixed(3) : 0}"/>`;
        if(on) s += `<text class="ml-heat-t" x="${90 + j*cw + cw/2}" y="${40 + i*ch + ch/2 + 4}" text-anchor="middle">${mlNum(val, 3)}</text>`; }); });
    s += '</svg>';
    const panels = [[s, 1.2]];
    if(v.fit){ const P = mlPlot({W:360, H:300, x:[-1.1, 1.1], y:[-1.9, 1.9], clip:true}); let g = P.axes({nx:4, ny:4, xl:'x', yl:'y'});
      ML_TUNE_TEST.xs.forEach((x, i)=> g += P.dot('t' + i, x, ML_TUNE_TEST.ys[i], 'ml-pt t', 3)); g += mlPolyPath(P, v.fit, 'fit'); panels.push([P.svg(g, 'The chosen model on the test set') + mlLegend([['t', 'test point'], ['line a', 'chosen model']]), 1]); }
    return mlStage(panels);
  },
};

/* ---------- 11. Data leakage: peeking at the answers ---------- */
ML_SIMS['data-leakage'] = {
  title:'A perfect score on pure noise', engine:'train',
  controls:[{k:'d', type:'seg', label:'Noise columns', opts:[['100', '100'], ['500', '500'], ['2000', '2000']], def:'500'}, {k:'seed', type:'range', label:'Data (seed)', min:1, max:6, def:1}],
  run(p){
    const d = +p.d, N = ML.noiseData(40, d, p.seed), sub = (X, cols)=> X.map(r=> cols.map(j=> r[j])), steps = [];
    const acc = (cols, tr, te)=>{ const C = ML.centroidFit(sub(tr.map(i=> N.X[i]), cols), tr.map(i=> N.y[i])); return ML.mean(te.map(i=> +(ML.centroidPredict(C, cols.map(j=> N.X[i][j]))===N.y[i]))); };
    const leakCols = ML.topFeatures(N.X, N.y, 10), leak = ML.crossVal(40, 5, 1, (tr, te)=> acc(leakCols, tr, te));
    const honest = ML.crossVal(40, 5, 1, (tr, te)=> acc(ML.topFeatures(tr.map(i=> N.X[i]), tr.map(i=> N.y[i]), 10), tr, te));
    steps.push({note:`40 people, ${d} columns of random numbers, and a yes/no label that is a coin flip. Nothing here can predict the label: the honest accuracy is 50%.`, view:{N, d, show:0}});
    steps.push({note:`The leak: using <b>all 40 rows</b>, pick the 10 columns most correlated with the label. With ${d} random columns, some match the coin flips by luck.`,
      why:'The label of every row, including the rows that will later be test rows, has just been used to choose the features.', view:{N, d, show:1, cols:leakCols}, calc:leakCols.slice(0, 4).map(j=> `column ${j + 1}: correlation ${mlNum(ML.corr(N.X.map(r=> r[j]), N.y), 3)}`).concat(['…'])});
    steps.push({note:`Then cross-validate a nearest-centroid classifier on those 10 columns: <b>${mlPctS(leak.mean, 0)}</b> accuracy. On pure noise.`,
      why:'The test folds were already used to choose the features, so they are not new data any more.', view:{N, d, show:2, cols:leakCols, leak}, metrics:[['Leaky accuracy', mlPctS(leak.mean, 0), 'bad']]});
    steps.push({note:`The honest way: inside each fold, choose the 10 columns using the training rows only. Accuracy: <b>${mlPctS(honest.mean, 0)}</b>, back near the coin flip (with only 8 test rows per fold it wobbles around 50%).`,
      why:'Every step that learns from data (choosing features, scaling, filling gaps) belongs inside the training fold.', view:{N, d, show:3, cols:leakCols, leak, honest},
      calc:honest.scores.map((s, i)=> `fold ${i + 1}: ${mlPctS(s, 0)}`), metrics:[['Leaky', mlPctS(leak.mean, 0), 'bad'], ['Honest', mlPctS(honest.mean, 0), 'ok']],
      deep:'scikit-learn\'s Pipeline exists for this: put SelectKBest, scalers and imputers in the pipeline and cross_val_score refits them inside every fold. Other leaks: a column that is only filled in after the outcome (like "refund issued"), duplicate rows across train and test, and shuffling time series so the future trains the past.'});
    return {steps};
  },
  draw(v){
    const rows = 40, cols = Math.min(v.d, 100), cw = 6, chh = 6, on = new Set(v.cols || []);
    let s = `<svg class="ml-svg" viewBox="0 0 ${cols*cw + 70} ${rows*chh + 30}" role="img" aria-label="The data: rows of random numbers">`;
    const shownCols = [...new Set([...(v.cols || []), ...Array.from({length:cols}, (_, j)=> j)])].slice(0, cols).sort((a, b)=> a - b);
    shownCols.forEach((j, c)=> v.N.X.forEach((r, i)=>{ const t = Math.max(0, Math.min(1, (r[j] + 2.5)/5)); s += `<rect class="ml-nz${on.has(j) ? ' on' : ''}" x="${c*cw}" y="${i*chh}" width="${cw - .6}" height="${chh - .6}" style="--t:${t.toFixed(2)}"/>`; }));
    v.N.y.forEach((y, i)=> s += `<rect class="ml-pt-lab ${y ? 'b' : 'a'}" x="${cols*cw + 10}" y="${i*chh}" width="18" height="${chh - .6}"/>`);
    s += `<text class="ml-tick" x="0" y="${rows*chh + 20}">${v.d > cols ? `${cols} of ${v.d} columns shown` : `${cols} columns`}${on.size ? ', the 10 chosen ones lit' : ''}</text><text class="ml-tick" x="${cols*cw + 4}" y="${rows*chh + 20}">label</text></svg>`;
    const panels = [[s, 1.3]];
    if(v.leak){ const B = mlPlot({W:300, H:280, x:[-.6, 1.6], y:[0, 1], pad:[18, 10, 40, 40]}); let b = B.axes({nox:true, ny:4}) + B.line('coin', -.6, .5, 1.6, .5, 'ml-mark k');
      [[v.leak.mean, 'leaky', 'bad'], [v.honest ? v.honest.mean : null, 'honest', 'c']].forEach(([h, t, c], i)=>{ if(h==null) return; b += `<rect data-k="lb${i}" class="ml-bar on ${c}" x="${(B.X(i) - 34).toFixed(1)}" y="${B.Y(h).toFixed(1)}" width="68" height="${(B.Y(0) - B.Y(h)).toFixed(1)}"/><text class="ml-tick" x="${B.X(i).toFixed(1)}" y="${B.b + 16}" text-anchor="middle">${t}</text><text class="ml-lab" x="${B.X(i).toFixed(1)}" y="${(B.Y(h) - 6).toFixed(1)}" text-anchor="middle">${mlPctS(h, 0)}</text>`; });
      panels.push([B.svg(b, 'Cross-validated accuracy') + mlLegend([['line', 'coin flip (50%)']]), 1]); }
    return mlStage(panels);
  },
};
