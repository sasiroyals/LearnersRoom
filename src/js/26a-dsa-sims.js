/* 26a-dsa-sims.js: the simulations added with the DSA section. Each one is the same shape as those in 21-algo.js:
   Python, Java and pseudocode sharing line tags, a JavaScript mirror (trace) that records one step per line run with
   typed operation counters, a picture of each step (view), example and random inputs, and count(I) for big inputs. */

/* bars for sorting: height follows the value; data-k gives every value an identity so the player can glide it to its
   new place when it moves (see dsMorph in 27-dsa.js) */
import { esc } from './00-core.js';
import { alAdd, alCells, alPtr, alTreeSvg, scChip, scFly } from './20k-scenes.js';
import { alDef, alRint, pyList } from './21-algo.js';
import { dsRand, dsRange, dsShuffle, jArr } from './26-dsa-code.js';
export function alBars(a, o={}){
  const cls = o.cls || {}, ptr = o.ptr || {}, ids = o.ids || a.map((_, i)=> i);
  const max = Math.max(1, ...a.map(x=> Math.abs(x)));
  return `<div class="al-bars${a.length > 12 ? ' tight' : ''}" style="--n:${a.length}" role="img" aria-label="${esc(o.label || 'List: ' + a.join(', '))}">` + a.map((v, i)=>
    `<div class="al-bar ${cls[i] || ''}" data-k="${ids[i]}"><span class="al-bv">${esc(String(v))}</span><i style="height:${10 + Math.round(90*Math.abs(v)/max)}%"></i><span class="al-i">${i}</span><span class="al-p">${(ptr[i] || []).map(p=>`<i>${esc(p)}</i>`).join('')}</span></div>`).join('') + `</div>`;
}
export const pyTuple = a => '(' + a.join(', ') + ')';

/* ---------------- Foundations ---------------- */

alDef({ id:'factorial', group:'Foundations', title:'Recursion: the call stack',
  blurb:'Watch factorial(n) pile frames on the call stack, hit the base case, then multiply on the way back.',
  time:'O(n)', space:'O(n)', ops:'Calls', opk:'call',
  cost:'One call per value from n down to 1, and every call waits on the stack until the one above it returns, so the stack is n frames deep.',
  inputs:[{k:'n', label:'n', type:'int', def:'5', lo:1, hi:10}],
  rand:()=>({n:String(3 + Math.floor(Math.random()*6))}),
  src:`
def factorial(n):
    if n <= 1:                     #@base
        return 1                   #@baseret
    rest = factorial(n - 1)        #@rec
    return n * rest                #@ret

print(factorial(5))                #@call`,
  call: I=> `print(factorial(${I.n}))`,
  java:`
public class Main {
    static long factorial(int n) {
        if (n <= 1) {                       //@base
            return 1;                       //@baseret
        }
        long rest = factorial(n - 1);       //@rec
        return n * rest;                    //@ret
    }

    public static void main(String[] args) {
        System.out.println(factorial(5));   //@call
    }
}`,
  jcall: I=> `System.out.println(factorial(${I.n}));`,
  pseudo:`
function factorial(n)
    if n ≤ 1                       #@base
        return 1                   #@baseret
    rest ← factorial(n − 1)        #@rec
    return n × rest                #@ret

print factorial(n)                 #@call`,
  trace(I, T){
    const fr = [];  /* frames, bottom first: {n, rest, ret, st} */
    const V = (x={})=> Object.assign({fr:fr.map(f=> Object.assign({}, f))}, x);
    const vars = ()=> { const f = fr[fr.length - 1]; return f ? {n:f.n, rest: f.rest==null ? '—' : f.rest, 'stack depth':fr.length} : {'stack depth':0}; };
    T.s('call', `Call factorial(${I.n}). A new frame goes on the call stack.`, {'stack depth':0}, V());
    function call(n){
      fr.push({n, rest:null, st:'run'}); T.op('call'); T.g('depth', fr.length);
      T.s('base', `factorial(${n}) starts with its own n = ${n}. Is ${n} ≤ 1? <b>${n <= 1 ? 'Yes' : 'No'}</b>.`, vars(), V());
      const back = v=> [{from:'f' + (fr.length - 1), to:fr.length > 1 ? 'f' + (fr.length - 2) : 'f-main', text:String(v), cls:'good'}];
      if(n <= 1){ fr[fr.length - 1].ret = 1; T.s('baseret', 'Base case: return <b>1</b>. This frame is done and leaves the stack.', vars(), V({ret:1, fly:back(1)})); fr.pop(); return 1; }
      fr[fr.length - 1].st = 'wait';
      T.s('rec', `factorial(${n}) needs factorial(${n - 1}) first. It pauses here and keeps its n = ${n} on the stack.`, vars(), V());
      const r = call(n - 1); const f = fr[fr.length - 1]; f.rest = r; f.st = 'run';
      T.s('rec', `factorial(${n - 1}) came back with <b>${r}</b>. factorial(${n}) wakes up: rest = ${r}.`, vars(), V({got:fr.length - 1}));
      const out = n*r; f.ret = out; T.op('mul');
      T.s('ret', `Return ${n} × ${r} = <b>${out}</b>. Pop this frame.`, vars(), V({ret:out, fly:back(out)}));
      fr.pop(); return out;
    }
    const r = call(I.n);
    T.s('call', `The stack is empty again. print shows <b>${r}</b>.`, {'stack depth':0}, V({done:r}));
    return String(r);
  },
  view(v){
    const fr = v.fr, H = 46, W = 300, n = fr.length, h = Math.max(1, n)*H + 70;
    let s = `<svg class="al-svg ds-stack" viewBox="0 0 ${W + 120} ${h}" role="img" aria-label="Call stack with ${n} frame${n===1 ? '' : 's'}" style="max-width:${W + 120}px">`;
    s += `<text class="ds-cap" x="10" y="16">call stack (top is running)</text>`;
    s += `<rect class="ds-floor" data-fx="f-main" x="10" y="${h - 22}" width="${W}" height="10" rx="2"/><text class="ds-cap" x="${W + 18}" y="${h - 13}">main</text>`;
    fr.forEach((f, i)=>{
      const y = h - 30 - (i + 1)*H, top = i===n - 1;
      s += `<g class="ds-frame ${top ? (f.st==='wait' ? 'wait' : 'top') : 'wait'}${f.ret!=null ? ' ret' : ''}" data-fx="f${i}" transform="translate(10 ${y})">
        <rect class="ds-side" x="6" y="6" width="${W}" height="${H - 8}" rx="8"/><rect class="ds-face" width="${W}" height="${H - 8}" rx="8"/>
        <text class="ds-fn" x="14" y="${(H - 8)/2 + 5}">factorial(${f.n})</text>
        <text class="ds-kv" x="150" y="${(H - 8)/2 + 5}">n = ${f.n}${f.rest!=null ? `, rest = ${f.rest}` : ''}</text>
        ${f.ret!=null ? `<text class="ds-ret" x="${W - 12}" y="${(H - 8)/2 + 5}" text-anchor="end">→ ${f.ret}</text>` : ''}</g>`;
    });
    if(!n && v.done!=null) s += `<text class="ds-big" x="${W/2 + 10}" y="${h/2}" text-anchor="middle">${v.done}</text>`;
    return s + `</svg>${scFly(v.fly)}<p class="al-legend"><span class="lg active"></span>running <span class="lg wait"></span>paused, waiting for the call above</p>`;
  },
  gen:n=> ({n}),
  count:I=> ({call:I.n, depth:I.n, mul:Math.max(0, I.n - 1)}),
});

alDef({ id:'dyn-array', group:'Foundations', title:'Amortized cost: a growing array',
  blurb:'Append to an array that doubles when it is full, and count every copy it makes.',
  time:'O(1) amortized per append', space:'O(n)', ops:'Copies', opk:'copy',
  cost:'Copies happen only when the array is full: 1 + 2 + 4 + … < 2n in total. Spread over n appends that is under 2 copies each, so one append costs O(1) on average even though a single append can cost O(n).',
  inputs:[{k:'vals', label:'Values to append', type:'ints', def:'7, 3, 9, 4, 1, 8', min:1, max:16}],
  rand:()=>({vals: alRint(5 + Math.floor(Math.random()*10), 1, 99).join(', ')}),
  src:`
def append_all(values):
    cap, size, copies = 1, 0, 0          #@init
    data = [None] * cap                  #@alloc
    for v in values:                     #@loop
        if size == cap:                  #@full
            cap *= 2                     #@grow
            bigger = [None] * cap        #@new
            for k in range(size):        #@copyloop
                bigger[k] = data[k]      #@copy
                copies += 1
            data = bigger                #@move
        data[size] = v                   #@put
        size += 1
    return (size, cap, copies)           #@ret

print(append_all([7, 3, 9, 4, 1, 8]))   #@call`,
  call: I=> `print(append_all(${pyList(I.vals)}))`,
  java:`
public class Main {
    static String appendAll(int[] values) {
        int cap = 1, size = 0, copies = 0;              //@init
        int[] data = new int[cap];                      //@alloc
        for (int v : values) {                          //@loop
            if (size == cap) {                          //@full
                cap *= 2;                               //@grow
                int[] bigger = new int[cap];            //@new
                for (int k = 0; k < size; k++) {        //@copyloop
                    bigger[k] = data[k];                //@copy
                    copies++;
                }
                data = bigger;                          //@move
            }
            data[size] = v;                             //@put
            size++;
        }
        return "(" + size + ", " + cap + ", " + copies + ")";   //@ret
    }

    public static void main(String[] args) {
        System.out.println(appendAll(new int[]{7, 3, 9, 4, 1, 8}));  //@call
    }
}`,
  jcall: I=> `System.out.println(appendAll(${jArr(I.vals)}));`,
  pseudo:`
function append_all(values)
    cap ← 1, size ← 0, copies ← 0        #@init
    data ← new array of cap slots        #@alloc
    for each v in values                 #@loop
        if size = cap                    #@full
            cap ← cap × 2                #@grow
            bigger ← new array of cap slots   #@new
            for k ← 0 to size − 1        #@copyloop
                bigger[k] ← data[k]      #@copy
            data ← bigger                #@move
        data[size] ← v, size ← size + 1  #@put
    return (size, cap, copies)           #@ret

print append_all(values)                 #@call`,
  trace(I, T){
    let cap = 1, size = 0, copies = 0, data = [null], old = null;
    const V = (x={})=> Object.assign({data:[...data], cap, size, copies, old: old ? [...old] : null}, x);
    const vars = (x={})=> Object.assign({cap, size, copies}, x);
    T.s('init', 'Start with room for one value and nothing in it.', vars(), V());
    T.s('alloc', 'data has 1 slot.', vars(), V());
    I.vals.forEach((v, idx)=>{
      T.s('loop', `Append ${v} (value ${idx + 1} of ${I.vals.length}).`, vars({v}), V({next:v}));
      const full = size===cap;
      T.s('full', full ? `All ${cap} slots are taken. There is no room, so the array has to grow.` : `${cap - size} free slot${cap - size > 1 ? 's' : ''}: no copying needed.`, vars({v}), V({next:v, full}));
      if(full){
        cap *= 2; T.s('grow', `Double the capacity to <b>${cap}</b>.`, vars({v}), V({next:v}));
        old = data; data = Array(cap).fill(null);
        T.s('new', `Ask for a new block of ${cap} slots. The old one is still there.`, vars({v}), V({next:v}));
        for(let k = 0; k < size; k++){
          T.s('copyloop', `Copy slot ${k}.`, vars({v, k}), V({next:v, k}));
          data[k] = old[k]; copies++; T.op('copy'); T.g('aux', cap);
          T.s('copy', `${old[k]} moves into the new block. Copies so far: <b>${copies}</b>.`, vars({v, k}), V({next:v, k, copied:k}));
        }
        T.s('move', `Point data at the bigger block. The old block of ${cap/2} slot${cap/2 > 1 ? 's' : ''} is released.`, vars({v}), V({next:v, freed:1})); old = null;
      }
      data[size] = v; size++; T.op('write'); T.g('aux', cap);
      T.s('put', `Write ${v} into slot ${size - 1}. One write.`, vars({v}), V({put:size - 1}));
    });
    T.s('ret', `${size} appends cost ${size} writes and ${copies} copies: ${((size + copies)/size).toFixed(2)} operations per append on average.`, vars(), V());
    T.s('call', `print shows <b>${pyTuple([size, cap, copies])}</b>.`, vars(), V());
    return pyTuple([size, cap, copies]);
  },
  view(v){
    /* a value keeps its identity (data-k) as it is copied from the old block into the new one, so it glides across */
    const moved = k => v.old && (v.copied!=null ? k <= v.copied : false);
    const block = (a, o)=> `<div class="da-blk${o.old ? ' old' : ''}${o.freed ? ' freed' : ''}"><p class="da-h"><span>${o.label}</span><span class="tnum">${o.sub}</span></p><div class="da-tray" style="--n:${a.length}">` + a.map((x, i)=>{
        const here = o.old ? !moved(i) && !o.freed : true, id = here ? ` data-k="v${i}"` : '';
        return `<div class="da-sock${x!=null ? ' used' : ''}${o.hi===i ? ' cur' : ''}"><span class="da-i tnum">${i}</span>${x==null ? '' : `<span class="da-v${o.put===i ? ' put' : ''}${o.hi===i ? ' cur' : ''}${!here ? ' left' : ''}"${id}>${x}</span>`}</div>`; }).join('') + `</div></div>`;
    const size = v.size, cap = v.cap;
    return `<div class="da" role="img" aria-label="Growing array: size ${size}, capacity ${cap}">
      <p class="da-stats"><span>size <b class="tnum">${size}</b></span><span>capacity <b class="tnum">${cap}</b></span><span>copies so far <b class="tnum">${v.copies}</b></span>${v.next!=null ? `<span class="da-next">next value <span class="da-v in" data-k="v${size}">${v.next}</span></span>` : ''}</p>
      ${v.old ? block(v.old, {label: v.freed ? 'old block, released' : 'old block', sub:`${v.old.length} slot${v.old.length > 1 ? 's' : ''}`, old:1, freed:v.freed, size:v.old.length, hi:v.k}) : ''}
      ${block(v.data, {label: v.old ? 'new block, twice as big' : 'data', sub:`${size} of ${cap} slots used`, size, hi:v.copied, put:v.put})}
      <p class="da-pol">Growth policy in this lesson: double the capacity when it is full.</p></div>`;
  },
  gen:n=> ({vals: dsRand(n, 0, 99)}),
  count:I=> { let cap = 1, copies = 0; const n = I.vals.length; for(let size = 0; size < n; size++){ if(size===cap){ copies += size; cap *= 2; } } return {copy:copies, write:n, aux:cap}; },
});

/* ---------------- Arrays and strings ---------------- */

export function dsArrayEdit(kind){
  const ins = kind==='insert';
  return {
    id: ins ? 'array-insert' : 'array-delete', group:'Arrays and strings', title: ins ? 'Insert into an array' : 'Delete from an array',
    blurb: ins ? 'Make room at an index by shifting everything after it one place right.' : 'Close the gap at an index by shifting everything after it one place left.',
    time:'O(n)', space:'O(1)', ops:'Shifts', opk:'shift',
    cost: ins ? 'Inserting at index i moves the n − i values after it. At the end that is 0 moves; at the front it is all n. Appending is cheap, inserting at the front is not.' : 'Deleting at index i moves the n − i − 1 values after it left. Deleting the last value moves nothing.',
    inputs: ins ? [{k:'nums', label:'Numbers', type:'ints', def:'10, 20, 30, 40, 50', min:1, max:12}, {k:'index', label:'Index', type:'int', def:'1', lo:0, hi:12}, {k:'value', label:'Value', type:'int', def:'15', lo:-999, hi:999}]
      : [{k:'nums', label:'Numbers', type:'ints', def:'10, 20, 30, 40, 50', min:1, max:12}, {k:'index', label:'Index', type:'int', def:'1', lo:0, hi:11}],
    rand:()=>{ const a = alRint(6 + Math.floor(Math.random()*4), 1, 99); return ins ? {nums:a.join(', '), index:String(Math.floor(Math.random()*(a.length + 1))), value:String(Math.floor(Math.random()*99))} : {nums:a.join(', '), index:String(Math.floor(Math.random()*a.length))}; },
    check:I=> ins ? (I.index > I.nums.length ? `Index: use 0 to ${I.nums.length}.` : '') : (I.index >= I.nums.length ? `Index: use 0 to ${I.nums.length - 1}.` : ''),
    src: ins ? `
def insert_at(nums, index, value):
    nums.append(0)                               #@grow
    for j in range(len(nums) - 1, index, -1):    #@loop
        nums[j] = nums[j - 1]                    #@shift
    nums[index] = value                          #@put
    return nums                                  #@ret

print(insert_at([10, 20, 30, 40, 50], 1, 15))    #@call` : `
def delete_at(nums, index):
    for j in range(index, len(nums) - 1):        #@loop
        nums[j] = nums[j + 1]                    #@shift
    nums.pop()                                   #@shrink
    return nums                                  #@ret

print(delete_at([10, 20, 30, 40, 50], 1))        #@call`,
    call: I=> ins ? `print(insert_at(${pyList(I.nums)}, ${I.index}, ${I.value}))` : `print(delete_at(${pyList(I.nums)}, ${I.index}))`,
    java: ins ? `
import java.util.*;

public class Main {
    static int[] insertAt(int[] nums, int index, int value) {
        int[] out = Arrays.copyOf(nums, nums.length + 1);   //@grow
        for (int j = out.length - 1; j > index; j--) {      //@loop
            out[j] = out[j - 1];                            //@shift
        }
        out[index] = value;                                 //@put
        return out;                                         //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(insertAt(new int[]{10, 20, 30, 40, 50}, 1, 15)));  //@call
    }
}` : `
import java.util.*;

public class Main {
    static int[] deleteAt(int[] nums, int index) {
        for (int j = index; j < nums.length - 1; j++) {     //@loop
            nums[j] = nums[j + 1];                          //@shift
        }
        return Arrays.copyOf(nums, nums.length - 1);        //@shrink
    }                                                       //@ret

    public static void main(String[] args) {
        System.out.println(Arrays.toString(deleteAt(new int[]{10, 20, 30, 40, 50}, 1)));  //@call
    }
}`,
    jcall: I=> ins ? `System.out.println(Arrays.toString(insertAt(${jArr(I.nums)}, ${I.index}, ${I.value})));` : `System.out.println(Arrays.toString(deleteAt(${jArr(I.nums)}, ${I.index})));`,
    pseudo: ins ? `
function insert_at(nums, index, value)
    add one empty slot at the end             #@grow
    for j ← last index down to index + 1      #@loop
        nums[j] ← nums[j − 1]                 #@shift
    nums[index] ← value                       #@put
    return nums                               #@ret

print insert_at(nums, index, value)           #@call` : `
function delete_at(nums, index)
    for j ← index to length(nums) − 2         #@loop
        nums[j] ← nums[j + 1]                 #@shift
    remove the last slot                      #@shrink
    return nums                               #@ret

print delete_at(nums, index)                  #@call`,
    trace(I, T){
      const a = [...I.nums], ids = a.map((_, i)=> i); let nid = a.length;
      const V = (x={})=> Object.assign({a:[...a], ids:[...ids], at:I.index}, x);
      if(ins){
        a.push(null); ids.push(nid++);
        T.s('grow', `Add a free slot at the end: the list is now ${a.length} long.`, {index:I.index, value:I.value}, V());
        for(let j = a.length - 1; j > I.index; j--){
          T.s('loop', `j = ${j}.`, {j}, V({j}));
          a[j] = a[j - 1]; [ids[j], ids[j - 1]] = [ids[j - 1], ids[j]]; a[j - 1] = null; T.op('shift');
          T.s('shift', `Move ${a[j]} from index ${j - 1} to ${j}.`, {j}, V({j, moved:j}));
        }
        T.s('loop', I.index===a.length - 1 ? 'Nothing after the index: no shifting.' : `Index ${I.index} is free now.`, {index:I.index}, V());
        a[I.index] = I.value; T.op('write');
        T.s('put', `Write ${I.value} at index ${I.index}.`, {index:I.index, value:I.value}, V({put:I.index}));
      } else {
        T.s('loop', `Remove the value at index ${I.index} (${a[I.index]}).`, {index:I.index}, V({gone:I.index}));
        a[I.index] = null;
        for(let j = I.index; j < a.length - 1; j++){
          a[j] = a[j + 1]; a[j + 1] = null; [ids[j], ids[j + 1]] = [ids[j + 1], ids[j]]; T.op('shift');
          T.s('shift', `Move ${a[j]} from index ${j + 1} to ${j}.`, {j}, V({j, moved:j}));
        }
        a.pop(); ids.pop();
        T.s('shrink', 'Drop the free slot at the end.', {}, V());
      }
      const out = pyList(a);
      T.s('ret', `Return ${out}.`, {nums:out}, V());
      T.s('call', `print shows <b>${out}</b>.`, {}, V());
      return out;
    },
    view(v){ const cls = {}, ptr = {};
      v.a.forEach((x, k)=>{ if(x==null) alAdd(cls, k, 'hole'); });
      if(v.moved!=null) alAdd(cls, v.moved, 'cur');
      if(v.put!=null) alAdd(cls, v.put, 'found');
      if(v.gone!=null) alAdd(cls, v.gone, 'bad');
      if(v.j!=null) alPtr(ptr, v.j, 'j');
      return alCells(v.a, {cls, ptr, fmt:x=> x==null ? '' : String(x), keys:v.ids}) + `<p class="al-legend"><span class="lg hole"></span>free slot</p>`; },
    gen:(n, kind)=> ({nums: dsRand(n, 0, 99), index: kind==='best' ? (ins ? n : n - 1) : kind==='worst' ? 0 : Math.floor(n/2), value:1}),
    count:I=> ins ? {shift: I.nums.length - I.index, write:1} : {shift: I.nums.length - I.index - 1},
  };
}
alDef(dsArrayEdit('insert'));
alDef(dsArrayEdit('delete'));

alDef({ id:'window-shrink', group:'Arrays and strings', title:'Sliding window that grows and shrinks',
  blurb:'Find the shortest run of numbers whose sum reaches a target: grow on the right, shrink from the left.',
  time:'O(n)', space:'O(1)', ops:'Window updates', opk:'upd',
  cost:'hi moves right n times and lo moves right at most n times, and neither ever moves back, so there are at most 2n updates in total, not n² as when trying every start and end.',
  inputs:[{k:'nums', label:'Positive numbers', type:'ints', def:'2, 3, 1, 2, 4, 3', min:1, max:14, lo:1, hi:99}, {k:'target', label:'Target sum', type:'int', def:'7', lo:1, hi:999}],
  rand:()=>{ const a = alRint(9, 1, 9); return {nums:a.join(', '), target:String(8 + Math.floor(Math.random()*10))}; },
  src:`
def shortest_window(nums, target):
    best = len(nums) + 1                       #@init
    total = lo = 0                             #@zero
    for hi in range(len(nums)):                #@loop
        total += nums[hi]                      #@grow
        while total >= target:                 #@check
            best = min(best, hi - lo + 1)      #@best
            total -= nums[lo]                  #@shrink
            lo += 1                            #@move
    return best if best <= len(nums) else 0    #@ret

print(shortest_window([2, 3, 1, 2, 4, 3], 7))  #@call`,
  call: I=> `print(shortest_window(${pyList(I.nums)}, ${I.target}))`,
  java:`
public class Main {
    static int shortestWindow(int[] nums, int target) {
        int best = nums.length + 1;                     //@init
        int total = 0, lo = 0;                          //@zero
        for (int hi = 0; hi < nums.length; hi++) {      //@loop
            total += nums[hi];                          //@grow
            while (total >= target) {                   //@check
                best = Math.min(best, hi - lo + 1);     //@best
                total -= nums[lo];                      //@shrink
                lo++;                                   //@move
            }
        }
        return best <= nums.length ? best : 0;          //@ret
    }

    public static void main(String[] args) {
        System.out.println(shortestWindow(new int[]{2, 3, 1, 2, 4, 3}, 7));  //@call
    }
}`,
  jcall: I=> `System.out.println(shortestWindow(${jArr(I.nums)}, ${I.target}));`,
  pseudo:`
function shortest_window(nums, target)
    best ← length(nums) + 1                  #@init
    total ← 0, lo ← 0                        #@zero
    for hi ← 0 to length(nums) − 1           #@loop
        total ← total + nums[hi]             #@grow
        while total ≥ target                 #@check
            best ← min(best, hi − lo + 1)    #@best
            total ← total − nums[lo]         #@shrink
            lo ← lo + 1                      #@move
    return best, or 0 if no window reached target   #@ret

print shortest_window(nums, target)          #@call`,
  trace(I, T){
    const a = I.nums, t = I.target, n = a.length; let best = n + 1, total = 0, lo = 0, hi = -1, bl = -1, bh = -1;
    const fb = ()=> best > n ? '∞' : best;
    const V = (x={})=> Object.assign({a, lo, hi, bl, bh, total, t}, x);
    T.s('init', `best starts bigger than any real window (${n + 1}), meaning "none found yet".`, {target:t, best:fb()}, V());
    T.s('zero', 'The window starts empty, with a total of 0.', {lo, total, best:fb()}, V());
    for(hi = 0; hi < n; hi++){
      T.s('loop', `Stretch the window one box to the right.`, {lo, hi, total, best:fb()}, V({enter:hi}));
      total += a[hi]; T.op('upd');
      T.s('grow', `Add ${a[hi]} to the total: now <b>${total}</b>.`, {lo, hi, total, best:fb()}, V({enter:hi, fly:[{from:'c' + hi, to:'tot', text:'+' + a[hi]}]}));
      for(;;){
        const ok = total >= t;
        T.s('check', ok ? `${total} ≥ ${t}: this window works. Can a shorter one work too?` : `${total} < ${t}: not enough yet. Grow again.`, {lo, hi, total, best:fb()}, V({ok}));
        if(!ok) break;
        const len = hi - lo + 1; if(len < best){ best = len; bl = lo; bh = hi; }
        T.s('best', `This window is ${len} long. The shortest so far is <b>${fb()}</b>.`, {lo, hi, total, best:fb()}, V({ok:1}));
        total -= a[lo]; T.op('upd');
        T.s('shrink', `Drop ${a[lo]} from the left. The total falls to ${total}.`, {lo, hi, total, best:fb()}, V({leave:lo, fly:[{from:'c' + lo, to:'tot', text:'−' + a[lo], cls:'out'}]}));
        lo++;
        T.s('move', `The left edge moves to box ${lo}. It never moves back, which is why this is fast.`, {lo, hi, total, best:fb()}, V());
      }
    }
    const r = best <= n ? best : 0;
    T.s('ret', r ? `Return <b>${r}</b>.` : `No window reaches ${t}. Return <b>0</b>.`, {best:fb()}, V({lo:-1, hi:-2}));
    T.s('call', `print shows <b>${r}</b>.`, {}, V({lo:-1, hi:-2}));
    return String(r);
  },
  view(v){ const cls = {}, ptr = {};
    for(let j = v.lo; j <= v.hi; j++) alAdd(cls, j, 'win');
    if(v.bl >= 0) for(let j = v.bl; j <= v.bh; j++) alAdd(cls, j, 'bestw');
    if(v.enter!=null) alAdd(cls, v.enter, 'enter');
    if(v.leave!=null) alAdd(cls, v.leave, 'leave');
    if(v.lo >= 0 && v.lo < v.a.length) alPtr(ptr, v.lo, 'lo');
    if(v.hi >= 0 && v.hi < v.a.length) alPtr(ptr, v.hi, 'hi');
    return `<div class="sc-chips">${scChip('tot', 'window sum', v.total, v.ok ? 'new' : '')}${scChip('tgt', 'needs at least', v.t)}</div>` + alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + scFly(v.fly) + `<p class="ds-meter ${v.ok ? 'ok' : ''}">window sum <b>${v.total}</b> / target ${v.t}</p><p class="al-legend"><span class="lg win"></span>window <span class="lg bestw"></span>shortest so far</p>`; },
  gen:n=> ({nums: dsRand(n, 1, 20), target: 10*Math.max(1, Math.floor(Math.sqrt(n)))}),
  count:I=> { let total = 0, lo = 0, c = 0; for(let hi = 0; hi < I.nums.length; hi++){ total += I.nums[hi]; c++; while(total >= I.target){ total -= I.nums[lo]; lo++; c++; } } return {upd:c}; },
});

alDef({ id:'prefix-sum', group:'Arrays and strings', title:'Prefix sums',
  blurb:'Add up once from the left, then answer any range sum with one subtraction.',
  time:'O(n + q)', space:'O(n)', ops:'Additions', opk:'add',
  cost:'Building the prefix list takes n additions. After that each question costs 1 subtraction, however long the range. Adding each range up from scratch would cost up to n additions per question.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'3, 1, 4, 1, 5, 9, 2', min:1, max:12}, {k:'queries', label:'Ranges (from-to)', type:'pairs', def:'0-2, 2-5, 4-4', min:1, max:5}],
  rand:()=>{ const n = 8, a = alRint(n, 0, 9), q = []; for(let k = 0; k < 3; k++){ const l = Math.floor(Math.random()*n), r = l + Math.floor(Math.random()*(n - l)); q.push(l + '-' + r); } return {nums:a.join(', '), queries:q.join(', ')}; },
  check:I=> I.queries.some(([l, r])=> l > r || r >= I.nums.length) ? `Ranges: each from-to must have from ≤ to < ${I.nums.length}.` : '',
  src:`
def range_sums(nums, queries):
    prefix = [0] * (len(nums) + 1)                 #@init
    for i in range(len(nums)):                     #@loop
        prefix[i + 1] = prefix[i] + nums[i]        #@add
    out = []                                       #@out
    for l, r in queries:                           #@q
        out.append(prefix[r + 1] - prefix[l])      #@ans
    return out                                     #@ret

print(range_sums([3, 1, 4, 1, 5, 9, 2], [(0, 2), (2, 5), (4, 4)]))  #@call`,
  call: I=> `print(range_sums(${pyList(I.nums)}, [${I.queries.map(([l, r])=> `(${l}, ${r})`).join(', ')}]))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> rangeSums(int[] nums, int[][] queries) {
        int[] prefix = new int[nums.length + 1];             //@init
        for (int i = 0; i < nums.length; i++) {              //@loop
            prefix[i + 1] = prefix[i] + nums[i];             //@add
        }
        List<Integer> out = new ArrayList<>();               //@out
        for (int[] q : queries) {                            //@q
            out.add(prefix[q[1] + 1] - prefix[q[0]]);        //@ans
        }
        return out;                                          //@ret
    }

    public static void main(String[] args) {
        System.out.println(rangeSums(new int[]{3, 1, 4, 1, 5, 9, 2}, new int[][]{{0, 2}, {2, 5}, {4, 4}}));  //@call
    }
}`,
  jcall: I=> `System.out.println(rangeSums(${jArr(I.nums)}, new int[][]{${I.queries.map(([l, r])=> `{${l}, ${r}}`).join(', ')}}));`,
  pseudo:`
function range_sums(nums, queries)
    prefix ← [0] × (length(nums) + 1)          #@init
    for i ← 0 to length(nums) − 1              #@loop
        prefix[i + 1] ← prefix[i] + nums[i]    #@add
    out ← empty list                           #@out
    for each (l, r) in queries                 #@q
        append prefix[r + 1] − prefix[l] to out   #@ans
    return out                                 #@ret

print range_sums(nums, queries)                #@call`,
  trace(I, T){
    const a = I.nums, n = a.length, p = Array(n + 1).fill(0), out = [];
    const V = (x={})=> Object.assign({a, p:[...p], built:-1}, x);
    T.s('init', `prefix has n + 1 = ${n + 1} slots. prefix[i] will be the sum of the first i numbers.`, {prefix:pyList(p)}, V());
    for(let i = 0; i < n; i++){
      T.s('loop', `Next number: ${a[i]}.`, {i}, V({built:i, i}));
      p[i + 1] = p[i] + a[i]; T.op('add');
      T.s('add', `Running total so far, plus the new number: ${p[i]} + ${a[i]} = <b>${p[i + 1]}</b>. Write it in the next prefix box.`, {i, prefix:pyList(p)}, V({built:i + 1, i, pi:i + 1, fly:[{from:'p' + i, to:'p' + (i + 1), text:String(p[i])}, {from:'c' + i, to:'p' + (i + 1), text:'+' + a[i]}]}));
    }
    T.s('out', 'prefix is ready. Now every question is one subtraction.', {prefix:pyList(p)}, V({built:n}));
    I.queries.forEach(([l, r])=>{
      T.s('q', `Sum of nums[${l}..${r}]?`, {l, r}, V({built:n, l, r}));
      const s = p[r + 1] - p[l]; out.push(s); T.op('add');
      T.s('ans', `prefix[${r + 1}] − prefix[${l}] = ${p[r + 1]} − ${p[l]} = <b>${s}</b>: everything up to ${r}, minus everything before ${l}.`, {l, r, sum:s, out:pyList(out)}, V({built:n, l, r, ans:1, sum:s, fly:[{from:'p' + (r + 1), to:'ans', text:String(p[r + 1])}, {from:'p' + l, to:'ans', text:'−' + p[l], cls:'out'}]}));
    });
    T.s('ret', `Return ${pyList(out)}.`, {out:pyList(out)}, V({built:n}));
    T.s('call', `print shows <b>${pyList(out)}</b>.`, {}, V({built:n}));
    return pyList(out);
  },
  view(v){ const cls = {}, ptr = {}, pc = {}, pp = {};
    if(v.i!=null){ alAdd(cls, v.i, 'cur'); alPtr(ptr, v.i, 'i'); }
    if(v.l!=null){ for(let j = v.l; j <= v.r; j++) alAdd(cls, j, 'win'); alAdd(pc, v.r + 1, 'found'); alAdd(pc, v.l, 'from'); alPtr(pp, v.r + 1, 'r+1'); alPtr(pp, v.l, 'l'); }
    v.p.forEach((_, k)=>{ if(k > v.built) alAdd(pc, k, 'dim'); });
    if(v.pi!=null) alAdd(pc, v.pi, 'found');
    return `<p class="al-cap">nums</p>` + alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + `<p class="al-cap">prefix</p>` + alCells(v.p, {cls:pc, ptr:pp, label:'prefix sums', keys:v.p.map((_, k)=> 'p' + k)}) +
      (v.ans ? `<div class="sc-chips" style="margin-top:14px">${scChip('ans', `sum of nums[${v.l}..${v.r}]`, v.sum, 'new')}</div>` : '') + scFly(v.fly); },
  gen:n=> ({nums: dsRand(n, 0, 9), queries: Array.from({length:n}, ()=>{ const l = Math.floor(Math.random()*n); return [l, l + Math.floor(Math.random()*(n - l))]; })}),
  count:I=> ({add: I.nums.length + I.queries.length}),
});

alDef({ id:'kadane', group:'Arrays and strings', title:"Kadane's algorithm",
  blurb:'Largest sum of a run of neighbours: at each number, either extend the run or start fresh.',
  time:'O(n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Two comparisons per number, one pass. Checking every start and end pair would be about n² / 2 runs.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'-2, 1, -3, 4, -1, 2, 1, -5, 4', min:1, max:14}],
  rand:()=>({nums: alRint(10, -9, 9).join(', ')}),
  src:`
def max_subarray(nums):
    best = cur = nums[0]                  #@init
    for x in nums[1:]:                    #@loop
        cur = max(x, cur + x)             #@ext
        best = max(best, cur)             #@best
    return best                           #@ret

print(max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]))  #@call`,
  call: I=> `print(max_subarray(${pyList(I.nums)}))`,
  java:`
public class Main {
    static int maxSubarray(int[] nums) {
        int best = nums[0], cur = nums[0];        //@init
        for (int i = 1; i < nums.length; i++) {   //@loop
            cur = Math.max(nums[i], cur + nums[i]);   //@ext
            best = Math.max(best, cur);           //@best
        }
        return best;                              //@ret
    }

    public static void main(String[] args) {
        System.out.println(maxSubarray(new int[]{-2, 1, -3, 4, -1, 2, 1, -5, 4}));  //@call
    }
}`,
  jcall: I=> `System.out.println(maxSubarray(${jArr(I.nums)}));`,
  pseudo:`
function max_subarray(nums)
    best ← cur ← nums[0]                  #@init
    for each x after the first            #@loop
        cur ← max(x, cur + x)             #@ext
        best ← max(best, cur)             #@best
    return best                           #@ret

print max_subarray(nums)                  #@call`,
  trace(I, T){
    const a = I.nums; let best = a[0], cur = a[0], cs = 0, bs = 0, be = 0;
    const V = (i, x={})=> Object.assign({a, i, cs, ce:i, bs, be, cur, best}, x);
    T.s('init', `Both start at the first number, ${a[0]}. cur is the best run that ends here; best is the best run anywhere.`, {cur, best}, V(0));
    for(let i = 1; i < a.length; i++){
      const x = a[i];
      T.s('loop', `Next number: ${x}.`, {x, cur, best}, V(i - 1, {next:i}));
      const ext = cur + x >= x; T.op('cmp');
      if(ext) cur = cur + x; else { cur = x; cs = i; }
      T.s('ext', ext ? `Extend the run: ${cur - x} + ${x} = <b>${cur}</b> is at least ${x} alone.` : `Start fresh at ${x}: the run so far (${cur === x ? a[i] : ''}) only drags it down, because it is negative.`, {x, cur, best}, V(i, {fresh:!ext, fly:[{from:'c' + i, to:'cur', text:ext ? '+' + x : 'start ' + x, cls:ext ? '' : 'out'}]}));
      T.op('cmp'); if(cur > best){ best = cur; bs = cs; be = i; }
      T.s('best', best===cur && be===i ? `New best: <b>${best}</b>.` : `best stays ${best}.`, {x, cur, best}, V(i, {fly:best===cur && be===i ? [{from:'cur', to:'best', text:String(best), cls:'good'}] : null}));
    }
    T.s('ret', `Return <b>${best}</b>: nums[${bs}..${be}].`, {best}, V(-1, {cs:-1}));
    T.s('call', `print shows <b>${best}</b>.`, {}, V(-1, {cs:-1}));
    return String(best);
  },
  view(v){ const cls = {}, ptr = {};
    for(let j = v.bs; j <= v.be; j++) alAdd(cls, j, 'bestw');
    if(v.cs >= 0 && v.ce >= 0) for(let j = v.cs; j <= v.ce; j++) alAdd(cls, j, 'win');
    if(v.ce >= 0){ alPtr(ptr, v.ce, 'x'); if(v.fresh) alAdd(cls, v.ce, 'enter'); }
    if(v.next!=null) alPtr(ptr, v.next, 'next');
    return `<div class="sc-chips">${scChip('cur', 'current run', v.cur)}${scChip('best', 'best run', v.best)}</div>` + alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + scFly(v.fly) + `<p class="al-legend"><span class="lg win"></span>current run <span class="lg bestw"></span>best run</p>`; },
  gen:n=> ({nums: dsRand(n, -50, 50)}),
  count:I=> ({cmp: 2*(I.nums.length - 1)}),
});

/* ---------------- Hashing ---------------- */

alDef({ id:'pair-brute', group:'Hashing', title:'Pair sum by checking every pair',
  blurb:'The natural first try: test every pair of positions until two numbers add up to the target.',
  time:'O(n²)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Position 0 is paired with n − 1 others, position 1 with n − 2, and so on: n × (n − 1) / 2 pairs when no pair works.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'3, 8, 4, 6, 11', min:2, max:12}, {k:'target', label:'Target', type:'int', def:'10', lo:-999, hi:999}],
  rand:()=>{ const a = alRint(7, 1, 20); return {nums:a.join(', '), target:String(a[5] + a[6])}; },
  src:`
def pair_brute(nums, target):
    for i in range(len(nums)):                  #@outer
        for j in range(i + 1, len(nums)):       #@inner
            if nums[i] + nums[j] == target:     #@cmp
                return [i, j]                   #@found
    return None                                 #@none

print(pair_brute([3, 8, 4, 6, 11], 10))         #@call`,
  call: I=> `print(pair_brute(${pyList(I.nums)}, ${I.target}))`,
  java:`
import java.util.*;

public class Main {
    static int[] pairBrute(int[] nums, int target) {
        for (int i = 0; i < nums.length; i++) {             //@outer
            for (int j = i + 1; j < nums.length; j++) {     //@inner
                if (nums[i] + nums[j] == target) {          //@cmp
                    return new int[]{i, j};                 //@found
                }
            }
        }
        return null;                                        //@none
    }

    public static void main(String[] args) {
        int[] r = pairBrute(new int[]{3, 8, 4, 6, 11}, 10);  //@call
        System.out.println(r == null ? "None" : Arrays.toString(r));
    }
}`,
  jcall: I=> `int[] r = pairBrute(${jArr(I.nums)}, ${I.target});`,
  pseudo:`
function pair_brute(nums, target)
    for i ← 0 to length(nums) − 1               #@outer
        for j ← i + 1 to length(nums) − 1       #@inner
            if nums[i] + nums[j] = target       #@cmp
                return [i, j]                   #@found
    return nothing                              #@none

print pair_brute(nums, target)                  #@call`,
  trace(I, T){
    const a = I.nums, t = I.target, n = a.length;
    for(let i = 0; i < n; i++){
      T.s('outer', `Pick ${a[i]} and try it with every number after it.`, {i}, {a, i, j:-1, t});
      for(let j = i + 1; j < n; j++){
        T.s('inner', `Try ${a[i]} with ${a[j]}.`, {i, j}, {a, i, j, t});
        T.op('cmp'); const ok = a[i] + a[j]===t;
        T.s('cmp', `${a[i]} + ${a[j]} = ${a[i] + a[j]}${ok ? `, the target` : `, not ${t}`}.`, {i, j}, {a, i, j, ok, t, s:a[i] + a[j], fly:[{from:'c' + i, to:'sum', text:String(a[i])}, {from:'c' + j, to:'sum', text:'+' + a[j]}]});
        if(ok){ T.s('found', `They add up to the target. Return boxes <b>[${i}, ${j}]</b>.`, {i, j}, {a, i, j, ok:1, t, s:t}); return pyList([i, j]); }
      }
    }
    T.s('none', 'Every pair was checked. Return None.', {}, {a, i:-1, j:-1, t});
    return 'None';
  },
  view(v){ const cls = {}, ptr = {};
    if(v.i >= 0){ alAdd(cls, v.i, v.ok ? 'found' : 'lo'); alPtr(ptr, v.i, 'i'); }
    if(v.j >= 0){ alAdd(cls, v.j, v.ok ? 'found' : 'cur'); alPtr(ptr, v.j, 'j'); }
    return `<div class="sc-chips">${scChip('sum', 'sum', v.s==null ? '–' : v.s, v.ok ? 'new' : '')}${scChip('tgt', 'target', v.t)}</div>` + alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + scFly(v.fly); },
  gen:(n, kind)=> { const a = dsShuffle(dsRange(n).map(x=> x*2)); return {nums:a, target: kind==='worst' ? -1 : a[n - 2] + a[n - 1]}; },
  count:I=> { const a = I.nums; let c = 0; for(let i = 0; i < a.length; i++) for(let j = i + 1; j < a.length; j++){ c++; if(a[i] + a[j]===I.target) return {cmp:c}; } return {cmp:c}; },
});

alDef({ id:'hash-table', group:'Hashing', title:'Inside a hash table',
  blurb:'A hash function picks a bucket for every key. Two keys in one bucket collide and share a chain. Insert, look up and delete.',
  time:'O(1) on average', space:'O(n + m)', ops:'Key comparisons', opk:'cmp',
  cost:'Every operation costs one hash plus one comparison per key in its bucket. With n keys spread over m buckets a chain is about n / m long, so it stays short while m grows with n. If every key lands in one bucket, each operation becomes a walk through n keys.',
  inputs:[{k:'keys', label:'Keys to insert', type:'ints', def:'12, 7, 22, 5, 17, 30', min:1, max:12, lo:0, hi:999}, {k:'m', label:'Buckets', type:'int', def:'5', lo:2, hi:8}, {k:'find', label:'Look up', type:'int', def:'17', lo:0, hi:999}, {k:'del', label:'Delete', type:'int', def:'7', lo:0, hi:999}],
  rand:()=>{ const k = alRint(8, 0, 60); return {keys:k.join(', '), m:String(3 + Math.floor(Math.random()*5)), find:String(Math.random() < .7 ? k[3] : 41), del:String(Math.random() < .8 ? k[5] : 59)}; },
  src:`
def build(keys, m):
    table = [[] for _ in range(m)]       #@init
    for k in keys:                       #@loop
        b = k % m                        #@hash
        if k not in table[b]:            #@scan
            table[b].append(k)           #@put
    return table                         #@ret

def contains(table, k):
    b = k % len(table)                   #@lhash
    return k in table[b]                 #@lscan

def remove(table, k):
    b = k % len(table)                   #@dhash
    if k in table[b]:                    #@dscan
        table[b].remove(k)               #@del
        return True                      #@dyes
    return False                         #@dno

table = build([12, 7, 22, 5, 17, 30], 5)   #@call
print(contains(table, 17), remove(table, 7), contains(table, 7))`,
  call: I=> `table = build(${pyList(I.keys)}, ${I.m})\nprint(contains(table, ${I.find}), remove(table, ${I.del}), contains(table, ${I.del}))`,
  java:`
import java.util.*;

public class Main {
    static List<List<Integer>> build(int[] keys, int m) {
        List<List<Integer>> table = new ArrayList<>();
        for (int i = 0; i < m; i++) table.add(new ArrayList<>());   //@init
        for (int k : keys) {                                        //@loop
            int b = Math.floorMod(k, m);                            //@hash
            if (!table.get(b).contains(k)) {                        //@scan
                table.get(b).add(k);                                //@put
            }
        }
        return table;                                               //@ret
    }

    static boolean contains(List<List<Integer>> table, int k) {
        int b = Math.floorMod(k, table.size());                     //@lhash
        return table.get(b).contains(k);                            //@lscan
    }

    static boolean remove(List<List<Integer>> table, int k) {
        int b = Math.floorMod(k, table.size());                     //@dhash
        if (table.get(b).contains(k)) {                             //@dscan
            table.get(b).remove(Integer.valueOf(k));                //@del
            return true;                                            //@dyes
        }
        return false;                                               //@dno
    }

    static String py(boolean x) { return x ? "True" : "False"; }

    public static void main(String[] args) {
        int[] keys = {12, 7, 22, 5, 17, 30}; int m = 5, find = 17, del = 7;  //@call
        List<List<Integer>> table = build(keys, m);
        System.out.println(py(contains(table, find)) + " " + py(remove(table, del)) + " " + py(contains(table, del)));
    }
}`,
  jcall: I=> `int[] keys = {${I.keys.join(', ')}}; int m = ${I.m}, find = ${I.find}, del = ${I.del};`,
  pseudo:`
function build(keys, m)
    table ← m empty buckets              #@init
    for each key k                       #@loop
        b ← k mod m                      #@hash
        if k is not in bucket b          #@scan
            add k to bucket b            #@put
    return table                         #@ret

function contains(table, k)
    b ← k mod (number of buckets)        #@lhash
    return whether k is in bucket b      #@lscan

function remove(table, k)
    b ← k mod (number of buckets)        #@dhash
    if k is in bucket b                  #@dscan
        take k out of bucket b           #@del
        return true                      #@dyes
    return false                         #@dno

build the table; print contains(find), remove(del), contains(del)   #@call`,
  trace(I, T){
    const m = I.m, tb = Array.from({length:m}, ()=> []);
    /* op: what is happening (insert, find, delete); k: the key in the machine; b: its bucket */
    const V = (x={})=> Object.assign({tb:tb.map(c=> [...c]), m, n:tb.reduce((s, c)=> s + c.length, 0)}, x);
    const sayB = (k, b)=> `${k} mod ${m} = <b>${b}</b> (${k} = ${Math.floor(k/m)} × ${m} + ${b})`;
    T.s('init', `${m} empty buckets, numbered 0 to ${m - 1}. Each bucket can hold a short chain of keys.`, {m}, V());
    function scan(k, b){ const c = tb[b]; let n = 0, hit = false; for(const x of c){ n++; T.op('cmp'); if(x===k){ hit = true; break; } } return {n, hit}; }
    const outs = [];
    for(const k of I.keys){
      T.s('loop', `Insert key <b>${k}</b>. It enters the hash function.`, {k}, V({op:'insert', k}));
      const b = k % m; T.op('hash');
      T.s('hash', `${sayB(k, b)}. The remainder is the bucket: key ${k} belongs in bucket ${b}.`, {k, b}, V({op:'insert', k, b, fly:[{from:'hfn', to:'hb' + b, text:'→ ' + b}]}));
      const coll = tb[b].length > 0, r = scan(k, b);
      T.s('scan', r.hit ? `${k} is already in bucket ${b}, and a key is stored only once.` : coll ? `<b>Collision.</b> Bucket ${b} already holds ${tb[b].join(', ')}: different keys, same remainder. Checked ${r.n} key${r.n > 1 ? 's' : ''}; ${k} is not one of them.` : `Bucket ${b} is empty, so ${k} cannot be there yet.`, {k, b}, V({op:'insert', k, b, scan:r.n, hit:r.hit, coll}));
      if(!r.hit){ tb[b].push(k); T.op('put'); T.s('put', coll ? `Chain ${k} after the keys already in bucket ${b}. That is separate chaining: a collision makes the chain longer, nothing is lost.` : `${k} goes into bucket ${b}.`, {k, b}, V({op:'insert', b, put:k, coll})); }
    }
    const longest = Math.max(...tb.map(c=> c.length));
    T.s('ret', `${tb.reduce((s, c)=> s + c.length, 0)} keys in ${m} buckets. Longest chain: <b>${longest}</b>. Any lookup will check at most that many keys.`, {}, V());
    T.s('call', `Look up ${I.find}.`, {k:I.find}, V({op:'find', k:I.find}));
    const look = k=>{ const b = k % m; T.op('hash');
      T.s('lhash', `${sayB(k, b)}. Only bucket ${b} can hold ${k}, so no other bucket is opened.`, {k, b}, V({op:'find', k, b, fly:[{from:'hfn', to:'hb' + b, text:'→ ' + b}]}));
      const r = scan(k, b);
      T.s('lscan', r.hit ? `Found ${k} after ${r.n} comparison${r.n > 1 ? 's' : ''}. <b>True</b>.` : `Checked the ${r.n} key${r.n===1 ? '' : 's'} in bucket ${b}: ${k} is not there. <b>False</b>.`, {k, b}, V({op:'find', k, b, scan:r.n, hit:r.hit, done:1}));
      outs.push(r.hit ? 'True' : 'False'); };
    look(I.find);
    const d = I.del, db = d % m; T.op('hash');
    T.s('dhash', `Delete ${d}: ${sayB(d, db)}. Deleting starts exactly like looking up.`, {k:d, b:db}, V({op:'delete', k:d, b:db, fly:[{from:'hfn', to:'hb' + db, text:'→ ' + db}]}));
    const r = scan(d, db);
    T.s('dscan', r.hit ? `${d} is in bucket ${db} (${r.n} comparison${r.n > 1 ? 's' : ''}).` : `${d} is not in bucket ${db}, so there is nothing to delete.`, {k:d, b:db}, V({op:'delete', k:d, b:db, scan:r.n, hit:r.hit}));
    if(r.hit){ tb[db].splice(tb[db].indexOf(d), 1); T.op('write');
      T.s('del', `Unlink ${d} from the chain. The keys after it close the gap; no other bucket changes.`, {k:d, b:db}, V({op:'delete', k:d, b:db, gone:d}));
      T.s('dyes', 'Return <b>True</b>.', {k:d, b:db}, V({op:'delete', k:d, b:db, gone:d, done:1})); outs.push('True'); }
    else { T.s('dno', 'Return <b>False</b>.', {k:d, b:db}, V({op:'delete', k:d, b:db, done:1})); outs.push('False'); }
    T.s('call', `Look up ${d} again.`, {k:d}, V({op:'find', k:d}));
    look(d);
    return outs.join(' ');
  },
  view(v){
    const op = v.op ? {insert:'Insert', find:'Look up', delete:'Delete'}[v.op] : '';
    const mach = `<div class="ht-mach" aria-hidden="${v.k==null}">
      <span class="ht-op">${op}</span>
      <div class="ht-in">${v.k!=null && v.put==null ? `<span class="ht-key"${v.gone==null ? ` data-k="key${v.k}"` : ''}>${v.k}</span>` : '<span class="ht-key ghost"></span>'}</div>
      <svg class="ht-arrow" viewBox="0 0 40 12" aria-hidden="true"><path d="M2 6h32M28 2l6 4-6 4"/></svg>
      <div class="ht-fn" data-k="hfn"><span class="ht-fnl">hash</span>${v.k!=null ? `<span class="ht-sum"><b>${v.k}</b> mod ${v.m}</span>${v.b!=null ? `<span class="ht-rem">${v.k} = ${Math.floor(v.k/v.m)} × ${v.m} + <b>${v.b}</b></span>` : ''}` : `<span class="ht-sum">key mod ${v.m}</span>`}</div>
      <svg class="ht-arrow" viewBox="0 0 40 12" aria-hidden="true"><path d="M2 6h32M28 2l6 4-6 4"/></svg>
      <div class="ht-out">${v.b!=null ? `bucket <b>${v.b}</b>` : 'bucket ?'}</div></div>`;
    const cols = v.tb.map((c, b)=>{ const on = v.b===b;
      const keys = c.map((x, i)=>{ const seen = on && v.scan!=null && i < v.scan, hit = on && v.hit && x===v.k;
        return `${i ? '<i class="ht-link" aria-hidden="true"></i>' : ''}<span class="ht-key${hit ? ' hit' : seen ? ' seen' : ''}${v.put===x && on ? ' new' : ''}" data-k="key${x}">${x}</span>`; }).join('');
      return `<div class="ht-col${on ? ' on' : ''}${on && v.coll ? ' coll' : ''}"><div class="ht-b" data-k="hb${b}"><span class="tnum">${b}</span></div><div class="ht-chain">${keys}${v.gone!=null && on ? `<span class="ht-key gone">${v.gone}</span>` : ''}${!c.length && !(v.gone!=null && on) ? '<em>empty</em>' : ''}</div>${on && v.coll ? '<span class="ht-tag">collision</span>' : ''}</div>`; }).join('');
    const longest = Math.max(...v.tb.map(c=> c.length));
    return `<div class="ht" role="img" aria-label="Hash table with ${v.m} buckets">${mach}<div class="ht-tray" style="--m:${v.m}">${cols}</div>
      <p class="ht-stats"><span>keys <b class="tnum">${v.n}</b></span><span>buckets <b class="tnum">${v.m}</b></span><span>load n / m <b class="tnum">${(v.n/v.m).toFixed(2)}</b></span><span>longest chain <b class="tnum">${longest}</b></span>${v.scan!=null ? `<span class="on">keys compared in this bucket <b class="tnum">${v.scan}</b></span>` : ''}</p></div>${scFly(v.fly)}`;
  },
  gen:(n, kind)=> ({keys: kind==='worst' ? dsRange(n).map(x=> x*64) : dsShuffle(dsRange(n)), m: kind==='worst' ? 64 : Math.max(2, n), find: kind==='worst' ? 64*n : n - 1, del: kind==='worst' ? 64*(n - 1) : 0}),
  count:I=> { const m = I.m, tb = Array.from({length:m}, ()=> []), c = {cmp:0, hash:0, put:0};
    const scan = (k, b)=>{ let i = 0; for(const x of tb[b]){ c.cmp++; if(x===k) return i; i++; } return -1; };
    for(const k of I.keys){ const b = k % m; c.hash++; if(scan(k, b) < 0){ tb[b].push(k); c.put++; } }
    c.hash++; scan(I.find, I.find % m);
    c.hash++; const db = I.del % m, at = scan(I.del, db); if(at >= 0){ tb[db].splice(at, 1); c.write = (c.write || 0) + 1; }
    c.hash++; scan(I.del, I.del % m); return c; },
});

alDef({ id:'has-dup', group:'Hashing', title:'Hash set: spot a repeat',
  blurb:'Keep every number you have seen in a set, and stop at the first one already there.',
  time:'O(n)', space:'O(n)', ops:'Hash lookups', opk:'look',
  cost:'One set lookup and at most one insert per number. Comparing every pair instead would take up to n × (n − 1) / 2 comparisons.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'4, 1, 7, 3, 7, 2', min:1, max:14}],
  rand:()=>({nums: alRint(8, 1, 15).join(', ')}),
  src:`
def has_duplicate(nums):
    seen = set()               #@init
    for x in nums:             #@loop
        if x in seen:          #@look
            return True        #@found
        seen.add(x)            #@put
    return False               #@none

print(has_duplicate([4, 1, 7, 3, 7, 2]))   #@call`,
  call: I=> `print(has_duplicate(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static boolean hasDuplicate(int[] nums) {
        Set<Integer> seen = new HashSet<>();     //@init
        for (int x : nums) {                     //@loop
            if (seen.contains(x)) {              //@look
                return true;                     //@found
            }
            seen.add(x);                         //@put
        }
        return false;                            //@none
    }

    public static void main(String[] args) {
        System.out.println(hasDuplicate(new int[]{4, 1, 7, 3, 7, 2}) ? "True" : "False");  //@call
    }
}`,
  jcall: I=> `System.out.println(hasDuplicate(${jArr(I.nums)}) ? "True" : "False");`,
  pseudo:`
function has_duplicate(nums)
    seen ← empty set           #@init
    for each x in nums         #@loop
        if x is in seen        #@look
            return true        #@found
        add x to seen          #@put
    return false               #@none

print has_duplicate(nums)      #@call`,
  trace(I, T){
    const a = I.nums, seen = [];
    const V = (i, x={})=> Object.assign({a, i, seen:[...seen]}, x);
    T.s('init', 'An empty set. Checking whether something is in a set takes about the same time however big it gets.', {seen:'set()'}, V(-1));
    for(let i = 0; i < a.length; i++){
      const x = a[i];
      T.s('loop', `Next number: ${x}.`, {x}, V(i));
      T.op('look'); const has = seen.includes(x);
      T.s('look', has ? `${x} is already in seen.` : `Is ${x} in seen? No.`, {x}, V(i, {hit:has ? x : null, miss:!has, fly:[has ? {from:'s' + x, to:'c' + i, text:String(x), cls:'good'} : {from:'c' + i, to:'set', text:x + '?', cls:'out'}]}));
      if(has){ T.s('found', 'A repeat. Return <b>True</b>.', {x}, V(i, {hit:x, ok:1})); return 'True'; }
      seen.push(x); T.op('put'); T.g('aux', seen.length);
      T.s('put', `Add ${x} to seen.`, {x, seen:'{' + seen.join(', ') + '}'}, V(i, {added:x, fly:[{from:'c' + i, to:'s' + x, text:String(x)}]}));
    }
    T.s('none', 'Every number is different. Return <b>False</b>.', {}, V(-1));
    return 'False';
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.i) cls[k] = 'seen'; });
    if(v.i >= 0){ alAdd(cls, v.i, v.ok ? 'bad' : 'cur'); alPtr(ptr, v.i, 'x'); }
    return alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + scFly(v.fly) + `<div class="ds-set" data-k="set" role="img" aria-label="Set"><span class="ds-set-h">seen</span>${v.seen.length ? v.seen.map(x=> `<b data-k="s${x}" class="${x===v.hit ? 'hit' : ''}${x===v.added ? ' new' : ''}">${x}</b>`).join('') : '<em>empty</em>'}</div>`; },
  gen:(n, kind)=> ({nums: kind==='best' && n >= 2 ? [1, 1, ...dsRange(n - 2)] : dsShuffle(dsRange(n))}),
  count:I=> { const s = new Set(), c = {look:0, put:0, aux:0}; for(const x of I.nums){ c.look++; if(s.has(x)) return c; s.add(x); c.put++; c.aux = s.size; } return c; },
});

alDef({ id:'freq-count', group:'Hashing', title:'Frequency counting',
  blurb:'Count how often each letter appears with one dictionary and one pass.',
  time:'O(n)', space:'O(k)', ops:'Hash lookups', opk:'look',
  cost:'One lookup and one write per character. The dictionary holds one entry per different character (k), however long the text.',
  inputs:[{k:'text', label:'Text (letters)', type:'str', def:'mississippi', max:20, re:/^[a-z]+$/, reMsg:'lowercase letters only'}],
  rand:()=>{ const w = ['banana', 'abracadabra', 'committee', 'bookkeeper', 'parallel', 'assessment', 'hippopotamus']; return {text:w[Math.floor(Math.random()*w.length)]}; },
  src:`
def counts(text):
    freq = {}                             #@init
    for ch in text:                       #@loop
        freq[ch] = freq.get(ch, 0) + 1    #@inc
    return freq                           #@ret

freq = counts("mississippi")              #@call
top = max(freq, key=freq.get)
print(top, freq[top])`,
  call: I=> `freq = counts("${I.text}")\ntop = max(freq, key=freq.get)\nprint(top, freq[top])`,
  java:`
import java.util.*;

public class Main {
    static Map<Character, Integer> counts(String text) {
        Map<Character, Integer> freq = new LinkedHashMap<>();   //@init
        for (char ch : text.toCharArray()) {                    //@loop
            freq.put(ch, freq.getOrDefault(ch, 0) + 1);         //@inc
        }
        return freq;                                            //@ret
    }

    public static void main(String[] args) {
        Map<Character, Integer> freq = counts("mississippi");   //@call
        char top = 0; int best = 0;
        for (Map.Entry<Character, Integer> e : freq.entrySet()) if (e.getValue() > best) { top = e.getKey(); best = e.getValue(); }
        System.out.println(top + " " + best);
    }
}`,
  jcall: I=> `Map<Character, Integer> freq = counts("${I.text}");`,
  pseudo:`
function counts(text)
    freq ← empty map                      #@init
    for each character ch of text         #@loop
        freq[ch] ← (freq[ch] or 0) + 1    #@inc
    return freq                           #@ret

print the most common character and its count   #@call`,
  trace(I, T){
    const s = [...I.text], f = new Map();
    const V = (i, x={})=> Object.assign({s, i, f:[...f]}, x);
    T.s('init', 'An empty dictionary: character → how many times seen.', {freq:'{}'}, V(-1));
    s.forEach((ch, i)=>{
      T.s('loop', `Next letter: '${ch}'.`, {ch:`'${ch}'`}, V(i));
      const old = f.get(ch) || 0; T.op('look'); f.set(ch, old + 1); T.op('put'); T.g('aux', f.size);
      T.s('inc', old ? `'${ch}' was seen ${old} time${old > 1 ? 's' : ''}: now <b>${old + 1}</b>.` : `First '${ch}': get gives the default 0, so it becomes <b>1</b>.`, {ch:`'${ch}'`, count:old + 1}, V(i, {up:ch, fly:[{from:'c' + i, to:'h' + ch, text:'+1'}]}));
    });
    let top = null, best = 0; for(const [k, x] of f) if(x > best){ top = k; best = x; }
    T.s('ret', `${f.size} different characters in ${s.length}.`, {}, V(-1));
    T.s('call', `The most common is '${top}', ${best} times. print shows <b>${top} ${best}</b>.`, {}, V(-1, {up:top}));
    return top + ' ' + best;
  },
  view(v){ const cls = {}, ptr = {};
    v.s.forEach((_, k)=>{ if(k < v.i) cls[k] = 'seen'; });
    if(v.i >= 0){ alAdd(cls, v.i, 'cur'); alPtr(ptr, v.i, 'ch'); }
    const max = Math.max(1, ...v.f.map(e=> e[1]));
    return alCells(v.s, {cls, ptr, label:'Text', small:1, keys:v.s.map((_, k)=> 'c' + k)}) + scFly(v.fly) + `<div class="ds-hist" role="img" aria-label="Counts">` + (v.f.length ? v.f.map(([k, x])=> `<div data-k="h${esc(k)}" class="ds-hrow${k===v.up ? ' on' : ''}"><code>'${esc(k)}'</code><span><i style="width:${Math.round(100*x/max)}%"></i></span><b>${x}</b></div>`).join('') : '<em>empty</em>') + `</div>`; },
  gen:n=> ({text: Array.from({length:n}, ()=> 'abcdefghij'[Math.floor(Math.random()*10)]).join('')}),
  count:I=> { const f = new Set(I.text); return {look:I.text.length, put:I.text.length, aux:f.size}; },
});

/* ---------------- Searching ---------------- */

alDef({ id:'linear-search', group:'Searching', title:'Linear search',
  blurb:'Check each item in turn until you find the target or run out.',
  time:'O(n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Best case 1 comparison (it is first), worst case n (it is last or missing). It works on any list, sorted or not.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'7, 3, 9, 4, 1, 8', min:1, max:16}, {k:'target', label:'Target', type:'int', def:'1', lo:-999, hi:999}],
  rand:()=>{ const a = alRint(10, 1, 50); return {nums:a.join(', '), target:String(Math.random() < .8 ? a[Math.floor(Math.random()*10)] : 77)}; },
  src:`
def linear_search(nums, target):
    for i in range(len(nums)):     #@loop
        if nums[i] == target:      #@cmp
            return i               #@found
    return -1                      #@none

print(linear_search([7, 3, 9, 4, 1, 8], 1))   #@call`,
  call: I=> `print(linear_search(${pyList(I.nums)}, ${I.target}))`,
  java:`
public class Main {
    static int linearSearch(int[] nums, int target) {
        for (int i = 0; i < nums.length; i++) {     //@loop
            if (nums[i] == target) {                //@cmp
                return i;                           //@found
            }
        }
        return -1;                                  //@none
    }

    public static void main(String[] args) {
        System.out.println(linearSearch(new int[]{7, 3, 9, 4, 1, 8}, 1));  //@call
    }
}`,
  jcall: I=> `System.out.println(linearSearch(${jArr(I.nums)}, ${I.target}));`,
  pseudo:`
function linear_search(nums, target)
    for i ← 0 to length(nums) − 1     #@loop
        if nums[i] = target           #@cmp
            return i                  #@found
    return −1                         #@none

print linear_search(nums, target)     #@call`,
  trace(I, T){
    const a = I.nums, t = I.target;
    for(let i = 0; i < a.length; i++){
      T.s('loop', `Look in box ${i}.`, {i, target:t}, {a, i, t});
      T.op('cmp'); const eq = a[i]===t;
      T.s('cmp', eq ? `Box ${i} holds ${t}. Found it.` : `Box ${i} holds ${a[i]}, not ${t}. Move on.`, {i, target:t}, {a, i, eq, t, fly:[{from:'tgt', to:'c' + i, text:String(t), cls:eq ? 'good' : 'out'}]});
      if(eq){ T.s('found', `Return <b>${i}</b> after ${i + 1} comparison${i ? 's' : ''}.`, {i}, {a, i, found:1, t}); return String(i); }
    }
    T.s('none', `Checked all ${a.length}. Return <b>-1</b>.`, {}, {a, i:a.length, t});
    return '-1';
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.i) cls[k] = 'dim'; });
    if(v.i < v.a.length){ alAdd(cls, v.i, v.found ? 'found' : 'cur'); alPtr(ptr, v.i, 'i'); }
    return `<div class="sc-chips">${scChip('tgt', 'looking for', v.t)}</div>` + alCells(v.a, {cls, ptr, keys:v.a.map((_, k)=> 'c' + k)}) + scFly(v.fly); },
  gen:(n, kind)=> { const a = dsRange(n).map(x=> x*2); return {nums:a, target: kind==='worst' ? -1 : kind==='best' ? 0 : a[Math.floor(Math.random()*n)]}; },
  count:I=> { const i = I.nums.indexOf(I.target); return {cmp: i < 0 ? I.nums.length : i + 1}; },
});

export function dsBound(upper){
  const fn = upper ? 'upper_bound' : 'lower_bound', jfn = upper ? 'upperBound' : 'lowerBound', op = upper ? '<=' : '<', pop = upper ? '≤' : '<';
  return { id: upper ? 'upper-bound' : 'lower-bound', group:'Searching', title: upper ? 'Upper bound' : 'Lower bound',
    blurb: upper ? 'Binary search for the first position holding a value bigger than the target.' : 'Binary search for the first position holding a value at least the target.',
    time:'O(log n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
    cost:'The range [lo, hi) halves with every comparison and the loop never stops early, so it always takes about log₂ n comparisons. Duplicates do not slow it down.',
    inputs:[{k:'nums', label:'Sorted numbers', type:'ints', def:'1, 3, 3, 3, 5, 8, 9', min:1, max:16, sorted:true}, {k:'target', label:'Target', type:'int', def:'3', lo:-999, hi:999}],
    rand:()=>{ const a = alRint(11, 1, 12).sort((x, y)=> x - y); return {nums:a.join(', '), target:String(a[Math.floor(Math.random()*11)])}; },
    src:`
def ${fn}(nums, target):
    lo, hi = 0, len(nums)              #@init
    while lo < hi:                     #@loop
        mid = (lo + hi) // 2           #@mid
        if nums[mid] ${op} target:${' '.repeat(upper ? 7 : 8)}#@cmp
            lo = mid + 1               #@right
        else:
            hi = mid                   #@left
    return lo                          #@ret

print(${fn}([1, 3, 3, 3, 5, 8, 9], 3))  #@call`,
    call: I=> `print(${fn}(${pyList(I.nums)}, ${I.target}))`,
    java:`
public class Main {
    static int ${jfn}(int[] nums, int target) {
        int lo = 0, hi = nums.length;          //@init
        while (lo < hi) {                      //@loop
            int mid = lo + (hi - lo) / 2;      //@mid
            if (nums[mid] ${op} target) {${' '.repeat(upper ? 9 : 10)}//@cmp
                lo = mid + 1;                  //@right
            } else {
                hi = mid;                      //@left
            }
        }
        return lo;                             //@ret
    }

    public static void main(String[] args) {
        System.out.println(${jfn}(new int[]{1, 3, 3, 3, 5, 8, 9}, 3));  //@call
    }
}`,
    jcall: I=> `System.out.println(${jfn}(${jArr(I.nums)}, ${I.target}));`,
    pseudo:`
function ${fn}(nums, target)            (nums is sorted)
    lo ← 0, hi ← length(nums)           #@init
    while lo < hi                       #@loop
        mid ← ⌊(lo + hi) / 2⌋           #@mid
        if nums[mid] ${pop} target${' '.repeat(10)}#@cmp
            lo ← mid + 1                #@right
        else
            hi ← mid                    #@left
    return lo                           #@ret

print ${fn}(nums, target)               #@call`,
    trace(I, T){
      const a = I.nums, t = I.target; let lo = 0, hi = a.length, mid = null;
      const V = (x={})=> Object.assign({a, lo, hi, mid}, x);
      T.s('init', `The answer is one of the ${hi + 1} positions from 0 to ${hi}. Position ${hi} means "after the last box".`, {lo, hi, target:t}, V());
      for(;;){
        const go = lo < hi;
        T.s('loop', go ? `${hi - lo} position${hi - lo > 1 ? 's' : ''} still possible.` : `Only position ${lo} is left. That is the answer.`, {lo, hi}, V());
        if(!go) break;
        mid = Math.floor((lo + hi)/2);
        T.s('mid', `Jump to the middle of what is left: box <b>${mid}</b>.`, {lo, hi, mid}, V());
        T.op('cmp'); const c = upper ? a[mid] <= t : a[mid] < t;
        T.s('cmp', c ? `${a[mid]} ${pop} ${t}: the answer is after mid.` : `${a[mid]} ${upper ? '>' : '≥'} ${t}: mid could be the answer, or something left of it.`, {lo, hi, mid}, V());
        if(c){ lo = mid + 1; T.s('right', `Cross out box ${mid} and everything before it. Now positions ${lo} to ${hi} are left.`, {lo, hi, mid}, V()); }
        else { hi = mid; T.s('left', `Cross out everything after box ${mid}, but keep box ${mid}: it may be the answer.`, {lo, hi, mid}, V()); }
      }
      T.s('ret', `Return <b>${lo}</b>: ${lo < a.length ? `nums[${lo}] = ${a[lo]} is the first value ${upper ? '>' : '≥'} ${t}` : `every value is ${upper ? '≤' : '<'} ${t}, so the answer is the end`}.`, {lo}, V({mid:null, ans:lo}));
      T.s('call', `print shows <b>${lo}</b>.`, {}, V({mid:null, ans:lo}));
      return String(lo);
    },
    view(v){ const cls = {}, ptr = {}, a = [...v.a, ''];
      a.forEach((_, k)=>{ if(k < v.lo || k > v.hi) cls[k] = 'dim'; });
      alAdd(cls, a.length - 1, 'end');
      if(v.lo <= v.a.length) alPtr(ptr, v.lo, 'lo');
      alPtr(ptr, v.hi, 'hi');
      if(v.mid!=null){ alAdd(cls, v.mid, 'cur'); alPtr(ptr, v.mid, 'mid'); }
      if(v.ans!=null) alAdd(cls, v.ans, 'found');
      return alCells(a, {cls, ptr, label:'Sorted list, with the end position after it'}) + `<p class="al-legend">the dashed box is the position after the end</p>`; },
    gen:(n, kind)=> ({nums: dsRange(n).map(x=> Math.floor(x/3)), target: kind==='worst' ? n : Math.floor(Math.random()*n/3)}),
    count:I=> { const a = I.nums; let lo = 0, hi = a.length, c = 0; while(lo < hi){ const mid = Math.floor((lo + hi)/2); c++; if(upper ? a[mid] <= I.target : a[mid] < I.target) lo = mid + 1; else hi = mid; } return {cmp:c}; },
  };
}
alDef(dsBound(false));
alDef(dsBound(true));

/* ---------------- Sorting ---------------- */

alDef({ id:'bubble-sort', group:'Sorting', title:'Bubble sort',
  blurb:'Swap neighbours that are out of order; the biggest value bubbles to the end each pass.',
  time:'O(n²)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Pass k compares n − k pairs: (n − 1) + (n − 2) + … + 1 = n(n − 1)/2. On an already sorted list the first pass makes no swap and it stops after n − 1 comparisons.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'5, 1, 4, 2, 8', min:1, max:12, lo:0, hi:99}],
  rand:()=>({nums: alRint(8, 1, 40).join(', ')}),
  src:`
def bubble_sort(nums):
    n = len(nums)                                         #@init
    for end in range(n - 1, 0, -1):                       #@pass
        swapped = False                                   #@flag
        for i in range(end):                              #@loop
            if nums[i] > nums[i + 1]:                     #@cmp
                nums[i], nums[i + 1] = nums[i + 1], nums[i]   #@swap
                swapped = True                            #@set
        if not swapped:                                   #@early
            break                                         #@stop
    return nums                                           #@ret

print(bubble_sort([5, 1, 4, 2, 8]))                       #@call`,
  call: I=> `print(bubble_sort(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static int[] bubbleSort(int[] nums) {
        int n = nums.length;                                  //@init
        for (int end = n - 1; end > 0; end--) {               //@pass
            boolean swapped = false;                          //@flag
            for (int i = 0; i < end; i++) {                   //@loop
                if (nums[i] > nums[i + 1]) {                  //@cmp
                    int t = nums[i]; nums[i] = nums[i + 1]; nums[i + 1] = t;   //@swap
                    swapped = true;                           //@set
                }
            }
            if (!swapped) {                                   //@early
                break;                                        //@stop
            }
        }
        return nums;                                          //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(bubbleSort(new int[]{5, 1, 4, 2, 8})));  //@call
    }
}`,
  jcall: I=> `System.out.println(Arrays.toString(bubbleSort(${jArr(I.nums)})));`,
  pseudo:`
function bubble_sort(nums)
    n ← length(nums)                       #@init
    for end ← n − 1 down to 1              #@pass
        swapped ← false                    #@flag
        for i ← 0 to end − 1               #@loop
            if nums[i] > nums[i + 1]       #@cmp
                swap nums[i] and nums[i + 1]   #@swap
                swapped ← true             #@set
        if not swapped                     #@early
            stop: the list is sorted       #@stop
    return nums                            #@ret

print bubble_sort(nums)                    #@call`,
  trace(I, T){
    const a = [...I.nums], ids = a.map((_, i)=> i), n = a.length; let done = n;
    const V = (x={})=> Object.assign({a:[...a], ids:[...ids], done}, x);
    T.s('init', `${n} numbers to sort. Big ones will bubble to the right, one pass at a time.`, {n}, V());
    for(let end = n - 1; end > 0; end--){
      T.s('pass', `Pass: compare neighbours up to index ${end}. After it, index ${end} holds the right value.`, {end}, V({end}));
      let sw = false;
      T.s('flag', 'No swaps yet this pass.', {end, swapped:'False'}, V({end}));
      for(let i = 0; i < end; i++){
        T.s('loop', `Look at boxes ${i} and ${i + 1}.`, {end, i}, V({end, i}));
        T.op('cmp'); const gt = a[i] > a[i + 1];
        T.s('cmp', gt ? `${a[i]} > ${a[i + 1]}: out of order.` : `${a[i]} ≤ ${a[i + 1]}: fine.`, {end, i}, V({end, i, pair:1}));
        if(gt){ [a[i], a[i + 1]] = [a[i + 1], a[i]]; [ids[i], ids[i + 1]] = [ids[i + 1], ids[i]]; T.op('swap'); sw = true;
          T.s('swap', `Swap them: ${a[i]}, ${a[i + 1]}.`, {end, i}, V({end, i, pair:1, sw:1}));
          T.s('set', 'Note that this pass made a swap.', {end, i, swapped:'True'}, V({end, i})); }
      }
      done = end;
      T.s('early', sw ? `${a[end]} is in its final place.` : 'A whole pass without a swap: everything is in order.', {end, swapped: sw ? 'True' : 'False'}, V());
      if(!sw){ done = 0; T.s('stop', 'Stop early.', {}, V()); break; }
    }
    done = 0;
    T.s('ret', `Sorted: ${pyList(a)}.`, {nums:pyList(a)}, V());
    T.s('call', `print shows <b>${pyList(a)}</b>.`, {}, V());
    return pyList(a);
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k >= v.done) cls[k] = 'done'; });
    if(v.i!=null){ alAdd(cls, v.i, v.sw ? 'swap' : 'cur'); alAdd(cls, v.i + 1, v.sw ? 'swap' : 'cur'); alPtr(ptr, v.i, 'i'); alPtr(ptr, v.i + 1, 'i+1'); }
    if(v.end!=null) alPtr(ptr, v.end, 'end');
    return alBars(v.a, {cls, ptr, ids:v.ids}) + `<p class="al-legend"><span class="lg done"></span>in its final place <span class="lg active"></span>being compared</p>`; },
  gen:(n, kind)=> ({nums: kind==='best' ? dsRange(n) : kind==='worst' ? dsRange(n).reverse() : dsRand(n, 0, 999)}),
  count:I=> { const a = [...I.nums], c = {cmp:0, swap:0};
    for(let end = a.length - 1; end > 0; end--){ let sw = false; for(let i = 0; i < end; i++){ c.cmp++; if(a[i] > a[i + 1]){ [a[i], a[i + 1]] = [a[i + 1], a[i]]; c.swap++; sw = true; } } if(!sw) break; }
    return c; },
});

alDef({ id:'selection-sort', group:'Sorting', title:'Selection sort',
  blurb:'Find the smallest value left and swap it to the front, one position at a time.',
  time:'O(n²)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'It always scans the whole unsorted part: n(n − 1)/2 comparisons, even on a sorted list. It makes at most n − 1 swaps, which helps when writing is expensive.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'29, 10, 14, 37, 13', min:1, max:12, lo:0, hi:99}],
  rand:()=>({nums: alRint(8, 1, 40).join(', ')}),
  src:`
def selection_sort(nums):
    for i in range(len(nums) - 1):               #@pass
        m = i                                    #@init
        for j in range(i + 1, len(nums)):        #@loop
            if nums[j] < nums[m]:                #@cmp
                m = j                            #@set
        nums[i], nums[m] = nums[m], nums[i]      #@swap
    return nums                                  #@ret

print(selection_sort([29, 10, 14, 37, 13]))      #@call`,
  call: I=> `print(selection_sort(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static int[] selectionSort(int[] nums) {
        for (int i = 0; i < nums.length - 1; i++) {          //@pass
            int m = i;                                       //@init
            for (int j = i + 1; j < nums.length; j++) {      //@loop
                if (nums[j] < nums[m]) {                     //@cmp
                    m = j;                                   //@set
                }
            }
            int t = nums[i]; nums[i] = nums[m]; nums[m] = t; //@swap
        }
        return nums;                                         //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(selectionSort(new int[]{29, 10, 14, 37, 13})));  //@call
    }
}`,
  jcall: I=> `System.out.println(Arrays.toString(selectionSort(${jArr(I.nums)})));`,
  pseudo:`
function selection_sort(nums)
    for i ← 0 to length(nums) − 2            #@pass
        m ← i                                #@init
        for j ← i + 1 to length(nums) − 1    #@loop
            if nums[j] < nums[m]             #@cmp
                m ← j                        #@set
        swap nums[i] and nums[m]             #@swap
    return nums                              #@ret

print selection_sort(nums)                   #@call`,
  trace(I, T){
    const a = [...I.nums], ids = a.map((_, i)=> i), n = a.length;
    const V = (x={})=> Object.assign({a:[...a], ids:[...ids]}, x);
    for(let i = 0; i < n - 1; i++){
      T.s('pass', `Position ${i}: find the smallest value from here to the end.`, {i}, V({i, done:i}));
      let m = i;
      T.s('init', `Smallest so far: ${a[m]} at index ${m}.`, {i, m}, V({i, m, done:i}));
      for(let j = i + 1; j < n; j++){
        T.s('loop', `Check box ${j}.`, {i, m, j}, V({i, m, j, done:i}));
        T.op('cmp'); const lt = a[j] < a[m];
        T.s('cmp', lt ? `${a[j]} < ${a[m]}.` : `${a[j]} ≥ ${a[m]}.`, {i, m, j}, V({i, m, j, done:i}));
        if(lt){ m = j; T.s('set', `New smallest: ${a[m]} at index ${m}.`, {i, m, j}, V({i, m, done:i})); }
      }
      [a[i], a[m]] = [a[m], a[i]]; [ids[i], ids[m]] = [ids[m], ids[i]]; T.op('swap');
      T.s('swap', m===i ? `${a[i]} is already in place (a swap with itself).` : `Swap ${a[i]} to index ${i}.`, {i, m}, V({i, sw:m, done:i + 1}));
    }
    T.s('ret', `Sorted: ${pyList(a)}.`, {nums:pyList(a)}, V({done:n}));
    T.s('call', `print shows <b>${pyList(a)}</b>.`, {}, V({done:n}));
    return pyList(a);
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(k < v.done) cls[k] = 'done'; });
    if(v.i!=null && v.done <= v.i) alPtr(ptr, v.i, 'i');
    if(v.m!=null){ alAdd(cls, v.m, 'best'); alPtr(ptr, v.m, 'm'); }
    if(v.j!=null){ alAdd(cls, v.j, 'cur'); alPtr(ptr, v.j, 'j'); }
    if(v.sw!=null){ alAdd(cls, v.sw, 'swap'); alAdd(cls, v.i, 'swap'); }
    return alBars(v.a, {cls, ptr, ids:v.ids}) + `<p class="al-legend"><span class="lg done"></span>sorted part <span class="lg best"></span>smallest so far</p>`; },
  gen:(n, kind)=> ({nums: kind==='best' ? dsRange(n) : kind==='worst' ? dsRange(n).reverse() : dsRand(n, 0, 999)}),
  count:I=> { const n = I.nums.length; return n < 2 ? {} : {cmp: n*(n - 1)/2, swap: n - 1}; },
});

/* merge sort: the split tree is fixed by n, so it is laid out once; each node is a range [lo, hi) of the input */
export function msTree(n){
  const nodes = [];
  (function b(lo, hi, d){ const id = nodes.length; nodes.push({id, lo, hi, d, kids:[]});
    if(hi - lo > 1){ const mid = lo + Math.floor((hi - lo)/2); nodes[id].kids = [b(lo, mid, d + 1), b(mid, hi, d + 1)]; } return id; })(0, n, 0);
  return nodes;
}
alDef({ id:'merge-sort', group:'Sorting', title:'Merge sort',
  blurb:'Split the list in half until pieces have one value, then merge sorted pieces back together.',
  time:'O(n log n)', space:'O(n)', ops:'Comparisons', opk:'cmp',
  cost:'Halving reaches pieces of one after log₂ n levels. Merging all the pieces on one level touches every value once, about n comparisons. So about n × log₂ n in total, whatever the order. The merged lists need n extra slots.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'38, 27, 43, 3, 9, 82, 10', min:1, max:12, lo:0, hi:99}],
  rand:()=>({nums: alRint(8, 1, 99).join(', ')}),
  src:`
def merge_sort(nums):
    if len(nums) <= 1:                             #@base
        return nums                                #@baseret
    mid = len(nums) // 2                           #@split
    left = merge_sort(nums[:mid])                  #@left
    right = merge_sort(nums[mid:])                 #@right
    out, i, j = [], 0, 0                           #@merge
    while i < len(left) and j < len(right):        #@loop
        if left[i] <= right[j]:                    #@cmp
            out.append(left[i]); i += 1            #@takel
        else:
            out.append(right[j]); j += 1           #@taker
    out += left[i:] + right[j:]                    #@rest
    return out                                     #@ret

print(merge_sort([38, 27, 43, 3, 9, 82, 10]))      #@call`,
  call: I=> `print(merge_sort(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static int[] mergeSort(int[] nums) {
        if (nums.length <= 1) {                                     //@base
            return nums;                                            //@baseret
        }
        int mid = nums.length / 2;                                  //@split
        int[] left = mergeSort(Arrays.copyOfRange(nums, 0, mid));   //@left
        int[] right = mergeSort(Arrays.copyOfRange(nums, mid, nums.length));   //@right
        int[] out = new int[nums.length]; int i = 0, j = 0, k = 0;  //@merge
        while (i < left.length && j < right.length) {               //@loop
            if (left[i] <= right[j]) {                              //@cmp
                out[k++] = left[i++];                               //@takel
            } else {
                out[k++] = right[j++];                              //@taker
            }
        }
        while (i < left.length) out[k++] = left[i++];               //@rest
        while (j < right.length) out[k++] = right[j++];
        return out;                                                 //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(mergeSort(new int[]{38, 27, 43, 3, 9, 82, 10})));  //@call
    }
}`,
  jcall: I=> `System.out.println(Arrays.toString(mergeSort(${jArr(I.nums)})));`,
  pseudo:`
function merge_sort(nums)
    if length(nums) ≤ 1                       #@base
        return nums                           #@baseret
    mid ← ⌊length(nums) / 2⌋                  #@split
    left ← merge_sort(first half)             #@left
    right ← merge_sort(second half)           #@right
    out ← empty, i ← 0, j ← 0                 #@merge
    while both halves have values left        #@loop
        if left[i] ≤ right[j]                 #@cmp
            take left[i] into out             #@takel
        else
            take right[j] into out            #@taker
    append whatever is left over              #@rest
    return out                                #@ret

print merge_sort(nums)                        #@call`,
  trace(I, T){
    const n = I.nums.length, N = msTree(n), val = N.map(x=> I.nums.slice(x.lo, x.hi)), st = N.map(()=> 'idle');
    let depth = 0;
    const V = (x={})=> Object.assign({n, nums:I.nums, val:val.map(a=> [...a]), st:[...st]}, x);
    const nm = id=> `[${val[id].join(', ')}]`;
    function sort(id){
      depth++; T.op('call'); T.g('depth', depth); st[id] = 'active';
      const x = N[id], len = x.hi - x.lo;
      T.s('base', `Sort ${nm(id)}: ${len} value${len === 1 ? '' : 's'}.`, {nums:nm(id), depth}, V({cur:id}));
      if(len <= 1){ st[id] = 'done'; T.s('baseret', 'One value (or none) is already sorted. Return it.', {nums:nm(id)}, V({cur:id})); depth--; return; }
      const mid = Math.floor(len/2);
      T.s('split', `Cut it in the middle: ${mid} on the left, ${len - mid} on the right.`, {mid}, V({cur:id}));
      st[id] = 'wait';
      T.s('left', `Sort the left half ${nm(x.kids[0])} first.`, {mid}, V({cur:id}));
      sort(x.kids[0]); st[id] = 'active';
      T.s('right', `Left half sorted: ${nm(x.kids[0])}. Now the right half ${nm(x.kids[1])}.`, {left:nm(x.kids[0])}, V({cur:id}));
      st[id] = 'wait'; sort(x.kids[1]); st[id] = 'merging';
      const L = val[x.kids[0]], R = val[x.kids[1]], out = []; let i = 0, j = 0;
      const MV = (o={})=> V(Object.assign({cur:id, L:x.kids[0], R:x.kids[1], i, j, out:[...out]}, o));
      const mv = ()=> ({left:pyList(L), right:pyList(R), i, j, out:pyList(out)});
      T.s('merge', `Both halves are sorted. Merge them: repeatedly take the smaller front value.`, mv(), MV());
      for(;;){
        const go = i < L.length && j < R.length;
        T.s('loop', go ? `Compare the fronts: ${L[i]} and ${R[j]}.` : `One half is used up.`, mv(), MV());
        if(!go) break;
        T.op('cmp'); const le = L[i] <= R[j];
        T.s('cmp', le ? `${L[i]} ≤ ${R[j]}: take from the left.` : `${L[i]} > ${R[j]}: take from the right.`, mv(), MV({pick: le ? 'L' : 'R'}));
        if(le){ out.push(L[i++]); T.op('write'); T.s('takel', `Take ${out[out.length - 1]} from the left. The merged list is now ${pyList(out)}.`, mv(), MV({fly:[{from:`m${x.kids[0]}-${i - 1}`, to:`m${id}-${out.length - 1}`, text:String(out[out.length - 1])}]})); }
        else { out.push(R[j++]); T.op('write'); T.s('taker', `Take ${out[out.length - 1]} from the right. The merged list is now ${pyList(out)}.`, mv(), MV({fly:[{from:`m${x.kids[1]}-${j - 1}`, to:`m${id}-${out.length - 1}`, text:String(out[out.length - 1])}]})); }
      }
      const rest = [...L.slice(i), ...R.slice(j)], o0 = out.length, from = i < L.length ? [x.kids[0], i] : [x.kids[1], j]; rest.forEach(v=>{ out.push(v); T.op('write'); });
      T.s('rest', rest.length ? `Copy the leftovers ${pyList(rest)}: they are already in order.` : 'Nothing left over.', mv(), MV({fly:rest.map((r, k)=> ({from:`m${from[0]}-${from[1] + k}`, to:`m${id}-${o0 + k}`, text:String(r)}))}));
      val[id] = out; st[id] = 'done'; T.g('aux', n);
      T.s('ret', `This part is sorted: ${nm(id)}. Hand it back up.`, {out:nm(id)}, V({cur:id}));
      depth--;
    }
    sort(0);
    T.s('call', `print shows <b>${nm(0)}</b>.`, {}, V());
    return nm(0);
  },
  view(v){
    const N = msTree(v.n), cw = 30, gap = 4, rh = 54, D = Math.max(...N.map(x=> x.d)) + 1, W = v.n*(cw + gap) + 24 + 6*D;
    let s = `<svg class="al-svg ds-ms" viewBox="0 0 ${W} ${D*rh + 10}" role="img" aria-label="Merge sort, split and merge levels" style="max-width:${Math.max(360, W*1.25)}px">`;
    N.forEach(x=>{
      const y = 8 + x.d*rh, x0 = 12 + x.lo*(cw + gap) + x.d*3, st = v.st[x.id];
      const merging = v.cur===x.id && v.out, show = merging ? v.out : v.val[x.id], len = x.hi - x.lo;
      s += `<g class="ds-seg ${st}${v.cur===x.id ? ' cur' : ''}"><rect class="ds-segbox" x="${x0 - 3}" y="${y - 3}" width="${len*(cw + gap) - gap + 6 - x.d*0}" height="${cw + 6}" rx="7"/>`;
      for(let k = 0; k < len; k++){
        const has = k < show.length, vx = x0 + k*(cw + gap);
        let c = '';
        if(v.L===x.id && k===v.i) c = ' ptr'; if(v.R===x.id && k===v.j) c = ' ptr';
        if((v.L===x.id && k < v.i) || (v.R===x.id && k < v.j)) c = ' used';
        if(v.pick && ((v.pick==='L' && v.L===x.id && k===v.i) || (v.pick==='R' && v.R===x.id && k===v.j))) c = ' pick';
        s += `<rect data-fx="m${x.id}-${k}" class="ds-c${has ? '' : ' empty'}${c}" x="${vx}" y="${y}" width="${cw}" height="${cw}" rx="5"/>` + (has ? `<text class="ds-ct" x="${vx + cw/2}" y="${y + cw/2 + 4}">${show[k]}</text>` : '');
      }
      s += `</g>`;
    });
    return s + `</svg>${scFly(v.fly)}<p class="al-legend"><span class="lg active"></span>working <span class="lg wait"></span>waiting on its halves <span class="lg done"></span>sorted</p>`;
  },
  gen:(n, kind)=> ({nums: kind==='best' ? dsRange(n) : kind==='worst' ? dsRange(n).reverse() : dsRand(n, 0, 999)}),
  count:I=> { const c = {call:0, depth:0, cmp:0, write:0, aux:0}; let d = 0;
    (function sort(a){ d++; c.call++; if(d > c.depth) c.depth = d; if(a.length <= 1){ d--; return a; } const mid = Math.floor(a.length/2), L = sort(a.slice(0, mid)), R = sort(a.slice(mid)), out = []; let i = 0, j = 0;
      while(i < L.length && j < R.length){ c.cmp++; out.push(L[i] <= R[j] ? L[i++] : R[j++]); c.write++; } while(i < L.length){ out.push(L[i++]); c.write++; } while(j < R.length){ out.push(R[j++]); c.write++; } c.aux = I.nums.length; d--; return out; })(I.nums);
    if(I.nums.length <= 1) delete c.aux; return c; },
});

alDef({ id:'quick-sort', group:'Sorting', title:'Quick sort',
  blurb:'Pick a pivot, move smaller values before it and bigger ones after, then sort each side.',
  time:'O(n log n) on average', space:'O(log n) on average', ops:'Comparisons', opk:'cmp',
  cost:'When pivots split the range roughly in half there are about log₂ n levels of about n comparisons: n log n. This version picks the last value as pivot, so an already sorted list splits into 0 and n − 1 every time: n(n − 1)/2 comparisons and a call stack n deep. Try 1, 2, 3, 4, 5, 6.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'10, 80, 30, 90, 40, 50, 70', min:1, max:12, lo:0, hi:99}],
  rand:()=>({nums: alRint(8, 1, 99).join(', ')}),
  src:`
def quick_sort(nums, lo, hi):
    if lo >= hi:                                   #@base
        return                                     #@baseret
    pivot = nums[hi]                               #@pivot
    i = lo                                         #@i
    for j in range(lo, hi):                        #@loop
        if nums[j] < pivot:                        #@cmp
            nums[i], nums[j] = nums[j], nums[i]    #@swap
            i += 1                                 #@inc
    nums[i], nums[hi] = nums[hi], nums[i]          #@place
    quick_sort(nums, lo, i - 1)                    #@left
    quick_sort(nums, i + 1, hi)                    #@right

nums = [10, 80, 30, 90, 40, 50, 70]                #@call
quick_sort(nums, 0, len(nums) - 1)
print(nums)`,
  call: I=> `nums = ${pyList(I.nums)}\nquick_sort(nums, 0, len(nums) - 1)\nprint(nums)`,
  java:`
import java.util.*;

public class Main {
    static void quickSort(int[] nums, int lo, int hi) {
        if (lo >= hi) {                                     //@base
            return;                                         //@baseret
        }
        int pivot = nums[hi];                               //@pivot
        int i = lo;                                         //@i
        for (int j = lo; j < hi; j++) {                     //@loop
            if (nums[j] < pivot) {                          //@cmp
                int t = nums[i]; nums[i] = nums[j]; nums[j] = t;   //@swap
                i++;                                        //@inc
            }
        }
        int t = nums[i]; nums[i] = nums[hi]; nums[hi] = t;  //@place
        quickSort(nums, lo, i - 1);                         //@left
        quickSort(nums, i + 1, hi);                         //@right
    }

    public static void main(String[] args) {
        int[] nums = {10, 80, 30, 90, 40, 50, 70};          //@call
        quickSort(nums, 0, nums.length - 1);
        System.out.println(Arrays.toString(nums));
    }
}`,
  jcall: I=> `int[] nums = {${I.nums.join(', ')}};`,
  pseudo:`
function quick_sort(nums, lo, hi)
    if lo ≥ hi                                #@base
        return                                #@baseret
    pivot ← nums[hi]                          #@pivot
    i ← lo                                    #@i
    for j ← lo to hi − 1                      #@loop
        if nums[j] < pivot                    #@cmp
            swap nums[i] and nums[j]          #@swap
            i ← i + 1                         #@inc
    swap nums[i] and nums[hi]                 #@place
    quick_sort(nums, lo, i − 1)               #@left
    quick_sort(nums, i + 1, hi)               #@right

quick_sort(nums, 0, length − 1), then print nums   #@call`,
  trace(I, T){
    const a = [...I.nums], ids = a.map((_, i)=> i), done = a.map(()=> 0); let depth = 0;
    const V = (x={})=> Object.assign({a:[...a], ids:[...ids], done:[...done]}, x);
    T.s('call', `Sort the whole list, boxes 0 to ${a.length - 1}.`, {}, V());
    function qs(lo, hi){
      depth++; T.op('call'); T.g('depth', depth);
      T.s('base', lo >= hi ? `Range ${lo}..${hi} has ${hi < lo ? 'no values' : 'one value'}.` : `Sort indexes ${lo} to ${hi}.`, {lo, hi, depth}, V({lo, hi}));
      if(lo >= hi){ if(lo===hi) done[lo] = 1; T.s('baseret', 'Nothing to do.', {lo, hi}, V({lo, hi})); depth--; return; }
      const p = a[hi];
      T.s('pivot', `Pick the last value, <b>${p}</b>, as the pivot. Everything will be split around it.`, {lo, hi, pivot:p}, V({lo, hi, pv:hi}));
      let i = lo;
      T.s('i', `The small side starts empty. Its edge is box ${lo}.`, {lo, hi, pivot:p, i}, V({lo, hi, pv:hi, i}));
      for(let j = lo; j < hi; j++){
        T.s('loop', `Look at ${a[j]} in box ${j}.`, {pivot:p, i, j}, V({lo, hi, pv:hi, i, j}));
        T.op('cmp'); const lt = a[j] < p;
        T.s('cmp', lt ? `${a[j]} < ${p}: it belongs on the small side.` : `${a[j]} ≥ ${p}: leave it on the big side.`, {pivot:p, i, j}, V({lo, hi, pv:hi, i, j}));
        if(lt){ [a[i], a[j]] = [a[j], a[i]]; [ids[i], ids[j]] = [ids[j], ids[i]]; T.op('swap');
          T.s('swap', i===j ? `It is already at the edge of the small side.` : `Swap it to box ${i}, the edge of the small side.`, {pivot:p, i, j}, V({lo, hi, pv:hi, i, j, sw:[i, j]}));
          i++; T.s('inc', `The small side grows by one box.`, {pivot:p, i, j}, V({lo, hi, pv:hi, i, j})); }
      }
      [a[i], a[hi]] = [a[hi], a[i]]; [ids[i], ids[hi]] = [ids[hi], ids[i]]; T.op('swap'); done[i] = 1;
      T.s('place', `Put the pivot ${p} at index ${i}. Smaller values are left of it, the rest right: ${p} is in its final place.`, {pivot:p, i}, V({lo, hi, pv:i, i, sw:[i, hi]}));
      T.s('left', `Sort the left part, ${lo}..${i - 1}.`, {lo, hi:i - 1}, V({lo, hi:i - 1}));
      qs(lo, i - 1);
      T.s('right', `Sort the right part, ${i + 1}..${hi}.`, {lo:i + 1, hi}, V({lo:i + 1, hi}));
      qs(i + 1, hi);
      depth--;
    }
    qs(0, a.length - 1);
    T.s('call', `print shows <b>${pyList(a)}</b>.`, {}, V());
    return pyList(a);
  },
  view(v){ const cls = {}, ptr = {};
    v.a.forEach((_, k)=>{ if(v.done[k]) cls[k] = 'done'; else if(v.lo!=null && (k < v.lo || k > v.hi)) cls[k] = 'dim'; });
    if(v.i!=null && v.pv!=null && v.j!=null) for(let k = v.lo; k < v.i; k++) alAdd(cls, k, 'small');
    if(v.pv!=null){ alAdd(cls, v.pv, 'pivot'); alPtr(ptr, v.pv, 'pivot'); }
    if(v.j!=null){ alAdd(cls, v.j, 'cur'); alPtr(ptr, v.j, 'j'); }
    if(v.i!=null && v.i < v.a.length) alPtr(ptr, v.i, 'i');
    return alBars(v.a, {cls, ptr, ids:v.ids}) + `<p class="al-legend"><span class="lg pivot"></span>pivot <span class="lg small"></span>smaller than the pivot <span class="lg done"></span>in its final place</p>`; },
  gen:(n, kind)=> ({nums: kind==='worst' ? dsRange(n) : dsShuffle(dsRange(n))}),
  count:I=> { const a = [...I.nums], c = {call:0, depth:0, cmp:0, swap:0};
    /* an explicit stack instead of recursion, so sorted input of 10,000 values cannot overflow the browser's stack;
       each entry is one call of quick_sort(lo, hi) at depth d */
    const st = [[0, a.length - 1, 1]];
    while(st.length){ const [lo, hi, d] = st.pop(); c.call++; if(d > c.depth) c.depth = d; if(lo >= hi) continue; const p = a[hi]; let i = lo;
      for(let j = lo; j < hi; j++){ c.cmp++; if(a[j] < p){ [a[i], a[j]] = [a[j], a[i]]; c.swap++; i++; } } [a[i], a[hi]] = [a[hi], a[i]]; c.swap++;
      st.push([i + 1, hi, d + 1], [lo, i - 1, d + 1]); }
    return c; },
});

/* ---------------- Dynamic programming ---------------- */

alDef({ id:'fib-memo', group:'Dynamic programming', title:'Memoization: remember answers',
  blurb:'fib(n) again, but every answer is saved the first time, so each value is worked out only once.',
  time:'O(n)', space:'O(n)', ops:'Calls', opk:'call',
  cost:'Each fib(k) is computed once; every later call for it is a cache hit that returns straight away. That is about 2n calls instead of the roughly 1.6ⁿ of the plain version.',
  inputs:[{k:'n', label:'n', type:'int', def:'6', lo:1, hi:12}],
  rand:()=>({n:String(4 + Math.floor(Math.random()*7))}),
  src:`
def fib(n, memo):
    if n in memo:                                 #@look
        return memo[n]                            #@hit
    if n < 2:                                     #@base
        return n                                  #@baseret
    memo[n] = fib(n - 1, memo) + fib(n - 2, memo) #@rec
    return memo[n]                                #@ret

print(fib(6, {}))                                 #@call`,
  call: I=> `print(fib(${I.n}, {}))`,
  java:`
import java.util.*;

public class Main {
    static long fib(int n, Map<Integer, Long> memo) {
        if (memo.containsKey(n)) {                            //@look
            return memo.get(n);                               //@hit
        }
        if (n < 2) {                                          //@base
            return n;                                         //@baseret
        }
        memo.put(n, fib(n - 1, memo) + fib(n - 2, memo));     //@rec
        return memo.get(n);                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(fib(6, new HashMap<>()));          //@call
    }
}`,
  jcall: I=> `System.out.println(fib(${I.n}, new HashMap<>()));`,
  pseudo:`
function fib(n, memo)
    if memo has n                              #@look
        return memo[n]                         #@hit
    if n < 2                                   #@base
        return n                               #@baseret
    memo[n] ← fib(n − 1, memo) + fib(n − 2, memo)   #@rec
    return memo[n]                             #@ret

print fib(n, empty memo)                       #@call`,
  trace(I, T){
    /* first record the calls actually made, so the picture can show the (much smaller) call tree */
    const nodes = []; const memo = {}; let leaf = 0;
    (function b(k, d, p){ const id = nodes.length; nodes.push({id, n:k, d, kids:[], hit:k in memo}); if(p!=null) nodes[p].kids.push(id);
      if(k in memo || k < 2){ nodes[id].x = leaf++; return k in memo ? memo[k] : k; }
      const r = b(k - 1, d + 1, id) + b(k - 2, d + 1, id); memo[k] = r; nodes[id].x = (nodes[nodes[id].kids[0]].x + nodes[nodes[id].kids[1]].x)/2; return r; })(I.n, 0, null);
    const M = {}, st = nodes.map(()=> ''), val = nodes.map(()=> null), stack = []; let k = 0;
    const V = (x={})=> Object.assign({nodes:nodes.map(({id, n, d, x, kids})=> ({id, n, d, x, kids})), st:[...st], val:[...val], memo:Object.assign({}, M), N:I.n}, x);
    const vars = ()=> ({n: stack.length ? nodes[stack[stack.length - 1]].n : '—', memo:'{' + Object.keys(M).map(x=> `${x}: ${M[x]}`).join(', ') + '}', 'stack depth':stack.length});
    T.s('call', `Call fib(${I.n}) with an empty memo.`, vars(), V());
    function call(){
      const id = k++, n = nodes[id].n; stack.push(id); st[id] = 'active'; T.op('call'); T.g('depth', stack.length);
      T.op('look'); const has = n in M;
      T.s('look', has ? `fib(${n}): it is in the memo.` : `fib(${n}): not in the memo yet.`, vars(), V({hl:has ? n : null}));
      const up = v=> stack.length > 1 ? [{from:'n-' + id, to:'n-' + stack[stack.length - 2], text:String(v), cls:'good'}] : null;
      if(has){ T.op('hit'); st[id] = 'hit'; val[id] = M[n]; T.s('hit', `Cache hit: return ${M[n]} without any more calls.`, vars(), V({hl:n, fly:[{from:'m' + n, to:'n-' + id, text:String(M[n]), cls:'good'}]})); stack.pop(); return M[n]; }
      T.s('base', `Is ${n} < 2? ${n < 2 ? 'Yes.' : 'No.'}`, vars(), V());
      if(n < 2){ st[id] = 'done'; val[id] = n; T.s('baseret', `Return ${n}.`, vars(), V({fly:up(n)})); stack.pop(); return n; }
      st[id] = 'wait';
      T.s('rec', `fib(${n}) needs fib(${n - 1}) and fib(${n - 2}).`, vars(), V());
      const a = call(), b = call(); M[n] = a + b; T.op('dp'); st[id] = 'done'; val[id] = a + b;
      T.s('rec', `Save memo[${n}] = ${a} + ${b} = <b>${a + b}</b>.`, vars(), V({hl:n, saved:n, fly:[{from:'n-' + id, to:'m' + n, text:String(a + b)}]}));
      T.s('ret', `Return ${a + b}.`, vars(), V({fly:up(a + b)}));
      stack.pop(); return a + b;
    }
    const r = call();
    T.s('call', `print shows <b>${r}</b> after ${nodes.length} calls. Without the memo it would be ${(function c(x){ return x < 2 ? 1 : 1 + c(x - 1) + c(x - 2); })(I.n)}.`, vars(), V());
    return String(r);
  },
  view(v){
    const L = Math.max(...v.nodes.map(x=> x.x)) + 1, D = Math.max(...v.nodes.map(x=> x.d)) + 1, dx = 42, dy = 54, W = L*dx + 20, H = D*dy + 24;
    const nodes = v.nodes.map(x=> ({id:x.id, x:10 + x.x*dx + dx/2, y:22 + x.d*dy, t:String(x.n), sub: v.val[x.id]!=null ? '= ' + v.val[x.id] : ''}));
    const edges = []; v.nodes.forEach(x=> x.kids.forEach(c=> edges.push([x.id, c, v.st[c]==='active' || v.st[c]==='wait' ? 'on' : ''])));
    const st = {}; v.nodes.forEach(x=>{ st[x.id] = v.st[x.id]==='hit' ? 'done hitn' : v.st[x.id] || 'idle'; });
    const memo = Array.from({length:v.N + 1}, (_, i)=> i);
    return alTreeSvg(nodes, edges, st, {w:W, h:H, r:14, label:'Calls actually made', max:Math.max(300, W*1.2), fx:'n-'}) + scFly(v.fly) +
      `<p class="al-cap">memo</p><div class="ds-memo">${memo.map(i=> `<span data-k="m${i}" class="${i in v.memo ? 'has' : ''}${v.hl===i ? ' on' : ''}${v.saved===i ? ' new' : ''}"><i>${i}</i><b>${i in v.memo ? v.memo[i] : ''}</b></span>`).join('')}</div>` +
      `<p class="al-legend"><span class="lg active"></span>running <span class="lg done"></span>returned <span class="lg hitn"></span>answered from the memo</p>`;
  },
  maxN:1000, /* count() recurses n deep; bigger n is shown as 'at n = 1,000' */
  gen:n=> ({n}),
  count:I=> { const M = {}, c = {call:0, look:0, hit:0, dp:0, depth:0}; let d = 0;
    (function f(n){ d++; c.call++; if(d > c.depth) c.depth = d; c.look++; if(n in M){ c.hit++; d--; return M[n]; } if(n < 2){ d--; return n; } const r = f(n - 1) + f(n - 2); M[n] = r; c.dp++; d--; return r; })(I.n);
    return c; },
});
