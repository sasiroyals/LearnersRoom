/* 04-tracer.js: what the pages call to run learners' Python (the runner itself is in the sandboxed frame: 04r-runframe.js,
   src/run/engine.js), the examples, and plain-English help for errors. */
import { pyReady, pyRun, pyStart, pyTrace } from './04r-runframe.js';
export const EXAMPLES = {
  py: [
    {id:'alias', t:'Two names, one list', c:"a = [1, 2]\nb = a\nb.append(3)\nprint(a)\n"},
    {id:'total', t:'Running total', c:"numbers = [4, 1, 5]\ntotal = 0\nfor n in numbers:\n    total = total + n\nprint(total)\n"},
    {id:'filter', t:'Filter', c:"values = [3, 1, 4]\nkept = []\nfor v in values:\n    if v > 2:\n        kept.append(v)\nprint(kept)\n"},
    {id:'func', t:'Function call', c:"def add(x, y):\n    s = x + y\n    return s\n\nresult = add(2, 5)\nprint(result)\n"},
    {id:'copy', t:'Shallow copy', c:"a = [[1, 2], [3]]\nb = a.copy()\nb[0].append(9)\nb.append([7])\nprint(a)\nprint(b)\n"},
    {id:'dict', t:'Counting with a dict', c:"words = ['hi', 'yo', 'hi']\ncounts = {}\nfor w in words:\n    counts[w] = counts.get(w, 0) + 1\nprint(counts)\n"},
    {id:'class', t:'Objects and methods', c:"class Counter:\n    def __init__(self):\n        self.count = 0\n\n    def tick(self):\n        self.count = self.count + 1\n\nc = Counter()\nc.tick()\nc.tick()\nprint(c.count)\n"},
    {id:'input', t:'Using input()', c:"name = input('Name? ')\ntimes = int(input('How many? '))\nfor i in range(times):\n    print('Hi', name)\n", inp:'Sam, 2'}
  ],
  java: [
    {id:'alias', t:'Two variables, one list', c:"import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        List<Integer> a = new ArrayList<>(List.of(1, 2));\n        List<Integer> b = a;\n        b.add(3);\n        System.out.println(a);\n    }\n}\n"},
    {id:'total', t:'Running total', c:"public class Main {\n    public static void main(String[] args) {\n        int[] numbers = {4, 1, 5};\n        int total = 0;\n        for (int n : numbers) {\n            total = total + n;\n        }\n        System.out.println(total);\n    }\n}\n"}
  ]
};
export const pr = { trace:null, i:0, editing:true, sel:{py:null, java:null}, code:{}, busy:false, loaded:null, lib:'problems', watching:false, results:null };

/* Python runs in the sandboxed runner frame (04r-runframe.js, src/run/engine.js), never in this page. */
const PY_LOAD = e=>{ const x = new Error('Could not load the Python runner. ' + (e && e.message || e)); x.cause = e; throw x; };
/* start the runner early (a lesson or exercise that will run Python opened) */
export function loadSkulpt(){ return pyStart().catch(PY_LOAD); }
/* true once the runner is up: the pages say "Running…" instead of "Loading the Python runner…" */
export const pyIsReady = ()=> pyReady();
export function short(s, n=22){ return s.length>n ? s.slice(0,n-1)+'…' : s; }
/* record a program line by line: {steps, src}; each step holds the frames, the objects, the output so far and the line */
export async function tracePy(code, inputs){ await loadSkulpt(); return pyTrace(code, inputs); }
/* Run code once at full speed (no tracing), for checking practice problems.
   Returns {out, error, errorType, line, lines}. A time limit stops endless loops. */
export async function runPy(code){ await loadSkulpt(); return pyRun(code); }

/* Plain-English help for the errors students hit most. Returns text, or '' when there is none.
   `code` is the program that ran, used to spot a function whose body is still `pass`. */
export function unfinishedFns(code){
  const out = [], lines = String(code||'').split('\n');
  for(let i=0;i<lines.length;i++){
    const m = lines[i].match(/^(\s*)def\s+(\w+)\s*\(/); if(!m) continue;
    const ind = m[1].length, body = [];
    for(let j=i+1;j<lines.length;j++){
      const t = lines[j]; if(!t.trim() || /^\s*#/.test(t)) continue;
      if(t.match(/^\s*/)[0].length <= ind) break;
      body.push(t.trim());
    }
    if(body.length && body.every(b=>b==='pass' || /^("""|''')/.test(b))) out.push(m[2]);
  }
  return out;
}
export function explainError(type, msg, code){
  msg = String(msg||''); type = type || (msg.match(/^(\w+):/)||[])[1] || '';
  const none = /NoneType/.test(msg), todo = unfinishedFns(code);
  if(todo.length && (none || /^None$/.test(msg))) return `Your function ${todo[0]}() still has only pass inside, so it gives back None. Replace pass with your own code and finish with a return line.`;
  if(none) return 'A value here is None. That usually means a function finished without a return line, so it gave back None. Check that every path through the function ends with return.';
  if(type==='NameError'){ const n = (msg.match(/name '(\w+)'/)||[])[1]; return `Python does not know the name ${n||'used here'} yet. Check the spelling (capital letters count), and make sure it gets a value on an earlier line.`; }
  if(type==='IndentationError' || /indent/i.test(msg)) return 'The spaces at the start of a line do not line up. Lines inside a def, if, for or while need 4 more spaces than the line that opens the block, and lines in the same block need the same spaces.';
  if(type==='SyntaxError') return 'Python could not read this line. Look for a missing colon at the end of if, for, while or def, a bracket or quote that is never closed, or = where you meant ==.';
  if(type==='ZeroDivisionError') return 'The program divided by zero. Check the number after / or % before dividing, for example with an if.';
  if(type==='IndexError') return 'The program asked for a position that does not exist. A list with n items has positions 0 to n - 1, so check the loop range and empty lists.';
  if(type==='KeyError') return 'That key is not in the dictionary. Check with "if key in d" first, or use d.get(key, default).';
  if(type==='AttributeError') return 'That object has no attribute or method with this name. Check the spelling and what type the value really is.';
  if(type==='RecursionError' || /recursion/i.test(msg)) return 'A function kept calling itself and never stopped. Make sure there is a base case that returns without calling the function again.';
  if(type==='ValueError' && /int\(\)|float\(\)/.test(msg)) return 'int() and float() can only turn text that looks like a number into a number. Check the text you passed in.';
  if(type==='TypeError'){
    if(/positional argument|takes \d|missing \d|argument/.test(msg)) return 'The function was called with a different number of values than its def line accepts. Compare the call with the names in the brackets after def.';
    if(/concatenate|unsupported operand|can only/.test(msg)) return 'Two values of different types were combined, such as text and a number. Convert one first with str(), int() or float().';
    if(/not subscriptable/.test(msg)) return 'Square brackets [ ] only work on lists, strings, tuples and dictionaries. This value is not one of those.';
    if(/not iterable/.test(msg)) return 'A for loop or unpacking needs a list, string, range or similar. This value cannot be looped over.';
    if(/not callable/.test(msg)) return 'Something that is not a function was called with ( ). A name may have been reused for a value.';
  }
  if(type==='MemoryError') return 'The program tried to make more values than the Python in your browser can hold. Use smaller numbers or fewer items, and check that every loop ends.';
  if(type==='TimeLimitError' || /too long|600 steps/.test(msg)) return 'A loop may never end. Check that the loop condition eventually becomes False, for example that a counter changes each time.';
  return '';
}
