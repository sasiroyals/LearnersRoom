/* 26c-8-graphs.js: lessons for the Graphs module (representations, adjacency list and matrix, depth-first search,
   components, cycles, topological order, Dijkstra, Bellman-Ford, Floyd-Warshall, union-find, Prim, Kruskal).
   gxScene draws the graph the run uses with its nodes on a circle, in the order Python's dict meets them. Nodes keep
   their identity (data-k "g<name>"), so tokens fly from a node into a queue, a stack or a table and back, and the edge a
   step is looking at lights up. The heapq-based sims reuse hqPush/hqPop from 26c-7-heaps.js, which follow heapq's code. */
import { esc } from './00-core.js';
import { alCells, scFly } from './20k-scenes.js';
import { alDef, pyStrList } from './21-algo.js';
import { dsRange, dsShuffle } from './26-dsa-code.js';
import { lxOut, lxScene, lxTokens, lxTray } from './26c-0-kit.js';
import { hpScene, hqLt, hqPop, hqPush, hqUp } from './26c-7-heaps.js';

export function gxNames(edges, extra){ const ns = []; (extra || []).forEach(x=>{ if(!ns.includes(x)) ns.push(x); }); edges.forEach(e=>{ if(!ns.includes(e[0])) ns.push(e[0]); if(!ns.includes(e[1])) ns.push(e[1]); }); return ns; }
export function gxAdj(names, edges, directed){ const g = {}; names.forEach(n=> g[n] = []); edges.forEach(e=>{ g[e[0]].push(e.length > 2 ? [e[1], e[2]] : e[1]); if(!directed) g[e[1]].push(e.length > 2 ? [e[0], e[2]] : e[0]); }); return g; }
export function gxPos(names){ const k = Math.max(1, names.length), R = Math.max(96, k*27), c = R + 52, at = {};
  names.forEach((n, i)=>{ const a = -Math.PI/2 + 2*Math.PI*i/k; at[n] = [c + R*Math.cos(a), c - 4 + R*Math.sin(a)]; });
  return {W:2*c, H:2*c - 6, at}; }
/* o: {cls:{name}, sub:{name}, flags:{name:[...]}, ecls:{'a|b'}, directed, label, key, scale} */
export function gxScene(names, edges, o={}){
  const P = gxPos(names), ek = (a, b)=> (o.ecls || {})[a + '|' + b] || (!o.directed && (o.ecls || {})[b + '|' + a]) || '';
  const nodes = names.map(n=> ({id:'g' + n, k:'g' + n, x:P.at[n][0], y:P.at[n][1], t:n, kind:'box', w:44, h:44, cls:'tn ' + ((o.cls || {})[n] || ''), sub:(o.sub || {})[n], flags:(o.flags || {})[n] || []}));
  const has = {}; edges.forEach(e=> has[e[0] + '|' + e[1]] = 1);
  const links = edges.map(e=> ({a:'g' + e[0], b:'g' + e[1], cls:(o.directed ? '' : 'u ') + ek(e[0], e[1]), label: e.length > 2 ? String(e[2]) : '', bend: o.directed && has[e[1] + '|' + e[0]] ? 16 : 0}));
  return lxScene(nodes, links, {w:P.W, h:P.H, label:o.label || 'Graph', key:o.key, scale:o.scale || .9});
}
export const gxPyE = es => '[' + es.map(e=> `("${e[0]}", "${e[1]}"${e.length > 2 ? ', ' + e[2] : ''})`).join(', ') + ']';
export const gxJE = es => 'new String[][]{' + es.map(e=> `{"${e[0]}", "${e[1]}"${e.length > 2 ? `, "${e[2]}"` : ''}}`).join(', ') + '}';
export const gxSL = a => pyStrList(a);
export const gxRand = (n, m)=>{ const ns = 'ABCDEFGH'.slice(0, n).split(''), es = []; const key = (a, b)=> a < b ? a + b : b + a, seen = new Set();
  for(let i = 1; i < n; i++){ const a = ns[Math.floor(Math.random()*i)]; es.push([a, ns[i]]); seen.add(key(a, ns[i])); }
  let guard = 0; while(es.length < m && guard++ < 99){ const a = ns[Math.floor(Math.random()*n)], b = ns[Math.floor(Math.random()*n)]; if(a!==b && !seen.has(key(a, b))){ seen.add(key(a, b)); es.push([a, b]); } }
  return dsShuffle(es); };
export const gxStr = es => es.map(e=> e[0] + '-' + e[1] + (e.length > 2 ? ':' + e[2] : '')).join(', ');
export const GX_E = def => ({k:'edges', label:'Edges', type:'edges', def, min:1, max:12});
export const gxNoDup = I=>{ const s = new Set(); for(const [a, b] of I.edges){ const k = a < b ? a + '|' + b : b + '|' + a; if(s.has(k)) return `Edges: ${a}-${b} is listed twice.`; s.add(k); } return ''; };
/* weighted edges "A-B:4": a str input checked by this pattern */
export const GX_WRE = /^\s*[A-H]-[A-H]:-?\d{1,2}(\s*,\s*[A-H]-[A-H]:-?\d{1,2}){0,11}\s*$/;
export const gxW = s => String(s).split(',').map(p=>{ const m = p.trim().match(/^([A-H])-([A-H]):(-?\d+)$/); return [m[1], m[2], +m[3]]; });
export const GX_WIN = (def, neg)=> ({k:'edges', label:'Edges with weights (A-B:4)', type:'str', def, max:140, re:GX_WRE, reMsg:`write each edge like A-B:4, using the letters A to H${neg ? '' : ' and weights from 0 to 99'}`});
export const gxWCheck = (I, neg)=>{ const es = gxW(I.edges), s = new Set();
  for(const [a, b, w] of es){ if(a===b) return `Edges: ${a}-${b} joins a node to itself.`; if(!neg && w < 0) return 'Edges: this algorithm needs weights of 0 or more.'; const k = a < b ? a + b : b + a; if(s.has(k)) return `Edges: ${a}-${b} is listed twice.`; s.add(k); }
  return ''; };
export const gxWRand = (n, m, lo, hi)=> gxStr(gxRand(n, m).map(e=> [e[0], e[1], lo + Math.floor(Math.random()*(hi - lo + 1))]));
export const gxOrd = a => [...a].sort((x, y)=> x < y ? -1 : x > y ? 1 : 0);

export const GX_PY_BUILD = `graph = {}
for a, b in edges:
    graph.setdefault(a, []).append(b)
    graph.setdefault(b, []).append(a)`;
export const GX_J_BUILD = `    static Map<String, List<String>> build(String[][] edges) {
        Map<String, List<String>> g = new LinkedHashMap<>();
        for (String[] e : edges) {
            g.computeIfAbsent(e[0], k -> new ArrayList<>()).add(e[1]);
            g.computeIfAbsent(e[1], k -> new ArrayList<>()).add(e[0]);
        }
        return g;
    }`;
export const GX_J_SHOW = 'static String show(List<String> a) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < a.size(); i++) sb.append(i > 0 ? ", " : "").append("\'").append(a.get(i)).append("\'"); return sb.append("]").toString(); }';

/* ---------- Graph representations: a plain list of edges ---------- */
alDef({ id:'edge-scan', group:'Graphs', title:'Edge list: is there a road from a to b?',
  blurb:'The simplest way to store a graph is a list of its edges. Asking whether two nodes are joined means reading the list until you find that pair.',
  time:'O(E) per question', space:'O(E)', ops:'Edge checks', opk:'edge',
  cost:'Each question may read all E edges: O(E). An adjacency list answers it in O(degree) and a matrix in O(1), at the price of building them first.',
  inputs:[GX_E('A-B, A-C, B-D, C-D, C-E, D-F, E-F'), {k:'a', label:'From', type:'name', def:'C'}, {k:'b', label:'To', type:'name', def:'F'}],
  check:I=> gxNoDup(I) || (!gxNames(I.edges).includes(I.a) || !gxNames(I.edges).includes(I.b) ? 'From and To must be nodes in the graph.' : ''),
  rand:()=>{ const es = gxRand(6, 8), ns = gxNames(es); return {edges:gxStr(es), a:ns[0], b:ns[1 + Math.floor(Math.random()*(ns.length - 1))]}; },
  src:`
def has_edge(edges, a, b):
    for x, y in edges:             #@scan
        if (x, y) == (a, b) or (x, y) == (b, a):   #@cmp
            return True            #@hit
    return False                   #@miss

edges = [("A", "B"), ("A", "C"), ("B", "D"), ("C", "D"), ("C", "E"), ("D", "F"), ("E", "F")]   #@call
print(has_edge(edges, "C", "F"))`,
  call: I=> `edges = ${gxPyE(I.edges)}\nprint(has_edge(edges, "${I.a}", "${I.b}"))`,
  java:`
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
  jcall: I=> `String[][] edges = ${gxJE(I.edges)}; System.out.println(hasEdge(edges, "${I.a}", "${I.b}") ? "True" : "False");`,
  pseudo:`
function has_edge(edges, a, b)
    for each edge (x, y) in the list         #@scan
        if it joins a and b, either way round     #@cmp
            return true                      #@hit
    return false                             #@miss

print has_edge(edges, a, b)                  #@call`,
  trace(I, T){
    const es = I.edges; let at = -1, hit = false;
    const V = (x={})=> Object.assign({es, a:I.a, b:I.b, at, hit}, x);
    const vars = ()=> ({edge: at < 0 || at >= es.length ? '—' : `("${es[at][0]}", "${es[at][1]}")`});
    let res = 'False';
    for(let i = 0; i < es.length; i++){
      at = i;
      T.s('scan', `Edge ${i}: ${es[i][0]}–${es[i][1]}.`, vars(), V());
      T.op('edge'); hit = (es[i][0]===I.a && es[i][1]===I.b) || (es[i][0]===I.b && es[i][1]===I.a);
      T.s('cmp', hit ? `It joins ${I.a} and ${I.b}.` : `It does not join ${I.a} and ${I.b}.`, vars(), V());
      if(hit){ T.s('hit', `Found after reading ${i + 1} of ${es.length} edges.`, vars(), V()); res = 'True'; break; }
    }
    if(!hit){ at = es.length; T.s('miss', `All ${es.length} edges read: ${I.a} and ${I.b} are not joined directly.`, vars(), V()); }
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const names = gxNames(s.es), ecls = {}, cls = {[s.a]:'val', [s.b]:'val'};
    s.es.forEach((e, i)=>{ if(i < s.at) ecls[e[0] + '|' + e[1]] = 'dim'; if(i===s.at) ecls[e[0] + '|' + e[1]] = s.hit ? 'good' : 'on'; });
    const ccls = {}, ptr = {}; s.es.forEach((_, i)=>{ if(i < s.at) ccls[i] = 'seen'; }); if(s.at >= 0 && s.at < s.es.length){ ccls[s.at] = s.hit ? 'found' : 'cur'; ptr[s.at] = ['edge']; }
    return `<div class="lx-wrap"><p class="lx-note">is there an edge between <b>${s.a}</b> and <b>${s.b}</b>?</p>${gxScene(names, s.es, {cls, ecls, label:'Graph drawn from the edge list'})}${alCells(s.es.map(e=> e[0] + e[1]), {cls:ccls, ptr, label:'The edge list', small:1})}</div>`;
  },
  gen:n=>{ const es = dsRange(n).map(i=> ['v' + i, 'v' + (i + 1)]); return {edges:es, a:'v0', b:'v' + n, n}; },
  count:I=>{ let c = 0; for(const [x, y] of I.edges){ c++; if((x===I.a && y===I.b) || (x===I.b && y===I.a)) break; } return {edge:c}; },
});

/* ---------- Adjacency lists ---------- */
alDef({ id:'adj-list', group:'Graphs', title:'Build an adjacency list',
  blurb:'Give every node its own list of neighbours. Each edge is written twice, once in each end\'s list, so a node\'s neighbours are right there when you need them.',
  time:'O(V + E) to build', space:'O(V + E)', ops:'Writes', opk:'write',
  cost:'Each of the E edges is written into two lists: 2E writes. Reading one node\'s neighbours then costs only its degree, not the whole edge list. Memory: one list per node plus 2E entries.',
  inputs:[GX_E('A-B, A-C, B-D, C-D, C-E, D-F, E-F'), {k:'node', label:'Show the neighbours of', type:'name', def:'C'}],
  check:I=> gxNoDup(I) || (gxNames(I.edges).includes(I.node) ? '' : `${I.node} is not in the graph.`),
  rand:()=>{ const es = gxRand(6, 8); return {edges:gxStr(es), node:gxNames(es)[Math.floor(Math.random()*6)]}; },
  src:`
def build(edges):
    graph = {}                     #@init
    for a, b in edges:
        graph.setdefault(a, []).append(b)   #@ab
        graph.setdefault(b, []).append(a)   #@ba
    return graph                   #@ret

edges = [("A", "B"), ("A", "C"), ("B", "D"), ("C", "D"), ("C", "E"), ("D", "F"), ("E", "F")]   #@call
graph = build(edges)
print(graph["C"])`,
  call: I=> `edges = ${gxPyE(I.edges)}\ngraph = build(edges)\nprint(graph["${I.node}"])`,
  java:`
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
  jcall: I=> `Map<String, List<String>> graph = build(${gxJE(I.edges)}); System.out.println(show(graph.get("${I.node}")));`,
  pseudo:`
function build(edges)
    graph ← empty map                        #@init
    for each edge (a, b)
        add b to a's list                    #@ab
        add a to b's list                    #@ba
    return graph                             #@ret

print the neighbours of node                 #@call`,
  trace(I, T){
    const es = I.edges, g = {}, order = []; let at = -1, fly = null, ask = false;
    const V = (x={})=> Object.assign({es, g:JSON.parse(JSON.stringify(g)), order:[...order], at, fly, node:I.node, ask}, x);
    const put = (a, b, k)=>{ if(!g[a]){ g[a] = []; order.push(a); } g[a].push({n:b, k}); T.op('write'); };
    const vars = ()=> ({edge: at < 0 || at >= es.length ? '—' : `("${es[at][0]}", "${es[at][1]}")`});
    T.s('init', 'An empty map: node name → list of its neighbours.', vars(), V());
    es.forEach(([a, b], i)=>{
      at = i; put(a, b, 'L' + i + 'a');
      fly = [{from:'g' + b, to:'L' + i + 'a', text:b}];
      T.s('ab', `Edge ${a}–${b}: write ${b} into ${a}'s list.`, vars(), V());
      put(b, a, 'L' + i + 'b');
      fly = [{from:'g' + a, to:'L' + i + 'b', text:a}];
      T.s('ba', `…and ${a} into ${b}'s list, because the edge goes both ways.`, vars(), V());
      fly = null;
    });
    at = es.length; ask = true;
    T.s('ret', `Every edge is in two lists. ${I.node}'s neighbours can now be read straight from its list.`, vars(), V());
    const res = gxSL(g[I.node].map(x=> x.n));
    T.s('call', `print shows <b>${esc(res)}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const names = gxNames(s.es), ecls = {}, cls = {};
    s.es.forEach((e, i)=>{ if(i < s.at) ecls[e[0] + '|' + e[1]] = 'good'; if(i===s.at) ecls[e[0] + '|' + e[1]] = 'on'; });
    if(s.ask) cls[s.node] = 'hit';
    const rows = s.order.map(n=> `<p class="lx-out${s.ask && n===s.node ? ' on' : ''}"><span class="lx-oh">${esc(n)} →</span>${s.g[n].map(x=> `<b data-k="${x.k}">${esc(x.n)}</b>`).join('')}</p>`).join('');
    return `<div class="lx-wrap">${gxScene(names, s.es, {cls, ecls, label:'Graph'})}${rows || '<p class="lx-note">no lists yet</p>'}${scFly(s.fly)}</div>`;
  },
  gen:n=> ({edges:dsRange(n).map(i=> ['v' + i, 'v' + (i + 1)]), node:'v0', n}),
  count:I=> ({write: 2*I.edges.length}),
});

/* ---------- Adjacency matrices ---------- */
alDef({ id:'adj-matrix', group:'Graphs', title:'Build an adjacency matrix',
  blurb:'Number the nodes, then make a V × V grid of 0s. An edge between nodes i and j puts a 1 in row i, column j and in row j, column i. Any "are they joined?" question is one look.',
  time:'O(V² + E) to build, O(1) per question', space:'O(V²)', ops:'Writes', opk:'write',
  cost:'Making the grid writes V² zeros; each edge then writes two 1s. A question reads one cell: O(1). The grid needs V² cells even when there are few edges, so it suits small or dense graphs.',
  inputs:[GX_E('A-B, A-C, B-D, C-D, C-E, D-F, E-F'), {k:'a', label:'From', type:'name', def:'C'}, {k:'b', label:'To', type:'name', def:'F'}],
  check:I=> gxNoDup(I) || (!gxNames(I.edges).includes(I.a) || !gxNames(I.edges).includes(I.b) ? 'From and To must be nodes in the graph.' : ''),
  rand:()=>{ const es = gxRand(6, 8), ns = gxNames(es); return {edges:gxStr(es), a:ns[0], b:ns[2]}; },
  src:`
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
  call: I=> `names = ${gxSL(gxNames(I.edges)).replace(/'/g, '"')}\nedges = ${gxPyE(I.edges)}\nm, idx = build(names, edges)\nprint(m[idx["${I.a}"]][idx["${I.b}"]])`,
  java:`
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
  jcall: I=> `List<String> names = List.of(${gxNames(I.edges).map(n=> `"${n}"`).join(', ')}); int[][] m = build(names, ${gxJE(I.edges)}); System.out.println(m[names.indexOf("${I.a}")][names.indexOf("${I.b}")]);`,
  pseudo:`
function build(names, edges)
    number the nodes; m ← V × V grid of 0s   #@init
    for each edge (a, b)
        m[a][b] ← 1                          #@ab
        m[b][a] ← 1                          #@ba
    return m                                 #@ret

print m[a][b]                                #@call`,
  trace(I, T){
    const ns = gxNames(I.edges), n = ns.length, m = ns.map(()=> ns.map(()=> 0)), es = I.edges; let at = -1, cell = null, ask = false;
    const V = (x={})=> Object.assign({ns, es, m:m.map(r=> [...r]), at, cell, ask, a:I.a, b:I.b}, x);
    const vars = ()=> ({edge: at < 0 || at >= es.length ? '—' : `("${es[at][0]}", "${es[at][1]}")`});
    T.op('write', n*n);
    T.s('init', `Number the ${n} nodes ${ns.map((x, i)=> x + '=' + i).join(', ')}, and fill a ${n} × ${n} grid with 0s: ${n*n} cells.`, vars(), V());
    es.forEach(([a, b], i)=>{ at = i; const p = ns.indexOf(a), q = ns.indexOf(b);
      m[p][q] = 1; T.op('write'); cell = [p, q]; T.s('ab', `Edge ${a}–${b}: row ${a}, column ${b} becomes 1.`, vars(), V());
      m[q][p] = 1; T.op('write'); cell = [q, p]; T.s('ba', `…and row ${b}, column ${a}: the grid is a mirror image across its diagonal.`, vars(), V()); });
    at = es.length; cell = null; ask = true;
    T.s('ret', `Done. To ask about ${I.a} and ${I.b}, read one cell.`, vars(), V());
    T.op('read'); const r = m[ns.indexOf(I.a)][ns.indexOf(I.b)];
    T.s('call', `print shows <b>${r}</b>: ${r ? 'they are joined' : 'they are not joined directly'}, found with a single look.`, vars(), V());
    return String(r);
  },
  view(s){
    const ecls = {}; s.es.forEach((e, i)=>{ if(i < s.at) ecls[e[0] + '|' + e[1]] = 'good'; if(i===s.at) ecls[e[0] + '|' + e[1]] = 'on'; });
    const qa = s.ns.indexOf(s.a), qb = s.ns.indexOf(s.b);
    const head = `<div class="lx-rowl"><i></i>${alCells(s.ns, {noIdx:1, small:1, label:'columns', cls:Object.fromEntries(s.ns.map((_, j)=> [j, s.ask && j===qb ? 'cur' : 'dim']))})}</div>`;
    const rows = s.m.map((row, r)=>{ const cls = {}; row.forEach((v, c)=>{ cls[c] = v ? 'done' : ''; if(s.ask && (r===qa || c===qb)) cls[c] = (cls[c] + ' seen').trim(); });
      if(s.cell && s.cell[0]===r) cls[s.cell[1]] = 'found cur'; if(s.ask && r===qa) cls[qb] = 'cur';
      return `<div class="lx-rowl"><i>${esc(s.ns[r])}</i>${alCells(row, {cls, keys:row.map((_, c)=> `am${r}-${c}`), noIdx:1, small:1, label:'Row ' + s.ns[r]})}</div>`; });
    return `<div class="lx-wrap">${gxScene(s.ns, s.es, {ecls, cls: s.ask ? {[s.a]:'val', [s.b]:'val'} : {}, label:'Graph', scale:.75})}<div class="lx-grid">${head}${rows.join('')}</div></div>`;
  },
  maxN:300, /* the grid has n² cells */
  gen:n=> ({edges:dsRange(n).map(i=> ['v' + i, 'v' + ((i + 1) % (n + 1))]), a:'v0', b:'v1', n}),
  count:I=>{ const n = gxNames(I.edges).length; return {write:n*n + 2*I.edges.length, read:1}; },
});

/* ---------- Depth-first search ---------- */
alDef({ id:'dfs', group:'Graphs', title:'Depth-first search',
  blurb:'Go as deep as you can along one path, and only when you hit a dead end come back and try the next branch. The call stack remembers the way back.',
  time:'O(V + E)', space:'O(V)', ops:'Edge checks', opk:'edge',
  cost:'Every node is visited once (V) and every edge is checked from both ends (2E): O(V + E). The seen set holds V names, and the call stack can be V deep on a long path.',
  inputs:[GX_E('A-B, A-C, B-D, C-D, C-E, D-F, E-F'), {k:'start', label:'Start', type:'name', def:'A'}],
  check:I=> gxNoDup(I) || (gxNames(I.edges).includes(I.start) ? '' : `${I.start} is not in the graph.`),
  rand:()=>({edges:gxStr(gxRand(7, 9)), start:'A'}),
  src:`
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
  call: I=> `edges = ${gxPyE(I.edges)}\n${GX_PY_BUILD}\norder = []\ndfs(graph, "${I.start}", set(), order)\nprint(order)`,
  java:`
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
  jcall: I=> `Map<String, List<String>> graph = build(${gxJE(I.edges)}); List<String> order = new ArrayList<>(); dfs(graph, "${I.start}", new HashSet<>(), order); System.out.println(show(order));`,
  pseudo:`
function dfs(graph, node)
    mark node seen, add it to the order      #@visit
    for each neighbour nb of node            #@nb
        if nb is not seen yet                #@check
            dfs(graph, nb)                   #@go

build the graph, then print the order from start   #@call`,
  trace(I, T){
    const ns = gxNames(I.edges), g = gxAdj(ns, I.edges), seen = new Set(), order = [], st = [], tree = []; let act = null, nb = null, fly = null, skip = false;
    const V = (x={})=> Object.assign({es:I.edges, seen:[...seen], order:[...order], st:[...st], tree:[...tree], act, nb, fly, skip}, x);
    const vars = ()=> ({node:act || '—', nb:nb || '—', order:gxSL(order)});
    const go = node =>{
      act = node; st.push(node); seen.add(node); order.push(node); nb = null;
      fly = [{from:'g' + node, to:'o' + node, text:node}];
      T.s('visit', `Arrive at ${node}. Mark it seen: it is number ${order.length} in the order.`, vars(), V());
      fly = null;
      for(const x of g[node]){
        nb = x; act = node;
        T.s('nb', `${node}'s next neighbour: ${x}.`, vars(), V());
        T.op('edge'); skip = seen.has(x);
        T.s('check', skip ? `${x} is already seen. Skip it.` : `${x} is new. Go deeper, into ${x}, before looking at ${node}'s other neighbours.`, vars(), V());
        if(!skip){ tree.push(node + '|' + x); T.s('go', `Call dfs on ${x}. ${node} waits on the call stack.`, vars(), V()); go(x); act = node; }
        skip = false;
      }
      nb = null; st.pop(); act = st.length ? st[st.length - 1] : null;
    };
    go(I.start);
    const res = gxSL(order);
    T.s('call', `print shows <b>${esc(res)}</b>.${ns.length > order.length ? ` ${ns.filter(x=> !seen.has(x)).join(', ')} cannot be reached from ${I.start}.` : ''}`, vars(), V());
    return res;
  },
  view(s){
    const ns = gxNames(s.es), cls = {}, ecls = {}, flags = {};
    s.seen.forEach(x=> cls[x] = 'done'); s.st.forEach(x=> cls[x] = 'seen'); if(s.act){ cls[s.act] = 'cur'; flags[s.act] = ['node']; }
    s.tree.forEach(k=> ecls[k] = 'good'); if(s.act && s.nb) ecls[s.act + '|' + s.nb] = s.skip ? 'dim' : 'on';
    return `<div class="lx-wrap">${gxScene(ns, s.es, {cls, ecls, flags, label:'Graph', key:[['cur', 'current call'], ['seen', 'waiting on the call stack'], ['good', 'edge that found a new node']]})}<p class="lx-note">call stack: ${s.st.length ? s.st.map(x=> `<b>${x}</b>`).join(' → ') : '<b>empty</b>'}</p>${lxOut('Order', s.order, {keys:s.order.map(x=> 'o' + x)})}${scFly(s.fly)}</div>`;
  },
  maxN:1000,
  gen:n=> ({edges:dsRange(n - 1).map(i=> ['v' + i, 'v' + (i + 1)]).concat(n < 2 ? [['v0', 'w']] : []), start:'v0'}),
  count:I=>{ const ns = gxNames(I.edges), g = gxAdj(ns, I.edges), seen = new Set([I.start]), stack = [[I.start, 0]]; let c = 0;
    while(stack.length){ const top = stack[stack.length - 1], [node, k] = top; if(k >= g[node].length){ stack.pop(); continue; } top[1]++; const x = g[node][k]; c++; if(!seen.has(x)){ seen.add(x); stack.push([x, 0]); } }
    return {edge:c}; },
});

/* ---------- Connected components ---------- */
export const GX_NODES = def => ({k:'nodes', label:'Nodes (spaces between)', type:'str', def, max:30, re:/^\s*[A-H](\s+[A-H]){0,7}\s*$/, reMsg:'use the letters A to H, separated by spaces'});
alDef({ id:'components', group:'Graphs', title:'Count connected components',
  blurb:'Walk from each node nobody has reached yet, marking everything you can reach. Each fresh start is a new island.',
  time:'O(V + E)', space:'O(V)', ops:'Edge checks', opk:'edge',
  cost:'Every node is pushed once and every edge checked from both ends: O(V + E), however many islands there are. The seen set and stack hold at most V names.',
  inputs:[GX_NODES('A B C D E F G H'), GX_E('A-B, B-C, D-E, F-G, G-H, F-H')],
  check:I=>{ const ns = lxTokens(I.nodes); if(new Set(ns).size!==ns.length) return 'Nodes: list each node once.'; const bad = gxNames(I.edges).filter(x=> !ns.includes(x)); return gxNoDup(I) || (bad.length ? `Edges: ${bad.join(', ')} is not in the node list.` : ''); },
  rand:()=>{ const ns = 'ABCDEFGH'.split(''), es = [], s = new Set(); for(let i = 0; i < 6; i++){ const a = ns[Math.floor(Math.random()*8)], b = ns[Math.floor(Math.random()*8)], k = a < b ? a + b : b + a; if(a!==b && !s.has(k)){ s.add(k); es.push([a, b]); } } if(!es.length) es.push(['A', 'B']); return {nodes:ns.join(' '), edges:gxStr(es)}; },
  src:`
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
  call: I=> `nodes = [${lxTokens(I.nodes).map(x=> `"${x}"`).join(', ')}]\nedges = ${gxPyE(I.edges)}\ngraph = {n: [] for n in nodes}\nfor a, b in edges:\n    graph[a].append(b)\n    graph[b].append(a)\nprint(count_components(graph))`,
  java:`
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
  jcall: I=> `Map<String, List<String>> graph = new LinkedHashMap<>(); for (String n : new String[]{${lxTokens(I.nodes).map(x=> `"${x}"`).join(', ')}}) graph.put(n, new ArrayList<>()); for (String[] e : ${gxJE(I.edges)}) { graph.get(e[0]).add(e[1]); graph.get(e[1]).add(e[0]); } System.out.println(countComponents(graph));`,
  pseudo:`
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
  trace(I, T){
    const ns = lxTokens(I.nodes), g = gxAdj(ns, I.edges), seen = new Set(), grp = {}; let groups = 0, stack = [], act = null, start = null, nb = null, fly = null;
    const V = (x={})=> Object.assign({ns, es:I.edges, grp:Object.assign({}, grp), stack:[...stack], act, start, nb, fly, groups}, x);
    const vars = ()=> ({start:start || '—', groups, stack:gxSL(stack)});
    T.s('init', 'Nothing is seen yet, and no islands are counted.', vars(), V());
    for(const s of ns){
      start = s; act = null; nb = null;
      T.s('loop', `Next node in the list: ${s}.`, vars(), V());
      T.s('skip', seen.has(s) ? `${s} was already reached from an earlier island. Skip it.` : `${s} has not been reached: it starts a new island.`, vars(), V());
      if(seen.has(s)) continue;
      groups++; seen.add(s); grp[s] = groups - 1; stack = [s]; T.op('push');
      T.s('new', `Island number ${groups}. Put ${s} on the stack and colour everything reachable from it.`, vars(), V());
      while(stack.length){
        act = stack.pop(); T.op('pop'); nb = null;
        fly = [{from:'st' + act, to:'g' + act, text:act}];
        T.s('pop', `Take ${act} off the stack and look at its neighbours.`, vars(), V());
        fly = null;
        for(const x of g[act]){ nb = x; T.op('edge'); const fresh = !seen.has(x);
          T.s('check', fresh ? `${x} is new: it belongs to island ${groups}.` : `${x} is already marked.`, vars(), V({skip:!fresh}));
          if(fresh){ seen.add(x); grp[x] = groups - 1; stack.push(x); T.op('push'); fly = [{from:'g' + x, to:'st' + x, text:x}]; T.s('push', `Mark ${x} and push it.`, vars(), V()); fly = null; } }
        nb = null;
      }
      act = null;
    }
    start = null;
    T.s('ret', `Every node has an island: ${groups} in all.`, vars(), V());
    T.s('call', `print shows <b>${groups}</b>.`, vars(), V());
    return String(groups);
  },
  view(s){
    const cls = {}, ecls = {}, flags = {}, sub = {};
    Object.entries(s.grp).forEach(([x, k])=>{ cls[x] = 'g' + (k % 4); sub[x] = 'island ' + (k + 1); });
    if(s.act){ cls[s.act] += ' cur'; flags[s.act] = ['node']; }
    if(s.start && !s.act) flags[s.start] = ['start'];
    if(s.act && s.nb) ecls[s.act + '|' + s.nb] = s.skip ? 'dim' : 'on';
    return `<div class="lx-wrap"><p class="lx-note">islands found: <b>${s.groups}</b></p>${gxScene(s.ns, s.es, {cls, ecls, flags, sub, label:'Graph coloured by island'})}${lxTray('Stack', s.stack, {keys:s.stack.map(x=> 'st' + x), sub:'top on the right', noIdx:true, small:1})}${scFly(s.fly)}</div>`;
  },
  maxN:1000,
  gen:n=> ({nodes:dsRange(n).map(i=> 'v' + i).join(' '), edges:dsRange(Math.floor(n/2)).map(i=> ['v' + 2*i, 'v' + (2*i + 1)])}),
  count:I=>{ const ns = lxTokens(I.nodes), g = gxAdj(ns, I.edges), seen = new Set(); let edge = 0, push = 0, pop = 0;
    for(const s of ns){ if(seen.has(s)) continue; seen.add(s); const st = [s]; push++; while(st.length){ const x = st.pop(); pop++; for(const y of g[x]){ edge++; if(!seen.has(y)){ seen.add(y); st.push(y); push++; } } } }
    const r = {push, pop}; if(edge) r.edge = edge; return r; },
});

/* ---------- Cycle detection in an undirected graph ---------- */
alDef({ id:'graph-cycle', group:'Graphs', title:'Does the graph have a cycle?',
  blurb:'Walk deep from each node. If you reach a node you have already seen, and it is not the node you just came from, there is a loop.',
  time:'O(V + E)', space:'O(V)', ops:'Edge checks', opk:'edge',
  cost:'Each node is visited once and each edge checked at most twice: O(V + E). It can stop at the first loop it finds.',
  inputs:[GX_E('A-B, B-C, C-D, D-B, D-E')],
  check:I=> gxNoDup(I),
  rand:()=>{ const es = gxRand(6, Math.random() < .5 ? 5 : 7); return {edges:gxStr(es)}; },
  src:`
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
  call: I=> `edges = ${gxPyE(I.edges)}\n${GX_PY_BUILD}\nprint(has_cycle(graph))`,
  java:`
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
  jcall: I=> `System.out.println(hasCycle(build(${gxJE(I.edges)})) ? "True" : "False");`,
  pseudo:`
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
  trace(I, T){
    const ns = gxNames(I.edges), g = gxAdj(ns, I.edges), seen = new Set(), st = [], tree = []; let act = null, nb = null, loop = null;
    const V = (x={})=> Object.assign({es:I.edges, seen:[...seen], st:[...st], tree:[...tree], act, nb, loop}, x);
    const vars = ()=> ({node:act || '—', parent: st.length > 1 ? st[st.length - 2] : 'None', nb:nb || '—'});
    T.s('init', 'Nothing is seen yet.', vars(), V());
    const dfs = (node, parent)=>{
      act = node; st.push(node); seen.add(node); nb = null;
      T.s('visit', `Arrive at ${node}${parent ? ` from ${parent}` : ''}. Mark it seen.`, vars(), V());
      for(const x of g[node]){
        nb = x; act = node;
        T.s('nb', `Neighbour of ${node}: ${x}.`, vars(), V());
        T.op('edge');
        T.s('back', x===parent ? `${x} is where we just came from: that edge does not count as a loop.` : `${x} is not the node we came from.`, vars(), V());
        if(x===parent) continue;
        T.s('seen', seen.has(x) ? `${x} is already seen, and we reached it another way: there is a loop.` : `${x} is new.`, vars(), V());
        if(seen.has(x)){ loop = [node, x]; T.s('found', `Return True: the edge ${node}–${x} closes a loop.`, vars(), V()); return true; }
        tree.push(node + '|' + x);
        T.s('go', `Go deeper into ${x}.`, vars(), V());
        if(dfs(x, node)) return true;
        act = node;
      }
      nb = null;
      T.s('done', `No loop through ${node}'s branches. Go back.`, vars(), V());
      st.pop(); act = st.length ? st[st.length - 1] : null; return false;
    };
    let res = 'False';
    for(const s of ns){
      if(seen.has(s)) continue;
      act = null; nb = null;
      T.s('root', `${s} has not been seen: start a walk there.`, vars(), V());
      if(dfs(s, null)){ res = 'True'; break; }
    }
    if(res==='False'){ act = null; T.s('none', 'Every walk ended without meeting an old node: no loops.', vars(), V()); }
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const ns = gxNames(s.es), cls = {}, ecls = {}, flags = {};
    s.seen.forEach(x=> cls[x] = 'done'); s.st.forEach(x=> cls[x] = 'seen'); if(s.act){ cls[s.act] = 'cur'; flags[s.act] = ['node']; }
    s.tree.forEach(k=> ecls[k] = 'good');
    if(s.loop){ ecls[s.loop[0] + '|' + s.loop[1]] = 'gone'; cls[s.loop[1]] = 'hit'; }
    else if(s.act && s.nb) ecls[s.act + '|' + s.nb] = 'on';
    return `<div class="lx-wrap">${gxScene(ns, s.es, {cls, ecls, flags, label:'Graph', key:[['good', 'path walked'], ['on', 'edge being checked']]})}<p class="lx-note">path from the start: ${s.st.length ? s.st.map(x=> `<b>${x}</b>`).join(' → ') : '<b>none</b>'}</p></div>`;
  },
  maxN:1000,
  gen:n=> ({edges:dsRange(Math.max(1, n - 1)).map(i=> ['v' + i, 'v' + (i + 1)])}),
  count:I=>{ const ns = gxNames(I.edges), g = gxAdj(ns, I.edges), seen = new Set(); let c = 0;
    const dfs = (s)=>{ const st = [[s, null, 0]]; seen.add(s);
      while(st.length){ const top = st[st.length - 1], [node, parent] = top; if(top[2] >= g[node].length){ st.pop(); continue; } const x = g[node][top[2]++]; c++;
        if(x===parent) continue; if(seen.has(x)) return true; seen.add(x); st.push([x, node, 0]); } return false; };
    for(const s of ns){ if(seen.has(s)) continue; if(dfs(s)) break; }
    return {edge:c}; },
});

/* ---------- Topological sort (Kahn) ---------- */
alDef({ id:'topo-sort', group:'Graphs', title:'Topological sort',
  blurb:'Order tasks so every task comes after the ones it depends on. Count each task\'s unmet prerequisites; whatever has none can go now, and finishing it frees others.',
  time:'O(V + E)', space:'O(V)', ops:'Edge checks', opk:'edge',
  cost:'Each task enters the queue once and each arrow is followed once when its task finishes: O(V + E). If some tasks never reach zero, they wait on each other in a loop and no order exists.',
  inputs:[{k:'edges', label:'Arrows (A-B means A comes before B)', type:'edges', def:'A-C, B-C, B-D, C-E, D-E, E-F', min:1, max:12}],
  check:I=> gxNoDup(I),
  rand:()=>{ const ns = dsShuffle('ABCDEFG'.split('')), es = [], s = new Set(); for(let i = 0; i < 8; i++){ const p = Math.floor(Math.random()*6), q = p + 1 + Math.floor(Math.random()*(6 - p)); const k = ns[p] + ns[q]; if(!s.has(k)){ s.add(k); es.push([ns[p], ns[q]]); } } return {edges:gxStr(es)}; },
  src:`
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
  call: I=> `edges = ${gxPyE(I.edges)}\ngraph, indeg = {}, {}\nfor a, b in edges:\n    graph.setdefault(a, []).append(b)\n    graph.setdefault(b, [])\n    indeg.setdefault(a, 0)\n    indeg[b] = indeg.get(b, 0) + 1\nprint(topo(graph, indeg))`,
  java:`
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
  jcall: I=> `Map<String, List<String>> graph = new LinkedHashMap<>(); Map<String, Integer> indeg = new HashMap<>(); for (String[] e : ${gxJE(I.edges)}) { graph.computeIfAbsent(e[0], k -> new ArrayList<>()).add(e[1]); graph.computeIfAbsent(e[1], k -> new ArrayList<>()); indeg.putIfAbsent(e[0], 0); indeg.put(e[1], indeg.getOrDefault(e[1], 0) + 1); } List<String> r = topo(graph, indeg); System.out.println(r == null ? "None" : show(r));`,
  pseudo:`
function topo(graph, indeg)
    queue ← every task with no prerequisites #@init
    while the queue is not empty             #@loop
        take a task from the front, add it to the order   #@pop
        for each task it unlocks
            one fewer prerequisite left      #@dec
            if none are left: add it to the queue    #@zero
    return the order, or nothing if some were stuck  #@ret

print topo(graph, indeg)                     #@call`,
  trace(I, T){
    const ns = gxNames(I.edges), g = gxAdj(ns, I.edges, true), indeg = {}; ns.forEach(n=> indeg[n] = 0); I.edges.forEach(([, b])=> indeg[b]++);
    const order = []; let q = ns.filter(n=> indeg[n]===0), act = null, nb = null, fly = null;
    const V = (x={})=> Object.assign({es:I.edges, indeg:Object.assign({}, indeg), q:[...q], order:[...order], act, nb, fly}, x);
    const vars = ()=> ({queue:gxSL(q), order:gxSL(order), node:act || '—'});
    T.s('init', q.length ? `${q.join(', ')} ${q.length > 1 ? 'have' : 'has'} no prerequisites: ${q.length > 1 ? 'they can' : 'it can'} start now.` : 'Every task waits for another one: nothing can start.', vars(), V());
    for(;;){
      T.s('loop', q.length ? `${q.length} task${q.length > 1 ? 's' : ''} ready.` : 'No task is ready.', vars(), V());
      if(!q.length) break;
      act = q.shift(); order.push(act); nb = null;
      fly = [{from:'q' + act, to:'o' + act, text:act}];
      T.s('pop', `Do ${act}. It is number ${order.length} in the order.`, vars(), V());
      fly = null;
      for(const x of g[act]){ nb = x; indeg[x]--; T.op('edge');
        T.s('dec', `${act} was holding up ${x}: ${x} now waits for ${indeg[x]} more.`, vars(), V());
        if(indeg[x]===0) q.push(x);
        fly = indeg[x]===0 ? [{from:'g' + x, to:'q' + x, text:x}] : null;
        T.s('zero', indeg[x]===0 ? `${x} has nothing left to wait for: it joins the queue.` : `${x} still waits.`, vars(), V());
        fly = null; }
      act = null; nb = null;
    }
    const ok = order.length===ns.length, res = ok ? gxSL(order) : 'None';
    T.s('ret', ok ? 'Every task is in the order.' : `${ns.filter(x=> !order.includes(x)).join(', ')} never got free: they wait on each other in a loop.`, vars(), V());
    T.s('call', `print shows <b>${esc(res)}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const ns = gxNames(s.es), cls = {}, ecls = {}, sub = {}, flags = {};
    ns.forEach(n=>{ sub[n] = s.order.includes(n) ? 'done' : 'waits ' + s.indeg[n]; if(s.order.includes(n)) cls[n] = 'done'; else if(s.q.includes(n)) cls[n] = 'val'; });
    s.es.forEach(([a, b])=>{ if(s.order.includes(a)) ecls[a + '|' + b] = 'dim'; });
    if(s.act){ cls[s.act] = 'cur'; flags[s.act] = ['doing']; if(s.nb) ecls[s.act + '|' + s.nb] = 'on'; }
    return `<div class="lx-wrap">${gxScene(ns, s.es, {cls, ecls, sub, flags, directed:true, label:'Tasks and what must come first'})}${lxTray('Ready queue', s.q, {keys:s.q.map(x=> 'q' + x), sub:'front on the left', noIdx:true, small:1})}${lxOut('Order', s.order, {keys:s.order.map(x=> 'o' + x)})}${scFly(s.fly)}</div>`;
  },
  maxN:1000,
  gen:n=> ({edges:dsRange(Math.max(1, n - 1)).map(i=> ['v' + i, 'v' + (i + 1)])}),
  count:I=> ({edge:I.edges.length}),
});

/* ---------- Dijkstra ---------- */
export const gxDistStr = d => '[' + gxOrd(Object.keys(d)).map(k=> `('${k}', ${d[k]})`).join(', ') + ']';
export const GX_J_DIST = 'static String showDist(Map<String, Integer> d) { StringBuilder sb = new StringBuilder("["); int i = 0; for (String k : new TreeMap<>(d).keySet()) sb.append(i++ > 0 ? ", " : "").append("(\'").append(k).append("\', ").append(d.get(k)).append(")"); return sb.append("]").toString(); }';
export const GX_J_WBUILD = `    static Map<String, List<String[]>> build(String[][] edges) {
        Map<String, List<String[]>> g = new LinkedHashMap<>();
        for (String[] e : edges) {
            g.computeIfAbsent(e[0], k -> new ArrayList<>()).add(new String[]{e[1], e[2]});
            g.computeIfAbsent(e[1], k -> new ArrayList<>()).add(new String[]{e[0], e[2]});
        }
        return g;
    }`;
export const GX_PY_WBUILD = `graph = {}
for a, b, w in edges:
    graph.setdefault(a, []).append((b, w))
    graph.setdefault(b, []).append((a, w))`;
alDef({ id:'dijkstra', group:'Graphs', title:'Dijkstra\'s shortest paths',
  blurb:'Always settle the closest node not yet settled, using a heap. From it, see whether going through it gives any neighbour a shorter route.',
  time:'O((V + E) log V)', space:'O(V + E)', ops:'Edge checks', opk:'edge',
  cost:'Each edge is relaxed at most twice (once from each end) and each successful relax pushes onto the heap: O(E log V) heap work, plus O(V log V) pops. Weights must not be negative: a settled node is never improved later.',
  inputs:[GX_WIN('A-B:4, A-C:2, B-C:1, B-D:5, C-D:8, C-E:10, D-E:2, D-F:6, E-F:3'), {k:'start', label:'Start', type:'name', def:'A'}],
  check:I=> gxWCheck(I) || (gxNames(gxW(I.edges)).includes(I.start) ? '' : `${I.start} is not in the graph.`),
  rand:()=>({edges:gxWRand(6, 8, 1, 9), start:'A'}),
  src:`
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
  call: I=> `edges = ${gxPyE(gxW(I.edges))}\n${GX_PY_WBUILD}\nprint(sorted(dijkstra(graph, "${I.start}").items()))`,
  java:`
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
  jcall: I=> `System.out.println(showDist(dijkstra(build(${gxJE(gxW(I.edges))}), "${I.start}")));`,
  pseudo:`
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
  trace(I, T){
    const es = gxW(I.edges), ns = gxNames(es), g = gxAdj(ns, es), dist = {[I.start]:0}, done = new Set(), pq = [], via = {}; let act = null, nb = null, nd = null, fly = null;
    const V = (x={})=> Object.assign({es, dist:Object.assign({}, dist), done:[...done], pq:pq.map(z=> ({t:z.k[0] + ' ' + z.k[1], id:z.id})), via:Object.assign({}, via), act, nb, nd, fly}, x);
    const vars = ()=> ({node:act || '—', nb:nb || '—', nd: nd==null ? '—' : nd, heap:'[' + pq.map(z=> `(${z.k[0]}, '${z.k[1]}')`).join(', ') + ']'});
    let pid = 0;
    hqPush(pq, {k:[0, I.start], id:'p' + pid++}, hqLt); T.op('push');
    T.s('init', `${I.start} is 0 away from itself. Everything else is unknown (∞) for now.`, vars(), V());
    while(pq.length){
      act = null; nb = null; nd = null;
      T.s('loop', `${pq.length} entr${pq.length > 1 ? 'ies' : 'y'} in the heap.`, vars(), V());
      const top = hqPop(pq, hqLt); T.op('pop'); const [d, node] = top.k; act = node;
      fly = [{from:'hp' + top.id, to:'g' + node, text:String(d)}];
      T.s('pop', `The closest entry is ${node} at ${d}.`, vars(), V());
      fly = null;
      T.s('stale', done.has(node) ? `${node} was already settled with a shorter distance. This entry is out of date: skip it.` : `${node} has not been settled before, so this is the first and shortest time we reach it.`, vars(), V());
      if(done.has(node)) continue;
      done.add(node);
      T.s('settle', `Settle ${node} at ${d}: nothing can reach it more cheaply, because every other entry is at least ${d} away already.`, vars(), V());
      for(const [x, w] of g[node]){
        nb = x; nd = d + w;
        T.s('relax', `Through ${node}, ${x} would be ${d} + ${w} = ${nd} away.`, vars(), V());
        T.op('edge'); const better = nd < (dist[x]==null ? Infinity : dist[x]);
        T.s('cmp', better ? `${nd} is better than ${dist[x]==null ? '∞' : dist[x]}.` : `${nd} is not better than ${dist[x]}. Keep the old route.`, vars(), V({better}));
        if(better){ dist[x] = nd; via[x] = node; hqPush(pq, {k:[nd, x], id:'p' + pid}, hqLt); T.op('push');
          fly = [{from:'g' + x, to:'hpp' + pid, text:String(nd)}]; pid++;
          T.s('set', `${x} is now ${nd} away, via ${node}. Push (${nd}, ${x}) onto the heap.`, vars(), V()); fly = null; }
      }
    }
    act = null; nb = null; nd = null;
    const res = gxDistStr(dist);
    T.s('ret', 'The heap is empty: every node you can reach is settled.', vars(), V());
    T.s('call', `print shows <b>${esc(res)}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const ns = gxNames(s.es), cls = {}, ecls = {}, sub = {}, flags = {};
    ns.forEach(n=>{ sub[n] = s.dist[n]==null ? '∞' : String(s.dist[n]); if(s.done.includes(n)) cls[n] = 'done'; else if(s.dist[n]!=null) cls[n] = 'val'; });
    Object.entries(s.via).forEach(([x, p])=> ecls[p + '|' + x] = 'good');
    if(s.act){ cls[s.act] = (s.done.includes(s.act) ? 'done ' : '') + 'cur'; flags[s.act] = ['node']; if(s.nb) ecls[s.act + '|' + s.nb] = s.better===false ? 'dim' : 'on'; }
    return `<div class="lx-wrap">${gxScene(ns, s.es, {cls, ecls, sub, flags, label:'Weighted graph with the best distance so far under each node', key:[['box', 'settled'], ['good', 'best route so far']]})}${s.pq.length ? hpScene(s.pq, {w:54, gap:66, topName:'closest', label:'Heap of (distance, node)'}) : '<p class="lx-note">the heap is empty</p>'}${scFly(s.fly)}</div>`;
  },
  count:I=>{ const es = gxW(I.edges), ns = gxNames(es), g = gxAdj(ns, es), dist = {[I.start]:0}, done = new Set(), pq = []; let edge = 0, push = 1, pop = 0;
    hqPush(pq, {k:[0, I.start]}, hqLt);
    while(pq.length){ const [d, node] = hqPop(pq, hqLt).k; pop++; if(done.has(node)) continue; done.add(node); for(const [x, w] of g[node]){ edge++; const nd = d + w; if(nd < (dist[x]==null ? Infinity : dist[x])){ dist[x] = nd; hqPush(pq, {k:[nd, x]}, hqLt); push++; } } }
    return {edge, push, pop}; },
});

/* ---------- Bellman-Ford ---------- */
export const GX_J_RDIST = 'static String showDist(Map<String, Integer> d) { StringBuilder sb = new StringBuilder("["); int i = 0; for (String k : new TreeMap<>(d).keySet()) { if (d.get(k) == Integer.MAX_VALUE) continue; sb.append(i++ > 0 ? ", " : "").append("(\'").append(k).append("\', ").append(d.get(k)).append(")"); } return sb.append("]").toString(); }';
alDef({ id:'bellman-ford', group:'Graphs', title:'Bellman-Ford shortest paths',
  blurb:'Go over every arrow again and again, improving any distance you can. After V − 1 rounds the distances are final, even with negative weights. One more round that still improves means a loop that keeps getting cheaper.',
  time:'O(V · E)', space:'O(V)', ops:'Edge checks', opk:'edge',
  cost:'Up to V − 1 rounds, each checking all E arrows: O(V · E), plus one more round to look for a negative loop. Slower than Dijkstra, but it handles negative weights and can stop early when a round changes nothing.',
  inputs:[GX_WIN('A-B:4, A-C:5, B-D:3, C-B:-3, D-E:2, C-E:6', true), {k:'start', label:'Start', type:'name', def:'A'}],
  check:I=> gxWCheck(I, true) || (gxNames(gxW(I.edges)).includes(I.start) ? '' : `${I.start} is not in the graph.`),
  rand:()=>({edges:gxWRand(5, 7, -2, 8), start:'A'}),
  src:`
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
  call: I=> `edges = ${gxPyE(gxW(I.edges))}\nnodes = []\nfor a, b, w in edges:\n    for n in (a, b):\n        if n not in nodes:\n            nodes.append(n)\ndist = bellman_ford(nodes, edges, "${I.start}")\nprint(None if dist is None else [(n, d) for n, d in sorted(dist.items()) if d != float("inf")])`,
  java:`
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
  jcall: I=> `String[][] edges = ${gxJE(gxW(I.edges))}; List<String> nodes = new ArrayList<>(); for (String[] e : edges) for (String n : new String[]{e[0], e[1]}) if (!nodes.contains(n)) nodes.add(n); Map<String, Integer> dist = bellmanFord(nodes, edges, "${I.start}"); System.out.println(dist == null ? "None" : showDist(dist));`,
  pseudo:`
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
  trace(I, T){
    const es = gxW(I.edges), ns = gxNames(es), dist = {}; ns.forEach(n=> dist[n] = Infinity); dist[I.start] = 0;
    let round = 0, at = -1, phase = 'run', better = null; const via = {};
    const V = (x={})=> Object.assign({es, dist:Object.fromEntries(Object.entries(dist).map(([k, v])=> [k, v===Infinity ? null : v])), round, at, phase, better, via:Object.assign({}, via)}, x);
    const f = v => v===Infinity ? '∞' : String(v);
    const vars = ()=> ({round: phase==='run' ? round : 'check', arrow: at < 0 ? '—' : `${es[at][0]} → ${es[at][1]} (${es[at][2]})`});
    T.s('init', `${I.start} starts at 0, every other node at ∞.`, vars(), V());
    let res = null;
    for(round = 1; round <= ns.length - 1; round++){
      at = -1; better = null;
      T.s('round', `Round ${round} of at most ${ns.length - 1}: try every arrow once.`, vars(), V());
      let changed = false;
      for(let i = 0; i < es.length; i++){ const [a, b, w] = es[i]; at = i; T.op('edge');
        better = dist[a] + w < dist[b];
        T.s('cmp', dist[a]===Infinity ? `${a} has no route yet, so ${a} → ${b} cannot help.` : `${a} → ${b}: ${f(dist[a])} + (${w}) = ${dist[a] + w}, ${better ? 'better than' : 'not better than'} ${f(dist[b])}.`, vars(), V());
        if(better){ dist[b] = dist[a] + w; via[b] = a; changed = true; T.s('set', `${b} is now ${dist[b]} away, via ${a}.`, vars(), V()); } }
      at = -1; better = null;
      T.s('early', changed ? 'Something improved this round, so keep going.' : 'Nothing improved this round: the distances are final. Stop early.', vars(), V());
      if(!changed) break;
    }
    phase = 'check'; round = ns.length;
    let neg = false;
    for(let i = 0; i < es.length; i++){ const [a, b, w] = es[i]; at = i; T.op('edge'); better = dist[a] + w < dist[b];
      T.s('neg', better ? `${a} → ${b} could still improve ${b}. After V − 1 rounds that only happens around a loop whose weights add up to less than 0.` : `${a} → ${b} cannot improve anything.`, vars(), V());
      if(better){ neg = true; T.s('bad', 'Return None: there is no shortest path, because going round the loop keeps making it shorter.', vars(), V()); break; } }
    at = -1; better = null;
    if(!neg){ T.s('ret', 'No arrow can improve anything: the distances are the shortest.', vars(), V());
      res = '[' + gxOrd(ns).filter(n=> dist[n]!==Infinity).map(n=> `('${n}', ${dist[n]})`).join(', ') + ']'; }
    else res = 'None';
    T.s('call', `print shows <b>${esc(res)}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const ns = gxNames(s.es), cls = {}, ecls = {}, sub = {};
    ns.forEach(n=>{ sub[n] = s.dist[n]==null ? '∞' : String(s.dist[n]); if(s.dist[n]!=null) cls[n] = 'done'; });
    Object.entries(s.via).forEach(([b, a])=> ecls[a + '|' + b] = 'good');
    if(s.at >= 0){ const [a, b] = s.es[s.at]; ecls[a + '|' + b] = s.better ? (s.phase==='check' ? 'gone' : 'on') : 'p'; cls[b] = (cls[b] || '') + (s.better ? ' val' : ''); cls[a] = (cls[a] || '') + ' cur'; }
    const tape = alCells(s.es.map(e=> `${e[0]}→${e[1]}`), {cls: s.at >= 0 ? {[s.at]:'cur'} : {}, label:'Arrows, checked in this order every round', small:1});
    return `<div class="lx-wrap"><p class="lx-note">${s.phase==='run' ? `round <b>${s.round}</b>` : 'final check for a negative loop'}</p>${gxScene(ns, s.es, {cls, ecls, sub, directed:true, label:'Weighted arrows with the best distance so far under each node'})}${tape}</div>`;
  },
  count:I=>{ const es = gxW(I.edges), ns = gxNames(es), dist = {}; ns.forEach(n=> dist[n] = Infinity); dist[I.start] = 0; let edge = 0;
    for(let r = 1; r <= ns.length - 1; r++){ let ch = false; for(const [a, b, w] of es){ edge++; if(dist[a] + w < dist[b]){ dist[b] = dist[a] + w; ch = true; } } if(!ch) break; }
    for(const [a, b, w] of es){ edge++; if(dist[a] + w < dist[b]) break; }
    return {edge}; },
});

/* ---------- Floyd-Warshall ---------- */
export const FW_RE = /^\s*[A-E]-[A-E]:\d{1,2}(\s*,\s*[A-E]-[A-E]:\d{1,2}){0,11}\s*$/;
alDef({ id:'floyd', group:'Graphs', title:'Floyd-Warshall: every shortest path',
  blurb:'A table of the best known distance between every pair. Allow one more node, k, as a stop-over: any pair that is cheaper going through k gets updated. After every node has had a turn, the table is complete.',
  time:'O(V³)', space:'O(V²)', ops:'Comparisons', opk:'cmp',
  cost:'Three nested loops over the V nodes: V³ comparisons, whatever the edges. The table has V² cells. Good for small, dense graphs when you need all pairs at once.',
  inputs:[{k:'edges', label:'Arrows with weights (A-B:4, letters A to E)', type:'str', def:'A-B:3, B-C:2, A-C:8, C-D:1, D-A:2, B-D:7', max:120, re:FW_RE, reMsg:'write each arrow like A-B:4, using the letters A to E and weights from 0 to 99'}],
  check:I=> gxWCheck(I),
  rand:()=>{ const ns = 'ABCD'.split(''), es = [], s = new Set(); for(let i = 0; i < 6; i++){ const a = ns[Math.floor(Math.random()*4)], b = ns[Math.floor(Math.random()*4)], k = a < b ? a + b : b + a; if(a!==b && !s.has(k)){ s.add(k); es.push([a, b, 1 + Math.floor(Math.random()*9)]); } } if(!es.length) es.push(['A', 'B', 3]); return {edges:gxStr(es)}; },
  src:`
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
  call: I=> `names = ${gxSL(gxNames(gxW(I.edges))).replace(/'/g, '"')}\nedges = ${gxPyE(gxW(I.edges))}\nprint(floyd(names, edges))`,
  java:`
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
  jcall: I=> `System.out.println(show(floyd(List.of(${gxNames(gxW(I.edges)).map(n=> `"${n}"`).join(', ')}), ${gxJE(gxW(I.edges))})));`,
  pseudo:`
function floyd(names, edges)
    d ← 0 on the diagonal, the arrow weights, ∞ elsewhere    #@init
    for each stop-over node k                #@k
        for every pair (i, j)
            if going i → k → j is shorter
                d[i][j] ← d[i][k] + d[k][j]  #@set
    return d                                 #@ret

print the table                              #@call`,
  trace(I, T){
    const es = gxW(I.edges), ns = gxNames(es), n = ns.length, d = ns.map((_, i)=> ns.map((_, j)=> i===j ? 0 : Infinity));
    es.forEach(([a, b, w])=>{ d[ns.indexOf(a)][ns.indexOf(b)] = w; });
    let k = null, cell = null, fresh = [];
    const V = (x={})=> Object.assign({es, ns, d:d.map(r=> r.map(v=> v===Infinity ? null : v)), k, cell, fresh:[...fresh]}, x);
    const f = v => v===Infinity ? '∞' : String(v);
    const vars = ()=> ({k: k==null ? '—' : ns[k], cell: cell ? `${ns[cell[0]]} → ${ns[cell[1]]}` : '—'});
    T.s('init', 'Start with the arrows themselves: 0 from a node to itself, the weight where there is an arrow, ∞ where there is none.', vars(), V());
    for(k = 0; k < n; k++){
      cell = null; fresh = [];
      T.s('k', `Allow ${ns[k]} as a stop-over. Check every pair: is going through ${ns[k]} shorter? (row ${ns[k]} and column ${ns[k]} are the two halves of that trip)`, vars(), V());
      for(let i = 0; i < n; i++) for(let j = 0; j < n; j++){
        T.op('cmp');
        if(d[i][k] + d[k][j] < d[i][j]){ const was = d[i][j]; d[i][j] = d[i][k] + d[k][j]; T.op('dp'); cell = [i, j]; fresh.push(i + '-' + j);
          T.s('set', `${ns[i]} → ${ns[k]} → ${ns[j]} costs ${f(d[i][k])} + ${f(d[k][j])} = ${d[i][j]}, better than ${f(was)}.`, vars(), V()); }
      }
    }
    k = null; cell = null; fresh = [];
    const res = '[' + d.map(r=> '[' + r.map(v=> v===Infinity ? 'inf' : String(v)).join(', ') + ']').join(', ') + ']';
    T.s('ret', 'Every node has been a stop-over: each cell now holds the shortest distance from its row to its column.', vars(), V());
    T.s('call', `print shows <b>${res}</b>.`, vars(), V());
    return res;
  },
  view(s){
    const head = `<div class="lx-rowl"><i></i>${alCells(s.ns, {noIdx:1, small:1, label:'to', cls:Object.fromEntries(s.ns.map((_, j)=> [j, j===s.k ? 'cur' : 'dim']))})}</div>`;
    const rows = s.d.map((row, r)=>{ const cls = {};
      row.forEach((_, c)=>{ if(s.k!=null && (r===s.k || c===s.k)) cls[c] = 'seen'; if(s.fresh.includes(r + '-' + c)) cls[c] = 'found'; });
      if(s.cell && s.cell[0]===r){ cls[s.cell[1]] = 'found cur'; if(s.k!=null){ cls[s.k] = 'from'; } }
      if(s.cell && s.k!=null && r===s.k) cls[s.cell[1]] = 'from';
      return `<div class="lx-rowl"><i>${esc(s.ns[r])}</i>${alCells(row.map(v=> v==null ? '∞' : v), {cls, keys:row.map((_, c)=> `fw${r}-${c}`), noIdx:1, small:1, label:'From ' + s.ns[r]})}</div>`; });
    const cls = {}; if(s.k!=null) cls[s.ns[s.k]] = 'cur'; if(s.cell){ cls[s.ns[s.cell[0]]] = (cls[s.ns[s.cell[0]]] || '') + ' val'; cls[s.ns[s.cell[1]]] = (cls[s.ns[s.cell[1]]] || '') + ' val'; }
    return `<div class="lx-wrap">${gxScene(s.ns, s.es, {cls, directed:true, label:'Weighted arrows', scale:.7})}<p class="lx-note">${s.k==null ? 'distance table (rows: from, columns: to)' : `stop-over: <b>${s.ns[s.k]}</b>`}</p><div class="lx-grid">${head}${rows.join('')}</div></div>`;
  },
  count:I=>{ const es = gxW(I.edges), ns = gxNames(es), n = ns.length, d = ns.map((_, i)=> ns.map((_, j)=> i===j ? 0 : Infinity)); es.forEach(([a, b, w])=>{ d[ns.indexOf(a)][ns.indexOf(b)] = w; }); let dp = 0;
    for(let k = 0; k < n; k++) for(let i = 0; i < n; i++) for(let j = 0; j < n; j++) if(d[i][k] + d[k][j] < d[i][j]){ d[i][j] = d[i][k] + d[k][j]; dp++; }
    const r = {cmp:n*n*n}; if(dp) r.dp = dp; return r; },
});

/* ---------- Union-Find ---------- */
/* draw a union-find forest: roots in a row at the top, each node under its parent */
export function ufScene(names, parent, o={}){
  const kids = {}; names.forEach(n=> kids[n] = []); names.forEach(n=>{ if(parent[n]!==n) kids[parent[n]].push(n); });
  const pos = {}; let col = 0, dmax = 0; const GAP = 62, DY = 78, X0 = 40, Y0 = 40;
  const go = (n, d)=>{ dmax = Math.max(dmax, d); if(!kids[n].length){ pos[n] = [X0 + col*GAP, Y0 + d*DY]; col++; return; } kids[n].forEach(c=> go(c, d + 1)); pos[n] = [(pos[kids[n][0]][0] + pos[kids[n][kids[n].length - 1]][0])/2, Y0 + d*DY]; };
  names.filter(n=> parent[n]===n).forEach(r=>{ go(r, 0); col += .4; });
  const nodes = names.map(n=> ({id:'u' + n, k:'g' + n, x:pos[n][0], y:pos[n][1], t:n, kind:'box', w:42, h:42, cls:'tn ' + ((o.cls || {})[n] || ''), flags:(o.flags || {})[n] || [], top: parent[n]===n ? 'root' : ''}));
  const links = names.filter(n=> parent[n]!==n).map(n=> ({a:'u' + n, b:'u' + parent[n], cls:(o.lcls || {})[n] || ''}));
  return lxScene(nodes, links, {w:Math.max(220, X0*2 + (col - 1)*GAP), h:Y0 + dmax*DY + 60, label:o.label || 'Union-find forest: each arrow points to the parent'});
}
alDef({ id:'union-find', group:'Graphs', title:'Union-find: merge groups',
  blurb:'Every node points to a parent; a group is all the nodes that lead to the same root. find follows the arrows to the root (and shortens them on the way); union points one root at the other.',
  time:'about O(1) per operation (amortised)', space:'O(V)', ops:'Pointer changes', opk:'flip',
  cost:'find walks up to the root; path halving re-points nodes on the way so later walks are shorter. With halving alone, a run of operations averages O(log V) each; adding union by size brings it down to almost O(1). Memory: one parent per node.',
  inputs:[GX_NODES('A B C D E F G'), {k:'edges', label:'Pairs to join', type:'edges', def:'A-B, C-D, B-D, E-F, A-C, F-G', min:1, max:10}],
  check:I=>{ const ns = lxTokens(I.nodes); if(new Set(ns).size!==ns.length) return 'Nodes: list each node once.'; const bad = gxNames(I.edges).filter(x=> !ns.includes(x)); return bad.length ? `Pairs: ${bad.join(', ')} is not in the node list.` : ''; },
  rand:()=>{ const ns = 'ABCDEFG'.split(''), es = []; for(let i = 0; i < 5; i++){ const a = ns[Math.floor(Math.random()*7)]; let b = ns[Math.floor(Math.random()*7)]; if(a===b) b = ns[(ns.indexOf(a) + 1) % 7]; es.push([a, b]); } return {nodes:ns.join(' '), edges:gxStr(es)}; },
  src:`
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
  call: I=> `nodes = [${lxTokens(I.nodes).map(x=> `"${x}"`).join(', ')}]\npairs = ${gxPyE(I.edges)}\nparent = {n: n for n in nodes}\ngroups = len(nodes)\nfor a, b in pairs:\n    if union(parent, a, b):\n        groups -= 1\nprint(groups)`,
  java:`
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
  jcall: I=> `String[] nodes = {${lxTokens(I.nodes).map(x=> `"${x}"`).join(', ')}}; Map<String, String> parent = new HashMap<>(); for (String n : nodes) parent.put(n, n); int groups = nodes.length; for (String[] p : ${gxJE(I.edges)}) if (union(parent, p[0], p[1])) groups--; System.out.println(groups);`,
  pseudo:`
function find(x)
    while x is not its own parent            #@walk
        point x at its grandparent, move up  #@halve
    return x: the root                       #@root

function union(a, b)
    ra ← find(a), rb ← find(b)               #@find
    if ra = rb: already together, return false    #@same
    point ra at rb, return true              #@link

join every pair, counting the groups that merge   #@call`,
  trace(I, T){
    const ns = lxTokens(I.nodes), parent = {}; ns.forEach(n=> parent[n] = n); let groups = ns.length, pair = null, x = null, hot = null, roots = null;
    const V = (y={})=> Object.assign({ns, parent:Object.assign({}, parent), pair, x, hot, roots, groups}, y);
    const vars = ()=> ({pair: pair ? `(${pair[0]}, ${pair[1]})` : '—', x:x || '—', groups});
    const find = (s, who)=>{
      x = s;
      for(;;){
        const top = parent[x]===x;
        T.s('walk', top ? `${x} points to itself: it is the root of ${who}'s group.` : `${x} points to ${parent[x]}: not the root yet.`, vars(), V());
        if(top) break;
        const gp = parent[parent[x]];
        if(gp!==parent[x]){ parent[x] = gp; T.op('flip'); hot = x; } else hot = null;
        T.s('halve', hot ? `Shortcut: point ${x} at its grandparent ${gp}, then step up to ${gp}.` : `${parent[x]} is the root, so step up to it.`, vars(), V());
        hot = null; x = parent[x];
      }
      T.s('root', `find(${s}) = ${x}.`, vars(), V());
      return x;
    };
    for(const [a, b] of I.edges){
      pair = [a, b]; roots = null; x = null;
      const ra = find(a, a), rb = find(b, b); roots = [ra, rb]; x = null;
      T.s('find', `${a} belongs to the group rooted at ${ra}; ${b} to the group rooted at ${rb}.`, vars(), V());
      T.s('same', ra===rb ? `Same root: ${a} and ${b} are already in one group.` : 'Different roots: two groups to merge.', vars(), V());
      if(ra===rb) continue;
      parent[ra] = rb; T.op('flip'); groups--; hot = ra;
      T.s('link', `Point root ${ra} at ${rb}. ${ra}'s whole group joins ${rb}'s. ${groups} group${groups > 1 ? 's' : ''} left.`, vars(), V());
      hot = null;
    }
    pair = null; roots = null; x = null;
    T.s('call', `print shows <b>${groups}</b>.`, vars(), V());
    return String(groups);
  },
  view(s){
    const cls = {}, flags = {}, lcls = {};
    if(s.pair){ cls[s.pair[0]] = 'val'; cls[s.pair[1]] = 'val'; }
    if(s.roots) s.roots.forEach(r=> cls[r] = 'hit');
    if(s.x){ cls[s.x] = 'cur'; flags[s.x] = ['x']; }
    if(s.hot) lcls[s.hot] = 'new on';
    return `<div class="lx-wrap"><p class="lx-note">${s.pair ? `joining <b>${s.pair[0]}</b> and <b>${s.pair[1]}</b> · ` : ''}groups: <b>${s.groups}</b></p>${ufScene(s.ns, s.parent, {cls, flags, lcls})}</div>`;
  },
  count:I=>{ const ns = lxTokens(I.nodes), p = {}; ns.forEach(n=> p[n] = n); let flip = 0;
    const find = x =>{ while(p[x]!==x){ const gp = p[p[x]]; if(gp!==p[x]){ p[x] = gp; flip++; } x = p[x]; } return x; };
    for(const [a, b] of I.edges){ const ra = find(a), rb = find(b); if(ra!==rb){ p[ra] = rb; flip++; } }
    return flip ? {flip} : {}; },
});

/* ---------- Prim ---------- */
export const hqHeapify = (h, lt)=>{ for(let i = (h.length >> 1) - 1; i >= 0; i--) hqUp(h, i, lt); };
alDef({ id:'prim', group:'Graphs', title:'Prim\'s minimum spanning tree',
  blurb:'Grow one tree from a start node. Keep every edge that leaves the tree in a heap, and always add the cheapest one that reaches a new node.',
  time:'O(E log E)', space:'O(E)', ops:'Edge checks', opk:'edge',
  cost:'Every edge can be pushed once from each end and popped once: O(E log E) heap work. An edge whose far end is already in the tree is thrown away when popped.',
  inputs:[GX_WIN('A-B:4, A-C:2, B-C:1, B-D:5, C-D:8, C-E:10, D-E:2, D-F:6, E-F:3'), {k:'start', label:'Start', type:'name', def:'A'}],
  check:I=> gxWCheck(I) || (gxNames(gxW(I.edges)).includes(I.start) ? '' : `${I.start} is not in the graph.`),
  rand:()=>({edges:gxWRand(6, 9, 1, 9), start:'A'}),
  src:`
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
  call: I=> `edges = ${gxPyE(gxW(I.edges))}\n${GX_PY_WBUILD}\nprint(prim(graph, "${I.start}"))`,
  java:`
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
  jcall: I=> `System.out.println(prim(build(${gxJE(gxW(I.edges))}), "${I.start}"));`,
  pseudo:`
function prim(graph, start)
    tree ← {start}, heap ← start's edges     #@init
    while the heap is not empty              #@loop
        (w, a, b) ← the cheapest edge        #@pop
        if b is already in the tree: skip    #@skip
        add b to the tree, total ← total + w #@take
        push b's edges that lead outside     #@push
    return total                             #@ret

print prim(graph, start)                     #@call`,
  trace(I, T){
    const es = gxW(I.edges), ns = gxNames(es), g = gxAdj(ns, es), seen = new Set([I.start]), tree = []; let total = 0, cur = null, fly = null, b = null;
    let pid = 0; const pq = g[I.start].map(([nb, w])=> ({k:[w, I.start, nb], id:'p' + pid++}));
    hqHeapify(pq, hqLt); T.op('push', pq.length);
    const V = (x={})=> Object.assign({es, seen:[...seen], tree:[...tree], total, cur, b, pq:pq.map(z=> ({t:`${z.k[0]} ${z.k[1]}${z.k[2]}`, id:z.id})), fly}, x);
    const vars = ()=> ({total, heap:'[' + pq.map(z=> `(${z.k[0]}, '${z.k[1]}', '${z.k[2]}')`).join(', ') + ']'});
    T.s('init', `The tree starts as just ${I.start}. Its ${pq.length} edges go into the heap, cheapest on top.`, vars(), V());
    for(;;){
      cur = null; b = null;
      T.s('loop', pq.length ? `${pq.length} edge${pq.length > 1 ? 's' : ''} in the heap.` : 'The heap is empty.', vars(), V());
      if(!pq.length) break;
      const t = hqPop(pq, hqLt); T.op('pop'); const [w, a, bb] = t.k; cur = [a, bb, w]; b = bb;
      T.s('pop', `The cheapest edge leaving the tree is ${a}–${bb} (${w}).`, vars(), V());
      T.op('edge');
      T.s('skip', seen.has(bb) ? `${bb} is already in the tree, so this edge would make a loop. Throw it away.` : `${bb} is not in the tree yet.`, vars(), V({dup:seen.has(bb)}));
      if(seen.has(bb)) continue;
      seen.add(bb); total += w; tree.push(a + '|' + bb);
      T.s('take', `Add ${bb} with edge ${a}–${bb}. The tree weighs ${total} so far.`, vars(), V());
      for(const [nb, w2] of g[bb]){ if(seen.has(nb)) continue; hqPush(pq, {k:[w2, bb, nb], id:'p' + pid}, hqLt); T.op('push');
        fly = [{from:'g' + nb, to:'hpp' + pid, text:String(w2)}]; pid++;
        T.s('push', `Edge ${bb}–${nb} (${w2}) now leaves the tree: push it.`, vars(), V()); fly = null; }
    }
    T.s('ret', `Every node reachable from ${I.start} is in the tree. Total weight ${total}.`, vars(), V());
    T.s('call', `print shows <b>${total}</b>.`, vars(), V());
    return String(total);
  },
  view(s){
    const ns = gxNames(s.es), cls = {}, ecls = {};
    s.seen.forEach(x=> cls[x] = 'done'); s.tree.forEach(k=> ecls[k] = 'good');
    if(s.cur){ ecls[s.cur[0] + '|' + s.cur[1]] = s.dup ? 'gone' : 'on'; cls[s.cur[1]] = (cls[s.cur[1]] || '') + ' cur'; }
    return `<div class="lx-wrap"><p class="lx-note">tree weight so far: <b>${s.total}</b></p>${gxScene(ns, s.es, {cls, ecls, label:'Weighted graph: the growing tree in green'})}${s.pq.length ? hpScene(s.pq, {w:56, gap:66, topName:'cheapest', label:'Heap of edges leaving the tree'}) : '<p class="lx-note">the heap is empty</p>'}${scFly(s.fly)}</div>`;
  },
  count:I=>{ const es = gxW(I.edges), ns = gxNames(es), g = gxAdj(ns, es), seen = new Set([I.start]); const pq = g[I.start].map(([nb, w])=> ({k:[w, I.start, nb]})); hqHeapify(pq, hqLt);
    let push = pq.length, pop = 0, edge = 0;
    while(pq.length){ const [, , b] = hqPop(pq, hqLt).k; pop++; edge++; if(seen.has(b)) continue; seen.add(b); for(const [nb, w2] of g[b]) if(!seen.has(nb)){ hqPush(pq, {k:[w2, b, nb]}, hqLt); push++; } }
    const r = {edge, pop}; if(push) r.push = push; return r; },
});

/* ---------- Kruskal ---------- */
alDef({ id:'kruskal', group:'Graphs', title:'Kruskal\'s minimum spanning tree',
  blurb:'Sort all edges from cheapest to dearest. Take each one unless its two ends are already connected; union-find answers that question quickly.',
  time:'O(E log E)', space:'O(V + E)', ops:'Edge checks', opk:'edge',
  cost:'Sorting the E edges costs O(E log E); each edge then costs two finds, almost O(1) each. The sorted copy of the edges takes E slots and the forest needs one parent per node: O(V + E) memory.',
  inputs:[GX_WIN('A-B:4, A-C:2, B-C:1, B-D:5, C-D:8, C-E:10, D-E:2, D-F:6, E-F:3')],
  check:I=> gxWCheck(I),
  rand:()=>({edges:gxWRand(6, 9, 1, 9)}),
  src:`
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
  call: I=> `edges = ${gxPyE(gxW(I.edges))}\nnames = []\nfor a, b, w in edges:\n    for n in (a, b):\n        if n not in names:\n            names.append(n)\nprint(kruskal(names, edges))`,
  java:`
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
  jcall: I=> `String[][] edges = ${gxJE(gxW(I.edges))}; List<String> names = new ArrayList<>(); for (String[] e : edges) for (String n : new String[]{e[0], e[1]}) if (!names.contains(n)) names.add(n); System.out.println(kruskal(names, edges));`,
  pseudo:`
function kruskal(names, edges)
    every node is its own group              #@init
    for each edge, cheapest first            #@pick
        if its ends are in different groups  #@cmp
            join the groups, keep the edge   #@take
    return the total weight                  #@ret

print kruskal(names, edges)                  #@call`,
  trace(I, T){
    const es = gxW(I.edges), ns = gxNames(es), parent = {}; ns.forEach(n=> parent[n] = n);
    const sorted = es.map(([a, b, w])=> [w, a, b]).sort((x, y)=> x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0) || (x[2] < y[2] ? -1 : x[2] > y[2] ? 1 : 0));
    const find = x =>{ while(parent[x]!==x){ parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
    const tree = [], dropped = []; let total = 0, at = -1, ok = null;
    const V = (x={})=> Object.assign({es, sorted, parent:Object.assign({}, parent), tree:[...tree], dropped:[...dropped], total, at, ok}, x);
    const vars = ()=> ({edge: at < 0 || at >= sorted.length ? '—' : `(${sorted[at].join(', ')})`.replace(/, ([A-H])/g, ", '$1'"), total});
    T.s('init', `Each of the ${ns.length} nodes starts in its own group. The ${es.length} edges are sorted, cheapest first.`, vars(), V());
    sorted.forEach(([w, a, b], i)=>{
      at = i; ok = null;
      T.s('pick', `Next cheapest edge: ${a}–${b} (${w}).`, vars(), V());
      const ra = find(a), rb = find(b); T.op('edge'); ok = ra!==rb;
      T.s('cmp', ok ? `${a} and ${b} are in different groups: this edge joins them without making a loop.` : `${a} and ${b} are already connected: this edge would make a loop. Skip it.`, vars(), V());
      if(ok){ parent[ra] = rb; total += w; tree.push(a + '|' + b); T.s('take', `Keep ${a}–${b}. Total weight ${total}.`, vars(), V()); }
      else dropped.push(a + '|' + b);
    });
    at = sorted.length; ok = null;
    T.s('ret', `${tree.length} edges kept, joining all ${ns.length} nodes${tree.length===ns.length - 1 ? '' : ' that can be joined'}.`, vars(), V());
    T.s('call', `print shows <b>${total}</b>.`, vars(), V());
    return String(total);
  },
  view(s){
    const ns = gxNames(s.es), ecls = {}, cls = {};
    s.dropped.forEach(k=> ecls[k] = 'dim'); s.tree.forEach(k=>{ ecls[k] = 'good'; k.split('|').forEach(x=> cls[x] = 'done'); });
    if(s.at >= 0 && s.at < s.sorted.length){ const [, a, b] = s.sorted[s.at]; ecls[a + '|' + b] = s.ok===false ? 'gone' : 'on'; cls[a] = (cls[a] || '') + ' cur'; cls[b] = (cls[b] || '') + ' cur'; }
    const ccls = {}; s.sorted.forEach((e, i)=>{ const k = e[1] + '|' + e[2]; if(s.tree.includes(k)) ccls[i] = 'found'; else if(s.dropped.includes(k)) ccls[i] = 'dim'; }); if(s.at >= 0 && s.at < s.sorted.length) ccls[s.at] = 'cur';
    return `<div class="lx-wrap"><p class="lx-note">tree weight so far: <b>${s.total}</b></p>${gxScene(ns, s.es, {cls, ecls, label:'Weighted graph: kept edges in green'})}${alCells(s.sorted.map(e=> `${e[1]}${e[2]}:${e[0]}`), {cls:ccls, label:'Edges, cheapest first', small:1})}</div>`;
  },
  count:I=> ({edge:gxW(I.edges).length}),
});
