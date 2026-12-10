/* 41-nosql-7-graph.js: simulations for the graph databases track. Every number comes from NqGraph in
   40-nosql-4-vector.js: pattern matching with relationship uniqueness, variable-length trails, breadth-first search,
   Dijkstra, connected components and PageRank by power iteration (checked against NetworkX in check_graph.py).

   The data are small invented graphs (people, films, roads, shops, accounts, web pages) so every node can be drawn.
   Queries are shown in Cypher because it reads like the picture; nothing here runs a real graph database product. */
import { nqEsc } from './39-db-player.js';
import { nqMurmur3 } from './40-nosql-3-dist.js';
import { NqGraph } from './40-nosql-4-vector.js';
import { NQ_SIMS } from './41-nosql-0-kit.js';

export const GR_F = n => n.toFixed(1);
/* a graph scene: o = {H, pos:{id:[x, y]}, nodes:[{id, t, cls, badge}], edges:[{a, b, t, cls, k}], svg, legend, below, cls}.
   Node ids double as data-k keys so nodes glide between steps. Edges are drawn as curves when a pair has more than one,
   with an arrow head 55% of the way along (arrows sit mid-edge so they never hide under a label). */
export function grScene(o){
  const H = o.H || 470, pos = o.pos, cnt = {}, at = {};
  const key = e => e.a < e.b ? e.a + '|' + e.b : e.b + '|' + e.a;
  (o.edges || []).forEach(e=> cnt[key(e)] = (cnt[key(e)] || 0) + 1);
  const svg = (o.edges || []).map(e=>{
    const A = pos[e.a], B = pos[e.b], k = key(e), n = cnt[k], i = at[k] = (at[k] || 0) + 1;
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, px = -dy/L, py = dx/L, flip = e.a < e.b ? 1 : -1;
    const off = n > 1 ? (i - (n + 1)/2)*44*flip : 0, C = [(A[0] + B[0])/2 + px*off, (A[1] + B[1])/2 + py*off];
    const P = t => [(1 - t)*(1 - t)*A[0] + 2*(1 - t)*t*C[0] + t*t*B[0], (1 - t)*(1 - t)*A[1] + 2*(1 - t)*t*C[1] + t*t*B[1]];
    const T = t => { const x = 2*(1 - t)*(C[0] - A[0]) + 2*t*(B[0] - C[0]), y = 2*(1 - t)*(C[1] - A[1]) + 2*t*(B[1] - C[1]), l = Math.hypot(x, y) || 1; return [x/l, y/l]; };
    const m = P(.55), d = T(.55), q = P(.5);
    const arrow = e.dir===false ? '' : `<polygon points="${GR_F(m[0] + d[0]*11)},${GR_F(m[1] + d[1]*11)} ${GR_F(m[0] - d[0]*8 + d[1]*8)},${GR_F(m[1] - d[1]*8 - d[0]*8)} ${GR_F(m[0] - d[0]*8 - d[1]*8)},${GR_F(m[1] - d[1]*8 + d[0]*8)}"/>`;
    const lab = e.t ? `<text x="${GR_F(q[0] + px*(e.lo || 0))}" y="${GR_F(q[1] + py*(e.lo || 0) + 5)}" text-anchor="middle">${nqEsc(e.t)}</text>` : '';
    return `<g class="gr-e${e.cls ? ' ' + e.cls : ''}"><path d="M${GR_F(A[0])},${GR_F(A[1])} Q${GR_F(C[0])},${GR_F(C[1])} ${GR_F(B[0])},${GR_F(B[1])}"/>${arrow}${lab}</g>`;
  }).join('');
  const nodes = (o.nodes || []).map(n=>{ const p = pos[n.id];
    return `<span class="gr-n${n.cls ? ' ' + n.cls : ''}" data-k="gn-${nqEsc(n.id)}" style="left:${GR_F(p[0]/10)}%;top:${GR_F(p[1]/H*100)}%${n.s ? `;--s:${n.s.toFixed(3)}` : ''}">${nqEsc(n.t || n.id)}${n.badge!=null ? `<em>${nqEsc(n.badge)}</em>` : ''}</span>`; }).join('');
  const leg = o.legend ? `<div class="gr-leg">${o.legend.map(([c, t])=> `<span class="${c}"><i></i>${t}</span>`).join('')}</div>` : '';
  return `<div class="gr-wrap${o.cls ? ' ' + o.cls : ''}"><div class="gr-g" style="aspect-ratio:1000/${H}"><svg viewBox="0 0 1000 ${H}" aria-hidden="true">${o.under || ''}${svg}${o.svg || ''}</svg>${nodes}</div>${leg}${o.below || ''}</div>`;
}
export const grDraw = v => v.html;
export const grList = (title, items) => `<div class="gr-rows"><b>${title}</b><ol>${items.map(x=> `<li${x.cls ? ` class="${x.cls}"` : ''}${x.k ? ` data-k="${nqEsc(x.k)}"` : ''}>${x.html}</li>`).join('')}</ol></div>`;
export const grPl = (n, one, many) => `${n.toLocaleString('en-US')} ${n===1 ? one : many || one + 's'}`;

/* ---------- the film graph: invented people and films ---------- */
export const GR_PEOPLE = {ines:'Ines', tomas:'Tomas', mei:'Mei', kofi:'Kofi', lara:'Lara', ravi:'Ravi'};
export const GR_FILMS = {harbour:['Night Harbour', 2019], moons:['Paper Moons', 2021], field:['The Long Field', 2022], signal:['Salt and Signal', 2024]};
export const GR_BORN = {ines:1988, tomas:1979, mei:1992, kofi:1985, lara:1975, ravi:1981};
export const GR_ACTED = [['ines', 'harbour', 'Captain'], ['ines', 'moons', 'Juno'], ['tomas', 'harbour', 'Pilot'], ['tomas', 'field', 'Farmer'], ['mei', 'moons', 'Ada'], ['mei', 'field', 'Teacher'], ['mei', 'signal', 'Radio host'],
  ['kofi', 'harbour', 'Cook'], ['kofi', 'signal', 'Engineer'], ['lara', 'field', 'Neighbour'], ['ravi', 'harbour', 'Stranger']];
export const GR_DIRECTED = [['ravi', 'harbour'], ['lara', 'moons'], ['lara', 'field'], ['ravi', 'signal']];
export const GR_FPOS = {ines:[90, 70], tomas:[250, 70], mei:[410, 70], kofi:[590, 70], lara:[750, 70], ravi:[910, 70], harbour:[170, 400], moons:[390, 400], field:[610, 400], signal:[830, 400]};
export function grFilms(){
  const g = new NqGraph();
  Object.entries(GR_PEOPLE).forEach(([id, n])=> g.addNode(id, 'Person', {name:n, born:GR_BORN[id]}));
  Object.entries(GR_FILMS).forEach(([id, [t, y]])=> g.addNode(id, 'Movie', {title:t, year:y}));
  GR_ACTED.forEach(([p, m, r])=> g.addEdge(p, 'ACTED_IN', m, {role:r}));
  GR_DIRECTED.forEach(([p, m])=> g.addEdge(p, 'DIRECTED', m));
  return g;
}
export const grFilmName = id => GR_PEOPLE[id] || GR_FILMS[id][0];
/* draw the film graph. st: {show:'people'|'nodes'|'acted'|'all', node:{id:cls}, edge:{index:cls}, label:{index:text}, dimRest} */
export function grFilmView(g, st){
  const show = st.show || 'all', nodes = [], edges = [];
  Object.keys(GR_PEOPLE).forEach(id=> nodes.push({id, t:GR_PEOPLE[id], cls:'k-person ' + (st.node && st.node[id] || (st.dimRest ? 'dim' : ''))}));
  if(show!=='people') Object.keys(GR_FILMS).forEach(id=> nodes.push({id, t:GR_FILMS[id][0], cls:'k-movie ' + (st.node && st.node[id] || (st.dimRest ? 'dim' : ''))}));
  if(show==='acted' || show==='all') g.edges.forEach((e, i)=>{ if(show==='acted' && e.type!=='ACTED_IN') return;
    edges.push({a:e.a, b:e.b, k:i, cls:'t-' + e.type + ' ' + (st.edge && st.edge[i] || (st.dimRest ? 'dim' : '')), t:st.label && st.label[i]}); });
  return grScene({pos:GR_FPOS, nodes, edges, legend:[['l-person', 'Person'], ['l-movie', 'Movie'], ['l-acted', 'ACTED_IN'], ['l-directed', 'DIRECTED']], below:st.below});
}

/* ---------- 1. The property graph model ---------- */
NQ_SIMS['gr-model'] = {
  title:'Nodes, relationships and properties', engine:'graph',
  controls:[{k:'who', type:'select', label:'Ask about', opts:Object.entries(GR_PEOPLE).map(([id, n])=> [id, n]), def:'mei'}],
  run(p){
    const g = grFilms(), who = p.who, name = GR_PEOPLE[who], steps = [];
    const v = st => ({html:grFilmView(g, st)});
    steps.push({note:`Six people, stored as <b>nodes</b> with the label Person. Each node keeps its own properties, here a name and a birth year.`, view:v({show:'people'}),
      log:[[`CREATE (:Person {name: 'Ines', born: 1988}), (:Person {name: 'Tomas', born: 1979}), …`, '6 nodes created', 'ok']], metrics:[['Nodes', 6]]});
    steps.push({note:`Four films join them, with the label Movie and their own properties (title, year). A node's label says what kind of thing it is.`, view:v({show:'nodes'}),
      log:[[`CREATE (:Movie {title: 'Night Harbour', year: 2019}), …`, '4 nodes created', 'ok']], metrics:[['Nodes', 10]]});
    steps.push({note:`<b>Relationships</b> connect two nodes, always with a type and a direction: Person ACTED_IN Movie. A relationship can hold properties too: the role played.`, view:v({show:'acted', label:Object.fromEntries(g.edges.map((e, i)=> [i, e.props.role]).filter(([i])=> g.edges[i].type==='ACTED_IN' && g.edges[i].a==='ines'))}),
      log:[[`MATCH (p:Person {name: 'Ines'}), (m:Movie {title: 'Night Harbour'})\nCREATE (p)-[:ACTED_IN {role: 'Captain'}]->(m)`, `${GR_ACTED.length} ACTED_IN relationships`, 'ok']], metrics:[['Relationships', GR_ACTED.length]]});
    steps.push({note:`A second type, DIRECTED (dashed). The same two nodes can be linked by several relationships of different types: Ravi acted in Night Harbour and directed it.`, view:v({}),
      metrics:[['Nodes', g.nodes.size], ['Relationships', g.edges.length]]});
    const mine = g.hop(who, null, 'out'), films = [...new Set(mine.map(x=> x.to))];
    const lab = {}, ecls = {}; mine.forEach(({e})=>{ const i = g.edges.indexOf(e); ecls[i] = 'on'; lab[i] = e.type==='ACTED_IN' ? e.props.role : 'director'; });
    const ncls = {[who]:'me'}; films.forEach(f=> ncls[f] = 'h1');
    steps.push({note:`Question: who has ${name} worked with? Start at the ${name} node and follow its own relationships: ${grPl(mine.length, 'edge')} to ${films.map(f=> GR_FILMS[f][0]).join(', ')}. Nothing else in the graph is read.`, view:v({node:ncls, edge:ecls, label:lab, dimRest:true}),
      log:[[`MATCH (me:Person {name: '${name}'})-[r]->(m:Movie)\nRETURN type(r), r.role, m.title`, mine.map(({e, to})=> `${e.type}  ${e.props.role || ''}  ${GR_FILMS[to][0]}`).join('\n')]], metrics:[['Edges read', mine.length]]});
    const back = []; films.forEach(f=> g.hop(f, null, 'in').forEach(x=>{ back.push(x); }));
    const co = [...new Set(back.map(x=> x.to).filter(x=> x!==who))];
    back.forEach(({e})=>{ const i = g.edges.indexOf(e); if(!ecls[i]){ ecls[i] = 'path'; } });
    co.forEach(c=> ncls[c] = 'top');
    steps.push({note:`Then from each film, follow its relationships back to people: ${back.length} more edges. ${name} has worked with ${co.length ? co.map(c=> GR_PEOPLE[c]).join(', ') : 'nobody yet'}. Two hops, and each hop read only the edges stored with the node it stood on.`, view:v({node:ncls, edge:ecls, label:lab, dimRest:true}), kind:'ok',
      log:[[`MATCH (me:Person {name: '${name}'})-->(m:Movie)<--(other:Person)\nWHERE other <> me\nRETURN DISTINCT other.name`, co.map(c=> GR_PEOPLE[c]).join('\n')]],
      metrics:[['Edges read', mine.length + back.length], ['People found', co.length], ['Graph size', `${g.nodes.size} nodes, ${g.edges.length} relationships`]],
      deep:`In tables the same question joins people, acted_in, directed and movies, with a UNION for the two relationship types. On ten nodes both are instant. The graph's advantage is that relationships are stored data with a type, direction and properties, and the query has the same shape as the question.`});
    return {steps};
  },
  draw:grDraw,
};

/* ---------- 2. Pattern matching ---------- */
export const GR_PATS = {
  acted:{cy:`MATCH (p:Person)-[:ACTED_IN]->(m:Movie)\nRETURN p.name, m.title`, pat:{vars:{p:'Person', m:'Movie'}, edges:[['p', 'ACTED_IN', 'm']]}, say:'every person who acted in a film', row:r=> `${GR_PEOPLE[r.p]} → ${GR_FILMS[r.m][0]}`},
  costar:{cy:`MATCH (a:Person)-[:ACTED_IN]->(m:Movie)<-[:ACTED_IN]-(b:Person)\nRETURN a.name, b.name, m.title`, pat:{vars:{a:'Person', m:'Movie', b:'Person'}, edges:[['a', 'ACTED_IN', 'm'], ['b', 'ACTED_IN', 'm']]}, say:'two people who acted in the same film', row:r=> `${GR_PEOPLE[r.a]} and ${GR_PEOPLE[r.b]} in ${GR_FILMS[r.m][0]}`},
  actdir:{cy:`MATCH (p:Person)-[:ACTED_IN]->(m:Movie)<-[:DIRECTED]-(p)\nRETURN p.name, m.title`, pat:{vars:{p:'Person', m:'Movie'}, edges:[['p', 'ACTED_IN', 'm'], ['p', 'DIRECTED', 'm']]}, say:'someone who acted in a film they directed', row:r=> `${GR_PEOPLE[r.p]} in ${GR_FILMS[r.m][0]}`},
};
NQ_SIMS['gr-match'] = {
  title:'Draw the pattern, get the matches', engine:'graph',
  controls:[{k:'pat', type:'seg', label:'Pattern', opts:[['acted', 'acted in'], ['costar', 'co-stars'], ['actdir', 'acted and directed']], def:'costar'}],
  run(p){
    const g = grFilms(), P = GR_PATS[p.pat], res = g.match(P.pat), steps = [];
    steps.push({note:`The pattern describes ${P.say}, drawn with arrows. The database finds every place in the graph where that shape fits.`, view:{html:grFilmView(g, {})}, log:[[P.cy, '']]});
    let rows = 0, read = 0; const found = [];
    res.starts.forEach(st=>{ rows += st.rows.length; read += st.read; found.push(...st.rows);
      const ecls = {}, ncls = {[st.id]:'me'}; st.rows.forEach(r=> r.$e.forEach(e=>{ ecls[g.edges.indexOf(e)] = 'on'; ncls[e.a] = ncls[e.a] || 'h1'; ncls[e.b] = ncls[e.b] || 'h1'; }));
      ncls[st.id] = 'me';
      steps.push({note:`Start at ${GR_PEOPLE[st.id]}: follow ${grPl(st.read, 'edge')}. ${st.rows.length ? `${grPl(st.rows.length, 'match', 'matches')}: ${st.rows.map(P.row).join('; ')}.` : 'No match from here.'}`,
        view:{html:grFilmView(g, {node:ncls, edge:ecls, dimRest:true, below:grList('Matches so far', found.slice(-6).map(r=> ({html:nqEsc(P.row(r))})))})}, kind: st.rows.length ? 'ok' : '',
        metrics:[['Rows so far', rows], ['Edges read so far', read]]}); });
    const ecls = {}; res.rows.forEach(r=> r.$e.forEach(e=> ecls[g.edges.indexOf(e)] = 'on'));
    const twice = p.pat==='costar';
    steps.push({note:`${grPl(res.rows.length, 'row')} in all.${twice ? ` Each pair appears twice, once from each side (Ines and Tomas, Tomas and Ines): add WHERE a.name &lt; b.name to keep one of each, ${res.rows.length/2} rows.` : ''} ${twice ? 'The pattern never matched the same relationship twice in one row, which is why nobody is listed as their own co-star.' : `Every start node was tried, and ${grPl(read, 'edge')} were read to check them.`}`,
      view:{html:grFilmView(g, {edge:ecls, below:grList(`All ${res.rows.length} rows`, res.rows.map(r=> ({html:nqEsc(P.row(r))})))})}, kind:'ok',
      log:[[P.cy, res.rows.map(P.row).join('\n')]], metrics:[['Rows', res.rows.length], ['Edges read', read], ['Start nodes tried', res.starts.length]],
      deep:'Cypher, and the ISO standard GQL based on it, use relationship uniqueness: within one match a relationship is used at most once, but a node may appear twice. That is why b is never the same person as a: reaching a again would need the same ACTED_IN relationship twice.'});
    return {steps};
  },
  draw:grDraw,
};

/* ---------- 3. Variable-length paths: paths explode, people don't ---------- */
export const GR_TPOS = {ana:[110, 230], ben:[290, 90], cy:[290, 370], dee:[490, 60], eli:[490, 230], fay:[490, 400], gus:[700, 110], hal:[700, 340], ivy:[890, 220], jo:[890, 410]};
export const GR_TEDGES = [['ana', 'ben'], ['ana', 'cy'], ['ben', 'dee'], ['ben', 'eli'], ['cy', 'eli'], ['cy', 'fay'], ['dee', 'eli'], ['eli', 'fay'], ['dee', 'gus'], ['eli', 'gus'], ['eli', 'hal'], ['fay', 'hal'], ['gus', 'hal'], ['gus', 'ivy'], ['hal', 'ivy'], ['hal', 'jo'], ['ivy', 'jo']];
NQ_SIMS['gr-trails'] = {
  title:'Paths multiply, people run out', engine:'graph',
  controls:[{k:'start', type:'select', label:'Start from', opts:Object.keys(GR_TPOS).map(x=> [x, x]), def:'ana'}, {k:'hops', type:'range', label:'Up to hops', min:1, max:6, def:5}],
  run(p){
    const g = new NqGraph(); Object.keys(GR_TPOS).forEach(x=> g.addNode(x, 'Person')); GR_TEDGES.forEach(([a, b])=> g.addEdge(a, 'FRIEND', b));
    const t = g.trails(p.start, 'FRIEND', p.hops, 'both'), steps = [], total = Object.keys(GR_TPOS).length - 1;
    const view = (h, ex)=>{ const reached = new Set(); t.per.slice(0, h).forEach(x=> x.ends.forEach(n=> reached.add(n)));
      const fresh = h ? new Set(t.per[h - 1].ends.filter(n=> !t.per.slice(0, h - 1).some(x=> x.ends.includes(n)))) : new Set();
      const on = new Set(); if(ex) for(let i=1;i<ex.length;i++) on.add([ex[i - 1], ex[i]].sort().join('|'));
      return {html:grScene({pos:GR_TPOS, nodes:Object.keys(GR_TPOS).map(id=> ({id, cls: id===p.start ? 'me' : fresh.has(id) ? 'h1' : reached.has(id) ? 'h2' : ''})),
        edges:GR_TEDGES.map(([a, b])=> ({a, b, dir:false, cls: on.has([a, b].sort().join('|')) ? 'path' : ''})), legend:[['l-me', 'start'], ['l-h1', 'new this hop'], ['l-h2', 'reached before'], ['l-path', 'one of the paths']]})}; };
    steps.push({note:`${total + 1} people, ${GR_TEDGES.length} friendships. Ask for everyone within ${p.hops} hops of ${p.start}: <code>-[:FRIEND*1..${p.hops}]-</code>. The query returns <b>paths</b>, and that matters.`, view:view(0),
      log:[[`MATCH path = (me {name: '${p.start}'})-[:FRIEND*1..${p.hops}]-(other)\nRETURN count(path), count(DISTINCT other)`, '']]});
    let paths = 0; const seen = new Set();
    t.per.forEach((h, i)=>{ paths += h.paths; h.ends.forEach(n=> seen.add(n));
      steps.push({note:`Hop ${i + 1}: ${grPl(h.paths, 'path')} of length ${i + 1}, ending at ${grPl(h.ends.length, 'person', 'people')}. Distinct people reached so far: ${seen.size} of ${total}.${i > 0 && h.paths > t.per[i - 1].paths*1.5 ? ' Every path forks again at each friend, so the count multiplies.' : ''}`,
        view:view(i + 1, h.first), kind: h.paths > 4*total ? 'stale' : '', metrics:[['Paths so far', paths.toLocaleString('en-US'), paths > 4*total ? 'bad' : ''], ['Distinct people', `${seen.size} of ${total}`]]}); });
    steps.push({note:`${paths.toLocaleString('en-US')} paths, but only ${seen.size} distinct people. The database walked every path (no relationship twice in one path), so the work follows the path count. Return DISTINCT people, or ask for shortestPath, when you want people rather than routes.`, view:view(p.hops),
      kind: paths > 4*total ? 'stale' : 'ok', log:[[`MATCH path = (me {name: '${p.start}'})-[:FRIEND*1..${p.hops}]-(other)\nRETURN count(path), count(DISTINCT other)`, `${paths}, ${seen.size}`]],
      metrics:[['Paths', paths.toLocaleString('en-US'), paths > 4*total ? 'bad' : ''], ['Distinct people', seen.size], ['Edges read', t.read.toLocaleString('en-US')]],
      deep:'A path may visit a person twice as long as it uses different friendships (relationship uniqueness), so cycles in the graph produce many routes to the same people. Unbounded patterns such as -[:FRIEND*]- can run for a very long time on a real social graph: always set an upper bound.'});
    return {steps};
  },
  draw:grDraw,
};

/* ---------- 4. Shortest paths: fewest hops vs fewest minutes ---------- */
export const GR_TOWN = {home:[80, 235], bakery:[260, 90], park:[260, 380], school:[470, 60], bridge:[470, 235], market:[470, 410], library:[690, 110], station:[690, 330], clinic:[910, 210], harbour:[910, 420]};
export const GR_ROADS = [['home', 'bakery', 4], ['home', 'park', 3], ['home', 'bridge', 15], ['bakery', 'school', 5], ['bakery', 'bridge', 6], ['park', 'bridge', 5], ['park', 'market', 4], ['school', 'library', 6], ['bridge', 'library', 9],
  ['bridge', 'station', 12], ['market', 'station', 3], ['library', 'clinic', 5], ['station', 'clinic', 4], ['station', 'harbour', 4], ['market', 'harbour', 14]];
export function grTown(){ const g = new NqGraph(); Object.keys(GR_TOWN).forEach(x=> g.addNode(x, 'Place')); GR_ROADS.forEach(([a, b, m])=> g.addEdge(a, 'ROAD', b, {minutes:m})); return g; }
export const grMins = p => p.slice(1).reduce((s, x, i)=> s + GR_ROADS.find(([a, b])=> (a===p[i] && b===x) || (b===p[i] && a===x))[2], 0);
NQ_SIMS['gr-path'] = {
  title:'Shortest path: fewest hops or fewest minutes', engine:'graph',
  controls:[{k:'to', type:'seg', label:'From home to', opts:[['clinic', 'clinic'], ['harbour', 'harbour'], ['library', 'library']], def:'clinic'}, {k:'by', type:'seg', label:'Shortest by', opts:[['hops', 'fewest roads'], ['minutes', 'fewest minutes']], def:'hops'}],
  run(p){
    const g = grTown(), steps = [], to = p.to;
    const view = (o={})=>{ const on = new Set(); if(o.path) for(let i=1;i<o.path.length;i++) on.add([o.path[i - 1], o.path[i]].sort().join('|'));
      return {html:grScene({pos:GR_TOWN, nodes:Object.keys(GR_TOWN).map(id=> ({id, cls:'k-place ' + (id==='home' ? 'me' : id===to ? 'goal ' : '') + (o.node && o.node[id] || ''), badge:o.badge && o.badge[id]!=null ? o.badge[id] : null})),
        edges:GR_ROADS.map(([a, b, m])=> ({a, b, dir:false, t:m + ' min', cls: on.has([a, b].sort().join('|')) ? 'path' : o.edge && o.edge[[a, b].sort().join('|')] || ''})), legend:[['l-me', 'home'], ['l-h1', 'reached'], ['l-front', 'just reached'], ['l-path', 'route found']]})}; };
    steps.push({note:`Ten places and ${GR_ROADS.length} roads, each with the minutes it takes. Find the shortest way from home to the ${to}. "Shortest" can mean fewest roads or fewest minutes.`, view:view()});
    let route;
    if(p.by==='hops'){
      const r = g.bfs('home', 'ROAD', 9, 'both'), node = {}, badge = {home:0};
      for(let h=1; h<r.layers.length; h++){ r.layers[h - 1].forEach(x=> node[x] = 'h1'); r.layers[h].forEach(x=>{ node[x] = 'front'; badge[x] = h; });
        const edge = {}; r.layers[h].forEach(x=> edge[[x, r.parent.get(x)].sort().join('|')] = 'on');
        const hit = r.layers[h].includes(to);
        steps.push({note:`Breadth-first, ring ${h}: every place one more road away. New: ${r.layers[h].join(', ')}.${hit ? ` The ${to} is in this ring, so ${h} roads is the fewest possible.` : ''}`, view:view({node:Object.assign({}, node), badge:Object.assign({}, badge), edge}), metrics:[['Ring', h], ['Places reached', Object.keys(badge).length]]});
        if(hit) break; }
      route = g.path('home', to, 'ROAD', 'both');
    } else {
      const r = g.dijkstra('home', 'minutes', 'ROAD'), node = {}, badge = {};
      for(const s of r.order){ node[s.n] = 'h1'; s.relaxed.forEach(x=>{ if(node[x]!=='h1') node[x] = 'front'; });
        [...r.order.slice(0, r.order.indexOf(s) + 1)].forEach(x=> badge[x.n] = x.d);
        const edge = {}; if(s.n!=='home') edge[[s.n, r.parent.get(s.n)].sort().join('|')] = 'on';
        steps.push({note: s.n==='home' ? 'Dijkstra: home is 0 minutes away. Look at its roads and note how long each neighbour takes to reach.' : `The closest place not yet settled is the ${s.n}, ${s.d} minutes away: nothing can beat that now. Check its roads for quicker ways to its neighbours.${s.n===to ? ' That is the goal.' : ''}`,
          view:view({node:Object.assign({}, node), badge:Object.assign({}, badge), edge}), metrics:[['Settled', `${r.order.indexOf(s) + 1} of 10`], ['Minutes to here', s.d]]});
        if(s.n===to) break; }
      route = r.path(to);
    }
    const bh = g.path('home', to, 'ROAD', 'both'), bm = g.dijkstra('home', 'minutes', 'ROAD').path(to);
    steps.push({note:`Route: ${route.join(' → ')}: ${grPl(route.length - 1, 'road')}, ${grMins(route)} minutes. ${p.by==='hops' ? (grMins(bm) < grMins(route) ? `Fewest roads is not fastest: ${bm.join(' → ')} takes ${grMins(bm)} minutes over ${bm.length - 1} roads.` : 'Here the fewest roads is also the fastest.') : (bh.length < route.length ? `It uses more roads than the ${bh.length - 1}-road route (${bh.join(' → ')}, ${grMins(bh)} minutes), but it is quicker.` : 'Here the fastest route also has the fewest roads.')}`,
      view:view({path:route}), kind:'ok', log:[[p.by==='hops' ? `MATCH p = shortestPath((:Place {name: 'home'})-[:ROAD*]-(:Place {name: '${to}'}))\nRETURN [n IN nodes(p) | n.name], length(p)` : `// weighted: a library procedure, for example Neo4j GDS\nCALL gds.shortestPath.dijkstra.stream('town', {sourceNode: home, targetNode: ${to}, relationshipWeightProperty: 'minutes'})`, route.join(' → ')]],
      metrics:[['Fewest roads', `${bh.length - 1} roads, ${grMins(bh)} min`], ['Fewest minutes', `${bm.length - 1} roads, ${grMins(bm)} min`, 'ok']],
      deep:'Cypher\'s shortestPath counts relationships only. Weighted shortest paths (minutes, cost, distance) need Dijkstra or A*, which graph databases provide as library procedures rather than in the core pattern language.'});
    return {steps};
  },
  draw:grDraw,
};

/* ---------- 5. Recommendations: walk customer → product → customer → product ---------- */
export const GR_BUY = {ana:['tent', 'stove', 'bottle'], ben:['tent', 'stove', 'lamp', 'bottle'], cy:['tent', 'boots', 'bottle'], dee:['stove', 'lamp', 'mug', 'bottle'], eli:['boots', 'map', 'bottle'], fay:['tent', 'map', 'mug', 'bottle'], gus:['boots', 'map', 'bottle']};
export const GR_PROD = ['tent', 'stove', 'lamp', 'boots', 'map', 'mug', 'bottle'];
export const GR_SPOS = Object.assign({}, ...Object.keys(GR_BUY).map((c, i)=> ({[c]:[90 + i*137, 70]})), ...GR_PROD.map((x, i)=> ({[x]:[90 + i*137, 400]})));
NQ_SIMS['gr-recommend'] = {
  title:'"People who bought this also bought"', engine:'graph',
  controls:[{k:'who', type:'select', label:'Recommend for', opts:Object.keys(GR_BUY).map(x=> [x, x]), def:'ana'}, {k:'rank', type:'seg', label:'Score each path', opts:[['count', 'count every path'], ['weight', '÷ buyers of the shared item']], def:'count'}],
  run(p){
    const g = new NqGraph(); Object.keys(GR_BUY).forEach(c=> g.addNode(c, 'Customer')); GR_PROD.forEach(x=> g.addNode(x, 'Product'));
    Object.entries(GR_BUY).forEach(([c, xs])=> xs.forEach(x=> g.addEdge(c, 'BOUGHT', x)));
    const me = p.who, mine = g.nbrs(me, 'BOUGHT', 'out'), steps = [], buyers = x => g.nbrs(x, 'BOUGHT', 'in').length;
    const E = (o={})=> g.edges.map(e=> ({a:e.a, b:e.b, cls:(o[e.a + '>' + e.b] || '')}));
    const draw = (n, e, below)=> ({html:grScene({pos:GR_SPOS, nodes:[...Object.keys(GR_BUY).map(id=> ({id, cls:'k-person ' + (n[id] || 'dim')})), ...GR_PROD.map(id=> ({id, cls:'k-prod ' + (n[id] || 'dim'), badge:id==='bottle' ? `${buyers(id)} buyers` : null}))], edges:E(e), below})});
    steps.push({note:`${Object.keys(GR_BUY).length} customers and the products they BOUGHT. Recommend something for ${me}.`, view:draw(Object.fromEntries([...Object.keys(GR_BUY), ...GR_PROD].map(x=> [x, x===me ? 'me' : ''])), {})});
    const n1 = {[me]:'me'}, e1 = {}; mine.forEach(x=>{ n1[x] = 'h1'; e1[me + '>' + x] = 'on'; });
    steps.push({note:`Hop 1: what ${me} bought: ${mine.join(', ')}.`, view:draw(n1, e1), metrics:[['Edges read', mine.length]]});
    const paths = []; mine.forEach(x=> g.nbrs(x, 'BOUGHT', 'in').filter(c=> c!==me).forEach(c=> paths.push({x, c})));
    const others = [...new Set(paths.map(q=> q.c))], n2 = Object.assign({}, n1), e2 = Object.assign({}, e1);
    paths.forEach(q=>{ n2[q.c] = 'h2'; e2[q.c + '>' + q.x] = 'on'; });
    steps.push({note:`Hop 2: everyone else who bought one of those: ${others.join(', ')}. ${me} shares the bottle with ${paths.filter(q=> q.x==='bottle').length} of them, because nearly everybody buys a bottle.`, view:draw(n2, e2), metrics:[['Edges read', mine.length + paths.length]]});
    const sc = new Map(), via = new Map(); let read = mine.length + paths.length;
    paths.forEach(q=> g.nbrs(q.c, 'BOUGHT', 'out').forEach(y=>{ read++; if(mine.includes(y)) return; const w = p.rank==='count' ? 1 : 1/buyers(q.x);
      sc.set(y, (sc.get(y) || 0) + w); via.set(y, (via.get(y) || 0) + 1); }));
    const rank = [...sc.entries()].sort((a, b)=> b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const n3 = Object.assign({}, n2), e3 = Object.assign({}, e2); rank.forEach(([y], i)=> n3[y] = i===0 ? 'top' : 'h3');
    paths.forEach(q=> g.nbrs(q.c, 'BOUGHT', 'out').forEach(y=>{ if(!mine.includes(y)) e3[q.c + '>' + y] = rank[0] && y===rank[0][0] ? 'path' : 'on'; }));
    const fmt = v => p.rank==='count' ? String(v) : v.toFixed(2);
    steps.push({note:`Hop 3: what those customers bought that ${me} hasn't. Each path customer → product → customer → product is one vote${p.rank==='weight' ? ', worth 1 ÷ (buyers of the product in the middle), so a path through the bottle counts for little' : ''}. Top pick: <b>${rank[0][0]}</b>${rank[1] && Math.abs(rank[1][1] - rank[0][1]) < 1e-9 ? `, tied with ${rank[1][0]} (ties go alphabetically)` : ''}.`,
      view:draw(n3, e3, grList('Recommendations', rank.map(([y, s], i)=> ({cls:i===0 ? 'top' : '', k:'rec-' + y, html:`<b>${y}</b><em>${fmt(s)}</em><small>${grPl(via.get(y), 'path')}</small>`})))), kind:'ok',
      log:[[`MATCH (me:Customer {name: '${me}'})-[:BOUGHT]->(x)<-[:BOUGHT]-(other)-[:BOUGHT]->(rec)\nWHERE NOT (me)-[:BOUGHT]->(rec)\n${p.rank==='count' ? 'RETURN rec.name, count(*) AS score' : 'WITH rec, x, COUNT { (x)<-[:BOUGHT]-() } AS buyers\nRETURN rec.name, sum(1.0 / buyers) AS score'}\nORDER BY score DESC`, rank.map(([y, s])=> `${y}  ${fmt(s)}`).join('\n')]],
      metrics:[['Top pick', rank[0][0], 'ok'], ['Paths counted', paths.reduce((s, q)=> s + g.nbrs(q.c, 'BOUGHT', 'out').filter(y=> !mine.includes(y)).length, 0)], ['Edges read', read]],
      deep:'Counting raw paths lets popular items (here the bottle) connect everyone to everything. Dividing by how popular the shared item is, as in resource allocation or inverse-frequency weighting, makes rarer shared tastes count for more.'});
    return {steps};
  },
  draw:grDraw,
};

/* ---------- 6. Fraud rings: accounts linked through shared details ---------- */
export const GR_ACCTS = ['101', '102', '103', '104', '105', '106', '107', '108', '109', '110'];
export const GR_IDS = {'device D1':['device', ['101', '102', '103']], 'card C1':['card', ['103', '104']], 'phone P1':['phone', ['106', '107']], 'address A1':['address', ['107', '108']], 'device D2':['device', ['108', '109']], 'card C2':['card', ['105', '110']]};
/* accounts left to right in an order that keeps each shared detail under the accounts using it */
export const GR_APOS = Object.assign({}, ...['101', '102', '103', '104', '106', '107', '108', '109', '105', '110'].map((a, i)=> ({[a]:[60 + i*98, 70]})),
  {'device D1':[158, 400], 'card C1':[305, 300], 'phone P1':[452, 300], 'address A1':[550, 410], 'device D2':[648, 300], 'card C2':[893, 360]});
NQ_SIMS['gr-fraud'] = {
  title:'Fraud rings hide in shared details', engine:'graph',
  controls:[{k:'link', type:'seg', label:'Link accounts by', opts:[['device', 'device'], ['device_card', 'device or card'], ['all', 'device, card, phone or address']], def:'all'}, {k:'min', type:'range', label:'Flag groups of at least', min:2, max:4, def:3}],
  run(p){
    const types = {device:['device'], device_card:['device', 'card'], all:['device', 'card', 'phone', 'address']}[p.link];
    const g = new NqGraph(); GR_ACCTS.forEach(a=> g.addNode(a, 'Account'));
    const ids = Object.entries(GR_IDS).filter(([, [t]])=> types.includes(t)); ids.forEach(([id, [t, as]])=>{ g.addNode(id, t); as.forEach(a=> g.addEdge(a, 'USES', id)); });
    const comps = g.components().map(c=> ({all:c, accts:c.filter(x=> GR_ACCTS.includes(x)).sort()})).filter(c=> c.accts.length).sort((a, b)=> b.accts.length - a.accts.length || (a.accts[0] < b.accts[0] ? -1 : 1));
    const steps = [], groupOf = {};
    const draw = (o={})=> ({html:grScene({pos:GR_APOS, nodes:[...GR_ACCTS.map(id=> ({id, t:id, cls:'k-acct ' + (o.n && o.n[id] || '')})), ...ids.map(([id])=> ({id, cls:'k-id ' + (o.n && o.n[id] || '')}))],
      edges:g.edges.map(e=> ({a:e.a, b:e.b, cls:o.e && o.e[e.b] || ''})), legend:[['l-acct', 'account'], ['l-id', 'shared detail'], ['l-flag', 'possible ring']], below:o.below})});
    steps.push({note:`Ten new accounts. On their own each looks fine. Link each account to the ${types.length > 1 ? types.slice(0, -1).join(', ') + ' and ' + types[types.length - 1] : types[0]} details it used (details used by only one account link nobody, so they aren't drawn).`, view:draw(), metrics:[['Accounts', 10], ['Shared details', ids.length]]});
    const n = {}, e = {}; let flagged = 0;
    comps.filter(c=> c.accts.length > 1).forEach((c, i)=>{ const gi = 'g' + (i % 4), ring = c.accts.length >= p.min; if(ring) flagged++;
      c.all.forEach(x=>{ n[x] = gi + (ring ? ' flag' : ''); e[x] = gi; groupOf[x] = i; });
      steps.push({note:`Start at account ${c.accts[0]} and follow every shared detail, then every account using it, until nothing new turns up: ${c.accts.map(a=> 'acct ' + a).join(', ')} through ${c.all.filter(x=> !GR_ACCTS.includes(x)).join(', ')}. ${ring ? `${c.accts.length} accounts: flag as a possible ring.` : `${c.accts.length} accounts: below the threshold of ${p.min}, maybe a family.`}`,
        view:draw({n:Object.assign({}, n), e:Object.assign({}, e)}), kind: ring ? 'fail' : '', metrics:[['Group size', c.accts.length], ['Rings flagged', flagged, flagged ? 'bad' : '']]}); });
    const single = comps.filter(c=> c.accts.length===1).map(c=> c.accts[0]);
    steps.push({note:`${grPl(flagged, 'ring')} flagged. ${single.length ? `${grPl(single.length, 'account')} share${single.length===1 ? 's' : ''} nothing with anyone (${single.join(', ')}). ` : 'Every account shares something with another. '}${p.link!=='all' ? 'Link by more kinds of detail and separate pieces can join into one ring.' : 'Linking by every detail joined pieces that no single detail connects: 106 and 109 share nothing directly.'}`,
      view:draw({n, e, below:grList('Groups', comps.filter(c=> c.accts.length > 1).map(c=> ({cls:c.accts.length >= p.min ? 'bad' : '', html:`${c.accts.map(a=> 'acct ' + a).join(', ')}<small>${c.accts.length >= p.min ? 'ring' : 'ok'}</small>`})))}), kind: flagged ? 'fail' : 'ok',
      log:[[`MATCH (a:Account)-[:USES]->(d)<-[:USES]-(b:Account)\n// then group connected accounts, for example with GDS weakly connected components\nCALL gds.wcc.stream('accounts') YIELD nodeId, componentId`, `${comps.filter(c=> c.accts.length > 1).length} groups of 2+, ${flagged} of ${p.min}+`]],
      metrics:[['Rings flagged', flagged, flagged ? 'bad' : 'ok'], ['Largest group', comps[0].accts.length], ['Accounts alone', single.length]],
      deep:'This is connected components: a breadth-first walk that ignores direction. Banks run it over millions of accounts; the hard part is choosing which shared details count, since a shared office address or a public Wi-Fi device can link innocent people.'});
    return {steps};
  },
  draw:grDraw,
};

/* ---------- 7. Supernodes: one celebrity in the path ---------- */
export const GR_FANS = 10000;
export const GR_SN_POS = {you:[110, 235], ana:[270, 80], ben:[310, 185], cy:[270, 390], dee:[160, 420], eli:[160, 60], fay:[450, 50], gus:[470, 150], hal:[470, 320], ivy:[450, 420], jo:[330, 440], kai:[330, 30], star:[700, 260]};
export const GR_SN_FRIEND = [['you', 'ana'], ['you', 'ben'], ['you', 'cy'], ['you', 'dee'], ['you', 'eli'], ['ana', 'fay'], ['ana', 'kai'], ['ben', 'gus'], ['ben', 'hal'], ['cy', 'ivy'], ['cy', 'jo'], ['dee', 'jo'], ['eli', 'kai']];
NQ_SIMS['gr-supernode'] = {
  title:'One celebrity can swamp a query', engine:'graph',
  controls:[{k:'rule', type:'seg', label:'Traverse', opts:[['any', 'every relationship'], ['friend', 'FRIEND only'], ['cap', 'skip nodes over 1,000 links']], def:'any'}],
  run(p){
    const g = new NqGraph(); Object.keys(GR_SN_POS).forEach(x=> g.addNode(x, x==='star' ? 'Celebrity' : 'Person'));
    GR_SN_FRIEND.forEach(([a, b])=> g.addEdge(a, 'FRIEND', b));
    for(let i=0; i<GR_FANS; i++){ g.addNode('fan' + i, 'Person'); g.addEdge('fan' + i, 'FOLLOWS', 'star'); }
    g.addEdge('you', 'FOLLOWS', 'star'); g.addEdge('ben', 'FOLLOWS', 'star');
    const type = p.rule==='friend' ? 'FRIEND' : null, steps = [];
    const dist = new Map([['you', 0]]), layers = [['you']]; let read = 0; const skipped = [], reads = [];
    for(let h=0; h<2; h++){ const next = []; let r = 0;
      for(const n of layers[h]){ if(p.rule==='cap' && g.degree(n) > 1000){ skipped.push(n); continue; }
        for(const {to} of g.hop(n, type, 'both')){ r++; if(!dist.has(to)){ dist.set(to, h + 1); next.push(to); } } }
      read += r; reads.push(r); layers.push(next); }
    const fans = [...dist.keys()].filter(x=> x.startsWith('fan')).length;
    const fan = (lit)=>{ let s = ''; for(let i=0; i<60; i++){ const a = -1.1 + i*2.2/59, r = 190 + (i % 3)*20; const x = GR_F(700 + Math.cos(a)*r), y = GR_F(260 + Math.sin(a)*r); s = `<line class="gr-fanl${lit ? ' on' : ''}" x1="${x}" y1="${y}" x2="700" y2="260"/>` + s + `<circle class="gr-fan${lit ? ' on' : ''}" cx="${x}" cy="${y}" r="5"/>`; }
      return s + `<text class="gr-cap" x="990" y="22" text-anchor="end">60 of ${GR_FANS.toLocaleString('en-US')} followers drawn</text>`; };
    const draw = (h, o={})=>{ const lay = new Map(); layers.slice(0, h + 1).forEach((L, i)=> L.forEach(x=> lay.set(x, i)));
      const cls = id => id==='you' ? 'me' : lay.has(id) ? 'h' + lay.get(id) : '';
      return {html:grScene({pos:GR_SN_POS, nodes:Object.keys(GR_SN_POS).map(id=> ({id, cls:(id==='star' ? 'k-star ' : '') + cls(id) + (id==='star' && skipped.includes('star') && h===2 ? ' capped' : ''), badge:id==='star' ? `${g.degree('star').toLocaleString('en-US')} links` : null})),
        edges:[...GR_SN_FRIEND.map(([a, b])=> ({a, b, dir:false, cls: lay.has(a) && lay.has(b) && Math.abs(lay.get(a) - lay.get(b))===1 ? 'on' : ''})), {a:'you', b:'star', cls:'t-FOLLOWS' + (lay.get('star')===1 ? ' on' : '')}, {a:'ben', b:'star', cls:'t-FOLLOWS'}],
        svg:fan(o.fans), legend:[['l-me', 'you'], ['l-h1', '1 hop'], ['l-h2', '2 hops'], ['l-follows', 'FOLLOWS']]})}; };
    steps.push({note:`You, your friends, their friends, and one celebrity you follow. The celebrity has ${GR_FANS.toLocaleString('en-US')} followers: a <b>supernode</b>. Query: everyone within 2 hops, for "people you may know".`, view:draw(0), log:[[p.rule==='friend' ? `MATCH (you:Person {name: 'you'})-[:FRIEND*1..2]-(p)\nRETURN count(DISTINCT p)` : `MATCH (you:Person {name: 'you'})-[*1..2]-(p)\n${p.rule==='cap' ? '// skip any node with more than 1,000 relationships\n' : ''}RETURN count(DISTINCT p)`, '']]});
    steps.push({note:`Hop 1 reads your ${reads[0]} relationships: ${layers[1].filter(x=> x!=='star').join(', ')}${layers[1].includes('star') ? ' and the celebrity' : ''}.`, view:draw(1), metrics:[['Edges read', reads[0]], ['Reached', layers[1].length]]});
    const blew = layers[1].includes('star') && !skipped.includes('star');
    steps.push({note: blew ? `Hop 2 expands every node reached, the celebrity included: ${reads[1].toLocaleString('en-US')} edges read, reaching ${fans.toLocaleString('en-US')} strangers who merely follow the same person.` : skipped.includes('star') ? `Hop 2 expands your friends but skips the celebrity, whose ${g.degree('star').toLocaleString('en-US')} links are over the cap: ${reads[1]} edges read.` : `Hop 2 follows only FRIEND relationships, so the celebrity is never reached: ${reads[1]} edges read.`,
      view:draw(2, {fans:blew}), kind: blew ? 'fail' : 'ok', metrics:[['Edges read (hop 2)', reads[1].toLocaleString('en-US'), blew ? 'bad' : 'ok'], ['People reached', (dist.size - 1).toLocaleString('en-US')]]});
    const fr = g.bfs('you', 'FRIEND', 2, 'both');
    const frRead = fr.layers.slice(0, 2).reduce((s, L)=> s + L.reduce((t, x)=> t + g.nbrs(x, 'FRIEND', 'both').length, 0), 0);
    const real = [...dist.keys()].filter(x=> x!=='you' && x!=='star' && !x.startsWith('fan')).length;
    steps.push({note:`${blew ? `${(dist.size - 1).toLocaleString('en-US')} "people you may know", of whom ${real} are your actual friends and their friends. The same question over FRIEND relationships reads ${frRead} edges; one supernode made it ${read.toLocaleString('en-US')}.` : `${real} people found, all real friends or friends of friends${dist.has('star') ? ', plus the celebrity (reached, but not expanded)' : ''}, with ${read} edges read in total.`}`,
      view:draw(2, {fans:blew}), kind: blew ? 'fail' : 'ok', metrics:[['Edges read', read.toLocaleString('en-US'), blew ? 'bad' : 'ok'], ['People found', (dist.size - 1).toLocaleString('en-US')], ['Friends and friends of friends', real]],
      deep:'Fixes in real systems: give relationships specific types and traverse only the type you mean; check a node\'s degree before expanding it; or model fans differently (for example a counter on the celebrity plus FOLLOWS edges read only when needed).'});
    return {steps};
  },
  draw:grDraw,
};

/* ---------- 8. PageRank: importance from links ---------- */
export const GR_WEB = {home:[110, 220], about:[110, 420], blog:[340, 90], post1:[560, 40], post2:[560, 200], shop:[340, 330], help:[560, 400]};
export const GR_WEB_LINKS = [['home', 'about'], ['home', 'blog'], ['home', 'shop'], ['about', 'home'], ['blog', 'post1'], ['blog', 'post2'], ['blog', 'home'], ['post1', 'post2'], ['post1', 'shop'], ['post2', 'blog'], ['shop', 'help'], ['shop', 'home'], ['help', 'home']];
export const GR_FARM = {promo:[800, 230], s1:[920, 70], s2:[960, 180], s3:[960, 290], s4:[920, 400], s5:[740, 420]};
NQ_SIMS['gr-pagerank'] = {
  title:'PageRank: important pages get links from important pages', engine:'graph',
  controls:[{k:'d', type:'seg', label:'Damping', opts:[['0.85', '0.85'], ['0.5', '0.5']], def:'0.85'}, {k:'farm', type:'seg', label:'Link farm', opts:[['off', 'off'], ['on', 'on']], def:'off'}],
  run(p){
    const d = +p.d, g = new NqGraph(), pos = p.farm==='on' ? Object.assign({}, GR_WEB, GR_FARM) : Object.fromEntries(Object.entries(GR_WEB).map(([k, [x, y]])=> [k, [x + 170, y]]));
    Object.keys(pos).forEach(x=> g.addNode(x, 'Page')); GR_WEB_LINKS.forEach(([a, b])=> g.addEdge(a, 'LINKS', b));
    if(p.farm==='on') ['s1', 's2', 's3', 's4', 's5'].forEach(s=>{ g.addEdge(s, 'LINKS', 'promo'); g.addEdge('promo', 'LINKS', s); });
    const hist = g.pagerank(d, 40, 'LINKS'), N = g.nodes.size, steps = [];
    const view = (it, o={})=>{ const r = hist[it], best = [...r.entries()].sort((a, b)=> b[1] - a[1])[0][0];
      return {html:grScene({pos, nodes:Object.keys(pos).map(id=> ({id, cls:'k-page' + (id===best ? ' top' : '') + (GR_FARM[id] ? ' farm' : ''), s:Math.sqrt(r.get(id)*N), badge:(100*r.get(id)).toFixed(1) + '%'})),
        edges:g.edges.map(e=> ({a:e.a, b:e.b, cls:GR_FARM[e.a] || GR_FARM[e.b] ? 'farm' : ''})), below:o.below})}; };
    const top = it => [...hist[it].entries()].sort((a, b)=> b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    steps.push({note:`${N} pages and their links. Start by giving every page the same share of importance: 1/${N} = ${(100/N).toFixed(1)}% each.`, view:view(0), metrics:[['Pages', N], ['Links', g.edges.length]]});
    const delta = it => Math.max(...[...hist[it].keys()].map(k=> Math.abs(hist[it].get(k) - hist[it - 1].get(k))));
    [1, 2, 3, 5, 10, 40].forEach(it=> steps.push({note: it===1 ? `Round 1: each page hands ${Math.round(d*100)}% of its share out equally along its links; the other ${Math.round((1 - d)*100)}% is spread over all pages (a reader who jumps to a random page). Pages with many incoming links grow.` : it===40 ? `After 40 rounds the shares have stopped moving. Most important: <b>${top(it)[0][0]}</b>, then ${top(it)[1][0]} and ${top(it)[2][0]}.` : delta(it) < 5e-5 ? `Round ${it}: the shares have almost stopped moving (the biggest change is under 0.01 points).` : `Round ${it}: shares keep flowing along links. The biggest change this round was ${(100*delta(it)).toFixed(2)} points.`,
      view:view(it, it===40 ? {below:grList('Ranking', top(it).slice(0, 5).map(([k, v], i)=> ({cls:i===0 ? 'top' : '', k:'pr-' + k, html:`<b>${k}</b><em>${(100*v).toFixed(1)}%</em>`})))} : {}), kind: it===40 ? 'ok' : '',
      metrics:[['Round', it], ['Leader', `${top(it)[0][0]} ${(100*top(it)[0][1]).toFixed(1)}%`], ['Biggest change', (100*delta(it)).toFixed(3) + ' pts']]}));
    const pr = hist[40];
    steps.push({note: p.farm==='on' ? `The link farm: five junk pages link to promo and promo links back, so importance circles inside the farm. promo ends at ${(100*pr.get('promo')).toFixed(1)}% with no link from a real page${pr.get('promo') > pr.get('shop') ? ', ahead of the shop' : ''}. Search engines add defences on top of PageRank for this.` : `Damping ${d}: ${d===0.5 ? 'half of every share is spread evenly, so the ranking flattens: the gap between first and last is smaller.' : 'the usual setting. Shares follow links strongly, so well-linked pages stand out.'} Gap between first and last: ${(100*(top(40)[0][1] - top(40)[N - 1][1])).toFixed(1)} points.`,
      view:view(40), kind: p.farm==='on' && pr.get('promo') > pr.get('shop') ? 'fail' : 'ok',
      log:[[`CALL gds.pageRank.stream('web', {dampingFactor: ${d}, maxIterations: 40})\nYIELD nodeId, score`, top(40).slice(0, 4).map(([k, v])=> `${k}  ${v.toFixed(4)}`).join('\n')]],
      metrics:[['Leader', top(40)[0][0], 'ok'], ['Sum of all shares', [...pr.values()].reduce((s, x)=> s + x, 0).toFixed(4)], ...(p.farm==='on' ? [['promo', (100*pr.get('promo')).toFixed(1) + '%', 'bad']] : [])],
      deep:'This is the power iteration from the original PageRank paper by Brin and Page, checked against NetworkX\'s pagerank. Graph analytics libraries (Neo4j GDS, Spark GraphFrames, NetworkX) run it over millions of nodes; it is batch analytics, not a per-request query.'});
    return {steps};
  },
  draw:grDraw,
};

/* ---------- 9. Splitting a graph over machines ---------- */
export const GR_CITY = {north:['ana', 'ben', 'cy', 'dee', 'eli', 'fay', 'gus', 'hal'], south:['ivy', 'jo', 'kai', 'lea', 'max', 'ned', 'ola', 'pia']};
export const GR_SHPOS = {ana:[70, 90], ben:[220, 50], cy:[370, 100], dee:[120, 240], eli:[290, 220], fay:[420, 280], gus:[90, 400], hal:[260, 410], ivy:[600, 70], jo:[760, 50], kai:[920, 110], lea:[580, 230], max:[740, 210], ned:[900, 280], ola:[620, 410], pia:[800, 400]};
export const GR_SHE = [['ana', 'ben'], ['ana', 'dee'], ['ben', 'cy'], ['ben', 'eli'], ['cy', 'eli'], ['cy', 'fay'], ['dee', 'eli'], ['dee', 'gus'], ['eli', 'hal'], ['fay', 'hal'], ['gus', 'hal'],
  ['ivy', 'jo'], ['ivy', 'lea'], ['jo', 'kai'], ['jo', 'max'], ['kai', 'ned'], ['lea', 'max'], ['lea', 'ola'], ['max', 'ned'], ['max', 'pia'], ['ned', 'pia'], ['ola', 'pia'],
  ['cy', 'ivy'], ['fay', 'lea'], ['hal', 'ola']];
NQ_SIMS['gr-shard'] = {
  title:'Splitting a graph over two machines', engine:'graph',
  controls:[{k:'split', type:'seg', label:'Place people by', opts:[['hash', 'hash of the name'], ['city', 'city']], def:'hash'}, {k:'who', type:'select', label:'Friends of friends of', opts:Object.keys(GR_SHPOS).map(x=> [x, x]), def:'eli'}],
  run(p){
    const g = new NqGraph(); Object.keys(GR_SHPOS).forEach(x=> g.addNode(x, 'Person')); GR_SHE.forEach(([a, b])=> g.addEdge(a, 'FRIEND', b));
    const mach = {}; Object.keys(GR_SHPOS).forEach(x=> mach[x] = p.split==='city' ? (GR_CITY.north.includes(x) ? 0 : 1) : (nqMurmur3(x) < 0n ? 0 : 1));
    const cut = GR_SHE.filter(([a, b])=> mach[a]!==mach[b]), steps = [];
    const under = `<rect class="gr-m0" x="4" y="4" width="492" height="462" rx="12"/><rect class="gr-m1" x="504" y="4" width="492" height="462" rx="12"/><text class="gr-cap" x="16" y="458">north</text><text class="gr-cap" x="984" y="458" text-anchor="end">south</text>`;
    const draw = (o={})=> ({html:grScene({pos:GR_SHPOS, under, nodes:Object.keys(GR_SHPOS).map(id=> ({id, cls:(o.m ? 'm' + mach[id] + ' ' : '') + (o.n && o.n[id] || '')})),
      edges:GR_SHE.map(([a, b])=> ({a, b, dir:false, cls:(o.cut && mach[a]!==mach[b] ? 'cut ' : '') + (o.e && o.e[[a, b].sort().join('|')] || '')})), legend:o.m ? [['l-m0', 'machine 1'], ['l-m1', 'machine 2'], ['l-cut', 'friendship across machines']] : null})});
    steps.push({note:`${Object.keys(GR_SHPOS).length} people in two cities. Most friendships stay inside a city; ${GR_SHE.filter(([a, b])=> GR_CITY.north.includes(a)!==GR_CITY.north.includes(b)).length} cross between them. The graph is too big for one machine (pretend), so split it over two.`, view:draw()});
    steps.push({note: p.split==='hash' ? `Place each person by the Murmur3 token of their name, as a two-node Cassandra ring would: negative tokens on machine 1, the rest on machine 2. That gives ${Object.values(mach).filter(x=> x===0).length} and ${Object.values(mach).filter(x=> x===1).length} people, and neighbours land wherever their hash says.` : 'Place each person by city: the north on machine 1, the south on machine 2. Friends mostly end up together.',
      view:draw({m:true}), metrics:[['Machine 1', `${Object.values(mach).filter(x=> x===0).length} people`], ['Machine 2', `${Object.values(mach).filter(x=> x===1).length} people`]]});
    steps.push({note:`${cut.length} of ${GR_SHE.length} friendships now join people on different machines (red). Every time a query walks one, it waits for a network round trip.`, view:draw({m:true, cut:true}), kind: cut.length > 6 ? 'stale' : 'ok', metrics:[['Cut friendships', `${cut.length} of ${GR_SHE.length}`, cut.length > 6 ? 'bad' : 'ok']]});
    const r = g.bfs(p.who, 'FRIEND', 2, 'both'); let cross = 0, hops = 0; const e = {}, n = {[p.who]:'me'};
    r.layers.slice(0, 2).forEach(L=> L.forEach(x=> g.nbrs(x, 'FRIEND', 'both').forEach(y=>{ hops++; const k = [x, y].sort().join('|'); if(mach[x]!==mach[y]){ cross++; e[k] = 'cut on'; } else if(!e[k]) e[k] = 'on'; })));
    r.layers[1].forEach(x=> n[x] = n[x] || 'h1'); (r.layers[2] || []).forEach(x=> n[x] = 'h2');
    let all = 0, allX = 0; Object.keys(GR_SHPOS).forEach(s=>{ const b = g.bfs(s, 'FRIEND', 2, 'both'); b.layers.slice(0, 2).forEach(L=> L.forEach(x=> g.nbrs(x, 'FRIEND', 'both').forEach(y=>{ all++; if(mach[x]!==mach[y]) allX++; }))); });
    steps.push({note:`Friends of friends of ${p.who}: ${grPl(hops, 'edge')} walked, ${cross} of them across machines. Over every person's friends-of-friends query, ${allX} of ${all} edge walks (${Math.round(100*allX/all)}%) cross the network.`,
      view:draw({m:true, cut:true, e, n}), kind: allX/all > .2 ? 'stale' : 'ok', metrics:[['Cross-machine hops here', `${cross} of ${hops}`, cross ? 'bad' : 'ok'], ['All such queries', `${Math.round(100*allX/all)}% cross`, allX/all > .2 ? 'bad' : 'ok'], ['Cut friendships', cut.length]],
      deep:'Hashing spreads load evenly but ignores who is connected to whom. Splitting by community (a city, a tenant, a region) keeps most edges local; finding good splits in general is the hard "graph partitioning" problem. Many graph databases scale reads with full copies on each replica instead of splitting one graph.'});
    return {steps};
  },
  draw:grDraw,
};
