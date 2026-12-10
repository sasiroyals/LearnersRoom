/* 26c-b-dp.js: dynamic programming. Each answer is built from answers already in the table, so the scenes show the
   table filling in and the values the new cell is made from flying into it. */

/* a 2D table drawn as rows of cells; o: {rl: row labels, cl: column labels, cls(r, c), kp: key prefix} */
import { esc } from './00-core.js';
import { alCells, alPtr, scChip, scFly } from './20k-scenes.js';
import { alDef, alRint, pyList } from './21-algo.js';
import { dsRange, jArr } from './26-dsa-code.js';
import { lxScene, lxTray } from './26c-0-kit.js';
import { grJ, grPy } from './26c-9-greedy.js';
import { pyNested } from './26c-a-backtrack.js';
export function dpGrid(rows, o={}){
  const head = o.cl ? `<div class="lx-rowl"><i></i>${alCells(o.cl, {noIdx:1, small:1, label:'Columns', cls:o.ccls || {}})}</div>` : '';
  const body = rows.map((row, r)=>{ const cls = {}; row.forEach((_, c)=>{ const k = o.cls ? o.cls(r, c) : ''; if(k) cls[c] = k; });
    return `<div class="lx-rowl"><i>${esc(o.rl ? String(o.rl[r]) : '')}</i>${alCells(row, {cls, keys:row.map((_, c)=> `${o.kp || 'd'}${r}-${c}`), noIdx:1, small:1, label:'Row ' + (o.rl ? o.rl[r] : r)})}</div>`; }).join('');
  return `<div class="lx-grid">${head}${body}</div>`;
}
export const dpCopy = t => t.map(r=> [...r]);
export const DP_STR = (k, label, def, max)=> ({k, label, type:'str', def, max, re:/^[a-z]+$/, reMsg:'use lowercase letters'});
export const dpWord = n => dsRange(n).map(i=> 'abcde'[(i*7) % 5]).join('');

/* ---------- 1. Climbing stairs ---------- */
alDef({ id:'climb', group:'Dynamic programming', title:'Climbing stairs: count the ways',
  blurb:'Taking 1 or 2 steps at a time, count the ways to reach each stair from the ones just below it.',
  time:'O(n)', space:'O(n)', ops:'Additions', opk:'add',
  cost:'Each stair is worked out once, from two answers already in the table: n additions. Trying every route instead would take about 1.6ⁿ calls.',
  inputs:[{k:'n', label:'Number of stairs', type:'int', def:'6', lo:1, hi:12}],
  rand:()=> ({n:String(3 + Math.floor(Math.random()*8))}),
  src:`
def climb(n):
    ways = [0] * (n + 1)                #@init
    ways[0] = 1
    for i in range(1, n + 1):           #@loop
        ways[i] = ways[i - 1] + (ways[i - 2] if i >= 2 else 0)   #@set
    return ways[n]                      #@ret

print(climb(6))                         #@call`,
  call: I=> `print(climb(${I.n}))`,
  java:`
public class Main {
    static int climb(int n) {
        int[] ways = new int[n + 1];            //@init
        ways[0] = 1;
        for (int i = 1; i <= n; i++) {          //@loop
            ways[i] = ways[i - 1] + (i >= 2 ? ways[i - 2] : 0);   //@set
        }
        return ways[n];                         //@ret
    }

    public static void main(String[] args) {
        System.out.println(climb(6));           //@call
    }
}`,
  jcall: I=> `System.out.println(climb(${I.n}));`,
  pseudo:`
function climb(n)
    ways[0] ← 1 (standing at the bottom)    #@init
    for i ← 1 to n                          #@loop
        ways[i] ← ways[i − 1] + ways[i − 2] #@set
    return ways[n]                          #@ret

print climb(n)                              #@call`,
  trace(I, T){
    const n = I.n, ways = Array(n + 1).fill(0); ways[0] = 1; let i = null, fly = null;
    const V = (x={})=> Object.assign({n, ways:[...ways], i, fly}, x);
    const vars = ()=> ({i: i==null ? '—' : i, ways:pyList(ways)});
    T.s('init', 'There is exactly 1 way to be at the bottom: do nothing.', vars(), V());
    for(i = 1; i <= n; i++){
      T.s('loop', `Stair ${i}: the last move was either 1 step (from stair ${i - 1}) or 2 steps${i >= 2 ? ` (from stair ${i - 2})` : ', which is not possible yet'}.`, vars(), V());
      ways[i] = ways[i - 1] + (i >= 2 ? ways[i - 2] : 0); T.op('add');
      fly = [{from:'st' + (i - 1), to:'st' + i, text:String(ways[i - 1])}]; if(i >= 2) fly.push({from:'st' + (i - 2), to:'st' + i, text:String(ways[i - 2])});
      T.s('set', i >= 2 ? `${ways[i - 1]} + ${ways[i - 2]} = ${ways[i]} ways to reach stair ${i}.` : `${ways[i]} way to reach stair 1.`, vars(), V());
      fly = null;
    }
    i = null;
    T.s('ret', `${ways[n]} ways to climb ${n} stairs.`, vars(), V());
    T.s('call', `print shows <b>${ways[n]}</b>.`, vars(), V());
    return String(ways[n]);
  },
  view(s){
    const nodes = s.ways.map((w, k)=> ({id:'st' + k, k:'st' + k, kind:'box', x:40 + k*62, y:40 + (s.n - k)*22, w:56, h:40, t: w ? w : '', sub:'stair ' + k,
      cls:'stair' + (k===s.i ? ' cur' : '') + (s.i!=null && (k===s.i - 1 || k===s.i - 2) ? ' val' : '') + (s.i==null && k===s.n && s.ways[s.n] ? ' hit' : '')}));
    return `<div class="lx-wrap">${lxScene(nodes, [], {w:80 + s.n*62, h:100 + s.n*22, label:'Stairs with the number of ways to reach each', scale:.85})}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({n}),
  count:I=> ({add:I.n}),
});

/* ---------- 2. House robber ---------- */
alDef({ id:'house-robber', group:'Dynamic programming', title:'House robber: never two neighbours',
  blurb:'Collect the most money from a street without taking from two houses side by side. Each house: take it (plus the best two back) or skip it.',
  time:'O(n)', space:'O(n)', ops:'Comparisons', opk:'cmp',
  cost:'One max per house, from two answers already worked out: n comparisons. Trying every allowed set of houses would be exponential.',
  inputs:[{k:'nums', label:'Money in each house', type:'ints', def:'6, 2, 8, 9, 4, 3', min:1, max:9, lo:0, hi:99}],
  rand:()=> ({nums:alRint(5 + Math.floor(Math.random()*4), 1, 30).join(', ')}),
  src:`
def rob(houses):
    best = [0] * (len(houses) + 1)                  #@init
    for i in range(1, len(houses) + 1):             #@loop
        take = houses[i - 1] + (best[i - 2] if i >= 2 else 0)   #@pick
        best[i] = max(best[i - 1], take)            #@set
    return best[-1]                                 #@ret

print(rob([6, 2, 8, 9, 4, 3]))                      #@call`,
  call: I=> `print(rob(${pyList(I.nums)}))`,
  java:`
public class Main {
    static int rob(int[] houses) {
        int[] best = new int[houses.length + 1];        //@init
        for (int i = 1; i <= houses.length; i++) {      //@loop
            int take = houses[i - 1] + (i >= 2 ? best[i - 2] : 0);   //@pick
            best[i] = Math.max(best[i - 1], take);      //@set
        }
        return best[best.length - 1];                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(rob(new int[]{6, 2, 8, 9, 4, 3}));   //@call
    }
}`,
  jcall: I=> `System.out.println(rob(${jArr(I.nums)}));`,
  pseudo:`
function rob(houses)
    best[0] ← 0 (no houses, no money)        #@init
    for i ← 1 to n                           #@loop
        take ← house i + best[i − 2]         #@pick
        best[i] ← max(best[i − 1], take)     #@set
    return best[n]                           #@ret

print rob(houses)                            #@call`,
  trace(I, T){
    const h = I.nums, n = h.length, best = Array(n + 1).fill(0); let i = null, take = null, took = null, fly = null;
    const V = (x={})=> Object.assign({h, best:[...best], i, take, took, fly}, x);
    const vars = ()=> ({i: i==null ? '—' : i, take: take==null ? '—' : take, best:pyList(best)});
    T.s('init', 'best[i] will be the most money from the first i houses. With no houses, 0.', vars(), V());
    for(i = 1; i <= n; i++){
      take = null; took = null;
      T.s('loop', `House ${i} holds ${h[i - 1]}.`, vars(), V());
      take = h[i - 1] + (i >= 2 ? best[i - 2] : 0);
      fly = [{from:'hs' + (i - 1), to:'bt' + i, text:String(h[i - 1])}]; if(i >= 2) fly.push({from:'bt' + (i - 2), to:'bt' + i, text:'+' + best[i - 2]});
      T.s('pick', `Take it: ${h[i - 1]} plus the best from two houses back (${i >= 2 ? best[i - 2] : 0}) = ${take}.`, vars(), V());
      fly = null;
      T.op('cmp'); took = take > best[i - 1]; best[i] = Math.max(best[i - 1], take);
      T.s('set', took ? `${take} beats skipping it (${best[i - 1]}): best is ${best[i]}.` : `Skipping it keeps ${best[i - 1]}, at least as good as ${take}. Best is ${best[i]}.`, vars(), V({fly:took ? null : [{from:'bt' + (i - 1), to:'bt' + i, text:String(best[i - 1])}]}));
    }
    i = null; take = null; took = null;
    T.s('ret', `The most money is ${best[n]}.`, vars(), V());
    T.s('call', `print shows <b>${best[n]}</b>.`, vars(), V());
    return String(best[n]);
  },
  view(s){
    const hc = {}, bc = {}; if(s.i!=null){ hc[s.i - 1] = 'cur'; bc[s.i] = 'cur'; if(s.i >= 2) bc[s.i - 2] = 'from'; bc[s.i - 1] = (bc[s.i - 1] ? bc[s.i - 1] + ' ' : '') + 'seen'; }
    s.best.forEach((_, k)=>{ if(s.i!=null && k > s.i) bc[k] = 'dim'; }); if(s.i==null) bc[s.best.length - 1] = 'found';
    return `<div class="lx-wrap">${lxTray('Houses', s.h, {cls:hc, keys:s.h.map((_, k)=> 'hs' + k)})}${lxTray('best[i]: most money from the first i houses', s.best, {cls:bc, keys:s.best.map((_, k)=> 'bt' + k)})}` +
      `${s.take!=null ? `<div class="sc-chips">${scChip('take', 'take it', s.take, s.took ? 'good' : '')}${scChip('skip', 'skip it', s.best[s.i - 1], s.took===false ? 'good' : '')}</div>` : ''}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({nums:dsRange(n).map(i=> (i*37) % 50)}),
  count:I=> ({cmp:I.nums.length}),
});

/* ---------- 3. 0/1 knapsack ---------- */
export const KN_IN = [{k:'items', label:'Items (value-weight)', type:'pairs', def:'6-1, 10-2, 12-3', min:1, max:4}, {k:'cap', label:'Bag holds', type:'int', def:'5', lo:1, hi:8}];
alDef({ id:'knapsack', group:'Dynamic programming', title:'0/1 knapsack: take an item or leave it',
  blurb:'Each item goes in whole or not at all. Fill a table: the best value using the first i items in a bag of size c.',
  time:'O(n · W)', space:'O(n · W)', ops:'Comparisons', opk:'cmp',
  cost:'One cell per item and bag size: (n + 1) × (W + 1) cells, each from two cells in the row above. Trying every set of items instead is 2ⁿ.',
  inputs:KN_IN,
  check:I=> I.items.some(([v, w])=> w < 1 || w > 8 || v < 1) ? 'Items: each weight from 1 to 8, each value at least 1.' : '',
  rand:()=> ({items:dsRange(3).map(()=> `${2 + Math.floor(Math.random()*20)}-${1 + Math.floor(Math.random()*4)}`).join(', '), cap:String(3 + Math.floor(Math.random()*5))}),
  src:`
def knapsack(items, cap):
    n = len(items)
    dp = [[0] * (cap + 1) for _ in range(n + 1)]        #@init
    for i in range(1, n + 1):                            #@row
        v, w = items[i - 1]
        for c in range(cap + 1):
            dp[i][c] = dp[i - 1][c]
            if w <= c and dp[i - 1][c - w] + v > dp[i][c]:   #@cmp
                dp[i][c] = dp[i - 1][c - w] + v          #@take
    return dp[n][cap]                                    #@ret

print(knapsack([(6, 1), (10, 2), (12, 3)], 5))           #@call`,
  call: I=> `print(knapsack(${grPy(I.items)}, ${I.cap}))`,
  java:`
public class Main {
    static int knapsack(int[][] items, int cap) {
        int n = items.length;
        int[][] dp = new int[n + 1][cap + 1];                //@init
        for (int i = 1; i <= n; i++) {                       //@row
            int v = items[i - 1][0], w = items[i - 1][1];
            for (int c = 0; c <= cap; c++) {
                dp[i][c] = dp[i - 1][c];
                if (w <= c && dp[i - 1][c - w] + v > dp[i][c]) {   //@cmp
                    dp[i][c] = dp[i - 1][c - w] + v;         //@take
                }
            }
        }
        return dp[n][cap];                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(knapsack(new int[][]{{6, 1}, {10, 2}, {12, 3}}, 5));   //@call
    }
}`,
  jcall: I=> `System.out.println(knapsack(${grJ(I.items)}, ${I.cap}));`,
  pseudo:`
function knapsack(items, cap)
    dp ← table of 0s, rows 0..n, columns 0..cap   #@init
    for each item i (value v, weight w)          #@row
        for each bag size c
            leave it: dp[i − 1][c]
            take it, if it fits and is better    #@cmp
                dp[i][c] ← dp[i − 1][c − w] + v  #@take
    return dp[n][cap]                            #@ret

print knapsack(items, cap)                       #@call`,
  trace(I, T){
    const it = I.items, n = it.length, W = I.cap, dp = dsRange(n + 1).map(()=> Array(W + 1).fill(0)); let at = null, src = null, fly = null, filled = 0;
    const V = (x={})=> Object.assign({it, W, dp:dpCopy(dp), at, src, fly, filled}, x);
    const vars = ()=> ({i: at ? at[0] : '—', c: at ? at[1] : '—'});
    T.s('init', 'Row 0 means "no items yet": worth 0 at every bag size.', vars(), V());
    for(let i = 1; i <= n; i++){
      const [v, w] = it[i - 1]; at = null; src = null;
      T.s('row', `Now item ${i}: worth ${v}, weighs ${w}. Fill its row, one bag size at a time.`, vars(), V({filled:(i - 1)*(W + 1)}));
      for(let c = 0; c <= W; c++){
        dp[i][c] = dp[i - 1][c]; at = [i, c]; filled = (i - 1)*(W + 1) + c + 1;
        T.op('cmp'); const fits = w <= c, better = fits && dp[i - 1][c - w] + v > dp[i][c];
        src = fits ? [i - 1, c - w] : null;
        fly = [{from:`kn${i - 1}-${c}`, to:`kn${i}-${c}`, text:String(dp[i - 1][c])}];
        T.s('cmp', !fits ? `Bag size ${c}: item ${i} (weight ${w}) does not fit. Copy the value without it: ${dp[i - 1][c]}.` : better ? `Bag size ${c}: leave it = ${dp[i - 1][c]}; take it = ${v} + best for size ${c - w} without it (${dp[i - 1][c - w]}) = ${dp[i - 1][c - w] + v}. Taking wins.` : `Bag size ${c}: take it = ${v} + ${dp[i - 1][c - w]} = ${dp[i - 1][c - w] + v}, not better than leaving it (${dp[i - 1][c]}).`, vars(), V());
        fly = null;
        if(better){ dp[i][c] = dp[i - 1][c - w] + v;
          fly = [{from:`kn${i - 1}-${c - w}`, to:`kn${i}-${c}`, text:'+' + v}];
          T.s('take', `Write ${dp[i][c]}.`, vars(), V()); fly = null; }
      }
    }
    at = null; src = null;
    T.s('ret', `The best value that fits in ${W} is ${dp[n][W]}: the bottom-right cell.`, vars(), V({filled:(n + 1)*(W + 1), done:1}));
    T.s('call', `print shows <b>${dp[n][W]}</b>.`, vars(), V({filled:(n + 1)*(W + 1), done:1}));
    return String(dp[n][W]);
  },
  view(s){
    const W = s.W, rl = ['none', ...s.it.map(([v, w], k)=> `${v}/${w}`)];
    const cls = (r, c)=>{ if(s.at && s.at[0]===r && s.at[1]===c) return 'cur'; if(s.src && s.src[0]===r && s.src[1]===c) return 'from'; if(s.at && r===s.at[0] - 1 && c===s.at[1]) return 'seen';
      if(s.done && r===s.it.length && c===W) return 'found'; if(r > 0 && (r - 1)*(W + 1) + c >= (s.filled || 0)) return 'dim'; return ''; };
    return `<div class="lx-wrap"><p class="lx-note">rows: items (value/weight) · columns: bag size</p>${dpGrid(s.dp, {rl, cl:dsRange(W + 1), cls, kp:'kn'})}${scFly(s.fly)}</div>`;
  },
  maxN:200,
  gen:n=> ({items:dsRange(n).map(i=> [1 + (i*13) % 20, 1 + i % 8]), cap:8, n}),
  count:I=> ({cmp:I.items.length*(I.cap + 1)}),
});

/* ---------- 4. Longest common subsequence ---------- */
alDef({ id:'lcs', group:'Dynamic programming', title:'Longest common subsequence',
  blurb:'How many letters can two words share in the same order? Fill a grid: a match extends the diagonal, otherwise keep the better neighbour.',
  time:'O(m · n)', space:'O(m · n)', ops:'Comparisons', opk:'cmp',
  cost:'One cell per pair of prefixes, m × n cells, each from up to three neighbours already filled. Trying every subsequence of one word is 2ᵐ.',
  inputs:[DP_STR('a', 'First word', 'abcbdab', 7), DP_STR('b', 'Second word', 'bdcaba', 7)],
  rand:()=>{ const w = ()=> dsRange(4 + Math.floor(Math.random()*3)).map(()=> 'abcd'[Math.floor(Math.random()*4)]).join(''); return {a:w(), b:w()}; },
  src:`
def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]   #@init
    for i in range(1, len(a) + 1):                        #@row
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:                       #@cmp
                dp[i][j] = dp[i - 1][j - 1] + 1            #@match
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])  #@best
    return dp[-1][-1]                                      #@ret

print(lcs("abcbdab", "bdcaba"))                            #@call`,
  call: I=> `print(lcs("${I.a}", "${I.b}"))`,
  java:`
public class Main {
    static int lcs(String a, String b) {
        int[][] dp = new int[a.length() + 1][b.length() + 1];    //@init
        for (int i = 1; i <= a.length(); i++) {                  //@row
            for (int j = 1; j <= b.length(); j++) {
                if (a.charAt(i - 1) == b.charAt(j - 1)) {        //@cmp
                    dp[i][j] = dp[i - 1][j - 1] + 1;             //@match
                } else {
                    dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);   //@best
                }
            }
        }
        return dp[a.length()][b.length()];                       //@ret
    }

    public static void main(String[] args) {
        System.out.println(lcs("abcbdab", "bdcaba"));            //@call
    }
}`,
  jcall: I=> `System.out.println(lcs("${I.a}", "${I.b}"));`,
  pseudo:`
function lcs(a, b)
    dp ← grid of 0s, one more row and column than the words   #@init
    for each letter i of a                    #@row
        for each letter j of b
            if the letters match              #@cmp
                dp[i][j] ← diagonal + 1       #@match
            else
                dp[i][j] ← max(up, left)      #@best
    return the bottom-right cell              #@ret

print lcs(a, b)                               #@call`,
  trace(I, T){
    const a = I.a, b = I.b, m = a.length, n = b.length, dp = dsRange(m + 1).map(()=> Array(n + 1).fill(0)); let at = null, src = [], fly = null, filled = -1, eq = null;
    const V = (x={})=> Object.assign({a, b, dp:dpCopy(dp), at, src, fly, filled, eq}, x);
    const vars = ()=> ({i: at ? at[0] : '—', j: at ? at[1] : '—'});
    T.s('init', 'Row 0 and column 0 stand for an empty word: nothing in common, so 0.', vars(), V());
    for(let i = 1; i <= m; i++){
      at = null; src = [];
      T.s('row', `Row for "${a.slice(0, i)}": compare it with longer and longer starts of "${b}".`, vars(), V());
      for(let j = 1; j <= n; j++){
        at = [i, j]; src = []; T.op('cmp'); eq = a[i - 1]===b[j - 1]; filled = (i - 1)*n + j - 1;
        T.s('cmp', eq ? `'${a[i - 1]}' and '${b[j - 1]}' match.` : `'${a[i - 1]}' and '${b[j - 1]}' differ.`, vars(), V());
        if(eq){ dp[i][j] = dp[i - 1][j - 1] + 1; src = [[i - 1, j - 1]]; fly = [{from:`lc${i - 1}-${j - 1}`, to:`lc${i}-${j}`, text:'+1'}];
          T.s('match', `Use the match: the best without both letters (${dp[i - 1][j - 1]}) plus 1 = ${dp[i][j]}.`, vars(), V({filled:filled + 1}));
        } else { const up = dp[i - 1][j], left = dp[i][j - 1]; dp[i][j] = Math.max(up, left); src = up >= left ? [[i - 1, j]] : [[i, j - 1]];
          fly = [{from:`lc${src[0][0]}-${src[0][1]}`, to:`lc${i}-${j}`, text:String(dp[i][j])}];
          T.s('best', `Drop one of the two letters and keep the better: up ${up}, left ${left}. ${dp[i][j]}.`, vars(), V({filled:filled + 1})); }
        fly = null;
      }
    }
    at = null; src = []; eq = null;
    T.s('ret', `They share ${dp[m][n]} letters in order.`, vars(), V({filled:m*n, done:1}));
    T.s('call', `print shows <b>${dp[m][n]}</b>.`, vars(), V({filled:m*n, done:1}));
    return String(dp[m][n]);
  },
  view(s){
    const m = s.a.length, n = s.b.length;
    const cls = (r, c)=>{ if(s.at && s.at[0]===r && s.at[1]===c) return s.eq ? 'cur found' : 'cur'; if(s.src.some(([x, y])=> x===r && y===c)) return 'from';
      if(s.at && ((r===s.at[0] - 1 && c===s.at[1]) || (r===s.at[0] && c===s.at[1] - 1) || (r===s.at[0] - 1 && c===s.at[1] - 1))) return 'seen';
      if(s.done && r===m && c===n) return 'found'; if(r > 0 && c > 0 && (r - 1)*n + c - 1 >= s.filled) return 'dim'; return ''; };
    const ccls = {}; if(s.at) ccls[s.at[1]] = 'cur';
    return `<div class="lx-wrap">${dpGrid(s.dp, {rl:['', ...s.a.split('')].map((x, r)=> s.at && s.at[0]===r ? '▸' + x : x), cl:['·', ...s.b.split('')], ccls, cls, kp:'lc'})}${scFly(s.fly)}</div>`;
  },
  maxN:400,
  gen:n=> ({a:dpWord(n), b:dpWord(n).split('').reverse().join(''), n}),
  count:I=> ({cmp:I.a.length*I.b.length}),
});

/* ---------- 5. Longest increasing subsequence ---------- */
alDef({ id:'lis', group:'Dynamic programming', title:'Longest increasing subsequence',
  blurb:'For each number, the longest rising run that ends on it is one more than the best run ending on a smaller number before it.',
  time:'O(n²)', space:'O(n)', ops:'Comparisons', opk:'cmp',
  cost:'Each number looks back at every earlier one: 0 + 1 + … + (n − 1) = n(n − 1)/2 comparisons. (A cleverer O(n log n) method exists, using binary search.)',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'12, 4, 15, 6, 9, 3, 20, 11', min:1, max:9, lo:-99, hi:999}],
  rand:()=> ({nums:alRint(6 + Math.floor(Math.random()*3), 1, 30).join(', ')}),
  src:`
def lis(nums):
    best = [1] * len(nums)                      #@init
    for i in range(len(nums)):                  #@loop
        for j in range(i):
            if nums[j] < nums[i] and best[j] + 1 > best[i]:   #@cmp
                best[i] = best[j] + 1           #@set
    return max(best)                            #@ret

print(lis([12, 4, 15, 6, 9, 3, 20, 11]))        #@call`,
  call: I=> `print(lis(${pyList(I.nums)}))`,
  java:`
public class Main {
    static int lis(int[] nums) {
        int[] best = new int[nums.length];
        java.util.Arrays.fill(best, 1);             //@init
        for (int i = 0; i < nums.length; i++) {     //@loop
            for (int j = 0; j < i; j++) {
                if (nums[j] < nums[i] && best[j] + 1 > best[i]) {   //@cmp
                    best[i] = best[j] + 1;          //@set
                }
            }
        }
        int m = 0;
        for (int b : best) m = Math.max(m, b);
        return m;                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(lis(new int[]{12, 4, 15, 6, 9, 3, 20, 11}));   //@call
    }
}`,
  jcall: I=> `System.out.println(lis(${jArr(I.nums)}));`,
  pseudo:`
function lis(nums)
    best[i] ← 1 for every i (the number alone)   #@init
    for each i                                   #@loop
        for each j before i
            if nums[j] < nums[i] and best[j] + 1 beats best[i]   #@cmp
                best[i] ← best[j] + 1            #@set
    return the largest best                      #@ret

print lis(nums)                                  #@call`,
  trace(I, T){
    const a = I.nums, n = a.length, best = Array(n).fill(1); let i = null, j = null, ok = null, fly = null;
    const V = (x={})=> Object.assign({a, best:[...best], i, j, ok, fly}, x);
    const vars = ()=> ({i: i==null ? '—' : i, j: j==null ? '—' : j, best:pyList(best)});
    T.s('init', 'Every number alone is a rising run of length 1.', vars(), V());
    for(i = 0; i < n; i++){
      j = null; ok = null;
      T.s('loop', `${a[i]}: which earlier run can it extend?`, vars(), V());
      for(j = 0; j < i; j++){
        T.op('cmp'); ok = a[j] < a[i] && best[j] + 1 > best[i];
        T.s('cmp', a[j] >= a[i] ? `${a[j]} is not smaller than ${a[i]}: can't come before it.` : ok ? `${a[j]} < ${a[i]}, and its run (${best[j]}) + 1 beats ${best[i]}.` : `${a[j]} < ${a[i]}, but ${best[j]} + 1 does not beat ${best[i]}.`, vars(), V());
        if(ok){ best[i] = best[j] + 1; fly = [{from:'ls' + j, to:'ls' + i, text:'+1'}];
          T.s('set', `The run ending at ${a[i]} is now ${best[i]} long.`, vars(), V()); fly = null; }
      }
    }
    i = null; j = null; ok = null;
    const m = Math.max(...best);
    T.s('ret', `The longest rising run has ${m} numbers.`, vars(), V({done:1}));
    T.s('call', `print shows <b>${m}</b>.`, vars(), V({done:1}));
    return String(m);
  },
  view(s){
    const ac = {}, bc = {}, ptr = {};
    if(s.i!=null){ ac[s.i] = 'cur'; bc[s.i] = 'cur'; alPtr(ptr, s.i, 'i'); }
    if(s.j!=null){ ac[s.j] = s.a[s.j] < s.a[s.i] ? 'from' : 'dim'; bc[s.j] = s.ok ? 'from' : ''; alPtr(ptr, s.j, 'j'); }
    if(s.i!=null) s.best.forEach((_, k)=>{ if(k > s.i) bc[k] = 'dim'; });
    if(s.done){ const m = Math.max(...s.best); s.best.forEach((b, k)=>{ if(b===m) bc[k] = 'found'; }); }
    return `<div class="lx-wrap">${lxTray('Numbers', s.a, {cls:ac, ptr})}${lxTray('Longest rising run ending here', s.best, {cls:bc, keys:s.best.map((_, k)=> 'ls' + k), noIdx:1})}${scFly(s.fly)}</div>`;
  },
  maxN:3000,
  gen:n=> ({nums:dsRange(n)}),
  count:I=>{ const n = I.nums.length; return n > 1 ? {cmp:n*(n - 1)/2} : {}; },
});

/* ---------- 6. Edit distance ---------- */
alDef({ id:'edit-distance', group:'Dynamic programming', title:'Edit distance: fewest changes',
  blurb:'Turn one word into another with the fewest inserts, deletes and swaps of a letter. Each cell is the cheapest of three moves.',
  time:'O(m · n)', space:'O(m · n)', ops:'Comparisons', opk:'cmp',
  cost:'One cell per pair of prefixes, m × n, each a min of three neighbours already filled.',
  inputs:[DP_STR('a', 'From', 'bread', 7), DP_STR('b', 'To', 'beard', 7)],
  rand:()=>{ const w = ()=> dsRange(3 + Math.floor(Math.random()*4)).map(()=> 'abcde'[Math.floor(Math.random()*5)]).join(''); return {a:w(), b:w()}; },
  src:`
def edit(a, b):
    m, n = len(a), len(b)
    dp = [[i + j if i == 0 or j == 0 else 0 for j in range(n + 1)] for i in range(m + 1)]   #@init
    for i in range(1, m + 1):                       #@row
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:                #@cmp
                dp[i][j] = dp[i - 1][j - 1]         #@same
            else:
                dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])   #@edit
    return dp[m][n]                                 #@ret

print(edit("bread", "beard"))                         #@call`,
  call: I=> `print(edit("${I.a}", "${I.b}"))`,
  java:`
public class Main {
    static int edit(String a, String b) {
        int m = a.length(), n = b.length();
        int[][] dp = new int[m + 1][n + 1]; for (int i = 0; i <= m; i++) dp[i][0] = i; for (int j = 0; j <= n; j++) dp[0][j] = j;   //@init
        for (int i = 1; i <= m; i++) {                  //@row
            for (int j = 1; j <= n; j++) {
                if (a.charAt(i - 1) == b.charAt(j - 1)) {   //@cmp
                    dp[i][j] = dp[i - 1][j - 1];        //@same
                } else {
                    dp[i][j] = 1 + Math.min(Math.min(dp[i - 1][j], dp[i][j - 1]), dp[i - 1][j - 1]);   //@edit
                }
            }
        }
        return dp[m][n];                                //@ret
    }

    public static void main(String[] args) {
        System.out.println(edit("bread", "beard"));       //@call
    }
}`,
  jcall: I=> `System.out.println(edit("${I.a}", "${I.b}"));`,
  pseudo:`
function edit(a, b)
    first row and column: i or j (delete or insert everything)   #@init
    for each letter i of a                     #@row
        for each letter j of b
            if the letters match               #@cmp
                dp[i][j] ← diagonal (free)     #@same
            else
                dp[i][j] ← 1 + min(delete ↑, insert ←, swap ↖)   #@edit
    return dp[m][n]                            #@ret

print edit(a, b)                               #@call`,
  trace(I, T){
    const a = I.a, b = I.b, m = a.length, n = b.length, dp = dsRange(m + 1).map(i=> dsRange(n + 1).map(j=> i===0 || j===0 ? i + j : 0)); let at = null, src = [], fly = null, filled = -1, eq = null, move = '';
    const V = (x={})=> Object.assign({a, b, dp:dpCopy(dp), at, src, fly, filled, eq, move}, x);
    const vars = ()=> ({i: at ? at[0] : '—', j: at ? at[1] : '—'});
    T.s('init', `The edges are easy: turning "${a.slice(0, 2)}…" into nothing takes one delete per letter, and nothing into "${b.slice(0, 2)}…" one insert per letter.`, vars(), V());
    for(let i = 1; i <= m; i++){
      at = null; src = []; move = '';
      T.s('row', `Row for "${a.slice(0, i)}".`, vars(), V());
      for(let j = 1; j <= n; j++){
        at = [i, j]; src = []; move = ''; T.op('cmp'); eq = a[i - 1]===b[j - 1]; filled = (i - 1)*n + j - 1;
        T.s('cmp', eq ? `'${a[i - 1]}' and '${b[j - 1]}' are the same letter.` : `'${a[i - 1]}' and '${b[j - 1]}' differ: one change is needed here.`, vars(), V());
        if(eq){ dp[i][j] = dp[i - 1][j - 1]; src = [[i - 1, j - 1]]; fly = [{from:`ed${i - 1}-${j - 1}`, to:`ed${i}-${j}`, text:String(dp[i][j])}];
          T.s('same', `Keep it for free: same cost as without both letters, ${dp[i][j]}.`, vars(), V({filled:filled + 1}));
        } else { const del = dp[i - 1][j], ins = dp[i][j - 1], sw = dp[i - 1][j - 1], mn = Math.min(del, ins, sw); dp[i][j] = 1 + mn;
          src = mn===del ? [[i - 1, j]] : mn===ins ? [[i, j - 1]] : [[i - 1, j - 1]]; move = mn===del ? `delete '${a[i - 1]}'` : mn===ins ? `insert '${b[j - 1]}'` : `swap '${a[i - 1]}' for '${b[j - 1]}'`;
          fly = [{from:`ed${src[0][0]}-${src[0][1]}`, to:`ed${i}-${j}`, text:'+1'}];
          T.s('edit', `Cheapest: ${move} (delete ${del}, insert ${ins}, swap ${sw}). 1 + ${mn} = ${dp[i][j]}.`, vars(), V({filled:filled + 1})); }
        fly = null;
      }
    }
    at = null; src = []; eq = null; move = '';
    T.s('ret', `${dp[m][n]} change${dp[m][n]===1 ? '' : 's'} turn "${a}" into "${b}".`, vars(), V({filled:m*n, done:1}));
    T.s('call', `print shows <b>${dp[m][n]}</b>.`, vars(), V({filled:m*n, done:1}));
    return String(dp[m][n]);
  },
  view(s){
    const m = s.a.length, n = s.b.length;
    const cls = (r, c)=>{ if(s.at && s.at[0]===r && s.at[1]===c) return 'cur'; if(s.src.some(([x, y])=> x===r && y===c)) return 'from';
      if(s.at && ((r===s.at[0] - 1 && c===s.at[1]) || (r===s.at[0] && c===s.at[1] - 1) || (r===s.at[0] - 1 && c===s.at[1] - 1))) return 'seen';
      if(s.done && r===m && c===n) return 'found'; if(r > 0 && c > 0 && (r - 1)*n + c - 1 >= s.filled) return 'dim'; return ''; };
    const ccls = {}; if(s.at) ccls[s.at[1]] = 'cur';
    return `<div class="lx-wrap"><p class="lx-note">${s.move ? 'move: <b>' + esc(s.move) + '</b>' : 'rows: "' + esc(s.a) + '" · columns: "' + esc(s.b) + '"'}</p>${dpGrid(s.dp, {rl:['', ...s.a.split('')].map((x, r)=> s.at && s.at[0]===r ? '▸' + x : x), cl:['·', ...s.b.split('')], ccls, cls, kp:'ed'})}${scFly(s.fly)}</div>`;
  },
  maxN:400,
  gen:n=> ({a:dpWord(n), b:dpWord(n).split('').reverse().join(''), n}),
  count:I=> ({cmp:I.a.length*I.b.length}),
});

/* ---------- 7. Grid DP: cheapest path moving right or down ---------- */
export const GD_IN = [{k:'nums', label:'Costs, row by row', type:'ints', def:'1, 3, 1, 1, 5, 1, 4, 2, 1', min:1, max:16, lo:0, hi:99}, {k:'w', label:'Columns per row', type:'int', def:'3', lo:1, hi:4}];
export const gdRows = I=> dsRange(I.nums.length/I.w).map(r=> I.nums.slice(r*I.w, r*I.w + I.w));
alDef({ id:'grid-path', group:'Dynamic programming', title:'Cheapest path through a grid',
  blurb:'Move only right or down from the top-left to the bottom-right. The cheapest way into each square comes from the cheaper of the square above or to the left.',
  time:'O(R · C)', space:'O(R · C)', ops:'Comparisons', opk:'cmp',
  cost:'Every square is filled once, with one comparison when both neighbours exist. Counting every path instead: C(R + C − 2, R − 1) paths, which explodes.',
  inputs:GD_IN,
  check:I=> I.nums.length % I.w ? 'Costs: give a whole number of rows (the count must divide by the number of columns).' : '',
  rand:()=>{ const w = 3 + Math.floor(Math.random()*2); return {nums:alRint(w*3, 1, 9).join(', '), w:String(w)}; },
  src:`
def min_path(grid):
    R, C = len(grid), len(grid[0])
    dp = [[0] * C for _ in range(R)]                #@init
    for r in range(R):                              #@row
        for c in range(C):
            if r == 0 and c == 0:
                dp[r][c] = grid[0][0]               #@start
            elif r == 0:
                dp[r][c] = dp[r][c - 1] + grid[r][c]   #@left
            elif c == 0:
                dp[r][c] = dp[r - 1][c] + grid[r][c]   #@up
            else:
                dp[r][c] = min(dp[r - 1][c], dp[r][c - 1]) + grid[r][c]   #@both
    return dp[-1][-1]                               #@ret

print(min_path([[1, 3, 1], [1, 5, 1], [4, 2, 1]]))   #@call`,
  call: I=> `print(min_path(${pyNested(gdRows(I))}))`,
  java:`
public class Main {
    static int minPath(int[][] grid) {
        int R = grid.length, C = grid[0].length;
        int[][] dp = new int[R][C];                     //@init
        for (int r = 0; r < R; r++) {                   //@row
            for (int c = 0; c < C; c++) {
                if (r == 0 && c == 0) {
                    dp[r][c] = grid[0][0];              //@start
                } else if (r == 0) {
                    dp[r][c] = dp[r][c - 1] + grid[r][c];   //@left
                } else if (c == 0) {
                    dp[r][c] = dp[r - 1][c] + grid[r][c];   //@up
                } else {
                    dp[r][c] = Math.min(dp[r - 1][c], dp[r][c - 1]) + grid[r][c];   //@both
                }
            }
        }
        return dp[R - 1][C - 1];                        //@ret
    }

    public static void main(String[] args) {
        System.out.println(minPath(new int[][]{{1, 3, 1}, {1, 5, 1}, {4, 2, 1}}));   //@call
    }
}`,
  jcall: I=> `System.out.println(minPath(new int[][]{${gdRows(I).map(r=> '{' + r.join(', ') + '}').join(', ')}}));`,
  pseudo:`
function min_path(grid)
    dp ← grid of 0s                             #@init
    for each square, row by row                 #@row
        the start costs its own value           #@start
        top row: only from the left             #@left
        left column: only from above            #@up
        else: cheaper of above and left, plus this square   #@both
    return the bottom-right dp                  #@ret

print min_path(grid)                            #@call`,
  trace(I, T){
    const g = gdRows(I), R = g.length, C = g[0].length, dp = g.map(r=> r.map(()=> 0)); let at = null, src = null, fly = null, done = 0;
    const V = (x={})=> Object.assign({g, dp:dpCopy(dp), at, src, fly, done}, x);
    const vars = ()=> ({r: at ? at[0] : '—', c: at ? at[1] : '—'});
    T.s('init', 'dp[r][c] will be the cheapest cost to reach each square.', vars(), V());
    for(let r = 0; r < R; r++){
      at = null; src = null;
      T.s('row', `Row ${r + 1}.`, vars(), V());
      for(let c = 0; c < C; c++){
        at = [r, c]; done = r*C + c;
        if(r===0 && c===0){ dp[0][0] = g[0][0]; src = null; fly = [{from:'gc0-0', to:'gd0-0', text:String(g[0][0])}];
          T.s('start', `The start costs ${g[0][0]}.`, vars(), V({done:done + 1})); }
        else if(r===0){ dp[r][c] = dp[r][c - 1] + g[r][c]; src = [r, c - 1]; fly = [{from:`gd${r}-${c - 1}`, to:`gd${r}-${c}`, text:'+' + g[r][c]}];
          T.s('left', `Top row: the only way in is from the left. ${dp[r][c - 1]} + ${g[r][c]} = ${dp[r][c]}.`, vars(), V({done:done + 1})); }
        else if(c===0){ dp[r][c] = dp[r - 1][c] + g[r][c]; src = [r - 1, c]; fly = [{from:`gd${r - 1}-${c}`, to:`gd${r}-${c}`, text:'+' + g[r][c]}];
          T.s('up', `Left edge: the only way in is from above. ${dp[r - 1][c]} + ${g[r][c]} = ${dp[r][c]}.`, vars(), V({done:done + 1})); }
        else { T.op('cmp'); const up = dp[r - 1][c], left = dp[r][c - 1]; dp[r][c] = Math.min(up, left) + g[r][c]; src = up <= left ? [r - 1, c] : [r, c - 1];
          fly = [{from:`gd${src[0]}-${src[1]}`, to:`gd${r}-${c}`, text:'+' + g[r][c]}];
          T.s('both', `From above costs ${up}, from the left ${left}. Take the cheaper, ${Math.min(up, left)}, plus ${g[r][c]} = ${dp[r][c]}.`, vars(), V({done:done + 1})); }
        fly = null;
      }
    }
    at = null; src = null;
    T.s('ret', `The cheapest path costs ${dp[R - 1][C - 1]}.`, vars(), V({done:R*C, end:1}));
    T.s('call', `print shows <b>${dp[R - 1][C - 1]}</b>.`, vars(), V({done:R*C, end:1}));
    return String(dp[R - 1][C - 1]);
  },
  view(s){
    const R = s.g.length, C = s.g[0].length;
    const gcls = (r, c)=> s.at && s.at[0]===r && s.at[1]===c ? 'cur' : '';
    const dcls = (r, c)=>{ if(s.at && s.at[0]===r && s.at[1]===c) return 'cur'; if(s.src && s.src[0]===r && s.src[1]===c) return 'from';
      if(s.end && r===R - 1 && c===C - 1) return 'found'; if(r*C + c >= s.done) return 'dim'; return ''; };
    return `<div class="lx-wrap"><div class="lx-two"><div><p class="lx-note">cost of each square</p>${dpGrid(s.g, {cls:gcls, kp:'gc'})}</div><div><p class="lx-note">cheapest way to get here</p>${dpGrid(s.dp, {cls:dcls, kp:'gd'})}</div></div>${scFly(s.fly)}</div>`;
  },
  maxN:4000,
  gen:n=> ({nums:dsRange(n).map(i=> 1 + i % 9), w:1, n}),
  count:I=>{ const R = I.nums.length/I.w, C = I.w, k = (R - 1)*(C - 1); return k > 0 ? {cmp:k} : {}; },
});

/* ---------- 8. State transitions: holding a share or not ---------- */
alDef({ id:'stock-states', group:'Dynamic programming', title:'State machine: buy and sell a share',
  blurb:'Each day you are in one of two states: holding a share, or not. Track the best money in each state and move between them day by day.',
  time:'O(n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Two max operations per day after the first: 2(n − 1) comparisons, and only two numbers kept.',
  inputs:[{k:'nums', label:'Price each day', type:'ints', def:'7, 1, 5, 3, 6, 4', min:1, max:9, lo:0, hi:999}],
  rand:()=> ({nums:alRint(6 + Math.floor(Math.random()*3), 1, 20).join(', ')}),
  src:`
def max_profit(prices):
    hold, free = -prices[0], 0                      #@init
    for p in prices[1:]:                            #@loop
        hold, free = max(hold, free - p), max(free, hold + p)   #@step
    return free                                     #@ret

print(max_profit([7, 1, 5, 3, 6, 4]))               #@call`,
  call: I=> `print(max_profit(${pyList(I.nums)}))`,
  java:`
public class Main {
    static int maxProfit(int[] prices) {
        int hold = -prices[0], free = 0;                //@init
        for (int k = 1; k < prices.length; k++) {       //@loop
            int p = prices[k];
            int h = Math.max(hold, free - p), f = Math.max(free, hold + p); hold = h; free = f;   //@step
        }
        return free;                                    //@ret
    }

    public static void main(String[] args) {
        System.out.println(maxProfit(new int[]{7, 1, 5, 3, 6, 4}));   //@call
    }
}`,
  jcall: I=> `System.out.println(maxProfit(${jArr(I.nums)}));`,
  pseudo:`
function max_profit(prices)
    hold ← −price on day 1 (bought), free ← 0   #@init
    for each later day's price p                #@loop
        hold ← best of: keep holding, or buy today (free − p)
        free ← best of: keep waiting, or sell today (hold + p)   #@step
    return free                                 #@ret

print max_profit(prices)                        #@call`,
  trace(I, T){
    const pr = I.nums; let hold = -pr[0], free = 0, day = 0, buy = null, sell = null, fly = null;
    const V = (x={})=> Object.assign({pr, hold, free, day, buy, sell, fly}, x);
    const vars = ()=> ({p:pr[day], hold, free});
    T.s('init', `Day 1: either buy at ${pr[0]} (holding, money −${pr[0]}) or do nothing (free, money 0).`, vars(), V());
    for(day = 1; day < pr.length; day++){
      buy = null; sell = null;
      const p = pr[day];
      T.s('loop', `Day ${day + 1}: the price is ${p}.`, vars(), V());
      T.op('cmp', 2);
      const h = Math.max(hold, free - p), f = Math.max(free, hold + p); buy = free - p > hold; sell = hold + p > free;
      fly = []; if(buy) fly.push({from:'sfree', to:'shold', text:'buy ' + p}); if(sell) fly.push({from:'shold', to:'sfree', text:'sell ' + p});
      const was = [hold, free]; hold = h; free = f;
      T.s('step', `Holding: keep (${was[0]}) or buy today (${was[1]} − ${p} = ${was[1] - p}): ${hold}. Free: keep (${was[1]}) or sell today (${was[0]} + ${p} = ${was[0] + p}): ${free}.`, vars(), V());
      fly = null;
    }
    day = pr.length - 1; buy = null; sell = null;
    T.s('ret', `End free, not holding: the most profit is ${free}.`, vars(), V({done:1}));
    T.s('call', `print shows <b>${free}</b>.`, vars(), V({done:1}));
    return String(free);
  },
  view(s){
    const nodes = [{id:'shold', k:'shold', kind:'box', x:90, y:96, w:130, h:64, t:String(s.hold), sub:'holding a share', cls:'state' + (s.buy ? ' cur' : '')},
      {id:'sfree', k:'sfree', kind:'box', x:350, y:96, w:130, h:64, t:String(s.free), sub:'not holding', cls:'state' + (s.sell ? ' cur' : '') + (s.done ? ' hit' : '')}];
    const links = [{a:'sfree', b:'shold', bend:-56, label:'buy: − price', cls: s.buy ? 'on' : ''}, {a:'shold', b:'sfree', bend:-56, label:'sell: + price', cls: s.sell ? 'on' : ''}];
    const pc = {}; s.pr.forEach((_, k)=>{ if(k < s.day) pc[k] = 'seen'; }); pc[s.day] = 'cur';
    return `<div class="lx-wrap">${lxTray('Price each day', s.pr, {cls:pc})}${lxScene(nodes, links, {w:440, h:200, label:'Two states and the moves between them', scale:.9})}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({nums:dsRange(n).map(i=> 1 + (i*7) % 10)}),
  count:I=> I.nums.length > 1 ? {cmp:2*(I.nums.length - 1)} : {},
});

/* ---------- 9. Space optimization: keep only the last two answers ---------- */
alDef({ id:'rob-two', group:'Dynamic programming', title:'Space saving: keep only two numbers',
  blurb:'House robber again, but each answer only needs the last two, so keep two numbers and slide them along instead of a whole table.',
  time:'O(n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Still one max per house: n comparisons. Memory drops from n + 1 numbers to 2, whatever n is.',
  inputs:[{k:'nums', label:'Money in each house', type:'ints', def:'6, 2, 8, 9, 4, 3', min:1, max:9, lo:0, hi:99}],
  rand:()=> ({nums:alRint(5 + Math.floor(Math.random()*4), 1, 30).join(', ')}),
  src:`
def rob(houses):
    prev2, prev1 = 0, 0                              #@init
    for h in houses:                                 #@loop
        prev2, prev1 = prev1, max(prev1, prev2 + h)  #@set
    return prev1                                     #@ret

print(rob([6, 2, 8, 9, 4, 3]))                       #@call`,
  call: I=> `print(rob(${pyList(I.nums)}))`,
  java:`
public class Main {
    static int rob(int[] houses) {
        int prev2 = 0, prev1 = 0;                        //@init
        for (int h : houses) {                           //@loop
            int next = Math.max(prev1, prev2 + h); prev2 = prev1; prev1 = next;   //@set
        }
        return prev1;                                    //@ret
    }

    public static void main(String[] args) {
        System.out.println(rob(new int[]{6, 2, 8, 9, 4, 3}));   //@call
    }
}`,
  jcall: I=> `System.out.println(rob(${jArr(I.nums)}));`,
  pseudo:`
function rob(houses)
    prev2 ← 0, prev1 ← 0 (best two back, one back)   #@init
    for each house h                                 #@loop
        slide: prev2 ← prev1, prev1 ← max(prev1, prev2 + h)   #@set
    return prev1                                     #@ret

print rob(houses)                                    #@call`,
  trace(I, T){
    const h = I.nums; let p2 = 0, p1 = 0, i = -1, fly = null, gen = 0;
    const V = (x={})=> Object.assign({h, p2, p1, i, fly, gen}, x);
    const vars = ()=> ({h: i >= 0 && i < h.length ? h[i] : '—', prev2:p2, prev1:p1});
    T.s('init', 'Only two numbers: the best up to two houses back, and up to one house back. Both start at 0.', vars(), V());
    for(i = 0; i < h.length; i++){
      T.s('loop', `House ${i + 1} holds ${h[i]}.`, vars(), V());
      T.op('cmp'); const nx = Math.max(p1, p2 + h[i]);
      const took = p2 + h[i] > p1, a = p2, b = p1; p2 = p1; p1 = nx; gen++;
      T.s('set', `${took ? `Take it: ${a} + ${h[i]} = ${nx}` : `Skip it: keep ${b}`}. The old "two back" (${a}) is thrown away; "one back" slides into its place.`, vars(), V());
    }
    i = h.length;
    T.s('ret', `The most money is ${p1}, using 2 numbers instead of a table of ${h.length + 1}.`, vars(), V());
    T.s('call', `print shows <b>${p1}</b>.`, vars(), V());
    return String(p1);
  },
  view(s){
    const hc = {}, ptr = {}; s.h.forEach((_, k)=>{ if(k < s.i) hc[k] = 'seen'; }); if(s.i >= 0 && s.i < s.h.length){ hc[s.i] = 'cur'; }
    if(s.i >= 1 && s.i - 1 < s.h.length) alPtr(ptr, s.i - 1, 'prev1'); if(s.i >= 2 && s.i - 2 < s.h.length) alPtr(ptr, s.i - 2, 'prev2');
    /* the two slots: identities follow the value as it slides from "one back" to "two back" */
    const nodes = [{id:'a', k:'v' + Math.max(0, s.gen - 1), kind:'box', x:70, y:50, w:96, h:54, t:String(s.p2), sub:'two back', cls:'state'},
      {id:'b', k:'v' + s.gen, kind:'box', x:210, y:50, w:96, h:54, t:String(s.p1), sub:'one back', cls:'state cur'}];
    return `<div class="lx-wrap">${lxTray('Houses', s.h, {cls:hc, ptr})}${lxScene(nodes, [], {w:280, h:120, label:'The only two numbers kept', scale:.9})}<div class="sc-chips">${scChip('mem', 'numbers kept', 2)}${scChip('tbl', 'a full table would keep', s.h.length + 1)}</div></div>`;
  },
  gen:n=> ({nums:dsRange(n).map(i=> (i*37) % 50)}),
  count:I=> ({cmp:I.nums.length}),
});
