/* 26c-c-bits.js: bits and number maths. Numbers are drawn as rows of bits (a dark tile is a 1, the place value under it),
   so an operation lights up column by column, shifted bits slide sideways, and cleared bits drop out. */

/* a row of w bits; o: {w, name, show, cls(k), keyOf(k), key} */
import { esc } from './00-core.js';
import { scChip, scFly } from './20k-scenes.js';
import { alDef, alRint, pyList } from './21-algo.js';
import { dsRange, jArr } from './26-dsa-code.js';
import { lxOut, lxScene, lxTray } from './26c-0-kit.js';
import { grLanes } from './26c-9-greedy.js';
import { pyNested } from './26c-a-backtrack.js';
export function bxBits(v, o={}){
  const w = o.w || 8, cells = [];
  for(let k = w - 1; k >= 0; k--){ const b = Math.floor(v / 2 ** k) % 2;
    cells.push(`<span class="sc-bit ${b ? 'one' : ''} ${(o.cls && o.cls(k)) || ''}" data-k="${esc(o.keyOf ? o.keyOf(k) : (o.key || 'b') + k)}"><b>${b}</b><i>${2 ** k}</i></span>`); }
  return `<div class="sc-bits">${o.name ? `<span class="sc-bn">${esc(o.name)}</span>` : ''}<div class="sc-br">${cells.join('')}</div><span class="sc-bv">= <b>${esc(String(o.show!=null ? o.show : v))}</b></span></div>`;
}
export const BX_BYTE = (k, label, def)=> ({k, label, type:'int', def, lo:0, hi:255});
export const bxR = ()=> String(Math.floor(Math.random()*256));

/* ---------- 1–3. AND, OR, XOR worked out one column at a time ---------- */
export function bxOp(op){
  const D = {
    and:{id:'bit-and', title:'AND: 1 only where both are 1', fn:'and_bits', jfn:'andBits', sym:'&', test:'(a >> k) & 1 and (b >> k) & 1', jtest:'((a >> k) & 1) == 1 && ((b >> k) & 1) == 1', ptest:'both bits are 1', f:(x, y)=> x && y,
      why:(x, y, r)=> r ? 'both are 1, so 1' : x || y ? 'only one is 1, so 0' : 'both are 0, so 0', blurb:'Line two numbers up bit by bit. The answer has a 1 only in columns where both numbers have a 1.', def:['12', '10']},
    or:{id:'bit-or', title:'OR: 1 where either is 1', fn:'or_bits', jfn:'orBits', sym:'|', test:'(a >> k) & 1 or (b >> k) & 1', jtest:'((a >> k) & 1) == 1 || ((b >> k) & 1) == 1', ptest:'either bit is 1', f:(x, y)=> x || y,
      why:(x, y, r)=> x && y ? 'both are 1, so 1' : r ? 'one of them is 1, so 1' : 'both are 0, so 0', blurb:'Line two numbers up bit by bit. The answer has a 1 in every column where at least one number has a 1.', def:['12', '10']},
    xor:{id:'bit-xor', title:'XOR: 1 where the bits differ', fn:'xor_bits', jfn:'xorBits', sym:'^', test:'(a >> k) & 1 != (b >> k) & 1', jtest:'((a >> k) & 1) != ((b >> k) & 1)', ptest:'the two bits differ', f:(x, y)=> x!==y,
      why:(x, y, r)=> r ? 'they differ, so 1' : x ? 'both are 1: they cancel, 0' : 'both are 0, so 0', blurb:'Line two numbers up bit by bit. The answer has a 1 where the bits differ; two equal bits cancel out.', def:['12', '10']},
  }[op];
  return {group:'Bits and maths', title:D.title, blurb:D.blurb,
    time:'O(w)', space:'O(1)', ops:'Comparisons', opk:'cmp',
    cost:`One check per bit: w = 8 columns here. The real ${D.sym} operator does all the columns at once in a single processor step.`,
    inputs:[BX_BYTE('a', 'a (0 to 255)', D.def[0]), BX_BYTE('b', 'b (0 to 255)', D.def[1])],
    rand:()=> ({a:bxR(), b:bxR()}),
    src:`
def ${D.fn}(a, b):
    out = 0                                 #@init
    for k in range(8):                      #@loop
        if ${D.test}:${' '.repeat(Math.max(1, 27 - D.test.length))}#@cmp
            out |= 1 << k                   #@set
    return out                              #@ret

print(${D.fn}(${D.def[0]}, ${D.def[1]}), ${D.def[0]} ${D.sym} ${D.def[1]})   #@call`,
    call: I=> `print(${D.fn}(${I.a}, ${I.b}), ${I.a} ${D.sym} ${I.b})`,
    java:`
public class Main {
    static int ${D.jfn}(int a, int b) {
        int out = 0;                                //@init
        for (int k = 0; k < 8; k++) {               //@loop
            if (${D.jtest}) {   //@cmp
                out |= 1 << k;                      //@set
            }
        }
        return out;                                 //@ret
    }

    public static void main(String[] args) {
        System.out.println(${D.jfn}(${D.def[0]}, ${D.def[1]}) + " " + (${D.def[0]} ${D.sym} ${D.def[1]}));   //@call
    }
}`,
    jcall: I=> `System.out.println(${D.jfn}(${I.a}, ${I.b}) + " " + (${I.a} ${D.sym} ${I.b}));`,
    pseudo:`
function ${D.fn}(a, b)
    out ← 0                                 #@init
    for each bit position k                 #@loop
        if ${D.ptest}${' '.repeat(Math.max(1, 24 - D.ptest.length))}#@cmp
            set bit k of out to 1           #@set
    return out                              #@ret

print ${D.fn}(a, b), and a ${D.sym} b to compare   #@call`,
    trace(I, T){
      const a = I.a, b = I.b; let out = 0, k = null, hit = null, fly = null;
      const V = (x={})=> Object.assign({a, b, out, k, hit, fly}, x);
      const vars = ()=> ({k: k==null ? '—' : k, out});
      T.s('init', `Write ${a} and ${b} in binary, one above the other. The answer starts as all 0s.`, vars(), V());
      for(k = 0; k < 8; k++){
        hit = null;
        T.s('loop', `Column worth ${2 ** k}.`, vars(), V());
        const x = (a >> k) & 1, y = (b >> k) & 1; T.op('cmp'); hit = !!D.f(x, y);
        T.s('cmp', `a has ${x}, b has ${y}: ${D.why(x, y, hit)}.`, vars(), V());
        if(hit){ out |= 1 << k; fly = [{from:'a' + k, to:'o' + k, text:'1'}];
          T.s('set', `Write a 1 in the ${2 ** k} column. Running total ${out}.`, vars(), V()); fly = null; }
      }
      k = null; hit = null;
      T.s('ret', `All 8 columns done: ${a} ${D.sym} ${b} = ${out}.`, vars(), V());
      T.s('call', `print shows <b>${out} ${out}</b>: the column-by-column answer and Python's own ${D.sym} agree.`, vars(), V());
      return out + ' ' + out;
    },
    view(s){
      const cls = k=> k===s.k ? 'on' : s.k!=null && k > s.k ? 'dim' : '';
      return `<div class="lx-wrap">${bxBits(s.a, {name:'a', key:'a', cls})}${bxBits(s.b, {name:'b', key:'b', cls})}<p class="lx-note">${D.sym}</p>${bxBits(s.out, {name:'out', key:'o', cls:k=> k===s.k ? 'on' : ''})}${scFly(s.fly)}</div>`;
    },
    count:()=> ({cmp:8}),
  };
}
alDef(Object.assign(bxOp('and'), {id:'bit-and'}));
alDef(Object.assign(bxOp('or'), {id:'bit-or'}));
alDef(Object.assign(bxOp('xor'), {id:'bit-xor'}));

/* ---------- 4. NOT: flip every bit ---------- */
alDef({ id:'bit-not', group:'Bits and maths', title:'NOT: flip every bit',
  blurb:'Turn every 0 into 1 and every 1 into 0. In 8 bits that gives 255 − n; Python\'s ~n gives −n − 1, because its numbers have no fixed width.',
  time:'O(w)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'One check per bit: 8 here. The ~ operator flips them all in one step.',
  inputs:[BX_BYTE('n', 'n (0 to 255)', '5')],
  rand:()=> ({n:bxR()}),
  src:`
def flip(n):
    out = 0                                 #@init
    for k in range(8):                      #@loop
        if not (n >> k) & 1:                #@cmp
            out |= 1 << k                   #@set
    return out                              #@ret

print(flip(5), ~5 & 255, ~5)                #@call`,
  call: I=> `print(flip(${I.n}), ~${I.n} & 255, ~${I.n})`,
  java:`
public class Main {
    static int flip(int n) {
        int out = 0;                                //@init
        for (int k = 0; k < 8; k++) {               //@loop
            if (((n >> k) & 1) == 0) {              //@cmp
                out |= 1 << k;                      //@set
            }
        }
        return out;                                 //@ret
    }

    public static void main(String[] args) {
        System.out.println(flip(5) + " " + (~5 & 255) + " " + (~5));   //@call
    }
}`,
  jcall: I=> `System.out.println(flip(${I.n}) + " " + (~${I.n} & 255) + " " + (~${I.n}));`,
  pseudo:`
function flip(n)
    out ← 0                                 #@init
    for each of the 8 bit positions k       #@loop
        if bit k of n is 0                  #@cmp
            set bit k of out to 1           #@set
    return out                              #@ret

print flip(n), ~n kept to 8 bits, and ~n   #@call`,
  trace(I, T){
    const n = I.n; let out = 0, k = null, hit = null, fly = null;
    const V = (x={})=> Object.assign({n, out, k, hit, fly}, x);
    const vars = ()=> ({k: k==null ? '—' : k, out});
    T.s('init', `${n} in 8 bits. The answer starts as all 0s.`, vars(), V());
    for(k = 0; k < 8; k++){
      hit = null;
      T.s('loop', `Column worth ${2 ** k}.`, vars(), V());
      T.op('cmp'); hit = !((n >> k) & 1);
      T.s('cmp', hit ? 'n has 0 here, so the answer gets a 1.' : 'n has 1 here, so the answer keeps 0.', vars(), V());
      if(hit){ out |= 1 << k; fly = [{from:'n' + k, to:'o' + k, text:'1'}];
        T.s('set', `Write a 1. Running total ${out}.`, vars(), V()); fly = null; }
    }
    k = null; hit = null;
    T.s('ret', `Every bit flipped: ${out}, which is 255 − ${n}.`, vars(), V({done:1}));
    T.s('call', `print shows <b>${out} ${out} ${-n - 1}</b>. Python's ~${n} is ${-n - 1}: with no fixed width, flipping also flips the endless 0s in front, which reads as a negative number.`, vars(), V({done:1}));
    return `${out} ${out} ${-n - 1}`;
  },
  view(s){
    const cls = k=> k===s.k ? 'on' : s.k!=null && k > s.k ? 'dim' : '';
    return `<div class="lx-wrap">${bxBits(s.n, {name:'n', key:'n', cls})}<p class="lx-note">flip every bit</p>${bxBits(s.out, {name:'~n', key:'o', cls:k=> k===s.k ? 'on' : ''})}${s.done ? `<div class="sc-chips">${scChip('w8', 'in 8 bits', s.out)}${scChip('py', 'Python ~n', -s.n - 1)}</div>` : ''}${scFly(s.fly)}</div>`;
  },
  count:()=> ({cmp:8}),
});

/* ---------- 5. Left and right shifts ---------- */
alDef({ id:'bit-shift', group:'Bits and maths', title:'Shifts: slide the bits',
  blurb:'Shifting left by 1 slides every bit one place up and doubles the number. Shifting right slides them down, halves it, and drops the last bit.',
  time:'O(k)', space:'O(1)', ops:'Writes', opk:'write',
  cost:'One shift per step: k left and k right. A single x << k does it all at once.',
  inputs:[{k:'n', label:'n (0 to 255)', type:'int', def:'13', lo:0, hi:255}, {k:'k', label:'Shift by', type:'int', def:'2', lo:1, hi:4}],
  rand:()=> ({n:bxR(), k:String(1 + Math.floor(Math.random()*3))}),
  src:`
def shifts(n, k):
    up = n                          #@init
    for _ in range(k):
        up = up << 1                #@left
    down = n
    for _ in range(k):
        down = down >> 1            #@right
    return up, down                 #@ret

up, down = shifts(13, 2)            #@call
print(up, down)`,
  call: I=> `up, down = shifts(${I.n}, ${I.k})\nprint(up, down)`,
  java:`
public class Main {
    static int[] shifts(int n, int k) {
        int up = n;                     //@init
        for (int i = 0; i < k; i++) {
            up = up << 1;               //@left
        }
        int down = n;
        for (int i = 0; i < k; i++) {
            down = down >> 1;           //@right
        }
        return new int[]{up, down};     //@ret
    }

    public static void main(String[] args) {
        int[] r = shifts(13, 2); System.out.println(r[0] + " " + r[1]);   //@call
    }
}`,
  jcall: I=> `int[] r = shifts(${I.n}, ${I.k}); System.out.println(r[0] + " " + r[1]);`,
  pseudo:`
function shifts(n, k)
    up ← n                              #@init
    k times: up ← up << 1 (double)      #@left
    down ← n
    k times: down ← down >> 1 (halve)   #@right
    return up, down                     #@ret

print shifts(n, k)                      #@call`,
  trace(I, T){
    const n = I.n; let up = n, down = n, su = 0, sd = 0, phase = 'up', lost = [];
    const V = (x={})=> Object.assign({n, up, down, su, sd, phase, lost:[...lost]}, x);
    const vars = ()=> ({up, down});
    T.s('init', `${n} in binary. Watch the bits slide.`, vars(), V());
    for(let i = 0; i < I.k; i++){ up = up*2; su++; T.op('write');
      T.s('left', `Shift left: every bit moves up one place and a 0 comes in at the right. ${up / 2} × 2 = ${up}.`, vars(), V()); }
    phase = 'down';
    for(let i = 0; i < I.k; i++){ const b = down & 1; lost.push(b); down = down >> 1; sd++; T.op('write');
      T.s('right', `Shift right: every bit moves down one place and the last bit (${b}) falls off. ${down * 2 + b} // 2 = ${down}.`, vars(), V()); }
    phase = 'end';
    T.s('ret', `${n} << ${I.k} = ${n} × ${2 ** I.k} = ${up}. ${n} >> ${I.k} = ${n} // ${2 ** I.k} = ${down}.`, vars(), V());
    T.s('call', `print shows <b>${up} ${down}</b>.`, vars(), V());
    return up + ' ' + down;
  },
  view(s){
    /* bits keep the identity of the bit of n they came from, so they slide along the row */
    const upRow = bxBits(s.up, {w:12, name:'n << ' + s.su, keyOf:k=> k >= s.su ? 'u' + (k - s.su) : 'z' + k, cls:k=> k < s.su ? 'dim' : ''});
    const dnRow = bxBits(s.down, {w:12, name:'n >> ' + s.sd, keyOf:k=> 'd' + (k + s.sd)});
    return `<div class="lx-wrap">${bxBits(s.n, {w:12, name:'n', key:'n'})}${upRow}${dnRow}${s.lost.length ? `<p class="lx-note">bits dropped off the right end: <b>${s.lost.join(', ')}</b></p>` : ''}</div>`;
  },
  count:I=> ({write:2*I.k}),
});

/* ---------- 6. Counting set bits: n & (n − 1) clears the lowest 1 ---------- */
alDef({ id:'count-bits', group:'Bits and maths', title:'Count the 1 bits',
  blurb:'n & (n − 1) wipes out the lowest 1 bit. Do it until n is 0 and count the turns: one per 1 bit.',
  time:'O(number of 1 bits)', space:'O(1)', ops:'Writes', opk:'write',
  cost:'The loop runs once per 1 bit, not once per bit: 3 turns for 1000100100, however long the number is.',
  inputs:[{k:'n', label:'n (0 to 4095)', type:'int', def:'1188', lo:0, hi:4095}],
  rand:()=> ({n:String(Math.floor(Math.random()*4096))}),
  src:`
def count_bits(n):
    count = 0                   #@init
    while n:                    #@loop
        n &= n - 1              #@drop
        count += 1
    return count                #@ret

print(count_bits(1188))         #@call`,
  call: I=> `print(count_bits(${I.n}))`,
  java:`
public class Main {
    static int countBits(int n) {
        int count = 0;              //@init
        while (n != 0) {            //@loop
            n &= n - 1;             //@drop
            count++;
        }
        return count;               //@ret
    }

    public static void main(String[] args) {
        System.out.println(countBits(1188));   //@call
    }
}`,
  jcall: I=> `System.out.println(countBits(${I.n}));`,
  pseudo:`
function count_bits(n)
    count ← 0                   #@init
    while n is not 0            #@loop
        n ← n AND (n − 1)       #@drop
        count ← count + 1
    return count                #@ret

print count_bits(n)             #@call`,
  trace(I, T){
    let n = I.n, count = 0, fly = null, low = null;
    const V = (x={})=> Object.assign({n, m:n ? n - 1 : 0, count, fly, low}, x);
    const vars = ()=> ({n, count});
    T.s('init', `${I.n} in binary. Count its 1s.`, vars(), V());
    while(true){
      low = n ? Math.log2(n & -n) : null;
      T.s('loop', n ? `n is ${n}. Below it is n − 1 = ${n - 1}: the lowest 1 (worth ${2 ** low}) became 0 and every bit under it became 1.` : 'n is 0: no 1s left.', vars(), V());
      if(!n) break;
      const was = n; n &= n - 1; count++; T.op('write');
      fly = [{from:'n' + low, to:'cnt', text:'1'}];
      T.s('drop', `AND keeps only bits that are 1 in both rows: the lowest 1 is gone. ${was} → ${n}. Count ${count}.`, vars(), V({m:was - 1})); fly = null;
    }
    low = null;
    T.s('ret', `${count} one-bit${count===1 ? '' : 's'}.`, vars(), V());
    T.s('call', `print shows <b>${count}</b>.`, vars(), V());
    return String(count);
  },
  view(s){
    return `<div class="lx-wrap"><div class="sc-chips">${scChip('cnt', 'count', s.count)}</div>${bxBits(s.n, {w:12, name:'n', key:'n', cls:k=> k===s.low ? 'on' : ''})}${bxBits(s.m, {w:12, name:'n − 1', key:'m'})}${scFly(s.fly)}</div>`;
  },
  count:I=>{ let n = I.n, c = 0; while(n){ n &= n - 1; c++; } return c ? {write:c} : {}; },
});

/* ---------- 7. Powers of two: exactly one 1 bit ---------- */
alDef({ id:'pow-two', group:'Bits and maths', title:'Is it a power of two?',
  blurb:'A power of two has exactly one 1 bit. n & (n − 1) clears that bit, so the answer is 0 only for powers of two.',
  time:'O(1) per number', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'One AND and one comparison per number, whatever its size.',
  inputs:[{k:'nums', label:'Numbers', type:'ints', def:'8, 12, 1, 64, 0, 96', min:1, max:8, lo:0, hi:4095}],
  rand:()=> ({nums:dsRange(6).map(()=> Math.random() < .5 ? 2 ** Math.floor(Math.random()*12) : Math.floor(Math.random()*200)).join(', ')}),
  src:`
def powers_of_two(nums):
    out = []                                    #@init
    for n in nums:                              #@loop
        if n > 0 and n & (n - 1) == 0:          #@cmp
            out.append(n)                       #@keep
    return out                                  #@ret

print(powers_of_two([8, 12, 1, 64, 0, 96]))     #@call`,
  call: I=> `print(powers_of_two(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> powersOfTwo(int[] nums) {
        List<Integer> out = new ArrayList<>();          //@init
        for (int n : nums) {                            //@loop
            if (n > 0 && (n & (n - 1)) == 0) {          //@cmp
                out.add(n);                             //@keep
            }
        }
        return out;                                     //@ret
    }

    public static void main(String[] args) {
        System.out.println(powersOfTwo(new int[]{8, 12, 1, 64, 0, 96}));   //@call
    }
}`,
  jcall: I=> `System.out.println(powersOfTwo(${jArr(I.nums)}));`,
  pseudo:`
function powers_of_two(nums)
    out ← empty                          #@init
    for each n                           #@loop
        if n > 0 and n AND (n − 1) = 0   #@cmp
            keep n                       #@keep
    return out                           #@ret

print powers_of_two(nums)                #@call`,
  trace(I, T){
    const a = I.nums, out = []; let i = null, ok = null, fly = null;
    const V = (x={})=> Object.assign({a, out:[...out], i, ok, fly}, x);
    const vars = ()=> ({n: i==null ? '—' : a[i], out:pyList(out)});
    T.s('init', 'Check each number.', vars(), V());
    for(i = 0; i < a.length; i++){
      ok = null; const n = a[i];
      T.s('loop', `${n}, and below it n − 1 = ${n - 1}.`, vars(), V());
      T.op('cmp'); ok = n > 0 && (n & (n - 1))===0;
      T.s('cmp', n===0 ? '0 has no 1 bit at all: not a power of two.' : ok ? `n & (n − 1) is 0: ${n} has a single 1 bit, so it is 2 to the power ${Math.log2(n)}.` : `n & (n − 1) = ${n & (n - 1)}, not 0: ${n} has more than one 1 bit.`, vars(), V());
      if(ok){ out.push(n); fly = [{from:'pt' + i, to:'po' + (out.length - 1), text:String(n)}];
        T.s('keep', `Keep ${n}.`, vars(), V()); fly = null; }
    }
    i = null; ok = null;
    T.s('ret', `${out.length} power${out.length===1 ? '' : 's'} of two.`, vars(), V());
    T.s('call', `print shows <b>${pyList(out)}</b>.`, vars(), V());
    return pyList(out);
  },
  view(s){
    const cls = {}; if(s.i!=null) cls[s.i] = s.ok===true ? 'found' : s.ok===false ? 'bad' : 'cur';
    const n = s.i!=null ? s.a[s.i] : null;
    /* as many bits as the largest number needs (at least 8): twelve bits for [8, 12, 1, 64] wrap each row onto three
       lines, and the picture no longer fits a laptop screen (LR2-VIS-001) */
    const w = Math.max(8, Math.max(0, ...s.a).toString(2).length);
    const rows = n!=null ? `${bxBits(n, {w, name:'n', key:'n'})}${bxBits(n ? n - 1 : 0, {w, name:'n − 1', key:'m', show:n - 1})}${bxBits(n ? n & (n - 1) : 0, {w, name:'n & (n − 1)', key:'r', cls:()=> s.ok===true ? 'on' : ''})}` : '';
    return `<div class="lx-wrap">${lxTray('Numbers', s.a, {cls, keys:s.a.map((_, k)=> 'pt' + k), small:1})}${rows}${lxOut('powers of two', s.out, {keys:s.out.map((_, k)=> 'po' + k), fresh:!!s.fly})}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({nums:dsRange(n).map(i=> i)}),
  count:I=> ({cmp:I.nums.length}),
});

/* ---------- 8. Bit masks: every subset as a number ---------- */
alDef({ id:'bitmask', group:'Bits and maths', title:'Bit masks: every subset is a number',
  blurb:'Count from 0 to 2ⁿ − 1. Read each number in binary: bit i says whether item i is in. That lists every subset, no recursion needed.',
  time:'O(n · 2ⁿ)', space:'O(n)', ops:'Comparisons', opk:'cmp',
  cost:'2ⁿ masks, and each one checks n bits: n · 2ⁿ checks.',
  inputs:[{k:'nums', label:'Items', type:'ints', def:'4, 7, 9', min:1, max:4, lo:0, hi:99}],
  rand:()=> ({nums:alRint(3, 1, 20).join(', ')}),
  src:`
def all_subsets(items):
    out = []                                            #@init
    for mask in range(1 << len(items)):                 #@mask
        out.append([items[i] for i in range(len(items)) if mask >> i & 1])   #@pick
    return out                                          #@ret

print(all_subsets([4, 7, 9]))                           #@call`,
  call: I=> `print(all_subsets(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static List<List<Integer>> allSubsets(int[] items) {
        List<List<Integer>> out = new ArrayList<>();            //@init
        for (int mask = 0; mask < (1 << items.length); mask++) {   //@mask
            List<Integer> s = new ArrayList<>(); for (int i = 0; i < items.length; i++) if ((mask >> i & 1) == 1) s.add(items[i]); out.add(s);   //@pick
        }
        return out;                                             //@ret
    }

    public static void main(String[] args) {
        System.out.println(allSubsets(new int[]{4, 7, 9}));     //@call
    }
}`,
  jcall: I=> `System.out.println(allSubsets(${jArr(I.nums)}));`,
  pseudo:`
function all_subsets(items)
    out ← empty                                   #@init
    for mask ← 0 to 2ⁿ − 1                        #@mask
        the items whose bit is 1 in mask          #@pick
    return out                                    #@ret

print all_subsets(items)                          #@call`,
  trace(I, T){
    const it = I.nums, n = it.length, out = []; let mask = null, fly = null;
    const V = (x={})=> Object.assign({it, n, mask, out:out.map(a=> [...a]), fly}, x);
    const vars = ()=> ({mask: mask==null ? '—' : mask, out:out.length + ' subsets'});
    T.s('init', `${n} items, so ${2 ** n} masks: 0 to ${2 ** n - 1}.`, vars(), V());
    for(mask = 0; mask < 2 ** n; mask++){
      T.s('mask', `Mask ${mask} is ${mask.toString(2).padStart(n, '0')} in binary.`, vars(), V());
      const s = []; for(let i = 0; i < n; i++){ T.op('cmp'); if(mask >> i & 1) s.push(it[i]); }
      out.push(s);
      fly = s.length ? s.map(x=> ({from:'it' + it.indexOf(x), to:'bo' + (out.length - 1), text:String(x)})) : null;
      T.s('pick', s.length ? `Bits that are 1 pick ${s.join(', ')}.` : 'No bit is 1: the empty subset.', vars(), V()); fly = null;
    }
    mask = null;
    T.s('ret', `${out.length} subsets, one per number from 0 to ${2 ** n - 1}.`, vars(), V());
    T.s('call', `print shows <b>${esc(pyNested(out))}</b>.`, vars(), V());
    return pyNested(out);
  },
  view(s){
    const ic = {}; if(s.mask!=null) s.it.forEach((_, i)=>{ ic[i] = s.mask >> i & 1 ? 'found' : 'dim'; });
    /* item i sits over bit i, so the tray reads right to left like the bits */
    const order = dsRange(s.n).reverse();
    return `<div class="lx-wrap">${lxTray('Items (item i sits over bit i)', order.map(i=> s.it[i]), {cls:Object.fromEntries(order.map((i, p)=> [p, ic[i] || ''])), keys:order.map(i=> 'it' + i), noIdx:1})}` +
      `${s.mask!=null ? bxBits(s.mask, {w:s.n, name:'mask', key:'mk'}) : ''}${lxOut('subsets', s.out.map(a=> '{' + a.join(',') + '}'), {keys:s.out.map((_, k)=> 'bo' + k), fresh:!!s.fly})}${scFly(s.fly)}</div>`;
  },
  maxN:20,
  gen:n=> ({nums:dsRange(n)}),
  count:I=> ({cmp:I.nums.length*2 ** I.nums.length}),
});

/* ---------- 9. Finding the unique element with XOR ---------- */
alDef({ id:'xor-single', group:'Bits and maths', title:'Find the one without a twin (XOR)',
  blurb:'Every number appears twice except one. XOR them all: each pair cancels to 0, and the lonely number is what is left.',
  time:'O(n)', space:'O(1)', ops:'Writes', opk:'write',
  cost:'One XOR per number and a single running value: O(n) time, O(1) memory, no set or dictionary.',
  inputs:[{k:'nums', label:'Numbers (all paired but one)', type:'ints', def:'4, 1, 2, 1, 2', min:1, max:9, lo:0, hi:255}],
  check:I=>{ const c = {}; I.nums.forEach(x=> c[x] = (c[x] || 0) + 1); const v = Object.values(c); return v.filter(x=> x===1).length===1 && v.every(x=> x===1 || x===2) ? '' : 'Numbers: every number twice, except exactly one.'; },
  rand:()=>{ const k = 3 + Math.floor(Math.random()*2), s = new Set(); while(s.size < k) s.add(Math.floor(Math.random()*64)); const a = [...s], b = [a[0], ...a.slice(1).flatMap(x=> [x, x])]; return {nums:b.sort(()=> Math.random() - .5).join(', ')}; },
  src:`
def single(nums):
    acc = 0                 #@init
    for x in nums:          #@loop
        acc ^= x            #@xor
    return acc              #@ret

print(single([4, 1, 2, 1, 2]))   #@call`,
  call: I=> `print(single(${pyList(I.nums)}))`,
  java:`
public class Main {
    static int single(int[] nums) {
        int acc = 0;                //@init
        for (int x : nums) {        //@loop
            acc ^= x;               //@xor
        }
        return acc;                 //@ret
    }

    public static void main(String[] args) {
        System.out.println(single(new int[]{4, 1, 2, 1, 2}));   //@call
    }
}`,
  jcall: I=> `System.out.println(single(${jArr(I.nums)}));`,
  pseudo:`
function single(nums)
    acc ← 0                  #@init
    for each x               #@loop
        acc ← acc XOR x      #@xor
    return acc               #@ret

print single(nums)           #@call`,
  trace(I, T){
    const a = I.nums; let acc = 0, i = null, fly = null; const seen = {};
    const V = (x={})=> Object.assign({a, acc, i, fly, x: i!=null && i < a.length ? a[i] : null}, x);
    const vars = ()=> ({x: i!=null && i < a.length ? a[i] : '—', acc});
    T.s('init', 'acc starts at 0: all bits off.', vars(), V());
    for(i = 0; i < a.length; i++){
      T.s('loop', `Next: ${a[i]}.`, vars(), V());
      acc ^= a[i]; T.op('write'); seen[a[i]] = (seen[a[i]] || 0) + 1;
      fly = [{from:'xs' + i, to:'acc', text:String(a[i])}];
      T.s('xor', seen[a[i]]===2 ? `XOR in ${a[i]} again: its bits flip back, so it cancels out. acc = ${acc}.` : `XOR in ${a[i]}: its 1 bits flip acc's bits. acc = ${acc}.`, vars(), V()); fly = null;
    }
    i = null;
    T.s('ret', `Everything that came twice cancelled. ${acc} is the one without a twin.`, vars(), V());
    T.s('call', `print shows <b>${acc}</b>.`, vars(), V());
    return String(acc);
  },
  view(s){
    const cls = {}; if(s.i!=null && s.i < s.a.length) cls[s.i] = 'cur'; s.a.forEach((_, k)=>{ if(s.i!=null && k < s.i) cls[k] = cls[k] || 'seen'; });
    return `<div class="lx-wrap">${lxTray('Numbers', s.a, {cls, keys:s.a.map((_, k)=> 'xs' + k)})}${s.x!=null ? bxBits(s.x, {name:'x', key:'x'}) : ''}<div class="sc-chips">${scChip('acc', 'acc', s.acc)}</div>${bxBits(s.acc, {name:'acc', key:'a'})}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({nums:dsRange(n).map(i=> i===n - 1 ? 999 : Math.floor(i/2))}),
  count:I=> ({write:I.nums.length}),
});

/* ---------- 10. GCD and LCM: Euclid ---------- */
export function gcdSteps(a, b){ let c = 0; while(true){ c++; if(!b) break; [a, b] = [b, a % b]; } return {c, g:a}; }
alDef({ id:'gcd-lcm', group:'Bits and maths', title:'GCD and LCM with Euclid',
  blurb:'The greatest common divisor of a and b is the same as that of b and a % b. Keep swapping in the remainder until it is 0; the LCM follows from the GCD.',
  time:'O(log min(a, b))', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Every two steps the numbers at least halve, so the loop runs O(log min(a, b)) times: a handful of steps even for huge numbers.',
  inputs:[{k:'a', label:'a', type:'int', def:'48', lo:1, hi:999}, {k:'b', label:'b', type:'int', def:'18', lo:1, hi:999}],
  rand:()=>{ const g = 1 + Math.floor(Math.random()*12); return {a:String(g*(2 + Math.floor(Math.random()*15))), b:String(g*(2 + Math.floor(Math.random()*15)))}; },
  src:`
def gcd(a, b):
    while b:                    #@loop
        a, b = b, a % b         #@step
    return a                    #@ret

def lcm(a, b):
    return a // gcd(a, b) * b   #@lcm

print(gcd(48, 18), lcm(48, 18))   #@call`,
  call: I=> `print(gcd(${I.a}, ${I.b}), lcm(${I.a}, ${I.b}))`,
  java:`
public class Main {
    static int gcd(int a, int b) {
        while (b != 0) {            //@loop
            int r = a % b; a = b; b = r;   //@step
        }
        return a;                   //@ret
    }

    static int lcm(int a, int b) {
        return a / gcd(a, b) * b;   //@lcm
    }

    public static void main(String[] args) {
        System.out.println(gcd(48, 18) + " " + lcm(48, 18));   //@call
    }
}`,
  jcall: I=> `System.out.println(gcd(${I.a}, ${I.b}) + " " + lcm(${I.a}, ${I.b}));`,
  pseudo:`
function gcd(a, b)
    while b is not 0                  #@loop
        (a, b) ← (b, a mod b)         #@step
    return a                          #@ret

function lcm(a, b)
    return a / gcd(a, b) × b          #@lcm

print gcd(a, b), lcm(a, b)            #@call`,
  trace(I, T){
    const A = I.a, B = I.b; let a = A, b = B, phase = 'gcd', g = null;
    const V = (x={})=> Object.assign({A, B, a, b, phase, g}, x);
    const vars = ()=> ({a, b});
    const gcd = (x, y, again)=>{
      a = x; b = y;
      while(true){
        T.op('cmp');
        T.s('loop', b ? `${a} and ${b}: how many whole ${b}s fit into ${a}? ${Math.floor(a/b)}, with ${a % b} left over.` : `The remainder is 0: ${a} divides the last number exactly.`, vars(), V());
        if(!b) break;
        const r = a % b, was = [a, b]; a = b; b = r;
        T.s('step', `Any number that divides ${was[0]} and ${was[1]} also divides the leftover ${r}. So carry on with ${a} and ${b}.`, vars(), V());
      }
      T.s('ret', again ? `The GCD is ${a} again.` : `The greatest common divisor is ${a}.`, vars(), V());
      return a;
    };
    g = gcd(A, B, false); phase = 'lcm';
    const g2 = gcd(A, B, true); const l = A / g2 * B;
    T.s('lcm', `LCM = ${A} / ${g2} × ${B} = ${l}: the smallest number both ${A} and ${B} divide.`, vars(), V({l}));
    T.s('call', `print shows <b>${g} ${l}</b>.`, vars(), V({l}));
    return g + ' ' + l;
  },
  view(s){
    /* b laid along a as many times as it fits, with the leftover at the end */
    const a = s.a, b = s.b, M = Math.max(s.A, s.B), U = Math.min(24, 520/M), boxes = [{id:'a', k:'ba', a:0, b:a, lane:0, t:String(a)}];
    if(b){ const q = Math.floor(a/b); for(let k = 0; k < q && k < 40; k++) boxes.push({id:'q' + k, k:'bq' + k, a:k*b, b:(k + 1)*b, lane:1, t:k < 8 ? String(b) : '', cls:'hit'});
      if(a % b) boxes.push({id:'r', k:'br', a:q*b, b:a, lane:1, t:String(a % b), cls:'val'}); }
    return `<div class="lx-wrap"><div class="sc-chips">${scChip('a', 'a', a)}${scChip('b', 'b', b)}${b ? scChip('r', 'a % b', a % b, 'new') : scChip('g', 'gcd', a, 'good')}${s.l ? scChip('l', 'lcm', s.l, 'good') : ''}</div>` +
      grLanes({lanes:['a', b ? 'b fits' : ''], boxes, U, X0:56, max:M, axis:false, laneLines:false, label:'How many times b fits into a'}) + `</div>`;
  },
  count:I=> ({cmp:2*gcdSteps(I.a, I.b).c}),
});

/* ---------- 11. Prime numbers: trial division up to √n ---------- */
export function primeChecks(n){ if(n < 2) return 0; let c = 0; for(let d = 2; ; d++){ c++; if(d*d > n) return c; if(n % d===0) return c; } }
alDef({ id:'is-prime', group:'Bits and maths', title:'Is it prime? Try divisors up to √n',
  blurb:'A number is prime if nothing from 2 up divides it. You only need to try divisors d with d × d ≤ n: any bigger divisor pairs with a smaller one already tried.',
  time:'O(√n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'At most √n − 1 divisors are tried: 999,983 needs about 1,000 tries instead of a million.',
  inputs:[{k:'n', label:'n', type:'int', def:'97', lo:0, hi:9999}],
  rand:()=> ({n:String(2 + Math.floor(Math.random()*300))}),
  src:`
def is_prime(n):
    if n < 2:                   #@small
        return False
    d = 2                       #@init
    while d * d <= n:           #@loop
        if n % d == 0:          #@cmp
            return False
        d += 1
    return True                 #@ret

print(is_prime(97))             #@call`,
  call: I=> `print(is_prime(${I.n}))`,
  java:`
public class Main {
    static boolean isPrime(int n) {
        if (n < 2) {                //@small
            return false;
        }
        int d = 2;                  //@init
        while (d * d <= n) {        //@loop
            if (n % d == 0) {       //@cmp
                return false;
            }
            d++;
        }
        return true;                //@ret
    }

    public static void main(String[] args) {
        System.out.println(isPrime(97) ? "True" : "False");   //@call
    }
}`,
  jcall: I=> `System.out.println(isPrime(${I.n}) ? "True" : "False");`,
  pseudo:`
function is_prime(n)
    below 2: not prime              #@small
    d ← 2                           #@init
    while d × d ≤ n                 #@loop
        if d divides n: not prime   #@cmp
        d ← d + 1
    return prime                    #@ret

print is_prime(n)                   #@call`,
  trace(I, T){
    const n = I.n, tried = []; let d = null, hit = null;
    const V = (x={})=> Object.assign({n, tried:[...tried], d, hit, lim:Math.floor(Math.sqrt(n))}, x);
    const vars = ()=> ({d: d==null ? '—' : d});
    T.s('small', n < 2 ? `${n} is below 2: not prime by definition.` : `${n} is at least 2, so check for divisors.`, vars(), V());
    if(n < 2){ T.s('call', 'print shows <b>False</b>.', vars(), V()); return 'False'; }
    d = 2; T.s('init', `Start with d = 2. Only d up to √${n} ≈ ${Math.sqrt(n).toFixed(1)} need trying.`, vars(), V());
    while(true){
      T.op('cmp');
      T.s('loop', d*d <= n ? `${d} × ${d} = ${d*d} ≤ ${n}: try ${d}.` : `${d} × ${d} = ${d*d} > ${n}: any divisor this big would pair with one below ${d}, already tried. Stop.`, vars(), V());
      if(d*d > n) break;
      hit = n % d===0; tried.push([d, hit]);
      T.s('cmp', hit ? `${n} ÷ ${d} = ${n/d} exactly: ${n} = ${d} × ${n/d}. Not prime.` : `${n} ÷ ${d} leaves ${n % d}. Not a divisor.`, vars(), V());
      if(hit){ T.s('call', 'print shows <b>False</b>.', vars(), V()); return 'False'; }
      d++; hit = null;
    }
    T.s('ret', `No divisor up to √${n}: ${n} is prime.`, vars(), V({prime:1}));
    T.s('call', 'print shows <b>True</b>.', vars(), V({prime:1}));
    return 'True';
  },
  view(s){
    const shown = s.tried.slice(-12), cls = {}; shown.forEach(([, h], k)=>{ cls[k] = h ? 'bad' : 'dim'; });
    return `<div class="lx-wrap"><div class="sc-chips">${scChip('n', 'n', s.n, s.prime ? 'good' : '')}${s.d!=null ? scChip('d', 'd', s.d, 'new') : ''}${s.d!=null ? scChip('dd', 'd × d', s.d*s.d) : ''}${scChip('lim', 'stop after', s.lim)}</div>` +
      `${shown.length ? lxTray(s.tried.length > 12 ? 'Last 12 divisors tried' : 'Divisors tried', shown.map(([dd, h])=> h ? `${dd} ✓` : String(dd)), {cls, keys:shown.map(([dd])=> 'dv' + dd), noIdx:1}) : ''}</div>`;
  },
  count:I=>{ const c = primeChecks(I.n); return c ? {cmp:c} : {}; },
});

/* ---------- 12. Sieve of Eratosthenes ---------- */
export function sieveCount(n){ const p = Array(n + 1).fill(true); p[0] = false; if(n >= 1) p[1] = false; let chk = 0, cross = 0;
  for(let q = 2; ; q++){ chk++; if(q*q > n) break; if(p[q]) for(let m = q*q; m <= n; m += q){ p[m] = false; cross++; } } return {cmp:chk, write:cross}; }
alDef({ id:'sieve', group:'Bits and maths', title:'Sieve of Eratosthenes',
  blurb:'Write out 2 to n. Take the next number not crossed out: it is prime, so cross out its multiples. Repeat up to √n.',
  time:'O(n log log n)', space:'O(n)', ops:'Writes', opk:'write',
  cost:'Prime p crosses out about n/p numbers; adding n/2 + n/3 + n/5 + … over the primes up to √n gives about n log log n crossings. Far faster than testing each number on its own.',
  inputs:[{k:'n', label:'Up to n', type:'int', def:'40', lo:2, hi:60}],
  rand:()=> ({n:String(20 + Math.floor(Math.random()*41))}),
  src:`
def sieve(n):
    is_p = [True] * (n + 1)                   #@init
    is_p[0] = is_p[1] = False
    p = 2
    while p * p <= n:                         #@loop
        if is_p[p]:                           #@check
            for m in range(p * p, n + 1, p):
                is_p[m] = False               #@cross
        p += 1
    return [i for i in range(n + 1) if is_p[i]]   #@ret

print(sieve(40))                              #@call`,
  call: I=> `print(sieve(${I.n}))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> sieve(int n) {
        boolean[] isP = new boolean[n + 1];
        Arrays.fill(isP, true); isP[0] = false; isP[1] = false;   //@init
        for (int p = 2; p * p <= n; p++) {                        //@loop
            if (isP[p]) {                                         //@check
                for (int m = p * p; m <= n; m += p) {
                    isP[m] = false;                               //@cross
                }
            }
        }
        List<Integer> out = new ArrayList<>(); for (int i = 0; i <= n; i++) if (isP[i]) out.add(i);   //@ret
        return out;
    }

    public static void main(String[] args) {
        System.out.println(sieve(40));                            //@call
    }
}`,
  jcall: I=> `System.out.println(sieve(${I.n}));`,
  pseudo:`
function sieve(n)
    mark 2..n as maybe prime                  #@init
    for p ← 2 while p × p ≤ n                 #@loop
        if p is not crossed out               #@check
            cross out p², p² + p, p² + 2p, …  #@cross
    return the numbers still standing         #@ret

print sieve(n)                                #@call`,
  trace(I, T){
    const n = I.n, isP = Array(n + 1).fill(true); isP[0] = false; isP[1] = false; let p = null, m = null, ok = null;
    const V = (x={})=> Object.assign({n, isP:[...isP], p, m, ok}, x);
    const vars = ()=> ({p: p==null ? '—' : p, m: m==null ? '—' : m});
    T.s('init', `Every number from 2 to ${n} might be prime.`, vars(), V());
    for(p = 2; ; p++){
      m = null; ok = null; T.op('cmp');
      T.s('loop', p*p <= n ? `p = ${p}: ${p} × ${p} = ${p*p} ≤ ${n}.` : `${p} × ${p} = ${p*p} > ${n}: every number left standing is prime.`, vars(), V());
      if(p*p > n) break;
      ok = isP[p];
      T.s('check', ok ? `${p} is still standing, so it is prime. Cross out its multiples, starting at ${p * p} (smaller ones were crossed out by smaller primes).` : `${p} is already crossed out: its multiples are gone too.`, vars(), V());
      if(!ok) continue;
      for(m = p*p; m <= n; m += p){ isP[m] = false; T.op('write');
        T.s('cross', `Cross out ${m} = ${p} × ${m/p}.`, vars(), V()); }
      m = null;
    }
    p = null;
    const res = pyList(isP.map((x, i)=> x ? i : -1).filter(i=> i >= 0));
    T.s('ret', `${res.split(',').length} primes up to ${n}.`, vars(), V({done:1}));
    T.s('call', `print shows <b>${res}</b>.`, vars(), V({done:1}));
    return res;
  },
  view(s){
    const G = 54, nodes = [];
    for(let i = 2; i <= s.n; i++){ const k = i - 2, r = Math.floor(k/10), c = k % 10;
      let cls = 'su'; if(!s.isP[i]) cls += ' gone'; else if(s.done || (s.p!=null && i < s.p) || (s.p!=null && i===s.p && s.ok)) cls += ' hit';
      if(i===s.m) cls = 'su bad'; else if(i===s.p) cls += ' cur';
      nodes.push({id:'v' + i, k:'v' + i, kind:'box', x:36 + c*G, y:32 + r*G, w:G - 8, h:G - 8, t:i, cls}); }
    const rows = Math.ceil((s.n - 1)/10);
    return `<div class="lx-wrap">${lxScene(nodes, [], {w:72 + 9*G, h:64 + (rows - 1)*G, label:'Numbers 2 to ' + s.n, key:[['box', 'prime'], ['gone', 'crossed out']], scale:.8})}</div>`;
  },
  maxN:100000,
  gen:n=> ({n}),
  count:I=> sieveCount(I.n),
});

/* ---------- 13. Modular arithmetic: fast power ---------- */
export function pmCount(b, e, m){ let mul = 0; b %= m; while(e > 0){ if(e & 1) mul++; mul++; e >>= 1; } return mul ? {mul} : {}; }
alDef({ id:'power-mod', group:'Bits and maths', title:'Fast power with a remainder',
  blurb:'Work out bᵉ mod m without the giant number: square b once per bit of e, multiply it in where the bit is 1, and take the remainder after every step.',
  time:'O(log e)', space:'O(1)', ops:'Multiplications', opk:'mul',
  cost:'One squaring per bit of e, plus one multiply per 1 bit: at most 2 log₂ e multiplications, instead of e − 1. Taking mod m each time keeps every number below m².',
  inputs:[{k:'b', label:'Base b', type:'int', def:'3', lo:0, hi:999}, {k:'e', label:'Exponent e', type:'int', def:'13', lo:0, hi:4095}, {k:'m', label:'Modulus m', type:'int', def:'7', lo:2, hi:999}],
  rand:()=> ({b:String(2 + Math.floor(Math.random()*20)), e:String(5 + Math.floor(Math.random()*60)), m:String(5 + Math.floor(Math.random()*50))}),
  src:`
def power_mod(b, e, m):
    result = 1                      #@init
    b %= m
    while e > 0:                    #@loop
        if e & 1:                   #@bit
            result = result * b % m #@mul
        b = b * b % m               #@square
        e >>= 1
    return result                   #@ret

print(power_mod(3, 13, 7), pow(3, 13, 7))   #@call`,
  call: I=> `print(power_mod(${I.b}, ${I.e}, ${I.m}), pow(${I.b}, ${I.e}, ${I.m}))`,
  java:`
public class Main {
    static long powerMod(long b, long e, long m) {
        long result = 1;                //@init
        b %= m;
        while (e > 0) {                 //@loop
            if ((e & 1) == 1) {         //@bit
                result = result * b % m;   //@mul
            }
            b = b * b % m;              //@square
            e >>= 1;
        }
        return result;                  //@ret
    }

    public static void main(String[] args) {
        System.out.println(powerMod(3, 13, 7) + " " + java.math.BigInteger.valueOf(3).modPow(java.math.BigInteger.valueOf(13), java.math.BigInteger.valueOf(7)));   //@call
    }
}`,
  jcall: I=> `System.out.println(powerMod(${I.b}, ${I.e}, ${I.m}) + " " + java.math.BigInteger.valueOf(${I.b}).modPow(java.math.BigInteger.valueOf(${I.e}), java.math.BigInteger.valueOf(${I.m})));`,
  pseudo:`
function power_mod(b, e, m)
    result ← 1, b ← b mod m          #@init
    while e > 0                      #@loop
        if the lowest bit of e is 1  #@bit
            result ← result × b mod m   #@mul
        b ← b × b mod m, e ← e >> 1  #@square
    return result                    #@ret

print power_mod(b, e, m)             #@call`,
  trace(I, T){
    const m = I.m, E = I.e, w = Math.max(1, E.toString(2).length); let b = I.b % m, e = E, result = 1, pw = 1, used = 0, bitOn = null, fly = null;
    const V = (x={})=> Object.assign({E, e, w, used, m, b, result, pw, bitOn, fly}, x);
    const vars = ()=> ({result, b, e});
    T.s('init', `result starts at 1. b mod ${m} = ${b}. Read the exponent ${E} as bits: ${E.toString(2)}.`, vars(), V());
    while(true){
      bitOn = null;
      T.s('loop', e > 0 ? `${e} is still above 0. Right now b = ${I.b}^${pw} mod ${m} = ${b}.` : 'Every bit of the exponent is used.', vars(), V());
      if(e <= 0) break;
      bitOn = !!(e & 1);
      T.s('bit', bitOn ? `The lowest bit is 1: ${I.b}^${pw} is part of the answer.` : `The lowest bit is 0: skip ${I.b}^${pw}.`, vars(), V());
      if(bitOn){ const was = result; result = result*b % m; T.op('mul'); fly = [{from:'cb', to:'cr', text:'×' + b}];
        T.s('mul', `result = ${was} × ${b} mod ${m} = ${result}.`, vars(), V()); fly = null; }
      const wb = b; b = b*b % m; T.op('mul'); e = e >> 1; used++; pw *= 2;
      T.s('square', `Square b: ${wb} × ${wb} mod ${m} = ${b}, which is ${I.b}^${pw} mod ${m}. Shift e right: ${e}.`, vars(), V());
    }
    bitOn = null;
    T.s('ret', `${I.b}^${E} mod ${m} = ${result}.`, vars(), V());
    T.s('call', `print shows <b>${result} ${result}</b>: Python's pow(b, e, m) agrees.`, vars(), V());
    return result + ' ' + result;
  },
  view(s){
    const cls = k=> k < s.used ? 'dim' : k===s.used && s.bitOn!=null ? 'on' : '';
    return `<div class="lx-wrap">${bxBits(s.E, {w:s.w, name:'e', key:'e', cls})}<div class="sc-chips">${scChip('cb', 'b (current power)', s.b, s.bitOn ? 'new' : '')}${scChip('cr', 'result', s.result)}${scChip('m', 'mod', s.m)}</div>${scFly(s.fly)}</div>`;
  },
  maxN:1e9,
  gen:n=> ({b:3, e:n, m:1000, nn:n}),
  count:I=> pmCount(I.b, I.e, I.m),
});
