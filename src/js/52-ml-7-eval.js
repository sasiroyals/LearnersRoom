/* 52-ml-7-eval.js: simulations for the "Is the model any good?" track, part 1 (judging a classifier). The model is a
   real Gaussian naive Bayes fraud detector (52-ml-0b-algo.js) trained on seeded payments; every metric comes from
   52-ml-0c-eval.js, which tests/ml/check_ml.py compares with scikit-learn. */

/* Payments: two features (how unusual the amount is, how far from home), a fixed number of frauds placed at random.
   sep sets how differently frauds behave, so it sets how hard the detection is. */
import { ML } from './52-ml-0-engine.js';
import { ML_SIMS, mlNum, mlPctS, mlPlot, mlStage } from './52-ml-1-kit.js';
import { mlLegend } from './52-ml-3-how.js';
export function mlPayments(n, nFraud, sep, seed){ const r = ML.rng(seed), order = ML.shuffle(n, seed + 7), fraud = new Set(order.slice(0, nFraud)), X = [], y = [];
  for(let i = 0; i < n; i++){ const f = fraud.has(i); X.push([+(ML.gauss(r) + (f ? sep : 0)).toFixed(3), +(ML.gauss(r) + (f ? .9*sep : 0)).toFixed(3)]); y.push(+f); }
  return {X, y}; }
/* train on one set, score a fresh one: s[i] = the model's chance that test payment i is fraud */
export const ML_DET = {};
export function mlDetector(share=.1, sep=1.8, seed=1, n=200){ const key = [share, sep, seed, n].join(); if(ML_DET[key]) return ML_DET[key];
  const tr = mlPayments(600, Math.round(600*share), sep, seed), te = mlPayments(n, Math.round(n*share), sep, seed + 100), m = ML.nbFit(tr.X, tr.y);
  return ML_DET[key] = {tr, te, m, s:te.X.map(x=> +ML.nbProba(m, x)[1].toFixed(6))}; }
export const mlR = (c, k)=> ({acc:'accuracy', prec:'precision', rec:'recall', f1:'F1'})[k];
export const mlCnt = c => `${c.tp} caught · ${c.fn} missed · ${c.fp} false alarms · ${c.tn} correctly passed`;

/* the score strip: every test payment placed by its score, frauds on the lower lane; flagged ones are solid */
export function mlStrip(D, t, o={}){
  const P = mlPlot({W:o.W || 640, H:o.H || 230, x:[0, 1], y:[-.6, 2.1], pad:[14, 16, 34, 70]});
  let g = P.axes({nx:10, noy:true, xl:'the model\'s fraud score'});
  g += P.text('ln', -.01, 1.42, 'normal', 'ml-lab a', 'end') + P.text('lf', -.01, .12, 'fraud', 'ml-lab b', 'end');
  D.s.forEach((s, i)=>{ const f = D.te.y[i], jit = ((i*37) % 17)/17*.8, on = t!=null && s >= t;
    g += P.dot('p' + i, s, (f ? 0 : 1.3) + jit - .4 + .2, 'ml-pt ' + (f ? 'b' : 'a') + (t!=null && !on ? ' dim' : ''), f ? 5.5 : 4); });
  if(t!=null){ g += P.line('thr', t, -.6, t, 2.1, 'ml-mark k') + P.text('thrl', t, 1.98, `threshold ${mlNum(t, 2)}`, 'ml-lab', t > .8 ? 'end' : 'start'); }
  return P.svg(g, 'Every test payment by its fraud score');
}

/* a 2 × 2 confusion matrix as a small table; on = the cell to light */
export const mlConf = (c, on)=> `<table class="ml-tab ml-conf"><tr><th></th><th>flagged fraud</th><th>passed as normal</th></tr>
  <tr><th>really fraud</th><td class="${on==='tp' ? 'on' : ''} good" data-num data-k="ctp">${c.tp}</td><td class="${on==='fn' ? 'on' : ''} bad" data-num data-k="cfn">${c.fn}</td></tr>
  <tr><th>really normal</th><td class="${on==='fp' ? 'on' : ''} bad" data-num data-k="cfp">${c.fp}</td><td class="${on==='tn' ? 'on' : ''} good" data-num data-k="ctn">${c.tn}</td></tr></table>`;

/* ---------- 1. The accuracy paradox ---------- */
ML_SIMS['accuracy-paradox'] = {
  title:'Highly accurate, and useless', engine:'train',
  controls:[{k:'share', type:'seg', label:'Share of payments that are fraud', opts:[['0.01', '1%'], ['0.05', '5%'], ['0.2', '20%'], ['0.5', '50%']], def:'0.05'}],
  run(p){
    const share = +p.share, D = mlDetector(share, 1.8, 1), y = D.te.y, n = y.length, nf = ML.sum(y), steps = [];
    const lazy = y.map(()=> 0), real = ML.threshold(D.s, .5), cl = ML.confusion(y, lazy), cr = ML.confusion(y, real), rl = ML.rates(cl), rr = ML.rates(cr);
    steps.push({note:`200 test payments. <b>${nf}</b> of them ${nf===1 ? 'is' : 'are'} fraud (violet). We want a model that catches fraud.`, view:{y, show:0}, metrics:[['Payments', n], ['Frauds', nf]]});
    steps.push({note:`A lazy "model" that says <b>normal</b> every time. It scores <b>${mlPctS(rl.acc, 1)}</b> accuracy and catches ${cl.tp} of the ${nf} frauds.`,
      why:'When one class is rare, always guessing the common one is right almost every time. Accuracy rewards it anyway.', view:{y, pred:lazy, show:1},
      calc:[`accuracy = right ÷ all = ${cl.tn + cl.tp} ÷ ${n} = ${mlNum(rl.acc, 3)}`, `frauds caught = ${cl.tp} of ${nf}`], metrics:[['Accuracy', mlPctS(rl.acc, 1)], ['Frauds caught', `${cl.tp} of ${nf}`, 'bad']]});
    steps.push({note:`A real model, trained on 600 other payments, flags anything it scores 50% or more. Accuracy ${mlPctS(rr.acc, 1)}, and it catches <b>${cr.tp} of ${nf}</b> frauds.`,
      why: cr.tp===0 ? 'With so few frauds to learn from, the real model never scores one at 50% either: same accuracy, nothing caught.' : rr.acc < rl.acc ? 'The useful model has the LOWER accuracy: its few false alarms cost more accuracy than the lazy model loses by missing every fraud.' : rr.acc - rl.acc < .03 ? 'Accuracy barely separates a useless model from a useful one.' : 'With this many frauds, accuracy does tell the two apart.',
      view:{y, pred:real, show:2}, calc:[`accuracy = ${cr.tn + cr.tp} ÷ ${n} = ${mlNum(rr.acc, 3)}`, mlCnt(cr)], metrics:[['Accuracy', mlPctS(rr.acc, 1)], ['Frauds caught', `${cr.tp} of ${nf}`, cr.tp ? 'ok' : 'bad']]});
    steps.push({note:`Accuracy: lazy ${mlPctS(rl.acc, 1)}, real ${mlPctS(rr.acc, 1)}. Share of frauds caught (recall): lazy ${mlPctS(rl.rec, 0)}, real <b>${mlPctS(rr.rec, 0)}</b>.`,
      why:'For rare events, count the cases you care about: how many were caught, and how many alarms were false. The next lessons give those counts names.',
      view:{y, pred:real, show:3, cmp:[rl, rr]}, metrics:[['Lazy accuracy', mlPctS(rl.acc, 1)], ['Real accuracy', mlPctS(rr.acc, 1)], ['Real recall', mlPctS(rr.rec, 0), rr.rec ? 'ok' : 'bad']],
      deep:'This is why fraud, disease screening and fault detection are judged with recall, precision, F1 or a cost, never accuracy alone. Balanced accuracy (the average of each class\'s accuracy) is another fix: here the lazy model scores exactly 50% on it.'});
    return {steps};
  },
  draw(v){
    const cols = 20, s = 26, P = mlPlot({W:20*s + 20, H:10*s + 20, x:[0, 20*s + 20], y:[10*s + 20, 0], pad:[0, 0, 0, 0]});
    let g = '';
    v.y.forEach((f, i)=>{ const x = 10 + (i % cols)*s + s/2, yy = 10 + Math.floor(i/cols)*s + s/2, fl = v.pred && v.pred[i];
      g += `<rect data-k="c${i}" class="ml-waf ${f ? 'b' : 'a'}${v.show >= 1 && !fl ? ' pass' : ''}" x="${x - 10}" y="${yy - 10}" width="20" height="20" rx="4"/>`;
      if(fl) g += `<circle data-k="f${i}" class="ml-ring k" cx="${x}" cy="${yy}" r="12.5"/>`; });
    const svg = P.svg(g, 'Each square is one payment') + mlLegend([['a', 'normal'], ['b', 'fraud']].concat(v.show >= 1 ? [['ring k', 'flagged as fraud']] : []));
    if(!v.cmp) return mlStage([[svg, 1]]);
    const B = mlPlot({W:300, H:260, x:[-.5, 3.5], y:[0, 1], pad:[16, 10, 40, 40]}); let b = B.axes({nox:true, ny:4});
    [[v.cmp[0].acc, 'k', 0], [v.cmp[1].acc, 'k', 1], [v.cmp[0].rec, 'b', 2], [v.cmp[1].rec, 'b', 3]].forEach(([h, c, i])=>{ b += `<rect data-k="cb${i}" class="ml-bar on ${c}" x="${(B.X(i) - 26).toFixed(1)}" y="${B.Y(h).toFixed(1)}" width="52" height="${(B.Y(0) - B.Y(h)).toFixed(1)}"/>`; });
    b += ['lazy', 'real', 'lazy', 'real'].map((t, i)=> `<text class="ml-tick" x="${B.X(i).toFixed(1)}" y="${B.b + 16}" text-anchor="middle">${t}</text>`).join('') + `<text class="ml-lab" x="${B.X(.5).toFixed(1)}" y="${B.b + 34}" text-anchor="middle">accuracy</text><text class="ml-lab b" x="${B.X(2.5).toFixed(1)}" y="${B.b + 34}" text-anchor="middle">frauds caught</text>`;
    return mlStage([[svg, 1.6], [B.svg(b, 'Accuracy against frauds caught'), 1]]);
  },
};

/* ---------- 2. The confusion matrix: four boxes ---------- */
ML_SIMS['confusion-matrix'] = {
  title:'Sort every answer into four boxes', engine:'train',
  controls:[{k:'t', type:'seg', label:'Flag when the score is at least', opts:[['0.2', '0.2'], ['0.5', '0.5'], ['0.8', '0.8']], def:'0.5'}, {k:'seed', type:'range', label:'Data (seed)', min:1, max:8, def:1}],
  run(p){
    const t = +p.t, D = mlDetector(.1, 1.8, p.seed, 120), y = D.te.y, pred = ML.threshold(D.s, t), c = ML.confusion(y, pred), steps = [];
    steps.push({note:`120 test payments; ${ML.sum(y)} are fraud. The model flags a payment when its fraud score is at least ${p.t}.`, view:{D, pred, box:0}});
    const boxes = [['tp', `<b>True positives: ${c.tp}</b>. Fraud, and flagged. These are the catches.`, 'Positive means "flagged as the class we hunt". True means the flag was right.'],
      ['fn', `<b>False negatives: ${c.fn}</b>. Fraud that slipped through as normal.`, 'Missed cases. In medicine: a sick patient sent home.'],
      ['fp', `<b>False positives: ${c.fp}</b>. Normal payments flagged as fraud.`, 'False alarms. Each one annoys a real customer.'],
      ['tn', `<b>True negatives: ${c.tn}</b>. Normal, and passed.`, 'The quiet majority. Accuracy is (TP + TN) ÷ all, so these swamp it.']];
    boxes.forEach(([k, note, why], i)=> steps.push({note, why, view:{D, pred, box:i + 1, on:k, c}, metrics:[['True positives', c.tp], ['False negatives', c.fn], ['False positives', c.fp], ['True negatives', c.tn]].slice(0, i + 1)}));
    const r = ML.rates(c);
    steps.push({note:`Every metric is built from these four numbers. With threshold ${p.t}: accuracy ${mlPctS(r.acc, 1)}, ${c.tp} of ${c.tp + c.fn} frauds caught, ${c.fp} false ${c.fp===1 ? 'alarm' : 'alarms'}.`,
      why: t <= .2 ? 'A low threshold flags a lot: few misses, many false alarms.' : t >= .8 ? 'A high threshold flags little: few false alarms, more misses.' : 'Moving the threshold trades one kind of mistake for the other.',
      view:{D, pred, box:5, c}, calc:[`accuracy = (${c.tp} + ${c.tn}) ÷ 120 = ${mlNum(r.acc, 3)}`, mlCnt(c)], metrics:[['Caught', c.tp, 'ok'], ['Missed', c.fn, c.fn ? 'bad' : ''], ['False alarms', c.fp, c.fp ? 'bad' : ''], ['Accuracy', mlPctS(r.acc, 1)]],
      deep:'scikit-learn\'s confusion_matrix prints the same counts with true classes as rows (negative class first). With more than two classes the matrix grows to one row and column per class, and its off-diagonal cells show which classes get confused with which.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:680, H:380, x:[0, 680], y:[380, 0], pad:[0, 0, 0, 0]}), S = mlPlot({W:680, H:380, x:[-3.2, 4.6], y:[-3, 4.4], pad:[20, 400, 36, 34]});
    const cell = {tp:[360, 50], fn:[520, 50], fp:[360, 210], tn:[520, 210]}, fill = {tp:0, fn:0, fp:0, tn:0};
    let g = S.axes({nx:4, ny:4, xl:'unusual amount', yl:'distance from home'});
    Object.entries(cell).forEach(([k, [x, y]])=>{ g += `<rect class="ml-cbox ${k}${v.on===k ? ' on' : ''}" x="${x}" y="${y}" width="150" height="150" rx="10"/>`; });
    g += `<text class="ml-lab" x="435" y="38" text-anchor="middle">flagged fraud</text><text class="ml-lab" x="595" y="38" text-anchor="middle">passed</text>
      <text class="ml-lab b" x="352" y="130" text-anchor="end">fraud</text><text class="ml-lab a" x="352" y="290" text-anchor="end">normal</text>`;
    if(v.box && v.c) [['tp', 'TP'], ['fn', 'FN'], ['fp', 'FP'], ['tn', 'TN']].forEach(([k, t], i)=>{ if(i < v.box) g += `<text class="ml-node-t" x="${cell[k][0] + 8}" y="${cell[k][1] + 18}">${t} ${v.c[k]}</text>`; });
    const order = ['tp', 'fn', 'fp', 'tn'];
    v.D.te.X.forEach((x, i)=>{ const f = v.D.te.y[i], p = v.pred[i], k = f ? (p ? 'tp' : 'fn') : (p ? 'fp' : 'tn'), placed = v.box && order.indexOf(k) < v.box;
      let cx, cy; if(placed){ const j = fill[k]++, [bx, by] = cell[k]; cx = bx + 12 + (j % 12)*11.5; cy = by + 30 + Math.floor(j/12)*11; } else { cx = S.X(x[0]); cy = S.Y(x[1]); }
      g += `<circle data-k="p${i}" class="ml-pt ${f ? 'b' : 'a'}${p ? ' flag' : ''}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${placed ? 4.2 : f ? 5.5 : 4.2}"/>`; });
    return mlStage([[P.svg(g, 'Payments sorted into the confusion matrix') + mlLegend([['a', 'really normal'], ['b', 'really fraud'], ['flag', 'flagged by the model']]), 1]]);
  },
};

/* ---------- 3. Precision and recall ---------- */
ML_SIMS['precision-recall'] = {
  title:'Two questions about every alarm', engine:'train',
  controls:[{k:'t', type:'range', label:'Threshold', min:.05, max:.95, step:.05, def:.5}],
  run(p){
    const t = +(+p.t).toFixed(2), D = mlDetector(.1, 1.8, 2), y = D.te.y, c = ML.confusion(y, ML.threshold(D.s, t)), r = ML.rates(c), steps = [];
    const sweep = [.1, .3, .5, .7, .9].map(u=> ({u, r:ML.rates(ML.confusion(y, ML.threshold(D.s, u)))}));
    steps.push({note:`200 test payments placed by the model's fraud score. Frauds (violet, lower lane) mostly score high, but not all.`, view:{D, t:null}});
    steps.push({note:`Flag everything scoring at least ${mlNum(t, 2)}: ${c.tp + c.fp} alarms.`, view:{D, t, c}, calc:[mlCnt(c)]});
    steps.push({note:`<b>Precision</b> = of the alarms, the share that were fraud: ${c.tp} ÷ ${c.tp + c.fp} = <b>${mlPctS(r.prec, 0)}</b>.`,
      why:'High precision: when it raises an alarm, you can trust it.', view:{D, t, c, on:'prec'}, calc:[`precision = TP ÷ (TP + FP) = ${c.tp} ÷ (${c.tp} + ${c.fp}) = ${mlNum(r.prec, 3)}`], metrics:[['Precision', mlPctS(r.prec, 0)]]});
    steps.push({note:`<b>Recall</b> = of the frauds, the share that were caught: ${c.tp} ÷ ${c.tp + c.fn} = <b>${mlPctS(r.rec, 0)}</b>.`,
      why:'High recall: few frauds get through.', view:{D, t, c, on:'rec'}, calc:[`recall = TP ÷ (TP + FN) = ${c.tp} ÷ (${c.tp} + ${c.fn}) = ${mlNum(r.rec, 3)}`], metrics:[['Precision', mlPctS(r.prec, 0)], ['Recall', mlPctS(r.rec, 0)]]});
    steps.push({note:'Slide the threshold and the two pull against each other: a lower threshold catches more fraud (recall up) but raises more false alarms (precision down).',
      why:'You cannot max both with one model. Which one matters more depends on what a miss and a false alarm cost.', view:{D, t, c, on:'both', sweep},
      calc:sweep.map(o=> `threshold ${o.u}: precision ${mlPctS(o.r.prec, 0)}, recall ${mlPctS(o.r.rec, 0)}`), metrics:[['Threshold', mlNum(t, 2)], ['Precision', mlPctS(r.prec, 0)], ['Recall', mlPctS(r.rec, 0)]],
      deep:'Recall is also called sensitivity or the true positive rate. Precision is the positive predictive value. In search: precision is how many results are relevant, recall is how many relevant documents were found.'});
    return {steps};
  },
  draw(v){
    let side = '';
    if(v.c){ const r = ML.rates(v.c), bar = (k, lab, val, tone)=> `<div class="ml-meter${v.on===k || v.on==='both' ? ' on' : ''}"><span>${lab}</span><i style="--w:${(100*val).toFixed(1)}%" class="${tone}"></i><b data-num data-k="m${k}">${mlPctS(val, 0)}</b></div>`;
      side = mlConf(v.c, v.on==='prec' ? 'fp' : v.on==='rec' ? 'fn' : '') + `<div class="ml-meters">${bar('prec', 'precision', r.prec, 'a') + bar('rec', 'recall', r.rec, 'b')}</div>`; }
    return mlStage(side ? [[mlStrip(v.D, v.t), 1], [`<div class="ml-pr-side">${side}</div>`, 1, 'ml-pane-html']] : [[mlStrip(v.D, v.t), 1]], 'col');
  },
};

/* ---------- 4. F1: one number that punishes lopsided models ---------- */
export const ML_F1_MODELS = [['all', 'Flag everything'], ['none', 'Flag nothing'], ['half', 'Real model, threshold 0.5'], ['best', 'Real model, best threshold']];
ML_SIMS['f1-score'] = {
  title:'One score that needs both', engine:'train',
  controls:[{k:'m', type:'seg', label:'Model', opts:ML_F1_MODELS, def:'half'}],
  run(p){
    const D = mlDetector(.1, 1.8, 2), y = D.te.y, ts = Array.from({length:19}, (_, i)=> +(.05 + .05*i).toFixed(2));
    const curve = ts.map(u=> ({u, r:ML.rates(ML.confusion(y, ML.threshold(D.s, u)))})), best = curve.reduce((a, b)=> b.r.f1 > a.r.f1 ? b : a);
    const pred = p.m==='all' ? y.map(()=> 1) : p.m==='none' ? y.map(()=> 0) : ML.threshold(D.s, p.m==='best' ? best.u : .5), c = ML.confusion(y, pred), r = ML.rates(c), am = (r.prec + r.rec)/2, name = ML_F1_MODELS.find(o=> o[0]===p.m)[1].toLowerCase(), steps = [];
    steps.push({note:`Model: ${name}. Precision ${mlPctS(r.prec, 0)}, recall ${mlPctS(r.rec, 0)}.`, view:{r, am, show:0}, calc:[mlCnt(c)], metrics:[['Precision', mlPctS(r.prec, 0)], ['Recall', mlPctS(r.rec, 0)]]});
    steps.push({note:`Their plain average is ${mlPctS(am, 1)}.${p.m==='all' ? ' A model that flags every payment looks half good.' : ''}`, why:'An ordinary average lets one excellent number hide a terrible one.', view:{r, am, show:1}, calc:[`(${mlNum(r.prec, 3)} + ${mlNum(r.rec, 3)}) ÷ 2 = ${mlNum(am, 3)}`]});
    steps.push({note:`<b>F1</b> is the harmonic mean: 2 × P × R ÷ (P + R) = <b>${mlNum(r.f1, 3)}</b>. It is only high when both are high.`,
      why: p.m==='none' ? 'It never raises an alarm: recall is 0, precision is counted as 0, and F1 is 0.' : r.f1 < am - .1 ? 'Far below the plain average: F1 is dragged towards the weaker number.' : 'Close to the plain average, because precision and recall are balanced.',
      view:{r, am, show:2}, calc:[`2 × ${mlNum(r.prec, 3)} × ${mlNum(r.rec, 3)} ÷ (${mlNum(r.prec, 3)} + ${mlNum(r.rec, 3)}) = ${mlNum(r.f1, 3)}`], metrics:[['Plain average', mlNum(am, 3)], ['F1', mlNum(r.f1, 3), r.f1 >= .6 ? 'ok' : 'bad']]});
    steps.push({note:`F1 for the real model at every threshold. It peaks at <b>${mlNum(best.r.f1, 3)}</b> with threshold ${best.u}.`,
      why:'Picking the threshold with the best F1 is a common default when misses and false alarms matter about equally.', view:{r, am, show:3, curve, best, m:p.m},
      calc:curve.filter((_, i)=> i % 3===0).map(o=> `threshold ${o.u}: F1 ${mlNum(o.r.f1, 3)}`), metrics:[['Best threshold', best.u], ['Best F1', mlNum(best.r.f1, 3), 'ok']],
      deep:'F-beta weights recall β times as much as precision: F2 for screening where misses are worse, F0.5 where false alarms are worse. For many classes, F1 is averaged per class (macro) or over all decisions (micro).'});
    return {steps};
  },
  draw(v){
    const B = mlPlot({W:360, H:300, x:[-.6, 3.6], y:[0, 1], pad:[18, 10, 40, 40]}); let b = B.axes({nox:true, ny:4});
    const bars = [[v.r.prec, 'precision', 'a'], [v.r.rec, 'recall', 'b'], [v.am, 'average', 'k'], [v.r.f1, 'F1', 'c']].slice(0, 2 + Math.min(2, v.show));
    bars.forEach(([h, t, c], i)=>{ b += `<rect data-k="fb${i}" class="ml-bar on ${c}" x="${(B.X(i) - 28).toFixed(1)}" y="${B.Y(h).toFixed(1)}" width="56" height="${Math.max(1, B.Y(0) - B.Y(h)).toFixed(1)}"/><text class="ml-tick" x="${B.X(i).toFixed(1)}" y="${B.b + 16}" text-anchor="middle">${t}</text><text class="ml-lab" x="${B.X(i).toFixed(1)}" y="${(B.Y(h) - 6).toFixed(1)}" text-anchor="middle">${mlNum(h, 2)}</text>`; });
    const left = B.svg(b, 'Precision, recall and two ways to combine them');
    if(v.show < 3) return mlStage([[left, 1]]);
    const C = mlPlot({W:380, H:300, x:[0, 1], y:[0, 1], pad:[18, 14, 40, 44]}); let g = C.axes({nx:5, ny:4, xl:'threshold', yl:'score'});
    const path = k => 'M' + v.curve.map(o=> C.X(o.u).toFixed(1) + ' ' + C.Y(o.r[k]).toFixed(1)).join('L');
    g += `<path class="ml-curve a thin" d="${path('prec')}"/><path class="ml-curve b thin" d="${path('rec')}"/><path data-k="f1c" class="ml-curve c thick" d="${path('f1')}"/>`;
    g += C.dot('best', v.best.u, v.best.r.f1, 'ml-pt q', 7);
    return mlStage([[left, 1], [C.svg(g, 'F1 at every threshold') + mlLegend([['line a', 'precision'], ['line b', 'recall'], ['line c', 'F1']]), 1.1]]);
  },
};

/* ---------- 5. Choosing the threshold by cost ---------- */
ML_SIMS['decision-threshold'] = {
  title:'Set the threshold by what mistakes cost', engine:'train',
  controls:[{k:'miss', type:'seg', label:'A missed fraud costs as much as … false alarms', opts:[['1', '1'], ['5', '5'], ['20', '20'], ['100', '100']], def:'20'}],
  run(p){
    const k = +p.miss, D = mlDetector(.1, 1.8, 3), y = D.te.y, ts = Array.from({length:99}, (_, i)=> +(.01*(i + 1)).toFixed(2));
    const cost = ts.map(u=>{ const c = ML.confusion(y, ML.threshold(D.s, u)); return {u, c, cost:c.fp + k*c.fn}; }), best = cost.reduce((a, b)=> b.cost < a.cost ? b : a), half = cost[49], steps = [];
    steps.push({note:`The model gives each payment a fraud score. Flagging at 0.5 is only a habit: ${half.c.tp} caught, ${half.c.fn} missed, ${half.c.fp} false alarms.`, view:{D, t:.5}, calc:[mlCnt(half.c)]});
    steps.push({note:`Say one missed fraud costs as much as <b>${k}</b> false ${k===1 ? 'alarm' : 'alarms'}. Cost = false alarms + ${k} × misses. At 0.5 that is ${half.c.fp} + ${k} × ${half.c.fn} = ${half.cost}.`,
      why:'The threshold is a business decision. Training gives scores; the costs of each kind of mistake decide where to cut them.', view:{D, t:.5, cost, show:true}, calc:[`cost(0.5) = ${half.c.fp} + ${k} × ${half.c.fn} = ${half.cost}`]});
    steps.push({note:`Try every threshold from 0.01 to 0.99. The cheapest is <b>${best.u}</b>: cost ${best.cost} (${best.c.tp} caught, ${best.c.fn} missed, ${best.c.fp} false alarms).`,
      why: best.u < .5 ? 'Misses are expensive, so it pays to flag more and accept extra false alarms.' : best.u > .5 ? 'False alarms dominate the cost, so flag only the clearest cases.' : 'Here the habit of 0.5 happens to be right.',
      view:{D, t:best.u, cost, show:true, best}, calc:[`cost(${best.u}) = ${best.c.fp} + ${k} × ${best.c.fn} = ${best.cost}`, `saved against 0.5: ${half.cost - best.cost}`],
      metrics:[['Best threshold', best.u], ['Cost', best.cost, 'ok'], ['Cost at 0.5', half.cost]],
      deep:'Choose the threshold on validation data, not on the test set. If the model\'s scores are well calibrated probabilities, theory gives the answer directly: flag when the chance of fraud exceeds 1 ÷ (1 + cost ratio).'});
    return {steps};
  },
  draw(v){
    const strip = mlStrip(v.D, v.t, {W:640, H:210});
    if(!v.show) return mlStage([[strip, 1]]);
    const top = Math.max(...v.cost.map(o=> o.cost)), C = mlPlot({W:640, H:200, x:[0, 1], y:[0, top*1.08], pad:[16, 16, 34, 70]});
    let g = C.axes({nx:10, ny:3, xl:'threshold', yl:'total cost'}) + `<path data-k="cc" class="ml-curve a" d="M${v.cost.map(o=> C.X(o.u).toFixed(1) + ' ' + C.Y(o.cost).toFixed(1)).join('L')}"/>`;
    g += C.dot('cur', v.t, v.cost.find(o=> o.u===v.t).cost, 'ml-pt q', 7);
    return mlStage([[strip, 1], [C.svg(g, 'Total cost at every threshold'), 1]], 'col');
  },
};

/* ---------- 6. ROC curve and AUC ---------- */
ML_SIMS['roc-auc'] = {
  title:'Every threshold at once', engine:'train',
  controls:[{k:'sep', type:'seg', label:'How differently fraud behaves', opts:[['0.4', 'Barely'], ['1.2', 'Somewhat'], ['2.4', 'Clearly']], def:'1.2'}],
  run(p){
    const sep = +p.sep, D = mlDetector(.1, sep, 4), y = D.te.y, R = ML.roc(y, D.s), auc = ML.rocAuc(y, D.s), ap = ML.averagePrecision(y, D.s), C = ML.prc(y, D.s), steps = [];
    const at = u=>{ const r = ML.rates(ML.confusion(y, ML.threshold(D.s, u))); return {u, tpr:r.rec, fpr:r.fpr}; }, marks = [.6, .3, .1].map(at), n = R.fpr.length, upto = u=> R.thr.filter(t=> t >= u).length;
    steps.push({note:'Each threshold gives one pair: the share of frauds caught (true positive rate) and the share of normal payments falsely flagged (false positive rate).', view:{D, R, upto:1, marks:[]}});
    marks.forEach((m, i)=> steps.push({note:`Threshold ${m.u}: catches ${mlPctS(m.tpr, 0)} of frauds, falsely flags ${mlPctS(m.fpr, 0)} of normal payments.`, view:{D, R, upto:upto(m.u), marks:marks.slice(0, i + 1), t:m.u},
      calc:[`true positive rate = ${mlNum(m.tpr, 3)}`, `false positive rate = ${mlNum(m.fpr, 3)}`]}));
    steps.push({note:`Join the pairs for every threshold: the <b>ROC curve</b>. The area under it (<b>AUC</b>) is ${mlNum(auc, 3)}.`,
      why:'AUC is the chance that a random fraud scores higher than a random normal payment. 0.5 is coin-flipping (the diagonal); 1 is perfect ranking.',
      view:{D, R, upto:n, marks, fill:true}, calc:[`AUC = area under the curve = ${mlNum(auc, 4)}`], metrics:[['AUC', mlNum(auc, 3), auc >= .85 ? 'ok' : auc < .65 ? 'bad' : '']]});
    steps.push({note:`On rare classes also look at precision against recall. Average precision here: <b>${mlNum(ap, 3)}</b>, while a random model would score about ${mlNum(ML.sum(y)/y.length, 2)}.`,
      why:'ROC uses the false positive RATE, which stays small when normal cases vastly outnumber frauds, even if the alarms are mostly wrong. The precision-recall curve shows that cost directly.',
      view:{D, R, upto:n, marks, fill:true, C}, metrics:[['AUC', mlNum(auc, 3)], ['Average precision', mlNum(ap, 3)]],
      deep:'scikit-learn: roc_auc_score and average_precision_score give these numbers (Learners Room tests that they match). AUC compares models without choosing a threshold, but it says nothing about which threshold to deploy.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:360, H:340, x:[0, 1], y:[0, 1], pad:[16, 14, 40, 44]});
    let g = P.axes({nx:4, ny:4, xl:'false positive rate', yl:'true positive rate'}) + P.line('diag', 0, 0, 1, 1, 'ml-mark k');
    const pts = v.R.fpr.map((f, i)=> [f, v.R.tpr[i]]), shown = pts.slice(0, v.upto), path = 'M' + shown.map(([f, t])=> P.X(f).toFixed(1) + ' ' + P.Y(t).toFixed(1)).join('L');
    if(v.fill) g += `<path class="ml-area" d="${path}L${P.X(1).toFixed(1)} ${P.Y(0).toFixed(1)}L${P.X(0).toFixed(1)} ${P.Y(0).toFixed(1)}Z"/>`;
    if(shown.length > 1) g += `<path class="ml-curve a" d="${path}"/>`;
    v.marks.forEach((m, i)=> g += P.dot('m' + i, m.fpr, m.tpr, 'ml-pt q', 6.5) + P.text('ml' + i, m.fpr + .03, m.tpr - .05, String(m.u), 'ml-lab', 'start'));
    const roc = P.svg(g, 'ROC curve');
    if(!v.C) return mlStage([[mlStrip(v.D, v.t, {W:440, H:340}), 1.2], [roc, 1]]);
    const Q = mlPlot({W:360, H:340, x:[0, 1], y:[0, 1], pad:[16, 14, 40, 44]}); let q = Q.axes({nx:4, ny:4, xl:'recall', yl:'precision'});
    q += `<path class="ml-curve b" d="M${v.C.rec.map((r, i)=> Q.X(r).toFixed(1) + ' ' + Q.Y(v.C.prec[i]).toFixed(1)).join('L')}"/>` + Q.line('base', 0, ML.sum(v.D.te.y)/v.D.te.y.length, 1, ML.sum(v.D.te.y)/v.D.te.y.length, 'ml-mark k');
    return mlStage([[roc, 1], [Q.svg(q, 'Precision against recall') + mlLegend([['line b', 'this model'], ['line', 'random model']]), 1]]);
  },
};
