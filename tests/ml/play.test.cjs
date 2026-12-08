/* The ML Playground's models (src/js/52-ml-9a-play.js), run in Node without a browser:
     1. every model trains to its last checkpoint on every dataset and noise level, with finite scores,
     2. every option of every model setting runs,
     3. the same settings replay exactly the same run (all randomness is seeded), and a new sample changes the data,
     4. the scores shown are recomputed here from the raw predictions and the labels,
     5. each model's answers match the engine function it wraps, called directly,
     6. every exercise (content/ml/challenges.toml) names real settings, its starting setup misses the goal, and its
        solution meets every goal on the sample shown and on the second sample the judge also uses.
   Run: node tests/ml/play.test.cjs */
const fs = require('fs'), path = require('path'), vm = require('vm');
const JS = path.join(__dirname, '..', '..', 'src', 'js');
const files = fs.readdirSync(JS).filter(f => /^52-ml-[0-8]/.test(f) || f === '52-ml-9a-play.js').sort();
const ctx = { console, esc: s => String(s), dsReduce: () => true, window: {} };
vm.createContext(ctx);
vm.runInContext(files.map(f => fs.readFileSync(path.join(JS, f), 'utf8')).join('\n') +
  '\nthis.P = {run:mlplRun, data:mlplData, verdict:mlplVerdict, defaults:mlplDefaults, MODELS:MLPL_MODELS, SETS:MLPL_SETS, ML, metrics:mlplMetrics, meets:mlplMeets, chStart:mlplChStart, S2:MLPL_SAMPLE2};', ctx);
const { run, data, verdict, defaults, MODELS, SETS, ML, metrics, meets, chStart, S2 } = ctx.P;
let checks = 0, fails = 0;
const ok = (good, what) => { checks++; if (!good) { fails++; console.log('FAIL ' + what); } };
const full = cfg => { const r = run(cfg); while (!r.done) r.advance(); return r; };
const cfg = (set, model, s = {}, o = {}) => ({ set, noise: 'mid', n: 150, seed: 1, model, s: { ...defaults(model), ...s }, ...o });

/* 1 and 4 */
for (const set of Object.keys(SETS)) for (const noise of ['low', 'mid', 'high']) for (const model of Object.keys(MODELS)) {
  const r = full(cfg(set, model, model === 'nn' ? { epochs: '50' } : {}, { noise, n: 40 })), tag = `${set}/${noise}/${model}`;
  ok(r.cps.length === r.total && r.total >= 1, `${tag}: ${r.cps.length} of ${r.total} checkpoints`);
  for (const cp of r.cps) {
    ok(cp.ptr.every(v => v >= 0 && v <= 1) && cp.pte.every(v => v >= 0 && v <= 1), `${tag} ${cp.label}: answers are probabilities`);
    for (const [S, p, sc] of [[r.D, cp.ptr, cp.tr], [r.T, cp.pte, cp.te]]) {
      const right = S.y.filter((y, i) => y === +(p[i] >= .5)).length, c = sc.c;
      ok(Math.abs(sc.acc - right / S.y.length) < 1e-12, `${tag} ${cp.label}: accuracy recomputed`);
      ok(c.tp + c.tn + c.fp + c.fn === S.y.length && c.tp + c.tn === right, `${tag} ${cp.label}: confusion counts add up`);
      ok(Number.isFinite(sc.loss) && sc.loss >= 0, `${tag} ${cp.label}: finite log loss`);
    }
  }
}
/* 2 */
for (const [model, M] of Object.entries(MODELS)) for (const c of M.ctl) for (const [v] of c.opts) {
  const r = full(cfg('moons', model, { [c.k]: v, ...(model === 'nn' && c.k !== 'epochs' ? { epochs: '50' } : {}) }, { n: 40 }));
  const cp = r.cps[r.cps.length - 1];
  ok(Number.isFinite(cp.te.acc) && Number.isFinite(cp.tr.acc), `${model} ${c.k}=${v} runs`);
}
/* 3 */
for (const model of Object.keys(MODELS)) {
  const a = full(cfg('xor', model, model === 'nn' ? { epochs: '50' } : {})), b = full(cfg('xor', model, model === 'nn' ? { epochs: '50' } : {}));
  ok(JSON.stringify(a.cps.map(c => c.pte)) === JSON.stringify(b.cps.map(c => c.pte)), `${model}: same settings, same run`);
}
for (const set of Object.keys(SETS)) {
  const a = data(set, 100, 'mid', 1), b = data(set, 100, 'mid', 2);
  ok(JSON.stringify(a.X) !== JSON.stringify(b.X), `${set}: a new sample draws new points`);
  ok(a.y.filter(v => v === 1).length === 50 && a.y.length === 100, `${set}: two balanced classes`);
}
/* 5 */
{ const r = full(cfg('moons', 'logistic', { steps: '300', lr: '0.5', feat: 'raw' })), H = ML.logisticGD(r.D.X, r.D.y, [0, 0], 0, .5, 300), h = H[300];
  ok(r.cps[r.cps.length - 1].pte.every((p, i) => Math.abs(p - ML.sigmoid(ML.dot(h.w, r.T.X[i]) + h.b)) < 1e-12), 'logistic = ML.logisticGD after 300 steps'); }
{ const r = full(cfg('moons', 'knn', { k: '5' }));
  ok(r.cps[0].pte.every((p, i) => p === ((ML.knn(r.D.X, r.D.y, r.T.X[i], 5).votes[1] || 0) / 5)), 'k-NN = share of ML.knn votes'); }
{ const r = full(cfg('circles', 'tree', { depth: '3' })), T = ML.treeFit(r.D.X, r.D.y, { depth: 3, K: 2 });
  ok(r.cps[2].pte.every((p, i) => p === ML.treePredict(T, r.T.X[i])), 'tree = ML.treePredict at depth 3'); }
{ const r = full(cfg('blobs', 'svm', { C: '1', gamma: '1' })), S = ML.svmFit(r.D.X, r.D.y, 1, 'rbf', 1);
  ok(r.cps[0].pte.every((p, i) => (p >= .5) === (S.f(r.T.X[i]) >= 0)), 'SVM answers = sign of ML.svmFit decision function'); }
{ const r = full(cfg('spiral', 'forest', { trees: '25', depth: '6' })), F = ML.forestFit(r.D.X, r.D.y, 25, 6, 1);
  ok(r.cps[r.cps.length - 1].pte.every((p, i) => p === ML.forestVotes(F, r.T.X[i])[1] / 25), 'forest = share of ML.forestVotes'); }
{ const r = full(cfg('moons', 'nn', { epochs: '50' })), last = r.cps[r.cps.length - 1], net = r.net();
  ok(last.pte.every((p, i) => Math.abs(p - ML.mlpPredict(net, [r.T.X[i]])[0][0]) < 1e-12), 'network answers = ML.mlpPredict of the trained network');
  ok(r.cps.map(c => c.at).join() === [0, 4, 8, 13, 17, 21, 25, 29, 33, 38, 42, 46, 50].join(), 'network checkpoints spread over the epochs'); }
/* 6: the exercises */
{
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8'), m = html.match(/const ML_DATA = (\{.*?\});\n/s);
  const CH = m ? JSON.parse(m[1]).challenges || [] : [];
  ok(CH.length >= 25, `at least 25 exercises (${CH.length})`);
  const lv = l => CH.filter(c => c.level === l).length;
  ok(lv('Easy') >= 5 && lv('Medium') >= 5 && lv('Hard') >= 5, `every level has exercises (${lv('Easy')}/${lv('Medium')}/${lv('Hard')})`);
  const valid = (model, k, v) => MODELS[model].ctl.some(c => c.k === k && c.opts.some(o => o[0] === String(v)));
  for (const c of CH) {
    const models = c.models || [c.model];
    ok(SETS[c.data.set] && ['low', 'mid', 'high'].includes(c.data.noise) && ['40', '150', '300'].includes(String(c.data.n)), `${c.id}: the data exists`);
    ok(models.every(x => MODELS[x]) && (!c.start || !c.start.model || models.includes(c.start.model)), `${c.id}: the models exist`);
    ok(c.goal.length && c.goal.every(([k, op, v]) => ['te', 'tr', 'gap'].includes(k) && ['>=', '<='].includes(op) && typeof v === 'number'), `${c.id}: the goals are well formed`);
    ok(c.hint.length >= 1 && c.why.length > 20 && c.story.length > 20, `${c.id}: story, hints and explanation are written`);
    const st = chStart(c);
    ok(Object.entries(c.start || {}).every(([k, v]) => k === 'model' || valid(st.model, k, v)) && (c.fixed || []).every(k => k in defaults(st.model)), `${c.id}: the starting settings exist`);
    const r0 = full({ set: c.data.set, noise: c.data.noise, n: +st.n, seed: 1, model: st.model, s: st.s });
    ok(!meets(metrics(r0.cps[r0.cps.length - 1]), c.goal).every(Boolean), `${c.id}: the starting setup misses the goal`);
    const sol = c.solution, model = sol.model || st.model, s = { ...(model === st.model ? st.s : defaults(model)) };
    Object.entries(sol).forEach(([k, v]) => { if (k !== 'model' && k !== 'n') s[k] = String(v); });
    ok(models.includes(model) && Object.entries(sol).every(([k, v]) => k === 'model' || k === 'n' || valid(model, k, v)), `${c.id}: the solution uses allowed settings`);
    ok((c.fixed || []).every(k => s[k] === st.s[k]) && (!sol.n || c.free_n), `${c.id}: the solution leaves the fixed settings alone`);
    for (const seed of [1, S2]) {
      const r = full({ set: c.data.set, noise: c.data.noise, n: +(sol.n || st.n), seed, model, s });
      ok(meets(metrics(r.cps[r.cps.length - 1]), c.goal).every(Boolean), `${c.id}: the solution meets the goal on sample #${seed}`);
    }
  }
}
/* verdict rules */
ok(verdict(.7, .68).kind === 'under' && verdict(1, .85).kind === 'over' && verdict(.96, .94).kind === 'good' && verdict(.9, .83).kind === 'good' && verdict(.9, .82).kind === 'over', 'verdict thresholds');
console.log(`${checks} checks, ${fails} failed`);
process.exit(fails ? 1 : 0);
