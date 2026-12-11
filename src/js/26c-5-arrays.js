/* 26c-5-arrays.js: lessons for arrays and strings (suffix sums, walking a matrix in a spiral, the Dutch national flag,
   run-length compression, string matching, KMP), memory and references, and grouping with a hash map. */
import { esc } from './00-core.js';
import { alAdd, alCells, alPtr, scChip, scFly } from './20k-scenes.js';
import { alDef, alRint, pyList, pyStrList } from './21-algo.js';
import { dsRange, jArr } from './26-dsa-code.js';
import { lxOut, lxScene, lxTokens, lxTray } from './26c-0-kit.js';
import { mxRows, pyMat } from './26c-3-search.js';

export const pyStrQ = s => `"${s}"`;
export const jStrList = 'static String show(List<String> a) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < a.size(); i++) sb.append(i > 0 ? ", " : "").append("\'").append(a.get(i)).append("\'"); return sb.append("]").toString(); }';

/* ---------------- Suffix sums: the balance point ---------------- */
alDef({ id:'pivot-suffix', group:'Arrays and strings', title:'Suffix sums: the balance point',
  blurb:'Add up the list from the right once, so the sum of everything after any position is ready to read. Then walk from the left keeping a running sum.',
  time:'O(n)', space:'O(n)', ops:'Additions', opk:'add',
  cost:'Building the suffix sums is n additions; the walk is at most n comparisons and n additions: O(n). Adding up both sides afresh at every position would be O(n²).',
  inputs:[{k:'nums', label:'Values', type:'ints', def:'1, 7, 3, 6, 5, 6', min:1, max:10, lo:-50, hi:50}],
  rand:()=>{ const a = alRint(5 + Math.floor(Math.random()*3), 1, 9); if(Math.random() < .7){ const p = 1 + Math.floor(Math.random()*(a.length - 2)); const l = a.slice(0, p).reduce((x, y)=> x + y, 0), r = a.slice(p + 2).reduce((x, y)=> x + y, 0); if(l > r) a.splice(p + 1, 0, 0), a.push(l - r); else a.unshift(r - l); } return {nums:a.slice(0, 10).join(', ')}; },
  src:`
def pivot_index(nums):
    n = len(nums)
    suffix = [0] * (n + 1)         #@init
    for i in range(n - 1, -1, -1):
        suffix[i] = suffix[i + 1] + nums[i]   #@suf
    left = 0                       #@scan
    for i in range(n):
        if left == suffix[i + 1]:  #@cmp
            return i               #@found
        left += nums[i]            #@add
    return -1                      #@none

print(pivot_index([1, 7, 3, 6, 5, 6]))   #@call`,
  call: I=> `print(pivot_index(${pyList(I.nums)}))`,
  java:`
public class Main {
    static int pivotIndex(int[] nums) {
        int n = nums.length;
        int[] suffix = new int[n + 1];                  //@init
        for (int i = n - 1; i >= 0; i--) {
            suffix[i] = suffix[i + 1] + nums[i];        //@suf
        }
        int left = 0;                                   //@scan
        for (int i = 0; i < n; i++) {
            if (left == suffix[i + 1]) {                //@cmp
                return i;                               //@found
            }
            left += nums[i];                            //@add
        }
        return -1;                                      //@none
    }

    public static void main(String[] args) {
        System.out.println(pivotIndex(new int[]{1, 7, 3, 6, 5, 6}));   //@call
    }
}`,
  jcall: I=> `System.out.println(pivotIndex(${jArr(I.nums)}));`,
  pseudo:`
function pivot_index(nums)
    suffix ← n + 1 zeros                     #@init
    for i ← n − 1 down to 0
        suffix[i] ← suffix[i + 1] + nums[i]  #@suf
    left ← 0                                 #@scan
    for i ← 0 to n − 1
        if left = suffix[i + 1]              #@cmp
            return i                         #@found
        left ← left + nums[i]                #@add
    return −1                                #@none

print pivot_index(nums)                      #@call`,
  trace(I, T){
    const a = I.nums, n = a.length, suf = Array(n + 1).fill(0); let i = null, left = null, phase = 1, fly = null, done = n;
    const V = (x={})=> Object.assign({a, suf:[...suf], i, left, phase, fly, done}, x);
    const vars = ()=> ({i: i==null ? '—' : i, left: left==null ? '—' : left, suffix:pyList(suf)});
    T.s('init', `suffix[i] will hold the sum of everything from position i to the end. The extra last cell is 0: nothing comes after the end.`, vars(), V());
    for(let k = n - 1; k >= 0; k--){ i = k; suf[k] = suf[k + 1] + a[k]; T.op('add'); done = k; fly = [{from:'ps-a' + k, to:'ps-s' + k, text:String(a[k])}];
      T.s('suf', `suffix[${k}] = ${a[k]} + ${suf[k + 1]} = ${suf[k]}: one addition, reusing the sum to its right.`, vars(), V()); }
    fly = null; phase = 2; i = null; left = 0;
    T.s('scan', 'Now walk from the left with a running total of everything before the current position.', vars(), V());
    for(let k = 0; k < n; k++){
      i = k; T.op('cmp'); const ok = left===suf[k + 1];
      T.s('cmp', `At position ${k}: left of it adds up to ${left}, right of it adds up to ${suf[k + 1]} (read straight from suffix). ${ok ? 'They balance.' : 'Not equal.'}`, vars(), V({ok}));
      if(ok){ T.s('found', `Position <b>${k}</b> is the balance point.`, vars(), V({ok:1})); T.s('call', `print shows <b>${k}</b>.`, vars(), V({ok:1})); return String(k); }
      left += a[k]; T.op('add'); fly = [{from:'ps-a' + k, to:'ps-left', text:String(a[k])}];
      T.s('add', `Move on: add ${a[k]} to the left total, now ${left}.`, vars(), V()); fly = null;
    }
    i = null;
    T.s('none', 'No position balances. Return <b>-1</b>.', vars(), V());
    T.s('call', 'print shows <b>-1</b>.', vars(), V());
    return '-1';
  },
  view(s){
    const ac = {}, ap = {}, sc = {}, sp = {};
    if(s.i!=null){ alAdd(ac, s.i, s.ok ? 'found' : 'cur'); alPtr(ap, s.i, 'i'); }
    if(s.phase===2 && s.i!=null){ for(let k = 0; k < s.i; k++) alAdd(ac, k, 'win'); sc[s.i + 1] = 'best'; }
    if(s.phase===1) s.suf.forEach((_, k)=>{ if(k < s.done) sc[k] = 'dim'; else if(k===s.i) sc[k] = 'found'; });
    return `<div class="lx-wrap">${lxTray('nums', s.a, {cls:ac, ptr:ap, keys:s.a.map((_, k)=> 'ps-a' + k)})}${lxTray('suffix', s.suf, {cls:sc, keys:s.suf.map((_, k)=> 'ps-s' + k), sub:'sum from here to the end'})}
      ${s.left!=null ? `<div class="lx-pair">${scChip('ps-left', 'left total', s.left)}${s.i!=null ? scChip('ps-right', 'right total', s.suf[s.i + 1], s.ok ? 'good' : '') : ''}</div>` : ''}${scFly(s.fly)}</div>`;
  },
  gen:(n, kind)=> ({nums: kind==='best' ? [0, ...Array(Math.max(0, n - 1)).fill(0)] : dsRange(n).map(i=> i % 7 + 1)}),
  count:I=>{ const a = I.nums, n = a.length, suf = Array(n + 1).fill(0); let c = {add:n, cmp:0}; for(let k = n - 1; k >= 0; k--) suf[k] = suf[k + 1] + a[k];
    let left = 0; for(let k = 0; k < n; k++){ c.cmp++; if(left===suf[k + 1]) break; left += a[k]; c.add++; } return c; },
});

/* ---------------- Matrix traversal: the spiral ---------------- */
alDef({ id:'spiral', group:'Arrays and strings', title:'Walk a matrix in a spiral',
  blurb:'Keep four walls: top, bottom, left and right. Walk along the top wall, down the right, back along the bottom and up the left, moving each wall in after you pass it.',
  time:'O(r·c)', space:'O(1) besides the output', ops:'Reads', opk:'read',
  cost:'Every cell is read exactly once and each wall moves in once per lap: O(r·c). Only four wall indexes are kept.',
  inputs:[{k:'nums', label:'Values, row by row', type:'ints', def:'1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12', min:1, max:30, lo:-99, hi:999}, {k:'cols', label:'Columns', type:'int', def:'4', lo:1, hi:6}],
  check:I=> I.nums.length % I.cols ? `Values: give a whole number of rows of ${I.cols}.` : I.nums.length/I.cols > 5 ? 'Values: at most 5 rows.' : '',
  rand:()=>{ const C = 3 + Math.floor(Math.random()*3), R = 2 + Math.floor(Math.random()*3); return {nums:dsRange(R*C).map(i=> i + 1).join(', '), cols:String(C)}; },
  src:`
def spiral(matrix):
    out = []                       #@init
    top, bottom = 0, len(matrix) - 1
    left, right = 0, len(matrix[0]) - 1
    while top <= bottom and left <= right:   #@loop
        for c in range(left, right + 1):
            out.append(matrix[top][c])       #@east
        top += 1
        for r in range(top, bottom + 1):
            out.append(matrix[r][right])     #@south
        right -= 1
        if top <= bottom:
            for c in range(right, left - 1, -1):
                out.append(matrix[bottom][c])   #@west
            bottom -= 1
        if left <= right:
            for r in range(bottom, top - 1, -1):
                out.append(matrix[r][left])  #@north
            left += 1
    return out                     #@ret

print(spiral([[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]))   #@call`,
  call: I=> `print(spiral(${pyMat(mxRows(I))}))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> spiral(int[][] m) {
        List<Integer> out = new ArrayList<>();          //@init
        int top = 0, bottom = m.length - 1, left = 0, right = m[0].length - 1;
        while (top <= bottom && left <= right) {        //@loop
            for (int c = left; c <= right; c++) out.add(m[top][c]);      //@east
            top++;
            for (int r = top; r <= bottom; r++) out.add(m[r][right]);    //@south
            right--;
            if (top <= bottom) {
                for (int c = right; c >= left; c--) out.add(m[bottom][c]);   //@west
                bottom--;
            }
            if (left <= right) {
                for (int r = bottom; r >= top; r--) out.add(m[r][left]);     //@north
                left++;
            }
        }
        return out;                                     //@ret
    }

    public static void main(String[] args) {
        System.out.println(spiral(new int[][]{{1, 2, 3, 4}, {5, 6, 7, 8}, {9, 10, 11, 12}}));   //@call
    }
}`,
  jcall: I=> `System.out.println(spiral(new int[][]{${mxRows(I).map(r=> '{' + r.join(', ') + '}').join(', ')}}));`,
  pseudo:`
function spiral(matrix)
    out ← empty; top, bottom, left, right ← the four edges   #@init
    while top ≤ bottom and left ≤ right      #@loop
        read the top row, left to right; top ← top + 1       #@east
        read the right column, downwards; right ← right − 1  #@south
        if rows remain: read the bottom row, right to left; bottom ← bottom − 1   #@west
        if columns remain: read the left column, upwards; left ← left + 1         #@north
    return out                               #@ret

print spiral(matrix)                         #@call`,
  trace(I, T){
    const m = mxRows(I), R = m.length, C = I.cols, seen = m.map(r=> r.map(()=> false)), out = [];
    let top = 0, bottom = R - 1, left = 0, right = C - 1, at = null, fly = null;
    const V = (x={})=> Object.assign({m, seen:seen.map(r=> [...r]), out:[...out], top, bottom, left, right, at, fly}, x);
    const vars = ()=> ({top, bottom, left, right, out:pyList(out)});
    const read = (r, c, tag, dir)=>{ seen[r][c] = true; out.push(m[r][c]); at = [r, c]; T.op('read'); fly = [{from:`sp${r}-${c}`, to:'sp-o' + (out.length - 1), text:String(m[r][c])}];
      T.s(tag, `${dir}: read ${m[r][c]}.`, vars(), V()); fly = null; };
    T.s('init', `Four walls mark the part not read yet: rows ${top} to ${bottom}, columns ${left} to ${right}.`, vars(), V());
    for(;;){
      at = null;
      T.s('loop', top <= bottom && left <= right ? `Still unread: rows ${top}–${bottom}, columns ${left}–${right}. Go round once more.` : 'The walls have crossed: every cell has been read.', vars(), V());
      if(!(top <= bottom && left <= right)) break;
      for(let c = left; c <= right; c++) read(top, c, 'east', 'Along the top wall');
      top++;
      for(let r = top; r <= bottom; r++) read(r, right, 'south', 'Down the right wall');
      right--;
      if(top <= bottom){ for(let c = right; c >= left; c--) read(bottom, c, 'west', 'Back along the bottom wall'); bottom--; }
      if(left <= right){ for(let r = bottom; r >= top; r--) read(r, left, 'north', 'Up the left wall'); left++; }
    }
    T.s('ret', `All ${R*C} cells read in spiral order.`, vars(), V());
    T.s('call', `print shows <b>${pyList(out)}</b>.`, vars(), V());
    return pyList(out);
  },
  view(s){
    const rows = s.m.map((row, r)=>{ const cls = {}, ptr = {};
      row.forEach((_, c)=>{ if(s.seen[r][c]) cls[c] = 'done'; else if(r < s.top || r > s.bottom || c < s.left || c > s.right) cls[c] = 'dim'; });
      if(s.at && s.at[0]===r){ alAdd(cls, s.at[1], 'cur'); alPtr(ptr, s.at[1], 'here'); }
      return `<div class="lx-rowl"><i>${r===s.top ? 'top' : r===s.bottom ? 'bottom' : ''}</i>${alCells(row, {cls, ptr, keys:row.map((_, c)=> `sp${r}-${c}`), label:'Row ' + r, noIdx:1})}</div>`; });
    return `<div class="lx-wrap"><div class="lx-grid">${rows.join('')}</div><p class="lx-note">left wall at column <b>${s.left}</b> · right wall at column <b>${s.right}</b></p>${lxTray('out', s.out, {keys:s.out.map((_, k)=> 'sp-o' + k), small:1})}${scFly(s.fly)}</div>`;
  },
  gen:n=>{ let C = Math.max(1, Math.floor(Math.sqrt(n))); while(n % C) C--; return {nums:dsRange(n), cols:C}; },
  count:I=> ({read:I.nums.length}),
});

/* ---------------- The Dutch national flag ---------------- */
alDef({ id:'dutch-flag', group:'Arrays and strings', title:'Dutch national flag: three-way partition',
  blurb:'Sort a list of 0s, 1s and 2s in one pass. Everything left of lo is 0, everything right of hi is 2, and mid walks through the unknown middle.',
  time:'O(n)', space:'O(1)', ops:'Swaps', opk:'swap',
  cost:'Every step either moves mid on or moves hi back, so the unknown region shrinks by one each step: at most n steps, O(n), with at most n swaps and no extra list.',
  inputs:[{k:'nums', label:'Values (0, 1 or 2)', type:'ints', def:'2, 0, 2, 1, 1, 0, 1, 2, 0', min:1, max:12, lo:0, hi:2}],
  rand:()=>({nums: alRint(8 + Math.floor(Math.random()*4), 0, 2).join(', ')}),
  src:`
def sort_colors(nums):
    lo, mid, hi = 0, 0, len(nums) - 1   #@init
    while mid <= hi:               #@loop
        if nums[mid] == 0:         #@zero
            nums[lo], nums[mid] = nums[mid], nums[lo]
            lo += 1
            mid += 1
        elif nums[mid] == 1:       #@one
            mid += 1
        else:
            nums[mid], nums[hi] = nums[hi], nums[mid]   #@two
            hi -= 1
    return nums                    #@ret

print(sort_colors([2, 0, 2, 1, 1, 0, 1, 2, 0]))   #@call`,
  call: I=> `print(sort_colors(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static int[] sortColors(int[] nums) {
        int lo = 0, mid = 0, hi = nums.length - 1;      //@init
        while (mid <= hi) {                             //@loop
            if (nums[mid] == 0) {                       //@zero
                int t = nums[lo]; nums[lo] = nums[mid]; nums[mid] = t;
                lo++; mid++;
            } else if (nums[mid] == 1) {                //@one
                mid++;
            } else {
                int t = nums[mid]; nums[mid] = nums[hi]; nums[hi] = t;   //@two
                hi--;
            }
        }
        return nums;                                    //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(sortColors(new int[]{2, 0, 2, 1, 1, 0, 1, 2, 0})));   //@call
    }
}`,
  jcall: I=> `System.out.println(Arrays.toString(sortColors(${jArr(I.nums)})));`,
  pseudo:`
function sort_colors(nums)
    lo ← 0, mid ← 0, hi ← n − 1              #@init
    while mid ≤ hi                           #@loop
        if nums[mid] = 0: swap it to lo; lo, mid move on    #@zero
        else if nums[mid] = 1: mid moves on                 #@one
        else: swap it to hi; hi moves back                  #@two
    return nums                              #@ret

print sort_colors(nums)                      #@call`,
  trace(I, T){
    const a = I.nums.map((v, i)=> ({v, id:'f' + i})); let lo = 0, mid = 0, hi = a.length - 1;
    const V = (x={})=> Object.assign({a:a.map(z=> Object.assign({}, z)), lo, mid, hi}, x);
    const vars = ()=> ({lo, mid, hi, nums:pyList(a.map(z=> z.v))});
    T.s('init', 'Three zones will grow: 0s on the left (before lo), 2s on the right (after hi). Between mid and hi is still unknown.', vars(), V());
    for(;;){
      T.s('loop', mid <= hi ? `${hi - mid + 1} value${hi > mid ? 's' : ''} still unknown.` : 'Nothing unknown is left.', vars(), V());
      if(mid > hi) break;
      T.op('cmp'); const x = a[mid].v;
      if(x===0){ [a[lo], a[mid]] = [a[mid], a[lo]]; if(lo!==mid) T.op('swap'); lo++; mid++;
        T.s('zero', `It is a 0: swap it into the 0 zone at position ${lo - 1}. Both lo and mid move on.`, vars(), V()); }
      else { T.op('cmp');
        if(x===1){ mid++; T.s('one', 'It is a 1: it is already in the middle zone. mid moves on.', vars(), V()); }
        else { [a[mid], a[hi]] = [a[hi], a[mid]]; if(mid!==hi) T.op('swap'); hi--;
          T.s('two', `It is a 2: swap it to position ${hi + 1}, the front of the 2 zone. hi moves back. mid stays, because the value it just received is still unknown.`, vars(), V()); }
      }
    }
    T.s('ret', 'Three zones, one pass, no extra list.', vars(), V());
    T.s('call', `print shows <b>${pyList(a.map(z=> z.v))}</b>.`, vars(), V());
    return pyList(a.map(z=> z.v));
  },
  view(s){
    const cls = {}, ptr = {};
    s.a.forEach((z, k)=>{ cls[k] = 'c' + z.v + (k >= s.mid && k <= s.hi ? ' unk' : ''); });
    if(s.lo < s.a.length) alPtr(ptr, s.lo, 'lo'); if(s.mid < s.a.length && s.mid <= s.hi) { alPtr(ptr, s.mid, 'mid'); alAdd(cls, s.mid, 'cur'); } if(s.hi >= 0) alPtr(ptr, s.hi, 'hi');
    return `<div class="lx-wrap">${alCells(s.a.map(z=> z.v), {cls, ptr, keys:s.a.map(z=> z.id), label:'Values'})}<p class="lx-key"><span><i class="lxc0"></i>0s</span><span><i class="lxc1"></i>1s</span><span><i class="lxc2"></i>2s</span><span>dashed: not looked at yet</span></p></div>`;
  },
  gen:n=> ({nums: dsRange(n).map(i=> (i*5) % 3)}),
  count:I=>{ const a = [...I.nums], c = {cmp:0, swap:0}; let lo = 0, mid = 0, hi = a.length - 1;
    while(mid <= hi){ c.cmp++; if(a[mid]===0){ [a[lo], a[mid]] = [a[mid], a[lo]]; if(lo!==mid) c.swap++; lo++; mid++; } else { c.cmp++; if(a[mid]===1) mid++; else { [a[mid], a[hi]] = [a[hi], a[mid]]; if(mid!==hi) c.swap++; hi--; } } }
    const r = {}; Object.entries(c).forEach(([k, v])=>{ if(v) r[k] = v; }); return r; },
});

/* ---------------- String manipulation: run-length compression ---------------- */
alDef({ id:'rle', group:'Arrays and strings', title:'Run-length compression',
  blurb:'Turn aaabccdddd into a3b1c2d4: find each run of the same letter, write the letter and the run length, and join the pieces once at the end.',
  time:'O(n)', space:'O(n)', ops:'Reads', opk:'read',
  cost:'Each character is read once while measuring its run: O(n). Pieces are collected in a list and joined once. Adding to a string inside the loop would copy the growing string each time: O(n²) in the worst case.',
  inputs:[{k:'text', label:'Text (letters)', type:'str', def:'aaabccdddd', max:20, re:/^[a-zA-Z]+$/, reMsg:'use letters only'}],
  rand:()=>{ let s = ''; const k = 3 + Math.floor(Math.random()*3); for(let i = 0; i < k; i++) s += 'abcdxyz'[Math.floor(Math.random()*7)].repeat(1 + Math.floor(Math.random()*4)); return {text:s}; },
  src:`
def compress(text):
    parts = []                     #@init
    i = 0
    while i < len(text):           #@loop
        j = i
        while j < len(text) and text[j] == text[i]:   #@run
            j += 1
        parts.append(text[i] + str(j - i))   #@part
        i = j
    return "".join(parts)          #@ret

print(compress("aaabccdddd"))      #@call`,
  call: I=> `print(compress("${I.text}"))`,
  java:`
public class Main {
    static String compress(String text) {
        StringBuilder parts = new StringBuilder();      //@init
        int i = 0;
        while (i < text.length()) {                     //@loop
            int j = i;
            while (j < text.length() && text.charAt(j) == text.charAt(i)) {   //@run
                j++;
            }
            parts.append(text.charAt(i)).append(j - i); //@part
            i = j;
        }
        return parts.toString();                        //@ret
    }

    public static void main(String[] args) {
        System.out.println(compress("aaabccdddd"));     //@call
    }
}`,
  jcall: I=> `System.out.println(compress("${I.text}"));`,
  pseudo:`
function compress(text)
    parts ← empty list                       #@init
    i ← 0
    while i < length of text                 #@loop
        j ← i; while text[j] = text[i]: j ← j + 1   #@run
        add text[i] followed by (j − i) to parts      #@part
        i ← j
    return parts joined together             #@ret

print compress(text)                         #@call`,
  trace(I, T){
    const s = [...I.text], parts = []; let i = 0, j = null, fresh = false;
    const V = (x={})=> Object.assign({s, i, j, parts:[...parts], fresh}, x);
    const vars = ()=> ({i, j: j==null ? '—' : j, parts:pyStrList(parts)});
    T.s('init', 'Collect the pieces in a list. Strings cannot be changed in place, so joining once at the end avoids copying.', vars(), V());
    while(i < s.length){
      fresh = false; j = i;
      T.s('loop', `A new run starts at position ${i} with "${s[i]}".`, vars(), V());
      for(;;){
        if(j >= s.length){ break; }
        T.op('read'); const same = s[j]===s[i];
        T.s('run', same ? `"${s[j]}" at ${j} continues the run: ${j - i + 1} so far.` : `"${s[j]}" at ${j} is different: the run of "${s[i]}" ends.`, vars(), V({diff:!same}));
        if(!same) break; j++;
      }
      parts.push(s[i] + (j - i)); fresh = true; T.op('write');
      T.s('part', `Write "${s[i]}${j - i}".`, vars(), V());
      i = j;
    }
    fresh = false; j = null;
    const res = parts.join('');
    T.s('ret', `Join the ${parts.length} pieces once: "${res}".`, vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(v){
    const cls = {}, ptr = {};
    v.s.forEach((_, k)=>{ if(k < v.i) cls[k] = 'seen'; else if(v.j!=null && k >= v.i && k < v.j) cls[k] = 'win'; });
    if(v.i < v.s.length) alPtr(ptr, v.i, 'i');
    if(v.j!=null && v.j < v.s.length){ alAdd(cls, v.j, v.diff ? 'bad' : 'cur'); alPtr(ptr, v.j, 'j'); }
    return `<div class="lx-wrap">${alCells(v.s, {cls, ptr, label:'Text'})}${lxOut('pieces:', v.parts, {fresh:v.fresh})}</div>`;
  },
  gen:n=> ({text: dsRange(n).map(i=> 'ab'[Math.floor(i/3) % 2]).join('')}),
  count:I=>{ const s = I.text; let i = 0, r = 0, w = 0; while(i < s.length){ let j = i; while(j < s.length){ r++; if(s[j]!==s[i]) break; j++; } w++; i = j; } return {read:r, write:w}; },
});

/* ---------------- String matching: the natural way, then KMP ---------------- */
export const SM_IN = [{k:'text', label:'Text', type:'str', def:'abababcabababcab', max:20, re:/^[a-z]+$/, reMsg:'use lowercase letters'}, {k:'pat', label:'Pattern', type:'str', def:'ababc', max:8, re:/^[a-z]+$/, reMsg:'use lowercase letters'}];
export const smCheck = I=> I.pat.length > I.text.length ? 'Pattern: make it no longer than the text.' : '';
export const smRand = ()=>{ const p = ['aab', 'abab', 'aaab', 'abc'][Math.floor(Math.random()*4)]; let t = ''; while(t.length < 14) t += Math.random() < .3 ? p : 'ab'[Math.floor(Math.random()*2)]; return {text:t.slice(0, 18), pat:p}; };
/* the pattern drawn under the text, shifted to position s, so it slides along as s grows */
export function smRows(v){
  const n = v.t.length, tc = {}, pc = {}, row = Array(n).fill(''), keys = Array(n).fill(null).map((_, k)=> 'pg' + k);
  (v.hits || []).forEach(h=>{ for(let k = h; k < h + v.p.length; k++) alAdd(tc, k, 'found'); });
  if(v.s!=null) for(let k = 0; k < v.p.length && v.s + k < n; k++){ row[v.s + k] = v.p[k]; keys[v.s + k] = 'pp' + k; pc[v.s + k] = k < v.k ? 'found' : ''; }
  if(v.s!=null) for(let k = 0; k < n; k++) if(row[k]==='') pc[k] = 'hole';
  if(v.at!=null){ alAdd(tc, v.at, v.bad ? 'bad' : 'cur'); if(v.s!=null && v.at - v.s >= 0 && v.at - v.s < v.p.length) alAdd(pc, v.at, v.bad ? 'bad' : 'cur'); }
  return alCells(v.t.split(''), {cls:tc, label:'Text'}) + (v.s!=null ? alCells(row, {cls:pc, keys, label:'Pattern', noIdx:1}) : '');
}
alDef({ id:'naive-match', group:'Arrays and strings', title:'String matching: try every position',
  blurb:'Lay the pattern under the text at each position in turn and compare letter by letter until one differs.',
  time:'O(n·m)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'There are n − m + 1 positions and each may compare up to m letters before a mismatch: O(n·m). On text like aaaa…ab with pattern aaab almost every position compares nearly all m letters.',
  inputs:SM_IN, check:smCheck, rand:smRand,
  src:`
def find_all(text, pattern):
    hits = []                      #@init
    for s in range(len(text) - len(pattern) + 1):   #@shift
        k = 0
        while k < len(pattern) and text[s + k] == pattern[k]:   #@cmp
            k += 1
        if k == len(pattern):      #@full
            hits.append(s)         #@hit
    return hits                    #@ret

print(find_all("abababcabababcab", "ababc"))   #@call`,
  call: I=> `print(find_all("${I.text}", "${I.pat}"))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> findAll(String text, String pattern) {
        List<Integer> hits = new ArrayList<>();         //@init
        for (int s = 0; s + pattern.length() <= text.length(); s++) {   //@shift
            int k = 0;
            while (k < pattern.length() && text.charAt(s + k) == pattern.charAt(k)) {   //@cmp
                k++;
            }
            if (k == pattern.length()) {                //@full
                hits.add(s);                            //@hit
            }
        }
        return hits;                                    //@ret
    }

    public static void main(String[] args) {
        System.out.println(findAll("abababcabababcab", "ababc"));   //@call
    }
}`,
  jcall: I=> `System.out.println(findAll("${I.text}", "${I.pat}"));`,
  pseudo:`
function find_all(text, pattern)
    hits ← empty                             #@init
    for s ← 0 to n − m                       #@shift
        k ← 0
        while k < m and text[s + k] = pattern[k]: k ← k + 1   #@cmp
        if k = m                             #@full
            add s to hits                    #@hit
    return hits                              #@ret

print find_all(text, pattern)                #@call`,
  trace(I, T){
    const t = I.text, p = I.pat, n = t.length, m = p.length, hits = [];
    const V = (x={})=> Object.assign({t, p, hits:[...hits]}, x);
    T.s('init', `Look for every place "${p}" appears in the text.`, {hits:pyList(hits)}, V());
    for(let s = 0; s + m <= n; s++){
      T.s('shift', `Put the pattern under position ${s}.`, {s, hits:pyList(hits)}, V({s, k:0}));
      let k = 0;
      for(;;){
        if(k >= m) break;
        T.op('cmp'); const ok = t[s + k]===p[k];
        T.s('cmp', ok ? `"${t[s + k]}" matches "${p[k]}".` : `"${t[s + k]}" is not "${p[k]}". This position fails${k ? `, after ${k} matching letter${k > 1 ? 's' : ''} that will now be compared again` : ''}.`, {s, k, hits:pyList(hits)}, V({s, k, at:s + k, bad:!ok}));
        if(!ok) break; k++;
      }
      if(k===m){ hits.push(s); T.s('hit', `All ${m} letters match: "${p}" starts at ${s}.`, {s, hits:pyList(hits)}, V({s, k})); }
    }
    T.s('ret', `${hits.length} match${hits.length===1 ? '' : 'es'}.`, {hits:pyList(hits)}, V());
    T.s('call', `print shows <b>${pyList(hits)}</b>.`, {}, V());
    return pyList(hits);
  },
  view(v){ return `<div class="lx-wrap">${smRows(v)}${lxOut('found at:', v.hits)}</div>`; },
  gen:(n, kind)=> kind==='worst' ? {text:'a'.repeat(n), pat:'a'.repeat(Math.max(1, Math.min(n, 5) - 1)) + (n > 1 ? 'b' : '')} : {text:dsRange(n).map(i=> 'ab'[i % 2]).join(''), pat:'abb'.slice(0, Math.min(3, n))},
  count:I=>{ const t = I.text, p = I.pat; let c = 0; for(let s = 0; s + p.length <= t.length; s++){ let k = 0; while(k < p.length){ c++; if(t[s + k]!==p[k]) break; k++; } } return c ? {cmp:c} : {}; },
});

alDef({ id:'kmp', group:'Arrays and strings', title:'KMP string matching',
  blurb:'First learn, for each prefix of the pattern, how much of it is also its own ending. On a mismatch, use that to slide the pattern on without re-reading the text.',
  time:'O(n + m)', space:'O(m)', ops:'Comparisons', opk:'cmp',
  cost:'The text index i only moves forward. Every fall-back makes k smaller, and k grows by at most one per letter, so there are fewer than 2n comparisons in the search and fewer than 2m to build the table: O(n + m).',
  inputs:SM_IN, check:smCheck, rand:smRand,
  src:`
def kmp(text, pattern):
    lps = [0] * len(pattern)       #@init
    k = 0
    for i in range(1, len(pattern)):
        while k > 0 and pattern[i] != pattern[k]:   #@back
            k = lps[k - 1]
        if pattern[i] == pattern[k]:   #@ext
            k += 1
        lps[i] = k                 #@lps
    hits = []
    k = 0
    for i in range(len(text)):     #@scan
        while k > 0 and text[i] != pattern[k]:   #@fall
            k = lps[k - 1]
        if text[i] == pattern[k]:  #@match
            k += 1
        if k == len(pattern):      #@hit
            hits.append(i - k + 1)
            k = lps[k - 1]
    return hits                    #@ret

print(kmp("abababcabababcab", "ababc"))   #@call`,
  call: I=> `print(kmp("${I.text}", "${I.pat}"))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> kmp(String text, String pattern) {
        int m = pattern.length();
        int[] lps = new int[m];                         //@init
        int k = 0;
        for (int i = 1; i < m; i++) {
            while (k > 0 && pattern.charAt(i) != pattern.charAt(k)) {   //@back
                k = lps[k - 1];
            }
            if (pattern.charAt(i) == pattern.charAt(k)) {   //@ext
                k++;
            }
            lps[i] = k;                                 //@lps
        }
        List<Integer> hits = new ArrayList<>();
        k = 0;
        for (int i = 0; i < text.length(); i++) {       //@scan
            while (k > 0 && text.charAt(i) != pattern.charAt(k)) {   //@fall
                k = lps[k - 1];
            }
            if (text.charAt(i) == pattern.charAt(k)) {  //@match
                k++;
            }
            if (k == m) {                               //@hit
                hits.add(i - k + 1);
                k = lps[k - 1];
            }
        }
        return hits;                                    //@ret
    }

    public static void main(String[] args) {
        System.out.println(kmp("abababcabababcab", "ababc"));   //@call
    }
}`,
  jcall: I=> `System.out.println(kmp("${I.text}", "${I.pat}"));`,
  pseudo:`
function kmp(text, pattern)
    lps[i] ← length of the longest proper prefix of pattern[0..i] that is also its suffix   #@init
        on a mismatch, fall back: k ← lps[k − 1]          #@back
        on a match, extend: k ← k + 1                     #@ext
        lps[i] ← k                                        #@lps
    for each letter text[i]                  #@scan
        while k > 0 and text[i] ≠ pattern[k]: k ← lps[k − 1]   #@fall
        if text[i] = pattern[k]: k ← k + 1   #@match
        if k = m: record i − m + 1, k ← lps[k − 1]   #@hit
    return hits                              #@ret

print kmp(text, pattern)                     #@call`,
  trace(I, T){
    const t = I.text, p = I.pat, n = t.length, m = p.length, lps = Array(m).fill(0), hits = []; let phase = 1;
    const V = (x={})=> Object.assign({t, p, lps:[...lps], hits:[...hits], phase}, x);
    T.s('init', 'Step 1: for each prefix of the pattern, how long is the longest piece that is both its start and its end? That is how far you can keep matching after a mismatch.', {lps:pyList(lps)}, V({li:0}));
    let k = 0;
    for(let i = 1; i < m; i++){
      while(k > 0){ T.op('cmp'); if(p[i]===p[k]) break; const was = k; k = lps[k - 1];
        T.s('back', `"${p[i]}" ≠ "${p[was]}": fall back from ${was} to lps[${was - 1}] = ${k}.`, {i, k, lps:pyList(lps)}, V({li:i, lk:k})); }
      T.op('cmp'); const ok = p[i]===p[k];
      if(ok) k++;
      T.s('ext', ok ? `"${p[i]}" = "${p[k - 1]}": the matching start and end grow to ${k}.` : `"${p[i]}" ≠ "${p[k]}": nothing to extend.`, {i, k, lps:pyList(lps)}, V({li:i, lk:k}));
      lps[i] = k; T.s('lps', `lps[${i}] = ${k}: "${p.slice(0, i + 1)}" starts and ends with "${p.slice(0, k)}"${k ? '' : ' (nothing)'}.`, {i, k, lps:pyList(lps)}, V({li:i, lk:k}));
    }
    phase = 2; k = 0;
    for(let i = 0; i < n; i++){
      T.s('scan', `Text letter ${i}: "${t[i]}". ${k} letter${k===1 ? '' : 's'} of the pattern already match.`, {i, k, hits:pyList(hits)}, V({s:i - k, k, at:i}));
      while(k > 0){ T.op('cmp'); if(t[i]===p[k]) break; const was = k; k = lps[k - 1];
        T.s('fall', `"${t[i]}" ≠ "${p[was]}". The last ${was} letters read were "${p.slice(0, was)}", which ends with "${p.slice(0, k)}". Slide the pattern so that part lines up: ${k} letter${k===1 ? '' : 's'} still match, and the text is not read again.`, {i, k, hits:pyList(hits)}, V({s:i - k, k, at:i, bad:1})); }
      T.op('cmp'); const ok = t[i]===p[k];
      if(ok) k++;
      T.s('match', ok ? `"${t[i]}" matches: ${k} of ${m}.` : `"${t[i]}" ≠ "${p[k]}" and there is nothing to fall back to. Move on.`, {i, k, hits:pyList(hits)}, V({s: ok ? i - k + 1 : i + 1, k, at:i, bad:!ok}));
      if(k===m){ hits.push(i - m + 1); const s0 = i - m + 1; k = lps[k - 1];
        T.s('hit', `All ${m} letters match: found at ${s0}. Keep the ${k} letter${k===1 ? '' : 's'} that can start the next match.`, {i, k, hits:pyList(hits)}, V({s:i - k + 1, k, at:i})); }
    }
    T.s('ret', `${hits.length} match${hits.length===1 ? '' : 'es'}, and the text was read left to right once.`, {hits:pyList(hits)}, V());
    T.s('call', `print shows <b>${pyList(hits)}</b>.`, {}, V());
    return pyList(hits);
  },
  view(v){
    const lc = {}, lp = {}; if(v.li!=null){ lc[v.li] = 'cur'; lp[v.li] = ['i']; }
    if(v.phase===1){ const pc = {}; if(v.li!=null){ pc[v.li] = 'cur'; if(v.lk!=null && v.lk > 0) for(let q = 0; q < v.lk; q++) alAdd(pc, q, 'found'); }
      return `<div class="lx-wrap">${alCells(v.p.split(''), {cls:pc, label:'Pattern'})}${lxTray('lps', v.lps, {cls:lc, ptr:lp, sub:'how much of the start is also the end'})}</div>`; }
    return `<div class="lx-wrap">${smRows(v)}${lxTray('lps', v.lps, {small:1})}${lxOut('found at:', v.hits)}</div>`;
  },
  gen:(n, kind)=> kind==='worst' ? {text:'a'.repeat(n), pat:'a'.repeat(Math.max(1, Math.min(n, 5) - 1)) + (n > 1 ? 'b' : '')} : {text:dsRange(n).map(i=> 'ab'[i % 2]).join(''), pat:'abb'.slice(0, Math.min(3, n))},
  count:I=>{ const t = I.text, p = I.pat, m = p.length, lps = Array(m).fill(0); let c = 0, k = 0;
    for(let i = 1; i < m; i++){ while(k > 0){ c++; if(p[i]===p[k]) break; k = lps[k - 1]; } c++; if(p[i]===p[k]) k++; lps[i] = k; }
    k = 0; for(let i = 0; i < t.length; i++){ while(k > 0){ c++; if(t[i]===p[k]) break; k = lps[k - 1]; } c++; if(t[i]===p[k]) k++; if(k===m) k = lps[k - 1]; }
    return c ? {cmp:c} : {}; },
});

/* ---------------- Memory and references ---------------- */
alDef({ id:'references', group:'Foundations', title:'Names, objects and references',
  blurb:'A variable is a name tag tied to an object. b = a ties a second tag to the same list; list(a) makes a new list. Changing a list shows through every name tied to it.',
  time:'O(n) to copy, O(1) to share', space:'O(n) per copy', ops:'Copies', opk:'copy',
  cost:'b = a copies one reference, whatever the list holds: O(1). list(a) copies every item into a new list: O(n) time and O(n) memory.',
  inputs:[{k:'vals', label:'List', type:'ints', def:'1, 2, 3', min:1, max:5, lo:-99, hi:99}, {k:'x', label:'Value to append through b', type:'int', def:'4', lo:-99, hi:99}],
  rand:()=>({vals:alRint(2 + Math.floor(Math.random()*3), 1, 9).join(', '), x:String(1 + Math.floor(Math.random()*9))}),
  src:`
def demo(values, x):
    a = values                     #@alias
    b = a                          #@same
    c = list(a)                    #@copy
    b.append(x)                    #@mutate
    c.append(0)                    #@mutc
    n = len(a)                     #@num
    m = n
    m += 1                         #@rebind
    return (a, b, c, a is b, a is c, n, m)   #@ret

print(demo([1, 2, 3], 4))          #@call`,
  call: I=> `print(demo(${pyList(I.vals)}, ${I.x}))`,
  java:`
import java.util.*;

public class Main {
    static String demo(List<Integer> values, int x) {
        List<Integer> a = values;                       //@alias
        List<Integer> b = a;                            //@same
        List<Integer> c = new ArrayList<>(a);           //@copy
        b.add(x);                                       //@mutate
        c.add(0);                                       //@mutc
        int n = a.size();                               //@num
        int m = n;
        m += 1;                                         //@rebind
        return "(" + a + ", " + b + ", " + c + ", " + (a == b ? "True" : "False") + ", "
            + (a == c ? "True" : "False") + ", " + n + ", " + m + ")";   //@ret
    }

    public static void main(String[] args) {
        System.out.println(demo(new ArrayList<>(List.of(1, 2, 3)), 4));   //@call
    }
}`,
  jcall: I=> `System.out.println(demo(new ArrayList<>(List.of(${I.vals.join(', ')})), ${I.x}));`,
  pseudo:`
function demo(values, x)
    a ← values           (a names the same list)    #@alias
    b ← a                (b names the same list)    #@same
    c ← a new list with a's items                    #@copy
    append x to b        (seen through a and b)      #@mutate
    append 0 to c        (only c changes)            #@mutc
    n ← length of a                                  #@num
    m ← n, then m ← m + 1  (m names a new number)    #@rebind
    return (a, b, c, a is b, a is c, n, m)           #@ret

print demo(values, x)                                #@call`,
  trace(I, T){
    /* objects: L1 (the caller's list), L2 (the copy), numbers by value; names point at objects */
    const objs = {L1:[...I.vals]}, names = {values:'L1'}; let ch = null, nums = {};
    const V = (x={})=> Object.assign({objs:JSON.parse(JSON.stringify(objs)), names:Object.assign({}, names), nums:Object.assign({}, nums), ch}, x);
    const show = id => id.startsWith('N') ? id.slice(1) : pyList(objs[id]);
    const vars = ()=> Object.fromEntries(Object.entries(names).map(([k, id])=> [k, show(id)]));
    T.s('call', `The caller makes the list ${pyList(I.vals)} and passes it in. Inside, the name values is tied to that same list: nothing is copied.`, vars(), V());
    names.a = 'L1'; ch = 'a'; T.s('alias', 'a = values: a second name tag on the same list.', vars(), V());
    names.b = 'L1'; ch = 'b'; T.s('same', 'b = a: a third tag, still on the same one list. Copying a reference is instant, however big the list.', vars(), V());
    objs.L2 = [...objs.L1]; names.c = 'L2'; ch = 'c'; T.op('copy', objs.L1.length); T.g('aux', objs.L1.length);
    T.s('copy', `list(a) builds a new list and copies all ${objs.L1.length} items into it. c is tied to the new one.`, vars(), V({hot:'L2'}));
    objs.L1.push(I.x); ch = 'b'; T.op('write');
    T.s('mutate', `b.append(${I.x}) changes the list that b names. a and values name the same list, so they see ${I.x} too.`, vars(), V({hot:'L1'}));
    objs.L2.push(0); ch = 'c'; T.op('write');
    T.s('mutc', 'c.append(0) changes only the copy. The original list does not get a 0.', vars(), V({hot:'L2'}));
    const n = objs.L1.length; nums['N' + n] = n; names.n = 'N' + n; ch = 'n';
    T.s('num', `n = len(a) = ${n}. n names a number.`, vars(), V());
    names.m = 'N' + n; ch = 'm'; nums['N' + (n + 1)] = n + 1; names.m = 'N' + (n + 1); ch = 'm';
    T.s('rebind', `m = n, then m += 1. Numbers cannot be changed, so m is re-tied to a new number, ${n + 1}. n still says ${n}.`, vars(), V());
    ch = null;
    const res = `(${pyList(objs.L1)}, ${pyList(objs.L1)}, ${pyList(objs.L2)}, True, False, ${n}, ${n + 1})`;
    T.s('ret', 'a is b is True: one list, two names. a is c is False: same values, different lists.', vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    /* names on the left, objects on the right, a wire from each name to the object it is tied to */
    const nm = Object.keys(s.names), ob = [...Object.keys(s.objs), ...Object.keys(s.nums)].filter(id=> Object.values(s.names).includes(id));
    const nodes = [], links = [];
    nm.forEach((k, i)=> nodes.push({id:'nm-' + k, k:'nm-' + k, kind:'box', x:60, y:40 + i*62, t:k, w:86, h:40, cls: s.ch===k ? 'cur' : ''}));
    ob.forEach((id, i)=>{ const isL = !id.startsWith('N'), t = isL ? pyList(s.objs[id]) : id.slice(1);
      nodes.push({id:'ob-' + id, k:'ob-' + id, kind:'box', x:400, y:50 + i*90, t, w: isL ? Math.max(90, 18 + t.length*11) : 60, h:48, cls: s.hot===id ? 'new' : isL ? 'val' : '', top: isL ? (id==='L1' ? 'list (the original)' : 'list (the copy)') : 'number'}); });
    nm.forEach(k=> links.push({a:'nm-' + k, b:'ob-' + s.names[k], cls: s.ch===k ? 'new' : ''}));
    const H = Math.max(40 + nm.length*62, 50 + ob.length*90) + 10;
    return lxScene(nodes, links, {w:560, h:H, label:'Names and the objects they refer to', key:[['', 'refers to']]});
  },
  gen:n=> ({vals: dsRange(n), x:1}),
  count:I=> ({copy:I.vals.length, aux:I.vals.length, write:2}),
});

/* ---------------- Grouping patterns: anagram groups ---------------- */
export const GW_RE = /^\s*[a-z]{1,6}(\s+[a-z]{1,6}){0,7}\s*$/;
alDef({ id:'group-words', group:'Hashing', title:'Group words by a key',
  blurb:'Give every word a key that is the same for words that belong together: its letters sorted. Words with the same key land in the same group of a hash map.',
  time:'O(n · k log k)', space:'O(n · k)', ops:'Hash lookups', opk:'look',
  cost:'Each of the n words is sorted (k log k for k letters) and looked up once in the map (O(1) on average): O(n · k log k). Comparing every pair of words instead would be O(n² · k).',
  inputs:[{k:'text', label:'Words (lowercase, spaces between)', type:'str', def:'eat tea tan ate nat bat', max:60, re:GW_RE, reMsg:'use up to 8 lowercase words of up to 6 letters'}],
  rand:()=>{ const g = [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat', 'tab'], ['god', 'dog'], ['pots', 'stop', 'tops']]; const w = []; g.sort(()=> Math.random() - .5).slice(0, 3).forEach(x=> w.push(...x.slice(0, 1 + Math.floor(Math.random()*x.length)))); return {text:w.sort(()=> Math.random() - .5).slice(0, 8).join(' ')}; },
  src:`
def group_words(words):
    groups = {}                    #@init
    for w in words:                #@loop
        key = "".join(sorted(w))   #@key
        if key not in groups:      #@look
            groups[key] = []       #@new
        groups[key].append(w)      #@add
    return list(groups.values())   #@ret

print(group_words(["eat", "tea", "tan", "ate", "nat", "bat"]))   #@call`,
  call: I=> `print(group_words(${'[' + lxTokens(I.text).map(pyStrQ).join(', ') + ']'}))`,
  java:`
import java.util.*;

public class Main {
    static List<List<String>> groupWords(String[] words) {
        Map<String, List<String>> groups = new LinkedHashMap<>();   //@init
        for (String w : words) {                        //@loop
            char[] cs = w.toCharArray();                //@key
            Arrays.sort(cs);
            String key = new String(cs);
            if (!groups.containsKey(key)) {             //@look
                groups.put(key, new ArrayList<>());     //@new
            }
            groups.get(key).add(w);                     //@add
        }
        return new ArrayList<>(groups.values());        //@ret
    }

    ${jStrList}

    public static void main(String[] args) {
        List<List<String>> g = groupWords(new String[]{"eat", "tea", "tan", "ate", "nat", "bat"});   //@call
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < g.size(); i++) sb.append(i > 0 ? ", " : "").append(show(g.get(i)));
        System.out.println(sb.append("]"));
    }
}`,
  jcall: I=> `List<List<String>> g = groupWords(new String[]{${lxTokens(I.text).map(pyStrQ).join(', ')}});`,
  pseudo:`
function group_words(words)
    groups ← empty map from key to list      #@init
    for each word w                          #@loop
        key ← the letters of w, sorted       #@key
        if key is not in groups              #@look
            groups[key] ← empty list         #@new
        add w to groups[key]                 #@add
    return the lists in groups               #@ret

print group_words(words)                     #@call`,
  trace(I, T){
    const w = lxTokens(I.text), G = []; let i = null, key = null, fly = null;
    const V = (x={})=> Object.assign({w, i, key, G:G.map(g=> ({k:g.k, ws:g.ws.map(z=> Object.assign({}, z))})), fly}, x);
    const vars = ()=> ({w: i==null ? '—' : `"${w[i]}"`, key: key==null ? '—' : `"${key}"`});
    T.s('init', 'An empty map. Its keys will be sorted letters; each key holds the words made of those letters.', vars(), V());
    w.forEach((x, q)=>{
      i = q; key = null; fly = null;
      T.s('loop', `Next word: "${x}".`, vars(), V());
      key = [...x].sort().join(''); T.op('hash');
      T.s('key', `Sort its letters: "${x}" → "${key}". Every word made of these letters gets the same key.`, vars(), V());
      T.op('look'); let g = G.find(z=> z.k===key);
      T.s('look', g ? `"${key}" is already a key: ${g.ws.map(z=> z.w).join(', ')} ${g.ws.length > 1 ? 'are' : 'is'} there.` : `"${key}" is not in the map yet.`, vars(), V({hit:!!g}));
      if(!g){ g = {k:key, ws:[]}; G.push(g); T.op('put'); T.s('new', `Start an empty group for "${key}".`, vars(), V()); }
      g.ws.push({w:x, id:'gw' + q}); T.op('write'); fly = null;
      T.s('add', `"${x}" joins the "${key}" group.`, vars(), V({hot:'gw' + q}));
    });
    i = null; key = null;
    const res = '[' + G.map(g=> pyStrList(g.ws.map(z=> z.w))).join(', ') + ']';
    T.s('ret', `${G.length} group${G.length > 1 ? 's' : ''}, in the order their keys first appeared.`, vars(), V());
    T.s('call', `print shows <b>${esc(res)}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const rest = s.w.map((x, q)=> ({x, q})).filter(o=> s.i==null ? !s.G.some(g=> g.ws.some(z=> z.id==='gw' + o.q)) : o.q >= s.i && !s.G.some(g=> g.ws.some(z=> z.id==='gw' + o.q)));
    const row = rest.length ? `<div class="al-cells" style="--n:${rest.length}">${rest.map(o=> `<div class="al-cell${o.q===s.i ? ' cur' : ''}" data-k="gw${o.q}"><span class="al-v" style="width:auto;padding:0 10px">${esc(o.x)}</span><span class="al-i"></span><span class="al-p"></span></div>`).join('')}</div>` : '';
    const mach = s.key!=null && s.i!=null ? `<p class="lx-calc">"${esc(s.w[s.i])}" → sort letters → <b>"${esc(s.key)}"</b></p>` : '';
    const bk = s.G.length ? `<div class="lx-bk" style="--m:${s.G.length}">${s.G.map(g=> `<div class="lx-bc${g.k===s.key ? ' on' : ''}"><span>${esc(g.k)}</span>${g.ws.map(z=> `<b class="${z.id===s.hot ? 'new' : ''}" data-k="${z.id}">${esc(z.w)}</b>`).join('')}</div>`).join('')}</div>` : '<p class="lx-note">the map is empty</p>';
    return `<div class="lx-wrap">${row}${mach}${bk}</div>`;
  },
  gen:n=> ({text: dsRange(n).map(i=> ['abc', 'bca', 'xy', 'yx', 'cab'][i % 5]).join(' ')}),
  count:I=>{ const w = lxTokens(I.text), keys = new Set(); w.forEach(x=> keys.add([...x].sort().join(''))); return {hash:w.length, look:w.length, put:keys.size, write:w.length}; },
});
