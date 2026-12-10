/* 26c-7-heaps.js: lessons for the Heaps module. A heap is drawn twice from the same list: as a tree (position i has
   children 2i + 1 and 2i + 2) and as the list itself. Every value keeps its identity (data-k), so a swap makes the two
   values glide past each other in the tree and in the list, and items travel between input, heap and output.
   The sims that call Python's heapq draw the heap exactly as heapq leaves it: hqPush, hqPop and hqReplace below are
   line-for-line copies of heapq's heappush, heappop and heapreplace (_siftdown and _siftup). */
import { esc } from './00-core.js';
import { alCells, scFly } from './20k-scenes.js';
import { alDef, alRint, alSortedUniq, pyList, pyStrList } from './21-algo.js';
import { dsRange, jArr } from './26-dsa-code.js';
import { lxOut, lxScene, lxTokens } from './26c-0-kit.js';
import { jStrList } from './26c-5-arrays.js';

export function hqDown(h, start, pos, lt){ const item = h[pos]; while(pos > start){ const pp = (pos - 1) >> 1, par = h[pp]; if(lt(item, par)){ h[pos] = par; pos = pp; continue; } break; } h[pos] = item; }
export function hqUp(h, pos, lt){ const end = h.length, start = pos, item = h[pos]; let c = 2*pos + 1; while(c < end){ const r = c + 1; if(r < end && !lt(h[c], h[r])) c = r; h[pos] = h[c]; pos = c; c = 2*pos + 1; } h[pos] = item; hqDown(h, start, pos, lt); }
export const hqPush = (h, x, lt)=>{ h.push(x); hqDown(h, 0, h.length - 1, lt); };
export const hqPop = (h, lt)=>{ const last = h.pop(); if(h.length){ const r = h[0]; h[0] = last; hqUp(h, 0, lt); return r; } return last; };
export const hqReplace = (h, x, lt)=>{ const r = h[0]; h[0] = x; hqUp(h, 0, lt); return r; };
export const hqLt = (a, b)=>{ for(let i = 0; i < a.k.length; i++){ if(a.k[i] < b.k[i]) return true; if(a.k[i] > b.k[i]) return false; } return false; };

/* one heap as tree parts, offset by x0 so two heaps can share one stage */
export function hpParts(items, o={}){
  const n = items.length, D = n ? Math.floor(Math.log2(n)) + 1 : 1, GAP = o.gap || 62, DY = 80, X0 = (o.x0 || 0) + 34, Y0 = 46;
  const Wi = Math.max(1, 2 ** (D - 1))*GAP, nodes = [], links = [], p = o.p || 'h';
  const pos = i =>{ const d = Math.floor(Math.log2(i + 1)), first = 2 ** d - 1, slots = 2 ** d; return [X0 + Wi*((i - first) + .5)/slots, Y0 + d*DY]; };
  items.forEach((it, i)=>{ const [x, y] = pos(i);
    nodes.push({id:p + i, k:(o.kp || 'hp') + it.id, x, y, t:it.t!=null ? it.t : it.v, kind:'box', w:o.w || 46, h:46, cls:'tn ' + ((o.cls || {})[i] || ''), flags:(o.flags || {})[i] || [], sub:(o.sub || {})[i], top: i===0 && o.topName ? o.topName : ''}); });
  for(let i = 1; i < n; i++) links.push({a:p + ((i - 1) >> 1), b:p + i, cls:(o.lcls || {})[i] || ''});
  return {nodes, links, W:Math.max(o.minW || 150, Wi + 68), H:Y0 + (D - 1)*DY + 48, X0};
}
export function hpScene(items, o={}){
  if(!items.length) return `<p class="lx-note">${esc(o.empty || 'the heap is empty')}</p>`;
  const P = hpParts(items, o);
  return lxScene(P.nodes, P.links, {w:P.W, h:P.H, label:o.label || 'Heap as a tree', key:o.key});
}
/* the same heap as the list it really is */
export const hpList = (items, o={})=> alCells(items.map(it=> it.t!=null ? it.t : it.v), {cls:o.cls || {}, ptr:o.ptr || {}, keys:items.map(it=> (o.kp || 'ha') + it.id), label:o.label || 'The heap, as a list'});
export const hpBoth = (items, o={})=> `${hpScene(items, o)}${items.length ? hpList(items, {cls:Object.fromEntries(Object.entries(o.cls || {}).map(([k, c])=> [k, c.replace('done', 'found').replace('hit', 'found')])), ptr:o.aptr}) : ''}`;
export const hpKids = (i, n)=> [2*i + 1, 2*i + 2].filter(c=> c < n);
export const hpOk = a=>{ for(let i = 0; i < a.length; i++) for(const c of hpKids(i, a.length)) if(a[c] < a[i]) return false; return true; };
export const hpHeapify = a=>{ a = [...a]; const n = a.length; for(let i = (n >> 1) - 1; i >= 0; i--){ let j = i; for(;;){ let s = j; for(const c of hpKids(j, n)) if(a[c] < a[s]) s = c; if(s===j) break; [a[j], a[s]] = [a[s], a[j]]; j = s; } } return a; };
export const HP_IN = (def, label)=> ({k:'nums', label:label || 'Values', type:'ints', def, min:1, max:12, lo:0, hi:99});

/* ---------- Min heaps: what makes a list a min heap ---------- */
alDef({ id:'min-heap', group:'Heaps', title:'Is this list a min heap?',
  blurb:'A min heap is a list read as a tree, where every parent is at most as big as its children. So the smallest value is always at the front.',
  time:'O(n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Only the first n / 2 positions have children, and each child is compared with its parent once: at most n − 1 comparisons, O(n). It stops at the first parent that is bigger than a child.',
  inputs:[HP_IN('1, 3, 2, 7, 4, 5, 8')],
  rand:()=>{ const a = alRint(6 + Math.floor(Math.random()*5), 1, 60); return {nums:(Math.random() < .55 ? hpHeapify(a) : a).join(', ')}; },
  src:`
def is_min_heap(a):
    for i in range(len(a) // 2):   #@loop
        for c in (2 * i + 1, 2 * i + 2):
            if c < len(a) and a[c] < a[i]:   #@cmp
                return False       #@bad
    return True                    #@ok

print(is_min_heap([1, 3, 2, 7, 4, 5, 8]))   #@call`,
  call: I=> `print(is_min_heap(${pyList(I.nums)}))`,
  java:`
public class Main {
    static boolean isMinHeap(int[] a) {
        for (int i = 0; i < a.length / 2; i++) {      //@loop
            for (int c : new int[]{2 * i + 1, 2 * i + 2}) {
                if (c < a.length && a[c] < a[i]) {    //@cmp
                    return false;                     //@bad
                }
            }
        }
        return true;                                  //@ok
    }

    public static void main(String[] args) {
        System.out.println(isMinHeap(new int[]{1, 3, 2, 7, 4, 5, 8}) ? "True" : "False");   //@call
    }
}`,
  jcall: I=> `System.out.println(isMinHeap(${jArr(I.nums)}) ? "True" : "False");`,
  pseudo:`
function is_min_heap(a)
    for each position i that has children    #@loop
        for each child c of i (2i + 1 and 2i + 2)
            if a[c] < a[i]                    #@cmp
                return false                  #@bad
    return true                               #@ok

print is_min_heap(nums)                       #@call`,
  trace(I, T){
    const a = I.nums.map((v, i)=> ({v, id:i})), n = a.length, ok = []; let par = null, kid = null, bad = false;
    const V = (x={})=> Object.assign({a, par, kid, ok:[...ok], bad}, x);
    const vars = ()=> ({i:par==null ? '—' : par, c:kid==null ? '—' : kid});
    let res = 'True';
    outer: for(let i = 0; i < n >> 1; i++){
      par = i; kid = null;
      T.s('loop', `Position ${i} holds ${a[i].v}. Its children sit at positions ${2*i + 1} and ${2*i + 2}${2*i + 2 >= n ? ' (only the first exists)' : ''}.`, vars(), V());
      for(const c of [2*i + 1, 2*i + 2]){
        kid = c;
        if(c >= n){ T.s('cmp', `There is no position ${c}: nothing to check.`, vars(), V({kid:null})); continue; }
        T.op('cmp');
        if(a[c].v < a[i].v){ bad = true; T.s('cmp', `Child ${a[c].v} is smaller than its parent ${a[i].v}. That breaks the rule.`, vars(), V()); T.s('bad', 'So this list is not a min heap.', vars(), V()); res = 'False'; break outer; }
        ok.push(c);
        T.s('cmp', `Child ${a[c].v} ≥ parent ${a[i].v}: fine.`, vars(), V());
      }
    }
    if(res==='True'){ par = null; kid = null; T.s('ok', 'Every parent is at most as big as its children: this is a min heap, and its smallest value is at the front.', vars(), V()); }
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const cls = {}, lcls = {};
    s.ok.forEach(c=>{ lcls[c] = 'good'; cls[c] = 'done'; });
    if(s.par!=null) cls[s.par] = 'cur';
    if(s.kid!=null){ cls[s.kid] = s.bad ? 'gone' : 'val'; lcls[s.kid] = s.bad ? 'gone' : 'on'; }
    const aptr = {}; if(s.par!=null) aptr[s.par] = ['i']; if(s.kid!=null) aptr[s.kid] = ['c'];
    return `<div class="lx-wrap">${hpBoth(s.a, {cls, lcls, aptr, label:'The list drawn as a tree', key:[['good', 'parent ≤ child, checked'], ['cur', 'parent being checked']]})}</div>`;
  },
  gen:n=> ({nums: dsRange(n)}),
  count:I=>{ const a = I.nums, n = a.length; let c = 0; for(let i = 0; i < n >> 1; i++) for(const k of [2*i + 1, 2*i + 2]){ if(k >= n) continue; c++; if(a[k] < a[i]) return {cmp:c}; } return c ? {cmp:c} : {}; },
});

/* ---------- Heap insertion: add at the end, bubble up ---------- */
alDef({ id:'heap-push', group:'Heaps', title:'Heap insertion (sift up)',
  blurb:'A new value goes into the first free spot at the bottom, then swaps with its parent while it is smaller. It rises at most to the top.',
  time:'O(log n) per insert', space:'O(n)', ops:'Comparisons', opk:'cmp',
  cost:'A heap of n values is about log₂ n levels tall, and a new value climbs at most one level per comparison: O(log n) per insert, O(n log n) for n inserts. Values that arrive in rising order never climb at all.',
  inputs:[HP_IN('5, 3, 8, 1, 9, 2, 6')],
  rand:()=>({nums: alRint(6 + Math.floor(Math.random()*4), 1, 60).join(', ')}),
  src:`
def push(heap, val):
    heap.append(val)               #@add
    i = len(heap) - 1
    while i > 0:                   #@loop
        parent = (i - 1) // 2
        if heap[parent] <= heap[i]:    #@cmp
            break
        heap[parent], heap[i] = heap[i], heap[parent]   #@swap
        i = parent

heap = []                          #@call
for v in [5, 3, 8, 1, 9, 2, 6]:
    push(heap, v)
print(heap)`,
  call: I=> `heap = []\nfor v in ${pyList(I.nums)}:\n    push(heap, v)\nprint(heap)`,
  java:`
import java.util.*;

public class Main {
    static void push(List<Integer> heap, int val) {
        heap.add(val);                                //@add
        int i = heap.size() - 1;
        while (i > 0) {                               //@loop
            int parent = (i - 1) / 2;
            if (heap.get(parent) <= heap.get(i)) break;   //@cmp
            Collections.swap(heap, parent, i);        //@swap
            i = parent;
        }
    }

    public static void main(String[] args) {
        List<Integer> heap = new ArrayList<>(); for (int v : new int[]{5, 3, 8, 1, 9, 2, 6}) push(heap, v); System.out.println(heap);   //@call
    }
}`,
  jcall: I=> `List<Integer> heap = new ArrayList<>(); for (int v : ${jArr(I.nums)}) push(heap, v); System.out.println(heap);`,
  pseudo:`
function push(heap, val)
    put val in the first free spot at the end     #@add
    while val is not at the top                   #@loop
        if its parent ≤ val: stop                 #@cmp
        swap val with its parent                  #@swap

push every value, then print the heap             #@call`,
  trace(I, T){
    const h = []; let at = null, par = null, fresh = null, fly = null, k = -1;
    const V = (x={})=> Object.assign({h:h.map(z=> Object.assign({}, z)), at, par, fresh, fly, nums:I.nums, k}, x);
    const vars = ()=> ({heap:pyList(h.map(z=> z.v)), i:at==null ? '—' : at});
    I.nums.forEach((v, q)=>{
      k = q; h.push({v, id:q}); at = h.length - 1; par = null; fresh = q;
      fly = [{from:'in' + q, to:'hp' + q, text:String(v)}];
      T.s('add', `${v} takes the first free spot at the bottom, position ${at}.`, vars(), V());
      fly = null; fresh = null;
      for(;;){
        if(at===0){ T.s('loop', `${v} has reached the top.`, vars(), V()); break; }
        T.s('loop', `${v} is at position ${at}; its parent is at position ${(at - 1) >> 1}.`, vars(), V());
        par = (at - 1) >> 1; T.op('cmp');
        if(h[par].v <= h[at].v){ T.s('cmp', `Parent ${h[par].v} ≤ ${v}: the rule holds, ${v} stays here.`, vars(), V()); par = null; break; }
        T.s('cmp', `Parent ${h[par].v} > ${v}: they are in the wrong order.`, vars(), V());
        [h[par], h[at]] = [h[at], h[par]]; T.op('swap'); at = par; par = null;
        T.s('swap', `Swap: ${v} moves up to position ${at}.`, vars(), V());
      }
      at = null;
    });
    k = I.nums.length;
    const res = pyList(h.map(z=> z.v));
    T.s('call', `print shows <b>${res}</b>: the smallest value, ${h[0].v}, is at the front. The rest is only partly sorted.`, vars(), V());
    return res;
  },
  view(s){
    const cls = {}, lcls = {}, aptr = {};
    if(s.at!=null){ cls[s.at] = 'cur'; aptr[s.at] = ['i']; }
    if(s.par!=null){ cls[s.par] = 'val'; lcls[s.at] = 'on'; }
    const left = s.nums.map((v, q)=> ({v, q})).filter(o=> o.q > s.k);
    const queue = `<p class="lx-out"><span class="lx-oh">still to insert</span>${left.length ? left.map(o=> `<b data-k="in${o.q}">${o.v}</b>`).join('') : '<em>none</em>'}</p>`;
    return `<div class="lx-wrap">${queue}${hpScene(s.h, {cls, lcls, topName:'smallest', label:'Min heap as a tree'})}${s.h.length ? hpList(s.h, {cls:Object.fromEntries(Object.entries(cls).map(([k, c])=> [k, c==='val' ? 'from' : c])), ptr:aptr}) : ''}${scFly(s.fly)}</div>`;
  },
  gen:(n, kind)=> ({nums: kind==='worst' ? dsRange(n).map(i=> n - i) : kind==='best' ? dsRange(n) : alRint(n, 0, 999)}),
  count:I=>{ const h = []; let cmp = 0, swap = 0; I.nums.forEach(v=>{ h.push(v); let i = h.length - 1; while(i > 0){ const p = (i - 1) >> 1; cmp++; if(h[p] <= h[i]) break; [h[p], h[i]] = [h[i], h[p]]; swap++; i = p; } });
    const r = {}; if(cmp) r.cmp = cmp; if(swap) r.swap = swap; return r; },
});

/* sift-down shared by heap-pop and heapify (min heap): records sift, cmp, stop, swap */
export function hpSiftTrace(T, h, i, V, vars, st){
  for(;;){
    st.at = i; st.small = i; st.kids = hpKids(i, h.length);
    T.s('sift', st.kids.length ? `${h[i].v} at position ${i}: compare it with its children ${st.kids.map(c=> h[c].v).join(' and ')}.` : `${h[i].v} at position ${i} has no children.`, vars(), V());
    for(const c of [2*i + 1, 2*i + 2]){
      if(c >= h.length){ T.s('cmp', `There is no position ${c}.`, vars(), V()); continue; }
      T.op('cmp'); const was = st.small;
      if(h[c].v < h[st.small].v) st.small = c;
      T.s('cmp', st.small===c ? `${h[c].v} is smaller than ${h[was].v}: the smallest so far.` : `${h[c].v} is not smaller than ${h[was].v}.`, vars(), V());
    }
    if(st.small===i){ T.s('stop', `${h[i].v} is not bigger than its children: it has found its place.`, vars(), V()); st.at = null; st.small = null; st.kids = null; return; }
    const s = st.small; [h[i], h[s]] = [h[s], h[i]]; T.op('swap');
    st.at = s; st.small = null;
    T.s('swap', `Swap: ${h[s].v} sinks to position ${s}, ${h[i].v} rises to position ${i}.`, vars(), V());
    i = s;
  }
}
export const hpSiftCount = (a, i, c)=>{ for(;;){ let s = i; for(const k of [2*i + 1, 2*i + 2]){ if(k >= a.length) continue; c.cmp++; if(a[k] < a[s]) s = k; } if(s===i) return; [a[i], a[s]] = [a[s], a[i]]; c.swap++; i = s; } };
export const HP_PY_SIFT = (fn, arr)=> `def ${fn}(${arr}, i):
    while True:
        small = i                  #@sift
        for c in (2 * i + 1, 2 * i + 2):
            if c < len(${arr}) and ${arr}[c] < ${arr}[small]:   #@cmp
                small = c
        if small == i:             #@stop
            return
        ${arr}[i], ${arr}[small] = ${arr}[small], ${arr}[i]   #@swap
        i = small`;
export const HP_J_SIFT = `    static void siftDown(List<Integer> a, int i) {
        while (true) {
            int small = i;                            //@sift
            for (int c : new int[]{2 * i + 1, 2 * i + 2}) {
                if (c < a.size() && a.get(c) < a.get(small)) small = c;   //@cmp
            }
            if (small == i) return;                   //@stop
            Collections.swap(a, i, small);            //@swap
            i = small;
        }
    }`;
export const HP_P_SIFT = `function sift_down(a, i)
    repeat
        small ← i                            #@sift
        for each child c of i: if a[c] < a[small], small ← c    #@cmp
        if small = i: stop                   #@stop
        swap a[i] and a[small], i ← small    #@swap`;

/* ---------- Heap deletion: take the top, move the last value up, sink it ---------- */
alDef({ id:'heap-pop', group:'Heaps', title:'Heap deletion (pop the smallest)',
  blurb:'The smallest value is at the top. Take it, put the last value in its place, and let that value sink down, swapping with its smaller child, until the heap rule holds again.',
  time:'O(log n) per pop', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'The moved value sinks at most log₂ n levels, with up to two comparisons per level: O(log n) per pop. Popping all n values gives them back in sorted order in O(n log n).',
  inputs:[HP_IN('1, 3, 2, 7, 4, 5, 8', 'A min heap (as a list)')],
  check:I=> hpOk(I.nums) ? '' : 'Values: give a min heap: every value at position i must be at most the values at 2i + 1 and 2i + 2 (a sorted list always works).',
  rand:()=>({nums: hpHeapify(alRint(5 + Math.floor(Math.random()*5), 1, 60)).join(', ')}),
  src:`
${HP_PY_SIFT('sift_down', 'heap')}

def pop(heap):
    top = heap[0]                  #@top
    last = heap.pop()
    if heap:
        heap[0] = last             #@move
        sift_down(heap, 0)
    return top                     #@ret

heap = [1, 3, 2, 7, 4, 5, 8]       #@call
out = []
while heap:
    out.append(pop(heap))
print(out)`,
  call: I=> `heap = ${pyList(I.nums)}\nout = []\nwhile heap:\n    out.append(pop(heap))\nprint(out)`,
  java:`
import java.util.*;

public class Main {
${HP_J_SIFT}

    static int pop(List<Integer> heap) {
        int top = heap.get(0);                        //@top
        int last = heap.remove(heap.size() - 1);
        if (!heap.isEmpty()) {
            heap.set(0, last);                        //@move
            siftDown(heap, 0);
        }
        return top;                                   //@ret
    }

    public static void main(String[] args) {
        List<Integer> heap = new ArrayList<>(List.of(1, 3, 2, 7, 4, 5, 8)); List<Integer> out = new ArrayList<>(); while (!heap.isEmpty()) out.add(pop(heap)); System.out.println(out);   //@call
    }
}`,
  jcall: I=> `List<Integer> heap = new ArrayList<>(List.of(${I.nums.join(', ')})); List<Integer> out = new ArrayList<>(); while (!heap.isEmpty()) out.add(pop(heap)); System.out.println(out);`,
  pseudo:`
${HP_P_SIFT}

function pop(heap)
    top ← heap[0]                            #@top
    remove the last value; if any are left:
        put it at the top, sift_down(heap, 0)     #@move
    return top                               #@ret

pop until empty, printing each value          #@call`,
  trace(I, T){
    const h = I.nums.map((v, i)=> ({v, id:i})), out = [], st = {}; let fly = null, topId = null;
    const V = (x={})=> Object.assign({h:h.map(z=> Object.assign({}, z)), out:out.map(z=> Object.assign({}, z)), at:st.at, small:st.small, kids:st.kids, fly, topId}, x);
    const vars = ()=> ({heap:pyList(h.map(z=> z.v)), out:pyList(out.map(z=> z.v))});
    while(h.length){
      const top = h[0]; topId = top.id; st.at = 0; st.small = null; st.kids = null;
      T.s('top', `The smallest value is always at the top: ${top.v}. Take it.`, vars(), V());
      const last = h.pop();
      if(h.length){
        h[0] = last; topId = null; out.push(top);
        T.s('move', `${top.v} leaves for the output. The last value, ${last.v}, jumps into the hole at the top. It is probably too big for there, so it must sink.`, vars(), V());
        fly = null;
        hpSiftTrace(T, h, 0, V, vars, st);
      } else { out.push(top); topId = null; }
      st.at = null;
      T.s('ret', `Hand back ${top.v}.`, vars(), V({fresh:true}));
    }
    const res = pyList(out.map(z=> z.v));
    T.s('call', `print shows <b>${res}</b>: popping a min heap again and again gives the values smallest first.`, vars(), V());
    return res;
  },
  view(s){
    const cls = {}, lcls = {}, aptr = {};
    if(s.topId!=null) cls[0] = 'hit';
    else if(s.at!=null){ cls[s.at] = 'cur'; aptr[s.at] = ['i']; (s.kids || []).forEach(c=>{ lcls[c] = 'on'; if(c===s.small) cls[c] = 'val'; }); }
    return `<div class="lx-wrap">${hpBoth(s.h, {cls, lcls, aptr, topName:'smallest', label:'Min heap as a tree'})}${lxOut('Popped', s.out.map(z=> z.v), {fresh:s.fresh, keys:s.out.map(z=> 'hp' + z.id)})}</div>`;
  },
  gen:n=> ({nums: dsRange(n)}),
  count:I=>{ const a = [...I.nums], c = {cmp:0, swap:0}; while(a.length){ const last = a.pop(); if(a.length){ a[0] = last; hpSiftCount(a, 0, c); } }
    const r = {}; if(c.cmp) r.cmp = c.cmp; if(c.swap) r.swap = c.swap; return r; },
});

/* ---------- Heapify: fix parents from the bottom up ---------- */
alDef({ id:'heapify', group:'Heaps', title:'Heapify: build a heap in O(n)',
  blurb:'Turn any list into a min heap in place. Leaves are already tiny heaps, so start at the last parent and sink each parent into the heap below it, working back to the root.',
  time:'O(n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Half the values are leaves and never move. A quarter can sink 1 level, an eighth 2 levels, and so on: n/4 · 1 + n/8 · 2 + n/16 · 3 + … adds up to less than n swaps. So building is O(n), cheaper than n separate inserts (O(n log n)).',
  inputs:[HP_IN('9, 5, 7, 1, 8, 2, 6, 3')],
  rand:()=>({nums: alRint(6 + Math.floor(Math.random()*5), 1, 60).join(', ')}),
  src:`
${HP_PY_SIFT('sift_down', 'a')}

def heapify(a):
    for i in range(len(a) // 2 - 1, -1, -1):   #@loop
        sift_down(a, i)
    return a                       #@ret

print(heapify([9, 5, 7, 1, 8, 2, 6, 3]))   #@call`,
  call: I=> `print(heapify(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
${HP_J_SIFT}

    static List<Integer> heapify(List<Integer> a) {
        for (int i = a.size() / 2 - 1; i >= 0; i--) {  //@loop
            siftDown(a, i);
        }
        return a;                                     //@ret
    }

    public static void main(String[] args) {
        System.out.println(heapify(new ArrayList<>(List.of(9, 5, 7, 1, 8, 2, 6, 3))));   //@call
    }
}`,
  jcall: I=> `System.out.println(heapify(new ArrayList<>(List.of(${I.nums.join(', ')}))));`,
  pseudo:`
${HP_P_SIFT}

function heapify(a)
    for i ← last parent down to 0: sift_down(a, i)    #@loop
    return a                                 #@ret

print heapify(nums)                          #@call`,
  trace(I, T){
    const h = I.nums.map((v, i)=> ({v, id:i})), n = h.length, st = {}; let fixed = n >> 1, cur = null;
    const V = (x={})=> Object.assign({h:h.map(z=> Object.assign({}, z)), at:st.at, small:st.small, kids:st.kids, fixed, cur, n}, x);
    const vars = ()=> ({a:pyList(h.map(z=> z.v)), i:cur==null ? '—' : cur});
    if(n < 2) T.s('loop', 'A single value is already a heap.', vars(), V());
    for(let i = (n >> 1) - 1; i >= 0; i--){
      cur = i; st.at = null;
      T.s('loop', `Positions ${i + 1} to ${n - 1} are already small heaps${i + 1 >= n >> 1 ? ' (they are leaves: no children)' : ''}. Now fix the one rooted at position ${i}, holding ${h[i].v}.`, vars(), V());
      hpSiftTrace(T, h, i, V, vars, st);
      fixed = i;
    }
    cur = null; fixed = 0;
    const res = pyList(h.map(z=> z.v));
    T.s('ret', 'Every parent has been fixed, from the bottom up: the whole list is a min heap.', vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const cls = {}, lcls = {}, aptr = {};
    for(let i = s.fixed; i < s.n; i++) if(i > (s.cur==null ? -1 : s.cur)) cls[i] = 'done';
    if(s.cur!=null){ cls[s.cur] = 'seen'; }
    if(s.at!=null){ cls[s.at] = 'cur'; aptr[s.at] = ['i']; (s.kids || []).forEach(c=>{ lcls[c] = 'on'; if(c===s.small && c!==s.at) cls[c] = 'val'; }); }
    return `<div class="lx-wrap">${hpBoth(s.h, {cls, lcls, aptr, label:'The list drawn as a tree', key:[['box', 'already a small heap'], ['cur', 'value sinking']]})}</div>`;
  },
  gen:(n, kind)=> ({nums: kind==='worst' ? dsRange(n).map(i=> n - i) : kind==='best' ? dsRange(n) : alRint(n, 0, 999)}),
  count:I=>{ const a = [...I.nums], c = {cmp:0, swap:0}; for(let i = (a.length >> 1) - 1; i >= 0; i--) hpSiftCount(a, i, c);
    const r = {}; if(c.cmp) r.cmp = c.cmp; if(c.swap) r.swap = c.swap; return r; },
});

/* ---------- Max heaps: push and pop on one heap ---------- */
export const HP_RE = /^\s*(?:(?:\d{1,2}|-)\s+)*(?:\d{1,2}|-)\s*$/;
export const hpOpsCheck = I=>{ const t = lxTokens(I.ops); let n = 0; if(t.length > 14) return 'Operations: at most 14, so every step stays readable.';
  for(const x of t){ if(x==='-'){ if(!n) return 'Operations: a - comes when the heap is empty. Add a value first.'; n--; } else n++; } return ''; };
export const hpOpsRand = ()=>{ const t = []; let n = 0; const k = 8 + Math.floor(Math.random()*4); for(let i = 0; i < k; i++){ if(n > 1 && Math.random() < .35){ t.push('-'); n--; } else { t.push(String(1 + Math.floor(Math.random()*98))); n++; } } return t.join(' '); };
export const hpOpsGen = n=>{ const t = []; for(let i = 0; i < n; i++) t.push(i % 3===2 ? '-' : String((i*37) % 97 + 1)); return {ops:t.join(' ')}; };
export const hpTape = (t, i)=> alCells(t, {cls:Object.fromEntries(t.map((_, k)=> [k, k < i ? 'seen' : k===i ? 'cur' : ''])), ptr: i >= 0 && i < t.length ? {[i]:['op']} : {}, label:'Operations', small:1});
alDef({ id:'max-heap-ops', group:'Heaps', title:'Max heap: push and pop',
  blurb:'The same rule turned round: every parent is at least as big as its children, so the largest value waits at the top. A push bubbles up; a pop sinks the last value down.',
  time:'O(log n) per operation', space:'O(n)', ops:'Swaps', opk:'swap',
  cost:'Both a push and a pop walk one path between the top and the bottom: at most log₂ n swaps, O(log n). Looking at the largest value is O(1): it is always at position 0.',
  inputs:[{k:'ops', label:'Operations (a number pushes it, - pops the largest)', type:'str', def:'5 1 8 3 - 9 2 - -', max:44, re:HP_RE, reMsg:'use numbers 0 to 99 and -, separated by spaces'}],
  check:hpOpsCheck, rand:()=>({ops:hpOpsRand()}),
  src:`
def push(h, v):
    h.append(v)                    #@add
    i = len(h) - 1
    while i > 0 and h[(i - 1) // 2] < h[i]:   #@up
        h[(i - 1) // 2], h[i] = h[i], h[(i - 1) // 2]   #@swapup
        i = (i - 1) // 2

def pop(h):
    top = h[0]                     #@top
    h[0] = h[-1]
    h.pop()
    i = 0
    while True:
        big = i                    #@down
        for c in (2 * i + 1, 2 * i + 2):
            if c < len(h) and h[c] > h[big]:
                big = c
        if big == i:
            return top             #@ret
        h[i], h[big] = h[big], h[i]   #@swapdn
        i = big

h = []                             #@call
out = []
for op in [5, 1, 8, 3, "-", 9, 2, "-", "-"]:
    if op == "-":
        out.append(pop(h))
    else:
        push(h, op)
print(out, h)`,
  call: I=> `h = []\nout = []\nfor op in [${lxTokens(I.ops).map(x=> x==='-' ? '"-"' : x).join(', ')}]:\n    if op == "-":\n        out.append(pop(h))\n    else:\n        push(h, op)\nprint(out, h)`,
  java:`
import java.util.*;

public class Main {
    static void push(List<Integer> h, int v) {
        h.add(v);                                     //@add
        int i = h.size() - 1;
        while (i > 0 && h.get((i - 1) / 2) < h.get(i)) {   //@up
            Collections.swap(h, (i - 1) / 2, i);      //@swapup
            i = (i - 1) / 2;
        }
    }

    static int pop(List<Integer> h) {
        int top = h.get(0);                           //@top
        h.set(0, h.get(h.size() - 1));
        h.remove(h.size() - 1);
        int i = 0;
        while (true) {
            int big = i;                              //@down
            for (int c : new int[]{2 * i + 1, 2 * i + 2}) {
                if (c < h.size() && h.get(c) > h.get(big)) big = c;
            }
            if (big == i) return top;                 //@ret
            Collections.swap(h, i, big);              //@swapdn
            i = big;
        }
    }

    public static void main(String[] args) {
        List<Integer> h = new ArrayList<>(); List<Integer> out = new ArrayList<>(); for (String op : new String[]{"5", "1", "8", "3", "-", "9", "2", "-", "-"}) { if (op.equals("-")) out.add(pop(h)); else push(h, Integer.parseInt(op)); } System.out.println(out + " " + h);   //@call
    }
}`,
  jcall: I=> `List<Integer> h = new ArrayList<>(); List<Integer> out = new ArrayList<>(); for (String op : new String[]{${lxTokens(I.ops).map(x=> `"${x}"`).join(', ')}}) { if (op.equals("-")) out.add(pop(h)); else push(h, Integer.parseInt(op)); } System.out.println(out + " " + h);`,
  pseudo:`
function push(h, v)
    put v at the end                         #@add
    while v's parent is smaller than v       #@up
        swap v with its parent               #@swapup

function pop(h)
    top ← h[0]; move the last value to the top    #@top
    repeat
        big ← the larger of this value and its children    #@down
        if big is this value: return top     #@ret
        swap this value with big             #@swapdn

run every operation, print the popped values and the heap    #@call`,
  trace(I, T){
    const ops = lxTokens(I.ops), h = [], out = []; let at = null, big = null, k = -1, fresh = null, fly = null;
    const V = (x={})=> Object.assign({ops, k, h:h.map(z=> Object.assign({}, z)), out:out.map(z=> Object.assign({}, z)), at, big, fresh, fly}, x);
    const vars = ()=> ({h:pyList(h.map(z=> z.v)), out:pyList(out.map(z=> z.v))});
    ops.forEach((op, q)=>{
      k = q; at = null; big = null;
      if(op!=='-'){
        const v = +op; h.push({v, id:q}); at = h.length - 1; fresh = q;
        T.s('add', `Push ${v}: it takes the first free spot at the bottom.`, vars(), V());
        fresh = null;
        for(;;){
          const up = at > 0 && h[(at - 1) >> 1].v < h[at].v;
          T.s('up', at===0 ? `${v} is at the top.` : up ? `Its parent ${h[(at - 1) >> 1].v} is smaller than ${v}: a max heap wants the bigger one on top.` : `Its parent ${h[(at - 1) >> 1].v} is at least ${v}: ${v} stays.`, vars(), V());
          if(!up) break;
          const p = (at - 1) >> 1; [h[p], h[at]] = [h[at], h[p]]; T.op('swap'); at = p;
          T.s('swapup', `Swap: ${v} rises to position ${at}.`, vars(), V());
        }
      } else {
        const top = h[0]; at = 0;
        T.s('top', `Pop: the largest value, ${top.v}, is at the top. The last value moves up to fill the hole.`, vars(), V({hit:true}));
        out.push(top); const last = h.pop(); if(h.length) h[0] = last;
        fly = [{from:'hp' + top.id, to:'o' + top.id, text:String(top.v)}];
        for(;;){
          big = at; for(const c of hpKids(at, h.length)) if(h[c].v > h[big].v) big = c;
          T.s('down', !h.length ? 'The heap is now empty.' : big===at ? `${h[at].v} is at least as big as its children.` : `The bigger child is ${h[big].v}, bigger than ${h[at].v}.`, vars(), V());
          fly = null;
          if(big===at){ big = null; T.s('ret', `Hand back ${top.v}.`, vars(), V({fresh2:true})); break; }
          [h[at], h[big]] = [h[big], h[at]]; T.op('swap'); at = big; big = null;
          T.s('swapdn', `Swap: ${h[at].v} sinks to position ${at}.`, vars(), V());
        }
      }
    });
    k = ops.length; at = null;
    const res = `${pyList(out.map(z=> z.v))} ${pyList(h.map(z=> z.v))}`;
    T.s('call', `print shows <b>${res}</b>: the popped values (each the largest at the time) and what is left in the heap.`, vars(), V());
    return res;
  },
  view(s){
    const cls = {}, aptr = {};
    if(s.hit) cls[0] = 'hit'; else if(s.at!=null && s.at < s.h.length){ cls[s.at] = 'cur'; aptr[s.at] = ['i']; }
    if(s.big!=null && s.big!==s.at) cls[s.big] = 'val';
    return `<div class="lx-wrap">${hpTape(s.ops, s.k)}${hpScene(s.h, {cls, topName:'largest', label:'Max heap as a tree'})}${s.h.length ? hpList(s.h, {cls:Object.fromEntries(Object.entries(cls).map(([k, c])=> [k, c==='val' ? 'from' : c==='hit' ? 'found' : c])), ptr:aptr}) : ''}${lxOut('Popped', s.out.map(z=> z.v), {fresh:s.fresh2, keys:s.out.map(z=> 'o' + z.id)})}${scFly(s.fly)}</div>`;
  },
  gen:hpOpsGen,
  count:I=>{ const h = []; let swap = 0;
    lxTokens(I.ops).forEach(op=>{ if(op!=='-'){ h.push(+op); let i = h.length - 1; while(i > 0 && h[(i - 1) >> 1] < h[i]){ [h[(i - 1) >> 1], h[i]] = [h[i], h[(i - 1) >> 1]]; swap++; i = (i - 1) >> 1; } }
      else { h[0] = h[h.length - 1]; h.pop(); let i = 0; for(;;){ let b = i; for(const c of hpKids(i, h.length)) if(h[c] > h[b]) b = c; if(b===i) break; [h[i], h[b]] = [h[b], h[i]]; swap++; i = b; } } });
    return swap ? {swap} : {}; },
});

/* ---------- Priority queues: heapq / PriorityQueue in practice ---------- */
export const PQ_NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
alDef({ id:'pq-tasks', group:'Heaps', title:'Priority queue: who is seen next',
  blurb:'Patients arrive with an urgency (1 is most urgent). The next one seen is always the most urgent, and among equals, whoever came first. heapq keeps them in a heap of (urgency, arrival, name).',
  time:'O(log n) per push or pop', space:'O(n)', ops:'Pops', opk:'pop',
  cost:'heappush and heappop each walk one path of the heap: O(log n). Keeping a sorted list instead would cost O(n) per arrival to find the place and shift the rest.',
  inputs:[{k:'ops', label:'Events (a number = a patient with that urgency, - = see the next one)', type:'str', def:'3 1 - 2 1 3 - - -', max:44, re:HP_RE, reMsg:'use numbers 0 to 99 and -, separated by spaces'}],
  check:I=>{ const e = hpOpsCheck(I); if(e) return e.replace('the heap is empty', 'nobody is waiting'); return lxTokens(I.ops).filter(x=> x!=='-').length > 26 ? 'Events: at most 26 patients (A to Z).' : ''; },
  rand:()=>({ops: hpOpsRand().split(' ').map(x=> x==='-' ? x : String(1 + (+x % 4))).join(' ')}),
  src:`
import heapq

def triage(events):
    pq = []                        #@init
    served = []
    arrived = 0
    for e in events:
        if e == "-":               #@ev
            urgency, _, name = heapq.heappop(pq)   #@pop
            served.append(name)
        else:
            name = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[arrived]
            heapq.heappush(pq, (e, arrived, name))   #@push
            arrived += 1
    return served                  #@ret

print(triage([3, 1, "-", 2, 1, 3, "-", "-", "-"]))   #@call`,
  call: I=> `print(triage([${lxTokens(I.ops).map(x=> x==='-' ? '"-"' : x).join(', ')}]))`,
  java:`
import java.util.*;

public class Main {
    ${jStrList}

    static List<String> triage(String[] events) {
        PriorityQueue<Object[]> pq = new PriorityQueue<>((a, b) -> (int) a[0] != (int) b[0] ? (int) a[0] - (int) b[0] : (int) a[1] - (int) b[1]);   //@init
        List<String> served = new ArrayList<>();
        int arrived = 0;
        for (String e : events) {
            if (e.equals("-")) {                      //@ev
                Object[] p = pq.poll();               //@pop
                served.add((String) p[2]);
            } else {
                String name = String.valueOf("ABCDEFGHIJKLMNOPQRSTUVWXYZ".charAt(arrived));
                pq.add(new Object[]{Integer.parseInt(e), arrived, name});   //@push
                arrived++;
            }
        }
        return served;                                //@ret
    }

    public static void main(String[] args) {
        System.out.println(show(triage(new String[]{"3", "1", "-", "2", "1", "3", "-", "-", "-"})));   //@call
    }
}`,
  jcall: I=> `System.out.println(show(triage(new String[]{${lxTokens(I.ops).map(x=> `"${x}"`).join(', ')}})));`,
  pseudo:`
function triage(events)
    pq ← empty priority queue                 #@init
    for each event
        if it is "see the next one"          #@ev
            take the smallest (urgency, arrival) out of pq    #@pop
        else
            add (urgency, arrival number, name) to pq         #@push
    return the names in the order seen       #@ret

print triage(events)                         #@call`,
  trace(I, T){
    const ev = lxTokens(I.ops), pq = [], served = []; let k = -1, arrived = 0, fly = null, fresh = null, hit = null;
    const V = (x={})=> Object.assign({ev, k, pq:pq.map(z=> ({v:z.v, t:z.t, id:z.id})), served:served.map(z=> Object.assign({}, z)), fly, fresh, hit}, x);
    const vars = ()=> ({pq:'[' + pq.map(z=> `(${z.k[0]}, ${z.k[1]}, '${z.name}')`).join(', ') + ']', served:pyStrList(served.map(z=> z.name))});
    T.s('init', 'The waiting room is empty. Lower urgency numbers are seen first.', vars(), V());
    ev.forEach((e, q)=>{
      k = q; fly = null; fresh = null; hit = null;
      T.s('ev', e==='-' ? 'A doctor is free: see the next patient.' : `A patient arrives with urgency ${e}.`, vars(), V());
      if(e==='-'){
        hit = pq[0].id;
        T.s('ev', `The front of the heap is always the most urgent: ${pq[0].name} (urgency ${pq[0].k[0]}${pq.some(z=> z!==pq[0] && z.k[0]===pq[0].k[0]) ? ', and arrived before the others with the same urgency' : ''}).`, vars(), V());
        const p = hqPop(pq, hqLt); T.op('pop'); served.push({name:p.name, id:p.id}); hit = null;
        fly = [{from:'hp' + p.id, to:'o' + p.id, text:p.name}];
        T.s('pop', `${p.name} is seen. heappop moved the last patient to the front and let them sink, so the next most urgent is at the front again.`, vars(), V({fresh2:true}));
      } else {
        const name = PQ_NAMES[arrived], it = {k:[+e, arrived], name, id:'p' + arrived, v:`${name}${e}`, t:`${name}·${e}`};
        hqPush(pq, it, hqLt); T.op('push'); fresh = it.id; arrived++;
        fly = [{from:'e' + q, to:'hp' + it.id, text:it.t}];
        T.s('push', `${name} joins with urgency ${e}. heappush adds them at the bottom and lets them rise past anyone less urgent.`, vars(), V());
      }
    });
    k = ev.length;
    const res = pyStrList(served.map(z=> z.name));
    T.s('ret', 'Every free doctor took the most urgent patient waiting at that moment.', vars(), V());
    T.s('call', `print shows <b>${esc(res)}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const cls = {}; s.pq.forEach((z, i)=>{ if(z.id===s.hit) cls[i] = 'hit'; if(z.id===s.fresh) cls[i] = 'new'; });
    const tape = `<div class="al-cells" style="--n:${s.ev.length}">${s.ev.map((e, q)=> `<div class="al-cell${q < s.k ? ' seen' : q===s.k ? ' cur' : ''}" data-k="e${q}"><span class="al-v" style="font-size:12px">${e==='-' ? 'see' : esc(e)}</span><span class="al-i"></span><span class="al-p">${q===s.k ? '<i>now</i>' : ''}</span></div>`).join('')}</div>`;
    return `<div class="lx-wrap">${tape}${hpScene(s.pq, {cls, w:54, topName:'next', empty:'nobody is waiting', label:'Waiting patients as a heap (name·urgency)'})}${lxOut('Seen, in order', s.served.map(z=> z.name), {fresh:s.fresh2, keys:s.served.map(z=> 'o' + z.id)})}${scFly(s.fly)}</div>`;
  },
  gen:hpOpsGen,
  count:I=>{ const t = lxTokens(I.ops), pops = t.filter(x=> x==='-').length, push = t.length - pops; const r = {}; if(push) r.push = push; if(pops) r.pop = pops; return r; },
});

/* ---------- Top-K: a small min heap of the best k so far ---------- */
alDef({ id:'top-k', group:'Heaps', title:'Top K largest with a small heap',
  blurb:'Keep only the k largest values seen so far, in a min heap. Its top is the weakest of them: a new value gets in only if it beats that top.',
  time:'O(n log k)', space:'O(k)', ops:'Comparisons', opk:'cmp',
  cost:'Each of the n values is either pushed (while the heap is not full) or compared with the top once, and maybe swapped in: every heap change costs log₂ k. Total O(n log k), with only k values kept. Sorting everything would be O(n log n) and keep all n.',
  inputs:[HP_IN('4, 1, 7, 3, 8, 5, 9, 2, 6'), {k:'k', label:'k', type:'int', def:3, lo:1, hi:6}],
  check:I=> I.k > I.nums.length ? `k: at most ${I.nums.length}, the number of values.` : '',
  rand:()=>({nums: alRint(8 + Math.floor(Math.random()*4), 1, 60).join(', '), k: 2 + Math.floor(Math.random()*3)}),
  src:`
import heapq

def top_k(nums, k):
    heap = []                      #@init
    for x in nums:
        if len(heap) < k:          #@check
            heapq.heappush(heap, x)    #@push
        elif x > heap[0]:          #@cmp
            heapq.heapreplace(heap, x)   #@swap
    return sorted(heap, reverse=True)   #@ret

print(top_k([4, 1, 7, 3, 8, 5, 9, 2, 6], 3))   #@call`,
  call: I=> `print(top_k(${pyList(I.nums)}, ${I.k}))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> topK(int[] nums, int k) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();   //@init
        for (int x : nums) {
            if (heap.size() < k) {                    //@check
                heap.add(x);                          //@push
            } else if (x > heap.peek()) {             //@cmp
                heap.poll(); heap.add(x);             //@swap
            }
        }
        List<Integer> out = new ArrayList<>(heap);
        out.sort(Collections.reverseOrder());
        return out;                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(topK(new int[]{4, 1, 7, 3, 8, 5, 9, 2, 6}, 3));   //@call
    }
}`,
  jcall: I=> `System.out.println(topK(${jArr(I.nums)}, ${I.k}));`,
  pseudo:`
function top_k(nums, k)
    heap ← empty min heap                    #@init
    for each x in nums
        if the heap holds fewer than k       #@check
            push x                           #@push
        else if x > the heap's smallest      #@cmp
            replace the smallest with x      #@swap
    return the heap, largest first           #@ret

print top_k(nums, k)                         #@call`,
  trace(I, T){
    const h = [], lt = (a, b)=> a.v < b.v; let at = null, fly = null, fresh = null, out = null, beat = null;
    const V = (x={})=> Object.assign({nums:I.nums, k:I.k, at, h:h.map(z=> Object.assign({}, z)), fly, fresh, out, beat}, x);
    const vars = ()=> ({x: at==null ? '—' : I.nums[at], heap:pyList(h.map(z=> z.v))});
    T.s('init', `Keep the ${I.k} largest so far in a min heap: its top is the smallest of them, the one to beat.`, vars(), V());
    I.nums.forEach((x, q)=>{
      at = q; fly = null; fresh = null; beat = null;
      T.s('check', h.length < I.k ? `${x}: the heap has room (${h.length} of ${I.k}).` : `${x}: the heap is full.`, vars(), V());
      if(h.length < I.k){ hqPush(h, {v:x, id:q}, lt); T.op('push'); fresh = q; fly = [{from:'n' + q, to:'hp' + q, text:String(x)}];
        T.s('push', `Push ${x}. The smallest of the kept values rises to the top.`, vars(), V()); return; }
      T.op('cmp'); beat = x > h[0].v;
      T.s('cmp', beat ? `${x} beats the weakest kept value, ${h[0].v}.` : `${x} does not beat ${h[0].v}, the weakest kept value: skip it.`, vars(), V());
      if(beat){ const gone = h[0].v; hqReplace(h, {v:x, id:q}, lt); T.op('push'); fresh = q; fly = [{from:'n' + q, to:'hp' + q, text:String(x)}];
        T.s('swap', `${gone} is dropped; ${x} takes its place and sinks to where it belongs.`, vars(), V()); }
    });
    at = null; beat = null; fresh = null;
    out = [...h].sort((a, b)=> b.v - a.v);
    const res = pyList(out.map(z=> z.v));
    T.s('ret', `Sort the ${h.length} kept values, largest first.`, vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const ccls = {}, cptr = {};
    s.nums.forEach((_, q)=>{ if(s.at==null || q < s.at) ccls[q] = s.h.some(z=> z.id===q) ? 'found' : 'dim'; });
    if(s.at!=null){ ccls[s.at] = 'cur'; cptr[s.at] = ['x']; }
    const cls = {}; s.h.forEach((z, i)=>{ if(z.id===s.fresh) cls[i] = 'new'; });
    if(s.beat===false && s.h.length) cls[0] = 'val';
    const row = `<div class="al-cells" style="--n:${s.nums.length}">${s.nums.map((v, q)=> { return `<div class="al-cell ${ccls[q] || ''}" data-k="n${q}"><span class="al-v">${v}</span><span class="al-i">${q}</span><span class="al-p">${(cptr[q] || []).map(p=> `<i>${p}</i>`).join('')}</span></div>`; }).join('')}</div>`;
    return `<div class="lx-wrap">${row}${hpScene(s.h, {cls, topName:'to beat', label:`Min heap of the ${s.k} largest so far`})}${s.out ? lxOut('Answer', s.out.map(z=> z.v), {fresh:true}) : ''}${scFly(s.fly)}</div>`;
  },
  gen:(n, kind)=> ({nums: kind==='worst' ? dsRange(n) : kind==='best' ? dsRange(n).map(i=> n - i) : alRint(n, 0, 999), k: Math.max(1, Math.min(n, 5))}),
  count:I=>{ const h = []; let cmp = 0, push = 0; I.nums.forEach(x=>{ if(h.length < I.k){ h.push(x); h.sort((a, b)=> a - b); push++; return; } cmp++; if(x > h[0]){ h[0] = x; h.sort((a, b)=> a - b); push++; } });
    const r = {}; if(cmp) r.cmp = cmp; if(push) r.push = push; return r; },
});

/* ---------- K-way merging ---------- */
export const KM_RE = /^\s*\d{1,2}(\s*,\s*\d{1,2}){0,4}(\s*\|\s*\d{1,2}(\s*,\s*\d{1,2}){0,4}){1,3}\s*$/;
export const kmLists = s => String(s).split('|').map(p=> p.split(',').map(x=> +x.trim()));
alDef({ id:'k-merge', group:'Heaps', title:'Merge K sorted lists',
  blurb:'Put the front value of every list in a small heap. Take the smallest out, and replace it with the next value from the same list. The heap never holds more than one value per list.',
  time:'O(N log k)', space:'O(k)', ops:'Pops', opk:'pop',
  cost:'Each of the N values in all lists is pushed once and popped once, and the heap holds at most k entries (one per list): O(N log k). Merging the lists two at a time instead re-copies values again and again.',
  inputs:[{k:'lists', label:'Sorted lists (commas inside a list, | between lists)', type:'str', def:'1, 4, 7 | 2, 5, 8 | 3, 6, 9', max:80, re:KM_RE, reMsg:'use 2 to 4 lists of up to 5 numbers (0 to 99), like 1, 4 | 2, 3'}],
  check:I=> kmLists(I.lists).every(l=> l.every((v, j)=> !j || l[j - 1] <= v)) ? '' : 'Lists: each list must be in order, smallest first.',
  rand:()=>{ const k = 2 + Math.floor(Math.random()*3); return {lists: dsRange(k).map(()=> alSortedUniq(2 + Math.floor(Math.random()*3), 1, 60).join(', ')).join(' | ')}; },
  src:`
import heapq

def merge(lists):
    heap = []                      #@init
    for i, lst in enumerate(lists):
        heapq.heappush(heap, (lst[0], i, 0))   #@seed
    out = []
    while heap:                    #@loop
        val, i, j = heapq.heappop(heap)   #@pop
        out.append(val)
        if j + 1 < len(lists[i]):  #@next
            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))   #@push
    return out                     #@ret

print(merge([[1, 4, 7], [2, 5, 8], [3, 6, 9]]))   #@call`,
  call: I=> `print(merge([${kmLists(I.lists).map(pyList).join(', ')}]))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> merge(int[][] lists) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);   //@init
        for (int i = 0; i < lists.length; i++) {
            heap.add(new int[]{lists[i][0], i, 0});   //@seed
        }
        List<Integer> out = new ArrayList<>();
        while (!heap.isEmpty()) {                     //@loop
            int[] t = heap.poll();                    //@pop
            out.add(t[0]);
            int i = t[1], j = t[2];
            if (j + 1 < lists[i].length) {            //@next
                heap.add(new int[]{lists[i][j + 1], i, j + 1});   //@push
            }
        }
        return out;                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(merge(new int[][]{{1, 4, 7}, {2, 5, 8}, {3, 6, 9}}));   //@call
    }
}`,
  jcall: I=> `System.out.println(merge(new int[][]{${kmLists(I.lists).map(l=> '{' + l.join(', ') + '}').join(', ')}}));`,
  pseudo:`
function merge(lists)
    heap ← empty min heap                    #@init
    push (first value, list number, 0) for every list    #@seed
    while the heap is not empty              #@loop
        take the smallest (val, i, j) out, add val to out    #@pop
        if list i has a value after j        #@next
            push that next value             #@push
    return out                               #@ret

print merge(lists)                           #@call`,
  trace(I, T){
    const L = kmLists(I.lists), heap = [], out = [], taken = L.map(()=> 0), lt = hqLt; let cur = null, fly = null;
    const V = (x={})=> Object.assign({L, taken:[...taken], heap:heap.map(z=> ({v:z.k[0], id:z.id})), out:out.map(z=> Object.assign({}, z)), cur, fly}, x);
    const vars = ()=> ({heap:'[' + heap.map(z=> `(${z.k.join(', ')})`).join(', ') + ']', out:pyList(out.map(z=> z.v))});
    T.s('init', `${L.length} sorted lists. The smallest value overall must be one of their front values.`, vars(), V());
    L.forEach((l, i)=>{ hqPush(heap, {k:[l[0], i, 0], id:`m${i}_0`}, lt); taken[i] = 1; T.op('push');
      fly = [{from:`m${i}_0`, to:`hp m${i}_0`.replace(' ', ''), text:String(l[0])}];
      T.s('seed', `List ${i}'s front value, ${l[0]}, goes into the heap.`, vars(), V()); fly = null; });
    while(heap.length){
      T.s('loop', `The heap holds ${heap.length} value${heap.length > 1 ? 's' : ''}, at most one from each list.`, vars(), V());
      const t = hqPop(heap, lt); T.op('pop'); const [val, i, j] = t.k; out.push({v:val, id:t.id}); cur = i;
      fly = [{from:'hp' + t.id, to:'o' + t.id, text:String(val)}];
      T.s('pop', `The smallest is ${val}, from list ${i}. It goes to the output.`, vars(), V({fresh:true}));
      fly = null;
      T.s('next', j + 1 < L[i].length ? `List ${i} has more: its next value is ${L[i][j + 1]}.` : `List ${i} is used up.`, vars(), V());
      if(j + 1 < L[i].length){ hqPush(heap, {k:[L[i][j + 1], i, j + 1], id:`m${i}_${j + 1}`}, lt); taken[i] = j + 2; T.op('push');
        fly = [{from:`m${i}_${j + 1}`, to:`hpm${i}_${j + 1}`, text:String(L[i][j + 1])}];
        T.s('push', `${L[i][j + 1]} replaces it in the heap.`, vars(), V()); fly = null; }
      cur = null;
    }
    const res = pyList(out.map(z=> z.v));
    T.s('ret', 'The heap is empty: every value has been taken, smallest first.', vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const rows = s.L.map((l, i)=> { const rest = l.map((v, j)=> ({v, j})).filter(o=> o.j >= s.taken[i]);
      return `<p class="lx-out"><span class="lx-oh">list ${i}</span>${rest.length ? rest.map(o=> `<b data-k="m${i}_${o.j}">${o.v}</b>`).join('') : '<em>used up</em>'}</p>`; }).join('');
    return `<div class="lx-wrap">${rows}${hpScene(s.heap, {topName:'smallest', label:'Min heap: one front value per list', empty:'the heap is empty'})}${lxOut('Merged', s.out.map(z=> z.v), {fresh:s.fresh, keys:s.out.map(z=> 'o' + z.id)})}${scFly(s.fly)}</div>`;
  },
  gen:n=>{ const k = Math.max(2, Math.min(8, Math.round(Math.sqrt(n)))), L = dsRange(k).map(()=> []); for(let x = 0; x < n; x++) L[x % k].push(x); return {lists: L.map(l=> l.join(', ')).join(' | ')}; },
  count:I=>{ const N = kmLists(I.lists).reduce((a, l)=> a + l.length, 0); return {push:N, pop:N}; },
});

/* ---------- Running median with two heaps ---------- */
alDef({ id:'running-median', group:'Heaps', title:'Running median with two heaps',
  blurb:'Split the numbers seen so far into a low half and a high half. The low half is a max heap, the high half a min heap, so the middle values sit on their two tops.',
  time:'O(log n) per number', space:'O(n)', ops:'Pushes', opk:'push',
  cost:'Each new number causes at most three pushes and two pops, each O(log n). Reading the median is O(1): it is one or two tops. Sorting all numbers after every arrival would be O(n log n) each time.',
  inputs:[HP_IN('5, 15, 1, 3, 8, 7, 9', 'Numbers, arriving one by one')],
  rand:()=>({nums: alRint(6 + Math.floor(Math.random()*4), 1, 60).join(', ')}),
  src:`
import heapq

def medians(nums):
    low, high = [], []             #@init
    out = []
    for x in nums:
        heapq.heappush(low, -x)    #@add
        heapq.heappush(high, -heapq.heappop(low))   #@move
        if len(high) > len(low):   #@fix
            heapq.heappush(low, -heapq.heappop(high))   #@back
        if len(low) > len(high):   #@mid
            out.append(float(-low[0]))
        else:
            out.append((-low[0] + high[0]) / 2)
    return out                     #@ret

print(medians([5, 15, 1, 3, 8, 7, 9]))   #@call`,
  call: I=> `print(medians(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static List<Double> medians(int[] nums) {
        PriorityQueue<Integer> low = new PriorityQueue<>(Collections.reverseOrder());   //@init
        PriorityQueue<Integer> high = new PriorityQueue<>();
        List<Double> out = new ArrayList<>();
        for (int x : nums) {
            low.add(x);                               //@add
            high.add(low.poll());                     //@move
            if (high.size() > low.size()) {           //@fix
                low.add(high.poll());                 //@back
            }
            if (low.size() > high.size()) {           //@mid
                out.add((double) low.peek());
            } else {
                out.add((low.peek() + high.peek()) / 2.0);
            }
        }
        return out;                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(medians(new int[]{5, 15, 1, 3, 8, 7, 9}));   //@call
    }
}`,
  jcall: I=> `System.out.println(medians(${jArr(I.nums)}));`,
  pseudo:`
function medians(nums)
    low ← max heap, high ← min heap          #@init
    for each x
        add x to low                         #@add
        move low's largest to high           #@move
        if high is bigger than low           #@fix
            move high's smallest back to low #@back
        median ← low's top, or the average of both tops    #@mid
    return the medians                       #@ret

print medians(nums)                          #@call`,
  trace(I, T){
    const low = [], high = [], out = [], lt = (a, b)=> a.k < b.k; let fly = null, at = null;
    const show = (h, neg)=> h.map(z=> ({v: neg ? -z.k : z.k, id:z.id}));
    const V = (x={})=> Object.assign({nums:I.nums, at, low:show(low, true), high:show(high, false), out:[...out], fly}, x);
    const fmt = v => Number.isInteger(v) ? v.toFixed(1) : String(v);
    const vars = ()=> ({low:pyList(low.map(z=> -z.k)), high:pyList(high.map(z=> z.k))});
    T.s('init', 'Two empty heaps. low will hold the smaller half (largest on top); high the bigger half (smallest on top).', vars(), V());
    I.nums.forEach((x, q)=>{
      at = q;
      hqPush(low, {k:-x, id:'x' + q}, lt); T.op('push');
      fly = [{from:'n' + q, to:'hpx' + q, text:String(x)}];
      T.s('add', `${x} arrives and goes into the low half first.`, vars(), V());
      const m = hqPop(low, lt); hqPush(high, {k:-m.k, id:m.id}, lt); T.op('push');
      fly = [{from:'hp' + m.id, to:'hp' + m.id, text:String(-m.k)}];
      T.s('move', `The largest of the low half, ${-m.k}, moves over to the high half. Now everything in low is ≤ everything in high.`, vars(), V());
      fly = null;
      T.s('fix', high.length > low.length ? `high now has more (${high.length} vs ${low.length}).` : `The halves are balanced (${low.length} and ${high.length}).`, vars(), V());
      if(high.length > low.length){ const b = hqPop(high, lt); hqPush(low, {k:-b.k, id:b.id}, lt); T.op('push');
        T.s('back', `Its smallest, ${b.k}, moves back to low, so low is never smaller than high.`, vars(), V()); }
      const med = low.length > high.length ? -low[0].k : (-low[0].k + high[0].k)/2; out.push(med);
      T.s('mid', low.length > high.length ? `An odd count (${q + 1}): the median is low's top, ${-low[0].k}.` : `An even count (${q + 1}): the median is the average of the two tops, (${-low[0].k} + ${high[0].k}) / 2 = ${fmt(med)}.`, vars(), V({fresh:true}));
    });
    at = null;
    const res = '[' + out.map(fmt).join(', ') + ']';
    T.s('ret', 'After every arrival the median was read straight off the tops.', vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const A = hpParts(s.low, {p:'l', topName:'largest of low'}), B = hpParts(s.high, {p:'r', x0:Math.max(A.W, 150) + 30, topName:'smallest of high'});
    const W = Math.max(A.W, 150) + 30 + B.W, H = Math.max(A.H, B.H, 120);
    const under = `<text class="lx-dl" x="${Math.max(A.W, 150)/2 + 60}" y="${H - 8}">low half (max heap)</text><text class="lx-dl" x="${Math.max(A.W, 150) + 30 + B.W/2 + 60}" y="${H - 8}">high half (min heap)</text>`;
    const row = `<div class="al-cells" style="--n:${s.nums.length}">${s.nums.map((v, q)=> `<div class="al-cell ${s.at==null || q < s.at ? 'seen' : q===s.at ? 'cur' : ''}" data-k="n${q}"><span class="al-v">${v}</span><span class="al-i">${q}</span><span class="al-p">${q===s.at ? '<i>x</i>' : ''}</span></div>`).join('')}</div>`;
    const fmt = v => Number.isInteger(v) ? v.toFixed(1) : String(v);
    return `<div class="lx-wrap">${row}${lxScene([...A.nodes, ...B.nodes], [...A.links, ...B.links], {w:W, h:H + 10, under, label:'Two heaps: the low half and the high half'})}${lxOut('Median after each number', s.out.map(fmt), {fresh:s.fresh})}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({nums: alRint(n, 0, 999)}),
  count:I=>{ const n = I.nums.length; let lo = 0, hi = 0, push = 0; for(let q = 0; q < n; q++){ push += 2; hi++; if(hi > lo){ push++; hi--; lo++; } } return {push}; },
});
