/* 14-multi-tenancy.js: the live chapter "Multi-tenancy". Fifty shops use the same software. First each has its own server, then all
   share a few, until one of them sees the orders of another, and one of them takes everything. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, SHOPS = 50, W = 2, WORK = 20, ONE = W*1000/WORK, NEWPAGE = 1/50, LIMIT = 50, BIGN = 8, PRICE = 100;
/* way: every shop its 'own' server, all in one 'pool', or the pool and 'apart' the big one; n: servers of the pool; filt: who adds
   "only this shop" to a question (people by 'hand'; the same, but one new page forgot it: 'code'; or the database: 'db'); big: what the biggest shop sends in
   a second; lim: no shop may send more than 50 a second */
const base = {rps:200, way:'own', n:4, filt:'hand', big:0, lim:0};
const small = c=> c.rps, bigIn = c=> c.big && c.way==='pool' ? Math.min(c.big, c.lim ? LIMIT : Infinity) : 0;
const servers = c=> c.way==='own' ? SHOPS + (c.big ? Math.ceil(c.big/ONE/.75) - 1 : 0) : c.n + (c.way==='apart' ? BIGN : 0);
const poolBusy = c=> c.way==='own' ? c.rps/SHOPS/ONE : (small(c) + bigIn(c))/(c.n*ONE);
function run(c, n, seed, keep = true){
  let P = [], B, tokens = 10, last = 0; const all = c.rps + c.big, share = c.big/all;
  return kPlay({n, rate:all, seed, keep, look:8, setup(s){ const k = c.way==='own' ? 3 : c.n; for(let i = 0; i < (c.way==='own' ? SHOPS : k); i++) P.push(s.st('s' + (c.way==='own' ? i % 3 : 0), W)); B = s.st('big', c.way==='own' ? W*Math.max(1, Math.ceil(c.big/ONE/.75)) : BIGN*W); },
    *make(r, s){
      const big = r.big = s.R() < share ? 1 : 0, who = big ? 'b' : 'u'; let S = P[Math.floor(s.R()*P.length)]; if(big && c.way!=='pool') S = B;
      yield ['go', who, S.id, RTT/2, big ? 'up' : 'req'];
      if(big && c.way==='pool' && c.lim){ tokens = Math.min(10, tokens + (s.t - last)/1000*LIMIT); last = s.t; if(tokens < 1){ r.bad = 1; yield ['back', who, S.id, RTT/2, 'fail']; return; } tokens--; }
      yield ['in', S, s.exp(WORK), who, big ? 'up' : 'req']; if(!big && c.way!=='own' && c.filt==='code' && s.R() < NEWPAGE) r.leak = 1;
      yield ['back', who, S.id, RTT/2, r.leak ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{
  const busy = poolBusy(c), X = {busy, n:servers(c), price:servers(c)*PRICE, leak:c.way!=='own' && c.filt==='code' ? NEWPAGE : 0, no:c.big ? 1 - (c.way==='pool' ? bigIn(c) : c.big)/c.big : 0};
  if(busy >= 1) return Object.assign(X, {stuck:true, out:c.n*ONE, bad:0}); const q = run(c, 14000, 7, false), o = q.filter(r=> !r.big); return Object.assign(kStats(o, c.rps), X, {bad:0});
});
function scene(c, tight){
  const N = [kPart('u', 'client', c.big ? tight ? 'Others' : 'The other shops' : tight ? 'Shops' : '50 shops', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), hot = M.busy >= 1, st = {state:hot ? 'over' : M.busy >= .7 ? 'warm' : 'ok'}, lb = hot ? 'Overloaded' : kPct(M.busy) + ' busy';
  const own = c.way==='own', k = own ? 3 : 1; for(let i = 0; i < k; i++){ N.push(own ? kPart('s' + i, 'app', tight ? ['A', 'B', '…'][i] : ['Shop A’s own', 'Shop B’s own', '48 more'][i], ...kAt(4.6, -2.4 + i*2.5), Object.assign({small:1, low:i===2 ? 1 : 0, tag:i===2 && !tight ? lb : ''}, st)) : kPart('s0', 'app', `Shared ×${c.n}`, ...kAt(5, 0), Object.assign({n:c.n, tag:tight ? '' : lb}, st))); E.push(['u', 's' + i]); }
  if(c.big){ N.push(kPart('b', 'client', tight ? 'Big' : 'The big shop', ...kAt(.2, 3.8), {small:1, low:1, tag:tight ? '' : c.lim && c.way==='pool' ? kPct(M.no) + ' refused' : kN(c.big) + '/s', state:c.way==='pool' ? c.lim ? 'warm' : 'over' : 'ok'}));
    if(c.way==='pool') for(let i = 0; i < k; i++) E.push(['b', 's' + i]); else { N.push(kPart('big', 'app', tight ? 'Own' : `Its own ×${c.way==='own' ? Math.ceil(c.big/ONE/.75) : BIGN}`, ...kAt(4.6, 5.4), {small:1})); E.push(['b', 'big']); } }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), usd = v=> '$' + kN(v), p99 = M=> M.stuck ? Infinity : M.p99, ms = v=> isFinite(v) ? kMs(v) : 'no limit';
const PANELS = {
  price:(c)=> ['What it costs in a month', kBars([['Own servers', {way:'own', big:0}], ['Shared', {way:'pool', big:0}]].map(([t, o])=>{ const M = like(c, o); return [t, M.price, usd(M.price), o.way==='own' ? 'bad' : 'good', c.way===o.way]; })) + kRow('For one shop, own', usd(PRICE)) + kRow('For one shop, shared', usd(c.n*PRICE/SHOPS), 'good') + kRow('Own server is', kPct(c.rps/SHOPS/ONE) + ' busy', 'bad') + kRow('Shared ones are', kPct(like(c, {way:'pool', big:0}).busy) + ' busy')],
  leak:(c, M)=> ['The new page asks', `<p class="st-sum">orders <b>${c.filt==='db' ? 'where shop = A' : 'of … everybody'}</b></p>` + kRow('Written by', c.filt==='db' ? 'the database, always' : 'a person, each time', c.filt==='db' ? 'good' : 'bad') + kRow('Shop A sees', c.filt==='db' ? 'its own orders' : 'all 50 shops', c.filt==='db' ? 'good' : 'bad') + kRow('Requests that leak', kPct(M.leak), M.leak ? 'bad' : 'good') + kRow('In a day', kN(M.leak*c.rps*86400), M.leak ? 'bad' : 'good')],
  who:(c, M)=>{ const b = bigIn(c), cap = c.n*ONE; return ['Who uses the shared ones?', kBars([['49 others', c.rps, kN(c.rps) + '/s', ''], ['The big shop', b, kN(b) + '/s', b > c.rps ? 'bad' : 'good']]) + kRow('They can do', kN(cap) + '/s') + kRow('Asked for', kN(c.rps + b) + '/s', c.rps + b >= cap ? 'bad' : 'good') + kRow('Others: slowest 1%', ms(p99(M)), M.stuck ? 'bad' : 'good') + kRow('Big shop refused', kPct(M.no), M.no > .01 ? 'bad' : 'good')]; },
  ways:(c)=> ['Three ways', [['Own', {way:'own'}], ['Shared', {way:'pool'}], ['Big one apart', {way:'apart'}]].map(([t, o])=>{ const M = like(c, o); return kRow(t + (c.way===o.way ? ' ←' : ''), `${usd(M.price)}, ${M.stuck ? 'stuck' : M.no > .01 ? kPct(M.no) + ' refused' : 'fine'}`, M.stuck || M.no > .01 ? 'bad' : 'good'); }).join('') + kRow('One mistake hits', c.way==='own' ? 'one shop' : 'all who share') + kRow('A new shop', c.way==='own' ? 'needs a server' : 'is a new row', c.way==='own' ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('Small shops', 'share') + kRow('Only your own', 'the database checks') + kRow('Each has', 'a limit') + kRow('The biggest', 'its own servers') + kRow('The program', 'the same for all') + kRow('A month', usd(M.price))],
};
SD_LIVE['multi-tenancy'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'the big shop'], ['fail', 'refused, or not theirs']], slow:8,
  cards:(c, M)=> [{k:'p99', t:c.big ? 'Others: slowest 1%' : 'Slowest 1% over', v:p99(M), fmt:ms, tone:M.stuck ? 'bad' : ''}, {k:'leak', t:'See other shops', v:M.leak, fmt:kPct, tone:M.leak ? 'bad' : 'good'}, {k:'no', t:'Big shop refused', v:M.no, fmt:kPct, tone:M.no > .01 ? 'bad' : 'good'}, {k:'price', t:'A month', v:M.price, fmt:usd, tone:M.price > 3000 ? 'bad' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['way', 'The shops', v=> ({own:'have a server each', pool:'share', apart:'share, but the big one is apart'})[v]], [c=> c.way==='own' ? null : c.n, 'Shared servers'], [c=> c.way==='own' ? null : c.filt, '“Only this shop”', v=> ({hand:'is written by hand', code:'was forgotten on a new page', db:'is added by the database'})[v]], ['big', 'The big shop sends', v=> v ? kN(v) + '/s' : 'no more than others'], [c=> c.way==='pool' ? c.lim : null, 'A limit for each shop', v=> v ? LIMIT + '/s' : 'none']], [['Slowest 1%', p99, ms, true], ['See other shops', M=> M.leak, kPct, true], ['Big shop refused', M=> M.no, kPct, true], ['A month', M=> M.price, usd, true]]),
  operate:{
    start:{way:'pool', big:600, filt:'code'}, rps:[50, 600], rate:'The other shops', counts:[{k:'n', t:'Shared servers', most:6, when:S=> S.way!=='own'}], panels:[['who', 'Who uses it'], ['leak', 'The new page'], ['ways', 'Three ways'], ['price', 'Price']],
    segs:[{k:'way', t:'The shops', o:[['own', 'Own servers'], ['pool', 'All share'], ['apart', 'Big one apart']]}, {k:'lim', t:'Limit for each shop', when:S=> S.way==='pool', o:[[0, 'None'], [1, '50/s']]}, {k:'filt', t:'“Only this shop”', when:S=> S.way!=='own', o:[['code', 'Written by hand'], ['db', 'The database adds it']]}, {k:'big', t:'The big shop', o:[[0, 'Quiet'], [600, 'Has a sale']]}],
    why(c, M){
      const leak = M.leak ? ` And one page in ${1/NEWPAGE} shows the orders of **other shops**.` : '';
      if(M.stuck) return `${c.n} servers can do ${kN(c.n*ONE)} a second and get **${kN(c.rps + bigIn(c))}**. ${bigIn(c) > c.rps ? 'Most of it is one shop, and all others wait with it.' : 'That is too much.'}${leak}`;
      if(c.way==='own') return `Nobody can disturb anybody. But ${M.n} servers cost **${usd(M.price)}** a month, and most of them are ${kPct(M.busy)} busy.`;
      if(M.no > .01) return `The other shops are quick again. The big one is sent away **${kPct(M.no)}** of the time, in the middle of its sale.${leak}`;
      return `${c.way==='apart' ? 'The big shop has its own servers, and the others do not notice its sale.' : 'All share the same servers.'} It costs **${usd(M.price)}** a month.${leak}`;
    },
    goals:[
      {text:'The big shop has a sale. Protect the **others**, on shared servers.', test:(c, M)=> c.big > 0 && c.way==='pool' && c.lim===1 && !M.stuck, win:'One loud shop no longer takes it all.'},
      {text:'Refuse **nobody** and stay under **$2,000**.', test:(c, M)=> c.big > 0 && !M.stuck && M.no < .01 && M.price < 2000, win:'Most share. Who is big gets room of its own.'},
      {text:'Make sure **no shop** sees another.', test:(c, M)=> c.way!=='own' && !M.stuck && M.leak===0, win:'What must never be forgotten should not depend on people.'}],
  },
};
}
