/* 21-algo.js: the simulation engine behind the DSA section (27-dsa.js) and its first twelve simulations.
   Each visualizer shows real Python code and a JavaScript mirror of it that records one step per line run:
   the line, the variables, a picture of the data, and a sentence on what happened. The e2e test
   tests/e2e/check_algos.cjs runs the same Python in Skulpt and checks it prints what the mirror says.
   "Run it in the editor" opens that Python, with the current input, in the real editor. */

/* code with #@tags at line ends: tags name lines, so a trace says T.s('mid', ...) instead of a line number */
function alCode(src){
  const lines = [], L = {};
  src.replace(/^\n+|\s+$/g, '').split('\n').forEach((t, i)=>{
    const m = t.match(/\s*(?:#|\/\/)@(\w+)\s*$/);
    if(m){ L[m[1]] = i + 1; t = t.slice(0, m.index); }
    lines.push(t);
  });
  return {lines, L};
}
const pyList = a => '[' + a.join(', ') + ']';
const pyStrList = a => '[' + a.map(x=> `'${x}'`).join(', ') + ']';
const pyDict = m => '{' + [...m].map(([k, v])=> `${k}: ${v}`).join(', ') + '}';
const alRint = (n, lo, hi)=> Array.from({length:n}, ()=> lo + Math.floor(Math.random()*(hi - lo + 1)));
const alSortedUniq = (n, lo, hi)=>{ const s = new Set(); while(s.size < n) s.add(lo + Math.floor(Math.random()*(hi - lo + 1))); return [...s].sort((a,b)=>a-b); };

/* ---------- pictures ---------- */
function alCells(a, o={}){
  const cls = Object.assign({}, o.cls || {}), ptr = o.ptr || {}, f = o.fmt || String;
  /* a run of window cells gets a start and an end, so the stage can draw one frame around the whole window */
  const inWin = i => /(^| )win( |$)/.test(cls[i] || '');
  a.forEach((_, i)=>{ if(inWin(i)){ if(!inWin(i - 1)) alAdd(cls, i, 'ws'); if(!inWin(i + 1)) alAdd(cls, i, 'we'); } });
  return `<div class="al-cells${o.small ? ' sm' : ''}" style="--n:${a.length}" role="img" aria-label="${esc(o.label || 'List: ' + a.map(f).join(', '))}">` + a.map((v, i)=>
    `<div class="al-cell ${cls[i] || ''}"${o.keys ? ` data-k="${o.keys[i]}"` : ''}><span class="al-v">${esc(f(v))}</span><span class="al-i">${o.noIdx ? '' : i}</span><span class="al-p">${(ptr[i] || []).map(p=>`<i>${esc(p)}</i>`).join('')}</span></div>`).join('') + `</div>`;
}
const alAdd = (o, i, c)=>{ o[i] = o[i] ? o[i] + ' ' + c : c; };
const alPtr = (o, i, p)=>{ (o[i] = o[i] || []).push(p); };
function alTreeSvg(nodes, edges, st, o={}){
  /* nodes: [{id, x, y, t, sub}], edges: [[a, b, cls]], st: {id: class} */
  const W = o.w, H = o.h, by = {}; nodes.forEach(n=> by[n.id] = n);
  return `<svg class="al-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || '')}" style="max-width:${o.max || W}px">` +
    edges.map(([a, b, c])=> `<line class="al-e ${c || ''}" x1="${by[a].x}" y1="${by[a].y}" x2="${by[b].x}" y2="${by[b].y}"/>`).join('') +
    nodes.map(n=> `<g class="al-n ${st[n.id] || ''}" transform="translate(${n.x} ${n.y})"${o.fx ? ` data-fx="${esc(o.fx + n.id)}"` : ''}><circle class="al-nd" cy="3" r="${o.r || 17}"/><circle r="${o.r || 17}"/><text dy="4">${esc(n.t)}</text>${n.sub!=null && n.sub!=='' ? `<text class="al-sub" dy="${(o.r || 17) + 15}">${esc(n.sub)}</text>` : ''}</g>`).join('') + `</svg>`;
}

/* ---------- the visualizers ---------- */
const ALGOS = [];
/* A simulation: Python (src), Java and pseudocode share #@tags (//@tags in Java), so one trace step highlights
   the matching line in every language. opk names the counter the lesson is about (see AL_OPS). */
function alPrep(d){ Object.assign(d, alCode(d.src)); d.J = d.java ? alCode(d.java) : null; d.P = d.pseudo ? alCode(d.pseudo) : null; d.opk = d.opk || 'cmp'; return d; }
const alDef = d => { alPrep(d); ALGOS.push(d); return d; };
/* add Java, pseudocode, input generators and an operation counter to a simulation defined earlier */
const alExtend = (id, x)=>{ const d = ALGOS.find(a=> a.id===id); if(!d) throw new Error('no simulation ' + id); Object.assign(d, x); return alPrep(d); };
/* What the counters count. A gauge keeps the largest value seen (stack depth, extra memory); the rest add up. */
const AL_OPS = {cmp:'Comparisons', upd:'Window updates', read:'Reads', write:'Writes', swap:'Swaps', shift:'Shifts', look:'Hash lookups', put:'Hash inserts',
  add:'Additions', call:'Function calls', depth:'Deepest call stack', visit:'Node visits', edge:'Edge checks', push:'Pushes', pop:'Pops',
  flip:'Pointer changes', dp:'Table updates', hit:'Cache hits', copy:'Copies', mul:'Multiplications', hash:'Hash computations', aux:'Extra memory (items)'};
/* the same operations as event names, shown under the stage as the step happens */
const AL_EV = {cmp:'compare', upd:'window update', read:'read', write:'write', swap:'swap', shift:'shift', look:'hash lookup', put:'hash insert', add:'add',
  call:'call', visit:'visit node', edge:'traverse edge', push:'push', pop:'pop', flip:'change pointer', dp:'update state', hit:'cache hit', copy:'copy', mul:'multiply', hash:'hash'};
function alFind(id){ return ALGOS.find(a=> a.id===id); }
const AL_GAUGE = {depth:1, aux:1};

alDef({ id:'array-max', group:'Arrays and hashing', title:'Find the largest number',
  blurb:'Walk a list once, keeping the best value seen so far.',
  time:'O(n)', space:'O(1)', ops:'Comparisons',
  cost:'One comparison per number after the first, so n − 1 in total, whatever the order.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'4, 9, 2, 11, 7, 3', min:1, max:14}],
  rand:()=>({nums: alRint(7, 1, 60).join(', ')}),
  src:`
def largest(nums):
    best = nums[0]                  #@init
    for i in range(1, len(nums)):   #@loop
        if nums[i] > best:          #@cmp
            best = nums[i]          #@set
    return best                     #@ret

print(largest([4, 9, 2, 11, 7, 3]))  #@call`,
  call: I=> `print(largest(${pyList(I.nums)}))`,
  trace(I, T){
    const a = I.nums; let best = a[0], bi = 0;
    const V = (cur, x={})=> Object.assign({a, cur, bi}, x);
    T.s('init', `Hold on to the first number, <b>${best}</b>. It is the biggest we have seen so far.`, {best}, V(0));
    for(let i = 1; i < a.length; i++){
      T.s('loop', `Move on to box ${i}.`, {i, best}, V(i));
      T.op(); const gt = a[i] > best;
      T.s('cmp', `Is ${a[i]} bigger than ${best}? <b>${gt ? 'Yes' : 'No'}</b>.`, {i, best, 'nums[i]':a[i]}, V(i));
      if(gt){ best = a[i]; bi = i; T.s('set', `New best: <b>${best}</b>.`, {i, best}, V(i, {fly:[{from:'c' + i, to:'best', text:String(best)}]})); }
    }
    T.s('ret', `We looked at every number once. The biggest is <b>${best}</b>.`, {best}, V(a.length));
    return String(best);
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.cur) cls[k] = 'seen'; });
    if(v.cur < v.a.length){ alAdd(cls, v.cur, 'cur'); alPtr(ptr, v.cur, 'i'); }
    alAdd(cls, v.bi, 'best'); alPtr(ptr, v.bi, 'best');
    return `<div class="sc-chips">${scChip('best', 'best so far', v.a[v.bi], v.fly ? 'new' : '')}</div>` + alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + scFly(v.fly); },
});

alDef({ id:'two-sum', group:'Arrays and hashing', title:'Two sum with a hash map',
  blurb:'Find two numbers that add to a target in one pass, by remembering what you have seen.',
  time:'O(n)', space:'O(n)', ops:'Lookups', opk:'look',
  cost:'One dictionary lookup per number, and a lookup takes the same time however big the dictionary is. Checking every pair instead would take n × (n − 1) / 2 comparisons.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'3, 8, 4, 6, 11', min:2, max:12}, {k:'target', label:'Target', type:'int', def:'10', lo:-999, hi:999}],
  rand:()=>{ const a = alRint(7, 1, 20); const i = Math.floor(Math.random()*7); let j = Math.floor(Math.random()*7); if(j===i) j = (i + 3) % 7; return {nums:a.join(', '), target:String(a[i] + a[j])}; },
  src:`
def two_sum(nums, target):
    seen = {}                        #@init
    for i, n in enumerate(nums):     #@loop
        need = target - n            #@need
        if need in seen:             #@look
            return [seen[need], i]   #@found
        seen[n] = i                  #@store
    return None                      #@none

print(two_sum([3, 8, 4, 6, 11], 10))  #@call`,
  call: I=> `print(two_sum(${pyList(I.nums)}, ${I.target}))`,
  trace(I, T){
    const a = I.nums, t = I.target, seen = new Map();
    const V = (i, x={})=> Object.assign({a, i, map:[...seen]}, x);
    T.s('init', 'Start with an empty notebook. In it we will write each number we pass and where we saw it.', {target:t, seen:'{}'}, V(-1));
    for(let i = 0; i < a.length; i++){
      const n = a[i];
      T.s('loop', `Next up: ${n}, in box ${i}.`, {i, n, seen:pyDict(seen)}, V(i));
      const need = t - n;
      T.s('need', `To reach ${t}, ${n} needs a partner of ${t} − ${n} = <b>${need}</b>.`, {i, n, need, seen:pyDict(seen)}, V(i, {need}));
      T.op(); const has = seen.has(need);
      T.s('look', has ? `Is ${need} in seen? <b>Yes</b>, at index ${seen.get(need)}.` : `Is ${need} in seen? <b>No</b>. One lookup, however big the dictionary is.`, {i, n, need, seen:pyDict(seen)}, V(i, {need, hit:has, fly:[{from:'c' + i, to:has ? 'm' + need : 'map', text:'need ' + need, cls:has ? 'good' : 'out'}]}));
      if(has){ const r = [seen.get(need), i];
        T.s('found', `Return <b>[${r.join(', ')}]</b>: ${a[r[0]]} + ${n} = ${t}.`, {i, n, need}, V(i, {pair:r, need, hit:true}));
        return pyList(r); }
      seen.set(n, i); T.op('put');
      T.s('store', `No partner yet. Write ${n} in the notebook, so a later number can find it.`, {i, n, seen:pyDict(seen)}, V(i, {added:n, fly:[{from:'c' + i, to:'m' + n, text:`${n} → ${i}`}]}));
    }
    T.s('none', 'We reached the end and no two numbers add up to the target. Return None.', {seen:pyDict(seen)}, V(-1));
    return 'None';
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.i) cls[k] = 'seen'; });
    if(v.i >= 0){ alAdd(cls, v.i, 'cur'); alPtr(ptr, v.i, 'i'); }
    if(v.pair) v.pair.forEach(k=> alAdd(cls, k, 'found'));
    const rows = v.map.map(([k, x])=> `<tr data-k="m${k}" class="${v.hit && k===v.need ? 'hit' : ''}${v.added===k ? ' new' : ''}"><td>${k}</td><td>${x}</td></tr>`).join('');
    return alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + scFly(v.fly) + `<div class="al-map" data-k="map"><table><caption>seen</caption><thead><tr><th>number</th><th>index</th></tr></thead><tbody>${rows || '<tr class="empty"><td colspan="2">empty</td></tr>'}</tbody></table>${v.need!=null ? `<p class="al-look ${v.hit ? 'hit' : ''}">looking for <b>${v.need}</b>${v.hit===undefined ? '' : v.hit ? ': found' : ': not there'}</p>` : ''}</div>`; },
});

alDef({ id:'two-pointers', group:'Pointers and windows', title:'Two pointers',
  blurb:'In a sorted list, find a pair with a given sum by moving one end at a time.',
  time:'O(n)', space:'O(1)', ops:'Comparisons',
  cost:'Each step moves lo right or hi left, so the two meet after at most n − 1 steps.',
  inputs:[{k:'nums', label:'Sorted numbers', type:'ints', def:'1, 3, 4, 6, 8, 11', min:2, max:14, sorted:true}, {k:'target', label:'Target', type:'int', def:'10', lo:-999, hi:999}],
  rand:()=>{ const a = alSortedUniq(8, 1, 40); const i = Math.floor(Math.random()*4), j = 4 + Math.floor(Math.random()*4); return {nums:a.join(', '), target:String(a[i] + a[j])}; },
  src:`
def pair_sum(nums, target):
    lo, hi = 0, len(nums) - 1        #@init
    while lo < hi:                   #@loop
        s = nums[lo] + nums[hi]      #@sum
        if s == target:              #@eq
            return (lo, hi)          #@found
        if s < target:               #@lt
            lo += 1                  #@up
        else:
            hi -= 1                  #@down
    return None                      #@none

print(pair_sum([1, 3, 4, 6, 8, 11], 10))  #@call`,
  call: I=> `print(pair_sum(${pyList(I.nums)}, ${I.target}))`,
  trace(I, T){
    const a = I.nums, t = I.target; let lo = 0, hi = a.length - 1;
    const V = (x={})=> Object.assign({a, lo, hi, t}, x);
    T.s('init', 'Put one finger on the smallest number and one on the largest. The list is sorted, so moving a finger makes the sum smaller or bigger on purpose.', {lo, hi, target:t}, V());
    for(;;){
      const go = lo < hi;
      T.s('loop', go ? `The fingers have not met yet: ${hi - lo + 1} numbers are still in play.` : 'The fingers met. Every pair that could work was ruled out.', {lo, hi}, V());
      if(!go) break;
      const s = a[lo] + a[hi];
      T.s('sum', `Add the two numbers under the fingers: ${a[lo]} + ${a[hi]} = <b>${s}</b>.`, {lo, hi, s}, V({s, fly:[{from:'c' + lo, to:'sum', text:String(a[lo])}, {from:'c' + hi, to:'sum', text:'+' + a[hi]}]}));
      T.op();
      T.s('eq', s===t ? `${s} is the target.` : `${s} is not ${t}.`, {lo, hi, s}, V({s}));
      if(s===t){ T.s('found', `They add up to the target. Return the two boxes, <b>(${lo}, ${hi})</b>.`, {lo, hi, s}, V({found:1})); return `(${lo}, ${hi})`; }
      T.s('lt', s < t ? `${s} is too small. Only a bigger left number can help, so ${a[lo]} is ruled out.` : `${s} is too big. Only a smaller right number can help, so ${a[hi]} is ruled out.`, {lo, hi, s}, V());
      if(s < t){ lo++; T.s('up', `The left finger steps right, to ${a[lo]}.`, {lo, hi, s}, V({fly:[{from:'c' + (lo - 1), to:'c' + lo, text:'lo'}]})); }
      else { hi--; T.s('down', `The right finger steps left, to ${a[hi]}.`, {lo, hi, s}, V({fly:[{from:'c' + (hi + 1), to:'c' + hi, text:'hi'}]})); }
    }
    T.s('none', 'No pair adds up to the target. Return None.', {lo, hi}, V());
    return 'None';
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.lo || k > v.hi) cls[k] = 'dim'; });
    alAdd(cls, v.lo, v.found ? 'found' : 'lo'); alPtr(ptr, v.lo, 'lo');
    if(v.hi!==v.lo){ alAdd(cls, v.hi, v.found ? 'found' : 'hi'); } alPtr(ptr, v.hi, 'hi');
    return `<div class="sc-chips">${scChip('tgt', 'target', v.t)}${scChip('sum', 'sum', v.s==null ? '–' : v.s, v.s==null ? '' : v.s===v.t ? 'new' : '')}</div>` + alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + scFly(v.fly); },
});

alDef({ id:'sliding-window', group:'Pointers and windows', title:'Sliding window',
  blurb:'The best sum of k numbers in a row, updating the sum instead of recomputing it.',
  time:'O(n)', space:'O(1)', ops:'Updates', opk:'upd',
  cost:'Each slide adds one number and subtracts one, so the work is n − k updates. Recomputing every window would cost k additions each, or about n × k.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'2, 1, 5, 1, 3, 2, 6, 1', min:2, max:14}, {k:'k', label:'Window size k', type:'int', def:'3', lo:1, hi:14}],
  rand:()=>({nums: alRint(10, 0, 9).join(', '), k:String(2 + Math.floor(Math.random()*3))}),
  check:I=> I.k > I.nums.length ? `k must be at most ${I.nums.length}, the length of the list.` : '',
  src:`
def best_window(nums, k):
    window = sum(nums[:k])                 #@init
    best = window                          #@best0
    for i in range(k, len(nums)):          #@loop
        window += nums[i] - nums[i - k]    #@slide
        best = max(best, window)           #@best
    return best                            #@ret

print(best_window([2, 1, 5, 1, 3, 2, 6, 1], 3))  #@call`,
  call: I=> `print(best_window(${pyList(I.nums)}, ${I.k}))`,
  trace(I, T){
    const a = I.nums, k = I.k; let w = 0; for(let j = 0; j < k; j++) w += a[j];
    let best = w, bl = 0;
    T.s('init', `Add the first ${k} numbers: window = <b>${w}</b>.`, {k, window:w}, {a, l:0, r:k - 1, bl:-1, k, w, fly:a.slice(0, k).map((x, j)=> ({from:'c' + j, to:'win', text:'+' + x}))});
    T.s('best0', `That is the best window so far: <b>${best}</b>.`, {k, window:w, best}, {a, l:0, r:k - 1, bl, k, w, best, fly:[{from:'win', to:'best', text:String(best)}]});
    for(let i = k; i < a.length; i++){
      T.s('loop', `Slide the window one step right: ${a[i]} comes in and ${a[i - k]} drops out.`, {i, window:w, best}, {a, l:i - k, r:i - 1, enter:i, leave:i - k, bl, k, w, best});
      w += a[i] - a[i - k]; T.op();
      T.s('slide', `Add the newcomer, take away the leaver: ${w - a[i] + a[i - k]} + ${a[i]} − ${a[i - k]} = <b>${w}</b>. Two small sums, not ${k} additions.`, {i, window:w, best}, {a, l:i - k + 1, r:i, bl, k, w, best, fly:[{from:'c' + i, to:'win', text:'+' + a[i]}, {from:'c' + (i - k), to:'win', text:'−' + a[i - k], cls:'out'}]});
      const better = w > best; if(better){ best = w; bl = i - k + 1; }
      T.s('best', better ? `That beats the best, so the best is now <b>${best}</b>.` : `${w} does not beat ${best}. The best stays.`, {i, window:w, best}, {a, l:i - k + 1, r:i, bl, k, w, best, fly:better ? [{from:'win', to:'best', text:String(best)}] : null});
    }
    T.s('ret', `Return <b>${best}</b>: the numbers from index ${bl} to ${bl + k - 1}.`, {best}, {a, l:-1, r:-2, bl, k, w, best});
    return String(best);
  },
  view(v){ const cls = {}, ptr = {};
    for(let j = v.l; j <= v.r; j++) alAdd(cls, j, 'win');
    if(v.enter!=null){ alAdd(cls, v.enter, 'enter'); alPtr(ptr, v.enter, 'in'); alAdd(cls, v.leave, 'leave'); alPtr(ptr, v.leave, 'out'); }
    if(v.bl >= 0) for(let j = v.bl; j < v.bl + v.k; j++) alAdd(cls, j, 'bestw');
    const chips = v.w==null ? '' : `<div class="sc-chips">${scChip('win', 'window sum', v.w)}${v.best!=null ? scChip('best', 'best so far', v.best) : ''}</div>`;
    return chips + alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + scFly(v.fly) + `<p class="al-legend"><span class="lg win"></span>window <span class="lg bestw"></span>best so far</p>`; },
});

alDef({ id:'binary-search', group:'Searching and sorting', title:'Binary search',
  blurb:'Halve a sorted list with every comparison until the target is found or ruled out.',
  time:'O(log n)', space:'O(1)', ops:'Comparisons',
  cost:'Each comparison halves what is left, so 1,000,000 sorted items need at most 20 comparisons.',
  inputs:[{k:'nums', label:'Sorted numbers', type:'ints', def:'2, 5, 8, 12, 16, 23, 38, 56, 72, 91', min:1, max:16, sorted:true}, {k:'target', label:'Target', type:'int', def:'23', lo:-999, hi:999}],
  rand:()=>{ const a = alSortedUniq(12, 1, 99); return {nums:a.join(', '), target:String(Math.random() < .8 ? a[Math.floor(Math.random()*12)] : 50)}; },
  src:`
def search(nums, target):
    lo, hi = 0, len(nums) - 1          #@init
    while lo <= hi:                    #@loop
        mid = (lo + hi) // 2           #@mid
        if nums[mid] == target:        #@eq
            return mid                 #@found
        if nums[mid] < target:         #@lt
            lo = mid + 1               #@right
        else:
            hi = mid - 1               #@left
    return -1                          #@none

print(search([2, 5, 8, 12, 16, 23, 38, 56, 72, 91], 23))  #@call`,
  call: I=> `print(search(${pyList(I.nums)}, ${I.target}))`,
  trace(I, T){
    const a = I.nums, t = I.target; let lo = 0, hi = a.length - 1, mid = null;
    const V = (x={})=> Object.assign({a, t, lo, hi, mid}, x);
    const boxes = n=> `${n} box${n===1 ? '' : 'es'}`;
    T.s('init', `We are looking for <b>${t}</b>. <b>lo</b> and <b>hi</b> mark the first and last box still in play. The list is sorted, so we can start in the middle. For now, it could be in any of the ${boxes(a.length)}.`, {lo, hi, target:t}, V());
    for(;;){
      const go = lo <= hi;
      T.s('loop', go ? `${boxes(hi - lo + 1)} still in play.` : `No boxes are left in play.`, {lo, hi}, V());
      if(!go) break;
      mid = Math.floor((lo + hi)/2);
      T.s('mid', `Jump to the middle of the boxes still in play: box <b>${mid}</b>.`, {lo, hi, mid}, V());
      T.op(); const eq = a[mid]===t;
      T.s('eq', eq ? `Box ${mid} holds <b>${t}</b>. That is the one.` : `Box ${mid} holds <b>${a[mid]}</b>, not ${t}.`, {lo, hi, mid}, V({fly:[{from:'tgt', to:'c' + mid, text:String(t), cls:eq ? 'good' : 'out'}]}));
      if(eq){ T.s('found', `Found it in box <b>${mid}</b>. Return ${mid}.`, {lo, hi, mid}, V({found:1})); return String(mid); }
      const lt = a[mid] < t;
      T.s('lt', lt ? `${a[mid]} is smaller than ${t}. The list is sorted, so every box to its left is too small as well. Cross out ${boxes(mid - lo + 1)}.` : `${a[mid]} is bigger than ${t}. The list is sorted, so every box to its right is too big as well. Cross out ${boxes(hi - mid + 1)}.`, {lo, hi, mid}, V({cut:lt ? [lo, mid] : [mid, hi]}));
      if(lt){ const o = lo; lo = mid + 1; T.s('right', lo <= hi ? `Only boxes ${lo} to ${hi} are left. lo moves to ${lo}.` : `lo moves to ${lo}, past hi.`, {lo, hi, mid}, V({moved:1, fly:lo < a.length ? [{from:'c' + o, to:'c' + lo, text:'lo'}] : null})); }
      else { const o = hi; hi = mid - 1; T.s('left', hi >= lo ? `Only boxes ${lo} to ${hi} are left. hi moves to ${hi}.` : `hi moves to ${hi}, before lo.`, {lo, hi, mid}, V({moved:1, fly:hi >= 0 ? [{from:'c' + o, to:'c' + hi, text:'hi'}] : null})); }
    }
    T.s('none', `Every box was crossed out, so ${t} is not in the list. Return <b>-1</b>.`, {lo, hi}, V({mid:null}));
    return '-1';
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.lo || k > v.hi) cls[k] = 'dim'; });
    if(v.cut) for(let k = v.cut[0]; k <= v.cut[1]; k++) alAdd(cls, k, 'cut');
    if(v.lo < v.a.length) alPtr(ptr, v.lo, 'lo');
    if(v.hi >= 0) alPtr(ptr, v.hi, 'hi');
    if(v.mid!=null){ alAdd(cls, v.mid, v.found ? 'found' : 'cur'); alPtr(ptr, v.mid, 'mid'); }
    const left = Math.max(0, v.hi - v.lo + 1);
    return `<div class="sc-chips">${scChip('tgt', 'looking for', v.t)}${scChip('left', 'boxes in play', left, v.moved ? 'new' : '')}</div>` + alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + scFly(v.fly); },
});

alDef({ id:'insertion-sort', group:'Searching and sorting', title:'Insertion sort',
  blurb:'Grow a sorted part on the left, sliding each new number into place.',
  time:'O(n²)', space:'O(1)', ops:'Comparisons',
  cost:'A sorted list needs only n − 1 comparisons. A reversed one needs n × (n − 1) / 2, because every number slides all the way left. Try both.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'5, 2, 9, 1, 5, 6', min:1, max:12}],
  rand:()=>({nums: alRint(8, 1, 40).join(', ')}),
  src:`
def insertion_sort(nums):
    for i in range(1, len(nums)):           #@loop
        key = nums[i]                       #@key
        j = i - 1                           #@j
        while j >= 0 and nums[j] > key:     #@cmp
            nums[j + 1] = nums[j]           #@shift
            j -= 1                          #@dec
        nums[j + 1] = key                   #@place
    return nums                             #@ret

print(insertion_sort([5, 2, 9, 1, 5, 6]))  #@call`,
  call: I=> `print(insertion_sort(${pyList(I.nums)}))`,
  trace(I, T){
    /* ids follow each number as it moves, so the stage can glide it: lifted into the key slot, slid right, dropped in */
    const a = [...I.nums], ids = a.map((_, k)=> k);
    const V = x=> Object.assign({a:[...a], ids:[...ids]}, x);
    for(let i = 1; i < a.length; i++){
      T.s('loop', `Everything left of box ${i} is already in order. Now place box ${i}.`, {i}, V({sorted:i, i}));
      const key = a[i], kid = ids[i]; ids[i] = 'gap';
      T.s('key', `Lift ${key} out of its box, so the box is free.`, {i, key}, V({sorted:i, key, kid, hole:i}));
      let j = i - 1;
      T.s('j', `Look at its left neighbour.`, {i, key, j}, V({sorted:i, key, kid, hole:i, j}));
      for(;;){
        const c = j >= 0 && a[j] > key; if(j >= 0) T.op();
        T.s('cmp', j < 0 ? 'We reached the start of the list.' : c ? `${a[j]} is bigger than ${key}, so it must move one box right.` : `${a[j]} is not bigger than ${key}. The gap is the right spot.`, {i, key, j}, V({sorted:i, key, kid, hole:j + 1, j}));
        if(!c) break;
        a[j + 1] = a[j]; ids[j + 1] = ids[j]; ids[j] = 'gap'; T.op('shift');
        T.s('shift', `Slide ${a[j]} one box to the right to make room.`, {i, key, j}, V({sorted:i, key, kid, hole:j, j}));
        j--;
        T.s('dec', `Look one box further left.`, {i, key, j}, V({sorted:i, key, kid, hole:j + 1, j}));
      }
      a[j + 1] = key; ids[j + 1] = kid;
      T.s('place', `Drop ${key} into the gap at box ${j + 1}.`, {i, key, j}, V({sorted:i + 1, placed:j + 1}));
    }
    T.s('ret', `Sorted. Return ${pyList(a)}.`, {nums:pyList(a)}, V({sorted:a.length}));
    return pyList(a);
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.sorted) cls[k] = 'done'; });
    if(v.hole!=null){ alAdd(cls, v.hole, 'hole'); alPtr(ptr, v.hole, 'gap'); }
    if(v.j!=null && v.j >= 0) alPtr(ptr, v.j, 'j');
    if(v.placed!=null) alAdd(cls, v.placed, 'found');
    const keys = v.ids.map(x=> x==='gap' ? 'gap' : 'e' + x), shown = v.a.map((x, k)=> v.ids[k]==='gap' ? '' : x);
    return (v.key!=null ? `<p class="al-key">key <b class="sc-lift" data-k="e${v.kid}">${v.key}</b></p>` : `<p class="al-key empty">key</p>`) + alCells(shown, {cls, ptr, keys, label:'List: ' + v.a.join(', ')}) + `<p class="al-legend"><span class="lg done"></span>sorted part <span class="lg hole"></span>free spot</p>`; },
});

/* recursion: the call tree of fib(n), laid out by leaf order */
function fibTree(n){
  const nodes = [], edges = []; let leaf = 0;
  (function b(k, d, p){
    const id = nodes.length; nodes.push({id, n:k, d, kids:[]});
    if(p!=null){ nodes[p].kids.push(id); edges.push([p, id]); }
    if(k < 2){ nodes[id].x = leaf++; return id; }
    b(k - 1, d + 1, id); b(k - 2, d + 1, id);
    nodes[id].x = (nodes[nodes[id].kids[0]].x + nodes[nodes[id].kids[1]].x) / 2;
    return id;
  })(n, 0, null);
  return {nodes, edges, leaves:leaf, depth:Math.max(...nodes.map(x=>x.d))};
}
alDef({ id:'recursion', group:'Recursion and trees', title:'Recursion: the call tree',
  blurb:'Watch fib(n) call itself, wait for its answers, and add them on the way back.',
  time:'O(2ⁿ)', space:'O(n)', ops:'Calls', opk:'call',
  cost:'Each call makes two more, so the calls roughly double with n: fib(7) makes 41, fib(20) makes 21,891. The same small values are worked out again and again. Memoization stores each answer once and brings it down to n + 1 calls.',
  inputs:[{k:'n', label:'n', type:'int', def:'5', lo:1, hi:7}],
  rand:()=>({n:String(3 + Math.floor(Math.random()*4))}),
  src:`
def fib(n):
    if n < 2:                          #@base
        return n                       #@baseret
    return fib(n - 1) + fib(n - 2)     #@rec

print(fib(5))   #@call`,
  call: I=> `print(fib(${I.n}))`,
  trace(I, T){
    const G = fibTree(I.n), st = G.nodes.map(()=> ''), val = G.nodes.map(()=> null), seen = {};
    const stack = [];
    const V = (x={})=> Object.assign({n:I.n, st:[...st], val:[...val]}, x);
    const vars = ()=> ({n: stack.length ? G.nodes[stack[stack.length - 1]].n : '—', 'call stack': stack.map(id=> 'fib(' + G.nodes[id].n + ')').join(' → ') || 'empty'});
    T.s('call', `Start: print(fib(${I.n})).`, vars(), V());
    function call(id){
      const N = G.nodes[id]; stack.push(id); st[id] = 'active'; T.op(); T.g('depth', stack.length);
      const rep = seen[N.n];
      T.s('base', `fib(${N.n}) starts. Is ${N.n} < 2?${rep ? ` <span class="al-warn">fib(${N.n}) was already worked out once. This call does it all again.</span>` : ''}`, vars(), V({rep:rep ? N.n : null}));
      if(N.n < 2){ st[id] = 'done'; val[id] = N.n; seen[N.n] = 1;
        T.s('baseret', `Base case: return <b>${N.n}</b>.`, vars(), V()); stack.pop(); return N.n; }
      st[id] = 'wait';
      T.s('rec', `fib(${N.n}) needs fib(${N.n - 1}) first. It waits while that runs.`, vars(), V());
      const a = call(N.kids[0]);
      st[id] = 'active'; T.s('rec', `fib(${N.n - 1}) returned ${a}. Now fib(${N.n}) calls fib(${N.n - 2}).`, vars(), V());
      st[id] = 'wait';
      const b = call(N.kids[1]);
      st[id] = 'done'; val[id] = a + b; seen[N.n] = 1;
      T.s('rec', `fib(${N.n}) = ${a} + ${b} = <b>${a + b}</b>. Return it.`, vars(), V());
      stack.pop(); return a + b;
    }
    const r = call(0);
    T.s('call', `print shows <b>${r}</b>, after ${G.nodes.length} calls.`, vars(), V());
    return String(r);
  },
  view(v){
    const G = fibTree(v.n), dx = 46, dy = 62, W = Math.max(1, G.leaves) * dx + 20, H = (G.depth + 1) * dy + 24;
    const nodes = G.nodes.map(x=> ({id:x.id, x:16 + x.x*dx + dx/2 - 6, y:26 + x.d*dy, t:String(x.n), sub: v.val[x.id]!=null ? '= ' + v.val[x.id] : ''}));
    const st = {}; G.nodes.forEach(x=>{ const c = v.st[x.id]; st[x.id] = (c || 'idle') + (v.rep!=null && x.n===v.rep && c==='active' ? ' rep' : ''); });
    const edges = G.edges.map(([a, b])=> [a, b, v.st[b]==='active' || v.st[b]==='wait' ? 'on' : '']);
    /* the calls still open, outermost first: the same chain as the dashed path in the tree */
    const open = G.nodes.filter(x=> v.st[x.id]==='wait' || v.st[x.id]==='active').sort((a, b)=> a.d - b.d)
      .map(x=> ({name:`fib(${x.n})`, key:x.id, note: v.st[x.id]==='active' ? 'running' : 'waiting for its calls'}));
    return `<div class="sc-row">` + alTreeSvg(nodes, edges, st, {w:W, h:H, r:15, label:`Call tree of fib(${v.n})`, max:Math.max(320, W*1.25)}) + scStack(open) + `</div>` +
      `<p class="al-legend"><span class="lg active"></span>running <span class="lg wait"></span>waiting for a call <span class="lg done"></span>returned</p>`;
  },
});

alDef({ id:'linked-list', group:'Recursion and trees', title:'Reverse a linked list',
  blurb:'Flip every next pointer with three variables: prev, cur and nxt.',
  time:'O(n)', space:'O(1)', ops:'Pointer flips', opk:'flip',
  cost:'One pass, one flip per node, and only three extra variables however long the list is.',
  inputs:[{k:'vals', label:'Values', type:'ints', def:'1, 2, 3, 4', min:1, max:8}],
  rand:()=>({vals: alRint(5, 1, 9).join(', ')}),
  src:`
class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

def reverse(head):
    prev = None                    #@init
    cur = head                     #@cur
    while cur:                     #@loop
        nxt = cur.next             #@nxt
        cur.next = prev            #@flip
        prev = cur                 #@prev
        cur = nxt                  #@adv
    return prev                    #@ret

head = None                        #@call
for v in reversed([1, 2, 3, 4]):
    head = Node(v, head)
node = reverse(head)
out = []
while node:
    out.append(node.val)
    node = node.next
print(out)`,
  call: I=> `head = None\nfor v in reversed(${pyList(I.vals)}):\n    head = Node(v, head)\nnode = reverse(head)\nout = []\nwhile node:\n    out.append(node.val)\n    node = node.next\nprint(out)`,
  trace(I, T){
    const v = I.vals, n = v.length, dir = v.map(()=> 'r'); let prev = -1, cur = null, nxt = null;
    const nm = k => k==null ? '—' : k < 0 || k >= n ? 'None' : 'node ' + v[k];
    const V = (x={})=> Object.assign({v, dir:[...dir], prev, cur, nxt}, x);
    const vars = ()=> ({prev:nm(prev), cur:nm(cur), nxt:nm(nxt)});
    T.s('call', `The list is built: ${v.join(' → ')} → None.`, {}, V());
    T.s('init', 'Nothing is reversed yet, so the new list is empty.', vars(), V());
    cur = 0; T.s('cur', `Start at the head, the node holding ${v[0]}.`, vars(), V({fly:[{from:'L-1', to:'L0', text:'cur'}]}));
    for(;;){
      T.s('loop', cur < n ? `There is still a node to turn round: ${nm(cur)}.` : 'We walked off the end. Every arrow is turned round.', vars(), V());
      if(cur >= n) break;
      nxt = cur + 1; T.s('nxt', `Remember where ${nm(nxt)} is before we turn the arrow round, or the rest of the list is lost.`, vars(), V({fly:[{from:'L' + cur, to:'L' + nxt, text:'nxt'}]}));
      dir[cur] = 'l'; T.op(); T.s('flip', `Point ${v[cur]} back at ${prev < 0 ? 'None' : v[prev]}.`, vars(), V());
      const op = prev; prev = cur; T.s('prev', `${nm(prev)} is now the front of the reversed part.`, vars(), V({fly:[{from:'L' + op, to:'L' + prev, text:'prev'}]}));
      cur = nxt; T.s('adv', `Step forward to ${nm(cur)}.`, vars(), V({fly:[{from:'L' + prev, to:'L' + cur, text:'cur', cls:'good'}]}));
    }
    T.s('ret', `${nm(prev)} is the new head. Return it.`, vars(), V());
    const out = pyList([...v].reverse());
    T.s('call', `print shows <b>${out}</b>.`, {}, Object.assign(V(), {done:1}));
    return out;
  },
  view(s){
    /* each node is a block with its value and its next field; next is drawn as an ink wire: above the nodes when it
       points right (the original direction), below them when it has been turned round to point left */
    const n = s.v.length, ptr = k=> ['prev','cur','nxt'].filter(p=> s[p]===k);
    const lab = k=> `<span class="al-p">${ptr(k).map(p=>`<i>${p}</i>`).join('')}</span>`;
    const head = s.done ? n - 1 : 0;
    const wire = (dir, on)=> `<svg class="ll-w ${dir}${on ? ' on' : ''}" viewBox="0 0 60 64" preserveAspectRatio="none" aria-hidden="true">${dir==='r' ? '<path d="M2 20 C 20 4, 40 4, 56 20"/><path class="hd" d="M49 16l7 4-8 3"/>' : '<path d="M58 44 C 40 60, 20 60, 4 44"/><path class="hd" d="M11 48l-7-4 8-3"/>'}</svg>`;
    const gap = (k)=>{ /* between node k and k + 1 (k = -1 is the None on the left) */
      const r = k >= 0 && k < n && s.dir[k]==='r', l = k + 1 < n && k + 1 >= 0 && s.dir[k + 1]==='l';
      return `<div class="ll-gap">${r ? wire('r', s.nxt===k + 1 && s.cur===k) : ''}${l ? wire('l', s.prev===k + 1) : ''}</div>`; };
    let h = `<div class="ll" style="--n:${n}" role="img" aria-label="Linked list: ${s.v.join(', ')}">`;
    h += `<div class="ll-none" data-k="L-1"><span>None</span>${lab(-1)}</div>` + gap(-1);
    for(let k = 0; k < n; k++){
      h += `<div data-k="L${k}" class="ll-node${s.cur===k ? ' cur' : ''}${s.dir[k]==='l' ? ' flipped' : ''}">${k===head ? '<span class="ll-head">head</span>' : ''}<div class="ll-box"><span class="ll-val">${s.v[k]}</span><span class="ll-nx" title="next"><i></i></span></div>${lab(k)}</div>`;
      h += gap(k);
    }
    h += `<div class="ll-none" data-k="L${n}"><span>None</span>${lab(n)}</div></div>${scFly(s.fly)}`;
    h += `<p class="ll-key"><span><i class="r"></i>next points forward</span><span><i class="l"></i>next turned round</span><span>${s.dir.filter(d=> d==='l').length} of ${n} turned</span></p>`;
    return h;
  },
});

/* tree: a binary search tree from inserts, positioned by in-order rank */
function bstBuild(vals){
  const nodes = []; let root = null;
  vals.forEach(x=>{
    const id = nodes.length; nodes.push({id, v:x, l:null, r:null, d:0});
    if(root==null){ root = id; return; }
    let c = root, d = 1;
    for(;;){ const N = nodes[c]; if(x < N.v){ if(N.l==null){ N.l = id; break; } c = N.l; } else { if(N.r==null){ N.r = id; break; } c = N.r; } d++; }
    nodes[id].d = d;
  });
  let rank = 0; (function w(id){ if(id==null) return; w(nodes[id].l); nodes[id].x = rank++; w(nodes[id].r); })(root);
  return {nodes, root};
}
alDef({ id:'tree', group:'Recursion and trees', title:'Tree traversal (in-order)',
  blurb:'Visit a binary search tree left, node, right, and the values come out sorted.',
  time:'O(n)', space:'O(h)', ops:'Visits', opk:'visit',
  cost:'Every node is visited once. The call stack is as deep as the tree is tall (h): about log n for a balanced tree, but n if you insert values already in order. Try 1, 2, 3, 4, 5.',
  inputs:[{k:'vals', label:'Insert in this order', type:'ints', def:'8, 3, 10, 1, 6, 14, 4', min:1, max:11}],
  rand:()=>({vals: alSortedUniq(8, 1, 60).sort(()=> Math.random() - .5).join(', ')}),
  src:`
class Node:
    def __init__(self, val):
        self.val, self.left, self.right = val, None, None

def insert(root, val):
    if root is None:
        return Node(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root

def inorder(node, out):
    if node is None:             #@base
        return                   #@baseret
    inorder(node.left, out)      #@left
    out.append(node.val)         #@visit
    inorder(node.right, out)     #@right

root = None                      #@call
for v in [8, 3, 10, 1, 6, 14, 4]:
    root = insert(root, v)
out = []
inorder(root, out)
print(out)`,
  call: I=> `root = None\nfor v in ${pyList(I.vals)}:\n    root = insert(root, v)\nout = []\ninorder(root, out)\nprint(out)`,
  trace(I, T){
    const B = bstBuild(I.vals), N = B.nodes, out = [], stack = [], seenIds = [];
    let act = null;
    const V = (x={})=> Object.assign({vals:I.vals, act, stack:[...stack], seen:[...seenIds], out:[...out]}, x);
    const vars = ()=> ({node: act==null ? 'None' : N[act].v, out:pyList(out), 'call stack': stack.map(id=> N[id].v).join(' → ') || 'empty'});
    T.s('call', 'Insert each value: smaller goes left, bigger or equal goes right. Then walk the tree in order.', {out:'[]'}, V());
    function go(id, side, parent){
      if(id==null){ const was = act; act = null;
        T.s('base', `The ${side} child of ${N[parent].v} is None.`, vars(), V());
        T.s('baseret', 'Nothing there: return.', vars(), V()); act = was; return; }
      act = id; stack.push(id); T.g('depth', stack.length);
      T.s('base', `Arrive at ${N[id].v}.`, vars(), V());
      T.s('left', `Before visiting ${N[id].v}, go all the way down its left side.`, vars(), V());
      go(N[id].l, 'left', id); act = id;
      out.push(N[id].v); seenIds.push(id); T.op();
      T.s('visit', `Everything smaller, on the left of ${N[id].v}, is done. Write ${N[id].v} down next.`, vars(), V({fly:[{from:'n-' + id, to:'o' + (out.length - 1), text:String(N[id].v)}]}));
      T.s('right', `Now the right side of ${N[id].v}.`, vars(), V());
      go(N[id].r, 'right', id);
      stack.pop(); act = stack.length ? stack[stack.length - 1] : null;
    }
    go(B.root, 'root', null); act = null;
    T.s('call', `print shows <b>${pyList(out)}</b>: in-order on a search tree gives sorted values.`, vars(), V());
    return pyList(out);
  },
  view(v){
    const B = bstBuild(v.vals), n = B.nodes.length, dx = 50, dy = 62, depth = Math.max(...B.nodes.map(x=>x.d));
    const W = n*dx + 20, H = (depth + 1)*dy + 20;
    const nodes = B.nodes.map(x=> ({id:x.id, x:10 + x.x*dx + dx/2, y:26 + x.d*dy, t:String(x.v)}));
    const edges = []; B.nodes.forEach(x=>{ if(x.l!=null) edges.push([x.id, x.l, v.stack.includes(x.l) ? 'on' : '']); if(x.r!=null) edges.push([x.id, x.r, v.stack.includes(x.r) ? 'on' : '']); });
    const st = {}; B.nodes.forEach(x=>{ st[x.id] = (x.id===v.act ? 'active' : v.stack.includes(x.id) ? 'wait' : 'idle') + (v.seen.includes(x.id) ? ' done' : ''); });
    return alTreeSvg(nodes, edges, st, {w:W, h:H, label:'Binary search tree', max:Math.max(320, W*1.2), fx:'n-'}) +
      `<p class="al-cap">written down, in order</p>` + (v.out.length ? alCells(v.out, {small:1, noIdx:1, keys:v.out.map((_, k)=> 'o' + k), label:'Visited: ' + v.out.join(', ')}) : '<p class="iw-empty">nothing yet</p>') + scFly(v.fly) +
      `<p class="al-legend"><span class="lg active"></span>current call <span class="lg wait"></span>on the call stack <span class="lg done"></span>visited</p>`;
  },
});

/* graph: breadth-first search, laid out in columns by distance from the start */
function alGraph(edges){
  const adj = new Map(), add = (a, b)=>{ if(!adj.has(a)) adj.set(a, []); adj.get(a).push(b); };
  edges.forEach(([a, b])=>{ add(a, b); add(b, a); });
  return adj;
}
alDef({ id:'graph-bfs', group:'Graphs and dynamic programming', title:'Graph: breadth-first search',
  blurb:'Explore a graph in waves from the start, with a queue, to find every shortest distance.',
  time:'O(V + E)', space:'O(V)', ops:'Edge checks', opk:'edge',
  cost:'Every node goes into the queue once (V) and every edge is checked from both ends (2E). A list\'s pop(0) moves every item; collections.deque does it in constant time, which matters for big graphs.',
  inputs:[{k:'edges', label:'Edges', type:'edges', def:'A-B, A-C, B-D, C-D, C-E, D-F, E-F', min:1, max:14}, {k:'start', label:'Start', type:'name', def:'A'}],
  rand:()=>{ const ns = 'ABCDEFG'.split(''), es = new Set(); for(let i = 1; i < 7; i++) es.add(ns[Math.floor(Math.random()*i)] + '-' + ns[i]); while(es.size < 9){ const a = Math.floor(Math.random()*7), b = Math.floor(Math.random()*7); if(a!==b && !es.has(ns[b] + '-' + ns[a])) es.add(ns[a] + '-' + ns[b]); } return {edges:[...es].join(', '), start:'A'}; },
  check:I=> alGraph(I.edges).has(I.start) ? '' : `${I.start} is not in the graph.`,
  src:`
def bfs(graph, start):
    dist = {start: 0}                       #@init
    queue = [start]                         #@q
    while queue:                            #@loop
        node = queue.pop(0)                 #@pop
        for nb in graph[node]:              #@nb
            if nb not in dist:              #@check
                dist[nb] = dist[node] + 1   #@set
                queue.append(nb)            #@push
    return dist                             #@ret

edges = [("A", "B"), ("A", "C"), ("B", "D"), ("C", "D"), ("C", "E"), ("D", "F"), ("E", "F")]   #@call
graph = {}
for a, b in edges:
    graph.setdefault(a, []).append(b)
    graph.setdefault(b, []).append(a)
print(sorted(bfs(graph, "A").items()))`,
  call: I=> `edges = [${I.edges.map(([a, b])=> `("${a}", "${b}")`).join(', ')}]\ngraph = {}\nfor a, b in edges:\n    graph.setdefault(a, []).append(b)\n    graph.setdefault(b, []).append(a)\nprint(sorted(bfs(graph, "${I.start}").items()))`,
  trace(I, T){
    const adj = alGraph(I.edges), s = I.start, dist = new Map([[s, 0]]); let queue = [], node = null, nb = null;
    const V = (x={})=> Object.assign({edges:I.edges, start:s, dist:[...dist], queue:[...queue], node, nb}, x);
    const vars = ()=> ({node: node || '—', nb: nb || '—', queue: pyStrList(queue), dist: '{' + [...dist].map(([k, d])=> `'${k}': ${d}`).join(', ') + '}'});
    T.s('init', `${s} is 0 steps from itself.`, vars(), V());
    queue = [s]; T.op('push'); T.s('q', 'The queue holds nodes waiting to be explored, nearest first.', vars(), V());
    for(;;){
      T.s('loop', queue.length ? `${queue.length} node${queue.length > 1 ? 's' : ''} in the queue.` : 'The queue is empty: every node you can reach has its distance.', vars(), V());
      if(!queue.length) break;
      node = queue.shift(); nb = null; T.op('pop');
      T.s('pop', `Take <b>${node}</b> from the front. It is ${dist.get(node)} step${dist.get(node)===1 ? '' : 's'} from ${s}.`, vars(), V({fly:[{from:'q-' + node, to:'n-' + node, text:node}]}));
      for(const x of adj.get(node)){
        nb = x; T.s('nb', `Neighbour of ${node}: ${nb}.`, vars(), V());
        T.op(); const has = dist.has(nb);
        T.s('check', has ? `${nb} already has a distance (${dist.get(nb)}). Skip it.` : `${nb} has no distance yet.`, vars(), V({skip:has}));
        if(!has){ dist.set(nb, dist.get(node) + 1);
          T.s('set', `${nb} is ${dist.get(nb)} step${dist.get(nb) > 1 ? 's' : ''} away: one more than ${node}.`, vars(), V());
          queue.push(nb); T.op('push'); T.s('push', `Add ${nb} to the back of the queue.`, vars(), V({fly:[{from:'n-' + nb, to:'q-' + nb, text:nb}]})); }
      }
      nb = null;
    }
    node = null;
    T.s('ret', 'Return the distances.', vars(), V());
    const out = '[' + [...dist].sort((a, b)=> a[0] < b[0] ? -1 : 1).map(([k, d])=> `('${k}', ${d})`).join(', ') + ']';
    T.s('call', `print shows <b>${esc(out)}</b>.`, vars(), V());
    return out;
  },
  view(v){
    const adj = alGraph(v.edges), names = [...adj.keys()];
    const lay = new Map([[v.start, 0]]), q = [v.start];
    while(q.length){ const x = q.shift(); adj.get(x).forEach(y=>{ if(!lay.has(y)){ lay.set(y, lay.get(x) + 1); q.push(y); } }); }
    const maxL = Math.max(0, ...lay.values()); names.forEach(x=>{ if(!lay.has(x)) lay.set(x, maxL + 1); });
    const cols = {}; names.forEach(x=> (cols[lay.get(x)] = cols[lay.get(x)] || []).push(x));
    const nc = Math.max(...Object.keys(cols).map(Number)) + 1, rows = Math.max(...Object.values(cols).map(c=>c.length));
    const W = nc*96 + 20, H = rows*72 + 30, pos = {};
    Object.entries(cols).forEach(([c, xs])=> xs.forEach((x, i)=> pos[x] = {x:58 + c*96, y:H/2 + (i - (xs.length - 1)/2)*72}));
    const dist = new Map(v.dist);
    const nodes = names.map(x=> ({id:x, x:pos[x].x, y:pos[x].y, t:x, sub: dist.has(x) ? 'd = ' + dist.get(x) : ''}));
    const st = {}; names.forEach(x=>{ st[x] = x===v.node ? 'active' : v.queue.includes(x) ? 'wait' : dist.has(x) ? 'done' : 'idle'; });
    const edges = v.edges.map(([a, b])=> [a, b, v.node && v.nb && ((a===v.node && b===v.nb) || (b===v.node && a===v.nb)) ? (v.skip ? 'on skip' : 'on') : '']);
    return alTreeSvg(nodes, edges, st, {w:W, h:H, label:'Graph', max:Math.max(320, W*1.2), fx:'n-'}) +
      scQueue(v.queue, {label:'queue', cls:(x, i)=> i===0 ? 'next' : ''}) + scFly(v.fly);
  },
});

alDef({ id:'dp-coins', group:'Graphs and dynamic programming', title:'Dynamic programming: coin change',
  blurb:'Fill a table of answers to smaller amounts, and build each answer from earlier ones.',
  time:'O(amount × coins)', space:'O(amount)', ops:'Table checks', opk:'cmp',
  cost:'Each amount from 1 up tries each coin once. Trying every combination of coins instead grows exponentially with the amount.',
  inputs:[{k:'coins', label:'Coins', type:'ints', def:'1, 3, 4', min:1, max:4, lo:1, hi:20}, {k:'amount', label:'Amount', type:'int', def:'6', lo:1, hi:20}],
  rand:()=>({coins: alSortedUniq(3, 2, 7).join(', '), amount:String(8 + Math.floor(Math.random()*9))}),
  src:`
def min_coins(coins, amount):
    INF = amount + 1                                 #@init
    dp = [0] + [INF] * amount                        #@table
    for a in range(1, amount + 1):                   #@loop
        for c in coins:                              #@coin
            if c <= a and dp[a - c] + 1 < dp[a]:     #@cmp
                dp[a] = dp[a - c] + 1                #@set
    return dp[amount] if dp[amount] <= amount else -1   #@ret

print(min_coins([1, 3, 4], 6))  #@call`,
  call: I=> `print(min_coins(${pyList(I.coins)}, ${I.amount}))`,
  trace(I, T){
    const coins = I.coins, A = I.amount, INF = A + 1, dp = [0, ...Array(A).fill(INF)];
    const f = x => x >= INF ? '∞' : String(x);
    const V = (x={})=> Object.assign({dp:[...dp], INF, coins}, x);
    T.s('init', `Start every amount at ∞, meaning "we do not know a way yet".`, {INF}, V());
    T.s('table', 'Each box will hold the fewest coins that make its amount. Amount 0 needs no coins, so its box is 0.', {INF, dp:'[' + dp.map(f).join(', ') + ']'}, V());
    for(let a = 1; a <= A; a++){
      T.s('loop', `Now find the fewest coins for amount ${a}.`, {a}, V({a}));
      for(const c of coins){
        T.s('coin', `Try a ${c} coin.`, {a, c}, V({a, c}));
        T.op(); const fits = c <= a, ok = fits && dp[a - c] + 1 < dp[a];
        T.s('cmp', !fits ? `${c} > ${a}: this coin is too big.` : ok ? `A ${c} coin plus the best way to make ${a - c} (dp[${a - c}] = ${f(dp[a - c])}) is ${dp[a - c] + 1} coins, better than ${f(dp[a])}.` : `dp[${a - c}] + 1 = ${f(dp[a - c] + 1)}: not better than ${f(dp[a])}.`, {a, c, 'dp[a]':f(dp[a]), 'dp[a - c]': fits ? f(dp[a - c]) : '—'}, V({a, c, from: fits ? a - c : null, ok}));
        if(ok){ dp[a] = dp[a - c] + 1; T.op('dp'); T.s('set', `So amount ${a} needs <b>${dp[a]}</b> coin${dp[a]===1 ? '' : 's'}: the answer for ${a - c} plus one ${c} coin.`, {a, c, 'dp[a]':dp[a]}, V({a, c, from:a - c, set:1, ok:true, fly:[{from:'dp' + (a - c), to:'dp' + a, text:`${dp[a - c]} + 1`}]})); }
      }
    }
    const r = dp[A] <= A ? dp[A] : -1;
    T.s('ret', r >= 0 ? `The box for ${A} says <b>${r}</b> coins. That is the answer.` : `dp[${A}] is still ∞: no mix of these coins makes ${A}. Return <b>-1</b>.`, {'dp[amount]':f(dp[A])}, V({a:A}));
    return String(r);
  },
  view(v){ const cls = {}, ptr = {};
    if(v.a!=null){ alAdd(cls, v.a, v.set ? 'found' : 'cur'); alPtr(ptr, v.a, 'a'); }
    if(v.from!=null){ alAdd(cls, v.from, 'from'); alPtr(ptr, v.from, 'a − c'); }
    if(v.a!=null) for(let k = v.a + 1; k < v.dp.length; k++) alAdd(cls, k, 'dim');
    /* the arc shows where the new answer comes from: the best way to make a − c, plus one coin of c */
    const arcs = v.from!=null ? [{from:'dp' + v.from, to:'dp' + v.a, label:`+ one ${v.c} coin`, cls: v.ok ? 'on' : 'no'}] : [];
    const coins = v.coins ? `<div class="sc-coins" aria-label="Coins"><span class="sc-ql">coins</span>${v.coins.map(c=> `<b class="${c===v.c ? (v.a!=null && c > v.a ? 'big' : 'on') : ''}">${c}</b>`).join('')}</div>` : '';
    return coins + `<p class="al-cap">dp: fewest coins for each amount</p>` + scWrap(alCells(v.dp, {cls, ptr, keys:v.dp.map((_, i)=> 'dp' + i), fmt:x=> x >= v.INF ? '∞' : String(x), label:'dp table'}), arcs) + scFly(v.fly); },
});

alDef({ id:'stack', group:'Stacks and queues', title:'Stack: balanced brackets',
  blurb:'Push opening brackets, pop on closing ones, and the last one opened must close first.',
  time:'O(n)', space:'O(n)', ops:'Pops', opk:'pop',
  cost:'Each character is looked at once, and each push and pop takes constant time. The stack can grow to n when every character opens.',
  inputs:[{k:'text', label:'Text', type:'str', def:'{[()()]}', max:24}],
  rand:()=>{ const o = ['()','[]','{}']; let s = ''; for(let i = 0; i < 4; i++){ const p = o[Math.floor(Math.random()*3)]; s = Math.random() < .5 ? p[0] + s + p[1] : s + p; } if(Math.random() < .35){ const k = Math.floor(Math.random()*s.length); s = s.slice(0, k) + s.slice(k + 1); } return {text:s}; },
  src:`
def balanced(text):
    pairs = {")": "(", "]": "[", "}": "{"}               #@init
    stack = []                                          #@stack
    for ch in text:                                     #@loop
        if ch in "([{":                                 #@open
            stack.append(ch)                            #@push
        elif ch in pairs:                               #@close
            if not stack or stack.pop() != pairs[ch]:   #@pop
                return False                            #@bad
    return not stack                                    #@ret

print(balanced("{[()()]}"))  #@call`,
  call: I=> `print(balanced("${I.text}"))`,
  trace(I, T){
    const s = [...I.text], pairs = {')':'(', ']':'[', '}':'{'}, stack = [];
    const V = (i, x={})=> Object.assign({s, i, stack:[...stack]}, x);
    const vars = (ch)=> ({ch: ch==null ? '—' : `'${ch}'`, stack:pyStrList(stack)});
    T.s('init', 'Each closing bracket must match the most recent opening bracket that is still open.', vars(), V(-1));
    T.s('stack', 'Start with an empty pile.', vars(), V(-1));
    for(let i = 0; i < s.length; i++){
      const ch = s[i];
      T.s('loop', `Read the next character: '${esc(ch)}'.`, vars(ch), V(i));
      const op = '([{'.includes(ch);
      T.s('open', op ? `'${ch}' opens.` : `'${esc(ch)}' does not open.`, vars(ch), V(i));
      if(op){ stack.push(ch); T.op('push'); T.s('push', `Put '${ch}' on top of the pile. It waits for its partner.`, vars(ch), V(i, {pushed:1, fly:[{from:'c' + i, to:'st' + (stack.length - 1), text:ch}]})); continue; }
      const cl = ch in pairs;
      T.s('close', cl ? `'${ch}' closes. It must match the top of the stack.` : `'${esc(ch)}' is not a bracket. Skip it.`, vars(ch), V(i));
      if(!cl) continue;
      if(!stack.length){ T.s('pop', 'The stack is empty, so there is nothing for it to close.', vars(ch), V(i, {bad:1})); T.s('bad', 'Return <b>False</b>.', vars(ch), V(i, {bad:1})); return 'False'; }
      const top = stack.pop(), bad = top!==pairs[ch]; T.op();
      T.s('pop', bad ? `The top of the pile is '${top}', but '${ch}' needs '${pairs[ch]}'. They do not match.` : `Take '${top}' off the top. It matches '${ch}', so both are done.`, vars(ch), V(i, {popped:top, bad, fly:[{from:'st' + stack.length, to:'c' + i, text:top, cls:bad ? 'out' : 'good'}]}));
      if(bad){ T.s('bad', 'Return <b>False</b>.', vars(ch), V(i, {bad:1})); return 'False'; }
    }
    T.s('ret', stack.length ? `${stack.length} bracket${stack.length > 1 ? 's were' : ' was'} never closed. Return <b>False</b>.` : 'The stack is empty: every bracket was closed. Return <b>True</b>.', vars(), V(s.length));
    return stack.length ? 'False' : 'True';
  },
  view(v){ const cls = {}, ptr = {};
    v.s.forEach((_, k)=>{ if(k < v.i) cls[k] = 'seen'; });
    if(v.i >= 0 && v.i < v.s.length){ alAdd(cls, v.i, v.bad ? 'bad' : 'cur'); alPtr(ptr, v.i, 'ch'); }
    return alCells(v.s, {cls, ptr, label:'Text', keys:v.s.map((_, k)=> 'c' + k)}) + scFly(v.fly) +
      `<div class="al-stack" aria-label="Stack"><span class="al-stack-h">stack</span><div class="al-stack-in">${v.stack.map((x, k)=>`<b data-k="st${k}" class="${k===v.stack.length - 1 && v.pushed ? 'new' : ''}">${esc(x)}</b>`).join('') || '<em>empty</em>'}</div>${v.popped ? `<span class="al-popped ${v.bad ? 'bad' : ''}">popped ${esc(v.popped)}</span>` : ''}</div>`; },
});

/* ---------- input parsing ---------- */
function alParse(A, raw){
  const I = {};
  for(const f of A.inputs){
    const s = String(raw[f.k]!=null ? raw[f.k] : f.def).trim();
    if(f.type==='ints'){
      const parts = s.split(/[\s,]+/).filter(Boolean);
      if(parts.some(p=> !/^-?\d+$/.test(p))) return {err:`${f.label}: use whole numbers separated by commas.`};
      const a = parts.map(Number), lo = f.lo!=null ? f.lo : -999, hi = f.hi!=null ? f.hi : 999;
      if(a.length < f.min) return {err:`${f.label}: give at least ${f.min} number${f.min > 1 ? 's' : ''}.`};
      if(a.length > f.max) return {err:`${f.label}: at most ${f.max} numbers, so the picture stays readable.`};
      if(a.some(x=> x < lo || x > hi)) return {err:`${f.label}: keep each number between ${lo} and ${hi}.`};
      if(f.sorted && a.some((x, i)=> i && x < a[i - 1])) return {err:`${f.label}: this method only works on a sorted list. Put them in order first.`};
      I[f.k] = a;
    } else if(f.type==='int'){
      if(!/^-?\d+$/.test(s)) return {err:`${f.label}: use a whole number.`};
      const x = Number(s); if(x < f.lo || x > f.hi) return {err:`${f.label}: use a number from ${f.lo} to ${f.hi}.`};
      I[f.k] = x;
    } else if(f.type==='str'){
      if(s.length > f.max) return {err:`${f.label}: at most ${f.max} characters.`};
      if(/["\\\n]/.test(s)) return {err:`${f.label}: leave out quotes and backslashes.`};
      if(f.re && !f.re.test(s)) return {err:`${f.label}: ${f.reMsg}.`};
      I[f.k] = s;
    } else if(f.type==='edges'){
      const parts = s.split(/[\s,]+/).filter(Boolean), es = [];
      for(const p of parts){ const m = p.match(/^([A-Za-z0-9]{1,3})-([A-Za-z0-9]{1,3})$/); if(!m) return {err:`${f.label}: write each edge as two names joined by a dash, like A-B.`}; if(m[1]===m[2]) return {err:`${f.label}: ${p} joins a node to itself.`}; es.push([m[1], m[2]]); }
      if(es.length < f.min || es.length > f.max) return {err:`${f.label}: use ${f.min} to ${f.max} edges.`};
      if(new Set(es.flat()).size > 9) return {err:`${f.label}: at most 9 different nodes.`};
      I[f.k] = es;
    } else if(f.type==='pairs'){
      const parts = s.split(/[\s,]+/).filter(Boolean), ps = [];
      for(const p of parts){ const m = p.match(/^(\d{1,2})-(\d{1,2})$/); if(!m) return {err:`${f.label}: write each range as two indexes joined by a dash, like 1-3.`}; ps.push([+m[1], +m[2]]); }
      if(ps.length < f.min || ps.length > f.max) return {err:`${f.label}: use ${f.min} to ${f.max} ranges.`};
      I[f.k] = ps;
    } else if(f.type==='name'){
      if(!/^[A-Za-z0-9]{1,3}$/.test(s)) return {err:`${f.label}: a node name, like A.`};
      I[f.k] = s;
    }
  }
  const e = A.check ? A.check(I) : '';
  return e ? {err:e} : {I};
}
function alTrace(A, I){
  /* Runs the JavaScript mirror of the algorithm once and records a step per line run. Each step keeps a copy of the
     counters, and ev lists the operations that happened since the previous step (the execution events). */
  const steps = [], C = {}; let ev = [];
  const T = {
    s(tag, note, vars, view){ if(!A.L[tag]) throw new Error(A.id + ': no line tagged ' + tag);
      steps.push({tag, line:A.L[tag], note, vars:JSON.parse(JSON.stringify(vars || {})), view:JSON.parse(JSON.stringify(view || {})), c:Object.assign({}, C), ops:C[A.opk] || 0, ev}); ev = []; },
    op(k, n){ k = k || A.opk; C[k] = (C[k] || 0) + (n || 1); ev.push(k); },
    g(k, v){ if(v > (C[k] || 0)) C[k] = v; },
  };
  const out = A.trace(I, T);
  return {steps, out, ops:C[A.opk] || 0, c:C};
}
/* the program the editor runs: the code above the call line, then the call with this input */
function alProgram(A, I){ return A.lines.slice(0, A.L.call - 1).join('\n') + '\n' + A.call(I) + '\n'; }
/* the Java program: the call line is replaced, everything after it (closing braces, a print) stays */
function alJava(A, I){ const L = A.J.lines, k = A.J.L.call - 1, ind = L[k].match(/^\s*/)[0];
  return [...L.slice(0, k), ...A.jcall(I).split('\n').map(x=> ind + x), ...L.slice(k + 1)].join('\n') + '\n'; }

window.LR_ALGO = { ALGOS, parse: alParse, trace: alTrace, program: alProgram, java: alJava };
