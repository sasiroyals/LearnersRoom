/* 52-ml-9a-play.js: the ML Playground (#/learnml/play). Pick a dataset and a model, change its settings and watch it
   train for real in the browser: the map of its answers, its score on the training points and on new points it never
   saw, and the confusion matrix. Every model comes from the ML engine (52-ml-0*.js), which tests/ml/check_ml.py checks
   against NumPy, SciPy and scikit-learn; the data is seeded, so the same settings always give the same run.

   The model part (mlplData, mlplRun) has no page code, so tests/ml/play.test.cjs can run it in Node. */

/* ---------- data: five seeded two-class datasets, each with three noise levels ---------- */
import { esc } from './00-core.js';
import { lrSteps } from './00a-steps.js';
import { dsReduce } from './20k-kit.js';
import { dbBump } from './39-db-fx.js';
import { ML } from './52-ml-0-engine.js';
import { ML_ENGINES, mlNum, mlPctS, mlPlot, mlStage, mlTween } from './52-ml-1-kit.js';
import { ML_CL, mlLegend, mlRegion } from './52-ml-3-how.js';
import { mlChGoal, mlChJudge } from './52-ml-9b-practice.js';
export const MLPL_SETS = {
  moons:{name:'Moons', box:[-1.7, 2.7, -1.3, 1.8]},
  circles:{name:'Circles', box:[-3.4, 3.4, -3.4, 3.4]},
  blobs:{name:'Two blobs', box:[-3.6, 3.6, -3.6, 3.6]},
  xor:{name:'XOR', box:[-2.6, 2.6, -2.6, 2.6]},
  spiral:{name:'Spirals', box:[-3.8, 3.8, -3.8, 3.8]},
};
export const MLPL_NOISE = {low:0, mid:1, high:2};
export function mlplData(set, n, noise, seed){
  const r = ML.rng(seed), lv = MLPL_NOISE[noise], per = Math.round(n/2), X = [], y = [], r3 = v=> +v.toFixed(3);
  const push = (a, b, c)=>{ X.push([r3(a), r3(b)]); y.push(c); };
  if(set==='moons'){ const D = ML.moons(per, [.1, .25, .4][lv], seed); return {X:D.X, y:D.y}; }
  for(let k = 0; k < 2; k++) for(let i = 0; i < per; i++){
    if(set==='circles'){ const s = [.15, .3, .5][lv], a = 2*Math.PI*r(), d = (k ? 2.3 : 1) + s*ML.gauss(r); push(d*Math.cos(a), d*Math.sin(a), k); }
    else if(set==='blobs'){ const s = [.5, .9, 1.3][lv]; push((k ? 1 : -1) + s*ML.gauss(r), (k ? 1 : -1) + s*ML.gauss(r), k); }
    else if(set==='xor'){ const s = [.3, .5, .75][lv], sx = r() < .5 ? -1 : 1, sy = k ? -sx : sx; push(1.2*sx + s*ML.gauss(r), 1.2*sy + s*ML.gauss(r), k); }
    else { const s = [.1, .2, .35][lv], t = .25 + 2.75*Math.PI*r(), rad = t/(3*Math.PI)*3.3; push(rad*Math.cos(t + k*Math.PI) + s*ML.gauss(r), rad*Math.sin(t + k*Math.PI) + s*ML.gauss(r), k); }
  }
  return {X, y};
}

/* ---------- models: each run is a list of checkpoints; iterative models train towards the next one on demand ---------- */
export const MLPL_MODELS = {
  logistic:{name:'Logistic regression', axis:'gradient steps', ctl:[
    {k:'feat', label:'Features', opts:[['raw', 'x₁, x₂'], ['poly', '+ squares and x₁x₂']], def:'raw'},
    {k:'lr', label:'Learning rate', opts:[['0.1', '0.1'], ['0.5', '0.5'], ['2', '2']], def:'0.5'},
    {k:'steps', label:'Steps', opts:[['50', '50'], ['300', '300'], ['1500', '1,500']], def:'300'}]},
  knn:{name:'k nearest neighbours', axis:null, ctl:[
    {k:'k', label:'Neighbours (k)', opts:[['1', '1'], ['5', '5'], ['15', '15'], ['51', '51']], def:'5'}]},
  tree:{name:'Decision tree', axis:'depth', ctl:[
    {k:'depth', label:'Maximum depth', opts:[['1', '1'], ['3', '3'], ['6', '6'], ['12', '12']], def:'6'}]},
  forest:{name:'Random forest', axis:'trees', ctl:[
    {k:'trees', label:'Trees', opts:[['5', '5'], ['25', '25'], ['75', '75']], def:'25'},
    {k:'depth', label:'Depth of each tree', opts:[['3', '3'], ['6', '6'], ['12', '12']], def:'6'}]},
  svm:{name:'Support vector machine (RBF)', axis:null, ctl:[
    {k:'C', label:'C (penalty for mistakes)', opts:[['0.1', '0.1'], ['1', '1'], ['10', '10'], ['100', '100']], def:'1'},
    {k:'gamma', label:'γ (reach of each point)', opts:[['0.2', '0.2'], ['1', '1'], ['5', '5'], ['25', '25']], def:'1'}]},
  nn:{name:'Neural network', axis:'epochs', ctl:[
    {k:'layers', label:'Hidden layers', opts:[['1', '1'], ['2', '2'], ['3', '3']], def:'2'},
    {k:'width', label:'Neurons per layer', opts:[['2', '2'], ['8', '8'], ['16', '16']], def:'8'},
    {k:'act', label:'Activation', opts:[['tanh', 'tanh'], ['relu', 'ReLU']], def:'tanh'},
    {k:'lr', label:'Learning rate (Adam)', opts:[['0.003', '0.003'], ['0.01', '0.01'], ['0.03', '0.03']], def:'0.01'},
    {k:'epochs', label:'Epochs', opts:[['50', '50'], ['200', '200'], ['500', '500']], def:'200'},
    {k:'drop', label:'Dropout', opts:[['0', 'None'], ['0.3', '30%']], def:'0'}]},
};
export const mlplDefaults = m => Object.fromEntries(MLPL_MODELS[m].ctl.map(c=> [c.k, c.def]));
export const mlplPoly = x => [x[0], x[1], x[0]*x[0], x[1]*x[1], x[0]*x[1]];
export const mlplLogLoss = (y, p)=> ML.mean(y.map((v, i)=>{ const q = Math.min(1 - 1e-12, Math.max(1e-12, p[i])); return -(v*Math.log(q) + (1 - v)*Math.log(1 - q)); }));

/* one run: {cps:[{at, label, prob(x) -> P(class 1)}], ready, advance() trains up to the next checkpoint} */
export function mlplRun(cfg){
  const D = mlplData(cfg.set, cfg.n, cfg.noise, cfg.seed), T = mlplData(cfg.set, 200, cfg.noise, cfg.seed + 7919), s = cfg.s, M = MLPL_MODELS[cfg.model];
  const run = {cfg, D, T, cps:[], total:1, axis:M.axis, done:false, advance(){ run.done = true; }};
  const add = (at, label, prob)=>{ const ptr = D.X.map(prob), pte = T.X.map(prob);
    run.cps.push({at, label, prob, ptr, pte, tr:mlplScore(D.y, ptr), te:mlplScore(T.y, pte)}); };
  if(cfg.model==='logistic'){
    const f = s.feat==='poly' ? mlplPoly : x=> x, FX = D.X.map(f), steps = +s.steps, H = ML.logisticGD(FX, D.y, f([0, 0]).map(()=> 0), 0, +s.lr, steps);
    const at = [...new Set([0, 1, 2, 5, 10, 20, 50, 100, 200, 300, 500, 800, 1000, 1500].filter(v=> v <= steps))];
    at.forEach(i=>{ const h = H[i]; add(i, `step ${i}`, x=> ML.sigmoid(ML.dot(h.w, f(x)) + h.b)); });
    run.total = at.length; run.done = true; run.final = H[steps];
  } else if(cfg.model==='knn'){
    const k = Math.min(+s.k, D.X.length); add(k, `k = ${k}`, x=>{ const R = ML.knn(D.X, D.y, x, k); return (R.votes[1] || 0)/k; }); run.done = true;
  } else if(cfg.model==='tree'){
    const top = +s.depth; for(let d = 1; d <= top; d++){ const Tr = ML.treeFit(D.X, D.y, {depth:d, K:2}); add(d, `depth ${d}`, x=> ML.treePredict(Tr, x)); run.last = Tr; }
    run.total = top; run.done = true;
  } else if(cfg.model==='forest'){
    const nT = +s.trees, F = ML.forestFit(D.X, D.y, nT, +s.depth, cfg.seed), at = [1, 2, 3, 5, 10, 15, 25, 50, 75].filter(v=> v <= nT);
    at.forEach(u=> add(u, `${u} ${u===1 ? 'tree' : 'trees'}`, x=> ML.forestVotes(F, x, u)[1]/u)); run.total = at.length; run.done = true;
  } else if(cfg.model==='svm'){
    const S = ML.svmFit(D.X, D.y, +s.C, 'rbf', +s.gamma); add(1, `${S.sv.length} support vectors`, x=> 1/(1 + Math.exp(-S.f(x)))); run.svm = S; run.done = true;
  } else {
    const sizes = [2, ...new Array(+s.layers).fill(+s.width), 1], epochs = +s.epochs, Y = D.y.map(v=> [v]);
    let net = ML.mlpInit(sizes, {act:s.act, seed:cfg.seed + 11}); const opt = ML.optimiser('adam', +s.lr), r = ML.rng(cfg.seed + 23), dropRng = ML.rng(cfg.seed + 29), bs = 32;
    const at = [0, ...Array.from({length:12}, (_, i)=> Math.round(epochs*(i + 1)/12))]; let e = 0;
    const snap = ep=>{ const nt = ML.deepClone(net); add(ep, `epoch ${ep}`, x=> ML.mlpPredict(nt, [x])[0][0]); };
    const epoch = ()=>{ const order = ML.shuffle(D.X.length, Math.floor(r()*1e9));
      for(let b = 0; b < order.length; b += bs){ const I = order.slice(b, b + bs), F = ML.mlpForward(net, I.map(i=> D.X[i]), {train:true, drop:+s.drop, dropRng}); opt.step(ML.mlpParams(net, ML.mlpBackward(net, F, I.map(i=> Y[i])))); } e++; };
    snap(0); run.total = at.length; run.net = ()=> net;
    run.advance = ()=>{ if(run.done) return; const goal = at[run.cps.length]; while(e < goal) epoch(); snap(goal); if(run.cps.length===at.length) run.done = true; };
  }
  return run;
}
/* accuracy, log loss and the confusion counts of P(class 1) against the labels */
export function mlplScore(y, p){ const pred = p.map(v=> +(v >= .5)), c = ML.confusion(y, pred); return {acc:ML.mean(y.map((v, i)=> +(v===pred[i]))), loss:mlplLogLoss(y, p), c}; }
/* a plain verdict from the two scores */
export function mlplVerdict(tr, te){
  const gap = Math.round((tr - te)*1e6)/1e6;
  if(tr < .8 && te < .8) return {kind:'under', tone:'bad', text:`Underfitting: only ${mlPctS(tr, 0)} on the training points. The model is too simple for this shape, or has not trained enough.`};
  if(gap > .07) return {kind:'over', tone:'bad', text:`Overfitting: ${mlPctS(tr, 0)} on the training points but ${mlPctS(te, 0)} on new ones. It has learned the noise, not just the pattern.`};
  return {kind:'good', tone:'ok', text:`A good fit: ${mlPctS(tr, 0)} on the training points and ${mlPctS(te, 0)} on new ones.`};
}

/* ---------- challenges: goals on the finished run, checked on the sample shown and on a second sample ---------- */
export const MLPL_SAMPLE2 = 101;
export const mlplMetrics = cp => ({te:cp.te.acc, tr:cp.tr.acc, gap:Math.round((cp.tr.acc - cp.te.acc)*1000)/10});
export const mlplMeets = (m, g)=> g.map(([k, op, v])=> op==='>=' ? m[k] >= v - 1e-9 : m[k] <= v + 1e-9);
export const mlplGoalText = ([k, op, v])=> k==='gap' ? `gap ${op==='>=' ? 'at least' : 'at most'} ${v} points` : `${k==='te' ? 'new points' : 'training points'} ${op==='>=' ? 'at least' : 'at most'} ${mlPctS(v, 0)}`;
/* the settings a challenge starts from: the model's defaults, then the challenge's start */
export function mlplChStart(ch){ const model = (ch.start && ch.start.model) || ch.model || ch.models[0], s = mlplDefaults(model);
  Object.entries(ch.start || {}).forEach(([k, v])=>{ if(k!=='model' && k in s) s[k] = String(v); }); return {model, s, n:String(ch.data.n)}; }
/* the second sample, trained to the end in small slices so the page stays responsive; done(metrics) */
export function mlplSecond(cfg, done){ const r = mlplRun({...cfg, seed:MLPL_SAMPLE2}), step = ()=>{ if(r.done) return done(mlplMetrics(r.cps[r.cps.length - 1])); r.advance(); setTimeout(step, 0); }; step(); return r; }

/* ---------- the page ---------- */
export const mlpl = { ch:null, chState:null, set:'moons', noise:'mid', n:'150', seed:1, model:'nn', s:{}, run:null, k:0, timer:0, playing:false, hist:[], bar:null, host:null };
Object.keys(MLPL_MODELS).forEach(m=> mlpl.s[m] = mlplDefaults(m));
export function mlPlayStop(){ clearTimeout(mlpl.timer); mlpl.playing = false; }
export function mlplCfg(){ return {set:mlpl.set, noise:mlpl.noise, n:+mlpl.n, seed:mlpl.seed, model:mlpl.model, s:{...mlpl.s[mlpl.model]}}; }
export function mlPlayRender(host){
  mlpl.host = host; mlPlayStop();
  host.innerHTML = `<div class="ds-ws nq-ws ml-ws ml-play">
    <section class="ds-stage nq-stage ml-stage" aria-label="ML Playground">
      <div class="ds-stage-top"><span class="nq-model" tabindex="0" aria-describedby="mlpl-tip">${esc(ML_ENGINES.train.name)}<span class="nq-model-tip" role="tooltip" id="mlpl-tip">${esc(ML_ENGINES.train.real)}</span></span><span class="ds-inp">Train a model on your choice of data</span><span class="spacer"></span></div>
      <div class="nq-ctls mlpl-ctls"></div>
      <div class="ml-canvas ds-canvas mlpl-canvas"></div>
      <div class="ds-say"><div aria-live="polite"><p class="ds-what ml-what mlpl-what"></p><p class="ds-why ml-why mlpl-why" hidden></p></div></div>
      <div class="ds-ctl"></div>
    </section>
    <aside class="ds-side ml-side" aria-label="The scores">${mlpl.ch ? '<section class="al-panel mlpl-goal" aria-live="polite"></section>' : ''}
      <section class="al-panel"><div class="al-ph"><span>The calculation</span></div><div class="ml-calc mlpl-calc" tabindex="0" aria-label="How the scores are worked out"></div></section>
      <section class="al-panel"><div class="al-ph"><span>Scores</span></div><dl class="ds-ctr nq-met ml-met mlpl-met"></dl></section>
      <section class="al-panel"><div class="al-ph"><span>Your runs</span></div><div class="mlpl-hist"></div></section>
    </aside></div>`;
  mlpl.bar = lrSteps(host.querySelector('.ds-ctl'), {restart:()=> mlplGo(0), back:()=>{ mlPlayStop(); mlplGo(mlpl.k - 1); }, next:()=>{ mlPlayStop(); mlplGo(mlpl.k + 1); },
    play:()=>{ if(mlpl.playing) mlPlayStop(); else mlplPlay(); mlplSync(); }, jump:k=>{ mlPlayStop(); mlplGo(k - 1); },
    name:k=>{ const r = mlpl.run; return r && r.cps[k - 1] ? r.cps[k - 1].label : r && r.axis ? `${r.axis}: not trained yet` : ''; }, id:'mlpl'});
  mlplControls(); mlplHist(); mlplNew();
}
/* in a challenge some inputs are locked: the data always, the model unless several are allowed, and the listed settings */
export function mlplLocked(k, x){ const ch = mlpl.ch; if(!ch) return false;
  if(k==='set' || k==='noise') return true;
  if(k==='n') return !ch.free_n;
  if(k==='model') return ch.models ? !ch.models.includes(x) : true;
  return (ch.fixed || []).includes(k.slice(2)); }
export function mlplSeg(k, label, opts, v){ const all = opts.every(([x])=> mlplLocked(k, x));
  return `<div class="nq-c${all ? ' mlpl-lock' : ''}"><span class="nq-cl">${esc(label)}${all ? ' <span class="mlpl-lk">fixed</span>' : ''}</span><div class="seg nq-seg" role="radiogroup" aria-label="${esc(label)}">${opts.map(([x, t])=>{ const lk = mlplLocked(k, x);
    return `<button type="button" role="radio" data-c="${k}" data-v="${esc(x)}" aria-checked="${String(v)===String(x)}"${lk ? ' disabled' : ''}>${esc(t)}</button>`; }).join('')}</div></div>`; }
export function mlplControls(){
  const box = mlpl.host.querySelector('.mlpl-ctls'), M = MLPL_MODELS[mlpl.model];
  box.innerHTML = `<div class="mlpl-row">${mlplSeg('set', 'Data', Object.entries(MLPL_SETS).map(([k, d])=> [k, d.name]), mlpl.set)}${mlplSeg('noise', 'Noise', [['low', 'Low'], ['mid', 'Medium'], ['high', 'High']], mlpl.noise)}${mlplSeg('n', 'Training points', [['40', '40'], ['150', '150'], ['300', '300']], mlpl.n)}
      ${mlpl.ch ? '' : `<div class="nq-c"><span class="nq-cl">Sample</span><button type="button" class="btn sm" data-new>New sample <span class="tnum">#${mlpl.seed}</span></button></div>`}</div>
    <div class="mlpl-row">${mlplSeg('model', 'Model', Object.entries(MLPL_MODELS).map(([k, d])=> [k, d.name.replace(' (RBF)', '')]), mlpl.model)}</div>
    <div class="mlpl-row">${M.ctl.map(c=> mlplSeg('s.' + c.k, c.label, c.opts, mlpl.s[mlpl.model][c.k])).join('')}<div class="nq-c"><span class="nq-cl">&nbsp;</span><button type="button" class="btn sm nq-reset" data-reset>${mlpl.ch ? 'Back to the starting setup' : 'Reset the settings'}</button></div></div>`;
  box.querySelectorAll('button[data-c]').forEach(b=> b.onclick = ()=>{ const c = b.dataset.c, v = b.dataset.v;
    if(c.startsWith('s.')) mlpl.s[mlpl.model][c.slice(2)] = v; else mlpl[c] = v;
    mlplControls(); mlplNew(); });
  const nb = box.querySelector('[data-new]'); if(nb) nb.onclick = ()=>{ mlpl.seed++; mlplControls(); mlplNew(); };
  box.querySelector('[data-reset]').onclick = ()=>{ if(mlpl.ch){ const st = mlplChStart(mlpl.ch); mlpl.model = st.model; mlpl.n = st.n; mlpl.s[st.model] = st.s; } else mlpl.s[mlpl.model] = mlplDefaults(mlpl.model); mlplControls(); mlplNew(); };
}
/* new settings: build the run, show the untrained (or only) checkpoint, then train live */
export function mlplNew(){
  mlPlayStop(); let run;
  try{ run = mlplRun(mlplCfg()); }catch(e){ mlpl.run = null; mlpl.host.querySelector('.mlpl-canvas').innerHTML = `<p class="nq-err">These settings could not run: ${esc(e.message)}</p>`; return; }
  mlpl.run = run; if(!run.cps.length) run.advance();
  mlplGo(0, true);
  if(run.total > 1 && !dsReduce()) mlplPlay(); else if(run.total===1) mlplRecord();
}
export function mlplPlay(){ mlpl.playing = true; mlplSync(); const r = mlpl.run;
  const tick = ()=>{ if(!mlpl.playing || mlpl.run!==r) return;
    if(mlpl.k >= r.total - 1){ mlPlayStop(); mlplSync(); return; }
    mlplGo(mlpl.k + 1); mlpl.timer = setTimeout(tick, r.cfg.model==='nn' ? 260 : 520); };
  if(mlpl.k >= r.total - 1) mlplGo(0, true);
  mlpl.timer = setTimeout(tick, 300); }
export function mlplSync(){ const r = mlpl.run; if(!mlpl.bar || !r) return; const cp = r.cps[mlpl.k];
  mlpl.bar.sync({k:mlpl.k + 1, n:r.total, playing:mlpl.playing, title:esc(cp ? (r.axis ? `${MLPL_MODELS[r.cfg.model].name}, ${cp.label}` : MLPL_MODELS[r.cfg.model].name) : '')}); }
export function mlplGo(k, still){
  const r = mlpl.run; if(!r) return;
  k = Math.max(0, Math.min(r.total - 1, k));
  while(r.cps.length <= k && !r.done) r.advance();
  mlpl.k = Math.min(k, r.cps.length - 1);
  const cp = r.cps[mlpl.k], cv = mlpl.host.querySelector('.mlpl-canvas'), html = mlplDraw(r, mlpl.k);
  if(still){ if(cv._mlRaf) cancelAnimationFrame(cv._mlRaf); cv._mlRaf = 0; cv.innerHTML = html; } else mlTween(cv, html, 380);
  const last = mlpl.k===r.total - 1, V = mlplVerdict(cp.tr.acc, cp.te.acc), name = MLPL_MODELS[r.cfg.model].name;
  mlpl.host.querySelector('.mlpl-what').innerHTML = last ? V.text : `${esc(name)}, ${esc(cp.label)}: <b>${mlPctS(cp.tr.acc, 0)}</b> on the training points, ${mlPctS(cp.te.acc, 0)} on 200 new points.`;
  const why = mlpl.host.querySelector('.mlpl-why'), w = last ? mlplWhy(r, V) : '';
  why.hidden = !w; why.innerHTML = w ? `<b>Why</b>${w}` : '';
  mlplSide(r, cp);
  mlplSync();
  if(last) mlplRecord();
}
/* a sentence on why this model did what it did, from the settings and the scores */
export function mlplWhy(r, V){
  const s = r.cfg.s, m = r.cfg.model;
  if(m==='knn') return +s.k===1 ? 'With k = 1 every training point owns the space around it, noise included: islands appear around single points.' : +s.k >= 51 ? 'With many neighbours the vote smooths everything out, and small features of the shape get outvoted.' : 'Each point is labelled by a vote of its nearest training points.';
  if(m==='tree') return V.kind==='over' ? 'A deep tree keeps cutting until each box is pure, so it draws boxes around single noisy points.' : V.kind==='under' ? 'A shallow tree can only make a few straight cuts.' : 'Each cut is straight and parallel to an axis, which is why the map is made of boxes.';
  if(m==='forest') return 'Each tree sees a different random sample of the points; their votes average away much of the single-tree noise.';
  if(m==='svm') return +s.gamma >= 25 ? 'A large γ makes each point influence only a tiny area: the boundary wraps around single points.' : +s.gamma <= .2 ? 'A small γ makes every point reach far, so the boundary stays smooth, almost straight.' : `${r.svm.sv.length} of the ${r.D.X.length} training points are support vectors: only they shape the boundary.`;
  if(m==='logistic') return s.feat==='raw' ? 'Logistic regression on x₁ and x₂ can only draw a straight line. Try adding squares and x₁x₂ on circles or XOR.' : 'With squares and x₁x₂ as extra features, the straight line in that bigger space becomes a curve (an ellipse or hyperbola) here.';
  const bi = r.cps.reduce((b, q, i)=> q.te.acc > r.cps[b].te.acc ? i : b, 0), best = r.cps[bi], fin = r.cps[r.cps.length - 1];
  const peak = best.te.acc - fin.te.acc >= .015 ? ` The score on new points peaked at ${mlPctS(best.te.acc, 0)} at ${best.label} and then fell: training longer made it worse.` : '';
  return (V.kind==='over' ? 'Many weights and long training on few points: the network bends around the noise. Try dropout, fewer epochs or more points.' : V.kind==='under' ? 'Too few neurons, too low a learning rate or too few epochs to bend the boundary into this shape.' : 'Enough neurons to follow the shape, and the score on new points kept up with the training score.') + peak;
}
export function mlplSide(r, cp){
  const host = mlpl.host, c = cp.te.c, n = c.tp + c.tn + c.fp + c.fn;
  host.querySelector('.mlpl-calc').innerHTML = [`new points: ${c.tp} + ${c.tn} right, ${c.fp} + ${c.fn} wrong`, `test accuracy = (${c.tp} + ${c.tn}) / ${n} = ${mlPctS(cp.te.acc, 1)}`,
    `training accuracy = ${Math.round(cp.tr.acc*r.D.X.length)} / ${r.D.X.length} = ${mlPctS(cp.tr.acc, 1)}`, `gap = ${mlPctS(cp.tr.acc, 1)} − ${mlPctS(cp.te.acc, 1)} = ${mlNum((cp.tr.acc - cp.te.acc)*100, 1)} points`,
    `log loss on new points = ${mlNum(cp.te.loss, 3)}`].map(x=> `<code>${esc(x)}</code>`).join('');
  const V = mlplVerdict(cp.tr.acc, cp.te.acc), M = host.querySelector('.mlpl-met');
  M.innerHTML = [['Training points', mlPctS(cp.tr.acc, 0)], ['New points', mlPctS(cp.te.acc, 0), V.tone], ['Gap', `${mlNum((cp.tr.acc - cp.te.acc)*100, 1)} points`, V.kind==='over' ? 'bad' : '']]
    .map(([k, v, t])=> `<div class="${t ? 't-' + t : ''}"><dt>${esc(k)}</dt><dd class="tnum">${esc(v)}</dd></div>`).join('');
  if(typeof dbBump==='function') dbBump(M);
  if(mlpl.ch && typeof mlChGoal==='function') mlChGoal(r, cp);
}
export function mlplDraw(r, k){
  const cp = r.cps[k], b = MLPL_SETS[r.cfg.set].box, P = mlPlot({W:440, H:420, x:[b[0], b[1]], y:[b[2], b[3]], clip:true, pad:[14, 14, 30, 36]});
  let g = P.axes({nx:4, ny:4, xl:'x₁', yl:'x₂'}) + mlRegion(P, (x, y)=> ({p:cp.prob([x, y])}), 36);
  g += r.T.X.map((x, i)=> P.dot('t' + i, x[0], x[1], 'ml-pt t ' + ML_CL[r.T.y[i]], 2.6)).join('');
  g += r.D.X.map((x, i)=> P.dot('p' + i, x[0], x[1], 'ml-pt ' + ML_CL[r.D.y[i]] + (r.svm && r.svm.sv.includes(i) ? ' alt' : ''), r.D.X.length > 200 ? 3.4 : 4.6)).join('');
  const map = P.svg(g, 'The model\'s answer everywhere') + mlLegend([['a', 'class 0'], ['b', 'class 1'], ['t', 'new points (hollow)']].concat(r.svm ? [['ring k', 'support vector (dark rim)']] : []));
  const c = cp.te.c, conf = `<div class="mlpl-conf"><p class="ml-cthumbs-t">The 200 new points</p><table class="ml-tab mlpl-cm"><tr><th></th><th>answered 0</th><th>answered 1</th></tr><tr><th>truly 0</th><td class="ok tnum">${c.tn}</td><td class="no tnum">${c.fp}</td></tr><tr><th>truly 1</th><td class="no tnum">${c.fn}</td><td class="ok tnum">${c.tp}</td></tr></table></div>`;
  let curve = '';
  if(r.total > 1){
    const xs = r.cps.map(q=> q.at), last = r.cps[r.cps.length - 1].at, hi = Math.max(last, ...(r.axis==='epochs' ? [+r.cfg.s.epochs] : r.axis==='gradient steps' ? [+r.cfg.s.steps] : r.axis==='depth' ? [+r.cfg.s.depth] : [+r.cfg.s.trees])), lo = Math.min(...xs);
    const C = mlPlot({W:300, H:200, x:[lo, Math.max(hi, lo + 1)], y:[.4, 1], pad:[18, 12, 32, 40]}); let q = C.axes({nx:4, ny:3, xl:r.axis, yl:'accuracy'});
    const path = (key, cls, f)=> `<path data-k="${key}" class="ml-curve ${cls}" d="M${r.cps.slice(0, k + 1).map(p=> C.X(p.at).toFixed(1) + ' ' + C.Y(Math.max(.4, f(p))).toFixed(1)).join('L')}"/>`;
    q += path('ctr', 'a', p=> p.tr.acc) + path('cte', 'c', p=> p.te.acc) + C.dot('nowtr', cp.at, Math.max(.4, cp.tr.acc), 'ml-pt a', 4.5) + C.dot('nowte', cp.at, Math.max(.4, cp.te.acc), 'ml-pt c', 4.5);
    curve = C.svg(q, 'Accuracy as training goes on') + mlLegend([['line a', 'training points'], ['line c', 'new points']]);
  }
  return mlStage([[map, 1.35], [`<div class="mlpl-right">${curve}${conf}</div>`, 1, 'ml-pane-html']]);
}
/* every finished run goes into the table, newest first, so settings can be compared */
export function mlplRecord(){
  const r = mlpl.run; if(!r || r.recorded) return; r.recorded = true;
  if(mlpl.ch && typeof mlChJudge==='function') mlChJudge(r);
  const cp = r.cps[r.cps.length - 1], M = MLPL_MODELS[r.cfg.model];
  const set = M.ctl.map(c=> `${c.label.replace(/ \(.*\)/, '')} ${c.opts.find(o=> o[0]===String(r.cfg.s[c.k]))[1]}`).join(', ');
  mlpl.hist.unshift({cfg:JSON.parse(JSON.stringify(r.cfg)), data:`${MLPL_SETS[r.cfg.set].name}, ${r.cfg.noise==='mid' ? 'medium' : r.cfg.noise} noise, ${r.cfg.n} points, #${r.cfg.seed}`, model:M.name, set, tr:cp.tr.acc, te:cp.te.acc});
  mlpl.hist = mlpl.hist.slice(0, 12); mlplHist();
}
export function mlplHist(){
  const box = mlpl.host && mlpl.host.querySelector('.mlpl-hist'); if(!box) return;
  if(!mlpl.hist.length){ box.innerHTML = '<p class="nq-none">Finished runs appear here, so you can compare settings.</p>'; return; }
  const best = Math.max(...mlpl.hist.map(h=> h.te));
  box.innerHTML = `<ol class="mlpl-runs">${mlpl.hist.map((h, i)=> `<li><button type="button" data-run="${i}" title="Run these settings again"><span class="mlpl-rm">${esc(h.model)}</span><span class="mlpl-rs">${esc(h.set)}</span><span class="mlpl-rs">${esc(h.data)}</span>
    <span class="mlpl-rn tnum">train ${mlPctS(h.tr, 0)} · new <b class="${h.te===best ? 'best' : ''}">${mlPctS(h.te, 0)}</b></span></button></li>`).join('')}</ol><button type="button" class="btn sm" data-clear>Clear the list</button>`;
  box.querySelectorAll('[data-run]').forEach(b=> b.onclick = ()=>{ const h = mlpl.hist[+b.dataset.run].cfg; Object.assign(mlpl, {set:h.set, noise:h.noise, n:String(h.n), seed:h.seed, model:h.model}); mlpl.s[h.model] = {...h.s}; mlplControls(); mlplNew(); });
  box.querySelector('[data-clear]').onclick = ()=>{ mlpl.hist = []; mlplHist(); };
}
window.LR_ML_PLAY = { state:mlpl, run:mlplRun, data:mlplData, verdict:mlplVerdict, models:MLPL_MODELS, sets:MLPL_SETS, metrics:mlplMetrics, meets:mlplMeets, start:mlplChStart };
