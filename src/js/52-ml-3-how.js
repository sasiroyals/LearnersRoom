/* 52-ml-3-how.js: simulations for the "How machine learning works" track, part 1 (what learning is, the kinds of
   learning, and the training loop). Every model here really trains or predicts with ML (52-ml-0-engine.js) on the
   seeded data shown; the datasets are invented and generated in the code. */
import { ML } from './52-ml-0-engine.js';
import { ML_SIMS, mlE, mlLineTxt, mlNum, mlPctS, mlPlot, mlStage } from './52-ml-1-kit.js';
import { mlHeat } from './52-ml-2-maths.js';

export const ML_CL = ['a', 'b', 'c', 'd'];
/* a map of what a model would answer at every spot of a plot: one tile per cell, coloured by its answer.
   predict(x, y) returns a class number, or {p} for a probability of class 1 (shaded by confidence) */
export function mlRegion(P, predict, n=30, k='rg'){
  let g = ''; const cw = (P.r - P.l)/n, ch = (P.b - P.t)/n;
  for(let i = 0; i < n; i++) for(let j = 0; j < n; j++){
    const x = P.ix(P.l + (i + .5)*cw), y = P.iy(P.b - (j + .5)*ch), a = predict(x, y);
    const cls = typeof a==='number' ? ML_CL[a] : a.p >= .5 ? 'b' : 'a', op = typeof a==='number' ? .17 : (.05 + .3*Math.abs(a.p - .5)*2).toFixed(3);
    g += `<rect class="ml-reg ${cls}" x="${(P.l + i*cw).toFixed(1)}" y="${(P.b - (j + 1)*ch).toFixed(1)}" width="${(cw + .4).toFixed(1)}" height="${(ch + .4).toFixed(1)}" style="opacity:${op}"/>`;
  }
  return `<g data-k="${k}" class="ml-region">${g}</g>`;
}
export const mlLegend = items => `<div class="ml-legend">${items.map(([c, t])=> `<span><i class="ml-sw ${c}"></i>${mlE(t)}</span>`).join('')}</div>`;

/* ---------- 1. What machine learning is: write the rule, or learn it from examples ---------- */
/* invented deliveries: minutes = 9 + 3.2 per km, plus traffic noise */
export function mlDeliveries(n, seed){ const r = ML.rng(seed), xs = [], ys = []; for(let i = 0; i < n; i++){ const km = +(.5 + 11.5*r()).toFixed(1); xs.push(km); ys.push(+Math.max(3, 9 + 3.2*km + 4*ML.gauss(r)).toFixed(1)); } return {xs, ys}; }
ML_SIMS['what-is-ml'] = {
  title:'Write the rule, or learn it', engine:'train',
  controls:[
    {k:'perkm', type:'range', label:'Your rule: minutes per km', min:1, max:6, step:.5, def:2},
    {k:'base', type:'range', label:'Your rule: minutes to set off', min:0, max:20, step:1, def:5},
    {k:'n', type:'seg', label:'Past deliveries it learns from', opts:[['3', '3'], ['10', '10'], ['40', '40']], def:10},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:3},
  ],
  run(p){ p = Object.assign({}, p, {n:+p.n});
    const D = mlDeliveries(p.n, p.seed), T = mlDeliveries(30, p.seed + 100), steps = [];
    const fit = ML.leastSquares(D.xs, D.ys), yours = {w:p.perkm, b:p.base};
    const err = (m, S)=> ML.mae(S.ys, ML.predictLine(m.w, m.b, S.xs));
    const yTrain = err(yours, D), lTrain = err(fit, D), yTest = err(yours, T), lTest = err(fit, T);
    steps.push({note:`A bakery kept the distance and the time of its last ${p.n} deliveries. The question: how long will the <b>next</b> delivery take?`, why:'Every machine learning project starts the same way: examples where the answer is already known.',
      view:{D, show:[]}, metrics:[['Past deliveries', p.n]]});
    steps.push({note:`The old way: a person writes the rule. Yours says <b>${mlNum(p.base)} minutes plus ${mlNum(p.perkm)} per km</b>. On the past deliveries it is off by ${mlNum(yTrain, 1)} minutes on average.`,
      why:'Hand-written rules work when a person knows the answer already. Often nobody does, or the rule has thousands of parts.',
      view:{D, show:['you']}, calc:[`rule: minutes = ${p.base} + ${p.perkm} × km`, `average miss on the ${p.n} examples = ${mlNum(yTrain, 2)} min`], metrics:[['Your rule', mlLineTxt(yours.w, yours.b)], ['Average miss', mlNum(yTrain, 1) + ' min']]});
    steps.push({note:`The machine learning way: give the computer the examples and let it <b>find</b> the rule that misses them least. It finds ${mlNum(fit.b, 1)} minutes plus ${mlNum(fit.w, 2)} per km.`,
      why:'Nobody typed those two numbers. They came out of the data, by the same least-squares sum the Maths track used.',
      view:{D, show:['you', 'fit']}, calc:[`learned: minutes = ${mlNum(fit.b, 2)} + ${mlNum(fit.w, 2)} × km`, `average miss on the ${p.n} examples = ${mlNum(lTrain, 2)} min`], metrics:[['Learned rule', mlLineTxt(fit.w, fit.b)], ['Average miss', mlNum(lTrain, 1) + ' min', 'ok']]});
    steps.push({note:`The real test is deliveries neither rule has seen. 30 new ones arrive (hollow dots). Your rule misses by <b>${mlNum(yTest, 1)}</b> minutes on average; the learned rule by <b>${mlNum(lTest, 1)}</b>.`,
      why:'A rule is only useful if it works on new cases. Measuring on fresh examples is how every model is judged.',
      view:{D, T, show:['you', 'fit']}, calc:[`your rule on 30 new deliveries: ${mlNum(yTest, 2)} min`, `learned rule on 30 new deliveries: ${mlNum(lTest, 2)} min`],
      metrics:[['Your rule, new deliveries', mlNum(yTest, 1) + ' min', yTest > lTest ? 'bad' : 'ok'], ['Learned rule, new deliveries', mlNum(lTest, 1) + ' min', lTest <= yTest ? 'ok' : 'bad']]});
    steps.push({note: p.n===3 ? `With only 3 examples the learned rule is a guess too: it follows the quirks of those few deliveries. Try 40.` : lTest <= yTest ? `Learning from ${p.n} examples beat the hand-written rule on new deliveries. That is machine learning: <b>examples in, rule out</b>.` : `Your rule did better this time. Good hand-made rules can beat a model trained on too little data.`,
      why:'More examples usually mean a better learned rule, because one odd delivery matters less.',
      view:{D, T, show:['you', 'fit']}, metrics:[['Examples', p.n], ['Learned rule, new deliveries', mlNum(lTest, 1) + ' min']],
      deep:'Here the "rule" is a straight line with two numbers. Later lessons learn rules with thousands or billions of numbers, but the deal is the same: examples in, numbers out, judged on new cases.'});
    return {steps};
  },
  draw(v, p){
    const P = mlPlot({W:600, H:400, x:[0, 12.5], y:[0, 60], clip:true});
    let g = P.axes({nx:6, ny:6, xl:'distance (km)', yl:'minutes'});
    const fit = ML.leastSquares(v.D.xs, v.D.ys);
    if(v.show.includes('you')) g += P.line('you', 0, p.base, 12.5, p.base + 12.5*p.perkm, 'ml-fit b');
    g += v.show.includes('fit') ? P.line('fit', 0, fit.b, 12.5, fit.b + 12.5*fit.w, 'ml-fit a') : P.line('fit', 0, p.base, 12.5, p.base + 12.5*p.perkm, 'ml-fit a ml-hide');
    if(v.T) v.T.xs.forEach((x, i)=> g += P.dot('t' + i, x, v.T.ys[i], 'ml-pt t', 4.5));
    v.D.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.D.ys[i], 'ml-pt k', 6));
    return mlStage([[P.svg(g, 'Deliveries: distance and time') + mlLegend([['b line', 'Your rule'], ['a line', 'Learned rule'], ['k', 'Past delivery'], ['t', 'New delivery']]), 1]]);
  },
};

/* ---------- 2. Features and labels: the columns a model reads, and the one it predicts ---------- */
export const ML_FL_HOUSES = [  /* invented houses: rooms, floor area m², age in years, km to the centre, price in thousands */
  [2, 55, 42, 6.5, 168], [3, 78, 15, 3.0, 262], [4, 105, 30, 8.0, 281], [3, 70, 60, 1.5, 251], [5, 140, 8, 9.5, 389],
  [1, 38, 25, 2.0, 149], [4, 96, 5, 4.5, 339], [2, 62, 70, 12.0, 151], [3, 88, 20, 6.0, 271], [6, 165, 45, 11.0, 398],
];
export const ML_FL_FEAT = [['rooms', 'Rooms', ''], ['area', 'Floor area', 'm²'], ['age', 'Age', 'years'], ['dist', 'Distance to centre', 'km']];
ML_SIMS['features-and-labels'] = {
  title:'Columns in, one column out', engine:'train',
  controls:[{k:'f', type:'seg', label:'Feature to plot', opts:ML_FL_FEAT.map(f=> [f[0], f[1]]), def:'area'}],
  run(p){
    const j = ML_FL_FEAT.findIndex(f=> f[0]===p.f), name = ML_FL_FEAT[j][1].toLowerCase(), xs = ML_FL_HOUSES.map(h=> h[j]), ys = ML_FL_HOUSES.map(h=> h[4]), steps = [];
    const r = ML.corr(xs, ys), fit = ML.leastSquares(xs, ys), m = ML.mae(ys, ML.predictLine(fit.w, fit.b, xs));
    const all = ML.linearFit(ML_FL_HOUSES.map(h=> h.slice(0, 4)), ys), mAll = ML.mae(ys, ML.linearPredict(all, ML_FL_HOUSES.map(h=> h.slice(0, 4))));
    const each = ML_FL_FEAT.map((_, k)=> Math.abs(ML.corr(ML_FL_HOUSES.map(h=> h[k]), ys))), top = ML_FL_FEAT[each.indexOf(Math.max(...each))][1].toLowerCase();
    steps.push({note:'Ten houses that sold. Each <b>row</b> is one example. The first four columns describe the house; the last one is what it sold for.', why:'Data for machine learning is almost always a table like this.', view:{j, stage:0}});
    steps.push({note:'The columns a model reads are the <b>features</b>. The column it must predict is the <b>label</b> (here, the price).', why:'Choosing the label is choosing the question. Choosing the features is choosing what the model is allowed to look at.', view:{j, stage:1}, metrics:[['Features', 4], ['Label', 'price']]});
    steps.push({note:`Take one feature, ${name}, and plot every house: ${name} across, price up.`, view:{j, stage:2}, calc:[`points: ${xs.slice(0, 4).map((x, i)=> `(${x}, ${ys[i]})`).join(', ')}, …`]});
    steps.push({note:`The best straight line through them. ${name[0].toUpperCase() + name.slice(1)} alone predicts price with an average miss of <b>${mlNum(m, 1)}</b> thousand. Their correlation is ${mlNum(r, 2)}.`,
      why: Math.abs(r) > .8 ? 'A strong link: the points hug the line, so this feature carries a lot of the answer.' : Math.abs(r) > .4 ? 'Some link, but the points scatter: this feature tells only part of the story.' : 'Almost no straight-line link: on its own this feature barely helps.',
      view:{j, stage:3}, calc:[`best line: price = ${mlNum(fit.b, 1)} + ${mlNum(fit.w, 2)} × ${name}`, `correlation r = ${mlNum(r, 3)}`, `average miss = ${mlNum(m, 2)} thousand`], metrics:[['Correlation', mlNum(r, 2)], ['Average miss', mlNum(m, 1) + 'k']]});
    steps.push({note:`Use all four features together and the average miss drops to <b>${mlNum(mAll, 1)}</b> thousand. The strongest single feature here is ${top}.`,
      why:'Each feature explains a different part of the price, so a model that reads them all does better than any one alone.',
      view:{j, stage:4}, calc:[`price ≈ ${mlNum(all.b, 1)} ${all.w.map((w, k)=> `${w < 0 ? '−' : '+'} ${mlNum(Math.abs(w), 2)}×${ML_FL_FEAT[k][0]}`).join(' ')}`, `average miss = ${mlNum(mAll, 2)} thousand`],
      metrics:[['One feature', mlNum(m, 1) + 'k'], ['All four', mlNum(mAll, 1) + 'k', 'ok']],
      deep:'Ten houses is far too few to trust four weights; the miss here is measured on the same houses the model learned from. The Train and test lesson shows why that flatters it.'});
    return {steps};
  },
  draw(v){
    const head = ML_FL_FEAT.map(f=> f[1] + (f[2] ? ` (${f[2]})` : '')).concat(['Price (k)']);
    const tab = `<table class="ml-tab"><thead><tr>${head.map((h, c)=> `<th class="${c===4 && v.stage >= 1 ? 'lab' : c < 4 && v.stage >= 1 ? (c===v.j && v.stage >= 2 ? 'on' : 'ft') : ''}">${mlE(h)}</th>`).join('')}</tr></thead><tbody>${ML_FL_HOUSES.map((h, i)=> `<tr class="${i===0 && v.stage===0 ? 'on' : ''}">${h.map((x, c)=> `<td class="${c===4 && v.stage >= 1 ? 'lab' : c===v.j && v.stage >= 2 ? 'on' : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const xs = ML_FL_HOUSES.map(h=> h[v.j]), ys = ML_FL_HOUSES.map(h=> h[4]), lo = Math.min(...xs), hi = Math.max(...xs), pad = (hi - lo)*.08;
    const P = mlPlot({W:440, H:360, x:[Math.max(0, lo - pad), hi + pad], y:[100, 420], clip:true});
    let g = P.axes({nx:5, ny:4, xl: v.stage < 2 ? '' : ML_FL_FEAT[v.j][1].toLowerCase(), yl:'price (k)', nox: v.stage < 2});
    if(v.stage >= 3){ const f = ML.leastSquares(xs, ys); g += P.line('fit', P.x0, f.b + f.w*P.x0, P.x1, f.b + f.w*P.x1, 'ml-fit a'); }
    /* before a feature is chosen, every house sits on the price axis as its label; then each slides out to its feature value */
    xs.forEach((x, i)=> g += P.dot('h' + i, v.stage < 2 ? P.x0 : x, ys[i], 'ml-pt' + (v.stage < 2 ? ' b' : ''), 6));
    return mlStage([[tab, 1, 'ml-pane-html'], [P.svg(g, 'One feature against the price'), 1]]);
  },
};

/* ---------- 3. Supervised learning: learn from labelled examples, then label a new one ---------- */
/* invented fruit: size in cm and yellowness 0 to 10. Apples are bigger and redder, lemons smaller and yellower */
export const ML_FRUIT = {names:['apple', 'lemon', 'plum'], centres:[[7.6, 3], [6, 7.6], [4.6, 2.4]]};
ML_SIMS['supervised-learning'] = {
  title:'Learning from labelled examples', engine:'train',
  controls:[
    {k:'size', type:'range', label:'New fruit: size (cm)', min:3, max:10, step:.5, def:6.5},
    {k:'yel', type:'range', label:'New fruit: yellowness', min:0, max:10, step:.5, def:5},
    {k:'n', type:'seg', label:'Labelled examples per fruit', opts:[['3', '3'], ['8', '8'], ['20', '20']], def:8},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:2},
  ],
  run(p){ p = Object.assign({}, p, {n:+p.n});
    const D = ML.blobs(ML_FRUIT.centres.slice(0, 2), p.n, 1.3, p.seed), q = [p.size, p.yel], k = 3, R = ML.knn(D.X, D.y, q, k), steps = [];
    const T = ML.blobs(ML_FRUIT.centres.slice(0, 2), 50, 1.3, p.seed + 50), acc = ML.accuracy(T.y, T.X.map(x=> ML.knn(D.X, D.y, x, k).label));
    const nm = ML_FRUIT.names, v0 = R.votes[0] || 0, v1 = R.votes[1] || 0;
    steps.push({note:`${p.n*2} fruits that a person has already <b>labelled</b>: ${p.n} apples and ${p.n} lemons, each measured for size and yellowness.`, why:'"Supervised" means every training example comes with the right answer, like a worked example in a textbook.', view:{D, q:null}, metrics:[['Labelled examples', p.n*2]]});
    steps.push({note:`A new fruit arrives with <b>no label</b>: ${mlNum(p.size)} cm, yellowness ${mlNum(p.yel)}. Is it an apple or a lemon?`, view:{D, q}});
    steps.push({note:'The simplest learner: measure how far the new fruit is from every labelled one.', why:'Similar things sit close together on the plot, so distance stands in for "how alike".', view:{D, q, lines:'all'}, calc:R.nbrs.slice(0, 3).map(o=> `distance to a ${nm[D.y[o.i]]} at (${D.X[o.i].join(', ')}) = ${mlNum(o.d, 2)}`)});
    steps.push({note:`The ${k} nearest examples vote: ${v0} ${v0===1 ? 'apple' : 'apples'}, ${v1} ${v1===1 ? 'lemon' : 'lemons'}. The new fruit is labelled <b>${nm[R.label]}</b>.`,
      why:'This is k-nearest neighbours with k = 3. The model is just the stored examples and a rule for using them.',
      view:{D, q, lines:'near', label:R.label}, calc:R.nbrs.map(o=> `${mlNum(o.d, 2)} away: ${nm[D.y[o.i]]}`), metrics:[['Votes for apple', v0], ['Votes for lemon', v1], ['Prediction', nm[R.label]]]});
    steps.push({note:`How good is it? On 100 more labelled fruits it never saw, it is right <b>${mlPctS(acc, 0)}</b> of the time.`, why:'Supervised models are judged by checking their answers on labelled examples kept back from training.',
      view:{D, q, lines:'near', label:R.label, T}, calc:[`correct on ${Math.round(acc*100)} of 100 new fruits`], metrics:[['Accuracy on new fruit', mlPctS(acc, 0), 'ok']],
      deep:'Spam filters, medical scans, price predictions and speech recognition are all supervised learning: the hard part is collecting enough correct labels.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:560, H:420, x:[2, 10.5], y:[-.5, 10.5]});
    let g = P.axes({nx:8, ny:5, xl:'size (cm)', yl:'yellowness'});
    if(v.T) v.T.X.forEach((x, i)=> g += P.dot('t' + i, x[0], x[1], 'ml-pt t ' + ML_CL[v.T.y[i]], 3.5));
    if(v.q && v.lines){ const R = ML.knn(v.D.X, v.D.y, v.q, 3), near = new Set(R.nbrs.map(o=> o.i));
      v.D.X.forEach((x, i)=>{ if(v.lines==='all' || near.has(i)) g += P.line('d' + i, v.q[0], v.q[1], x[0], x[1], 'ml-link' + (near.has(i) ? ' on' : '')); }); }
    v.D.X.forEach((x, i)=> g += P.dot('p' + i, x[0], x[1], 'ml-pt ' + ML_CL[v.D.y[i]], 6));
    if(v.q) g += P.dot('q', v.q[0], v.q[1], 'ml-pt q' + (v.label!=null ? ' ' + ML_CL[v.label] : ''), 10) + P.text('ql', v.q[0], v.q[1] + .75, v.label!=null ? ML_FRUIT.names[v.label] : '?', 'ml-lab');
    return mlStage([[P.svg(g, 'Labelled fruit and a new one') + mlLegend([['a', 'apple'], ['b', 'lemon'], ['q', 'new fruit']]), 1]]);
  },
};

/* ---------- 4. Unsupervised learning: no labels, find the groups ---------- */
ML_SIMS['unsupervised-learning'] = {
  title:'Finding groups nobody named', engine:'train',
  controls:[
    {k:'k', type:'seg', label:'Groups to look for', opts:[['2', '2'], ['3', '3'], ['4', '4']], def:3},
    {k:'start', type:'range', label:'Starting guess (seed)', min:1, max:8, def:1},
  ],
  run(p){ p = Object.assign({}, p, {k:+p.k});
    const D = ML.blobs(ML_FRUIT.centres, 12, .7, 4), H0 = ML.kmeans(D.X, p.k, p.start), steps = [];
    /* the computer's group numbers are arbitrary; colour each group like the real kind most of its fruits turn out to be (an unused colour if that kind is taken) */
    const last = H0[H0.length - 1], col = [], used = new Set();
    Array.from({length:p.k}, (_, j)=> j).map(j=>{ const c = [0, 0, 0]; D.y.forEach((t, i)=>{ if(last.a[i]===j) c[t]++; }); return {j, c}; }).sort((a, b)=> Math.max(...b.c) - Math.max(...a.c))
      .forEach(({j, c})=>{ const t = c.indexOf(Math.max(...c)); col[j] = used.has(t) ? [0, 1, 2, 3].find(x=> !used.has(x)) : t; used.add(col[j]); });
    const H = H0.map(h=> ({...h, a:h.a.map(j=> col[j]), cc:col}));
    steps.push({note:'36 fruits, measured but <b>never labelled</b>. Nobody has told the computer what kinds there are.', why:'Unsupervised learning looks for structure in data that has no answers attached. Labels are expensive; raw data is cheap.', view:{D, h:null}});
    H.forEach((h, i)=>{
      const first = i===0, last = i===H.length - 1;
      const note = first ? `Ask for ${p.k} groups. Drop ${p.k} centres on ${p.k} of the fruits, then give every fruit the colour of its <b>nearest centre</b>.`
        : h.kind==='move' ? `Round ${h.it + 1}: move each centre to the <b>middle</b> of its fruits. Total squared distance to the centres: ${mlNum(h.inertia, 2)}.`
        : last ? `Round ${h.it + 1}: no fruit changes group, so the groups have settled after ${h.it} ${h.it===1 ? 'move' : 'moves'}.` : `Round ${h.it + 1}: recolour every fruit by its nearest centre. Total squared distance: ${mlNum(h.inertia, 2)}.`;
      steps.push({note, why: first ? 'This is k-means, the classic clustering method. It repeats two moves until nothing changes.' : i===1 ? 'A centre sitting in the middle of its group is closer, on average, to every fruit in it.' : '',
        view:{D, h}, calc:h.C.map((c, j)=> `centre ${j + 1}: (${mlNum(c[0], 2)}, ${mlNum(c[1], 2)}), ${h.a.filter(a=> a===h.cc[j]).length} fruits`), metrics:[['Round', h.it + 1], ['Squared distance', mlNum(h.inertia, 2)]]});
    });
    const fin = H[H.length - 1], pure = ML.sum(fin.cc.map(q=>{ const c = [0, 0, 0]; D.y.forEach((t, i)=>{ if(fin.a[i]===q) c[t]++; }); return Math.max(...c); }))/D.X.length;
    steps.push({note:`Reveal the real kinds (the ring around each fruit). ${mlPctS(pure, 0)} of fruits sit in a group whose most common kind is their own.`,
      why: p.k===3 ? (pure > .9 ? 'The groups match the real apples, lemons and plums, found without a single label.' : 'This start got stuck: two centres began inside the same real group. k-means only finds the nearest good answer, so real tools run it from several starts and keep the one with the lowest squared distance.') : p.k===2 ? 'Ask for too few groups and two real kinds get merged.' : 'Ask for too many and a real kind gets split in two. k-means cannot tell you the right number on its own.',
      view:{D, h:fin, reveal:true}, calc:[`purity = ${Math.round(pure*D.X.length)} of ${D.X.length} fruits`], metrics:[['Groups', p.k], ['Purity', mlPctS(pure, 0), p.k===3 ? 'ok' : '']],
      deep:'Shops cluster customers, banks cluster transactions to spot odd ones, and biologists cluster cells. The Algorithms track covers k-means and other clustering methods in depth.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:560, H:420, x:[2, 10.5], y:[-.5, 10.5]});
    let g = P.axes({nx:8, ny:5, xl:'size (cm)', yl:'yellowness'});
    v.D.X.forEach((x, i)=> g += (v.reveal ? P.dot('r' + i, x[0], x[1], 'ml-ring ' + ML_CL[v.D.y[i]], 10) : '') + P.dot('p' + i, x[0], x[1], 'ml-pt' + (v.h ? ' ' + ML_CL[v.h.a[i]] : ''), 6));
    if(v.h) v.h.C.forEach((c, j)=> g += P.dot('c' + j, c[0], c[1], 'ml-cen ' + ML_CL[v.h.cc[j]], 11) + P.text('cl' + j, c[0], c[1] - .2, '+', 'ml-cen-t'));
    return mlStage([[P.svg(g, 'Unlabelled fruit and the groups found') + (v.reveal ? mlLegend([['ring a', 'really an apple'], ['ring b', 'really a lemon'], ['ring c', 'really a plum']]) : ''), 1]]);
  },
};

/* ---------- 5. Regression or classification: a number, or a category ---------- */
export function mlStudents(seed){ const r = ML.rng(seed), xs = [], ys = []; for(let i = 0; i < 24; i++){ const h = +(.5 + 9.5*(i + r())/24).toFixed(1); xs.push(h); ys.push(Math.round(Math.max(0, Math.min(100, 14 + 7.2*h + 11*ML.gauss(r))))); } return {xs, ys}; }
ML_SIMS['regression-vs-classification'] = {
  title:'How much, or which one?', engine:'train',
  controls:[
    {k:'task', type:'seg', label:'Question', opts:[['reg', 'What score? (regression)'], ['cls', 'Pass or fail? (classification)']], def:'reg'},
    {k:'h', type:'range', label:'New student: hours studied', min:0, max:10, step:.5, def:4},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:5},
  ],
  run(p){
    const S = mlStudents(p.seed), steps = [], pass = S.ys.map(y=> +(y >= 50));
    steps.push({note:'24 students: hours of revision across, exam score up. Two different questions can be asked of the same data.', view:{S, mode:'pts'}, metrics:[['Students', 24]]});
    if(p.task==='reg'){
      const f = ML.leastSquares(S.xs, S.ys), y = f.w*p.h + f.b, m = ML.mae(S.ys, ML.predictLine(f.w, f.b, S.xs));
      steps.push({note:'<b>Regression</b> predicts a number on a scale. The model is a line through the scores.', why:'Any answer between 0 and 100 is possible, so the output must be a number, not a choice.', view:{S, mode:'line'}, calc:[`score = ${mlNum(f.b, 2)} + ${mlNum(f.w, 2)} × hours`]});
      steps.push({note:`For a student who revised ${mlNum(p.h)} hours the line says a score of <b>${mlNum(Math.max(0, Math.min(100, y)), 1)}</b>.`, view:{S, mode:'line', h:p.h, y}, calc:[`${mlNum(f.b, 2)} + ${mlNum(f.w, 2)} × ${p.h} = ${mlNum(y, 2)}`], metrics:[['Predicted score', mlNum(Math.max(0, Math.min(100, y)), 1)]]});
      steps.push({note:`It is judged by <b>how far off</b> it is: on these students, ${mlNum(m, 1)} marks on average.`, why:'Regression models are scored with distances: mean absolute error, mean squared error.', view:{S, mode:'line', h:p.h, y, res:true}, metrics:[['Average miss', mlNum(m, 1) + ' marks']],
        deep:'House prices, delivery times, temperatures and sales next week are regression problems.'});
    } else {
      const X = S.xs.map(h=> [h]), H = ML.logisticGD(X, pass, [0], 0, .3, 3000), fin = H[H.length - 1], pr = ML.sigmoid(fin.w[0]*p.h + fin.b), cut = -fin.b/fin.w[0];
      steps.push({note:`<b>Classification</b> predicts a category. Mark 50 is a pass, so every student becomes pass (1) or fail (0): ${ML.sum(pass)} passed.`, why:'The exact score no longer matters, only which side of 50 it fell on.', view:{S, mode:'01'}, calc:[`pass = 1 if score ≥ 50, else 0`]});
      steps.push({note:'The model is an S-shaped curve: the <b>chance</b> of passing for each number of hours. It was trained with logistic regression.', why:'A straight line would predict chances below 0 and above 1. The S-curve stays between them.', view:{S, mode:'s', w:fin.w[0], b:fin.b, cut},
        calc:[`chance = 1 ÷ (1 + e^−(${mlNum(fin.w[0], 3)} × hours ${fin.b < 0 ? '−' : '+'} ${mlNum(Math.abs(fin.b), 3)}))`, `50% chance at ${mlNum(cut, 2)} hours`]});
      steps.push({note:`For ${mlNum(p.h)} hours: a ${mlPctS(pr, 0)} chance of passing, so the answer is <b>${pr >= .5 ? 'pass' : 'fail'}</b>.`, view:{S, mode:'s', w:fin.w[0], b:fin.b, cut, h:p.h, pr}, metrics:[['Chance of passing', mlPctS(pr, 0)], ['Answer', pr >= .5 ? 'pass' : 'fail']]});
      steps.push({note:`It is judged by <b>how often it is right</b>: ${mlPctS(fin.acc, 0)} of these students.`, why:'Classification models are scored by counting right and wrong answers (and by which kinds of wrong).', view:{S, mode:'s', w:fin.w[0], b:fin.b, cut, h:p.h, pr}, metrics:[['Accuracy', mlPctS(fin.acc, 0)]],
        deep:'Spam or not, which digit, which disease, which animal in the photo: classification. With more than two categories the model gives one chance per category.'});
    }
    return {steps};
  },
  draw(v){
    const bin = v.mode==='01' || v.mode==='s', P = mlPlot({W:600, H:400, x:[0, 10.5], y: bin ? [-.15, 1.15] : [0, 105], clip:true});
    let g = P.axes({nx:10, ny: bin ? 2 : 5, xl:'hours studied', yl: bin ? 'pass (1) or fail (0)' : 'score'});
    if(v.mode==='line'){ const f = ML.leastSquares(v.S.xs, v.S.ys); if(v.res) v.S.xs.forEach((x, i)=> g += P.line('r' + i, x, v.S.ys[i], x, f.w*x + f.b, 'ml-res bad')); g += P.line('fit', 0, f.b, 10.5, f.b + 10.5*f.w, 'ml-fit a'); if(v.h!=null) g += P.line('hx', v.h, 0, v.h, v.y, 'ml-mark b') + P.dot('hy', v.h, v.y, 'ml-pt a', 8); }
    if(v.mode==='s'){ g += P.line('cut', v.cut, -.15, v.cut, 1.15, 'ml-mark b') + P.curve(x=> ML.sigmoid(v.w*x + v.b), 'sc', 'ml-curve a'); if(v.h!=null) g += P.dot('hy', v.h, v.pr, 'ml-pt a', 8); }
    v.S.xs.forEach((x, i)=>{ const y = bin ? +(v.S.ys[i] >= 50) : v.S.ys[i]; g += P.dot('p' + i, x, y, 'ml-pt' + (bin ? ' ' + ML_CL[y ? 1 : 0] : ''), 6); });
    return mlStage([[P.svg(g, 'Hours studied and exam results') + (bin ? mlLegend([['a', 'fail'], ['b', 'pass']]) : ''), 1]]);
  },
};

/* ---------- 6. The training loop: predict, measure, find the slope, nudge, repeat ---------- */
export const ML_LOOP = ['Predict', 'Measure the loss', 'Find the gradient', 'Update the weights'];
ML_SIMS['training-loop'] = {
  title:'The loop every model trains with', engine:'train',
  controls:[
    {k:'rate', type:'seg', label:'Learning rate', opts:[['0.02', '0.02'], ['0.05', '0.05']], def:'0.05'},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:4},
  ],
  run(p){
    const D = ML.lineData(10, 2, 1, 1, p.seed, 0, 5), rate = +p.rate, H = ML.fitLine(D.xs, D.ys, 0, 0, rate, 300), steps = [];
    steps.push({note:'The model: a line y = w·x + b. It starts knowing nothing, w = 0 and b = 0, so it predicts 0 for everything.', why:'Every model, from this line to a chatbot, starts with arbitrary numbers and improves them in the same loop.', view:{D, h:H[0], st:-1}, metrics:[['w', 0], ['b', 0]]});
    for(let i = 0; i < 3; i++){ const h = H[i], nx = H[i + 1], pr = ML.predictLine(h.w, h.b, D.xs);
      steps.push({note:`Round ${i + 1}, <b>predict</b>: run every example through the model.`, view:{D, h, st:0, round:i + 1}, calc:[`x = ${D.xs[0]} → ${mlNum(h.w, 3)} × ${D.xs[0]} + ${mlNum(h.b, 3)} = ${mlNum(pr[0], 3)} (real ${D.ys[0]})`, '… and the same for all 10 points']});
      steps.push({note:`Round ${i + 1}, <b>measure</b>: compare with the real answers. Mean squared error = ${mlNum(h.loss, 3)}.`, why: i===0 ? 'The loss turns "how wrong" into one number the loop can push down.' : '', view:{D, h, st:1, round:i + 1, res:true}, calc:[`loss = mean of (real − predicted)² = ${mlNum(h.loss, 4)}`], metrics:[['Loss', mlNum(h.loss, 3)]]});
      steps.push({note:`Round ${i + 1}, <b>find the gradient</b>: which way should w and b move to lower the loss? ∂loss/∂w = ${mlNum(h.gw, 3)}, ∂loss/∂b = ${mlNum(h.gb, 3)}.`, why: i===0 ? 'Negative slopes mean "increase this number to lower the loss".' : '', view:{D, h, st:2, round:i + 1, res:true}, calc:[`∂loss/∂w = ${mlNum(h.gw, 4)}`, `∂loss/∂b = ${mlNum(h.gb, 4)}`]});
      steps.push({note:`Round ${i + 1}, <b>update</b>: step each weight against its gradient. The line moves to y = ${mlNum(nx.w, 3)}x + ${mlNum(nx.b, 3)}.`, view:{D, h:nx, st:3, round:i + 1}, calc:[`w ← ${mlNum(h.w, 3)} − ${rate} × ${mlNum(h.gw, 3)} = ${mlNum(nx.w, 3)}`, `b ← ${mlNum(h.b, 3)} − ${rate} × ${mlNum(h.gb, 3)} = ${mlNum(nx.b, 3)}`], metrics:[['w', mlNum(nx.w, 3)], ['b', mlNum(nx.b, 3)], ['Loss before', mlNum(h.loss, 3)]]});
    }
    const best = ML.leastSquares(D.xs, D.ys), bestL = ML.mse(D.ys, ML.predictLine(best.w, best.b, D.xs));
    [10, 50, 300].forEach(i=>{ const h = H[i]; steps.push({note:`Round ${i}: ${mlLineTxt(h.w, h.b, 3)}, loss ${mlNum(h.loss, 3)}.${i===300 ? ` The best possible loss is ${mlNum(bestL, 3)}.` : ''}`,
      why: i===10 ? 'The same four moves, again and again. Nothing else happens during training.' : i===300 ? 'Training stops when the loss stops improving, or when the budget of rounds runs out.' : '',
      view:{D, h, st:3, round:i}, metrics:[['Round', i], ['Loss', mlNum(h.loss, 3)], ['Best possible', mlNum(bestL, 3)]],
      deep: i===300 ? 'Deep learning libraries run exactly this loop: model(x), loss(), loss.backward(), optimizer.step(). The Deep learning track builds it up for neural networks.' : ''}); });
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:480, H:380, x:[0, 5.5], y:[-1, 14], clip:true});
    let g = P.axes({nx:5, ny:5, xl:'x', yl:'y'}); const pr = ML.predictLine(v.h.w, v.h.b, v.D.xs);
    if(v.res) v.D.xs.forEach((x, i)=> g += P.line('r' + i, x, v.D.ys[i], x, pr[i], 'ml-res bad'));
    g += P.line('fit', 0, v.h.b, 5.5, v.h.w*5.5 + v.h.b, 'ml-fit a');
    v.D.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.D.ys[i], 'ml-pt', 6) + (v.st===0 ? P.dot('q' + i, x, pr[i], 'ml-pt a', 4) : ''));
    /* the loop: four stations on a ring, and a token that travels round it */
    const R = 104, cx = 130, cy = 140, at = k => [cx + R*Math.sin(k*Math.PI/2), cy - R*Math.cos(k*Math.PI/2)];
    let ring = `<circle class="ml-loop" cx="${cx}" cy="${cy}" r="${R}"/>`;
    ML_LOOP.forEach((t, k)=>{ const [x, y] = at(k); ring += `<circle class="ml-node${k===v.st ? ' on' : ''}" cx="${x}" cy="${y}" r="13"/><text class="ml-lab" x="${x}" y="${k===2 ? y + 34 : k===0 ? y - 22 : y + 5}" text-anchor="${k===1 ? 'start' : k===3 ? 'end' : 'middle'}" dx="${k===1 ? 20 : k===3 ? -20 : 0}">${t}</text>`; });
    if(v.st >= 0){ const [x, y] = at(v.st); ring += `<circle data-k="tok" class="ml-tok" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7"/>`; }
    ring += `<text data-k="rn" class="ml-loop-t" x="${cx}" y="${cy + 8}" text-anchor="middle">${v.round ? 'round ' + v.round : 'start'}</text>`;
    return mlStage([[P.svg(g, 'The data and the model'), 1.3], [`<svg class="ml-svg" viewBox="-95 0 450 290" role="img" aria-label="The training loop">${ring}</svg>`, 1]]);
  },
};

/* ---------- 7. Linear regression: the best line, from the data's own boxes ---------- */
ML_SIMS['linear-regression'] = {
  title:'The best straight line, worked out exactly', engine:'train',
  controls:[
    {k:'noise', type:'range', label:'Noise in the data', min:0, max:3, step:.5, def:1},
    {k:'n', type:'seg', label:'Points', opts:[['6', '6'], ['12', '12'], ['24', '24']], def:12},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:1},
  ],
  run(p){ p = Object.assign({}, p, {n:+p.n});
    const D = ML.lineData(p.n, 1.5, 2, p.noise, p.seed, 0, 8), mx = ML.mean(D.xs), my = ML.mean(D.ys), steps = [];
    const sxy = ML.sum(D.xs.map((x, i)=> (x - mx)*(D.ys[i] - my))), sxx = ML.sum(D.xs.map(x=> (x - mx)**2)), w = sxy/sxx, b = my - w*mx;
    const pos = D.xs.filter((x, i)=> (x - mx)*(D.ys[i] - my) > 0).length, mse = ML.mse(D.ys, ML.predictLine(w, b, D.xs));
    steps.push({note:`${p.n} points made from y = 1.5x + 2 plus noise of size ${mlNum(p.noise)}. Which straight line fits them best?`, why:'Linear regression is the first model most people learn, and it is still used everywhere because it is fast and easy to explain.', view:{D, st:0}});
    steps.push({note:`Find the <b>middle</b> of the data: the average x is ${mlNum(mx, 2)} and the average y is ${mlNum(my, 2)}. The best line always passes through this point.`, view:{D, st:1, mx, my}, calc:[`x̄ = ${mlNum(mx, 4)}`, `ȳ = ${mlNum(my, 4)}`]});
    steps.push({note:`Draw a box from the middle to every point. Up-right or down-left boxes (green, ${pos} of them) say "x and y rise together"; the others (red) say the opposite.`,
      why:'Add the green areas and subtract the red ones: the total says how strongly y climbs with x.', view:{D, st:2, mx, my}, calc:[`Σ (x − x̄)(y − ȳ) = ${mlNum(sxy, 3)}`]});
    steps.push({note:`Divide by how spread out x is (the sum of squared x distances, ${mlNum(sxx, 2)}). The slope is <b>${mlNum(sxy, 2)} ÷ ${mlNum(sxx, 2)} = ${mlNum(w, 3)}</b>.`,
      view:{D, st:3, mx, my}, calc:[`slope w = Σ (x − x̄)(y − ȳ) ÷ Σ (x − x̄)² = ${mlNum(sxy, 3)} ÷ ${mlNum(sxx, 3)} = ${mlNum(w, 4)}`]});
    steps.push({note:`Pass a line with that slope through the middle point: ${mlLineTxt(w, b, 3)}. Its mean squared error is <b>${mlNum(mse, 3)}</b>, and no other straight line does better.`,
      why: p.noise===0 ? 'With no noise the points sit exactly on y = 1.5x + 2, and the formula recovers it exactly.' : 'Noise moves the answer a little away from the true 1.5 and 2. More points pull it back.',
      view:{D, st:4, mx, my, w, b}, calc:[`b = ȳ − w·x̄ = ${mlNum(my, 3)} − ${mlNum(w, 3)} × ${mlNum(mx, 3)} = ${mlNum(b, 4)}`, `mean squared error = ${mlNum(mse, 4)}`],
      metrics:[['Slope', mlNum(w, 3)], ['Intercept', mlNum(b, 3)], ['True line', 'y = 1.5x + 2'], ['MSE', mlNum(mse, 3)]],
      deep:'scikit-learn\'s LinearRegression gives exactly these numbers (Learners Room tests it). With many features the same idea becomes the "normal equations", solved with matrices.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:620, H:420, x:[-.5, 8.5], y:[-3, 19], clip:true});
    let g = P.axes({nx:8, ny:5, xl:'x', yl:'y'});
    if(v.st >= 2) v.D.xs.forEach((x, i)=>{ const y = v.D.ys[i], s = (x - v.mx)*(y - v.my) > 0, x0 = P.X(Math.min(x, v.mx)), y0 = P.Y(Math.max(y, v.my));
      g += `<rect data-k="bx${i}" class="ml-box ${s ? 'pos' : 'neg'}${v.st >= 4 ? ' dim' : ''}" x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${Math.abs(P.X(x) - P.X(v.mx)).toFixed(1)}" height="${Math.abs(P.Y(y) - P.Y(v.my)).toFixed(1)}"/>`; });
    if(v.st >= 1) g += P.line('mx', v.mx, -3, v.mx, 19, 'ml-mark b') + P.line('my', -.5, v.my, 8.5, v.my, 'ml-mark b');
    if(v.st >= 4) g += P.line('fit', -.5, v.b - .5*v.w, 8.5, v.b + 8.5*v.w, 'ml-fit a');
    v.D.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.D.ys[i], 'ml-pt', 6));
    if(v.st >= 1) g += P.dot('m', v.mx, v.my, 'ml-star', 8);
    return mlStage([[P.svg(g, 'Points, their boxes and the best line') + (v.st >= 2 ? mlLegend([['bx-pos', 'rise together'], ['bx-neg', 'move opposite']]) : ''), 1]]);
  },
};

/* ---------- 8. The learning rate: four learners on the same slope ---------- */
export const ML_LR_RATES = [.01, .05, .15, .2];
ML_SIMS['learning-rate'] = {
  title:'Four step sizes, one valley', engine:'train',
  controls:[
    {k:'w0', type:'range', label:'Starting weight', min:-2, max:6, step:.5, def:-1.5},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:2},
  ],
  run(p){
    /* a line through the origin, y ≈ w·x: the loss is a parabola in w, so every learner can be drawn on one curve */
    const D = ML.lineData(10, 2, 0, .8, p.seed, 0, 4), a = ML.mean(D.xs.map(x=> x*x)), ws = ML.sum(D.xs.map((x, i)=> x*D.ys[i]))/ML.sum(D.xs.map(x=> x*x));
    const L = w => ML.mse(D.ys, D.xs.map(x=> w*x)), g = w => 2*a*(w - ws), steps = [];
    const runs = ML_LR_RATES.map(r=>{ const out = [p.w0]; let w = p.w0; for(let i = 0; i < 40; i++){ w -= r*g(w); out.push(w); } return out; });
    const f = ML_LR_RATES.map(r=> 1 - 2*a*r), lim = 1/a;
    [0, 1, 2, 3, 5, 8, 12, 20, 40].forEach((i, k)=>{
      const ws_ = runs.map(R=> R[i]);
      const note = k===0 ? `Four learners start at the same weight, w = ${mlNum(p.w0)}. Each uses a different learning rate: ${ML_LR_RATES.join(', ')}. The valley is the loss; its floor is the best weight, ${mlNum(ws, 3)}.`
        : k===1 ? 'One step each. The tiny rate barely moves. The biggest rates jump right across the floor.'
        : i===40 ? `After 40 steps: rate ${ML_LR_RATES[0]} is still on the way (${mlNum(ws_[0], 3)}), ${ML_LR_RATES[1]} and ${ML_LR_RATES[2]} reached the floor, and ${ML_LR_RATES[3]} is at ${mlNum(ws_[3], 2)}: ${Math.abs(f[3]) > 1 ? 'it has <b>diverged</b>' : 'still bouncing'}.`
        : `Step ${i}: the four learners are at w = ${ws_.map(w=> Math.abs(w) > 1e3 ? 'far off' : mlNum(w, 2)).join(', ')}.`;
      steps.push({note, why: k===0 ? 'Each step multiplies the distance to the floor by (1 − 2·a·rate), where a is the steepness of this valley. That one number decides everything.' : k===2 ? 'A factor between 0 and 1: creeps in from one side. Between −1 and 0: zig-zags in. Beyond −1: every jump is longer than the last.' : '',
        view:{D, ws, a, runs, i}, calc: ML_LR_RATES.map((r, j)=> `rate ${r}: distance × (1 − 2 × ${mlNum(a, 3)} × ${r}) = × ${mlNum(f[j], 3)} → w = ${mlNum(ws_[j], 3)}`),
        metrics: ML_LR_RATES.map((r, j)=> [`Loss, rate ${r}`, mlNum(L(ws_[j]), 3), Math.abs(f[j]) > 1 && i > 0 ? 'bad' : '']),
        deep: i===40 ? `For this valley any rate below 1 ÷ a = ${mlNum(lim, 3)} converges, and ${mlNum(lim/2, 3)} reaches the floor in a single step. Real losses have millions of directions with different steepness, so the rate must suit the steepest one.` : ''});
    });
    return {steps};
  },
  draw(v){
    const L = w => ML.mse(v.D.ys, v.D.xs.map(x=> w*x)), P = mlPlot({W:620, H:400, x:[-3, 7], y:[0, Math.max(L(-3), L(7))*1.02], clip:true});
    let g = P.axes({nx:10, ny:4, xl:'weight w', yl:'loss'}) + P.curve(L, 'val', 'ml-curve');
    g += `<circle class="ml-star" cx="${P.X(v.ws).toFixed(1)}" cy="${P.Y(L(v.ws)).toFixed(1)}" r="6"/>`;
    v.runs.forEach((R, j)=>{ const cl = w => Math.max(-3, Math.min(7, w)), w = cl(R[v.i]);
      if(v.i > 0){ const w1 = cl(R[v.i - 1]); g += `<path data-k="hop${j}" class="ml-hop ${ML_CL[j]}" d="M${P.X(w1).toFixed(1)} ${P.Y(Math.min(L(w1), P.y1)).toFixed(1)}Q${P.X((w + w1)/2).toFixed(1)} ${(P.Y(Math.min(Math.max(L(w), L(w1)), P.y1)) - 40).toFixed(1)} ${P.X(w).toFixed(1)} ${P.Y(Math.min(L(w), P.y1)).toFixed(1)}"/>`; }
      g += P.dot('b' + j, w, Math.min(L(w), P.y1), 'ml-pt ' + ML_CL[j], 8 - j*.6); });
    return mlStage([[P.svg(g, 'Four learners on one loss valley') + mlLegend(ML_LR_RATES.map((r, j)=> [ML_CL[j], 'rate ' + r])), 1]]);
  },
};

/* ---------- 9. Batch size: all the data per step, or a few examples at a time ---------- */
ML_SIMS['batch-size'] = {
  title:'All at once, or a few at a time', engine:'train',
  controls:[
    {k:'batch', type:'seg', label:'Examples per update', opts:[['24', 'All 24 (batch)'], ['6', '6 (mini-batch)'], ['1', '1 (stochastic)']], def:6},
    {k:'seed', type:'range', label:'Shuffle order (seed)', min:1, max:8, def:1},
  ],
  run(p){ p = Object.assign({}, p, {batch:+p.batch});
    const D = ML.lineData(24, 3, 2, 1.2, 7, 0, 5), rate = .03, E = 10, H = ML.lineSGD(D.xs, D.ys, -1, 8, rate, E, p.batch, p.seed), per = 24/p.batch, steps = [];
    const best = ML.leastSquares(D.xs, D.ys), bestL = ML.mse(D.ys, ML.predictLine(best.w, best.b, D.xs));
    const at = e => H[Math.min(H.length - 1, e*per)];
    steps.push({note:`24 points and a bad first line. The learning rate is ${rate} for every batch size, and we train for ${E} <b>epochs</b> (passes through all the data).`, why:'An update can use every example, a small batch, or a single one. The choice changes how often and how smoothly the model learns.', view:{D, H, u:0, best, per}, metrics:[['Updates per epoch', per]]});
    steps.push({note: p.batch===24 ? 'Each update averages the gradient over <b>all 24</b> points: one careful step per epoch.' : p.batch===1 ? 'Each update uses <b>one</b> point: 24 quick, noisy steps per epoch.' : `Each update uses a <b>batch of ${p.batch}</b> shuffled points: ${per} steps per epoch.`,
      why: p.batch===24 ? 'The gradient is exact, but the model waits for the whole dataset before it moves.' : 'A small batch gives a rough estimate of the gradient, but cheaply, so the model moves much more often.',
      view:{D, H, u:Math.min(H.length - 1, per), best, per}, calc: H[1].batch ? [`batch 1 uses points ${H[1].batch.slice(0, 8).map(i=> i + 1).join(', ')}${H[1].batch.length > 8 ? ', …' : ''}`] : []});
    [1, 2, 5, 10].forEach(e=>{ const h = at(e); steps.push({note:`After epoch ${e}: ${h.u} ${h.u===1 ? 'update' : 'updates'}, loss ${mlNum(h.loss, 3)}.${e===10 ? ` The best possible is ${mlNum(bestL, 3)}.` : ''}`,
      why: e===2 ? (p.batch===1 ? 'The path wobbles: each single point pulls the line its own way.' : p.batch===24 ? 'Smooth but slow: only one step per pass through the data.' : 'A middle road: fairly smooth, and several steps per pass.') : e===10 ? (p.batch===24 ? 'Ten exact steps are not enough. Small batches would be much further along for the same amount of work.' : 'Small batches went further for the same work, but they never settle perfectly still: each step still carries the noise of its batch.') : '',
      view:{D, H, u:h.u, best, per}, metrics:[['Epochs', e], ['Updates', h.u], ['Loss', mlNum(h.loss, 3)], ['Best possible', mlNum(bestL, 3)]],
      deep: e===10 ? 'Real training almost always uses mini-batches (often 32 to 1,024 examples): the work fits a GPU well and the slight noise can even help escape poor spots.' : ''}); });
    return {steps};
  },
  draw(v){
    const h = v.H[v.u], P = mlPlot({W:460, H:380, x:[0, 5.5], y:[-4, 22], clip:true});
    let g = P.axes({nx:5, ny:5, xl:'x', yl:'y'}) + P.line('fit', 0, h.b, 5.5, h.w*5.5 + h.b, 'ml-fit a');
    const inB = new Set(h.batch || []); v.D.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.D.ys[i], 'ml-pt' + (inB.has(i) && h.batch.length < 24 ? ' b' : ''), 5.5));
    const Q = mlPlot({W:360, H:250, x:[-2, 6], y:[-3, 10], pad:[16, 12, 30, 36]});
    const S = {f:(w, b)=> Math.log1p(ML.mse(v.D.ys, ML.predictLine(w, b, v.D.xs)))};
    let q = mlHeat(Q, S, 'bowl', 24) + Q.axes({nx:4, ny:4, xl:'slope w', yl:'height b'}) + `<circle class="ml-star" cx="${Q.X(v.best.w).toFixed(1)}" cy="${Q.Y(v.best.b).toFixed(1)}" r="5"/>`;
    q += `<path class="ml-path" d="M${v.H.slice(0, v.u + 1).map(x=> Q.X(x.w).toFixed(1) + ' ' + Q.Y(x.b).toFixed(1)).join('L')}"/>` + Q.dot('wb', h.w, h.b, 'ml-pt a', 6);
    return mlStage([[P.svg(g, 'The data and the line'), 1.3], [`<div class="ml-stack"><p class="ml-cap">The path across the loss bowl</p>${Q.svg(q, 'Loss bowl')}</div>`, 1]]);
  },
};
