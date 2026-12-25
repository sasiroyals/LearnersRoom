/* 14-distributed-locks.js: the live chapter "Distributed locks". Three servers change the same numbers: read, think, write. The sim
   keeps the version each one has read, so a change that is written over is counted as lost. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const READ = 5, THINK = 60, SAVE = 5, HOP = 2, HOLD = READ + THINK + SAVE + 4*HOP, DIES = 1/400, STOPS = 1/50, STOP = 3000, SERVERS = 3;
/* lock: take a lock first; ttl: it opens by itself after so many ms (0: never); die: a server dies now and then while it has the
   lock; stop: a server stands still now and then and does not notice; token: the storage refuses an older number; keys: how many
   products, each with its own lock */
const base = {rps:4, lock:0, ttl:0, die:0, stop:0, token:0, keys:1};
function run(c, n, seed, keep = true){
  const L = {}; let num = 0;
  return kPlay({n, rate:c.rps, seed, keep, look:30, setup(){},
    *make(r, s){
      const me = 'a' + Math.floor(s.R()*SERVERS), k = Math.floor(s.R()*c.keys), P = L[k] || (L[k] = {S:s.st('lock', 1), ver:0, top:0, hold:0});
      yield ['go', 'u', me, 10];
      for(let go = 0; go < 12; go++){
        let mine = 0; const ticket = ()=>{ mine = ++num; P.hold = mine; };
        if(c.lock){ yield ['go', me, 'lock', HOP, 'ask']; yield ['take', P.S, me]; ticket(); if(c.ttl){ const m = mine; s.at(s.t + c.ttl, ()=>{ if(P.hold===m){ P.hold = 0; s.free(P.S); } }); } yield ['back', me, 'lock', HOP, 'res']; }
        yield ['go', me, 'db', HOP, 'ask']; if(c.token) P.top = Math.max(P.top, mine); const v = P.ver; yield READ; yield ['back', me, 'db', HOP, 'res'];
        const dies = c.die && (s.R() < DIES || !c.ttl && r.i===3), stands = c.stop && s.R() < STOPS; yield THINK;
        if(dies){ r.bad = 1; r.dead = 1; yield ['back', 'u', me, 10, 'fail']; return; }
        if(stands){ r.stood = 1; yield s.exp(STOP); }
        yield ['go', me, 'db', HOP, 'up']; yield SAVE; const no = c.token && mine < P.top;
        if(no){ r.no = 1; yield ['back', me, 'db', HOP, 'fail']; }
        else { if(P.ver!==v) r.lost = 1; P.ver++; yield ['back', me, 'db', HOP, r.lost ? 'fail' : 'res']; }
        if(c.lock && P.hold===mine){ P.hold = 0; s.free(P.S); }
        if(!no) break;
      }
      yield ['back', 'u', me, 10, r.lost ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{
  const each = c.rps/c.keys, slow = c.stop ? STOPS*(c.ttl ? Math.min(c.ttl, STOP) : STOP) : 0, busy = c.lock ? each*(HOLD + slow)/1000 : 0, cap = c.keys*1000/(HOLD + slow);
  if(c.lock && busy >= 1) return {stuck:true, busy, cap, out:cap, lost:0, no:0, bad:0};
  const q = run(c, 9000, 7, false).filter(r=> !r.bg), ok = q.filter(r=> isFinite(r.t3) && !r.dead), jam = q.filter(r=> !isFinite(r.t3)).length/q.length;
  return Object.assign(kStats(q, c.rps), {busy, cap, jam, lost:ok.length ? ok.filter(r=> r.lost).length/ok.length : 0, no:q.filter(r=> r.no).length/q.length});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Orders', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), jam = M.jam > .5;
  for(let i = 0; i < SERVERS; i++){ N.push(kPart('a' + i, 'app', (tight ? 'S' : 'Server ') + (i + 1), ...kAt(3 + (i===1 ? .5 : 0), -.7 + (i - 1)*2.6), {small:1})); E.push(['u', 'a' + i]); }
  N.push(kPart('db', 'sql', 'Stock', ...kAt(7, 1), Object.assign({low:1}, c.token ? {tag:tight ? '' : 'Checks numbers'} : {}))); for(let i = 0; i < SERVERS; i++) E.push(['a' + i, 'db']);
  if(c.lock){ N.push(kPart('lock', 'guard', c.keys > 1 ? `${c.keys} locks` : 'Lock', ...kAt(6.4, -3), jam ? {state:'over', tag:'Never opened'} : M.stuck ? {state:'over', tag:'Overloaded'} : {tag:c.ttl ? tight ? '' : 'Opens after ' + kMs(c.ttl) : ''})); for(let i = 0; i < SERVERS; i++) E.push(['a' + i, 'lock']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pc = v=> v > 0 && v < .1 ? (v*100).toFixed(v < .001 ? 2 : 1) + '%' : kPct(v);
const PANELS = {
  over:(c, M)=> ['Two at the same time', kRow('Server 1 reads', '10 lamps') + kRow('Server 2 reads', '10 lamps') + kRow('Server 1 writes', '9') + kRow('Server 2 writes', '9', 'bad') + kRow('It should be', '8') + kRow('Written over', pc(M.lost), M.lost ? 'bad' : 'good')],
  lock:(c, M)=> ['One after the other', kRow('A change takes', kMs(HOLD)) + kRow('Written over', pc(M.lost), M.lost > .0001 ? 'bad' : 'good') + kRow('Changes that fail', pc(M.bad || 0), M.bad > .01 ? 'bad' : 'good') + kRow('A dead holder', c.ttl ? `loses it after ${kMs(c.ttl)}` : 'keeps it for ever', c.ttl ? 'good' : c.die ? 'bad' : '') + kRow('Slowest 1% over', isFinite(M.p99) ? kMs(M.p99) : '–')],
  late:(c, M)=> ['It slept with the lock', kRow('Server 1 has', 'lock number 33') + kRow('It stands still', 'about 3 s') + kRow(`After ${kMs(c.ttl || 1000)}`, 'server 2 has 34') + kRow('Server 1 wakes up', 'and writes', c.token ? '' : 'bad') + kRow('The storage says', c.token ? '33 is too old' : 'fine', c.token ? 'good' : 'bad') + kRow('Written over', pc(M.lost), M.lost ? 'bad' : 'good')],
  ttl:(c)=> ['When does it open by itself?', kBars([300, 1000, 10000].map(v=>{ const X = like(c, {lock:1, ttl:v, token:0, stop:1, die:1}); return [kMs(v), X.stuck ? 0 : X.lost, X.stuck ? 'overload' : pc(X.lost) + ' lost', X.lost > .001 ? 'bad' : 'good', v===c.ttl]; })) + [300, 1000, 10000].map(v=>{ const X = like(c, {lock:1, ttl:v, token:0, stop:1, die:1}); return kRow(`${kMs(v)}: slowest 1%`, X.stuck ? 'no limit' : kMs(X.p99)); }).join('')],
  many:(c, M)=> ['One lock, or many?', kBars([[1, 'One for all'], [50, 'One for each product']].map(([k, t])=>{ const X = like(c, {keys:k}); return [t, X.cap, kN(X.cap) + '/s', X.stuck ? 'bad' : 'good', c.keys===k]; })) + kRow('Changes', kN(c.rps) + '/s', M.stuck ? 'bad' : '') + kRow('Lock in use', kPct(M.busy), M.busy >= 1 ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('Each product', 'its own lock') + kRow('Dead holder', `opens after ${kMs(c.ttl)}`) + kRow('Late holder', 'refused by number') + kRow('Written over', pc(M.lost), 'good') + kRow('Could do', kN(M.cap) + '/s', 'good')],
};
SD_LIVE['distributed-locks'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'lock, or reads'], ['up', 'writes'], ['fail', 'written over, or refused']], slow:c=> c.keys > 1 ? 4 : 2,
  cards:(c, M)=> [{k:'lost', t:'Written over', v:M.stuck ? 0 : M.lost, fmt:pc, tone:M.lost > .0001 ? 'bad' : 'good'}, Object.assign(kFailCard(M.bad), {fmt:pc, tone:M.bad > .01 ? 'bad' : 'good'}), {k:'p99', t:'Slowest 1% over', v:M.stuck || M.jam > .5 ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : 'for ever', tone:M.stuck || M.jam > .5 ? 'bad' : ''}, {k:'busy', t:'Lock in use', v:M.busy, fmt:kPct, tone:M.busy >= .9 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Changes', v=> kN(v) + '/s'], ['lock', 'A lock', v=> v ? 'is taken first' : 'nobody has one'], [c=> c.lock ? c.ttl : null, 'It opens by itself', v=> v ? 'after ' + kMs(v) : 'never'], ['die', 'Servers', v=> v ? 'die now and then' : 'never die'], ['stop', 'Servers', v=> v ? 'stand still now and then' : 'never stand still'], ['token', 'The storage', v=> v ? 'refuses older numbers' : 'takes everything'], ['keys', 'Locks']], [['Written over', M=> M.stuck ? null : M.lost, pc, true], kFail, ['Slowest 1%', M=> M.stuck || M.jam > .5 ? Infinity : M.p99, v=> v===Infinity ? 'no limit' : kMs(v), true]]),
  operate:{
    start:{die:1, stop:1}, rps:[1, 40], rate:'Changes', panels:[['lock', 'The lock'], ['late', 'A late writer'], ['ttl', 'How long'], ['many', 'How many']],
    segs:[{k:'lock', t:'Before a change', o:[[0, 'Just do it'], [1, 'Take the lock']]}, {k:'ttl', t:'The lock opens by itself', when:S=> S.lock, o:[[0, 'Never'], [1000, 'After 1 s'], [10000, 'After 10 s']]}, {k:'token', t:'Older numbers', when:S=> S.lock, o:[[0, 'May write'], [1, 'Are refused']]}, {k:'keys', t:'Locks', when:S=> S.lock, o:[[1, 'One for all'], [50, 'One each']]}, {k:'die', t:'Servers die', o:[[0, 'Never'], [1, 'Now and then']]}, {k:'stop', t:'Servers stand still', o:[[0, 'Never'], [1, 'Now and then']]}],
    fix(c){ if(!c.lock){ c.token = 0; c.keys = 1; } return c; },
    why(c, M){
      if(M.stuck) return `Every change waits for the same lock, and it can be used **${kN(M.cap)}** times a second. ${kN(c.rps)} want it.`;
      if(M.jam > .5) return 'A server died and never gave the lock back. Everybody else **waits for ever**.';
      if(!c.lock) return `Two servers read the same number, and the second writes over the first. **${pc(M.lost)}** of the changes are lost.`;
      if(M.lost > .0001) return `A server stood still for longer than ${kMs(c.ttl)}. The lock went to somebody else, then the first one woke up and wrote. **${pc(M.lost)}** are lost, though everybody had a lock.`;
      return c.token ? `Each lock comes with a higher number. The storage has seen a newer one, so it **refuses** a late writer, and that server tries again.` : 'One after the other. Nothing is written over.';
    },
    goals:[
      {text:'Servers die. Keep the shop **running**, with a lock.', test:(c, M)=> c.lock===1 && c.die===1 && !M.stuck && M.bad < .01, win:'A lock on time opens again by itself.'},
      {text:'Servers die **and** stand still. Write over **nothing**.', test:(c, M)=> c.lock===1 && c.die===1 && c.stop===1 && !M.stuck && M.bad < .01 && M.lost===0, win:'The lock is a hint. The number is the rule.'},
      {text:'Do that at **30** changes a second.', test:(c, M)=> c.rps >= 30 && c.die===1 && c.stop===1 && !M.stuck && M.bad < .01 && M.lost===0, win:'Who wants different things need not wait for each other.'}],
  },
};
}
