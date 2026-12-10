/* 52-ml-6-unsup.js: simulations for the "Algorithms" track, part 2 (clustering, dimensions, sparse models, anomalies
   and recommendations). Each one runs the real algorithm from 52-ml-0b-algo.js on seeded, invented data. */
import { ML } from './52-ml-0-engine.js';
import { ML_SIMS, mlE, mlNum, mlPctS, mlPlot, mlStage } from './52-ml-1-kit.js';
import { ML_CL, mlLegend } from './52-ml-3-how.js';

export const ML_SHOP = ML.blobs([[1.5, 1.5], [5, 1.8], [3, 5], [6.2, 5.6]], 12, .65, 21);  /* shoppers: visits a month, spend */

/* ---------- 9. k-means, and choosing k with the elbow ---------- */
ML_SIMS['k-means'] = {
  title:'Centres that walk to their groups', engine:'train',
  controls:[{k:'k', type:'range', label:'Groups (k)', min:1, max:7, step:1, def:4}],
  run(p){
    const X = ML_SHOP.X, B = ML.kmeansBest(X, p.k, 10, 3), H = B.H, steps = [];
    const ks = [1, 2, 3, 4, 5, 6, 7], inert = ks.map(k=> ML.kmeansBest(X, k, 10, 3).end.inertia);
    steps.push({note:`48 shoppers: visits a month across, spend up. Ask k-means for ${p.k} ${p.k===1 ? 'group' : 'groups'}. It starts from ${p.k} shoppers picked at random.`, view:{X, h:{C:H[0].C, a:null}}});
    H.filter(h=> h.kind==='move').slice(0, 4).forEach((h, j)=> steps.push({note:`Round ${h.it + 1}: every shopper joins the nearest centre, then each centre moves to the middle of its group. Total squared distance ${mlNum(h.inertia, 2)}.`,
      why: j===0 ? 'Both moves can only lower the total squared distance, so k-means always settles, though not always on the best answer.' : '', view:{X, h}, metrics:[['Round', h.it + 1], ['Squared distance', mlNum(h.inertia, 2)]]}));
    steps.push({note:`Settled. k-means was run from 10 different starts and kept the best: total squared distance <b>${mlNum(B.end.inertia, 2)}</b>.`, why:'Different starts can settle on different groups, so libraries run several and keep the lowest.', view:{X, h:B.end}, metrics:[['Groups', p.k], ['Squared distance', mlNum(B.end.inertia, 2)]]});
    const drop = inert.slice(1).map((v, i)=> inert[i] - v);
    steps.push({note:`More groups always lower the distance, so it cannot choose k by itself. Plot it for k = 1 to 7: the bend (the <b>elbow</b>) is where extra groups stop helping much. Here the drops are ${drop.map(d=> mlNum(d, 0)).join(', ')}.`,
      why:'The elbow is a rule of thumb. The real test is whether the groups are useful: do they suggest different actions?', view:{X, h:B.end, elbow:{ks, inert}},
      calc:ks.map((k, j)=> `k = ${k}: ${mlNum(inert[j], 2)}`), metrics:[['Your k', p.k], ['Squared distance', mlNum(B.end.inertia, 2)]],
      deep:'scikit-learn starts with "k-means++", which spreads the first centres apart, and runs it several times. k-means assumes round, similar-sized groups; DBSCAN (two lessons on) handles other shapes.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:500, H:420, x:[-.5, 8], y:[-.5, 8], clip:true});
    let g = P.axes({nx:4, ny:4, xl:'visits a month', yl:'spend'});
    v.X.forEach((x, i)=> g += P.dot('p' + i, x[0], x[1], 'ml-pt' + (v.h.a ? ' ' + ML_CL[v.h.a[i] % 4] + (v.h.a[i] >= 4 ? ' alt' : '') : ' k'), 5.5));
    v.h.C.forEach((c, j)=> g += P.dot('c' + j, c[0], c[1], 'ml-cen ' + ML_CL[j % 4], 11));
    const main = P.svg(g, 'Shoppers and the group centres');
    if(!v.elbow) return mlStage([[main, 1]]);
    const e = v.elbow, R = mlPlot({W:320, H:300, x:[.5, 7.5], y:[0, Math.max(...e.inert)*1.05], pad:[16, 12, 30, 48]});
    let r = R.axes({nx:6, ny:3, xl:'k', yl:'squared distance'}) + `<path class="ml-curve a" d="M${e.ks.map((k, j)=> R.X(k).toFixed(1) + ' ' + R.Y(e.inert[j]).toFixed(1)).join('L')}"/>`;
    e.ks.forEach((k, j)=> r += R.dot('e' + j, k, e.inert[j], 'ml-pt' + (k===v.h.C.length ? ' a' : ''), k===v.h.C.length ? 7 : 4.5));
    return mlStage([[main, 1.3], [R.svg(r, 'The elbow chart'), 1]]);
  },
};

/* ---------- 10. Hierarchical clustering: merge the closest, again and again ---------- */
export const ML_HC = ML.blobs([[1, 1], [1.8, 4.2], [5, 2.5]], 5, .6, 13).X;
ML_SIMS['hierarchical-clustering'] = {
  title:'Merge the closest, again and again', engine:'train',
  controls:[{k:'link', type:'seg', label:'Distance between groups', opts:[['single', 'Closest pair'], ['complete', 'Farthest pair'], ['average', 'Average']], def:'average'}, {k:'k', type:'range', label:'Groups to keep', min:1, max:6, step:1, def:3}],
  run(p){
    const X = ML_HC, n = X.length, Ms = ML.agglomerate(X, p.link), steps = [], lab = ML.cutTree(n, Ms, p.k);
    steps.push({note:`${n} points, each its own group. Repeatedly merge the two closest groups until one is left.`, why:'The result is a whole family tree of groupings (a dendrogram), not one fixed answer.', view:{X, Ms, m:0}});
    [1, 2, 3, 6, 9, n - 2, n - 1].filter((m, i, a)=> m >= 1 && m < n && a.indexOf(m)===i).forEach(m=>{ const last = Ms[m - 1];
      steps.push({note:`Merge ${m}: two groups ${mlNum(last.d, 2)} apart join into a group of ${last.size}.${m===n - 1 ? ' Everything is now one group.' : ''}`,
        why: m===1 ? (p.link==='single' ? '"Closest pair": two groups are as close as their two nearest members. It can chain along thin trails.' : p.link==='complete' ? '"Farthest pair": two groups are as far as their two most distant members. It favours compact, round groups.' : '"Average": the mean distance over every pair, a middle ground.') : '',
        view:{X, Ms, m}, calc:[`merge height ${mlNum(last.d, 3)}`], metrics:[['Merges', m], ['Groups left', n - m]]}); });
    const h = p.k > 1 ? Ms[n - p.k].d : null;
    steps.push({note:`Cut the tree to keep <b>${p.k}</b> ${p.k===1 ? 'group' : 'groups'}${h!=null ? `: a horizontal cut below the merge at height ${mlNum(h, 2)}` : ''}.`, why:'The tall gaps in the dendrogram show where groups are clearly separate: a cut there is natural.',
      view:{X, Ms, m:n - p.k, lab, cut:p.k}, metrics:[['Groups', p.k]], deep:'scikit-learn\'s AgglomerativeClustering and SciPy\'s linkage give these exact merge heights (Learners Room tests it). It needs every pairwise distance, so it suits thousands of points, not millions.'});
    return {steps};
  },
  draw(v){
    const n = v.X.length, P = mlPlot({W:420, H:400, x:[-.5, 6.5], y:[-.5, 6], clip:true});
    let g = P.axes({nx:4, ny:4, xl:'x₁', yl:'x₂'});
    /* each merge so far drawn as a hull-free line between the two groups' centres */
    const cen = pts => [ML.mean(pts.map(i=> v.X[i][0])), ML.mean(pts.map(i=> v.X[i][1]))], members = {};
    v.X.forEach((_, i)=> members[i] = [i]);
    v.Ms.slice(0, v.m).forEach((m, j)=>{ const a = cen(members[m.a]), b = cen(members[m.b]); members[n + j] = m.pts; g += P.line('m' + j, a[0], a[1], b[0], b[1], 'ml-merge'); });
    v.X.forEach((x, i)=> g += P.dot('p' + i, x[0], x[1], 'ml-pt ' + (v.lab ? ML_CL[v.lab[i] % 4] : 'k'), 6));
    /* the dendrogram: leaves in merge order along the bottom, each merge a bracket at its height */
    const order = v.Ms[v.Ms.length - 1].pts, top = v.Ms[v.Ms.length - 1].d*1.08, D = mlPlot({W:380, H:400, x:[-.5, n - .5], y:[0, top], pad:[16, 12, 26, 44]});
    let d = D.axes({nx:1, ny:4, nox:true, yl:'merge height'}); const xAt = {}, hAt = {};
    order.forEach((i, k)=>{ xAt[i] = k; hAt[i] = 0; });
    v.Ms.forEach((m, j)=>{ const id = n + j, xa = xAt[m.a], xb = xAt[m.b], on = j < v.m;
      d += `<path data-k="dg${j}" class="ml-dendro${on ? ' on' : ''}" d="M${D.X(xa).toFixed(1)} ${D.Y(hAt[m.a]).toFixed(1)}V${D.Y(m.d).toFixed(1)}H${D.X(xb).toFixed(1)}V${D.Y(hAt[m.b]).toFixed(1)}"/>`; xAt[id] = (xa + xb)/2; hAt[id] = m.d; });
    if(v.cut > 1){ const y = (v.Ms[n - v.cut].d + (v.Ms[n - v.cut - 1] ? v.Ms[n - v.cut - 1].d : 0))/2; d += D.line('cut', -.5, y, n - .5, y, 'ml-mark b'); }
    return mlStage([[P.svg(g, 'Points and the merges so far'), 1], [D.svg(d, 'The dendrogram'), 1]]);
  },
};

/* ---------- 11. DBSCAN: crowds grow, loners stay out ---------- */
ML_SIMS['dbscan'] = {
  title:'Crowds grow, loners stay out', engine:'train',
  controls:[{k:'eps', type:'seg', label:'Reach (eps)', opts:[['0.2', '0.2'], ['0.3', '0.3'], ['0.5', '0.5']], def:'0.3'}, {k:'min', type:'seg', label:'Neighbours to be a core', opts:[['3', '3'], ['5', '5'], ['8', '8']], def:3}],
  run(p){ p = Object.assign({}, p, {min:+p.min});
    const M = ML.moons(40, .1, 8), r = ML.rng(5), X = M.X.concat(Array.from({length:6}, ()=> [+(-1.4 + 4*r()).toFixed(2), +(-1 + 2.6*r()).toFixed(2)])), eps = +p.eps, R = ML.dbscan(X, eps, p.min), steps = [];
    const cores = R.core.filter(Boolean).length, noise = R.lab.filter(v=> v < 0).length, km = ML.kmeansBest(X, 2, 5, 1).end;
    steps.push({note:`${X.length} points: two moons and a few strays. Nobody says how many groups there are.`, view:{X, R, show:0}});
    const ex = R.core.indexOf(true);
    steps.push({note:`Draw a circle of radius ${p.eps} around each point. A point with at least ${p.min} points inside (itself included) is a <b>core</b>: it sits in a crowd.`, why:'Density, not distance to a centre, decides membership. Groups can be any shape.', view:{X, R, show:1, ex}, calc:[ex >= 0 ? `point ${ex + 1} has ${R.nb[ex].length} points within ${p.eps}: core` : 'no point has enough neighbours'], metrics:[['Core points', cores]]});
    const half = Math.ceil(R.order.length/2);
    if(R.clusters) [half, R.order.length].forEach((k, j)=> steps.push({note: j===0 ? 'Start at a core and spread: its neighbours join, and every core among them spreads further.' : `Every reachable point is placed: <b>${R.clusters} ${R.clusters===1 ? 'cluster' : 'clusters'}</b>.`,
      why: j===0 ? undefined : R.clusters===2 ? 'Two clusters, one per moon, found without being told how many.' : R.clusters===1 ? 'The reach is so wide that the two moons touch and merge into one.' : 'The reach is too small for this density: a moon breaks into pieces.',
      view:{X, R, show:2, upto:k}, metrics:[['Placed', k], ['Clusters', R.clusters]]}));
    steps.push({note:`${noise} ${noise===1 ? 'point is' : 'points are'} reached by no core: marked as <b>noise</b> (crossed).`, why:'DBSCAN refuses to force outliers into a group, which k-means always does.',
      view:{X, R, show:3, upto:R.order.length}, metrics:[['Clusters', R.clusters], ['Noise', noise]],
      deep:`For comparison, k-means with k = 2 cuts these moons with a straight-ish line (squared distance ${mlNum(km.inertia, 2)}), mixing the two shapes. DBSCAN's weak spot: one eps must suit every cluster, so groups of very different density are hard. HDBSCAN relaxes that.`});
    return {steps};
  },
  draw(v, p){
    const P = mlPlot({W:560, H:420, x:[-1.6, 2.7], y:[-1.2, 1.7], clip:true}), eps = +p.eps, placed = new Set(v.upto ? v.R.order.slice(0, v.upto) : []);
    let g = P.axes({nx:4, ny:3, xl:'x₁', yl:'x₂'});
    if(v.show===1 && v.ex >= 0){ const c = v.X[v.ex]; g += `<circle data-k="reach" class="ml-reach" cx="${P.X(c[0]).toFixed(1)}" cy="${P.Y(c[1]).toFixed(1)}" r="${(P.X(c[0] + eps) - P.X(c[0])).toFixed(1)}"/>`; }
    if(v.show >= 2) v.R.order.slice(0, v.upto).forEach(i=>{ if(v.R.core[i]) g += `<circle class="ml-reach soft ${ML_CL[v.R.lab[i] % 4]}" cx="${P.X(v.X[i][0]).toFixed(1)}" cy="${P.Y(v.X[i][1]).toFixed(1)}" r="${(P.X(v.X[i][0] + eps) - P.X(v.X[i][0])).toFixed(1)}"/>`; });
    v.X.forEach((x, i)=>{ const lab = v.R.lab[i];
      if(v.show===3 && lab < 0){ g += `<path data-k="p${i}" class="ml-noise" d="M${(P.X(x[0]) - 6).toFixed(1)} ${(P.Y(x[1]) - 6).toFixed(1)}l12 12m0 -12l-12 12"/>`; return; }
      const cls = placed.has(i) ? ML_CL[lab % 4] : 'k', core = v.show >= 1 && v.R.core[i];
      g += P.dot('p' + i, x[0], x[1], 'ml-pt ' + cls + (core ? '' : ' edge'), core ? 6 : 4.5); });
    return mlStage([[P.svg(g, 'Points, their reach and the clusters') + mlLegend([['k', 'not placed yet'], ['a', 'cluster 1'], ['b', 'cluster 2']].concat(v.show===3 ? [['noise', 'noise']] : [])), 1]]);
  },
};

/* ---------- 12. PCA: the directions that matter ---------- */
ML_SIMS['pca'] = {
  title:'Find the direction that matters', engine:'maths',
  controls:[{k:'corr', type:'seg', label:'How tightly the two measurements move together', opts:[['0.3', 'Loosely'], ['0.8', 'Closely'], ['0.97', 'Almost exactly']], def:'0.8'}, {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:2}],
  run(p){
    const c = +p.corr, r = ML.rng(p.seed), X = Array.from({length:40}, ()=>{ const a = ML.gauss(r), b = ML.gauss(r); return [+(5 + 1.6*a).toFixed(2), +(4 + 1.6*(c*a + Math.sqrt(1 - c*c)*b)).toFixed(2)]; });
    const R = ML.pca(X), steps = [], proj = X.map(x=> R.project(x, 1)[0]);
    steps.push({note:'40 people measured twice: arm span across, height up (scaled units). Two numbers each. Do we really need both?', view:{X, R, st:0}});
    steps.push({note:`Centre the data on its average (${mlNum(R.mu[0], 2)}, ${mlNum(R.mu[1], 2)}). PCA looks for the direction along which the points spread the most.`, view:{X, R, st:1}});
    steps.push({note:`That direction is the <b>first principal component</b>: (${mlNum(R.comps[0][0], 3)}, ${mlNum(R.comps[0][1], 3)}). It carries <b>${mlPctS(R.share[0], 1)}</b> of all the spread.`,
      why:'It is the best single line through the cloud: the one that keeps the points\' spread and loses the least when they are squashed onto it.', view:{X, R, st:2},
      calc:[`spread (variance) along it = ${mlNum(R.vars[0], 3)}`, `along the second, at right angles = ${mlNum(R.vars[1], 3)}`, `share = ${mlNum(R.vars[0], 3)} ÷ ${mlNum(R.vars[0] + R.vars[1], 3)} = ${mlNum(R.share[0], 4)}`], metrics:[['First component', mlPctS(R.share[0], 1)], ['Second', mlPctS(R.share[1], 1)]]});
    steps.push({note:`Slide every point onto that line. Each person is now <b>one number</b> instead of two, keeping ${mlPctS(R.share[0], 1)} of the information about how people differ.`,
      why: R.share[0] > .9 ? 'The two measurements say almost the same thing, so one number loses very little.' : R.share[0] < .7 ? 'The measurements move loosely together, so dropping the second direction throws away a lot.' : 'A fair trade: half the numbers, most of the spread.',
      view:{X, R, st:3}, calc:X.slice(0, 3).map((x, i)=> `(${x.join(', ')}) → ${mlNum(proj[i], 3)}`).concat(['…']), metrics:[['Numbers per person', '2 → 1'], ['Spread kept', mlPctS(R.share[0], 1), R.share[0] > .85 ? 'ok' : '']],
      deep:'With hundreds of features, PCA finds the few directions that carry most of the spread: for plotting high-dimensional data, compressing it, or removing noise before another model. Scale the features first, or the widest one dominates.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:560, H:440, x:[-.5, 10.5], y:[-1.5, 9.5], clip:true});
    let g = P.axes({nx:5, ny:5, xl:'arm span', yl:'height'});
    const [u1, u2] = v.R.comps, mu = v.R.mu, s1 = Math.sqrt(v.R.vars[0]), s2 = Math.sqrt(v.R.vars[1]);
    if(v.st >= 2){ g += P.line('ax1', mu[0] - 8*u1[0], mu[1] - 8*u1[1], mu[0] + 8*u1[0], mu[1] + 8*u1[1], 'ml-mark a') + P.arrow('pc1', mu[0], mu[1], mu[0] + 2*s1*u1[0], mu[1] + 2*s1*u1[1], 'a') + P.arrow('pc2', mu[0], mu[1], mu[0] + 2*s2*u2[0], mu[1] + 2*s2*u2[1], 'b'); }
    v.X.forEach((x, i)=>{ let q = x; if(v.st >= 3){ const t = v.R.project(x, 1)[0]; q = [mu[0] + t*u1[0], mu[1] + t*u1[1]]; g += P.line('d' + i, x[0], x[1], q[0], q[1], 'ml-res'); } g += P.dot('p' + i, q[0], q[1], 'ml-pt ' + (v.st >= 3 ? 'a' : 'k'), 5); });
    if(v.st >= 1) g += P.dot('mu', mu[0], mu[1], 'ml-star', 7);
    return mlStage([[P.svg(g, 'People measured twice, and their main direction') + (v.st >= 2 ? mlLegend([['a', 'first component'], ['b', 'second component']]) : ''), 1]]);
  },
};

/* ---------- 13. Lasso: some weights become exactly zero ---------- */
export const ML_LASSO = (()=>{ const r = ML.rng(31), X = [], y = [], Xt = [], yt = [], f = x=> 3*x[0] - 2*x[1] + 1.5*x[2];
  for(let i = 0; i < 70; i++){ const x = Array.from({length:8}, ()=> +ML.gauss(r).toFixed(3)), v = +(f(x) + 1.2*ML.gauss(r)).toFixed(3); if(i < 30){ X.push(x); y.push(v); } else { Xt.push(x); yt.push(v); } }
  return {X, y, Xt, yt}; })();
export const ML_ALPHAS = ['0', '0.05', '0.2', '0.5', '1', '2'];
ML_SIMS['lasso'] = {
  title:'A fine that switches features off', engine:'train',
  controls:[{k:'alpha', type:'seg', label:'Penalty strength (alpha)', opts:ML_ALPHAS.map(a=> [a, a]), def:'0.05'}],
  run(p){
    const D = ML_LASSO, fits = ML_ALPHAS.map(a=> +a ? ML.lasso(D.X, D.y, +a) : ML.linearFit(D.X, D.y)), j = ML_ALPHAS.indexOf(p.alpha), m = fits[j], steps = [];
    const te = fits.map(f=> ML.mse(D.yt, ML.linearPredict(f, D.Xt))), zeros = f=> f.w.filter(w=> Math.abs(w) < 1e-12).length, best = te.indexOf(Math.min(...te));
    steps.push({note:'30 examples with 8 features. Secretly only the first three matter (true weights 3, −2 and 1.5); the other five are noise.', why:'Real datasets often have many columns of which few help. Finding them makes a model simpler and more trustworthy.', view:{fits, j:0, show:'ols'}});
    steps.push({note:`Plain least squares gives every feature some weight, even the useless ones: the largest of those is ${mlNum(Math.max(...fits[0].w.slice(3).map(Math.abs)), 3)}.`, view:{fits, j:0, show:'ols'}, calc:fits[0].w.map((w, i)=> `feature ${i + 1}: ${mlNum(w, 3)}`)});
    steps.push({note:`Lasso adds a fine of alpha × the sum of the weights' sizes. With alpha = ${p.alpha}, <b>${zeros(m)} of 8</b> weights become exactly zero.`,
      why:'Unlike ridge (which shrinks weights towards zero), lasso\'s sharp corner at zero pins small weights there: it selects features.',
      view:{fits, j, show:'cur'}, calc:m.w.map((w, i)=> `feature ${i + 1}: ${Math.abs(w) < 1e-12 ? '0 (switched off)' : mlNum(w, 3)}`), metrics:[['Alpha', p.alpha], ['Zero weights', zeros(m)]]});
    steps.push({note:`The weight of each feature as alpha grows (the lasso path). Error on 40 new examples: ${mlNum(te[0], 3)} with no penalty, <b>${mlNum(te[j], 3)}</b> with alpha = ${p.alpha}. Best here: alpha = ${ML_ALPHAS[best]}.`,
      why: j===0 ? 'No fine: every noise feature keeps a little weight.' : te[j] < te[0] ? 'Switching the noise features off made the model better on new data.' : zeros(m) > 5 ? 'Too strong: real features are switched off too, and the error climbs.' : 'The fine also shrinks the real weights. Here that cost more than dropping the noise saved: lasso is a trade, not a free win.',
      view:{fits, j, show:'path'}, calc:ML_ALPHAS.map((a, k)=> `alpha ${a}: ${zeros(fits[k])} zeros, new-data error ${mlNum(te[k], 3)}`), metrics:[['New-data error', mlNum(te[j], 3), j===best ? 'ok' : ''], ['Best alpha', ML_ALPHAS[best]]],
      deep:'Learners Room solves lasso by coordinate descent, one weight at a time, like scikit-learn\'s Lasso (tested to match). Elastic net mixes the lasso and ridge fines.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:600, H:400, x:[-.6, 7.6], y:[-3, 3.6], pad:[18, 14, 34, 44]});
    let g = P.axes({nx:1, ny:6, nox:true, yl:'weight'}) + P.line('z', -.6, 0, 7.6, 0, 'ml-grid zero');
    if(v.show==='path'){ /* one line per feature across the alphas */
      const X = i=> -.3 + 7.6*i/(ML_ALPHAS.length - 1);
      for(let f = 0; f < 8; f++) g += `<path data-k="lp${f}" class="ml-curve ${f < 3 ? ML_CL[f] : 'thin'}" d="M${v.fits.map((m, i)=> P.X(X(i)).toFixed(1) + ' ' + P.Y(m.w[f]).toFixed(1)).join('L')}"/>`;
      ML_ALPHAS.forEach((a, i)=> g += `<text class="ml-tick" x="${P.X(X(i)).toFixed(1)}" y="${P.b + 18}" text-anchor="middle">α ${a}</text>`);
      g += P.line('cur', X(v.j), -3, X(v.j), 3.6, 'ml-mark k');
      return mlStage([[P.svg(g, 'The lasso path') + mlLegend([['a', 'feature 1'], ['b', 'feature 2'], ['c', 'feature 3'], ['line', 'noise features']]), 1]]);
    }
    const m = v.fits[v.j];
    m.w.forEach((w, i)=>{ const t = P.Y(Math.max(0, w)), b = P.Y(Math.min(0, w)), zero = Math.abs(w) < 1e-12;
      g += `<rect data-k="w${i}" class="ml-bar${i < 3 ? ' on' : ''}" x="${(P.X(i) - 22).toFixed(1)}" y="${t.toFixed(1)}" width="44" height="${Math.max(zero ? 0 : 1, b - t).toFixed(1)}"/>`;
      g += `<text class="ml-tick" x="${P.X(i).toFixed(1)}" y="${P.b + 18}" text-anchor="middle">f${i + 1}</text>` + (zero ? `<text class="ml-lab" x="${P.X(i).toFixed(1)}" y="${(P.Y(0) - 8).toFixed(1)}" text-anchor="middle">0</text>` : ''); });
    [3, -2, 1.5].forEach((w, i)=> g += P.line('tw' + i, i - .3, w, i + .3, w, 'ml-true'));
    return mlStage([[P.svg(g, 'The weight of each feature') + mlLegend([['a', 'useful feature'], ['', 'noise feature'], ['true', 'true weight']]), 1]]);
  },
};

/* ---------- 14. Anomaly detection: unusual for this shape of data ---------- */
ML_SIMS['anomaly-detection'] = {
  title:'Spot the odd one out', engine:'stats',
  controls:[{k:'cut', type:'seg', label:'Flag beyond', opts:[['2', '2 spreads'], ['3', '3 spreads'], ['4', '4 spreads']], def:'3'}],
  run(p){
    const r = ML.rng(17), X = Array.from({length:60}, ()=>{ const a = ML.gauss(r), b = ML.gauss(r); return [+(50 + 12*a).toFixed(1), +(40 + 10*(.9*a + .44*b)).toFixed(1)]; });
    const odd = [[78, 18], [30, 62], [50, 41], [95, 85]], A = X.concat(odd), G = ML.gaussFit(X), cut = +p.cut, steps = [];
    const sd = [0, 1].map(j=> ML.std(X.map(x=> x[j]), 1)), z = x => Math.max(...x.map((v, j)=> Math.abs(v - G.mu[j])/sd[j])), d = A.map(G.dist);
    const byAxis = A.map(z), flag = d.map(v=> v > cut), flagAxis = byAxis.map(v=> v > cut);
    steps.push({note:'60 normal card payments: amount across, distance from home up (scaled). They lean together: bigger payments tend to be further away. Then 4 new payments arrive (diamonds).', view:{A, G, n:60, st:0}});
    steps.push({note:`Simple check: is either number more than ${p.cut} standard deviations from its average? That flags ${flagAxis.slice(60).filter(Boolean).length} of the 4.`, why:'Checking each feature on its own ignores how they relate.', view:{A, G, n:60, st:1, box:sd}, calc:odd.map((x, i)=> `new ${i + 1}: worst single feature ${mlNum(byAxis[60 + i], 2)} spreads`)});
    steps.push({note:'Better: learn the <b>shape</b> of normal data (an ellipse that leans with it) and measure distance in that shape: the Mahalanobis distance.', why:'A point can be ordinary on each axis yet impossible as a combination, like a tiny payment very far from home.', view:{A, G, n:60, st:2, cut}});
    steps.push({note:`Flag anything beyond ${p.cut} on that scale: <b>${flag.slice(60).filter(Boolean).length} of the 4</b> new payments, and ${flag.slice(0, 60).filter(Boolean).length} of the 60 normal ones (false alarms).`,
      why:'Raising the cut means fewer false alarms but more missed fraud. The business has to choose the balance.', view:{A, G, n:60, st:3, cut, flag},
      calc:odd.map((x, i)=> `new ${i + 1} (${x.join(', ')}): distance ${mlNum(d[60 + i], 2)} → ${flag[60 + i] ? 'flag' : 'ok'}`), metrics:[['Flagged new', flag.slice(60).filter(Boolean).length + ' of 4'], ['False alarms', flag.slice(0, 60).filter(Boolean).length]],
      deep:'Other detectors: isolation forests (odd points are easy to isolate with random cuts), one-class SVMs, and autoencoders (odd inputs reconstruct badly). Fraud labels are rare, so unsupervised scores like this often come first.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:560, H:440, x:[15, 100], y:[5, 92], clip:true});
    let g = P.axes({nx:4, ny:4, xl:'amount', yl:'distance from home'});
    if(v.st===1){ const [s1, s2] = v.box, m = v.G.mu; g += `<rect class="ml-box pos" x="${P.X(m[0] - 3*s1).toFixed(1)}" y="${P.Y(m[1] + 3*s2).toFixed(1)}" width="${(P.X(m[0] + 3*s1) - P.X(m[0] - 3*s1)).toFixed(1)}" height="${(P.Y(m[1] - 3*s2) - P.Y(m[1] + 3*s2)).toFixed(1)}"/>`; }
    if(v.st >= 2){ /* ellipses at distance 1, 2, … from the eigen-decomposition of the covariance */
      const E = ML.symEigen(v.G.C), ang = Math.atan2(E[0].vec[1], E[0].vec[0]);
      [1, 2, 3, 4].forEach(k=>{ let d = ''; for(let i = 0; i <= 72; i++){ const t = 2*Math.PI*i/72, a = k*Math.sqrt(E[0].value)*Math.cos(t), b = k*Math.sqrt(E[1].value)*Math.sin(t);
        d += (i ? 'L' : 'M') + P.X(v.G.mu[0] + a*Math.cos(ang) - b*Math.sin(ang)).toFixed(1) + ' ' + P.Y(v.G.mu[1] + a*Math.sin(ang) + b*Math.cos(ang)).toFixed(1); }
        g += `<path data-k="el${k}" class="ml-ell${k===v.cut ? ' on' : ''}" d="${d}Z"/>`; }); }
    v.A.forEach((x, i)=>{ const f = v.flag && v.flag[i];
      if(i >= v.n) g += `<path data-k="o${i}" class="ml-diamond${f ? ' hot' : ''}" d="M${P.X(x[0]).toFixed(1)} ${(P.Y(x[1]) - 9).toFixed(1)}l9 9l-9 9l-9 -9Z"/>`;
      else g += P.dot('p' + i, x[0], x[1], 'ml-pt ' + (f ? 'miss a' : 'k'), 4.5); });
    return mlStage([[P.svg(g, 'Payments and the shape of normal') + mlLegend([['k', 'normal payment'], ['dia', 'new payment'], ['dia hot', 'flagged']]), 1]]);
  },
};

/* ---------- 15. Recommender systems: fill in the blanks ---------- */
export const ML_FILMS = ['Space saga', 'Star quest', 'Love in Paris', 'Wedding plans', 'Robot war', 'Sunset kiss'];
export const ML_RATERS = ['Ana', 'Ben', 'Chen', 'Dee', 'Eli', 'Fay'];
export const ML_RATINGS = [[5, 5, 1, null, 4, 1], [4, null, 1, 1, 5, null], [1, 1, 5, 4, null, 5], [null, 2, 4, 5, 1, 4], [5, 4, null, 2, 5, 1], [2, null, 5, 5, 1, null]];
ML_SIMS['recommender-systems'] = {
  title:'Fill in the missing ratings', engine:'train',
  controls:[{k:'f', type:'seg', label:'Hidden tastes per person', opts:[['1', '1'], ['2', '2'], ['3', '3']], def:2}, {k:'who', type:'seg', label:'Recommend for', opts:ML_RATERS.map((n, i)=> [String(i), n]), def:'1'}],
  run(p){ p = Object.assign({}, p, {f:+p.f}); const who = +p.who;
    const A = ML.als(ML_RATINGS, p.f, .1, 20, 4), steps = [], blanks = ML_RATINGS.flatMap((row, u)=> row.map((v, i)=> v==null ? [u, i] : null).filter(Boolean));
    const pred = A.hist.map(h=> (u, i)=> ML.dot(h.U[u], h.V[i])), last = A.hist[A.hist.length - 1];
    steps.push({note:`Six people rated six films from 1 to 5. ${blanks.length} ratings are missing. Which film should we suggest to ${ML_RATERS[who]}?`, view:{A, r:null, who}});
    steps.push({note:`Give every person and every film ${p.f} hidden "taste" ${p.f===1 ? 'number' : 'numbers'}, starting at random. A predicted rating is person · film (a dot product).`, why:'Nobody labels the tastes. If they explain the known ratings, they will probably explain the missing ones too.', view:{A, r:0, who}, metrics:[['Error on known ratings', mlNum(A.hist[0].rmse, 3)]]});
    [1, 2, 5, 20].forEach(t=> steps.push({note:`Round ${t}: fix the films' tastes and solve each person's best tastes, then the other way round. Typical error on known ratings: ${mlNum(A.hist[t].rmse, 3)}.`,
      why: t===1 ? 'Each half is an ordinary (ridge) least-squares problem, so it is solved exactly. Alternating keeps lowering the error.' : '', view:{A, r:t, who}, metrics:[['Round', t], ['Error on known ratings', mlNum(A.hist[t].rmse, 3)]]}));
    const mine = ML_RATINGS[who].map((v, i)=> v==null ? {i, s:pred[20](who, i)} : null).filter(Boolean).sort((a, b)=> b.s - a.s);
    const facts = last.V.map(v=> v.map(x=> mlNum(x, 2)).join(', '));
    steps.push({note: mine.length ? `The blanks are now filled. For ${ML_RATERS[who]} the best unseen film is <b>${ML_FILMS[mine[0].i]}</b> (predicted ${mlNum(mine[0].s, 1)})${mine[0].s < 3 ? ', but even that is a low score: nothing left suits them' : ''}.` : `${ML_RATERS[who]} has rated every film already.`,
      why: p.f===1 ? 'One taste number can only capture one kind of preference (say, action against romance).' : 'On the taste map the action films and the romances drift apart, though nobody told it which is which.',
      view:{A, r:20, who, sug:mine.length ? mine[0].i : -1}, calc:mine.map(o=> `${ML_FILMS[o.i]}: ${mlNum(o.s, 2)}`).concat(ML_FILMS.map((f, i)=> `${f} tastes: ${facts[i]}`)), metrics:[['Suggestion', mine.length ? ML_FILMS[mine[0].i] : 'none'], ['Error on known ratings', mlNum(last.rmse, 3)]],
      deep:'This is matrix factorisation by alternating least squares, as used in large recommenders; Learners Room checks every round against a NumPy replay. Real systems add biases (some people rate everything high), implicit signals such as watch time, and test on held-out ratings.'});
    return {steps};
  },
  draw(v){
    const h = v.r!=null ? v.A.hist[v.r] : null;
    const head = `<tr><th></th>${ML_FILMS.map(f=> `<th>${mlE(f)}</th>`).join('')}</tr>`;
    const body = ML_RATINGS.map((row, u)=> `<tr class="${u===v.who ? 'on' : ''}"><th>${ML_RATERS[u]}</th>${row.map((x, i)=>{ if(x!=null) return `<td>${x}</td>`; if(!h) return '<td class="blank">?</td>'; const s = ML.dot(h.U[u], h.V[i]); return `<td class="lab" data-num="1" data-k="g${u}-${i}">${mlNum(s, 1)}</td>`; }).join('')}</tr>`).join('');
    /* taste map: every film (and person) placed by its first two learned tastes; fixed axes so they glide between rounds */
    const H = h || v.A.hist[0], two = H.V[0].length > 1, fin = v.A.hist[v.A.hist.length - 1], all = fin.U.concat(fin.V), ex = j=> Math.max(1, ...all.map(q=> Math.abs(q[j] || 0)))*1.25;
    const P = mlPlot({W:600, H:two ? 300 : 150, x:[-ex(0), ex(0)], y:two ? [-ex(1), ex(1)] : [-1, 1], pad:[14, 14, 26, 30], clip:true}), sug = v.sug;
    let g = P.axes({nx:4, ny:two ? 4 : 1, noy:!two, xl:'taste 1', yl:two ? 'taste 2' : ''}); const dy = (two ? ex(1) : 1)*.1;
    H.U.forEach((q, u)=> g += P.dot('u' + u, q[0], two ? q[1] : 0, 'ml-pt k' + (u===v.who ? ' q' : ''), u===v.who ? 7 : 4.5) + (u===v.who ? P.text('ul', q[0], (two ? q[1] : 0) - dy*1.4, ML_RATERS[u], 'ml-lab') : ''));
    H.V.forEach((q, i)=> g += P.dot('f' + i, q[0], two ? q[1] : 0, 'ml-pt ' + (i===1 || i===0 || i===4 ? 'a' : 'b'), 6) + (i===sug ? P.text('fl' + i, q[0], (two ? q[1] : 0) + dy, ML_FILMS[i], 'ml-lab ' + (i===1 || i===0 || i===4 ? 'a' : 'b')) : ''));
    const map = P.svg(g, h ? 'Taste map: films and people by their learned tastes' : 'Taste map: random starting tastes') + mlLegend([['a', 'action film'], ['b', 'romance'], ['k', 'person']]);
    return mlStage([[`<table class="ml-tab ml-ratings">${head}${body}</table><p class="ml-cap">Known ratings in plain type; filled-in guesses in violet</p>`, 1, 'ml-pane-html'], [map, 1]], 'col');
  },
};
