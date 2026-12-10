/* 26-dsa-code.js: Java, pseudocode, input generators and operation counters for the twelve simulations in 21-algo.js.
   Every simulation has three versions of its code that share line tags, so the highlighted line follows the step in
   whichever language is open. tests/e2e/check_dsa.cjs compiles and runs the Java and the Python for real and checks
   both print what the simulation says. count(I) re-runs the algorithm with counters only, for inputs far bigger than
   the picture can show; the same test checks it agrees with the step-by-step trace. */
import { alExtend, alGraph } from './21-algo.js';
export const jArr = a => 'new int[]{' + a.join(', ') + '}';
export const jStr = s => '"' + s + '"';
export const dsRand = (n, lo, hi)=> Array.from({length:n}, ()=> lo + Math.floor(Math.random()*(hi - lo + 1)));
export const dsShuffle = a => { for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random()*(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const dsRange = n => Array.from({length:n}, (_, i)=> i);

alExtend('array-max', {
  java:`
public class Main {
    static int largest(int[] nums) {
        int best = nums[0];                        //@init
        for (int i = 1; i < nums.length; i++) {    //@loop
            if (nums[i] > best) {                  //@cmp
                best = nums[i];                    //@set
            }
        }
        return best;                               //@ret
    }

    public static void main(String[] args) {
        System.out.println(largest(new int[]{4, 9, 2, 11, 7, 3}));  //@call
    }
}`,
  jcall: I=> `System.out.println(largest(${jArr(I.nums)}));`,
  pseudo:`
function largest(nums)
    best ← nums[0]                        #@init
    for i ← 1 to length(nums) − 1         #@loop
        if nums[i] > best                 #@cmp
            best ← nums[i]                #@set
    return best                           #@ret

print largest(nums)                       #@call`,
  gen:(n, kind)=> ({nums: kind==='best' ? dsRange(n).reverse() : kind==='worst' ? dsRange(n) : dsRand(n, 0, 999)}),
  count:I=> ({cmp: I.nums.length - 1}),
});

alExtend('two-sum', {
  java:`
import java.util.*;

public class Main {
    static int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();   //@init
        for (int i = 0; i < nums.length; i++) {         //@loop
            int need = target - nums[i];                //@need
            if (seen.containsKey(need)) {               //@look
                return new int[]{seen.get(need), i};    //@found
            }
            seen.put(nums[i], i);                       //@store
        }
        return null;                                    //@none
    }

    public static void main(String[] args) {
        int[] r = twoSum(new int[]{3, 8, 4, 6, 11}, 10);  //@call
        System.out.println(r == null ? "None" : Arrays.toString(r));
    }
}`,
  jcall: I=> `int[] r = twoSum(${jArr(I.nums)}, ${I.target});`,
  pseudo:`
function two_sum(nums, target)
    seen ← empty map from number to index    #@init
    for i ← 0 to length(nums) − 1            #@loop
        need ← target − nums[i]              #@need
        if need is a key of seen             #@look
            return [seen[need], i]           #@found
        seen[nums[i]] ← i                    #@store
    return nothing                           #@none

print two_sum(nums, target)                  #@call`,
  /* worst case: no pair, so every number is looked up and stored */
  gen:(n, kind)=> { const a = dsShuffle(dsRange(n).map(x=> x*2)); return kind==='worst' ? {nums:a, target:-1} : {nums:a, target:a[n - 1] + a[Math.floor(n/2)]}; },
  count:I=> { const seen = new Map(), c = {look:0, put:0};
    for(let i = 0; i < I.nums.length; i++){ c.look++; if(seen.has(I.target - I.nums[i])) return c; seen.set(I.nums[i], i); c.put++; }
    return c; },
});

alExtend('two-pointers', {
  java:`
public class Main {
    static int[] pairSum(int[] nums, int target) {
        int lo = 0, hi = nums.length - 1;       //@init
        while (lo < hi) {                       //@loop
            int s = nums[lo] + nums[hi];        //@sum
            if (s == target) {                  //@eq
                return new int[]{lo, hi};       //@found
            }
            if (s < target) {                   //@lt
                lo++;                           //@up
            } else {
                hi--;                           //@down
            }
        }
        return null;                            //@none
    }

    public static void main(String[] args) {
        int[] r = pairSum(new int[]{1, 3, 4, 6, 8, 11}, 10);  //@call
        System.out.println(r == null ? "None" : "(" + r[0] + ", " + r[1] + ")");
    }
}`,
  jcall: I=> `int[] r = pairSum(${jArr(I.nums)}, ${I.target});`,
  pseudo:`
function pair_sum(nums, target)              (nums is sorted)
    lo ← 0, hi ← length(nums) − 1            #@init
    while lo < hi                            #@loop
        s ← nums[lo] + nums[hi]              #@sum
        if s = target                        #@eq
            return (lo, hi)                  #@found
        if s < target                        #@lt
            lo ← lo + 1                      #@up
        else
            hi ← hi − 1                      #@down
    return nothing                           #@none

print pair_sum(nums, target)                 #@call`,
  gen:(n, kind)=> { const a = dsRange(n).map(x=> x*2); return kind==='worst' ? {nums:a, target:-1} : {nums:a, target:a[Math.floor(Math.random()*n/2)] + a[n - 1 - Math.floor(Math.random()*n/2)]}; },
  count:I=> { const a = I.nums; let lo = 0, hi = a.length - 1, c = 0;
    while(lo < hi){ const s = a[lo] + a[hi]; c++; if(s===I.target) break; if(s < I.target) lo++; else hi--; }
    return {cmp:c}; },
});

alExtend('sliding-window', {
  java:`
public class Main {
    static int bestWindow(int[] nums, int k) {
        int window = 0;
        for (int j = 0; j < k; j++) window += nums[j];    //@init
        int best = window;                                //@best0
        for (int i = k; i < nums.length; i++) {           //@loop
            window += nums[i] - nums[i - k];              //@slide
            best = Math.max(best, window);                //@best
        }
        return best;                                      //@ret
    }

    public static void main(String[] args) {
        System.out.println(bestWindow(new int[]{2, 1, 5, 1, 3, 2, 6, 1}, 3));  //@call
    }
}`,
  jcall: I=> `System.out.println(bestWindow(${jArr(I.nums)}, ${I.k}));`,
  pseudo:`
function best_window(nums, k)
    window ← nums[0] + … + nums[k − 1]       #@init
    best ← window                            #@best0
    for i ← k to length(nums) − 1            #@loop
        window ← window + nums[i] − nums[i − k]   #@slide
        best ← max(best, window)             #@best
    return best                              #@ret

print best_window(nums, k)                   #@call`,
  gen:n=> ({nums: dsRand(n, 0, 99), k: Math.max(1, Math.floor(n/4))}),
  count:I=> ({upd: I.nums.length - I.k}),
});

alExtend('binary-search', {
  java:`
public class Main {
    static int search(int[] nums, int target) {
        int lo = 0, hi = nums.length - 1;       //@init
        while (lo <= hi) {                      //@loop
            int mid = lo + (hi - lo) / 2;       //@mid
            if (nums[mid] == target) {          //@eq
                return mid;                     //@found
            }
            if (nums[mid] < target) {           //@lt
                lo = mid + 1;                   //@right
            } else {
                hi = mid - 1;                   //@left
            }
        }
        return -1;                              //@none
    }

    public static void main(String[] args) {
        System.out.println(search(new int[]{2, 5, 8, 12, 16, 23, 38, 56, 72, 91}, 23));  //@call
    }
}`,
  jcall: I=> `System.out.println(search(${jArr(I.nums)}, ${I.target}));`,
  pseudo:`
function search(nums, target)               (nums is sorted)
    lo ← 0, hi ← length(nums) − 1           #@init
    while lo ≤ hi                           #@loop
        mid ← ⌊(lo + hi) / 2⌋               #@mid
        if nums[mid] = target               #@eq
            return mid                      #@found
        if nums[mid] < target               #@lt
            lo ← mid + 1                    #@right
        else
            hi ← mid − 1                    #@left
    return −1                               #@none

print search(nums, target)                  #@call`,
  gen:(n, kind)=> { const a = dsRange(n).map(x=> x*2); return {nums:a, target: kind==='worst' ? 2*n : a[Math.floor(Math.random()*n)]}; },
  count:I=> { const a = I.nums; let lo = 0, hi = a.length - 1, c = 0;
    while(lo <= hi){ const mid = Math.floor((lo + hi)/2); c++; if(a[mid]===I.target) break; if(a[mid] < I.target) lo = mid + 1; else hi = mid - 1; }
    return {cmp:c}; },
});

alExtend('insertion-sort', {
  java:`
import java.util.*;

public class Main {
    static int[] insertionSort(int[] nums) {
        for (int i = 1; i < nums.length; i++) {     //@loop
            int key = nums[i];                      //@key
            int j = i - 1;                          //@j
            while (j >= 0 && nums[j] > key) {       //@cmp
                nums[j + 1] = nums[j];              //@shift
                j--;                                //@dec
            }
            nums[j + 1] = key;                      //@place
        }
        return nums;                                //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(insertionSort(new int[]{5, 2, 9, 1, 5, 6})));  //@call
    }
}`,
  jcall: I=> `System.out.println(Arrays.toString(insertionSort(${jArr(I.nums)})));`,
  pseudo:`
function insertion_sort(nums)
    for i ← 1 to length(nums) − 1           #@loop
        key ← nums[i]                       #@key
        j ← i − 1                           #@j
        while j ≥ 0 and nums[j] > key       #@cmp
            nums[j + 1] ← nums[j]           #@shift
            j ← j − 1                       #@dec
        nums[j + 1] ← key                   #@place
    return nums                             #@ret

print insertion_sort(nums)                  #@call`,
  gen:(n, kind)=> ({nums: kind==='best' ? dsRange(n) : kind==='worst' ? dsRange(n).reverse() : dsRand(n, 0, 999)}),
  count:I=> { const a = [...I.nums], c = {cmp:0, shift:0};
    for(let i = 1; i < a.length; i++){ const key = a[i]; let j = i - 1;
      for(;;){ if(j >= 0) c.cmp++; if(!(j >= 0 && a[j] > key)) break; a[j + 1] = a[j]; c.shift++; j--; }
      a[j + 1] = key; }
    return c; },
});

alExtend('recursion', {
  java:`
public class Main {
    static int fib(int n) {
        if (n < 2) {                            //@base
            return n;                           //@baseret
        }
        return fib(n - 1) + fib(n - 2);         //@rec
    }

    public static void main(String[] args) {
        System.out.println(fib(5));             //@call
    }
}`,
  jcall: I=> `System.out.println(fib(${I.n}));`,
  pseudo:`
function fib(n)
    if n < 2                                #@base
        return n                            #@baseret
    return fib(n − 1) + fib(n − 2)          #@rec

print fib(n)                                #@call`,
  /* the plain version makes about 1.6^n calls, so counting is capped at n = 25 and the tables say so */
  maxN:25,
  gen:n=> ({n}),
  count:I=> { let calls = 0; (function f(k){ calls++; if(k >= 2){ f(k - 1); f(k - 2); } })(I.n); return {call:calls, depth:I.n}; },
});

alExtend('linked-list', {
  java:`
import java.util.*;

public class Main {
    static class Node {
        int val; Node next;
        Node(int val, Node next) { this.val = val; this.next = next; }
    }

    static Node reverse(Node head) {
        Node prev = null;                       //@init
        Node cur = head;                        //@cur
        while (cur != null) {                   //@loop
            Node nxt = cur.next;                //@nxt
            cur.next = prev;                    //@flip
            prev = cur;                         //@prev
            cur = nxt;                          //@adv
        }
        return prev;                            //@ret
    }

    public static void main(String[] args) {
        int[] vals = {1, 2, 3, 4};              //@call
        Node head = null;
        for (int i = vals.length - 1; i >= 0; i--) head = new Node(vals[i], head);
        List<Integer> out = new ArrayList<>();
        for (Node n = reverse(head); n != null; n = n.next) out.add(n.val);
        System.out.println(out);
    }
}`,
  jcall: I=> `int[] vals = {${I.vals.join(', ')}};`,
  pseudo:`
function reverse(head)
    prev ← nothing                          #@init
    cur ← head                              #@cur
    while cur is not nothing                #@loop
        nxt ← cur.next                      #@nxt
        cur.next ← prev                     #@flip
        prev ← cur                          #@prev
        cur ← nxt                           #@adv
    return prev                             #@ret

print the values of reverse(build(vals))    #@call`,
  gen:n=> ({vals: dsRand(n, 0, 99)}),
  count:I=> ({flip: I.vals.length}),
});

alExtend('tree', {
  java:`
import java.util.*;

public class Main {
    static class Node {
        int val; Node left, right;
        Node(int val) { this.val = val; }
    }

    static Node insert(Node root, int val) {
        if (root == null) return new Node(val);
        if (val < root.val) root.left = insert(root.left, val);
        else root.right = insert(root.right, val);
        return root;
    }

    static void inorder(Node node, List<Integer> out) {
        if (node == null) {                     //@base
            return;                             //@baseret
        }
        inorder(node.left, out);                //@left
        out.add(node.val);                      //@visit
        inorder(node.right, out);               //@right
    }

    public static void main(String[] args) {
        int[] vals = {8, 3, 10, 1, 6, 14, 4};   //@call
        Node root = null;
        for (int v : vals) root = insert(root, v);
        List<Integer> out = new ArrayList<>();
        inorder(root, out);
        System.out.println(out);
    }
}`,
  jcall: I=> `int[] vals = {${I.vals.join(', ')}};`,
  pseudo:`
function inorder(node, out)
    if node is nothing                      #@base
        return                              #@baseret
    inorder(node.left, out)                 #@left
    append node.val to out                  #@visit
    inorder(node.right, out)                #@right

build a search tree from vals, then inorder(root, out)   #@call`,
  gen:(n, kind)=> ({vals: kind==='worst' ? dsRange(n) : dsShuffle(dsRange(n))}),
  /* inserts without bstBuild's recursive layout pass, so a 10,000-value chain (sorted input) cannot overflow the stack */
  count:I=> { const v = [], l = [], r = []; let h = 0;
    I.vals.forEach((x, id)=>{ v.push(x); l.push(-1); r.push(-1); let c = 0, d = 1;
      if(id) for(;;){ d++; const side = x < v[c] ? l : r; if(side[c] < 0){ side[c] = id; break; } c = side[c]; }
      if(d > h) h = d; });
    return {visit:I.vals.length, depth:h}; },
});

alExtend('graph-bfs', {
  java:`
import java.util.*;

public class Main {
    static Map<String, Integer> bfs(Map<String, List<String>> graph, String start) {
        Map<String, Integer> dist = new HashMap<>();
        dist.put(start, 0);                                //@init
        Deque<String> queue = new ArrayDeque<>(List.of(start));   //@q
        while (!queue.isEmpty()) {                         //@loop
            String node = queue.poll();                    //@pop
            for (String nb : graph.get(node)) {            //@nb
                if (!dist.containsKey(nb)) {               //@check
                    dist.put(nb, dist.get(node) + 1);      //@set
                    queue.add(nb);                         //@push
                }
            }
        }
        return dist;                                       //@ret
    }

    public static void main(String[] args) {
        String[][] edges = {{"A", "B"}, {"A", "C"}, {"B", "D"}, {"C", "D"}, {"C", "E"}, {"D", "F"}, {"E", "F"}}; String start = "A";   //@call
        Map<String, List<String>> graph = new HashMap<>();
        for (String[] e : edges) {
            graph.computeIfAbsent(e[0], x -> new ArrayList<>()).add(e[1]);
            graph.computeIfAbsent(e[1], x -> new ArrayList<>()).add(e[0]);
        }
        StringBuilder sb = new StringBuilder("[");
        for (Map.Entry<String, Integer> d : new TreeMap<>(bfs(graph, start)).entrySet()) {
            if (sb.length() > 1) sb.append(", ");
            sb.append("('").append(d.getKey()).append("', ").append(d.getValue()).append(")");
        }
        System.out.println(sb.append("]"));
    }
}`,
  jcall: I=> `String[][] edges = {${I.edges.map(([a, b])=> `{"${a}", "${b}"}`).join(', ')}}; String start = "${I.start}";`,
  pseudo:`
function bfs(graph, start)
    dist ← {start: 0}                       #@init
    queue ← [start]                         #@q
    while queue is not empty                #@loop
        node ← take from the front of queue #@pop
        for each neighbour nb of node       #@nb
            if nb has no distance yet       #@check
                dist[nb] ← dist[node] + 1   #@set
                add nb to the back of queue #@push
    return dist                             #@ret

print bfs(graph, start), sorted            #@call`,
  gen:n=> { const nm = i=> i ? 'N' + i : 'A', es = []; for(let i = 1; i < n; i++) es.push([nm(Math.floor(Math.random()*i)), nm(i)]);
    for(let k = 0; k < n; k++){ const a = Math.floor(Math.random()*n), b = Math.floor(Math.random()*n); if(a!==b) es.push([nm(a), nm(b)]); }
    return {edges:es, start:'A'}; },
  count:I=> { const adj = alGraph(I.edges), d = new Set([I.start]), q = [I.start], c = {push:1, pop:0, edge:0};
    while(q.length){ const x = q.shift(); c.pop++; for(const y of adj.get(x) || []){ c.edge++; if(!d.has(y)){ d.add(y); q.push(y); c.push++; } } }
    return c; },
});

alExtend('dp-coins', {
  java:`
public class Main {
    static int minCoins(int[] coins, int amount) {
        int INF = amount + 1;                                  //@init
        int[] dp = new int[amount + 1];
        java.util.Arrays.fill(dp, 1, amount + 1, INF);         //@table
        for (int a = 1; a <= amount; a++) {                    //@loop
            for (int c : coins) {                              //@coin
                if (c <= a && dp[a - c] + 1 < dp[a]) {         //@cmp
                    dp[a] = dp[a - c] + 1;                     //@set
                }
            }
        }
        return dp[amount] <= amount ? dp[amount] : -1;         //@ret
    }

    public static void main(String[] args) {
        System.out.println(minCoins(new int[]{1, 3, 4}, 6));  //@call
    }
}`,
  jcall: I=> `System.out.println(minCoins(${jArr(I.coins)}, ${I.amount}));`,
  pseudo:`
function min_coins(coins, amount)
    INF ← amount + 1                        #@init
    dp ← [0, INF, INF, …, INF]              #@table
    for a ← 1 to amount                     #@loop
        for each coin c                     #@coin
            if c ≤ a and dp[a − c] + 1 < dp[a]   #@cmp
                dp[a] ← dp[a − c] + 1       #@set
    return dp[amount] if it is not INF, else −1   #@ret

print min_coins(coins, amount)              #@call`,
  gen:n=> ({coins:[1, 5, 7], amount:n}),
  count:I=> { const A = I.amount, INF = A + 1, dp = [0, ...Array(A).fill(INF)], c = {cmp:0, dp:0};
    for(let a = 1; a <= A; a++) for(const x of I.coins){ c.cmp++; if(x <= a && dp[a - x] + 1 < dp[a]){ dp[a] = dp[a - x] + 1; c.dp++; } }
    return c; },
});

alExtend('stack', {
  java:`
import java.util.*;

public class Main {
    static boolean balanced(String text) {
        Map<Character, Character> pairs = Map.of(')', '(', ']', '[', '}', '{');   //@init
        Deque<Character> stack = new ArrayDeque<>();                              //@stack
        for (char ch : text.toCharArray()) {                                      //@loop
            if ("([{".indexOf(ch) >= 0) {                                         //@open
                stack.push(ch);                                                   //@push
            } else if (pairs.containsKey(ch)) {                                   //@close
                if (stack.isEmpty() || stack.pop() != pairs.get(ch)) {            //@pop
                    return false;                                                 //@bad
                }
            }
        }
        return stack.isEmpty();                                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(balanced("{[()()]}") ? "True" : "False");  //@call
    }
}`,
  jcall: I=> `System.out.println(balanced(${jStr(I.text)}) ? "True" : "False");`,
  pseudo:`
function balanced(text)
    pairs ← { ")": "(", "]": "[", "}": "{" }    #@init
    stack ← empty stack                         #@stack
    for each character ch of text               #@loop
        if ch opens a bracket                   #@open
            push ch                             #@push
        else if ch closes a bracket             #@close
            if stack is empty or pop() ≠ pairs[ch]   #@pop
                return false                    #@bad
    return stack is empty                       #@ret

print balanced(text)                            #@call`,
  gen:n=> { let s = ''; while(s.length < n){ const p = ['()','[]','{}'][Math.floor(Math.random()*3)]; s = Math.random() < .5 ? p[0] + s + p[1] : s + p; } return {text:s}; },
  count:I=> { const pairs = {')':'(', ']':'[', '}':'{'}, st = [], c = {push:0, pop:0};
    for(const ch of I.text){ if('([{'.includes(ch)){ st.push(ch); c.push++; continue; } if(!(ch in pairs)) continue; if(!st.length) return c; const t = st.pop(); c.pop++; if(t!==pairs[ch]) return c; }
    return c; },
});
