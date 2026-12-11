/* 15b-labs-data.js: labs for the "Storing data" stage: sharding, consistent hashing, CAP and transactions. */
import { esc } from './00-core.js';
import { LABS, labMs, labSeg } from './15-labs.js';
import { labBars, labBig, labBtn, labBtns, labBytes, labTiles } from './15a-labs-web.js';
export const labHash = s=>{ let h = 2166136261; for(let i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; };
export const LAB_COLORS = ['#6366F1','#10B981','#F59E0B','#EF4444','#06B6D4','#8B5CF6','#EC4899','#84CC16','#F97316','#64748B'];

Object.assign(LABS, {
/* ---------- Sharding: pick a key, watch each shard ---------- */
shard: {
  intro: 'A users database takes **40,000 writes a second**, and one shard can take **10,000**. Choose how many shards and what to split by, then see how hard each shard works. Add a pop star, and try a query that does not use the shard key.',
  init: ()=>({n:4, key:'user', hot:'none', q:'user'}),
  countries: [['US',.30],['India',.18],['Brazil',.10],['UK',.08],['Germany',.07],['France',.06],['Japan',.05],['Other',.16]],
  controls: S=> labSeg('n','Shards',[[1,'1'],[2,'2'],[4,'4'],[8,'8'],[16,'16']],S.n)
    + labSeg('key','Split by',[['user','hash of user_id'],['country','country'],['date','sign-up date (ranges)']],S.key)
    + labSeg('hot','A pop star with 80 million fans',[['none','Not yet'],['star','Joins: +20,000 writes/s on her key'],['split','Her key split 16 ways']],S.hot)
    + labSeg('q','Query',[['user','one user\'s profile'],['city','all users in Leeds']],S.q),
  model(S){
    const W = 40000, cap = 10000, n = S.n, load = Array(n).fill(0), data = Array(n).fill(0);
    if(S.key==='user'){ for(let i=0;i<n;i++){ load[i] = W/n; data[i] = 1/n; } }
    else if(S.key==='country'){ this.countries.forEach(([c, f], i)=>{ const s = (i*5 + 3) % n; load[s] += W*f; data[s] += f; }); }
    else { for(let i=0;i<n;i++){ load[i] = n===1 ? W : i===n-1 ? W*.6 : W*.4/(n-1); data[i] = 1/n; } }
    const starAt = S.key==='country' ? (3 % n) : 0;
    if(S.hot==='star') load[starAt] += 20000;
    if(S.hot==='split') for(let i=0;i<n;i++) load[i] += 20000/n;
    const util = load.map(l=> l/cap), max = Math.max(...util), over = load.reduce((a,l)=> a + Math.max(0, l-cap), 0);
    const touch = S.q==='city' ? n : 1, ms = S.q==='city' ? 8 + Math.min(400, 6*Math.max(1, max>1 ? 40 : 1/(1-Math.min(.95, max)))) : 3/(1-Math.min(.95, util[0]));
    return {load, data, util, max, over, touch, ms, total:load.reduce((a,b)=>a+b, 0)};
  },
  view(S, M){
    const tiles = M.load.map((l,i)=>[S.n>4 ? `S${i+1}` : `Shard ${i+1}`, S.n>4 ? `${labBig(l)}/s` : `${labBig(l)} writes/s`, M.util[i], M.util[i]>1 ? 'hot' : (S.q==='city' || i===0) ? 'new' : 'ok', `${Math.round(M.util[i]*100)}% · ${labBytes(4e12*M.data[i])}`]);
    return `<div class="lx-shards">${labTiles(tiles, S.n>8 ? 8 : S.n)}
      <p class="sd-mini">${S.q==='city' ? `<b>WHERE city = 'Leeds'</b> has no user_id, so the router asks <b>all ${S.n}</b> shards and waits for the slowest.` : `<b>WHERE user_id = 4711</b>: the router asks only the shard that holds this user.`}</p></div>`;
  },
  nums: (S, M)=>[['Busiest shard', Math.round(M.max*100)+'%', M.max>1?'bad':M.max<.8?'good':''], ['Writes dropped', labBig(M.over)+' / s', M.over?'bad':'good'], ['Shards one query asks', `${M.touch} of ${S.n}`, M.touch>1?'bad':''], ['Query time', labMs(M.ms), M.ms>50?'bad':'']],
  say(S, M){
    if(S.key==='country') return 'A country key has few values and very uneven sizes: the shard holding the **US** carries 30% of all traffic, however many shards you add.';
    if(S.key==='date' && S.n>1) return 'Sharding by date puts every new sign-up, the most active users, on the **newest** shard. It melts while old shards sit idle.';
    if(S.hot==='star' && M.max>1) return 'Hashing spreads users evenly, but the star is **one key** on one shard. More shards will not help; split her key.';
    if(M.max>1) return `Each shard gets about ${labBig(M.load[0])} writes a second, more than its 10,000. Add shards.`;
    if(S.q==='city') return `A query without the shard key costs **${S.n}** queries and is as slow as the slowest shard. Fine for a rare report, not for every page view.`;
    return `Every shard is under ${Math.round(M.max*100)}%. A request for one user touches one shard.`;
  },
  goals: [
    {text:'Split by **user_id** and take 40,000 writes a second with every shard under **80%**.', test:(S,M)=> S.key==='user' && S.hot==='none' && M.max<.8, win:'A hashed key with many values spreads load evenly.'},
    {text:'Split by **sign-up date** with 8 or more shards, and watch the newest shard melt.', test:(S,M)=> S.key==='date' && S.n>=8 && M.util[S.n-1]>1, win:'Ranges by time send all current traffic to one shard.'},
    {text:'The pop star joins. Keep every shard under **80%** without dropping any writes.', test:(S,M)=> S.key==='user' && S.hot==='split' && M.max<.8, win:'Hot keys need special handling: split them, cache them, or batch their writes.'},
    {text:'With 8 or more shards, run the **Leeds** query and see it ask every shard.', test:(S,M)=> S.q==='city' && S.n>=8, win:'Pick the shard key from your most common queries.'},
  ],
},

/* ---------- Consistent hashing: mod N vs the ring ---------- */
ring: {
  intro: '2,000 cache keys spread over a few servers. Add or remove a server and count how many keys land somewhere new: each moved key is a cache miss. Compare `hash mod N` with the ring, then add virtual nodes.',
  K: 2000,
  init: ()=>({method:'mod', vn:1, srv:['A','B','C','D'], moved:null, last:'', movedSet:[]}),
  controls: S=> labSeg('method','Rule',[['mod','hash(key) mod N'],['ring','Consistent hashing ring']],S.method)
    + (S.method==='ring' ? labSeg('vn','Points per server (virtual nodes)',[[1,'1'],[10,'10'],[100,'100']],S.vn) : '')
    + labBtns('Servers', labBtn('remove','Remove one', S.srv.length>2) + `<span class="lab-count"><b>${S.srv.length}</b></span>` + labBtn('add','Add one', S.srv.length<10, true)),
  changed(S){ S.moved = null; S.last = ''; S.movedSet = []; },
  hk(){ return this._hk || (this._hk = Array.from({length:this.K}, (_,i)=> labHash('key:'+i))); },
  points(S){ const p = []; S.srv.forEach(s=>{ for(let j=0;j<S.vn;j++) p.push([labHash(s+'#'+j), s]); }); return p.sort((a,b)=>a[0]-b[0]); },
  assign(S){
    const hk = this.hk();
    if(S.method==='mod') return hk.map(h=> S.srv[h % S.srv.length]);
    const P = this.points(S), xs = P.map(p=>p[0]);
    return hk.map(h=>{ let lo = 0, hi = xs.length; while(lo<hi){ const m = (lo+hi)>>1; if(xs[m] < h) lo = m+1; else hi = m; } return P[lo % P.length][1]; });
  },
  change(S, f, kind){ const before = this.assign(S); f(); const after = this.assign(S);
    S.movedSet = []; before.forEach((s,i)=>{ if(s!==after[i]) S.movedSet.push(i); }); S.moved = S.movedSet.length/this.K; S.last = kind; },
  act: {
    add(S){ const L = LABS.ring, name = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(c=> !S.srv.includes(c)); L.change(S, ()=> S.srv.push(name), 'add'); },
    remove(S){ const L = LABS.ring; L.change(S, ()=> S.srv.splice(1, 1), 'remove'); },
  },
  model(S){
    const own = this.assign(S), count = Object.fromEntries(S.srv.map(s=>[s,0])); own.forEach(s=> count[s]++);
    const avg = this.K/S.srv.length, max = Math.max(...Object.values(count));
    return {own, count, avg, ratio:max/avg};
  },
  view(S, M){
    const R = 120, cx = 150, cy = 150, col = s=> LAB_COLORS['ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(s) % LAB_COLORS.length];
    const pos = (h, r)=>{ const a = h/4294967296*Math.PI*2 - Math.PI/2; return [cx + r*Math.cos(a), cy + r*Math.sin(a)]; };
    const hk = this.hk(), moved = new Set(S.movedSet);
    let dots = ''; for(let i=0;i<this.K;i+=10){ const [x,y] = pos(hk[i], R-14 - (i%30)/3); dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${moved.has(i)?4:2.6}" fill="${col(M.own[i])}" ${moved.has(i)?'stroke="var(--ink)" stroke-width="1.2"':''}/>`; }
    let marks = ''; if(S.method==='ring') this.points(S).forEach(([h,s])=>{ const [x1,y1] = pos(h, R-4), [x2,y2] = pos(h, R+(S.vn>10?6:12)); marks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col(s)}" stroke-width="${S.vn>10?1.2:3}"/>`; if(S.vn===1){ const [tx,ty] = pos(h, R+24); marks += `<text x="${tx}" y="${ty+4}" text-anchor="middle" font-size="13" font-weight="600" fill="${col(s)}">${s}</text>`; } });
    const ring = `<svg viewBox="0 0 300 300" class="lx-ring" role="img" aria-label="Keys on the hash ring, coloured by the server that owns them"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--line)" stroke-width="2"/>${marks}${dots}</svg>`;
    const bars = labBars(S.srv.map(s=>[`Server ${s}`, M.count[s], M.avg*2, M.count[s] > M.avg*1.25 ? 'bad' : 'ref', `${M.count[s].toLocaleString('en')} keys`]), 'Keys per server');
    return `<div class="lx-cols"><div>${ring}<p class="sd-mini">${S.method==='ring' ? 'Each key belongs to the first server mark clockwise from it.' : 'With mod N the ring position means nothing: owners are scattered.'} Outlined dots moved in the last change.</p></div><div>${bars}</div></div>`;
  },
  nums: (S, M)=>[['Keys moved by last change', S.moved===null ? '-' : Math.round(S.moved*100)+'%', S.moved===null ? '' : S.moved>.5 ? 'bad' : 'good'], ['Ideal for this change', S.last==='add' ? Math.round(100/S.srv.length)+'%' : S.last==='remove' ? Math.round(100/(S.srv.length+1))+'%' : '-'], ['Busiest server', M.ratio.toFixed(2)+' × average', M.ratio>1.25?'bad':'good'], ['Servers', String(S.srv.length)]],
  say(S, M){
    if(S.moved===null) return S.method==='mod' ? 'Press **Add one** and count the outlined dots: every one is a key now looked up on the wrong server.' : 'Now add or remove a server on the ring.';
    if(S.method==='mod') return `**${Math.round(S.moved*100)}%** of keys moved. Changing N changes almost every remainder, so a cache cluster would suddenly miss on most lookups.`;
    if(S.vn===1 && M.ratio>1.25) return `Only **${Math.round(S.moved*100)}%** moved. But with one point each, the arcs are uneven: the busiest server has ${M.ratio.toFixed(1)}× its share. Add virtual nodes.`;
    return `Only **${Math.round(S.moved*100)}%** of keys moved, close to the ideal 1/N, and ${S.vn>1 ? 'they came from every server' : 'they came from one neighbour'}.`;
  },
  goals: [
    {text:'With **mod N**, add a server and see more than **60%** of keys move.', test:S=> S.method==='mod' && S.last==='add' && S.moved>.6, win:'That is a cache stampede onto the database.'},
    {text:'On the **ring**, add a server and move under **35%** of keys.', test:S=> S.method==='ring' && S.last==='add' && S.moved<.35, win:'Only the new server\'s arc moves.'},
    {text:'With 4 or more servers, keep the busiest under **1.25×** the average.', test:(S,M)=> S.method==='ring' && S.srv.length>=4 && M.ratio<1.25, win:'Virtual nodes cut the ring into many small arcs that average out.'},
    {text:'On the ring, **remove** a server and move under **35%** of keys.', test:S=> S.method==='ring' && S.last==='remove' && S.moved<.35, win:'Only the removed server\'s keys move, spread over its neighbours.'},
  ],
},

/* ---------- CAP: what happens when the network splits ---------- */
cap: {
  intro: 'A ticket counter is stored in two data centres, **London** and **New York**, that copy each other. Sell tickets, read the count, then **cut the link** between them. Choose whether the system stays **consistent** (CP) or **available** (AP) and see what each one costs.',
  init: ()=>({mode:'cp', part:false, a:10, b:10, log:[], stale:0, refused:0, conflict:false, wA:false, wB:false, sawCP:false, sawAP:false, lat:0}),
  controls: S=> labSeg('mode','When the link is cut',[['cp','CP: refuse rather than be wrong'],['ap','AP: answer anyway']],S.mode)
    + labBtns('Sell and read', labBtn('sellA','Sell one in London') + labBtn('sellB','Sell one in New York') + labBtn('readB','Read in New York'))
    + labBtns('The network', S.part ? labBtn('heal','Repair the link', true, true) : labBtn('cut','Cut the link')),
  changed(S){ this.note(S, `Switched to ${S.mode.toUpperCase()}.`); },
  note(S, t, c){ S.log.unshift({t, c}); if(S.log.length>6) S.log.pop(); },
  act: {
    sellA(S){ const L = LABS.cap; S.a--; if(!S.part){ S.b = S.a; S.lat = S.mode==='cp' ? 75 : 2; S[S.mode==='cp'?'sawCP':'sawAP'] = true; L.note(S, `London sold one: ${S.a} left. ${S.mode==='cp' ? 'Waited for New York to confirm (75 ms).' : 'Answered at once; New York copies it right after.'}`); }
      else { S.wA = true; S.lat = 2; L.note(S, `London sold one: ${S.a} left. New York cannot hear about it.`, 'warn'); } },
    sellB(S){ const L = LABS.cap;
      if(S.part && S.mode==='cp'){ S.refused++; L.note(S, 'New York refused the sale: it cannot reach London, which holds the majority vote.', 'bad'); return; }
      S.b--; if(!S.part){ S.a = S.b; S.lat = S.mode==='cp' ? 75 : 2; S[S.mode==='cp'?'sawCP':'sawAP'] = true; L.note(S, `New York sold one: ${S.b} left.`); }
      else { S.wB = true; S.lat = 2; L.note(S, `New York sold one on its own: ${S.b} left. London does not know.`, 'warn'); } },
    readB(S){ const L = LABS.cap;
      if(S.part && S.mode==='cp'){ S.refused++; L.note(S, 'New York refused the read (503): it might be out of date.', 'bad'); return; }
      if(S.b !== S.a){ S.stale++; L.note(S, `New York says ${S.b} left, but London says ${S.a}. A stale read.`, 'bad'); }
      else L.note(S, `New York says ${S.b} left. Up to date.`, 'good'); },
    cut(S){ S.part = true; S.wA = S.wB = false; LABS.cap.note(S, 'The link between London and New York is cut.', 'bad'); },
    heal(S){ const L = LABS.cap; S.part = false;
      if(S.wA && S.wB){ S.conflict = true; const sold = (10 - S.a) + (10 - S.b); S.a = S.b = Math.min(S.a, S.b); L.note(S, `Link repaired. Both sides sold during the split; last write wins keeps ${S.a}, so one sale was lost and a seat may be sold twice.`, 'bad'); }
      else { S.a = S.b = Math.min(S.a, S.b); L.note(S, `Link repaired. New York catches up: ${S.a} left.`, 'good'); } },
  },
  model: S=>({same: S.a===S.b}),
  view(S, M){
    const city = (name, v, down)=> `<div class="lx-city${down ? ' off' : ''}"><b>${name}</b><span class="lx-big">${v}</span><span>tickets left</span><em>${down ? 'refusing requests' : 'serving'}</em></div>`;
    return `<div class="lx-cap"><div class="lx-cap-row">${city('London', S.a, false)}<div class="lx-link${S.part?' cut':''}"><i></i><span>${S.part ? 'link cut' : S.mode==='cp' ? 'copies before answering' : 'copies after answering'}</span></div>${city('New York', S.b, S.part && S.mode==='cp')}</div>
      <ol class="lx-log">${S.log.filter(x=>x.t).map(x=>`<li class="lx-ev ${x.c||''}">${esc(x.t)}</li>`).join('') || '<li class="lx-ev">Sell a ticket to start.</li>'}</ol></div>`;
  },
  nums: (S, M)=>[['Last write took', S.lat ? labMs(S.lat) : '-', S.lat>50?'bad':''], ['Copies agree', M.same ? 'yes' : 'no', M.same?'good':'bad'], ['Stale reads', String(S.stale), S.stale?'bad':''], ['Refused requests', String(S.refused), S.refused?'bad':'']],
  say(S){
    if(S.part && S.mode==='cp') return '**CP**: New York cannot confirm it has the latest count, so it refuses. Nobody sees a wrong number, but New York users get errors until the link is back.';
    if(S.part) return '**AP**: both cities keep selling. Everyone gets an answer, but the counts drift apart and must be merged when the link returns.';
    return S.mode==='cp' ? 'With the link up, CP waits for the other city on every write: correct, but each sale pays a transatlantic round trip.' : 'With the link up, AP answers right away and copies in the background: fast, and almost always in step.';
  },
  goals: [
    {text:'With the link up, sell once in **CP** and once in **AP**, and compare how long the write took.', test:S=> S.sawCP && S.sawAP, win:'Even without a split you trade latency for consistency (the ELC in PACELC).'},
    {text:'In **AP**, cut the link and read an out-of-date count in New York.', test:S=> S.stale>0, win:'Available, but not consistent.'},
    {text:'In **CP**, cut the link and see New York refuse a request.', test:S=> S.refused>0, win:'Consistent, but not available on the cut-off side.'},
    {text:'In **AP**, sell in both cities while the link is cut, then repair it.', test:S=> S.conflict, win:'Conflicts must be merged. For tickets that means overselling, which is why bookings use CP.'},
  ],
},

/* ---------- Transactions: the race for the last seat ---------- */
txn: {
  intro: 'Seat **12A** is the last one. Alice and Bob press **Buy** at the same moment. Pick how the booking code talks to the database, run the race, and read the timeline. Then try 50 or 200 buyers at once.',
  init: ()=>({how:'none', buyers:2, res:null}),
  hows: {none:'Read, then write', lock:'Row lock (SELECT … FOR UPDATE)', opt:'Optimistic (version check)', cond:'Conditional update'},
  controls(S){ return labSeg('how','How the code books',Object.entries(this.hows),S.how)
    + labSeg('buyers','Buyers at once',[[2,'2'],[10,'10'],[50,'50'],[200,'200']],S.buyers)
    + labBtns('Go', labBtn('run','Run the race', true, true)); },
  changed(S){ S.res = null; },
  act: { run(S){ S.res = LABS.txn.race(S); } },
  race(S){
    const n = S.buyers, A = 'Alice', B = 'Bob', rows = [];
    let winners = 1, slow = 0;
    if(S.how==='none'){
      rows.push([0,A,"SELECT owner FROM seats WHERE id='12A'",'free'],[0,B,"SELECT owner FROM seats WHERE id='12A'",'free'],[4,A,"UPDATE seats SET owner='Alice' WHERE id='12A'",'1 row: Alice is told yes'],[5,B,"UPDATE seats SET owner='Bob' WHERE id='12A'",'1 row: Bob is told yes, Alice\'s booking is overwritten']);
      winners = n; slow = 6;
    } else if(S.how==='lock'){
      rows.push([0,A,"BEGIN; SELECT … WHERE id='12A' FOR UPDATE",'free, row locked'],[0,B,"BEGIN; SELECT … WHERE id='12A' FOR UPDATE",'waits for Alice\'s lock…'],[4,A,"UPDATE seats SET owner='Alice'; COMMIT",'booked, lock released'],[6,B,'(lock granted) owner is Alice','sold: Bob is told no']);
      slow = 6*n;
    } else if(S.how==='opt'){
      rows.push([0,A,"SELECT owner, version FROM seats WHERE id='12A'",'free, version 7'],[0,B,"SELECT owner, version FROM seats WHERE id='12A'",'free, version 7'],[4,A,"UPDATE … SET owner='Alice', version=8 WHERE id='12A' AND version=7",'1 row: booked'],[5,B,"UPDATE … SET owner='Bob', version=8 WHERE id='12A' AND version=7",'0 rows: someone changed it. Bob is told no']);
      slow = 10;
    } else {
      rows.push([0,A,"UPDATE seats SET owner='Alice' WHERE id='12A' AND owner IS NULL",'1 row: booked'],[1,B,"UPDATE seats SET owner='Bob' WHERE id='12A' AND owner IS NULL",'0 rows: already taken. Bob is told no']);
      slow = Math.max(2, n*0.8);
    }
    return {how:S.how, n, rows, winners, double: winners>1, slow};
  },
  model: S=>({R:S.res}),
  view(S, M){
    if(!M.R) return `<div class="lx-race"><p class="sd-mini">Press <b>Run the race</b>. ${S.buyers} buyers will try to book seat 12A at the same moment.</p></div>`;
    const R = M.R;
    return `<div class="lx-race"><div class="lx-h">Timeline for the first two buyers</div><ol class="lx-tl">${R.rows.map(([t,who,sql,res])=>`<li class="${who==='Alice'?'a':'b'}"><span class="lx-t">${t} ms</span><b>${who}</b><code>${esc(sql)}</code><em>${esc(res)}</em></li>`).join('')}</ol>
      <div class="lx-verdict ${R.double?'bad':'good'}">${R.double ? `${R.winners} of ${R.n} buyers were told they got seat 12A. Only one of them really has it.` : `Exactly one buyer got seat 12A. The other ${R.n-1} were told it is sold.`}</div></div>`;
  },
  nums: (S, M)=> M.R ? [['Told “you got it”', `${M.R.winners} of ${M.R.n}`, M.R.double?'bad':'good'], ['Seat sold twice', M.R.double ? 'yes' : 'no', M.R.double?'bad':'good'], ['Slowest buyer waited', labMs(M.R.slow), M.R.slow>50?'bad':''], ['Holds a lock across trips', S.how==='lock' ? 'yes' : 'no']] : [['Told “you got it”','-'],['Seat sold twice','-'],['Slowest buyer waited','-'],['Holds a lock across trips', S.how==='lock' ? 'yes' : 'no']],
  say(S, M){
    if(!M.R) return 'Each buyer runs the booking code at the same time, against the same row.';
    if(M.R.double) return 'Both read `free` before either wrote, then both wrote. This is a **race condition**: correct code for one user, wrong for two at once.';
    if(S.how==='lock') return M.R.slow>50 ? `Correct, but every buyer queues for the lock: the last of ${S.buyers} waits **${labMs(M.R.slow)}**. Locks held across round trips do not scale to big crowds.` : 'The lock makes Bob wait until Alice commits, then he sees the seat is sold.';
    if(S.how==='opt') return 'Nobody waits. Bob\'s update finds the version changed and fails, so he is told no. Great when conflicts are rare.';
    return 'One statement checks and books at once, so the database does the deciding. No lock held across round trips.';
  },
  goals: [
    {text:'Run the race with **read, then write** and sell the seat twice.', test:S=> S.res && S.res.how==='none' && S.res.double, win:'Checking and writing in separate steps leaves a gap for the other buyer.'},
    {text:'Fix it with a **row lock**.', test:S=> S.res && S.res.how==='lock', win:'The second buyer waits, then sees the seat is taken.'},
    {text:'Fix it **without holding a lock**, with a version check or a conditional update.', test:S=> S.res && (S.res.how==='opt' || S.res.how==='cond'), win:'Let the database refuse the second write.'},
    {text:'With **50** or more buyers, sell the seat once and keep the slowest wait under **50 ms**.', test:S=> S.res && S.res.n>=50 && !S.res.double && S.res.slow<50, win:'Short atomic statements beat long-held locks under a crowd.'},
  ],
},
});
