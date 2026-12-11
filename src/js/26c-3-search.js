/* 26c-3-search.js: searching lessons: binary search on the answer, a rotated sorted array, a sorted matrix
   (the staircase walk) and a peak element. Ruled-out values fade; lo, mid and hi are flags that slide. */

/* ---------------- Binary search on the answer: the smallest ship that delivers in time ---------------- */
import { alAdd, alCells, alPtr } from './20k-scenes.js';
import { alDef, alRint, alSortedUniq, pyList } from './21-algo.js';
import { dsRange, jArr } from './26-dsa-code.js';
import { alBars } from './26a-dsa-sims.js';
export function bsaDays(w, cap){ const g = [[]]; let load = 0; w.forEach(x=>{ if(load + x > cap){ g.push([]); load = 0; } load += x; g[g.length - 1].push(x); }); return g; }
alDef({ id:'bs-answer', group:'Searching', title:'Binary search on the answer',
  blurb:'Guess a ship size, check in one pass whether it delivers everything in time, and halve the range of sizes after every check.',
  time:'O(n log S)', space:'O(1)', ops:'Checks', opk:'call',
  cost:'Sizes run from the heaviest package (max) to everything at once (sum). Each check walks the n packages once, and each check halves the range, so about log₂(sum − max) checks: O(n log S). Trying every size one by one would need up to sum − max checks.',
  inputs:[{k:'nums', label:'Package weights, in order', type:'ints', def:'3, 2, 2, 4, 1, 4', min:1, max:9, lo:1, hi:30}, {k:'days', label:'Days allowed', type:'int', def:'3', lo:1, hi:9}],
  check:I=> I.days > I.nums.length ? `Days: at most ${I.nums.length}, one per package.` : '',
  rand:()=>{ const w = alRint(5 + Math.floor(Math.random()*4), 1, 12); return {nums:w.join(', '), days:String(2 + Math.floor(Math.random()*3))}; },
  src:`
def days_needed(weights, cap):
    days = 1
    load = 0
    for w in weights:
        if load + w > cap:
            days += 1
            load = 0
        load += w
    return days

def min_capacity(weights, days):
    lo = max(weights)              #@init
    hi = sum(weights)
    while lo < hi:                 #@loop
        mid = (lo + hi) // 2       #@mid
        if days_needed(weights, mid) <= days:   #@check
            hi = mid               #@left
        else:
            lo = mid + 1           #@right
    return lo                      #@ret

print(min_capacity([3, 2, 2, 4, 1, 4], 3))   #@call`,
  call: I=> `print(min_capacity(${pyList(I.nums)}, ${I.days}))`,
  java:`
public class Main {
    static int daysNeeded(int[] weights, int cap) {
        int days = 1, load = 0;
        for (int w : weights) {
            if (load + w > cap) { days++; load = 0; }
            load += w;
        }
        return days;
    }

    static int minCapacity(int[] weights, int days) {
        int lo = 0, hi = 0;                             //@init
        for (int w : weights) { lo = Math.max(lo, w); hi += w; }
        while (lo < hi) {                               //@loop
            int mid = (lo + hi) / 2;                    //@mid
            if (daysNeeded(weights, mid) <= days) {     //@check
                hi = mid;                               //@left
            } else {
                lo = mid + 1;                           //@right
            }
        }
        return lo;                                      //@ret
    }

    public static void main(String[] args) {
        System.out.println(minCapacity(new int[]{3, 2, 2, 4, 1, 4}, 3));   //@call
    }
}`,
  jcall: I=> `System.out.println(minCapacity(${jArr(I.nums)}, ${I.days}));`,
  pseudo:`
function days_needed(weights, cap)
    fill each day in order; start a new day when the next package would not fit

function min_capacity(weights, days)
    lo ← max(weights), hi ← sum(weights)     #@init
    while lo < hi                            #@loop
        mid ← (lo + hi) div 2                #@mid
        if days_needed(weights, mid) ≤ days  #@check
            hi ← mid                         #@left
        else
            lo ← mid + 1                     #@right
    return lo                                #@ret

print min_capacity(weights, days)            #@call`,
  trace(I, T){
    const w = I.nums, L0 = Math.max(...w), H0 = w.reduce((a, b)=> a + b, 0); let lo = L0, hi = H0, mid = null, g = null;
    const V = (x={})=> Object.assign({w, days:I.days, L0, H0, lo, hi, mid, g}, x);
    const vars = ()=> ({lo, hi, mid: mid==null ? '—' : mid});
    T.s('init', `The ship must carry the heaviest package, so it needs at least ${L0}. With ${H0} it could take everything on day one. The answer is somewhere from ${L0} to ${H0}.`, vars(), V());
    for(;;){
      g = null;
      T.s('loop', lo < hi ? `${hi - lo + 1} sizes are still possible, from ${lo} to ${hi}.` : `Only ${lo} is left.`, vars(), V());
      if(lo >= hi) break;
      mid = Math.floor((lo + hi)/2);
      T.s('mid', `Try the size in the middle: ${mid}.`, vars(), V());
      g = bsaDays(w, mid); T.op('call'); T.op('read', w.length);
      const ok = g.length <= I.days;
      T.s('check', `Load the packages in order with a ship of ${mid}: it takes ${g.length} day${g.length > 1 ? 's' : ''}. ${ok ? `That is within ${I.days}.` : `That is more than ${I.days}.`}`, vars(), V({ok}));
      if(ok){ hi = mid; T.s('left', `${mid} works, so any bigger ship works too. Throw away everything above ${mid}.`, vars(), V({ok})); }
      else { lo = mid + 1; T.s('right', `${mid} is too small, so every smaller ship is too. Throw away ${mid} and below.`, vars(), V({ok})); }
    }
    mid = null; g = bsaDays(w, lo);
    T.s('ret', `The smallest ship that delivers in ${I.days} days carries <b>${lo}</b>.`, vars(), V({ok:1}));
    T.s('call', `print shows <b>${lo}</b>.`, vars(), V({ok:1}));
    return String(lo);
  },
  view(s){
    const span = Math.max(1, s.H0 - s.L0), pc = x => (100*(x - s.L0)/span).toFixed(2);
    const range = `<div class="lx-range"><div class="lx-rl"><span>smallest possible <b>${s.L0}</b></span><span>still possible: <b>${s.lo}</b> to <b>${s.hi}</b></span><span>largest <b>${s.H0}</b></span></div>
      <div class="lx-rt"><div class="lx-rin" style="left:${pc(s.lo)}%;width:max(6px, ${(100*(s.hi - s.lo)/span).toFixed(2)}%)"></div>${s.mid!=null ? `<div class="lx-rmid" style="left:${pc(s.mid)}%"></div>` : ''}</div>
      <div class="lx-rl"><span></span><span>${s.mid!=null ? `trying <b>${s.mid}</b>` : ''}</span><span></span></div></div>`;
    const days = s.g ? `<div class="lx-days">${s.g.map((d, k)=> `<div class="lx-day${k >= s.days ? ' over' : ''}"><p>day ${k + 1} · ${d.reduce((a, b)=> a + b, 0)}</p><div>${d.map(x=> `<b>${x}</b>`).join('')}</div></div>`).join('')}</div>` : alCells(s.w, {label:'Packages'});
    return `<div class="lx-wrap">${range}${days}${s.g ? `<p class="lx-note">${s.g.length} day${s.g.length > 1 ? 's' : ''} needed, ${s.days} allowed</p>` : ''}</div>`;
  },
  gen:n=> ({nums: dsRange(n).map(i=> i % 9 + 1), days: Math.max(1, Math.floor(n/3))}),
  count:I=>{ const w = I.nums; let lo = Math.max(...w), hi = w.reduce((a, b)=> a + b, 0), c = 0;
    while(lo < hi){ const mid = Math.floor((lo + hi)/2); c++; if(bsaDays(w, mid).length <= I.days) hi = mid; else lo = mid + 1; }
    return c ? {call:c, read:c*w.length} : {}; },
});

/* ---------------- Rotated sorted array ---------------- */
export const rotOk = a => { let d = 0; for(let i = 0; i + 1 < a.length; i++) if(a[i] > a[i + 1]) d++; return new Set(a).size===a.length && (d===0 || (d===1 && a[a.length - 1] < a[0])); };
alDef({ id:'rotated-search', group:'Searching', title:'Search a rotated sorted array',
  blurb:'A sorted list was turned round at some point. At every middle, one half is still in order: check if the target is in it, and throw the other half away.',
  time:'O(log n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Each round looks at a constant number of values and halves the range, exactly like binary search: O(log n). Undoing the rotation first, or scanning, would be O(n).',
  inputs:[{k:'nums', label:'Rotated sorted values (all different)', type:'ints', def:'15, 18, 22, 3, 5, 8, 11, 13', min:1, max:12, lo:-99, hi:99}, {k:'target', label:'Find', type:'int', def:'5', lo:-99, hi:99}],
  check:I=> rotOk(I.nums) ? '' : 'Values: give a sorted list of different numbers, turned round once (like 15, 18, 22, 3, 5, 8).',
  rand:()=>{ const s = alSortedUniq(7 + Math.floor(Math.random()*4), 1, 60), k = Math.floor(Math.random()*s.length), a = [...s.slice(k), ...s.slice(0, k)];
    return {nums:a.join(', '), target:String(Math.random() < .8 ? a[Math.floor(Math.random()*a.length)] : 61)}; },
  src:`
def search(nums, target):
    lo = 0                         #@init
    hi = len(nums) - 1
    while lo <= hi:                #@loop
        mid = (lo + hi) // 2       #@mid
        if nums[mid] == target:    #@hit
            return mid             #@found
        if nums[lo] <= nums[mid]:  #@half
            if nums[lo] <= target < nums[mid]:   #@inl
                hi = mid - 1       #@goleft
            else:
                lo = mid + 1       #@goright
        else:
            if nums[mid] < target <= nums[hi]:   #@inr
                lo = mid + 1       #@goright2
            else:
                hi = mid - 1       #@goleft2
    return -1                      #@none

print(search([15, 18, 22, 3, 5, 8, 11, 13], 5))   #@call`,
  call: I=> `print(search(${pyList(I.nums)}, ${I.target}))`,
  java:`
public class Main {
    static int search(int[] nums, int target) {
        int lo = 0;                                     //@init
        int hi = nums.length - 1;
        while (lo <= hi) {                              //@loop
            int mid = (lo + hi) / 2;                    //@mid
            if (nums[mid] == target) {                  //@hit
                return mid;                             //@found
            }
            if (nums[lo] <= nums[mid]) {                //@half
                if (nums[lo] <= target && target < nums[mid]) {   //@inl
                    hi = mid - 1;                       //@goleft
                } else {
                    lo = mid + 1;                       //@goright
                }
            } else {
                if (nums[mid] < target && target <= nums[hi]) {   //@inr
                    lo = mid + 1;                       //@goright2
                } else {
                    hi = mid - 1;                       //@goleft2
                }
            }
        }
        return -1;                                      //@none
    }

    public static void main(String[] args) {
        System.out.println(search(new int[]{15, 18, 22, 3, 5, 8, 11, 13}, 5));   //@call
    }
}`,
  jcall: I=> `System.out.println(search(${jArr(I.nums)}, ${I.target}));`,
  pseudo:`
function search(nums, target)
    lo ← 0, hi ← n − 1                       #@init
    while lo ≤ hi                            #@loop
        mid ← (lo + hi) div 2                #@mid
        if nums[mid] = target                #@hit
            return mid                       #@found
        if nums[lo] ≤ nums[mid]              #@half
            if nums[lo] ≤ target < nums[mid] #@inl
                hi ← mid − 1                 #@goleft
            else lo ← mid + 1                #@goright
        else
            if nums[mid] < target ≤ nums[hi] #@inr
                lo ← mid + 1                 #@goright2
            else hi ← mid − 1                #@goleft2
    return −1                                #@none

print search(nums, target)                   #@call`,
  trace(I, T){
    const a = I.nums, t = I.target; let lo = 0, hi = a.length - 1, mid = null, sorted = null;
    const V = (x={})=> Object.assign({a, lo, hi, mid, sorted}, x);
    const vars = ()=> ({lo, hi, mid: mid==null ? '—' : mid, target:t});
    T.s('init', `The list was sorted, then turned round. Look for ${t} between both ends.`, vars(), V());
    for(;;){
      sorted = null;
      T.s('loop', lo <= hi ? `${hi - lo + 1} value${hi - lo ? 's are' : ' is'} still possible.` : 'Nothing is left to search.', vars(), V());
      if(lo > hi) break;
      mid = Math.floor((lo + hi)/2);
      T.s('mid', `The middle is position ${mid}, holding ${a[mid]}.`, vars(), V());
      T.op('cmp'); const hit = a[mid]===t;
      T.s('hit', hit ? `${a[mid]} is the target.` : `${a[mid]} is not ${t}.`, vars(), V({hit}));
      if(hit){ T.s('found', `Found ${t} at position <b>${mid}</b>.`, vars(), V({hit:1})); T.s('call', `print shows <b>${mid}</b>.`, vars(), V({hit:1})); return String(mid); }
      T.op('cmp'); const left = a[lo] <= a[mid]; sorted = left ? [lo, mid] : [mid, hi];
      T.s('half', left ? `${a[lo]} ≤ ${a[mid]}: the left half, ${a[lo]} to ${a[mid]}, is in order. The turn is somewhere on the right.` : `${a[lo]} > ${a[mid]}: the turn is on the left, so the right half, ${a[mid]} to ${a[hi]}, is in order.`, vars(), V());
      if(left){ T.op('cmp', 2); const inl = a[lo] <= t && t < a[mid];
        T.s('inl', inl ? `${t} lies between ${a[lo]} and ${a[mid]}, inside the ordered half.` : `${t} is not between ${a[lo]} and ${a[mid]}, so it cannot be in the ordered half.`, vars(), V());
        if(inl){ hi = mid - 1; T.s('goleft', 'Keep the left half; throw away the rest.', vars(), V()); }
        else { lo = mid + 1; T.s('goright', 'Throw away the left half; keep searching on the right.', vars(), V()); }
      } else { T.op('cmp', 2); const inr = a[mid] < t && t <= a[hi];
        T.s('inr', inr ? `${t} lies between ${a[mid]} and ${a[hi]}, inside the ordered half.` : `${t} is not between ${a[mid]} and ${a[hi]}, so it cannot be in the ordered half.`, vars(), V());
        if(inr){ lo = mid + 1; T.s('goright2', 'Keep the right half; throw away the rest.', vars(), V()); }
        else { hi = mid - 1; T.s('goleft2', 'Throw away the right half; keep searching on the left.', vars(), V()); }
      }
    }
    mid = null;
    T.s('none', `${t} is not in the list. Return <b>-1</b>.`, vars(), V());
    T.s('call', 'print shows <b>-1</b>.', vars(), V());
    return '-1';
  },
  view(s){
    const cls = {}, ptr = {};
    s.a.forEach((_, k)=>{ if(k < s.lo || k > s.hi) cls[k] = 'dim'; else if(s.sorted && k >= s.sorted[0] && k <= s.sorted[1]) cls[k] = 'win'; });
    if(s.lo < s.a.length) alPtr(ptr, s.lo, 'lo'); if(s.hi >= 0) alPtr(ptr, s.hi, 'hi');
    if(s.mid!=null){ alAdd(cls, s.mid, s.hit ? 'found' : 'cur'); alPtr(ptr, s.mid, 'mid'); }
    return `<div class="lx-wrap">${alCells(s.a, {cls, ptr, label:'Rotated list'})}<p class="lx-note">${s.sorted ? `the shaded half is in order` : '&nbsp;'}</p></div>`;
  },
  gen:(n, kind)=>{ const s = dsRange(n).map(i=> 2*i), k = Math.floor(n/3), a = [...s.slice(k), ...s.slice(0, k)]; return {nums:a, target: kind==='best' ? a[Math.floor((n - 1)/2)] : kind==='worst' ? -1 : a[n - 1]}; },
  count:I=>{ const a = I.nums, t = I.target; let lo = 0, hi = a.length - 1, c = 0;
    while(lo <= hi){ const mid = Math.floor((lo + hi)/2); c++; if(a[mid]===t) return {cmp:c}; c++;
      if(a[lo] <= a[mid]){ c += 2; if(a[lo] <= t && t < a[mid]) hi = mid - 1; else lo = mid + 1; } else { c += 2; if(a[mid] < t && t <= a[hi]) lo = mid + 1; else hi = mid - 1; } }
    return c ? {cmp:c} : {}; },
});

/* ---------------- Searching a sorted matrix ---------------- */
export function mxRows(I){ const r = []; for(let i = 0; i < I.nums.length; i += I.cols) r.push(I.nums.slice(i, i + I.cols)); return r; }
export const pyMat = m => '[' + m.map(pyList).join(', ') + ']';
alDef({ id:'matrix-search', group:'Searching', title:'Search a sorted matrix',
  blurb:'Rows and columns both grow. Start in the top-right corner: every comparison throws away a whole row or a whole column.',
  time:'O(rows + cols)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Each step moves one column left or one row down and never comes back, so there are at most rows + cols steps: O(r + c). Checking every cell would be O(r·c).',
  inputs:[{k:'nums', label:'Values, row by row', type:'ints', def:'1, 4, 7, 11, 2, 5, 8, 12, 3, 6, 9, 16, 10, 13, 14, 17', min:1, max:30, lo:-99, hi:999}, {k:'cols', label:'Columns', type:'int', def:'4', lo:1, hi:6}, {k:'target', label:'Find', type:'int', def:'9', lo:-99, hi:999}],
  check:I=>{ if(I.nums.length % I.cols) return `Values: give a whole number of rows of ${I.cols}.`; const m = mxRows(I);
    for(let r = 0; r < m.length; r++) for(let c = 0; c < I.cols; c++){ if(c && m[r][c] < m[r][c - 1]) return `Values: row ${r} must grow from left to right.`; if(r && m[r][c] < m[r - 1][c]) return `Values: column ${c} must grow from top to bottom.`; }
    return m.length > 5 ? 'Values: at most 5 rows.' : ''; },
  rand:()=>{ const R = 3 + Math.floor(Math.random()*2), C = 3 + Math.floor(Math.random()*2), m = [];
    for(let r = 0; r < R; r++) for(let c = 0; c < C; c++) m.push(r*7 + c*5 + Math.floor(Math.random()*3) + (r && c ? 0 : 0));
    const fixed = []; for(let r = 0; r < R; r++) for(let c = 0; c < C; c++){ let v = m[r*C + c]; if(c) v = Math.max(v, fixed[r*C + c - 1]); if(r) v = Math.max(v, fixed[(r - 1)*C + c]); fixed.push(v); }
    return {nums:fixed.join(', '), cols:String(C), target:String(Math.random() < .75 ? fixed[Math.floor(Math.random()*fixed.length)] : fixed[fixed.length - 1] + 1)}; },
  src:`
def search(matrix, target):
    r = 0                          #@init
    c = len(matrix[0]) - 1
    while r < len(matrix) and c >= 0:   #@loop
        v = matrix[r][c]
        if v == target:            #@hit
            return [r, c]          #@found
        if v > target:             #@big
            c -= 1                 #@left
        else:
            r += 1                 #@down
    return [-1, -1]                #@none

print(search([[1, 4, 7, 11], [2, 5, 8, 12], [3, 6, 9, 16], [10, 13, 14, 17]], 9))   #@call`,
  call: I=> `print(search(${pyMat(mxRows(I))}, ${I.target}))`,
  java:`
import java.util.*;

public class Main {
    static int[] search(int[][] matrix, int target) {
        int r = 0;                                      //@init
        int c = matrix[0].length - 1;
        while (r < matrix.length && c >= 0) {           //@loop
            int v = matrix[r][c];
            if (v == target) {                          //@hit
                return new int[]{r, c};                 //@found
            }
            if (v > target) {                           //@big
                c--;                                    //@left
            } else {
                r++;                                    //@down
            }
        }
        return new int[]{-1, -1};                       //@none
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(search(new int[][]{{1, 4, 7, 11}, {2, 5, 8, 12}, {3, 6, 9, 16}, {10, 13, 14, 17}}, 9)));   //@call
    }
}`,
  jcall: I=> `System.out.println(Arrays.toString(search(new int[][]{${mxRows(I).map(r=> '{' + r.join(', ') + '}').join(', ')}}, ${I.target})));`,
  pseudo:`
function search(matrix, target)
    r ← 0, c ← last column                   #@init
    while r is a row and c is a column       #@loop
        if matrix[r][c] = target             #@hit
            return [r, c]                    #@found
        if matrix[r][c] > target             #@big
            c ← c − 1                        #@left
        else r ← r + 1                       #@down
    return [−1, −1]                          #@none

print search(matrix, target)                 #@call`,
  trace(I, T){
    const m = mxRows(I), R = m.length, C = I.cols, t = I.target; let r = 0, c = C - 1, cutR = 0, cutC = C;
    const V = (x={})=> Object.assign({m, r, c, cutR, cutC}, x);
    const vars = ()=> ({r, c, value: r < R && c >= 0 ? m[r][c] : '—', target:t});
    T.s('init', `Start in the top-right corner. Everything to its left is smaller; everything below it is bigger.`, vars(), V());
    for(;;){
      const go = r < R && c >= 0;
      T.s('loop', go ? `Look at ${m[r][c]}.` : 'You walked off the grid.', vars(), V());
      if(!go) break;
      T.op('cmp'); const hit = m[r][c]===t;
      T.s('hit', hit ? `${m[r][c]} is the target.` : `${m[r][c]} is not ${t}.`, vars(), V({hit}));
      if(hit){ T.s('found', `Found ${t} at row ${r}, column ${c}.`, vars(), V({hit:1})); T.s('call', `print shows <b>[${r}, ${c}]</b>.`, vars(), V({hit:1})); return `[${r}, ${c}]`; }
      T.op('cmp'); const big = m[r][c] > t;
      T.s('big', big ? `${m[r][c]} is bigger than ${t}. Everything below it in this column is bigger still.` : `${m[r][c]} is smaller than ${t}. Everything to its left in this row is smaller still.`, vars(), V());
      if(big){ c--; cutC = c + 1; T.s('left', `Cross out that whole column and step left.`, vars(), V()); }
      else { r++; cutR = r; T.s('down', `Cross out that whole row and step down.`, vars(), V()); }
    }
    T.s('none', `${t} is not in the grid.`, vars(), V());
    T.s('call', 'print shows <b>[-1, -1]</b>.', vars(), V());
    return '[-1, -1]';
  },
  view(s){
    const rows = s.m.map((row, r)=>{ const cls = {}, ptr = {};
      row.forEach((_, c)=>{ if(r < s.cutR || c >= s.cutC) cls[c] = 'dim'; });
      if(r===s.r && s.c >= 0){ alAdd(cls, s.c, s.hit ? 'found' : 'cur'); alPtr(ptr, s.c, 'here'); }
      return `<div class="lx-rowl"><i>row ${r}</i>${alCells(row, {cls, ptr, label:'Row ' + r, noIdx: r < s.m.length - 1})}</div>`; });
    return `<div class="lx-grid">${rows.join('')}</div>`;
  },
  gen:(n, kind)=>{ let C = Math.max(1, Math.floor(Math.sqrt(n))); while(n % C) C--; const R = n/C, nums = []; for(let r = 0; r < R; r++) for(let c = 0; c < C; c++) nums.push(r*C + c);
    return {nums, cols:C, target: kind==='best' ? C - 1 : kind==='worst' ? -1 : nums[Math.floor(nums.length/2)]}; },
  count:I=>{ const m = mxRows(I), t = I.target; let r = 0, c = I.cols - 1, k = 0; while(r < m.length && c >= 0){ k++; if(m[r][c]===t) return {cmp:k}; k++; if(m[r][c] > t) c--; else r++; } return k ? {cmp:k} : {}; },
});

/* ---------------- Peak element ---------------- */
alDef({ id:'peak-search', group:'Searching', title:'Find a peak',
  blurb:'A peak is bigger than its neighbours. Look at the middle: if the ground rises to the right, a peak must be on the right. Halve the range every time.',
  time:'O(log n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Each comparison of mid with mid + 1 halves the range, so log₂ n comparisons find a peak. Walking from the left until the values fall would be O(n).',
  inputs:[{k:'nums', label:'Values (neighbours differ)', type:'ints', def:'1, 3, 4, 7, 5, 2, 6, 8, 3', min:1, max:12, lo:0, hi:99}],
  check:I=> I.nums.some((x, i)=> i && x===I.nums[i - 1]) ? 'Values: two neighbours are equal; make every neighbour different.' : '',
  rand:()=>{ const a = [Math.floor(Math.random()*40)]; const n = 7 + Math.floor(Math.random()*5); while(a.length < n){ const x = Math.floor(Math.random()*60); if(x!==a[a.length - 1]) a.push(x); } return {nums:a.join(', ')}; },
  src:`
def find_peak(nums):
    lo = 0                         #@init
    hi = len(nums) - 1
    while lo < hi:                 #@loop
        mid = (lo + hi) // 2       #@mid
        if nums[mid] < nums[mid + 1]:   #@cmp
            lo = mid + 1           #@up
        else:
            hi = mid               #@down
    return lo                      #@ret

print(find_peak([1, 3, 4, 7, 5, 2, 6, 8, 3]))   #@call`,
  call: I=> `print(find_peak(${pyList(I.nums)}))`,
  java:`
public class Main {
    static int findPeak(int[] nums) {
        int lo = 0;                                     //@init
        int hi = nums.length - 1;
        while (lo < hi) {                               //@loop
            int mid = (lo + hi) / 2;                    //@mid
            if (nums[mid] < nums[mid + 1]) {            //@cmp
                lo = mid + 1;                           //@up
            } else {
                hi = mid;                               //@down
            }
        }
        return lo;                                      //@ret
    }

    public static void main(String[] args) {
        System.out.println(findPeak(new int[]{1, 3, 4, 7, 5, 2, 6, 8, 3}));   //@call
    }
}`,
  jcall: I=> `System.out.println(findPeak(${jArr(I.nums)}));`,
  pseudo:`
function find_peak(nums)
    lo ← 0, hi ← n − 1                       #@init
    while lo < hi                            #@loop
        mid ← (lo + hi) div 2                #@mid
        if nums[mid] < nums[mid + 1]         #@cmp
            lo ← mid + 1                     #@up
        else
            hi ← mid                         #@down
    return lo                                #@ret

print find_peak(nums)                        #@call`,
  trace(I, T){
    const a = I.nums; let lo = 0, hi = a.length - 1, mid = null;
    const V = (x={})=> Object.assign({a, lo, hi, mid}, x);
    const vars = ()=> ({lo, hi, mid: mid==null ? '—' : mid});
    T.s('init', 'Outside the list counts as lower than everything, so a peak always exists. Search the whole list.', vars(), V());
    for(;;){
      T.s('loop', lo < hi ? `A peak is somewhere from position ${lo} to ${hi}.` : `Only position ${lo} is left: it must be a peak.`, vars(), V());
      if(lo >= hi) break;
      mid = Math.floor((lo + hi)/2); T.s('mid', `Stand on position ${mid}, height ${a[mid]}.`, vars(), V());
      T.op('cmp'); const up = a[mid] < a[mid + 1];
      T.s('cmp', up ? `The next value, ${a[mid + 1]}, is higher: the ground rises to the right.` : `The next value, ${a[mid + 1]}, is lower: the ground falls to the right.`, vars(), V({look:1}));
      if(up){ lo = mid + 1; T.s('up', `Walking uphill to the right must reach a peak before the list ends. Throw away the left side.`, vars(), V()); }
      else { hi = mid; T.s('down', `Position ${mid} or something to its left is a peak: going left from ${a[mid]} you climb or are already on top. Throw away the right side.`, vars(), V()); }
    }
    mid = null;
    T.s('ret', `${a[lo]} at position <b>${lo}</b> is a peak: higher than its neighbours.`, vars(), V({peak:lo}));
    T.s('call', `print shows <b>${lo}</b>.`, vars(), V({peak:lo}));
    return String(lo);
  },
  view(s){
    const cls = {}, ptr = {};
    s.a.forEach((_, k)=>{ if(k < s.lo || k > s.hi) cls[k] = 'dim'; });
    alPtr(ptr, s.lo, 'lo'); if(s.hi!==s.lo) alPtr(ptr, s.hi, 'hi');
    if(s.mid!=null){ alAdd(cls, s.mid, 'cur'); alPtr(ptr, s.mid, 'mid'); if(s.look) alAdd(cls, s.mid + 1, 'best'); }
    if(s.peak!=null) alAdd(cls, s.peak, 'done');
    return alBars(s.a, {cls, ptr, label:'Heights'});
  },
  gen:(n, kind)=> ({nums: kind==='worst' ? dsRange(n) : kind==='best' ? dsRange(n).map(i=> n - i) : dsRange(n).map(i=> (i*37) % 101 + (i % 2))}),
  count:I=>{ const a = I.nums; let lo = 0, hi = a.length - 1, c = 0; while(lo < hi){ const mid = Math.floor((lo + hi)/2); c++; if(a[mid] < a[mid + 1]) lo = mid + 1; else hi = mid; } return c ? {cmp:c} : {}; },
});
