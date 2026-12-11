/* 26c-6-trees.js: lessons for the Trees module (binary trees, search trees, the traversals, height, balance,
   lowest common ancestor, serialization, tries). Every tree is drawn by trScene from the real nodes the run built:
   nodes are laid out in in-order position (so a search tree reads left to right in sorted order), each node keeps
   its identity (data-k) so pointer flags slide between nodes, values travel down the tree, and results fly from a
   child up to its parent or out into the output row. */
import { esc } from './00-core.js';
import { alCells, scFly } from './20k-scenes.js';
import { alDef, alRint, alSortedUniq, pyList, pyStrList } from './21-algo.js';
import { dsRange, dsShuffle, jArr } from './26-dsa-code.js';
import { lxOut, lxScene, lxTokens, lxTray } from './26c-0-kit.js';
import { GW_RE } from './26c-5-arrays.js';

export const TR_GAP = 60, TR_DY = 84, TR_X0 = 56, TR_Y0 = 44;
/* a binary search tree built by inserting vals in order (equal values go right, like the Python below) */
export function trBst(vals){
  const N = []; let root = null;
  vals.forEach(v=>{
    const id = N.length; N.push({id, v, l:null, r:null});
    if(root==null){ root = id; return; }
    let c = root;
    for(;;){ const x = N[c]; if(v < x.v){ if(x.l==null){ x.l = id; break; } c = x.l; } else { if(x.r==null){ x.r = id; break; } c = x.r; } }
  });
  return {N, root};
}
/* a tree read from a list in level order: the children of position i are 2i + 1 and 2i + 2 */
export function trLevel(vals){
  const n = vals.length;
  return {N: vals.map((v, i)=> ({id:i, v, l: 2*i + 1 < n ? 2*i + 1 : null, r: 2*i + 2 < n ? 2*i + 2 : null})), root: n ? 0 : null};
}
export function trLay(t){
  const pos = {}; let k = 0, dmax = 0;
  const go = (id, d)=>{ if(id==null) return; const n = t.N[id]; go(n.l, d + 1); pos[id] = {x:TR_X0 + k*TR_GAP, y:TR_Y0 + d*TR_DY, d}; k++; dmax = Math.max(dmax, d); go(n.r, d + 1); };
  go(t.root, 0);
  return {pos, W:TR_X0*2 + Math.max(0, k - 1)*TR_GAP, H:TR_Y0 + dmax*TR_DY + 76, dmax};
}
/* o: {show:[ids drawn so far], cls:{id}, flags:{id:[names]}, sub:{id:text}, lcls:{childId:cls}, ghost:[parentId, 'l'|'r'],
       ghostFlags, depth:true (depth labels), label, extra, key, kp (key prefix)} */
export function trScene(t, o={}){
  const L = trLay(t), nodes = [], links = [], show = o.show ? new Set(o.show) : null, kp = o.kp || 't';
  const vis = id => !show || show.has(id);
  t.N.forEach(n=>{
    const p = L.pos[n.id]; if(!p || !vis(n.id)) return;
    nodes.push({id:'t' + n.id, k:kp + n.id, x:p.x, y:p.y, t:n.v, kind:'box', w:46, h:46, cls:'tn ' + ((o.cls || {})[n.id] || ''),
      flags:(o.flags || {})[n.id] || [], sub:(o.sub || {})[n.id], top: n.id===t.root && o.rootTop!==false ? 'root' : ''});
    [n.l, n.r].forEach(c=>{ if(c!=null && vis(c) && L.pos[c]) links.push({a:'t' + n.id, b:'t' + c, cls:(o.lcls || {})[c] || ''}); });
  });
  let H = L.H, W = L.W, under = '';
  if(o.ghost){
    const [pid, side] = o.ghost, p = pid==null ? {x:TR_X0, y:TR_Y0 - TR_DY} : L.pos[pid];
    if(p){ const x = pid==null ? TR_X0 : p.x + (side==='l' ? -1 : 1)*TR_GAP/2, y = p.y + TR_DY;
      nodes.push({id:'g', kind:'none', x, y, t:'None', flags:o.ghostFlags || [], cls:'ghost'});
      if(pid!=null) links.push({a:'t' + pid, b:'g', cls:'p'});
      H = Math.max(H, y + 60); W = Math.max(W, x + 40); }
  }
  if(o.depth){ W += 64; for(let d = 0; d <= L.dmax; d++) under += `<text class="lx-dl" x="${W - 6}" y="${TR_Y0 + d*TR_DY + 4}">depth ${d}</text>`; }
  return lxScene(nodes, links, {w:Math.max(W, 220), h:H, label:o.label || 'Binary tree', under, key:o.key, extra:o.extra});
}
export const trKey = [['cur', 'current call'], ['seen', 'waiting on the call stack'], ['box', 'finished']];
/* the call stack, as a strip of node values, innermost on the right */
export const trStack = (t, st)=> `<p class="lx-note">call stack: ${st.length ? st.map(id=> `<b>${esc(String(t.N[id].v))}</b>`).join(' → ') : '<b>empty</b>'}</p>`;

export const TR_PY_NODE = `class Node:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None`;
export const TR_PY_INSERT = `def insert(root, val):
    if root is None:
        return Node(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root`;
export const TR_J_HEAD = `import java.util.*;

public class Main {
    static class Node {
        int val;
        Node left, right;
        Node(int val) { this.val = val; }
    }`;
export const TR_J_INSERT = `    static Node insert(Node root, int val) {
        if (root == null) return new Node(val);
        if (val < root.val) root.left = insert(root.left, val);
        else root.right = insert(root.right, val);
        return root;
    }`;
export const trPyBuild = (I, last)=> `root = None\nfor v in ${pyList(I.vals)}:\n    root = insert(root, v)\n${last}`;
export const trJBuild = (I, last)=> `Node root = null; for (int v : ${jArr(I.vals).replace(/^new int\[\]/, 'new int[]')}) root = insert(root, v); ${last}`;
export const TR_IN = (def, max)=> ({k:'vals', label:'Insert in this order', type:'ints', def, min:1, max:max || 11, lo:0, hi:99});
export const trRand = ()=> ({vals: dsShuffle(alSortedUniq(6 + Math.floor(Math.random()*4), 1, 60)).join(', ')});
/* a random order keeps the tree low; sorted input makes a tall chain (the worst case for depth, not for the count) */
export const trGen = (n, kind)=> ({vals: kind==='worst' ? dsRange(n) : dsShuffle(dsRange(n))});

/* ---------- Binary trees: build one from a list in level order ---------- */
alDef({ id:'bt-build', group:'Trees', title:'Build a binary tree from a list',
  blurb:'A list read row by row becomes a tree: the item at position i gets its children from positions 2i + 1 and 2i + 2.',
  time:'O(n)', space:'O(n)', ops:'Function calls', opk:'call',
  cost:'build is called once for every item (n calls that make a node) and once for every empty child spot (n + 1 calls that return None): 2n + 1 calls, O(n). The tree holds n nodes; the call stack is as deep as the tree, about log₂ n.',
  inputs:[{k:'vals', label:'Values, row by row', type:'ints', def:'1, 2, 3, 4, 5, 6', min:1, max:12, lo:0, hi:99}],
  rand:()=>({vals: alRint(4 + Math.floor(Math.random()*6), 1, 9).join(', ')}),
  src:`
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
  call: I=> `print(show(build(${pyList(I.vals)}, 0)))`,
  java:`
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
  jcall: I=> `System.out.println(show(build(${jArr(I.vals)}, 0)));`,
  pseudo:`
function build(vals, i)
    if i is past the end: return nothing      #@none
    node ← new node holding vals[i]           #@make
    node.left ← build(vals, 2i + 1)           #@left
    node.right ← build(vals, 2i + 2)          #@right
    return node                               #@ret

print the tree built from position 0          #@call`,
  trace(I, T){
    const t = trLevel(I.vals), n = I.vals.length, shown = [], st = [], done = [];
    let act = null, ghost = null, fly = null, at = null;
    const V = (x={})=> Object.assign({vals:I.vals, shown:[...shown], st:[...st], done:[...done], act, ghost, fly, at}, x);
    const vars = i => ({i, node: act==null ? 'None' : I.vals[act]});
    const show = id => id==null ? '-' : `(${show(t.N[id].l)} ${t.N[id].v} ${show(t.N[id].r)})`;
    const go = (i, parent, side)=>{
      T.op('call'); at = i; fly = null;
      if(i >= n){ ghost = parent==null ? null : [parent, side];
        T.s('none', `Position ${i} is past the end of the list, so ${parent==null ? 'there is no tree' : `${t.N[parent].v} has no ${side==='l' ? 'left' : 'right'} child`}: return None.`, vars(i), V());
        ghost = null; return; }
      act = i; st.push(i); shown.push(i);
      fly = [{from:'c' + i, to:'t' + i, text:String(I.vals[i])}];
      T.s('make', `Make a node for ${I.vals[i]} (position ${i}). Its children will come from positions ${2*i + 1} and ${2*i + 2}.`, vars(i), V());
      fly = null;
      T.s('left', `Build the left child of ${I.vals[i]} from position ${2*i + 1}.`, vars(i), V());
      go(2*i + 1, i, 'l'); act = i; at = i;
      T.s('right', `Left side of ${I.vals[i]} is done. Now its right child, from position ${2*i + 2}.`, vars(i), V());
      go(2*i + 2, i, 'r'); act = i; at = i;
      done.push(i);
      T.s('ret', `${I.vals[i]} and everything under it is built. Hand it back to ${st.length > 1 ? 'its parent, ' + I.vals[st[st.length - 2]] : 'the caller: this is the root'}.`, vars(i), V());
      st.pop(); act = st.length ? st[st.length - 1] : null;
    };
    go(0, null, 'l');
    act = null; at = null;
    const res = show(t.root);
    T.s('call', `print shows <b>${esc(res)}</b>: each node in brackets, with its left side before it and its right side after it (- is an empty spot).`, {}, V());
    return res;
  },
  view(s){
    const t = trLevel(s.vals), cls = {}, flags = {};
    s.st.forEach(id=> cls[id] = 'seen'); s.done.forEach(id=> cls[id] = 'done'); if(s.act!=null){ cls[s.act] = 'cur'; flags[s.act] = ['node']; }
    const ccls = {}, cptr = {};
    s.shown.forEach(i=> ccls[i] = 'seen'); if(s.at!=null && s.at < s.vals.length){ ccls[s.at] = 'cur'; cptr[s.at] = ['i']; }
    const list = alCells(s.vals, {cls:ccls, ptr:cptr, keys:s.vals.map((_, i)=> 'c' + i), label:'The list, row by row'});
    return `<div class="lx-wrap">${list}${trScene(t, {show:s.shown, cls, flags, ghost:s.ghost, ghostFlags: s.ghost ? ['i = ' + s.at] : [], depth:true, label:'Binary tree being built'})}${trStack(t, s.st)}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({vals: dsRange(n)}),
  count:I=> ({call: 2*I.vals.length + 1}),
});

/* ---------- Tree height and depth ---------- */
alDef({ id:'tree-height', group:'Trees', title:'Height of a tree',
  blurb:'Ask each side how tall it is, take the taller one and add 1 for yourself. An empty spot is 0 tall.',
  time:'O(n)', space:'O(h)', ops:'Node visits', opk:'visit',
  cost:'Every node is visited once, so n visits, O(n). The call stack holds one call per level: h deep, about log₂ n for a bushy tree but n for values inserted in sorted order. Try 1, 2, 3, 4, 5.',
  inputs:[TR_IN('8, 3, 10, 1, 6, 14, 4, 7, 13')],
  rand:trRand,
  src:`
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
  call: I=> trPyBuild(I, 'print(height(root))'),
  java:`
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
  jcall: I=> trJBuild(I, 'System.out.println(height(root));'),
  pseudo:`
function height(node)
    if node is empty: return 0               #@base
    l ← height(node.left)                    #@left
    r ← height(node.right)                   #@right
    return 1 + the larger of l and r         #@ret

insert the values, then print height(root)  #@call`,
  trace(I, T){
    const t = trBst(I.vals), st = [], done = [], sub = {};
    let act = null, ghost = null, fly = null;
    const V = (x={})=> Object.assign({vals:I.vals, st:[...st], done:[...done], sub:Object.assign({}, sub), act, ghost, fly}, x);
    const vars = (x={})=> Object.assign({node: act==null ? 'None' : t.N[act].v}, x);
    const go = (id, parent, side)=>{
      fly = null;
      if(id==null){ const was = act; act = null; ghost = [parent, side];
        T.s('base', `The ${side==='l' ? 'left' : 'right'} child of ${t.N[parent].v} is empty: an empty spot is 0 tall.`, vars(), V());
        ghost = null; act = was; return 0; }
      act = id; st.push(id); T.op('visit');
      T.s('left', `At ${t.N[id].v}. First ask its left side how tall it is.`, vars(), V());
      const l = go(t.N[id].l, id, 'l'); act = id;
      fly = t.N[id].l!=null ? [{from:'t' + t.N[id].l, to:'t' + id, text:String(l)}] : null;
      T.s('right', `The left side of ${t.N[id].v} is ${l} tall. Now ask the right side.`, vars({l}), V());
      const r = go(t.N[id].r, id, 'r'); act = id;
      const h = 1 + Math.max(l, r); sub[id] = 'h ' + h; done.push(id);
      fly = t.N[id].r!=null ? [{from:'t' + t.N[id].r, to:'t' + id, text:String(r)}] : null;
      T.s('ret', `${t.N[id].v}: the taller side is ${Math.max(l, r)} (left ${l}, right ${r}), plus 1 for ${t.N[id].v} itself = ${h}.`, vars({l, r}), V());
      st.pop(); act = st.length ? st[st.length - 1] : null;
      return h;
    };
    const h = go(t.root, null, 'l'); act = null; fly = null;
    T.s('call', `print shows <b>${h}</b>: the longest path from the root down has ${h} node${h > 1 ? 's' : ''}. The deepest node is at depth ${h - 1}.`, vars(), V());
    return String(h);
  },
  view(s){
    const t = trBst(s.vals), cls = {}, flags = {};
    s.st.forEach(id=> cls[id] = 'seen'); s.done.forEach(id=> cls[id] = 'done'); if(s.act!=null){ cls[s.act] = 'cur'; flags[s.act] = ['node']; }
    return `<div class="lx-wrap">${trScene(t, {cls, flags, sub:s.sub, ghost:s.ghost, depth:true, label:'Search tree, with each finished node\'s height under it', key:trKey})}${trStack(t, s.st)}${scFly(s.fly)}</div>`;
  },
  gen:trGen,
  count:I=> ({visit:I.vals.length}),
});

/* ---------- Binary search trees: insert, then search ---------- */
alDef({ id:'bst-search', group:'Trees', title:'Insert into and search a binary search tree',
  blurb:'Every value goes left if it is smaller than the node and right otherwise, so a search only ever walks one path down.',
  time:'O(h) per insert or search', space:'O(h)', ops:'Comparisons', opk:'cmp',
  cost:'Inserting or searching compares once per level on one path down: h comparisons, where h is the height. A bushy tree has h ≈ log₂ n; inserting sorted values makes a chain with h = n. Try 1, 2, 3, 4, 5, 6.',
  inputs:[TR_IN('8, 3, 10, 1, 6, 14, 4, 7', 10), {k:'target', label:'Search for', type:'int', def:7, lo:0, hi:99}],
  rand:()=>{ const v = dsShuffle(alSortedUniq(7, 1, 60)); return {vals:v.join(', '), target: Math.random() < .7 ? v[Math.floor(Math.random()*v.length)] : alRint(1, 1, 60)[0]}; },
  src:`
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
  call: I=> `root = None\nfor v in ${pyList(I.vals)}:\n    root = insert(root, v)\nprint(contains(root, ${I.target}))`,
  java:`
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
  jcall: I=> trJBuild(I, `System.out.println(contains(root, ${I.target}) ? "True" : "False");`),
  pseudo:`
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
  trace(I, T){
    const t = trBst(I.vals), shown = []; let act = null, ghost = null, tok = null, phase = 'insert', path = [];
    const V = (x={})=> Object.assign({vals:I.vals, shown:[...shown], act, ghost, tok, phase, path:[...path], target:I.target}, x);
    I.vals.forEach((v, id)=>{
      let c = t.root==null || id===t.root ? null : t.root; path = []; tok = String(v);
      while(c!=null && c!==id){
        act = c; path.push(c); T.op('cmp');
        const left = v < t.N[c].v;
        T.s('cmp', `New value ${v} meets ${t.N[c].v}: ${left ? 'smaller, so it goes left' : (v===t.N[c].v ? 'equal, so it goes right' : 'bigger, so it goes right')}.`, {val:v, node:t.N[c].v}, V());
        const nx = left ? t.N[c].l : t.N[c].r;
        if(nx===id){ ghost = [c, left ? 'l' : 'r']; act = null; break; }
        c = nx;
      }
      if(id===t.root) ghost = [null, 'l'];
      T.s('base', id===t.root ? `The tree is empty, so ${v} becomes the root.` : `An empty spot: ${v} goes here.`, {val:v, node:'None'}, V());
      ghost = null; shown.push(id); act = id;
      T.s('base', `${v} is in the tree. Everything left of a node is smaller than it, everything right is at least as big.`, {val:v}, V({fresh:id}));
    });
    phase = 'search'; path = []; tok = 'find ' + I.target; act = t.root; let found = false;
    while(act!=null){
      path.push(act);
      T.s('look', `Looking for ${I.target}. Now at ${t.N[act].v}.`, {target:I.target, node:t.N[act].v}, V());
      T.op('cmp');
      if(I.target===t.N[act].v){ found = true; T.s('hit', `${t.N[act].v} is ${I.target}: found it after checking ${path.length} node${path.length > 1 ? 's' : ''}.`, {target:I.target, node:t.N[act].v}, V({hit:act})); break; }
      T.s('hit', `${t.N[act].v} is not ${I.target}.`, {target:I.target, node:t.N[act].v}, V());
      T.op('cmp'); const left = I.target < t.N[act].v, nx = left ? t.N[act].l : t.N[act].r;
      T.s('go', `${I.target} is ${left ? 'smaller' : 'bigger'} than ${t.N[act].v}, so it can only be on the ${left ? 'left' : 'right'}. The whole other side is skipped.`, {target:I.target, node:t.N[act].v}, V());
      if(nx==null){ ghost = [act, left ? 'l' : 'r']; act = null; } else act = nx;
    }
    if(!found){ T.s('look', `The ${ghost && ghost[1]==='l' ? 'left' : 'right'} side is empty: nowhere left to look.`, {target:I.target, node:'None'}, V()); T.s('miss', `${I.target} is not in the tree.`, {target:I.target}, V()); ghost = null; }
    const res = found ? 'True' : 'False';
    T.s('call', `print shows <b>${res}</b>. The search checked ${path.length} of ${I.vals.length} nodes.`, {}, V({act:null}));
    return res;
  },
  view(s){
    const t = trBst(s.vals), cls = {}, flags = {};
    s.path.forEach(id=> cls[id] = 'seen');
    if(s.fresh!=null) cls[s.fresh] = 'new';
    if(s.hit!=null) cls[s.hit] = 'hit';
    else if(s.act!=null){ cls[s.act] = 'cur'; }
    if(s.act!=null && s.tok) flags[s.act] = [s.tok];
    const note = s.phase==='insert' ? `<p class="lx-note">inserting <b>${s.shown.length < s.vals.length || s.fresh!=null ? esc(s.tok || '') : ''}</b> · ${s.shown.length} of ${s.vals.length} in the tree</p>` : `<p class="lx-note">searching for <b>${s.target}</b> · nodes checked: <b>${s.path.length}</b></p>`;
    return `<div class="lx-wrap">${note}${trScene(t, {show:s.shown, cls, flags, ghost:s.ghost, ghostFlags: s.ghost && s.tok ? [s.tok] : [], label:'Binary search tree'})}</div>`;
  },
  gen:(n, kind)=>{ const v = kind==='worst' ? dsRange(n) : dsShuffle(dsRange(n)); return {vals:v, target: kind==='worst' ? n : v[0]}; },
  count:I=>{ const t = trBst(I.vals); let c = 0;
    I.vals.forEach((v, id)=>{ let x = id===t.root ? null : t.root; while(x!=null && x!==id){ c++; x = v < t.N[x].v ? t.N[x].l : t.N[x].r; } });
    let x = t.root; while(x!=null){ c++; if(I.target===t.N[x].v) break; c++; x = I.target < t.N[x].v ? t.N[x].l : t.N[x].r; }
    return {cmp:c}; },
});

/* ---------- Preorder and postorder: the same walk, the visit moved ---------- */
export function trOrder(pre){
  const name = pre ? 'preorder' : 'postorder', Name = pre ? 'Preorder' : 'Postorder';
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
  return { group:'Trees', title:`${Name} traversal`,
    blurb: pre ? 'Visit a node first, then its whole left side, then its whole right side. Parents come out before their children.' : 'Visit the whole left side, then the whole right side, and the node last. Children come out before their parents.',
    time:'O(n)', space:'O(h)', ops:'Node visits', opk:'visit',
    cost:`Every node is visited exactly once: n visits, O(n). There are also n + 1 calls on empty spots that return straight away. The call stack is as deep as the tree is tall: O(h).`,
    inputs:[TR_IN('8, 3, 10, 1, 6, 14, 4')],
    rand:trRand,
    src:`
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
    call: I=> trPyBuild(I, `out = []\n${name}(root, out)\nprint(out)`),
    java:`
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
    jcall: I=> trJBuild(I, `List<Integer> out = new ArrayList<>(); ${name}(root, out); System.out.println(out);`),
    pseudo:`
function ${name}(node)
    if node is empty: return               #@base
${pbody}

insert the values, then print ${name}(root)   #@call`,
    trace(I, T){
      const t = trBst(I.vals), st = [], out = [], done = []; let act = null, ghost = null, fly = null;
      const V = (x={})=> Object.assign({vals:I.vals, st:[...st], out:[...out], done:[...done], act, ghost, fly}, x);
      const vars = ()=> ({node: act==null ? 'None' : t.N[act].v, out:pyList(out.map(id=> t.N[id].v))});
      const visit = id =>{ out.push(id); done.push(id); T.op('visit'); fly = [{from:'t' + id, to:'o' + id, text:String(t.N[id].v)}];
        T.s('visit', pre ? `Visit ${t.N[id].v} first, before anything under it. It goes to the output.` : `Both sides of ${t.N[id].v} are finished, so now it is visited: it goes to the output.`, vars(), V({fresh:true})); fly = null; };
      const go = (id, parent, side)=>{
        if(id==null){ const was = act; act = null; ghost = [parent, side];
          T.s('base', `The ${side==='l' ? 'left' : 'right'} child of ${t.N[parent].v} is empty: nothing to do, go back.`, vars(), V()); ghost = null; act = was; return; }
        act = id; st.push(id);
        T.s('base', `Arrive at ${t.N[id].v}.`, vars(), V());
        if(pre) visit(id);
        T.s('left', `Go down the left side of ${t.N[id].v}.`, vars(), V());
        go(t.N[id].l, id, 'l'); act = id;
        T.s('right', `Left side of ${t.N[id].v} done. Go down its right side.`, vars(), V());
        go(t.N[id].r, id, 'r'); act = id;
        if(!pre) visit(id);
        st.pop(); act = st.length ? st[st.length - 1] : null;
      };
      go(t.root, null, 'l'); act = null;
      const res = pyList(out.map(id=> t.N[id].v));
      T.s('call', `print shows <b>${res}</b>. ${pre ? 'The root came first: a parent always appears before its children.' : 'The root came last: a node appears only after everything under it.'}`, vars(), V());
      return res;
    },
    view(s){
      const t = trBst(s.vals), cls = {}, flags = {};
      s.st.forEach(id=> cls[id] = 'seen'); s.done.forEach(id=> cls[id] = (cls[id]==='seen' ? 'seen ' : '') + 'done'); if(s.act!=null){ cls[s.act] = 'cur'; flags[s.act] = ['node']; }
      return `<div class="lx-wrap">${trScene(t, {cls, flags, ghost:s.ghost, label:`${Name} walk of a search tree`, key:[['cur', 'current call'], ['seen', 'on the call stack'], ['box', 'visited']]})}${lxOut('Visited in order', s.out.map(id=> t.N[id].v), {fresh:s.fresh, keys:s.out.map(id=> 'o' + id)})}${trStack(t, s.st)}${scFly(s.fly)}</div>`;
    },
    gen:trGen,
    count:I=> ({visit:I.vals.length}),
  };
}
alDef(Object.assign(trOrder(true), {id:'preorder'}));
alDef(Object.assign(trOrder(false), {id:'postorder'}));

/* ---------- Level-order traversal with a queue ---------- */
alDef({ id:'level-order', group:'Trees', title:'Level-order traversal',
  blurb:'Visit the tree one row at a time, top to bottom. A queue remembers who is next: children join the back as their parent leaves the front.',
  time:'O(n)', space:'O(w)', ops:'Node visits', opk:'visit',
  cost:'Each node joins the queue once and leaves once: O(n). The queue holds at most one full row, the widest level w, which can be about n / 2 in a full tree.',
  inputs:[TR_IN('8, 3, 10, 1, 6, 14, 4, 7, 13')],
  rand:trRand,
  src:`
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
  call: I=> trPyBuild(I, 'print(level_order(root))'),
  java:`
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
  jcall: I=> trJBuild(I, 'System.out.println(levelOrder(root));'),
  pseudo:`
function level_order(root)
    out ← empty, queue ← [root]              #@init
    while the queue is not empty              #@loop
        repeat for as many nodes as the queue holds now
            take the node at the front, add it to this row    #@pop
            put its children at the back      #@kids
        add the row to out                    #@level
    return out                                #@ret

insert the values, then print level_order(root)   #@call`,
  trace(I, T){
    const t = trBst(I.vals), out = [], q = [t.root], done = []; let level = null, act = null, fly = null, row = 0;
    const V = (x={})=> Object.assign({vals:I.vals, out:out.map(r=> [...r]), level: level ? [...level] : null, q:[...q], done:[...done], act, fly}, x);
    const vars = ()=> ({queue:pyList(q.map(id=> t.N[id].v)), level: level ? pyList(level.map(id=> t.N[id].v)) : '—'});
    T.s('init', `Start with only the root, ${t.N[t.root].v}, in the queue.`, vars(), V());
    while(q.length){
      level = []; const k = q.length;
      T.s('loop', `The queue holds ${k} node${k > 1 ? 's' : ''}: exactly row ${row} of the tree. Take that many.`, vars(), V());
      for(let j = 0; j < k; j++){
        act = q.shift(); level.push(act); done.push(act); T.op('visit');
        fly = [{from:'q' + act, to:'o' + act, text:String(t.N[act].v)}];
        T.s('pop', `${t.N[act].v} leaves the front of the queue and joins row ${row}.`, vars(), V());
        const kids = [t.N[act].l, t.N[act].r].filter(c=> c!=null); kids.forEach(c=> q.push(c));
        fly = kids.map(c=> ({from:'t' + c, to:'q' + c, text:String(t.N[c].v)}));
        T.s('kids', kids.length ? `Its children ${kids.map(c=> t.N[c].v).join(' and ')} join the back of the queue: they belong to the next row.` : `${t.N[act].v} has no children.`, vars(), V());
        fly = null;
      }
      act = null; out.push(level);
      T.s('level', `Row ${row} is complete: ${pyList(level.map(id=> t.N[id].v))}.`, vars(), V());
      row++; level = null;
    }
    const res = '[' + out.map(r=> pyList(r.map(id=> t.N[id].v))).join(', ') + ']';
    T.s('ret', `The queue is empty: every row has been read.`, vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const t = trBst(s.vals), cls = {}, flags = {};
    s.done.forEach(id=> cls[id] = 'done'); s.q.forEach(id=> cls[id] = 'seen'); if(s.act!=null){ cls[s.act] = 'cur'; flags[s.act] = ['node']; }
    const rows = [...s.out, ...(s.level ? [s.level] : [])];
    return `<div class="lx-wrap">${trScene(t, {cls, flags, depth:true, label:'Search tree read row by row', key:[['cur', 'just taken'], ['seen', 'waiting in the queue'], ['box', 'read']]})}
      ${lxTray('Queue', s.q.map(id=> t.N[id].v), {keys:s.q.map(id=> 'q' + id), sub:'front on the left', noIdx:true, small:1})}
      ${rows.map((r, d)=> lxOut('row ' + d, r.map(id=> t.N[id].v), {keys:r.map(id=> 'o' + id), fresh: d===rows.length - 1 && s.level!=null})).join('')}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({vals: dsShuffle(dsRange(n))}),
  count:I=> ({visit:I.vals.length}),
});

/* ---------- Balanced trees: check every node's two sides ---------- */
alDef({ id:'balanced', group:'Trees', title:'Is the tree balanced?',
  blurb:'A tree is balanced when, at every node, the two sides differ in height by at most 1. Work bottom-up: each node reports its height, or -1 for "not balanced below me".',
  time:'O(n)', space:'O(h)', ops:'Node visits', opk:'visit',
  cost:'Each node is visited once and does a constant amount of work with the two heights it gets back: O(n). Measuring the height again from scratch at every node would cost O(n²) on a chain.',
  inputs:[TR_IN('8, 3, 10, 1, 6, 14, 4')],
  rand:()=>{ const v = alSortedUniq(6 + Math.floor(Math.random()*3), 1, 60); return {vals:(Math.random() < .5 ? dsShuffle(v) : v.slice(0, 2).concat(v.slice(2).sort((a, b)=> a - b))).join(', ')}; },
  src:`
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
  call: I=> trPyBuild(I, 'print(check(root))'),
  java:`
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
  jcall: I=> trJBuild(I, 'System.out.println(check(root));'),
  pseudo:`
function check(node)
    if node is empty: return 0               #@base
    l ← check(node.left)                     #@left
    r ← check(node.right)                    #@right
    if either side is -1, or they differ by more than 1   #@cmp
        return -1                            #@bad
    return 1 + the larger of l and r         #@ret

print check(root): its height, or -1 if not balanced    #@call`,
  trace(I, T){
    const t = trBst(I.vals), st = [], done = [], sub = {}, bad = [];
    let act = null, ghost = null, fly = null;
    const V = (x={})=> Object.assign({vals:I.vals, st:[...st], done:[...done], bad:[...bad], sub:Object.assign({}, sub), act, ghost, fly}, x);
    const vars = (x={})=> Object.assign({node: act==null ? 'None' : t.N[act].v}, x);
    const go = (id, parent, side)=>{
      fly = null;
      if(id==null){ const was = act; act = null; ghost = [parent, side];
        T.s('base', `Empty spot under ${t.N[parent].v}: height 0, and nothing here can be out of balance.`, vars(), V()); ghost = null; act = was; return 0; }
      act = id; st.push(id); T.op('visit');
      T.s('left', `At ${t.N[id].v}. Get the left side's answer first.`, vars(), V());
      const l = go(t.N[id].l, id, 'l'); act = id;
      fly = t.N[id].l!=null ? [{from:'t' + t.N[id].l, to:'t' + id, text:String(l)}] : null;
      T.s('right', `The left side of ${t.N[id].v} answered ${l}${l===-1 ? ' (not balanced)' : ''}. Now the right side.`, vars({l}), V());
      const r = go(t.N[id].r, id, 'r'); act = id;
      fly = t.N[id].r!=null ? [{from:'t' + t.N[id].r, to:'t' + id, text:String(r)}] : null;
      const no = l===-1 || r===-1 || Math.abs(l - r) > 1;
      T.s('cmp', l===-1 || r===-1 ? `A side of ${t.N[id].v} already reported -1: something below is out of balance.` : `${t.N[id].v}: left is ${l} tall, right is ${r} tall. They differ by ${Math.abs(l - r)}${no ? ', more than 1.' : ', which is fine.'}`, vars({l, r}), V());
      fly = null; let h;
      if(no){ h = -1; sub[id] = 'not balanced'; bad.push(id); done.push(id);
        T.s('bad', `${t.N[id].v} reports -1 to its parent: not balanced.`, vars({l, r}), V()); }
      else { h = 1 + Math.max(l, r); sub[id] = 'h ' + h; done.push(id);
        T.s('ret', `${t.N[id].v} is balanced and ${h} tall. Report ${h} upward.`, vars({l, r}), V()); }
      st.pop(); act = st.length ? st[st.length - 1] : null;
      return h;
    };
    const h = go(t.root, null, 'l'); act = null;
    T.s('call', `print shows <b>${h}</b>: ${h===-1 ? 'the tree is not balanced.' : `the tree is balanced, and ${h} tall.`}`, vars(), V());
    return String(h);
  },
  view(s){
    const t = trBst(s.vals), cls = {}, flags = {};
    s.st.forEach(id=> cls[id] = 'seen'); s.done.forEach(id=> cls[id] = 'done'); s.bad.forEach(id=> cls[id] = 'gone'); if(s.act!=null){ cls[s.act] = 'cur'; flags[s.act] = ['node']; }
    return `<div class="lx-wrap">${trScene(t, {cls, flags, sub:s.sub, ghost:s.ghost, label:'Search tree: each finished node shows its height or "not balanced"', key:[['cur', 'current call'], ['box', 'balanced below'], ['gone', 'not balanced']]})}${trStack(t, s.st)}${scFly(s.fly)}</div>`;
  },
  gen:trGen,
  count:I=> ({visit:I.vals.length}),
});

/* ---------- Lowest common ancestor ---------- */
export const trUniq = I=> new Set(I.vals).size===I.vals.length;
alDef({ id:'lca', group:'Trees', title:'Lowest common ancestor',
  blurb:'Find the lowest node that has both p and q below it (or is one of them). Each call reports what it found; the first node that hears back from both sides is the answer.',
  time:'O(n)', space:'O(h)', ops:'Node visits', opk:'visit',
  cost:'In the worst case every node is visited once: O(n). A call stops early when it lands on p or q, so the part under that node is never visited. The call stack is h deep.',
  inputs:[TR_IN('8, 3, 10, 1, 6, 14, 4, 7, 13'), {k:'p', label:'p', type:'int', def:4, lo:0, hi:99}, {k:'q', label:'q', type:'int', def:7, lo:0, hi:99}],
  check:I=> !trUniq(I) ? 'Values: use different numbers.' : !I.vals.includes(I.p) || !I.vals.includes(I.q) ? 'p and q must both be values in the tree.' : '',
  rand:()=>{ const v = dsShuffle(alSortedUniq(8, 1, 60)), a = dsShuffle([...v]); return {vals:v.join(', '), p:a[0], q:a[1]}; },
  src:`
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
  call: I=> trPyBuild(I, `print(lca(root, ${I.p}, ${I.q}).val)`),
  java:`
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
  jcall: I=> trJBuild(I, `System.out.println(lca(root, ${I.p}, ${I.q}).val);`),
  pseudo:`
function lca(node, p, q)
    if node is empty: return nothing         #@base
    if node is p or q: return node           #@self
    left ← lca(node.left, p, q)              #@left
    right ← lca(node.right, p, q)            #@right
    if both sides found something: return node    #@both
    return whichever side found something    #@one

print lca(root, p, q)                         #@call`,
  trace(I, T){
    const t = trBst(I.vals), st = [], done = [], sub = {}; let act = null, ghost = null, fly = null, ans = null;
    const V = (x={})=> Object.assign({vals:I.vals, p:I.p, q:I.q, st:[...st], done:[...done], sub:Object.assign({}, sub), act, ghost, fly, ans}, x);
    const nm = id => id==null ? 'None' : String(t.N[id].v);
    const vars = (x={})=> Object.assign({node:nm(act)}, x);
    const go = (id, parent, side)=>{
      fly = null;
      if(id==null){ const was = act; act = null; ghost = [parent, side];
        T.s('base', `Empty spot under ${t.N[parent].v}: found nothing, report None.`, vars(), V()); ghost = null; act = was; return null; }
      act = id; st.push(id); T.op('visit');
      const me = t.N[id].v===I.p || t.N[id].v===I.q;
      T.s('self', me ? `${t.N[id].v} is one of the two we want. Report it upward and do not look below it.` : `${t.N[id].v} is neither ${I.p} nor ${I.q}. Ask both sides.`, vars(), V());
      if(me){ sub[id] = '→ ' + t.N[id].v; done.push(id); st.pop(); act = st.length ? st[st.length - 1] : null; return id; }
      T.s('left', `Ask the left side of ${t.N[id].v}.`, vars(), V());
      const l = go(t.N[id].l, id, 'l'); act = id;
      fly = t.N[id].l!=null ? [{from:'t' + t.N[id].l, to:'t' + id, text:nm(l)}] : null;
      T.s('right', `The left side reported ${nm(l)}. Now ask the right side.`, vars({left:nm(l)}), V());
      const r = go(t.N[id].r, id, 'r'); act = id;
      fly = t.N[id].r!=null ? [{from:'t' + t.N[id].r, to:'t' + id, text:nm(r)}] : null;
      T.s('both', l!=null && r!=null ? `Both sides found one: ${nm(l)} on the left, ${nm(r)} on the right. ${t.N[id].v} is where their paths meet.` : `Not both sides found something (left ${nm(l)}, right ${nm(r)}).`, vars({left:nm(l), right:nm(r)}), V());
      fly = null; let res;
      if(l!=null && r!=null){ res = id; ans = id; }
      else { res = l!=null ? l : r;
        T.s('one', `${t.N[id].v} passes ${nm(res)} upward.`, vars({left:nm(l), right:nm(r)}), V()); }
      sub[id] = '→ ' + nm(res); done.push(id);
      st.pop(); act = st.length ? st[st.length - 1] : null; return res;
    };
    const r = go(t.root, null, 'l'); act = null; ans = r;
    T.s('call', `print shows <b>${t.N[r].v}</b>: the lowest node with ${I.p} and ${I.q} both at or below it.`, vars(), V());
    return String(t.N[r].v);
  },
  view(s){
    const t = trBst(s.vals), cls = {}, flags = {};
    s.st.forEach(id=> cls[id] = 'seen'); s.done.forEach(id=> cls[id] = 'done');
    t.N.forEach(n=>{ if(n.v===s.p || n.v===s.q) cls[n.id] = (cls[n.id] ? cls[n.id] + ' ' : '') + 'val'; });
    if(s.ans!=null) cls[s.ans] = 'hit';
    if(s.act!=null){ cls[s.act] = 'cur'; flags[s.act] = ['node']; }
    return `<div class="lx-wrap"><p class="lx-note">looking for where <b>${s.p}</b> and <b>${s.q}</b> meet</p>${trScene(t, {cls, flags, sub:s.sub, ghost:s.ghost, label:'Search tree: each finished call shows what it reported'})}${trStack(t, s.st)}${scFly(s.fly)}</div>`;
  },
  maxN:1000, /* count() recurses as deep as the tree; a sorted input of n values is n deep */
  gen:(n, kind)=>{ const v = kind==='worst' ? dsRange(n) : dsShuffle(dsRange(n)); return {vals:v, p:n - 2, q:n - 1}; },
  count:I=>{ const t = trBst(I.vals); let c = 0;
    const go = id =>{ if(id==null) return null; c++; if(t.N[id].v===I.p || t.N[id].v===I.q) return id; const l = go(t.N[id].l), r = go(t.N[id].r); return l!=null && r!=null ? id : (l!=null ? l : r); };
    go(t.root); return {visit:c}; },
});

/* ---------- Tree serialization ---------- */
alDef({ id:'serialize', group:'Trees', title:'Turn a tree into text',
  blurb:'Walk the tree in preorder and write every value, plus a # for every empty spot. Those markers are what make the text enough to rebuild the exact same shape.',
  time:'O(n)', space:'O(n)', ops:'Writes', opk:'write',
  cost:'Each of the n nodes writes its value once and each of the n + 1 empty spots writes one #: 2n + 1 tokens, O(n) time and O(n) text.',
  inputs:[TR_IN('8, 3, 10, 1, 6, 14', 9)],
  rand:()=>({vals: dsShuffle(alSortedUniq(4 + Math.floor(Math.random()*4), 1, 60)).join(', ')}),
  src:`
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
  call: I=> trPyBuild(I, 'out = []\nserialize(root, out)\nprint(",".join(out))'),
  java:`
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
  jcall: I=> trJBuild(I, 'List<String> out = new ArrayList<>(); serialize(root, out); System.out.println(String.join(",", out));'),
  pseudo:`
function serialize(node, out)
    if node is empty: write #, return        #@none
    write node.val                           #@val
    serialize(node.left, out)                #@left
    serialize(node.right, out)               #@right

print the tokens joined by commas            #@call`,
  trace(I, T){
    const t = trBst(I.vals), st = [], done = [], out = []; let act = null, ghost = null, fly = null;
    const V = (x={})=> Object.assign({vals:I.vals, st:[...st], done:[...done], out:out.map(o=> Object.assign({}, o)), act, ghost, fly}, x);
    const vars = ()=> ({node: act==null ? 'None' : t.N[act].v, out:pyStrList(out.map(o=> o.t))});
    let hashes = 0;
    const go = (id, parent, side)=>{
      fly = null;
      if(id==null){ const was = act; act = null; ghost = parent==null ? null : [parent, side];
        out.push({t:'#', k:'h' + hashes++}); T.op('write');
        T.s('none', `Empty spot${parent==null ? '' : ` (${side==='l' ? 'left' : 'right'} of ${t.N[parent].v})`}: write #, so the reader will know nothing hangs here.`, vars(), V({fresh:true})); ghost = null; act = was; return; }
      act = id; st.push(id); out.push({t:String(t.N[id].v), k:'o' + id}); done.push(id); T.op('write');
      fly = [{from:'t' + id, to:'o' + id, text:String(t.N[id].v)}];
      T.s('val', `Write ${t.N[id].v}. A reader will meet it first, then everything on its left, then everything on its right.`, vars(), V({fresh:true}));
      fly = null;
      T.s('left', `Now write the left side of ${t.N[id].v}.`, vars(), V());
      go(t.N[id].l, id, 'l'); act = id;
      T.s('right', `Now the right side of ${t.N[id].v}.`, vars(), V());
      go(t.N[id].r, id, 'r');
      st.pop(); act = st.length ? st[st.length - 1] : null;
    };
    go(t.root, null, 'l'); act = null;
    const res = out.map(o=> o.t).join(',');
    T.s('call', `print shows <b>${esc(res)}</b>: ${I.vals.length} values and ${hashes} empty-spot markers. Reading it back in the same order rebuilds this exact tree.`, vars(), V());
    return res;
  },
  view(s){
    const t = trBst(s.vals), cls = {}, flags = {};
    s.st.forEach(id=> cls[id] = 'seen'); s.done.forEach(id=> cls[id] = (cls[id] ? cls[id] + ' ' : '') + 'done'); if(s.act!=null){ cls[s.act] = 'cur'; flags[s.act] = ['node']; }
    return `<div class="lx-wrap">${trScene(t, {cls, flags, ghost:s.ghost, label:'Search tree being written out'})}${lxOut('Text so far', s.out.map(o=> o.t), {fresh:s.fresh, keys:s.out.map(o=> o.k)})}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({vals: dsShuffle(dsRange(n))}),
  count:I=> ({write: 2*I.vals.length + 1}),
});

/* ---------- Tries ---------- */
export function trieBuild(words){
  const N = [{id:0, ch:'', kids:[], count:0}];
  words.forEach(w=>{ let c = 0; for(const ch of w){ let k = N[c].kids.find(x=> N[x].ch===ch); if(k==null){ k = N.length; N.push({id:k, ch, kids:[], count:0}); N[c].kids.push(k); } c = k; N[c].count++; } });
  return N;
}
/* lay a trie out: each leaf takes the next column, a parent sits over the middle of its children */
export function trieScene(N, o={}){
  const pos = {}; let col = 0, dmax = 0; const GAP = 74, DY = 84, X0 = 44, Y0 = 44;
  const go = (id, d)=>{ dmax = Math.max(dmax, d); const ks = N[id].kids.filter(k=> !o.show || o.show.has(k));
    if(!ks.length){ pos[id] = {x:X0 + col*GAP, y:Y0 + d*DY}; col++; return; }
    ks.forEach(k=> go(k, d + 1)); pos[id] = {x:(pos[ks[0]].x + pos[ks[ks.length - 1]].x)/2, y:Y0 + d*DY}; };
  go(0, 0);
  const nodes = [], links = [];
  Object.keys(pos).forEach(id=>{ const n = N[id], p = pos[id];
    nodes.push({id:'r' + id, k:'tr' + id, x:p.x, y:p.y, t: id==0 ? '·' : n.ch, kind:'box', w:42, h:42, cls:'tn ' + ((o.cls || {})[id] || ''), flags:(o.flags || {})[id] || [], sub: id==0 ? 'root' : String(n.count)});
    if(id!=0) links.push({a:'r' + N.findIndex(x=> x.kids.includes(+id)), b:'r' + id, cls:(o.lcls || {})[id] || ''}); });
  return lxScene(nodes, links, {w:Math.max(220, X0*2 + Math.max(0, col - 1)*GAP), h:Y0 + dmax*DY + 80, label:o.label || 'Trie', key:o.key});
}
alDef({ id:'trie', group:'Trees', title:'Trie: count words by prefix',
  blurb:'Words share their beginnings as one path of letters. Each letter node counts how many words pass through it, so a prefix count is a short walk.',
  time:'O(L) per word or prefix', space:'O(total letters)', ops:'Hash lookups', opk:'look',
  cost:'Inserting a word of L letters does L lookups in the children maps; counting a prefix of length m does at most m. Neither depends on how many words are stored. Memory is one node per distinct prefix: at most the total number of letters.',
  inputs:[{k:'text', label:'Words (lowercase, spaces between)', type:'str', def:'car cat cart dog do', max:60, re:GW_RE, reMsg:'use up to 8 lowercase words of up to 6 letters'},
    {k:'pre', label:'Count words starting with', type:'str', def:'ca', max:6, re:/^[a-z]{1,6}$/, reMsg:'use 1 to 6 lowercase letters'}],
  rand:()=>{ const pool = ['car', 'cart', 'cat', 'care', 'dog', 'do', 'dot', 'tea', 'ten', 'to']; const w = dsShuffle([...pool]).slice(0, 5); return {text:w.join(' '), pre: w[0].slice(0, 2)}; },
  src:`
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
  call: I=> `root = TrieNode()\nfor w in [${lxTokens(I.text).map(w=> `"${w}"`).join(', ')}]:\n    insert(root, w)\nprint(count_prefix(root, "${I.pre}"))`,
  java:`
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
  jcall: I=> `TrieNode root = new TrieNode(); for (String w : new String[]{${lxTokens(I.text).map(w=> `"${w}"`).join(', ')}}) insert(root, w); System.out.println(countPrefix(root, "${I.pre}"));`,
  pseudo:`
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
  trace(I, T){
    const words = lxTokens(I.text), N = [{id:0, ch:'', kids:[], count:0}]; let act = 0, word = null, at = 0, fresh = null, phase = 'insert';
    const V = (x={})=> Object.assign({N:N.map(n=> ({id:n.id, ch:n.ch, kids:[...n.kids], count:n.count})), act, word, at, fresh, phase, pre:I.pre}, x);
    const vars = ()=> ({word: word==null ? '—' : `"${word}"`, letter: word && at < word.length ? `"${word[at]}"` : '—'});
    words.forEach(w=>{
      word = w; act = 0; at = 0; fresh = null;
      T.s('start', `Insert "${w}". Start at the root.`, vars(), V());
      [...w].forEach((ch, j)=>{
        at = j; T.op('look'); let k = N[act].kids.find(x=> N[x].ch===ch);
        T.s('look', k!=null ? `"${ch}" already hangs under this node: an earlier word shares this beginning.` : `No "${ch}" under this node yet.`, vars(), V());
        if(k==null){ k = N.length; N.push({id:k, ch, kids:[], count:0}); N[act].kids.push(k); fresh = k;
          T.s('new', `Make a new node for "${ch}".`, vars(), V()); }
        act = k; N[k].count++;
        T.s('walk', `Step down to "${ch}". ${N[k].count} word${N[k].count > 1 ? 's' : ''} so far start with "${w.slice(0, j + 1)}".`, vars(), V());
        fresh = null;
      });
    });
    phase = 'find'; word = I.pre; act = 0; at = 0;
    T.s('find', `Now count the words starting with "${I.pre}". Start at the root.`, vars(), V());
    let res = null;
    for(let j = 0; j < I.pre.length; j++){
      at = j; const ch = I.pre[j]; T.op('look'); const k = N[act].kids.find(x=> N[x].ch===ch);
      T.s('step', k!=null ? `"${ch}" is there: step down.` : `No "${ch}" under this node: no word starts with "${I.pre.slice(0, j + 1)}".`, vars(), V({miss:k==null}));
      if(k==null){ res = 0; T.s('miss', 'Return 0.', vars(), V({miss:true})); break; }
      act = k;
    }
    if(res==null){ res = N[act].count; at = I.pre.length;
      T.s('ret', `The whole prefix is matched. This node's count says ${res} word${res===1 ? '' : 's'} pass${res===1 ? 'es' : ''} through it.`, vars(), V({hit:true})); }
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return String(res);
  },
  view(s){
    const cls = {}, flags = {};
    if(s.fresh!=null) cls[s.fresh] = 'new';
    cls[s.act] = (s.hit ? 'hit' : s.miss ? 'gone' : 'cur');
    flags[s.act] = ['node'];
    const done = s.word ? s.word.slice(0, s.phase==='find' && s.hit ? s.word.length : s.at) : '';
    const letters = s.word ? `<p class="lx-calc">${s.phase==='insert' ? 'inserting' : 'prefix'} <b>${[...s.word].map((ch, j)=> j===s.at && !s.hit ? `<u>${esc(ch)}</u>` : esc(ch)).join('')}</b></p>` : '';
    return `<div class="lx-wrap">${letters}${trieScene(s.N, {cls, flags, label:'Trie: the number under each letter counts the words that pass through it', key:[['cur', 'current node'], ['box', 'prefix found']]})}</div>`;
  },
  gen:n=> ({text: dsRange(n).map(i=> 'ab'.slice(0, 1 + (i % 2)) + 'cdefgh'[i % 6]).join(' '), pre:'a'}),
  count:I=>{ const N = trieBuild(lxTokens(I.text)); let look = lxTokens(I.text).reduce((a, w)=> a + w.length, 0), c = 0;
    for(const ch of I.pre){ look++; const k = N[c].kids.find(x=> N[x].ch===ch); if(k==null) break; c = k; }
    return {look}; },
});
