/* 26c-2-stacks.js: stack and queue lessons: stack and queue operations, a queue that shifts (the slow way), a ring
   buffer, a deque, a monotonic stack, a monotonic queue and evaluating an expression with two stacks.
   Values carry an identity (data-k), so a value popped from a stack or taken from a queue glides to the output row. */

/* operations typed as tokens: a number adds it, - takes one out, ? looks without taking */
import { esc } from './00-core.js';
import { alAdd, alCells, alPtr } from './20k-scenes.js';
import { alDef, alRint, pyList, pyStrList } from './21-algo.js';
import { dsRange, jArr } from './26-dsa-code.js';
import { alBars } from './26a-dsa-sims.js';
import { lxOut, lxRing, lxTokens, lxTray } from './26c-0-kit.js';
export const SQ_RE = /^\s*(?:(?:\d{1,2}|-|\?)\s+)*(?:\d{1,2}|-|\?)\s*$/;
export const sqOps = (def, what)=> ({k:'ops', label:`Operations (a number adds it, - ${what}, ? looks)`, type:'str', def, max:40, re:SQ_RE, reMsg:'use numbers 0 to 99, - and ?, separated by spaces'});
export function sqCheck(I, cap){
  const t = lxTokens(I.ops); let size = 0;
  if(t.length > 14) return 'Operations: at most 14, so every step stays readable.';
  for(const x of t){ if(x==='-' || x==='?'){ if(!size) return `Operations: "${x}" comes when nothing is stored. Add a value first.`; if(x==='-') size--; } else { if(cap && size===cap) continue; size++; } }
  return '';
}
export function sqRand(){ const t = []; let size = 0; const n = 7 + Math.floor(Math.random()*5);
  for(let i = 0; i < n; i++){ const r = Math.random(); if(size && r < .3){ t.push('-'); size--; } else if(size && r < .4) t.push('?'); else { t.push(String(1 + Math.floor(Math.random()*98))); size++; } }
  return t.join(' '); }
export const sqGen = n=>{ const t = []; for(let i = 0; i < n; i++) t.push(i % 3===2 ? '-' : String(i % 90 + 1)); return {ops:t.join(' ')}; };
/* the operations as a row of cells with the one being run marked */
export const sqTape = (t, i)=> alCells(t, {cls: Object.fromEntries(t.map((_, k)=> [k, k < i ? 'seen' : k===i ? 'cur' : ''])), ptr: i >= 0 && i < t.length ? {[i]:['op']} : {}, label:'Operations', small:1});

/* ---------------- Stack operations ---------------- */
alDef({ id:'stack-ops', group:'Stacks and queues', title:'Stack: push, pop and peek',
  blurb:'Values go in and come out at the same end, the top. The last one in is the first one out.',
  time:'O(1) per operation', space:'O(n)', ops:'Pushes', opk:'push',
  cost:'Push, pop and peek only touch the top, so each is O(1) whatever the size (a Python list adds and removes at its end; Java\'s ArrayDeque at its head). The stack holds at most n values: O(n) memory.',
  inputs:[sqOps('4 7 ? - 9 - -', 'pops')], check:I=> sqCheck(I), rand:()=>({ops:sqRand()}),
  src:`
def run(ops):
    stack = []                     #@init
    out = []
    for op in ops.split():         #@loop
        if op == "-":
            out.append(stack.pop())    #@pop
        elif op == "?":
            out.append(stack[-1])  #@peek
        else:
            stack.append(int(op))  #@push
    return out                     #@ret

print(run("4 7 ? - 9 - -"))        #@call`,
  call: I=> `print(run("${lxTokens(I.ops).join(' ')}"))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> run(String ops) {
        Deque<Integer> stack = new ArrayDeque<>();      //@init
        List<Integer> out = new ArrayList<>();
        for (String op : ops.split(" ")) {              //@loop
            if (op.equals("-")) {
                out.add(stack.pop());                   //@pop
            } else if (op.equals("?")) {
                out.add(stack.peek());                  //@peek
            } else {
                stack.push(Integer.parseInt(op));       //@push
            }
        }
        return out;                                     //@ret
    }

    public static void main(String[] args) {
        System.out.println(run("4 7 ? - 9 - -"));       //@call
    }
}`,
  jcall: I=> `System.out.println(run("${lxTokens(I.ops).join(' ')}"));`,
  pseudo:`
function run(ops)
    stack ← empty, out ← empty               #@init
    for each op in ops                       #@loop
        if op is "-": append pop(stack) to out          #@pop
        else if op is "?": append top of stack to out   #@peek
        else: push number op onto stack                 #@push
    return out                               #@ret

print run(ops)                               #@call`,
  trace(I, T){
    const t = lxTokens(I.ops), st = [], out = []; let i = -1, fresh = false;
    const V = (x={})=> Object.assign({t, i, st:st.map(z=> Object.assign({}, z)), out:out.map(z=> Object.assign({}, z)), fresh}, x);
    const vars = ()=> ({op: i >= 0 && i < t.length ? `"${t[i]}"` : '—', stack:pyList(st.map(z=> z.v)), out:pyList(out.map(z=> z.v))});
    T.s('init', 'An empty stack and an empty output.', vars(), V());
    t.forEach((op, k)=>{
      i = k; fresh = false;
      T.s('loop', `Next operation: ${op==='-' ? 'take the top value off' : op==='?' ? 'look at the top value' : 'put ' + op + ' on top'}.`, vars(), V());
      if(op==='-'){ const z = st.pop(); out.push(z); fresh = true; T.op('pop');
        T.s('pop', `Take the top value, ${z.v}, off the stack. It was the last one put on, so it comes off first.`, vars(), V({lift:1})); }
      else if(op==='?'){ const z = st[st.length - 1]; out.push({v:z.v, id:'p' + k}); fresh = true; T.op('read');
        T.s('peek', `Look at the top value, ${z.v}, without taking it. It stays on the stack.`, vars(), V({hi:1})); }
      else { st.push({v:+op, id:'t' + k}); T.op('push'); T.g('aux', st.length);
        T.s('push', `Put ${op} on top. ${st.length > 1 ? 'It covers ' + st[st.length - 2].v + ', which cannot come out until ' + op + ' does.' : 'It is the only value.'}`, vars(), V()); }
    });
    i = t.length; fresh = false;
    const res = pyList(out.map(z=> z.v));
    T.s('ret', `All operations done. The values came out in the order ${out.map(z=> z.v).join(', ') || 'none'}.`, vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const n = s.st.length;
    const pile = `<div class="lx-pile"><div class="lx-pin">${s.st.map((z, k)=> `<b class="${k===n - 1 ? (s.hi ? 'cur' : 'top') : ''}" data-k="${z.id}">${z.v}</b>`).join('') || '<em>empty</em>'}</div><span class="lx-ph">stack <span>top is at the top</span></span></div>`;
    return `<div class="lx-wrap">${sqTape(s.t, s.i)}<div class="lx-pair">${pile}</div>${lxOut('out:', s.out.map(z=> z.v), {fresh:s.fresh, keys:s.out.map(z=> z.id)})}</div>`;
  },
  gen:sqGen,
  count:I=>{ const c = {}; let size = 0, mx = 0; lxTokens(I.ops).forEach(x=>{ if(x==='-'){ c.pop = (c.pop || 0) + 1; size--; } else if(x==='?') c.read = (c.read || 0) + 1; else { c.push = (c.push || 0) + 1; size++; mx = Math.max(mx, size); } }); if(mx) c.aux = mx; return c; },
});

/* ---------------- Queue operations: the slow way and the right way ---------------- */
export function sqQueue(shift){ return {
  group:'Stacks and queues',
  title: shift ? 'Queue that shifts everyone forward' : 'Queue: enqueue and dequeue',
  blurb: shift ? 'Take from the front of a list with pop(0). Every value behind it has to move up one place.' : 'Add at the back, take from the front, and keep a front index so nothing ever shifts.',
  time: shift ? 'O(n) per dequeue' : 'O(1) per operation', space:'O(n)', ops: shift ? 'Shifts' : 'Reads', opk: shift ? 'shift' : 'read',
  cost: shift ? 'Removing slot 0 of an array moves every value behind it one place: a dequeue from a queue of size s costs s − 1 shifts, so n dequeues can cost O(n²).' : 'Enqueue writes one slot at the back; dequeue reads the slot at front and moves the front index on. Nothing shifts, so each is O(1). This simple version keeps served slots in memory; a ring buffer (next lesson) reuses them.',
  inputs:[sqOps('5 8 3 - 6 ? - -', 'takes from the front')], check:I=> sqCheck(I), rand:()=>({ops:sqRand()}),
  src: shift ? `
def run(ops):
    items = []                     #@init
    out = []
    for op in ops.split():         #@loop
        if op == "-":
            out.append(items.pop(0))   #@deq
        elif op == "?":
            out.append(items[0])   #@peek
        else:
            items.append(int(op))  #@enq
    return out                     #@ret

print(run("5 8 3 - 6 ? - -"))      #@call` : `
def run(ops):
    items = []                     #@init
    front = 0
    out = []
    for op in ops.split():         #@loop
        if op == "-":
            out.append(items[front])   #@deq
            front += 1
        elif op == "?":
            out.append(items[front])   #@peek
        else:
            items.append(int(op))  #@enq
    return out                     #@ret

print(run("5 8 3 - 6 ? - -"))      #@call`,
  call: I=> `print(run("${lxTokens(I.ops).join(' ')}"))`,
  java: `
import java.util.*;

public class Main {
    static List<Integer> run(String ops) {
        List<Integer> items = new ArrayList<>();        //@init${shift ? '' : '\n        int front = 0;'}
        List<Integer> out = new ArrayList<>();
        for (String op : ops.split(" ")) {              //@loop
            if (op.equals("-")) {
                ${shift ? 'out.add(items.remove(0));                   //@deq' : 'out.add(items.get(front));                  //@deq\n                front++;'}
            } else if (op.equals("?")) {
                out.add(items.get(${shift ? '0' : 'front'}));${shift ? '     ' : ' '}                  //@peek
            } else {
                items.add(Integer.parseInt(op));        //@enq
            }
        }
        return out;                                     //@ret
    }

    public static void main(String[] args) {
        System.out.println(run("5 8 3 - 6 ? - -"));     //@call
    }
}`,
  jcall: I=> `System.out.println(run("${lxTokens(I.ops).join(' ')}"));`,
  pseudo: shift ? `
function run(ops)
    items ← empty list, out ← empty          #@init
    for each op in ops                       #@loop
        if op is "-": remove items[0], shifting the rest forward, and append it to out   #@deq
        else if op is "?": append items[0] to out   #@peek
        else: append number op to items             #@enq
    return out                               #@ret

print run(ops)                               #@call` : `
function run(ops)
    items ← empty list, front ← 0, out ← empty   #@init
    for each op in ops                       #@loop
        if op is "-": append items[front] to out, front ← front + 1   #@deq
        else if op is "?": append items[front] to out   #@peek
        else: append number op to items                 #@enq
    return out                               #@ret

print run(ops)                               #@call`,
  trace(I, T){
    const t = lxTokens(I.ops), items = [], out = []; let i = -1, front = 0, fresh = false, moved = 0;
    const V = (x={})=> Object.assign({t, i, items:items.map(z=> Object.assign({}, z)), front, out:out.map(z=> Object.assign({}, z)), fresh, shift}, x);
    const vars = ()=> Object.assign({op: i >= 0 && i < t.length ? `"${t[i]}"` : '—', items:pyList(items.map(z=> z.v))}, shift ? {} : {front}, {out:pyList(out.map(z=> z.v))});
    T.s('init', shift ? 'An empty list used as a queue: the front is slot 0.' : 'An empty list, and front = 0: the slot of the next value to serve.', vars(), V());
    t.forEach((op, k)=>{
      i = k; fresh = false;
      T.s('loop', `Next operation: ${op==='-' ? 'serve the front' : op==='?' ? 'look at the front' : 'join ' + op + ' at the back'}.`, vars(), V());
      if(op==='-'){
        if(shift){ const z = items.shift(); out.push(z); fresh = true; moved = items.length; T.op('read'); if(moved) T.op('shift', moved);
          T.s('deq', `Serve ${z.v}. Slot 0 is now empty, so ${moved ? `all ${moved} value${moved > 1 ? 's' : ''} behind it move${moved > 1 ? '' : 's'} up one slot. That is ${moved} shift${moved > 1 ? 's' : ''} for one dequeue.` : 'nothing is left to move.'}`, vars(), V()); }
        else { const z = items[front]; out.push({v:z.v, id:z.id}); items[front] = Object.assign({}, z, {id:'s' + z.id, served:1}); front++; fresh = true; T.op('read');
          T.s('deq', `Serve ${z.v} and move front on to slot ${front}. Nobody moves: the next value is already where front points.`, vars(), V()); }
      } else if(op==='?'){ const z = items[shift ? 0 : front]; out.push({v:z.v, id:'p' + k}); fresh = true; T.op('read');
        T.s('peek', `The front value is ${z.v}. Looking does not remove it.`, vars(), V()); }
      else { items.push({v:+op, id:'q' + k}); T.op('write'); T.g('aux', items.length);
        T.s('enq', `${op} joins at the back, slot ${items.length - 1}.`, vars(), V()); }
    });
    i = t.length; fresh = false;
    const res = pyList(out.map(z=> z.v));
    T.s('ret', `Values were served in the order they arrived: first in, first out.`, vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const cls = {}, ptr = {}, n = s.items.length;
    s.items.forEach((z, k)=>{ if(z.served) cls[k] = 'dim'; });
    const f = s.shift ? 0 : s.front;
    if(f < n){ alAdd(cls, f, 'cur'); alPtr(ptr, f, 'front'); }
    if(n && n - 1 >= f) alPtr(ptr, n - 1, 'back');
    const tray = n ? alCells(s.items.map(z=> z.v), {cls, ptr, keys:s.items.map(z=> z.id), label:'Queue'}) : alCells([''], {cls:{0:'hole'}, label:'Empty queue', noIdx:1});
    return `<div class="lx-wrap">${sqTape(s.t, s.i)}<div class="lx-tray"><p class="lx-th">items <span>${s.shift ? 'front is always slot 0' : 'grey slots were served; front moves instead'}</span></p>${tray}</div>${lxOut('served:', s.out.map(z=> z.v), {fresh:s.fresh, keys:s.out.map(z=> z.id)})}</div>`;
  },
  gen:sqGen,
  count:I=>{ const c = {}; let size = 0, tot = 0;
    lxTokens(I.ops).forEach(x=>{ if(x==='-'){ c.read = (c.read || 0) + 1; size--; if(shift && size) c.shift = (c.shift || 0) + size; } else if(x==='?') c.read = (c.read || 0) + 1; else { c.write = (c.write || 0) + 1; size++; tot++; } });
    if(shift){ let s = 0, mx = 0; lxTokens(I.ops).forEach(x=>{ if(x==='-') s--; else if(x!=='?'){ s++; mx = Math.max(mx, s); } }); if(mx) c.aux = mx; } else if(tot) c.aux = tot;
    return c; },
}; }
alDef(Object.assign(sqQueue(true), {id:'queue-shift'}));
alDef(Object.assign(sqQueue(false), {id:'queue-ops'}));

/* ---------------- Circular queue (ring buffer) ---------------- */
alDef({ id:'ring-buffer', group:'Stacks and queues', title:'Circular queue: a ring buffer',
  blurb:'A fixed number of slots used in a circle. head names the front; the back is head + size, wrapped round with %.',
  time:'O(1) per operation', space:'O(k)', ops:'Writes', opk:'write',
  cost:'Each operation reads or writes one slot and moves an index with %: O(1). Memory is fixed at k slots, whatever goes through the queue. When all k are full, a new value is refused instead of growing.',
  inputs:[sqOps('1 2 3 - 4 5 6 - 7', 'takes from the front'), {k:'k', label:'Slots', type:'int', def:'4', lo:2, hi:8}],
  check:I=> sqCheck(I, I.k) || (lxTokens(I.ops).includes('?') ? 'Operations: this lesson uses numbers and - only.' : ''),
  /* the slot count must hold the most values the operations ever store at once, or a push is refused and a later "-" finds nothing */
  rand:()=>{ const ops = sqRand().split(' ').filter(x=> x!=='?').join(' ') || '1 2'; let n = 0, most = 0;
    ops.split(' ').forEach(t=>{ n += t==='-' ? -1 : 1; most = Math.max(most, n); });
    return {ops, k:String(Math.min(8, Math.max(most, 3 + Math.floor(Math.random()*3))))}; },
  src:`
def run(ops, k):
    buf = [None] * k               #@init
    head = 0
    size = 0
    out = []
    refused = 0
    for op in ops.split():         #@loop
        if op == "-":
            out.append(buf[head])  #@deq
            buf[head] = None
            head = (head + 1) % k  #@wrap
            size -= 1
        elif size == k:
            refused += 1           #@refuse
        else:
            tail = (head + size) % k   #@slot
            buf[tail] = int(op)    #@enq
            size += 1
    return (out, refused)          #@ret

print(run("1 2 3 - 4 5 6 - 7", 4))   #@call`,
  call: I=> `print(run("${lxTokens(I.ops).join(' ')}", ${I.k}))`,
  java:`
import java.util.*;

public class Main {
    static String run(String ops, int k) {
        Integer[] buf = new Integer[k];                 //@init
        int head = 0, size = 0, refused = 0;
        List<Integer> out = new ArrayList<>();
        for (String op : ops.split(" ")) {              //@loop
            if (op.equals("-")) {
                out.add(buf[head]);                     //@deq
                buf[head] = null;
                head = (head + 1) % k;                  //@wrap
                size--;
            } else if (size == k) {
                refused++;                              //@refuse
            } else {
                int tail = (head + size) % k;           //@slot
                buf[tail] = Integer.parseInt(op);       //@enq
                size++;
            }
        }
        return "(" + out + ", " + refused + ")";        //@ret
    }

    public static void main(String[] args) {
        System.out.println(run("1 2 3 - 4 5 6 - 7", 4));   //@call
    }
}`,
  jcall: I=> `System.out.println(run("${lxTokens(I.ops).join(' ')}", ${I.k}));`,
  pseudo:`
function run(ops, k)
    buf ← k empty slots, head ← 0, size ← 0   #@init
    for each op in ops                       #@loop
        if op is "-"
            append buf[head] to out, empty it    #@deq
            head ← (head + 1) mod k, size ← size − 1   #@wrap
        else if size = k
            refused ← refused + 1            #@refuse
        else
            tail ← (head + size) mod k       #@slot
            buf[tail] ← op, size ← size + 1  #@enq
    return (out, refused)                    #@ret

print run(ops, k)                            #@call`,
  trace(I, T){
    const t = lxTokens(I.ops), k = I.k, buf = Array(k).fill(null), out = []; let head = 0, size = 0, refused = 0, i = -1, fresh = false, calc = null, tl = null;
    const V = (x={})=> Object.assign({t, i, k, buf:buf.map(z=> z && Object.assign({}, z)), head, size, out:out.map(z=> Object.assign({}, z)), fresh, refused, calc, tl}, x);
    const vars = ()=> ({op: i >= 0 && i < t.length ? `"${t[i]}"` : '—', head, size, refused, out:pyList(out.map(z=> z.v))});
    T.s('init', `${k} empty slots arranged in a circle. head = 0 marks the front; the queue is empty.`, vars(), V());
    t.forEach((op, j)=>{
      i = j; fresh = false; calc = null; tl = null;
      T.s('loop', op==='-' ? 'Next: serve the front value.' : `Next: ${op} wants to join.`, vars(), V());
      if(op==='-'){
        const z = buf[head]; out.push(z); buf[head] = null; fresh = true; T.op('read');
        T.s('deq', `Serve ${z.v} from slot ${head}. The slot is free again.`, vars(), V());
        const was = head; head = (head + 1) % k; size--; calc = `(${was} + 1) % ${k} = ${head}`;
        T.s('wrap', head===0 && was===k - 1 ? `head moves on, and wraps from the last slot back to slot 0. That is what % ${k} does.` : `head moves on to slot ${head}.`, vars(), V());
      } else if(size===k){ refused++;
        T.s('refuse', `All ${k} slots are full, so ${op} is turned away. A ring buffer never grows.`, vars(), V({full:1}));
      } else {
        tl = (head + size) % k; calc = `(${head} + ${size}) % ${k} = ${tl}`;
        T.s('slot', `The back of the queue is ${size} slots after head: slot ${tl}${head + size >= k ? ', after wrapping round' : ''}.`, vars(), V());
        buf[tl] = {v:+op, id:'r' + j}; size++; T.op('write');
        T.s('enq', `Write ${op} into slot ${tl}. Nothing shifts, and no new memory is needed.`, vars(), V());
      }
    });
    i = t.length; fresh = false; calc = null; tl = null;
    const res = `(${pyList(out.map(z=> z.v))}, ${refused})`;
    T.s('ret', `Done. ${out.length} served, ${refused} turned away.`, vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const ptr = {}, cls = {}; const add = (i, p)=> (ptr[i] = ptr[i] || []).push(p);
    add(s.head, 'head'); if(s.size < s.k) add((s.head + s.size) % s.k, 'back');
    if(s.tl!=null) cls[s.tl] = 'cur'; else if(s.size) cls[s.head] = 'val';
    if(s.full) s.buf.forEach((_, i)=> cls[i] = 'gone');
    const ring = lxRing(s.buf.map(z=> z ? z.v : null), {keys:s.buf.map((z, i)=> z ? z.id : 'e' + i), ptr, cls, centre:[`${s.size} of ${s.k}`, 'slots used'], label:`Ring of ${s.k} slots`});
    return `<div class="lx-wrap">${sqTape(s.t, s.i)}${ring}${s.calc ? `<p class="lx-calc">${esc(s.calc)}</p>` : ''}${lxOut('served:', s.out.map(z=> z.v), {fresh:s.fresh, keys:s.out.map(z=> z.id)})}${s.refused ? `<p class="lx-note">turned away: <b>${s.refused}</b></p>` : ''}</div>`;
  },
  gen:n=>{ const t = []; for(let i = 0; i < n; i++) t.push(i % 2 ? '-' : String(i % 90 + 1)); return {ops:t.join(' '), k:4}; },
  count:I=>{ const c = {}; let size = 0; lxTokens(I.ops).forEach(x=>{ if(x==='-'){ c.read = (c.read || 0) + 1; size--; } else if(size===I.k){} else { c.write = (c.write || 0) + 1; size++; } }); return c; },
});

/* ---------------- Deque ---------------- */
export const DQ_RE = /^\s*(?:[<>]\d{0,2}\s+)*[<>]\d{0,2}\s*$/;
alDef({ id:'deque-ring', group:'Stacks and queues', title:'Deque: both ends open',
  blurb:'A double-ended queue adds and removes at the front and at the back, each in O(1), using a ring of slots.',
  time:'O(1) per operation', space:'O(cap)', ops:'Writes', opk:'write',
  cost:'Each operation touches one slot and moves head or size by one, wrapping with %: O(1) at both ends. A plain list is O(1) only at its back; inserting at its front shifts everything.',
  inputs:[{k:'ops', label:'Operations (<5 adds 5 at the front, >5 at the back, < takes the front, > takes the back)', type:'str', def:'>3 >5 <1 >8 < > <9', max:40, re:DQ_RE, reMsg:'use <n, >n, < and > separated by spaces'}],
  check:I=>{ const t = lxTokens(I.ops); let size = 0; if(t.length > 14) return 'Operations: at most 14.';
    for(const x of t){ if(x.length===1){ if(!size) return `Operations: "${x}" comes when the deque is empty.`; size--; } else { if(size===8) return 'Operations: the deque holds at most 8 values.'; size++; } } return ''; },
  rand:()=>{ const t = []; let size = 0; const n = 7 + Math.floor(Math.random()*5);
    for(let i = 0; i < n; i++){ const s = Math.random() < .5 ? '<' : '>'; if(size && (Math.random() < .35 || size===8)){ t.push(s); size--; } else { t.push(s + (1 + Math.floor(Math.random()*98))); size++; } } return {ops:t.join(' ')}; },
  src:`
def run(ops):
    cap = 8                        #@init
    buf = [None] * cap
    head = 0
    size = 0
    out = []
    for op in ops.split():         #@loop
        if op == "<":
            out.append(buf[head])  #@popf
            buf[head] = None
            head = (head + 1) % cap
            size -= 1
        elif op == ">":
            last = (head + size - 1) % cap   #@popb
            out.append(buf[last])
            buf[last] = None
            size -= 1
        elif op[0] == "<":
            head = (head - 1) % cap    #@pushf
            buf[head] = int(op[1:])
            size += 1
        else:
            buf[(head + size) % cap] = int(op[1:])   #@pushb
            size += 1
    return out                     #@ret

print(run(">3 >5 <1 >8 < > <9"))   #@call`,
  call: I=> `print(run("${lxTokens(I.ops).join(' ')}"))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> run(String ops) {
        int cap = 8;                                    //@init
        Integer[] buf = new Integer[cap];
        int head = 0, size = 0;
        List<Integer> out = new ArrayList<>();
        for (String op : ops.split(" ")) {              //@loop
            if (op.equals("<")) {
                out.add(buf[head]);                     //@popf
                buf[head] = null;
                head = (head + 1) % cap;
                size--;
            } else if (op.equals(">")) {
                int last = (head + size - 1) % cap;     //@popb
                out.add(buf[last]);
                buf[last] = null;
                size--;
            } else if (op.charAt(0) == '<') {
                head = (head - 1 + cap) % cap;          //@pushf
                buf[head] = Integer.parseInt(op.substring(1));
                size++;
            } else {
                buf[(head + size) % cap] = Integer.parseInt(op.substring(1));   //@pushb
                size++;
            }
        }
        return out;                                     //@ret
    }

    public static void main(String[] args) {
        System.out.println(run(">3 >5 <1 >8 < > <9"));  //@call
    }
}`,
  jcall: I=> `System.out.println(run("${lxTokens(I.ops).join(' ')}"));`,
  pseudo:`
function run(ops)
    buf ← 8 empty slots, head ← 0, size ← 0   #@init
    for each op in ops                       #@loop
        "<":  take buf[head], head ← (head + 1) mod 8          #@popf
        ">":  take buf[(head + size − 1) mod 8]                #@popb
        "<n": head ← (head − 1) mod 8, buf[head] ← n           #@pushf
        ">n": buf[(head + size) mod 8] ← n                     #@pushb
    return out                               #@ret

print run(ops)                               #@call`,
  trace(I, T){
    const t = lxTokens(I.ops), cap = 8, buf = Array(cap).fill(null), out = []; let head = 0, size = 0, i = -1, fresh = false, calc = null, hot = null;
    const V = (x={})=> Object.assign({t, i, buf:buf.map(z=> z && Object.assign({}, z)), head, size, out:out.map(z=> Object.assign({}, z)), fresh, calc, hot}, x);
    const vals = ()=> dsRange(size).map(j=> buf[(head + j) % cap].v);
    const vars = ()=> ({op: i >= 0 && i < t.length ? `"${t[i]}"` : '—', head, size, 'front to back':pyList(vals())});
    T.s('init', '8 empty slots in a circle. head marks the front; the back is size slots later.', vars(), V());
    t.forEach((op, j)=>{
      i = j; fresh = false; calc = null; hot = null;
      T.s('loop', op==='<' ? 'Next: take from the front.' : op==='>' ? 'Next: take from the back.' : op[0]==='<' ? `Next: add ${op.slice(1)} at the front.` : `Next: add ${op.slice(1)} at the back.`, vars(), V());
      if(op==='<'){ const z = buf[head]; out.push(z); buf[head] = null; const was = head; head = (head + 1) % cap; size--; fresh = true; T.op('read'); calc = `head = (${was} + 1) % 8 = ${head}`;
        T.s('popf', `Take ${z.v} from the front (slot ${was}); head moves on to slot ${head}.`, vars(), V()); }
      else if(op==='>'){ const last = (head + size - 1) % cap, z = buf[last]; out.push(z); buf[last] = null; size--; fresh = true; T.op('read'); calc = `last = (${head} + ${size + 1} − 1) % 8 = ${last}`;
        T.s('popb', `Take ${z.v} from the back (slot ${last}). head does not move.`, vars(), V()); }
      else if(op[0]==='<'){ const was = head; head = (head - 1 + cap) % cap; buf[head] = {v:+op.slice(1), id:'d' + j}; size++; T.op('write'); hot = head; calc = `head = (${was} − 1) % 8 = ${head}`;
        T.s('pushf', `Step head back one slot${was===0 ? ', wrapping from 0 round to 7,' : ''} and write ${op.slice(1)} there. It is the new front; nobody shifted.`, vars(), V()); }
      else { const at = (head + size) % cap; buf[at] = {v:+op.slice(1), id:'d' + j}; size++; T.op('write'); hot = at; calc = `(${head} + ${size - 1}) % 8 = ${at}`;
        T.s('pushb', `Write ${op.slice(1)} at the back, slot ${at}.`, vars(), V()); }
    });
    i = t.length; fresh = false; calc = null; hot = null;
    const res = pyList(out.map(z=> z.v));
    T.s('ret', 'Done. Both ends were used, and every operation touched one slot.', vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const ptr = {}, cls = {}; (ptr[s.head] = ptr[s.head] || []).push('front');
    if(s.size){ const b = (s.head + s.size - 1) % 8; (ptr[b] = ptr[b] || []).push('back'); }
    if(s.hot!=null) cls[s.hot] = 'cur';
    const ring = lxRing(s.buf.map(z=> z ? z.v : null), {keys:s.buf.map((z, i)=> z ? z.id : 'e' + i), ptr, cls, centre:[`${s.size}`, 'values'], label:'Deque in a ring of 8 slots'});
    return `<div class="lx-wrap">${sqTape(s.t, s.i)}${ring}${s.calc ? `<p class="lx-calc">${esc(s.calc)}</p>` : ''}${lxOut('taken out:', s.out.map(z=> z.v), {fresh:s.fresh, keys:s.out.map(z=> z.id)})}</div>`;
  },
  gen:n=>{ const t = []; for(let i = 0; i < n; i++) t.push(['>' + (i % 90 + 1), '<' + (i % 90 + 1), '<', '>'][i % 4]); return {ops:t.join(' ')}; },
  count:I=>{ const c = {}; lxTokens(I.ops).forEach(x=>{ if(x.length===1) c.read = (c.read || 0) + 1; else c.write = (c.write || 0) + 1; }); return c; },
});

/* ---------------- Monotonic stack: days until a warmer day ---------------- */
export const MS_IN = [{k:'nums', label:'Temperatures', type:'ints', def:'73, 74, 75, 71, 69, 72, 76, 73', min:1, max:10, lo:0, hi:120}];
export const msRand = ()=>({nums: alRint(6 + Math.floor(Math.random()*4), 60, 90).join(', ')});
export function msBars(s){
  const cls = {}, ptr = {};
  s.nums.forEach((_, k)=>{ if(s.done && s.done.includes(k)) cls[k] = 'done'; });
  (s.st || []).forEach(k=> alAdd(cls, k, 'best'));
  if(s.i!=null && s.i < s.nums.length){ alAdd(cls, s.i, 'cur'); alPtr(ptr, s.i, 'today'); }
  if(s.j!=null) { alAdd(cls, s.j, s.hit ? 'swap' : 'small'); alPtr(ptr, s.j, s.brute ? 'later' : 'waiting'); }
  return alBars(s.nums, {cls, ptr, label:'Temperatures'});
}
export function msAnswer(s){ return lxTray('answer', s.ans, {cls:Object.fromEntries(s.ans.map((_, k)=> [k, k===s.set ? 'found' : '']))}); }
alDef({ id:'warmer-brute', group:'Stacks and queues', title:'Warmer day: check every later day',
  blurb:'For each day, look at the days after it one by one until one is warmer.',
  time:'O(n²)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Day i may look at every later day: up to n − 1, n − 2, … comparisons. When temperatures only fall, that is n(n − 1)/2 comparisons: O(n²).',
  inputs:MS_IN, rand:msRand,
  src:`
def days_to_warmer(temps):
    answer = [0] * len(temps)      #@init
    for i in range(len(temps)):    #@loop
        for j in range(i + 1, len(temps)):
            if temps[j] > temps[i]:    #@cmp
                answer[i] = j - i      #@set
                break
    return answer                  #@ret

print(days_to_warmer([73, 74, 75, 71, 69, 72, 76, 73]))   #@call`,
  call: I=> `print(days_to_warmer(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static int[] daysToWarmer(int[] temps) {
        int[] answer = new int[temps.length];           //@init
        for (int i = 0; i < temps.length; i++) {        //@loop
            for (int j = i + 1; j < temps.length; j++) {
                if (temps[j] > temps[i]) {              //@cmp
                    answer[i] = j - i;                  //@set
                    break;
                }
            }
        }
        return answer;                                  //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(daysToWarmer(new int[]{73, 74, 75, 71, 69, 72, 76, 73})));   //@call
    }
}`,
  jcall: I=> `System.out.println(Arrays.toString(daysToWarmer(${jArr(I.nums)})));`,
  pseudo:`
function days_to_warmer(temps)
    answer ← n zeros                         #@init
    for i ← 0 to n − 1                       #@loop
        for j ← i + 1 to n − 1
            if temps[j] > temps[i]           #@cmp
                answer[i] ← j − i, stop      #@set
    return answer                            #@ret

print days_to_warmer(temps)                  #@call`,
  trace(I, T){
    const t = I.nums, n = t.length, ans = Array(n).fill(0), done = [];
    const V = (x={})=> Object.assign({nums:t, ans:[...ans], done:[...done], brute:1}, x);
    T.s('init', 'For each day, find how many days until a warmer one. 0 means never.', {}, V());
    for(let i = 0; i < n; i++){
      T.s('loop', `Day ${i} is ${t[i]}°. Look at the days after it, one by one.`, {i}, V({i}));
      for(let j = i + 1; j < n; j++){
        T.op('cmp'); const hit = t[j] > t[i];
        T.s('cmp', hit ? `Day ${j} is ${t[j]}°, warmer than ${t[i]}°.` : `Day ${j} is ${t[j]}°, not warmer than ${t[i]}°. Keep looking.`, {i, j}, V({i, j, hit}));
        if(hit){ ans[i] = j - i; T.s('set', `Day ${i} waits ${j - i} day${j - i > 1 ? 's' : ''}.`, {i, j, [`answer[${i}]`]:j - i}, V({i, j, hit, set:i})); break; }
      }
      done.push(i);
    }
    T.s('ret', 'Every day checked. Notice how often the same later days were looked at again and again.', {}, V());
    T.s('call', `print shows <b>${pyList(ans)}</b>.`, {}, V());
    return pyList(ans);
  },
  view(s){ return `<div class="lx-wrap">${msBars(s)}${msAnswer(s)}</div>`; },
  gen:(n, kind)=> ({nums: kind==='best' ? dsRange(n) : kind==='worst' ? dsRange(n).map(i=> n - i) : alRint(n, 0, 120)}),
  count:I=>{ const t = I.nums, n = t.length; let c = 0; for(let i = 0; i < n; i++) for(let j = i + 1; j < n; j++){ c++; if(t[j] > t[i]) break; } return c ? {cmp:c} : {}; },
});

alDef({ id:'mono-stack', group:'Stacks and queues', title:'Monotonic stack: next warmer day',
  blurb:'Keep the days still waiting for a warmer one on a stack. Each new day settles every colder day on top, then waits itself.',
  time:'O(n)', space:'O(n)', ops:'Comparisons', opk:'cmp',
  cost:'Every day is pushed once and popped at most once, so there are at most 2n stack operations. Each comparison either pops a day or ends the inner loop: at most 2n comparisons, O(n), instead of O(n²).',
  inputs:MS_IN, rand:msRand,
  src:`
def days_to_warmer(temps):
    answer = [0] * len(temps)      #@init
    stack = []
    for i in range(len(temps)):    #@loop
        while stack and temps[stack[-1]] < temps[i]:   #@cmp
            j = stack.pop()        #@pop
            answer[j] = i - j      #@set
        stack.append(i)            #@push
    return answer                  #@ret

print(days_to_warmer([73, 74, 75, 71, 69, 72, 76, 73]))   #@call`,
  call: I=> `print(days_to_warmer(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static int[] daysToWarmer(int[] temps) {
        int[] answer = new int[temps.length];           //@init
        Deque<Integer> stack = new ArrayDeque<>();
        for (int i = 0; i < temps.length; i++) {        //@loop
            while (!stack.isEmpty() && temps[stack.peek()] < temps[i]) {   //@cmp
                int j = stack.pop();                    //@pop
                answer[j] = i - j;                      //@set
            }
            stack.push(i);                              //@push
        }
        return answer;                                  //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(daysToWarmer(new int[]{73, 74, 75, 71, 69, 72, 76, 73})));   //@call
    }
}`,
  jcall: I=> `System.out.println(Arrays.toString(daysToWarmer(${jArr(I.nums)})));`,
  pseudo:`
function days_to_warmer(temps)
    answer ← n zeros, stack ← empty          #@init
    for i ← 0 to n − 1                       #@loop
        while stack not empty and temps[top] < temps[i]   #@cmp
            j ← pop                          #@pop
            answer[j] ← i − j                #@set
        push i                               #@push
    return answer                            #@ret

print days_to_warmer(temps)                  #@call`,
  trace(I, T){
    const t = I.nums, n = t.length, ans = Array(n).fill(0), st = [], done = [];
    const V = (x={})=> Object.assign({nums:t, ans:[...ans], st:[...st], done:[...done]}, x);
    const vars = (x={})=> Object.assign({stack:pyList(st), answer:pyList(ans)}, x);
    T.s('init', 'The stack will hold days still waiting for a warmer day. Their temperatures always fall from bottom to top.', vars(), V());
    for(let i = 0; i < n; i++){
      T.s('loop', `Day ${i}: ${t[i]}°.${st.length ? ` ${st.length} day${st.length > 1 ? 's are' : ' is'} waiting.` : ''}`, vars({i}), V({i}));
      for(;;){
        if(!st.length){ T.s('cmp', 'Nobody is waiting.', vars({i}), V({i})); break; }
        const j = st[st.length - 1]; T.op('cmp'); const hit = t[j] < t[i];
        T.s('cmp', hit ? `The day on top, day ${j} (${t[j]}°), is colder than today. Today is its answer.` : `The day on top, day ${j} (${t[j]}°), is not colder than ${t[i]}°. It keeps waiting, and so does everyone below it: they are even warmer.`, vars({i}), V({i, j, hit}));
        if(!hit) break;
        st.pop(); T.op('pop');
        T.s('pop', `Take day ${j} off the stack: it has found its warmer day.`, vars({i, j}), V({i, j, hit:1}));
        ans[j] = i - j; done.push(j);
        T.s('set', `Day ${j} waited ${i - j} day${i - j > 1 ? 's' : ''}.`, vars({i, j}), V({i, set:j}));
      }
      st.push(i); T.op('push'); T.g('aux', st.length);
      T.s('push', `Day ${i} now waits on top of the stack.`, vars({i}), V({i}));
    }
    T.s('ret', `${st.length ? 'Days still on the stack never got warmer: their answer stays 0. ' : ''}Each day went on and came off the stack at most once.`, vars(), V());
    T.s('call', `print shows <b>${pyList(ans)}</b>.`, vars(), V());
    return pyList(ans);
  },
  view(s){
    const pile = `<div class="lx-pile"><div class="lx-pin">${s.st.map((k, q)=> `<b class="${q===s.st.length - 1 ? 'top' : ''}" data-k="m${k}">${s.nums[k]}°<small>day ${k}</small></b>`).join('') || '<em>empty</em>'}</div><span class="lx-ph">waiting days <span>(a stack)</span></span></div>`;
    return `<div class="lx-wrap"><div class="lx-pair"><div class="lx-tray">${msBars(s)}</div>${pile}</div>${msAnswer(s)}</div>`;
  },
  gen:(n, kind)=> ({nums: kind==='best' ? dsRange(n) : kind==='worst' ? dsRange(n).map(i=> n - i) : alRint(n, 0, 120)}),
  count:I=>{ const t = I.nums, st = [], c = {cmp:0, pop:0, push:0}; let mx = 0;
    for(let i = 0; i < t.length; i++){ while(st.length){ c.cmp++; if(t[st[st.length - 1]] < t[i]){ st.pop(); c.pop++; } else break; } st.push(i); c.push++; mx = Math.max(mx, st.length); }
    const r = {}; Object.entries(c).forEach(([k, v])=>{ if(v) r[k] = v; }); if(mx) r.aux = mx; return r; },
});

/* ---------------- Monotonic queue: the largest in every window ---------------- */
alDef({ id:'window-max', group:'Stacks and queues', title:'Monotonic queue: largest in every window',
  blurb:'Slide a window of k values. A deque keeps only the values that could still be the largest, biggest at the front.',
  time:'O(n)', space:'O(k)', ops:'Comparisons', opk:'cmp',
  cost:'Each index joins the deque once and leaves it at most once, from the front or the back. Comparisons that keep a value end the loop, so there are at most 2n comparisons: O(n), against O(n·k) for scanning every window.',
  inputs:[{k:'nums', label:'Values', type:'ints', def:'1, 3, -1, -3, 5, 3, 6, 7', min:1, max:10, lo:-99, hi:99}, {k:'k', label:'Window size', type:'int', def:'3', lo:1, hi:6}],
  check:I=> I.k > I.nums.length ? `Window size: at most ${I.nums.length}, the number of values.` : '',
  rand:()=>({nums: alRint(7 + Math.floor(Math.random()*3), -9, 20).join(', '), k:String(2 + Math.floor(Math.random()*3))}),
  src:`
def window_max(nums, k):
    dq = []                        #@init
    front = 0      # dq[front:] is the deque of indexes
    out = []
    for i in range(len(nums)):     #@loop
        if front < len(dq) and dq[front] <= i - k:
            front += 1             #@expire
        while len(dq) > front and nums[dq[-1]] <= nums[i]:   #@cmp
            dq.pop()               #@drop
        dq.append(i)               #@push
        if i >= k - 1:
            out.append(nums[dq[front]])   #@out
    return out                     #@ret

print(window_max([1, 3, -1, -3, 5, 3, 6, 7], 3))   #@call`,
  call: I=> `print(window_max(${pyList(I.nums)}, ${I.k}))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> windowMax(int[] nums, int k) {
        Deque<Integer> dq = new ArrayDeque<>();         //@init
        List<Integer> out = new ArrayList<>();
        for (int i = 0; i < nums.length; i++) {         //@loop
            if (!dq.isEmpty() && dq.peekFirst() <= i - k) {
                dq.pollFirst();                         //@expire
            }
            while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) {   //@cmp
                dq.pollLast();                          //@drop
            }
            dq.offerLast(i);                            //@push
            if (i >= k - 1) {
                out.add(nums[dq.peekFirst()]);          //@out
            }
        }
        return out;                                     //@ret
    }

    public static void main(String[] args) {
        System.out.println(windowMax(new int[]{1, 3, -1, -3, 5, 3, 6, 7}, 3));   //@call
    }
}`,
  jcall: I=> `System.out.println(windowMax(${jArr(I.nums)}, ${I.k}));`,
  pseudo:`
function window_max(nums, k)
    dq ← empty deque of indexes, out ← empty     #@init
    for i ← 0 to n − 1                       #@loop
        if the front index left the window: remove it from the front   #@expire
        while dq not empty and nums[back] ≤ nums[i]   #@cmp
            remove the back                  #@drop
        add i at the back                    #@push
        if the window is full: append nums[front] to out   #@out
    return out                               #@ret

print window_max(nums, k)                    #@call`,
  trace(I, T){
    const a = I.nums, k = I.k, n = a.length, dq = [], out = []; let fresh = false;
    const V = (x={})=> Object.assign({a, k, dq:[...dq], out:[...out], fresh}, x);
    const vars = (x={})=> Object.assign({deque:pyList(dq), out:pyList(out)}, x);
    T.s('init', `A window of ${k} slides over the values. The deque keeps indexes of values that could still be a window's largest, largest first.`, vars(), V());
    for(let i = 0; i < n; i++){
      fresh = false;
      T.s('loop', `${a[i]} enters the window.${i - k >= 0 ? ` ${a[i - k]} leaves it.` : ''}`, vars({i}), V({i}));
      if(dq.length && dq[0] <= i - k){ const g = dq.shift(); T.op('pop');
        T.s('expire', `The front of the deque, ${a[g]}, is no longer inside the window. Drop it from the front.`, vars({i}), V({i, gone:g})); }
      for(;;){
        if(!dq.length) break;
        const b = dq[dq.length - 1]; T.op('cmp'); const drop = a[b] <= a[i];
        T.s('cmp', drop ? `${a[b]} at the back is no bigger than ${a[i]}, and it will leave the window sooner. It can never be the largest again.` : `${a[b]} at the back is bigger than ${a[i]}. Stop: everything in front of it is bigger still.`, vars({i}), V({i, look:b}));
        if(!drop) break;
        dq.pop(); T.op('pop'); T.s('drop', `Throw ${a[b]} away.`, vars({i}), V({i}));
      }
      dq.push(i); T.op('push'); T.g('aux', dq.length);
      T.s('push', `Add ${a[i]} at the back. The deque still runs from largest to smallest.`, vars({i}), V({i}));
      if(i >= k - 1){ out.push(a[dq[0]]); fresh = true;
        T.s('out', `The window ${a.slice(i - k + 1, i + 1).join(', ')} is full. Its largest is at the front of the deque: <b>${a[dq[0]]}</b>. No need to look at the whole window.`, vars({i}), V({i})); }
    }
    fresh = false;
    T.s('ret', `One largest value for each of the ${n - k + 1} windows.`, vars(), V());
    T.s('call', `print shows <b>${pyList(out)}</b>.`, vars(), V());
    return pyList(out);
  },
  view(s){
    const cls = {}, ptr = {}, i = s.i;
    if(i!=null){ for(let j = Math.max(0, i - s.k + 1); j <= i; j++) alAdd(cls, j, 'win'); alAdd(cls, i, 'cur'); alPtr(ptr, i, 'i'); }
    if(s.look!=null) alAdd(cls, s.look, 'best');
    if(s.gone!=null) alAdd(cls, s.gone, 'leave');
    const dqRow = s.dq.length ? alCells(s.dq.map(j=> s.a[j]), {keys:s.dq.map(j=> 'w' + j), cls:{0:'found', [s.dq.length - 1]: s.look===s.dq[s.dq.length - 1] ? 'best' : ''}, ptr: s.dq.length > 1 ? {0:['front'], [s.dq.length - 1]:['back']} : {0:['front']}, label:'Deque', noIdx:1}) : alCells([''], {cls:{0:'hole'}, noIdx:1, label:'Empty deque'});
    return `<div class="lx-wrap">${alCells(s.a, {cls, ptr, label:'Values'})}<div class="lx-tray"><p class="lx-th">deque <span>largest at the front</span></p>${dqRow}</div>${lxOut('largest per window:', s.out, {fresh:s.fresh})}</div>`;
  },
  gen:(n, kind)=> ({nums: kind==='best' ? dsRange(n) : kind==='worst' ? dsRange(n).map(i=> n - i) : alRint(n, -99, 99), k:Math.min(3, Math.max(1, n))}),
  count:I=>{ const a = I.nums, k = I.k, dq = [], c = {cmp:0, pop:0, push:0}; let mx = 0;
    for(let i = 0; i < a.length; i++){ if(dq.length && dq[0] <= i - k){ dq.shift(); c.pop++; } while(dq.length){ c.cmp++; if(a[dq[dq.length - 1]] <= a[i]){ dq.pop(); c.pop++; } else break; } dq.push(i); c.push++; mx = Math.max(mx, dq.length); }
    const r = {}; Object.entries(c).forEach(([q, v])=>{ if(v) r[q] = v; }); if(mx) r.aux = mx; return r; },
});

/* ---------------- Expression evaluation with two stacks ---------------- */
/* checks an expression: numbers, + - *, brackets, no signs in front of numbers; returns its value or an error */
export function exParse(s){
  let i = 0; const sp = ()=>{ while(s[i]===' ') i++; };
  const num = ()=>{ sp(); if(s[i]==='('){ i++; const v = expr(); sp(); if(s[i]!==')') throw 'a bracket is not closed'; i++; return v; }
    if(!/\d/.test(s[i] || '')) throw 'each operator needs a number on both sides'; let v = 0; while(/\d/.test(s[i] || '')) v = v*10 + +s[i++]; return v; };
  const term = ()=>{ let v = num(); for(;;){ sp(); if(s[i]==='*'){ i++; v *= num(); } else return v; } };
  const expr = ()=>{ let v = term(); for(;;){ sp(); if(s[i]==='+'){ i++; v += term(); } else if(s[i]==='-'){ i++; v -= term(); } else return v; } };
  const v = expr(); sp(); if(i < s.length) throw s[i]===')' ? 'a closing bracket has no opening one' : 'something is left over at the end';
  return v;
}
alDef({ id:'expr-eval', group:'Stacks and queues', title:'Evaluate an expression with two stacks',
  blurb:'Numbers wait on one stack, operators on another. An operator is applied as soon as nothing with higher priority can still come first.',
  time:'O(n)', space:'O(n)', ops:'Pushes', opk:'push',
  cost:'Each number and each operator is pushed once and popped once, and each operation applies one operator: O(n) for n characters. Both stacks can hold O(n) items, for example with many open brackets.',
  inputs:[{k:'text', label:'Expression (whole numbers, + − × as *, brackets)', type:'str', def:'2 + 3 * (4 - 1) - 5', max:30, re:/^[0-9+\-*() ]+$/, reMsg:'use digits, + - * ( ) and spaces'}],
  check:I=>{ try { const v = exParse(I.text); return Math.abs(v) > 1e12 ? 'Expression: the result is too large to show.' : ''; } catch(e){ return 'Expression: ' + e + '.'; } },
  rand:()=>{ const d = ()=> String(1 + Math.floor(Math.random()*9)), o = ()=> '+-*'[Math.floor(Math.random()*3)];
    let s = d() + ' ' + o() + ' ' + d(); if(Math.random() < .6) s = `(${s})`; s += ` ${o()} ${d()}`; if(Math.random() < .5) s += ` ${o()} ${d()}`; return {text:s}; },
  src:`
def prec(op):
    return 2 if op == "*" else 1

def apply(nums, ops):
    op = ops.pop()
    b = nums.pop()
    a = nums.pop()
    if op == "+":
        nums.append(a + b)
    elif op == "-":
        nums.append(a - b)
    else:
        nums.append(a * b)

def evaluate(text):
    nums = []                      #@init
    ops = []
    i = 0
    while i < len(text):           #@loop
        ch = text[i]
        if ch.isdigit():
            n = 0
            while i < len(text) and text[i].isdigit():
                n = n * 10 + int(text[i])
                i += 1
            nums.append(n)         #@num
            continue
        if ch == "(":
            ops.append(ch)         #@open
        elif ch == ")":
            while ops[-1] != "(":  #@close
                apply(nums, ops)   #@applyc
            ops.pop()              #@unpar
        elif ch in "+-*":
            while ops and ops[-1] != "(" and prec(ops[-1]) >= prec(ch):   #@prec
                apply(nums, ops)   #@applyp
            ops.append(ch)         #@pushop
        i += 1
    while ops:                     #@drain
        apply(nums, ops)           #@applyd
    return nums[0]                 #@ret

print(evaluate("2 + 3 * (4 - 1) - 5"))   #@call`,
  call: I=> `print(evaluate("${I.text}"))`,
  java:`
import java.util.*;

public class Main {
    static int prec(char op) { return op == '*' ? 2 : 1; }

    static void apply(Deque<Long> nums, Deque<Character> ops) {
        char op = ops.pop();
        long b = nums.pop(), a = nums.pop();
        nums.push(op == '+' ? a + b : op == '-' ? a - b : a * b);
    }

    static long evaluate(String text) {
        Deque<Long> nums = new ArrayDeque<>();          //@init
        Deque<Character> ops = new ArrayDeque<>();
        int i = 0;
        while (i < text.length()) {                     //@loop
            char ch = text.charAt(i);
            if (Character.isDigit(ch)) {
                long n = 0;
                while (i < text.length() && Character.isDigit(text.charAt(i))) {
                    n = n * 10 + (text.charAt(i) - '0');
                    i++;
                }
                nums.push(n);                           //@num
                continue;
            }
            if (ch == '(') {
                ops.push(ch);                           //@open
            } else if (ch == ')') {
                while (ops.peek() != '(') {             //@close
                    apply(nums, ops);                   //@applyc
                }
                ops.pop();                              //@unpar
            } else if (ch == '+' || ch == '-' || ch == '*') {
                while (!ops.isEmpty() && ops.peek() != '(' && prec(ops.peek()) >= prec(ch)) {   //@prec
                    apply(nums, ops);                   //@applyp
                }
                ops.push(ch);                           //@pushop
            }
            i++;
        }
        while (!ops.isEmpty()) {                        //@drain
            apply(nums, ops);                           //@applyd
        }
        return nums.peek();                             //@ret
    }

    public static void main(String[] args) {
        System.out.println(evaluate("2 + 3 * (4 - 1) - 5"));   //@call
    }
}`,
  jcall: I=> `System.out.println(evaluate("${I.text}"));`,
  pseudo:`
function evaluate(text)
    nums ← empty stack, ops ← empty stack    #@init
    for each character, left to right        #@loop
        a number: read all its digits, push it on nums      #@num
        "(": push it on ops                  #@open
        ")": until the top of ops is "("     #@close
                 apply the top operator      #@applyc
             pop the "("                     #@unpar
        an operator: while the top of ops has the same or higher priority   #@prec
                 apply the top operator      #@applyp
             push the operator               #@pushop
    while ops is not empty                   #@drain
        apply the top operator               #@applyd
    return the only number left              #@ret

print evaluate(text)                         #@call`,
  trace(I, T){
    const s = I.text, nums = [], ops = []; let i = 0, calc = null, uid = 0, at = -1, span = null;
    const prec = o => o==='*' ? 2 : 1, sym = o => o==='*' ? '×' : o==='-' ? '−' : o;
    const V = (x={})=> Object.assign({s, at, span, nums:nums.map(z=> Object.assign({}, z)), ops:ops.map(z=> Object.assign({}, z)), calc}, x);
    const vars = ()=> ({nums:pyList(nums.map(z=> z.v)), ops:pyStrList(ops.map(z=> z.v))});
    const apply = (tag, why)=>{ const o = ops.pop(), b = nums.pop(), a = nums.pop(); T.op('pop', 3);
      const r = o.v==='+' ? a.v + b.v : o.v==='-' ? a.v - b.v : a.v*b.v; nums.push({v:r, id:'e' + (uid++)}); T.op('push'); T.op(o.v==='*' ? 'mul' : 'add');
      calc = `${a.v} ${sym(o.v)} ${b.v} = ${r}`;
      T.s(tag, `${why} Take ${sym(o.v)} and the top two numbers, ${a.v} and ${b.v}: ${a.v} ${sym(o.v)} ${b.v} = <b>${r}</b>. Push the result back.`, vars(), V()); calc = null; };
    T.s('init', 'Two empty stacks: numbers waiting to be used, and operators waiting to be applied.', vars(), V());
    while(i < s.length){
      const ch = s[i]; at = i; span = null;
      if(ch===' '){ i++; continue; }
      T.s('loop', /\d/.test(ch) ? 'A digit: read the whole number.' : `Read "${sym(ch)}".`, vars(), V());
      if(/\d/.test(ch)){ let n = 0; const st = i; while(i < s.length && /\d/.test(s[i])) n = n*10 + +s[i++]; span = [st, i - 1];
        nums.push({v:n, id:'e' + (uid++)}); T.op('push'); T.g('aux', nums.length + ops.length);
        T.s('num', `Push ${n} on the number stack. It waits until an operator needs it.`, vars(), V()); continue; }
      if(ch==='('){ ops.push({v:'(', id:'o' + i}); T.op('push'); T.g('aux', nums.length + ops.length); T.s('open', 'Push "(" as a wall: nothing before it may be applied until its ")" arrives.', vars(), V()); }
      else if(ch===')'){
        for(;;){ const top = ops[ops.length - 1]; T.s('close', top.v==='(' ? 'The top is "(": the bracket is finished.' : `The top operator is ${sym(top.v)}, still inside the bracket.`, vars(), V()); if(top.v==='(') break; apply('applyc', 'Finish the bracket first.'); }
        ops.pop(); T.op('pop'); T.s('unpar', 'Pop the "(". The bracket has become one number.', vars(), V());
      } else {
        for(;;){
          const top = ops[ops.length - 1], go = top && top.v!=='(' && prec(top.v) >= prec(ch);
          T.s('prec', !top ? 'No operator is waiting.' : top.v==='(' ? 'The top is "(", a wall: stop.' : go ? `${sym(top.v)} on top has ${prec(top.v) > prec(ch) ? 'higher' : 'the same'} priority as ${sym(ch)}, so it must be done first.` : `${sym(top.v)} on top has lower priority than ${sym(ch)}: it has to wait.`, vars(), V());
          if(!go) break; apply('applyp', `${sym(top.v)} goes before ${sym(ch)}.`);
        }
        ops.push({v:ch, id:'o' + i}); T.op('push'); T.g('aux', nums.length + ops.length);
        T.s('pushop', `Push ${sym(ch)}. It waits for its right-hand number.`, vars(), V());
      }
      i++;
    }
    at = s.length; span = null;
    for(;;){ T.s('drain', ops.length ? `The text is finished. ${ops.length} operator${ops.length > 1 ? 's' : ''} still waiting: apply them, top first.` : 'No operators left.', vars(), V()); if(!ops.length) break; apply('applyd', 'Clear the waiting operators.'); }
    const r = nums[0].v;
    T.s('ret', `One number is left: <b>${r}</b>. That is the value of the whole expression.`, vars(), V());
    T.s('call', `print shows <b>${r}</b>.`, vars(), V());
    return String(r);
  },
  view(v){
    /* the expression without its spaces: one cell per character, so the cells stay large */
    const pos = [], ch = []; [...v.s].forEach((c, k)=>{ if(c!==' '){ pos[k] = ch.length; ch.push(c==='*' ? '×' : c==='-' ? '−' : c); } });
    const cls = {}, ptr = {}, P = k => pos[k];
    [...v.s].forEach((c, k)=>{ if(c!==' ' && k < v.at && !(v.span && k >= v.span[0])) cls[P(k)] = 'seen'; });
    if(v.span){ for(let k = v.span[0]; k <= v.span[1]; k++) alAdd(cls, P(k), 'cur'); alPtr(ptr, P(v.span[0]), 'i'); }
    else if(v.at >= 0 && v.at < v.s.length && P(v.at)!=null){ alAdd(cls, P(v.at), 'cur'); alPtr(ptr, P(v.at), 'i'); }
    const pile = (label, a, f)=> `<div class="lx-pile"><div class="lx-pin">${a.map((z, k)=> `<b class="${k===a.length - 1 ? 'top' : ''}" data-k="${z.id}">${esc(f(z.v))}</b>`).join('') || '<em>empty</em>'}</div><span class="lx-ph">${label}</span></div>`;
    const sym = o => o==='*' ? '×' : o==='-' ? '−' : o;
    return `<div class="lx-wrap">${alCells(ch, {cls, ptr, label:'Expression', noIdx:1})}<div class="lx-pair">${pile('numbers', v.nums, String)}${pile('operators', v.ops, sym)}</div>${v.calc ? `<p class="lx-calc"><b>${esc(v.calc)}</b></p>` : '<p class="lx-calc" style="visibility:hidden">·</p>'}</div>`;
  },
  gen:n=>{ let t = '1'; for(let i = 1; i < Math.max(1, Math.ceil(n/2)); i++) t += (i % 3 ? ' + ' : ' * ') + (i % 9 + 1); return {text:t}; },
  count:I=>{ /* the same algorithm with counters only */
    const s = I.text, nums = [], ops = [], c = {}, prec = o => o==='*' ? 2 : 1; let mx = 0;
    const inc = (k, n)=> c[k] = (c[k] || 0) + (n || 1);
    const ap = ()=>{ const o = ops.pop(), b = nums.pop(), a = nums.pop(); inc('pop', 3); nums.push(o==='+' ? a + b : o==='-' ? a - b : a*b); inc('push'); inc(o==='*' ? 'mul' : 'add'); };
    for(let i = 0; i < s.length;){ const ch = s[i];
      if(/\d/.test(ch)){ let n = 0; while(i < s.length && /\d/.test(s[i])) n = n*10 + +s[i++]; nums.push(n); inc('push'); mx = Math.max(mx, nums.length + ops.length); continue; }
      if(ch==='('){ ops.push(ch); inc('push'); mx = Math.max(mx, nums.length + ops.length); }
      else if(ch===')'){ while(ops[ops.length - 1]!=='(') ap(); ops.pop(); inc('pop'); }
      else if('+-*'.includes(ch)){ while(ops.length && ops[ops.length - 1]!=='(' && prec(ops[ops.length - 1]) >= prec(ch)) ap(); ops.push(ch); inc('push'); mx = Math.max(mx, nums.length + ops.length); }
      i++; }
    while(ops.length) ap();
    if(mx) c.aux = mx; return c; },
});
