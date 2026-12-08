/* 52-ml-0d-deep.js: small neural networks that really train, added to ML (52-ml-0-engine.js). Plain functions with no
   page code; tests/ml/check_ml.py checks every gradient against finite differences and every forward pass, optimiser
   step, convolution, recurrent cell and attention against NumPy or SciPy written from the textbook formulas.

   Everything is seeded and runs on plain arrays, so the same inputs always replay the same training run. */
(function(M){
  const {rng, gauss} = M;

  /* ---------- activations: value and slope, as functions of the pre-activation z ---------- */
  const ACT = {
    sigmoid:{f:z=> 1/(1 + Math.exp(-z)), d:z=>{ const s = 1/(1 + Math.exp(-z)); return s*(1 - s); }},
    tanh:{f:z=> Math.tanh(z), d:z=>{ const t = Math.tanh(z); return 1 - t*t; }},
    relu:{f:z=> z > 0 ? z : 0, d:z=> z > 0 ? 1 : 0},
    leaky:{f:z=> z > 0 ? z : .01*z, d:z=> z > 0 ? 1 : .01},
    linear:{f:z=> z, d:()=> 1},
  };

  /* ---------- a fully connected network ----------
     sizes [in, h1, ..., out]; act = hidden activation; out = 'sigmoid' (yes/no) or 'linear' (a number).
     init: 'xavier' (spread 1/√in), 'he' (√(2/in)), 'small' (0.01) or 'large' (1.5); bn: batch-normalise hidden layers */
  function mlpInit(sizes, o={}){ const r = rng(o.seed || 1), act = o.act || 'tanh', init = o.init || (act==='relu' ? 'he' : 'xavier'), L = [];
    for(let l = 1; l < sizes.length; l++){ const n = sizes[l - 1], m = sizes[l], sd = init==='he' ? Math.sqrt(2/n) : init==='small' ? .01 : init==='large' ? 1.5 : Math.sqrt(1/n);
      const hidden = l < sizes.length - 1;
      L.push({W:Array.from({length:m}, ()=> Array.from({length:n}, ()=> sd*gauss(r))), b:new Array(m).fill(0), act:hidden ? act : (o.out || 'sigmoid'),
        bn:!!(o.bn && hidden), g:new Array(m).fill(1), be:new Array(m).fill(0), rm:new Array(m).fill(0), rv:new Array(m).fill(1)}); }
    return {sizes, L}; }
  const clone = net => JSON.parse(JSON.stringify(net));

  /* forward pass for a batch (rows of inputs). train = use batch statistics for batch norm and apply dropout masks */
  function mlpForward(net, X, o={}){ let A = X.map(r=> r.slice()); const cache = [];
    net.L.forEach((Ly, l)=>{ const m = Ly.W.length, Z = A.map(a=>{ const z = new Array(m); for(let j = 0; j < m; j++){ const w = Ly.W[j]; let t = Ly.b[j]; for(let i = 0; i < w.length; i++) t += w[i]*a[i]; z[j] = t; } return z; });
      let H = Z, bnc = null;
      if(Ly.bn){ const m = Z.length, mu = Ly.b.map((_, j)=> o.train ? Z.reduce((s, z)=> s + z[j], 0)/m : Ly.rm[j]), va = Ly.b.map((_, j)=> o.train ? Z.reduce((s, z)=> s + (z[j] - mu[j])**2, 0)/m : Ly.rv[j]);
        const Zh = Z.map(z=> z.map((v, j)=> (v - mu[j])/Math.sqrt(va[j] + 1e-5))); H = Zh.map(z=> z.map((v, j)=> Ly.g[j]*v + Ly.be[j])); bnc = {mu, va, Zh}; }
      const F = ACT[Ly.act].f; let Aout = H.map(h=> h.map(F)), mask = null;
      if(o.train && o.drop && l < net.L.length - 1){ const r = o.dropRng, keep = 1 - o.drop; mask = Aout.map(a=> a.map(()=> r() < keep ? 1/keep : 0)); Aout = Aout.map((a, i)=> a.map((v, j)=> v*mask[i][j])); }
      cache.push({A, Z, H, bnc, mask}); A = Aout; });
    return {out:A, cache}; }
  const mlpPredict = (net, X)=> mlpForward(net, X).out;

  /* loss of a batch: log loss for a sigmoid output, half squared error for a linear one */
  function mlpLoss(net, P, Y){ const last = net.L[net.L.length - 1].act, n = P.length;
    return P.reduce((s, p, i)=> s + p.reduce((t, v, j)=>{ const y = Y[i][j]; if(last==='sigmoid'){ const q = Math.min(1 - 1e-12, Math.max(1e-12, v)); return t - (y*Math.log(q) + (1 - y)*Math.log(1 - q)); } return t + .5*(v - y)**2; }, 0), 0)/n; }

  /* backward pass: gradients of the mean loss for every weight, bias and batch-norm scale/shift */
  function mlpBackward(net, F, Y){ const n = Y.length, G = net.L.map(Ly=> ({W:Ly.W.map(w=> w.map(()=> 0)), b:Ly.b.map(()=> 0), g:Ly.g.map(()=> 0), be:Ly.be.map(()=> 0)}));
    /* for both output types the slope of the loss with respect to the output's pre-activation is (prediction − target) */
    let D = F.out.map((p, i)=> p.map((v, j)=> (v - Y[i][j])/n)), first = true;
    for(let l = net.L.length - 1; l >= 0; l--){ const Ly = net.L[l], C = F.cache[l];
      if(!first){ if(C.mask) D = D.map((d, i)=> d.map((v, j)=> v*C.mask[i][j])); D = D.map((d, i)=> d.map((v, j)=> v*ACT[Ly.act].d(C.H[i][j]))); }
      first = false;
      if(Ly.bn){ const {va, Zh} = C.bnc, m = D.length;
        Ly.b.forEach((_, j)=>{ G[l].g[j] = D.reduce((s, d, i)=> s + d[j]*Zh[i][j], 0); G[l].be[j] = D.reduce((s, d)=> s + d[j], 0); });
        const sdj = va.map(v=> Math.sqrt(v + 1e-5)), Dh = D.map(d=> d.map((v, j)=> v*Ly.g[j]));
        const s1 = Ly.b.map((_, j)=> Dh.reduce((s, d)=> s + d[j], 0)), s2 = Ly.b.map((_, j)=> Dh.reduce((s, d, i)=> s + d[j]*Zh[i][j], 0));
        D = Dh.map((d, i)=> d.map((v, j)=> (m*v - s1[j] - Zh[i][j]*s2[j])/(m*sdj[j]))); }
      D.forEach((d, i)=>{ const a = C.A[i]; for(let j = 0; j < d.length; j++){ const v = d[j]; if(v===0) continue; G[l].b[j] += v; const gw = G[l].W[j]; for(let k = 0; k < a.length; k++) gw[k] += v*a[k]; } });
      if(l > 0){ const nin = Ly.W[0].length; D = D.map(d=>{ const o = new Array(nin).fill(0); for(let j = 0; j < d.length; j++){ const v = d[j]; if(v===0) continue; const w = Ly.W[j]; for(let k = 0; k < nin; k++) o[k] += v*w[k]; } return o; }); } }
    return G; }

  /* ---------- optimisers (the formulas PyTorch documents for SGD, SGD with momentum and Adam) ---------- */
  function optimiser(kind, lr, o={}){ const mu = o.mu==null ? .9 : o.mu, b1 = .9, b2 = .999, eps = 1e-8, st = new Map(); let t = 0;
    return {step(params){ t++; params.forEach(([key, w, g])=>{ let s = st.get(key); if(!s){ s = {v:g.map(()=> 0), m:g.map(()=> 0)}; st.set(key, s); }
      for(let i = 0; i < w.length; i++){ const gi = g[i] + (o.l2 || 0)*w[i];
        if(kind==='sgd') w[i] -= lr*gi;
        else if(kind==='momentum'){ s.v[i] = mu*s.v[i] + gi; w[i] -= lr*s.v[i]; }
        else { s.m[i] = b1*s.m[i] + (1 - b1)*gi; s.v[i] = b2*s.v[i] + (1 - b2)*gi*gi; w[i] -= lr*(s.m[i]/(1 - b1**t))/(Math.sqrt(s.v[i]/(1 - b2**t)) + eps); } } }); }}; }
  /* the trainable numbers of a network, row by row, with their gradients: [[key, valuesRow, gradRow]] (rows are edited in place) */
  const mlpParams = (net, G)=> net.L.flatMap((Ly, l)=> [...Ly.W.map((w, j)=> [`W${l}.${j}`, w, G[l].W[j]]), [`b${l}`, Ly.b, G[l].b]].concat(Ly.bn ? [[`g${l}`, Ly.g, G[l].g], [`be${l}`, Ly.be, G[l].be]] : []));

  /* train with mini-batches; returns the trained net and the history (loss per epoch, snapshots at chosen epochs) */
  function mlpTrain(net, X, Y, o={}){ net = clone(net); const opt = optimiser(o.opt || 'adam', o.lr || .01, o), n = X.length, bs = o.batch || n, r = rng(o.seed || 7), dropRng = rng((o.seed || 7) + 99);
    const hist = [], snaps = {}, keep = new Set(o.snaps || []);
    const record = e=>{ const P = mlpPredict(net, X); hist.push({epoch:e, loss:mlpLoss(net, P, Y)}); if(keep.has(e)) snaps[e] = clone(net); };
    record(0);
    for(let e = 1; e <= (o.epochs || 100); e++){ const order = bs < n ? M.shuffle(n, Math.floor(r()*1e9)) : [...Array(n).keys()];
      for(let s = 0; s < n; s += bs){ const I = order.slice(s, s + bs), Xb = I.map(i=> X[i]), Yb = I.map(i=> Y[i]), F = mlpForward(net, Xb, {train:true, drop:o.drop, dropRng});
        const G = mlpBackward(net, F, Yb); if(o.onGrad) o.onGrad(G, e); opt.step(mlpParams(net, G));
        net.L.forEach((Ly, l)=>{ if(Ly.bn && F.cache[l].bnc){ const {mu, va} = F.cache[l].bnc; Ly.rm = Ly.rm.map((v, j)=> .9*v + .1*mu[j]); Ly.rv = Ly.rv.map((v, j)=> .9*v + .1*va[j]*I.length/Math.max(1, I.length - 1)); } }); }
      record(e); }
    return {net, hist, snaps}; }

  /* the size of the gradient reaching each layer: how vanishing/exploding gradients show up */
  function layerGradNorms(net, X, Y){ const G = mlpBackward(net, mlpForward(net, X, {train:true}), Y); return G.map(g=> Math.sqrt(g.W.flat().reduce((s, v)=> s + v*v, 0))); }

  /* ---------- images: convolution and pooling ---------- */
  function conv2d(img, k, stride=1, pad=0){ const H = img.length, W = img[0].length, kh = k.length, kw = k[0].length, at = (i, j)=> i < 0 || j < 0 || i >= H || j >= W ? 0 : img[i][j];
    const oh = Math.floor((H + 2*pad - kh)/stride) + 1, ow = Math.floor((W + 2*pad - kw)/stride) + 1;
    return Array.from({length:oh}, (_, i)=> Array.from({length:ow}, (_, j)=>{ let s = 0; for(let a = 0; a < kh; a++) for(let b = 0; b < kw; b++) s += k[a][b]*at(i*stride - pad + a, j*stride - pad + b); return s; })); }
  function maxPool(img, size=2){ const oh = Math.floor(img.length/size), ow = Math.floor(img[0].length/size), arg = [];
    const out = Array.from({length:oh}, (_, i)=> Array.from({length:ow}, (_, j)=>{ let best = -Infinity, at = null; for(let a = 0; a < size; a++) for(let b = 0; b < size; b++){ const v = img[i*size + a][j*size + b]; if(v > best){ best = v; at = [i*size + a, j*size + b]; } } arg.push(at); return best; }));
    return {out, arg}; }

  /* a tiny convolutional network: K filters (3 × 3) -> ReLU -> global max pool -> one sigmoid output.
     Trained with Adam on full batches; gradients flow back through the max to the winning position only. */
  function cnnInit(K, seed){ const r = rng(seed); return {F:Array.from({length:K}, ()=> Array.from({length:3}, ()=> Array.from({length:3}, ()=> .4*gauss(r)))), fb:new Array(K).fill(0), w:Array.from({length:K}, ()=> .4*gauss(r)), b:0}; }
  function cnnForward(net, img){ const maps = net.F.map((f, k)=> conv2d(img, f).map(row=> row.map(v=> v + net.fb[k]))), feats = [], where = [];
    maps.forEach(m=>{ let best = -Infinity, at = [0, 0]; m.forEach((row, i)=> row.forEach((v, j)=>{ if(v > best){ best = v; at = [i, j]; } })); feats.push(Math.max(0, best)); where.push(at); });
    const z = net.b + feats.reduce((s, v, k)=> s + v*net.w[k], 0); return {maps, feats, where, p:1/(1 + Math.exp(-z))}; }
  function cnnGrad(net, imgs, ys){ const n = imgs.length, G = {F:net.F.map(f=> f.map(r=> r.map(()=> 0))), fb:net.fb.map(()=> 0), w:net.w.map(()=> 0), b:0}; let loss = 0;
    imgs.forEach((img, s)=>{ const R = cnnForward(net, img), y = ys[s], d = (R.p - y)/n; loss -= (y*Math.log(Math.max(1e-12, R.p)) + (1 - y)*Math.log(Math.max(1e-12, 1 - R.p)))/n; G.b += d;
      net.F.forEach((f, k)=>{ G.w[k] += d*R.feats[k]; if(R.feats[k] <= 0) return; const dk = d*net.w[k], [i, j] = R.where[k]; G.fb[k] += dk; for(let a = 0; a < 3; a++) for(let b = 0; b < 3; b++) G.F[k][a][b] += dk*img[i + a][j + b]; }); });
    return {G, loss}; }
  function cnnTrain(net, imgs, ys, epochs, lr, snapsAt=[]){ net = clone(net); const opt = optimiser('adam', lr), hist = [], snaps = {}, bRow = [net.b];
    for(let e = 0; e <= epochs; e++){ const {G, loss} = cnnGrad(net, imgs, ys); hist.push(loss); if(snapsAt.includes(e)) snaps[e] = clone(net); if(e===epochs) break;
      opt.step([...net.F.flatMap((f, k)=> f.map((row, a)=> [`F${k}.${a}`, row, G.F[k][a]])), ['fb', net.fb, G.fb], ['w', net.w, G.w], ['b', bRow, [G.b]]]); net.b = bRow[0]; }
    return {net, hist, snaps}; }

  /* ---------- sequences: a plain recurrent cell and an LSTM ---------- */
  /* params: plain RNN {Wx (h×d), Wh (h×h), b (h)}; LSTM {W (4h × (d + h)), b (4h)} with gate order input, forget, cell, output */
  function rnnInit(d, h, seed, kind='rnn', fb=1){ const r = rng(seed), s = 1/Math.sqrt(h + d), M2 = (a, b)=> Array.from({length:a}, ()=> Array.from({length:b}, ()=> s*gauss(r)));
    return kind==='lstm' ? {kind, d, h, W:M2(4*h, d + h), b:Array.from({length:4*h}, (_, i)=> i >= h && i < 2*h ? fb : 0), V:M2(1, h)[0], c:0}
      : {kind, d, h, Wx:M2(h, d), Wh:M2(h, h), b:new Array(h).fill(0), V:M2(1, h)[0], c:0}; }
  const sig = z=> 1/(1 + Math.exp(-z));
  function rnnRun(P, xs){ const h0 = new Array(P.h).fill(0), steps = []; let h = h0, c = h0.slice();
    xs.forEach(x=>{ if(P.kind==='lstm'){ const v = x.concat(h), H = P.h, z = new Array(4*H); for(let i = 0; i < 4*H; i++){ const w = P.W[i]; let a = P.b[i]; for(let k = 0; k < v.length; k++) a += w[k]*v[k]; z[i] = a; }
        const ig = z.slice(0, H).map(sig), fg = z.slice(H, 2*H).map(sig), gg = z.slice(2*H, 3*H).map(Math.tanh), og = z.slice(3*H).map(sig), c2 = c.map((cv, j)=> fg[j]*cv + ig[j]*gg[j]), h2 = c2.map((cv, j)=> og[j]*Math.tanh(cv));
        steps.push({x, v, hPrev:h, cPrev:c, ig, fg, gg, og, c:c2, h:h2}); h = h2; c = c2; }
      else { const a = P.b.map((bv, j)=> bv + P.Wx[j].reduce((s, q, k)=> s + q*x[k], 0) + P.Wh[j].reduce((s, q, k)=> s + q*h[k], 0)), h2 = a.map(Math.tanh); steps.push({x, hPrev:h, h:h2}); h = h2; } });
    const z = P.c + P.V.reduce((s, q, j)=> s + q*h[j], 0); return {steps, h, p:sig(z)}; }
  /* gradient of the log loss of one sequence (label at the end), by backpropagation through time; also |dL/dh_t| per step */
  function rnnGrad(P, xs, y){ const R = rnnRun(P, xs), d = R.p - y, H = P.h, G = P.kind==='lstm' ? {W:P.W.map(w=> w.map(()=> 0)), b:P.b.map(()=> 0)} : {Wx:P.Wx.map(w=> w.map(()=> 0)), Wh:P.Wh.map(w=> w.map(()=> 0)), b:P.b.map(()=> 0)};
    G.V = P.V.map((_, j)=> d*R.h[j]); G.c = d; let dh = P.V.map(v=> d*v), dc = new Array(H).fill(0); const norms = [];
    for(let t = R.steps.length - 1; t >= 0; t--){ const S = R.steps[t]; norms[t] = Math.sqrt(dh.reduce((s, v)=> s + v*v, 0));
      if(P.kind==='lstm'){ const tc = S.c.map(Math.tanh), dO = dh.map((v, j)=> v*tc[j]), dC = dh.map((v, j)=> v*S.og[j]*(1 - tc[j]*tc[j]) + dc[j]);
        const dI = dC.map((v, j)=> v*S.gg[j]), dF = dC.map((v, j)=> v*S.cPrev[j]), dG = dC.map((v, j)=> v*S.ig[j]);
        const dz = [...dI.map((v, j)=> v*S.ig[j]*(1 - S.ig[j])), ...dF.map((v, j)=> v*S.fg[j]*(1 - S.fg[j])), ...dG.map((v, j)=> v*(1 - S.gg[j]*S.gg[j])), ...dO.map((v, j)=> v*S.og[j]*(1 - S.og[j]))];
        const nv = S.v.length; dh = new Array(H).fill(0);
        for(let i = 0; i < 4*H; i++){ const v = dz[i], gw = G.W[i], w = P.W[i]; G.b[i] += v; for(let k = 0; k < nv; k++) gw[k] += v*S.v[k]; for(let j = 0; j < H; j++) dh[j] += v*w[P.d + j]; } dc = dC.map((v, j)=> v*S.fg[j]); }
      else { const da = dh.map((v, j)=> v*(1 - S.h[j]*S.h[j])); da.forEach((v, j)=>{ G.b[j] += v; S.x.forEach((q, k)=> G.Wx[j][k] += v*q); S.hPrev.forEach((q, k)=> G.Wh[j][k] += v*q); });
        dh = Array.from({length:H}, (_, k)=> da.reduce((s, v, j)=> s + v*P.Wh[j][k], 0)); } }
    const loss = -(y*Math.log(Math.max(1e-12, R.p)) + (1 - y)*Math.log(Math.max(1e-12, 1 - R.p)));
    return {G, loss, norms, p:R.p}; }
  function rnnParamRows(P, G){ const rows = P.kind==='lstm' ? P.W.map((w, i)=> [`W${i}`, w, G.W[i]]) : [...P.Wx.map((w, i)=> [`Wx${i}`, w, G.Wx[i]]), ...P.Wh.map((w, i)=> [`Wh${i}`, w, G.Wh[i]])];
    return rows.concat([['b', P.b, G.b], ['V', P.V, G.V]]); }
  /* train on sequences with Adam (full batch, gradient clipped to norm 5); c (the output bias) is kept in a one-element row */
  function rnnTrain(P, seqs, ys, epochs, lr){ P = clone(P); const opt = optimiser('adam', lr), hist = [], cRow = [P.c];
    for(let e = 0; e <= epochs; e++){ const acc = rnnGradAll(P, seqs, ys); hist.push({loss:acc.loss, acc:acc.acc}); if(e===epochs) break;
      const rows = rnnParamRows(P, acc.G), norm = Math.sqrt(rows.reduce((s, [, , g])=> s + g.reduce((t, v)=> t + v*v, 0), 0) + acc.G.c*acc.G.c), k = norm > 5 ? 5/norm : 1;
      rows.forEach(r=> r[2] = r[2].map(v=> v*k)); opt.step(rows.concat([['c', cRow, [acc.G.c*k]]])); P.c = cRow[0]; }
    return {P, hist}; }
  function rnnGradAll(P, seqs, ys){ const n = seqs.length; let G = null, loss = 0, acc = 0;
    seqs.forEach((xs, s)=>{ const g = rnnGrad(P, xs, ys[s]); loss += g.loss/n; acc += +((g.p >= .5)===(ys[s]===1))/n;
      if(!G) G = JSON.parse(JSON.stringify(g.G)); else { const add = (a, b)=> Array.isArray(a) ? a.map((v, i)=> add(v, b[i])) : a + b; Object.keys(G).forEach(k=> G[k] = add(G[k], g.G[k])); } });
    const div = a=> Array.isArray(a) ? a.map(div) : a/n; Object.keys(G).forEach(k=> G[k] = div(G[k])); return {G, loss, acc}; }

  /* ---------- attention: a soft lookup ---------- */
  const softmax = a=>{ const m = Math.max(...a), e = a.map(v=> Math.exp(v - m)), s = e.reduce((x, y)=> x + y, 0); return e.map(v=> v/s); };
  /* scores = q·k/√d; weights = softmax(scores / temperature) */
  function attend(q, K, V, temp=1){ const d = q.length, scores = K.map(k=> k.reduce((s, v, i)=> s + v*q[i], 0)/Math.sqrt(d)), w = softmax(scores.map(v=> v/temp));
    return {scores, w, out:V[0].map((_, j)=> V.reduce((s, v, i)=> s + w[i]*v[j], 0))}; }

  Object.assign(M, {ACT, mlpInit, mlpForward, mlpPredict, mlpLoss, mlpBackward, optimiser, mlpParams, mlpTrain, layerGradNorms, conv2d, maxPool,
    cnnInit, cnnForward, cnnGrad, cnnTrain, rnnInit, rnnRun, rnnGrad, rnnGradAll, rnnTrain, softmax, attend, deepClone:clone});
  if(typeof module!=='undefined' && module.exports && typeof ML==='undefined') module.exports = M;
})(typeof ML!=='undefined' ? ML : require('./52-ml-0c-eval.js'));
