/* 14-connection-pooling.js: the live chapter "Connection pooling". A query needs an open connection. Opening one costs
   the user a wait and the database real work; a pool keeps some open; the database allows a fixed number in all. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kCards, kDiff, kDots, kFail, kFailCard, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kSpots, kStats } from './13u-live-kit.js';
{
const RTT = 40, CORES = 8, QUERY = 5, LOGIN = 4, SHAKE = 26, MAX = 100, REAL = 16;
/* n app servers, pool: connections each keeps open (0: one is opened for every request), mid: poolers in between, middown */
const base = {rps:50, n:1, pool:0, mid:0, middown:0};
const opened = c=> c.mid ? REAL : c.n*c.pool, given = (c, i)=> c.mid ? c.pool : Math.max(0, Math.min(c.pool, MAX - i*c.pool)), refused = c=> c.pool && !c.mid ? Array.from({length:c.n}, (_, i)=> given(c, i)).filter(v=> !v).length/c.n : 0;
const many = c=> c.n > 4, id = (c, i)=> 's' + (many(c) ? 0 : i), hold = c=> QUERY + 1 + (c.mid ? .6 : 0);
function run(c, n, seed, keep = true){
  let P, db, mid;
  return kPlay({n, rate:c.rps, seed, keep, look:3,
    setup(s){ P = Array.from({length:c.n}, (_, i)=> s.st(id(c, i), given(c, i))); db = s.st('db', CORES); mid = s.st('mid', REAL); },
    *make(r, s){ const i = Math.floor(s.R()*c.n), me = id(c, i), home = function*(cls){ yield ['back', 'u', me, RTT/2, cls]; };
      yield ['go', 'u', me, RTT/2];
      if(c.pool){
        if(!P[i].c){ r.bad = 1; yield ['go', me, 'db', .5]; yield ['back', me, 'db', .5, 'fail']; yield* home('fail'); return; }
        yield ['take', P[i], 'u'];
        if(c.mid){ yield ['go', me, 'mid', .3, 'ask']; if(c.middown >= c.mid){ r.bad = 1; yield ['back', me, 'mid', .3, 'fail']; s.free(P[i]); yield* home('fail'); return; }
          yield ['take', mid, me]; yield ['go', 'mid', 'db', .5, 'ask']; yield ['in', db, s.exp(QUERY), 'mid', 'ask']; yield ['back', 'mid', 'db', .5]; s.free(mid); yield ['back', me, 'mid', .3]; }
        else { yield ['go', me, 'db', .5, 'ask']; yield ['in', db, s.exp(QUERY), me, 'ask']; yield ['back', me, 'db', .5]; }
        s.free(P[i]);
      } else {
        /* hello, encryption and login, there and back, and a new process on the database, before the first query */
        yield ['go', me, 'db', SHAKE/2, 'up']; yield ['in', db, LOGIN, me, 'up']; yield ['back', me, 'db', SHAKE/2, 'up']; yield ['go', me, 'db', .5, 'ask']; yield ['in', db, s.exp(QUERY), me, 'ask']; yield ['back', me, 'db', .5];
      }
      yield* home(); }});
}
const solve = kKeep(c=>{
  const each = c.pool ? QUERY : QUERY + LOGIN, dbCap = CORES*1000/each, ok = 1 - refused(c), dead = c.mid && c.middown >= c.mid;
  /* the pool with the least room decides: every server gets an equal share of the requests */
  const slots = c.pool ? Math.min(...Array.from({length:c.n}, (_, i)=> given(c, i)).filter(Boolean)) : 0, poolCap = c.pool ? slots*c.n*1000/hold(c) : Infinity, midCap = c.mid ? REAL*1000/(QUERY + 1) : Infinity;
  const o = {dbCap, busy:dead ? 0 : c.rps*ok/dbCap, poolBusy:c.pool ? c.rps/poolCap : 0, open:c.pool ? opened(c) : c.rps*(SHAKE + each + 1)/1000, inUse:c.rps*(c.pool ? QUERY + 1 : SHAKE + each + 1)/1000, refused:refused(c), each};
  const cap = Math.min(dbCap/Math.max(ok, 1e-9), poolCap, midCap);
  if(c.rps >= cap && !dead) return Object.assign(o, {stuck:true, cap, out:cap, at:cap===poolCap ? 'pool' : 'db', bad:refused(c)});
  return Object.assign(kStats(run(c, 20000, 7, false), c.rps), o, {cap});
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Cooks' : 'Home cooks', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E};
  const M = solve(c), last = c.mid ? 'mid' : 'db', words = c.pool ? `${c.pool} open` : 'opens one each time', over = M.stuck && M.at==='pool';
  if(many(c)){ N.push(kPart('s0', 'app', `${tight ? 'Apps' : 'App servers'} ×${c.n}`, 3.7, 0, {n:Math.min(6, c.n), tag:c.pool + ' open each', state:M.refused ? 'hot' : over ? 'over' : 'ok'})); E.push(['u', 's0'], ['s0', last]); }
  else kSpots(c.n).forEach(([dx, y], i)=>{ const none = c.pool && !given(c, i); N.push(kPart('s' + i, 'app', c.n===1 ? 'App server' : 'App ' + (i + 1), 3.7 + dx, y, {tag:none ? 'Refused' : words, state:none || over ? 'over' : 'ok'})); E.push(['u', 's' + i], ['s' + i, last]); });
  if(c.mid){ N.push(kPart('mid', 'gateway', c.mid > 1 ? tight ? 'Poolers' : `Pooler ×${c.mid}` : 'Pooler', 6.6, 0, {n:c.mid, down:c.middown, state:c.middown >= c.mid ? 'dead' : 'ok', tag:c.middown >= c.mid ? 'Down' : REAL + ' real ones'})); E.push(['mid', 'db']); }
  N.push(kPart('db', 'sql', 'Database', c.mid ? 9.4 : 7.4, 0, kLoad(M.busy))); return {nodes:N, edges:E};
}
const PANELS = {
  cost:(c, M)=> ['What one request costs', kRow('Open a connection', c.pool ? 'already open' : SHAKE + LOGIN + ' ms', c.pool ? 'good' : 'bad') + kRow('The query itself', QUERY + ' ms') + kRow('Database work', M.each + ' ms', c.pool ? 'good' : 'bad') + kRow('So it can answer', kN(M.dbCap) + '/s')],
  little:(c, M)=> ['How many are really in use?', `<p class="st-sum"><b>${kN(c.rps)}</b> a second × <b>${(QUERY + 1)/1000} s</b> each</p>` + kRow('In use, on average', M.inUse.toFixed(1), 'good') + kRow('Kept open', M.open)],
  sizes:c=> ['Slowest 1% by pool size', kBars([4, 6, 10, 20, 50].map(k=>{ const M = solve(Object.assign({}, c, {pool:k})); return [k + ' open', M.stuck ? Infinity : M.p99, M.stuck ? 'no limit' : kMs(M.p99), M.stuck ? 'bad' : '', k===c.pool]; }))],
  wall:(c, M)=> ['The database counts too', kRow('App servers', c.n) + kRow(c.mid ? 'Asked of the pooler' : 'Connections wanted', `${c.n} × ${c.pool} = ${c.n*c.pool}`, !c.mid && c.n*c.pool > MAX ? 'bad' : '') + kRow('Open at the database', Math.min(MAX, M.open), 'good') + kRow('It allows', MAX)],
  sum:(c, M)=> ['The whole design', kRow('Serving', kN(c.rps) + '/s', 'good') + kRow('App servers', c.n) + kRow('Connections at the database', `${M.open} of ${MAX}`) + kRow('Database busy', kPct(M.busy))],
};
SD_LIVE['connection-pooling'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:40, legend:[['up', 'opening a connection'], ['fail', 'refused']], warm:()=> 500,
  cards:(c, M)=> kCards(M, [{k:'open', t:'Connections open', v:Math.min(MAX, M.open), fmt:v=> `${Math.round(v)} of ${MAX}`, tone:!c.mid && c.pool*c.n > MAX ? 'bad' : ''}, M.bad ? kFailCard(M.bad) : kBusyCard(M.busy, 'Database busy')]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Traffic', v=> kN(v) + '/s'], ['n', 'App servers'], ['pool', 'Kept open by each', v=> v || 'none'], [c=> c.mid ? c.mid - c.middown : 0, 'Poolers working']], [['Database busy', M=> M.busy, kPct, true], ['Half answered in', M=> M.stuck ? Infinity : M.p50, v=> v===Infinity ? 'no limit' : kMs(v), true], kP99, kFail]),
  operate:{
    start:{rps:700, n:1, pool:0}, rps:[20, 3000], counts:[{k:'n', t:'App servers', most:16}, {k:'mid', t:'Poolers', unit:'pooler', least:0, most:2, down:'middown', when:S=> S.pool > 0}],
    segs:[{k:'pool', t:'Connections each server keeps open', o:[[0, 'None'], [2, '2'], [4, '4'], [10, '10'], [20, '20'], [50, '50']]}], panels:[['cost', 'Cost'], ['little', 'In use'], ['wall', 'The limit']],
    why(c, M){
      if(c.mid && c.middown >= c.mid) return 'Every query goes through the pooler, and it is down. The database is fine and nobody can reach it. Run two.';
      if(M.refused) return `${c.n} servers × ${c.pool} connections = **${c.n*c.pool}**, and the database allows ${MAX}. The last ones are refused, so **${kPct(M.bad)}** of requests fail. Keep fewer open, or put a pooler in between.`;
      if(M.stuck && M.at==='pool') return `${c.pool*c.n} connections, each busy for ${hold(c).toFixed(1)} ms a query, can carry **${kN(M.cap)}** queries a second. The database is only ${kPct(Math.min(1, M.cap/M.dbCap))} busy, but requests cannot get to it.`;
      if(M.stuck) return `The database can do **${kN(M.dbCap)}** a second${c.pool ? '' : `, because ${LOGIN} of every ${LOGIN + QUERY} ms go into logging in, not into queries`}. ${kN(c.rps)} arrive.`;
      if(!c.pool) return `Every request opens its own connection: hello, encryption, login. That is **${SHAKE + LOGIN} ms** before a query of ${QUERY} ms, and the database does ${LOGIN} ms of extra work each time.`;
      return `Connections are already open, so a request borrows one and gives it back. On average only **${M.inUse.toFixed(1)}** are in use, out of ${M.open} open. The database is ${kPct(M.busy)} busy with queries, not logins.`;
    },
    goals:[
      {text:'Serve **1,200** a second from **one** server with the slowest 1% under **100 ms**.', test:(c, M)=> c.n===1 && c.rps >= 1200 && !M.stuck && M.p99 < 100, win:'The database does queries now, not logins.'},
      {text:'Grow to **8 servers** or more and make the database **refuse** some of them.', test:(c, M)=> c.n >= 8 && M.refused > 0, win:'Every new app server brings its whole pool. The database has one limit for all of them.'},
      {text:'Keep those servers with **10 or more** connections each, and lose **nothing**.', test:(c, M)=> c.n >= 8 && c.pool >= 10 && c.n*c.pool > MAX && !M.stuck && M.bad < .001, win:'The pooler lends a few real connections to very many borrowed ones.'}],
  },
};
}
