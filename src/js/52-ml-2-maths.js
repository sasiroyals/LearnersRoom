/* 52-ml-2-maths.js: simulations for the "Maths you need" track. Each one calculates every number it shows with ML
   (52-ml-0-engine.js) from the inputs on the stage; nothing is typed in by hand except the small datasets, which are
   invented and listed in the code. */

/* ---------- 1. What linear algebra is for: houses as vectors, a model as a dot product ---------- */
import { ML } from './52-ml-0-engine.js';
import { ML_SIMS, mlE, mlLineTxt, mlMatrix, mlNum, mlPctS, mlPlot, mlStage } from './52-ml-1-kit.js';
export const ML_HOUSES = [  /* invented houses: rooms, floor area in tens of m², age in decades */
  {name:'Fern Cottage', v:[2, 6, 8]}, {name:'Mill Flat', v:[3, 8, 1]}, {name:'Hill House', v:[5, 16, 3]},
  {name:'Lane End', v:[4, 11, 5]}, {name:'Quay Loft', v:[1, 4, 0]},
];
ML_SIMS['linear-algebra'] = {
  title:'Houses as numbers, prices as one multiplication', engine:'maths',
  controls:[
    {k:'wr', type:'range', label:'Price per room (thousands)', min:0, max:40, step:5, def:20},
    {k:'wa', type:'range', label:'Price per 10 m² (thousands)', min:0, max:20, step:1, def:8},
    {k:'wg', type:'range', label:'Price per decade of age (thousands)', min:-12, max:4, step:1, def:-5},
  ],
  run(p){
    const w = [p.wr, p.wa, p.wg], X = ML_HOUSES.map(h=> h.v), y = ML.matvec(X, w), steps = [];
    const feat = ['rooms', 'area (10 m²)', 'age (decades)'];
    steps.push({note:`One house is a short list of numbers: ${ML_HOUSES[0].name} has ${X[0][0]} rooms, ${X[0][1]*10} m² and is ${X[0][2]*10} years old. A list like that is a <b>vector</b>.`,
      why:'A computer cannot read "a cosy cottage". It can read numbers, so every example a model learns from becomes a vector first.',
      view:{rows:1, hi:0, w:null, y:[]}, calc:[`${ML_HOUSES[0].name} = [${X[0].join(', ')}]`], metrics:[['Numbers per house', 3]]});
    steps.push({note:`Stack every house's vector as one row and you get a table of numbers: a <b>matrix</b>, ${X.length} rows by 3 columns.`,
      why:'Rows are examples, columns are features. Every dataset in machine learning is stored this way.',
      view:{rows:X.length, hi:-1, w:null, y:[]}, calc:[`X has ${X.length} rows × 3 columns`], metrics:[['Houses (rows)', X.length], ['Features (columns)', 3]]});
    steps.push({note:`A simple price model is one number per feature: ${p.wr} thousand per room, ${p.wa} per 10 m² and ${mlNum(p.wg)} per decade of age. These are the model's <b>weights</b>, another vector.`,
      why:'Training a model means finding good weights. Here you set them by hand with the sliders.',
      view:{rows:X.length, hi:-1, w, y:[]}, calc:[`w = [${w.join(', ')}]`], metrics:[['Weights', 3]]});
    const ys = [];
    X.forEach((r, i)=>{
      ys.push(y[i]);
      const parts = r.map((x, j)=> `${x}×${mlNum(w[j], 0)}`).join(' + ');
      steps.push({note:`${ML_HOUSES[i].name}: multiply each feature by its weight and add them up. ${parts} = <b>${mlNum(y[i], 0)}</b> thousand.`,
        why: i===0 ? 'Multiply matching numbers and add: that is a dot product, the most used operation in all of machine learning.' : i===X.length - 1 ? '' : 'The same weights are used for every house. Only the row changes.',
        view:{rows:X.length, hi:i, w, y:ys.slice()}, calc:[`row ${i + 1} · w = ${parts}`, `= ${r.map((x, j)=> mlNum(x*w[j], 0)).join(' + ')} = ${mlNum(y[i], 0)}`],
        metrics:[['House', ML_HOUSES[i].name], ...feat.map((f, j)=> [f + ' × weight', mlNum(r[j]*w[j], 0)]), ['Predicted price', mlNum(y[i], 0) + 'k']]});
    });
    const best = y.indexOf(Math.max(...y));
    steps.push({note:`Doing every row at once is a <b>matrix times a vector</b>: X · w gives all ${X.length} prices in one go. With these weights ${ML_HOUSES[best].name} is the most expensive at ${mlNum(y[best], 0)} thousand.`,
      why:'Graphics cards are built to do exactly this, millions of rows at once. That is why models train on GPUs.',
      view:{rows:X.length, hi:-1, w, y, all:true}, calc:['X · w = [' + y.map(v=> mlNum(v, 0)).join(', ') + ']'],
      metrics:[['Multiplications', X.length*3], ['Additions', X.length*2], ['Most expensive', ML_HOUSES[best].name]],
      deep:'In NumPy this whole step is one line: <code>X @ w</code>. A real model has thousands of columns and millions of rows, but the operation is the same.'});
    return {steps};
  },
  draw(v){
    const X = ML_HOUSES.map(h=> h.v).slice(0, v.rows), lo = Math.min(0, ...v.y), hi = Math.max(10, ...v.y.map(x=> x*1.1));
    const mats = `<div class="ml-la">
      <div class="ml-la-names">${ML_HOUSES.slice(0, v.rows).map((h, i)=> `<span class="${i===v.hi ? 'on' : ''}">${mlE(h.name)}</span>`).join('')}</div>
      ${mlMatrix(X, 'X', {name:'X', r: v.hi >= 0 ? [v.hi] : [], d:0})}
      ${v.w ? `<span class="ml-op">·</span>${mlMatrix(v.w.map(x=> [x]), 'w', {name:'w', d:0, cls: v.hi >= 0 ? 'hot' : ''})}<span class="ml-op">=</span>${mlMatrix(ML_HOUSES.slice(0, v.rows).map((_, i)=> [v.y[i]==null ? null : v.y[i]]), 'y', {name:'price', d:0, cell: v.hi >= 0 ? [[v.hi, 0]] : []})}` : ''}</div>`;
    const P = mlPlot({W:560, H:240, x:[-.5, ML_HOUSES.length - .5], y:[lo, hi], pad:[22, 12, 28, 46]});
    let g = P.axes({nx:1, ny:4, nox:true});
    ML_HOUSES.forEach((h, i)=>{ const val = v.y[i] || 0, top = P.Y(Math.max(0, val)), bot = P.Y(Math.min(0, val));
      g += `<rect data-k="bar${i}" class="ml-bar${i===v.hi ? ' on' : ''}" x="${(P.X(i) - 26).toFixed(1)}" y="${top.toFixed(1)}" width="52" height="${Math.max(0, bot - top).toFixed(1)}"/>`;
      g += `<text class="ml-tick" x="${P.X(i).toFixed(1)}" y="${P.b + 18}" text-anchor="middle">${mlE(h.name)}</text>`;
      if(v.y[i]!=null) g += `<text data-k="bl${i}" class="ml-lab" x="${P.X(i).toFixed(1)}" y="${(top - 6).toFixed(1)}" text-anchor="middle">${mlNum(val, 0)}</text>`; });
    return mlStage([[mats, 0, 'ml-pane-html'], [P.svg(g, 'Predicted prices'), 0, 'ml-narrow']], 'col');
  },
};

/* ---------- 2. Scalars and vectors: arrows you can add and stretch ---------- */
ML_SIMS['vectors'] = {
  title:'Adding and stretching arrows', engine:'maths',
  controls:[
    {k:'a', type:'select', label:'Vector a', opts:[['3,1', '[3, 1]'], ['2,3', '[2, 3]'], ['4,-1', '[4, −1]'], ['1,2', '[1, 2]']], def:'3,1'},
    {k:'b', type:'select', label:'Vector b', opts:[['1,3', '[1, 3]'], ['-2,2', '[−2, 2]'], ['2,-2', '[2, −2]'], ['3,0', '[3, 0]']], def:'1,3'},
    {k:'k', type:'range', label:'Scalar k', min:-2, max:3, step:.5, def:2},
  ],
  run(p){
    const a = p.a.split(',').map(Number), b = p.b.split(',').map(Number), k = p.k, s = ML.add(a, b), ka = ML.scale(a, k), steps = [];
    const v = (o)=> Object.assign({a, b, s, ka, k, showB:false, moveB:false, showS:false, showK:false}, o);
    const L = x => mlNum(ML.norm(x), 2);
    steps.push({note:`A <b>scalar</b> is one number, like ${k}. A <b>vector</b> is a list of numbers, like a = [${a.join(', ')}]. Drawn as an arrow it means "go ${a[0]} right and ${a[1]} ${a[1] < 0 ? 'down' : 'up'}".`,
      why:'Two numbers make an arrow on a flat page. Three make an arrow in space. A model\'s data can have thousands, and the rules stay the same.',
      view:v({}), calc:[`a = [${a.join(', ')}]`, `length of a = √(${a[0]}² + ${a[1]}²) = ${L(a)}`], metrics:[['a', `[${a.join(', ')}]`], ['Length of a', L(a)]]});
    steps.push({note:`Here is a second vector, b = [${b.join(', ')}].`, view:v({showB:true}), calc:[`b = [${b.join(', ')}]`, `length of b = ${L(b)}`], metrics:[['b', `[${b.join(', ')}]`], ['Length of b', L(b)]]});
    steps.push({note:'To add them, slide b so it starts where a ends. Walking a then b lands you somewhere new.', why:'Adding vectors means doing one move after the other.', view:v({showB:true, moveB:true}), calc:['place b at the tip of a']});
    steps.push({note:`The arrow from the start to where you landed is a + b = [${s.join(', ')}]: add the matching numbers.`, why:'Order does not matter: b then a lands in the same place.',
      view:v({showB:true, moveB:true, showS:true}), calc:[`a + b = [${a[0]} + ${b[0]}, ${a[1]} + ${b[1]}] = [${s.join(', ')}]`], metrics:[['a + b', `[${s.join(', ')}]`], ['Its length', L(s)]]});
    const size = Math.abs(k) > 1 ? 'stretches it' : Math.abs(k) < 1 ? 'shrinks it' : 'keeps its length';
    steps.push({note: k===0 ? 'Multiplying by the scalar 0 shrinks a to nothing: [0, 0].' : k < 0 ? `Multiplying by the scalar ${mlNum(k)} turns a around and ${size}: ${mlNum(k)} · a = [${ka.map(x=> mlNum(x)).join(', ')}].` : `Multiplying by the scalar ${mlNum(k)} ${size} without turning it: ${mlNum(k)} · a = [${ka.map(x=> mlNum(x)).join(', ')}].`,
      why:'A scalar "scales" a vector, which is where the name comes from. In training, the learning rate is a scalar that scales each step.',
      view:v({showK:true}), calc:[`${k} · a = [${k}×${a[0]}, ${k}×${a[1]}] = [${ka.map(x=> mlNum(x)).join(', ')}]`, `length = |${k}| × ${L(a)} = ${L(ka)}`], metrics:[['k · a', `[${ka.map(x=> mlNum(x)).join(', ')}]`], ['Its length', L(ka)]]});
    return {steps};
  },
  draw(v){
    const pts = [[0, 0], v.a, v.b, v.s, v.ka, ML.add(v.a, v.b)], xs = pts.map(q=> q[0]), ys = pts.map(q=> q[1]);
    const lo = Math.min(-1, ...xs, ...ys) - .5, hi = Math.max(4, ...xs, ...ys) + .5;
    const P = mlPlot({W:560, H:420, x:[lo, hi], y:[lo, hi]});
    let g = P.axes({nx:8, ny:8});
    const bs = v.moveB ? v.a : [0, 0];
    if(v.showK) g += P.arrow('ka', 0, 0, v.ka[0], v.ka[1], 'c');
    g += P.arrow('a', 0, 0, v.showK ? v.a[0] : v.a[0], v.showK ? v.a[1] : v.a[1], 'a' + (v.showK ? ' dim' : ''));
    g += P.text('al', v.a[0]/2, v.a[1]/2 + .35, 'a', 'ml-lab a');
    if(v.showB){ g += P.arrow('b', bs[0], bs[1], bs[0] + v.b[0], bs[1] + v.b[1], 'b'); g += P.text('bl', bs[0] + v.b[0]/2 + .3, bs[1] + v.b[1]/2, 'b', 'ml-lab b'); }
    if(v.showS){ g += P.arrow('s', 0, 0, v.s[0], v.s[1], 'c'); g += P.text('sl', v.s[0]/2 - .5, v.s[1]/2 + .3, 'a + b', 'ml-lab c'); }
    if(v.showK) g += P.text('kl', v.ka[0]/2 + .3, v.ka[1]/2 - .4, `${v.k} · a`, 'ml-lab c');
    return mlStage([[P.svg(g, 'Vectors as arrows'), 1]]);
  },
};

/* ---------- 3. Matrices: a matrix moves every point of a picture ---------- */
export const ML_SHAPE = [[0, 0], [0, 3], [2, 3], [2, 2.4], [.6, 2.4], [.6, 1.7], [1.6, 1.7], [1.6, 1.1], [.6, 1.1], [.6, 0]];  /* the letter F */
export const ML_MATS = {
  stretch:{name:'Stretch sideways', m:[[2, 0], [0, 1]]}, rotate:{name:'Turn 30°', m:[[Math.cos(Math.PI/6), -Math.sin(Math.PI/6)], [Math.sin(Math.PI/6), Math.cos(Math.PI/6)]]},
  shear:{name:'Lean (shear)', m:[[1, .8], [0, 1]]}, flip:{name:'Mirror', m:[[-1, 0], [0, 1]]}, squash:{name:'Flatten onto a line', m:[[1, .5], [2, 1]]},
};
ML_SIMS['matrices'] = {
  title:'A matrix moves every point', engine:'maths',
  controls:[{k:'m', type:'seg', label:'Matrix', opts:Object.entries(ML_MATS).map(([k, x])=> [k, x.name]), def:'shear'}],
  run(p){
    const M = ML_MATS[p.m].m, steps = [], moved = ML_SHAPE.map(q=> ML.matvec(M, q)), det = ML.det2(M), c1 = [M[0][0], M[1][0]], c2 = [M[0][1], M[1][1]];
    const mm = M.map(r=> r.map(x=> +x.toFixed(3)));
    steps.push({note:'A matrix is a grid of numbers, and it can be read as a machine that moves points. Here is a picture made of points, plus the two unit arrows <b>i</b> = [1, 0] and <b>j</b> = [0, 1].',
      view:{k:0, M:mm}, calc:[`M = [[${mm[0].join(', ')}], [${mm[1].join(', ')}]]`], metrics:[['Points in the picture', ML_SHAPE.length]]});
    steps.push({note:`Where does <b>i</b> go? Multiply: M · [1, 0] is the first column of M, [${c1.map(x=> mlNum(x)).join(', ')}].`, why:'The first column of a matrix is simply where the arrow [1, 0] lands.',
      view:{k:1, M:mm}, calc:[`M · [1, 0] = [${mlNum(c1[0])}, ${mlNum(c1[1])}]`]});
    steps.push({note:`And <b>j</b> lands on the second column, [${c2.map(x=> mlNum(x)).join(', ')}].`, view:{k:2, M:mm}, calc:[`M · [0, 1] = [${mlNum(c2[0])}, ${mlNum(c2[1])}]`]});
    const q = ML_SHAPE[2], mq = moved[2];
    steps.push({note:`Every other point follows. The corner at [${q.join(', ')}] goes to ${q[0]}·i + ${q[1]}·j = [${mq.map(x=> mlNum(x)).join(', ')}]. Watch the whole picture move.`,
      why:'A matrix keeps straight lines straight and keeps the origin fixed. That is why it is called a linear map.',
      view:{k:3, M:mm}, calc:[`M · [${q.join(', ')}] = [${mlNum(M[0][0])}×${q[0]} + ${mlNum(M[0][1])}×${q[1]}, ${mlNum(M[1][0])}×${q[0]} + ${mlNum(M[1][1])}×${q[1]}] = [${mq.map(x=> mlNum(x)).join(', ')}]`], metrics:[['Points moved', ML_SHAPE.length]]});
    steps.push({note: Math.abs(det) < 1e-9 ? 'This matrix flattens everything onto one line. The area becomes 0 and you cannot undo it: two different points can land on the same spot.' : `The square made by i and j had area 1. Now it has area ${mlNum(Math.abs(det))}${det < 0 ? ', and it is flipped over' : ''}. That number is the matrix's <b>determinant</b>.`,
      why: Math.abs(det) < 1e-9 ? 'A determinant of 0 means information is lost. In data, it means one column is a copy of another in disguise.' : 'The determinant says how much a matrix grows or shrinks areas.',
      view:{k:4, M:mm}, calc:[`det M = ${mlNum(M[0][0])}×${mlNum(M[1][1])} − ${mlNum(M[0][1])}×${mlNum(M[1][0])} = ${mlNum(det)}`], metrics:[['Determinant', mlNum(det)], ['Area of the unit square', mlNum(Math.abs(det))]],
      deep:'In a neural network every layer starts with a matrix like this one, only much bigger. It moves the data into a new space where the next layer can separate it more easily.'});
    return {steps};
  },
  draw(v){
    const M = v.M, P = mlPlot({W:560, H:420, x:[-4, 5], y:[-2.5, 4.5], clip:true});
    const T = q => v.k >= 3 ? ML.matvec(M, q) : q;
    let g = P.axes({nx:9, ny:7});
    /* the grid lines themselves bend with the matrix once it applies */
    for(let i = -3; i <= 4; i++){ const A = T([i, -2]), B = T([i, 4]), C = T([-3, i]), D = T([4, i]); g += P.line('gx' + i, A[0], A[1], B[0], B[1], 'ml-warp') + P.line('gy' + i, C[0], C[1], D[0], D[1], 'ml-warp'); }
    const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map(T);
    g += `<path data-k="sq" class="ml-area" d="M${sq.map(q=> P.X(q[0]).toFixed(2) + ' ' + P.Y(q[1]).toFixed(2)).join('L')}Z"/>`;
    const sh = ML_SHAPE.map(T);
    g += `<path data-k="shape" class="ml-shape" d="M${sh.map(q=> P.X(q[0]).toFixed(2) + ' ' + P.Y(q[1]).toFixed(2)).join('L')}Z"/>`;
    sh.forEach((q, i)=> g += P.dot('p' + i, q[0], q[1], 'ml-pt' + (i===2 && v.k===3 ? ' a' : ''), i===2 && v.k===3 ? 7 : 4));
    const i1 = v.k >= 1 ? [M[0][0], M[1][0]] : [1, 0], j1 = v.k >= 2 ? [M[0][1], M[1][1]] : [0, 1];
    g += P.arrow('i', 0, 0, i1[0], i1[1], 'a') + P.arrow('j', 0, 0, j1[0], j1[1], 'b');
    g += P.text('il', i1[0] + .25, i1[1] - .3, 'i', 'ml-lab a') + P.text('jl', j1[0] - .3, j1[1] + .2, 'j', 'ml-lab b');
    const mat = mlMatrix(M, 'M', {name:'M', c: v.k===1 ? [0] : v.k===2 ? [1] : []});
    return mlStage([[P.svg(g, 'A picture moved by a matrix'), 3], [`<div class="ml-side-mat">${mat}</div>`, 1, 'ml-pane-html']]);
  },
};

/* ---------- 4. Matrix multiplication: row meets column ---------- */
export const ML_MM = { '2x3.3x2':[2, 3, 2], '3x2.2x3':[3, 2, 3], '2x2.2x2':[2, 2, 2], '2x3.2x2':[2, 3, 2, 2] };
ML_SIMS['matrix-multiplication'] = {
  title:'Row meets column', engine:'maths',
  controls:[
    {k:'shape', type:'seg', label:'Sizes', opts:[['2x3.3x2', '2×3 · 3×2'], ['3x2.2x3', '3×2 · 2×3'], ['2x2.2x2', '2×2 · 2×2'], ['2x3.2x2', '2×3 · 2×2']], def:'2x3.3x2'},
    {k:'seed', type:'range', label:'Numbers (seed)', min:1, max:9, def:3},
  ],
  run(p){
    const sz = ML_MM[p.shape], r = ML.rng(p.seed*7919), int = ()=> 1 + Math.floor(r()*6);
    const A = Array.from({length:sz[0]}, ()=> Array.from({length:sz[1]}, int));
    const brows = sz.length===4 ? sz[2] : sz[1], bcols = sz.length===4 ? sz[3] : sz[2];
    const B = Array.from({length:brows}, ()=> Array.from({length:bcols}, int)), steps = [];
    steps.push({note:`A is ${A.length}×${A[0].length} (rows × columns) and B is ${B.length}×${B[0].length}. To multiply, each <b>row of A</b> meets each <b>column of B</b>.`,
      why:'The row and the column must be the same length, so A\'s column count must equal B\'s row count.',
      view:{A, B, C:null, i:-1, j:-1}, calc:[`A: ${A.length}×${A[0].length}`, `B: ${B.length}×${B[0].length}`], metrics:[['A', `${A.length}×${A[0].length}`], ['B', `${B.length}×${B[0].length}`]]});
    if(A[0].length!==B.length){
      steps.push({note:`They cannot be multiplied: a row of A has ${A[0].length} numbers but a column of B has ${B.length}. There is nothing to pair the last number with.`,
        why:'This "shapes don\'t match" error is the most common bug in machine learning code. NumPy refuses in the same way.',
        view:{A, B, C:null, i:0, j:0, bad:true}, calc:[`inner sizes: ${A[0].length} ≠ ${B.length}`], metrics:[['Result', 'none'], ['Error', 'shapes do not match', 'bad']],
        deep:'NumPy says: <code>matmul: Input operand 1 has a mismatch in its core dimension 0 … (size 2 is different from 3)</code>. Transposing one matrix or reshaping the data fixes it.'});
      return {steps};
    }
    const C = A.map(rw=> B[0].map(()=> null)), full = ML.matmul(A, B);
    for(let i = 0; i < A.length; i++) for(let j = 0; j < B[0].length; j++){
      C[i][j] = full[i][j];
      const pairs = A[i].map((x, k)=> `${x}×${B[k][j]}`).join(' + ');
      steps.push({note:`Row ${i + 1} of A meets column ${j + 1} of B: multiply the pairs and add. ${pairs} = <b>${full[i][j]}</b>, which goes in row ${i + 1}, column ${j + 1}.`,
        why: i===0 && j===0 ? 'Each answer cell is one dot product of a row and a column.' : '',
        view:{A, B, C:C.map(x=> x.slice()), i, j}, calc:[`C[${i + 1},${j + 1}] = ${pairs}`, `= ${A[i].map((x, k)=> x*B[k][j]).join(' + ')} = ${full[i][j]}`],
        metrics:[['Cell', `row ${i + 1}, column ${j + 1}`], ['Multiplications so far', (i*B[0].length + j + 1)*A[0].length]]});
    }
    steps.push({note:`Done: a ${A.length}×${A[0].length} times a ${B.length}×${B[0].length} gives a ${C.length}×${C[0].length}. The inner sizes disappear and the outer ones stay.`,
      why:'Order matters: B · A is usually a different size, or not allowed at all.',
      view:{A, B, C:full, i:-1, j:-1}, calc:[`(${A.length}×${A[0].length}) · (${B.length}×${B[0].length}) → ${C.length}×${C[0].length}`, `${C.length*C[0].length*A[0].length} multiplications in total`],
      metrics:[['Result', `${C.length}×${C[0].length}`], ['Multiplications', C.length*C[0].length*A[0].length]],
      deep:'Multiplying an n×n matrix by an n×n matrix takes n³ multiplications. A layer of a language model does this with n in the thousands, billions of times a day.'});
    return {steps};
  },
  draw(v){
    const A = mlMatrix(v.A, 'A', {name:'A', d:0, r: v.i >= 0 ? [v.i] : [], cls: v.bad ? 'bad' : ''});
    const B = mlMatrix(v.B, 'B', {name:'B', d:0, c: v.j >= 0 ? [v.j] : [], cls: v.bad ? 'bad' : ''});
    const C = v.C ? mlMatrix(v.C, 'C', {name:'A · B', d:0, cell: v.i >= 0 ? [[v.i, v.j]] : []}) : `<div class="ml-mat ghost"><span class="ml-mat-n">${v.bad ? 'no result' : 'A · B'}</span></div>`;
    let pairs = '';
    if(v.i >= 0 && !v.bad) pairs = `<div class="ml-pairs">${v.A[v.i].map((x, k)=> `<span class="ml-pair" data-k="pr${k}"><b>${x}</b>×<b>${v.B[k][v.j]}</b><i>${x*v.B[k][v.j]}</i></span>`).join('<span class="ml-plus">+</span>')}<span class="ml-plus">=</span><span class="ml-pair sum"><i>${v.C[v.i][v.j]}</i></span></div>`;
    if(v.bad) pairs = `<div class="ml-pairs bad">${v.A[0].map((x, k)=> `<span class="ml-pair"><b>${x}</b>×<b>${v.B[k] ? v.B[k][0] : '?'}</b></span>`).join('<span class="ml-plus">+</span>')}</div>`;
    return mlStage([[`<div class="ml-mm"><div class="ml-mm-row">${A}<span class="ml-op">·</span>${B}<span class="ml-op">=</span>${C}</div>${pairs}</div>`, 1, 'ml-pane-html']]);
  },
};

/* ---------- 5. The dot product: one number that says how much two arrows agree ---------- */
ML_SIMS['dot-product'] = {
  title:'How much two arrows agree', engine:'maths',
  controls:[
    {k:'ang', type:'range', label:'Angle of b (degrees)', min:0, max:180, step:15, def:45},
    {k:'lb', type:'range', label:'Length of b', min:1, max:4, step:.5, def:3},
  ],
  run(p){
    const a = [4, 0], th = p.ang*Math.PI/180, b = [p.lb*Math.cos(th), p.lb*Math.sin(th)].map(x=> +x.toFixed(4)), d = ML.dot(a, b), steps = [];
    const V = o => Object.assign({a, b, stage:0}, o), f = x => mlNum(x, 2);
    steps.push({note:`Two vectors: a = [${a.join(', ')}] and b = [${f(b[0])}, ${f(b[1])}]. Their <b>dot product</b> is one number that says how much they point the same way.`, view:V({}), calc:['a · b = a₁×b₁ + a₂×b₂']});
    steps.push({note:`Multiply the first numbers: ${a[0]} × ${f(b[0])} = ${f(a[0]*b[0])}.`, view:V({stage:1}), calc:[`${a[0]} × ${f(b[0])} = ${f(a[0]*b[0])}`]});
    steps.push({note:`Multiply the second numbers: ${a[1]} × ${f(b[1])} = ${f(a[1]*b[1])}. Then add: a · b = <b>${f(d)}</b>.`, view:V({stage:2}), calc:[`${a[1]} × ${f(b[1])} = ${f(a[1]*b[1])}`, `a · b = ${f(a[0]*b[0])} + ${f(a[1]*b[1])} = ${f(d)}`], metrics:[['a · b', f(d)]]});
    steps.push({note:`The same number has a picture: drop b's shadow onto a. The shadow is ${f(d/ML.norm(a))} long, and ${f(d/ML.norm(a))} × the length of a (${ML.norm(a)}) = ${f(d)}.`,
      why:'So a · b = |a| × |b| × cos(angle). When the arrows agree it is big, at a right angle it is 0, and when they disagree it is negative.',
      view:V({stage:3}), calc:[`|a| × |b| × cos ${p.ang}° = ${ML.norm(a)} × ${p.lb} × ${f(Math.cos(th))} = ${f(ML.norm(a)*p.lb*Math.cos(th))}`], metrics:[['a · b', f(d)], ['cos(angle)', f(ML.cosine(a, b)), '']]});
    [0, 45, 90, 135, 180].forEach(deg=>{ const t = deg*Math.PI/180, bb = [p.lb*Math.cos(t), p.lb*Math.sin(t)].map(x=> +x.toFixed(4)), dd = ML.dot(a, bb);
      steps.push({note: deg===0 ? `Swing b round. Pointing the same way (0°): a · b = ${f(dd)}, the biggest it can be.` : deg===90 ? `At 90° the shadow vanishes: a · b = ${f(Math.abs(dd) < 1e-9 ? 0 : dd)}. The arrows are unrelated.` : deg===180 ? `Pointing opposite ways (180°): a · b = ${f(dd)}, as negative as it gets.` : `At ${deg}°: a · b = ${f(dd)}.`,
        why: deg===180 ? 'Search engines and recommenders use exactly this: two things are "similar" when their vectors have a large dot product.' : '',
        view:V({b:bb, stage:3, sweep:deg}), calc:[`${a[0]} × ${f(bb[0])} + ${a[1]} × ${f(bb[1])} = ${f(Math.abs(dd) < 1e-9 ? 0 : dd)}`], metrics:[['Angle', deg + '°'], ['a · b', f(Math.abs(dd) < 1e-9 ? 0 : dd), dd > 1e-9 ? 'ok' : dd < -1e-9 ? 'bad' : '']]}); });
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:560, H:380, x:[-4.5, 5], y:[-1.2, 4.4]});
    let g = P.axes({nx:9, ny:5});
    const sh = ML.dot(v.a, v.b)/ML.norm(v.a);
    if(v.stage >= 3){ g += P.line('drop', v.b[0], v.b[1], sh, 0, 'ml-res') + `<line data-k="shadow" class="ml-shadow${sh < 0 ? ' neg' : ''}" x1="${P.X(0)}" y1="${P.Y(0)}" x2="${P.X(sh).toFixed(2)}" y2="${P.Y(0)}"/>`; }
    g += P.arrow('a', 0, 0, v.a[0], v.a[1], 'a') + P.arrow('b', 0, 0, v.b[0], v.b[1], 'b');
    g += P.text('al', v.a[0] - .2, -.45, 'a', 'ml-lab a') + P.text('bl', v.b[0]*1.1, v.b[1]*1.1 + .2, 'b', 'ml-lab b');
    if(v.stage===1) g += P.text('h1', v.b[0], -.75, `${v.a[0]} × ${mlNum(v.b[0])}`, 'ml-lab c');
    if(v.stage===2) g += P.text('h1', v.b[0]/2 + 1, v.b[1] + .3, `+ ${v.a[1]} × ${mlNum(v.b[1])}`, 'ml-lab c');
    const d = ML.dot(v.a, v.b);
    return mlStage([[P.svg(g, 'Dot product'), 1]]) + `<p class="ml-big tnum" data-num="1" data-k="dotv">a · b = ${mlNum(Math.abs(d) < 1e-9 ? 0 : d)}</p>`;
  },
};

/* ---------- 6. Probability: how often, in the long run ---------- */
ML_SIMS['probability'] = {
  title:'Run the experiment many times', engine:'stats',
  controls:[
    {k:'ev', type:'seg', label:'Experiment', opts:[['heads', 'Coin: heads'], ['six', 'Die: a six'], ['seven', 'Two dice: total 7']], def:'six'},
    {k:'n', type:'select', label:'Trials', opts:[['100', '100'], ['1000', '1,000'], ['5000', '5,000']], def:'1000'},
    {k:'seed', type:'range', label:'Seed', min:1, max:20, def:4},
  ],
  run(p){
    const n = +p.n, E = ML.EXPERIMENTS[p.ev], runs = ML.experiment(p.ev, n, p.seed), steps = [];
    const marks = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter(m=> m <= n);
    const exact = p.ev==='heads' ? '1/2' : p.ev==='six' ? '1/6' : '6/36 = 1/6';
    marks.forEach((m, i)=>{ const r = runs[m - 1], hits = runs.slice(0, m).filter(x=> x.h).length, gap = Math.abs(r.freq - E.p);
      steps.push({note: i===0 ? `The question: how likely is it that ${E.name}? Try it once: ${runs[0].o}. ${runs[0].h ? 'A hit.' : 'Not a hit.'} One try says almost nothing.` : m < 20 ? `After ${m} tries: ${hits} hits, so a share of ${mlPctS(r.freq)}. It still jumps about.` : `After ${nqFmtSafe(m)} tries: ${nqFmtSafe(hits)} hits, a share of ${mlPctS(r.freq)}. The true chance is ${exact} ≈ ${mlPctS(E.p)}.`,
        why: i===0 ? 'Probability is the share of times something happens if you could repeat it forever.' : m===n ? 'The share settles near the true chance as tries pile up: the law of large numbers. It never stops wobbling completely.' : m===100 ? 'The gap between the share and the true chance shrinks roughly like 1 ÷ √(tries).' : '',
        view:{m, n, p:E.p, runs:runs.slice(Math.max(0, m - 40), m), path: runs.slice(0, m).map(x=> x.freq), ev:p.ev},
        calc:[`share = hits ÷ tries = ${hits} ÷ ${m} = ${mlNum(r.freq, 4)}`, `true chance = ${exact} = ${mlNum(E.p, 4)}`], metrics:[['Tries', nqFmtSafe(m)], ['Hits', nqFmtSafe(hits)], ['Share', mlPctS(r.freq)], ['True chance', mlPctS(E.p)], ['Gap', mlPctS(gap), gap > .05 ? 'warn' : 'ok']]}); });
    return {steps};
  },
  draw(v){
    const tiles = `<div class="ml-tiles">${v.runs.map((x, i)=> `<span class="ml-tile${x.h ? ' hit' : ''}">${mlE(x.o)}</span>`).join('')}</div>`;
    const P = mlPlot({W:560, H:300, x:[1, Math.max(10, v.n)], y:[0, 1], pad:[16, 16, 34, 44]});
    const LX = x => P.l + Math.log(x)/Math.log(Math.max(10, v.n))*(P.r - P.l);
    let g = `<g class="ml-axes">${[0, .25, .5, .75, 1].map(y=> `<line class="ml-grid" x1="${P.l}" x2="${P.r}" y1="${P.Y(y)}" y2="${P.Y(y)}"/><text class="ml-tick" x="${P.l - 6}" y="${P.Y(y) + 4}" text-anchor="end">${y*100}%</text>`).join('')}
      ${[1, 10, 100, 1000, 5000].filter(x=> x <= v.n).map(x=> `<text class="ml-tick" x="${LX(x)}" y="${P.b + 16}" text-anchor="middle">${x.toLocaleString('en-US')}</text>`).join('')}<text class="ml-axl" x="${P.r}" y="${P.H - 2}" text-anchor="end">tries (log scale)</text></g>`;
    g += `<line class="ml-true" x1="${P.l}" x2="${P.r}" y1="${P.Y(v.p)}" y2="${P.Y(v.p)}"/><text class="ml-lab c" x="${P.r - 4}" y="${P.Y(v.p) - 6}" text-anchor="end">true chance</text>`;
    const step = Math.max(1, Math.floor(v.path.length/300)); let d = '';
    v.path.forEach((f, i)=>{ if(i % step && i!==v.path.length - 1) return; d += (d ? 'L' : 'M') + LX(i + 1).toFixed(1) + ' ' + P.Y(f).toFixed(1); });
    g += `<path class="ml-curve a" d="${d}"/>` + `<circle data-k="head" class="ml-pt a" cx="${LX(v.m).toFixed(1)}" cy="${P.Y(v.path[v.m - 1]).toFixed(1)}" r="6"/>`;
    return mlStage([[tiles, 1, 'ml-pane-html'], [P.svg(g, 'Running share of hits'), 1.6]], 'col');
  },
};
export function nqFmtSafe(x){ return Math.round(x).toLocaleString('en-US'); }

/* ---------- 7. Conditional probability: shrink the world, then count ---------- */
export function mlDays(p){
  const r = ML.rng(p.seed*104729);
  return Array.from({length:100}, ()=>{ const cloud = r() < p.cloud/100; const rain = r() < (cloud ? p.rc : p.rs)/100; return {cloud, rain}; });
}
export function mlGridPos(i, cols, x0, y0, gap){ return [x0 + (i % cols)*gap, y0 + Math.floor(i/cols)*gap]; }
ML_SIMS['conditional-probability'] = {
  title:'Rain, given clouds', engine:'stats',
  controls:[
    {k:'cloud', type:'range', label:'Cloudy mornings (%)', min:10, max:90, step:5, def:40},
    {k:'rc', type:'range', label:'Rain on cloudy days (%)', min:0, max:100, step:5, def:60},
    {k:'rs', type:'range', label:'Rain on clear days (%)', min:0, max:100, step:5, def:10},
    {k:'seed', type:'range', label:'Seed', min:1, max:20, def:2},
  ],
  run(p){
    const days = mlDays(p), steps = [], N = days.length;
    const rain = days.filter(d=> d.rain).length, cloud = days.filter(d=> d.cloud).length, both = days.filter(d=> d.cloud && d.rain).length;
    const pr = rain/N, prc = cloud ? both/cloud : 0, pcr = rain ? both/rain : 0;
    steps.push({note:`A hundred days of weather. Dark tiles had a cloudy morning: ${cloud} of them.`, view:{days, mode:'all'}, calc:[`cloudy mornings: ${cloud} of ${N}`], metrics:[['Days', N], ['Cloudy mornings', cloud]]});
    steps.push({note:`Drops mark the days it rained: ${rain} of 100. So the chance of rain on a random day is P(rain) = ${rain}/100 = ${mlPctS(pr, 0)}.`, view:{days, mode:'rain'}, calc:[`P(rain) = ${rain} ÷ ${N} = ${mlNum(pr, 2)}`], metrics:[['Rainy days', rain], ['P(rain)', mlPctS(pr, 0)]]});
    steps.push({note:`Now you look outside and see clouds. Throw away every clear day: only the ${cloud} cloudy days are left to count.`, why:'"Given clouds" means: shrink the world to the cases where clouds happened, then count again.', view:{days, mode:'given-cloud'}, calc:[`new world: ${cloud} cloudy days`]});
    steps.push({note:`Among those ${cloud} cloudy days, ${both} had rain. So P(rain | cloudy) = ${both}/${cloud} = <b>${mlPctS(prc, 0)}</b>, against ${mlPctS(pr, 0)} on a random day.`, why:'The bar "|" is read "given". Knowing something changes the chances.',
      view:{days, mode:'given-cloud', count:true}, calc:[`P(rain | cloudy) = ${both} ÷ ${cloud} = ${mlNum(prc, 2)}`], metrics:[['Cloudy days', cloud], ['…that rained', both], ['P(rain | cloudy)', mlPctS(prc, 0)]]});
    steps.push({note:`Flip it round: of the ${rain} rainy days, ${both} began cloudy, so P(cloudy | rain) = ${both}/${rain} = <b>${mlPctS(pcr, 0)}</b>. Not the same number.`, why:'P(A | B) and P(B | A) are different questions. Mixing them up is one of the most common mistakes with chances.',
      view:{days, mode:'given-rain', count:true}, calc:[`P(cloudy | rain) = ${both} ÷ ${rain} = ${mlNum(pcr, 2)}`, `P(rain | cloudy) = ${mlNum(prc, 2)}`], metrics:[['P(cloudy | rain)', mlPctS(pcr, 0)], ['P(rain | cloudy)', mlPctS(prc, 0)]],
      deep:'Both come from the same count of days with clouds and rain: P(A | B) = P(A and B) ÷ P(B). Bayes\' theorem, next lesson, turns one into the other.'});
    return {steps};
  },
  draw(v){
    const W = 600, H = 380, gap = 34;
    const keep = d => v.mode==='given-cloud' ? d.cloud : v.mode==='given-rain' ? d.rain : true;
    let ki = 0, oi = 0, g = '';
    const kept = v.days.filter(keep).length;
    v.days.forEach((d, i)=>{
      const k = keep(d); let x, y;
      if(v.mode==='all' || v.mode==='rain'){ [x, y] = mlGridPos(i, 10, 40, 30, gap); }
      else if(k){ [x, y] = mlGridPos(ki++, 10, 40, 30, gap); }
      else { [x, y] = mlGridPos(oi++, 20, 400, 250, 9); }
      const hl = v.count && k && ((v.mode==='given-cloud' && d.rain) || (v.mode==='given-rain' && d.cloud));
      const cls = `ml-day${d.cloud ? ' cloud' : ''}${!k ? ' gone' : ''}${hl ? ' hit' : ''}`;
      const sz = k ? 26 : 7;
      g += `<rect data-k="d${i}" class="${cls}" x="${x}" y="${y}" width="${sz}" height="${sz}" rx="${k ? 5 : 2}"/>`;
      if(d.rain && v.mode!=='all' && k) g += `<path data-k="r${i}" class="ml-drop" d="M${x + 13} ${y + 6}C${x + 13} ${y + 6} ${x + 7} ${y + 14} ${x + 7} ${y + 17}A6 6 0 0 0 ${x + 19} ${y + 17}C${x + 19} ${y + 14} ${x + 13} ${y + 6} ${x + 13} ${y + 6}Z"/>`;
    });
    if(v.mode!=='all' && v.mode!=='rain') g += `<text class="ml-lab" x="400" y="238" text-anchor="start">set aside (${100 - kept} days)</text>`;
    const legend = `<div class="ml-legend"><span><i class="ml-sw cloud"></i>cloudy morning</span><span><i class="ml-sw clear"></i>clear morning</span><span><i class="ml-sw drop"></i>rained</span>${v.count ? '<span><i class="ml-sw hit"></i>counted</span>' : ''}</div>`;
    return mlStage([[`<svg class="ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="100 days">${g}</svg>${legend}`, 1, 'ml-pane-html']]);
  },
};

/* ---------- 8. Bayes' theorem: a positive test on a whole town ---------- */
ML_SIMS['bayes'] = {
  title:'A positive test, counted on 1,000 people', engine:'maths',
  controls:[
    {k:'prev', type:'range', label:'People who have the illness (%)', min:.5, max:30, step:.5, def:2, fmt:x=> x + '%'},
    {k:'sens', type:'range', label:'Test catches the illness (%)', min:50, max:100, step:1, def:95, fmt:x=> x + '%'},
    {k:'fp', type:'range', label:'Healthy people wrongly flagged (%)', min:0, max:20, step:.5, def:5, fmt:x=> x + '%'},
  ],
  run(p){
    const B = ML.bayesCounts(1000, p.prev/100, p.sens/100, p.fp/100), steps = [];
    steps.push({note:'A town of 1,000 people. A test for an illness comes back <b>positive</b> for you. How worried should you be?', why:'Most people guess "the test is 95% accurate, so 95%". Counting shows why that is wrong.', view:{B, stage:0}, metrics:[['People', '1,000']]});
    steps.push({note:`${p.prev}% have the illness: ${B.ill} people.`, view:{B, stage:1}, calc:[`1,000 × ${p.prev}% = ${B.ill}`], metrics:[['Ill', B.ill], ['Healthy', B.well]]});
    steps.push({note:`Test everyone. It catches ${p.sens}% of the ill (${B.tp} people), but it also wrongly flags ${p.fp}% of the healthy: <b>${B.fp}</b> people.`, why:'There are far more healthy people, so even a small false-alarm rate makes a big crowd.',
      view:{B, stage:2}, calc:[`true positives: ${B.ill} × ${p.sens}% = ${B.tp}`, `false positives: ${B.well} × ${p.fp}% = ${B.fp}`], metrics:[['Ill and flagged', B.tp, 'ok'], ['Healthy but flagged', B.fp, 'bad']]});
    steps.push({note:`You are one of the ${B.pos} flagged people. Of them only ${B.tp} are ill. So the chance you are ill is ${B.tp}/${B.pos} = <b>${mlPctS(B.posterior)}</b>.`,
      why: B.posterior < .5 ? 'When an illness is rare, most positives are false alarms. A second, independent test is the usual fix.' : 'With a common illness or a very clean test, a positive is strong evidence.',
      view:{B, stage:3}, calc:[`P(ill | positive) = ${B.tp} ÷ (${B.tp} + ${B.fp}) = ${mlNum(B.posterior, 3)}`], metrics:[['Flagged', B.pos], ['Really ill', B.tp], ['P(ill | positive)', mlPctS(B.posterior), B.posterior < .5 ? 'warn' : 'ok']]});
    steps.push({note:`Bayes' theorem is the same count written as a formula: P(ill | +) = P(+ | ill) × P(ill) ÷ P(+). It gives ${mlPctS(B.formula)}${Math.abs(B.formula - B.posterior) > .0005 ? ' (counting whole people rounds it slightly)' : ''}.`,
      why:'A spam filter does this for every word in an email: how likely is spam, given that this word appeared?',
      view:{B, stage:3, formula:true}, calc:[`= ${p.sens/100} × ${p.prev/100} ÷ (${p.sens/100} × ${p.prev/100} + ${p.fp/100} × ${mlNum(1 - p.prev/100, 3)})`, `= ${mlNum(B.formula, 4)}`], metrics:[['Bayes formula', mlPctS(B.formula)], ['Counted', mlPctS(B.posterior)]],
      deep:'P(ill) is called the prior (what you believed before the test), P(+ | ill) the likelihood, and P(ill | +) the posterior. Naive Bayes classifiers in the Algorithms track are built on this one formula.'});
    return {steps};
  },
  draw(v){
    const {B, stage} = v, W = 640, H = 330, cols = 40, s = 7.4;
    let g = '', iPos = 0, iNeg = 0;
    for(let i = 0; i < B.pop; i++){
      const ill = i < B.ill, pos = ill ? i < B.tp : i - B.ill < B.fp;
      let x, y, sz = s;
      if(stage < 3){ x = 12 + (i % cols)*(s + 1.4); y = 14 + Math.floor(i/cols)*(s + 1.4); }
      else if(pos){ const j = iPos++, cols = B.pos > 150 ? 16 : 10, big = B.pos > 150 ? 9 : 15; x = 410 + (j % cols)*(big + 3); y = 14 + Math.floor(j/cols)*(big + 3); sz = big; }
      else { const j = iNeg++; x = 12 + (j % cols)*(s + .6); y = 14 + Math.floor(j/cols)*(s + .6); }
      const cls = 'ml-person' + (stage >= 1 && ill ? ' ill' : '') + (stage >= 2 && pos ? ' pos' : '') + (stage >= 3 && !pos ? ' gone' : '');
      g += `<rect data-k="h${i}" class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sz}" height="${sz}" rx="${sz > 10 ? 3 : 2}"/>`;
    }
    if(stage >= 3) g += `<text class="ml-lab" x="410" y="${H - 8}" text-anchor="start">flagged: ${B.pos} people</text>`;
    const legend = `<div class="ml-legend"><span><i class="ml-sw ill"></i>ill</span><span><i class="ml-sw well"></i>healthy</span>${stage >= 2 ? '<span><i class="ml-sw pos"></i>test says positive</span>' : ''}</div>`;
    return mlStage([[`<svg class="ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="1,000 people">${g}</svg>${legend}`, 1, 'ml-pane-html']]) + (v.formula ? `<p class="ml-big tnum">P(ill | +) = ${mlPctS(B.formula)}</p>` : '');
  },
};

/* ---------- 9. Mean, median and variance: delivery times ---------- */
export const ML_DELIVERY = [22, 25, 27, 28, 30, 31, 33, 35, 38];  /* minutes: nine invented deliveries */
ML_SIMS['mean-median-variance'] = {
  title:'Nine deliveries and one late one', engine:'maths',
  controls:[{k:'late', type:'seg', label:'A tenth delivery', opts:[['0', 'None'], ['40', '40 min'], ['75', '75 min'], ['140', '140 min']], def:'75'}],
  run(p){
    const late = +p.late, xs = late ? [...ML_DELIVERY.slice(0, 4), late, ...ML_DELIVERY.slice(4)] : ML_DELIVERY.slice(), steps = [];
    const m = ML.mean(xs), md = ML.median(xs), vr = ML.variance(xs), base = ML.mean(ML_DELIVERY), bmd = ML.median(ML_DELIVERY);
    const sorted = [...xs].sort((a, b)=> a - b), n = xs.length;
    steps.push({note:`${n} deliveries, in the order they happened (minutes): ${xs.join(', ')}.`, view:{xs, stage:0}, calc:[`n = ${n}`]});
    steps.push({note:`The <b>mean</b> (the average) adds them up and divides: ${ML.sum(xs)} ÷ ${n} = <b>${mlNum(m, 1)}</b> minutes. It is the point where the dots would balance on a see-saw.`,
      why: late ? `Without the ${late}-minute delivery the mean was ${mlNum(base, 1)}. One value dragged it.` : 'The mean uses every value, so every value pulls on it.',
      view:{xs, stage:1, m}, calc:[`mean = (${xs.join(' + ')}) ÷ ${n} = ${mlNum(m, 2)}`], metrics:[['Mean', mlNum(m, 1) + ' min']]});
    steps.push({note:`The <b>median</b> lines them up in order and takes the middle${n % 2 ? '' : ' (the average of the two middle values)'}: <b>${mlNum(md, 1)}</b> minutes.`,
      why: late ? `It was ${mlNum(bmd, 1)} without the late delivery. The median barely moves, because the late one only counts as "one more on the right".` : 'Half the deliveries were quicker than the median and half slower.',
      view:{xs, stage:2, m, md, sorted:true}, calc:[`sorted: ${sorted.join(', ')}`, `middle → ${mlNum(md, 1)}`], metrics:[['Mean', mlNum(m, 1) + ' min'], ['Median', mlNum(md, 1) + ' min']]});
    steps.push({note:'How spread out are they? Measure how far each delivery is from the mean.', view:{xs, stage:3, m, md, sorted:true}, calc: sorted.slice(0, 4).map(x=> `${x} − ${mlNum(m, 1)} = ${mlNum(x - m, 1)}`).concat(['…'])});
    steps.push({note:`Square each distance (so minus signs don't cancel) and average the squares: the <b>variance</b> is ${mlNum(vr, 1)} minutes².`,
      why: late >= 75 ? 'Squaring makes far-away values count much more: the late delivery\'s square is bigger than all the others together.' : 'Big distances count more than small ones because they are squared.',
      view:{xs, stage:4, m, md, sorted:true}, calc:[`variance = average of (x − mean)² = ${mlNum(vr, 2)}`, `biggest square: ${mlNum(Math.max(...xs.map(x=> (x - m)**2)), 1)}`], metrics:[['Mean', mlNum(m, 1)], ['Median', mlNum(md, 1)], ['Variance', mlNum(vr, 1)]],
      deep:'The units of variance are "minutes squared", which is hard to picture. The next lesson takes the square root to get back to minutes: the standard deviation.'});
    return {steps};
  },
  draw(v){
    const lo = 15, hi = Math.max(45, ...v.xs) + 5, P = mlPlot({W:640, H:330, x:[lo, hi], y:[0, 10], pad:[20, 20, 36, 20]});
    let g = `<g class="ml-axes"><line class="ml-grid zero" x1="${P.l}" x2="${P.r}" y1="${P.Y(2)}" y2="${P.Y(2)}"/>`;
    for(let t = Math.ceil(lo/10)*10; t <= hi; t += hi > 100 ? 20 : 10) g += `<text class="ml-tick" x="${P.X(t)}" y="${P.Y(2) + 18}" text-anchor="middle">${t}</text>`;
    g += `<text class="ml-axl" x="${P.r}" y="${P.Y(2) + 34}" text-anchor="end">minutes</text></g>`;
    const order = v.sorted ? [...v.xs.keys()].sort((a, b)=> v.xs[a] - v.xs[b]) : [...v.xs.keys()];
    const rank = {}; order.forEach((ix, r)=> rank[ix] = r);
    v.xs.forEach((x, i)=>{
      const cy = v.sorted ? 2.6 + (rank[i] % 2)*.0 : 2.6;
      const isLate = !ML_DELIVERY.includes(x) || (v.xs.length > 9 && i===4);
      if(v.stage >= 4){ const real = Math.abs(P.X(x) - P.X(v.m)), side = Math.min(real, 230), x0 = x < v.m ? P.X(v.m) - side : P.X(v.m);
        g += `<rect data-k="sq${i}" class="ml-sq${isLate ? ' late' : ''}" x="${x0.toFixed(1)}" y="${(P.Y(cy) - side).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}"/>`;
        if(real > 230) g += `<text class="ml-lab b" x="${(x0 + side/2).toFixed(1)}" y="${(P.Y(cy) - side + 22).toFixed(1)}" text-anchor="middle">${mlNum((x - v.m)**2, 0)} min²: too big to draw</text>`; }
      if(v.stage >= 3) g += P.line('dv' + i, x, cy + .25*(rank[i] % 3), v.m, cy + .25*(rank[i] % 3), 'ml-res');
      g += P.dot('x' + i, x, cy, 'ml-pt' + (isLate ? ' b' : ''), 7);
      if(v.stage===0 || (v.sorted && v.stage===2)) g += `<text data-k="xl${i}" class="ml-tick" x="${P.X(x).toFixed(1)}" y="${(P.Y(cy) - 12 - (v.sorted ? (rank[i] % 2)*12 : (i % 2)*12)).toFixed(1)}" text-anchor="middle">${x}</text>`;
    });
    if(v.stage >= 1){ g += `<path data-k="fulcrum" class="ml-fulcrum" d="M${P.X(v.m).toFixed(1)} ${P.Y(2)}l-9 14h18z"/>` + P.text('ml', v.m, 8.4, `mean ${mlNum(v.m, 1)}`, 'ml-lab a'); g += P.line('mline', v.m, 2, v.m, 8, 'ml-mark a'); }
    if(v.stage >= 2){ g += P.line('mdline', v.md, 2, v.md, 7.2, 'ml-mark b') + P.text('mdl', v.md, 7.5, `median ${mlNum(v.md, 1)}`, 'ml-lab b'); }
    return mlStage([[P.svg(g, 'Delivery times'), 1]]);
  },
};

/* ---------- 10. Standard deviation: the typical distance from the mean ---------- */
ML_SIMS['standard-deviation'] = {
  title:'Two cafés, same average, different spread', engine:'stats',
  controls:[
    {k:'sb', type:'range', label:'Spread of café B (minutes)', min:.5, max:3.5, step:.5, def:2.5},
    {k:'n', type:'seg', label:'Orders each', opts:[['12', '12'], ['40', '40']], def:'12'},
    {k:'seed', type:'range', label:'Seed', min:1, max:20, def:5},
  ],
  run(p){
    /* waiting times cannot be negative: anything drawn below half a minute is counted as half a minute */
    const wait = (sd, seed)=> ML.normalSample(n, 8, sd, seed).map(x=> +Math.max(.5, x).toFixed(1));
    const n = +p.n, A = wait(.8, p.seed), Bv = wait(p.sb, p.seed + 100), steps = [];
    const S = xs => ({m:ML.mean(xs), v:ML.variance(xs), s:ML.std(xs), s1:ML.std(xs, 1), in1:xs.filter(x=> Math.abs(x - ML.mean(xs)) <= ML.std(xs)).length});
    const a = S(A), b = S(Bv);
    steps.push({note:`Two cafés, ${n} coffee orders each, waiting times in minutes. Café A averages ${mlNum(a.m, 1)} min, café B ${mlNum(b.m, 1)} min. ${Math.abs(a.m - b.m) < .75 ? 'Nearly the same average.' : 'Close averages.'} ${b.s > a.s*1.5 ? 'Yet B feels much less predictable.' : b.s < a.s/1.5 ? 'Yet B feels even steadier than A.' : 'Do their waits feel different?'}`, view:{A, Bv, a, b, stage:0}, metrics:[['Mean A', mlNum(a.m, 1)], ['Mean B', mlNum(b.m, 1)]]});
    steps.push({note:`Variance (last lesson) measures that: average squared distance from the mean. A: ${mlNum(a.v, 2)} min², B: ${mlNum(b.v, 2)} min².`, view:{A, Bv, a, b, stage:1}, calc:[`var A = ${mlNum(a.v, 3)}`, `var B = ${mlNum(b.v, 3)}`]});
    steps.push({note:`Take the square root to get back to minutes: the <b>standard deviation</b>. A: <b>${mlNum(a.s, 2)}</b> min, B: <b>${mlNum(b.s, 2)}</b> min. Read it as "a typical order is about this far from the average".`,
      why:'Standard deviation has the same units as the data, so you can draw it on the same ruler.', view:{A, Bv, a, b, stage:2}, calc:[`σ A = √${mlNum(a.v, 3)} = ${mlNum(a.s, 3)}`, `σ B = √${mlNum(b.v, 3)} = ${mlNum(b.s, 3)}`], metrics:[['σ A', mlNum(a.s, 2) + ' min'], ['σ B', mlNum(b.s, 2) + ' min']]});
    steps.push({note:`Shade one standard deviation either side of each mean. ${a.in1} of A's ${n} orders fall inside, and ${b.in1} of B's.`, why:'For bell-shaped data about two thirds land within one standard deviation. The next lesson shows why.',
      view:{A, Bv, a, b, stage:3}, calc:[`A within ±1σ: ${a.in1}/${n} = ${mlPctS(a.in1/n, 0)}`, `B within ±1σ: ${b.in1}/${n} = ${mlPctS(b.in1/n, 0)}`], metrics:[['A within 1σ', mlPctS(a.in1/n, 0)], ['B within 1σ', mlPctS(b.in1/n, 0)]]});
    steps.push({note:`One detail: these ${n} orders are a <b>sample</b>, not every order ever. Dividing by n − 1 instead of n corrects for that: B's sample standard deviation is ${mlNum(b.s1, 2)} instead of ${mlNum(b.s, 2)}.`,
      why:'A sample\'s own mean sits closer to its points than the true mean does, so dividing by n slightly underestimates the spread.', view:{A, Bv, a, b, stage:3},
      calc:[`B: √(Σ(x − mean)² ÷ ${n}) = ${mlNum(b.s, 3)}`, `B: √(Σ(x − mean)² ÷ ${n - 1}) = ${mlNum(b.s1, 3)}`], metrics:[['σ B (÷ n)', mlNum(b.s, 3)], ['s B (÷ n − 1)', mlNum(b.s1, 3)]],
      deep:'NumPy\'s <code>np.std(x)</code> divides by n; pandas\' <code>Series.std()</code> divides by n − 1. The same data gives two different answers, and both are documented.'});
    return {steps};
  },
  draw(v){
    const all = [...v.A, ...v.Bv], lo = Math.min(0, ...all) - 1, hi = Math.max(12, ...all) + 1, P = mlPlot({W:640, H:320, x:[lo, hi], y:[0, 4], pad:[14, 20, 34, 64]});
    let g = P.axes({nx:8, ny:1, xl:'minutes', noy:true});
    [['A', v.A, v.a, 2.9, 'a'], ['B', v.Bv, v.b, 1.1, 'b']].forEach(([nm, xs, s, y, c])=>{
      if(v.stage >= 3) g += `<rect data-k="band${nm}" class="ml-band ${c}" x="${P.X(s.m - s.s).toFixed(1)}" y="${P.Y(y + .6).toFixed(1)}" width="${(P.X(s.m + s.s) - P.X(s.m - s.s)).toFixed(1)}" height="${(P.Y(y - .6) - P.Y(y + .6)).toFixed(1)}"/>`;
      g += `<text class="ml-lab ${c}" x="${P.l - 10}" y="${P.Y(y) + 4}" text-anchor="end">café ${nm}</text>`;
      xs.forEach((x, i)=>{ g += P.dot(nm + i, x, y + ((i*7) % 5 - 2)*.09, 'ml-pt ' + c, 5); if(v.stage >= 1 && v.stage < 3) g += P.line(nm + 'd' + i, x, y + ((i*7) % 5 - 2)*.09, s.m, y + ((i*7) % 5 - 2)*.09, 'ml-res'); });
      g += P.line(nm + 'm', s.m, y - .7, s.m, y + .7, 'ml-mark ' + c);
      if(v.stage >= 2){ g += P.line(nm + 'sL', s.m - s.s, y + .75, s.m + s.s, y + .75, 'ml-span ' + c) + P.text(nm + 'st', s.m, y + .88, `σ = ${mlNum(s.s, 2)}`, 'ml-lab ' + c); }
    });
    return mlStage([[P.svg(g, 'Two spreads'), 1]]);
  },
};

/* ---------- 11. The normal distribution: a histogram that grows into a bell ---------- */
ML_SIMS['normal-distribution'] = {
  title:'Heights pile up into a bell', engine:'stats',
  controls:[
    {k:'mu', type:'range', label:'Average height (cm)', min:150, max:185, step:1, def:170},
    {k:'sd', type:'range', label:'Standard deviation (cm)', min:3, max:12, step:1, def:7},
    {k:'n', type:'select', label:'People', opts:[['500', '500'], ['2000', '2,000'], ['10000', '10,000']], def:'2000'},
    {k:'seed', type:'range', label:'Seed', min:1, max:20, def:1},
  ],
  run(p){
    const n = +p.n, xs = ML.normalSample(n, p.mu, p.sd, p.seed), lo = p.mu - 4*p.sd, hi = p.mu + 4*p.sd, bins = 32, w = (hi - lo)/bins, steps = [];
    const marks = [10, 50, 200, 1000, n].filter((m, i, a)=> m <= n && a.indexOf(m)===i);
    marks.forEach((m, i)=>{ const part = xs.slice(0, m), h = ML.histogram(part, lo, hi, bins), mm = ML.mean(part), ss = ML.std(part);
      steps.push({note: i===0 ? `Measure people one by one and drop each height into a bin ${mlNum(w, 1)} cm wide. After ${m} people the pile is lumpy.` : m===n ? `All ${nqFmtSafe(n)} people. The pile has taken the famous <b>bell shape</b>, centred on the average.` : `${nqFmtSafe(m)} people. A shape is appearing: most heights sit near the middle, few at the edges.`,
        why: i===0 ? 'Many small, independent causes added together (genes, food, sleep…) tend to make this bell shape.' : m===n ? 'That bell is the normal distribution. Two numbers describe it fully: its mean and its standard deviation.' : '',
        view:{h, m, lo, hi, w, mu:p.mu, sd:p.sd, stage:m===n ? 1 : 0}, calc:[`mean so far = ${mlNum(mm, 2)} cm`, `standard deviation so far = ${mlNum(ss, 2)} cm`], metrics:[['People', nqFmtSafe(m)], ['Mean', mlNum(mm, 1) + ' cm'], ['Std dev', mlNum(ss, 1) + ' cm']]}); });
    const within = k => xs.filter(x=> Math.abs(x - p.mu) <= k*p.sd).length/n;
    [1, 2, 3].forEach(k=>{ const share = within(k), exact = ML.normCdf(k) - ML.normCdf(-k);
      steps.push({note:`Within ${k} standard deviation${k > 1 ? 's' : ''} of the average (${p.mu - k*p.sd} to ${p.mu + k*p.sd} cm): <b>${mlPctS(share)}</b> of these people. The perfect bell says ${mlPctS(exact)}.`,
        why: k===1 ? 'About 68% within one, 95% within two, 99.7% within three: the 68-95-99.7 rule.' : k===3 ? 'So a value more than three standard deviations away is rare. Anomaly detectors use exactly this test.' : '',
        view:{h:ML.histogram(xs, lo, hi, bins), m:n, lo, hi, w, mu:p.mu, sd:p.sd, stage:1, band:k}, calc:[`counted: ${nqFmtSafe(Math.round(share*n))} ÷ ${nqFmtSafe(n)} = ${mlNum(share, 4)}`, `normal curve: ${mlNum(exact, 4)}`], metrics:[[`Within ${k}σ (counted)`, mlPctS(share)], [`Within ${k}σ (bell)`, mlPctS(exact)]]}); });
    return {steps};
  },
  draw(v){
    const ymax = Math.max(...v.h, 1, v.m*v.w*ML.normPdf(v.mu, v.mu, v.sd))*1.1, P = mlPlot({W:640, H:340, x:[v.lo, v.hi], y:[0, ymax], pad:[16, 16, 36, 50]});
    let g = P.axes({nx:8, ny:4, xl:'height (cm)', yl:'people'});
    if(v.band) g += `<rect data-k="band" class="ml-band a" x="${P.X(v.mu - v.band*v.sd).toFixed(1)}" y="${P.t}" width="${(P.X(v.mu + v.band*v.sd) - P.X(v.mu - v.band*v.sd)).toFixed(1)}" height="${P.b - P.t}"/>`;
    v.h.forEach((c, i)=>{ const x0 = v.lo + i*v.w, mid = x0 + v.w/2, inBand = v.band && Math.abs(mid - v.mu) <= v.band*v.sd;
      g += `<rect data-k="b${i}" class="ml-bar${inBand ? ' on' : ''}" x="${(P.X(x0) + 1).toFixed(1)}" y="${P.Y(c).toFixed(1)}" width="${(P.X(x0 + v.w) - P.X(x0) - 2).toFixed(1)}" height="${(P.b - P.Y(c)).toFixed(1)}"/>`; });
    if(v.stage >= 1) g += P.curve(x=> v.m*v.w*ML.normPdf(x, v.mu, v.sd), 'bell', 'ml-curve a', 120);
    return mlStage([[P.svg(g, 'Histogram of heights'), 1]]);
  },
};

/* ---------- 12. Derivatives: the slope at one point ---------- */
ML_SIMS['derivatives'] = {
  title:'Zoom in until the curve is straight', engine:'maths',
  controls:[
    {k:'fn', type:'seg', label:'Curve', opts:Object.entries(ML.FUNCS).map(([k, F])=> [k, F.name]), def:'square'},
    {k:'x', type:'range', label:'Point x', min:-2, max:2, step:.25, def:1},
  ],
  run(p){
    const F = ML.FUNCS[p.fn], x = p.x, d = F.d(x), steps = [];
    steps.push({note:`The curve y = ${F.tex}. At x = ${x} it is at height ${mlNum(F.f(x), 3)}. How steep is it right there?`, why:'A straight line has one slope everywhere. A curve has a different steepness at every point.', view:{x, h:null, fn:p.fn}, metrics:[['x', x], ['y', mlNum(F.f(x), 3)]]});
    [2, 1, .5, .1, .01].forEach((h, i)=>{ const s = ML.secant(F.f, x, h);
      steps.push({note:`Draw a straight line to a second point ${h} further along. Its slope is rise ÷ run = ${mlNum(F.f(x + h) - F.f(x), 4)} ÷ ${h} = <b>${mlNum(s, 4)}</b>.`,
        why: i===0 ? 'Two points far apart give only the average steepness between them.' : i===4 ? 'As the gap shrinks, the slope stops changing: it settles on one number.' : '',
        view:{x, h, fn:p.fn}, calc:[`slope = (f(${mlNum(x + h, 3)}) − f(${x})) ÷ ${h}`, `= (${mlNum(F.f(x + h), 4)} − ${mlNum(F.f(x), 4)}) ÷ ${h} = ${mlNum(s, 4)}`], metrics:[['Gap h', h], ['Slope of the line', mlNum(s, 4)], ['Exact slope', mlNum(d, 4)], ['Difference', mlNum(Math.abs(s - d), 4)]]}); });
    steps.push({note:`That number is the <b>derivative</b>: the slope at exactly x = ${x}. For y = ${F.tex} the rule is ${F.dtex}, which gives <b>${mlNum(d, 4)}</b> here.`,
      why: Math.abs(d) < 1e-9 ? 'A slope of 0 means flat: a top or a bottom. Training a model is a hunt for the flat bottom of a curve.' : d > 0 ? 'Positive: going right, the curve climbs.' : 'Negative: going right, the curve falls.',
      view:{x, h:0, fn:p.fn}, calc:[`f'(x) = ${F.dtex}`, `f'(${x}) = ${mlNum(d, 4)}`], metrics:[['Derivative', mlNum(d, 4)]]});
    const xs = [F.lo*.8, F.lo*.4, 0, F.hi*.4, F.hi*.8].map(t=> +t.toFixed(2));
    xs.forEach(t=>{ const dd = F.d(t); steps.push({note:`Slide along the curve. At x = ${t} the slope is ${mlNum(dd, 3)}: ${Math.abs(dd) < .05 ? 'flat' : dd > 0 ? 'uphill' : 'downhill'}.`, view:{x:t, h:0, fn:p.fn}, calc:[`f'(${t}) = ${mlNum(dd, 4)}`], metrics:[['x', t], ['Slope', mlNum(dd, 3), Math.abs(dd) < .05 ? 'ok' : '']]}); });
    return {steps};
  },
  draw(v){
    const F = ML.FUNCS[v.fn], ys = []; for(let i = 0; i <= 60; i++) ys.push(F.f(F.lo + (F.hi - F.lo)*i/60));
    const P = mlPlot({W:600, H:380, x:[F.lo, F.hi], y:[Math.min(...ys) - .8, Math.max(...ys) + .8], clip:true});
    let g = P.axes({nx:7, ny:6}) + P.curve(F.f, 'f', 'ml-curve');
    const x = v.x, y = F.f(x);
    if(v.h){ const x2 = x + v.h, y2 = F.f(x2), s = (y2 - y)/v.h, span = (F.hi - F.lo);
      g += P.line('sec', x - span, y - span*s, x + span, y + span*s, 'ml-fit b') + P.dot('q', x2, y2, 'ml-pt b', 6) + P.line('run', x, y, x2, y, 'ml-res') + P.line('rise', x2, y, x2, y2, 'ml-res'); }
    else { const s = F.d(x), span = (F.hi - F.lo); g += P.line('sec', x - span, y - span*s, x + span, y + span*s, 'ml-fit a') + P.dot('q', x, y, 'ml-pt b', 0); g += P.line('run', x, y, x, y, 'ml-res') + P.line('rise', x, y, x, y, 'ml-res'); }
    g += P.dot('p', x, y, 'ml-pt a', 7);
    return mlStage([[P.svg(g, 'A curve and a slope'), 1]]);
  },
};

/* a surface drawn as a heat map seen from above: the deeper the colour, the lower the ground */
export function mlHeat(P, S, k, n=36){
  let g = '', lo = Infinity, hi = -Infinity; const v = [];
  for(let i = 0; i < n; i++) for(let j = 0; j < n; j++){ const x = P.x0 + (i + .5)*(P.x1 - P.x0)/n, y = P.y0 + (j + .5)*(P.y1 - P.y0)/n, z = S.f(x, y); v.push([i, j, z]); lo = Math.min(lo, z); hi = Math.max(hi, z); }
  const cw = (P.r - P.l)/n, ch = (P.b - P.t)/n, sorted = v.map(x=> x[2]).sort((a, b)=> a - b), rank = z => { let a = 0, b = sorted.length; while(a < b){ const m = (a + b) >> 1; if(sorted[m] < z) a = m + 1; else b = m; } return a/sorted.length; };
  /* colour by rank, not by raw height, so a steep corner does not wash out the valley floor */
  v.forEach(([i, j, z])=>{ const t = rank(z); g += `<rect class="ml-heat" x="${(P.l + i*cw).toFixed(1)}" y="${(P.b - (j + 1)*ch).toFixed(1)}" width="${(cw + .4).toFixed(1)}" height="${(ch + .4).toFixed(1)}" style="opacity:${(.04 + .5*(1 - t)**1.6).toFixed(3)}"/>`; });
  return `<g data-k="${k}" class="ml-heatmap">${g}</g>`;
}

/* ---------- 13. Partial derivatives: slice the surface one way, then the other ---------- */
ML_SIMS['partial-derivatives'] = {
  title:'One slope per direction', engine:'maths',
  controls:[
    {k:'x', type:'range', label:'Point x', min:-1.5, max:2.5, step:.5, def:2},
    {k:'y', type:'range', label:'Point y', min:-1.5, max:1.5, step:.5, def:1},
  ],
  run(p){
    const S = ML.BOWL, x = p.x, y = p.y, fx = S.dx(x, y), fy = S.dy(x, y), h = 1e-4, nx = (S.f(x + h, y) - S.f(x - h, y))/(2*h), ny = (S.f(x, y + h) - S.f(x, y - h))/(2*h), steps = [];
    steps.push({note:`A surface with two inputs: f(x, y) = ${S.tex}. Seen from above, darker means lower. We stand at (${mlNum(x)}, ${mlNum(y)}), height ${mlNum(S.f(x, y), 3)}.`, why:'A model\'s error depends on many numbers at once, so its "curve" is really a surface like this one, in many directions.', view:{x, y, cut:null}, metrics:[['Height', mlNum(S.f(x, y), 3)]]});
    steps.push({note:`Freeze y at ${mlNum(y)} and walk only in the x direction. The surface becomes an ordinary curve, f(x, ${mlNum(y)}).`, view:{x, y, cut:'x'}, calc:[`f(x, ${y}) = x² + ${mlNum(2*y*y)} + ${y}x − 2x`]});
    steps.push({note:`Its slope at x = ${mlNum(x)} is the <b>partial derivative</b> ∂f/∂x = ${S.dxtex} = <b>${mlNum(fx, 3)}</b>.`, why:'"Partial" because only one input moves; the others are held still.',
      view:{x, y, cut:'x', tan:true}, calc:[`∂f/∂x = ${S.dxtex} = 2×${x} + ${y} − 2 = ${mlNum(fx, 4)}`, `check, tiny step: ${mlNum(nx, 4)}`], metrics:[['∂f/∂x', mlNum(fx, 3)]]});
    steps.push({note:`Now freeze x at ${mlNum(x)} and walk in the y direction: another curve, f(${mlNum(x)}, y).`, view:{x, y, cut:'y'}, calc:[`f(${x}, y) = ${mlNum(x*x - 2*x)} + 2y² + ${x}y`]});
    steps.push({note:`Its slope is ∂f/∂y = ${S.dytex} = <b>${mlNum(fy, 3)}</b>.`, why:'One partial derivative per input. A model with a million weights has a million of them, and backpropagation computes them all in one pass.',
      view:{x, y, cut:'y', tan:true}, calc:[`∂f/∂y = ${S.dytex} = 4×${y} + ${x} = ${mlNum(fy, 4)}`, `check, tiny step: ${mlNum(ny, 4)}`], metrics:[['∂f/∂x', mlNum(fx, 3)], ['∂f/∂y', mlNum(fy, 3)]],
      deep:'"Check, tiny step" nudges x (or y) by 0.0001 each way and measures the change. It matches the rule, which is how libraries test their derivative code (a "gradient check").'});
    return {steps};
  },
  draw(v){
    const S = ML.BOWL, P = mlPlot({W:400, H:380, x:[-2.5, 3], y:[-2, 2], clip:true});
    let g = mlHeat(P, S, 'heat') + P.axes({nx:5, ny:4, xl:'x', yl:'y'});
    if(v.cut==='x') g += P.line('cut', -2.5, v.y, 3, v.y, 'ml-cut');
    else if(v.cut==='y') g += P.line('cut', v.x, -2, v.x, 2, 'ml-cut');
    else g += P.line('cut', v.x, v.y, v.x, v.y, 'ml-cut');
    g += P.dot('p', v.x, v.y, 'ml-pt a', 7);
    let side = '';
    if(v.cut){ const along = v.cut==='x', fn = t => along ? S.f(t, v.y) : S.f(v.x, t), lo = along ? -2.5 : -2, hi = along ? 3 : 2, at = along ? v.x : v.y;
      const ys = []; for(let i = 0; i <= 40; i++) ys.push(fn(lo + (hi - lo)*i/40));
      const Q = mlPlot({W:360, H:380, x:[lo, hi], y:[Math.min(...ys) - 1, Math.max(...ys) + 1], clip:true});
      let q = Q.axes({nx:5, ny:5, xl:along ? 'x' : 'y', yl:'f'}) + Q.curve(fn, 'slice', 'ml-curve');
      const s = along ? S.dx(v.x, v.y) : S.dy(v.x, v.y), y0 = fn(at), span = hi - lo;
      if(v.tan) q += Q.line('tan', at - span, y0 - span*s, at + span, y0 + span*s, 'ml-fit a');
      q += Q.dot('sp', at, y0, 'ml-pt a', 7);
      side = Q.svg(q, along ? 'Slice along x' : 'Slice along y');
    }
    return mlStage([[P.svg(g, 'Surface from above'), 1], [side || '<p class="ml-hint">Pick a direction to slice.</p>', 1]]);
  },
};

/* ---------- 14. Gradients: the arrow that points uphill ---------- */
ML_SIMS['gradients'] = {
  title:'The arrow that points uphill', engine:'maths',
  controls:[
    {k:'surf', type:'seg', label:'Surface', opts:[['bowl', 'A bowl'], ['hill', 'Hills and valleys']], def:'bowl'},
    {k:'x', type:'range', label:'Point x', min:-2, max:2.5, step:.5, def:-1.5},
    {k:'y', type:'range', label:'Point y', min:-1.5, max:1.5, step:.5, def:1.5},
  ],
  run(p){
    const S = p.surf==='bowl' ? ML.BOWL : ML.HILL, x = p.x, y = p.y, gx = S.dx(x, y), gy = S.dy(x, y), L = Math.hypot(gx, gy), steps = [];
    steps.push({note:`Standing at (${mlNum(x)}, ${mlNum(y)}) on f = ${S.tex}. Which way is steepest?`, view:{surf:p.surf, x, y, stage:0}, metrics:[['Height here', mlNum(S.f(x, y), 3)]]});
    steps.push({note:`Put the two partial derivatives side by side: [∂f/∂x, ∂f/∂y] = [${mlNum(gx, 2)}, ${mlNum(gy, 2)}]. That vector is the <b>gradient</b>, and as an arrow it points straight uphill.`,
      why:'No other direction climbs faster. Its length says how steep the climb is.', view:{surf:p.surf, x, y, stage:1}, calc:[`∂f/∂x = ${S.dxtex} = ${mlNum(gx, 3)}`, `∂f/∂y = ${S.dytex} = ${mlNum(gy, 3)}`, `steepness = √(${mlNum(gx, 2)}² + ${mlNum(gy, 2)}²) = ${mlNum(L, 3)}`], metrics:[['Gradient', `[${mlNum(gx, 2)}, ${mlNum(gy, 2)}]`], ['Steepness', mlNum(L, 3)]]});
    steps.push({note:'Every point has its own gradient. Here are the arrows across the whole map: long where it is steep, tiny near the flat bottom.', view:{surf:p.surf, x, y, stage:2}, calc:['arrows drawn at a 7 × 7 grid, each scaled by the same factor']});
    steps.push({note:`To go <b>down</b>, walk the opposite way: −gradient = [${mlNum(-gx, 2)}, ${mlNum(-gy, 2)}].`, why:'Downhill is what training wants: the height is the model\'s error, and lower is better.', view:{surf:p.surf, x, y, stage:3}, calc:[`−∇f = [${mlNum(-gx, 3)}, ${mlNum(-gy, 3)}]`]});
    const path = ML.descend2(S, x, y, .1, 12);
    [1, 3, 6, 12].forEach(k=>{ const q = path[Math.min(k, path.length - 1)];
      steps.push({note:`Take small steps against the gradient, measuring a fresh gradient each time. After ${k} step${k > 1 ? 's' : ''} you are at (${mlNum(q[0], 2)}, ${mlNum(q[1], 2)}), height ${mlNum(q[2], 3)}.`,
        why: k===12 ? (p.surf==='hill' ? 'On a hilly surface you reach the bottom of the nearest valley, which may not be the lowest one. Start somewhere else and see.' : 'The steps shrink by themselves near the bottom, because the slope gets gentler. This is gradient descent, the next lessons.') : '',
        view:{surf:p.surf, x, y, stage:4, path:path.slice(0, k + 1)}, calc:[`step: (x, y) ← (x, y) − 0.1 × gradient`, `height ${mlNum(path[0][2], 3)} → ${mlNum(q[2], 3)}`], metrics:[['Steps', k], ['Height', mlNum(q[2], 3)], ['Gradient length', mlNum(Math.hypot(S.dx(q[0], q[1]), S.dy(q[0], q[1])), 3)]]}); });
    return {steps};
  },
  draw(v){
    const S = v.surf==='bowl' ? ML.BOWL : ML.HILL, P = mlPlot({W:560, H:420, x:[-2.5, 3], y:[-2, 2], clip:true});
    let g = mlHeat(P, S, 'heat') + P.axes({nx:5, ny:4, xl:'x', yl:'y'});
    /* the field: every arrow points along its gradient; its length grows with steepness (scaled to the steepest arrow shown) */
    if(v.stage >= 2){ const pts = []; for(let i = 0; i < 7; i++) for(let j = 0; j < 7; j++){ const x = -2.15 + i*.82, y = -1.7 + j*.57; pts.push([i, j, x, y, S.dx(x, y), S.dy(x, y)]); }
      const top = Math.max(...pts.map(q=> Math.hypot(q[4], q[5])));
      pts.forEach(([i, j, x, y, gx, gy])=>{ const L = Math.hypot(gx, gy) || 1, len = .08 + .3*L/top; g += P.arrow('f' + i + j, x, y, x + gx/L*len, y + gy/L*len, 'field'); }); }
    const gx = S.dx(v.x, v.y), gy = S.dy(v.x, v.y), L = Math.hypot(gx, gy) || 1, k = .9/Math.max(1, L)*Math.min(L, 1.6);
    if(v.stage >= 1 && v.stage < 4) g += P.arrow('g', v.x, v.y, v.x + gx/L*k, v.y + gy/L*k, v.stage===3 ? 'b dim' : 'b');
    if(v.stage===3) g += P.arrow('ng', v.x, v.y, v.x - gx/L*k, v.y - gy/L*k, 'a');
    if(v.path){ g += `<path class="ml-path" d="M${v.path.map(q=> P.X(q[0]).toFixed(1) + ' ' + P.Y(q[1]).toFixed(1)).join('L')}"/>`; v.path.forEach((q, i)=> g += `<circle class="ml-pt dim" cx="${P.X(q[0]).toFixed(1)}" cy="${P.Y(q[1]).toFixed(1)}" r="3"/>`); const q = v.path[v.path.length - 1]; g += P.dot('p', q[0], q[1], 'ml-pt a', 7); }
    else g += P.dot('p', v.x, v.y, 'ml-pt a', 7);
    return mlStage([[P.svg(g, 'Gradient arrows'), 1]]);
  },
};

/* ---------- 15. Loss functions: one number for "how wrong" ---------- */
export const ML_LOSS_PTS = {xs:[1, 2, 3, 4, 5, 6, 7, 8], ys:[2.1, 2.9, 4.2, 4.8, 6.1, 7.2, 7.8, 9.1]};
ML_SIMS['loss-functions'] = {
  title:'Scoring a line: squares or distances', engine:'maths',
  controls:[
    {k:'loss', type:'seg', label:'Loss', opts:[['mse', 'Mean squared error'], ['mae', 'Mean absolute error']], def:'mse'},
    {k:'out', type:'seg', label:'Outlier', opts:[['0', 'None'], ['1', 'One wild point']], def:'0'},
    {k:'w', type:'range', label:'Your line: slope', min:0, max:2, step:.1, def:.5},
    {k:'b', type:'range', label:'Your line: start height', min:-2, max:5, step:.5, def:3},
  ],
  run(p){
    const xs = ML_LOSS_PTS.xs.slice(), ys = ML_LOSS_PTS.ys.slice(); if(p.out==='1') ys[6] = 18;
    const L = p.loss==='mse' ? ML.mse : ML.mae, nm = p.loss==='mse' ? 'mean squared error' : 'mean absolute error', steps = [];
    const pred = ML.predictLine(p.w, p.b, xs), res = ys.map((y, i)=> y - pred[i]), loss = L(ys, pred);
    steps.push({note:`Eight measurements and your guess at a line through them: ${mlLineTxt(p.w, p.b)}. How wrong is it, as one number?`, why:'Training needs a single score to push down. That score is the loss.', view:{xs, ys, w:p.w, b:p.b, stage:0, loss:p.loss}});
    steps.push({note:'For each point, the miss (the <b>residual</b>) is the gap between the real value and the line.', view:{xs, ys, w:p.w, b:p.b, stage:1, loss:p.loss}, calc: res.slice(0, 4).map((r, i)=> `point ${i + 1}: ${ys[i]} − ${mlNum(pred[i], 2)} = ${mlNum(r, 2)}`).concat(['…'])});
    steps.push({note: p.loss==='mse' ? `Mean squared error squares every miss (draw each as a square) and averages the areas: <b>${mlNum(loss, 3)}</b>.` : `Mean absolute error ignores the sign and averages the distances: <b>${mlNum(loss, 3)}</b>.`,
      why: p.loss==='mse' ? 'A miss twice as big costs four times as much, so MSE hates big misses.' : 'Every unit of miss costs the same, so one big miss cannot dominate.',
      view:{xs, ys, w:p.w, b:p.b, stage:2, loss:p.loss}, calc:[p.loss==='mse' ? `MSE = (${res.map(r=> mlNum(r, 1) + '²').join(' + ')}) ÷ 8` : `MAE = (${res.map(r=> '|' + mlNum(r, 1) + '|').join(' + ')}) ÷ 8`, `= ${mlNum(loss, 4)}`], metrics:[['Your line', mlLineTxt(p.w, p.b)], [nm, mlNum(loss, 3)]]});
    /* the best line for this loss: exact least squares for MSE; for MAE a fine grid search (MAE has no simple formula) */
    let best;
    if(p.loss==='mse') best = ML.leastSquares(xs, ys);
    else { best = {w:0, b:0, l:Infinity}; for(let w = 0; w <= 3.0001; w += .01) for(let b = -4; b <= 6.0001; b += .02){ const l = ML.mae(ys, ML.predictLine(w, b, xs)); if(l < best.l - 1e-12) best = {w:+w.toFixed(2), b:+b.toFixed(2), l}; } }
    const bl = L(ys, ML.predictLine(best.w, best.b, xs));
    steps.push({note:`The line with the lowest ${nm} is ${mlLineTxt(best.w, best.b)}, with a loss of <b>${mlNum(bl, 3)}</b>. Watch your line move there.`,
      why: p.out==='1' ? (p.loss==='mse' ? 'With MSE the one wild point drags the whole line up towards it, because its square is huge.' : 'With MAE the line stays with the crowd and mostly ignores the wild point.') : 'Without odd points, both losses pick nearly the same line.',
      view:{xs, ys, w:best.w, b:best.b, stage:2, loss:p.loss}, calc:[p.loss==='mse' ? 'best line = least squares (exact formula)' : 'best line = searched over slopes 0 to 3 and heights −4 to 6', `loss ${mlNum(loss, 3)} → ${mlNum(bl, 3)}`], metrics:[['Best line', mlLineTxt(best.w, best.b)], [nm, mlNum(bl, 3), 'ok']],
      deep:'For yes/no answers the usual loss is log loss (cross-entropy): it punishes a confident wrong answer hardest. It appears in the logistic regression lesson.'});
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:600, H:400, x:[0, 9], y:[-1, Math.max(...v.ys) + 2], clip:true});
    let g = P.axes({nx:9, ny:5});
    const pred = ML.predictLine(v.w, v.b, v.xs);
    v.xs.forEach((x, i)=>{ const y = v.ys[i], q = pred[i];
      if(v.stage >= 2 && v.loss==='mse'){ const side = Math.abs(P.Y(y) - P.Y(q)); g += `<rect data-k="sq${i}" class="ml-sq" x="${P.X(x).toFixed(1)}" y="${Math.min(P.Y(y), P.Y(q)).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}"/>`; }
      if(v.stage >= 1) g += P.line('r' + i, x, y, x, q, 'ml-res' + (v.stage >= 2 && v.loss==='mae' ? ' thick' : '')); });
    g += P.line('fit', 0, v.b, 9, v.w*9 + v.b, 'ml-fit a');
    v.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.ys[i], 'ml-pt' + (v.ys[i] > 15 ? ' b' : ''), 6));
    return mlStage([[P.svg(g, 'Points, a line and its misses'), 1]]);
  },
};

/* ---------- 16. Gradient descent: watch a line learn ---------- */
export const ML_GD_RATES = [['0.005', 'Tiny (0.005)'], ['0.04', 'Good (0.04)'], ['0.1', 'Bold (0.1)'], ['0.12', 'Too big (0.12)']];
ML_SIMS['gradient-descent'] = {
  title:'Watch a line learn', engine:'train',
  controls:[
    {k:'rate', type:'seg', label:'Learning rate', opts:ML_GD_RATES, def:'0.04'},
    {k:'w0', type:'range', label:'Starting slope', min:-2, max:5, step:.5, def:-1},
    {k:'b0', type:'range', label:'Starting height', min:-5, max:12, step:1, def:8},
    {k:'seed', type:'range', label:'Data (seed)', min:1, max:12, def:7},
  ],
  run(p){
    const D = ML.lineData(12, 3, 2, 1.2, p.seed, 0, 5), rate = +p.rate, N = 200, hist = ML.fitLine(D.xs, D.ys, p.w0, p.b0, rate, N), best = ML.leastSquares(D.xs, D.ys), bestL = ML.mse(D.ys, ML.predictLine(best.w, best.b, D.xs)), steps = [];
    const blew = hist.some(h=> !isFinite(h.loss) || h.loss > 1e6) || hist[hist.length - 1].loss > hist[0].loss;
    const picks = [0, 1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 150, 200].filter(i=> i < hist.length);
    if(!picks.includes(hist.length - 1)) picks.push(hist.length - 1);
    picks.forEach((i, k)=>{ const h = hist[i], nx = hist[i + 1];
      const upd = nx ? [`gradient: ∂loss/∂w = ${mlNum(h.gw, 3)}, ∂loss/∂b = ${mlNum(h.gb, 3)}`, `w ← ${mlNum(h.w, 3)} − ${rate} × ${mlNum(h.gw, 3)} = ${mlNum(nx.w, 3)}`, `b ← ${mlNum(h.b, 3)} − ${rate} × ${mlNum(h.gb, 3)} = ${mlNum(nx.b, 3)}`] : [];
      let note;
      if(k===0) note = `Twelve points and a first guess: ${mlLineTxt(h.w, h.b)}. Its mean squared error is <b>${mlNum(h.loss, 2)}</b>. The red lines are the misses.`;
      else if(k===1) note = `Step 1. Measure the gradient of the loss, then nudge the slope and the height a little <b>against</b> it. The line tilts and the loss drops to ${mlNum(h.loss, 2)}.`;
      else if(blew && h.loss > hist[0].loss && i!==hist.length - 1) note = `Step ${i}: the loss is ${mlNum(h.loss, 2)} and growing. Each step jumps right over the bottom and lands higher up the other side.`;
      else if(i===hist.length - 1) note = blew ? `Step ${i}: the line has flown off. The learning rate is too big, so training <b>diverged</b>.` : `Step ${i}: ${mlLineTxt(h.w, h.b)}, loss ${mlNum(h.loss, 3)}. The exact best line has loss ${mlNum(bestL, 3)}${h.loss - bestL < .01 ? ': descent found it.' : ', so a few more steps would still help.'}`;
      else note = `Step ${i}: ${mlLineTxt(h.w, h.b)}, loss ${mlNum(h.loss, 3)}.`;
      const why = k===0 ? 'The loss depends on two numbers, w and b. The right-hand map shows that loss for every possible pair: the bottom of the bowl is the best line.'
        : k===1 ? 'The gradient points uphill on the loss bowl, so stepping against it goes downhill. The learning rate sets the step size.'
        : k===4 && !blew ? (rate < .01 ? 'With a tiny learning rate every step is safe but small, so it takes many of them.' : rate > .07 ? 'With a bold learning rate the path zig-zags across the narrow valley of the bowl.' : 'The steps shrink on their own as the bowl flattens near the bottom.') : '';
      steps.push({note, why, view:{D, w:h.w, b:h.b, i, path:hist.slice(0, i + 1).map(x=> [x.w, x.b]), losses:hist.slice(0, i + 1).map(x=> x.loss), best, N:Math.max(...picks)},
        calc:[`loss = mean of (y − (w·x + b))² = ${mlNum(h.loss, 4)}`, ...upd], metrics:[['Step', i], ['Slope w', mlNum(h.w, 3)], ['Height b', mlNum(h.b, 3)], ['Loss (MSE)', mlNum(h.loss, 3), blew && i > 0 ? 'bad' : ''], ['Best possible', mlNum(bestL, 3)]],
        deep: k===0 ? `The data was made from y = 3x + 2 plus seeded noise, so the best line found by least squares is ${mlLineTxt(best.w, best.b, 3)}, not exactly 3 and 2.` : ''});
    });
    return {steps};
  },
  draw(v){
    const P = mlPlot({W:520, H:400, x:[0, 5.5], y:[-4, 22]});
    let g = P.axes({nx:5, ny:7, xl:'x', yl:'y'});
    const pred = ML.predictLine(v.w, v.b, v.D.xs);
    v.D.xs.forEach((x, i)=> g += P.line('r' + i, x, v.D.ys[i], x, pred[i], 'ml-res bad'));
    g += P.line('fit', 0, v.b, 5.5, v.w*5.5 + v.b, 'ml-fit a');
    v.D.xs.forEach((x, i)=> g += P.dot('p' + i, x, v.D.ys[i], 'ml-pt', 6));
    /* the loss bowl over (w, b), with the path walked so far */
    const Q = mlPlot({W:360, H:250, x:[-2.5, 6], y:[-6, 13], pad:[16, 12, 30, 36]});
    const S = {f:(w, b)=> Math.log1p(ML.mse(v.D.ys, ML.predictLine(w, b, v.D.xs)))};
    let q = mlHeat(Q, S, 'bowl', 24) + Q.axes({nx:4, ny:4, xl:'slope w', yl:'height b'});
    q += `<circle class="ml-star" cx="${Q.X(v.best.w).toFixed(1)}" cy="${Q.Y(v.best.b).toFixed(1)}" r="5"/>`;
    const cl = ([w, b])=> [Math.max(-2.5, Math.min(6, w)), Math.max(-6, Math.min(13, b))];
    q += `<path class="ml-path" d="M${v.path.map(cl).map(([w, b])=> Q.X(w).toFixed(1) + ' ' + Q.Y(b).toFixed(1)).join('L')}"/>`;
    const [cw, cb] = cl([v.w, v.b]); q += Q.dot('wb', cw, cb, 'ml-pt a', 6);
    /* the loss curve so far */
    const top = Math.max(...v.losses.filter(isFinite).slice(0, 1), 1), R = mlPlot({W:360, H:150, x:[0, Math.max(10, v.N)], y:[0, top*1.05], pad:[12, 12, 26, 36]});
    let r = R.axes({nx:4, ny:2, xl:'step'});
    r += `<path class="ml-curve a" d="M${v.losses.map((l, i)=> R.X(i).toFixed(1) + ' ' + R.clampY(R.Y(Math.min(l, top*1.05))).toFixed(1)).join('L')}"/>`;
    r += R.dot('lh', v.i, Math.min(v.losses[v.losses.length - 1], top*1.05), 'ml-pt a', 5);
    if(v.mini) return mlStage([[P.svg(g, 'The data and the line'), 1]]);
    return mlStage([[P.svg(g, 'The data and the line'), 1.45], [`<div class="ml-stack"><p class="ml-cap">Loss for every slope and height</p>${Q.svg(q, 'Loss bowl')}<p class="ml-cap">Loss so far</p>${R.svg(r, 'Loss curve')}</div>`, 1]]);
  },
};
