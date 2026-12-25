/* 14-consistent-hashing.js: the live chapter "Consistent hashing". 20,000 real keys are placed on cache servers by a
   remainder or on a ring; when the number of servers changes, the keys that moved are counted and miss the cache. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, KEYS = 20000, CW = 4, CMS = 4, DW = 8, DMS = 10, OLD = .05, HOT = .4;
/* n servers now, was: how many there were a moment ago; how: mod (remainder) or ring; v: points of each server on the ring;
   hot: one key is 40% of all requests; copies: servers that keep the hot key; gone: a server that just died */
const base = {rps:2000, n:4, was:4, how:'mod', v:1, hot:0, copies:1, gone:0};
const mix = x=>{ x = Math.imul(x ^ x >>> 16, 0x45d9f3b); x = Math.imul(x ^ x >>> 16, 0x45d9f3b); return (x ^ x >>> 16) >>> 0; };
const KEY = Uint32Array.from({length:KEYS}, (_, i)=> mix(i + 1));
const point = (sv, j)=> mix(mix(sv*7919 + 31) + j*104729 + 17);
const ring = kKeep(o=>{ const P = []; o.list.forEach(sv=>{ for(let j = 0; j < o.v; j++) P.push([point(sv, j), sv]); }); return P.sort((a, b)=> a[0] - b[0]); });
function place(list, c){
  const T = new Uint8Array(KEYS); if(c.how==='mod'){ for(let i = 0; i < KEYS; i++) T[i] = list[KEY[i] % list.length]; return T; }
  const P = ring({list, v:c.v}); for(let i = 0; i < KEYS; i++){ let lo = 0, hi = P.length; while(lo < hi){ const m = lo + hi >> 1; if(P[m][0] < KEY[i]) lo = m + 1; else hi = m; } T[i] = P[lo % P.length][1]; } return T;
}
const upTo = n=> Array.from({length:n}, (_, i)=> i);
/* before and after: which server has each key, and which keys had to move */
const plan = kKeep(c=>{
  const list = c.gone ? upTo(c.n).filter(i=> i!==1) : upTo(c.n), now = place(list, c), was = place(upTo(c.gone ? c.n : c.was), c), got = new Float64Array(c.n), extra = new Float64Array(c.n); let moved = 0;
  for(let i = 0; i < KEYS; i++){ got[now[i]]++; if(now[i]!==was[i]){ moved++; extra[now[i]]++; } } return {list, now, was, moved:moved/KEYS, share:Array.from(got, v=> v/KEYS), extra:Array.from(extra, v=> v/KEYS)};
});
const key = c=> ({n:c.n, was:c.was, how:c.how, v:c.v, gone:c.gone});
const hotOn = c=>{ const L = plan(key(c)).list; return L.slice(0, Math.min(c.copies, L.length)); };
function loads(c){ const p = plan(key(c)), H = hotOn(c), rest = 1 - (c.hot ? HOT : 0); return p.share.map((v, i)=> c.rps*(v*rest + (c.hot && H.includes(i) ? HOT/H.length : 0))*CMS/1000/CW); }
function run(c, n, seed, keep = true){
  let S = [], D = {}; const p = plan(key(c)), H = hotOn(c);
  return kPlay({n, rate:c.rps, seed, keep, look:3, setup(s){ S = upTo(c.n).map(i=> s.st('s' + i, CW)); D = s.st('db', DW); },
    *make(r, s){
      const hot = c.hot && s.R() < HOT, k = Math.floor(s.R()*KEYS), i = hot ? H[Math.floor(s.R()*H.length)] : p.now[k], miss = hot ? 0 : p.now[k]!==p.was[k] || s.R() < OLD;
      yield ['go', 'u', 'app', RTT/2]; yield ['go', 'app', 's' + i, .5, 'ask']; yield ['in', S[i], s.exp(CMS), 'app', 'ask']; yield ['back', 'app', 's' + i, .5, miss ? 'fail' : 'res'];
      if(miss){ r.miss = 1; yield ['go', 'app', 'db', .5, 'up']; yield ['in', D, s.exp(DMS), 'app', 'up']; yield ['back', 'app', 'db', .5]; } yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const p = plan(key(c)), L = loads(c), rest = 1 - (c.hot ? HOT : 0), miss = rest*(p.moved + (1 - p.moved)*OLD), db = c.rps*miss*DMS/1000/DW, o = {L, busy:Math.max(...L), least:Math.min(...p.list.map(i=> L[i])), moved:p.moved, miss, db, dbRps:c.rps*miss, extra:Math.max(...p.extra)}; o.at = db > o.busy ? 'db' : 'cache'; o.cap = c.rps/Math.max(db, o.busy);
  if(db >= 1 || o.busy >= 1) return Object.assign(o, {stuck:true, out:o.cap, bad:0}); return Object.assign(kStats(run(c, 14000, 7, false), c.rps), o);
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Players', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('app', 'app', tight ? 'Game' : 'Game app', 3.3, 0), kPart('db', 'sql', tight ? 'Data' : 'Database', 1.6, 3.8, Object.assign({low:1}, kLoad(M.db)))); E.push(['u', 'app'], ['app', 'db']);
  for(let i = 0; i < c.n; i++){ const a = i/c.n*2*Math.PI - Math.PI/2, dead = c.gone && i===1; N.push(kPart('s' + i, 'cache', tight ? 'C' + (i + 1) : 'Cache ' + (i + 1), ...kAt(8.7 + 3.7*Math.cos(a), -2.2 + 2.3*Math.sin(a)), Object.assign({small:1, low:Math.sin(a) > .2 ? 1 : 0}, dead ? {state:'dead', tag:'Down'} : kLoad(M.L[i]), !dead && M.L[i] < (tight ? 1 : .7) ? {tag:''} : {}))); E.push(['app', 's' + i]); } return {nodes:N, edges:E};
}
const TONE = ['#ff7a3d', '#5b8cff', '#36c28b', '#c47bff', '#e0b03a', '#3fc1d6', '#ff6f91', '#9aa4b8'];
/* the ring as it is: each arc belongs to the server at its end */
function circle(c){
  const P = ring({list:plan(key(c)).list, v:c.v}), at = h=> h/4294967296*2*Math.PI - Math.PI/2, xy = (a, r)=> (105 + r*Math.cos(a)).toFixed(1) + ' ' + (54 + r*Math.sin(a)).toFixed(1); let h = '';
  P.forEach((p, i)=>{ const a = at(P[(i || P.length) - 1][0]) - (i ? 0 : 2*Math.PI), b = at(p[0]); if(b - a < .004) return; h += `<path d="M${xy(a, 44)}A44 44 0 ${b - a > Math.PI ? 1 : 0} 1 ${xy(b, 44)}" fill="none" stroke="${TONE[p[1]]}" stroke-width="9"/>`; });
  if(c.v < 8) P.forEach(p=>{ const a = at(p[0]); h += `<text x="${(105 + 62*Math.cos(a)).toFixed(1)}" y="${(58 + 50*Math.sin(a)).toFixed(1)}" text-anchor="middle">${p[1] + 1}</text>`; });
  return `<svg viewBox="0 0 210 112" class="st-plot">${h}<text x="105" y="57" text-anchor="middle">${c.v===1 ? '1 point each' : c.v + ' points each'}</text></svg>`;
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  where:(c)=> ['Where does key “anna” live?', kRow('Scrambled', kN(KEY[7] % 1000)) + kRow(`Divided by ${c.n}, what is left`, KEY[7] % 1000 % c.n) + kRow('So it lives on', 'cache ' + (KEY[7] % 1000 % c.n + 1), 'good') + kRow('To find that out', 'one sum')],
  moved:(c, M)=> [c.gone ? 'A cache died' : `From ${c.was} to ${c.n} caches`, kBars([['Remainder', 'mod', 1], ['Ring', 'ring', c.v]].map(([t, how, v])=>{ const X = like(c, {how, v, hot:0}); return [t, X.moved, kPct(X.moved) + ' move', X.moved > .5 ? 'bad' : 'good', how===c.how]; })) + kRow('Not found, so asked', kN(M.dbRps) + '/s', M.db >= 1 ? 'bad' : '') + kRow('The database can', kN(DW*1000/DMS) + '/s')],
  ring:(c, M)=> ['The ring', circle(c) + kRow('Smallest, biggest', kPct(Math.min(...plan(key(c)).list.map(i=> plan(key(c)).share[i]))) + ' · ' + kPct(Math.max(...plan(key(c)).share)))],
  even:(c)=> ['Biggest share of the keys', kBars([1, 10, 100].map(v=>{ const P = plan(Object.assign(key(c), {how:'ring', v})), m = Math.max(...P.share); return [`${v} point${v > 1 ? 's' : ''}`, m, kPct(m), m > .3 ? 'bad' : 'good', c.how==='ring' && v===c.v]; })) + kRow('If all were equal', kPct(1/plan(key(c)).list.length))],
  dead:(c, M)=> ['Who takes the lost keys?', kBars(plan(key(c)).extra.map((v, i)=> [`Cache ${i + 1}`, v, i===1 ? 'down' : '+' + kPct(v), v > .12 ? 'bad' : '']).filter(r=> r[2]!=='down')) + kRow('Keys that moved', kPct(M.moved))],
  hot:(c, M)=> ['One key, 40% of requests', kBars(M.L.map((v, i)=> [`Cache ${i + 1}`, v, kPct(v), v >= 1 ? 'bad' : ''])) + kRow('The hot key is on', hotOn(c).length + (hotOn(c).length > 1 ? ' caches' : ' cache'))],
  sum:(c, M)=> ['The whole design', kRow('Caches on the ring', c.n) + kRow('Points each', c.v) + kRow('One more cache moves', kPct(like(c, {was:c.n - 1, hot:0}).moved), 'good') + kRow('Biggest share', kPct(Math.max(...plan(key(c)).share))) + kRow('The hot key is on', hotOn(c).length + ' caches')],
};
SD_LIVE['consistent-hashing'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'looks'], ['up', 'asks the data'], ['fail', 'not found']], slow:14,
  fix(c){ if(c.was < 1) c.was = c.n; return c; },
  cards:(c, M)=> [{k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'moved', t:'Keys that moved', v:M.moved, fmt:kPct, tone:M.moved > .4 ? 'bad' : M.moved ? 'warm' : 'good'}, {k:'busy', t:'Busiest cache', v:M.busy, fmt:kPct, tone:M.busy >= .9 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}, {k:'db', t:'Database busy', v:M.db, fmt:kPct, tone:M.db >= .9 ? 'bad' : M.db >= .7 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['n', 'Caches'], ['how', 'A key is found by', v=> v==='mod' ? 'remainder' : 'ring'], [c=> c.how==='ring' ? c.v : null, 'Points on the ring'], ['gone', 'Cache 2', v=> v ? 'is dead' : 'works'], ['hot', 'One very popular key', v=> v ? 'yes' : 'no'], [c=> c.hot ? c.copies : null, 'The hot key is on']], [['Keys that moved', M=> M.moved, kPct, true], ['Database asked', M=> M.dbRps, v=> kN(v) + '/s', true], ['Busiest cache', M=> M.busy, kPct, true], kFail, kP99]),
  operate:{
    start:{n:5, was:4}, rps:[200, 6000], rate:'Requests', panels:[['moved', 'Who moves'], ['ring', 'The ring'], ['even', 'How even']],
    segs:[{k:'how', t:'A key is found by', o:[['mod', 'Remainder'], ['ring', 'Ring']]}, {k:'v', t:'Points of each cache', when:S=> S.how==='ring', o:[[1, '1'], [10, '10'], [100, '100']]}, {k:'n', t:'Caches now (there were 4)', o:[[4, '4'], [5, '5'], [6, '6'], [8, '8']]}, {k:'gone', t:'Cache 2', o:[[0, 'Works'], [1, 'Has just died']]}, {k:'hot', t:'One very popular key', o:[[0, 'No'], [1, 'Yes']]}, {k:'copies', t:'The popular key is on', when:S=> S.hot, o:[[1, '1 cache'], [3, '3 caches']]}],
    why(c, M){
      const why = c.gone ? 'A cache died' : c.n!==c.was ? `There were ${c.was} caches and now there are ${c.n}` : 'Nothing changed';
      if(M.db >= 1) return `${why}, so **${kPct(M.moved)}** of the keys now belong somewhere else. They are not there yet, so ${kN(M.dbRps)} requests a second reach the database. It can take ${kN(DW*1000/DMS)}.`;
      if(M.busy >= 1) return c.hot && c.copies===1 ? 'One key is 40% of all requests, and a key lives in one place, on the ring too. **Copies of that one key** help.' : `One cache holds far more keys than the others and would be **${kPct(M.busy)}** busy. ${c.how==='ring' && c.v < 100 ? 'More points on the ring would even it out.' : 'More caches would help.'}`;
      return `${why}: **${kPct(M.moved)}** of the keys moved, and the database gets ${kN(M.dbRps)} requests a second. The busiest cache is at ${kPct(M.busy)}, the least busy at ${kPct(M.least)}.`;
    },
    goals:[
      {text:'Go from 4 to 5 caches and move fewer than **30%** of the keys.', test:(c, M)=> c.n===5 && !c.gone && M.moved < .3, win:'Only the keys that the new cache takes over have to move.'},
      {text:'Make the caches **equally** busy, within fifteen points.', test:(c, M)=> c.how==='ring' && !c.hot && !c.gone && M.busy - M.least < .15, win:'Many small arcs even each other out.'},
      {text:'Let a cache **die** and keep the database calm.', test:(c, M)=> c.gone===1 && M.db < .9 && !M.stuck, win:'Its keys are spread over all the others.'},
      {text:'Serve a key that is **40%** of all requests.', test:(c, M)=> c.hot===1 && !M.stuck && c.rps >= 2000, win:'The ring spreads keys. It cannot spread one key, so you copied it.'}],
  },
};
}
