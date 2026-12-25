/* 14-distributed-cache.js: the live design "Distributed cache". Real keys are placed on servers by a real rule, so what a lost or an
   added server does to them is counted, not assumed. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kPopular, kRow, kStats } from './13u-live-kit.js';
{
const KEYS = 100000, ROOM = 12500, NODE = 100000, DB = 30000, HOP = .5, DBMS = 5, WAY = 1, pop = kPopular(KEYS, .8), POINTS = 200, HOT = .3;
/* rps reads a second; n servers; place: mod (key number divided by n, the rest) or ring; grew: one server has just joined; dead: one is
   broken; rep: each has a copy elsewhere; hot: one key is asked for by everybody; near: app servers keep that key for a second */
const base = {rps:40000, n:1, place:'mod', grew:0, dead:0, rep:0, hot:0, near:0};
const mix = v=> { v = Math.imul(v ^ v >>> 16, 0x45d9f3b); v = Math.imul(v ^ v >>> 16, 0x45d9f3b); return (v ^ v >>> 16) >>> 0; };
const ring = kKeep(({n})=>{ const P = []; for(let i = 0; i < n; i++) for(let j = 0; j < POINTS; j++) P.push([mix(i*7919 + j*104729 + 17), i]); return P.sort((a, b)=> a[0] - b[0]); });
const home = (k, n, place)=>{ const h = mix(k + 1); if(place==='mod') return h % n; const P = ring({n}); let lo = 0, hi = P.length; while(lo < hi){ const m = lo + hi >> 1; if(P[m][0] < h) lo = m + 1; else hi = m; } return P[lo % P.length][1]; };
/* where all the keys are, and what of the traffic finds its copy */
const count = kKeep(c=>{
  const share = new Float64Array(c.n), used = new Uint32Array(c.n); let hit = 0, moved = 0;
  for(let k = 0; k < KEYS; k++){ const s = home(k, c.n, c.place), p = pop.p(k); if(c.grew && home(k, c.n - 1, c.place)!==s){ moved++; share[s] += p; continue; } if(c.dead && s===c.n - 1 && !c.rep){ continue; }
    if(used[s]++ < ROOM) hit += p; share[s] += p; }
  return {share:[...share], hit, moved:moved/KEYS, kept:used.reduce((s, v)=> s + Math.min(ROOM, v), 0)/KEYS};
});
const load = c=>{ const K = count({n:c.n, place:c.place, grew:c.grew, dead:c.dead, rep:c.rep}), hot = c.hot ? HOT : 0, onNode = c.near ? 0 : hot, all = c.rps*(1 - hot), top = Math.max(...K.share), big = all*top + c.rps*onNode;
  return {hit:K.hit*(1 - hot) + hot, found:K.hit, moved:K.moved, kept:K.kept, share:K.share.map((v, i)=> all*v + (i===0 ? c.rps*onNode : 0)), big:Math.max(all*top, all*K.share[0] + c.rps*onNode)/NODE, ask:all*(1 - K.hit), db:all*(1 - K.hit)/DB}; };
const thin = c=> Math.max(1, Math.round(c.rps/2500));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1, W = 4; let S, db; const tot = L.share.reduce((a, b)=> a + b, 0) || 1, cap = c.dead && !c.rep ? c.n - 1 : c.n;
  return kPlay({n, rate:c.rps/z, seed, keep, look:9,
    setup(s){ S = Array.from({length:c.n}, (_, i)=> s.st('n' + i, W)); db = s.st('db', DB*DBMS/1000); },
    *make(r, s){
      const hot = c.hot && s.R() < HOT; if(hot && c.near){ yield .1; r.hit = 1; return; }
      let i = 0; if(!hot){ let u = s.R()*(c.n===1 ? 1 : 1); const T = L.share.map((v, j)=> v - (j===0 && c.hot && !c.near ? c.rps*HOT : 0)), A = T.reduce((a, b)=> a + b, 0); u *= A; while(i < T.length - 1 && (u -= T[i]) > 0) i++; }
      const lost = c.dead && !c.rep && !hot && s.R() < 1 - tot/c.rps; if(lost){ i = c.n - 1; }
      yield ['go', 'a', 'n' + i, HOP, 'ask']; const found = !lost && (hot || s.R() < L.found/(1 - (c.dead && !c.rep ? 1 - tot/c.rps : 0)));
      if(lost){ yield ['back', 'a', 'n' + i, HOP, 'fail']; } else { yield ['in', S[i], s.exp(W*1000/NODE)*z, 'a', 'ask']; yield ['back', 'a', 'n' + i, HOP, found ? 'res' : 'ask']; }
      if(found){ r.hit = 1; return; }
      yield ['go', 'a', 'db', WAY, 'up']; yield ['in', db, s.exp(DBMS)*(keep ? z : 1), 'a', 'up']; yield ['back', 'a', 'db', WAY];
    }});
}
const solve = kKeep(c=>{
  const L = load(c), busy = Math.max(L.big, L.db), at = L.big >= 1 ? 'n' : 'db', o = Object.assign(L, {busy, at});
  if(busy >= 1) return Object.assign(o, {stuck:true, out:at==='n' ? NODE : DB, come:at==='n' ? L.big*NODE : L.ask, bad:0});
  return Object.assign(kStats(run(c, 24000, 7, false), c.rps), o);
});
function scene(c, tight){
  const N = [kPart('a', 'app', 'App servers', 0, 0, {n:4})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), few = c.n <= 4;
  const row = Math.min(c.n, few ? 4 : 4); for(let i = 0; i < c.n; i++){ const two = c.n > 4, m = two ? Math.ceil(c.n/2) : c.n, b = two && i >= m ? 1 : 0, k = b ? i - m : i, w = b ? c.n - m : m;
    const v = M.share[i]/NODE, off = c.dead && i===c.n - 1, o = off ? (c.rep ? {state:'warm', tag:'Copy took over'} : {state:'dead', down:1, tag:'Down'}) : c.grew && i===c.n - 1 ? {state:'warm', tag:'New, empty'} : Object.assign(kLoad(v), few && c.n < 3 || v >= .9 ? {} : {tag:''});
    N.push(kPart('n' + i, 'cache', c.n===1 ? 'Cache' : 'Cache ' + String.fromCharCode(65 + i), ...kAt(4 + b*3.3 + (k - (w - 1)/2)*-.5, (k - (w - 1)/2)*1.75 + (two ? b*.2 : 0)), Object.assign({n:c.rep ? 2 : 1, small:c.n > 2 ? 1 : 0}, o))); E.push(['a', 'n' + i]); }
  N.push(kPart('db', 'sql', 'Database', ...kAt(-3.4, 0), kLoad(M.db))); E.push(['a', 'db']); return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), us = v=> v < 1 ? v.toFixed(2) + ' ms' : kMs(v);
const PANELS = {
  one:(c, M)=> ['One read', kRow('Found in memory', 'about 1 ms', 'good') + kRow('Read from the database', '≈ ' + (DBMS + 2 + 1) + ' ms') + kRow('All the data', kN(KEYS) + ' things') + kRow('One server holds', kN(ROOM)) + kRow('Found', kPct(M.hit), M.hit > .8 ? 'good' : 'bad')],
  grow:(c, M)=> [M.at==='n' ? 'The busiest cache, if it stays like this' : 'The database, if it stays like this', kGrow(M.come, M.out)],
  room:(c, M)=> ['More servers, more memory', kBars([1, 2, 4, 8].map(n=>{ const v = count({n, place:'ring', grew:0, dead:0, rep:0}).hit; return [`${n} server${n > 1 ? 's' : ''}`, v, kPct(v) + ' found', '', n===c.n]; })) + kRow('Database asked', kN(M.ask) + '/s', M.db >= 1 ? 'bad' : 'good') + kRow('It can answer', kN(DB) + '/s')],
  move:(c, M)=> ['Things that now live elsewhere', kBars([['Divide by count', 'mod'], ['Places on a ring', 'ring']].map(([t, place])=>{ const v = count({n:c.n, place, grew:1, dead:0, rep:0}).moved; return [t, v, kPct(v), place==='mod' ? 'bad' : 'good', c.place===place]; })) + kRow('Found right now', kPct(M.hit), M.hit > .6 ? 'good' : 'bad') + kRow('Database asked', kN(M.ask) + '/s', M.db >= 1 ? 'bad' : 'good')],
  lost:(c, M)=> ['One server is gone', kRow('Found before', kPct(like(c, {dead:0}).hit)) + kRow('Found now', kPct(M.hit), c.rep ? 'good' : 'bad') + kRow('Database asked', kN(M.ask) + '/s', M.db >= 1 ? 'bad' : 'good') + kRow('It can answer', kN(DB) + '/s') + kRow('Copies', c.rep ? 'one of each server' : 'none', c.rep ? 'good' : 'bad')],
  hot:(c, M)=> ['How busy each server is', kBars(M.share.map((v, i)=> ['Cache ' + String.fromCharCode(65 + i), v/NODE, kPct(v/NODE), v >= NODE ? 'bad' : '']))],
  late:(c, M)=> ['What a copy costs', kRow('Memory', 'twice as much', 'warm') + kRow('Writes', 'sent to both') + kRow('Copy is behind by', '≈ 1 ms') + kRow('If one dies', '1 ms is lost', 'warm') + kRow('If writes wait', 'half as many') + kRow('The truth is', 'in the database', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Reads', kN(c.rps) + '/s', 'good') + kRow('Found', kPct(M.hit), 'good') + kRow('Database asked', kN(M.ask) + '/s') + kRow('Busiest server', kPct(M.big)) + kRow('Half answered in', us(M.p50)) + kRow('One may die', 'its copy takes over', 'good')],
};
SD_LIVE['distributed-cache'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:200, thin, legend:[['ask', 'asks a cache'], ['up', 'asks the database']], warm:()=> 20,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? us(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'hit', t:'Found', v:M.hit, fmt:kPct, tone:M.hit > .8 ? 'good' : M.db >= 1 ? 'bad' : 'warm'}, {k:'big', t:'Busiest cache', v:M.big, fmt:kPct, tone:M.big >= 1 ? 'bad' : M.big > .8 ? 'warm' : 'good'}, {k:'db', t:'Database busy', v:M.db, fmt:kPct, tone:M.db >= 1 ? 'bad' : M.db > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Reads', v=> kN(v) + '/s'], ['n', 'Cache servers'], ['place', 'A key’s server', v=> v==='mod' ? 'number divided by count' : 'its place on a ring'], ['grew', 'New server', v=> v ? 'just joined, empty' : 'filled up'], ['dead', 'Broken servers', v=> v || 'none'], ['rep', 'Copies', v=> v ? 'one of each' : 'none'], ['hot', 'One thing everybody wants', v=> v ? kPct(HOT) + ' of reads' : 'no'], ['near', 'App servers keep it', v=> v ? 'for a second' : 'no']],
    [['Found', M=> M.hit, kPct], ['Database busy', M=> M.db, kPct, true], ['Busiest cache', M=> M.big, kPct, true], kP99]),
  operate:{
    start:{rps:150000, n:4, place:'mod'}, rps:[10000, 400000], rate:'Reads', counts:[{k:'n', t:'Cache servers', most:8, least:2}], panels:[['hot', 'Servers'], ['room', 'Memory'], ['move', 'Joining'], ['lost', 'Losing one']],
    segs:[{k:'place', t:'A key’s server is', o:[['mod', 'Divide by count'], ['ring', 'Place on a ring']]}, {k:'grew', t:'The newest server', o:[[0, 'Is filled'], [1, 'Has just joined']]}, {k:'dead', t:'One server', o:[[0, 'Works'], [1, 'Is broken']]}, {k:'rep', t:'Copies', o:[[0, 'None'], [1, 'One of each']]}, {k:'hot', t:'One thing everybody wants', o:[[0, 'No'], [1, 'Yes']]}, {k:'near', t:'App servers keep it', when:S=> S.hot, o:[[0, 'No'], [1, 'For a second']]}],
    why(c, M){
      if(M.at==='n' && M.stuck) return `The busiest server is asked **${kN(M.come)}** times a second and can answer **${kN(NODE)}**. ${c.hot && !c.near ? 'One key lives on one server, however many servers there are. Keep that key closer to those who ask.' : 'Add servers to share the reads.'}`;
      const db = `The database is asked **${kN(M.ask)}** times a second and can answer **${kN(DB)}**.`;
      if(c.grew) return `A server joined, and **${kPct(M.moved)}** of all things now belong somewhere else, where nobody has them yet. ${db}`;
      if(c.dead) return c.rep ? `The broken server's copy answers in its place. ${db}` : `Everything on the broken server is missing, so its reads fall on the database. ${db}`;
      return `${c.n} servers hold **${kPct(M.kept)}** of all things, and the popular ones among them answer **${kPct(M.hit)}** of the reads. ${db}`;
    },
    goals:[
      {text:'Let a server **join** without drowning the database.', test:(c, M)=> c.grew && !M.stuck && c.rps >= 140000, win:'On a ring a new server only takes its own share of the keys. The rest stay where they are.'},
      {text:'**Lose** a server and keep the database under **80%** busy.', test:(c, M)=> c.dead && !M.stuck && M.db < .8 && c.rps >= 140000, win:'The copy had the same things in memory.'},
      {text:'Serve **300,000** reads a second while **everybody wants the same thing**.', test:(c, M)=> c.hot && c.rps >= 295000 && !M.stuck, win:'For one hot key, the best server is the one that asks for it.'}],
  },
};
}
