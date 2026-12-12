import {
  DSA_LESSONS
} from "./c.HHNZQBYY.js";
import {
  DS_EASE,
  DS_ICON,
  alAdd,
  alCells,
  alPtr,
  alTreeSvg,
  dsCodeHidden,
  dsMorph,
  dsNarrow,
  dsReduce,
  dsTabKeys,
  kitGuessGate,
  kitQuizGuess,
  scChip,
  scFly,
  scQueue,
  scStack,
  scWrap
} from "./c.RWPEW3MO.js";

// src/js/21-algo.js
import { esc } from "lr-shell";
function alCode(src) {
  const lines = [], L = {};
  src.replace(/^\n+|\s+$/g, "").split("\n").forEach((t, i) => {
    const m = t.match(/\s*(?:#|\/\/)@(\w+)\s*$/);
    if (m) {
      L[m[1]] = i + 1;
      t = t.slice(0, m.index);
    }
    lines.push(t);
  });
  return { lines, L };
}
var pyList = (a) => "[" + a.join(", ") + "]";
var pyStrList = (a) => "[" + a.map((x) => `'${x}'`).join(", ") + "]";
var pyDict = (m) => "{" + [...m].map(([k, v]) => `${k}: ${v}`).join(", ") + "}";
var alRint = (n, lo, hi) => Array.from({ length: n }, () => lo + Math.floor(Math.random() * (hi - lo + 1)));
var alSortedUniq = (n, lo, hi) => {
  const s = /* @__PURE__ */ new Set();
  while (s.size < n) s.add(lo + Math.floor(Math.random() * (hi - lo + 1)));
  return [...s].sort((a, b) => a - b);
};
var ALGOS = [];
function alPrep(d) {
  Object.assign(d, alCode(d.src));
  d.J = d.java ? alCode(d.java) : null;
  d.P = d.pseudo ? alCode(d.pseudo) : null;
  d.opk = d.opk || "cmp";
  return d;
}
var alDef = (d) => {
  alPrep(d);
  ALGOS.push(d);
  return d;
};
var alExtend = (id, x) => {
  const d = ALGOS.find((a) => a.id === id);
  if (!d) throw new Error("no simulation " + id);
  Object.assign(d, x);
  return alPrep(d);
};
var AL_OPS = {
  cmp: "Comparisons",
  upd: "Window updates",
  read: "Reads",
  write: "Writes",
  swap: "Swaps",
  shift: "Shifts",
  look: "Hash lookups",
  put: "Hash inserts",
  add: "Additions",
  call: "Function calls",
  depth: "Deepest call stack",
  visit: "Node visits",
  edge: "Edge checks",
  push: "Pushes",
  pop: "Pops",
  flip: "Pointer changes",
  dp: "Table updates",
  hit: "Cache hits",
  copy: "Copies",
  mul: "Multiplications",
  hash: "Hash computations",
  aux: "Extra memory (items)"
};
var AL_EV = {
  cmp: "compare",
  upd: "window update",
  read: "read",
  write: "write",
  swap: "swap",
  shift: "shift",
  look: "hash lookup",
  put: "hash insert",
  add: "add",
  call: "call",
  visit: "visit node",
  edge: "traverse edge",
  push: "push",
  pop: "pop",
  flip: "change pointer",
  dp: "update state",
  hit: "cache hit",
  copy: "copy",
  mul: "multiply",
  hash: "hash"
};
function alFind(id) {
  return ALGOS.find((a) => a.id === id);
}
var AL_GAUGE = { depth: 1, aux: 1 };
alDef({
  id: "array-max",
  group: "Arrays and hashing",
  title: "Find the largest number",
  blurb: "Walk a list once, keeping the best value seen so far.",
  time: "O(n)",
  space: "O(1)",
  ops: "Comparisons",
  cost: "One comparison per number after the first, so n − 1 in total, whatever the order.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "4, 9, 2, 11, 7, 3", min: 1, max: 14 }],
  rand: () => ({ nums: alRint(7, 1, 60).join(", ") }),
  src: `
def largest(nums):
    best = nums[0]                  #@init
    for i in range(1, len(nums)):   #@loop
        if nums[i] > best:          #@cmp
            best = nums[i]          #@set
    return best                     #@ret

print(largest([4, 9, 2, 11, 7, 3]))  #@call`,
  call: (I) => `print(largest(${pyList(I.nums)}))`,
  trace(I, T) {
    const a = I.nums;
    let best = a[0], bi = 0;
    const V = (cur, x = {}) => Object.assign({ a, cur, bi }, x);
    T.s("init", `Hold on to the first number, <b>${best}</b>. It is the biggest we have seen so far.`, { best }, V(0));
    for (let i = 1; i < a.length; i++) {
      T.s("loop", `Move on to box ${i}.`, { i, best }, V(i));
      T.op();
      const gt = a[i] > best;
      T.s("cmp", `Is ${a[i]} bigger than ${best}? <b>${gt ? "Yes" : "No"}</b>.`, { i, best, "nums[i]": a[i] }, V(i));
      if (gt) {
        best = a[i];
        bi = i;
        T.s("set", `New best: <b>${best}</b>.`, { i, best }, V(i, { fly: [{ from: "c" + i, to: "best", text: String(best) }] }));
      }
    }
    T.s("ret", `We looked at every number once. The biggest is <b>${best}</b>.`, { best }, V(a.length));
    return String(best);
  },
  view(v) {
    const cls = {}, ptr = {};
    v.a.forEach((_, k) => {
      if (k < v.cur) cls[k] = "seen";
    });
    if (v.cur < v.a.length) {
      alAdd(cls, v.cur, "cur");
      alPtr(ptr, v.cur, "i");
    }
    alAdd(cls, v.bi, "best");
    alPtr(ptr, v.bi, "best");
    return `<div class="sc-chips">${scChip("best", "best so far", v.a[v.bi], v.fly ? "new" : "")}</div>` + alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + scFly(v.fly);
  }
});
alDef({
  id: "two-sum",
  group: "Arrays and hashing",
  title: "Two sum with a hash map",
  blurb: "Find two numbers that add to a target in one pass, by remembering what you have seen.",
  time: "O(n)",
  space: "O(n)",
  ops: "Lookups",
  opk: "look",
  cost: "One dictionary lookup per number, and a lookup takes the same time however big the dictionary is. Checking every pair instead would take n × (n − 1) / 2 comparisons.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "3, 8, 4, 6, 11", min: 2, max: 12 }, { k: "target", label: "Target", type: "int", def: "10", lo: -999, hi: 999 }],
  rand: () => {
    const a = alRint(7, 1, 20);
    const i = Math.floor(Math.random() * 7);
    let j = Math.floor(Math.random() * 7);
    if (j === i) j = (i + 3) % 7;
    return { nums: a.join(", "), target: String(a[i] + a[j]) };
  },
  src: `
def two_sum(nums, target):
    seen = {}                        #@init
    for i, n in enumerate(nums):     #@loop
        need = target - n            #@need
        if need in seen:             #@look
            return [seen[need], i]   #@found
        seen[n] = i                  #@store
    return None                      #@none

print(two_sum([3, 8, 4, 6, 11], 10))  #@call`,
  call: (I) => `print(two_sum(${pyList(I.nums)}, ${I.target}))`,
  trace(I, T) {
    const a = I.nums, t = I.target, seen = /* @__PURE__ */ new Map();
    const V = (i, x = {}) => Object.assign({ a, i, map: [...seen] }, x);
    T.s("init", "Start with an empty notebook. In it we will write each number we pass and where we saw it.", { target: t, seen: "{}" }, V(-1));
    for (let i = 0; i < a.length; i++) {
      const n = a[i];
      T.s("loop", `Next up: ${n}, in box ${i}.`, { i, n, seen: pyDict(seen) }, V(i));
      const need = t - n;
      T.s("need", `To reach ${t}, ${n} needs a partner of ${t} − ${n} = <b>${need}</b>.`, { i, n, need, seen: pyDict(seen) }, V(i, { need }));
      T.op();
      const has = seen.has(need);
      T.s("look", has ? `Is ${need} in seen? <b>Yes</b>, at index ${seen.get(need)}.` : `Is ${need} in seen? <b>No</b>. One lookup, however big the dictionary is.`, { i, n, need, seen: pyDict(seen) }, V(i, { need, hit: has, fly: [{ from: "c" + i, to: has ? "m" + need : "map", text: "need " + need, cls: has ? "good" : "out" }] }));
      if (has) {
        const r = [seen.get(need), i];
        T.s("found", `Return <b>[${r.join(", ")}]</b>: ${a[r[0]]} + ${n} = ${t}.`, { i, n, need }, V(i, { pair: r, need, hit: true }));
        return pyList(r);
      }
      seen.set(n, i);
      T.op("put");
      T.s("store", `No partner yet. Write ${n} in the notebook, so a later number can find it.`, { i, n, seen: pyDict(seen) }, V(i, { added: n, fly: [{ from: "c" + i, to: "m" + n, text: `${n} → ${i}` }] }));
    }
    T.s("none", "We reached the end and no two numbers add up to the target. Return None.", { seen: pyDict(seen) }, V(-1));
    return "None";
  },
  view(v) {
    const cls = {}, ptr = {};
    v.a.forEach((_, k) => {
      if (k < v.i) cls[k] = "seen";
    });
    if (v.i >= 0) {
      alAdd(cls, v.i, "cur");
      alPtr(ptr, v.i, "i");
    }
    if (v.pair) v.pair.forEach((k) => alAdd(cls, k, "found"));
    const rows = v.map.map(([k, x]) => `<tr data-k="m${k}" class="${v.hit && k === v.need ? "hit" : ""}${v.added === k ? " new" : ""}"><td>${k}</td><td>${x}</td></tr>`).join("");
    return alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + scFly(v.fly) + `<div class="al-map" data-k="map"><table><caption>seen</caption><thead><tr><th>number</th><th>index</th></tr></thead><tbody>${rows || '<tr class="empty"><td colspan="2">empty</td></tr>'}</tbody></table>${v.need != null ? `<p class="al-look ${v.hit ? "hit" : ""}">looking for <b>${v.need}</b>${v.hit === void 0 ? "" : v.hit ? ": found" : ": not there"}</p>` : ""}</div>`;
  }
});
alDef({
  id: "two-pointers",
  group: "Pointers and windows",
  title: "Two pointers",
  blurb: "In a sorted list, find a pair with a given sum by moving one end at a time.",
  time: "O(n)",
  space: "O(1)",
  ops: "Comparisons",
  cost: "Each step moves lo right or hi left, so the two meet after at most n − 1 steps.",
  inputs: [{ k: "nums", label: "Sorted numbers", type: "ints", def: "1, 3, 4, 6, 8, 11", min: 2, max: 14, sorted: true }, { k: "target", label: "Target", type: "int", def: "10", lo: -999, hi: 999 }],
  rand: () => {
    const a = alSortedUniq(8, 1, 40);
    const i = Math.floor(Math.random() * 4), j = 4 + Math.floor(Math.random() * 4);
    return { nums: a.join(", "), target: String(a[i] + a[j]) };
  },
  src: `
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
  call: (I) => `print(pair_sum(${pyList(I.nums)}, ${I.target}))`,
  trace(I, T) {
    const a = I.nums, t = I.target;
    let lo = 0, hi = a.length - 1;
    const V = (x = {}) => Object.assign({ a, lo, hi, t }, x);
    T.s("init", "Put one finger on the smallest number and one on the largest. The list is sorted, so moving a finger makes the sum smaller or bigger on purpose.", { lo, hi, target: t }, V());
    for (; ; ) {
      const go = lo < hi;
      T.s("loop", go ? `The fingers have not met yet: ${hi - lo + 1} numbers are still in play.` : "The fingers met. Every pair that could work was ruled out.", { lo, hi }, V());
      if (!go) break;
      const s = a[lo] + a[hi];
      T.s("sum", `Add the two numbers under the fingers: ${a[lo]} + ${a[hi]} = <b>${s}</b>.`, { lo, hi, s }, V({ s, fly: [{ from: "c" + lo, to: "sum", text: String(a[lo]) }, { from: "c" + hi, to: "sum", text: "+" + a[hi] }] }));
      T.op();
      T.s("eq", s === t ? `${s} is the target.` : `${s} is not ${t}.`, { lo, hi, s }, V({ s }));
      if (s === t) {
        T.s("found", `They add up to the target. Return the two boxes, <b>(${lo}, ${hi})</b>.`, { lo, hi, s }, V({ found: 1 }));
        return `(${lo}, ${hi})`;
      }
      T.s("lt", s < t ? `${s} is too small. Only a bigger left number can help, so ${a[lo]} is ruled out.` : `${s} is too big. Only a smaller right number can help, so ${a[hi]} is ruled out.`, { lo, hi, s }, V());
      if (s < t) {
        lo++;
        T.s("up", `The left finger steps right, to ${a[lo]}.`, { lo, hi, s }, V({ fly: [{ from: "c" + (lo - 1), to: "c" + lo, text: "lo" }] }));
      } else {
        hi--;
        T.s("down", `The right finger steps left, to ${a[hi]}.`, { lo, hi, s }, V({ fly: [{ from: "c" + (hi + 1), to: "c" + hi, text: "hi" }] }));
      }
    }
    T.s("none", "No pair adds up to the target. Return None.", { lo, hi }, V());
    return "None";
  },
  view(v) {
    const cls = {}, ptr = {};
    v.a.forEach((_, k) => {
      if (k < v.lo || k > v.hi) cls[k] = "dim";
    });
    alAdd(cls, v.lo, v.found ? "found" : "lo");
    alPtr(ptr, v.lo, "lo");
    if (v.hi !== v.lo) {
      alAdd(cls, v.hi, v.found ? "found" : "hi");
    }
    alPtr(ptr, v.hi, "hi");
    return `<div class="sc-chips">${scChip("tgt", "target", v.t)}${scChip("sum", "sum", v.s == null ? "–" : v.s, v.s == null ? "" : v.s === v.t ? "new" : "")}</div>` + alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + scFly(v.fly);
  }
});
alDef({
  id: "sliding-window",
  group: "Pointers and windows",
  title: "Sliding window",
  blurb: "The best sum of k numbers in a row, updating the sum instead of recomputing it.",
  time: "O(n)",
  space: "O(1)",
  ops: "Updates",
  opk: "upd",
  cost: "Each slide adds one number and subtracts one, so the work is n − k updates. Recomputing every window would cost k additions each, or about n × k.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "2, 1, 5, 1, 3, 2, 6, 1", min: 2, max: 14 }, { k: "k", label: "Window size k", type: "int", def: "3", lo: 1, hi: 14 }],
  rand: () => ({ nums: alRint(10, 0, 9).join(", "), k: String(2 + Math.floor(Math.random() * 3)) }),
  check: (I) => I.k > I.nums.length ? `k must be at most ${I.nums.length}, the length of the list.` : "",
  src: `
def best_window(nums, k):
    window = sum(nums[:k])                 #@init
    best = window                          #@best0
    for i in range(k, len(nums)):          #@loop
        window += nums[i] - nums[i - k]    #@slide
        best = max(best, window)           #@best
    return best                            #@ret

print(best_window([2, 1, 5, 1, 3, 2, 6, 1], 3))  #@call`,
  call: (I) => `print(best_window(${pyList(I.nums)}, ${I.k}))`,
  trace(I, T) {
    const a = I.nums, k = I.k;
    let w = 0;
    for (let j = 0; j < k; j++) w += a[j];
    let best = w, bl = 0;
    T.s("init", `Add the first ${k} numbers: window = <b>${w}</b>.`, { k, window: w }, { a, l: 0, r: k - 1, bl: -1, k, w, fly: a.slice(0, k).map((x, j) => ({ from: "c" + j, to: "win", text: "+" + x })) });
    T.s("best0", `That is the best window so far: <b>${best}</b>.`, { k, window: w, best }, { a, l: 0, r: k - 1, bl, k, w, best, fly: [{ from: "win", to: "best", text: String(best) }] });
    for (let i = k; i < a.length; i++) {
      T.s("loop", `Slide the window one step right: ${a[i]} comes in and ${a[i - k]} drops out.`, { i, window: w, best }, { a, l: i - k, r: i - 1, enter: i, leave: i - k, bl, k, w, best });
      w += a[i] - a[i - k];
      T.op();
      T.s("slide", `Add the newcomer, take away the leaver: ${w - a[i] + a[i - k]} + ${a[i]} − ${a[i - k]} = <b>${w}</b>. Two small sums, not ${k} additions.`, { i, window: w, best }, { a, l: i - k + 1, r: i, bl, k, w, best, fly: [{ from: "c" + i, to: "win", text: "+" + a[i] }, { from: "c" + (i - k), to: "win", text: "−" + a[i - k], cls: "out" }] });
      const better = w > best;
      if (better) {
        best = w;
        bl = i - k + 1;
      }
      T.s("best", better ? `That beats the best, so the best is now <b>${best}</b>.` : `${w} does not beat ${best}. The best stays.`, { i, window: w, best }, { a, l: i - k + 1, r: i, bl, k, w, best, fly: better ? [{ from: "win", to: "best", text: String(best) }] : null });
    }
    T.s("ret", `Return <b>${best}</b>: the numbers from index ${bl} to ${bl + k - 1}.`, { best }, { a, l: -1, r: -2, bl, k, w, best });
    return String(best);
  },
  view(v) {
    const cls = {}, ptr = {};
    for (let j = v.l; j <= v.r; j++) alAdd(cls, j, "win");
    if (v.enter != null) {
      alAdd(cls, v.enter, "enter");
      alPtr(ptr, v.enter, "in");
      alAdd(cls, v.leave, "leave");
      alPtr(ptr, v.leave, "out");
    }
    if (v.bl >= 0) for (let j = v.bl; j < v.bl + v.k; j++) alAdd(cls, j, "bestw");
    const chips = v.w == null ? "" : `<div class="sc-chips">${scChip("win", "window sum", v.w)}${v.best != null ? scChip("best", "best so far", v.best) : ""}</div>`;
    return chips + alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + scFly(v.fly) + `<p class="al-legend"><span class="lg win"></span>window <span class="lg bestw"></span>best so far</p>`;
  }
});
alDef({
  id: "binary-search",
  group: "Searching and sorting",
  title: "Binary search",
  blurb: "Halve a sorted list with every comparison until the target is found or ruled out.",
  time: "O(log n)",
  space: "O(1)",
  ops: "Comparisons",
  cost: "Each comparison halves what is left, so 1,000,000 sorted items need at most 20 comparisons.",
  inputs: [{ k: "nums", label: "Sorted numbers", type: "ints", def: "2, 5, 8, 12, 16, 23, 38, 56, 72, 91", min: 1, max: 16, sorted: true }, { k: "target", label: "Target", type: "int", def: "23", lo: -999, hi: 999 }],
  rand: () => {
    const a = alSortedUniq(12, 1, 99);
    return { nums: a.join(", "), target: String(Math.random() < 0.8 ? a[Math.floor(Math.random() * 12)] : 50) };
  },
  src: `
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
  call: (I) => `print(search(${pyList(I.nums)}, ${I.target}))`,
  trace(I, T) {
    const a = I.nums, t = I.target;
    let lo = 0, hi = a.length - 1, mid = null;
    const V = (x = {}) => Object.assign({ a, t, lo, hi, mid }, x);
    const boxes = (n) => `${n} box${n === 1 ? "" : "es"}`;
    T.s("init", `We are looking for <b>${t}</b>. <b>lo</b> and <b>hi</b> mark the first and last box still in play. The list is sorted, so we can start in the middle. For now, it could be in any of the ${boxes(a.length)}.`, { lo, hi, target: t }, V());
    for (; ; ) {
      const go = lo <= hi;
      T.s("loop", go ? `${boxes(hi - lo + 1)} still in play.` : `No boxes are left in play.`, { lo, hi }, V());
      if (!go) break;
      mid = Math.floor((lo + hi) / 2);
      T.s("mid", `Jump to the middle of the boxes still in play: box <b>${mid}</b>.`, { lo, hi, mid }, V());
      T.op();
      const eq = a[mid] === t;
      T.s("eq", eq ? `Box ${mid} holds <b>${t}</b>. That is the one.` : `Box ${mid} holds <b>${a[mid]}</b>, not ${t}.`, { lo, hi, mid }, V({ fly: [{ from: "tgt", to: "c" + mid, text: String(t), cls: eq ? "good" : "out" }] }));
      if (eq) {
        T.s("found", `Found it in box <b>${mid}</b>. Return ${mid}.`, { lo, hi, mid }, V({ found: 1 }));
        return String(mid);
      }
      const lt = a[mid] < t;
      T.s("lt", lt ? `${a[mid]} is smaller than ${t}. The list is sorted, so every box to its left is too small as well. Cross out ${boxes(mid - lo + 1)}.` : `${a[mid]} is bigger than ${t}. The list is sorted, so every box to its right is too big as well. Cross out ${boxes(hi - mid + 1)}.`, { lo, hi, mid }, V({ cut: lt ? [lo, mid] : [mid, hi] }));
      if (lt) {
        const o = lo;
        lo = mid + 1;
        T.s("right", lo <= hi ? `Only boxes ${lo} to ${hi} are left. lo moves to ${lo}.` : `lo moves to ${lo}, past hi.`, { lo, hi, mid }, V({ moved: 1, fly: lo < a.length ? [{ from: "c" + o, to: "c" + lo, text: "lo" }] : null }));
      } else {
        const o = hi;
        hi = mid - 1;
        T.s("left", hi >= lo ? `Only boxes ${lo} to ${hi} are left. hi moves to ${hi}.` : `hi moves to ${hi}, before lo.`, { lo, hi, mid }, V({ moved: 1, fly: hi >= 0 ? [{ from: "c" + o, to: "c" + hi, text: "hi" }] : null }));
      }
    }
    T.s("none", `Every box was crossed out, so ${t} is not in the list. Return <b>-1</b>.`, { lo, hi }, V({ mid: null }));
    return "-1";
  },
  view(v) {
    const cls = {}, ptr = {};
    v.a.forEach((_, k) => {
      if (k < v.lo || k > v.hi) cls[k] = "dim";
    });
    if (v.cut) for (let k = v.cut[0]; k <= v.cut[1]; k++) alAdd(cls, k, "cut");
    if (v.lo < v.a.length) alPtr(ptr, v.lo, "lo");
    if (v.hi >= 0) alPtr(ptr, v.hi, "hi");
    if (v.mid != null) {
      alAdd(cls, v.mid, v.found ? "found" : "cur");
      alPtr(ptr, v.mid, "mid");
    }
    const left = Math.max(0, v.hi - v.lo + 1);
    return `<div class="sc-chips">${scChip("tgt", "looking for", v.t)}${scChip("left", "boxes in play", left, v.moved ? "new" : "")}</div>` + alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + scFly(v.fly);
  }
});
alDef({
  id: "insertion-sort",
  group: "Searching and sorting",
  title: "Insertion sort",
  blurb: "Grow a sorted part on the left, sliding each new number into place.",
  time: "O(n²)",
  space: "O(1)",
  ops: "Comparisons",
  cost: "A sorted list needs only n − 1 comparisons. A reversed one needs n × (n − 1) / 2, because every number slides all the way left. Try both.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "5, 2, 9, 1, 5, 6", min: 1, max: 12 }],
  rand: () => ({ nums: alRint(8, 1, 40).join(", ") }),
  src: `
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
  call: (I) => `print(insertion_sort(${pyList(I.nums)}))`,
  trace(I, T) {
    const a = [...I.nums], ids = a.map((_, k) => k);
    const V = (x) => Object.assign({ a: [...a], ids: [...ids] }, x);
    for (let i = 1; i < a.length; i++) {
      T.s("loop", `Everything left of box ${i} is already in order. Now place box ${i}.`, { i }, V({ sorted: i, i }));
      const key = a[i], kid = ids[i];
      ids[i] = "gap";
      T.s("key", `Lift ${key} out of its box, so the box is free.`, { i, key }, V({ sorted: i, key, kid, hole: i }));
      let j = i - 1;
      T.s("j", `Look at its left neighbour.`, { i, key, j }, V({ sorted: i, key, kid, hole: i, j }));
      for (; ; ) {
        const c = j >= 0 && a[j] > key;
        if (j >= 0) T.op();
        T.s("cmp", j < 0 ? "We reached the start of the list." : c ? `${a[j]} is bigger than ${key}, so it must move one box right.` : `${a[j]} is not bigger than ${key}. The gap is the right spot.`, { i, key, j }, V({ sorted: i, key, kid, hole: j + 1, j }));
        if (!c) break;
        a[j + 1] = a[j];
        ids[j + 1] = ids[j];
        ids[j] = "gap";
        T.op("shift");
        T.s("shift", `Slide ${a[j]} one box to the right to make room.`, { i, key, j }, V({ sorted: i, key, kid, hole: j, j }));
        j--;
        T.s("dec", `Look one box further left.`, { i, key, j }, V({ sorted: i, key, kid, hole: j + 1, j }));
      }
      a[j + 1] = key;
      ids[j + 1] = kid;
      T.s("place", `Drop ${key} into the gap at box ${j + 1}.`, { i, key, j }, V({ sorted: i + 1, placed: j + 1 }));
    }
    T.s("ret", `Sorted. Return ${pyList(a)}.`, { nums: pyList(a) }, V({ sorted: a.length }));
    return pyList(a);
  },
  view(v) {
    const cls = {}, ptr = {};
    v.a.forEach((_, k) => {
      if (k < v.sorted) cls[k] = "done";
    });
    if (v.hole != null) {
      alAdd(cls, v.hole, "hole");
      alPtr(ptr, v.hole, "gap");
    }
    if (v.j != null && v.j >= 0) alPtr(ptr, v.j, "j");
    if (v.placed != null) alAdd(cls, v.placed, "found");
    const keys = v.ids.map((x) => x === "gap" ? "gap" : "e" + x), shown = v.a.map((x, k) => v.ids[k] === "gap" ? "" : x);
    return (v.key != null ? `<p class="al-key">key <b class="sc-lift" data-k="e${v.kid}">${v.key}</b></p>` : `<p class="al-key empty">key</p>`) + alCells(shown, { cls, ptr, keys, label: "List: " + v.a.join(", ") }) + `<p class="al-legend"><span class="lg done"></span>sorted part <span class="lg hole"></span>free spot</p>`;
  }
});
function fibTree(n) {
  const nodes = [], edges = [];
  let leaf = 0;
  (function b(k, d, p) {
    const id = nodes.length;
    nodes.push({ id, n: k, d, kids: [] });
    if (p != null) {
      nodes[p].kids.push(id);
      edges.push([p, id]);
    }
    if (k < 2) {
      nodes[id].x = leaf++;
      return id;
    }
    b(k - 1, d + 1, id);
    b(k - 2, d + 1, id);
    nodes[id].x = (nodes[nodes[id].kids[0]].x + nodes[nodes[id].kids[1]].x) / 2;
    return id;
  })(n, 0, null);
  return { nodes, edges, leaves: leaf, depth: Math.max(...nodes.map((x) => x.d)) };
}
alDef({
  id: "recursion",
  group: "Recursion and trees",
  title: "Recursion: the call tree",
  blurb: "Watch fib(n) call itself, wait for its answers, and add them on the way back.",
  time: "O(2ⁿ)",
  space: "O(n)",
  ops: "Calls",
  opk: "call",
  cost: "Each call makes two more, so the calls roughly double with n: fib(7) makes 41, fib(20) makes 21,891. The same small values are worked out again and again. Memoization stores each answer once and brings it down to n + 1 calls.",
  inputs: [{ k: "n", label: "n", type: "int", def: "5", lo: 1, hi: 7 }],
  rand: () => ({ n: String(3 + Math.floor(Math.random() * 4)) }),
  src: `
def fib(n):
    if n < 2:                          #@base
        return n                       #@baseret
    return fib(n - 1) + fib(n - 2)     #@rec

print(fib(5))   #@call`,
  call: (I) => `print(fib(${I.n}))`,
  trace(I, T) {
    const G = fibTree(I.n), st = G.nodes.map(() => ""), val = G.nodes.map(() => null), seen = {};
    const stack = [];
    const V = (x = {}) => Object.assign({ n: I.n, st: [...st], val: [...val] }, x);
    const vars = () => ({ n: stack.length ? G.nodes[stack[stack.length - 1]].n : "—", "call stack": stack.map((id) => "fib(" + G.nodes[id].n + ")").join(" → ") || "empty" });
    T.s("call", `Start: print(fib(${I.n})).`, vars(), V());
    function call(id) {
      const N = G.nodes[id];
      stack.push(id);
      st[id] = "active";
      T.op();
      T.g("depth", stack.length);
      const rep = seen[N.n];
      T.s("base", `fib(${N.n}) starts. Is ${N.n} < 2?${rep ? ` <span class="al-warn">fib(${N.n}) was already worked out once. This call does it all again.</span>` : ""}`, vars(), V({ rep: rep ? N.n : null }));
      if (N.n < 2) {
        st[id] = "done";
        val[id] = N.n;
        seen[N.n] = 1;
        T.s("baseret", `Base case: return <b>${N.n}</b>.`, vars(), V());
        stack.pop();
        return N.n;
      }
      st[id] = "wait";
      T.s("rec", `fib(${N.n}) needs fib(${N.n - 1}) first. It waits while that runs.`, vars(), V());
      const a = call(N.kids[0]);
      st[id] = "active";
      T.s("rec", `fib(${N.n - 1}) returned ${a}. Now fib(${N.n}) calls fib(${N.n - 2}).`, vars(), V());
      st[id] = "wait";
      const b = call(N.kids[1]);
      st[id] = "done";
      val[id] = a + b;
      seen[N.n] = 1;
      T.s("rec", `fib(${N.n}) = ${a} + ${b} = <b>${a + b}</b>. Return it.`, vars(), V());
      stack.pop();
      return a + b;
    }
    const r = call(0);
    T.s("call", `print shows <b>${r}</b>, after ${G.nodes.length} calls.`, vars(), V());
    return String(r);
  },
  view(v) {
    const G = fibTree(v.n), dx = 46, dy = 62, W = Math.max(1, G.leaves) * dx + 20, H = (G.depth + 1) * dy + 24;
    const nodes = G.nodes.map((x) => ({ id: x.id, x: 16 + x.x * dx + dx / 2 - 6, y: 26 + x.d * dy, t: String(x.n), sub: v.val[x.id] != null ? "= " + v.val[x.id] : "" }));
    const st = {};
    G.nodes.forEach((x) => {
      const c = v.st[x.id];
      st[x.id] = (c || "idle") + (v.rep != null && x.n === v.rep && c === "active" ? " rep" : "");
    });
    const edges = G.edges.map(([a, b]) => [a, b, v.st[b] === "active" || v.st[b] === "wait" ? "on" : ""]);
    const open = G.nodes.filter((x) => v.st[x.id] === "wait" || v.st[x.id] === "active").sort((a, b) => a.d - b.d).map((x) => ({ name: `fib(${x.n})`, key: x.id, note: v.st[x.id] === "active" ? "running" : "waiting for its calls" }));
    return `<div class="sc-row">` + alTreeSvg(nodes, edges, st, { w: W, h: H, r: 15, label: `Call tree of fib(${v.n})`, max: Math.max(320, W * 1.25) }) + scStack(open) + `</div><p class="al-legend"><span class="lg active"></span>running <span class="lg wait"></span>waiting for a call <span class="lg done"></span>returned</p>`;
  }
});
alDef({
  id: "linked-list",
  group: "Recursion and trees",
  title: "Reverse a linked list",
  blurb: "Flip every next pointer with three variables: prev, cur and nxt.",
  time: "O(n)",
  space: "O(1)",
  ops: "Pointer flips",
  opk: "flip",
  cost: "One pass, one flip per node, and only three extra variables however long the list is.",
  inputs: [{ k: "vals", label: "Values", type: "ints", def: "1, 2, 3, 4", min: 1, max: 8 }],
  rand: () => ({ vals: alRint(5, 1, 9).join(", ") }),
  src: `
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
  call: (I) => `head = None
for v in reversed(${pyList(I.vals)}):
    head = Node(v, head)
node = reverse(head)
out = []
while node:
    out.append(node.val)
    node = node.next
print(out)`,
  trace(I, T) {
    const v = I.vals, n = v.length, dir = v.map(() => "r");
    let prev = -1, cur = null, nxt = null;
    const nm = (k) => k == null ? "—" : k < 0 || k >= n ? "None" : "node " + v[k];
    const V = (x = {}) => Object.assign({ v, dir: [...dir], prev, cur, nxt }, x);
    const vars = () => ({ prev: nm(prev), cur: nm(cur), nxt: nm(nxt) });
    T.s("call", `The list is built: ${v.join(" → ")} → None.`, {}, V());
    T.s("init", "Nothing is reversed yet, so the new list is empty.", vars(), V());
    cur = 0;
    T.s("cur", `Start at the head, the node holding ${v[0]}.`, vars(), V({ fly: [{ from: "L-1", to: "L0", text: "cur" }] }));
    for (; ; ) {
      T.s("loop", cur < n ? `There is still a node to turn round: ${nm(cur)}.` : "We walked off the end. Every arrow is turned round.", vars(), V());
      if (cur >= n) break;
      nxt = cur + 1;
      T.s("nxt", `Remember where ${nm(nxt)} is before we turn the arrow round, or the rest of the list is lost.`, vars(), V({ fly: [{ from: "L" + cur, to: "L" + nxt, text: "nxt" }] }));
      dir[cur] = "l";
      T.op();
      T.s("flip", `Point ${v[cur]} back at ${prev < 0 ? "None" : v[prev]}.`, vars(), V());
      const op = prev;
      prev = cur;
      T.s("prev", `${nm(prev)} is now the front of the reversed part.`, vars(), V({ fly: [{ from: "L" + op, to: "L" + prev, text: "prev" }] }));
      cur = nxt;
      T.s("adv", `Step forward to ${nm(cur)}.`, vars(), V({ fly: [{ from: "L" + prev, to: "L" + cur, text: "cur", cls: "good" }] }));
    }
    T.s("ret", `${nm(prev)} is the new head. Return it.`, vars(), V());
    const out = pyList([...v].reverse());
    T.s("call", `print shows <b>${out}</b>.`, {}, Object.assign(V(), { done: 1 }));
    return out;
  },
  view(s) {
    const n = s.v.length, ptr = (k) => ["prev", "cur", "nxt"].filter((p) => s[p] === k);
    const lab = (k) => `<span class="al-p">${ptr(k).map((p) => `<i>${p}</i>`).join("")}</span>`;
    const head = s.done ? n - 1 : 0;
    const wire = (dir, on) => `<svg class="ll-w ${dir}${on ? " on" : ""}" viewBox="0 0 60 64" preserveAspectRatio="none" aria-hidden="true">${dir === "r" ? '<path d="M2 20 C 20 4, 40 4, 56 20"/><path class="hd" d="M49 16l7 4-8 3"/>' : '<path d="M58 44 C 40 60, 20 60, 4 44"/><path class="hd" d="M11 48l-7-4 8-3"/>'}</svg>`;
    const gap = (k) => {
      const r = k >= 0 && k < n && s.dir[k] === "r", l = k + 1 < n && k + 1 >= 0 && s.dir[k + 1] === "l";
      return `<div class="ll-gap">${r ? wire("r", s.nxt === k + 1 && s.cur === k) : ""}${l ? wire("l", s.prev === k + 1) : ""}</div>`;
    };
    let h = `<div class="ll" style="--n:${n}" role="img" aria-label="Linked list: ${s.v.join(", ")}">`;
    h += `<div class="ll-none" data-k="L-1"><span>None</span>${lab(-1)}</div>` + gap(-1);
    for (let k = 0; k < n; k++) {
      h += `<div data-k="L${k}" class="ll-node${s.cur === k ? " cur" : ""}${s.dir[k] === "l" ? " flipped" : ""}">${k === head ? '<span class="ll-head">head</span>' : ""}<div class="ll-box"><span class="ll-val">${s.v[k]}</span><span class="ll-nx" title="next"><i></i></span></div>${lab(k)}</div>`;
      h += gap(k);
    }
    h += `<div class="ll-none" data-k="L${n}"><span>None</span>${lab(n)}</div></div>${scFly(s.fly)}`;
    h += `<p class="ll-key"><span><i class="r"></i>next points forward</span><span><i class="l"></i>next turned round</span><span>${s.dir.filter((d) => d === "l").length} of ${n} turned</span></p>`;
    return h;
  }
});
function bstBuild(vals) {
  const nodes = [];
  let root = null;
  vals.forEach((x) => {
    const id = nodes.length;
    nodes.push({ id, v: x, l: null, r: null, d: 0 });
    if (root == null) {
      root = id;
      return;
    }
    let c = root, d = 1;
    for (; ; ) {
      const N = nodes[c];
      if (x < N.v) {
        if (N.l == null) {
          N.l = id;
          break;
        }
        c = N.l;
      } else {
        if (N.r == null) {
          N.r = id;
          break;
        }
        c = N.r;
      }
      d++;
    }
    nodes[id].d = d;
  });
  let rank = 0;
  (function w(id) {
    if (id == null) return;
    w(nodes[id].l);
    nodes[id].x = rank++;
    w(nodes[id].r);
  })(root);
  return { nodes, root };
}
alDef({
  id: "tree",
  group: "Recursion and trees",
  title: "Tree traversal (in-order)",
  blurb: "Visit a binary search tree left, node, right, and the values come out sorted.",
  time: "O(n)",
  space: "O(h)",
  ops: "Visits",
  opk: "visit",
  cost: "Every node is visited once. The call stack is as deep as the tree is tall (h): about log n for a balanced tree, but n if you insert values already in order. Try 1, 2, 3, 4, 5.",
  inputs: [{ k: "vals", label: "Insert in this order", type: "ints", def: "8, 3, 10, 1, 6, 14, 4", min: 1, max: 11 }],
  rand: () => ({ vals: alSortedUniq(8, 1, 60).sort(() => Math.random() - 0.5).join(", ") }),
  src: `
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
  call: (I) => `root = None
for v in ${pyList(I.vals)}:
    root = insert(root, v)
out = []
inorder(root, out)
print(out)`,
  trace(I, T) {
    const B = bstBuild(I.vals), N = B.nodes, out = [], stack = [], seenIds = [];
    let act = null;
    const V = (x = {}) => Object.assign({ vals: I.vals, act, stack: [...stack], seen: [...seenIds], out: [...out] }, x);
    const vars = () => ({ node: act == null ? "None" : N[act].v, out: pyList(out), "call stack": stack.map((id) => N[id].v).join(" → ") || "empty" });
    T.s("call", "Insert each value: smaller goes left, bigger or equal goes right. Then walk the tree in order.", { out: "[]" }, V());
    function go(id, side, parent) {
      if (id == null) {
        const was = act;
        act = null;
        T.s("base", `The ${side} child of ${N[parent].v} is None.`, vars(), V());
        T.s("baseret", "Nothing there: return.", vars(), V());
        act = was;
        return;
      }
      act = id;
      stack.push(id);
      T.g("depth", stack.length);
      T.s("base", `Arrive at ${N[id].v}.`, vars(), V());
      T.s("left", `Before visiting ${N[id].v}, go all the way down its left side.`, vars(), V());
      go(N[id].l, "left", id);
      act = id;
      out.push(N[id].v);
      seenIds.push(id);
      T.op();
      T.s("visit", `Everything smaller, on the left of ${N[id].v}, is done. Write ${N[id].v} down next.`, vars(), V({ fly: [{ from: "n-" + id, to: "o" + (out.length - 1), text: String(N[id].v) }] }));
      T.s("right", `Now the right side of ${N[id].v}.`, vars(), V());
      go(N[id].r, "right", id);
      stack.pop();
      act = stack.length ? stack[stack.length - 1] : null;
    }
    go(B.root, "root", null);
    act = null;
    T.s("call", `print shows <b>${pyList(out)}</b>: in-order on a search tree gives sorted values.`, vars(), V());
    return pyList(out);
  },
  view(v) {
    const B = bstBuild(v.vals), n = B.nodes.length, dx = 50, dy = 62, depth = Math.max(...B.nodes.map((x) => x.d));
    const W = n * dx + 20, H = (depth + 1) * dy + 20;
    const nodes = B.nodes.map((x) => ({ id: x.id, x: 10 + x.x * dx + dx / 2, y: 26 + x.d * dy, t: String(x.v) }));
    const edges = [];
    B.nodes.forEach((x) => {
      if (x.l != null) edges.push([x.id, x.l, v.stack.includes(x.l) ? "on" : ""]);
      if (x.r != null) edges.push([x.id, x.r, v.stack.includes(x.r) ? "on" : ""]);
    });
    const st = {};
    B.nodes.forEach((x) => {
      st[x.id] = (x.id === v.act ? "active" : v.stack.includes(x.id) ? "wait" : "idle") + (v.seen.includes(x.id) ? " done" : "");
    });
    return alTreeSvg(nodes, edges, st, { w: W, h: H, label: "Binary search tree", max: Math.max(320, W * 1.2), fx: "n-" }) + `<p class="al-cap">written down, in order</p>` + (v.out.length ? alCells(v.out, { small: 1, noIdx: 1, keys: v.out.map((_, k) => "o" + k), label: "Visited: " + v.out.join(", ") }) : '<p class="iw-empty">nothing yet</p>') + scFly(v.fly) + `<p class="al-legend"><span class="lg active"></span>current call <span class="lg wait"></span>on the call stack <span class="lg done"></span>visited</p>`;
  }
});
function alGraph(edges) {
  const adj = /* @__PURE__ */ new Map(), add = (a, b) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a).push(b);
  };
  edges.forEach(([a, b]) => {
    add(a, b);
    add(b, a);
  });
  return adj;
}
alDef({
  id: "graph-bfs",
  group: "Graphs and dynamic programming",
  title: "Graph: breadth-first search",
  blurb: "Explore a graph in waves from the start, with a queue, to find every shortest distance.",
  time: "O(V + E)",
  space: "O(V)",
  ops: "Edge checks",
  opk: "edge",
  cost: "Every node goes into the queue once (V) and every edge is checked from both ends (2E). A list's pop(0) moves every item; collections.deque does it in constant time, which matters for big graphs.",
  inputs: [{ k: "edges", label: "Edges", type: "edges", def: "A-B, A-C, B-D, C-D, C-E, D-F, E-F", min: 1, max: 14 }, { k: "start", label: "Start", type: "name", def: "A" }],
  rand: () => {
    const ns = "ABCDEFG".split(""), es = /* @__PURE__ */ new Set();
    for (let i = 1; i < 7; i++) es.add(ns[Math.floor(Math.random() * i)] + "-" + ns[i]);
    while (es.size < 9) {
      const a = Math.floor(Math.random() * 7), b = Math.floor(Math.random() * 7);
      if (a !== b && !es.has(ns[b] + "-" + ns[a])) es.add(ns[a] + "-" + ns[b]);
    }
    return { edges: [...es].join(", "), start: "A" };
  },
  check: (I) => alGraph(I.edges).has(I.start) ? "" : `${I.start} is not in the graph.`,
  src: `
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
  call: (I) => `edges = [${I.edges.map(([a, b]) => `("${a}", "${b}")`).join(", ")}]
graph = {}
for a, b in edges:
    graph.setdefault(a, []).append(b)
    graph.setdefault(b, []).append(a)
print(sorted(bfs(graph, "${I.start}").items()))`,
  trace(I, T) {
    const adj = alGraph(I.edges), s = I.start, dist = /* @__PURE__ */ new Map([[s, 0]]);
    let queue = [], node = null, nb = null;
    const V = (x = {}) => Object.assign({ edges: I.edges, start: s, dist: [...dist], queue: [...queue], node, nb }, x);
    const vars = () => ({ node: node || "—", nb: nb || "—", queue: pyStrList(queue), dist: "{" + [...dist].map(([k, d]) => `'${k}': ${d}`).join(", ") + "}" });
    T.s("init", `${s} is 0 steps from itself.`, vars(), V());
    queue = [s];
    T.op("push");
    T.s("q", "The queue holds nodes waiting to be explored, nearest first.", vars(), V());
    for (; ; ) {
      T.s("loop", queue.length ? `${queue.length} node${queue.length > 1 ? "s" : ""} in the queue.` : "The queue is empty: every node you can reach has its distance.", vars(), V());
      if (!queue.length) break;
      node = queue.shift();
      nb = null;
      T.op("pop");
      T.s("pop", `Take <b>${node}</b> from the front. It is ${dist.get(node)} step${dist.get(node) === 1 ? "" : "s"} from ${s}.`, vars(), V({ fly: [{ from: "q-" + node, to: "n-" + node, text: node }] }));
      for (const x of adj.get(node)) {
        nb = x;
        T.s("nb", `Neighbour of ${node}: ${nb}.`, vars(), V());
        T.op();
        const has = dist.has(nb);
        T.s("check", has ? `${nb} already has a distance (${dist.get(nb)}). Skip it.` : `${nb} has no distance yet.`, vars(), V({ skip: has }));
        if (!has) {
          dist.set(nb, dist.get(node) + 1);
          T.s("set", `${nb} is ${dist.get(nb)} step${dist.get(nb) > 1 ? "s" : ""} away: one more than ${node}.`, vars(), V());
          queue.push(nb);
          T.op("push");
          T.s("push", `Add ${nb} to the back of the queue.`, vars(), V({ fly: [{ from: "n-" + nb, to: "q-" + nb, text: nb }] }));
        }
      }
      nb = null;
    }
    node = null;
    T.s("ret", "Return the distances.", vars(), V());
    const out = "[" + [...dist].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, d]) => `('${k}', ${d})`).join(", ") + "]";
    T.s("call", `print shows <b>${esc(out)}</b>.`, vars(), V());
    return out;
  },
  view(v) {
    const adj = alGraph(v.edges), names = [...adj.keys()];
    const lay = /* @__PURE__ */ new Map([[v.start, 0]]), q = [v.start];
    while (q.length) {
      const x = q.shift();
      adj.get(x).forEach((y) => {
        if (!lay.has(y)) {
          lay.set(y, lay.get(x) + 1);
          q.push(y);
        }
      });
    }
    const maxL = Math.max(0, ...lay.values());
    names.forEach((x) => {
      if (!lay.has(x)) lay.set(x, maxL + 1);
    });
    const cols = {};
    names.forEach((x) => (cols[lay.get(x)] = cols[lay.get(x)] || []).push(x));
    const nc = Math.max(...Object.keys(cols).map(Number)) + 1, rows = Math.max(...Object.values(cols).map((c) => c.length));
    const W = nc * 96 + 20, H = rows * 72 + 30, pos = {};
    Object.entries(cols).forEach(([c, xs]) => xs.forEach((x, i) => pos[x] = { x: 58 + c * 96, y: H / 2 + (i - (xs.length - 1) / 2) * 72 }));
    const dist = new Map(v.dist);
    const nodes = names.map((x) => ({ id: x, x: pos[x].x, y: pos[x].y, t: x, sub: dist.has(x) ? "d = " + dist.get(x) : "" }));
    const st = {};
    names.forEach((x) => {
      st[x] = x === v.node ? "active" : v.queue.includes(x) ? "wait" : dist.has(x) ? "done" : "idle";
    });
    const edges = v.edges.map(([a, b]) => [a, b, v.node && v.nb && (a === v.node && b === v.nb || b === v.node && a === v.nb) ? v.skip ? "on skip" : "on" : ""]);
    return alTreeSvg(nodes, edges, st, { w: W, h: H, label: "Graph", max: Math.max(320, W * 1.2), fx: "n-" }) + scQueue(v.queue, { label: "queue", cls: (x, i) => i === 0 ? "next" : "" }) + scFly(v.fly);
  }
});
alDef({
  id: "dp-coins",
  group: "Graphs and dynamic programming",
  title: "Dynamic programming: coin change",
  blurb: "Fill a table of answers to smaller amounts, and build each answer from earlier ones.",
  time: "O(amount × coins)",
  space: "O(amount)",
  ops: "Table checks",
  opk: "cmp",
  cost: "Each amount from 1 up tries each coin once. Trying every combination of coins instead grows exponentially with the amount.",
  inputs: [{ k: "coins", label: "Coins", type: "ints", def: "1, 3, 4", min: 1, max: 4, lo: 1, hi: 20 }, { k: "amount", label: "Amount", type: "int", def: "6", lo: 1, hi: 20 }],
  rand: () => ({ coins: alSortedUniq(3, 2, 7).join(", "), amount: String(8 + Math.floor(Math.random() * 9)) }),
  src: `
def min_coins(coins, amount):
    INF = amount + 1                                 #@init
    dp = [0] + [INF] * amount                        #@table
    for a in range(1, amount + 1):                   #@loop
        for c in coins:                              #@coin
            if c <= a and dp[a - c] + 1 < dp[a]:     #@cmp
                dp[a] = dp[a - c] + 1                #@set
    return dp[amount] if dp[amount] <= amount else -1   #@ret

print(min_coins([1, 3, 4], 6))  #@call`,
  call: (I) => `print(min_coins(${pyList(I.coins)}, ${I.amount}))`,
  trace(I, T) {
    const coins = I.coins, A = I.amount, INF = A + 1, dp = [0, ...Array(A).fill(INF)];
    const f = (x) => x >= INF ? "∞" : String(x);
    const V = (x = {}) => Object.assign({ dp: [...dp], INF, coins }, x);
    T.s("init", `Start every amount at ∞, meaning "we do not know a way yet".`, { INF }, V());
    T.s("table", "Each box will hold the fewest coins that make its amount. Amount 0 needs no coins, so its box is 0.", { INF, dp: "[" + dp.map(f).join(", ") + "]" }, V());
    for (let a = 1; a <= A; a++) {
      T.s("loop", `Now find the fewest coins for amount ${a}.`, { a }, V({ a }));
      for (const c of coins) {
        T.s("coin", `Try a ${c} coin.`, { a, c }, V({ a, c }));
        T.op();
        const fits = c <= a, ok = fits && dp[a - c] + 1 < dp[a];
        T.s("cmp", !fits ? `${c} > ${a}: this coin is too big.` : ok ? `A ${c} coin plus the best way to make ${a - c} (dp[${a - c}] = ${f(dp[a - c])}) is ${dp[a - c] + 1} coins, better than ${f(dp[a])}.` : `dp[${a - c}] + 1 = ${f(dp[a - c] + 1)}: not better than ${f(dp[a])}.`, { a, c, "dp[a]": f(dp[a]), "dp[a - c]": fits ? f(dp[a - c]) : "—" }, V({ a, c, from: fits ? a - c : null, ok }));
        if (ok) {
          dp[a] = dp[a - c] + 1;
          T.op("dp");
          T.s("set", `So amount ${a} needs <b>${dp[a]}</b> coin${dp[a] === 1 ? "" : "s"}: the answer for ${a - c} plus one ${c} coin.`, { a, c, "dp[a]": dp[a] }, V({ a, c, from: a - c, set: 1, ok: true, fly: [{ from: "dp" + (a - c), to: "dp" + a, text: `${dp[a - c]} + 1` }] }));
        }
      }
    }
    const r = dp[A] <= A ? dp[A] : -1;
    T.s("ret", r >= 0 ? `The box for ${A} says <b>${r}</b> coins. That is the answer.` : `dp[${A}] is still ∞: no mix of these coins makes ${A}. Return <b>-1</b>.`, { "dp[amount]": f(dp[A]) }, V({ a: A }));
    return String(r);
  },
  view(v) {
    const cls = {}, ptr = {};
    if (v.a != null) {
      alAdd(cls, v.a, v.set ? "found" : "cur");
      alPtr(ptr, v.a, "a");
    }
    if (v.from != null) {
      alAdd(cls, v.from, "from");
      alPtr(ptr, v.from, "a − c");
    }
    if (v.a != null) for (let k = v.a + 1; k < v.dp.length; k++) alAdd(cls, k, "dim");
    const arcs = v.from != null ? [{ from: "dp" + v.from, to: "dp" + v.a, label: `+ one ${v.c} coin`, cls: v.ok ? "on" : "no" }] : [];
    const coins = v.coins ? `<div class="sc-coins" aria-label="Coins"><span class="sc-ql">coins</span>${v.coins.map((c) => `<b class="${c === v.c ? v.a != null && c > v.a ? "big" : "on" : ""}">${c}</b>`).join("")}</div>` : "";
    return coins + `<p class="al-cap">dp: fewest coins for each amount</p>` + scWrap(alCells(v.dp, { cls, ptr, keys: v.dp.map((_, i) => "dp" + i), fmt: (x) => x >= v.INF ? "∞" : String(x), label: "dp table" }), arcs) + scFly(v.fly);
  }
});
alDef({
  id: "stack",
  group: "Stacks and queues",
  title: "Stack: balanced brackets",
  blurb: "Push opening brackets, pop on closing ones, and the last one opened must close first.",
  time: "O(n)",
  space: "O(n)",
  ops: "Pops",
  opk: "pop",
  cost: "Each character is looked at once, and each push and pop takes constant time. The stack can grow to n when every character opens.",
  inputs: [{ k: "text", label: "Text", type: "str", def: "{[()()]}", max: 24 }],
  rand: () => {
    const o = ["()", "[]", "{}"];
    let s = "";
    for (let i = 0; i < 4; i++) {
      const p = o[Math.floor(Math.random() * 3)];
      s = Math.random() < 0.5 ? p[0] + s + p[1] : s + p;
    }
    if (Math.random() < 0.35) {
      const k = Math.floor(Math.random() * s.length);
      s = s.slice(0, k) + s.slice(k + 1);
    }
    return { text: s };
  },
  src: `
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
  call: (I) => `print(balanced("${I.text}"))`,
  trace(I, T) {
    const s = [...I.text], pairs = { ")": "(", "]": "[", "}": "{" }, stack = [];
    const V = (i, x = {}) => Object.assign({ s, i, stack: [...stack] }, x);
    const vars = (ch) => ({ ch: ch == null ? "—" : `'${ch}'`, stack: pyStrList(stack) });
    T.s("init", "Each closing bracket must match the most recent opening bracket that is still open.", vars(), V(-1));
    T.s("stack", "Start with an empty pile.", vars(), V(-1));
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      T.s("loop", `Read the next character: '${esc(ch)}'.`, vars(ch), V(i));
      const op = "([{".includes(ch);
      T.s("open", op ? `'${ch}' opens.` : `'${esc(ch)}' does not open.`, vars(ch), V(i));
      if (op) {
        stack.push(ch);
        T.op("push");
        T.s("push", `Put '${ch}' on top of the pile. It waits for its partner.`, vars(ch), V(i, { pushed: 1, fly: [{ from: "c" + i, to: "st" + (stack.length - 1), text: ch }] }));
        continue;
      }
      const cl = ch in pairs;
      T.s("close", cl ? `'${ch}' closes. It must match the top of the stack.` : `'${esc(ch)}' is not a bracket. Skip it.`, vars(ch), V(i));
      if (!cl) continue;
      if (!stack.length) {
        T.s("pop", "The stack is empty, so there is nothing for it to close.", vars(ch), V(i, { bad: 1 }));
        T.s("bad", "Return <b>False</b>.", vars(ch), V(i, { bad: 1 }));
        return "False";
      }
      const top = stack.pop(), bad = top !== pairs[ch];
      T.op();
      T.s("pop", bad ? `The top of the pile is '${top}', but '${ch}' needs '${pairs[ch]}'. They do not match.` : `Take '${top}' off the top. It matches '${ch}', so both are done.`, vars(ch), V(i, { popped: top, bad, fly: [{ from: "st" + stack.length, to: "c" + i, text: top, cls: bad ? "out" : "good" }] }));
      if (bad) {
        T.s("bad", "Return <b>False</b>.", vars(ch), V(i, { bad: 1 }));
        return "False";
      }
    }
    T.s("ret", stack.length ? `${stack.length} bracket${stack.length > 1 ? "s were" : " was"} never closed. Return <b>False</b>.` : "The stack is empty: every bracket was closed. Return <b>True</b>.", vars(), V(s.length));
    return stack.length ? "False" : "True";
  },
  view(v) {
    const cls = {}, ptr = {};
    v.s.forEach((_, k) => {
      if (k < v.i) cls[k] = "seen";
    });
    if (v.i >= 0 && v.i < v.s.length) {
      alAdd(cls, v.i, v.bad ? "bad" : "cur");
      alPtr(ptr, v.i, "ch");
    }
    return alCells(v.s, { cls, ptr, label: "Text", keys: v.s.map((_, k) => "c" + k) }) + scFly(v.fly) + `<div class="al-stack" aria-label="Stack"><span class="al-stack-h">stack</span><div class="al-stack-in">${v.stack.map((x, k) => `<b data-k="st${k}" class="${k === v.stack.length - 1 && v.pushed ? "new" : ""}">${esc(x)}</b>`).join("") || "<em>empty</em>"}</div>${v.popped ? `<span class="al-popped ${v.bad ? "bad" : ""}">popped ${esc(v.popped)}</span>` : ""}</div>`;
  }
});
function alParse(A, raw) {
  const I = {};
  for (const f of A.inputs) {
    const s = String(raw[f.k] != null ? raw[f.k] : f.def).trim();
    if (f.type === "ints") {
      const parts = s.split(/[\s,]+/).filter(Boolean);
      if (parts.some((p) => !/^-?\d+$/.test(p))) return { err: `${f.label}: use whole numbers separated by commas.` };
      const a = parts.map(Number), lo = f.lo != null ? f.lo : -999, hi = f.hi != null ? f.hi : 999;
      if (a.length < f.min) return { err: `${f.label}: give at least ${f.min} number${f.min > 1 ? "s" : ""}.` };
      if (a.length > f.max) return { err: `${f.label}: at most ${f.max} numbers, so the picture stays readable.` };
      if (a.some((x) => x < lo || x > hi)) return { err: `${f.label}: keep each number between ${lo} and ${hi}.` };
      if (f.sorted && a.some((x, i) => i && x < a[i - 1])) return { err: `${f.label}: this method only works on a sorted list. Put them in order first.` };
      I[f.k] = a;
    } else if (f.type === "int") {
      if (!/^-?\d+$/.test(s)) return { err: `${f.label}: use a whole number.` };
      const x = Number(s);
      if (x < f.lo || x > f.hi) return { err: `${f.label}: use a number from ${f.lo} to ${f.hi}.` };
      I[f.k] = x;
    } else if (f.type === "str") {
      if (s.length > f.max) return { err: `${f.label}: at most ${f.max} characters.` };
      if (/["\\\n]/.test(s)) return { err: `${f.label}: leave out quotes and backslashes.` };
      if (f.re && !f.re.test(s)) return { err: `${f.label}: ${f.reMsg}.` };
      I[f.k] = s;
    } else if (f.type === "edges") {
      const parts = s.split(/[\s,]+/).filter(Boolean), es = [];
      for (const p of parts) {
        const m = p.match(/^([A-Za-z0-9]{1,3})-([A-Za-z0-9]{1,3})$/);
        if (!m) return { err: `${f.label}: write each edge as two names joined by a dash, like A-B.` };
        if (m[1] === m[2]) return { err: `${f.label}: ${p} joins a node to itself.` };
        es.push([m[1], m[2]]);
      }
      if (es.length < f.min || es.length > f.max) return { err: `${f.label}: use ${f.min} to ${f.max} edges.` };
      if (new Set(es.flat()).size > 9) return { err: `${f.label}: at most 9 different nodes.` };
      I[f.k] = es;
    } else if (f.type === "pairs") {
      const parts = s.split(/[\s,]+/).filter(Boolean), ps = [];
      for (const p of parts) {
        const m = p.match(/^(\d{1,2})-(\d{1,2})$/);
        if (!m) return { err: `${f.label}: write each range as two indexes joined by a dash, like 1-3.` };
        ps.push([+m[1], +m[2]]);
      }
      if (ps.length < f.min || ps.length > f.max) return { err: `${f.label}: use ${f.min} to ${f.max} ranges.` };
      I[f.k] = ps;
    } else if (f.type === "name") {
      if (!/^[A-Za-z0-9]{1,3}$/.test(s)) return { err: `${f.label}: a node name, like A.` };
      I[f.k] = s;
    }
  }
  const e = A.check ? A.check(I) : "";
  return e ? { err: e } : { I };
}
function alTrace(A, I) {
  const steps = [], C = {};
  let ev = [];
  const T = {
    s(tag, note, vars, view) {
      if (!A.L[tag]) throw new Error(A.id + ": no line tagged " + tag);
      steps.push({ tag, line: A.L[tag], note, vars: JSON.parse(JSON.stringify(vars || {})), view: JSON.parse(JSON.stringify(view || {})), c: Object.assign({}, C), ops: C[A.opk] || 0, ev });
      ev = [];
    },
    op(k, n) {
      k = k || A.opk;
      C[k] = (C[k] || 0) + (n || 1);
      ev.push(k);
    },
    g(k, v) {
      if (v > (C[k] || 0)) C[k] = v;
    }
  };
  const out = A.trace(I, T);
  return { steps, out, ops: C[A.opk] || 0, c: C };
}
function alProgram(A, I) {
  return A.lines.slice(0, A.L.call - 1).join("\n") + "\n" + A.call(I) + "\n";
}
function alJava(A, I) {
  const L = A.J.lines, k = A.J.L.call - 1, ind = L[k].match(/^\s*/)[0];
  return [...L.slice(0, k), ...A.jcall(I).split("\n").map((x) => ind + x), ...L.slice(k + 1)].join("\n") + "\n";
}
window.LR_ALGO = { ALGOS, parse: alParse, trace: alTrace, program: alProgram, java: alJava };

// src/js/gen/dsa.DSA_CURRICULUM.js
var DSA_CURRICULUM = [{ "id": "foundations", "n": 1, "title": "Foundations", "blurb": "How to measure an algorithm, how values live in memory, and what happens when a function calls itself.", "needs": [], "topic": [{ "name": "Big-O notation", "lesson": "big-o" }, { "name": "Time complexity", "lesson": "big-o" }, { "name": "Space complexity", "lesson": "factorial" }, { "name": "Big-Omega and Big-Theta", "lesson": "big-o" }, { "name": "Logarithmic growth", "lesson": "big-o" }, { "name": "Memory and references", "lesson": "references" }, { "name": "Recursion", "lesson": "factorial" }, { "name": "Call stack", "lesson": "factorial" }] }, { "id": "arrays", "n": 2, "title": "Arrays and strings", "blurb": "Walking, editing and searching runs of values without wasted work.", "needs": ["foundations"], "topic": [{ "name": "Array traversal", "lesson": "array-max" }, { "name": "Insertion and deletion", "lesson": "array-edit" }, { "name": "Amortized complexity", "lesson": "dyn-array" }, { "name": "Two pointers", "lesson": "two-pointers" }, { "name": "Sliding window", "lesson": "sliding-window" }, { "name": "Variable-size windows", "lesson": "window-shrink" }, { "name": "Prefix sums", "lesson": "prefix-sum" }, { "name": "Suffix sums", "lesson": "suffix-sum" }, { "name": "Kadane's algorithm", "lesson": "kadane" }, { "name": "Matrix traversal", "lesson": "matrix-walk" }, { "name": "Dutch National Flag algorithm", "lesson": "dutch-flag" }, { "name": "String manipulation", "lesson": "string-edit" }, { "name": "String matching", "lesson": "string-match" }, { "name": "KMP algorithm", "lesson": "kmp" }] }, { "id": "hashing", "n": 3, "title": "Hashing", "blurb": "Find anything in about one step by turning keys into bucket numbers.", "needs": ["arrays"], "topic": [{ "name": "Hash tables", "lesson": "hash-table" }, { "name": "Hash maps", "lesson": "two-sum" }, { "name": "Hash sets", "lesson": "has-dup" }, { "name": "Hash functions", "lesson": "hash-table" }, { "name": "Collision handling", "lesson": "hash-table" }, { "name": "Frequency counting", "lesson": "freq-count" }, { "name": "Complement lookup", "lesson": "two-sum" }, { "name": "Grouping patterns", "lesson": "group-anagrams" }] }, { "id": "searching", "n": 4, "title": "Searching", "blurb": "From checking everything to throwing away half the list at every step.", "needs": ["arrays"], "topic": [{ "name": "Linear search", "lesson": "linear-search" }, { "name": "Binary search", "lesson": "binary-search" }, { "name": "Lower bound", "lesson": "bounds" }, { "name": "Upper bound", "lesson": "bounds" }, { "name": "Binary search on answers", "lesson": "bs-answer" }, { "name": "Rotated array searching", "lesson": "rotated-search" }, { "name": "Matrix searching", "lesson": "matrix-search" }, { "name": "Peak element searching", "lesson": "peak-search" }] }, { "id": "sorting", "n": 5, "title": "Sorting", "blurb": "Seven ways to put things in order, and what each one costs.", "needs": ["searching"], "topic": [{ "name": "Bubble sort", "lesson": "bubble-sort" }, { "name": "Selection sort", "lesson": "selection-sort" }, { "name": "Insertion sort", "lesson": "insertion-sort" }, { "name": "Merge sort", "lesson": "merge-sort" }, { "name": "Divide and conquer", "lesson": "merge-sort" }, { "name": "Quick sort", "lesson": "quick-sort" }, { "name": "Heap sort", "lesson": "heap-sort" }, { "name": "Counting sort", "lesson": "counting-sort" }, { "name": "Radix sort", "lesson": "radix-sort" }, { "name": "Bucket sort", "lesson": "bucket-sort" }, { "name": "Stable and unstable sorting", "lesson": "stable-sort" }, { "name": "In-place sorting", "lesson": "in-place-sort" }] }, { "id": "linked-lists", "n": 6, "title": "Linked lists", "blurb": "Values joined by references, and the pointer moves that rearrange them.", "needs": ["foundations"], "topic": [{ "name": "Singly linked lists", "lesson": "ll-basics" }, { "name": "Doubly linked lists", "lesson": "dll" }, { "name": "Circular linked lists", "lesson": "circular-list" }, { "name": "Traversal", "lesson": "ll-traverse" }, { "name": "Insertion and deletion", "lesson": "ll-edit" }, { "name": "Linked list reversal", "lesson": "linked-list" }, { "name": "Fast and slow pointers", "lesson": "fast-slow" }, { "name": "Cycle detection", "lesson": "cycle-detect" }, { "name": "Merging linked lists", "lesson": "merge-ll" }, { "name": "Intersection detection", "lesson": "ll-meet" }] }, { "id": "stacks-queues", "n": 7, "title": "Stacks and queues", "blurb": "Last in first out, first in first out, and the patterns built on them.", "needs": ["arrays"], "topic": [{ "name": "Stack operations", "lesson": "stack-ops" }, { "name": "Queue operations", "lesson": "queue-ops" }, { "name": "Deques", "lesson": "deque" }, { "name": "Circular queues", "lesson": "circular-queue" }, { "name": "Monotonic stacks", "lesson": "mono-stack" }, { "name": "Monotonic queues", "lesson": "mono-queue" }, { "name": "Parentheses validation", "lesson": "stack" }, { "name": "Expression evaluation", "lesson": "expr-eval" }] }, { "id": "trees", "n": 8, "title": "Trees", "blurb": "Branching data: traversals, search trees and tries.", "needs": ["foundations", "stacks-queues"], "topic": [{ "name": "Binary trees", "lesson": "binary-tree" }, { "name": "Binary search trees", "lesson": "bst" }, { "name": "Preorder traversal", "lesson": "preorder" }, { "name": "Inorder traversal", "lesson": "tree" }, { "name": "Postorder traversal", "lesson": "postorder" }, { "name": "Level-order traversal", "lesson": "level-order" }, { "name": "Tree height and depth", "lesson": "tree-height" }, { "name": "Balanced trees", "lesson": "balanced-tree" }, { "name": "Lowest common ancestor", "lesson": "lca" }, { "name": "Tree serialization", "lesson": "tree-serial" }, { "name": "Tries", "lesson": "trie" }] }, { "id": "heaps", "n": 9, "title": "Heaps", "blurb": "Always know the smallest (or biggest) value, cheaply.", "needs": ["trees"], "topic": [{ "name": "Min heaps", "lesson": "min-heap" }, { "name": "Max heaps", "lesson": "max-heap" }, { "name": "Priority queues", "lesson": "priority-queue" }, { "name": "Heap insertion", "lesson": "heap-insert" }, { "name": "Heap deletion", "lesson": "heap-delete" }, { "name": "Heapify", "lesson": "heapify" }, { "name": "Top-K problems", "lesson": "top-k" }, { "name": "K-way merging", "lesson": "k-way-merge" }, { "name": "Running median", "lesson": "running-median" }] }, { "id": "graphs", "n": 10, "title": "Graphs", "blurb": "Nodes and edges: exploring, ordering and finding the cheapest paths.", "needs": ["trees", "stacks-queues"], "topic": [{ "name": "Graph representations", "lesson": "graph-rep" }, { "name": "Adjacency lists", "lesson": "adj-lists" }, { "name": "Adjacency matrices", "lesson": "adj-matrix" }, { "name": "Breadth-first search", "lesson": "graph-bfs" }, { "name": "Depth-first search", "lesson": "dfs" }, { "name": "Connected components", "lesson": "components" }, { "name": "Cycle detection", "lesson": "graph-cycle" }, { "name": "Topological sorting", "lesson": "topo-sort" }, { "name": "Dijkstra's algorithm", "lesson": "dijkstra" }, { "name": "Bellman-Ford algorithm", "lesson": "bellman-ford" }, { "name": "Floyd-Warshall algorithm", "lesson": "floyd-warshall" }, { "name": "Union-Find", "lesson": "union-find" }, { "name": "Prim's algorithm", "lesson": "prim" }, { "name": "Kruskal's algorithm", "lesson": "kruskal" }] }, { "id": "greedy", "n": 11, "title": "Greedy algorithms", "blurb": "Take the best-looking step every time, and learn when that fails.", "needs": ["sorting"], "topic": [{ "name": "Greedy decision-making", "lesson": "greedy-choice" }, { "name": "Interval scheduling", "lesson": "interval-rooms" }, { "name": "Activity selection", "lesson": "activity-sel" }, { "name": "Jump problems", "lesson": "jump-game" }, { "name": "Fractional knapsack", "lesson": "frac-knapsack" }, { "name": "Recognizing when greedy approaches fail", "lesson": "greedy-fail" }] }, { "id": "backtracking", "n": 12, "title": "Backtracking", "blurb": "Try a choice, go deeper, undo it, try the next.", "needs": ["foundations"], "topic": [{ "name": "Subsets", "lesson": "subsets" }, { "name": "Permutations", "lesson": "permutations" }, { "name": "Combinations", "lesson": "combinations" }, { "name": "Combination sum", "lesson": "combo-sum" }, { "name": "N-Queens", "lesson": "n-queens" }, { "name": "Sudoku", "lesson": "sudoku" }, { "name": "Word search", "lesson": "word-search" }, { "name": "Decision tree exploration", "lesson": "decision-tree" }] }, { "id": "dp", "n": 13, "title": "Dynamic programming", "blurb": "Solve each smaller problem once and reuse the answer.", "needs": ["foundations", "hashing"], "topic": [{ "name": "Memoization", "lesson": "fib-memo" }, { "name": "Tabulation", "lesson": "dp-coins" }, { "name": "Overlapping subproblems", "lesson": "fib-tree" }, { "name": "Optimal substructure", "lesson": "dp-coins" }, { "name": "Fibonacci", "lesson": "fib-memo" }, { "name": "Climbing stairs", "lesson": "climb-stairs" }, { "name": "House robber", "lesson": "house-robber" }, { "name": "Coin change", "lesson": "dp-coins" }, { "name": "Knapsack", "lesson": "knapsack" }, { "name": "Longest common subsequence", "lesson": "lcs" }, { "name": "Longest increasing subsequence", "lesson": "lis" }, { "name": "Edit distance", "lesson": "edit-distance" }, { "name": "Grid-based dynamic programming", "lesson": "grid-dp" }, { "name": "State transitions", "lesson": "state-machine" }, { "name": "Space optimization", "lesson": "space-opt" }] }, { "id": "bits-math", "n": 14, "title": "Bit manipulation and mathematics", "blurb": "Working with the 0s and 1s directly, and the number theory interviews ask for.", "needs": ["foundations"], "topic": [{ "name": "AND", "lesson": "bit-and" }, { "name": "OR", "lesson": "bit-or" }, { "name": "XOR", "lesson": "bit-xor" }, { "name": "NOT", "lesson": "bit-not" }, { "name": "Left and right shifts", "lesson": "bit-shift" }, { "name": "Counting set bits", "lesson": "count-bits" }, { "name": "Powers of two", "lesson": "pow-two" }, { "name": "Bit masks", "lesson": "bitmask" }, { "name": "Finding unique elements", "lesson": "xor-unique" }, { "name": "GCD and LCM", "lesson": "gcd-lcm" }, { "name": "Prime numbers", "lesson": "primes" }, { "name": "Sieve of Eratosthenes", "lesson": "sieve" }, { "name": "Modular arithmetic", "lesson": "mod-arith" }] }];

// src/js/26b-dsa-bigo.js
import { esc as esc2 } from "lr-shell";
var DS_LABS = {};
var BO_CLASSES = [
  { k: "1", name: "O(1)", say: "constant", lg: (n) => 0 },
  { k: "logn", name: "O(log n)", say: "logarithmic", lg: (n) => n < 2 ? 0 : Math.log10(Math.log2(n)) },
  { k: "n", name: "O(n)", say: "linear", lg: (n) => Math.log10(n) },
  { k: "nlogn", name: "O(n log n)", say: "linearithmic", lg: (n) => n < 2 ? 0 : Math.log10(n * Math.log2(n)) },
  { k: "n2", name: "O(n²)", say: "quadratic", lg: (n) => 2 * Math.log10(n) },
  { k: "2n", name: "O(2ⁿ)", say: "exponential", lg: (n) => n * Math.log10(2) },
  { k: "nf", name: "O(n!)", say: "factorial", lg: (n) => {
    if (n < 2) return 0;
    if (n <= 170) {
      let s = 0;
      for (let i = 2; i <= n; i++) s += Math.log10(i);
      return s;
    }
    return (n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n)) / Math.LN10;
  } }
];
var BO_NS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 25, 32, 50, 64, 100, 1e3, 1e4, 1e6];
var BO_RATE = 8;
function boVal(c, n) {
  const L = c.lg(n);
  if (L < 15) {
    const v = Math.round(Math.pow(10, L));
    return { L, txt: v.toLocaleString("en-US") };
  }
  const e = Math.floor(L), m = Math.pow(10, L - e);
  return { L, txt: `${m.toFixed(1)} × 10${boSup(e)}` };
}
function boSup(e) {
  return String(e).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).replace("-", "⁻");
}
function boTime(L) {
  const s = Math.pow(10, L - BO_RATE);
  if (L - BO_RATE > 17.2) return { txt: "longer than the universe has existed", bad: 1 };
  if (s < 1e-6) return { txt: "under a microsecond" };
  if (s < 1e-3) return { txt: `${(s * 1e6).toFixed(0)} microseconds` };
  if (s < 1) return { txt: `${(s * 1e3).toFixed(0)} milliseconds` };
  if (s < 120) return { txt: `${s.toFixed(1)} seconds` };
  if (s < 7200) return { txt: `${(s / 60).toFixed(0)} minutes` };
  if (s < 172800) return { txt: `${(s / 3600).toFixed(0)} hours` };
  if (s < 315e5 * 2) return { txt: `${(s / 86400).toFixed(0)} days`, bad: 1 };
  const y = s / 315e5;
  return { txt: y < 1e6 ? `${Math.round(y).toLocaleString("en-US")} years` : `${(y / 1e6).toFixed(0)} million years`, bad: 1 };
}
var BO_FOOT = 3;
var BO_MAXL = 12;
var BO_W = 11;
var BO_H = 6.4;
var BO_Z = 7.5;
function boTower(units, x0, y0, on, prev) {
  const per = BO_FOOT * BO_FOOT, cap = per * BO_MAXL, shown = Math.min(units, cap), full = Math.floor(shown / per), rest = shown - full * per;
  const was = prev == null ? Infinity : Math.min(prev, BO_FOOT * BO_FOOT * BO_MAXL);
  const P = (i, j, k) => [x0 + (i - j) * BO_W, y0 + (i + j) * BO_H - k * BO_Z];
  const pts = (a) => a.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
  let s = `<g class="bo-tower${on ? " on" : ""}">`;
  s += `<polygon class="bo-shadow" points="${pts([P(0, 0, 0), P(BO_FOOT, 0, 0), P(BO_FOOT, BO_FOOT, 0), P(0, BO_FOOT, 0)])}"/>`;
  if (full) {
    const F = BO_FOOT, top = full;
    if (full > Math.floor(was / per)) s += `<g class="bo-rise">`;
    s += `<polygon class="bo-l" points="${pts([P(0, F, 0), P(F, F, 0), P(F, F, top), P(0, F, top)])}"/>`;
    s += `<polygon class="bo-r" points="${pts([P(F, 0, 0), P(F, F, 0), P(F, F, top), P(F, 0, top)])}"/>`;
    s += `<polygon class="bo-t" points="${pts([P(0, 0, top), P(F, 0, top), P(F, F, top), P(0, F, top)])}"/>`;
    let seams = "";
    for (let k = 1; k < top; k++) seams += `M${P(0, F, k).join(" ")}L${P(F, F, k).join(" ")}L${P(F, 0, k).join(" ")}`;
    for (let i = 1; i < F; i++) seams += `M${P(i, F, 0).join(" ")}L${P(i, F, top).join(" ")}M${P(F, i, 0).join(" ")}L${P(F, i, top).join(" ")}M${P(i, 0, top).join(" ")}L${P(i, F, top).join(" ")}M${P(0, i, top).join(" ")}L${P(F, i, top).join(" ")}`;
    s += `<path class="bo-seam" d="${seams}"/>`;
    if (full > Math.floor(was / per)) s += `</g>`;
  }
  for (let c = 0; c < rest; c++) {
    const i = c % BO_FOOT, j = Math.floor(c / BO_FOOT), k = full, drop = full * per + c >= was;
    s += (drop ? `<g class="bo-drop" style="animation-delay:${c * 45}ms">` : "<g>") + `<polygon class="bo-l" points="${pts([P(i, j + 1, k), P(i + 1, j + 1, k), P(i + 1, j + 1, k + 1), P(i, j + 1, k + 1)])}"/><polygon class="bo-r" points="${pts([P(i + 1, j, k), P(i + 1, j + 1, k), P(i + 1, j + 1, k + 1), P(i + 1, j, k + 1)])}"/><polygon class="bo-t" points="${pts([P(i, j, k + 1), P(i + 1, j, k + 1), P(i + 1, j + 1, k + 1), P(i, j + 1, k + 1)])}"/></g>`;
  }
  if (units > cap) {
    const a = P(0, 0, BO_MAXL + 0.6), b = P(BO_FOOT, BO_FOOT, BO_MAXL + 0.6);
    s += `<path class="bo-break" d="M${a[0] - 8} ${a[1] + 6}l6 -5l6 5l6 -5l6 5l6 -5l6 5l6 -5"/>`;
    void b;
  }
  return s + `</g>`;
}
var BO_COUNTED = [
  { sim: "linear-search", kind: "worst", k: "cmp", note: "linear search, target missing", max: 1e6 },
  { sim: "binary-search", kind: "worst", k: "cmp", note: "binary search, target missing", max: 1e6 },
  { sim: "merge-sort", kind: "random", k: "cmp", note: "merge sort, shuffled", max: 1e5 },
  { sim: "insertion-sort", kind: "worst", k: "cmp", note: "insertion sort, reversed", max: 1e4 },
  { sim: "recursion", kind: "random", k: "call", note: "plain recursive fib(n)", max: 25 }
];
DS_LABS["bigo-lab"] = {
  title: "Big-O lab",
  state: { ni: 7, sel: "n2", scale: "log", prev: null },
  mount(el, ctx) {
    const S = this.state;
    let timer = null;
    const stop = () => {
      clearTimeout(timer);
      timer = null;
      S.until = null;
    };
    const tick = () => {
      if (!el.isConnected) {
        stop();
        return;
      }
      if (S.ni >= (S.until != null ? S.until : BO_NS.length - 1)) {
        S.until = null;
        stop();
        draw();
        return;
      }
      S.ni++;
      draw();
      timer = setTimeout(tick, 1100);
    };
    const draw = () => {
      const n = BO_NS[S.ni];
      const vals = BO_CLASSES.map((c) => Object.assign({ c }, boVal(c, n)));
      const tw = 120, W = tw * BO_CLASSES.length, H = 228;
      let svg = `<svg class="al-svg bo-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Units of work at n = ${n.toLocaleString("en-US")}, one tower per growth class">`;
      const prev = S.prev || {};
      S.prev = {};
      vals.forEach((v, i) => {
        const units = v.L > 6 ? Infinity : Math.round(Math.pow(10, v.L));
        S.prev[v.c.k] = units;
        svg += `<g class="bo-col" data-k="${v.c.k}" tabindex="0" role="button" aria-label="${v.c.name}: ${v.txt} units">` + boTower(units, i * tw + tw / 2, 104, S.sel === v.c.k, prev[v.c.k]) + `<text class="bo-name" x="${i * tw + tw / 2}" y="${H - 22}">${v.c.name}</text><text class="bo-num" x="${i * tw + tw / 2}" y="${H - 6}">${v.txt.length > 14 ? v.txt.replace(/ × /, "×") : v.txt}</text></g>`;
      });
      svg += `</svg>`;
      const cw = 560, ch = 240, pad = 44, nmax = Math.max(2, n), lgmax = Math.min(60, Math.max(...vals.map((v) => v.L)) + 0.5);
      const xs = (k) => pad + (cw - pad - 12) * (S.scale === "log" ? Math.log10(k) / Math.log10(nmax) : (k - 1) / (nmax - 1));
      const ys = (L) => ch - 28 - (ch - 48) * Math.min(1, L / lgmax);
      let chart = `<svg class="al-svg bo-chart" viewBox="0 0 ${cw} ${ch}" role="img" aria-label="Growth curves from n = 1 to ${nmax}">`;
      for (let e = 0; e <= lgmax; e += Math.max(1, Math.ceil(lgmax / 6))) chart += `<line class="bo-grid" x1="${pad}" x2="${cw - 12}" y1="${ys(e)}" y2="${ys(e)}"/><text class="bo-ax" x="${pad - 6}" y="${ys(e) + 4}" text-anchor="end">10${boSup(e)}</text>`;
      chart += `<text class="bo-ax" x="${pad}" y="${ch - 8}">n = 1</text><text class="bo-ax" x="${cw - 12}" y="${ch - 8}" text-anchor="end">n = ${nmax.toLocaleString("en-US")}${S.scale === "log" ? " (log scale)" : ""}</text>`;
      BO_CLASSES.forEach((c) => {
        let d = "";
        const steps = 60;
        for (let t = 0; t <= steps; t++) {
          const k = S.scale === "log" ? Math.pow(nmax, t / steps) : 1 + (nmax - 1) * t / steps;
          const L = c.lg(Math.max(1, k));
          d += (t ? "L" : "M") + xs(Math.max(1, k)).toFixed(1) + " " + ys(L).toFixed(1);
          if (L > lgmax) break;
        }
        chart += `<path class="bo-curve${S.sel === c.k ? " on" : ""}" d="${d}"/><text class="bo-cl${S.sel === c.k ? " on" : ""}" x="${Math.min(cw - 14, xs(nmax) + 2)}" y="${Math.max(12, ys(Math.min(lgmax, c.lg(nmax))) - 4)}" text-anchor="end">${c.name}</text>`;
      });
      chart += `</svg>`;
      const rows = vals.map((v) => {
        const t = boTime(v.L);
        return `<tr class="${S.sel === v.c.k ? "on" : ""}" data-k="${v.c.k}"><th scope="row">${v.c.name}<small>${v.c.say}</small></th><td class="tnum">${v.txt}</td><td class="${t.bad ? "bad" : ""}">${t.txt}</td></tr>`;
      }).join("");
      const counted = BO_COUNTED.map((x) => {
        const A = alFind(x.sim);
        const m = Math.min(n, x.max);
        const c = A.count(A.gen(m, x.kind))[x.k] || 0;
        return `<tr><th scope="row">${esc2(x.note)}${m < n ? `<small>capped at n = ${m.toLocaleString("en-US")}</small>` : ""}</th><td class="tnum">${c.toLocaleString("en-US")}</td><td>${esc2(A.time)}</td></tr>`;
      }).join("");
      el.innerHTML = `<div class="bo">
        <div class="bo-ctl"><label class="bo-n"><span>Input size n</span><input type="range" min="0" max="${BO_NS.length - 1}" value="${S.ni}" id="bo-n" aria-valuetext="n = ${n}"><b class="tnum">${n.toLocaleString("en-US")}</b></label>
          <button type="button" class="btn-primary sm" id="bo-play" aria-pressed="${!!timer}">${timer ? "Pause" : S.ni >= BO_NS.length - 1 ? "Watch n grow again" : "Watch n grow"}</button>
          <div class="bo-pre" role="group" aria-label="Jump to">${[[7, "10"], [15, "100"], [16, "1,000"], [18, "1,000,000"]].map(([i, t]) => `<button type="button" class="btn sm" data-ni="${i}">n = ${t}</button>`).join("")}</div></div>
        <figure class="bo-fig">${svg}<figcaption>One block is one unit of work, from the formula f(n). Towers stop at ${BO_FOOT * BO_FOOT * BO_MAXL} blocks; a zigzag means it keeps going. Click a tower to follow it.</figcaption></figure>
        <div class="bo-two">
          <section class="bo-card"><header><h3>Growth curves</h3><div class="seg" role="radiogroup" aria-label="n axis">${["log", "linear"].map((x) => `<button type="button" role="radio" data-sc="${x}" aria-checked="${S.scale === x}">${x === "log" ? "Log n axis" : "Linear n axis"}</button>`).join("")}</div></header>${chart}<p class="bo-foot">The work axis is logarithmic: each grid line is 10 times the one below.</p></section>
          <section class="bo-card"><header><h3>Formula at n = ${n.toLocaleString("en-US")}</h3></header><table class="bo-tab"><thead><tr><th>Class</th><th>f(n)</th><th>At 10⁸ steps a second</th></tr></thead><tbody>${rows}</tbody></table>
            <p class="bo-foot">The time column assumes one simple step takes 10 nanoseconds. Real machines, languages and inputs differ; only the growth carries over.</p></section>
        </div>
        <section class="bo-card bo-counted"><header><h3>Counted by running algorithms from this course</h3></header>
          <table class="bo-tab"><thead><tr><th>Algorithm and input</th><th>Operations counted at n = ${n.toLocaleString("en-US")}</th><th>Grows like</th></tr></thead><tbody>${counted}</tbody></table>
          <p class="bo-foot">These numbers come from actually running each algorithm with counters on (comparisons, or calls for fib). They are not timings, and one run never proves a complexity: it shows the count on this input. The formula above is the model; these are the evidence.</p></section>
      </div>`;
      el.querySelector("#bo-n").oninput = (e) => {
        stop();
        S.ni = +e.target.value;
        draw();
        el.querySelector("#bo-n").focus();
      };
      el.querySelector("#bo-play").onclick = () => {
        if (timer) {
          stop();
          draw();
          return;
        }
        if (S.ni >= BO_NS.length - 1) {
          S.ni = 0;
          S.prev = null;
        }
        timer = setTimeout(tick, 350);
        draw();
        el.querySelector("#bo-play").focus();
      };
      el.querySelectorAll("[data-ni]").forEach((b) => b.onclick = () => {
        stop();
        S.ni = +b.dataset.ni;
        draw();
      });
      el.querySelectorAll("[data-sc]").forEach((b) => b.onclick = () => {
        S.scale = b.dataset.sc;
        draw();
      });
      el.querySelectorAll(".bo-col, .bo-tab tr[data-k]").forEach((g) => {
        g.onclick = () => {
          S.sel = g.dataset.k;
          draw();
        };
        g.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            S.sel = g.dataset.k;
            draw();
          }
        };
      });
      if (ctx && ctx.onChange) ctx.onChange(n);
    };
    if (!S.played && !dsReduce()) {
      S.played = 1;
      S.ni = 0;
      S.prev = null;
      S.until = BO_NS.indexOf(100);
      timer = setTimeout(tick, 600);
      draw();
    } else draw();
  }
};

// src/js/28a-dsa-sortrace.js
import { esc as esc3 } from "lr-shell";
var SR_SORTS = ["bubble-sort", "selection-sort", "insertion-sort", "quick-sort"];
var SR_KINDS = [["random", "Shuffled"], ["nearly", "Nearly sorted"], ["reversed", "Reversed"], ["sorted", "Already sorted"]];
var SR_WORK = ["cmp", "swap", "shift", "write"];
var srWork = (c) => SR_WORK.reduce((s, k) => s + (c[k] || 0), 0);
var sr = { kind: "random", n: 10, nums: null, speed: 1, timer: null, clock: 0, lanes: [] };
function srInput(kind, n) {
  const a = Array.from({ length: n }, (_, i) => (i + 1) * 7 % 97 + 3).sort((x, y) => x - y);
  if (kind === "reversed") return a.reverse();
  if (kind === "sorted") return a;
  if (kind === "nearly") {
    const b2 = [...a];
    for (let k = 0; k < 2; k++) {
      const i = Math.floor(Math.random() * (n - 1));
      [b2[i], b2[i + 1]] = [b2[i + 1], b2[i]];
    }
    return b2;
  }
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
var srGap = () => (dsReduce() ? 120 : 700) / sr.speed;
function srStop() {
  clearTimeout(sr.timer);
  sr.timer = null;
}
function srRender(el) {
  srStop();
  if (!sr.nums) sr.nums = srInput(sr.kind, sr.n);
  sr.clock = 0;
  sr.lanes = SR_SORTS.map((id) => {
    const A = alFind(id), run = alTrace(A, { nums: [...sr.nums] });
    return { id, A, run, i: 0, total: srWork(run.steps[run.steps.length - 1].c), place: 0 };
  });
  el.innerHTML = `<div class="sr">
    <header class="sr-h"><div><h2>Sorting race</h2><p>The same ${sr.nums.length} numbers go to four sorts. The clock counts real work: every comparison, swap or shift each one makes. Less work, earlier finish.</p></div>
      <div class="sr-ctl">
        <div class="seg" role="radiogroup" aria-label="Starting order">${SR_KINDS.map(([k, t]) => `<button type="button" role="radio" data-kind="${k}" aria-checked="${sr.kind === k}">${t}</button>`).join("")}</div>
        <button type="button" class="btn sm" id="sr-new">${DS_ICON.dice}New numbers</button>
        <button type="button" class="btn-primary sm" id="sr-go">Start the race</button>
        <div class="seg sr-sp" role="radiogroup" aria-label="Speed">${[1, 2, 4].map((x) => `<button type="button" role="radio" data-sp="${x}" aria-checked="${sr.speed === x}">${x}×</button>`).join("")}</div>
      </div></header>
    <p class="sr-in">Input <code>${esc3(pyList(sr.nums))}</code></p>
    <div class="sr-lanes">${sr.lanes.map((L, k) => `<section class="sr-lane" data-lane="${k}" aria-label="${esc3(L.A.title)}">
      <header><h3>${esc3(L.A.title)}</h3><span class="sr-place" aria-live="polite"></span></header>
      <div class="ds-canvas sr-canvas"></div>
      <div class="sr-meter"><span class="sr-bar"><i></i></span><span class="sr-num tnum"></span></div>
      <p class="sr-note"></p></section>`).join("")}</div>
    <p class="sr-sum" aria-live="polite"></p></div>`;
  el.querySelectorAll("[data-kind]").forEach((b) => b.onclick = () => {
    sr.kind = b.dataset.kind;
    sr.nums = null;
    srRender(el);
  });
  el.querySelectorAll("[data-sp]").forEach((b) => b.onclick = () => {
    sr.speed = +b.dataset.sp;
    el.querySelectorAll("[data-sp]").forEach((x) => x.setAttribute("aria-checked", x === b));
  });
  el.querySelector("#sr-new").onclick = () => {
    sr.nums = null;
    srRender(el);
  };
  el.querySelector("#sr-go").onclick = () => {
    if (sr.timer) {
      srStop();
      srSync(el);
      return;
    }
    if (sr.lanes.every((L) => L.place)) srRender(el);
    srTick(el);
  };
  srDraw(el, true);
}
function srDraw(el, first) {
  const most = Math.max(...sr.lanes.map((L) => L.total), 1);
  let finished = sr.lanes.filter((L) => L.place).length;
  sr.lanes.forEach((L, k) => {
    const S = L.run.steps;
    let i = L.i;
    while (i < S.length - 1 && srWork(S[i + 1].c) <= sr.clock) i++;
    const moved = i !== L.i || first;
    L.i = i;
    if (!L.place && i === S.length - 1 && L.total <= sr.clock) L.place = ++finished;
    const lane = el.querySelector(`[data-lane="${k}"]`);
    if (!lane) return;
    if (moved) dsMorph(lane.querySelector(".sr-canvas"), L.A.view(S[i].view), Math.min(620, srGap() * 0.85));
    const w = srWork(S[i].c), c = S[i].c;
    lane.querySelector(".sr-bar i").style.width = `${Math.round(100 * w / most)}%`;
    lane.querySelector(".sr-num").textContent = `${w} work · ${c.cmp || 0} comparisons · ${(c.swap || 0) + (c.shift || 0) + (c.write || 0)} moves`;
    lane.querySelector(".sr-note").innerHTML = S[i].note;
    lane.classList.toggle("done", !!L.place);
    lane.querySelector(".sr-place").textContent = L.place ? ["", "1st", "2nd", "3rd", "4th"][L.place] + ", finished" : "";
  });
  const done = sr.lanes.every((L) => L.place);
  if (done) {
    const by = [...sr.lanes].sort((a, b) => a.total - b.total);
    el.querySelector(".sr-sum").innerHTML = `${esc3(by[0].A.title)} needed the least work: <b>${by[0].total}</b>. ${esc3(by[by.length - 1].A.title)} needed the most: <b>${by[by.length - 1].total}</b>. Try another starting order: the winner can change.`;
  } else el.querySelector(".sr-sum").textContent = `Clock: ${sr.clock} units of work.`;
  srSync(el);
}
function srSync(el) {
  const b = el.querySelector("#sr-go");
  if (!b) return;
  b.textContent = sr.timer ? "Pause" : sr.lanes.every((L) => L.place) ? "Race again" : sr.clock ? "Resume" : "Start the race";
}
function srTick(el) {
  if (!el.isConnected) {
    srStop();
    return;
  }
  sr.clock++;
  srDraw(el);
  if (sr.lanes.every((L) => L.place)) {
    srStop();
    srSync(el);
    return;
  }
  sr.timer = setTimeout(() => srTick(el), srGap());
  srSync(el);
}
window.LR_SORTRACE = { state: sr, work: srWork, sorts: SR_SORTS };

// src/js/28-dsa-play.js
import { esc as esc5 } from "lr-shell";
import { routeSync as routeSync2 } from "lr-shell";

// src/js/27-dsa.js
import { LR_META } from "lr-shell";
import { $, esc as esc4, lrAdv, lrMark, lrOn, lrRing, store } from "lr-shell";
import { lrSteps } from "lr-shell";
import { lrHas, lrWith } from "lr-shell";
import { PAGES, lang, mode, setMode } from "lr-shell";
import { dsHl } from "lr-shell";
import { ivOpen, tryOpen } from "lr-shell";
import { dsDone, dsP } from "lr-shell";
import { lrGo, routeSync } from "lr-shell";
import { sx } from "lr-shell";
var DS_LES = {};
DSA_LESSONS.forEach((L) => DS_LES[L.id] = L);
var DS_ORDER = [];
DSA_CURRICULUM.forEach((m) => m.topic.forEach((t) => {
  if (t.lesson && !DS_ORDER.includes(t.lesson)) DS_ORDER.push(t.lesson);
}));
var dsModOf = (id) => DSA_CURRICULUM.find((m) => m.topic.some((t) => t.lesson === id));
var DS_LANGS = [["py", "Python"], ["java", "Java"], ["pseudo", "Pseudocode"]];
var ds = { tab: "learn", id: null, ch: "story", focus: false, lang: store.get("lr.dsa.lang") || "py", nav: false, q: "", open: {}, sim: null, player: null, mini: null, quizAt: 0, race: [] };
var dsSave = (id, f) => {
  const p = dsP(id);
  f(p);
  p.at = Date.now();
  store.set("lr.dsa." + id, JSON.stringify(p));
};
var dsStarted = (id) => {
  const p = dsP(id);
  return !!(p.ch && Object.keys(p.ch).length);
};
function dsStatus(id) {
  return !id ? "later" : dsDone(id) ? "done" : dsStarted(id) ? "started" : "new";
}
function dsCodeLines(A, I, lang2) {
  if (lang2 === "java") return alJava(A, I).replace(/\n$/, "").split("\n");
  if (lang2 === "pseudo") return A.P.lines;
  return alProgram(A, I).replace(/\n$/, "").split("\n");
}
var dsTagLine = (A, lang2, tag) => (lang2 === "java" ? A.J : lang2 === "pseudo" ? A.P : A).L[tag];
function dsDwell(st, prev) {
  const n = String(st.note || "").replace(/<[^>]+>/g, "").length;
  if (prev && st.view && JSON.stringify(st.view) === JSON.stringify(prev.view)) return Math.max(520, Math.min(1200, 300 + n * 12));
  return Math.max(1100, Math.min(2600, 800 + n * 20));
}
function dsPlayer(host, o) {
  const A = alFind(o.sim), L = o.lesson || null;
  const P = { A, L, raw: {}, I: null, run: null, i: 0, play: false, speed: o.speed || 1, timer: 0, err: "", host, o, lang: ds.lang, alive: true };
  const saved = (() => {
    try {
      return JSON.parse(store.get("lr.algo." + A.id) || "null");
    } catch (e) {
      return null;
    }
  })();
  P.load = (raw) => {
    const R = alParse(A, raw || {});
    if (R.err) return R.err;
    P.raw = raw || {};
    P.I = R.I;
    P.run = alTrace(A, R.I);
    P.i = 0;
    return "";
  };
  if (P.load(o.raw || saved && saved.raw)) P.load({});
  P.stop = () => {
    clearTimeout(P.timer);
    P.play = false;
  };
  P.kill = () => {
    P.stop();
    P.alive = false;
  };
  const q = (s) => host.querySelector(s);
  const keys = () => {
    const all = Object.keys(P.run.c), ord = [A.opk, ...all.filter((k) => k !== A.opk)];
    return ord.filter((k) => AL_OPS[k]);
  };
  P.render = () => {
    const compact = !!o.compact, fields = A.inputs.map((f2) => `<label class="al-f al-f-${f2.type}"><span>${esc4(f2.label)}</span><input name="${f2.k}" value="${esc4(P.raw[f2.k] != null ? P.raw[f2.k] : f2.def)}" autocomplete="off" spellcheck="false"></label>`).join("");
    const hideCode = !compact && dsCodeHidden();
    host.innerHTML = `<div class="ds-ws${compact ? " compact" : ""}${hideCode ? " noside" : ""}">
      <section class="ds-stage" aria-label="${esc4(A.title)} simulation">
        <div class="ds-stage-top"><span class="ds-inp">${esc4(dsInputSay(A, P.I))}</span><span class="spacer"></span>${compact ? "" : `<span class="ds-chip" title="Counted by a step-by-step simulation of this code"><span>${esc4(AL_OPS[A.opk])}</span><b class="tnum" data-c="${A.opk}">0</b></span>`}
          ${compact ? "" : `<button type="button" class="ds-tb" data-a="edit" aria-expanded="false">${DS_ICON.edit}<span>Your input</span></button><button type="button" class="ds-tb" data-a="rand" title="Random input">${DS_ICON.dice}<span>Random</span></button>${o.onFocus ? `<button type="button" class="ds-tb" data-a="focus" aria-pressed="${!!o.focused}" title="Hide everything but the simulation (F)">${DS_ICON.focus}<span>Focus</span></button>` : ""}<button type="button" class="ds-tb" data-a="code" aria-pressed="${!hideCode}" title="Show or hide the code panel (C)">${DS_ICON.code}<span>Code</span></button><button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button>`}</div>
        ${compact ? "" : `<form class="al-form ds-form" hidden>${fields}<div class="al-fbtn"><button type="submit" class="btn-ink sm">Run</button><button type="button" class="btn sm" data-a="example">Example</button></div></form><p class="al-err ds-err" role="alert" hidden></p>`}
        <div class="al-canvas ds-canvas"></div>
        <div class="ds-say"><div aria-live="polite" class="ds-said"><p class="ds-what"></p><p class="ds-why" hidden></p><p class="ds-ev" aria-label="Operations in this step"></p></div></div>
        <div class="ds-ctl"></div>
      </section>
      ${compact ? `<p class="ds-mini-c"><span>${esc4(AL_OPS[A.opk])}</span> <b class="tnum" data-c="${A.opk}">0</b></p>` : `<aside class="ds-side" aria-label="Code and execution">
        <section class="al-panel ds-codep" aria-label="Code"><div class="ds-ltabs" role="tablist" aria-label="Language">${DS_LANGS.map(([k, t]) => `<button type="button" role="tab" data-lang="${k}" aria-selected="${P.lang === k}">${t}</button>`).join("")}<span class="spacer"></span>${P.lang === "py" && !o.noEditor ? `<button type="button" class="link-btn inline ds-run" data-a="editor">Run it</button>` : ""}<button type="button" class="ds-x" data-a="code" aria-label="Hide the code panel" title="Hide the code panel (C)">${DS_ICON.close}</button></div><pre class="al-code ds-code"></pre></section>
        <section class="al-panel" aria-label="State"><div class="al-ph"><span>Variables</span></div><dl class="al-vars ds-vars"></dl>
          <div class="al-ph ds-cph"><span>Operations counted</span></div><dl class="ds-ctr">${keys().map((k) => `<div data-ck="${k}"><dt>${esc4(AL_OPS[k])}</dt><dd class="tnum" data-c="${k}">0</dd></div>`).join("")}</dl>
          <div class="al-ph ds-cph"><span>Complexity</span></div><dl class="ds-cxl"><div><dt>Time</dt><dd>${esc4(A.time)}</dd></div><div><dt>Extra space</dt><dd>${esc4(A.space || "")}</dd></div></dl>
          <p class="ds-cxn">The counts above are measured on this input. Time and space are the theory: how the count grows with n. The Cost part of the lesson shows both side by side.</p></section>
      </aside>`}
    </div>`;
    host.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => P.act(b.dataset.a));
    host.querySelectorAll("[data-lang]").forEach((b) => b.onclick = () => {
      P.lang = ds.lang = b.dataset.lang;
      store.set("lr.dsa.lang", ds.lang);
      const was = P.play;
      P.stop();
      P.render();
      if (was) P.start();
    });
    P.bar = lrSteps(q(".ds-ctl"), { restart: () => P.act("first"), back: () => P.act("back"), next: () => P.act("fwd"), play: () => P.act("play"), jump: (k) => {
      P.stop();
      P.go(k - 1, true);
    } });
    const f = q(".ds-form");
    if (f) f.onsubmit = (e) => {
      e.preventDefault();
      P.apply();
    };
    P.code();
    P.go(P.i, true);
  };
  P.code = () => {
    const pre = q(".ds-code");
    if (!pre) return;
    pre.innerHTML = dsCodeLines(A, P.I, P.lang).map((t, j) => `<div class="ln" data-ln="${j + 1}"><span class="n">${j + 1}</span><span>${dsHl(t, P.lang) || " "}</span></div>`).join("");
  };
  P.apply = () => {
    const raw = {};
    host.querySelectorAll(".ds-form input").forEach((x) => raw[x.name] = x.value);
    const e = P.load(raw), box = q(".ds-err");
    if (e) {
      box.textContent = e;
      box.hidden = false;
      return;
    }
    box.hidden = true;
    store.set("lr.algo." + A.id, JSON.stringify({ raw }));
    P.stop();
    P.render();
    if (o.onLoad) o.onLoad(P);
  };
  P.act = (a) => {
    if (a === "first") {
      P.stop();
      P.go(0, true);
    } else if (a === "back") {
      P.stop();
      P.go(P.i - 1, true);
    } else if (a === "fwd") {
      P.stop();
      P.go(P.i + 1);
    } else if (a === "next") {
      P.stop();
      if (P.i >= P.run.steps.length - 1) P.go(0, true);
      else P.go(P.i + 1);
    } else if (a === "last") {
      P.stop();
      P.go(P.run.steps.length - 1, true);
    } else if (a === "restart") {
      P.stop();
      P.go(0, true);
      P.start();
    } else if (a === "play") {
      P.play ? (P.stop(), P.sync()) : P.start();
    } else if (a === "rand") {
      const r = A.rand();
      P.load(r);
      store.set("lr.algo." + A.id, JSON.stringify({ raw: r }));
      P.stop();
      P.render();
      if (o.onLoad) o.onLoad(P);
    } else if (a === "example") {
      P.load({});
      P.stop();
      P.render();
      if (o.onLoad) o.onLoad(P);
    } else if (a.startsWith("try:")) {
      const t = (L && L.tries || [])[+a.slice(4)];
      if (!t) return;
      P.load(t.set);
      store.set("lr.algo." + A.id, JSON.stringify({ raw: t.set }));
      P.stop();
      P.render();
      if (o.onLoad) o.onLoad(P);
    } else if (a === "edit") {
      const f = q(".ds-form"), b = q('[data-a="edit"]');
      f.hidden = !f.hidden;
      b.setAttribute("aria-expanded", !f.hidden);
      if (!f.hidden) f.querySelector("input").focus();
    } else if (a === "full") {
      const el = q(".ds-stage");
      if (document.fullscreenElement) document.exitFullscreen();
      else if (el.requestFullscreen) el.requestFullscreen().catch((e) => console.warn("Full screen was refused:", e && e.message));
    } else if (a === "code") {
      if (o.compact) return;
      const hide = !dsCodeHidden();
      store.set("lr.dsa.code", hide ? "hide" : "show");
      const ws = q(".ds-ws");
      ws.classList.toggle("noside", hide);
      const b = q('.ds-stage-top [data-a="code"]');
      if (b) b.setAttribute("aria-pressed", !hide);
      if (!hide) P.code(), P.go(P.i, true);
    } else if (a === "focus") {
      if (o.onFocus) o.onFocus(P);
    } else if (a === "editor") {
      P.stop();
      tryOpen({ py: true, code: alProgram(A, P.I), title: "Simulation: " + A.title, sel: { kind: "example", id: "algo-" + A.id } });
    }
  };
  P.predictAt = (j, only) => {
    if (!L || !L.predict) return null;
    const S = P.run.steps, cur = S[j], nx = S[j + 1];
    if (!cur || !nx) return null;
    for (let k = 0; k < L.predict.length; k++) {
      if (only != null && k !== only) continue;
      const p = L.predict[k];
      if (!p.at || p.at !== cur.tag || !A.L[p.at]) continue;
      if (p.var) {
        if (p.only && !p.only.includes(nx.tag)) continue;
        const v = nx.vars[p.var];
        if (typeof v !== "number") continue;
        const opts = [v];
        [cur.vars[p.var], v + 1, v - 1, v * 2, v + 2].forEach((x) => {
          if (typeof x === "number" && !opts.includes(x) && opts.length < 3) opts.push(x);
        });
        const sh = opts.map((x, i) => [x, (x * 7 + j * 13 + i) % 5]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
        return { k, j, p, opts: sh.map((x) => ({ label: String(x), ok: x === v })) };
      }
      if (p.opts && p.opts.some((x) => x.tags.includes(nx.tag))) return { k, j, p, opts: p.opts.map((x) => ({ label: x.label, ok: x.tags.includes(nx.tag) })) };
    }
    return null;
  };
  P.go = (i, jump) => {
    if (!P.alive) return;
    const S = P.run.steps;
    if (!S.length) return;
    P.i = Math.max(0, Math.min(S.length - 1, i));
    const st = S[P.i], prev = S[P.i - 1], last = P.i === S.length - 1;
    dsMorph(q(".ds-canvas"), A.view(st.view));
    q(".ds-what").innerHTML = st.note + (last ? ` <span class="al-out">Prints <code>${esc4(P.run.out)}</code></span>` : "") + (last && !o.compact ? dsTryNext(P) : "");
    if (last && !o.compact) host.querySelectorAll(".ds-what [data-try]").forEach((b) => b.onclick = () => P.act("try:" + b.dataset.try));
    const why = dsWhyFor(L, S, P.i), pit = L && L.pitfall && L.pitfall[st.tag], wy = q(".ds-why");
    if (wy) {
      wy.hidden = !(why || pit);
      wy.innerHTML = (why ? `<span><b>Why</b> ${esc4(why)}</span>` : "") + (pit ? `<span class="ds-pit"><b>Common mistake</b> ${esc4(pit)}</span>` : "");
    }
    q(".ds-ev").innerHTML = st.ev.length ? [...new Set(st.ev)].map((e) => `<code>${esc4(AL_EV[e] || e)}${st.ev.filter((x) => x === e).length > 1 ? " ×" + st.ev.filter((x) => x === e).length : ""}</code>`).join("") : "";
    const pre = q(".ds-code");
    if (pre && !q(".ds-ws").classList.contains("noside")) {
      const ln = dsTagLine(A, P.lang, st.tag);
      pre.querySelectorAll(".ln").forEach((l) => {
        const on = +l.dataset.ln === ln;
        l.classList.toggle("active", on);
        if (on) l.setAttribute("aria-current", "true");
        else l.removeAttribute("aria-current");
      });
      const a = pre.querySelector(".ln.active");
      if (a) {
        const t = a.offsetTop - pre.offsetTop;
        if (t < pre.scrollTop || t > pre.scrollTop + pre.clientHeight - 24) pre.scrollTop = t - 40;
      }
    }
    const vv = q(".ds-vars");
    if (vv) {
      const pv = prev ? prev.vars : {}, ks = Object.keys(st.vars);
      vv.innerHTML = ks.length ? ks.map((k) => `<div class="${prev && JSON.stringify(pv[k]) !== JSON.stringify(st.vars[k]) ? "chg" : ""}"><dt>${esc4(k)}</dt><dd>${esc4(String(st.vars[k]))}</dd></div>`).join("") : '<p class="al-none-v">No variables yet.</p>';
    }
    host.querySelectorAll("[data-c]").forEach((d) => {
      const k = d.dataset.c, v = st.c[k] || 0, was = prev ? prev.c[k] || 0 : 0, before = d.textContent;
      d.textContent = v.toLocaleString("en-US");
      const row = d.closest("[data-ck]");
      if (row) row.classList.toggle("chg", v !== was);
      if (d.closest(".ds-chip") && before !== d.textContent && before !== "" && !dsReduce()) d.animate([{ transform: "translateY(-6px)", color: "var(--ref)" }, { transform: "none" }], { duration: 360, easing: DS_EASE });
    });
    if (o.onStep) o.onStep(P, st);
    if (last && o.onEnd) o.onEnd(P);
    P.sync();
  };
  P.sync = () => {
    if (P.bar && P.run) P.bar.sync({ k: P.i + 1, n: P.run.steps.length, playing: P.play });
  };
  P.start = () => {
    if (P.i >= P.run.steps.length - 1) P.go(0, true);
    P.play = true;
    P.sync();
    const tick = () => {
      if (!P.play || !P.alive || !host.isConnected) return;
      if (P.i >= P.run.steps.length - 1) {
        P.stop();
        P.sync();
        return;
      }
      P.go(P.i + 1);
      P.timer = setTimeout(tick, dsDwell(P.run.steps[P.i], P.run.steps[P.i + 1]) / P.speed);
    };
    P.timer = setTimeout(tick, dsDwell(P.run.steps[P.i], P.run.steps[P.i + 1]) / P.speed);
  };
  P.render();
  return P;
}
function dsInputSay(A, I) {
  return A.inputs.map((f) => {
    const v = I[f.k];
    const s = f.type === "ints" ? v.join(", ") : f.type === "edges" ? v.map((e) => e.join("–")).join(", ") : f.type === "pairs" ? v.map((e) => e.join("–")).join(", ") : String(v);
    return `${f.label}: ${s}`;
  }).join("   ·   ");
}
document.addEventListener("keydown", (e) => {
  if (mode !== "dsa" || e.metaKey || e.ctrlKey || e.altKey || typeof sx !== "undefined" && sx.open) return;
  const P = ds.player && ds.player.alive && ds.player.host.isConnected ? ds.player : null;
  if (!P) return;
  if (e.target.closest && e.target.closest('input, textarea, select, button[role="radio"], [role="tab"]')) return;
  if (e.key === "ArrowRight") {
    e.preventDefault();
    P.act("fwd");
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    P.act("back");
  } else if (e.key === " " && !(e.target.closest && e.target.closest("button"))) {
    e.preventDefault();
    P.act("play");
  } else if (e.key === "Home") {
    e.preventDefault();
    P.act("first");
  } else if (e.key === "End") {
    e.preventDefault();
    P.act("last");
  } else if (e.key === "f" || e.key === "F") {
    if (P.o && P.o.onFocus) {
      e.preventDefault();
      P.act("focus");
    }
  } else if (e.key === "c" || e.key === "C") {
    if (P.o && !P.o.compact) {
      e.preventDefault();
      P.act("code");
    }
  }
});
var DS_HERO_A = [3, 7, 9, 12, 15, 18, 21, 24, 28, 31, 34, 37, 41, 45, 48, 52];
var DS_HERO_T = [37, 9, 45, 21, 52, 28, 3];
var dsHero = { timer: null, round: 0, steps: [], i: 0, paused: false, seen: true, io: null };
function dsHeroSteps(a, t) {
  const out = [];
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = lo + hi >> 1, v = a[mid];
    if (v === t) {
      out.push({ lo, hi, mid, found: true, say: `a[${mid}] = ${v}: found ${t}` });
      return out;
    }
    out.push({ lo, hi, mid, say: v < t ? `a[${mid}] = ${v} < ${t}: drop the left half` : `a[${mid}] = ${v} > ${t}: drop the right half` });
    if (v < t) lo = mid + 1;
    else hi = mid - 1;
  }
  out.push({ lo, hi, mid: -1, say: `${t} is not in the list` });
  return out;
}
function dsHeroHtml() {
  return `<figure class="ds-hero" aria-label="Live: binary search">
    <figcaption class="ds-hero-top"><span class="ds-hero-live"><i aria-hidden="true"></i>Live: binary search</span><button type="button" class="ds-hero-pp" aria-pressed="false">Pause</button></figcaption>
    <p class="ds-hero-goal">Find <b class="tnum">37</b> in 16 sorted numbers</p>
    <ol class="ds-hero-row" aria-hidden="true">${DS_HERO_A.map((v, i) => `<li data-i="${i}"><b class="tnum">${v}</b><small class="tnum">${i}</small></li>`).join("")}</ol>
    <p class="ds-hero-say" aria-live="off"></p>
    <div class="ds-hero-foot"><span class="ds-hero-n"><b class="tnum">0</b> <span>checks</span> · at most <b class="tnum">${Math.ceil(Math.log2(DS_HERO_A.length + 1))}</b> for 16 numbers</span><button type="button" class="ds-hero-go" data-les="binary-search">Watch the lesson ${DS_ICON.next}</button></div></figure>`;
}
function dsHeroDraw(el) {
  const st = dsHero.steps[dsHero.i], t = DS_HERO_T[dsHero.round % DS_HERO_T.length];
  if (!st) return;
  el.querySelector(".ds-hero-goal b").textContent = t;
  el.querySelectorAll(".ds-hero-row li").forEach((li) => {
    const i = +li.dataset.i;
    li.className = (i < st.lo || i > st.hi ? "out" : "") + (i === st.mid ? st.found ? " hit" : " mid" : "") + (i === st.lo ? " lo" : "") + (i === st.hi ? " hi" : "");
  });
  el.querySelector(".ds-hero-say").textContent = st.say;
  el.querySelector(".ds-hero-n b").textContent = dsHero.i + 1;
  el.querySelector(".ds-hero-n span").textContent = dsHero.i ? "checks" : "check";
}
function dsHeroTick(el) {
  if (!el.isConnected) {
    dsHeroStop();
    return;
  }
  if (dsHero.paused || !dsHero.seen || document.hidden) return;
  if (dsHero.i < dsHero.steps.length - 1) dsHero.i++;
  else {
    dsHero.round++;
    dsHero.steps = dsHeroSteps(DS_HERO_A, DS_HERO_T[dsHero.round % DS_HERO_T.length]);
    dsHero.i = 0;
  }
  dsHeroDraw(el);
}
function dsHeroStop() {
  clearInterval(dsHero.timer);
  dsHero.timer = null;
  if (dsHero.io) {
    dsHero.io.disconnect();
    dsHero.io = null;
  }
}
function dsHeroStart(el) {
  dsHeroStop();
  if (!el) return;
  dsHero.steps = dsHeroSteps(DS_HERO_A, DS_HERO_T[dsHero.round % DS_HERO_T.length]);
  dsHero.i = 0;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches && !dsHero.chose) dsHero.paused = true;
  const pp = el.querySelector(".ds-hero-pp");
  const label = () => {
    pp.textContent = dsHero.paused ? "Play" : "Pause";
    pp.setAttribute("aria-pressed", dsHero.paused);
    el.classList.toggle("paused", dsHero.paused);
  };
  pp.onclick = () => {
    dsHero.paused = !dsHero.paused;
    dsHero.chose = true;
    label();
  };
  el.querySelector(".ds-hero-go").onclick = () => dsOpen("binary-search");
  label();
  dsHeroDraw(el);
  if ("IntersectionObserver" in window) {
    dsHero.io = new IntersectionObserver((es) => {
      dsHero.seen = es[0].isIntersecting;
    });
    dsHero.io.observe(el);
  }
  dsHero.timer = setInterval(() => dsHeroTick(el), 1300);
}
lrOn("mode:leave", (to, was) => {
  if (was === "dsa") dsHeroStop();
});
function dsStop() {
  dsHeroStop();
  if (typeof srStop === "function") srStop();
  [ds.player, ds.mini, ...ds.race || []].forEach((P) => {
    if (P && P.kill) P.kill();
  });
  ds.player = ds.mini = null;
}
function dsTabs() {
  return `<nav class="ds-tabs" role="tablist" aria-label="DSA sections">${[["learn", "All Algorithms", DS_ICON.learn], ["150", "Important 150", DS_ICON.code], ["play", "Algorithm Playground", DS_ICON.flask]].map(([k, t, i]) => `<button type="button" role="tab" class="ds-tab" data-tab="${k}" aria-selected="${ds.tab === k}">${i}<span>${t}</span></button>`).join("")}</nav>`;
}
var DS_EXT = {};
function renderDsa() {
  const box = $("#dsa");
  if (!box) return;
  if (ds.tab === "150" && !DS_EXT.i150) return lrWith("i150", renderDsa);
  dsStop();
  if (ds.tab === "learn" && ds.id && DS_LES[ds.id]) {
    const b = DS_LES[ds.id]._b, id = ds.id;
    if (b && !lrHas(b)) return lrWith(b, () => {
      if (mode === "dsa" && ds.tab === "learn" && ds.id === id) renderDsa();
    });
    return dsRenderLesson();
  }
  if (ds.tab === "150" && DS_EXT.i150.problem()) return;
  let body = "";
  if (ds.tab === "learn") body = dsIndex();
  else if (ds.tab === "150") body = DS_EXT.i150.render();
  else body = '<div id="dsp-root"></div>';
  const hero = ds.tab === "learn" && DS_LES["binary-search"];
  box.innerHTML = `<div class="ds-in"><header class="ds-head${hero ? " has-hero" : ""}"><div><h1>Data structures and algorithms</h1>
    <p class="ds-lede">Watch each algorithm work on your own input, step by step, before you read a line of code. Then change the input, count the work, and practise.</p></div>${hero ? dsHeroHtml() : ""}</header>${dsTabs()}<div class="ds-body">${body}</div></div>`;
  if (hero) dsHeroStart(box.querySelector(".ds-hero"));
  box.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => dsGo(b.dataset.tab));
  dsTabKeys(box);
  if (ds.tab === "learn") dsWireIndex(box);
  else if (ds.tab === "150") DS_EXT.i150.wire(box);
  else if (ds.tab === "play" && typeof dspRender === "function") dspRender($("#dsp-root"));
}
function dsGo(tab, id) {
  ds.tab = tab;
  if (tab === "learn") ds.id = id || null;
  if (mode !== "dsa") setMode("dsa");
  else {
    renderDsa();
    routeSync();
  }
  scrollTo(0, 0);
  const m = $("#dsa");
  if (m) m.scrollTop = 0;
}
function dsOpen(id, ch) {
  if (!DS_LES[id]) return;
  lrMark("dsa", id);
  ds.tab = "learn";
  ds.id = id;
  ds.ch = dsCh(ch || dsP(id).last);
  ds.sim = null;
  ds.quizAt = 0;
  if (mode !== "dsa") setMode("dsa");
  else {
    renderDsa();
    routeSync();
  }
  scrollTo(0, 0);
}
function dsLessonCount() {
  const ids = DS_ORDER;
  return { all: ids.length, done: ids.filter(dsDone).length, topics: DSA_CURRICULUM.reduce((n, m) => n + m.topic.length, 0), live: DSA_CURRICULUM.reduce((n, m) => n + m.topic.filter((t) => t.lesson).length, 0) };
}
function dsNextLesson() {
  const last = Object.keys(DS_LES).map((id2) => [id2, dsP(id2).at || 0]).filter((x) => x[1]).sort((a, b) => b[1] - a[1])[0];
  if (last && !dsDone(last[0])) return { id: last[0], why: "Continue where you left off" };
  const id = DS_ORDER.find((x) => !dsDone(x));
  return id ? { id, why: last ? "Next lesson" : "Start here" } : null;
}
function dsTopicRows(m, cur) {
  const qq = ds.q.trim().toLowerCase();
  return m.topic.filter((t) => !qq || t.name.toLowerCase().includes(qq) || t.lesson && DS_LES[t.lesson].title.toLowerCase().includes(qq)).map((t) => {
    const st = dsStatus(t.lesson), L = t.lesson && DS_LES[t.lesson];
    const ico = st === "done" ? `<span class="ds-st done" aria-label="Complete">${DS_ICON.check}</span>` : st === "started" ? '<span class="ds-st started" aria-label="Started"></span>' : st === "later" ? '<span class="ds-st later" aria-label="In a later update"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
    if (!L) return `<li class="ds-t later">${ico}<span class="ds-tn">${esc4(t.name)}</span><span class="ds-tl">later update</span></li>`;
    const shared = L.title.toLowerCase() !== t.name.toLowerCase();
    return `<li class="ds-t${cur === t.lesson ? " cur" : ""}"><button type="button" data-les="${t.lesson}" ${cur === t.lesson ? 'aria-current="page"' : ""}>${ico}<span class="ds-tn">${esc4(t.name)}${shared ? `<small>in “${esc4(L.title)}”</small>` : ""}</span><span class="ds-tl">${esc4(L.level)}</span></button></li>`;
  }).join("");
}
function dsIndex() {
  const c = dsLessonCount(), nx = dsNextLesson();
  return `<div class="ds-learn">
    <div class="ds-prog"><div class="ds-prog-t"><b class="tnum">${c.done}</b> of ${c.all} lessons watched to the end<span>· ${c.live} of ${c.topics} topics have a lesson so far; the rest arrive in later updates</span></div><div class="ds-bar"><i style="width:${Math.round(100 * c.done / Math.max(1, c.all))}%"></i></div>
      ${nx ? `<button type="button" class="btn-ink ds-cont" data-les="${nx.id}">${esc4(nx.why)}: ${esc4(DS_LES[nx.id].title)} ${DS_ICON.next}</button>` : ""}</div>
    <label class="ds-search">${DS_ICON.search}<input type="search" id="ds-q" placeholder="Find a topic, like binary search" value="${esc4(ds.q)}" autocomplete="off"></label>
    <ol class="ds-mods">${DSA_CURRICULUM.map((m) => {
    const rows = dsTopicRows(m), les = [...new Set(m.topic.map((t) => t.lesson).filter(Boolean))], done = les.filter(dsDone).length;
    if (ds.q && !rows) return "";
    const open = ds.q || ds.open[m.id];
    return `<li class="ds-mod${open ? " open" : ""}"><button type="button" class="ds-mh" data-mod="${m.id}" aria-expanded="${!!open}">${lrRing("ds-mn", String(m.n).padStart(2, "0"), done, les.length)}<span class="ds-mt"><b>${esc4(m.title)}</b><span>${esc4(m.blurb)}</span>${m.needs.length ? `<small>Builds on ${m.needs.map((x) => esc4(DSA_CURRICULUM.find((y) => y.id === x).title)).join(", ")}</small>` : ""}</span>
        <span class="ds-mc">${les.length ? `<span class="tnum">${done}/${les.length}</span> lessons` : "later update"}</span><svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="ds-topics" ${open ? "" : "hidden"}>${rows}</ul></li>`;
  }).join("")}</ol></div>`;
}
function dsWireIndex(box) {
  box.querySelectorAll("[data-les]").forEach((b) => b.onclick = () => dsOpen(b.dataset.les));
  box.querySelectorAll("[data-mod]").forEach((b) => b.onclick = () => {
    ds.open[b.dataset.mod] = !ds.open[b.dataset.mod];
    const li = b.parentElement, ul = li.querySelector(".ds-topics");
    ul.hidden = !ds.open[b.dataset.mod];
    li.classList.toggle("open", !ul.hidden);
    b.setAttribute("aria-expanded", !ul.hidden);
  });
  const qi = box.querySelector("#ds-q");
  if (qi) qi.oninput = () => {
    ds.q = qi.value;
    const pos = qi.selectionStart;
    renderDsa();
    const n = $("#ds-q");
    n.focus();
    n.setSelectionRange(pos, pos);
  };
  box.querySelectorAll('[data-go="practice"]').forEach((b) => b.onclick = () => lrGo("#/practice/" + lang));
}
var DS_GUIDE = [["story", "Story"], ["cost", "Cost"], ["test", "Test yourself"], ["takeaways", "Takeaways"]];
var DS_CH_OLD = { problem: "story", idea: "story", watch: "story", check: "test", summary: "takeaways" };
var dsCh = (ch) => DS_GUIDE.some((c) => c[0] === ch) ? ch : DS_CH_OLD[ch] || "story";
function dsNav(cur) {
  const c = dsLessonCount();
  return `<aside class="ds-nav" id="ds-nav" ${ds.nav ? "" : "hidden"} aria-label="Curriculum"><div class="ds-nav-h"><div class="ds-nav-t"><span><span class="tnum">${c.done}/${c.all}</span> watched to the end</span><button type="button" class="ds-x" id="ds-navx" aria-label="Close the curriculum">${DS_ICON.close}</button></div><div class="ds-bar"><i style="width:${Math.round(100 * c.done / Math.max(1, c.all))}%"></i></div></div>
    <label class="ds-search sm">${DS_ICON.search}<input type="search" id="ds-nq" placeholder="Find a topic" value="${esc4(ds.q)}" autocomplete="off"></label>
    <ol class="ds-nmods">${DSA_CURRICULUM.map((m) => {
    const rows = dsTopicRows(m, cur);
    if (!rows) return "";
    const here = m.topic.some((t) => t.lesson === cur), open = ds.q || here || ds.open[m.id];
    return `<li class="${here ? "here" : ""}"><button type="button" class="ds-nm" data-mod="${m.id}" aria-expanded="${!!open}"><span class="tnum">${m.n}</span>${esc4(m.title)}<svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><ul class="ds-topics" ${open ? "" : "hidden"}>${rows}</ul></li>`;
  }).join("")}</ol></aside>`;
}
function dsSimList(L) {
  return [...L.sims, ...L.naive && !L.sims.includes(L.naive) ? [L.naive] : []];
}
function dsRenderLesson() {
  const L = DS_LES[ds.id], m = dsModOf(L.id), k = DS_ORDER.indexOf(L.id), box = $("#dsa");
  ds.ch = dsCh(ds.ch);
  box.innerHTML = `<div class="ds-lesson${ds.focus ? " focus" : ""}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="ds-back">${DS_ICON.back}All algorithms</button>
      <button type="button" class="ds-tb ds-navbtn" id="ds-navt" aria-expanded="${ds.nav}" aria-controls="ds-nav" title="Show the curriculum">${DS_ICON.side}<span>Curriculum</span></button><span class="lr-crumb">Module ${m.n} · ${esc4(m.title)}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="ds-pl" ${k > 0 ? "" : "disabled"}>${DS_ICON.prev}<span>Previous lesson</span></button><button type="button" class="lr-pn-b" id="ds-nl" ${k < DS_ORDER.length - 1 ? "" : "disabled"}><span>Next lesson</span>${DS_ICON.next}</button></div></div>
    ${dsNav(L.id)}<div class="ds-scrim" id="ds-scrim" ${ds.nav ? "" : "hidden"}></div>
    <div class="ds-desk">
      <div class="ds-guide" id="ds-guide" aria-label="Understand the concept">
        <header class="ds-lh"><p class="ds-lv">${esc4(L.level)}${L.needs.length ? ` · after ${L.needs.map((x) => `<button type="button" class="link-btn inline" data-les="${x}">${esc4(DS_LES[x].title)}</button>`).join(", ")}` : ""}</p><h1>${esc4(L.title)}</h1>
        </header>
        <div class="ds-basics">
          <section><h2>What is it?</h2><p>${esc4(L.what)}</p></section>
          <section><h2>Why do we need it?</h2><p>${esc4(L.need)}</p></section>
          <section><h2>A real-world example</h2><p>${esc4(L.analogy[0].toUpperCase() + L.analogy.slice(1))}</p></section>
          <section><h2>How it works</h2><ol class="ds-how">${L.how.map((h) => `<li>${esc4(h)}</li>`).join("")}</ol></section>
        </div>
        <section class="ds-now" id="ds-now" aria-label="Why this step" aria-live="polite"></section>
        <div class="ds-gpart">
          <div class="ds-gtabs" role="tablist" aria-label="Lesson guide"></div>
          <div class="ds-chbody" id="ds-chbody" role="tabpanel"></div>
          <div class="ds-chnav" id="ds-chnav"></div>
        </div>
      </div>
      <main class="ds-centre" id="ds-main" aria-label="Live simulation"><div class="ds-ctop"><div id="ds-sw"></div><button type="button" class="ds-tb ds-unfocus" id="ds-unfocus" ${ds.focus ? "" : "hidden"}>${DS_ICON.side}<span>Show the guide</span></button></div><div id="ds-player"></div><div class="ds-labq" id="ds-labq"></div></main>
    </div></div>`;
  const on = (s, f) => {
    const b = box.querySelector(s);
    if (b) b.onclick = f;
  };
  on("#ds-back", () => dsGo("learn"));
  on("#ds-pl", () => dsOpen(DS_ORDER[k - 1], "story"));
  on("#ds-nl", () => dsOpen(DS_ORDER[k + 1], "story"));
  on("#ds-unfocus", () => dsFocus(false));
  const nav = (open) => {
    ds.nav = open;
    const n = box.querySelector("#ds-nav");
    n.hidden = !open;
    box.querySelector("#ds-scrim").hidden = !open;
    box.querySelector("#ds-navt").setAttribute("aria-expanded", open);
    if (open) {
      const c = n.querySelector('[aria-current="page"]') || n.querySelector("input");
      if (c) c.focus({ preventScroll: true });
      if (c && c.scrollIntoView) c.scrollIntoView({ block: "center" });
    } else box.querySelector("#ds-navt").focus();
  };
  on("#ds-navt", () => nav(!ds.nav));
  on("#ds-navx", () => nav(false));
  on("#ds-scrim", () => nav(false));
  box.querySelector("#ds-nav").onkeydown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      nav(false);
    }
  };
  const wireNav = () => {
    box.querySelectorAll(".ds-nav [data-les]").forEach((b) => b.onclick = () => {
      ds.nav = false;
      dsOpen(b.dataset.les, "story");
    });
    box.querySelectorAll(".ds-nav [data-mod]").forEach((b) => b.onclick = () => {
      ds.open[b.dataset.mod] = !ds.open[b.dataset.mod];
      const ul = b.parentElement.querySelector(".ds-topics");
      ul.hidden = !ul.hidden;
      b.setAttribute("aria-expanded", !ul.hidden);
    });
    const nq = box.querySelector("#ds-nq");
    if (nq) nq.oninput = () => {
      ds.q = nq.value;
      const list = box.querySelector(".ds-nmods"), tmp = document.createElement("div");
      tmp.innerHTML = dsNav(L.id);
      list.replaceWith(tmp.querySelector(".ds-nmods"));
      wireNav();
    };
    on("#ds-navx", () => nav(false));
  };
  wireNav();
  box.querySelectorAll(".ds-lh [data-les]").forEach((b) => b.onclick = () => dsOpen(b.dataset.les, "story"));
  dsCentre(L, false);
  dsGuide(L);
}
function dsFocus(on) {
  ds.focus = on;
  const les = $("#dsa .ds-lesson");
  if (!les) return;
  les.classList.toggle("focus", on);
  const u = $("#ds-unfocus");
  if (u) u.hidden = !on;
  const b = $('#ds-player [data-a="focus"]');
  if (b) b.setAttribute("aria-pressed", on);
  if (ds.player && ds.player.alive) ds.player.go(ds.player.i, true);
}
function dsNow(P, st) {
  const el = $("#ds-now");
  if (!el || !P || !P.L) return;
  const L = P.L, S = P.run.steps, why = dsWhyFor(L, S, P.i);
  el.innerHTML = `<p class="ds-now-h"><span>Why this step</span><span class="tnum">${P.i + 1} of ${S.length}</span></p>
    <p class="ds-now-w">${st.note}</p>${why ? `<p class="ds-now-y">${esc4(why)}</p>` : ""}`;
}
function dsGuide(L) {
  const box = $("#dsa"), k = DS_ORDER.indexOf(L.id), ci = DS_GUIDE.findIndex((c) => c[0] === ds.ch);
  dsSave(L.id, (p) => {
    p.ch = p.ch || {};
    p.ch[ds.ch] = 1;
    p.last = ds.ch;
  });
  const seen = dsP(L.id).ch || {};
  const tabs = box.querySelector(".ds-gtabs");
  tabs.innerHTML = DS_GUIDE.map(([c, t], i) => `<button type="button" role="tab" id="ds-gt-${c}" class="ds-gtab${seen[c] ? " seen" : ""}" data-ch="${c}" aria-selected="${c === ds.ch}" aria-controls="ds-chbody" tabindex="${c === ds.ch ? 0 : -1}">${t}</button>`).join("");
  box.querySelector("#ds-chbody").setAttribute("aria-labelledby", "ds-gt-" + ds.ch);
  box.querySelector("#ds-chnav").innerHTML = `${ci > 0 ? `<button type="button" class="btn sm" data-ch="${DS_GUIDE[ci - 1][0]}">${DS_ICON.prev}${DS_GUIDE[ci - 1][1]}</button>` : "<span></span>"}
    ${ci < DS_GUIDE.length - 1 ? `<button type="button" class="btn sm" data-ch="${DS_GUIDE[ci + 1][0]}">${DS_GUIDE[ci + 1][1]} ${DS_ICON.next}</button>` : k < DS_ORDER.length - 1 ? `<button type="button" class="btn sm" id="ds-nl2">Next lesson ${DS_ICON.next}</button>` : ""}`;
  const go = (c) => {
    ds.ch = c;
    dsGuide(L);
    routeSync();
    const g = box.querySelector("#ds-guide");
    if (g && !dsNarrow()) {
      const t = box.querySelector(".ds-gpart");
      g.scrollTop = Math.min(g.scrollTop, t.offsetTop - 8);
    } else {
      const t = box.querySelector(".ds-gtabs");
      if (t && t.getBoundingClientRect().top < 48) t.scrollIntoView({ block: "start" });
    }
  };
  box.querySelectorAll(".ds-gpart [data-ch]").forEach((b) => b.onclick = () => {
    go(b.dataset.ch);
    if (b.getAttribute("role") === "tab") box.querySelector("#ds-gt-" + ds.ch).focus();
  });
  const nl = box.querySelector("#ds-nl2");
  if (nl) nl.onclick = () => dsOpen(DS_ORDER[k + 1], "story");
  const T = [...tabs.querySelectorAll('[role="tab"]')];
  T.forEach((t, i) => t.onkeydown = (e) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    go(T[(i + d + T.length) % T.length].dataset.ch);
    box.querySelector("#ds-gt-" + ds.ch).focus();
  });
  DS_CHAPTER[ds.ch](L, box.querySelector("#ds-chbody"));
}
function dsCentre(L, autoplay) {
  const box = $("#dsa"), sims = dsSimList(L), lab = DS_LABS[L.sims[0]];
  const sw = box.querySelector("#ds-sw"), host = box.querySelector("#ds-player"), q = box.querySelector("#ds-labq");
  if (ds.player) {
    ds.player.kill();
    ds.player = null;
  }
  const now = box.querySelector("#ds-now");
  if (lab) {
    sw.innerHTML = "";
    now.hidden = true;
    lab.mount(host, {});
    dsSave(L.id, (p) => {
      p.watched = 1;
    });
    q.innerHTML = "";
    return;
  }
  now.hidden = false;
  q.innerHTML = "";
  const cur = sims.includes(ds.sim) ? ds.sim : sims[0];
  sw.innerHTML = sims.length > 1 ? `<div class="seg ds-simsw" role="radiogroup" aria-label="Which algorithm to watch">${sims.map((s) => `<button type="button" role="radio" data-si="${s}" aria-checked="${cur === s}">${s === L.naive && !L.sims.includes(s) ? "Natural approach: " : ""}${esc4(alFind(s).title)}</button>`).join("")}</div>` : "";
  sw.querySelectorAll("[data-si]").forEach((b) => b.onclick = () => {
    ds.sim = b.dataset.si;
    dsCentre(L, true);
    if (ds.ch === "test") dsGuide(L);
  });
  const main = cur !== L.naive || L.sims.includes(cur);
  ds.player = dsPlayer(host, {
    sim: cur,
    lesson: main ? L : null,
    focused: !!ds.focus,
    onFocus: () => dsFocus(!ds.focus),
    onStep: (P, st) => {
      if (P.L) dsNow(P, st);
      else dsNowNaive(P, st);
    },
    onLoad: () => {
      if (ds.ch === "test") dsGuide(L);
    },
    onEnd: () => {
      if (main && !dsP(L.id).watched) {
        dsSave(L.id, (p) => {
          p.watched = 1;
        });
      }
    }
  });
  if (main) kitGuessGate(ds.player, host, (P) => dsGuessPick(L, P));
  const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (autoplay && !calm) ds.player.start();
}
function dsGuessPick(L, P) {
  const S = P.run.steps, n = S.length, mid = Math.max(1, Math.floor((n - 1) / 2));
  for (let j = 1; j < n - 1; j++) {
    const d = P.predictAt(j);
    if (d) return { j, q: d.p.q, why: d.p.why, opts: d.opts, kick: "Guess what happens next" };
  }
  const f = (L.predict || []).find((p) => p.choice);
  if (f && n > 2) return { j: mid, q: f.q, why: f.why, kick: "Guess before you go on", opts: f.choice.map((c, i) => ({ label: c, ok: i === f.answer })) };
  return n > 2 ? kitQuizGuess(L.quiz, mid) : null;
}
function dsNowNaive(P, st) {
  const el = $("#ds-now");
  if (!el) return;
  el.innerHTML = `<p class="ds-now-h"><span>The natural approach</span><span class="tnum">${P.i + 1} of ${P.run.steps.length}</span></p><p class="ds-now-w">${st.note}</p><p class="ds-now-y">Watch how much work it does, then switch back to the lesson's algorithm above the simulation.</p>`;
}
function dsShow(L, sim) {
  ds.sim = sim;
  dsCentre(L, true);
  const c = $("#ds-main");
  if (c && (c.getBoundingClientRect().top < 0 || dsNarrow())) c.scrollIntoView({ block: "start", behavior: "smooth" });
}
var dsP2 = (s) => `<p>${esc4(s)}</p>`;
var DS_CHAPTER = {
  story(L, el) {
    const lab = DS_LABS[L.sims[0]], n = (i, t) => `<span class="ds-kick"><span class="ds-sn tnum">${i}</span>${t}</span>`;
    el.innerHTML = `<div class="ds-read ds-story">
      <section class="ds-card ds-q1">${n(1, "The problem")}<p class="ds-lead">${esc4(L.problem)}</p></section>
      <section class="ds-card">${n(2, "What most people try first")}${dsP2(L.natural)}${L.naive && !lab ? `<button type="button" class="link-btn inline ds-watch" data-show="${L.naive}">${DS_ICON.play}Watch it in the simulation</button>` : ""}</section>
      <section class="ds-card ds-limit">${n(3, "Where it breaks")}${dsP2(L.limit)}${L.naive ? '<div id="ds-grow"></div>' : ""}</section>
      <section class="ds-card">${n(4, "The better idea")}${dsP2(L.idea)}${L.advanced ? lrAdv(esc4(L.advanced.title), dsP2(L.advanced.text)) : ""}${!lab ? `<button type="button" class="link-btn inline ds-watch" data-show="${L.sims[0]}">${DS_ICON.play}Watch ${esc4(alFind(L.sims[0]).title)}</button>` : ""}${typeof SR_SORTS !== "undefined" && L.sims.some((x) => SR_SORTS.includes(x)) ? `<button type="button" class="link-btn inline ds-watch" data-race="1">${DS_ICON.play}Race it against the other sorts</button>` : ""}</section>
      ${L.why ? `<section class="ds-card">${n(5, "What to watch for")}<p class="ds-note">The card above explains each of these the moment it happens.</p><dl class="ds-moves">${Object.entries(L.why).map(([t, w]) => `<div><dt><code>${esc4(dsMoveName(L, t))}</code></dt><dd>${typeof w === "string" ? esc4(w) : Object.entries(w).map(([nx, r]) => `<span class="ds-move-if">${nx === "*" || nx === "end" ? "" : `Then <code>${esc4(dsMoveName(L, nx))}</code>: `}${esc4(r)}</span>`).join("")}</dd></div>`).join("")}</dl></section>` : ""}
      <section class="ds-card">${n(L.why ? 6 : 5, "You will be able to")}<ul class="ds-goals">${L.goals.map((g) => `<li>${esc4(g)}</li>`).join("")}</ul></section></div>`;
    if (L.naive) dsGrowth(el.querySelector("#ds-grow"), [L.naive, L.sims[0]]);
    el.querySelectorAll("[data-show]").forEach((b) => b.onclick = () => dsShow(L, b.dataset.show));
    el.querySelectorAll("[data-race]").forEach((b) => b.onclick = () => {
      location.hash = "#/dsa/play/sorts";
    });
  },
  cost(L, el) {
    const lab = DS_LABS[L.sims[0]];
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Where the complexity comes from</span><ol class="ds-derive">${L.cost.derive.map((d) => `<li>${esc4(d)}</li>`).join("")}</ol>
      <p class="ds-space"><b>Space.</b> ${esc4(L.cost.space)}</p></section>${lab ? "" : `<section class="ds-card"><span class="ds-kick">Counted, as n grows</span><div id="ds-grow"></div></section>`}</div>`;
    if (!lab) dsGrowth(el.querySelector("#ds-grow"), L.naive ? [L.naive, L.sims[0]] : L.sims.slice(0, 1), true);
  },
  test(L, el) {
    dsTest(L, el);
  },
  takeaways(L, el) {
    const C = L.cheat, rel = (L.needs || []).filter((x) => DS_LES[x]);
    const after = DS_ORDER.filter((x) => (DS_LES[x].needs || []).includes(L.id));
    const probs = (LR_META.dsaprac.i150[L.id] || []).map(([id, n, title, level]) => ({ id, n, title, level })), pprobs = (LR_META.dsaprac.py[L.id] || []).map(([id, title, level]) => ({ id, title, level }));
    el.innerHTML = `<div class="ds-read"><section class="ds-card ds-cheat"><span class="ds-kick">Key takeaways</span><dl>
      <div><dt>Use it when</dt><dd>${esc4(C.use)}</dd></div><div><dt>Spot the pattern</dt><dd>${esc4(C.spot)}</dd></div>
      <div><dt>Time</dt><dd><code>${esc4(C.time)}</code></dd></div><div><dt>Space</dt><dd><code>${esc4(C.space)}</code></dd></div>
      <div><dt>Common mistakes</dt><dd><ul>${C.mistakes.map((x) => `<li>${esc4(x)}</li>`).join("")}</ul></dd></div></dl></section>
      <section class="ds-card"><span class="ds-kick">Practise it</span>${probs.length ? `<ul class="ds-probs">${probs.map((p) => `<li><button type="button" class="ds-prob" data-prob="${p.id}"><span class="tnum">${p.n}</span><b>${esc4(p.title)}</b><small>${esc4(p.level)}</small></button></li>`).join("")}</ul>` : `<p>None of the Important 150 is built on this lesson directly. Problems like these use it:</p><ul class="ds-goals">${C.related.map((x) => `<li>${esc4(x)}</li>`).join("")}</ul>`}${pprobs.length ? `<p class="ds-pprob-h">Warm up in Python practice:</p><ul class="ds-probs">${pprobs.map((p) => `<li><button type="button" class="ds-prob" data-pprob="${esc4(p.id)}"><b>${esc4(p.title)}</b><small>${esc4(p.level)}</small></button></li>`).join("")}</ul>` : ""}</section>
      <section class="ds-card"><span class="ds-kick">Your progress on this lesson</span>${dsProgressSay(L)}
        <div class="ds-links">${!DS_LABS[L.sims[0]] ? `<button type="button" class="btn sm" id="ds-toplay">${DS_ICON.flask}Experiment in the playground</button>` : ""}${rel.map((x) => `<button type="button" class="btn sm" data-les="${x}">Review: ${esc4(DS_LES[x].title)}</button>`).join("")}${after.slice(0, 2).map((x) => `<button type="button" class="btn sm" data-les="${x}">Builds on this: ${esc4(DS_LES[x].title)}</button>`).join("")}</div></section></div>`;
    el.querySelectorAll("[data-les]").forEach((b) => b.onclick = () => dsOpen(b.dataset.les, "story"));
    el.querySelectorAll("[data-pprob]").forEach((b) => b.onclick = () => tryOpen({ prob: b.dataset.pprob }));
    el.querySelectorAll("[data-prob]").forEach((b) => b.onclick = () => {
      ds.id = null;
      ivOpen(b.dataset.prob);
    });
    const tp = el.querySelector("#ds-toplay");
    if (tp) tp.onclick = () => {
      ds.tab = "play";
      if (typeof dsp !== "undefined") {
        dsp.sim = L.sims[0];
        dsp.mode = "one";
      }
      ds.id = null;
      renderDsa();
      routeSync();
      scrollTo(0, 0);
    };
  }
};
function dsTryNext(P) {
  const T = P.L && P.L.tries || [], cur = JSON.stringify(P.I), j = T.findIndex((t) => {
    const R = alParse(P.A, t.set);
    return !R.err && JSON.stringify(R.I) !== cur;
  });
  return j < 0 ? "" : ` <button type="button" class="link-btn inline ds-try" data-try="${j}">${esc4(T[j].label)}</button>`;
}
function dsWhyFor(L, S, i) {
  const w = L && L.why && S[i] && L.why[S[i].tag];
  if (!w) return "";
  if (typeof w === "string") return w;
  const nx = S[i + 1] ? S[i + 1].tag : "end";
  return w[nx] || w["*"] || "";
}
function dsMoveName(L, tag) {
  const A = alFind(L.sims[0]);
  const n = A && A.L[tag];
  return n ? A.lines[n - 1].trim() : tag;
}
function dsProgressSay(L) {
  const p = dsP(L.id), bits = [];
  bits.push(p.watched ? "You watched the simulation to the end." : "You have not watched the simulation to the end yet.");
  if (p.pred && p.pred.of) bits.push(`Predictions: ${p.pred.right} of ${p.pred.of} right.`);
  if (p.quiz && p.quiz.done) bits.push(`Questions: ${p.quiz.right} of ${p.quiz.of} right on your first try.`);
  bits.push(dsDone(L.id) ? "Solving the problems above is what turns watching into skill." : "The lesson is marked as watched once the simulation reaches its last step. The questions are optional.");
  return `<p class="ds-ps">${bits.join(" ")}</p>`;
}
function dsTest(L, el) {
  const P = ds.player && ds.player.alive && ds.player.L === L ? ds.player : null, lab = DS_LABS[L.sims[0]];
  const live = (L.predict || []).map((p, k) => [p, k]).filter(([p]) => p.at);
  const fixed = (L.predict || []).filter((p) => p.choice);
  el.innerHTML = `<div class="ds-read">
    ${live.length ? `<section class="ds-card"><span class="ds-kick">Predict the next step</span><p class="ds-note">Pick one and the simulation jumps to the moment just before it happens on your current input. Nothing is asked unless you choose to.</p>
      <ul class="ds-plist">${live.map(([p, k]) => `<li><button type="button" class="ds-pbtn" data-pk="${k}" ${P ? "" : "disabled"}><span>${esc4(p.q)}</span><small>${esc4(dsMoveName(L, p.at))}</small></button></li>`).join("")}</ul>
      ${P ? "" : `<p class="ds-note">Switch the simulation back to the lesson's algorithm to try these.</p>`}<div id="ds-pask"></div></section>` : ""}
    ${fixed.map((p, j) => `<section class="ds-card"><span class="ds-kick">Predict</span><p class="ds-qq">${esc4(p.q)}</p><div class="ds-qo" role="group" aria-label="Answers">${p.choice.map((c, i) => `<button type="button" class="ds-qb" data-fx="${j}" data-o="${i}">${esc4(c)}</button>`).join("")}</div><p class="ds-qr" hidden></p></section>`).join("")}
    <section class="ds-card"><span class="ds-kick">Questions</span><div id="ds-quiz"></div></section></div>`;
  el.querySelectorAll("[data-pk]").forEach((b) => b.onclick = () => dsTryPredict(L, +b.dataset.pk, el.querySelector("#ds-pask")));
  el.querySelectorAll("[data-fx]").forEach((b) => b.onclick = () => {
    const p = fixed[+b.dataset.fx], card = b.closest(".ds-card"), ok = +b.dataset.o === p.answer;
    card.querySelectorAll("[data-o]").forEach((y) => {
      y.disabled = true;
      if (+y.dataset.o === p.answer) y.classList.add("ok");
    });
    if (!ok) b.classList.add("no");
    const r = card.querySelector(".ds-qr");
    r.hidden = false;
    r.innerHTML = `<span class="${ok ? "good" : "bad"}">${ok ? "Right." : "Not quite."}</span> ${esc4(p.why)}${lab ? " Move the n slider in the centre to see it." : ""}`;
    dsSave(L.id, (s) => {
      s.pred = s.pred || { right: 0, of: 0 };
      s.pred.of++;
      if (ok) s.pred.right++;
    });
  });
  dsQuiz(L, el.querySelector("#ds-quiz"));
}
function dsTryPredict(L, k, box) {
  const P = ds.player;
  if (!P || !P.alive || P.L !== L) return;
  const S = P.run.steps;
  let d = null;
  for (let t = 0; t < S.length && !d; t++) {
    const j = (P.i + t) % S.length;
    d = P.predictAt(j, k);
  }
  if (!d) {
    box.innerHTML = `<p class="ds-note">This input never reaches that moment. Press Random or type your own input in the centre, then try again.</p>`;
    return;
  }
  P.stop();
  P.go(d.j, true);
  box.innerHTML = `<div class="ds-ask"><p class="ds-ask-q"><b>Step ${d.j + 1}.</b> ${esc4(d.p.q)}</p><div class="ds-ask-o">${d.opts.map((x, i) => `<button type="button" class="btn" data-o="${i}">${esc4(x.label)}</button>`).join("")}</div><p class="ds-ask-r" hidden></p></div>`;
  box.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => {
    const x = d.opts[+b.dataset.o];
    box.querySelectorAll("[data-o]").forEach((y) => {
      y.disabled = true;
      if (d.opts[+y.dataset.o].ok) y.classList.add("ok");
    });
    if (!x.ok) b.classList.add("no");
    const r = box.querySelector(".ds-ask-r");
    r.hidden = false;
    r.innerHTML = `<span class="${x.ok ? "good" : "bad"}">${x.ok ? "Right." : "Not this time."}</span> ${esc4(d.p.why)} <button type="button" class="btn-ink sm" data-a2="go">See it happen</button>`;
    dsSave(L.id, (p) => {
      p.pred = p.pred || { right: 0, of: 0 };
      p.pred.of++;
      if (x.ok) p.pred.right++;
    });
    r.querySelector('[data-a2="go"]').onclick = () => {
      if (P.alive) (P.goRaw || P.go)(d.j + 1);
    };
    r.querySelector('[data-a2="go"]').focus();
  });
  box.querySelector("[data-o]").focus();
}
function dsQuiz(L, el) {
  const Q = L.quiz, p = dsP(L.id), st = ds.quizState && ds.quizState.id === L.id ? ds.quizState : ds.quizState = { id: L.id, ans: {} };
  el.innerHTML = `<ol class="ds-quiz">${Q.map((x, i) => {
    const a = st.ans[i];
    return `<li><p class="ds-qq">${esc4(x.q)}</p><div class="ds-qo" role="group" aria-label="Answers">${x.opts.map((o, j) => `<button type="button" class="ds-qb${a != null && j === x.a ? " ok" : ""}${a === j && j !== x.a ? " no" : ""}" data-q="${i}" data-o="${j}" ${a != null ? "disabled" : ""}>${esc4(o)}</button>`).join("")}</div>
      ${a != null ? `<p class="ds-qr"><span class="${a === x.a ? "good" : "bad"}">${a === x.a ? "Right." : "Not quite."}</span> ${esc4(x.why)}</p>` : ""}</li>`;
  }).join("")}</ol>
    ${Object.keys(st.ans).length === Q.length ? `<p class="ds-qsum">${Q.filter((x, i) => st.ans[i] === x.a).length} of ${Q.length} right. <button type="button" class="link-btn inline" id="ds-qagain">Try again</button></p>` : ""}
    ${p.quiz && p.quiz.done ? `<p class="ds-note">First try on record: ${p.quiz.right} of ${p.quiz.of}.</p>` : ""}`;
  el.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => {
    st.ans[+b.dataset.q] = +b.dataset.o;
    if (Object.keys(st.ans).length === Q.length && !(dsP(L.id).quiz && dsP(L.id).quiz.done)) dsSave(L.id, (s) => {
      s.quiz = { done: 1, right: Q.filter((x, i) => st.ans[i] === x.a).length, of: Q.length };
    });
    dsQuiz(L, el);
  });
  const ag = el.querySelector("#ds-qagain");
  if (ag) ag.onclick = () => {
    st.ans = {};
    dsQuiz(L, el);
  };
}
var DS_SIZES = [10, 100, 1e3, 1e4];
function dsGrowth(el, ids, full) {
  const sims = ids.map(alFind).filter((A) => A && A.count && A.gen);
  if (!el || !sims.length) return;
  const kinds = ["random", "best", "worst"];
  const S = ds.grow || (ds.grow = { kind: "worst" });
  const draw = () => {
    const rows = DS_SIZES.map((n) => {
      const cells = sims.map((A) => {
        const m = dsCap(A, n);
        const c = A.count(A.gen(m, S.kind));
        return { m, v: c[A.opk] || 0, A };
      });
      return { n, cells };
    });
    const max = Math.max(1, ...rows.flatMap((r) => r.cells.map((c) => c.v)));
    el.innerHTML = `<div class="ds-grow">${full ? `<div class="seg" role="radiogroup" aria-label="Input">${kinds.map((k) => `<button type="button" role="radio" data-k2="${k}" aria-checked="${S.kind === k}">${k === "random" ? "Random input" : k === "best" ? "Best case" : "Worst case"}</button>`).join("")}</div>` : ""}
      <table class="bo-tab ds-gt"><thead><tr><th>n</th>${sims.map((A) => `<th>${esc4(A.title)}<small>${esc4(AL_OPS[A.opk])} · ${esc4(A.time)}</small></th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row" class="tnum">${r.n.toLocaleString("en-US")}</th>${r.cells.map((c, j) => `<td><span class="ds-gbar ${j ? "b" : "a"}"><i style="width:${Math.max(1, Math.round(100 * Math.log10(1 + c.v) / Math.log10(1 + max)))}%"></i></span><span class="tnum">${c.v.toLocaleString("en-US")}</span>${c.m < r.n ? `<small>at n = ${c.m}</small>` : ""}</td>`).join("")}</tr>`).join("")}</tbody></table>
      <p class="ds-note">Counted by running ${sims.length > 1 ? "both algorithms" : "the algorithm"} on generated ${S.kind === "random" ? "random" : S.kind === "best" ? "best-case" : "worst-case"} input of each size (where an algorithm has no separate best or worst input, the same input is used). Bars use a log scale. These are operation counts, not times, and they illustrate the complexity rather than prove it.</p></div>`;
    el.querySelectorAll("[data-k2]").forEach((b) => b.onclick = () => {
      S.kind = b.dataset.k2;
      draw();
    });
  };
  draw();
}
function dsCap(A, n) {
  return A.maxN ? Math.min(n, A.maxN) : A.time === "O(n²)" || A.id === "pair-brute" ? Math.min(n, 1e4) : n;
}
PAGES.dsa = {
  el: "#dsa",
  render: renderDsa,
  stop: dsStop,
  home() {
    dsStop();
    ds.id = null;
    ds.tab = "learn";
    renderDsa();
    routeSync();
  },
  route: () => ds.tab === "learn" ? ds.id ? "/learn/" + ds.id + (ds.ch !== "story" ? "/" + ds.ch : "") : "" : ds.tab === "150" ? "/150" + (DS_EXT.i150 ? DS_EXT.i150.route() : "") : "/play" + (typeof dsp !== "undefined" && dsp.route ? dsp.route() : ""),
  open(rest) {
    const p = (rest || "").split("/");
    if (p[0] === "learn" && DS_LES[p[1]]) {
      const ch = dsCh(p[2]);
      if (ds.tab === "learn" && ds.id === p[1] && $("#ds-guide")) {
        if (ds.ch !== ch) {
          ds.ch = ch;
          dsGuide(DS_LES[p[1]]);
        }
      } else {
        ds.tab = "learn";
        ds.id = p[1];
        ds.ch = ch;
        ds.sim = null;
        renderDsa();
      }
    } else if (p[0] === "150") {
      if (!DS_EXT.i150) return lrWith("i150", () => PAGES.dsa.open(rest));
      ds.tab = "150";
      if (DS_EXT.i150.open(p[1], p[2])) renderDsa();
    } else if (p[0] === "play") {
      ds.tab = "play";
      if (typeof dspOpen === "function") dspOpen(p.slice(1));
      renderDsa();
    } else {
      ds.tab = "learn";
      ds.id = null;
      renderDsa();
    }
  },
  search(add) {
    add("Data structures and algorithms", "DSA · the curriculum", () => dsGo("learn"));
    add("Algorithm Playground", "DSA · experiment and race", () => dsGo("play"));
    DSA_LESSONS.forEach((L) => add(L.title, "DSA lesson · " + dsModOf(L.id).title, () => dsOpen(L.id, "story")));
  }
};
var DS_SIM_LESSON = {};
DSA_LESSONS.forEach((L) => L.sims.forEach((s) => {
  if (!DS_SIM_LESSON[s]) DS_SIM_LESSON[s] = L.id;
}));
function alOpen(id) {
  if (DS_SIM_LESSON[id]) dsOpen(DS_SIM_LESSON[id], "watch");
  else dsGo("play");
}
PAGES.algorithms = { el: "#algo", tab: "dsa", render() {
  const id = location.hash.split("/")[2];
  setTimeout(() => {
    if (id && alFind(id)) alOpen(id);
    else dsGo("learn");
  });
}, open() {
} };
window.LR_DSA = { whyFor: dsWhyFor, lessons: DSA_LESSONS, curriculum: DSA_CURRICULUM, labs: DS_LABS, state: ds, open: dsOpen, done: dsDone };

// src/js/28-dsa-play.js
var DSP_RACES = [
  {
    a: "linear-search",
    b: "binary-search",
    title: "Linear search vs binary search",
    sizes: [10, 100, 1e3, 1e5],
    why: "Linear search may have to look at every value: up to n comparisons. Binary search halves the sorted range each time, so it needs about log₂ n. At n = 100,000 that is 100,000 against 17."
  },
  {
    a: "bubble-sort",
    b: "merge-sort",
    title: "Bubble sort vs merge sort",
    sizes: [10, 100, 1e3, 5e3],
    why: "Bubble sort compares neighbours pass after pass: about n² / 2 comparisons on shuffled data. Merge sort does about n comparisons on each of log₂ n levels. The gap grows with n: at 1,000 values it is about 500,000 against about 9,000."
  },
  {
    a: "insertion-sort",
    b: "quick-sort",
    title: "Insertion sort vs quick sort",
    sizes: [10, 100, 1e3, 5e3],
    why: "On shuffled data insertion sort shifts each value past about half of the sorted part (about n² / 4 comparisons), while quick sort partitions in about n log n. Try best case: on sorted input insertion sort needs only n − 1 comparisons, and this quick sort (last value as pivot) hits its own worst case of n² / 2."
  },
  {
    a: "recursion",
    b: "fib-memo",
    title: "Plain recursion vs memoization",
    sizes: [5, 10, 20, 25],
    why: "The plain fib(n) recomputes the same values again and again, so its calls grow about 1.6 times with every step of n. With a memo each value is computed once: about 2n calls."
  },
  {
    a: "pair-brute",
    b: "two-sum",
    title: "Every pair vs a hash map",
    sizes: [10, 100, 1e3, 1e4],
    why: "Checking every pair costs up to n(n − 1)/2 comparisons. The hash map does one lookup per number, about n in total, by remembering what it has seen. It pays for that speed with O(n) memory."
  }
];
var dsp = { mode: "one", sim: "binary-search", race: 0, n: 1, kind: "random", guess: null, res: null, small: null, route() {
  return dsp.mode === "race" ? "/race" : dsp.mode === "sorts" ? "/sorts" : dsp.sim ? "/" + dsp.sim : "";
} };
function dspOpen(p) {
  if (p[0] === "race") {
    dsp.mode = "race";
  } else if (p[0] === "sorts") {
    dsp.mode = "sorts";
  } else if (p[0] && alFind(p[0])) {
    dsp.mode = "one";
    dsp.sim = p[0];
  } else dsp.mode = "one";
}
function dspRender(root) {
  if (!root) return;
  root.innerHTML = `<div class="dsp"><div class="seg dsp-modes" role="radiogroup" aria-label="Playground mode">${[["one", "Experiment"], ["race", "Algorithm race"], ["sorts", "Sorting race"]].map(([k, t]) => `<button type="button" role="radio" data-m="${k}" aria-checked="${dsp.mode === k}">${t}</button>`).join("")}</div><div id="dsp-body"></div></div>`;
  root.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => {
    dsp.mode = b.dataset.m;
    dsStop();
    dspRender(root);
    routeSync2();
  });
  const body = root.querySelector("#dsp-body");
  if (dsp.mode === "race") return dspRace(body);
  if (dsp.mode === "sorts") return srRender(body);
  const groups = [...new Set(ALGOS.map((a) => a.group))];
  body.innerHTML = `<div class="dsp-one"><nav class="dsp-list" aria-label="Simulations">${groups.map((g) => `<p class="dsp-g">${esc5(g)}</p>` + ALGOS.filter((a) => a.group === g).map((a) => `<button type="button" class="dsp-it${a.id === dsp.sim ? " on" : ""}" data-sim="${a.id}" ${a.id === dsp.sim ? 'aria-current="true"' : ""}><span>${esc5(a.title)}</span><code>${esc5(a.time)}</code></button>`).join("")).join("")}</nav>
    <div class="dsp-main"><header class="dsp-h"><h2>${esc5(alFind(dsp.sim).title)}</h2><p>${esc5(alFind(dsp.sim).blurb)}</p></header><div id="dsp-player"></div>
      <p class="ds-note">${esc5(alFind(dsp.sim).cost)}${DS_SIM_LESSON[dsp.sim] ? ` <button type="button" class="link-btn inline" id="dsp-les">Open the lesson</button>` : ""}</p></div></div>`;
  body.querySelectorAll("[data-sim]").forEach((b) => b.onclick = () => {
    dsp.sim = b.dataset.sim;
    dsStop();
    dspRender(root);
    routeSync2();
  });
  const lb = body.querySelector("#dsp-les");
  if (lb) lb.onclick = () => dsOpen(DS_SIM_LESSON[dsp.sim], "watch");
  ds.player = dsPlayer(body.querySelector("#dsp-player"), { sim: dsp.sim });
}
function dspRace(el) {
  const R = DSP_RACES[dsp.race], A = alFind(R.a), B = alFind(R.b), n = R.sizes[dsp.n];
  el.innerHTML = `<div class="dsp-race">
    <div class="dsp-pick" role="radiogroup" aria-label="Race">${DSP_RACES.map((x, i) => `<button type="button" role="radio" class="dsp-rc" data-r="${i}" aria-checked="${dsp.race === i}"><b>${esc5(x.title)}</b></button>`).join("")}</div>
    <section class="ds-card dsp-set"><div class="dsp-row"><span class="ds-kick">Input size</span><div class="seg" role="radiogroup" aria-label="n">${R.sizes.map((s, i) => `<button type="button" role="radio" data-n="${i}" aria-checked="${dsp.n === i}">n = ${s.toLocaleString("en-US")}</button>`).join("")}</div></div>
      <div class="dsp-row"><span class="ds-kick">Input</span><div class="seg" role="radiogroup" aria-label="Input kind">${["random", "best", "worst"].map((k) => `<button type="button" role="radio" data-kind="${k}" aria-checked="${dsp.kind === k}">${k === "random" ? "Random" : k === "best" ? "Best case" : "Worst case"}</button>`).join("")}</div></div>
      <p class="dsp-q"><b>Your guess, if you want one.</b> On identical input with n = ${n.toLocaleString("en-US")}, which does less work?</p>
      <div class="ds-ask-o">${[[R.a, A.title], [R.b, B.title], ["same", "About the same"]].map(([k, t]) => `<button type="button" class="btn${dsp.guess === k ? " sel" : ""}" data-g="${k}" aria-pressed="${dsp.guess === k}">${esc5(t)}</button>`).join("")}</div>
      <div class="dsp-go"><button type="button" class="btn-ink" id="dsp-run">Run the race</button><button type="button" class="btn" id="dsp-watch">Watch both step by step on a small input</button></div></section>
    <div id="dsp-res"></div><div id="dsp-small"></div></div>`;
  el.querySelectorAll("[data-r]").forEach((b) => b.onclick = () => {
    dsp.race = +b.dataset.r;
    dsp.n = 1;
    dsp.guess = null;
    dsp.res = null;
    dsStop();
    dspRace(el);
  });
  el.querySelectorAll("[data-n]").forEach((b) => b.onclick = () => {
    dsp.n = +b.dataset.n;
    dsp.res = null;
    dspRace(el);
  });
  el.querySelectorAll("[data-kind]").forEach((b) => b.onclick = () => {
    dsp.kind = b.dataset.kind;
    dsp.res = null;
    dspRace(el);
  });
  el.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => {
    dsp.guess = b.dataset.g;
    dsp.res = null;
    dspRace(el);
  });
  el.querySelector("#dsp-run").onclick = () => dspRun(el, R, n);
  el.querySelector("#dsp-watch").onclick = () => dspSmall(el.querySelector("#dsp-small"), R);
  if (dsp.res) dspShow(el, R, n, false);
}
function dspInput(R, n) {
  const A = alFind(R.a), m = A.maxN ? Math.min(n, A.maxN) : n;
  let I = A.gen(m, dsp.kind);
  if (R.a === "linear-search" || R.a === "pair-brute") I = Object.assign({}, I);
  return I;
}
function dspRun(el, R, n) {
  const I = dspInput(R, n), A = alFind(R.a), B = alFind(R.b);
  const t0 = performance.now(), ca = A.count(I), t1 = performance.now(), cb = B.count(I), t2 = performance.now();
  dsp.res = { I, a: ca[A.opk] || 0, b: cb[B.opk] || 0, ca, cb, ta: t1 - t0, tb: t2 - t1 };
  dspShow(el, R, n, true);
}
function dspShow(el, R, n, anim) {
  const A = alFind(R.a), B = alFind(R.b), r = dsp.res, max = Math.max(1, r.a, r.b);
  const win = r.a === r.b ? "same" : r.a < r.b ? R.a : R.b, ratio = Math.max(r.a, r.b) / Math.max(1, Math.min(r.a, r.b));
  const right = dsp.guess === win || dsp.guess === "same" && ratio < 1.2;
  const bar = (X, v, c, k) => `<div class="dsp-lane ${k}"><div class="dsp-ln"><b>${esc5(X.title)}</b><span>${esc5(AL_OPS[X.opk])} · ${esc5(X.time)}</span></div><div class="dsp-track"><i style="--w:${Math.max(0.5, 100 * Math.log10(1 + v) / Math.log10(1 + max))}%"></i></div><b class="tnum dsp-v" data-to="${v}">${anim ? 0 : v.toLocaleString("en-US")}</b>
    <p class="dsp-also">${Object.entries(c).filter(([k2]) => k2 !== X.opk && AL_OPS[k2]).map(([k2, x]) => `${esc5(AL_OPS[k2])}: <span class="tnum">${x.toLocaleString("en-US")}</span>`).join(" · ")}</p></div>`;
  el.querySelector("#dsp-res").innerHTML = `<section class="ds-card dsp-out${anim ? " run" : ""}"><span class="ds-kick">Result at n = ${n.toLocaleString("en-US")}, ${dsp.kind === "random" ? "random" : dsp.kind === "best" ? "best-case" : "worst-case"} input</span>
    ${bar(A, r.a, r.ca, "a")}${bar(B, r.b, r.cb, "b")}
    <p class="dsp-verdict">${dsp.guess ? `<span class="${right ? "good" : "bad"}">${right ? "Your guess was right." : "Not what you guessed."}</span> ` : ""}${win === "same" ? "They did the same amount of work." : `${esc5(alFind(win).title)} did ${ratio >= 10 ? Math.round(ratio).toLocaleString("en-US") : ratio.toFixed(1)} times less work.`}</p>
    <p>${esc5(R.why)}</p>
    <p class="ds-note">Counts come from running both algorithms on the same input with counters on. Bars use a log scale. Counting took ${r.ta.toFixed(1)} ms and ${r.tb.toFixed(1)} ms in your browser; those times include the counting itself and vary from run to run, so compare the counts.</p></section>`;
  if (anim && !dsReduce()) {
    el.querySelectorAll(".dsp-v").forEach((b) => {
      const to = +b.dataset.to, t0 = performance.now();
      const f = (t) => {
        const k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
        b.textContent = Math.round(to * e).toLocaleString("en-US");
        if (k < 1 && b.isConnected) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
  } else el.querySelectorAll(".dsp-v").forEach((b) => b.textContent = (+b.dataset.to).toLocaleString("en-US"));
}
function dspSmall(el, R) {
  ds.race.forEach((P) => P.kill());
  ds.race = [];
  const A = alFind(R.a), B = alFind(R.b);
  let raw = A.rand();
  if (alParse(B, raw).err) raw = B.rand();
  el.innerHTML = `<section class="ds-card dsp-sbs"><div class="dsp-sbs-h"><span class="ds-kick">Same input, step by step</span><span class="spacer"></span><button type="button" class="btn-ink sm" id="dsp-both">${DS_ICON.play} Play both</button><button type="button" class="btn sm" id="dsp-new">${DS_ICON.dice} New input</button></div><div class="dsp-two"><div id="dsp-a"></div><div id="dsp-b"></div></div></section>`;
  const raw2 = Object.assign({}, raw);
  ds.race = [dsPlayer(el.querySelector("#dsp-a"), { sim: R.a, compact: true, raw, speed: 2 }), dsPlayer(el.querySelector("#dsp-b"), { sim: R.b, compact: true, raw: raw2, speed: 2 })];
  el.querySelectorAll(".ds-stage").forEach((s, i) => s.insertAdjacentHTML("afterbegin", `<p class="dsp-tt">${esc5(alFind(i ? R.b : R.a).title)}</p>`));
  el.querySelector("#dsp-both").onclick = () => ds.race.forEach((P) => {
    P.go(0, true);
    P.start();
  });
  el.querySelector("#dsp-new").onclick = () => dspSmall(el, R);
  el.scrollIntoView({ block: "nearest" });
}

export {
  alCode,
  pyList,
  pyStrList,
  pyDict,
  alRint,
  alSortedUniq,
  ALGOS,
  alPrep,
  alDef,
  alExtend,
  AL_OPS,
  AL_EV,
  alFind,
  AL_GAUGE,
  fibTree,
  bstBuild,
  alGraph,
  alParse,
  alTrace,
  alProgram,
  alJava,
  DSA_CURRICULUM,
  DS_LABS,
  BO_CLASSES,
  BO_NS,
  BO_RATE,
  boVal,
  boSup,
  boTime,
  BO_FOOT,
  BO_MAXL,
  BO_W,
  BO_H,
  BO_Z,
  boTower,
  BO_COUNTED,
  SR_SORTS,
  SR_KINDS,
  SR_WORK,
  srWork,
  sr,
  srInput,
  srGap,
  srStop,
  srRender,
  srDraw,
  srSync,
  srTick,
  DSP_RACES,
  dsp,
  dspOpen,
  dspRender,
  dspRace,
  dspInput,
  dspRun,
  dspShow,
  dspSmall,
  DS_LES,
  DS_ORDER,
  dsModOf,
  DS_LANGS,
  ds,
  dsSave,
  dsStarted,
  dsStatus,
  dsCodeLines,
  dsTagLine,
  dsDwell,
  dsPlayer,
  dsInputSay,
  DS_HERO_A,
  DS_HERO_T,
  dsHero,
  dsHeroSteps,
  dsHeroHtml,
  dsHeroDraw,
  dsHeroTick,
  dsHeroStop,
  dsHeroStart,
  dsStop,
  dsTabs,
  DS_EXT,
  renderDsa,
  dsGo,
  dsOpen,
  dsLessonCount,
  dsNextLesson,
  dsTopicRows,
  dsIndex,
  dsWireIndex,
  DS_GUIDE,
  DS_CH_OLD,
  dsCh,
  dsNav,
  dsSimList,
  dsRenderLesson,
  dsFocus,
  dsNow,
  dsGuide,
  dsCentre,
  dsGuessPick,
  dsNowNaive,
  dsShow,
  dsP2,
  DS_CHAPTER,
  dsTryNext,
  dsWhyFor,
  dsMoveName,
  dsProgressSay,
  dsTest,
  dsTryPredict,
  dsQuiz,
  DS_SIZES,
  dsGrowth,
  dsCap,
  DS_SIM_LESSON,
  alOpen
};
