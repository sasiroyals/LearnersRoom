/* 14-scaling.js: the live chapter "Scaling". One machine can grow (more workers, a higher price) up to the biggest one
   sold; a fleet grows by count, but only once no server keeps something the others need. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kBusyOut, kCards, kDiff, kDots, kFail, kFailCard, kFleet, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{   /* its own names */
const MS = 20, W = 4, PRICE = {1:70, 2:140, 4:280, 8:700}, NAME = {1:'Small', 2:'Medium', 4:'Large', 8:'Biggest'};
const base = {rps:80, size:1, n:1, down:0, keep:''};
const fleet = c=> kFleet(c, {w:W*c.size, ms:MS, max:5, user:'Classrooms', tightUser:'Classes'}), cost = c=> c.n*PRICE[c.size];
function run(c, n, seed, keep = true){
  const F = fleet(c); let store;
  return kPlay({n, rate:c.rps, seed, keep, setup(s){ F.setup(s); store = s.st('mem', 64); },
    *make(r, s){ yield* F.via(r, s, function*(x, from){
      /* answers kept in one server's memory: the next request finds them only on that server */
      if(c.keep==='mem' && c.n > 1 && Math.floor(s.R()*F.up)!==r.srv){ r.bad = 1; yield ['in', x, 1, from]; return; }
      if(c.keep==='store'){ yield ['go', x.id, 'mem', .5, 'ask']; yield ['in', store, .1, null]; yield ['back', x.id, 'mem', .5]; }
      yield ['in', x, s.exp(MS), from];
    }); }});
}
const solve = kKeep(c=>{
  const F = fleet(c), busy = F.cap ? c.rps/F.cap : Infinity, o = {cap:F.cap, busy, cost:cost(c), up:F.up};
  if(!F.up) return Object.assign(o, {p50:NaN, p99:NaN, bad:1, busy:0, out:0});
  if(busy >= 1) return Object.assign(o, {stuck:true, out:F.cap, bad:0});
  return Object.assign(kStats(run(c, 20000, 7, false), c.rps), o);
});
function scene(c, tight){
  const F = fleet(c), M = c.off ? {} : solve(c), [N, E, ids, x] = F.parts(tight, kLoad(M.busy), {one:NAME[c.size] + ' server'}); if(c.off) return {nodes:N, edges:E};
  if(c.n===1) N[N.length - 1].zoom = {1:.8, 2:.94, 4:1.08, 8:1.24}[c.size];
  if(c.keep==='store'){ N.push(kPart('mem', 'cache', tight ? 'Answers' : 'Shared answers', x, 0)); ids.forEach((id, i)=>{ if(F.many || i < F.up) E.push([id, 'mem']); }); }
  return {nodes:N, edges:E};
}
const PANELS = {
  grow:(c, M)=> ['If it stays like this', kGrow(c.rps, M.cap)],
  sizes:(c, M)=> ['One machine: work and price', [1, 2, 4, 8].map(k=> kRow(`${NAME[k]}`, `${kN(W*k*1000/MS)}/s · $${PRICE[k]}`, c.n===1 && k===c.size ? 'me' : '')).join('') + kRow('Arriving', kN(c.rps) + '/s', M.stuck ? 'bad' : 'good')],
  one:(c, M)=> ['How many can break?', kRow('Servers', c.n) + kRow('Still working', M.up, M.up ? 'good' : 'bad') + kRow('Requests lost', kPct(M.bad), M.bad ? 'bad' : 'good') + (M.up ? kRow('Busy', kPct(M.busy)) : '')],
  ways:(c, M)=>{ const k = c.size, need = Math.ceil(c.rps/(W*k*1000/MS)/.7); return ['Two ways to serve ' + kN(c.rps) + '/s', kRow('One machine', c.rps > W*8*1000/MS ? 'none is big enough' : '$' + kN(PRICE[8]), c.rps > W*8*1000/MS ? 'bad' : '') + kRow(`${NAME[k]} ones needed`, need) + kRow('Their price', '$' + kN(need*PRICE[k]) + ' a month') + kRow('Running now', c.n)]; },
  keep:(c, M)=> ['Where answers are kept', kRow('Servers', c.n) + kRow('That have your answers', c.keep==='store' ? 'any of them' : '1', c.keep==='store' ? 'good' : 'bad') + kRow('Answers not found', kPct(M.bad), M.bad ? 'bad' : 'good')],
  bill:(c, M)=> ['Pay for what you use', kBars([['Now', M.cost, '$' + kN(M.cost), 'good', true], ['At the peak', cost({n:7, size:2}), '$' + kN(cost({n:7, size:2}))]]) + kRow('Servers busy', kPct(M.busy))],
  sum:(c, M)=> ['The whole design', kRow('Serving', kN(c.rps) + '/s', 'good') + kRow('Room to spare', kPct(1 - M.busy)) + kRow('99% answered in', kMs(M.p99)) + kRow('Price', '$' + kN(M.cost) + ' a month')],
};
SD_LIVE.scaling = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['fail', 'failed']],
  cards:(c, M)=> kCards(M, [kFailCard(M.bad), kBusyCard(M.busy)]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Traffic', v=> kN(v) + '/s'], ['size', 'Machine', v=> NAME[v]], [c=> c.n - c.down, 'Servers working'], ['keep', 'Answers kept', v=> v==='mem' ? 'in one server' : v ? 'shared' : 'not yet'], [cost, 'Price a month', v=> '$' + kN(v)]], [kBusyOut, kP99, kFail]),
  operate:{
    start:{rps:300, size:1, n:1, keep:'mem'}, rps:[20, 4000], counts:[{k:'n', t:'Servers', most:12, down:'down'}],
    segs:[{k:'size', t:'Machine size', o:[[1, 'Small'], [2, 'Medium'], [4, 'Large'], [8, 'Biggest']]}, {k:'keep', t:'Answers are kept', o:[['mem', 'In each server'], ['store', 'In a shared store']]}],
    panels:[['sizes', 'Sizes'], ['ways', 'Up or out'], ['one', 'Breaking']],
    why(c, M){
      if(!M.up) return `Every server is down, so everyone sees an error. ${c.n===1 ? 'With one machine, one failure is a full outage.' : 'Bring one back.'}`;
      if(M.stuck) return `${c.n - c.down} × ${NAME[c.size].toLowerCase()} can answer **${kN(M.cap)}** a second and **${kN(c.rps)}** arrive. ${c.size < 8 ? 'A bigger machine or more machines would help.' : 'There is no bigger machine to buy. Only more machines can help.'}`;
      if(M.bad > .001) return `Each server keeps answers in its own memory, so **${kPct(M.bad)}** of requests land on a server that does not have them. Servers cannot share work until they share what they remember.`;
      return `The servers are ${kPct(M.busy)} busy and the slowest 1% take **${kMs(M.p99)}**. This costs **$${kN(M.cost)}** a month${c.n===1 ? ', and one failure stops everything' : `, and ${(c.n - c.down - 1)*W*c.size*1000/MS > c.rps ? 'one more can break without a line' : 'losing one more would overload the rest'}`}.`;
    },
    goals:[
      {text:'Serve **300** a second or more under **80%** busy with **one** server.', test:(c, M)=> c.n===1 && !M.stuck && M.up && M.busy < .8 && c.rps >= 300, win:'Scaling up needs no change to the code. That is why it comes first.'},
      {text:'Serve **2,000** a second or more. No single machine can.', test:(c, M)=> c.rps >= 2000 && !M.stuck && M.bad < .001, win:'More machines have no ceiling, once they keep nothing to themselves.'},
      {text:'Keep 2,000 a second, **kill a server** and lose nothing.', test:(c, M)=> c.rps >= 2000 && c.down > 0 && !M.stuck && M.bad < .001, win:'One of many broke. Nobody noticed.'},
      {text:'It is night: at **200** a second or less, bring the price under **$150** a month and stay under 70% busy.', test:(c, M)=> c.rps <= 200 && c.rps >= 100 && M.cost < 150 && !M.stuck && M.busy < .7 && M.bad < .001 && c.down===0, win:'What was added can be taken away. A machine bought for the peak is paid for all day.'}],
  },
};
}
