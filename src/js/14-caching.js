/* 14-caching.js: the live chapter "Caching". A real cache with real keys: 2,000 menus asked for unequally, a size, a
   time to live, edits that make copies old, and one page that everybody wants at once. The hit rate is counted. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kCards, kDiff, kDots, kGate, kGrow, kKeep, kLoad, kMs, kN, kOpen, kP99, kPart, kPct, kPlay, kPopular, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, KEYS = 2000, DB_W = 8, DB_MS = 10, HOT_MS = 120, HOT_TTL = 2000, HOT = .4, EDITS = 5, pop = kPopular(KEYS);
/* cache: on, size in menus, ttl in seconds, edit: owners change menus, inv: an edit deletes the copy, hot: the daily
   special is on, one: only one request fetches a missing copy, n cache servers, down of them broken */
const base = {rps:200, cache:0, size:2000, ttl:60, edit:0, inv:0, hot:0, one:0, n:1, down:0};
const on = c=> c.cache && c.n > c.down;
function run(c, n, seed, keep = true, free = false){
  let app, mem, db; const C = new Map(), ver = new Int32Array(KEYS + 1), wait = new Map(), ttl = k=> k===KEYS ? HOT_TTL : c.ttl*1000;
  return kPlay({n, rate:c.rps, seed, keep, look:3.5,
    setup(s){
      app = s.st('app', 256); mem = s.st('mem', 64); db = s.st('db', free ? 1e6 : DB_W);
      /* a cache that has been running for a while: the popular copies are in it, each with some age, some already old */
      if(on(c)) for(let k = Math.min(c.size, KEYS) - 1; k >= 0; k--){ const age = s.R()*Math.min(1, pop.p(k)*c.rps*c.ttl)*ttl(k), old = c.edit && !c.inv && s.R() < 1 - Math.exp(-EDITS*pop.p(k)*age/1000); C.set(k, {end:ttl(k) - age, v:old ? -1 : 0}); }
      if(on(c) && c.hot) C.set(KEYS, {end:HOT_TTL*.6, v:0});
      if(c.edit){ const go = ()=>{ if(!s.on()) return; const k = pop.pick(s.R()); s.side(function*(){ yield ['go', 'u', 'app', RTT/2, 'up']; yield ['go', 'app', 'db', .5, 'up']; ver[k]++; if(c.inv && on(c)){ yield ['go', 'app', 'mem', .4, 'up']; C.delete(k); } }); s.at(s.t + s.exp(1000/EDITS), go); }; go(); }
    },
    *make(r, s){
      const k = c.hot && s.R() < HOT ? KEYS : pop.pick(s.R());
      yield ['go', 'u', 'app', RTT/2]; yield ['in', app, 1, null];
      if(on(c)){
        yield ['go', 'app', 'mem', .4, 'ask']; const e = C.get(k), found = !!e && e.end > s.t; if(found){ C.delete(k); C.set(k, e); r.old = e.v < ver[k] ? 1 : 0; } yield ['back', 'app', 'mem', .4, found ? 'res' : 'ask'];
        if(found){ r.hit = 1; yield ['back', 'u', 'app', RTT/2]; return; }
        if(c.one && wait.has(k)){ r.hit = 0; r.near = 1; yield ['take', wait.get(k), 'app']; yield ['back', 'u', 'app', RTT/2]; return; }
      }
      const G = c.one && on(c) ? kGate(s, 'mem') : null; if(G) wait.set(k, G);
      r.hit = 0; r.db = k===KEYS ? HOT_MS : DB_MS; yield ['go', 'app', 'db', .5, 'ask']; yield ['in', db, k===KEYS ? HOT_MS : s.exp(DB_MS), 'app', 'ask']; const v = ver[k]; yield ['back', 'app', 'db', .5];
      if(on(c)){ C.delete(k); C.set(k, {end:s.t + ttl(k), v}); while(C.size > c.size) C.delete(C.keys().next().value); if(G){ wait.delete(k); kOpen(s, G); } }
      yield ['back', 'u', 'app', RTT/2];
    }});
}
const count = (q, c)=>{ const a = q.filter(r=> !r.bg), b = a.slice(a.length*.1 | 0); let hit = 0, old = 0, work = 0, near = 0; b.forEach(r=>{ hit += r.hit || 0; old += r.old || 0; work += r.db || 0; near += r.near || 0; }); return {hit:hit/b.length, old:old/b.length, near:near/b.length, work:work/b.length, dbRps:c.rps*(1 - (hit + near)/b.length)}; };
const solve = kKeep(c=>{
  /* first what reaches the database, then, if it can carry that, the waiting */
  let o = count(run(c, 24000, 7, false, true), c); o.busy = c.rps*o.work/1000/DB_W; o.cap = c.rps/o.busy;
  if(o.busy >= 1) return Object.assign(o, {stuck:true, out:o.cap, bad:0});
  const q = run(c, 24000, 7, false); return Object.assign(kStats(q, c.rps), o, count(q, c));
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Guests' : 'Hungry guests', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E};
  const M = solve(c), L = kLoad(M.busy); N.push(kPart('app', 'app', 'App server', 3.4, 0)); E.push(['u', 'app']);
  if(c.cache){ N.push(kPart('mem', 'cache', c.n > 1 ? `Cache ×${c.n}` : 'Cache', 6.6, -1.7, on(c) ? {tag:kPct(M.hit) + ' found', state:'ok', n:c.n, down:c.down} : {n:c.n, down:c.down, state:'dead', tag:'Down'})); E.push(['app', 'mem']); }
  N.push(kPart('db', 'sql', 'Database', c.cache ? 6.3 : 7.2, c.cache ? 1.9 : 0, Object.assign({low:tight && c.cache ? 1 : 0}, L))); E.push(['app', 'db']); return {nodes:N, edges:E};
}
const less = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  grow:(c, M)=> ['The database, if it stays like this', kGrow(c.rps, M.cap)],
  hit:(c, M)=> ['Two ways to get a menu', kRow('From memory', 'about 1 ms', 'good') + kRow('From the database', 'about ' + DB_MS + ' ms') + kRow('Found in the cache', kPct(M.hit), 'good') + kRow('Database asked', kN(M.dbRps) + '/s')],
  size:c=> ['How much of the menu to keep', kBars([20, 100, 400, 2000].map(k=>{ const M = less(c, {size:k}); return [`${kPct(k/KEYS)} of it`, M.hit, kPct(M.hit) + ' found', '', k===c.size]; }))],
  old:(c, M)=> ['How old may a price be?', kBars([2, 10, 60].map(k=>{ const M = less(c, {ttl:k, inv:0}); return [`Keep ${k} s`, M.old, kPct(M.old) + ' old', '', k===c.ttl && !c.inv]; }).concat(c.inv ? [['Delete on edit', M.old, kPct(M.old) + ' old', 'good', true]] : [])) + kRow('Database asked', kN(M.dbRps) + '/s')],
  herd:(c, M)=> ['The special expires every 2 s', kRow('It takes the database', HOT_MS + ' ms') + kRow('Requests for it meanwhile', '≈ ' + kN(c.rps*HOT*HOT_MS/1000)) + kRow('That fetch it', c.one ? '1' : 'all of them', c.one ? 'good' : 'bad') + kRow('Slowest 1%', kMs(M.p99), c.one ? 'good' : 'bad')],
  lost:(c, M)=> ['What the database must carry', kRow('With the cache', kN(less(c, {down:0}).dbRps) + '/s') + kRow('Now', kN(M.dbRps) + '/s', M.stuck ? 'bad' : 'good') + kRow('Cache servers working', `${c.n - c.down} of ${c.n}`)],
  sum:(c, M)=> ['The whole design', kRow('Serving', kN(c.rps) + '/s', 'good') + kRow('Found in the cache', kPct(M.hit)) + kRow('Database asked', kN(M.dbRps) + '/s') + kRow('Old prices shown', kPct(M.old), 'good')],
};
SD_LIVE.caching = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:40, legend:[['up', 'a menu is edited']], warm:()=> 700,
  cards:(c, M)=> kCards(M, [{k:'hit', t:'Found in cache', v:M.hit, fmt:kPct, tone:!c.cache ? '' : M.hit > .6 ? 'good' : 'warm'}, kBusyCard(M.busy, 'Database busy')]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Traffic', v=> kN(v) + '/s'], [c=> c.cache ? c.n - c.down : 0, 'Cache servers working'], [c=> c.cache ? c.size : null, 'Menus kept', kN], [c=> c.cache ? c.ttl : null, 'Kept for', v=> v + ' s'], ['edit', 'Menus edited', v=> v ? EDITS + '/s' : 'no'], ['inv', 'An edit deletes the copy', v=> v ? 'yes' : 'no'], ['hot', 'Daily special', v=> v ? 'on' : 'off'], ['one', 'Who fetches a missing copy', v=> v ? 'one' : 'everyone']],
    [['Database asked', M=> M.dbRps, v=> kN(v) + '/s', true], ['Old prices shown', M=> M.old, kPct, true], kP99]),
  operate:{
    start:{rps:700, cache:0, edit:1}, rps:[50, 6000], counts:[{k:'n', t:'Cache servers', most:3, down:'down', when:S=> S.cache}],
    segs:[{k:'cache', t:'Cache', o:[[0, 'Off'], [1, 'On']]}, {k:'size', t:'Menus it can hold', when:S=> S.cache, o:[[20, '20'], [100, '100'], [400, '400'], [2000, 'All 2,000']]}, {k:'ttl', t:'A copy is kept for', when:S=> S.cache, o:[[2, '2 s'], [10, '10 s'], [60, '60 s']]},
      {k:'inv', t:'When a menu is edited', when:S=> S.cache, o:[[0, 'Let the copy expire'], [1, 'Delete the copy']]}, {k:'hot', t:'Daily special', o:[[0, 'Off'], [1, 'On']]}, {k:'one', t:'A missing copy is fetched by', when:S=> S.cache, o:[[0, 'Everyone'], [1, 'One, the rest wait']]}],
    panels:[['hit', 'Found'], ['size', 'Size'], ['old', 'Old prices']],
    why(c, M){
      if(c.cache && !on(c)) return `The cache is down, so all **${kN(c.rps)}** requests a second go to the database, which can carry about ${kN(M.cap)}. ${M.stuck ? 'It had grown used to the help.' : 'It copes, for now.'}`;
      if(M.stuck) return `**${kN(M.dbRps)}** requests a second reach the database and it can answer about **${kN(M.dbRps/M.busy)}**. ${c.cache ? 'Too few are found in the cache: keep more menus, or keep them longer.' : 'Most of them ask for the same popular menus. Turn the cache on.'}`;
      if(c.hot && !c.one && c.cache) return `Every 2 seconds the copy of the special expires. Until a new one arrives, about ${kN(c.rps*HOT*HOT_MS/1000)} requests all ask the database for the same page, and the slowest 1% take **${kMs(M.p99)}**.`;
      if(c.cache && c.edit && M.old > .005) return `**${kPct(M.old)}** of guests see an old price, because a copy lives for ${c.ttl} s whatever happens to the menu. Keep it for less time, or delete it when the menu is edited.`;
      if(c.cache) return `**${kPct(M.hit)}** of requests are answered from memory. Only ${kN(M.dbRps)} a second reach the database, which is ${kPct(M.busy)} busy.`;
      return `Every request reads from the database, which is ${kPct(M.busy)} busy. Many of them ask for a menu it read a moment ago.`;
    },
    goals:[
      {text:'Serve **2,000** requests a second or more with the database under **50%** busy.', test:(c, M)=> c.rps >= 2000 && !M.stuck && M.busy < .5, win:'The database only does each piece of work once.'},
      {text:'Hold only **100** menus and still find about **half** of the requests in the cache.', test:(c, M)=> !!on(c) && c.size===100 && M.hit > .45, win:'5% of the menus get about half of the requests. A small cache goes a long way.'},
      {text:'Keep copies for **60 s** and show **no old prices**.', test:(c, M)=> !!on(c) && c.ttl===60 && c.edit===1 && M.old < .001, win:'Deleting on write lets you keep copies long and still be right.'},
      {text:'Turn on the **daily special** at 2,000 a second and keep the slowest 1% under **200 ms**.', test:(c, M)=> !!c.hot && c.rps >= 2000 && !M.stuck && M.p99 < 200, win:'One fetches, the rest wait for that one answer.'}],
  },
};
}
