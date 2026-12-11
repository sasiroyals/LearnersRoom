/* 26c-1-lists.js: linked-list lessons: building a list, walking it, inserting and deleting, doubly linked and
   circular lists, fast and slow pointers, cycle detection, merging and finding where two lists meet.
   Every picture is drawn from the real pointers the mirror keeps (lxLinked in 26c-0-kit.js). */
import { alDef, alRint, alSortedUniq, pyList } from './21-algo.js';
import { dsRange, jArr } from './26-dsa-code.js';
import { lxLinked, lxOut, lxRingPos, lxScene } from './26c-0-kit.js';

export const LL_PY_NODE = `class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next
`;
export const LL_J_NODE = `    static class Node {
        int val; Node next;
        Node(int val, Node next) { this.val = val; this.next = next; }
    }
`;
export const llBuildPy = (vals, name)=> `${name || 'head'} = None\nfor v in reversed(${pyList(vals)}):\n    ${name || 'head'} = Node(v, ${name || 'head'})`;
export const llOut = a => pyList(a);
/* put a #@tag on the first line of a generated block of code */
export const tagFirst = (code, tag)=>{ const L = code.split('\n'); L[0] += '   #@' + tag; return L.join('\n'); };
export const llVals = (def, max)=> ({k:'vals', label:'Values', type:'ints', def, min:1, max:max || 8, lo:0, hi:99});
export const llRandVals = (lo, hi)=> alRint(lo + Math.floor(Math.random()*(hi - lo + 1)), 1, 99);
/* nodes for the view: ids are positions in the input, so a node keeps its identity however it is relinked */
export const llNodes = (vals, nx)=> vals.map((v, i)=> ({id:i, t:v, nx: nx ? nx[i] : (i + 1 < vals.length ? i + 1 : null)}));

/* ---------------- Singly linked lists: building one ---------------- */
alDef({ id:'ll-build', group:'Linked lists', title:'Build a linked list',
  blurb:'Make a node for each value and hook it onto the end, keeping a tail pointer so you never walk the list.',
  time:'O(n)', space:'O(n)', ops:'Pointer changes', opk:'flip',
  cost:'One new node and one hook per value. Because tail always names the last node, adding to the end never walks the list: O(1) per value, O(n) for all of them.',
  inputs:[llVals('3, 1, 4, 1, 5')],
  rand:()=>({vals: llRandVals(4, 7).join(', ')}),
  src:`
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
  call: I=> `head = build(${pyList(I.vals)})\nout = []\nwhile head is not None:\n    out.append(head.val)\n    head = head.next\nprint(out)`,
  java:`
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
  jcall: I=> `Node head = build(${jArr(I.vals)});`,
  pseudo:`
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
  trace(I, T){
    const v = I.vals, ns = []; let head = null, tail = null, node = null, ch = null;
    const V = (x={})=>{ const ptr = {}; if(head!=null) ptr.head = head; if(tail!=null) ptr.tail = tail; if(node!=null && node!==tail) ptr.node = node;
      const cls = {}; if(node!=null) cls[node] = 'cur';
      return Object.assign({ns:ns.map(n=> Object.assign({}, n)), start:head==null ? (node!=null ? node : null) : head, ptr, cls, ch}, x); };
    const vars = (x={})=> Object.assign({head: head==null ? 'None' : 'node ' + v[head], tail: tail==null ? 'None' : 'node ' + v[tail], 'nodes made':ns.length}, x);
    T.s('init', 'An empty list: there is no first node yet, so head and tail point at nothing.', vars(), V());
    v.forEach((x, i)=>{
      ch = null; node = null;
      T.s('loop', `Next value: ${x}.`, vars({v:x}), V());
      ns.push({id:i, t:x, nx:null, hx:i}); node = i; T.g('aux', ns.length);
      T.s('new', `Make a new node holding ${x}. It sits somewhere in memory on its own; nothing points to it yet.`, vars({v:x}), V());
      T.s('empty', head==null ? 'The list is empty, so this node will be the first one.' : `The list already has ${i} node${i > 1 ? 's' : ''}. Hook the new one after the last.`, vars({v:x}), V());
      if(head==null){ head = i; T.s('first', `head now points at ${x}. Now the list can be found.`, vars({v:x}), V()); }
      else { ns[tail].nx = i; T.op('flip'); ch = [tail, 'n']; T.s('link', `The last node, ${v[tail]}, now points to ${x}. One arrow, no walking: tail told us where the end is.`, vars({v:x}), V()); }
      tail = i; T.s('tail', `tail moves to ${x}, the new last node, ready for the next value.`, vars({v:x}), V());
    });
    node = null; ch = null;
    T.s('ret', `Return head. From it you can reach all ${v.length} nodes by following the arrows.`, vars(), V());
    const out = llOut(v);
    T.s('call', `Walking from head prints <b>${out}</b>.`, vars(), V({cls:{}}));
    return out;
  },
  view(s){ return lxLinked(Object.assign({}, s, {ns:s.ns.map(n=> Object.assign({}, n))}), {key:[['', 'next reference'], ['new', ''], ['cur', 'the node just made']].filter(k=> k[1])}); },
  gen:n=> ({vals: alRint(n, 0, 99)}),
  count:I=> ({flip: I.vals.length - 1, aux: I.vals.length}),
});

/* ---------------- Traversal: walk and search ---------------- */
alDef({ id:'ll-walk', group:'Linked lists', title:'Walk a linked list',
  blurb:'Follow next from the head, one node at a time, until you find the value or fall off the end.',
  time:'O(n)', space:'O(1)', ops:'Node visits', opk:'visit',
  cost:'A list has no index: to reach the k-th node you must pass the k before it. A search visits every node in the worst case, so O(n), and keeps only cur and index, so O(1) extra space.',
  inputs:[llVals('4, 8, 15, 16, 23, 42'), {k:'target', label:'Find', type:'int', def:'16', lo:0, hi:99}],
  rand:()=>{ const v = llRandVals(5, 8); return {vals:v.join(', '), target:String(Math.random() < .75 ? v[Math.floor(Math.random()*v.length)] : 100 - v[0])}; },
  src:`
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

${tagFirst(llBuildPy([4, 8, 15, 16, 23, 42]), 'call')}
print(find(head, 16))`,
  call: I=> `${llBuildPy(I.vals)}\nprint(find(head, ${I.target}))`,
  java:`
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
  jcall: I=> `int[] vals = {${I.vals.join(', ')}}; int target = ${I.target};`,
  pseudo:`
function find(head, target)
    cur ← head, index ← 0                   #@init
    while cur is not nothing                #@loop
        if cur.value = target               #@cmp
            return index                    #@found
        cur ← cur.next, index ← index + 1   #@adv
    return −1                               #@none

print find(build(values), target)           #@call`,
  trace(I, T){
    const v = I.vals, n = v.length, ns = llNodes(v); let cur = 0, idx = 0;
    const V = (x={})=>{ const cls = {}; for(let k = 0; k < Math.min(cur, n); k++) cls[k] = 'seen'; if(cur < n) cls[cur] = x.hit ? 'hit' : 'cur';
      return Object.assign({ns, start:0, ptr:{cur: cur < n ? cur : 'none'}, cls}, x); };
    const vars = ()=> ({cur: cur < n ? 'node ' + v[cur] : 'None', index:idx, target:I.target});
    T.s('call', `The list ${v.join(' → ')} is built. You only hold the head, the node with ${v[0]}.`, {target:I.target}, V({ptr:{}}));
    T.s('init', `Start at the head. You are at position 0.`, vars(), V());
    for(;;){
      T.s('loop', cur < n ? `There is a node here (${v[cur]}), so look at it.` : `You fell off the end: there is no node left.`, vars(), V());
      if(cur >= n) break;
      T.op('visit'); T.op('cmp');
      const hit = v[cur]===I.target;
      T.s('cmp', hit ? `${v[cur]} is the value you want.` : `${v[cur]} is not ${I.target}. Follow the arrow to the next node.`, vars(), V({hit}));
      if(hit){ T.s('found', `Found ${I.target} at position <b>${idx}</b>, after ${idx + 1} visit${idx ? 's' : ''}.`, vars(), V({hit:1})); T.s('call', `print shows <b>${idx}</b>.`, vars(), V({hit:1})); return String(idx); }
      cur++; idx++;
      T.s('adv', cur < n ? `Move to ${v[cur]}, position ${idx}. There is no shortcut: a list only knows its next node.` : `The last node's next is None.`, vars(), V());
    }
    T.s('none', `${I.target} is not in the list. Every one of the ${n} nodes was visited. Return <b>-1</b>.`, vars(), V());
    T.s('call', 'print shows <b>-1</b>.', vars(), V());
    return '-1';
  },
  view(s){ return lxLinked(s, {}); },
  gen:(n, kind)=>{ const vals = alRint(n, 0, 99); return {vals, target: kind==='best' ? vals[0] : kind==='worst' ? 1000 : vals[Math.floor(Math.random()*n)]}; },
  count:I=>{ const p = I.vals.indexOf(I.target), k = p < 0 ? I.vals.length : p + 1; return {visit:k, cmp:k}; },
});

/* ---------------- Insertion and deletion ---------------- */
alDef({ id:'ll-insert', group:'Linked lists', title:'Insert a node into a linked list',
  blurb:'Walk to the node before the gap, then change two arrows. A dummy node in front means inserting at the head needs no special case.',
  time:'O(n) to walk, O(1) to link', space:'O(1)', ops:'Node visits', opk:'visit',
  cost:'Linking the new node changes exactly two arrows whatever the length: O(1). Getting to the right place is what costs: index steps, so O(n) in the worst case. Nothing is shifted, unlike an array.',
  inputs:[llVals('10, 20, 40, 50', 7), {k:'index', label:'At position', type:'int', def:'2', lo:0, hi:7}, {k:'value', label:'Value', type:'int', def:'30', lo:0, hi:99}],
  check:I=> I.index > I.vals.length ? `Position: use 0 to ${I.vals.length} for a list of ${I.vals.length}.` : '',
  rand:()=>{ const v = llRandVals(3, 6); return {vals:v.join(', '), index:String(Math.floor(Math.random()*(v.length + 1))), value:String(1 + Math.floor(Math.random()*99))}; },
  src:`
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

${tagFirst(llBuildPy([10, 20, 40, 50]), 'call')}
head = insert_at(head, 2, 30)
out = []
while head is not None:
    out.append(head.val)
    head = head.next
print(out)`,
  call: I=> `${llBuildPy(I.vals)}\nhead = insert_at(head, ${I.index}, ${I.value})\nout = []\nwhile head is not None:\n    out.append(head.val)\n    head = head.next\nprint(out)`,
  java:`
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
  jcall: I=> `int[] vals = {${I.vals.join(', ')}}; int index = ${I.index}, value = ${I.value};`,
  pseudo:`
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
  trace(I, T){
    const v = I.vals, n = v.length, D = 'd', N = 'x';
    const ns = [{id:D, t:'·', kind:'node', nx:0}, ...llNodes(v)];
    let prev = null, node = null, ch = null, walked = 0;
    const V = (x={})=>{ const ptr = {}; if(prev!=null) ptr.prev = prev; if(node!=null) ptr.node = node;
      const cls = {}; if(prev!=null) cls[prev] = 'cur'; if(node!=null) cls[node] = 'new';
      return Object.assign({ns:ns.filter(z=> prev!=null || z.id!==D).map(z=> Object.assign({}, z)), start: prev==null ? 0 : D, ptr, cls, ch, top:{[D]:'dummy', 0:'head'}}, x); };
    const name = k => k===D ? 'dummy' : k===N ? 'node ' + I.value : 'node ' + v[k];
    const vars = ()=> ({prev: prev==null ? '—' : name(prev), steps:walked, index:I.index, value:I.value});
    T.s('call', `The list is ${v.join(' → ')}. Put ${I.value} at position ${I.index}.`, {index:I.index, value:I.value}, V());
    prev = D; T.s('init', 'Put a dummy node in front of the head. Now every position, even 0, has a node before it.', vars(), V());
    for(let k = 0; k < I.index; k++){
      T.s('walk', `${k} of ${I.index} steps taken.`, vars(), V());
      prev = prev===D ? 0 : prev + 1; walked++; T.op('visit');
      T.s('step', `Step to ${v[prev]}. A list cannot jump to position ${I.index}: you have to walk there.`, vars(), V());
    }
    T.s('walk', `${I.index} step${I.index===1 ? '' : 's'} taken. prev is the node just before the gap${prev===D ? ' (the dummy, because the new node goes first)' : ''}.`, vars(), V());
    const after = prev===D ? 0 : (prev + 1 < n ? prev + 1 : null);
    const slot = (prev===D ? 0 : prev + 1) + .5;
    ns.push({id:N, t:I.value, kind:'node', nx:null, hx:slot}); node = N; T.g('aux', 1);
    T.s('new', `Make the new node ${I.value}. It is not in the list yet.`, vars(), V());
    ns[ns.length - 1].nx = after; T.op('flip'); ch = [N, 'n'];
    T.s('link', after==null ? `Its next is None: it will be the last node.` : `First point the new node at ${v[after]}, so the rest of the list is held before anything is cut.`, vars(), V());
    const pi = ns.findIndex(z=> z.id===prev); ns[pi].nx = N; T.op('flip'); ch = [prev, 'n'];
    T.s('hook', `Now point ${prev===D ? 'the dummy' : v[prev]} at the new node. Two arrows changed; nothing else moved.`, vars(), V());
    ch = null; const out = [...v.slice(0, I.index), I.value, ...v.slice(I.index)];
    T.s('ret', `Return dummy.next, the real head: ${out[0]}.`, vars(), V());
    T.s('call', `print shows <b>${pyList(out)}</b>.`, vars(), V({ptr:{}, cls:{[N]:'new'}}));
    return pyList(out);
  },
  view(s){ return lxLinked(s, {}); },
  gen:(n, kind)=> ({vals: alRint(n, 0, 99), index: kind==='best' ? 0 : n, value:7}),
  count:I=> ({visit:I.index, flip:2, aux:1}),
});

alDef({ id:'ll-delete', group:'Linked lists', title:'Delete a node from a linked list',
  blurb:'Find the node before the one to remove, then make it point past it. The removed node is left with nothing pointing to it.',
  time:'O(n) to find, O(1) to unlink', space:'O(1)', ops:'Node visits', opk:'visit',
  cost:'Unlinking is one arrow: O(1). Finding the node before it is a walk: O(n) in the worst case. In Python and Java the unreachable node is then freed by the garbage collector.',
  inputs:[llVals('5, 9, 2, 7, 3', 7), {k:'target', label:'Delete', type:'int', def:'2', lo:0, hi:99}],
  rand:()=>{ const v = llRandVals(4, 7); return {vals:v.join(', '), target:String(Math.random() < .8 ? v[Math.floor(Math.random()*v.length)] : 100 - v[0])}; },
  src:`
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

${tagFirst(llBuildPy([5, 9, 2, 7, 3]), 'call')}
head = delete_value(head, 2)
out = []
while head is not None:
    out.append(head.val)
    head = head.next
print(out)`,
  call: I=> `${llBuildPy(I.vals)}\nhead = delete_value(head, ${I.target})\nout = []\nwhile head is not None:\n    out.append(head.val)\n    head = head.next\nprint(out)`,
  java:`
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
  jcall: I=> `int[] vals = {${I.vals.join(', ')}}; int target = ${I.target};`,
  pseudo:`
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
  trace(I, T){
    const v = I.vals, n = v.length, D = 'd';
    const ns = [{id:D, t:'·', nx:0}, ...llNodes(v).map(z=> Object.assign(z, {hx:z.id + 1}))];
    let prev = null, ch = null, gone = null;
    const V = (x={})=>{ const ptr = {}; if(prev!=null) ptr.prev = prev; const cls = {}; if(prev!=null) cls[prev] = 'cur';
      const nx = prev==null ? null : ns.find(z=> z.id===prev).nx; if(x.look && nx!=null) cls[nx] = x.hit ? 'val' : 'seen'; if(gone!=null) cls[gone] = 'gone';
      return Object.assign({ns:ns.filter(z=> prev!=null || z.id!==D).map(z=> Object.assign({}, z)), start: prev==null ? 0 : D, ptr, cls, ch, top:{[D]:'dummy', 0:'head'}}, x); };
    const name = k => k===D ? 'dummy' : 'node ' + v[k];
    const vars = ()=> ({prev: prev==null ? '—' : name(prev), target:I.target});
    T.s('call', `The list is ${v.join(' → ')}. Remove the first ${I.target}.`, {target:I.target}, V());
    prev = D; T.s('init', 'Put a dummy node in front of the head, so even the first node has a node before it.', vars(), V());
    for(;;){
      const nx = ns.find(z=> z.id===prev).nx;
      T.s('loop', nx==null ? 'There is no node after prev: you reached the end.' : `Look one node ahead, at ${v[nx]}.`, vars(), V({look:1}));
      if(nx==null) break;
      T.op('visit'); T.op('cmp'); const hit = v[nx]===I.target;
      T.s('cmp', hit ? `${v[nx]} is the one to remove. Stop here, while you still hold the node before it.` : `${v[nx]} is not ${I.target}. Keep walking.`, vars(), V({look:1, hit}));
      if(hit){
        const p = ns.find(z=> z.id===prev); p.nx = ns.find(z=> z.id===nx).nx; T.op('flip'); ch = [prev, 'n']; gone = nx;
        T.s('unlink', `Point ${prev===D ? 'the dummy' : v[prev]} straight past ${v[nx]}${p.nx==null ? ' to None' : ' to ' + v[p.nx]}. Nothing points at ${v[nx]} any more, so it drops out of the list.`, vars(), V());
        ch = null; const out = [...v.slice(0, nx), ...v.slice(nx + 1)];
        T.s('ret', `Return dummy.next, the real head${out.length ? ': ' + out[0] : ' (None: the list is now empty)'}.`, vars(), V());
        T.s('call', `print shows <b>${pyList(out)}</b>.`, vars(), V({ptr:{}}));
        return pyList(out);
      }
      prev = nx; T.s('step', `Move prev to ${v[nx]}.`, vars(), V());
    }
    T.s('miss', `${I.target} is not in the list, so nothing changes.`, vars(), V());
    T.s('call', `print shows <b>${pyList(v)}</b>.`, vars(), V({ptr:{}}));
    return pyList(v);
  },
  view(s){ return lxLinked(s, {}); },
  gen:(n, kind)=>{ const vals = alRint(n, 0, 99); return {vals, target: kind==='best' ? vals[0] : kind==='worst' ? 1000 : vals[Math.floor(Math.random()*n)]}; },
  count:I=>{ const p = I.vals.indexOf(I.target); return p < 0 ? {visit:I.vals.length, cmp:I.vals.length} : {visit:p + 1, cmp:p + 1, flip:1}; },
});

/* ---------------- Doubly linked lists: move to front ---------------- */
alDef({ id:'dll-front', group:'Linked lists', title:'Doubly linked list: move a node to the front',
  blurb:'Each node knows the one before it too, so a node you already hold can be cut out and moved in a fixed number of steps.',
  time:'O(1) per move', space:'O(n)', ops:'Pointer changes', opk:'flip',
  cost:'Adding at the end changes 4 references and moving a held node to the front changes 6, however long the list is: O(1). A singly linked list would have to walk to find the node before it, O(n). The price is one extra reference per node.',
  inputs:[llVals('4, 8, 15, 16, 23', 7), {k:'target', label:'Move to front', type:'int', def:'15', lo:0, hi:99}],
  check:I=> new Set(I.vals).size!==I.vals.length ? 'Values: use different numbers, so each one names one node.' : !I.vals.includes(I.target) ? 'Move to front: pick one of the values.' : '',
  rand:()=>{ const s = new Set(); const n = 4 + Math.floor(Math.random()*4); while(s.size < n) s.add(1 + Math.floor(Math.random()*60)); const v = [...s]; return {vals:v.join(', '), target:String(v[1 + Math.floor(Math.random()*(v.length - 1))])}; },
  src:`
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
  call: I=> `head = Node(0)\ntail = Node(0)\nhead.next = tail\ntail.prev = head\nwhere = {}\nfor v in ${pyList(I.vals)}:\n    where[v] = Node(v)\n    add_last(tail, where[v])\nmove_to_front(head, where[${I.target}])\nprint(walk(head, tail))`,
  java:`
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
  jcall: I=> `int[] vals = {${I.vals.join(', ')}}; int target = ${I.target};`,
  pseudo:`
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
  trace(I, T){
    const v = I.vals, H = 'h', Tl = 't';
    const ns = [{id:H, t:'head', kind:'box', w:76, nx:Tl, pv:null}, {id:Tl, t:'tail', kind:'box', w:76, nx:null, pv:H}];
    const g = id => ns.find(z=> z.id===id);
    let ch = null, cur = null;
    const V = (x={})=>{ const cls = {}; if(cur!=null) cls[cur] = 'cur';
      return Object.assign({ns:ns.map(z=> Object.assign({}, z)), start:H, ptr: cur!=null ? {node:cur} : {}, cls, ch}, x); };
    const nm = id => id==null ? 'None' : id===H ? 'head' : id===Tl ? 'tail' : String(g(id).t);
    const vars = ()=> cur==null ? {} : {node:nm(cur), 'node.prev':nm(g(cur).pv), 'node.next':nm(g(cur).nx)};
    T.s('call', 'Two guard nodes, head and tail, hold the ends. They are never removed, so every real node always has a node on both sides.', {}, V());
    const set = (id, f, to, tag, say)=>{ g(id)[f] = to; T.op('flip'); ch = [id, f==='nx' ? 'n' : 'p']; T.s(tag, say, vars(), V()); };
    v.forEach((x, i)=>{
      ns.splice(ns.length - 1, 0, {id:i, t:x, kind:'box', nx:null, pv:null, hx:i + 1}); cur = i; ch = null; T.g('aux', i + 1);
      const last = g(Tl).pv;
      set(i, 'pv', last, 'a1', `New node ${x}: its prev points at the current last node, ${nm(last)}.`);
      set(i, 'nx', Tl, 'a2', `Its next points at the tail guard.`);
      set(last, 'nx', i, 'a3', `${nm(last)} now points forward to ${x}. ${x} is in the list going forward.`);
      set(Tl, 'pv', i, 'a4', `The tail guard points back to ${x}. Now both directions agree. Four arrows, no walking.`);
    });
    cur = v.indexOf(I.target); ch = null;
    const P = g(cur).pv, N = g(cur).nx;
    set(P, 'nx', N, 'u1', `Move ${I.target} to the front. You already hold it (a dictionary of nodes gave it to you). First, ${nm(P)} skips over it to ${nm(N)}.`);
    set(N, 'pv', P, 'u2', `${nm(N)} points back past it to ${nm(P)}. ${I.target} is now out of the list, but still knows its old neighbours.`);
    const F = g(H).nx;
    set(cur, 'nx', F, 'f1', `${I.target} points forward to the current first node, ${nm(F)}.`);
    set(cur, 'pv', H, 'f2', `${I.target} points back to the head guard.`);
    set(F, 'pv', cur, 'f3', `${nm(F)} points back to ${I.target}.`);
    set(H, 'nx', cur, 'f4', `The head guard points to ${I.target}. It is first now. Six arrows changed, and nothing was searched.`);
    ch = null; cur = null;
    const fw = [I.target, ...v.filter(x=> x!==I.target)], bw = [...fw].reverse();
    T.s('fw', `Follow next from head: ${fw.join(', ')}.`, {}, V({lcls:{}}));
    T.s('bw', `Follow prev from tail: ${bw.join(', ')}. The same nodes, in the opposite order, so every pair of arrows is consistent.`, {}, V());
    const out = `(${pyList(fw)}, ${pyList(bw)})`;
    T.s('call', `print shows <b>${out}</b>.`, {}, V());
    return out;
  },
  view(s){ return lxLinked(s, {dll:1, gap:110, none:false, key:[['', 'next'], ['p', 'prev']]}); },
  gen:n=>{ const vals = dsRange(n).map(i=> i + 1); return {vals, target: vals[Math.floor(n/2)]}; },
  count:I=> ({flip: 4*I.vals.length + 6, aux: I.vals.length}),
});

/* ---------------- Circular linked lists: who is left standing ---------------- */
alDef({ id:'circle-list', group:'Linked lists', title:'Circular linked list: counting out',
  blurb:'The last node points back to the first, so walking never ends. Count k places round the circle and remove that node until one is left.',
  time:'O(n·k)', space:'O(n)', ops:'Steps round the circle', opk:'visit',
  cost:'Each of the n − 1 removals walks k − 1 steps and then unlinks in O(1): (n − 1)(k − 1) steps in all, O(n·k). An array would also have to shift everyone after the removed person, adding O(n) per removal.',
  inputs:[{k:'n', label:'People', type:'int', def:'7', lo:2, hi:10}, {k:'k', label:'Count', type:'int', def:'3', lo:1, hi:6}],
  rand:()=>({n:String(5 + Math.floor(Math.random()*5)), k:String(2 + Math.floor(Math.random()*3))}),
  src:`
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
  call: I=> `print(last_standing(${I.n}, ${I.k}))`,
  java:`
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
  jcall: I=> `System.out.println(lastStanding(${I.n}, ${I.k}));`,
  pseudo:`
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
  trace(I, T){
    const n = I.n, k = I.k, nx = dsRange(n).map(i=> i + 1 < n ? i + 1 : null), alive = dsRange(n).map(()=> true), out = [];
    let prev = null, cur = null, closed = false, made = 0, ch = null, outFresh = false;
    const V = (x={})=>{ const cls = {}, ptr = {};
      dsRange(n).forEach(i=>{ if(!alive[i]) cls[i] = 'gone'; });
      if(cur!=null && alive[cur]) cls[cur] = x.pick ? 'val' : 'cur'; if(cur!=null) (ptr[cur] = ptr[cur] || []).push('cur'); if(prev!=null && prev!==cur) (ptr[prev] = ptr[prev] || []).push('prev');
      return Object.assign({n, made, nx:[...nx], alive:[...alive], cls, ptr, closed, ch, out:[...out], outFresh}, x); };
    const vars = ()=> ({cur: cur==null ? '—' : cur + 1, prev: prev==null ? '—' : prev + 1, out:pyList(out)});
    made = 1; T.g('aux', 1);
    T.s('call', `${n} people stand in a circle. Starting from person 1, count ${k}; the person you land on leaves. Who is left?`, {}, V());
    T.s('init', 'Make the first node, person 1.', vars(), V());
    for(let v = 2; v <= n; v++){ made = v; T.g('aux', v); ch = [v - 2]; T.s('build', `Add person ${v} after the tail.`, vars(), V()); }
    nx[n - 1] = 0; closed = true; ch = [n - 1]; T.op('flip');
    T.s('close', `The last node points back to the first. There is no end any more: it is a circle.`, vars(), V());
    ch = null; prev = n - 1; cur = 0;
    for(;;){
      outFresh = false;
      const lone = nx[cur]===cur;
      T.s('loop', lone ? `Person ${cur + 1} points to themselves: only one is left.` : `${alive.filter(Boolean).length} people remain. Count ${k} from person ${cur + 1}.`, vars(), V());
      if(lone) break;
      for(let s = 0; s < k - 1; s++){
        T.s('count', `Count ${s + 1} is person ${cur + 1}.`, vars(), V());
        prev = cur; cur = nx[cur]; T.op('visit');
        T.s('step', `Step round to person ${cur + 1}.`, vars(), V());
      }
      if(k===1) T.s('count', `Counting 1 lands on the current person.`, vars(), V());
      out.push(cur + 1); outFresh = true;
      T.s('out', `Count ${k} lands on person <b>${cur + 1}</b>. They leave.`, vars(), V({pick:1}));
      nx[prev] = nx[cur]; alive[cur] = false; T.op('flip'); ch = [prev];
      const gone = cur; cur = nx[prev];
      T.s('unlink', `Person ${prev + 1} now points past ${gone + 1} to ${cur + 1}. The circle closes up with one arrow; nobody has to shuffle along.`, vars(), V());
      ch = null;
    }
    const res = `(${pyList(out)}, ${cur + 1})`;
    T.s('ret', `Person <b>${cur + 1}</b> is the last one standing.`, vars(), V({win:cur}));
    T.s('call', `print shows <b>${res}</b>.`, vars(), V({win:cur}));
    return res;
  },
  view(s){
    /* the circle: alive people on a ring in their original places, an arrow from each to the one their next names */
    const n = s.n, P = lxRingPos(n, Math.max(118, n*20)), nodes = [], links = [];
    for(let i = 0; i < s.made; i++){ const [x, y] = P.at(i); nodes.push({id:i, k:'p' + i, x, y, t:i + 1, w:58, kind:'node', cls:(s.win===i ? 'hit ' : '') + (s.cls[i] || ''), flags:s.ptr[i] || []}); }
    for(let i = 0; i < s.made; i++){ if(!s.alive[i] || s.nx[i]==null || s.nx[i] >= s.made) continue; const j = s.nx[i]; if(j===i) continue;
      const steps = (j - i + n) % n; links.push({a:i, b:j, bend: steps > 1 ? 30 + steps*6 : 14, cls: s.ch && s.ch[0]===i ? 'new' : ''}); }
    const under = s.closed ? '' : `<text class="lx-cen2" x="${P.cx}" y="${P.cy}">not a circle yet</text>`;
    return `<div class="lx-wrap">${lxScene(nodes, links, {w:P.W, h:P.H, label:`Circle of ${s.made} people`, under, scale:.8})}${lxOut('left the circle, in order:', s.out, {fresh:s.outFresh})}</div>`;
  },
  gen:n=> ({n, k:3}),
  count:I=>{ const n = I.n, k = I.k; return {aux:n, flip:n, visit:(n - 1)*(k - 1)}; },
});

/* ---------------- Fast and slow pointers: the middle ---------------- */
alDef({ id:'ll-middle', group:'Linked lists', title:'Fast and slow pointers: find the middle',
  blurb:'Two pointers start together. The fast one jumps two nodes for every one the slow one takes, so when fast reaches the end, slow is halfway.',
  time:'O(n)', space:'O(1)', ops:'Pointer moves', opk:'visit',
  cost:'fast covers the list once, n/2 jumps of two, and slow makes n/2 single steps: O(n) moves in total and one pass. Counting the length first and then walking half way also works, but needs two passes.',
  inputs:[llVals('1, 2, 3, 4, 5, 6, 7', 9)],
  rand:()=>({vals: llRandVals(4, 9).join(', ')}),
  src:`
${LL_PY_NODE}
def middle(head):
    slow = head                    #@init
    fast = head
    while fast is not None and fast.next is not None:   #@loop
        slow = slow.next           #@slow
        fast = fast.next.next      #@fast
    return slow.val                #@ret

${tagFirst(llBuildPy([1, 2, 3, 4, 5, 6, 7]), 'call')}
print(middle(head))`,
  call: I=> `${llBuildPy(I.vals)}\nprint(middle(head))`,
  java:`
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
  jcall: I=> `int[] vals = {${I.vals.join(', ')}};`,
  pseudo:`
function middle(head)
    slow ← head, fast ← head                #@init
    while fast and fast.next are nodes      #@loop
        slow ← slow.next                    #@slow
        fast ← fast.next.next               #@fast
    return slow.value                       #@ret

print middle(build(values))                 #@call`,
  trace(I, T){
    const v = I.vals, n = v.length, ns = llNodes(v); let slow = null, fast = null;
    const V = (x={})=>{ const cls = {}, ptr = {}; if(slow!=null) ptr.slow = slow; if(fast!=null) ptr.fast = fast >= n ? 'none' : fast;
      if(slow!=null) cls[slow] = x.done ? 'hit' : 'cur'; if(fast!=null && fast < n && fast!==slow) cls[fast] = 'val';
      return Object.assign({ns, start:0, ptr, cls}, x); };
    const nm = k => k==null ? '—' : k >= n ? 'None' : 'node ' + v[k];
    const vars = ()=> ({slow:nm(slow), fast:nm(fast)});
    T.s('call', `A list of ${n} nodes. You don't know its length; find the middle in one pass.`, {}, V());
    slow = 0; fast = 0; T.s('init', 'Both pointers start at the head.', vars(), V());
    for(;;){
      const go = fast < n && fast + 1 < n;
      T.s('loop', go ? `fast can still jump two nodes (${v[fast]} → ${v[fast + 1]} → …), so both move.` : fast >= n ? 'fast has run off the end.' : `fast is on the last node, ${v[fast]}: it cannot jump two.`, vars(), V());
      if(!go) break;
      slow++; T.op('visit'); T.s('slow', `slow takes one step, to ${v[slow]}.`, vars(), V());
      fast += 2; T.op('visit', 2); T.s('fast', fast < n ? `fast takes two steps, to ${v[fast]}. It is always twice as far from the head as slow.` : 'fast takes two steps and leaves the list.', vars(), V());
    }
    T.s('ret', `fast is at the end, so slow is halfway: the middle value is <b>${v[slow]}</b>${n % 2 ? '' : ' (with an even count, the second of the two middle nodes)'}.`, vars(), V({done:1}));
    T.s('call', `print shows <b>${v[slow]}</b>.`, vars(), V({done:1}));
    return String(v[slow]);
  },
  view(s){ return lxLinked(s, {}); },
  gen:n=> ({vals: alRint(n, 0, 99)}),
  count:I=>{ const h = Math.floor(I.vals.length/2); return {visit:3*h}; },
});

/* ---------------- Cycle detection: a set of seen nodes, then Floyd ---------------- */
export const CYC_PY_BUILD = (vals, pos)=> `nodes = [Node(v) for v in ${pyList(vals)}]\nfor i in range(len(nodes) - 1):\n    nodes[i].next = nodes[i + 1]\nif ${pos} >= 0:\n    nodes[-1].next = nodes[${pos}]`;
export const CYC_J_BUILD = `        Node[] nodes = new Node[vals.length];
        for (int i = 0; i < vals.length; i++) nodes[i] = new Node(vals[i], null);
        for (int i = 0; i + 1 < vals.length; i++) nodes[i].next = nodes[i + 1];
        if (pos >= 0) nodes[vals.length - 1].next = nodes[pos];`;
export const cycInputs = [llVals('3, 8, 5, 9, 1, 6, 2', 9), {k:'pos', label:'Last node points back to position (−1 for none)', type:'int', def:'2', lo:-1, hi:8}];
export const cycCheck = I=> I.pos >= I.vals.length ? `Position: use −1 (no loop) or 0 to ${I.vals.length - 1}.` : '';
export const cycRand = ()=>{ const v = llRandVals(5, 9); return {vals:v.join(', '), pos:String(Math.random() < .25 ? -1 : Math.floor(Math.random()*v.length))}; };
export const cycNs = I=> llNodes(I.vals).map((z, i)=> i===I.vals.length - 1 && I.pos >= 0 ? Object.assign(z, {nx:I.pos}) : z);

alDef({ id:'cycle-set', group:'Linked lists', title:'Find a loop by remembering every node',
  blurb:'Walk the list and keep every node you pass in a set. Meeting a node already in the set means the list loops back.',
  time:'O(n)', space:'O(n)', ops:'Node visits', opk:'visit',
  cost:'Each node is visited and stored once: O(n) time. The set grows to hold every node: O(n) extra memory, which is the cost Floyd\'s method removes.',
  inputs:cycInputs, check:cycCheck, rand:cycRand,
  src:`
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

${tagFirst(CYC_PY_BUILD([3, 8, 5, 9, 1, 6, 2], 2), 'call')}
print(cycle_start(nodes[0]))`,
  call: I=> `${CYC_PY_BUILD(I.vals, I.pos)}\nprint(cycle_start(nodes[0]))`,
  java:`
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
  jcall: I=> `int[] vals = {${I.vals.join(', ')}}; int pos = ${I.pos};`,
  pseudo:`
function cycle_start(head)
    seen ← empty set, cur ← head            #@init
    while cur is not nothing                #@loop
        if cur is in seen                   #@look
            return cur.value                #@entry
        add cur to seen                     #@add
        cur ← cur.next                      #@adv
    return −1                               #@none

print cycle_start(build(values, pos))       #@call`,
  trace(I, T){
    const v = I.vals, n = v.length, ns = cycNs(I), seen = []; let cur = null;
    const V = (x={})=>{ const cls = {}; seen.forEach(k=> cls[k] = 'seen'); if(cur!=null && cur < n) cls[cur] = x.hit ? 'hit' : 'cur';
      return Object.assign({ns, start:0, ptr: cur==null ? {} : {cur: cur < n ? cur : 'none'}, cls, seen:[...seen], v}, x); };
    const vars = ()=> ({cur: cur==null ? '—' : cur < n ? 'node ' + v[cur] : 'None', 'set size':seen.length});
    T.s('call', I.pos < 0 ? 'A list. Does it end, or loop back on itself?' : 'A list. Does it end, or loop back on itself? (It does here, but the code cannot see the picture.)', {}, V());
    cur = 0; T.s('init', 'Start at the head with an empty set.', vars(), V());
    for(;;){
      T.s('loop', cur < n ? `At node ${v[cur]}.` : 'Reached None: the list ends.', vars(), V());
      if(cur >= n) break;
      T.op('visit'); T.op('look'); const hit = seen.includes(cur);
      T.s('look', hit ? `This node is already in the set. You have been here before, so the list loops.` : `Not in the set: a new node.`, vars(), V({hit}));
      if(hit){ T.s('entry', `The first node met twice is where the loop starts: <b>${v[cur]}</b>.`, vars(), V({hit:1})); T.s('call', `print shows <b>${v[cur]}</b>.`, vars(), V({hit:1})); return String(v[cur]); }
      seen.push(cur); T.op('put'); T.g('aux', seen.length);
      T.s('add', `Remember node ${v[cur]}. The set now holds ${seen.length} node${seen.length > 1 ? 's' : ''}: memory grows with every step.`, vars(), V());
      cur = ns[cur].nx==null ? n : ns[cur].nx;
      T.s('adv', cur < n ? `Follow next to ${v[cur]}.` : 'Follow next: None.', vars(), V());
    }
    T.s('none', 'No node repeated: there is no loop. Return <b>-1</b>.', vars(), V());
    T.s('call', 'print shows <b>-1</b>.', vars(), V());
    return '-1';
  },
  view(s){ return lxLinked(s, {extra: lxOut('set of seen nodes:', s.seen.map(k=> s.v[k]), {fresh:1})}); },
  gen:(n, kind)=> ({vals: dsRange(n), pos: kind==='best' ? -1 : 0}),
  count:I=>{ const n = I.vals.length, k = I.pos < 0 ? n : n + 1; return {visit:k, look:k, put:n, aux:n}; },
});

alDef({ id:'floyd-cycle', group:'Linked lists', title:"Floyd's cycle detection",
  blurb:'A slow pointer and a fast one race round the list. If there is a loop the fast one laps the slow one; a second walk finds where the loop starts.',
  time:'O(n)', space:'O(1)', ops:'Pointer moves', opk:'visit',
  cost:'Once both are inside the loop, fast gains one node per round, so they meet before slow finishes one lap: O(n) moves. Only two pointers are kept: O(1) memory, against the O(n) set of the first method.',
  inputs:cycInputs, check:cycCheck, rand:cycRand,
  src:`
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

${tagFirst(CYC_PY_BUILD([3, 8, 5, 9, 1, 6, 2], 2), 'call')}
print(cycle_start(nodes[0]))`,
  call: I=> `${CYC_PY_BUILD(I.vals, I.pos)}\nprint(cycle_start(nodes[0]))`,
  java:`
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
  jcall: I=> `int[] vals = {${I.vals.join(', ')}}; int pos = ${I.pos};`,
  pseudo:`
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
  trace(I, T){
    const v = I.vals, n = v.length, ns = cycNs(I); let slow = null, fast = null, phase = 1;
    const nx = k => k==null || k >= n ? n : ns[k].nx==null ? n : ns[k].nx;
    const V = (x={})=>{ const cls = {}, ptr = {}; if(slow!=null) ptr.slow = slow >= n ? 'none' : slow; if(fast!=null) ptr.fast = fast >= n ? 'none' : fast;
      if(fast!=null && fast < n) cls[fast] = 'val'; if(slow!=null && slow < n) cls[slow] = x.hit ? 'hit' : 'cur';
      return Object.assign({ns, start:0, ptr, cls}, x); };
    const nm = k => k==null ? '—' : k >= n ? 'None' : 'node ' + v[k];
    const vars = ()=> ({slow:nm(slow), fast:nm(fast)});
    T.s('call', 'Does the list end, or loop back? Find out with two pointers and no extra memory.', {}, V());
    slow = 0; fast = 0; T.s('init', 'Both start at the head.', vars(), V());
    for(;;){
      const go = fast < n && nx(fast) < n;
      T.s('loop', go ? 'fast can jump two more nodes.' : 'fast reached the end of the list.', vars(), V());
      if(!go) break;
      slow = nx(slow); T.op('visit'); T.s('slow', `slow steps to ${v[slow]}.`, vars(), V());
      fast = nx(nx(fast)); T.op('visit', 2); T.s('fast', fast < n ? `fast jumps two, to ${v[fast]}.` : 'fast jumps two and falls off the end.', vars(), V());
      const meet = slow===fast;
      T.s('meet', meet ? `They are on the same node, ${v[slow]}. A runner can only lap another on a loop, so there is one.` : 'Not on the same node yet.', vars(), V({hit:meet}));
      if(meet){
        slow = 0; phase = 2; T.s('reset', 'Put slow back at the head and leave fast where they met. Now both move one step at a time.', vars(), V());
        for(;;){
          const same = slow===fast;
          T.s('walk', same ? `They meet at ${v[slow]}.` : `${v[slow]} and ${v[fast]}: not the same node yet.`, vars(), V({hit:same}));
          if(same) break;
          slow = nx(slow); fast = nx(fast); T.op('visit', 2);
          T.s('both', `Both take one step: slow to ${v[slow]}, fast to ${v[fast]}.`, vars(), V());
        }
        T.s('entry', `The head and the meeting point are the same distance from the loop's start, so they meet exactly there: <b>${v[slow]}</b>.`, vars(), V({hit:1}));
        T.s('call', `print shows <b>${v[slow]}</b>.`, vars(), V({hit:1}));
        return String(v[slow]);
      }
    }
    T.s('none', 'fast found the end, so there is no loop. Return <b>-1</b>.', vars(), V());
    T.s('call', 'print shows <b>-1</b>.', vars(), V());
    return '-1';
  },
  view(s){ return lxLinked(s, {}); },
  gen:(n, kind)=> ({vals: dsRange(n), pos: kind==='best' ? -1 : 0}),
  maxN:10000,
  count:I=>{
    const n = I.vals.length, nx = k => k >= n ? n : k + 1 < n ? k + 1 : I.pos >= 0 ? I.pos : n;
    let s = 0, f = 0, c = 0;
    while(f < n && nx(f) < n){ s = nx(s); f = nx(nx(f)); c += 3; if(s===f){ s = 0; while(s!==f){ s = nx(s); f = nx(f); c += 2; } return {visit:c}; } }
    return c ? {visit:c} : {};
  },
});

/* ---------------- Merging two sorted lists ---------------- */
alDef({ id:'merge-lists', group:'Linked lists', title:'Merge two sorted linked lists',
  blurb:'Keep a tail on the merged list and repeatedly hook on the smaller front node. No node is copied; only arrows change.',
  time:'O(n + m)', space:'O(1)', ops:'Comparisons', opk:'cmp',
  cost:'Every comparison hooks one node, so there are at most n + m − 1 comparisons: O(n + m). Nodes are reused, so the extra memory is one dummy node and a few references: O(1).',
  inputs:[{k:'a', label:'List A (sorted)', type:'ints', def:'1, 4, 6, 9', min:0, max:6, lo:0, hi:99, sorted:1}, {k:'b', label:'List B (sorted)', type:'ints', def:'2, 3, 7', min:0, max:6, lo:0, hi:99, sorted:1}],
  rand:()=>({a: alSortedUniq(2 + Math.floor(Math.random()*4), 1, 60).join(', '), b: alSortedUniq(2 + Math.floor(Math.random()*4), 1, 60).join(', ')}),
  src:`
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

${tagFirst(llBuildPy([1, 4, 6, 9], 'a'), 'call')}
${llBuildPy([2, 3, 7], 'b')}
node = merge(a, b)
out = []
while node is not None:
    out.append(node.val)
    node = node.next
print(out)`,
  call: I=> `${llBuildPy(I.a, 'a')}\n${llBuildPy(I.b, 'b')}\nnode = merge(a, b)\nout = []\nwhile node is not None:\n    out.append(node.val)\n    node = node.next\nprint(out)`,
  java:`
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
  jcall: I=> `int[] va = {${I.a.join(', ')}}, vb = {${I.b.join(', ')}};`,
  pseudo:`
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
  trace(I, T){
    /* nodes: 'a0'.. and 'b0'..; next pointers are kept for real, the picture places A on top, B below and the merged
       chain in the middle row, in the order dummy.next reaches it */
    const A = I.a, B = I.b, nx = {}, val = {};
    A.forEach((x, i)=>{ val['a' + i] = x; nx['a' + i] = i + 1 < A.length ? 'a' + (i + 1) : null; });
    B.forEach((x, i)=>{ val['b' + i] = x; nx['b' + i] = i + 1 < B.length ? 'b' + (i + 1) : null; });
    nx.d = null; val.d = '·';
    let a = A.length ? 'a0' : null, b = B.length ? 'b0' : null, tail = null, ch = null, look = null;
    const V = (x={})=> Object.assign({A:A.length, B:B.length, val:Object.assign({}, val), nx:Object.assign({}, nx), a, b, tail, ch, look}, x);
    const nm = k => k==null ? 'None' : k==='d' ? 'dummy' : 'node ' + val[k];
    const vars = ()=> ({a:nm(a), b:nm(b), tail: tail==null ? '—' : nm(tail)});
    T.s('call', `Two sorted lists: A = ${A.join(' → ') || 'empty'}, B = ${B.join(' → ') || 'empty'}. Join them into one sorted list.`, {}, V());
    tail = 'd'; T.s('init', 'Start the merged list with a dummy node, and a tail pointer on it.', vars(), V());
    for(;;){
      const go = a!=null && b!=null;
      T.s('loop', go ? `Both lists still have nodes. Compare their fronts: ${val[a]} and ${val[b]}.` : `${a==null ? 'A' : 'B'} is used up.`, vars(), V());
      if(!go) break;
      T.op('cmp'); const takeA = val[a] <= val[b]; look = takeA ? a : b;
      T.s('cmp', takeA ? `${val[a]} ≤ ${val[b]}, so A's front comes first.` : `${val[b]} < ${val[a]}, so B's front comes first.`, vars(), V());
      if(takeA){ nx[tail] = a; T.op('flip'); ch = tail; a = nx[a]; T.s('takea', `Hook ${val[nx[tail]]} onto the merged list, and move A's front on to ${a==null ? 'None' : val[a]}.`, vars(), V()); }
      else { nx[tail] = b; T.op('flip'); ch = tail; b = nx[b]; T.s('takeb', `Hook ${val[nx[tail]]} onto the merged list, and move B's front on to ${b==null ? 'None' : val[b]}.`, vars(), V()); }
      tail = nx[tail]; ch = null; look = null; T.s('tail', `tail moves to ${val[tail]}, the end of the merged list.`, vars(), V());
    }
    const rest = a!=null ? a : b; nx[tail] = rest; T.op('flip'); ch = tail;
    T.s('rest', rest==null ? 'Both lists are used up.' : `Whatever is left is already sorted, so hook it all on with one arrow, starting at ${val[rest]}.`, vars(), V());
    ch = null; const out = [...A, ...B].sort((x, y)=> x - y);
    T.s('ret', 'Return dummy.next: the merged list, built without copying a single node.', vars(), V({done:1}));
    T.s('call', `print shows <b>${pyList(out)}</b>.`, vars(), V({done:1}));
    return pyList(out);
  },
  view(s){
    /* merged chain in order from the dummy; A's remaining nodes in the top row, B's in the bottom row */
    const gap = 96, nodes = [], links = [], chain = [], inChain = {};
    for(let c = 'd'; c!=null && !inChain[c]; c = s.nx[c]){ inChain[c] = 1; chain.push(c); }
    const ptr = {}; const add = (p, k)=>{ if(k!=null) (ptr[k] = ptr[k] || []).push(p); };
    add('a', s.a); add('b', s.b); add('tail', s.tail);
    const place = {};
    chain.forEach((k, i)=> place[k] = [52 + i*gap, 170]);
    let ia = 0, ib = 0;
    for(let i = 0; i < s.A; i++){ const k = 'a' + i; if(!place[k]) place[k] = [52 + (chain.length - 1 + (++ia))*gap - gap*.5, 52]; }
    for(let i = 0; i < s.B; i++){ const k = 'b' + i; if(!place[k]) place[k] = [52 + (chain.length - 1 + (++ib))*gap - gap*.5, 300]; }
    Object.keys(place).forEach(k=>{ if(k!=='d' && !(k in s.val)) return;
      nodes.push({id:k, k:'m' + k, x:place[k][0], y:place[k][1], t:s.val[k], cls:(k===s.look ? 'cur ' : '') + (k==='d' ? 'dim' : k[0]==='a' ? '' : 'val') + (s.done && inChain[k] && k!=='d' ? ' hit' : ''), flags:ptr[k] || [], top: k==='d' ? 'dummy' : ''}); });
    Object.keys(place).forEach(k=>{ const t = s.nx[k]; if(t==null || !place[t]) return; links.push({a:k, b:t, cls:(s.ch===k ? 'new ' : '') + (inChain[k] && inChain[t] ? 'good' : '')}); });
    const W = 52 + (chain.length - 1 + Math.max(ia, ib, 1))*gap + 50;
    return lxScene(nodes, links, {w:Math.max(W, 300), h:380, label:'Two lists being merged', key:[['', 'A (top) and B (bottom), not merged yet'], ['good', 'the merged list (middle)']]});
  },
  gen:n=>{ const a = dsRange(Math.ceil(n/2)).map(i=> 2*i), b = dsRange(Math.floor(n/2)).map(i=> 2*i + 1); return {a, b, vals: [...a, ...b]}; },
  count:I=>{ let i = 0, j = 0, c = 0; while(i < I.a.length && j < I.b.length){ c++; if(I.a[i] <= I.b[j]) i++; else j++; } return c ? {cmp:c, flip:c + 1} : {flip:1}; },
});

/* ---------------- Where two lists meet ---------------- */
alDef({ id:'ll-intersect', group:'Linked lists', title:'Where two linked lists meet',
  blurb:'Two lists can share their last nodes. Walk both; when a pointer falls off its list, restart it on the other one. They arrive at the shared node together.',
  time:'O(n + m)', space:'O(1)', ops:'Pointer moves', opk:'visit',
  cost:'Each pointer walks at most its own list and then the other one: n + m moves each, O(n + m). Comparing every node of A with every node of B would be O(n·m), and a set of A\'s nodes would need O(n) memory.',
  inputs:[{k:'a', label:'Only in A', type:'ints', def:'4, 1', min:0, max:4, lo:0, hi:99}, {k:'b', label:'Only in B', type:'ints', def:'5, 6, 2', min:0, max:4, lo:0, hi:99}, {k:'c', label:'Shared tail', type:'ints', def:'8, 7, 3', min:0, max:4, lo:0, hi:99}],
  check:I=> !I.a.length && !I.c.length ? 'List A would be empty: give it at least one node.' : !I.b.length && !I.c.length ? 'List B would be empty: give it at least one node.' : '',
  rand:()=>({a: alRint(1 + Math.floor(Math.random()*3), 1, 9).join(', '), b: alRint(1 + Math.floor(Math.random()*4), 1, 9).join(', '), c: Math.random() < .2 ? '' : alRint(1 + Math.floor(Math.random()*3), 10, 99).join(', ')}),
  src:`
${LL_PY_NODE}
def meeting_point(a, b):
    p = a                          #@init
    q = b
    while p is not q:              #@loop
        p = p.next if p is not None else b   #@p
        q = q.next if q is not None else a   #@q
    return p.val if p is not None else -1    #@ret

${tagFirst(llBuildPy([8, 7, 3], 'shared'), 'call')}
a = shared
for v in reversed([4, 1]):
    a = Node(v, a)
b = shared
for v in reversed([5, 6, 2]):
    b = Node(v, b)
print(meeting_point(a, b))`,
  call: I=> `${llBuildPy(I.c, 'shared')}\na = shared\nfor v in reversed(${pyList(I.a)}):\n    a = Node(v, a)\nb = shared\nfor v in reversed(${pyList(I.b)}):\n    b = Node(v, b)\nprint(meeting_point(a, b))`,
  java:`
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
  jcall: I=> `int[] va = {${I.a.join(', ')}}, vb = {${I.b.join(', ')}}, vc = {${I.c.join(', ')}};`,
  pseudo:`
function meeting_point(a, b)
    p ← a, q ← b                            #@init
    while p is not q                        #@loop
        p ← p.next, or b if p fell off      #@p
        q ← q.next, or a if q fell off      #@q
    return p.value, or −1 if p is nothing   #@ret

print meeting_point(A, B)                   #@call`,
  trace(I, T){
    /* node ids: a0.., b0.., c0..; A = a + c, B = b + c */
    const val = {}, nx = {}, seqA = [], seqB = [];
    I.a.forEach((x, i)=>{ val['a' + i] = x; seqA.push('a' + i); });
    I.b.forEach((x, i)=>{ val['b' + i] = x; seqB.push('b' + i); });
    I.c.forEach((x, i)=>{ val['c' + i] = x; seqA.push('c' + i); seqB.push('c' + i); });
    [seqA, seqB].forEach(sq=> sq.forEach((k, i)=> nx[k] = i + 1 < sq.length ? sq[i + 1] : null));
    const hA = seqA[0], hB = seqB[0]; let p = null, q = null, pw = 0, qw = 0;
    const V = (x={})=> Object.assign({a:I.a.length, b:I.b.length, c:I.c.length, val, nx, p, q, pw, qw}, x);
    const nm = k => k==null ? 'None' : 'node ' + val[k];
    const vars = ()=> ({p:nm(p), q:nm(q), 'p walked':pw, 'q walked':qw});
    T.s('call', `List A has ${seqA.length} nodes, list B has ${seqB.length}. ${I.c.length ? 'They share their last ' + I.c.length + ', but the code cannot see that.' : 'They share nothing.'} Find the first shared node.`, {}, V());
    p = hA; q = hB; T.s('init', 'p starts on A, q starts on B.', vars(), V());
    for(;;){
      const same = p===q;
      T.s('loop', same ? (p==null ? 'Both are None at the same moment.' : `p and q are on the same node, ${val[p]}.`) : `p is on ${p==null ? 'None' : val[p]}, q on ${q==null ? 'None' : val[q]}. Not the same node.`, vars(), V({hit:same}));
      if(same) break;
      const pOff = p==null; p = p!=null ? nx[p] : hB; pw++; T.op('visit');
      T.s('p', pOff ? `p fell off the end, so it restarts at the head of the other list, ${val[hB]}.` : `p moves to ${p==null ? 'None, the end of its list' : val[p]}.`, vars(), V());
      const qOff = q==null; q = q!=null ? nx[q] : hA; qw++; T.op('visit');
      T.s('q', qOff ? `q fell off the end, so it restarts at the head of the other list, ${val[hA]}.` : `q moves to ${q==null ? 'None, the end of its list' : val[q]}.`, vars(), V());
    }
    const res = p==null ? -1 : val[p];
    T.s('ret', p==null ? 'They reached the end together without meeting: no shared node. Return <b>-1</b>.' : `Both have walked the same distance (A + B before the shared part), so they arrive at the first shared node together: <b>${res}</b>.`, vars(), V({hit:1}));
    T.s('call', `print shows <b>${res}</b>.`, vars(), V({hit:1}));
    return String(res);
  },
  view(s){
    /* a Y: A's own nodes top left, B's own nodes bottom left, the shared tail on the middle row to the right */
    const gap = 92, nodes = [], links = [], la = s.a, lb = s.b, off = Math.max(la, lb), ptr = {};
    if(s.p!=null) (ptr[s.p] = ptr[s.p] || []).push('p'); if(s.q!=null) (ptr[s.q] = ptr[s.q] || []).push('q');
    const pos = {};
    for(let i = 0; i < la; i++) pos['a' + i] = [52 + (off - la + i)*gap, 50];
    for(let i = 0; i < lb; i++) pos['b' + i] = [52 + (off - lb + i)*gap, 270];
    for(let i = 0; i < s.c; i++) pos['c' + i] = [52 + (off + i)*gap + 20, 160];
    Object.keys(pos).forEach(k=> nodes.push({id:k, k:'i' + k, x:pos[k][0], y:pos[k][1], t:s.val[k], cls:(k===s.p || k===s.q ? (s.hit && s.p===s.q ? 'hit' : 'cur') : k[0]==='c' ? 'val' : ''), flags:ptr[k] || [], top: k==='a0' ? 'A' : k==='b0' ? 'B' : ''}));
    const lastX = 52 + (off + Math.max(s.c, 0))*gap + 20;
    nodes.push({id:'none', kind:'none', x:lastX, y:160, flags:[...(s.p==null && s.pw ? ['p'] : []), ...(s.q==null && s.qw ? ['q'] : [])]});
    Object.keys(pos).forEach(k=>{ links.push({a:k, b: s.nx[k]==null ? 'none' : s.nx[k]}); });
    if(!s.c){ /* with no shared part, A's and B's ends each point at None */ }
    return lxScene(nodes, links, {w:lastX + 40, h:350, label:'Two lists that may share their tail', key:[['box', 'shared nodes'], ['cur', 'where p and q are']]});
  },
  gen:n=>{ const k = Math.max(1, Math.floor(n/3)); return {a: dsRange(k), b: dsRange(n - 2*k > 0 ? k + 1 : k), c: dsRange(Math.max(0, n - 2*k - 1))}; },
  count:I=>{ /* the same walk with ids: a0.., b0.., c0.. */
    const sa = [...I.a.map((_, i)=> 'a' + i), ...I.c.map((_, i)=> 'c' + i)], sb = [...I.b.map((_, i)=> 'b' + i), ...I.c.map((_, i)=> 'c' + i)], nx = {};
    [sa, sb].forEach(sq=> sq.forEach((k, i)=> nx[k] = i + 1 < sq.length ? sq[i + 1] : null));
    let p = sa[0], q = sb[0], c = 0; while(p!==q){ p = p!=null ? nx[p] : sb[0]; q = q!=null ? nx[q] : sa[0]; c += 2; }
    return c ? {visit:c} : {}; },
});
