/* 41-nosql-5-cass.js: simulations for the Cassandra track. They run on the cluster model (40-nosql-3-dist.js):
   Cassandra's real Murmur3 token for each key (checked against the DataStax driver in CI), a token ring with virtual
   nodes, leaderless replication with consistency levels, hinted handoff and read repair, and an LSM tree with a commit
   log, memtable, SSTables, Bloom filters, tombstones and compaction. Delays, row sizes and table sizes are stated
   assumptions. Nothing here is a Cassandra server, and the stage says so.

   Pictures: node columns whose partitions and rows are chips (data-k, so a row glides to its new node when a node
   joins, and from the memtable into a new SSTable when it is flushed), and a token ring drawn as coloured arcs. */
import { nqEsc, nqFmt } from './39-db-player.js';
import { NqLsm, nqMurmur3, nqQuorumSim, nqRand, nqRebalance, nqRing } from './40-nosql-3-dist.js';
import { NQ_SIMS, nqStage } from './41-nosql-0-kit.js';
import { mgChip, mgFlow } from './41-nosql-2-mongo.js';
import { rdSp } from './41-nosql-4-redis.js';

export const CS_COL = ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'];
export const csSp = rdSp;
export const csIx = (nodes, n)=> CS_COL[nodes.indexOf(n) % CS_COL.length];
export const csNodeCol = (nodes, n, docs, o={})=> ({id:'node' + n, title:'node ' + n, cls:[csIx(nodes, n), o.cls].filter(Boolean).join(' '), cap:o.cap, docs, empty:o.empty || 'nothing here'});
export const csChip = (k, parts, cls)=> ({d:{}, k, cls, text:parts.map(([t, key])=> csSp(t, key)).join('')});
export const csFlow = (cols, o={})=> ({cols, cls:'dd-flow cs-flow' + (o.cls ? ' ' + o.cls : ''), legend:o.legend});
export const csDraw = v => v.html || ((v.top || '') + mgFlow(v.cols, v) + (v.legend ? `<p class="dd-legend">${v.legend}</p>` : '') + (v.bottom || ''));

/* the token ring: coloured arcs (each arc belongs to the node of the token at its clockwise end), token dots, keys */
export function csRing(ring, o={}){
  const C = 210, Y = 175, R = 118, nodes = ring.nodes;
  const pt = (f, r)=>{ const a = f*2*Math.PI - Math.PI/2; return [C + r*Math.cos(a), Y + r*Math.sin(a)]; };
  const arc = (f0, f1, r)=>{ let d = f1 - f0; if(d <= 0) d += 1; if(ring.toks.length===1) d = .9999; const [x0, y0] = pt(f0, r), [x1, y1] = pt(f0 + d, r); return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${d > .5 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
  const T = ring.toks, show = o.upto == null ? nodes : nodes.slice(0, o.upto);
  const vis = T.filter(t=> show.includes(t.node));
  const arcs = vis.map((t, i)=>{ const prev = vis[(i - 1 + vis.length) % vis.length]; return `<path class="cs-arc ${csIx(nodes, t.node)}${o.dim && o.dim!==t.node ? ' dim' : ''}" d="${arc(prev.f, t.f, R)}"/>`; }).join('');
  const dots = vis.map(t=>{ const [x, y] = pt(t.f, R); return `<circle class="cs-tok ${csIx(nodes, t.node)}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5"/>`; }).join('');
  const walk = o.walk ? `<path class="cs-walk" d="${arc(o.walk.from, o.walk.to, R - 16)}"/>` : '';
  const keys = (o.keys || []).map(k=>{ const [x, y] = pt(k.f, R - 16), [lx, ly] = pt(k.f, R + 24); return `<g class="cs-key${k.cls ? ' ' + k.cls : ''}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/><line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${lx > C + 8 ? 'start' : lx < C - 8 ? 'end' : 'middle'}">${nqEsc(k.k)}</text></g>`; }).join('');
  const sh = ring.shares(), sub = show.length < nodes.length ? nqRing(show, {vnodes:ring.vnodes}).shares() : sh;
  const leg = show.map(n=> `<li class="${csIx(nodes, n)}${o.hl===n ? ' on' : ''}"><i></i><b>node ${nqEsc(n)}</b><span>${(100*sub[n]).toFixed(1)}%</span>${o.count ? `<em>${o.count[n] || 0} key${o.count[n]===1 ? '' : 's'}</em>` : ''}</li>`).join('');
  return `<div class="cs-ringw"><svg class="cs-ring" viewBox="0 0 420 350" role="img" aria-label="Token ring with ${show.length} nodes"><circle class="cs-track" cx="${C}" cy="${Y}" r="${R}"/>${arcs}${walk}${dots}${keys}<text class="cs-top" x="${C}" y="${Y - R + 34}" text-anchor="middle">▲ token 0</text></svg><ul class="cs-leg"><li class="h"><span>share of the ring</span></li>${leg}</ul></div>`;
}

/* ---------- 1. The primary key: partition key and clustering columns ---------- */
export const CS_MSGS = (()=>{ const r = nqRand(7), out = []; ['general', 'random', 'dev'].forEach(ch=>{ for(let d=1; d<=3; d++){ const n = 2 + Math.floor(r()*3); for(let i=0;i<n;i++){ const h = 9 + Math.floor(r()*9), m = Math.floor(r()*60); out.push({channel:ch, day:'dec-0' + d, sent:`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, id:'m' + (out.length + 1)}); } } }); return out; })();
NQ_SIMS['cass-keys'] = {
  title:'Choosing the primary key', engine:'dist',
  controls:[{k:'pk', type:'seg', label:'PRIMARY KEY', opts:[['channel', '((channel), day, sent)'], ['bucket', '((channel, day), sent)'], ['id', '((id))']], def:'bucket'}],
  run(p){
    const nodes = ['A', 'B', 'C', 'D'], ring = nqRing(nodes, {vnodes:4}), steps = [];
    const pkOf = m => p.pk==='channel' ? m.channel : p.pk==='bucket' ? `${m.channel}:${m.day}` : m.id;
    const parts = {}; CS_MSGS.forEach(m=> (parts[pkOf(m)] = parts[pkOf(m)] || []).push(m));
    Object.values(parts).forEach(a=> a.sort((x, y)=> (x.day + x.sent) < (y.day + y.sent) ? -1 : 1));
    const home = {}; Object.keys(parts).forEach(k=> home[k] = ring.owners(k, 1)[0]);
    const label = {channel:'PRIMARY KEY ((channel), day, sent)', bucket:'PRIMARY KEY ((channel, day), sent)', id:'PRIMARY KEY ((id))'}[p.pk];
    const rowsText = k=> p.pk==='id' ? [[k, 1], [parts[k][0].channel], [parts[k][0].day + ' ' + parts[k][0].sent]] : [[k.replace(':', ', '), 1], [parts[k].length + ' rows'], [parts[k].map(m=> (p.pk==='channel' ? m.day.slice(4) + ' ' : '') + m.sent).slice(0, 3).join(' ') + (parts[k].length > 3 ? ' …' : '')]];
    const view = (shown, o={})=> csFlow(nodes.map(n=> csNodeCol(nodes, n, Object.keys(parts).filter(k=> home[k]===n && shown.includes(k)).sort().map(k=> csChip('p|' + k, rowsText(k), (o.hit || []).includes(k) ? 'fresh' : o.all ? 'look' : '')), {cls: o.ask && o.ask.includes(n) ? 'cur' : o.ask ? 'dim' : '', cap:Object.keys(parts).filter(k=> home[k]===n && shown.includes(k)).length + ' partitions'})), {cls:'cs-n4', legend:'one chip = one partition: its key · how many rows · the first rows in clustering order'});
    const keys = Object.keys(parts).sort();
    steps.push({note:`A chat app stores ${CS_MSGS.length} messages in 3 channels over 3 days. The table's primary key decides two things: which node holds a row (the partition key) and the order of rows inside a partition (the clustering column).`, view:view([]), log:[[`CREATE TABLE messages (channel text, day text, sent text, id text, body text,\n  ${label});`, '']]});
    const byCh = ['general', 'random', 'dev'];
    byCh.forEach(ch=>{ const ks = keys.filter(k=> parts[k][0].channel===ch); const shown = keys.filter(k=> byCh.indexOf(parts[k][0].channel) <= byCh.indexOf(ch));
      steps.push({note: p.pk==='id' ? `#${ch}'s ${ks.length} messages: each id hashes to its own token, so they scatter over ${new Set(ks.map(k=> home[k])).size} nodes, one tiny partition each.` : `#${ch}'s messages: the partition key ${p.pk==='channel' ? `(${ch})` : `(${ch}, day)`} hashes to a token, so ${p.pk==='channel' ? 'the whole channel lands on one node' : `each day of it is its own partition, here on ${new Set(ks.map(k=> home[k])).size} node${new Set(ks.map(k=> home[k])).size > 1 ? 's' : ''}`}. Inside a partition rows are kept sorted by sent.`,
        view:view(shown, {hit:ks}), metrics:[['Partitions so far', shown.length], ['Rows in the biggest', Math.max(...shown.map(k=> parts[k].length))]]}); });
    const q = `SELECT * FROM messages WHERE channel = 'general' AND day = 'dec-02' ORDER BY sent DESC;`;
    if(p.pk==='bucket'){ const k = 'general:dec-02'; steps.push({note:`The screen asks for #general on dec-02, newest first. Both partition key values are given, so one token, one node (${home[k]}), one partition, already in order: ${parts[k].length} rows read, ${parts[k].length} returned.`, view:view(keys, {hit:[k], ask:[home[k]]}), kind:'ok', log:[[q, parts[k].slice().reverse().map(m=> `general | dec-02 | ${m.sent}`).join('\n')]], metrics:[['Nodes asked', '1 of 4'], ['Rows read', parts[k].length], ['Biggest partition', Math.max(...keys.map(k=> parts[k].length)) + ' rows']]}); }
    else if(p.pk==='channel'){ const k = 'general', hit = parts[k].filter(m=> m.day==='dec-02');
      steps.push({note:`One node (${home[k]}) and one partition answer, and the rows are sorted by day then sent, so dec-02 is one contiguous slice. But this partition holds every message #general will ever get: it never stops growing.`, view:view(keys, {hit:[k], ask:[home[k]]}), kind:'stale', log:[[q.replace('ORDER BY sent DESC', 'ORDER BY day DESC, sent DESC'), hit.slice().reverse().map(m=> `general | dec-02 | ${m.sent}`).join('\n')]], metrics:[['Nodes asked', '1 of 4'], ['Rows in #general\'s partition', parts[k].length, 'bad'], ['After a year at this rate', Math.round(parts[k].length/3*365) + ' rows', 'bad']]}); }
    else { const hit = CS_MSGS.filter(m=> m.channel==='general' && m.day==='dec-02');
      steps.push({note:`channel is not part of the key, so Cassandra refuses the query unless you add ALLOW FILTERING. Then it asks every node and reads every row to keep ${hit.length}, and the rows come back unsorted.`, view:view(keys, {all:true, ask:nodes}), kind:'fail', log:[[q, 'InvalidRequest: Cannot execute this query as it might involve data filtering and thus may have unpredictable performance. If you want to execute this query despite the performance unpredictability, use ALLOW FILTERING', 'bad']], metrics:[['Nodes asked', '4 of 4', 'bad'], ['Rows read', CS_MSGS.length, 'bad'], ['Rows returned', hit.length]]}); }
    steps.push({note:'Rule of thumb: the partition key is what every query gives you exactly, bucketed (by day, week…) so no partition grows forever; the clustering columns are how you want the rows sorted.', view:view(keys),
      deep:'Placement here hashes the key text with Cassandra\'s Murmur3. For a composite partition key Cassandra hashes a packed form of both values, so real tokens differ from these, but the rule is the same.'});
    return {steps};
  },
  draw:csDraw,
};

/* ---------- 2. The token ring and virtual nodes ---------- */
NQ_SIMS['cass-ring'] = {
  title:'The token ring and virtual nodes', engine:'dist',
  controls:[{k:'nodes', type:'range', label:'Nodes', min:3, max:6, def:4}, {k:'vnodes', type:'seg', label:'Tokens per node (num_tokens)', opts:[['1', '1'], ['4', '4'], ['16', '16']], def:'1'}],
  run(p){
    const ids = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, +p.nodes), v = +p.vnodes, ring = nqRing(ids, {vnodes:v}), steps = [];
    const K = ['user:ana', 'user:ben', 'cart:7', 'order:42', 'page:home'];
    steps.push({note:`Cassandra arranges every possible token on a ring. Each of the ${ids.length} nodes takes ${v} token${v > 1 ? 's' : ''} on it (num_tokens = ${v}), placed by hashing.`, view:{html:csRing(ring, {upto:0})}});
    ids.forEach((n, i)=> steps.push({note:`Node ${n} joins and takes ${v > 1 ? `${v} tokens` : 'its token'}. It now owns every arc that ends at one of its tokens (walking clockwise).`, view:{html:csRing(ring, {upto:i + 1, hl:n})}}));
    const sh = ring.shares(), vals = Object.values(sh), hi = Math.max(...vals), lo = Math.min(...vals);
    const placed = [], count = {};
    K.forEach(k=>{ const f = ring.find(k), o = ring.owners(k, 1)[0], t = ring.toks[f.i]; placed.push({k, f:f.f}); count[o] = (count[o] || 0) + 1;
      steps.push({note:`${k} hashes to token ${String(f.tok).slice(0, 7)}…. Walk clockwise from there to the next node token: it belongs to node ${o}.`, view:{html:csRing(ring, {keys:placed.map(x=> ({...x, cls:x.k===k ? 'on' : ''})), walk:{from:f.f, to:t.f}, hl:o, count})}, log:[[`SELECT token('${k}');`, String(f.tok)]], metrics:[['Owner', 'node ' + o]]}); });
    steps.push({note:`Share of the ring: the biggest node owns ${(100*hi).toFixed(1)}%, the smallest ${(100*lo).toFixed(1)}% (a fair share would be ${(100/ids.length).toFixed(1)}%). ${v===1 ? 'With one token each, random placement leaves big gaps. Try 16 tokens per node.' : `With ${v} tokens each the arcs are smaller and more even.`}`,
      view:{html:csRing(ring, {keys:placed, count})}, kind: hi/lo > 2 ? 'stale' : 'ok', metrics:[['Biggest share', (100*hi).toFixed(1) + '%', hi/lo > 2 ? 'bad' : ''], ['Smallest share', (100*lo).toFixed(1) + '%'], ['Biggest ÷ smallest', (hi/lo).toFixed(2) + '×', hi/lo > 2 ? 'bad' : 'ok']],
      deep:'Token values are Cassandra\'s Murmur3 for each key. Node tokens here come from hashing "node#i"; real clusters pick them with an allocation algorithm that balances better. Cassandra 4 and later default to num_tokens = 16.'});
    return {steps};
  },
  draw:csDraw,
};

/* ---------- 3. Replication factor ---------- */
NQ_SIMS['cass-rf'] = {
  title:'Replication factor and failures', engine:'dist',
  controls:[{k:'rf', type:'range', label:'Replication factor (RF)', min:1, max:3, def:3}, {k:'down', type:'seg', label:'Nodes down', opts:[['0', 'none'], ['1', 'one'], ['2', 'two']], def:'1'}],
  run(p){
    const nodes = ['A', 'B', 'C', 'D', 'E'], ring = nqRing(nodes, {vnodes:4}), RF = +p.rf, steps = [];
    const K = ['user:ana', 'user:ben', 'user:cy', 'user:dee', 'user:eli', 'user:fay'];
    const reps = Object.fromEntries(K.map(k=> [k, ring.owners(k, RF)]));
    const down = ['C', 'E'].slice(0, +p.down), Q = Math.floor(RF/2) + 1;
    const view = (upto, o={})=> csFlow(nodes.map(n=> csNodeCol(nodes, n, K.slice(0, upto).filter(k=> reps[k].includes(n)).map(k=> csChip(`r|${k}|${n}`, [[k, 1], [reps[k][0]===n ? 'first' : 'copy']], o.k===k ? 'fresh' : (o.bad || []).includes(k) ? 'fail cur' : '')), {cls: down.includes(n) && o.down ? 'dim' : '', cap: down.includes(n) && o.down ? 'DOWN' : ''})), {cls:'cs-n5'});
    steps.push({note:`Five nodes. With replication factor ${RF} every row is stored on ${RF} node${RF > 1 ? 's' : ''}: the owner of its token and the next ${RF - 1} different node${RF - 1===1 ? '' : 's'} clockwise round the ring.`, view:view(0), log:[[`CREATE KEYSPACE app WITH replication = {'class': 'SimpleStrategy', 'replication_factor': ${RF}};`, '']]});
    K.forEach((k, i)=> steps.push({note:`${k} → ${reps[k].join(', ')}.`, view:view(i + 1, {k})}));
    if(down.length){
      const none = K.filter(k=> reps[k].every(n=> down.includes(n))), noQ = K.filter(k=> reps[k].filter(n=> !down.includes(n)).length < Q);
      steps.push({note:`Node${down.length > 1 ? 's' : ''} ${down.join(' and ')} go${down.length > 1 ? '' : 'es'} down. ${none.length ? `${none.join(', ')} ${none.length > 1 ? 'have' : 'has'} no live copy at all: unreadable until a node returns.` : 'Every row still has a live copy, so a read at consistency ONE works for all of them.'} ${noQ.length ? `${noQ.length} row${noQ.length > 1 ? 's' : ''} can't reach QUORUM (${Q} of ${RF} replicas).` : `Every row still has ${Q} live replicas, so QUORUM works too.`}`,
        view:view(K.length, {down:true, bad:noQ}), kind: none.length ? 'fail' : noQ.length ? 'stale' : 'ok', metrics:[['Rows with no live copy', none.length, none.length ? 'bad' : 'ok'], ['Rows that fail at QUORUM', noQ.length, noQ.length ? 'bad' : 'ok'], ['QUORUM', `${Q} of ${RF}`]]});
    }
    steps.push({note:`RF = 3 is the usual choice: with QUORUM reads and writes (2 of 3), any one node can be down and every query still works. More copies cost more disk and more write traffic.`, view:view(K.length, {down:true}),
      deep:'This uses SimpleStrategy for clarity. Production keyspaces use NetworkTopologyStrategy, which places replicas in different racks and data centres.'});
    return {steps};
  },
  draw:csDraw,
};

/* ---------- 4. Adding a node ---------- */
NQ_SIMS['cass-scale'] = {
  title:'Adding a node: who moves?', engine:'dist',
  controls:[{k:'from', type:'range', label:'Nodes before', min:3, max:5, def:3}, {k:'scheme', type:'seg', label:'Placement', opts:[['ring', 'Token ring (16 tokens each)'], ['mod', 'hash mod N']], def:'ring'}],
  run(p){
    const all = ['A', 'B', 'C', 'D', 'E', 'F'], before = all.slice(0, +p.from), after = all.slice(0, +p.from + 1), nw = after[after.length - 1], steps = [];
    const K = Array.from({length:18}, (_, i)=> 'k' + String(i + 1).padStart(2, '0')), big = Array.from({length:1000}, (_, i)=> 'key' + i);
    const ring = p.scheme==='ring';
    const r0 = nqRing(before, {vnodes:16}), r1 = nqRing(after, {vnodes:16});
    const mod = (k, n)=> after[Number(BigInt.asUintN(64, nqMurmur3(k)) % BigInt(n))];
    const own0 = k=> ring ? r0.owners(k, 1)[0] : mod(k, before.length), own1 = k=> ring ? r1.owners(k, 1)[0] : mod(k, after.length);
    const view = (own, o={})=> csFlow(after.map(n=> csNodeCol(after, n, K.filter(k=> own(k)===n).map(k=> csChip('k|' + k, [[k, 1]], (o.moved || []).includes(k) ? 'fresh' : '')), {cls: n===nw && !o.joined ? 'dim' : n===nw ? 'cur' : '', cap: n===nw && !o.joined ? 'not yet' : K.filter(k=> own(k)===n).length + ' keys', empty: n===nw && !o.joined ? 'joins next' : 'none'})), {cls:'cs-n' + after.length});
    steps.push({note:`${before.length} nodes hold 18 keys (and 1,000 more off screen), placed by ${ring ? 'a token ring with 16 tokens per node' : 'hash(key) mod ' + before.length}.`, view:view(own0)});
    const moved = K.filter(k=> own0(k)!==own1(k));
    const reb = nqRebalance(big, before, after, {vnodes:16});
    const bigMoved = ring ? reb.ringMoved.length : reb.modMoved.length;
    steps.push({note:`Node ${nw} joins. ${ring ? `It takes 16 new tokens, so it takes over small arcs from every other node. Only the keys on those arcs move, all to ${nw}.` : `Now it is hash mod ${after.length}, so almost every key's answer changes, and keys move between old nodes too.`}`, view:view(own1, {joined:true, moved}), kind: ring ? 'ok' : 'fail',
      metrics:[['Shown keys that moved', `${moved.length} of 18`, ring ? '' : 'bad'], ['Of 1,000 keys, moved', `${bigMoved} (${(bigMoved/10).toFixed(1)}%)`, ring ? 'ok' : 'bad'], ['Ideal', `${(100/after.length).toFixed(1)}% (only what ${nw} should own)`]]});
    steps.push({note: ring ? `About 1 in ${after.length} keys move, the least possible: ${nw} streams just its new ranges from the others while the cluster keeps serving. Switch to "hash mod N" to see the alternative.` : `With mod N, ${(bigMoved/10).toFixed(0)}% of all data has to be copied across the network just to add one machine. That is why Cassandra, DynamoDB and Riak use a ring.`, view:view(own1, {joined:true}),
      deep:`Counts are computed by placing all 1,000 keys both ways with Cassandra's Murmur3 hash. Ring: ${reb.ringMoved.length} moved; mod N: ${reb.modMoved.length} moved.`});
    return {steps};
  },
  draw:csDraw,
};

/* ---------- 5. Queries must name the partition ---------- */
export const CS_ORDERS = (()=>{ const r = nqRand(11), out = []; ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].forEach(c=>{ const n = 2 + Math.floor(r()*3); for(let i=0;i<n;i++) out.push({customer:c, placed:`dec-${String(1 + Math.floor(r()*28)).padStart(2, '0')}`, status: r() < .3 ? 'open' : 'shipped', total: 10 + Math.floor(r()*90)}); }); out.forEach(o=> o.k = o.customer + o.placed); return out; })();
NQ_SIMS['cass-query'] = {
  title:'What a query may ask', engine:'dist',
  controls:[{k:'q', type:'seg', label:'Query', opts:[['pk', 'one customer'], ['range', 'one customer, a date range'], ['nopk', 'a date range, any customer'], ['index', 'status = open (secondary index)']], def:'pk'}],
  run(p){
    const nodes = ['A', 'B', 'C', 'D'], ring = nqRing(nodes, {vnodes:4}), steps = [];
    const parts = {}; CS_ORDERS.forEach(o=> (parts[o.customer] = parts[o.customer] || []).push(o)); Object.values(parts).forEach(a=> a.sort((x, y)=> x.placed < y.placed ? -1 : 1));
    const home = Object.fromEntries(Object.keys(parts).map(c=> [c, ring.owners(c, 1)[0]]));
    const view = (o={})=> csFlow(nodes.map(n=> csNodeCol(nodes, n, Object.keys(parts).filter(c=> home[c]===n).flatMap(c=> parts[c].map(x=> csChip('o|' + x.k, [[c, 1], [x.placed], [x.status]], (o.hit || []).includes(x.k) ? 'fresh' : (o.read || []).includes(x.k) ? 'look' : o.read ? 'dim' : ''))), {cls: o.ask ? (o.ask.includes(n) ? 'cur' : 'dim') : ''})), {cls:'cs-n4', legend:'customer (partition key) · placed (clustering column) · status'});
    steps.push({note:`orders_by_customer: PRIMARY KEY ((customer), placed). ${CS_ORDERS.length} orders in ${Object.keys(parts).length} partitions on 4 nodes, each partition sorted by date.`, view:view(), log:[['CREATE TABLE orders_by_customer (customer text, placed text, status text, total int,\n  PRIMARY KEY ((customer), placed));', '']]});
    const fmt = a=> a.map(x=> `${x.customer} | ${x.placed} | ${x.status} | ${x.total}`).join('\n') || '(0 rows)';
    if(p.q==='pk' || p.q==='range'){
      const c = 'c2', n = home[c], hit = p.q==='pk' ? parts[c] : parts[c].filter(x=> x.placed >= 'dec-10' && x.placed <= 'dec-20');
      const cql = p.q==='pk' ? `SELECT * FROM orders_by_customer WHERE customer = 'c2';` : `SELECT * FROM orders_by_customer WHERE customer = 'c2' AND placed >= 'dec-10' AND placed <= 'dec-20';`;
      steps.push({note:`customer = 'c2' is the partition key, so the coordinator hashes it and goes straight to node ${n}${p.q==='range' ? ', then reads the date range as one sorted slice inside the partition' : ''}.`, view:view({ask:[n], read:parts[c].map(x=> x.k), hit:hit.map(x=> x.k)}), kind:'ok', log:[[cql, fmt(hit)]], metrics:[['Nodes asked', '1 of 4', 'ok'], ['Rows read', p.q==='range' ? hit.length : parts[c].length], ['Rows returned', hit.length]]});
      steps.push({note: p.q==='range' ? 'Ranges (&gt;, &lt;, &gt;=, &lt;=) work on clustering columns, in key order, once the partition is fixed. That is the second half of query-first design.' : 'Every query that gives the full partition key is a single-partition read. This is the fast path Cassandra is built for.', view:view({ask:[n], hit:hit.map(x=> x.k)})});
    } else if(p.q==='nopk'){
      const hit = CS_ORDERS.filter(x=> x.placed >= 'dec-10' && x.placed <= 'dec-20');
      steps.push({note:'No customer given. placed is a clustering column, but without the partition key Cassandra doesn\'t know which partitions to read, so it refuses.', view:view(), kind:'fail', log:[["SELECT * FROM orders_by_customer WHERE placed >= 'dec-10' AND placed <= 'dec-20';", 'InvalidRequest: Cannot execute this query as it might involve data filtering and thus may have unpredictable performance. If you want to execute this query despite the performance unpredictability, use ALLOW FILTERING', 'bad']]});
      steps.push({note:`With ALLOW FILTERING it runs a scan: every node, every partition, all ${CS_ORDERS.length} rows read to return ${hit.length}. With millions of customers it would time out.`, view:view({ask:nodes, read:CS_ORDERS.map(x=> x.k), hit:hit.map(x=> x.k)}), kind:'fail', log:[["… ALLOW FILTERING;", fmt(hit)]], metrics:[['Nodes asked', '4 of 4', 'bad'], ['Rows read', CS_ORDERS.length, 'bad'], ['Rows returned', hit.length]]});
      steps.push({note:'The fix: a second table keyed for this question, for example orders_by_day with PRIMARY KEY ((day), customer), written alongside the first.', view:view()});
    } else {
      const hit = CS_ORDERS.filter(x=> x.status==='open');
      steps.push({note:'CREATE INDEX on status. Each node indexes only its own rows, so the index can\'t say which node holds "open" orders.', view:view(), log:[['CREATE INDEX ON orders_by_customer (status);', '']]});
      steps.push({note:`So the coordinator asks every node's local index. It works, and returns ${hit.length} rows, but each query costs a round trip to all 4 nodes, and more as the cluster grows.`, view:view({ask:nodes, hit:hit.map(x=> x.k), read:hit.map(x=> x.k)}), kind:'stale', log:[["SELECT * FROM orders_by_customer WHERE status = 'open';", fmt(hit)]], metrics:[['Nodes asked', '4 of 4', 'bad'], ['Rows returned', hit.length]],
        deep:'Secondary indexes suit a query that also gives the partition key, or a rare admin query. For a hot query, build a table keyed for it.'});
    }
    return {steps};
  },
  draw:csDraw,
};

/* ---------- 6. One table per query ---------- */
export const CS_POSTS = [['ana', 'general', '09:02'], ['ben', 'general', '09:05'], ['ana', 'dev', '09:07'], ['cy', 'dev', '09:12'], ['ben', 'random', '09:20'], ['ana', 'general', '09:31']];
NQ_SIMS['cass-denorm'] = {
  title:'One table per query', engine:'dist',
  controls:[{k:'design', type:'seg', label:'Design', opts:[['one', 'one table: by channel'], ['two', 'two tables: by channel and by user']], def:'two'}],
  run(p){
    const two = p.design==='two', steps = [], posts = CS_POSTS.map(([u, ch, t], i)=> ({u, ch, t, id:'m' + (i + 1)}));
    const view = (n, o={})=>{ const shown = posts.slice(0, n);
      const byCh = ['general', 'dev', 'random'].map(ch=> ({id:'ch', title:'messages_by_channel', cap:`partition ${ch}`, cls:o.read==='ch' && o.part===ch ? 'cur' : o.read==='scan' ? 'cur' : '', docs:shown.filter(x=> x.ch===ch).map(x=> csChip('c|' + x.id, [[x.ch, 1], [x.t], [x.u]], o.fresh===x.id ? 'fresh' : (o.hit || []).includes(x.id) ? 'look' : ''))}));
      const byU = ['ana', 'ben', 'cy'].map(u=> ({id:'us', title:'messages_by_user', cap:`partition ${u}`, cls:o.read==='u' && o.part===u ? 'cur' : '', docs:shown.filter(x=> x.u===u).map(x=> csChip('u|' + x.id, [[x.u, 1], [x.t], [x.ch]], o.fresh===x.id ? 'fresh' : (o.hit || []).includes(x.id) ? 'look' : ''))}));
      return {html:`<div class="cs-tables"><div class="cs-tab"><h4>messages_by_channel <small>((channel), sent)</small></h4>${mgFlow(byCh.map((c, i)=> ({...c, id:'ch' + i, title:c.cap.replace('partition ', '#'), cap:c.docs.length + ' rows'})), {cls:'dd-flow cs-n3'})}</div>${two ? `<div class="cs-tab"><h4>messages_by_user <small>((user), sent)</small></h4>${mgFlow(byU.map((c, i)=> ({...c, id:'us' + i, title:c.cap.replace('partition ', ''), cap:c.docs.length + ' rows'})), {cls:'dd-flow cs-n3'})}</div>` : ''}</div>`}; };
    steps.push({note: two ? 'Two questions: "show a channel" and "show everything one user wrote". Each gets its own table, keyed for that question.' : 'One table, keyed by channel. It answers "show a channel" well. The other screen wants everything one user wrote.', view:view(0)});
    posts.forEach((x, i)=> steps.push({note: two ? `${x.u} posts in #${x.ch}: the app writes the message twice, into both tables, in one logged batch so either both writes happen or the batch is retried.` : `${x.u} posts in #${x.ch}: one write.`, view:view(i + 1, {fresh:x.id}),
      log:[[two ? `BEGIN BATCH\n  INSERT INTO messages_by_channel (channel, sent, user) VALUES ('${x.ch}', '${x.t}', '${x.u}');\n  INSERT INTO messages_by_user (user, sent, channel) VALUES ('${x.u}', '${x.t}', '${x.ch}');\nAPPLY BATCH;` : `INSERT INTO messages_by_channel (channel, sent, user) VALUES ('${x.ch}', '${x.t}', '${x.u}');`, '']], metrics:[['Writes so far', (i + 1)*(two ? 2 : 1)], ['Rows stored', (i + 1)*(two ? 2 : 1)]]}));
    const mine = posts.filter(x=> x.u==='ana');
    steps.push({note:'Screen 1: #general. One partition of messages_by_channel, in order.', view:view(posts.length, {read:'ch', part:'general', hit:posts.filter(x=> x.ch==='general').map(x=> x.id)}), kind:'ok', log:[["SELECT * FROM messages_by_channel WHERE channel = 'general';", `${posts.filter(x=> x.ch==='general').length} rows`]], metrics:[['Partitions read', 1]]});
    steps.push({note: two ? `Screen 2: ana's messages. One partition of messages_by_user: ${mine.length} rows, nothing else read.` : `Screen 2: ana's messages. user is not the partition key, so this needs ALLOW FILTERING: every partition of every channel is read to find ${mine.length} rows.`, view:view(posts.length, two ? {read:'u', part:'ana', hit:mine.map(x=> x.id)} : {read:'scan', hit:mine.map(x=> x.id)}), kind: two ? 'ok' : 'fail',
      log:[[two ? "SELECT * FROM messages_by_user WHERE user = 'ana';" : "SELECT * FROM messages_by_channel WHERE user = 'ana' ALLOW FILTERING;", `${mine.length} rows`]], metrics:[['Partitions read', two ? 1 : 3, two ? 'ok' : 'bad'], ['Rows read', two ? mine.length : posts.length, two ? '' : 'bad']]});
    steps.push({note: two ? 'The trade: every message is stored twice and every post costs two writes. Cassandra writes are cheap and disk is cheap; a scan across the cluster is not.' : 'Switch the design to two tables to see the usual Cassandra answer: write more, so every read is one partition.', view:view(posts.length),
      deep:'Materialized views can maintain the second table for you, but they are marked experimental in Cassandra and many teams write both tables from the app instead.'});
    return {steps};
  },
  draw:csDraw,
};

/* ---------- 7 and 8. Consistency levels, hinted handoff and read repair (the leaderless model) ---------- */
export function csQuorumView(f, key, reps, o={}){
  const W = 1000, H = 440, cx = 590, cy = 225, R = 170, ids = f.nodes.map(n=> n.id);
  const ms = [{id:'coord', kind:'coord', x:120, y:225, title:'Coordinator', tag:o.tag || ''}];
  f.nodes.forEach((n, i)=>{ const a = -Math.PI/2 + 2*Math.PI*i/ids.length, rep = reps.includes(n.id), d = n.data[key];
    ms.push({id:n.id, kind:'node', x:cx + R*Math.cos(a)*1.3, y:cy + R*Math.sin(a), title:'node ' + n.id, tag: !n.up ? 'down' : rep ? 'replica' : '', st: !n.up ? 'down' : rep ? (o.stale && o.stale.includes(n.id) ? 'bad' : '') : 'dim', w:.85,
      body: rep ? `<span class="nq-v">${d ? nqEsc(d.v) : '–'}</span>${n.hints ? `<span class="nq-chip t-warn">${n.hints} hint${n.hints > 1 ? 's' : ''} kept</span>` : ''}` : (n.hints ? `<span class="nq-chip t-warn">${n.hints} hint${n.hints > 1 ? 's' : ''} kept</span>` : '')}); });
  return nqStage(W, H, ms, f.nodes.filter(n=> reps.includes(n.id)).map(n=> ['coord', n.id, n.up ? 'on' : 'cut']));
}
export const csMsgs = f => f.msgs.map(m=> ({...m, from: m.from==='client' ? 'coord' : m.from, to: m.to==='client' ? 'coord' : m.to}));
export const CS_CL = {ONE:1, QUORUM:2, ALL:3};
NQ_SIMS['cass-cl'] = {
  title:'Consistency levels: ONE, QUORUM, ALL', engine:'dist',
  controls:[{k:'w', type:'seg', label:'Write at', opts:[['ONE', 'ONE'], ['QUORUM', 'QUORUM'], ['ALL', 'ALL']], def:'ONE'}, {k:'r', type:'seg', label:'Read at', opts:[['ONE', 'ONE'], ['QUORUM', 'QUORUM'], ['ALL', 'ALL']], def:'ONE'}, {k:'down', type:'seg', label:'Replica down', opts:[['no', 'none'], ['yes', 'one']], def:'no'}],
  run(p){
    const nodes = ['A', 'B', 'C', 'D', 'E'], key = 'balance:ana', reps = nqRing(nodes, {vnodes:4}).owners(key, 3);
    const W = CS_CL[p.w], R = CS_CL[p.r], lat = {[reps[0]]:4, [reps[1]]:12, [reps[2]]:30};
    /* the read is served first by the replica the write reached last: the worst case for freshness */
    const rlat = {[reps[0]]:30, [reps[1]]:14, [reps[2]]:3};
    const script = [{at:0, op:'write', key, val:'100'}, {at:200, op:'write', key, val:'80'}, {at:201, afterAck:1, op:'read', key, lat:rlat}];
    if(p.down==='yes') script.push({at:150, op:'down', node:reps[1]});
    const sim = nqQuorumSim({nodes, vnodes:4, N:3, W, R, lat, jitter:0, seed:1, hinted:false, readRepair:false}, script);
    let stale = 0, fails = 0, reads = 0;
    for(let s=1; s<=200; s++){ const res = nqQuorumSim({nodes, vnodes:4, N:3, W, R, lat, jitter:20, seed:s, hinted:false, readRepair:false}, script).results; res.forEach(x=>{ if(!x.ok) fails++; if(x.op==='read' && x.ok){ reads++; if(!x.fresh) stale++; } }); }
    const steps = sim.frames.map(f=> ({note:f.note, view:{html:csQuorumView(f, key, reps), msgs:csMsgs(f)}, kind:f.kind, metrics:[['Replicas', reps.join(', ')], ['Write / read', `${p.w} (${W}) / ${p.r} (${R})`]]}));
    steps[0].log = [[`CONSISTENCY ${p.w};\nUPDATE accounts SET balance = 80 WHERE id = 'ana';\nCONSISTENCY ${p.r};\nSELECT balance FROM accounts WHERE id = 'ana';`, '']];
    const last = sim.frames[sim.frames.length - 1], ok = R + W > 3;
    const ops = 200*sim.results.length;
    steps.push({note: fails ? `${fails} of ${ops} operations failed over 200 runs: with a replica down, ${W===3 ? 'a write at ALL' : 'a read at ALL'} can't get all 3 answers. ${R + W > 3 ? 'The reads that ran were never stale.' : `${stale} of ${reads} reads were stale.`} QUORUM keeps working with one replica down.` : ok ? `${W} + ${R} > 3 replicas: the read always meets at least one replica that took the write. Over 200 runs with random delays, 0 stale reads.` : `${W} + ${R} ≤ 3: the read can be answered only by replicas the write hasn't reached. Over 200 runs with random delays, ${stale} of ${reads} reads were stale.${fails ? ` ${fails} operations failed.` : ''}`,
      view:{html:csQuorumView(last, key, reps)}, kind: fails ? 'fail' : stale ? 'stale' : 'ok', metrics:[['W + R', `${W} + ${R} = ${W + R}`], ['Stale reads (200 runs)', `${stale} of ${reads}`, stale ? 'bad' : 'ok'], ['Failed operations', `${fails} of ${ops}`, fails ? 'bad' : 'ok']],
      deep:`${p.down==='yes' ? 'With one of 3 replicas down, ALL can\'t succeed; QUORUM (2) still can. ' : ''}Delays are assumptions: the write reaches the replicas in 4, 12 and 30 ms; the read's fastest replica is the one the write reaches last. LOCAL_QUORUM, used with several data centres, counts only replicas in the local one.`});
    return {steps};
  },
  draw:csDraw,
};

NQ_SIMS['cass-repair'] = {
  title:'Hinted handoff and read repair', engine:'dist',
  controls:[{k:'hints', type:'seg', label:'Hinted handoff', opts:[['on', 'on'], ['off', 'off']], def:'on'}, {k:'rr', type:'seg', label:'Read repair', opts:[['on', 'on'], ['off', 'off']], def:'on'}],
  run(p){
    const nodes = ['A', 'B', 'C', 'D', 'E'], key = 'cart:7', reps = nqRing(nodes, {vnodes:4}).owners(key, 3), late = reps[2];
    const lat = {[reps[0]]:6, [reps[1]]:9, [late]:3};
    const script = [{at:0, op:'write', key, val:'1 item'}, {at:100, op:'down', node:late}, {at:200, op:'write', key, val:'2 items'}, {at:400, op:'up', node:late}, {at:500, op:'read', key, R:1}, {at:600, op:'read', key, R:2}, {at:700, op:'read', key, R:1}];
    const sim = nqQuorumSim({nodes, vnodes:4, N:3, W:2, R:2, lat, jitter:0, seed:1, hinted:p.hints==='on', readRepair:p.rr==='on'}, script);
    const steps = sim.frames.map(f=>{ const d = f.nodes.find(n=> n.id===late).data[key], newest = '2 items';
      return {note:f.note, view:{html:csQuorumView(f, key, reps, {stale: d && d.v!==newest && f.t >= 200 ? [late] : []}), msgs:csMsgs(f)}, kind:f.kind, metrics:[[`node ${late} holds`, d ? d.v : '–', d && d.v!==newest && f.t >= 200 ? 'bad' : '']]}; });
    const reads = sim.results.filter(x=> x.op==='read'), last = sim.frames[sim.frames.length - 1], fin = last.nodes.find(n=> n.id===late).data[key];
    steps.push({note: p.hints==='on' ? `Hinted handoff did the work: a neighbour kept the missed write and replayed it when ${late} came back, so even a read at ONE from ${late} was fresh.` : p.rr==='on' ? `Without hints, ${late} came back stale and a read at ONE returned the old cart. The QUORUM read noticed the difference and repaired ${late}, so the next ONE read was fresh.` : `With neither, ${late} stays stale until someone runs nodetool repair: every read at ONE that lands on it returns the old cart.`,
      view:{html:csQuorumView(last, key, reps, {stale: fin && fin.v!=='2 items' ? [late] : []})}, kind: reads.some(x=> !x.fresh) ? 'stale' : 'ok', metrics:[['Stale reads', `${reads.filter(x=> !x.fresh).length} of ${reads.length}`, reads.some(x=> !x.fresh) ? 'bad' : 'ok'], [`node ${late} at the end`, fin ? fin.v : '–', fin && fin.v!=='2 items' ? 'bad' : 'ok']],
      deep:`Writes are at QUORUM. Reads: ONE, then QUORUM, then ONE; ${late} answers fastest. In Cassandra hints are kept for max_hint_window (3 hours by default); a node down longer needs a full repair. Since Cassandra 4, read repair happens only on reads above ONE that see a mismatch, as here.`});
    return {steps};
  },
  draw:csDraw,
};

/* ---------- 9 to 12. The storage engine: commit log, memtable, SSTables, Bloom filters, tombstones, compaction ---------- */
export function csLsmView(t, o={}){
  const row = (r, where)=> csChip(`${r.k}|${r.ts}`, [[r.k, 1], [r.tomb ? 'tombstone' : r.v], ['t' + r.ts]], [r.tomb ? 'dead' : '', (o.hit && o.hit.k===r.k && o.hit.where===where) ? 'fresh' : (o.fresh || []).includes(r.ts) ? 'fresh' : '', (o.gone || []).includes(r.ts) ? 'dim' : ''].filter(Boolean).join(' '));
  const st = where=> o.path ? (o.path.find(x=> x.where===where) || {}) : {};
  const tag = where=>{ const s = st(where); return s.hit ? 'found' : s.skip==='bloom' ? 'skip: filter' : s.skip==='range' ? 'skip: range' : s.falsePositive ? 'false maybe' : s.where ? 'checked' : ''; };
  const cls = where=>{ const s = st(where); return s.hit ? 'cur' : s.skip ? 'dim' : s.falsePositive ? 'cs-fp' : s.where ? 'cur' : ''; };
  const bloom = tb=> o.bloom ? `<div class="cs-bits">${tb.bloom.bits.map((b, i)=> `<i class="${b ? 'on' : ''}${o.probe && o.probe.includes(i) ? ' p' : ''}"></i>`).join('')}</div>` : '';
  const log = o.log ? `<section class="mg-col cs-log" data-home="log"><header><b>commit log</b><small>${t.log.length} entries</small></header><div class="mg-col-b">${t.log.slice(-6).map(r=> mgChip({}, {k:'log|' + r.ts, text:csSp(r.k, 1) + csSp(r.tomb ? 'delete' : r.v), cls:(o.fresh || []).includes(r.ts) ? 'fresh' : ''})).join('') || '<p class="mg-none">empty</p>'}</div></section>` : '';
  const cols = [{id:'mem', title:'memtable (RAM)', cap:tag('memtable') || `${t.mem.size} of ${t.limit}`, cls:'cs-mem ' + cls('memtable'), docs:[...t.mem.values()].sort((a, b)=> a.k < b.k ? -1 : 1).map(r=> row(r, 'memtable')), empty:'empty'},
    ...t.tables.map(tb=> ({id:tb.id, title:tb.id, cap:tag(tb.id) || `${tb.rows.length} rows`, cls:cls(tb.id), docs:tb.rows.map(r=> row(r, tb.id))}))];
  const fl = mgFlow(cols, {cls:'dd-flow cs-lsm'});
  const bl = o.bloom ? `<div class="cs-blooms">${t.tables.map(tb=> `<div class="cs-bl ${cls(tb.id)}"><span>${tb.id} filter</span>${bloom(tb)}</div>`).join('')}</div>` : '';
  return {html:`<div class="cs-lsmw">${log ? `<div class="cs-logw">${log}</div>` : ''}${fl}${bl}</div>`};
}
NQ_SIMS['cass-write'] = {
  title:'The write path: commit log, memtable, SSTable', engine:'dist',
  controls:[{k:'mem', type:'range', label:'Memtable holds (rows)', min:2, max:5, def:3}],
  run(p){
    const t = new NqLsm({memtable:+p.mem, bloomBits:24, bloomK:3}), steps = [];
    const W = [['ana', '3 items'], ['ben', '1 item'], ['cy', '5 items'], ['ana', '4 items'], ['dee', '2 items'], ['eli', '1 item'], ['ben', '0 items']];
    steps.push({note:'A node stores rows in an LSM tree. Every write does two cheap things: append to the commit log on disk (for crash safety) and update the memtable in memory (sorted by key). Nothing on disk is rewritten.', view:csLsmView(t, {log:true})});
    W.forEach(([k, v], wi)=>{ const before = t.mem.size, ts = t.ts + 1, o = t.put(k, v);
      steps.push({note: o.flushed ? `Write ${k} = ${v}. The memtable is now full (${t.limit} rows), so it is flushed: written out once, in key order, as a new immutable file ${o.flushed.id}. The commit log is cleared.` : `Write ${k} = ${v}: appended to the commit log and put in the memtable${t.mem.get(k) && before===t.mem.size ? `, replacing the older value of ${k} in memory` : ''}. The client gets its acknowledgement.`,
        view:csLsmView(t, {log:true, fresh:[ts]}), kind: o.flushed ? 'ok' : '', log:[[`UPDATE carts SET items = '${v}' WHERE user = '${k}';`, '']], metrics:[['Memtable', `${t.mem.size} of ${t.limit}`], ['SSTables on disk', t.tables.length], ['Disk writes so far', `${wi + 1} log appends, ${t.n} flush${t.n===1 ? '' : 'es'}`]]}); });
    const dup = t.tables.flatMap(tb=> tb.rows.map(r=> r.k)).concat([...t.mem.keys()]);
    const twice = [...new Set(dup.filter((k, i)=> dup.indexOf(k)!==i))];
    steps.push({note:`Writes never look for the old value, which is why Cassandra writes are fast. The price: ${twice.length ? `${twice.join(' and ')} now exist${twice.length > 1 ? '' : 's'} in more than one place, and` : ''} a read may have to look in the memtable and several SSTables. The timestamps (t1, t2…) decide which version wins.`, view:csLsmView(t, {log:true}),
      deep:'Rows are drawn per key for clarity; real SSTables hold partitions with their rows, plus an index, a summary, a Bloom filter and statistics. The memtable flushes on size or when the commit log grows too big.'});
    return {steps};
  },
  draw:csDraw,
};

NQ_SIMS['cass-read'] = {
  title:'The read path and Bloom filters', engine:'dist',
  controls:[{k:'key', type:'seg', label:'Read', opts:[['ana', 'ana (old row)'], ['gus', 'gus (newest table)'], ['eve', 'eve (missing)'], ['jay', 'jay (missing)']], def:'ana'}, {k:'bits', type:'seg', label:'Bloom filter size', opts:[['32', '32 bits'], ['8', '8 bits'], ['1', 'no filter']], def:'32'}],
  run(p){
    const t = new NqLsm({memtable:3, bloomBits:+p.bits, bloomK:p.bits==='1' ? 1 : 3}), steps = [];
    [['ana', 'v1'], ['cy', 'v1'], ['fay', 'v1'], ['ben', 'v1'], ['dee', 'v1'], ['gus', 'v1'], ['eli', 'v1'], ['ivy', 'v1'], ['kim', 'v1'], ['amy', 'v1'], ['bob', 'v1'], ['gus', 'v2'], ['lee', 'v1']].forEach(([k, v])=> t.put(k, v));
    const bl = p.bits!=='1';
    steps.push({note:`This node has a memtable and ${t.tables.length} SSTables. ${bl ? `Each SSTable has a Bloom filter of ${p.bits} bits: a few bits per key it holds are set.` : 'No Bloom filters: the only shortcut left is each table\'s first and last key.'}`, view:csLsmView(t, {bloom:bl})});
    const r = t.get(p.key);
    const shown = [];
    r.path.forEach(s=>{ shown.push(s);
      const tb = t.tables.find(x=> x.id===s.where);
      const note = s.where==='memtable' ? (s.hit ? `Check the memtable first: ${p.key} is there.` : `Check the memtable (in memory): no ${p.key}.`)
        : s.hit ? `${s.where}: ${bl ? 'its filter says "maybe", and' : 'no filter to ask;'} the index finds ${p.key}. One disk read.`
        : s.skip==='range' ? `${s.where} holds keys ${tb.min} to ${tb.max}; ${p.key} is outside that range, so it is skipped without touching disk.`
        : s.skip==='bloom' ? `${s.where}: ${p.key}'s ${t.bloomK} bit positions (${tb.bloom.pos(p.key).join(', ')}) aren't all set, so the filter says "definitely not here". Skipped, no disk read.`
        : `${s.where}: ${bl ? `every one of ${p.key}'s bits is set by other keys, so the filter says "maybe". A false positive:` : 'no filter, and the key is within the table\'s range, so'} the node reads from disk and finds nothing.`;
      steps.push({note, view:csLsmView(t, {path:shown.slice(), bloom:bl, probe: tb && bl ? tb.bloom.pos(p.key) : [], hit: s.hit ? {k:p.key, where:s.where} : null}), kind: s.hit ? 'ok' : s.falsePositive ? 'stale' : ''}); });
    const disk = r.path.filter(s=> s.hit && s.where!=='memtable' || s.falsePositive).length, skipped = r.path.filter(s=> s.skip).length;
    steps.push({note:`${r.found ? `Found ${p.key} = ${r.v}.` : `${p.key} isn't stored on this node.`} Disk reads: ${disk}; SSTables skipped for free: ${skipped} of ${t.tables.length}. ${bl ? (p.bits==='8' ? 'A small filter has more bits set, so more false positives. Try 32 bits.' : 'A bigger filter means fewer false positives for a little memory.') : 'Without filters every table whose key range covers the key costs a disk read.'}`,
      view:csLsmView(t, {path:r.path, bloom:bl, hit: r.found ? {k:p.key, where:r.path[r.path.length - 1].where} : null}), kind: disk > 1 ? 'stale' : 'ok', log:[[`SELECT * FROM carts WHERE user = '${p.key}';`, r.found ? `${p.key} | ${r.v}` : '(0 rows)']],
      metrics:[['Disk reads', disk, disk > 1 ? 'bad' : 'ok'], ['Tables skipped', `${skipped} of ${t.tables.length}`], ['False positives', r.path.filter(s=> s.falsePositive).length]],
      deep:`The filters are real Bloom filters over these keys (${p.bits} bits, ${t.bloomK} hash function${t.bloomK > 1 ? 's' : ''}, double hashing). Cassandra sizes them per table by bloom_filter_fp_chance (0.01 by default for most compaction strategies).`});
    return {steps};
  },
  draw:csDraw,
};

NQ_SIMS['cass-tombstone'] = {
  title:'Deletes are writes: tombstones', engine:'dist',
  controls:[{k:'grace', type:'seg', label:'At compaction time, gc_grace_seconds has', opts:[['passed', 'passed'], ['not', 'not passed yet']], def:'not'}],
  run(p){
    const t = new NqLsm({memtable:3, gcGrace: p.grace==='passed' ? 0 : 1e9}), steps = [];
    [['ana', '3 items'], ['ben', '1 item'], ['cy', '5 items']].forEach(([k, v])=> t.put(k, v));
    steps.push({note:'Three carts were flushed to sst-1 on disk. SSTables are immutable: nothing in them can be changed or removed in place.', view:csLsmView(t)});
    t.put('dee', '2 items'); const ts = t.ts + 1; t.del('ben');
    steps.push({note:'DELETE ben\'s cart. Cassandra can\'t erase the row in sst-1, so it writes a new row: a tombstone, a marker that says "ben was deleted at t5".', view:csLsmView(t, {fresh:[ts]}), log:[["DELETE FROM carts WHERE user = 'ben';", '']]});
    const r = t.get('ben');
    steps.push({note:'Read ben: the memtable has the tombstone, which is newer than the row in sst-1, so the answer is "no row". The old data is still on disk, hidden.', view:csLsmView(t, {path:r.path, hit:{k:'ben', where:'memtable'}}), kind:'ok', log:[["SELECT * FROM carts WHERE user = 'ben';", '(0 rows)']]});
    t.put('eli', '1 item');
    steps.push({note:'The memtable fills and is flushed as sst-2, tombstone included. Now ben has two rows on disk: the old cart and the tombstone that hides it.', view:csLsmView(t), metrics:[['Rows on disk', t.tables.reduce((s, x)=> s + x.rows.length, 0)], ['Live carts', 4]]});
    const c = t.compact();
    steps.push({note: p.grace==='passed' ? `Compaction merges sst-1 and sst-2. gc_grace_seconds has passed, so the tombstone and the row it hid are both dropped: ben's data is finally gone from disk.` : `Compaction merges sst-1 and sst-2. The old cart is dropped (the tombstone shadows it), but gc_grace_seconds (10 days by default) hasn't passed, so the tombstone itself is kept.`,
      view:csLsmView(t), kind:'ok', metrics:[['Rows read', c.read], ['Rows written', c.wrote], ['Dropped', c.dropped], ['Tombstones left', t.tables[0].rows.filter(x=> x.tomb).length]]});
    steps.push({note: p.grace==='passed' ? 'Danger if a replica missed the delete (it was down) and no repair ran within gc_grace_seconds: that replica still has ben\'s cart, the others have nothing to hide it with, and repair copies the deleted cart back. Run repair more often than gc_grace_seconds.' : 'Why keep it? A replica that was down during the delete still has ben\'s cart. Until repair runs, the tombstone is what tells the cluster that cart is deleted; drop it too early and the cart comes back.', view:csLsmView(t),
      deep:'Many tombstones in one partition (for example a queue where you delete what you read) slow reads, since each read must skip them. Cassandra warns at 1,000 tombstones read by one query and aborts it at 100,000 by default.'});
    return {steps};
  },
  draw:csDraw,
};

NQ_SIMS['cass-compact'] = {
  title:'Compaction', engine:'dist',
  controls:[{k:'rounds', type:'range', label:'Update rounds before compaction', min:2, max:5, def:4}],
  run(p){
    const t = new NqLsm({memtable:3, bloomBits:64}), steps = [], users = ['ana', 'ben', 'cy', 'dee', 'eli', 'fay'];
    steps.push({note:'Six users update their carts all day, two at a time. Every flush adds another SSTable; old versions pile up on disk.', view:csLsmView(t)});
    for(let i=0;i<+p.rounds;i++){ [users[(2*i) % 6], users[(2*i + 1) % 6]].forEach(u=> t.put(u, `${i + 1} items`)); if(t.mem.size) t.flush();
      steps.push({note:`Round ${i + 1}: two carts change, flushed as ${t.tables[0].id}.`, view:csLsmView(t, {fresh:t.tables[0].rows.map(r=> r.ts)}), metrics:[['SSTables', t.tables.length], ['Rows on disk', t.tables.reduce((s, x)=> s + x.rows.length, 0)], ['Live rows', users.filter(u=> t.get(u).found).length]]}); }
    const who = users.slice().sort((a, b)=> t.get(b).path.length - t.get(a).path.length)[0], r1 = t.get(who), d1 = r1.path.filter(s=> s.hit || s.falsePositive).length;
    steps.push({note:`Read ${who}: the newest version is in ${r1.path[r1.path.length - 1].where}, so the read checks ${r1.path.length - 1} SSTables, newest first, before it finds it. Every extra table is one more place to look.`, view:csLsmView(t, {path:r1.path, hit:{k:who, where:r1.path[r1.path.length - 1].where}}), metrics:[['Tables checked', r1.path.length - 1], ['Disk reads', d1]]});
    const disk0 = t.tables.reduce((s, x)=> s + x.rows.length, 0), c = t.compact();
    steps.push({note:`Compaction reads ${c.from.length===2 ? 'both' : 'all ' + c.from.length} SSTables, keeps only the newest version of each key, and writes one new table. The old files are deleted.`, view:csLsmView(t, {fresh:t.tables[0].rows.map(r=> r.ts)}), kind:'ok', metrics:[['Rows read', c.read], ['Rows written', c.wrote], ['Old versions dropped', c.dropped, 'ok'], ['Rows on disk', `${disk0} → ${c.wrote}`]]});
    const r2 = t.get(who);
    steps.push({note:`Read ${who} again: one table, one lookup.`+' Compaction trades background disk work now for cheaper reads and less space later.', view:csLsmView(t, {path:r2.path, hit:{k:who, where:r2.path[r2.path.length - 1].where}}), kind:'ok', metrics:[['Tables checked', r2.path.length - 1, 'ok']],
      deep:'This merges every table at once, which is the idea behind size-tiered compaction (STCS). Leveled (LCS) keeps tables in levels with no overlap, so a read touches about one table per level; time-window (TWCS) suits time series. Cassandra 5 adds unified compaction (UCS).'});
    return {steps};
  },
  draw:csDraw,
};

/* ---------- 13. Wide partitions and time buckets ---------- */
NQ_SIMS['cass-buckets'] = {
  title:'Keep partitions bounded: time buckets', engine:'calc',
  controls:[{k:'bucket', type:'seg', label:'Partition key', opts:[['none', '(sensor)'], ['month', '(sensor, month)'], ['day', '(sensor, day)']], def:'none'}, {k:'rate', type:'range', label:'Readings per minute', min:1, max:60, def:10}],
  run(p){
    const rate = +p.rate, ROW = 60, MB = 1024*1024, LIM = 100*MB, steps = [];
    const span = {none:Infinity, month:30*1440, day:1440}[p.bucket];
    const at = [['1 day', 1440], ['1 week', 7*1440], ['1 month', 30*1440], ['1 year', 365*1440]];
    const bars = (mins)=>{ const per = Math.min(mins, span), n = Math.ceil(mins/span) || 1; const rows = per*rate, bytes = rows*ROW;
      return {rows, bytes, n, html:`<div class="cs-parts">${Array.from({length:Math.min(n, 12)}, (_, i)=> { const full = i < n - 1 || mins % span===0 || span===Infinity ? rows : (mins % span)*rate; const w = Math.min(100, 100*full*ROW/LIM); return `<div class="cs-pb" data-k="pb${i}"><span>${p.bucket==='none' ? 'sensor s1' : `s1 · ${p.bucket} ${i + 1}`}</span><i class="dd-bar"><em class="${full*ROW > LIM ? 'bad' : ''}" style="width:${w.toFixed(1)}%"></em></i><small>${nqFmt(full)} rows · ${(full*ROW/MB).toFixed(1)} MB</small></div>`; }).join('')}${n > 12 ? `<p class="mg-none">… ${n - 12} more partitions like these</p>` : ''}<p class="cs-lim">bar = partition size against the 100 MB guideline</p></div>`}; };
    steps.push({note:`A sensor sends ${rate} reading${rate > 1 ? 's' : ''} a minute into readings, PRIMARY KEY (${p.bucket==='none' ? '(sensor)' : `(sensor, ${p.bucket})`}, ts). Each row takes about ${ROW} bytes on disk (an assumption).`, view:bars(0)});
    at.forEach(([lab, m])=>{ const b = bars(m), big = b.bytes > LIM;
      steps.push({note:`After ${lab}: ${b.n} partition${b.n > 1 ? 's' : ''} for this sensor; the ${p.bucket==='none' ? 'only' : 'largest'} one holds ${nqFmt(b.rows)} rows, about ${(b.bytes/MB).toFixed(1)} MB.${big ? ' That is past the usual guideline: one node must hold it all, and repairs and compaction handle it as one huge unit.' : ''}`,
        view:b, kind: big ? 'fail' : '', metrics:[['Rows in largest partition', nqFmt(b.rows)], ['Size of largest partition', (b.bytes/MB).toFixed(1) + ' MB', big ? 'bad' : 'ok'], ['Partitions for this sensor', b.n]]}); });
    const end = bars(365*1440), over = end.bytes > LIM;
    steps.push({note: p.bucket==='none' ? 'With the sensor alone as key, the partition grows forever. Add a time bucket to the partition key so each one closes and stays small.' : over ? `Bounded, but too big: at ${rate} readings a minute each ${p.bucket} still reaches ${(end.bytes/MB).toFixed(1)} MB. Pick a smaller bucket${p.bucket==='month' ? ', such as a day' : ', such as an hour'}.` : `Each ${p.bucket}'s readings get a partition of their own, so size stays bounded however long the sensor runs. The price: a query spanning several ${p.bucket}s reads several partitions, one per bucket.`, view:end, kind: p.bucket==='none' || over ? 'fail' : 'ok',
      deep:`Assumptions: ${ROW} bytes a row after compression. Common guidance is to keep partitions under about 100 MB and well under 100,000 rows; pick the bucket from the write rate so a bucket fills to well below that.`});
    return {steps};
  },
  draw:csDraw,
};
