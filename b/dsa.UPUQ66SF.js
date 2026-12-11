import {
  ALGOS,
  AL_EV,
  AL_GAUGE,
  AL_OPS,
  BO_CLASSES,
  BO_COUNTED,
  BO_FOOT,
  BO_H,
  BO_MAXL,
  BO_NS,
  BO_RATE,
  BO_W,
  BO_Z,
  DSA_CURRICULUM,
  DSP_RACES,
  DS_CHAPTER,
  DS_CH_OLD,
  DS_EXT,
  DS_GUIDE,
  DS_HERO_A,
  DS_HERO_T,
  DS_LABS,
  DS_LANGS,
  DS_LES,
  DS_ORDER,
  DS_SIM_LESSON,
  DS_SIZES,
  SR_KINDS,
  SR_SORTS,
  SR_WORK,
  alCode,
  alDef,
  alExtend,
  alFind,
  alGraph,
  alJava,
  alOpen,
  alParse,
  alPrep,
  alProgram,
  alRint,
  alSortedUniq,
  alTrace,
  boSup,
  boTime,
  boTower,
  boVal,
  bstBuild,
  ds,
  dsCap,
  dsCentre,
  dsCh,
  dsCodeLines,
  dsDwell,
  dsFocus,
  dsGo,
  dsGrowth,
  dsGuessPick,
  dsGuide,
  dsHero,
  dsHeroDraw,
  dsHeroHtml,
  dsHeroStart,
  dsHeroSteps,
  dsHeroStop,
  dsHeroTick,
  dsIndex,
  dsInputSay,
  dsLessonCount,
  dsModOf,
  dsMoveName,
  dsNav,
  dsNextLesson,
  dsNow,
  dsNowNaive,
  dsOpen,
  dsP2,
  dsPlayer,
  dsProgressSay,
  dsQuiz,
  dsRenderLesson,
  dsSave,
  dsShow,
  dsSimList,
  dsStarted,
  dsStatus,
  dsStop,
  dsTabs,
  dsTagLine,
  dsTest,
  dsTopicRows,
  dsTryNext,
  dsTryPredict,
  dsWhyFor,
  dsWireIndex,
  dsp,
  dspInput,
  dspOpen,
  dspRace,
  dspRender,
  dspRun,
  dspShow,
  dspSmall,
  fibTree,
  pyDict,
  pyList,
  pyStrList,
  renderDsa,
  sr,
  srDraw,
  srGap,
  srInput,
  srRender,
  srStop,
  srSync,
  srTick,
  srWork
} from "./c.BAG3E5WF.js";
import {
  DSA_LESSONS
} from "./c.HHNZQBYY.js";
import {
  alAdd,
  alCells,
  alPtr,
  alTreeSvg,
  scChip,
  scFly,
  scHeap
} from "./c.RWPEW3MO.js";

// src/js/26-dsa-code.js
var jArr = (a) => "new int[]{" + a.join(", ") + "}";
var jStr = (s) => '"' + s + '"';
var dsRand = (n, lo, hi) => Array.from({ length: n }, () => lo + Math.floor(Math.random() * (hi - lo + 1)));
var dsShuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
var dsRange = (n) => Array.from({ length: n }, (_, i) => i);
alExtend("array-max", {
  java: `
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
  jcall: (I) => `System.out.println(largest(${jArr(I.nums)}));`,
  pseudo: `
function largest(nums)
    best ← nums[0]                        #@init
    for i ← 1 to length(nums) − 1         #@loop
        if nums[i] > best                 #@cmp
            best ← nums[i]                #@set
    return best                           #@ret

print largest(nums)                       #@call`,
  gen: (n, kind) => ({ nums: kind === "best" ? dsRange(n).reverse() : kind === "worst" ? dsRange(n) : dsRand(n, 0, 999) }),
  count: (I) => ({ cmp: I.nums.length - 1 })
});
alExtend("two-sum", {
  java: `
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
  jcall: (I) => `int[] r = twoSum(${jArr(I.nums)}, ${I.target});`,
  pseudo: `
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
  gen: (n, kind) => {
    const a = dsShuffle(dsRange(n).map((x) => x * 2));
    return kind === "worst" ? { nums: a, target: -1 } : { nums: a, target: a[n - 1] + a[Math.floor(n / 2)] };
  },
  count: (I) => {
    const seen = /* @__PURE__ */ new Map(), c = { look: 0, put: 0 };
    for (let i = 0; i < I.nums.length; i++) {
      c.look++;
      if (seen.has(I.target - I.nums[i])) return c;
      seen.set(I.nums[i], i);
      c.put++;
    }
    return c;
  }
});
alExtend("two-pointers", {
  java: `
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
  jcall: (I) => `int[] r = pairSum(${jArr(I.nums)}, ${I.target});`,
  pseudo: `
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
  gen: (n, kind) => {
    const a = dsRange(n).map((x) => x * 2);
    return kind === "worst" ? { nums: a, target: -1 } : { nums: a, target: a[Math.floor(Math.random() * n / 2)] + a[n - 1 - Math.floor(Math.random() * n / 2)] };
  },
  count: (I) => {
    const a = I.nums;
    let lo = 0, hi = a.length - 1, c = 0;
    while (lo < hi) {
      const s = a[lo] + a[hi];
      c++;
      if (s === I.target) break;
      if (s < I.target) lo++;
      else hi--;
    }
    return { cmp: c };
  }
});
alExtend("sliding-window", {
  java: `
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
  jcall: (I) => `System.out.println(bestWindow(${jArr(I.nums)}, ${I.k}));`,
  pseudo: `
function best_window(nums, k)
    window ← nums[0] + … + nums[k − 1]       #@init
    best ← window                            #@best0
    for i ← k to length(nums) − 1            #@loop
        window ← window + nums[i] − nums[i − k]   #@slide
        best ← max(best, window)             #@best
    return best                              #@ret

print best_window(nums, k)                   #@call`,
  gen: (n) => ({ nums: dsRand(n, 0, 99), k: Math.max(1, Math.floor(n / 4)) }),
  count: (I) => ({ upd: I.nums.length - I.k })
});
alExtend("binary-search", {
  java: `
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
  jcall: (I) => `System.out.println(search(${jArr(I.nums)}, ${I.target}));`,
  pseudo: `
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
  gen: (n, kind) => {
    const a = dsRange(n).map((x) => x * 2);
    return { nums: a, target: kind === "worst" ? 2 * n : a[Math.floor(Math.random() * n)] };
  },
  count: (I) => {
    const a = I.nums;
    let lo = 0, hi = a.length - 1, c = 0;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      c++;
      if (a[mid] === I.target) break;
      if (a[mid] < I.target) lo = mid + 1;
      else hi = mid - 1;
    }
    return { cmp: c };
  }
});
alExtend("insertion-sort", {
  java: `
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
  jcall: (I) => `System.out.println(Arrays.toString(insertionSort(${jArr(I.nums)})));`,
  pseudo: `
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
  gen: (n, kind) => ({ nums: kind === "best" ? dsRange(n) : kind === "worst" ? dsRange(n).reverse() : dsRand(n, 0, 999) }),
  count: (I) => {
    const a = [...I.nums], c = { cmp: 0, shift: 0 };
    for (let i = 1; i < a.length; i++) {
      const key = a[i];
      let j = i - 1;
      for (; ; ) {
        if (j >= 0) c.cmp++;
        if (!(j >= 0 && a[j] > key)) break;
        a[j + 1] = a[j];
        c.shift++;
        j--;
      }
      a[j + 1] = key;
    }
    return c;
  }
});
alExtend("recursion", {
  java: `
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
  jcall: (I) => `System.out.println(fib(${I.n}));`,
  pseudo: `
function fib(n)
    if n < 2                                #@base
        return n                            #@baseret
    return fib(n − 1) + fib(n − 2)          #@rec

print fib(n)                                #@call`,
  /* the plain version makes about 1.6^n calls, so counting is capped at n = 25 and the tables say so */
  maxN: 25,
  gen: (n) => ({ n }),
  count: (I) => {
    let calls = 0;
    (function f(k) {
      calls++;
      if (k >= 2) {
        f(k - 1);
        f(k - 2);
      }
    })(I.n);
    return { call: calls, depth: I.n };
  }
});
alExtend("linked-list", {
  java: `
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
  jcall: (I) => `int[] vals = {${I.vals.join(", ")}};`,
  pseudo: `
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
  gen: (n) => ({ vals: dsRand(n, 0, 99) }),
  count: (I) => ({ flip: I.vals.length })
});
alExtend("tree", {
  java: `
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
  jcall: (I) => `int[] vals = {${I.vals.join(", ")}};`,
  pseudo: `
function inorder(node, out)
    if node is nothing                      #@base
        return                              #@baseret
    inorder(node.left, out)                 #@left
    append node.val to out                  #@visit
    inorder(node.right, out)                #@right

build a search tree from vals, then inorder(root, out)   #@call`,
  gen: (n, kind) => ({ vals: kind === "worst" ? dsRange(n) : dsShuffle(dsRange(n)) }),
  /* inserts without bstBuild's recursive layout pass, so a 10,000-value chain (sorted input) cannot overflow the stack */
  count: (I) => {
    const v = [], l = [], r = [];
    let h = 0;
    I.vals.forEach((x, id) => {
      v.push(x);
      l.push(-1);
      r.push(-1);
      let c = 0, d = 1;
      if (id) for (; ; ) {
        d++;
        const side = x < v[c] ? l : r;
        if (side[c] < 0) {
          side[c] = id;
          break;
        }
        c = side[c];
      }
      if (d > h) h = d;
    });
    return { visit: I.vals.length, depth: h };
  }
});
alExtend("graph-bfs", {
  java: `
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
  jcall: (I) => `String[][] edges = {${I.edges.map(([a, b]) => `{"${a}", "${b}"}`).join(", ")}}; String start = "${I.start}";`,
  pseudo: `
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
  gen: (n) => {
    const nm = (i) => i ? "N" + i : "A", es = [];
    for (let i = 1; i < n; i++) es.push([nm(Math.floor(Math.random() * i)), nm(i)]);
    for (let k = 0; k < n; k++) {
      const a = Math.floor(Math.random() * n), b = Math.floor(Math.random() * n);
      if (a !== b) es.push([nm(a), nm(b)]);
    }
    return { edges: es, start: "A" };
  },
  count: (I) => {
    const adj = alGraph(I.edges), d = /* @__PURE__ */ new Set([I.start]), q = [I.start], c = { push: 1, pop: 0, edge: 0 };
    while (q.length) {
      const x = q.shift();
      c.pop++;
      for (const y of adj.get(x) || []) {
        c.edge++;
        if (!d.has(y)) {
          d.add(y);
          q.push(y);
          c.push++;
        }
      }
    }
    return c;
  }
});
alExtend("dp-coins", {
  java: `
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
  jcall: (I) => `System.out.println(minCoins(${jArr(I.coins)}, ${I.amount}));`,
  pseudo: `
function min_coins(coins, amount)
    INF ← amount + 1                        #@init
    dp ← [0, INF, INF, …, INF]              #@table
    for a ← 1 to amount                     #@loop
        for each coin c                     #@coin
            if c ≤ a and dp[a − c] + 1 < dp[a]   #@cmp
                dp[a] ← dp[a − c] + 1       #@set
    return dp[amount] if it is not INF, else −1   #@ret

print min_coins(coins, amount)              #@call`,
  gen: (n) => ({ coins: [1, 5, 7], amount: n }),
  count: (I) => {
    const A = I.amount, INF = A + 1, dp = [0, ...Array(A).fill(INF)], c = { cmp: 0, dp: 0 };
    for (let a = 1; a <= A; a++) for (const x of I.coins) {
      c.cmp++;
      if (x <= a && dp[a - x] + 1 < dp[a]) {
        dp[a] = dp[a - x] + 1;
        c.dp++;
      }
    }
    return c;
  }
});
alExtend("stack", {
  java: `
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
  jcall: (I) => `System.out.println(balanced(${jStr(I.text)}) ? "True" : "False");`,
  pseudo: `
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
  gen: (n) => {
    let s = "";
    while (s.length < n) {
      const p = ["()", "[]", "{}"][Math.floor(Math.random() * 3)];
      s = Math.random() < 0.5 ? p[0] + s + p[1] : s + p;
    }
    return { text: s };
  },
  count: (I) => {
    const pairs = { ")": "(", "]": "[", "}": "{" }, st = [], c = { push: 0, pop: 0 };
    for (const ch of I.text) {
      if ("([{".includes(ch)) {
        st.push(ch);
        c.push++;
        continue;
      }
      if (!(ch in pairs)) continue;
      if (!st.length) return c;
      const t = st.pop();
      c.pop++;
      if (t !== pairs[ch]) return c;
    }
    return c;
  }
});

// src/js/26a-dsa-sims.js
import { esc } from "lr-shell";
function alBars(a, o = {}) {
  const cls = o.cls || {}, ptr = o.ptr || {}, ids = o.ids || a.map((_, i) => i);
  const max = Math.max(1, ...a.map((x) => Math.abs(x)));
  return `<div class="al-bars${a.length > 12 ? " tight" : ""}" style="--n:${a.length}" role="img" aria-label="${esc(o.label || "List: " + a.join(", "))}">` + a.map((v, i) => `<div class="al-bar ${cls[i] || ""}" data-k="${ids[i]}"><span class="al-bv">${esc(String(v))}</span><i style="height:${10 + Math.round(90 * Math.abs(v) / max)}%"></i><span class="al-i">${i}</span><span class="al-p">${(ptr[i] || []).map((p) => `<i>${esc(p)}</i>`).join("")}</span></div>`).join("") + `</div>`;
}
var pyTuple = (a) => "(" + a.join(", ") + ")";
alDef({
  id: "factorial",
  group: "Foundations",
  title: "Recursion: the call stack",
  blurb: "Watch factorial(n) pile frames on the call stack, hit the base case, then multiply on the way back.",
  time: "O(n)",
  space: "O(n)",
  ops: "Calls",
  opk: "call",
  cost: "One call per value from n down to 1, and every call waits on the stack until the one above it returns, so the stack is n frames deep.",
  inputs: [{ k: "n", label: "n", type: "int", def: "5", lo: 1, hi: 10 }],
  rand: () => ({ n: String(3 + Math.floor(Math.random() * 6)) }),
  src: `
def factorial(n):
    if n <= 1:                     #@base
        return 1                   #@baseret
    rest = factorial(n - 1)        #@rec
    return n * rest                #@ret

print(factorial(5))                #@call`,
  call: (I) => `print(factorial(${I.n}))`,
  java: `
public class Main {
    static long factorial(int n) {
        if (n <= 1) {                       //@base
            return 1;                       //@baseret
        }
        long rest = factorial(n - 1);       //@rec
        return n * rest;                    //@ret
    }

    public static void main(String[] args) {
        System.out.println(factorial(5));   //@call
    }
}`,
  jcall: (I) => `System.out.println(factorial(${I.n}));`,
  pseudo: `
function factorial(n)
    if n ≤ 1                       #@base
        return 1                   #@baseret
    rest ← factorial(n − 1)        #@rec
    return n × rest                #@ret

print factorial(n)                 #@call`,
  trace(I, T) {
    const fr = [];
    const V = (x = {}) => Object.assign({ fr: fr.map((f) => Object.assign({}, f)) }, x);
    const vars = () => {
      const f = fr[fr.length - 1];
      return f ? { n: f.n, rest: f.rest == null ? "—" : f.rest, "stack depth": fr.length } : { "stack depth": 0 };
    };
    T.s("call", `Call factorial(${I.n}). A new frame goes on the call stack.`, { "stack depth": 0 }, V());
    function call(n) {
      fr.push({ n, rest: null, st: "run" });
      T.op("call");
      T.g("depth", fr.length);
      T.s("base", `factorial(${n}) starts with its own n = ${n}. Is ${n} ≤ 1? <b>${n <= 1 ? "Yes" : "No"}</b>.`, vars(), V());
      const back = (v) => [{ from: "f" + (fr.length - 1), to: fr.length > 1 ? "f" + (fr.length - 2) : "f-main", text: String(v), cls: "good" }];
      if (n <= 1) {
        fr[fr.length - 1].ret = 1;
        T.s("baseret", "Base case: return <b>1</b>. This frame is done and leaves the stack.", vars(), V({ ret: 1, fly: back(1) }));
        fr.pop();
        return 1;
      }
      fr[fr.length - 1].st = "wait";
      T.s("rec", `factorial(${n}) needs factorial(${n - 1}) first. It pauses here and keeps its n = ${n} on the stack.`, vars(), V());
      const r2 = call(n - 1);
      const f = fr[fr.length - 1];
      f.rest = r2;
      f.st = "run";
      T.s("rec", `factorial(${n - 1}) came back with <b>${r2}</b>. factorial(${n}) wakes up: rest = ${r2}.`, vars(), V({ got: fr.length - 1 }));
      const out = n * r2;
      f.ret = out;
      T.op("mul");
      T.s("ret", `Return ${n} × ${r2} = <b>${out}</b>. Pop this frame.`, vars(), V({ ret: out, fly: back(out) }));
      fr.pop();
      return out;
    }
    const r = call(I.n);
    T.s("call", `The stack is empty again. print shows <b>${r}</b>.`, { "stack depth": 0 }, V({ done: r }));
    return String(r);
  },
  view(v) {
    const fr = v.fr, H = 46, W = 300, n = fr.length, h = Math.max(1, n) * H + 70;
    let s = `<svg class="al-svg ds-stack" viewBox="0 0 ${W + 120} ${h}" role="img" aria-label="Call stack with ${n} frame${n === 1 ? "" : "s"}" style="max-width:${W + 120}px">`;
    s += `<text class="ds-cap" x="10" y="16">call stack (top is running)</text>`;
    s += `<rect class="ds-floor" data-fx="f-main" x="10" y="${h - 22}" width="${W}" height="10" rx="2"/><text class="ds-cap" x="${W + 18}" y="${h - 13}">main</text>`;
    fr.forEach((f, i) => {
      const y = h - 30 - (i + 1) * H, top = i === n - 1;
      s += `<g class="ds-frame ${top ? f.st === "wait" ? "wait" : "top" : "wait"}${f.ret != null ? " ret" : ""}" data-fx="f${i}" transform="translate(10 ${y})">
        <rect class="ds-side" x="6" y="6" width="${W}" height="${H - 8}" rx="8"/><rect class="ds-face" width="${W}" height="${H - 8}" rx="8"/>
        <text class="ds-fn" x="14" y="${(H - 8) / 2 + 5}">factorial(${f.n})</text>
        <text class="ds-kv" x="150" y="${(H - 8) / 2 + 5}">n = ${f.n}${f.rest != null ? `, rest = ${f.rest}` : ""}</text>
        ${f.ret != null ? `<text class="ds-ret" x="${W - 12}" y="${(H - 8) / 2 + 5}" text-anchor="end">→ ${f.ret}</text>` : ""}</g>`;
    });
    if (!n && v.done != null) s += `<text class="ds-big" x="${W / 2 + 10}" y="${h / 2}" text-anchor="middle">${v.done}</text>`;
    return s + `</svg>${scFly(v.fly)}<p class="al-legend"><span class="lg active"></span>running <span class="lg wait"></span>paused, waiting for the call above</p>`;
  },
  gen: (n) => ({ n }),
  count: (I) => ({ call: I.n, depth: I.n, mul: Math.max(0, I.n - 1) })
});
alDef({
  id: "dyn-array",
  group: "Foundations",
  title: "Amortized cost: a growing array",
  blurb: "Append to an array that doubles when it is full, and count every copy it makes.",
  time: "O(1) amortized per append",
  space: "O(n)",
  ops: "Copies",
  opk: "copy",
  cost: "Copies happen only when the array is full: 1 + 2 + 4 + … < 2n in total. Spread over n appends that is under 2 copies each, so one append costs O(1) on average even though a single append can cost O(n).",
  inputs: [{ k: "vals", label: "Values to append", type: "ints", def: "7, 3, 9, 4, 1, 8", min: 1, max: 16 }],
  rand: () => ({ vals: alRint(5 + Math.floor(Math.random() * 10), 1, 99).join(", ") }),
  src: `
def append_all(values):
    cap, size, copies = 1, 0, 0          #@init
    data = [None] * cap                  #@alloc
    for v in values:                     #@loop
        if size == cap:                  #@full
            cap *= 2                     #@grow
            bigger = [None] * cap        #@new
            for k in range(size):        #@copyloop
                bigger[k] = data[k]      #@copy
                copies += 1
            data = bigger                #@move
        data[size] = v                   #@put
        size += 1
    return (size, cap, copies)           #@ret

print(append_all([7, 3, 9, 4, 1, 8]))   #@call`,
  call: (I) => `print(append_all(${pyList(I.vals)}))`,
  java: `
public class Main {
    static String appendAll(int[] values) {
        int cap = 1, size = 0, copies = 0;              //@init
        int[] data = new int[cap];                      //@alloc
        for (int v : values) {                          //@loop
            if (size == cap) {                          //@full
                cap *= 2;                               //@grow
                int[] bigger = new int[cap];            //@new
                for (int k = 0; k < size; k++) {        //@copyloop
                    bigger[k] = data[k];                //@copy
                    copies++;
                }
                data = bigger;                          //@move
            }
            data[size] = v;                             //@put
            size++;
        }
        return "(" + size + ", " + cap + ", " + copies + ")";   //@ret
    }

    public static void main(String[] args) {
        System.out.println(appendAll(new int[]{7, 3, 9, 4, 1, 8}));  //@call
    }
}`,
  jcall: (I) => `System.out.println(appendAll(${jArr(I.vals)}));`,
  pseudo: `
function append_all(values)
    cap ← 1, size ← 0, copies ← 0        #@init
    data ← new array of cap slots        #@alloc
    for each v in values                 #@loop
        if size = cap                    #@full
            cap ← cap × 2                #@grow
            bigger ← new array of cap slots   #@new
            for k ← 0 to size − 1        #@copyloop
                bigger[k] ← data[k]      #@copy
            data ← bigger                #@move
        data[size] ← v, size ← size + 1  #@put
    return (size, cap, copies)           #@ret

print append_all(values)                 #@call`,
  trace(I, T) {
    let cap = 1, size = 0, copies = 0, data = [null], old = null;
    const V = (x = {}) => Object.assign({ data: [...data], cap, size, copies, old: old ? [...old] : null }, x);
    const vars = (x = {}) => Object.assign({ cap, size, copies }, x);
    T.s("init", "Start with room for one value and nothing in it.", vars(), V());
    T.s("alloc", "data has 1 slot.", vars(), V());
    I.vals.forEach((v, idx) => {
      T.s("loop", `Append ${v} (value ${idx + 1} of ${I.vals.length}).`, vars({ v }), V({ next: v }));
      const full = size === cap;
      T.s("full", full ? `All ${cap} slots are taken. There is no room, so the array has to grow.` : `${cap - size} free slot${cap - size > 1 ? "s" : ""}: no copying needed.`, vars({ v }), V({ next: v, full }));
      if (full) {
        cap *= 2;
        T.s("grow", `Double the capacity to <b>${cap}</b>.`, vars({ v }), V({ next: v }));
        old = data;
        data = Array(cap).fill(null);
        T.s("new", `Ask for a new block of ${cap} slots. The old one is still there.`, vars({ v }), V({ next: v }));
        for (let k = 0; k < size; k++) {
          T.s("copyloop", `Copy slot ${k}.`, vars({ v, k }), V({ next: v, k }));
          data[k] = old[k];
          copies++;
          T.op("copy");
          T.g("aux", cap);
          T.s("copy", `${old[k]} moves into the new block. Copies so far: <b>${copies}</b>.`, vars({ v, k }), V({ next: v, k, copied: k }));
        }
        T.s("move", `Point data at the bigger block. The old block of ${cap / 2} slot${cap / 2 > 1 ? "s" : ""} is released.`, vars({ v }), V({ next: v, freed: 1 }));
        old = null;
      }
      data[size] = v;
      size++;
      T.op("write");
      T.g("aux", cap);
      T.s("put", `Write ${v} into slot ${size - 1}. One write.`, vars({ v }), V({ put: size - 1 }));
    });
    T.s("ret", `${size} appends cost ${size} writes and ${copies} copies: ${((size + copies) / size).toFixed(2)} operations per append on average.`, vars(), V());
    T.s("call", `print shows <b>${pyTuple([size, cap, copies])}</b>.`, vars(), V());
    return pyTuple([size, cap, copies]);
  },
  view(v) {
    const moved = (k) => v.old && (v.copied != null ? k <= v.copied : false);
    const block = (a, o) => `<div class="da-blk${o.old ? " old" : ""}${o.freed ? " freed" : ""}"><p class="da-h"><span>${o.label}</span><span class="tnum">${o.sub}</span></p><div class="da-tray" style="--n:${a.length}">` + a.map((x, i) => {
      const here = o.old ? !moved(i) && !o.freed : true, id = here ? ` data-k="v${i}"` : "";
      return `<div class="da-sock${x != null ? " used" : ""}${o.hi === i ? " cur" : ""}"><span class="da-i tnum">${i}</span>${x == null ? "" : `<span class="da-v${o.put === i ? " put" : ""}${o.hi === i ? " cur" : ""}${!here ? " left" : ""}"${id}>${x}</span>`}</div>`;
    }).join("") + `</div></div>`;
    const size = v.size, cap = v.cap;
    return `<div class="da" role="img" aria-label="Growing array: size ${size}, capacity ${cap}">
      <p class="da-stats"><span>size <b class="tnum">${size}</b></span><span>capacity <b class="tnum">${cap}</b></span><span>copies so far <b class="tnum">${v.copies}</b></span>${v.next != null ? `<span class="da-next">next value <span class="da-v in" data-k="v${size}">${v.next}</span></span>` : ""}</p>
      ${v.old ? block(v.old, { label: v.freed ? "old block, released" : "old block", sub: `${v.old.length} slot${v.old.length > 1 ? "s" : ""}`, old: 1, freed: v.freed, size: v.old.length, hi: v.k }) : ""}
      ${block(v.data, { label: v.old ? "new block, twice as big" : "data", sub: `${size} of ${cap} slots used`, size, hi: v.copied, put: v.put })}
      <p class="da-pol">Growth policy in this lesson: double the capacity when it is full.</p></div>`;
  },
  gen: (n) => ({ vals: dsRand(n, 0, 99) }),
  count: (I) => {
    let cap = 1, copies = 0;
    const n = I.vals.length;
    for (let size = 0; size < n; size++) {
      if (size === cap) {
        copies += size;
        cap *= 2;
      }
    }
    return { copy: copies, write: n, aux: cap };
  }
});
function dsArrayEdit(kind) {
  const ins = kind === "insert";
  return {
    id: ins ? "array-insert" : "array-delete",
    group: "Arrays and strings",
    title: ins ? "Insert into an array" : "Delete from an array",
    blurb: ins ? "Make room at an index by shifting everything after it one place right." : "Close the gap at an index by shifting everything after it one place left.",
    time: "O(n)",
    space: "O(1)",
    ops: "Shifts",
    opk: "shift",
    cost: ins ? "Inserting at index i moves the n − i values after it. At the end that is 0 moves; at the front it is all n. Appending is cheap, inserting at the front is not." : "Deleting at index i moves the n − i − 1 values after it left. Deleting the last value moves nothing.",
    inputs: ins ? [{ k: "nums", label: "Numbers", type: "ints", def: "10, 20, 30, 40, 50", min: 1, max: 12 }, { k: "index", label: "Index", type: "int", def: "1", lo: 0, hi: 12 }, { k: "value", label: "Value", type: "int", def: "15", lo: -999, hi: 999 }] : [{ k: "nums", label: "Numbers", type: "ints", def: "10, 20, 30, 40, 50", min: 1, max: 12 }, { k: "index", label: "Index", type: "int", def: "1", lo: 0, hi: 11 }],
    rand: () => {
      const a = alRint(6 + Math.floor(Math.random() * 4), 1, 99);
      return ins ? { nums: a.join(", "), index: String(Math.floor(Math.random() * (a.length + 1))), value: String(Math.floor(Math.random() * 99)) } : { nums: a.join(", "), index: String(Math.floor(Math.random() * a.length)) };
    },
    check: (I) => ins ? I.index > I.nums.length ? `Index: use 0 to ${I.nums.length}.` : "" : I.index >= I.nums.length ? `Index: use 0 to ${I.nums.length - 1}.` : "",
    src: ins ? `
def insert_at(nums, index, value):
    nums.append(0)                               #@grow
    for j in range(len(nums) - 1, index, -1):    #@loop
        nums[j] = nums[j - 1]                    #@shift
    nums[index] = value                          #@put
    return nums                                  #@ret

print(insert_at([10, 20, 30, 40, 50], 1, 15))    #@call` : `
def delete_at(nums, index):
    for j in range(index, len(nums) - 1):        #@loop
        nums[j] = nums[j + 1]                    #@shift
    nums.pop()                                   #@shrink
    return nums                                  #@ret

print(delete_at([10, 20, 30, 40, 50], 1))        #@call`,
    call: (I) => ins ? `print(insert_at(${pyList(I.nums)}, ${I.index}, ${I.value}))` : `print(delete_at(${pyList(I.nums)}, ${I.index}))`,
    java: ins ? `
import java.util.*;

public class Main {
    static int[] insertAt(int[] nums, int index, int value) {
        int[] out = Arrays.copyOf(nums, nums.length + 1);   //@grow
        for (int j = out.length - 1; j > index; j--) {      //@loop
            out[j] = out[j - 1];                            //@shift
        }
        out[index] = value;                                 //@put
        return out;                                         //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(insertAt(new int[]{10, 20, 30, 40, 50}, 1, 15)));  //@call
    }
}` : `
import java.util.*;

public class Main {
    static int[] deleteAt(int[] nums, int index) {
        for (int j = index; j < nums.length - 1; j++) {     //@loop
            nums[j] = nums[j + 1];                          //@shift
        }
        return Arrays.copyOf(nums, nums.length - 1);        //@shrink
    }                                                       //@ret

    public static void main(String[] args) {
        System.out.println(Arrays.toString(deleteAt(new int[]{10, 20, 30, 40, 50}, 1)));  //@call
    }
}`,
    jcall: (I) => ins ? `System.out.println(Arrays.toString(insertAt(${jArr(I.nums)}, ${I.index}, ${I.value})));` : `System.out.println(Arrays.toString(deleteAt(${jArr(I.nums)}, ${I.index})));`,
    pseudo: ins ? `
function insert_at(nums, index, value)
    add one empty slot at the end             #@grow
    for j ← last index down to index + 1      #@loop
        nums[j] ← nums[j − 1]                 #@shift
    nums[index] ← value                       #@put
    return nums                               #@ret

print insert_at(nums, index, value)           #@call` : `
function delete_at(nums, index)
    for j ← index to length(nums) − 2         #@loop
        nums[j] ← nums[j + 1]                 #@shift
    remove the last slot                      #@shrink
    return nums                               #@ret

print delete_at(nums, index)                  #@call`,
    trace(I, T) {
      const a = [...I.nums], ids = a.map((_, i) => i);
      let nid = a.length;
      const V = (x = {}) => Object.assign({ a: [...a], ids: [...ids], at: I.index }, x);
      if (ins) {
        a.push(null);
        ids.push(nid++);
        T.s("grow", `Add a free slot at the end: the list is now ${a.length} long.`, { index: I.index, value: I.value }, V());
        for (let j = a.length - 1; j > I.index; j--) {
          T.s("loop", `j = ${j}.`, { j }, V({ j }));
          a[j] = a[j - 1];
          [ids[j], ids[j - 1]] = [ids[j - 1], ids[j]];
          a[j - 1] = null;
          T.op("shift");
          T.s("shift", `Move ${a[j]} from index ${j - 1} to ${j}.`, { j }, V({ j, moved: j }));
        }
        T.s("loop", I.index === a.length - 1 ? "Nothing after the index: no shifting." : `Index ${I.index} is free now.`, { index: I.index }, V());
        a[I.index] = I.value;
        T.op("write");
        T.s("put", `Write ${I.value} at index ${I.index}.`, { index: I.index, value: I.value }, V({ put: I.index }));
      } else {
        T.s("loop", `Remove the value at index ${I.index} (${a[I.index]}).`, { index: I.index }, V({ gone: I.index }));
        a[I.index] = null;
        for (let j = I.index; j < a.length - 1; j++) {
          a[j] = a[j + 1];
          a[j + 1] = null;
          [ids[j], ids[j + 1]] = [ids[j + 1], ids[j]];
          T.op("shift");
          T.s("shift", `Move ${a[j]} from index ${j + 1} to ${j}.`, { j }, V({ j, moved: j }));
        }
        a.pop();
        ids.pop();
        T.s("shrink", "Drop the free slot at the end.", {}, V());
      }
      const out = pyList(a);
      T.s("ret", `Return ${out}.`, { nums: out }, V());
      T.s("call", `print shows <b>${out}</b>.`, {}, V());
      return out;
    },
    view(v) {
      const cls = {}, ptr = {};
      v.a.forEach((x, k) => {
        if (x == null) alAdd(cls, k, "hole");
      });
      if (v.moved != null) alAdd(cls, v.moved, "cur");
      if (v.put != null) alAdd(cls, v.put, "found");
      if (v.gone != null) alAdd(cls, v.gone, "bad");
      if (v.j != null) alPtr(ptr, v.j, "j");
      return alCells(v.a, { cls, ptr, fmt: (x) => x == null ? "" : String(x), keys: v.ids }) + `<p class="al-legend"><span class="lg hole"></span>free slot</p>`;
    },
    gen: (n, kind2) => ({ nums: dsRand(n, 0, 99), index: kind2 === "best" ? ins ? n : n - 1 : kind2 === "worst" ? 0 : Math.floor(n / 2), value: 1 }),
    count: (I) => ins ? { shift: I.nums.length - I.index, write: 1 } : { shift: I.nums.length - I.index - 1 }
  };
}
alDef(dsArrayEdit("insert"));
alDef(dsArrayEdit("delete"));
alDef({
  id: "window-shrink",
  group: "Arrays and strings",
  title: "Sliding window that grows and shrinks",
  blurb: "Find the shortest run of numbers whose sum reaches a target: grow on the right, shrink from the left.",
  time: "O(n)",
  space: "O(1)",
  ops: "Window updates",
  opk: "upd",
  cost: "hi moves right n times and lo moves right at most n times, and neither ever moves back, so there are at most 2n updates in total, not n² as when trying every start and end.",
  inputs: [{ k: "nums", label: "Positive numbers", type: "ints", def: "2, 3, 1, 2, 4, 3", min: 1, max: 14, lo: 1, hi: 99 }, { k: "target", label: "Target sum", type: "int", def: "7", lo: 1, hi: 999 }],
  rand: () => {
    const a = alRint(9, 1, 9);
    return { nums: a.join(", "), target: String(8 + Math.floor(Math.random() * 10)) };
  },
  src: `
def shortest_window(nums, target):
    best = len(nums) + 1                       #@init
    total = lo = 0                             #@zero
    for hi in range(len(nums)):                #@loop
        total += nums[hi]                      #@grow
        while total >= target:                 #@check
            best = min(best, hi - lo + 1)      #@best
            total -= nums[lo]                  #@shrink
            lo += 1                            #@move
    return best if best <= len(nums) else 0    #@ret

print(shortest_window([2, 3, 1, 2, 4, 3], 7))  #@call`,
  call: (I) => `print(shortest_window(${pyList(I.nums)}, ${I.target}))`,
  java: `
public class Main {
    static int shortestWindow(int[] nums, int target) {
        int best = nums.length + 1;                     //@init
        int total = 0, lo = 0;                          //@zero
        for (int hi = 0; hi < nums.length; hi++) {      //@loop
            total += nums[hi];                          //@grow
            while (total >= target) {                   //@check
                best = Math.min(best, hi - lo + 1);     //@best
                total -= nums[lo];                      //@shrink
                lo++;                                   //@move
            }
        }
        return best <= nums.length ? best : 0;          //@ret
    }

    public static void main(String[] args) {
        System.out.println(shortestWindow(new int[]{2, 3, 1, 2, 4, 3}, 7));  //@call
    }
}`,
  jcall: (I) => `System.out.println(shortestWindow(${jArr(I.nums)}, ${I.target}));`,
  pseudo: `
function shortest_window(nums, target)
    best ← length(nums) + 1                  #@init
    total ← 0, lo ← 0                        #@zero
    for hi ← 0 to length(nums) − 1           #@loop
        total ← total + nums[hi]             #@grow
        while total ≥ target                 #@check
            best ← min(best, hi − lo + 1)    #@best
            total ← total − nums[lo]         #@shrink
            lo ← lo + 1                      #@move
    return best, or 0 if no window reached target   #@ret

print shortest_window(nums, target)          #@call`,
  trace(I, T) {
    const a = I.nums, t = I.target, n = a.length;
    let best = n + 1, total = 0, lo = 0, hi = -1, bl = -1, bh = -1;
    const fb = () => best > n ? "∞" : best;
    const V = (x = {}) => Object.assign({ a, lo, hi, bl, bh, total, t }, x);
    T.s("init", `best starts bigger than any real window (${n + 1}), meaning "none found yet".`, { target: t, best: fb() }, V());
    T.s("zero", "The window starts empty, with a total of 0.", { lo, total, best: fb() }, V());
    for (hi = 0; hi < n; hi++) {
      T.s("loop", `Stretch the window one box to the right.`, { lo, hi, total, best: fb() }, V({ enter: hi }));
      total += a[hi];
      T.op("upd");
      T.s("grow", `Add ${a[hi]} to the total: now <b>${total}</b>.`, { lo, hi, total, best: fb() }, V({ enter: hi, fly: [{ from: "c" + hi, to: "tot", text: "+" + a[hi] }] }));
      for (; ; ) {
        const ok = total >= t;
        T.s("check", ok ? `${total} ≥ ${t}: this window works. Can a shorter one work too?` : `${total} < ${t}: not enough yet. Grow again.`, { lo, hi, total, best: fb() }, V({ ok }));
        if (!ok) break;
        const len = hi - lo + 1;
        if (len < best) {
          best = len;
          bl = lo;
          bh = hi;
        }
        T.s("best", `This window is ${len} long. The shortest so far is <b>${fb()}</b>.`, { lo, hi, total, best: fb() }, V({ ok: 1 }));
        total -= a[lo];
        T.op("upd");
        T.s("shrink", `Drop ${a[lo]} from the left. The total falls to ${total}.`, { lo, hi, total, best: fb() }, V({ leave: lo, fly: [{ from: "c" + lo, to: "tot", text: "−" + a[lo], cls: "out" }] }));
        lo++;
        T.s("move", `The left edge moves to box ${lo}. It never moves back, which is why this is fast.`, { lo, hi, total, best: fb() }, V());
      }
    }
    const r = best <= n ? best : 0;
    T.s("ret", r ? `Return <b>${r}</b>.` : `No window reaches ${t}. Return <b>0</b>.`, { best: fb() }, V({ lo: -1, hi: -2 }));
    T.s("call", `print shows <b>${r}</b>.`, {}, V({ lo: -1, hi: -2 }));
    return String(r);
  },
  view(v) {
    const cls = {}, ptr = {};
    for (let j = v.lo; j <= v.hi; j++) alAdd(cls, j, "win");
    if (v.bl >= 0) for (let j = v.bl; j <= v.bh; j++) alAdd(cls, j, "bestw");
    if (v.enter != null) alAdd(cls, v.enter, "enter");
    if (v.leave != null) alAdd(cls, v.leave, "leave");
    if (v.lo >= 0 && v.lo < v.a.length) alPtr(ptr, v.lo, "lo");
    if (v.hi >= 0 && v.hi < v.a.length) alPtr(ptr, v.hi, "hi");
    return `<div class="sc-chips">${scChip("tot", "window sum", v.total, v.ok ? "new" : "")}${scChip("tgt", "needs at least", v.t)}</div>` + alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + scFly(v.fly) + `<p class="ds-meter ${v.ok ? "ok" : ""}">window sum <b>${v.total}</b> / target ${v.t}</p><p class="al-legend"><span class="lg win"></span>window <span class="lg bestw"></span>shortest so far</p>`;
  },
  gen: (n) => ({ nums: dsRand(n, 1, 20), target: 10 * Math.max(1, Math.floor(Math.sqrt(n))) }),
  count: (I) => {
    let total = 0, lo = 0, c = 0;
    for (let hi = 0; hi < I.nums.length; hi++) {
      total += I.nums[hi];
      c++;
      while (total >= I.target) {
        total -= I.nums[lo];
        lo++;
        c++;
      }
    }
    return { upd: c };
  }
});
alDef({
  id: "prefix-sum",
  group: "Arrays and strings",
  title: "Prefix sums",
  blurb: "Add up once from the left, then answer any range sum with one subtraction.",
  time: "O(n + q)",
  space: "O(n)",
  ops: "Additions",
  opk: "add",
  cost: "Building the prefix list takes n additions. After that each question costs 1 subtraction, however long the range. Adding each range up from scratch would cost up to n additions per question.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "3, 1, 4, 1, 5, 9, 2", min: 1, max: 12 }, { k: "queries", label: "Ranges (from-to)", type: "pairs", def: "0-2, 2-5, 4-4", min: 1, max: 5 }],
  rand: () => {
    const n = 8, a = alRint(n, 0, 9), q = [];
    for (let k = 0; k < 3; k++) {
      const l = Math.floor(Math.random() * n), r = l + Math.floor(Math.random() * (n - l));
      q.push(l + "-" + r);
    }
    return { nums: a.join(", "), queries: q.join(", ") };
  },
  check: (I) => I.queries.some(([l, r]) => l > r || r >= I.nums.length) ? `Ranges: each from-to must have from ≤ to < ${I.nums.length}.` : "",
  src: `
def range_sums(nums, queries):
    prefix = [0] * (len(nums) + 1)                 #@init
    for i in range(len(nums)):                     #@loop
        prefix[i + 1] = prefix[i] + nums[i]        #@add
    out = []                                       #@out
    for l, r in queries:                           #@q
        out.append(prefix[r + 1] - prefix[l])      #@ans
    return out                                     #@ret

print(range_sums([3, 1, 4, 1, 5, 9, 2], [(0, 2), (2, 5), (4, 4)]))  #@call`,
  call: (I) => `print(range_sums(${pyList(I.nums)}, [${I.queries.map(([l, r]) => `(${l}, ${r})`).join(", ")}]))`,
  java: `
import java.util.*;

public class Main {
    static List<Integer> rangeSums(int[] nums, int[][] queries) {
        int[] prefix = new int[nums.length + 1];             //@init
        for (int i = 0; i < nums.length; i++) {              //@loop
            prefix[i + 1] = prefix[i] + nums[i];             //@add
        }
        List<Integer> out = new ArrayList<>();               //@out
        for (int[] q : queries) {                            //@q
            out.add(prefix[q[1] + 1] - prefix[q[0]]);        //@ans
        }
        return out;                                          //@ret
    }

    public static void main(String[] args) {
        System.out.println(rangeSums(new int[]{3, 1, 4, 1, 5, 9, 2}, new int[][]{{0, 2}, {2, 5}, {4, 4}}));  //@call
    }
}`,
  jcall: (I) => `System.out.println(rangeSums(${jArr(I.nums)}, new int[][]{${I.queries.map(([l, r]) => `{${l}, ${r}}`).join(", ")}}));`,
  pseudo: `
function range_sums(nums, queries)
    prefix ← [0] × (length(nums) + 1)          #@init
    for i ← 0 to length(nums) − 1              #@loop
        prefix[i + 1] ← prefix[i] + nums[i]    #@add
    out ← empty list                           #@out
    for each (l, r) in queries                 #@q
        append prefix[r + 1] − prefix[l] to out   #@ans
    return out                                 #@ret

print range_sums(nums, queries)                #@call`,
  trace(I, T) {
    const a = I.nums, n = a.length, p = Array(n + 1).fill(0), out = [];
    const V = (x = {}) => Object.assign({ a, p: [...p], built: -1 }, x);
    T.s("init", `prefix has n + 1 = ${n + 1} slots. prefix[i] will be the sum of the first i numbers.`, { prefix: pyList(p) }, V());
    for (let i = 0; i < n; i++) {
      T.s("loop", `Next number: ${a[i]}.`, { i }, V({ built: i, i }));
      p[i + 1] = p[i] + a[i];
      T.op("add");
      T.s("add", `Running total so far, plus the new number: ${p[i]} + ${a[i]} = <b>${p[i + 1]}</b>. Write it in the next prefix box.`, { i, prefix: pyList(p) }, V({ built: i + 1, i, pi: i + 1, fly: [{ from: "p" + i, to: "p" + (i + 1), text: String(p[i]) }, { from: "c" + i, to: "p" + (i + 1), text: "+" + a[i] }] }));
    }
    T.s("out", "prefix is ready. Now every question is one subtraction.", { prefix: pyList(p) }, V({ built: n }));
    I.queries.forEach(([l, r]) => {
      T.s("q", `Sum of nums[${l}..${r}]?`, { l, r }, V({ built: n, l, r }));
      const s = p[r + 1] - p[l];
      out.push(s);
      T.op("add");
      T.s("ans", `prefix[${r + 1}] − prefix[${l}] = ${p[r + 1]} − ${p[l]} = <b>${s}</b>: everything up to ${r}, minus everything before ${l}.`, { l, r, sum: s, out: pyList(out) }, V({ built: n, l, r, ans: 1, sum: s, fly: [{ from: "p" + (r + 1), to: "ans", text: String(p[r + 1]) }, { from: "p" + l, to: "ans", text: "−" + p[l], cls: "out" }] }));
    });
    T.s("ret", `Return ${pyList(out)}.`, { out: pyList(out) }, V({ built: n }));
    T.s("call", `print shows <b>${pyList(out)}</b>.`, {}, V({ built: n }));
    return pyList(out);
  },
  view(v) {
    const cls = {}, ptr = {}, pc = {}, pp = {};
    if (v.i != null) {
      alAdd(cls, v.i, "cur");
      alPtr(ptr, v.i, "i");
    }
    if (v.l != null) {
      for (let j = v.l; j <= v.r; j++) alAdd(cls, j, "win");
      alAdd(pc, v.r + 1, "found");
      alAdd(pc, v.l, "from");
      alPtr(pp, v.r + 1, "r+1");
      alPtr(pp, v.l, "l");
    }
    v.p.forEach((_, k) => {
      if (k > v.built) alAdd(pc, k, "dim");
    });
    if (v.pi != null) alAdd(pc, v.pi, "found");
    return `<p class="al-cap">nums</p>` + alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + `<p class="al-cap">prefix</p>` + alCells(v.p, { cls: pc, ptr: pp, label: "prefix sums", keys: v.p.map((_, k) => "p" + k) }) + (v.ans ? `<div class="sc-chips" style="margin-top:14px">${scChip("ans", `sum of nums[${v.l}..${v.r}]`, v.sum, "new")}</div>` : "") + scFly(v.fly);
  },
  gen: (n) => ({ nums: dsRand(n, 0, 9), queries: Array.from({ length: n }, () => {
    const l = Math.floor(Math.random() * n);
    return [l, l + Math.floor(Math.random() * (n - l))];
  }) }),
  count: (I) => ({ add: I.nums.length + I.queries.length })
});
alDef({
  id: "kadane",
  group: "Arrays and strings",
  title: "Kadane's algorithm",
  blurb: "Largest sum of a run of neighbours: at each number, either extend the run or start fresh.",
  time: "O(n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Two comparisons per number, one pass. Checking every start and end pair would be about n² / 2 runs.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "-2, 1, -3, 4, -1, 2, 1, -5, 4", min: 1, max: 14 }],
  rand: () => ({ nums: alRint(10, -9, 9).join(", ") }),
  src: `
def max_subarray(nums):
    best = cur = nums[0]                  #@init
    for x in nums[1:]:                    #@loop
        cur = max(x, cur + x)             #@ext
        best = max(best, cur)             #@best
    return best                           #@ret

print(max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]))  #@call`,
  call: (I) => `print(max_subarray(${pyList(I.nums)}))`,
  java: `
public class Main {
    static int maxSubarray(int[] nums) {
        int best = nums[0], cur = nums[0];        //@init
        for (int i = 1; i < nums.length; i++) {   //@loop
            cur = Math.max(nums[i], cur + nums[i]);   //@ext
            best = Math.max(best, cur);           //@best
        }
        return best;                              //@ret
    }

    public static void main(String[] args) {
        System.out.println(maxSubarray(new int[]{-2, 1, -3, 4, -1, 2, 1, -5, 4}));  //@call
    }
}`,
  jcall: (I) => `System.out.println(maxSubarray(${jArr(I.nums)}));`,
  pseudo: `
function max_subarray(nums)
    best ← cur ← nums[0]                  #@init
    for each x after the first            #@loop
        cur ← max(x, cur + x)             #@ext
        best ← max(best, cur)             #@best
    return best                           #@ret

print max_subarray(nums)                  #@call`,
  trace(I, T) {
    const a = I.nums;
    let best = a[0], cur = a[0], cs = 0, bs = 0, be = 0;
    const V = (i, x = {}) => Object.assign({ a, i, cs, ce: i, bs, be, cur, best }, x);
    T.s("init", `Both start at the first number, ${a[0]}. cur is the best run that ends here; best is the best run anywhere.`, { cur, best }, V(0));
    for (let i = 1; i < a.length; i++) {
      const x = a[i];
      T.s("loop", `Next number: ${x}.`, { x, cur, best }, V(i - 1, { next: i }));
      const ext = cur + x >= x;
      T.op("cmp");
      if (ext) cur = cur + x;
      else {
        cur = x;
        cs = i;
      }
      T.s("ext", ext ? `Extend the run: ${cur - x} + ${x} = <b>${cur}</b> is at least ${x} alone.` : `Start fresh at ${x}: the run so far (${cur === x ? a[i] : ""}) only drags it down, because it is negative.`, { x, cur, best }, V(i, { fresh: !ext, fly: [{ from: "c" + i, to: "cur", text: ext ? "+" + x : "start " + x, cls: ext ? "" : "out" }] }));
      T.op("cmp");
      if (cur > best) {
        best = cur;
        bs = cs;
        be = i;
      }
      T.s("best", best === cur && be === i ? `New best: <b>${best}</b>.` : `best stays ${best}.`, { x, cur, best }, V(i, { fly: best === cur && be === i ? [{ from: "cur", to: "best", text: String(best), cls: "good" }] : null }));
    }
    T.s("ret", `Return <b>${best}</b>: nums[${bs}..${be}].`, { best }, V(-1, { cs: -1 }));
    T.s("call", `print shows <b>${best}</b>.`, {}, V(-1, { cs: -1 }));
    return String(best);
  },
  view(v) {
    const cls = {}, ptr = {};
    for (let j = v.bs; j <= v.be; j++) alAdd(cls, j, "bestw");
    if (v.cs >= 0 && v.ce >= 0) for (let j = v.cs; j <= v.ce; j++) alAdd(cls, j, "win");
    if (v.ce >= 0) {
      alPtr(ptr, v.ce, "x");
      if (v.fresh) alAdd(cls, v.ce, "enter");
    }
    if (v.next != null) alPtr(ptr, v.next, "next");
    return `<div class="sc-chips">${scChip("cur", "current run", v.cur)}${scChip("best", "best run", v.best)}</div>` + alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + scFly(v.fly) + `<p class="al-legend"><span class="lg win"></span>current run <span class="lg bestw"></span>best run</p>`;
  },
  gen: (n) => ({ nums: dsRand(n, -50, 50) }),
  count: (I) => ({ cmp: 2 * (I.nums.length - 1) })
});
alDef({
  id: "pair-brute",
  group: "Hashing",
  title: "Pair sum by checking every pair",
  blurb: "The natural first try: test every pair of positions until two numbers add up to the target.",
  time: "O(n²)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Position 0 is paired with n − 1 others, position 1 with n − 2, and so on: n × (n − 1) / 2 pairs when no pair works.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "3, 8, 4, 6, 11", min: 2, max: 12 }, { k: "target", label: "Target", type: "int", def: "10", lo: -999, hi: 999 }],
  rand: () => {
    const a = alRint(7, 1, 20);
    return { nums: a.join(", "), target: String(a[5] + a[6]) };
  },
  src: `
def pair_brute(nums, target):
    for i in range(len(nums)):                  #@outer
        for j in range(i + 1, len(nums)):       #@inner
            if nums[i] + nums[j] == target:     #@cmp
                return [i, j]                   #@found
    return None                                 #@none

print(pair_brute([3, 8, 4, 6, 11], 10))         #@call`,
  call: (I) => `print(pair_brute(${pyList(I.nums)}, ${I.target}))`,
  java: `
import java.util.*;

public class Main {
    static int[] pairBrute(int[] nums, int target) {
        for (int i = 0; i < nums.length; i++) {             //@outer
            for (int j = i + 1; j < nums.length; j++) {     //@inner
                if (nums[i] + nums[j] == target) {          //@cmp
                    return new int[]{i, j};                 //@found
                }
            }
        }
        return null;                                        //@none
    }

    public static void main(String[] args) {
        int[] r = pairBrute(new int[]{3, 8, 4, 6, 11}, 10);  //@call
        System.out.println(r == null ? "None" : Arrays.toString(r));
    }
}`,
  jcall: (I) => `int[] r = pairBrute(${jArr(I.nums)}, ${I.target});`,
  pseudo: `
function pair_brute(nums, target)
    for i ← 0 to length(nums) − 1               #@outer
        for j ← i + 1 to length(nums) − 1       #@inner
            if nums[i] + nums[j] = target       #@cmp
                return [i, j]                   #@found
    return nothing                              #@none

print pair_brute(nums, target)                  #@call`,
  trace(I, T) {
    const a = I.nums, t = I.target, n = a.length;
    for (let i = 0; i < n; i++) {
      T.s("outer", `Pick ${a[i]} and try it with every number after it.`, { i }, { a, i, j: -1, t });
      for (let j = i + 1; j < n; j++) {
        T.s("inner", `Try ${a[i]} with ${a[j]}.`, { i, j }, { a, i, j, t });
        T.op("cmp");
        const ok = a[i] + a[j] === t;
        T.s("cmp", `${a[i]} + ${a[j]} = ${a[i] + a[j]}${ok ? `, the target` : `, not ${t}`}.`, { i, j }, { a, i, j, ok, t, s: a[i] + a[j], fly: [{ from: "c" + i, to: "sum", text: String(a[i]) }, { from: "c" + j, to: "sum", text: "+" + a[j] }] });
        if (ok) {
          T.s("found", `They add up to the target. Return boxes <b>[${i}, ${j}]</b>.`, { i, j }, { a, i, j, ok: 1, t, s: t });
          return pyList([i, j]);
        }
      }
    }
    T.s("none", "Every pair was checked. Return None.", {}, { a, i: -1, j: -1, t });
    return "None";
  },
  view(v) {
    const cls = {}, ptr = {};
    if (v.i >= 0) {
      alAdd(cls, v.i, v.ok ? "found" : "lo");
      alPtr(ptr, v.i, "i");
    }
    if (v.j >= 0) {
      alAdd(cls, v.j, v.ok ? "found" : "cur");
      alPtr(ptr, v.j, "j");
    }
    return `<div class="sc-chips">${scChip("sum", "sum", v.s == null ? "–" : v.s, v.ok ? "new" : "")}${scChip("tgt", "target", v.t)}</div>` + alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + scFly(v.fly);
  },
  gen: (n, kind) => {
    const a = dsShuffle(dsRange(n).map((x) => x * 2));
    return { nums: a, target: kind === "worst" ? -1 : a[n - 2] + a[n - 1] };
  },
  count: (I) => {
    const a = I.nums;
    let c = 0;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      c++;
      if (a[i] + a[j] === I.target) return { cmp: c };
    }
    return { cmp: c };
  }
});
alDef({
  id: "hash-table",
  group: "Hashing",
  title: "Inside a hash table",
  blurb: "A hash function picks a bucket for every key. Two keys in one bucket collide and share a chain. Insert, look up and delete.",
  time: "O(1) on average",
  space: "O(n + m)",
  ops: "Key comparisons",
  opk: "cmp",
  cost: "Every operation costs one hash plus one comparison per key in its bucket. With n keys spread over m buckets a chain is about n / m long, so it stays short while m grows with n. If every key lands in one bucket, each operation becomes a walk through n keys.",
  inputs: [{ k: "keys", label: "Keys to insert", type: "ints", def: "12, 7, 22, 5, 17, 30", min: 1, max: 12, lo: 0, hi: 999 }, { k: "m", label: "Buckets", type: "int", def: "5", lo: 2, hi: 8 }, { k: "find", label: "Look up", type: "int", def: "17", lo: 0, hi: 999 }, { k: "del", label: "Delete", type: "int", def: "7", lo: 0, hi: 999 }],
  rand: () => {
    const k = alRint(8, 0, 60);
    return { keys: k.join(", "), m: String(3 + Math.floor(Math.random() * 5)), find: String(Math.random() < 0.7 ? k[3] : 41), del: String(Math.random() < 0.8 ? k[5] : 59) };
  },
  src: `
def build(keys, m):
    table = [[] for _ in range(m)]       #@init
    for k in keys:                       #@loop
        b = k % m                        #@hash
        if k not in table[b]:            #@scan
            table[b].append(k)           #@put
    return table                         #@ret

def contains(table, k):
    b = k % len(table)                   #@lhash
    return k in table[b]                 #@lscan

def remove(table, k):
    b = k % len(table)                   #@dhash
    if k in table[b]:                    #@dscan
        table[b].remove(k)               #@del
        return True                      #@dyes
    return False                         #@dno

table = build([12, 7, 22, 5, 17, 30], 5)   #@call
print(contains(table, 17), remove(table, 7), contains(table, 7))`,
  call: (I) => `table = build(${pyList(I.keys)}, ${I.m})
print(contains(table, ${I.find}), remove(table, ${I.del}), contains(table, ${I.del}))`,
  java: `
import java.util.*;

public class Main {
    static List<List<Integer>> build(int[] keys, int m) {
        List<List<Integer>> table = new ArrayList<>();
        for (int i = 0; i < m; i++) table.add(new ArrayList<>());   //@init
        for (int k : keys) {                                        //@loop
            int b = Math.floorMod(k, m);                            //@hash
            if (!table.get(b).contains(k)) {                        //@scan
                table.get(b).add(k);                                //@put
            }
        }
        return table;                                               //@ret
    }

    static boolean contains(List<List<Integer>> table, int k) {
        int b = Math.floorMod(k, table.size());                     //@lhash
        return table.get(b).contains(k);                            //@lscan
    }

    static boolean remove(List<List<Integer>> table, int k) {
        int b = Math.floorMod(k, table.size());                     //@dhash
        if (table.get(b).contains(k)) {                             //@dscan
            table.get(b).remove(Integer.valueOf(k));                //@del
            return true;                                            //@dyes
        }
        return false;                                               //@dno
    }

    static String py(boolean x) { return x ? "True" : "False"; }

    public static void main(String[] args) {
        int[] keys = {12, 7, 22, 5, 17, 30}; int m = 5, find = 17, del = 7;  //@call
        List<List<Integer>> table = build(keys, m);
        System.out.println(py(contains(table, find)) + " " + py(remove(table, del)) + " " + py(contains(table, del)));
    }
}`,
  jcall: (I) => `int[] keys = {${I.keys.join(", ")}}; int m = ${I.m}, find = ${I.find}, del = ${I.del};`,
  pseudo: `
function build(keys, m)
    table ← m empty buckets              #@init
    for each key k                       #@loop
        b ← k mod m                      #@hash
        if k is not in bucket b          #@scan
            add k to bucket b            #@put
    return table                         #@ret

function contains(table, k)
    b ← k mod (number of buckets)        #@lhash
    return whether k is in bucket b      #@lscan

function remove(table, k)
    b ← k mod (number of buckets)        #@dhash
    if k is in bucket b                  #@dscan
        take k out of bucket b           #@del
        return true                      #@dyes
    return false                         #@dno

build the table; print contains(find), remove(del), contains(del)   #@call`,
  trace(I, T) {
    const m = I.m, tb = Array.from({ length: m }, () => []);
    const V = (x = {}) => Object.assign({ tb: tb.map((c) => [...c]), m, n: tb.reduce((s, c) => s + c.length, 0) }, x);
    const sayB = (k, b) => `${k} mod ${m} = <b>${b}</b> (${k} = ${Math.floor(k / m)} × ${m} + ${b})`;
    T.s("init", `${m} empty buckets, numbered 0 to ${m - 1}. Each bucket can hold a short chain of keys.`, { m }, V());
    function scan(k, b) {
      const c = tb[b];
      let n = 0, hit = false;
      for (const x of c) {
        n++;
        T.op("cmp");
        if (x === k) {
          hit = true;
          break;
        }
      }
      return { n, hit };
    }
    const outs = [];
    for (const k of I.keys) {
      T.s("loop", `Insert key <b>${k}</b>. It enters the hash function.`, { k }, V({ op: "insert", k }));
      const b = k % m;
      T.op("hash");
      T.s("hash", `${sayB(k, b)}. The remainder is the bucket: key ${k} belongs in bucket ${b}.`, { k, b }, V({ op: "insert", k, b, fly: [{ from: "hfn", to: "hb" + b, text: "→ " + b }] }));
      const coll = tb[b].length > 0, r2 = scan(k, b);
      T.s("scan", r2.hit ? `${k} is already in bucket ${b}, and a key is stored only once.` : coll ? `<b>Collision.</b> Bucket ${b} already holds ${tb[b].join(", ")}: different keys, same remainder. Checked ${r2.n} key${r2.n > 1 ? "s" : ""}; ${k} is not one of them.` : `Bucket ${b} is empty, so ${k} cannot be there yet.`, { k, b }, V({ op: "insert", k, b, scan: r2.n, hit: r2.hit, coll }));
      if (!r2.hit) {
        tb[b].push(k);
        T.op("put");
        T.s("put", coll ? `Chain ${k} after the keys already in bucket ${b}. That is separate chaining: a collision makes the chain longer, nothing is lost.` : `${k} goes into bucket ${b}.`, { k, b }, V({ op: "insert", b, put: k, coll }));
      }
    }
    const longest = Math.max(...tb.map((c) => c.length));
    T.s("ret", `${tb.reduce((s, c) => s + c.length, 0)} keys in ${m} buckets. Longest chain: <b>${longest}</b>. Any lookup will check at most that many keys.`, {}, V());
    T.s("call", `Look up ${I.find}.`, { k: I.find }, V({ op: "find", k: I.find }));
    const look = (k) => {
      const b = k % m;
      T.op("hash");
      T.s("lhash", `${sayB(k, b)}. Only bucket ${b} can hold ${k}, so no other bucket is opened.`, { k, b }, V({ op: "find", k, b, fly: [{ from: "hfn", to: "hb" + b, text: "→ " + b }] }));
      const r2 = scan(k, b);
      T.s("lscan", r2.hit ? `Found ${k} after ${r2.n} comparison${r2.n > 1 ? "s" : ""}. <b>True</b>.` : `Checked the ${r2.n} key${r2.n === 1 ? "" : "s"} in bucket ${b}: ${k} is not there. <b>False</b>.`, { k, b }, V({ op: "find", k, b, scan: r2.n, hit: r2.hit, done: 1 }));
      outs.push(r2.hit ? "True" : "False");
    };
    look(I.find);
    const d = I.del, db = d % m;
    T.op("hash");
    T.s("dhash", `Delete ${d}: ${sayB(d, db)}. Deleting starts exactly like looking up.`, { k: d, b: db }, V({ op: "delete", k: d, b: db, fly: [{ from: "hfn", to: "hb" + db, text: "→ " + db }] }));
    const r = scan(d, db);
    T.s("dscan", r.hit ? `${d} is in bucket ${db} (${r.n} comparison${r.n > 1 ? "s" : ""}).` : `${d} is not in bucket ${db}, so there is nothing to delete.`, { k: d, b: db }, V({ op: "delete", k: d, b: db, scan: r.n, hit: r.hit }));
    if (r.hit) {
      tb[db].splice(tb[db].indexOf(d), 1);
      T.op("write");
      T.s("del", `Unlink ${d} from the chain. The keys after it close the gap; no other bucket changes.`, { k: d, b: db }, V({ op: "delete", k: d, b: db, gone: d }));
      T.s("dyes", "Return <b>True</b>.", { k: d, b: db }, V({ op: "delete", k: d, b: db, gone: d, done: 1 }));
      outs.push("True");
    } else {
      T.s("dno", "Return <b>False</b>.", { k: d, b: db }, V({ op: "delete", k: d, b: db, done: 1 }));
      outs.push("False");
    }
    T.s("call", `Look up ${d} again.`, { k: d }, V({ op: "find", k: d }));
    look(d);
    return outs.join(" ");
  },
  view(v) {
    const op = v.op ? { insert: "Insert", find: "Look up", delete: "Delete" }[v.op] : "";
    const mach = `<div class="ht-mach" aria-hidden="${v.k == null}">
      <span class="ht-op">${op}</span>
      <div class="ht-in">${v.k != null && v.put == null ? `<span class="ht-key"${v.gone == null ? ` data-k="key${v.k}"` : ""}>${v.k}</span>` : '<span class="ht-key ghost"></span>'}</div>
      <svg class="ht-arrow" viewBox="0 0 40 12" aria-hidden="true"><path d="M2 6h32M28 2l6 4-6 4"/></svg>
      <div class="ht-fn" data-k="hfn"><span class="ht-fnl">hash</span>${v.k != null ? `<span class="ht-sum"><b>${v.k}</b> mod ${v.m}</span>${v.b != null ? `<span class="ht-rem">${v.k} = ${Math.floor(v.k / v.m)} × ${v.m} + <b>${v.b}</b></span>` : ""}` : `<span class="ht-sum">key mod ${v.m}</span>`}</div>
      <svg class="ht-arrow" viewBox="0 0 40 12" aria-hidden="true"><path d="M2 6h32M28 2l6 4-6 4"/></svg>
      <div class="ht-out">${v.b != null ? `bucket <b>${v.b}</b>` : "bucket ?"}</div></div>`;
    const cols = v.tb.map((c, b) => {
      const on = v.b === b;
      const keys = c.map((x, i) => {
        const seen = on && v.scan != null && i < v.scan, hit = on && v.hit && x === v.k;
        return `${i ? '<i class="ht-link" aria-hidden="true"></i>' : ""}<span class="ht-key${hit ? " hit" : seen ? " seen" : ""}${v.put === x && on ? " new" : ""}" data-k="key${x}">${x}</span>`;
      }).join("");
      return `<div class="ht-col${on ? " on" : ""}${on && v.coll ? " coll" : ""}"><div class="ht-b" data-k="hb${b}"><span class="tnum">${b}</span></div><div class="ht-chain">${keys}${v.gone != null && on ? `<span class="ht-key gone">${v.gone}</span>` : ""}${!c.length && !(v.gone != null && on) ? "<em>empty</em>" : ""}</div>${on && v.coll ? '<span class="ht-tag">collision</span>' : ""}</div>`;
    }).join("");
    const longest = Math.max(...v.tb.map((c) => c.length));
    return `<div class="ht" role="img" aria-label="Hash table with ${v.m} buckets">${mach}<div class="ht-tray" style="--m:${v.m}">${cols}</div>
      <p class="ht-stats"><span>keys <b class="tnum">${v.n}</b></span><span>buckets <b class="tnum">${v.m}</b></span><span>load n / m <b class="tnum">${(v.n / v.m).toFixed(2)}</b></span><span>longest chain <b class="tnum">${longest}</b></span>${v.scan != null ? `<span class="on">keys compared in this bucket <b class="tnum">${v.scan}</b></span>` : ""}</p></div>${scFly(v.fly)}`;
  },
  gen: (n, kind) => ({ keys: kind === "worst" ? dsRange(n).map((x) => x * 64) : dsShuffle(dsRange(n)), m: kind === "worst" ? 64 : Math.max(2, n), find: kind === "worst" ? 64 * n : n - 1, del: kind === "worst" ? 64 * (n - 1) : 0 }),
  count: (I) => {
    const m = I.m, tb = Array.from({ length: m }, () => []), c = { cmp: 0, hash: 0, put: 0 };
    const scan = (k, b) => {
      let i = 0;
      for (const x of tb[b]) {
        c.cmp++;
        if (x === k) return i;
        i++;
      }
      return -1;
    };
    for (const k of I.keys) {
      const b = k % m;
      c.hash++;
      if (scan(k, b) < 0) {
        tb[b].push(k);
        c.put++;
      }
    }
    c.hash++;
    scan(I.find, I.find % m);
    c.hash++;
    const db = I.del % m, at = scan(I.del, db);
    if (at >= 0) {
      tb[db].splice(at, 1);
      c.write = (c.write || 0) + 1;
    }
    c.hash++;
    scan(I.del, I.del % m);
    return c;
  }
});
alDef({
  id: "has-dup",
  group: "Hashing",
  title: "Hash set: spot a repeat",
  blurb: "Keep every number you have seen in a set, and stop at the first one already there.",
  time: "O(n)",
  space: "O(n)",
  ops: "Hash lookups",
  opk: "look",
  cost: "One set lookup and at most one insert per number. Comparing every pair instead would take up to n × (n − 1) / 2 comparisons.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "4, 1, 7, 3, 7, 2", min: 1, max: 14 }],
  rand: () => ({ nums: alRint(8, 1, 15).join(", ") }),
  src: `
def has_duplicate(nums):
    seen = set()               #@init
    for x in nums:             #@loop
        if x in seen:          #@look
            return True        #@found
        seen.add(x)            #@put
    return False               #@none

print(has_duplicate([4, 1, 7, 3, 7, 2]))   #@call`,
  call: (I) => `print(has_duplicate(${pyList(I.nums)}))`,
  java: `
import java.util.*;

public class Main {
    static boolean hasDuplicate(int[] nums) {
        Set<Integer> seen = new HashSet<>();     //@init
        for (int x : nums) {                     //@loop
            if (seen.contains(x)) {              //@look
                return true;                     //@found
            }
            seen.add(x);                         //@put
        }
        return false;                            //@none
    }

    public static void main(String[] args) {
        System.out.println(hasDuplicate(new int[]{4, 1, 7, 3, 7, 2}) ? "True" : "False");  //@call
    }
}`,
  jcall: (I) => `System.out.println(hasDuplicate(${jArr(I.nums)}) ? "True" : "False");`,
  pseudo: `
function has_duplicate(nums)
    seen ← empty set           #@init
    for each x in nums         #@loop
        if x is in seen        #@look
            return true        #@found
        add x to seen          #@put
    return false               #@none

print has_duplicate(nums)      #@call`,
  trace(I, T) {
    const a = I.nums, seen = [];
    const V = (i, x = {}) => Object.assign({ a, i, seen: [...seen] }, x);
    T.s("init", "An empty set. Checking whether something is in a set takes about the same time however big it gets.", { seen: "set()" }, V(-1));
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      T.s("loop", `Next number: ${x}.`, { x }, V(i));
      T.op("look");
      const has = seen.includes(x);
      T.s("look", has ? `${x} is already in seen.` : `Is ${x} in seen? No.`, { x }, V(i, { hit: has ? x : null, miss: !has, fly: [has ? { from: "s" + x, to: "c" + i, text: String(x), cls: "good" } : { from: "c" + i, to: "set", text: x + "?", cls: "out" }] }));
      if (has) {
        T.s("found", "A repeat. Return <b>True</b>.", { x }, V(i, { hit: x, ok: 1 }));
        return "True";
      }
      seen.push(x);
      T.op("put");
      T.g("aux", seen.length);
      T.s("put", `Add ${x} to seen.`, { x, seen: "{" + seen.join(", ") + "}" }, V(i, { added: x, fly: [{ from: "c" + i, to: "s" + x, text: String(x) }] }));
    }
    T.s("none", "Every number is different. Return <b>False</b>.", {}, V(-1));
    return "False";
  },
  view(v) {
    const cls = {}, ptr = {};
    v.a.forEach((_, k) => {
      if (k < v.i) cls[k] = "seen";
    });
    if (v.i >= 0) {
      alAdd(cls, v.i, v.ok ? "bad" : "cur");
      alPtr(ptr, v.i, "x");
    }
    return alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + scFly(v.fly) + `<div class="ds-set" data-k="set" role="img" aria-label="Set"><span class="ds-set-h">seen</span>${v.seen.length ? v.seen.map((x) => `<b data-k="s${x}" class="${x === v.hit ? "hit" : ""}${x === v.added ? " new" : ""}">${x}</b>`).join("") : "<em>empty</em>"}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "best" && n >= 2 ? [1, 1, ...dsRange(n - 2)] : dsShuffle(dsRange(n)) }),
  count: (I) => {
    const s = /* @__PURE__ */ new Set(), c = { look: 0, put: 0, aux: 0 };
    for (const x of I.nums) {
      c.look++;
      if (s.has(x)) return c;
      s.add(x);
      c.put++;
      c.aux = s.size;
    }
    return c;
  }
});
alDef({
  id: "freq-count",
  group: "Hashing",
  title: "Frequency counting",
  blurb: "Count how often each letter appears with one dictionary and one pass.",
  time: "O(n)",
  space: "O(k)",
  ops: "Hash lookups",
  opk: "look",
  cost: "One lookup and one write per character. The dictionary holds one entry per different character (k), however long the text.",
  inputs: [{ k: "text", label: "Text (letters)", type: "str", def: "mississippi", max: 20, re: /^[a-z]+$/, reMsg: "lowercase letters only" }],
  rand: () => {
    const w = ["banana", "abracadabra", "committee", "bookkeeper", "parallel", "assessment", "hippopotamus"];
    return { text: w[Math.floor(Math.random() * w.length)] };
  },
  src: `
def counts(text):
    freq = {}                             #@init
    for ch in text:                       #@loop
        freq[ch] = freq.get(ch, 0) + 1    #@inc
    return freq                           #@ret

freq = counts("mississippi")              #@call
top = max(freq, key=freq.get)
print(top, freq[top])`,
  call: (I) => `freq = counts("${I.text}")
top = max(freq, key=freq.get)
print(top, freq[top])`,
  java: `
import java.util.*;

public class Main {
    static Map<Character, Integer> counts(String text) {
        Map<Character, Integer> freq = new LinkedHashMap<>();   //@init
        for (char ch : text.toCharArray()) {                    //@loop
            freq.put(ch, freq.getOrDefault(ch, 0) + 1);         //@inc
        }
        return freq;                                            //@ret
    }

    public static void main(String[] args) {
        Map<Character, Integer> freq = counts("mississippi");   //@call
        char top = 0; int best = 0;
        for (Map.Entry<Character, Integer> e : freq.entrySet()) if (e.getValue() > best) { top = e.getKey(); best = e.getValue(); }
        System.out.println(top + " " + best);
    }
}`,
  jcall: (I) => `Map<Character, Integer> freq = counts("${I.text}");`,
  pseudo: `
function counts(text)
    freq ← empty map                      #@init
    for each character ch of text         #@loop
        freq[ch] ← (freq[ch] or 0) + 1    #@inc
    return freq                           #@ret

print the most common character and its count   #@call`,
  trace(I, T) {
    const s = [...I.text], f = /* @__PURE__ */ new Map();
    const V = (i, x = {}) => Object.assign({ s, i, f: [...f] }, x);
    T.s("init", "An empty dictionary: character → how many times seen.", { freq: "{}" }, V(-1));
    s.forEach((ch, i) => {
      T.s("loop", `Next letter: '${ch}'.`, { ch: `'${ch}'` }, V(i));
      const old = f.get(ch) || 0;
      T.op("look");
      f.set(ch, old + 1);
      T.op("put");
      T.g("aux", f.size);
      T.s("inc", old ? `'${ch}' was seen ${old} time${old > 1 ? "s" : ""}: now <b>${old + 1}</b>.` : `First '${ch}': get gives the default 0, so it becomes <b>1</b>.`, { ch: `'${ch}'`, count: old + 1 }, V(i, { up: ch, fly: [{ from: "c" + i, to: "h" + ch, text: "+1" }] }));
    });
    let top = null, best = 0;
    for (const [k, x] of f) if (x > best) {
      top = k;
      best = x;
    }
    T.s("ret", `${f.size} different characters in ${s.length}.`, {}, V(-1));
    T.s("call", `The most common is '${top}', ${best} times. print shows <b>${top} ${best}</b>.`, {}, V(-1, { up: top }));
    return top + " " + best;
  },
  view(v) {
    const cls = {}, ptr = {};
    v.s.forEach((_, k) => {
      if (k < v.i) cls[k] = "seen";
    });
    if (v.i >= 0) {
      alAdd(cls, v.i, "cur");
      alPtr(ptr, v.i, "ch");
    }
    const max = Math.max(1, ...v.f.map((e) => e[1]));
    return alCells(v.s, { cls, ptr, label: "Text", small: 1, keys: v.s.map((_, k) => "c" + k) }) + scFly(v.fly) + `<div class="ds-hist" role="img" aria-label="Counts">` + (v.f.length ? v.f.map(([k, x]) => `<div data-k="h${esc(k)}" class="ds-hrow${k === v.up ? " on" : ""}"><code>'${esc(k)}'</code><span><i style="width:${Math.round(100 * x / max)}%"></i></span><b>${x}</b></div>`).join("") : "<em>empty</em>") + `</div>`;
  },
  gen: (n) => ({ text: Array.from({ length: n }, () => "abcdefghij"[Math.floor(Math.random() * 10)]).join("") }),
  count: (I) => {
    const f = new Set(I.text);
    return { look: I.text.length, put: I.text.length, aux: f.size };
  }
});
alDef({
  id: "linear-search",
  group: "Searching",
  title: "Linear search",
  blurb: "Check each item in turn until you find the target or run out.",
  time: "O(n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Best case 1 comparison (it is first), worst case n (it is last or missing). It works on any list, sorted or not.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "7, 3, 9, 4, 1, 8", min: 1, max: 16 }, { k: "target", label: "Target", type: "int", def: "1", lo: -999, hi: 999 }],
  rand: () => {
    const a = alRint(10, 1, 50);
    return { nums: a.join(", "), target: String(Math.random() < 0.8 ? a[Math.floor(Math.random() * 10)] : 77) };
  },
  src: `
def linear_search(nums, target):
    for i in range(len(nums)):     #@loop
        if nums[i] == target:      #@cmp
            return i               #@found
    return -1                      #@none

print(linear_search([7, 3, 9, 4, 1, 8], 1))   #@call`,
  call: (I) => `print(linear_search(${pyList(I.nums)}, ${I.target}))`,
  java: `
public class Main {
    static int linearSearch(int[] nums, int target) {
        for (int i = 0; i < nums.length; i++) {     //@loop
            if (nums[i] == target) {                //@cmp
                return i;                           //@found
            }
        }
        return -1;                                  //@none
    }

    public static void main(String[] args) {
        System.out.println(linearSearch(new int[]{7, 3, 9, 4, 1, 8}, 1));  //@call
    }
}`,
  jcall: (I) => `System.out.println(linearSearch(${jArr(I.nums)}, ${I.target}));`,
  pseudo: `
function linear_search(nums, target)
    for i ← 0 to length(nums) − 1     #@loop
        if nums[i] = target           #@cmp
            return i                  #@found
    return −1                         #@none

print linear_search(nums, target)     #@call`,
  trace(I, T) {
    const a = I.nums, t = I.target;
    for (let i = 0; i < a.length; i++) {
      T.s("loop", `Look in box ${i}.`, { i, target: t }, { a, i, t });
      T.op("cmp");
      const eq = a[i] === t;
      T.s("cmp", eq ? `Box ${i} holds ${t}. Found it.` : `Box ${i} holds ${a[i]}, not ${t}. Move on.`, { i, target: t }, { a, i, eq, t, fly: [{ from: "tgt", to: "c" + i, text: String(t), cls: eq ? "good" : "out" }] });
      if (eq) {
        T.s("found", `Return <b>${i}</b> after ${i + 1} comparison${i ? "s" : ""}.`, { i }, { a, i, found: 1, t });
        return String(i);
      }
    }
    T.s("none", `Checked all ${a.length}. Return <b>-1</b>.`, {}, { a, i: a.length, t });
    return "-1";
  },
  view(v) {
    const cls = {}, ptr = {};
    v.a.forEach((_, k) => {
      if (k < v.i) cls[k] = "dim";
    });
    if (v.i < v.a.length) {
      alAdd(cls, v.i, v.found ? "found" : "cur");
      alPtr(ptr, v.i, "i");
    }
    return `<div class="sc-chips">${scChip("tgt", "looking for", v.t)}</div>` + alCells(v.a, { cls, ptr, keys: v.a.map((_, k) => "c" + k) }) + scFly(v.fly);
  },
  gen: (n, kind) => {
    const a = dsRange(n).map((x) => x * 2);
    return { nums: a, target: kind === "worst" ? -1 : kind === "best" ? 0 : a[Math.floor(Math.random() * n)] };
  },
  count: (I) => {
    const i = I.nums.indexOf(I.target);
    return { cmp: i < 0 ? I.nums.length : i + 1 };
  }
});
function dsBound(upper) {
  const fn = upper ? "upper_bound" : "lower_bound", jfn = upper ? "upperBound" : "lowerBound", op = upper ? "<=" : "<", pop = upper ? "≤" : "<";
  return {
    id: upper ? "upper-bound" : "lower-bound",
    group: "Searching",
    title: upper ? "Upper bound" : "Lower bound",
    blurb: upper ? "Binary search for the first position holding a value bigger than the target." : "Binary search for the first position holding a value at least the target.",
    time: "O(log n)",
    space: "O(1)",
    ops: "Comparisons",
    opk: "cmp",
    cost: "The range [lo, hi) halves with every comparison and the loop never stops early, so it always takes about log₂ n comparisons. Duplicates do not slow it down.",
    inputs: [{ k: "nums", label: "Sorted numbers", type: "ints", def: "1, 3, 3, 3, 5, 8, 9", min: 1, max: 16, sorted: true }, { k: "target", label: "Target", type: "int", def: "3", lo: -999, hi: 999 }],
    rand: () => {
      const a = alRint(11, 1, 12).sort((x, y) => x - y);
      return { nums: a.join(", "), target: String(a[Math.floor(Math.random() * 11)]) };
    },
    src: `
def ${fn}(nums, target):
    lo, hi = 0, len(nums)              #@init
    while lo < hi:                     #@loop
        mid = (lo + hi) // 2           #@mid
        if nums[mid] ${op} target:${" ".repeat(upper ? 7 : 8)}#@cmp
            lo = mid + 1               #@right
        else:
            hi = mid                   #@left
    return lo                          #@ret

print(${fn}([1, 3, 3, 3, 5, 8, 9], 3))  #@call`,
    call: (I) => `print(${fn}(${pyList(I.nums)}, ${I.target}))`,
    java: `
public class Main {
    static int ${jfn}(int[] nums, int target) {
        int lo = 0, hi = nums.length;          //@init
        while (lo < hi) {                      //@loop
            int mid = lo + (hi - lo) / 2;      //@mid
            if (nums[mid] ${op} target) {${" ".repeat(upper ? 9 : 10)}//@cmp
                lo = mid + 1;                  //@right
            } else {
                hi = mid;                      //@left
            }
        }
        return lo;                             //@ret
    }

    public static void main(String[] args) {
        System.out.println(${jfn}(new int[]{1, 3, 3, 3, 5, 8, 9}, 3));  //@call
    }
}`,
    jcall: (I) => `System.out.println(${jfn}(${jArr(I.nums)}, ${I.target}));`,
    pseudo: `
function ${fn}(nums, target)            (nums is sorted)
    lo ← 0, hi ← length(nums)           #@init
    while lo < hi                       #@loop
        mid ← ⌊(lo + hi) / 2⌋           #@mid
        if nums[mid] ${pop} target${" ".repeat(10)}#@cmp
            lo ← mid + 1                #@right
        else
            hi ← mid                    #@left
    return lo                           #@ret

print ${fn}(nums, target)               #@call`,
    trace(I, T) {
      const a = I.nums, t = I.target;
      let lo = 0, hi = a.length, mid = null;
      const V = (x = {}) => Object.assign({ a, lo, hi, mid }, x);
      T.s("init", `The answer is one of the ${hi + 1} positions from 0 to ${hi}. Position ${hi} means "after the last box".`, { lo, hi, target: t }, V());
      for (; ; ) {
        const go = lo < hi;
        T.s("loop", go ? `${hi - lo} position${hi - lo > 1 ? "s" : ""} still possible.` : `Only position ${lo} is left. That is the answer.`, { lo, hi }, V());
        if (!go) break;
        mid = Math.floor((lo + hi) / 2);
        T.s("mid", `Jump to the middle of what is left: box <b>${mid}</b>.`, { lo, hi, mid }, V());
        T.op("cmp");
        const c = upper ? a[mid] <= t : a[mid] < t;
        T.s("cmp", c ? `${a[mid]} ${pop} ${t}: the answer is after mid.` : `${a[mid]} ${upper ? ">" : "≥"} ${t}: mid could be the answer, or something left of it.`, { lo, hi, mid }, V());
        if (c) {
          lo = mid + 1;
          T.s("right", `Cross out box ${mid} and everything before it. Now positions ${lo} to ${hi} are left.`, { lo, hi, mid }, V());
        } else {
          hi = mid;
          T.s("left", `Cross out everything after box ${mid}, but keep box ${mid}: it may be the answer.`, { lo, hi, mid }, V());
        }
      }
      T.s("ret", `Return <b>${lo}</b>: ${lo < a.length ? `nums[${lo}] = ${a[lo]} is the first value ${upper ? ">" : "≥"} ${t}` : `every value is ${upper ? "≤" : "<"} ${t}, so the answer is the end`}.`, { lo }, V({ mid: null, ans: lo }));
      T.s("call", `print shows <b>${lo}</b>.`, {}, V({ mid: null, ans: lo }));
      return String(lo);
    },
    view(v) {
      const cls = {}, ptr = {}, a = [...v.a, ""];
      a.forEach((_, k) => {
        if (k < v.lo || k > v.hi) cls[k] = "dim";
      });
      alAdd(cls, a.length - 1, "end");
      if (v.lo <= v.a.length) alPtr(ptr, v.lo, "lo");
      alPtr(ptr, v.hi, "hi");
      if (v.mid != null) {
        alAdd(cls, v.mid, "cur");
        alPtr(ptr, v.mid, "mid");
      }
      if (v.ans != null) alAdd(cls, v.ans, "found");
      return alCells(a, { cls, ptr, label: "Sorted list, with the end position after it" }) + `<p class="al-legend">the dashed box is the position after the end</p>`;
    },
    gen: (n, kind) => ({ nums: dsRange(n).map((x) => Math.floor(x / 3)), target: kind === "worst" ? n : Math.floor(Math.random() * n / 3) }),
    count: (I) => {
      const a = I.nums;
      let lo = 0, hi = a.length, c = 0;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        c++;
        if (upper ? a[mid] <= I.target : a[mid] < I.target) lo = mid + 1;
        else hi = mid;
      }
      return { cmp: c };
    }
  };
}
alDef(dsBound(false));
alDef(dsBound(true));
alDef({
  id: "bubble-sort",
  group: "Sorting",
  title: "Bubble sort",
  blurb: "Swap neighbours that are out of order; the biggest value bubbles to the end each pass.",
  time: "O(n²)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Pass k compares n − k pairs: (n − 1) + (n − 2) + … + 1 = n(n − 1)/2. On an already sorted list the first pass makes no swap and it stops after n − 1 comparisons.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "5, 1, 4, 2, 8", min: 1, max: 12, lo: 0, hi: 99 }],
  rand: () => ({ nums: alRint(8, 1, 40).join(", ") }),
  src: `
def bubble_sort(nums):
    n = len(nums)                                         #@init
    for end in range(n - 1, 0, -1):                       #@pass
        swapped = False                                   #@flag
        for i in range(end):                              #@loop
            if nums[i] > nums[i + 1]:                     #@cmp
                nums[i], nums[i + 1] = nums[i + 1], nums[i]   #@swap
                swapped = True                            #@set
        if not swapped:                                   #@early
            break                                         #@stop
    return nums                                           #@ret

print(bubble_sort([5, 1, 4, 2, 8]))                       #@call`,
  call: (I) => `print(bubble_sort(${pyList(I.nums)}))`,
  java: `
import java.util.*;

public class Main {
    static int[] bubbleSort(int[] nums) {
        int n = nums.length;                                  //@init
        for (int end = n - 1; end > 0; end--) {               //@pass
            boolean swapped = false;                          //@flag
            for (int i = 0; i < end; i++) {                   //@loop
                if (nums[i] > nums[i + 1]) {                  //@cmp
                    int t = nums[i]; nums[i] = nums[i + 1]; nums[i + 1] = t;   //@swap
                    swapped = true;                           //@set
                }
            }
            if (!swapped) {                                   //@early
                break;                                        //@stop
            }
        }
        return nums;                                          //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(bubbleSort(new int[]{5, 1, 4, 2, 8})));  //@call
    }
}`,
  jcall: (I) => `System.out.println(Arrays.toString(bubbleSort(${jArr(I.nums)})));`,
  pseudo: `
function bubble_sort(nums)
    n ← length(nums)                       #@init
    for end ← n − 1 down to 1              #@pass
        swapped ← false                    #@flag
        for i ← 0 to end − 1               #@loop
            if nums[i] > nums[i + 1]       #@cmp
                swap nums[i] and nums[i + 1]   #@swap
                swapped ← true             #@set
        if not swapped                     #@early
            stop: the list is sorted       #@stop
    return nums                            #@ret

print bubble_sort(nums)                    #@call`,
  trace(I, T) {
    const a = [...I.nums], ids = a.map((_, i) => i), n = a.length;
    let done = n;
    const V = (x = {}) => Object.assign({ a: [...a], ids: [...ids], done }, x);
    T.s("init", `${n} numbers to sort. Big ones will bubble to the right, one pass at a time.`, { n }, V());
    for (let end = n - 1; end > 0; end--) {
      T.s("pass", `Pass: compare neighbours up to index ${end}. After it, index ${end} holds the right value.`, { end }, V({ end }));
      let sw = false;
      T.s("flag", "No swaps yet this pass.", { end, swapped: "False" }, V({ end }));
      for (let i = 0; i < end; i++) {
        T.s("loop", `Look at boxes ${i} and ${i + 1}.`, { end, i }, V({ end, i }));
        T.op("cmp");
        const gt = a[i] > a[i + 1];
        T.s("cmp", gt ? `${a[i]} > ${a[i + 1]}: out of order.` : `${a[i]} ≤ ${a[i + 1]}: fine.`, { end, i }, V({ end, i, pair: 1 }));
        if (gt) {
          [a[i], a[i + 1]] = [a[i + 1], a[i]];
          [ids[i], ids[i + 1]] = [ids[i + 1], ids[i]];
          T.op("swap");
          sw = true;
          T.s("swap", `Swap them: ${a[i]}, ${a[i + 1]}.`, { end, i }, V({ end, i, pair: 1, sw: 1 }));
          T.s("set", "Note that this pass made a swap.", { end, i, swapped: "True" }, V({ end, i }));
        }
      }
      done = end;
      T.s("early", sw ? `${a[end]} is in its final place.` : "A whole pass without a swap: everything is in order.", { end, swapped: sw ? "True" : "False" }, V());
      if (!sw) {
        done = 0;
        T.s("stop", "Stop early.", {}, V());
        break;
      }
    }
    done = 0;
    T.s("ret", `Sorted: ${pyList(a)}.`, { nums: pyList(a) }, V());
    T.s("call", `print shows <b>${pyList(a)}</b>.`, {}, V());
    return pyList(a);
  },
  view(v) {
    const cls = {}, ptr = {};
    v.a.forEach((_, k) => {
      if (k >= v.done) cls[k] = "done";
    });
    if (v.i != null) {
      alAdd(cls, v.i, v.sw ? "swap" : "cur");
      alAdd(cls, v.i + 1, v.sw ? "swap" : "cur");
      alPtr(ptr, v.i, "i");
      alPtr(ptr, v.i + 1, "i+1");
    }
    if (v.end != null) alPtr(ptr, v.end, "end");
    return alBars(v.a, { cls, ptr, ids: v.ids }) + `<p class="al-legend"><span class="lg done"></span>in its final place <span class="lg active"></span>being compared</p>`;
  },
  gen: (n, kind) => ({ nums: kind === "best" ? dsRange(n) : kind === "worst" ? dsRange(n).reverse() : dsRand(n, 0, 999) }),
  count: (I) => {
    const a = [...I.nums], c = { cmp: 0, swap: 0 };
    for (let end = a.length - 1; end > 0; end--) {
      let sw = false;
      for (let i = 0; i < end; i++) {
        c.cmp++;
        if (a[i] > a[i + 1]) {
          [a[i], a[i + 1]] = [a[i + 1], a[i]];
          c.swap++;
          sw = true;
        }
      }
      if (!sw) break;
    }
    return c;
  }
});
alDef({
  id: "selection-sort",
  group: "Sorting",
  title: "Selection sort",
  blurb: "Find the smallest value left and swap it to the front, one position at a time.",
  time: "O(n²)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "It always scans the whole unsorted part: n(n − 1)/2 comparisons, even on a sorted list. It makes at most n − 1 swaps, which helps when writing is expensive.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "29, 10, 14, 37, 13", min: 1, max: 12, lo: 0, hi: 99 }],
  rand: () => ({ nums: alRint(8, 1, 40).join(", ") }),
  src: `
def selection_sort(nums):
    for i in range(len(nums) - 1):               #@pass
        m = i                                    #@init
        for j in range(i + 1, len(nums)):        #@loop
            if nums[j] < nums[m]:                #@cmp
                m = j                            #@set
        nums[i], nums[m] = nums[m], nums[i]      #@swap
    return nums                                  #@ret

print(selection_sort([29, 10, 14, 37, 13]))      #@call`,
  call: (I) => `print(selection_sort(${pyList(I.nums)}))`,
  java: `
import java.util.*;

public class Main {
    static int[] selectionSort(int[] nums) {
        for (int i = 0; i < nums.length - 1; i++) {          //@pass
            int m = i;                                       //@init
            for (int j = i + 1; j < nums.length; j++) {      //@loop
                if (nums[j] < nums[m]) {                     //@cmp
                    m = j;                                   //@set
                }
            }
            int t = nums[i]; nums[i] = nums[m]; nums[m] = t; //@swap
        }
        return nums;                                         //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(selectionSort(new int[]{29, 10, 14, 37, 13})));  //@call
    }
}`,
  jcall: (I) => `System.out.println(Arrays.toString(selectionSort(${jArr(I.nums)})));`,
  pseudo: `
function selection_sort(nums)
    for i ← 0 to length(nums) − 2            #@pass
        m ← i                                #@init
        for j ← i + 1 to length(nums) − 1    #@loop
            if nums[j] < nums[m]             #@cmp
                m ← j                        #@set
        swap nums[i] and nums[m]             #@swap
    return nums                              #@ret

print selection_sort(nums)                   #@call`,
  trace(I, T) {
    const a = [...I.nums], ids = a.map((_, i) => i), n = a.length;
    const V = (x = {}) => Object.assign({ a: [...a], ids: [...ids] }, x);
    for (let i = 0; i < n - 1; i++) {
      T.s("pass", `Position ${i}: find the smallest value from here to the end.`, { i }, V({ i, done: i }));
      let m = i;
      T.s("init", `Smallest so far: ${a[m]} at index ${m}.`, { i, m }, V({ i, m, done: i }));
      for (let j = i + 1; j < n; j++) {
        T.s("loop", `Check box ${j}.`, { i, m, j }, V({ i, m, j, done: i }));
        T.op("cmp");
        const lt = a[j] < a[m];
        T.s("cmp", lt ? `${a[j]} < ${a[m]}.` : `${a[j]} ≥ ${a[m]}.`, { i, m, j }, V({ i, m, j, done: i }));
        if (lt) {
          m = j;
          T.s("set", `New smallest: ${a[m]} at index ${m}.`, { i, m, j }, V({ i, m, done: i }));
        }
      }
      [a[i], a[m]] = [a[m], a[i]];
      [ids[i], ids[m]] = [ids[m], ids[i]];
      T.op("swap");
      T.s("swap", m === i ? `${a[i]} is already in place (a swap with itself).` : `Swap ${a[i]} to index ${i}.`, { i, m }, V({ i, sw: m, done: i + 1 }));
    }
    T.s("ret", `Sorted: ${pyList(a)}.`, { nums: pyList(a) }, V({ done: n }));
    T.s("call", `print shows <b>${pyList(a)}</b>.`, {}, V({ done: n }));
    return pyList(a);
  },
  view(v) {
    const cls = {}, ptr = {};
    v.a.forEach((_, k) => {
      if (k < v.done) cls[k] = "done";
    });
    if (v.i != null && v.done <= v.i) alPtr(ptr, v.i, "i");
    if (v.m != null) {
      alAdd(cls, v.m, "best");
      alPtr(ptr, v.m, "m");
    }
    if (v.j != null) {
      alAdd(cls, v.j, "cur");
      alPtr(ptr, v.j, "j");
    }
    if (v.sw != null) {
      alAdd(cls, v.sw, "swap");
      alAdd(cls, v.i, "swap");
    }
    return alBars(v.a, { cls, ptr, ids: v.ids }) + `<p class="al-legend"><span class="lg done"></span>sorted part <span class="lg best"></span>smallest so far</p>`;
  },
  gen: (n, kind) => ({ nums: kind === "best" ? dsRange(n) : kind === "worst" ? dsRange(n).reverse() : dsRand(n, 0, 999) }),
  count: (I) => {
    const n = I.nums.length;
    return n < 2 ? {} : { cmp: n * (n - 1) / 2, swap: n - 1 };
  }
});
function msTree(n) {
  const nodes = [];
  (function b(lo, hi, d) {
    const id = nodes.length;
    nodes.push({ id, lo, hi, d, kids: [] });
    if (hi - lo > 1) {
      const mid = lo + Math.floor((hi - lo) / 2);
      nodes[id].kids = [b(lo, mid, d + 1), b(mid, hi, d + 1)];
    }
    return id;
  })(0, n, 0);
  return nodes;
}
alDef({
  id: "merge-sort",
  group: "Sorting",
  title: "Merge sort",
  blurb: "Split the list in half until pieces have one value, then merge sorted pieces back together.",
  time: "O(n log n)",
  space: "O(n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Halving reaches pieces of one after log₂ n levels. Merging all the pieces on one level touches every value once, about n comparisons. So about n × log₂ n in total, whatever the order. The merged lists need n extra slots.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "38, 27, 43, 3, 9, 82, 10", min: 1, max: 12, lo: 0, hi: 99 }],
  rand: () => ({ nums: alRint(8, 1, 99).join(", ") }),
  src: `
def merge_sort(nums):
    if len(nums) <= 1:                             #@base
        return nums                                #@baseret
    mid = len(nums) // 2                           #@split
    left = merge_sort(nums[:mid])                  #@left
    right = merge_sort(nums[mid:])                 #@right
    out, i, j = [], 0, 0                           #@merge
    while i < len(left) and j < len(right):        #@loop
        if left[i] <= right[j]:                    #@cmp
            out.append(left[i]); i += 1            #@takel
        else:
            out.append(right[j]); j += 1           #@taker
    out += left[i:] + right[j:]                    #@rest
    return out                                     #@ret

print(merge_sort([38, 27, 43, 3, 9, 82, 10]))      #@call`,
  call: (I) => `print(merge_sort(${pyList(I.nums)}))`,
  java: `
import java.util.*;

public class Main {
    static int[] mergeSort(int[] nums) {
        if (nums.length <= 1) {                                     //@base
            return nums;                                            //@baseret
        }
        int mid = nums.length / 2;                                  //@split
        int[] left = mergeSort(Arrays.copyOfRange(nums, 0, mid));   //@left
        int[] right = mergeSort(Arrays.copyOfRange(nums, mid, nums.length));   //@right
        int[] out = new int[nums.length]; int i = 0, j = 0, k = 0;  //@merge
        while (i < left.length && j < right.length) {               //@loop
            if (left[i] <= right[j]) {                              //@cmp
                out[k++] = left[i++];                               //@takel
            } else {
                out[k++] = right[j++];                              //@taker
            }
        }
        while (i < left.length) out[k++] = left[i++];               //@rest
        while (j < right.length) out[k++] = right[j++];
        return out;                                                 //@ret
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(mergeSort(new int[]{38, 27, 43, 3, 9, 82, 10})));  //@call
    }
}`,
  jcall: (I) => `System.out.println(Arrays.toString(mergeSort(${jArr(I.nums)})));`,
  pseudo: `
function merge_sort(nums)
    if length(nums) ≤ 1                       #@base
        return nums                           #@baseret
    mid ← ⌊length(nums) / 2⌋                  #@split
    left ← merge_sort(first half)             #@left
    right ← merge_sort(second half)           #@right
    out ← empty, i ← 0, j ← 0                 #@merge
    while both halves have values left        #@loop
        if left[i] ≤ right[j]                 #@cmp
            take left[i] into out             #@takel
        else
            take right[j] into out            #@taker
    append whatever is left over              #@rest
    return out                                #@ret

print merge_sort(nums)                        #@call`,
  trace(I, T) {
    const n = I.nums.length, N = msTree(n), val = N.map((x) => I.nums.slice(x.lo, x.hi)), st = N.map(() => "idle");
    let depth = 0;
    const V = (x = {}) => Object.assign({ n, nums: I.nums, val: val.map((a) => [...a]), st: [...st] }, x);
    const nm = (id) => `[${val[id].join(", ")}]`;
    function sort(id) {
      depth++;
      T.op("call");
      T.g("depth", depth);
      st[id] = "active";
      const x = N[id], len = x.hi - x.lo;
      T.s("base", `Sort ${nm(id)}: ${len} value${len === 1 ? "" : "s"}.`, { nums: nm(id), depth }, V({ cur: id }));
      if (len <= 1) {
        st[id] = "done";
        T.s("baseret", "One value (or none) is already sorted. Return it.", { nums: nm(id) }, V({ cur: id }));
        depth--;
        return;
      }
      const mid = Math.floor(len / 2);
      T.s("split", `Cut it in the middle: ${mid} on the left, ${len - mid} on the right.`, { mid }, V({ cur: id }));
      st[id] = "wait";
      T.s("left", `Sort the left half ${nm(x.kids[0])} first.`, { mid }, V({ cur: id }));
      sort(x.kids[0]);
      st[id] = "active";
      T.s("right", `Left half sorted: ${nm(x.kids[0])}. Now the right half ${nm(x.kids[1])}.`, { left: nm(x.kids[0]) }, V({ cur: id }));
      st[id] = "wait";
      sort(x.kids[1]);
      st[id] = "merging";
      const L = val[x.kids[0]], R = val[x.kids[1]], out = [];
      let i = 0, j = 0;
      const MV = (o = {}) => V(Object.assign({ cur: id, L: x.kids[0], R: x.kids[1], i, j, out: [...out] }, o));
      const mv = () => ({ left: pyList(L), right: pyList(R), i, j, out: pyList(out) });
      T.s("merge", `Both halves are sorted. Merge them: repeatedly take the smaller front value.`, mv(), MV());
      for (; ; ) {
        const go = i < L.length && j < R.length;
        T.s("loop", go ? `Compare the fronts: ${L[i]} and ${R[j]}.` : `One half is used up.`, mv(), MV());
        if (!go) break;
        T.op("cmp");
        const le = L[i] <= R[j];
        T.s("cmp", le ? `${L[i]} ≤ ${R[j]}: take from the left.` : `${L[i]} > ${R[j]}: take from the right.`, mv(), MV({ pick: le ? "L" : "R" }));
        if (le) {
          out.push(L[i++]);
          T.op("write");
          T.s("takel", `Take ${out[out.length - 1]} from the left. The merged list is now ${pyList(out)}.`, mv(), MV({ fly: [{ from: `m${x.kids[0]}-${i - 1}`, to: `m${id}-${out.length - 1}`, text: String(out[out.length - 1]) }] }));
        } else {
          out.push(R[j++]);
          T.op("write");
          T.s("taker", `Take ${out[out.length - 1]} from the right. The merged list is now ${pyList(out)}.`, mv(), MV({ fly: [{ from: `m${x.kids[1]}-${j - 1}`, to: `m${id}-${out.length - 1}`, text: String(out[out.length - 1]) }] }));
        }
      }
      const rest = [...L.slice(i), ...R.slice(j)], o0 = out.length, from = i < L.length ? [x.kids[0], i] : [x.kids[1], j];
      rest.forEach((v) => {
        out.push(v);
        T.op("write");
      });
      T.s("rest", rest.length ? `Copy the leftovers ${pyList(rest)}: they are already in order.` : "Nothing left over.", mv(), MV({ fly: rest.map((r, k) => ({ from: `m${from[0]}-${from[1] + k}`, to: `m${id}-${o0 + k}`, text: String(r) })) }));
      val[id] = out;
      st[id] = "done";
      T.g("aux", n);
      T.s("ret", `This part is sorted: ${nm(id)}. Hand it back up.`, { out: nm(id) }, V({ cur: id }));
      depth--;
    }
    sort(0);
    T.s("call", `print shows <b>${nm(0)}</b>.`, {}, V());
    return nm(0);
  },
  view(v) {
    const N = msTree(v.n), cw = 30, gap = 4, rh = 54, D = Math.max(...N.map((x) => x.d)) + 1, W = v.n * (cw + gap) + 24 + 6 * D;
    let s = `<svg class="al-svg ds-ms" viewBox="0 0 ${W} ${D * rh + 10}" role="img" aria-label="Merge sort, split and merge levels" style="max-width:${Math.max(360, W * 1.25)}px">`;
    N.forEach((x) => {
      const y = 8 + x.d * rh, x0 = 12 + x.lo * (cw + gap) + x.d * 3, st = v.st[x.id];
      const merging = v.cur === x.id && v.out, show = merging ? v.out : v.val[x.id], len = x.hi - x.lo;
      s += `<g class="ds-seg ${st}${v.cur === x.id ? " cur" : ""}"><rect class="ds-segbox" x="${x0 - 3}" y="${y - 3}" width="${len * (cw + gap) - gap + 6 - x.d * 0}" height="${cw + 6}" rx="7"/>`;
      for (let k = 0; k < len; k++) {
        const has = k < show.length, vx = x0 + k * (cw + gap);
        let c = "";
        if (v.L === x.id && k === v.i) c = " ptr";
        if (v.R === x.id && k === v.j) c = " ptr";
        if (v.L === x.id && k < v.i || v.R === x.id && k < v.j) c = " used";
        if (v.pick && (v.pick === "L" && v.L === x.id && k === v.i || v.pick === "R" && v.R === x.id && k === v.j)) c = " pick";
        s += `<rect data-fx="m${x.id}-${k}" class="ds-c${has ? "" : " empty"}${c}" x="${vx}" y="${y}" width="${cw}" height="${cw}" rx="5"/>` + (has ? `<text class="ds-ct" x="${vx + cw / 2}" y="${y + cw / 2 + 4}">${show[k]}</text>` : "");
      }
      s += `</g>`;
    });
    return s + `</svg>${scFly(v.fly)}<p class="al-legend"><span class="lg active"></span>working <span class="lg wait"></span>waiting on its halves <span class="lg done"></span>sorted</p>`;
  },
  gen: (n, kind) => ({ nums: kind === "best" ? dsRange(n) : kind === "worst" ? dsRange(n).reverse() : dsRand(n, 0, 999) }),
  count: (I) => {
    const c = { call: 0, depth: 0, cmp: 0, write: 0, aux: 0 };
    let d = 0;
    (function sort(a) {
      d++;
      c.call++;
      if (d > c.depth) c.depth = d;
      if (a.length <= 1) {
        d--;
        return a;
      }
      const mid = Math.floor(a.length / 2), L = sort(a.slice(0, mid)), R = sort(a.slice(mid)), out = [];
      let i = 0, j = 0;
      while (i < L.length && j < R.length) {
        c.cmp++;
        out.push(L[i] <= R[j] ? L[i++] : R[j++]);
        c.write++;
      }
      while (i < L.length) {
        out.push(L[i++]);
        c.write++;
      }
      while (j < R.length) {
        out.push(R[j++]);
        c.write++;
      }
      c.aux = I.nums.length;
      d--;
      return out;
    })(I.nums);
    if (I.nums.length <= 1) delete c.aux;
    return c;
  }
});
alDef({
  id: "quick-sort",
  group: "Sorting",
  title: "Quick sort",
  blurb: "Pick a pivot, move smaller values before it and bigger ones after, then sort each side.",
  time: "O(n log n) on average",
  space: "O(log n) on average",
  ops: "Comparisons",
  opk: "cmp",
  cost: "When pivots split the range roughly in half there are about log₂ n levels of about n comparisons: n log n. This version picks the last value as pivot, so an already sorted list splits into 0 and n − 1 every time: n(n − 1)/2 comparisons and a call stack n deep. Try 1, 2, 3, 4, 5, 6.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "10, 80, 30, 90, 40, 50, 70", min: 1, max: 12, lo: 0, hi: 99 }],
  rand: () => ({ nums: alRint(8, 1, 99).join(", ") }),
  src: `
def quick_sort(nums, lo, hi):
    if lo >= hi:                                   #@base
        return                                     #@baseret
    pivot = nums[hi]                               #@pivot
    i = lo                                         #@i
    for j in range(lo, hi):                        #@loop
        if nums[j] < pivot:                        #@cmp
            nums[i], nums[j] = nums[j], nums[i]    #@swap
            i += 1                                 #@inc
    nums[i], nums[hi] = nums[hi], nums[i]          #@place
    quick_sort(nums, lo, i - 1)                    #@left
    quick_sort(nums, i + 1, hi)                    #@right

nums = [10, 80, 30, 90, 40, 50, 70]                #@call
quick_sort(nums, 0, len(nums) - 1)
print(nums)`,
  call: (I) => `nums = ${pyList(I.nums)}
quick_sort(nums, 0, len(nums) - 1)
print(nums)`,
  java: `
import java.util.*;

public class Main {
    static void quickSort(int[] nums, int lo, int hi) {
        if (lo >= hi) {                                     //@base
            return;                                         //@baseret
        }
        int pivot = nums[hi];                               //@pivot
        int i = lo;                                         //@i
        for (int j = lo; j < hi; j++) {                     //@loop
            if (nums[j] < pivot) {                          //@cmp
                int t = nums[i]; nums[i] = nums[j]; nums[j] = t;   //@swap
                i++;                                        //@inc
            }
        }
        int t = nums[i]; nums[i] = nums[hi]; nums[hi] = t;  //@place
        quickSort(nums, lo, i - 1);                         //@left
        quickSort(nums, i + 1, hi);                         //@right
    }

    public static void main(String[] args) {
        int[] nums = {10, 80, 30, 90, 40, 50, 70};          //@call
        quickSort(nums, 0, nums.length - 1);
        System.out.println(Arrays.toString(nums));
    }
}`,
  jcall: (I) => `int[] nums = {${I.nums.join(", ")}};`,
  pseudo: `
function quick_sort(nums, lo, hi)
    if lo ≥ hi                                #@base
        return                                #@baseret
    pivot ← nums[hi]                          #@pivot
    i ← lo                                    #@i
    for j ← lo to hi − 1                      #@loop
        if nums[j] < pivot                    #@cmp
            swap nums[i] and nums[j]          #@swap
            i ← i + 1                         #@inc
    swap nums[i] and nums[hi]                 #@place
    quick_sort(nums, lo, i − 1)               #@left
    quick_sort(nums, i + 1, hi)               #@right

quick_sort(nums, 0, length − 1), then print nums   #@call`,
  trace(I, T) {
    const a = [...I.nums], ids = a.map((_, i) => i), done = a.map(() => 0);
    let depth = 0;
    const V = (x = {}) => Object.assign({ a: [...a], ids: [...ids], done: [...done] }, x);
    T.s("call", `Sort the whole list, boxes 0 to ${a.length - 1}.`, {}, V());
    function qs(lo, hi) {
      depth++;
      T.op("call");
      T.g("depth", depth);
      T.s("base", lo >= hi ? `Range ${lo}..${hi} has ${hi < lo ? "no values" : "one value"}.` : `Sort indexes ${lo} to ${hi}.`, { lo, hi, depth }, V({ lo, hi }));
      if (lo >= hi) {
        if (lo === hi) done[lo] = 1;
        T.s("baseret", "Nothing to do.", { lo, hi }, V({ lo, hi }));
        depth--;
        return;
      }
      const p = a[hi];
      T.s("pivot", `Pick the last value, <b>${p}</b>, as the pivot. Everything will be split around it.`, { lo, hi, pivot: p }, V({ lo, hi, pv: hi }));
      let i = lo;
      T.s("i", `The small side starts empty. Its edge is box ${lo}.`, { lo, hi, pivot: p, i }, V({ lo, hi, pv: hi, i }));
      for (let j = lo; j < hi; j++) {
        T.s("loop", `Look at ${a[j]} in box ${j}.`, { pivot: p, i, j }, V({ lo, hi, pv: hi, i, j }));
        T.op("cmp");
        const lt = a[j] < p;
        T.s("cmp", lt ? `${a[j]} < ${p}: it belongs on the small side.` : `${a[j]} ≥ ${p}: leave it on the big side.`, { pivot: p, i, j }, V({ lo, hi, pv: hi, i, j }));
        if (lt) {
          [a[i], a[j]] = [a[j], a[i]];
          [ids[i], ids[j]] = [ids[j], ids[i]];
          T.op("swap");
          T.s("swap", i === j ? `It is already at the edge of the small side.` : `Swap it to box ${i}, the edge of the small side.`, { pivot: p, i, j }, V({ lo, hi, pv: hi, i, j, sw: [i, j] }));
          i++;
          T.s("inc", `The small side grows by one box.`, { pivot: p, i, j }, V({ lo, hi, pv: hi, i, j }));
        }
      }
      [a[i], a[hi]] = [a[hi], a[i]];
      [ids[i], ids[hi]] = [ids[hi], ids[i]];
      T.op("swap");
      done[i] = 1;
      T.s("place", `Put the pivot ${p} at index ${i}. Smaller values are left of it, the rest right: ${p} is in its final place.`, { pivot: p, i }, V({ lo, hi, pv: i, i, sw: [i, hi] }));
      T.s("left", `Sort the left part, ${lo}..${i - 1}.`, { lo, hi: i - 1 }, V({ lo, hi: i - 1 }));
      qs(lo, i - 1);
      T.s("right", `Sort the right part, ${i + 1}..${hi}.`, { lo: i + 1, hi }, V({ lo: i + 1, hi }));
      qs(i + 1, hi);
      depth--;
    }
    qs(0, a.length - 1);
    T.s("call", `print shows <b>${pyList(a)}</b>.`, {}, V());
    return pyList(a);
  },
  view(v) {
    const cls = {}, ptr = {};
    v.a.forEach((_, k) => {
      if (v.done[k]) cls[k] = "done";
      else if (v.lo != null && (k < v.lo || k > v.hi)) cls[k] = "dim";
    });
    if (v.i != null && v.pv != null && v.j != null) for (let k = v.lo; k < v.i; k++) alAdd(cls, k, "small");
    if (v.pv != null) {
      alAdd(cls, v.pv, "pivot");
      alPtr(ptr, v.pv, "pivot");
    }
    if (v.j != null) {
      alAdd(cls, v.j, "cur");
      alPtr(ptr, v.j, "j");
    }
    if (v.i != null && v.i < v.a.length) alPtr(ptr, v.i, "i");
    return alBars(v.a, { cls, ptr, ids: v.ids }) + `<p class="al-legend"><span class="lg pivot"></span>pivot <span class="lg small"></span>smaller than the pivot <span class="lg done"></span>in its final place</p>`;
  },
  gen: (n, kind) => ({ nums: kind === "worst" ? dsRange(n) : dsShuffle(dsRange(n)) }),
  count: (I) => {
    const a = [...I.nums], c = { call: 0, depth: 0, cmp: 0, swap: 0 };
    const st = [[0, a.length - 1, 1]];
    while (st.length) {
      const [lo, hi, d] = st.pop();
      c.call++;
      if (d > c.depth) c.depth = d;
      if (lo >= hi) continue;
      const p = a[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        c.cmp++;
        if (a[j] < p) {
          [a[i], a[j]] = [a[j], a[i]];
          c.swap++;
          i++;
        }
      }
      [a[i], a[hi]] = [a[hi], a[i]];
      c.swap++;
      st.push([i + 1, hi, d + 1], [lo, i - 1, d + 1]);
    }
    return c;
  }
});
alDef({
  id: "fib-memo",
  group: "Dynamic programming",
  title: "Memoization: remember answers",
  blurb: "fib(n) again, but every answer is saved the first time, so each value is worked out only once.",
  time: "O(n)",
  space: "O(n)",
  ops: "Calls",
  opk: "call",
  cost: "Each fib(k) is computed once; every later call for it is a cache hit that returns straight away. That is about 2n calls instead of the roughly 1.6ⁿ of the plain version.",
  inputs: [{ k: "n", label: "n", type: "int", def: "6", lo: 1, hi: 12 }],
  rand: () => ({ n: String(4 + Math.floor(Math.random() * 7)) }),
  src: `
def fib(n, memo):
    if n in memo:                                 #@look
        return memo[n]                            #@hit
    if n < 2:                                     #@base
        return n                                  #@baseret
    memo[n] = fib(n - 1, memo) + fib(n - 2, memo) #@rec
    return memo[n]                                #@ret

print(fib(6, {}))                                 #@call`,
  call: (I) => `print(fib(${I.n}, {}))`,
  java: `
import java.util.*;

public class Main {
    static long fib(int n, Map<Integer, Long> memo) {
        if (memo.containsKey(n)) {                            //@look
            return memo.get(n);                               //@hit
        }
        if (n < 2) {                                          //@base
            return n;                                         //@baseret
        }
        memo.put(n, fib(n - 1, memo) + fib(n - 2, memo));     //@rec
        return memo.get(n);                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(fib(6, new HashMap<>()));          //@call
    }
}`,
  jcall: (I) => `System.out.println(fib(${I.n}, new HashMap<>()));`,
  pseudo: `
function fib(n, memo)
    if memo has n                              #@look
        return memo[n]                         #@hit
    if n < 2                                   #@base
        return n                               #@baseret
    memo[n] ← fib(n − 1, memo) + fib(n − 2, memo)   #@rec
    return memo[n]                             #@ret

print fib(n, empty memo)                       #@call`,
  trace(I, T) {
    const nodes = [];
    const memo = {};
    let leaf = 0;
    (function b(k2, d, p) {
      const id = nodes.length;
      nodes.push({ id, n: k2, d, kids: [], hit: k2 in memo });
      if (p != null) nodes[p].kids.push(id);
      if (k2 in memo || k2 < 2) {
        nodes[id].x = leaf++;
        return k2 in memo ? memo[k2] : k2;
      }
      const r2 = b(k2 - 1, d + 1, id) + b(k2 - 2, d + 1, id);
      memo[k2] = r2;
      nodes[id].x = (nodes[nodes[id].kids[0]].x + nodes[nodes[id].kids[1]].x) / 2;
      return r2;
    })(I.n, 0, null);
    const M = {}, st = nodes.map(() => ""), val = nodes.map(() => null), stack = [];
    let k = 0;
    const V = (x = {}) => Object.assign({ nodes: nodes.map(({ id, n, d, x: x2, kids }) => ({ id, n, d, x: x2, kids })), st: [...st], val: [...val], memo: Object.assign({}, M), N: I.n }, x);
    const vars = () => ({ n: stack.length ? nodes[stack[stack.length - 1]].n : "—", memo: "{" + Object.keys(M).map((x) => `${x}: ${M[x]}`).join(", ") + "}", "stack depth": stack.length });
    T.s("call", `Call fib(${I.n}) with an empty memo.`, vars(), V());
    function call() {
      const id = k++, n = nodes[id].n;
      stack.push(id);
      st[id] = "active";
      T.op("call");
      T.g("depth", stack.length);
      T.op("look");
      const has = n in M;
      T.s("look", has ? `fib(${n}): it is in the memo.` : `fib(${n}): not in the memo yet.`, vars(), V({ hl: has ? n : null }));
      const up = (v) => stack.length > 1 ? [{ from: "n-" + id, to: "n-" + stack[stack.length - 2], text: String(v), cls: "good" }] : null;
      if (has) {
        T.op("hit");
        st[id] = "hit";
        val[id] = M[n];
        T.s("hit", `Cache hit: return ${M[n]} without any more calls.`, vars(), V({ hl: n, fly: [{ from: "m" + n, to: "n-" + id, text: String(M[n]), cls: "good" }] }));
        stack.pop();
        return M[n];
      }
      T.s("base", `Is ${n} < 2? ${n < 2 ? "Yes." : "No."}`, vars(), V());
      if (n < 2) {
        st[id] = "done";
        val[id] = n;
        T.s("baseret", `Return ${n}.`, vars(), V({ fly: up(n) }));
        stack.pop();
        return n;
      }
      st[id] = "wait";
      T.s("rec", `fib(${n}) needs fib(${n - 1}) and fib(${n - 2}).`, vars(), V());
      const a = call(), b = call();
      M[n] = a + b;
      T.op("dp");
      st[id] = "done";
      val[id] = a + b;
      T.s("rec", `Save memo[${n}] = ${a} + ${b} = <b>${a + b}</b>.`, vars(), V({ hl: n, saved: n, fly: [{ from: "n-" + id, to: "m" + n, text: String(a + b) }] }));
      T.s("ret", `Return ${a + b}.`, vars(), V({ fly: up(a + b) }));
      stack.pop();
      return a + b;
    }
    const r = call();
    T.s("call", `print shows <b>${r}</b> after ${nodes.length} calls. Without the memo it would be ${(function c(x) {
      return x < 2 ? 1 : 1 + c(x - 1) + c(x - 2);
    })(I.n)}.`, vars(), V());
    return String(r);
  },
  view(v) {
    const L = Math.max(...v.nodes.map((x) => x.x)) + 1, D = Math.max(...v.nodes.map((x) => x.d)) + 1, dx = 42, dy = 54, W = L * dx + 20, H = D * dy + 24;
    const nodes = v.nodes.map((x) => ({ id: x.id, x: 10 + x.x * dx + dx / 2, y: 22 + x.d * dy, t: String(x.n), sub: v.val[x.id] != null ? "= " + v.val[x.id] : "" }));
    const edges = [];
    v.nodes.forEach((x) => x.kids.forEach((c) => edges.push([x.id, c, v.st[c] === "active" || v.st[c] === "wait" ? "on" : ""])));
    const st = {};
    v.nodes.forEach((x) => {
      st[x.id] = v.st[x.id] === "hit" ? "done hitn" : v.st[x.id] || "idle";
    });
    const memo = Array.from({ length: v.N + 1 }, (_, i) => i);
    return alTreeSvg(nodes, edges, st, { w: W, h: H, r: 14, label: "Calls actually made", max: Math.max(300, W * 1.2), fx: "n-" }) + scFly(v.fly) + `<p class="al-cap">memo</p><div class="ds-memo">${memo.map((i) => `<span data-k="m${i}" class="${i in v.memo ? "has" : ""}${v.hl === i ? " on" : ""}${v.saved === i ? " new" : ""}"><i>${i}</i><b>${i in v.memo ? v.memo[i] : ""}</b></span>`).join("")}</div><p class="al-legend"><span class="lg active"></span>running <span class="lg done"></span>returned <span class="lg hitn"></span>answered from the memo</p>`;
  },
  maxN: 1e3,
  /* count() recurses n deep; bigger n is shown as 'at n = 1,000' */
  gen: (n) => ({ n }),
  count: (I) => {
    const M = {}, c = { call: 0, look: 0, hit: 0, dp: 0, depth: 0 };
    let d = 0;
    (function f(n) {
      d++;
      c.call++;
      if (d > c.depth) c.depth = d;
      c.look++;
      if (n in M) {
        c.hit++;
        d--;
        return M[n];
      }
      if (n < 2) {
        d--;
        return n;
      }
      const r = f(n - 1) + f(n - 2);
      M[n] = r;
      c.dp++;
      d--;
      return r;
    })(I.n);
    return c;
  }
});

// src/js/26c-0-kit.js
import { esc as esc2 } from "lr-shell";
var LX_W = 64;
var LX_H = 46;
function lxEsc(s) {
  return esc2(String(s));
}
function lxEdge(cx, cy, dx, dy, w, h) {
  const ax = Math.abs(dx) || 1e-9, ay = Math.abs(dy) || 1e-9, t = Math.min(w / 2 / ax, h / 2 / ay);
  return [cx + dx * t, cy + dy * t];
}
function lxArrowHead(x, y, fx, fy, s) {
  const a = Math.atan2(y - fy, x - fx), k = s || 9, b = 0.45;
  return `M${(x - k * Math.cos(a - b)).toFixed(1)} ${(y - k * Math.sin(a - b)).toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)} L${(x - k * Math.cos(a + b)).toFixed(1)} ${(y - k * Math.sin(a + b)).toFixed(1)}`;
}
var lxFlags = (f) => `<span class="al-p">${(f || []).map((p) => `<i>${lxEsc(p)}</i>`).join("")}</span>`;
var lxSize = (n) => n.kind === "none" ? [52, 30] : [n.w || LX_W, n.h || LX_H];
function lxScene(nodes, links, o) {
  const by = {};
  nodes.forEach((n) => by[n.id] = n);
  const W = o.w, H = o.h;
  let wires = "";
  links.forEach((L) => {
    const A = by[L.a], B = by[L.b];
    if (!A || !B) return;
    const [aw, ah] = lxSize(A), [bw, bh] = lxSize(B);
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, bend = L.bend || 0;
    const cx = mx - dy / len * bend, cy = my + dx / len * bend;
    const sx = A.kind === "node" || !A.kind ? A.x + aw / 2 - 9 : A.x;
    const [x1, y1] = A.kind === "node" || !A.kind ? [sx, A.y] : lxEdge(A.x, A.y, cx - A.x, cy - A.y, aw, ah);
    const [x2, y2] = lxEdge(B.x, B.y, cx - B.x, cy - B.y, bw + 8, bh + 8);
    const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    wires += `<g class="lx-l ${L.cls || ""}"><path pathLength="100" d="${d}"/><path class="lx-hd" d="${lxArrowHead(x2, y2, cx, cy)}"/>` + (L.label ? `<text class="lx-ll" x="${cx.toFixed(1)}" y="${(cy - 7).toFixed(1)}">${lxEsc(L.label)}</text>` : "") + `</g>`;
  });
  let s = `<div class="lx" style="--W:${W};--H:${H}${o.scale ? ";--s:" + o.scale : ""}" role="img" aria-label="${lxEsc(o.label || "")}">`;
  s += `<svg class="lx-wires" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${o.under || ""}${wires}</svg>`;
  nodes.forEach((n) => {
    const pos = `left:calc(${n.x}*var(--u));top:calc(${n.y}*var(--u))`;
    if (n.kind === "none") {
      s += `<div class="lx-none ${n.cls || ""}" style="${pos}"><span>${lxEsc(n.t || "None")}</span>${lxFlags(n.flags)}</div>`;
      return;
    }
    const [w, h] = lxSize(n), nx = n.kind !== "box" && n.kind !== "slot";
    s += `<div class="lx-node ${n.kind || "node"} ${n.cls || ""}" style="${pos};--w:${w};--h:${h}">
      ${n.top ? `<span class="lx-top">${lxEsc(n.top)}</span>` : ""}
      <div class="lx-blk" data-k="${lxEsc(n.k != null ? n.k : n.id)}"><span class="lx-v">${lxEsc(n.t)}</span>${nx ? '<span class="lx-nx"><i></i></span>' : ""}</div>
      ${n.sub != null && n.sub !== "" ? `<span class="lx-sub">${lxEsc(n.sub)}</span>` : ""}
      ${lxFlags(n.flags)}</div>`;
  });
  s += `</div>`;
  if (o.key) s += `<p class="lx-key">${o.key.map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join("")}</p>`;
  return s + (o.extra || "");
}
function lxRow(vals, o = {}) {
  const gap = o.gap || 104, x0 = o.x0 || 52, y = o.y || 46, nodes = [], links = [], ids = o.ids || vals.map((_, i) => i);
  vals.forEach((v, i) => nodes.push({ id: "n" + ids[i], k: (o.kp || "n") + ids[i], x: x0 + i * gap, y, t: v, cls: (o.cls || {})[i] || "", flags: (o.ptr || {})[i] || [], top: i === (o.head == null ? 0 : o.head) ? o.headName || "head" : "" }));
  if (o.none !== false) nodes.push({ id: "none", kind: "none", x: x0 + vals.length * gap - 14, y, flags: (o.ptr || {})[vals.length] || [] });
  vals.forEach((_, i) => {
    if (i + 1 < vals.length || o.none !== false) links.push({ a: "n" + ids[i], b: i + 1 < vals.length ? "n" + ids[i + 1] : "none", cls: (o.lcls || {})[i] || "" });
  });
  return { nodes, links, w: x0 + vals.length * gap + (o.none !== false ? 20 : -30), h: y + 74 };
}
function lxRingPos(k, R) {
  const r = R || Math.max(110, k * 22), c = r + 66;
  return { R: r, cx: c, cy: c - 6, W: 2 * c, H: 2 * c, at: (i) => {
    const a = -Math.PI / 2 + 2 * Math.PI * i / k;
    return [c + r * Math.cos(a), c - 6 + r * Math.sin(a), a];
  } };
}
function lxRing(slots, o = {}) {
  const k = slots.length, P = lxRingPos(k, o.r), nodes = [];
  slots.forEach((v, i) => {
    const [x, y] = P.at(i), empty = v == null || v === "";
    nodes.push({ id: "s" + i, k: o.keys ? o.keys[i] : "v" + i + ":" + v, kind: "slot", x, y, w: 58, h: 46, t: empty ? "" : v, cls: (empty ? "empty " : "") + ((o.cls || {})[i] || ""), flags: (o.ptr || {})[i] || [], top: o.idx === false ? "" : String(i) });
  });
  let under = `<circle class="lx-track" cx="${P.cx}" cy="${P.cy}" r="${P.R}"/>`;
  for (let i = 0; i < k; i++) {
    const a = -Math.PI / 2 + 2 * Math.PI * (i + 0.5) / k, x = P.cx + P.R * Math.cos(a), y = P.cy + P.R * Math.sin(a);
    under += `<path class="lx-tick" d="${lxArrowHead(x, y, P.cx + P.R * Math.cos(a - 0.1), P.cy + P.R * Math.sin(a - 0.1), 8)}"/>`;
  }
  if (o.centre) under += `<text class="lx-cen" x="${P.cx}" y="${P.cy - 4}">${lxEsc(o.centre[0])}</text><text class="lx-cen2" x="${P.cx}" y="${P.cy + 20}">${lxEsc(o.centre[1] || "")}</text>`;
  return lxScene(nodes, [], { w: P.W, h: P.H, label: o.label, under, key: o.key, extra: o.extra, scale: o.scale || 0.66 });
}
function lxTray(label, a, o = {}) {
  return `<div class="lx-tray"><p class="lx-th">${label}${o.sub ? ` <span>${o.sub}</span>` : ""}</p>${alCells(a.length ? a : [""], { cls: a.length ? o.cls || {} : { 0: "hole" }, ptr: o.ptr || {}, label, noIdx: !a.length || o.noIdx, keys: a.length ? o.keys : null, small: o.small })}</div>`;
}
var lxOut = (label, a, o = {}) => `<p class="lx-out"><span class="lx-oh">${label}</span>${a.length ? a.map((x, i) => `<b class="${i === a.length - 1 && o.fresh ? "new" : ""}"${o.keys ? ` data-k="${lxEsc(o.keys[i])}"` : ""}>${lxEsc(x)}</b>`).join("") : "<em>nothing yet</em>"}</p>`;
var lxTokens = (s) => String(s).trim().split(/\s+/).filter(Boolean);
function lxLinked(v, o = {}) {
  const by = {};
  v.ns.forEach((n) => by[n.id] = n);
  const order = [], seen = {};
  let c = v.start;
  while (c != null && by[c] && !seen[c]) {
    seen[c] = 1;
    order.push(c);
    c = by[c].nx;
  }
  const cyc = c != null && seen[c];
  const gap = o.gap || 104, x0 = 52, y = 50, pos = {};
  order.forEach((id, i) => pos[id] = [x0 + i * gap, y]);
  let lifted = false, maxSlot = order.length;
  v.ns.forEach((n) => {
    if (!pos[n.id]) {
      const hx = n.hx != null ? n.hx : order.length;
      pos[n.id] = [x0 + hx * gap, y + 118];
      lifted = true;
      maxSlot = Math.max(maxSlot, hx + 1);
    }
  });
  const last = order[order.length - 1], noneAt = [x0 + order.length * gap - 14, y];
  const ptrAt = {};
  Object.entries(v.ptr || {}).forEach(([p, id]) => {
    (ptrAt[id == null ? "none" : id] = ptrAt[id == null ? "none" : id] || []).push(p);
  });
  const nodes = v.ns.map((n) => ({ id: n.id, k: "n" + n.id, x: pos[n.id][0], y: pos[n.id][1], t: n.t, kind: n.kind || (o.dll ? "box" : "node"), w: n.w, cls: (v.cls || {})[n.id] || "", flags: ptrAt[n.id] || [], top: (v.top || {})[n.id] || "" }));
  const showNone = !cyc && o.none !== false;
  if (showNone) nodes.push({ id: "none", kind: "none", x: noneAt[0], y, flags: ptrAt.none || [] });
  const links = [], ch = v.ch || [];
  v.ns.forEach((n) => {
    const isNew = ch[0] === n.id && ch[1] === "n";
    if (n.nx == null) {
      if (n.id === last && showNone) links.push({ a: n.id, b: "none", cls: isNew ? "new" : "", bend: o.dll ? -14 : 0 });
      return;
    }
    const A = pos[n.id], B = pos[n.nx];
    if (!B) return;
    const back = B[1] === A[1] && B[0] <= A[0];
    links.push({ a: n.id, b: n.nx, cls: (isNew ? "new " : "") + ((v.lcls || {})[n.id] || ""), bend: back ? -(A[0] - B[0]) * 0.32 - 40 : o.dll ? -14 : 0 });
  });
  if (o.dll) v.ns.forEach((n) => {
    if (n.pv == null || !pos[n.pv]) return;
    links.push({ a: n.id, b: n.pv, cls: "p" + (ch[0] === n.id && ch[1] === "p" ? " new" : ""), bend: -14 });
  });
  const W = x0 + Math.max(maxSlot, order.length + (showNone ? 1 : 0)) * gap - (showNone ? 40 : 52) + 10;
  const fl = Math.max(0, ...nodes.map((n) => n.flags.length));
  const H = (lifted ? y + 118 + 40 : y + 40) + (cyc ? 60 : 0) + fl * 24 + 12;
  return lxScene(nodes, links, { w: Math.max(W, 220), h: H, label: o.label || "Linked list: " + order.map((id) => by[id].t).join(", "), key: o.key, extra: o.extra });
}

// src/js/26c-1-lists.js
var LL_PY_NODE = `class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next
`;
var LL_J_NODE = `    static class Node {
        int val; Node next;
        Node(int val, Node next) { this.val = val; this.next = next; }
    }
`;
var llBuildPy = (vals, name) => `${name || "head"} = None
for v in reversed(${pyList(vals)}):
    ${name || "head"} = Node(v, ${name || "head"})`;
var llOut = (a) => pyList(a);
var tagFirst = (code, tag) => {
  const L = code.split("\n");
  L[0] += "   #@" + tag;
  return L.join("\n");
};
var llVals = (def, max) => ({ k: "vals", label: "Values", type: "ints", def, min: 1, max: max || 8, lo: 0, hi: 99 });
var llRandVals = (lo, hi) => alRint(lo + Math.floor(Math.random() * (hi - lo + 1)), 1, 99);
var llNodes = (vals, nx) => vals.map((v, i) => ({ id: i, t: v, nx: nx ? nx[i] : i + 1 < vals.length ? i + 1 : null }));
alDef({
  id: "ll-build",
  group: "Linked lists",
  title: "Build a linked list",
  blurb: "Make a node for each value and hook it onto the end, keeping a tail pointer so you never walk the list.",
  time: "O(n)",
  space: "O(n)",
  ops: "Pointer changes",
  opk: "flip",
  cost: "One new node and one hook per value. Because tail always names the last node, adding to the end never walks the list: O(1) per value, O(n) for all of them.",
  inputs: [llVals("3, 1, 4, 1, 5")],
  rand: () => ({ vals: llRandVals(4, 7).join(", ") }),
  src: `
${LL_PY_NODE}
def build(values):
    head = None                    #@init
    tail = None
    for v in values:               #@loop
        node = Node(v)             #@new
        if head is None:           #@empty
            head = node            #@first
        else:
            tail.next = node       #@link
        tail = node                #@tail
    return head                    #@ret

head = build([3, 1, 4, 1, 5])      #@call
out = []
while head is not None:
    out.append(head.val)
    head = head.next
print(out)`,
  call: (I) => `head = build(${pyList(I.vals)})
out = []
while head is not None:
    out.append(head.val)
    head = head.next
print(out)`,
  java: `
import java.util.*;

public class Main {
${LL_J_NODE}
    static Node build(int[] values) {
        Node head = null;                   //@init
        Node tail = null;
        for (int v : values) {              //@loop
            Node node = new Node(v, null);  //@new
            if (head == null) {             //@empty
                head = node;                //@first
            } else {
                tail.next = node;           //@link
            }
            tail = node;                    //@tail
        }
        return head;                        //@ret
    }

    public static void main(String[] args) {
        Node head = build(new int[]{3, 1, 4, 1, 5});   //@call
        List<Integer> out = new ArrayList<>();
        for (Node n = head; n != null; n = n.next) out.add(n.val);
        System.out.println(out);
    }
}`,
  jcall: (I) => `Node head = build(${jArr(I.vals)});`,
  pseudo: `
function build(values)
    head ← nothing, tail ← nothing          #@init
    for each v in values                    #@loop
        node ← new node holding v           #@new
        if head is nothing                  #@empty
            head ← node                     #@first
        else
            tail.next ← node                #@link
        tail ← node                         #@tail
    return head                             #@ret

print the values from build(values)         #@call`,
  trace(I, T) {
    const v = I.vals, ns = [];
    let head = null, tail = null, node = null, ch = null;
    const V = (x = {}) => {
      const ptr = {};
      if (head != null) ptr.head = head;
      if (tail != null) ptr.tail = tail;
      if (node != null && node !== tail) ptr.node = node;
      const cls = {};
      if (node != null) cls[node] = "cur";
      return Object.assign({ ns: ns.map((n) => Object.assign({}, n)), start: head == null ? node != null ? node : null : head, ptr, cls, ch }, x);
    };
    const vars = (x = {}) => Object.assign({ head: head == null ? "None" : "node " + v[head], tail: tail == null ? "None" : "node " + v[tail], "nodes made": ns.length }, x);
    T.s("init", "An empty list: there is no first node yet, so head and tail point at nothing.", vars(), V());
    v.forEach((x, i) => {
      ch = null;
      node = null;
      T.s("loop", `Next value: ${x}.`, vars({ v: x }), V());
      ns.push({ id: i, t: x, nx: null, hx: i });
      node = i;
      T.g("aux", ns.length);
      T.s("new", `Make a new node holding ${x}. It sits somewhere in memory on its own; nothing points to it yet.`, vars({ v: x }), V());
      T.s("empty", head == null ? "The list is empty, so this node will be the first one." : `The list already has ${i} node${i > 1 ? "s" : ""}. Hook the new one after the last.`, vars({ v: x }), V());
      if (head == null) {
        head = i;
        T.s("first", `head now points at ${x}. Now the list can be found.`, vars({ v: x }), V());
      } else {
        ns[tail].nx = i;
        T.op("flip");
        ch = [tail, "n"];
        T.s("link", `The last node, ${v[tail]}, now points to ${x}. One arrow, no walking: tail told us where the end is.`, vars({ v: x }), V());
      }
      tail = i;
      T.s("tail", `tail moves to ${x}, the new last node, ready for the next value.`, vars({ v: x }), V());
    });
    node = null;
    ch = null;
    T.s("ret", `Return head. From it you can reach all ${v.length} nodes by following the arrows.`, vars(), V());
    const out = llOut(v);
    T.s("call", `Walking from head prints <b>${out}</b>.`, vars(), V({ cls: {} }));
    return out;
  },
  view(s) {
    return lxLinked(Object.assign({}, s, { ns: s.ns.map((n) => Object.assign({}, n)) }), { key: [["", "next reference"], ["new", ""], ["cur", "the node just made"]].filter((k) => k[1]) });
  },
  gen: (n) => ({ vals: alRint(n, 0, 99) }),
  count: (I) => ({ flip: I.vals.length - 1, aux: I.vals.length })
});
alDef({
  id: "ll-walk",
  group: "Linked lists",
  title: "Walk a linked list",
  blurb: "Follow next from the head, one node at a time, until you find the value or fall off the end.",
  time: "O(n)",
  space: "O(1)",
  ops: "Node visits",
  opk: "visit",
  cost: "A list has no index: to reach the k-th node you must pass the k before it. A search visits every node in the worst case, so O(n), and keeps only cur and index, so O(1) extra space.",
  inputs: [llVals("4, 8, 15, 16, 23, 42"), { k: "target", label: "Find", type: "int", def: "16", lo: 0, hi: 99 }],
  rand: () => {
    const v = llRandVals(5, 8);
    return { vals: v.join(", "), target: String(Math.random() < 0.75 ? v[Math.floor(Math.random() * v.length)] : 100 - v[0]) };
  },
  src: `
${LL_PY_NODE}
def find(head, target):
    cur = head                     #@init
    index = 0
    while cur is not None:         #@loop
        if cur.val == target:      #@cmp
            return index           #@found
        cur = cur.next             #@adv
        index += 1
    return -1                      #@none

${tagFirst(llBuildPy([4, 8, 15, 16, 23, 42]), "call")}
print(find(head, 16))`,
  call: (I) => `${llBuildPy(I.vals)}
print(find(head, ${I.target}))`,
  java: `
public class Main {
${LL_J_NODE}
    static int find(Node head, int target) {
        Node cur = head;                    //@init
        int index = 0;
        while (cur != null) {               //@loop
            if (cur.val == target) {        //@cmp
                return index;               //@found
            }
            cur = cur.next;                 //@adv
            index++;
        }
        return -1;                          //@none
    }

    public static void main(String[] args) {
        int[] vals = {4, 8, 15, 16, 23, 42}; int target = 16;   //@call
        Node head = null;
        for (int i = vals.length - 1; i >= 0; i--) head = new Node(vals[i], head);
        System.out.println(find(head, target));
    }
}`,
  jcall: (I) => `int[] vals = {${I.vals.join(", ")}}; int target = ${I.target};`,
  pseudo: `
function find(head, target)
    cur ← head, index ← 0                   #@init
    while cur is not nothing                #@loop
        if cur.value = target               #@cmp
            return index                    #@found
        cur ← cur.next, index ← index + 1   #@adv
    return −1                               #@none

print find(build(values), target)           #@call`,
  trace(I, T) {
    const v = I.vals, n = v.length, ns = llNodes(v);
    let cur = 0, idx = 0;
    const V = (x = {}) => {
      const cls = {};
      for (let k = 0; k < Math.min(cur, n); k++) cls[k] = "seen";
      if (cur < n) cls[cur] = x.hit ? "hit" : "cur";
      return Object.assign({ ns, start: 0, ptr: { cur: cur < n ? cur : "none" }, cls }, x);
    };
    const vars = () => ({ cur: cur < n ? "node " + v[cur] : "None", index: idx, target: I.target });
    T.s("call", `The list ${v.join(" → ")} is built. You only hold the head, the node with ${v[0]}.`, { target: I.target }, V({ ptr: {} }));
    T.s("init", `Start at the head. You are at position 0.`, vars(), V());
    for (; ; ) {
      T.s("loop", cur < n ? `There is a node here (${v[cur]}), so look at it.` : `You fell off the end: there is no node left.`, vars(), V());
      if (cur >= n) break;
      T.op("visit");
      T.op("cmp");
      const hit = v[cur] === I.target;
      T.s("cmp", hit ? `${v[cur]} is the value you want.` : `${v[cur]} is not ${I.target}. Follow the arrow to the next node.`, vars(), V({ hit }));
      if (hit) {
        T.s("found", `Found ${I.target} at position <b>${idx}</b>, after ${idx + 1} visit${idx ? "s" : ""}.`, vars(), V({ hit: 1 }));
        T.s("call", `print shows <b>${idx}</b>.`, vars(), V({ hit: 1 }));
        return String(idx);
      }
      cur++;
      idx++;
      T.s("adv", cur < n ? `Move to ${v[cur]}, position ${idx}. There is no shortcut: a list only knows its next node.` : `The last node's next is None.`, vars(), V());
    }
    T.s("none", `${I.target} is not in the list. Every one of the ${n} nodes was visited. Return <b>-1</b>.`, vars(), V());
    T.s("call", "print shows <b>-1</b>.", vars(), V());
    return "-1";
  },
  view(s) {
    return lxLinked(s, {});
  },
  gen: (n, kind) => {
    const vals = alRint(n, 0, 99);
    return { vals, target: kind === "best" ? vals[0] : kind === "worst" ? 1e3 : vals[Math.floor(Math.random() * n)] };
  },
  count: (I) => {
    const p = I.vals.indexOf(I.target), k = p < 0 ? I.vals.length : p + 1;
    return { visit: k, cmp: k };
  }
});
alDef({
  id: "ll-insert",
  group: "Linked lists",
  title: "Insert a node into a linked list",
  blurb: "Walk to the node before the gap, then change two arrows. A dummy node in front means inserting at the head needs no special case.",
  time: "O(n) to walk, O(1) to link",
  space: "O(1)",
  ops: "Node visits",
  opk: "visit",
  cost: "Linking the new node changes exactly two arrows whatever the length: O(1). Getting to the right place is what costs: index steps, so O(n) in the worst case. Nothing is shifted, unlike an array.",
  inputs: [llVals("10, 20, 40, 50", 7), { k: "index", label: "At position", type: "int", def: "2", lo: 0, hi: 7 }, { k: "value", label: "Value", type: "int", def: "30", lo: 0, hi: 99 }],
  check: (I) => I.index > I.vals.length ? `Position: use 0 to ${I.vals.length} for a list of ${I.vals.length}.` : "",
  rand: () => {
    const v = llRandVals(3, 6);
    return { vals: v.join(", "), index: String(Math.floor(Math.random() * (v.length + 1))), value: String(1 + Math.floor(Math.random() * 99)) };
  },
  src: `
${LL_PY_NODE}
def insert_at(head, index, value):
    dummy = Node(0, head)          #@init
    prev = dummy
    for _ in range(index):         #@walk
        prev = prev.next           #@step
    node = Node(value)             #@new
    node.next = prev.next          #@link
    prev.next = node               #@hook
    return dummy.next              #@ret

${tagFirst(llBuildPy([10, 20, 40, 50]), "call")}
head = insert_at(head, 2, 30)
out = []
while head is not None:
    out.append(head.val)
    head = head.next
print(out)`,
  call: (I) => `${llBuildPy(I.vals)}
head = insert_at(head, ${I.index}, ${I.value})
out = []
while head is not None:
    out.append(head.val)
    head = head.next
print(out)`,
  java: `
import java.util.*;

public class Main {
${LL_J_NODE}
    static Node insertAt(Node head, int index, int value) {
        Node dummy = new Node(0, head);         //@init
        Node prev = dummy;
        for (int k = 0; k < index; k++) {       //@walk
            prev = prev.next;                   //@step
        }
        Node node = new Node(value, null);      //@new
        node.next = prev.next;                  //@link
        prev.next = node;                       //@hook
        return dummy.next;                      //@ret
    }

    public static void main(String[] args) {
        int[] vals = {10, 20, 40, 50}; int index = 2, value = 30;   //@call
        Node head = null;
        for (int i = vals.length - 1; i >= 0; i--) head = new Node(vals[i], head);
        head = insertAt(head, index, value);
        List<Integer> out = new ArrayList<>();
        for (Node n = head; n != null; n = n.next) out.add(n.val);
        System.out.println(out);
    }
}`,
  jcall: (I) => `int[] vals = {${I.vals.join(", ")}}; int index = ${I.index}, value = ${I.value};`,
  pseudo: `
function insert_at(head, index, value)
    dummy ← new node in front of head       #@init
    prev ← dummy
    repeat index times                      #@walk
        prev ← prev.next                    #@step
    node ← new node holding value           #@new
    node.next ← prev.next                   #@link
    prev.next ← node                        #@hook
    return dummy.next                       #@ret

print the values from insert_at(build(values), index, value)   #@call`,
  trace(I, T) {
    const v = I.vals, n = v.length, D = "d", N = "x";
    const ns = [{ id: D, t: "·", kind: "node", nx: 0 }, ...llNodes(v)];
    let prev = null, node = null, ch = null, walked = 0;
    const V = (x = {}) => {
      const ptr = {};
      if (prev != null) ptr.prev = prev;
      if (node != null) ptr.node = node;
      const cls = {};
      if (prev != null) cls[prev] = "cur";
      if (node != null) cls[node] = "new";
      return Object.assign({ ns: ns.filter((z) => prev != null || z.id !== D).map((z) => Object.assign({}, z)), start: prev == null ? 0 : D, ptr, cls, ch, top: { [D]: "dummy", 0: "head" } }, x);
    };
    const name = (k) => k === D ? "dummy" : k === N ? "node " + I.value : "node " + v[k];
    const vars = () => ({ prev: prev == null ? "—" : name(prev), steps: walked, index: I.index, value: I.value });
    T.s("call", `The list is ${v.join(" → ")}. Put ${I.value} at position ${I.index}.`, { index: I.index, value: I.value }, V());
    prev = D;
    T.s("init", "Put a dummy node in front of the head. Now every position, even 0, has a node before it.", vars(), V());
    for (let k = 0; k < I.index; k++) {
      T.s("walk", `${k} of ${I.index} steps taken.`, vars(), V());
      prev = prev === D ? 0 : prev + 1;
      walked++;
      T.op("visit");
      T.s("step", `Step to ${v[prev]}. A list cannot jump to position ${I.index}: you have to walk there.`, vars(), V());
    }
    T.s("walk", `${I.index} step${I.index === 1 ? "" : "s"} taken. prev is the node just before the gap${prev === D ? " (the dummy, because the new node goes first)" : ""}.`, vars(), V());
    const after = prev === D ? 0 : prev + 1 < n ? prev + 1 : null;
    const slot = (prev === D ? 0 : prev + 1) + 0.5;
    ns.push({ id: N, t: I.value, kind: "node", nx: null, hx: slot });
    node = N;
    T.g("aux", 1);
    T.s("new", `Make the new node ${I.value}. It is not in the list yet.`, vars(), V());
    ns[ns.length - 1].nx = after;
    T.op("flip");
    ch = [N, "n"];
    T.s("link", after == null ? `Its next is None: it will be the last node.` : `First point the new node at ${v[after]}, so the rest of the list is held before anything is cut.`, vars(), V());
    const pi = ns.findIndex((z) => z.id === prev);
    ns[pi].nx = N;
    T.op("flip");
    ch = [prev, "n"];
    T.s("hook", `Now point ${prev === D ? "the dummy" : v[prev]} at the new node. Two arrows changed; nothing else moved.`, vars(), V());
    ch = null;
    const out = [...v.slice(0, I.index), I.value, ...v.slice(I.index)];
    T.s("ret", `Return dummy.next, the real head: ${out[0]}.`, vars(), V());
    T.s("call", `print shows <b>${pyList(out)}</b>.`, vars(), V({ ptr: {}, cls: { [N]: "new" } }));
    return pyList(out);
  },
  view(s) {
    return lxLinked(s, {});
  },
  gen: (n, kind) => ({ vals: alRint(n, 0, 99), index: kind === "best" ? 0 : n, value: 7 }),
  count: (I) => ({ visit: I.index, flip: 2, aux: 1 })
});
alDef({
  id: "ll-delete",
  group: "Linked lists",
  title: "Delete a node from a linked list",
  blurb: "Find the node before the one to remove, then make it point past it. The removed node is left with nothing pointing to it.",
  time: "O(n) to find, O(1) to unlink",
  space: "O(1)",
  ops: "Node visits",
  opk: "visit",
  cost: "Unlinking is one arrow: O(1). Finding the node before it is a walk: O(n) in the worst case. In Python and Java the unreachable node is then freed by the garbage collector.",
  inputs: [llVals("5, 9, 2, 7, 3", 7), { k: "target", label: "Delete", type: "int", def: "2", lo: 0, hi: 99 }],
  rand: () => {
    const v = llRandVals(4, 7);
    return { vals: v.join(", "), target: String(Math.random() < 0.8 ? v[Math.floor(Math.random() * v.length)] : 100 - v[0]) };
  },
  src: `
${LL_PY_NODE}
def delete_value(head, target):
    dummy = Node(0, head)              #@init
    prev = dummy
    while prev.next is not None:       #@loop
        if prev.next.val == target:    #@cmp
            prev.next = prev.next.next #@unlink
            return dummy.next          #@ret
        prev = prev.next               #@step
    return dummy.next                  #@miss

${tagFirst(llBuildPy([5, 9, 2, 7, 3]), "call")}
head = delete_value(head, 2)
out = []
while head is not None:
    out.append(head.val)
    head = head.next
print(out)`,
  call: (I) => `${llBuildPy(I.vals)}
head = delete_value(head, ${I.target})
out = []
while head is not None:
    out.append(head.val)
    head = head.next
print(out)`,
  java: `
import java.util.*;

public class Main {
${LL_J_NODE}
    static Node deleteValue(Node head, int target) {
        Node dummy = new Node(0, head);         //@init
        Node prev = dummy;
        while (prev.next != null) {             //@loop
            if (prev.next.val == target) {      //@cmp
                prev.next = prev.next.next;     //@unlink
                return dummy.next;              //@ret
            }
            prev = prev.next;                   //@step
        }
        return dummy.next;                      //@miss
    }

    public static void main(String[] args) {
        int[] vals = {5, 9, 2, 7, 3}; int target = 2;   //@call
        Node head = null;
        for (int i = vals.length - 1; i >= 0; i--) head = new Node(vals[i], head);
        head = deleteValue(head, target);
        List<Integer> out = new ArrayList<>();
        for (Node n = head; n != null; n = n.next) out.add(n.val);
        System.out.println(out);
    }
}`,
  jcall: (I) => `int[] vals = {${I.vals.join(", ")}}; int target = ${I.target};`,
  pseudo: `
function delete_value(head, target)
    dummy ← new node in front of head       #@init
    prev ← dummy
    while prev.next is not nothing          #@loop
        if prev.next.value = target         #@cmp
            prev.next ← prev.next.next      #@unlink
            return dummy.next               #@ret
        prev ← prev.next                    #@step
    return dummy.next                       #@miss

print the values from delete_value(build(values), target)   #@call`,
  trace(I, T) {
    const v = I.vals, n = v.length, D = "d";
    const ns = [{ id: D, t: "·", nx: 0 }, ...llNodes(v).map((z) => Object.assign(z, { hx: z.id + 1 }))];
    let prev = null, ch = null, gone = null;
    const V = (x = {}) => {
      const ptr = {};
      if (prev != null) ptr.prev = prev;
      const cls = {};
      if (prev != null) cls[prev] = "cur";
      const nx = prev == null ? null : ns.find((z) => z.id === prev).nx;
      if (x.look && nx != null) cls[nx] = x.hit ? "val" : "seen";
      if (gone != null) cls[gone] = "gone";
      return Object.assign({ ns: ns.filter((z) => prev != null || z.id !== D).map((z) => Object.assign({}, z)), start: prev == null ? 0 : D, ptr, cls, ch, top: { [D]: "dummy", 0: "head" } }, x);
    };
    const name = (k) => k === D ? "dummy" : "node " + v[k];
    const vars = () => ({ prev: prev == null ? "—" : name(prev), target: I.target });
    T.s("call", `The list is ${v.join(" → ")}. Remove the first ${I.target}.`, { target: I.target }, V());
    prev = D;
    T.s("init", "Put a dummy node in front of the head, so even the first node has a node before it.", vars(), V());
    for (; ; ) {
      const nx = ns.find((z) => z.id === prev).nx;
      T.s("loop", nx == null ? "There is no node after prev: you reached the end." : `Look one node ahead, at ${v[nx]}.`, vars(), V({ look: 1 }));
      if (nx == null) break;
      T.op("visit");
      T.op("cmp");
      const hit = v[nx] === I.target;
      T.s("cmp", hit ? `${v[nx]} is the one to remove. Stop here, while you still hold the node before it.` : `${v[nx]} is not ${I.target}. Keep walking.`, vars(), V({ look: 1, hit }));
      if (hit) {
        const p = ns.find((z) => z.id === prev);
        p.nx = ns.find((z) => z.id === nx).nx;
        T.op("flip");
        ch = [prev, "n"];
        gone = nx;
        T.s("unlink", `Point ${prev === D ? "the dummy" : v[prev]} straight past ${v[nx]}${p.nx == null ? " to None" : " to " + v[p.nx]}. Nothing points at ${v[nx]} any more, so it drops out of the list.`, vars(), V());
        ch = null;
        const out = [...v.slice(0, nx), ...v.slice(nx + 1)];
        T.s("ret", `Return dummy.next, the real head${out.length ? ": " + out[0] : " (None: the list is now empty)"}.`, vars(), V());
        T.s("call", `print shows <b>${pyList(out)}</b>.`, vars(), V({ ptr: {} }));
        return pyList(out);
      }
      prev = nx;
      T.s("step", `Move prev to ${v[nx]}.`, vars(), V());
    }
    T.s("miss", `${I.target} is not in the list, so nothing changes.`, vars(), V());
    T.s("call", `print shows <b>${pyList(v)}</b>.`, vars(), V({ ptr: {} }));
    return pyList(v);
  },
  view(s) {
    return lxLinked(s, {});
  },
  gen: (n, kind) => {
    const vals = alRint(n, 0, 99);
    return { vals, target: kind === "best" ? vals[0] : kind === "worst" ? 1e3 : vals[Math.floor(Math.random() * n)] };
  },
  count: (I) => {
    const p = I.vals.indexOf(I.target);
    return p < 0 ? { visit: I.vals.length, cmp: I.vals.length } : { visit: p + 1, cmp: p + 1, flip: 1 };
  }
});
alDef({
  id: "dll-front",
  group: "Linked lists",
  title: "Doubly linked list: move a node to the front",
  blurb: "Each node knows the one before it too, so a node you already hold can be cut out and moved in a fixed number of steps.",
  time: "O(1) per move",
  space: "O(n)",
  ops: "Pointer changes",
  opk: "flip",
  cost: "Adding at the end changes 4 references and moving a held node to the front changes 6, however long the list is: O(1). A singly linked list would have to walk to find the node before it, O(n). The price is one extra reference per node.",
  inputs: [llVals("4, 8, 15, 16, 23", 7), { k: "target", label: "Move to front", type: "int", def: "15", lo: 0, hi: 99 }],
  check: (I) => new Set(I.vals).size !== I.vals.length ? "Values: use different numbers, so each one names one node." : !I.vals.includes(I.target) ? "Move to front: pick one of the values." : "",
  rand: () => {
    const s = /* @__PURE__ */ new Set();
    const n = 4 + Math.floor(Math.random() * 4);
    while (s.size < n) s.add(1 + Math.floor(Math.random() * 60));
    const v = [...s];
    return { vals: v.join(", "), target: String(v[1 + Math.floor(Math.random() * (v.length - 1))]) };
  },
  src: `
class Node:
    def __init__(self, val):
        self.val = val
        self.prev = None
        self.next = None

def add_last(tail, node):
    node.prev = tail.prev          #@a1
    node.next = tail               #@a2
    tail.prev.next = node          #@a3
    tail.prev = node               #@a4

def move_to_front(head, node):
    node.prev.next = node.next     #@u1
    node.next.prev = node.prev     #@u2
    node.next = head.next          #@f1
    node.prev = head               #@f2
    head.next.prev = node          #@f3
    head.next = node               #@f4

def walk(head, tail):
    forward = []
    cur = head.next                #@fw
    while cur is not tail:
        forward.append(cur.val)
        cur = cur.next
    backward = []
    cur = tail.prev                #@bw
    while cur is not head:
        backward.append(cur.val)
        cur = cur.prev
    return (forward, backward)

head = Node(0)                     #@call
tail = Node(0)
head.next = tail
tail.prev = head
where = {}
for v in [4, 8, 15, 16, 23]:
    where[v] = Node(v)
    add_last(tail, where[v])
move_to_front(head, where[15])
print(walk(head, tail))`,
  call: (I) => `head = Node(0)
tail = Node(0)
head.next = tail
tail.prev = head
where = {}
for v in ${pyList(I.vals)}:
    where[v] = Node(v)
    add_last(tail, where[v])
move_to_front(head, where[${I.target}])
print(walk(head, tail))`,
  java: `
import java.util.*;

public class Main {
    static class Node {
        int val; Node prev, next;
        Node(int val) { this.val = val; }
    }

    static void addLast(Node tail, Node node) {
        node.prev = tail.prev;              //@a1
        node.next = tail;                   //@a2
        tail.prev.next = node;              //@a3
        tail.prev = node;                   //@a4
    }

    static void moveToFront(Node head, Node node) {
        node.prev.next = node.next;         //@u1
        node.next.prev = node.prev;         //@u2
        node.next = head.next;              //@f1
        node.prev = head;                   //@f2
        head.next.prev = node;              //@f3
        head.next = node;                   //@f4
    }

    static String walk(Node head, Node tail) {
        List<Integer> forward = new ArrayList<>(), backward = new ArrayList<>();
        for (Node cur = head.next; cur != tail; cur = cur.next) forward.add(cur.val);    //@fw
        for (Node cur = tail.prev; cur != head; cur = cur.prev) backward.add(cur.val);   //@bw
        return "(" + forward + ", " + backward + ")";
    }

    public static void main(String[] args) {
        int[] vals = {4, 8, 15, 16, 23}; int target = 15;   //@call
        Node head = new Node(0), tail = new Node(0);
        head.next = tail; tail.prev = head;
        Map<Integer, Node> where = new HashMap<>();
        for (int v : vals) { where.put(v, new Node(v)); addLast(tail, where.get(v)); }
        moveToFront(head, where.get(target));
        System.out.println(walk(head, tail));
    }
}`,
  jcall: (I) => `int[] vals = {${I.vals.join(", ")}}; int target = ${I.target};`,
  pseudo: `
function add_last(tail, node)
    node.prev ← tail.prev                   #@a1
    node.next ← tail                        #@a2
    tail.prev.next ← node                   #@a3
    tail.prev ← node                        #@a4

function move_to_front(head, node)
    node.prev.next ← node.next              #@u1
    node.next.prev ← node.prev              #@u2
    node.next ← head.next                   #@f1
    node.prev ← head                        #@f2
    head.next.prev ← node                   #@f3
    head.next ← node                        #@f4

function walk(head, tail)
    forward ← values from head.next to tail, following next    #@fw
    backward ← values from tail.prev to head, following prev   #@bw

build the list, move_to_front(head, where[target]), print walk  #@call`,
  trace(I, T) {
    const v = I.vals, H = "h", Tl = "t";
    const ns = [{ id: H, t: "head", kind: "box", w: 76, nx: Tl, pv: null }, { id: Tl, t: "tail", kind: "box", w: 76, nx: null, pv: H }];
    const g = (id) => ns.find((z) => z.id === id);
    let ch = null, cur = null;
    const V = (x = {}) => {
      const cls = {};
      if (cur != null) cls[cur] = "cur";
      return Object.assign({ ns: ns.map((z) => Object.assign({}, z)), start: H, ptr: cur != null ? { node: cur } : {}, cls, ch }, x);
    };
    const nm = (id) => id == null ? "None" : id === H ? "head" : id === Tl ? "tail" : String(g(id).t);
    const vars = () => cur == null ? {} : { node: nm(cur), "node.prev": nm(g(cur).pv), "node.next": nm(g(cur).nx) };
    T.s("call", "Two guard nodes, head and tail, hold the ends. They are never removed, so every real node always has a node on both sides.", {}, V());
    const set = (id, f, to, tag, say) => {
      g(id)[f] = to;
      T.op("flip");
      ch = [id, f === "nx" ? "n" : "p"];
      T.s(tag, say, vars(), V());
    };
    v.forEach((x, i) => {
      ns.splice(ns.length - 1, 0, { id: i, t: x, kind: "box", nx: null, pv: null, hx: i + 1 });
      cur = i;
      ch = null;
      T.g("aux", i + 1);
      const last = g(Tl).pv;
      set(i, "pv", last, "a1", `New node ${x}: its prev points at the current last node, ${nm(last)}.`);
      set(i, "nx", Tl, "a2", `Its next points at the tail guard.`);
      set(last, "nx", i, "a3", `${nm(last)} now points forward to ${x}. ${x} is in the list going forward.`);
      set(Tl, "pv", i, "a4", `The tail guard points back to ${x}. Now both directions agree. Four arrows, no walking.`);
    });
    cur = v.indexOf(I.target);
    ch = null;
    const P = g(cur).pv, N = g(cur).nx;
    set(P, "nx", N, "u1", `Move ${I.target} to the front. You already hold it (a dictionary of nodes gave it to you). First, ${nm(P)} skips over it to ${nm(N)}.`);
    set(N, "pv", P, "u2", `${nm(N)} points back past it to ${nm(P)}. ${I.target} is now out of the list, but still knows its old neighbours.`);
    const F = g(H).nx;
    set(cur, "nx", F, "f1", `${I.target} points forward to the current first node, ${nm(F)}.`);
    set(cur, "pv", H, "f2", `${I.target} points back to the head guard.`);
    set(F, "pv", cur, "f3", `${nm(F)} points back to ${I.target}.`);
    set(H, "nx", cur, "f4", `The head guard points to ${I.target}. It is first now. Six arrows changed, and nothing was searched.`);
    ch = null;
    cur = null;
    const fw = [I.target, ...v.filter((x) => x !== I.target)], bw = [...fw].reverse();
    T.s("fw", `Follow next from head: ${fw.join(", ")}.`, {}, V({ lcls: {} }));
    T.s("bw", `Follow prev from tail: ${bw.join(", ")}. The same nodes, in the opposite order, so every pair of arrows is consistent.`, {}, V());
    const out = `(${pyList(fw)}, ${pyList(bw)})`;
    T.s("call", `print shows <b>${out}</b>.`, {}, V());
    return out;
  },
  view(s) {
    return lxLinked(s, { dll: 1, gap: 110, none: false, key: [["", "next"], ["p", "prev"]] });
  },
  gen: (n) => {
    const vals = dsRange(n).map((i) => i + 1);
    return { vals, target: vals[Math.floor(n / 2)] };
  },
  count: (I) => ({ flip: 4 * I.vals.length + 6, aux: I.vals.length })
});
alDef({
  id: "circle-list",
  group: "Linked lists",
  title: "Circular linked list: counting out",
  blurb: "The last node points back to the first, so walking never ends. Count k places round the circle and remove that node until one is left.",
  time: "O(n·k)",
  space: "O(n)",
  ops: "Steps round the circle",
  opk: "visit",
  cost: "Each of the n − 1 removals walks k − 1 steps and then unlinks in O(1): (n − 1)(k − 1) steps in all, O(n·k). An array would also have to shift everyone after the removed person, adding O(n) per removal.",
  inputs: [{ k: "n", label: "People", type: "int", def: "7", lo: 2, hi: 10 }, { k: "k", label: "Count", type: "int", def: "3", lo: 1, hi: 6 }],
  rand: () => ({ n: String(5 + Math.floor(Math.random() * 5)), k: String(2 + Math.floor(Math.random() * 3)) }),
  src: `
${LL_PY_NODE}
def last_standing(n, k):
    head = Node(1)                 #@init
    tail = head
    for v in range(2, n + 1):      #@build
        tail.next = Node(v)
        tail = tail.next
    tail.next = head               #@close
    prev = tail
    cur = head
    out = []
    while cur.next is not cur:     #@loop
        for _ in range(k - 1):     #@count
            prev = cur             #@step
            cur = cur.next
        out.append(cur.val)        #@out
        prev.next = cur.next       #@unlink
        cur = prev.next
    return (out, cur.val)          #@ret

print(last_standing(7, 3))         #@call`,
  call: (I) => `print(last_standing(${I.n}, ${I.k}))`,
  java: `
import java.util.*;

public class Main {
${LL_J_NODE}
    static String lastStanding(int n, int k) {
        Node head = new Node(1, null);              //@init
        Node tail = head;
        for (int v = 2; v <= n; v++) {              //@build
            tail.next = new Node(v, null);
            tail = tail.next;
        }
        tail.next = head;                           //@close
        Node prev = tail, cur = head;
        List<Integer> out = new ArrayList<>();
        while (cur.next != cur) {                   //@loop
            for (int s = 0; s < k - 1; s++) {       //@count
                prev = cur;                         //@step
                cur = cur.next;
            }
            out.add(cur.val);                       //@out
            prev.next = cur.next;                   //@unlink
            cur = prev.next;
        }
        return "(" + out + ", " + cur.val + ")";    //@ret
    }

    public static void main(String[] args) {
        System.out.println(lastStanding(7, 3));     //@call
    }
}`,
  jcall: (I) => `System.out.println(lastStanding(${I.n}, ${I.k}));`,
  pseudo: `
function last_standing(n, k)
    head ← node 1, tail ← head              #@init
    for v ← 2 to n: add node v after tail   #@build
    tail.next ← head                        #@close
    prev ← tail, cur ← head, out ← []
    while cur.next is not cur               #@loop
        repeat k − 1 times                  #@count
            prev ← cur, cur ← cur.next      #@step
        append cur.value to out             #@out
        prev.next ← cur.next, cur ← prev.next   #@unlink
    return (out, cur.value)                 #@ret

print last_standing(n, k)                   #@call`,
  trace(I, T) {
    const n = I.n, k = I.k, nx = dsRange(n).map((i) => i + 1 < n ? i + 1 : null), alive = dsRange(n).map(() => true), out = [];
    let prev = null, cur = null, closed = false, made = 0, ch = null, outFresh = false;
    const V = (x = {}) => {
      const cls = {}, ptr = {};
      dsRange(n).forEach((i) => {
        if (!alive[i]) cls[i] = "gone";
      });
      if (cur != null && alive[cur]) cls[cur] = x.pick ? "val" : "cur";
      if (cur != null) (ptr[cur] = ptr[cur] || []).push("cur");
      if (prev != null && prev !== cur) (ptr[prev] = ptr[prev] || []).push("prev");
      return Object.assign({ n, made, nx: [...nx], alive: [...alive], cls, ptr, closed, ch, out: [...out], outFresh }, x);
    };
    const vars = () => ({ cur: cur == null ? "—" : cur + 1, prev: prev == null ? "—" : prev + 1, out: pyList(out) });
    made = 1;
    T.g("aux", 1);
    T.s("call", `${n} people stand in a circle. Starting from person 1, count ${k}; the person you land on leaves. Who is left?`, {}, V());
    T.s("init", "Make the first node, person 1.", vars(), V());
    for (let v = 2; v <= n; v++) {
      made = v;
      T.g("aux", v);
      ch = [v - 2];
      T.s("build", `Add person ${v} after the tail.`, vars(), V());
    }
    nx[n - 1] = 0;
    closed = true;
    ch = [n - 1];
    T.op("flip");
    T.s("close", `The last node points back to the first. There is no end any more: it is a circle.`, vars(), V());
    ch = null;
    prev = n - 1;
    cur = 0;
    for (; ; ) {
      outFresh = false;
      const lone = nx[cur] === cur;
      T.s("loop", lone ? `Person ${cur + 1} points to themselves: only one is left.` : `${alive.filter(Boolean).length} people remain. Count ${k} from person ${cur + 1}.`, vars(), V());
      if (lone) break;
      for (let s = 0; s < k - 1; s++) {
        T.s("count", `Count ${s + 1} is person ${cur + 1}.`, vars(), V());
        prev = cur;
        cur = nx[cur];
        T.op("visit");
        T.s("step", `Step round to person ${cur + 1}.`, vars(), V());
      }
      if (k === 1) T.s("count", `Counting 1 lands on the current person.`, vars(), V());
      out.push(cur + 1);
      outFresh = true;
      T.s("out", `Count ${k} lands on person <b>${cur + 1}</b>. They leave.`, vars(), V({ pick: 1 }));
      nx[prev] = nx[cur];
      alive[cur] = false;
      T.op("flip");
      ch = [prev];
      const gone = cur;
      cur = nx[prev];
      T.s("unlink", `Person ${prev + 1} now points past ${gone + 1} to ${cur + 1}. The circle closes up with one arrow; nobody has to shuffle along.`, vars(), V());
      ch = null;
    }
    const res = `(${pyList(out)}, ${cur + 1})`;
    T.s("ret", `Person <b>${cur + 1}</b> is the last one standing.`, vars(), V({ win: cur }));
    T.s("call", `print shows <b>${res}</b>.`, vars(), V({ win: cur }));
    return res;
  },
  view(s) {
    const n = s.n, P = lxRingPos(n, Math.max(118, n * 20)), nodes = [], links = [];
    for (let i = 0; i < s.made; i++) {
      const [x, y] = P.at(i);
      nodes.push({ id: i, k: "p" + i, x, y, t: i + 1, w: 58, kind: "node", cls: (s.win === i ? "hit " : "") + (s.cls[i] || ""), flags: s.ptr[i] || [] });
    }
    for (let i = 0; i < s.made; i++) {
      if (!s.alive[i] || s.nx[i] == null || s.nx[i] >= s.made) continue;
      const j = s.nx[i];
      if (j === i) continue;
      const steps = (j - i + n) % n;
      links.push({ a: i, b: j, bend: steps > 1 ? 30 + steps * 6 : 14, cls: s.ch && s.ch[0] === i ? "new" : "" });
    }
    const under = s.closed ? "" : `<text class="lx-cen2" x="${P.cx}" y="${P.cy}">not a circle yet</text>`;
    return `<div class="lx-wrap">${lxScene(nodes, links, { w: P.W, h: P.H, label: `Circle of ${s.made} people`, under, scale: 0.8 })}${lxOut("left the circle, in order:", s.out, { fresh: s.outFresh })}</div>`;
  },
  gen: (n) => ({ n, k: 3 }),
  count: (I) => {
    const n = I.n, k = I.k;
    return { aux: n, flip: n, visit: (n - 1) * (k - 1) };
  }
});
alDef({
  id: "ll-middle",
  group: "Linked lists",
  title: "Fast and slow pointers: find the middle",
  blurb: "Two pointers start together. The fast one jumps two nodes for every one the slow one takes, so when fast reaches the end, slow is halfway.",
  time: "O(n)",
  space: "O(1)",
  ops: "Pointer moves",
  opk: "visit",
  cost: "fast covers the list once, n/2 jumps of two, and slow makes n/2 single steps: O(n) moves in total and one pass. Counting the length first and then walking half way also works, but needs two passes.",
  inputs: [llVals("1, 2, 3, 4, 5, 6, 7", 9)],
  rand: () => ({ vals: llRandVals(4, 9).join(", ") }),
  src: `
${LL_PY_NODE}
def middle(head):
    slow = head                    #@init
    fast = head
    while fast is not None and fast.next is not None:   #@loop
        slow = slow.next           #@slow
        fast = fast.next.next      #@fast
    return slow.val                #@ret

${tagFirst(llBuildPy([1, 2, 3, 4, 5, 6, 7]), "call")}
print(middle(head))`,
  call: (I) => `${llBuildPy(I.vals)}
print(middle(head))`,
  java: `
public class Main {
${LL_J_NODE}
    static int middle(Node head) {
        Node slow = head;                   //@init
        Node fast = head;
        while (fast != null && fast.next != null) {   //@loop
            slow = slow.next;               //@slow
            fast = fast.next.next;          //@fast
        }
        return slow.val;                    //@ret
    }

    public static void main(String[] args) {
        int[] vals = {1, 2, 3, 4, 5, 6, 7};   //@call
        Node head = null;
        for (int i = vals.length - 1; i >= 0; i--) head = new Node(vals[i], head);
        System.out.println(middle(head));
    }
}`,
  jcall: (I) => `int[] vals = {${I.vals.join(", ")}};`,
  pseudo: `
function middle(head)
    slow ← head, fast ← head                #@init
    while fast and fast.next are nodes      #@loop
        slow ← slow.next                    #@slow
        fast ← fast.next.next               #@fast
    return slow.value                       #@ret

print middle(build(values))                 #@call`,
  trace(I, T) {
    const v = I.vals, n = v.length, ns = llNodes(v);
    let slow = null, fast = null;
    const V = (x = {}) => {
      const cls = {}, ptr = {};
      if (slow != null) ptr.slow = slow;
      if (fast != null) ptr.fast = fast >= n ? "none" : fast;
      if (slow != null) cls[slow] = x.done ? "hit" : "cur";
      if (fast != null && fast < n && fast !== slow) cls[fast] = "val";
      return Object.assign({ ns, start: 0, ptr, cls }, x);
    };
    const nm = (k) => k == null ? "—" : k >= n ? "None" : "node " + v[k];
    const vars = () => ({ slow: nm(slow), fast: nm(fast) });
    T.s("call", `A list of ${n} nodes. You don't know its length; find the middle in one pass.`, {}, V());
    slow = 0;
    fast = 0;
    T.s("init", "Both pointers start at the head.", vars(), V());
    for (; ; ) {
      const go = fast < n && fast + 1 < n;
      T.s("loop", go ? `fast can still jump two nodes (${v[fast]} → ${v[fast + 1]} → …), so both move.` : fast >= n ? "fast has run off the end." : `fast is on the last node, ${v[fast]}: it cannot jump two.`, vars(), V());
      if (!go) break;
      slow++;
      T.op("visit");
      T.s("slow", `slow takes one step, to ${v[slow]}.`, vars(), V());
      fast += 2;
      T.op("visit", 2);
      T.s("fast", fast < n ? `fast takes two steps, to ${v[fast]}. It is always twice as far from the head as slow.` : "fast takes two steps and leaves the list.", vars(), V());
    }
    T.s("ret", `fast is at the end, so slow is halfway: the middle value is <b>${v[slow]}</b>${n % 2 ? "" : " (with an even count, the second of the two middle nodes)"}.`, vars(), V({ done: 1 }));
    T.s("call", `print shows <b>${v[slow]}</b>.`, vars(), V({ done: 1 }));
    return String(v[slow]);
  },
  view(s) {
    return lxLinked(s, {});
  },
  gen: (n) => ({ vals: alRint(n, 0, 99) }),
  count: (I) => {
    const h = Math.floor(I.vals.length / 2);
    return { visit: 3 * h };
  }
});
var CYC_PY_BUILD = (vals, pos) => `nodes = [Node(v) for v in ${pyList(vals)}]
for i in range(len(nodes) - 1):
    nodes[i].next = nodes[i + 1]
if ${pos} >= 0:
    nodes[-1].next = nodes[${pos}]`;
var CYC_J_BUILD = `        Node[] nodes = new Node[vals.length];
        for (int i = 0; i < vals.length; i++) nodes[i] = new Node(vals[i], null);
        for (int i = 0; i + 1 < vals.length; i++) nodes[i].next = nodes[i + 1];
        if (pos >= 0) nodes[vals.length - 1].next = nodes[pos];`;
var cycInputs = [llVals("3, 8, 5, 9, 1, 6, 2", 9), { k: "pos", label: "Last node points back to position (−1 for none)", type: "int", def: "2", lo: -1, hi: 8 }];
var cycCheck = (I) => I.pos >= I.vals.length ? `Position: use −1 (no loop) or 0 to ${I.vals.length - 1}.` : "";
var cycRand = () => {
  const v = llRandVals(5, 9);
  return { vals: v.join(", "), pos: String(Math.random() < 0.25 ? -1 : Math.floor(Math.random() * v.length)) };
};
var cycNs = (I) => llNodes(I.vals).map((z, i) => i === I.vals.length - 1 && I.pos >= 0 ? Object.assign(z, { nx: I.pos }) : z);
alDef({
  id: "cycle-set",
  group: "Linked lists",
  title: "Find a loop by remembering every node",
  blurb: "Walk the list and keep every node you pass in a set. Meeting a node already in the set means the list loops back.",
  time: "O(n)",
  space: "O(n)",
  ops: "Node visits",
  opk: "visit",
  cost: "Each node is visited and stored once: O(n) time. The set grows to hold every node: O(n) extra memory, which is the cost Floyd's method removes.",
  inputs: cycInputs,
  check: cycCheck,
  rand: cycRand,
  src: `
${LL_PY_NODE}
def cycle_start(head):
    seen = set()                   #@init
    cur = head
    while cur is not None:         #@loop
        if cur in seen:            #@look
            return cur.val         #@entry
        seen.add(cur)              #@add
        cur = cur.next             #@adv
    return -1                      #@none

${tagFirst(CYC_PY_BUILD([3, 8, 5, 9, 1, 6, 2], 2), "call")}
print(cycle_start(nodes[0]))`,
  call: (I) => `${CYC_PY_BUILD(I.vals, I.pos)}
print(cycle_start(nodes[0]))`,
  java: `
import java.util.*;

public class Main {
${LL_J_NODE}
    static int cycleStart(Node head) {
        Set<Node> seen = new HashSet<>();   //@init
        Node cur = head;
        while (cur != null) {               //@loop
            if (seen.contains(cur)) {       //@look
                return cur.val;             //@entry
            }
            seen.add(cur);                  //@add
            cur = cur.next;                 //@adv
        }
        return -1;                          //@none
    }

    public static void main(String[] args) {
        int[] vals = {3, 8, 5, 9, 1, 6, 2}; int pos = 2;   //@call
${CYC_J_BUILD}
        System.out.println(cycleStart(nodes[0]));
    }
}`,
  jcall: (I) => `int[] vals = {${I.vals.join(", ")}}; int pos = ${I.pos};`,
  pseudo: `
function cycle_start(head)
    seen ← empty set, cur ← head            #@init
    while cur is not nothing                #@loop
        if cur is in seen                   #@look
            return cur.value                #@entry
        add cur to seen                     #@add
        cur ← cur.next                      #@adv
    return −1                               #@none

print cycle_start(build(values, pos))       #@call`,
  trace(I, T) {
    const v = I.vals, n = v.length, ns = cycNs(I), seen = [];
    let cur = null;
    const V = (x = {}) => {
      const cls = {};
      seen.forEach((k) => cls[k] = "seen");
      if (cur != null && cur < n) cls[cur] = x.hit ? "hit" : "cur";
      return Object.assign({ ns, start: 0, ptr: cur == null ? {} : { cur: cur < n ? cur : "none" }, cls, seen: [...seen], v }, x);
    };
    const vars = () => ({ cur: cur == null ? "—" : cur < n ? "node " + v[cur] : "None", "set size": seen.length });
    T.s("call", I.pos < 0 ? "A list. Does it end, or loop back on itself?" : "A list. Does it end, or loop back on itself? (It does here, but the code cannot see the picture.)", {}, V());
    cur = 0;
    T.s("init", "Start at the head with an empty set.", vars(), V());
    for (; ; ) {
      T.s("loop", cur < n ? `At node ${v[cur]}.` : "Reached None: the list ends.", vars(), V());
      if (cur >= n) break;
      T.op("visit");
      T.op("look");
      const hit = seen.includes(cur);
      T.s("look", hit ? `This node is already in the set. You have been here before, so the list loops.` : `Not in the set: a new node.`, vars(), V({ hit }));
      if (hit) {
        T.s("entry", `The first node met twice is where the loop starts: <b>${v[cur]}</b>.`, vars(), V({ hit: 1 }));
        T.s("call", `print shows <b>${v[cur]}</b>.`, vars(), V({ hit: 1 }));
        return String(v[cur]);
      }
      seen.push(cur);
      T.op("put");
      T.g("aux", seen.length);
      T.s("add", `Remember node ${v[cur]}. The set now holds ${seen.length} node${seen.length > 1 ? "s" : ""}: memory grows with every step.`, vars(), V());
      cur = ns[cur].nx == null ? n : ns[cur].nx;
      T.s("adv", cur < n ? `Follow next to ${v[cur]}.` : "Follow next: None.", vars(), V());
    }
    T.s("none", "No node repeated: there is no loop. Return <b>-1</b>.", vars(), V());
    T.s("call", "print shows <b>-1</b>.", vars(), V());
    return "-1";
  },
  view(s) {
    return lxLinked(s, { extra: lxOut("set of seen nodes:", s.seen.map((k) => s.v[k]), { fresh: 1 }) });
  },
  gen: (n, kind) => ({ vals: dsRange(n), pos: kind === "best" ? -1 : 0 }),
  count: (I) => {
    const n = I.vals.length, k = I.pos < 0 ? n : n + 1;
    return { visit: k, look: k, put: n, aux: n };
  }
});
alDef({
  id: "floyd-cycle",
  group: "Linked lists",
  title: "Floyd's cycle detection",
  blurb: "A slow pointer and a fast one race round the list. If there is a loop the fast one laps the slow one; a second walk finds where the loop starts.",
  time: "O(n)",
  space: "O(1)",
  ops: "Pointer moves",
  opk: "visit",
  cost: "Once both are inside the loop, fast gains one node per round, so they meet before slow finishes one lap: O(n) moves. Only two pointers are kept: O(1) memory, against the O(n) set of the first method.",
  inputs: cycInputs,
  check: cycCheck,
  rand: cycRand,
  src: `
${LL_PY_NODE}
def cycle_start(head):
    slow = head                        #@init
    fast = head
    while fast is not None and fast.next is not None:   #@loop
        slow = slow.next               #@slow
        fast = fast.next.next          #@fast
        if slow is fast:               #@meet
            slow = head                #@reset
            while slow is not fast:    #@walk
                slow = slow.next       #@both
                fast = fast.next
            return slow.val            #@entry
    return -1                          #@none

${tagFirst(CYC_PY_BUILD([3, 8, 5, 9, 1, 6, 2], 2), "call")}
print(cycle_start(nodes[0]))`,
  call: (I) => `${CYC_PY_BUILD(I.vals, I.pos)}
print(cycle_start(nodes[0]))`,
  java: `
public class Main {
${LL_J_NODE}
    static int cycleStart(Node head) {
        Node slow = head;                       //@init
        Node fast = head;
        while (fast != null && fast.next != null) {   //@loop
            slow = slow.next;                   //@slow
            fast = fast.next.next;              //@fast
            if (slow == fast) {                 //@meet
                slow = head;                    //@reset
                while (slow != fast) {          //@walk
                    slow = slow.next;           //@both
                    fast = fast.next;
                }
                return slow.val;                //@entry
            }
        }
        return -1;                              //@none
    }

    public static void main(String[] args) {
        int[] vals = {3, 8, 5, 9, 1, 6, 2}; int pos = 2;   //@call
${CYC_J_BUILD}
        System.out.println(cycleStart(nodes[0]));
    }
}`,
  jcall: (I) => `int[] vals = {${I.vals.join(", ")}}; int pos = ${I.pos};`,
  pseudo: `
function cycle_start(head)
    slow ← head, fast ← head                #@init
    while fast and fast.next are nodes      #@loop
        slow ← slow.next                    #@slow
        fast ← fast.next.next               #@fast
        if slow is fast                     #@meet
            slow ← head                     #@reset
            while slow is not fast          #@walk
                slow ← slow.next, fast ← fast.next   #@both
            return slow.value               #@entry
    return −1                               #@none

print cycle_start(build(values, pos))       #@call`,
  trace(I, T) {
    const v = I.vals, n = v.length, ns = cycNs(I);
    let slow = null, fast = null, phase = 1;
    const nx = (k) => k == null || k >= n ? n : ns[k].nx == null ? n : ns[k].nx;
    const V = (x = {}) => {
      const cls = {}, ptr = {};
      if (slow != null) ptr.slow = slow >= n ? "none" : slow;
      if (fast != null) ptr.fast = fast >= n ? "none" : fast;
      if (fast != null && fast < n) cls[fast] = "val";
      if (slow != null && slow < n) cls[slow] = x.hit ? "hit" : "cur";
      return Object.assign({ ns, start: 0, ptr, cls }, x);
    };
    const nm = (k) => k == null ? "—" : k >= n ? "None" : "node " + v[k];
    const vars = () => ({ slow: nm(slow), fast: nm(fast) });
    T.s("call", "Does the list end, or loop back? Find out with two pointers and no extra memory.", {}, V());
    slow = 0;
    fast = 0;
    T.s("init", "Both start at the head.", vars(), V());
    for (; ; ) {
      const go = fast < n && nx(fast) < n;
      T.s("loop", go ? "fast can jump two more nodes." : "fast reached the end of the list.", vars(), V());
      if (!go) break;
      slow = nx(slow);
      T.op("visit");
      T.s("slow", `slow steps to ${v[slow]}.`, vars(), V());
      fast = nx(nx(fast));
      T.op("visit", 2);
      T.s("fast", fast < n ? `fast jumps two, to ${v[fast]}.` : "fast jumps two and falls off the end.", vars(), V());
      const meet = slow === fast;
      T.s("meet", meet ? `They are on the same node, ${v[slow]}. A runner can only lap another on a loop, so there is one.` : "Not on the same node yet.", vars(), V({ hit: meet }));
      if (meet) {
        slow = 0;
        phase = 2;
        T.s("reset", "Put slow back at the head and leave fast where they met. Now both move one step at a time.", vars(), V());
        for (; ; ) {
          const same = slow === fast;
          T.s("walk", same ? `They meet at ${v[slow]}.` : `${v[slow]} and ${v[fast]}: not the same node yet.`, vars(), V({ hit: same }));
          if (same) break;
          slow = nx(slow);
          fast = nx(fast);
          T.op("visit", 2);
          T.s("both", `Both take one step: slow to ${v[slow]}, fast to ${v[fast]}.`, vars(), V());
        }
        T.s("entry", `The head and the meeting point are the same distance from the loop's start, so they meet exactly there: <b>${v[slow]}</b>.`, vars(), V({ hit: 1 }));
        T.s("call", `print shows <b>${v[slow]}</b>.`, vars(), V({ hit: 1 }));
        return String(v[slow]);
      }
    }
    T.s("none", "fast found the end, so there is no loop. Return <b>-1</b>.", vars(), V());
    T.s("call", "print shows <b>-1</b>.", vars(), V());
    return "-1";
  },
  view(s) {
    return lxLinked(s, {});
  },
  gen: (n, kind) => ({ vals: dsRange(n), pos: kind === "best" ? -1 : 0 }),
  maxN: 1e4,
  count: (I) => {
    const n = I.vals.length, nx = (k) => k >= n ? n : k + 1 < n ? k + 1 : I.pos >= 0 ? I.pos : n;
    let s = 0, f = 0, c = 0;
    while (f < n && nx(f) < n) {
      s = nx(s);
      f = nx(nx(f));
      c += 3;
      if (s === f) {
        s = 0;
        while (s !== f) {
          s = nx(s);
          f = nx(f);
          c += 2;
        }
        return { visit: c };
      }
    }
    return c ? { visit: c } : {};
  }
});
alDef({
  id: "merge-lists",
  group: "Linked lists",
  title: "Merge two sorted linked lists",
  blurb: "Keep a tail on the merged list and repeatedly hook on the smaller front node. No node is copied; only arrows change.",
  time: "O(n + m)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Every comparison hooks one node, so there are at most n + m − 1 comparisons: O(n + m). Nodes are reused, so the extra memory is one dummy node and a few references: O(1).",
  inputs: [{ k: "a", label: "List A (sorted)", type: "ints", def: "1, 4, 6, 9", min: 0, max: 6, lo: 0, hi: 99, sorted: 1 }, { k: "b", label: "List B (sorted)", type: "ints", def: "2, 3, 7", min: 0, max: 6, lo: 0, hi: 99, sorted: 1 }],
  rand: () => ({ a: alSortedUniq(2 + Math.floor(Math.random() * 4), 1, 60).join(", "), b: alSortedUniq(2 + Math.floor(Math.random() * 4), 1, 60).join(", ") }),
  src: `
${LL_PY_NODE}
def merge(a, b):
    dummy = Node(0)                #@init
    tail = dummy
    while a is not None and b is not None:   #@loop
        if a.val <= b.val:         #@cmp
            tail.next = a          #@takea
            a = a.next
        else:
            tail.next = b          #@takeb
            b = b.next
        tail = tail.next           #@tail
    tail.next = a if a is not None else b    #@rest
    return dummy.next              #@ret

${tagFirst(llBuildPy([1, 4, 6, 9], "a"), "call")}
${llBuildPy([2, 3, 7], "b")}
node = merge(a, b)
out = []
while node is not None:
    out.append(node.val)
    node = node.next
print(out)`,
  call: (I) => `${llBuildPy(I.a, "a")}
${llBuildPy(I.b, "b")}
node = merge(a, b)
out = []
while node is not None:
    out.append(node.val)
    node = node.next
print(out)`,
  java: `
import java.util.*;

public class Main {
${LL_J_NODE}
    static Node merge(Node a, Node b) {
        Node dummy = new Node(0, null);         //@init
        Node tail = dummy;
        while (a != null && b != null) {        //@loop
            if (a.val <= b.val) {               //@cmp
                tail.next = a;                  //@takea
                a = a.next;
            } else {
                tail.next = b;                  //@takeb
                b = b.next;
            }
            tail = tail.next;                   //@tail
        }
        tail.next = (a != null) ? a : b;        //@rest
        return dummy.next;                      //@ret
    }

    static Node build(int[] vals) {
        Node head = null;
        for (int i = vals.length - 1; i >= 0; i--) head = new Node(vals[i], head);
        return head;
    }

    public static void main(String[] args) {
        int[] va = {1, 4, 6, 9}, vb = {2, 3, 7};   //@call
        List<Integer> out = new ArrayList<>();
        for (Node n = merge(build(va), build(vb)); n != null; n = n.next) out.add(n.val);
        System.out.println(out);
    }
}`,
  jcall: (I) => `int[] va = {${I.a.join(", ")}}, vb = {${I.b.join(", ")}};`,
  pseudo: `
function merge(a, b)
    dummy ← new node, tail ← dummy          #@init
    while a and b are both nodes            #@loop
        if a.value ≤ b.value                #@cmp
            tail.next ← a, a ← a.next       #@takea
        else
            tail.next ← b, b ← b.next       #@takeb
        tail ← tail.next                    #@tail
    tail.next ← whichever list is left      #@rest
    return dummy.next                       #@ret

print the values of merge(A, B)             #@call`,
  trace(I, T) {
    const A = I.a, B = I.b, nx = {}, val = {};
    A.forEach((x, i) => {
      val["a" + i] = x;
      nx["a" + i] = i + 1 < A.length ? "a" + (i + 1) : null;
    });
    B.forEach((x, i) => {
      val["b" + i] = x;
      nx["b" + i] = i + 1 < B.length ? "b" + (i + 1) : null;
    });
    nx.d = null;
    val.d = "·";
    let a = A.length ? "a0" : null, b = B.length ? "b0" : null, tail = null, ch = null, look = null;
    const V = (x = {}) => Object.assign({ A: A.length, B: B.length, val: Object.assign({}, val), nx: Object.assign({}, nx), a, b, tail, ch, look }, x);
    const nm = (k) => k == null ? "None" : k === "d" ? "dummy" : "node " + val[k];
    const vars = () => ({ a: nm(a), b: nm(b), tail: tail == null ? "—" : nm(tail) });
    T.s("call", `Two sorted lists: A = ${A.join(" → ") || "empty"}, B = ${B.join(" → ") || "empty"}. Join them into one sorted list.`, {}, V());
    tail = "d";
    T.s("init", "Start the merged list with a dummy node, and a tail pointer on it.", vars(), V());
    for (; ; ) {
      const go = a != null && b != null;
      T.s("loop", go ? `Both lists still have nodes. Compare their fronts: ${val[a]} and ${val[b]}.` : `${a == null ? "A" : "B"} is used up.`, vars(), V());
      if (!go) break;
      T.op("cmp");
      const takeA = val[a] <= val[b];
      look = takeA ? a : b;
      T.s("cmp", takeA ? `${val[a]} ≤ ${val[b]}, so A's front comes first.` : `${val[b]} < ${val[a]}, so B's front comes first.`, vars(), V());
      if (takeA) {
        nx[tail] = a;
        T.op("flip");
        ch = tail;
        a = nx[a];
        T.s("takea", `Hook ${val[nx[tail]]} onto the merged list, and move A's front on to ${a == null ? "None" : val[a]}.`, vars(), V());
      } else {
        nx[tail] = b;
        T.op("flip");
        ch = tail;
        b = nx[b];
        T.s("takeb", `Hook ${val[nx[tail]]} onto the merged list, and move B's front on to ${b == null ? "None" : val[b]}.`, vars(), V());
      }
      tail = nx[tail];
      ch = null;
      look = null;
      T.s("tail", `tail moves to ${val[tail]}, the end of the merged list.`, vars(), V());
    }
    const rest = a != null ? a : b;
    nx[tail] = rest;
    T.op("flip");
    ch = tail;
    T.s("rest", rest == null ? "Both lists are used up." : `Whatever is left is already sorted, so hook it all on with one arrow, starting at ${val[rest]}.`, vars(), V());
    ch = null;
    const out = [...A, ...B].sort((x, y) => x - y);
    T.s("ret", "Return dummy.next: the merged list, built without copying a single node.", vars(), V({ done: 1 }));
    T.s("call", `print shows <b>${pyList(out)}</b>.`, vars(), V({ done: 1 }));
    return pyList(out);
  },
  view(s) {
    const gap = 96, nodes = [], links = [], chain = [], inChain = {};
    for (let c = "d"; c != null && !inChain[c]; c = s.nx[c]) {
      inChain[c] = 1;
      chain.push(c);
    }
    const ptr = {};
    const add = (p, k) => {
      if (k != null) (ptr[k] = ptr[k] || []).push(p);
    };
    add("a", s.a);
    add("b", s.b);
    add("tail", s.tail);
    const place = {};
    chain.forEach((k, i) => place[k] = [52 + i * gap, 170]);
    let ia = 0, ib = 0;
    for (let i = 0; i < s.A; i++) {
      const k = "a" + i;
      if (!place[k]) place[k] = [52 + (chain.length - 1 + ++ia) * gap - gap * 0.5, 52];
    }
    for (let i = 0; i < s.B; i++) {
      const k = "b" + i;
      if (!place[k]) place[k] = [52 + (chain.length - 1 + ++ib) * gap - gap * 0.5, 300];
    }
    Object.keys(place).forEach((k) => {
      if (k !== "d" && !(k in s.val)) return;
      nodes.push({ id: k, k: "m" + k, x: place[k][0], y: place[k][1], t: s.val[k], cls: (k === s.look ? "cur " : "") + (k === "d" ? "dim" : k[0] === "a" ? "" : "val") + (s.done && inChain[k] && k !== "d" ? " hit" : ""), flags: ptr[k] || [], top: k === "d" ? "dummy" : "" });
    });
    Object.keys(place).forEach((k) => {
      const t = s.nx[k];
      if (t == null || !place[t]) return;
      links.push({ a: k, b: t, cls: (s.ch === k ? "new " : "") + (inChain[k] && inChain[t] ? "good" : "") });
    });
    const W = 52 + (chain.length - 1 + Math.max(ia, ib, 1)) * gap + 50;
    return lxScene(nodes, links, { w: Math.max(W, 300), h: 380, label: "Two lists being merged", key: [["", "A (top) and B (bottom), not merged yet"], ["good", "the merged list (middle)"]] });
  },
  gen: (n) => {
    const a = dsRange(Math.ceil(n / 2)).map((i) => 2 * i), b = dsRange(Math.floor(n / 2)).map((i) => 2 * i + 1);
    return { a, b, vals: [...a, ...b] };
  },
  count: (I) => {
    let i = 0, j = 0, c = 0;
    while (i < I.a.length && j < I.b.length) {
      c++;
      if (I.a[i] <= I.b[j]) i++;
      else j++;
    }
    return c ? { cmp: c, flip: c + 1 } : { flip: 1 };
  }
});
alDef({
  id: "ll-intersect",
  group: "Linked lists",
  title: "Where two linked lists meet",
  blurb: "Two lists can share their last nodes. Walk both; when a pointer falls off its list, restart it on the other one. They arrive at the shared node together.",
  time: "O(n + m)",
  space: "O(1)",
  ops: "Pointer moves",
  opk: "visit",
  cost: "Each pointer walks at most its own list and then the other one: n + m moves each, O(n + m). Comparing every node of A with every node of B would be O(n·m), and a set of A's nodes would need O(n) memory.",
  inputs: [{ k: "a", label: "Only in A", type: "ints", def: "4, 1", min: 0, max: 4, lo: 0, hi: 99 }, { k: "b", label: "Only in B", type: "ints", def: "5, 6, 2", min: 0, max: 4, lo: 0, hi: 99 }, { k: "c", label: "Shared tail", type: "ints", def: "8, 7, 3", min: 0, max: 4, lo: 0, hi: 99 }],
  check: (I) => !I.a.length && !I.c.length ? "List A would be empty: give it at least one node." : !I.b.length && !I.c.length ? "List B would be empty: give it at least one node." : "",
  rand: () => ({ a: alRint(1 + Math.floor(Math.random() * 3), 1, 9).join(", "), b: alRint(1 + Math.floor(Math.random() * 4), 1, 9).join(", "), c: Math.random() < 0.2 ? "" : alRint(1 + Math.floor(Math.random() * 3), 10, 99).join(", ") }),
  src: `
${LL_PY_NODE}
def meeting_point(a, b):
    p = a                          #@init
    q = b
    while p is not q:              #@loop
        p = p.next if p is not None else b   #@p
        q = q.next if q is not None else a   #@q
    return p.val if p is not None else -1    #@ret

${tagFirst(llBuildPy([8, 7, 3], "shared"), "call")}
a = shared
for v in reversed([4, 1]):
    a = Node(v, a)
b = shared
for v in reversed([5, 6, 2]):
    b = Node(v, b)
print(meeting_point(a, b))`,
  call: (I) => `${llBuildPy(I.c, "shared")}
a = shared
for v in reversed(${pyList(I.a)}):
    a = Node(v, a)
b = shared
for v in reversed(${pyList(I.b)}):
    b = Node(v, b)
print(meeting_point(a, b))`,
  java: `
public class Main {
${LL_J_NODE}
    static int meetingPoint(Node a, Node b) {
        Node p = a;                                 //@init
        Node q = b;
        while (p != q) {                            //@loop
            p = (p != null) ? p.next : b;           //@p
            q = (q != null) ? q.next : a;           //@q
        }
        return (p != null) ? p.val : -1;            //@ret
    }

    static Node prepend(int[] vals, Node rest) {
        for (int i = vals.length - 1; i >= 0; i--) rest = new Node(vals[i], rest);
        return rest;
    }

    public static void main(String[] args) {
        int[] va = {4, 1}, vb = {5, 6, 2}, vc = {8, 7, 3};   //@call
        Node shared = prepend(vc, null);
        System.out.println(meetingPoint(prepend(va, shared), prepend(vb, shared)));
    }
}`,
  jcall: (I) => `int[] va = {${I.a.join(", ")}}, vb = {${I.b.join(", ")}}, vc = {${I.c.join(", ")}};`,
  pseudo: `
function meeting_point(a, b)
    p ← a, q ← b                            #@init
    while p is not q                        #@loop
        p ← p.next, or b if p fell off      #@p
        q ← q.next, or a if q fell off      #@q
    return p.value, or −1 if p is nothing   #@ret

print meeting_point(A, B)                   #@call`,
  trace(I, T) {
    const val = {}, nx = {}, seqA = [], seqB = [];
    I.a.forEach((x, i) => {
      val["a" + i] = x;
      seqA.push("a" + i);
    });
    I.b.forEach((x, i) => {
      val["b" + i] = x;
      seqB.push("b" + i);
    });
    I.c.forEach((x, i) => {
      val["c" + i] = x;
      seqA.push("c" + i);
      seqB.push("c" + i);
    });
    [seqA, seqB].forEach((sq) => sq.forEach((k, i) => nx[k] = i + 1 < sq.length ? sq[i + 1] : null));
    const hA = seqA[0], hB = seqB[0];
    let p = null, q = null, pw = 0, qw = 0;
    const V = (x = {}) => Object.assign({ a: I.a.length, b: I.b.length, c: I.c.length, val, nx, p, q, pw, qw }, x);
    const nm = (k) => k == null ? "None" : "node " + val[k];
    const vars = () => ({ p: nm(p), q: nm(q), "p walked": pw, "q walked": qw });
    T.s("call", `List A has ${seqA.length} nodes, list B has ${seqB.length}. ${I.c.length ? "They share their last " + I.c.length + ", but the code cannot see that." : "They share nothing."} Find the first shared node.`, {}, V());
    p = hA;
    q = hB;
    T.s("init", "p starts on A, q starts on B.", vars(), V());
    for (; ; ) {
      const same = p === q;
      T.s("loop", same ? p == null ? "Both are None at the same moment." : `p and q are on the same node, ${val[p]}.` : `p is on ${p == null ? "None" : val[p]}, q on ${q == null ? "None" : val[q]}. Not the same node.`, vars(), V({ hit: same }));
      if (same) break;
      const pOff = p == null;
      p = p != null ? nx[p] : hB;
      pw++;
      T.op("visit");
      T.s("p", pOff ? `p fell off the end, so it restarts at the head of the other list, ${val[hB]}.` : `p moves to ${p == null ? "None, the end of its list" : val[p]}.`, vars(), V());
      const qOff = q == null;
      q = q != null ? nx[q] : hA;
      qw++;
      T.op("visit");
      T.s("q", qOff ? `q fell off the end, so it restarts at the head of the other list, ${val[hA]}.` : `q moves to ${q == null ? "None, the end of its list" : val[q]}.`, vars(), V());
    }
    const res = p == null ? -1 : val[p];
    T.s("ret", p == null ? "They reached the end together without meeting: no shared node. Return <b>-1</b>." : `Both have walked the same distance (A + B before the shared part), so they arrive at the first shared node together: <b>${res}</b>.`, vars(), V({ hit: 1 }));
    T.s("call", `print shows <b>${res}</b>.`, vars(), V({ hit: 1 }));
    return String(res);
  },
  view(s) {
    const gap = 92, nodes = [], links = [], la = s.a, lb = s.b, off = Math.max(la, lb), ptr = {};
    if (s.p != null) (ptr[s.p] = ptr[s.p] || []).push("p");
    if (s.q != null) (ptr[s.q] = ptr[s.q] || []).push("q");
    const pos = {};
    for (let i = 0; i < la; i++) pos["a" + i] = [52 + (off - la + i) * gap, 50];
    for (let i = 0; i < lb; i++) pos["b" + i] = [52 + (off - lb + i) * gap, 270];
    for (let i = 0; i < s.c; i++) pos["c" + i] = [52 + (off + i) * gap + 20, 160];
    Object.keys(pos).forEach((k) => nodes.push({ id: k, k: "i" + k, x: pos[k][0], y: pos[k][1], t: s.val[k], cls: k === s.p || k === s.q ? s.hit && s.p === s.q ? "hit" : "cur" : k[0] === "c" ? "val" : "", flags: ptr[k] || [], top: k === "a0" ? "A" : k === "b0" ? "B" : "" }));
    const lastX = 52 + (off + Math.max(s.c, 0)) * gap + 20;
    nodes.push({ id: "none", kind: "none", x: lastX, y: 160, flags: [...s.p == null && s.pw ? ["p"] : [], ...s.q == null && s.qw ? ["q"] : []] });
    Object.keys(pos).forEach((k) => {
      links.push({ a: k, b: s.nx[k] == null ? "none" : s.nx[k] });
    });
    if (!s.c) {
    }
    return lxScene(nodes, links, { w: lastX + 40, h: 350, label: "Two lists that may share their tail", key: [["box", "shared nodes"], ["cur", "where p and q are"]] });
  },
  gen: (n) => {
    const k = Math.max(1, Math.floor(n / 3));
    return { a: dsRange(k), b: dsRange(n - 2 * k > 0 ? k + 1 : k), c: dsRange(Math.max(0, n - 2 * k - 1)) };
  },
  count: (I) => {
    const sa = [...I.a.map((_, i) => "a" + i), ...I.c.map((_, i) => "c" + i)], sb = [...I.b.map((_, i) => "b" + i), ...I.c.map((_, i) => "c" + i)], nx = {};
    [sa, sb].forEach((sq) => sq.forEach((k, i) => nx[k] = i + 1 < sq.length ? sq[i + 1] : null));
    let p = sa[0], q = sb[0], c = 0;
    while (p !== q) {
      p = p != null ? nx[p] : sb[0];
      q = q != null ? nx[q] : sa[0];
      c += 2;
    }
    return c ? { visit: c } : {};
  }
});

// src/js/26c-2-stacks.js
import { esc as esc3 } from "lr-shell";
var SQ_RE = /^\s*(?:(?:\d{1,2}|-|\?)\s+)*(?:\d{1,2}|-|\?)\s*$/;
var sqOps = (def, what) => ({ k: "ops", label: `Operations (a number adds it, - ${what}, ? looks)`, type: "str", def, max: 40, re: SQ_RE, reMsg: "use numbers 0 to 99, - and ?, separated by spaces" });
function sqCheck(I, cap) {
  const t = lxTokens(I.ops);
  let size = 0;
  if (t.length > 14) return "Operations: at most 14, so every step stays readable.";
  for (const x of t) {
    if (x === "-" || x === "?") {
      if (!size) return `Operations: "${x}" comes when nothing is stored. Add a value first.`;
      if (x === "-") size--;
    } else {
      if (cap && size === cap) continue;
      size++;
    }
  }
  return "";
}
function sqRand() {
  const t = [];
  let size = 0;
  const n = 7 + Math.floor(Math.random() * 5);
  for (let i = 0; i < n; i++) {
    const r = Math.random();
    if (size && r < 0.3) {
      t.push("-");
      size--;
    } else if (size && r < 0.4) t.push("?");
    else {
      t.push(String(1 + Math.floor(Math.random() * 98)));
      size++;
    }
  }
  return t.join(" ");
}
var sqGen = (n) => {
  const t = [];
  for (let i = 0; i < n; i++) t.push(i % 3 === 2 ? "-" : String(i % 90 + 1));
  return { ops: t.join(" ") };
};
var sqTape = (t, i) => alCells(t, { cls: Object.fromEntries(t.map((_, k) => [k, k < i ? "seen" : k === i ? "cur" : ""])), ptr: i >= 0 && i < t.length ? { [i]: ["op"] } : {}, label: "Operations", small: 1 });
alDef({
  id: "stack-ops",
  group: "Stacks and queues",
  title: "Stack: push, pop and peek",
  blurb: "Values go in and come out at the same end, the top. The last one in is the first one out.",
  time: "O(1) per operation",
  space: "O(n)",
  ops: "Pushes",
  opk: "push",
  cost: "Push, pop and peek only touch the top, so each is O(1) whatever the size (a Python list adds and removes at its end; Java's ArrayDeque at its head). The stack holds at most n values: O(n) memory.",
  inputs: [sqOps("4 7 ? - 9 - -", "pops")],
  check: (I) => sqCheck(I),
  rand: () => ({ ops: sqRand() }),
  src: `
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
  call: (I) => `print(run("${lxTokens(I.ops).join(" ")}"))`,
  java: `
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
  jcall: (I) => `System.out.println(run("${lxTokens(I.ops).join(" ")}"));`,
  pseudo: `
function run(ops)
    stack ← empty, out ← empty               #@init
    for each op in ops                       #@loop
        if op is "-": append pop(stack) to out          #@pop
        else if op is "?": append top of stack to out   #@peek
        else: push number op onto stack                 #@push
    return out                               #@ret

print run(ops)                               #@call`,
  trace(I, T) {
    const t = lxTokens(I.ops), st = [], out = [];
    let i = -1, fresh = false;
    const V = (x = {}) => Object.assign({ t, i, st: st.map((z) => Object.assign({}, z)), out: out.map((z) => Object.assign({}, z)), fresh }, x);
    const vars = () => ({ op: i >= 0 && i < t.length ? `"${t[i]}"` : "—", stack: pyList(st.map((z) => z.v)), out: pyList(out.map((z) => z.v)) });
    T.s("init", "An empty stack and an empty output.", vars(), V());
    t.forEach((op, k) => {
      i = k;
      fresh = false;
      T.s("loop", `Next operation: ${op === "-" ? "take the top value off" : op === "?" ? "look at the top value" : "put " + op + " on top"}.`, vars(), V());
      if (op === "-") {
        const z = st.pop();
        out.push(z);
        fresh = true;
        T.op("pop");
        T.s("pop", `Take the top value, ${z.v}, off the stack. It was the last one put on, so it comes off first.`, vars(), V({ lift: 1 }));
      } else if (op === "?") {
        const z = st[st.length - 1];
        out.push({ v: z.v, id: "p" + k });
        fresh = true;
        T.op("read");
        T.s("peek", `Look at the top value, ${z.v}, without taking it. It stays on the stack.`, vars(), V({ hi: 1 }));
      } else {
        st.push({ v: +op, id: "t" + k });
        T.op("push");
        T.g("aux", st.length);
        T.s("push", `Put ${op} on top. ${st.length > 1 ? "It covers " + st[st.length - 2].v + ", which cannot come out until " + op + " does." : "It is the only value."}`, vars(), V());
      }
    });
    i = t.length;
    fresh = false;
    const res = pyList(out.map((z) => z.v));
    T.s("ret", `All operations done. The values came out in the order ${out.map((z) => z.v).join(", ") || "none"}.`, vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const n = s.st.length;
    const pile = `<div class="lx-pile"><div class="lx-pin">${s.st.map((z, k) => `<b class="${k === n - 1 ? s.hi ? "cur" : "top" : ""}" data-k="${z.id}">${z.v}</b>`).join("") || "<em>empty</em>"}</div><span class="lx-ph">stack <span>top is at the top</span></span></div>`;
    return `<div class="lx-wrap">${sqTape(s.t, s.i)}<div class="lx-pair">${pile}</div>${lxOut("out:", s.out.map((z) => z.v), { fresh: s.fresh, keys: s.out.map((z) => z.id) })}</div>`;
  },
  gen: sqGen,
  count: (I) => {
    const c = {};
    let size = 0, mx = 0;
    lxTokens(I.ops).forEach((x) => {
      if (x === "-") {
        c.pop = (c.pop || 0) + 1;
        size--;
      } else if (x === "?") c.read = (c.read || 0) + 1;
      else {
        c.push = (c.push || 0) + 1;
        size++;
        mx = Math.max(mx, size);
      }
    });
    if (mx) c.aux = mx;
    return c;
  }
});
function sqQueue(shift) {
  return {
    group: "Stacks and queues",
    title: shift ? "Queue that shifts everyone forward" : "Queue: enqueue and dequeue",
    blurb: shift ? "Take from the front of a list with pop(0). Every value behind it has to move up one place." : "Add at the back, take from the front, and keep a front index so nothing ever shifts.",
    time: shift ? "O(n) per dequeue" : "O(1) per operation",
    space: "O(n)",
    ops: shift ? "Shifts" : "Reads",
    opk: shift ? "shift" : "read",
    cost: shift ? "Removing slot 0 of an array moves every value behind it one place: a dequeue from a queue of size s costs s − 1 shifts, so n dequeues can cost O(n²)." : "Enqueue writes one slot at the back; dequeue reads the slot at front and moves the front index on. Nothing shifts, so each is O(1). This simple version keeps served slots in memory; a ring buffer (next lesson) reuses them.",
    inputs: [sqOps("5 8 3 - 6 ? - -", "takes from the front")],
    check: (I) => sqCheck(I),
    rand: () => ({ ops: sqRand() }),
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
    call: (I) => `print(run("${lxTokens(I.ops).join(" ")}"))`,
    java: `
import java.util.*;

public class Main {
    static List<Integer> run(String ops) {
        List<Integer> items = new ArrayList<>();        //@init${shift ? "" : "\n        int front = 0;"}
        List<Integer> out = new ArrayList<>();
        for (String op : ops.split(" ")) {              //@loop
            if (op.equals("-")) {
                ${shift ? "out.add(items.remove(0));                   //@deq" : "out.add(items.get(front));                  //@deq\n                front++;"}
            } else if (op.equals("?")) {
                out.add(items.get(${shift ? "0" : "front"}));${shift ? "     " : " "}                  //@peek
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
    jcall: (I) => `System.out.println(run("${lxTokens(I.ops).join(" ")}"));`,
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
    trace(I, T) {
      const t = lxTokens(I.ops), items = [], out = [];
      let i = -1, front = 0, fresh = false, moved = 0;
      const V = (x = {}) => Object.assign({ t, i, items: items.map((z) => Object.assign({}, z)), front, out: out.map((z) => Object.assign({}, z)), fresh, shift }, x);
      const vars = () => Object.assign({ op: i >= 0 && i < t.length ? `"${t[i]}"` : "—", items: pyList(items.map((z) => z.v)) }, shift ? {} : { front }, { out: pyList(out.map((z) => z.v)) });
      T.s("init", shift ? "An empty list used as a queue: the front is slot 0." : "An empty list, and front = 0: the slot of the next value to serve.", vars(), V());
      t.forEach((op, k) => {
        i = k;
        fresh = false;
        T.s("loop", `Next operation: ${op === "-" ? "serve the front" : op === "?" ? "look at the front" : "join " + op + " at the back"}.`, vars(), V());
        if (op === "-") {
          if (shift) {
            const z = items.shift();
            out.push(z);
            fresh = true;
            moved = items.length;
            T.op("read");
            if (moved) T.op("shift", moved);
            T.s("deq", `Serve ${z.v}. Slot 0 is now empty, so ${moved ? `all ${moved} value${moved > 1 ? "s" : ""} behind it move${moved > 1 ? "" : "s"} up one slot. That is ${moved} shift${moved > 1 ? "s" : ""} for one dequeue.` : "nothing is left to move."}`, vars(), V());
          } else {
            const z = items[front];
            out.push({ v: z.v, id: z.id });
            items[front] = Object.assign({}, z, { id: "s" + z.id, served: 1 });
            front++;
            fresh = true;
            T.op("read");
            T.s("deq", `Serve ${z.v} and move front on to slot ${front}. Nobody moves: the next value is already where front points.`, vars(), V());
          }
        } else if (op === "?") {
          const z = items[shift ? 0 : front];
          out.push({ v: z.v, id: "p" + k });
          fresh = true;
          T.op("read");
          T.s("peek", `The front value is ${z.v}. Looking does not remove it.`, vars(), V());
        } else {
          items.push({ v: +op, id: "q" + k });
          T.op("write");
          T.g("aux", items.length);
          T.s("enq", `${op} joins at the back, slot ${items.length - 1}.`, vars(), V());
        }
      });
      i = t.length;
      fresh = false;
      const res = pyList(out.map((z) => z.v));
      T.s("ret", `Values were served in the order they arrived: first in, first out.`, vars(), V());
      T.s("call", `print shows <b>${res}</b>.`, vars(), V());
      return res;
    },
    view(s) {
      const cls = {}, ptr = {}, n = s.items.length;
      s.items.forEach((z, k) => {
        if (z.served) cls[k] = "dim";
      });
      const f = s.shift ? 0 : s.front;
      if (f < n) {
        alAdd(cls, f, "cur");
        alPtr(ptr, f, "front");
      }
      if (n && n - 1 >= f) alPtr(ptr, n - 1, "back");
      const tray = n ? alCells(s.items.map((z) => z.v), { cls, ptr, keys: s.items.map((z) => z.id), label: "Queue" }) : alCells([""], { cls: { 0: "hole" }, label: "Empty queue", noIdx: 1 });
      return `<div class="lx-wrap">${sqTape(s.t, s.i)}<div class="lx-tray"><p class="lx-th">items <span>${s.shift ? "front is always slot 0" : "grey slots were served; front moves instead"}</span></p>${tray}</div>${lxOut("served:", s.out.map((z) => z.v), { fresh: s.fresh, keys: s.out.map((z) => z.id) })}</div>`;
    },
    gen: sqGen,
    count: (I) => {
      const c = {};
      let size = 0, tot = 0;
      lxTokens(I.ops).forEach((x) => {
        if (x === "-") {
          c.read = (c.read || 0) + 1;
          size--;
          if (shift && size) c.shift = (c.shift || 0) + size;
        } else if (x === "?") c.read = (c.read || 0) + 1;
        else {
          c.write = (c.write || 0) + 1;
          size++;
          tot++;
        }
      });
      if (shift) {
        let s = 0, mx = 0;
        lxTokens(I.ops).forEach((x) => {
          if (x === "-") s--;
          else if (x !== "?") {
            s++;
            mx = Math.max(mx, s);
          }
        });
        if (mx) c.aux = mx;
      } else if (tot) c.aux = tot;
      return c;
    }
  };
}
alDef(Object.assign(sqQueue(true), { id: "queue-shift" }));
alDef(Object.assign(sqQueue(false), { id: "queue-ops" }));
alDef({
  id: "ring-buffer",
  group: "Stacks and queues",
  title: "Circular queue: a ring buffer",
  blurb: "A fixed number of slots used in a circle. head names the front; the back is head + size, wrapped round with %.",
  time: "O(1) per operation",
  space: "O(k)",
  ops: "Writes",
  opk: "write",
  cost: "Each operation reads or writes one slot and moves an index with %: O(1). Memory is fixed at k slots, whatever goes through the queue. When all k are full, a new value is refused instead of growing.",
  inputs: [sqOps("1 2 3 - 4 5 6 - 7", "takes from the front"), { k: "k", label: "Slots", type: "int", def: "4", lo: 2, hi: 8 }],
  check: (I) => sqCheck(I, I.k) || (lxTokens(I.ops).includes("?") ? "Operations: this lesson uses numbers and - only." : ""),
  /* the slot count must hold the most values the operations ever store at once, or a push is refused and a later "-" finds nothing */
  rand: () => {
    const ops = sqRand().split(" ").filter((x) => x !== "?").join(" ") || "1 2";
    let n = 0, most = 0;
    ops.split(" ").forEach((t) => {
      n += t === "-" ? -1 : 1;
      most = Math.max(most, n);
    });
    return { ops, k: String(Math.min(8, Math.max(most, 3 + Math.floor(Math.random() * 3)))) };
  },
  src: `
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
  call: (I) => `print(run("${lxTokens(I.ops).join(" ")}", ${I.k}))`,
  java: `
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
  jcall: (I) => `System.out.println(run("${lxTokens(I.ops).join(" ")}", ${I.k}));`,
  pseudo: `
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
  trace(I, T) {
    const t = lxTokens(I.ops), k = I.k, buf = Array(k).fill(null), out = [];
    let head = 0, size = 0, refused = 0, i = -1, fresh = false, calc = null, tl = null;
    const V = (x = {}) => Object.assign({ t, i, k, buf: buf.map((z) => z && Object.assign({}, z)), head, size, out: out.map((z) => Object.assign({}, z)), fresh, refused, calc, tl }, x);
    const vars = () => ({ op: i >= 0 && i < t.length ? `"${t[i]}"` : "—", head, size, refused, out: pyList(out.map((z) => z.v)) });
    T.s("init", `${k} empty slots arranged in a circle. head = 0 marks the front; the queue is empty.`, vars(), V());
    t.forEach((op, j) => {
      i = j;
      fresh = false;
      calc = null;
      tl = null;
      T.s("loop", op === "-" ? "Next: serve the front value." : `Next: ${op} wants to join.`, vars(), V());
      if (op === "-") {
        const z = buf[head];
        out.push(z);
        buf[head] = null;
        fresh = true;
        T.op("read");
        T.s("deq", `Serve ${z.v} from slot ${head}. The slot is free again.`, vars(), V());
        const was = head;
        head = (head + 1) % k;
        size--;
        calc = `(${was} + 1) % ${k} = ${head}`;
        T.s("wrap", head === 0 && was === k - 1 ? `head moves on, and wraps from the last slot back to slot 0. That is what % ${k} does.` : `head moves on to slot ${head}.`, vars(), V());
      } else if (size === k) {
        refused++;
        T.s("refuse", `All ${k} slots are full, so ${op} is turned away. A ring buffer never grows.`, vars(), V({ full: 1 }));
      } else {
        tl = (head + size) % k;
        calc = `(${head} + ${size}) % ${k} = ${tl}`;
        T.s("slot", `The back of the queue is ${size} slots after head: slot ${tl}${head + size >= k ? ", after wrapping round" : ""}.`, vars(), V());
        buf[tl] = { v: +op, id: "r" + j };
        size++;
        T.op("write");
        T.s("enq", `Write ${op} into slot ${tl}. Nothing shifts, and no new memory is needed.`, vars(), V());
      }
    });
    i = t.length;
    fresh = false;
    calc = null;
    tl = null;
    const res = `(${pyList(out.map((z) => z.v))}, ${refused})`;
    T.s("ret", `Done. ${out.length} served, ${refused} turned away.`, vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const ptr = {}, cls = {};
    const add = (i, p) => (ptr[i] = ptr[i] || []).push(p);
    add(s.head, "head");
    if (s.size < s.k) add((s.head + s.size) % s.k, "back");
    if (s.tl != null) cls[s.tl] = "cur";
    else if (s.size) cls[s.head] = "val";
    if (s.full) s.buf.forEach((_, i) => cls[i] = "gone");
    const ring = lxRing(s.buf.map((z) => z ? z.v : null), { keys: s.buf.map((z, i) => z ? z.id : "e" + i), ptr, cls, centre: [`${s.size} of ${s.k}`, "slots used"], label: `Ring of ${s.k} slots` });
    return `<div class="lx-wrap">${sqTape(s.t, s.i)}${ring}${s.calc ? `<p class="lx-calc">${esc3(s.calc)}</p>` : ""}${lxOut("served:", s.out.map((z) => z.v), { fresh: s.fresh, keys: s.out.map((z) => z.id) })}${s.refused ? `<p class="lx-note">turned away: <b>${s.refused}</b></p>` : ""}</div>`;
  },
  gen: (n) => {
    const t = [];
    for (let i = 0; i < n; i++) t.push(i % 2 ? "-" : String(i % 90 + 1));
    return { ops: t.join(" "), k: 4 };
  },
  count: (I) => {
    const c = {};
    let size = 0;
    lxTokens(I.ops).forEach((x) => {
      if (x === "-") {
        c.read = (c.read || 0) + 1;
        size--;
      } else if (size === I.k) {
      } else {
        c.write = (c.write || 0) + 1;
        size++;
      }
    });
    return c;
  }
});
var DQ_RE = /^\s*(?:[<>]\d{0,2}\s+)*[<>]\d{0,2}\s*$/;
alDef({
  id: "deque-ring",
  group: "Stacks and queues",
  title: "Deque: both ends open",
  blurb: "A double-ended queue adds and removes at the front and at the back, each in O(1), using a ring of slots.",
  time: "O(1) per operation",
  space: "O(cap)",
  ops: "Writes",
  opk: "write",
  cost: "Each operation touches one slot and moves head or size by one, wrapping with %: O(1) at both ends. A plain list is O(1) only at its back; inserting at its front shifts everything.",
  inputs: [{ k: "ops", label: "Operations (<5 adds 5 at the front, >5 at the back, < takes the front, > takes the back)", type: "str", def: ">3 >5 <1 >8 < > <9", max: 40, re: DQ_RE, reMsg: "use <n, >n, < and > separated by spaces" }],
  check: (I) => {
    const t = lxTokens(I.ops);
    let size = 0;
    if (t.length > 14) return "Operations: at most 14.";
    for (const x of t) {
      if (x.length === 1) {
        if (!size) return `Operations: "${x}" comes when the deque is empty.`;
        size--;
      } else {
        if (size === 8) return "Operations: the deque holds at most 8 values.";
        size++;
      }
    }
    return "";
  },
  rand: () => {
    const t = [];
    let size = 0;
    const n = 7 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) {
      const s = Math.random() < 0.5 ? "<" : ">";
      if (size && (Math.random() < 0.35 || size === 8)) {
        t.push(s);
        size--;
      } else {
        t.push(s + (1 + Math.floor(Math.random() * 98)));
        size++;
      }
    }
    return { ops: t.join(" ") };
  },
  src: `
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
  call: (I) => `print(run("${lxTokens(I.ops).join(" ")}"))`,
  java: `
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
  jcall: (I) => `System.out.println(run("${lxTokens(I.ops).join(" ")}"));`,
  pseudo: `
function run(ops)
    buf ← 8 empty slots, head ← 0, size ← 0   #@init
    for each op in ops                       #@loop
        "<":  take buf[head], head ← (head + 1) mod 8          #@popf
        ">":  take buf[(head + size − 1) mod 8]                #@popb
        "<n": head ← (head − 1) mod 8, buf[head] ← n           #@pushf
        ">n": buf[(head + size) mod 8] ← n                     #@pushb
    return out                               #@ret

print run(ops)                               #@call`,
  trace(I, T) {
    const t = lxTokens(I.ops), cap = 8, buf = Array(cap).fill(null), out = [];
    let head = 0, size = 0, i = -1, fresh = false, calc = null, hot = null;
    const V = (x = {}) => Object.assign({ t, i, buf: buf.map((z) => z && Object.assign({}, z)), head, size, out: out.map((z) => Object.assign({}, z)), fresh, calc, hot }, x);
    const vals = () => dsRange(size).map((j) => buf[(head + j) % cap].v);
    const vars = () => ({ op: i >= 0 && i < t.length ? `"${t[i]}"` : "—", head, size, "front to back": pyList(vals()) });
    T.s("init", "8 empty slots in a circle. head marks the front; the back is size slots later.", vars(), V());
    t.forEach((op, j) => {
      i = j;
      fresh = false;
      calc = null;
      hot = null;
      T.s("loop", op === "<" ? "Next: take from the front." : op === ">" ? "Next: take from the back." : op[0] === "<" ? `Next: add ${op.slice(1)} at the front.` : `Next: add ${op.slice(1)} at the back.`, vars(), V());
      if (op === "<") {
        const z = buf[head];
        out.push(z);
        buf[head] = null;
        const was = head;
        head = (head + 1) % cap;
        size--;
        fresh = true;
        T.op("read");
        calc = `head = (${was} + 1) % 8 = ${head}`;
        T.s("popf", `Take ${z.v} from the front (slot ${was}); head moves on to slot ${head}.`, vars(), V());
      } else if (op === ">") {
        const last = (head + size - 1) % cap, z = buf[last];
        out.push(z);
        buf[last] = null;
        size--;
        fresh = true;
        T.op("read");
        calc = `last = (${head} + ${size + 1} − 1) % 8 = ${last}`;
        T.s("popb", `Take ${z.v} from the back (slot ${last}). head does not move.`, vars(), V());
      } else if (op[0] === "<") {
        const was = head;
        head = (head - 1 + cap) % cap;
        buf[head] = { v: +op.slice(1), id: "d" + j };
        size++;
        T.op("write");
        hot = head;
        calc = `head = (${was} − 1) % 8 = ${head}`;
        T.s("pushf", `Step head back one slot${was === 0 ? ", wrapping from 0 round to 7," : ""} and write ${op.slice(1)} there. It is the new front; nobody shifted.`, vars(), V());
      } else {
        const at = (head + size) % cap;
        buf[at] = { v: +op.slice(1), id: "d" + j };
        size++;
        T.op("write");
        hot = at;
        calc = `(${head} + ${size - 1}) % 8 = ${at}`;
        T.s("pushb", `Write ${op.slice(1)} at the back, slot ${at}.`, vars(), V());
      }
    });
    i = t.length;
    fresh = false;
    calc = null;
    hot = null;
    const res = pyList(out.map((z) => z.v));
    T.s("ret", "Done. Both ends were used, and every operation touched one slot.", vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const ptr = {}, cls = {};
    (ptr[s.head] = ptr[s.head] || []).push("front");
    if (s.size) {
      const b = (s.head + s.size - 1) % 8;
      (ptr[b] = ptr[b] || []).push("back");
    }
    if (s.hot != null) cls[s.hot] = "cur";
    const ring = lxRing(s.buf.map((z) => z ? z.v : null), { keys: s.buf.map((z, i) => z ? z.id : "e" + i), ptr, cls, centre: [`${s.size}`, "values"], label: "Deque in a ring of 8 slots" });
    return `<div class="lx-wrap">${sqTape(s.t, s.i)}${ring}${s.calc ? `<p class="lx-calc">${esc3(s.calc)}</p>` : ""}${lxOut("taken out:", s.out.map((z) => z.v), { fresh: s.fresh, keys: s.out.map((z) => z.id) })}</div>`;
  },
  gen: (n) => {
    const t = [];
    for (let i = 0; i < n; i++) t.push([">" + (i % 90 + 1), "<" + (i % 90 + 1), "<", ">"][i % 4]);
    return { ops: t.join(" ") };
  },
  count: (I) => {
    const c = {};
    lxTokens(I.ops).forEach((x) => {
      if (x.length === 1) c.read = (c.read || 0) + 1;
      else c.write = (c.write || 0) + 1;
    });
    return c;
  }
});
var MS_IN = [{ k: "nums", label: "Temperatures", type: "ints", def: "73, 74, 75, 71, 69, 72, 76, 73", min: 1, max: 10, lo: 0, hi: 120 }];
var msRand = () => ({ nums: alRint(6 + Math.floor(Math.random() * 4), 60, 90).join(", ") });
function msBars(s) {
  const cls = {}, ptr = {};
  s.nums.forEach((_, k) => {
    if (s.done && s.done.includes(k)) cls[k] = "done";
  });
  (s.st || []).forEach((k) => alAdd(cls, k, "best"));
  if (s.i != null && s.i < s.nums.length) {
    alAdd(cls, s.i, "cur");
    alPtr(ptr, s.i, "today");
  }
  if (s.j != null) {
    alAdd(cls, s.j, s.hit ? "swap" : "small");
    alPtr(ptr, s.j, s.brute ? "later" : "waiting");
  }
  return alBars(s.nums, { cls, ptr, label: "Temperatures" });
}
function msAnswer(s) {
  return lxTray("answer", s.ans, { cls: Object.fromEntries(s.ans.map((_, k) => [k, k === s.set ? "found" : ""])) });
}
alDef({
  id: "warmer-brute",
  group: "Stacks and queues",
  title: "Warmer day: check every later day",
  blurb: "For each day, look at the days after it one by one until one is warmer.",
  time: "O(n²)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Day i may look at every later day: up to n − 1, n − 2, … comparisons. When temperatures only fall, that is n(n − 1)/2 comparisons: O(n²).",
  inputs: MS_IN,
  rand: msRand,
  src: `
def days_to_warmer(temps):
    answer = [0] * len(temps)      #@init
    for i in range(len(temps)):    #@loop
        for j in range(i + 1, len(temps)):
            if temps[j] > temps[i]:    #@cmp
                answer[i] = j - i      #@set
                break
    return answer                  #@ret

print(days_to_warmer([73, 74, 75, 71, 69, 72, 76, 73]))   #@call`,
  call: (I) => `print(days_to_warmer(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(Arrays.toString(daysToWarmer(${jArr(I.nums)})));`,
  pseudo: `
function days_to_warmer(temps)
    answer ← n zeros                         #@init
    for i ← 0 to n − 1                       #@loop
        for j ← i + 1 to n − 1
            if temps[j] > temps[i]           #@cmp
                answer[i] ← j − i, stop      #@set
    return answer                            #@ret

print days_to_warmer(temps)                  #@call`,
  trace(I, T) {
    const t = I.nums, n = t.length, ans = Array(n).fill(0), done = [];
    const V = (x = {}) => Object.assign({ nums: t, ans: [...ans], done: [...done], brute: 1 }, x);
    T.s("init", "For each day, find how many days until a warmer one. 0 means never.", {}, V());
    for (let i = 0; i < n; i++) {
      T.s("loop", `Day ${i} is ${t[i]}°. Look at the days after it, one by one.`, { i }, V({ i }));
      for (let j = i + 1; j < n; j++) {
        T.op("cmp");
        const hit = t[j] > t[i];
        T.s("cmp", hit ? `Day ${j} is ${t[j]}°, warmer than ${t[i]}°.` : `Day ${j} is ${t[j]}°, not warmer than ${t[i]}°. Keep looking.`, { i, j }, V({ i, j, hit }));
        if (hit) {
          ans[i] = j - i;
          T.s("set", `Day ${i} waits ${j - i} day${j - i > 1 ? "s" : ""}.`, { i, j, [`answer[${i}]`]: j - i }, V({ i, j, hit, set: i }));
          break;
        }
      }
      done.push(i);
    }
    T.s("ret", "Every day checked. Notice how often the same later days were looked at again and again.", {}, V());
    T.s("call", `print shows <b>${pyList(ans)}</b>.`, {}, V());
    return pyList(ans);
  },
  view(s) {
    return `<div class="lx-wrap">${msBars(s)}${msAnswer(s)}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "best" ? dsRange(n) : kind === "worst" ? dsRange(n).map((i) => n - i) : alRint(n, 0, 120) }),
  count: (I) => {
    const t = I.nums, n = t.length;
    let c = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      c++;
      if (t[j] > t[i]) break;
    }
    return c ? { cmp: c } : {};
  }
});
alDef({
  id: "mono-stack",
  group: "Stacks and queues",
  title: "Monotonic stack: next warmer day",
  blurb: "Keep the days still waiting for a warmer one on a stack. Each new day settles every colder day on top, then waits itself.",
  time: "O(n)",
  space: "O(n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Every day is pushed once and popped at most once, so there are at most 2n stack operations. Each comparison either pops a day or ends the inner loop: at most 2n comparisons, O(n), instead of O(n²).",
  inputs: MS_IN,
  rand: msRand,
  src: `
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
  call: (I) => `print(days_to_warmer(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(Arrays.toString(daysToWarmer(${jArr(I.nums)})));`,
  pseudo: `
function days_to_warmer(temps)
    answer ← n zeros, stack ← empty          #@init
    for i ← 0 to n − 1                       #@loop
        while stack not empty and temps[top] < temps[i]   #@cmp
            j ← pop                          #@pop
            answer[j] ← i − j                #@set
        push i                               #@push
    return answer                            #@ret

print days_to_warmer(temps)                  #@call`,
  trace(I, T) {
    const t = I.nums, n = t.length, ans = Array(n).fill(0), st = [], done = [];
    const V = (x = {}) => Object.assign({ nums: t, ans: [...ans], st: [...st], done: [...done] }, x);
    const vars = (x = {}) => Object.assign({ stack: pyList(st), answer: pyList(ans) }, x);
    T.s("init", "The stack will hold days still waiting for a warmer day. Their temperatures always fall from bottom to top.", vars(), V());
    for (let i = 0; i < n; i++) {
      T.s("loop", `Day ${i}: ${t[i]}°.${st.length ? ` ${st.length} day${st.length > 1 ? "s are" : " is"} waiting.` : ""}`, vars({ i }), V({ i }));
      for (; ; ) {
        if (!st.length) {
          T.s("cmp", "Nobody is waiting.", vars({ i }), V({ i }));
          break;
        }
        const j = st[st.length - 1];
        T.op("cmp");
        const hit = t[j] < t[i];
        T.s("cmp", hit ? `The day on top, day ${j} (${t[j]}°), is colder than today. Today is its answer.` : `The day on top, day ${j} (${t[j]}°), is not colder than ${t[i]}°. It keeps waiting, and so does everyone below it: they are even warmer.`, vars({ i }), V({ i, j, hit }));
        if (!hit) break;
        st.pop();
        T.op("pop");
        T.s("pop", `Take day ${j} off the stack: it has found its warmer day.`, vars({ i, j }), V({ i, j, hit: 1 }));
        ans[j] = i - j;
        done.push(j);
        T.s("set", `Day ${j} waited ${i - j} day${i - j > 1 ? "s" : ""}.`, vars({ i, j }), V({ i, set: j }));
      }
      st.push(i);
      T.op("push");
      T.g("aux", st.length);
      T.s("push", `Day ${i} now waits on top of the stack.`, vars({ i }), V({ i }));
    }
    T.s("ret", `${st.length ? "Days still on the stack never got warmer: their answer stays 0. " : ""}Each day went on and came off the stack at most once.`, vars(), V());
    T.s("call", `print shows <b>${pyList(ans)}</b>.`, vars(), V());
    return pyList(ans);
  },
  view(s) {
    const pile = `<div class="lx-pile"><div class="lx-pin">${s.st.map((k, q) => `<b class="${q === s.st.length - 1 ? "top" : ""}" data-k="m${k}">${s.nums[k]}°<small>day ${k}</small></b>`).join("") || "<em>empty</em>"}</div><span class="lx-ph">waiting days <span>(a stack)</span></span></div>`;
    return `<div class="lx-wrap"><div class="lx-pair"><div class="lx-tray">${msBars(s)}</div>${pile}</div>${msAnswer(s)}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "best" ? dsRange(n) : kind === "worst" ? dsRange(n).map((i) => n - i) : alRint(n, 0, 120) }),
  count: (I) => {
    const t = I.nums, st = [], c = { cmp: 0, pop: 0, push: 0 };
    let mx = 0;
    for (let i = 0; i < t.length; i++) {
      while (st.length) {
        c.cmp++;
        if (t[st[st.length - 1]] < t[i]) {
          st.pop();
          c.pop++;
        } else break;
      }
      st.push(i);
      c.push++;
      mx = Math.max(mx, st.length);
    }
    const r = {};
    Object.entries(c).forEach(([k, v]) => {
      if (v) r[k] = v;
    });
    if (mx) r.aux = mx;
    return r;
  }
});
alDef({
  id: "window-max",
  group: "Stacks and queues",
  title: "Monotonic queue: largest in every window",
  blurb: "Slide a window of k values. A deque keeps only the values that could still be the largest, biggest at the front.",
  time: "O(n)",
  space: "O(k)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Each index joins the deque once and leaves it at most once, from the front or the back. Comparisons that keep a value end the loop, so there are at most 2n comparisons: O(n), against O(n·k) for scanning every window.",
  inputs: [{ k: "nums", label: "Values", type: "ints", def: "1, 3, -1, -3, 5, 3, 6, 7", min: 1, max: 10, lo: -99, hi: 99 }, { k: "k", label: "Window size", type: "int", def: "3", lo: 1, hi: 6 }],
  check: (I) => I.k > I.nums.length ? `Window size: at most ${I.nums.length}, the number of values.` : "",
  rand: () => ({ nums: alRint(7 + Math.floor(Math.random() * 3), -9, 20).join(", "), k: String(2 + Math.floor(Math.random() * 3)) }),
  src: `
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
  call: (I) => `print(window_max(${pyList(I.nums)}, ${I.k}))`,
  java: `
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
  jcall: (I) => `System.out.println(windowMax(${jArr(I.nums)}, ${I.k}));`,
  pseudo: `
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
  trace(I, T) {
    const a = I.nums, k = I.k, n = a.length, dq = [], out = [];
    let fresh = false;
    const V = (x = {}) => Object.assign({ a, k, dq: [...dq], out: [...out], fresh }, x);
    const vars = (x = {}) => Object.assign({ deque: pyList(dq), out: pyList(out) }, x);
    T.s("init", `A window of ${k} slides over the values. The deque keeps indexes of values that could still be a window's largest, largest first.`, vars(), V());
    for (let i = 0; i < n; i++) {
      fresh = false;
      T.s("loop", `${a[i]} enters the window.${i - k >= 0 ? ` ${a[i - k]} leaves it.` : ""}`, vars({ i }), V({ i }));
      if (dq.length && dq[0] <= i - k) {
        const g = dq.shift();
        T.op("pop");
        T.s("expire", `The front of the deque, ${a[g]}, is no longer inside the window. Drop it from the front.`, vars({ i }), V({ i, gone: g }));
      }
      for (; ; ) {
        if (!dq.length) break;
        const b = dq[dq.length - 1];
        T.op("cmp");
        const drop = a[b] <= a[i];
        T.s("cmp", drop ? `${a[b]} at the back is no bigger than ${a[i]}, and it will leave the window sooner. It can never be the largest again.` : `${a[b]} at the back is bigger than ${a[i]}. Stop: everything in front of it is bigger still.`, vars({ i }), V({ i, look: b }));
        if (!drop) break;
        dq.pop();
        T.op("pop");
        T.s("drop", `Throw ${a[b]} away.`, vars({ i }), V({ i }));
      }
      dq.push(i);
      T.op("push");
      T.g("aux", dq.length);
      T.s("push", `Add ${a[i]} at the back. The deque still runs from largest to smallest.`, vars({ i }), V({ i }));
      if (i >= k - 1) {
        out.push(a[dq[0]]);
        fresh = true;
        T.s("out", `The window ${a.slice(i - k + 1, i + 1).join(", ")} is full. Its largest is at the front of the deque: <b>${a[dq[0]]}</b>. No need to look at the whole window.`, vars({ i }), V({ i }));
      }
    }
    fresh = false;
    T.s("ret", `One largest value for each of the ${n - k + 1} windows.`, vars(), V());
    T.s("call", `print shows <b>${pyList(out)}</b>.`, vars(), V());
    return pyList(out);
  },
  view(s) {
    const cls = {}, ptr = {}, i = s.i;
    if (i != null) {
      for (let j = Math.max(0, i - s.k + 1); j <= i; j++) alAdd(cls, j, "win");
      alAdd(cls, i, "cur");
      alPtr(ptr, i, "i");
    }
    if (s.look != null) alAdd(cls, s.look, "best");
    if (s.gone != null) alAdd(cls, s.gone, "leave");
    const dqRow = s.dq.length ? alCells(s.dq.map((j) => s.a[j]), { keys: s.dq.map((j) => "w" + j), cls: { 0: "found", [s.dq.length - 1]: s.look === s.dq[s.dq.length - 1] ? "best" : "" }, ptr: s.dq.length > 1 ? { 0: ["front"], [s.dq.length - 1]: ["back"] } : { 0: ["front"] }, label: "Deque", noIdx: 1 }) : alCells([""], { cls: { 0: "hole" }, noIdx: 1, label: "Empty deque" });
    return `<div class="lx-wrap">${alCells(s.a, { cls, ptr, label: "Values" })}<div class="lx-tray"><p class="lx-th">deque <span>largest at the front</span></p>${dqRow}</div>${lxOut("largest per window:", s.out, { fresh: s.fresh })}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "best" ? dsRange(n) : kind === "worst" ? dsRange(n).map((i) => n - i) : alRint(n, -99, 99), k: Math.min(3, Math.max(1, n)) }),
  count: (I) => {
    const a = I.nums, k = I.k, dq = [], c = { cmp: 0, pop: 0, push: 0 };
    let mx = 0;
    for (let i = 0; i < a.length; i++) {
      if (dq.length && dq[0] <= i - k) {
        dq.shift();
        c.pop++;
      }
      while (dq.length) {
        c.cmp++;
        if (a[dq[dq.length - 1]] <= a[i]) {
          dq.pop();
          c.pop++;
        } else break;
      }
      dq.push(i);
      c.push++;
      mx = Math.max(mx, dq.length);
    }
    const r = {};
    Object.entries(c).forEach(([q, v]) => {
      if (v) r[q] = v;
    });
    if (mx) r.aux = mx;
    return r;
  }
});
function exParse(s) {
  let i = 0;
  const sp = () => {
    while (s[i] === " ") i++;
  };
  const num = () => {
    sp();
    if (s[i] === "(") {
      i++;
      const v3 = expr();
      sp();
      if (s[i] !== ")") throw "a bracket is not closed";
      i++;
      return v3;
    }
    if (!/\d/.test(s[i] || "")) throw "each operator needs a number on both sides";
    let v2 = 0;
    while (/\d/.test(s[i] || "")) v2 = v2 * 10 + +s[i++];
    return v2;
  };
  const term = () => {
    let v2 = num();
    for (; ; ) {
      sp();
      if (s[i] === "*") {
        i++;
        v2 *= num();
      } else return v2;
    }
  };
  const expr = () => {
    let v2 = term();
    for (; ; ) {
      sp();
      if (s[i] === "+") {
        i++;
        v2 += term();
      } else if (s[i] === "-") {
        i++;
        v2 -= term();
      } else return v2;
    }
  };
  const v = expr();
  sp();
  if (i < s.length) throw s[i] === ")" ? "a closing bracket has no opening one" : "something is left over at the end";
  return v;
}
alDef({
  id: "expr-eval",
  group: "Stacks and queues",
  title: "Evaluate an expression with two stacks",
  blurb: "Numbers wait on one stack, operators on another. An operator is applied as soon as nothing with higher priority can still come first.",
  time: "O(n)",
  space: "O(n)",
  ops: "Pushes",
  opk: "push",
  cost: "Each number and each operator is pushed once and popped once, and each operation applies one operator: O(n) for n characters. Both stacks can hold O(n) items, for example with many open brackets.",
  inputs: [{ k: "text", label: "Expression (whole numbers, + − × as *, brackets)", type: "str", def: "2 + 3 * (4 - 1) - 5", max: 30, re: /^[0-9+\-*() ]+$/, reMsg: "use digits, + - * ( ) and spaces" }],
  check: (I) => {
    try {
      const v = exParse(I.text);
      return Math.abs(v) > 1e12 ? "Expression: the result is too large to show." : "";
    } catch (e) {
      return "Expression: " + e + ".";
    }
  },
  rand: () => {
    const d = () => String(1 + Math.floor(Math.random() * 9)), o = () => "+-*"[Math.floor(Math.random() * 3)];
    let s = d() + " " + o() + " " + d();
    if (Math.random() < 0.6) s = `(${s})`;
    s += ` ${o()} ${d()}`;
    if (Math.random() < 0.5) s += ` ${o()} ${d()}`;
    return { text: s };
  },
  src: `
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
  call: (I) => `print(evaluate("${I.text}"))`,
  java: `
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
  jcall: (I) => `System.out.println(evaluate("${I.text}"));`,
  pseudo: `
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
  trace(I, T) {
    const s = I.text, nums = [], ops = [];
    let i = 0, calc = null, uid = 0, at = -1, span = null;
    const prec = (o) => o === "*" ? 2 : 1, sym = (o) => o === "*" ? "×" : o === "-" ? "−" : o;
    const V = (x = {}) => Object.assign({ s, at, span, nums: nums.map((z) => Object.assign({}, z)), ops: ops.map((z) => Object.assign({}, z)), calc }, x);
    const vars = () => ({ nums: pyList(nums.map((z) => z.v)), ops: pyStrList(ops.map((z) => z.v)) });
    const apply = (tag, why) => {
      const o = ops.pop(), b = nums.pop(), a = nums.pop();
      T.op("pop", 3);
      const r2 = o.v === "+" ? a.v + b.v : o.v === "-" ? a.v - b.v : a.v * b.v;
      nums.push({ v: r2, id: "e" + uid++ });
      T.op("push");
      T.op(o.v === "*" ? "mul" : "add");
      calc = `${a.v} ${sym(o.v)} ${b.v} = ${r2}`;
      T.s(tag, `${why} Take ${sym(o.v)} and the top two numbers, ${a.v} and ${b.v}: ${a.v} ${sym(o.v)} ${b.v} = <b>${r2}</b>. Push the result back.`, vars(), V());
      calc = null;
    };
    T.s("init", "Two empty stacks: numbers waiting to be used, and operators waiting to be applied.", vars(), V());
    while (i < s.length) {
      const ch = s[i];
      at = i;
      span = null;
      if (ch === " ") {
        i++;
        continue;
      }
      T.s("loop", /\d/.test(ch) ? "A digit: read the whole number." : `Read "${sym(ch)}".`, vars(), V());
      if (/\d/.test(ch)) {
        let n = 0;
        const st = i;
        while (i < s.length && /\d/.test(s[i])) n = n * 10 + +s[i++];
        span = [st, i - 1];
        nums.push({ v: n, id: "e" + uid++ });
        T.op("push");
        T.g("aux", nums.length + ops.length);
        T.s("num", `Push ${n} on the number stack. It waits until an operator needs it.`, vars(), V());
        continue;
      }
      if (ch === "(") {
        ops.push({ v: "(", id: "o" + i });
        T.op("push");
        T.g("aux", nums.length + ops.length);
        T.s("open", 'Push "(" as a wall: nothing before it may be applied until its ")" arrives.', vars(), V());
      } else if (ch === ")") {
        for (; ; ) {
          const top = ops[ops.length - 1];
          T.s("close", top.v === "(" ? 'The top is "(": the bracket is finished.' : `The top operator is ${sym(top.v)}, still inside the bracket.`, vars(), V());
          if (top.v === "(") break;
          apply("applyc", "Finish the bracket first.");
        }
        ops.pop();
        T.op("pop");
        T.s("unpar", 'Pop the "(". The bracket has become one number.', vars(), V());
      } else {
        for (; ; ) {
          const top = ops[ops.length - 1], go = top && top.v !== "(" && prec(top.v) >= prec(ch);
          T.s("prec", !top ? "No operator is waiting." : top.v === "(" ? 'The top is "(", a wall: stop.' : go ? `${sym(top.v)} on top has ${prec(top.v) > prec(ch) ? "higher" : "the same"} priority as ${sym(ch)}, so it must be done first.` : `${sym(top.v)} on top has lower priority than ${sym(ch)}: it has to wait.`, vars(), V());
          if (!go) break;
          apply("applyp", `${sym(top.v)} goes before ${sym(ch)}.`);
        }
        ops.push({ v: ch, id: "o" + i });
        T.op("push");
        T.g("aux", nums.length + ops.length);
        T.s("pushop", `Push ${sym(ch)}. It waits for its right-hand number.`, vars(), V());
      }
      i++;
    }
    at = s.length;
    span = null;
    for (; ; ) {
      T.s("drain", ops.length ? `The text is finished. ${ops.length} operator${ops.length > 1 ? "s" : ""} still waiting: apply them, top first.` : "No operators left.", vars(), V());
      if (!ops.length) break;
      apply("applyd", "Clear the waiting operators.");
    }
    const r = nums[0].v;
    T.s("ret", `One number is left: <b>${r}</b>. That is the value of the whole expression.`, vars(), V());
    T.s("call", `print shows <b>${r}</b>.`, vars(), V());
    return String(r);
  },
  view(v) {
    const pos = [], ch = [];
    [...v.s].forEach((c, k) => {
      if (c !== " ") {
        pos[k] = ch.length;
        ch.push(c === "*" ? "×" : c === "-" ? "−" : c);
      }
    });
    const cls = {}, ptr = {}, P = (k) => pos[k];
    [...v.s].forEach((c, k) => {
      if (c !== " " && k < v.at && !(v.span && k >= v.span[0])) cls[P(k)] = "seen";
    });
    if (v.span) {
      for (let k = v.span[0]; k <= v.span[1]; k++) alAdd(cls, P(k), "cur");
      alPtr(ptr, P(v.span[0]), "i");
    } else if (v.at >= 0 && v.at < v.s.length && P(v.at) != null) {
      alAdd(cls, P(v.at), "cur");
      alPtr(ptr, P(v.at), "i");
    }
    const pile = (label, a, f) => `<div class="lx-pile"><div class="lx-pin">${a.map((z, k) => `<b class="${k === a.length - 1 ? "top" : ""}" data-k="${z.id}">${esc3(f(z.v))}</b>`).join("") || "<em>empty</em>"}</div><span class="lx-ph">${label}</span></div>`;
    const sym = (o) => o === "*" ? "×" : o === "-" ? "−" : o;
    return `<div class="lx-wrap">${alCells(ch, { cls, ptr, label: "Expression", noIdx: 1 })}<div class="lx-pair">${pile("numbers", v.nums, String)}${pile("operators", v.ops, sym)}</div>${v.calc ? `<p class="lx-calc"><b>${esc3(v.calc)}</b></p>` : '<p class="lx-calc" style="visibility:hidden">·</p>'}</div>`;
  },
  gen: (n) => {
    let t = "1";
    for (let i = 1; i < Math.max(1, Math.ceil(n / 2)); i++) t += (i % 3 ? " + " : " * ") + (i % 9 + 1);
    return { text: t };
  },
  count: (I) => {
    const s = I.text, nums = [], ops = [], c = {}, prec = (o) => o === "*" ? 2 : 1;
    let mx = 0;
    const inc = (k, n) => c[k] = (c[k] || 0) + (n || 1);
    const ap = () => {
      const o = ops.pop(), b = nums.pop(), a = nums.pop();
      inc("pop", 3);
      nums.push(o === "+" ? a + b : o === "-" ? a - b : a * b);
      inc("push");
      inc(o === "*" ? "mul" : "add");
    };
    for (let i = 0; i < s.length; ) {
      const ch = s[i];
      if (/\d/.test(ch)) {
        let n = 0;
        while (i < s.length && /\d/.test(s[i])) n = n * 10 + +s[i++];
        nums.push(n);
        inc("push");
        mx = Math.max(mx, nums.length + ops.length);
        continue;
      }
      if (ch === "(") {
        ops.push(ch);
        inc("push");
        mx = Math.max(mx, nums.length + ops.length);
      } else if (ch === ")") {
        while (ops[ops.length - 1] !== "(") ap();
        ops.pop();
        inc("pop");
      } else if ("+-*".includes(ch)) {
        while (ops.length && ops[ops.length - 1] !== "(" && prec(ops[ops.length - 1]) >= prec(ch)) ap();
        ops.push(ch);
        inc("push");
        mx = Math.max(mx, nums.length + ops.length);
      }
      i++;
    }
    while (ops.length) ap();
    if (mx) c.aux = mx;
    return c;
  }
});

// src/js/26c-3-search.js
function bsaDays(w, cap) {
  const g = [[]];
  let load = 0;
  w.forEach((x) => {
    if (load + x > cap) {
      g.push([]);
      load = 0;
    }
    load += x;
    g[g.length - 1].push(x);
  });
  return g;
}
alDef({
  id: "bs-answer",
  group: "Searching",
  title: "Binary search on the answer",
  blurb: "Guess a ship size, check in one pass whether it delivers everything in time, and halve the range of sizes after every check.",
  time: "O(n log S)",
  space: "O(1)",
  ops: "Checks",
  opk: "call",
  cost: "Sizes run from the heaviest package (max) to everything at once (sum). Each check walks the n packages once, and each check halves the range, so about log₂(sum − max) checks: O(n log S). Trying every size one by one would need up to sum − max checks.",
  inputs: [{ k: "nums", label: "Package weights, in order", type: "ints", def: "3, 2, 2, 4, 1, 4", min: 1, max: 9, lo: 1, hi: 30 }, { k: "days", label: "Days allowed", type: "int", def: "3", lo: 1, hi: 9 }],
  check: (I) => I.days > I.nums.length ? `Days: at most ${I.nums.length}, one per package.` : "",
  rand: () => {
    const w = alRint(5 + Math.floor(Math.random() * 4), 1, 12);
    return { nums: w.join(", "), days: String(2 + Math.floor(Math.random() * 3)) };
  },
  src: `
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
  call: (I) => `print(min_capacity(${pyList(I.nums)}, ${I.days}))`,
  java: `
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
  jcall: (I) => `System.out.println(minCapacity(${jArr(I.nums)}, ${I.days}));`,
  pseudo: `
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
  trace(I, T) {
    const w = I.nums, L0 = Math.max(...w), H0 = w.reduce((a, b) => a + b, 0);
    let lo = L0, hi = H0, mid = null, g = null;
    const V = (x = {}) => Object.assign({ w, days: I.days, L0, H0, lo, hi, mid, g }, x);
    const vars = () => ({ lo, hi, mid: mid == null ? "—" : mid });
    T.s("init", `The ship must carry the heaviest package, so it needs at least ${L0}. With ${H0} it could take everything on day one. The answer is somewhere from ${L0} to ${H0}.`, vars(), V());
    for (; ; ) {
      g = null;
      T.s("loop", lo < hi ? `${hi - lo + 1} sizes are still possible, from ${lo} to ${hi}.` : `Only ${lo} is left.`, vars(), V());
      if (lo >= hi) break;
      mid = Math.floor((lo + hi) / 2);
      T.s("mid", `Try the size in the middle: ${mid}.`, vars(), V());
      g = bsaDays(w, mid);
      T.op("call");
      T.op("read", w.length);
      const ok = g.length <= I.days;
      T.s("check", `Load the packages in order with a ship of ${mid}: it takes ${g.length} day${g.length > 1 ? "s" : ""}. ${ok ? `That is within ${I.days}.` : `That is more than ${I.days}.`}`, vars(), V({ ok }));
      if (ok) {
        hi = mid;
        T.s("left", `${mid} works, so any bigger ship works too. Throw away everything above ${mid}.`, vars(), V({ ok }));
      } else {
        lo = mid + 1;
        T.s("right", `${mid} is too small, so every smaller ship is too. Throw away ${mid} and below.`, vars(), V({ ok }));
      }
    }
    mid = null;
    g = bsaDays(w, lo);
    T.s("ret", `The smallest ship that delivers in ${I.days} days carries <b>${lo}</b>.`, vars(), V({ ok: 1 }));
    T.s("call", `print shows <b>${lo}</b>.`, vars(), V({ ok: 1 }));
    return String(lo);
  },
  view(s) {
    const span = Math.max(1, s.H0 - s.L0), pc = (x) => (100 * (x - s.L0) / span).toFixed(2);
    const range = `<div class="lx-range"><div class="lx-rl"><span>smallest possible <b>${s.L0}</b></span><span>still possible: <b>${s.lo}</b> to <b>${s.hi}</b></span><span>largest <b>${s.H0}</b></span></div>
      <div class="lx-rt"><div class="lx-rin" style="left:${pc(s.lo)}%;width:max(6px, ${(100 * (s.hi - s.lo) / span).toFixed(2)}%)"></div>${s.mid != null ? `<div class="lx-rmid" style="left:${pc(s.mid)}%"></div>` : ""}</div>
      <div class="lx-rl"><span></span><span>${s.mid != null ? `trying <b>${s.mid}</b>` : ""}</span><span></span></div></div>`;
    const days = s.g ? `<div class="lx-days">${s.g.map((d, k) => `<div class="lx-day${k >= s.days ? " over" : ""}"><p>day ${k + 1} · ${d.reduce((a, b) => a + b, 0)}</p><div>${d.map((x) => `<b>${x}</b>`).join("")}</div></div>`).join("")}</div>` : alCells(s.w, { label: "Packages" });
    return `<div class="lx-wrap">${range}${days}${s.g ? `<p class="lx-note">${s.g.length} day${s.g.length > 1 ? "s" : ""} needed, ${s.days} allowed</p>` : ""}</div>`;
  },
  gen: (n) => ({ nums: dsRange(n).map((i) => i % 9 + 1), days: Math.max(1, Math.floor(n / 3)) }),
  count: (I) => {
    const w = I.nums;
    let lo = Math.max(...w), hi = w.reduce((a, b) => a + b, 0), c = 0;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      c++;
      if (bsaDays(w, mid).length <= I.days) hi = mid;
      else lo = mid + 1;
    }
    return c ? { call: c, read: c * w.length } : {};
  }
});
var rotOk = (a) => {
  let d = 0;
  for (let i = 0; i + 1 < a.length; i++) if (a[i] > a[i + 1]) d++;
  return new Set(a).size === a.length && (d === 0 || d === 1 && a[a.length - 1] < a[0]);
};
alDef({
  id: "rotated-search",
  group: "Searching",
  title: "Search a rotated sorted array",
  blurb: "A sorted list was turned round at some point. At every middle, one half is still in order: check if the target is in it, and throw the other half away.",
  time: "O(log n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Each round looks at a constant number of values and halves the range, exactly like binary search: O(log n). Undoing the rotation first, or scanning, would be O(n).",
  inputs: [{ k: "nums", label: "Rotated sorted values (all different)", type: "ints", def: "15, 18, 22, 3, 5, 8, 11, 13", min: 1, max: 12, lo: -99, hi: 99 }, { k: "target", label: "Find", type: "int", def: "5", lo: -99, hi: 99 }],
  check: (I) => rotOk(I.nums) ? "" : "Values: give a sorted list of different numbers, turned round once (like 15, 18, 22, 3, 5, 8).",
  rand: () => {
    const s = alSortedUniq(7 + Math.floor(Math.random() * 4), 1, 60), k = Math.floor(Math.random() * s.length), a = [...s.slice(k), ...s.slice(0, k)];
    return { nums: a.join(", "), target: String(Math.random() < 0.8 ? a[Math.floor(Math.random() * a.length)] : 61) };
  },
  src: `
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
  call: (I) => `print(search(${pyList(I.nums)}, ${I.target}))`,
  java: `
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
  jcall: (I) => `System.out.println(search(${jArr(I.nums)}, ${I.target}));`,
  pseudo: `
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
  trace(I, T) {
    const a = I.nums, t = I.target;
    let lo = 0, hi = a.length - 1, mid = null, sorted = null;
    const V = (x = {}) => Object.assign({ a, lo, hi, mid, sorted }, x);
    const vars = () => ({ lo, hi, mid: mid == null ? "—" : mid, target: t });
    T.s("init", `The list was sorted, then turned round. Look for ${t} between both ends.`, vars(), V());
    for (; ; ) {
      sorted = null;
      T.s("loop", lo <= hi ? `${hi - lo + 1} value${hi - lo ? "s are" : " is"} still possible.` : "Nothing is left to search.", vars(), V());
      if (lo > hi) break;
      mid = Math.floor((lo + hi) / 2);
      T.s("mid", `The middle is position ${mid}, holding ${a[mid]}.`, vars(), V());
      T.op("cmp");
      const hit = a[mid] === t;
      T.s("hit", hit ? `${a[mid]} is the target.` : `${a[mid]} is not ${t}.`, vars(), V({ hit }));
      if (hit) {
        T.s("found", `Found ${t} at position <b>${mid}</b>.`, vars(), V({ hit: 1 }));
        T.s("call", `print shows <b>${mid}</b>.`, vars(), V({ hit: 1 }));
        return String(mid);
      }
      T.op("cmp");
      const left = a[lo] <= a[mid];
      sorted = left ? [lo, mid] : [mid, hi];
      T.s("half", left ? `${a[lo]} ≤ ${a[mid]}: the left half, ${a[lo]} to ${a[mid]}, is in order. The turn is somewhere on the right.` : `${a[lo]} > ${a[mid]}: the turn is on the left, so the right half, ${a[mid]} to ${a[hi]}, is in order.`, vars(), V());
      if (left) {
        T.op("cmp", 2);
        const inl = a[lo] <= t && t < a[mid];
        T.s("inl", inl ? `${t} lies between ${a[lo]} and ${a[mid]}, inside the ordered half.` : `${t} is not between ${a[lo]} and ${a[mid]}, so it cannot be in the ordered half.`, vars(), V());
        if (inl) {
          hi = mid - 1;
          T.s("goleft", "Keep the left half; throw away the rest.", vars(), V());
        } else {
          lo = mid + 1;
          T.s("goright", "Throw away the left half; keep searching on the right.", vars(), V());
        }
      } else {
        T.op("cmp", 2);
        const inr = a[mid] < t && t <= a[hi];
        T.s("inr", inr ? `${t} lies between ${a[mid]} and ${a[hi]}, inside the ordered half.` : `${t} is not between ${a[mid]} and ${a[hi]}, so it cannot be in the ordered half.`, vars(), V());
        if (inr) {
          lo = mid + 1;
          T.s("goright2", "Keep the right half; throw away the rest.", vars(), V());
        } else {
          hi = mid - 1;
          T.s("goleft2", "Throw away the right half; keep searching on the left.", vars(), V());
        }
      }
    }
    mid = null;
    T.s("none", `${t} is not in the list. Return <b>-1</b>.`, vars(), V());
    T.s("call", "print shows <b>-1</b>.", vars(), V());
    return "-1";
  },
  view(s) {
    const cls = {}, ptr = {};
    s.a.forEach((_, k) => {
      if (k < s.lo || k > s.hi) cls[k] = "dim";
      else if (s.sorted && k >= s.sorted[0] && k <= s.sorted[1]) cls[k] = "win";
    });
    if (s.lo < s.a.length) alPtr(ptr, s.lo, "lo");
    if (s.hi >= 0) alPtr(ptr, s.hi, "hi");
    if (s.mid != null) {
      alAdd(cls, s.mid, s.hit ? "found" : "cur");
      alPtr(ptr, s.mid, "mid");
    }
    return `<div class="lx-wrap">${alCells(s.a, { cls, ptr, label: "Rotated list" })}<p class="lx-note">${s.sorted ? `the shaded half is in order` : "&nbsp;"}</p></div>`;
  },
  gen: (n, kind) => {
    const s = dsRange(n).map((i) => 2 * i), k = Math.floor(n / 3), a = [...s.slice(k), ...s.slice(0, k)];
    return { nums: a, target: kind === "best" ? a[Math.floor((n - 1) / 2)] : kind === "worst" ? -1 : a[n - 1] };
  },
  count: (I) => {
    const a = I.nums, t = I.target;
    let lo = 0, hi = a.length - 1, c = 0;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      c++;
      if (a[mid] === t) return { cmp: c };
      c++;
      if (a[lo] <= a[mid]) {
        c += 2;
        if (a[lo] <= t && t < a[mid]) hi = mid - 1;
        else lo = mid + 1;
      } else {
        c += 2;
        if (a[mid] < t && t <= a[hi]) lo = mid + 1;
        else hi = mid - 1;
      }
    }
    return c ? { cmp: c } : {};
  }
});
function mxRows(I) {
  const r = [];
  for (let i = 0; i < I.nums.length; i += I.cols) r.push(I.nums.slice(i, i + I.cols));
  return r;
}
var pyMat = (m) => "[" + m.map(pyList).join(", ") + "]";
alDef({
  id: "matrix-search",
  group: "Searching",
  title: "Search a sorted matrix",
  blurb: "Rows and columns both grow. Start in the top-right corner: every comparison throws away a whole row or a whole column.",
  time: "O(rows + cols)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Each step moves one column left or one row down and never comes back, so there are at most rows + cols steps: O(r + c). Checking every cell would be O(r·c).",
  inputs: [{ k: "nums", label: "Values, row by row", type: "ints", def: "1, 4, 7, 11, 2, 5, 8, 12, 3, 6, 9, 16, 10, 13, 14, 17", min: 1, max: 30, lo: -99, hi: 999 }, { k: "cols", label: "Columns", type: "int", def: "4", lo: 1, hi: 6 }, { k: "target", label: "Find", type: "int", def: "9", lo: -99, hi: 999 }],
  check: (I) => {
    if (I.nums.length % I.cols) return `Values: give a whole number of rows of ${I.cols}.`;
    const m = mxRows(I);
    for (let r = 0; r < m.length; r++) for (let c = 0; c < I.cols; c++) {
      if (c && m[r][c] < m[r][c - 1]) return `Values: row ${r} must grow from left to right.`;
      if (r && m[r][c] < m[r - 1][c]) return `Values: column ${c} must grow from top to bottom.`;
    }
    return m.length > 5 ? "Values: at most 5 rows." : "";
  },
  rand: () => {
    const R = 3 + Math.floor(Math.random() * 2), C = 3 + Math.floor(Math.random() * 2), m = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) m.push(r * 7 + c * 5 + Math.floor(Math.random() * 3) + (r && c ? 0 : 0));
    const fixed = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      let v = m[r * C + c];
      if (c) v = Math.max(v, fixed[r * C + c - 1]);
      if (r) v = Math.max(v, fixed[(r - 1) * C + c]);
      fixed.push(v);
    }
    return { nums: fixed.join(", "), cols: String(C), target: String(Math.random() < 0.75 ? fixed[Math.floor(Math.random() * fixed.length)] : fixed[fixed.length - 1] + 1) };
  },
  src: `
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
  call: (I) => `print(search(${pyMat(mxRows(I))}, ${I.target}))`,
  java: `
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
  jcall: (I) => `System.out.println(Arrays.toString(search(new int[][]{${mxRows(I).map((r) => "{" + r.join(", ") + "}").join(", ")}}, ${I.target})));`,
  pseudo: `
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
  trace(I, T) {
    const m = mxRows(I), R = m.length, C = I.cols, t = I.target;
    let r = 0, c = C - 1, cutR = 0, cutC = C;
    const V = (x = {}) => Object.assign({ m, r, c, cutR, cutC }, x);
    const vars = () => ({ r, c, value: r < R && c >= 0 ? m[r][c] : "—", target: t });
    T.s("init", `Start in the top-right corner. Everything to its left is smaller; everything below it is bigger.`, vars(), V());
    for (; ; ) {
      const go = r < R && c >= 0;
      T.s("loop", go ? `Look at ${m[r][c]}.` : "You walked off the grid.", vars(), V());
      if (!go) break;
      T.op("cmp");
      const hit = m[r][c] === t;
      T.s("hit", hit ? `${m[r][c]} is the target.` : `${m[r][c]} is not ${t}.`, vars(), V({ hit }));
      if (hit) {
        T.s("found", `Found ${t} at row ${r}, column ${c}.`, vars(), V({ hit: 1 }));
        T.s("call", `print shows <b>[${r}, ${c}]</b>.`, vars(), V({ hit: 1 }));
        return `[${r}, ${c}]`;
      }
      T.op("cmp");
      const big = m[r][c] > t;
      T.s("big", big ? `${m[r][c]} is bigger than ${t}. Everything below it in this column is bigger still.` : `${m[r][c]} is smaller than ${t}. Everything to its left in this row is smaller still.`, vars(), V());
      if (big) {
        c--;
        cutC = c + 1;
        T.s("left", `Cross out that whole column and step left.`, vars(), V());
      } else {
        r++;
        cutR = r;
        T.s("down", `Cross out that whole row and step down.`, vars(), V());
      }
    }
    T.s("none", `${t} is not in the grid.`, vars(), V());
    T.s("call", "print shows <b>[-1, -1]</b>.", vars(), V());
    return "[-1, -1]";
  },
  view(s) {
    const rows = s.m.map((row, r) => {
      const cls = {}, ptr = {};
      row.forEach((_, c) => {
        if (r < s.cutR || c >= s.cutC) cls[c] = "dim";
      });
      if (r === s.r && s.c >= 0) {
        alAdd(cls, s.c, s.hit ? "found" : "cur");
        alPtr(ptr, s.c, "here");
      }
      return `<div class="lx-rowl"><i>row ${r}</i>${alCells(row, { cls, ptr, label: "Row " + r, noIdx: r < s.m.length - 1 })}</div>`;
    });
    return `<div class="lx-grid">${rows.join("")}</div>`;
  },
  gen: (n, kind) => {
    let C = Math.max(1, Math.floor(Math.sqrt(n)));
    while (n % C) C--;
    const R = n / C, nums = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) nums.push(r * C + c);
    return { nums, cols: C, target: kind === "best" ? C - 1 : kind === "worst" ? -1 : nums[Math.floor(nums.length / 2)] };
  },
  count: (I) => {
    const m = mxRows(I), t = I.target;
    let r = 0, c = I.cols - 1, k = 0;
    while (r < m.length && c >= 0) {
      k++;
      if (m[r][c] === t) return { cmp: k };
      k++;
      if (m[r][c] > t) c--;
      else r++;
    }
    return k ? { cmp: k } : {};
  }
});
alDef({
  id: "peak-search",
  group: "Searching",
  title: "Find a peak",
  blurb: "A peak is bigger than its neighbours. Look at the middle: if the ground rises to the right, a peak must be on the right. Halve the range every time.",
  time: "O(log n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Each comparison of mid with mid + 1 halves the range, so log₂ n comparisons find a peak. Walking from the left until the values fall would be O(n).",
  inputs: [{ k: "nums", label: "Values (neighbours differ)", type: "ints", def: "1, 3, 4, 7, 5, 2, 6, 8, 3", min: 1, max: 12, lo: 0, hi: 99 }],
  check: (I) => I.nums.some((x, i) => i && x === I.nums[i - 1]) ? "Values: two neighbours are equal; make every neighbour different." : "",
  rand: () => {
    const a = [Math.floor(Math.random() * 40)];
    const n = 7 + Math.floor(Math.random() * 5);
    while (a.length < n) {
      const x = Math.floor(Math.random() * 60);
      if (x !== a[a.length - 1]) a.push(x);
    }
    return { nums: a.join(", ") };
  },
  src: `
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
  call: (I) => `print(find_peak(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(findPeak(${jArr(I.nums)}));`,
  pseudo: `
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
  trace(I, T) {
    const a = I.nums;
    let lo = 0, hi = a.length - 1, mid = null;
    const V = (x = {}) => Object.assign({ a, lo, hi, mid }, x);
    const vars = () => ({ lo, hi, mid: mid == null ? "—" : mid });
    T.s("init", "Outside the list counts as lower than everything, so a peak always exists. Search the whole list.", vars(), V());
    for (; ; ) {
      T.s("loop", lo < hi ? `A peak is somewhere from position ${lo} to ${hi}.` : `Only position ${lo} is left: it must be a peak.`, vars(), V());
      if (lo >= hi) break;
      mid = Math.floor((lo + hi) / 2);
      T.s("mid", `Stand on position ${mid}, height ${a[mid]}.`, vars(), V());
      T.op("cmp");
      const up = a[mid] < a[mid + 1];
      T.s("cmp", up ? `The next value, ${a[mid + 1]}, is higher: the ground rises to the right.` : `The next value, ${a[mid + 1]}, is lower: the ground falls to the right.`, vars(), V({ look: 1 }));
      if (up) {
        lo = mid + 1;
        T.s("up", `Walking uphill to the right must reach a peak before the list ends. Throw away the left side.`, vars(), V());
      } else {
        hi = mid;
        T.s("down", `Position ${mid} or something to its left is a peak: going left from ${a[mid]} you climb or are already on top. Throw away the right side.`, vars(), V());
      }
    }
    mid = null;
    T.s("ret", `${a[lo]} at position <b>${lo}</b> is a peak: higher than its neighbours.`, vars(), V({ peak: lo }));
    T.s("call", `print shows <b>${lo}</b>.`, vars(), V({ peak: lo }));
    return String(lo);
  },
  view(s) {
    const cls = {}, ptr = {};
    s.a.forEach((_, k) => {
      if (k < s.lo || k > s.hi) cls[k] = "dim";
    });
    alPtr(ptr, s.lo, "lo");
    if (s.hi !== s.lo) alPtr(ptr, s.hi, "hi");
    if (s.mid != null) {
      alAdd(cls, s.mid, "cur");
      alPtr(ptr, s.mid, "mid");
      if (s.look) alAdd(cls, s.mid + 1, "best");
    }
    if (s.peak != null) alAdd(cls, s.peak, "done");
    return alBars(s.a, { cls, ptr, label: "Heights" });
  },
  gen: (n, kind) => ({ nums: kind === "worst" ? dsRange(n) : kind === "best" ? dsRange(n).map((i) => n - i) : dsRange(n).map((i) => i * 37 % 101 + i % 2) }),
  count: (I) => {
    const a = I.nums;
    let lo = 0, hi = a.length - 1, c = 0;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      c++;
      if (a[mid] < a[mid + 1]) lo = mid + 1;
      else hi = mid;
    }
    return c ? { cmp: c } : {};
  }
});

// src/js/26c-4-sort.js
import { esc as esc4 } from "lr-shell";
alDef({
  id: "heap-sort",
  group: "Sorting",
  title: "Heap sort",
  blurb: "Arrange the list as a max-heap, so the largest value is at the top. Swap it to the end, repair the heap, and repeat.",
  time: "O(n log n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Building the heap is O(n). Each of the n − 1 extractions swaps once and sifts down at most log₂ n levels, two comparisons per level: O(n log n) in all, best and worst. It sorts inside the list: O(1) extra memory.",
  inputs: [{ k: "nums", label: "Values", type: "ints", def: "4, 10, 3, 5, 1, 8, 7", min: 1, max: 10, lo: 0, hi: 99 }],
  rand: () => ({ nums: alRint(6 + Math.floor(Math.random() * 4), 1, 99).join(", ") }),
  src: `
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
  call: (I) => `print(heap_sort(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(Arrays.toString(heapSort(${jArr(I.nums)})));`,
  pseudo: `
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
  trace(I, T) {
    const a = I.nums.map((v, i) => ({ v, id: "h" + i })), n = a.length;
    let heapN = n, focus = null, kids = null, phase = "build";
    const V = (x = {}) => Object.assign({ a: a.map((z) => Object.assign({}, z)), heapN, focus, kids, phase }, x);
    const vals = () => a.map((z) => z.v);
    const vars = (x = {}) => Object.assign({ a: pyList(vals()), "heap size": heapN }, x);
    const sift = (i) => {
      for (; ; ) {
        let big = i;
        const l = 2 * i + 1, r = 2 * i + 2;
        focus = i;
        kids = [l, r].filter((k) => k < heapN);
        T.s("sift", `Check ${a[i].v} against its children${kids.length ? " (" + kids.map((k) => a[k].v).join(" and ") + ")" : ""}. A parent must be at least as big as both.`, vars({ i }), V());
        if (l < heapN) {
          T.op("cmp");
          if (a[l].v > a[big].v) big = l;
          T.s("cmpl", `Left child ${a[l].v} ${big === l ? "is bigger" : "is not bigger"} than ${a[i].v}.`, vars({ i, big }), V({ big }));
        }
        if (r < heapN) {
          T.op("cmp");
          const was = big;
          if (a[r].v > a[big].v) big = r;
          T.s("cmpr", `Right child ${a[r].v} ${big === r ? "is the biggest so far" : "is not bigger than " + a[was].v}.`, vars({ i, big }), V({ big }));
        }
        if (big === i) {
          T.s("stop", `${a[i].v} is bigger than its children: this part of the heap is in order.`, vars({ i }), V());
          focus = null;
          kids = null;
          return;
        }
        [a[i], a[big]] = [a[big], a[i]];
        T.op("swap");
        T.s("swap", `Swap ${a[big].v} down and ${a[i].v} up. Keep checking where ${a[big].v} landed.`, vars({ i, big }), V({ big }));
        i = big;
      }
    };
    T.s("build", `Picture the list as a tree: position i has children at 2i + 1 and 2i + 2. Make every parent bigger than its children, from the last parent up to the root.`, vars(), V());
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
      focus = i;
      T.s("build", `Repair the subtree under position ${i} (${a[i].v}).`, vars({ i }), V());
      sift(i);
    }
    phase = "sort";
    for (let end = n - 1; end > 0; end--) {
      [a[0], a[end]] = [a[end], a[0]];
      T.op("swap");
      heapN = end;
      focus = null;
      kids = null;
      T.s("extract", `The top, ${a[end].v}, is the largest left. Swap it to the end, position ${end}: it is in its final place. The heap shrinks to ${end}.`, vars({ end }), V({ placed: end }));
      sift(0);
    }
    heapN = 0;
    phase = "done";
    T.s("ret", "Every value has been taken off the top in turn, largest first, so the list is sorted.", vars(), V());
    T.s("call", `print shows <b>${pyList(vals())}</b>.`, vars(), V());
    return pyList(vals());
  },
  view(s) {
    const heap = s.a.slice(0, s.heapN), cls = {}, ptr = {};
    if (s.focus != null && s.focus < s.heapN) {
      cls[s.focus] = "active";
    }
    (s.kids || []).forEach((k) => {
      if (k < s.heapN) cls[k] = s.big === k ? "wait" : "idle";
    });
    const tree = s.heapN ? scHeap(heap.map((z) => z.v), { cls, keys: heap.map((z) => z.id), label: "Max-heap" }) : "";
    const rc = {}, rp = {};
    s.a.forEach((_, k) => {
      if (k >= s.heapN) rc[k] = "done";
    });
    if (s.focus != null) {
      alAdd(rc, s.focus, "cur");
      alPtr(rp, s.focus, "i");
    }
    if (s.big != null) alAdd(rc, s.big, "best");
    return `<div class="lx-wrap">${s.heapN ? `<p class="lx-note">${s.phase === "build" ? "building the heap" : "heap"}: <b>${s.heapN}</b> value${s.heapN > 1 ? "s" : ""} · sorted at the end: <b>${s.a.length - s.heapN}</b></p>` : ""}${tree.replace(/<p class="al-cap">[\s\S]*?<\/p>[\s\S]*$/, "</div>")}${alCells(s.a.map((z) => z.v), { cls: rc, ptr: rp, keys: s.a.map((z) => z.id), label: "The list" })}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "best" ? dsRange(n).map((i) => n - i) : kind === "worst" ? dsRange(n) : alRint(n, 0, 999) }),
  count: (I) => {
    const a = [...I.nums], n = a.length, c = { cmp: 0, swap: 0 };
    const sift = (i, hn) => {
      for (; ; ) {
        let big = i;
        const l = 2 * i + 1, r2 = 2 * i + 2;
        if (l < hn) {
          c.cmp++;
          if (a[l] > a[big]) big = l;
        }
        if (r2 < hn) {
          c.cmp++;
          if (a[r2] > a[big]) big = r2;
        }
        if (big === i) return;
        [a[i], a[big]] = [a[big], a[i]];
        c.swap++;
        i = big;
      }
    };
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) sift(i, n);
    for (let end = n - 1; end > 0; end--) {
      [a[0], a[end]] = [a[end], a[0]];
      c.swap++;
      sift(0, end);
    }
    const r = {};
    if (c.cmp) r.cmp = c.cmp;
    if (c.swap) r.swap = c.swap;
    return r;
  }
});
alDef({
  id: "counting-sort",
  group: "Sorting",
  title: "Counting sort",
  blurb: "When values are small whole numbers, count how many of each there are, then write them out in order. Nothing is ever compared.",
  time: "O(n + k)",
  space: "O(n + k)",
  ops: "Writes",
  opk: "write",
  cost: "One pass adds 1 to a counter per value (n writes), one pass over the k counters writes the values out (n writes plus k reads). O(n + k) with no comparisons at all, which beats the O(n log n) floor that applies only to sorts that compare. Memory: k counters plus the n-slot output list.",
  inputs: [{ k: "nums", label: "Values from 0 to 9", type: "ints", def: "3, 1, 4, 1, 5, 9, 2, 6, 5, 3", min: 1, max: 14, lo: 0, hi: 9 }],
  rand: () => ({ nums: alRint(9 + Math.floor(Math.random() * 5), 0, 9).join(", ") }),
  src: `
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
  call: (I) => `print(counting_sort(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(countingSort(${jArr(I.nums)}));`,
  pseudo: `
function counting_sort(nums)
    count ← 10 zeros                         #@init
    for each x in nums: count[x] ← count[x] + 1   #@tally
    out ← empty
    for v ← 0 to 9                           #@scan
        write v count[v] times               #@emit
    return out                               #@ret

print counting_sort(nums)                    #@call`,
  trace(I, T) {
    const a = I.nums, count = Array(10).fill(0), out = [];
    let i = null, v = null, fly = null;
    const V = (x = {}) => Object.assign({ a, count: [...count], out: [...out], i, v, fly }, x);
    const vars = () => ({ count: pyList(count), out: pyList(out) });
    T.s("init", "Ten counters, one for each possible value 0 to 9, all at zero.", vars(), V());
    a.forEach((x, k) => {
      i = k;
      count[x]++;
      T.op("write");
      fly = [{ from: "c-in" + k, to: "c-ct" + x, text: String(x) }];
      T.s("tally", `${x}: add one to counter ${x}. It now says ${count[x]}.`, vars(), V());
    });
    i = null;
    fly = null;
    T.g("aux", 10);
    for (let q = 0; q < 10; q++) {
      v = q;
      T.op("read");
      if (!count[q]) continue;
      T.s("scan", `Counter ${q} says ${count[q]}: write ${q} ${count[q] === 1 ? "once" : count[q] + " times"}.`, vars(), V());
      for (let r = 0; r < count[q]; r++) {
        out.push(q);
        T.op("write");
        fly = [{ from: "c-ct" + q, to: "c-out" + (out.length - 1), text: String(q) }];
        T.s("emit", `Write ${q}. ${out.length} of ${a.length} written.`, vars(), V());
      }
      fly = null;
    }
    v = null;
    T.s("ret", `Every value was placed using counts alone. Not one comparison was made.`, vars(), V());
    T.s("call", `print shows <b>${pyList(out)}</b>.`, vars(), V());
    return pyList(out);
  },
  view(s) {
    const ic = {}, ip = {};
    if (s.i != null) {
      ic[s.i] = "cur";
      ip[s.i] = ["x"];
      for (let k = 0; k < s.i; k++) ic[k] = "seen";
    }
    const cc = {}, cp = {};
    if (s.v != null) {
      cc[s.v] = "cur";
      cp[s.v] = ["v"];
    }
    if (s.i != null) cc[s.a[s.i]] = "found";
    return `<div class="lx-wrap">${lxTray("values", s.a, { cls: ic, ptr: ip, keys: s.a.map((_, k) => "c-in" + k) })}
      ${lxTray("count", s.count, { cls: cc, ptr: cp, keys: s.count.map((_, k) => "c-ct" + k), sub: "index = value, cell = how many" })}
      ${lxTray("out", s.out, { keys: s.out.map((_, k) => "c-out" + k), cls: { [s.out.length - 1]: "found" } })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ nums: dsRange(n).map((i) => i * 7 % 10) }),
  count: (I) => ({ write: 2 * I.nums.length, read: 10, aux: 10 })
});
alDef({
  id: "radix-sort",
  group: "Sorting",
  title: "Radix sort",
  blurb: "Sort by the last digit, then the tens, then the hundreds, dropping numbers into ten buckets each time. Each pass keeps the order of the one before.",
  time: "O(d·(n + 10))",
  space: "O(n)",
  ops: "Moves",
  opk: "write",
  cost: "Each pass moves every number into a bucket and back: 2n moves, plus 10 buckets to visit. With d digits that is O(d·(n + 10)): linear in n for numbers of a fixed size, with no comparisons.",
  inputs: [{ k: "nums", label: "Values from 0 to 999", type: "ints", def: "170, 45, 75, 90, 802, 24, 2, 66", min: 1, max: 10, lo: 0, hi: 999 }],
  rand: () => ({ nums: alRint(7 + Math.floor(Math.random() * 3), 0, 999).join(", ") }),
  src: `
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
  call: (I) => `print(radix_sort(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(radixSort(Arrays.asList(${I.nums.join(", ")})));`,
  pseudo: `
function radix_sort(nums)
    place ← 1                                #@init
    while place ≤ the largest number         #@pass
        drop each x into bucket (x div place) mod 10   #@drop
        nums ← buckets 0 to 9, joined in order         #@collect
        place ← place × 10
    return nums                              #@ret

print radix_sort(nums)                       #@call`,
  trace(I, T) {
    let nums = I.nums.map((v, i) => ({ v, id: "x" + i }));
    let place = 1, buckets = null, cur = null;
    const mx = Math.max(...I.nums);
    const V = (x = {}) => Object.assign({ nums: nums.map((z) => Object.assign({}, z)), buckets: buckets && buckets.map((b) => b.map((z) => Object.assign({}, z))), place, cur }, x);
    const vars = () => ({ place, nums: pyList(nums.map((z) => z.v)) });
    const dname = (p) => p === 1 ? "ones" : p === 10 ? "tens" : "hundreds";
    T.s("init", "Sort one digit at a time, starting with the ones digit.", vars(), V());
    for (; ; ) {
      buckets = null;
      T.s("pass", place <= mx ? `Pass on the ${dname(place)} digit. Ten empty buckets, 0 to 9.` : `${place} is bigger than the largest number, ${mx}: no digits left.`, vars(), V());
      if (place > mx) break;
      buckets = Array.from({ length: 10 }, () => []);
      const all = [...nums];
      all.forEach((z) => {
        const d = Math.floor(z.v / place) % 10;
        buckets[d].push(z);
        nums = nums.filter((q) => q !== z);
        cur = d;
        T.op("write");
        T.s("drop", `${z.v}: its ${dname(place)} digit is ${d}, so it drops into bucket ${d}, behind anything already there.`, vars(), V({ hot: z.id }));
      });
      cur = null;
      nums = buckets.flat();
      buckets = null;
      T.op("write", nums.length);
      T.op("read", 10);
      T.s("collect", `Pick the buckets up in order, 0 to 9. Ties keep their order from the last pass, which is why this works.`, vars(), V());
      place *= 10;
    }
    T.s("ret", "Every digit has had its pass, so the numbers are in order.", vars(), V());
    T.s("call", `print shows <b>${pyList(nums.map((z) => z.v))}</b>.`, vars(), V());
    return pyList(nums.map((z) => z.v));
  },
  view(s) {
    const dig = (v) => {
      const t = String(v), p = String(s.place).length - 1;
      if (t.length <= p) return esc4(t);
      const k = t.length - 1 - p;
      return esc4(t.slice(0, k)) + "<u>" + t[k] + "</u>" + esc4(t.slice(k + 1));
    };
    const row = s.nums.length ? `<div class="al-cells" style="--n:${s.nums.length}">${s.nums.map((z) => `<div class="al-cell${z.id === s.hot ? " cur" : ""}" data-k="${z.id}"><span class="al-v">${dig(z.v)}</span><span class="al-i"></span><span class="al-p"></span></div>`).join("")}</div>` : '<p class="lx-note">all numbers are in the buckets</p>';
    const bk = s.buckets ? `<div class="lx-bk" style="--m:10">${s.buckets.map((b, d) => `<div class="lx-bc${s.cur === d ? " on" : ""}"><span>${d}</span>${b.map((z) => `<b class="${z.id === s.hot ? "new" : ""}" data-k="${z.id}">${dig(z.v)}</b>`).join("")}</div>`).join("")}</div>` : "";
    return `<div class="lx-wrap"><p class="lx-note">digit being sorted: <b>${s.place === 1 ? "ones" : s.place === 10 ? "tens" : s.place === 100 ? "hundreds" : "none left"}</b></p>${row}${bk}</div>`;
  },
  gen: (n) => ({ nums: dsRange(n).map((i) => i * 389 % 1e3) }),
  count: (I) => {
    const mx = Math.max(...I.nums);
    let p = 1, d = 0;
    while (p <= mx) {
      d++;
      p *= 10;
    }
    return d ? { write: 2 * d * I.nums.length, read: 10 * d } : {};
  }
});
alDef({
  id: "bucket-sort",
  group: "Sorting",
  title: "Bucket sort",
  blurb: "Split the range into equal buckets, drop each value into its bucket in order, then read the buckets out one after another.",
  time: "O(n + k) on spread-out values",
  space: "O(n + k)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Dropping is one step per value. If the values are spread evenly, each of the k buckets holds about n/k values and sorting inside them is cheap, so the whole sort is about O(n + k). If every value lands in one bucket, that bucket is sorted by insertion: O(n²).",
  inputs: [{ k: "nums", label: "Values from 0 to 99", type: "ints", def: "42, 32, 33, 52, 37, 47, 51, 5, 88, 71", min: 1, max: 12, lo: 0, hi: 99 }],
  rand: () => ({ nums: alRint(8 + Math.floor(Math.random() * 4), 0, 99).join(", ") }),
  src: `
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
  call: (I) => `print(bucket_sort(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(bucketSort(${jArr(I.nums)}));`,
  pseudo: `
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
  trace(I, T) {
    const a = I.nums.map((v, i) => ({ v, id: "u" + i })), B = Array.from({ length: 5 }, () => []), out = [];
    let k = null, cur = null, hot = null;
    const V = (x = {}) => Object.assign({ rest: a.slice(k == null ? 0 : k + 1).map((z) => Object.assign({}, z)), B: B.map((b) => b.map((z) => Object.assign({}, z))), out: out.map((z) => Object.assign({}, z)), cur, hot }, x);
    const vars = () => ({ buckets: "[" + B.map((b) => pyList(b.map((z) => z.v))).join(", ") + "]" });
    T.s("init", "Five buckets, each for a range of 20: 0–19, 20–39, 40–59, 60–79 and 80–99.", vars(), V({ rest: a }));
    a.forEach((z, q) => {
      k = q;
      const bi = Math.floor(z.v / 20), b = B[bi];
      cur = bi;
      hot = z.id;
      b.push(z);
      let i = b.length - 1;
      T.op("write");
      T.s("drop", `${z.v} belongs in bucket ${bi} (${bi * 20}–${bi * 20 + 19}).`, vars(), V());
      for (; ; ) {
        if (i === 0) {
          break;
        }
        T.op("cmp");
        const big = b[i - 1].v > z.v;
        T.s("cmp", big ? `${b[i - 1].v} is bigger than ${z.v}, so ${z.v} goes before it.` : `${b[i - 1].v} is not bigger: ${z.v} stays after it.`, vars(), V());
        if (!big) break;
        [b[i - 1], b[i]] = [b[i], b[i - 1]];
        T.op("shift");
        i--;
        T.s("shift", `${b[i + 1].v} moves up one place.`, vars(), V());
      }
      T.s("place", `${z.v} sits in its place. Bucket ${bi} is in order: ${b.map((x) => x.v).join(", ")}.`, vars(), V());
    });
    k = a.length;
    cur = null;
    hot = null;
    B.forEach((b, bi) => {
      cur = bi;
      b.forEach((z) => out.push(z));
      B[bi] = [];
      T.op("read");
      T.s("collect", b.length ? `Bucket ${bi} is already in order: add ${b.map((z) => z.v).join(", ")} to the end.` : `Bucket ${bi} is empty.`, { out: pyList(out.map((z) => z.v)) }, V());
    });
    cur = null;
    T.s("ret", "Every bucket was in order and the buckets themselves are in order, so the result is sorted.", { out: pyList(out.map((z) => z.v)) }, V());
    T.s("call", `print shows <b>${pyList(out.map((z) => z.v))}</b>.`, {}, V());
    return pyList(out.map((z) => z.v));
  },
  view(s) {
    const rest = s.rest.length ? `<div class="al-cells" style="--n:${s.rest.length}">${s.rest.map((z) => `<div class="al-cell" data-k="${z.id}"><span class="al-v">${z.v}</span><span class="al-i"></span><span class="al-p"></span></div>`).join("")}</div>` : "";
    const bk = `<div class="lx-bk" style="--m:5">${s.B.map((b, d) => `<div class="lx-bc${s.cur === d ? " on" : ""}"><span>${d * 20}–${d * 20 + 19}</span>${b.map((z) => `<b class="${z.id === s.hot ? "new" : ""}" data-k="${z.id}">${z.v}</b>`).join("")}</div>`).join("")}</div>`;
    const out = s.out.length ? `<div class="lx-tray"><p class="lx-th">out</p><div class="al-cells" style="--n:${s.out.length}">${s.out.map((z) => `<div class="al-cell done" data-k="${z.id}"><span class="al-v">${z.v}</span><span class="al-i"></span><span class="al-p"></span></div>`).join("")}</div></div>` : "";
    return `<div class="lx-wrap">${rest}${bk}${out}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "worst" ? dsRange(n).map((i) => 19 - i % 20) : kind === "best" ? dsRange(n).map((i) => i * 20 % 100 + Math.floor(i / 5) % 20) : dsRange(n).map((i) => i * 37 % 100) }),
  count: (I) => {
    const B = Array.from({ length: 5 }, () => []), c = { cmp: 0, shift: 0, write: 0, read: 5 };
    I.nums.forEach((x) => {
      const b = B[Math.floor(x / 20)];
      let i = b.length;
      b.push(x);
      c.write++;
      while (i > 0) {
        c.cmp++;
        if (b[i - 1] > x) {
          b[i] = b[i - 1];
          c.shift++;
          i--;
        } else break;
      }
      b[i] = x;
    });
    const r = {};
    Object.entries(c).forEach(([k, v]) => {
      if (v) r[k] = v;
    });
    return r;
  }
});
var CARD_L = "abcdefghijkl";
var cardsPy = (a) => "[" + a.map((v, i) => `[${v}, "${CARD_L[i]}"]`).join(", ") + "]";
var cardsJ = (a) => "{" + a.map((v) => v).join(", ") + "}";
function cardSort(stable) {
  return {
    group: "Sorting",
    title: stable ? "Insertion sort on labelled cards" : "Selection sort on labelled cards",
    blurb: stable ? "Cards carry a number and a letter. Insertion sort never moves a card past an equal one, so equal numbers keep their letter order." : "Cards carry a number and a letter. Selection sort swaps across long distances, so two equal numbers can swap their order.",
    time: "O(n²)",
    space: "O(1)",
    ops: "Comparisons",
    opk: "cmp",
    cost: stable ? "Up to n(n − 1)/2 comparisons and shifts: O(n²). It moves cards inside the list itself, so it needs O(1) extra memory (in place), and it is stable." : "Always n(n − 1)/2 comparisons: O(n²), but at most n − 1 swaps. It sorts inside the list (in place, O(1) extra memory) but is not stable.",
    inputs: [{ k: "nums", label: "Card numbers (each card gets a letter a, b, c… in order)", type: "ints", def: "5, 2, 5, 1, 2", min: 1, max: 9, lo: 0, hi: 9 }],
    rand: () => ({ nums: alRint(5 + Math.floor(Math.random() * 3), 1, 4).join(", ") }),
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
    call: (I) => `cards = ${stable ? "insertion_sort" : "selection_sort"}(${cardsPy(I.nums)})
print([str(n) + s for n, s in cards])`,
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
        ${stable ? "insertionSort" : "selectionSort"}(num, tag);
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < num.length; i++) sb.append(i > 0 ? ", " : "").append("'").append(num[i]).append(tag[i]).append("'");
        System.out.println(sb.append("]"));
    }
}`,
    jcall: (I) => `int[] num = ${cardsJ(I.nums)};`,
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
    trace(I, T) {
      const c = I.nums.map((v, i) => ({ v, t: CARD_L[i], id: "k" + i })), n = c.length;
      let hi = {}, ptr = {};
      const lab = (z) => z.v + z.t;
      const V = (x = {}) => Object.assign({ c: c.map((z) => Object.assign({}, z)), hi: Object.assign({}, hi), ptr: JSON.parse(JSON.stringify(ptr)), stable }, x);
      const vars = () => ({ cards: pyStrList(c.map(lab)) });
      if (stable) {
        for (let i = 1; i < n; i++) {
          const card = c[i];
          let j = i - 1;
          hi = { [i]: "cur" };
          ptr = { [i]: ["card"] };
          T.s("loop", `Pick up card ${lab(card)} and slide it left past bigger numbers.`, vars(), V());
          for (; ; ) {
            if (j < 0) break;
            T.op("cmp");
            const big = c[j].v > card.v;
            hi = { [j]: big ? "best" : c[j].v === card.v ? "from" : "seen", [j + 1]: "cur" };
            ptr = { [j + 1]: ["card"] };
            T.s("cmp", big ? `${lab(c[j])} has a bigger number: it moves right.` : c[j].v === card.v ? `${lab(c[j])} has the same number. Equal is not bigger, so ${lab(card)} stops behind it: their letters keep their order.` : `${lab(c[j])} is smaller: stop here.`, vars(), V());
            if (!big) break;
            c[j + 1] = c[j];
            c[j] = card;
            T.op("shift");
            j--;
            hi = { [j + 1]: "cur" };
            ptr = { [j + 1]: ["card"] };
            T.s("shift", `${lab(c[j + 2])} shifts right; ${lab(card)} moves into the gap.`, vars(), V());
          }
          T.s("place", `${lab(card)} is placed. The first ${i + 1} cards are in order.`, vars(), V());
        }
      } else {
        for (let i = 0; i < n; i++) {
          let m = i;
          hi = { [i]: "cur" };
          ptr = { [i]: ["i", "min"] };
          T.s("loop", `Find the smallest number from position ${i} on, and swap it to position ${i}.`, vars(), V());
          for (let j = i + 1; j < n; j++) {
            T.op("cmp");
            const less = c[j].v < c[m].v;
            hi = { [i]: "cur", [m]: "best", [j]: "from" };
            ptr = { [i]: ["i"], [j]: ["j"] };
            (ptr[m] = ptr[m] || []).push("min");
            T.s("cmp", less ? `${lab(c[j])} is smaller than ${lab(c[m])}.` : `${lab(c[j])} is not smaller than ${lab(c[m])}.`, vars(), V());
            if (less) {
              m = j;
              hi = { [i]: "cur", [m]: "best" };
              ptr = { [i]: ["i"], [m]: ["min"] };
              T.s("min", `${lab(c[m])} is the smallest so far.`, vars(), V());
            }
          }
          const jumped = m > i ? c.slice(i + 1, m).filter((z) => z.v === c[i].v).map(lab) : [];
          [c[i], c[m]] = [c[m], c[i]];
          if (m !== i) T.op("swap");
          hi = { [i]: "done", [m]: m !== i ? "best" : "done" };
          ptr = {};
          T.s("swap", m === i ? `${lab(c[i])} is already in place.` : `Swap ${lab(c[i])} into position ${i}. ${lab(c[m])} jumps to position ${m}${jumped.length ? `, right over ${jumped.join(" and ")}: equal numbers have just changed order` : ""}.`, vars(), V());
        }
      }
      hi = {};
      ptr = {};
      const ok = c.every((z, k) => !k || c[k - 1].v !== z.v || c[k - 1].t < z.t);
      const res = pyStrList(c.map(lab));
      T.s("ret", ok ? "Sorted. Every pair of equal numbers kept its letter order: this run was stable." : "Sorted, but look at the letters: some equal numbers came out in a different order than they went in. Selection sort is not stable.", vars(), V({ end: 1, ok }));
      T.s("call", `print shows <b>${esc4(res)}</b>.`, vars(), V({ end: 1, ok }));
      return res;
    },
    view(s) {
      const cls = Object.assign({}, s.hi), groups = {};
      if (s.end) s.c.forEach((z, k) => {
        const same = s.c.filter((q) => q.v === z.v);
        if (same.length > 1) {
          const inOrder = same.every((q, i) => !i || same[i - 1].t < q.t);
          cls[k] = inOrder ? "found" : "bad";
        }
      });
      return `<div class="lx-wrap">${alCells(s.c.map((z) => z.v + z.t), { cls, ptr: s.ptr, keys: s.c.map((z) => z.id), label: "Cards" })}<p class="lx-note">extra memory used: <b>none</b>, the cards move inside the list${s.end ? ` · equal numbers ${s.ok ? "kept" : "<b>lost</b>"} their letter order` : ""}</p></div>`;
    },
    gen: (n, kind) => ({ nums: kind === "best" ? dsRange(n).map((i) => i % 10) : kind === "worst" ? dsRange(n).map((i) => 9 - i % 10) : dsRange(n).map((i) => i * 7 % 10) }),
    count: (I) => {
      const a = [...I.nums], n = a.length;
      const c = { cmp: 0 };
      if (stable) {
        c.shift = 0;
        for (let i = 1; i < n; i++) {
          const x = a[i];
          let j = i - 1;
          while (j >= 0) {
            c.cmp++;
            if (a[j] > x) {
              a[j + 1] = a[j];
              c.shift++;
              j--;
            } else break;
          }
          a[j + 1] = x;
        }
      } else {
        c.swap = 0;
        for (let i = 0; i < n; i++) {
          let m = i;
          for (let j = i + 1; j < n; j++) {
            c.cmp++;
            if (a[j] < a[m]) m = j;
          }
          if (m !== i) {
            [a[i], a[m]] = [a[m], a[i]];
            c.swap++;
          }
        }
      }
      const r = {};
      Object.entries(c).forEach(([k, v]) => {
        if (v) r[k] = v;
      });
      return r;
    }
  };
}
alDef(Object.assign(cardSort(false), { id: "cards-selection" }));
alDef(Object.assign(cardSort(true), { id: "cards-insertion" }));

// src/js/26c-5-arrays.js
import { esc as esc5 } from "lr-shell";
var pyStrQ = (s) => `"${s}"`;
var jStrList = `static String show(List<String> a) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < a.size(); i++) sb.append(i > 0 ? ", " : "").append("'").append(a.get(i)).append("'"); return sb.append("]").toString(); }`;
alDef({
  id: "pivot-suffix",
  group: "Arrays and strings",
  title: "Suffix sums: the balance point",
  blurb: "Add up the list from the right once, so the sum of everything after any position is ready to read. Then walk from the left keeping a running sum.",
  time: "O(n)",
  space: "O(n)",
  ops: "Additions",
  opk: "add",
  cost: "Building the suffix sums is n additions; the walk is at most n comparisons and n additions: O(n). Adding up both sides afresh at every position would be O(n²).",
  inputs: [{ k: "nums", label: "Values", type: "ints", def: "1, 7, 3, 6, 5, 6", min: 1, max: 10, lo: -50, hi: 50 }],
  rand: () => {
    const a = alRint(5 + Math.floor(Math.random() * 3), 1, 9);
    if (Math.random() < 0.7) {
      const p = 1 + Math.floor(Math.random() * (a.length - 2));
      const l = a.slice(0, p).reduce((x, y) => x + y, 0), r = a.slice(p + 2).reduce((x, y) => x + y, 0);
      if (l > r) a.splice(p + 1, 0, 0), a.push(l - r);
      else a.unshift(r - l);
    }
    return { nums: a.slice(0, 10).join(", ") };
  },
  src: `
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
  call: (I) => `print(pivot_index(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(pivotIndex(${jArr(I.nums)}));`,
  pseudo: `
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
  trace(I, T) {
    const a = I.nums, n = a.length, suf = Array(n + 1).fill(0);
    let i = null, left = null, phase = 1, fly = null, done = n;
    const V = (x = {}) => Object.assign({ a, suf: [...suf], i, left, phase, fly, done }, x);
    const vars = () => ({ i: i == null ? "—" : i, left: left == null ? "—" : left, suffix: pyList(suf) });
    T.s("init", `suffix[i] will hold the sum of everything from position i to the end. The extra last cell is 0: nothing comes after the end.`, vars(), V());
    for (let k = n - 1; k >= 0; k--) {
      i = k;
      suf[k] = suf[k + 1] + a[k];
      T.op("add");
      done = k;
      fly = [{ from: "ps-a" + k, to: "ps-s" + k, text: String(a[k]) }];
      T.s("suf", `suffix[${k}] = ${a[k]} + ${suf[k + 1]} = ${suf[k]}: one addition, reusing the sum to its right.`, vars(), V());
    }
    fly = null;
    phase = 2;
    i = null;
    left = 0;
    T.s("scan", "Now walk from the left with a running total of everything before the current position.", vars(), V());
    for (let k = 0; k < n; k++) {
      i = k;
      T.op("cmp");
      const ok = left === suf[k + 1];
      T.s("cmp", `At position ${k}: left of it adds up to ${left}, right of it adds up to ${suf[k + 1]} (read straight from suffix). ${ok ? "They balance." : "Not equal."}`, vars(), V({ ok }));
      if (ok) {
        T.s("found", `Position <b>${k}</b> is the balance point.`, vars(), V({ ok: 1 }));
        T.s("call", `print shows <b>${k}</b>.`, vars(), V({ ok: 1 }));
        return String(k);
      }
      left += a[k];
      T.op("add");
      fly = [{ from: "ps-a" + k, to: "ps-left", text: String(a[k]) }];
      T.s("add", `Move on: add ${a[k]} to the left total, now ${left}.`, vars(), V());
      fly = null;
    }
    i = null;
    T.s("none", "No position balances. Return <b>-1</b>.", vars(), V());
    T.s("call", "print shows <b>-1</b>.", vars(), V());
    return "-1";
  },
  view(s) {
    const ac = {}, ap = {}, sc = {}, sp = {};
    if (s.i != null) {
      alAdd(ac, s.i, s.ok ? "found" : "cur");
      alPtr(ap, s.i, "i");
    }
    if (s.phase === 2 && s.i != null) {
      for (let k = 0; k < s.i; k++) alAdd(ac, k, "win");
      sc[s.i + 1] = "best";
    }
    if (s.phase === 1) s.suf.forEach((_, k) => {
      if (k < s.done) sc[k] = "dim";
      else if (k === s.i) sc[k] = "found";
    });
    return `<div class="lx-wrap">${lxTray("nums", s.a, { cls: ac, ptr: ap, keys: s.a.map((_, k) => "ps-a" + k) })}${lxTray("suffix", s.suf, { cls: sc, keys: s.suf.map((_, k) => "ps-s" + k), sub: "sum from here to the end" })}
      ${s.left != null ? `<div class="lx-pair">${scChip("ps-left", "left total", s.left)}${s.i != null ? scChip("ps-right", "right total", s.suf[s.i + 1], s.ok ? "good" : "") : ""}</div>` : ""}${scFly(s.fly)}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "best" ? [0, ...Array(Math.max(0, n - 1)).fill(0)] : dsRange(n).map((i) => i % 7 + 1) }),
  count: (I) => {
    const a = I.nums, n = a.length, suf = Array(n + 1).fill(0);
    let c = { add: n, cmp: 0 };
    for (let k = n - 1; k >= 0; k--) suf[k] = suf[k + 1] + a[k];
    let left = 0;
    for (let k = 0; k < n; k++) {
      c.cmp++;
      if (left === suf[k + 1]) break;
      left += a[k];
      c.add++;
    }
    return c;
  }
});
alDef({
  id: "spiral",
  group: "Arrays and strings",
  title: "Walk a matrix in a spiral",
  blurb: "Keep four walls: top, bottom, left and right. Walk along the top wall, down the right, back along the bottom and up the left, moving each wall in after you pass it.",
  time: "O(r·c)",
  space: "O(1) besides the output",
  ops: "Reads",
  opk: "read",
  cost: "Every cell is read exactly once and each wall moves in once per lap: O(r·c). Only four wall indexes are kept.",
  inputs: [{ k: "nums", label: "Values, row by row", type: "ints", def: "1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12", min: 1, max: 30, lo: -99, hi: 999 }, { k: "cols", label: "Columns", type: "int", def: "4", lo: 1, hi: 6 }],
  check: (I) => I.nums.length % I.cols ? `Values: give a whole number of rows of ${I.cols}.` : I.nums.length / I.cols > 5 ? "Values: at most 5 rows." : "",
  rand: () => {
    const C = 3 + Math.floor(Math.random() * 3), R = 2 + Math.floor(Math.random() * 3);
    return { nums: dsRange(R * C).map((i) => i + 1).join(", "), cols: String(C) };
  },
  src: `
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
  call: (I) => `print(spiral(${pyMat(mxRows(I))}))`,
  java: `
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
  jcall: (I) => `System.out.println(spiral(new int[][]{${mxRows(I).map((r) => "{" + r.join(", ") + "}").join(", ")}}));`,
  pseudo: `
function spiral(matrix)
    out ← empty; top, bottom, left, right ← the four edges   #@init
    while top ≤ bottom and left ≤ right      #@loop
        read the top row, left to right; top ← top + 1       #@east
        read the right column, downwards; right ← right − 1  #@south
        if rows remain: read the bottom row, right to left; bottom ← bottom − 1   #@west
        if columns remain: read the left column, upwards; left ← left + 1         #@north
    return out                               #@ret

print spiral(matrix)                         #@call`,
  trace(I, T) {
    const m = mxRows(I), R = m.length, C = I.cols, seen = m.map((r) => r.map(() => false)), out = [];
    let top = 0, bottom = R - 1, left = 0, right = C - 1, at = null, fly = null;
    const V = (x = {}) => Object.assign({ m, seen: seen.map((r) => [...r]), out: [...out], top, bottom, left, right, at, fly }, x);
    const vars = () => ({ top, bottom, left, right, out: pyList(out) });
    const read = (r, c, tag, dir) => {
      seen[r][c] = true;
      out.push(m[r][c]);
      at = [r, c];
      T.op("read");
      fly = [{ from: `sp${r}-${c}`, to: "sp-o" + (out.length - 1), text: String(m[r][c]) }];
      T.s(tag, `${dir}: read ${m[r][c]}.`, vars(), V());
      fly = null;
    };
    T.s("init", `Four walls mark the part not read yet: rows ${top} to ${bottom}, columns ${left} to ${right}.`, vars(), V());
    for (; ; ) {
      at = null;
      T.s("loop", top <= bottom && left <= right ? `Still unread: rows ${top}–${bottom}, columns ${left}–${right}. Go round once more.` : "The walls have crossed: every cell has been read.", vars(), V());
      if (!(top <= bottom && left <= right)) break;
      for (let c = left; c <= right; c++) read(top, c, "east", "Along the top wall");
      top++;
      for (let r = top; r <= bottom; r++) read(r, right, "south", "Down the right wall");
      right--;
      if (top <= bottom) {
        for (let c = right; c >= left; c--) read(bottom, c, "west", "Back along the bottom wall");
        bottom--;
      }
      if (left <= right) {
        for (let r = bottom; r >= top; r--) read(r, left, "north", "Up the left wall");
        left++;
      }
    }
    T.s("ret", `All ${R * C} cells read in spiral order.`, vars(), V());
    T.s("call", `print shows <b>${pyList(out)}</b>.`, vars(), V());
    return pyList(out);
  },
  view(s) {
    const rows = s.m.map((row, r) => {
      const cls = {}, ptr = {};
      row.forEach((_, c) => {
        if (s.seen[r][c]) cls[c] = "done";
        else if (r < s.top || r > s.bottom || c < s.left || c > s.right) cls[c] = "dim";
      });
      if (s.at && s.at[0] === r) {
        alAdd(cls, s.at[1], "cur");
        alPtr(ptr, s.at[1], "here");
      }
      return `<div class="lx-rowl"><i>${r === s.top ? "top" : r === s.bottom ? "bottom" : ""}</i>${alCells(row, { cls, ptr, keys: row.map((_, c) => `sp${r}-${c}`), label: "Row " + r, noIdx: 1 })}</div>`;
    });
    return `<div class="lx-wrap"><div class="lx-grid">${rows.join("")}</div><p class="lx-note">left wall at column <b>${s.left}</b> · right wall at column <b>${s.right}</b></p>${lxTray("out", s.out, { keys: s.out.map((_, k) => "sp-o" + k), small: 1 })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => {
    let C = Math.max(1, Math.floor(Math.sqrt(n)));
    while (n % C) C--;
    return { nums: dsRange(n), cols: C };
  },
  count: (I) => ({ read: I.nums.length })
});
alDef({
  id: "dutch-flag",
  group: "Arrays and strings",
  title: "Dutch national flag: three-way partition",
  blurb: "Sort a list of 0s, 1s and 2s in one pass. Everything left of lo is 0, everything right of hi is 2, and mid walks through the unknown middle.",
  time: "O(n)",
  space: "O(1)",
  ops: "Swaps",
  opk: "swap",
  cost: "Every step either moves mid on or moves hi back, so the unknown region shrinks by one each step: at most n steps, O(n), with at most n swaps and no extra list.",
  inputs: [{ k: "nums", label: "Values (0, 1 or 2)", type: "ints", def: "2, 0, 2, 1, 1, 0, 1, 2, 0", min: 1, max: 12, lo: 0, hi: 2 }],
  rand: () => ({ nums: alRint(8 + Math.floor(Math.random() * 4), 0, 2).join(", ") }),
  src: `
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
  call: (I) => `print(sort_colors(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(Arrays.toString(sortColors(${jArr(I.nums)})));`,
  pseudo: `
function sort_colors(nums)
    lo ← 0, mid ← 0, hi ← n − 1              #@init
    while mid ≤ hi                           #@loop
        if nums[mid] = 0: swap it to lo; lo, mid move on    #@zero
        else if nums[mid] = 1: mid moves on                 #@one
        else: swap it to hi; hi moves back                  #@two
    return nums                              #@ret

print sort_colors(nums)                      #@call`,
  trace(I, T) {
    const a = I.nums.map((v, i) => ({ v, id: "f" + i }));
    let lo = 0, mid = 0, hi = a.length - 1;
    const V = (x = {}) => Object.assign({ a: a.map((z) => Object.assign({}, z)), lo, mid, hi }, x);
    const vars = () => ({ lo, mid, hi, nums: pyList(a.map((z) => z.v)) });
    T.s("init", "Three zones will grow: 0s on the left (before lo), 2s on the right (after hi). Between mid and hi is still unknown.", vars(), V());
    for (; ; ) {
      T.s("loop", mid <= hi ? `${hi - mid + 1} value${hi > mid ? "s" : ""} still unknown.` : "Nothing unknown is left.", vars(), V());
      if (mid > hi) break;
      T.op("cmp");
      const x = a[mid].v;
      if (x === 0) {
        [a[lo], a[mid]] = [a[mid], a[lo]];
        if (lo !== mid) T.op("swap");
        lo++;
        mid++;
        T.s("zero", `It is a 0: swap it into the 0 zone at position ${lo - 1}. Both lo and mid move on.`, vars(), V());
      } else {
        T.op("cmp");
        if (x === 1) {
          mid++;
          T.s("one", "It is a 1: it is already in the middle zone. mid moves on.", vars(), V());
        } else {
          [a[mid], a[hi]] = [a[hi], a[mid]];
          if (mid !== hi) T.op("swap");
          hi--;
          T.s("two", `It is a 2: swap it to position ${hi + 1}, the front of the 2 zone. hi moves back. mid stays, because the value it just received is still unknown.`, vars(), V());
        }
      }
    }
    T.s("ret", "Three zones, one pass, no extra list.", vars(), V());
    T.s("call", `print shows <b>${pyList(a.map((z) => z.v))}</b>.`, vars(), V());
    return pyList(a.map((z) => z.v));
  },
  view(s) {
    const cls = {}, ptr = {};
    s.a.forEach((z, k) => {
      cls[k] = "c" + z.v + (k >= s.mid && k <= s.hi ? " unk" : "");
    });
    if (s.lo < s.a.length) alPtr(ptr, s.lo, "lo");
    if (s.mid < s.a.length && s.mid <= s.hi) {
      alPtr(ptr, s.mid, "mid");
      alAdd(cls, s.mid, "cur");
    }
    if (s.hi >= 0) alPtr(ptr, s.hi, "hi");
    return `<div class="lx-wrap">${alCells(s.a.map((z) => z.v), { cls, ptr, keys: s.a.map((z) => z.id), label: "Values" })}<p class="lx-key"><span><i class="lxc0"></i>0s</span><span><i class="lxc1"></i>1s</span><span><i class="lxc2"></i>2s</span><span>dashed: not looked at yet</span></p></div>`;
  },
  gen: (n) => ({ nums: dsRange(n).map((i) => i * 5 % 3) }),
  count: (I) => {
    const a = [...I.nums], c = { cmp: 0, swap: 0 };
    let lo = 0, mid = 0, hi = a.length - 1;
    while (mid <= hi) {
      c.cmp++;
      if (a[mid] === 0) {
        [a[lo], a[mid]] = [a[mid], a[lo]];
        if (lo !== mid) c.swap++;
        lo++;
        mid++;
      } else {
        c.cmp++;
        if (a[mid] === 1) mid++;
        else {
          [a[mid], a[hi]] = [a[hi], a[mid]];
          if (mid !== hi) c.swap++;
          hi--;
        }
      }
    }
    const r = {};
    Object.entries(c).forEach(([k, v]) => {
      if (v) r[k] = v;
    });
    return r;
  }
});
alDef({
  id: "rle",
  group: "Arrays and strings",
  title: "Run-length compression",
  blurb: "Turn aaabccdddd into a3b1c2d4: find each run of the same letter, write the letter and the run length, and join the pieces once at the end.",
  time: "O(n)",
  space: "O(n)",
  ops: "Reads",
  opk: "read",
  cost: "Each character is read once while measuring its run: O(n). Pieces are collected in a list and joined once. Adding to a string inside the loop would copy the growing string each time: O(n²) in the worst case.",
  inputs: [{ k: "text", label: "Text (letters)", type: "str", def: "aaabccdddd", max: 20, re: /^[a-zA-Z]+$/, reMsg: "use letters only" }],
  rand: () => {
    let s = "";
    const k = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < k; i++) s += "abcdxyz"[Math.floor(Math.random() * 7)].repeat(1 + Math.floor(Math.random() * 4));
    return { text: s };
  },
  src: `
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
  call: (I) => `print(compress("${I.text}"))`,
  java: `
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
  jcall: (I) => `System.out.println(compress("${I.text}"));`,
  pseudo: `
function compress(text)
    parts ← empty list                       #@init
    i ← 0
    while i < length of text                 #@loop
        j ← i; while text[j] = text[i]: j ← j + 1   #@run
        add text[i] followed by (j − i) to parts      #@part
        i ← j
    return parts joined together             #@ret

print compress(text)                         #@call`,
  trace(I, T) {
    const s = [...I.text], parts = [];
    let i = 0, j = null, fresh = false;
    const V = (x = {}) => Object.assign({ s, i, j, parts: [...parts], fresh }, x);
    const vars = () => ({ i, j: j == null ? "—" : j, parts: pyStrList(parts) });
    T.s("init", "Collect the pieces in a list. Strings cannot be changed in place, so joining once at the end avoids copying.", vars(), V());
    while (i < s.length) {
      fresh = false;
      j = i;
      T.s("loop", `A new run starts at position ${i} with "${s[i]}".`, vars(), V());
      for (; ; ) {
        if (j >= s.length) {
          break;
        }
        T.op("read");
        const same = s[j] === s[i];
        T.s("run", same ? `"${s[j]}" at ${j} continues the run: ${j - i + 1} so far.` : `"${s[j]}" at ${j} is different: the run of "${s[i]}" ends.`, vars(), V({ diff: !same }));
        if (!same) break;
        j++;
      }
      parts.push(s[i] + (j - i));
      fresh = true;
      T.op("write");
      T.s("part", `Write "${s[i]}${j - i}".`, vars(), V());
      i = j;
    }
    fresh = false;
    j = null;
    const res = parts.join("");
    T.s("ret", `Join the ${parts.length} pieces once: "${res}".`, vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(v) {
    const cls = {}, ptr = {};
    v.s.forEach((_, k) => {
      if (k < v.i) cls[k] = "seen";
      else if (v.j != null && k >= v.i && k < v.j) cls[k] = "win";
    });
    if (v.i < v.s.length) alPtr(ptr, v.i, "i");
    if (v.j != null && v.j < v.s.length) {
      alAdd(cls, v.j, v.diff ? "bad" : "cur");
      alPtr(ptr, v.j, "j");
    }
    return `<div class="lx-wrap">${alCells(v.s, { cls, ptr, label: "Text" })}${lxOut("pieces:", v.parts, { fresh: v.fresh })}</div>`;
  },
  gen: (n) => ({ text: dsRange(n).map((i) => "ab"[Math.floor(i / 3) % 2]).join("") }),
  count: (I) => {
    const s = I.text;
    let i = 0, r = 0, w = 0;
    while (i < s.length) {
      let j = i;
      while (j < s.length) {
        r++;
        if (s[j] !== s[i]) break;
        j++;
      }
      w++;
      i = j;
    }
    return { read: r, write: w };
  }
});
var SM_IN = [{ k: "text", label: "Text", type: "str", def: "abababcabababcab", max: 20, re: /^[a-z]+$/, reMsg: "use lowercase letters" }, { k: "pat", label: "Pattern", type: "str", def: "ababc", max: 8, re: /^[a-z]+$/, reMsg: "use lowercase letters" }];
var smCheck = (I) => I.pat.length > I.text.length ? "Pattern: make it no longer than the text." : "";
var smRand = () => {
  const p = ["aab", "abab", "aaab", "abc"][Math.floor(Math.random() * 4)];
  let t = "";
  while (t.length < 14) t += Math.random() < 0.3 ? p : "ab"[Math.floor(Math.random() * 2)];
  return { text: t.slice(0, 18), pat: p };
};
function smRows(v) {
  const n = v.t.length, tc = {}, pc = {}, row = Array(n).fill(""), keys = Array(n).fill(null).map((_, k) => "pg" + k);
  (v.hits || []).forEach((h) => {
    for (let k = h; k < h + v.p.length; k++) alAdd(tc, k, "found");
  });
  if (v.s != null) for (let k = 0; k < v.p.length && v.s + k < n; k++) {
    row[v.s + k] = v.p[k];
    keys[v.s + k] = "pp" + k;
    pc[v.s + k] = k < v.k ? "found" : "";
  }
  if (v.s != null) {
    for (let k = 0; k < n; k++) if (row[k] === "") pc[k] = "hole";
  }
  if (v.at != null) {
    alAdd(tc, v.at, v.bad ? "bad" : "cur");
    if (v.s != null && v.at - v.s >= 0 && v.at - v.s < v.p.length) alAdd(pc, v.at, v.bad ? "bad" : "cur");
  }
  return alCells(v.t.split(""), { cls: tc, label: "Text" }) + (v.s != null ? alCells(row, { cls: pc, keys, label: "Pattern", noIdx: 1 }) : "");
}
alDef({
  id: "naive-match",
  group: "Arrays and strings",
  title: "String matching: try every position",
  blurb: "Lay the pattern under the text at each position in turn and compare letter by letter until one differs.",
  time: "O(n·m)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "There are n − m + 1 positions and each may compare up to m letters before a mismatch: O(n·m). On text like aaaa…ab with pattern aaab almost every position compares nearly all m letters.",
  inputs: SM_IN,
  check: smCheck,
  rand: smRand,
  src: `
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
  call: (I) => `print(find_all("${I.text}", "${I.pat}"))`,
  java: `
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
  jcall: (I) => `System.out.println(findAll("${I.text}", "${I.pat}"));`,
  pseudo: `
function find_all(text, pattern)
    hits ← empty                             #@init
    for s ← 0 to n − m                       #@shift
        k ← 0
        while k < m and text[s + k] = pattern[k]: k ← k + 1   #@cmp
        if k = m                             #@full
            add s to hits                    #@hit
    return hits                              #@ret

print find_all(text, pattern)                #@call`,
  trace(I, T) {
    const t = I.text, p = I.pat, n = t.length, m = p.length, hits = [];
    const V = (x = {}) => Object.assign({ t, p, hits: [...hits] }, x);
    T.s("init", `Look for every place "${p}" appears in the text.`, { hits: pyList(hits) }, V());
    for (let s = 0; s + m <= n; s++) {
      T.s("shift", `Put the pattern under position ${s}.`, { s, hits: pyList(hits) }, V({ s, k: 0 }));
      let k = 0;
      for (; ; ) {
        if (k >= m) break;
        T.op("cmp");
        const ok = t[s + k] === p[k];
        T.s("cmp", ok ? `"${t[s + k]}" matches "${p[k]}".` : `"${t[s + k]}" is not "${p[k]}". This position fails${k ? `, after ${k} matching letter${k > 1 ? "s" : ""} that will now be compared again` : ""}.`, { s, k, hits: pyList(hits) }, V({ s, k, at: s + k, bad: !ok }));
        if (!ok) break;
        k++;
      }
      if (k === m) {
        hits.push(s);
        T.s("hit", `All ${m} letters match: "${p}" starts at ${s}.`, { s, hits: pyList(hits) }, V({ s, k }));
      }
    }
    T.s("ret", `${hits.length} match${hits.length === 1 ? "" : "es"}.`, { hits: pyList(hits) }, V());
    T.s("call", `print shows <b>${pyList(hits)}</b>.`, {}, V());
    return pyList(hits);
  },
  view(v) {
    return `<div class="lx-wrap">${smRows(v)}${lxOut("found at:", v.hits)}</div>`;
  },
  gen: (n, kind) => kind === "worst" ? { text: "a".repeat(n), pat: "a".repeat(Math.max(1, Math.min(n, 5) - 1)) + (n > 1 ? "b" : "") } : { text: dsRange(n).map((i) => "ab"[i % 2]).join(""), pat: "abb".slice(0, Math.min(3, n)) },
  count: (I) => {
    const t = I.text, p = I.pat;
    let c = 0;
    for (let s = 0; s + p.length <= t.length; s++) {
      let k = 0;
      while (k < p.length) {
        c++;
        if (t[s + k] !== p[k]) break;
        k++;
      }
    }
    return c ? { cmp: c } : {};
  }
});
alDef({
  id: "kmp",
  group: "Arrays and strings",
  title: "KMP string matching",
  blurb: "First learn, for each prefix of the pattern, how much of it is also its own ending. On a mismatch, use that to slide the pattern on without re-reading the text.",
  time: "O(n + m)",
  space: "O(m)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "The text index i only moves forward. Every fall-back makes k smaller, and k grows by at most one per letter, so there are fewer than 2n comparisons in the search and fewer than 2m to build the table: O(n + m).",
  inputs: SM_IN,
  check: smCheck,
  rand: smRand,
  src: `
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
  call: (I) => `print(kmp("${I.text}", "${I.pat}"))`,
  java: `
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
  jcall: (I) => `System.out.println(kmp("${I.text}", "${I.pat}"));`,
  pseudo: `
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
  trace(I, T) {
    const t = I.text, p = I.pat, n = t.length, m = p.length, lps = Array(m).fill(0), hits = [];
    let phase = 1;
    const V = (x = {}) => Object.assign({ t, p, lps: [...lps], hits: [...hits], phase }, x);
    T.s("init", "Step 1: for each prefix of the pattern, how long is the longest piece that is both its start and its end? That is how far you can keep matching after a mismatch.", { lps: pyList(lps) }, V({ li: 0 }));
    let k = 0;
    for (let i = 1; i < m; i++) {
      while (k > 0) {
        T.op("cmp");
        if (p[i] === p[k]) break;
        const was = k;
        k = lps[k - 1];
        T.s("back", `"${p[i]}" ≠ "${p[was]}": fall back from ${was} to lps[${was - 1}] = ${k}.`, { i, k, lps: pyList(lps) }, V({ li: i, lk: k }));
      }
      T.op("cmp");
      const ok = p[i] === p[k];
      if (ok) k++;
      T.s("ext", ok ? `"${p[i]}" = "${p[k - 1]}": the matching start and end grow to ${k}.` : `"${p[i]}" ≠ "${p[k]}": nothing to extend.`, { i, k, lps: pyList(lps) }, V({ li: i, lk: k }));
      lps[i] = k;
      T.s("lps", `lps[${i}] = ${k}: "${p.slice(0, i + 1)}" starts and ends with "${p.slice(0, k)}"${k ? "" : " (nothing)"}.`, { i, k, lps: pyList(lps) }, V({ li: i, lk: k }));
    }
    phase = 2;
    k = 0;
    for (let i = 0; i < n; i++) {
      T.s("scan", `Text letter ${i}: "${t[i]}". ${k} letter${k === 1 ? "" : "s"} of the pattern already match.`, { i, k, hits: pyList(hits) }, V({ s: i - k, k, at: i }));
      while (k > 0) {
        T.op("cmp");
        if (t[i] === p[k]) break;
        const was = k;
        k = lps[k - 1];
        T.s("fall", `"${t[i]}" ≠ "${p[was]}". The last ${was} letters read were "${p.slice(0, was)}", which ends with "${p.slice(0, k)}". Slide the pattern so that part lines up: ${k} letter${k === 1 ? "" : "s"} still match, and the text is not read again.`, { i, k, hits: pyList(hits) }, V({ s: i - k, k, at: i, bad: 1 }));
      }
      T.op("cmp");
      const ok = t[i] === p[k];
      if (ok) k++;
      T.s("match", ok ? `"${t[i]}" matches: ${k} of ${m}.` : `"${t[i]}" ≠ "${p[k]}" and there is nothing to fall back to. Move on.`, { i, k, hits: pyList(hits) }, V({ s: ok ? i - k + 1 : i + 1, k, at: i, bad: !ok }));
      if (k === m) {
        hits.push(i - m + 1);
        const s0 = i - m + 1;
        k = lps[k - 1];
        T.s("hit", `All ${m} letters match: found at ${s0}. Keep the ${k} letter${k === 1 ? "" : "s"} that can start the next match.`, { i, k, hits: pyList(hits) }, V({ s: i - k + 1, k, at: i }));
      }
    }
    T.s("ret", `${hits.length} match${hits.length === 1 ? "" : "es"}, and the text was read left to right once.`, { hits: pyList(hits) }, V());
    T.s("call", `print shows <b>${pyList(hits)}</b>.`, {}, V());
    return pyList(hits);
  },
  view(v) {
    const lc = {}, lp = {};
    if (v.li != null) {
      lc[v.li] = "cur";
      lp[v.li] = ["i"];
    }
    if (v.phase === 1) {
      const pc = {};
      if (v.li != null) {
        pc[v.li] = "cur";
        if (v.lk != null && v.lk > 0) for (let q = 0; q < v.lk; q++) alAdd(pc, q, "found");
      }
      return `<div class="lx-wrap">${alCells(v.p.split(""), { cls: pc, label: "Pattern" })}${lxTray("lps", v.lps, { cls: lc, ptr: lp, sub: "how much of the start is also the end" })}</div>`;
    }
    return `<div class="lx-wrap">${smRows(v)}${lxTray("lps", v.lps, { small: 1 })}${lxOut("found at:", v.hits)}</div>`;
  },
  gen: (n, kind) => kind === "worst" ? { text: "a".repeat(n), pat: "a".repeat(Math.max(1, Math.min(n, 5) - 1)) + (n > 1 ? "b" : "") } : { text: dsRange(n).map((i) => "ab"[i % 2]).join(""), pat: "abb".slice(0, Math.min(3, n)) },
  count: (I) => {
    const t = I.text, p = I.pat, m = p.length, lps = Array(m).fill(0);
    let c = 0, k = 0;
    for (let i = 1; i < m; i++) {
      while (k > 0) {
        c++;
        if (p[i] === p[k]) break;
        k = lps[k - 1];
      }
      c++;
      if (p[i] === p[k]) k++;
      lps[i] = k;
    }
    k = 0;
    for (let i = 0; i < t.length; i++) {
      while (k > 0) {
        c++;
        if (t[i] === p[k]) break;
        k = lps[k - 1];
      }
      c++;
      if (t[i] === p[k]) k++;
      if (k === m) k = lps[k - 1];
    }
    return c ? { cmp: c } : {};
  }
});
alDef({
  id: "references",
  group: "Foundations",
  title: "Names, objects and references",
  blurb: "A variable is a name tag tied to an object. b = a ties a second tag to the same list; list(a) makes a new list. Changing a list shows through every name tied to it.",
  time: "O(n) to copy, O(1) to share",
  space: "O(n) per copy",
  ops: "Copies",
  opk: "copy",
  cost: "b = a copies one reference, whatever the list holds: O(1). list(a) copies every item into a new list: O(n) time and O(n) memory.",
  inputs: [{ k: "vals", label: "List", type: "ints", def: "1, 2, 3", min: 1, max: 5, lo: -99, hi: 99 }, { k: "x", label: "Value to append through b", type: "int", def: "4", lo: -99, hi: 99 }],
  rand: () => ({ vals: alRint(2 + Math.floor(Math.random() * 3), 1, 9).join(", "), x: String(1 + Math.floor(Math.random() * 9)) }),
  src: `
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
  call: (I) => `print(demo(${pyList(I.vals)}, ${I.x}))`,
  java: `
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
  jcall: (I) => `System.out.println(demo(new ArrayList<>(List.of(${I.vals.join(", ")})), ${I.x}));`,
  pseudo: `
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
  trace(I, T) {
    const objs = { L1: [...I.vals] }, names = { values: "L1" };
    let ch = null, nums = {};
    const V = (x = {}) => Object.assign({ objs: JSON.parse(JSON.stringify(objs)), names: Object.assign({}, names), nums: Object.assign({}, nums), ch }, x);
    const show = (id) => id.startsWith("N") ? id.slice(1) : pyList(objs[id]);
    const vars = () => Object.fromEntries(Object.entries(names).map(([k, id]) => [k, show(id)]));
    T.s("call", `The caller makes the list ${pyList(I.vals)} and passes it in. Inside, the name values is tied to that same list: nothing is copied.`, vars(), V());
    names.a = "L1";
    ch = "a";
    T.s("alias", "a = values: a second name tag on the same list.", vars(), V());
    names.b = "L1";
    ch = "b";
    T.s("same", "b = a: a third tag, still on the same one list. Copying a reference is instant, however big the list.", vars(), V());
    objs.L2 = [...objs.L1];
    names.c = "L2";
    ch = "c";
    T.op("copy", objs.L1.length);
    T.g("aux", objs.L1.length);
    T.s("copy", `list(a) builds a new list and copies all ${objs.L1.length} items into it. c is tied to the new one.`, vars(), V({ hot: "L2" }));
    objs.L1.push(I.x);
    ch = "b";
    T.op("write");
    T.s("mutate", `b.append(${I.x}) changes the list that b names. a and values name the same list, so they see ${I.x} too.`, vars(), V({ hot: "L1" }));
    objs.L2.push(0);
    ch = "c";
    T.op("write");
    T.s("mutc", "c.append(0) changes only the copy. The original list does not get a 0.", vars(), V({ hot: "L2" }));
    const n = objs.L1.length;
    nums["N" + n] = n;
    names.n = "N" + n;
    ch = "n";
    T.s("num", `n = len(a) = ${n}. n names a number.`, vars(), V());
    names.m = "N" + n;
    ch = "m";
    nums["N" + (n + 1)] = n + 1;
    names.m = "N" + (n + 1);
    ch = "m";
    T.s("rebind", `m = n, then m += 1. Numbers cannot be changed, so m is re-tied to a new number, ${n + 1}. n still says ${n}.`, vars(), V());
    ch = null;
    const res = `(${pyList(objs.L1)}, ${pyList(objs.L1)}, ${pyList(objs.L2)}, True, False, ${n}, ${n + 1})`;
    T.s("ret", "a is b is True: one list, two names. a is c is False: same values, different lists.", vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const nm = Object.keys(s.names), ob = [...Object.keys(s.objs), ...Object.keys(s.nums)].filter((id) => Object.values(s.names).includes(id));
    const nodes = [], links = [];
    nm.forEach((k, i) => nodes.push({ id: "nm-" + k, k: "nm-" + k, kind: "box", x: 60, y: 40 + i * 62, t: k, w: 86, h: 40, cls: s.ch === k ? "cur" : "" }));
    ob.forEach((id, i) => {
      const isL = !id.startsWith("N"), t = isL ? pyList(s.objs[id]) : id.slice(1);
      nodes.push({ id: "ob-" + id, k: "ob-" + id, kind: "box", x: 400, y: 50 + i * 90, t, w: isL ? Math.max(90, 18 + t.length * 11) : 60, h: 48, cls: s.hot === id ? "new" : isL ? "val" : "", top: isL ? id === "L1" ? "list (the original)" : "list (the copy)" : "number" });
    });
    nm.forEach((k) => links.push({ a: "nm-" + k, b: "ob-" + s.names[k], cls: s.ch === k ? "new" : "" }));
    const H = Math.max(40 + nm.length * 62, 50 + ob.length * 90) + 10;
    return lxScene(nodes, links, { w: 560, h: H, label: "Names and the objects they refer to", key: [["", "refers to"]] });
  },
  gen: (n) => ({ vals: dsRange(n), x: 1 }),
  count: (I) => ({ copy: I.vals.length, aux: I.vals.length, write: 2 })
});
var GW_RE = /^\s*[a-z]{1,6}(\s+[a-z]{1,6}){0,7}\s*$/;
alDef({
  id: "group-words",
  group: "Hashing",
  title: "Group words by a key",
  blurb: "Give every word a key that is the same for words that belong together: its letters sorted. Words with the same key land in the same group of a hash map.",
  time: "O(n · k log k)",
  space: "O(n · k)",
  ops: "Hash lookups",
  opk: "look",
  cost: "Each of the n words is sorted (k log k for k letters) and looked up once in the map (O(1) on average): O(n · k log k). Comparing every pair of words instead would be O(n² · k).",
  inputs: [{ k: "text", label: "Words (lowercase, spaces between)", type: "str", def: "eat tea tan ate nat bat", max: 60, re: GW_RE, reMsg: "use up to 8 lowercase words of up to 6 letters" }],
  rand: () => {
    const g = [["eat", "tea", "ate"], ["tan", "nat"], ["bat", "tab"], ["god", "dog"], ["pots", "stop", "tops"]];
    const w = [];
    g.sort(() => Math.random() - 0.5).slice(0, 3).forEach((x) => w.push(...x.slice(0, 1 + Math.floor(Math.random() * x.length))));
    return { text: w.sort(() => Math.random() - 0.5).slice(0, 8).join(" ") };
  },
  src: `
def group_words(words):
    groups = {}                    #@init
    for w in words:                #@loop
        key = "".join(sorted(w))   #@key
        if key not in groups:      #@look
            groups[key] = []       #@new
        groups[key].append(w)      #@add
    return list(groups.values())   #@ret

print(group_words(["eat", "tea", "tan", "ate", "nat", "bat"]))   #@call`,
  call: (I) => `print(group_words(${"[" + lxTokens(I.text).map(pyStrQ).join(", ") + "]"}))`,
  java: `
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
  jcall: (I) => `List<List<String>> g = groupWords(new String[]{${lxTokens(I.text).map(pyStrQ).join(", ")}});`,
  pseudo: `
function group_words(words)
    groups ← empty map from key to list      #@init
    for each word w                          #@loop
        key ← the letters of w, sorted       #@key
        if key is not in groups              #@look
            groups[key] ← empty list         #@new
        add w to groups[key]                 #@add
    return the lists in groups               #@ret

print group_words(words)                     #@call`,
  trace(I, T) {
    const w = lxTokens(I.text), G = [];
    let i = null, key = null, fly = null;
    const V = (x = {}) => Object.assign({ w, i, key, G: G.map((g) => ({ k: g.k, ws: g.ws.map((z) => Object.assign({}, z)) })), fly }, x);
    const vars = () => ({ w: i == null ? "—" : `"${w[i]}"`, key: key == null ? "—" : `"${key}"` });
    T.s("init", "An empty map. Its keys will be sorted letters; each key holds the words made of those letters.", vars(), V());
    w.forEach((x, q) => {
      i = q;
      key = null;
      fly = null;
      T.s("loop", `Next word: "${x}".`, vars(), V());
      key = [...x].sort().join("");
      T.op("hash");
      T.s("key", `Sort its letters: "${x}" → "${key}". Every word made of these letters gets the same key.`, vars(), V());
      T.op("look");
      let g = G.find((z) => z.k === key);
      T.s("look", g ? `"${key}" is already a key: ${g.ws.map((z) => z.w).join(", ")} ${g.ws.length > 1 ? "are" : "is"} there.` : `"${key}" is not in the map yet.`, vars(), V({ hit: !!g }));
      if (!g) {
        g = { k: key, ws: [] };
        G.push(g);
        T.op("put");
        T.s("new", `Start an empty group for "${key}".`, vars(), V());
      }
      g.ws.push({ w: x, id: "gw" + q });
      T.op("write");
      fly = null;
      T.s("add", `"${x}" joins the "${key}" group.`, vars(), V({ hot: "gw" + q }));
    });
    i = null;
    key = null;
    const res = "[" + G.map((g) => pyStrList(g.ws.map((z) => z.w))).join(", ") + "]";
    T.s("ret", `${G.length} group${G.length > 1 ? "s" : ""}, in the order their keys first appeared.`, vars(), V());
    T.s("call", `print shows <b>${esc5(res)}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const rest = s.w.map((x, q) => ({ x, q })).filter((o) => s.i == null ? !s.G.some((g) => g.ws.some((z) => z.id === "gw" + o.q)) : o.q >= s.i && !s.G.some((g) => g.ws.some((z) => z.id === "gw" + o.q)));
    const row = rest.length ? `<div class="al-cells" style="--n:${rest.length}">${rest.map((o) => `<div class="al-cell${o.q === s.i ? " cur" : ""}" data-k="gw${o.q}"><span class="al-v" style="width:auto;padding:0 10px">${esc5(o.x)}</span><span class="al-i"></span><span class="al-p"></span></div>`).join("")}</div>` : "";
    const mach = s.key != null && s.i != null ? `<p class="lx-calc">"${esc5(s.w[s.i])}" → sort letters → <b>"${esc5(s.key)}"</b></p>` : "";
    const bk = s.G.length ? `<div class="lx-bk" style="--m:${s.G.length}">${s.G.map((g) => `<div class="lx-bc${g.k === s.key ? " on" : ""}"><span>${esc5(g.k)}</span>${g.ws.map((z) => `<b class="${z.id === s.hot ? "new" : ""}" data-k="${z.id}">${esc5(z.w)}</b>`).join("")}</div>`).join("")}</div>` : '<p class="lx-note">the map is empty</p>';
    return `<div class="lx-wrap">${row}${mach}${bk}</div>`;
  },
  gen: (n) => ({ text: dsRange(n).map((i) => ["abc", "bca", "xy", "yx", "cab"][i % 5]).join(" ") }),
  count: (I) => {
    const w = lxTokens(I.text), keys = /* @__PURE__ */ new Set();
    w.forEach((x) => keys.add([...x].sort().join("")));
    return { hash: w.length, look: w.length, put: keys.size, write: w.length };
  }
});

// src/js/26c-6-trees.js
import { esc as esc6 } from "lr-shell";
var TR_GAP = 60;
var TR_DY = 84;
var TR_X0 = 56;
var TR_Y0 = 44;
function trBst(vals) {
  const N = [];
  let root = null;
  vals.forEach((v) => {
    const id = N.length;
    N.push({ id, v, l: null, r: null });
    if (root == null) {
      root = id;
      return;
    }
    let c = root;
    for (; ; ) {
      const x = N[c];
      if (v < x.v) {
        if (x.l == null) {
          x.l = id;
          break;
        }
        c = x.l;
      } else {
        if (x.r == null) {
          x.r = id;
          break;
        }
        c = x.r;
      }
    }
  });
  return { N, root };
}
function trLevel(vals) {
  const n = vals.length;
  return { N: vals.map((v, i) => ({ id: i, v, l: 2 * i + 1 < n ? 2 * i + 1 : null, r: 2 * i + 2 < n ? 2 * i + 2 : null })), root: n ? 0 : null };
}
function trLay(t) {
  const pos = {};
  let k = 0, dmax = 0;
  const go = (id, d) => {
    if (id == null) return;
    const n = t.N[id];
    go(n.l, d + 1);
    pos[id] = { x: TR_X0 + k * TR_GAP, y: TR_Y0 + d * TR_DY, d };
    k++;
    dmax = Math.max(dmax, d);
    go(n.r, d + 1);
  };
  go(t.root, 0);
  return { pos, W: TR_X0 * 2 + Math.max(0, k - 1) * TR_GAP, H: TR_Y0 + dmax * TR_DY + 76, dmax };
}
function trScene(t, o = {}) {
  const L = trLay(t), nodes = [], links = [], show = o.show ? new Set(o.show) : null, kp = o.kp || "t";
  const vis = (id) => !show || show.has(id);
  t.N.forEach((n) => {
    const p = L.pos[n.id];
    if (!p || !vis(n.id)) return;
    nodes.push({
      id: "t" + n.id,
      k: kp + n.id,
      x: p.x,
      y: p.y,
      t: n.v,
      kind: "box",
      w: 46,
      h: 46,
      cls: "tn " + ((o.cls || {})[n.id] || ""),
      flags: (o.flags || {})[n.id] || [],
      sub: (o.sub || {})[n.id],
      top: n.id === t.root && o.rootTop !== false ? "root" : ""
    });
    [n.l, n.r].forEach((c) => {
      if (c != null && vis(c) && L.pos[c]) links.push({ a: "t" + n.id, b: "t" + c, cls: (o.lcls || {})[c] || "" });
    });
  });
  let H = L.H, W = L.W, under = "";
  if (o.ghost) {
    const [pid, side] = o.ghost, p = pid == null ? { x: TR_X0, y: TR_Y0 - TR_DY } : L.pos[pid];
    if (p) {
      const x = pid == null ? TR_X0 : p.x + (side === "l" ? -1 : 1) * TR_GAP / 2, y = p.y + TR_DY;
      nodes.push({ id: "g", kind: "none", x, y, t: "None", flags: o.ghostFlags || [], cls: "ghost" });
      if (pid != null) links.push({ a: "t" + pid, b: "g", cls: "p" });
      H = Math.max(H, y + 60);
      W = Math.max(W, x + 40);
    }
  }
  if (o.depth) {
    W += 64;
    for (let d = 0; d <= L.dmax; d++) under += `<text class="lx-dl" x="${W - 6}" y="${TR_Y0 + d * TR_DY + 4}">depth ${d}</text>`;
  }
  return lxScene(nodes, links, { w: Math.max(W, 220), h: H, label: o.label || "Binary tree", under, key: o.key, extra: o.extra });
}
var trKey = [["cur", "current call"], ["seen", "waiting on the call stack"], ["box", "finished"]];
var trStack = (t, st) => `<p class="lx-note">call stack: ${st.length ? st.map((id) => `<b>${esc6(String(t.N[id].v))}</b>`).join(" → ") : "<b>empty</b>"}</p>`;
var TR_PY_NODE = `class Node:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None`;
var TR_PY_INSERT = `def insert(root, val):
    if root is None:
        return Node(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root`;
var TR_J_HEAD = `import java.util.*;

public class Main {
    static class Node {
        int val;
        Node left, right;
        Node(int val) { this.val = val; }
    }`;
var TR_J_INSERT = `    static Node insert(Node root, int val) {
        if (root == null) return new Node(val);
        if (val < root.val) root.left = insert(root.left, val);
        else root.right = insert(root.right, val);
        return root;
    }`;
var trPyBuild = (I, last) => `root = None
for v in ${pyList(I.vals)}:
    root = insert(root, v)
${last}`;
var trJBuild = (I, last) => `Node root = null; for (int v : ${jArr(I.vals).replace(/^new int\[\]/, "new int[]")}) root = insert(root, v); ${last}`;
var TR_IN = (def, max) => ({ k: "vals", label: "Insert in this order", type: "ints", def, min: 1, max: max || 11, lo: 0, hi: 99 });
var trRand = () => ({ vals: dsShuffle(alSortedUniq(6 + Math.floor(Math.random() * 4), 1, 60)).join(", ") });
var trGen = (n, kind) => ({ vals: kind === "worst" ? dsRange(n) : dsShuffle(dsRange(n)) });
alDef({
  id: "bt-build",
  group: "Trees",
  title: "Build a binary tree from a list",
  blurb: "A list read row by row becomes a tree: the item at position i gets its children from positions 2i + 1 and 2i + 2.",
  time: "O(n)",
  space: "O(n)",
  ops: "Function calls",
  opk: "call",
  cost: "build is called once for every item (n calls that make a node) and once for every empty child spot (n + 1 calls that return None): 2n + 1 calls, O(n). The tree holds n nodes; the call stack is as deep as the tree, about log₂ n.",
  inputs: [{ k: "vals", label: "Values, row by row", type: "ints", def: "1, 2, 3, 4, 5, 6", min: 1, max: 12, lo: 0, hi: 99 }],
  rand: () => ({ vals: alRint(4 + Math.floor(Math.random() * 6), 1, 9).join(", ") }),
  src: `
${TR_PY_NODE}

def build(vals, i):
    if i >= len(vals):             #@none
        return None
    node = Node(vals[i])           #@make
    node.left = build(vals, 2 * i + 1)    #@left
    node.right = build(vals, 2 * i + 2)   #@right
    return node                    #@ret

def show(node):
    if node is None:
        return "-"
    return "(" + show(node.left) + " " + str(node.val) + " " + show(node.right) + ")"

print(show(build([1, 2, 3, 4, 5, 6], 0)))   #@call`,
  call: (I) => `print(show(build(${pyList(I.vals)}, 0)))`,
  java: `
${TR_J_HEAD}

    static Node build(int[] vals, int i) {
        if (i >= vals.length) return null;            //@none
        Node node = new Node(vals[i]);                //@make
        node.left = build(vals, 2 * i + 1);           //@left
        node.right = build(vals, 2 * i + 2);          //@right
        return node;                                  //@ret
    }

    static String show(Node node) {
        if (node == null) return "-";
        return "(" + show(node.left) + " " + node.val + " " + show(node.right) + ")";
    }

    public static void main(String[] args) {
        System.out.println(show(build(new int[]{1, 2, 3, 4, 5, 6}, 0)));   //@call
    }
}`,
  jcall: (I) => `System.out.println(show(build(${jArr(I.vals)}, 0)));`,
  pseudo: `
function build(vals, i)
    if i is past the end: return nothing      #@none
    node ← new node holding vals[i]           #@make
    node.left ← build(vals, 2i + 1)           #@left
    node.right ← build(vals, 2i + 2)          #@right
    return node                               #@ret

print the tree built from position 0          #@call`,
  trace(I, T) {
    const t = trLevel(I.vals), n = I.vals.length, shown = [], st = [], done = [];
    let act = null, ghost = null, fly = null, at = null;
    const V = (x = {}) => Object.assign({ vals: I.vals, shown: [...shown], st: [...st], done: [...done], act, ghost, fly, at }, x);
    const vars = (i) => ({ i, node: act == null ? "None" : I.vals[act] });
    const show = (id) => id == null ? "-" : `(${show(t.N[id].l)} ${t.N[id].v} ${show(t.N[id].r)})`;
    const go = (i, parent, side) => {
      T.op("call");
      at = i;
      fly = null;
      if (i >= n) {
        ghost = parent == null ? null : [parent, side];
        T.s("none", `Position ${i} is past the end of the list, so ${parent == null ? "there is no tree" : `${t.N[parent].v} has no ${side === "l" ? "left" : "right"} child`}: return None.`, vars(i), V());
        ghost = null;
        return;
      }
      act = i;
      st.push(i);
      shown.push(i);
      fly = [{ from: "c" + i, to: "t" + i, text: String(I.vals[i]) }];
      T.s("make", `Make a node for ${I.vals[i]} (position ${i}). Its children will come from positions ${2 * i + 1} and ${2 * i + 2}.`, vars(i), V());
      fly = null;
      T.s("left", `Build the left child of ${I.vals[i]} from position ${2 * i + 1}.`, vars(i), V());
      go(2 * i + 1, i, "l");
      act = i;
      at = i;
      T.s("right", `Left side of ${I.vals[i]} is done. Now its right child, from position ${2 * i + 2}.`, vars(i), V());
      go(2 * i + 2, i, "r");
      act = i;
      at = i;
      done.push(i);
      T.s("ret", `${I.vals[i]} and everything under it is built. Hand it back to ${st.length > 1 ? "its parent, " + I.vals[st[st.length - 2]] : "the caller: this is the root"}.`, vars(i), V());
      st.pop();
      act = st.length ? st[st.length - 1] : null;
    };
    go(0, null, "l");
    act = null;
    at = null;
    const res = show(t.root);
    T.s("call", `print shows <b>${esc6(res)}</b>: each node in brackets, with its left side before it and its right side after it (- is an empty spot).`, {}, V());
    return res;
  },
  view(s) {
    const t = trLevel(s.vals), cls = {}, flags = {};
    s.st.forEach((id) => cls[id] = "seen");
    s.done.forEach((id) => cls[id] = "done");
    if (s.act != null) {
      cls[s.act] = "cur";
      flags[s.act] = ["node"];
    }
    const ccls = {}, cptr = {};
    s.shown.forEach((i) => ccls[i] = "seen");
    if (s.at != null && s.at < s.vals.length) {
      ccls[s.at] = "cur";
      cptr[s.at] = ["i"];
    }
    const list = alCells(s.vals, { cls: ccls, ptr: cptr, keys: s.vals.map((_, i) => "c" + i), label: "The list, row by row" });
    return `<div class="lx-wrap">${list}${trScene(t, { show: s.shown, cls, flags, ghost: s.ghost, ghostFlags: s.ghost ? ["i = " + s.at] : [], depth: true, label: "Binary tree being built" })}${trStack(t, s.st)}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ vals: dsRange(n) }),
  count: (I) => ({ call: 2 * I.vals.length + 1 })
});
alDef({
  id: "tree-height",
  group: "Trees",
  title: "Height of a tree",
  blurb: "Ask each side how tall it is, take the taller one and add 1 for yourself. An empty spot is 0 tall.",
  time: "O(n)",
  space: "O(h)",
  ops: "Node visits",
  opk: "visit",
  cost: "Every node is visited once, so n visits, O(n). The call stack holds one call per level: h deep, about log₂ n for a bushy tree but n for values inserted in sorted order. Try 1, 2, 3, 4, 5.",
  inputs: [TR_IN("8, 3, 10, 1, 6, 14, 4, 7, 13")],
  rand: trRand,
  src: `
${TR_PY_NODE}

${TR_PY_INSERT}

def height(node):
    if node is None:               #@base
        return 0
    l = height(node.left)          #@left
    r = height(node.right)         #@right
    return 1 + max(l, r)           #@ret

root = None                        #@call
for v in [8, 3, 10, 1, 6, 14, 4, 7, 13]:
    root = insert(root, v)
print(height(root))`,
  call: (I) => trPyBuild(I, "print(height(root))"),
  java: `
${TR_J_HEAD}

${TR_J_INSERT}

    static int height(Node node) {
        if (node == null) return 0;                   //@base
        int l = height(node.left);                    //@left
        int r = height(node.right);                   //@right
        return 1 + Math.max(l, r);                    //@ret
    }

    public static void main(String[] args) {
        Node root = null; for (int v : new int[]{8, 3, 10, 1, 6, 14, 4, 7, 13}) root = insert(root, v); System.out.println(height(root));   //@call
    }
}`,
  jcall: (I) => trJBuild(I, "System.out.println(height(root));"),
  pseudo: `
function height(node)
    if node is empty: return 0               #@base
    l ← height(node.left)                    #@left
    r ← height(node.right)                   #@right
    return 1 + the larger of l and r         #@ret

insert the values, then print height(root)  #@call`,
  trace(I, T) {
    const t = trBst(I.vals), st = [], done = [], sub = {};
    let act = null, ghost = null, fly = null;
    const V = (x = {}) => Object.assign({ vals: I.vals, st: [...st], done: [...done], sub: Object.assign({}, sub), act, ghost, fly }, x);
    const vars = (x = {}) => Object.assign({ node: act == null ? "None" : t.N[act].v }, x);
    const go = (id, parent, side) => {
      fly = null;
      if (id == null) {
        const was = act;
        act = null;
        ghost = [parent, side];
        T.s("base", `The ${side === "l" ? "left" : "right"} child of ${t.N[parent].v} is empty: an empty spot is 0 tall.`, vars(), V());
        ghost = null;
        act = was;
        return 0;
      }
      act = id;
      st.push(id);
      T.op("visit");
      T.s("left", `At ${t.N[id].v}. First ask its left side how tall it is.`, vars(), V());
      const l = go(t.N[id].l, id, "l");
      act = id;
      fly = t.N[id].l != null ? [{ from: "t" + t.N[id].l, to: "t" + id, text: String(l) }] : null;
      T.s("right", `The left side of ${t.N[id].v} is ${l} tall. Now ask the right side.`, vars({ l }), V());
      const r = go(t.N[id].r, id, "r");
      act = id;
      const h2 = 1 + Math.max(l, r);
      sub[id] = "h " + h2;
      done.push(id);
      fly = t.N[id].r != null ? [{ from: "t" + t.N[id].r, to: "t" + id, text: String(r) }] : null;
      T.s("ret", `${t.N[id].v}: the taller side is ${Math.max(l, r)} (left ${l}, right ${r}), plus 1 for ${t.N[id].v} itself = ${h2}.`, vars({ l, r }), V());
      st.pop();
      act = st.length ? st[st.length - 1] : null;
      return h2;
    };
    const h = go(t.root, null, "l");
    act = null;
    fly = null;
    T.s("call", `print shows <b>${h}</b>: the longest path from the root down has ${h} node${h > 1 ? "s" : ""}. The deepest node is at depth ${h - 1}.`, vars(), V());
    return String(h);
  },
  view(s) {
    const t = trBst(s.vals), cls = {}, flags = {};
    s.st.forEach((id) => cls[id] = "seen");
    s.done.forEach((id) => cls[id] = "done");
    if (s.act != null) {
      cls[s.act] = "cur";
      flags[s.act] = ["node"];
    }
    return `<div class="lx-wrap">${trScene(t, { cls, flags, sub: s.sub, ghost: s.ghost, depth: true, label: "Search tree, with each finished node's height under it", key: trKey })}${trStack(t, s.st)}${scFly(s.fly)}</div>`;
  },
  gen: trGen,
  count: (I) => ({ visit: I.vals.length })
});
alDef({
  id: "bst-search",
  group: "Trees",
  title: "Insert into and search a binary search tree",
  blurb: "Every value goes left if it is smaller than the node and right otherwise, so a search only ever walks one path down.",
  time: "O(h) per insert or search",
  space: "O(h)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Inserting or searching compares once per level on one path down: h comparisons, where h is the height. A bushy tree has h ≈ log₂ n; inserting sorted values makes a chain with h = n. Try 1, 2, 3, 4, 5, 6.",
  inputs: [TR_IN("8, 3, 10, 1, 6, 14, 4, 7", 10), { k: "target", label: "Search for", type: "int", def: 7, lo: 0, hi: 99 }],
  rand: () => {
    const v = dsShuffle(alSortedUniq(7, 1, 60));
    return { vals: v.join(", "), target: Math.random() < 0.7 ? v[Math.floor(Math.random() * v.length)] : alRint(1, 1, 60)[0] };
  },
  src: `
${TR_PY_NODE}

def insert(node, val):
    if node is None:               #@base
        return Node(val)
    if val < node.val:             #@cmp
        node.left = insert(node.left, val)
    else:
        node.right = insert(node.right, val)
    return node

def contains(node, target):
    while node is not None:        #@look
        if target == node.val:     #@hit
            return True
        if target < node.val:      #@go
            node = node.left
        else:
            node = node.right
    return False                   #@miss

root = None                        #@call
for v in [8, 3, 10, 1, 6, 14, 4, 7]:
    root = insert(root, v)
print(contains(root, 7))`,
  call: (I) => `root = None
for v in ${pyList(I.vals)}:
    root = insert(root, v)
print(contains(root, ${I.target}))`,
  java: `
${TR_J_HEAD}

    static Node insert(Node node, int val) {
        if (node == null) return new Node(val);       //@base
        if (val < node.val) {                         //@cmp
            node.left = insert(node.left, val);
        } else {
            node.right = insert(node.right, val);
        }
        return node;
    }

    static boolean contains(Node node, int target) {
        while (node != null) {                        //@look
            if (target == node.val) return true;      //@hit
            if (target < node.val) node = node.left;  //@go
            else node = node.right;
        }
        return false;                                 //@miss
    }

    public static void main(String[] args) {
        Node root = null; for (int v : new int[]{8, 3, 10, 1, 6, 14, 4, 7}) root = insert(root, v); System.out.println(contains(root, 7) ? "True" : "False");   //@call
    }
}`,
  jcall: (I) => trJBuild(I, `System.out.println(contains(root, ${I.target}) ? "True" : "False");`),
  pseudo: `
function insert(node, val)
    if node is empty: return a new node with val    #@base
    if val < node.val: insert into the left side    #@cmp
    else insert into the right side

function contains(node, target)
    while node is not empty                   #@look
        if target = node.val: return true     #@hit
        go left if target is smaller, else right    #@go
    return false                              #@miss

insert every value, then print contains(root, target)   #@call`,
  trace(I, T) {
    const t = trBst(I.vals), shown = [];
    let act = null, ghost = null, tok = null, phase = "insert", path = [];
    const V = (x = {}) => Object.assign({ vals: I.vals, shown: [...shown], act, ghost, tok, phase, path: [...path], target: I.target }, x);
    I.vals.forEach((v, id) => {
      let c = t.root == null || id === t.root ? null : t.root;
      path = [];
      tok = String(v);
      while (c != null && c !== id) {
        act = c;
        path.push(c);
        T.op("cmp");
        const left = v < t.N[c].v;
        T.s("cmp", `New value ${v} meets ${t.N[c].v}: ${left ? "smaller, so it goes left" : v === t.N[c].v ? "equal, so it goes right" : "bigger, so it goes right"}.`, { val: v, node: t.N[c].v }, V());
        const nx = left ? t.N[c].l : t.N[c].r;
        if (nx === id) {
          ghost = [c, left ? "l" : "r"];
          act = null;
          break;
        }
        c = nx;
      }
      if (id === t.root) ghost = [null, "l"];
      T.s("base", id === t.root ? `The tree is empty, so ${v} becomes the root.` : `An empty spot: ${v} goes here.`, { val: v, node: "None" }, V());
      ghost = null;
      shown.push(id);
      act = id;
      T.s("base", `${v} is in the tree. Everything left of a node is smaller than it, everything right is at least as big.`, { val: v }, V({ fresh: id }));
    });
    phase = "search";
    path = [];
    tok = "find " + I.target;
    act = t.root;
    let found = false;
    while (act != null) {
      path.push(act);
      T.s("look", `Looking for ${I.target}. Now at ${t.N[act].v}.`, { target: I.target, node: t.N[act].v }, V());
      T.op("cmp");
      if (I.target === t.N[act].v) {
        found = true;
        T.s("hit", `${t.N[act].v} is ${I.target}: found it after checking ${path.length} node${path.length > 1 ? "s" : ""}.`, { target: I.target, node: t.N[act].v }, V({ hit: act }));
        break;
      }
      T.s("hit", `${t.N[act].v} is not ${I.target}.`, { target: I.target, node: t.N[act].v }, V());
      T.op("cmp");
      const left = I.target < t.N[act].v, nx = left ? t.N[act].l : t.N[act].r;
      T.s("go", `${I.target} is ${left ? "smaller" : "bigger"} than ${t.N[act].v}, so it can only be on the ${left ? "left" : "right"}. The whole other side is skipped.`, { target: I.target, node: t.N[act].v }, V());
      if (nx == null) {
        ghost = [act, left ? "l" : "r"];
        act = null;
      } else act = nx;
    }
    if (!found) {
      T.s("look", `The ${ghost && ghost[1] === "l" ? "left" : "right"} side is empty: nowhere left to look.`, { target: I.target, node: "None" }, V());
      T.s("miss", `${I.target} is not in the tree.`, { target: I.target }, V());
      ghost = null;
    }
    const res = found ? "True" : "False";
    T.s("call", `print shows <b>${res}</b>. The search checked ${path.length} of ${I.vals.length} nodes.`, {}, V({ act: null }));
    return res;
  },
  view(s) {
    const t = trBst(s.vals), cls = {}, flags = {};
    s.path.forEach((id) => cls[id] = "seen");
    if (s.fresh != null) cls[s.fresh] = "new";
    if (s.hit != null) cls[s.hit] = "hit";
    else if (s.act != null) {
      cls[s.act] = "cur";
    }
    if (s.act != null && s.tok) flags[s.act] = [s.tok];
    const note = s.phase === "insert" ? `<p class="lx-note">inserting <b>${s.shown.length < s.vals.length || s.fresh != null ? esc6(s.tok || "") : ""}</b> · ${s.shown.length} of ${s.vals.length} in the tree</p>` : `<p class="lx-note">searching for <b>${s.target}</b> · nodes checked: <b>${s.path.length}</b></p>`;
    return `<div class="lx-wrap">${note}${trScene(t, { show: s.shown, cls, flags, ghost: s.ghost, ghostFlags: s.ghost && s.tok ? [s.tok] : [], label: "Binary search tree" })}</div>`;
  },
  gen: (n, kind) => {
    const v = kind === "worst" ? dsRange(n) : dsShuffle(dsRange(n));
    return { vals: v, target: kind === "worst" ? n : v[0] };
  },
  count: (I) => {
    const t = trBst(I.vals);
    let c = 0;
    I.vals.forEach((v, id) => {
      let x2 = id === t.root ? null : t.root;
      while (x2 != null && x2 !== id) {
        c++;
        x2 = v < t.N[x2].v ? t.N[x2].l : t.N[x2].r;
      }
    });
    let x = t.root;
    while (x != null) {
      c++;
      if (I.target === t.N[x].v) break;
      c++;
      x = I.target < t.N[x].v ? t.N[x].l : t.N[x].r;
    }
    return { cmp: c };
  }
});
function trOrder(pre) {
  const name = pre ? "preorder" : "postorder", Name = pre ? "Preorder" : "Postorder";
  const body = pre ? `    out.append(node.val)           #@visit
    ${name}(node.left, out)       #@left
    ${name}(node.right, out)      #@right` : `    ${name}(node.left, out)      #@left
    ${name}(node.right, out)     #@right
    out.append(node.val)           #@visit`;
  const jbody = pre ? `        out.add(node.val);                            //@visit
        ${name}(node.left, out);                     //@left
        ${name}(node.right, out);                    //@right` : `        ${name}(node.left, out);                    //@left
        ${name}(node.right, out);                   //@right
        out.add(node.val);                            //@visit`;
  const pbody = pre ? `    add node.val to out                    #@visit
    ${name}(node.left)                     #@left
    ${name}(node.right)                    #@right` : `    ${name}(node.left)                    #@left
    ${name}(node.right)                   #@right
    add node.val to out                    #@visit`;
  return {
    group: "Trees",
    title: `${Name} traversal`,
    blurb: pre ? "Visit a node first, then its whole left side, then its whole right side. Parents come out before their children." : "Visit the whole left side, then the whole right side, and the node last. Children come out before their parents.",
    time: "O(n)",
    space: "O(h)",
    ops: "Node visits",
    opk: "visit",
    cost: `Every node is visited exactly once: n visits, O(n). There are also n + 1 calls on empty spots that return straight away. The call stack is as deep as the tree is tall: O(h).`,
    inputs: [TR_IN("8, 3, 10, 1, 6, 14, 4")],
    rand: trRand,
    src: `
${TR_PY_NODE}

${TR_PY_INSERT}

def ${name}(node, out):
    if node is None:               #@base
        return
${body}

root = None                        #@call
for v in [8, 3, 10, 1, 6, 14, 4]:
    root = insert(root, v)
out = []
${name}(root, out)
print(out)`,
    call: (I) => trPyBuild(I, `out = []
${name}(root, out)
print(out)`),
    java: `
${TR_J_HEAD}

${TR_J_INSERT}

    static void ${name}(Node node, List<Integer> out) {
        if (node == null) return;                     //@base
${jbody}
    }

    public static void main(String[] args) {
        Node root = null; for (int v : new int[]{8, 3, 10, 1, 6, 14, 4}) root = insert(root, v); List<Integer> out = new ArrayList<>(); ${name}(root, out); System.out.println(out);   //@call
    }
}`,
    jcall: (I) => trJBuild(I, `List<Integer> out = new ArrayList<>(); ${name}(root, out); System.out.println(out);`),
    pseudo: `
function ${name}(node)
    if node is empty: return               #@base
${pbody}

insert the values, then print ${name}(root)   #@call`,
    trace(I, T) {
      const t = trBst(I.vals), st = [], out = [], done = [];
      let act = null, ghost = null, fly = null;
      const V = (x = {}) => Object.assign({ vals: I.vals, st: [...st], out: [...out], done: [...done], act, ghost, fly }, x);
      const vars = () => ({ node: act == null ? "None" : t.N[act].v, out: pyList(out.map((id) => t.N[id].v)) });
      const visit = (id) => {
        out.push(id);
        done.push(id);
        T.op("visit");
        fly = [{ from: "t" + id, to: "o" + id, text: String(t.N[id].v) }];
        T.s("visit", pre ? `Visit ${t.N[id].v} first, before anything under it. It goes to the output.` : `Both sides of ${t.N[id].v} are finished, so now it is visited: it goes to the output.`, vars(), V({ fresh: true }));
        fly = null;
      };
      const go = (id, parent, side) => {
        if (id == null) {
          const was = act;
          act = null;
          ghost = [parent, side];
          T.s("base", `The ${side === "l" ? "left" : "right"} child of ${t.N[parent].v} is empty: nothing to do, go back.`, vars(), V());
          ghost = null;
          act = was;
          return;
        }
        act = id;
        st.push(id);
        T.s("base", `Arrive at ${t.N[id].v}.`, vars(), V());
        if (pre) visit(id);
        T.s("left", `Go down the left side of ${t.N[id].v}.`, vars(), V());
        go(t.N[id].l, id, "l");
        act = id;
        T.s("right", `Left side of ${t.N[id].v} done. Go down its right side.`, vars(), V());
        go(t.N[id].r, id, "r");
        act = id;
        if (!pre) visit(id);
        st.pop();
        act = st.length ? st[st.length - 1] : null;
      };
      go(t.root, null, "l");
      act = null;
      const res = pyList(out.map((id) => t.N[id].v));
      T.s("call", `print shows <b>${res}</b>. ${pre ? "The root came first: a parent always appears before its children." : "The root came last: a node appears only after everything under it."}`, vars(), V());
      return res;
    },
    view(s) {
      const t = trBst(s.vals), cls = {}, flags = {};
      s.st.forEach((id) => cls[id] = "seen");
      s.done.forEach((id) => cls[id] = (cls[id] === "seen" ? "seen " : "") + "done");
      if (s.act != null) {
        cls[s.act] = "cur";
        flags[s.act] = ["node"];
      }
      return `<div class="lx-wrap">${trScene(t, { cls, flags, ghost: s.ghost, label: `${Name} walk of a search tree`, key: [["cur", "current call"], ["seen", "on the call stack"], ["box", "visited"]] })}${lxOut("Visited in order", s.out.map((id) => t.N[id].v), { fresh: s.fresh, keys: s.out.map((id) => "o" + id) })}${trStack(t, s.st)}${scFly(s.fly)}</div>`;
    },
    gen: trGen,
    count: (I) => ({ visit: I.vals.length })
  };
}
alDef(Object.assign(trOrder(true), { id: "preorder" }));
alDef(Object.assign(trOrder(false), { id: "postorder" }));
alDef({
  id: "level-order",
  group: "Trees",
  title: "Level-order traversal",
  blurb: "Visit the tree one row at a time, top to bottom. A queue remembers who is next: children join the back as their parent leaves the front.",
  time: "O(n)",
  space: "O(w)",
  ops: "Node visits",
  opk: "visit",
  cost: "Each node joins the queue once and leaves once: O(n). The queue holds at most one full row, the widest level w, which can be about n / 2 in a full tree.",
  inputs: [TR_IN("8, 3, 10, 1, 6, 14, 4, 7, 13")],
  rand: trRand,
  src: `
from collections import deque

${TR_PY_NODE}

${TR_PY_INSERT}

def level_order(root):
    out = []                       #@init
    q = deque([root])
    while q:                       #@loop
        level = []
        for _ in range(len(q)):
            node = q.popleft()     #@pop
            level.append(node.val)
            if node.left:          #@kids
                q.append(node.left)
            if node.right:
                q.append(node.right)
        out.append(level)          #@level
    return out                     #@ret

root = None                        #@call
for v in [8, 3, 10, 1, 6, 14, 4, 7, 13]:
    root = insert(root, v)
print(level_order(root))`,
  call: (I) => trPyBuild(I, "print(level_order(root))"),
  java: `
${TR_J_HEAD}

${TR_J_INSERT}

    static List<List<Integer>> levelOrder(Node root) {
        List<List<Integer>> out = new ArrayList<>();  //@init
        ArrayDeque<Node> q = new ArrayDeque<>(List.of(root));
        while (!q.isEmpty()) {                        //@loop
            List<Integer> level = new ArrayList<>();
            for (int k = q.size(); k > 0; k--) {
                Node node = q.poll();                 //@pop
                level.add(node.val);
                if (node.left != null) q.add(node.left);    //@kids
                if (node.right != null) q.add(node.right);
            }
            out.add(level);                           //@level
        }
        return out;                                   //@ret
    }

    public static void main(String[] args) {
        Node root = null; for (int v : new int[]{8, 3, 10, 1, 6, 14, 4, 7, 13}) root = insert(root, v); System.out.println(levelOrder(root));   //@call
    }
}`,
  jcall: (I) => trJBuild(I, "System.out.println(levelOrder(root));"),
  pseudo: `
function level_order(root)
    out ← empty, queue ← [root]              #@init
    while the queue is not empty              #@loop
        repeat for as many nodes as the queue holds now
            take the node at the front, add it to this row    #@pop
            put its children at the back      #@kids
        add the row to out                    #@level
    return out                                #@ret

insert the values, then print level_order(root)   #@call`,
  trace(I, T) {
    const t = trBst(I.vals), out = [], q = [t.root], done = [];
    let level = null, act = null, fly = null, row = 0;
    const V = (x = {}) => Object.assign({ vals: I.vals, out: out.map((r) => [...r]), level: level ? [...level] : null, q: [...q], done: [...done], act, fly }, x);
    const vars = () => ({ queue: pyList(q.map((id) => t.N[id].v)), level: level ? pyList(level.map((id) => t.N[id].v)) : "—" });
    T.s("init", `Start with only the root, ${t.N[t.root].v}, in the queue.`, vars(), V());
    while (q.length) {
      level = [];
      const k = q.length;
      T.s("loop", `The queue holds ${k} node${k > 1 ? "s" : ""}: exactly row ${row} of the tree. Take that many.`, vars(), V());
      for (let j = 0; j < k; j++) {
        act = q.shift();
        level.push(act);
        done.push(act);
        T.op("visit");
        fly = [{ from: "q" + act, to: "o" + act, text: String(t.N[act].v) }];
        T.s("pop", `${t.N[act].v} leaves the front of the queue and joins row ${row}.`, vars(), V());
        const kids = [t.N[act].l, t.N[act].r].filter((c) => c != null);
        kids.forEach((c) => q.push(c));
        fly = kids.map((c) => ({ from: "t" + c, to: "q" + c, text: String(t.N[c].v) }));
        T.s("kids", kids.length ? `Its children ${kids.map((c) => t.N[c].v).join(" and ")} join the back of the queue: they belong to the next row.` : `${t.N[act].v} has no children.`, vars(), V());
        fly = null;
      }
      act = null;
      out.push(level);
      T.s("level", `Row ${row} is complete: ${pyList(level.map((id) => t.N[id].v))}.`, vars(), V());
      row++;
      level = null;
    }
    const res = "[" + out.map((r) => pyList(r.map((id) => t.N[id].v))).join(", ") + "]";
    T.s("ret", `The queue is empty: every row has been read.`, vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const t = trBst(s.vals), cls = {}, flags = {};
    s.done.forEach((id) => cls[id] = "done");
    s.q.forEach((id) => cls[id] = "seen");
    if (s.act != null) {
      cls[s.act] = "cur";
      flags[s.act] = ["node"];
    }
    const rows = [...s.out, ...s.level ? [s.level] : []];
    return `<div class="lx-wrap">${trScene(t, { cls, flags, depth: true, label: "Search tree read row by row", key: [["cur", "just taken"], ["seen", "waiting in the queue"], ["box", "read"]] })}
      ${lxTray("Queue", s.q.map((id) => t.N[id].v), { keys: s.q.map((id) => "q" + id), sub: "front on the left", noIdx: true, small: 1 })}
      ${rows.map((r, d) => lxOut("row " + d, r.map((id) => t.N[id].v), { keys: r.map((id) => "o" + id), fresh: d === rows.length - 1 && s.level != null })).join("")}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ vals: dsShuffle(dsRange(n)) }),
  count: (I) => ({ visit: I.vals.length })
});
alDef({
  id: "balanced",
  group: "Trees",
  title: "Is the tree balanced?",
  blurb: 'A tree is balanced when, at every node, the two sides differ in height by at most 1. Work bottom-up: each node reports its height, or -1 for "not balanced below me".',
  time: "O(n)",
  space: "O(h)",
  ops: "Node visits",
  opk: "visit",
  cost: "Each node is visited once and does a constant amount of work with the two heights it gets back: O(n). Measuring the height again from scratch at every node would cost O(n²) on a chain.",
  inputs: [TR_IN("8, 3, 10, 1, 6, 14, 4")],
  rand: () => {
    const v = alSortedUniq(6 + Math.floor(Math.random() * 3), 1, 60);
    return { vals: (Math.random() < 0.5 ? dsShuffle(v) : v.slice(0, 2).concat(v.slice(2).sort((a, b) => a - b))).join(", ") };
  },
  src: `
${TR_PY_NODE}

${TR_PY_INSERT}

def check(node):
    if node is None:               #@base
        return 0
    l = check(node.left)           #@left
    r = check(node.right)          #@right
    if l == -1 or r == -1 or abs(l - r) > 1:   #@cmp
        return -1                  #@bad
    return 1 + max(l, r)           #@ret

root = None                        #@call
for v in [8, 3, 10, 1, 6, 14, 4]:
    root = insert(root, v)
print(check(root))`,
  call: (I) => trPyBuild(I, "print(check(root))"),
  java: `
${TR_J_HEAD}

${TR_J_INSERT}

    static int check(Node node) {
        if (node == null) return 0;                   //@base
        int l = check(node.left);                     //@left
        int r = check(node.right);                    //@right
        if (l == -1 || r == -1 || Math.abs(l - r) > 1) {   //@cmp
            return -1;                                //@bad
        }
        return 1 + Math.max(l, r);                    //@ret
    }

    public static void main(String[] args) {
        Node root = null; for (int v : new int[]{8, 3, 10, 1, 6, 14, 4}) root = insert(root, v); System.out.println(check(root));   //@call
    }
}`,
  jcall: (I) => trJBuild(I, "System.out.println(check(root));"),
  pseudo: `
function check(node)
    if node is empty: return 0               #@base
    l ← check(node.left)                     #@left
    r ← check(node.right)                    #@right
    if either side is -1, or they differ by more than 1   #@cmp
        return -1                            #@bad
    return 1 + the larger of l and r         #@ret

print check(root): its height, or -1 if not balanced    #@call`,
  trace(I, T) {
    const t = trBst(I.vals), st = [], done = [], sub = {}, bad = [];
    let act = null, ghost = null, fly = null;
    const V = (x = {}) => Object.assign({ vals: I.vals, st: [...st], done: [...done], bad: [...bad], sub: Object.assign({}, sub), act, ghost, fly }, x);
    const vars = (x = {}) => Object.assign({ node: act == null ? "None" : t.N[act].v }, x);
    const go = (id, parent, side) => {
      fly = null;
      if (id == null) {
        const was = act;
        act = null;
        ghost = [parent, side];
        T.s("base", `Empty spot under ${t.N[parent].v}: height 0, and nothing here can be out of balance.`, vars(), V());
        ghost = null;
        act = was;
        return 0;
      }
      act = id;
      st.push(id);
      T.op("visit");
      T.s("left", `At ${t.N[id].v}. Get the left side's answer first.`, vars(), V());
      const l = go(t.N[id].l, id, "l");
      act = id;
      fly = t.N[id].l != null ? [{ from: "t" + t.N[id].l, to: "t" + id, text: String(l) }] : null;
      T.s("right", `The left side of ${t.N[id].v} answered ${l}${l === -1 ? " (not balanced)" : ""}. Now the right side.`, vars({ l }), V());
      const r = go(t.N[id].r, id, "r");
      act = id;
      fly = t.N[id].r != null ? [{ from: "t" + t.N[id].r, to: "t" + id, text: String(r) }] : null;
      const no = l === -1 || r === -1 || Math.abs(l - r) > 1;
      T.s("cmp", l === -1 || r === -1 ? `A side of ${t.N[id].v} already reported -1: something below is out of balance.` : `${t.N[id].v}: left is ${l} tall, right is ${r} tall. They differ by ${Math.abs(l - r)}${no ? ", more than 1." : ", which is fine."}`, vars({ l, r }), V());
      fly = null;
      let h2;
      if (no) {
        h2 = -1;
        sub[id] = "not balanced";
        bad.push(id);
        done.push(id);
        T.s("bad", `${t.N[id].v} reports -1 to its parent: not balanced.`, vars({ l, r }), V());
      } else {
        h2 = 1 + Math.max(l, r);
        sub[id] = "h " + h2;
        done.push(id);
        T.s("ret", `${t.N[id].v} is balanced and ${h2} tall. Report ${h2} upward.`, vars({ l, r }), V());
      }
      st.pop();
      act = st.length ? st[st.length - 1] : null;
      return h2;
    };
    const h = go(t.root, null, "l");
    act = null;
    T.s("call", `print shows <b>${h}</b>: ${h === -1 ? "the tree is not balanced." : `the tree is balanced, and ${h} tall.`}`, vars(), V());
    return String(h);
  },
  view(s) {
    const t = trBst(s.vals), cls = {}, flags = {};
    s.st.forEach((id) => cls[id] = "seen");
    s.done.forEach((id) => cls[id] = "done");
    s.bad.forEach((id) => cls[id] = "gone");
    if (s.act != null) {
      cls[s.act] = "cur";
      flags[s.act] = ["node"];
    }
    return `<div class="lx-wrap">${trScene(t, { cls, flags, sub: s.sub, ghost: s.ghost, label: 'Search tree: each finished node shows its height or "not balanced"', key: [["cur", "current call"], ["box", "balanced below"], ["gone", "not balanced"]] })}${trStack(t, s.st)}${scFly(s.fly)}</div>`;
  },
  gen: trGen,
  count: (I) => ({ visit: I.vals.length })
});
var trUniq = (I) => new Set(I.vals).size === I.vals.length;
alDef({
  id: "lca",
  group: "Trees",
  title: "Lowest common ancestor",
  blurb: "Find the lowest node that has both p and q below it (or is one of them). Each call reports what it found; the first node that hears back from both sides is the answer.",
  time: "O(n)",
  space: "O(h)",
  ops: "Node visits",
  opk: "visit",
  cost: "In the worst case every node is visited once: O(n). A call stops early when it lands on p or q, so the part under that node is never visited. The call stack is h deep.",
  inputs: [TR_IN("8, 3, 10, 1, 6, 14, 4, 7, 13"), { k: "p", label: "p", type: "int", def: 4, lo: 0, hi: 99 }, { k: "q", label: "q", type: "int", def: 7, lo: 0, hi: 99 }],
  check: (I) => !trUniq(I) ? "Values: use different numbers." : !I.vals.includes(I.p) || !I.vals.includes(I.q) ? "p and q must both be values in the tree." : "",
  rand: () => {
    const v = dsShuffle(alSortedUniq(8, 1, 60)), a = dsShuffle([...v]);
    return { vals: v.join(", "), p: a[0], q: a[1] };
  },
  src: `
${TR_PY_NODE}

${TR_PY_INSERT}

def lca(node, p, q):
    if node is None:               #@base
        return None
    if node.val == p or node.val == q:   #@self
        return node
    left = lca(node.left, p, q)    #@left
    right = lca(node.right, p, q)  #@right
    if left and right:             #@both
        return node
    return left if left else right #@one

root = None                        #@call
for v in [8, 3, 10, 1, 6, 14, 4, 7, 13]:
    root = insert(root, v)
print(lca(root, 4, 7).val)`,
  call: (I) => trPyBuild(I, `print(lca(root, ${I.p}, ${I.q}).val)`),
  java: `
${TR_J_HEAD}

${TR_J_INSERT}

    static Node lca(Node node, int p, int q) {
        if (node == null) return null;                //@base
        if (node.val == p || node.val == q) return node;   //@self
        Node left = lca(node.left, p, q);             //@left
        Node right = lca(node.right, p, q);           //@right
        if (left != null && right != null) return node;    //@both
        return left != null ? left : right;           //@one
    }

    public static void main(String[] args) {
        Node root = null; for (int v : new int[]{8, 3, 10, 1, 6, 14, 4, 7, 13}) root = insert(root, v); System.out.println(lca(root, 4, 7).val);   //@call
    }
}`,
  jcall: (I) => trJBuild(I, `System.out.println(lca(root, ${I.p}, ${I.q}).val);`),
  pseudo: `
function lca(node, p, q)
    if node is empty: return nothing         #@base
    if node is p or q: return node           #@self
    left ← lca(node.left, p, q)              #@left
    right ← lca(node.right, p, q)            #@right
    if both sides found something: return node    #@both
    return whichever side found something    #@one

print lca(root, p, q)                         #@call`,
  trace(I, T) {
    const t = trBst(I.vals), st = [], done = [], sub = {};
    let act = null, ghost = null, fly = null, ans = null;
    const V = (x = {}) => Object.assign({ vals: I.vals, p: I.p, q: I.q, st: [...st], done: [...done], sub: Object.assign({}, sub), act, ghost, fly, ans }, x);
    const nm = (id) => id == null ? "None" : String(t.N[id].v);
    const vars = (x = {}) => Object.assign({ node: nm(act) }, x);
    const go = (id, parent, side) => {
      fly = null;
      if (id == null) {
        const was = act;
        act = null;
        ghost = [parent, side];
        T.s("base", `Empty spot under ${t.N[parent].v}: found nothing, report None.`, vars(), V());
        ghost = null;
        act = was;
        return null;
      }
      act = id;
      st.push(id);
      T.op("visit");
      const me = t.N[id].v === I.p || t.N[id].v === I.q;
      T.s("self", me ? `${t.N[id].v} is one of the two we want. Report it upward and do not look below it.` : `${t.N[id].v} is neither ${I.p} nor ${I.q}. Ask both sides.`, vars(), V());
      if (me) {
        sub[id] = "→ " + t.N[id].v;
        done.push(id);
        st.pop();
        act = st.length ? st[st.length - 1] : null;
        return id;
      }
      T.s("left", `Ask the left side of ${t.N[id].v}.`, vars(), V());
      const l = go(t.N[id].l, id, "l");
      act = id;
      fly = t.N[id].l != null ? [{ from: "t" + t.N[id].l, to: "t" + id, text: nm(l) }] : null;
      T.s("right", `The left side reported ${nm(l)}. Now ask the right side.`, vars({ left: nm(l) }), V());
      const r2 = go(t.N[id].r, id, "r");
      act = id;
      fly = t.N[id].r != null ? [{ from: "t" + t.N[id].r, to: "t" + id, text: nm(r2) }] : null;
      T.s("both", l != null && r2 != null ? `Both sides found one: ${nm(l)} on the left, ${nm(r2)} on the right. ${t.N[id].v} is where their paths meet.` : `Not both sides found something (left ${nm(l)}, right ${nm(r2)}).`, vars({ left: nm(l), right: nm(r2) }), V());
      fly = null;
      let res;
      if (l != null && r2 != null) {
        res = id;
        ans = id;
      } else {
        res = l != null ? l : r2;
        T.s("one", `${t.N[id].v} passes ${nm(res)} upward.`, vars({ left: nm(l), right: nm(r2) }), V());
      }
      sub[id] = "→ " + nm(res);
      done.push(id);
      st.pop();
      act = st.length ? st[st.length - 1] : null;
      return res;
    };
    const r = go(t.root, null, "l");
    act = null;
    ans = r;
    T.s("call", `print shows <b>${t.N[r].v}</b>: the lowest node with ${I.p} and ${I.q} both at or below it.`, vars(), V());
    return String(t.N[r].v);
  },
  view(s) {
    const t = trBst(s.vals), cls = {}, flags = {};
    s.st.forEach((id) => cls[id] = "seen");
    s.done.forEach((id) => cls[id] = "done");
    t.N.forEach((n) => {
      if (n.v === s.p || n.v === s.q) cls[n.id] = (cls[n.id] ? cls[n.id] + " " : "") + "val";
    });
    if (s.ans != null) cls[s.ans] = "hit";
    if (s.act != null) {
      cls[s.act] = "cur";
      flags[s.act] = ["node"];
    }
    return `<div class="lx-wrap"><p class="lx-note">looking for where <b>${s.p}</b> and <b>${s.q}</b> meet</p>${trScene(t, { cls, flags, sub: s.sub, ghost: s.ghost, label: "Search tree: each finished call shows what it reported" })}${trStack(t, s.st)}${scFly(s.fly)}</div>`;
  },
  maxN: 1e3,
  /* count() recurses as deep as the tree; a sorted input of n values is n deep */
  gen: (n, kind) => {
    const v = kind === "worst" ? dsRange(n) : dsShuffle(dsRange(n));
    return { vals: v, p: n - 2, q: n - 1 };
  },
  count: (I) => {
    const t = trBst(I.vals);
    let c = 0;
    const go = (id) => {
      if (id == null) return null;
      c++;
      if (t.N[id].v === I.p || t.N[id].v === I.q) return id;
      const l = go(t.N[id].l), r = go(t.N[id].r);
      return l != null && r != null ? id : l != null ? l : r;
    };
    go(t.root);
    return { visit: c };
  }
});
alDef({
  id: "serialize",
  group: "Trees",
  title: "Turn a tree into text",
  blurb: "Walk the tree in preorder and write every value, plus a # for every empty spot. Those markers are what make the text enough to rebuild the exact same shape.",
  time: "O(n)",
  space: "O(n)",
  ops: "Writes",
  opk: "write",
  cost: "Each of the n nodes writes its value once and each of the n + 1 empty spots writes one #: 2n + 1 tokens, O(n) time and O(n) text.",
  inputs: [TR_IN("8, 3, 10, 1, 6, 14", 9)],
  rand: () => ({ vals: dsShuffle(alSortedUniq(4 + Math.floor(Math.random() * 4), 1, 60)).join(", ") }),
  src: `
${TR_PY_NODE}

${TR_PY_INSERT}

def serialize(node, out):
    if node is None:               #@none
        out.append("#")
        return
    out.append(str(node.val))      #@val
    serialize(node.left, out)      #@left
    serialize(node.right, out)     #@right

root = None                        #@call
for v in [8, 3, 10, 1, 6, 14]:
    root = insert(root, v)
out = []
serialize(root, out)
print(",".join(out))`,
  call: (I) => trPyBuild(I, 'out = []\nserialize(root, out)\nprint(",".join(out))'),
  java: `
${TR_J_HEAD}

${TR_J_INSERT}

    static void serialize(Node node, List<String> out) {
        if (node == null) {                           //@none
            out.add("#");
            return;
        }
        out.add(String.valueOf(node.val));            //@val
        serialize(node.left, out);                    //@left
        serialize(node.right, out);                   //@right
    }

    public static void main(String[] args) {
        Node root = null; for (int v : new int[]{8, 3, 10, 1, 6, 14}) root = insert(root, v); List<String> out = new ArrayList<>(); serialize(root, out); System.out.println(String.join(",", out));   //@call
    }
}`,
  jcall: (I) => trJBuild(I, 'List<String> out = new ArrayList<>(); serialize(root, out); System.out.println(String.join(",", out));'),
  pseudo: `
function serialize(node, out)
    if node is empty: write #, return        #@none
    write node.val                           #@val
    serialize(node.left, out)                #@left
    serialize(node.right, out)               #@right

print the tokens joined by commas            #@call`,
  trace(I, T) {
    const t = trBst(I.vals), st = [], done = [], out = [];
    let act = null, ghost = null, fly = null;
    const V = (x = {}) => Object.assign({ vals: I.vals, st: [...st], done: [...done], out: out.map((o) => Object.assign({}, o)), act, ghost, fly }, x);
    const vars = () => ({ node: act == null ? "None" : t.N[act].v, out: pyStrList(out.map((o) => o.t)) });
    let hashes = 0;
    const go = (id, parent, side) => {
      fly = null;
      if (id == null) {
        const was = act;
        act = null;
        ghost = parent == null ? null : [parent, side];
        out.push({ t: "#", k: "h" + hashes++ });
        T.op("write");
        T.s("none", `Empty spot${parent == null ? "" : ` (${side === "l" ? "left" : "right"} of ${t.N[parent].v})`}: write #, so the reader will know nothing hangs here.`, vars(), V({ fresh: true }));
        ghost = null;
        act = was;
        return;
      }
      act = id;
      st.push(id);
      out.push({ t: String(t.N[id].v), k: "o" + id });
      done.push(id);
      T.op("write");
      fly = [{ from: "t" + id, to: "o" + id, text: String(t.N[id].v) }];
      T.s("val", `Write ${t.N[id].v}. A reader will meet it first, then everything on its left, then everything on its right.`, vars(), V({ fresh: true }));
      fly = null;
      T.s("left", `Now write the left side of ${t.N[id].v}.`, vars(), V());
      go(t.N[id].l, id, "l");
      act = id;
      T.s("right", `Now the right side of ${t.N[id].v}.`, vars(), V());
      go(t.N[id].r, id, "r");
      st.pop();
      act = st.length ? st[st.length - 1] : null;
    };
    go(t.root, null, "l");
    act = null;
    const res = out.map((o) => o.t).join(",");
    T.s("call", `print shows <b>${esc6(res)}</b>: ${I.vals.length} values and ${hashes} empty-spot markers. Reading it back in the same order rebuilds this exact tree.`, vars(), V());
    return res;
  },
  view(s) {
    const t = trBst(s.vals), cls = {}, flags = {};
    s.st.forEach((id) => cls[id] = "seen");
    s.done.forEach((id) => cls[id] = (cls[id] ? cls[id] + " " : "") + "done");
    if (s.act != null) {
      cls[s.act] = "cur";
      flags[s.act] = ["node"];
    }
    return `<div class="lx-wrap">${trScene(t, { cls, flags, ghost: s.ghost, label: "Search tree being written out" })}${lxOut("Text so far", s.out.map((o) => o.t), { fresh: s.fresh, keys: s.out.map((o) => o.k) })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ vals: dsShuffle(dsRange(n)) }),
  count: (I) => ({ write: 2 * I.vals.length + 1 })
});
function trieBuild(words) {
  const N = [{ id: 0, ch: "", kids: [], count: 0 }];
  words.forEach((w) => {
    let c = 0;
    for (const ch of w) {
      let k = N[c].kids.find((x) => N[x].ch === ch);
      if (k == null) {
        k = N.length;
        N.push({ id: k, ch, kids: [], count: 0 });
        N[c].kids.push(k);
      }
      c = k;
      N[c].count++;
    }
  });
  return N;
}
function trieScene(N, o = {}) {
  const pos = {};
  let col = 0, dmax = 0;
  const GAP = 74, DY = 84, X0 = 44, Y0 = 44;
  const go = (id, d) => {
    dmax = Math.max(dmax, d);
    const ks = N[id].kids.filter((k) => !o.show || o.show.has(k));
    if (!ks.length) {
      pos[id] = { x: X0 + col * GAP, y: Y0 + d * DY };
      col++;
      return;
    }
    ks.forEach((k) => go(k, d + 1));
    pos[id] = { x: (pos[ks[0]].x + pos[ks[ks.length - 1]].x) / 2, y: Y0 + d * DY };
  };
  go(0, 0);
  const nodes = [], links = [];
  Object.keys(pos).forEach((id) => {
    const n = N[id], p = pos[id];
    nodes.push({ id: "r" + id, k: "tr" + id, x: p.x, y: p.y, t: id == 0 ? "·" : n.ch, kind: "box", w: 42, h: 42, cls: "tn " + ((o.cls || {})[id] || ""), flags: (o.flags || {})[id] || [], sub: id == 0 ? "root" : String(n.count) });
    if (id != 0) links.push({ a: "r" + N.findIndex((x) => x.kids.includes(+id)), b: "r" + id, cls: (o.lcls || {})[id] || "" });
  });
  return lxScene(nodes, links, { w: Math.max(220, X0 * 2 + Math.max(0, col - 1) * GAP), h: Y0 + dmax * DY + 80, label: o.label || "Trie", key: o.key });
}
alDef({
  id: "trie",
  group: "Trees",
  title: "Trie: count words by prefix",
  blurb: "Words share their beginnings as one path of letters. Each letter node counts how many words pass through it, so a prefix count is a short walk.",
  time: "O(L) per word or prefix",
  space: "O(total letters)",
  ops: "Hash lookups",
  opk: "look",
  cost: "Inserting a word of L letters does L lookups in the children maps; counting a prefix of length m does at most m. Neither depends on how many words are stored. Memory is one node per distinct prefix: at most the total number of letters.",
  inputs: [
    { k: "text", label: "Words (lowercase, spaces between)", type: "str", def: "car cat cart dog do", max: 60, re: GW_RE, reMsg: "use up to 8 lowercase words of up to 6 letters" },
    { k: "pre", label: "Count words starting with", type: "str", def: "ca", max: 6, re: /^[a-z]{1,6}$/, reMsg: "use 1 to 6 lowercase letters" }
  ],
  rand: () => {
    const pool = ["car", "cart", "cat", "care", "dog", "do", "dot", "tea", "ten", "to"];
    const w = dsShuffle([...pool]).slice(0, 5);
    return { text: w.join(" "), pre: w[0].slice(0, 2) };
  },
  src: `
class TrieNode:
    def __init__(self):
        self.kids = {}
        self.count = 0

def insert(root, word):
    node = root                    #@start
    for ch in word:
        if ch not in node.kids:    #@look
            node.kids[ch] = TrieNode()   #@new
        node = node.kids[ch]       #@walk
        node.count += 1

def count_prefix(root, prefix):
    node = root                    #@find
    for ch in prefix:
        if ch not in node.kids:    #@step
            return 0               #@miss
        node = node.kids[ch]
    return node.count              #@ret

root = TrieNode()                  #@call
for w in ["car", "cat", "cart", "dog", "do"]:
    insert(root, w)
print(count_prefix(root, "ca"))`,
  call: (I) => `root = TrieNode()
for w in [${lxTokens(I.text).map((w) => `"${w}"`).join(", ")}]:
    insert(root, w)
print(count_prefix(root, "${I.pre}"))`,
  java: `
import java.util.*;

public class Main {
    static class TrieNode {
        Map<Character, TrieNode> kids = new HashMap<>();
        int count = 0;
    }

    static void insert(TrieNode root, String word) {
        TrieNode node = root;                         //@start
        for (char ch : word.toCharArray()) {
            if (!node.kids.containsKey(ch)) {         //@look
                node.kids.put(ch, new TrieNode());    //@new
            }
            node = node.kids.get(ch);                 //@walk
            node.count++;
        }
    }

    static int countPrefix(TrieNode root, String prefix) {
        TrieNode node = root;                         //@find
        for (char ch : prefix.toCharArray()) {
            if (!node.kids.containsKey(ch)) {         //@step
                return 0;                             //@miss
            }
            node = node.kids.get(ch);
        }
        return node.count;                            //@ret
    }

    public static void main(String[] args) {
        TrieNode root = new TrieNode(); for (String w : new String[]{"car", "cat", "cart", "dog", "do"}) insert(root, w); System.out.println(countPrefix(root, "ca"));   //@call
    }
}`,
  jcall: (I) => `TrieNode root = new TrieNode(); for (String w : new String[]{${lxTokens(I.text).map((w) => `"${w}"`).join(", ")}}) insert(root, w); System.out.println(countPrefix(root, "${I.pre}"));`,
  pseudo: `
function insert(root, word)
    node ← root                              #@start
    for each letter ch of word
        if node has no child for ch          #@look
            give it a new child for ch       #@new
        node ← that child, add 1 to its count     #@walk

function count_prefix(root, prefix)
    node ← root                              #@find
    for each letter ch of prefix
        if node has no child for ch          #@step
            return 0                         #@miss
        node ← that child
    return node.count                        #@ret

insert every word, then print count_prefix(root, prefix)   #@call`,
  trace(I, T) {
    const words = lxTokens(I.text), N = [{ id: 0, ch: "", kids: [], count: 0 }];
    let act = 0, word = null, at = 0, fresh = null, phase = "insert";
    const V = (x = {}) => Object.assign({ N: N.map((n) => ({ id: n.id, ch: n.ch, kids: [...n.kids], count: n.count })), act, word, at, fresh, phase, pre: I.pre }, x);
    const vars = () => ({ word: word == null ? "—" : `"${word}"`, letter: word && at < word.length ? `"${word[at]}"` : "—" });
    words.forEach((w) => {
      word = w;
      act = 0;
      at = 0;
      fresh = null;
      T.s("start", `Insert "${w}". Start at the root.`, vars(), V());
      [...w].forEach((ch, j) => {
        at = j;
        T.op("look");
        let k = N[act].kids.find((x) => N[x].ch === ch);
        T.s("look", k != null ? `"${ch}" already hangs under this node: an earlier word shares this beginning.` : `No "${ch}" under this node yet.`, vars(), V());
        if (k == null) {
          k = N.length;
          N.push({ id: k, ch, kids: [], count: 0 });
          N[act].kids.push(k);
          fresh = k;
          T.s("new", `Make a new node for "${ch}".`, vars(), V());
        }
        act = k;
        N[k].count++;
        T.s("walk", `Step down to "${ch}". ${N[k].count} word${N[k].count > 1 ? "s" : ""} so far start with "${w.slice(0, j + 1)}".`, vars(), V());
        fresh = null;
      });
    });
    phase = "find";
    word = I.pre;
    act = 0;
    at = 0;
    T.s("find", `Now count the words starting with "${I.pre}". Start at the root.`, vars(), V());
    let res = null;
    for (let j = 0; j < I.pre.length; j++) {
      at = j;
      const ch = I.pre[j];
      T.op("look");
      const k = N[act].kids.find((x) => N[x].ch === ch);
      T.s("step", k != null ? `"${ch}" is there: step down.` : `No "${ch}" under this node: no word starts with "${I.pre.slice(0, j + 1)}".`, vars(), V({ miss: k == null }));
      if (k == null) {
        res = 0;
        T.s("miss", "Return 0.", vars(), V({ miss: true }));
        break;
      }
      act = k;
    }
    if (res == null) {
      res = N[act].count;
      at = I.pre.length;
      T.s("ret", `The whole prefix is matched. This node's count says ${res} word${res === 1 ? "" : "s"} pass${res === 1 ? "es" : ""} through it.`, vars(), V({ hit: true }));
    }
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return String(res);
  },
  view(s) {
    const cls = {}, flags = {};
    if (s.fresh != null) cls[s.fresh] = "new";
    cls[s.act] = s.hit ? "hit" : s.miss ? "gone" : "cur";
    flags[s.act] = ["node"];
    const done = s.word ? s.word.slice(0, s.phase === "find" && s.hit ? s.word.length : s.at) : "";
    const letters = s.word ? `<p class="lx-calc">${s.phase === "insert" ? "inserting" : "prefix"} <b>${[...s.word].map((ch, j) => j === s.at && !s.hit ? `<u>${esc6(ch)}</u>` : esc6(ch)).join("")}</b></p>` : "";
    return `<div class="lx-wrap">${letters}${trieScene(s.N, { cls, flags, label: "Trie: the number under each letter counts the words that pass through it", key: [["cur", "current node"], ["box", "prefix found"]] })}</div>`;
  },
  gen: (n) => ({ text: dsRange(n).map((i) => "ab".slice(0, 1 + i % 2) + "cdefgh"[i % 6]).join(" "), pre: "a" }),
  count: (I) => {
    const N = trieBuild(lxTokens(I.text));
    let look = lxTokens(I.text).reduce((a, w) => a + w.length, 0), c = 0;
    for (const ch of I.pre) {
      look++;
      const k = N[c].kids.find((x) => N[x].ch === ch);
      if (k == null) break;
      c = k;
    }
    return { look };
  }
});

// src/js/26c-7-heaps.js
import { esc as esc7 } from "lr-shell";
function hqDown(h, start, pos, lt) {
  const item = h[pos];
  while (pos > start) {
    const pp = pos - 1 >> 1, par = h[pp];
    if (lt(item, par)) {
      h[pos] = par;
      pos = pp;
      continue;
    }
    break;
  }
  h[pos] = item;
}
function hqUp(h, pos, lt) {
  const end = h.length, start = pos, item = h[pos];
  let c = 2 * pos + 1;
  while (c < end) {
    const r = c + 1;
    if (r < end && !lt(h[c], h[r])) c = r;
    h[pos] = h[c];
    pos = c;
    c = 2 * pos + 1;
  }
  h[pos] = item;
  hqDown(h, start, pos, lt);
}
var hqPush = (h, x, lt) => {
  h.push(x);
  hqDown(h, 0, h.length - 1, lt);
};
var hqPop = (h, lt) => {
  const last = h.pop();
  if (h.length) {
    const r = h[0];
    h[0] = last;
    hqUp(h, 0, lt);
    return r;
  }
  return last;
};
var hqReplace = (h, x, lt) => {
  const r = h[0];
  h[0] = x;
  hqUp(h, 0, lt);
  return r;
};
var hqLt = (a, b) => {
  for (let i = 0; i < a.k.length; i++) {
    if (a.k[i] < b.k[i]) return true;
    if (a.k[i] > b.k[i]) return false;
  }
  return false;
};
function hpParts(items, o = {}) {
  const n = items.length, D = n ? Math.floor(Math.log2(n)) + 1 : 1, GAP = o.gap || 62, DY = 80, X0 = (o.x0 || 0) + 34, Y0 = 46;
  const Wi = Math.max(1, 2 ** (D - 1)) * GAP, nodes = [], links = [], p = o.p || "h";
  const pos = (i) => {
    const d = Math.floor(Math.log2(i + 1)), first = 2 ** d - 1, slots = 2 ** d;
    return [X0 + Wi * (i - first + 0.5) / slots, Y0 + d * DY];
  };
  items.forEach((it, i) => {
    const [x, y] = pos(i);
    nodes.push({ id: p + i, k: (o.kp || "hp") + it.id, x, y, t: it.t != null ? it.t : it.v, kind: "box", w: o.w || 46, h: 46, cls: "tn " + ((o.cls || {})[i] || ""), flags: (o.flags || {})[i] || [], sub: (o.sub || {})[i], top: i === 0 && o.topName ? o.topName : "" });
  });
  for (let i = 1; i < n; i++) links.push({ a: p + (i - 1 >> 1), b: p + i, cls: (o.lcls || {})[i] || "" });
  return { nodes, links, W: Math.max(o.minW || 150, Wi + 68), H: Y0 + (D - 1) * DY + 48, X0 };
}
function hpScene(items, o = {}) {
  if (!items.length) return `<p class="lx-note">${esc7(o.empty || "the heap is empty")}</p>`;
  const P = hpParts(items, o);
  return lxScene(P.nodes, P.links, { w: P.W, h: P.H, label: o.label || "Heap as a tree", key: o.key });
}
var hpList = (items, o = {}) => alCells(items.map((it) => it.t != null ? it.t : it.v), { cls: o.cls || {}, ptr: o.ptr || {}, keys: items.map((it) => (o.kp || "ha") + it.id), label: o.label || "The heap, as a list" });
var hpBoth = (items, o = {}) => `${hpScene(items, o)}${items.length ? hpList(items, { cls: Object.fromEntries(Object.entries(o.cls || {}).map(([k, c]) => [k, c.replace("done", "found").replace("hit", "found")])), ptr: o.aptr }) : ""}`;
var hpKids = (i, n) => [2 * i + 1, 2 * i + 2].filter((c) => c < n);
var hpOk = (a) => {
  for (let i = 0; i < a.length; i++) for (const c of hpKids(i, a.length)) if (a[c] < a[i]) return false;
  return true;
};
var hpHeapify = (a) => {
  a = [...a];
  const n = a.length;
  for (let i = (n >> 1) - 1; i >= 0; i--) {
    let j = i;
    for (; ; ) {
      let s = j;
      for (const c of hpKids(j, n)) if (a[c] < a[s]) s = c;
      if (s === j) break;
      [a[j], a[s]] = [a[s], a[j]];
      j = s;
    }
  }
  return a;
};
var HP_IN = (def, label) => ({ k: "nums", label: label || "Values", type: "ints", def, min: 1, max: 12, lo: 0, hi: 99 });
alDef({
  id: "min-heap",
  group: "Heaps",
  title: "Is this list a min heap?",
  blurb: "A min heap is a list read as a tree, where every parent is at most as big as its children. So the smallest value is always at the front.",
  time: "O(n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Only the first n / 2 positions have children, and each child is compared with its parent once: at most n − 1 comparisons, O(n). It stops at the first parent that is bigger than a child.",
  inputs: [HP_IN("1, 3, 2, 7, 4, 5, 8")],
  rand: () => {
    const a = alRint(6 + Math.floor(Math.random() * 5), 1, 60);
    return { nums: (Math.random() < 0.55 ? hpHeapify(a) : a).join(", ") };
  },
  src: `
def is_min_heap(a):
    for i in range(len(a) // 2):   #@loop
        for c in (2 * i + 1, 2 * i + 2):
            if c < len(a) and a[c] < a[i]:   #@cmp
                return False       #@bad
    return True                    #@ok

print(is_min_heap([1, 3, 2, 7, 4, 5, 8]))   #@call`,
  call: (I) => `print(is_min_heap(${pyList(I.nums)}))`,
  java: `
public class Main {
    static boolean isMinHeap(int[] a) {
        for (int i = 0; i < a.length / 2; i++) {      //@loop
            for (int c : new int[]{2 * i + 1, 2 * i + 2}) {
                if (c < a.length && a[c] < a[i]) {    //@cmp
                    return false;                     //@bad
                }
            }
        }
        return true;                                  //@ok
    }

    public static void main(String[] args) {
        System.out.println(isMinHeap(new int[]{1, 3, 2, 7, 4, 5, 8}) ? "True" : "False");   //@call
    }
}`,
  jcall: (I) => `System.out.println(isMinHeap(${jArr(I.nums)}) ? "True" : "False");`,
  pseudo: `
function is_min_heap(a)
    for each position i that has children    #@loop
        for each child c of i (2i + 1 and 2i + 2)
            if a[c] < a[i]                    #@cmp
                return false                  #@bad
    return true                               #@ok

print is_min_heap(nums)                       #@call`,
  trace(I, T) {
    const a = I.nums.map((v, i) => ({ v, id: i })), n = a.length, ok = [];
    let par = null, kid = null, bad = false;
    const V = (x = {}) => Object.assign({ a, par, kid, ok: [...ok], bad }, x);
    const vars = () => ({ i: par == null ? "—" : par, c: kid == null ? "—" : kid });
    let res = "True";
    outer: for (let i = 0; i < n >> 1; i++) {
      par = i;
      kid = null;
      T.s("loop", `Position ${i} holds ${a[i].v}. Its children sit at positions ${2 * i + 1} and ${2 * i + 2}${2 * i + 2 >= n ? " (only the first exists)" : ""}.`, vars(), V());
      for (const c of [2 * i + 1, 2 * i + 2]) {
        kid = c;
        if (c >= n) {
          T.s("cmp", `There is no position ${c}: nothing to check.`, vars(), V({ kid: null }));
          continue;
        }
        T.op("cmp");
        if (a[c].v < a[i].v) {
          bad = true;
          T.s("cmp", `Child ${a[c].v} is smaller than its parent ${a[i].v}. That breaks the rule.`, vars(), V());
          T.s("bad", "So this list is not a min heap.", vars(), V());
          res = "False";
          break outer;
        }
        ok.push(c);
        T.s("cmp", `Child ${a[c].v} ≥ parent ${a[i].v}: fine.`, vars(), V());
      }
    }
    if (res === "True") {
      par = null;
      kid = null;
      T.s("ok", "Every parent is at most as big as its children: this is a min heap, and its smallest value is at the front.", vars(), V());
    }
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const cls = {}, lcls = {};
    s.ok.forEach((c) => {
      lcls[c] = "good";
      cls[c] = "done";
    });
    if (s.par != null) cls[s.par] = "cur";
    if (s.kid != null) {
      cls[s.kid] = s.bad ? "gone" : "val";
      lcls[s.kid] = s.bad ? "gone" : "on";
    }
    const aptr = {};
    if (s.par != null) aptr[s.par] = ["i"];
    if (s.kid != null) aptr[s.kid] = ["c"];
    return `<div class="lx-wrap">${hpBoth(s.a, { cls, lcls, aptr, label: "The list drawn as a tree", key: [["good", "parent ≤ child, checked"], ["cur", "parent being checked"]] })}</div>`;
  },
  gen: (n) => ({ nums: dsRange(n) }),
  count: (I) => {
    const a = I.nums, n = a.length;
    let c = 0;
    for (let i = 0; i < n >> 1; i++) for (const k of [2 * i + 1, 2 * i + 2]) {
      if (k >= n) continue;
      c++;
      if (a[k] < a[i]) return { cmp: c };
    }
    return c ? { cmp: c } : {};
  }
});
alDef({
  id: "heap-push",
  group: "Heaps",
  title: "Heap insertion (sift up)",
  blurb: "A new value goes into the first free spot at the bottom, then swaps with its parent while it is smaller. It rises at most to the top.",
  time: "O(log n) per insert",
  space: "O(n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "A heap of n values is about log₂ n levels tall, and a new value climbs at most one level per comparison: O(log n) per insert, O(n log n) for n inserts. Values that arrive in rising order never climb at all.",
  inputs: [HP_IN("5, 3, 8, 1, 9, 2, 6")],
  rand: () => ({ nums: alRint(6 + Math.floor(Math.random() * 4), 1, 60).join(", ") }),
  src: `
def push(heap, val):
    heap.append(val)               #@add
    i = len(heap) - 1
    while i > 0:                   #@loop
        parent = (i - 1) // 2
        if heap[parent] <= heap[i]:    #@cmp
            break
        heap[parent], heap[i] = heap[i], heap[parent]   #@swap
        i = parent

heap = []                          #@call
for v in [5, 3, 8, 1, 9, 2, 6]:
    push(heap, v)
print(heap)`,
  call: (I) => `heap = []
for v in ${pyList(I.nums)}:
    push(heap, v)
print(heap)`,
  java: `
import java.util.*;

public class Main {
    static void push(List<Integer> heap, int val) {
        heap.add(val);                                //@add
        int i = heap.size() - 1;
        while (i > 0) {                               //@loop
            int parent = (i - 1) / 2;
            if (heap.get(parent) <= heap.get(i)) break;   //@cmp
            Collections.swap(heap, parent, i);        //@swap
            i = parent;
        }
    }

    public static void main(String[] args) {
        List<Integer> heap = new ArrayList<>(); for (int v : new int[]{5, 3, 8, 1, 9, 2, 6}) push(heap, v); System.out.println(heap);   //@call
    }
}`,
  jcall: (I) => `List<Integer> heap = new ArrayList<>(); for (int v : ${jArr(I.nums)}) push(heap, v); System.out.println(heap);`,
  pseudo: `
function push(heap, val)
    put val in the first free spot at the end     #@add
    while val is not at the top                   #@loop
        if its parent ≤ val: stop                 #@cmp
        swap val with its parent                  #@swap

push every value, then print the heap             #@call`,
  trace(I, T) {
    const h = [];
    let at = null, par = null, fresh = null, fly = null, k = -1;
    const V = (x = {}) => Object.assign({ h: h.map((z) => Object.assign({}, z)), at, par, fresh, fly, nums: I.nums, k }, x);
    const vars = () => ({ heap: pyList(h.map((z) => z.v)), i: at == null ? "—" : at });
    I.nums.forEach((v, q) => {
      k = q;
      h.push({ v, id: q });
      at = h.length - 1;
      par = null;
      fresh = q;
      fly = [{ from: "in" + q, to: "hp" + q, text: String(v) }];
      T.s("add", `${v} takes the first free spot at the bottom, position ${at}.`, vars(), V());
      fly = null;
      fresh = null;
      for (; ; ) {
        if (at === 0) {
          T.s("loop", `${v} has reached the top.`, vars(), V());
          break;
        }
        T.s("loop", `${v} is at position ${at}; its parent is at position ${at - 1 >> 1}.`, vars(), V());
        par = at - 1 >> 1;
        T.op("cmp");
        if (h[par].v <= h[at].v) {
          T.s("cmp", `Parent ${h[par].v} ≤ ${v}: the rule holds, ${v} stays here.`, vars(), V());
          par = null;
          break;
        }
        T.s("cmp", `Parent ${h[par].v} > ${v}: they are in the wrong order.`, vars(), V());
        [h[par], h[at]] = [h[at], h[par]];
        T.op("swap");
        at = par;
        par = null;
        T.s("swap", `Swap: ${v} moves up to position ${at}.`, vars(), V());
      }
      at = null;
    });
    k = I.nums.length;
    const res = pyList(h.map((z) => z.v));
    T.s("call", `print shows <b>${res}</b>: the smallest value, ${h[0].v}, is at the front. The rest is only partly sorted.`, vars(), V());
    return res;
  },
  view(s) {
    const cls = {}, lcls = {}, aptr = {};
    if (s.at != null) {
      cls[s.at] = "cur";
      aptr[s.at] = ["i"];
    }
    if (s.par != null) {
      cls[s.par] = "val";
      lcls[s.at] = "on";
    }
    const left = s.nums.map((v, q) => ({ v, q })).filter((o) => o.q > s.k);
    const queue = `<p class="lx-out"><span class="lx-oh">still to insert</span>${left.length ? left.map((o) => `<b data-k="in${o.q}">${o.v}</b>`).join("") : "<em>none</em>"}</p>`;
    return `<div class="lx-wrap">${queue}${hpScene(s.h, { cls, lcls, topName: "smallest", label: "Min heap as a tree" })}${s.h.length ? hpList(s.h, { cls: Object.fromEntries(Object.entries(cls).map(([k, c]) => [k, c === "val" ? "from" : c])), ptr: aptr }) : ""}${scFly(s.fly)}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "worst" ? dsRange(n).map((i) => n - i) : kind === "best" ? dsRange(n) : alRint(n, 0, 999) }),
  count: (I) => {
    const h = [];
    let cmp = 0, swap = 0;
    I.nums.forEach((v) => {
      h.push(v);
      let i = h.length - 1;
      while (i > 0) {
        const p = i - 1 >> 1;
        cmp++;
        if (h[p] <= h[i]) break;
        [h[p], h[i]] = [h[i], h[p]];
        swap++;
        i = p;
      }
    });
    const r = {};
    if (cmp) r.cmp = cmp;
    if (swap) r.swap = swap;
    return r;
  }
});
function hpSiftTrace(T, h, i, V, vars, st) {
  for (; ; ) {
    st.at = i;
    st.small = i;
    st.kids = hpKids(i, h.length);
    T.s("sift", st.kids.length ? `${h[i].v} at position ${i}: compare it with its children ${st.kids.map((c) => h[c].v).join(" and ")}.` : `${h[i].v} at position ${i} has no children.`, vars(), V());
    for (const c of [2 * i + 1, 2 * i + 2]) {
      if (c >= h.length) {
        T.s("cmp", `There is no position ${c}.`, vars(), V());
        continue;
      }
      T.op("cmp");
      const was = st.small;
      if (h[c].v < h[st.small].v) st.small = c;
      T.s("cmp", st.small === c ? `${h[c].v} is smaller than ${h[was].v}: the smallest so far.` : `${h[c].v} is not smaller than ${h[was].v}.`, vars(), V());
    }
    if (st.small === i) {
      T.s("stop", `${h[i].v} is not bigger than its children: it has found its place.`, vars(), V());
      st.at = null;
      st.small = null;
      st.kids = null;
      return;
    }
    const s = st.small;
    [h[i], h[s]] = [h[s], h[i]];
    T.op("swap");
    st.at = s;
    st.small = null;
    T.s("swap", `Swap: ${h[s].v} sinks to position ${s}, ${h[i].v} rises to position ${i}.`, vars(), V());
    i = s;
  }
}
var hpSiftCount = (a, i, c) => {
  for (; ; ) {
    let s = i;
    for (const k of [2 * i + 1, 2 * i + 2]) {
      if (k >= a.length) continue;
      c.cmp++;
      if (a[k] < a[s]) s = k;
    }
    if (s === i) return;
    [a[i], a[s]] = [a[s], a[i]];
    c.swap++;
    i = s;
  }
};
var HP_PY_SIFT = (fn, arr) => `def ${fn}(${arr}, i):
    while True:
        small = i                  #@sift
        for c in (2 * i + 1, 2 * i + 2):
            if c < len(${arr}) and ${arr}[c] < ${arr}[small]:   #@cmp
                small = c
        if small == i:             #@stop
            return
        ${arr}[i], ${arr}[small] = ${arr}[small], ${arr}[i]   #@swap
        i = small`;
var HP_J_SIFT = `    static void siftDown(List<Integer> a, int i) {
        while (true) {
            int small = i;                            //@sift
            for (int c : new int[]{2 * i + 1, 2 * i + 2}) {
                if (c < a.size() && a.get(c) < a.get(small)) small = c;   //@cmp
            }
            if (small == i) return;                   //@stop
            Collections.swap(a, i, small);            //@swap
            i = small;
        }
    }`;
var HP_P_SIFT = `function sift_down(a, i)
    repeat
        small ← i                            #@sift
        for each child c of i: if a[c] < a[small], small ← c    #@cmp
        if small = i: stop                   #@stop
        swap a[i] and a[small], i ← small    #@swap`;
alDef({
  id: "heap-pop",
  group: "Heaps",
  title: "Heap deletion (pop the smallest)",
  blurb: "The smallest value is at the top. Take it, put the last value in its place, and let that value sink down, swapping with its smaller child, until the heap rule holds again.",
  time: "O(log n) per pop",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "The moved value sinks at most log₂ n levels, with up to two comparisons per level: O(log n) per pop. Popping all n values gives them back in sorted order in O(n log n).",
  inputs: [HP_IN("1, 3, 2, 7, 4, 5, 8", "A min heap (as a list)")],
  check: (I) => hpOk(I.nums) ? "" : "Values: give a min heap: every value at position i must be at most the values at 2i + 1 and 2i + 2 (a sorted list always works).",
  rand: () => ({ nums: hpHeapify(alRint(5 + Math.floor(Math.random() * 5), 1, 60)).join(", ") }),
  src: `
${HP_PY_SIFT("sift_down", "heap")}

def pop(heap):
    top = heap[0]                  #@top
    last = heap.pop()
    if heap:
        heap[0] = last             #@move
        sift_down(heap, 0)
    return top                     #@ret

heap = [1, 3, 2, 7, 4, 5, 8]       #@call
out = []
while heap:
    out.append(pop(heap))
print(out)`,
  call: (I) => `heap = ${pyList(I.nums)}
out = []
while heap:
    out.append(pop(heap))
print(out)`,
  java: `
import java.util.*;

public class Main {
${HP_J_SIFT}

    static int pop(List<Integer> heap) {
        int top = heap.get(0);                        //@top
        int last = heap.remove(heap.size() - 1);
        if (!heap.isEmpty()) {
            heap.set(0, last);                        //@move
            siftDown(heap, 0);
        }
        return top;                                   //@ret
    }

    public static void main(String[] args) {
        List<Integer> heap = new ArrayList<>(List.of(1, 3, 2, 7, 4, 5, 8)); List<Integer> out = new ArrayList<>(); while (!heap.isEmpty()) out.add(pop(heap)); System.out.println(out);   //@call
    }
}`,
  jcall: (I) => `List<Integer> heap = new ArrayList<>(List.of(${I.nums.join(", ")})); List<Integer> out = new ArrayList<>(); while (!heap.isEmpty()) out.add(pop(heap)); System.out.println(out);`,
  pseudo: `
${HP_P_SIFT}

function pop(heap)
    top ← heap[0]                            #@top
    remove the last value; if any are left:
        put it at the top, sift_down(heap, 0)     #@move
    return top                               #@ret

pop until empty, printing each value          #@call`,
  trace(I, T) {
    const h = I.nums.map((v, i) => ({ v, id: i })), out = [], st = {};
    let fly = null, topId = null;
    const V = (x = {}) => Object.assign({ h: h.map((z) => Object.assign({}, z)), out: out.map((z) => Object.assign({}, z)), at: st.at, small: st.small, kids: st.kids, fly, topId }, x);
    const vars = () => ({ heap: pyList(h.map((z) => z.v)), out: pyList(out.map((z) => z.v)) });
    while (h.length) {
      const top = h[0];
      topId = top.id;
      st.at = 0;
      st.small = null;
      st.kids = null;
      T.s("top", `The smallest value is always at the top: ${top.v}. Take it.`, vars(), V());
      const last = h.pop();
      if (h.length) {
        h[0] = last;
        topId = null;
        out.push(top);
        T.s("move", `${top.v} leaves for the output. The last value, ${last.v}, jumps into the hole at the top. It is probably too big for there, so it must sink.`, vars(), V());
        fly = null;
        hpSiftTrace(T, h, 0, V, vars, st);
      } else {
        out.push(top);
        topId = null;
      }
      st.at = null;
      T.s("ret", `Hand back ${top.v}.`, vars(), V({ fresh: true }));
    }
    const res = pyList(out.map((z) => z.v));
    T.s("call", `print shows <b>${res}</b>: popping a min heap again and again gives the values smallest first.`, vars(), V());
    return res;
  },
  view(s) {
    const cls = {}, lcls = {}, aptr = {};
    if (s.topId != null) cls[0] = "hit";
    else if (s.at != null) {
      cls[s.at] = "cur";
      aptr[s.at] = ["i"];
      (s.kids || []).forEach((c) => {
        lcls[c] = "on";
        if (c === s.small) cls[c] = "val";
      });
    }
    return `<div class="lx-wrap">${hpBoth(s.h, { cls, lcls, aptr, topName: "smallest", label: "Min heap as a tree" })}${lxOut("Popped", s.out.map((z) => z.v), { fresh: s.fresh, keys: s.out.map((z) => "hp" + z.id) })}</div>`;
  },
  gen: (n) => ({ nums: dsRange(n) }),
  count: (I) => {
    const a = [...I.nums], c = { cmp: 0, swap: 0 };
    while (a.length) {
      const last = a.pop();
      if (a.length) {
        a[0] = last;
        hpSiftCount(a, 0, c);
      }
    }
    const r = {};
    if (c.cmp) r.cmp = c.cmp;
    if (c.swap) r.swap = c.swap;
    return r;
  }
});
alDef({
  id: "heapify",
  group: "Heaps",
  title: "Heapify: build a heap in O(n)",
  blurb: "Turn any list into a min heap in place. Leaves are already tiny heaps, so start at the last parent and sink each parent into the heap below it, working back to the root.",
  time: "O(n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Half the values are leaves and never move. A quarter can sink 1 level, an eighth 2 levels, and so on: n/4 · 1 + n/8 · 2 + n/16 · 3 + … adds up to less than n swaps. So building is O(n), cheaper than n separate inserts (O(n log n)).",
  inputs: [HP_IN("9, 5, 7, 1, 8, 2, 6, 3")],
  rand: () => ({ nums: alRint(6 + Math.floor(Math.random() * 5), 1, 60).join(", ") }),
  src: `
${HP_PY_SIFT("sift_down", "a")}

def heapify(a):
    for i in range(len(a) // 2 - 1, -1, -1):   #@loop
        sift_down(a, i)
    return a                       #@ret

print(heapify([9, 5, 7, 1, 8, 2, 6, 3]))   #@call`,
  call: (I) => `print(heapify(${pyList(I.nums)}))`,
  java: `
import java.util.*;

public class Main {
${HP_J_SIFT}

    static List<Integer> heapify(List<Integer> a) {
        for (int i = a.size() / 2 - 1; i >= 0; i--) {  //@loop
            siftDown(a, i);
        }
        return a;                                     //@ret
    }

    public static void main(String[] args) {
        System.out.println(heapify(new ArrayList<>(List.of(9, 5, 7, 1, 8, 2, 6, 3))));   //@call
    }
}`,
  jcall: (I) => `System.out.println(heapify(new ArrayList<>(List.of(${I.nums.join(", ")}))));`,
  pseudo: `
${HP_P_SIFT}

function heapify(a)
    for i ← last parent down to 0: sift_down(a, i)    #@loop
    return a                                 #@ret

print heapify(nums)                          #@call`,
  trace(I, T) {
    const h = I.nums.map((v, i) => ({ v, id: i })), n = h.length, st = {};
    let fixed = n >> 1, cur = null;
    const V = (x = {}) => Object.assign({ h: h.map((z) => Object.assign({}, z)), at: st.at, small: st.small, kids: st.kids, fixed, cur, n }, x);
    const vars = () => ({ a: pyList(h.map((z) => z.v)), i: cur == null ? "—" : cur });
    if (n < 2) T.s("loop", "A single value is already a heap.", vars(), V());
    for (let i = (n >> 1) - 1; i >= 0; i--) {
      cur = i;
      st.at = null;
      T.s("loop", `Positions ${i + 1} to ${n - 1} are already small heaps${i + 1 >= n >> 1 ? " (they are leaves: no children)" : ""}. Now fix the one rooted at position ${i}, holding ${h[i].v}.`, vars(), V());
      hpSiftTrace(T, h, i, V, vars, st);
      fixed = i;
    }
    cur = null;
    fixed = 0;
    const res = pyList(h.map((z) => z.v));
    T.s("ret", "Every parent has been fixed, from the bottom up: the whole list is a min heap.", vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const cls = {}, lcls = {}, aptr = {};
    for (let i = s.fixed; i < s.n; i++) if (i > (s.cur == null ? -1 : s.cur)) cls[i] = "done";
    if (s.cur != null) {
      cls[s.cur] = "seen";
    }
    if (s.at != null) {
      cls[s.at] = "cur";
      aptr[s.at] = ["i"];
      (s.kids || []).forEach((c) => {
        lcls[c] = "on";
        if (c === s.small && c !== s.at) cls[c] = "val";
      });
    }
    return `<div class="lx-wrap">${hpBoth(s.h, { cls, lcls, aptr, label: "The list drawn as a tree", key: [["box", "already a small heap"], ["cur", "value sinking"]] })}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "worst" ? dsRange(n).map((i) => n - i) : kind === "best" ? dsRange(n) : alRint(n, 0, 999) }),
  count: (I) => {
    const a = [...I.nums], c = { cmp: 0, swap: 0 };
    for (let i = (a.length >> 1) - 1; i >= 0; i--) hpSiftCount(a, i, c);
    const r = {};
    if (c.cmp) r.cmp = c.cmp;
    if (c.swap) r.swap = c.swap;
    return r;
  }
});
var HP_RE = /^\s*(?:(?:\d{1,2}|-)\s+)*(?:\d{1,2}|-)\s*$/;
var hpOpsCheck = (I) => {
  const t = lxTokens(I.ops);
  let n = 0;
  if (t.length > 14) return "Operations: at most 14, so every step stays readable.";
  for (const x of t) {
    if (x === "-") {
      if (!n) return "Operations: a - comes when the heap is empty. Add a value first.";
      n--;
    } else n++;
  }
  return "";
};
var hpOpsRand = () => {
  const t = [];
  let n = 0;
  const k = 8 + Math.floor(Math.random() * 4);
  for (let i = 0; i < k; i++) {
    if (n > 1 && Math.random() < 0.35) {
      t.push("-");
      n--;
    } else {
      t.push(String(1 + Math.floor(Math.random() * 98)));
      n++;
    }
  }
  return t.join(" ");
};
var hpOpsGen = (n) => {
  const t = [];
  for (let i = 0; i < n; i++) t.push(i % 3 === 2 ? "-" : String(i * 37 % 97 + 1));
  return { ops: t.join(" ") };
};
var hpTape = (t, i) => alCells(t, { cls: Object.fromEntries(t.map((_, k) => [k, k < i ? "seen" : k === i ? "cur" : ""])), ptr: i >= 0 && i < t.length ? { [i]: ["op"] } : {}, label: "Operations", small: 1 });
alDef({
  id: "max-heap-ops",
  group: "Heaps",
  title: "Max heap: push and pop",
  blurb: "The same rule turned round: every parent is at least as big as its children, so the largest value waits at the top. A push bubbles up; a pop sinks the last value down.",
  time: "O(log n) per operation",
  space: "O(n)",
  ops: "Swaps",
  opk: "swap",
  cost: "Both a push and a pop walk one path between the top and the bottom: at most log₂ n swaps, O(log n). Looking at the largest value is O(1): it is always at position 0.",
  inputs: [{ k: "ops", label: "Operations (a number pushes it, - pops the largest)", type: "str", def: "5 1 8 3 - 9 2 - -", max: 44, re: HP_RE, reMsg: "use numbers 0 to 99 and -, separated by spaces" }],
  check: hpOpsCheck,
  rand: () => ({ ops: hpOpsRand() }),
  src: `
def push(h, v):
    h.append(v)                    #@add
    i = len(h) - 1
    while i > 0 and h[(i - 1) // 2] < h[i]:   #@up
        h[(i - 1) // 2], h[i] = h[i], h[(i - 1) // 2]   #@swapup
        i = (i - 1) // 2

def pop(h):
    top = h[0]                     #@top
    h[0] = h[-1]
    h.pop()
    i = 0
    while True:
        big = i                    #@down
        for c in (2 * i + 1, 2 * i + 2):
            if c < len(h) and h[c] > h[big]:
                big = c
        if big == i:
            return top             #@ret
        h[i], h[big] = h[big], h[i]   #@swapdn
        i = big

h = []                             #@call
out = []
for op in [5, 1, 8, 3, "-", 9, 2, "-", "-"]:
    if op == "-":
        out.append(pop(h))
    else:
        push(h, op)
print(out, h)`,
  call: (I) => `h = []
out = []
for op in [${lxTokens(I.ops).map((x) => x === "-" ? '"-"' : x).join(", ")}]:
    if op == "-":
        out.append(pop(h))
    else:
        push(h, op)
print(out, h)`,
  java: `
import java.util.*;

public class Main {
    static void push(List<Integer> h, int v) {
        h.add(v);                                     //@add
        int i = h.size() - 1;
        while (i > 0 && h.get((i - 1) / 2) < h.get(i)) {   //@up
            Collections.swap(h, (i - 1) / 2, i);      //@swapup
            i = (i - 1) / 2;
        }
    }

    static int pop(List<Integer> h) {
        int top = h.get(0);                           //@top
        h.set(0, h.get(h.size() - 1));
        h.remove(h.size() - 1);
        int i = 0;
        while (true) {
            int big = i;                              //@down
            for (int c : new int[]{2 * i + 1, 2 * i + 2}) {
                if (c < h.size() && h.get(c) > h.get(big)) big = c;
            }
            if (big == i) return top;                 //@ret
            Collections.swap(h, i, big);              //@swapdn
            i = big;
        }
    }

    public static void main(String[] args) {
        List<Integer> h = new ArrayList<>(); List<Integer> out = new ArrayList<>(); for (String op : new String[]{"5", "1", "8", "3", "-", "9", "2", "-", "-"}) { if (op.equals("-")) out.add(pop(h)); else push(h, Integer.parseInt(op)); } System.out.println(out + " " + h);   //@call
    }
}`,
  jcall: (I) => `List<Integer> h = new ArrayList<>(); List<Integer> out = new ArrayList<>(); for (String op : new String[]{${lxTokens(I.ops).map((x) => `"${x}"`).join(", ")}}) { if (op.equals("-")) out.add(pop(h)); else push(h, Integer.parseInt(op)); } System.out.println(out + " " + h);`,
  pseudo: `
function push(h, v)
    put v at the end                         #@add
    while v's parent is smaller than v       #@up
        swap v with its parent               #@swapup

function pop(h)
    top ← h[0]; move the last value to the top    #@top
    repeat
        big ← the larger of this value and its children    #@down
        if big is this value: return top     #@ret
        swap this value with big             #@swapdn

run every operation, print the popped values and the heap    #@call`,
  trace(I, T) {
    const ops = lxTokens(I.ops), h = [], out = [];
    let at = null, big = null, k = -1, fresh = null, fly = null;
    const V = (x = {}) => Object.assign({ ops, k, h: h.map((z) => Object.assign({}, z)), out: out.map((z) => Object.assign({}, z)), at, big, fresh, fly }, x);
    const vars = () => ({ h: pyList(h.map((z) => z.v)), out: pyList(out.map((z) => z.v)) });
    ops.forEach((op, q) => {
      k = q;
      at = null;
      big = null;
      if (op !== "-") {
        const v = +op;
        h.push({ v, id: q });
        at = h.length - 1;
        fresh = q;
        T.s("add", `Push ${v}: it takes the first free spot at the bottom.`, vars(), V());
        fresh = null;
        for (; ; ) {
          const up = at > 0 && h[at - 1 >> 1].v < h[at].v;
          T.s("up", at === 0 ? `${v} is at the top.` : up ? `Its parent ${h[at - 1 >> 1].v} is smaller than ${v}: a max heap wants the bigger one on top.` : `Its parent ${h[at - 1 >> 1].v} is at least ${v}: ${v} stays.`, vars(), V());
          if (!up) break;
          const p = at - 1 >> 1;
          [h[p], h[at]] = [h[at], h[p]];
          T.op("swap");
          at = p;
          T.s("swapup", `Swap: ${v} rises to position ${at}.`, vars(), V());
        }
      } else {
        const top = h[0];
        at = 0;
        T.s("top", `Pop: the largest value, ${top.v}, is at the top. The last value moves up to fill the hole.`, vars(), V({ hit: true }));
        out.push(top);
        const last = h.pop();
        if (h.length) h[0] = last;
        fly = [{ from: "hp" + top.id, to: "o" + top.id, text: String(top.v) }];
        for (; ; ) {
          big = at;
          for (const c of hpKids(at, h.length)) if (h[c].v > h[big].v) big = c;
          T.s("down", !h.length ? "The heap is now empty." : big === at ? `${h[at].v} is at least as big as its children.` : `The bigger child is ${h[big].v}, bigger than ${h[at].v}.`, vars(), V());
          fly = null;
          if (big === at) {
            big = null;
            T.s("ret", `Hand back ${top.v}.`, vars(), V({ fresh2: true }));
            break;
          }
          [h[at], h[big]] = [h[big], h[at]];
          T.op("swap");
          at = big;
          big = null;
          T.s("swapdn", `Swap: ${h[at].v} sinks to position ${at}.`, vars(), V());
        }
      }
    });
    k = ops.length;
    at = null;
    const res = `${pyList(out.map((z) => z.v))} ${pyList(h.map((z) => z.v))}`;
    T.s("call", `print shows <b>${res}</b>: the popped values (each the largest at the time) and what is left in the heap.`, vars(), V());
    return res;
  },
  view(s) {
    const cls = {}, aptr = {};
    if (s.hit) cls[0] = "hit";
    else if (s.at != null && s.at < s.h.length) {
      cls[s.at] = "cur";
      aptr[s.at] = ["i"];
    }
    if (s.big != null && s.big !== s.at) cls[s.big] = "val";
    return `<div class="lx-wrap">${hpTape(s.ops, s.k)}${hpScene(s.h, { cls, topName: "largest", label: "Max heap as a tree" })}${s.h.length ? hpList(s.h, { cls: Object.fromEntries(Object.entries(cls).map(([k, c]) => [k, c === "val" ? "from" : c === "hit" ? "found" : c])), ptr: aptr }) : ""}${lxOut("Popped", s.out.map((z) => z.v), { fresh: s.fresh2, keys: s.out.map((z) => "o" + z.id) })}${scFly(s.fly)}</div>`;
  },
  gen: hpOpsGen,
  count: (I) => {
    const h = [];
    let swap = 0;
    lxTokens(I.ops).forEach((op) => {
      if (op !== "-") {
        h.push(+op);
        let i = h.length - 1;
        while (i > 0 && h[i - 1 >> 1] < h[i]) {
          [h[i - 1 >> 1], h[i]] = [h[i], h[i - 1 >> 1]];
          swap++;
          i = i - 1 >> 1;
        }
      } else {
        h[0] = h[h.length - 1];
        h.pop();
        let i = 0;
        for (; ; ) {
          let b = i;
          for (const c of hpKids(i, h.length)) if (h[c] > h[b]) b = c;
          if (b === i) break;
          [h[i], h[b]] = [h[b], h[i]];
          swap++;
          i = b;
        }
      }
    });
    return swap ? { swap } : {};
  }
});
var PQ_NAMES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
alDef({
  id: "pq-tasks",
  group: "Heaps",
  title: "Priority queue: who is seen next",
  blurb: "Patients arrive with an urgency (1 is most urgent). The next one seen is always the most urgent, and among equals, whoever came first. heapq keeps them in a heap of (urgency, arrival, name).",
  time: "O(log n) per push or pop",
  space: "O(n)",
  ops: "Pops",
  opk: "pop",
  cost: "heappush and heappop each walk one path of the heap: O(log n). Keeping a sorted list instead would cost O(n) per arrival to find the place and shift the rest.",
  inputs: [{ k: "ops", label: "Events (a number = a patient with that urgency, - = see the next one)", type: "str", def: "3 1 - 2 1 3 - - -", max: 44, re: HP_RE, reMsg: "use numbers 0 to 99 and -, separated by spaces" }],
  check: (I) => {
    const e = hpOpsCheck(I);
    if (e) return e.replace("the heap is empty", "nobody is waiting");
    return lxTokens(I.ops).filter((x) => x !== "-").length > 26 ? "Events: at most 26 patients (A to Z)." : "";
  },
  rand: () => ({ ops: hpOpsRand().split(" ").map((x) => x === "-" ? x : String(1 + +x % 4)).join(" ") }),
  src: `
import heapq

def triage(events):
    pq = []                        #@init
    served = []
    arrived = 0
    for e in events:
        if e == "-":               #@ev
            urgency, _, name = heapq.heappop(pq)   #@pop
            served.append(name)
        else:
            name = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[arrived]
            heapq.heappush(pq, (e, arrived, name))   #@push
            arrived += 1
    return served                  #@ret

print(triage([3, 1, "-", 2, 1, 3, "-", "-", "-"]))   #@call`,
  call: (I) => `print(triage([${lxTokens(I.ops).map((x) => x === "-" ? '"-"' : x).join(", ")}]))`,
  java: `
import java.util.*;

public class Main {
    ${jStrList}

    static List<String> triage(String[] events) {
        PriorityQueue<Object[]> pq = new PriorityQueue<>((a, b) -> (int) a[0] != (int) b[0] ? (int) a[0] - (int) b[0] : (int) a[1] - (int) b[1]);   //@init
        List<String> served = new ArrayList<>();
        int arrived = 0;
        for (String e : events) {
            if (e.equals("-")) {                      //@ev
                Object[] p = pq.poll();               //@pop
                served.add((String) p[2]);
            } else {
                String name = String.valueOf("ABCDEFGHIJKLMNOPQRSTUVWXYZ".charAt(arrived));
                pq.add(new Object[]{Integer.parseInt(e), arrived, name});   //@push
                arrived++;
            }
        }
        return served;                                //@ret
    }

    public static void main(String[] args) {
        System.out.println(show(triage(new String[]{"3", "1", "-", "2", "1", "3", "-", "-", "-"})));   //@call
    }
}`,
  jcall: (I) => `System.out.println(show(triage(new String[]{${lxTokens(I.ops).map((x) => `"${x}"`).join(", ")}})));`,
  pseudo: `
function triage(events)
    pq ← empty priority queue                 #@init
    for each event
        if it is "see the next one"          #@ev
            take the smallest (urgency, arrival) out of pq    #@pop
        else
            add (urgency, arrival number, name) to pq         #@push
    return the names in the order seen       #@ret

print triage(events)                         #@call`,
  trace(I, T) {
    const ev = lxTokens(I.ops), pq = [], served = [];
    let k = -1, arrived = 0, fly = null, fresh = null, hit = null;
    const V = (x = {}) => Object.assign({ ev, k, pq: pq.map((z) => ({ v: z.v, t: z.t, id: z.id })), served: served.map((z) => Object.assign({}, z)), fly, fresh, hit }, x);
    const vars = () => ({ pq: "[" + pq.map((z) => `(${z.k[0]}, ${z.k[1]}, '${z.name}')`).join(", ") + "]", served: pyStrList(served.map((z) => z.name)) });
    T.s("init", "The waiting room is empty. Lower urgency numbers are seen first.", vars(), V());
    ev.forEach((e, q) => {
      k = q;
      fly = null;
      fresh = null;
      hit = null;
      T.s("ev", e === "-" ? "A doctor is free: see the next patient." : `A patient arrives with urgency ${e}.`, vars(), V());
      if (e === "-") {
        hit = pq[0].id;
        T.s("ev", `The front of the heap is always the most urgent: ${pq[0].name} (urgency ${pq[0].k[0]}${pq.some((z) => z !== pq[0] && z.k[0] === pq[0].k[0]) ? ", and arrived before the others with the same urgency" : ""}).`, vars(), V());
        const p = hqPop(pq, hqLt);
        T.op("pop");
        served.push({ name: p.name, id: p.id });
        hit = null;
        fly = [{ from: "hp" + p.id, to: "o" + p.id, text: p.name }];
        T.s("pop", `${p.name} is seen. heappop moved the last patient to the front and let them sink, so the next most urgent is at the front again.`, vars(), V({ fresh2: true }));
      } else {
        const name = PQ_NAMES[arrived], it = { k: [+e, arrived], name, id: "p" + arrived, v: `${name}${e}`, t: `${name}·${e}` };
        hqPush(pq, it, hqLt);
        T.op("push");
        fresh = it.id;
        arrived++;
        fly = [{ from: "e" + q, to: "hp" + it.id, text: it.t }];
        T.s("push", `${name} joins with urgency ${e}. heappush adds them at the bottom and lets them rise past anyone less urgent.`, vars(), V());
      }
    });
    k = ev.length;
    const res = pyStrList(served.map((z) => z.name));
    T.s("ret", "Every free doctor took the most urgent patient waiting at that moment.", vars(), V());
    T.s("call", `print shows <b>${esc7(res)}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const cls = {};
    s.pq.forEach((z, i) => {
      if (z.id === s.hit) cls[i] = "hit";
      if (z.id === s.fresh) cls[i] = "new";
    });
    const tape = `<div class="al-cells" style="--n:${s.ev.length}">${s.ev.map((e, q) => `<div class="al-cell${q < s.k ? " seen" : q === s.k ? " cur" : ""}" data-k="e${q}"><span class="al-v" style="font-size:12px">${e === "-" ? "see" : esc7(e)}</span><span class="al-i"></span><span class="al-p">${q === s.k ? "<i>now</i>" : ""}</span></div>`).join("")}</div>`;
    return `<div class="lx-wrap">${tape}${hpScene(s.pq, { cls, w: 54, topName: "next", empty: "nobody is waiting", label: "Waiting patients as a heap (name·urgency)" })}${lxOut("Seen, in order", s.served.map((z) => z.name), { fresh: s.fresh2, keys: s.served.map((z) => "o" + z.id) })}${scFly(s.fly)}</div>`;
  },
  gen: hpOpsGen,
  count: (I) => {
    const t = lxTokens(I.ops), pops = t.filter((x) => x === "-").length, push = t.length - pops;
    const r = {};
    if (push) r.push = push;
    if (pops) r.pop = pops;
    return r;
  }
});
alDef({
  id: "top-k",
  group: "Heaps",
  title: "Top K largest with a small heap",
  blurb: "Keep only the k largest values seen so far, in a min heap. Its top is the weakest of them: a new value gets in only if it beats that top.",
  time: "O(n log k)",
  space: "O(k)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Each of the n values is either pushed (while the heap is not full) or compared with the top once, and maybe swapped in: every heap change costs log₂ k. Total O(n log k), with only k values kept. Sorting everything would be O(n log n) and keep all n.",
  inputs: [HP_IN("4, 1, 7, 3, 8, 5, 9, 2, 6"), { k: "k", label: "k", type: "int", def: 3, lo: 1, hi: 6 }],
  check: (I) => I.k > I.nums.length ? `k: at most ${I.nums.length}, the number of values.` : "",
  rand: () => ({ nums: alRint(8 + Math.floor(Math.random() * 4), 1, 60).join(", "), k: 2 + Math.floor(Math.random() * 3) }),
  src: `
import heapq

def top_k(nums, k):
    heap = []                      #@init
    for x in nums:
        if len(heap) < k:          #@check
            heapq.heappush(heap, x)    #@push
        elif x > heap[0]:          #@cmp
            heapq.heapreplace(heap, x)   #@swap
    return sorted(heap, reverse=True)   #@ret

print(top_k([4, 1, 7, 3, 8, 5, 9, 2, 6], 3))   #@call`,
  call: (I) => `print(top_k(${pyList(I.nums)}, ${I.k}))`,
  java: `
import java.util.*;

public class Main {
    static List<Integer> topK(int[] nums, int k) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();   //@init
        for (int x : nums) {
            if (heap.size() < k) {                    //@check
                heap.add(x);                          //@push
            } else if (x > heap.peek()) {             //@cmp
                heap.poll(); heap.add(x);             //@swap
            }
        }
        List<Integer> out = new ArrayList<>(heap);
        out.sort(Collections.reverseOrder());
        return out;                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(topK(new int[]{4, 1, 7, 3, 8, 5, 9, 2, 6}, 3));   //@call
    }
}`,
  jcall: (I) => `System.out.println(topK(${jArr(I.nums)}, ${I.k}));`,
  pseudo: `
function top_k(nums, k)
    heap ← empty min heap                    #@init
    for each x in nums
        if the heap holds fewer than k       #@check
            push x                           #@push
        else if x > the heap's smallest      #@cmp
            replace the smallest with x      #@swap
    return the heap, largest first           #@ret

print top_k(nums, k)                         #@call`,
  trace(I, T) {
    const h = [], lt = (a, b) => a.v < b.v;
    let at = null, fly = null, fresh = null, out = null, beat = null;
    const V = (x = {}) => Object.assign({ nums: I.nums, k: I.k, at, h: h.map((z) => Object.assign({}, z)), fly, fresh, out, beat }, x);
    const vars = () => ({ x: at == null ? "—" : I.nums[at], heap: pyList(h.map((z) => z.v)) });
    T.s("init", `Keep the ${I.k} largest so far in a min heap: its top is the smallest of them, the one to beat.`, vars(), V());
    I.nums.forEach((x, q) => {
      at = q;
      fly = null;
      fresh = null;
      beat = null;
      T.s("check", h.length < I.k ? `${x}: the heap has room (${h.length} of ${I.k}).` : `${x}: the heap is full.`, vars(), V());
      if (h.length < I.k) {
        hqPush(h, { v: x, id: q }, lt);
        T.op("push");
        fresh = q;
        fly = [{ from: "n" + q, to: "hp" + q, text: String(x) }];
        T.s("push", `Push ${x}. The smallest of the kept values rises to the top.`, vars(), V());
        return;
      }
      T.op("cmp");
      beat = x > h[0].v;
      T.s("cmp", beat ? `${x} beats the weakest kept value, ${h[0].v}.` : `${x} does not beat ${h[0].v}, the weakest kept value: skip it.`, vars(), V());
      if (beat) {
        const gone = h[0].v;
        hqReplace(h, { v: x, id: q }, lt);
        T.op("push");
        fresh = q;
        fly = [{ from: "n" + q, to: "hp" + q, text: String(x) }];
        T.s("swap", `${gone} is dropped; ${x} takes its place and sinks to where it belongs.`, vars(), V());
      }
    });
    at = null;
    beat = null;
    fresh = null;
    out = [...h].sort((a, b) => b.v - a.v);
    const res = pyList(out.map((z) => z.v));
    T.s("ret", `Sort the ${h.length} kept values, largest first.`, vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const ccls = {}, cptr = {};
    s.nums.forEach((_, q) => {
      if (s.at == null || q < s.at) ccls[q] = s.h.some((z) => z.id === q) ? "found" : "dim";
    });
    if (s.at != null) {
      ccls[s.at] = "cur";
      cptr[s.at] = ["x"];
    }
    const cls = {};
    s.h.forEach((z, i) => {
      if (z.id === s.fresh) cls[i] = "new";
    });
    if (s.beat === false && s.h.length) cls[0] = "val";
    const row = `<div class="al-cells" style="--n:${s.nums.length}">${s.nums.map((v, q) => {
      return `<div class="al-cell ${ccls[q] || ""}" data-k="n${q}"><span class="al-v">${v}</span><span class="al-i">${q}</span><span class="al-p">${(cptr[q] || []).map((p) => `<i>${p}</i>`).join("")}</span></div>`;
    }).join("")}</div>`;
    return `<div class="lx-wrap">${row}${hpScene(s.h, { cls, topName: "to beat", label: `Min heap of the ${s.k} largest so far` })}${s.out ? lxOut("Answer", s.out.map((z) => z.v), { fresh: true }) : ""}${scFly(s.fly)}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "worst" ? dsRange(n) : kind === "best" ? dsRange(n).map((i) => n - i) : alRint(n, 0, 999), k: Math.max(1, Math.min(n, 5)) }),
  count: (I) => {
    const h = [];
    let cmp = 0, push = 0;
    I.nums.forEach((x) => {
      if (h.length < I.k) {
        h.push(x);
        h.sort((a, b) => a - b);
        push++;
        return;
      }
      cmp++;
      if (x > h[0]) {
        h[0] = x;
        h.sort((a, b) => a - b);
        push++;
      }
    });
    const r = {};
    if (cmp) r.cmp = cmp;
    if (push) r.push = push;
    return r;
  }
});
var KM_RE = /^\s*\d{1,2}(\s*,\s*\d{1,2}){0,4}(\s*\|\s*\d{1,2}(\s*,\s*\d{1,2}){0,4}){1,3}\s*$/;
var kmLists = (s) => String(s).split("|").map((p) => p.split(",").map((x) => +x.trim()));
alDef({
  id: "k-merge",
  group: "Heaps",
  title: "Merge K sorted lists",
  blurb: "Put the front value of every list in a small heap. Take the smallest out, and replace it with the next value from the same list. The heap never holds more than one value per list.",
  time: "O(N log k)",
  space: "O(k)",
  ops: "Pops",
  opk: "pop",
  cost: "Each of the N values in all lists is pushed once and popped once, and the heap holds at most k entries (one per list): O(N log k). Merging the lists two at a time instead re-copies values again and again.",
  inputs: [{ k: "lists", label: "Sorted lists (commas inside a list, | between lists)", type: "str", def: "1, 4, 7 | 2, 5, 8 | 3, 6, 9", max: 80, re: KM_RE, reMsg: "use 2 to 4 lists of up to 5 numbers (0 to 99), like 1, 4 | 2, 3" }],
  check: (I) => kmLists(I.lists).every((l) => l.every((v, j) => !j || l[j - 1] <= v)) ? "" : "Lists: each list must be in order, smallest first.",
  rand: () => {
    const k = 2 + Math.floor(Math.random() * 3);
    return { lists: dsRange(k).map(() => alSortedUniq(2 + Math.floor(Math.random() * 3), 1, 60).join(", ")).join(" | ") };
  },
  src: `
import heapq

def merge(lists):
    heap = []                      #@init
    for i, lst in enumerate(lists):
        heapq.heappush(heap, (lst[0], i, 0))   #@seed
    out = []
    while heap:                    #@loop
        val, i, j = heapq.heappop(heap)   #@pop
        out.append(val)
        if j + 1 < len(lists[i]):  #@next
            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))   #@push
    return out                     #@ret

print(merge([[1, 4, 7], [2, 5, 8], [3, 6, 9]]))   #@call`,
  call: (I) => `print(merge([${kmLists(I.lists).map(pyList).join(", ")}]))`,
  java: `
import java.util.*;

public class Main {
    static List<Integer> merge(int[][] lists) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);   //@init
        for (int i = 0; i < lists.length; i++) {
            heap.add(new int[]{lists[i][0], i, 0});   //@seed
        }
        List<Integer> out = new ArrayList<>();
        while (!heap.isEmpty()) {                     //@loop
            int[] t = heap.poll();                    //@pop
            out.add(t[0]);
            int i = t[1], j = t[2];
            if (j + 1 < lists[i].length) {            //@next
                heap.add(new int[]{lists[i][j + 1], i, j + 1});   //@push
            }
        }
        return out;                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(merge(new int[][]{{1, 4, 7}, {2, 5, 8}, {3, 6, 9}}));   //@call
    }
}`,
  jcall: (I) => `System.out.println(merge(new int[][]{${kmLists(I.lists).map((l) => "{" + l.join(", ") + "}").join(", ")}}));`,
  pseudo: `
function merge(lists)
    heap ← empty min heap                    #@init
    push (first value, list number, 0) for every list    #@seed
    while the heap is not empty              #@loop
        take the smallest (val, i, j) out, add val to out    #@pop
        if list i has a value after j        #@next
            push that next value             #@push
    return out                               #@ret

print merge(lists)                           #@call`,
  trace(I, T) {
    const L = kmLists(I.lists), heap = [], out = [], taken = L.map(() => 0), lt = hqLt;
    let cur = null, fly = null;
    const V = (x = {}) => Object.assign({ L, taken: [...taken], heap: heap.map((z) => ({ v: z.k[0], id: z.id })), out: out.map((z) => Object.assign({}, z)), cur, fly }, x);
    const vars = () => ({ heap: "[" + heap.map((z) => `(${z.k.join(", ")})`).join(", ") + "]", out: pyList(out.map((z) => z.v)) });
    T.s("init", `${L.length} sorted lists. The smallest value overall must be one of their front values.`, vars(), V());
    L.forEach((l, i) => {
      hqPush(heap, { k: [l[0], i, 0], id: `m${i}_0` }, lt);
      taken[i] = 1;
      T.op("push");
      fly = [{ from: `m${i}_0`, to: `hp m${i}_0`.replace(" ", ""), text: String(l[0]) }];
      T.s("seed", `List ${i}'s front value, ${l[0]}, goes into the heap.`, vars(), V());
      fly = null;
    });
    while (heap.length) {
      T.s("loop", `The heap holds ${heap.length} value${heap.length > 1 ? "s" : ""}, at most one from each list.`, vars(), V());
      const t = hqPop(heap, lt);
      T.op("pop");
      const [val, i, j] = t.k;
      out.push({ v: val, id: t.id });
      cur = i;
      fly = [{ from: "hp" + t.id, to: "o" + t.id, text: String(val) }];
      T.s("pop", `The smallest is ${val}, from list ${i}. It goes to the output.`, vars(), V({ fresh: true }));
      fly = null;
      T.s("next", j + 1 < L[i].length ? `List ${i} has more: its next value is ${L[i][j + 1]}.` : `List ${i} is used up.`, vars(), V());
      if (j + 1 < L[i].length) {
        hqPush(heap, { k: [L[i][j + 1], i, j + 1], id: `m${i}_${j + 1}` }, lt);
        taken[i] = j + 2;
        T.op("push");
        fly = [{ from: `m${i}_${j + 1}`, to: `hpm${i}_${j + 1}`, text: String(L[i][j + 1]) }];
        T.s("push", `${L[i][j + 1]} replaces it in the heap.`, vars(), V());
        fly = null;
      }
      cur = null;
    }
    const res = pyList(out.map((z) => z.v));
    T.s("ret", "The heap is empty: every value has been taken, smallest first.", vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const rows = s.L.map((l, i) => {
      const rest = l.map((v, j) => ({ v, j })).filter((o) => o.j >= s.taken[i]);
      return `<p class="lx-out"><span class="lx-oh">list ${i}</span>${rest.length ? rest.map((o) => `<b data-k="m${i}_${o.j}">${o.v}</b>`).join("") : "<em>used up</em>"}</p>`;
    }).join("");
    return `<div class="lx-wrap">${rows}${hpScene(s.heap, { topName: "smallest", label: "Min heap: one front value per list", empty: "the heap is empty" })}${lxOut("Merged", s.out.map((z) => z.v), { fresh: s.fresh, keys: s.out.map((z) => "o" + z.id) })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => {
    const k = Math.max(2, Math.min(8, Math.round(Math.sqrt(n)))), L = dsRange(k).map(() => []);
    for (let x = 0; x < n; x++) L[x % k].push(x);
    return { lists: L.map((l) => l.join(", ")).join(" | ") };
  },
  count: (I) => {
    const N = kmLists(I.lists).reduce((a, l) => a + l.length, 0);
    return { push: N, pop: N };
  }
});
alDef({
  id: "running-median",
  group: "Heaps",
  title: "Running median with two heaps",
  blurb: "Split the numbers seen so far into a low half and a high half. The low half is a max heap, the high half a min heap, so the middle values sit on their two tops.",
  time: "O(log n) per number",
  space: "O(n)",
  ops: "Pushes",
  opk: "push",
  cost: "Each new number causes at most three pushes and two pops, each O(log n). Reading the median is O(1): it is one or two tops. Sorting all numbers after every arrival would be O(n log n) each time.",
  inputs: [HP_IN("5, 15, 1, 3, 8, 7, 9", "Numbers, arriving one by one")],
  rand: () => ({ nums: alRint(6 + Math.floor(Math.random() * 4), 1, 60).join(", ") }),
  src: `
import heapq

def medians(nums):
    low, high = [], []             #@init
    out = []
    for x in nums:
        heapq.heappush(low, -x)    #@add
        heapq.heappush(high, -heapq.heappop(low))   #@move
        if len(high) > len(low):   #@fix
            heapq.heappush(low, -heapq.heappop(high))   #@back
        if len(low) > len(high):   #@mid
            out.append(float(-low[0]))
        else:
            out.append((-low[0] + high[0]) / 2)
    return out                     #@ret

print(medians([5, 15, 1, 3, 8, 7, 9]))   #@call`,
  call: (I) => `print(medians(${pyList(I.nums)}))`,
  java: `
import java.util.*;

public class Main {
    static List<Double> medians(int[] nums) {
        PriorityQueue<Integer> low = new PriorityQueue<>(Collections.reverseOrder());   //@init
        PriorityQueue<Integer> high = new PriorityQueue<>();
        List<Double> out = new ArrayList<>();
        for (int x : nums) {
            low.add(x);                               //@add
            high.add(low.poll());                     //@move
            if (high.size() > low.size()) {           //@fix
                low.add(high.poll());                 //@back
            }
            if (low.size() > high.size()) {           //@mid
                out.add((double) low.peek());
            } else {
                out.add((low.peek() + high.peek()) / 2.0);
            }
        }
        return out;                                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(medians(new int[]{5, 15, 1, 3, 8, 7, 9}));   //@call
    }
}`,
  jcall: (I) => `System.out.println(medians(${jArr(I.nums)}));`,
  pseudo: `
function medians(nums)
    low ← max heap, high ← min heap          #@init
    for each x
        add x to low                         #@add
        move low's largest to high           #@move
        if high is bigger than low           #@fix
            move high's smallest back to low #@back
        median ← low's top, or the average of both tops    #@mid
    return the medians                       #@ret

print medians(nums)                          #@call`,
  trace(I, T) {
    const low = [], high = [], out = [], lt = (a, b) => a.k < b.k;
    let fly = null, at = null;
    const show = (h, neg) => h.map((z) => ({ v: neg ? -z.k : z.k, id: z.id }));
    const V = (x = {}) => Object.assign({ nums: I.nums, at, low: show(low, true), high: show(high, false), out: [...out], fly }, x);
    const fmt = (v) => Number.isInteger(v) ? v.toFixed(1) : String(v);
    const vars = () => ({ low: pyList(low.map((z) => -z.k)), high: pyList(high.map((z) => z.k)) });
    T.s("init", "Two empty heaps. low will hold the smaller half (largest on top); high the bigger half (smallest on top).", vars(), V());
    I.nums.forEach((x, q) => {
      at = q;
      hqPush(low, { k: -x, id: "x" + q }, lt);
      T.op("push");
      fly = [{ from: "n" + q, to: "hpx" + q, text: String(x) }];
      T.s("add", `${x} arrives and goes into the low half first.`, vars(), V());
      const m = hqPop(low, lt);
      hqPush(high, { k: -m.k, id: m.id }, lt);
      T.op("push");
      fly = [{ from: "hp" + m.id, to: "hp" + m.id, text: String(-m.k) }];
      T.s("move", `The largest of the low half, ${-m.k}, moves over to the high half. Now everything in low is ≤ everything in high.`, vars(), V());
      fly = null;
      T.s("fix", high.length > low.length ? `high now has more (${high.length} vs ${low.length}).` : `The halves are balanced (${low.length} and ${high.length}).`, vars(), V());
      if (high.length > low.length) {
        const b = hqPop(high, lt);
        hqPush(low, { k: -b.k, id: b.id }, lt);
        T.op("push");
        T.s("back", `Its smallest, ${b.k}, moves back to low, so low is never smaller than high.`, vars(), V());
      }
      const med = low.length > high.length ? -low[0].k : (-low[0].k + high[0].k) / 2;
      out.push(med);
      T.s("mid", low.length > high.length ? `An odd count (${q + 1}): the median is low's top, ${-low[0].k}.` : `An even count (${q + 1}): the median is the average of the two tops, (${-low[0].k} + ${high[0].k}) / 2 = ${fmt(med)}.`, vars(), V({ fresh: true }));
    });
    at = null;
    const res = "[" + out.map(fmt).join(", ") + "]";
    T.s("ret", "After every arrival the median was read straight off the tops.", vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const A = hpParts(s.low, { p: "l", topName: "largest of low" }), B = hpParts(s.high, { p: "r", x0: Math.max(A.W, 150) + 30, topName: "smallest of high" });
    const W = Math.max(A.W, 150) + 30 + B.W, H = Math.max(A.H, B.H, 120);
    const under = `<text class="lx-dl" x="${Math.max(A.W, 150) / 2 + 60}" y="${H - 8}">low half (max heap)</text><text class="lx-dl" x="${Math.max(A.W, 150) + 30 + B.W / 2 + 60}" y="${H - 8}">high half (min heap)</text>`;
    const row = `<div class="al-cells" style="--n:${s.nums.length}">${s.nums.map((v, q) => `<div class="al-cell ${s.at == null || q < s.at ? "seen" : q === s.at ? "cur" : ""}" data-k="n${q}"><span class="al-v">${v}</span><span class="al-i">${q}</span><span class="al-p">${q === s.at ? "<i>x</i>" : ""}</span></div>`).join("")}</div>`;
    const fmt = (v) => Number.isInteger(v) ? v.toFixed(1) : String(v);
    return `<div class="lx-wrap">${row}${lxScene([...A.nodes, ...B.nodes], [...A.links, ...B.links], { w: W, h: H + 10, under, label: "Two heaps: the low half and the high half" })}${lxOut("Median after each number", s.out.map(fmt), { fresh: s.fresh })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ nums: alRint(n, 0, 999) }),
  count: (I) => {
    const n = I.nums.length;
    let lo = 0, hi = 0, push = 0;
    for (let q = 0; q < n; q++) {
      push += 2;
      hi++;
      if (hi > lo) {
        push++;
        hi--;
        lo++;
      }
    }
    return { push };
  }
});

// src/js/26c-8-graphs.js
import { esc as esc8 } from "lr-shell";
function gxNames(edges, extra) {
  const ns = [];
  (extra || []).forEach((x) => {
    if (!ns.includes(x)) ns.push(x);
  });
  edges.forEach((e) => {
    if (!ns.includes(e[0])) ns.push(e[0]);
    if (!ns.includes(e[1])) ns.push(e[1]);
  });
  return ns;
}
function gxAdj(names, edges, directed) {
  const g = {};
  names.forEach((n) => g[n] = []);
  edges.forEach((e) => {
    g[e[0]].push(e.length > 2 ? [e[1], e[2]] : e[1]);
    if (!directed) g[e[1]].push(e.length > 2 ? [e[0], e[2]] : e[0]);
  });
  return g;
}
function gxPos(names) {
  const k = Math.max(1, names.length), R = Math.max(96, k * 27), c = R + 52, at = {};
  names.forEach((n, i) => {
    const a = -Math.PI / 2 + 2 * Math.PI * i / k;
    at[n] = [c + R * Math.cos(a), c - 4 + R * Math.sin(a)];
  });
  return { W: 2 * c, H: 2 * c - 6, at };
}
function gxScene(names, edges, o = {}) {
  const P = gxPos(names), ek = (a, b) => (o.ecls || {})[a + "|" + b] || !o.directed && (o.ecls || {})[b + "|" + a] || "";
  const nodes = names.map((n) => ({ id: "g" + n, k: "g" + n, x: P.at[n][0], y: P.at[n][1], t: n, kind: "box", w: 44, h: 44, cls: "tn " + ((o.cls || {})[n] || ""), sub: (o.sub || {})[n], flags: (o.flags || {})[n] || [] }));
  const has = {};
  edges.forEach((e) => has[e[0] + "|" + e[1]] = 1);
  const links = edges.map((e) => ({ a: "g" + e[0], b: "g" + e[1], cls: (o.directed ? "" : "u ") + ek(e[0], e[1]), label: e.length > 2 ? String(e[2]) : "", bend: o.directed && has[e[1] + "|" + e[0]] ? 16 : 0 }));
  return lxScene(nodes, links, { w: P.W, h: P.H, label: o.label || "Graph", key: o.key, scale: o.scale || 0.9 });
}
var gxPyE = (es) => "[" + es.map((e) => `("${e[0]}", "${e[1]}"${e.length > 2 ? ", " + e[2] : ""})`).join(", ") + "]";
var gxJE = (es) => "new String[][]{" + es.map((e) => `{"${e[0]}", "${e[1]}"${e.length > 2 ? `, "${e[2]}"` : ""}}`).join(", ") + "}";
var gxSL = (a) => pyStrList(a);
var gxRand = (n, m) => {
  const ns = "ABCDEFGH".slice(0, n).split(""), es = [];
  const key = (a, b) => a < b ? a + b : b + a, seen = /* @__PURE__ */ new Set();
  for (let i = 1; i < n; i++) {
    const a = ns[Math.floor(Math.random() * i)];
    es.push([a, ns[i]]);
    seen.add(key(a, ns[i]));
  }
  let guard = 0;
  while (es.length < m && guard++ < 99) {
    const a = ns[Math.floor(Math.random() * n)], b = ns[Math.floor(Math.random() * n)];
    if (a !== b && !seen.has(key(a, b))) {
      seen.add(key(a, b));
      es.push([a, b]);
    }
  }
  return dsShuffle(es);
};
var gxStr = (es) => es.map((e) => e[0] + "-" + e[1] + (e.length > 2 ? ":" + e[2] : "")).join(", ");
var GX_E = (def) => ({ k: "edges", label: "Edges", type: "edges", def, min: 1, max: 12 });
var gxNoDup = (I) => {
  const s = /* @__PURE__ */ new Set();
  for (const [a, b] of I.edges) {
    const k = a < b ? a + "|" + b : b + "|" + a;
    if (s.has(k)) return `Edges: ${a}-${b} is listed twice.`;
    s.add(k);
  }
  return "";
};
var GX_WRE = /^\s*[A-H]-[A-H]:-?\d{1,2}(\s*,\s*[A-H]-[A-H]:-?\d{1,2}){0,11}\s*$/;
var gxW = (s) => String(s).split(",").map((p) => {
  const m = p.trim().match(/^([A-H])-([A-H]):(-?\d+)$/);
  return [m[1], m[2], +m[3]];
});
var GX_WIN = (def, neg) => ({ k: "edges", label: "Edges with weights (A-B:4)", type: "str", def, max: 140, re: GX_WRE, reMsg: `write each edge like A-B:4, using the letters A to H${neg ? "" : " and weights from 0 to 99"}` });
var gxWCheck = (I, neg) => {
  const es = gxW(I.edges), s = /* @__PURE__ */ new Set();
  for (const [a, b, w] of es) {
    if (a === b) return `Edges: ${a}-${b} joins a node to itself.`;
    if (!neg && w < 0) return "Edges: this algorithm needs weights of 0 or more.";
    const k = a < b ? a + b : b + a;
    if (s.has(k)) return `Edges: ${a}-${b} is listed twice.`;
    s.add(k);
  }
  return "";
};
var gxWRand = (n, m, lo, hi) => gxStr(gxRand(n, m).map((e) => [e[0], e[1], lo + Math.floor(Math.random() * (hi - lo + 1))]));
var gxOrd = (a) => [...a].sort((x, y) => x < y ? -1 : x > y ? 1 : 0);
var GX_PY_BUILD = `graph = {}
for a, b in edges:
    graph.setdefault(a, []).append(b)
    graph.setdefault(b, []).append(a)`;
var GX_J_BUILD = `    static Map<String, List<String>> build(String[][] edges) {
        Map<String, List<String>> g = new LinkedHashMap<>();
        for (String[] e : edges) {
            g.computeIfAbsent(e[0], k -> new ArrayList<>()).add(e[1]);
            g.computeIfAbsent(e[1], k -> new ArrayList<>()).add(e[0]);
        }
        return g;
    }`;
var GX_J_SHOW = `static String show(List<String> a) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < a.size(); i++) sb.append(i > 0 ? ", " : "").append("'").append(a.get(i)).append("'"); return sb.append("]").toString(); }`;
alDef({
  id: "edge-scan",
  group: "Graphs",
  title: "Edge list: is there a road from a to b?",
  blurb: "The simplest way to store a graph is a list of its edges. Asking whether two nodes are joined means reading the list until you find that pair.",
  time: "O(E) per question",
  space: "O(E)",
  ops: "Edge checks",
  opk: "edge",
  cost: "Each question may read all E edges: O(E). An adjacency list answers it in O(degree) and a matrix in O(1), at the price of building them first.",
  inputs: [GX_E("A-B, A-C, B-D, C-D, C-E, D-F, E-F"), { k: "a", label: "From", type: "name", def: "C" }, { k: "b", label: "To", type: "name", def: "F" }],
  check: (I) => gxNoDup(I) || (!gxNames(I.edges).includes(I.a) || !gxNames(I.edges).includes(I.b) ? "From and To must be nodes in the graph." : ""),
  rand: () => {
    const es = gxRand(6, 8), ns = gxNames(es);
    return { edges: gxStr(es), a: ns[0], b: ns[1 + Math.floor(Math.random() * (ns.length - 1))] };
  },
  src: `
def has_edge(edges, a, b):
    for x, y in edges:             #@scan
        if (x, y) == (a, b) or (x, y) == (b, a):   #@cmp
            return True            #@hit
    return False                   #@miss

edges = [("A", "B"), ("A", "C"), ("B", "D"), ("C", "D"), ("C", "E"), ("D", "F"), ("E", "F")]   #@call
print(has_edge(edges, "C", "F"))`,
  call: (I) => `edges = ${gxPyE(I.edges)}
print(has_edge(edges, "${I.a}", "${I.b}"))`,
  java: `
public class Main {
    static boolean hasEdge(String[][] edges, String a, String b) {
        for (String[] e : edges) {                    //@scan
            if ((e[0].equals(a) && e[1].equals(b)) || (e[0].equals(b) && e[1].equals(a))) {   //@cmp
                return true;                          //@hit
            }
        }
        return false;                                 //@miss
    }

    public static void main(String[] args) {
        String[][] edges = new String[][]{{"A", "B"}, {"A", "C"}, {"B", "D"}, {"C", "D"}, {"C", "E"}, {"D", "F"}, {"E", "F"}}; System.out.println(hasEdge(edges, "C", "F") ? "True" : "False");   //@call
    }
}`,
  jcall: (I) => `String[][] edges = ${gxJE(I.edges)}; System.out.println(hasEdge(edges, "${I.a}", "${I.b}") ? "True" : "False");`,
  pseudo: `
function has_edge(edges, a, b)
    for each edge (x, y) in the list         #@scan
        if it joins a and b, either way round     #@cmp
            return true                      #@hit
    return false                             #@miss

print has_edge(edges, a, b)                  #@call`,
  trace(I, T) {
    const es = I.edges;
    let at = -1, hit = false;
    const V = (x = {}) => Object.assign({ es, a: I.a, b: I.b, at, hit }, x);
    const vars = () => ({ edge: at < 0 || at >= es.length ? "—" : `("${es[at][0]}", "${es[at][1]}")` });
    let res = "False";
    for (let i = 0; i < es.length; i++) {
      at = i;
      T.s("scan", `Edge ${i}: ${es[i][0]}–${es[i][1]}.`, vars(), V());
      T.op("edge");
      hit = es[i][0] === I.a && es[i][1] === I.b || es[i][0] === I.b && es[i][1] === I.a;
      T.s("cmp", hit ? `It joins ${I.a} and ${I.b}.` : `It does not join ${I.a} and ${I.b}.`, vars(), V());
      if (hit) {
        T.s("hit", `Found after reading ${i + 1} of ${es.length} edges.`, vars(), V());
        res = "True";
        break;
      }
    }
    if (!hit) {
      at = es.length;
      T.s("miss", `All ${es.length} edges read: ${I.a} and ${I.b} are not joined directly.`, vars(), V());
    }
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const names = gxNames(s.es), ecls = {}, cls = { [s.a]: "val", [s.b]: "val" };
    s.es.forEach((e, i) => {
      if (i < s.at) ecls[e[0] + "|" + e[1]] = "dim";
      if (i === s.at) ecls[e[0] + "|" + e[1]] = s.hit ? "good" : "on";
    });
    const ccls = {}, ptr = {};
    s.es.forEach((_, i) => {
      if (i < s.at) ccls[i] = "seen";
    });
    if (s.at >= 0 && s.at < s.es.length) {
      ccls[s.at] = s.hit ? "found" : "cur";
      ptr[s.at] = ["edge"];
    }
    return `<div class="lx-wrap"><p class="lx-note">is there an edge between <b>${s.a}</b> and <b>${s.b}</b>?</p>${gxScene(names, s.es, { cls, ecls, label: "Graph drawn from the edge list" })}${alCells(s.es.map((e) => e[0] + e[1]), { cls: ccls, ptr, label: "The edge list", small: 1 })}</div>`;
  },
  gen: (n) => {
    const es = dsRange(n).map((i) => ["v" + i, "v" + (i + 1)]);
    return { edges: es, a: "v0", b: "v" + n, n };
  },
  count: (I) => {
    let c = 0;
    for (const [x, y] of I.edges) {
      c++;
      if (x === I.a && y === I.b || x === I.b && y === I.a) break;
    }
    return { edge: c };
  }
});
alDef({
  id: "adj-list",
  group: "Graphs",
  title: "Build an adjacency list",
  blurb: "Give every node its own list of neighbours. Each edge is written twice, once in each end's list, so a node's neighbours are right there when you need them.",
  time: "O(V + E) to build",
  space: "O(V + E)",
  ops: "Writes",
  opk: "write",
  cost: "Each of the E edges is written into two lists: 2E writes. Reading one node's neighbours then costs only its degree, not the whole edge list. Memory: one list per node plus 2E entries.",
  inputs: [GX_E("A-B, A-C, B-D, C-D, C-E, D-F, E-F"), { k: "node", label: "Show the neighbours of", type: "name", def: "C" }],
  check: (I) => gxNoDup(I) || (gxNames(I.edges).includes(I.node) ? "" : `${I.node} is not in the graph.`),
  rand: () => {
    const es = gxRand(6, 8);
    return { edges: gxStr(es), node: gxNames(es)[Math.floor(Math.random() * 6)] };
  },
  src: `
def build(edges):
    graph = {}                     #@init
    for a, b in edges:
        graph.setdefault(a, []).append(b)   #@ab
        graph.setdefault(b, []).append(a)   #@ba
    return graph                   #@ret

edges = [("A", "B"), ("A", "C"), ("B", "D"), ("C", "D"), ("C", "E"), ("D", "F"), ("E", "F")]   #@call
graph = build(edges)
print(graph["C"])`,
  call: (I) => `edges = ${gxPyE(I.edges)}
graph = build(edges)
print(graph["${I.node}"])`,
  java: `
import java.util.*;

public class Main {
    ${GX_J_SHOW}

    static Map<String, List<String>> build(String[][] edges) {
        Map<String, List<String>> graph = new LinkedHashMap<>();   //@init
        for (String[] e : edges) {
            graph.computeIfAbsent(e[0], k -> new ArrayList<>()).add(e[1]);   //@ab
            graph.computeIfAbsent(e[1], k -> new ArrayList<>()).add(e[0]);   //@ba
        }
        return graph;                                 //@ret
    }

    public static void main(String[] args) {
        Map<String, List<String>> graph = build(new String[][]{{"A", "B"}, {"A", "C"}, {"B", "D"}, {"C", "D"}, {"C", "E"}, {"D", "F"}, {"E", "F"}}); System.out.println(show(graph.get("C")));   //@call
    }
}`,
  jcall: (I) => `Map<String, List<String>> graph = build(${gxJE(I.edges)}); System.out.println(show(graph.get("${I.node}")));`,
  pseudo: `
function build(edges)
    graph ← empty map                        #@init
    for each edge (a, b)
        add b to a's list                    #@ab
        add a to b's list                    #@ba
    return graph                             #@ret

print the neighbours of node                 #@call`,
  trace(I, T) {
    const es = I.edges, g = {}, order = [];
    let at = -1, fly = null, ask = false;
    const V = (x = {}) => Object.assign({ es, g: JSON.parse(JSON.stringify(g)), order: [...order], at, fly, node: I.node, ask }, x);
    const put = (a, b, k) => {
      if (!g[a]) {
        g[a] = [];
        order.push(a);
      }
      g[a].push({ n: b, k });
      T.op("write");
    };
    const vars = () => ({ edge: at < 0 || at >= es.length ? "—" : `("${es[at][0]}", "${es[at][1]}")` });
    T.s("init", "An empty map: node name → list of its neighbours.", vars(), V());
    es.forEach(([a, b], i) => {
      at = i;
      put(a, b, "L" + i + "a");
      fly = [{ from: "g" + b, to: "L" + i + "a", text: b }];
      T.s("ab", `Edge ${a}–${b}: write ${b} into ${a}'s list.`, vars(), V());
      put(b, a, "L" + i + "b");
      fly = [{ from: "g" + a, to: "L" + i + "b", text: a }];
      T.s("ba", `…and ${a} into ${b}'s list, because the edge goes both ways.`, vars(), V());
      fly = null;
    });
    at = es.length;
    ask = true;
    T.s("ret", `Every edge is in two lists. ${I.node}'s neighbours can now be read straight from its list.`, vars(), V());
    const res = gxSL(g[I.node].map((x) => x.n));
    T.s("call", `print shows <b>${esc8(res)}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const names = gxNames(s.es), ecls = {}, cls = {};
    s.es.forEach((e, i) => {
      if (i < s.at) ecls[e[0] + "|" + e[1]] = "good";
      if (i === s.at) ecls[e[0] + "|" + e[1]] = "on";
    });
    if (s.ask) cls[s.node] = "hit";
    const rows = s.order.map((n) => `<p class="lx-out${s.ask && n === s.node ? " on" : ""}"><span class="lx-oh">${esc8(n)} →</span>${s.g[n].map((x) => `<b data-k="${x.k}">${esc8(x.n)}</b>`).join("")}</p>`).join("");
    return `<div class="lx-wrap">${gxScene(names, s.es, { cls, ecls, label: "Graph" })}${rows || '<p class="lx-note">no lists yet</p>'}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ edges: dsRange(n).map((i) => ["v" + i, "v" + (i + 1)]), node: "v0", n }),
  count: (I) => ({ write: 2 * I.edges.length })
});
alDef({
  id: "adj-matrix",
  group: "Graphs",
  title: "Build an adjacency matrix",
  blurb: 'Number the nodes, then make a V × V grid of 0s. An edge between nodes i and j puts a 1 in row i, column j and in row j, column i. Any "are they joined?" question is one look.',
  time: "O(V² + E) to build, O(1) per question",
  space: "O(V²)",
  ops: "Writes",
  opk: "write",
  cost: "Making the grid writes V² zeros; each edge then writes two 1s. A question reads one cell: O(1). The grid needs V² cells even when there are few edges, so it suits small or dense graphs.",
  inputs: [GX_E("A-B, A-C, B-D, C-D, C-E, D-F, E-F"), { k: "a", label: "From", type: "name", def: "C" }, { k: "b", label: "To", type: "name", def: "F" }],
  check: (I) => gxNoDup(I) || (!gxNames(I.edges).includes(I.a) || !gxNames(I.edges).includes(I.b) ? "From and To must be nodes in the graph." : ""),
  rand: () => {
    const es = gxRand(6, 8), ns = gxNames(es);
    return { edges: gxStr(es), a: ns[0], b: ns[2] };
  },
  src: `
def build(names, edges):
    idx = {n: i for i, n in enumerate(names)}   #@init
    m = [[0] * len(names) for _ in names]
    for a, b in edges:
        m[idx[a]][idx[b]] = 1      #@ab
        m[idx[b]][idx[a]] = 1      #@ba
    return m, idx                  #@ret

names = ["A", "B", "C", "D", "E", "F"]   #@call
edges = [("A", "B"), ("A", "C"), ("B", "D"), ("C", "D"), ("C", "E"), ("D", "F"), ("E", "F")]
m, idx = build(names, edges)
print(m[idx["C"]][idx["F"]])`,
  call: (I) => `names = ${gxSL(gxNames(I.edges)).replace(/'/g, '"')}
edges = ${gxPyE(I.edges)}
m, idx = build(names, edges)
print(m[idx["${I.a}"]][idx["${I.b}"]])`,
  java: `
import java.util.*;

public class Main {
    static int[][] build(List<String> names, String[][] edges) {
        int[][] m = new int[names.size()][names.size()];   //@init
        for (String[] e : edges) {
            m[names.indexOf(e[0])][names.indexOf(e[1])] = 1;   //@ab
            m[names.indexOf(e[1])][names.indexOf(e[0])] = 1;   //@ba
        }
        return m;                                     //@ret
    }

    public static void main(String[] args) {
        List<String> names = List.of("A", "B", "C", "D", "E", "F"); int[][] m = build(names, new String[][]{{"A", "B"}, {"A", "C"}, {"B", "D"}, {"C", "D"}, {"C", "E"}, {"D", "F"}, {"E", "F"}}); System.out.println(m[names.indexOf("C")][names.indexOf("F")]);   //@call
    }
}`,
  jcall: (I) => `List<String> names = List.of(${gxNames(I.edges).map((n) => `"${n}"`).join(", ")}); int[][] m = build(names, ${gxJE(I.edges)}); System.out.println(m[names.indexOf("${I.a}")][names.indexOf("${I.b}")]);`,
  pseudo: `
function build(names, edges)
    number the nodes; m ← V × V grid of 0s   #@init
    for each edge (a, b)
        m[a][b] ← 1                          #@ab
        m[b][a] ← 1                          #@ba
    return m                                 #@ret

print m[a][b]                                #@call`,
  trace(I, T) {
    const ns = gxNames(I.edges), n = ns.length, m = ns.map(() => ns.map(() => 0)), es = I.edges;
    let at = -1, cell = null, ask = false;
    const V = (x = {}) => Object.assign({ ns, es, m: m.map((r2) => [...r2]), at, cell, ask, a: I.a, b: I.b }, x);
    const vars = () => ({ edge: at < 0 || at >= es.length ? "—" : `("${es[at][0]}", "${es[at][1]}")` });
    T.op("write", n * n);
    T.s("init", `Number the ${n} nodes ${ns.map((x, i) => x + "=" + i).join(", ")}, and fill a ${n} × ${n} grid with 0s: ${n * n} cells.`, vars(), V());
    es.forEach(([a, b], i) => {
      at = i;
      const p = ns.indexOf(a), q = ns.indexOf(b);
      m[p][q] = 1;
      T.op("write");
      cell = [p, q];
      T.s("ab", `Edge ${a}–${b}: row ${a}, column ${b} becomes 1.`, vars(), V());
      m[q][p] = 1;
      T.op("write");
      cell = [q, p];
      T.s("ba", `…and row ${b}, column ${a}: the grid is a mirror image across its diagonal.`, vars(), V());
    });
    at = es.length;
    cell = null;
    ask = true;
    T.s("ret", `Done. To ask about ${I.a} and ${I.b}, read one cell.`, vars(), V());
    T.op("read");
    const r = m[ns.indexOf(I.a)][ns.indexOf(I.b)];
    T.s("call", `print shows <b>${r}</b>: ${r ? "they are joined" : "they are not joined directly"}, found with a single look.`, vars(), V());
    return String(r);
  },
  view(s) {
    const ecls = {};
    s.es.forEach((e, i) => {
      if (i < s.at) ecls[e[0] + "|" + e[1]] = "good";
      if (i === s.at) ecls[e[0] + "|" + e[1]] = "on";
    });
    const qa = s.ns.indexOf(s.a), qb = s.ns.indexOf(s.b);
    const head = `<div class="lx-rowl"><i></i>${alCells(s.ns, { noIdx: 1, small: 1, label: "columns", cls: Object.fromEntries(s.ns.map((_, j) => [j, s.ask && j === qb ? "cur" : "dim"])) })}</div>`;
    const rows = s.m.map((row, r) => {
      const cls = {};
      row.forEach((v, c) => {
        cls[c] = v ? "done" : "";
        if (s.ask && (r === qa || c === qb)) cls[c] = (cls[c] + " seen").trim();
      });
      if (s.cell && s.cell[0] === r) cls[s.cell[1]] = "found cur";
      if (s.ask && r === qa) cls[qb] = "cur";
      return `<div class="lx-rowl"><i>${esc8(s.ns[r])}</i>${alCells(row, { cls, keys: row.map((_, c) => `am${r}-${c}`), noIdx: 1, small: 1, label: "Row " + s.ns[r] })}</div>`;
    });
    return `<div class="lx-wrap">${gxScene(s.ns, s.es, { ecls, cls: s.ask ? { [s.a]: "val", [s.b]: "val" } : {}, label: "Graph", scale: 0.75 })}<div class="lx-grid">${head}${rows.join("")}</div></div>`;
  },
  maxN: 300,
  /* the grid has n² cells */
  gen: (n) => ({ edges: dsRange(n).map((i) => ["v" + i, "v" + (i + 1) % (n + 1)]), a: "v0", b: "v1", n }),
  count: (I) => {
    const n = gxNames(I.edges).length;
    return { write: n * n + 2 * I.edges.length, read: 1 };
  }
});
alDef({
  id: "dfs",
  group: "Graphs",
  title: "Depth-first search",
  blurb: "Go as deep as you can along one path, and only when you hit a dead end come back and try the next branch. The call stack remembers the way back.",
  time: "O(V + E)",
  space: "O(V)",
  ops: "Edge checks",
  opk: "edge",
  cost: "Every node is visited once (V) and every edge is checked from both ends (2E): O(V + E). The seen set holds V names, and the call stack can be V deep on a long path.",
  inputs: [GX_E("A-B, A-C, B-D, C-D, C-E, D-F, E-F"), { k: "start", label: "Start", type: "name", def: "A" }],
  check: (I) => gxNoDup(I) || (gxNames(I.edges).includes(I.start) ? "" : `${I.start} is not in the graph.`),
  rand: () => ({ edges: gxStr(gxRand(7, 9)), start: "A" }),
  src: `
def dfs(graph, node, seen, order):
    seen.add(node)                 #@visit
    order.append(node)
    for nb in graph[node]:         #@nb
        if nb not in seen:         #@check
            dfs(graph, nb, seen, order)   #@go

edges = [("A", "B"), ("A", "C"), ("B", "D"), ("C", "D"), ("C", "E"), ("D", "F"), ("E", "F")]   #@call
${GX_PY_BUILD}
order = []
dfs(graph, "A", set(), order)
print(order)`,
  call: (I) => `edges = ${gxPyE(I.edges)}
${GX_PY_BUILD}
order = []
dfs(graph, "${I.start}", set(), order)
print(order)`,
  java: `
import java.util.*;

public class Main {
${GX_J_BUILD}

    ${GX_J_SHOW}

    static void dfs(Map<String, List<String>> graph, String node, Set<String> seen, List<String> order) {
        seen.add(node);                               //@visit
        order.add(node);
        for (String nb : graph.get(node)) {           //@nb
            if (!seen.contains(nb)) {                 //@check
                dfs(graph, nb, seen, order);          //@go
            }
        }
    }

    public static void main(String[] args) {
        Map<String, List<String>> graph = build(new String[][]{{"A", "B"}, {"A", "C"}, {"B", "D"}, {"C", "D"}, {"C", "E"}, {"D", "F"}, {"E", "F"}}); List<String> order = new ArrayList<>(); dfs(graph, "A", new HashSet<>(), order); System.out.println(show(order));   //@call
    }
}`,
  jcall: (I) => `Map<String, List<String>> graph = build(${gxJE(I.edges)}); List<String> order = new ArrayList<>(); dfs(graph, "${I.start}", new HashSet<>(), order); System.out.println(show(order));`,
  pseudo: `
function dfs(graph, node)
    mark node seen, add it to the order      #@visit
    for each neighbour nb of node            #@nb
        if nb is not seen yet                #@check
            dfs(graph, nb)                   #@go

build the graph, then print the order from start   #@call`,
  trace(I, T) {
    const ns = gxNames(I.edges), g = gxAdj(ns, I.edges), seen = /* @__PURE__ */ new Set(), order = [], st = [], tree = [];
    let act = null, nb = null, fly = null, skip = false;
    const V = (x = {}) => Object.assign({ es: I.edges, seen: [...seen], order: [...order], st: [...st], tree: [...tree], act, nb, fly, skip }, x);
    const vars = () => ({ node: act || "—", nb: nb || "—", order: gxSL(order) });
    const go = (node) => {
      act = node;
      st.push(node);
      seen.add(node);
      order.push(node);
      nb = null;
      fly = [{ from: "g" + node, to: "o" + node, text: node }];
      T.s("visit", `Arrive at ${node}. Mark it seen: it is number ${order.length} in the order.`, vars(), V());
      fly = null;
      for (const x of g[node]) {
        nb = x;
        act = node;
        T.s("nb", `${node}'s next neighbour: ${x}.`, vars(), V());
        T.op("edge");
        skip = seen.has(x);
        T.s("check", skip ? `${x} is already seen. Skip it.` : `${x} is new. Go deeper, into ${x}, before looking at ${node}'s other neighbours.`, vars(), V());
        if (!skip) {
          tree.push(node + "|" + x);
          T.s("go", `Call dfs on ${x}. ${node} waits on the call stack.`, vars(), V());
          go(x);
          act = node;
        }
        skip = false;
      }
      nb = null;
      st.pop();
      act = st.length ? st[st.length - 1] : null;
    };
    go(I.start);
    const res = gxSL(order);
    T.s("call", `print shows <b>${esc8(res)}</b>.${ns.length > order.length ? ` ${ns.filter((x) => !seen.has(x)).join(", ")} cannot be reached from ${I.start}.` : ""}`, vars(), V());
    return res;
  },
  view(s) {
    const ns = gxNames(s.es), cls = {}, ecls = {}, flags = {};
    s.seen.forEach((x) => cls[x] = "done");
    s.st.forEach((x) => cls[x] = "seen");
    if (s.act) {
      cls[s.act] = "cur";
      flags[s.act] = ["node"];
    }
    s.tree.forEach((k) => ecls[k] = "good");
    if (s.act && s.nb) ecls[s.act + "|" + s.nb] = s.skip ? "dim" : "on";
    return `<div class="lx-wrap">${gxScene(ns, s.es, { cls, ecls, flags, label: "Graph", key: [["cur", "current call"], ["seen", "waiting on the call stack"], ["good", "edge that found a new node"]] })}<p class="lx-note">call stack: ${s.st.length ? s.st.map((x) => `<b>${x}</b>`).join(" → ") : "<b>empty</b>"}</p>${lxOut("Order", s.order, { keys: s.order.map((x) => "o" + x) })}${scFly(s.fly)}</div>`;
  },
  maxN: 1e3,
  gen: (n) => ({ edges: dsRange(n - 1).map((i) => ["v" + i, "v" + (i + 1)]).concat(n < 2 ? [["v0", "w"]] : []), start: "v0" }),
  count: (I) => {
    const ns = gxNames(I.edges), g = gxAdj(ns, I.edges), seen = /* @__PURE__ */ new Set([I.start]), stack = [[I.start, 0]];
    let c = 0;
    while (stack.length) {
      const top = stack[stack.length - 1], [node, k] = top;
      if (k >= g[node].length) {
        stack.pop();
        continue;
      }
      top[1]++;
      const x = g[node][k];
      c++;
      if (!seen.has(x)) {
        seen.add(x);
        stack.push([x, 0]);
      }
    }
    return { edge: c };
  }
});
var GX_NODES = (def) => ({ k: "nodes", label: "Nodes (spaces between)", type: "str", def, max: 30, re: /^\s*[A-H](\s+[A-H]){0,7}\s*$/, reMsg: "use the letters A to H, separated by spaces" });
alDef({
  id: "components",
  group: "Graphs",
  title: "Count connected components",
  blurb: "Walk from each node nobody has reached yet, marking everything you can reach. Each fresh start is a new island.",
  time: "O(V + E)",
  space: "O(V)",
  ops: "Edge checks",
  opk: "edge",
  cost: "Every node is pushed once and every edge checked from both ends: O(V + E), however many islands there are. The seen set and stack hold at most V names.",
  inputs: [GX_NODES("A B C D E F G H"), GX_E("A-B, B-C, D-E, F-G, G-H, F-H")],
  check: (I) => {
    const ns = lxTokens(I.nodes);
    if (new Set(ns).size !== ns.length) return "Nodes: list each node once.";
    const bad = gxNames(I.edges).filter((x) => !ns.includes(x));
    return gxNoDup(I) || (bad.length ? `Edges: ${bad.join(", ")} is not in the node list.` : "");
  },
  rand: () => {
    const ns = "ABCDEFGH".split(""), es = [], s = /* @__PURE__ */ new Set();
    for (let i = 0; i < 6; i++) {
      const a = ns[Math.floor(Math.random() * 8)], b = ns[Math.floor(Math.random() * 8)], k = a < b ? a + b : b + a;
      if (a !== b && !s.has(k)) {
        s.add(k);
        es.push([a, b]);
      }
    }
    if (!es.length) es.push(["A", "B"]);
    return { nodes: ns.join(" "), edges: gxStr(es) };
  },
  src: `
def count_components(graph):
    seen = set()                   #@init
    groups = 0
    for start in graph:            #@loop
        if start in seen:          #@skip
            continue
        groups += 1                #@new
        seen.add(start)
        stack = [start]
        while stack:
            node = stack.pop()     #@pop
            for nb in graph[node]:
                if nb not in seen: #@check
                    seen.add(nb)
                    stack.append(nb)   #@push
    return groups                  #@ret

nodes = ["A", "B", "C", "D", "E", "F", "G", "H"]   #@call
edges = [("A", "B"), ("B", "C"), ("D", "E"), ("F", "G"), ("G", "H"), ("F", "H")]
graph = {n: [] for n in nodes}
for a, b in edges:
    graph[a].append(b)
    graph[b].append(a)
print(count_components(graph))`,
  call: (I) => `nodes = [${lxTokens(I.nodes).map((x) => `"${x}"`).join(", ")}]
edges = ${gxPyE(I.edges)}
graph = {n: [] for n in nodes}
for a, b in edges:
    graph[a].append(b)
    graph[b].append(a)
print(count_components(graph))`,
  java: `
import java.util.*;

public class Main {
    static int countComponents(Map<String, List<String>> graph) {
        Set<String> seen = new HashSet<>();           //@init
        int groups = 0;
        for (String start : graph.keySet()) {         //@loop
            if (seen.contains(start)) continue;       //@skip
            groups++;                                 //@new
            seen.add(start);
            Deque<String> stack = new ArrayDeque<>(List.of(start));
            while (!stack.isEmpty()) {
                String node = stack.pop();            //@pop
                for (String nb : graph.get(node)) {
                    if (!seen.contains(nb)) {         //@check
                        seen.add(nb);
                        stack.push(nb);               //@push
                    }
                }
            }
        }
        return groups;                                //@ret
    }

    public static void main(String[] args) {
        Map<String, List<String>> graph = new LinkedHashMap<>(); for (String n : new String[]{"A", "B", "C", "D", "E", "F", "G", "H"}) graph.put(n, new ArrayList<>()); for (String[] e : new String[][]{{"A", "B"}, {"B", "C"}, {"D", "E"}, {"F", "G"}, {"G", "H"}, {"F", "H"}}) { graph.get(e[0]).add(e[1]); graph.get(e[1]).add(e[0]); } System.out.println(countComponents(graph));   //@call
    }
}`,
  jcall: (I) => `Map<String, List<String>> graph = new LinkedHashMap<>(); for (String n : new String[]{${lxTokens(I.nodes).map((x) => `"${x}"`).join(", ")}}) graph.put(n, new ArrayList<>()); for (String[] e : ${gxJE(I.edges)}) { graph.get(e[0]).add(e[1]); graph.get(e[1]).add(e[0]); } System.out.println(countComponents(graph));`,
  pseudo: `
function count_components(graph)
    seen ← empty, groups ← 0                 #@init
    for each node start                      #@loop
        if start is seen: skip it            #@skip
        groups ← groups + 1, stack ← [start] #@new
        while the stack is not empty
            node ← pop the stack             #@pop
            for each unseen neighbour        #@check
                mark it seen and push it     #@push
    return groups                            #@ret

print count_components(graph)                #@call`,
  trace(I, T) {
    const ns = lxTokens(I.nodes), g = gxAdj(ns, I.edges), seen = /* @__PURE__ */ new Set(), grp = {};
    let groups = 0, stack = [], act = null, start = null, nb = null, fly = null;
    const V = (x = {}) => Object.assign({ ns, es: I.edges, grp: Object.assign({}, grp), stack: [...stack], act, start, nb, fly, groups }, x);
    const vars = () => ({ start: start || "—", groups, stack: gxSL(stack) });
    T.s("init", "Nothing is seen yet, and no islands are counted.", vars(), V());
    for (const s of ns) {
      start = s;
      act = null;
      nb = null;
      T.s("loop", `Next node in the list: ${s}.`, vars(), V());
      T.s("skip", seen.has(s) ? `${s} was already reached from an earlier island. Skip it.` : `${s} has not been reached: it starts a new island.`, vars(), V());
      if (seen.has(s)) continue;
      groups++;
      seen.add(s);
      grp[s] = groups - 1;
      stack = [s];
      T.op("push");
      T.s("new", `Island number ${groups}. Put ${s} on the stack and colour everything reachable from it.`, vars(), V());
      while (stack.length) {
        act = stack.pop();
        T.op("pop");
        nb = null;
        fly = [{ from: "st" + act, to: "g" + act, text: act }];
        T.s("pop", `Take ${act} off the stack and look at its neighbours.`, vars(), V());
        fly = null;
        for (const x of g[act]) {
          nb = x;
          T.op("edge");
          const fresh = !seen.has(x);
          T.s("check", fresh ? `${x} is new: it belongs to island ${groups}.` : `${x} is already marked.`, vars(), V({ skip: !fresh }));
          if (fresh) {
            seen.add(x);
            grp[x] = groups - 1;
            stack.push(x);
            T.op("push");
            fly = [{ from: "g" + x, to: "st" + x, text: x }];
            T.s("push", `Mark ${x} and push it.`, vars(), V());
            fly = null;
          }
        }
        nb = null;
      }
      act = null;
    }
    start = null;
    T.s("ret", `Every node has an island: ${groups} in all.`, vars(), V());
    T.s("call", `print shows <b>${groups}</b>.`, vars(), V());
    return String(groups);
  },
  view(s) {
    const cls = {}, ecls = {}, flags = {}, sub = {};
    Object.entries(s.grp).forEach(([x, k]) => {
      cls[x] = "g" + k % 4;
      sub[x] = "island " + (k + 1);
    });
    if (s.act) {
      cls[s.act] += " cur";
      flags[s.act] = ["node"];
    }
    if (s.start && !s.act) flags[s.start] = ["start"];
    if (s.act && s.nb) ecls[s.act + "|" + s.nb] = s.skip ? "dim" : "on";
    return `<div class="lx-wrap"><p class="lx-note">islands found: <b>${s.groups}</b></p>${gxScene(s.ns, s.es, { cls, ecls, flags, sub, label: "Graph coloured by island" })}${lxTray("Stack", s.stack, { keys: s.stack.map((x) => "st" + x), sub: "top on the right", noIdx: true, small: 1 })}${scFly(s.fly)}</div>`;
  },
  maxN: 1e3,
  gen: (n) => ({ nodes: dsRange(n).map((i) => "v" + i).join(" "), edges: dsRange(Math.floor(n / 2)).map((i) => ["v" + 2 * i, "v" + (2 * i + 1)]) }),
  count: (I) => {
    const ns = lxTokens(I.nodes), g = gxAdj(ns, I.edges), seen = /* @__PURE__ */ new Set();
    let edge = 0, push = 0, pop = 0;
    for (const s of ns) {
      if (seen.has(s)) continue;
      seen.add(s);
      const st = [s];
      push++;
      while (st.length) {
        const x = st.pop();
        pop++;
        for (const y of g[x]) {
          edge++;
          if (!seen.has(y)) {
            seen.add(y);
            st.push(y);
            push++;
          }
        }
      }
    }
    const r = { push, pop };
    if (edge) r.edge = edge;
    return r;
  }
});
alDef({
  id: "graph-cycle",
  group: "Graphs",
  title: "Does the graph have a cycle?",
  blurb: "Walk deep from each node. If you reach a node you have already seen, and it is not the node you just came from, there is a loop.",
  time: "O(V + E)",
  space: "O(V)",
  ops: "Edge checks",
  opk: "edge",
  cost: "Each node is visited once and each edge checked at most twice: O(V + E). It can stop at the first loop it finds.",
  inputs: [GX_E("A-B, B-C, C-D, D-B, D-E")],
  check: (I) => gxNoDup(I),
  rand: () => {
    const es = gxRand(6, Math.random() < 0.5 ? 5 : 7);
    return { edges: gxStr(es) };
  },
  src: `
def dfs(graph, node, parent, seen):
    seen.add(node)                 #@visit
    for nb in graph[node]:         #@nb
        if nb == parent:           #@back
            continue
        if nb in seen:             #@seen
            return True            #@found
        if dfs(graph, nb, node, seen):   #@go
            return True
    return False                   #@done

def has_cycle(graph):
    seen = set()                   #@init
    for start in graph:
        if start not in seen and dfs(graph, start, None, seen):   #@root
            return True
    return False                   #@none

edges = [("A", "B"), ("B", "C"), ("C", "D"), ("D", "B"), ("D", "E")]   #@call
${GX_PY_BUILD}
print(has_cycle(graph))`,
  call: (I) => `edges = ${gxPyE(I.edges)}
${GX_PY_BUILD}
print(has_cycle(graph))`,
  java: `
import java.util.*;

public class Main {
${GX_J_BUILD}

    static boolean dfs(Map<String, List<String>> graph, String node, String parent, Set<String> seen) {
        seen.add(node);                               //@visit
        for (String nb : graph.get(node)) {           //@nb
            if (nb.equals(parent)) continue;          //@back
            if (seen.contains(nb)) {                  //@seen
                return true;                          //@found
            }
            if (dfs(graph, nb, node, seen)) return true;   //@go
        }
        return false;                                 //@done
    }

    static boolean hasCycle(Map<String, List<String>> graph) {
        Set<String> seen = new HashSet<>();           //@init
        for (String start : graph.keySet()) {
            if (!seen.contains(start) && dfs(graph, start, null, seen)) return true;   //@root
        }
        return false;                                 //@none
    }

    public static void main(String[] args) {
        System.out.println(hasCycle(build(new String[][]{{"A", "B"}, {"B", "C"}, {"C", "D"}, {"D", "B"}, {"D", "E"}})) ? "True" : "False");   //@call
    }
}`,
  jcall: (I) => `System.out.println(hasCycle(build(${gxJE(I.edges)})) ? "True" : "False");`,
  pseudo: `
function dfs(node, parent)
    mark node seen                           #@visit
    for each neighbour nb                    #@nb
        if nb is the parent: skip it         #@back
        if nb is already seen                #@seen
            return true: a loop              #@found
        if dfs(nb, node) found a loop: return true    #@go
    return false                             #@done

function has_cycle(graph)
    seen ← empty                             #@init
    for each unseen node: if dfs(node, none) finds a loop, return true   #@root
    return false                             #@none

print has_cycle(graph)                       #@call`,
  trace(I, T) {
    const ns = gxNames(I.edges), g = gxAdj(ns, I.edges), seen = /* @__PURE__ */ new Set(), st = [], tree = [];
    let act = null, nb = null, loop = null;
    const V = (x = {}) => Object.assign({ es: I.edges, seen: [...seen], st: [...st], tree: [...tree], act, nb, loop }, x);
    const vars = () => ({ node: act || "—", parent: st.length > 1 ? st[st.length - 2] : "None", nb: nb || "—" });
    T.s("init", "Nothing is seen yet.", vars(), V());
    const dfs = (node, parent) => {
      act = node;
      st.push(node);
      seen.add(node);
      nb = null;
      T.s("visit", `Arrive at ${node}${parent ? ` from ${parent}` : ""}. Mark it seen.`, vars(), V());
      for (const x of g[node]) {
        nb = x;
        act = node;
        T.s("nb", `Neighbour of ${node}: ${x}.`, vars(), V());
        T.op("edge");
        T.s("back", x === parent ? `${x} is where we just came from: that edge does not count as a loop.` : `${x} is not the node we came from.`, vars(), V());
        if (x === parent) continue;
        T.s("seen", seen.has(x) ? `${x} is already seen, and we reached it another way: there is a loop.` : `${x} is new.`, vars(), V());
        if (seen.has(x)) {
          loop = [node, x];
          T.s("found", `Return True: the edge ${node}–${x} closes a loop.`, vars(), V());
          return true;
        }
        tree.push(node + "|" + x);
        T.s("go", `Go deeper into ${x}.`, vars(), V());
        if (dfs(x, node)) return true;
        act = node;
      }
      nb = null;
      T.s("done", `No loop through ${node}'s branches. Go back.`, vars(), V());
      st.pop();
      act = st.length ? st[st.length - 1] : null;
      return false;
    };
    let res = "False";
    for (const s of ns) {
      if (seen.has(s)) continue;
      act = null;
      nb = null;
      T.s("root", `${s} has not been seen: start a walk there.`, vars(), V());
      if (dfs(s, null)) {
        res = "True";
        break;
      }
    }
    if (res === "False") {
      act = null;
      T.s("none", "Every walk ended without meeting an old node: no loops.", vars(), V());
    }
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const ns = gxNames(s.es), cls = {}, ecls = {}, flags = {};
    s.seen.forEach((x) => cls[x] = "done");
    s.st.forEach((x) => cls[x] = "seen");
    if (s.act) {
      cls[s.act] = "cur";
      flags[s.act] = ["node"];
    }
    s.tree.forEach((k) => ecls[k] = "good");
    if (s.loop) {
      ecls[s.loop[0] + "|" + s.loop[1]] = "gone";
      cls[s.loop[1]] = "hit";
    } else if (s.act && s.nb) ecls[s.act + "|" + s.nb] = "on";
    return `<div class="lx-wrap">${gxScene(ns, s.es, { cls, ecls, flags, label: "Graph", key: [["good", "path walked"], ["on", "edge being checked"]] })}<p class="lx-note">path from the start: ${s.st.length ? s.st.map((x) => `<b>${x}</b>`).join(" → ") : "<b>none</b>"}</p></div>`;
  },
  maxN: 1e3,
  gen: (n) => ({ edges: dsRange(Math.max(1, n - 1)).map((i) => ["v" + i, "v" + (i + 1)]) }),
  count: (I) => {
    const ns = gxNames(I.edges), g = gxAdj(ns, I.edges), seen = /* @__PURE__ */ new Set();
    let c = 0;
    const dfs = (s) => {
      const st = [[s, null, 0]];
      seen.add(s);
      while (st.length) {
        const top = st[st.length - 1], [node, parent] = top;
        if (top[2] >= g[node].length) {
          st.pop();
          continue;
        }
        const x = g[node][top[2]++];
        c++;
        if (x === parent) continue;
        if (seen.has(x)) return true;
        seen.add(x);
        st.push([x, node, 0]);
      }
      return false;
    };
    for (const s of ns) {
      if (seen.has(s)) continue;
      if (dfs(s)) break;
    }
    return { edge: c };
  }
});
alDef({
  id: "topo-sort",
  group: "Graphs",
  title: "Topological sort",
  blurb: "Order tasks so every task comes after the ones it depends on. Count each task's unmet prerequisites; whatever has none can go now, and finishing it frees others.",
  time: "O(V + E)",
  space: "O(V)",
  ops: "Edge checks",
  opk: "edge",
  cost: "Each task enters the queue once and each arrow is followed once when its task finishes: O(V + E). If some tasks never reach zero, they wait on each other in a loop and no order exists.",
  inputs: [{ k: "edges", label: "Arrows (A-B means A comes before B)", type: "edges", def: "A-C, B-C, B-D, C-E, D-E, E-F", min: 1, max: 12 }],
  check: (I) => gxNoDup(I),
  rand: () => {
    const ns = dsShuffle("ABCDEFG".split("")), es = [], s = /* @__PURE__ */ new Set();
    for (let i = 0; i < 8; i++) {
      const p = Math.floor(Math.random() * 6), q = p + 1 + Math.floor(Math.random() * (6 - p));
      const k = ns[p] + ns[q];
      if (!s.has(k)) {
        s.add(k);
        es.push([ns[p], ns[q]]);
      }
    }
    return { edges: gxStr(es) };
  },
  src: `
from collections import deque

def topo(graph, indeg):
    q = deque(n for n in graph if indeg[n] == 0)   #@init
    order = []
    while q:                       #@loop
        node = q.popleft()         #@pop
        order.append(node)
        for nb in graph[node]:
            indeg[nb] -= 1         #@dec
            if indeg[nb] == 0:     #@zero
                q.append(nb)
    return order if len(order) == len(graph) else None   #@ret

edges = [("A", "C"), ("B", "C"), ("B", "D"), ("C", "E"), ("D", "E"), ("E", "F")]   #@call
graph, indeg = {}, {}
for a, b in edges:
    graph.setdefault(a, []).append(b)
    graph.setdefault(b, [])
    indeg.setdefault(a, 0)
    indeg[b] = indeg.get(b, 0) + 1
print(topo(graph, indeg))`,
  call: (I) => `edges = ${gxPyE(I.edges)}
graph, indeg = {}, {}
for a, b in edges:
    graph.setdefault(a, []).append(b)
    graph.setdefault(b, [])
    indeg.setdefault(a, 0)
    indeg[b] = indeg.get(b, 0) + 1
print(topo(graph, indeg))`,
  java: `
import java.util.*;

public class Main {
    ${GX_J_SHOW}

    static List<String> topo(Map<String, List<String>> graph, Map<String, Integer> indeg) {
        ArrayDeque<String> q = new ArrayDeque<>();    //@init
        for (String n : graph.keySet()) if (indeg.get(n) == 0) q.add(n);
        List<String> order = new ArrayList<>();
        while (!q.isEmpty()) {                        //@loop
            String node = q.poll();                   //@pop
            order.add(node);
            for (String nb : graph.get(node)) {
                indeg.put(nb, indeg.get(nb) - 1);     //@dec
                if (indeg.get(nb) == 0) q.add(nb);    //@zero
            }
        }
        return order.size() == graph.size() ? order : null;   //@ret
    }

    public static void main(String[] args) {
        Map<String, List<String>> graph = new LinkedHashMap<>(); Map<String, Integer> indeg = new HashMap<>(); for (String[] e : new String[][]{{"A", "C"}, {"B", "C"}, {"B", "D"}, {"C", "E"}, {"D", "E"}, {"E", "F"}}) { graph.computeIfAbsent(e[0], k -> new ArrayList<>()).add(e[1]); graph.computeIfAbsent(e[1], k -> new ArrayList<>()); indeg.putIfAbsent(e[0], 0); indeg.put(e[1], indeg.getOrDefault(e[1], 0) + 1); } List<String> r = topo(graph, indeg); System.out.println(r == null ? "None" : show(r));   //@call
    }
}`,
  jcall: (I) => `Map<String, List<String>> graph = new LinkedHashMap<>(); Map<String, Integer> indeg = new HashMap<>(); for (String[] e : ${gxJE(I.edges)}) { graph.computeIfAbsent(e[0], k -> new ArrayList<>()).add(e[1]); graph.computeIfAbsent(e[1], k -> new ArrayList<>()); indeg.putIfAbsent(e[0], 0); indeg.put(e[1], indeg.getOrDefault(e[1], 0) + 1); } List<String> r = topo(graph, indeg); System.out.println(r == null ? "None" : show(r));`,
  pseudo: `
function topo(graph, indeg)
    queue ← every task with no prerequisites #@init
    while the queue is not empty             #@loop
        take a task from the front, add it to the order   #@pop
        for each task it unlocks
            one fewer prerequisite left      #@dec
            if none are left: add it to the queue    #@zero
    return the order, or nothing if some were stuck  #@ret

print topo(graph, indeg)                     #@call`,
  trace(I, T) {
    const ns = gxNames(I.edges), g = gxAdj(ns, I.edges, true), indeg = {};
    ns.forEach((n) => indeg[n] = 0);
    I.edges.forEach(([, b]) => indeg[b]++);
    const order = [];
    let q = ns.filter((n) => indeg[n] === 0), act = null, nb = null, fly = null;
    const V = (x = {}) => Object.assign({ es: I.edges, indeg: Object.assign({}, indeg), q: [...q], order: [...order], act, nb, fly }, x);
    const vars = () => ({ queue: gxSL(q), order: gxSL(order), node: act || "—" });
    T.s("init", q.length ? `${q.join(", ")} ${q.length > 1 ? "have" : "has"} no prerequisites: ${q.length > 1 ? "they can" : "it can"} start now.` : "Every task waits for another one: nothing can start.", vars(), V());
    for (; ; ) {
      T.s("loop", q.length ? `${q.length} task${q.length > 1 ? "s" : ""} ready.` : "No task is ready.", vars(), V());
      if (!q.length) break;
      act = q.shift();
      order.push(act);
      nb = null;
      fly = [{ from: "q" + act, to: "o" + act, text: act }];
      T.s("pop", `Do ${act}. It is number ${order.length} in the order.`, vars(), V());
      fly = null;
      for (const x of g[act]) {
        nb = x;
        indeg[x]--;
        T.op("edge");
        T.s("dec", `${act} was holding up ${x}: ${x} now waits for ${indeg[x]} more.`, vars(), V());
        if (indeg[x] === 0) q.push(x);
        fly = indeg[x] === 0 ? [{ from: "g" + x, to: "q" + x, text: x }] : null;
        T.s("zero", indeg[x] === 0 ? `${x} has nothing left to wait for: it joins the queue.` : `${x} still waits.`, vars(), V());
        fly = null;
      }
      act = null;
      nb = null;
    }
    const ok = order.length === ns.length, res = ok ? gxSL(order) : "None";
    T.s("ret", ok ? "Every task is in the order." : `${ns.filter((x) => !order.includes(x)).join(", ")} never got free: they wait on each other in a loop.`, vars(), V());
    T.s("call", `print shows <b>${esc8(res)}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const ns = gxNames(s.es), cls = {}, ecls = {}, sub = {}, flags = {};
    ns.forEach((n) => {
      sub[n] = s.order.includes(n) ? "done" : "waits " + s.indeg[n];
      if (s.order.includes(n)) cls[n] = "done";
      else if (s.q.includes(n)) cls[n] = "val";
    });
    s.es.forEach(([a, b]) => {
      if (s.order.includes(a)) ecls[a + "|" + b] = "dim";
    });
    if (s.act) {
      cls[s.act] = "cur";
      flags[s.act] = ["doing"];
      if (s.nb) ecls[s.act + "|" + s.nb] = "on";
    }
    return `<div class="lx-wrap">${gxScene(ns, s.es, { cls, ecls, sub, flags, directed: true, label: "Tasks and what must come first" })}${lxTray("Ready queue", s.q, { keys: s.q.map((x) => "q" + x), sub: "front on the left", noIdx: true, small: 1 })}${lxOut("Order", s.order, { keys: s.order.map((x) => "o" + x) })}${scFly(s.fly)}</div>`;
  },
  maxN: 1e3,
  gen: (n) => ({ edges: dsRange(Math.max(1, n - 1)).map((i) => ["v" + i, "v" + (i + 1)]) }),
  count: (I) => ({ edge: I.edges.length })
});
var gxDistStr = (d) => "[" + gxOrd(Object.keys(d)).map((k) => `('${k}', ${d[k]})`).join(", ") + "]";
var GX_J_DIST = `static String showDist(Map<String, Integer> d) { StringBuilder sb = new StringBuilder("["); int i = 0; for (String k : new TreeMap<>(d).keySet()) sb.append(i++ > 0 ? ", " : "").append("('").append(k).append("', ").append(d.get(k)).append(")"); return sb.append("]").toString(); }`;
var GX_J_WBUILD = `    static Map<String, List<String[]>> build(String[][] edges) {
        Map<String, List<String[]>> g = new LinkedHashMap<>();
        for (String[] e : edges) {
            g.computeIfAbsent(e[0], k -> new ArrayList<>()).add(new String[]{e[1], e[2]});
            g.computeIfAbsent(e[1], k -> new ArrayList<>()).add(new String[]{e[0], e[2]});
        }
        return g;
    }`;
var GX_PY_WBUILD = `graph = {}
for a, b, w in edges:
    graph.setdefault(a, []).append((b, w))
    graph.setdefault(b, []).append((a, w))`;
alDef({
  id: "dijkstra",
  group: "Graphs",
  title: "Dijkstra's shortest paths",
  blurb: "Always settle the closest node not yet settled, using a heap. From it, see whether going through it gives any neighbour a shorter route.",
  time: "O((V + E) log V)",
  space: "O(V + E)",
  ops: "Edge checks",
  opk: "edge",
  cost: "Each edge is relaxed at most twice (once from each end) and each successful relax pushes onto the heap: O(E log V) heap work, plus O(V log V) pops. Weights must not be negative: a settled node is never improved later.",
  inputs: [GX_WIN("A-B:4, A-C:2, B-C:1, B-D:5, C-D:8, C-E:10, D-E:2, D-F:6, E-F:3"), { k: "start", label: "Start", type: "name", def: "A" }],
  check: (I) => gxWCheck(I) || (gxNames(gxW(I.edges)).includes(I.start) ? "" : `${I.start} is not in the graph.`),
  rand: () => ({ edges: gxWRand(6, 8, 1, 9), start: "A" }),
  src: `
import heapq

def dijkstra(graph, start):
    dist = {start: 0}              #@init
    pq = [(0, start)]
    done = set()
    while pq:                      #@loop
        d, node = heapq.heappop(pq)   #@pop
        if node in done:           #@stale
            continue
        done.add(node)             #@settle
        for nb, w in graph[node]:
            nd = d + w             #@relax
            if nd < dist.get(nb, float("inf")):   #@cmp
                dist[nb] = nd      #@set
                heapq.heappush(pq, (nd, nb))
    return dist                    #@ret

edges = [("A", "B", 4), ("A", "C", 2), ("B", "C", 1), ("B", "D", 5), ("C", "D", 8), ("C", "E", 10), ("D", "E", 2), ("D", "F", 6), ("E", "F", 3)]   #@call
${GX_PY_WBUILD}
print(sorted(dijkstra(graph, "A").items()))`,
  call: (I) => `edges = ${gxPyE(gxW(I.edges))}
${GX_PY_WBUILD}
print(sorted(dijkstra(graph, "${I.start}").items()))`,
  java: `
import java.util.*;

public class Main {
${GX_J_WBUILD}

    ${GX_J_DIST}

    static Map<String, Integer> dijkstra(Map<String, List<String[]>> graph, String start) {
        Map<String, Integer> dist = new HashMap<>(Map.of(start, 0));   //@init
        PriorityQueue<Object[]> pq = new PriorityQueue<>((a, b) -> (int) a[0] != (int) b[0] ? (int) a[0] - (int) b[0] : ((String) a[1]).compareTo((String) b[1]));
        pq.add(new Object[]{0, start});
        Set<String> done = new HashSet<>();
        while (!pq.isEmpty()) {                       //@loop
            Object[] top = pq.poll();                 //@pop
            int d = (int) top[0]; String node = (String) top[1];
            if (done.contains(node)) continue;        //@stale
            done.add(node);                           //@settle
            for (String[] e : graph.get(node)) {
                int nd = d + Integer.parseInt(e[1]);  //@relax
                if (nd < dist.getOrDefault(e[0], Integer.MAX_VALUE)) {   //@cmp
                    dist.put(e[0], nd);               //@set
                    pq.add(new Object[]{nd, e[0]});
                }
            }
        }
        return dist;                                  //@ret
    }

    public static void main(String[] args) {
        System.out.println(showDist(dijkstra(build(new String[][]{{"A", "B", "4"}, {"A", "C", "2"}, {"B", "C", "1"}, {"B", "D", "5"}, {"C", "D", "8"}, {"C", "E", "10"}, {"D", "E", "2"}, {"D", "F", "6"}, {"E", "F", "3"}}), "A")));   //@call
    }
}`,
  jcall: (I) => `System.out.println(showDist(dijkstra(build(${gxJE(gxW(I.edges))}), "${I.start}")));`,
  pseudo: `
function dijkstra(graph, start)
    dist[start] ← 0, heap ← [(0, start)]     #@init
    while the heap is not empty              #@loop
        (d, node) ← the closest entry        #@pop
        if node is already settled: skip     #@stale
        settle node                          #@settle
        for each neighbour nb with weight w
            nd ← d + w                       #@relax
            if nd beats dist[nb]             #@cmp
                dist[nb] ← nd, push (nd, nb) #@set
    return dist                              #@ret

print the distances                          #@call`,
  trace(I, T) {
    const es = gxW(I.edges), ns = gxNames(es), g = gxAdj(ns, es), dist = { [I.start]: 0 }, done = /* @__PURE__ */ new Set(), pq = [], via = {};
    let act = null, nb = null, nd = null, fly = null;
    const V = (x = {}) => Object.assign({ es, dist: Object.assign({}, dist), done: [...done], pq: pq.map((z) => ({ t: z.k[0] + " " + z.k[1], id: z.id })), via: Object.assign({}, via), act, nb, nd, fly }, x);
    const vars = () => ({ node: act || "—", nb: nb || "—", nd: nd == null ? "—" : nd, heap: "[" + pq.map((z) => `(${z.k[0]}, '${z.k[1]}')`).join(", ") + "]" });
    let pid = 0;
    hqPush(pq, { k: [0, I.start], id: "p" + pid++ }, hqLt);
    T.op("push");
    T.s("init", `${I.start} is 0 away from itself. Everything else is unknown (∞) for now.`, vars(), V());
    while (pq.length) {
      act = null;
      nb = null;
      nd = null;
      T.s("loop", `${pq.length} entr${pq.length > 1 ? "ies" : "y"} in the heap.`, vars(), V());
      const top = hqPop(pq, hqLt);
      T.op("pop");
      const [d, node] = top.k;
      act = node;
      fly = [{ from: "hp" + top.id, to: "g" + node, text: String(d) }];
      T.s("pop", `The closest entry is ${node} at ${d}.`, vars(), V());
      fly = null;
      T.s("stale", done.has(node) ? `${node} was already settled with a shorter distance. This entry is out of date: skip it.` : `${node} has not been settled before, so this is the first and shortest time we reach it.`, vars(), V());
      if (done.has(node)) continue;
      done.add(node);
      T.s("settle", `Settle ${node} at ${d}: nothing can reach it more cheaply, because every other entry is at least ${d} away already.`, vars(), V());
      for (const [x, w] of g[node]) {
        nb = x;
        nd = d + w;
        T.s("relax", `Through ${node}, ${x} would be ${d} + ${w} = ${nd} away.`, vars(), V());
        T.op("edge");
        const better = nd < (dist[x] == null ? Infinity : dist[x]);
        T.s("cmp", better ? `${nd} is better than ${dist[x] == null ? "∞" : dist[x]}.` : `${nd} is not better than ${dist[x]}. Keep the old route.`, vars(), V({ better }));
        if (better) {
          dist[x] = nd;
          via[x] = node;
          hqPush(pq, { k: [nd, x], id: "p" + pid }, hqLt);
          T.op("push");
          fly = [{ from: "g" + x, to: "hpp" + pid, text: String(nd) }];
          pid++;
          T.s("set", `${x} is now ${nd} away, via ${node}. Push (${nd}, ${x}) onto the heap.`, vars(), V());
          fly = null;
        }
      }
    }
    act = null;
    nb = null;
    nd = null;
    const res = gxDistStr(dist);
    T.s("ret", "The heap is empty: every node you can reach is settled.", vars(), V());
    T.s("call", `print shows <b>${esc8(res)}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const ns = gxNames(s.es), cls = {}, ecls = {}, sub = {}, flags = {};
    ns.forEach((n) => {
      sub[n] = s.dist[n] == null ? "∞" : String(s.dist[n]);
      if (s.done.includes(n)) cls[n] = "done";
      else if (s.dist[n] != null) cls[n] = "val";
    });
    Object.entries(s.via).forEach(([x, p]) => ecls[p + "|" + x] = "good");
    if (s.act) {
      cls[s.act] = (s.done.includes(s.act) ? "done " : "") + "cur";
      flags[s.act] = ["node"];
      if (s.nb) ecls[s.act + "|" + s.nb] = s.better === false ? "dim" : "on";
    }
    return `<div class="lx-wrap">${gxScene(ns, s.es, { cls, ecls, sub, flags, label: "Weighted graph with the best distance so far under each node", key: [["box", "settled"], ["good", "best route so far"]] })}${s.pq.length ? hpScene(s.pq, { w: 54, gap: 66, topName: "closest", label: "Heap of (distance, node)" }) : '<p class="lx-note">the heap is empty</p>'}${scFly(s.fly)}</div>`;
  },
  count: (I) => {
    const es = gxW(I.edges), ns = gxNames(es), g = gxAdj(ns, es), dist = { [I.start]: 0 }, done = /* @__PURE__ */ new Set(), pq = [];
    let edge = 0, push = 1, pop = 0;
    hqPush(pq, { k: [0, I.start] }, hqLt);
    while (pq.length) {
      const [d, node] = hqPop(pq, hqLt).k;
      pop++;
      if (done.has(node)) continue;
      done.add(node);
      for (const [x, w] of g[node]) {
        edge++;
        const nd = d + w;
        if (nd < (dist[x] == null ? Infinity : dist[x])) {
          dist[x] = nd;
          hqPush(pq, { k: [nd, x] }, hqLt);
          push++;
        }
      }
    }
    return { edge, push, pop };
  }
});
var GX_J_RDIST = `static String showDist(Map<String, Integer> d) { StringBuilder sb = new StringBuilder("["); int i = 0; for (String k : new TreeMap<>(d).keySet()) { if (d.get(k) == Integer.MAX_VALUE) continue; sb.append(i++ > 0 ? ", " : "").append("('").append(k).append("', ").append(d.get(k)).append(")"); } return sb.append("]").toString(); }`;
alDef({
  id: "bellman-ford",
  group: "Graphs",
  title: "Bellman-Ford shortest paths",
  blurb: "Go over every arrow again and again, improving any distance you can. After V − 1 rounds the distances are final, even with negative weights. One more round that still improves means a loop that keeps getting cheaper.",
  time: "O(V · E)",
  space: "O(V)",
  ops: "Edge checks",
  opk: "edge",
  cost: "Up to V − 1 rounds, each checking all E arrows: O(V · E), plus one more round to look for a negative loop. Slower than Dijkstra, but it handles negative weights and can stop early when a round changes nothing.",
  inputs: [GX_WIN("A-B:4, A-C:5, B-D:3, C-B:-3, D-E:2, C-E:6", true), { k: "start", label: "Start", type: "name", def: "A" }],
  check: (I) => gxWCheck(I, true) || (gxNames(gxW(I.edges)).includes(I.start) ? "" : `${I.start} is not in the graph.`),
  rand: () => ({ edges: gxWRand(5, 7, -2, 8), start: "A" }),
  src: `
def bellman_ford(nodes, edges, start):
    dist = {n: float("inf") for n in nodes}   #@init
    dist[start] = 0
    for _ in range(len(nodes) - 1):   #@round
        changed = False
        for a, b, w in edges:
            if dist[a] + w < dist[b]:   #@cmp
                dist[b] = dist[a] + w   #@set
                changed = True
        if not changed:            #@early
            break
    for a, b, w in edges:
        if dist[a] + w < dist[b]:  #@neg
            return None            #@bad
    return dist                    #@ret

edges = [("A", "B", 4), ("A", "C", 5), ("B", "D", 3), ("C", "B", -3), ("D", "E", 2), ("C", "E", 6)]   #@call
nodes = []
for a, b, w in edges:
    for n in (a, b):
        if n not in nodes:
            nodes.append(n)
dist = bellman_ford(nodes, edges, "A")
print(None if dist is None else [(n, d) for n, d in sorted(dist.items()) if d != float("inf")])`,
  call: (I) => `edges = ${gxPyE(gxW(I.edges))}
nodes = []
for a, b, w in edges:
    for n in (a, b):
        if n not in nodes:
            nodes.append(n)
dist = bellman_ford(nodes, edges, "${I.start}")
print(None if dist is None else [(n, d) for n, d in sorted(dist.items()) if d != float("inf")])`,
  java: `
import java.util.*;

public class Main {
    ${GX_J_RDIST}

    static Map<String, Integer> bellmanFord(List<String> nodes, String[][] edges, String start) {
        Map<String, Integer> dist = new HashMap<>();  //@init
        for (String n : nodes) dist.put(n, Integer.MAX_VALUE);
        dist.put(start, 0);
        for (int r = 0; r < nodes.size() - 1; r++) {  //@round
            boolean changed = false;
            for (String[] e : edges) {
                int da = dist.get(e[0]), w = Integer.parseInt(e[2]);
                if (da != Integer.MAX_VALUE && da + w < dist.get(e[1])) {   //@cmp
                    dist.put(e[1], da + w);           //@set
                    changed = true;
                }
            }
            if (!changed) break;                      //@early
        }
        for (String[] e : edges) {
            int da = dist.get(e[0]), w = Integer.parseInt(e[2]);
            if (da != Integer.MAX_VALUE && da + w < dist.get(e[1])) {   //@neg
                return null;                          //@bad
            }
        }
        return dist;                                  //@ret
    }

    public static void main(String[] args) {
        String[][] edges = new String[][]{{"A", "B", "4"}, {"A", "C", "5"}, {"B", "D", "3"}, {"C", "B", "-3"}, {"D", "E", "2"}, {"C", "E", "6"}}; List<String> nodes = new ArrayList<>(); for (String[] e : edges) for (String n : new String[]{e[0], e[1]}) if (!nodes.contains(n)) nodes.add(n); Map<String, Integer> dist = bellmanFord(nodes, edges, "A"); System.out.println(dist == null ? "None" : showDist(dist));   //@call
    }
}`,
  jcall: (I) => `String[][] edges = ${gxJE(gxW(I.edges))}; List<String> nodes = new ArrayList<>(); for (String[] e : edges) for (String n : new String[]{e[0], e[1]}) if (!nodes.contains(n)) nodes.add(n); Map<String, Integer> dist = bellmanFord(nodes, edges, "${I.start}"); System.out.println(dist == null ? "None" : showDist(dist));`,
  pseudo: `
function bellman_ford(nodes, edges, start)
    dist ← ∞ everywhere, dist[start] ← 0     #@init
    repeat V − 1 times                       #@round
        for each arrow a → b with weight w
            if dist[a] + w < dist[b]         #@cmp
                dist[b] ← dist[a] + w        #@set
        if nothing changed: stop early       #@early
    for each arrow: if it can still improve  #@neg
        return nothing: a negative loop      #@bad
    return dist                              #@ret

print the reachable distances                #@call`,
  trace(I, T) {
    const es = gxW(I.edges), ns = gxNames(es), dist = {};
    ns.forEach((n) => dist[n] = Infinity);
    dist[I.start] = 0;
    let round = 0, at = -1, phase = "run", better = null;
    const via = {};
    const V = (x = {}) => Object.assign({ es, dist: Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, v === Infinity ? null : v])), round, at, phase, better, via: Object.assign({}, via) }, x);
    const f = (v) => v === Infinity ? "∞" : String(v);
    const vars = () => ({ round: phase === "run" ? round : "check", arrow: at < 0 ? "—" : `${es[at][0]} → ${es[at][1]} (${es[at][2]})` });
    T.s("init", `${I.start} starts at 0, every other node at ∞.`, vars(), V());
    let res = null;
    for (round = 1; round <= ns.length - 1; round++) {
      at = -1;
      better = null;
      T.s("round", `Round ${round} of at most ${ns.length - 1}: try every arrow once.`, vars(), V());
      let changed = false;
      for (let i = 0; i < es.length; i++) {
        const [a, b, w] = es[i];
        at = i;
        T.op("edge");
        better = dist[a] + w < dist[b];
        T.s("cmp", dist[a] === Infinity ? `${a} has no route yet, so ${a} → ${b} cannot help.` : `${a} → ${b}: ${f(dist[a])} + (${w}) = ${dist[a] + w}, ${better ? "better than" : "not better than"} ${f(dist[b])}.`, vars(), V());
        if (better) {
          dist[b] = dist[a] + w;
          via[b] = a;
          changed = true;
          T.s("set", `${b} is now ${dist[b]} away, via ${a}.`, vars(), V());
        }
      }
      at = -1;
      better = null;
      T.s("early", changed ? "Something improved this round, so keep going." : "Nothing improved this round: the distances are final. Stop early.", vars(), V());
      if (!changed) break;
    }
    phase = "check";
    round = ns.length;
    let neg = false;
    for (let i = 0; i < es.length; i++) {
      const [a, b, w] = es[i];
      at = i;
      T.op("edge");
      better = dist[a] + w < dist[b];
      T.s("neg", better ? `${a} → ${b} could still improve ${b}. After V − 1 rounds that only happens around a loop whose weights add up to less than 0.` : `${a} → ${b} cannot improve anything.`, vars(), V());
      if (better) {
        neg = true;
        T.s("bad", "Return None: there is no shortest path, because going round the loop keeps making it shorter.", vars(), V());
        break;
      }
    }
    at = -1;
    better = null;
    if (!neg) {
      T.s("ret", "No arrow can improve anything: the distances are the shortest.", vars(), V());
      res = "[" + gxOrd(ns).filter((n) => dist[n] !== Infinity).map((n) => `('${n}', ${dist[n]})`).join(", ") + "]";
    } else res = "None";
    T.s("call", `print shows <b>${esc8(res)}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const ns = gxNames(s.es), cls = {}, ecls = {}, sub = {};
    ns.forEach((n) => {
      sub[n] = s.dist[n] == null ? "∞" : String(s.dist[n]);
      if (s.dist[n] != null) cls[n] = "done";
    });
    Object.entries(s.via).forEach(([b, a]) => ecls[a + "|" + b] = "good");
    if (s.at >= 0) {
      const [a, b] = s.es[s.at];
      ecls[a + "|" + b] = s.better ? s.phase === "check" ? "gone" : "on" : "p";
      cls[b] = (cls[b] || "") + (s.better ? " val" : "");
      cls[a] = (cls[a] || "") + " cur";
    }
    const tape = alCells(s.es.map((e) => `${e[0]}→${e[1]}`), { cls: s.at >= 0 ? { [s.at]: "cur" } : {}, label: "Arrows, checked in this order every round", small: 1 });
    return `<div class="lx-wrap"><p class="lx-note">${s.phase === "run" ? `round <b>${s.round}</b>` : "final check for a negative loop"}</p>${gxScene(ns, s.es, { cls, ecls, sub, directed: true, label: "Weighted arrows with the best distance so far under each node" })}${tape}</div>`;
  },
  count: (I) => {
    const es = gxW(I.edges), ns = gxNames(es), dist = {};
    ns.forEach((n) => dist[n] = Infinity);
    dist[I.start] = 0;
    let edge = 0;
    for (let r = 1; r <= ns.length - 1; r++) {
      let ch = false;
      for (const [a, b, w] of es) {
        edge++;
        if (dist[a] + w < dist[b]) {
          dist[b] = dist[a] + w;
          ch = true;
        }
      }
      if (!ch) break;
    }
    for (const [a, b, w] of es) {
      edge++;
      if (dist[a] + w < dist[b]) break;
    }
    return { edge };
  }
});
var FW_RE = /^\s*[A-E]-[A-E]:\d{1,2}(\s*,\s*[A-E]-[A-E]:\d{1,2}){0,11}\s*$/;
alDef({
  id: "floyd",
  group: "Graphs",
  title: "Floyd-Warshall: every shortest path",
  blurb: "A table of the best known distance between every pair. Allow one more node, k, as a stop-over: any pair that is cheaper going through k gets updated. After every node has had a turn, the table is complete.",
  time: "O(V³)",
  space: "O(V²)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Three nested loops over the V nodes: V³ comparisons, whatever the edges. The table has V² cells. Good for small, dense graphs when you need all pairs at once.",
  inputs: [{ k: "edges", label: "Arrows with weights (A-B:4, letters A to E)", type: "str", def: "A-B:3, B-C:2, A-C:8, C-D:1, D-A:2, B-D:7", max: 120, re: FW_RE, reMsg: "write each arrow like A-B:4, using the letters A to E and weights from 0 to 99" }],
  check: (I) => gxWCheck(I),
  rand: () => {
    const ns = "ABCD".split(""), es = [], s = /* @__PURE__ */ new Set();
    for (let i = 0; i < 6; i++) {
      const a = ns[Math.floor(Math.random() * 4)], b = ns[Math.floor(Math.random() * 4)], k = a < b ? a + b : b + a;
      if (a !== b && !s.has(k)) {
        s.add(k);
        es.push([a, b, 1 + Math.floor(Math.random() * 9)]);
      }
    }
    if (!es.length) es.push(["A", "B", 3]);
    return { edges: gxStr(es) };
  },
  src: `
def floyd(names, edges):
    n = len(names)                 #@init
    idx = {x: i for i, x in enumerate(names)}
    d = [[0 if i == j else float("inf") for j in range(n)] for i in range(n)]
    for a, b, w in edges:
        d[idx[a]][idx[b]] = w
    for k in range(n):             #@k
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]   #@set
    return d                       #@ret

names = ["A", "B", "C", "D"]       #@call
edges = [("A", "B", 3), ("B", "C", 2), ("A", "C", 8), ("C", "D", 1), ("D", "A", 2), ("B", "D", 7)]
print(floyd(names, edges))`,
  call: (I) => `names = ${gxSL(gxNames(gxW(I.edges))).replace(/'/g, '"')}
edges = ${gxPyE(gxW(I.edges))}
print(floyd(names, edges))`,
  java: `
import java.util.*;

public class Main {
    static final long INF = Long.MAX_VALUE / 4;

    static long[][] floyd(List<String> names, String[][] edges) {
        int n = names.size();                         //@init
        long[][] d = new long[n][n];
        for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) d[i][j] = i == j ? 0 : INF;
        for (String[] e : edges) d[names.indexOf(e[0])][names.indexOf(e[1])] = Long.parseLong(e[2]);
        for (int k = 0; k < n; k++) {                 //@k
            for (int i = 0; i < n; i++) {
                for (int j = 0; j < n; j++) {
                    if (d[i][k] + d[k][j] < d[i][j]) {
                        d[i][j] = d[i][k] + d[k][j];  //@set
                    }
                }
            }
        }
        return d;                                     //@ret
    }

    static String show(long[][] d) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < d.length; i++) {
            sb.append(i > 0 ? ", [" : "[");
            for (int j = 0; j < d.length; j++) sb.append(j > 0 ? ", " : "").append(d[i][j] >= INF ? "inf" : String.valueOf(d[i][j]));
            sb.append("]");
        }
        return sb.append("]").toString();
    }

    public static void main(String[] args) {
        System.out.println(show(floyd(List.of("A", "B", "C", "D"), new String[][]{{"A", "B", "3"}, {"B", "C", "2"}, {"A", "C", "8"}, {"C", "D", "1"}, {"D", "A", "2"}, {"B", "D", "7"}})));   //@call
    }
}`,
  jcall: (I) => `System.out.println(show(floyd(List.of(${gxNames(gxW(I.edges)).map((n) => `"${n}"`).join(", ")}), ${gxJE(gxW(I.edges))})));`,
  pseudo: `
function floyd(names, edges)
    d ← 0 on the diagonal, the arrow weights, ∞ elsewhere    #@init
    for each stop-over node k                #@k
        for every pair (i, j)
            if going i → k → j is shorter
                d[i][j] ← d[i][k] + d[k][j]  #@set
    return d                                 #@ret

print the table                              #@call`,
  trace(I, T) {
    const es = gxW(I.edges), ns = gxNames(es), n = ns.length, d = ns.map((_, i) => ns.map((_2, j) => i === j ? 0 : Infinity));
    es.forEach(([a, b, w]) => {
      d[ns.indexOf(a)][ns.indexOf(b)] = w;
    });
    let k = null, cell = null, fresh = [];
    const V = (x = {}) => Object.assign({ es, ns, d: d.map((r) => r.map((v) => v === Infinity ? null : v)), k, cell, fresh: [...fresh] }, x);
    const f = (v) => v === Infinity ? "∞" : String(v);
    const vars = () => ({ k: k == null ? "—" : ns[k], cell: cell ? `${ns[cell[0]]} → ${ns[cell[1]]}` : "—" });
    T.s("init", "Start with the arrows themselves: 0 from a node to itself, the weight where there is an arrow, ∞ where there is none.", vars(), V());
    for (k = 0; k < n; k++) {
      cell = null;
      fresh = [];
      T.s("k", `Allow ${ns[k]} as a stop-over. Check every pair: is going through ${ns[k]} shorter? (row ${ns[k]} and column ${ns[k]} are the two halves of that trip)`, vars(), V());
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        T.op("cmp");
        if (d[i][k] + d[k][j] < d[i][j]) {
          const was = d[i][j];
          d[i][j] = d[i][k] + d[k][j];
          T.op("dp");
          cell = [i, j];
          fresh.push(i + "-" + j);
          T.s("set", `${ns[i]} → ${ns[k]} → ${ns[j]} costs ${f(d[i][k])} + ${f(d[k][j])} = ${d[i][j]}, better than ${f(was)}.`, vars(), V());
        }
      }
    }
    k = null;
    cell = null;
    fresh = [];
    const res = "[" + d.map((r) => "[" + r.map((v) => v === Infinity ? "inf" : String(v)).join(", ") + "]").join(", ") + "]";
    T.s("ret", "Every node has been a stop-over: each cell now holds the shortest distance from its row to its column.", vars(), V());
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const head = `<div class="lx-rowl"><i></i>${alCells(s.ns, { noIdx: 1, small: 1, label: "to", cls: Object.fromEntries(s.ns.map((_, j) => [j, j === s.k ? "cur" : "dim"])) })}</div>`;
    const rows = s.d.map((row, r) => {
      const cls2 = {};
      row.forEach((_, c) => {
        if (s.k != null && (r === s.k || c === s.k)) cls2[c] = "seen";
        if (s.fresh.includes(r + "-" + c)) cls2[c] = "found";
      });
      if (s.cell && s.cell[0] === r) {
        cls2[s.cell[1]] = "found cur";
        if (s.k != null) {
          cls2[s.k] = "from";
        }
      }
      if (s.cell && s.k != null && r === s.k) cls2[s.cell[1]] = "from";
      return `<div class="lx-rowl"><i>${esc8(s.ns[r])}</i>${alCells(row.map((v) => v == null ? "∞" : v), { cls: cls2, keys: row.map((_, c) => `fw${r}-${c}`), noIdx: 1, small: 1, label: "From " + s.ns[r] })}</div>`;
    });
    const cls = {};
    if (s.k != null) cls[s.ns[s.k]] = "cur";
    if (s.cell) {
      cls[s.ns[s.cell[0]]] = (cls[s.ns[s.cell[0]]] || "") + " val";
      cls[s.ns[s.cell[1]]] = (cls[s.ns[s.cell[1]]] || "") + " val";
    }
    return `<div class="lx-wrap">${gxScene(s.ns, s.es, { cls, directed: true, label: "Weighted arrows", scale: 0.7 })}<p class="lx-note">${s.k == null ? "distance table (rows: from, columns: to)" : `stop-over: <b>${s.ns[s.k]}</b>`}</p><div class="lx-grid">${head}${rows.join("")}</div></div>`;
  },
  count: (I) => {
    const es = gxW(I.edges), ns = gxNames(es), n = ns.length, d = ns.map((_, i) => ns.map((_2, j) => i === j ? 0 : Infinity));
    es.forEach(([a, b, w]) => {
      d[ns.indexOf(a)][ns.indexOf(b)] = w;
    });
    let dp = 0;
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (d[i][k] + d[k][j] < d[i][j]) {
      d[i][j] = d[i][k] + d[k][j];
      dp++;
    }
    const r = { cmp: n * n * n };
    if (dp) r.dp = dp;
    return r;
  }
});
function ufScene(names, parent, o = {}) {
  const kids = {};
  names.forEach((n) => kids[n] = []);
  names.forEach((n) => {
    if (parent[n] !== n) kids[parent[n]].push(n);
  });
  const pos = {};
  let col = 0, dmax = 0;
  const GAP = 62, DY = 78, X0 = 40, Y0 = 40;
  const go = (n, d) => {
    dmax = Math.max(dmax, d);
    if (!kids[n].length) {
      pos[n] = [X0 + col * GAP, Y0 + d * DY];
      col++;
      return;
    }
    kids[n].forEach((c) => go(c, d + 1));
    pos[n] = [(pos[kids[n][0]][0] + pos[kids[n][kids[n].length - 1]][0]) / 2, Y0 + d * DY];
  };
  names.filter((n) => parent[n] === n).forEach((r) => {
    go(r, 0);
    col += 0.4;
  });
  const nodes = names.map((n) => ({ id: "u" + n, k: "g" + n, x: pos[n][0], y: pos[n][1], t: n, kind: "box", w: 42, h: 42, cls: "tn " + ((o.cls || {})[n] || ""), flags: (o.flags || {})[n] || [], top: parent[n] === n ? "root" : "" }));
  const links = names.filter((n) => parent[n] !== n).map((n) => ({ a: "u" + n, b: "u" + parent[n], cls: (o.lcls || {})[n] || "" }));
  return lxScene(nodes, links, { w: Math.max(220, X0 * 2 + (col - 1) * GAP), h: Y0 + dmax * DY + 60, label: o.label || "Union-find forest: each arrow points to the parent" });
}
alDef({
  id: "union-find",
  group: "Graphs",
  title: "Union-find: merge groups",
  blurb: "Every node points to a parent; a group is all the nodes that lead to the same root. find follows the arrows to the root (and shortens them on the way); union points one root at the other.",
  time: "about O(1) per operation (amortised)",
  space: "O(V)",
  ops: "Pointer changes",
  opk: "flip",
  cost: "find walks up to the root; path halving re-points nodes on the way so later walks are shorter. With halving alone, a run of operations averages O(log V) each; adding union by size brings it down to almost O(1). Memory: one parent per node.",
  inputs: [GX_NODES("A B C D E F G"), { k: "edges", label: "Pairs to join", type: "edges", def: "A-B, C-D, B-D, E-F, A-C, F-G", min: 1, max: 10 }],
  check: (I) => {
    const ns = lxTokens(I.nodes);
    if (new Set(ns).size !== ns.length) return "Nodes: list each node once.";
    const bad = gxNames(I.edges).filter((x) => !ns.includes(x));
    return bad.length ? `Pairs: ${bad.join(", ")} is not in the node list.` : "";
  },
  rand: () => {
    const ns = "ABCDEFG".split(""), es = [];
    for (let i = 0; i < 5; i++) {
      const a = ns[Math.floor(Math.random() * 7)];
      let b = ns[Math.floor(Math.random() * 7)];
      if (a === b) b = ns[(ns.indexOf(a) + 1) % 7];
      es.push([a, b]);
    }
    return { nodes: ns.join(" "), edges: gxStr(es) };
  },
  src: `
def find(parent, x):
    while parent[x] != x:          #@walk
        parent[x] = parent[parent[x]]   #@halve
        x = parent[x]
    return x                       #@root

def union(parent, a, b):
    ra, rb = find(parent, a), find(parent, b)   #@find
    if ra == rb:                   #@same
        return False
    parent[ra] = rb                #@link
    return True

nodes = ["A", "B", "C", "D", "E", "F", "G"]   #@call
pairs = [("A", "B"), ("C", "D"), ("B", "D"), ("E", "F"), ("A", "C"), ("F", "G")]
parent = {n: n for n in nodes}
groups = len(nodes)
for a, b in pairs:
    if union(parent, a, b):
        groups -= 1
print(groups)`,
  call: (I) => `nodes = [${lxTokens(I.nodes).map((x) => `"${x}"`).join(", ")}]
pairs = ${gxPyE(I.edges)}
parent = {n: n for n in nodes}
groups = len(nodes)
for a, b in pairs:
    if union(parent, a, b):
        groups -= 1
print(groups)`,
  java: `
import java.util.*;

public class Main {
    static String find(Map<String, String> parent, String x) {
        while (!parent.get(x).equals(x)) {            //@walk
            parent.put(x, parent.get(parent.get(x))); //@halve
            x = parent.get(x);
        }
        return x;                                     //@root
    }

    static boolean union(Map<String, String> parent, String a, String b) {
        String ra = find(parent, a), rb = find(parent, b);   //@find
        if (ra.equals(rb)) return false;              //@same
        parent.put(ra, rb);                           //@link
        return true;
    }

    public static void main(String[] args) {
        String[] nodes = {"A", "B", "C", "D", "E", "F", "G"}; Map<String, String> parent = new HashMap<>(); for (String n : nodes) parent.put(n, n); int groups = nodes.length; for (String[] p : new String[][]{{"A", "B"}, {"C", "D"}, {"B", "D"}, {"E", "F"}, {"A", "C"}, {"F", "G"}}) if (union(parent, p[0], p[1])) groups--; System.out.println(groups);   //@call
    }
}`,
  jcall: (I) => `String[] nodes = {${lxTokens(I.nodes).map((x) => `"${x}"`).join(", ")}}; Map<String, String> parent = new HashMap<>(); for (String n : nodes) parent.put(n, n); int groups = nodes.length; for (String[] p : ${gxJE(I.edges)}) if (union(parent, p[0], p[1])) groups--; System.out.println(groups);`,
  pseudo: `
function find(x)
    while x is not its own parent            #@walk
        point x at its grandparent, move up  #@halve
    return x: the root                       #@root

function union(a, b)
    ra ← find(a), rb ← find(b)               #@find
    if ra = rb: already together, return false    #@same
    point ra at rb, return true              #@link

join every pair, counting the groups that merge   #@call`,
  trace(I, T) {
    const ns = lxTokens(I.nodes), parent = {};
    ns.forEach((n) => parent[n] = n);
    let groups = ns.length, pair = null, x = null, hot = null, roots = null;
    const V = (y = {}) => Object.assign({ ns, parent: Object.assign({}, parent), pair, x, hot, roots, groups }, y);
    const vars = () => ({ pair: pair ? `(${pair[0]}, ${pair[1]})` : "—", x: x || "—", groups });
    const find = (s, who) => {
      x = s;
      for (; ; ) {
        const top = parent[x] === x;
        T.s("walk", top ? `${x} points to itself: it is the root of ${who}'s group.` : `${x} points to ${parent[x]}: not the root yet.`, vars(), V());
        if (top) break;
        const gp = parent[parent[x]];
        if (gp !== parent[x]) {
          parent[x] = gp;
          T.op("flip");
          hot = x;
        } else hot = null;
        T.s("halve", hot ? `Shortcut: point ${x} at its grandparent ${gp}, then step up to ${gp}.` : `${parent[x]} is the root, so step up to it.`, vars(), V());
        hot = null;
        x = parent[x];
      }
      T.s("root", `find(${s}) = ${x}.`, vars(), V());
      return x;
    };
    for (const [a, b] of I.edges) {
      pair = [a, b];
      roots = null;
      x = null;
      const ra = find(a, a), rb = find(b, b);
      roots = [ra, rb];
      x = null;
      T.s("find", `${a} belongs to the group rooted at ${ra}; ${b} to the group rooted at ${rb}.`, vars(), V());
      T.s("same", ra === rb ? `Same root: ${a} and ${b} are already in one group.` : "Different roots: two groups to merge.", vars(), V());
      if (ra === rb) continue;
      parent[ra] = rb;
      T.op("flip");
      groups--;
      hot = ra;
      T.s("link", `Point root ${ra} at ${rb}. ${ra}'s whole group joins ${rb}'s. ${groups} group${groups > 1 ? "s" : ""} left.`, vars(), V());
      hot = null;
    }
    pair = null;
    roots = null;
    x = null;
    T.s("call", `print shows <b>${groups}</b>.`, vars(), V());
    return String(groups);
  },
  view(s) {
    const cls = {}, flags = {}, lcls = {};
    if (s.pair) {
      cls[s.pair[0]] = "val";
      cls[s.pair[1]] = "val";
    }
    if (s.roots) s.roots.forEach((r) => cls[r] = "hit");
    if (s.x) {
      cls[s.x] = "cur";
      flags[s.x] = ["x"];
    }
    if (s.hot) lcls[s.hot] = "new on";
    return `<div class="lx-wrap"><p class="lx-note">${s.pair ? `joining <b>${s.pair[0]}</b> and <b>${s.pair[1]}</b> · ` : ""}groups: <b>${s.groups}</b></p>${ufScene(s.ns, s.parent, { cls, flags, lcls })}</div>`;
  },
  count: (I) => {
    const ns = lxTokens(I.nodes), p = {};
    ns.forEach((n) => p[n] = n);
    let flip = 0;
    const find = (x) => {
      while (p[x] !== x) {
        const gp = p[p[x]];
        if (gp !== p[x]) {
          p[x] = gp;
          flip++;
        }
        x = p[x];
      }
      return x;
    };
    for (const [a, b] of I.edges) {
      const ra = find(a), rb = find(b);
      if (ra !== rb) {
        p[ra] = rb;
        flip++;
      }
    }
    return flip ? { flip } : {};
  }
});
var hqHeapify = (h, lt) => {
  for (let i = (h.length >> 1) - 1; i >= 0; i--) hqUp(h, i, lt);
};
alDef({
  id: "prim",
  group: "Graphs",
  title: "Prim's minimum spanning tree",
  blurb: "Grow one tree from a start node. Keep every edge that leaves the tree in a heap, and always add the cheapest one that reaches a new node.",
  time: "O(E log E)",
  space: "O(E)",
  ops: "Edge checks",
  opk: "edge",
  cost: "Every edge can be pushed once from each end and popped once: O(E log E) heap work. An edge whose far end is already in the tree is thrown away when popped.",
  inputs: [GX_WIN("A-B:4, A-C:2, B-C:1, B-D:5, C-D:8, C-E:10, D-E:2, D-F:6, E-F:3"), { k: "start", label: "Start", type: "name", def: "A" }],
  check: (I) => gxWCheck(I) || (gxNames(gxW(I.edges)).includes(I.start) ? "" : `${I.start} is not in the graph.`),
  rand: () => ({ edges: gxWRand(6, 9, 1, 9), start: "A" }),
  src: `
import heapq

def prim(graph, start):
    seen = {start}                 #@init
    pq = [(w, start, nb) for nb, w in graph[start]]
    heapq.heapify(pq)
    total = 0
    while pq:                      #@loop
        w, a, b = heapq.heappop(pq)   #@pop
        if b in seen:              #@skip
            continue
        seen.add(b)                #@take
        total += w
        for nb, w2 in graph[b]:
            if nb not in seen:     #@push
                heapq.heappush(pq, (w2, b, nb))
    return total                   #@ret

edges = [("A", "B", 4), ("A", "C", 2), ("B", "C", 1), ("B", "D", 5), ("C", "D", 8), ("C", "E", 10), ("D", "E", 2), ("D", "F", 6), ("E", "F", 3)]   #@call
${GX_PY_WBUILD}
print(prim(graph, "A"))`,
  call: (I) => `edges = ${gxPyE(gxW(I.edges))}
${GX_PY_WBUILD}
print(prim(graph, "${I.start}"))`,
  java: `
import java.util.*;

public class Main {
${GX_J_WBUILD}

    static int prim(Map<String, List<String[]>> graph, String start) {
        Set<String> seen = new HashSet<>(Set.of(start));   //@init
        PriorityQueue<String[]> pq = new PriorityQueue<>((x, y) -> Integer.parseInt(x[0]) != Integer.parseInt(y[0]) ? Integer.parseInt(x[0]) - Integer.parseInt(y[0]) : (x[1] + x[2]).compareTo(y[1] + y[2]));
        for (String[] e : graph.get(start)) pq.add(new String[]{e[1], start, e[0]});
        int total = 0;
        while (!pq.isEmpty()) {                       //@loop
            String[] t = pq.poll();                   //@pop
            if (seen.contains(t[2])) continue;        //@skip
            seen.add(t[2]);                           //@take
            total += Integer.parseInt(t[0]);
            for (String[] e : graph.get(t[2])) {
                if (!seen.contains(e[0])) pq.add(new String[]{e[1], t[2], e[0]});   //@push
            }
        }
        return total;                                 //@ret
    }

    public static void main(String[] args) {
        System.out.println(prim(build(new String[][]{{"A", "B", "4"}, {"A", "C", "2"}, {"B", "C", "1"}, {"B", "D", "5"}, {"C", "D", "8"}, {"C", "E", "10"}, {"D", "E", "2"}, {"D", "F", "6"}, {"E", "F", "3"}}), "A"));   //@call
    }
}`,
  jcall: (I) => `System.out.println(prim(build(${gxJE(gxW(I.edges))}), "${I.start}"));`,
  pseudo: `
function prim(graph, start)
    tree ← {start}, heap ← start's edges     #@init
    while the heap is not empty              #@loop
        (w, a, b) ← the cheapest edge        #@pop
        if b is already in the tree: skip    #@skip
        add b to the tree, total ← total + w #@take
        push b's edges that lead outside     #@push
    return total                             #@ret

print prim(graph, start)                     #@call`,
  trace(I, T) {
    const es = gxW(I.edges), ns = gxNames(es), g = gxAdj(ns, es), seen = /* @__PURE__ */ new Set([I.start]), tree = [];
    let total = 0, cur = null, fly = null, b = null;
    let pid = 0;
    const pq = g[I.start].map(([nb, w]) => ({ k: [w, I.start, nb], id: "p" + pid++ }));
    hqHeapify(pq, hqLt);
    T.op("push", pq.length);
    const V = (x = {}) => Object.assign({ es, seen: [...seen], tree: [...tree], total, cur, b, pq: pq.map((z) => ({ t: `${z.k[0]} ${z.k[1]}${z.k[2]}`, id: z.id })), fly }, x);
    const vars = () => ({ total, heap: "[" + pq.map((z) => `(${z.k[0]}, '${z.k[1]}', '${z.k[2]}')`).join(", ") + "]" });
    T.s("init", `The tree starts as just ${I.start}. Its ${pq.length} edges go into the heap, cheapest on top.`, vars(), V());
    for (; ; ) {
      cur = null;
      b = null;
      T.s("loop", pq.length ? `${pq.length} edge${pq.length > 1 ? "s" : ""} in the heap.` : "The heap is empty.", vars(), V());
      if (!pq.length) break;
      const t = hqPop(pq, hqLt);
      T.op("pop");
      const [w, a, bb] = t.k;
      cur = [a, bb, w];
      b = bb;
      T.s("pop", `The cheapest edge leaving the tree is ${a}–${bb} (${w}).`, vars(), V());
      T.op("edge");
      T.s("skip", seen.has(bb) ? `${bb} is already in the tree, so this edge would make a loop. Throw it away.` : `${bb} is not in the tree yet.`, vars(), V({ dup: seen.has(bb) }));
      if (seen.has(bb)) continue;
      seen.add(bb);
      total += w;
      tree.push(a + "|" + bb);
      T.s("take", `Add ${bb} with edge ${a}–${bb}. The tree weighs ${total} so far.`, vars(), V());
      for (const [nb, w2] of g[bb]) {
        if (seen.has(nb)) continue;
        hqPush(pq, { k: [w2, bb, nb], id: "p" + pid }, hqLt);
        T.op("push");
        fly = [{ from: "g" + nb, to: "hpp" + pid, text: String(w2) }];
        pid++;
        T.s("push", `Edge ${bb}–${nb} (${w2}) now leaves the tree: push it.`, vars(), V());
        fly = null;
      }
    }
    T.s("ret", `Every node reachable from ${I.start} is in the tree. Total weight ${total}.`, vars(), V());
    T.s("call", `print shows <b>${total}</b>.`, vars(), V());
    return String(total);
  },
  view(s) {
    const ns = gxNames(s.es), cls = {}, ecls = {};
    s.seen.forEach((x) => cls[x] = "done");
    s.tree.forEach((k) => ecls[k] = "good");
    if (s.cur) {
      ecls[s.cur[0] + "|" + s.cur[1]] = s.dup ? "gone" : "on";
      cls[s.cur[1]] = (cls[s.cur[1]] || "") + " cur";
    }
    return `<div class="lx-wrap"><p class="lx-note">tree weight so far: <b>${s.total}</b></p>${gxScene(ns, s.es, { cls, ecls, label: "Weighted graph: the growing tree in green" })}${s.pq.length ? hpScene(s.pq, { w: 56, gap: 66, topName: "cheapest", label: "Heap of edges leaving the tree" }) : '<p class="lx-note">the heap is empty</p>'}${scFly(s.fly)}</div>`;
  },
  count: (I) => {
    const es = gxW(I.edges), ns = gxNames(es), g = gxAdj(ns, es), seen = /* @__PURE__ */ new Set([I.start]);
    const pq = g[I.start].map(([nb, w]) => ({ k: [w, I.start, nb] }));
    hqHeapify(pq, hqLt);
    let push = pq.length, pop = 0, edge = 0;
    while (pq.length) {
      const [, , b] = hqPop(pq, hqLt).k;
      pop++;
      edge++;
      if (seen.has(b)) continue;
      seen.add(b);
      for (const [nb, w2] of g[b]) if (!seen.has(nb)) {
        hqPush(pq, { k: [w2, b, nb] }, hqLt);
        push++;
      }
    }
    const r = { edge, pop };
    if (push) r.push = push;
    return r;
  }
});
alDef({
  id: "kruskal",
  group: "Graphs",
  title: "Kruskal's minimum spanning tree",
  blurb: "Sort all edges from cheapest to dearest. Take each one unless its two ends are already connected; union-find answers that question quickly.",
  time: "O(E log E)",
  space: "O(V + E)",
  ops: "Edge checks",
  opk: "edge",
  cost: "Sorting the E edges costs O(E log E); each edge then costs two finds, almost O(1) each. The sorted copy of the edges takes E slots and the forest needs one parent per node: O(V + E) memory.",
  inputs: [GX_WIN("A-B:4, A-C:2, B-C:1, B-D:5, C-D:8, C-E:10, D-E:2, D-F:6, E-F:3")],
  check: (I) => gxWCheck(I),
  rand: () => ({ edges: gxWRand(6, 9, 1, 9) }),
  src: `
def find(parent, x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

def kruskal(names, edges):
    parent = {n: n for n in names} #@init
    total = 0
    for w, a, b in sorted((w, a, b) for a, b, w in edges):   #@pick
        ra, rb = find(parent, a), find(parent, b)
        if ra != rb:               #@cmp
            parent[ra] = rb        #@take
            total += w
    return total                   #@ret

edges = [("A", "B", 4), ("A", "C", 2), ("B", "C", 1), ("B", "D", 5), ("C", "D", 8), ("C", "E", 10), ("D", "E", 2), ("D", "F", 6), ("E", "F", 3)]   #@call
names = []
for a, b, w in edges:
    for n in (a, b):
        if n not in names:
            names.append(n)
print(kruskal(names, edges))`,
  call: (I) => `edges = ${gxPyE(gxW(I.edges))}
names = []
for a, b, w in edges:
    for n in (a, b):
        if n not in names:
            names.append(n)
print(kruskal(names, edges))`,
  java: `
import java.util.*;

public class Main {
    static String find(Map<String, String> parent, String x) {
        while (!parent.get(x).equals(x)) {
            parent.put(x, parent.get(parent.get(x)));
            x = parent.get(x);
        }
        return x;
    }

    static int kruskal(List<String> names, String[][] edges) {
        Map<String, String> parent = new HashMap<>(); //@init
        for (String n : names) parent.put(n, n);
        int total = 0;
        List<String[]> sorted = new ArrayList<>(Arrays.asList(edges));
        sorted.sort((x, y) -> Integer.parseInt(x[2]) != Integer.parseInt(y[2]) ? Integer.parseInt(x[2]) - Integer.parseInt(y[2]) : x[0].compareTo(y[0]) != 0 ? x[0].compareTo(y[0]) : x[1].compareTo(y[1]));
        for (String[] e : sorted) {                   //@pick
            String ra = find(parent, e[0]), rb = find(parent, e[1]);
            if (!ra.equals(rb)) {                     //@cmp
                parent.put(ra, rb);                   //@take
                total += Integer.parseInt(e[2]);
            }
        }
        return total;                                 //@ret
    }

    public static void main(String[] args) {
        String[][] edges = new String[][]{{"A", "B", "4"}, {"A", "C", "2"}, {"B", "C", "1"}, {"B", "D", "5"}, {"C", "D", "8"}, {"C", "E", "10"}, {"D", "E", "2"}, {"D", "F", "6"}, {"E", "F", "3"}}; List<String> names = new ArrayList<>(); for (String[] e : edges) for (String n : new String[]{e[0], e[1]}) if (!names.contains(n)) names.add(n); System.out.println(kruskal(names, edges));   //@call
    }
}`,
  jcall: (I) => `String[][] edges = ${gxJE(gxW(I.edges))}; List<String> names = new ArrayList<>(); for (String[] e : edges) for (String n : new String[]{e[0], e[1]}) if (!names.contains(n)) names.add(n); System.out.println(kruskal(names, edges));`,
  pseudo: `
function kruskal(names, edges)
    every node is its own group              #@init
    for each edge, cheapest first            #@pick
        if its ends are in different groups  #@cmp
            join the groups, keep the edge   #@take
    return the total weight                  #@ret

print kruskal(names, edges)                  #@call`,
  trace(I, T) {
    const es = gxW(I.edges), ns = gxNames(es), parent = {};
    ns.forEach((n) => parent[n] = n);
    const sorted = es.map(([a, b, w]) => [w, a, b]).sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0) || (x[2] < y[2] ? -1 : x[2] > y[2] ? 1 : 0));
    const find = (x) => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };
    const tree = [], dropped = [];
    let total = 0, at = -1, ok = null;
    const V = (x = {}) => Object.assign({ es, sorted, parent: Object.assign({}, parent), tree: [...tree], dropped: [...dropped], total, at, ok }, x);
    const vars = () => ({ edge: at < 0 || at >= sorted.length ? "—" : `(${sorted[at].join(", ")})`.replace(/, ([A-H])/g, ", '$1'"), total });
    T.s("init", `Each of the ${ns.length} nodes starts in its own group. The ${es.length} edges are sorted, cheapest first.`, vars(), V());
    sorted.forEach(([w, a, b], i) => {
      at = i;
      ok = null;
      T.s("pick", `Next cheapest edge: ${a}–${b} (${w}).`, vars(), V());
      const ra = find(a), rb = find(b);
      T.op("edge");
      ok = ra !== rb;
      T.s("cmp", ok ? `${a} and ${b} are in different groups: this edge joins them without making a loop.` : `${a} and ${b} are already connected: this edge would make a loop. Skip it.`, vars(), V());
      if (ok) {
        parent[ra] = rb;
        total += w;
        tree.push(a + "|" + b);
        T.s("take", `Keep ${a}–${b}. Total weight ${total}.`, vars(), V());
      } else dropped.push(a + "|" + b);
    });
    at = sorted.length;
    ok = null;
    T.s("ret", `${tree.length} edges kept, joining all ${ns.length} nodes${tree.length === ns.length - 1 ? "" : " that can be joined"}.`, vars(), V());
    T.s("call", `print shows <b>${total}</b>.`, vars(), V());
    return String(total);
  },
  view(s) {
    const ns = gxNames(s.es), ecls = {}, cls = {};
    s.dropped.forEach((k) => ecls[k] = "dim");
    s.tree.forEach((k) => {
      ecls[k] = "good";
      k.split("|").forEach((x) => cls[x] = "done");
    });
    if (s.at >= 0 && s.at < s.sorted.length) {
      const [, a, b] = s.sorted[s.at];
      ecls[a + "|" + b] = s.ok === false ? "gone" : "on";
      cls[a] = (cls[a] || "") + " cur";
      cls[b] = (cls[b] || "") + " cur";
    }
    const ccls = {};
    s.sorted.forEach((e, i) => {
      const k = e[1] + "|" + e[2];
      if (s.tree.includes(k)) ccls[i] = "found";
      else if (s.dropped.includes(k)) ccls[i] = "dim";
    });
    if (s.at >= 0 && s.at < s.sorted.length) ccls[s.at] = "cur";
    return `<div class="lx-wrap"><p class="lx-note">tree weight so far: <b>${s.total}</b></p>${gxScene(ns, s.es, { cls, ecls, label: "Weighted graph: kept edges in green" })}${alCells(s.sorted.map((e) => `${e[1]}${e[2]}:${e[0]}`), { cls: ccls, label: "Edges, cheapest first", small: 1 })}</div>`;
  },
  count: (I) => ({ edge: gxW(I.edges).length })
});

// src/js/26c-9-greedy.js
import { esc as esc9 } from "lr-shell";
function grLanes(o) {
  const U = o.U, X0 = o.X0 || 76, top = o.top || 30, LH = o.lane || 50, n = o.lanes.length, m0 = o.min || 0, X = (t) => X0 + (t - m0) * U;
  const yb = top + n * LH + 6, W = X(o.max) + (o.padR || 34), H = yb + (o.axis === false ? 4 : 30);
  let under = "";
  o.lanes.forEach((L, i) => {
    const y = top + i * LH + LH / 2;
    if (o.laneLines !== false) under += `<line class="lx-tick lx-lane" x1="${X(m0)}" y1="${y}" x2="${X(o.max)}" y2="${y}"/>`;
    if (L) under += `<text class="lx-ll" x="${X0 / 2 - 2}" y="${y + 4}">${lxEsc(L)}</text>`;
  });
  if (o.cap) {
    const [a, b, lane] = o.cap, y = top + lane * LH + LH / 2;
    under += `<rect class="lx-cap" x="${X(a) - 4}" y="${y - 23}" width="${(b - a) * U + 8}" height="46" rx="8"/>`;
  }
  (o.right || []).forEach(([lane, t, x]) => {
    under += `<text class="lx-ll lx-lr" x="${X(x) + 10}" y="${top + lane * LH + LH / 2 + 4}">${lxEsc(t)}</text>`;
  });
  if (o.axis !== false) {
    under += `<line class="lx-tick" x1="${X(m0)}" y1="${yb}" x2="${X(o.max)}" y2="${yb}"/>`;
    for (let t = m0; t <= o.max; t += o.step || 2) under += `<line class="lx-tick" x1="${X(t)}" y1="${yb - 4}" x2="${X(t)}" y2="${yb + 3}"/><text class="lx-ll" x="${X(t)}" y="${yb + 19}">${t}</text>`;
  }
  (o.marks || []).forEach((m) => {
    const x = X(m.t);
    under += `<g class="lx-l ${m.cls || ""}"><path class="lx-mark" d="M${x} ${top - 6} L${x} ${yb}"/></g><text class="lx-ll lx-ml ${m.cls || ""}" x="${x}" y="${top - 12 - (m.y || 0)}">${lxEsc(m.label)}</text>`;
  });
  const nodes = o.boxes.map((b) => ({ id: "b" + b.id, k: b.k || "iv" + b.id, kind: "box", x: X((b.a + b.b) / 2), y: top + b.lane * LH + LH / 2, w: Math.max(0.4, b.b - b.a) * U, h: 34, t: b.t, cls: "iv " + (b.cls || "") }));
  return lxScene(nodes, [], { w: W, h: H, label: o.label, under, key: o.key, scale: o.scale || 0.8 });
}
var grPy = (ps) => "[" + ps.map((p) => `(${p[0]}, ${p[1]})`).join(", ") + "]";
var grJ = (ps) => "new int[][]{" + ps.map((p) => `{${p[0]}, ${p[1]}}`).join(", ") + "}";
function grHours(ps) {
  let lo = Math.min(...ps.map((p) => p[0])), hi = Math.max(...ps.map((p) => p[1]));
  lo -= lo % 2;
  hi += hi % 2;
  if (hi - lo < 6) {
    hi = Math.min(24, lo + 6);
    lo = hi - 6;
  }
  return { min: lo, max: hi, U: Math.min(64, 540 / (hi - lo)), step: hi - lo > 12 ? 2 : 1 };
}
var grSpan = (p) => `${p[0]}–${p[1]}`;
var GR_HOURS = (I) => I.some(([s, e]) => !(s < e && e <= 24)) ? "each one must end after it starts, and by hour 24" : "";
function grRandHours(k) {
  const out = [];
  for (let i = 0; i < k; i++) {
    const s = Math.floor(Math.random() * 20), e = Math.min(24, s + 1 + Math.floor(Math.random() * 4));
    out.push(s + "-" + e);
  }
  return out.join(", ");
}
var grDistinct = (a) => new Set(a).size === a.length;
alDef({
  id: "coin-greedy",
  group: "Greedy",
  title: "Make change: biggest coin first",
  blurb: "Pay an amount with as few coins as possible by always grabbing the biggest coin that still fits.",
  time: "O(k log k + c)",
  space: "O(c)",
  ops: "Comparisons",
  opk: "cmp",
  cost: 'Sorting k coin types costs O(k log k). Then each "does it fit?" check either takes a coin (at most c of those, c = coins paid) or moves on to the next type (k of those): k + c comparisons.',
  inputs: [{ k: "coins", label: "Coin types", type: "ints", def: "1, 2, 5, 10, 20, 50", min: 1, max: 6, lo: 1, hi: 99 }, { k: "amount", label: "Amount to pay", type: "int", def: "47", lo: 1, hi: 60 }],
  check: (I) => !grDistinct(I.coins) ? "Coin types: list each coin once." : !I.coins.includes(1) ? "Coin types: include a 1, so every amount can be paid." : "",
  rand: () => ({ coins: ["1, 2, 5, 10, 20, 50", "1, 5, 10, 25", "1, 2, 5", "1, 3, 4", "1, 7, 10"][Math.floor(Math.random() * 5)], amount: String(5 + Math.floor(Math.random() * 56)) }),
  src: `
def make_change(coins, amount):
    coins = sorted(coins, reverse=True)    #@sort
    used = []                              #@init
    for c in coins:                        #@loop
        while amount >= c:                 #@cmp
            amount -= c                    #@take
            used.append(c)
    return used                            #@ret

print(make_change([1, 2, 5, 10, 20, 50], 47))   #@call`,
  call: (I) => `print(make_change(${pyList(I.coins)}, ${I.amount}))`,
  java: `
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
  jcall: (I) => `System.out.println(makeChange(${jArr(I.coins)}, ${I.amount}));`,
  pseudo: `
function make_change(coins, amount)
    sort coins, biggest first               #@sort
    used ← empty list                       #@init
    for each coin c                         #@loop
        while c still fits in amount        #@cmp
            pay c: amount ← amount − c      #@take
    return used                             #@ret

print make_change(coins, amount)            #@call`,
  trace(I, T) {
    const cs = [...I.coins].sort((a, b) => b - a), used = [];
    let amount = I.amount, cur = null, fits = null, fly = null;
    const V = (x = {}) => Object.assign({ coins: I.coins, cs: x.sorted === false ? I.coins : cs, used: [...used], amount, cur, fits, fly, start: I.amount }, x);
    const vars = () => ({ amount, c: cur == null ? "—" : cur, used: pyList(used) });
    T.s("sort", "Line the coins up from biggest to smallest. The greedy rule: always try the biggest one first.", vars(), V());
    T.s("init", `Nothing paid yet. ${amount} still to pay.`, vars(), V());
    for (const c of cs) {
      cur = c;
      fits = null;
      T.s("loop", `Pick up the ${c} coin.`, vars(), V());
      while (true) {
        T.op("cmp");
        fits = amount >= c;
        T.s("cmp", fits ? `${c} fits into the ${amount} still to pay.` : amount ? `${c} is more than the ${amount} still to pay. Put it down and try a smaller coin.` : "Nothing left to pay.", vars(), V());
        if (!fits) break;
        amount -= c;
        used.push(c);
        fly = [{ from: "c" + c, to: "u" + (used.length - 1), text: String(c) }];
        T.s("take", `Pay with a ${c}. ${amount} left.`, vars(), V());
        fly = null;
      }
    }
    cur = null;
    fits = null;
    T.s("ret", `All paid with ${used.length} coin${used.length === 1 ? "" : "s"}. The choice at each moment was simply "the biggest that fits".`, vars(), V());
    T.s("call", `print shows <b>${pyList(used)}</b>.`, vars(), V());
    return pyList(used);
  },
  view(s) {
    const nodes = s.cs.map((c, i) => ({
      id: "c" + c,
      k: "c" + c,
      kind: "box",
      x: 56 + i * 84,
      y: 44,
      w: 58,
      h: 58,
      t: c,
      cls: "coin" + (c === s.cur ? s.fits === false ? " cur dim" : " cur" : s.cur != null && c > s.cur ? " dim" : "")
    }));
    const W = 56 + Math.max(1, s.cs.length) * 84 - 26;
    return `<div class="lx-wrap">${lxScene(nodes, [], { w: W, h: 92, label: "Coin types, biggest first", scale: 0.8 })}<div class="sc-chips">${scChip("left", "still to pay", s.amount, s.amount ? "" : "good")}${scChip("count", "coins used", s.used.length)}</div>${lxOut("paid", s.used, { keys: s.used.map((_, i) => "u" + i), fresh: !!s.fly })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ coins: [1, 2, 5, 10, 20, 50], amount: n, n }),
  count: (I) => {
    let a = I.amount, c = 0;
    for (const x of [...I.coins].sort((p, q) => q - p)) {
      while (true) {
        c++;
        if (a < x) break;
        a -= x;
      }
    }
    return { cmp: c };
  }
});
alDef({
  id: "rooms",
  group: "Greedy",
  title: "Meeting rooms: reuse the room that frees up first",
  blurb: "Give every meeting a room, reusing a room as soon as it is free, and count how many rooms you need.",
  time: "O(n log n)",
  space: "O(n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Sorting the meetings costs O(n log n). Then each meeting does one comparison with the earliest free time and one heap step of O(log n): n comparisons, O(n log n) in all.",
  inputs: [{ k: "meetings", label: "Meetings (start-end, hours)", type: "pairs", def: "9-11, 10-12, 11-13, 9-10, 13-15, 12-14", min: 1, max: 8 }],
  check: (I) => {
    const e = GR_HOURS(I.meetings);
    return e ? "Meetings: " + e + "." : "";
  },
  rand: () => ({ meetings: grRandHours(4 + Math.floor(Math.random() * 4)) }),
  src: `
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
  call: (I) => `print(min_rooms(${grPy(I.meetings)}))`,
  java: `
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
  jcall: (I) => `System.out.println(minRooms(${grJ(I.meetings)}));`,
  pseudo: `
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
  trace(I, T) {
    const ms = I.meetings.map((p, i) => ({ id: i, s: p[0], e: p[1] }));
    const order = [...ms].sort((a, b) => a.s - b.s || a.e - b.e);
    let q = ms.map((m) => m.id), cur = null, marks = [], fly = null, rooms = 0, ok = null;
    const placed = {}, ends = [];
    const V = (x = {}) => Object.assign({ ms, q: [...q], placed: Object.assign({}, placed), heap: ends.map((z) => ({ e: z.k[0], room: z.room })), rooms, cur, marks, fly, ok }, x);
    const vars = () => ({ start: cur == null ? "—" : ms[cur].s, end: cur == null ? "—" : ms[cur].e, ends: pyList(ends.map((z) => z.k[0])) });
    q = order.map((m) => m.id);
    T.s("sort", "Line the meetings up by start time, earliest first. Watch the waiting line reorder.", vars(), V());
    T.s("init", "No rooms yet. The heap will keep the time each room becomes free, smallest on top.", vars(), V());
    for (const m of order) {
      cur = m.id;
      ok = null;
      marks = [{ t: m.s, label: "starts " + m.s, cls: "on" }];
      T.s("loop", `Next in line: the meeting from ${m.s} to ${m.e}.`, vars(), V());
      T.op("cmp");
      const free = ends.length ? ends[0].k[0] : null;
      ok = free != null && free <= m.s;
      if (free != null) marks = [{ t: m.s, label: "starts " + m.s, cls: "on" }, { t: free, label: "free at " + free, cls: ok ? "good" : "bad", y: free === m.s ? 14 : 0 }];
      T.s("cmp", free == null ? "There are no rooms at all yet." : ok ? `Room ${ends[0].room + 1} is the first to free up, at ${free}. That is not after ${m.s}, so it is free in time.` : `Even the first room to free up is busy until ${free}, after ${m.s}. Every room is busy.`, vars(), V());
      q = q.filter((id) => id !== m.id);
      fly = [{ from: "q" + m.id, to: "iv" + m.id, text: grSpan([m.s, m.e]) }];
      if (ok) {
        const r = ends[0].room;
        hqReplace(ends, { k: [m.e], room: r }, hqLt);
        placed[m.id] = r;
        T.s("reuse", `Reuse room ${r + 1}. It is now busy until ${m.e}.`, vars(), V());
      } else {
        const r = rooms++;
        hqPush(ends, { k: [m.e], room: r }, hqLt);
        placed[m.id] = r;
        T.g("aux", rooms);
        T.s("new", `Open room ${r + 1} for it. ${rooms} room${rooms > 1 ? "s" : ""} open now.`, vars(), V());
      }
      fly = null;
    }
    cur = null;
    marks = [];
    ok = null;
    T.s("ret", `${rooms} room${rooms > 1 ? "s are" : " is"} enough. A new room only opened when every room was busy, so you can't do with fewer.`, vars(), V());
    T.s("call", `print shows <b>${rooms}</b>.`, vars(), V());
    return String(rooms);
  },
  view(s) {
    const by = {};
    s.ms.forEach((m) => by[m.id] = m);
    const lanes = dsRange(Math.max(1, s.rooms)).map((i) => "room " + (i + 1));
    const boxes = s.ms.filter((m) => s.placed[m.id] != null).map((m) => ({ id: m.id, a: m.s, b: m.e, lane: s.placed[m.id], t: grSpan([m.s, m.e]), cls: m.id === s.cur ? "cur" : "" }));
    return `<div class="lx-wrap">${lxOut("waiting", s.q.map((id) => grSpan([by[id].s, by[id].e])), { keys: s.q.map((id) => "q" + id) })}` + grLanes(Object.assign(grHours(s.ms.map((m) => [m.s, m.e])), { lanes, boxes, marks: s.marks, label: "Rooms over the day" })) + `${lxTray("Rooms free at (min-heap)", s.heap.map((h) => h.e), { cls: s.heap.length ? { 0: s.ok === false ? "bad" : "found" } : {}, small: 1, noIdx: 1 })}${scFly(s.fly)}</div>`;
  },
  gen: (n, kind) => ({ meetings: dsRange(n).map((i) => kind === "worst" ? [0, 24] : kind === "best" ? [i % 24, i % 24 + 1] : [i % 20, i % 20 + 1 + i * 7 % 4]), n }),
  count: (I) => {
    let rooms = 0;
    const ends = [];
    [...I.meetings].sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach((m) => {
      if (ends.length && ends[0].k[0] <= m[0]) hqReplace(ends, { k: [m[1]] }, hqLt);
      else {
        hqPush(ends, { k: [m[1]] }, hqLt);
        rooms++;
      }
    });
    return { cmp: I.meetings.length, aux: rooms };
  }
});
alDef({
  id: "activity",
  group: "Greedy",
  title: "Activity selection: pick what ends first",
  blurb: "Fit as many activities as you can into one day, never two at once, by always taking the one that finishes soonest.",
  time: "O(n log n)",
  space: "O(n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Sorting by end time costs O(n log n). After that, one comparison per activity: n comparisons.",
  inputs: [{ k: "acts", label: "Activities (start-end, hours)", type: "pairs", def: "1-4, 3-5, 0-6, 5-7, 3-9, 5-9, 6-10, 8-11", min: 1, max: 8 }],
  check: (I) => {
    const e = GR_HOURS(I.acts);
    return e ? "Activities: " + e + "." : "";
  },
  rand: () => ({ acts: grRandHours(5 + Math.floor(Math.random() * 4)) }),
  src: `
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
  call: (I) => `print(pick_activities(${grPy(I.acts)}))`,
  java: `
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
  jcall: (I) => `System.out.println(show(pickActivities(${grJ(I.acts)})));`,
  pseudo: `
function pick_activities(acts)
    sort acts by end time                     #@sort
    chosen ← empty, free_at ← 0               #@init
    for each (start, end) in acts             #@loop
        if start ≥ free_at                    #@cmp
            choose it, free_at ← end          #@take
    return chosen                             #@ret

print pick_activities(acts)                   #@call`,
  trace(I, T) {
    const as = I.acts.map((p, i) => ({ id: i, s: p[0], e: p[1] }));
    const order = [...as].sort((a, b) => a.e - b.e);
    let rows = as.map((a) => a.id), freeAt = 0, cur = null, ok = null, fly = null;
    const chosen = [], skipped = [];
    const V = (x = {}) => Object.assign({ as, rows: [...rows], chosen: [...chosen], skipped: [...skipped], freeAt, cur, ok, fly }, x);
    const vars = () => ({ start: cur == null ? "—" : as[cur].s, free_at: freeAt, chosen: grPy(chosen.map((id) => [as[id].s, as[id].e])) });
    rows = order.map((a) => a.id);
    T.s("sort", "Sort by finishing time: the activity that ends soonest goes on top. Watch the rows reorder.", vars(), V());
    T.s("init", "Nothing chosen yet. You are free from hour 0.", vars(), V({ start: 1 }));
    for (const a of order) {
      cur = a.id;
      ok = null;
      T.s("loop", `Next: ${a.s} to ${a.e}. Of everything left, it ends soonest.`, vars(), V());
      T.op("cmp");
      ok = a.s >= freeAt;
      T.s("cmp", ok ? `It starts at ${a.s}, and you are free from ${freeAt}. It fits.` : `It starts at ${a.s}, but you are busy until ${freeAt}. It clashes: skip it.`, vars(), V());
      if (ok) {
        chosen.push(a.id);
        freeAt = a.e;
        fly = [{ from: "iv" + a.id, to: "o" + a.id, text: grSpan([a.s, a.e]) }];
        T.s("take", `Take it. Ending at ${a.e} leaves the most of the day for the rest.`, vars(), V());
        fly = null;
      } else skipped.push(a.id);
    }
    cur = null;
    ok = null;
    const res = grPy(chosen.map((id) => [as[id].s, as[id].e]));
    T.s("ret", `${chosen.length} activit${chosen.length === 1 ? "y" : "ies"} chosen, never two at once.`, vars(), V());
    T.s("call", `print shows <b>${esc9(res)}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const by = {};
    s.as.forEach((a) => by[a.id] = a);
    const boxes = s.rows.map((id, i) => ({
      id,
      a: by[id].s,
      b: by[id].e,
      lane: i,
      t: grSpan([by[id].s, by[id].e]),
      cls: id === s.cur ? s.ok === false ? "cur bad" : "cur" : s.chosen.includes(id) ? "hit" : s.skipped.includes(id) ? "dim" : ""
    }));
    const marks = s.start ? [] : [{ t: s.freeAt, label: "free from " + s.freeAt, cls: "good" }];
    return `<div class="lx-wrap">${grLanes(Object.assign(grHours(s.as.map((a) => [a.s, a.e])), { lanes: s.rows.map(() => ""), boxes, X0: 30, lane: 42, marks, label: "Activities over the day" }))}${lxOut("chosen", s.chosen.map((id) => grSpan([by[id].s, by[id].e])), { keys: s.chosen.map((id) => "o" + id), fresh: !!s.fly })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ acts: dsRange(n).map((i) => [i % 20, i % 20 + 1 + i % 4]), n }),
  count: (I) => ({ cmp: I.acts.length })
});
alDef({
  id: "jump-game",
  group: "Greedy",
  title: "Fewest jumps to the last square",
  blurb: "Each square says how far you may jump from it. Scan once, and only jump when you must, to the place that reaches farthest.",
  time: "O(n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: 'One pass over the squares: one "is this the edge of my range?" check per square, n − 1 at most. No square is looked at twice.',
  inputs: [{ k: "nums", label: "Jump lengths", type: "ints", def: "2, 3, 1, 1, 4, 2, 1, 1, 3", min: 1, max: 12, lo: 0, hi: 9 }],
  rand: () => ({ nums: alRint(6 + Math.floor(Math.random() * 5), 1, 3).join(", ") }),
  src: `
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
  call: (I) => `print(min_jumps(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(minJumps(${jArr(I.nums)}));`,
  pseudo: `
function min_jumps(nums)
    jumps ← 0, edge ← 0, farthest ← 0          #@init
    for i ← 0 to n − 2                         #@loop
        farthest ← max(farthest, i + nums[i])  #@far
        if i is the edge of this jump's range  #@cmp
            if farthest ≤ i: stuck, return −1  #@stuck
            jump: jumps + 1, edge ← farthest   #@jump
    return jumps                               #@ret

print min_jumps(nums)                          #@call`,
  trace(I, T) {
    const a = I.nums, n = a.length;
    let jumps = 0, edge = 0, far = 0, prev = -1, i = null, fly = null, hit = null;
    const V = (x = {}) => Object.assign({ a, jumps, edge, far, prev, i, fly, hit }, x);
    const vars = () => ({ i: i == null ? "—" : i, edge, farthest: far, jumps });
    T.s("init", "You stand on square 0. With 0 jumps you can only be here, so this jump's range ends at 0.", vars(), V());
    for (i = 0; i < n - 1; i++) {
      hit = null;
      T.s("loop", `Look at square ${i}: from here you may jump up to ${a[i]}.`, vars(), V());
      const was = far;
      far = Math.max(far, i + a[i]);
      if (far > was) {
        fly = [{ from: "j" + i, to: "j" + Math.min(far, n - 1), text: "+" + a[i] }];
      }
      T.s("far", far > was ? `From ${i} you could reach square ${i + a[i]}${i + a[i] >= n ? " (past the end)" : ""}: the farthest so far.` : `${i} + ${a[i]} = ${i + a[i]} is not farther than ${far}.`, vars(), V());
      fly = null;
      T.op("cmp");
      hit = i === edge;
      T.s("cmp", hit ? `Square ${i} is the edge of what ${jumps ? "your " + jumps + " jump" + (jumps > 1 ? "s" : "") : "standing still"} can reach. To go on, you must jump.` : `Square ${i} is inside the range (it ends at ${edge}). Keep scanning: no need to decide yet.`, vars(), V());
      if (hit) {
        if (far <= i) {
          T.s("stuck", `Nothing seen so far reaches past square ${i}. The end can't be reached.`, vars(), V());
          i = null;
          T.s("call", "print shows <b>-1</b>.", vars(), V());
          return "-1";
        }
        jumps++;
        prev = edge;
        edge = far;
        fly = [{ from: "j" + prev, to: "j" + Math.min(edge, n - 1), text: "jump " + jumps }];
        T.s("jump", `Jump ${jumps}. Choose the landing that reaches farthest: the new range ends at ${edge}${edge >= n - 1 ? ", which covers the last square" : ""}.`, vars(), V());
        fly = null;
      }
    }
    i = null;
    hit = null;
    T.s("ret", `The last square is inside the range: ${jumps} jump${jumps === 1 ? "" : "s"}.`, vars(), V());
    T.s("call", `print shows <b>${jumps}</b>.`, vars(), V());
    return String(jumps);
  },
  view(s) {
    const n = s.a.length, cls = {}, ptr = {};
    for (let k = 0; k < n; k++) {
      if (k > s.prev && k <= s.edge) alAdd(cls, k, "win");
      else if (k > s.edge && k <= s.far) alAdd(cls, k, "c2");
      else if (k <= s.prev) alAdd(cls, k, "seen");
    }
    if (s.i != null) {
      alAdd(cls, s.i, s.hit ? "found" : "cur");
      alPtr(ptr, s.i, "i");
    }
    alPtr(ptr, Math.min(s.edge, n - 1), "edge");
    if (s.far > s.edge) alPtr(ptr, Math.min(s.far, n - 1), "farthest");
    return `<div class="lx-wrap"><div class="sc-chips">${scChip("jumps", "jumps", s.jumps)}${scChip("edge", "range ends at", s.edge)}${scChip("far", "farthest seen", s.far)}</div>${alCells(s.a, { cls, ptr, keys: s.a.map((_, k) => "j" + k), label: "Squares and how far each lets you jump" })}<p class="lx-key"><span><i class="cur"></i>this jump's range</span><span><i class="lxc2"></i>one more jump reaches</span></p>${scFly(s.fly)}</div>`;
  },
  gen: (n, kind) => ({ nums: kind === "worst" ? dsRange(n).map(() => 1) : kind === "best" ? dsRange(n).map((i) => i ? 1 : n) : dsRange(n).map((i) => 1 + i * 7 % 3) }),
  count: (I) => {
    const a = I.nums;
    let c = 0, edge = 0, far = 0;
    for (let i = 0; i < a.length - 1; i++) {
      far = Math.max(far, i + a[i]);
      c++;
      if (i === edge) {
        if (far <= i) break;
        edge = far;
      }
    }
    return c ? { cmp: c } : {};
  }
});
var FK_IN = [{ k: "items", label: "Items (value-weight)", type: "pairs", def: "60-10, 90-20, 96-30", min: 1, max: 6 }, { k: "cap", label: "Bag holds (kg)", type: "int", def: "50", lo: 1, hi: 60 }];
var fkMoney = (c) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, "0")}`;
var fkRatio = (v, w) => {
  const r = v / w;
  return Number.isInteger(r) ? String(r) : r.toFixed(2);
};
function fkOrder(items) {
  return items.map((p, id) => ({ id, v: p[0], w: p[1] })).sort((a, b) => {
    const x = a.v / a.w, y = b.v / b.w;
    return x > y ? -1 : x < y ? 1 : 0;
  });
}
alDef({
  id: "frac-knap",
  group: "Greedy",
  title: "Fractional knapsack: best value per kilo first",
  blurb: "Fill a bag with the most value. You may cut items, so take the richest kilos first.",
  time: "O(n log n)",
  space: "O(n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: 'Sorting the items by value per kilo costs O(n log n). Then one "is the bag full?" check per item, at most n.',
  inputs: FK_IN,
  check: (I) => I.items.some(([v, w]) => v < 1 || w < 1 || w > 60) ? "Items: each value at least 1, each weight from 1 to 60." : "",
  rand: () => ({ items: dsRange(3 + Math.floor(Math.random() * 3)).map(() => `${10 + Math.floor(Math.random() * 90)}-${2 + Math.floor(Math.random() * 25)}`).join(", "), cap: String(10 + Math.floor(Math.random() * 40)) }),
  src: `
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
  call: (I) => `print(best_value(${grPy(I.items)}, ${I.cap}))`,
  java: `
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
  jcall: (I) => `System.out.println(bestValue(${grJ(I.items)}, ${I.cap}));`,
  pseudo: `
function best_value(items, capacity)
    sort items by value per kilo, best first     #@sort
    total ← 0 (kept in cents, so it stays exact) #@init
    for each (value, weight) in items            #@loop
        if the bag is full: stop                 #@full
        take ← as much of it as fits             #@take
        total ← total + value × take / weight    #@add
    return total                                 #@ret

print best_value(items, capacity)                #@call`,
  trace(I, T) {
    const its = I.items.map((p, id) => ({ id, v: p[0], w: p[1] })), order = fkOrder(I.items);
    let rows = its.map((x) => x.id), cap = I.cap, cents = 0, cur = null, take = null, fly = null;
    const inBag = [];
    const V = (x = {}) => Object.assign({ its, rows: [...rows], cap0: I.cap, cap, cents, cur, inBag: inBag.map((z) => Object.assign({}, z)), fly }, x);
    const vars = () => ({ capacity: cap, take: take == null ? "—" : take, cents });
    rows = order.map((x) => x.id);
    T.s("sort", "Sort the items by value per kilo, richest first. Watch the rows reorder.", vars(), V());
    T.s("init", `The bag is empty and holds ${cap} kg. The total is kept in cents so no rounding creeps in.`, vars(), V());
    for (const it of order) {
      cur = it.id;
      take = null;
      T.s("loop", `Next: ${it.w} kg worth ${it.v}, that is ${fkRatio(it.v, it.w)} per kilo.`, vars(), V());
      T.op("cmp");
      T.s("full", cap === 0 ? "The bag is full. Stop." : `${cap} kg of room left.`, vars(), V());
      if (cap === 0) break;
      take = Math.min(it.w, cap);
      inBag.push({ id: it.id, kg: take });
      T.s("take", take === it.w ? `All ${it.w} kg fit. Put the whole item in.` : `Only ${take} of its ${it.w} kg fit. Cut it and put that part in.`, vars(), V());
      const add = Math.floor(it.v * 100 * take / it.w);
      cents += add;
      cap -= take;
      T.op("add");
      fly = [{ from: "iv" + it.id, to: "val", text: "+" + fkMoney(add) }];
      T.s("add", take === it.w ? `That adds its full value, ${it.v}. Total ${fkMoney(cents)}.` : `${take} of ${it.w} kg is worth ${it.v} × ${take} / ${it.w} = ${fkMoney(add)}. Total ${fkMoney(cents)}.`, vars(), V());
      fly = null;
    }
    cur = null;
    take = null;
    T.s("ret", `Best value: ${fkMoney(cents)}. Every kilo in the bag was the richest kilo still on offer.`, vars(), V());
    T.s("call", `print shows <b>${fkMoney(cents)}</b>.`, vars(), V());
    return fkMoney(cents);
  },
  view(s) {
    const by = {};
    s.its.forEach((x) => by[x.id] = x);
    const n = s.rows.length, bag = {};
    let off = 0;
    s.inBag.forEach((z) => {
      bag[z.id] = { a: off, b: off + z.kg };
      off += z.kg;
    });
    const boxes = [], right = [];
    s.rows.forEach((id, i) => {
      const x = by[id], b = bag[id], left = b ? x.w - (b.b - b.a) : x.w;
      if (left > 0) boxes.push({ id: "r" + id, k: b ? "rest" + id : "iv" + id, a: 0, b: left, lane: i, t: x.v, cls: b ? "dim" : id === s.cur ? "cur" : "" });
      right.push([i, `${x.v} for ${x.w} kg · ${fkRatio(x.v, x.w)} per kg`, left > 0 ? left : 0]);
    });
    s.inBag.forEach((z) => {
      const x = by[z.id], b = bag[z.id];
      boxes.push({ id: "g" + z.id, k: "iv" + z.id, a: b.a, b: b.b, lane: n, t: z.kg === x.w ? x.v : fkMoney(Math.floor(x.v * 100 * z.kg / x.w)), cls: "hit" + (z.id === s.cur ? " cur" : "") });
    });
    const max = Math.max(s.cap0, ...s.its.map((x) => x.w)), U = Math.min(22, 520 / max);
    return `<div class="lx-wrap"><div class="sc-chips">${scChip("room", "room left", s.cap + " kg", s.cap ? "" : "good")}${scChip("val", "value in bag", fkMoney(s.cents))}</div>` + grLanes({ lanes: [...s.rows.map(() => ""), "bag"], boxes, U, X0: 56, max, axis: false, laneLines: false, cap: [0, s.cap0, n], right, padR: 210, label: "Items by value per kilo, and the bag" }) + `${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ items: dsRange(n).map((i) => [1 + i * 37 % 90, 1 + i * 11 % 30]), cap: 60, n }),
  count: (I) => {
    let cap = I.cap, c = 0, a = 0;
    for (const it of fkOrder(I.items)) {
      c++;
      if (cap === 0) break;
      cap -= Math.min(it.w, cap);
      a++;
    }
    return a ? { cmp: c, add: a } : { cmp: c };
  }
});
alDef({
  id: "greedy-fail",
  group: "Greedy",
  title: "When greedy fails: coins 1, 3, 4",
  blurb: "Run the biggest-coin-first rule, then work out the true fewest coins for every amount, and compare.",
  time: "O(amount × k)",
  space: "O(amount)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Greedy is quick: one division per coin type. The check that is always right fills one box per amount from 1 to the target and tries all k coins in each: amount × k comparisons.",
  inputs: [{ k: "coins", label: "Coin types", type: "ints", def: "1, 3, 4", min: 1, max: 4, lo: 1, hi: 20 }, { k: "amount", label: "Amount", type: "int", def: "6", lo: 1, hi: 20 }],
  check: (I) => !grDistinct(I.coins) ? "Coin types: list each coin once." : !I.coins.includes(1) ? "Coin types: include a 1, so every amount can be paid." : "",
  rand: () => ({ coins: ["1, 3, 4", "1, 5, 6", "1, 7, 10", "1, 2, 5", "1, 4, 5"][Math.floor(Math.random() * 5)], amount: String(5 + Math.floor(Math.random() * 12)) }),
  src: `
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
  call: (I) => `print(greedy_count(${pyList(I.coins)}, ${I.amount}), best_count(${pyList(I.coins)}, ${I.amount}))`,
  java: `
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
  jcall: (I) => `System.out.println(greedyCount(${jArr(I.coins)}, ${I.amount}) + " " + bestCount(${jArr(I.coins)}, ${I.amount}));`,
  pseudo: `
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
  trace(I, T) {
    const coins = I.coins, A = I.amount, gused = [];
    let left = A, gc = 0, gcur = null, gdone = null, fly = null;
    const best = [0, ...Array(A).fill(A + 1)];
    let a = null, c = null, ok = null, phase = "g";
    const V = (x = {}) => Object.assign({ coins, A, gused: [...gused], left, gc, gcur, gdone, best: [...best], a, c, ok, phase, fly }, x);
    const vars = () => phase === "g" ? { amount: left, count: gc, c: gcur == null ? "—" : gcur } : { a: a == null ? "—" : a, c: c == null ? "—" : c, best: pyList(best) };
    T.s("g0", `First the greedy way: grab the biggest coin that fits, again and again. Amount ${A}.`, vars(), V());
    for (const x of [...coins].sort((p, q) => q - p)) {
      gcur = x;
      T.s("gloop", `Try the ${x} coin.`, vars(), V());
      const k = Math.floor(left / x);
      gc += k;
      left %= x;
      for (let j = 0; j < k; j++) gused.push(x);
      fly = k ? [{ from: "gc" + x, to: "gu" + (gused.length - 1), text: k + " × " + x }] : null;
      T.s("gtake", k ? `${k} × ${x} fit${k === 1 ? "s" : ""}. ${left} left.` : `${x} is too big for the ${left} left.`, vars(), V());
      fly = null;
    }
    gcur = null;
    gdone = gc;
    T.s("gret", `Greedy used ${gc} coin${gc === 1 ? "" : "s"}: ${gused.join(" + ")}. Is that really the fewest? Check every amount.`, vars(), V());
    phase = "d";
    T.s("init", `Now fill a box for every amount from 0 to ${A}: the fewest coins that make it. 0 needs none. The rest start "unknown" (${A + 1}, more than could ever be needed).`, vars(), V());
    for (a = 1; a <= A; a++) {
      c = null;
      ok = null;
      T.s("cell", `Amount ${a}: the last coin paid could be any coin. Try each.`, vars(), V());
      for (const x of coins) {
        c = x;
        T.op("cmp");
        ok = x <= a && best[a - x] + 1 < best[a];
        T.s("try", x > a ? `A ${x} coin is more than ${a}.` : ok ? `End with a ${x}: ${a - x} takes ${best[a - x]}, plus this coin is ${best[a - x] + 1}. Better.` : `End with a ${x}: ${best[a - x]} + 1 = ${best[a - x] + 1}, not better than ${best[a]}.`, vars(), V());
        if (ok) {
          best[a] = best[a - x] + 1;
          fly = [{ from: "b" + (a - x), to: "b" + a, text: "+1" }];
          T.s("better", `${a} can be made with ${best[a]} coin${best[a] === 1 ? "" : "s"}.`, vars(), V());
          fly = null;
        }
      }
    }
    a = null;
    c = null;
    ok = null;
    const r = best[A];
    T.s("ret", r < gc ? `The fewest is ${r}, but greedy used ${gc}. Grabbing the biggest coin first was a trap here.` : `The fewest is ${r}, the same as greedy. For these coins and this amount, greedy got it right.`, vars(), V({ end: 1 }));
    T.s("call", `print shows <b>${gc} ${r}</b>.`, vars(), V({ end: 1 }));
    return gc + " " + r;
  },
  view(s) {
    const cs = [...s.coins].sort((p, q) => q - p);
    const nodes = cs.map((x, i) => ({ id: "gc" + x, k: "gc" + x, kind: "box", x: 44 + i * 72, y: 40, w: 50, h: 50, t: x, cls: "coin" + (x === s.gcur ? " cur" : "") }));
    const ccls = {}, ptr = {};
    s.best.forEach((v, i) => {
      if (s.a != null && i > s.a) alAdd(ccls, i, "seen");
    });
    if (s.a != null) {
      alAdd(ccls, s.a, "cur");
      alPtr(ptr, s.a, "a");
      if (s.c != null && s.c <= s.a) {
        alAdd(ccls, s.a - s.c, s.ok ? "found" : "c1");
        alPtr(ptr, s.a - s.c, "a−" + s.c);
      }
    }
    if (s.end) alAdd(ccls, s.A, "found");
    const shown = s.phase === "g" ? [] : s.best.map((v) => v > s.A ? "∞" : v);
    return `<div class="lx-wrap">${lxScene(nodes, [], { w: 44 + cs.length * 72 - 22, h: 82, label: "Coin types", scale: 0.7 })}${lxOut("greedy paid", s.gused, { keys: s.gused.map((_, i) => "gu" + i), fresh: !!(s.fly && s.phase === "g") })}<div class="sc-chips">${scChip("g", "greedy coins", s.gdone == null ? "…" : s.gdone)}${scChip("best", "true fewest", s.end ? s.best[s.A] : "…", s.end && s.best[s.A] < s.gdone ? "good" : "")}</div>` + (shown.length ? lxTray("fewest coins for each amount", shown, { cls: ccls, ptr, keys: shown.map((_, i) => "b" + i), small: shown.length > 12 ? 1 : 0 }) : "") + `${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ coins: [1, 3, 4], amount: n, n }),
  count: (I) => ({ cmp: I.amount * I.coins.length })
});

// src/js/26c-a-backtrack.js
import { esc as esc10 } from "lr-shell";
function btLay(ns) {
  const kids = {};
  ns.forEach((n) => {
    if (n.p != null) (kids[n.p] = kids[n.p] || []).push(n.id);
  });
  const pos = {};
  let leaf = 0, deep = 0;
  const walk = (id, d) => {
    deep = Math.max(deep, d);
    const ks = kids[id] || [];
    if (!ks.length) {
      pos[id] = [leaf++, d];
      return;
    }
    ks.forEach((k) => walk(k, d + 1));
    pos[id] = [(pos[ks[0]][0] + pos[ks[ks.length - 1]][0]) / 2, d];
  };
  if (ns.length) walk(ns[0].id, 0);
  return { pos, leaves: leaf, deep };
}
function btScene(s, o = {}) {
  if (!s.ns.length) return '<p class="lx-note">no calls yet</p>';
  const L = btLay(s.ns), GX = o.gx || 58, GY = o.gy || 74, X0 = 40, Y0 = 30, open = new Set(s.path || []);
  const wOf = (t) => Math.max(38, 14 + 8.6 * String(t).length);
  const nodes = s.ns.map((n) => ({
    id: "t" + n.id,
    k: "t" + n.id,
    kind: "box",
    x: X0 + L.pos[n.id][0] * GX,
    y: Y0 + L.pos[n.id][1] * GY,
    w: wOf(n.t),
    h: 32,
    t: n.t,
    cls: "bt " + (n.res || "") + (open.has(n.id) ? " path" : n.res ? "" : " seen") + (n.id === s.cur ? " cur" : "")
  }));
  const links = s.ns.filter((n) => n.p != null).map((n) => ({ a: "t" + n.p, b: "t" + n.id, cls: "u " + (n.ec || "") + (open.has(n.id) ? " on" : ""), label: n.el || "" }));
  return lxScene(nodes, links, { w: X0 * 2 + Math.max(0, L.leaves - 1) * GX, h: Y0 * 2 + L.deep * GY, label: o.label || "Tree of decisions", key: o.key, scale: o.scale || 0.8 });
}
var BT_KEY = [["cur", "this call"], ["box", "answer found"], ["gone", "dead end"]];
var BT_KEY2 = BT_KEY.slice(0, 2);
var btNode = (ns, p, t, el, ec) => {
  const n = { id: ns.length, p, t, res: "", el: el || "", ec: ec || "" };
  ns.push(n);
  return n;
};
var btSnap = (ns) => ns.map((n) => Object.assign({}, n));
var pyNested = (a) => "[" + a.map((x) => pyList(x)).join(", ") + "]";
var btSet = (a) => a.length ? a.join(",") : "∅";
alDef({
  id: "subsets",
  group: "Backtracking",
  title: "All subsets: take it or leave it",
  blurb: "For each number, branch twice: once with it in, once without. Every path to the bottom is one subset.",
  time: "O(n · 2ⁿ)",
  space: "O(n)",
  ops: "Function calls",
  opk: "call",
  cost: "Each number doubles the number of paths: 2ⁿ leaves and 2ⁿ⁺¹ − 1 calls in all. Copying each subset adds up to n more work per leaf: O(n · 2ⁿ).",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "1, 2, 3", min: 1, max: 4, lo: 0, hi: 9 }],
  rand: () => ({ nums: alRint(2 + Math.floor(Math.random() * 2), 1, 9).join(", ") }),
  src: `
def subsets(nums):
    out = []                            #@init
    pick = []

    def go(i):
        if i == len(nums):              #@leaf
            out.append(pick[:])         #@save
            return
        pick.append(nums[i])            #@take
        go(i + 1)
        pick.pop()                      #@undo
        go(i + 1)

    go(0)
    return out                          #@ret

print(subsets([1, 2, 3]))               #@call`,
  call: (I) => `print(subsets(${pyList(I.nums)}))`,
  java: `
import java.util.*;

public class Main {
    static List<List<Integer>> out;
    static List<Integer> pick;

    static void go(int[] nums, int i) {
        if (i == nums.length) {                 //@leaf
            out.add(new ArrayList<>(pick));     //@save
            return;
        }
        pick.add(nums[i]);                      //@take
        go(nums, i + 1);
        pick.remove(pick.size() - 1);           //@undo
        go(nums, i + 1);
    }

    static List<List<Integer>> subsets(int[] nums) {
        out = new ArrayList<>(); pick = new ArrayList<>();   //@init
        go(nums, 0);
        return out;                             //@ret
    }

    public static void main(String[] args) {
        System.out.println(subsets(new int[]{1, 2, 3}));   //@call
    }
}`,
  jcall: (I) => `System.out.println(subsets(${jArr(I.nums)}));`,
  pseudo: `
function subsets(nums)
    out ← empty, pick ← empty                #@init
    function go(i)
        if every number is decided           #@leaf
            save a copy of pick              #@save
        take nums[i]: go(i + 1)              #@take
        leave it out: undo, go(i + 1)        #@undo
    go(0)
    return out                               #@ret

print subsets(nums)                          #@call`,
  trace(I, T) {
    const nums = I.nums, n = nums.length, out = [], pick = [], ns = [], path = [];
    let cur = null, fly = null;
    const V = (x = {}) => Object.assign({ ns: btSnap(ns), path: [...path], cur, pick: [...pick], out: out.map((a) => [...a]), fly }, x);
    const vars = (i) => ({ i, pick: pyList(pick), out: out.length + " saved" });
    T.s("init", "Nothing chosen yet. For each number we will try two ways: with it, and without it.", vars(0), V());
    const go = (i, el, ec) => {
      T.op("call");
      const me = btNode(ns, path.length ? path[path.length - 1] : null, btSet(pick), el, ec);
      path.push(me.id);
      cur = me.id;
      T.s("leaf", i === n ? `Every number is decided. {${pick.join(", ")}} is one subset.` : `Decide about ${nums[i]}.`, vars(i), V());
      if (i === n) {
        out.push([...pick]);
        me.res = "hit";
        fly = [{ from: "t" + me.id, to: "o" + (out.length - 1), text: btSet(pick) }];
        T.s("save", `Save a copy: ${out.length} subset${out.length > 1 ? "s" : ""} so far.`, vars(i), V());
        fly = null;
        path.pop();
        cur = path[path.length - 1];
        return;
      }
      pick.push(nums[i]);
      T.s("take", `Take ${nums[i]} and go on to the next number.`, vars(i), V());
      go(i + 1, "+" + nums[i]);
      pick.pop();
      cur = me.id;
      T.s("undo", `Back at this choice. Put ${nums[i]} back and try the other way: without it.`, vars(i), V());
      go(i + 1, "", "p");
      path.pop();
      cur = path[path.length - 1];
    };
    go(0);
    cur = null;
    T.s("ret", `All ${out.length} subsets found: one for each path from the top to the bottom.`, vars(n), V());
    T.s("call", `print shows <b>${esc10(pyNested(out))}</b>.`, vars(n), V());
    return pyNested(out);
  },
  view(s) {
    return `<div class="lx-wrap"><p class="lx-note">picked now: <b>{${s.pick.join(", ")}}</b> · solid line = take it, dotted = leave it out</p>${btScene(s, { key: BT_KEY2 })}${lxOut("subsets", s.out.map(btSet), { keys: s.out.map((_, i) => "o" + i), fresh: !!s.fly })}${scFly(s.fly)}</div>`;
  },
  maxN: 20,
  gen: (n) => ({ nums: dsRange(n) }),
  count: (I) => ({ call: 2 ** (I.nums.length + 1) - 1 })
});
function permCount(n) {
  let call = 0, cmp = 0;
  const used = Array(n).fill(false);
  let len = 0;
  const go = () => {
    call++;
    if (len === n) return;
    for (let i = 0; i < n; i++) {
      cmp++;
      if (!used[i]) {
        used[i] = true;
        len++;
        go();
        len--;
        used[i] = false;
      }
    }
  };
  go();
  return { call, cmp };
}
alDef({
  id: "permutations",
  group: "Backtracking",
  title: "All orders: permutations",
  blurb: "Fill the positions one at a time with any number not used yet, then undo and try the next one.",
  time: "O(n · n!)",
  space: "O(n)",
  ops: "Function calls",
  opk: "call",
  cost: "n choices for the first spot, n − 1 for the second, …: n! complete orders. Counting the partial ones too, the calls are n!/n! + n!/(n − 1)! + … + n!/0!, about e · n!.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "1, 2, 3", min: 1, max: 4, lo: 0, hi: 9 }],
  rand: () => ({ nums: alRint(3, 1, 9).join(", ") }),
  src: `
def permutations(nums):
    out = []                                #@init
    pick = []
    used = [False] * len(nums)

    def go():
        if len(pick) == len(nums):          #@leaf
            out.append(pick[:])             #@save
            return
        for i in range(len(nums)):
            if not used[i]:                 #@check
                used[i] = True              #@take
                pick.append(nums[i])
                go()
                pick.pop()                  #@undo
                used[i] = False

    go()
    return out                              #@ret

print(permutations([1, 2, 3]))              #@call`,
  call: (I) => `print(permutations(${pyList(I.nums)}))`,
  java: `
import java.util.*;

public class Main {
    static List<List<Integer>> out;
    static List<Integer> pick;
    static boolean[] used;

    static void go(int[] nums) {
        if (pick.size() == nums.length) {       //@leaf
            out.add(new ArrayList<>(pick));     //@save
            return;
        }
        for (int i = 0; i < nums.length; i++) {
            if (!used[i]) {                     //@check
                used[i] = true;                 //@take
                pick.add(nums[i]);
                go(nums);
                pick.remove(pick.size() - 1);   //@undo
                used[i] = false;
            }
        }
    }

    static List<List<Integer>> permutations(int[] nums) {
        out = new ArrayList<>(); pick = new ArrayList<>(); used = new boolean[nums.length];   //@init
        go(nums);
        return out;                             //@ret
    }

    public static void main(String[] args) {
        System.out.println(permutations(new int[]{1, 2, 3}));   //@call
    }
}`,
  jcall: (I) => `System.out.println(permutations(${jArr(I.nums)}));`,
  pseudo: `
function permutations(nums)
    out ← empty, pick ← empty, nothing used   #@init
    function go()
        if every spot is filled               #@leaf
            save a copy of pick               #@save
        for each position i
            if nums[i] is not used yet        #@check
                use it, go()                  #@take
                give it back                  #@undo
    go()
    return out                                #@ret

print permutations(nums)                      #@call`,
  trace(I, T) {
    const nums = I.nums, n = nums.length, out = [], pick = [], used = Array(n).fill(false), ns = [], path = [];
    let cur = null, fly = null, at = null;
    const V = (x = {}) => Object.assign({ nums, used: [...used], at, ns: btSnap(ns), path: [...path], cur, pick: [...pick], out: out.map((a) => [...a]), fly }, x);
    const vars = () => ({ pick: pyList(pick), used: "[" + used.map((u) => u ? "True" : "False").join(", ") + "]" });
    T.s("init", "Nothing placed yet. Each level of the tree fills one more spot.", vars(), V());
    const go = (label) => {
      T.op("call");
      const me = btNode(ns, path.length ? path[path.length - 1] : null, label);
      path.push(me.id);
      cur = me.id;
      at = null;
      T.s("leaf", pick.length === n ? `All ${n} spots filled: ${pick.join(" ")} is one order.` : `Spot ${pick.length + 1}: which number goes here?`, vars(), V());
      if (pick.length === n) {
        out.push([...pick]);
        me.res = "hit";
        fly = [{ from: "t" + me.id, to: "o" + (out.length - 1), text: pick.join(" ") }];
        T.s("save", `Save it: ${out.length} order${out.length > 1 ? "s" : ""} so far.`, vars(), V());
        fly = null;
        path.pop();
        cur = path[path.length - 1];
        return;
      }
      for (let i = 0; i < n; i++) {
        at = i;
        T.op("cmp");
        T.s("check", used[i] ? `${nums[i]} (position ${i}) is already in use on this path.` : `${nums[i]} (position ${i}) is free.`, vars(), V());
        if (used[i]) continue;
        used[i] = true;
        pick.push(nums[i]);
        T.s("take", `Put ${nums[i]} in spot ${pick.length}.`, vars(), V());
        go(String(nums[i]));
        pick.pop();
        used[i] = false;
        cur = me.id;
        at = i;
        T.s("undo", `Back here: take ${nums[i]} out again so the next number can have this spot.`, vars(), V());
      }
      path.pop();
      cur = path[path.length - 1];
      at = null;
    };
    go("start");
    cur = null;
    T.s("ret", `${out.length} orders in all.`, vars(), V());
    T.s("call", `print shows <b>${esc10(pyNested(out))}</b>.`, vars(), V());
    return pyNested(out);
  },
  view(s) {
    const cls = {};
    s.used.forEach((u, i) => {
      if (u) cls[i] = "dim";
    });
    if (s.at != null) alAdd(cls, s.at, "cur");
    return `<div class="lx-wrap">${lxTray("Numbers (greyed = used on this path)", s.nums, { cls, small: 1 })}${btScene(s, { gx: 50, key: BT_KEY })}${lxOut("orders", s.out.map((a) => a.join(" ")), { keys: s.out.map((_, i) => "o" + i), fresh: !!s.fly })}${scFly(s.fly)}</div>`;
  },
  maxN: 8,
  gen: (n) => ({ nums: dsRange(n) }),
  count: (I) => permCount(I.nums.length)
});
function combCount(n, k) {
  let call = 0, len = 0;
  const go = (s) => {
    call++;
    if (len === k) return;
    for (let x = s; x <= n; x++) {
      len++;
      go(x + 1);
      len--;
    }
  };
  go(1);
  return { call };
}
alDef({
  id: "combinations",
  group: "Backtracking",
  title: "Choose k of n: combinations",
  blurb: "Pick k numbers from 1 to n where order does not matter, by only ever picking numbers bigger than the last one.",
  time: "O(k · C(n, k))",
  space: "O(k)",
  ops: "Function calls",
  opk: "call",
  cost: "There are C(n, k) = n! / (k! (n − k)!) answers, each copied in k steps. The calls that run out of numbers before reaching k are the dead ends drawn struck out.",
  inputs: [{ k: "n", label: "n (numbers 1 to n)", type: "int", def: "4", lo: 1, hi: 5 }, { k: "k", label: "k (how many to pick)", type: "int", def: "2", lo: 1, hi: 5 }],
  check: (I) => I.k > I.n ? "k: pick at most n numbers." : "",
  rand: () => {
    const n = 3 + Math.floor(Math.random() * 3);
    return { n: String(n), k: String(1 + Math.floor(Math.random() * n)) };
  },
  src: `
def combine(n, k):
    out = []                                #@init
    pick = []

    def go(start):
        if len(pick) == k:                  #@leaf
            out.append(pick[:])             #@save
            return
        for x in range(start, n + 1):       #@loop
            pick.append(x)                  #@take
            go(x + 1)
            pick.pop()                      #@undo

    go(1)
    return out                              #@ret

print(combine(4, 2))                        #@call`,
  call: (I) => `print(combine(${I.n}, ${I.k}))`,
  java: `
import java.util.*;

public class Main {
    static List<List<Integer>> out;
    static List<Integer> pick;

    static void go(int n, int k, int start) {
        if (pick.size() == k) {                 //@leaf
            out.add(new ArrayList<>(pick));     //@save
            return;
        }
        for (int x = start; x <= n; x++) {      //@loop
            pick.add(x);                        //@take
            go(n, k, x + 1);
            pick.remove(pick.size() - 1);       //@undo
        }
    }

    static List<List<Integer>> combine(int n, int k) {
        out = new ArrayList<>(); pick = new ArrayList<>();   //@init
        go(n, k, 1);
        return out;                             //@ret
    }

    public static void main(String[] args) {
        System.out.println(combine(4, 2));      //@call
    }
}`,
  jcall: (I) => `System.out.println(combine(${I.n}, ${I.k}));`,
  pseudo: `
function combine(n, k)
    out ← empty, pick ← empty                #@init
    function go(start)
        if pick has k numbers                #@leaf
            save a copy of pick              #@save
        for x ← start to n                   #@loop
            pick x, go(x + 1)                #@take
            drop x                           #@undo
    go(1)
    return out                               #@ret

print combine(n, k)                          #@call`,
  trace(I, T) {
    const { n, k } = I, out = [], pick = [], ns = [], path = [];
    let cur = null, fly = null;
    const V = (x = {}) => Object.assign({ ns: btSnap(ns), path: [...path], cur, pick: [...pick], out: out.map((a) => [...a]), fly, k }, x);
    const vars = (s) => ({ start: s, pick: pyList(pick) });
    T.s("init", `Pick ${k} of the numbers 1 to ${n}. Each level of the tree adds one number.`, vars(1), V());
    const go = (s, label) => {
      T.op("call");
      const me = btNode(ns, path.length ? path[path.length - 1] : null, label);
      path.push(me.id);
      cur = me.id;
      T.s("leaf", pick.length === k ? `${k} numbers picked: {${pick.join(", ")}}.` : `${pick.length} picked. Next number must be ${s} or more.`, vars(s), V());
      if (pick.length === k) {
        out.push([...pick]);
        me.res = "hit";
        fly = [{ from: "t" + me.id, to: "o" + (out.length - 1), text: btSet(pick) }];
        T.s("save", `Save {${pick.join(", ")}}.`, vars(s), V());
        fly = null;
        path.pop();
        cur = path[path.length - 1];
        return;
      }
      if (s > n) {
        me.res = "gone";
      }
      T.s("loop", s > n ? `No numbers left from ${s} to ${n}: a dead end. Only ${pick.length} of ${k} picked.` : `Try each number from ${s} to ${n} in this spot.`, vars(s), V());
      for (let x = s; x <= n; x++) {
        pick.push(x);
        T.s("take", `Pick ${x}. Only numbers above ${x} can come after it, so no order is counted twice.`, vars(s), V());
        go(x + 1, String(x));
        pick.pop();
        cur = me.id;
        T.s("undo", `Drop ${x} and try the next number here.`, vars(s), V());
      }
      path.pop();
      cur = path[path.length - 1];
    };
    go(1, "start");
    cur = null;
    T.s("ret", `${out.length} ways to choose ${k} of ${n}.`, vars(n + 1), V());
    T.s("call", `print shows <b>${esc10(pyNested(out))}</b>.`, vars(n + 1), V());
    return pyNested(out);
  },
  view(s) {
    return `<div class="lx-wrap"><p class="lx-note">picked: <b>{${s.pick.join(", ")}}</b> of ${s.k}</p>${btScene(s, { gx: 50, key: BT_KEY })}${lxOut("chosen", s.out.map(btSet), { keys: s.out.map((_, i) => "o" + i), fresh: !!s.fly })}${scFly(s.fly)}</div>`;
  },
  maxN: 16,
  gen: (n) => ({ n, k: Math.max(1, Math.floor(n / 2)) }),
  count: (I) => combCount(I.n, I.k)
});
function csRun(cands, target) {
  let call = 0, cmp = 0;
  const go = (s, left) => {
    call++;
    if (left === 0) return;
    for (let i = s; i < cands.length; i++) {
      cmp++;
      if (cands[i] <= left) go(i, left - cands[i]);
    }
  };
  go(0, target);
  return { call, cmp };
}
alDef({
  id: "combo-sum",
  group: "Backtracking",
  title: "Combination sum: reach a target",
  blurb: "Find every way to add numbers (each can be used again) up to a target. A branch stops as soon as a number is too big.",
  time: "O(k^(t/m)) in the worst case",
  space: "O(t/m)",
  ops: "Function calls",
  opk: "call",
  cost: 'Each call branches over up to k candidates, and a path is at most t / m deep (t = target, m = smallest candidate). The "too big" check cuts most branches early; the counters show how many calls this input really needs.',
  inputs: [{ k: "cands", label: "Candidates", type: "ints", def: "2, 3, 5", min: 1, max: 3, lo: 2, hi: 9 }, { k: "target", label: "Target", type: "int", def: "8", lo: 1, hi: 12 }],
  check: (I) => !grDistinct(I.cands) ? "Candidates: list each number once." : csRun(I.cands, I.target).call > 60 ? "Target: this one needs more than 60 calls, too many to draw. Try a smaller target or bigger candidates." : "",
  rand: () => ({ cands: ["2, 3, 5", "2, 3", "3, 4, 5", "2, 5", "2, 3, 7"][Math.floor(Math.random() * 5)], target: String(5 + Math.floor(Math.random() * 4)) }),
  src: `
def combo_sum(cands, target):
    out = []                                    #@init
    pick = []

    def go(start, left):
        if left == 0:                           #@leaf
            out.append(pick[:])                 #@save
            return
        for i in range(start, len(cands)):
            if cands[i] <= left:                #@check
                pick.append(cands[i])           #@take
                go(i, left - cands[i])
                pick.pop()                      #@undo

    go(0, target)
    return out                                  #@ret

print(combo_sum([2, 3, 5], 8))                  #@call`,
  call: (I) => `print(combo_sum(${pyList(I.cands)}, ${I.target}))`,
  java: `
import java.util.*;

public class Main {
    static List<List<Integer>> out;
    static List<Integer> pick;

    static void go(int[] cands, int start, int left) {
        if (left == 0) {                            //@leaf
            out.add(new ArrayList<>(pick));         //@save
            return;
        }
        for (int i = start; i < cands.length; i++) {
            if (cands[i] <= left) {                 //@check
                pick.add(cands[i]);                 //@take
                go(cands, i, left - cands[i]);
                pick.remove(pick.size() - 1);       //@undo
            }
        }
    }

    static List<List<Integer>> comboSum(int[] cands, int target) {
        out = new ArrayList<>(); pick = new ArrayList<>();   //@init
        go(cands, 0, target);
        return out;                                 //@ret
    }

    public static void main(String[] args) {
        System.out.println(comboSum(new int[]{2, 3, 5}, 8));   //@call
    }
}`,
  jcall: (I) => `System.out.println(comboSum(${jArr(I.cands)}, ${I.target}));`,
  pseudo: `
function combo_sum(cands, target)
    out ← empty, pick ← empty                  #@init
    function go(start, left)
        if left is 0                           #@leaf
            save a copy of pick                #@save
        for each candidate from start on
            if it is not bigger than left      #@check
                pick it, go(same start, left − it)   #@take
                drop it                        #@undo
    go(0, target)
    return out                                 #@ret

print combo_sum(cands, target)                 #@call`,
  trace(I, T) {
    const c = I.cands, out = [], pick = [], ns = [], path = [];
    let cur = null, fly = null;
    const V = (x = {}) => Object.assign({ ns: btSnap(ns), path: [...path], cur, pick: [...pick], out: out.map((a) => [...a]), fly, target: I.target }, x);
    const vars = (left) => ({ left, pick: pyList(pick) });
    T.s("init", `Reach ${I.target}. Each node shows how much is still left to make.`, vars(I.target), V());
    const go = (s, left, el) => {
      T.op("call");
      const me = btNode(ns, path.length ? path[path.length - 1] : null, String(left), el);
      path.push(me.id);
      cur = me.id;
      T.s("leaf", left === 0 ? `Exactly ${I.target}: ${pick.join(" + ")}.` : `${left} still to make.`, vars(left), V());
      if (left === 0) {
        out.push([...pick]);
        me.res = "hit";
        fly = [{ from: "t" + me.id, to: "o" + (out.length - 1), text: pick.join("+") }];
        T.s("save", "Save this way.", vars(left), V());
        fly = null;
        path.pop();
        cur = path[path.length - 1];
        return;
      }
      let any = false;
      for (let i = s; i < c.length; i++) {
        T.op("cmp");
        const fits = c[i] <= left;
        T.s("check", fits ? `${c[i]} fits into ${left}.` : `${c[i]} is bigger than ${left}: don't even try it.`, vars(left), V());
        if (!fits) continue;
        any = true;
        pick.push(c[i]);
        T.s("take", `Use ${c[i]}. It may be used again, so the next call can still pick it.`, vars(left), V());
        go(i, left - c[i], "−" + c[i]);
        pick.pop();
        cur = me.id;
        T.s("undo", `Take ${c[i]} back off and try a bigger candidate.`, vars(left), V());
      }
      if (!any) me.res = "gone";
      path.pop();
      cur = path[path.length - 1];
    };
    go(0, I.target);
    cur = null;
    T.s("ret", `${out.length} way${out.length === 1 ? "" : "s"} to make ${I.target}.`, vars(0), V());
    T.s("call", `print shows <b>${esc10(pyNested(out))}</b>.`, vars(0), V());
    return pyNested(out);
  },
  view(s) {
    return `<div class="lx-wrap"><p class="lx-note">picked: <b>${s.pick.length ? s.pick.join(" + ") : "nothing"}</b> · each node = what is left of ${s.target}</p>${btScene(s, { gx: 52, key: BT_KEY })}${lxOut("ways", s.out.map((a) => a.join("+")), { keys: s.out.map((_, i) => "o" + i), fresh: !!s.fly })}${scFly(s.fly)}</div>`;
  },
  maxN: 40,
  gen: (n) => ({ cands: [2, 3], target: n, n }),
  count: (I) => csRun(I.cands, I.target)
});
function nqRun(n) {
  let call = 0, cmp = 0, sol = 0;
  const cols = [];
  const safe = (c) => {
    const r = cols.length;
    for (let pr = 0; pr < r; pr++) {
      cmp++;
      const pc = cols[pr];
      if (pc === c || Math.abs(c - pc) === r - pr) return false;
    }
    return true;
  };
  const go = () => {
    call++;
    if (cols.length === n) {
      sol++;
      return 1;
    }
    let t = 0;
    for (let c = 0; c < n; c++) {
      if (safe(c)) {
        cols.push(c);
        t += go();
        cols.pop();
      }
    }
    return t;
  };
  go();
  return { call, cmp, sol };
}
alDef({
  id: "n-queens",
  group: "Backtracking",
  title: "N-Queens: place queens that never attack",
  blurb: "Put one queen in each row. Slide it along the row until no earlier queen attacks it; if none fits, go back up a row.",
  time: "O(n!) roughly",
  space: "O(n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Row 1 has n spots, row 2 fewer than n − 1 safe ones, and so on, so the tree is much smaller than nⁿ but still grows roughly like n!. Each safety check compares with up to n earlier queens.",
  inputs: [{ k: "n", label: "Board size n", type: "int", def: "4", lo: 1, hi: 5 }],
  rand: () => ({ n: String(4 + Math.floor(Math.random() * 2)) }),
  src: `
def safe(cols, c):
    r = len(cols)
    for pr in range(r):
        pc = cols[pr]
        if pc == c or abs(c - pc) == r - pr:
            return False
    return True

def solve(n, cols):
    if len(cols) == n:                  #@done
        return 1
    total = 0
    for c in range(n):
        if safe(cols, c):               #@try
            cols.append(c)              #@place
            total += solve(n, cols)
            cols.pop()                  #@remove
    return total                        #@back

print(solve(4, []))                     #@call`,
  call: (I) => `print(solve(${I.n}, []))`,
  java: `
import java.util.*;

public class Main {
    static boolean safe(List<Integer> cols, int c) {
        int r = cols.size();
        for (int pr = 0; pr < r; pr++) {
            int pc = cols.get(pr);
            if (pc == c || Math.abs(c - pc) == r - pr) return false;
        }
        return true;
    }

    static int solve(int n, List<Integer> cols) {
        if (cols.size() == n) {             //@done
            return 1;
        }
        int total = 0;
        for (int c = 0; c < n; c++) {
            if (safe(cols, c)) {            //@try
                cols.add(c);                //@place
                total += solve(n, cols);
                cols.remove(cols.size() - 1);   //@remove
            }
        }
        return total;                       //@back
    }

    public static void main(String[] args) {
        System.out.println(solve(4, new ArrayList<>()));   //@call
    }
}`,
  jcall: (I) => `System.out.println(solve(${I.n}, new ArrayList<>()));`,
  pseudo: `
function safe(cols, c)
    no earlier queen shares the column or a diagonal

function solve(n, cols)
    if every row has a queen: count 1        #@done
    for each column c in the next row
        if c is safe                         #@try
            place a queen there              #@place
            count the ways to finish
            lift it off again                #@remove
    return the count                         #@back

print solve(n, [])                           #@call`,
  trace(I, T) {
    const n = I.n, cols = [];
    let tryC = null, hitBy = null, sols = 0, fly = null, found = 0;
    const V = (x = {}) => Object.assign({ n, cols: [...cols], tryC, hitBy, sols, fly, found }, x);
    const vars = () => ({ row: cols.length, c: tryC == null ? "—" : tryC, cols: pyList(cols), found: sols });
    const solve = () => {
      tryC = null;
      hitBy = null;
      found = 0;
      T.s("done", cols.length === n ? `All ${n} rows have a queen and none attack each other: one more solution.` : `Row ${cols.length + 1}: find a safe column.`, vars(), V());
      if (cols.length === n) {
        sols++;
        found = 1;
        return 1;
      }
      let total = 0;
      for (let c = 0; c < n; c++) {
        const r = cols.length;
        tryC = c;
        hitBy = null;
        for (let pr = 0; pr < r; pr++) {
          T.op("cmp");
          const pc = cols[pr];
          if (pc === c || Math.abs(c - pc) === r - pr) {
            hitBy = pr;
            break;
          }
        }
        T.s("try", hitBy == null ? `Column ${c + 1} is safe: no queen above shares its column or a diagonal.` : `Column ${c + 1} is attacked by the queen in row ${hitBy + 1}${cols[hitBy] === c ? " (same column)" : " (diagonal)"}.`, vars(), V());
        if (hitBy != null) continue;
        cols.push(c);
        tryC = null;
        T.s("place", `Place the queen in row ${r + 1}, column ${c + 1}.`, vars(), V());
        total += solve();
        cols.pop();
        tryC = c;
        hitBy = null;
        found = 0;
        T.s("remove", `Back in row ${r + 1}: lift the queen off column ${c + 1} and slide on.`, vars(), V());
      }
      tryC = null;
      hitBy = null;
      T.s("back", cols.length ? `Row ${cols.length + 1} is done: ${total} way${total === 1 ? "" : "s"} to finish from here. Go back up to row ${cols.length}.` : `Every column of row 1 tried: ${total} solution${total === 1 ? "" : "s"} in all.`, vars(), V());
      return total;
    };
    const res = solve();
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return String(res);
  },
  view(s) {
    const n = s.n, G = 56, X0 = 40, Y0 = 34, nodes = [], links = [];
    for (let r2 = 0; r2 < n; r2++) for (let c = 0; c < n; c++) nodes.push({ id: "c" + r2 + "_" + c, k: "c" + r2 + "_" + c, kind: "box", x: X0 + c * G, y: Y0 + r2 * G, w: G - 4, h: G - 4, t: "", cls: "sq" + ((r2 + c) % 2 ? " dk" : "") });
    s.cols.forEach((c, r2) => nodes.push({ id: "q" + r2, k: "q" + r2, kind: "box", x: X0 + c * G, y: Y0 + r2 * G, w: 40, h: 40, t: "♛", cls: "queen" + (s.found ? " hit" : "") + (s.hitBy === r2 ? " bad" : "") }));
    const r = s.cols.length;
    if (s.tryC != null && r < n) {
      nodes.push({ id: "q" + r, k: "q" + r, kind: "box", x: X0 + s.tryC * G, y: Y0 + r * G, w: 40, h: 40, t: "♛", cls: "queen try" + (s.hitBy != null ? " bad" : " cur") });
      if (s.hitBy != null) links.push({ a: "q" + s.hitBy, b: "q" + r, cls: "u bad" });
    }
    return `<div class="lx-wrap"><div class="sc-chips">${scChip("sols", "solutions found", s.sols, s.found ? "good" : "")}${scChip("row", "row", Math.min(r + 1, n))}</div>${lxScene(nodes, links, { w: X0 * 2 + (n - 1) * G, h: Y0 * 2 + (n - 1) * G, label: n + " by " + n + " board", scale: 0.85 })}</div>`;
  },
  maxN: 9,
  gen: (n) => ({ n }),
  count: (I) => {
    const r = nqRun(I.n);
    return r.cmp ? { cmp: r.cmp } : {};
  }
});
var SU_RE = /^[0-4.\s]+$/;
var suGrid = (s) => s.replace(/\s+/g, "").split("").map((ch) => ch === "." ? 0 : +ch);
var suOk = (g, i, d, cnt) => {
  const r = Math.floor(i / 4), c = i % 4, br = r - r % 2, bc = c - c % 2;
  for (let k = 0; k < 4; k++) {
    if (cnt) cnt.n++;
    if (g[r * 4 + k] === d) return r * 4 + k;
    if (g[k * 4 + c] === d) return k * 4 + c;
    if (g[(br + (k >> 1)) * 4 + bc + (k & 1)] === d) return (br + (k >> 1)) * 4 + bc + (k & 1);
  }
  return -1;
};
function suCheck(I) {
  const g = suGrid(I.grid);
  if (g.length !== 16) return "Grid: give exactly 16 cells (digits 1 to 4, or . for empty).";
  for (let i = 0; i < 16; i++) if (g[i]) {
    const d = g[i];
    g[i] = 0;
    const clash = suOk(g, i, d);
    g[i] = d;
    if (clash >= 0) return `Grid: the ${d}s clash with each other already.`;
  }
  return "";
}
function suRun(g0) {
  const g = [...g0], cnt = { n: 0 };
  let call = 0, ok = 0;
  const go = () => {
    call++;
    const i = g.indexOf(0);
    if (i < 0) return true;
    for (let d = 1; d <= 4; d++) {
      ok++;
      if (suOk(g, i, d) === -1) {
        g[i] = d;
        if (go()) return true;
        g[i] = 0;
      }
    }
    return false;
  };
  const solved = go();
  return { call, cmp: ok, solved, g };
}
var SU_SOL = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
alDef({
  id: "sudoku",
  group: "Backtracking",
  title: "Sudoku (4 × 4): fill, check, undo",
  blurb: "Find the first empty cell, try 1 to 4 there, keep a digit that breaks no rule, and undo it if the rest gets stuck.",
  time: "O(4^e) worst case",
  space: "O(e)",
  ops: "Digit checks",
  opk: "cmp",
  cost: "Each of the e empty cells can try up to 4 digits, so the worst case is 4^e. The rules cut almost every branch at once, so real puzzles need far fewer: the counters show how many digits this one tried.",
  inputs: [{ k: "grid", label: "Grid (rows, . = empty)", type: "str", def: "1... .4.2 2... ...1", max: 24, re: SU_RE, reMsg: "use digits 1 to 4, . for empty, spaces between rows" }],
  check: suCheck,
  rand: () => {
    const p = [1, 2, 3, 4].sort(() => Math.random() - 0.5), g = SU_SOL.map((d) => p[d - 1]).map((d) => Math.random() < 0.55 ? "." : d);
    return { grid: [0, 4, 8, 12].map((i) => g.slice(i, i + 4).join("")).join(" ") };
  },
  src: `
def ok(g, i, d):
    r, c = i // 4, i % 4
    br, bc = r - r % 2, c - c % 2
    for k in range(4):
        if g[r * 4 + k] == d or g[k * 4 + c] == d:
            return False
        if g[(br + k // 2) * 4 + bc + k % 2] == d:
            return False
    return True

def solve(g):
    if 0 not in g:                      #@full
        return True
    i = g.index(0)                      #@cell
    for d in range(1, 5):
        if ok(g, i, d):                 #@try
            g[i] = d                    #@put
            if solve(g):
                return True
            g[i] = 0                    #@undo
    return False                        #@fail

grid = [1, 0, 0, 0, 0, 4, 0, 2, 2, 0, 0, 0, 0, 0, 0, 1]   #@call
print(grid if solve(grid) else None)`,
  call: (I) => `grid = ${pyList(suGrid(I.grid))}
print(grid if solve(grid) else None)`,
  java: `
import java.util.*;

public class Main {
    static boolean ok(int[] g, int i, int d) {
        int r = i / 4, c = i % 4, br = r - r % 2, bc = c - c % 2;
        for (int k = 0; k < 4; k++) {
            if (g[r * 4 + k] == d || g[k * 4 + c] == d) return false;
            if (g[(br + k / 2) * 4 + bc + k % 2] == d) return false;
        }
        return true;
    }

    static boolean solve(int[] g) {
        int i = -1;
        for (int j = 0; j < 16; j++) if (g[j] == 0) { i = j; break; }
        if (i < 0) {                        //@full
            return true;
        }
        for (int d = 1; d <= 4; d++) {      //@cell
            if (ok(g, i, d)) {              //@try
                g[i] = d;                   //@put
                if (solve(g)) return true;
                g[i] = 0;                   //@undo
            }
        }
        return false;                       //@fail
    }

    public static void main(String[] args) {
        int[] grid = {1, 0, 0, 0, 0, 4, 0, 2, 2, 0, 0, 0, 0, 0, 0, 1};   //@call
        System.out.println(solve(grid) ? Arrays.toString(grid) : "None");
    }
}`,
  jcall: (I) => `int[] grid = {${suGrid(I.grid).join(", ")}};`,
  pseudo: `
function solve(g)
    if no cell is empty: solved             #@full
    i ← the first empty cell                #@cell
    for d ← 1 to 4
        if d breaks no rule at i            #@try
            write d in cell i               #@put
            if solve(g) works: done
            rub it out                      #@undo
    return stuck                            #@fail

print the grid if solve(grid) works        #@call`,
  trace(I, T) {
    const g = suGrid(I.grid), given = g.map((d2) => d2 > 0);
    let at = null, d = null, clash = -1, fly = null;
    const V = (x = {}) => Object.assign({ g: [...g], given, at, d, clash, fly }, x);
    const vars = () => ({ i: at == null ? "—" : at, d: d == null ? "—" : d });
    const solve = () => {
      at = null;
      d = null;
      clash = -1;
      const i = g.indexOf(0);
      T.s("full", i < 0 ? "No empty cell is left: solved." : `${g.filter((x) => !x).length} empty cell${g.filter((x) => !x).length > 1 ? "s" : ""} left.`, vars(), V());
      if (i < 0) return true;
      at = i;
      T.s("cell", `Work on the first empty cell: row ${Math.floor(i / 4) + 1}, column ${i % 4 + 1}.`, vars(), V());
      for (d = 1; d <= 4; d++) {
        T.op("cmp");
        clash = suOk(g, i, d);
        T.s("try", clash < 0 ? `${d} breaks no rule here.` : `${d} is already in this cell's ${Math.floor(clash / 4) === Math.floor(i / 4) ? "row" : clash % 4 === i % 4 ? "column" : "box"}.`, vars(), V());
        if (clash >= 0) continue;
        g[i] = d;
        clash = -1;
        T.s("put", `Write ${d}, and go on to the next empty cell.`, vars(), V());
        const dd = d;
        if (solve()) return true;
        g[i] = 0;
        at = i;
        d = dd;
        clash = -1;
        T.s("undo", `Everything after this got stuck. Rub out ${dd} and try the next digit.`, vars(), V());
      }
      at = i;
      d = null;
      clash = -1;
      T.s("fail", "No digit fits here. Go back to the cell before and change it.", vars(), V());
      return false;
    };
    const ok = solve();
    at = null;
    d = null;
    const res = ok ? pyList(g) : "None";
    T.s("call", `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s) {
    const G = 56, X0 = 40, Y0 = 34, nodes = [];
    for (let i = 0; i < 16; i++) {
      const r = Math.floor(i / 4), c = i % 4, v = s.g[i];
      let cls = "su" + (((r >> 1) + (c >> 1)) % 2 ? " dk" : "") + (s.given[i] ? " given" : v ? " put" : "");
      if (i === s.at) cls += " cur";
      if (i === s.clash) cls += " bad";
      const t = i === s.at && s.d != null && !v ? s.d : v || "";
      nodes.push({ id: "s" + i, k: "s" + i, kind: "box", x: X0 + c * G + (c > 1 ? 6 : 0), y: Y0 + r * G + (r > 1 ? 6 : 0), w: G - 4, h: G - 4, t, cls });
    }
    return `<div class="lx-wrap">${lxScene(nodes, [], { w: X0 * 2 + 3 * G + 6, h: Y0 * 2 + 3 * G + 6, label: "4 by 4 sudoku", key: [["cur", "cell being filled"], ["gone", "clashes with"]], scale: 0.85 })}</div>`;
  },
  maxN: 16,
  gen: (n) => {
    const g = [...SU_SOL];
    for (let i = 0; i < n && i < 16; i++) g[i] = 0;
    return { grid: g.map((d) => d || ".").join(""), n };
  },
  count: (I) => {
    const r = suRun(suGrid(I.grid));
    return r.cmp ? { cmp: r.cmp } : {};
  }
});
var WS_IN = [{ k: "board", label: "Board (rows)", type: "str", def: "ABCE SFCS ADEE", max: 24, re: /^[A-Z]{1,5}( [A-Z]{1,5}){0,4}$/, reMsg: "use capital letters, rows of equal length separated by spaces" }, { k: "word", label: "Word", type: "str", def: "ABCCED", max: 8, re: /^[A-Z]+$/, reMsg: "use capital letters" }];
var wsRows = (s) => s.trim().split(/\s+/);
function wsRun(rows, word) {
  const b = rows.map((r) => r.split("")), R = b.length, C = b[0].length;
  let call = 0;
  const dfs = (r, c, k) => {
    call++;
    if (k === word.length) return true;
    if (r < 0 || c < 0 || r >= R || c >= C || b[r][c] !== word[k]) return false;
    const ch = b[r][c];
    b[r][c] = "#";
    const hit = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) || dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);
    b[r][c] = ch;
    return hit;
  };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (dfs(r, c, 0)) return { call, hit: true };
  return { call, hit: false };
}
alDef({
  id: "word-search",
  group: "Backtracking",
  title: "Word search on a grid",
  blurb: "Start from every cell, follow neighbours that spell the next letter, mark the path so no cell is used twice, and unmark it on the way back.",
  time: "O(R · C · 4^L)",
  space: "O(L)",
  ops: "Function calls",
  opk: "call",
  cost: "Any of the R × C cells can be a start, and from each letter the path can turn 4 ways, L letters deep. Wrong letters stop a branch at once, so real boards need far fewer calls.",
  inputs: WS_IN,
  check: (I) => {
    const rows = wsRows(I.board);
    return rows.some((r) => r.length !== rows[0].length) ? "Board: every row needs the same number of letters." : "";
  },
  rand: () => {
    const L = "ABCDE", rows = dsRange(3).map(() => dsRange(4).map(() => L[Math.floor(Math.random() * 5)]).join(""));
    const r = Math.floor(Math.random() * 3);
    return { board: rows.join(" "), word: rows[r].slice(0, 2 + Math.floor(Math.random() * 3)) };
  },
  src: `
def exist(board, word):
    rows, cols = len(board), len(board[0])

    def dfs(r, c, k):
        if k == len(word):                      #@found
            return True
        if r < 0 or c < 0 or r >= rows or c >= cols or board[r][c] != word[k]:   #@miss
            return False
        ch = board[r][c]
        board[r][c] = "#"                       #@mark
        hit = dfs(r + 1, c, k + 1) or dfs(r - 1, c, k + 1) or dfs(r, c + 1, k + 1) or dfs(r, c - 1, k + 1)
        board[r][c] = ch                        #@unmark
        return hit

    for r in range(rows):
        for c in range(cols):
            if dfs(r, c, 0):                    #@start
                return True
    return False                                #@none

print(exist([list("ABCE"), list("SFCS"), list("ADEE")], "ABCCED"))   #@call`,
  call: (I) => `print(exist([${wsRows(I.board).map((r) => `list("${r}")`).join(", ")}], "${I.word}"))`,
  java: `
public class Main {
    static char[][] board;
    static String word;

    static boolean dfs(int r, int c, int k) {
        if (k == word.length()) {               //@found
            return true;
        }
        if (r < 0 || c < 0 || r >= board.length || c >= board[0].length || board[r][c] != word.charAt(k)) {   //@miss
            return false;
        }
        char ch = board[r][c];
        board[r][c] = '#';                      //@mark
        boolean hit = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) || dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);
        board[r][c] = ch;                       //@unmark
        return hit;
    }

    static boolean exist(char[][] b, String w) {
        board = b; word = w;
        for (int r = 0; r < b.length; r++) {
            for (int c = 0; c < b[0].length; c++) {
                if (dfs(r, c, 0)) return true;  //@start
            }
        }
        return false;                           //@none
    }

    public static void main(String[] args) {
        System.out.println(exist(new char[][]{"ABCE".toCharArray(), "SFCS".toCharArray(), "ADEE".toCharArray()}, "ABCCED") ? "True" : "False");   //@call
    }
}`,
  jcall: (I) => `System.out.println(exist(new char[][]{${wsRows(I.board).map((r) => `"${r}".toCharArray()`).join(", ")}}, "${I.word}") ? "True" : "False");`,
  pseudo: `
function exist(board, word)
    function dfs(r, c, k)
        if all k letters matched: found      #@found
        if off the board or wrong letter: no #@miss
        mark the cell as used                #@mark
        try down, up, right, left for k + 1
        unmark the cell                      #@unmark
    for each cell: if dfs(cell, 0): yes      #@start
    return no                                #@none

print exist(board, word)                     #@call`,
  trace(I, T) {
    const b = wsRows(I.board).map((r) => r.split("")), R = b.length, C = b[0].length, w = I.word, path = [];
    let probe = null, bad = false, hit = false, fly = null;
    const V = (x = {}) => Object.assign({ b: b.map((r) => [...r]), path: path.map((p) => [...p]), probe, bad, hit, w, fly }, x);
    const vars = (k) => ({ k, letter: k < w.length ? w[k] : "—", path: path.map(([r, c]) => `(${r}, ${c})`).join(" ") || "—" });
    const dfs = (r, c, k) => {
      T.op("call");
      probe = [r, c];
      bad = false;
      if (k === w.length) {
        probe = null;
        hit = true;
        T.s("found", `All ${w.length} letters matched: "${w}" is on the board.`, vars(k), V());
        return true;
      }
      const off = r < 0 || c < 0 || r >= R || c >= C, miss = off || b[r][c] !== w[k];
      if (miss) {
        bad = true;
        T.s("miss", off ? `That step leaves the board.` : b[r][c] === "#" ? `That cell is already on the path.` : `That cell is ${b[r][c]}, not ${w[k]}. Dead end.`, vars(k), V({ probe: off ? null : [r, c] }));
        bad = false;
        probe = null;
        return false;
      }
      const ch = b[r][c];
      b[r][c] = "#";
      path.push([r, c, ch]);
      probe = null;
      T.s("mark", `${ch} matches letter ${k + 1}. Mark it used, then look at its four neighbours for ${k + 1 < w.length ? w[k + 1] : "the end"}.`, vars(k + 1), V());
      const h = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) || dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);
      b[r][c] = ch;
      path.pop();
      probe = null;
      if (!h) T.s("unmark", `No neighbour continues the word from here. Unmark ${ch} and step back.`, vars(k), V());
      else T.s("unmark", "Found: put the letters back on the way out.", vars(k), V());
      return h;
    };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const h = dfs(r, c, 0);
      probe = null;
      T.s("start", h ? "This start worked." : `Starting at row ${r + 1}, column ${c + 1} did not work.`, vars(0), V());
      if (h) {
        T.s("call", "print shows <b>True</b>.", vars(0), V());
        return "True";
      }
    }
    T.s("none", `No start spells "${w}".`, vars(0), V());
    T.s("call", "print shows <b>False</b>.", vars(0), V());
    return "False";
  },
  view(s) {
    const R = s.b.length, C = s.b[0].length, G = 76, X0 = 40, Y0 = 34, nodes = [], links = [], on = {};
    s.path.forEach(([r, c], i) => on[r + "_" + c] = i);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const k = r + "_" + c, p = on[k];
      const isP = s.probe && s.probe[0] === r && s.probe[1] === c;
      nodes.push({ id: "g" + k, k: "g" + k, kind: "box", x: X0 + c * G, y: Y0 + r * G, w: 50, h: 50, t: p != null ? s.path[p][2] : s.b[r][c], cls: "su" + (p != null ? s.hit ? " hit" : " path" : "") + (isP ? s.bad ? " bad" : " cur" : "") });
    }
    for (let i = 1; i < s.path.length; i++) {
      const [a, b] = [s.path[i - 1], s.path[i]];
      links.push({ a: "g" + a[0] + "_" + a[1], b: "g" + b[0] + "_" + b[1], cls: s.hit ? "good" : "on" });
    }
    const wc = {};
    for (let i = 0; i < s.w.length; i++) wc[i] = i < s.path.length ? "found" : i === s.path.length && !s.hit ? "cur" : "";
    return `<div class="lx-wrap">${alCells(s.w.split(""), { cls: wc, label: "The word", small: 1 })}${lxScene(nodes, links, { w: X0 * 2 + (C - 1) * G, h: Y0 * 2 + (R - 1) * G, label: "Letter board", scale: 0.85 })}</div>`;
  },
  gen: (n) => ({ board: "A".repeat(n), word: "AB", n }),
  count: (I) => ({ call: wsRun(wsRows(I.board), I.word).call })
});
function ssRun(nums, t) {
  let call = 0;
  const go = (i, left) => {
    call++;
    if (left === 0) return true;
    if (i === nums.length || left < 0) return false;
    return go(i + 1, left - nums[i]) || go(i + 1, left);
  };
  const hit = go(0, t);
  return { call, hit };
}
alDef({
  id: "subset-sum",
  group: "Backtracking",
  title: "Explore a decision tree: can some numbers make the target?",
  blurb: 'Walk the yes/no tree of "use this number or not", cut a branch as soon as it overshoots, and stop at the first answer.',
  time: "O(2ⁿ) worst case",
  space: "O(n)",
  ops: "Function calls",
  opk: "call",
  cost: "Two branches per number: up to 2ⁿ⁺¹ − 1 calls. Cutting branches that go below 0, and stopping at the first success, usually visits far fewer, as the counters show.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "8, 6, 7, 5", min: 1, max: 4, lo: 1, hi: 20 }, { k: "target", label: "Target", type: "int", def: "12", lo: 1, hi: 40 }],
  rand: () => ({ nums: alRint(4, 2, 12).join(", "), target: String(8 + Math.floor(Math.random() * 15)) }),
  src: `
def can_make(nums, target):
    def go(i, left):
        if left == 0:                       #@hit
            return True
        if i == len(nums) or left < 0:      #@dead
            return False
        return go(i + 1, left - nums[i]) or go(i + 1, left)   #@branch

    return go(0, target)                    #@ret

print(can_make([8, 6, 7, 5], 12))           #@call`,
  call: (I) => `print(can_make(${pyList(I.nums)}, ${I.target}))`,
  java: `
public class Main {
    static int[] nums;

    static boolean go(int i, int left) {
        if (left == 0) {                        //@hit
            return true;
        }
        if (i == nums.length || left < 0) {     //@dead
            return false;
        }
        return go(i + 1, left - nums[i]) || go(i + 1, left);   //@branch
    }

    static boolean canMake(int[] ns, int target) {
        nums = ns;
        return go(0, target);                   //@ret
    }

    public static void main(String[] args) {
        System.out.println(canMake(new int[]{8, 6, 7, 5}, 12) ? "True" : "False");   //@call
    }
}`,
  jcall: (I) => `System.out.println(canMake(${jArr(I.nums)}, ${I.target}) ? "True" : "False");`,
  pseudo: `
function can_make(nums, target)
    function go(i, left)
        if left is 0: yes                       #@hit
        if no numbers left, or overshot: no     #@dead
        use nums[i], or skip it: either works   #@branch
    return go(0, target)                        #@ret

print can_make(nums, target)                    #@call`,
  trace(I, T) {
    const nums = I.nums, ns = [], path = [];
    let cur = null, won = false;
    const V = (x = {}) => Object.assign({ ns: btSnap(ns), path: [...path], cur, won }, x);
    const vars = (i, left) => ({ i, left });
    const go = (i, left, el, ec) => {
      T.op("call");
      const me = btNode(ns, path.length ? path[path.length - 1] : null, String(left), el, ec);
      path.push(me.id);
      cur = me.id;
      const hit = left === 0;
      if (hit) {
        me.res = "hit";
        won = true;
      }
      T.s("hit", hit ? `Nothing left to make: these numbers add up to ${I.target}.` : `${left} still to make.`, vars(i, left), V());
      if (hit) {
        path.pop();
        return true;
      }
      const dead = i === nums.length || left < 0;
      if (dead) me.res = "gone";
      T.s("dead", left < 0 ? `Overshot by ${-left}: cut this branch, nothing below it can work.` : dead ? "No numbers left to try: dead end." : `Still possible. Next number: ${nums[i]}.`, vars(i, left), V());
      if (dead) {
        path.pop();
        cur = path[path.length - 1];
        return false;
      }
      T.s("branch", `Two choices for ${nums[i]}: use it first (left), and only if that fails, skip it (right).`, vars(i, left), V());
      const r2 = go(i + 1, left - nums[i], "+" + nums[i]) || go(i + 1, left, "", "p");
      path.pop();
      cur = path[path.length - 1];
      return r2;
    };
    const r = go(0, I.target);
    cur = null;
    T.s("ret", r ? "Found a way, so the search stopped early: the rest of the tree was never needed." : "Every branch was a dead end.", vars(0, I.target), V());
    T.s("call", `print shows <b>${r ? "True" : "False"}</b>.`, vars(0, I.target), V());
    return r ? "True" : "False";
  },
  view(s) {
    return `<div class="lx-wrap"><p class="lx-note">each node = what is still left to make · solid = use the number, dotted = skip it</p>${btScene(s, { gx: 50, key: BT_KEY })}</div>`;
  },
  maxN: 20,
  gen: (n, kind) => ({ nums: dsRange(n).map(() => 2), target: kind === "best" ? 2 : 2 * n + 1, n }),
  count: (I) => ({ call: ssRun(I.nums, I.target).call })
});

// src/js/26c-b-dp.js
import { esc as esc11 } from "lr-shell";
function dpGrid(rows, o = {}) {
  const head = o.cl ? `<div class="lx-rowl"><i></i>${alCells(o.cl, { noIdx: 1, small: 1, label: "Columns", cls: o.ccls || {} })}</div>` : "";
  const body = rows.map((row, r) => {
    const cls = {};
    row.forEach((_, c) => {
      const k = o.cls ? o.cls(r, c) : "";
      if (k) cls[c] = k;
    });
    return `<div class="lx-rowl"><i>${esc11(o.rl ? String(o.rl[r]) : "")}</i>${alCells(row, { cls, keys: row.map((_, c) => `${o.kp || "d"}${r}-${c}`), noIdx: 1, small: 1, label: "Row " + (o.rl ? o.rl[r] : r) })}</div>`;
  }).join("");
  return `<div class="lx-grid">${head}${body}</div>`;
}
var dpCopy = (t) => t.map((r) => [...r]);
var DP_STR = (k, label, def, max) => ({ k, label, type: "str", def, max, re: /^[a-z]+$/, reMsg: "use lowercase letters" });
var dpWord = (n) => dsRange(n).map((i) => "abcde"[i * 7 % 5]).join("");
alDef({
  id: "climb",
  group: "Dynamic programming",
  title: "Climbing stairs: count the ways",
  blurb: "Taking 1 or 2 steps at a time, count the ways to reach each stair from the ones just below it.",
  time: "O(n)",
  space: "O(n)",
  ops: "Additions",
  opk: "add",
  cost: "Each stair is worked out once, from two answers already in the table: n additions. Trying every route instead would take about 1.6ⁿ calls.",
  inputs: [{ k: "n", label: "Number of stairs", type: "int", def: "6", lo: 1, hi: 12 }],
  rand: () => ({ n: String(3 + Math.floor(Math.random() * 8)) }),
  src: `
def climb(n):
    ways = [0] * (n + 1)                #@init
    ways[0] = 1
    for i in range(1, n + 1):           #@loop
        ways[i] = ways[i - 1] + (ways[i - 2] if i >= 2 else 0)   #@set
    return ways[n]                      #@ret

print(climb(6))                         #@call`,
  call: (I) => `print(climb(${I.n}))`,
  java: `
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
  jcall: (I) => `System.out.println(climb(${I.n}));`,
  pseudo: `
function climb(n)
    ways[0] ← 1 (standing at the bottom)    #@init
    for i ← 1 to n                          #@loop
        ways[i] ← ways[i − 1] + ways[i − 2] #@set
    return ways[n]                          #@ret

print climb(n)                              #@call`,
  trace(I, T) {
    const n = I.n, ways = Array(n + 1).fill(0);
    ways[0] = 1;
    let i = null, fly = null;
    const V = (x = {}) => Object.assign({ n, ways: [...ways], i, fly }, x);
    const vars = () => ({ i: i == null ? "—" : i, ways: pyList(ways) });
    T.s("init", "There is exactly 1 way to be at the bottom: do nothing.", vars(), V());
    for (i = 1; i <= n; i++) {
      T.s("loop", `Stair ${i}: the last move was either 1 step (from stair ${i - 1}) or 2 steps${i >= 2 ? ` (from stair ${i - 2})` : ", which is not possible yet"}.`, vars(), V());
      ways[i] = ways[i - 1] + (i >= 2 ? ways[i - 2] : 0);
      T.op("add");
      fly = [{ from: "st" + (i - 1), to: "st" + i, text: String(ways[i - 1]) }];
      if (i >= 2) fly.push({ from: "st" + (i - 2), to: "st" + i, text: String(ways[i - 2]) });
      T.s("set", i >= 2 ? `${ways[i - 1]} + ${ways[i - 2]} = ${ways[i]} ways to reach stair ${i}.` : `${ways[i]} way to reach stair 1.`, vars(), V());
      fly = null;
    }
    i = null;
    T.s("ret", `${ways[n]} ways to climb ${n} stairs.`, vars(), V());
    T.s("call", `print shows <b>${ways[n]}</b>.`, vars(), V());
    return String(ways[n]);
  },
  view(s) {
    const nodes = s.ways.map((w, k) => ({
      id: "st" + k,
      k: "st" + k,
      kind: "box",
      x: 40 + k * 62,
      y: 40 + (s.n - k) * 22,
      w: 56,
      h: 40,
      t: w ? w : "",
      sub: "stair " + k,
      cls: "stair" + (k === s.i ? " cur" : "") + (s.i != null && (k === s.i - 1 || k === s.i - 2) ? " val" : "") + (s.i == null && k === s.n && s.ways[s.n] ? " hit" : "")
    }));
    return `<div class="lx-wrap">${lxScene(nodes, [], { w: 80 + s.n * 62, h: 100 + s.n * 22, label: "Stairs with the number of ways to reach each", scale: 0.85 })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ n }),
  count: (I) => ({ add: I.n })
});
alDef({
  id: "house-robber",
  group: "Dynamic programming",
  title: "House robber: never two neighbours",
  blurb: "Collect the most money from a street without taking from two houses side by side. Each house: take it (plus the best two back) or skip it.",
  time: "O(n)",
  space: "O(n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "One max per house, from two answers already worked out: n comparisons. Trying every allowed set of houses would be exponential.",
  inputs: [{ k: "nums", label: "Money in each house", type: "ints", def: "6, 2, 8, 9, 4, 3", min: 1, max: 9, lo: 0, hi: 99 }],
  rand: () => ({ nums: alRint(5 + Math.floor(Math.random() * 4), 1, 30).join(", ") }),
  src: `
def rob(houses):
    best = [0] * (len(houses) + 1)                  #@init
    for i in range(1, len(houses) + 1):             #@loop
        take = houses[i - 1] + (best[i - 2] if i >= 2 else 0)   #@pick
        best[i] = max(best[i - 1], take)            #@set
    return best[-1]                                 #@ret

print(rob([6, 2, 8, 9, 4, 3]))                      #@call`,
  call: (I) => `print(rob(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(rob(${jArr(I.nums)}));`,
  pseudo: `
function rob(houses)
    best[0] ← 0 (no houses, no money)        #@init
    for i ← 1 to n                           #@loop
        take ← house i + best[i − 2]         #@pick
        best[i] ← max(best[i − 1], take)     #@set
    return best[n]                           #@ret

print rob(houses)                            #@call`,
  trace(I, T) {
    const h = I.nums, n = h.length, best = Array(n + 1).fill(0);
    let i = null, take = null, took = null, fly = null;
    const V = (x = {}) => Object.assign({ h, best: [...best], i, take, took, fly }, x);
    const vars = () => ({ i: i == null ? "—" : i, take: take == null ? "—" : take, best: pyList(best) });
    T.s("init", "best[i] will be the most money from the first i houses. With no houses, 0.", vars(), V());
    for (i = 1; i <= n; i++) {
      take = null;
      took = null;
      T.s("loop", `House ${i} holds ${h[i - 1]}.`, vars(), V());
      take = h[i - 1] + (i >= 2 ? best[i - 2] : 0);
      fly = [{ from: "hs" + (i - 1), to: "bt" + i, text: String(h[i - 1]) }];
      if (i >= 2) fly.push({ from: "bt" + (i - 2), to: "bt" + i, text: "+" + best[i - 2] });
      T.s("pick", `Take it: ${h[i - 1]} plus the best from two houses back (${i >= 2 ? best[i - 2] : 0}) = ${take}.`, vars(), V());
      fly = null;
      T.op("cmp");
      took = take > best[i - 1];
      best[i] = Math.max(best[i - 1], take);
      T.s("set", took ? `${take} beats skipping it (${best[i - 1]}): best is ${best[i]}.` : `Skipping it keeps ${best[i - 1]}, at least as good as ${take}. Best is ${best[i]}.`, vars(), V({ fly: took ? null : [{ from: "bt" + (i - 1), to: "bt" + i, text: String(best[i - 1]) }] }));
    }
    i = null;
    take = null;
    took = null;
    T.s("ret", `The most money is ${best[n]}.`, vars(), V());
    T.s("call", `print shows <b>${best[n]}</b>.`, vars(), V());
    return String(best[n]);
  },
  view(s) {
    const hc = {}, bc = {};
    if (s.i != null) {
      hc[s.i - 1] = "cur";
      bc[s.i] = "cur";
      if (s.i >= 2) bc[s.i - 2] = "from";
      bc[s.i - 1] = (bc[s.i - 1] ? bc[s.i - 1] + " " : "") + "seen";
    }
    s.best.forEach((_, k) => {
      if (s.i != null && k > s.i) bc[k] = "dim";
    });
    if (s.i == null) bc[s.best.length - 1] = "found";
    return `<div class="lx-wrap">${lxTray("Houses", s.h, { cls: hc, keys: s.h.map((_, k) => "hs" + k) })}${lxTray("best[i]: most money from the first i houses", s.best, { cls: bc, keys: s.best.map((_, k) => "bt" + k) })}${s.take != null ? `<div class="sc-chips">${scChip("take", "take it", s.take, s.took ? "good" : "")}${scChip("skip", "skip it", s.best[s.i - 1], s.took === false ? "good" : "")}</div>` : ""}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ nums: dsRange(n).map((i) => i * 37 % 50) }),
  count: (I) => ({ cmp: I.nums.length })
});
var KN_IN = [{ k: "items", label: "Items (value-weight)", type: "pairs", def: "6-1, 10-2, 12-3", min: 1, max: 4 }, { k: "cap", label: "Bag holds", type: "int", def: "5", lo: 1, hi: 8 }];
alDef({
  id: "knapsack",
  group: "Dynamic programming",
  title: "0/1 knapsack: take an item or leave it",
  blurb: "Each item goes in whole or not at all. Fill a table: the best value using the first i items in a bag of size c.",
  time: "O(n · W)",
  space: "O(n · W)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "One cell per item and bag size: (n + 1) × (W + 1) cells, each from two cells in the row above. Trying every set of items instead is 2ⁿ.",
  inputs: KN_IN,
  check: (I) => I.items.some(([v, w]) => w < 1 || w > 8 || v < 1) ? "Items: each weight from 1 to 8, each value at least 1." : "",
  rand: () => ({ items: dsRange(3).map(() => `${2 + Math.floor(Math.random() * 20)}-${1 + Math.floor(Math.random() * 4)}`).join(", "), cap: String(3 + Math.floor(Math.random() * 5)) }),
  src: `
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
  call: (I) => `print(knapsack(${grPy(I.items)}, ${I.cap}))`,
  java: `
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
  jcall: (I) => `System.out.println(knapsack(${grJ(I.items)}, ${I.cap}));`,
  pseudo: `
function knapsack(items, cap)
    dp ← table of 0s, rows 0..n, columns 0..cap   #@init
    for each item i (value v, weight w)          #@row
        for each bag size c
            leave it: dp[i − 1][c]
            take it, if it fits and is better    #@cmp
                dp[i][c] ← dp[i − 1][c − w] + v  #@take
    return dp[n][cap]                            #@ret

print knapsack(items, cap)                       #@call`,
  trace(I, T) {
    const it = I.items, n = it.length, W = I.cap, dp = dsRange(n + 1).map(() => Array(W + 1).fill(0));
    let at = null, src = null, fly = null, filled = 0;
    const V = (x = {}) => Object.assign({ it, W, dp: dpCopy(dp), at, src, fly, filled }, x);
    const vars = () => ({ i: at ? at[0] : "—", c: at ? at[1] : "—" });
    T.s("init", 'Row 0 means "no items yet": worth 0 at every bag size.', vars(), V());
    for (let i = 1; i <= n; i++) {
      const [v, w] = it[i - 1];
      at = null;
      src = null;
      T.s("row", `Now item ${i}: worth ${v}, weighs ${w}. Fill its row, one bag size at a time.`, vars(), V({ filled: (i - 1) * (W + 1) }));
      for (let c = 0; c <= W; c++) {
        dp[i][c] = dp[i - 1][c];
        at = [i, c];
        filled = (i - 1) * (W + 1) + c + 1;
        T.op("cmp");
        const fits = w <= c, better = fits && dp[i - 1][c - w] + v > dp[i][c];
        src = fits ? [i - 1, c - w] : null;
        fly = [{ from: `kn${i - 1}-${c}`, to: `kn${i}-${c}`, text: String(dp[i - 1][c]) }];
        T.s("cmp", !fits ? `Bag size ${c}: item ${i} (weight ${w}) does not fit. Copy the value without it: ${dp[i - 1][c]}.` : better ? `Bag size ${c}: leave it = ${dp[i - 1][c]}; take it = ${v} + best for size ${c - w} without it (${dp[i - 1][c - w]}) = ${dp[i - 1][c - w] + v}. Taking wins.` : `Bag size ${c}: take it = ${v} + ${dp[i - 1][c - w]} = ${dp[i - 1][c - w] + v}, not better than leaving it (${dp[i - 1][c]}).`, vars(), V());
        fly = null;
        if (better) {
          dp[i][c] = dp[i - 1][c - w] + v;
          fly = [{ from: `kn${i - 1}-${c - w}`, to: `kn${i}-${c}`, text: "+" + v }];
          T.s("take", `Write ${dp[i][c]}.`, vars(), V());
          fly = null;
        }
      }
    }
    at = null;
    src = null;
    T.s("ret", `The best value that fits in ${W} is ${dp[n][W]}: the bottom-right cell.`, vars(), V({ filled: (n + 1) * (W + 1), done: 1 }));
    T.s("call", `print shows <b>${dp[n][W]}</b>.`, vars(), V({ filled: (n + 1) * (W + 1), done: 1 }));
    return String(dp[n][W]);
  },
  view(s) {
    const W = s.W, rl = ["none", ...s.it.map(([v, w], k) => `${v}/${w}`)];
    const cls = (r, c) => {
      if (s.at && s.at[0] === r && s.at[1] === c) return "cur";
      if (s.src && s.src[0] === r && s.src[1] === c) return "from";
      if (s.at && r === s.at[0] - 1 && c === s.at[1]) return "seen";
      if (s.done && r === s.it.length && c === W) return "found";
      if (r > 0 && (r - 1) * (W + 1) + c >= (s.filled || 0)) return "dim";
      return "";
    };
    return `<div class="lx-wrap"><p class="lx-note">rows: items (value/weight) · columns: bag size</p>${dpGrid(s.dp, { rl, cl: dsRange(W + 1), cls, kp: "kn" })}${scFly(s.fly)}</div>`;
  },
  maxN: 200,
  gen: (n) => ({ items: dsRange(n).map((i) => [1 + i * 13 % 20, 1 + i % 8]), cap: 8, n }),
  count: (I) => ({ cmp: I.items.length * (I.cap + 1) })
});
alDef({
  id: "lcs",
  group: "Dynamic programming",
  title: "Longest common subsequence",
  blurb: "How many letters can two words share in the same order? Fill a grid: a match extends the diagonal, otherwise keep the better neighbour.",
  time: "O(m · n)",
  space: "O(m · n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "One cell per pair of prefixes, m × n cells, each from up to three neighbours already filled. Trying every subsequence of one word is 2ᵐ.",
  inputs: [DP_STR("a", "First word", "abcbdab", 7), DP_STR("b", "Second word", "bdcaba", 7)],
  rand: () => {
    const w = () => dsRange(4 + Math.floor(Math.random() * 3)).map(() => "abcd"[Math.floor(Math.random() * 4)]).join("");
    return { a: w(), b: w() };
  },
  src: `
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
  call: (I) => `print(lcs("${I.a}", "${I.b}"))`,
  java: `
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
  jcall: (I) => `System.out.println(lcs("${I.a}", "${I.b}"));`,
  pseudo: `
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
  trace(I, T) {
    const a = I.a, b = I.b, m = a.length, n = b.length, dp = dsRange(m + 1).map(() => Array(n + 1).fill(0));
    let at = null, src = [], fly = null, filled = -1, eq = null;
    const V = (x = {}) => Object.assign({ a, b, dp: dpCopy(dp), at, src, fly, filled, eq }, x);
    const vars = () => ({ i: at ? at[0] : "—", j: at ? at[1] : "—" });
    T.s("init", "Row 0 and column 0 stand for an empty word: nothing in common, so 0.", vars(), V());
    for (let i = 1; i <= m; i++) {
      at = null;
      src = [];
      T.s("row", `Row for "${a.slice(0, i)}": compare it with longer and longer starts of "${b}".`, vars(), V());
      for (let j = 1; j <= n; j++) {
        at = [i, j];
        src = [];
        T.op("cmp");
        eq = a[i - 1] === b[j - 1];
        filled = (i - 1) * n + j - 1;
        T.s("cmp", eq ? `'${a[i - 1]}' and '${b[j - 1]}' match.` : `'${a[i - 1]}' and '${b[j - 1]}' differ.`, vars(), V());
        if (eq) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
          src = [[i - 1, j - 1]];
          fly = [{ from: `lc${i - 1}-${j - 1}`, to: `lc${i}-${j}`, text: "+1" }];
          T.s("match", `Use the match: the best without both letters (${dp[i - 1][j - 1]}) plus 1 = ${dp[i][j]}.`, vars(), V({ filled: filled + 1 }));
        } else {
          const up = dp[i - 1][j], left = dp[i][j - 1];
          dp[i][j] = Math.max(up, left);
          src = up >= left ? [[i - 1, j]] : [[i, j - 1]];
          fly = [{ from: `lc${src[0][0]}-${src[0][1]}`, to: `lc${i}-${j}`, text: String(dp[i][j]) }];
          T.s("best", `Drop one of the two letters and keep the better: up ${up}, left ${left}. ${dp[i][j]}.`, vars(), V({ filled: filled + 1 }));
        }
        fly = null;
      }
    }
    at = null;
    src = [];
    eq = null;
    T.s("ret", `They share ${dp[m][n]} letters in order.`, vars(), V({ filled: m * n, done: 1 }));
    T.s("call", `print shows <b>${dp[m][n]}</b>.`, vars(), V({ filled: m * n, done: 1 }));
    return String(dp[m][n]);
  },
  view(s) {
    const m = s.a.length, n = s.b.length;
    const cls = (r, c) => {
      if (s.at && s.at[0] === r && s.at[1] === c) return s.eq ? "cur found" : "cur";
      if (s.src.some(([x, y]) => x === r && y === c)) return "from";
      if (s.at && (r === s.at[0] - 1 && c === s.at[1] || r === s.at[0] && c === s.at[1] - 1 || r === s.at[0] - 1 && c === s.at[1] - 1)) return "seen";
      if (s.done && r === m && c === n) return "found";
      if (r > 0 && c > 0 && (r - 1) * n + c - 1 >= s.filled) return "dim";
      return "";
    };
    const ccls = {};
    if (s.at) ccls[s.at[1]] = "cur";
    return `<div class="lx-wrap">${dpGrid(s.dp, { rl: ["", ...s.a.split("")].map((x, r) => s.at && s.at[0] === r ? "▸" + x : x), cl: ["·", ...s.b.split("")], ccls, cls, kp: "lc" })}${scFly(s.fly)}</div>`;
  },
  maxN: 400,
  gen: (n) => ({ a: dpWord(n), b: dpWord(n).split("").reverse().join(""), n }),
  count: (I) => ({ cmp: I.a.length * I.b.length })
});
alDef({
  id: "lis",
  group: "Dynamic programming",
  title: "Longest increasing subsequence",
  blurb: "For each number, the longest rising run that ends on it is one more than the best run ending on a smaller number before it.",
  time: "O(n²)",
  space: "O(n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Each number looks back at every earlier one: 0 + 1 + … + (n − 1) = n(n − 1)/2 comparisons. (A cleverer O(n log n) method exists, using binary search.)",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "12, 4, 15, 6, 9, 3, 20, 11", min: 1, max: 9, lo: -99, hi: 999 }],
  rand: () => ({ nums: alRint(6 + Math.floor(Math.random() * 3), 1, 30).join(", ") }),
  src: `
def lis(nums):
    best = [1] * len(nums)                      #@init
    for i in range(len(nums)):                  #@loop
        for j in range(i):
            if nums[j] < nums[i] and best[j] + 1 > best[i]:   #@cmp
                best[i] = best[j] + 1           #@set
    return max(best)                            #@ret

print(lis([12, 4, 15, 6, 9, 3, 20, 11]))        #@call`,
  call: (I) => `print(lis(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(lis(${jArr(I.nums)}));`,
  pseudo: `
function lis(nums)
    best[i] ← 1 for every i (the number alone)   #@init
    for each i                                   #@loop
        for each j before i
            if nums[j] < nums[i] and best[j] + 1 beats best[i]   #@cmp
                best[i] ← best[j] + 1            #@set
    return the largest best                      #@ret

print lis(nums)                                  #@call`,
  trace(I, T) {
    const a = I.nums, n = a.length, best = Array(n).fill(1);
    let i = null, j = null, ok = null, fly = null;
    const V = (x = {}) => Object.assign({ a, best: [...best], i, j, ok, fly }, x);
    const vars = () => ({ i: i == null ? "—" : i, j: j == null ? "—" : j, best: pyList(best) });
    T.s("init", "Every number alone is a rising run of length 1.", vars(), V());
    for (i = 0; i < n; i++) {
      j = null;
      ok = null;
      T.s("loop", `${a[i]}: which earlier run can it extend?`, vars(), V());
      for (j = 0; j < i; j++) {
        T.op("cmp");
        ok = a[j] < a[i] && best[j] + 1 > best[i];
        T.s("cmp", a[j] >= a[i] ? `${a[j]} is not smaller than ${a[i]}: can't come before it.` : ok ? `${a[j]} < ${a[i]}, and its run (${best[j]}) + 1 beats ${best[i]}.` : `${a[j]} < ${a[i]}, but ${best[j]} + 1 does not beat ${best[i]}.`, vars(), V());
        if (ok) {
          best[i] = best[j] + 1;
          fly = [{ from: "ls" + j, to: "ls" + i, text: "+1" }];
          T.s("set", `The run ending at ${a[i]} is now ${best[i]} long.`, vars(), V());
          fly = null;
        }
      }
    }
    i = null;
    j = null;
    ok = null;
    const m = Math.max(...best);
    T.s("ret", `The longest rising run has ${m} numbers.`, vars(), V({ done: 1 }));
    T.s("call", `print shows <b>${m}</b>.`, vars(), V({ done: 1 }));
    return String(m);
  },
  view(s) {
    const ac = {}, bc = {}, ptr = {};
    if (s.i != null) {
      ac[s.i] = "cur";
      bc[s.i] = "cur";
      alPtr(ptr, s.i, "i");
    }
    if (s.j != null) {
      ac[s.j] = s.a[s.j] < s.a[s.i] ? "from" : "dim";
      bc[s.j] = s.ok ? "from" : "";
      alPtr(ptr, s.j, "j");
    }
    if (s.i != null) s.best.forEach((_, k) => {
      if (k > s.i) bc[k] = "dim";
    });
    if (s.done) {
      const m = Math.max(...s.best);
      s.best.forEach((b, k) => {
        if (b === m) bc[k] = "found";
      });
    }
    return `<div class="lx-wrap">${lxTray("Numbers", s.a, { cls: ac, ptr })}${lxTray("Longest rising run ending here", s.best, { cls: bc, keys: s.best.map((_, k) => "ls" + k), noIdx: 1 })}${scFly(s.fly)}</div>`;
  },
  maxN: 3e3,
  gen: (n) => ({ nums: dsRange(n) }),
  count: (I) => {
    const n = I.nums.length;
    return n > 1 ? { cmp: n * (n - 1) / 2 } : {};
  }
});
alDef({
  id: "edit-distance",
  group: "Dynamic programming",
  title: "Edit distance: fewest changes",
  blurb: "Turn one word into another with the fewest inserts, deletes and swaps of a letter. Each cell is the cheapest of three moves.",
  time: "O(m · n)",
  space: "O(m · n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "One cell per pair of prefixes, m × n, each a min of three neighbours already filled.",
  inputs: [DP_STR("a", "From", "bread", 7), DP_STR("b", "To", "beard", 7)],
  rand: () => {
    const w = () => dsRange(3 + Math.floor(Math.random() * 4)).map(() => "abcde"[Math.floor(Math.random() * 5)]).join("");
    return { a: w(), b: w() };
  },
  src: `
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
  call: (I) => `print(edit("${I.a}", "${I.b}"))`,
  java: `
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
  jcall: (I) => `System.out.println(edit("${I.a}", "${I.b}"));`,
  pseudo: `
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
  trace(I, T) {
    const a = I.a, b = I.b, m = a.length, n = b.length, dp = dsRange(m + 1).map((i) => dsRange(n + 1).map((j) => i === 0 || j === 0 ? i + j : 0));
    let at = null, src = [], fly = null, filled = -1, eq = null, move = "";
    const V = (x = {}) => Object.assign({ a, b, dp: dpCopy(dp), at, src, fly, filled, eq, move }, x);
    const vars = () => ({ i: at ? at[0] : "—", j: at ? at[1] : "—" });
    T.s("init", `The edges are easy: turning "${a.slice(0, 2)}…" into nothing takes one delete per letter, and nothing into "${b.slice(0, 2)}…" one insert per letter.`, vars(), V());
    for (let i = 1; i <= m; i++) {
      at = null;
      src = [];
      move = "";
      T.s("row", `Row for "${a.slice(0, i)}".`, vars(), V());
      for (let j = 1; j <= n; j++) {
        at = [i, j];
        src = [];
        move = "";
        T.op("cmp");
        eq = a[i - 1] === b[j - 1];
        filled = (i - 1) * n + j - 1;
        T.s("cmp", eq ? `'${a[i - 1]}' and '${b[j - 1]}' are the same letter.` : `'${a[i - 1]}' and '${b[j - 1]}' differ: one change is needed here.`, vars(), V());
        if (eq) {
          dp[i][j] = dp[i - 1][j - 1];
          src = [[i - 1, j - 1]];
          fly = [{ from: `ed${i - 1}-${j - 1}`, to: `ed${i}-${j}`, text: String(dp[i][j]) }];
          T.s("same", `Keep it for free: same cost as without both letters, ${dp[i][j]}.`, vars(), V({ filled: filled + 1 }));
        } else {
          const del = dp[i - 1][j], ins = dp[i][j - 1], sw = dp[i - 1][j - 1], mn = Math.min(del, ins, sw);
          dp[i][j] = 1 + mn;
          src = mn === del ? [[i - 1, j]] : mn === ins ? [[i, j - 1]] : [[i - 1, j - 1]];
          move = mn === del ? `delete '${a[i - 1]}'` : mn === ins ? `insert '${b[j - 1]}'` : `swap '${a[i - 1]}' for '${b[j - 1]}'`;
          fly = [{ from: `ed${src[0][0]}-${src[0][1]}`, to: `ed${i}-${j}`, text: "+1" }];
          T.s("edit", `Cheapest: ${move} (delete ${del}, insert ${ins}, swap ${sw}). 1 + ${mn} = ${dp[i][j]}.`, vars(), V({ filled: filled + 1 }));
        }
        fly = null;
      }
    }
    at = null;
    src = [];
    eq = null;
    move = "";
    T.s("ret", `${dp[m][n]} change${dp[m][n] === 1 ? "" : "s"} turn "${a}" into "${b}".`, vars(), V({ filled: m * n, done: 1 }));
    T.s("call", `print shows <b>${dp[m][n]}</b>.`, vars(), V({ filled: m * n, done: 1 }));
    return String(dp[m][n]);
  },
  view(s) {
    const m = s.a.length, n = s.b.length;
    const cls = (r, c) => {
      if (s.at && s.at[0] === r && s.at[1] === c) return "cur";
      if (s.src.some(([x, y]) => x === r && y === c)) return "from";
      if (s.at && (r === s.at[0] - 1 && c === s.at[1] || r === s.at[0] && c === s.at[1] - 1 || r === s.at[0] - 1 && c === s.at[1] - 1)) return "seen";
      if (s.done && r === m && c === n) return "found";
      if (r > 0 && c > 0 && (r - 1) * n + c - 1 >= s.filled) return "dim";
      return "";
    };
    const ccls = {};
    if (s.at) ccls[s.at[1]] = "cur";
    return `<div class="lx-wrap"><p class="lx-note">${s.move ? "move: <b>" + esc11(s.move) + "</b>" : 'rows: "' + esc11(s.a) + '" · columns: "' + esc11(s.b) + '"'}</p>${dpGrid(s.dp, { rl: ["", ...s.a.split("")].map((x, r) => s.at && s.at[0] === r ? "▸" + x : x), cl: ["·", ...s.b.split("")], ccls, cls, kp: "ed" })}${scFly(s.fly)}</div>`;
  },
  maxN: 400,
  gen: (n) => ({ a: dpWord(n), b: dpWord(n).split("").reverse().join(""), n }),
  count: (I) => ({ cmp: I.a.length * I.b.length })
});
var GD_IN = [{ k: "nums", label: "Costs, row by row", type: "ints", def: "1, 3, 1, 1, 5, 1, 4, 2, 1", min: 1, max: 16, lo: 0, hi: 99 }, { k: "w", label: "Columns per row", type: "int", def: "3", lo: 1, hi: 4 }];
var gdRows = (I) => dsRange(I.nums.length / I.w).map((r) => I.nums.slice(r * I.w, r * I.w + I.w));
alDef({
  id: "grid-path",
  group: "Dynamic programming",
  title: "Cheapest path through a grid",
  blurb: "Move only right or down from the top-left to the bottom-right. The cheapest way into each square comes from the cheaper of the square above or to the left.",
  time: "O(R · C)",
  space: "O(R · C)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Every square is filled once, with one comparison when both neighbours exist. Counting every path instead: C(R + C − 2, R − 1) paths, which explodes.",
  inputs: GD_IN,
  check: (I) => I.nums.length % I.w ? "Costs: give a whole number of rows (the count must divide by the number of columns)." : "",
  rand: () => {
    const w = 3 + Math.floor(Math.random() * 2);
    return { nums: alRint(w * 3, 1, 9).join(", "), w: String(w) };
  },
  src: `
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
  call: (I) => `print(min_path(${pyNested(gdRows(I))}))`,
  java: `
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
  jcall: (I) => `System.out.println(minPath(new int[][]{${gdRows(I).map((r) => "{" + r.join(", ") + "}").join(", ")}}));`,
  pseudo: `
function min_path(grid)
    dp ← grid of 0s                             #@init
    for each square, row by row                 #@row
        the start costs its own value           #@start
        top row: only from the left             #@left
        left column: only from above            #@up
        else: cheaper of above and left, plus this square   #@both
    return the bottom-right dp                  #@ret

print min_path(grid)                            #@call`,
  trace(I, T) {
    const g = gdRows(I), R = g.length, C = g[0].length, dp = g.map((r) => r.map(() => 0));
    let at = null, src = null, fly = null, done = 0;
    const V = (x = {}) => Object.assign({ g, dp: dpCopy(dp), at, src, fly, done }, x);
    const vars = () => ({ r: at ? at[0] : "—", c: at ? at[1] : "—" });
    T.s("init", "dp[r][c] will be the cheapest cost to reach each square.", vars(), V());
    for (let r = 0; r < R; r++) {
      at = null;
      src = null;
      T.s("row", `Row ${r + 1}.`, vars(), V());
      for (let c = 0; c < C; c++) {
        at = [r, c];
        done = r * C + c;
        if (r === 0 && c === 0) {
          dp[0][0] = g[0][0];
          src = null;
          fly = [{ from: "gc0-0", to: "gd0-0", text: String(g[0][0]) }];
          T.s("start", `The start costs ${g[0][0]}.`, vars(), V({ done: done + 1 }));
        } else if (r === 0) {
          dp[r][c] = dp[r][c - 1] + g[r][c];
          src = [r, c - 1];
          fly = [{ from: `gd${r}-${c - 1}`, to: `gd${r}-${c}`, text: "+" + g[r][c] }];
          T.s("left", `Top row: the only way in is from the left. ${dp[r][c - 1]} + ${g[r][c]} = ${dp[r][c]}.`, vars(), V({ done: done + 1 }));
        } else if (c === 0) {
          dp[r][c] = dp[r - 1][c] + g[r][c];
          src = [r - 1, c];
          fly = [{ from: `gd${r - 1}-${c}`, to: `gd${r}-${c}`, text: "+" + g[r][c] }];
          T.s("up", `Left edge: the only way in is from above. ${dp[r - 1][c]} + ${g[r][c]} = ${dp[r][c]}.`, vars(), V({ done: done + 1 }));
        } else {
          T.op("cmp");
          const up = dp[r - 1][c], left = dp[r][c - 1];
          dp[r][c] = Math.min(up, left) + g[r][c];
          src = up <= left ? [r - 1, c] : [r, c - 1];
          fly = [{ from: `gd${src[0]}-${src[1]}`, to: `gd${r}-${c}`, text: "+" + g[r][c] }];
          T.s("both", `From above costs ${up}, from the left ${left}. Take the cheaper, ${Math.min(up, left)}, plus ${g[r][c]} = ${dp[r][c]}.`, vars(), V({ done: done + 1 }));
        }
        fly = null;
      }
    }
    at = null;
    src = null;
    T.s("ret", `The cheapest path costs ${dp[R - 1][C - 1]}.`, vars(), V({ done: R * C, end: 1 }));
    T.s("call", `print shows <b>${dp[R - 1][C - 1]}</b>.`, vars(), V({ done: R * C, end: 1 }));
    return String(dp[R - 1][C - 1]);
  },
  view(s) {
    const R = s.g.length, C = s.g[0].length;
    const gcls = (r, c) => s.at && s.at[0] === r && s.at[1] === c ? "cur" : "";
    const dcls = (r, c) => {
      if (s.at && s.at[0] === r && s.at[1] === c) return "cur";
      if (s.src && s.src[0] === r && s.src[1] === c) return "from";
      if (s.end && r === R - 1 && c === C - 1) return "found";
      if (r * C + c >= s.done) return "dim";
      return "";
    };
    return `<div class="lx-wrap"><div class="lx-two"><div><p class="lx-note">cost of each square</p>${dpGrid(s.g, { cls: gcls, kp: "gc" })}</div><div><p class="lx-note">cheapest way to get here</p>${dpGrid(s.dp, { cls: dcls, kp: "gd" })}</div></div>${scFly(s.fly)}</div>`;
  },
  maxN: 4e3,
  gen: (n) => ({ nums: dsRange(n).map((i) => 1 + i % 9), w: 1, n }),
  count: (I) => {
    const R = I.nums.length / I.w, C = I.w, k = (R - 1) * (C - 1);
    return k > 0 ? { cmp: k } : {};
  }
});
alDef({
  id: "stock-states",
  group: "Dynamic programming",
  title: "State machine: buy and sell a share",
  blurb: "Each day you are in one of two states: holding a share, or not. Track the best money in each state and move between them day by day.",
  time: "O(n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Two max operations per day after the first: 2(n − 1) comparisons, and only two numbers kept.",
  inputs: [{ k: "nums", label: "Price each day", type: "ints", def: "7, 1, 5, 3, 6, 4", min: 1, max: 9, lo: 0, hi: 999 }],
  rand: () => ({ nums: alRint(6 + Math.floor(Math.random() * 3), 1, 20).join(", ") }),
  src: `
def max_profit(prices):
    hold, free = -prices[0], 0                      #@init
    for p in prices[1:]:                            #@loop
        hold, free = max(hold, free - p), max(free, hold + p)   #@step
    return free                                     #@ret

print(max_profit([7, 1, 5, 3, 6, 4]))               #@call`,
  call: (I) => `print(max_profit(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(maxProfit(${jArr(I.nums)}));`,
  pseudo: `
function max_profit(prices)
    hold ← −price on day 1 (bought), free ← 0   #@init
    for each later day's price p                #@loop
        hold ← best of: keep holding, or buy today (free − p)
        free ← best of: keep waiting, or sell today (hold + p)   #@step
    return free                                 #@ret

print max_profit(prices)                        #@call`,
  trace(I, T) {
    const pr = I.nums;
    let hold = -pr[0], free = 0, day = 0, buy = null, sell = null, fly = null;
    const V = (x = {}) => Object.assign({ pr, hold, free, day, buy, sell, fly }, x);
    const vars = () => ({ p: pr[day], hold, free });
    T.s("init", `Day 1: either buy at ${pr[0]} (holding, money −${pr[0]}) or do nothing (free, money 0).`, vars(), V());
    for (day = 1; day < pr.length; day++) {
      buy = null;
      sell = null;
      const p = pr[day];
      T.s("loop", `Day ${day + 1}: the price is ${p}.`, vars(), V());
      T.op("cmp", 2);
      const h = Math.max(hold, free - p), f = Math.max(free, hold + p);
      buy = free - p > hold;
      sell = hold + p > free;
      fly = [];
      if (buy) fly.push({ from: "sfree", to: "shold", text: "buy " + p });
      if (sell) fly.push({ from: "shold", to: "sfree", text: "sell " + p });
      const was = [hold, free];
      hold = h;
      free = f;
      T.s("step", `Holding: keep (${was[0]}) or buy today (${was[1]} − ${p} = ${was[1] - p}): ${hold}. Free: keep (${was[1]}) or sell today (${was[0]} + ${p} = ${was[0] + p}): ${free}.`, vars(), V());
      fly = null;
    }
    day = pr.length - 1;
    buy = null;
    sell = null;
    T.s("ret", `End free, not holding: the most profit is ${free}.`, vars(), V({ done: 1 }));
    T.s("call", `print shows <b>${free}</b>.`, vars(), V({ done: 1 }));
    return String(free);
  },
  view(s) {
    const nodes = [
      { id: "shold", k: "shold", kind: "box", x: 90, y: 96, w: 130, h: 64, t: String(s.hold), sub: "holding a share", cls: "state" + (s.buy ? " cur" : "") },
      { id: "sfree", k: "sfree", kind: "box", x: 350, y: 96, w: 130, h: 64, t: String(s.free), sub: "not holding", cls: "state" + (s.sell ? " cur" : "") + (s.done ? " hit" : "") }
    ];
    const links = [{ a: "sfree", b: "shold", bend: -56, label: "buy: − price", cls: s.buy ? "on" : "" }, { a: "shold", b: "sfree", bend: -56, label: "sell: + price", cls: s.sell ? "on" : "" }];
    const pc = {};
    s.pr.forEach((_, k) => {
      if (k < s.day) pc[k] = "seen";
    });
    pc[s.day] = "cur";
    return `<div class="lx-wrap">${lxTray("Price each day", s.pr, { cls: pc })}${lxScene(nodes, links, { w: 440, h: 200, label: "Two states and the moves between them", scale: 0.9 })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ nums: dsRange(n).map((i) => 1 + i * 7 % 10) }),
  count: (I) => I.nums.length > 1 ? { cmp: 2 * (I.nums.length - 1) } : {}
});
alDef({
  id: "rob-two",
  group: "Dynamic programming",
  title: "Space saving: keep only two numbers",
  blurb: "House robber again, but each answer only needs the last two, so keep two numbers and slide them along instead of a whole table.",
  time: "O(n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Still one max per house: n comparisons. Memory drops from n + 1 numbers to 2, whatever n is.",
  inputs: [{ k: "nums", label: "Money in each house", type: "ints", def: "6, 2, 8, 9, 4, 3", min: 1, max: 9, lo: 0, hi: 99 }],
  rand: () => ({ nums: alRint(5 + Math.floor(Math.random() * 4), 1, 30).join(", ") }),
  src: `
def rob(houses):
    prev2, prev1 = 0, 0                              #@init
    for h in houses:                                 #@loop
        prev2, prev1 = prev1, max(prev1, prev2 + h)  #@set
    return prev1                                     #@ret

print(rob([6, 2, 8, 9, 4, 3]))                       #@call`,
  call: (I) => `print(rob(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(rob(${jArr(I.nums)}));`,
  pseudo: `
function rob(houses)
    prev2 ← 0, prev1 ← 0 (best two back, one back)   #@init
    for each house h                                 #@loop
        slide: prev2 ← prev1, prev1 ← max(prev1, prev2 + h)   #@set
    return prev1                                     #@ret

print rob(houses)                                    #@call`,
  trace(I, T) {
    const h = I.nums;
    let p2 = 0, p1 = 0, i = -1, fly = null, gen = 0;
    const V = (x = {}) => Object.assign({ h, p2, p1, i, fly, gen }, x);
    const vars = () => ({ h: i >= 0 && i < h.length ? h[i] : "—", prev2: p2, prev1: p1 });
    T.s("init", "Only two numbers: the best up to two houses back, and up to one house back. Both start at 0.", vars(), V());
    for (i = 0; i < h.length; i++) {
      T.s("loop", `House ${i + 1} holds ${h[i]}.`, vars(), V());
      T.op("cmp");
      const nx = Math.max(p1, p2 + h[i]);
      const took = p2 + h[i] > p1, a = p2, b = p1;
      p2 = p1;
      p1 = nx;
      gen++;
      T.s("set", `${took ? `Take it: ${a} + ${h[i]} = ${nx}` : `Skip it: keep ${b}`}. The old "two back" (${a}) is thrown away; "one back" slides into its place.`, vars(), V());
    }
    i = h.length;
    T.s("ret", `The most money is ${p1}, using 2 numbers instead of a table of ${h.length + 1}.`, vars(), V());
    T.s("call", `print shows <b>${p1}</b>.`, vars(), V());
    return String(p1);
  },
  view(s) {
    const hc = {}, ptr = {};
    s.h.forEach((_, k) => {
      if (k < s.i) hc[k] = "seen";
    });
    if (s.i >= 0 && s.i < s.h.length) {
      hc[s.i] = "cur";
    }
    if (s.i >= 1 && s.i - 1 < s.h.length) alPtr(ptr, s.i - 1, "prev1");
    if (s.i >= 2 && s.i - 2 < s.h.length) alPtr(ptr, s.i - 2, "prev2");
    const nodes = [
      { id: "a", k: "v" + Math.max(0, s.gen - 1), kind: "box", x: 70, y: 50, w: 96, h: 54, t: String(s.p2), sub: "two back", cls: "state" },
      { id: "b", k: "v" + s.gen, kind: "box", x: 210, y: 50, w: 96, h: 54, t: String(s.p1), sub: "one back", cls: "state cur" }
    ];
    return `<div class="lx-wrap">${lxTray("Houses", s.h, { cls: hc, ptr })}${lxScene(nodes, [], { w: 280, h: 120, label: "The only two numbers kept", scale: 0.9 })}<div class="sc-chips">${scChip("mem", "numbers kept", 2)}${scChip("tbl", "a full table would keep", s.h.length + 1)}</div></div>`;
  },
  gen: (n) => ({ nums: dsRange(n).map((i) => i * 37 % 50) }),
  count: (I) => ({ cmp: I.nums.length })
});

// src/js/26c-c-bits.js
import { esc as esc12 } from "lr-shell";
function bxBits(v, o = {}) {
  const w = o.w || 8, cells = [];
  for (let k = w - 1; k >= 0; k--) {
    const b = Math.floor(v / 2 ** k) % 2;
    cells.push(`<span class="sc-bit ${b ? "one" : ""} ${o.cls && o.cls(k) || ""}" data-k="${esc12(o.keyOf ? o.keyOf(k) : (o.key || "b") + k)}"><b>${b}</b><i>${2 ** k}</i></span>`);
  }
  return `<div class="sc-bits">${o.name ? `<span class="sc-bn">${esc12(o.name)}</span>` : ""}<div class="sc-br">${cells.join("")}</div><span class="sc-bv">= <b>${esc12(String(o.show != null ? o.show : v))}</b></span></div>`;
}
var BX_BYTE = (k, label, def) => ({ k, label, type: "int", def, lo: 0, hi: 255 });
var bxR = () => String(Math.floor(Math.random() * 256));
function bxOp(op) {
  const D = {
    and: {
      id: "bit-and",
      title: "AND: 1 only where both are 1",
      fn: "and_bits",
      jfn: "andBits",
      sym: "&",
      test: "(a >> k) & 1 and (b >> k) & 1",
      jtest: "((a >> k) & 1) == 1 && ((b >> k) & 1) == 1",
      ptest: "both bits are 1",
      f: (x, y) => x && y,
      why: (x, y, r) => r ? "both are 1, so 1" : x || y ? "only one is 1, so 0" : "both are 0, so 0",
      blurb: "Line two numbers up bit by bit. The answer has a 1 only in columns where both numbers have a 1.",
      def: ["12", "10"]
    },
    or: {
      id: "bit-or",
      title: "OR: 1 where either is 1",
      fn: "or_bits",
      jfn: "orBits",
      sym: "|",
      test: "(a >> k) & 1 or (b >> k) & 1",
      jtest: "((a >> k) & 1) == 1 || ((b >> k) & 1) == 1",
      ptest: "either bit is 1",
      f: (x, y) => x || y,
      why: (x, y, r) => x && y ? "both are 1, so 1" : r ? "one of them is 1, so 1" : "both are 0, so 0",
      blurb: "Line two numbers up bit by bit. The answer has a 1 in every column where at least one number has a 1.",
      def: ["12", "10"]
    },
    xor: {
      id: "bit-xor",
      title: "XOR: 1 where the bits differ",
      fn: "xor_bits",
      jfn: "xorBits",
      sym: "^",
      test: "(a >> k) & 1 != (b >> k) & 1",
      jtest: "((a >> k) & 1) != ((b >> k) & 1)",
      ptest: "the two bits differ",
      f: (x, y) => x !== y,
      why: (x, y, r) => r ? "they differ, so 1" : x ? "both are 1: they cancel, 0" : "both are 0, so 0",
      blurb: "Line two numbers up bit by bit. The answer has a 1 where the bits differ; two equal bits cancel out.",
      def: ["12", "10"]
    }
  }[op];
  return {
    group: "Bits and maths",
    title: D.title,
    blurb: D.blurb,
    time: "O(w)",
    space: "O(1)",
    ops: "Comparisons",
    opk: "cmp",
    cost: `One check per bit: w = 8 columns here. The real ${D.sym} operator does all the columns at once in a single processor step.`,
    inputs: [BX_BYTE("a", "a (0 to 255)", D.def[0]), BX_BYTE("b", "b (0 to 255)", D.def[1])],
    rand: () => ({ a: bxR(), b: bxR() }),
    src: `
def ${D.fn}(a, b):
    out = 0                                 #@init
    for k in range(8):                      #@loop
        if ${D.test}:${" ".repeat(Math.max(1, 27 - D.test.length))}#@cmp
            out |= 1 << k                   #@set
    return out                              #@ret

print(${D.fn}(${D.def[0]}, ${D.def[1]}), ${D.def[0]} ${D.sym} ${D.def[1]})   #@call`,
    call: (I) => `print(${D.fn}(${I.a}, ${I.b}), ${I.a} ${D.sym} ${I.b})`,
    java: `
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
    jcall: (I) => `System.out.println(${D.jfn}(${I.a}, ${I.b}) + " " + (${I.a} ${D.sym} ${I.b}));`,
    pseudo: `
function ${D.fn}(a, b)
    out ← 0                                 #@init
    for each bit position k                 #@loop
        if ${D.ptest}${" ".repeat(Math.max(1, 24 - D.ptest.length))}#@cmp
            set bit k of out to 1           #@set
    return out                              #@ret

print ${D.fn}(a, b), and a ${D.sym} b to compare   #@call`,
    trace(I, T) {
      const a = I.a, b = I.b;
      let out = 0, k = null, hit = null, fly = null;
      const V = (x = {}) => Object.assign({ a, b, out, k, hit, fly }, x);
      const vars = () => ({ k: k == null ? "—" : k, out });
      T.s("init", `Write ${a} and ${b} in binary, one above the other. The answer starts as all 0s.`, vars(), V());
      for (k = 0; k < 8; k++) {
        hit = null;
        T.s("loop", `Column worth ${2 ** k}.`, vars(), V());
        const x = a >> k & 1, y = b >> k & 1;
        T.op("cmp");
        hit = !!D.f(x, y);
        T.s("cmp", `a has ${x}, b has ${y}: ${D.why(x, y, hit)}.`, vars(), V());
        if (hit) {
          out |= 1 << k;
          fly = [{ from: "a" + k, to: "o" + k, text: "1" }];
          T.s("set", `Write a 1 in the ${2 ** k} column. Running total ${out}.`, vars(), V());
          fly = null;
        }
      }
      k = null;
      hit = null;
      T.s("ret", `All 8 columns done: ${a} ${D.sym} ${b} = ${out}.`, vars(), V());
      T.s("call", `print shows <b>${out} ${out}</b>: the column-by-column answer and Python's own ${D.sym} agree.`, vars(), V());
      return out + " " + out;
    },
    view(s) {
      const cls = (k) => k === s.k ? "on" : s.k != null && k > s.k ? "dim" : "";
      return `<div class="lx-wrap">${bxBits(s.a, { name: "a", key: "a", cls })}${bxBits(s.b, { name: "b", key: "b", cls })}<p class="lx-note">${D.sym}</p>${bxBits(s.out, { name: "out", key: "o", cls: (k) => k === s.k ? "on" : "" })}${scFly(s.fly)}</div>`;
    },
    count: () => ({ cmp: 8 })
  };
}
alDef(Object.assign(bxOp("and"), { id: "bit-and" }));
alDef(Object.assign(bxOp("or"), { id: "bit-or" }));
alDef(Object.assign(bxOp("xor"), { id: "bit-xor" }));
alDef({
  id: "bit-not",
  group: "Bits and maths",
  title: "NOT: flip every bit",
  blurb: "Turn every 0 into 1 and every 1 into 0. In 8 bits that gives 255 − n; Python's ~n gives −n − 1, because its numbers have no fixed width.",
  time: "O(w)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "One check per bit: 8 here. The ~ operator flips them all in one step.",
  inputs: [BX_BYTE("n", "n (0 to 255)", "5")],
  rand: () => ({ n: bxR() }),
  src: `
def flip(n):
    out = 0                                 #@init
    for k in range(8):                      #@loop
        if not (n >> k) & 1:                #@cmp
            out |= 1 << k                   #@set
    return out                              #@ret

print(flip(5), ~5 & 255, ~5)                #@call`,
  call: (I) => `print(flip(${I.n}), ~${I.n} & 255, ~${I.n})`,
  java: `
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
  jcall: (I) => `System.out.println(flip(${I.n}) + " " + (~${I.n} & 255) + " " + (~${I.n}));`,
  pseudo: `
function flip(n)
    out ← 0                                 #@init
    for each of the 8 bit positions k       #@loop
        if bit k of n is 0                  #@cmp
            set bit k of out to 1           #@set
    return out                              #@ret

print flip(n), ~n kept to 8 bits, and ~n   #@call`,
  trace(I, T) {
    const n = I.n;
    let out = 0, k = null, hit = null, fly = null;
    const V = (x = {}) => Object.assign({ n, out, k, hit, fly }, x);
    const vars = () => ({ k: k == null ? "—" : k, out });
    T.s("init", `${n} in 8 bits. The answer starts as all 0s.`, vars(), V());
    for (k = 0; k < 8; k++) {
      hit = null;
      T.s("loop", `Column worth ${2 ** k}.`, vars(), V());
      T.op("cmp");
      hit = !(n >> k & 1);
      T.s("cmp", hit ? "n has 0 here, so the answer gets a 1." : "n has 1 here, so the answer keeps 0.", vars(), V());
      if (hit) {
        out |= 1 << k;
        fly = [{ from: "n" + k, to: "o" + k, text: "1" }];
        T.s("set", `Write a 1. Running total ${out}.`, vars(), V());
        fly = null;
      }
    }
    k = null;
    hit = null;
    T.s("ret", `Every bit flipped: ${out}, which is 255 − ${n}.`, vars(), V({ done: 1 }));
    T.s("call", `print shows <b>${out} ${out} ${-n - 1}</b>. Python's ~${n} is ${-n - 1}: with no fixed width, flipping also flips the endless 0s in front, which reads as a negative number.`, vars(), V({ done: 1 }));
    return `${out} ${out} ${-n - 1}`;
  },
  view(s) {
    const cls = (k) => k === s.k ? "on" : s.k != null && k > s.k ? "dim" : "";
    return `<div class="lx-wrap">${bxBits(s.n, { name: "n", key: "n", cls })}<p class="lx-note">flip every bit</p>${bxBits(s.out, { name: "~n", key: "o", cls: (k) => k === s.k ? "on" : "" })}${s.done ? `<div class="sc-chips">${scChip("w8", "in 8 bits", s.out)}${scChip("py", "Python ~n", -s.n - 1)}</div>` : ""}${scFly(s.fly)}</div>`;
  },
  count: () => ({ cmp: 8 })
});
alDef({
  id: "bit-shift",
  group: "Bits and maths",
  title: "Shifts: slide the bits",
  blurb: "Shifting left by 1 slides every bit one place up and doubles the number. Shifting right slides them down, halves it, and drops the last bit.",
  time: "O(k)",
  space: "O(1)",
  ops: "Writes",
  opk: "write",
  cost: "One shift per step: k left and k right. A single x << k does it all at once.",
  inputs: [{ k: "n", label: "n (0 to 255)", type: "int", def: "13", lo: 0, hi: 255 }, { k: "k", label: "Shift by", type: "int", def: "2", lo: 1, hi: 4 }],
  rand: () => ({ n: bxR(), k: String(1 + Math.floor(Math.random() * 3)) }),
  src: `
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
  call: (I) => `up, down = shifts(${I.n}, ${I.k})
print(up, down)`,
  java: `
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
  jcall: (I) => `int[] r = shifts(${I.n}, ${I.k}); System.out.println(r[0] + " " + r[1]);`,
  pseudo: `
function shifts(n, k)
    up ← n                              #@init
    k times: up ← up << 1 (double)      #@left
    down ← n
    k times: down ← down >> 1 (halve)   #@right
    return up, down                     #@ret

print shifts(n, k)                      #@call`,
  trace(I, T) {
    const n = I.n;
    let up = n, down = n, su = 0, sd = 0, phase = "up", lost = [];
    const V = (x = {}) => Object.assign({ n, up, down, su, sd, phase, lost: [...lost] }, x);
    const vars = () => ({ up, down });
    T.s("init", `${n} in binary. Watch the bits slide.`, vars(), V());
    for (let i = 0; i < I.k; i++) {
      up = up * 2;
      su++;
      T.op("write");
      T.s("left", `Shift left: every bit moves up one place and a 0 comes in at the right. ${up / 2} × 2 = ${up}.`, vars(), V());
    }
    phase = "down";
    for (let i = 0; i < I.k; i++) {
      const b = down & 1;
      lost.push(b);
      down = down >> 1;
      sd++;
      T.op("write");
      T.s("right", `Shift right: every bit moves down one place and the last bit (${b}) falls off. ${down * 2 + b} // 2 = ${down}.`, vars(), V());
    }
    phase = "end";
    T.s("ret", `${n} << ${I.k} = ${n} × ${2 ** I.k} = ${up}. ${n} >> ${I.k} = ${n} // ${2 ** I.k} = ${down}.`, vars(), V());
    T.s("call", `print shows <b>${up} ${down}</b>.`, vars(), V());
    return up + " " + down;
  },
  view(s) {
    const upRow = bxBits(s.up, { w: 12, name: "n << " + s.su, keyOf: (k) => k >= s.su ? "u" + (k - s.su) : "z" + k, cls: (k) => k < s.su ? "dim" : "" });
    const dnRow = bxBits(s.down, { w: 12, name: "n >> " + s.sd, keyOf: (k) => "d" + (k + s.sd) });
    return `<div class="lx-wrap">${bxBits(s.n, { w: 12, name: "n", key: "n" })}${upRow}${dnRow}${s.lost.length ? `<p class="lx-note">bits dropped off the right end: <b>${s.lost.join(", ")}</b></p>` : ""}</div>`;
  },
  count: (I) => ({ write: 2 * I.k })
});
alDef({
  id: "count-bits",
  group: "Bits and maths",
  title: "Count the 1 bits",
  blurb: "n & (n − 1) wipes out the lowest 1 bit. Do it until n is 0 and count the turns: one per 1 bit.",
  time: "O(number of 1 bits)",
  space: "O(1)",
  ops: "Writes",
  opk: "write",
  cost: "The loop runs once per 1 bit, not once per bit: 3 turns for 1000100100, however long the number is.",
  inputs: [{ k: "n", label: "n (0 to 4095)", type: "int", def: "1188", lo: 0, hi: 4095 }],
  rand: () => ({ n: String(Math.floor(Math.random() * 4096)) }),
  src: `
def count_bits(n):
    count = 0                   #@init
    while n:                    #@loop
        n &= n - 1              #@drop
        count += 1
    return count                #@ret

print(count_bits(1188))         #@call`,
  call: (I) => `print(count_bits(${I.n}))`,
  java: `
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
  jcall: (I) => `System.out.println(countBits(${I.n}));`,
  pseudo: `
function count_bits(n)
    count ← 0                   #@init
    while n is not 0            #@loop
        n ← n AND (n − 1)       #@drop
        count ← count + 1
    return count                #@ret

print count_bits(n)             #@call`,
  trace(I, T) {
    let n = I.n, count = 0, fly = null, low = null;
    const V = (x = {}) => Object.assign({ n, m: n ? n - 1 : 0, count, fly, low }, x);
    const vars = () => ({ n, count });
    T.s("init", `${I.n} in binary. Count its 1s.`, vars(), V());
    while (true) {
      low = n ? Math.log2(n & -n) : null;
      T.s("loop", n ? `n is ${n}. Below it is n − 1 = ${n - 1}: the lowest 1 (worth ${2 ** low}) became 0 and every bit under it became 1.` : "n is 0: no 1s left.", vars(), V());
      if (!n) break;
      const was = n;
      n &= n - 1;
      count++;
      T.op("write");
      fly = [{ from: "n" + low, to: "cnt", text: "1" }];
      T.s("drop", `AND keeps only bits that are 1 in both rows: the lowest 1 is gone. ${was} → ${n}. Count ${count}.`, vars(), V({ m: was - 1 }));
      fly = null;
    }
    low = null;
    T.s("ret", `${count} one-bit${count === 1 ? "" : "s"}.`, vars(), V());
    T.s("call", `print shows <b>${count}</b>.`, vars(), V());
    return String(count);
  },
  view(s) {
    return `<div class="lx-wrap"><div class="sc-chips">${scChip("cnt", "count", s.count)}</div>${bxBits(s.n, { w: 12, name: "n", key: "n", cls: (k) => k === s.low ? "on" : "" })}${bxBits(s.m, { w: 12, name: "n − 1", key: "m" })}${scFly(s.fly)}</div>`;
  },
  count: (I) => {
    let n = I.n, c = 0;
    while (n) {
      n &= n - 1;
      c++;
    }
    return c ? { write: c } : {};
  }
});
alDef({
  id: "pow-two",
  group: "Bits and maths",
  title: "Is it a power of two?",
  blurb: "A power of two has exactly one 1 bit. n & (n − 1) clears that bit, so the answer is 0 only for powers of two.",
  time: "O(1) per number",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "One AND and one comparison per number, whatever its size.",
  inputs: [{ k: "nums", label: "Numbers", type: "ints", def: "8, 12, 1, 64, 0, 96", min: 1, max: 8, lo: 0, hi: 4095 }],
  rand: () => ({ nums: dsRange(6).map(() => Math.random() < 0.5 ? 2 ** Math.floor(Math.random() * 12) : Math.floor(Math.random() * 200)).join(", ") }),
  src: `
def powers_of_two(nums):
    out = []                                    #@init
    for n in nums:                              #@loop
        if n > 0 and n & (n - 1) == 0:          #@cmp
            out.append(n)                       #@keep
    return out                                  #@ret

print(powers_of_two([8, 12, 1, 64, 0, 96]))     #@call`,
  call: (I) => `print(powers_of_two(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(powersOfTwo(${jArr(I.nums)}));`,
  pseudo: `
function powers_of_two(nums)
    out ← empty                          #@init
    for each n                           #@loop
        if n > 0 and n AND (n − 1) = 0   #@cmp
            keep n                       #@keep
    return out                           #@ret

print powers_of_two(nums)                #@call`,
  trace(I, T) {
    const a = I.nums, out = [];
    let i = null, ok = null, fly = null;
    const V = (x = {}) => Object.assign({ a, out: [...out], i, ok, fly }, x);
    const vars = () => ({ n: i == null ? "—" : a[i], out: pyList(out) });
    T.s("init", "Check each number.", vars(), V());
    for (i = 0; i < a.length; i++) {
      ok = null;
      const n = a[i];
      T.s("loop", `${n}, and below it n − 1 = ${n - 1}.`, vars(), V());
      T.op("cmp");
      ok = n > 0 && (n & n - 1) === 0;
      T.s("cmp", n === 0 ? "0 has no 1 bit at all: not a power of two." : ok ? `n & (n − 1) is 0: ${n} has a single 1 bit, so it is 2 to the power ${Math.log2(n)}.` : `n & (n − 1) = ${n & n - 1}, not 0: ${n} has more than one 1 bit.`, vars(), V());
      if (ok) {
        out.push(n);
        fly = [{ from: "pt" + i, to: "po" + (out.length - 1), text: String(n) }];
        T.s("keep", `Keep ${n}.`, vars(), V());
        fly = null;
      }
    }
    i = null;
    ok = null;
    T.s("ret", `${out.length} power${out.length === 1 ? "" : "s"} of two.`, vars(), V());
    T.s("call", `print shows <b>${pyList(out)}</b>.`, vars(), V());
    return pyList(out);
  },
  view(s) {
    const cls = {};
    if (s.i != null) cls[s.i] = s.ok === true ? "found" : s.ok === false ? "bad" : "cur";
    const n = s.i != null ? s.a[s.i] : null;
    const w = Math.max(8, Math.max(0, ...s.a).toString(2).length);
    const rows = n != null ? `${bxBits(n, { w, name: "n", key: "n" })}${bxBits(n ? n - 1 : 0, { w, name: "n − 1", key: "m", show: n - 1 })}${bxBits(n ? n & n - 1 : 0, { w, name: "n & (n − 1)", key: "r", cls: () => s.ok === true ? "on" : "" })}` : "";
    return `<div class="lx-wrap">${lxTray("Numbers", s.a, { cls, keys: s.a.map((_, k) => "pt" + k), small: 1 })}${rows}${lxOut("powers of two", s.out, { keys: s.out.map((_, k) => "po" + k), fresh: !!s.fly })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ nums: dsRange(n).map((i) => i) }),
  count: (I) => ({ cmp: I.nums.length })
});
alDef({
  id: "bitmask",
  group: "Bits and maths",
  title: "Bit masks: every subset is a number",
  blurb: "Count from 0 to 2ⁿ − 1. Read each number in binary: bit i says whether item i is in. That lists every subset, no recursion needed.",
  time: "O(n · 2ⁿ)",
  space: "O(n)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "2ⁿ masks, and each one checks n bits: n · 2ⁿ checks.",
  inputs: [{ k: "nums", label: "Items", type: "ints", def: "4, 7, 9", min: 1, max: 4, lo: 0, hi: 99 }],
  rand: () => ({ nums: alRint(3, 1, 20).join(", ") }),
  src: `
def all_subsets(items):
    out = []                                            #@init
    for mask in range(1 << len(items)):                 #@mask
        out.append([items[i] for i in range(len(items)) if mask >> i & 1])   #@pick
    return out                                          #@ret

print(all_subsets([4, 7, 9]))                           #@call`,
  call: (I) => `print(all_subsets(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(allSubsets(${jArr(I.nums)}));`,
  pseudo: `
function all_subsets(items)
    out ← empty                                   #@init
    for mask ← 0 to 2ⁿ − 1                        #@mask
        the items whose bit is 1 in mask          #@pick
    return out                                    #@ret

print all_subsets(items)                          #@call`,
  trace(I, T) {
    const it = I.nums, n = it.length, out = [];
    let mask = null, fly = null;
    const V = (x = {}) => Object.assign({ it, n, mask, out: out.map((a) => [...a]), fly }, x);
    const vars = () => ({ mask: mask == null ? "—" : mask, out: out.length + " subsets" });
    T.s("init", `${n} items, so ${2 ** n} masks: 0 to ${2 ** n - 1}.`, vars(), V());
    for (mask = 0; mask < 2 ** n; mask++) {
      T.s("mask", `Mask ${mask} is ${mask.toString(2).padStart(n, "0")} in binary.`, vars(), V());
      const s = [];
      for (let i = 0; i < n; i++) {
        T.op("cmp");
        if (mask >> i & 1) s.push(it[i]);
      }
      out.push(s);
      fly = s.length ? s.map((x) => ({ from: "it" + it.indexOf(x), to: "bo" + (out.length - 1), text: String(x) })) : null;
      T.s("pick", s.length ? `Bits that are 1 pick ${s.join(", ")}.` : "No bit is 1: the empty subset.", vars(), V());
      fly = null;
    }
    mask = null;
    T.s("ret", `${out.length} subsets, one per number from 0 to ${2 ** n - 1}.`, vars(), V());
    T.s("call", `print shows <b>${esc12(pyNested(out))}</b>.`, vars(), V());
    return pyNested(out);
  },
  view(s) {
    const ic = {};
    if (s.mask != null) s.it.forEach((_, i) => {
      ic[i] = s.mask >> i & 1 ? "found" : "dim";
    });
    const order = dsRange(s.n).reverse();
    return `<div class="lx-wrap">${lxTray("Items (item i sits over bit i)", order.map((i) => s.it[i]), { cls: Object.fromEntries(order.map((i, p) => [p, ic[i] || ""])), keys: order.map((i) => "it" + i), noIdx: 1 })}${s.mask != null ? bxBits(s.mask, { w: s.n, name: "mask", key: "mk" }) : ""}${lxOut("subsets", s.out.map((a) => "{" + a.join(",") + "}"), { keys: s.out.map((_, k) => "bo" + k), fresh: !!s.fly })}${scFly(s.fly)}</div>`;
  },
  maxN: 20,
  gen: (n) => ({ nums: dsRange(n) }),
  count: (I) => ({ cmp: I.nums.length * 2 ** I.nums.length })
});
alDef({
  id: "xor-single",
  group: "Bits and maths",
  title: "Find the one without a twin (XOR)",
  blurb: "Every number appears twice except one. XOR them all: each pair cancels to 0, and the lonely number is what is left.",
  time: "O(n)",
  space: "O(1)",
  ops: "Writes",
  opk: "write",
  cost: "One XOR per number and a single running value: O(n) time, O(1) memory, no set or dictionary.",
  inputs: [{ k: "nums", label: "Numbers (all paired but one)", type: "ints", def: "4, 1, 2, 1, 2", min: 1, max: 9, lo: 0, hi: 255 }],
  check: (I) => {
    const c = {};
    I.nums.forEach((x) => c[x] = (c[x] || 0) + 1);
    const v = Object.values(c);
    return v.filter((x) => x === 1).length === 1 && v.every((x) => x === 1 || x === 2) ? "" : "Numbers: every number twice, except exactly one.";
  },
  rand: () => {
    const k = 3 + Math.floor(Math.random() * 2), s = /* @__PURE__ */ new Set();
    while (s.size < k) s.add(Math.floor(Math.random() * 64));
    const a = [...s], b = [a[0], ...a.slice(1).flatMap((x) => [x, x])];
    return { nums: b.sort(() => Math.random() - 0.5).join(", ") };
  },
  src: `
def single(nums):
    acc = 0                 #@init
    for x in nums:          #@loop
        acc ^= x            #@xor
    return acc              #@ret

print(single([4, 1, 2, 1, 2]))   #@call`,
  call: (I) => `print(single(${pyList(I.nums)}))`,
  java: `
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
  jcall: (I) => `System.out.println(single(${jArr(I.nums)}));`,
  pseudo: `
function single(nums)
    acc ← 0                  #@init
    for each x               #@loop
        acc ← acc XOR x      #@xor
    return acc               #@ret

print single(nums)           #@call`,
  trace(I, T) {
    const a = I.nums;
    let acc = 0, i = null, fly = null;
    const seen = {};
    const V = (x = {}) => Object.assign({ a, acc, i, fly, x: i != null && i < a.length ? a[i] : null }, x);
    const vars = () => ({ x: i != null && i < a.length ? a[i] : "—", acc });
    T.s("init", "acc starts at 0: all bits off.", vars(), V());
    for (i = 0; i < a.length; i++) {
      T.s("loop", `Next: ${a[i]}.`, vars(), V());
      acc ^= a[i];
      T.op("write");
      seen[a[i]] = (seen[a[i]] || 0) + 1;
      fly = [{ from: "xs" + i, to: "acc", text: String(a[i]) }];
      T.s("xor", seen[a[i]] === 2 ? `XOR in ${a[i]} again: its bits flip back, so it cancels out. acc = ${acc}.` : `XOR in ${a[i]}: its 1 bits flip acc's bits. acc = ${acc}.`, vars(), V());
      fly = null;
    }
    i = null;
    T.s("ret", `Everything that came twice cancelled. ${acc} is the one without a twin.`, vars(), V());
    T.s("call", `print shows <b>${acc}</b>.`, vars(), V());
    return String(acc);
  },
  view(s) {
    const cls = {};
    if (s.i != null && s.i < s.a.length) cls[s.i] = "cur";
    s.a.forEach((_, k) => {
      if (s.i != null && k < s.i) cls[k] = cls[k] || "seen";
    });
    return `<div class="lx-wrap">${lxTray("Numbers", s.a, { cls, keys: s.a.map((_, k) => "xs" + k) })}${s.x != null ? bxBits(s.x, { name: "x", key: "x" }) : ""}<div class="sc-chips">${scChip("acc", "acc", s.acc)}</div>${bxBits(s.acc, { name: "acc", key: "a" })}${scFly(s.fly)}</div>`;
  },
  gen: (n) => ({ nums: dsRange(n).map((i) => i === n - 1 ? 999 : Math.floor(i / 2)) }),
  count: (I) => ({ write: I.nums.length })
});
function gcdSteps(a, b) {
  let c = 0;
  while (true) {
    c++;
    if (!b) break;
    [a, b] = [b, a % b];
  }
  return { c, g: a };
}
alDef({
  id: "gcd-lcm",
  group: "Bits and maths",
  title: "GCD and LCM with Euclid",
  blurb: "The greatest common divisor of a and b is the same as that of b and a % b. Keep swapping in the remainder until it is 0; the LCM follows from the GCD.",
  time: "O(log min(a, b))",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "Every two steps the numbers at least halve, so the loop runs O(log min(a, b)) times: a handful of steps even for huge numbers.",
  inputs: [{ k: "a", label: "a", type: "int", def: "48", lo: 1, hi: 999 }, { k: "b", label: "b", type: "int", def: "18", lo: 1, hi: 999 }],
  rand: () => {
    const g = 1 + Math.floor(Math.random() * 12);
    return { a: String(g * (2 + Math.floor(Math.random() * 15))), b: String(g * (2 + Math.floor(Math.random() * 15))) };
  },
  src: `
def gcd(a, b):
    while b:                    #@loop
        a, b = b, a % b         #@step
    return a                    #@ret

def lcm(a, b):
    return a // gcd(a, b) * b   #@lcm

print(gcd(48, 18), lcm(48, 18))   #@call`,
  call: (I) => `print(gcd(${I.a}, ${I.b}), lcm(${I.a}, ${I.b}))`,
  java: `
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
  jcall: (I) => `System.out.println(gcd(${I.a}, ${I.b}) + " " + lcm(${I.a}, ${I.b}));`,
  pseudo: `
function gcd(a, b)
    while b is not 0                  #@loop
        (a, b) ← (b, a mod b)         #@step
    return a                          #@ret

function lcm(a, b)
    return a / gcd(a, b) × b          #@lcm

print gcd(a, b), lcm(a, b)            #@call`,
  trace(I, T) {
    const A = I.a, B = I.b;
    let a = A, b = B, phase = "gcd", g = null;
    const V = (x = {}) => Object.assign({ A, B, a, b, phase, g }, x);
    const vars = () => ({ a, b });
    const gcd = (x, y, again) => {
      a = x;
      b = y;
      while (true) {
        T.op("cmp");
        T.s("loop", b ? `${a} and ${b}: how many whole ${b}s fit into ${a}? ${Math.floor(a / b)}, with ${a % b} left over.` : `The remainder is 0: ${a} divides the last number exactly.`, vars(), V());
        if (!b) break;
        const r = a % b, was = [a, b];
        a = b;
        b = r;
        T.s("step", `Any number that divides ${was[0]} and ${was[1]} also divides the leftover ${r}. So carry on with ${a} and ${b}.`, vars(), V());
      }
      T.s("ret", again ? `The GCD is ${a} again.` : `The greatest common divisor is ${a}.`, vars(), V());
      return a;
    };
    g = gcd(A, B, false);
    phase = "lcm";
    const g2 = gcd(A, B, true);
    const l = A / g2 * B;
    T.s("lcm", `LCM = ${A} / ${g2} × ${B} = ${l}: the smallest number both ${A} and ${B} divide.`, vars(), V({ l }));
    T.s("call", `print shows <b>${g} ${l}</b>.`, vars(), V({ l }));
    return g + " " + l;
  },
  view(s) {
    const a = s.a, b = s.b, M = Math.max(s.A, s.B), U = Math.min(24, 520 / M), boxes = [{ id: "a", k: "ba", a: 0, b: a, lane: 0, t: String(a) }];
    if (b) {
      const q = Math.floor(a / b);
      for (let k = 0; k < q && k < 40; k++) boxes.push({ id: "q" + k, k: "bq" + k, a: k * b, b: (k + 1) * b, lane: 1, t: k < 8 ? String(b) : "", cls: "hit" });
      if (a % b) boxes.push({ id: "r", k: "br", a: q * b, b: a, lane: 1, t: String(a % b), cls: "val" });
    }
    return `<div class="lx-wrap"><div class="sc-chips">${scChip("a", "a", a)}${scChip("b", "b", b)}${b ? scChip("r", "a % b", a % b, "new") : scChip("g", "gcd", a, "good")}${s.l ? scChip("l", "lcm", s.l, "good") : ""}</div>` + grLanes({ lanes: ["a", b ? "b fits" : ""], boxes, U, X0: 56, max: M, axis: false, laneLines: false, label: "How many times b fits into a" }) + `</div>`;
  },
  count: (I) => ({ cmp: 2 * gcdSteps(I.a, I.b).c })
});
function primeChecks(n) {
  if (n < 2) return 0;
  let c = 0;
  for (let d = 2; ; d++) {
    c++;
    if (d * d > n) return c;
    if (n % d === 0) return c;
  }
}
alDef({
  id: "is-prime",
  group: "Bits and maths",
  title: "Is it prime? Try divisors up to √n",
  blurb: "A number is prime if nothing from 2 up divides it. You only need to try divisors d with d × d ≤ n: any bigger divisor pairs with a smaller one already tried.",
  time: "O(√n)",
  space: "O(1)",
  ops: "Comparisons",
  opk: "cmp",
  cost: "At most √n − 1 divisors are tried: 999,983 needs about 1,000 tries instead of a million.",
  inputs: [{ k: "n", label: "n", type: "int", def: "97", lo: 0, hi: 9999 }],
  rand: () => ({ n: String(2 + Math.floor(Math.random() * 300)) }),
  src: `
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
  call: (I) => `print(is_prime(${I.n}))`,
  java: `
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
  jcall: (I) => `System.out.println(isPrime(${I.n}) ? "True" : "False");`,
  pseudo: `
function is_prime(n)
    below 2: not prime              #@small
    d ← 2                           #@init
    while d × d ≤ n                 #@loop
        if d divides n: not prime   #@cmp
        d ← d + 1
    return prime                    #@ret

print is_prime(n)                   #@call`,
  trace(I, T) {
    const n = I.n, tried = [];
    let d = null, hit = null;
    const V = (x = {}) => Object.assign({ n, tried: [...tried], d, hit, lim: Math.floor(Math.sqrt(n)) }, x);
    const vars = () => ({ d: d == null ? "—" : d });
    T.s("small", n < 2 ? `${n} is below 2: not prime by definition.` : `${n} is at least 2, so check for divisors.`, vars(), V());
    if (n < 2) {
      T.s("call", "print shows <b>False</b>.", vars(), V());
      return "False";
    }
    d = 2;
    T.s("init", `Start with d = 2. Only d up to √${n} ≈ ${Math.sqrt(n).toFixed(1)} need trying.`, vars(), V());
    while (true) {
      T.op("cmp");
      T.s("loop", d * d <= n ? `${d} × ${d} = ${d * d} ≤ ${n}: try ${d}.` : `${d} × ${d} = ${d * d} > ${n}: any divisor this big would pair with one below ${d}, already tried. Stop.`, vars(), V());
      if (d * d > n) break;
      hit = n % d === 0;
      tried.push([d, hit]);
      T.s("cmp", hit ? `${n} ÷ ${d} = ${n / d} exactly: ${n} = ${d} × ${n / d}. Not prime.` : `${n} ÷ ${d} leaves ${n % d}. Not a divisor.`, vars(), V());
      if (hit) {
        T.s("call", "print shows <b>False</b>.", vars(), V());
        return "False";
      }
      d++;
      hit = null;
    }
    T.s("ret", `No divisor up to √${n}: ${n} is prime.`, vars(), V({ prime: 1 }));
    T.s("call", "print shows <b>True</b>.", vars(), V({ prime: 1 }));
    return "True";
  },
  view(s) {
    const shown = s.tried.slice(-12), cls = {};
    shown.forEach(([, h], k) => {
      cls[k] = h ? "bad" : "dim";
    });
    return `<div class="lx-wrap"><div class="sc-chips">${scChip("n", "n", s.n, s.prime ? "good" : "")}${s.d != null ? scChip("d", "d", s.d, "new") : ""}${s.d != null ? scChip("dd", "d × d", s.d * s.d) : ""}${scChip("lim", "stop after", s.lim)}</div>${shown.length ? lxTray(s.tried.length > 12 ? "Last 12 divisors tried" : "Divisors tried", shown.map(([dd, h]) => h ? `${dd} ✓` : String(dd)), { cls, keys: shown.map(([dd]) => "dv" + dd), noIdx: 1 }) : ""}</div>`;
  },
  count: (I) => {
    const c = primeChecks(I.n);
    return c ? { cmp: c } : {};
  }
});
function sieveCount(n) {
  const p = Array(n + 1).fill(true);
  p[0] = false;
  if (n >= 1) p[1] = false;
  let chk = 0, cross = 0;
  for (let q = 2; ; q++) {
    chk++;
    if (q * q > n) break;
    if (p[q]) for (let m = q * q; m <= n; m += q) {
      p[m] = false;
      cross++;
    }
  }
  return { cmp: chk, write: cross };
}
alDef({
  id: "sieve",
  group: "Bits and maths",
  title: "Sieve of Eratosthenes",
  blurb: "Write out 2 to n. Take the next number not crossed out: it is prime, so cross out its multiples. Repeat up to √n.",
  time: "O(n log log n)",
  space: "O(n)",
  ops: "Writes",
  opk: "write",
  cost: "Prime p crosses out about n/p numbers; adding n/2 + n/3 + n/5 + … over the primes up to √n gives about n log log n crossings. Far faster than testing each number on its own.",
  inputs: [{ k: "n", label: "Up to n", type: "int", def: "40", lo: 2, hi: 60 }],
  rand: () => ({ n: String(20 + Math.floor(Math.random() * 41)) }),
  src: `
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
  call: (I) => `print(sieve(${I.n}))`,
  java: `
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
  jcall: (I) => `System.out.println(sieve(${I.n}));`,
  pseudo: `
function sieve(n)
    mark 2..n as maybe prime                  #@init
    for p ← 2 while p × p ≤ n                 #@loop
        if p is not crossed out               #@check
            cross out p², p² + p, p² + 2p, …  #@cross
    return the numbers still standing         #@ret

print sieve(n)                                #@call`,
  trace(I, T) {
    const n = I.n, isP = Array(n + 1).fill(true);
    isP[0] = false;
    isP[1] = false;
    let p = null, m = null, ok = null;
    const V = (x = {}) => Object.assign({ n, isP: [...isP], p, m, ok }, x);
    const vars = () => ({ p: p == null ? "—" : p, m: m == null ? "—" : m });
    T.s("init", `Every number from 2 to ${n} might be prime.`, vars(), V());
    for (p = 2; ; p++) {
      m = null;
      ok = null;
      T.op("cmp");
      T.s("loop", p * p <= n ? `p = ${p}: ${p} × ${p} = ${p * p} ≤ ${n}.` : `${p} × ${p} = ${p * p} > ${n}: every number left standing is prime.`, vars(), V());
      if (p * p > n) break;
      ok = isP[p];
      T.s("check", ok ? `${p} is still standing, so it is prime. Cross out its multiples, starting at ${p * p} (smaller ones were crossed out by smaller primes).` : `${p} is already crossed out: its multiples are gone too.`, vars(), V());
      if (!ok) continue;
      for (m = p * p; m <= n; m += p) {
        isP[m] = false;
        T.op("write");
        T.s("cross", `Cross out ${m} = ${p} × ${m / p}.`, vars(), V());
      }
      m = null;
    }
    p = null;
    const res = pyList(isP.map((x, i) => x ? i : -1).filter((i) => i >= 0));
    T.s("ret", `${res.split(",").length} primes up to ${n}.`, vars(), V({ done: 1 }));
    T.s("call", `print shows <b>${res}</b>.`, vars(), V({ done: 1 }));
    return res;
  },
  view(s) {
    const G = 54, nodes = [];
    for (let i = 2; i <= s.n; i++) {
      const k = i - 2, r = Math.floor(k / 10), c = k % 10;
      let cls = "su";
      if (!s.isP[i]) cls += " gone";
      else if (s.done || s.p != null && i < s.p || s.p != null && i === s.p && s.ok) cls += " hit";
      if (i === s.m) cls = "su bad";
      else if (i === s.p) cls += " cur";
      nodes.push({ id: "v" + i, k: "v" + i, kind: "box", x: 36 + c * G, y: 32 + r * G, w: G - 8, h: G - 8, t: i, cls });
    }
    const rows = Math.ceil((s.n - 1) / 10);
    return `<div class="lx-wrap">${lxScene(nodes, [], { w: 72 + 9 * G, h: 64 + (rows - 1) * G, label: "Numbers 2 to " + s.n, key: [["box", "prime"], ["gone", "crossed out"]], scale: 0.8 })}</div>`;
  },
  maxN: 1e5,
  gen: (n) => ({ n }),
  count: (I) => sieveCount(I.n)
});
function pmCount(b, e, m) {
  let mul = 0;
  b %= m;
  while (e > 0) {
    if (e & 1) mul++;
    mul++;
    e >>= 1;
  }
  return mul ? { mul } : {};
}
alDef({
  id: "power-mod",
  group: "Bits and maths",
  title: "Fast power with a remainder",
  blurb: "Work out bᵉ mod m without the giant number: square b once per bit of e, multiply it in where the bit is 1, and take the remainder after every step.",
  time: "O(log e)",
  space: "O(1)",
  ops: "Multiplications",
  opk: "mul",
  cost: "One squaring per bit of e, plus one multiply per 1 bit: at most 2 log₂ e multiplications, instead of e − 1. Taking mod m each time keeps every number below m².",
  inputs: [{ k: "b", label: "Base b", type: "int", def: "3", lo: 0, hi: 999 }, { k: "e", label: "Exponent e", type: "int", def: "13", lo: 0, hi: 4095 }, { k: "m", label: "Modulus m", type: "int", def: "7", lo: 2, hi: 999 }],
  rand: () => ({ b: String(2 + Math.floor(Math.random() * 20)), e: String(5 + Math.floor(Math.random() * 60)), m: String(5 + Math.floor(Math.random() * 50)) }),
  src: `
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
  call: (I) => `print(power_mod(${I.b}, ${I.e}, ${I.m}), pow(${I.b}, ${I.e}, ${I.m}))`,
  java: `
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
  jcall: (I) => `System.out.println(powerMod(${I.b}, ${I.e}, ${I.m}) + " " + java.math.BigInteger.valueOf(${I.b}).modPow(java.math.BigInteger.valueOf(${I.e}), java.math.BigInteger.valueOf(${I.m})));`,
  pseudo: `
function power_mod(b, e, m)
    result ← 1, b ← b mod m          #@init
    while e > 0                      #@loop
        if the lowest bit of e is 1  #@bit
            result ← result × b mod m   #@mul
        b ← b × b mod m, e ← e >> 1  #@square
    return result                    #@ret

print power_mod(b, e, m)             #@call`,
  trace(I, T) {
    const m = I.m, E = I.e, w = Math.max(1, E.toString(2).length);
    let b = I.b % m, e = E, result = 1, pw = 1, used = 0, bitOn = null, fly = null;
    const V = (x = {}) => Object.assign({ E, e, w, used, m, b, result, pw, bitOn, fly }, x);
    const vars = () => ({ result, b, e });
    T.s("init", `result starts at 1. b mod ${m} = ${b}. Read the exponent ${E} as bits: ${E.toString(2)}.`, vars(), V());
    while (true) {
      bitOn = null;
      T.s("loop", e > 0 ? `${e} is still above 0. Right now b = ${I.b}^${pw} mod ${m} = ${b}.` : "Every bit of the exponent is used.", vars(), V());
      if (e <= 0) break;
      bitOn = !!(e & 1);
      T.s("bit", bitOn ? `The lowest bit is 1: ${I.b}^${pw} is part of the answer.` : `The lowest bit is 0: skip ${I.b}^${pw}.`, vars(), V());
      if (bitOn) {
        const was = result;
        result = result * b % m;
        T.op("mul");
        fly = [{ from: "cb", to: "cr", text: "×" + b }];
        T.s("mul", `result = ${was} × ${b} mod ${m} = ${result}.`, vars(), V());
        fly = null;
      }
      const wb = b;
      b = b * b % m;
      T.op("mul");
      e = e >> 1;
      used++;
      pw *= 2;
      T.s("square", `Square b: ${wb} × ${wb} mod ${m} = ${b}, which is ${I.b}^${pw} mod ${m}. Shift e right: ${e}.`, vars(), V());
    }
    bitOn = null;
    T.s("ret", `${I.b}^${E} mod ${m} = ${result}.`, vars(), V());
    T.s("call", `print shows <b>${result} ${result}</b>: Python's pow(b, e, m) agrees.`, vars(), V());
    return result + " " + result;
  },
  view(s) {
    const cls = (k) => k < s.used ? "dim" : k === s.used && s.bitOn != null ? "on" : "";
    return `<div class="lx-wrap">${bxBits(s.E, { w: s.w, name: "e", key: "e", cls })}<div class="sc-chips">${scChip("cb", "b (current power)", s.b, s.bitOn ? "new" : "")}${scChip("cr", "result", s.result)}${scChip("m", "mod", s.m)}</div>${scFly(s.fly)}</div>`;
  },
  maxN: 1e9,
  gen: (n) => ({ b: 3, e: n, m: 1e3, nn: n }),
  count: (I) => pmCount(I.b, I.e, I.m)
});
export {
  ALGOS,
  AL_EV,
  AL_GAUGE,
  AL_OPS,
  BO_CLASSES,
  BO_COUNTED,
  BO_FOOT,
  BO_H,
  BO_MAXL,
  BO_NS,
  BO_RATE,
  BO_W,
  BO_Z,
  BT_KEY,
  BT_KEY2,
  BX_BYTE,
  CARD_L,
  CYC_J_BUILD,
  CYC_PY_BUILD,
  DP_STR,
  DQ_RE,
  DSA_CURRICULUM,
  DSA_LESSONS,
  DSP_RACES,
  DS_CHAPTER,
  DS_CH_OLD,
  DS_EXT,
  DS_GUIDE,
  DS_HERO_A,
  DS_HERO_T,
  DS_LABS,
  DS_LANGS,
  DS_LES,
  DS_ORDER,
  DS_SIM_LESSON,
  DS_SIZES,
  FK_IN,
  FW_RE,
  GD_IN,
  GR_HOURS,
  GW_RE,
  GX_E,
  GX_J_BUILD,
  GX_J_DIST,
  GX_J_RDIST,
  GX_J_SHOW,
  GX_J_WBUILD,
  GX_NODES,
  GX_PY_BUILD,
  GX_PY_WBUILD,
  GX_WIN,
  GX_WRE,
  HP_IN,
  HP_J_SIFT,
  HP_PY_SIFT,
  HP_P_SIFT,
  HP_RE,
  KM_RE,
  KN_IN,
  LL_J_NODE,
  LL_PY_NODE,
  LX_H,
  LX_W,
  MS_IN,
  PQ_NAMES,
  SM_IN,
  SQ_RE,
  SR_KINDS,
  SR_SORTS,
  SR_WORK,
  SU_RE,
  SU_SOL,
  TR_DY,
  TR_GAP,
  TR_IN,
  TR_J_HEAD,
  TR_J_INSERT,
  TR_PY_INSERT,
  TR_PY_NODE,
  TR_X0,
  TR_Y0,
  WS_IN,
  alBars,
  alCode,
  alDef,
  alExtend,
  alFind,
  alGraph,
  alJava,
  alOpen,
  alParse,
  alPrep,
  alProgram,
  alRint,
  alSortedUniq,
  alTrace,
  boSup,
  boTime,
  boTower,
  boVal,
  bsaDays,
  bstBuild,
  btLay,
  btNode,
  btScene,
  btSet,
  btSnap,
  bxBits,
  bxOp,
  bxR,
  cardSort,
  cardsJ,
  cardsPy,
  combCount,
  csRun,
  cycCheck,
  cycInputs,
  cycNs,
  cycRand,
  dpCopy,
  dpGrid,
  dpWord,
  ds,
  dsArrayEdit,
  dsBound,
  dsCap,
  dsCentre,
  dsCh,
  dsCodeLines,
  dsDwell,
  dsFocus,
  dsGo,
  dsGrowth,
  dsGuessPick,
  dsGuide,
  dsHero,
  dsHeroDraw,
  dsHeroHtml,
  dsHeroStart,
  dsHeroSteps,
  dsHeroStop,
  dsHeroTick,
  dsIndex,
  dsInputSay,
  dsLessonCount,
  dsModOf,
  dsMoveName,
  dsNav,
  dsNextLesson,
  dsNow,
  dsNowNaive,
  dsOpen,
  dsP2,
  dsPlayer,
  dsProgressSay,
  dsQuiz,
  dsRand,
  dsRange,
  dsRenderLesson,
  dsSave,
  dsShow,
  dsShuffle,
  dsSimList,
  dsStarted,
  dsStatus,
  dsStop,
  dsTabs,
  dsTagLine,
  dsTest,
  dsTopicRows,
  dsTryNext,
  dsTryPredict,
  dsWhyFor,
  dsWireIndex,
  dsp,
  dspInput,
  dspOpen,
  dspRace,
  dspRender,
  dspRun,
  dspShow,
  dspSmall,
  exParse,
  fibTree,
  fkMoney,
  fkOrder,
  fkRatio,
  gcdSteps,
  gdRows,
  grDistinct,
  grHours,
  grJ,
  grLanes,
  grPy,
  grRandHours,
  grSpan,
  gxAdj,
  gxDistStr,
  gxJE,
  gxNames,
  gxNoDup,
  gxOrd,
  gxPos,
  gxPyE,
  gxRand,
  gxSL,
  gxScene,
  gxStr,
  gxW,
  gxWCheck,
  gxWRand,
  hpBoth,
  hpHeapify,
  hpKids,
  hpList,
  hpOk,
  hpOpsCheck,
  hpOpsGen,
  hpOpsRand,
  hpParts,
  hpScene,
  hpSiftCount,
  hpSiftTrace,
  hpTape,
  hqDown,
  hqHeapify,
  hqLt,
  hqPop,
  hqPush,
  hqReplace,
  hqUp,
  jArr,
  jStr,
  jStrList,
  kmLists,
  llBuildPy,
  llNodes,
  llOut,
  llRandVals,
  llVals,
  lxArrowHead,
  lxEdge,
  lxEsc,
  lxFlags,
  lxLinked,
  lxOut,
  lxRing,
  lxRingPos,
  lxRow,
  lxScene,
  lxSize,
  lxTokens,
  lxTray,
  msAnswer,
  msBars,
  msRand,
  msTree,
  mxRows,
  nqRun,
  permCount,
  pmCount,
  primeChecks,
  pyDict,
  pyList,
  pyMat,
  pyNested,
  pyStrList,
  pyStrQ,
  pyTuple,
  renderDsa,
  rotOk,
  sieveCount,
  smCheck,
  smRand,
  smRows,
  sqCheck,
  sqGen,
  sqOps,
  sqQueue,
  sqRand,
  sqTape,
  sr,
  srDraw,
  srGap,
  srInput,
  srRender,
  srStop,
  srSync,
  srTick,
  srWork,
  ssRun,
  suCheck,
  suGrid,
  suOk,
  suRun,
  tagFirst,
  trBst,
  trGen,
  trJBuild,
  trKey,
  trLay,
  trLevel,
  trOrder,
  trPyBuild,
  trRand,
  trScene,
  trStack,
  trUniq,
  trieBuild,
  trieScene,
  ufScene,
  wsRows,
  wsRun
};
