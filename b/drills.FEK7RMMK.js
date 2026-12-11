import {
  ALL_PROBLEMS,
  curProblem,
  openProblem,
  renderPractice
} from "./c.NGOCG2GG.js";
import {
  pr,
  runPy
} from "./c.SFLOBNXF.js";
import "./c.RPUAZKBY.js";
import "./c.AX3NIKWO.js";

// src/js/22-drills.js
import { $, esc, store } from "lr-shell";
import { PAGES, mode, setMode } from "lr-shell";
import { hl, toast } from "lr-shell";
import { isSolved } from "lr-shell";
import { Auth } from "lr-shell";
import { routeSync } from "lr-shell";
import { RIG_KINDS, RigModel, rigFmt, rigRand } from "lr-shell";
var DRILL_TYPES = {
  predict: { name: "Predict the output", short: "Predict" },
  bug: { name: "Find the bug", short: "Debug" },
  arrange: { name: "Arrange the code", short: "Arrange" },
  complete: { name: "Complete the code", short: "Complete" },
  match: { name: "Match the pairs", short: "Match" },
  arch: { name: "Choose the architecture", short: "Architecture" },
  capacity: { name: "Estimate the capacity", short: "Estimate" },
  bottleneck: { name: "Find the bottleneck", short: "Bottleneck" }
};
var DRILLS = [
  /* ---- predict the output: the answer is what the code prints when it runs ---- */
  { id: "p-default-list", type: "predict", topic: "Functions", code: `def add(item, bag=[]):
    bag.append(item)
    return bag

add(1)
print(add(2))`, wrong: ["[2]", "[1]", "TypeError"], why: "A default value is made once, when def runs, not on every call. Both calls share the same list. Use bag=None and make a new list inside." },
  { id: "p-slice", type: "predict", topic: "Strings", code: `s = "engineering"
print(s[2:5], s[-3:])`, wrong: ["gine ing", "gin ring", "ngi ing"], why: "s[2:5] takes indexes 2, 3 and 4: the stop index is left out. s[-3:] is the last three characters." },
  { id: "p-range-step", type: "predict", topic: "Loops", code: `print(list(range(10, 0, -3)))`, wrong: ["[10, 7, 4]", "[9, 6, 3]", "[10, 7, 4, 1, -2]"], why: "range counts down by 3 from 10 and stops before reaching 0, so 1 is the last value." },
  { id: "p-floor-div", type: "predict", topic: "Numbers", code: `print(7 // 2, -7 // 2, 7 % -3)`, wrong: ["3 -3 1", "3 -4 1", "3.5 -3.5 -2"], why: "// rounds down, toward minus infinity, so -7 // 2 is -4, not -3. The result of % takes the sign of the right-hand number." },
  { id: "p-dict-get", type: "predict", topic: "Dictionaries", code: `stock = {"apples": 3}
stock["pears"] = stock.get("pears", 0) + 2
stock["apples"] += 1
print(len(stock), stock["apples"])`, wrong: ["1 4", "2 3", "KeyError"], why: 'get returns the default 0 when the key is missing, so "pears" is added with 2. There are now two keys.' },
  { id: "p-scope", type: "predict", topic: "Functions", code: `count = 0

def bump():
    count = 5
    return count

bump()
print(count)`, wrong: ["5", "None", "UnboundLocalError"], why: "Assigning inside a function makes a new local name. The global count is never touched." },
  { id: "p-grid", type: "predict", topic: "Lists", code: `grid = [[0] * 2] * 2
grid[0][0] = 9
print(grid)`, wrong: ["[[9, 0], [0, 0]]", "[[9, 9], [0, 0]]", "[[9, 0]]"], why: "* 2 on the outer list repeats a reference to the same inner list, so both rows are one list. Build rows with [[0] * 2 for _ in range(2)]." },
  { id: "p-sort-key", type: "predict", topic: "Lists", code: `words = ["kiwi", "fig", "banana", "apple"]
print(sorted(words, key=len)[:2])`, wrong: ["['apple', 'banana']", "['fig', 'apple']", "['banana', 'apple']"], why: "key=len sorts by length: fig (3), kiwi (4), apple (5), banana (6). The slice keeps the first two." },
  { id: "p-enumerate", type: "predict", topic: "Loops", code: `names = ["ana", "bo", "cy"]
for i, n in enumerate(names, start=1):
    if i == 2:
        continue
    print(i, n)`, wrong: ["1 ana\n2 bo\n3 cy", "0 ana\n2 cy", "1 ana"], why: "enumerate counts from 1 here. continue skips the rest of the loop body for i == 2 only; the loop goes on." },
  { id: "p-class-attr", type: "predict", topic: "Classes", code: `class Counter:
    total = 0

    def __init__(self):
        Counter.total += 1
        self.id = Counter.total

a = Counter()
b = Counter()
print(a.id, b.id, Counter.total)`, wrong: ["1 1 2", "0 1 2", "2 2 2"], why: "total belongs to the class, shared by every object. Each new object bumps it and copies the current value into its own id." },
  { id: "p-finally", type: "predict", topic: "Errors", code: `def f():
    try:
        return "try"
    finally:
        print("finally")

print(f())`, wrong: ["try\nfinally", "try", "finally"], why: "finally runs before the function actually returns, so its print comes first. Then the caller prints the returned value." },
  { id: "p-is", type: "predict", topic: "Variables", code: `a = [1, 2]
b = [1, 2]
c = a
print(a == b, a is b, a is c)`, wrong: ["True True True", "False False True", "True False False"], why: "== compares contents. is asks whether two names point at the very same object: b is a separate list, c is another name for a." },
  { id: "p-join", type: "predict", topic: "Strings", code: `parts = ["a", "b", "c"]
print("-".join(parts) * 2)`, wrong: ["a-b-c-a-b-c", "aa-bb-cc", "a-b-c a-b-c"], why: 'join builds "a-b-c" first. Multiplying a string repeats it with nothing in between.' },
  { id: "p-comp", type: "predict", topic: "Lists", code: `print([x * x for x in range(6) if x % 2])`, wrong: ["[0, 4, 16]", "[1, 3, 5]", "[1, 9, 25, 49]"], why: "x % 2 is 1 (true) for odd numbers, so only 1, 3 and 5 pass, and each is squared. range(6) stops at 5." },
  /* ---- find the bug: click the wrong line; then both versions run for real ---- */
  { id: "b-off-by-one", type: "bug", topic: "Loops", code: `def total(nums):
    s = 0
    for i in range(1, len(nums)):
        s += nums[i]
    return s

print(total([4, 5, 6]))`, goal: "It should print 15, the sum of the list.", lines: [3], fix: { 3: "    for i in range(len(nums)):" }, why: "range(1, len(nums)) starts at index 1, so the first number is never added. Start at 0, or loop over the numbers directly with for n in nums." },
  { id: "b-remove-loop", type: "bug", topic: "Lists", code: `def drop_negatives(nums):
    for n in nums:
        if n < 0:
            nums.remove(n)
    return nums

print(drop_negatives([1, -2, -3, 4]))`, goal: "It should print [1, 4].", lines: [2, 4], fix: { 2: "    for n in nums[:]:" }, why: "Removing from a list while looping over it shifts the items left, so the loop skips the one after each removal. Loop over a copy (nums[:]) or build a new list: [n for n in nums if n >= 0]." },
  { id: "b-return-early", type: "bug", topic: "Functions", code: `def all_positive(nums):
    for n in nums:
        if n <= 0:
            return False
        return True

print(all_positive([3, -1, 2]))`, goal: "It should print False, because -1 is not positive.", lines: [5], fix: { 5: "    return True" }, why: "return True is indented inside the loop, so the function returns after checking only the first number. It belongs after the loop." },
  { id: "b-str-concat", type: "bug", topic: "Strings", code: `def label(n):
    return "Item " + n

print(label(3))`, goal: "It should print Item 3.", lines: [2], fix: { 2: '    return "Item " + str(n)' }, why: 'Python will not add a string and a number. Convert first with str(n), or write f"Item {n}".' },
  { id: "b-default-tags", type: "bug", topic: "Functions", code: `def add_tag(tag, tags=[]):
    tags.append(tag)
    return tags

add_tag("new")
print(add_tag("sale"))`, goal: "The second call should print ['sale'] on its own.", lines: [1], fix: { 1: "def add_tag(tag, tags=None):\n    tags = [] if tags is None else tags" }, why: 'The default list is created once and shared by every call, so it remembers "new". Default to None and make a fresh list inside.' },
  { id: "b-int-average", type: "bug", topic: "Numbers", code: `def average(nums):
    return sum(nums) // len(nums)

print(average([1, 2, 4, 4]))`, goal: "It should print the exact average, 2.75.", lines: [2], fix: { 2: "    return sum(nums) / len(nums)" }, why: "// is floor division and throws away the fraction. / gives the exact quotient." },
  { id: "b-binary-search", type: "bug", topic: "Searching", code: `def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

print(search([1, 3, 5, 7], 7))`, goal: "It should print 3, the index of 7.", lines: [3], fix: { 3: "    while lo <= hi:" }, why: "When lo equals hi there is still one candidate left to check. lo < hi stops one step early, so the last item is never compared." },
  { id: "b-count-words", type: "bug", topic: "Dictionaries", code: `def count_words(text):
    counts = {}
    for w in text.split():
        counts[w] = 1
    return counts

print(sorted(count_words("to be or not to be").items()))`, goal: 'It should count every word: "to" and "be" appear twice.', lines: [4], fix: { 4: "        counts[w] = counts.get(w, 0) + 1" }, why: "counts[w] = 1 overwrites the count every time. Add one to the count so far, starting from 0." },
  /* ---- arrange the code: any order that prints what the reference prints is right ---- */
  { id: "a-fizzbuzz", type: "arrange", topic: "Loops", goal: "Print 1 to 15, with Fizz for multiples of 3, Buzz for 5 and FizzBuzz for both.", code: `for i in range(1, 16):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`, why: "The test for 15 has to come first: a multiple of 15 is also a multiple of 3, and the first true branch wins." },
  { id: "a-reverse-words", type: "arrange", topic: "Strings", goal: 'Define reverse_words and print the words of "run the code" in reverse order.', code: `def reverse_words(s):
    words = s.split()
    words.reverse()
    return " ".join(words)
print(reverse_words("run the code"))`, why: "Split into a list, reverse the list in place, then join it back with spaces. The print goes after the function is defined." },
  { id: "a-vowels", type: "arrange", topic: "Loops", goal: 'Count the vowels in "Learners Room".', code: `def vowels(s):
    n = 0
    for ch in s.lower():
        if ch in "aeiou":
            n += 1
    return n
print(vowels("Learners Room"))`, why: "The counter starts at 0 before the loop, and return comes after the loop has seen every character." },
  { id: "a-account", type: "arrange", topic: "Classes", goal: "Make an Account with a balance of 10, deposit 5, and print the new balance.", code: `class Account:
    def __init__(self, balance):
        self.balance = balance
    def deposit(self, amount):
        self.balance += amount
        return self.balance
acct = Account(10)
print(acct.deposit(5))`, why: "The class and its methods come first. An object can only be made once the class exists." },
  { id: "a-best-score", type: "arrange", topic: "Dictionaries", goal: "Print the name with the highest score.", code: `scores = {"ana": 7, "bo": 9, "cy": 4}
best = None
for name in scores:
    if best is None or scores[name] > scores[best]:
        best = name
print(best)`, why: "best starts as None, so the first name always wins the first comparison. The print comes after the loop." },
  { id: "a-safe-div", type: "arrange", topic: "Errors", goal: "Divide safely: return None instead of crashing on division by zero.", code: `def safe_div(a, b):
    try:
        return a / b
    except ZeroDivisionError:
        return None
print(safe_div(6, 3), safe_div(1, 0))`, why: "The risky line goes inside try. except names the one error you expect, so other mistakes still show up." },
  /* ---- complete the code: the filled program must print what the reference prints ---- */
  { id: "c-even-sum", type: "complete", topic: "Loops", goal: "Add up the even numbers from 0 to 10.", code: `print(sum(x for x in range(11) if x % 2 ____ 0))`, answer: "==", why: "An even number leaves no remainder when divided by 2, so x % 2 == 0." },
  { id: "c-dict-get", type: "complete", topic: "Dictionaries", goal: 'Count each letter of "banana", then print the counts for a and n.', code: `counts = {}
for ch in "banana":
    counts[ch] = counts.____(ch, 0) + 1
print(counts["a"], counts["n"])`, answer: "get", why: "get(key, 0) returns 0 for a letter not seen yet, so the first + 1 makes it 1." },
  { id: "c-reverse", type: "complete", topic: "Strings", goal: "Print the word backwards.", code: `print("stressed"[____])`, answer: "::-1", why: "A step of -1 walks the string from the end to the start." },
  { id: "c-fstring", type: "complete", topic: "Strings", goal: 'Print "Ana has 3 tasks" using the variables.', code: `name, n = "Ana", 3
print(____"{name} has {n} tasks")`, answer: "f", why: "An f before the quote makes it an f-string, so the names in braces are replaced by their values." },
  { id: "c-extend", type: "complete", topic: "Lists", goal: "Add 3 and 4 to the end of a, as separate items.", code: `a = [1, 2]
a.____([3, 4])
print(a)`, answer: "extend", why: "extend adds each item of the other list. append would add the whole list as one item: [1, 2, [3, 4]]." },
  { id: "c-sort-key", type: "complete", topic: "Lists", goal: "Sort the people by age and print the youngest name.", code: `people = [("ana", 31), ("bo", 25), ("cy", 40)]
people.sort(key=lambda p: p[____])
print(people[0][0])`, answer: "1", why: "Each person is a (name, age) pair, so the age is at index 1." },
  /* ---- match ---- */
  { id: "m-complexity", type: "match", topic: "Algorithms", goal: "Match each task to how its running time grows.", pairs: [["Binary search in a sorted list", "O(log n)"], ["Look up a key in a dict", "O(1) on average"], ["Sort a list", "O(n log n)"], ["Compare every pair of items", "O(n²)"]], why: "Halving gives log n; hashing jumps straight to the slot; good sorts split and merge (n log n); every pair is n × (n − 1) / 2." },
  { id: "m-structures", type: "match", topic: "Data structures", goal: "Match each job to the structure that fits it.", pairs: [["Undo the last edit", "Stack"], ["Print jobs in the order they arrived", "Queue"], ["Count how often each word appears", "Dictionary"], ["Remove duplicates", "Set"]], why: "Last in, first out is a stack; first in, first out is a queue; counts need key → value; a set keeps one of each." },
  { id: "m-http", type: "match", topic: "Web", goal: "Match each HTTP status code to its meaning.", pairs: [["201", "Created"], ["404", "Not found"], ["429", "Too many requests"], ["503", "Service unavailable"]], why: "2xx is success, 4xx is the client's problem (429 means slow down), 5xx is the server's." },
  { id: "m-parts", type: "match", topic: "System design", goal: "Match each need to the part that meets it.", pairs: [["Hold jobs until a worker is free", "Message queue"], ["Serve images from near the user", "CDN"], ["Keep hot data in memory", "Cache"], ["Spread requests over servers", "Load balancer"]], why: 'Each of these has an "Operate it" lab in System Design if you want to see it under load.' },
  /* ---- choose the architecture ---- */
  { id: "s-images", type: "arch", topic: "Storage", goal: "A photo app stores 2 million new images a day and serves each one about 50 times. Where should the image files live?", options: [["Object storage, served through a CDN", 1, "Object storage is cheap and durable for big files, and a CDN serves the many reads from near each user."], ["In the SQL database, as binary columns", 0, "Images bloat the database, slow its backups and use its scarce connections for work any file server can do."], ["On the app servers' local disks", 0, "A file saved on one server is missing on the others, and lost if that server dies."], ["In Redis", 0, "Memory is the most expensive place to keep 2 million new files a day, and Redis is not built for durable storage."]] },
  { id: "s-email", type: "arch", topic: "Queues", goal: "After checkout you send a receipt email. The email service takes about 2 seconds and sometimes fails. What should the checkout request do?", options: [["Put an email job on a queue and return at once", 1, "The user gets a fast answer, and a worker sends the email with retries. A failed email no longer fails the order."], ["Send the email before responding", 0, "Every checkout now waits 2 seconds, and fails when the email service does."], ["Send it in a new thread on the web server", 0, "If that server restarts, the email is lost, and there is no retry."], ["Cache the email", 0, "Caching does not make sending faster or more reliable."]] },
  { id: "s-leaderboard", type: "arch", topic: "Caching", goal: "A game shows the top 100 players. Scores change thousands of times a second. How do you keep the board fast?", options: [["A Redis sorted set updated on every score", 1, "A sorted set keeps members ordered by score: each update and the top-100 read take about log n steps in memory."], ["ORDER BY score LIMIT 100 in SQL on every view", 0, "Sorting a large, constantly changing table on every view puts the hottest read on the slowest part."], ["Recompute it once a night", 0, "Players expect to see their rank change now, not tomorrow."], ["Put it on a CDN", 0, "A CDN serves the same copy to everyone for a while; it cannot keep up with constant changes."]] },
  { id: "s-replicas", type: "arch", topic: "Databases", goal: "Postgres is at 90% busy. 95% of its queries are reads. What is the first move?", options: [["Add read replicas and send reads to them", 1, "Reads spread over the copies; the primary keeps the 5% of writes. Mind the replication lag for read-your-own-writes."], ["Shard the database", 0, "Sharding is for when writes outgrow one machine. It costs a lot of complexity, and the problem here is reads."], ["Add more app servers", 0, "More app servers send the database even more queries."], ["A bigger load balancer", 0, "The load balancer is not the busy part."]] },
  { id: "s-retries", type: "arch", topic: "Reliability", goal: "During a short outage, every mobile app retries failed calls at once and keeps the service down. What stops it?", options: [["Retries with exponential backoff and jitter, plus rate limits", 1, "Backoff spreads retries over time, jitter stops them arriving in waves, and rate limits protect the service while it recovers."], ["Retry immediately, more times", 0, "That multiplies the load exactly when the service can least take it."], ["Remove timeouts", 0, "Requests then hang forever and hold connections open."], ["Add servers only", 0, "Synchronised retries can overload any fleet; the pattern has to change."]] },
  { id: "s-chat", type: "arch", topic: "Real time", goal: "A chat app must deliver each message to the other people in the room within a second.", options: [["WebSockets, with a pub/sub layer between servers", 1, "A long-lived connection lets the server push at once; pub/sub reaches users connected to other servers."], ["Clients poll every 30 seconds", 0, "Messages arrive up to 30 seconds late, and most polls find nothing."], ["Email each message", 0, "Far too slow, and the wrong tool."], ["A nightly batch job", 0, "Chat needs seconds, not a day."]] },
  /* ---- estimates and bottlenecks: generated, so every attempt has new numbers ---- */
  { id: "e-peak-rps", type: "capacity", topic: "Estimation", gen: (r) => {
    const dau = [2, 5, 10, 20, 40][Math.floor(r() * 5)], per = [10, 20, 30, 50][Math.floor(r() * 4)], peak = [2, 3, 4][Math.floor(r() * 3)];
    const avg = dau * 1e6 * per / 86400, ans = avg * peak;
    return {
      q: `${dau} million people use the app each day. Each makes about ${per} requests a day. The busiest hour runs at ${peak}× the daily average. About how many requests a second at peak?`,
      unit: "requests a second",
      ans,
      work: `${dau},000,000 × ${per} = ${rigFmt.rps(dau * 1e6 * per)} a day. A day has 86,400 seconds, so the average is ${rigFmt.rps(avg)}/s. At ${peak}× that is about <b>${rigFmt.rps(ans)}/s</b>.`
    };
  } },
  { id: "e-storage", type: "capacity", topic: "Estimation", gen: (r) => {
    const up = [100, 200, 500][Math.floor(r() * 3)], size = [2, 3, 5][Math.floor(r() * 3)], ans = up * 1e3 * size * 365 / 1e6;
    return {
      q: `Users upload ${up},000 photos a day, ${size} MB each on average. About how many terabytes of new storage a year, before any copies?`,
      unit: "TB",
      ans,
      work: `${up},000 × ${size} MB = ${rigFmt.rps(up * size * 1e3)} MB, about ${(up * size / 1e3).toFixed(1)} TB a day. × 365 days ≈ <b>${Math.round(ans)} TB</b> a year. Replication would multiply that.`
    };
  } },
  { id: "e-servers", type: "capacity", topic: "Estimation", gen: (r) => {
    const rps = [6e3, 9e3, 15e3, 24e3][Math.floor(r() * 4)], cap = [800, 1200, 1500][Math.floor(r() * 3)], ans = Math.ceil(rps / (cap * 0.7));
    return {
      q: `Peak traffic is ${rigFmt.rps(rps)} requests a second. One app server handles ${rigFmt.rps(cap)} a second, and you plan to run them at 70% so there is room for spikes. How many servers?`,
      unit: "servers",
      ans,
      exact: true,
      work: `At 70%, one server takes ${rigFmt.rps(cap * 0.7)}/s. ${rigFmt.rps(rps)} ÷ ${rigFmt.rps(cap * 0.7)} = ${(rps / (cap * 0.7)).toFixed(1)}, so round up to <b>${ans}</b>. Add one more if a server can die during the peak.`
    };
  } },
  { id: "n-bottleneck", type: "bottleneck", topic: "Capacity", gen: (r) => {
    for (let k = 0; k < 40; k++) {
      const rps = [3e3, 6e3, 9e3, 12e3][Math.floor(r() * 4)], napp = 2 + Math.floor(r() * 8), hit = [0.5, 0.8, 0.9, 0.95][Math.floor(r() * 4)], reps = Math.floor(r() * 3), lb = r() < 0.25 ? 1 : 2;
      const nodes = [{ id: "users", kind: "client" }, { id: "lb", kind: "lb", n: lb, cap: 6e3 }, { id: "app", kind: "app", n: napp }, { id: "cache", kind: "cache", hit }, { id: "db", kind: "sql", replicas: reps }];
      const spec = { nodes, edges: [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"]], rps, reads: 0.9 };
      const M = RigModel.solve(spec), us = ["lb", "app", "cache", "db"].map((id) => [id, M.node[id].util]).sort((a, b) => b[1] - a[1]);
      if (us[0][1] - us[1][1] < 0.15 || us[0][1] < 0.45 || us[0][1] > 0.95) continue;
      return { spec, M, ans: us[0][0], rps, napp, hit, reps, lb };
    }
    return null;
  } }
];
var DRILL_BY_ID = {};
DRILLS.forEach((d) => DRILL_BY_ID[d.id] = d);
var DRILL_PARTS = { lb: "Load balancer", app: "App servers", cache: "Redis cache", db: "Postgres" };
var DAY = () => {
  const d = /* @__PURE__ */ new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
};
var drKey = (id) => "lr.drill." + id;
var drSaved = (id) => {
  try {
    return JSON.parse(store.get(drKey(id)) || "null");
  } catch (e) {
    return null;
  }
};
function drDue(id, now = Date.now()) {
  const s = drSaved(id);
  if (!s) return false;
  if (!s.ok) return true;
  return now - s.at > 3 * 864e5 * Math.pow(2, Math.min(3, (s.streak || 1) - 1));
}
function drShuffle(a, r = Math.random) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function drSeed(str) {
  let h = 2166136261;
  for (const c of str) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
var isCode = (d) => ["predict", "bug", "arrange", "complete"].includes(d.type);
var isSys = (d) => ["arch", "capacity", "bottleneck"].includes(d.type) || d.topic === "System design";
var DRILL_MODES = {
  daily: {
    name: "Daily challenge",
    line: "Three drills, the same for everyone today: code, a bug and a system.",
    est: "about 6 min",
    pick() {
      const r = rigRand(drSeed(DAY()));
      return [drShuffle(DRILLS.filter((d) => d.type === "predict" || d.type === "complete"), r)[0], drShuffle(DRILLS.filter((d) => d.type === "bug" || d.type === "arrange"), r)[0], drShuffle(DRILLS.filter(isSys), r)[0]].map((d) => d.id);
    }
  },
  sprint: {
    name: "Quick sprint",
    line: "Five mixed drills against the clock. The clock is for you; nothing is lost for being slow.",
    est: "about 8 min",
    pick() {
      const t = drShuffle(Object.keys(DRILL_TYPES)).slice(0, 5);
      return t.map((k) => drShuffle(DRILLS.filter((d) => d.type === k))[0].id);
    }
  },
  revise: {
    name: "Revision",
    line: "Drills you missed, and ones you got right a while ago, spaced out so they stick.",
    est: "",
    pick() {
      return drShuffle(DRILLS.filter((d) => drDue(d.id))).slice(0, 8).map((d) => d.id);
    }
  },
  debug: {
    name: "Debugging lab",
    line: "Find the broken line, then run the buggy and fixed programs side by side.",
    est: "8 drills",
    pick() {
      return drShuffle(DRILLS.filter((d) => d.type === "bug")).map((d) => d.id);
    }
  },
  arch: {
    name: "Architecture challenge",
    line: "Choose designs, estimate capacity and find the part that breaks first.",
    est: "about 10 min",
    pick() {
      return [...drShuffle(DRILLS.filter((d) => d.type === "arch")).slice(0, 3), DRILL_BY_ID["n-bottleneck"], drShuffle(DRILLS.filter((d) => d.type === "capacity"))[0]].map((d) => d.id);
    }
  },
  code: {
    name: "Code drills",
    line: "Predict, arrange and complete small programs. Every answer is checked by running it.",
    est: "6 drills",
    pick() {
      return ["predict", "arrange", "complete", "predict", "complete", "arrange"].map((k, i, a) => drShuffle(DRILLS.filter((d) => d.type === k))[0].id).filter((x, i, a) => a.indexOf(x) === i);
    }
  }
};
var drOutCache = {};
async function drRun(code) {
  const r = await runPy(code);
  return r.error ? { out: r.out || "", error: (r.errorType || "Error") + ": " + r.error.replace(/^\w+: /, "") } : { out: r.out };
}
var drNorm = (t) => String(t || "").replace(/\s+$/g, "").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n");
async function drTruth(d) {
  if (drOutCache[d.id]) return drOutCache[d.id];
  let ref;
  if (d.type === "predict" || d.type === "arrange") ref = d.code;
  else if (d.type === "complete") ref = d.code.replace("____", d.answer);
  else if (d.type === "bug") ref = drFixed(d);
  const r = await drRun(ref);
  return drOutCache[d.id] = r.error ? r.error : drNorm(r.out);
}
function drFixed(d) {
  return d.code.split("\n").map((t, i) => d.fix[i + 1] != null ? d.fix[i + 1] : t).join("\n");
}
var dr = { view: "hub", mode: null, queue: [], i: 0, results: [], t0: 0, clock: 0, cur: null };
function drRecord(id, ok) {
  const s = drSaved(id) || { n: 0, streak: 0 };
  s.n++;
  s.ok = ok;
  s.at = Date.now();
  s.streak = ok ? (s.streak || 0) + 1 : 0;
  store.set(drKey(id), JSON.stringify(s));
  const hk = "lr.drill.log", log = (() => {
    try {
      return JSON.parse(store.get(hk) || "[]");
    } catch (e) {
      return [];
    }
  })();
  log.push([DAY(), id, ok ? 1 : 0]);
  store.set(hk, JSON.stringify(log.slice(-400)));
  if (typeof Auth !== "undefined" && Auth.save) Auth.save();
}
function drStats() {
  let log = [];
  try {
    log = JSON.parse(store.get("lr.drill.log") || "[]");
  } catch (e) {
  }
  const today = log.filter((x) => x[0] === DAY()), days = [...new Set(log.map((x) => x[0]))];
  return { total: log.length, right: log.filter((x) => x[2]).length, today: today.length, days: days.length, due: DRILLS.filter((d) => drDue(d.id)).length, daily: store.get("lr.daily." + DAY()) };
}
function drStop() {
  clearInterval(dr.clock);
}
function renderDrills() {
  const box = $("#drills");
  if (!box) return;
  if (dr.view === "run" && dr.queue.length) return drRenderRun();
  if (dr.view === "done") return drRenderDone();
  drStop();
  const S = drStats();
  const tile = (k, meta) => `<button type="button" class="dr-mode" data-mode="${k}"><span class="dr-mk">${esc(DRILL_MODES[k].name)}</span><span class="dr-ml">${esc(DRILL_MODES[k].line)}</span><span class="dr-mm">${meta}</span></button>`;
  box.innerHTML = `<div class="dr-in"><a class="ph-back" href="#/interview" data-ph-hub><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Interview</a><header class="dr-top"><p class="al-eye">Interview</p><h1>Drills</h1>
    <p class="al-lede">Short exercises that take a minute each: read code and predict it, find a bug, put lines in order, size a system. Code answers are checked by running them in your browser.</p>
    <div class="dr-stats">${S.total ? `<span><b>${S.right}</b> of ${S.total} answered right</span><span><b>${S.days}</b> day${S.days === 1 ? "" : "s"} practised</span>` : "<span>Nothing answered yet. The daily challenge is a good first one.</span>"}${S.due ? `<span><b>${S.due}</b> due for revision</span>` : ""}</div></header>
    <section class="dr-modes" aria-label="Modes">
      ${tile("daily", S.daily ? `Done today: ${esc(S.daily)}` : esc(DRILL_MODES.daily.est))}
      ${tile("sprint", esc(DRILL_MODES.sprint.est))}
      ${tile("revise", S.due ? `${S.due} drill${S.due > 1 ? "s" : ""} due` : "Nothing due yet")}
      ${tile("debug", esc(DRILL_MODES.debug.est))}
      ${tile("arch", esc(DRILL_MODES.arch.est))}
      ${tile("code", esc(DRILL_MODES.code.est))}
    </section>
    <section class="dr-more"><h2>Against the clock</h2><ol class="al-idx">
      <li><button type="button" class="al-row" id="dr-interview"><span class="al-no">IM</span><span class="al-tt"><b>Interview mode</b><span>A medium or hard problem you have not solved, 30 minutes on the clock, hints locked until halfway.</span></span><code>30 min</code><span></span></button></li>
    </ol></section>
    <section class="dr-more"><h2>Every drill</h2><div class="dr-all">${Object.entries(DRILL_TYPES).map(([k, T]) => {
    const ds = DRILLS.filter((d) => d.type === k);
    return `<div class="dr-type"><h3>${esc(T.name)}</h3><ul>${ds.map((d) => {
      const s = drSaved(d.id);
      return `<li><button type="button" class="dr-one" data-one="${d.id}"><span class="dr-st ${s ? s.ok ? "ok" : "bad" : ""}" aria-label="${s ? s.ok ? "Last answer right" : "Last answer wrong" : "Not tried"}"></span>${esc(drTitle(d))}</button></li>`;
    }).join("")}</ul></div>`;
  }).join("")}</div></section></div>`;
  box.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => drStart(b.dataset.mode));
  box.querySelectorAll("[data-one]").forEach((b) => b.onclick = () => drStart(null, [b.dataset.one]));
  $("#dr-interview").onclick = () => interviewStart();
}
function drTitle(d) {
  if (d.goal) return d.goal.split(/(?<=\.)\s/)[0].replace(/\.$/, "");
  if (d.type === "predict") return d.code.split("\n").find((l) => l.trim() && !l.startsWith("def ") && !l.startsWith("class ")) || d.id;
  return d.id;
}
function drStart(m, ids) {
  const q = ids || DRILL_MODES[m].pick();
  if (!q.length) {
    toast("Nothing is due for revision yet. Try a sprint.");
    return;
  }
  Object.assign(dr, { view: "run", mode: m, queue: q, i: 0, results: [], t0: Date.now(), cur: null });
  if (mode !== "drills") setMode("drills");
  else {
    renderDrills();
    routeSync();
  }
  scrollTo(0, 0);
}
function drElapsed() {
  const s = Math.floor((Date.now() - dr.t0) / 1e3);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function drRenderRun() {
  const box = $("#drills"), d = DRILL_BY_ID[dr.queue[dr.i]], T = DRILL_TYPES[d.type];
  if (!dr.cur || dr.cur.id !== d.id) dr.cur = drInstance(d);
  const C = dr.cur;
  box.innerHTML = `<div class="dr-in dr-run">
    <nav class="al-nav"><button type="button" class="link-arrow back" id="dr-quit"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>${dr.mode ? esc(DRILL_MODES[dr.mode].name) : "Drills"}</button>
      <span class="spacer"></span><ol class="dr-dots" aria-label="Progress">${dr.queue.map((id, k) => `<li class="${k < dr.results.length ? dr.results[k].ok ? "ok" : "bad" : k === dr.i ? "now" : ""}"><span class="vh">Drill ${k + 1}${k < dr.results.length ? dr.results[k].ok ? ", right" : ", missed" : ""}</span></li>`).join("")}</ol>
      ${dr.mode === "sprint" ? `<span class="dr-clock" id="dr-clock">${drElapsed()}</span>` : ""}</nav>
    <article class="dr-card" aria-labelledby="dr-q">
      <p class="dr-kind"><span>${esc(T.name)}</span><span>${esc(d.topic)}</span><span>${dr.i + 1} of ${dr.queue.length}</span></p>
      <div id="dr-body"></div>
      <div class="dr-fb" id="dr-fb" aria-live="polite"></div>
      <div class="dr-act" id="dr-act"></div>
    </article></div>`;
  $("#dr-quit").onclick = () => {
    drStop();
    dr.view = "hub";
    dr.queue = [];
    renderDrills();
    routeSync();
  };
  drStop();
  if (dr.mode === "sprint") dr.clock = setInterval(() => {
    const c = $("#dr-clock");
    if (c) c.textContent = drElapsed();
    else drStop();
  }, 1e3);
  DR_VIEW[d.type](d, C);
}
function drInstance(d) {
  const C = { id: d.id, done: false, ok: null };
  if (d.gen) {
    let g = null;
    const seed = (Date.now() ^ Math.random() * 1e9) >>> 0;
    for (let k = 0; !g && k < 5; k++) g = d.gen(rigRand(seed + k));
    C.g = g;
  }
  if (d.type === "predict") C.opts = drShuffle([...d.wrong, null]);
  if (d.type === "arrange") {
    const L = d.code.split("\n");
    do {
      C.order = drShuffle(L.map((_, k) => k));
    } while (C.order.every((x, k) => x === k));
    C.sel = null;
  }
  if (d.type === "match") {
    C.right = drShuffle(d.pairs.map((_, k) => k));
    C.done_ = {};
    C.pick = null;
    C.miss = 0;
  }
  if (d.type === "arch") C.opts = drShuffle(d.options.map((_, k) => k));
  if (d.type === "bottleneck") C.opts = ["lb", "app", "cache", "db"];
  return C;
}
var drCodeHtml = (code, cls = "", from = 1) => `<pre class="code dr-code ${cls}">` + code.split("\n").map((t, k) => `<div class="ln"><span class="n">${k + from}</span><span>${hl(t) || " "}</span></div>`).join("") + `</pre>`;
var drOut = (label, out, cls = "") => `<div class="dr-outbox ${cls}"><span>${esc(label)}</span><pre>${esc(out === "" ? "(nothing printed)" : out)}</pre></div>`;
function drFinish(ok, html, head) {
  const d = DRILL_BY_ID[dr.queue[dr.i]], C = dr.cur;
  if (C.done) return;
  C.done = true;
  C.ok = ok;
  dr.results.push({ id: d.id, ok });
  drRecord(d.id, ok);
  $("#dr-fb").innerHTML = `<div class="dr-res ${ok ? "ok" : "bad"}"><b>${head || (ok ? "Right." : "Not this time.")}</b> ${html || ""}</div>`;
  const last = dr.i >= dr.queue.length - 1;
  $("#dr-act").innerHTML = `<button type="button" class="btn-ink" id="dr-next">${last ? "See how you did" : "Next drill"}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;
  $("#dr-next").onclick = () => {
    if (last) {
      dr.view = "done";
      drStop();
      renderDrills();
    } else {
      dr.i++;
      dr.cur = null;
      renderDrills();
    }
    scrollTo(0, 0);
  };
  $("#dr-next").focus({ preventScroll: true });
}
function drBusy(msg) {
  $("#dr-act").innerHTML = `<p class="dr-wait">${esc(msg)}</p>`;
}
var DR_VIEW = {
  async predict(d, C) {
    $("#dr-body").innerHTML = `<h2 class="dr-q" id="dr-q">What does this print?</h2>${drCodeHtml(d.code)}<div class="dr-opts" role="radiogroup" aria-label="Answers" id="dr-opts"><p class="dr-wait">Running the code to get the real answer…</p></div>`;
    let truth;
    try {
      truth = await drTruth(d);
    } catch (e) {
      $("#dr-opts").innerHTML = `<p class="dr-wait">Python could not load, so this drill cannot be checked right now. Check your connection and try again.</p>`;
      return;
    }
    if (dr.cur !== C) return;
    const opts = C.opts.map((o) => o == null ? truth : o);
    $("#dr-opts").innerHTML = opts.map((o, k) => `<button type="button" class="dr-opt" role="radio" aria-checked="false" data-k="${k}"><span class="dr-ok-k">${"ABCD"[k]}</span><pre>${esc(o)}</pre></button>`).join("");
    $("#dr-opts").querySelectorAll(".dr-opt").forEach((b) => b.onclick = () => {
      if (C.done) return;
      const pick = opts[+b.dataset.k], ok = pick === truth;
      $("#dr-opts").querySelectorAll(".dr-opt").forEach((x) => {
        const o = opts[+x.dataset.k];
        x.classList.toggle("right", o === truth);
        x.classList.toggle("wrong", x === b && !ok);
        x.setAttribute("aria-checked", x === b);
        x.disabled = true;
      });
      drFinish(ok, esc(d.why) + drOut("It really prints", truth, "ok"));
    });
  },
  bug(d, C) {
    $("#dr-body").innerHTML = `<h2 class="dr-q" id="dr-q">${esc(d.goal)} Which line is wrong?</h2><p class="dr-hint">Click the line with the bug.</p>
      <div class="dr-lines" role="listbox" aria-label="Lines">${d.code.split("\n").map((t, k) => t.trim() ? `<button type="button" class="dr-line" role="option" data-ln="${k + 1}"><span class="n">${k + 1}</span><span>${hl(t)}</span></button>` : `<div class="dr-line blank"><span class="n">${k + 1}</span></div>`).join("")}</div>`;
    $("#dr-act").innerHTML = `<button type="button" class="btn" id="dr-run-buggy">Run it as it is</button>`;
    let tries = 0;
    $("#dr-run-buggy").onclick = async () => {
      drBusy("Running…");
      const r = await drRun(d.code);
      if (C.done) return;
      $("#dr-fb").innerHTML = drOut("It prints now", r.error ? r.out + r.error : drNorm(r.out), "bad");
      $("#dr-act").innerHTML = "";
    };
    document.querySelectorAll(".dr-line[data-ln]").forEach((b) => b.onclick = async () => {
      if (C.done) return;
      const ln = +b.dataset.ln;
      if (!d.lines.includes(ln)) {
        tries++;
        b.classList.add("wrong");
        b.disabled = true;
        if (tries < 2) {
          $("#dr-fb").innerHTML = `<div class="dr-res bad"><b>Line ${ln} is fine.</b> Read what each line does to the example, one step at a time, and try again.</div>`;
          return;
        }
      }
      document.querySelectorAll(".dr-line[data-ln]").forEach((x) => {
        x.disabled = true;
        if (d.lines.includes(+x.dataset.ln)) x.classList.add("right");
      });
      drBusy("Running both versions…");
      const [a, f] = await Promise.all([drRun(d.code), drRun(drFixed(d))]);
      const fixLn = +Object.keys(d.fix)[0];
      drFinish(d.lines.includes(ln) && tries === 0, esc(d.why) + `<div class="dr-fix"><span>Fixed line ${fixLn}</span>${drCodeHtml(d.fix[fixLn], "fix", fixLn)}</div><div class="dr-two">${drOut("Before", a.error ? a.out + a.error : drNorm(a.out), "bad")}${drOut("After the fix", f.error ? f.error : drNorm(f.out), "ok")}</div>`, d.lines.includes(ln) && tries ? "Found it on the second try." : d.lines.includes(ln) ? "Right." : "That one is fine too. Here is the bug.");
    });
  },
  arrange(d, C) {
    const L = d.code.split("\n");
    const draw = () => {
      $("#dr-body").innerHTML = `<h2 class="dr-q" id="dr-q">${esc(d.goal)}</h2><p class="dr-hint">Put the lines in order. Drag them, or select a line and use the arrow buttons. The indentation is already right.</p>
        <ol class="dr-arr" id="dr-arr">${C.order.map((k, p) => `<li class="dr-al${C.sel === p ? " sel" : ""}" draggable="${!C.locked}" data-p="${p}"><button type="button" class="dr-grab" aria-label="Select line ${p + 1}" aria-pressed="${C.sel === p}" ${C.locked ? "disabled" : ""}><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></button><code>${hl(L[k]) || " "}</code><span class="dr-mv"><button type="button" data-up="${p}" aria-label="Move up" ${C.locked || !p ? "disabled" : ""}>↑</button><button type="button" data-dn="${p}" aria-label="Move down" ${C.locked || p === L.length - 1 ? "disabled" : ""}>↓</button></span></li>`).join("")}</ol>`;
      const swap = (a, b) => {
        [C.order[a], C.order[b]] = [C.order[b], C.order[a]];
        C.sel = b;
        draw();
        const g = document.querySelector(`.dr-al[data-p="${b}"] .dr-grab`);
        if (g) g.focus();
      };
      document.querySelectorAll("[data-up]").forEach((b) => b.onclick = () => swap(+b.dataset.up, +b.dataset.up - 1));
      document.querySelectorAll("[data-dn]").forEach((b) => b.onclick = () => swap(+b.dataset.dn, +b.dataset.dn + 1));
      document.querySelectorAll(".dr-grab").forEach((b) => {
        const p = +b.closest("li").dataset.p;
        b.onclick = () => {
          C.sel = C.sel === p ? null : p;
          draw();
          const g = document.querySelector(`.dr-al[data-p="${p}"] .dr-grab`);
          if (g) g.focus();
        };
        b.onkeydown = (e) => {
          if (e.key === "ArrowUp" && p) {
            e.preventDefault();
            swap(p, p - 1);
          } else if (e.key === "ArrowDown" && p < L.length - 1) {
            e.preventDefault();
            swap(p, p + 1);
          }
        };
      });
      let from = null;
      document.querySelectorAll(".dr-al").forEach((li) => {
        li.onclick = (e) => {
          if (C.locked || e.target.closest("button")) return;
          const p = +li.dataset.p;
          C.sel = C.sel === p ? null : p;
          draw();
        };
        li.ondragstart = (e) => {
          from = +li.dataset.p;
          li.classList.add("drag");
          e.dataTransfer.effectAllowed = "move";
          try {
            e.dataTransfer.setData("text/plain", String(from));
          } catch (x) {
          }
        };
        li.ondragend = () => li.classList.remove("drag");
        li.ondragover = (e) => {
          e.preventDefault();
          li.classList.add("over");
        };
        li.ondragleave = () => li.classList.remove("over");
        li.ondrop = (e) => {
          e.preventDefault();
          const to = +li.dataset.p;
          if (from == null || from === to) return;
          const [x] = C.order.splice(from, 1);
          C.order.splice(to, 0, x);
          C.sel = null;
          from = null;
          draw();
        };
      });
    };
    draw();
    const check = async () => {
      drBusy("Running your order…");
      const [truth, r] = await Promise.all([drTruth(d), drRun(C.order.map((k) => L[k]).join("\n"))]);
      const got = r.error ? r.error : drNorm(r.out), ok = !r.error && got === truth;
      if (ok) {
        C.locked = true;
        draw();
        drFinish(!C.tried, esc(d.why) + drOut("Your order prints", got, "ok"), C.tried ? "Right on the second try." : "Right.");
        return;
      }
      if (!C.tried) {
        C.tried = true;
        $("#dr-fb").innerHTML = `<div class="dr-res bad"><b>Not yet.</b> This is what your order does. Move some lines and run it again.</div>` + drOut(r.error ? "Python stopped with" : "It prints", got, "bad");
        $("#dr-act").innerHTML = `<button type="button" class="btn-ink" id="dr-check">Run and check again</button><button type="button" class="btn" id="dr-give">Show the answer</button>`;
        $("#dr-check").onclick = check;
        $("#dr-give").onclick = () => {
          C.order = L.map((_, k) => k);
          C.locked = true;
          draw();
          drFinish(false, esc(d.why) + drOut("The right order prints", truth, "ok"));
        };
        return;
      }
      C.order = L.map((_, k) => k);
      C.locked = true;
      draw();
      drFinish(false, esc(d.why) + `<div class="dr-two">${drOut("Yours printed", got, "bad")}${drOut("The right order prints", truth, "ok")}</div>`);
    };
    $("#dr-act").innerHTML = `<button type="button" class="btn-ink" id="dr-check">Run and check</button>`;
    $("#dr-check").onclick = check;
  },
  complete(d, C) {
    const [a, b] = d.code.split("____");
    $("#dr-body").innerHTML = `<h2 class="dr-q" id="dr-q">${esc(d.goal)}</h2><p class="dr-hint">Fill in the blank. Your answer is run, not compared with a stored string, so anything that works counts.</p>
      <pre class="code dr-code dr-fill">${esc(a)}<input id="dr-blank" aria-label="The missing code" maxlength="30" autocomplete="off" spellcheck="false" size="${Math.max(4, d.answer.length + 2)}">${esc(b)}</pre>`;
    $("#dr-act").innerHTML = `<button type="button" class="btn-ink" id="dr-check">Run and check</button>`;
    const go = async () => {
      const v = $("#dr-blank").value;
      if (!v.trim()) {
        $("#dr-blank").focus();
        return;
      }
      drBusy("Running…");
      $("#dr-blank").disabled = true;
      const [truth, r] = await Promise.all([drTruth(d), drRun(a + v + b)]);
      const got = r.error ? r.error : drNorm(r.out), ok = !r.error && got === truth;
      drFinish(ok, esc(d.why) + (ok ? "" : `<p class="dr-ans">One answer that works: <code>${esc(d.answer)}</code></p>`) + `<div class="dr-two">${drOut("Yours prints", got, ok ? "ok" : "bad")}${ok ? "" : drOut("It should print", truth, "ok")}</div>`);
    };
    $("#dr-check").onclick = go;
    $("#dr-blank").onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        go();
      }
    };
    $("#dr-blank").focus({ preventScroll: true });
  },
  match(d, C) {
    const draw = () => {
      $("#dr-body").innerHTML = `<h2 class="dr-q" id="dr-q">${esc(d.goal)}</h2><p class="dr-hint">Pick one on the left, then its partner on the right.</p>
        <div class="dr-match"><div role="group" aria-label="Left">${d.pairs.map((p, k) => `<button type="button" class="dr-m${C.done_[k] ? " done" : ""}${C.pick === k ? " sel" : ""}" data-l="${k}" ${C.done_[k] ? "disabled" : ""} aria-pressed="${C.pick === k}">${esc(p[0])}</button>`).join("")}</div>
        <div role="group" aria-label="Right">${C.right.map((k) => `<button type="button" class="dr-m${C.done_[k] ? " done" : ""}${C.flash === k ? " wrong" : ""}" data-r="${k}" ${C.done_[k] || C.pick == null ? "disabled" : ""}>${esc(d.pairs[k][1])}</button>`).join("")}</div></div>`;
      document.querySelectorAll("[data-l]").forEach((b) => b.onclick = () => {
        C.pick = +b.dataset.l;
        C.flash = null;
        draw();
      });
      document.querySelectorAll("[data-r]").forEach((b) => b.onclick = () => {
        const k = +b.dataset.r;
        if (k === C.pick) {
          C.done_[k] = 1;
          C.pick = null;
          C.flash = null;
        } else {
          C.miss++;
          C.flash = k;
        }
        draw();
        if (Object.keys(C.done_).length === d.pairs.length) drFinish(C.miss === 0, (C.miss ? `${C.miss} wrong pick${C.miss > 1 ? "s" : ""} on the way. ` : "") + esc(d.why));
        else if (C.flash != null) $("#dr-fb").innerHTML = `<div class="dr-res bad">Not that one. Try another.</div>`;
        else $("#dr-fb").innerHTML = "";
      });
    };
    draw();
  },
  arch(d, C) {
    $("#dr-body").innerHTML = `<h2 class="dr-q" id="dr-q">${esc(d.goal)}</h2><div class="dr-opts" role="radiogroup" aria-label="Answers">${C.opts.map((k, j) => `<button type="button" class="dr-opt txt" role="radio" aria-checked="false" data-k="${k}"><span class="dr-ok-k">${"ABCD"[j]}</span><span>${esc(d.options[k][0])}</span></button>`).join("")}</div>`;
    document.querySelectorAll(".dr-opt").forEach((b) => b.onclick = () => {
      if (C.done) return;
      const k = +b.dataset.k, ok = !!d.options[k][1];
      document.querySelectorAll(".dr-opt").forEach((x) => {
        const j = +x.dataset.k;
        x.classList.toggle("right", !!d.options[j][1]);
        x.classList.toggle("wrong", x === b && !ok);
        x.setAttribute("aria-checked", x === b);
        x.disabled = true;
      });
      const best = d.options.find((o) => o[1]);
      drFinish(ok, ok ? esc(best[2]) : `${esc(d.options[k][2])} <span class="dr-better">Better: ${esc(best[0])}. ${esc(best[2])}</span>`);
    });
  },
  capacity(d, C) {
    const g = C.g;
    $("#dr-body").innerHTML = `<h2 class="dr-q" id="dr-q">${esc(g.q)}</h2><p class="dr-hint">${g.exact ? "Give a whole number." : "A good estimate is within about 25% of the worked answer. Round numbers are fine."}</p>
      <form class="dr-est" id="dr-est"><input id="dr-num" inputmode="decimal" autocomplete="off" aria-label="Your estimate"><span>${esc(g.unit)}</span><button type="submit" class="btn-ink">Check</button></form>`;
    $("#dr-num").focus({ preventScroll: true });
    $("#dr-est").onsubmit = (e) => {
      e.preventDefault();
      if (C.done) return;
      const raw = $("#dr-num").value.replace(/[, _]/g, "").toLowerCase(), m = raw.match(/^(\d+(?:\.\d+)?)(k|m)?$/);
      if (!m) {
        $("#dr-fb").innerHTML = `<div class="dr-res bad">Type a number, like 3000 or 3k.</div>`;
        return;
      }
      const v = parseFloat(m[1]) * (m[2] === "k" ? 1e3 : m[2] === "m" ? 1e6 : 1);
      const ok = g.exact ? Math.round(v) === g.ans : Math.abs(v - g.ans) <= g.ans * 0.25;
      $("#dr-num").disabled = true;
      drFinish(ok, (ok ? "Close enough to plan with. " : `You said ${rigFmt.rps(v)}. `) + `<span class="dr-work">${g.work}</span>`);
    };
  },
  bottleneck(d, C) {
    const g = C.g, s = g.spec, nd = (id) => s.nodes.find((n) => n.id === id);
    const row = (id, txt) => `<li><b>${esc(DRILL_PARTS[id])}</b><span>${txt}</span></li>`;
    $("#dr-body").innerHTML = `<h2 class="dr-q" id="dr-q">Traffic is ${rigFmt.rps(g.rps)} requests a second, 90% reads, and growing. Which part runs out first?</h2>
      <ol class="dr-pipe">${'<li class="u"><b>Users</b></li>' + row("lb", `${nd("lb").n} × ${rigFmt.rps(6e3)}/s`) + row("app", `${g.napp} × ${rigFmt.rps(RIG_KINDS.app.cap)}/s`) + row("cache", `${Math.round(g.hit * 100)}% of reads hit, ${rigFmt.rps(RIG_KINDS.cache.cap)}/s`) + row("db", `primary ${rigFmt.rps(RIG_KINDS.sql.cap)}/s${g.reps ? ` + ${g.reps} read replica${g.reps > 1 ? "s" : ""}` : ""}`)}</ol>
      <p class="dr-hint">Capacities are per instance. Misses and every write go on to Postgres; read replicas share the reads, but writes only go to the primary.</p>
      <div class="dr-opts two" role="radiogroup" aria-label="Answers">${C.opts.map((id, j) => `<button type="button" class="dr-opt txt" role="radio" aria-checked="false" data-k="${id}"><span class="dr-ok-k">${"ABCD"[j]}</span><span>${esc(DRILL_PARTS[id])}</span></button>`).join("")}</div>`;
    document.querySelectorAll(".dr-opt").forEach((b) => b.onclick = () => {
      if (C.done) return;
      const ok = b.dataset.k === g.ans;
      document.querySelectorAll(".dr-opt").forEach((x) => {
        x.classList.toggle("right", x.dataset.k === g.ans);
        x.classList.toggle("wrong", x === b && !ok);
        x.setAttribute("aria-checked", x === b);
        x.disabled = true;
      });
      const bars = ["lb", "app", "cache", "db"].map((id) => {
        const u = g.M.node[id].util;
        return `<div class="dr-bar ${id === g.ans ? "top" : ""}"><span>${esc(DRILL_PARTS[id])}</span><i style="--w:${Math.min(100, u * 100).toFixed(1)}%"></i><b>${Math.round(u * 100)}%</b></div>`;
      }).join("");
      drFinish(ok, `Utilisation at ${rigFmt.rps(g.rps)}/s is traffic ÷ capacity for each part. The highest one hits 100% first as traffic grows.<div class="dr-bars">${bars}</div>`);
    });
  }
};
function drRenderDone() {
  const box = $("#drills"), R = dr.results, n = R.filter((x) => x.ok).length;
  if (dr.mode === "daily") store.set("lr.daily." + DAY(), `${n} of ${R.length}`);
  box.innerHTML = `<div class="dr-in dr-done"><p class="al-eye">${dr.mode ? esc(DRILL_MODES[dr.mode].name) : "Drill"}</p><h1>${n} of ${R.length} right${dr.mode === "sprint" ? ` in ${drElapsed()}` : ""}.</h1>
    <p class="al-lede">${n === R.length ? "Clean run." : "The ones you missed are in Revision, and come back until you get them right twice in a row."}</p>
    <ol class="dr-sum">${R.map((x) => {
    const d = DRILL_BY_ID[x.id];
    return `<li class="${x.ok ? "ok" : "bad"}"><span class="dr-st ${x.ok ? "ok" : "bad"}"></span><span>${esc(DRILL_TYPES[d.type].name)}</span><b>${esc(drTitle(d))}</b></li>`;
  }).join("")}</ol>
    <div class="dr-again">${dr.mode && dr.mode !== "daily" ? `<button type="button" class="btn-ink" id="dr-again">Another ${esc(DRILL_MODES[dr.mode].name.toLowerCase())}</button>` : ""}<button type="button" class="btn" id="dr-hub">All drills</button></div></div>`;
  const a = $("#dr-again");
  if (a) a.onclick = () => drStart(dr.mode);
  $("#dr-hub").onclick = () => {
    dr.view = "hub";
    dr.queue = [];
    renderDrills();
    routeSync();
  };
}
var IV_MIN = 30;
function interviewStart() {
  const pool = ALL_PROBLEMS.filter((p2) => (p2.level === "Medium" || p2.level === "Hard") && !isSolved(p2.id));
  const list = pool.length ? pool : ALL_PROBLEMS.filter((p2) => p2.level !== "Easy");
  const p = list[Math.floor(Math.random() * list.length)];
  pr.interview = { id: p.id, t0: Date.now(), mins: IV_MIN };
  openProblem(p.id);
  toast(`Interview mode: ${IV_MIN} minutes. Hints unlock at the halfway mark.`);
}
function drTimeLeft() {
  const I = pr.interview;
  return I ? I.mins * 60 - Math.floor((Date.now() - I.t0) / 1e3) : 0;
}
function ivLocked() {
  const I = pr.interview, p = curProblem();
  return !!(I && p && p.id === I.id && drTimeLeft() > I.mins * 30);
}
function ivEnd(solved) {
  const I = pr.interview;
  if (!I) return;
  const used = Math.min(I.mins * 60, Math.floor((Date.now() - I.t0) / 1e3));
  let log = [];
  try {
    log = JSON.parse(store.get("lr.drill.interviews") || "[]");
  } catch (e) {
  }
  log.push({ id: I.id, at: Date.now(), secs: used, solved: !!solved });
  store.set("lr.drill.interviews", JSON.stringify(log.slice(-50)));
  pr.interview = null;
  clearInterval(ivTimer);
  toast(solved ? `Solved in ${Math.floor(used / 60)}:${String(used % 60).padStart(2, "0")}.` : "Interview ended. Hints and the solution are open now.");
  if (mode === "practice") renderPractice();
}
var ivTimer = 0;
function ivPaint() {
  const I = pr.interview, p = curProblem(), nav = document.querySelector("#pr-desc .desc-nav");
  clearInterval(ivTimer);
  if (!I || !p || p.id !== I.id || !nav) return;
  let el = document.getElementById("iv-bar");
  if (!el) {
    el = document.createElement("div");
    el.id = "iv-bar";
    el.className = "iv-bar";
    nav.after(el);
  }
  const draw = () => {
    const s = drTimeLeft();
    if (s <= 0) {
      ivEnd(false);
      return;
    }
    el.innerHTML = `<span class="iv-k">Interview</span><span class="iv-t" role="timer" aria-label="Time left">${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}</span><span class="iv-l">${ivLocked() ? "Hints unlock at " + Math.floor(I.mins / 2) + ":00" : "Hints are open"}</span><button type="button" class="link-btn inline" id="iv-end">End</button><i style="--w:${(s / (I.mins * 60) * 100).toFixed(2)}%"></i>`;
    el.querySelector("#iv-end").onclick = () => ivEnd(false);
    document.querySelectorAll('#pr-desc [data-dtab="hints"], #pr-desc [data-dtab="sol"]').forEach((b) => {
      b.disabled = ivLocked();
      b.title = ivLocked() ? "Locked for the first half of the interview" : "";
    });
  };
  draw();
  ivTimer = setInterval(draw, 1e3);
}
PAGES.drills = {
  el: "#drills",
  tab: "interview",
  render: renderDrills,
  stop: drStop,
  home() {
    drStop();
    dr.view = "hub";
    dr.queue = [];
    renderDrills();
    routeSync();
  },
  route: () => dr.view === "run" && dr.mode ? "/" + dr.mode : "",
  open(rest) {
    if (rest && DRILL_MODES[rest]) {
      if (!(dr.view === "run" && dr.mode === rest)) drStart(rest);
    } else if (rest && DRILL_BY_ID[rest]) drStart(null, [rest]);
    else if (dr.view !== "hub") {
      dr.view = "hub";
      renderDrills();
    }
  },
  search(add) {
    add("Drills", "Interview · predict, debug, arrange, estimate", () => {
      dr.view = "hub";
      setMode("drills");
    });
    Object.entries(DRILL_MODES).forEach(([k, M]) => add(M.name, "Drills · " + M.line.split(".")[0], () => drStart(k)));
    add("Interview mode", "Interview · a timed problem", () => interviewStart());
  }
};
window.LR_DRILLS = { DRILLS, rand: rigRand, DRILL_MODES, truth: drTruth, fixed: drFixed, run: drRun, state: dr, start: drStart };
export {
  DAY,
  DRILLS,
  DRILL_BY_ID,
  DRILL_MODES,
  DRILL_PARTS,
  DRILL_TYPES,
  DR_VIEW,
  IV_MIN,
  dr,
  drBusy,
  drCodeHtml,
  drDue,
  drElapsed,
  drFinish,
  drFixed,
  drInstance,
  drKey,
  drNorm,
  drOut,
  drOutCache,
  drRecord,
  drRenderDone,
  drRenderRun,
  drRun,
  drSaved,
  drSeed,
  drShuffle,
  drStart,
  drStats,
  drStop,
  drTimeLeft,
  drTitle,
  drTruth,
  interviewStart,
  isCode,
  isSys,
  ivEnd,
  ivLocked,
  ivPaint,
  ivTimer,
  renderDrills
};
