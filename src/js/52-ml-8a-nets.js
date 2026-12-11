/* 52-ml-8a-nets.js: simulations for the "Deep learning" track, part 1 (neurons, networks and how they train). Every
   network is really trained in the browser by 52-ml-0d-deep.js, whose gradients tests/ml/check_ml.py checks against
   finite differences. Training runs are cached by their inputs, so stepping back and forth replays without retraining. */
import { ML } from './52-ml-0-engine.js';
import { ML_SIMS, mlNum, mlPctS, mlPlot, mlStage } from './52-ml-1-kit.js';
import { ML_CL, mlLegend, mlRegion } from './52-ml-3-how.js';

export const ML_NN = {};
export const mlNNMemo = (key, make)=> ML_NN[key] || (ML_NN[key] = make());
export const mlP1 = (net, x)=> ML.mlpPredict(net, [x])[0][0];
export const mlNetMap = (P, net, n=28)=> mlRegion(P, (x, y)=> ({p:mlP1(net, [x, y])}), n);
export const mlNetAcc = (net, X, y)=> ML.mean(X.map((x, i)=> +((mlP1(net, x) >= .5)===(y[i]===1))));

/* clusters of points around the four corners of a square: the inputs of AND, OR and XOR */
export function mlGateData(gate, seed){ const r = ML.rng(seed), X = [], y = [], rule = {and:(a, b)=> a & b, or:(a, b)=> a | b, xor:(a, b)=> a ^ b}[gate];
  [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([a, b])=>{ for(let i = 0; i < 15; i++){ X.push([+(a + .13*ML.gauss(r)).toFixed(3), +(b + .13*ML.gauss(r)).toFixed(3)]); y.push(rule(a, b)); } });
  return {X, y, Y:y.map(v=> [v])}; }
export const ML_GATE_BOX = {x:[-.5, 1.5], y:[-.5, 1.5]};

/* a network drawn as circles and lines: line width = size of the weight, colour = its sign; node fill = its value */
export function mlNetDiagram(net, vals, o={}){ const sizes = net.sizes, W = o.W || 340, H = o.H || 260, cols = sizes.length, X = l=> 40 + (W - 80)*l/(cols - 1), Y = (l, j)=> H/2 + (j - (sizes[l] - 1)/2)*Math.min(46, (H - 40)/Math.max(...sizes));
  let s = `<svg class="ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="The network">`, top = Math.max(...net.L.flatMap(L=> L.W.flat().map(Math.abs)), 1e-9);
  net.L.forEach((L, l)=> L.W.forEach((w, j)=> w.forEach((v, k)=>{ s += `<line data-k="e${l}-${j}-${k}" class="ml-wire ${v >= 0 ? 'pos' : 'neg'}${o.hot && o.hot[0]===l ? ' hot' : ''}" x1="${X(l)}" y1="${Y(l, k).toFixed(1)}" x2="${X(l + 1)}" y2="${Y(l + 1, j).toFixed(1)}" stroke-width="${(.6 + 5*Math.abs(v)/top).toFixed(2)}"/>`; })));
  sizes.forEach((n, l)=>{ for(let j = 0; j < n; j++){ const v = vals && vals[l] ? vals[l][j] : null;
    s += `<circle data-k="n${l}-${j}" class="ml-neuron${v!=null ? ' on' : ''}" cx="${X(l)}" cy="${Y(l, j).toFixed(1)}" r="13" style="--v:${v==null ? 0 : Math.max(0, Math.min(1, Math.abs(v))).toFixed(3)}"/>`;
    if(v!=null) s += `<text class="ml-neuron-t" x="${X(l)}" y="${(Y(l, j) + 4).toFixed(1)}" text-anchor="middle">${mlNum(v, 2)}</text>`; } });
  ['in', ...sizes.slice(1, -1).map((_, i)=> 'hidden ' + (i + 1)), 'out'].forEach((t, l)=> s += `<text class="ml-tick" x="${X(l)}" y="${H - 6}" text-anchor="middle">${t}</text>`);
  return s + '</svg>'; }

/* ---------- 1. The perceptron: one neuron, one straight line ---------- */
ML_SIMS['perceptron'] = {
  title:'One neuron draws one line', engine:'train',
  controls:[{k:'gate', type:'seg', label:'Teach it', opts:[['and', 'AND'], ['or', 'OR'], ['xor', 'XOR']], def:'and'}],
  run(p){
    const D = mlGateData(p.gate, 4), T = mlNNMemo('pc' + p.gate, ()=> ML.mlpTrain(ML.mlpInit([2, 1], {seed:2}), D.X, D.Y, {opt:'adam', lr:.1, epochs:300, snaps:[0, 10, 40, 300]})), steps = [];
    const at = e=> T.snaps[e], acc = e=> mlNetAcc(at(e), D.X, D.y), L = T.net.L[0], name = p.gate.toUpperCase();
    steps.push({note:`Points near the four corners of a square, coloured by ${name} of the two inputs. A neuron computes w₁x₁ + w₂x₂ + b, then squashes it with a sigmoid into a chance between 0 and 1.`,
      why:'One neuron is logistic regression: its decision is a straight line where w₁x₁ + w₂x₂ + b = 0.', view:{D, net:at(0), e:0}, metrics:[['Accuracy', mlPctS(acc(0), 0)]]});
    [10, 40, 300].forEach(e=> steps.push({note:`After ${e} training steps: accuracy ${mlPctS(acc(e), 0)}.`, view:{D, net:at(e), e}, metrics:[['Steps', e], ['Accuracy', mlPctS(acc(e), 0)], ['Loss', mlNum(T.hist[e].loss, 3)]],
      calc:[`w₁ = ${mlNum(at(e).L[0].W[0][0], 3)}, w₂ = ${mlNum(at(e).L[0].W[0][1], 3)}, b = ${mlNum(at(e).L[0].b[0], 3)}`]}));
    steps.push({note: p.gate==='xor' ? `XOR is stuck at ${mlPctS(acc(300), 0)}: no single straight line puts (0,1) and (1,0) on one side and (0,0) and (1,1) on the other.` : `${name} is solved: one line separates the two groups. Final rule: ${mlNum(L.W[0][0], 2)}·x₁ ${L.W[0][1] < 0 ? '−' : '+'} ${mlNum(Math.abs(L.W[0][1]), 2)}·x₂ ${L.b[0] < 0 ? '−' : '+'} ${mlNum(Math.abs(L.b[0]), 2)} > 0.`,
      why: p.gate==='xor' ? 'This limit (Minsky and Papert, 1969) stalled neural networks for years. The fix is a hidden layer: next lessons.' : 'Change the weights and the line tilts; change the bias and it slides.',
      view:{D, net:T.net, e:300, line:true}, metrics:[['Final accuracy', mlPctS(acc(300), 0), acc(300) > .95 ? 'ok' : 'bad']],
      deep:'Rosenblatt\'s 1958 perceptron used a hard step and its own update rule; here the neuron uses a sigmoid and gradient descent (Adam), as modern networks do. The limit is the same: one neuron can only draw one straight boundary.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:420, H:380, ...ML_GATE_BOX, clip:true}), L = v.net.L[0], w = L.W[0], b = L.b[0];
    let g = P.axes({nx:4, ny:4, xl:'x₁', yl:'x₂'}) + mlNetMap(P, v.net);
    if(Math.abs(w[1]) > 1e-9) g += P.line('bd', -.5, (-b - w[0]*-.5)/w[1], 1.5, (-b - w[0]*1.5)/w[1], 'ml-fit');
    g += v.D.X.map((x, i)=> P.dot('p' + i, x[0], x[1], 'ml-pt ' + ML_CL[v.D.y[i]], 4.5)).join('');
    return mlStage([[P.svg(g, 'The data and the neuron\'s line') + mlLegend([['a', 'output 0'], ['b', 'output 1'], ['line', 'where the neuron says 50%']]), 1.2], [mlNetDiagram(v.net, null, {W:240, H:200}), .8]]);
  },
};

/* ---------- 2. Activation functions ---------- */
export const ML_ACT_DATA = (()=>{ const r = ML.rng(8), X = [], Y = []; for(let i = 0; i < 40; i++){ const x = -2 + 4*(i + r())/40; X.push([+x.toFixed(3)]); Y.push([+(Math.sin(2*x) + .5*x + .1*ML.gauss(r)).toFixed(3)]); } return {X, Y}; })();
ML_SIMS['activation-functions'] = {
  title:'The bend that makes networks powerful', engine:'train',
  controls:[{k:'act', type:'seg', label:'Activation', opts:[['linear', 'None (linear)'], ['sigmoid', 'Sigmoid'], ['tanh', 'Tanh'], ['relu', 'ReLU']], def:'relu'}],
  run(p){
    const A = ML.ACT[p.act], T = mlNNMemo('act' + p.act, ()=> ML.mlpTrain(ML.mlpInit([1, 12, 1], {act:p.act, out:'linear', seed:5}), ML_ACT_DATA.X, ML_ACT_DATA.Y, {opt:'adam', lr:.03, epochs:600, snaps:[0, 50, 600]})), steps = [];
    const mse = net=> 2*ML.mlpLoss(net, ML.mlpPredict(net, ML_ACT_DATA.X), ML_ACT_DATA.Y), names = {linear:'no activation', sigmoid:'sigmoid', tanh:'tanh', relu:'ReLU'};
    steps.push({note:`Each neuron adds up its inputs and then applies an activation. ${p.act==='relu' ? 'ReLU keeps positive values and turns negatives into 0.' : p.act==='sigmoid' ? 'Sigmoid squashes any number into 0 to 1.' : p.act==='tanh' ? 'Tanh squashes any number into −1 to 1.' : 'With no activation, the output is just the sum.'}`,
      view:{act:p.act, show:'fn'}, calc:[-2, 0, 2].map(z=> `f(${z}) = ${mlNum(A.f(z), 3)}, slope ${mlNum(A.d(z), 3)}`)});
    steps.push({note:`The slope matters for learning: gradients are multiplied by it. ${p.act==='sigmoid' ? 'Sigmoid\'s slope is at most 0.25 and almost 0 for large inputs.' : p.act==='tanh' ? 'Tanh\'s slope is at most 1 and near 0 for large inputs.' : p.act==='relu' ? 'ReLU\'s slope is exactly 1 for positive inputs and 0 for negative ones.' : 'The slope is always 1.'}`,
      why:'Tiny slopes shrink the learning signal as it passes back through many layers.', view:{act:p.act, show:'slope'}});
    [50, 600].forEach(e=> steps.push({note:`A network with 12 ${names[p.act]} neurons fitting a wavy curve, after ${e} training steps: error ${mlNum(mse(T.snaps[e]), 3)}.`, view:{act:p.act, show:'fit', net:T.snaps[e]}, metrics:[['Steps', e], ['Error (MSE)', mlNum(mse(T.snaps[e]), 3)]]}));
    steps.push({note: p.act==='linear' ? `Without an activation, 12 neurons are no better than one: the best it can draw is a straight line (error ${mlNum(mse(T.net), 3)}).` : `With ${names[p.act]}, the 12 neurons bend and add up into the curve: error ${mlNum(mse(T.net), 3)}.`,
      why: p.act==='linear' ? 'Stacking linear steps gives another linear step. The bend (non-linearity) is what lets networks fit curves.' : p.act==='relu' ? 'ReLU builds the curve from straight pieces joined at kinks.' : 'Smooth S-shapes add up to a smooth curve.',
      view:{act:p.act, show:'fit', net:T.net}, metrics:[['Error (MSE)', mlNum(mse(T.net), 3), p.act==='linear' ? 'bad' : 'ok']],
      deep:'ReLU is the default in hidden layers today: cheap, and its slope of 1 keeps gradients alive. Variants such as leaky ReLU and GELU avoid "dead" neurons stuck at 0. Sigmoid survives at outputs that must be a probability.'});
    return {steps};
  },
  draw(v, p){
    if(v.show!=='fit'){ const A = ML.ACT[v.act], P = mlPlot({W:560, H:360, x:[-4, 4], y:[-1.5, 2.5]}); let g = P.axes({nx:8, ny:4, xl:'input z', yl:''});
      g += P.curve(A.f, 'f', 'ml-curve a' + (v.show==='slope' ? ' thin' : ''), 120) + (v.show==='slope' ? P.curve(A.d, 'd', 'ml-curve b', 120) : '');
      return mlStage([[P.svg(g, 'The activation and its slope') + mlLegend([['line a', 'activation f(z)']].concat(v.show==='slope' ? [['line b', 'slope']] : [])), 1]]); }
    const P = mlPlot({W:560, H:360, x:[-2.2, 2.2], y:[-2.6, 2.6], clip:true}); let g = P.axes({nx:4, ny:4, xl:'x', yl:'y'});
    g += P.curve(x=> mlP1(v.net, [x]), 'fit', 'ml-curve a', 120) + ML_ACT_DATA.X.map((x, i)=> P.dot('p' + i, x[0], ML_ACT_DATA.Y[i][0], 'ml-pt k', 4)).join('');
    return mlStage([[P.svg(g, 'The network\'s curve through the data') + mlLegend([['k', 'data'], ['line a', 'network']]), 1]]);
  },
};

/* ---------- 3. A hidden layer solves XOR ---------- */
ML_SIMS['neural-networks'] = {
  title:'Hidden neurons draw several lines', engine:'train',
  controls:[{k:'h', type:'seg', label:'Hidden neurons', opts:[['1', '1'], ['2', '2'], ['4', '4']], def:'4'}],
  run(p){ p = Object.assign({}, p, {h:+p.h});
    const D = mlGateData('xor', 4), T = mlNNMemo('xor' + p.h, ()=> ML.mlpTrain(ML.mlpInit([2, p.h, 1], {act:'tanh', seed:3}), D.X, D.Y, {opt:'adam', lr:.05, epochs:600, snaps:[0, 600]})), acc = mlNetAcc(T.net, D.X, D.y), steps = [];
    const q = [0, 1], F = ML.mlpForward(T.net, [q]), vals = [q, F.cache[1].A[0], F.out[0]];
    steps.push({note:`XOR again, now with a hidden layer of ${p.h} ${p.h===1 ? 'neuron' : 'neurons'} between the inputs and the output.`, view:{D, net:T.snaps[0]}});
    steps.push({note:`Trained for 600 steps: accuracy <b>${mlPctS(acc, 0)}</b>.`, why: acc > .95 ? 'Each hidden neuron draws its own line; the output neuron combines them into a shape no single line can make.' : 'One hidden neuron is still one line: not enough for XOR.',
      view:{D, net:T.net, lines:true}, metrics:[['Hidden neurons', p.h], ['Accuracy', mlPctS(acc, 0), acc > .95 ? 'ok' : 'bad']]});
    steps.push({note:`Follow one input, (0, 1), through the network: hidden values ${vals[1].map(v=> mlNum(v, 2)).join(', ')}, output ${mlNum(vals[2][0], 3)}.`,
      why:'A forward pass is just: multiply by the weights, add the bias, apply the activation, layer after layer.', view:{D, net:T.net, lines:true, vals}, calc:T.net.L[0].W.map((w, j)=> `hidden ${j + 1}: tanh(${mlNum(w[0], 2)}·0 + ${mlNum(w[1], 2)}·1 ${T.net.L[0].b[j] < 0 ? '−' : '+'} ${mlNum(Math.abs(T.net.L[0].b[j]), 2)}) = ${mlNum(vals[1][j], 3)}`),
      deep:'With enough hidden neurons, a network with one hidden layer can approximate any smooth function (the universal approximation theorem). In practice, deeper networks reach the same shapes with far fewer neurons.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:400, H:360, ...ML_GATE_BOX, clip:true}); let g = P.axes({nx:4, ny:4, xl:'x₁', yl:'x₂'}) + mlNetMap(P, v.net);
    if(v.lines) v.net.L[0].W.forEach((w, j)=>{ const b = v.net.L[0].b[j]; if(Math.abs(w[1]) > 1e-9) g += P.line('hl' + j, -.5, (-b - w[0]*-.5)/w[1], 1.5, (-b - w[0]*1.5)/w[1], 'ml-mark k'); });
    g += v.D.X.map((x, i)=> P.dot('p' + i, x[0], x[1], 'ml-pt ' + ML_CL[v.D.y[i]], 4.5)).join('');
    return mlStage([[P.svg(g, 'XOR and the network\'s regions') + mlLegend([['a', 'output 0'], ['b', 'output 1']].concat(v.lines ? [['line', 'each hidden neuron\'s line']] : [])), 1.1], [mlNetDiagram(v.net, v.vals, {W:300, H:240}), .9]]);
  },
};

/* ---------- 4. Backpropagation: the chain rule, layer by layer ---------- */
ML_SIMS['backpropagation'] = {
  title:'Blame flows backwards', engine:'maths',
  controls:[{k:'y', type:'seg', label:'The right answer', opts:[['1', '1'], ['0', '0']], def:'1'}, {k:'lr', type:'seg', label:'Learning rate', opts:[['0.5', '0.5'], ['2', '2']], def:'0.5'}],
  run(p){
    const net = ML.mlpInit([2, 2, 1], {act:'sigmoid', seed:11}), x = [1, .5], y = +p.y, lr = +p.lr, F = ML.mlpForward(net, [x]), G = ML.mlpBackward(net, F, [[y]]), out = F.out[0][0], h = F.cache[1].A[0], steps = [];
    const loss = ML.mlpLoss(net, F.out, [[y]]), L1 = net.L[0], L2 = net.L[1];
    steps.push({note:`A tiny network: 2 inputs, 2 hidden sigmoid neurons, 1 output. Input (1, 0.5); the right answer is ${y}.`, view:{net, vals:null}});
    steps.push({note:`Forward pass: hidden values ${h.map(v=> mlNum(v, 3)).join(' and ')}, output <b>${mlNum(out, 3)}</b>. Log loss ${mlNum(loss, 3)}.`, view:{net, vals:[x, h, [out]]},
      calc:L1.W.map((w, j)=> `h${j + 1} = σ(${mlNum(w[0], 3)}·1 + ${mlNum(w[1], 3)}·0.5 + 0) = ${mlNum(h[j], 4)}`).concat([`out = σ(${mlNum(L2.W[0][0], 3)}·${mlNum(h[0], 3)} + ${mlNum(L2.W[0][1], 3)}·${mlNum(h[1], 3)}) = ${mlNum(out, 4)}`])});
    steps.push({note:`Backward, step 1: the output's blame is (output − answer) = <b>${mlNum(out - y, 3)}</b>. Each output weight's gradient is that blame × the value feeding it.`,
      why:'For a sigmoid output with log loss, the chain rule collapses to this simple difference.', view:{net, vals:[x, h, [out]], hot:[1]},
      calc:L2.W[0].map((w, k)=> `∂loss/∂w(h${k + 1}→out) = ${mlNum(out - y, 3)} × ${mlNum(h[k], 3)} = ${mlNum(G[1].W[0][k], 4)}`)});
    const dh = L2.W[0].map((w, k)=> (out - y)*w*h[k]*(1 - h[k]));
    steps.push({note:'Step 2: pass the blame back through each output weight and multiply by each hidden neuron\'s slope, σ(1 − σ). Then gradient = blame × input.',
      why:'This is the chain rule: how much the loss changes with a weight = product of the local slopes along the path.', view:{net, vals:[x, h, [out]], hot:[0]},
      calc:dh.map((d, j)=> `blame at h${j + 1} = ${mlNum(out - y, 3)} × ${mlNum(L2.W[0][j], 3)} × ${mlNum(h[j]*(1 - h[j]), 3)} = ${mlNum(d, 4)}`).concat(G[0].W.flatMap((w, j)=> w.map((g, k)=> `∂loss/∂w(x${k + 1}→h${j + 1}) = ${mlNum(g, 4)}`)))});
    const n2 = ML.deepClone(net); ML.optimiser('sgd', lr).step(ML.mlpParams(n2, G)); const out2 = ML.mlpPredict(n2, [x])[0][0], loss2 = ML.mlpLoss(n2, [[out2]], [[y]]);
    steps.push({note:`Update every weight: w ← w − ${p.lr} × gradient. Run the same input again: output ${mlNum(out, 3)} → <b>${mlNum(out2, 3)}</b>, loss ${mlNum(loss, 3)} → ${mlNum(loss2, 3)}.`,
      why: loss2 < loss ? 'One step of gradient descent moved the answer towards the target. Training repeats this millions of times.' : 'Too big a step overshot: the loss went up.',
      view:{net:n2, vals:[x, ML.mlpForward(n2, [x]).cache[1].A[0], [out2]]}, metrics:[['Output', `${mlNum(out, 3)} → ${mlNum(out2, 3)}`], ['Loss', `${mlNum(loss, 3)} → ${mlNum(loss2, 3)}`, loss2 < loss ? 'ok' : 'bad']],
      deep:'Learners Room checks these gradients against finite differences: nudge one weight by a millionth and measure the loss change. Libraries like PyTorch compute the same chain rule automatically (autograd) for any network.'});
    return {steps};
  },
  draw(v){ return mlStage([[mlNetDiagram(v.net, v.vals, {W:520, H:300, hot:v.hot}) + mlLegend([['wpos', 'positive weight'], ['wneg', 'negative weight']]), 1]]); },
};

/* ---------- 5. Training a network ---------- */
ML_SIMS['training-a-network'] = {
  title:'Watch the boundary bend into shape', engine:'train',
  controls:[{k:'h', type:'seg', label:'Neurons per hidden layer', opts:[['2', '2'], ['8', '8'], ['32', '32']], def:'8'}, {k:'data', type:'seg', label:'Data', opts:[['moons', 'Moons'], ['rings', 'Rings']], def:'moons'}],
  run(p){ p = Object.assign({}, p, {h:+p.h});
    const D = p.data==='rings' ? ML.rings(60, 3) : ML.moons(60, .2, 3), T = p.data==='rings' ? ML.rings(100, 33) : ML.moons(100, .2, 33), box = p.data==='rings' ? [-3.4, 3.4, -3.4, 3.4] : [-1.6, 2.6, -1.2, 1.7];
    const R = mlNNMemo(`tr${p.h}${p.data}`, ()=> ML.mlpTrain(ML.mlpInit([2, p.h, p.h, 1], {act:'tanh', seed:4}), D.X, D.y.map(v=> [v]), {opt:'adam', lr:.02, epochs:400, snaps:[0, 20, 80, 400]})), steps = [];
    [0, 20, 80, 400].forEach((e, i)=>{ const net = R.snaps[e], tr = mlNetAcc(net, D.X, D.y), te = mlNetAcc(net, T.X, T.y);
      steps.push({note: i===0 ? `A network with two hidden layers of ${p.h} tanh neurons, random weights. Its map is a guess.` : `Epoch ${e}: loss ${mlNum(R.hist[e].loss, 3)}, training accuracy ${mlPctS(tr, 0)}, new points ${mlPctS(te, 0)}.`,
        why: i===1 ? 'Each epoch: forward pass on every point, backpropagation, then one Adam step for every weight.' : undefined,
        view:{D, net, box, e, hist:R.hist}, metrics:[['Epoch', e], ['Loss', mlNum(R.hist[e].loss, 3)], ['New points', mlPctS(te, 0), te >= .9 ? 'ok' : '']]}); });
    const last = R.snaps[400], te = mlNetAcc(last, T.X, T.y);
    steps.push({note:`After 400 epochs the network scores <b>${mlPctS(te, 0)}</b> on 200 new points.`, why: p.h===2 ? 'Two neurons per layer is too few bends for this shape.' : p.h===32 ? 'Many neurons fit fine detail; watch for islands that chase noise.' : 'Enough neurons to follow the shape without chasing noise.',
      view:{D, net:last, box, e:400, hist:R.hist, T}, calc:last.L.map((L, l)=> `layer ${l + 1}: ${L.W[0].length} × ${L.W.length} weights + ${L.b.length} ${L.b.length===1 ? 'bias' : 'biases'} = ${L.W[0].length*L.W.length + L.b.length}`), metrics:[['New points', mlPctS(te, 0), te >= .9 ? 'ok' : 'bad'], ['Parameters', ML.mlpParams(last, last.L.map(L=> ({W:L.W, b:L.b, g:L.g, be:L.be}))).reduce((s, r)=> s + r[1].length, 0)]],
      deep:'Same recipe as every deep network: define layers, pick a loss, repeat forward, backward, update. Real networks run on GPUs because these are big matrix multiplications.'});
    return {steps};
  },
  draw(v){
    const [a, b, c, d] = v.box, P = mlPlot({W:400, H:360, x:[a, b], y:[c, d], clip:true}); let g = P.axes({nx:4, ny:4, xl:'x₁', yl:'x₂'}) + mlNetMap(P, v.net, 32);
    g += v.D.X.map((x, i)=> P.dot('p' + i, x[0], x[1], 'ml-pt ' + ML_CL[v.D.y[i]], 4.5)).join('') + (v.T ? v.T.X.map((x, i)=> P.dot('t' + i, x[0], x[1], 'ml-pt t ' + ML_CL[v.T.y[i]], 2.5)).join('') : '');
    const C = mlPlot({W:300, H:360, x:[0, 400], y:[0, Math.max(...v.hist.map(h=> h.loss))*1.05], pad:[18, 14, 40, 44]}); const shown = v.hist.slice(0, v.e + 1);
    const c2 = C.axes({nx:4, ny:4, xl:'epoch', yl:'loss'}) + `<path class="ml-curve a" d="M${shown.map(h=> C.X(h.epoch).toFixed(1) + ' ' + C.Y(h.loss).toFixed(1)).join('L')}"/>` + C.dot('now', v.e, v.hist[v.e].loss, 'ml-pt q', 6);
    return mlStage([[P.svg(g, 'The network\'s map') + mlLegend([['a', 'class 0'], ['b', 'class 1']]), 1.3], [C.svg(c2, 'Training loss'), .9]]);
  },
};

/* ---------- 6. Optimisers: SGD, momentum and Adam ---------- */
export const ML_RAVINE = {f:(x, y)=> .05*x*x + 2*y*y, g:(x, y)=> [.1*x, 4*y]};
ML_SIMS['optimizers'] = {
  title:'Three ways down the same valley', engine:'maths',
  controls:[{k:'lr', type:'seg', label:'Learning rate', opts:[['0.05', '0.05'], ['0.2', '0.2'], ['0.45', '0.45']], def:'0.2'}],
  run(p){
    const lr = +p.lr, start = [-9, 1.4], kinds = [['sgd', 'SGD'], ['momentum', 'Momentum'], ['adam', 'Adam']];
    const paths = kinds.map(([k])=>{ const o = ML.optimiser(k, k==='adam' ? lr*2 : lr), w = start.slice(), path = [w.slice()]; for(let t = 0; t < 60; t++){ o.step([['w', w, ML_RAVINE.g(w[0], w[1])]]); path.push(w.slice()); } return path; });
    const loss = (path, t)=> ML_RAVINE.f(...path[Math.min(t, path.length - 1)]), steps = [];
    steps.push({note:'A valley that is steep across and almost flat along: like many real loss surfaces. Three optimisers start at the same point and use the same gradients.', view:{paths, t:0}});
    [5, 20, 60].forEach(t=> steps.push({note:`After ${t} steps: loss ${kinds.map(([, n], i)=> `${n} ${mlNum(loss(paths[i], t), 3)}`).join(', ')}.`, view:{paths, t},
      metrics:kinds.map(([, n], i)=> [n, mlNum(loss(paths[i], t), 3)]), why: t===5 ? 'Plain SGD steps straight down the steepest slope, so it zig-zags across the valley and crawls along it.' : t===20 ? 'Momentum keeps a running sum of past gradients: the zig-zags cancel and the along-valley steps add up.' : 'Adam scales each direction by its own recent gradient size, so the flat direction gets bigger steps.'}));
    const best = kinds[[0, 1, 2].reduce((b, i)=> loss(paths[i], 60) < loss(paths[b], 60) ? i : b, 0)][1];
    steps.push({note:`After 60 steps the lowest loss belongs to <b>${best}</b>.`, why: lr >= .45 ? 'At this rate SGD is close to bouncing out of the steep direction (stable only below 0.5 here).' : 'Change the learning rate: SGD and momentum are sensitive to it; Adam much less.',
      view:{paths, t:60}, calc:kinds.map(([, n], i)=> `${n}: (${paths[i][60].map(v=> mlNum(v, 3)).join(', ')}), loss ${mlNum(loss(paths[i], 60), 4)}`),
      deep:'The update rules are PyTorch\'s documented ones: SGD w −= lr·g; momentum v = 0.9v + g, w −= lr·v; Adam with β₁ = 0.9, β₂ = 0.999 and bias correction (Adam here uses twice the learning rate, a common starting point). Learners Room tests them against a NumPy replay.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:640, H:340, x:[-10, 2], y:[-1.8, 1.8], clip:true}); let g = P.axes({nx:6, ny:4, xl:'w₁', yl:'w₂'});
    [.05, .3, 1, 2.5, 5].forEach((c, i)=>{ const a = Math.sqrt(c/.05), b = Math.sqrt(c/2); g += `<ellipse class="ml-ell" cx="${P.X(0).toFixed(1)}" cy="${P.Y(0).toFixed(1)}" rx="${(P.X(a) - P.X(0)).toFixed(1)}" ry="${(P.Y(0) - P.Y(b)).toFixed(1)}"/>`; void i; });
    ['a', 'b', 'c'].forEach((c, k)=>{ const pts = v.paths[k].slice(0, v.t + 1); if(pts.length > 1) g += `<path class="ml-curve ${c}" d="M${pts.map(q=> P.X(q[0]).toFixed(1) + ' ' + P.Y(q[1]).toFixed(1)).join('L')}"/>`; const q = pts[pts.length - 1]; g += P.dot('o' + k, q[0], q[1], 'ml-pt ' + c, 6); });
    g += P.dot('min', 0, 0, 'ml-star', 7);
    return mlStage([[P.svg(g, 'Three optimisers on one loss surface') + mlLegend([['line a', 'SGD'], ['line b', 'Momentum'], ['line c', 'Adam']]), 1]]);
  },
};

/* ---------- 7. Weight initialisation, vanishing and exploding signals ---------- */
export const ML_DEEP_X = (()=>{ const r = ML.rng(31); return Array.from({length:200}, ()=> Array.from({length:20}, ()=> ML.gauss(r))); })();
ML_SIMS['weight-initialisation'] = {
  title:'Start the weights the right size', engine:'maths',
  controls:[{k:'init', type:'seg', label:'Starting weights', opts:[['small', 'Too small (0.01)'], ['xavier', 'Xavier (1/√n)'], ['large', 'Too large (1.5)']], def:'xavier'}],
  run(p){
    const net = ML.mlpInit([20, 20, 20, 20, 20, 20, 20, 20, 1], {act:'tanh', init:p.init, seed:6}), F = ML.mlpForward(net, ML_DEEP_X), Y = ML_DEEP_X.map((_, i)=> [i % 2]);
    const spread = F.cache.slice(1).map(c=> ML.std(c.A.flat())), norms = ML.layerGradNorms(net, ML_DEEP_X, Y), steps = [];
    steps.push({note:'A deep network: 8 layers of 20 tanh neurons. Send 200 random inputs through it and measure how spread out each layer\'s values are.', view:{net, spread, norms, show:0}});
    steps.push({note:`Spread of the values, layer 1 to 7: ${spread.map(s=> mlNum(s, 3)).join(', ')}.`,
      why: p.init==='small' ? 'Tiny weights shrink the signal at every layer: by the last layers it is almost 0 and every input looks the same.' : p.init==='large' ? 'Big weights push almost every tanh to −1 or +1: the neurons act like switches stuck on or off.' : 'Xavier\'s 1/√n keeps the signal alive: it shrinks slowly from layer to layer instead of collapsing or saturating.',
      view:{net, spread, norms, show:1}, calc:spread.map((s, i)=> `layer ${i + 1}: spread ${mlNum(s, 4)}`)});
    steps.push({note:`Now backwards: the size of the gradient reaching layer 1 is ${mlNum(norms[0], 3)}; at layer 8 it is ${mlNum(norms[7], 3)}.`,
      why: norms[0] < norms[7]/100 || norms[0] < 1e-6 ? 'The gradient vanishes: the first layers get almost no learning signal.' : norms[0] > 10*norms[7] ? 'The gradient explodes: it grows at every layer on the way back, so the first layers would take wild steps.' : 'Gradients reach every layer at a similar, usable size.',
      view:{net, spread, norms, show:2}, calc:norms.map((g, i)=> `layer ${i + 1}: gradient size ${mlNum(g, 4)}`), metrics:[['Gradient at layer 1', mlNum(norms[0], 3), norms[0] < 1e-4 || norms[0] > 10*norms[7] ? 'bad' : 'ok'], ['At layer 8', mlNum(norms[7], 3)]],
      deep:'Xavier (Glorot) initialisation suits tanh and sigmoid; He initialisation, √(2/n), suits ReLU. Batch normalisation and residual connections (skip paths) are the other two big fixes for very deep networks.'});
    return {steps};
  },
  draw(v){
    const n = v.spread.length, P = mlPlot({W:320, H:300, x:[.4, n + .6], y:[0, 1.1], pad:[18, 10, 40, 44]}); let g = P.axes({nox:true, ny:4, yl:'spread of values'});
    if(v.show >= 1) v.spread.forEach((s, i)=> g += `<rect data-k="s${i}" class="ml-bar on a" x="${(P.X(i + 1) - 13).toFixed(1)}" y="${P.Y(Math.min(1.1, s)).toFixed(1)}" width="26" height="${(P.Y(0) - P.Y(Math.min(1.1, s))).toFixed(1)}"/><text class="ml-tick" x="${P.X(i + 1).toFixed(1)}" y="${P.b + 16}" text-anchor="middle">${i + 1}</text>`);
    const lg = v.norms.map(x=> Math.log10(Math.max(x, 1e-12))), Q = mlPlot({W:320, H:300, x:[.4, v.norms.length + .6], y:[Math.min(-6, ...lg) - .2, Math.max(1, ...lg) + .2], pad:[18, 10, 40, 44]}); let q = Q.axes({nox:true, ny:4, yl:'gradient size (log₁₀)'});
    if(v.show >= 2) lg.forEach((x, i)=> q += `<rect data-k="g${i}" class="ml-bar on b" x="${(Q.X(i + 1) - 13).toFixed(1)}" y="${Math.min(Q.Y(x), Q.Y(Q.y0)).toFixed(1)}" width="26" height="${Math.abs(Q.Y(Q.y0) - Q.Y(x)).toFixed(1)}"/><text class="ml-tick" x="${Q.X(i + 1).toFixed(1)}" y="${Q.b + 16}" text-anchor="middle">${i + 1}</text>`);
    return mlStage([[P.svg(g, 'How spread out each layer is'), 1], [Q.svg(q, 'Gradient reaching each layer'), 1]]);
  },
};

/* ---------- 8. Dropout ---------- */
ML_SIMS['dropout'] = {
  title:'Switch neurons off at random to stop memorising', engine:'train',
  controls:[{k:'drop', type:'seg', label:'Share of hidden neurons dropped each step', opts:[['0', 'None'], ['0.3', '30%'], ['0.5', '50%']], def:'0.3'}],
  run(p){
    const drop = +p.drop, D = ML.moons(20, .35, 12), T = ML.moons(150, .35, 13), steps = [];
    const R = mlNNMemo('dr' + p.drop, ()=> ML.mlpTrain(ML.mlpInit([2, 32, 32, 1], {act:'relu', seed:9}), D.X, D.y.map(v=> [v]), {opt:'adam', lr:.01, epochs:300, drop, snaps:[300]}));
    const base = drop ? mlNNMemo('dr0', ()=> ML.mlpTrain(ML.mlpInit([2, 32, 32, 1], {act:'relu', seed:9}), D.X, D.y.map(v=> [v]), {opt:'adam', lr:.01, epochs:300, drop:0, snaps:[300]})) : R;
    const tr = mlNetAcc(R.net, D.X, D.y), te = mlNetAcc(R.net, T.X, T.y), bte = mlNetAcc(base.net, T.X, T.y), btr = mlNetAcc(base.net, D.X, D.y);
    steps.push({note:`Only 40 noisy training points and a big network: two layers of 32 ReLU neurons (1,185 weights and biases). Easy to memorise.`, view:{D, net:null}, calc:['layer 1: 2 × 32 + 32 = 96', 'layer 2: 32 × 32 + 32 = 1,056', 'output: 32 + 1 = 33', 'total: 96 + 1,056 + 33 = 1,185']});
    steps.push({note: drop ? `During each training step, ${mlPctS(drop, 0)} of hidden neurons are switched off at random; the survivors are scaled up to keep the total the same.` : 'No dropout: every neuron takes part in every training step.',
      why:'A neuron cannot rely on a particular partner being there, so the network learns several redundant ways to the answer instead of one fragile one.', view:{D, net:null, mask:drop}, calc: drop ? [`keep each neuron with probability 1 − ${drop} = ${mlNum(1 - drop, 2)}`, `scale the survivors by 1 / ${mlNum(1 - drop, 2)} = ${mlNum(1/(1 - drop), 3)}`, `expected output: ${mlNum(1 - drop, 2)} × ${mlNum(1/(1 - drop), 3)} × value = value`] : undefined});
    steps.push({note:`Trained for 300 epochs: training accuracy ${mlPctS(tr, 0)}, new points <b>${mlPctS(te, 0)}</b>.`, view:{D, net:R.net, T}, metrics:[['Training accuracy', mlPctS(tr, 0)], ['New points', mlPctS(te, 0)]]});
    steps.push({note: drop ? `Without dropout the same network scores ${mlPctS(btr, 0)} on training points and ${mlPctS(bte, 0)} on new ones; with it, ${mlPctS(te, 0)}.` : `Training ${mlPctS(tr, 0)}, new points ${mlPctS(te, 0)}: the boundary bends around single noisy points.`,
      why: drop && te > bte ? 'Dropout smoothed the boundary, so it generalises better.' : drop && te <= bte ? 'Here dropout did not help on new points: on this small dataset its effect is within the noise.' : 'Compare with dropout switched on.',
      view:{D, net:R.net, T}, metrics:[['With this setting', mlPctS(te, 0), te >= bte ? 'ok' : ''], ['No dropout', mlPctS(bte, 0)]],
      deep:'At prediction time dropout is off and every neuron is used. It is common in fully connected layers (rates 0.1 to 0.5); convolutional and transformer models use it more lightly, alongside weight decay and data augmentation.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:400, H:340, x:[-1.6, 2.6], y:[-1.4, 1.9], clip:true}); let g = P.axes({nx:4, ny:4, xl:'x₁', yl:'x₂'}) + (v.net ? mlNetMap(P, v.net, 32) : '');
    if(v.T) g += v.T.X.map((x, i)=> P.dot('t' + i, x[0], x[1], 'ml-pt t ' + ML_CL[v.T.y[i]], 2.5)).join('');
    g += v.D.X.map((x, i)=> P.dot('p' + i, x[0], x[1], 'ml-pt ' + ML_CL[v.D.y[i]], 5.5)).join('');
    const r = ML.rng(5), cols = 6, rows = 8; let s = `<svg class="ml-svg" viewBox="0 0 220 260" role="img" aria-label="Hidden neurons, some switched off">`;
    for(let l = 0; l < 2; l++) for(let i = 0; i < rows; i++) for(let j = 0; j < cols/2; j++){ const off = v.mask && r() < v.mask; s += `<circle class="ml-neuron${off ? ' off' : ' on'}" cx="${30 + l*110 + j*28}" cy="${24 + i*28}" r="10" style="--v:.5"/>`; }
    s += `<text class="ml-tick" x="58" y="252" text-anchor="middle">layer 1</text><text class="ml-tick" x="168" y="252" text-anchor="middle">layer 2</text></svg>`;
    return mlStage([[P.svg(g, 'Training points (filled) and new points (rings)'), 1.3], [s + mlLegend([['non', 'active'], ['noff', 'dropped this step']]), .7]]);
  },
};

/* ---------- 9. Batch normalisation ---------- */
ML_SIMS['batch-normalisation'] = {
  title:'Re-centre every layer, every batch', engine:'train',
  controls:[{k:'lr', type:'seg', label:'Learning rate', opts:[['0.003', '0.003'], ['0.03', '0.03']], def:'0.003'}],
  run(p){
    const D = ML.rings(60, 5), Y = D.y.map(v=> [v]), lr = +p.lr, sizes = [2, 16, 16, 16, 16, 1];
    const run = bn => mlNNMemo(`bn${bn}${p.lr}`, ()=> ML.mlpTrain(ML.mlpInit(sizes, {act:'sigmoid', seed:21, bn}), D.X, Y, {opt:'adam', lr, epochs:100, batch:30, seed:3, snaps:[100]}));
    const A = run(false), B = run(true), acc = R=> mlNetAcc(R.net, D.X, D.y), steps = [];
    const net0 = ML.mlpInit(sizes, {act:'sigmoid', seed:21, bn:true}), F = ML.mlpForward(net0, D.X.slice(0, 30), {train:true}), c = F.cache[1], j = 0;
    steps.push({note:'A deep network (4 sigmoid layers of 16) learning the rings. Deep sigmoid stacks are slow to train: each layer\'s inputs keep shifting as the layers below change.', view:{D, hist:[A.hist], t:0}});
    steps.push({note:`Batch normalisation: for each neuron, over the 30 examples in the batch, subtract the mean (${mlNum(c.bnc.mu[j], 3)}) and divide by the spread (${mlNum(Math.sqrt(c.bnc.va[j]), 3)}). Then scale and shift by two learned numbers, γ and β.`,
      why:'Every layer now receives inputs centred near 0 with spread 1, where the sigmoid is steep, whatever the layers below are doing.', view:{D, z:c.Z.map(z=> z[j]), zh:c.bnc.Zh.map(z=> z[j]), t:0},
      calc:[`neuron 1 of layer 2, batch mean = ${mlNum(c.bnc.mu[j], 4)}`, `spread = √(${mlNum(c.bnc.va[j], 4)} + 0.00001) = ${mlNum(Math.sqrt(c.bnc.va[j] + 1e-5), 4)}`, 'normalised value = (z − mean) ÷ spread, then γ·value + β']});
    steps.push({note:`Both versions trained for 100 epochs with batches of 30 at learning rate ${p.lr}. Final loss without batch norm ${mlNum(A.hist[100].loss, 3)}, with it <b>${mlNum(B.hist[100].loss, 3)}</b>.`,
      why: B.hist[100].loss < A.hist[100].loss ? 'Batch norm made the deep stack train faster at the same learning rate.' : 'Here batch norm did not train faster: at this learning rate both reach a similar loss.',
      view:{D, hist:[A.hist, B.hist], t:100}, metrics:[['Without', mlNum(A.hist[100].loss, 3)], ['With batch norm', mlNum(B.hist[100].loss, 3), B.hist[100].loss < A.hist[100].loss ? 'ok' : '']]});
    steps.push({note:`Training accuracy: ${mlPctS(acc(A), 0)} without, ${mlPctS(acc(B), 0)} with batch norm.`, view:{D, hist:[A.hist, B.hist], t:100, nets:[A.net, B.net]},
      deep:'At prediction time the layer uses running averages of the mean and spread collected during training, not the batch\'s. Transformers use layer normalisation instead (normalise across the neurons of one example), which does not depend on the batch.'});
    return {steps};
  },
  draw(v){
    if(v.z){ const lo = Math.min(...v.z, ...v.zh) - .2, hi = Math.max(...v.z, ...v.zh) + .2, P = mlPlot({W:600, H:240, x:[lo, hi], y:[-.6, 2.4], pad:[14, 14, 34, 110]}); let g = P.axes({nx:6, noy:true, xl:'value of one neuron, 30 examples'});
      g += P.text('l1', lo, 1.7, 'before', 'ml-lab', 'end') + P.text('l2', lo, .2, 'after', 'ml-lab b', 'end');
      v.z.forEach((z, i)=> g += P.dot('z' + i, z, 1.6 + ((i*7) % 5)*.08, 'ml-pt a', 4.5) + P.dot('h' + i, v.zh[i], .1 + ((i*7) % 5)*.08, 'ml-pt b', 4.5)); g += P.line('zero', 0, -.6, 0, 2.4, 'ml-mark k');
      return mlStage([[P.svg(g, 'One neuron\'s values in a batch, before and after normalising'), 1]]); }
    const top = Math.max(...v.hist.flatMap(h=> h.map(q=> q.loss))), C = mlPlot({W:420, H:320, x:[0, 100], y:[0, top*1.05], pad:[18, 14, 40, 44]}); let c = C.axes({nx:5, ny:4, xl:'epoch', yl:'loss'});
    v.hist.forEach((h, k)=> c += `<path data-k="h${k}" class="ml-curve ${k ? 'c' : 'a'}" d="M${h.slice(0, v.t + 1).map(q=> C.X(q.epoch).toFixed(1) + ' ' + C.Y(q.loss).toFixed(1)).join('L')}"/>`);
    const panels = [[C.svg(c, 'Training loss') + mlLegend([['line a', 'without batch norm']].concat(v.hist.length > 1 ? [['line c', 'with batch norm']] : [])), 1]];
    if(v.nets){ const P = mlPlot({W:300, H:300, x:[-3.4, 3.4], y:[-3.4, 3.4], clip:true}); let g = P.axes({nx:4, ny:4}) + mlNetMap(P, v.nets[1], 26) + v.D.X.map((x, i)=> P.dot('p' + i, x[0], x[1], 'ml-pt ' + ML_CL[v.D.y[i]], 3.5)).join(''); panels.push([P.svg(g, 'The batch-norm network\'s map'), .8]); }
    return mlStage(panels);
  },
};
