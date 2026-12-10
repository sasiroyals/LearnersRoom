/* 26c-a-backtrack.js: backtracking. The scene is the tree of decisions itself: every call the program makes adds a
   node, so the tree grows as the run explores, the nodes slide over to make room, the path of calls still open is
   outlined, finished branches fade, answers turn green and dead ends are struck out. */

/* ---------- the decision tree ---------- */
/* ns: [{id, p, t, res:'hit'|'gone'|'', el, ec}] in the order the calls happened. Leaves get x in that order and a parent
   sits over its children, so a new leaf only ever pushes later nodes to the right. */
import { esc } from './00-core.js';
import { alAdd, alCells, scChip, scFly } from './20k-scenes.js';
import { alDef, alRint, pyList } from './21-algo.js';
import { dsRange, jArr } from './26-dsa-code.js';
import { lxOut, lxScene, lxTray } from './26c-0-kit.js';
import { grDistinct } from './26c-9-greedy.js';
export function btLay(ns){
  const kids = {}; ns.forEach(n=>{ if(n.p!=null) (kids[n.p] = kids[n.p] || []).push(n.id); });
  const pos = {}; let leaf = 0, deep = 0;
  const walk = (id, d)=>{ deep = Math.max(deep, d); const ks = kids[id] || [];
    if(!ks.length){ pos[id] = [leaf++, d]; return; }
    ks.forEach(k=> walk(k, d + 1)); pos[id] = [(pos[ks[0]][0] + pos[ks[ks.length - 1]][0])/2, d]; };
  if(ns.length) walk(ns[0].id, 0);
  return {pos, leaves:leaf, deep};
}
export function btScene(s, o={}){
  if(!s.ns.length) return '<p class="lx-note">no calls yet</p>';
  const L = btLay(s.ns), GX = o.gx || 58, GY = o.gy || 74, X0 = 40, Y0 = 30, open = new Set(s.path || []);
  const wOf = t => Math.max(38, 14 + 8.6*String(t).length);
  const nodes = s.ns.map(n=> ({id:'t' + n.id, k:'t' + n.id, kind:'box', x:X0 + L.pos[n.id][0]*GX, y:Y0 + L.pos[n.id][1]*GY, w:wOf(n.t), h:32, t:n.t,
    cls:'bt ' + (n.res || '') + (open.has(n.id) ? ' path' : n.res ? '' : ' seen') + (n.id===s.cur ? ' cur' : '')}));
  const links = s.ns.filter(n=> n.p!=null).map(n=> ({a:'t' + n.p, b:'t' + n.id, cls:'u ' + (n.ec || '') + (open.has(n.id) ? ' on' : ''), label:n.el || ''}));
  return lxScene(nodes, links, {w:X0*2 + Math.max(0, L.leaves - 1)*GX, h:Y0*2 + L.deep*GY, label:o.label || 'Tree of decisions', key:o.key, scale:o.scale || .8});
}
export const BT_KEY = [['cur', 'this call'], ['box', 'answer found'], ['gone', 'dead end']], BT_KEY2 = BT_KEY.slice(0, 2);
export const btNode = (ns, p, t, el, ec)=>{ const n = {id:ns.length, p, t, res:'', el:el || '', ec:ec || ''}; ns.push(n); return n; };
export const btSnap = ns => ns.map(n=> Object.assign({}, n));
export const pyNested = a => '[' + a.map(x=> pyList(x)).join(', ') + ']';
export const btSet = a => a.length ? a.join(',') : '∅';

/* ---------- 1. Subsets: take it or leave it ---------- */
alDef({ id:'subsets', group:'Backtracking', title:'All subsets: take it or leave it',
  blurb:'For each number, branch twice: once with it in, once without. Every path to the bottom is one subset.',
  time:'O(n · 2ⁿ)', space:'O(n)', ops:'Function calls', opk:'call',
  cost:'Each number doubles the number of paths: 2ⁿ leaves and 2ⁿ⁺¹ − 1 calls in all. Copying each subset adds up to n more work per leaf: O(n · 2ⁿ).',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'1, 2, 3', min:1, max:4, lo:0, hi:9}],
  rand:()=> ({nums:alRint(2 + Math.floor(Math.random()*2), 1, 9).join(', ')}),
  src:`
def subsets(nums):
    out = []                            #@init
    pick = []

    def go(i):
        if i == len(nums):              #@leaf
            out.append(pick[:])         #@save
            return
        pick.append(nums[i])            #@take
        go(i + 1)
        pick.pop()                      #@undo
        go(i + 1)

    go(0)
    return out                          #@ret

print(subsets([1, 2, 3]))               #@call`,
  call: I=> `print(subsets(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static List<List<Integer>> out;
    static List<Integer> pick;

    static void go(int[] nums, int i) {
        if (i == nums.length) {                 //@leaf
            out.add(new ArrayList<>(pick));     //@save
            return;
        }
        pick.add(nums[i]);                      //@take
        go(nums, i + 1);
        pick.remove(pick.size() - 1);           //@undo
        go(nums, i + 1);
    }

    static List<List<Integer>> subsets(int[] nums) {
        out = new ArrayList<>(); pick = new ArrayList<>();   //@init
        go(nums, 0);
        return out;                             //@ret
    }

    public static void main(String[] args) {
        System.out.println(subsets(new int[]{1, 2, 3}));   //@call
    }
}`,
  jcall: I=> `System.out.println(subsets(${jArr(I.nums)}));`,
  pseudo:`
function subsets(nums)
    out ← empty, pick ← empty                #@init
    function go(i)
        if every number is decided           #@leaf
            save a copy of pick              #@save
        take nums[i]: go(i + 1)              #@take
        leave it out: undo, go(i + 1)        #@undo
    go(0)
    return out                               #@ret

print subsets(nums)                          #@call`,
  trace(I, T){
    const nums = I.nums, n = nums.length, out = [], pick = [], ns = [], path = []; let cur = null, fly = null;
    const V = (x={})=> Object.assign({ns:btSnap(ns), path:[...path], cur, pick:[...pick], out:out.map(a=> [...a]), fly}, x);
    const vars = i => ({i, pick:pyList(pick), out:out.length + ' saved'});
    T.s('init', 'Nothing chosen yet. For each number we will try two ways: with it, and without it.', vars(0), V());
    const go = (i, el, ec)=>{
      T.op('call');
      const me = btNode(ns, path.length ? path[path.length - 1] : null, btSet(pick), el, ec); path.push(me.id); cur = me.id;
      T.s('leaf', i===n ? `Every number is decided. {${pick.join(', ')}} is one subset.` : `Decide about ${nums[i]}.`, vars(i), V());
      if(i===n){ out.push([...pick]); me.res = 'hit';
        fly = [{from:'t' + me.id, to:'o' + (out.length - 1), text:btSet(pick)}];
        T.s('save', `Save a copy: ${out.length} subset${out.length > 1 ? 's' : ''} so far.`, vars(i), V()); fly = null;
        path.pop(); cur = path[path.length - 1]; return; }
      pick.push(nums[i]);
      T.s('take', `Take ${nums[i]} and go on to the next number.`, vars(i), V());
      go(i + 1, '+' + nums[i]);
      pick.pop(); cur = me.id;
      T.s('undo', `Back at this choice. Put ${nums[i]} back and try the other way: without it.`, vars(i), V());
      go(i + 1, '', 'p');
      path.pop(); cur = path[path.length - 1];
    };
    go(0);
    cur = null;
    T.s('ret', `All ${out.length} subsets found: one for each path from the top to the bottom.`, vars(n), V());
    T.s('call', `print shows <b>${esc(pyNested(out))}</b>.`, vars(n), V());
    return pyNested(out);
  },
  view(s){
    return `<div class="lx-wrap"><p class="lx-note">picked now: <b>{${s.pick.join(', ')}}</b> · solid line = take it, dotted = leave it out</p>${btScene(s, {key:BT_KEY2})}` +
      `${lxOut('subsets', s.out.map(btSet), {keys:s.out.map((_, i)=> 'o' + i), fresh:!!s.fly})}${scFly(s.fly)}</div>`;
  },
  maxN:20,
  gen:n=> ({nums:dsRange(n)}),
  count:I=> ({call:2**(I.nums.length + 1) - 1}),
});

/* ---------- 2. Permutations: pick any unused number next ---------- */
export function permCount(n){ let call = 0, cmp = 0; const used = Array(n).fill(false); let len = 0;
  const go = ()=>{ call++; if(len===n) return; for(let i = 0; i < n; i++){ cmp++; if(!used[i]){ used[i] = true; len++; go(); len--; used[i] = false; } } }; go(); return {call, cmp}; }
alDef({ id:'permutations', group:'Backtracking', title:'All orders: permutations',
  blurb:'Fill the positions one at a time with any number not used yet, then undo and try the next one.',
  time:'O(n · n!)', space:'O(n)', ops:'Function calls', opk:'call',
  cost:'n choices for the first spot, n − 1 for the second, …: n! complete orders. Counting the partial ones too, the calls are n!/n! + n!/(n − 1)! + … + n!/0!, about e · n!.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'1, 2, 3', min:1, max:4, lo:0, hi:9}],
  rand:()=> ({nums:alRint(3, 1, 9).join(', ')}),
  src:`
def permutations(nums):
    out = []                                #@init
    pick = []
    used = [False] * len(nums)

    def go():
        if len(pick) == len(nums):          #@leaf
            out.append(pick[:])             #@save
            return
        for i in range(len(nums)):
            if not used[i]:                 #@check
                used[i] = True              #@take
                pick.append(nums[i])
                go()
                pick.pop()                  #@undo
                used[i] = False

    go()
    return out                              #@ret

print(permutations([1, 2, 3]))              #@call`,
  call: I=> `print(permutations(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static List<List<Integer>> out;
    static List<Integer> pick;
    static boolean[] used;

    static void go(int[] nums) {
        if (pick.size() == nums.length) {       //@leaf
            out.add(new ArrayList<>(pick));     //@save
            return;
        }
        for (int i = 0; i < nums.length; i++) {
            if (!used[i]) {                     //@check
                used[i] = true;                 //@take
                pick.add(nums[i]);
                go(nums);
                pick.remove(pick.size() - 1);   //@undo
                used[i] = false;
            }
        }
    }

    static List<List<Integer>> permutations(int[] nums) {
        out = new ArrayList<>(); pick = new ArrayList<>(); used = new boolean[nums.length];   //@init
        go(nums);
        return out;                             //@ret
    }

    public static void main(String[] args) {
        System.out.println(permutations(new int[]{1, 2, 3}));   //@call
    }
}`,
  jcall: I=> `System.out.println(permutations(${jArr(I.nums)}));`,
  pseudo:`
function permutations(nums)
    out ← empty, pick ← empty, nothing used   #@init
    function go()
        if every spot is filled               #@leaf
            save a copy of pick               #@save
        for each position i
            if nums[i] is not used yet        #@check
                use it, go()                  #@take
                give it back                  #@undo
    go()
    return out                                #@ret

print permutations(nums)                      #@call`,
  trace(I, T){
    const nums = I.nums, n = nums.length, out = [], pick = [], used = Array(n).fill(false), ns = [], path = []; let cur = null, fly = null, at = null;
    const V = (x={})=> Object.assign({nums, used:[...used], at, ns:btSnap(ns), path:[...path], cur, pick:[...pick], out:out.map(a=> [...a]), fly}, x);
    const vars = ()=> ({pick:pyList(pick), used:'[' + used.map(u=> u ? 'True' : 'False').join(', ') + ']'});
    T.s('init', 'Nothing placed yet. Each level of the tree fills one more spot.', vars(), V());
    const go = (label)=>{
      T.op('call'); const me = btNode(ns, path.length ? path[path.length - 1] : null, label); path.push(me.id); cur = me.id; at = null;
      T.s('leaf', pick.length===n ? `All ${n} spots filled: ${pick.join(' ')} is one order.` : `Spot ${pick.length + 1}: which number goes here?`, vars(), V());
      if(pick.length===n){ out.push([...pick]); me.res = 'hit';
        fly = [{from:'t' + me.id, to:'o' + (out.length - 1), text:pick.join(' ')}];
        T.s('save', `Save it: ${out.length} order${out.length > 1 ? 's' : ''} so far.`, vars(), V()); fly = null; path.pop(); cur = path[path.length - 1]; return; }
      for(let i = 0; i < n; i++){
        at = i; T.op('cmp');
        T.s('check', used[i] ? `${nums[i]} (position ${i}) is already in use on this path.` : `${nums[i]} (position ${i}) is free.`, vars(), V());
        if(used[i]) continue;
        used[i] = true; pick.push(nums[i]);
        T.s('take', `Put ${nums[i]} in spot ${pick.length}.`, vars(), V());
        go(String(nums[i]));
        pick.pop(); used[i] = false; cur = me.id; at = i;
        T.s('undo', `Back here: take ${nums[i]} out again so the next number can have this spot.`, vars(), V());
      }
      path.pop(); cur = path[path.length - 1]; at = null;
    };
    go('start');
    cur = null;
    T.s('ret', `${out.length} orders in all.`, vars(), V());
    T.s('call', `print shows <b>${esc(pyNested(out))}</b>.`, vars(), V());
    return pyNested(out);
  },
  view(s){
    const cls = {}; s.used.forEach((u, i)=>{ if(u) cls[i] = 'dim'; }); if(s.at!=null) alAdd(cls, s.at, 'cur');
    return `<div class="lx-wrap">${lxTray('Numbers (greyed = used on this path)', s.nums, {cls, small:1})}${btScene(s, {gx:50, key:BT_KEY})}` +
      `${lxOut('orders', s.out.map(a=> a.join(' ')), {keys:s.out.map((_, i)=> 'o' + i), fresh:!!s.fly})}${scFly(s.fly)}</div>`;
  },
  maxN:8,
  gen:n=> ({nums:dsRange(n)}),
  count:I=> permCount(I.nums.length),
});

/* ---------- 3. Combinations: choose k, never go backwards ---------- */
export function combCount(n, k){ let call = 0, len = 0; const go = s=>{ call++; if(len===k) return; for(let x = s; x <= n; x++){ len++; go(x + 1); len--; } }; go(1); return {call}; }
alDef({ id:'combinations', group:'Backtracking', title:'Choose k of n: combinations',
  blurb:'Pick k numbers from 1 to n where order does not matter, by only ever picking numbers bigger than the last one.',
  time:'O(k · C(n, k))', space:'O(k)', ops:'Function calls', opk:'call',
  cost:'There are C(n, k) = n! / (k! (n − k)!) answers, each copied in k steps. The calls that run out of numbers before reaching k are the dead ends drawn struck out.',
  inputs:[{k:'n', label:'n (numbers 1 to n)', type:'int', def:'4', lo:1, hi:5}, {k:'k', label:'k (how many to pick)', type:'int', def:'2', lo:1, hi:5}],
  check:I=> I.k > I.n ? 'k: pick at most n numbers.' : '',
  rand:()=>{ const n = 3 + Math.floor(Math.random()*3); return {n:String(n), k:String(1 + Math.floor(Math.random()*n))}; },
  src:`
def combine(n, k):
    out = []                                #@init
    pick = []

    def go(start):
        if len(pick) == k:                  #@leaf
            out.append(pick[:])             #@save
            return
        for x in range(start, n + 1):       #@loop
            pick.append(x)                  #@take
            go(x + 1)
            pick.pop()                      #@undo

    go(1)
    return out                              #@ret

print(combine(4, 2))                        #@call`,
  call: I=> `print(combine(${I.n}, ${I.k}))`,
  java:`
import java.util.*;

public class Main {
    static List<List<Integer>> out;
    static List<Integer> pick;

    static void go(int n, int k, int start) {
        if (pick.size() == k) {                 //@leaf
            out.add(new ArrayList<>(pick));     //@save
            return;
        }
        for (int x = start; x <= n; x++) {      //@loop
            pick.add(x);                        //@take
            go(n, k, x + 1);
            pick.remove(pick.size() - 1);       //@undo
        }
    }

    static List<List<Integer>> combine(int n, int k) {
        out = new ArrayList<>(); pick = new ArrayList<>();   //@init
        go(n, k, 1);
        return out;                             //@ret
    }

    public static void main(String[] args) {
        System.out.println(combine(4, 2));      //@call
    }
}`,
  jcall: I=> `System.out.println(combine(${I.n}, ${I.k}));`,
  pseudo:`
function combine(n, k)
    out ← empty, pick ← empty                #@init
    function go(start)
        if pick has k numbers                #@leaf
            save a copy of pick              #@save
        for x ← start to n                   #@loop
            pick x, go(x + 1)                #@take
            drop x                           #@undo
    go(1)
    return out                               #@ret

print combine(n, k)                          #@call`,
  trace(I, T){
    const {n, k} = I, out = [], pick = [], ns = [], path = []; let cur = null, fly = null;
    const V = (x={})=> Object.assign({ns:btSnap(ns), path:[...path], cur, pick:[...pick], out:out.map(a=> [...a]), fly, k}, x);
    const vars = s => ({start:s, pick:pyList(pick)});
    T.s('init', `Pick ${k} of the numbers 1 to ${n}. Each level of the tree adds one number.`, vars(1), V());
    const go = (s, label)=>{
      T.op('call'); const me = btNode(ns, path.length ? path[path.length - 1] : null, label); path.push(me.id); cur = me.id;
      T.s('leaf', pick.length===k ? `${k} numbers picked: {${pick.join(', ')}}.` : `${pick.length} picked. Next number must be ${s} or more.`, vars(s), V());
      if(pick.length===k){ out.push([...pick]); me.res = 'hit';
        fly = [{from:'t' + me.id, to:'o' + (out.length - 1), text:btSet(pick)}];
        T.s('save', `Save {${pick.join(', ')}}.`, vars(s), V()); fly = null; path.pop(); cur = path[path.length - 1]; return; }
      if(s > n){ me.res = 'gone'; }
      T.s('loop', s > n ? `No numbers left from ${s} to ${n}: a dead end. Only ${pick.length} of ${k} picked.` : `Try each number from ${s} to ${n} in this spot.`, vars(s), V());
      for(let x = s; x <= n; x++){
        pick.push(x);
        T.s('take', `Pick ${x}. Only numbers above ${x} can come after it, so no order is counted twice.`, vars(s), V());
        go(x + 1, String(x));
        pick.pop(); cur = me.id;
        T.s('undo', `Drop ${x} and try the next number here.`, vars(s), V());
      }
      path.pop(); cur = path[path.length - 1];
    };
    go(1, 'start');
    cur = null;
    T.s('ret', `${out.length} ways to choose ${k} of ${n}.`, vars(n + 1), V());
    T.s('call', `print shows <b>${esc(pyNested(out))}</b>.`, vars(n + 1), V());
    return pyNested(out);
  },
  view(s){
    return `<div class="lx-wrap"><p class="lx-note">picked: <b>{${s.pick.join(', ')}}</b> of ${s.k}</p>${btScene(s, {gx:50, key:BT_KEY})}` +
      `${lxOut('chosen', s.out.map(btSet), {keys:s.out.map((_, i)=> 'o' + i), fresh:!!s.fly})}${scFly(s.fly)}</div>`;
  },
  maxN:16,
  gen:n=> ({n, k:Math.max(1, Math.floor(n/2))}),
  count:I=> combCount(I.n, I.k),
});

/* ---------- 4. Combination sum: reuse allowed, cut when over ---------- */
export function csRun(cands, target){ let call = 0, cmp = 0; const go = (s, left)=>{ call++; if(left===0) return; for(let i = s; i < cands.length; i++){ cmp++; if(cands[i] <= left) go(i, left - cands[i]); } }; go(0, target); return {call, cmp}; }
alDef({ id:'combo-sum', group:'Backtracking', title:'Combination sum: reach a target',
  blurb:'Find every way to add numbers (each can be used again) up to a target. A branch stops as soon as a number is too big.',
  time:'O(k^(t/m)) in the worst case', space:'O(t/m)', ops:'Function calls', opk:'call',
  cost:'Each call branches over up to k candidates, and a path is at most t / m deep (t = target, m = smallest candidate). The "too big" check cuts most branches early; the counters show how many calls this input really needs.',
  inputs:[{k:'cands', label:'Candidates', type:'ints', def:'2, 3, 5', min:1, max:3, lo:2, hi:9}, {k:'target', label:'Target', type:'int', def:'8', lo:1, hi:12}],
  check:I=> !grDistinct(I.cands) ? 'Candidates: list each number once.' : csRun(I.cands, I.target).call > 60 ? 'Target: this one needs more than 60 calls, too many to draw. Try a smaller target or bigger candidates.' : '',
  rand:()=> ({cands:['2, 3, 5', '2, 3', '3, 4, 5', '2, 5', '2, 3, 7'][Math.floor(Math.random()*5)], target:String(5 + Math.floor(Math.random()*4))}),
  src:`
def combo_sum(cands, target):
    out = []                                    #@init
    pick = []

    def go(start, left):
        if left == 0:                           #@leaf
            out.append(pick[:])                 #@save
            return
        for i in range(start, len(cands)):
            if cands[i] <= left:                #@check
                pick.append(cands[i])           #@take
                go(i, left - cands[i])
                pick.pop()                      #@undo

    go(0, target)
    return out                                  #@ret

print(combo_sum([2, 3, 5], 8))                  #@call`,
  call: I=> `print(combo_sum(${pyList(I.cands)}, ${I.target}))`,
  java:`
import java.util.*;

public class Main {
    static List<List<Integer>> out;
    static List<Integer> pick;

    static void go(int[] cands, int start, int left) {
        if (left == 0) {                            //@leaf
            out.add(new ArrayList<>(pick));         //@save
            return;
        }
        for (int i = start; i < cands.length; i++) {
            if (cands[i] <= left) {                 //@check
                pick.add(cands[i]);                 //@take
                go(cands, i, left - cands[i]);
                pick.remove(pick.size() - 1);       //@undo
            }
        }
    }

    static List<List<Integer>> comboSum(int[] cands, int target) {
        out = new ArrayList<>(); pick = new ArrayList<>();   //@init
        go(cands, 0, target);
        return out;                                 //@ret
    }

    public static void main(String[] args) {
        System.out.println(comboSum(new int[]{2, 3, 5}, 8));   //@call
    }
}`,
  jcall: I=> `System.out.println(comboSum(${jArr(I.cands)}, ${I.target}));`,
  pseudo:`
function combo_sum(cands, target)
    out ← empty, pick ← empty                  #@init
    function go(start, left)
        if left is 0                           #@leaf
            save a copy of pick                #@save
        for each candidate from start on
            if it is not bigger than left      #@check
                pick it, go(same start, left − it)   #@take
                drop it                        #@undo
    go(0, target)
    return out                                 #@ret

print combo_sum(cands, target)                 #@call`,
  trace(I, T){
    const c = I.cands, out = [], pick = [], ns = [], path = []; let cur = null, fly = null;
    const V = (x={})=> Object.assign({ns:btSnap(ns), path:[...path], cur, pick:[...pick], out:out.map(a=> [...a]), fly, target:I.target}, x);
    const vars = left => ({left, pick:pyList(pick)});
    T.s('init', `Reach ${I.target}. Each node shows how much is still left to make.`, vars(I.target), V());
    const go = (s, left, el)=>{
      T.op('call'); const me = btNode(ns, path.length ? path[path.length - 1] : null, String(left), el); path.push(me.id); cur = me.id;
      T.s('leaf', left===0 ? `Exactly ${I.target}: ${pick.join(' + ')}.` : `${left} still to make.`, vars(left), V());
      if(left===0){ out.push([...pick]); me.res = 'hit';
        fly = [{from:'t' + me.id, to:'o' + (out.length - 1), text:pick.join('+')}];
        T.s('save', 'Save this way.', vars(left), V()); fly = null; path.pop(); cur = path[path.length - 1]; return; }
      let any = false;
      for(let i = s; i < c.length; i++){
        T.op('cmp'); const fits = c[i] <= left;
        T.s('check', fits ? `${c[i]} fits into ${left}.` : `${c[i]} is bigger than ${left}: don't even try it.`, vars(left), V());
        if(!fits) continue; any = true;
        pick.push(c[i]);
        T.s('take', `Use ${c[i]}. It may be used again, so the next call can still pick it.`, vars(left), V());
        go(i, left - c[i], '−' + c[i]);
        pick.pop(); cur = me.id;
        T.s('undo', `Take ${c[i]} back off and try a bigger candidate.`, vars(left), V());
      }
      if(!any) me.res = 'gone';
      path.pop(); cur = path[path.length - 1];
    };
    go(0, I.target);
    cur = null;
    T.s('ret', `${out.length} way${out.length===1 ? '' : 's'} to make ${I.target}.`, vars(0), V());
    T.s('call', `print shows <b>${esc(pyNested(out))}</b>.`, vars(0), V());
    return pyNested(out);
  },
  view(s){
    return `<div class="lx-wrap"><p class="lx-note">picked: <b>${s.pick.length ? s.pick.join(' + ') : 'nothing'}</b> · each node = what is left of ${s.target}</p>${btScene(s, {gx:52, key:BT_KEY})}` +
      `${lxOut('ways', s.out.map(a=> a.join('+')), {keys:s.out.map((_, i)=> 'o' + i), fresh:!!s.fly})}${scFly(s.fly)}</div>`;
  },
  maxN:40,
  gen:n=> ({cands:[2, 3], target:n, n}),
  count:I=> csRun(I.cands, I.target),
});

/* ---------- 5. N-Queens: one queen per row, slide along until safe ---------- */
export function nqRun(n){ let call = 0, cmp = 0, sol = 0; const cols = [];
  const safe = c =>{ const r = cols.length; for(let pr = 0; pr < r; pr++){ cmp++; const pc = cols[pr]; if(pc===c || Math.abs(c - pc)===r - pr) return false; } return true; };
  const go = ()=>{ call++; if(cols.length===n){ sol++; return 1; } let t = 0; for(let c = 0; c < n; c++){ if(safe(c)){ cols.push(c); t += go(); cols.pop(); } } return t; };
  go(); return {call, cmp, sol}; }
alDef({ id:'n-queens', group:'Backtracking', title:'N-Queens: place queens that never attack',
  blurb:'Put one queen in each row. Slide it along the row until no earlier queen attacks it; if none fits, go back up a row.',
  time:'O(n!) roughly', space:'O(n)', ops:'Comparisons', opk:'cmp',
  cost:'Row 1 has n spots, row 2 fewer than n − 1 safe ones, and so on, so the tree is much smaller than nⁿ but still grows roughly like n!. Each safety check compares with up to n earlier queens.',
  inputs:[{k:'n', label:'Board size n', type:'int', def:'4', lo:1, hi:5}],
  rand:()=> ({n:String(4 + Math.floor(Math.random()*2))}),
  src:`
def safe(cols, c):
    r = len(cols)
    for pr in range(r):
        pc = cols[pr]
        if pc == c or abs(c - pc) == r - pr:
            return False
    return True

def solve(n, cols):
    if len(cols) == n:                  #@done
        return 1
    total = 0
    for c in range(n):
        if safe(cols, c):               #@try
            cols.append(c)              #@place
            total += solve(n, cols)
            cols.pop()                  #@remove
    return total                        #@back

print(solve(4, []))                     #@call`,
  call: I=> `print(solve(${I.n}, []))`,
  java:`
import java.util.*;

public class Main {
    static boolean safe(List<Integer> cols, int c) {
        int r = cols.size();
        for (int pr = 0; pr < r; pr++) {
            int pc = cols.get(pr);
            if (pc == c || Math.abs(c - pc) == r - pr) return false;
        }
        return true;
    }

    static int solve(int n, List<Integer> cols) {
        if (cols.size() == n) {             //@done
            return 1;
        }
        int total = 0;
        for (int c = 0; c < n; c++) {
            if (safe(cols, c)) {            //@try
                cols.add(c);                //@place
                total += solve(n, cols);
                cols.remove(cols.size() - 1);   //@remove
            }
        }
        return total;                       //@back
    }

    public static void main(String[] args) {
        System.out.println(solve(4, new ArrayList<>()));   //@call
    }
}`,
  jcall: I=> `System.out.println(solve(${I.n}, new ArrayList<>()));`,
  pseudo:`
function safe(cols, c)
    no earlier queen shares the column or a diagonal

function solve(n, cols)
    if every row has a queen: count 1        #@done
    for each column c in the next row
        if c is safe                         #@try
            place a queen there              #@place
            count the ways to finish
            lift it off again                #@remove
    return the count                         #@back

print solve(n, [])                           #@call`,
  trace(I, T){
    const n = I.n, cols = []; let tryC = null, hitBy = null, sols = 0, fly = null, found = 0;
    const V = (x={})=> Object.assign({n, cols:[...cols], tryC, hitBy, sols, fly, found}, x);
    const vars = ()=> ({row:cols.length, c: tryC==null ? '—' : tryC, cols:pyList(cols), found:sols});
    const solve = ()=>{
      tryC = null; hitBy = null; found = 0;
      T.s('done', cols.length===n ? `All ${n} rows have a queen and none attack each other: one more solution.` : `Row ${cols.length + 1}: find a safe column.`, vars(), V());
      if(cols.length===n){ sols++; found = 1; return 1; }
      let total = 0;
      for(let c = 0; c < n; c++){
        const r = cols.length; tryC = c; hitBy = null;
        for(let pr = 0; pr < r; pr++){ T.op('cmp'); const pc = cols[pr]; if(pc===c || Math.abs(c - pc)===r - pr){ hitBy = pr; break; } }
        T.s('try', hitBy==null ? `Column ${c + 1} is safe: no queen above shares its column or a diagonal.` : `Column ${c + 1} is attacked by the queen in row ${hitBy + 1}${cols[hitBy]===c ? ' (same column)' : ' (diagonal)'}.`, vars(), V());
        if(hitBy!=null) continue;
        cols.push(c); tryC = null;
        T.s('place', `Place the queen in row ${r + 1}, column ${c + 1}.`, vars(), V());
        total += solve();
        cols.pop(); tryC = c; hitBy = null; found = 0;
        T.s('remove', `Back in row ${r + 1}: lift the queen off column ${c + 1} and slide on.`, vars(), V());
      }
      tryC = null; hitBy = null;
      T.s('back', cols.length ? `Row ${cols.length + 1} is done: ${total} way${total===1 ? '' : 's'} to finish from here. Go back up to row ${cols.length}.` : `Every column of row 1 tried: ${total} solution${total===1 ? '' : 's'} in all.`, vars(), V());
      return total;
    };
    const res = solve();
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return String(res);
  },
  view(s){
    const n = s.n, G = 56, X0 = 40, Y0 = 34, nodes = [], links = [];
    for(let r = 0; r < n; r++) for(let c = 0; c < n; c++) nodes.push({id:'c' + r + '_' + c, k:'c' + r + '_' + c, kind:'box', x:X0 + c*G, y:Y0 + r*G, w:G - 4, h:G - 4, t:'', cls:'sq' + ((r + c) % 2 ? ' dk' : '')});
    s.cols.forEach((c, r)=> nodes.push({id:'q' + r, k:'q' + r, kind:'box', x:X0 + c*G, y:Y0 + r*G, w:40, h:40, t:'♛', cls:'queen' + (s.found ? ' hit' : '') + (s.hitBy===r ? ' bad' : '')}));
    const r = s.cols.length;
    if(s.tryC!=null && r < n){ nodes.push({id:'q' + r, k:'q' + r, kind:'box', x:X0 + s.tryC*G, y:Y0 + r*G, w:40, h:40, t:'♛', cls:'queen try' + (s.hitBy!=null ? ' bad' : ' cur')});
      if(s.hitBy!=null) links.push({a:'q' + s.hitBy, b:'q' + r, cls:'u bad'}); }
    return `<div class="lx-wrap"><div class="sc-chips">${scChip('sols', 'solutions found', s.sols, s.found ? 'good' : '')}${scChip('row', 'row', Math.min(r + 1, n))}</div>${lxScene(nodes, links, {w:X0*2 + (n - 1)*G, h:Y0*2 + (n - 1)*G, label:n + ' by ' + n + ' board', scale:.85})}</div>`;
  },
  maxN:9,
  gen:n=> ({n}),
  count:I=>{ const r = nqRun(I.n); return r.cmp ? {cmp:r.cmp} : {}; },
});

/* ---------- 6. Sudoku (4 × 4): fill, check, undo ---------- */
export const SU_RE = /^[0-4.\s]+$/;
export const suGrid = s => s.replace(/\s+/g, '').split('').map(ch=> ch==='.' ? 0 : +ch);
export const suOk = (g, i, d, cnt)=>{ const r = Math.floor(i/4), c = i % 4, br = r - r % 2, bc = c - c % 2;
  for(let k = 0; k < 4; k++){ if(cnt) cnt.n++; if(g[r*4 + k]===d) return r*4 + k; if(g[k*4 + c]===d) return k*4 + c; if(g[(br + (k >> 1))*4 + bc + (k & 1)]===d) return (br + (k >> 1))*4 + bc + (k & 1); } return -1; };
export function suCheck(I){ const g = suGrid(I.grid); if(g.length!==16) return 'Grid: give exactly 16 cells (digits 1 to 4, or . for empty).';
  for(let i = 0; i < 16; i++) if(g[i]){ const d = g[i]; g[i] = 0; const clash = suOk(g, i, d); g[i] = d; if(clash >= 0) return `Grid: the ${d}s clash with each other already.`; } return ''; }
export function suRun(g0){ const g = [...g0], cnt = {n:0}; let call = 0, ok = 0;
  const go = ()=>{ call++; const i = g.indexOf(0); if(i < 0) return true; for(let d = 1; d <= 4; d++){ ok++; if(suOk(g, i, d)===-1){ g[i] = d; if(go()) return true; g[i] = 0; } } return false; };
  const solved = go(); return {call, cmp:ok, solved, g}; }
export const SU_SOL = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
alDef({ id:'sudoku', group:'Backtracking', title:'Sudoku (4 × 4): fill, check, undo',
  blurb:'Find the first empty cell, try 1 to 4 there, keep a digit that breaks no rule, and undo it if the rest gets stuck.',
  time:'O(4^e) worst case', space:'O(e)', ops:'Digit checks', opk:'cmp',
  cost:'Each of the e empty cells can try up to 4 digits, so the worst case is 4^e. The rules cut almost every branch at once, so real puzzles need far fewer: the counters show how many digits this one tried.',
  inputs:[{k:'grid', label:'Grid (rows, . = empty)', type:'str', def:'1... .4.2 2... ...1', max:24, re:SU_RE, reMsg:'use digits 1 to 4, . for empty, spaces between rows'}],
  check:suCheck,
  rand:()=>{ const p = [1, 2, 3, 4].sort(()=> Math.random() - .5), g = SU_SOL.map(d=> p[d - 1]).map(d=> Math.random() < .55 ? '.' : d); return {grid:[0, 4, 8, 12].map(i=> g.slice(i, i + 4).join('')).join(' ')}; },
  src:`
def ok(g, i, d):
    r, c = i // 4, i % 4
    br, bc = r - r % 2, c - c % 2
    for k in range(4):
        if g[r * 4 + k] == d or g[k * 4 + c] == d:
            return False
        if g[(br + k // 2) * 4 + bc + k % 2] == d:
            return False
    return True

def solve(g):
    if 0 not in g:                      #@full
        return True
    i = g.index(0)                      #@cell
    for d in range(1, 5):
        if ok(g, i, d):                 #@try
            g[i] = d                    #@put
            if solve(g):
                return True
            g[i] = 0                    #@undo
    return False                        #@fail

grid = [1, 0, 0, 0, 0, 4, 0, 2, 2, 0, 0, 0, 0, 0, 0, 1]   #@call
print(grid if solve(grid) else None)`,
  call: I=> `grid = ${pyList(suGrid(I.grid))}\nprint(grid if solve(grid) else None)`,
  java:`
import java.util.*;

public class Main {
    static boolean ok(int[] g, int i, int d) {
        int r = i / 4, c = i % 4, br = r - r % 2, bc = c - c % 2;
        for (int k = 0; k < 4; k++) {
            if (g[r * 4 + k] == d || g[k * 4 + c] == d) return false;
            if (g[(br + k / 2) * 4 + bc + k % 2] == d) return false;
        }
        return true;
    }

    static boolean solve(int[] g) {
        int i = -1;
        for (int j = 0; j < 16; j++) if (g[j] == 0) { i = j; break; }
        if (i < 0) {                        //@full
            return true;
        }
        for (int d = 1; d <= 4; d++) {      //@cell
            if (ok(g, i, d)) {              //@try
                g[i] = d;                   //@put
                if (solve(g)) return true;
                g[i] = 0;                   //@undo
            }
        }
        return false;                       //@fail
    }

    public static void main(String[] args) {
        int[] grid = {1, 0, 0, 0, 0, 4, 0, 2, 2, 0, 0, 0, 0, 0, 0, 1};   //@call
        System.out.println(solve(grid) ? Arrays.toString(grid) : "None");
    }
}`,
  jcall: I=> `int[] grid = {${suGrid(I.grid).join(', ')}};`,
  pseudo:`
function solve(g)
    if no cell is empty: solved             #@full
    i ← the first empty cell                #@cell
    for d ← 1 to 4
        if d breaks no rule at i            #@try
            write d in cell i               #@put
            if solve(g) works: done
            rub it out                      #@undo
    return stuck                            #@fail

print the grid if solve(grid) works        #@call`,
  trace(I, T){
    const g = suGrid(I.grid), given = g.map(d=> d > 0); let at = null, d = null, clash = -1, fly = null;
    const V = (x={})=> Object.assign({g:[...g], given, at, d, clash, fly}, x);
    const vars = ()=> ({i: at==null ? '—' : at, d: d==null ? '—' : d});
    const solve = ()=>{
      at = null; d = null; clash = -1;
      const i = g.indexOf(0);
      T.s('full', i < 0 ? 'No empty cell is left: solved.' : `${g.filter(x=> !x).length} empty cell${g.filter(x=> !x).length > 1 ? 's' : ''} left.`, vars(), V());
      if(i < 0) return true;
      at = i;
      T.s('cell', `Work on the first empty cell: row ${Math.floor(i/4) + 1}, column ${i % 4 + 1}.`, vars(), V());
      for(d = 1; d <= 4; d++){
        T.op('cmp'); clash = suOk(g, i, d);
        T.s('try', clash < 0 ? `${d} breaks no rule here.` : `${d} is already in this cell's ${Math.floor(clash/4)===Math.floor(i/4) ? 'row' : clash % 4===i % 4 ? 'column' : 'box'}.`, vars(), V());
        if(clash >= 0) continue;
        g[i] = d; clash = -1;
        T.s('put', `Write ${d}, and go on to the next empty cell.`, vars(), V());
        const dd = d;
        if(solve()) return true;
        g[i] = 0; at = i; d = dd; clash = -1;
        T.s('undo', `Everything after this got stuck. Rub out ${dd} and try the next digit.`, vars(), V());
      }
      at = i; d = null; clash = -1;
      T.s('fail', 'No digit fits here. Go back to the cell before and change it.', vars(), V());
      return false;
    };
    const ok = solve(); at = null; d = null;
    const res = ok ? pyList(g) : 'None';
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const G = 56, X0 = 40, Y0 = 34, nodes = [];
    for(let i = 0; i < 16; i++){ const r = Math.floor(i/4), c = i % 4, v = s.g[i];
      let cls = 'su' + (((r >> 1) + (c >> 1)) % 2 ? ' dk' : '') + (s.given[i] ? ' given' : v ? ' put' : '');
      if(i===s.at) cls += ' cur'; if(i===s.clash) cls += ' bad';
      const t = i===s.at && s.d!=null && !v ? s.d : v || '';
      nodes.push({id:'s' + i, k:'s' + i, kind:'box', x:X0 + c*G + (c > 1 ? 6 : 0), y:Y0 + r*G + (r > 1 ? 6 : 0), w:G - 4, h:G - 4, t, cls}); }
    return `<div class="lx-wrap">${lxScene(nodes, [], {w:X0*2 + 3*G + 6, h:Y0*2 + 3*G + 6, label:'4 by 4 sudoku', key:[['cur', 'cell being filled'], ['gone', 'clashes with']], scale:.85})}</div>`;
  },
  maxN:16,
  gen:n=>{ const g = [...SU_SOL]; for(let i = 0; i < n && i < 16; i++) g[i] = 0; return {grid:g.map(d=> d || '.').join(''), n}; },
  count:I=>{ const r = suRun(suGrid(I.grid)); return r.cmp ? {cmp:r.cmp} : {}; },
});

/* ---------- 7. Word search: follow the letters, mark the path, unmark on the way back ---------- */
export const WS_IN = [{k:'board', label:'Board (rows)', type:'str', def:'ABCE SFCS ADEE', max:24, re:/^[A-Z]{1,5}( [A-Z]{1,5}){0,4}$/, reMsg:'use capital letters, rows of equal length separated by spaces'}, {k:'word', label:'Word', type:'str', def:'ABCCED', max:8, re:/^[A-Z]+$/, reMsg:'use capital letters'}];
export const wsRows = s => s.trim().split(/\s+/);
export function wsRun(rows, word){ const b = rows.map(r=> r.split('')), R = b.length, C = b[0].length; let call = 0;
  const dfs = (r, c, k)=>{ call++; if(k===word.length) return true; if(r < 0 || c < 0 || r >= R || c >= C || b[r][c]!==word[k]) return false;
    const ch = b[r][c]; b[r][c] = '#'; const hit = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) || dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1); b[r][c] = ch; return hit; };
  for(let r = 0; r < R; r++) for(let c = 0; c < C; c++) if(dfs(r, c, 0)) return {call, hit:true}; return {call, hit:false}; }
alDef({ id:'word-search', group:'Backtracking', title:'Word search on a grid',
  blurb:'Start from every cell, follow neighbours that spell the next letter, mark the path so no cell is used twice, and unmark it on the way back.',
  time:'O(R · C · 4^L)', space:'O(L)', ops:'Function calls', opk:'call',
  cost:'Any of the R × C cells can be a start, and from each letter the path can turn 4 ways, L letters deep. Wrong letters stop a branch at once, so real boards need far fewer calls.',
  inputs:WS_IN,
  check:I=>{ const rows = wsRows(I.board); return rows.some(r=> r.length!==rows[0].length) ? 'Board: every row needs the same number of letters.' : ''; },
  rand:()=>{ const L = 'ABCDE', rows = dsRange(3).map(()=> dsRange(4).map(()=> L[Math.floor(Math.random()*5)]).join('')); const r = Math.floor(Math.random()*3); return {board:rows.join(' '), word:rows[r].slice(0, 2 + Math.floor(Math.random()*3))}; },
  src:`
def exist(board, word):
    rows, cols = len(board), len(board[0])

    def dfs(r, c, k):
        if k == len(word):                      #@found
            return True
        if r < 0 or c < 0 or r >= rows or c >= cols or board[r][c] != word[k]:   #@miss
            return False
        ch = board[r][c]
        board[r][c] = "#"                       #@mark
        hit = dfs(r + 1, c, k + 1) or dfs(r - 1, c, k + 1) or dfs(r, c + 1, k + 1) or dfs(r, c - 1, k + 1)
        board[r][c] = ch                        #@unmark
        return hit

    for r in range(rows):
        for c in range(cols):
            if dfs(r, c, 0):                    #@start
                return True
    return False                                #@none

print(exist([list("ABCE"), list("SFCS"), list("ADEE")], "ABCCED"))   #@call`,
  call: I=> `print(exist([${wsRows(I.board).map(r=> `list("${r}")`).join(', ')}], "${I.word}"))`,
  java:`
public class Main {
    static char[][] board;
    static String word;

    static boolean dfs(int r, int c, int k) {
        if (k == word.length()) {               //@found
            return true;
        }
        if (r < 0 || c < 0 || r >= board.length || c >= board[0].length || board[r][c] != word.charAt(k)) {   //@miss
            return false;
        }
        char ch = board[r][c];
        board[r][c] = '#';                      //@mark
        boolean hit = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) || dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);
        board[r][c] = ch;                       //@unmark
        return hit;
    }

    static boolean exist(char[][] b, String w) {
        board = b; word = w;
        for (int r = 0; r < b.length; r++) {
            for (int c = 0; c < b[0].length; c++) {
                if (dfs(r, c, 0)) return true;  //@start
            }
        }
        return false;                           //@none
    }

    public static void main(String[] args) {
        System.out.println(exist(new char[][]{"ABCE".toCharArray(), "SFCS".toCharArray(), "ADEE".toCharArray()}, "ABCCED") ? "True" : "False");   //@call
    }
}`,
  jcall: I=> `System.out.println(exist(new char[][]{${wsRows(I.board).map(r=> `"${r}".toCharArray()`).join(', ')}}, "${I.word}") ? "True" : "False");`,
  pseudo:`
function exist(board, word)
    function dfs(r, c, k)
        if all k letters matched: found      #@found
        if off the board or wrong letter: no #@miss
        mark the cell as used                #@mark
        try down, up, right, left for k + 1
        unmark the cell                      #@unmark
    for each cell: if dfs(cell, 0): yes      #@start
    return no                                #@none

print exist(board, word)                     #@call`,
  trace(I, T){
    const b = wsRows(I.board).map(r=> r.split('')), R = b.length, C = b[0].length, w = I.word, path = []; let probe = null, bad = false, hit = false, fly = null;
    const V = (x={})=> Object.assign({b:b.map(r=> [...r]), path:path.map(p=> [...p]), probe, bad, hit, w, fly}, x);
    const vars = k => ({k, letter: k < w.length ? w[k] : '—', path:path.map(([r, c])=> `(${r}, ${c})`).join(' ') || '—'});
    const dfs = (r, c, k)=>{
      T.op('call'); probe = [r, c]; bad = false;
      if(k===w.length){ probe = null; hit = true; T.s('found', `All ${w.length} letters matched: "${w}" is on the board.`, vars(k), V()); return true; }
      const off = r < 0 || c < 0 || r >= R || c >= C, miss = off || b[r][c]!==w[k];
      if(miss){ bad = true; T.s('miss', off ? `That step leaves the board.` : b[r][c]==='#' ? `That cell is already on the path.` : `That cell is ${b[r][c]}, not ${w[k]}. Dead end.`, vars(k), V({probe:off ? null : [r, c]})); bad = false; probe = null; return false; }
      const ch = b[r][c]; b[r][c] = '#'; path.push([r, c, ch]); probe = null;
      T.s('mark', `${ch} matches letter ${k + 1}. Mark it used, then look at its four neighbours for ${k + 1 < w.length ? w[k + 1] : 'the end'}.`, vars(k + 1), V());
      const h = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) || dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);
      b[r][c] = ch; path.pop(); probe = null;
      if(!h) T.s('unmark', `No neighbour continues the word from here. Unmark ${ch} and step back.`, vars(k), V());
      else T.s('unmark', 'Found: put the letters back on the way out.', vars(k), V());
      return h;
    };
    for(let r = 0; r < R; r++) for(let c = 0; c < C; c++){
      const h = dfs(r, c, 0); probe = null;
      T.s('start', h ? 'This start worked.' : `Starting at row ${r + 1}, column ${c + 1} did not work.`, vars(0), V());
      if(h){ T.s('call', 'print shows <b>True</b>.', vars(0), V()); return 'True'; }
    }
    T.s('none', `No start spells "${w}".`, vars(0), V());
    T.s('call', 'print shows <b>False</b>.', vars(0), V());
    return 'False';
  },
  view(s){
    const R = s.b.length, C = s.b[0].length, G = 76, X0 = 40, Y0 = 34, nodes = [], links = [], on = {};
    s.path.forEach(([r, c], i)=> on[r + '_' + c] = i);
    for(let r = 0; r < R; r++) for(let c = 0; c < C; c++){ const k = r + '_' + c, p = on[k];
      const isP = s.probe && s.probe[0]===r && s.probe[1]===c;
      nodes.push({id:'g' + k, k:'g' + k, kind:'box', x:X0 + c*G, y:Y0 + r*G, w:50, h:50, t: p!=null ? s.path[p][2] : s.b[r][c], cls:'su' + (p!=null ? (s.hit ? ' hit' : ' path') : '') + (isP ? (s.bad ? ' bad' : ' cur') : '')}); }
    for(let i = 1; i < s.path.length; i++){ const [a, b] = [s.path[i - 1], s.path[i]]; links.push({a:'g' + a[0] + '_' + a[1], b:'g' + b[0] + '_' + b[1], cls: s.hit ? 'good' : 'on'}); }
    const wc = {}; for(let i = 0; i < s.w.length; i++) wc[i] = i < s.path.length ? 'found' : i===s.path.length && !s.hit ? 'cur' : '';
    return `<div class="lx-wrap">${alCells(s.w.split(''), {cls:wc, label:'The word', small:1})}${lxScene(nodes, links, {w:X0*2 + (C - 1)*G, h:Y0*2 + (R - 1)*G, label:'Letter board', scale:.85})}</div>`;
  },
  gen:n=> ({board:'A'.repeat(n), word:'AB', n}),
  count:I=> ({call:wsRun(wsRows(I.board), I.word).call}),
});

/* ---------- 8. Decision tree exploration: can some of these add up to the target? ---------- */
export function ssRun(nums, t){ let call = 0; const go = (i, left)=>{ call++; if(left===0) return true; if(i===nums.length || left < 0) return false; return go(i + 1, left - nums[i]) || go(i + 1, left); }; const hit = go(0, t); return {call, hit}; }
alDef({ id:'subset-sum', group:'Backtracking', title:'Explore a decision tree: can some numbers make the target?',
  blurb:'Walk the yes/no tree of "use this number or not", cut a branch as soon as it overshoots, and stop at the first answer.',
  time:'O(2ⁿ) worst case', space:'O(n)', ops:'Function calls', opk:'call',
  cost:'Two branches per number: up to 2ⁿ⁺¹ − 1 calls. Cutting branches that go below 0, and stopping at the first success, usually visits far fewer, as the counters show.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'8, 6, 7, 5', min:1, max:4, lo:1, hi:20}, {k:'target', label:'Target', type:'int', def:'12', lo:1, hi:40}],
  rand:()=> ({nums:alRint(4, 2, 12).join(', '), target:String(8 + Math.floor(Math.random()*15))}),
  src:`
def can_make(nums, target):
    def go(i, left):
        if left == 0:                       #@hit
            return True
        if i == len(nums) or left < 0:      #@dead
            return False
        return go(i + 1, left - nums[i]) or go(i + 1, left)   #@branch

    return go(0, target)                    #@ret

print(can_make([8, 6, 7, 5], 12))           #@call`,
  call: I=> `print(can_make(${pyList(I.nums)}, ${I.target}))`,
  java:`
public class Main {
    static int[] nums;

    static boolean go(int i, int left) {
        if (left == 0) {                        //@hit
            return true;
        }
        if (i == nums.length || left < 0) {     //@dead
            return false;
        }
        return go(i + 1, left - nums[i]) || go(i + 1, left);   //@branch
    }

    static boolean canMake(int[] ns, int target) {
        nums = ns;
        return go(0, target);                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(canMake(new int[]{8, 6, 7, 5}, 12) ? "True" : "False");   //@call
    }
}`,
  jcall: I=> `System.out.println(canMake(${jArr(I.nums)}, ${I.target}) ? "True" : "False");`,
  pseudo:`
function can_make(nums, target)
    function go(i, left)
        if left is 0: yes                       #@hit
        if no numbers left, or overshot: no     #@dead
        use nums[i], or skip it: either works   #@branch
    return go(0, target)                        #@ret

print can_make(nums, target)                    #@call`,
  trace(I, T){
    const nums = I.nums, ns = [], path = []; let cur = null, won = false;
    const V = (x={})=> Object.assign({ns:btSnap(ns), path:[...path], cur, won}, x);
    const vars = (i, left)=> ({i, left});
    const go = (i, left, el, ec)=>{
      T.op('call'); const me = btNode(ns, path.length ? path[path.length - 1] : null, String(left), el, ec); path.push(me.id); cur = me.id;
      const hit = left===0;
      if(hit){ me.res = 'hit'; won = true; }
      T.s('hit', hit ? `Nothing left to make: these numbers add up to ${I.target}.` : `${left} still to make.`, vars(i, left), V());
      if(hit){ path.pop(); return true; }
      const dead = i===nums.length || left < 0;
      if(dead) me.res = 'gone';
      T.s('dead', left < 0 ? `Overshot by ${-left}: cut this branch, nothing below it can work.` : dead ? 'No numbers left to try: dead end.' : `Still possible. Next number: ${nums[i]}.`, vars(i, left), V());
      if(dead){ path.pop(); cur = path[path.length - 1]; return false; }
      T.s('branch', `Two choices for ${nums[i]}: use it first (left), and only if that fails, skip it (right).`, vars(i, left), V());
      const r = go(i + 1, left - nums[i], '+' + nums[i]) || go(i + 1, left, '', 'p');
      path.pop(); cur = path[path.length - 1];
      return r;
    };
    const r = go(0, I.target); cur = null;
    T.s('ret', r ? 'Found a way, so the search stopped early: the rest of the tree was never needed.' : 'Every branch was a dead end.', vars(0, I.target), V());
    T.s('call', `print shows <b>${r ? 'True' : 'False'}</b>.`, vars(0, I.target), V());
    return r ? 'True' : 'False';
  },
  view(s){
    return `<div class="lx-wrap"><p class="lx-note">each node = what is still left to make · solid = use the number, dotted = skip it</p>${btScene(s, {gx:50, key:BT_KEY})}</div>`;
  },
  maxN:20,
  gen:(n, kind)=> ({nums:dsRange(n).map(()=> 2), target: kind==='best' ? 2 : 2*n + 1, n}),
  count:I=> ({call:ssRun(I.nums, I.target).call}),
});
