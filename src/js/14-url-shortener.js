/* 14-url-shortener.js: the live design "URL shortener". Clicks on short links, a memory of the popular ones, a table of all of them,
   and a machine that makes codes nobody else has. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kPopular, kRow, kStats, kThin } from './13u-live-kit.js';
{
const RTT = 40, W = 16, MS = 3.2, DBW = 8, DBMS = 1.6, HOT = 200000, USED = 2.2e9, ALL = 62**6, MAKE = 60, AGAIN = .3, pop = kPopular(HOT), ONE = W*1000/MS, DB = DBW*1000/DBMS;
/* rps: clicks a second; n: redirect servers; make: new links are being made; code: rand (guess one and look) or count (a counter);
   cache, size: share of today's links it holds; cn, down: cache servers and broken ones; perm: browsers remember the answer (301) */
const base = {rps:500, n:1, make:0, code:'rand', cache:0, size:.2, cn:1, down:0, perm:0};
const on = c=> c.cache && c.cn > c.down;
const cover = kKeep(c=>{ let s = 0; const m = Math.round(HOT*c.size); for(let i = 0; i < m; i++) s += pop.p(i); return s; });
const load = c=>{
  const come = c.rps*(c.perm ? 1 - AGAIN : 1), hit = on(c) ? cover({size:c.size}) : 0, taken = c.code==='rand' ? USED/ALL : 0, tries = 1/(1 - taken), ask = come*(1 - hit) + (c.make ? MAKE*tries : 0);
  return {come, hit, taken, tries, ask, app:come/(c.n*ONE), db:ask/DB};
};
const thin = c=> Math.max(1, Math.round(c.rps/2000));
function run(c, n, seed, keep = true){
  let S, mem, db, wr; const L = load(c), m = Math.round(HOT*c.size), many = keep ? Math.max(n, Math.round(L.come*.7)) : n;
  return kThin(kPlay({n:many, rate:L.come, seed, keep, look:7,
    setup(s){
      S = s.st('app', c.n*W); mem = s.st('mem', 64); db = s.st('db', DBW); wr = s.st('wr', 16); const lb = c.n > 1 ? 'lb' : 'app';
      const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'u', lb, RTT/2, 'up']; if(c.n > 1) yield ['go', 'lb', 'wr', 1, 'up']; const at = c.n > 1 ? 'wr' : 'app'; yield 3; if(c.code==='count'){ yield ['go', at, 'cnt', .5, 'up']; yield ['back', at, 'cnt', .5, 'up']; } else if(s.R() < L.taken){ yield ['go', at, 'db', .5, 'up']; yield 1.6; yield ['back', at, 'db', .5, 'fail']; } yield ['go', at, 'db', .5, 'up']; yield 1.6; yield ['back', at, 'db', .5, 'up']; }); s.at(s.t + s.exp(1000/MAKE), go); }; if(c.make) go();
    },
    *make(r, s){
      const k = pop.pick(s.R()), last = c.n > 1 ? 'lb' : 'u'; yield ['go', 'u', c.n > 1 ? 'lb' : 'app', RTT/2]; if(c.n > 1) yield ['go', 'lb', 'app', 1];
      yield ['in', S, s.exp(MS), last]; let found = false;
      if(on(c)){ yield ['go', 'app', 'mem', .4, 'ask']; found = k < m; yield ['back', 'app', 'mem', .4, found ? 'res' : 'ask']; }
      if(!found){ yield ['go', 'app', 'db', .5, 'ask']; yield ['in', db, s.exp(DBMS), 'app', 'ask']; yield ['back', 'app', 'db', .5]; }
      if(c.n > 1) yield ['back', 'lb', 'app', 1]; yield ['back', 'u', c.n > 1 ? 'lb' : 'app', RTT/2];
    }}), keep ? thin(c) : 1);
}
const solve = kKeep(c=>{
  const L = load(c), busy = Math.max(L.app, L.db), at = L.app >= 1 || L.app >= L.db ? 'app' : 'db', o = Object.assign(L, {busy, at, top:c.rps/busy});
  return busy >= 1 ? Object.assign(o, {stuck:true, out:L.come/busy, bad:0}) : Object.assign(kStats(run(c, 24000, 7, false), L.come), o);
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), lb = c.n > 1, x = lb ? 5.7 : 4;
  if(lb){ N.push(kPart('lb', 'lb', tight ? 'LB' : 'Load balancer', ...kAt(2.9, 0))); E.push(['u', 'lb']); }
  N.push(kPart('app', 'app', lb ? `Redirect ×${c.n}` : 'App server', ...kAt(x, 0), Object.assign({n:Math.min(6, c.n)}, kLoad(M.app), tight && M.app < .9 ? {tag:''} : {}))); E.push([lb ? 'lb' : 'u', 'app']);
  if(c.cache){ N.push(kPart('mem', 'cache', c.cn > 1 ? `Cache ×${c.cn}` : 'Cache', ...kAt(x + 2.2, -2.3), on(c) ? {tag:kPct(M.hit) + ' found', state:'ok', n:c.cn, down:c.down} : {n:c.cn, down:c.down, state:'dead', tag:'Down'})); E.push(['app', 'mem']); }
  N.push(kPart('db', 'sql', 'All links', ...kAt(x + 3.6, c.cache ? .4 : 0), kLoad(M.db))); E.push(['app', 'db']);
  if(c.make){ if(lb){ N.push(kPart('wr', 'app', tight ? 'Make' : 'Make links', ...kAt(x - .6, 2.5), {small:1, low:1, tag:''})); E.push(['lb', 'wr'], ['wr', 'db']); }
    if(c.code==='count'){ N.push(kPart('cnt', 'cache', 'Counter', ...kAt(lb ? 1.9 : x, 2.5), {small:1, low:1, tag:''})); E.push([lb ? 'wr' : 'app', 'cnt']); } }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), A62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', b62 = v=>{ let s = ''; do { s = A62[v % 62] + s; v = Math.floor(v/62); } while(v); return s; };
const PANELS = {
  row:()=> ['One row for each link', kRow('Code', '4c92') + kRow('Goes to', 'example.com/very/lo…') + kRow('Made by', 'Priya') + kRow('Until', 'no end') + kRow('One row weighs', '≈ 500 bytes') + kRow('2.2 billion rows', '≈ 1.1 TB')],
  code:()=> ['How long must a code be?', kBars([4, 5, 6, 7].map(k=> [`${k} characters`, k, k < 6 ? kN(62**k) : k===6 ? '57 billion' : '3.5 trillion', 62**k > USED ? 'good' : 'bad'])) + kRow('Signs to use', '0–9, a–z, A–Z: 62') + kRow('Links in three years', '2.2 billion')],
  grow:(c, M)=> [M.at==='db' ? 'The database, if it stays like this' : 'The server, if it stays like this', kGrow(M.come, M.out)],
  hop:(c, M)=> ['Where the clicks end up', kBars([['Servers', M.come, kN(M.come) + '/s'], ['Cache', on(c) ? M.come : 0, on(c) ? kN(M.come) + '/s' : 'none'], ['Database', M.ask, kN(M.ask) + '/s', M.db >= 1 ? 'bad' : 'good']]) + kRow('It can answer', kN(DB) + '/s')],
  size:c=> ['How many links to remember', kBars([.01, .05, .2, 1].map(s=> [`${kPct(s)} of them`, cover({size:s}), kPct(cover({size:s})) + ' found', '', s===c.size])) + kRow('Popular today', kN(HOT) + ' links') + kRow('A fifth of them', '≈ 20 MB')],
  perm:(c, M)=> ['Two ways to send somebody on', kBars([['302, for now', c.rps, 'all seen', c.perm ? '' : 'good', !c.perm], ['301, for good', c.rps*(1 - AGAIN), kPct(1 - AGAIN) + ' seen', c.perm ? 'bad' : '', !!c.perm]]) + kRow('Clicks counted', kPct(M.come/c.rps), c.perm ? 'bad' : 'good') + kRow('Link may change', c.perm ? 'not for them' : 'any time', c.perm ? 'bad' : 'good') + kRow('Work saved', kPct(1 - M.come/c.rps))],
  pick:(c, M)=> ['A code nobody has', kRow('Taken so far', '2.2 of 57 billion') + kRow('A guess is taken', kPct(USED/ALL), c.code==='rand' ? 'bad' : '') + kRow('Counter says', (2200000042).toLocaleString('en')) + kRow('Written in 62 signs', b62(2200000042), 'good') + kRow('Tries for one link', M.tries.toFixed(2), c.code==='rand' ? 'bad' : 'good') + kRow('Fetched at a time', '1,000 numbers')],
  lost:(c, M)=> ['The database without its helper', kRow('Usually asked', kN(like(c, {down:0}).ask) + '/s') + kRow('Now asked', kN(M.ask) + '/s', M.db >= 1 ? 'bad' : 'good') + kRow('It can answer', kN(DB) + '/s') + kRow('Cache servers left', `${c.cn - c.down} of ${c.cn}`, on(c) ? 'good' : 'bad')],
  sum:(c, M)=> ['The whole design', kRow('Clicks', kN(c.rps) + '/s', 'good') + kRow('Found in memory', kPct(M.hit), 'good') + kRow('Database asked', kN(M.ask) + '/s') + kRow('Codes', 'counted, never twice') + kRow('Half answered in', kMs(M.p50)) + kRow('May break', 'a server, a cache', 'good')],
};
SD_LIVE['url-shortener'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:30, thin, legend:[['up', 'a new link'], ['ask', 'looks a code up']], warm:()=> 90,
  cards:(c, M)=> [{k:'p50', t:'Half sent on in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'hit', t:'Found in memory', v:M.hit, fmt:kPct, tone:!c.cache ? '' : M.hit > .6 ? 'good' : 'bad'}, {k:'ask', t:'Database asked', v:M.ask, fmt:v=> kN(v) + '/s', tone:M.db >= 1 ? 'bad' : M.db > .7 ? 'warm' : 'good'}, {k:'app', t:'Servers busy', v:M.app, fmt:kPct, tone:M.app >= 1 ? 'bad' : M.app > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Clicks', v=> kN(v) + '/s'], ['make', 'New links', v=> v ? MAKE + '/s' : 'none yet'], ['n', 'Redirect servers'], [c=> c.make ? c.code : null, 'A new code is', v=> v==='rand' ? 'guessed' : 'counted'], [c=> c.cache ? c.cn - c.down : 0, 'Cache servers working'], [c=> c.cache ? c.size : null, 'Links remembered', kPct], ['perm', 'The answer', v=> v ? '301, for good' : '302, for now']],
    [['Database asked', M=> M.ask, v=> kN(v) + '/s', true], ['Servers busy', M=> M.app, kPct, true], kP99]),
  operate:{
    start:{rps:4000, make:1}, rps:[200, 60000], rate:'Clicks', counts:[{k:'n', t:'Redirect servers', most:16}, {k:'cn', t:'Cache servers', most:2, down:'down', when:S=> S.cache}], panels:[['hop', 'Where clicks go'], ['size', 'Memory'], ['pick', 'Codes'], ['perm', '301 or 302']],
    segs:[{k:'cache', t:'Cache', o:[[0, 'Off'], [1, 'On']]}, {k:'size', t:'Popular links it holds', when:S=> S.cache, o:[[.01, '1%'], [.05, '5%'], [.2, '20%'], [1, 'All']]}, {k:'code', t:'A new code is', o:[['rand', 'Guessed'], ['count', 'Counted']]}, {k:'perm', t:'The answer is', o:[[0, '302, for now'], [1, '301, for good']]}],
    why(c, M){
      if(M.stuck && M.at==='app') return `**${kN(M.come)}** clicks a second arrive and ${c.n===1 ? 'one server' : c.n + ' servers'} can send on **${kN(c.n*ONE)}**. They hold nothing of their own, so add as many as you need.`;
      if(M.stuck) return `The database is asked **${kN(M.ask)}** times a second and can answer **${kN(DB)}**. ${c.cache && !on(c) ? 'The cache that took most of it is down.' : c.cache ? 'Remember more of the popular links.' : 'Most of those questions are about the same few links. Turn the cache on.'}`;
      if(c.perm) return `Browsers remember a 301, so **${kPct(AGAIN)}** of the clicks never reach you. That is less work, but you cannot count them, and those people keep going to the old place if the link changes.`;
      return `${kN(M.come)} clicks a second arrive. ${c.cache ? `**${kPct(M.hit)}** are found in memory, so the` : 'The'} database is asked **${kN(M.ask)}** times and is ${kPct(M.db)} busy. ${c.code==='rand' ? `One new code in ${Math.round(ALL/USED)} is already taken and must be guessed again.` : 'New codes come from a counter, so none is ever taken.'}`;
    },
    goals:[
      {text:'Send on **20,000** clicks a second with the database under **70%** busy.', test:(c, M)=> c.rps >= 19500 && !M.stuck && M.db < .7 && M.app < .95, win:'Servers for the many clicks, memory for the popular links. The table is hardly asked.'},
      {text:'Break a cache server and **keep going** at 20,000 a second.', test:(c, M)=> c.cache && c.down > 0 && c.rps >= 19500 && !M.stuck, win:'The second one had the same links. Without it, the database would have met every click.'},
      {text:'Make new codes that are **never taken**, and keep **every click** countable.', test:(c, M)=> c.code==='count' && !c.perm && !M.stuck && c.rps >= 19500, win:'A counter cannot give a number twice, and a 302 brings people back to you every time.'}],
  },
};
}
