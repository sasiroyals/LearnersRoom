/* 14-load-balancing.js: the live chapter "Load balancing". Every request is given to one server by the rule that is
   set; each server has its own four workers and its own line, so a bad pick is a real wait. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kBusyOut, kCards, kDiff, kDots, kFail, kFailCard, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{   /* its own names */
const RTT = 40, WORKERS = 4, QUICK = 20, UPLOAD = 400, UP_SHARE = .05, LOGIN = 1;
const RULES = [['rand', 'At random'], ['rr', 'In turn'], ['two', 'Better of two'], ['least', 'Least busy']], RULE = Object.fromEntries(RULES);
/* rps traffic, n servers, down of them broken, seen: the balancer knows it, pol the rule, up: some requests are photo
   uploads, login where a login is kept (mem: in one server), drain: one server is being updated */
const base = {rps:60, n:1, down:0, seen:1, pol:'rr', up:0, login:'', drain:0};
const each = c=> c.up ? (1 - UP_SHARE)*QUICK + UP_SHARE*UPLOAD : QUICK;
const inUse = c=> Math.max(0, c.n - c.down - (c.drain ? 1 : 0)), dead = (c, i)=> i >= c.n - c.down;

function run(c, n, seed, keep = true){
  const S = [], lb = c.n > 1; let turn = -1, store;
  return kPlay({n, rate:c.rps, seed, keep,
    setup(s){ for(let i = 0; i < c.n; i++) S.push(s.st('s' + i, WORKERS)); store = s.st('login', 64); },
    *make(r, s){
      const big = c.up && s.R() < UP_SHARE, ms = s.exp(big ? UPLOAD : QUICK), cls = big ? 'up' : 'req';
      if(!lb){ yield ['go', 'u', 's0', RTT/2, cls]; if(dead(c, 0)){ r.bad = 1; yield ['back', 'u', 's0', RTT/2, 'fail']; return; } yield ['in', S[0], ms, 'u', cls]; yield ['back', 'u', 's0', RTT/2]; return; }
      yield ['go', 'u', 'lb', RTT/2, cls];
      const list = S.filter((_, i)=> !(c.seen && dead(c, i)) && !(c.drain && i===0 && s.t > 1100)), open = x=> x.busy + x.q.length;
      if(!list.length){ r.bad = 1; yield ['back', 'u', 'lb', RTT/2, 'fail']; return; }
      let x; const any = ()=> list[Math.floor(s.R()*list.length)];
      if(c.pol==='rr') x = list[++turn % list.length];
      else if(c.pol==='rand') x = any();
      else if(c.pol==='two'){ const a = any(), b = any(); x = open(b) < open(a) ? b : a; }
      else { const o = Math.floor(s.R()*list.length); x = list[o]; for(let j = 1; j < list.length; j++){ const y = list[(o + j) % list.length]; if(open(y) < open(x)) x = y; } }
      const i = S.indexOf(x); r.srv = i;
      if(dead(c, i)){ r.bad = 1; yield ['go', 'lb', x.id, 3, cls]; yield ['back', 'lb', x.id, 2.4, 'fail']; yield ['back', 'u', 'lb', RTT/2 - 2.4, 'fail']; return; }
      /* a login kept in one server's memory is known to that server only */
      const lost = c.login==='mem' && Math.floor(s.R()*c.n)!==i;
      if(lost){ r.bad = 1; yield ['in', x, 1, 'lb', cls]; yield ['back', 'lb', x.id, 2.4, 'fail']; yield ['back', 'u', 'lb', RTT/2 - 2.4, 'fail']; return; }
      if(c.login==='store'){ yield ['go', x.id, 'login', LOGIN/2, 'ask']; yield ['in', store, .1, null]; yield ['back', x.id, 'login', LOGIN/2, 'res']; }
      yield ['in', x, ms, 'lb', cls]; yield ['back', 'lb', x.id, 2.4]; yield ['back', 'u', 'lb', RTT/2 - 2.4];
    }});
}
const solve = kKeep(c=>{
  const up = inUse(c), cap = up*WORKERS*1000/each(c), blind = c.down && !c.seen, busy = cap ? c.rps/cap : Infinity;
  if(busy >= 1 && !blind) return {stuck:true, busy, cap, out:cap, bad:cap ? 0 : 1, at:'app', share:[]};
  const q = run(c, 24000, 7, false), M = kStats(q, c.rps), share = new Array(c.n).fill(0); q.forEach(r=>{ if(r.srv!=null) share[r.srv]++; });
  return Object.assign(M, {stuck:false, cap, busy:blind ? c.rps*(1 - M.bad)/cap : busy, share:share.map(v=> v/q.length)});
});
function scene(c, tight){
  const u = kPart('u', 'client', tight ? 'Hikers' : 'Hikers on the trail', 0, 0); if(c.off) return {nodes:[u], edges:[]};
  const M = solve(c), N = [u], E = [];
  if(c.n===1){ N.push(kPart('s0', 'app', 'App server', 3.6, 0, Object.assign({pips:1}, c.down ? {n:1, down:1, state:'dead', tag:'Down'} : kLoad(M.busy)))); return {nodes:N, edges:[['u', 's0']]}; }
  N.push(kPart('lb', 'lb', tight ? 'LB' : 'Load balancer', 2.9, 0)); E.push(['u', 'lb']);
  const two = c.n > 4;   /* more than four stand in two rows */
  for(let i = 0; i < c.n; i++){ const cols = two ? Math.ceil(c.n/2) : c.n, r = two && i >= cols ? 1 : 0, k = r ? i - cols : i, m = r ? c.n - cols : cols, y = (k - (m - 1)/2)*2.3;
    const o = dead(c, i) ? {n:1, down:1, state:'dead', tag:c.seen ? 'Taken out' : 'Down'} : c.drain && i===0 ? {state:'warm', tag:'Finishing', pips:1} : Object.assign({pips:1}, kLoad(M.busy), c.n > 3 && M.busy < 1 ? {tag:''} : {});   /* many equal servers: the number on top says how busy they are */
    N.push(kPart('s' + i, 'app', 'App ' + (i + 1), 5.9 + r*3.1 + y*.3, y + (r && m===cols ? 1.15 : 0), o)); E.push(['lb', 's' + i]); }
  if(c.login==='store'){ N.push(kPart('login', 'cache', tight ? 'Logins' : 'Shared logins', two ? 12 : 9, 0)); for(let i = 0; i < c.n; i++) if(!dead(c, i)) E.push(['s' + i, 'login']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  grow:(c, M)=> ['If it stays like this', kGrow(c.rps, M.cap)],
  share:(c, M)=> ['Who got the requests', kBars(M.share.length ? M.share.map((v, i)=> ['App ' + (i + 1), v, kPct(v), dead(c, i) ? 'bad' : '']) : [['Everyone', 1, '100%']])],
  rules:c=> ['Average wait for a worker, by rule', kBars(RULES.map(([k, t])=>{ const M = solve(Object.assign({}, c, {pol:k})); return [t, M.stuck ? Infinity : M.wait, M.stuck ? 'no limit' : kMs(M.wait), '', k===c.pol]; }))],
  spare:(c, M)=> ['Room for one to break', kRow('Servers working', inUse(c)) + kRow('They can answer', kN(M.cap) + '/s', M.stuck ? 'bad' : 'good') + kRow('Arriving', kN(c.rps) + '/s') + kRow('With one fewer', (x=> x < c.rps ? 'not enough' : 'still enough')((inUse(c) - 1)*WORKERS*1000/each(c)), (inUse(c) - 1)*WORKERS*1000/each(c) < c.rps ? 'bad' : 'good')],
  login:(c, M)=> ['Who knows this hiker?', kRow('Servers working', inUse(c)) + kRow('That know the login', c.login==='store' ? 'all of them' : '1', c.login==='store' ? 'good' : 'bad') + kRow('Asked to log in again', kPct(M.bad), M.bad > .001 ? 'bad' : 'good')],
  drain:(c, M)=> ['Updating App 1', kRow('New requests for it', 'none') + kRow('Its open requests', 'finish first', 'good') + kRow('The others are', kPct(M.busy) + ' busy') + kRow('Requests lost', kPct(M.bad), 'good')],
  sum:(c, M)=> ['The whole design', kRow('Serving', kN(c.rps) + '/s', 'good') + kRow('Rule', RULE[c.pol]) + kRow('99% answered in', kMs(M.p99)) + kRow('One can break', (inUse(c) - 1)*WORKERS*1000/each(c) > c.rps ? 'yes' : 'no', 'good')],
};
SD_LIVE['load-balancing'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:40, legend:[['up', 'photo upload'], ['fail', 'failed']], warm:()=> 940,
  cards:(c, M)=> kCards(M, [kFailCard(M.bad), kBusyCard(M.busy)]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Traffic', v=> kN(v) + '/s'], [inUse, 'Servers working'], ['pol', 'Rule', v=> RULE[v]], ['up', 'Photo uploads', v=> v ? '1 in 20' : 'none'], ['login', 'Logins kept', v=> v==='mem' ? 'in one server' : v ? 'shared' : 'not needed']], [kBusyOut, kP99, kFail]),
  operate:{
    start:{rps:150, n:2, pol:'rr', up:1, login:'store'}, rps:[20, 900], counts:[{k:'n', t:'App servers', most:8, down:'down', unit:'server'}],
    segs:[{k:'pol', t:'Rule', when:S=> S.n > 1, o:RULES}, {k:'up', t:'Photo uploads', o:[[0, 'None'], [1, '1 in 20']]},
      {k:'seen', t:'Health checks', when:S=> S.down > 0 && S.n > 1, o:[[1, 'On'], [0, 'Off']]}, {k:'login', t:'Logins are kept', when:S=> S.n > 1, o:[['store', 'In a shared store'], ['mem', 'In one server']]}],
    panels:[['rules', 'Rules'], ['share', 'Who got what'], ['spare', 'Spare room']],
    why(c, M){
      const up = inUse(c);
      if(!up) return 'No server is left. The balancer has nobody to give requests to. Bring one back.';
      if(c.down && !c.seen && c.n > 1) return `Without health checks the balancer still sends requests to the broken server, and **${kPct(M.bad)}** fail. ${c.pol==='least' ? 'It fails so fast that it always looks like the least busy one, so it gets even more.' : 'It gets its usual turn.'}`;
      if(c.login==='mem' && c.n > 1) return `A login lives in one server, and there are ${up}. So **${kPct(M.bad)}** of requests land on a server that has never seen the hiker.`;
      if(M.stuck) return `${up} server${up > 1 ? 's' : ''} can answer **${kN(M.cap)}** a second and **${kN(c.rps)}** arrive. No rule can fix that. Add a server.`;
      if(c.up && (c.pol==='rr' || c.pol==='rand') && c.n > 1) return `The rule cannot see that one server is stuck with photo uploads, so quick requests wait behind them. The slowest 1% take **${kMs(M.p99)}**. Compare the rules in the picture.`;
      return `The servers are ${kPct(M.busy)} busy and share the work well. The slowest 1% take **${kMs(M.p99)}**${c.up ? ', and those are mostly the uploads themselves' : ''}.`;
    },
    goals:[
      {text:'Overload the two servers, then **add servers** until they are under **70%** busy at **300** a second or more.', test:(c, M)=> c.rps >= 300 && !M.stuck && M.busy < .7 && c.up===1, win:'Servers behind one address: hikers never see that there are more of them.'},
      {text:'With uploads on, make **no request wait for a worker** more than 3 ms on average. Try the rules.', test:(c, M)=> c.up===1 && c.rps >= 300 && !M.stuck && M.bad < .001 && M.wait < 3, win:'A rule that looks at who is busy avoids the server stuck with uploads.'},
      {text:'**Kill a server** and turn the **health checks off**.', test:(c, M)=> c.down > 0 && !c.seen && M.bad > .1, win:'A dead server fails fast, so to the balancer it looks free.'},
      {text:'Keep the server dead and get back to **0% failed** at under **80%** busy.', test:(c, M)=> c.down > 0 && !M.stuck && M.bad < .001 && M.busy < .8 && c.rps >= 300, win:'Health checks find the dead one. Spare servers carry its share.'}],
  },
};
}
