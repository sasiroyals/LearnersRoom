/* 26c-9-greedy.js: greedy algorithms. Each one makes the choice that looks best right now and never takes it back.
   The scenes put things on lanes along an axis (hours of the day, kilograms in a bag), so when the code sorts, the rows
   glide into their new order, and when it picks something, the block slides to where it now belongs. */

/* ---------- lanes: blocks along an axis ---------- */
/* o: {lanes:[labels], boxes:[{id, k, a, b, lane, t, cls}], U, X0, top, lane, max, step, marks:[{t, label, cls, y}],
       right:[[lane, text]], cap:[a, b, lane], axis:false, label, key, scale} */
import { esc } from './00-core.js';
import { alAdd, alCells, alPtr, scChip, scFly } from './20k-scenes.js';
import { alDef, alRint, pyList } from './21-algo.js';
import { dsRange, jArr } from './26-dsa-code.js';
import { lxEsc, lxOut, lxScene, lxTray } from './26c-0-kit.js';
import { hqLt, hqPush, hqReplace } from './26c-7-heaps.js';
export function grLanes(o){
  const U = o.U, X0 = o.X0 || 76, top = o.top || 30, LH = o.lane || 50, n = o.lanes.length, m0 = o.min || 0, X = t => X0 + (t - m0)*U;
  const yb = top + n*LH + 6, W = X(o.max) + (o.padR || 34), H = yb + (o.axis===false ? 4 : 30);
  let under = '';
  o.lanes.forEach((L, i)=>{ const y = top + i*LH + LH/2;
    if(o.laneLines!==false) under += `<line class="lx-tick lx-lane" x1="${X(m0)}" y1="${y}" x2="${X(o.max)}" y2="${y}"/>` ; if(L) under += (`<text class="lx-ll" x="${X0/2 - 2}" y="${y + 4}">${lxEsc(L)}</text>`); });
  if(o.cap){ const [a, b, lane] = o.cap, y = top + lane*LH + LH/2; under += `<rect class="lx-cap" x="${X(a) - 4}" y="${y - 23}" width="${(b - a)*U + 8}" height="46" rx="8"/>`; }
  (o.right || []).forEach(([lane, t, x])=>{ under += `<text class="lx-ll lx-lr" x="${X(x) + 10}" y="${top + lane*LH + LH/2 + 4}">${lxEsc(t)}</text>`; });
  if(o.axis!==false){
    under += `<line class="lx-tick" x1="${X(m0)}" y1="${yb}" x2="${X(o.max)}" y2="${yb}"/>`;
    for(let t = m0; t <= o.max; t += o.step || 2) under += `<line class="lx-tick" x1="${X(t)}" y1="${yb - 4}" x2="${X(t)}" y2="${yb + 3}"/><text class="lx-ll" x="${X(t)}" y="${yb + 19}">${t}</text>`;
  }
  (o.marks || []).forEach(m=>{ const x = X(m.t);
    under += `<g class="lx-l ${m.cls || ''}"><path class="lx-mark" d="M${x} ${top - 6} L${x} ${yb}"/></g><text class="lx-ll lx-ml ${m.cls || ''}" x="${x}" y="${top - 12 - (m.y || 0)}">${lxEsc(m.label)}</text>`; });
  const nodes = o.boxes.map(b=> ({id:'b' + b.id, k:b.k || 'iv' + b.id, kind:'box', x:X((b.a + b.b)/2), y:top + b.lane*LH + LH/2, w:Math.max(.4, b.b - b.a)*U, h:34, t:b.t, cls:'iv ' + (b.cls || '')}));
  return lxScene(nodes, [], {w:W, h:H, label:o.label, under, key:o.key, scale:o.scale || .8});
}
export const grPy = ps => '[' + ps.map(p=> `(${p[0]}, ${p[1]})`).join(', ') + ']';
export const grJ = ps => 'new int[][]{' + ps.map(p=> `{${p[0]}, ${p[1]}}`).join(', ') + '}';
/* the hours the input uses, widened to even hours, so short meetings are wide enough to read */
export function grHours(ps){ let lo = Math.min(...ps.map(p=> p[0])), hi = Math.max(...ps.map(p=> p[1])); lo -= lo % 2; hi += hi % 2; if(hi - lo < 6){ hi = Math.min(24, lo + 6); lo = hi - 6; } return {min:lo, max:hi, U:Math.min(64, 540/(hi - lo)), step: hi - lo > 12 ? 2 : 1}; }
export const grSpan = p => `${p[0]}–${p[1]}`;
export const GR_HOURS = I=> I.some(([s, e])=> !(s < e && e <= 24)) ? 'each one must end after it starts, and by hour 24' : '';
export function grRandHours(k){ const out = []; for(let i = 0; i < k; i++){ const s = Math.floor(Math.random()*20), e = Math.min(24, s + 1 + Math.floor(Math.random()*4)); out.push(s + '-' + e); } return out.join(', '); }
export const grDistinct = a => new Set(a).size===a.length;

/* ---------- 1. Greedy decision-making: making change with the biggest coin first ---------- */
alDef({ id:'coin-greedy', group:'Greedy', title:'Make change: biggest coin first',
  blurb:'Pay an amount with as few coins as possible by always grabbing the biggest coin that still fits.',
  time:'O(k log k + c)', space:'O(c)', ops:'Comparisons', opk:'cmp',
  cost:'Sorting k coin types costs O(k log k). Then each "does it fit?" check either takes a coin (at most c of those, c = coins paid) or moves on to the next type (k of those): k + c comparisons.',
  inputs:[{k:'coins', label:'Coin types', type:'ints', def:'1, 2, 5, 10, 20, 50', min:1, max:6, lo:1, hi:99}, {k:'amount', label:'Amount to pay', type:'int', def:'47', lo:1, hi:60}],
  check:I=> !grDistinct(I.coins) ? 'Coin types: list each coin once.' : !I.coins.includes(1) ? 'Coin types: include a 1, so every amount can be paid.' : '',
  rand:()=> ({coins:['1, 2, 5, 10, 20, 50', '1, 5, 10, 25', '1, 2, 5', '1, 3, 4', '1, 7, 10'][Math.floor(Math.random()*5)], amount:String(5 + Math.floor(Math.random()*56))}),
  src:`
def make_change(coins, amount):
    coins = sorted(coins, reverse=True)    #@sort
    used = []                              #@init
    for c in coins:                        #@loop
        while amount >= c:                 #@cmp
            amount -= c                    #@take
            used.append(c)
    return used                            #@ret

print(make_change([1, 2, 5, 10, 20, 50], 47))   #@call`,
  call: I=> `print(make_change(${pyList(I.coins)}, ${I.amount}))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> makeChange(int[] coins, int amount) {
        Integer[] cs = Arrays.stream(coins).boxed().sorted(Collections.reverseOrder()).toArray(Integer[]::new);   //@sort
        List<Integer> used = new ArrayList<>();     //@init
        for (int c : cs) {                          //@loop
            while (amount >= c) {                   //@cmp
                amount -= c;                        //@take
                used.add(c);
            }
        }
        return used;                                //@ret
    }

    public static void main(String[] args) {
        System.out.println(makeChange(new int[]{1, 2, 5, 10, 20, 50}, 47));   //@call
    }
}`,
  jcall: I=> `System.out.println(makeChange(${jArr(I.coins)}, ${I.amount}));`,
  pseudo:`
function make_change(coins, amount)
    sort coins, biggest first               #@sort
    used ← empty list                       #@init
    for each coin c                         #@loop
        while c still fits in amount        #@cmp
            pay c: amount ← amount − c      #@take
    return used                             #@ret

print make_change(coins, amount)            #@call`,
  trace(I, T){
    const cs = [...I.coins].sort((a, b)=> b - a), used = []; let amount = I.amount, cur = null, fits = null, fly = null;
    const V = (x={})=> Object.assign({coins:I.coins, cs: x.sorted===false ? I.coins : cs, used:[...used], amount, cur, fits, fly, start:I.amount}, x);
    const vars = ()=> ({amount, c: cur==null ? '—' : cur, used:pyList(used)});
    T.s('sort', 'Line the coins up from biggest to smallest. The greedy rule: always try the biggest one first.', vars(), V());
    T.s('init', `Nothing paid yet. ${amount} still to pay.`, vars(), V());
    for(const c of cs){
      cur = c; fits = null;
      T.s('loop', `Pick up the ${c} coin.`, vars(), V());
      while(true){
        T.op('cmp'); fits = amount >= c;
        T.s('cmp', fits ? `${c} fits into the ${amount} still to pay.` : amount ? `${c} is more than the ${amount} still to pay. Put it down and try a smaller coin.` : 'Nothing left to pay.', vars(), V());
        if(!fits) break;
        amount -= c; used.push(c);
        fly = [{from:'c' + c, to:'u' + (used.length - 1), text:String(c)}];
        T.s('take', `Pay with a ${c}. ${amount} left.`, vars(), V());
        fly = null;
      }
    }
    cur = null; fits = null;
    T.s('ret', `All paid with ${used.length} coin${used.length===1 ? '' : 's'}. The choice at each moment was simply "the biggest that fits".`, vars(), V());
    T.s('call', `print shows <b>${pyList(used)}</b>.`, vars(), V());
    return pyList(used);
  },
  view(s){
    const nodes = s.cs.map((c, i)=> ({id:'c' + c, k:'c' + c, kind:'box', x:56 + i*84, y:44, w:58, h:58, t:c,
      cls:'coin' + (c===s.cur ? (s.fits===false ? ' cur dim' : ' cur') : s.cur!=null && c > s.cur ? ' dim' : '')}));
    const W = 56 + Math.max(1, s.cs.length)*84 - 26;
    return `<div class="lx-wrap">${lxScene(nodes, [], {w:W, h:92, label:'Coin types, biggest first', scale:.8})}` +
      `<div class="sc-chips">${scChip('left', 'still to pay', s.amount, s.amount ? '' : 'good')}${scChip('count', 'coins used', s.used.length)}</div>` +
      `${lxOut('paid', s.used, {keys:s.used.map((_, i)=> 'u' + i), fresh:!!s.fly})}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({coins:[1, 2, 5, 10, 20, 50], amount:n, n}),
  count:I=>{ let a = I.amount, c = 0; for(const x of [...I.coins].sort((p, q)=> q - p)){ while(true){ c++; if(a < x) break; a -= x; } } return {cmp:c}; },
});

/* ---------- 2. Interval scheduling: how many meeting rooms? ---------- */
alDef({ id:'rooms', group:'Greedy', title:'Meeting rooms: reuse the room that frees up first',
  blurb:'Give every meeting a room, reusing a room as soon as it is free, and count how many rooms you need.',
  time:'O(n log n)', space:'O(n)', ops:'Comparisons', opk:'cmp',
  cost:'Sorting the meetings costs O(n log n). Then each meeting does one comparison with the earliest free time and one heap step of O(log n): n comparisons, O(n log n) in all.',
  inputs:[{k:'meetings', label:'Meetings (start-end, hours)', type:'pairs', def:'9-11, 10-12, 11-13, 9-10, 13-15, 12-14', min:1, max:8}],
  check:I=>{ const e = GR_HOURS(I.meetings); return e ? 'Meetings: ' + e + '.' : ''; },
  rand:()=> ({meetings:grRandHours(4 + Math.floor(Math.random()*4))}),
  src:`
import heapq

def min_rooms(meetings):
    meetings = sorted(meetings)              #@sort
    ends = []                                #@init
    for start, end in meetings:              #@loop
        if ends and ends[0] <= start:        #@cmp
            heapq.heapreplace(ends, end)     #@reuse
        else:
            heapq.heappush(ends, end)        #@new
    return len(ends)                         #@ret

print(min_rooms([(9, 11), (10, 12), (11, 13), (9, 10), (13, 15), (12, 14)]))   #@call`,
  call: I=> `print(min_rooms(${grPy(I.meetings)}))`,
  java:`
import java.util.*;

public class Main {
    static int minRooms(int[][] meetings) {
        Arrays.sort(meetings, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);   //@sort
        PriorityQueue<Integer> ends = new PriorityQueue<>();                         //@init
        for (int[] m : meetings) {                                                   //@loop
            if (!ends.isEmpty() && ends.peek() <= m[0]) {                            //@cmp
                ends.poll(); ends.add(m[1]);                                         //@reuse
            } else {
                ends.add(m[1]);                                                      //@new
            }
        }
        return ends.size();                                                          //@ret
    }

    public static void main(String[] args) {
        System.out.println(minRooms(new int[][]{{9, 11}, {10, 12}, {11, 13}, {9, 10}, {13, 15}, {12, 14}}));   //@call
    }
}`,
  jcall: I=> `System.out.println(minRooms(${grJ(I.meetings)}));`,
  pseudo:`
function min_rooms(meetings)
    sort meetings by start time               #@sort
    ends ← empty min-heap of end times        #@init
    for each (start, end) in meetings         #@loop
        if some room is free by start         #@cmp
            reuse it: swap in the new end     #@reuse
        else
            open a new room: push end         #@new
    return the number of rooms                #@ret

print min_rooms(meetings)                     #@call`,
  trace(I, T){
    const ms = I.meetings.map((p, i)=> ({id:i, s:p[0], e:p[1]}));
    const order = [...ms].sort((a, b)=> a.s - b.s || a.e - b.e);
    let q = ms.map(m=> m.id), cur = null, marks = [], fly = null, rooms = 0, ok = null;
    const placed = {}, ends = [];
    const V = (x={})=> Object.assign({ms, q:[...q], placed:Object.assign({}, placed), heap:ends.map(z=> ({e:z.k[0], room:z.room})), rooms, cur, marks, fly, ok}, x);
    const vars = ()=> ({start: cur==null ? '—' : ms[cur].s, end: cur==null ? '—' : ms[cur].e, ends:pyList(ends.map(z=> z.k[0]))});
    q = order.map(m=> m.id);
    T.s('sort', 'Line the meetings up by start time, earliest first. Watch the waiting line reorder.', vars(), V());
    T.s('init', 'No rooms yet. The heap will keep the time each room becomes free, smallest on top.', vars(), V());
    for(const m of order){
      cur = m.id; ok = null; marks = [{t:m.s, label:'starts ' + m.s, cls:'on'}];
      T.s('loop', `Next in line: the meeting from ${m.s} to ${m.e}.`, vars(), V());
      T.op('cmp');
      const free = ends.length ? ends[0].k[0] : null; ok = free!=null && free <= m.s;
      if(free!=null) marks = [{t:m.s, label:'starts ' + m.s, cls:'on'}, {t:free, label:'free at ' + free, cls: ok ? 'good' : 'bad', y: free===m.s ? 14 : 0}];
      T.s('cmp', free==null ? 'There are no rooms at all yet.' : ok ? `Room ${ends[0].room + 1} is the first to free up, at ${free}. That is not after ${m.s}, so it is free in time.` : `Even the first room to free up is busy until ${free}, after ${m.s}. Every room is busy.`, vars(), V());
      q = q.filter(id=> id!==m.id);
      fly = [{from:'q' + m.id, to:'iv' + m.id, text:grSpan([m.s, m.e])}];
      if(ok){ const r = ends[0].room; hqReplace(ends, {k:[m.e], room:r}, hqLt); placed[m.id] = r;
        T.s('reuse', `Reuse room ${r + 1}. It is now busy until ${m.e}.`, vars(), V());
      } else { const r = rooms++; hqPush(ends, {k:[m.e], room:r}, hqLt); placed[m.id] = r; T.g('aux', rooms);
        T.s('new', `Open room ${r + 1} for it. ${rooms} room${rooms > 1 ? 's' : ''} open now.`, vars(), V());
      }
      fly = null;
    }
    cur = null; marks = []; ok = null;
    T.s('ret', `${rooms} room${rooms > 1 ? 's are' : ' is'} enough. A new room only opened when every room was busy, so you can't do with fewer.`, vars(), V());
    T.s('call', `print shows <b>${rooms}</b>.`, vars(), V());
    return String(rooms);
  },
  view(s){
    const by = {}; s.ms.forEach(m=> by[m.id] = m);
    const lanes = dsRange(Math.max(1, s.rooms)).map(i=> 'room ' + (i + 1));
    const boxes = s.ms.filter(m=> s.placed[m.id]!=null).map(m=> ({id:m.id, a:m.s, b:m.e, lane:s.placed[m.id], t:grSpan([m.s, m.e]), cls: m.id===s.cur ? 'cur' : ''}));
    return `<div class="lx-wrap">${lxOut('waiting', s.q.map(id=> grSpan([by[id].s, by[id].e])), {keys:s.q.map(id=> 'q' + id)})}` +
      grLanes(Object.assign(grHours(s.ms.map(m=> [m.s, m.e])), {lanes, boxes, marks:s.marks, label:'Rooms over the day'})) +
      `${lxTray('Rooms free at (min-heap)', s.heap.map(h=> h.e), {cls:s.heap.length ? {0:s.ok===false ? 'bad' : 'found'} : {}, small:1, noIdx:1})}${scFly(s.fly)}</div>`;
  },
  gen:(n, kind)=> ({meetings:dsRange(n).map(i=> kind==='worst' ? [0, 24] : kind==='best' ? [i % 24, i % 24 + 1] : [i % 20, i % 20 + 1 + (i*7) % 4]), n}),
  count:I=>{ let rooms = 0; const ends = []; [...I.meetings].sort((a, b)=> a[0] - b[0] || a[1] - b[1]).forEach(m=>{
    if(ends.length && ends[0].k[0] <= m[0]) hqReplace(ends, {k:[m[1]]}, hqLt); else { hqPush(ends, {k:[m[1]]}, hqLt); rooms++; } });
    return {cmp:I.meetings.length, aux:rooms}; },
});

/* ---------- 3. Activity selection: the one that ends first ---------- */
alDef({ id:'activity', group:'Greedy', title:'Activity selection: pick what ends first',
  blurb:'Fit as many activities as you can into one day, never two at once, by always taking the one that finishes soonest.',
  time:'O(n log n)', space:'O(n)', ops:'Comparisons', opk:'cmp',
  cost:'Sorting by end time costs O(n log n). After that, one comparison per activity: n comparisons.',
  inputs:[{k:'acts', label:'Activities (start-end, hours)', type:'pairs', def:'1-4, 3-5, 0-6, 5-7, 3-9, 5-9, 6-10, 8-11', min:1, max:8}],
  check:I=>{ const e = GR_HOURS(I.acts); return e ? 'Activities: ' + e + '.' : ''; },
  rand:()=> ({acts:grRandHours(5 + Math.floor(Math.random()*4))}),
  src:`
def pick_activities(acts):
    acts = sorted(acts, key=lambda a: a[1])   #@sort
    chosen = []                               #@init
    free_at = 0
    for start, end in acts:                   #@loop
        if start >= free_at:                  #@cmp
            chosen.append((start, end))       #@take
            free_at = end
    return chosen                             #@ret

print(pick_activities([(1, 4), (3, 5), (0, 6), (5, 7), (3, 9), (5, 9), (6, 10), (8, 11)]))   #@call`,
  call: I=> `print(pick_activities(${grPy(I.acts)}))`,
  java:`
import java.util.*;

public class Main {
    static List<int[]> pickActivities(int[][] acts) {
        Arrays.sort(acts, (a, b) -> a[1] - b[1]);              //@sort
        List<int[]> chosen = new ArrayList<>();                //@init
        int freeAt = 0;
        for (int[] a : acts) {                                 //@loop
            if (a[0] >= freeAt) {                              //@cmp
                chosen.add(a);                                 //@take
                freeAt = a[1];
            }
        }
        return chosen;                                         //@ret
    }

    static String show(List<int[]> a) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < a.size(); i++) sb.append(i > 0 ? ", " : "").append("(").append(a.get(i)[0]).append(", ").append(a.get(i)[1]).append(")"); return sb.append("]").toString(); }

    public static void main(String[] args) {
        System.out.println(show(pickActivities(new int[][]{{1, 4}, {3, 5}, {0, 6}, {5, 7}, {3, 9}, {5, 9}, {6, 10}, {8, 11}})));   //@call
    }
}`,
  jcall: I=> `System.out.println(show(pickActivities(${grJ(I.acts)})));`,
  pseudo:`
function pick_activities(acts)
    sort acts by end time                     #@sort
    chosen ← empty, free_at ← 0               #@init
    for each (start, end) in acts             #@loop
        if start ≥ free_at                    #@cmp
            choose it, free_at ← end          #@take
    return chosen                             #@ret

print pick_activities(acts)                   #@call`,
  trace(I, T){
    const as = I.acts.map((p, i)=> ({id:i, s:p[0], e:p[1]}));
    const order = [...as].sort((a, b)=> a.e - b.e);
    let rows = as.map(a=> a.id), freeAt = 0, cur = null, ok = null, fly = null;
    const chosen = [], skipped = [];
    const V = (x={})=> Object.assign({as, rows:[...rows], chosen:[...chosen], skipped:[...skipped], freeAt, cur, ok, fly}, x);
    const vars = ()=> ({start: cur==null ? '—' : as[cur].s, free_at:freeAt, chosen:grPy(chosen.map(id=> [as[id].s, as[id].e]))});
    rows = order.map(a=> a.id);
    T.s('sort', 'Sort by finishing time: the activity that ends soonest goes on top. Watch the rows reorder.', vars(), V());
    T.s('init', 'Nothing chosen yet. You are free from hour 0.', vars(), V({start:1}));
    for(const a of order){
      cur = a.id; ok = null;
      T.s('loop', `Next: ${a.s} to ${a.e}. Of everything left, it ends soonest.`, vars(), V());
      T.op('cmp'); ok = a.s >= freeAt;
      T.s('cmp', ok ? `It starts at ${a.s}, and you are free from ${freeAt}. It fits.` : `It starts at ${a.s}, but you are busy until ${freeAt}. It clashes: skip it.`, vars(), V());
      if(ok){ chosen.push(a.id); freeAt = a.e;
        fly = [{from:'iv' + a.id, to:'o' + a.id, text:grSpan([a.s, a.e])}];
        T.s('take', `Take it. Ending at ${a.e} leaves the most of the day for the rest.`, vars(), V());
        fly = null;
      } else skipped.push(a.id);
    }
    cur = null; ok = null;
    const res = grPy(chosen.map(id=> [as[id].s, as[id].e]));
    T.s('ret', `${chosen.length} activit${chosen.length===1 ? 'y' : 'ies'} chosen, never two at once.`, vars(), V());
    T.s('call', `print shows <b>${esc(res)}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const by = {}; s.as.forEach(a=> by[a.id] = a);
    const boxes = s.rows.map((id, i)=> ({id, a:by[id].s, b:by[id].e, lane:i, t:grSpan([by[id].s, by[id].e]),
      cls: id===s.cur ? (s.ok===false ? 'cur bad' : 'cur') : s.chosen.includes(id) ? 'hit' : s.skipped.includes(id) ? 'dim' : ''}));
    const marks = s.start ? [] : [{t:s.freeAt, label:'free from ' + s.freeAt, cls:'good'}];
    return `<div class="lx-wrap">${grLanes(Object.assign(grHours(s.as.map(a=> [a.s, a.e])), {lanes:s.rows.map(()=> ''), boxes, X0:30, lane:42, marks, label:'Activities over the day'}))}` +
      `${lxOut('chosen', s.chosen.map(id=> grSpan([by[id].s, by[id].e])), {keys:s.chosen.map(id=> 'o' + id), fresh:!!s.fly})}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({acts:dsRange(n).map(i=> [i % 20, i % 20 + 1 + i % 4]), n}),
  count:I=> ({cmp:I.acts.length}),
});

/* ---------- 4. Jump problems: fewest jumps to the end ---------- */
alDef({ id:'jump-game', group:'Greedy', title:'Fewest jumps to the last square',
  blurb:'Each square says how far you may jump from it. Scan once, and only jump when you must, to the place that reaches farthest.',
  time:'O(n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'One pass over the squares: one "is this the edge of my range?" check per square, n − 1 at most. No square is looked at twice.',
  inputs:[{k:'nums', label:'Jump lengths', type:'ints', def:'2, 3, 1, 1, 4, 2, 1, 1, 3', min:1, max:12, lo:0, hi:9}],
  rand:()=> ({nums:alRint(6 + Math.floor(Math.random()*5), 1, 3).join(', ')}),
  src:`
def min_jumps(nums):
    jumps = 0                                  #@init
    edge = 0
    farthest = 0
    for i in range(len(nums) - 1):             #@loop
        farthest = max(farthest, i + nums[i])  #@far
        if i == edge:                          #@cmp
            if farthest <= i:                  #@stuck
                return -1
            jumps += 1                         #@jump
            edge = farthest
    return jumps                               #@ret

print(min_jumps([2, 3, 1, 1, 4, 2, 1, 1, 3]))  #@call`,
  call: I=> `print(min_jumps(${pyList(I.nums)}))`,
  java:`
public class Main {
    static int minJumps(int[] nums) {
        int jumps = 0;                                  //@init
        int edge = 0;
        int farthest = 0;
        for (int i = 0; i < nums.length - 1; i++) {     //@loop
            farthest = Math.max(farthest, i + nums[i]); //@far
            if (i == edge) {                            //@cmp
                if (farthest <= i) {                    //@stuck
                    return -1;
                }
                jumps++;                                //@jump
                edge = farthest;
            }
        }
        return jumps;                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(minJumps(new int[]{2, 3, 1, 1, 4, 2, 1, 1, 3}));   //@call
    }
}`,
  jcall: I=> `System.out.println(minJumps(${jArr(I.nums)}));`,
  pseudo:`
function min_jumps(nums)
    jumps ← 0, edge ← 0, farthest ← 0          #@init
    for i ← 0 to n − 2                         #@loop
        farthest ← max(farthest, i + nums[i])  #@far
        if i is the edge of this jump's range  #@cmp
            if farthest ≤ i: stuck, return −1  #@stuck
            jump: jumps + 1, edge ← farthest   #@jump
    return jumps                               #@ret

print min_jumps(nums)                          #@call`,
  trace(I, T){
    const a = I.nums, n = a.length; let jumps = 0, edge = 0, far = 0, prev = -1, i = null, fly = null, hit = null;
    const V = (x={})=> Object.assign({a, jumps, edge, far, prev, i, fly, hit}, x);
    const vars = ()=> ({i: i==null ? '—' : i, edge, farthest:far, jumps});
    T.s('init', 'You stand on square 0. With 0 jumps you can only be here, so this jump\'s range ends at 0.', vars(), V());
    for(i = 0; i < n - 1; i++){
      hit = null;
      T.s('loop', `Look at square ${i}: from here you may jump up to ${a[i]}.`, vars(), V());
      const was = far; far = Math.max(far, i + a[i]);
      if(far > was){ fly = [{from:'j' + i, to:'j' + Math.min(far, n - 1), text:'+' + a[i]}]; }
      T.s('far', far > was ? `From ${i} you could reach square ${i + a[i]}${i + a[i] >= n ? ' (past the end)' : ''}: the farthest so far.` : `${i} + ${a[i]} = ${i + a[i]} is not farther than ${far}.`, vars(), V());
      fly = null;
      T.op('cmp'); hit = i===edge;
      T.s('cmp', hit ? `Square ${i} is the edge of what ${jumps ? 'your ' + jumps + ' jump' + (jumps > 1 ? 's' : '') : 'standing still'} can reach. To go on, you must jump.` : `Square ${i} is inside the range (it ends at ${edge}). Keep scanning: no need to decide yet.`, vars(), V());
      if(hit){
        if(far <= i){ T.s('stuck', `Nothing seen so far reaches past square ${i}. The end can't be reached.`, vars(), V());
          i = null; T.s('call', 'print shows <b>-1</b>.', vars(), V()); return '-1'; }
        jumps++; prev = edge; edge = far;
        fly = [{from:'j' + prev, to:'j' + Math.min(edge, n - 1), text:'jump ' + jumps}];
        T.s('jump', `Jump ${jumps}. Choose the landing that reaches farthest: the new range ends at ${edge}${edge >= n - 1 ? ', which covers the last square' : ''}.`, vars(), V());
        fly = null;
      }
    }
    i = null; hit = null;
    T.s('ret', `The last square is inside the range: ${jumps} jump${jumps===1 ? '' : 's'}.`, vars(), V());
    T.s('call', `print shows <b>${jumps}</b>.`, vars(), V());
    return String(jumps);
  },
  view(s){
    const n = s.a.length, cls = {}, ptr = {};
    for(let k = 0; k < n; k++){
      if(k > s.prev && k <= s.edge) alAdd(cls, k, 'win');
      else if(k > s.edge && k <= s.far) alAdd(cls, k, 'c2');
      else if(k <= s.prev) alAdd(cls, k, 'seen');
    }
    if(s.i!=null){ alAdd(cls, s.i, s.hit ? 'found' : 'cur'); alPtr(ptr, s.i, 'i'); }
    alPtr(ptr, Math.min(s.edge, n - 1), 'edge'); if(s.far > s.edge) alPtr(ptr, Math.min(s.far, n - 1), 'farthest');
    return `<div class="lx-wrap"><div class="sc-chips">${scChip('jumps', 'jumps', s.jumps)}${scChip('edge', 'range ends at', s.edge)}${scChip('far', 'farthest seen', s.far)}</div>` +
      `${alCells(s.a, {cls, ptr, keys:s.a.map((_, k)=> 'j' + k), label:'Squares and how far each lets you jump'})}` +
      `<p class="lx-key"><span><i class="cur"></i>this jump's range</span><span><i class="lxc2"></i>one more jump reaches</span></p>${scFly(s.fly)}</div>`;
  },
  gen:(n, kind)=> ({nums: kind==='worst' ? dsRange(n).map(()=> 1) : kind==='best' ? dsRange(n).map(i=> i ? 1 : n) : dsRange(n).map(i=> 1 + (i*7) % 3)}),
  count:I=>{ const a = I.nums; let c = 0, edge = 0, far = 0; for(let i = 0; i < a.length - 1; i++){ far = Math.max(far, i + a[i]); c++; if(i===edge){ if(far <= i) break; edge = far; } } return c ? {cmp:c} : {}; },
});

/* ---------- 5. Fractional knapsack: best value per kilo first ---------- */
export const FK_IN = [{k:'items', label:'Items (value-weight)', type:'pairs', def:'60-10, 90-20, 96-30', min:1, max:6}, {k:'cap', label:'Bag holds (kg)', type:'int', def:'50', lo:1, hi:60}];
export const fkMoney = c => `${Math.floor(c/100)}.${String(c % 100).padStart(2, '0')}`;
export const fkRatio = (v, w)=> { const r = v/w; return Number.isInteger(r) ? String(r) : r.toFixed(2); };
export function fkOrder(items){ return items.map((p, id)=> ({id, v:p[0], w:p[1]})).sort((a, b)=>{ const x = a.v/a.w, y = b.v/b.w; return x > y ? -1 : x < y ? 1 : 0; }); }
alDef({ id:'frac-knap', group:'Greedy', title:'Fractional knapsack: best value per kilo first',
  blurb:'Fill a bag with the most value. You may cut items, so take the richest kilos first.',
  time:'O(n log n)', space:'O(n)', ops:'Comparisons', opk:'cmp',
  cost:'Sorting the items by value per kilo costs O(n log n). Then one "is the bag full?" check per item, at most n.',
  inputs:FK_IN,
  check:I=> I.items.some(([v, w])=> v < 1 || w < 1 || w > 60) ? 'Items: each value at least 1, each weight from 1 to 60.' : '',
  rand:()=> ({items:dsRange(3 + Math.floor(Math.random()*3)).map(()=> `${10 + Math.floor(Math.random()*90)}-${2 + Math.floor(Math.random()*25)}`).join(', '), cap:String(10 + Math.floor(Math.random()*40))}),
  src:`
def best_value(items, capacity):
    items = sorted(items, key=lambda it: it[0] / it[1], reverse=True)   #@sort
    cents = 0                                       #@init
    for value, weight in items:                     #@loop
        if capacity == 0:                           #@full
            break
        take = min(weight, capacity)                #@take
        cents += value * 100 * take // weight       #@add
        capacity -= take
    return "%d.%02d" % (cents // 100, cents % 100)  #@ret

print(best_value([(60, 10), (90, 20), (96, 30)], 50))   #@call`,
  call: I=> `print(best_value(${grPy(I.items)}, ${I.cap}))`,
  java:`
import java.util.*;

public class Main {
    static String bestValue(int[][] items, int capacity) {
        Arrays.sort(items, (a, b) -> Double.compare((double) b[0] / b[1], (double) a[0] / a[1]));   //@sort
        int cents = 0;                                  //@init
        for (int[] it : items) {                        //@loop
            if (capacity == 0) {                        //@full
                break;
            }
            int take = Math.min(it[1], capacity);       //@take
            cents += it[0] * 100 * take / it[1];        //@add
            capacity -= take;
        }
        return String.format("%d.%02d", cents / 100, cents % 100);   //@ret
    }

    public static void main(String[] args) {
        System.out.println(bestValue(new int[][]{{60, 10}, {90, 20}, {96, 30}}, 50));   //@call
    }
}`,
  jcall: I=> `System.out.println(bestValue(${grJ(I.items)}, ${I.cap}));`,
  pseudo:`
function best_value(items, capacity)
    sort items by value per kilo, best first     #@sort
    total ← 0 (kept in cents, so it stays exact) #@init
    for each (value, weight) in items            #@loop
        if the bag is full: stop                 #@full
        take ← as much of it as fits             #@take
        total ← total + value × take / weight    #@add
    return total                                 #@ret

print best_value(items, capacity)                #@call`,
  trace(I, T){
    const its = I.items.map((p, id)=> ({id, v:p[0], w:p[1]})), order = fkOrder(I.items);
    let rows = its.map(x=> x.id), cap = I.cap, cents = 0, cur = null, take = null, fly = null;
    const inBag = [];   /* [{id, kg}] in the order they went in */
    const V = (x={})=> Object.assign({its, rows:[...rows], cap0:I.cap, cap, cents, cur, inBag:inBag.map(z=> Object.assign({}, z)), fly}, x);
    const vars = ()=> ({capacity:cap, take: take==null ? '—' : take, cents});
    rows = order.map(x=> x.id);
    T.s('sort', 'Sort the items by value per kilo, richest first. Watch the rows reorder.', vars(), V());
    T.s('init', `The bag is empty and holds ${cap} kg. The total is kept in cents so no rounding creeps in.`, vars(), V());
    for(const it of order){
      cur = it.id; take = null;
      T.s('loop', `Next: ${it.w} kg worth ${it.v}, that is ${fkRatio(it.v, it.w)} per kilo.`, vars(), V());
      T.op('cmp');
      T.s('full', cap===0 ? 'The bag is full. Stop.' : `${cap} kg of room left.`, vars(), V());
      if(cap===0) break;
      take = Math.min(it.w, cap); inBag.push({id:it.id, kg:take});
      T.s('take', take===it.w ? `All ${it.w} kg fit. Put the whole item in.` : `Only ${take} of its ${it.w} kg fit. Cut it and put that part in.`, vars(), V());
      const add = Math.floor(it.v*100*take/it.w); cents += add; cap -= take; T.op('add');
      fly = [{from:'iv' + it.id, to:'val', text:'+' + fkMoney(add)}];
      T.s('add', take===it.w ? `That adds its full value, ${it.v}. Total ${fkMoney(cents)}.` : `${take} of ${it.w} kg is worth ${it.v} × ${take} / ${it.w} = ${fkMoney(add)}. Total ${fkMoney(cents)}.`, vars(), V());
      fly = null;
    }
    cur = null; take = null;
    T.s('ret', `Best value: ${fkMoney(cents)}. Every kilo in the bag was the richest kilo still on offer.`, vars(), V());
    T.s('call', `print shows <b>${fkMoney(cents)}</b>.`, vars(), V());
    return fkMoney(cents);
  },
  view(s){
    const by = {}; s.its.forEach(x=> by[x.id] = x);
    const n = s.rows.length, bag = {}; let off = 0;
    s.inBag.forEach(z=>{ bag[z.id] = {a:off, b:off + z.kg}; off += z.kg; });
    const boxes = [], right = [];
    s.rows.forEach((id, i)=>{ const x = by[id], b = bag[id], left = b ? x.w - (b.b - b.a) : x.w;
      if(left > 0) boxes.push({id:'r' + id, k: b ? 'rest' + id : 'iv' + id, a:0, b:left, lane:i, t:x.v, cls: b ? 'dim' : id===s.cur ? 'cur' : ''});
      right.push([i, `${x.v} for ${x.w} kg · ${fkRatio(x.v, x.w)} per kg`, left > 0 ? left : 0]);
    });
    s.inBag.forEach(z=>{ const x = by[z.id], b = bag[z.id];
      boxes.push({id:'g' + z.id, k:'iv' + z.id, a:b.a, b:b.b, lane:n, t: z.kg===x.w ? x.v : fkMoney(Math.floor(x.v*100*z.kg/x.w)), cls:'hit' + (z.id===s.cur ? ' cur' : '')}); });
    const max = Math.max(s.cap0, ...s.its.map(x=> x.w)), U = Math.min(22, 520/max);
    return `<div class="lx-wrap"><div class="sc-chips">${scChip('room', 'room left', s.cap + ' kg', s.cap ? '' : 'good')}${scChip('val', 'value in bag', fkMoney(s.cents))}</div>` +
      grLanes({lanes:[...s.rows.map(()=> ''), 'bag'], boxes, U, X0:56, max, axis:false, laneLines:false, cap:[0, s.cap0, n], right, padR:210, label:'Items by value per kilo, and the bag'}) + `${scFly(s.fly)}</div>`;
  },
  gen:n=> ({items:dsRange(n).map(i=> [1 + (i*37) % 90, 1 + (i*11) % 30]), cap:60, n}),
  count:I=>{ let cap = I.cap, c = 0, a = 0; for(const it of fkOrder(I.items)){ c++; if(cap===0) break; cap -= Math.min(it.w, cap); a++; } return a ? {cmp:c, add:a} : {cmp:c}; },
});

/* ---------- 6. When greedy fails: biggest coin first versus the true fewest ---------- */
alDef({ id:'greedy-fail', group:'Greedy', title:'When greedy fails: coins 1, 3, 4',
  blurb:'Run the biggest-coin-first rule, then work out the true fewest coins for every amount, and compare.',
  time:'O(amount × k)', space:'O(amount)', ops:'Comparisons', opk:'cmp',
  cost:'Greedy is quick: one division per coin type. The check that is always right fills one box per amount from 1 to the target and tries all k coins in each: amount × k comparisons.',
  inputs:[{k:'coins', label:'Coin types', type:'ints', def:'1, 3, 4', min:1, max:4, lo:1, hi:20}, {k:'amount', label:'Amount', type:'int', def:'6', lo:1, hi:20}],
  check:I=> !grDistinct(I.coins) ? 'Coin types: list each coin once.' : !I.coins.includes(1) ? 'Coin types: include a 1, so every amount can be paid.' : '',
  rand:()=> ({coins:['1, 3, 4', '1, 5, 6', '1, 7, 10', '1, 2, 5', '1, 4, 5'][Math.floor(Math.random()*5)], amount:String(5 + Math.floor(Math.random()*12))}),
  src:`
def greedy_count(coins, amount):
    count = 0                                  #@g0
    for c in sorted(coins, reverse=True):      #@gloop
        count += amount // c                   #@gtake
        amount %= c
    return count                               #@gret


def best_count(coins, amount):
    best = [0] + [amount + 1] * amount         #@init
    for a in range(1, amount + 1):             #@cell
        for c in coins:
            if c <= a and best[a - c] + 1 < best[a]:   #@try
                best[a] = best[a - c] + 1      #@better
    return best[amount]                        #@ret

print(greedy_count([1, 3, 4], 6), best_count([1, 3, 4], 6))   #@call`,
  call: I=> `print(greedy_count(${pyList(I.coins)}, ${I.amount}), best_count(${pyList(I.coins)}, ${I.amount}))`,
  java:`
import java.util.*;

public class Main {
    static int greedyCount(int[] coins, int amount) {
        int[] cs = coins.clone(); Arrays.sort(cs); int count = 0;   //@g0
        for (int i = cs.length - 1; i >= 0; i--) {                  //@gloop
            count += amount / cs[i];                                //@gtake
            amount %= cs[i];
        }
        return count;                                               //@gret
    }

    static int bestCount(int[] coins, int amount) {
        int[] best = new int[amount + 1]; Arrays.fill(best, 1, amount + 1, amount + 1);   //@init
        for (int a = 1; a <= amount; a++) {                         //@cell
            for (int c : coins) {
                if (c <= a && best[a - c] + 1 < best[a]) {          //@try
                    best[a] = best[a - c] + 1;                      //@better
                }
            }
        }
        return best[amount];                                        //@ret
    }

    public static void main(String[] args) {
        System.out.println(greedyCount(new int[]{1, 3, 4}, 6) + " " + bestCount(new int[]{1, 3, 4}, 6));   //@call
    }
}`,
  jcall: I=> `System.out.println(greedyCount(${jArr(I.coins)}, ${I.amount}) + " " + bestCount(${jArr(I.coins)}, ${I.amount}));`,
  pseudo:`
function greedy_count(coins, amount)
    count ← 0                                  #@g0
    for each coin c, biggest first             #@gloop
        take as many c as fit                  #@gtake
    return count                               #@gret

function best_count(coins, amount)
    best[0] ← 0, every other amount ← unknown  #@init
    for a ← 1 to amount                        #@cell
        for each coin c
            if c fits and best[a − c] + 1 beats best[a]   #@try
                best[a] ← best[a − c] + 1      #@better
    return best[amount]                        #@ret

print greedy_count(…), best_count(…)           #@call`,
  trace(I, T){
    const coins = I.coins, A = I.amount, gused = []; let left = A, gc = 0, gcur = null, gdone = null, fly = null;
    const best = [0, ...Array(A).fill(A + 1)]; let a = null, c = null, ok = null, phase = 'g';
    const V = (x={})=> Object.assign({coins, A, gused:[...gused], left, gc, gcur, gdone, best:[...best], a, c, ok, phase, fly}, x);
    const vars = ()=> phase==='g' ? ({amount:left, count:gc, c: gcur==null ? '—' : gcur}) : ({a: a==null ? '—' : a, c: c==null ? '—' : c, best:pyList(best)});
    T.s('g0', `First the greedy way: grab the biggest coin that fits, again and again. Amount ${A}.`, vars(), V());
    for(const x of [...coins].sort((p, q)=> q - p)){
      gcur = x;
      T.s('gloop', `Try the ${x} coin.`, vars(), V());
      const k = Math.floor(left/x); gc += k; left %= x;
      for(let j = 0; j < k; j++) gused.push(x);
      fly = k ? [{from:'gc' + x, to:'gu' + (gused.length - 1), text:k + ' × ' + x}] : null;
      T.s('gtake', k ? `${k} × ${x} fit${k===1 ? 's' : ''}. ${left} left.` : `${x} is too big for the ${left} left.`, vars(), V());
      fly = null;
    }
    gcur = null; gdone = gc;
    T.s('gret', `Greedy used ${gc} coin${gc===1 ? '' : 's'}: ${gused.join(' + ')}. Is that really the fewest? Check every amount.`, vars(), V());
    phase = 'd';
    T.s('init', `Now fill a box for every amount from 0 to ${A}: the fewest coins that make it. 0 needs none. The rest start "unknown" (${A + 1}, more than could ever be needed).`, vars(), V());
    for(a = 1; a <= A; a++){
      c = null; ok = null;
      T.s('cell', `Amount ${a}: the last coin paid could be any coin. Try each.`, vars(), V());
      for(const x of coins){
        c = x; T.op('cmp'); ok = x <= a && best[a - x] + 1 < best[a];
        T.s('try', x > a ? `A ${x} coin is more than ${a}.` : ok ? `End with a ${x}: ${a - x} takes ${best[a - x]}, plus this coin is ${best[a - x] + 1}. Better.` : `End with a ${x}: ${best[a - x]} + 1 = ${best[a - x] + 1}, not better than ${best[a]}.`, vars(), V());
        if(ok){ best[a] = best[a - x] + 1;
          fly = [{from:'b' + (a - x), to:'b' + a, text:'+1'}];
          T.s('better', `${a} can be made with ${best[a]} coin${best[a]===1 ? '' : 's'}.`, vars(), V()); fly = null; }
      }
    }
    a = null; c = null; ok = null;
    const r = best[A];
    T.s('ret', r < gc ? `The fewest is ${r}, but greedy used ${gc}. Grabbing the biggest coin first was a trap here.` : `The fewest is ${r}, the same as greedy. For these coins and this amount, greedy got it right.`, vars(), V({end:1}));
    T.s('call', `print shows <b>${gc} ${r}</b>.`, vars(), V({end:1}));
    return gc + ' ' + r;
  },
  view(s){
    const cs = [...s.coins].sort((p, q)=> q - p);
    const nodes = cs.map((x, i)=> ({id:'gc' + x, k:'gc' + x, kind:'box', x:44 + i*72, y:40, w:50, h:50, t:x, cls:'coin' + (x===s.gcur ? ' cur' : '')}));
    const ccls = {}, ptr = {};
    s.best.forEach((v, i)=>{ if(s.a!=null && i > s.a) alAdd(ccls, i, 'seen'); });
    if(s.a!=null){ alAdd(ccls, s.a, 'cur'); alPtr(ptr, s.a, 'a'); if(s.c!=null && s.c <= s.a){ alAdd(ccls, s.a - s.c, s.ok ? 'found' : 'c1'); alPtr(ptr, s.a - s.c, 'a−' + s.c); } }
    if(s.end) alAdd(ccls, s.A, 'found');
    const shown = s.phase==='g' ? [] : s.best.map(v=> v > s.A ? '∞' : v);
    return `<div class="lx-wrap">${lxScene(nodes, [], {w:44 + cs.length*72 - 22, h:82, label:'Coin types', scale:.7})}` +
      `${lxOut('greedy paid', s.gused, {keys:s.gused.map((_, i)=> 'gu' + i), fresh:!!(s.fly && s.phase==='g')})}` +
      `<div class="sc-chips">${scChip('g', 'greedy coins', s.gdone==null ? '…' : s.gdone)}${scChip('best', 'true fewest', s.end ? s.best[s.A] : '…', s.end && s.best[s.A] < s.gdone ? 'good' : '')}</div>` +
      (shown.length ? lxTray('fewest coins for each amount', shown, {cls:ccls, ptr, keys:shown.map((_, i)=> 'b' + i), small:shown.length > 12 ? 1 : 0}) : '') + `${scFly(s.fly)}</div>`;
  },
  gen:n=> ({coins:[1, 3, 4], amount:n, n}),
  count:I=> ({cmp:I.amount*I.coins.length}),
});
