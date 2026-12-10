/* 26c-4-sort.js: sorting lessons: heap sort, counting sort, radix sort, bucket sort, and stability and in-place sorting
   shown with labelled cards. Values keep their identity (data-k) so every move glides. */

/* ---------------- Heap sort ---------------- */
import { esc } from './00-core.js';
import { alAdd, alCells, alPtr, scFly, scHeap } from './20k-scenes.js';
import { alDef, alRint, pyList, pyStrList } from './21-algo.js';
import { dsRange, jArr } from './26-dsa-code.js';
import { lxTray } from './26c-0-kit.js';
alDef({ id:'heap-sort', group:'Sorting', title:'Heap sort',
  blurb:'Arrange the list as a max-heap, so the largest value is at the top. Swap it to the end, repair the heap, and repeat.',
  time:'O(n log n)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Building the heap is O(n). Each of the n − 1 extractions swaps once and sifts down at most log₂ n levels, two comparisons per level: O(n log n) in all, best and worst. It sorts inside the list: O(1) extra memory.',
  inputs:[{k:'nums', label:'Values', type:'ints', def:'4, 10, 3, 5, 1, 8, 7', min:1, max:10, lo:0, hi:99}],
  rand:()=>({nums: alRint(6 + Math.floor(Math.random()*4), 1, 99).join(', ')}),
  src:`
def sift_down(a, i, n):
    while True:
        big = i                    #@sift
        l = 2 * i + 1
        r = 2 * i + 2
        if l < n and a[l] > a[big]:    #@cmpl
            big = l
        if r < n and a[r] > a[big]:    #@cmpr
            big = r
        if big == i:               #@stop
            return
        a[i], a[big] = a[big], a[i]    #@swap
        i = big

def heap_sort(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):   #@build
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]       #@extract
        sift_down(a, 0, end)
    return a                       #@ret

print(heap_sort([4, 10, 3, 5, 1, 8, 7]))   #@call`,
  call: I=> `print(heap_sort(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static void siftDown(int[] a, int i, int n) {
        while (true) {
            int big = i;                                //@sift
            int l = 2 * i + 1, r = 2 * i + 2;
            if (l < n && a[l] > a[big]) big = l;        //@cmpl
            if (r < n && a[r] > a[big]) big = r;        //@cmpr
            if (big == i) return;                       //@stop
            int t = a[i]; a[i] = a[big]; a[big] = t;    //@swap
            i = big;
        }
    }

    static int[] heapSort(int[] a) {
        int n = a.length;
        for (int i = n / 2 - 1; i >= 0; i--) {          //@build
            siftDown(a, i, n);
        }
        for (int end = n - 1; end > 0; end--) {
            int t = a[0]; a[0] = a[end]; a[end] = t;    //@extract
            siftDown(a, 0, end);
        }
        return a;                                       //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(heapSort(new int[]{4, 10, 3, 5, 1, 8, 7})));   //@call
    }
}`,
  jcall: I=> `System.out.println(Arrays.toString(heapSort(${jArr(I.nums)})));`,
  pseudo:`
function sift_down(a, i, n)
    repeat
        big ← i                              #@sift
        if left child is bigger: big ← left  #@cmpl
        if right child is bigger: big ← right   #@cmpr
        if big = i: stop                     #@stop
        swap a[i] and a[big], i ← big        #@swap

function heap_sort(a)
    for i ← n div 2 − 1 down to 0: sift_down(a, i, n)    #@build
    for end ← n − 1 down to 1
        swap a[0] and a[end], sift_down(a, 0, end)       #@extract
    return a                                 #@ret

print heap_sort(nums)                        #@call`,
  trace(I, T){
    const a = I.nums.map((v, i)=> ({v, id:'h' + i})), n = a.length; let heapN = n, focus = null, kids = null, phase = 'build';
    const V = (x={})=> Object.assign({a:a.map(z=> Object.assign({}, z)), heapN, focus, kids, phase}, x);
    const vals = ()=> a.map(z=> z.v);
    const vars = (x={})=> Object.assign({a:pyList(vals()), 'heap size':heapN}, x);
    const sift = i =>{
      for(;;){
        let big = i; const l = 2*i + 1, r = 2*i + 2; focus = i; kids = [l, r].filter(k=> k < heapN);
        T.s('sift', `Check ${a[i].v} against its children${kids.length ? ' (' + kids.map(k=> a[k].v).join(' and ') + ')' : ''}. A parent must be at least as big as both.`, vars({i}), V());
        if(l < heapN){ T.op('cmp'); if(a[l].v > a[big].v) big = l; T.s('cmpl', `Left child ${a[l].v} ${big===l ? 'is bigger' : 'is not bigger'} than ${a[i].v}.`, vars({i, big}), V({big})); }
        if(r < heapN){ T.op('cmp'); const was = big; if(a[r].v > a[big].v) big = r; T.s('cmpr', `Right child ${a[r].v} ${big===r ? 'is the biggest so far' : 'is not bigger than ' + a[was].v}.`, vars({i, big}), V({big})); }
        if(big===i){ T.s('stop', `${a[i].v} is bigger than its children: this part of the heap is in order.`, vars({i}), V()); focus = null; kids = null; return; }
        [a[i], a[big]] = [a[big], a[i]]; T.op('swap');
        T.s('swap', `Swap ${a[big].v} down and ${a[i].v} up. Keep checking where ${a[big].v} landed.`, vars({i, big}), V({big}));
        i = big;
      }
    };
    T.s('build', `Picture the list as a tree: position i has children at 2i + 1 and 2i + 2. Make every parent bigger than its children, from the last parent up to the root.`, vars(), V());
    for(let i = Math.floor(n/2) - 1; i >= 0; i--){ focus = i; T.s('build', `Repair the subtree under position ${i} (${a[i].v}).`, vars({i}), V()); sift(i); }
    phase = 'sort';
    for(let end = n - 1; end > 0; end--){
      [a[0], a[end]] = [a[end], a[0]]; T.op('swap'); heapN = end; focus = null; kids = null;
      T.s('extract', `The top, ${a[end].v}, is the largest left. Swap it to the end, position ${end}: it is in its final place. The heap shrinks to ${end}.`, vars({end}), V({placed:end}));
      sift(0);
    }
    heapN = 0; phase = 'done';
    T.s('ret', 'Every value has been taken off the top in turn, largest first, so the list is sorted.', vars(), V());
    T.s('call', `print shows <b>${pyList(vals())}</b>.`, vars(), V());
    return pyList(vals());
  },
  view(s){
    const heap = s.a.slice(0, s.heapN), cls = {}, ptr = {};
    if(s.focus!=null && s.focus < s.heapN){ cls[s.focus] = 'active'; }
    (s.kids || []).forEach(k=>{ if(k < s.heapN) cls[k] = s.big===k ? 'wait' : 'idle'; });
    const tree = s.heapN ? scHeap(heap.map(z=> z.v), {cls, keys:heap.map(z=> z.id), label:'Max-heap'}) : '';
    const rc = {}, rp = {};
    s.a.forEach((_, k)=>{ if(k >= s.heapN) rc[k] = 'done'; });
    if(s.focus!=null) { alAdd(rc, s.focus, 'cur'); alPtr(rp, s.focus, 'i'); }
    if(s.big!=null) alAdd(rc, s.big, 'best');
    return `<div class="lx-wrap">${s.heapN ? `<p class="lx-note">${s.phase==='build' ? 'building the heap' : 'heap'}: <b>${s.heapN}</b> value${s.heapN > 1 ? 's' : ''} · sorted at the end: <b>${s.a.length - s.heapN}</b></p>` : ''}${tree.replace(/<p class="al-cap">[\s\S]*?<\/p>[\s\S]*$/, '</div>')}${alCells(s.a.map(z=> z.v), {cls:rc, ptr:rp, keys:s.a.map(z=> z.id), label:'The list'})}</div>`;
  },
  gen:(n, kind)=> ({nums: kind==='best' ? dsRange(n).map(i=> n - i) : kind==='worst' ? dsRange(n) : alRint(n, 0, 999)}),
  count:I=>{ const a = [...I.nums], n = a.length, c = {cmp:0, swap:0};
    const sift = (i, hn)=>{ for(;;){ let big = i; const l = 2*i + 1, r = 2*i + 2; if(l < hn){ c.cmp++; if(a[l] > a[big]) big = l; } if(r < hn){ c.cmp++; if(a[r] > a[big]) big = r; } if(big===i) return; [a[i], a[big]] = [a[big], a[i]]; c.swap++; i = big; } };
    for(let i = Math.floor(n/2) - 1; i >= 0; i--) sift(i, n);
    for(let end = n - 1; end > 0; end--){ [a[0], a[end]] = [a[end], a[0]]; c.swap++; sift(0, end); }
    const r = {}; if(c.cmp) r.cmp = c.cmp; if(c.swap) r.swap = c.swap; return r; },
});

/* ---------------- Counting sort ---------------- */
alDef({ id:'counting-sort', group:'Sorting', title:'Counting sort',
  blurb:'When values are small whole numbers, count how many of each there are, then write them out in order. Nothing is ever compared.',
  time:'O(n + k)', space:'O(n + k)', ops:'Writes', opk:'write',
  cost:'One pass adds 1 to a counter per value (n writes), one pass over the k counters writes the values out (n writes plus k reads). O(n + k) with no comparisons at all, which beats the O(n log n) floor that applies only to sorts that compare. Memory: k counters plus the n-slot output list.',
  inputs:[{k:'nums', label:'Values from 0 to 9', type:'ints', def:'3, 1, 4, 1, 5, 9, 2, 6, 5, 3', min:1, max:14, lo:0, hi:9}],
  rand:()=>({nums: alRint(9 + Math.floor(Math.random()*5), 0, 9).join(', ')}),
  src:`
def counting_sort(nums):
    count = [0] * 10               #@init
    for x in nums:
        count[x] += 1              #@tally
    out = []
    for v in range(10):            #@scan
        for _ in range(count[v]):
            out.append(v)          #@emit
    return out                     #@ret

print(counting_sort([3, 1, 4, 1, 5, 9, 2, 6, 5, 3]))   #@call`,
  call: I=> `print(counting_sort(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> countingSort(int[] nums) {
        int[] count = new int[10];                      //@init
        for (int x : nums) {
            count[x]++;                                 //@tally
        }
        List<Integer> out = new ArrayList<>();
        for (int v = 0; v < 10; v++) {                  //@scan
            for (int k = 0; k < count[v]; k++) {
                out.add(v);                             //@emit
            }
        }
        return out;                                     //@ret
    }

    public static void main(String[] args) {
        System.out.println(countingSort(new int[]{3, 1, 4, 1, 5, 9, 2, 6, 5, 3}));   //@call
    }
}`,
  jcall: I=> `System.out.println(countingSort(${jArr(I.nums)}));`,
  pseudo:`
function counting_sort(nums)
    count ← 10 zeros                         #@init
    for each x in nums: count[x] ← count[x] + 1   #@tally
    out ← empty
    for v ← 0 to 9                           #@scan
        write v count[v] times               #@emit
    return out                               #@ret

print counting_sort(nums)                    #@call`,
  trace(I, T){
    const a = I.nums, count = Array(10).fill(0), out = []; let i = null, v = null, fly = null;
    const V = (x={})=> Object.assign({a, count:[...count], out:[...out], i, v, fly}, x);
    const vars = ()=> ({count:pyList(count), out:pyList(out)});
    T.s('init', 'Ten counters, one for each possible value 0 to 9, all at zero.', vars(), V());
    a.forEach((x, k)=>{ i = k; count[x]++; T.op('write'); fly = [{from:'c-in' + k, to:'c-ct' + x, text:String(x)}];
      T.s('tally', `${x}: add one to counter ${x}. It now says ${count[x]}.`, vars(), V()); });
    i = null; fly = null; T.g('aux', 10);
    for(let q = 0; q < 10; q++){
      v = q; T.op('read');
      if(!count[q]) continue;
      T.s('scan', `Counter ${q} says ${count[q]}: write ${q} ${count[q]===1 ? 'once' : count[q] + ' times'}.`, vars(), V());
      for(let r = 0; r < count[q]; r++){ out.push(q); T.op('write'); fly = [{from:'c-ct' + q, to:'c-out' + (out.length - 1), text:String(q)}];
        T.s('emit', `Write ${q}. ${out.length} of ${a.length} written.`, vars(), V()); }
      fly = null;
    }
    v = null;
    T.s('ret', `Every value was placed using counts alone. Not one comparison was made.`, vars(), V());
    T.s('call', `print shows <b>${pyList(out)}</b>.`, vars(), V());
    return pyList(out);
  },
  view(s){
    const ic = {}, ip = {}; if(s.i!=null){ ic[s.i] = 'cur'; ip[s.i] = ['x']; for(let k = 0; k < s.i; k++) ic[k] = 'seen'; }
    const cc = {}, cp = {}; if(s.v!=null){ cc[s.v] = 'cur'; cp[s.v] = ['v']; } if(s.i!=null) cc[s.a[s.i]] = 'found';
    return `<div class="lx-wrap">${lxTray('values', s.a, {cls:ic, ptr:ip, keys:s.a.map((_, k)=> 'c-in' + k)})}
      ${lxTray('count', s.count, {cls:cc, ptr:cp, keys:s.count.map((_, k)=> 'c-ct' + k), sub:'index = value, cell = how many'})}
      ${lxTray('out', s.out, {keys:s.out.map((_, k)=> 'c-out' + k), cls:{[s.out.length - 1]:'found'}})}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({nums: dsRange(n).map(i=> (i*7) % 10)}),
  count:I=> ({write: 2*I.nums.length, read:10, aux:10}),
});

/* ---------------- Radix sort ---------------- */
alDef({ id:'radix-sort', group:'Sorting', title:'Radix sort',
  blurb:'Sort by the last digit, then the tens, then the hundreds, dropping numbers into ten buckets each time. Each pass keeps the order of the one before.',
  time:'O(d·(n + 10))', space:'O(n)', ops:'Moves', opk:'write',
  cost:'Each pass moves every number into a bucket and back: 2n moves, plus 10 buckets to visit. With d digits that is O(d·(n + 10)): linear in n for numbers of a fixed size, with no comparisons.',
  inputs:[{k:'nums', label:'Values from 0 to 999', type:'ints', def:'170, 45, 75, 90, 802, 24, 2, 66', min:1, max:10, lo:0, hi:999}],
  rand:()=>({nums: alRint(7 + Math.floor(Math.random()*3), 0, 999).join(', ')}),
  src:`
def radix_sort(nums):
    place = 1                      #@init
    while place <= max(nums):      #@pass
        buckets = [[] for _ in range(10)]
        for x in nums:
            buckets[(x // place) % 10].append(x)   #@drop
        nums = [x for b in buckets for x in b]     #@collect
        place *= 10
    return nums                    #@ret

print(radix_sort([170, 45, 75, 90, 802, 24, 2, 66]))   #@call`,
  call: I=> `print(radix_sort(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> radixSort(List<Integer> nums) {
        int place = 1;                                  //@init
        while (place <= Collections.max(nums)) {        //@pass
            List<List<Integer>> buckets = new ArrayList<>();
            for (int d = 0; d < 10; d++) buckets.add(new ArrayList<>());
            for (int x : nums) {
                buckets.get((x / place) % 10).add(x);   //@drop
            }
            nums = new ArrayList<>();                   //@collect
            for (List<Integer> b : buckets) nums.addAll(b);
            place *= 10;
        }
        return nums;                                    //@ret
    }

    public static void main(String[] args) {
        System.out.println(radixSort(Arrays.asList(170, 45, 75, 90, 802, 24, 2, 66)));   //@call
    }
}`,
  jcall: I=> `System.out.println(radixSort(Arrays.asList(${I.nums.join(', ')})));`,
  pseudo:`
function radix_sort(nums)
    place ← 1                                #@init
    while place ≤ the largest number         #@pass
        drop each x into bucket (x div place) mod 10   #@drop
        nums ← buckets 0 to 9, joined in order         #@collect
        place ← place × 10
    return nums                              #@ret

print radix_sort(nums)                       #@call`,
  trace(I, T){
    let nums = I.nums.map((v, i)=> ({v, id:'x' + i})); let place = 1, buckets = null, cur = null;
    const mx = Math.max(...I.nums);
    const V = (x={})=> Object.assign({nums:nums.map(z=> Object.assign({}, z)), buckets: buckets && buckets.map(b=> b.map(z=> Object.assign({}, z))), place, cur}, x);
    const vars = ()=> ({place, nums:pyList(nums.map(z=> z.v))});
    const dname = p => p===1 ? 'ones' : p===10 ? 'tens' : 'hundreds';
    T.s('init', 'Sort one digit at a time, starting with the ones digit.', vars(), V());
    for(;;){
      buckets = null;
      T.s('pass', place <= mx ? `Pass on the ${dname(place)} digit. Ten empty buckets, 0 to 9.` : `${place} is bigger than the largest number, ${mx}: no digits left.`, vars(), V());
      if(place > mx) break;
      buckets = Array.from({length:10}, ()=> []);
      const all = [...nums];
      all.forEach(z=>{ const d = Math.floor(z.v/place) % 10; buckets[d].push(z); nums = nums.filter(q=> q!==z); cur = d; T.op('write');
        T.s('drop', `${z.v}: its ${dname(place)} digit is ${d}, so it drops into bucket ${d}, behind anything already there.`, vars(), V({hot:z.id})); });
      cur = null; nums = buckets.flat(); buckets = null; T.op('write', nums.length); T.op('read', 10);
      T.s('collect', `Pick the buckets up in order, 0 to 9. Ties keep their order from the last pass, which is why this works.`, vars(), V());
      place *= 10;
    }
    T.s('ret', 'Every digit has had its pass, so the numbers are in order.', vars(), V());
    T.s('call', `print shows <b>${pyList(nums.map(z=> z.v))}</b>.`, vars(), V());
    return pyList(nums.map(z=> z.v));
  },
  view(s){
    const dig = v => { const t = String(v), p = String(s.place).length - 1; if(t.length <= p) return esc(t); const k = t.length - 1 - p; return esc(t.slice(0, k)) + '<u>' + t[k] + '</u>' + esc(t.slice(k + 1)); };
    const row = s.nums.length ? `<div class="al-cells" style="--n:${s.nums.length}">${s.nums.map(z=> `<div class="al-cell${z.id===s.hot ? ' cur' : ''}" data-k="${z.id}"><span class="al-v">${dig(z.v)}</span><span class="al-i"></span><span class="al-p"></span></div>`).join('')}</div>` : '<p class="lx-note">all numbers are in the buckets</p>';
    const bk = s.buckets ? `<div class="lx-bk" style="--m:10">${s.buckets.map((b, d)=> `<div class="lx-bc${s.cur===d ? ' on' : ''}"><span>${d}</span>${b.map(z=> `<b class="${z.id===s.hot ? 'new' : ''}" data-k="${z.id}">${dig(z.v)}</b>`).join('')}</div>`).join('')}</div>` : '';
    return `<div class="lx-wrap"><p class="lx-note">digit being sorted: <b>${s.place===1 ? 'ones' : s.place===10 ? 'tens' : s.place===100 ? 'hundreds' : 'none left'}</b></p>${row}${bk}</div>`;
  },
  gen:n=> ({nums: dsRange(n).map(i=> (i*389) % 1000)}),
  count:I=>{ const mx = Math.max(...I.nums); let p = 1, d = 0; while(p <= mx){ d++; p *= 10; } return d ? {write:2*d*I.nums.length, read:10*d} : {}; },
});

/* ---------------- Bucket sort ---------------- */
alDef({ id:'bucket-sort', group:'Sorting', title:'Bucket sort',
  blurb:'Split the range into equal buckets, drop each value into its bucket in order, then read the buckets out one after another.',
  time:'O(n + k) on spread-out values', space:'O(n + k)', ops:'Comparisons', opk:'cmp',
  cost:'Dropping is one step per value. If the values are spread evenly, each of the k buckets holds about n/k values and sorting inside them is cheap, so the whole sort is about O(n + k). If every value lands in one bucket, that bucket is sorted by insertion: O(n²).',
  inputs:[{k:'nums', label:'Values from 0 to 99', type:'ints', def:'42, 32, 33, 52, 37, 47, 51, 5, 88, 71', min:1, max:12, lo:0, hi:99}],
  rand:()=>({nums: alRint(8 + Math.floor(Math.random()*4), 0, 99).join(', ')}),
  src:`
def bucket_sort(nums):
    buckets = [[] for _ in range(5)]   #@init
    for x in nums:
        b = buckets[x // 20]           #@drop
        i = len(b)
        b.append(x)
        while i > 0 and b[i - 1] > x:  #@cmp
            b[i] = b[i - 1]            #@shift
            i -= 1
        b[i] = x                       #@place
    out = []
    for b in buckets:                  #@collect
        out.extend(b)
    return out                         #@ret

print(bucket_sort([42, 32, 33, 52, 37, 47, 51, 5, 88, 71]))   #@call`,
  call: I=> `print(bucket_sort(${pyList(I.nums)}))`,
  java:`
import java.util.*;

public class Main {
    static List<Integer> bucketSort(int[] nums) {
        List<List<Integer>> buckets = new ArrayList<>();    //@init
        for (int k = 0; k < 5; k++) buckets.add(new ArrayList<>());
        for (int x : nums) {
            List<Integer> b = buckets.get(x / 20);          //@drop
            int i = b.size();
            b.add(x);
            while (i > 0 && b.get(i - 1) > x) {             //@cmp
                b.set(i, b.get(i - 1));                     //@shift
                i--;
            }
            b.set(i, x);                                    //@place
        }
        List<Integer> out = new ArrayList<>();
        for (List<Integer> b : buckets) {                   //@collect
            out.addAll(b);
        }
        return out;                                         //@ret
    }

    public static void main(String[] args) {
        System.out.println(bucketSort(new int[]{42, 32, 33, 52, 37, 47, 51, 5, 88, 71}));   //@call
    }
}`,
  jcall: I=> `System.out.println(bucketSort(${jArr(I.nums)}));`,
  pseudo:`
function bucket_sort(nums)
    5 empty buckets: 0–19, 20–39, 40–59, 60–79, 80–99   #@init
    for each x in nums
        b ← bucket x div 20                  #@drop
        insert x into b, keeping b in order: #@cmp
            move bigger values up one        #@shift
            put x in the gap                 #@place
    out ← buckets 0 to 4, joined             #@collect
    return out                               #@ret

print bucket_sort(nums)                      #@call`,
  trace(I, T){
    const a = I.nums.map((v, i)=> ({v, id:'u' + i})), B = Array.from({length:5}, ()=> []), out = []; let k = null, cur = null, hot = null;
    const V = (x={})=> Object.assign({rest:a.slice(k==null ? 0 : k + 1).map(z=> Object.assign({}, z)), B:B.map(b=> b.map(z=> Object.assign({}, z))), out:out.map(z=> Object.assign({}, z)), cur, hot}, x);
    const vars = ()=> ({buckets:'[' + B.map(b=> pyList(b.map(z=> z.v))).join(', ') + ']'});
    T.s('init', 'Five buckets, each for a range of 20: 0–19, 20–39, 40–59, 60–79 and 80–99.', vars(), V({rest:a}));
    a.forEach((z, q)=>{
      k = q; const bi = Math.floor(z.v/20), b = B[bi]; cur = bi; hot = z.id;
      b.push(z); let i = b.length - 1; T.op('write');
      T.s('drop', `${z.v} belongs in bucket ${bi} (${bi*20}–${bi*20 + 19}).`, vars(), V());
      for(;;){
        if(i===0){ break; }
        T.op('cmp'); const big = b[i - 1].v > z.v;
        T.s('cmp', big ? `${b[i - 1].v} is bigger than ${z.v}, so ${z.v} goes before it.` : `${b[i - 1].v} is not bigger: ${z.v} stays after it.`, vars(), V());
        if(!big) break;
        [b[i - 1], b[i]] = [b[i], b[i - 1]]; T.op('shift'); i--;
        T.s('shift', `${b[i + 1].v} moves up one place.`, vars(), V());
      }
      T.s('place', `${z.v} sits in its place. Bucket ${bi} is in order: ${b.map(x=> x.v).join(', ')}.`, vars(), V());
    });
    k = a.length; cur = null; hot = null;
    B.forEach((b, bi)=>{ cur = bi; b.forEach(z=> out.push(z)); B[bi] = []; T.op('read');
      T.s('collect', b.length ? `Bucket ${bi} is already in order: add ${b.map(z=> z.v).join(', ')} to the end.` : `Bucket ${bi} is empty.`, {out:pyList(out.map(z=> z.v))}, V()); });
    cur = null;
    T.s('ret', 'Every bucket was in order and the buckets themselves are in order, so the result is sorted.', {out:pyList(out.map(z=> z.v))}, V());
    T.s('call', `print shows <b>${pyList(out.map(z=> z.v))}</b>.`, {}, V());
    return pyList(out.map(z=> z.v));
  },
  view(s){
    const rest = s.rest.length ? `<div class="al-cells" style="--n:${s.rest.length}">${s.rest.map(z=> `<div class="al-cell" data-k="${z.id}"><span class="al-v">${z.v}</span><span class="al-i"></span><span class="al-p"></span></div>`).join('')}</div>` : '';
    const bk = `<div class="lx-bk" style="--m:5">${s.B.map((b, d)=> `<div class="lx-bc${s.cur===d ? ' on' : ''}"><span>${d*20}–${d*20 + 19}</span>${b.map(z=> `<b class="${z.id===s.hot ? 'new' : ''}" data-k="${z.id}">${z.v}</b>`).join('')}</div>`).join('')}</div>`;
    const out = s.out.length ? `<div class="lx-tray"><p class="lx-th">out</p><div class="al-cells" style="--n:${s.out.length}">${s.out.map(z=> `<div class="al-cell done" data-k="${z.id}"><span class="al-v">${z.v}</span><span class="al-i"></span><span class="al-p"></span></div>`).join('')}</div></div>` : '';
    return `<div class="lx-wrap">${rest}${bk}${out}</div>`;
  },
  gen:(n, kind)=> ({nums: kind==='worst' ? dsRange(n).map(i=> 19 - (i % 20)) : kind==='best' ? dsRange(n).map(i=> (i*20) % 100 + Math.floor(i/5) % 20) : dsRange(n).map(i=> (i*37) % 100)}),
  count:I=>{ const B = Array.from({length:5}, ()=> []), c = {cmp:0, shift:0, write:0, read:5};
    I.nums.forEach(x=>{ const b = B[Math.floor(x/20)]; let i = b.length; b.push(x); c.write++; while(i > 0){ c.cmp++; if(b[i - 1] > x){ b[i] = b[i - 1]; c.shift++; i--; } else break; } b[i] = x; });
    const r = {}; Object.entries(c).forEach(([k, v])=>{ if(v) r[k] = v; }); return r; },
});

/* ---------------- Stable and in-place: sorting labelled cards ---------------- */
export const CARD_L = 'abcdefghijkl';
export const cardsPy = a => '[' + a.map((v, i)=> `[${v}, "${CARD_L[i]}"]`).join(', ') + ']';
export const cardsJ = a => '{' + a.map(v=> v).join(', ') + '}';
export function cardSort(stable){ return {
  group:'Sorting', title: stable ? 'Insertion sort on labelled cards' : 'Selection sort on labelled cards',
  blurb: stable ? 'Cards carry a number and a letter. Insertion sort never moves a card past an equal one, so equal numbers keep their letter order.' : 'Cards carry a number and a letter. Selection sort swaps across long distances, so two equal numbers can swap their order.',
  time:'O(n²)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost: stable ? 'Up to n(n − 1)/2 comparisons and shifts: O(n²). It moves cards inside the list itself, so it needs O(1) extra memory (in place), and it is stable.' : 'Always n(n − 1)/2 comparisons: O(n²), but at most n − 1 swaps. It sorts inside the list (in place, O(1) extra memory) but is not stable.',
  inputs:[{k:'nums', label:'Card numbers (each card gets a letter a, b, c… in order)', type:'ints', def:'5, 2, 5, 1, 2', min:1, max:9, lo:0, hi:9}],
  rand:()=>({nums: alRint(5 + Math.floor(Math.random()*3), 1, 4).join(', ')}),
  src: stable ? `
def insertion_sort(cards):
    for i in range(1, len(cards)):     #@loop
        card = cards[i]
        j = i - 1
        while j >= 0 and cards[j][0] > card[0]:   #@cmp
            cards[j + 1] = cards[j]    #@shift
            j -= 1
        cards[j + 1] = card            #@place
    return cards                       #@ret

cards = insertion_sort([[5, "a"], [2, "b"], [5, "c"], [1, "d"], [2, "e"]])   #@call
print([str(n) + s for n, s in cards])` : `
def selection_sort(cards):
    for i in range(len(cards)):        #@loop
        m = i
        for j in range(i + 1, len(cards)):
            if cards[j][0] < cards[m][0]:   #@cmp
                m = j                  #@min
        cards[i], cards[m] = cards[m], cards[i]   #@swap
    return cards                       #@ret

cards = selection_sort([[5, "a"], [2, "b"], [5, "c"], [1, "d"], [2, "e"]])   #@call
print([str(n) + s for n, s in cards])`,
  call: I=> `cards = ${stable ? 'insertion_sort' : 'selection_sort'}(${cardsPy(I.nums)})\nprint([str(n) + s for n, s in cards])`,
  java: `
import java.util.*;

public class Main {
${stable ? `    static void insertionSort(int[] num, char[] tag) {
        for (int i = 1; i < num.length; i++) {          //@loop
            int n = num[i]; char t = tag[i];
            int j = i - 1;
            while (j >= 0 && num[j] > n) {              //@cmp
                num[j + 1] = num[j]; tag[j + 1] = tag[j];   //@shift
                j--;
            }
            num[j + 1] = n; tag[j + 1] = t;             //@place
        }
    }                                                   //@ret` : `    static void selectionSort(int[] num, char[] tag) {
        for (int i = 0; i < num.length; i++) {          //@loop
            int m = i;
            for (int j = i + 1; j < num.length; j++) {
                if (num[j] < num[m]) {                  //@cmp
                    m = j;                              //@min
                }
            }
            int a = num[i]; num[i] = num[m]; num[m] = a;    //@swap
            char b = tag[i]; tag[i] = tag[m]; tag[m] = b;
        }
    }                                                   //@ret`}

    public static void main(String[] args) {
        int[] num = {5, 2, 5, 1, 2};                    //@call
        char[] tag = new char[num.length];
        for (int i = 0; i < num.length; i++) tag[i] = (char) ('a' + i);
        ${stable ? 'insertionSort' : 'selectionSort'}(num, tag);
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < num.length; i++) sb.append(i > 0 ? ", " : "").append("'").append(num[i]).append(tag[i]).append("'");
        System.out.println(sb.append("]"));
    }
}`,
  jcall: I=> `int[] num = ${cardsJ(I.nums)};`,
  pseudo: stable ? `
function insertion_sort(cards)
    for i ← 1 to n − 1                       #@loop
        card ← cards[i], j ← i − 1
        while j ≥ 0 and cards[j].number > card.number   #@cmp
            cards[j + 1] ← cards[j], j ← j − 1   #@shift
        cards[j + 1] ← card                  #@place
    return cards                             #@ret

print insertion_sort(cards)                  #@call` : `
function selection_sort(cards)
    for i ← 0 to n − 1                       #@loop
        m ← i
        for j ← i + 1 to n − 1
            if cards[j].number < cards[m].number   #@cmp
                m ← j                        #@min
        swap cards[i] and cards[m]           #@swap
    return cards                             #@ret

print selection_sort(cards)                  #@call`,
  trace(I, T){
    const c = I.nums.map((v, i)=> ({v, t:CARD_L[i], id:'k' + i})), n = c.length; let hi = {}, ptr = {};
    const lab = z => z.v + z.t;
    const V = (x={})=> Object.assign({c:c.map(z=> Object.assign({}, z)), hi:Object.assign({}, hi), ptr:JSON.parse(JSON.stringify(ptr)), stable}, x);
    const vars = ()=> ({cards:pyStrList(c.map(lab))});
    if(stable){
      for(let i = 1; i < n; i++){
        const card = c[i]; let j = i - 1; hi = {[i]:'cur'}; ptr = {[i]:['card']};
        T.s('loop', `Pick up card ${lab(card)} and slide it left past bigger numbers.`, vars(), V());
        for(;;){
          if(j < 0) break;
          T.op('cmp'); const big = c[j].v > card.v; hi = {[j]: big ? 'best' : (c[j].v===card.v ? 'from' : 'seen'), [j + 1]:'cur'}; ptr = {[j + 1]:['card']};
          T.s('cmp', big ? `${lab(c[j])} has a bigger number: it moves right.` : c[j].v===card.v ? `${lab(c[j])} has the same number. Equal is not bigger, so ${lab(card)} stops behind it: their letters keep their order.` : `${lab(c[j])} is smaller: stop here.`, vars(), V());
          if(!big) break;
          c[j + 1] = c[j]; c[j] = card; T.op('shift'); j--;
          hi = {[j + 1]:'cur'}; ptr = {[j + 1]:['card']};
          T.s('shift', `${lab(c[j + 2])} shifts right; ${lab(card)} moves into the gap.`, vars(), V());
        }
        T.s('place', `${lab(card)} is placed. The first ${i + 1} cards are in order.`, vars(), V());
      }
    } else {
      for(let i = 0; i < n; i++){
        let m = i; hi = {[i]:'cur'}; ptr = {[i]:['i', 'min']};
        T.s('loop', `Find the smallest number from position ${i} on, and swap it to position ${i}.`, vars(), V());
        for(let j = i + 1; j < n; j++){
          T.op('cmp'); const less = c[j].v < c[m].v; hi = {[i]:'cur', [m]:'best', [j]:'from'}; ptr = {[i]:['i'], [j]:['j']}; (ptr[m] = ptr[m] || []).push('min');
          T.s('cmp', less ? `${lab(c[j])} is smaller than ${lab(c[m])}.` : `${lab(c[j])} is not smaller than ${lab(c[m])}.`, vars(), V());
          if(less){ m = j; hi = {[i]:'cur', [m]:'best'}; ptr = {[i]:['i'], [m]:['min']}; T.s('min', `${lab(c[m])} is the smallest so far.`, vars(), V()); }
        }
        const jumped = m > i ? c.slice(i + 1, m).filter(z=> z.v===c[i].v).map(lab) : [];
        [c[i], c[m]] = [c[m], c[i]]; if(m!==i) T.op('swap'); hi = {[i]:'done', [m]: m!==i ? 'best' : 'done'}; ptr = {};
        T.s('swap', m===i ? `${lab(c[i])} is already in place.` : `Swap ${lab(c[i])} into position ${i}. ${lab(c[m])} jumps to position ${m}${jumped.length ? `, right over ${jumped.join(' and ')}: equal numbers have just changed order` : ''}.`, vars(), V());
      }
    }
    hi = {}; ptr = {};
    /* is the result stable? equal numbers should keep their letter order */
    const ok = c.every((z, k)=> !k || c[k - 1].v!==z.v || c[k - 1].t < z.t);
    const res = pyStrList(c.map(lab));
    T.s('ret', ok ? 'Sorted. Every pair of equal numbers kept its letter order: this run was stable.' : 'Sorted, but look at the letters: some equal numbers came out in a different order than they went in. Selection sort is not stable.', vars(), V({end:1, ok}));
    T.s('call', `print shows <b>${esc(res)}</b>.`, vars(), V({end:1, ok}));
    return res;
  },
  view(s){
    const cls = Object.assign({}, s.hi), groups = {};
    if(s.end) s.c.forEach((z, k)=>{ const same = s.c.filter(q=> q.v===z.v); if(same.length > 1){ const inOrder = same.every((q, i)=> !i || same[i - 1].t < q.t); cls[k] = inOrder ? 'found' : 'bad'; } });
    return `<div class="lx-wrap">${alCells(s.c.map(z=> z.v + z.t), {cls, ptr:s.ptr, keys:s.c.map(z=> z.id), label:'Cards'})}<p class="lx-note">extra memory used: <b>none</b>, the cards move inside the list${s.end ? ` · equal numbers ${s.ok ? 'kept' : '<b>lost</b>'} their letter order` : ''}</p></div>`;
  },
  gen:(n, kind)=> ({nums: kind==='best' ? dsRange(n).map(i=> i % 10) : kind==='worst' ? dsRange(n).map(i=> 9 - (i % 10)) : dsRange(n).map(i=> (i*7) % 10)}),
  count:I=>{ const a = [...I.nums], n = a.length; const c = {cmp:0};
    if(stable){ c.shift = 0; for(let i = 1; i < n; i++){ const x = a[i]; let j = i - 1; while(j >= 0){ c.cmp++; if(a[j] > x){ a[j + 1] = a[j]; c.shift++; j--; } else break; } a[j + 1] = x; } }
    else { c.swap = 0; for(let i = 0; i < n; i++){ let m = i; for(let j = i + 1; j < n; j++){ c.cmp++; if(a[j] < a[m]) m = j; } if(m!==i){ [a[i], a[m]] = [a[m], a[i]]; c.swap++; } } }
    const r = {}; Object.entries(c).forEach(([k, v])=>{ if(v) r[k] = v; }); return r; },
}; }
alDef(Object.assign(cardSort(false), {id:'cards-selection'}));
alDef(Object.assign(cardSort(true), {id:'cards-insertion'}));
