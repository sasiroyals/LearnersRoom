/* 21-algo.js: algorithm visualizers, a page of Practice at #/algorithms.
   Each visualizer shows real Python code and a JavaScript mirror of it that records one step per line run:
   the line, the variables, a picture of the data, and a sentence on what happened. The e2e test
   tests/e2e/check_algos.cjs runs the same Python in Skulpt and checks it prints what the mirror says.
   "Run it in the editor" opens that Python, with the current input, in the real editor. */

/* code with #@tags at line ends: tags name lines, so a trace says T.s('mid', ...) instead of a line number */
function alCode(src){
  const lines = [], L = {};
  src.replace(/^\n+|\s+$/g, '').split('\n').forEach((t, i)=>{
    const m = t.match(/\s*#@(\w+)\s*$/);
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
  const cls = o.cls || {}, ptr = o.ptr || {}, f = o.fmt || String;
  return `<div class="al-cells${o.small ? ' sm' : ''}" role="img" aria-label="${esc(o.label || 'List: ' + a.map(f).join(', '))}">` + a.map((v, i)=>
    `<div class="al-cell ${cls[i] || ''}"><span class="al-v">${esc(f(v))}</span><span class="al-i">${o.noIdx ? '' : i}</span><span class="al-p">${(ptr[i] || []).map(p=>`<i>${esc(p)}</i>`).join('')}</span></div>`).join('') + `</div>`;
}
const alAdd = (o, i, c)=>{ o[i] = o[i] ? o[i] + ' ' + c : c; };
const alPtr = (o, i, p)=>{ (o[i] = o[i] || []).push(p); };
function alTreeSvg(nodes, edges, st, o={}){
  /* nodes: [{id, x, y, t, sub}], edges: [[a, b, cls]], st: {id: class} */
  const W = o.w, H = o.h, by = {}; nodes.forEach(n=> by[n.id] = n);
  return `<svg class="al-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || '')}" style="max-width:${o.max || W}px">` +
    edges.map(([a, b, c])=> `<line class="al-e ${c || ''}" x1="${by[a].x}" y1="${by[a].y}" x2="${by[b].x}" y2="${by[b].y}"/>`).join('') +
    nodes.map(n=> `<g class="al-n ${st[n.id] || ''}" transform="translate(${n.x} ${n.y})"><circle r="${o.r || 17}"/><text dy="4">${esc(n.t)}</text>${n.sub!=null && n.sub!=='' ? `<text class="al-sub" dy="${(o.r || 17) + 15}">${esc(n.sub)}</text>` : ''}</g>`).join('') + `</svg>`;
}

/* ---------- the visualizers ---------- */
const ALGOS = [];
const alDef = d => { Object.assign(d, alCode(d.src)); ALGOS.push(d); return d; };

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
    T.s('init', `best starts as the first number, <b>${best}</b>.`, {best}, V(0));
    for(let i = 1; i < a.length; i++){
      T.s('loop', `Next: i = ${i}.`, {i, best}, V(i));
      T.op(); const gt = a[i] > best;
      T.s('cmp', `Is ${a[i]} bigger than ${best}? <b>${gt ? 'Yes' : 'No'}</b>.`, {i, best, 'nums[i]':a[i]}, V(i));
      if(gt){ best = a[i]; bi = i; T.s('set', `New best: <b>${best}</b>.`, {i, best}, V(i)); }
    }
    T.s('ret', `Every number was checked once. Return <b>${best}</b>.`, {best}, V(a.length));
    return String(best);
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.cur) cls[k] = 'seen'; });
    if(v.cur < v.a.length){ alAdd(cls, v.cur, 'cur'); alPtr(ptr, v.cur, 'i'); }
    alAdd(cls, v.bi, 'best'); alPtr(ptr, v.bi, 'best');
    return alCells(v.a, {cls, ptr}); },
});

alDef({ id:'two-sum', group:'Arrays and hashing', title:'Two sum with a hash map',
  blurb:'Find two numbers that add to a target in one pass, by remembering what you have seen.',
  time:'O(n)', space:'O(n)', ops:'Lookups',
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
    T.s('init', 'An empty dictionary. It will map each number to the index where we saw it.', {target:t, seen:'{}'}, V(-1));
    for(let i = 0; i < a.length; i++){
      const n = a[i];
      T.s('loop', `i = ${i}, n = ${n}.`, {i, n, seen:pyDict(seen)}, V(i));
      const need = t - n;
      T.s('need', `To reach ${t}, ${n} needs a partner of ${t} − ${n} = <b>${need}</b>.`, {i, n, need, seen:pyDict(seen)}, V(i, {need}));
      T.op(); const has = seen.has(need);
      T.s('look', has ? `Is ${need} in seen? <b>Yes</b>, at index ${seen.get(need)}.` : `Is ${need} in seen? <b>No</b>. One lookup, however big the dictionary is.`, {i, n, need, seen:pyDict(seen)}, V(i, {need, hit:has}));
      if(has){ const r = [seen.get(need), i];
        T.s('found', `Return <b>[${r.join(', ')}]</b>: ${a[r[0]]} + ${n} = ${t}.`, {i, n, need}, V(i, {pair:r, need, hit:true}));
        return pyList(r); }
      seen.set(n, i);
      T.s('store', `Remember that ${n} is at index ${i}.`, {i, n, seen:pyDict(seen)}, V(i, {added:n}));
    }
    T.s('none', 'No two numbers add up to the target. Return None.', {seen:pyDict(seen)}, V(-1));
    return 'None';
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.i) cls[k] = 'seen'; });
    if(v.i >= 0){ alAdd(cls, v.i, 'cur'); alPtr(ptr, v.i, 'i'); }
    if(v.pair) v.pair.forEach(k=> alAdd(cls, k, 'found'));
    const rows = v.map.map(([k, x])=> `<tr class="${v.hit && k===v.need ? 'hit' : ''}${v.added===k ? ' new' : ''}"><td>${k}</td><td>${x}</td></tr>`).join('');
    return alCells(v.a, {cls, ptr}) + `<div class="al-map"><table><caption>seen</caption><thead><tr><th>number</th><th>index</th></tr></thead><tbody>${rows || '<tr class="empty"><td colspan="2">empty</td></tr>'}</tbody></table>${v.need!=null ? `<p class="al-look ${v.hit ? 'hit' : ''}">looking for <b>${v.need}</b>${v.hit===undefined ? '' : v.hit ? ': found' : ': not there'}</p>` : ''}</div>`; },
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
    const V = (x={})=> Object.assign({a, lo, hi}, x);
    T.s('init', 'lo starts at the smallest number, hi at the largest.', {lo, hi, target:t}, V());
    for(;;){
      const go = lo < hi;
      T.s('loop', go ? `lo (${lo}) < hi (${hi}): keep going.` : 'lo and hi met. Every pair that could work was ruled out.', {lo, hi}, V());
      if(!go) break;
      const s = a[lo] + a[hi];
      T.s('sum', `${a[lo]} + ${a[hi]} = <b>${s}</b>.`, {lo, hi, s}, V());
      T.op();
      T.s('eq', s===t ? `${s} is the target.` : `${s} is not ${t}.`, {lo, hi, s}, V());
      if(s===t){ T.s('found', `Return <b>(${lo}, ${hi})</b>.`, {lo, hi, s}, V({found:1})); return `(${lo}, ${hi})`; }
      T.s('lt', s < t ? `${s} is too small. Only a bigger left number can help, so ${a[lo]} is ruled out.` : `${s} is too big. Only a smaller right number can help, so ${a[hi]} is ruled out.`, {lo, hi, s}, V());
      if(s < t){ lo++; T.s('up', `lo = ${lo}.`, {lo, hi, s}, V()); }
      else { hi--; T.s('down', `hi = ${hi}.`, {lo, hi, s}, V()); }
    }
    T.s('none', 'No pair adds up to the target. Return None.', {lo, hi}, V());
    return 'None';
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.lo || k > v.hi) cls[k] = 'dim'; });
    alAdd(cls, v.lo, v.found ? 'found' : 'lo'); alPtr(ptr, v.lo, 'lo');
    if(v.hi!==v.lo){ alAdd(cls, v.hi, v.found ? 'found' : 'hi'); } alPtr(ptr, v.hi, 'hi');
    return alCells(v.a, {cls, ptr}); },
});

alDef({ id:'sliding-window', group:'Pointers and windows', title:'Sliding window',
  blurb:'The best sum of k numbers in a row, updating the sum instead of recomputing it.',
  time:'O(n)', space:'O(1)', ops:'Updates',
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
    T.s('init', `Add the first ${k} numbers: window = <b>${w}</b>.`, {k, window:w}, {a, l:0, r:k - 1, bl:-1, k});
    T.s('best0', `best = ${best}.`, {k, window:w, best}, {a, l:0, r:k - 1, bl, k});
    for(let i = k; i < a.length; i++){
      T.s('loop', `i = ${i}: ${a[i]} enters the window and ${a[i - k]} leaves.`, {i, window:w, best}, {a, l:i - k, r:i - 1, enter:i, leave:i - k, bl, k});
      w += a[i] - a[i - k]; T.op();
      T.s('slide', `window = ${w - a[i] + a[i - k]} + ${a[i]} − ${a[i - k]} = <b>${w}</b>. Two operations instead of ${k} additions.`, {i, window:w, best}, {a, l:i - k + 1, r:i, bl, k});
      const better = w > best; if(better){ best = w; bl = i - k + 1; }
      T.s('best', better ? `New best: <b>${best}</b>.` : `best stays ${best}.`, {i, window:w, best}, {a, l:i - k + 1, r:i, bl, k});
    }
    T.s('ret', `Return <b>${best}</b>: the numbers from index ${bl} to ${bl + k - 1}.`, {best}, {a, l:-1, r:-2, bl, k});
    return String(best);
  },
  view(v){ const cls = {}, ptr = {};
    for(let j = v.l; j <= v.r; j++) alAdd(cls, j, 'win');
    if(v.enter!=null){ alAdd(cls, v.enter, 'enter'); alPtr(ptr, v.enter, 'in'); alAdd(cls, v.leave, 'leave'); alPtr(ptr, v.leave, 'out'); }
    if(v.bl >= 0) for(let j = v.bl; j < v.bl + v.k; j++) alAdd(cls, j, 'bestw');
    return alCells(v.a, {cls, ptr}) + `<p class="al-legend"><span class="lg win"></span>window <span class="lg bestw"></span>best so far</p>`; },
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
    const V = (x={})=> Object.assign({a, lo, hi, mid}, x);
    T.s('init', `The target could be anywhere from index 0 to ${hi}.`, {lo, hi, target:t}, V());
    for(;;){
      const go = lo <= hi;
      T.s('loop', go ? `lo ≤ hi: ${hi - lo + 1} candidate${hi - lo ? 's' : ''} left.` : 'lo passed hi: no candidates left.', {lo, hi}, V());
      if(!go) break;
      mid = Math.floor((lo + hi)/2);
      T.s('mid', `mid = (${lo} + ${hi}) // 2 = <b>${mid}</b>.`, {lo, hi, mid}, V());
      T.op(); const eq = a[mid]===t;
      T.s('eq', eq ? `nums[${mid}] is ${t}.` : `nums[${mid}] = ${a[mid]}, not ${t}.`, {lo, hi, mid}, V());
      if(eq){ T.s('found', `Found it. Return <b>${mid}</b>.`, {lo, hi, mid}, V({found:1})); return String(mid); }
      const lt = a[mid] < t;
      T.s('lt', lt ? `${a[mid]} < ${t}: the target can only be to the right. Drop the left half.` : `${a[mid]} > ${t}: the target can only be to the left. Drop the right half.`, {lo, hi, mid}, V());
      if(lt){ lo = mid + 1; T.s('right', `lo = ${lo}.`, {lo, hi, mid}, V()); }
      else { hi = mid - 1; T.s('left', `hi = ${hi}.`, {lo, hi, mid}, V()); }
    }
    T.s('none', `${t} is not in the list. Return <b>-1</b>.`, {lo, hi}, V({mid:null}));
    return '-1';
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.lo || k > v.hi) cls[k] = 'dim'; });
    if(v.lo < v.a.length) alPtr(ptr, v.lo, 'lo');
    if(v.hi >= 0) alPtr(ptr, v.hi, 'hi');
    if(v.mid!=null){ alAdd(cls, v.mid, v.found ? 'found' : 'cur'); alPtr(ptr, v.mid, 'mid'); }
    return alCells(v.a, {cls, ptr}); },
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
    const a = [...I.nums];
    for(let i = 1; i < a.length; i++){
      T.s('loop', `i = ${i}. Everything left of index ${i} is sorted.`, {i}, {a:[...a], sorted:i, i});
      const key = a[i];
      T.s('key', `key = ${key}. Its spot is now free to overwrite.`, {i, key}, {a:[...a], sorted:i, key, hole:i});
      let j = i - 1;
      T.s('j', `j = ${j}: compare from just left of it.`, {i, key, j}, {a:[...a], sorted:i, key, hole:i, j});
      for(;;){
        const c = j >= 0 && a[j] > key; if(j >= 0) T.op();
        T.s('cmp', j < 0 ? 'j = -1: reached the start.' : c ? `${a[j]} > ${key}: shift ${a[j]} one place right.` : `${a[j]} ≤ ${key}: stop here.`, {i, key, j}, {a:[...a], sorted:i, key, hole:j + 1, j});
        if(!c) break;
        a[j + 1] = a[j];
        T.s('shift', `nums[${j + 1}] = ${a[j]}.`, {i, key, j}, {a:[...a], sorted:i, key, hole:j, j});
        j--;
        T.s('dec', `j = ${j}.`, {i, key, j}, {a:[...a], sorted:i, key, hole:j + 1, j});
      }
      a[j + 1] = key;
      T.s('place', `Put ${key} at index ${j + 1}.`, {i, key, j}, {a:[...a], sorted:i + 1, placed:j + 1});
    }
    T.s('ret', `Sorted. Return ${pyList(a)}.`, {nums:pyList(a)}, {a:[...a], sorted:a.length});
    return pyList(a);
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.sorted) cls[k] = 'done'; });
    if(v.hole!=null){ alAdd(cls, v.hole, 'hole'); alPtr(ptr, v.hole, 'gap'); }
    if(v.j!=null && v.j >= 0) alPtr(ptr, v.j, 'j');
    if(v.placed!=null) alAdd(cls, v.placed, 'found');
    return (v.key!=null ? `<p class="al-key">key <b>${v.key}</b></p>` : `<p class="al-key empty">key</p>`) + alCells(v.a, {cls, ptr}) + `<p class="al-legend"><span class="lg done"></span>sorted part <span class="lg hole"></span>free spot</p>`; },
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
  time:'O(2ⁿ)', space:'O(n)', ops:'Calls',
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
      const N = G.nodes[id]; stack.push(id); st[id] = 'active'; T.op();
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
    return alTreeSvg(nodes, edges, st, {w:W, h:H, r:15, label:`Call tree of fib(${v.n})`, max:Math.max(320, W*1.25)}) +
      `<p class="al-legend"><span class="lg active"></span>running <span class="lg wait"></span>waiting for a call <span class="lg done"></span>returned</p>`;
  },
});

alDef({ id:'linked-list', group:'Recursion and trees', title:'Reverse a linked list',
  blurb:'Flip every next pointer with three variables: prev, cur and nxt.',
  time:'O(n)', space:'O(1)', ops:'Pointer flips',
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
    const V = ()=> ({v, dir:[...dir], prev, cur, nxt});
    const vars = ()=> ({prev:nm(prev), cur:nm(cur), nxt:nm(nxt)});
    T.s('call', `The list is built: ${v.join(' → ')} → None.`, {}, V());
    T.s('init', 'prev = None. Nothing is reversed yet.', vars(), V());
    cur = 0; T.s('cur', `cur = head, the node holding ${v[0]}.`, vars(), V());
    for(;;){
      T.s('loop', cur < n ? `cur is ${nm(cur)}, not None: keep going.` : 'cur is None: every pointer is flipped.', vars(), V());
      if(cur >= n) break;
      nxt = cur + 1; T.s('nxt', `Save cur.next (${nm(nxt)}) before it is overwritten, or the rest of the list is lost.`, vars(), V());
      dir[cur] = 'l'; T.op(); T.s('flip', `Point ${v[cur]} back at ${prev < 0 ? 'None' : v[prev]}.`, vars(), V());
      prev = cur; T.s('prev', `prev moves to ${nm(prev)}.`, vars(), V());
      cur = nxt; T.s('adv', `cur moves to ${nm(cur)}.`, vars(), V());
    }
    T.s('ret', `Return prev, ${nm(prev)}: the new head.`, vars(), V());
    const out = pyList([...v].reverse());
    T.s('call', `print shows <b>${out}</b>.`, {}, Object.assign(V(), {done:1}));
    return out;
  },
  view(s){
    const n = s.v.length, ptr = k=> ['prev','cur','nxt'].filter(p=> s[p]===k);
    const lab = k=> `<span class="al-p">${ptr(k).map(p=>`<i>${p}</i>`).join('')}</span>`;
    let h = `<div class="al-ll" role="img" aria-label="Linked list">`;
    h += `<div class="al-none">None${lab(-1)}</div><div class="al-ar">${s.dir[0]==='l' ? '←' : ''}</div>`;
    for(let k = 0; k < n; k++){
      h += `<div class="al-node${s.cur===k ? ' cur' : ''}${s.dir[k]==='l' ? ' flipped' : ''}"><span class="al-v">${s.v[k]}</span>${lab(k)}</div>`;
      if(k < n - 1) h += `<div class="al-ar">${s.dir[k]==='r' ? '→' : s.dir[k + 1]==='l' ? '←' : ''}</div>`;
    }
    h += `<div class="al-ar">${s.dir[n - 1]==='r' ? '→' : ''}</div><div class="al-none">None${lab(n)}</div></div>`;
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
  time:'O(n)', space:'O(h)', ops:'Visits',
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
    const V = (x={})=> Object.assign({vals:I.vals, act, stack:[...stack], seen:[...seenIds]}, x);
    const vars = ()=> ({node: act==null ? 'None' : N[act].v, out:pyList(out), 'call stack': stack.map(id=> N[id].v).join(' → ') || 'empty'});
    T.s('call', 'Insert each value: smaller goes left, bigger or equal goes right. Then walk the tree in order.', {out:'[]'}, V());
    function go(id, side, parent){
      if(id==null){ const was = act; act = null;
        T.s('base', `The ${side} child of ${N[parent].v} is None.`, vars(), V());
        T.s('baseret', 'Nothing there: return.', vars(), V()); act = was; return; }
      act = id; stack.push(id);
      T.s('base', `At ${N[id].v}. Not None.`, vars(), V());
      T.s('left', `Before visiting ${N[id].v}, go all the way down its left side.`, vars(), V());
      go(N[id].l, 'left', id); act = id;
      out.push(N[id].v); seenIds.push(id); T.op();
      T.s('visit', `Left side of ${N[id].v} done. Visit it: out = ${pyList(out)}.`, vars(), V());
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
    return alTreeSvg(nodes, edges, st, {w:W, h:H, label:'Binary search tree', max:Math.max(320, W*1.2)}) +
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
  time:'O(V + E)', space:'O(V)', ops:'Edge checks',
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
    queue = [s]; T.s('q', 'The queue holds nodes waiting to be explored, nearest first.', vars(), V());
    for(;;){
      T.s('loop', queue.length ? `${queue.length} node${queue.length > 1 ? 's' : ''} in the queue.` : 'The queue is empty: every node you can reach has its distance.', vars(), V());
      if(!queue.length) break;
      node = queue.shift(); nb = null;
      T.s('pop', `Take <b>${node}</b> from the front. It is ${dist.get(node)} step${dist.get(node)===1 ? '' : 's'} from ${s}.`, vars(), V());
      for(const x of adj.get(node)){
        nb = x; T.s('nb', `Neighbour of ${node}: ${nb}.`, vars(), V());
        T.op(); const has = dist.has(nb);
        T.s('check', has ? `${nb} already has a distance (${dist.get(nb)}). Skip it.` : `${nb} has no distance yet.`, vars(), V({skip:has}));
        if(!has){ dist.set(nb, dist.get(node) + 1);
          T.s('set', `${nb} is ${dist.get(nb)} step${dist.get(nb) > 1 ? 's' : ''} away: one more than ${node}.`, vars(), V());
          queue.push(nb); T.s('push', `Add ${nb} to the back of the queue.`, vars(), V()); }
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
    return alTreeSvg(nodes, edges, st, {w:W, h:H, label:'Graph', max:Math.max(320, W*1.2)}) +
      `<div class="al-queue"><span>queue</span>${v.queue.length ? v.queue.map(x=>`<b>${esc(x)}</b>`).join('') : '<em>empty</em>'}</div>`;
  },
});

alDef({ id:'dp-coins', group:'Graphs and dynamic programming', title:'Dynamic programming: coin change',
  blurb:'Fill a table of answers to smaller amounts, and build each answer from earlier ones.',
  time:'O(amount × coins)', space:'O(amount)', ops:'Table checks',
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
    const V = (x={})=> Object.assign({dp:[...dp], INF}, x);
    T.s('init', `INF = ${INF}: more coins than could ever be needed. It means "not possible yet".`, {INF}, V());
    T.s('table', 'dp[a] is the fewest coins that make amount a. dp[0] = 0: no coins make 0.', {INF, dp:'[' + dp.map(f).join(', ') + ']'}, V());
    for(let a = 1; a <= A; a++){
      T.s('loop', `Work out dp[${a}].`, {a}, V({a}));
      for(const c of coins){
        T.s('coin', `Try a ${c} coin.`, {a, c}, V({a}));
        T.op(); const fits = c <= a, ok = fits && dp[a - c] + 1 < dp[a];
        T.s('cmp', !fits ? `${c} > ${a}: this coin is too big.` : ok ? `A ${c} coin plus the best way to make ${a - c} (dp[${a - c}] = ${f(dp[a - c])}) is ${dp[a - c] + 1} coins, better than ${f(dp[a])}.` : `dp[${a - c}] + 1 = ${f(dp[a - c] + 1)}: not better than ${f(dp[a])}.`, {a, c, 'dp[a]':f(dp[a]), 'dp[a - c]': fits ? f(dp[a - c]) : '—'}, V({a, from: fits ? a - c : null}));
        if(ok){ dp[a] = dp[a - c] + 1; T.s('set', `dp[${a}] = <b>${dp[a]}</b>.`, {a, c, 'dp[a]':dp[a]}, V({a, from:a - c, set:1})); }
      }
    }
    const r = dp[A] <= A ? dp[A] : -1;
    T.s('ret', r >= 0 ? `Return dp[${A}] = <b>${r}</b>.` : `dp[${A}] is still ∞: no mix of these coins makes ${A}. Return <b>-1</b>.`, {'dp[amount]':f(dp[A])}, V({a:A}));
    return String(r);
  },
  view(v){ const cls = {}, ptr = {};
    if(v.a!=null){ alAdd(cls, v.a, v.set ? 'found' : 'cur'); alPtr(ptr, v.a, 'a'); }
    if(v.from!=null){ alAdd(cls, v.from, 'from'); alPtr(ptr, v.from, 'a − c'); }
    if(v.a!=null) for(let k = v.a + 1; k < v.dp.length; k++) alAdd(cls, k, 'dim');
    return `<p class="al-cap">dp: fewest coins for each amount</p>` + alCells(v.dp, {cls, ptr, fmt:x=> x >= v.INF ? '∞' : String(x), label:'dp table'}); },
});

alDef({ id:'stack', group:'Stacks and queues', title:'Stack: balanced brackets',
  blurb:'Push opening brackets, pop on closing ones, and the last one opened must close first.',
  time:'O(n)', space:'O(n)', ops:'Pops',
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
    T.s('stack', 'An empty stack.', vars(), V(-1));
    for(let i = 0; i < s.length; i++){
      const ch = s[i];
      T.s('loop', `ch = '${esc(ch)}'.`, vars(ch), V(i));
      const op = '([{'.includes(ch);
      T.s('open', op ? `'${ch}' opens.` : `'${esc(ch)}' does not open.`, vars(ch), V(i));
      if(op){ stack.push(ch); T.s('push', `Push '${ch}' on top.`, vars(ch), V(i, {pushed:1})); continue; }
      const cl = ch in pairs;
      T.s('close', cl ? `'${ch}' closes. It must match the top of the stack.` : `'${esc(ch)}' is not a bracket. Skip it.`, vars(ch), V(i));
      if(!cl) continue;
      T.op();
      if(!stack.length){ T.s('pop', 'The stack is empty, so there is nothing for it to close.', vars(ch), V(i, {bad:1})); T.s('bad', 'Return <b>False</b>.', vars(ch), V(i, {bad:1})); return 'False'; }
      const top = stack.pop(), bad = top!==pairs[ch];
      T.s('pop', bad ? `Popped '${top}', but '${ch}' needs '${pairs[ch]}'.` : `Popped '${top}': it matches '${ch}'.`, vars(ch), V(i, {popped:top, bad}));
      if(bad){ T.s('bad', 'Return <b>False</b>.', vars(ch), V(i, {bad:1})); return 'False'; }
    }
    T.s('ret', stack.length ? `${stack.length} bracket${stack.length > 1 ? 's were' : ' was'} never closed. Return <b>False</b>.` : 'The stack is empty: every bracket was closed. Return <b>True</b>.', vars(), V(s.length));
    return stack.length ? 'False' : 'True';
  },
  view(v){ const cls = {}, ptr = {};
    v.s.forEach((_, k)=>{ if(k < v.i) cls[k] = 'seen'; });
    if(v.i >= 0 && v.i < v.s.length){ alAdd(cls, v.i, v.bad ? 'bad' : 'cur'); alPtr(ptr, v.i, 'ch'); }
    return alCells(v.s, {cls, ptr, label:'Text'}) +
      `<div class="al-stack" aria-label="Stack"><span class="al-stack-h">stack</span><div class="al-stack-in">${v.stack.map((x, k)=>`<b class="${k===v.stack.length - 1 && v.pushed ? 'new' : ''}">${esc(x)}</b>`).join('') || '<em>empty</em>'}</div>${v.popped ? `<span class="al-popped ${v.bad ? 'bad' : ''}">popped ${esc(v.popped)}</span>` : ''}</div>`; },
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
      I[f.k] = s;
    } else if(f.type==='edges'){
      const parts = s.split(/[\s,]+/).filter(Boolean), es = [];
      for(const p of parts){ const m = p.match(/^([A-Za-z0-9]{1,3})-([A-Za-z0-9]{1,3})$/); if(!m) return {err:`${f.label}: write each edge as two names joined by a dash, like A-B.`}; if(m[1]===m[2]) return {err:`${f.label}: ${p} joins a node to itself.`}; es.push([m[1], m[2]]); }
      if(es.length < f.min || es.length > f.max) return {err:`${f.label}: use ${f.min} to ${f.max} edges.`};
      if(new Set(es.flat()).size > 9) return {err:`${f.label}: at most 9 different nodes.`};
      I[f.k] = es;
    } else if(f.type==='name'){
      if(!/^[A-Za-z0-9]{1,3}$/.test(s)) return {err:`${f.label}: a node name, like A.`};
      I[f.k] = s;
    }
  }
  const e = A.check ? A.check(I) : '';
  return e ? {err:e} : {I};
}
function alTrace(A, I){
  const steps = []; let ops = 0;
  const T = {
    s(tag, note, vars, view){ if(!A.L[tag]) throw new Error(A.id + ': no line tagged ' + tag); steps.push({line:A.L[tag], note, vars:JSON.parse(JSON.stringify(vars || {})), view:JSON.parse(JSON.stringify(view || {})), ops}); },
    op(){ ops++; },
  };
  const out = A.trace(I, T);
  return {steps, out, ops};
}
/* the program the editor runs: the code above the call line, then the call with this input */
function alProgram(A, I){ return A.lines.slice(0, A.L.call - 1).join('\n') + '\n' + A.call(I) + '\n'; }

/* ---------- the page ---------- */
const al = { id:null, raw:{}, I:null, run:null, i:0, play:false, speed:1, timer:0, err:'' };
const alSaved = id => { try{ return JSON.parse(store.get('lr.algo.' + id) || 'null'); }catch(e){ return null; } };
function alFind(id){ return ALGOS.find(a=> a.id===id); }
function alStop(){ clearTimeout(al.timer); al.play = false; }
function renderAlgos(){
  const box = $('#algo'); if(!box) return;
  if(al.id && alFind(al.id)) return alRenderOne();
  const groups = [...new Set(ALGOS.map(a=> a.group))];
  let n = 0;
  box.innerHTML = `<div class="al-in"><header class="al-top"><p class="al-eye">Practice</p><h1>Watch algorithms run</h1>
    <p class="al-lede">Twelve patterns that come up again and again, from hash maps to dynamic programming. Each one runs line by line on an input you choose: step back and forth, watch the variables change, and count the work it does. Then open the same Python in the editor and run it for real.</p>
    <div class="al-links"><button type="button" class="link-btn inline" id="al-problems">Practice problems</button><button type="button" class="link-btn inline" id="al-editor">Free editor</button></div></header>` +
    groups.map(g=> `<section class="al-grp"><h2>${esc(g)}</h2><ol class="al-idx">` + ALGOS.filter(a=> a.group===g).map(a=>{ n++; const s = alSaved(a.id);
      return `<li><button type="button" class="al-row" data-al="${a.id}"><span class="al-no">${String(n).padStart(2, '0')}</span><span class="al-tt"><b>${esc(a.title)}</b><span>${esc(a.blurb)}</span></span><code>${esc(a.time)}</code>${s && s.done ? '<span class="al-seen" aria-label="Watched to the end">✓</span>' : '<span class="al-seen"></span>'}</button></li>`; }).join('') + `</ol></section>`).join('') + `</div>`;
  box.querySelectorAll('[data-al]').forEach(b=> b.onclick = ()=> alOpen(b.dataset.al));
  $('#al-problems').onclick = ()=>{ pr.view = 'list'; setMode('practice'); };
  $('#al-editor').onclick = ()=> openBlankEditor();
}
function alOpen(id){
  const A = alFind(id); if(!A) return;
  alStop(); al.id = id; al.err = '';
  const s = alSaved(id); al.raw = (s && s.raw) || {};
  const P = alParse(A, al.raw); if(P.err){ al.raw = {}; }
  al.I = (P.I || alParse(A, {}).I); al.run = alTrace(A, al.I); al.i = 0;
  if(mode!=='algorithms') setMode('algorithms'); else { renderAlgos(); routeSync(); }
  scrollTo(0, 0);
}
function alRenderOne(){
  const A = alFind(al.id), box = $('#algo'), k = ALGOS.indexOf(A);
  box.innerHTML = `<div class="al-in al-one">
    <nav class="al-nav"><button type="button" class="link-arrow back" id="al-back"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>All visualizers</button><span class="al-crumb">${k + 1} of ${ALGOS.length} · ${esc(A.group)}</span>
      <span class="spacer"></span><button type="button" class="btn sm" id="al-prev" ${k ? '' : 'disabled'}>Previous</button><button type="button" class="btn sm" id="al-next" ${k < ALGOS.length - 1 ? '' : 'disabled'}>Next</button></nav>
    <header class="al-h"><h1>${esc(A.title)}</h1><p>${esc(A.blurb)}</p></header>
    <div class="al-grid">
      <section class="al-stage" aria-label="Visualizer">
        <form class="al-form" id="al-form">${A.inputs.map(f=> `<label class="al-f al-f-${f.type}"><span>${esc(f.label)}</span><input name="${f.k}" value="${esc(al.raw[f.k]!=null ? al.raw[f.k] : f.def)}" autocomplete="off" spellcheck="false"></label>`).join('')}
          <div class="al-fbtn"><button type="submit" class="btn-ink sm">Run</button><button type="button" class="btn sm" id="al-rand">Random</button><button type="button" class="btn sm" id="al-reset" title="Back to the example input">Example</button></div></form>
        <p class="al-err" id="al-err" role="alert" ${al.err ? '' : 'hidden'}>${esc(al.err)}</p>
        <div class="al-canvas" id="al-canvas"></div>
        <p class="al-note" id="al-note" aria-live="polite"></p>
        <div class="al-ctl" role="group" aria-label="Playback">
          <button type="button" class="al-b" id="al-first" aria-label="First step" title="First step (Home)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M18 6l-8 6 8 6z"/></svg></button>
          <button type="button" class="al-b" id="al-bk" aria-label="Step back" title="Step back (←)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
          <button type="button" class="al-b al-play" id="al-play" aria-label="Play" title="Play or pause (Space)"></button>
          <button type="button" class="al-b" id="al-fw" aria-label="Step forward" title="Step forward (→)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
          <button type="button" class="al-b" id="al-last" aria-label="Last step" title="Last step (End)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M6 6l8 6-8 6z"/></svg></button>
          <input type="range" class="al-scrub" id="al-scrub" min="0" value="0" aria-label="Jump to step">
          <span class="al-count" id="al-count"></span>
          <div class="al-speed" role="radiogroup" aria-label="Speed">${[.5, 1, 2, 4].map(x=> `<button type="button" role="radio" data-sp="${x}" aria-checked="${al.speed===x}">${x}×</button>`).join('')}</div>
        </div>
      </section>
      <aside class="al-side">
        <section class="al-panel al-codep" aria-label="Code"><div class="al-ph"><span>Python</span><button type="button" class="link-btn inline" id="al-edit">Run it in the editor</button></div><pre class="al-code" id="al-code">${A.lines.map((t, j)=> `<div class="ln" data-ln="${j + 1}"><span class="n">${j + 1}</span><span>${hl(t) || ' '}</span></div>`).join('')}</pre></section>
        <section class="al-panel" aria-label="Variables"><div class="al-ph"><span>Variables</span></div><dl class="al-vars" id="al-vars"></dl></section>
        <section class="al-panel" aria-label="Cost"><div class="al-ph"><span>Cost</span></div>
          <div class="al-cx"><div><span>Time</span><b>${esc(A.time)}</b></div><div><span>Extra space</span><b>${esc(A.space)}</b></div><div><span>${esc(A.ops)} so far</span><b id="al-ops">0</b></div></div>
          <p class="al-cost">${esc(A.cost)}</p></section>
      </aside>
    </div></div>`;
  const on = (id, f)=>{ const b = box.querySelector(id); if(b) b.onclick = f; };
  on('#al-back', ()=>{ alStop(); al.id = null; renderAlgos(); routeSync(); });
  on('#al-prev', ()=> alOpen(ALGOS[k - 1].id));
  on('#al-next', ()=> alOpen(ALGOS[k + 1].id));
  on('#al-first', ()=>{ alStop(); alGo(0); });
  on('#al-bk', ()=>{ alStop(); alGo(al.i - 1); });
  on('#al-fw', ()=>{ alStop(); alGo(al.i + 1); });
  on('#al-last', ()=>{ alStop(); alGo(al.run.steps.length - 1); });
  on('#al-play', ()=> al.play ? (alStop(), alSync()) : alPlay());
  on('#al-rand', ()=>{ const r = A.rand(); box.querySelectorAll('#al-form input').forEach(x=>{ if(r[x.name]!=null) x.value = r[x.name]; }); alApply(); });
  on('#al-reset', ()=>{ box.querySelectorAll('#al-form input').forEach(x=>{ x.value = A.inputs.find(f=> f.k===x.name).def; }); alApply(); });
  on('#al-edit', ()=>{ alStop(); if(lang!=='py') setLang('py'); prOpenCode(alProgram(A, al.I), 'Visualizer: ' + A.title, {kind:'example', id:'algo-' + A.id}); });
  box.querySelector('#al-form').onsubmit = e=>{ e.preventDefault(); alApply(); };
  box.querySelector('#al-scrub').oninput = e=>{ alStop(); alGo(+e.target.value); };
  box.querySelectorAll('[data-sp]').forEach(b=> b.onclick = ()=>{ al.speed = +b.dataset.sp; box.querySelectorAll('[data-sp]').forEach(x=> x.setAttribute('aria-checked', x===b)); });
  alGo(al.i);
}
function alApply(){
  const A = alFind(al.id), raw = {};
  document.querySelectorAll('#al-form input').forEach(x=> raw[x.name] = x.value);
  const P = alParse(A, raw), e = $('#al-err');
  if(P.err){ al.err = P.err; e.textContent = P.err; e.hidden = false; return; }
  al.err = ''; e.hidden = true; alStop();
  al.raw = raw; al.I = P.I; al.run = alTrace(A, P.I); al.i = 0;
  store.set('lr.algo.' + A.id, JSON.stringify(Object.assign(alSaved(A.id) || {}, {raw})));
  alGo(0);
}
function alGo(i){
  const A = alFind(al.id), S = al.run.steps; if(!A || !S.length) return;
  al.i = Math.max(0, Math.min(S.length - 1, i));
  const st = S[al.i], prev = S[al.i - 1];
  $('#al-canvas').innerHTML = A.view(st.view);
  const last = al.i===S.length - 1;
  $('#al-note').innerHTML = st.note + (last ? `<span class="al-out">Prints <code>${esc(al.run.out)}</code></span>` : '');
  document.querySelectorAll('#al-code .ln').forEach(l=>{ const on = +l.dataset.ln===st.line; l.classList.toggle('active', on); if(on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
  const ln = document.querySelector('#al-code .ln.active'); if(ln){ const pre = $('#al-code'); const t = ln.offsetTop - pre.offsetTop; if(t < pre.scrollTop || t > pre.scrollTop + pre.clientHeight - 24) pre.scrollTop = t - 40; }
  const pv = prev ? prev.vars : {};
  const keys = Object.keys(st.vars);
  $('#al-vars').innerHTML = keys.length ? keys.map(k=> `<div class="${prev && JSON.stringify(pv[k])!==JSON.stringify(st.vars[k]) ? 'chg' : ''}"><dt>${esc(k)}</dt><dd>${esc(String(st.vars[k]))}</dd></div>`).join('') : '<p class="al-none-v">No variables yet.</p>';
  $('#al-ops').textContent = st.ops;
  const sc = $('#al-scrub'); sc.max = S.length - 1; sc.value = al.i;
  $('#al-count').textContent = `${al.i + 1} / ${S.length}`;
  $('#al-first').disabled = $('#al-bk').disabled = al.i===0;
  $('#al-fw').disabled = $('#al-last').disabled = last;
  if(last && !(alSaved(A.id) || {}).done) store.set('lr.algo.' + A.id, JSON.stringify(Object.assign(alSaved(A.id) || {}, {done:1, at:Date.now()})));
  alSync();
}
function alSync(){
  const b = $('#al-play'); if(!b) return;
  b.innerHTML = al.play ? '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>' : '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z"/></svg>';
  b.setAttribute('aria-label', al.play ? 'Pause' : 'Play');
}
function alPlay(){
  if(al.i >= al.run.steps.length - 1) alGo(0);
  al.play = true; alSync();
  const tick = ()=>{ if(!al.play || mode!=='algorithms') return; if(al.i >= al.run.steps.length - 1){ alStop(); alSync(); return; } alGo(al.i + 1); al.timer = setTimeout(tick, 900/al.speed); };
  al.timer = setTimeout(tick, 900/al.speed);
}
document.addEventListener('keydown', e=>{
  if(mode!=='algorithms' || !al.id || sx.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if(e.target.closest && e.target.closest('input, textarea, select, button[role="radio"]')) return;
  if(e.key==='ArrowRight'){ e.preventDefault(); alStop(); alGo(al.i + 1); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); alStop(); alGo(al.i - 1); }
  else if(e.key===' ' && !(e.target.closest && e.target.closest('button'))){ e.preventDefault(); al.play ? (alStop(), alSync()) : alPlay(); }
  else if(e.key==='Home'){ e.preventDefault(); alStop(); alGo(0); }
  else if(e.key==='End'){ e.preventDefault(); alStop(); alGo(al.run.steps.length - 1); }
});
PAGES.algorithms = {
  el:'#algo', tab:'practice',
  render: renderAlgos,
  stop: alStop,
  home(){ alStop(); al.id = null; renderAlgos(); routeSync(); },
  route: ()=> al.id ? '/' + al.id : '',
  open(rest){ if(rest && alFind(rest)){ if(al.id!==rest) alOpen(rest); } else if(al.id){ alStop(); al.id = null; renderAlgos(); } },
  search(add){ add('Algorithm visualizers', 'Practice · watch 12 patterns run', ()=>{ al.id = null; setMode('algorithms'); }); ALGOS.forEach(a=> add(a.title, 'Visualizer · ' + a.time, ()=> alOpen(a.id))); },
};
window.LR_ALGO = { ALGOS, parse: alParse, trace: alTrace, program: alProgram, state: al };
