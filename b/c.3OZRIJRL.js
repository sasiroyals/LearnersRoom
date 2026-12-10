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
  scChip,
  scFly,
  scQueue,
  scStack,
  scWrap
} from "./c.HA7CIJDO.js";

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

// src/js/gen/dsa.js
var DSA_CURRICULUM = [{ "id": "foundations", "n": 1, "title": "Foundations", "blurb": "How to measure an algorithm, and what happens when a function calls itself.", "needs": [], "topic": [{ "name": "Big-O notation", "lesson": "big-o" }, { "name": "Time complexity", "lesson": "big-o" }, { "name": "Space complexity", "lesson": "factorial" }, { "name": "Big-Omega and Big-Theta", "lesson": "big-o" }, { "name": "Logarithmic growth", "lesson": "big-o" }, { "name": "Amortized complexity", "lesson": "dyn-array" }, { "name": "Memory and references", "lesson": "references" }, { "name": "Recursion", "lesson": "factorial" }, { "name": "Call stack", "lesson": "factorial" }, { "name": "Divide and conquer", "lesson": "merge-sort" }] }, { "id": "arrays", "n": 2, "title": "Arrays and strings", "blurb": "Walking, editing and searching runs of values without wasted work.", "needs": ["foundations"], "topic": [{ "name": "Array traversal", "lesson": "array-max" }, { "name": "Insertion and deletion", "lesson": "array-edit" }, { "name": "Two pointers", "lesson": "two-pointers" }, { "name": "Sliding window", "lesson": "sliding-window" }, { "name": "Variable-size windows", "lesson": "window-shrink" }, { "name": "Prefix sums", "lesson": "prefix-sum" }, { "name": "Suffix sums", "lesson": "suffix-sum" }, { "name": "Kadane's algorithm", "lesson": "kadane" }, { "name": "Matrix traversal", "lesson": "matrix-walk" }, { "name": "Dutch National Flag algorithm", "lesson": "dutch-flag" }, { "name": "String manipulation", "lesson": "string-edit" }, { "name": "String matching", "lesson": "string-match" }, { "name": "KMP algorithm", "lesson": "kmp" }] }, { "id": "hashing", "n": 3, "title": "Hashing", "blurb": "Find anything in about one step by turning keys into bucket numbers.", "needs": ["arrays"], "topic": [{ "name": "Hash tables", "lesson": "hash-table" }, { "name": "Hash maps", "lesson": "two-sum" }, { "name": "Hash sets", "lesson": "has-dup" }, { "name": "Hash functions", "lesson": "hash-table" }, { "name": "Collision handling", "lesson": "hash-table" }, { "name": "Frequency counting", "lesson": "freq-count" }, { "name": "Complement lookup", "lesson": "two-sum" }, { "name": "Grouping patterns", "lesson": "group-anagrams" }] }, { "id": "searching", "n": 4, "title": "Searching", "blurb": "From checking everything to throwing away half the list at every step.", "needs": ["arrays"], "topic": [{ "name": "Linear search", "lesson": "linear-search" }, { "name": "Binary search", "lesson": "binary-search" }, { "name": "Lower bound", "lesson": "bounds" }, { "name": "Upper bound", "lesson": "bounds" }, { "name": "Binary search on answers", "lesson": "bs-answer" }, { "name": "Rotated array searching", "lesson": "rotated-search" }, { "name": "Matrix searching", "lesson": "matrix-search" }, { "name": "Peak element searching", "lesson": "peak-search" }] }, { "id": "sorting", "n": 5, "title": "Sorting", "blurb": "Seven ways to put things in order, and what each one costs.", "needs": ["searching"], "topic": [{ "name": "Bubble sort", "lesson": "bubble-sort" }, { "name": "Selection sort", "lesson": "selection-sort" }, { "name": "Insertion sort", "lesson": "insertion-sort" }, { "name": "Merge sort", "lesson": "merge-sort" }, { "name": "Quick sort", "lesson": "quick-sort" }, { "name": "Heap sort", "lesson": "heap-sort" }, { "name": "Counting sort", "lesson": "counting-sort" }, { "name": "Radix sort", "lesson": "radix-sort" }, { "name": "Bucket sort", "lesson": "bucket-sort" }, { "name": "Stable and unstable sorting", "lesson": "stable-sort" }, { "name": "In-place sorting", "lesson": "in-place-sort" }] }, { "id": "linked-lists", "n": 6, "title": "Linked lists", "blurb": "Values joined by references, and the pointer moves that rearrange them.", "needs": ["foundations"], "topic": [{ "name": "Singly linked lists", "lesson": "ll-basics" }, { "name": "Doubly linked lists", "lesson": "dll" }, { "name": "Circular linked lists", "lesson": "circular-list" }, { "name": "Traversal", "lesson": "ll-traverse" }, { "name": "Insertion and deletion", "lesson": "ll-edit" }, { "name": "Linked list reversal", "lesson": "linked-list" }, { "name": "Fast and slow pointers", "lesson": "fast-slow" }, { "name": "Cycle detection", "lesson": "cycle-detect" }, { "name": "Merging linked lists", "lesson": "merge-ll" }, { "name": "Intersection detection", "lesson": "ll-meet" }] }, { "id": "stacks-queues", "n": 7, "title": "Stacks and queues", "blurb": "Last in first out, first in first out, and the patterns built on them.", "needs": ["arrays"], "topic": [{ "name": "Stack operations", "lesson": "stack-ops" }, { "name": "Queue operations", "lesson": "queue-ops" }, { "name": "Deques", "lesson": "deque" }, { "name": "Circular queues", "lesson": "circular-queue" }, { "name": "Monotonic stacks", "lesson": "mono-stack" }, { "name": "Monotonic queues", "lesson": "mono-queue" }, { "name": "Parentheses validation", "lesson": "stack" }, { "name": "Expression evaluation", "lesson": "expr-eval" }] }, { "id": "trees", "n": 8, "title": "Trees", "blurb": "Branching data: traversals, search trees and tries.", "needs": ["foundations", "stacks-queues"], "topic": [{ "name": "Binary trees", "lesson": "binary-tree" }, { "name": "Binary search trees", "lesson": "bst" }, { "name": "Preorder traversal", "lesson": "preorder" }, { "name": "Inorder traversal", "lesson": "tree" }, { "name": "Postorder traversal", "lesson": "postorder" }, { "name": "Level-order traversal", "lesson": "level-order" }, { "name": "Tree height and depth", "lesson": "tree-height" }, { "name": "Balanced trees", "lesson": "balanced-tree" }, { "name": "Lowest common ancestor", "lesson": "lca" }, { "name": "Tree serialization", "lesson": "tree-serial" }, { "name": "Tries", "lesson": "trie" }] }, { "id": "heaps", "n": 9, "title": "Heaps", "blurb": "Always know the smallest (or biggest) value, cheaply.", "needs": ["trees"], "topic": [{ "name": "Min heaps", "lesson": "min-heap" }, { "name": "Max heaps", "lesson": "max-heap" }, { "name": "Priority queues", "lesson": "priority-queue" }, { "name": "Heapify", "lesson": "heapify" }, { "name": "Heap insertion", "lesson": "heap-insert" }, { "name": "Heap deletion", "lesson": "heap-delete" }, { "name": "Top-K problems", "lesson": "top-k" }, { "name": "K-way merging", "lesson": "k-way-merge" }, { "name": "Running median", "lesson": "running-median" }] }, { "id": "graphs", "n": 10, "title": "Graphs", "blurb": "Nodes and edges: exploring, ordering and finding the cheapest paths.", "needs": ["trees", "stacks-queues"], "topic": [{ "name": "Graph representations", "lesson": "graph-rep" }, { "name": "Adjacency lists", "lesson": "adj-lists" }, { "name": "Adjacency matrices", "lesson": "adj-matrix" }, { "name": "Breadth-first search", "lesson": "graph-bfs" }, { "name": "Depth-first search", "lesson": "dfs" }, { "name": "Connected components", "lesson": "components" }, { "name": "Cycle detection", "lesson": "graph-cycle" }, { "name": "Topological sorting", "lesson": "topo-sort" }, { "name": "Dijkstra's algorithm", "lesson": "dijkstra" }, { "name": "Bellman-Ford algorithm", "lesson": "bellman-ford" }, { "name": "Floyd-Warshall algorithm", "lesson": "floyd-warshall" }, { "name": "Union-Find", "lesson": "union-find" }, { "name": "Prim's algorithm", "lesson": "prim" }, { "name": "Kruskal's algorithm", "lesson": "kruskal" }] }, { "id": "greedy", "n": 11, "title": "Greedy algorithms", "blurb": "Take the best-looking step every time, and learn when that fails.", "needs": ["sorting"], "topic": [{ "name": "Greedy decision-making", "lesson": "greedy-choice" }, { "name": "Interval scheduling", "lesson": "interval-rooms" }, { "name": "Activity selection", "lesson": "activity-sel" }, { "name": "Jump problems", "lesson": "jump-game" }, { "name": "Fractional knapsack", "lesson": "frac-knapsack" }, { "name": "Recognizing when greedy approaches fail", "lesson": "greedy-fail" }] }, { "id": "backtracking", "n": 12, "title": "Backtracking", "blurb": "Try a choice, go deeper, undo it, try the next.", "needs": ["foundations"], "topic": [{ "name": "Subsets", "lesson": "subsets" }, { "name": "Permutations", "lesson": "permutations" }, { "name": "Combinations", "lesson": "combinations" }, { "name": "Combination sum", "lesson": "combo-sum" }, { "name": "N-Queens", "lesson": "n-queens" }, { "name": "Sudoku", "lesson": "sudoku" }, { "name": "Word search", "lesson": "word-search" }, { "name": "Decision tree exploration", "lesson": "decision-tree" }] }, { "id": "dp", "n": 13, "title": "Dynamic programming", "blurb": "Solve each smaller problem once and reuse the answer.", "needs": ["foundations", "hashing"], "topic": [{ "name": "Memoization", "lesson": "fib-memo" }, { "name": "Tabulation", "lesson": "dp-coins" }, { "name": "Overlapping subproblems", "lesson": "fib-tree" }, { "name": "Optimal substructure", "lesson": "dp-coins" }, { "name": "Fibonacci", "lesson": "fib-memo" }, { "name": "Climbing stairs", "lesson": "climb-stairs" }, { "name": "House robber", "lesson": "house-robber" }, { "name": "Coin change", "lesson": "dp-coins" }, { "name": "Knapsack", "lesson": "knapsack" }, { "name": "Longest common subsequence", "lesson": "lcs" }, { "name": "Longest increasing subsequence", "lesson": "lis" }, { "name": "Edit distance", "lesson": "edit-distance" }, { "name": "Grid-based dynamic programming", "lesson": "grid-dp" }, { "name": "State transitions", "lesson": "state-machine" }, { "name": "Space optimization", "lesson": "space-opt" }] }, { "id": "bits-math", "n": 14, "title": "Bit manipulation and mathematics", "blurb": "Working with the 0s and 1s directly, and the number theory interviews ask for.", "needs": ["foundations"], "topic": [{ "name": "AND", "lesson": "bit-and" }, { "name": "OR", "lesson": "bit-or" }, { "name": "XOR", "lesson": "bit-xor" }, { "name": "NOT", "lesson": "bit-not" }, { "name": "Left and right shifts", "lesson": "bit-shift" }, { "name": "Counting set bits", "lesson": "count-bits" }, { "name": "Powers of two", "lesson": "pow-two" }, { "name": "Bit masks", "lesson": "bitmask" }, { "name": "Finding unique elements", "lesson": "xor-unique" }, { "name": "GCD and LCM", "lesson": "gcd-lcm" }, { "name": "Prime numbers", "lesson": "primes" }, { "name": "Sieve of Eratosthenes", "lesson": "sieve" }, { "name": "Modular arithmetic", "lesson": "mod-arith" }] }];
var DSA_LESSONS = [{ "id": "big-o", "title": "Big-O: how work grows", "analogy": "two ways to look up a word: reading the dictionary from page one, or opening it near the right letter. With ten words both are quick; with a hundred thousand only one is.", "what": "A way to say how much more work a program does when its input gets bigger.", "need": "A program that feels instant on 10 items can take hours on 10 million. Big-O tells you that before you find out the hard way.", "how": ["Count the basic steps the program takes for n items.", "Keep only the part that grows fastest, like n² in 3n² + 5n.", "Drop the constant numbers in front: they depend on the computer, not the idea.", "Compare the shapes: 1, log n, n, n log n, n², 2ⁿ."], "level": "Beginner", "needs": [], "sims": ["bigo-lab"], "goals": ["Say how the work of an algorithm grows as its input grows", "Rank O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ) and O(n!)", "Tell counting operations apart from measuring time"], "problem": "Your friend wrote two programs that both find a name in a phone book. On 10 names both feel instant. Which one will still be fast with 10 million names?", "natural": "The natural answer is to time them. But a stopwatch measures your laptop, your other open tabs and the input you happened to pick, not the method. Run it again tomorrow and you get different numbers.", "limit": "Timing small inputs hides the difference that matters. A method that does n² steps and one that does n steps look the same at n = 10 (100 against 10 steps is a blink either way) and are worlds apart at n = 1,000,000.", "idea": "Count the basic steps instead, as a formula in n, and keep only the part that grows fastest. 3n² + 5n + 20 becomes O(n²): for big n the n² term is all that matters, and constant factors depend on the machine anyway. Big-O is an upper bound (at most this fast growth), Big-Omega a lower bound (at least), and Big-Theta both at once.", "cost": { "derive": ["Drop constants: 5n and n grow the same way, so both are O(n).", "Drop smaller terms: n² + n is O(n²), because n² / (n² + n) gets closer to 1 as n grows.", "Halving every step reaches 1 after log₂ n steps: that is where O(log n) comes from.", "Doing an O(n) step for each of n items is O(n × n) = O(n²)."], "space": "Space is counted the same way: how many extra values an algorithm keeps as n grows. The input itself is usually not counted." }, "predict": [{ "q": "n doubles from 1,000 to 2,000. Roughly how much more work does an O(n²) method do?", "choice": ["The same", "Twice as much", "Four times as much", "A thousand times as much"], "answer": 2, "why": "(2n)² = 4n²: doubling n multiplies n² work by four." }], "quiz": [{ "q": "A loop runs n times, and inside it another loop runs n times. What is the time complexity?", "opts": ["O(n)", "O(2n)", "O(n²)", "O(log n)"], "a": 2, "why": "n repetitions of n steps is n × n." }, { "q": "f(n) = 4n + 100. Which is the right Big-O?", "opts": ["O(1)", "O(n)", "O(4n + 100)", "O(n²)"], "a": 1, "why": "Constants and smaller terms drop: 4n + 100 grows like n." }, { "q": "Why do we count steps instead of timing programs?", "opts": ["Timing is impossible", "Step counts do not depend on the machine, so they describe the method itself", "Step counts are always smaller", "Big-O is measured in seconds"], "a": 1, "why": "The same method gives different times on different machines, but the same count of steps." }], "cheat": { "use": "Whenever you compare two ways of solving a problem, before writing code.", "spot": "Count the loops: one loop over n is O(n), two nested are O(n²), halving is O(log n), trying every subset is O(2ⁿ).", "time": "O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ) < O(n!)", "space": "Count the extra values kept, not the input.", "mistakes": ["Calling a method fast because it was quick on a tiny input", "Keeping constants: O(2n) is just O(n)", "Forgetting that a hidden loop (like list.index or 'x in list') costs O(n)"], "related": ["Two sum", "Search a sorted list", "Sort a list"] }, "module": "foundations" }, { "id": "factorial", "title": "Recursion and the call stack", "analogy": "a stack of plates. Each call puts a plate on top and waits; the smallest call answers first, and the plates come off one by one, each finishing its own multiplication.", "what": "A function that solves a problem by calling itself on a smaller version of the same problem.", "need": "Many problems are made of smaller copies of themselves: 5! is 5 × 4!. Recursion lets you write that directly.", "how": ["If the problem is tiny, answer it straight away. This is the base case.", "Otherwise, call the same function on a smaller input.", "Each call waits on a stack until the smaller call gives its answer back.", "The answers flow back down the stack, one multiplication at a time."], "level": "Beginner", "needs": ["big-o"], "sims": ["factorial"], "goals": ["Write a recursive function with a base case", "Follow the call stack as calls pile up and return", "Explain why recursion uses O(depth) memory"], "problem": "Work out 5! = 5 × 4 × 3 × 2 × 1. Notice that 5! is just 5 × 4!, and 4! is 4 × 3!.", "natural": "A loop works: multiply 1 × 2 × 3 × 4 × 5. But many problems (trees, mazes, sorting by halves) are far easier to describe as 'the same problem, a bit smaller'. Recursion lets the code say exactly that.", "limit": "Without a stopping point, factorial(5) would call factorial(4), then 3, 2, 1, 0, -1 … for ever, until the program runs out of stack space and crashes.", "idea": "A recursive function solves a small case directly (the base case) and otherwise calls itself on a smaller input. Each call gets its own frame on the call stack holding its own n. The frame waits until the call above it returns, then finishes its own work.", "why": { "base": { "rec": "n is more than 1, so the answer needs a smaller factorial first: this call has to wait for it.", "baseret": "n is 1 or less: the base case answers directly, and that is what makes the recursion stop." }, "rec": "The call pauses here. Its n stays safe in its own frame while the smaller call runs.", "ret": "Work happens on the way back: each frame multiplies after the one above it has returned." }, "pitfall": { "base": "Forgetting the base case, or writing one that the input never reaches, gives a RecursionError in Python and a StackOverflowError in Java.", "ret": "In Java, factorial(21) is too big even for long (it overflows silently). Python integers just grow." }, "predict": [{ "at": "base", "q": "What happens next?", "opts": [{ "label": "Base case: return 1", "tags": ["baseret"] }, { "label": "Call factorial(n − 1) and wait", "tags": ["rec"] }], "why": "Only n ≤ 1 stops the recursion; anything bigger has to ask the smaller call first." }, { "at": "ret", "opts": [{ "label": "The frame below wakes up with this value", "tags": ["rec"] }, { "label": "The program prints the answer", "tags": ["call"] }], "q": "This frame returns. What happens next?", "why": "A returned value goes to whichever frame called it. Only the very first call returns to the main program." }], "cost": { "derive": ["factorial(n) makes exactly n calls: n, n − 1, …, 1.", "Each call does a constant amount of work besides the call (one comparison, one multiplication), so time is O(n).", "All n frames are on the stack at once when the base case runs, so extra space is O(n). A loop would need O(1)."], "space": "O(n) for the call stack, because no frame can leave until the one above it returns." }, "quiz": [{ "q": "What does the base case do?", "opts": ["Makes the function faster", "Stops the recursion by answering a small input directly", "Calls the function again", "Stores answers for later"], "a": 1, "why": "Without it the calls never stop." }, { "q": "factorial(6) is running its base case. How many frames are on the stack?", "opts": ["1", "2", "6", "720"], "a": 2, "why": "factorial(6), (5), (4), (3), (2) are all waiting and (1) is running: six frames." }], "cheat": { "use": "When a problem is naturally 'the same problem on a smaller piece': trees, nested data, divide and conquer, backtracking.", "spot": "You can describe the answer for n using the answer for something smaller.", "time": "Number of calls × work per call. Here n × O(1) = O(n).", "space": "O(maximum depth of the call stack). Here O(n).", "mistakes": ["Missing or unreachable base case", "Not shrinking the input on each call", "Forgetting that deep recursion can overflow the stack (Python stops at about 1,000 frames by default)"], "related": ["Reverse a linked list recursively", "Maximum depth of a tree", "Power of a number"] }, "module": "foundations" }, { "id": "dyn-array", "title": "Amortized cost: the growing array", "analogy": "a row of reserved seats at the cinema. While seats are free, a friend just sits down. When the row is full, everyone moves to a longer empty row together, and that move is the expensive moment.", "what": "A list that grows by itself: when it is full, it moves into a bigger block of memory.", "need": "Memory blocks have a fixed size, but you rarely know in advance how many items you will add.", "how": ["Keep spare room: the block has more slots than items.", "Adding an item into a spare slot costs one write.", "When there is no spare slot, get a block twice as big and copy every item across.", "Copies are rare, so on average each add is still cheap."], "level": "Intermediate", "needs": ["big-o"], "sims": ["dyn-array"], "goals": ["Explain how Python lists and Java ArrayLists grow", "Add up the total cost of many operations", "Say what amortized O(1) means and what it does not mean"], "problem": "An array is one block of memory with a fixed number of slots. You keep appending values. What happens when the block is full?", "natural": "The simple fix: when it is full, make a new block with one more slot and copy everything across.", "limit": "Then every append copies everything: 1 + 2 + 3 + … + n ≈ n² / 2 copies for n appends. Appending a million values would take about half a trillion copies.", "idea": "Double the size instead. Copies only happen at sizes 1, 2, 4, 8, …, so the total is 1 + 2 + 4 + … < 2n. Most appends cost one write; a few cost a big copy; on average each append is O(1). That average over a whole sequence is the amortized cost.", "why": { "full": { "put": "There is still a free slot, so the value goes straight in. Most appends are like this.", "grow": "Every slot is used, so the array must grow before the value can go in." }, "grow": "Doubling (not adding one slot) is what keeps the total copying under 2n.", "copy": "This is the expensive part, but it happens rarely and each value is copied only a few times overall." }, "pitfall": { "grow": "Growing by a fixed amount (say 10 slots) still gives O(n²) total copies, just with a smaller constant." }, "predict": [{ "at": "full", "opts": [{ "label": "Grow: double the capacity and copy", "tags": ["grow"] }, { "label": "Just write the value", "tags": ["put"] }], "q": "What happens next?", "why": "It grows only when size equals capacity." }, { "at": "full", "only": ["grow"], "var": "cap", "q": "What is the new capacity?", "why": "The capacity doubles." }], "cost": { "derive": ["Copies happen when size reaches 1, 2, 4, …, up to the largest power of two below n.", "1 + 2 + 4 + … + 2ᵏ = 2ᵏ⁺¹ − 1 < 2n.", "So n appends cost n writes plus fewer than 2n copies: under 3n operations in total, O(1) each on average.", "One single append can still cost O(n) (when it triggers a copy). Amortized is an average over the sequence, not a promise for every call."], "space": "O(n): the capacity is never more than twice the number of values." }, "quiz": [{ "q": "After 9 appends starting from capacity 1 with doubling, what is the capacity?", "opts": ["9", "10", "16", "18"], "a": 2, "why": "1 → 2 → 4 → 8 → 16. The ninth value does not fit in 8." }, { "q": "What does 'amortized O(1)' promise?", "opts": ["Every single append is O(1)", "The average cost per append over many appends is O(1)", "Appends never copy", "The list never grows"], "a": 1, "why": "Some appends cost more, but the total over n appends is O(n)." }], "cheat": { "use": "Explaining why list.append / ArrayList.add are fast, and analysing any structure with rare expensive operations.", "spot": "An operation that is usually cheap but occasionally does a big clean-up.", "time": "Amortized O(1) per append, worst case O(n) for one append.", "space": "O(n)", "mistakes": ["Saying every append is O(1)", "Growing by a constant instead of a factor", "Inserting at the front (that is O(n) every time, no amortizing)"], "related": ["Design a dynamic array", "Implement a stack with an array"] }, "module": "foundations" }, { "id": "merge-sort", "title": "Divide and conquer: merge sort", "analogy": "sorting a pile of exam papers with friends: split the pile, each sorts a half, and two sorted piles are merged by always taking the smaller top paper.", "what": "A way to sort by splitting the list in half, sorting each half, and merging the two sorted halves.", "need": "Simple sorts compare almost every pair, which is far too slow for big lists. Merge sort stays fast as lists grow.", "how": ["Split the list in half, and keep splitting until every piece has one item.", "One item on its own is already sorted.", "Merge two sorted pieces by always taking the smaller front item.", "Keep merging until one sorted list is left."], "level": "Intermediate", "needs": ["factorial", "insertion-sort"], "sims": ["merge-sort"], "naive": "insertion-sort", "goals": ["Split a problem into halves, solve each, and combine", "Merge two sorted lists in one pass", "Derive O(n log n) from the levels of the split"], "problem": "Sort a list of numbers. You already know insertion sort.", "natural": "Insertion sort slides each number left into place. On a shuffled list that means comparing each number with many of the ones before it.", "limit": "On a reversed list of n values it compares about n² / 2 times. For a million values that is 500 billion comparisons.", "idea": "Two sorted lists are easy to merge: look at the two fronts, take the smaller, repeat. So split the list in half, sort each half the same way (recursion), then merge. A list of one value is already sorted, which is the base case.", "why": { "split": "Halving means the pieces reach size 1 after only log₂ n levels.", "cmp": { "takel": "The left front is smaller or equal. Both halves are sorted, so it is the smallest value left: take it. Taking left on a tie keeps equal values in order.", "taker": "The right front is smaller. Both halves are sorted, so it is the smallest value left: take it." }, "rest": "When one half runs out, the other half's remaining values are already sorted and all bigger: copy them over." }, "pitfall": { "cmp": "Using < instead of ≤ here takes equal values from the right first, which breaks stability (equal values keep their original order only with ≤).", "rest": "Forgetting the leftovers loses values from the output." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Take from the left half", "tags": ["takel"] }, { "label": "Take from the right half", "tags": ["taker"] }], "q": "Which front value goes into out next?", "why": "The smaller front goes first; on a tie the left one does, which keeps the sort stable." }], "cost": { "derive": ["Each level halves the pieces, so there are about log₂ n levels.", "Merging every piece on one level touches each of the n values once: at most n comparisons per level.", "n comparisons × log₂ n levels = O(n log n), for any input order.", "Merging needs a new list to write into: O(n) extra space, plus O(log n) for the call stack."], "space": "O(n) for the merged lists." }, "quiz": [{ "q": "How many levels of splitting does a list of 16 values need?", "opts": ["2", "4", "8", "16"], "a": 1, "why": "16 → 8 → 4 → 2 → 1: four halvings (log₂ 16 = 4)." }, { "q": "Merge [1, 4, 9] and [2, 3, 10]. What are the first three values taken?", "opts": ["1, 4, 9", "1, 2, 3", "1, 2, 4", "2, 3, 10"], "a": 1, "why": "Fronts 1 vs 2 → 1; 4 vs 2 → 2; 4 vs 3 → 3." }], "cheat": { "use": "Sorting when you need a guaranteed O(n log n), a stable sort, or sorting linked lists and huge files.", "spot": "A problem that splits into independent halves whose answers can be combined cheaply.", "time": "O(n log n) in every case.", "space": "O(n) extra.", "mistakes": ["Forgetting the leftover values after the merge loop", "Using < instead of ≤ (loses stability)", "Splitting at the wrong index so a piece never shrinks"], "related": ["Merge two sorted lists", "Sort a linked list", "Count inversions"] }, "module": "foundations" }, { "id": "references", "title": "Memory and references", "what": "A variable is a name tag tied to a value in memory, not a box that holds its own copy.", "need": "Two names can point at one list. Change it through one name and the other name sees the change too, which surprises almost every beginner.", "how": ["A value lives somewhere in memory", "A name is a tag tied to that value", "Giving a second name copies the tag, not the value", "Only list(a) or a.copy() makes a new value"], "analogy": "two friends who share one shopping list on the fridge. If one adds milk, the other sees milk too. A photocopy is a different list.", "level": "Beginner", "needs": ["big-o"], "sims": ["references"], "goals": ["Tell a name apart from the value it points at", "Predict when a change shows up under another name", "Copy a list when you need a separate one"], "problem": "a = [1, 2, 3], then b = a, then b gets a 4. What does a hold now?", "natural": "Think of b = a as copying the list, so a still holds [1, 2, 3].", "limit": "That is wrong. a also holds [1, 2, 3, 4], because a and b are two tags on one list. Bugs like this hide for a long time.", "idea": "Draw names as tags with wires to values. Assignment moves a wire. Changing a list changes the one value every wire points at.", "why": { "alias": "Assignment ties a new name to the same value. Nothing is copied.", "same": "Sharing a list is instant, even for a million items, because only the tag is copied.", "copy": "list(a) walks the list and builds a brand new one: real copying, O(n).", "mutate": "append changes the list itself, so every name tied to it sees the change.", "rebind": "Numbers cannot change. m += 1 ties m to a new number instead." }, "pitfall": { "same": "Thinking b = a makes a backup. It does not: use list(a) for that.", "mutate": "Passing a list into a function and changing it there changes the caller's list too." }, "predict": [{ "at": "copy", "var": "a", "q": "Next, b gets a 4 added to it. What will a hold?", "why": "a and b are tied to the same list, so a sees the 4." }], "cost": { "derive": ["Tying a name to a value copies one reference: O(1), whatever the size.", "list(a) copies each of the n items once: O(n) time and O(n) new memory."], "space": "O(n) per copy" }, "quiz": [{ "q": "x = [5]; y = x; y.append(6). What is x?", "opts": ["[5]", "[5, 6]", "[6]", "An error"], "a": 1, "why": "x and y are two names for one list." }, { "q": "Which line makes a separate list?", "opts": ["y = x", "y = list(x)", "y is x", "y == x"], "a": 1, "why": "list(x) builds a new list with the same items." }], "cheat": { "use": "Any time two names, a function argument, or a list inside a list share data.", "spot": "A change shows up somewhere you did not touch.", "time": "O(1) to share, O(n) to copy", "space": "O(n) per copy", "mistakes": ["Thinking b = a copies a list", "Using [[0] * 3] * 3 and getting three tags on one row", "Comparing with == when you mean is"], "related": ["Clone graph", "Copy list with random pointer"] }, "module": "foundations" }, { "id": "array-max", "title": "Array traversal", "analogy": "walking past a row of hourly thermometers holding a sticky note with the highest reading so far. You only rewrite the note when you see a higher one.", "what": "Walking through a list from start to end, looking at each item once.", "need": "Almost every list question (biggest, total, any repeats) starts by looking at each item.", "how": ["Remember the first item as the best so far.", "Look at the next item and compare it with the best.", "If it is bigger, it becomes the new best.", "At the end, the best is the answer."], "level": "Beginner", "needs": ["big-o"], "sims": ["array-max"], "goals": ["Visit every item of an array exactly once", "Keep a running answer while you walk", "Count the comparisons a single pass makes"], "problem": "A list holds today's temperatures, one per hour. Which was the highest?", "natural": "You might sort the list and take the last value. It works, but sorting does far more than this question needs.", "limit": "Sorting costs about n log n comparisons. You only need to look at each value once.", "idea": "Walk the list once and remember the best value seen so far. Each new value is compared with that one remembered value, never with all the others.", "why": { "init": "Starting from the first value (not 0) keeps the answer right even when every value is negative.", "cmp": { "set": "This value beats the best seen so far, so it becomes the new best.", "*": "This value is not bigger than the best seen so far, so best stays. One comparison per value is enough." } }, "pitfall": { "init": "Starting best at 0 gives the wrong answer for [-5, -2, -9]." }, "predict": [{ "at": "cmp", "opts": [{ "label": "best changes to this value", "tags": ["set"] }, { "label": "best stays, move on", "tags": ["loop", "ret"] }], "q": "What happens next?", "why": "best only changes when the new value is bigger." }], "cost": { "derive": ["The loop visits indexes 1 to n − 1: n − 1 comparisons, in every case.", "Time O(n); the order of the values does not change the count.", "Only best and i are kept: O(1) extra space."], "space": "O(1): two variables, however long the list." }, "quiz": [{ "q": "How many comparisons does finding the largest of 50 values take?", "opts": ["25", "49", "50", "2,500"], "a": 1, "why": "Every value after the first is compared once: 50 − 1." }, { "q": "Why start best at nums[0] instead of 0?", "opts": ["It is faster", "0 might be bigger than every value in the list", "Python requires it", "It saves memory"], "a": 1, "why": "For an all-negative list, 0 would be returned even though it is not in the list." }], "cheat": { "use": "Any question answered by one look at each value: largest, smallest, total, count of matches.", "spot": "The answer for the first k values can be updated from the answer for k − 1.", "time": "O(n)", "space": "O(1)", "mistakes": ["Starting the running answer at 0 or another made-up value", "Sorting when one pass is enough", "Off-by-one loop bounds that skip the last value"], "related": ["Second largest value", "Count values above average", "Best time to buy and sell once"] }, "module": "arrays" }, { "id": "array-edit", "title": "Inserting and deleting in an array", "analogy": "a numbered row of lockers. Putting a box into locker 1 means every box from locker 1 onwards first moves one locker to the right.", "what": "Putting a new item into the middle of a list, or taking one out.", "need": "A list keeps its items side by side in memory, so there is no gap to drop a new item into.", "how": ["To insert, move every item after the spot one place right, starting from the end.", "Then write the new item into the gap.", "To delete, move every item after the spot one place left to close the gap.", "The more items after the spot, the more moves it costs."], "level": "Beginner", "needs": ["array-max"], "sims": ["array-insert", "array-delete"], "goals": ["See why an array must shift values to insert or delete in the middle", "Count the shifts for a given index", "Know which end is cheap"], "problem": "A queue of names is stored in an array. Someone joins at position 1. How does the array make room?", "natural": "It feels like the computer could just slot the name in. But an array is one row of slots in memory with nothing between them.", "limit": "To open a gap at index i, every value from i to the end has to move one slot right. Insert near the front of a million-item array and you move almost a million values.", "idea": "Shift from the end towards the index, so no value is overwritten before it has moved. Deleting is the mirror: shift left from the index to close the gap. The cost depends on how many values sit after the index.", "why": { "loop": { "shift": "Values still need to move, so shift the next one into the slot that was just freed.", "put": "No values after the index are left to move, so the slot at the index is free.", "shrink": "No values after the gap are left to move, so the last slot is now a spare." }, "shift": "One value moves one slot. This is the step that costs O(n)." }, "pitfall": { "loop": "Shifting left-to-right when inserting copies the same value into every slot." }, "predict": [{ "at": "loop", "opts": [{ "label": "Shift a value one place", "tags": ["shift"] }, { "label": "Write the new value", "tags": ["put"] }], "q": "What happens next?", "why": "Values keep shifting until the slot at the index is free." }], "cost": { "derive": ["Inserting at index i in a list of n values moves n − i values.", "At the end (i = n) that is 0 moves: appending is O(1).", "At the front (i = 0) it is n moves: O(n). On average, n / 2: still O(n)."], "space": "O(1) extra: values move within the array (plus one slot to grow)." }, "quiz": [{ "q": "How many values move when you insert at index 2 of a 10-value array?", "opts": ["2", "8", "10", "1"], "a": 1, "why": "Indexes 2 to 9 each move one slot right: 8 values." }, { "q": "Which operation is cheapest on a Python list or Java ArrayList?", "opts": ["Insert at the front", "Delete at the front", "Append at the end", "Insert in the middle"], "a": 2, "why": "Nothing has to shift when you add at the end." }], "cheat": { "use": "Reasoning about list.insert, list.pop(0), ArrayList.add(i, x) and remove(i).", "spot": "Many inserts or deletes at the front suggest a deque or linked list instead.", "time": "O(n − i) for index i: O(1) at the end, O(n) at the front.", "space": "O(1)", "mistakes": ["Calling list.pop(0) in a loop (O(n²) overall)", "Shifting in the wrong direction and overwriting values", "Forgetting to grow or shrink the length"], "related": ["Remove duplicates in place", "Move zeroes to the end", "Rotate an array"] }, "module": "arrays" }, { "id": "two-pointers", "title": "Two pointers", "analogy": "two friends at opposite ends of a sorted shelf of prices. If the pair costs too much, the friend at the expensive end steps in; too little, the cheap end steps in.", "what": "Two markers that walk through a sorted list, one from each end, moving towards each other.", "need": "Checking every pair of items takes far too long. In a sorted list, each comparison tells you which marker to move.", "how": ["Put one marker on the smallest item and one on the largest.", "Add the two items together.", "Too small? Move the left marker right to a bigger item.", "Too big? Move the right marker left to a smaller item. Stop when they meet."], "level": "Beginner", "needs": ["array-max", "binary-search"], "sims": ["two-pointers"], "naive": "pair-brute", "goals": ["Move two indexes towards each other in a sorted list", "Explain why moving one pointer can never skip the answer", "Turn an O(n²) pair search into O(n)"], "problem": "A sorted list of prices and a gift card worth exactly the target. Which two prices use it up exactly?", "natural": "Try every pair: the first price with each later one, then the second with each later one, and so on.", "limit": "That is n(n − 1)/2 pairs. With 10,000 prices it is about 50 million checks.", "idea": "Start with the smallest (lo) and the largest (hi). If their sum is too small, the smallest price cannot be in any answer (even the biggest partner is not enough), so move lo right. If it is too big, the largest cannot be, so move hi left. Each step rules out one value for good.", "why": { "lt": { "up": "The sum is too small. The list is sorted, so nums[lo] plus anything left of hi would be smaller still: lo can never be part of the answer, so lo moves right.", "down": "The sum is too big. The list is sorted, so nums[hi] plus anything right of lo would be bigger still: hi can never be part of the answer, so hi moves left." }, "up": "nums[lo] paired with the largest remaining value was too small, so it is too small with every other value too.", "down": "nums[hi] paired with the smallest remaining value was too big, so it is too big with every other value too." }, "pitfall": { "loop": "Using lo ≤ hi would pair a value with itself.", "lt": "On an unsorted list this reasoning is wrong; sort first or use a hash map." }, "predict": [{ "at": "lt", "opts": [{ "label": "Move lo right", "tags": ["up"] }, { "label": "Move hi left", "tags": ["down"] }], "q": "Which pointer moves?", "why": "Too small: move lo to a bigger value. Too big: move hi to a smaller one." }], "cost": { "derive": ["Every step moves lo right or hi left by one.", "They start n − 1 apart and stop when they meet: at most n − 1 steps.", "Time O(n), against n(n − 1)/2 for checking every pair.", "Only two indexes are kept: O(1) space."], "space": "O(1)" }, "quiz": [{ "q": "nums = [1, 4, 6, 9], target 10, lo = 0, hi = 3. 1 + 9 = 10. What next?", "opts": ["Move lo", "Move hi", "Return (0, 3)", "Sort again"], "a": 2, "why": "The sum is the target." }, { "q": "Why does this method need a sorted list?", "opts": ["To use less memory", "So moving a pointer reliably makes the sum bigger or smaller", "Python needs sorted lists", "It does not"], "a": 1, "why": "Order is what tells you which way to move." }], "cheat": { "use": "Pairs or triples in a sorted array, reversing in place, comparing from both ends (palindromes), merging sorted lists.", "spot": "Sorted input, and a question about pairs, ends or a running gap.", "time": "O(n) after sorting (O(n log n) if you must sort first).", "space": "O(1)", "mistakes": ["Using it on an unsorted list", "lo ≤ hi instead of lo < hi (pairs a value with itself)", "Moving both pointers at once and skipping the answer"], "related": ["Valid palindrome", "Container with the most water", "Three sum"] }, "module": "arrays" }, { "id": "sliding-window", "title": "Sliding window (fixed size)", "analogy": "a frame of k days laid over a calendar. Sliding it one day means one day enters on the right and one leaves on the left; nothing else in the frame changes.", "what": "A frame of k items that slides along the list one step at a time.", "need": "Adding up every group of k items from scratch repeats almost all the work. The window reuses it.", "how": ["Add up the first k items.", "Slide the frame one step: one item comes in on the right, one leaves on the left.", "New total = old total + the item coming in − the item leaving.", "Remember the best total you have seen."], "level": "Beginner", "needs": ["array-max"], "sims": ["sliding-window"], "goals": ["Update a window's sum in O(1) when it slides", "Spot the repeated work in recomputing each window", "Go from O(n × k) to O(n)"], "problem": "Daily sales for a month. Which k days in a row sold the most?", "natural": "For each starting day, add up the next k days and keep the best total.", "limit": "Every window adds k numbers, and neighbouring windows share k − 1 of them. That is about n × k additions, most of them repeats.", "idea": "Slide the window one place: one day leaves on the left, one enters on the right. New sum = old sum + entering − leaving. Two operations instead of k.", "why": { "slide": "The k − 1 days in the middle are the same as before, so their sum is reused.", "best": "Keep only the best total seen; old windows are never needed again." }, "pitfall": { "slide": "Subtracting nums[i − k + 1] instead of nums[i − k] removes the wrong day." }, "predict": [{ "at": "slide", "var": "best", "q": "After this window, what will best be?", "why": "best becomes the larger of the old best and the new window sum." }], "cost": { "derive": ["The first window takes k additions.", "Each of the remaining n − k windows takes one update (add one, subtract one).", "Total about n: O(n), against about n × k for recomputing each window."], "space": "O(1): the window sum and the best sum." }, "quiz": [{ "q": "Window [2, 5, 1] has sum 8. It slides to [5, 1, 3]. New sum?", "opts": ["8", "9", "11", "6"], "a": 1, "why": "8 + 3 − 2 = 9." }, { "q": "With n = 1,000 and k = 100, roughly how many additions does recomputing every window take?", "opts": ["1,000", "100,000", "1,100", "10"], "a": 1, "why": "About 900 windows × 100 additions." }], "cheat": { "use": "Best sum, average or count over every run of k neighbours.", "spot": "Contiguous, fixed length, and the window's value can be updated from its neighbour.", "time": "O(n)", "space": "O(1)", "mistakes": ["Recomputing each window from scratch", "Off-by-one on the leaving index", "Forgetting the first window when starting best"], "related": ["Maximum average of k days", "Count windows with a sum above a limit", "Find all anagrams in a string"] }, "module": "arrays" }, { "id": "window-shrink", "title": "Sliding window that grows and shrinks", "analogy": "a stretchy frame. Pull the right edge out until the sum is big enough, then pull the left edge in as far as it can go while staying big enough.", "what": "A frame over the list that grows on the right and shrinks on the left as needed.", "need": "When the group size is not fixed, trying every start and end is too slow. The window only ever moves forward.", "how": ["Grow the frame to the right, adding each new item.", "Once the total is big enough, note the frame's length.", "Then shrink it from the left while it is still big enough.", "The shortest length you noted is the answer."], "level": "Intermediate", "needs": ["sliding-window", "two-pointers"], "sims": ["window-shrink"], "goals": ["Grow a window on the right and shrink it from the left", "Explain why each pointer moves at most n times", "Find the shortest run that meets a condition"], "problem": "Positive numbers and a target. What is the shortest run of neighbours whose sum is at least the target?", "natural": "Try every start and every end, add up each run, and keep the shortest one that is big enough.", "limit": "There are about n² / 2 runs, and adding each up costs more on top. 10,000 values means tens of millions of runs.", "idea": "Grow the window to the right until it reaches the target. Then shrink it from the left as long as it still reaches it, recording the length each time. Because the numbers are positive, shrinking only lowers the sum and growing only raises it, so neither end ever needs to move back.", "why": { "check": { "best": "The window still adds up to at least the target, so it counts. Try to make it shorter from the left.", "*": "The window has dropped below the target, so stop shrinking and grow it from the right." }, "shrink": "Dropping the leftmost value is the only way to shorten the window while keeping it a run of neighbours.", "move": "lo only moves right, and at most n times in total." }, "pitfall": { "check": "Using if instead of while shrinks only once, and misses shorter windows.", "grow": "With negative numbers this breaks: shrinking could raise the sum." }, "predict": [{ "at": "check", "opts": [{ "label": "Record it and shrink from the left", "tags": ["best"] }, { "label": "Grow on the right", "tags": ["loop", "ret"] }], "q": "What happens next?", "why": "Shrink while the sum still reaches the target; otherwise grow." }], "cost": { "derive": ["hi moves right exactly n times.", "lo moves right at most n times over the whole run, never back.", "So there are at most 2n window updates: O(n), though one hi step can trigger several shrinks."], "space": "O(1)" }, "quiz": [{ "q": "Why must the numbers be positive here?", "opts": ["So the sum fits in an int", "So growing always raises the sum and shrinking always lowers it", "So the window is never empty", "It is not needed"], "a": 1, "why": "That one-way behaviour is what lets lo never move back." }, { "q": "At most how many times can lo move for an array of 20 numbers?", "opts": ["20", "400", "10", "1"], "a": 0, "why": "lo moves right only, at most to the end." }], "cheat": { "use": "Shortest or longest run meeting a condition: sum at least k, at most k distinct characters, no repeats.", "spot": "Contiguous, variable length, and the condition gets easier or harder in one direction as the window grows.", "time": "O(n)", "space": "O(1), or O(k) for a counter of what is inside", "mistakes": ["if instead of while for shrinking", "Applying it when values can be negative", "Updating the answer after shrinking instead of before"], "related": ["Longest substring without repeating characters", "Minimum window substring", "Fruits into baskets"] }, "module": "arrays" }, { "id": "prefix-sum", "title": "Prefix sums", "analogy": "a car's odometer. To know how far you drove between two stops, subtract two readings instead of re-driving the road.", "what": "A running total written next to the list, so any range can be added up with one subtraction.", "need": 'Answering many questions like "total from day 3 to day 10" by adding each time repeats the same additions.', "how": ["Walk the list once, writing down the total so far at each position.", "The total from l to r is the running total at r minus the running total just before l.", "Every question now takes one subtraction."], "level": "Beginner", "needs": ["array-max"], "sims": ["prefix-sum"], "goals": ["Build a prefix array in one pass", "Answer any range sum with one subtraction", "Trade O(n) memory for O(1) queries"], "problem": "A list of daily steps, and many questions like 'how many steps from day 3 to day 10?'", "natural": "For each question, add up the days in its range.", "limit": "One question can cost up to n additions; q questions cost up to n × q. A year of data and 10,000 questions is millions of additions.", "idea": "Add up once from the left: prefix[i] = sum of the first i values. Then the sum from l to r is everything up to r minus everything before l: prefix[r + 1] − prefix[l].", "why": { "add": "Each prefix value builds on the one before, so building the whole array is n additions.", "ans": "Both prefixes include the days before l; subtracting cancels them and leaves exactly l..r." }, "pitfall": { "init": "Without the leading 0, a range that starts at index 0 needs a special case.", "ans": "prefix[r] − prefix[l] (forgetting the +1) leaves out day r." }, "predict": [{ "at": "q", "var": "sum", "q": "What is the sum of this range?", "why": "prefix[r + 1] − prefix[l]." }], "cost": { "derive": ["Building prefix: n additions, O(n).", "Each question: one subtraction, O(1).", "q questions: O(n + q) in total, against up to O(n × q) adding each range."], "space": "O(n) for the prefix array." }, "quiz": [{ "q": "nums = [2, 4, 1, 3]. What is prefix?", "opts": ["[2, 6, 7, 10]", "[0, 2, 6, 7, 10]", "[0, 2, 4, 1, 3]", "[10, 8, 4, 3]"], "a": 1, "why": "prefix[0] = 0, then running totals." }, { "q": "With that prefix, the sum of nums[1..2] is?", "opts": ["prefix[3] − prefix[1] = 5", "prefix[2] − prefix[1] = 4", "prefix[3] − prefix[0] = 7", "6"], "a": 0, "why": "4 + 1 = 5." }], "cheat": { "use": "Many range-sum questions on data that does not change; subarrays that sum to k (with a hash map of prefixes).", "spot": "Repeated sums over ranges of the same array.", "time": "O(n) to build, O(1) per query.", "space": "O(n)", "mistakes": ["Off-by-one between prefix and nums indexes", "Leaving out the leading 0", "Using it when values keep changing (needs a different structure)"], "related": ["Range sum query", "Subarray sum equals k", "Product of array except self"] }, "module": "arrays" }, { "id": "kadane", "title": "Kadane's algorithm", "analogy": "a running tally of profit. The moment the tally drops below zero, a fresh start beats carrying the debt, so you start counting again from today.", "what": "A one-pass way to find the run of neighbours with the biggest total, even when some numbers are negative.", "need": "Trying every start and end is slow. Kadane's idea decides at each step whether to keep the run going or start again.", "how": ["Walk the list, keeping the best total of a run that ends here.", "At each number, either add it to that run or start a new run with just this number, whichever is bigger.", "A run that has gone negative only drags the next numbers down, so drop it.", "Remember the best run total seen anywhere."], "level": "Intermediate", "needs": ["array-max", "prefix-sum"], "sims": ["kadane"], "goals": ["Track the best run that ends at each position", "Decide when to extend a run or start fresh", "Find the maximum subarray in one pass"], "problem": "Daily profit and loss over a month (some days negative). Which run of days in a row made the most?", "natural": "Try every start and every end and add up each run.", "limit": "That is about n² / 2 runs. Even with prefix sums making each one O(1), the number of runs still grows like n².", "idea": "Walk once. cur is the best total of a run that ends exactly here. At each value you either extend the previous run (cur + x) or start a new run at x, whichever is bigger. A run with a negative total only drags the next value down, so you drop it.", "why": { "ext": "If the run so far is negative, x on its own beats x plus that run.", "best": "The best run overall ends somewhere; best remembers the best cur seen." }, "pitfall": { "init": "Starting best at 0 returns 0 for an all-negative list; the answer should be the largest single value." }, "predict": [{ "at": "loop", "var": "cur", "q": "What will cur be after this number?", "why": "cur = max(x, cur + x)." }], "cost": { "derive": ["Two comparisons per value after the first: 2(n − 1).", "Time O(n), against O(n²) runs to check otherwise.", "Only cur and best are kept: O(1) space."], "space": "O(1)" }, "quiz": [{ "q": "cur = −3 and the next value is 5. New cur?", "opts": ["2", "5", "−3", "8"], "a": 1, "why": "max(5, −3 + 5) = 5: start fresh." }, { "q": "Kadane on [−4, −1, −7] returns?", "opts": ["0", "−1", "−12", "−4"], "a": 1, "why": "The best run is the single value −1." }], "cheat": { "use": "Maximum sum of a run of neighbours; variants for maximum product or circular arrays.", "spot": "Contiguous run, maximize a total, values can be negative.", "time": "O(n)", "space": "O(1)", "mistakes": ["Starting best at 0", "Resetting cur to 0 instead of to x", "Using it when the run need not be contiguous"], "related": ["Maximum subarray", "Maximum product subarray", "Best time to buy and sell once"] }, "module": "arrays" }, { "id": "suffix-sum", "title": "Suffix sums", "what": "A list where each spot holds the total of everything from that spot to the end.", "need": "To ask 'what is the sum of everything to my right?' for every position, adding it up each time costs n steps per question. A suffix list answers each one in a single look.", "how": ["Start at the end with a total of 0", "Walk backwards, adding each value", "Write the running total at each spot", "Now any 'sum to the right' is one look"], "analogy": "counting down the money left in a stack of envelopes from the back. Each envelope gets a sticky note: everything from here to the back adds up to this.", "level": "Intermediate", "needs": ["prefix-sum"], "sims": ["pivot-suffix"], "goals": ["Build a suffix sum list from the back", "Use it to find the balance point", "Compare it with a prefix sum"], "problem": "In [1, 7, 3, 6, 5, 6], find the spot where everything to its left adds up to the same as everything to its right.", "natural": "For each spot, add up the left side and the right side from scratch.", "limit": "That is about n additions per spot: n² in total. For 10,000 values, about 100 million additions.", "idea": "Build the right-side totals once, from the back. Then walk forward with a running left total. Each spot is one comparison.", "why": { "suf": "Each total is the one after it plus this value: one addition per spot.", "cmp": { "found": "The total left of i equals the total right of i: i is the balance point.", "add": "The left and right totals differ, so i is not the balance point." }, "add": "Move this value into the left total before stepping on.", "found": "The first spot where both sides match is the answer." }, "pitfall": { "init": "The suffix list needs n + 1 spots, so the spot after the last one holds 0.", "cmp": "Including nums[i] on either side. The balance point itself counts on neither side." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Balanced: this is the spot", "tags": ["found"] }, { "label": "Not balanced: move on", "tags": ["add"] }], "q": "Do the two sides match here?", "why": "Compare the left total with the total to the right of this spot." }], "cost": { "derive": ["Building the suffix list: one addition per value, n steps.", "The forward walk: at most n comparisons.", "About 2n steps in total: O(n). The suffix list uses n + 1 numbers: O(n) memory."], "space": "O(n)" }, "quiz": [{ "q": "In a suffix sum list, what does the last real spot hold?", "opts": ["0", "The last value", "The total of all values", "The first value"], "a": 1, "why": "From the last spot to the end there is only that one value." }, { "q": "Why build it from the back?", "opts": ["It looks nicer", "Each total needs the total after it", "Python needs it", "To save memory"], "a": 1, "why": "suffix[i] = suffix[i + 1] + nums[i], so i + 1 must be done first." }], "cheat": { "use": "Questions about everything to the right of a spot, for every spot.", "spot": "'Sum after i', 'product except self', 'balance point'.", "time": "O(n)", "space": "O(n)", "mistakes": ["Forgetting the extra 0 at the end", "Counting the middle value on one side", "Rebuilding totals inside the loop"], "related": ["Find pivot index", "Product of array except self", "Trapping rain water"] }, "module": "arrays" }, { "id": "matrix-walk", "title": "Matrix traversal", "what": "Visiting every cell of a grid in a set order, such as row by row or in a spiral.", "need": "Images, game boards and spreadsheets are grids. Many grid puzzles are really about walking the cells in the right order without missing or repeating any.", "how": ["Keep four walls: top, bottom, left, right", "Walk along the top row, then move the top wall down", "Walk down the right side, then move that wall in", "Repeat until the walls cross"], "analogy": "peeling an orange in one long strip, going round and round towards the middle.", "level": "Intermediate", "needs": ["array-max"], "sims": ["spiral"], "goals": ["Walk a grid in a spiral", "Shrink four walls after each side", "Stop cleanly on grids that are not square"], "problem": "Print the 3 × 4 grid 1 to 12 in spiral order: 1 2 3 4 8 12 11 10 9 5 6 7.", "natural": "Walk with a direction and turn right when you hit an edge or a cell you already visited, keeping a grid of visited flags.", "limit": "That needs a second grid of flags, as big as the first, and fiddly turn rules.", "idea": "Keep four walls instead. Each side you walk pulls one wall inwards. When the walls cross, every cell has been visited exactly once.", "why": { "east": "Walk the top row from the left wall to the right wall.", "south": "Walk down the right column, below the top row that was just used.", "west": "Walk the bottom row backwards, but only if a bottom row is still left.", "north": "Walk up the left column, but only if a left column is still left." }, "pitfall": { "west": "Skipping the 'top <= bottom' check repeats a row on grids with one row left.", "north": "Skipping the 'left <= right' check repeats a column on tall grids." }, "predict": [{ "at": "loop", "opts": [{ "label": "Walk another ring", "tags": ["east"] }, { "label": "The walls crossed: done", "tags": ["ret"] }], "q": "Is there anything left inside the walls?", "why": "The loop keeps going while top <= bottom and left <= right." }], "cost": { "derive": ["Each of the r × c cells is added to the output exactly once.", "Walls move at most r + c times.", "Total O(r·c). Apart from the output list, only four numbers: O(1)."], "space": "O(1) besides the output" }, "quiz": [{ "q": "After walking the top row, which wall moves?", "opts": ["left", "right", "top", "bottom"], "a": 2, "why": "That row is done, so the top wall moves down one." }, { "q": "How many times is each cell visited?", "opts": ["Once", "Twice", "Up to four times", "It depends"], "a": 0, "why": "The walls make sure nothing is walked twice." }], "cheat": { "use": "Any fixed order over a grid: spiral, diagonal, rotate, layer by layer.", "spot": "'Spiral order', 'rotate the image', 'walk the border'.", "time": "O(r·c)", "space": "O(1) besides the output", "mistakes": ["Repeating the last row or column", "Mixing up rows and columns", "Assuming the grid is square"], "related": ["Spiral matrix", "Rotate image", "Set matrix zeroes"] }, "module": "arrays" }, { "id": "dutch-flag", "title": "Dutch National Flag algorithm", "what": "Sorting a list that holds only three kinds of values in one pass, by growing three zones.", "need": "Sorting the usual way costs n log n. With only three kinds of value (0, 1, 2 or red, white, blue) one pass and no extra memory is enough.", "how": ["lo marks where the next 0 goes, hi where the next 2 goes", "mid walks through the unknown middle", "A 0 is swapped left, a 2 is swapped right, a 1 stays", "Stop when mid passes hi"], "analogy": "sorting a pile of red, white and blue socks into a drawer: reds go to the left end, blues to the right end, whites stay in the middle.", "level": "Intermediate", "needs": ["two-pointers"], "sims": ["dutch-flag"], "goals": ["Keep three zones and an unknown middle", "Know why mid does not move after a swap with hi", "Sort in one pass with O(1) memory"], "problem": "Sort [2, 0, 2, 1, 1, 0, 1, 2, 0] so all 0s come first, then 1s, then 2s.", "natural": "Count the 0s, 1s and 2s, then write them back. Or call a normal sort.", "limit": "Counting takes two passes. A normal sort costs about n log n compares. Both are fine, but one pass is possible.", "idea": "Grow 0s from the left and 2s from the right. Each step looks at one unknown value and moves it to its zone, so the unknown middle shrinks by one.", "why": { "zero": "A 0 belongs on the left: swap it to lo, then both lo and mid move on.", "one": "A 1 is already in the right zone: just move mid on.", "two": "A 2 belongs on the right: swap it to hi and shrink the 2 zone.", "loop": { "ret": "mid has passed hi: nothing unknown is left, so the colours are sorted.", "*": "mid is still at or before hi: unknown values remain, so look at the one at mid." } }, "pitfall": { "two": "Moving mid after swapping with hi. The value that arrived from hi has not been looked at yet.", "loop": "Using mid < hi instead of mid <= hi leaves one value unchecked." }, "predict": [{ "at": "loop", "opts": [{ "label": "It is a 0: swap left", "tags": ["zero"] }, { "label": "It is a 1: leave it", "tags": ["one"] }, { "label": "It is a 2: swap right", "tags": ["two"] }, { "label": "Nothing unknown: done", "tags": ["ret"] }], "q": "What happens to the value at mid?", "why": "Look at the value under mid." }], "cost": { "derive": ["Every step either moves mid on or moves hi back.", "The unknown middle starts with n values and loses one per step: at most n steps, O(n).", "Only three markers: O(1) memory."], "space": "O(1)" }, "quiz": [{ "q": "After swapping a 2 with hi, why does mid stay?", "opts": ["It is a bug", "The value now at mid has not been checked", "mid always stays", "To save a step"], "a": 1, "why": "The swapped-in value came from the unknown zone." }, { "q": "How many passes over the list does it take?", "opts": ["One", "Two", "Three", "log n"], "a": 0, "why": "mid and hi meet after at most n steps." }], "cheat": { "use": "Three-way partitions: three colours, less / equal / greater than a pivot.", "spot": "Only a few distinct values, one pass, in place.", "time": "O(n)", "space": "O(1)", "mistakes": ["Moving mid after the swap with hi", "Stopping at mid < hi", "Forgetting to move lo"], "related": ["Sort colors", "Partition array", "Three-way quicksort"] }, "module": "arrays" }, { "id": "string-edit", "title": "String manipulation", "what": "Building a new piece of text out of an old one: cutting it up, counting, joining.", "need": "Text in most languages cannot be changed in place. Adding to it piece by piece can copy the whole thing every time, which gets slow.", "how": ["Walk the text with a marker i", "Find where a run of the same letter ends", "Write the letter and the run length as one piece", "Join all the pieces once at the end"], "analogy": "writing down a queue of coloured beads as 'three red, one blue, two green' instead of naming every bead.", "level": "Beginner", "needs": ["array-max"], "sims": ["rle"], "goals": ["Find runs with two markers", "Collect pieces in a list", "Join once at the end"], "problem": "Shrink aaabccdddd to a3b1c2d4.", "natural": "Keep a result string and add to it with + for each run.", "limit": "Each + can copy the whole result so far. For long text that adds up to about n² copying.", "idea": "Collect small pieces in a list and join them once. Two markers, i and j, find each run in a single pass.", "why": { "run": "j moves on while it sees the same letter as at i; the first different letter, or the end, closes the run.", "part": "j - i is the run length: write the letter and that number.", "ret": "One join builds the final text in a single pass." }, "pitfall": { "run": "Forgetting j < len(text) runs off the end of the text.", "part": "Forgetting to move i to j repeats the same run for ever." }, "predict": [{ "at": "run", "opts": [{ "label": "Same letter: the run goes on", "tags": ["run"] }, { "label": "Different letter: the run ends", "tags": ["part"] }], "q": "Does the run carry on?", "why": "Compare the letter under j with the letter under i." }], "cost": { "derive": ["j visits each letter once in total, because i jumps to j after each run.", "The join copies each output letter once.", "O(n) time, O(n) for the pieces."], "space": "O(n)" }, "quiz": [{ "q": "What does compress('zzz') give?", "opts": ["z3", "zzz3", "3z", "z1z1z1"], "a": 0, "why": "One run of z with length 3." }, { "q": "Why join a list instead of adding with +?", "opts": ["It is shorter", "+ can copy the whole text each time", "join sorts it", "+ does not work on text"], "a": 1, "why": "Text cannot change, so each + may build a new copy." }], "cheat": { "use": "Compress, reverse words, clean up or reformat text.", "spot": "Building text in a loop.", "time": "O(n)", "space": "O(n)", "mistakes": ["Adding to a string in a loop", "Not moving i past the run", "Running off the end"], "related": ["String compression", "Reverse words in a string", "Valid palindrome"] }, "module": "arrays" }, { "id": "string-match", "title": "String matching", "what": "Finding every place where a short pattern appears inside a longer text.", "need": "Find in a page, search in an editor and DNA lookups all ask this. The simple way is the place to start, and its weak spot shows why KMP exists.", "how": ["Line the pattern up under the text at position 0", "Compare letters left to right", "If all match, write down the position", "Slide the pattern one place and try again"], "analogy": "sliding a stencil along a line of letters, one place at a time, and checking whether every letter shows through.", "level": "Intermediate", "needs": ["array-max"], "sims": ["naive-match"], "goals": ["Try every starting position", "Stop at the first mismatch", "See how much work repeats"], "problem": "Find every place ababc appears in abababcabababcab.", "natural": "Try every start position and compare the pattern letter by letter.", "limit": "After a long partial match it slides by one and starts again, re-reading text it already checked. Worst case about n × m comparisons.", "idea": "That simple idea is this lesson. Count how often it re-reads the same letters, then see KMP avoid them.", "why": { "shift": "Each start position gets one fresh try.", "cmp": "Compare letter by letter while they match; the first mismatch means the pattern does not start here.", "hit": "All m letters matched: record where this start was." }, "pitfall": { "shift": "The last start is n - m. Going further reads past the end.", "cmp": "Forgetting k < len(pattern) reads past the pattern." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Match: compare the next letter", "tags": ["cmp"] }, { "label": "Whole pattern found", "tags": ["hit"] }, { "label": "Mismatch: slide on", "tags": ["shift", "ret"] }], "q": "What happens after this comparison?", "why": "Look at the two letters lined up." }], "cost": { "derive": ["There are n - m + 1 start positions.", "Each start compares up to m letters.", "Worst case (n - m + 1) × m, about n·m. No extra memory besides the answer."], "space": "O(1)" }, "quiz": [{ "q": "How many start positions are there for a pattern of 5 in a text of 16?", "opts": ["16", "11", "12", "5"], "a": 2, "why": "16 - 5 + 1 = 12." }, { "q": "What makes the simple way slow?", "opts": ["Long texts", "Re-reading text after a long partial match", "Short patterns", "Sorting"], "a": 1, "why": "It throws away what it learned and starts again one place later." }], "cheat": { "use": "Short patterns, short texts, or a quick first version.", "spot": "'Find the first index', 'count occurrences'.", "time": "O(n·m) worst case", "space": "O(1)", "mistakes": ["Looping start positions to n instead of n - m", "Not resetting k", "Off-by-one on the last start"], "related": ["Find the index of the first occurrence", "Repeated substring pattern"] }, "module": "arrays" }, { "id": "kmp", "title": "KMP algorithm", "what": "A way to find a pattern in a text that never re-reads a letter of the text.", "need": "The simple way can re-read the same letters again and again. KMP reads each text letter once, so long texts stay fast.", "how": ["First, study the pattern: for each spot, how much of its start also ends here", "Read the text one letter at a time", "On a mismatch, slide the pattern using that table, not by one", "When all letters match, record the spot"], "analogy": "reading a phone number to someone who mishears. You do not start from the first digit again: you go back to the last part they did get right.", "level": "Advanced", "needs": ["string-match"], "sims": ["kmp"], "naive": "naive-match", "goals": ["Build the table of longest matching start and end", "Fall back with the table on a mismatch", "Read each text letter exactly once"], "problem": "Find every place ababc appears in abababcabababcab, without re-reading the text.", "natural": "Try every start position and compare letter by letter. Watch it in the simple approach.", "limit": "After 'abab' matches and 'c' fails, it slides one place and re-reads letters it already saw. Count the comparisons.", "idea": "When 'abab' matched and the next letter fails, the end 'ab' is also the pattern's start. So keep 2 letters matched and carry on. A small table, built once from the pattern, says how far to fall back.", "why": { "lps": "Each table spot says how many letters at the start of the pattern also end here.", "back": "While the letters differ and k > 0, fall back to the next shorter prefix that also ends here: building the table uses the same fall-back idea as the search.", "fall": "On a mismatch, keep the longest part that still matches and compare again, so the text is never read twice.", "match": "A matching letter extends the current match by one; a mismatch with nothing left to fall back to means this letter is skipped.", "hit": "When k reaches the pattern length, every letter matched: record it, then fall back with the table to catch overlapping matches." }, "pitfall": { "fall": "Moving i back on a mismatch. i never goes back: only k does.", "hit": "Setting k to 0 after a hit misses overlapping matches." }, "predict": [{ "at": "scan", "only": ["fall"], "var": "k", "q": "A mismatch. How many letters still match after the pattern slides?", "why": "k falls back to the table value for the part that matched." }], "cost": { "derive": ["Building the table: k only goes up once per pattern letter, so all its fall-backs add up to at most m.", "Scanning: i reads each of the n text letters once; k's fall-backs add up to at most n.", "O(n + m) time. The table has m numbers: O(m) memory."], "space": "O(m)" }, "quiz": [{ "q": "In KMP, does the text marker ever move back?", "opts": ["Yes, on every mismatch", "No, never", "Only after a match", "Only at the end"], "a": 1, "why": "Only the pattern marker k falls back." }, { "q": "For the pattern abab, what is the table value at the last spot?", "opts": ["0", "1", "2", "4"], "a": 2, "why": "'ab' is both the start and the end of 'abab'." }], "cheat": { "use": "Pattern search in long texts, repeated patterns, streaming text.", "spot": "'Find pattern', 'shortest palindrome', 'repeated substring'.", "time": "O(n + m)", "space": "O(m)", "mistakes": ["Moving i back", "Resetting k to 0 on a mismatch instead of using the table", "Off-by-one in lps[k - 1]"], "related": ["Find the index of the first occurrence", "Shortest palindrome", "Repeated substring pattern"] }, "module": "arrays" }, { "id": "hash-table", "title": "Inside a hash table", "analogy": "a wall of numbered pigeonholes. A small rule turns each ID into a pigeonhole number, so you walk straight to one hole instead of searching the whole wall.", "what": "A set of numbered buckets where each key goes into a bucket worked out from the key itself.", "need": "Searching a list for a key means looking at every item. A hash table looks in one bucket.", "how": ["Turn the key into a bucket number, here key mod the number of buckets.", "To add a key, put it in that bucket.", "To find a key, look only in that bucket.", "Two keys can land in the same bucket. They share it in a short chain."], "level": "Beginner", "needs": ["array-max"], "sims": ["hash-table"], "goals": ["Explain how a hash function picks a bucket", "See what a collision is and how chaining handles it", "Insert, look up and delete by visiting one bucket", "Say when operations stay O(1) and when they do not"], "problem": "You keep a list of student IDs who already handed in homework. A new ID arrives: has it handed in before?", "natural": "Look through the list one ID at a time.", "limit": "With n IDs that is up to n comparisons per question. A school of 5,000 checking 5,000 hand-ins is up to 25 million comparisons.", "idea": "Turn the key itself into a position. A hash function maps each key to a bucket number (here key mod m). To look up a key, you only check its bucket. Two keys with the same bucket collide; they share a short chain.", "why": { "hash": "The hash is computed from the key alone, so inserting and looking up always go to the same bucket.", "scan": { "put": "This key is not in its bucket yet, so it is added. Only one bucket was searched, so the work is the chain length, not the table size.", "*": "This key is already in its bucket, so nothing is added. Only one bucket was searched, so the work is the chain length, not the table size." }, "lhash": "A lookup skips every other bucket. That is the whole trick.", "dhash": "Delete has to find the key first, so it hashes to the same bucket that insert used.", "del": "Only the one chain changes. With chaining, removing a key leaves no hole for later lookups to trip over." }, "pitfall": { "hash": "A poor hash (say, always 0) puts every key in one bucket and lookups become O(n).", "scan": "Real tables grow the number of buckets as they fill, to keep chains short. A fixed small table gets slow.", "del": "In tables without chains (open addressing, like Python's dict) a deleted slot must be marked as deleted, not emptied, or later lookups stop too early." }, "predict": [{ "at": "loop", "var": "b", "q": "Which bucket will this key go to?", "why": "b = key mod m." }], "cost": { "derive": ["Insert, lookup and delete each cost 1 hash + the number of keys in that one bucket.", "With n keys spread over m buckets, a chain has about n / m keys on average (the load factor).", "Tables resize to keep n / m below a constant, so each operation is O(1) on average, when the hash spreads keys evenly.", "In the worst case every key collides into one bucket: O(n). Switch the Cost table to Worst case to see it counted.", "This lesson's table is a teaching model: key mod m with chains, and it never resizes. Python's dict uses open addressing (no chains; it probes other slots) and resizes at about two thirds full. Java's HashMap chains, resizes at 75% full, and turns a long chain into a small tree."], "space": "O(n + m): every key, plus the bucket array." }, "quiz": [{ "q": "Keys 12 and 22 with m = 5. Which is true?", "opts": ["They go to different buckets", "They collide in bucket 2", "They collide in bucket 0", "22 is rejected"], "a": 1, "why": "12 mod 5 = 2 and 22 mod 5 = 2." }, { "q": "What keeps hash table lookups fast as more keys are added?", "opts": ["Sorting the buckets", "Growing the number of buckets so chains stay short", "Using bigger keys", "Nothing, they slow down"], "a": 1, "why": "Resizing keeps the load factor, and so the chain length, bounded." }], "cheat": { "use": "The machinery under Python dict and set and Java HashMap and HashSet.", "spot": "You need 'have I seen this?' or 'what goes with this key?' quickly.", "time": "O(1) average insert and lookup, O(n) worst case.", "space": "O(n)", "mistakes": ["Assuming lookups are always O(1)", "Using mutable lists as keys in Python (not hashable)", "In Java, overriding equals without hashCode"], "related": ["Design a hash map", "Design a hash set", "Two sum"] }, "module": "hashing" }, { "id": "two-sum", "title": "Hash maps: complement lookup", "analogy": "a guest list at a party. For each new guest you ask whether the partner they need has already arrived, and the list answers at once.", "what": "Finding two numbers that add up to a target by remembering the numbers you have already seen.", "need": "Checking every pair is slow. Remembering what you have seen turns each check into one quick lookup.", "how": ["For each number, work out the partner it needs: target minus the number.", "Ask the notebook of seen numbers whether that partner is in it.", "If yes, you have your pair.", "If not, write this number in the notebook and move on."], "level": "Beginner", "needs": ["hash-table"], "sims": ["two-sum"], "naive": "pair-brute", "goals": ["Store values you have seen with their positions", "Look up the partner you need instead of searching for it", "Turn an O(n²) pair search into O(n)"], "problem": "An unsorted list of numbers and a target. Find two positions whose values add up to the target.", "natural": "Try every pair: the first number with every later one, then the second with every later one.", "limit": "n(n − 1)/2 pairs. 10,000 numbers means about 50 million checks.", "idea": "For each number n you need exactly one partner: target − n. Keep a dictionary of numbers seen so far and their positions. Ask whether the partner is in it (one lookup) before storing n.", "why": { "need": "Turning 'find a pair' into 'find this one value' is what makes a lookup possible.", "look": { "found": "The number that completes the pair was seen earlier. A dictionary answers that in about one step, however many numbers it holds.", "store": "The number that would complete the pair has not been seen yet, so remember this one for later." }, "store": "Store after looking, so a number is never paired with itself." }, "pitfall": { "store": "Storing before looking pairs a number with itself when target = 2 × n.", "look": "Searching a list (need in list) instead of a dictionary is O(n) per lookup and brings back O(n²)." }, "predict": [{ "at": "look", "opts": [{ "label": "Found: return the pair", "tags": ["found"] }, { "label": "Not there: store this number and move on", "tags": ["store"] }], "q": "What happens next?", "why": "If the partner was seen earlier, you are done." }], "cost": { "derive": ["One lookup and at most one insert per number: about 2n operations.", "Each is O(1) on average, so O(n) in total.", "Checking every pair is n(n − 1)/2: O(n²).", "The dictionary can grow to n entries: O(n) extra space. That is the trade."], "space": "O(n) for the dictionary." }, "quiz": [{ "q": "target = 9 and the current number is 4. What do you look up?", "opts": ["4", "9", "5", "13"], "a": 2, "why": "9 − 4 = 5." }, { "q": "Why look up before storing?", "opts": ["It is faster", "So a number cannot pair with itself", "Dictionaries require it", "It does not matter"], "a": 1, "why": "With target 8 and the number 4, storing first would find 4 itself." }], "cheat": { "use": "Pairs with a sum or difference, matching items, anything 'find the partner of x'.", "spot": "For each item, you know exactly what value would complete it.", "time": "O(n) average", "space": "O(n)", "mistakes": ["Storing before looking up", "Searching a list instead of a dictionary", "Returning values when positions were asked for"], "related": ["Two sum", "Pairs with a given difference", "Count pairs that sum to k"] }, "module": "hashing" }, { "id": "has-dup", "title": "Hash sets", "analogy": "a cloakroom that refuses a second coat with the same ticket number. Checking the rack for a ticket takes one glance.", "what": "A collection that only remembers whether it has seen something, and answers that in about one step.", "need": "Comparing every item with every other item to spot a repeat takes far too long.", "how": ["Start with an empty set.", "For each item, ask the set: have you seen this?", "If yes, it is a repeat.", "If not, add it to the set and carry on."], "level": "Beginner", "needs": ["hash-table"], "sims": ["has-dup"], "goals": ["Use a set to remember what you have seen", "Stop at the first repeat", "Compare with checking every pair"], "problem": "A list of ticket numbers. Was any ticket used twice?", "natural": "Compare every ticket with every other ticket.", "limit": "That is n(n − 1)/2 comparisons: about 50 million for 10,000 tickets.", "idea": "Walk once and keep a set of tickets seen. Each ticket asks the set 'have you got me?' in about one step. The first yes is a repeat.", "why": { "look": { "found": "x is already in the set: a duplicate. A set lookup takes about one step whatever its size.", "put": "x is not in the set yet, so there is no duplicate so far." }, "put": "Only after checking, add the ticket so later ones can find it." }, "pitfall": { "look": "Using a list for seen makes each check O(n) and the whole thing O(n²)." }, "predict": [{ "at": "look", "opts": [{ "label": "A repeat: return True", "tags": ["found"] }, { "label": "New: add it and move on", "tags": ["put"] }], "q": "What happens next?", "why": "Only a value already in the set is a repeat." }], "cost": { "derive": ["At most one lookup and one insert per value: O(n) average.", "The set holds at most n values: O(n) extra space.", "Sorting first and comparing neighbours is O(n log n) time but O(1) extra space: a real trade-off."], "space": "O(n)" }, "quiz": [{ "q": "Which is the better structure for 'seen' here?", "opts": ["A list", "A set", "A sorted list", "A string"], "a": 1, "why": "Sets answer membership in O(1) on average." }, { "q": "How else could you find a repeat without extra memory?", "opts": ["You cannot", "Sort, then compare neighbours", "Use recursion", "Reverse the list"], "a": 1, "why": "After sorting, equal values sit next to each other." }], "cheat": { "use": "Seen-before checks, removing duplicates, fast membership tests.", "spot": "The question is 'have I met this value already?'.", "time": "O(n) average", "space": "O(n)", "mistakes": ["Using a list for membership", "Forgetting that a set loses order and counts", "Adding before checking"], "related": ["Contains duplicate", "Intersection of two arrays", "Longest consecutive sequence"] }, "module": "hashing" }, { "id": "freq-count", "title": "Frequency counting", "analogy": "a row of tally jars, one per letter. Each letter drops a marble in its jar, and at the end you look for the fullest jar.", "what": "Counting how often each thing appears, with one tally per thing.", "need": "Counting each letter by scanning the whole word again repeats the same reading many times.", "how": ["Start with an empty tally.", "For each character, add one to its tally (starting from 0 if it is new).", "After one pass every count is ready.", "Pick the biggest tally."], "level": "Beginner", "needs": ["hash-table"], "sims": ["freq-count"], "goals": ["Count occurrences with a dictionary in one pass", "Use get with a default", "Read answers off the counts"], "problem": "Which letter appears most often in a word, and how many times?", "natural": "For each letter of the alphabet, walk the whole word and count it.", "limit": "That is 26 passes over the word, and for general values (any word, any number) the 'alphabet' could be as big as the input: O(n²).", "idea": "One pass, one dictionary: for each character, add 1 to its count. get(ch, 0) gives 0 for a character not seen yet.", "why": { "inc": "Reading the old count and writing the new one are both hash operations: about one step each." }, "pitfall": { "inc": "freq[ch] += 1 without a default raises KeyError in Python the first time a character appears." }, "predict": [{ "at": "loop", "var": "count", "q": "What will this character's count be after this step?", "why": "One more than before (or 1 if it is new)." }], "cost": { "derive": ["One lookup and one write per character: O(n).", "The dictionary holds one entry per different character (k ≤ n): O(k) space.", "Finding the largest count afterwards is one pass over k entries."], "space": "O(k) where k is the number of different values." }, "quiz": [{ "q": "After counting 'banana', what is freq['a']?", "opts": ["1", "2", "3", "6"], "a": 2, "why": "b-a-n-a-n-a has three a's." }, { "q": "In Java, which call gives a default of 0 for a missing key?", "opts": ["map.get(k)", "map.getOrDefault(k, 0)", "map.put(k, 0)", "map.contains(k)"], "a": 1, "why": "get returns null for a missing key." }], "cheat": { "use": "Anagrams, most common item, first unique character, majority vote.", "spot": "The answer depends on how many times each value appears.", "time": "O(n)", "space": "O(k)", "mistakes": ["Missing the default for new keys", "Counting with nested loops", "Forgetting ties when picking the top"], "related": ["Valid anagram", "First unique character", "Top k frequent elements"] }, "module": "hashing" }, { "id": "group-anagrams", "title": "Grouping patterns", "what": "Putting items into groups by a key they share, using a dictionary of lists.", "need": "Comparing every item with every other to see if they belong together costs about n² checks. A key makes it one dictionary lookup per item.", "how": ["Work out a key for each item (here: its letters sorted)", "Look the key up in a dictionary", "New key: start an empty group", "Add the item to its key's group"], "analogy": "sorting post into pigeonholes by postcode. You never compare two letters with each other, you just read each postcode once.", "level": "Intermediate", "needs": ["hash-table"], "sims": ["group-words"], "goals": ["Choose a key that equal items share", "Group with a dictionary of lists", "Explain why this beats comparing every pair"], "problem": "Group eat, tea, tan, ate, nat, bat so that words made of the same letters end up together.", "natural": "For each word, check every group so far to see if it is an anagram of that group's first word.", "limit": "With n words that is up to n²/2 anagram checks. For 10,000 words, about 50 million.", "idea": "Words made of the same letters have the same sorted letters. Use that as a dictionary key: each word costs one lookup.", "why": { "key": "Sorting the letters gives every anagram the same key: eat, tea and ate all become aet.", "look": { "new": "No group has this key yet, so start an empty one.", "add": "A group with this key already exists." }, "new": "First word with this key: start an empty group for it.", "add": "Drop the word into its group." }, "pitfall": { "key": "Using the word itself as the key: then no two anagrams ever meet.", "new": "Overwriting an existing group with [] loses the words already in it." }, "predict": [{ "at": "look", "opts": [{ "label": "New key: start a group", "tags": ["new"] }, { "label": "Key seen before: join that group", "tags": ["add"] }], "q": "Has this key been seen before?", "why": "Look at the keys already in the dictionary." }], "cost": { "derive": ["Each of the n words is sorted once: k log k for a word of k letters.", "One dictionary lookup and one append per word: about O(1) each.", "Total O(n · k log k). The dictionary holds every word once: O(n · k)."], "space": "O(n · k)" }, "quiz": [{ "q": "What is the key for 'tan'?", "opts": ["tan", "ant", "nat", "atn"], "a": 1, "why": "Its letters sorted: a, n, t." }, { "q": "Why does a dictionary beat comparing every pair?", "opts": ["It sorts the words", "Each word needs one lookup, not a check against every group", "It uses less memory", "It is the same speed"], "a": 1, "why": "n lookups instead of about n²/2 checks." }], "cheat": { "use": "Group items that share some property: anagrams, same pattern, same shape.", "spot": "'Group', 'bucket', 'same letters', 'same pattern'.", "time": "O(n · k log k)", "space": "O(n · k)", "mistakes": ["A key that two different groups can share", "Forgetting to start an empty list", "Using a list (not hashable) as the key"], "related": ["Group anagrams", "Group shifted strings", "Find duplicate file in system"] }, "module": "hashing" }, { "id": "linear-search", "title": "Linear search", "analogy": "turning over exam papers one by one until you see the name. On a shuffled pile there is no shortcut.", "what": "Looking at each item in turn until you find the one you want.", "need": "It is the simplest search, and the only choice when the items are in no particular order.", "how": ["Start at the first item.", "Is it the one? Then stop.", "If not, move to the next item.", "If you reach the end, it is not there."], "level": "Beginner", "needs": ["array-max"], "sims": ["linear-search"], "goals": ["Search any list by checking items in order", "Tell best, worst and average cases apart", "Know when nothing better is possible"], "problem": "A shuffled stack of exam papers. Find the one with a given name.", "natural": "Turn the papers over one by one until you see the name.", "limit": "This is already the natural approach, and on a shuffled list nothing can do better: any paper you skip could be the one. The limit shows up when you search the same data many times.", "idea": "Check index 0, 1, 2, … and stop at the first match. Best case: the first item (1 check). Worst case: last or missing (n checks). If the data is sorted, binary search can do far better.", "why": { "cmp": { "found": "This item is the target: stop here.", "*": "Not the target. Without order, every unchecked item could still be it, so each must be looked at." }, "none": "Reaching the end means every item was checked: only then is 'not found' certain." }, "pitfall": { "none": "Returning -1 inside the loop on the first mismatch stops the search too early." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Found: return this index", "tags": ["found"] }, { "label": "Move on to the next index", "tags": ["loop", "none"] }], "q": "What happens next?", "why": "It stops only at a match." }], "cost": { "derive": ["Best case: 1 comparison (Ω(1)).", "Worst case: n comparisons (O(n)), when the target is last or missing.", "On average, for a target that is present, about n / 2: still O(n)."], "space": "O(1)" }, "quiz": [{ "q": "Searching 1,000 unsorted items for a value that is not there takes how many comparisons?", "opts": ["1", "10", "500", "1,000"], "a": 3, "why": "Every item must be ruled out." }, { "q": "Where is the mistake: for x in nums: if x == t: return True else: return False", "opts": ["It never returns", "It returns False after the first mismatch", "It is O(n²)", "There is none"], "a": 1, "why": "'Not found' is only known after the loop ends." }], "cheat": { "use": "Unsorted data, tiny lists, or a single search where sorting first would cost more.", "spot": "No order to exploit, or you only search once.", "time": "O(n) worst, O(1) best", "space": "O(1)", "mistakes": ["Returning 'not found' inside the loop", "Sorting just to do one search", "Forgetting that 'x in list' is a linear search"], "related": ["Find the first negative number", "Index of a value", "Count occurrences"] }, "module": "searching" }, { "id": "binary-search", "title": "Binary search", "analogy": "guessing a number between 1 and 100 when someone says higher or lower. Every guess in the middle throws half the numbers away.", "what": "Finding an item in a sorted list by checking the middle and throwing away the half it cannot be in.", "need": "Checking items one by one in a million-item list can take a million checks. Halving takes about 20.", "how": ["Look at the middle item of the part still in play.", "If it is the one, stop.", "If it is too small, the answer can only be to its right, so cross out the left half.", "If it is too big, cross out the right half. Repeat until found or nothing is left."], "level": "Beginner", "needs": ["linear-search"], "sims": ["binary-search"], "naive": "linear-search", "goals": ["Halve a sorted search range with each comparison", "Keep lo, hi and mid correct at every step", "Explain why it needs about log₂ n comparisons"], "problem": "A sorted list of a million prices. Is 4,999 in it, and where?", "natural": "Check from the start, one price at a time.", "limit": "Up to a million comparisons per search. The list is sorted, but linear search ignores that.", "idea": "Look at the middle. If it is too small, the target can only be to the right: throw the whole left half away. Too big: throw the right half away. Every comparison halves what is left, so a million items need at most 20 comparisons.", "tries": [{ "label": "Now look for 40, which is not in the list", "set": { "nums": "2, 5, 8, 12, 16, 23, 38, 56, 72, 91", "target": "40" } }, { "label": "Run it again: find 23", "set": { "nums": "2, 5, 8, 12, 16, 23, 38, 56, 72, 91", "target": "23" } }], "why": { "mid": "The middle splits the remaining range into two halves of (nearly) equal size, so whichever half is dropped, half the work goes.", "lt": { "right": "mid is smaller than the target, and the list is sorted, so every value left of mid is smaller still: none of them can be the target.", "left": "mid is bigger than the target, and the list is sorted, so every value right of mid is bigger still: none of them can be the target." }, "right": "mid itself was checked, so the new range starts just after it.", "left": "mid itself was checked, so the new range ends just before it." }, "pitfall": { "loop": "lo < hi instead of lo ≤ hi misses the target when one candidate is left.", "right": "lo = mid (without + 1) can loop for ever when lo and hi are neighbours.", "mid": "In Java, (lo + hi) / 2 can overflow for huge arrays; lo + (hi − lo) / 2 cannot. Python integers do not overflow." }, "predict": [{ "at": "lt", "opts": [{ "label": "Keep the right half (lo moves)", "tags": ["right"] }, { "label": "Keep the left half (hi moves)", "tags": ["left"] }], "q": "Which half is kept?", "why": "If nums[mid] is smaller than the target, the target is to the right." }, { "at": "loop", "only": ["mid"], "var": "mid", "q": "What will mid be?", "why": "mid = (lo + hi) // 2." }], "cost": { "derive": ["After k comparisons at most n / 2ᵏ candidates are left.", "The search ends when n / 2ᵏ < 1, so k ≈ log₂ n.", "n = 1,000,000 → about 20 comparisons; n = 1,000,000,000 → about 30.", "Only lo, hi and mid are kept: O(1) space."], "space": "O(1) (the recursive version uses O(log n) stack)." }, "quiz": [{ "q": "At most how many comparisons does binary search need for 1,024 sorted items?", "opts": ["10 or 11", "32", "512", "1,024"], "a": 0, "why": "log₂ 1024 = 10, plus one final check." }, { "q": "lo = 4, hi = 9. What is mid?", "opts": ["6", "6.5", "7", "5"], "a": 0, "why": "(4 + 9) // 2 = 6." }, { "q": "Can binary search find a value in [7, 2, 9, 4]?", "opts": ["Yes, always", "Not reliably: the list is not sorted", "Only the first value", "Only if the list is short"], "a": 1, "why": "Halving only works when order tells you which side to keep." }], "cheat": { "use": "Sorted arrays; any yes/no question whose answer flips once (first bad version, smallest capacity that works).", "spot": "Sorted input, or a monotonic condition, and a need for better than O(n).", "time": "O(log n)", "space": "O(1)", "mistakes": ["lo < hi vs lo ≤ hi mix-ups", "lo = mid instead of mid + 1 (infinite loop)", "Using it on unsorted data", "Integer overflow of lo + hi in Java"], "related": ["Search insert position", "First bad version", "Search a rotated sorted array"] }, "module": "searching" }, { "id": "bounds", "title": "Lower bound and upper bound", "analogy": "finding where a group of equal books starts and ends on a sorted shelf, by halving the shelf instead of scanning it.", "what": "Binary search for an edge: where a run of equal values starts, or where it ends.", "need": "In a sorted list with repeats, plain binary search finds some copy, not the first or the last one.", "how": ["Look at the middle of the part still in play.", "Lower bound: if the middle is smaller than the target, the start is to the right; otherwise it is here or to the left.", "Upper bound: the same, but move right while the middle is not bigger than the target.", "When the two ends meet, that spot is the edge."], "level": "Intermediate", "needs": ["binary-search"], "sims": ["lower-bound", "upper-bound"], "goals": ["Find the first position where a value could go", "Handle duplicates with the half-open range [lo, hi)", "Count copies of a value with two searches"], "problem": "A sorted list with repeats: 1, 3, 3, 3, 5, 8, 9. Where does the first 3 start, and where does the run of 3s end?", "natural": "Binary search finds a 3, then walk left and right to find the ends of the run.", "limit": "If the list holds a million 3s, the walk is a million steps: the binary search saved nothing.", "idea": "Search for a boundary instead of a value. Lower bound: the first index whose value is ≥ target. Upper bound: the first index whose value is > target. Keep the answer inside [lo, hi) and never stop early; when lo meets hi, that is the boundary. Upper − lower is how many copies there are.", "why": { "cmp": { "right": "nums[mid] is on the too-small side of the boundary, so the boundary is to the right of mid.", "left": "nums[mid] is past the boundary, so the boundary is at mid or to its left." }, "left": "hi = mid (not mid − 1): mid might be the boundary itself, so it stays in range.", "init": "hi = len(nums), one past the end, because the boundary can be after every value." }, "pitfall": { "left": "hi = mid − 1 can skip the boundary.", "loop": "lo ≤ hi with hi = mid loops for ever." }, "predict": [{ "at": "cmp", "opts": [{ "label": "The boundary is right of mid: lo moves", "tags": ["right"] }, { "label": "mid could be the boundary: hi moves to mid", "tags": ["left"] }], "q": "What happens next?", "why": "Values before the boundary move lo; values at or after it move hi." }], "cost": { "derive": ["The range [lo, hi) halves with each comparison and the loop never stops early.", "Always about log₂ n comparisons, even with a million duplicates.", "Count of a value = upper_bound − lower_bound: two O(log n) searches."], "space": "O(1)" }, "quiz": [{ "q": "nums = [2, 4, 4, 4, 7]. lower_bound(4) and upper_bound(4)?", "opts": ["1 and 3", "1 and 4", "0 and 4", "2 and 3"], "a": 1, "why": "First 4 is at 1; first value > 4 is at 4." }, { "q": "lower_bound(10) on [1, 5, 8]?", "opts": ["-1", "2", "3", "0"], "a": 2, "why": "Every value is < 10, so the boundary is the end, index 3." }], "cheat": { "use": "First and last position of a value, counting copies, insert position, Python bisect_left / bisect_right.", "spot": "Sorted data with duplicates, or 'first index where something becomes true'.", "time": "O(log n)", "space": "O(1)", "mistakes": ["hi = len − 1 (cannot return 'after the end')", "Stopping when nums[mid] == target", "Mixing up < and ≤ between lower and upper bound"], "related": ["First and last position of a value", "Search insert position", "Count of a value in a sorted list"] }, "module": "searching" }, { "id": "bs-answer", "title": "Binary search on answers", "what": "Guessing the answer itself with binary search, and testing each guess.", "need": "Some questions have no sorted list to search, but the answers are in order: if a lorry of size 6 is enough, size 7 is too. Halving the range of answers is far faster than trying each one.", "how": ["Find the smallest and largest possible answer", "Try the middle one", "If it works, the answer is that or smaller", "If not, the answer is bigger; repeat until one is left"], "analogy": "finding the smallest suitcase that fits all your clothes. If the medium one fits, you try smaller. If it does not, you try bigger.", "level": "Advanced", "needs": ["binary-search"], "sims": ["bs-answer"], "goals": ["Spot answers that are in order (too small, then big enough)", "Write a check for one guess", "Halve the range of answers"], "problem": "Parcels of 3, 2, 2, 4, 1, 4 kg must ship in order within 3 days. What is the smallest daily lorry size?", "natural": "Try size 4, then 5, then 6, and so on, until 3 days are enough.", "limit": "The sizes run from 4 up to 16 here. With heavy parcels that could be millions of tries, each costing a full pass over the parcels.", "idea": "Too small sizes come first, big enough ones after. So binary search the sizes: each guess costs one pass, and halves what is left.", "why": { "init": "The lorry must carry the heaviest parcel, and the total is always enough.", "check": { "left": "This capacity ships everything in time, so the answer is this size or smaller.", "right": "This capacity needs too many days, so the answer must be bigger." }, "left": "This size works. The answer is this or smaller.", "right": "This size is too small. The answer is bigger.", "ret": "lo and hi met on the smallest size that works." }, "pitfall": { "left": "Using hi = mid - 1 throws away a size that works.", "init": "Starting lo at 0 or 1 lets a guess be smaller than one parcel." }, "predict": [{ "at": "check", "opts": [{ "label": "Enough: try smaller", "tags": ["left"] }, { "label": "Too small: try bigger", "tags": ["right"] }], "q": "Is this lorry size enough for 3 days?", "why": "Fill the days in order and count them." }], "cost": { "derive": ["The answers run from max to sum: S values.", "Binary search tries about log S of them.", "Each try walks the n parcels once.", "Total O(n log S), with only a few numbers: O(1) memory."], "space": "O(1)" }, "quiz": [{ "q": "Which fact makes binary search on answers possible?", "opts": ["The list is sorted", "If a size works, every bigger size works too", "The answer is even", "There are few parcels"], "a": 1, "why": "Too small comes first, enough comes after: one switch point." }, { "q": "When a guess works, what changes?", "opts": ["lo = mid + 1", "hi = mid", "hi = mid - 1", "Nothing"], "a": 1, "why": "mid might be the answer, so keep it in range." }], "cheat": { "use": "Smallest or largest value that passes a yes/no test that flips once.", "spot": "'Minimum capacity', 'minimum speed', 'maximum distance', 'split into k parts'.", "time": "O(n log S)", "space": "O(1)", "mistakes": ["Wrong low end of the range", "Throwing away mid when it works", "A check that is not in order"], "related": ["Capacity to ship packages within D days", "Koko eating bananas", "Split array largest sum"] }, "module": "searching" }, { "id": "rotated-search", "title": "Rotated array searching", "what": "Binary search on a sorted list that has been cut in two and the halves swapped.", "need": "A rotated list is no longer sorted end to end, so plain binary search breaks. Checking every item is slow; one half is always still sorted, and that is enough.", "how": ["Look at the middle", "One half, left or right, is sorted", "If the target sits inside that sorted half, go there", "Otherwise go to the other half"], "analogy": "a clock face starting at 9: 9, 10, 11, 12, 1, 2. Any stretch you pick either runs in order or contains the jump back to 1.", "level": "Advanced", "needs": ["binary-search"], "sims": ["rotated-search"], "goals": ["Find which half is sorted", "Decide if the target is inside it", "Keep O(log n) on a rotated list"], "problem": "Find 5 in [15, 18, 22, 3, 5, 8, 11, 13].", "natural": "Check every item from the left.", "limit": "That is up to n checks. A million items, a million checks.", "idea": "Cut in the middle. One side has no jump in it, so it is sorted, and a range check tells you if the target is there. Either way, half the list goes.", "why": { "half": { "inl": "nums[lo] ≤ nums[mid], so the left half has no jump: it is the sorted half.", "inr": "nums[lo] > nums[mid], so the jump is in the left half: the right half is the sorted one." }, "inl": { "goleft": "The target lies between the two ends of the sorted left half, so it can only be there.", "goright": "The target is outside the sorted left half's range, so it can only be in the right half." }, "inr": { "goright2": "The target lies between the two ends of the sorted right half, so it can only be there.", "goleft2": "The target is outside the sorted right half's range, so it can only be in the left half." }, "found": "The middle is the target." }, "pitfall": { "half": "Using < instead of <= breaks when lo and mid are the same spot.", "inl": "Checking only one end of the sorted half lets the target slip into the wrong side." }, "predict": [{ "at": "half", "opts": [{ "label": "Left half is sorted", "tags": ["inl"] }, { "label": "Right half is sorted", "tags": ["inr"] }], "q": "Which half is in order?", "why": "Compare the left end with the middle." }], "cost": { "derive": ["Each round throws away half of what is left.", "After about log2 n rounds one item is left.", "O(log n) time with three markers: O(1) memory."], "space": "O(1)" }, "quiz": [{ "q": "In [15, 18, 22, 3, 5], with the middle at 22, which half is sorted?", "opts": ["Left", "Right", "Neither", "Both"], "a": 0, "why": "15 <= 22, so 15, 18, 22 is in order." }, { "q": "How many halves can contain the jump?", "opts": ["Both", "At most one", "Always the left", "Always the right"], "a": 1, "why": "There is only one jump, so the other half is sorted." }], "cheat": { "use": "Search or find the minimum in a sorted list that was rotated.", "spot": "'Rotated sorted array', 'pivot unknown'.", "time": "O(log n)", "space": "O(1)", "mistakes": ["< instead of <= in the sorted-half test", "Checking only one end of the range", "Assuming no rotation"], "related": ["Search in rotated sorted array", "Find minimum in rotated sorted array"] }, "module": "searching" }, { "id": "matrix-search", "title": "Matrix searching", "what": "Finding a value in a grid whose rows and columns are both sorted.", "need": "Checking every cell costs rows × columns. Starting from the right corner, each look rules out a whole row or a whole column.", "how": ["Start at the top-right corner", "Too big: everything below is bigger too, so move left", "Too small: everything to the left is smaller, so move down", "Stop when found or off the grid"], "analogy": "walking down a staircase in the dark with one hand on the rail. Each step either goes left or down, never back.", "level": "Intermediate", "needs": ["binary-search"], "sims": ["matrix-search"], "goals": ["Pick a corner where the two directions disagree", "Drop a row or a column per look", "Explain the rows + columns cost"], "problem": "Find 9 in a 4 × 4 grid where every row and every column is sorted.", "natural": "Look at every cell.", "limit": "16 cells here. A 1,000 × 1,000 grid means a million looks.", "idea": "From the top-right, left is smaller and down is bigger. So one comparison tells you which way to step, and a whole row or column is ruled out.", "why": { "big": { "left": "The corner value is bigger than the target, and everything below it in this column is bigger still: drop the column.", "down": "The corner value is smaller than the target, and everything left of it in this row is smaller still: drop the row." }, "left": "Too big: this whole column below is even bigger. Drop the column.", "down": "Too small: this whole row to the left is even smaller. Drop the row.", "found": "The corner value is the target." }, "pitfall": { "init": "Starting at the top-left: both directions get bigger, so you cannot decide.", "loop": "Forgetting c >= 0 walks off the left edge." }, "predict": [{ "at": "big", "opts": [{ "label": "Too big: step left", "tags": ["left"] }, { "label": "Too small: step down", "tags": ["down"] }], "q": "Which way does the search step?", "why": "Compare the current value with the target." }], "cost": { "derive": ["Each step drops one row or one column.", "There are r rows and c columns to drop.", "At most r + c steps: O(r + c), with two markers: O(1) memory."], "space": "O(1)" }, "quiz": [{ "q": "Why start at the top-right corner?", "opts": ["It is the largest", "Left is smaller and down is bigger", "It is the smallest", "Any corner works"], "a": 1, "why": "The two directions disagree, so one look picks a way." }, { "q": "At most how many steps for a 3 × 5 grid?", "opts": ["15", "8", "5", "3"], "a": 1, "why": "3 rows + 5 columns." }], "cheat": { "use": "Search a grid with sorted rows and sorted columns.", "spot": "'Rows and columns are sorted', 'staircase'.", "time": "O(r + c)", "space": "O(1)", "mistakes": ["Starting at the top-left", "Running off the edges", "Mixing up rows and columns"], "related": ["Search a 2D matrix II", "Count negative numbers in a sorted matrix"] }, "module": "searching" }, { "id": "peak-search", "title": "Peak element searching", "what": "Finding a value that is bigger than both its neighbours, using binary search on an unsorted list.", "need": "Walking from the left finds a peak in up to n steps. Following the uphill slope halves the list each time.", "how": ["Look at the middle and the value after it", "If the next value is bigger, a peak lies to the right", "Otherwise a peak lies at the middle or to the left", "Stop when one spot is left"], "analogy": "hiking in fog. You only see one step ahead, but if the path goes up to the right, there must be a top somewhere that way.", "level": "Advanced", "needs": ["binary-search"], "sims": ["peak-search"], "goals": ["Follow the slope to halve the list", "Explain why a peak must exist uphill", "Find any peak in O(log n)"], "problem": "Find a peak in [1, 3, 4, 7, 5, 2, 6, 8, 3].", "natural": "Walk from the left until the next value is smaller.", "limit": "On a list that keeps rising, that is n steps.", "idea": "If the middle's right neighbour is bigger, walk right and the values must stop rising at some point: that is a peak. So the left half can go.", "why": { "cmp": { "up": "The right neighbour is higher, so going right is uphill: a peak must lie right of mid.", "down": "The right neighbour is not higher, so a peak lies at mid or to its left." }, "up": "The right side is higher, so a peak is to the right of the middle.", "down": "The middle is at least as high as its right neighbour: a peak is here or to the left.", "ret": "One spot is left, and it is a peak." }, "pitfall": { "down": "Using hi = mid - 1 may throw away the peak itself.", "loop": "Using lo <= hi here can loop for ever, because hi = mid keeps the range." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Uphill to the right: go right", "tags": ["up"] }, { "label": "Downhill: keep the left part", "tags": ["down"] }], "q": "Which way is uphill from the middle?", "why": "Compare the middle with the value after it." }], "cost": { "derive": ["Each round keeps half of the range.", "After about log2 n rounds one spot is left.", "O(log n) with two markers: O(1) memory."], "space": "O(1)" }, "quiz": [{ "q": "Middle value 4, next value 7. Where is a peak for sure?", "opts": ["Left of the middle", "Right of the middle", "At the middle", "Nowhere"], "a": 1, "why": "Going right climbs, and the climb must end somewhere." }, { "q": "Does the list need to be sorted?", "opts": ["Yes", "No", "Only the left half", "Only the right half"], "a": 1, "why": "Only neighbours are compared." }], "cheat": { "use": "Any peak, a local minimum, or a turning point in a list.", "spot": "'Peak element', 'mountain array', 'bigger than neighbours'.", "time": "O(log n)", "space": "O(1)", "mistakes": ["hi = mid - 1", "Comparing with mid - 1 and going out of range", "Thinking it finds the highest peak"], "related": ["Find peak element", "Peak index in a mountain array"] }, "module": "searching" }, { "id": "bubble-sort", "title": "Bubble sort", "analogy": "bubbles in a glass: on each pass the biggest value rises to the top by swapping with its neighbour, one step at a time.", "what": "Sorting by comparing neighbours and swapping them when they are in the wrong order.", "need": "It shows the simplest idea of sorting, and why simple sorts get slow.", "how": ["Walk along the list comparing each pair of neighbours.", "If the left one is bigger, swap them.", "After one walk, the biggest item has bubbled to the end.", "Repeat on the rest. Stop early if a walk makes no swaps."], "level": "Beginner", "needs": ["array-max"], "sims": ["bubble-sort"], "goals": ["Sort by swapping out-of-order neighbours", "See the largest value settle at the end each pass", "Stop early when a pass makes no swap"], "problem": "Line up cards from smallest to largest, but you may only ever swap two cards that sit next to each other.", "natural": "Walk along the row; whenever two neighbours are in the wrong order, swap them. Repeat until a walk makes no swap.", "limit": "Each pass fixes just one more card at the end. A reversed row needs n − 1 passes of up to n − 1 comparisons: about n² / 2 comparisons and as many swaps.", "idea": "That is bubble sort. It is simple and correct, and the early stop makes it fast on a list that is already sorted, but the n² growth makes it a teaching tool rather than a tool for big data.", "why": { "cmp": { "swap": "The left value is bigger than its right neighbour, so they are out of order: swap them. Only neighbours move, so a small value at the end moves left one place per pass.", "*": "This pair is already in order, so nothing moves." }, "early": { "stop": "No swap in a whole pass means every neighbour pair is in order: the list is sorted, so stop early.", "*": "At least one swap happened in this pass, so the list may not be sorted yet." }, "pass": "After each pass the largest remaining value has bubbled to the end, so the next pass can stop one sooner." }, "pitfall": { "loop": "Looping i up to end + 1 reads past the last pair.", "early": "Without the swapped flag, a sorted list still costs n² / 2 comparisons." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Swap them", "tags": ["swap"] }, { "label": "Leave them and move on", "tags": ["loop", "early"] }], "q": "What happens to this pair?", "why": "Only a pair in the wrong order is swapped." }], "cost": { "derive": ["Pass k compares n − k pairs: (n − 1) + (n − 2) + … + 1 = n(n − 1)/2 comparisons in the worst case. O(n²).", "On a sorted list the first pass makes no swap and it stops: n − 1 comparisons, Ω(n).", "Swaps happen in place: O(1) extra space."], "space": "O(1)" }, "quiz": [{ "q": "After the first pass of bubble sort, which value is certainly in its final place?", "opts": ["The smallest", "The largest", "The middle one", "None"], "a": 1, "why": "The largest value is carried all the way to the end." }, { "q": "Bubble sort on [1, 2, 3, 4, 5] with the early stop makes how many comparisons?", "opts": ["4", "10", "25", "0"], "a": 0, "why": "One pass of 4 comparisons with no swap, then it stops." }], "cheat": { "use": "Teaching, tiny lists, or nearly sorted data where the early stop kicks in.", "spot": "Only neighbour swaps allowed.", "time": "O(n²) worst and average, O(n) best with the early stop.", "space": "O(1); stable.", "mistakes": ["No early stop", "Not shrinking the range after each pass", "Comparing with ≥ and breaking stability"], "related": ["Sort colours", "Minimum adjacent swaps", "Check if a list is sorted"] }, "module": "sorting" }, { "id": "selection-sort", "title": "Selection sort", "analogy": "choosing a team line-up: look over everyone left, call out the shortest, put them next in line, repeat.", "what": "Sorting by finding the smallest item left and putting it next in line.", "need": "It makes the fewest swaps of the simple sorts, which helps when moving items is expensive.", "how": ["Look through everything not yet sorted for the smallest item.", "Swap it into the next place in line.", "The sorted part grows by one.", "Repeat until everything is in place."], "level": "Beginner", "needs": ["array-max"], "sims": ["selection-sort"], "goals": ["Sort by repeatedly picking the smallest remaining value", "See why it always does n(n − 1)/2 comparisons", "Know its one strength: few swaps"], "problem": "Pick players for a line, shortest first: each time, scan everyone left and call out the shortest.", "natural": "That is selection sort: find the smallest of the unsorted part and swap it to the front of that part.", "limit": "Finding the smallest means scanning everything left, every time, even if the list is already sorted: n(n − 1)/2 comparisons always.", "idea": "Its comparisons are fixed at O(n²), but it makes at most n − 1 swaps. When moving data is far more expensive than comparing it, that can matter.", "why": { "cmp": { "set": "This value is smaller than the smallest found so far: remember its position.", "*": "Not smaller than the smallest found so far. Every remaining value must still be checked: the smallest could be anywhere." }, "swap": "One swap per position puts the smallest remaining value in place for good." }, "pitfall": { "swap": "Swapping inside the inner loop every time a smaller value is found turns it into a slower, swap-heavy sort." }, "predict": [{ "at": "cmp", "opts": [{ "label": "A new smallest: remember this index", "tags": ["set"] }, { "label": "Not smaller: keep scanning", "tags": ["loop", "swap"] }], "q": "What happens next?", "why": "m moves only to a strictly smaller value." }], "cost": { "derive": ["Position i scans n − i − 1 values: total n(n − 1)/2 comparisons, in every case. Θ(n²).", "Exactly n − 1 swaps (some may swap a value with itself).", "In place: O(1) extra space."], "space": "O(1); not stable." }, "quiz": [{ "q": "Is selection sort faster on an already sorted list?", "opts": ["Yes, it stops early", "No, it still scans the whole unsorted part each time", "Only in Java", "It sorts in O(1)"], "a": 1, "why": "It cannot know the rest is sorted without looking." }, { "q": "How many swaps does selection sort make on 10 values, at most?", "opts": ["9", "45", "100", "10"], "a": 0, "why": "One per position except the last." }], "cheat": { "use": "When writes are expensive and n is small.", "spot": "'Pick the best remaining one each time.'", "time": "Θ(n²) comparisons in every case.", "space": "O(1); not stable.", "mistakes": ["Swapping inside the inner loop", "Thinking it adapts to sorted input", "Off-by-one on the outer loop"], "related": ["Kth smallest value", "Minimum swaps to sort"] }, "module": "sorting" }, { "id": "insertion-sort", "title": "Insertion sort", "analogy": "sorting cards in your hand. Each new card slides left past the bigger ones until it finds its place.", "what": "Sorting the way you sort playing cards in your hand: pick one up and slide it into place.", "need": "It is very fast when the list is almost sorted already, and it sorts in place.", "how": ["Everything to the left of the current card is already sorted.", "Lift the current card out.", "Slide bigger cards one place right to make a gap.", "Drop the card into the gap, and move on to the next card."], "level": "Beginner", "needs": ["array-edit"], "sims": ["insertion-sort"], "goals": ["Grow a sorted part on the left", "Shift values to open a gap for the key", "See why it is fast on nearly sorted lists"], "problem": "Sort a hand of playing cards as you pick them up one at a time.", "natural": "Take each new card and slide it left past bigger cards until it fits. That is insertion sort.", "limit": "On a reversed list every card slides all the way left: n(n − 1)/2 comparisons and shifts.", "idea": "Keep everything left of i sorted. Lift out nums[i] (the key), shift bigger values one place right, and drop the key into the gap. On a nearly sorted list each key moves only a little, so it runs close to O(n).", "why": { "key": "Saving the key first frees its slot, so the shifts can overwrite it.", "cmp": { "shift": "The value at j is bigger than the key, so it moves one place right to make room.", "place": "The value at j is not bigger than the key, or nothing is left: the left part is sorted, so the key belongs right after it." }, "shift": "Shifting right (not swapping) costs one write per step." }, "pitfall": { "cmp": "Checking nums[j] > key before j ≥ 0 reads nums[-1], which Python allows and silently gets wrong." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Shift this value right", "tags": ["shift"] }, { "label": "Drop the key into the gap", "tags": ["place"] }], "q": "What happens next?", "why": "Bigger values shift; the first smaller-or-equal value (or the start) stops it." }], "cost": { "derive": ["Worst case (reversed): key i compares with all i values before it: n(n − 1)/2. O(n²).", "Best case (sorted): one comparison per key: n − 1. Ω(n).", "Each shift is one write; it sorts in place: O(1) space."], "space": "O(1); stable." }, "quiz": [{ "q": "Insertion sort on an already sorted list of 100 values makes how many comparisons?", "opts": ["99", "4,950", "100", "0"], "a": 0, "why": "Each key is compared once with its left neighbour." }, { "q": "Why save key = nums[i] before shifting?", "opts": ["For speed", "Because the first shift overwrites nums[i]", "Java needs it", "It is not needed"], "a": 1, "why": "nums[i] is the first slot a shift writes into." }], "cheat": { "use": "Small or nearly sorted data; the small-piece step inside real library sorts (Python's Timsort uses it).", "spot": "Data arrives one item at a time, or is almost in order.", "time": "O(n²) worst, O(n) best.", "space": "O(1); stable.", "mistakes": ["Wrong order of the j ≥ 0 check", "Swapping instead of shifting", "Starting i at 0"], "related": ["Insert into a sorted list", "Sort a nearly sorted array"] }, "module": "sorting" }, { "id": "quick-sort", "title": "Quick sort", "analogy": "a teacher who picks one student's height as the pivot and sends shorter students left and taller ones right, then repeats inside each group.", "what": "Sorting by picking one item, the pivot, and splitting the rest into smaller and bigger around it.", "need": "It is one of the fastest sorts in practice and needs little extra memory.", "how": ["Pick a pivot.", "Move every smaller item to its left and every bigger item to its right.", "The pivot is now in its final place.", "Sort the left side and the right side the same way."], "level": "Intermediate", "needs": ["merge-sort", "two-pointers"], "sims": ["quick-sort"], "naive": "insertion-sort", "goals": ["Partition around a pivot in place", "Recurse on the two sides", "Explain the average O(n log n) and the O(n²) worst case"], "problem": "Sort a big list fast, without the extra memory merge sort needs.", "natural": "Insertion sort is in place, but O(n²) on shuffled data.", "limit": "For 100,000 shuffled values insertion sort makes billions of comparisons.", "idea": "Pick a pivot. In one pass, move every smaller value to the left part; then put the pivot right after them. The pivot is now in its final place, with smaller values left and bigger right. Sort the two sides the same way. Nothing needs to be merged afterwards.", "why": { "pivot": "Any value can be the pivot; this version uses the last one.", "cmp": { "swap": "This value is smaller than the pivot, so it joins the left part, which grows by one.", "*": "This value is not smaller than the pivot, so it stays on the right side." }, "place": "Everything before i is smaller and everything from i on is not, so index i is exactly where the pivot belongs." }, "pitfall": { "pivot": "Always picking the last value makes sorted input the worst case: n levels deep and n² comparisons. Random pivots avoid that in practice.", "left": "Recursing on lo..i instead of lo..i − 1 includes the pivot again and can loop for ever." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Swap it into the small side", "tags": ["swap"] }, { "label": "Leave it on the big side", "tags": ["loop", "place"] }], "q": "What happens to this value?", "why": "Only values smaller than the pivot join the left part." }], "cost": { "derive": ["Partitioning a range of size m makes m − 1 comparisons.", "If pivots split ranges roughly in half, there are about log₂ n levels of about n comparisons: O(n log n) on average.", "If every pivot is the smallest or largest (sorted input here), the levels go n, n − 1, …: n(n − 1)/2. O(n²).", "In place, plus the call stack: O(log n) on average, O(n) in the worst case."], "space": "O(log n) average stack; not stable." }, "quiz": [{ "q": "After one partition, what is guaranteed?", "opts": ["The list is sorted", "The pivot is in its final position", "The left side is sorted", "Nothing"], "a": 1, "why": "Everything smaller is left of it and the rest right." }, { "q": "Which input makes this last-element-pivot version slowest?", "opts": ["A shuffled list", "An already sorted list", "A list of two values", "Random numbers"], "a": 1, "why": "Each partition splits off just the pivot." }], "cheat": { "use": "General in-place sorting; quickselect for the k-th smallest value.", "spot": "You need fast average sorting without O(n) extra memory.", "time": "O(n log n) average, O(n²) worst.", "space": "O(log n) average stack; not stable.", "mistakes": ["Bad pivot choice on sorted data", "Including the pivot in a recursive call", "Wrong bounds in the partition loop"], "related": ["Kth largest element", "Sort colours", "Partition around a value"] }, "module": "sorting" }, { "id": "heap-sort", "title": "Heap sort", "what": "Sorting by first arranging the list as a heap, a tree where every parent is bigger than its children, then taking the biggest out again and again.", "need": "Selection sort finds the biggest by scanning everything each time: n² work. A heap hands over the biggest in about log n steps, inside the same list, with no extra memory.", "how": ["Turn the list into a heap, fixing parents from the bottom up", "The biggest value is now at the top", "Swap it to the end and shrink the heap by one", "Sink the new top down to its place and repeat"], "analogy": "a sports knockout table. The champion is at the top. Take the champion away, and the next best rises up by winning a few matches, not by replaying the whole season.", "level": "Advanced", "needs": ["selection-sort"], "sims": ["heap-sort"], "goals": ["See a list as a tree: children of i are 2i + 1 and 2i + 2", "Sink a value down to its place", "Sort in place in O(n log n)"], "problem": "Sort [4, 10, 3, 5, 1, 8, 7] without a second list.", "natural": "Selection sort: scan for the biggest, move it to the end, repeat.", "limit": "Each scan reads everything left: about n²/2 comparisons. For 100,000 values, about 5 billion.", "idea": "Keep the unsorted part as a heap. Its biggest value is always at the top, and fixing the heap after a removal only walks one path down the tree: about log n steps.", "why": { "build": "Fix each parent, from the last parent up to the root, so the whole list becomes a heap.", "cmpl": "Is the left child bigger than the biggest so far? If so, it becomes the biggest.", "cmpr": "Is the right child bigger still? If so, it becomes the biggest.", "swap": "The parent is smaller than a child: swap them, and keep sinking.", "stop": "The parent is bigger than both children: it has found its place.", "extract": "The top is the biggest left. Swap it to the end, where it stays for good." }, "pitfall": { "build": "Starting the build at the root instead of the last parent leaves the heap broken.", "extract": "Sinking inside the whole list instead of the shrinking heap pulls sorted values back in." }, "predict": [{ "at": "cmpr", "opts": [{ "label": "A child is bigger: swap down", "tags": ["swap"] }, { "label": "The parent wins: stop", "tags": ["stop"] }], "q": "Does the parent sink further?", "why": "Compare the parent with its bigger child." }], "cost": { "derive": ["Building the heap: about n steps in total, because most parents sit near the bottom.", "Each of the n removals sinks one value down at most log2 n levels.", "Total O(n log n). Everything stays inside the list: O(1) memory."], "space": "O(1)" }, "quiz": [{ "q": "In a list heap, where are the children of spot 2?", "opts": ["3 and 4", "4 and 5", "5 and 6", "1 and 3"], "a": 2, "why": "2 × 2 + 1 = 5 and 2 × 2 + 2 = 6." }, { "q": "Where does the biggest value go after each removal?", "opts": ["To the front", "To the end of the heap part", "Into a new list", "Nowhere"], "a": 1, "why": "The sorted part grows from the back." }], "cheat": { "use": "Guaranteed n log n sorting with no extra memory.", "spot": "'In place', 'worst case n log n', 'top k'.", "time": "O(n log n)", "space": "O(1)", "mistakes": ["Building from the root down", "Sinking past the heap's end", "Thinking it is stable"], "related": ["Sort an array", "Kth largest element in an array"] }, "module": "sorting" }, { "id": "counting-sort", "title": "Counting sort", "what": "Sorting small whole numbers by counting how many of each there are, then writing them out in order.", "need": "Comparison sorts cannot beat about n log n. When the values come from a small range, like digits 0 to 9, counting needs no comparisons at all.", "how": ["Make one counter for each possible value", "Walk the list and add one to each value's counter", "Walk the counters from smallest to largest", "Write each value out as many times as it was counted"], "analogy": "a teacher sorting test marks out of 10 with a tally chart. Tick each mark once, then read the chart from 0 to 10.", "level": "Intermediate", "needs": ["freq-count"], "sims": ["counting-sort"], "goals": ["Tally values into counters", "Rebuild the sorted list from the counters", "Know when the range is small enough"], "problem": "Sort [3, 1, 4, 1, 5, 9, 2, 6, 5, 3], where every value is a digit.", "natural": "Use a comparison sort such as merge sort.", "limit": "That takes about n log n comparisons, and no comparison sort can do better.", "idea": "With only 10 possible values, count them. One pass to count, one pass over the 10 counters to write out: no comparisons.", "why": { "tally": "Each value adds one to its own counter.", "scan": "Visit the possible values from smallest to largest.", "emit": "Write this value out once for every time it was counted." }, "pitfall": { "init": "The counters must cover every possible value, or a big value crashes the program.", "scan": "Using it for huge ranges: a million possible values means a million counters." }, "predict": [{ "at": "emit", "opts": [{ "label": "Another copy of this value", "tags": ["emit"] }, { "label": "Move to the next value", "tags": ["scan", "ret"] }], "q": "What comes next in the output?", "why": "Check how many of this value were counted." }], "cost": { "derive": ["Counting: one step per value, n steps.", "Writing out: visit k counters and write n values.", "O(n + k) time. The counters and the output use O(n + k) memory."], "space": "O(n + k)" }, "quiz": [{ "q": "Values 0 to 9, a million of them. Roughly how much work?", "opts": ["A million plus 10 steps", "A million squared", "A million × 20", "10 steps"], "a": 0, "why": "O(n + k) with k = 10." }, { "q": "When is counting sort a bad idea?", "opts": ["Small range", "Huge range of values", "Many repeats", "Digits only"], "a": 1, "why": "It needs one counter per possible value." }], "cheat": { "use": "Whole numbers from a small known range.", "spot": "'Values from 0 to k', 'ages', 'grades', 'letters'.", "time": "O(n + k)", "space": "O(n + k)", "mistakes": ["Too few counters", "Using it on a huge range", "Forgetting negative values"], "related": ["Sort colors", "Relative sort array", "H-index"] }, "module": "sorting" }, { "id": "radix-sort", "title": "Radix sort", "what": "Sorting numbers one digit at a time, starting from the last digit, using ten buckets.", "need": "Counting sort needs a counter for every possible value. Radix sort only ever needs ten buckets, even for numbers in the millions.", "how": ["Drop every number into a bucket by its ones digit", "Collect the buckets in order, 0 to 9", "Repeat with the tens digit, then the hundreds", "After the last digit, the list is sorted"], "analogy": "sorting post by postcode: first into piles by the last character, then gather and re-sort by the one before it. Each round keeps the order from the round before.", "level": "Advanced", "needs": ["counting-sort"], "sims": ["radix-sort"], "goals": ["Sort by one digit with buckets", "Keep earlier order inside a bucket", "Count the passes from the digits"], "problem": "Sort [170, 45, 75, 90, 802, 24, 2, 66].", "natural": "Counting sort with one counter per value.", "limit": "The values go up to 802, so that needs 803 counters for 8 numbers. With values up to a billion it is hopeless.", "idea": "Sort by the ones digit, then the tens, then the hundreds. Buckets keep the earlier order, so ties on this digit are already sorted by the digits after it.", "why": { "pass": "One pass for each digit of the biggest number.", "drop": "This number goes into the bucket of its current digit, behind the ones already there.", "collect": "Gather buckets 0 to 9 in order. Inside a bucket, the old order is kept." }, "pitfall": { "drop": "Putting a number at the front of its bucket breaks the order earlier passes built.", "pass": "Starting from the first digit instead of the last needs a different, harder method." }, "predict": [{ "at": "pass", "opts": [{ "label": "Another digit to sort by", "tags": ["drop"] }, { "label": "No digits left: done", "tags": ["ret"] }], "q": "Does the biggest number have a digit at this place?", "why": "Compare the place value with the biggest number." }], "cost": { "derive": ["d passes, one per digit of the biggest value.", "Each pass drops n numbers and collects 10 buckets: n + 10 steps.", "O(d·(n + 10)). The buckets hold n numbers: O(n) memory."], "space": "O(n)" }, "quiz": [{ "q": "How many passes for numbers up to 802?", "opts": ["1", "2", "3", "802"], "a": 2, "why": "802 has three digits." }, { "q": "Why must each bucket keep its order?", "opts": ["Speed", "So earlier passes are not undone", "Memory", "It does not matter"], "a": 1, "why": "Ties on this digit stay sorted by the digits already done." }], "cheat": { "use": "Many whole numbers, or fixed-length keys such as dates or IDs.", "spot": "'Sort integers in linear time', 'maximum gap'.", "time": "O(d·(n + 10))", "space": "O(n)", "mistakes": ["Starting with the first digit", "Adding to the front of a bucket", "Negative numbers"], "related": ["Maximum gap", "Sort an array"] }, "module": "sorting" }, { "id": "bucket-sort", "title": "Bucket sort", "what": "Spreading values into a few ranges (buckets), sorting each small bucket, then joining them.", "need": "When values are spread fairly evenly, each bucket gets only a handful, and sorting a handful is cheap. The whole sort can be close to one pass.", "how": ["Make buckets for ranges: 0 to 19, 20 to 39, and so on", "Drop each value into its range's bucket", "Keep each bucket in order as values arrive", "Join the buckets from lowest to highest"], "analogy": "sorting exam papers by first dropping them into trays A to E by surname, then tidying each small tray.", "level": "Intermediate", "needs": ["insertion-sort"], "sims": ["bucket-sort"], "goals": ["Map a value to its bucket", "Sort small buckets with insertion", "See when buckets get unbalanced"], "problem": "Sort [42, 32, 33, 52, 37, 47, 51, 5, 88, 71], all from 0 to 99.", "natural": "Insertion sort on the whole list.", "limit": "Each new value can shift past everything before it: about n²/2 moves.", "idea": "Five buckets of width 20. A value only shifts past the few others in its bucket. Joining the buckets in order gives the sorted list.", "why": { "drop": "value // 20 picks the bucket: 0 to 19 go to bucket 0, 20 to 39 to bucket 1, and so on.", "cmp": { "shift": "The value before it in the bucket is bigger, so make room.", "place": "Nothing bigger comes before it in the bucket: this is its spot." }, "shift": "Make room by moving the bigger value one place right.", "place": "The value has found its place in the bucket.", "collect": "Every value in bucket 0 is smaller than every value in bucket 1, so joining in order sorts the list." }, "pitfall": { "drop": "A range that does not fit the values sends everything into one bucket: back to n².", "collect": "Joining buckets out of order breaks the sort." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Bigger: shift it right", "tags": ["shift"] }, { "label": "Not bigger: place it here", "tags": ["place"] }], "q": "Is the value to the left bigger?", "why": "Compare the two values inside the bucket." }], "cost": { "derive": ["Dropping: one step per value, n steps.", "If values are spread evenly, each bucket holds about n / k values, and sorting it is cheap.", "Joining visits k buckets and n values: about O(n + k). If they all land in one bucket, it falls back to O(n²)."], "space": "O(n + k)" }, "quiz": [{ "q": "Which bucket does 88 go into, with width 20?", "opts": ["0", "3", "4", "8"], "a": 2, "why": "88 // 20 = 4." }, { "q": "When is bucket sort slow?", "opts": ["Values spread evenly", "Most values in one bucket", "Few values", "Many buckets"], "a": 1, "why": "One full bucket means a slow sort of almost everything." }], "cheat": { "use": "Values spread evenly over a known range, such as scores or random decimals.", "spot": "'Uniformly distributed', 'top k frequent', 'maximum gap'.", "time": "O(n + k) when spread out, O(n²) worst", "space": "O(n + k)", "mistakes": ["Bad bucket width", "Forgetting to sort inside buckets", "Joining out of order"], "related": ["Top k frequent elements", "Maximum gap", "Sort characters by frequency"] }, "module": "sorting" }, { "id": "stable-sort", "title": "Stable and unstable sorting", "what": "A stable sort keeps items with equal keys in the order they arrived. An unstable one may swap them.", "need": "Sort orders by date, then by customer: if the second sort is not stable, the dates inside each customer get scrambled. Stability lets sorts build on each other.", "how": ["Give each card a number (the key) and a letter (the arrival order)", "Sort by the number only", "Look at cards with the same number", "Stable: their letters stay in order; unstable: they may not"], "analogy": "a queue at a bank sorted by ticket type. A stable sort keeps people with the same type in the order they arrived; an unstable one lets someone jump the queue.", "level": "Intermediate", "needs": ["selection-sort", "insertion-sort"], "sims": ["cards-insertion", "cards-selection"], "goals": ["Spot equal keys that changed order", "Explain why a long-distance swap breaks stability", "Name stable and unstable sorts"], "problem": "Sort cards 5a, 2b, 5c, 1d, 2e by number. Do 5a and 5c stay in that order?", "natural": "Any sort gives sorted numbers, so it should not matter which.", "limit": "Selection sort swaps 5a far to the back in one jump, past 5c. The numbers are sorted, but the letters show the arrival order was lost.", "idea": "Insertion sort only shifts a card past cards that are strictly bigger, so equal cards never cross. Switch between the two versions and compare the letters.", "why": { "cmp": { "shift": "The card before has a bigger number, so it moves right. Only the number is compared; the letter just remembers the arrival order.", "place": "The card before has a smaller or equal number, so the card stops here, behind any equal card.", "min": "This card's number is smaller than the smallest so far: remember it. Only the number is compared.", "*": "Not smaller than the smallest so far. Only the number is compared; the letter just remembers the arrival order." }, "swap": "Selection's long jump can carry a card past an equal one: that is what breaks stability.", "shift": "Insertion only moves strictly bigger cards, so equal cards never pass each other.", "place": "The card stops behind any equal card, keeping their order." }, "pitfall": { "cmp": "Using >= instead of > in insertion sort makes it unstable.", "swap": "Thinking sorted numbers mean nothing changed: check the letters." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Bigger: shift it right", "tags": ["shift"] }, { "label": "Not bigger: place the card", "tags": ["place"] }, { "label": "New smallest found", "tags": ["min"] }, { "label": "Keep looking or swap", "tags": ["cmp", "swap"] }], "q": "What does this comparison lead to?", "why": "Compare the two numbers only, not the letters." }], "cost": { "derive": ["Both sorts compare up to about n²/2 pairs of cards: O(n²).", "Both work inside the list: O(1) extra memory.", "Stability costs nothing here; it only depends on how cards move."], "space": "O(1)" }, "quiz": [{ "q": "After a stable sort of 5a, 2b, 5c, which 5 comes first?", "opts": ["5a", "5c", "Either", "Neither"], "a": 0, "why": "Stable keeps the arrival order of equal keys." }, { "q": "Which of these is unstable?", "opts": ["Insertion sort", "Merge sort", "Selection sort", "Counting sort"], "a": 2, "why": "Its long-distance swap can jump past an equal key." }], "cheat": { "use": "Sorting by several keys one after another, or keeping input order for ties.", "spot": "'Sort by X, then by Y', 'keep the original order for ties'.", "time": "Depends on the sort", "space": "Depends on the sort", "mistakes": ["Assuming every sort is stable", ">= in insertion sort", "Sorting by keys in the wrong order"], "related": ["Sort characters by frequency", "Reorder data in log files"] }, "module": "sorting" }, { "id": "in-place-sort", "title": "In-place sorting", "what": "Sorting a list inside itself, using only a few extra variables instead of a second list.", "need": "With a billion values, a second list doubles the memory you need. An in-place sort works inside the space you already have.", "how": ["Keep all values inside the one list", "Move them only by swapping two spots", "Track positions with a few markers", "Extra memory stays the same however long the list is"], "analogy": "tidying a bookshelf by swapping books around on the shelf, instead of taking them all down onto the floor first.", "level": "Intermediate", "needs": ["selection-sort"], "sims": ["heap-sort"], "naive": "counting-sort", "goals": ["Tell in-place from not in-place", "Count the extra memory a sort uses", "Know which common sorts are in place"], "problem": "Sort a huge list when there is no room for a second copy.", "natural": "Build the answer in a new list. Counting sort does that: watch it fill count and out in the natural approach.", "limit": "count and out together are as big as the input plus the range: O(n + k) extra memory.", "idea": "Heap sort keeps the heap and the sorted part inside the one list, and only swaps. Its extra memory is a few numbers, whatever n is.", "why": { "swap": "A swap moves two values without needing any new list.", "extract": "The sorted part grows at the back of the same list.", "build": "The heap is the list itself, read as a tree: no new structure." }, "pitfall": { "extract": "Calling sorted(a) inside creates a new list: that is not in place.", "build": "Recursion depth counts as memory too: quick sort uses about log n of it." }, "predict": [{ "at": "cmpr", "opts": [{ "label": "Swap inside the list", "tags": ["swap"] }, { "label": "Stop: nothing moves", "tags": ["stop"] }], "q": "Does this step need to move anything?", "why": "Only a swap inside the list ever moves values." }], "cost": { "derive": ["Heap sort: O(n log n) time.", "Extra memory: the markers i, big and end only: O(1).", "Compare counting sort: O(n + k) extra for count and out."], "space": "O(1)" }, "quiz": [{ "q": "Which sort is in place?", "opts": ["Merge sort", "Counting sort", "Heap sort", "Radix sort"], "a": 2, "why": "It only swaps inside the list." }, { "q": "Does in place mean faster?", "opts": ["Always", "No, it is about memory", "Only for small lists", "Only for numbers"], "a": 1, "why": "In place is about extra memory, not time." }], "cheat": { "use": "Huge data, tight memory, embedded devices.", "spot": "'O(1) extra space', 'modify the array in place'.", "time": "Depends on the sort", "space": "O(1)", "mistakes": ["Calling sorted() and calling it in place", "Forgetting recursion memory", "Confusing in place with stable"], "related": ["Sort colors", "Move zeroes", "Remove duplicates from sorted array"] }, "module": "sorting" }, { "id": "linked-list", "title": "Reversing a linked list", "analogy": "a treasure hunt where each clue says where the next one is. Reversing the hunt means rewriting every clue to point back, without losing the rest of the trail.", "what": "A chain of boxes where each box holds a value and an arrow to the next box.", "need": "Reversing the chain by turning each arrow round needs no new boxes, just a few markers.", "how": ["Keep three markers: the box before (prev), this box (cur) and the next box (nxt).", "Remember where cur's arrow points, so the rest of the chain is not lost.", "Turn cur's arrow round to point back at prev.", "Step all markers one box forward. When cur falls off the end, prev is the new start."], "level": "Intermediate", "needs": ["factorial"], "sims": ["linked-list"], "goals": ["Picture nodes joined by next references", "Reverse a list by flipping each next pointer once", "Use prev, cur and nxt without losing the rest of the list"], "problem": "A chain of nodes 1 → 2 → 3 → 4. Make it 4 → 3 → 2 → 1 without creating new nodes.", "natural": "Copy the values into an array, reverse the array, and write the values back.", "limit": "That needs O(n) extra memory, and in real code nodes often carry more than one value, so rewriting values is not the same as reversing the links.", "idea": "Walk the list once and turn each arrow round. Before you flip cur.next, save where it pointed (nxt), or the rest of the list is lost. Then step prev and cur forward.", "why": { "nxt": "Saving cur.next first is what keeps the unreversed part reachable.", "flip": "This one assignment is the reversal: the node now points back instead of forward.", "ret": "When cur falls off the end, prev is the old last node: the new head." }, "pitfall": { "flip": "Flipping before saving nxt cuts the list in two.", "ret": "Returning cur (which is None) instead of prev." }, "predict": [{ "at": "loop", "opts": [{ "label": "Save cur.next, then flip", "tags": ["nxt"] }, { "label": "Done: return prev", "tags": ["ret"] }], "q": "What happens next?", "why": "The loop runs while cur is a node." }], "cost": { "derive": ["Each node is visited once and its pointer flipped once: n flips, O(n).", "Only three references are kept, whatever the length: O(1) extra space.", "A recursive version is also O(n) time but uses O(n) stack."], "space": "O(1)" }, "quiz": [{ "q": "Which variable holds the new head when the loop ends?", "opts": ["cur", "nxt", "prev", "head"], "a": 2, "why": "cur is None by then." }, { "q": "What goes wrong if cur.next = prev runs before nxt = cur.next?", "opts": ["Nothing", "The rest of the list is lost", "It becomes O(n²)", "It reverses twice"], "a": 1, "why": "The only reference to the next node was overwritten." }], "cheat": { "use": "Reversing a list or part of it; palindrome checks; adding numbers stored as lists.", "spot": "Pointer surgery on a singly linked list.", "time": "O(n)", "space": "O(1) iterative, O(n) recursive", "mistakes": ["Losing the rest of the list", "Returning cur instead of prev", "Forgetting the old head now points to None"], "related": ["Reverse a linked list", "Reverse nodes between two positions", "Palindrome linked list"] }, "module": "linked-lists" }, { "id": "ll-basics", "title": "Singly linked lists", "what": "A chain of nodes. Each node holds a value and an arrow to the next node.", "need": "Adding at the front or end never shifts anything, unlike an array.", "how": ["Make a node for the value", "If the list is empty, it becomes the head", "Otherwise the last node points to it", "Move tail to the new node"], "analogy": "a treasure hunt. Each clue holds a prize and tells you where the next clue is hidden. You only need to know where the first clue is.", "level": "Beginner", "needs": ["array-max"], "sims": ["ll-build"], "goals": ["See a node as a value plus a next reference", "Build a list by hooking each new node onto the end", "Know why a tail pointer makes adding at the end cheap"], "problem": "Values arrive one at a time: 3, 1, 4, 1, 5. Keep them in order without ever moving the ones you already stored.", "natural": "Put them in an array. When the array is full, get a bigger one and copy everything across.", "limit": "Copying means moving every stored value again. Inserting at the front of an array is worse: all n values shift one place each time.", "idea": "Store each value in its own node, anywhere in memory, and join the nodes with arrows. Adding a node changes one arrow. Keep a tail pointer on the last node so you never have to walk to the end.", "why": { "new": "A node lives on its own in memory. Only the arrows make it part of the list.", "link": "One arrow joins the new node. Nothing else moves.", "tail": "tail always names the last node, so the next append is instant." }, "pitfall": { "link": "Without a tail pointer, each append walks the whole list: n appends cost O(n²).", "first": "Forgetting the empty case: tail.next fails when tail is None." }, "predict": [{ "at": "empty", "opts": [{ "label": "It becomes the head", "tags": ["first"] }, { "label": "Hook it after tail", "tags": ["link"] }], "q": "Where does this node go?", "why": "Only the very first node becomes the head; every later one is hooked after the tail." }], "cost": { "derive": ["Each value makes one node and changes one arrow: constant work per value.", "tail means you never walk to the end, so n values cost O(n).", "Each node stores a value and one reference: O(n) memory."], "space": "O(n)" }, "quiz": [{ "q": "What does the head of a linked list give you?", "opts": ["The last value", "The length", "A way to reach every node", "The middle node"], "a": 2, "why": "From the head you can follow next arrows to every node." }, { "q": "Why keep a tail pointer?", "opts": ["To sort the list", "To add at the end without walking", "To save memory", "To delete faster"], "a": 1, "why": "tail names the last node, so appending is one arrow change." }], "cheat": { "use": "When you add and remove at the ends often and never need to jump to position k.", "spot": "Problems that hand you a head node, or need O(1) inserts once you hold a node.", "time": "O(1) append with a tail pointer", "space": "O(n)", "mistakes": ["Forgetting the empty-list case", "Losing the head by moving it while building", "Walking to the end on every append"], "related": ["Design a linked list", "Add two numbers stored as lists"] }, "module": "linked-lists" }, { "id": "ll-traverse", "title": "Walking a linked list", "what": "Visiting every node by following the arrows from the head.", "need": "A list has no index. Walking is the only way to find a value or count nodes.", "how": ["Start with cur at the head", "Look at cur's value", "Follow cur.next", "Stop when cur is None"], "analogy": "a line of people holding hands in the dark. You can only find someone by starting at the front and asking each person in turn.", "level": "Beginner", "needs": ["ll-basics"], "sims": ["ll-walk"], "goals": ["Walk a list with a cur pointer", "Stop safely at the end (None)", "Explain why finding position k costs k steps"], "problem": "A list 4 → 8 → 15 → 16 → 23 → 42. Where is 16?", "natural": "Jump straight to the middle, as you would in an array.", "limit": "Nodes are not side by side in memory, so there is no address to jump to. Only the node before knows where the next one is.", "idea": "Hold one pointer, cur. Look at its value, then move it along its arrow. Count steps as you go. If cur becomes None, the value is not there.", "why": { "loop": { "cmp": "cur is a real node, so look at it.", "none": "cur is None: the walk passed the last node without finding the target." }, "adv": "Following the arrow is the only way forward.", "none": "Every node was checked, so the value is truly missing." }, "pitfall": { "adv": "Forgetting to move cur makes the loop run for ever.", "loop": "Reading cur.val before checking cur is not None crashes at the end." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Found: return the position", "tags": ["found"] }, { "label": "Move on to the next node", "tags": ["adv"] }], "q": "What happens after this comparison?", "why": "Only a match stops the walk early." }], "cost": { "derive": ["Each step looks at one node.", "In the worst case the value is missing and all n nodes are visited: O(n).", "Only cur and index are kept: O(1) extra memory."], "space": "O(1)" }, "quiz": [{ "q": "How many nodes do you visit to reach position 5 (counting from 0)?", "opts": ["1", "5", "6", "It depends on the values"], "a": 2, "why": "Positions 0 to 5: six nodes." }, { "q": "What tells you the walk has reached the end?", "opts": ["cur.val is 0", "cur is None", "index equals 10", "cur.next is cur"], "a": 1, "why": "The last node's next is None." }], "cheat": { "use": "Searching, counting, summing or printing a list.", "spot": "Any time you are given a head and must look at the values.", "time": "O(n)", "space": "O(1)", "mistakes": ["Not moving cur", "Reading cur.val when cur is None", "Losing the head by walking with it instead of a copy"], "related": ["Length of a linked list", "Search in a linked list"] }, "module": "linked-lists" }, { "id": "ll-edit", "title": "Inserting and deleting nodes", "what": "Adding or removing a node by changing the arrows around it.", "need": "Nothing has to shift, so an edit is cheap once you are at the right place.", "how": ["Walk to the node just before the change", "Insert: point the new node at the next one, then point prev at the new node", "Delete: point prev past the node", "A dummy node in front handles position 0"], "analogy": "a paper chain. To add a link you open one loop, hook the new link in and close it. Nothing else in the chain moves.", "level": "Beginner", "needs": ["ll-traverse"], "sims": ["ll-insert", "ll-delete"], "goals": ["Insert a node with two arrow changes", "Delete a node with one arrow change", "Use a dummy node so the head is not a special case"], "problem": "Put 30 into 10 → 20 → 40 → 50 at position 2. Then remove 2 from 5 → 9 → 2 → 7 → 3.", "natural": "Copy the values into an array, edit the array, and rebuild the list.", "limit": "Rebuilding touches every node and makes new ones: O(n) work and O(n) memory, for an edit that only needs one or two arrows.", "idea": "Walk to the node before the gap. To insert, point the new node at what comes next, then point prev at the new node. To delete, point prev past the node. A dummy node before the head means even position 0 has a node before it.", "why": { "link": "Hook the new node onto the rest first, so the rest is never lost.", "hook": "This arrow makes the new node part of the list.", "unlink": "With nothing pointing at it, the node is no longer in the list.", "init": "The dummy gives the first node a node before it, so no special case." }, "pitfall": { "hook": "Doing prev.next = node before node.next = prev.next loses the rest of the list.", "unlink": "Stopping on the node to delete instead of the one before it: you can no longer change the arrow that points at it." }, "predict": [{ "at": "new", "opts": [{ "label": "Point the new node at the next one", "tags": ["link"] }, { "label": "Point prev at the new node", "tags": ["hook"] }], "q": "Which arrow changes first?", "why": "If prev changes first, the only arrow to the rest of the list is gone." }], "cost": { "derive": ["Changing arrows is constant work: two for an insert, one for a delete.", "Walking to position k takes k steps, so the whole edit is O(n) in the worst case.", "Only a dummy node and a pointer are added: O(1) extra memory."], "space": "O(1)" }, "quiz": [{ "q": "How many arrows change when you insert in the middle?", "opts": ["1", "2", "3", "n"], "a": 1, "why": "The new node's next, and prev's next." }, { "q": "Why use a dummy node?", "opts": ["It makes the list faster", "Position 0 also has a node before it", "It stores the length", "It is required by Python"], "a": 1, "why": "Then inserting or deleting at the head is the same code as anywhere else." }], "cheat": { "use": "Editing a list in place: insert, delete, remove duplicates, partition.", "spot": '"Remove the node with value x", "insert at position k".', "time": "O(1) per edit once there, O(n) to get there", "space": "O(1)", "mistakes": ["Changing prev.next before saving the rest", "Standing on the node to delete instead of the one before", "Forgetting to return dummy.next when the head changed"], "related": ["Remove linked list elements", "Remove the nth node from the end", "Insert into a sorted list"] }, "module": "linked-lists" }, { "id": "dll", "title": "Doubly linked lists", "what": "A list where each node points both to the next node and to the previous one.", "need": "If you already hold a node, you can remove or move it in a fixed number of steps.", "how": ["Each node has prev and next", "Guard nodes sit at both ends", "To remove a node, its neighbours point past it", "To add, set the node's two arrows, then its neighbours' arrows"], "analogy": "a train. Each carriage is coupled to the one in front and the one behind, so you can uncouple any carriage without walking the whole train.", "level": "Intermediate", "needs": ["ll-edit"], "sims": ["dll-front"], "goals": ["Keep prev and next consistent", "Move a held node to the front with six arrow changes", "See why caches use a hash map plus a doubly linked list"], "problem": "A music app keeps your recent songs in order. When you play 15 again, it must jump to the front, instantly, however long the list is.", "natural": "Use a singly linked list: find 15, cut it out and put it at the front.", "limit": "To cut a node out of a singly linked list you need the node before it, and the only way to find that is to walk from the head: O(n) for every play.", "idea": "Give every node a prev arrow too, and put guard nodes at both ends. A dictionary hands you the node for 15, its prev tells you its neighbour, and six arrow changes move it to the front.", "why": { "u1": "The node before skips over the moved node.", "u2": "The node after points back past it. Now it is out of the list.", "f4": "The head guard points to it: it is first.", "a4": "Both directions now include the new node." }, "pitfall": { "u1": "Forgetting one of the two directions leaves the list broken when walked backwards.", "f3": "Doing head.next = node before head.next.prev = node loses the old first node." }, "predict": [{ "at": "u2", "opts": [{ "label": "Point it at the first node", "tags": ["f1"] }, { "label": "Walk the list again", "tags": ["fw"] }], "q": "The node is out of the list. What happens next?", "why": "It is re-attached right after the head guard." }], "cost": { "derive": ["Adding at the end changes 4 arrows; moving a held node changes 6.", "Neither depends on the list's length: O(1).", "Each node carries one extra reference: still O(n) memory, about a third more."], "space": "O(n)" }, "quiz": [{ "q": "Why are guard nodes useful?", "opts": ["They store the length", "Every real node then has a node on both sides", "They sort the list", "They make walking faster"], "a": 1, "why": "So there is never a None neighbour to check." }, { "q": "What does a doubly linked list give you that a singly linked list does not?", "opts": ["O(1) access by position", "O(1) removal of a node you already hold", "Less memory", "Sorted order"], "a": 1, "why": "prev gives you the neighbour without walking." }], "cheat": { "use": "Caches (least recently used), browser history, editors, any list where you hold nodes and move them.", "spot": '"Move to front", "remove in O(1)", a hash map pointing at list nodes.', "time": "O(1) per insert or remove of a held node", "space": "O(n)", "mistakes": ["Updating next but not prev", "Wrong order of the four or six assignments", "Forgetting to update the map when removing"], "related": ["LRU cache", "Browser history", "Flatten a multilevel list"] }, "module": "linked-lists" }, { "id": "circular-list", "title": "Circular linked lists", "what": "A list whose last node points back to the first, so it has no end.", "need": "Things that take turns in a loop: players, tasks, buffers.", "how": ["Build the list", "Point the last node back at the first", "Walk round and round with cur", "Remove a node by pointing the one before past it"], "analogy": 'children in a circle playing counting-out: "one, two, three, you leave". After the last child the count goes back to the first.', "level": "Intermediate", "needs": ["ll-edit"], "sims": ["circle-list"], "goals": ["Close a list into a circle", "Walk a circle without an end check", "Remove from a circle with one arrow change"], "problem": "Seven people stand in a circle. Count three, and the third person leaves. Keep going round. Who is left?", "natural": "Put the people in an array and delete each one you land on.", "limit": "Deleting from an array shifts everyone after it, and the count has to wrap round with extra index arithmetic: O(n) per removal on top of the counting.", "idea": "Join the people as a circle of nodes. Counting is following next k − 1 times; removing is one arrow change. The circle closes up by itself.", "why": { "close": "This one arrow turns a list into a circle.", "unlink": "One arrow removes the person; nobody shifts.", "loop": { "count": "More than one node is left, so count on to the next one out.", "ret": "The node points to itself: it is the only one left." } }, "pitfall": { "loop": "Walking a circle with while cur is not None never stops: there is no None.", "unlink": "You need the node before the one you remove, so keep prev one step behind cur." }, "predict": [{ "at": "out", "opts": [{ "label": "The one before points past them", "tags": ["unlink"] }, { "label": "Count again from the start", "tags": ["count"] }], "q": "This person leaves. What happens to the arrows?", "why": "prev.next skips the person who left." }], "cost": { "derive": ["Each of the n − 1 removals walks k − 1 steps: (n − 1)(k − 1) steps, O(n·k).", "Each removal itself is one arrow change: O(1).", "The circle holds n nodes: O(n) memory."], "space": "O(n)" }, "quiz": [{ "q": "How do you know a circular list has only one node left?", "opts": ["cur is None", "cur.next is cur", "prev is None", "The count is 0"], "a": 1, "why": "A lone node points to itself." }, { "q": "Why keep prev while walking?", "opts": ["To go backwards", "To remove cur with one arrow change", "To count faster", "It is not needed"], "a": 1, "why": "Only the node before can skip over cur." }], "cheat": { "use": "Round-robin turns, games in a circle, ring buffers.", "spot": '"Go round", "wrap to the start", "every k-th".', "time": "O(1) per removal, O(k) to count", "space": "O(n)", "mistakes": ["Using None as the end of a circle", "Losing prev and being unable to remove", "Off-by-one in the count"], "related": ["Josephus problem", "Find the winner of the circular game"] }, "module": "linked-lists" }, { "id": "fast-slow", "title": "Fast and slow pointers", "what": "Two pointers walk the same list at different speeds.", "need": "The gap between them answers questions in one pass: where the middle is, or whether there is a loop.", "how": ["Both start at the head", "slow takes one step", "fast takes two steps", "When fast reaches the end, slow is in the middle"], "analogy": "two friends on a track. One runs twice as fast as the other. When the runner reaches the finish line, the walker is exactly halfway.", "level": "Intermediate", "needs": ["ll-traverse"], "sims": ["ll-middle"], "goals": ["Move two pointers at different speeds", "Find the middle in one pass", "Stop fast before it jumps past the end"], "problem": "Find the middle value of 1 → 2 → 3 → 4 → 5 → 6 → 7 without knowing how long it is.", "natural": "Walk once to count the nodes, then walk again to position n / 2.", "limit": "That reads the list twice. On a stream of nodes you may only get one pass.", "idea": "Move slow one step and fast two steps at a time. fast is always twice as far along, so when it reaches the end, slow is halfway.", "why": { "loop": { "slow": "fast and fast.next both exist, so fast can jump two while slow steps one.", "ret": "fast cannot jump two more, so slow is at the middle." }, "fast": "fast covers twice the distance of slow.", "ret": "Halfway for fast is the middle for slow." }, "pitfall": { "loop": "Checking only fast is not None crashes on fast.next.next for even lengths.", "ret": "With an even count there are two middles; this code returns the second." }, "predict": [{ "at": "slow", "var": "slow", "q": "Which node is slow on after this step?", "why": "slow moves exactly one node each round." }], "cost": { "derive": ["fast reaches the end after about n / 2 rounds.", "Each round makes three moves (one for slow, two for fast): about 1.5n moves, O(n).", "Only two pointers: O(1) memory."], "space": "O(1)" }, "quiz": [{ "q": "When fast stops, how far along is slow?", "opts": ["A quarter", "Halfway", "At the end", "At the head"], "a": 1, "why": "fast moved twice as far." }, { "q": "Why check fast.next as well as fast?", "opts": ["To save time", "fast.next.next would crash if fast.next is None", "To count the nodes", "It is not needed"], "a": 1, "why": "fast jumps two, so both nodes must exist." }], "cheat": { "use": "Middle of a list, loop detection, splitting a list in half, palindrome lists.", "spot": 'One pass over a list, O(1) memory, "middle" or "cycle".', "time": "O(n)", "space": "O(1)", "mistakes": ["Not checking fast.next", "Starting fast one node ahead and getting the wrong middle", "Moving slow before checking the loop condition"], "related": ["Middle of the linked list", "Palindrome linked list", "Reorder list"] }, "module": "linked-lists" }, { "id": "cycle-detect", "title": "Cycle detection", "what": "Finding out whether a list loops back on itself, and where the loop starts.", "need": "A looping list makes every walk run for ever. Real data with bad links does this.", "how": ["slow moves one step, fast moves two", "If fast reaches None, there is no loop", "If they meet, there is a loop", "Reset slow to the head; step both by one; they meet at the loop's start"], "analogy": "two runners on a track that may have a roundabout. The fast one can only catch up from behind if they are going round in circles.", "level": "Advanced", "needs": ["fast-slow"], "sims": ["floyd-cycle"], "naive": "cycle-set", "goals": ["Detect a loop with a set, then without one", "Explain why the fast pointer must catch the slow one", "Find where the loop starts"], "problem": "A list's last node points back to an earlier node. Detect it, and say which node the loop starts at.", "natural": "Walk the list and remember every node in a set. The first node you see twice is where the loop starts.", "limit": "The set holds every node: O(n) extra memory. Watch the set grow in the natural approach.", "idea": "Race two pointers. Inside a loop, fast gains one node per round, so it must land on slow. Then start one pointer again from the head; moving both one step at a time, they meet at the start of the loop.", "why": { "meet": { "reset": "slow and fast are on the same node: only a loop lets the faster pointer catch the slower one.", "loop": "They have not met yet, so keep moving." }, "reset": "The head and the meeting point are the same distance from the loop's start.", "none": "fast reached the end, which a looping list does not have." }, "pitfall": { "meet": "Comparing values instead of nodes: two different nodes can hold the same value.", "walk": "Moving fast two steps in the second phase: both must move one step." }, "predict": [{ "at": "meet", "opts": [{ "label": "They met: there is a loop", "tags": ["reset"] }, { "label": "Keep racing", "tags": ["loop"] }], "q": "Did slow and fast meet here?", "why": "They only meet if the list loops." }], "cost": { "derive": ["Before the loop: slow walks the tail of the list once.", "Inside the loop, fast gains one node each round, so they meet within one lap: O(n).", "The second phase walks at most the tail again: still O(n).", "Two pointers only: O(1) memory, against the O(n) set."], "space": "O(1)" }, "quiz": [{ "q": "What does the set method cost that Floyd's method does not?", "opts": ["Time", "O(n) memory", "Correctness", "Nothing"], "a": 1, "why": "The set remembers every node." }, { "q": "After slow and fast meet, how do you find the loop's start?", "opts": ["Return the meeting node", "Move slow to the head and step both by one", "Count the loop's length", "Reverse the list"], "a": 1, "why": "They then meet exactly at the loop's start." }], "cheat": { "use": "Detecting loops in lists, in number sequences (happy numbers), and duplicate finding in arrays.", "spot": '"Does it loop?", "find the duplicate" with O(1) memory.', "time": "O(n)", "space": "O(1)", "mistakes": ["Comparing values not nodes", "Not checking fast.next", "Wrong second phase speeds"], "related": ["Linked list cycle", "Linked list cycle II", "Find the duplicate number", "Happy number"] }, "module": "linked-lists" }, { "id": "merge-ll", "title": "Merging two sorted lists", "what": "Joining two sorted lists into one sorted list by relinking their nodes.", "need": "Merging is the heart of merge sort and of combining sorted data.", "how": ["Start with a dummy node and a tail", "Compare the two front nodes", "Hook the smaller onto the tail", "When one list runs out, hook on the rest of the other"], "analogy": "two queues of people sorted by height merging into one line: each time, the shorter of the two people at the front steps forward.", "level": "Beginner", "needs": ["ll-edit"], "sims": ["merge-lists"], "goals": ["Merge with a dummy node and a tail", "Reuse nodes instead of copying them", "Hook on the leftover list in one step"], "problem": "List A is 1 → 4 → 6 → 9 and list B is 2 → 3 → 7. Make one sorted list.", "natural": "Copy both into an array, sort it, and build a new list.", "limit": "Sorting costs O((n + m) log(n + m)) and builds n + m new nodes, but both lists were already sorted.", "idea": "Only the two front nodes can be the next smallest. Compare them, hook the smaller onto the merged list, and move that list's front on. No node is copied.", "why": { "cmp": { "takea": "a's front is smaller or equal: it is the smallest node left, so it goes next.", "takeb": "b's front is smaller: it is the smallest node left, so it goes next." }, "rest": "The leftover list is already sorted, so one arrow attaches all of it.", "init": "The dummy means the first hook needs no special case." }, "pitfall": { "cmp": "Using < instead of ≤ makes the merge unstable for equal values.", "rest": "Forgetting the leftover nodes after the loop." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Take A's front", "tags": ["takea"] }, { "label": "Take B's front", "tags": ["takeb"] }], "q": "Which front node is hooked on next?", "why": "The smaller one (A's on a tie)." }], "cost": { "derive": ["Every comparison hooks one node: at most n + m − 1 comparisons.", "So the merge is O(n + m).", "Nodes are reused: only a dummy node is added, O(1) memory."], "space": "O(1)" }, "quiz": [{ "q": "Why can the leftover list be attached in one step?", "opts": ["It is empty", "It is already sorted and all its values are bigger", "Python does it", "It is reversed"], "a": 1, "why": "Everything left is at least as big as the last merged value." }, { "q": "How much extra memory does the merge need?", "opts": ["O(n + m)", "O(n)", "O(1)", "O(log n)"], "a": 2, "why": "It only changes arrows." }], "cheat": { "use": "Merge sort on lists, combining sorted streams, k-way merge with a heap.", "spot": "Two sorted inputs, one sorted output.", "time": "O(n + m)", "space": "O(1)", "mistakes": ["Forgetting the leftover list", "Losing the head (return dummy.next)", "Copying nodes when relinking is enough"], "related": ["Merge two sorted lists", "Merge k sorted lists", "Sort list"] }, "module": "linked-lists" }, { "id": "ll-meet", "title": "Where two lists meet", "what": "Finding the first node that two lists share.", "need": "Two chains of references can join, like two family trees reaching a common ancestor.", "how": ["p walks list A, q walks list B", "When p falls off, it restarts on B", "When q falls off, it restarts on A", "They meet at the shared node, or both reach None"], "analogy": "two friends walking to the same café from different homes. If each walks their own route and then the other's, they cover the same distance and arrive together.", "level": "Intermediate", "needs": ["fast-slow"], "sims": ["ll-intersect"], "goals": ["Tell nodes from values", "Equalise two walks by switching lists", "Find a shared tail in O(1) memory"], "problem": "List A is 4 → 1 → 8 → 7 → 3 and list B is 5 → 6 → 2 → 8 → 7 → 3, and the 8 is the same node in both. Find it.", "natural": "For each node of A, walk all of B looking for the same node. Or store A's nodes in a set.", "limit": "Checking every pair is O(n·m). The set is O(n) time but holds all of A: O(n) memory.", "idea": "Walk p along A then B, and q along B then A. Both then walk the same total distance, so they line up and reach the shared node at the same moment.", "why": { "p": "Switching lists makes both pointers walk A + B in total.", "loop": { "p": "p and q are different nodes, so the lists have not joined here: step both on.", "ret": "p and q are the same node: that is where the lists join. Nodes are compared, not values." }, "ret": "If they share nothing, both reach None together." }, "pitfall": { "loop": "Comparing values instead of nodes: two lists can hold equal values without sharing a node.", "p": "Switching to the same list instead of the other one makes them never line up." }, "predict": [{ "at": "loop", "opts": [{ "label": "Move both pointers on", "tags": ["p"] }, { "label": "They met: return", "tags": ["ret"] }], "q": "What happens next?", "why": "They stop only when they are on the same node." }], "cost": { "derive": ["Each pointer walks at most its own list and then the other: n + m steps.", "So the search is O(n + m).", "Two pointers only: O(1) memory."], "space": "O(1)" }, "quiz": [{ "q": "Why does switching lists work?", "opts": ["It sorts the lists", "Both pointers walk the same total distance", "It skips the shared part", "It reverses the lists"], "a": 1, "why": "A then B, and B then A, have the same length." }, { "q": "What happens if the lists share nothing?", "opts": ["The loop runs for ever", "Both reach None at the same time", "It returns the last node", "It crashes"], "a": 1, "why": "After n + m steps both are None, which counts as equal." }], "cheat": { "use": "Shared tails of lists, lowest common ancestor with parent pointers.", "spot": 'Two lists that may join; "intersection node".', "time": "O(n + m)", "space": "O(1)", "mistakes": ["Comparing values", "Restarting on the same list", "Not handling lists that share nothing"], "related": ["Intersection of two linked lists", "Lowest common ancestor with parent pointers"] }, "module": "linked-lists" }, { "id": "stack", "title": "Stacks: balanced brackets", "analogy": "a pile of open boxes. Each opening bracket opens a box; each closing bracket must close the box on top, or the packing is wrong.", "what": "A pile where you can only add or remove at the top: the last thing in is the first thing out.", "need": "Brackets close in the reverse order they open. A stack remembers exactly that order.", "how": ["Read the brackets from left to right.", "Put every opening bracket on top of the pile.", "A closing bracket must match the bracket on top. Take that one off.", "At the end the pile must be empty."], "level": "Beginner", "needs": ["array-max"], "sims": ["stack"], "goals": ["Push and pop from the top of a stack", "Match each closing bracket with the most recent open one", "Recognise last-in-first-out problems"], "problem": "Is {[()()]} correctly bracketed? Is ([)]?", "natural": "Count the opening and closing brackets of each kind and check the counts match.", "limit": "Counts cannot see order: ([)] has one of each but is wrong, because ] closes while ( is still open.", "idea": "Push every opening bracket on a stack. A closing bracket must match the top of the stack, the most recently opened bracket still waiting, so pop it and compare. At the end the stack must be empty.", "why": { "push": "The newest open bracket goes on top, because it must be closed first.", "pop": { "bad": "The stack is empty or its top does not match this closer: the brackets are not balanced.", "*": "The top matches this closer, so the pair is closed. Only the top can match: anything below it was opened earlier." }, "ret": "Left-over brackets on the stack were never closed." }, "pitfall": { "pop": "Popping an empty stack raises IndexError in Python and NoSuchElementException with Java's ArrayDeque.pop.", "ret": "Returning True at the end without checking that the stack is empty." }, "predict": [{ "at": "open", "opts": [{ "label": "Push it on the stack", "tags": ["push"] }, { "label": "It closes: check the top", "tags": ["close"] }], "q": "What happens next?", "why": "Opening brackets are pushed; anything else is checked as a closer." }, { "at": "pop", "opts": [{ "label": "Mismatch: return False", "tags": ["bad"] }, { "label": "It matches: carry on", "tags": ["loop", "ret"] }], "q": "Does the popped bracket match?", "why": "The pair must be the same kind." }], "cost": { "derive": ["Each character is pushed at most once and popped at most once: O(n).", "In the worst case (all openers) the stack holds n characters: O(n) space."], "space": "O(n)" }, "quiz": [{ "q": "Stack after reading '([{' then '}'?", "opts": ["( [", "( [ {", "{", "empty"], "a": 0, "why": "} pops the matching {." }, { "q": "Which structure gives last-in-first-out?", "opts": ["Queue", "Stack", "Set", "Hash map"], "a": 1, "why": "A stack returns the most recent item first." }], "cheat": { "use": "Matching pairs, undo, evaluating expressions, depth-first search, next greater element (monotonic stack).", "spot": "The most recent unfinished thing must be dealt with first.", "time": "O(n)", "space": "O(n)", "mistakes": ["Popping an empty stack", "Not checking the stack is empty at the end", "Using java.util.Stack (old, synchronized) instead of ArrayDeque"], "related": ["Valid parentheses", "Min stack", "Daily temperatures"] }, "module": "stacks-queues" }, { "id": "stack-ops", "title": "Stack operations", "what": "A pile where you add and remove only at the top.", "need": "Undo, going back, and anything where the newest thing must be dealt with first.", "how": ["push puts a value on top", "pop takes the top value off", "peek looks at the top without taking it", "The last value in is the first one out"], "analogy": "a stack of plates. You put a clean plate on top and take the top plate first. The bottom plate waits the longest.", "level": "Beginner", "needs": ["array-max"], "sims": ["stack-ops"], "goals": ["Push, pop and peek", "Explain last in, first out", "Know that every stack operation is O(1)"], "problem": "An editor records your actions: type 4, type 7, then undo, undo. Which action does each undo cancel?", "natural": "Keep the actions in a list and search it for the one to undo.", "limit": "Searching is wasted work: the action to undo is always the most recent one.", "idea": "Keep the actions on a stack. The most recent is always on top, so undo is a pop. Nothing is searched and nothing shifts.", "why": { "push": "The new value covers the ones below it.", "pop": "Only the top can come off: it is the newest value.", "peek": "Looking does not change the stack." }, "pitfall": { "pop": "Popping an empty stack fails: IndexError in Python, NoSuchElementException in Java.", "peek": "stack[0] is the bottom, not the top. The top of a Python list is stack[-1]." }, "predict": [{ "at": "loop", "only": ["pop"], "opts": [{ "label": "The value pushed last", "tags": ["pop"] }, { "label": "The value pushed first", "tags": ["peek"] }], "q": "Which value comes off now?", "why": "A stack gives back the newest value first." }], "cost": { "derive": ["push, pop and peek each touch only the top: O(1).", "n operations cost O(n) in total.", "At most n values are stored: O(n) memory."], "space": "O(n)" }, "quiz": [{ "q": "You push 1, 2, 3 and pop twice. What is on top?", "opts": ["1", "2", "3", "Nothing"], "a": 0, "why": "3 and 2 come off; 1 is left." }, { "q": "Where is the top of a stack kept in a Python list?", "opts": ["At index 0", "At the end", "In the middle", "In a separate variable"], "a": 1, "why": "append and pop work at the end in O(1)." }], "cheat": { "use": "Undo, back buttons, matching brackets, depth-first search, evaluating expressions.", "spot": '"Most recent first", nested structure, "go back".', "time": "O(1) per operation", "space": "O(n)", "mistakes": ["Popping an empty stack", "Using index 0 as the top", "Forgetting that peek does not remove"], "related": ["Min stack", "Valid parentheses", "Backspace string compare"] }, "module": "stacks-queues" }, { "id": "queue-ops", "title": "Queue operations", "what": "A line where values join at the back and leave from the front.", "need": "Serving things fairly, in the order they arrived: tasks, messages, people.", "how": ["enqueue adds at the back", "dequeue takes from the front", "Keep a front index so nothing shifts", "First in, first out"], "analogy": "a queue at a ticket office. New people join at the back; the person at the front is served next. Nobody pushes in.", "level": "Beginner", "needs": ["stack-ops"], "sims": ["queue-ops"], "naive": "queue-shift", "goals": ["Enqueue and dequeue", "See why pop(0) on a list is slow", "Serve in O(1) by moving a front index"], "problem": "Print jobs arrive: 5, 8, 3. Then the printer takes one, 6 arrives, and so on. Serve them in arrival order.", "natural": "Use a list: append at the end, and take from the front with pop(0).", "limit": "Removing slot 0 moves every other value up one place. Watch the shift counter in the natural approach: with n jobs waiting, each dequeue costs n − 1 moves.", "idea": "Leave the values where they are and move a front index instead. Taking from the front is reading one slot and adding 1 to front.", "why": { "deq": "The front value is the oldest one, so it is served first.", "enq": "New values always join at the back.", "peek": "Looking at the front does not serve it." }, "pitfall": { "deq": "list.pop(0) and ArrayList.remove(0) shift every value: O(n) each time.", "peek": "Peeking at an empty queue fails; check first." }, "predict": [{ "at": "loop", "only": ["deq"], "opts": [{ "label": "The oldest value", "tags": ["deq"] }, { "label": "The newest value", "tags": ["enq"] }], "q": "Which value is served now?", "why": "A queue serves in arrival order." }], "cost": { "derive": ["Enqueue writes one slot: O(1).", "Dequeue reads one slot and adds 1 to front: O(1), with no shifting.", "With pop(0), each dequeue moves every waiting value: up to O(n) each, O(n²) in total."], "space": "O(n)" }, "quiz": [{ "q": "You enqueue 1, 2, 3 and dequeue once. Which value comes out?", "opts": ["1", "2", "3", "None"], "a": 0, "why": "First in, first out." }, { "q": "Why is pop(0) slow on a Python list?", "opts": ["It sorts the list", "Every other value moves up one slot", "It copies the list", "It is not slow"], "a": 1, "why": "A list keeps its values side by side from slot 0." }], "cheat": { "use": "Breadth-first search, task scheduling, buffering messages.", "spot": '"In the order they arrived", "level by level".', "time": "O(1) per operation", "space": "O(n)", "mistakes": ["Using pop(0) on a long list", "Serving from the back by mistake", "Dequeuing from an empty queue"], "related": ["Implement queue using stacks", "Number of recent calls", "Time needed to buy tickets"] }, "module": "stacks-queues" }, { "id": "deque", "title": "Deques", "what": "A queue that is open at both ends: add or remove at the front or the back.", "need": "Some problems need both: a sliding window, undo with a limit, a palindrome check.", "how": ["Keep the values in a ring of slots", "head marks the front", "The back is head + size, wrapped round", "Each end costs one slot change"], "analogy": "a deck of cards on a table. You can take or add a card on the top or on the bottom.", "level": "Intermediate", "needs": ["queue-ops"], "sims": ["deque-ring"], "goals": ["Add and remove at both ends", "Wrap indexes round with %", "Know Python's collections.deque and Java's ArrayDeque"], "problem": "A browser keeps your last 8 pages. New pages go at the back; the oldest falls off the front; going back takes from the back.", "natural": "Use a list and insert at index 0 for the front.", "limit": "Inserting at index 0 shifts every value one place: O(n) each time.", "idea": "Lay the slots out in a circle. Adding at the front moves head one slot back (wrapping from 0 to the last slot) and writes there. Nothing ever shifts.", "why": { "pushf": "Stepping head back one slot makes room at the front without moving anything.", "popb": "The back is always size − 1 slots after head.", "popf": "Taking the front just moves head on." }, "pitfall": { "pushf": "In Java, (head − 1) % cap is negative when head is 0: add cap first.", "popb": "Forgetting to wrap with % reads past the end of the array." }, "predict": [{ "at": "loop", "only": ["pushf"], "var": "head", "q": "Which slot will head move to?", "why": "One slot back, wrapping from 0 to 7." }], "cost": { "derive": ["Every operation changes one slot and one index: O(1).", "% keeps the indexes inside the ring.", "The ring has a fixed number of slots: O(capacity) memory. Real deques grow by moving to a bigger ring, like a dynamic array."], "space": "O(capacity)" }, "quiz": [{ "q": "head is 0 and you add at the front of an 8-slot ring. Where does head go?", "opts": ["−1", "1", "7", "8"], "a": 2, "why": "It wraps round to the last slot." }, { "q": "Which Python type is a ready-made deque?", "opts": ["list", "collections.deque", "set", "tuple"], "a": 1, "why": "appendleft and popleft are O(1)." }], "cheat": { "use": "Sliding window maximum, palindrome checks, work stealing, bounded history.", "spot": "Adding or removing at both ends.", "time": "O(1) per operation", "space": "O(n)", "mistakes": ["Negative indexes from % in Java", "Mixing up which end is the front", "Using a list with insert(0, x)"], "related": ["Design circular deque", "Sliding window maximum", "Palindrome checker"] }, "module": "stacks-queues" }, { "id": "circular-queue", "title": "Circular queues", "what": "A queue in a fixed number of slots that are reused in a circle.", "need": "When memory is fixed: audio buffers, network packets, keyboard input.", "how": ["head marks the front", "The back is (head + size) % k", "Dequeue moves head on by one, wrapping round", "When all k slots are full, new values are refused"], "analogy": "a revolving sushi belt with a fixed number of plates. Empty plates come round again and are refilled.", "level": "Intermediate", "needs": ["queue-ops"], "sims": ["ring-buffer"], "goals": ["Find the back with (head + size) % k", "Wrap round with %", "Tell a full ring from an empty one by its size"], "problem": "A sensor sends readings, but there is room for only 4 at a time. Store them in arrival order, reuse space, and refuse readings when full.", "natural": "Use a queue with a front index that only moves forward.", "limit": "Served slots are never reused, so memory keeps growing even though only 4 values wait at once.", "idea": "Arrange the k slots in a circle. head moves forward as values are served and wraps back to 0 after the last slot. The back is size slots after head. Memory never grows.", "why": { "slot": "The back is size slots after the front, wrapped round the ring.", "wrap": "After the last slot, % sends head back to slot 0.", "refuse": "A full ring cannot grow: it says no." }, "pitfall": { "slot": "Keeping only head and tail without size makes full and empty look the same.", "wrap": "Forgetting % runs head past the end of the array." }, "predict": [{ "at": "loop", "only": ["slot"], "var": "head", "q": "Does head change when a value joins?", "why": "No: joining only uses size. head moves when a value is served." }], "cost": { "derive": ["Each operation reads or writes one slot and updates one index: O(1).", "Exactly k slots are used, however many values pass through: O(k) memory."], "space": "O(k)" }, "quiz": [{ "q": "head is 3, size is 2, k is 4. Which slot does the next value go into?", "opts": ["5", "1", "0", "3"], "a": 1, "why": "(3 + 2) % 4 = 1." }, { "q": "What happens when all k slots are full?", "opts": ["The ring doubles", "The oldest value is overwritten", "The new value is refused", "It crashes"], "a": 2, "why": "This ring refuses. Some ring buffers overwrite instead, by design." }], "cheat": { "use": "Fixed-size buffers, streaming data, producer and consumer queues.", "spot": '"Fixed capacity", "circular", "wrap around".', "time": "O(1) per operation", "space": "O(k)", "mistakes": ["No size counter, so full equals empty", "Forgetting % when moving head", "Off-by-one in the back index"], "related": ["Design circular queue", "Moving average from a data stream"] }, "module": "stacks-queues" }, { "id": "mono-stack", "title": "Monotonic stacks", "what": "A stack whose values always rise (or fall) from bottom to top.", "need": 'It answers "what is the next bigger value?" for every position in one pass.', "how": ["Walk the values left to right", "While the top is smaller than today, pop it: today is its answer", "Push today", "Whatever stays on the stack has no answer"], "analogy": "people in a queue who are waiting for someone taller to arrive. When a tall person walks up, everyone shorter at the end of the queue sees them and leaves.", "level": "Intermediate", "needs": ["stack-ops"], "sims": ["mono-stack"], "naive": "warmer-brute", "goals": ["Keep a stack of values still waiting", "Settle several waiting values with one new value", "Count each value pushed once and popped once"], "problem": "Daily temperatures: 73, 74, 75, 71, 69, 72, 76, 73. For each day, how many days until a warmer one?", "natural": "For each day, look at every later day until one is warmer.", "limit": "When temperatures keep falling, each day looks at almost every later day: about n² / 2 comparisons. Watch the counter in the natural approach.", "idea": "Keep the days still waiting on a stack. Their temperatures fall from bottom to top. A new day pops every colder day on top: it is their answer. Then it waits itself.", "why": { "cmp": { "pop": "The day on top of the stack is colder than today: today is its warmer day.", "push": "The stack is empty or its top is not colder, and nothing below it is either: stop popping." }, "pop": "Today is the first warmer day for the day on top.", "push": "Today waits for its own warmer day." }, "pitfall": { "cmp": "Using ≤ instead of < treats an equal day as warmer.", "push": "Pushing the temperature instead of the index loses the position needed for the answer." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Pop it: today is its answer", "tags": ["pop"] }, { "label": "Stop and push today", "tags": ["push"] }], "q": "Is the day on top colder than today?", "why": "Only colder days are settled." }], "cost": { "derive": ["Each day is pushed once and popped at most once: at most 2n stack operations.", "Every comparison either pops a day or ends the loop: at most 2n comparisons.", "So the whole pass is O(n). The stack holds at most n days: O(n) memory."], "space": "O(n)" }, "quiz": [{ "q": "Why can the loop stop when the top is warmer than today?", "opts": ["The stack is empty", "Everything below it is even warmer", "Today is the last day", "It cannot"], "a": 1, "why": "The stack's temperatures fall from bottom to top." }, { "q": "How many times can one day be popped?", "opts": ["Never", "At most once", "Up to n times", "Twice"], "a": 1, "why": "Once it is popped, it has its answer." }], "cheat": { "use": "Next greater or smaller element, stock spans, largest rectangle in a histogram.", "spot": '"Next bigger", "previous smaller", "how far until".', "time": "O(n)", "space": "O(n)", "mistakes": ["Storing values instead of indexes", "Wrong comparison direction", "Forgetting what is left on the stack"], "related": ["Daily temperatures", "Next greater element", "Largest rectangle in histogram", "Online stock span"] }, "module": "stacks-queues" }, { "id": "mono-queue", "title": "Monotonic queues", "what": "A deque that keeps only the values that could still be the largest, biggest at the front.", "need": "It gives the largest value of every sliding window in one pass.", "how": ["Drop the front if it slid out of the window", "Drop smaller values from the back", "Add the new value at the back", "The front is the window's largest"], "analogy": "a talent show where only the strongest act stays at the front. A newcomer sends home every weaker act behind them, and acts also leave when their time slot ends.", "level": "Advanced", "needs": ["deque", "sliding-window"], "sims": ["window-max"], "goals": ["Keep a decreasing deque of indexes", "Expire indexes that left the window", "Read each window's largest from the front"], "problem": "Values 1, 3, −1, −3, 5, 3, 6, 7 and a window of 3. What is the largest value in each window?", "natural": "For each window, look at all k values and take the largest.", "limit": "That is k comparisons for each of n − k + 1 windows: O(n·k). With k = 1,000 and a million values, it is about a billion comparisons.", "idea": "A value smaller than a newer value can never be a window's largest again: the newer one is bigger and stays longer. So drop it. What remains is a deque that falls from front to back, and the front is the answer.", "why": { "drop": "A smaller, older value can never win again.", "expire": "That index slid out of the window.", "out": "The front of the deque is the largest in the window." }, "pitfall": { "expire": "Storing values instead of indexes: you cannot tell when a value has left the window.", "cmp": "Using < instead of ≤ keeps equal values, which works but does extra work." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Drop the back value", "tags": ["drop"] }, { "label": "Keep it and add the new one", "tags": ["push"] }], "q": "Is the value at the back no bigger than the new one?", "why": "Smaller or equal values at the back are dropped." }], "cost": { "derive": ["Each index joins the deque once and leaves it at most once.", "Each comparison either drops a value or stops: at most 2n comparisons.", "So the pass is O(n), whatever k is. The deque holds at most k indexes: O(k) memory."], "space": "O(k)" }, "quiz": [{ "q": "Where is the largest value of the window?", "opts": ["At the back of the deque", "At the front of the deque", "In the middle", "It has to be searched for"], "a": 1, "why": "The deque falls from front to back." }, { "q": "Why does the deque store indexes?", "opts": ["They are smaller", "To know when a value has left the window", "Python needs them", "To sort them"], "a": 1, "why": "An index tells you its position." }], "cheat": { "use": "Sliding window maximum or minimum, shortest subarray with a sum at least k.", "spot": '"Largest in every window", a window and an extreme value.', "time": "O(n)", "space": "O(k)", "mistakes": ["Storing values not indexes", "Forgetting to expire the front", "Reading the answer before the first window is full"], "related": ["Sliding window maximum", "Shortest subarray with sum at least K", "Jump game VI"] }, "module": "stacks-queues" }, { "id": "expr-eval", "title": "Evaluating expressions", "what": "Working out 2 + 3 × (4 − 1) − 5 with two stacks: one for numbers, one for operators.", "need": "Calculators, spreadsheets and compilers all have to respect priority and brackets.", "how": ["Push numbers on the number stack", "Before pushing an operator, apply waiting ones with the same or higher priority", 'A bracket is a wall; ")" applies everything back to its "("', "At the end, apply what is left"], "analogy": "a kitchen order spike. Orders wait on the spike, and an urgent one (×) is cooked before the ordinary ones (+ and −) that arrived earlier.", "level": "Advanced", "needs": ["stack-ops"], "sims": ["expr-eval"], "goals": ["Use one stack for numbers and one for operators", "Apply operators in priority order", "Handle brackets as walls"], "problem": "Work out 2 + 3 * (4 - 1) - 5 the way a calculator does, reading left to right once.", "natural": "Calculate left to right as you read: 2 + 3 = 5, then 5 × …", "limit": "Left to right ignores priority: × must happen before +, and brackets must happen first. 2 + 3 × 3 is 11, not 15.", "idea": "Let operators wait on a stack. When a new operator arrives, first apply every waiting operator with the same or higher priority, then let it wait. A bracket is a wall that waiting stops at.", "why": { "applyp": "A waiting operator of the same or higher priority must be done first.", "pushop": "This operator waits for its right-hand number.", "unpar": "The whole bracket has become one number.", "applyd": "At the end, everything that waited is applied." }, "pitfall": { "applyp": "Applying a − b with the numbers the wrong way round: the top is b, the one below is a.", "prec": "Using > instead of ≥ makes 8 − 3 − 2 come out as 7 instead of 3." }, "predict": [{ "at": "prec", "opts": [{ "label": "Apply the waiting operator", "tags": ["applyp"] }, { "label": "Push the new operator", "tags": ["pushop"] }], "q": "Does the waiting operator go first?", "why": "It does if its priority is the same or higher, and it is not a bracket." }], "cost": { "derive": ["Each number and operator is pushed once and popped once.", "Each operation applies one operator: O(n) for n characters.", "The stacks can hold O(n) items, for example with deeply nested brackets."], "space": "O(n)" }, "quiz": [{ "q": "What is 2 + 3 * 4 with priorities?", "opts": ["20", "14", "24", "9"], "a": 1, "why": "3 × 4 first, then + 2." }, { "q": "Why apply equal-priority operators before pushing?", "opts": ["It is faster", "So 8 − 3 − 2 is worked left to right", "To save memory", "It does not matter"], "a": 1, "why": "(8 − 3) − 2 = 3; 8 − (3 − 2) would be 7." }], "cheat": { "use": "Calculators, parsing formulas, compilers, evaluating reverse Polish notation.", "spot": "A string of numbers, operators and brackets to evaluate.", "time": "O(n)", "space": "O(n)", "mistakes": ["Popping operands in the wrong order", "Using > instead of ≥ for priority", 'Not stopping at "("'], "related": ["Basic calculator", "Basic calculator II", "Evaluate reverse Polish notation"] }, "module": "stacks-queues" }, { "id": "tree", "title": "In-order traversal", "analogy": "a family tree of numbers where everything smaller sits on the left. Visit the left side, then the node, then the right side, and the numbers come out in order.", "what": "Visiting every node of a binary search tree: the left side, then the node, then the right side.", "need": "In a search tree, smaller values sit to the left and bigger ones to the right. Visiting in this order lists them sorted.", "how": ["Go as far left as you can.", "Visit the node: write its value down.", "Then do the same for its right side.", "Go back up and repeat until every node is visited."], "level": "Intermediate", "needs": ["factorial"], "sims": ["tree"], "goals": ["Visit a binary tree left, node, right", "Follow the recursion on the call stack", "See why in-order on a search tree gives sorted values"], "problem": "A binary search tree holds 8, 3, 10, 1, 6, 14, 4. List its values in sorted order.", "natural": "Collect all the values in any order, then sort them.", "limit": "Sorting costs O(n log n) and ignores that the tree already keeps smaller values to the left and bigger ones to the right.", "idea": "For every node: first everything in its left subtree (all smaller), then the node, then its right subtree (all bigger). Doing this recursively visits the values in sorted order, in one O(n) walk.", "why": { "left": "Everything smaller than this node is on its left, so it must come out first.", "visit": "The left side is finished, so this node is the smallest value not yet listed.", "base": { "baseret": "This child is empty (None): the base case, which stops the recursion.", "left": "There is a node here, so go to its left side first." } }, "pitfall": { "base": "Without the None check, node.left on an empty child crashes.", "visit": "Visiting before going left gives pre-order, which is not sorted." }, "predict": [{ "at": "base", "opts": [{ "label": "It is empty: return", "tags": ["baseret"] }, { "label": "Go down its left side first", "tags": ["left"] }], "q": "What happens next?", "why": "Only an empty child returns at once." }], "cost": { "derive": ["Every node is visited once: O(n).", "The call stack holds the path from the root to the current node: O(h) for a tree of height h.", "A balanced tree has h ≈ log₂ n; inserting sorted values makes a chain with h = n."], "space": "O(h)" }, "quiz": [{ "q": "In-order on a binary search tree outputs the values in which order?", "opts": ["Insertion order", "Sorted order", "Level by level", "Reverse order"], "a": 1, "why": "Left (smaller), node, right (bigger) at every node." }, { "q": "Insert 1, 2, 3, 4, 5 into an empty search tree. How deep does the call stack get?", "opts": ["About 2", "5", "1", "25"], "a": 1, "why": "Each value goes right of the last: the tree is a chain of 5." }], "cheat": { "use": "Sorted output from a BST, validating a BST, k-th smallest element.", "spot": "Anything about order in a binary search tree.", "time": "O(n)", "space": "O(h)", "mistakes": ["Mixing up pre-, in- and post-order", "Forgetting the None base case", "Assuming h = log n for unbalanced trees"], "related": ["Validate a binary search tree", "Kth smallest in a BST", "Binary tree in-order traversal"] }, "module": "trees" }, { "id": "binary-tree", "title": "Binary trees", "what": "A tree where each item (a node) has at most two children: a left one and a right one.", "need": "Lists are a line. Many things branch: folders, family trees, decisions. A binary tree is the simplest shape that branches, and most tree ideas start here.", "how": ["The top node is the root", "Each node points to a left child and a right child, or None", "A node with no children is a leaf", "Reading a list row by row, position i has children at 2i + 1 and 2i + 2"], "analogy": "a knockout bracket drawn upside down: each match feeds from two earlier matches below it.", "level": "Beginner", "needs": ["factorial"], "sims": ["bt-build"], "goals": ["Name root, child, parent and leaf", "Build a tree from a list row by row", "See that recursion builds a node, then its left, then its right"], "problem": "Turn the list 1, 2, 3, 4, 5, 6 into a tree, row by row.", "natural": "Draw it by hand, one row at a time, guessing who is whose child.", "limit": "By hand works for 6 items. For 6,000 you need a rule a program can follow.", "idea": "Use positions: the children of position i are 2i + 1 and 2i + 2. A function builds the node at i, then asks itself to build those two children.", "why": { "make": "Each list item becomes one node.", "left": "The left child comes from position 2i + 1.", "right": "The right child comes from position 2i + 2.", "none": "A position past the end of the list means no child: None.", "ret": "The finished subtree is handed back up to its parent." }, "pitfall": { "none": "Forgetting this check reads past the end of the list and crashes.", "left": "Using 2i and 2i + 1 only works if positions start at 1." }, "predict": [{ "at": "left", "opts": [{ "label": "There is an item: make a node", "tags": ["make"] }, { "label": "Past the end: None", "tags": ["none"] }], "q": "Is there an item at the left child's position?", "why": "Compare 2i + 1 with the length of the list." }], "cost": { "derive": ["Every item becomes a node once: n calls that make a node.", "Every empty child spot is one more call: n + 1 of them.", "2n + 1 calls in total: O(n). The tree holds n nodes: O(n) memory."], "space": "O(n)" }, "quiz": [{ "q": "Where are the children of position 1?", "opts": ["2 and 3", "3 and 4", "1 and 2", "4 and 5"], "a": 1, "why": "2 × 1 + 1 = 3 and 2 × 1 + 2 = 4." }, { "q": "What is a leaf?", "opts": ["The root", "A node with no children", "A node with one child", "An empty tree"], "a": 1, "why": "Both its children are None." }], "cheat": { "use": "Any data that branches: expressions, decisions, hierarchies.", "spot": "'root', 'left', 'right', 'children'.", "time": "O(n) to build or walk", "space": "O(n)", "mistakes": ["Forgetting the None check", "Mixing 0-based and 1-based child formulas", "Thinking every binary tree is sorted"], "related": ["Maximum depth of binary tree", "Invert binary tree", "Same tree"] }, "module": "trees" }, { "id": "bst", "title": "Binary search trees", "what": "A binary tree kept in order: everything on a node's left is smaller, everything on its right is bigger.", "need": "Searching an unsorted list means checking every item. In a search tree, each comparison throws away a whole side, like binary search.", "how": ["Start at the root", "Smaller than the node: go left", "Bigger: go right", "Insert at the empty spot you reach; search stops when it finds the value or hits an empty spot"], "analogy": "a library where each shelf sign says 'A to M this way, N to Z that way'. Every sign you pass halves the shelves left to search.", "level": "Intermediate", "needs": ["binary-tree", "binary-search"], "sims": ["bst-search"], "goals": ["Insert values by walking left or right", "Search along one path", "See how insert order changes the shape"], "problem": "Insert 8, 3, 10, 1, 6, 14, 4, 7, then check whether 7 is there.", "natural": "Keep the values in a list and check each one.", "limit": "That is up to n checks per search. A million values, a million checks.", "idea": "Walk down one path. Each comparison picks a side and skips the other side completely, so a bushy tree needs only about log₂ n comparisons.", "why": { "cmp": "Compare to choose a side: smaller left, bigger right.", "base": "insert walks down to the first empty spot, which is where the new value belongs; a node on the way only says which side to take.", "look": { "hit": "There is a node to look at, so compare it with the target.", "miss": "The search fell off the tree: the target is not in it." }, "hit": { "go": "Not equal, so the target can only be on one side.", "call": "Equal: found it." }, "go": "The target can only be on one side, so the other side is never visited.", "miss": "Reached an empty spot: the value is not in the tree." }, "pitfall": { "cmp": "Sending equal values to different sides at different times breaks the order.", "go": "Inserting already sorted values makes a long chain, and search becomes slow again." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Keep walking down", "tags": ["cmp"] }, { "label": "Found the empty spot", "tags": ["base"] }], "q": "Is there a node on that side, or an empty spot?", "why": "Look at which child the new value heads for." }], "cost": { "derive": ["Insert and search walk one path from the root: one comparison per level.", "A bushy tree with n nodes has about log₂ n levels: O(log n).", "Values inserted in sorted order make a chain of n levels: O(n). The cost is O(h), the height."], "space": "O(h)" }, "quiz": [{ "q": "In a search tree, where is the smallest value?", "opts": ["The root", "As far left as you can go", "As far right as you can go", "Any leaf"], "a": 1, "why": "Each step left finds something smaller." }, { "q": "Insert 1, 2, 3, 4, 5 in that order. What shape do you get?", "opts": ["Bushy and balanced", "A chain leaning right", "A chain leaning left", "A full tree"], "a": 1, "why": "Each value is bigger than all before it, so it always goes right." }], "cheat": { "use": "Sorted data you insert, delete and search often.", "spot": "'BST', 'kth smallest', 'validate', 'successor'.", "time": "O(h): O(log n) balanced, O(n) worst", "space": "O(h) for recursion", "mistakes": ["Forgetting sorted input makes a chain", "Only checking a node against its direct children when validating", "Mishandling duplicates"], "related": ["Search in a binary search tree", "Insert into a binary search tree", "Validate binary search tree"] }, "module": "trees" }, { "id": "preorder", "title": "Preorder traversal", "what": "Visiting a tree in the order: the node, then its whole left side, then its whole right side.", "need": "To copy a tree or write it down so it can be rebuilt, the parent must come before its children. Preorder gives exactly that order.", "how": ["Visit the node", "Walk its whole left side the same way", "Walk its whole right side the same way", "An empty spot does nothing"], "analogy": "reading a book's table of contents: the chapter title first, then its sections, then the next chapter.", "level": "Intermediate", "needs": ["binary-tree"], "sims": ["preorder"], "goals": ["Visit the node before its children", "Follow the call stack down and back up", "Compare with in-order and postorder"], "problem": "List the values of a search tree so that every parent comes before its children.", "natural": "Read the tree row by row.", "limit": "Row by row mixes different branches together, so you cannot copy one branch at a time.", "idea": "Visit, then recurse left, then recurse right. The call stack remembers where to come back to.", "why": { "visit": "Preorder visits the node the moment it arrives, before anything below it.", "left": "Then the whole left side, all the way down.", "right": "Then the whole right side.", "base": { "visit": "There is a node here, so visit it first.", "*": "An empty spot has nothing to visit: go back." } }, "pitfall": { "base": "Without this check the walk crashes on the first empty child.", "visit": "Putting the visit after the left call turns it into in-order." }, "predict": [{ "at": "base", "only": ["visit"], "var": "out", "q": "What will the output be after this node is visited?", "why": "In preorder a node is visited as soon as the walk arrives at it." }], "cost": { "derive": ["Each node is visited once: n visits.", "Each empty spot costs one quick call: n + 1.", "O(n) time. The call stack is as deep as the tree: O(h)."], "space": "O(h)" }, "quiz": [{ "q": "In preorder, which value comes first?", "opts": ["The smallest", "The root", "The leftmost leaf", "The largest"], "a": 1, "why": "The root is visited before anything below it." }, { "q": "Which order is: node, left, right?", "opts": ["In-order", "Preorder", "Postorder", "Level order"], "a": 1, "why": "'Pre' means the node comes before its children." }], "cheat": { "use": "Copying, serializing, printing a hierarchy top-down.", "spot": "'parent before children', 'clone', 'serialize'.", "time": "O(n)", "space": "O(h)", "mistakes": ["Forgetting the empty check", "Mixing up the three orders", "Using a queue instead of a stack"], "related": ["Binary tree preorder traversal", "Construct binary tree from preorder and inorder traversal", "Flatten binary tree to linked list"] }, "module": "trees" }, { "id": "postorder", "title": "Postorder traversal", "what": "Visiting a tree in the order: the whole left side, the whole right side, then the node.", "need": "Some answers need both children's answers first: sizes, heights, deleting a tree. Postorder finishes the children before the parent.", "how": ["Walk the whole left side", "Walk the whole right side", "Visit the node last", "An empty spot does nothing"], "analogy": "packing boxes inside boxes: you can only close the big box after every small box inside it is closed.", "level": "Intermediate", "needs": ["preorder"], "sims": ["postorder"], "goals": ["Visit a node only after both its sides", "See the root come out last", "Know when bottom-up order is needed"], "problem": "List the values so that every node comes after all the nodes below it.", "natural": "Use preorder and reverse it.", "limit": "Reversed preorder gives node, right, left reversed: the sides come out in the wrong order.", "idea": "Recurse left, recurse right, and only then visit. A node is finished only when everything under it is finished.", "why": { "left": "Finish the whole left side first.", "right": "Then finish the whole right side.", "visit": "Both sides are done, so now the node is visited.", "base": { "left": "There is a node here, so do its left side first.", "*": "An empty spot has nothing to visit: go back." } }, "pitfall": { "visit": "Visiting before the right call gives in-order instead.", "base": "Forgetting the empty check crashes on leaves." }, "predict": [{ "at": "base", "only": ["visit"], "var": "out", "q": "Which value is visited next?", "why": "A node is visited as soon as both its sides are finished." }], "cost": { "derive": ["Each node is visited once: n visits.", "Each empty spot costs one quick call: n + 1.", "O(n) time and O(h) call stack."], "space": "O(h)" }, "quiz": [{ "q": "In postorder, which value comes last?", "opts": ["The smallest", "The root", "A leaf", "The largest"], "a": 1, "why": "The root waits for everything below it." }, { "q": "Which job needs postorder?", "opts": ["Printing in sorted order", "Working out every node's height", "Copying top-down", "Reading row by row"], "a": 1, "why": "A height needs both children's heights first." }], "cheat": { "use": "Bottom-up answers: heights, sizes, deleting, evaluating expression trees.", "spot": "'children first', 'bottom-up', 'delete tree'.", "time": "O(n)", "space": "O(h)", "mistakes": ["Visiting too early", "Reversing preorder and expecting postorder", "Forgetting the empty check"], "related": ["Binary tree postorder traversal", "Delete nodes and return forest", "Binary tree maximum path sum"] }, "module": "trees" }, { "id": "level-order", "title": "Level-order traversal", "what": "Visiting a tree one row at a time, from the top row down, left to right.", "need": "Questions like 'what does each row hold', 'what is visible from the right' or 'what is the nearest leaf' are about rows. Going deep first mixes rows up.", "how": ["Put the root in a queue", "Count how many nodes the queue holds: that is one row", "Take that many from the front, adding their children to the back", "Repeat until the queue is empty"], "analogy": "a family photo taken generation by generation: grandparents, then parents, then children.", "level": "Intermediate", "needs": ["binary-tree", "queue-ops"], "sims": ["level-order"], "goals": ["Use a queue to read rows in order", "Know where one row ends", "Compare with going deep first"], "problem": "List a tree's values row by row: [[8], [3, 10], [1, 6, 14], [4, 7, 13]].", "natural": "Use preorder and sort by depth afterwards.", "limit": "That needs a depth per node and a sort: extra work and extra memory, O(n log n).", "idea": "A queue is first in, first out. Children join the back while their parent's row is being read, so each row is fully read before the next starts.", "why": { "loop": "The queue's size right now is exactly the number of nodes in this row.", "pop": "Take the next node from the front.", "kids": "Its children join the back of the queue: they belong to the next row.", "level": "This row is done." }, "pitfall": { "loop": "Reading q's size inside the inner loop, as children are added, mixes two rows.", "pop": "Using a list and pop(0) makes each take cost O(n). Use a deque." }, "predict": [{ "at": "kids", "opts": [{ "label": "More in this row", "tags": ["pop"] }, { "label": "The row is done", "tags": ["level"] }], "q": "Is this row finished?", "why": "Compare how many were taken with the row's size." }], "cost": { "derive": ["Each node joins the queue once and leaves once: O(n).", "The queue holds at most one full row: O(w), the widest row, up to about n / 2."], "space": "O(w)" }, "quiz": [{ "q": "Which structure keeps the rows in order?", "opts": ["A stack", "A queue", "A set", "A heap"], "a": 1, "why": "First in, first out: the oldest row leaves first." }, { "q": "How do you know where a row ends?", "opts": ["Look for None", "Count the queue before starting the row", "Use depth labels", "You cannot"], "a": 1, "why": "At that moment the queue holds exactly one row." }], "cheat": { "use": "Rows, nearest nodes, shortest paths in trees.", "spot": "'level', 'row', 'right side view', 'minimum depth'.", "time": "O(n)", "space": "O(w)", "mistakes": ["pop(0) on a list", "Not fixing the row size first", "Pushing None children"], "related": ["Binary tree level order traversal", "Binary tree right side view", "Minimum depth of binary tree"] }, "module": "trees" }, { "id": "tree-height", "title": "Tree height and depth", "what": "Depth is how far a node is from the root. Height is how many nodes the longest path down from a node has.", "need": "Every tree cost depends on height: a search, an insert, the call stack. Knowing how to measure it tells you whether a tree is fast or slow.", "how": ["An empty spot has height 0", "Ask the left side for its height", "Ask the right side for its height", "Your height is 1 + the taller side"], "analogy": "a company chart. Your depth is how many bosses are above you. A manager's height is the longest chain of people below them, counting themselves.", "level": "Intermediate", "needs": ["postorder"], "sims": ["tree-height"], "goals": ["Tell depth from height", "Combine two children's answers into one", "See sorted inserts make a tall tree"], "problem": "How tall is the search tree built from 8, 3, 10, 1, 6, 14, 4, 7, 13?", "natural": "Walk every path from the root to a leaf and count, keeping the longest.", "limit": "Paths overlap: the nodes near the root are counted once per path below them.", "idea": "Each node only needs two numbers: its children's heights. Work bottom-up and each node is visited once.", "why": { "base": "An empty spot adds nothing: height 0.", "left": "Get the left side's height first.", "right": "Then the right side's height.", "ret": "Take the taller side and add 1 for this node." }, "pitfall": { "base": "Returning -1 here counts edges instead of nodes. Either is fine, but stay consistent.", "ret": "Adding both sides' heights gives the path through this node, not its height." }, "predict": [{ "at": "left", "opts": [{ "label": "An empty spot: height 0", "tags": ["base"] }, { "label": "A real node: ask its sides", "tags": ["left"] }], "q": "What does the left side turn out to be?", "why": "Look at whether this node has a left child." }], "cost": { "derive": ["Each node is visited once: O(n).", "The call stack is as deep as the tree: O(h).", "h is about log₂ n for a bushy tree and n for a chain."], "space": "O(h)" }, "quiz": [{ "q": "Left side is 2 tall, right side is 3 tall. How tall is the node?", "opts": ["3", "4", "5", "6"], "a": 1, "why": "1 + the taller side: 1 + 3." }, { "q": "What is the root's depth?", "opts": ["0", "1", "The height", "It depends"], "a": 0, "why": "Nothing is above it." }], "cheat": { "use": "Any bottom-up tree measure: height, diameter, balance.", "spot": "'maximum depth', 'height', 'longest path'.", "time": "O(n)", "space": "O(h)", "mistakes": ["Mixing node count and edge count", "Adding both sides instead of taking the larger", "Forgetting the empty case"], "related": ["Maximum depth of binary tree", "Diameter of binary tree", "Minimum depth of binary tree"] }, "module": "trees" }, { "id": "balanced-tree", "title": "Balanced trees", "what": "A tree where, at every node, the left and right sides differ in height by at most 1.", "need": "A balanced tree stays about log₂ n tall, so search and insert stay fast. An unbalanced one can turn into a chain and be as slow as a list.", "how": ["Work bottom-up", "Each node gets its two children's heights", "If they differ by more than 1, report -1 (not balanced)", "Otherwise report 1 + the taller side"], "analogy": "a mobile hanging over a baby's cot. Every bar must hang level, not just the top one.", "level": "Advanced", "needs": ["tree-height"], "sims": ["balanced"], "goals": ["Check balance at every node, not just the root", "Pass a 'not balanced' signal upward", "Do it in one pass"], "problem": "Is the search tree built from 8, 3, 10, 1, 6, 14, 4 balanced?", "natural": "At every node, measure the left and right heights from scratch and compare.", "limit": "Measuring a height costs the size of that subtree. Doing it at every node is O(n²) on a chain.", "idea": "Return the height and the verdict together: a height, or -1 for 'not balanced below me'. One bottom-up pass, O(n).", "why": { "cmp": { "bad": "A side is unbalanced, or the two heights differ by more than 1: this subtree is not balanced.", "ret": "Both sides are balanced and their heights are at most 1 apart: balanced here." }, "bad": "-1 travels up and tells every ancestor the tree is not balanced.", "ret": "Balanced here: report the real height." }, "pitfall": { "cmp": "Only checking the root misses a lopsided branch lower down.", "bad": "Forgetting to pass -1 upward lets a parent think everything is fine." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Balanced here", "tags": ["ret"] }, { "label": "Not balanced", "tags": ["bad"] }], "q": "Is this node balanced?", "why": "Compare the two heights, and check neither side said -1." }], "cost": { "derive": ["Each node is visited once and does constant work: O(n).", "Measuring heights separately at every node would cost O(n²) on a chain.", "The call stack is O(h)."], "space": "O(h)" }, "quiz": [{ "q": "Heights 1 and 3. Balanced here?", "opts": ["Yes", "No", "Only if the root", "It depends on the values"], "a": 1, "why": "They differ by 2." }, { "q": "Why return -1 instead of a separate yes or no?", "opts": ["It is faster to type", "One number carries both the height and the verdict", "Python needs it", "No reason"], "a": 1, "why": "So the check stays a single pass." }], "cheat": { "use": "Checking balance; understanding why AVL and red-black trees exist.", "spot": "'height-balanced', 'differ by more than one'.", "time": "O(n)", "space": "O(h)", "mistakes": ["Checking only at the root", "Recomputing heights at each node", "Not passing -1 upward"], "related": ["Balanced binary tree", "Convert sorted array to binary search tree"] }, "module": "trees" }, { "id": "lca", "title": "Lowest common ancestor", "what": "The lowest node that has two given nodes, p and q, both at or below it.", "need": "Family trees, folder paths, network routes: 'where do these two paths join?' is a common question, and it has a neat one-pass answer.", "how": ["If you are p or q, report yourself", "Ask the left side and the right side", "If both found something, you are the answer", "Otherwise pass up whatever one side found"], "analogy": "two cousins tracing their families upwards. The first relative that both of them reach is their closest common ancestor.", "level": "Advanced", "needs": ["postorder"], "sims": ["lca"], "goals": ["Combine answers from two sides", "Stop early at p or q", "Explain why the first node hearing from both sides is the lowest"], "problem": "In the search tree from 8, 3, 10, 1, 6, 14, 4, 7, 13, where do the paths to 4 and 7 meet?", "natural": "Write down the path from the root to p and the path to q, then find the last node they share.", "limit": "That needs two walks and two stored paths. It works, but takes extra memory and more code.", "idea": "One walk. Each call reports p, q, the answer, or nothing. The first node that hears from both sides is where the two paths split, so it is the lowest common ancestor.", "why": { "self": { "left": "This node is neither p nor q, so search both sides below it.", "*": "Landing on p or q: report it, and do not look below." }, "both": { "one": "Not both sides found something, so this node does not join them.", "*": "One side found p, the other q: this node joins them." }, "one": "Only one side found something: pass it up.", "base": "An empty spot found nothing." }, "pitfall": { "self": "This version assumes both p and q are in the tree.", "both": "Checking the node's own value here instead of the two answers misses the meeting point." }, "predict": [{ "at": "self", "opts": [{ "label": "Neither: ask both sides", "tags": ["left"] }, { "label": "It is p or q: report it up", "tags": ["right", "both", "call"] }], "q": "Is this node p or q?", "why": "Compare its value with p and q." }], "cost": { "derive": ["At most every node is visited once: O(n).", "The walk stops below p or q, so often less.", "The call stack is O(h)."], "space": "O(h)" }, "quiz": [{ "q": "If p is above q in the same branch, what is the answer?", "opts": ["The root", "p", "q", "Their parent"], "a": 1, "why": "p is an ancestor of q and of itself." }, { "q": "Left side reports 4, right side reports 7. What does this node do?", "opts": ["Report 4", "Report 7", "Report itself", "Report None"], "a": 2, "why": "Both sides found one: this node is where they meet." }], "cheat": { "use": "Where two nodes' paths meet; distances between nodes.", "spot": "'common ancestor', 'meet', 'distance between two nodes'.", "time": "O(n)", "space": "O(h)", "mistakes": ["Forgetting the early stop at p or q", "Assuming values are unique without checking", "Using the search-tree shortcut on a plain tree"], "related": ["Lowest common ancestor of a binary tree", "Lowest common ancestor of a binary search tree"] }, "module": "trees" }, { "id": "tree-serial", "title": "Tree serialization", "what": "Turning a tree into a line of text, and back, without losing its shape.", "need": "To save a tree to a file or send it over a network it must become text. Values alone are not enough: the empty spots must be written too.", "how": ["Walk the tree in preorder", "Write each node's value", "Write # for every empty spot", "Reading back in the same order rebuilds the same tree"], "analogy": "writing down a recipe's steps with 'nothing here' notes, so someone else can rebuild the exact same dish.", "level": "Advanced", "needs": ["preorder"], "sims": ["serialize"], "goals": ["Write values in preorder", "Mark empty spots", "Explain why the markers make the text enough"], "problem": "Write the tree from 8, 3, 10, 1, 6, 14 as one line so it can be rebuilt exactly.", "natural": "Write the values in preorder: 8, 3, 1, 6, 10, 14.", "limit": "Many different trees give that same list. Without markers you cannot tell where a branch stops.", "idea": "Add # for every empty spot. Then the reader always knows when a branch ends, and one walk in the same order rebuilds the exact shape.", "why": { "val": "The node comes first, so the reader can create it before its children.", "none": "# says 'nothing here', which closes that branch.", "left": "Then the whole left side.", "right": "Then the whole right side." }, "pitfall": { "none": "Skipping the # markers makes the text ambiguous.", "val": "Joining values without a separator mixes up 1, 2 and 12." }, "predict": [{ "at": "left", "opts": [{ "label": "A value gets written", "tags": ["val"] }, { "label": "A # gets written", "tags": ["none"] }], "q": "What is written for the left child?", "why": "Look at whether the left child exists." }], "cost": { "derive": ["n values and n + 1 markers: 2n + 1 tokens.", "One visit per node and per empty spot: O(n) time and O(n) text."], "space": "O(n)" }, "quiz": [{ "q": "How many # markers does a tree with 5 nodes have?", "opts": ["5", "6", "10", "It depends"], "a": 1, "why": "A tree of n nodes has n + 1 empty spots." }, { "q": "Why are the markers needed?", "opts": ["To look nice", "So the reader knows where each branch ends", "To save space", "For sorting"], "a": 1, "why": "Without them many shapes give the same text." }], "cheat": { "use": "Saving, sending, comparing or copying trees.", "spot": "'serialize', 'encode', 'decode', 'same shape'.", "time": "O(n)", "space": "O(n)", "mistakes": ["No empty markers", "No separator", "Reading back in a different order"], "related": ["Serialize and deserialize binary tree", "Subtree of another tree", "Find duplicate subtrees"] }, "module": "trees" }, { "id": "trie", "title": "Tries", "what": "A tree of letters where words with the same beginning share the same path.", "need": "Autocomplete, spell checkers and word games ask 'which words start with this?'. A trie answers in a few steps, however many words it holds.", "how": ["Start at the root", "For each letter, follow the child for it, making one if needed", "Each node counts the words that pass through it", "To count a prefix, walk its letters and read the count"], "analogy": "a phone's contact search: type 'ca' and only the names starting with those letters stay.", "level": "Advanced", "needs": ["hash-table", "binary-tree"], "sims": ["trie"], "goals": ["Share beginnings between words", "Walk one letter per step", "Count words by prefix in O(length)"], "problem": "Store car, cat, cart, dog, do, then count the words starting with ca.", "natural": "Keep a list of words and check each one with startswith.", "limit": "That reads every word for every question. 100,000 words, 100,000 checks per keystroke.", "idea": "Store letters as a path. Words that start the same share nodes. A prefix question is a walk of its own length, and the node there already knows the count.", "why": { "look": { "new": "This node has no child for this letter yet, so make one.", "walk": "This node already has a child for this letter: reuse it." }, "new": "No: make one. A new branch starts here.", "walk": "Step down, and count one more word through this node.", "step": "While counting, a missing letter means no word has this prefix.", "ret": "The node at the end of the prefix holds the answer." }, "pitfall": { "walk": "Forgetting to add 1 to the count on the way down gives wrong prefix counts.", "miss": "Returning the root's count when a letter is missing counts every word." }, "predict": [{ "at": "look", "opts": [{ "label": "Make a new node", "tags": ["new"] }, { "label": "Reuse the existing one", "tags": ["walk"] }], "q": "Is there already a node for this letter?", "why": "An earlier word may have started the same way." }], "cost": { "derive": ["Inserting a word of L letters takes L lookups: O(L).", "Counting a prefix of m letters takes at most m lookups: O(m).", "Neither depends on the number of words. Memory: one node per distinct prefix."], "space": "O(total letters)" }, "quiz": [{ "q": "car and cart share how many nodes (not counting the root)?", "opts": ["0", "2", "3", "4"], "a": 2, "why": "c, a and r are shared." }, { "q": "What does a node's count mean here?", "opts": ["Its depth", "How many words pass through it", "How many children it has", "Its letter's position"], "a": 1, "why": "It goes up by one for each word inserted through it." }], "cheat": { "use": "Prefix questions: autocomplete, word search, dictionaries.", "spot": "'prefix', 'starts with', 'word dictionary'.", "time": "O(L) per word", "space": "O(total letters)", "mistakes": ["Not marking or counting word ends", "Making a new child when one exists", "Returning the wrong node's count"], "related": ["Implement trie", "Word search II", "Design add and search words data structure"] }, "module": "trees" }, { "id": "min-heap", "title": "Min heaps", "what": "A list read as a tree, where every parent is at most as big as its children. The smallest value is always at the front.", "need": "Many jobs only ever want the smallest item next: the nearest task, the cheapest route. A min heap gives it instantly and stays cheap to update.", "how": ["Store the tree in a plain list", "The children of position i are 2i + 1 and 2i + 2", "Rule: a parent is never bigger than its children", "So position 0 holds the smallest value"], "analogy": "a sports ladder where every player must be ranked above the ones they beat. The champion is always at the top, but the rest are only partly ordered.", "level": "Intermediate", "needs": ["binary-tree"], "sims": ["min-heap"], "goals": ["Read a list as a tree", "Check the heap rule parent by parent", "Know that a heap is not fully sorted"], "problem": "Is [1, 3, 2, 7, 4, 5, 8] a min heap?", "natural": "Check whether the list is sorted.", "limit": "A heap does not need to be sorted. [1, 3, 2] is a heap but not sorted; asking for sorted is stricter than needed and more expensive to keep.", "idea": "Only compare each parent with its own two children. If no child is smaller than its parent, it is a heap.", "why": { "loop": "Only the first half of the list has children.", "cmp": { "bad": "This child is smaller than its parent: the heap rule is broken.", "*": "This child is not smaller than its parent, or does not exist: the rule holds here." }, "bad": "One broken parent is enough: not a heap.", "ok": "Every parent passed, so the front holds the smallest value." }, "pitfall": { "cmp": "Comparing brothers and sisters with each other: the heap rule says nothing about them.", "loop": "Using 2i and 2i + 1 is for lists that start at position 1." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Fine: keep checking", "tags": ["cmp", "loop", "ok"] }, { "label": "Broken: not a heap", "tags": ["bad"] }], "q": "What happens after this comparison?", "why": "Look at whether the child is smaller than its parent." }], "cost": { "derive": ["There are n - 1 parent-child pairs, and each is compared once at most.", "O(n) time, nothing extra kept: O(1) memory."], "space": "O(1)" }, "quiz": [{ "q": "Which value is always at position 0 of a min heap?", "opts": ["The largest", "The smallest", "The middle one", "The last inserted"], "a": 1, "why": "Every parent is at most its children, all the way up." }, { "q": "Is [1, 5, 2, 6, 7, 3] a min heap?", "opts": ["Yes", "No"], "a": 0, "why": "1 ≤ 5 and 2; 5 ≤ 6 and 7; 2 ≤ 3." }], "cheat": { "use": "Always needing the smallest item next.", "spot": "'smallest', 'next', 'k closest', 'schedule'.", "time": "O(1) to read the smallest", "space": "O(n)", "mistakes": ["Thinking a heap is sorted", "Wrong child formula", "Comparing siblings"], "related": ["Kth largest element in an array", "Last stone weight"] }, "module": "heaps" }, { "id": "max-heap", "title": "Max heaps", "what": "The same heap rule turned round: every parent is at least as big as its children, so the largest value is at the front.", "need": "When the job is 'always the biggest next' (the highest bid, the heaviest stone), a max heap gives it instantly.", "how": ["Push: add at the end, swap up while bigger than the parent", "Pop: take the top, move the last value up", "Sink it: swap with the bigger child while smaller", "The largest is always at position 0"], "analogy": "a pile of job applications where the strongest always ends up on top, without sorting the rest of the pile.", "level": "Intermediate", "needs": ["min-heap"], "sims": ["max-heap-ops"], "goals": ["Push and pop on a max heap", "Swap with the bigger child, not the smaller", "Know how Python makes a max heap from heapq"], "problem": "Run push 5, 1, 8, 3, pop, push 9, 2, pop, pop. What comes out?", "natural": "Keep a list and scan it for the largest on every pop.", "limit": "Every pop reads the whole list: O(n) each.", "idea": "Keep a max heap: both push and pop walk one path, about log₂ n swaps.", "why": { "up": { "swapup": "The new value is bigger than its parent, which breaks the max rule: swap it up.", "*": "The value is at the top, or not bigger than its parent: the max rule holds, so it stays." }, "swapup": "The new value climbs one level.", "down": "Find the bigger child: that is who should be on top here.", "swapdn": "The smaller value sinks one level.", "ret": "Nothing below is bigger: the heap is fixed." }, "pitfall": { "down": "Swapping with the smaller child breaks the rule for the other child.", "up": "Python's heapq is a min heap only: push -x and negate when you pop to fake a max heap." }, "predict": [{ "at": "up", "opts": [{ "label": "Swap up", "tags": ["swapup"] }, { "label": "Stay put", "tags": ["add", "top", "call"] }], "q": "Does the new value climb?", "why": "Compare it with its parent." }], "cost": { "derive": ["The heap is about log₂ n levels tall.", "Push and pop each move along one path: O(log n).", "Reading the largest is O(1)."], "space": "O(n)" }, "quiz": [{ "q": "When popping, which child does the value swap with?", "opts": ["The smaller", "The bigger", "The left one always", "Either"], "a": 1, "why": "The bigger one is the only one allowed above the other." }, { "q": "How do you make a max heap with Python's heapq?", "opts": ["heapq.maxheap()", "Push -x, and negate on pop", "Sort first", "It cannot be done"], "a": 1, "why": "The smallest -x is the largest x." }], "cheat": { "use": "Always needing the largest next.", "spot": "'largest', 'highest', 'k smallest' (keep a max heap of size k).", "time": "O(log n) push and pop, O(1) peek", "space": "O(n)", "mistakes": ["Swapping with the smaller child", "Forgetting to negate in Python", "Popping an empty heap"], "related": ["Last stone weight", "K closest points to origin"] }, "module": "heaps" }, { "id": "priority-queue", "title": "Priority queues", "what": "A waiting line where the most important item is always served next, not the one that arrived first.", "need": "Hospitals, task schedulers, route finders: all need 'most urgent next'. A heap does it in O(log n) per arrival or departure.", "how": ["Each item gets a priority (lower = sooner here)", "Push items as they arrive", "Pop always gives the most urgent", "Add the arrival number to break ties fairly"], "analogy": "a hospital emergency room: the most urgent patient is seen first, and among equally urgent patients, whoever arrived first.", "level": "Intermediate", "needs": ["min-heap"], "sims": ["pq-tasks"], "goals": ["Use heapq or PriorityQueue in real code", "Break ties with an arrival number", "Know the cost of each operation"], "problem": "Patients arrive with urgencies 3, 1, then a doctor frees up, then 2, 1, 3 arrive, then three doctors free up. In what order are they seen?", "natural": "Keep the patients in a list sorted by urgency, inserting each in its place.", "limit": "Each arrival may shift the whole list: O(n) per arrival.", "idea": "Keep (urgency, arrival, name) in a heap. heappush and heappop are O(log n), and tuples compare urgency first, then arrival.", "why": { "ev": { "pop": "A '-' means a doctor is free: the most urgent patient is served.", "push": "Not a '-': a new patient arrives.", "*": "Each event is either an arrival or a free doctor." }, "push": "The new patient rises past anyone less urgent.", "pop": "The front is always the most urgent, earliest arrival." }, "pitfall": { "push": "Leaving out the arrival number makes ties compare names, which is not fair.", "pop": "Popping an empty queue crashes: check first." }, "predict": [{ "at": "ev", "only": ["pop"], "var": "served", "q": "Who is seen next?", "why": "The lowest urgency, and among equals the earliest arrival." }], "cost": { "derive": ["heappush walks up one path: O(log n).", "heappop walks down one path: O(log n).", "Peeking at the front is O(1)."], "space": "O(n)" }, "quiz": [{ "q": "Two patients both have urgency 1. Who goes first?", "opts": ["The one with the earlier name", "Whoever arrived first", "Random", "Whoever arrived last"], "a": 1, "why": "The arrival number is the second thing compared." }, { "q": "What does Java use for a priority queue?", "opts": ["ArrayDeque", "PriorityQueue", "TreeSet only", "LinkedList"], "a": 1, "why": "java.util.PriorityQueue is a binary heap." }], "cheat": { "use": "Most urgent next: scheduling, events, Dijkstra, merging.", "spot": "'priority', 'next most', 'earliest deadline'.", "time": "O(log n) push and pop", "space": "O(n)", "mistakes": ["No tie-breaker", "Using a sorted list", "Popping when empty"], "related": ["Task scheduler", "Process tasks using servers", "Single-threaded CPU"] }, "module": "heaps" }, { "id": "heapify", "title": "Heapify", "what": "Turning any list into a heap in place, by fixing parents from the bottom up.", "need": "Pushing n values one by one costs O(n log n). Heapify builds the same kind of heap in O(n), which matters for big lists.", "how": ["Leaves are already tiny heaps", "Start at the last parent", "Sink it until it is no bigger than its children", "Move to the previous parent, up to the root"], "analogy": "tidying a company chart from the bottom: fix each small team first, then the departments above them, then the top.", "level": "Advanced", "needs": ["heap-delete"], "sims": ["heapify"], "naive": "heap-push", "goals": ["Fix parents from the last one up", "Reuse sift-down", "Explain why it is O(n)"], "problem": "Turn [9, 5, 7, 1, 8, 2, 6, 3] into a min heap.", "natural": "Start with an empty heap and push the values one by one. Watch the swaps add up in the natural approach.", "limit": "Each push may climb log₂ n levels: O(n log n) in the worst case.", "idea": "Half the values are leaves and never move. Most of the rest are near the bottom and sink only a level or two. That adds up to less than n swaps.", "why": { "loop": "Everything after this position is already a small heap.", "sift": "Compare the value with its children.", "cmp": "Is this child smaller than the smallest so far? If so, it becomes the smallest.", "swap": "The smaller child moves up; the value sinks a level.", "stop": "Smaller than both children: this small heap is fixed." }, "pitfall": { "loop": "Starting from the root goes the wrong way: the parts below must already be heaps.", "swap": "Swapping with the bigger child breaks the rule for the other one." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Swap down", "tags": ["swap"] }, { "label": "Stop here", "tags": ["stop"] }, { "label": "Check the other child", "tags": ["cmp"] }], "q": "What happens next?", "why": "Look for a child smaller than the value." }], "cost": { "derive": ["About n/2 values are leaves: 0 swaps.", "About n/4 can sink 1 level, n/8 two levels, and so on.", "n/4 · 1 + n/8 · 2 + n/16 · 3 + … is less than n: O(n)."], "space": "O(1)" }, "quiz": [{ "q": "Which position does heapify start from?", "opts": ["0", "The last position", "The last parent, n // 2 - 1", "The middle"], "a": 2, "why": "Positions after it are leaves." }, { "q": "Why is heapify faster than pushing one by one?", "opts": ["It uses less memory", "Most values sit near the bottom and barely move", "It sorts first", "It is not faster"], "a": 1, "why": "Only a few values have far to sink." }], "cheat": { "use": "Building a heap from data you already have: heapq.heapify(list).", "spot": "'build a heap', 'heap sort', 'top k from a big list'.", "time": "O(n)", "space": "O(1)", "mistakes": ["Starting at the root", "Sinking with the wrong child", "Thinking it costs n log n"], "related": ["Kth largest element in an array", "Sort an array"] }, "module": "heaps" }, { "id": "heap-insert", "title": "Heap insertion", "what": "Adding a value to a heap: put it at the end, then let it climb while it is smaller than its parent.", "need": "A heap must stay a heap after every insert, without sorting it again. Climbing one path keeps the cost at about log₂ n.", "how": ["Append the value in the first free spot", "Compare it with its parent", "If smaller, swap and repeat", "Stop at the top or when the parent is not bigger"], "analogy": "a new player joining a ranking ladder at the bottom, then challenging the player above until they lose a match.", "level": "Intermediate", "needs": ["min-heap"], "sims": ["heap-push"], "goals": ["Keep the tree complete by adding at the end", "Climb by swapping with the parent", "Count the worst case"], "problem": "Push 5, 3, 8, 1, 9, 2, 6 into an empty min heap.", "natural": "Append the value and sort the whole list again.", "limit": "Sorting costs O(n log n) per insert, when only one value is out of place.", "idea": "Only the new value can break the rule, and only along the path to the root. Swap it up that one path.", "why": { "add": "The first free spot keeps the tree full from left to right.", "loop": { "cmp": "The value is not at the top yet, so compare it with its parent.", "*": "The value reached the top: there is no parent left to compare with." }, "cmp": { "swap": "The parent is bigger than the new value, which breaks the min rule: swap them and climb.", "*": "The parent is not bigger: the rule holds, so the climb stops." }, "swap": "Parent bigger: swap, the new value moves up a level." }, "pitfall": { "cmp": "Using < instead of <= keeps swapping equal values for no reason.", "add": "Inserting at the front shifts everything: always add at the end." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Swap up", "tags": ["swap"] }, { "label": "Stay here", "tags": ["add", "call"] }], "q": "Does the new value move up?", "why": "Compare it with its parent." }], "cost": { "derive": ["A heap of n values has about log₂ n levels.", "The new value climbs at most one level per comparison: O(log n).", "n inserts: O(n log n)."], "space": "O(n)" }, "quiz": [{ "q": "Where does a new value go first?", "opts": ["The top", "The first free spot at the end", "Its sorted place", "Anywhere"], "a": 1, "why": "That keeps the tree complete." }, { "q": "Inserting into a heap of 1,000 values takes at most about how many swaps?", "opts": ["1,000", "500", "10", "1"], "a": 2, "why": "log₂ 1,000 is about 10." }], "cheat": { "use": "Adding to any heap or priority queue.", "spot": "'push', 'add', 'offer'.", "time": "O(log n)", "space": "O(1) extra", "mistakes": ["Re-sorting after insert", "Wrong parent formula", "Swapping equal values"], "related": ["Kth largest element in a stream", "Seat reservation manager"] }, "module": "heaps" }, { "id": "heap-delete", "title": "Heap deletion", "what": "Taking the top value out of a heap: move the last value into its place, then let it sink.", "need": "Popping the smallest must leave a valid heap behind, without sorting. Sinking along one path does it in about log₂ n steps.", "how": ["Take the top value", "Move the last value into the top spot", "Swap it with its smaller child while it is bigger", "Stop when both children are bigger or there are none"], "analogy": "when the champion retires, the newest player is put at the top and loses challenge matches until they reach their real level.", "level": "Intermediate", "needs": ["heap-insert"], "sims": ["heap-pop"], "goals": ["Fill the hole with the last value", "Sink by swapping with the smaller child", "See that repeated pops come out sorted"], "problem": "Pop every value from the min heap [1, 3, 2, 7, 4, 5, 8].", "natural": "Remove the first item and shift everything left.", "limit": "Shifting costs O(n), and the rest may not be a heap any more.", "idea": "Move the last value to the top: the tree stays complete. Then only that value is out of place, so it sinks one path.", "why": { "top": "The smallest is always at the top.", "move": "The last value fills the hole, keeping the tree complete.", "sift": "Compare the sinking value with its children.", "cmp": "Is this child smaller than the smallest so far? If so, it becomes the smallest.", "swap": "The smaller child moves up; the value sinks.", "stop": "No smaller child: the heap is fixed.", "ret": "Hand back the old top." }, "pitfall": { "swap": "Swapping with the bigger child leaves a smaller value below a bigger one.", "move": "Removing from the front of a list shifts everything: move the last value instead." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Swap down", "tags": ["swap"] }, { "label": "Stop here", "tags": ["stop"] }, { "label": "Check the other child", "tags": ["cmp"] }], "q": "What happens next?", "why": "Is any child smaller than the sinking value?" }], "cost": { "derive": ["The value sinks at most log₂ n levels.", "Up to two comparisons per level: O(log n) per pop.", "Popping all n values: O(n log n), in sorted order."], "space": "O(1)" }, "quiz": [{ "q": "Which value fills the hole at the top?", "opts": ["The smaller child", "The last value in the list", "The largest", "Nothing"], "a": 1, "why": "That keeps the tree complete." }, { "q": "Popping a min heap until empty gives the values in what order?", "opts": ["Random", "Smallest first", "Largest first", "Insertion order"], "a": 1, "why": "Each pop takes the smallest left." }], "cheat": { "use": "Removing the top of any heap or priority queue.", "spot": "'pop', 'poll', 'extract min'.", "time": "O(log n)", "space": "O(1)", "mistakes": ["Swapping with the wrong child", "Shifting the list", "Popping an empty heap"], "related": ["Last stone weight", "Sort an array"] }, "module": "heaps" }, { "id": "top-k", "title": "Top-K problems", "what": "Finding the k largest (or smallest) values without sorting everything.", "need": "With a million scores and k = 10, sorting all million is wasted work. A heap of size k does it while reading the scores once.", "how": ["Keep a min heap of at most k values", "Fill it with the first k", "For each next value, compare it with the heap's top (the weakest kept)", "If bigger, replace the top"], "analogy": "a talent show that only has k chairs. A new act takes a chair only if it is better than the weakest act sitting.", "level": "Advanced", "needs": ["min-heap"], "sims": ["top-k"], "goals": ["Use a min heap to keep the largest", "Compare with the weakest kept value", "Explain O(n log k)"], "problem": "Find the 3 largest of 4, 1, 7, 3, 8, 5, 9, 2, 6.", "natural": "Sort everything and take the last 3.", "limit": "Sorting is O(n log n) and needs all n values at once. On a stream that never ends, you cannot.", "idea": "Only k values matter at any time. Keep them in a min heap, whose top is the one to beat.", "why": { "check": { "push": "The heap has room, so every value gets in.", "cmp": "The heap is full, so this value must beat the weakest kept one to get in." }, "push": "Room left: push it.", "cmp": { "swap": "Bigger than the weakest kept value, so it replaces it.", "*": "Not bigger than the weakest kept value, so it is left out." }, "swap": "Bigger: it replaces the weakest.", "ret": "The heap holds the k largest; sort just those k." }, "pitfall": { "cmp": "Using a max heap here keeps the wrong values: the top must be the weakest of the kept ones.", "swap": "Pushing without popping lets the heap grow past k." }, "predict": [{ "at": "cmp", "opts": [{ "label": "It gets in", "tags": ["swap"] }, { "label": "Skip it", "tags": ["check", "ret"] }], "q": "Does this value beat the weakest kept one?", "why": "Compare it with the heap's top." }], "cost": { "derive": ["n values, each compared with the top once: n comparisons.", "Each heap change costs log₂ k.", "O(n log k) time, O(k) memory."], "space": "O(k)" }, "quiz": [{ "q": "To keep the k largest, which heap?", "opts": ["Max heap", "Min heap", "Either", "No heap"], "a": 1, "why": "Its top is the smallest kept value, the one to beat." }, { "q": "n = 1,000,000 and k = 10. Roughly how many heap steps per value?", "opts": ["20", "About 3", "1,000", "1,000,000"], "a": 1, "why": "log₂ 10 is about 3." }], "cheat": { "use": "k largest, k smallest, k most frequent, k closest.", "spot": "'top k', 'k largest', 'k closest', 'k most frequent'.", "time": "O(n log k)", "space": "O(k)", "mistakes": ["Wrong heap direction", "Letting the heap grow past k", "Sorting everything anyway"], "related": ["Kth largest element in an array", "Top k frequent elements", "K closest points to origin"] }, "module": "heaps" }, { "id": "k-way-merge", "title": "K-way merging", "what": "Merging several sorted lists into one sorted list, using a small heap of their front values.", "need": "Databases and search engines merge many sorted runs at once. Merging them two at a time copies values again and again.", "how": ["Push each list's first value into a min heap", "Pop the smallest: it goes to the output", "Push the next value from the same list", "Stop when the heap is empty"], "analogy": "several checkout queues each sorted by arrival. A single clerk always serves whoever has waited longest among the people at the front.", "level": "Advanced", "needs": ["priority-queue", "merge-ll"], "sims": ["k-merge"], "goals": ["Keep one value per list in the heap", "Remember which list a value came from", "Explain O(N log k)"], "problem": "Merge [1, 4, 7], [2, 5, 8] and [3, 6, 9].", "natural": "Merge the first two lists, then merge the result with the third, and so on.", "limit": "Early values get copied again in every round. With k lists of n values that is about n·k² copies.", "idea": "The next smallest value must be the front of some list. A heap of the k fronts finds it in log₂ k steps.", "why": { "seed": "Every list's front value is a candidate for the smallest.", "pop": "The heap gives the smallest front value.", "next": { "push": "That list has another value, so its next value becomes a candidate.", "*": "That list is used up, so nothing new joins the heap." }, "push": "Its next value becomes that list's new front." }, "pitfall": { "push": "Pushing the next value from the wrong list breaks the order.", "seed": "An empty list has no front value: skip it." }, "predict": [{ "at": "next", "opts": [{ "label": "Push the next value", "tags": ["push"] }, { "label": "That list is used up", "tags": ["loop", "ret"] }], "q": "Does that list have more values?", "why": "Check the position against the list's length." }], "cost": { "derive": ["Every one of the N values is pushed once and popped once.", "The heap never holds more than k values: each operation O(log k).", "O(N log k) time, O(k) heap."], "space": "O(k)" }, "quiz": [{ "q": "At most how many values does the heap hold?", "opts": ["N", "k", "2", "N / k"], "a": 1, "why": "One front value per list." }, { "q": "Why store the list number with each value?", "opts": ["To sort", "To know which list to take the next value from", "To save memory", "No reason"], "a": 1, "why": "The replacement must come from the same list." }], "cheat": { "use": "Merging sorted lists, files or streams.", "spot": "'merge k sorted', 'smallest range', 'kth smallest in sorted matrix'.", "time": "O(N log k)", "space": "O(k)", "mistakes": ["Forgetting the list index", "Pushing everything at once", "Not handling empty lists"], "related": ["Merge k sorted lists", "Kth smallest element in a sorted matrix", "Smallest range covering elements from k lists"] }, "module": "heaps" }, { "id": "running-median", "title": "Running median", "what": "Keeping track of the middle value of a stream of numbers as each one arrives.", "need": "Live dashboards show the median price or response time as data arrives. Sorting everything again for every new number is far too slow.", "how": ["Keep the lower half in a max heap and the upper half in a min heap", "Each new number goes into low, then low's largest moves to high", "If high gets bigger than low, move one back", "The median is low's top, or the average of the two tops"], "analogy": "splitting a class into a shorter half and a taller half along a line. The middle height is always right at the line, between the tallest of the short and the shortest of the tall.", "level": "Advanced", "needs": ["max-heap", "priority-queue"], "sims": ["running-median"], "goals": ["Split the numbers into two halves", "Keep the halves balanced", "Read the median from the tops"], "problem": "Numbers arrive: 5, 15, 1, 3, 8, 7, 9. What is the median after each one?", "natural": "Keep a sorted list and insert each number in place, then read the middle.", "limit": "Each insert can shift the whole list: O(n) per number, O(n²) for the stream.", "idea": "Only the middle matters. Two heaps keep the two halves with their edges on top, and each new number costs a few O(log n) heap moves.", "why": { "add": "Every new number enters the low half first.", "move": "The largest of low moves to high, so every low value ≤ every high value.", "fix": { "back": "high holds more values than low, so one moves back: low must hold the same count as high, or one more.", "mid": "low already holds the same count as high, or one more." }, "back": "Rebalance by moving high's smallest back.", "mid": "With an odd count low's top is the middle; with an even count, average the two tops." }, "pitfall": { "move": "Skipping this step can leave a big number stuck in the low half.", "mid": "In Java, (a + b) / 2 on ints drops the .5: divide by 2.0." }, "predict": [{ "at": "fix", "opts": [{ "label": "Move one back to low", "tags": ["back"] }, { "label": "Balanced: read the median", "tags": ["mid"] }], "q": "Is high bigger than low now?", "why": "Compare the sizes of the two halves." }], "cost": { "derive": ["Each number causes at most 3 pushes and 2 pops: O(log n).", "Reading the median is O(1): one or two tops.", "Both heaps together hold all n numbers: O(n)."], "space": "O(n)" }, "quiz": [{ "q": "Which half is the max heap?", "opts": ["The lower half", "The upper half", "Both", "Neither"], "a": 0, "why": "Its largest value, the edge of the lower half, must be on top." }, { "q": "low's top is 5 and high's top is 7, with equal sizes. Median?", "opts": ["5", "6", "7", "12"], "a": 1, "why": "(5 + 7) / 2." }], "cheat": { "use": "Medians or percentiles of a growing stream.", "spot": "'median from data stream', 'sliding window median'.", "time": "O(log n) per number, O(1) per median", "space": "O(n)", "mistakes": ["Halves drifting out of balance", "Integer division", "Forgetting the move step"], "related": ["Find median from data stream", "Sliding window median", "IPO"] }, "module": "heaps" }, { "id": "graph-bfs", "title": "Breadth-first search", "analogy": "ripples in a pond. Everyone one introduction away is reached first, then everyone two away, ring by ring.", "what": "Exploring a network in waves: first everyone one step away, then two steps, and so on.", "need": "It finds the fewest steps from you to everyone else, like the fewest introductions to meet someone.", "how": ["Start at your node, 0 steps away, and put it in a queue.", "Take the next node out of the front of the queue.", "Every neighbour not seen yet is one step further: note that and add it to the back.", "Keep going until the queue is empty."], "level": "Intermediate", "needs": ["stack", "tree"], "sims": ["graph-bfs"], "goals": ["Explore a graph in waves from a start node", "Use a queue and a visited record", "Find the fewest steps to every node"], "problem": "Friends of friends: how many introductions does it take to reach each person from you?", "natural": "Follow one chain of friends as far as it goes, then back up and try another.", "limit": "Going deep first can reach someone by a long chain before finding a short one, so the first path found is not the shortest.", "idea": "Visit in waves: first everyone 1 step away, then everyone 2 steps away, and so on. A queue keeps the order (first in, first out), and a node gets its distance the first time it is seen, which is always by a shortest route.", "why": { "pop": "The front of the queue is always one of the nearest nodes not yet explored.", "check": { "set": "nb has no distance yet: this is the first route to it, and in BFS the first route is the shortest.", "*": "nb already has a distance from a route at least as short: reaching it again cannot help." }, "set": "The first time a node is seen, it is one step further than the node that found it." }, "pitfall": { "check": "Without the visited check, cycles make the search run for ever.", "pop": "list.pop(0) moves every item: use collections.deque in Python and ArrayDeque in Java." }, "predict": [{ "at": "check", "opts": [{ "label": "New: give it a distance and queue it", "tags": ["set"] }, { "label": "Already reached: skip it", "tags": ["nb", "loop"] }], "q": "What happens to this neighbour?", "why": "Only nodes without a distance are added." }], "cost": { "derive": ["Every node enters the queue at most once: V pushes and V pops.", "Every edge is looked at from both ends: 2E checks.", "O(V + E) time; the queue and dist hold up to V nodes: O(V) space."], "space": "O(V)" }, "quiz": [{ "q": "Which structure makes BFS visit nodes in order of distance?", "opts": ["Stack", "Queue", "Set", "Priority queue"], "a": 1, "why": "First in, first out keeps waves in order." }, { "q": "Does BFS give shortest paths on graphs where edges have different weights?", "opts": ["Yes", "No, it counts edges, not weights", "Only for trees", "Only with a stack"], "a": 1, "why": "Weighted shortest paths need Dijkstra's algorithm." }], "cheat": { "use": "Fewest steps in an unweighted graph or grid, level-order traversal, spreading processes (rotting oranges).", "spot": "'Minimum number of moves', layers, or nearest-first.", "time": "O(V + E)", "space": "O(V)", "mistakes": ["Marking visited when popping instead of when pushing (nodes get queued twice)", "Using a list as a queue", "Using BFS for weighted shortest paths"], "related": ["Shortest path in a grid", "Rotting oranges", "Word ladder"] }, "module": "graphs" }, { "id": "graph-rep", "title": "Graph representations", "what": "A graph is dots (nodes) joined by lines (edges). The simplest way to store one is a plain list of its edges.", "need": "Maps, friendships, links between web pages and task plans are all graphs. Before a program can explore one, it has to be written down somehow.", "how": ["Give every node a name", "Write each edge as a pair of names", "To ask 'is A joined to B?', walk the whole list", "Faster layouts (lists, grids) come next"], "analogy": "a train timetable that just lists every direct route, one per line. To check one route, you read down the whole sheet.", "level": "Beginner", "needs": ["dyn-array", "linear-search"], "sims": ["edge-scan"], "goals": ["Name nodes and edges", "Store a graph as an edge list", "See why one question can cost a full scan"], "problem": "Seven roads join six towns. Is there a direct road between C and E?", "natural": "Read every road on the list until you find C–E or reach the end.", "limit": "That is fine once, but every question costs a full read. With a million roads and many questions, it is far too slow.", "idea": "An edge list is the simplest store and great for 'go through every edge' jobs. For 'who are my neighbours?' questions, other layouts are better.", "why": { "scan": "The list has no order, so any edge could be the one.", "cmp": { "hit": "This edge joins the two places, in one order or the other: a road works both ways.", "*": "This edge does not join the two places." }, "miss": "Only after reading every edge can you say there is no road." }, "pitfall": { "cmp": "Checking only one direction for a road that goes both ways.", "scan": "Using an edge list when the program asks 'who are my neighbours?' all the time." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Not this road: read the next one", "tags": ["scan", "miss"] }, { "label": "Found the road", "tags": ["hit"] }], "q": "What happens after this check?", "why": "Look at both names on this edge." }], "cost": { "derive": ["One question reads up to E edges: O(E).", "Storing the list takes one entry per edge: O(E) space.", "q questions cost O(q × E)."], "space": "O(E)" }, "quiz": [{ "q": "A graph has 5 nodes and 7 edges. How long is its edge list?", "opts": ["5", "7", "12", "35"], "a": 1, "why": "One entry per edge." }, { "q": "Why is 'is A joined to B?' slow with an edge list?", "opts": ["Edges are sorted", "You may have to read every edge", "Nodes have no names", "It needs recursion"], "a": 1, "why": "Nothing tells you where the edge is, so you read until you find it." }], "cheat": { "use": "Input format for graph problems; algorithms that loop over all edges (Kruskal, Bellman-Ford).", "spot": "'edges = [[a, b], ...]' in the problem statement.", "time": "O(E) per question", "space": "O(E)", "mistakes": ["Forgetting edges go both ways", "Answering many questions by rescanning"], "related": ["Find if path exists in graph", "Number of provinces"] }, "module": "graphs" }, { "id": "adj-lists", "title": "Adjacency lists", "what": "For each node, keep a list of its neighbours. That is an adjacency list, the most common way to store a graph.", "need": "Almost every graph algorithm asks 'who are the neighbours of this node?'. An adjacency list answers that at once.", "how": ["Start with an empty map", "For each edge (a, b), add b to a's list", "And add a to b's list, because the road goes both ways", "Now graph[node] is that node's neighbours"], "analogy": "a phone's contact list for each person: to call someone's friends, open their contacts instead of searching the whole town's phone book.", "level": "Beginner", "needs": ["graph-rep", "hash-table"], "sims": ["adj-list"], "goals": ["Build an adjacency list from edges", "Add each undirected edge both ways", "Read a node's neighbours in one step"], "problem": "Turn the list of roads into a 'who is next to whom' book, then list C's neighbours.", "natural": "Search the edge list for every edge that touches C.", "limit": "That reads every edge each time you ask about any node.", "idea": "Do the work once while building: drop each edge into the lists of both its ends. After that, a node's neighbours are one lookup away.", "why": { "init": "A map from node name to its list of neighbours.", "ab": "b is a neighbour of a.", "ba": "The road also goes the other way, so a is a neighbour of b.", "ret": "Every edge now appears twice, once in each end's list." }, "pitfall": { "ba": "Forgetting the second direction: half the neighbours go missing.", "init": "Nodes with no edges never get a list unless you add them on purpose." }, "predict": [{ "at": "ab", "opts": [{ "label": "Add a to b's list too", "tags": ["ba"] }, { "label": "Move on to the next edge", "tags": ["ab", "ret"] }], "q": "b was just added to a's list. What comes next?", "why": "An undirected edge belongs to both ends." }], "cost": { "derive": ["Each edge is added twice, each add is O(1): O(E) to build, plus O(V) for the lists.", "The lists hold 2E entries in all: O(V + E) space.", "Listing one node's neighbours costs its degree, not E."], "space": "O(V + E)" }, "quiz": [{ "q": "An undirected graph has 6 edges. How many entries do its adjacency lists hold in total?", "opts": ["6", "12", "36", "3"], "a": 1, "why": "Each edge appears in both ends' lists." }, { "q": "What does graph['C'] give you?", "opts": ["The number of edges", "C's neighbours", "Whether C exists", "C's distance from A"], "a": 1, "why": "The list stored under C." }], "cheat": { "use": "Default graph store for BFS, DFS, Dijkstra and topological sort.", "spot": "Any graph problem with 'neighbours' or 'connected to'.", "time": "O(V + E) to build", "space": "O(V + E)", "mistakes": ["Adding only one direction for undirected edges", "Missing isolated nodes"], "related": ["Clone graph", "Course schedule"] }, "module": "graphs" }, { "id": "adj-matrix", "title": "Adjacency matrices", "what": "A V × V grid of 0s and 1s. The cell in row a, column b is 1 when a and b are joined.", "need": "When you keep asking 'are a and b joined?', a grid answers in one step, without any searching.", "how": ["Number the nodes 0, 1, 2, …", "Make a V × V grid of 0s", "For each edge, set m[a][b] and m[b][a] to 1", "To ask about a pair, read one cell"], "analogy": "the mileage chart in a road atlas: find one town's row and the other's column, and the answer is right there.", "level": "Beginner", "needs": ["graph-rep", "matrix-walk"], "sims": ["adj-matrix"], "goals": ["Build an adjacency matrix", "Answer 'is there an edge?' in O(1)", "Know when V² memory is too much"], "problem": "Six towns: build the grid, then check whether B and E are joined.", "natural": "Scan the edge list for B–E.", "limit": "Every question costs O(E) again.", "idea": "Pay V² cells once and every pair question becomes a single read. Great for small, dense graphs; wasteful for big sparse ones.", "why": { "init": "Every node gets a row and column number; the grid starts all 0.", "ab": "Row a, column b: a is joined to b.", "ba": "The mirror cell: the grid of an undirected graph is symmetric.", "ret": "Every 1 in the grid is one direction of an edge." }, "pitfall": { "ba": "Setting only m[a][b], so asking the other way round says 'no road'.", "init": "A graph of 100,000 nodes needs 10 billion cells: far too big." }, "predict": [{ "at": "ab", "opts": [{ "label": "Set the mirror cell m[b][a]", "tags": ["ba"] }, { "label": "Go to the next edge", "tags": ["ab", "ret"] }], "q": "m[a][b] is now 1. What comes next?", "why": "The grid of an undirected graph is the same flipped across its diagonal." }], "cost": { "derive": ["Making the grid writes V × V zeros: O(V²).", "Each edge sets two cells: O(E).", "Each pair question reads one cell: O(1). Memory is O(V²) whatever E is."], "space": "O(V²)" }, "quiz": [{ "q": "How many cells does a matrix for 50 nodes have?", "opts": ["50", "100", "2,500", "1,225"], "a": 2, "why": "50 × 50." }, { "q": "When is a matrix a poor choice?", "opts": ["Few nodes, many edges", "Many nodes, few edges", "When you ask about pairs", "Weighted edges"], "a": 1, "why": "Most cells would be 0, but you still pay for them all." }], "cheat": { "use": "Small dense graphs, Floyd-Warshall, quick pair checks.", "spot": "'n ≤ 500' with many 'are i and j connected?' questions.", "time": "O(1) per pair", "space": "O(V²)", "mistakes": ["Forgetting the mirror cell", "Using it for huge sparse graphs"], "related": ["Find the town judge", "Number of provinces"] }, "module": "graphs" }, { "id": "dfs", "title": "Depth-first search", "what": "Explore a graph by going as deep as you can down one path, then backing up to try the next turn.", "need": "It is the basic way to visit every place you can reach, and the base of cycle checks, island counting and ordering tasks.", "how": ["Mark the current node as seen", "Look at its neighbours one by one", "If a neighbour is new, go into it straight away", "When a node runs out of new neighbours, back up"], "analogy": "exploring a maze with one hand on the wall: follow a corridor to its end, then walk back to the last turn you skipped.", "level": "Intermediate", "needs": ["adj-lists", "factorial"], "sims": ["dfs"], "goals": ["Visit every reachable node once", "Use a seen set so nothing is visited twice", "Watch recursion back up"], "problem": "Starting from A, list every town you can reach, in the order a deep-first explorer finds them.", "natural": "Try every possible path from A.", "limit": "The number of paths explodes, and loops in the graph make some paths go round for ever.", "idea": "Remember where you have been. Each node is entered once; each edge is looked at from both ends. Going deep first is just the order a recursive call gives you.", "why": { "visit": "Mark it first, so a loop back to it is ignored.", "check": { "go": "This neighbour has not been seen, so enter it.", "*": "This neighbour was seen already: entering it again would only repeat work." }, "go": "Go deeper now; the rest of this node's neighbours wait until we come back.", "nb": "Back here again: try the next neighbour." }, "pitfall": { "visit": "Marking a node seen after its neighbours: loops then visit it again and again.", "go": "Very deep graphs can overflow the call stack; an explicit stack avoids it." }, "predict": [{ "at": "check", "opts": [{ "label": "New: go deeper into it", "tags": ["go"] }, { "label": "Seen already: try the next neighbour", "tags": ["nb", "call"] }], "q": "What happens with this neighbour?", "why": "Look at whether it is already marked." }], "cost": { "derive": ["Each node is visited once: V visits.", "Each edge is checked once from each end: 2E checks.", "O(V + E) time; the seen set and the call stack hold up to V nodes: O(V) space."], "space": "O(V)" }, "quiz": [{ "q": "What stops DFS going round a loop for ever?", "opts": ["A queue", "The seen set", "Sorting the edges", "Weights"], "a": 1, "why": "A node is entered only once." }, { "q": "DFS from A on the path A–B–C. Which order?", "opts": ["A, B, C", "C, B, A", "A, C, B", "B, A, C"], "a": 0, "why": "From A go to B, then from B to C." }], "cheat": { "use": "Reachability, islands, cycle checks, topological order, path finding in mazes.", "spot": "'explore', 'connected', 'all paths', 'island'.", "time": "O(V + E)", "space": "O(V)", "mistakes": ["No seen set", "Marking seen too late", "Deep recursion overflow"], "related": ["Number of islands", "Clone graph", "Flood fill"] }, "module": "graphs" }, { "id": "components", "title": "Connected components", "what": "Groups of nodes that can reach each other. A graph can fall apart into several separate islands.", "need": "How many separate networks are there? Which friend groups never touch? This is the counting tool.", "how": ["Go through the nodes one by one", "Skip a node already in an island", "A new node starts a new island", "Explore from it and mark everything it reaches"], "analogy": "counting islands from a plane: each time you spot land not yet coloured in, that is a new island, so colour all of it in.", "level": "Intermediate", "needs": ["dfs"], "sims": ["components"], "goals": ["Count separate groups", "Use one exploration per group", "See why every node is still visited once"], "problem": "Eight towns and a few roads. How many separate road networks are there?", "natural": "For every pair of towns, check whether a path joins them.", "limit": "That is V² path searches, each up to O(V + E).", "idea": "Each exploration paints one whole island. Count how many times you have to start a new exploration.", "why": { "loop": "Every node gets a turn as a possible start.", "skip": { "new": "start has not been painted yet, so it begins a new island.", "*": "Already painted: it belongs to an island counted before." }, "new": "Unpainted: nothing so far reached it, so it is a new island.", "push": "Paint it now so it is never pushed twice." }, "pitfall": { "skip": "Counting a node again because the seen set is reset per start.", "new": "Forgetting nodes with no edges: each is an island of one." }, "predict": [{ "at": "loop", "opts": [{ "label": "Already in an island: skip it", "tags": ["skip"] }, { "label": "Not seen: a new island", "tags": ["new"] }], "q": "What happens with this start node?", "why": "Look at whether an earlier exploration painted it." }], "cost": { "derive": ["All explorations together visit each node once and each edge twice.", "O(V + E) time in total, not per island.", "The seen set and stack hold up to V nodes: O(V) space."], "space": "O(V)" }, "quiz": [{ "q": "5 nodes, no edges. How many components?", "opts": ["0", "1", "5", "10"], "a": 2, "why": "Each node is its own island." }, { "q": "Why is the total cost O(V + E) and not O(V × (V + E))?", "opts": ["Edges are sorted", "Each node is explored only once overall", "Islands are small", "It uses a queue"], "a": 1, "why": "Painted nodes are skipped by every later start." }], "cheat": { "use": "Counting groups, checking if a network is all one piece.", "spot": "'number of provinces', 'islands', 'groups'.", "time": "O(V + E)", "space": "O(V)", "mistakes": ["Forgetting isolated nodes", "Resetting seen for each start"], "related": ["Number of provinces", "Number of islands", "Accounts merge"] }, "module": "graphs" }, { "id": "graph-cycle", "title": "Cycle detection", "what": "Finding out whether a graph has a loop: a way to leave a node and come back without using the same road twice.", "need": "Loops matter: a loop in a family tree is a mistake, a loop in a network means two routes exist, and a loop in task rules means a deadlock.", "how": ["Explore with DFS, remembering who you came from", "Ignore the road straight back to your parent", "If you meet a node already seen, you found a loop", "If the exploration ends without that, there is no loop"], "analogy": "walking through a park leaving chalk marks. If you ever reach a chalk mark you didn't just come from, the paths must loop.", "level": "Intermediate", "needs": ["dfs"], "sims": ["graph-cycle"], "goals": ["Spot a loop with DFS", "Know why the parent edge does not count", "Check every island"], "problem": "Five rooms joined by corridors. Can you walk in a circle?", "natural": "Try every walk and see if one returns to its start.", "limit": "There are far too many walks to try.", "idea": "In one DFS, reaching an already-seen node by any road other than the one you just came along means there are two routes to it: a loop.", "why": { "visit": "Chalk mark: this node is now seen.", "back": { "seen": "This neighbour is not the node we came from, so it needs a closer look.", "*": "This road leads straight back to where we came from, which is not a loop: skip it." }, "seen": { "found": "Seen before, and not our parent: there are two routes to it, so the graph has a loop.", "go": "Not seen yet: explore it, remembering where we came from." }, "found": "That is a loop: stop.", "go": "New node: explore it, remembering we came from here." }, "pitfall": { "back": "Without the parent check, every road looks like a loop of length 2.", "root": "Only starting from one node misses loops in other islands." }, "predict": [{ "at": "seen", "opts": [{ "label": "Seen before: a loop", "tags": ["found"] }, { "label": "New: explore it", "tags": ["go"] }], "q": "This neighbour is not the parent. What happens?", "why": "Look at whether it already has a chalk mark." }], "cost": { "derive": ["Like DFS: each node visited once, each edge checked from both ends.", "O(V + E) time, O(V) for the seen set and the call stack.", "It can stop early at the first loop found."], "space": "O(V)" }, "quiz": [{ "q": "Why skip the parent?", "opts": ["It is slow", "Every undirected road leads back to the parent", "Parents have no neighbours", "To save memory"], "a": 1, "why": "Going back the way you came is not a loop." }, { "q": "A tree with 6 nodes has how many loops?", "opts": ["0", "1", "5", "6"], "a": 0, "why": "A tree is exactly a connected graph with no loops." }], "cheat": { "use": "Is this graph a tree? Is there a redundant connection?", "spot": "'cycle', 'redundant edge', 'valid tree'.", "time": "O(V + E)", "space": "O(V)", "mistakes": ["No parent check in undirected graphs", "Checking only one island"], "related": ["Graph valid tree", "Redundant connection"] }, "module": "graphs" }, { "id": "topo-sort", "title": "Topological sorting", "what": "Putting tasks in an order where every task comes after the tasks it depends on.", "need": "Course plans, build steps and recipes all have 'do this before that' rules. A topological sort gives a working order, or tells you none exists.", "how": ["Count each task's prerequisites", "Queue every task with none", "Take one from the queue, add it to the order", "Each task waiting on it has one fewer; queue it when it reaches 0"], "analogy": "getting dressed: socks before shoes, shirt before jacket. Put on whatever has nothing left in its way, then see what that frees up.", "level": "Intermediate", "needs": ["graph-bfs", "queue-ops"], "sims": ["topo-sort"], "goals": ["Count prerequisites per task", "Release tasks as their prerequisites finish", "Detect when no order exists"], "problem": "Six tasks with 'must come before' arrows. Find an order that breaks no rule.", "natural": "Try orders until one breaks no rule.", "limit": "There are n! orders: 720 for 6 tasks, 3.6 million for 10.", "idea": "A task with no prerequisites left can safely go next. Doing it may free others. If tasks remain but none are free, they wait on each other in a loop.", "why": { "init": "These tasks depend on nothing, so any of them can go first.", "pop": "It is free, so it can be done now.", "dec": "One of this task's prerequisites is done.", "zero": "If nothing is left in its way, it joins the queue.", "ret": "If some tasks never became free, they are stuck in a loop: no order exists." }, "pitfall": { "ret": "Returning a partial order without checking every task made it.", "dec": "Lowering counts for tasks that do not depend on this one." }, "predict": [{ "choice": ["A then B", "B then A", "Either order is fine", "Neither can go first"], "answer": 2, "q": "A and B both have no prerequisites. Which goes first?", "why": "Both are free; a topological order is often not unique." }], "cost": { "derive": ["Counting prerequisites touches every edge once: O(E).", "Each task enters and leaves the queue once: O(V).", "Each edge is crossed once when its start finishes: O(E). Total O(V + E)."], "space": "O(V)" }, "quiz": [{ "q": "A → B, B → C, C → A. What does the algorithm return?", "opts": ["A, B, C", "C, B, A", "Nothing: no order exists", "A"], "a": 2, "why": "Every task waits on another, so none ever becomes free." }, { "q": "Which tasks go into the queue first?", "opts": ["The ones with the most arrows out", "The ones with no prerequisites", "Alphabetical first", "The last ones"], "a": 1, "why": "They can be done straight away." }], "cheat": { "use": "Ordering with dependencies; checking a directed graph for loops.", "spot": "'prerequisites', 'before', 'build order', 'schedule'.", "time": "O(V + E)", "space": "O(V)", "mistakes": ["Not checking all tasks were output", "Mixing up arrow direction"], "related": ["Course schedule", "Course schedule II", "Alien dictionary"] }, "module": "graphs" }, { "id": "dijkstra", "title": "Dijkstra's algorithm", "what": "Finding the cheapest route from one place to every other place, when roads have lengths (none negative).", "need": "Sat-navs, network routing and game paths all need the shortest route by distance, not by number of roads.", "how": ["Start at 0; everything else is unknown", "Always settle the closest place not yet settled", "From it, see if any neighbour gets cheaper", "Push improved distances on the heap and repeat"], "analogy": "water flowing out from a spring along pipes of different lengths. The nearest taps get wet first, and once a tap is wet nothing reaches it sooner.", "level": "Advanced", "needs": ["graph-bfs", "priority-queue"], "sims": ["dijkstra"], "goals": ["Always settle the closest node", "Relax edges to improve distances", "Know why negative roads break it"], "problem": "Roads with lengths join six towns. What is the shortest distance from A to each town?", "natural": "Breadth-first search, counting roads.", "limit": "BFS counts roads, not kilometres: two short roads can beat one long one.", "idea": "The closest unsettled town can't be reached more cheaply any other way, because every other route is already at least that long. A min-heap hands you that town each time.", "why": { "pop": "The heap gives the closest entry first.", "stale": { "settle": "This town is not settled yet, so this is its shortest distance: settle it.", "*": "This town was settled already by a shorter route: this old, longer entry is skipped." }, "settle": "Nothing can beat this distance now.", "relax": "Going through this town, how far would the neighbour be?", "cmp": { "set": "This route is shorter than the best known one, so it is kept.", "*": "This route is not shorter than the best known one, so it is ignored." }, "set": "A better route: record it and push it on the heap." }, "pitfall": { "stale": "Not skipping old heap entries: towns get processed again.", "relax": "Negative road lengths break the 'settled is final' promise; use Bellman-Ford." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Better: update and push", "tags": ["set"] }, { "label": "Not better: keep the old route", "tags": ["relax", "loop"] }], "q": "Is this new route better?", "why": "Compare it with the neighbour's best known distance." }], "cost": { "derive": ["Each edge can push one heap entry: up to E pushes.", "Each push and pop costs O(log E) = O(log V).", "Total O((V + E) log V); the heap and dist hold O(V + E)."], "space": "O(V + E)" }, "quiz": [{ "q": "Why does Dijkstra need a heap?", "opts": ["To sort the edges", "To get the closest unsettled node fast", "To store the graph", "To detect loops"], "a": 1, "why": "The next town to settle is always the closest one." }, { "q": "Which graph breaks Dijkstra?", "opts": ["One with loops", "One with a negative road", "One with many nodes", "A tree"], "a": 1, "why": "A negative road could make a settled town cheaper later." }], "cheat": { "use": "Shortest paths with non-negative weights.", "spot": "'minimum cost', 'shortest time', weighted edges.", "time": "O((V + E) log V)", "space": "O(V + E)", "mistakes": ["Not skipping stale entries", "Using it with negative weights", "Using a plain list as the heap"], "related": ["Network delay time", "Path with minimum effort", "Cheapest flights within K stops"] }, "module": "graphs" }, { "id": "bellman-ford", "title": "Bellman-Ford algorithm", "what": "Shortest routes that still work when some roads have negative lengths, and that can spot a loop that keeps getting cheaper.", "need": "Costs can be negative: a refund, a discount, a currency trade. Dijkstra breaks then; Bellman-Ford doesn't.", "how": ["Start at 0; everything else ∞", "Check every arrow: does it give a cheaper route?", "Repeat that full pass V − 1 times (stop early if nothing changes)", "One more pass: if anything still improves, there is a negative loop"], "analogy": "news passing through a chain of people. Each round, everyone passes on the best price they have heard. After as many rounds as there are people, the best price has reached everyone.", "level": "Advanced", "needs": ["dijkstra"], "sims": ["bellman-ford"], "goals": ["Relax every edge each round", "Know why V − 1 rounds are enough", "Detect a negative loop"], "problem": "Arrows with costs, one of them negative. Find the cheapest cost from A to every place.", "natural": "Use Dijkstra.", "limit": "Dijkstra settles a place for good, but a negative arrow found later can still make it cheaper.", "idea": "A shortest route uses at most V − 1 arrows. Round k finds every best route of up to k arrows, so V − 1 rounds of checking every arrow find them all.", "why": { "round": "Each round lets best routes grow by one more arrow.", "cmp": { "set": "Going along this arrow beats the best known cost.", "*": "Going along this arrow does not beat the best known cost." }, "set": "Cheaper: record it.", "early": "If a whole round changes nothing, nothing ever will, so the search can stop early; while something changes, another round may still improve a cost.", "neg": { "bad": "Still improving after V − 1 rounds is only possible round a negative loop.", "*": "This arrow cannot improve its cost any more, as expected after V − 1 rounds." } }, "pitfall": { "cmp": "Relaxing from a place still at ∞: ∞ + w is meaningless.", "neg": "Skipping the extra pass, so a negative loop gives wrong answers silently." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Cheaper: update it", "tags": ["set"] }, { "label": "No improvement", "tags": ["cmp", "early"] }], "q": "Does this arrow give a cheaper route?", "why": "Compare dist[a] + w with dist[b]." }], "cost": { "derive": ["Each round checks all E arrows.", "At most V − 1 rounds, plus one check pass.", "O(V × E) time; dist holds V values: O(V) space."], "space": "O(V)" }, "quiz": [{ "q": "Why V − 1 rounds?", "opts": ["Because of the heap", "A shortest route uses at most V − 1 arrows", "To sort the arrows", "It is a guess"], "a": 1, "why": "Without a loop, a route visits each place at most once." }, { "q": "What does an improvement in the extra pass mean?", "opts": ["A bug", "A negative loop", "The graph is a tree", "Nothing"], "a": 1, "why": "Going round it makes the cost fall for ever." }], "cheat": { "use": "Shortest paths with negative weights; negative cycle detection; at most k edges.", "spot": "Negative costs, 'arbitrage', 'within k stops'.", "time": "O(V × E)", "space": "O(V)", "mistakes": ["Relaxing from ∞", "No negative loop check"], "related": ["Cheapest flights within K stops", "Network delay time"] }, "module": "graphs" }, { "id": "floyd-warshall", "title": "Floyd-Warshall algorithm", "what": "The shortest distance between every pair of places at once, kept in one grid.", "need": "When you need every pair (a distance table for a map, 'who is close to whom'), running a search from each place is clumsy. This fills the whole table with three loops.", "how": ["Start the grid with the direct roads (∞ if none)", "Pick one place k as an allowed stop-over", "For every pair, is going through k shorter?", "Repeat with each place as k"], "analogy": "a flight booking table. First only direct flights. Then allow a change in London, then also in Dubai, and so on, keeping any trip that gets cheaper.", "level": "Advanced", "needs": ["adj-matrix", "dijkstra"], "sims": ["floyd"], "goals": ["Fill an all-pairs distance grid", "Add one stop-over at a time", "See why the loop order matters"], "problem": "Four places with one-way roads. Make the table of shortest distances from every place to every place.", "natural": "Run Dijkstra from each place.", "limit": "It works for non-negative roads, but needs a heap and an adjacency list per run. For small graphs the grid method is simpler and also takes negative roads (without negative loops).", "idea": "After round k, the grid holds the best routes that only stop over at the first k places. Each new round lets one more place be a stop-over.", "why": { "init": "To start, only direct roads count.", "k": "Now place k may be used as a stop-over.", "set": "Going through k is shorter: keep it.", "ret": "Every place has been allowed as a stop-over, so every route is counted." }, "pitfall": { "k": "Putting the k loop inside the i and j loops gives wrong answers.", "set": "Adding ∞ + w without care can overflow in Java." }, "predict": [{ "at": "k", "opts": [{ "label": "Some trip gets shorter through k", "tags": ["set"] }, { "label": "Nothing improves this round", "tags": ["k", "ret"] }], "q": "With this new stop-over allowed, will any trip get shorter?", "why": "Look at row k and column k: they are the two halves of a trip through k." }], "cost": { "derive": ["Three nested loops over V places: V³ comparisons.", "The grid holds V² distances.", "O(V³) time, O(V²) space."], "space": "O(V²)" }, "quiz": [{ "q": "Which loop must be outermost?", "opts": ["i", "j", "k, the stop-over", "Any"], "a": 2, "why": "Each round must finish with one stop-over before adding the next." }, { "q": "For 100 places, about how many comparisons?", "opts": ["10,000", "1,000,000", "100", "10,000,000,000"], "a": 1, "why": "100³." }], "cheat": { "use": "All-pairs shortest paths on small graphs (V up to a few hundred).", "spot": "'distance between every pair', 'n ≤ 100', threshold cities.", "time": "O(V³)", "space": "O(V²)", "mistakes": ["Wrong loop order", "∞ overflow", "Forgetting 0 on the diagonal"], "related": ["Find the city with the smallest number of neighbors", "Course schedule IV"] }, "module": "graphs" }, { "id": "union-find", "title": "Union-Find", "what": "A way to keep track of groups that merge. Each group has one leader; two items are in the same group when they have the same leader.", "need": "As links arrive one by one ('A knows B'), you keep asking 'are these two already connected?'. Union-Find answers almost instantly.", "how": ["Every item starts as its own leader", "find: follow leader arrows to the top", "union: point one leader at the other", "Shorten paths while walking, so later finds are fast"], "analogy": "clubs that merge. Each club has a president; when two clubs merge, one president reports to the other. To know your club, follow the chain up to the top president.", "level": "Advanced", "needs": ["components"], "sims": ["union-find"], "goals": ["Find an item's leader", "Merge two groups", "See path halving shorten the chains"], "problem": "Links arrive one at a time. After all of them, how many separate groups are there?", "natural": "Rebuild the graph and count components after every link.", "limit": "That redoes O(V + E) work for every new link.", "idea": "Keep only a leader arrow per item. Merging is one arrow change, and finding a leader is a short walk that gets shorter each time.", "why": { "walk": { "halve": "x is not its own leader yet: follow the leader arrow one step up.", "root": "x points to itself: it is the leader, the top of the chain." }, "root": "This item is its own leader: the top of the chain.", "halve": "Point this item at its grandparent: the chain gets shorter for next time.", "same": { "link": "Different leaders: the two items are in different groups, so they can be joined.", "*": "Same leader: the two are already in one group, so nothing changes." }, "link": "Different leaders: make one report to the other. One group fewer." }, "pitfall": { "same": "Linking two items already in one group counts a merge that didn't happen.", "link": "Linking items instead of their leaders breaks the groups." }, "predict": [{ "at": "same", "opts": [{ "label": "Different groups: link them", "tags": ["link"] }, { "label": "Same group: nothing to do", "tags": ["walk", "call"] }], "q": "Are these two already in one group?", "why": "Compare their two leaders." }], "cost": { "derive": ["Each union is two finds plus one arrow change.", "With path shortening (and union by size), a find costs almost O(1): amortised α(n), at most 4 for any real input.", "One leader arrow per item: O(V) space."], "space": "O(V)" }, "quiz": [{ "q": "When are two items in the same group?", "opts": ["They are neighbours", "They have the same leader", "Their names match", "They were added together"], "a": 1, "why": "The leader names the group." }, { "q": "What does path halving do?", "opts": ["Splits groups", "Makes chains shorter for later finds", "Sorts items", "Counts groups"], "a": 1, "why": "Items skip a level each walk." }], "cheat": { "use": "Dynamic connectivity, Kruskal, counting groups as links arrive, cycle checks.", "spot": "'connected', 'merge', 'redundant connection', 'accounts'.", "time": "almost O(1) per operation", "space": "O(V)", "mistakes": ["Linking items instead of leaders", "Not shortening paths"], "related": ["Redundant connection", "Number of provinces", "Accounts merge"] }, "module": "graphs" }, { "id": "prim", "title": "Prim's algorithm", "what": "Connecting every place with the cheapest total length of road, growing one tree outwards from a start.", "need": "Cabling a building, piping a town, linking servers: you want everything connected for the least material. That network is a minimum spanning tree.", "how": ["Start the tree at one place", "Put its roads on a min-heap", "Take the cheapest road; if it reaches a new place, keep it", "Add that place's roads to the heap and repeat"], "analogy": "a mould spreading across bread: it always grows next into the nearest uncovered crumb, until the whole slice is covered.", "level": "Advanced", "needs": ["dijkstra", "priority-queue"], "sims": ["prim"], "goals": ["Grow a tree from one place", "Always take the cheapest road out of the tree", "Skip roads that lead back into the tree"], "problem": "Six towns with road costs. Connect them all for the least total cost.", "natural": "Try every set of V − 1 roads that connects all towns.", "limit": "There can be an enormous number of such trees.", "idea": "The cheapest road leaving the tree is always safe to add. A heap keeps the roads leaving the tree in cost order.", "why": { "pop": "The cheapest road known that leaves from the tree.", "skip": { "take": "This road reaches a place not yet in the tree, and it is the cheapest such road.", "loop": "Both ends are already in the tree: it would make a loop, so skip it." }, "take": "It reaches a new place: keep it and add its cost.", "push": "Roads out of the new place to places not yet in the tree become candidates." }, "pitfall": { "skip": "Not skipping roads into the tree: the result has loops and costs too much.", "init": "A disconnected graph has no spanning tree: check every place was reached." }, "predict": [{ "at": "skip", "opts": [{ "label": "New place: keep the road", "tags": ["take"] }, { "label": "Already in the tree: throw it away", "tags": ["loop", "ret"] }], "q": "Is the far end of this road already in the tree?", "why": "A road into the tree would make a loop." }], "cost": { "derive": ["Each road is pushed at most twice and popped at most twice.", "Each heap step is O(log E).", "O(E log E) time; the heap holds up to E roads."], "space": "O(E)" }, "quiz": [{ "q": "How many roads does a spanning tree of 6 towns have?", "opts": ["5", "6", "15", "Depends"], "a": 0, "why": "V − 1 roads connect V places with no loop." }, { "q": "Which road does Prim take next?", "opts": ["The cheapest in the whole graph", "The cheapest that leaves the tree", "The longest", "Any"], "a": 1, "why": "The tree grows outwards from itself." }], "cheat": { "use": "Minimum spanning tree on dense graphs or adjacency lists.", "spot": "'connect all', 'minimum cost to connect', 'cables'.", "time": "O(E log E)", "space": "O(E)", "mistakes": ["Not skipping roads into the tree", "Assuming the graph is connected"], "related": ["Min cost to connect all points", "Connecting cities with minimum cost"] }, "module": "graphs" }, { "id": "kruskal", "title": "Kruskal's algorithm", "what": "Another way to build the cheapest network that connects everything: sort all roads by cost and keep each one that doesn't close a loop.", "need": "Same goal as Prim (a minimum spanning tree), but it works straight from an edge list and pairs naturally with Union-Find.", "how": ["Sort every road, cheapest first", "Look at the next road", "If it joins two separate groups, keep it and merge them", "If both ends are already joined, skip it"], "analogy": "building bridges between islands on a budget: buy the cheapest bridge first, but never one between islands you can already walk between.", "level": "Advanced", "needs": ["union-find", "merge-sort"], "sims": ["kruskal"], "goals": ["Sort edges by cost", "Use Union-Find to avoid loops", "Stop at V − 1 roads"], "problem": "Six towns with road costs. Connect them all for the least total cost.", "natural": "Take the cheapest roads until all towns are connected.", "limit": "Some cheap roads join towns already joined: buying them is waste and makes loops.", "idea": "Take roads cheapest first, but only when they join two separate groups. Union-Find answers 'already joined?' almost instantly.", "why": { "pick": "The next cheapest road.", "cmp": { "take": "Its two ends are in different groups, so the road joins them without making a loop.", "*": "Its two ends are already in one group: the road would make a loop." }, "take": "Different groups: keep it and merge them.", "ret": "All roads looked at: the kept ones are the cheapest network." }, "pitfall": { "cmp": "Checking only whether the ends are neighbours, not whether they are already connected.", "pick": "Forgetting to sort: the result is a tree, but not the cheapest." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Joins two groups: keep it", "tags": ["take"] }, { "label": "Would close a loop: skip it", "tags": ["pick", "ret"] }], "q": "Keep this road?", "why": "Look at whether both ends already share a group." }], "cost": { "derive": ["Sorting E roads: O(E log E).", "Each road does two finds: almost O(1) each.", "O(E log E) in all; Union-Find holds O(V)."], "space": "O(V)" }, "quiz": [{ "q": "What does Union-Find do in Kruskal?", "opts": ["Sorts roads", "Tells whether a road would close a loop", "Stores costs", "Finds shortest paths"], "a": 1, "why": "Same group means a path already exists." }, { "q": "Kruskal and Prim on the same graph give trees with…", "opts": ["The same total cost", "Different costs", "Different numbers of roads", "Loops"], "a": 0, "why": "Both find a minimum spanning tree; ties may pick different roads, but the cost is the same." }], "cheat": { "use": "Minimum spanning tree from an edge list, sparse graphs.", "spot": "'connect all with minimum cost', edge list input.", "time": "O(E log E)", "space": "O(V)", "mistakes": ["Not sorting", "Wrong loop check", "Not stopping or checking connectivity"], "related": ["Min cost to connect all points", "Optimize water distribution"] }, "module": "graphs" }, { "id": "greedy-choice", "title": "Greedy decision-making", "what": "A greedy algorithm makes the choice that looks best right now, and never goes back to change it.", "need": "Many problems have a simple rule that is always safe, like 'take the biggest coin that fits'. Then one quick pass solves them, no searching needed.", "how": ["Find a rule for 'the best next step'", "Sort or order the options by that rule", "Take the best option that still fits", "Never undo a choice"], "analogy": "a shop assistant giving change: they reach for the biggest note or coin that fits, again and again, without planning ahead.", "level": "Beginner", "needs": ["big-o", "selection-sort"], "sims": ["coin-greedy"], "goals": ["Make one safe choice at a time", "See the greedy rule applied step by step", "Know that greedy needs a reason to be right"], "problem": "Pay 47 with coins 1, 2, 5, 10, 20, 50, using as few coins as possible.", "natural": "Try every mix of coins that adds up to 47 and keep the smallest.", "limit": "The number of mixes grows very fast with the amount.", "idea": "For coin sets like these, the biggest coin that fits is always part of a best answer. So grab it, pay, and repeat with what is left.", "why": { "sort": "Biggest first, so the first coin that fits is the biggest that fits.", "cmp": { "take": "This coin still fits into what is left, so take it.", "*": "This coin is bigger than what is left, so move on to the next coin." }, "take": "It fits: pay with it. No second thoughts.", "loop": "This coin no longer fits: move to the next smaller one." }, "pitfall": { "cmp": "Assuming this rule works for any coin set: with 1, 3, 4 it doesn't (see 'When greedy fails').", "sort": "Forgetting to sort, so 'first that fits' is not 'biggest that fits'." }, "predict": [{ "at": "cmp", "opts": [{ "label": "It fits: pay with it", "tags": ["take"] }, { "label": "Too big: try a smaller coin", "tags": ["loop", "ret"] }], "q": "Does this coin fit?", "why": "Compare the coin with what is still to pay." }], "cost": { "derive": ["Sorting k coin types: O(k log k).", "Each check either pays a coin (c times) or moves on (k times): k + c checks.", "The paid list holds c coins."], "space": "O(c)" }, "quiz": [{ "q": "What makes an algorithm greedy?", "opts": ["It uses a lot of memory", "It takes the best-looking choice and never undoes it", "It tries everything", "It uses recursion"], "a": 1, "why": "One choice at a time, kept for good." }, { "q": "Greedy change for 30 with coins 1, 5, 10, 25?", "opts": ["25 + 5", "10 + 10 + 10", "25 + 1 + 1 + 1 + 1 + 1", "5 × 6"], "a": 0, "why": "25 fits first, then 5." }], "cheat": { "use": "Problems where a simple 'best next' rule is provably safe.", "spot": "'minimum number of', 'maximum number of', with an obvious ordering.", "time": "Usually O(n log n) for the sort", "space": "O(1) to O(n)", "mistakes": ["Using greedy without a reason it is correct", "Wrong sort key"], "related": ["Assign cookies", "Lemonade change", "Coin change (where greedy fails)"] }, "module": "greedy" }, { "id": "interval-rooms", "title": "Interval scheduling", "what": "Placing time slots (meetings, bookings, jobs) so they don't clash, and working out how many rooms or machines you need.", "need": "Calendars, CPU jobs and lecture halls all ask the same thing: how many things happen at once at the busiest moment?", "how": ["Sort meetings by start time", "Keep each room's 'free at' time in a min-heap", "If the earliest free room is free by the start, reuse it", "Otherwise open a new room"], "analogy": "a hotel desk giving out rooms: when a guest arrives, check if anyone has checked out yet. If so, reuse that room; if not, open another one.", "level": "Intermediate", "needs": ["greedy-choice", "priority-queue"], "sims": ["rooms"], "goals": ["Sort intervals by start", "Track the earliest free room with a heap", "Count the rooms needed"], "problem": "Six meetings in one day. What is the smallest number of rooms that fits them all?", "natural": "For each meeting, check every room to find one that is free.", "limit": "That checks every room for every meeting: O(n²) when many rooms are open.", "idea": "Only the room that frees up first matters. If even that one is busy, every room is busy, so you must open a new one. A min-heap gives that room at once.", "why": { "sort": "Handle meetings in the order they start.", "cmp": { "reuse": "The room that frees up first is free before this meeting starts: reuse it.", "new": "No room yet, or even the room that frees up first is still busy at this start time." }, "reuse": "That room is free in time: its new 'free at' is this meeting's end.", "new": "No room is free in time: open a new one.", "ret": "The number of rooms ever opened is the answer." }, "pitfall": { "cmp": "Using < instead of <=: a meeting ending at 10 and one starting at 10 can share a room.", "sort": "Sorting by end time here: that is for choosing activities, not for counting rooms." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Reuse the free room", "tags": ["reuse"] }, { "label": "Open a new room", "tags": ["new"] }], "q": "Is the earliest free room free by the time this meeting starts?", "why": "Compare the top of the heap with the meeting's start." }], "cost": { "derive": ["Sorting n meetings: O(n log n).", "Each meeting: one comparison and one heap step of O(log n).", "O(n log n) time; the heap holds up to n end times."], "space": "O(n)" }, "quiz": [{ "q": "Meetings 9–10, 10–11, 11–12. How many rooms?", "opts": ["1", "2", "3", "0"], "a": 0, "why": "Each one ends exactly when the next starts." }, { "q": "What does the heap hold?", "opts": ["Start times", "The time each room becomes free", "Meeting names", "Room numbers in order"], "a": 1, "why": "The smallest one is the room to try." }], "cheat": { "use": "Counting overlaps: rooms, platforms, servers.", "spot": "'minimum rooms', 'maximum overlap', 'at the same time'.", "time": "O(n log n)", "space": "O(n)", "mistakes": ["< versus <= at the boundary", "Sorting by the wrong end"], "related": ["Meeting rooms II", "Minimum number of platforms", "Car pooling"] }, "module": "greedy" }, { "id": "activity-sel", "title": "Activity selection", "what": "Choosing as many activities as possible for one person, when no two can happen at the same time.", "need": "One room, one machine, one person: you can only do one thing at a time, so you want to fit in as many as you can.", "how": ["Sort activities by finishing time", "Take the first one", "Skip any that start before you are free", "Take the next one that fits, and repeat"], "analogy": "planning a day at a festival: always go to the show that finishes earliest, so you are free again as soon as possible.", "level": "Intermediate", "needs": ["greedy-choice", "merge-sort"], "sims": ["activity"], "goals": ["Sort by end time", "Take every activity that starts after you are free", "Know why 'ends first' is the right rule"], "problem": "Eight activities with start and end hours. Fit in as many as you can.", "natural": "Pick the shortest activities first, or the ones that start first.", "limit": "Starting first fails: one long early activity can block many short ones. Shortest first fails too: a short one can sit across two others.", "idea": "Finishing earliest leaves the most time for everything else. Any best plan can swap its first activity for the one that ends earliest and still work.", "why": { "sort": "Earliest finish first: that is the greedy rule.", "cmp": { "take": "It starts once you are free, so it fits.", "*": "It starts before you are free, so it clashes: skip it." }, "take": "Take it and become busy until it ends.", "ret": "Every activity was looked at once." }, "pitfall": { "sort": "Sorting by start time or by length gives fewer activities.", "cmp": "Using > instead of >=: an activity starting exactly when you are free fits." }, "predict": [{ "at": "cmp", "opts": [{ "label": "It fits: take it", "tags": ["take"] }, { "label": "It clashes: skip it", "tags": ["loop", "ret"] }], "q": "Does this activity fit?", "why": "Compare its start with the time you are free." }], "cost": { "derive": ["Sorting: O(n log n).", "One comparison per activity: n.", "The chosen list holds up to n activities."], "space": "O(n)" }, "quiz": [{ "q": "Which rule picks the most activities?", "opts": ["Starts first", "Shortest first", "Ends first", "Longest first"], "a": 2, "why": "It leaves the most time free afterwards." }, { "q": "Free at 7. Can an activity from 7 to 9 be taken?", "opts": ["Yes", "No"], "a": 0, "why": "Start ≥ free time is fine." }], "cheat": { "use": "Maximum non-overlapping intervals; fewest removals to remove overlaps.", "spot": "'maximum number of meetings', 'non-overlapping', 'remove fewest'.", "time": "O(n log n)", "space": "O(n)", "mistakes": ["Sorting by start", "Off-by-one on touching intervals"], "related": ["Non-overlapping intervals", "Maximum length of pair chain", "Minimum arrows to burst balloons"] }, "module": "greedy" }, { "id": "jump-game", "title": "Jump problems", "what": "A row of squares where each one says how far you may jump from it. Find the fewest jumps to reach the last square.", "need": "The same pattern appears in levels of a game, hops between radio towers, or refuelling stops: how few stops get you to the end?", "how": ["Each jump lets you reach a range of squares", "Scan the range and remember the farthest square any of them reaches", "At the end of the range, you must jump", "The next range ends at that farthest square"], "analogy": "crossing a river on stepping stones: you only commit to a jump when you have to, and then you land where you can go farthest next.", "level": "Intermediate", "needs": ["greedy-choice", "array-max"], "sims": ["jump-game"], "goals": ["Track the farthest reachable square", "Jump only at the edge of the range", "Spot when the end can't be reached"], "problem": "Squares [2, 3, 1, 1, 4, 2, 1, 1, 3]. What is the fewest number of jumps from the first square to the last?", "natural": "Try every jump length from every square: a search over all paths.", "limit": "The number of paths grows exponentially.", "idea": "Don't choose a landing square early. Scan the squares you can reach with this many jumps, keep the farthest point any of them reaches, and jump only when you reach the edge.", "why": { "far": "This square might extend how far the next jump can go.", "cmp": { "jump": "i is the edge of what the jumps so far can reach: to go further, one more jump is needed.", "stuck": "i is the edge of what the jumps so far can reach, so a jump is needed here.", "*": "i is still inside the current jump's range: no new jump is needed yet." }, "jump": "One more jump; the new range ends at the farthest point seen.", "stuck": "Nothing reaches past here: the end can't be reached." }, "pitfall": { "jump": "Jumping as far as possible from each square: the longest single jump is not always best.", "loop": "Looping to the last square too: you never need to jump from the last square." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Edge of the range: jump now", "tags": ["jump", "stuck"] }, { "label": "Inside the range: keep scanning", "tags": ["loop", "ret"] }], "q": "Must you jump at this square?", "why": "Compare i with the end of the current range." }], "cost": { "derive": ["One pass over the squares: n − 1 steps.", "Each step does a max and one comparison.", "Three numbers are kept: O(1) space."], "space": "O(1)" }, "quiz": [{ "q": "[1, 1, 1, 1]: fewest jumps?", "opts": ["1", "2", "3", "4"], "a": 2, "why": "Each jump moves one square: 3 jumps for 4 squares." }, { "q": "[3, 2, 1, 0, 4]: what happens?", "opts": ["2 jumps", "3 jumps", "The end can't be reached", "1 jump"], "a": 2, "why": "Every path lands on the 0 and stops." }], "cheat": { "use": "Fewest steps along a line where each position gives a range.", "spot": "'jump game', 'minimum jumps', 'video stitching', 'taps to water a garden'.", "time": "O(n)", "space": "O(1)", "mistakes": ["Greedy on the biggest single jump", "Not handling unreachable ends"], "related": ["Jump game", "Jump game II", "Video stitching"] }, "module": "greedy" }, { "id": "frac-knapsack", "title": "Fractional knapsack", "what": "Filling a bag with the most value, when you may take part of an item (like sugar, gold dust or time).", "need": "When things can be split, the best plan is simple: fill up with the most valuable stuff per kilo first.", "how": ["Work out value per kilo for each item", "Sort items, richest per kilo first", "Take as much of each as fits", "Cut the last item to fill the bag exactly"], "analogy": "filling a jar at a pick-and-mix counter priced by weight: you scoop the most expensive sweets first, then the next, until the jar is full.", "level": "Intermediate", "needs": ["greedy-choice", "merge-sort"], "sims": ["frac-knap"], "goals": ["Rank items by value per kilo", "Take whole items while they fit", "Cut the last item"], "problem": "Items worth 60 (10 kg), 90 (20 kg) and 96 (30 kg); the bag holds 50 kg. Most value?", "natural": "Take the most valuable items first.", "limit": "The 96 item is the most valuable but the least per kilo; taking it first wastes room.", "idea": "Each kilo of room should hold the richest kilo on offer. Sorting by value per kilo and filling in that order does exactly that.", "why": { "sort": "Richest per kilo first.", "full": { "ret": "No room left means nothing more can go in.", "take": "There is still room, so take as much of this item as fits." }, "take": "Take all of it, or just the part that fits.", "add": "The value grows by the part taken, worked out in cents so it stays exact." }, "pitfall": { "sort": "Sorting by total value or by weight instead of value per kilo.", "take": "Using this on items that can't be cut: that is the 0/1 knapsack, which needs dynamic programming." }, "predict": [{ "at": "full", "opts": [{ "label": "Room left: take some", "tags": ["take"] }, { "label": "Bag full: stop", "tags": ["ret"] }], "q": "Can anything more go in?", "why": "Look at the room left in the bag." }], "cost": { "derive": ["Sorting n items: O(n log n).", "One pass to fill: n checks.", "O(n log n) time."], "space": "O(n)" }, "quiz": [{ "q": "What do you sort by?", "opts": ["Value", "Weight", "Value per kilo", "Name"], "a": 2, "why": "Each kilo of room should hold as much value as possible." }, { "q": "Does the same greedy rule work when items can't be cut?", "opts": ["Yes", "No"], "a": 1, "why": "Whole items can leave wasted room; that version needs dynamic programming." }], "cheat": { "use": "Splittable resources: fill by best ratio.", "spot": "'fraction allowed', 'per unit', 'can take part of'.", "time": "O(n log n)", "space": "O(n)", "mistakes": ["Wrong sort key", "Using it for 0/1 knapsack", "Floating-point rounding"], "related": ["Maximum units on a truck", "Fractional knapsack"] }, "module": "greedy" }, { "id": "greedy-fail", "title": "Recognizing when greedy approaches fail", "what": "Greedy rules feel right but are not always right. This lesson runs the greedy rule and an exact check side by side, so you can see when greedy loses.", "need": "A wrong greedy answer looks just as confident as a right one. You need a way to test the rule before you trust it.", "how": ["Run the greedy rule", "Work out the true best answer for every smaller amount", "Compare the two", "One counter-example is enough to reject the rule"], "analogy": "a hiker who always walks uphill to reach the highest peak: they can get stuck on a small hill and never reach the mountain.", "level": "Intermediate", "needs": ["greedy-choice", "dp-coins"], "sims": ["greedy-fail"], "goals": ["Find a case where greedy is wrong", "Build the true answer for every amount", "Learn to look for counter-examples"], "problem": "Coins 1, 3 and 4. What is the fewest coins for 6?", "natural": "Biggest coin first: 4, then 1, then 1. Three coins.", "limit": "3 + 3 makes 6 with two coins. Taking 4 first was the wrong move, and greedy never undoes a move.", "idea": "To be sure, build up from small amounts: the best for amount a is one coin plus the best for a − c, for the best choice of last coin c. Then compare with greedy.", "why": { "gtake": "Greedy grabs as many of the biggest coin as fit, and never looks back.", "init": "Fill a box per amount; 0 needs no coins.", "try": { "better": "Using c as the last coin beats the best way found so far: the rest is the best answer for a − c.", "*": "c does not fit, or using it as the last coin is no better than what is known." }, "better": "A better way to make a: write it in.", "ret": "Compare: if the true best is smaller, the greedy rule is wrong for these coins." }, "pitfall": { "gtake": "Trusting greedy because it worked on a few examples.", "try": "Reading a − c before it is filled: build amounts from small to large." }, "predict": [{ "at": "try", "opts": [{ "label": "Better: write it in", "tags": ["better"] }, { "label": "Not better: try the next coin", "tags": ["try", "cell", "ret"] }], "q": "Does ending with this coin beat the best so far?", "why": "Compare best[a − c] + 1 with best[a]." }], "cost": { "derive": ["Greedy: one division per coin type: O(k).", "Exact check: amount boxes × k coins = amount × k comparisons.", "The table holds amount + 1 numbers."], "space": "O(amount)" }, "quiz": [{ "q": "Coins 1, 3, 4 and amount 6: greedy gives?", "opts": ["2 coins", "3 coins", "4 coins", "6 coins"], "a": 1, "why": "4 + 1 + 1." }, { "q": "How do you show a greedy rule is wrong?", "opts": ["Prove it in general", "Find one input where it loses", "Run it faster", "Sort the input"], "a": 1, "why": "One counter-example is enough." }], "cheat": { "use": "Before trusting greedy, test small cases against an exact method.", "spot": "Coin change, 0/1 knapsack, scheduling with weights: greedy often fails there.", "time": "Exact check O(amount × k)", "space": "O(amount)", "mistakes": ["Trusting greedy from a few examples", "Not trying small counter-examples"], "related": ["Coin change", "0/1 knapsack", "Weighted interval scheduling"] }, "module": "greedy" }, { "id": "subsets", "title": "Subsets", "what": "Listing every group you can make from some items, including none and all of them.", "need": "Trying every combination of toppings, features or team members starts here. It is also the simplest backtracking pattern.", "how": ["Look at the items one at a time", "Branch: once with the item, once without", "When every item is decided, save what you picked", "Undo the last choice and try the other branch"], "analogy": "packing for a trip with a checklist: for each item you decide 'pack it' or 'leave it', and each full set of decisions is one possible suitcase.", "level": "Intermediate", "needs": ["factorial", "dyn-array"], "sims": ["subsets"], "goals": ["See the include/exclude tree", "Undo a choice when you come back up", "Count 2ⁿ subsets"], "problem": "List every subset of [1, 2, 3].", "natural": "Write them out by hand: singles, pairs, the whole set…", "limit": "By hand it is easy to miss one, and it does not tell a program what to do for any list.", "idea": "Each item has exactly two options, in or out. Walk the tree of those choices: every path from the top to the bottom is one subset, and undoing the last choice lets you take the other path.", "why": { "leaf": { "save": "Every item is decided, so the picked list is complete.", "take": "Some items are still undecided: decide the next one." }, "save": "Save a copy, because pick keeps changing.", "take": "Go down the 'with it' branch first.", "undo": "Back up and take the 'without it' branch." }, "pitfall": { "save": "Saving pick itself instead of a copy: every saved subset ends up empty.", "undo": "Forgetting to pop: later subsets keep items that should be gone." }, "predict": [{ "at": "leaf", "opts": [{ "label": "Every item decided: save it", "tags": ["save"] }, { "label": "Decide the next item: take it", "tags": ["take"] }], "q": "What does this call do next?", "why": "Compare i with the number of items." }], "cost": { "derive": ["Each item doubles the paths: 2ⁿ subsets.", "The tree has 2ⁿ⁺¹ − 1 calls.", "Copying each subset costs up to n: O(n · 2ⁿ) time; the path is n deep: O(n) extra space."], "space": "O(n)" }, "quiz": [{ "q": "How many subsets does a 4-item list have?", "opts": ["4", "8", "16", "24"], "a": 2, "why": "2⁴ = 16, counting the empty one." }, { "q": "Why save pick[:] instead of pick?", "opts": ["It is faster", "pick keeps changing; a copy freezes this subset", "It sorts it", "To remove duplicates"], "a": 1, "why": "Lists are shared references." }], "cheat": { "use": "Every combination of items, power sets, trying all choices.", "spot": "'all subsets', 'power set', 'every combination'.", "time": "O(n · 2ⁿ)", "space": "O(n)", "mistakes": ["Saving the list instead of a copy", "Forgetting to undo"], "related": ["Subsets", "Subsets II", "Letter case permutation"] }, "module": "backtracking" }, { "id": "permutations", "title": "Permutations", "what": "Listing every order of some items: every way to line them up.", "need": "Seating plans, schedules and route orders all ask 'which order?'. Permutations try them all.", "how": ["Fill the first spot with any unused item", "Mark it used and fill the next spot", "When every spot is full, save the order", "Give the item back and try the next one in that spot"], "analogy": "arranging books on a shelf: pick a book for the first slot, then one of the rest for the second, and so on; to try another arrangement, take the last book back off.", "level": "Intermediate", "needs": ["subsets"], "sims": ["permutations"], "goals": ["Fill spots one at a time", "Track which items are used", "See why there are n! orders"], "problem": "List every order of [1, 2, 3].", "natural": "Shuffle and write down new orders until you stop finding new ones.", "limit": "Random shuffling never tells you when you have them all.", "idea": "Spot 1 has n choices, spot 2 has n − 1, and so on. Walking that tree in order, with a 'used' mark that is undone on the way back, finds every order exactly once.", "why": { "leaf": { "save": "Every spot is filled: one complete order.", "*": "Not every spot is filled yet: keep choosing." }, "check": { "take": "This item is not on the current path yet, so it can go in this spot.", "*": "This item is already on the current path: it cannot be used twice." }, "take": "Use it for this spot and fill the rest.", "undo": "Give it back so another item can have this spot." }, "pitfall": { "undo": "Not clearing used[i] on the way back: later orders lose items.", "check": "Skipping the used check gives repeats like 1 1 1." }, "predict": [{ "at": "check", "opts": [{ "label": "Free: put it in this spot", "tags": ["take"] }, { "label": "Already used: try the next one", "tags": ["check", "undo", "ret"] }], "q": "Can this number go in the current spot?", "why": "Look at whether it is already on this path." }], "cost": { "derive": ["n · (n − 1) · … · 1 = n! complete orders.", "Each order is copied in n steps: O(n · n!) time.", "The path and the used marks: O(n) extra space."], "space": "O(n)" }, "quiz": [{ "q": "How many orders do 4 different items have?", "opts": ["16", "24", "12", "4"], "a": 1, "why": "4 × 3 × 2 × 1 = 24." }, { "q": "What does used[i] stop?", "opts": ["Sorting", "Using the same item twice in one order", "Recursion", "Copying"], "a": 1, "why": "Each item appears once per order." }], "cheat": { "use": "All orders, arrangements, trying every sequence.", "spot": "'all permutations', 'every order', 'arrangements'.", "time": "O(n · n!)", "space": "O(n)", "mistakes": ["Not undoing used", "Saving without a copy"], "related": ["Permutations", "Permutations II", "Next permutation"] }, "module": "backtracking" }, { "id": "combinations", "title": "Combinations", "what": "Choosing k items out of n when the order does not matter: {1, 2} is the same as {2, 1}.", "need": "Picking a team of 3 from 10 people, or 2 toppings from a menu: you want each group once, not once per order.", "how": ["Pick numbers in rising order only", "After picking x, only numbers above x may follow", "When k are picked, save the group", "Drop the last one and try the next number"], "analogy": "choosing a committee from a list sorted by name: once you've moved past someone, you never go back to them, so no committee is counted twice.", "level": "Intermediate", "needs": ["subsets"], "sims": ["combinations"], "goals": ["Avoid counting the same group twice", "Use a start index", "Spot dead ends"], "problem": "List every way to choose 2 of the numbers 1 to 4.", "natural": "List every order of 2 numbers and remove repeats.", "limit": "That makes k! copies of every group and then throws most away.", "idea": "Only ever add numbers bigger than the last one. Each group then appears in exactly one order: rising.", "why": { "leaf": { "save": "k numbers picked: a complete group.", "*": "Fewer than k numbers picked so far: keep choosing." }, "loop": "Only numbers from start up can go next, so groups stay rising.", "take": "Pick x; everything after it must be bigger.", "undo": "Drop x and try the next number in this spot." }, "pitfall": { "loop": "Starting the loop at 1 every time: {1, 2} and {2, 1} both appear.", "leaf": "Not stopping at k: the tree keeps growing." }, "predict": [{ "at": "leaf", "opts": [{ "label": "k picked: save the group", "tags": ["save"] }, { "label": "Not enough yet: keep picking", "tags": ["loop"] }], "q": "Is this group complete?", "why": "Count how many numbers are picked." }], "cost": { "derive": ["There are C(n, k) = n! / (k! (n − k)!) groups.", "Each is copied in k steps: O(k · C(n, k)).", "Dead ends add some calls; stopping when too few numbers are left removes them."], "space": "O(k)" }, "quiz": [{ "q": "How many ways to choose 2 of 4?", "opts": ["4", "6", "8", "12"], "a": 1, "why": "C(4, 2) = 6." }, { "q": "Why start the next loop at x + 1?", "opts": ["Speed only", "So each group appears once, in rising order", "To sort the output", "No reason"], "a": 1, "why": "Going back to smaller numbers would make the same group in another order." }], "cheat": { "use": "Choosing k of n, teams, lottery picks.", "spot": "'choose k', 'combinations', order doesn't matter.", "time": "O(k · C(n, k))", "space": "O(k)", "mistakes": ["Restarting from 1", "Counting orders as different groups"], "related": ["Combinations", "Combination sum III"] }, "module": "backtracking" }, { "id": "combo-sum", "title": "Combination sum", "what": "Finding every way to add up to a target using numbers from a list, where each number may be used again.", "need": "Making an amount from coins, a weight from plates, a time from blocks: you want every exact way, and you want to stop early when you overshoot.", "how": ["Subtract a candidate from what is left", "The same candidate may be used again", "Skip candidates bigger than what is left", "When nothing is left, save the way"], "analogy": "loading a lift to an exact weight: add a box, see what's left, and never try a box heavier than the space that remains.", "level": "Intermediate", "needs": ["combinations"], "sims": ["combo-sum"], "goals": ["Reuse a candidate", "Cut branches that overshoot", "Avoid repeats in a different order"], "problem": "Using 2, 3 and 5 as often as you like, list every way to make 8.", "natural": "Try every sequence of numbers until the sum reaches or passes 8.", "limit": "Sequences repeat the same way in different orders (2 + 3 + 3, 3 + 2 + 3, …) and keep going after they overshoot.", "idea": "Track what is left. Only try candidates from the current one onwards (so each way is built in one order) and only when they fit.", "why": { "leaf": { "save": "Exactly 0 left: a way to make the target.", "*": "Something is still left to make: keep adding candidates." }, "check": { "take": "This candidate fits in what is left, so try it.", "*": "This candidate is bigger than what is left: it can only overshoot, so skip it." }, "take": "Use it; the same index is passed on, so it can be used again.", "undo": "Take it back off and try the next candidate." }, "pitfall": { "take": "Passing i + 1 instead of i: each number can then be used only once.", "check": "Not cutting oversized candidates: the tree grows into negative amounts." }, "predict": [{ "at": "check", "opts": [{ "label": "It fits: use it", "tags": ["take"] }, { "label": "Too big: skip it", "tags": ["check", "undo", "ret"] }], "q": "Does this candidate fit into what is left?", "why": "Compare the candidate with the amount left." }], "cost": { "derive": ["Each call branches over up to k candidates.", "A path is at most target / smallest deep.", "Worst case k^(t/m); cutting oversized candidates removes most branches."], "space": "O(t/m)" }, "quiz": [{ "q": "Ways to make 4 from 1 and 2 (reuse allowed, order ignored)?", "opts": ["2", "3", "4", "5"], "a": 1, "why": "1+1+1+1, 1+1+2, 2+2." }, { "q": "Why start the loop at start, not 0?", "opts": ["Speed only", "So 2 + 3 and 3 + 2 are not both counted", "To allow reuse", "To sort"], "a": 1, "why": "Candidates are used in a fixed order." }], "cheat": { "use": "All ways to reach a sum with reuse.", "spot": "'combinations that sum to', 'unlimited use'.", "time": "Exponential in the worst case", "space": "O(target / smallest)", "mistakes": ["Wrong index for reuse", "Counting orders twice"], "related": ["Combination sum", "Combination sum II", "Coin change II"] }, "module": "backtracking" }, { "id": "n-queens", "title": "N-Queens", "what": "Placing n chess queens on an n × n board so that no two can attack each other.", "need": "It is the classic puzzle for 'place things under rules', like timetables, seating with conflicts, or packing.", "how": ["Place one queen per row, top to bottom", "Slide it along the row until no earlier queen attacks it", "Go to the next row", "If a row has no safe spot, go back up and move the queen above"], "analogy": "seating guests who argue: seat one per table row, and if the next guest has nowhere safe, ask the previous one to move along.", "level": "Advanced", "needs": ["permutations"], "sims": ["n-queens"], "goals": ["Check columns and diagonals", "Back up when a row has no safe spot", "Count all solutions"], "problem": "How many ways can 4 queens sit on a 4 × 4 board without attacking each other?", "natural": "Try every way to put 4 queens on 16 squares.", "limit": "That is 1,820 placements for 4 × 4, and over 4 billion for 8 × 8.", "idea": "One queen per row is forced anyway. Place row by row and test each spot against the queens above; a bad spot cuts off everything below it.", "why": { "try": { "place": "No queen above attacks this column or its diagonals, so a queen can go here.", "*": "A queen above attacks this square along its column or a diagonal." }, "place": "Safe: put it down and move to the next row.", "done": { "remove": "Every row has a queen: one solution. Count it and go back.", "try": "Rows are still empty: try each column of the next row." }, "remove": "Lift the queen to try the next column in this row.", "back": "Every column of this row was tried: go back up." }, "pitfall": { "try": "Checking only columns: two queens on a diagonal still attack.", "remove": "Forgetting to lift the queen: the next try sees a queen that should be gone." }, "predict": [{ "at": "try", "opts": [{ "label": "Safe: place the queen", "tags": ["place"] }, { "label": "Attacked: slide on", "tags": ["try", "back"] }], "q": "Can a queen go here?", "why": "Look for a queen above in the same column or on a diagonal." }], "cost": { "derive": ["Row 1 has n spots, row 2 fewer safe ones, and so on: roughly n! paths, far fewer than nⁿ.", "Each safety check compares with up to n queens.", "The queens on the path: O(n) space."], "space": "O(n)" }, "quiz": [{ "q": "Two queens at (row 1, col 2) and (row 3, col 4). Do they attack?", "opts": ["Yes, diagonal", "No", "Yes, same column", "Yes, same row"], "a": 0, "why": "Rows differ by 2 and columns by 2: a diagonal." }, { "q": "How many solutions does the 4 × 4 board have?", "opts": ["0", "1", "2", "4"], "a": 2, "why": "Two mirror-image layouts." }], "cheat": { "use": "Placement puzzles with conflicts.", "spot": "'place n', 'no two attack', 'valid arrangements'.", "time": "Roughly O(n!)", "space": "O(n)", "mistakes": ["Missing the diagonal check", "Not undoing placements"], "related": ["N-Queens", "N-Queens II"] }, "module": "backtracking" }, { "id": "sudoku", "title": "Sudoku", "what": "Filling a grid so that every row, column and box holds each digit once, by trying digits and undoing them when stuck.", "need": "Puzzles, timetables and seat plans are filled the same way: try a value, check the rules, and back up when nothing fits.", "how": ["Find the first empty cell", "Try 1, 2, 3, 4 there", "Keep a digit that breaks no rule and move on", "If later cells get stuck, rub it out and try the next digit"], "analogy": "doing a puzzle in pencil: write a guess, carry on, and when you hit a contradiction, rub out your latest guess and try another.", "level": "Advanced", "needs": ["n-queens"], "sims": ["sudoku"], "goals": ["Check row, column and box", "Undo a digit when the rest fails", "See how rules cut the search"], "problem": "Fill a 4 × 4 sudoku: each row, column and 2 × 2 box holds 1 to 4 once.", "natural": "Try every way to fill the empty cells, then check the grid.", "limit": "With e empty cells that is 4^e grids to check: a 9 × 9 puzzle would never finish.", "idea": "Check the rules as soon as each digit goes in. A wrong digit is spotted at once, so whole families of bad grids are never built.", "why": { "full": { "call": "No empty cell left means every rule held: solved.", "cell": "There is still an empty cell to fill." }, "cell": "Fill cells in a fixed order: the first empty one.", "try": { "put": "This digit is not in the row, column or box yet, so it can go here.", "*": "This digit is already in the row, column or box, so it breaks the rules." }, "put": "It fits for now; carry on to the next cell." }, "pitfall": { "put": "Not rubbing the digit out when the rest fails, so a wrong guess stays.", "try": "Checking only the row and column and forgetting the box." }, "predict": [{ "at": "try", "opts": [{ "label": "Fits: write it in", "tags": ["put"] }, { "label": "Clashes: try the next digit", "tags": ["try", "fail"] }], "q": "Can this digit go here?", "why": "Look along its row, column and box." }], "cost": { "derive": ["Worst case: 4 digits for each of e empty cells, 4^e.", "Each check looks at 4 cells of the row, column and box.", "Rules cut almost every branch, so real puzzles need far fewer steps."], "space": "O(e)" }, "quiz": [{ "q": "In a 4 × 4 sudoku, which cells must hold different digits from a given cell?", "opts": ["Only its row", "Its row, column and 2 × 2 box", "Only its box", "All 16"], "a": 1, "why": "Three rules apply to every cell." }, { "q": "What happens when no digit fits a cell?", "opts": ["The puzzle is impossible", "Go back and change the previous guess", "Write 0", "Start again"], "a": 1, "why": "An earlier guess must be wrong." }], "cheat": { "use": "Constraint puzzles: fill cells under rules.", "spot": "'valid grid', 'fill so that', constraints per row/column/box.", "time": "Exponential worst case; small in practice", "space": "O(cells)", "mistakes": ["Not undoing a digit", "Missing the box rule"], "related": ["Sudoku solver", "Valid sudoku"] }, "module": "backtracking" }, { "id": "word-search", "title": "Word search", "what": "Checking whether a word can be traced on a letter grid by moving up, down, left or right, without using a cell twice.", "need": "Board games, maze paths and grid puzzles all ask 'is there a path that spells this?'.", "how": ["Start from every cell in turn", "If the cell has the next letter, mark it used", "Try its four neighbours for the letter after", "Unmark it on the way back"], "analogy": "tracing a word in a children's puzzle with a finger: keep your finger on each letter you've used, and lift it when the path turns out wrong.", "level": "Intermediate", "needs": ["dfs", "matrix-walk"], "sims": ["word-search"], "goals": ["Walk a grid with DFS", "Mark and unmark cells", "Stop at the first success"], "problem": "Can ABCCED be traced on the grid ABCE / SFCS / ADEE?", "natural": "List every path on the grid and look for the word.", "limit": "The number of paths explodes, and most are useless after one letter.", "idea": "Follow only cells with the right next letter, and mark the path so it can't loop back. A wrong letter ends that branch at once.", "why": { "miss": "A path can only go on from a cell inside the board, not already on the path, holding the right letter; any other cell ends this branch.", "mark": "Right letter: mark it so the path can't reuse it.", "unmark": "Put the letter back so other paths can use this cell.", "found": "Every letter matched.", "start": "Any cell could be the first letter." }, "pitfall": { "unmark": "Not unmarking: later starts find cells wrongly blocked.", "mark": "Not marking: the path can bounce between two cells and reuse letters." }, "predict": [{ "choice": ["Yes, cells can repeat", "No, each cell once per path", "Only the first cell", "Only if the letters match"], "answer": 1, "q": "Can a path use the same cell twice?", "why": "The cell is marked with # while it is on the path." }], "cost": { "derive": ["Any of the R × C cells can start.", "From each letter, up to 4 directions, L letters deep: 4^L paths per start at worst.", "The path is L deep: O(L) extra space."], "space": "O(L)" }, "quiz": [{ "q": "Why unmark the cell on the way back?", "opts": ["To save memory", "So other paths can use it", "To stop the search", "It is not needed"], "a": 1, "why": "It was only off-limits for that one path." }, { "q": "Which moves are allowed?", "opts": ["8 directions", "Up, down, left, right", "Right and down only", "Any cell"], "a": 1, "why": "Neighbours share a side." }], "cheat": { "use": "Paths on a grid that spell or match a sequence.", "spot": "'adjacent cells', 'word in grid', 'not reused'.", "time": "O(R · C · 4^L)", "space": "O(L)", "mistakes": ["Forgetting to unmark", "Checking bounds after reading the cell"], "related": ["Word search", "Word search II"] }, "module": "backtracking" }, { "id": "decision-tree", "title": "Decision tree exploration", "what": "Seeing a search as a tree of yes/no choices, and exploring it smartly: cutting branches that can't work and stopping at the first answer.", "need": "Most backtracking problems are this tree in disguise. Knowing when to cut and when to stop turns hopeless searches into fast ones.", "how": ["Each level decides one thing: use this number or not", "Check the node: done? impossible?", "Cut any branch that has already overshot", "Stop the whole search at the first success"], "analogy": "a choose-your-own-adventure book: at each page you pick a path, and if it leads to a dead end you flip back to the last choice. Once you reach the treasure, you close the book.", "level": "Intermediate", "needs": ["subsets"], "sims": ["subset-sum"], "goals": ["Draw the decision tree", "Prune branches early", "Stop at the first success"], "problem": "Can some of 8, 6, 7, 5 add up to exactly 12?", "natural": "List every subset and add each one up.", "limit": "That always builds all 2ⁿ subsets, even when an early one works or a branch is clearly too big.", "idea": "Walk the tree but check at every node: if the amount left hits 0, stop; if it goes below 0, nothing underneath can help, so cut it.", "why": { "hit": { "dead": "Something is still left to make, so the search goes on.", "*": "Nothing left to make: success." }, "dead": { "branch": "Numbers are left and the total has not overshot: try with and without the next number.", "*": "Overshot, or no numbers left: this branch can't succeed." }, "branch": "Try using the number first; only if that fails, try skipping it.", "ret": "The answer, and how much of the tree was never needed." }, "pitfall": { "dead": "Not cutting at left < 0: the search explores hopeless branches.", "branch": "Collecting all results when only yes/no is asked: the early stop is lost." }, "predict": [{ "at": "dead", "opts": [{ "label": "Still possible: branch", "tags": ["branch"] }, { "label": "Dead end: back up", "tags": ["hit", "ret"] }], "q": "What happens at this node?", "why": "Look at the amount left and the numbers left." }], "cost": { "derive": ["Two branches per number: up to 2ⁿ⁺¹ − 1 nodes.", "Pruning and stopping early cut most of them.", "The path is n deep: O(n) space."], "space": "O(n)" }, "quiz": [{ "q": "When can a branch be cut?", "opts": ["When it is on the left", "When what is left is already below 0", "Never", "After 3 levels"], "a": 1, "why": "All numbers are positive, so it can only get worse." }, { "q": "Why does `or` matter here?", "opts": ["It is faster to type", "It skips the second branch once the first succeeds", "It sorts the numbers", "It counts calls"], "a": 1, "why": "Short-circuiting is the early stop." }], "cheat": { "use": "Yes/no searches over choices; pruning.", "spot": "'is it possible', 'can you reach', 'partition'.", "time": "O(2ⁿ) worst case", "space": "O(n)", "mistakes": ["No pruning", "Not stopping early"], "related": ["Partition equal subset sum", "Target sum", "Matchsticks to square"] }, "module": "backtracking" }, { "id": "fib-tree", "title": "Overlapping subproblems", "analogy": "asking the same question to the same person again and again because nobody wrote the answer down.", "what": "Drawing every call a recursive function makes as a tree, to see how much work it repeats.", "need": "Plain recursion can solve the same small problem thousands of times. The tree makes that visible.", "how": ["fib(n) calls fib(n − 1) and fib(n − 2).", "Each of those calls two more, and so on down to fib(1) and fib(0).", "The same calls, like fib(3), appear many times in the tree.", "That repeated work is what dynamic programming removes."], "level": "Intermediate", "needs": ["factorial"], "sims": ["recursion"], "goals": ["Draw the call tree of a recursive function", "Spot the same subproblem being solved again and again", "See why the plain version grows exponentially"], "problem": "fib(0) = 0, fib(1) = 1, and each number after is the sum of the two before. What is fib(30)?", "natural": "Write it exactly as defined: fib(n) = fib(n − 1) + fib(n − 2).", "limit": "fib(n − 1) and fib(n − 2) each call further down, and they repeat each other's work. fib(30) makes over 2.6 million calls.", "idea": "Draw the calls as a tree and the repeats jump out: fib(3) appears again and again. These overlapping subproblems are the sign that dynamic programming can help: solve each one once and reuse it (the next lesson).", "why": { "rec": "Two calls per call: the tree roughly doubles with each level.", "base": { "baseret": "n is 0 or 1: fib answers directly.", "rec": "n is 2 or more, so fib needs the two smaller answers first." } }, "pitfall": { "rec": "The code is correct, just hopelessly slow for n above about 35." }, "predict": [{ "at": "base", "opts": [{ "label": "Base case: return n", "tags": ["baseret"] }, { "label": "Call fib(n − 1) first", "tags": ["rec"] }], "q": "What happens next?", "why": "Only n < 2 returns at once." }], "cost": { "derive": ["calls(n) = 1 + calls(n − 1) + calls(n − 2), which grows like fib itself: about 1.6ⁿ.", "That is exponential: each +1 to n multiplies the work by about 1.6.", "The stack is only n deep, so space is O(n) even though time is exponential."], "space": "O(n) stack" }, "quiz": [{ "q": "How many times is fib(2) called while computing fib(5) the plain way?", "opts": ["1", "2", "3", "5"], "a": 2, "why": "fib(5) → fib(4), fib(3); the tree contains fib(2) three times." }, { "q": "What is the tell-tale sign that dynamic programming will help?", "opts": ["The function is recursive", "The same subproblems are solved repeatedly", "The input is sorted", "It uses a loop"], "a": 1, "why": "Overlapping subproblems can be solved once and reused." }], "cheat": { "use": "Recognising when a recursive solution is wasting work.", "spot": "A recursive call tree where the same arguments appear more than once.", "time": "Exponential, about O(1.6ⁿ)", "space": "O(n) stack", "mistakes": ["Assuming recursion is slow in general (it is the repeats here)", "Missing a base case for n = 0"], "related": ["Climbing stairs", "Fibonacci number", "Tribonacci"] }, "module": "dp" }, { "id": "fib-memo", "title": "Memoization", "analogy": "keeping a notebook of answers. Before working anything out, check the notebook; after working it out, write it down.", "what": "Recursion with a notebook: every answer is written down the first time it is worked out.", "need": "Without the notebook the same answers are worked out again and again, and the work explodes.", "how": ["Before working anything out, look in the notebook.", "If the answer is there, use it straight away.", "If not, work it out as usual.", "Write the answer in the notebook before returning it."], "level": "Intermediate", "needs": ["fib-tree", "two-sum"], "sims": ["fib-memo"], "naive": "recursion", "goals": ["Cache each answer the first time it is computed", "Count cache hits and the calls they save", "Turn exponential time into linear time"], "problem": "Compute fib(n) for large n, using the same recursive idea.", "natural": "The plain recursion from the last lesson.", "limit": "About 1.6ⁿ calls: fib(40) is over 300 million.", "idea": "Keep a memo (a dictionary) from n to fib(n). Check it at the start of every call; if the answer is there, return it at once. Each fib(k) is now computed only once.", "why": { "look": { "hit": "This n was solved before: one lookup replaces a whole subtree of calls.", "base": "This n is not solved yet, so it has to be worked out." }, "hit": "A hit returns instantly: the work was done earlier.", "rec": "Store the answer before returning, so every later call can reuse it." }, "pitfall": { "rec": "Forgetting to store the result gives the same exponential time as before.", "look": "In Python, a mutable default argument (memo={}) is shared between separate calls; pass it in or use functools.cache." }, "predict": [{ "at": "look", "opts": [{ "label": "Cache hit: return the saved answer", "tags": ["hit"] }, { "label": "Not saved yet: work it out", "tags": ["base"] }], "q": "Is fib(n) in the memo?", "why": "Anything computed once is in the memo from then on." }], "cost": { "derive": ["Each fib(k) for k = 2 … n is computed once: n − 1 additions.", "Every computed fib(k) is asked for at most twice, so calls are about 2n: O(n).", "The memo holds n entries and the stack is n deep: O(n) space.", "Compare: the plain version makes about 1.6ⁿ calls."], "space": "O(n)" }, "quiz": [{ "q": "With a memo, roughly how many calls does fib(30) make?", "opts": ["About 30", "About 60", "About 1,000", "About 2.7 million"], "a": 1, "why": "About two calls per value of n." }, { "q": "Memoization trades what for what?", "opts": ["Time for nothing", "Memory for time", "Time for memory", "Accuracy for speed"], "a": 1, "why": "It stores answers (memory) to skip recomputation (time)." }], "cheat": { "use": "Any recursive solution with overlapping subproblems: top-down dynamic programming.", "spot": "The same arguments repeat in the call tree, and the answer depends only on the arguments.", "time": "O(number of distinct states × work per state)", "space": "O(number of states) + stack", "mistakes": ["Not storing the result", "Using a key that does not capture the whole state", "Deep recursion overflow for large n (use tabulation)"], "related": ["Climbing stairs", "House robber", "Unique paths"] }, "module": "dp" }, { "id": "dp-coins", "title": "Tabulation: coin change", "analogy": "filling in a price table from 0 up to the amount, where each entry is built from entries already written in.", "what": "Filling a table of answers for every smaller amount, so each new answer is built from ones already in it.", "need": "Trying every mix of coins explodes as the amount grows. The table solves each amount once.", "how": ["Make a table with one box per amount, starting with 0 coins for amount 0.", "For each amount, try every coin: one coin plus the best way to make what is left.", "Keep the smallest count.", "The last box holds the answer."], "level": "Advanced", "needs": ["fib-memo"], "sims": ["dp-coins"], "goals": ["Define a state: dp[a] = fewest coins for amount a", "Fill a table from small amounts up", "Write the recurrence dp[a] = min(dp[a − c] + 1)"], "problem": "Coins of 1, 3 and 4. What is the fewest number of coins that make 6?", "natural": "Greedy: always take the biggest coin that fits. 4 + 1 + 1 = three coins.", "limit": "Greedy is wrong here: 3 + 3 = two coins. Trying every combination instead fixes that but grows exponentially with the amount.", "idea": "Solve every smaller amount first. The best way to make a ends with some coin c, and before it is the best way to make a − c. So dp[a] = min over coins of dp[a − c] + 1. Fill dp[1], dp[2], … in order and each answer is built from ones already in the table.", "why": { "cmp": { "set": "Using c as the last coin beats the best way found so far; the table already holds the best way to make a − c.", "*": "c does not fit, or using it last is no better than what the table holds." }, "set": "A better way to make a was found, so the table is updated.", "table": "dp[0] = 0 is the base case; INF marks amounts not reachable yet." }, "pitfall": { "init": "Using a huge INF in Java and then adding 1 can overflow; amount + 1 is a safe 'impossible'.", "ret": "Returning dp[amount] without checking for INF reports a nonsense answer when no mix works." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Better: update dp[a]", "tags": ["set"] }, { "label": "Not better: try the next coin", "tags": ["coin", "loop", "ret"] }], "q": "Does this coin improve dp[a]?", "why": "Only a strictly smaller count replaces the table entry." }], "cost": { "derive": ["Amounts 1 … A, and for each every coin is tried once: A × C checks. O(A × C).", "The table has A + 1 entries: O(A) space.", "Trying every combination of coins is exponential in A."], "space": "O(A)" }, "quiz": [{ "q": "Coins 1, 3, 4. dp = [0, 1, 2, 1, 1, ?]. What is dp[5]?", "opts": ["1", "2", "3", "5"], "a": 1, "why": "4 + 1: dp[1] + 1 = 2." }, { "q": "Why does greedy fail for coins 1, 3, 4 and amount 6?", "opts": ["It is too slow", "Taking the biggest coin first leads to 4 + 1 + 1 instead of 3 + 3", "It cannot use 1s", "It always fails"], "a": 1, "why": "The locally best choice is not part of the best overall answer." }], "cheat": { "use": "Fewest or number of ways to reach a total; knapsack-style choices.", "spot": "An optimal answer for n is built from optimal answers for smaller n (optimal substructure), with overlapping subproblems.", "time": "O(amount × coins)", "space": "O(amount)", "mistakes": ["Trusting greedy", "Forgetting the unreachable case", "Wrong loop order for counting combinations vs permutations"], "related": ["Coin change", "Coin change II (number of ways)", "Perfect squares"] }, "module": "dp" }, { "id": "climb-stairs", "title": "Climbing stairs", "what": "Counting the ways to climb n stairs taking 1 or 2 steps at a time, by building on the answers for fewer stairs.", "need": "It is the gentlest dynamic programming problem: a small answer is reused to build the next one, instead of recounting everything.", "how": ["There is 1 way to stand at the bottom", "To reach stair i, your last move came from i − 1 or i − 2", "So ways[i] = ways[i − 1] + ways[i − 2]", "Fill the stairs from the bottom up"], "analogy": "counting routes up a hill path where you can take one or two stones at a time: the routes to each stone are the routes to the stone just below plus the one two below.", "level": "Beginner", "needs": ["fib-memo"], "sims": ["climb"], "goals": ["Write a rule that builds on smaller answers", "Fill a table bottom-up", "See why it is the Fibonacci pattern"], "problem": "In how many ways can you climb 6 stairs, 1 or 2 at a time?", "natural": "List every sequence of 1s and 2s that adds to 6.", "limit": "The number of sequences grows like 1.6ⁿ: 89 for 10 stairs, over a million for 30.", "idea": "Every route to stair i ends with a last move of 1 or 2. So the routes to i are the routes to i − 1 plus the routes to i − 2, both already counted.", "why": { "init": "Standing at the bottom counts as one way: the empty route.", "loop": "Work upwards, so the two stairs below are always ready.", "set": "Add the two ways the last move could have come from.", "ret": "The top stair holds the answer." }, "pitfall": { "init": "Starting ways[0] at 0: then nothing ever adds up.", "set": "Reading ways[i − 2] when i is 1: there is no stair −1." }, "predict": [{ "choice": ["8", "5", "15", "2"], "answer": 0, "q": "Stair 3 has 3 ways and stair 4 has 5 ways. How many ways to reach stair 5?", "why": "ways[5] = ways[4] + ways[3] = 5 + 3." }], "cost": { "derive": ["One addition per stair: n additions, O(n).", "The table holds n + 1 numbers: O(n) space (two are enough, see Space optimization).", "Counting every route would be about 1.6ⁿ."], "space": "O(n)" }, "quiz": [{ "q": "ways for 1, 2, 3 stairs are 1, 2, 3. For 4?", "opts": ["4", "5", "6", "7"], "a": 1, "why": "3 + 2." }, { "q": "Which famous sequence is this?", "opts": ["Primes", "Fibonacci", "Squares", "Powers of two"], "a": 1, "why": "Each term is the sum of the two before." }], "cheat": { "use": "Counting ways when each step has a few fixed sizes.", "spot": "'how many ways', 'distinct ways to reach'.", "time": "O(n)", "space": "O(n), or O(1)", "mistakes": ["Wrong base case", "Index −1"], "related": ["Climbing stairs", "Min cost climbing stairs", "Decode ways"] }, "module": "dp" }, { "id": "house-robber", "title": "House robber", "what": "Choosing houses along a street to collect the most money, never taking two neighbours.", "need": "Many 'pick items with a no-neighbours rule' problems (scheduling with rest days, choosing non-adjacent seats) have this shape.", "how": ["best[i] = the most from the first i houses", "Take house i: its money plus best[i − 2]", "Skip it: best[i − 1]", "Keep the bigger"], "analogy": "picking apples from trees in a row where shaking one tree scares the birds off its neighbours: for each tree, decide whether this one plus the best from two back beats the best so far.", "level": "Intermediate", "needs": ["climb-stairs"], "sims": ["house-robber"], "goals": ["Write a take-or-skip rule", "Use answers from one and two steps back", "Read the answer from the last cell"], "problem": "Houses hold 6, 2, 8, 9, 4, 3. What is the most you can take without two neighbours?", "natural": "Take the biggest house, then the biggest allowed one, and so on.", "limit": "Greedy fails: taking 9 blocks both 7 and 3, and the best mix is not always the biggest first.", "idea": "The best for the first i houses either skips house i (best[i − 1]) or takes it, which forces skipping house i − 1 (best[i − 2] + money). Both are already known.", "why": { "init": "No houses, no money.", "pick": "Taking this house means the house before it must be skipped.", "set": "Keep whichever is bigger: take it or skip it.", "ret": "The last cell covers the whole street." }, "pitfall": { "pick": "Adding best[i − 1] when taking the house: that breaks the neighbour rule.", "set": "Trying to rebuild which houses were taken from best alone; you need to trace back the choices." }, "predict": [{ "at": "loop", "only": ["pick"], "var": "take", "q": "If we take this house, how much do we get?", "why": "Its money plus best[i − 2]." }], "cost": { "derive": ["One max per house: n comparisons, O(n).", "The table: n + 1 numbers, O(n) space (two numbers are enough).", "Trying every allowed set of houses is exponential."], "space": "O(n)" }, "quiz": [{ "q": "Houses 5, 1, 1, 5. Best?", "opts": ["6", "10", "11", "7"], "a": 1, "why": "Take the two 5s: they are not neighbours." }, { "q": "Taking house i, which earlier answer can you add?", "opts": ["best[i − 1]", "best[i − 2]", "best[i]", "None"], "a": 1, "why": "House i − 1 must be skipped." }], "cheat": { "use": "Pick non-adjacent items for the biggest total.", "spot": "'adjacent', 'no two in a row', 'maximum sum'.", "time": "O(n)", "space": "O(n), or O(1)", "mistakes": ["Greedy by biggest", "Off-by-one between houses and best"], "related": ["House robber", "House robber II", "Delete and earn"] }, "module": "dp" }, { "id": "knapsack", "title": "Knapsack", "what": "Choosing whole items for a bag of limited size to get the most value. Items can't be cut.", "need": "Budget planning, packing, picking projects under a limit: whenever things come whole and capacity is fixed, this is the tool.", "how": ["dp[i][c] = best value using the first i items in a bag of size c", "Leave item i: dp[i − 1][c]", "Take it (if it fits): dp[i − 1][c − w] + v", "Keep the bigger; the answer is the bottom-right cell"], "analogy": "packing a carry-on by working out, for every smaller bag size, the best packing so far; each new item either fits into a smaller packing plus itself, or isn't worth it.", "level": "Advanced", "needs": ["house-robber", "frac-knapsack"], "sims": ["knapsack"], "goals": ["Build a 2D table row by row", "Compare take and leave", "See why greedy by value per kilo fails here"], "problem": "Items worth 6 (weight 1), 10 (weight 2), 12 (weight 3); the bag holds 5. Best value?", "natural": "Take the best value per kilo first, like the fractional knapsack.", "limit": "Whole items can leave wasted room: per kilo picks 6 and 10 (weight 3, value 16) and then 12 does not fit; 10 + 12 = 22 is better.", "idea": "For every item and every bag size, the best is either the best without this item, or this item plus the best for the room it leaves. Both come from the row above.", "why": { "init": "With no items, every bag is worth 0.", "row": "Add one item at a time; earlier rows are final.", "cmp": { "take": "Taking it (the row above, w columns left, plus v) beats leaving it.", "*": "It does not fit, or leaving it (same as the row above) is at least as good." }, "take": "Taking it is better: write the new value.", "ret": "All items, full bag: the bottom-right cell." }, "pitfall": { "cmp": "Reading dp[i][c − w] instead of dp[i − 1][c − w]: the item gets used twice.", "row": "Sorting by value per kilo and taking greedily: wrong for whole items." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Taking it is better", "tags": ["take"] }, { "label": "Leave it", "tags": ["cmp", "row", "ret"] }], "q": "Take this item for this bag size, or leave it?", "why": "Compare the cell above with v plus the cell above, w to the left." }], "cost": { "derive": ["(n + 1) × (W + 1) cells, each from two cells above: O(n · W).", "The table is O(n · W) (one row is enough if you fill it right to left).", "Trying every set of items is 2ⁿ."], "space": "O(n · W)" }, "quiz": [{ "q": "Why can't you just sort by value per kilo?", "opts": ["It is too slow", "Whole items can leave room unused", "Values can be negative", "It is the same"], "a": 1, "why": "That only works when items can be cut." }, { "q": "dp[i][c] when item i weighs more than c?", "opts": ["0", "dp[i − 1][c]", "v", "dp[i][c − 1]"], "a": 1, "why": "It can't go in, so copy the value without it." }], "cheat": { "use": "Whole items, one capacity, maximise value.", "spot": "'each item at most once', 'capacity', 'subset with limit'.", "time": "O(n · W)", "space": "O(n · W), or O(W)", "mistakes": ["Using the current row (reuses items)", "Greedy by ratio"], "related": ["Partition equal subset sum", "Target sum", "Ones and zeroes"] }, "module": "dp" }, { "id": "lcs", "title": "Longest common subsequence", "what": "The longest run of letters two words share in the same order, not necessarily side by side.", "need": "Comparing files (diff), DNA strands, or versions of a text all come down to finding what stays the same.", "how": ["dp[i][j] = the answer for the first i letters of a and j of b", "If the letters match: diagonal + 1", "If not: the better of up and left", "The answer is the bottom-right cell"], "analogy": "two friends retelling the same story: the longest list of events both tell in the same order is their common subsequence, even if each adds extra details.", "level": "Advanced", "needs": ["knapsack"], "sims": ["lcs"], "goals": ["Fill a grid of prefixes", "Use the diagonal on a match", "Take the best neighbour otherwise"], "problem": "How many letters do abcbdab and bdcaba share in order?", "natural": "List every subsequence of one word and check it in the other.", "limit": "A 7-letter word has 128 subsequences; a 30-letter one over a billion.", "idea": "Compare the last letters of two prefixes. If they match, they can end the common part: one more than without both. If not, one of them is not used: take the better answer without one or the other.", "why": { "init": "An empty word shares nothing: the edges are 0.", "cmp": { "match": "The last letters of these two prefixes match, so both can be used.", "best": "The last letters differ, so at most one of them can be used." }, "match": "Use both: the answer without them, plus 1.", "best": "One of the two letters is not used; keep the better option.", "ret": "The bottom-right cell covers both whole words." }, "pitfall": { "match": "Taking up or left + 1 on a match: that can count one letter twice.", "best": "Taking the min instead of the max." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Match: diagonal + 1", "tags": ["match"] }, { "label": "No match: best of up and left", "tags": ["best"] }], "q": "What fills this cell?", "why": "Compare the two letters." }], "cost": { "derive": ["(m + 1) × (n + 1) cells, each O(1): O(m · n).", "The grid is O(m · n) space (two rows are enough for the length alone).", "Trying all subsequences is 2ᵐ."], "space": "O(m · n)" }, "quiz": [{ "q": "LCS of abc and ac?", "opts": ["1", "2", "3", "0"], "a": 1, "why": "a and c, in order." }, { "q": "On a match, where does the + 1 come from?", "opts": ["Up", "Left", "The diagonal", "Anywhere"], "a": 2, "why": "Both letters are used, so drop both." }], "cheat": { "use": "Similarity of sequences, diff tools.", "spot": "'common subsequence', 'in order but not adjacent'.", "time": "O(m · n)", "space": "O(m · n)", "mistakes": ["Confusing subsequence with substring", "Wrong neighbour on match"], "related": ["Longest common subsequence", "Delete operation for two strings", "Shortest common supersequence"] }, "module": "dp" }, { "id": "lis", "title": "Longest increasing subsequence", "what": "The longest set of numbers you can pick from a list, keeping their order, where each is bigger than the one before.", "need": "Tracking rising trends, stacking boxes, or ordering tasks by two keys use this pattern.", "how": ["best[i] = longest rising run that ends at number i", "Start every best at 1 (the number alone)", "For each earlier smaller number j, try best[j] + 1", "The answer is the biggest best"], "analogy": "climbing stepping stones of different heights along a river, only ever stepping up: for each stone, the longest climb ending there is one more than the longest climb ending on a lower stone behind you.", "level": "Advanced", "needs": ["climb-stairs"], "sims": ["lis"], "goals": ["Define the answer for 'ending here'", "Look back at every earlier number", "Take the max at the end"], "problem": "What is the longest rising subsequence of 12, 4, 15, 6, 9, 3, 20, 11?", "natural": "Try every subsequence and check if it rises.", "limit": "There are 2ⁿ subsequences.", "idea": "A rising run that ends at i must have, just before i, a run ending at some smaller number j. So best[i] is 1 + the best of those.", "why": { "init": "Each number alone is a run of 1.", "cmp": { "set": "nums[j] is smaller, and extending its run is longer than the best known for i.", "*": "nums[j] is not smaller, or extending its run is not longer." }, "set": "Extending that run is longer: keep it.", "ret": "The longest run can end anywhere: take the max." }, "pitfall": { "ret": "Returning best[-1]: the longest run need not end at the last number.", "cmp": "Using <= when the run must strictly rise." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Longer: extend that run", "tags": ["set"] }, { "label": "No improvement", "tags": ["cmp", "loop", "ret"] }], "q": "Does extending the run ending at j make a longer run here?", "why": "Check nums[j] < nums[i] and best[j] + 1 > best[i]." }], "cost": { "derive": ["Each i looks back at i earlier numbers: n(n − 1)/2 comparisons, O(n²).", "best holds n numbers: O(n) space.", "A smarter O(n log n) method keeps the smallest tail for each length and binary-searches it."], "space": "O(n)" }, "quiz": [{ "q": "LIS of 3, 1, 2?", "opts": ["1", "2", "3", "0"], "a": 1, "why": "1, 2." }, { "q": "Why start every best at 1?", "opts": ["Arbitrary", "Each number alone is a rising run", "To avoid zero division", "To sort"], "a": 1, "why": "A single number counts." }], "cheat": { "use": "Longest rising sequence, chains, nesting.", "spot": "'increasing subsequence', 'longest chain', 'envelopes'.", "time": "O(n²), or O(n log n)", "space": "O(n)", "mistakes": ["Returning the last cell", "Non-strict comparison"], "related": ["Longest increasing subsequence", "Russian doll envelopes", "Number of LIS"] }, "module": "dp" }, { "id": "edit-distance", "title": "Edit distance", "what": "The fewest single-letter changes (insert, delete or swap a letter) that turn one word into another.", "need": "Spell checkers, DNA comparison and 'did you mean…?' suggestions measure how far apart two words are.", "how": ["dp[i][j] = changes to turn the first i letters of a into the first j of b", "Edges: delete everything, or insert everything", "Same letter: free, copy the diagonal", "Different: 1 + the cheapest of delete, insert, swap"], "analogy": "a proofreader fixing a typo: at each letter they can cross it out, write a missing one in, or overwrite it, and they look for the fewest marks.", "level": "Advanced", "needs": ["lcs"], "sims": ["edit-distance"], "goals": ["Set up the edge cases", "Match the three moves to three neighbours", "Read the answer from the corner"], "problem": "How many changes turn bread into beard?", "natural": "Try every sequence of edits.", "limit": "There are endless edit sequences; you can't list them all.", "idea": "Look at the last letters. If they match, no change is needed there. If not, the last change was a delete (up), an insert (left) or a swap (diagonal): 1 + the cheapest of those.", "why": { "init": "Turning a word into nothing (or nothing into a word) takes one change per letter.", "cmp": { "same": "The last letters are equal, so this letter costs nothing.", "edit": "The last letters differ, so one change is needed." }, "same": "Copy the diagonal: no change for this letter.", "edit": "1 for this change, plus the cheapest smaller problem.", "ret": "The corner covers both whole words." }, "pitfall": { "init": "Leaving the edges at 0: every answer comes out too small.", "edit": "Forgetting the + 1 for the change itself." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Same letter: copy the diagonal", "tags": ["same"] }, { "label": "Different: 1 + cheapest move", "tags": ["edit"] }], "q": "What fills this cell?", "why": "Compare the two letters." }], "cost": { "derive": ["(m + 1) × (n + 1) cells, each a min of three: O(m · n).", "The grid: O(m · n) space (two rows are enough).", "Every cell is used once."], "space": "O(m · n)" }, "quiz": [{ "q": "Edit distance from cat to cut?", "opts": ["0", "1", "2", "3"], "a": 1, "why": "Swap a for u." }, { "q": "Which neighbour means 'delete a letter of the first word'?", "opts": ["Up (i − 1, j)", "Left (i, j − 1)", "Diagonal", "None"], "a": 0, "why": "One fewer letter of a, same part of b." }], "cheat": { "use": "Distance between strings, fuzzy matching.", "spot": "'minimum operations', 'insert, delete, replace'.", "time": "O(m · n)", "space": "O(m · n), or O(n)", "mistakes": ["Wrong edges", "Missing the + 1"], "related": ["Edit distance", "One edit distance", "Delete operation for two strings"] }, "module": "dp" }, { "id": "grid-dp", "title": "Grid-based dynamic programming", "what": "Filling a grid square by square, where each square's answer comes from the squares you could have arrived from.", "need": "Robot paths, cheapest routes across a map and counting paths in a maze all fill a grid this way.", "how": ["Moves only go right or down", "The start costs its own value", "Top row only from the left; left column only from above", "Elsewhere: the cheaper of above and left, plus this square"], "analogy": "walking across a city of one-way streets that only go east or south: the cheapest way to any corner is the cheaper of the corner to its north or west, plus this block's toll.", "level": "Intermediate", "needs": ["climb-stairs", "matrix-walk"], "sims": ["grid-path"], "goals": ["Fill a grid in row order", "Handle the edges", "Pick the cheaper neighbour"], "problem": "Moving only right or down, what is the cheapest path from the top-left to the bottom-right of 1 3 1 / 1 5 1 / 4 2 1?", "natural": "Try every right/down path and add up each.", "limit": "A 10 × 10 grid has 48,620 paths; 20 × 20 has 35 billion.", "idea": "You can only enter a square from above or from the left. Both of those are filled before it in row order, so take the cheaper and add this square.", "why": { "start": "The path starts here, so it pays this square.", "left": "In the top row, the only way in is from the left.", "up": "In the left column, the only way in is from above.", "both": "Two ways in: take the cheaper.", "ret": "The bottom-right square holds the cheapest whole path." }, "pitfall": { "both": "Filling column by column from the wrong side, so a neighbour is still 0.", "left": "Treating the edges like inner squares and reading outside the grid." }, "predict": [{ "choice": ["6", "8", "10", "12"], "answer": 0, "q": "Above costs 4, the left costs 6, this square costs 2. What goes here?", "why": "min(4, 6) + 2." }], "cost": { "derive": ["R × C squares, each O(1): O(R · C).", "The dp grid: O(R · C) space (one row is enough).", "Counting all paths: C(R + C − 2, R − 1), which explodes."], "space": "O(R · C)" }, "quiz": [{ "q": "From which squares can you enter a square?", "opts": ["Any neighbour", "Above or left", "Below or right", "Diagonal only"], "a": 1, "why": "Moves are right or down." }, { "q": "What is filled first?", "opts": ["The bottom-right", "The top-left", "The middle", "Any"], "a": 1, "why": "Every square needs the ones before it." }], "cheat": { "use": "Paths on grids with right/down moves, counting or cheapest.", "spot": "'grid', 'only right or down', 'minimum path sum', 'unique paths'.", "time": "O(R · C)", "space": "O(R · C), or O(C)", "mistakes": ["Edge handling", "Wrong fill order"], "related": ["Minimum path sum", "Unique paths", "Unique paths II"] }, "module": "dp" }, { "id": "state-machine", "title": "State transitions", "what": "Describing each day by a state (like 'holding a share' or 'not holding'), and working out the best value in each state from yesterday's.", "need": "Stock trading rules, game levels and traffic lights all move between a few states. Tracking the best per state makes hard rules easy.", "how": ["Name the states: holding, not holding", "Write how to reach each state today", "Holding: kept holding, or bought today", "Not holding: kept waiting, or sold today"], "analogy": "a shop sign that is either 'open' or 'closed': each day, decide whether to flip it, and keep track of the best takings so far for each side of the sign.", "level": "Advanced", "needs": ["house-robber"], "sims": ["stock-states"], "goals": ["Name the states", "Write the moves between them", "Update both states each day"], "problem": "Prices 7, 1, 5, 3, 6, 4. Buying and selling as often as you like (one share at a time), what is the most profit?", "natural": "Try every set of buy and sell days.", "limit": "That is exponential in the number of days.", "idea": "Only two numbers matter each day: the best money while holding, and the best while not. Each comes from yesterday's two by staying put or making one move.", "why": { "init": "Day 1: holding means you bought at that price.", "loop": "Each new day updates both states.", "step": "Each state keeps its old value or switches from the other state.", "ret": "Ending without a share is always at least as good." }, "pitfall": { "step": "Updating hold first and then using the new hold to compute free: use yesterday's values for both.", "ret": "Returning hold: you'd still be holding a share you paid for." }, "predict": [{ "choice": ["4", "5", "6", "10"], "answer": 1, "q": "Yesterday: holding = −1, not holding = 4. Today the price is 6. What is not holding today?", "why": "max(4, −1 + 6)." }], "cost": { "derive": ["Two max operations per day: O(n).", "Only two numbers are kept: O(1) space.", "More rules (cooldown, fees, limited trades) just add states."], "space": "O(1)" }, "quiz": [{ "q": "How do you become 'holding' today?", "opts": ["Only by buying today", "Keep holding, or buy today", "Sell today", "Wait"], "a": 1, "why": "Two ways in." }, { "q": "Adding a 'one day cooldown after selling' rule means…", "opts": ["A new state", "Sorting", "Nothing", "Recursion"], "a": 0, "why": "A cooldown is a third state." }], "cheat": { "use": "Day-by-day choices under rules.", "spot": "'buy and sell', 'cooldown', 'fee', 'at most k'.", "time": "O(n · states)", "space": "O(states)", "mistakes": ["Using today's value too early", "Missing a state"], "related": ["Best time to buy and sell stock II", "With cooldown", "With transaction fee"] }, "module": "dp" }, { "id": "space-opt", "title": "Space optimization", "what": "Keeping only the few previous answers a dynamic programming rule needs, instead of the whole table.", "need": "When n is in the millions, a table of n numbers is memory you don't need. Many rules only look back one or two steps.", "how": ["Check which earlier answers the rule reads", "House robber reads only i − 1 and i − 2", "Keep those two in variables", "Slide them forward each step"], "analogy": "climbing a ladder with only two hands: you only ever hold the rung below and the one you're reaching for, never the whole ladder.", "level": "Intermediate", "needs": ["house-robber"], "sims": ["rob-two"], "goals": ["Spot what the rule really reads", "Replace the table with variables", "Slide them in the right order"], "problem": "Solve house robber for 6, 2, 8, 9, 4, 3 with only two numbers of memory.", "natural": "Keep the full best table.", "limit": "It works, but uses memory for n + 1 numbers when only two are ever read.", "idea": "best[i] uses only best[i − 1] and best[i − 2]. Keep those two, compute the next, then slide: the old 'one back' becomes 'two back'.", "why": { "init": "Before any house, both are 0.", "loop": "Each house moves the window one step.", "set": "The new best uses the two kept numbers; then they slide along.", "ret": "The last 'one back' is the answer for the whole street." }, "pitfall": { "set": "Overwriting prev1 before computing with it: update both at once (or use a temporary).", "init": "Starting with the wrong base values." }, "predict": [{ "at": "loop", "only": ["set"], "var": "prev1", "q": "After this house, what will prev1 be?", "why": "max(prev1, prev2 + house)." }], "cost": { "derive": ["Same n comparisons as the table: O(n).", "Memory drops from n + 1 numbers to 2: O(1).", "The trick needs the rule to look back a fixed number of steps."], "space": "O(1)" }, "quiz": [{ "q": "Which rule can be shrunk to two variables?", "opts": ["One that reads only i − 1 and i − 2", "One that reads every earlier cell", "LCS needing the full path", "None"], "a": 0, "why": "Only what is read must be kept." }, { "q": "What is lost by not keeping the table?", "opts": ["Speed", "The ability to trace back which houses were taken", "The answer", "Nothing ever"], "a": 1, "why": "Rebuilding the choices needs the earlier values." }], "cheat": { "use": "Large n with rules that look back a little.", "spot": "dp[i] depends on dp[i − 1], dp[i − 2] only.", "time": "Unchanged", "space": "O(1) or O(row)", "mistakes": ["Updating in the wrong order", "Needing the table for reconstruction"], "related": ["House robber", "Climbing stairs", "Fibonacci number"] }, "module": "dp" }, { "id": "bit-and", "title": "AND", "what": "a & b compares two numbers bit by bit and keeps a 1 only where both have a 1.", "need": "It checks and keeps chosen bits: is a number odd (n & 1), is a setting switched on, which features two users share.", "how": ["Write both numbers in binary, lined up", "Look at one column at a time", "1 and 1 gives 1", "Anything with a 0 gives 0"], "analogy": "two light switches wired in a row: the bulb is on only when both switches are on.", "level": "Beginner", "needs": ["big-o"], "sims": ["bit-and"], "goals": ["Read numbers as bits", "Apply AND column by column", "Use & 1 to test the last bit"], "problem": "What is 12 & 10?", "natural": "Guess from the decimal numbers.", "limit": "AND works on bits; in decimal the answer looks random.", "idea": "Line the bits up: 12 is 1100, 10 is 1010. Only the 8s column has a 1 in both, so 12 & 10 = 8.", "why": { "loop": "One column, worth 2ᵏ, at a time.", "cmp": { "set": "Both numbers have a 1 at this bit, so AND gives 1.", "*": "At least one number has a 0 at this bit, so AND gives 0." }, "set": "Turn that bit of the answer on.", "ret": "Every column is done." }, "pitfall": { "cmp": "Mixing up & (bits) with and (true/false) in Python, or & with && in Java.", "loop": "Forgetting that bit k is worth 2ᵏ, starting from 1 on the right." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Both 1: write a 1", "tags": ["set"] }, { "label": "Not both: leave 0", "tags": ["loop", "ret"] }], "q": "Does this column get a 1?", "why": "Look at both bits in the column." }], "cost": { "derive": ["One check per bit: 8 here.", "The processor does all the columns of & in one step: O(1).", "No extra memory."], "space": "O(1)" }, "quiz": [{ "q": "7 & 5?", "opts": ["2", "5", "7", "12"], "a": 1, "why": "111 & 101 = 101." }, { "q": "n & 1 tells you…", "opts": ["If n is odd", "If n is a power of two", "n's sign", "n's length"], "a": 0, "why": "The last bit is 1 exactly for odd numbers." }], "cheat": { "use": "Testing and keeping bits; odd/even checks.", "spot": "'check if bit is set', masks, permissions.", "time": "O(1)", "space": "O(1)", "mistakes": ["& versus and/&&", "Operator precedence in Java comparisons"], "related": ["Number of 1 bits", "Power of two"] }, "module": "bits-math" }, { "id": "bit-or", "title": "OR", "what": "a | b compares two numbers bit by bit and gives a 1 wherever either has a 1.", "need": "It switches bits on: combining settings, adding a permission, merging two sets stored as bits.", "how": ["Line both numbers up in binary", "Look at one column at a time", "Any 1 gives 1", "0 and 0 gives 0"], "analogy": "two light switches wired side by side: the bulb is on if either switch is on.", "level": "Beginner", "needs": ["bit-and"], "sims": ["bit-or"], "goals": ["Apply OR column by column", "Use | to switch a bit on", "Compare OR with AND"], "problem": "What is 12 | 10?", "natural": "Add the numbers.", "limit": "12 + 10 = 22, but OR gives 14: shared bits are not added twice.", "idea": "1100 | 1010 = 1110 = 14. A column with a 1 in either number gets a 1, once.", "why": { "loop": "One column at a time.", "cmp": { "set": "At least one number has a 1 at this bit, so OR gives 1.", "*": "Both numbers have a 0 at this bit, so OR gives 0." }, "set": "Switch that bit of the answer on.", "ret": "Every column is done." }, "pitfall": { "cmp": "Thinking OR adds: shared 1s are not carried.", "set": "Using |= when you meant to clear a bit (that needs & with ~)." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Some 1: write a 1", "tags": ["set"] }, { "label": "Both 0: leave 0", "tags": ["loop", "ret"] }], "q": "Does this column get a 1?", "why": "Look for a 1 in either number." }], "cost": { "derive": ["One check per bit here: 8.", "The real | is one processor step.", "No extra memory."], "space": "O(1)" }, "quiz": [{ "q": "5 | 3?", "opts": ["8", "7", "1", "15"], "a": 1, "why": "101 | 011 = 111." }, { "q": "How do you switch bit k of x on?", "opts": ["x & (1 << k)", "x | (1 << k)", "x ^ k", "x >> k"], "a": 1, "why": "OR with a single 1 in column k." }], "cheat": { "use": "Setting bits, combining flags and sets.", "spot": "'set bit', 'merge flags', 'union of masks'.", "time": "O(1)", "space": "O(1)", "mistakes": ["Thinking | adds", "| versus or/||"], "related": ["Bitwise OR of subarrays", "Counting bits"] }, "module": "bits-math" }, { "id": "bit-xor", "title": "XOR", "what": "a ^ b gives a 1 where the two bits differ and a 0 where they are the same.", "need": "XOR flips bits and cancels pairs: toggling a setting, finding the odd one out, simple checksums.", "how": ["Line both numbers up in binary", "Look at one column at a time", "Different bits give 1", "Equal bits (two 0s or two 1s) give 0"], "analogy": "a hallway light with a switch at each end: flipping either switch changes the light, and flipping both puts it back.", "level": "Beginner", "needs": ["bit-or"], "sims": ["bit-xor"], "goals": ["Apply XOR column by column", "See that x ^ x = 0", "Use XOR to toggle bits"], "problem": "What is 12 ^ 10?", "natural": "Subtract the numbers.", "limit": "12 − 10 = 2, but XOR gives 6. It is about which bits differ, not subtraction.", "idea": "1100 ^ 1010 = 0110 = 6. The 8s column has 1 in both, so it cancels to 0.", "why": { "loop": "One column at a time.", "cmp": { "set": "The bits are different, so XOR gives 1.", "*": "The bits are the same, so XOR gives 0." }, "set": "Different: the answer gets a 1.", "ret": "Every column is done." }, "pitfall": { "cmp": "Writing ^ for powers: 2 ^ 3 is 1, not 8 (use 2 ** 3 or Math.pow).", "set": "Forgetting that two 1s cancel." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Different: write a 1", "tags": ["set"] }, { "label": "Same: leave 0", "tags": ["loop", "ret"] }], "q": "Does this column get a 1?", "why": "Compare the two bits." }], "cost": { "derive": ["One check per bit here: 8.", "The real ^ is one processor step.", "No extra memory."], "space": "O(1)" }, "quiz": [{ "q": "x ^ x is…", "opts": ["x", "0", "2x", "1"], "a": 1, "why": "Every bit equals itself." }, { "q": "x ^ 0 is…", "opts": ["0", "x", "1", "~x"], "a": 1, "why": "XOR with 0 changes nothing." }], "cheat": { "use": "Toggling, cancelling pairs, swaps without a temp.", "spot": "'appears twice except one', 'toggle', 'difference of bits'.", "time": "O(1)", "space": "O(1)", "mistakes": ["^ as power", "Forgetting x ^ x = 0"], "related": ["Single number", "Missing number", "Hamming distance"] }, "module": "bits-math" }, { "id": "bit-not", "title": "NOT", "what": "~n flips every bit: 0s become 1s and 1s become 0s.", "need": "It builds masks for clearing bits (x & ~mask) and explains how computers store negative numbers.", "how": ["Write n in binary", "Flip every bit", "In 8 bits that gives 255 − n", "Python's ~n is −n − 1"], "analogy": "a photo negative: every light spot turns dark and every dark spot turns light.", "level": "Beginner", "needs": ["bit-xor"], "sims": ["bit-not"], "goals": ["Flip bits by hand", "Know why ~5 is −6", "Use ~ to clear bits"], "problem": "What is ~5, and what is it in 8 bits?", "natural": "Expect a positive number with the bits flipped.", "limit": "Python prints −6. Numbers have no fixed width, so flipping also flips the endless 0s in front, which means negative.", "idea": "Within 8 bits, 00000101 flips to 11111010 = 250 = 255 − 5. Without a width, ~n = −n − 1 (two's complement).", "why": { "loop": "One column at a time.", "cmp": { "set": "n has a 0 at this bit, so NOT gives 1.", "*": "n has a 1 at this bit, so NOT gives 0." }, "set": "Switch that bit on.", "ret": "All 8 bits flipped: 255 − n." }, "pitfall": { "ret": "Expecting ~n to be positive in Python or Java.", "cmp": "Forgetting to mask with & 255 when you want an 8-bit answer." }, "predict": [{ "at": "cmp", "opts": [{ "label": "It was 0: becomes 1", "tags": ["set"] }, { "label": "It was 1: becomes 0", "tags": ["loop", "ret"] }], "q": "What happens to this bit?", "why": "NOT flips it." }], "cost": { "derive": ["One check per bit here: 8.", "The real ~ is one processor step.", "No extra memory."], "space": "O(1)" }, "quiz": [{ "q": "In Python, ~0 is…", "opts": ["0", "1", "−1", "255"], "a": 2, "why": "−0 − 1." }, { "q": "How do you clear bit k of x?", "opts": ["x | (1 << k)", "x & ~(1 << k)", "x ^ ~k", "~x"], "a": 1, "why": "AND with a mask that has every bit but k." }], "cheat": { "use": "Clearing bits with masks, two's complement.", "spot": "'clear bit', 'complement', negative numbers in binary.", "time": "O(1)", "space": "O(1)", "mistakes": ["Expecting a positive result", "No width mask"], "related": ["Number complement", "Reverse bits"] }, "module": "bits-math" }, { "id": "bit-shift", "title": "Left and right shifts", "what": "x << k slides every bit k places left (multiplying by 2ᵏ); x >> k slides them right (dividing by 2ᵏ and dropping the remainder).", "need": "Shifts make single-bit masks (1 << k), read bit k ((x >> k) & 1), and multiply or halve quickly.", "how": ["<< 1 moves every bit up one place", "A 0 comes in on the right: the number doubles", ">> 1 moves every bit down one place", "The last bit falls off: the number halves, rounding down"], "analogy": "adding a zero to the end of a decimal number multiplies it by 10; shifting adds a zero in binary, so it multiplies by 2.", "level": "Beginner", "needs": ["bit-and"], "sims": ["bit-shift"], "goals": ["Watch bits slide", "Link shifts with × 2 and // 2", "Make masks with 1 << k"], "problem": "What are 13 << 2 and 13 >> 2?", "natural": "Work out 13 × 4 and 13 / 4 in decimal.", "limit": "13 / 4 = 3.25, but 13 >> 2 is 3: the bits that fall off are gone, so it rounds down.", "idea": "1101 << 2 = 110100 = 52. 1101 >> 2 = 11 = 3, and the two dropped bits (0 and 1) are the remainder.", "why": { "left": "Every bit moves up a place; a 0 enters on the right.", "right": "Every bit moves down a place; the last bit drops off.", "ret": "<< k is × 2ᵏ; >> k is // 2ᵏ." }, "pitfall": { "right": "Expecting >> to round: it always rounds down (towards minus infinity for negatives in Python).", "left": "In Java, shifting an int past 31 bits loses bits; Python numbers just grow." }, "predict": [{ "choice": ["26", "6", "14", "12"], "answer": 0, "q": "What is 13 << 1?", "why": "Shifting left once doubles it." }], "cost": { "derive": ["Each shift is one processor step.", "Shifting by k at once is also one step.", "No extra memory."], "space": "O(1)" }, "quiz": [{ "q": "1 << 5?", "opts": ["5", "10", "32", "6"], "a": 2, "why": "2⁵." }, { "q": "How do you read bit k of x?", "opts": ["x << k", "(x >> k) & 1", "x ^ k", "x | k"], "a": 1, "why": "Slide bit k to the end, then keep only it." }], "cheat": { "use": "Masks, reading bits, fast × and // by powers of two.", "spot": "'bit k', '2 to the power', halving loops.", "time": "O(1)", "space": "O(1)", "mistakes": ["Expecting >> to round", "Overflow in fixed-width ints"], "related": ["Reverse bits", "Divide two integers"] }, "module": "bits-math" }, { "id": "count-bits", "title": "Counting set bits", "what": "Counting how many 1 bits a number has (its popcount).", "need": "Hamming distance, counting chosen items in a mask and many puzzles need the number of 1s.", "how": ["n − 1 flips the lowest 1 to 0 and the 0s below it to 1", "So n & (n − 1) removes exactly the lowest 1", "Repeat until n is 0", "Count the turns"], "analogy": "switching off the lights in a corridor from one end: each turn you find the nearest light still on and switch it off, and you count how many you switched.", "level": "Intermediate", "needs": ["bit-and"], "sims": ["count-bits"], "goals": ["See what n − 1 does to bits", "Remove the lowest 1 with n & (n − 1)", "Loop once per 1 bit"], "problem": "How many 1 bits does 1188 have?", "natural": "Check every bit position one by one.", "limit": "That looks at every bit, even the 0s: 32 or 64 checks for one number.", "idea": "n & (n − 1) wipes out the lowest 1 in one step, so the loop runs once per 1 bit, skipping the 0s entirely.", "why": { "loop": { "drop": "n still has a 1 bit, so remove the lowest one.", "ret": "n is 0: no 1 bits are left." }, "drop": "n & (n − 1) keeps every bit except the lowest 1.", "ret": "One turn per 1 bit." }, "pitfall": { "loop": "With negative numbers in Python, n never reaches 0: mask to a width first.", "drop": "Writing n & n − 1 in Java without brackets: − binds tighter, which happens to work, but brackets make it clear." }, "predict": [{ "at": "loop", "opts": [{ "label": "A 1 is left: remove it", "tags": ["drop"] }, { "label": "n is 0: done", "tags": ["ret"] }], "q": "Does the loop run again?", "why": "Look at whether n is 0." }], "cost": { "derive": ["One turn per 1 bit: O(number of 1s).", "At most the number of bits: O(log n).", "No extra memory."], "space": "O(1)" }, "quiz": [{ "q": "12 & 11?", "opts": ["8", "12", "11", "0"], "a": 0, "why": "1100 & 1011 = 1000: the lowest 1 is gone." }, { "q": "How many turns for 255?", "opts": ["1", "8", "255", "2"], "a": 1, "why": "255 has eight 1 bits." }], "cheat": { "use": "Popcount, Hamming weight, counting set flags.", "spot": "'number of 1 bits', 'Hamming'.", "time": "O(number of 1 bits)", "space": "O(1)", "mistakes": ["Negative numbers in Python", "Looping over every bit when you don't need to"], "related": ["Number of 1 bits", "Counting bits", "Hamming distance"] }, "module": "bits-math" }, { "id": "pow-two", "title": "Powers of two", "what": "A power of two (1, 2, 4, 8, …) has exactly one 1 bit. n & (n − 1) == 0 tests that in one step.", "need": "Sizes of tables, memory blocks and tree levels are powers of two; checking quickly is common.", "how": ["n − 1 turns the single 1 into 0 and fills the bits below with 1s", "So n and n − 1 share no 1 bits", "n & (n − 1) is 0 exactly for powers of two", "Exclude 0, which has no 1 at all"], "analogy": "a row of lights with exactly one switched on: knock out the lowest light, and if the row goes dark, there was only one.", "level": "Beginner", "needs": ["count-bits"], "sims": ["pow-two"], "goals": ["Spot the single 1 bit", "Test with n & (n − 1)", "Handle 0"], "problem": "Which of 8, 12, 1, 64, 0, 96 are powers of two?", "natural": "Keep dividing by 2 and see if you reach 1.", "limit": "That takes a loop per number; the bit test takes one step.", "idea": "Removing the lowest 1 bit (n & (n − 1)) leaves 0 only if it was the only 1 bit.", "why": { "cmp": { "keep": "n is positive and removing its lowest 1 bit leaves 0: it had exactly one 1 bit, so it is a power of two.", "*": "n is 0 or less, or removing its lowest 1 bit leaves something: not a power of two." }, "keep": "It passed: a power of two.", "ret": "Every number checked." }, "pitfall": { "cmp": "Forgetting n > 0: 0 & −1 is 0, but 0 is not a power of two.", "keep": "Precedence: in Java and Python, == binds tighter than &, so write (n & (n − 1)) == 0." }, "predict": [{ "at": "cmp", "opts": [{ "label": "Power of two: keep it", "tags": ["keep"] }, { "label": "Not a power of two", "tags": ["loop", "ret"] }], "q": "Is this number a power of two?", "why": "Look at n & (n − 1)." }], "cost": { "derive": ["One AND and one comparison per number: O(1) each.", "O(n) for n numbers.", "The output list at most n."], "space": "O(1)" }, "quiz": [{ "q": "Is 1 a power of two?", "opts": ["Yes, 2⁰", "No"], "a": 0, "why": "1 has a single 1 bit." }, { "q": "96 & 95?", "opts": ["0", "64", "96", "32"], "a": 1, "why": "1100000 & 1011111 = 1000000: not zero, so 96 is not a power of two." }], "cheat": { "use": "Quick power-of-two checks.", "spot": "'power of two', 'only one bit set'.", "time": "O(1)", "space": "O(1)", "mistakes": ["Forgetting n > 0", "Precedence of == and &"], "related": ["Power of two", "Power of four"] }, "module": "bits-math" }, { "id": "bitmask", "title": "Bit masks", "what": "Using the bits of one number as a row of on/off switches, one per item. Counting from 0 to 2ⁿ − 1 visits every subset.", "need": "Masks store sets compactly, let you test membership with one AND, and list subsets without recursion. They also power DP over subsets.", "how": ["Give item i the bit worth 2ⁱ", "A mask's 1 bits say which items are in", "Count mask from 0 to 2ⁿ − 1", "For each mask, collect items whose bit is 1"], "analogy": "a light panel with one switch per room: every pattern of switches is a different set of lit rooms, and counting in binary flips through every pattern.", "level": "Intermediate", "needs": ["bit-shift", "subsets"], "sims": ["bitmask"], "goals": ["Read a mask as a set", "Test bit i with (mask >> i) & 1", "List every subset by counting"], "problem": "List every subset of [4, 7, 9] using numbers as masks.", "natural": "Use recursion (take it or leave it).", "limit": "That works, but needs a call stack and is harder to loop over or store.", "idea": "Numbers 0 to 7 in binary are 000 to 111: every on/off pattern for 3 items, each exactly once.", "why": { "mask": "Every number from 0 to 2ⁿ − 1 is one pattern of switches.", "pick": "Bit i is 1 means item i is in this subset.", "ret": "2ⁿ masks, 2ⁿ subsets." }, "pitfall": { "pick": "Reading bits from the left: bit 0 is the rightmost one.", "mask": "Using range(2 * n) instead of range(1 << n)." }, "predict": [{ "choice": ["{7, 9}", "{4, 7}", "{4, 9}", "{9}"], "answer": 0, "q": "Items [4, 7, 9]. Which subset is mask 6 (binary 110)?", "why": "Bits 1 and 2 are on: items 7 and 9." }], "cost": { "derive": ["2ⁿ masks.", "Each checks n bits: O(n · 2ⁿ).", "A mask itself is one number: O(1) per set."], "space": "O(n)" }, "quiz": [{ "q": "With 4 items, how many masks?", "opts": ["4", "8", "16", "15"], "a": 2, "why": "2⁴, from 0 to 15." }, { "q": "Mask 0 means…", "opts": ["The first item", "The empty set", "All items", "An error"], "a": 1, "why": "No switch is on." }], "cheat": { "use": "Sets of up to ~20 items, subset loops, DP over subsets.", "spot": "'n ≤ 20', 'all subsets', 'visited set as a number'.", "time": "O(n · 2ⁿ)", "space": "O(1) per mask", "mistakes": ["Bit order", "Too many items (2ⁿ explodes)"], "related": ["Subsets", "Maximum product of word lengths", "Shortest path visiting all nodes"] }, "module": "bits-math" }, { "id": "xor-unique", "title": "Finding unique elements", "what": "When every number appears twice except one, XOR-ing them all leaves the one without a twin.", "need": "It finds the odd one out in one pass with no extra memory, where a set or dictionary would need O(n) space.", "how": ["Start with acc = 0", "XOR in every number", "A pair x ^ x cancels to 0", "Order doesn't matter, so what is left is the single number"], "analogy": "a light switch flipped by each guest: guests who come in and leave flip it twice and cancel out; the one who stays leaves their mark.", "level": "Intermediate", "needs": ["bit-xor"], "sims": ["xor-single"], "goals": ["Use x ^ x = 0 and x ^ 0 = x", "Cancel pairs in any order", "Solve it in O(1) space"], "problem": "In [4, 1, 2, 1, 2], which number has no twin?", "natural": "Count each number in a dictionary.", "limit": "That needs memory for every different number.", "idea": "XOR is like flipping switches: each pair flips the same bits twice, which undoes it. Only the lonely number's bits stay flipped.", "why": { "init": "0 changes nothing when XOR-ed in.", "xor": "Flip acc's bits wherever x has a 1.", "ret": "Pairs cancelled; the single number is left." }, "pitfall": { "xor": "Using it when a number can appear three times: XOR only cancels pairs.", "ret": "Expecting it to tell you where the number was." }, "predict": [{ "at": "loop", "only": ["xor"], "var": "acc", "q": "After XOR-ing in this number, what is acc?", "why": "Flip acc's bits where the number has 1s." }], "cost": { "derive": ["One XOR per number: O(n).", "One running value: O(1) space.", "A set would need O(n) space."], "space": "O(1)" }, "quiz": [{ "q": "3 ^ 5 ^ 3?", "opts": ["3", "5", "0", "11"], "a": 1, "why": "The 3s cancel." }, { "q": "Does the order of the numbers matter?", "opts": ["Yes", "No"], "a": 1, "why": "XOR can be regrouped and reordered freely." }], "cheat": { "use": "Odd one out among pairs; missing number.", "spot": "'every element appears twice except one'.", "time": "O(n)", "space": "O(1)", "mistakes": ["Using it for triples", "Starting acc at something other than 0"], "related": ["Single number", "Missing number", "Find the difference"] }, "module": "bits-math" }, { "id": "gcd-lcm", "title": "GCD and LCM", "what": "The greatest common divisor (the biggest number dividing both) and the least common multiple (the smallest number both divide).", "need": "Simplifying fractions, syncing repeating events, tiling and many number puzzles need GCD and LCM.", "how": ["gcd(a, b) = gcd(b, a mod b)", "Repeat until the second number is 0", "The first number is then the GCD", "lcm(a, b) = a / gcd × b"], "analogy": "tiling a 48 × 18 floor with the biggest square tiles that fit exactly: cut off 18 × 18 squares, then work on the strip left over, and so on.", "level": "Beginner", "needs": ["big-o"], "sims": ["gcd-lcm"], "goals": ["Run Euclid's algorithm", "Know why the remainder keeps the GCD", "Get the LCM from the GCD"], "problem": "What are the GCD and LCM of 48 and 18?", "natural": "List all divisors of both and find the biggest shared one.", "limit": "Listing divisors takes up to √n work per number and is slow for big numbers.", "idea": "Anything that divides a and b also divides a − b, and so a mod b. Swapping in the remainder shrinks the numbers fast without changing the GCD.", "why": { "loop": { "step": "The remainder is not 0 yet, so divide again.", "ret": "The remainder is 0: the last non-zero number divides everything before it." }, "step": "The leftover keeps every common divisor.", "ret": "The last non-zero number divides everything before it.", "lcm": "Divide first, then multiply, so the number stays small." }, "pitfall": { "lcm": "Computing a × b / gcd: a × b can overflow before dividing.", "step": "Updating a before computing a % b." }, "predict": [{ "at": "loop", "opts": [{ "label": "Remainder left: carry on", "tags": ["step"] }, { "label": "b is 0: done", "tags": ["ret"] }], "q": "Does Euclid's loop go on?", "why": "Look at b." }], "cost": { "derive": ["Every two steps the bigger number at least halves.", "So O(log min(a, b)) steps.", "Only two numbers are kept: O(1)."], "space": "O(1)" }, "quiz": [{ "q": "gcd(21, 14)?", "opts": ["7", "14", "3", "1"], "a": 0, "why": "21 mod 14 = 7, 14 mod 7 = 0." }, { "q": "lcm(4, 6)?", "opts": ["24", "12", "2", "10"], "a": 1, "why": "4 / 2 × 6." }], "cheat": { "use": "Fractions, cycles, tiling, number theory.", "spot": "'greatest common divisor', 'least common multiple', 'every k days'.", "time": "O(log min(a, b))", "space": "O(1)", "mistakes": ["Overflow in a × b", "Wrong update order"], "related": ["Greatest common divisor of strings", "Water and jug problem"] }, "module": "bits-math" }, { "id": "primes", "title": "Prime numbers", "what": "A prime is a number above 1 whose only divisors are 1 and itself. To test n, try divisors up to √n.", "need": "Primes are the building blocks of numbers, used in hashing, cryptography and many puzzles.", "how": ["Below 2 is not prime", "Try d = 2, 3, 4, …", "If d divides n, it is not prime", "Stop once d × d > n: it is prime"], "analogy": "checking if a rectangle of n tiles can be made other than a single row: if it can, one side is at most √n, so you only need to test short sides.", "level": "Beginner", "needs": ["big-o"], "sims": ["is-prime"], "goals": ["Test divisors", "Know why √n is enough", "Handle 0, 1 and 2"], "problem": "Is 97 prime?", "natural": "Try every number from 2 to 96.", "limit": "That is n − 2 tries; for 1,000,003 it is a million.", "idea": "If n = a × b, one of a and b is at most √n. So if nothing up to √n divides n, nothing does.", "why": { "small": "0 and 1 are not prime by definition.", "loop": { "cmp": "d × d is still at most n, so d could be a divisor: test it.", "ret": "d × d is past n: any divisor would pair with a smaller one already tried, so n is prime." }, "cmp": { "call": "d divides n: a divisor proves it is not prime.", "loop": "d does not divide n: try the next one." }, "ret": "No divisor up to √n: prime." }, "pitfall": { "loop": "Stopping at d < √n with floats: use d × d ≤ n to avoid rounding mistakes.", "small": "Calling 1 prime." }, "predict": [{ "at": "loop", "opts": [{ "label": "Try this divisor", "tags": ["cmp"] }, { "label": "Past √n: it is prime", "tags": ["ret"] }], "q": "Does the search go on?", "why": "Compare d × d with n." }], "cost": { "derive": ["At most √n − 1 tries: O(√n).", "1,000,003 needs about 1,000, not a million.", "No extra memory."], "space": "O(1)" }, "quiz": [{ "q": "To test 101, the biggest divisor to try is…", "opts": ["10", "50", "100", "11"], "a": 0, "why": "11 × 11 = 121 > 101." }, { "q": "Is 2 prime?", "opts": ["Yes", "No"], "a": 0, "why": "Only 1 and 2 divide it." }], "cheat": { "use": "Testing one number for primality.", "spot": "'is prime', 'factor', 'divisor'.", "time": "O(√n)", "space": "O(1)", "mistakes": ["Trying up to n", "Float square roots", "1 as prime"], "related": ["Count primes", "Ugly number", "Prime factorisation"] }, "module": "bits-math" }, { "id": "sieve", "title": "Sieve of Eratosthenes", "what": "Finding every prime up to n at once by crossing out the multiples of each prime.", "need": "When you need many primes (all up to a million), testing each one alone is slow. The sieve does them all together.", "how": ["Write out 2 to n", "The next number not crossed out is prime", "Cross out its multiples from p × p", "Stop once p × p > n"], "analogy": "a classroom where each student stands up in turn and every student whose seat number is a multiple of theirs sits down for good; whoever is still standing at the end is prime.", "level": "Intermediate", "needs": ["primes"], "sims": ["sieve"], "goals": ["Cross out multiples", "Start at p × p", "Know why it is so fast"], "problem": "List every prime up to 40.", "natural": "Test each number from 2 to 40 for primality.", "limit": "That is n tests of up to √n each: about n√n work.", "idea": "Each prime crosses out its own multiples. Every composite number gets crossed out by its smallest prime factor, so what remains is prime.", "why": { "init": "Every number might be prime until a smaller prime divides it.", "loop": { "check": "p × p is still at most n, so p may still have multiples to cross out.", "ret": "Past √n, every composite is already crossed out." }, "check": { "cross": "p is still standing, so no smaller prime divides it: it is prime. Cross out its multiples.", "loop": "p was crossed out earlier: it has a smaller prime factor, and its multiples are already crossed out." }, "cross": "Multiples of a prime are not prime.", "ret": "Whatever is still standing is prime." }, "pitfall": { "cross": "Starting at 2p instead of p × p: correct but repeats work smaller primes already did.", "check": "Crossing out multiples of numbers already crossed out: wasted work." }, "predict": [{ "at": "check", "opts": [{ "label": "Prime: cross out its multiples", "tags": ["cross"] }, { "label": "Already crossed out: skip it", "tags": ["loop"] }], "q": "Is this number still standing?", "why": "Look at whether a smaller prime crossed it out." }], "cost": { "derive": ["Prime p crosses out about n / p numbers.", "n/2 + n/3 + n/5 + … over primes ≈ n log log n.", "One flag per number: O(n) space."], "space": "O(n)" }, "quiz": [{ "q": "Why start crossing at p × p?", "opts": ["Speed only; smaller multiples were crossed by smaller primes", "It is required for correctness", "To save memory", "No reason"], "a": 0, "why": "2p, 3p, … already have a smaller prime factor." }, { "q": "When can the sieve stop?", "opts": ["At n", "When p × p > n", "At n / 2", "After 10 primes"], "a": 1, "why": "Every composite up to n has a factor at most √n." }], "cheat": { "use": "All primes up to n; smallest prime factors.", "spot": "'count primes less than n', many primality queries.", "time": "O(n log log n)", "space": "O(n)", "mistakes": ["Starting at 2p", "Loop bound"], "related": ["Count primes", "Closest prime numbers in range"] }, "module": "bits-math" }, { "id": "mod-arith", "title": "Modular arithmetic", "what": "Working with remainders: 17 mod 5 = 2. You can take the remainder after every step and still get the right final remainder.", "need": "Answers that would be huge (bᵉ, counts of ways) are asked 'mod 1,000,000,007'. Fast power with mod is also how encryption works.", "how": ["(a × b) mod m = ((a mod m) × (b mod m)) mod m", "Read the exponent's bits from the right", "Square b at each bit; multiply it in when the bit is 1", "Take mod m after every multiply"], "analogy": "a clock: after 12 it starts again at 1. You can add hours in any order and wrap around whenever you like; the time shown is the same.", "level": "Intermediate", "needs": ["bit-shift"], "sims": ["power-mod"], "goals": ["Keep numbers small with mod", "Compute bᵉ with about log e multiplications", "Read the exponent in binary"], "problem": "What is 3¹³ mod 7?", "natural": "Work out 3¹³ = 1,594,323, then take mod 7.", "limit": "For exponents in the thousands the number has thousands of digits, and multiplying e times is slow.", "idea": "13 = 8 + 4 + 1, so 3¹³ = 3⁸ × 3⁴ × 3¹. Squaring gives 3, 3², 3⁴, 3⁸ one after another; multiply in those whose bit is 1, taking mod 7 each time.", "why": { "loop": { "bit": "Bits of the exponent are left, so handle the next one.", "ret": "No bits are left: the answer is complete." }, "bit": { "mul": "This bit is 1, so this power of b is part of the answer.", "square": "This bit is 0, so this power of b is not needed." }, "mul": "Multiply it in, then take mod m.", "square": "The next bit is worth twice as much, so square b.", "ret": "Every bit used: result is bᵉ mod m." }, "pitfall": { "mul": "Taking mod only at the end: the numbers overflow (in Java) or get huge (in Python).", "square": "In Java, b × b can overflow int: use long." }, "predict": [{ "at": "bit", "opts": [{ "label": "Bit is 1: multiply it in", "tags": ["mul"] }, { "label": "Bit is 0: just square", "tags": ["square"] }], "q": "Is this power of b part of the answer?", "why": "Look at the lowest bit of e." }], "cost": { "derive": ["One squaring per bit of e: log₂ e.", "At most one more multiply per bit: ≤ 2 log₂ e in all.", "Numbers stay below m²: O(1) space."], "space": "O(1)" }, "quiz": [{ "q": "(14 × 9) mod 5 = ?", "opts": ["1", "4", "3", "2"], "a": 0, "why": "(4 × 4) mod 5 = 16 mod 5 = 1." }, { "q": "About how many multiplications for e = 1000?", "opts": ["1000", "About 20", "500", "10"], "a": 1, "why": "log₂ 1000 ≈ 10 squarings plus up to 10 multiplies." }], "cheat": { "use": "Big powers and counts mod m; hashing; cryptography.", "spot": "'mod 10⁹ + 7', 'large exponent', 'pow(x, n)'.", "time": "O(log e)", "space": "O(1)", "mistakes": ["Overflow before mod", "Negative remainders in Java (add m)"], "related": ["Pow(x, n)", "Super pow", "Count good numbers"] }, "module": "bits-math" }];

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
import { $, esc as esc4, lrMark, lrOn, lrRing, store } from "lr-shell";
import { lrSteps } from "lr-shell";
import { lrWith } from "lr-shell";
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
  if (ds.tab === "learn" && ds.id && DS_LES[ds.id]) return dsRenderLesson();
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
        <section class="ds-now" id="ds-now" aria-label="Right now" aria-live="polite"></section>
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
  dsCentre(L, true);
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
  el.innerHTML = `<p class="ds-now-h"><span>Right now</span><span class="tnum">${P.i + 1} of ${S.length}</span></p>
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
  const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (autoplay && !calm) ds.player.start();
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
      <section class="ds-card">${n(4, "The better idea")}${dsP2(L.idea)}${!lab ? `<button type="button" class="link-btn inline ds-watch" data-show="${L.sims[0]}">${DS_ICON.play}Watch ${esc4(alFind(L.sims[0]).title)}</button>` : ""}${typeof SR_SORTS !== "undefined" && L.sims.some((x) => SR_SORTS.includes(x)) ? `<button type="button" class="link-btn inline ds-watch" data-race="1">${DS_ICON.play}Race it against the other sorts</button>` : ""}</section>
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
      if (P.alive) P.go(d.j + 1);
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
  DSA_LESSONS,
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
