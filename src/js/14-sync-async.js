/* 14-sync-async.js: the live chapter "Synchronous and asynchronous calls". An order for bread has a card to charge and
   three messages to send. The caller waits for all of it, or takes the money and leaves the rest in a queue. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kDiff, kDots, kFail, kGrow, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats, kWater } from './13u-live-kit.js';
{
const RTT = 40, PLACES = 24, WORK = 10, PAY = 60, PUT = 3, UP = .999, REFUSED = .03, SLOW = 2000, GIVE_UP = 3000;
const JOBS = [['mail', 'Email', 100], ['points', 'Points', 80], ['oven', 'Bakery', 120]];
/* also: how many of the three jobs an order has; way: seq (one after another), par (at the same time), queue;
   mail: ok, slow (2 s), down; crew: workers that take jobs from the queue; later: even the card is charged later */
const base = {rps:15, also:1, way:'seq', mail:'ok', crew:8, later:0};
const need = (c, j)=> j[0]==='mail' ? c.mail==='slow' ? SLOW : c.mail==='down' ? GIVE_UP : j[2] : j[2];
const jobs = c=> JOBS.slice(0, c.also);
const holds = c=>{ const J = jobs(c).map(j=> need(c, j)); return WORK + (c.later ? 0 : PAY) + (c.way==='seq' ? J.reduce((a, b)=> a + b, 0) : c.way==='par' ? Math.max(0, ...J) : PUT); };
/* seconds of work an order leaves in the queue; the mails wait for the service while it is down */
const left = c=> jobs(c).filter(j=> !(j[0]==='mail' && c.mail==='down')).reduce((a, j)=> a + need(c, j), 0) + (c.later ? PAY : 0);
function run(c, n, seed, keep = true){
  let A = {}, P = {}, K = {};
  return kPlay({n, rate:c.rps, seed, keep, look:4, setup(s){ A = s.st('app', PLACES); P = s.st('pay', 200); K = s.st('crew', c.crew); },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield ['take', A, 'u']; yield WORK; const J = jobs(c), no = s.R() < REFUSED;
      const pay = function*(from){ yield ['go', from, 'pay', 1, 'ask']; yield ['in', P, PAY - 2, from, 'ask']; yield ['back', from, 'pay', 1, no ? 'fail' : 'res']; };
      const job = function*(j, from){ const ms = need(c, j); yield ['go', from, j[0], 1, 'up', 14]; yield Math.max(0, ms - 2); if(j[0]==='mail' && c.mail==='down'){ r.miss = 1; yield ['back', from, j[0], 1, 'fail', 14]; } else yield ['back', from, j[0], 1, 'res', 14]; };
      if(!c.later){ yield* pay('app'); if(no){ r.no = 1; s.free(A); yield ['back', 'u', 'app', RTT/2]; return; } }
      if(c.way==='seq'){ for(const j of J){ yield* job(j, 'app'); if(r.miss) break; } } else if(c.way==='par') yield ['all', J.map(j=> job(j, 'app'))];
      else {
        yield ['go', 'app', 'q', PUT, 'up']; const all = J.filter(j=> !(j[0]==='mail' && c.mail==='down')).map(j=> [j[0]]); if(c.later) all.push(['pay']); r.told = no && c.later ? 1 : 0;
        const at = s.t; all.forEach(([id])=> s.side(function*(b){ yield ['take', K, 'q']; b.at = s.t; yield ['go', 'q', 'crew', 1, 'up', 14]; if(id==='pay') yield* pay('crew'); else yield* job(J.find(j=> j[0]===id), 'crew'); s.free(K); b.lag = s.t - at; b.mail = id==='mail'; }));
      }
      s.free(A); if(r.miss) r.bad = 1; yield ['back', 'u', 'app', RTT/2, r.miss ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{
  const h = holds(c), cap = PLACES*1000/h, q = c.way==='queue', w = left(c), crewCap = w ? c.crew*1000/w : Infinity, o = {hold:h, cap, busy:c.rps/cap, crewCap, crewBusy:q ? c.rps/crewCap : 0, up:Math.pow(UP, (c.later ? 0 : 1) + 1 + (q ? 0 : c.also))};
  o.told = c.later ? REFUSED : 0; o.pile = q && o.crewBusy >= 1;
  if(o.busy >= 1) return Object.assign(o, {stuck:true, out:cap, bad:c.mail==='down' && !q ? 1 : 0, lag:NaN});
  const r = run(c, o.pile ? 3000 : 14000, 7, false), L = r.filter(b=> b.bg && b.mail && b.lag).map(b=> b.lag).slice(500).sort((a, b)=> a - b);
  return Object.assign(kStats(r, c.rps), o, {lag:!q || o.pile || c.mail==='down' ? NaN : L[L.length*.99 | 0]});
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Buyers' : 'Customers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), q = c.way==='queue', b = M.busy;
  N.push(kPart('app', 'app', tight ? 'Orders' : 'Order server', 3, 0, {state:b >= 1 ? 'over' : b >= .9 ? 'hot' : b >= .7 ? 'warm' : 'ok', tag:b >= 1 ? 'All waiting' : kPct(b) + ' taken'})); E.push(['u', 'app']);
  const x = q ? 9.8 : 6.6, from = q ? 'crew' : 'app';
  if(q){ N.push(kPart('q', 'queue', 'Queue', 4.8, 2.1, {tag:M.pile ? 'growing' : c.mail==='down' && !tight ? 'keeps mails' : '', state:M.pile ? 'hot' : 'ok'}), kPart('crew', 'worker', tight ? 'Workers' : 'Workers ×' + c.crew, 7.4, .5, {small:1})); E.push(['app', 'q'], ['q', 'crew']); }
  N.push(kPart('pay', 'ext', tight ? 'Card' : 'Card payments', c.later ? 6.6 : 1.7, c.later ? 3.6 : 2.7, {small:1})); E.push([c.later ? 'crew' : 'app', 'pay']);
  jobs(c).forEach((j, i)=>{ const bad = j[0]==='mail' && c.mail!=='ok', y = (i - (c.also - 1)/2)*2.1; N.push(kPart(j[0], j[0]==='mail' ? 'ext' : 'app', j[1], x + y*.35, y - (q ? .3 : 0), Object.assign({small:1}, bad ? {state:c.mail==='down' ? 'dead' : 'hot', tag:c.mail==='down' ? 'Down' : 'Slow'} : {}))); E.push([from, j[0]]); });
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), WAY = {seq:'one after another', par:'at the same time', queue:'leaves it in a queue'};
const PANELS = {
  time:(c, M)=>{ const W = [['The card', c.later ? 0 : PAY, 'way']], J = jobs(c); if(c.way==='queue') W.push(['Into the queue', PUT, '']); else J.forEach(j=> W.push([j[1], need(c, j), c.mail!=='ok' && j[0]==='mail' ? 'slow' : ''])); const top = c.way==='par' ? Math.max(...J.map(j=> need(c, j))) : 0;
    return ['What the customer waits for', c.way==='par' ? kWater(W.slice(0, 1), PAY + top) + kBars(J.map(j=> [j[1], need(c, j), kMs(need(c, j)), ''])) : kWater(W), ].map((v, i)=> i ? v + kRow('Together', kMs(M.hold + RTT)) + kRow('Places taken', kPct(M.busy), M.busy >= .9 ? 'bad' : '') : v); },
  up:(c, M)=> ['If each works 99.9% of the time', kBars([0, 1, 2, 3].map(k=>{ const h = (1 - Math.pow(UP, k + 2))*30*24*60; return [k ? `+ ${k} job${k > 1 ? 's' : ''}` : 'Order, card', h, Math.round(h) + ' min a month', '', c.way!=='queue' && k===c.also || c.way==='queue' && !k]; })) + kRow('An order works', (M.up*100).toFixed(1) + '%') + kRow('It needs', c.way==='queue' ? 'only the card' : 'all of them')],
  hold:(c, M)=> ['The order server', kRow('Places', PLACES) + kRow('One order holds one for', kMs(M.hold), M.hold > 1000 ? 'bad' : 'good') + (M.stuck ? kGrow(c.rps, M.out) : kRow('So it can take', kN(M.cap) + '/s', 'good') + kRow('Places taken', kPct(M.busy)))],
  lag:(c, M)=> ['Two different clocks', kRow('The order is answered in', M.stuck ? 'no limit' : kMs(M.p50), M.stuck ? 'bad' : 'good') + kRow('Its email leaves', c.mail==='down' ? 'when mail is back' : M.pile ? 'later and later' : 'within ' + kMs(M.lag), c.mail==='down' || M.pile ? 'bad' : '') + kRow('Workers', c.crew) + kRow('They are busy', kPct(Math.min(1, M.crewBusy)), M.pile ? 'bad' : '') + (c.mail==='down' ? kRow('Mails kept after 10 min', kN(c.rps*600)) : M.pile ? kRow('Jobs left after 10 min', kN((c.rps - M.crewCap)*600*(c.also + c.later)), 'bad') : '')],
  what:(c, M)=> ['What may wait?', kRow('Is the card good?', c.later ? 'asked later' : 'asked now', c.later ? 'bad' : 'good') + jobs(c).map(j=> kRow(j[1], c.way==='queue' ? 'later' : 'now', c.way==='queue' ? 'good' : '')).join('') + kRow('Told yes, card refused', kPct(M.told), M.told ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('Now', 'the card') + kRow('Later', 'email, points, bakery') + kRow('Answered in', kMs(M.p50), 'good') + kRow('All done within', kMs(M.lag)) + kRow('An order works', (M.up*100).toFixed(1) + '%')],
};
SD_LIVE['sync-async'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'the card'], ['up', 'a job'], ['fail', 'failed']], slow:16,
  cards:(c, M)=> [{k:'p50', t:'Customer waits', v:M.stuck || M.bad > .5 ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : M.bad > .5 ? '–' : 'no limit', tone:M.stuck || M.p50 > 1000 ? 'bad' : M.p50 < 150 ? 'good' : ''}, {k:'bad', t:'Orders that fail', v:M.bad, fmt:kPct, tone:M.bad > .001 ? 'bad' : 'good'}, {k:'busy', t:'Places taken', v:M.busy, fmt:kPct, tone:M.busy >= .9 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}, {k:'lag', t:'Email leaves within', v:c.way==='queue' ? M.lag : M.stuck || M.bad > .5 ? NaN : M.hold, fmt:v=> isFinite(v) ? kMs(v) : c.way==='queue' ? 'later' : '–', tone:c.way==='queue' && !isFinite(M.lag) ? 'warm' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Orders', v=> kN(v) + '/s'], ['also', 'Jobs for each order', kN], ['way', 'The rest', v=> WAY[v]], ['mail', 'The mail service', v=> v==='ok' ? 'works' : v==='slow' ? 'takes 2 s' : 'is down'], [c=> c.way==='queue' ? c.crew : null, 'Workers'], [c=> c.way==='queue' ? c.later : null, 'The card is charged', v=> v ? 'later' : 'first']], [['The customer waits', M=> M.stuck ? Infinity : M.bad > .5 ? null : M.p50, v=> v===Infinity ? 'no limit' : kMs(v), true], ['Places taken', M=> M.busy, kPct, true], ['Told yes, card refused', M=> M.told, kPct, true], kFail]),
  operate:{
    start:{also:3, mail:'slow'}, rps:[5, 200], rate:'Orders', panels:[['time', 'The wait'], ['lag', 'Two clocks'], ['what', 'What may wait']],
    segs:[{k:'way', t:'The other jobs', o:[['seq', 'One by one'], ['par', 'At the same time'], ['queue', 'In a queue']]}, {k:'crew', t:'Workers', when:S=> S.way==='queue', o:[[8, '8'], [16, '16'], [48, '48']]}, {k:'mail', t:'The mail service', o:[['ok', 'Works'], ['slow', 'Takes 2 s'], ['down', 'Is down']]}, {k:'later', t:'Charge the card', when:S=> S.way==='queue', o:[[0, 'First'], [1, 'Later']]}],
    why(c, M){
      if(c.way!=='queue' && c.mail==='down') return 'The order server waits three seconds for the mail service, gets nothing, and gives up. The bread is there, the card is good, and **every order fails** because of an email.';
      if(M.stuck) return `One order holds a place for **${kMs(M.hold)}**. ${PLACES} places can take ${kN(M.cap)} orders a second, and ${kN(c.rps)} arrive. ${c.mail==='slow' ? 'Only the email is slow, but everything waits with it.' : ''}`;
      if(c.later) return `The answer is quick, but it says yes before anybody asked the bank. **${kPct(M.told)}** of customers hear yes and have no bread on Friday.`;
      if(c.way!=='queue') return `The customer waits for ${c.way==='seq' ? 'each job in turn' : 'the slowest job'}: **${kMs(M.p50)}**. If one of them fails, the order fails.`;
      return `The customer waits only for the card: **${kMs(M.p50)}**. ${c.mail==='down' ? `The mails stay in the queue until the service is back. None is lost.` : M.pile ? `But ${c.crew} workers cannot keep up with the jobs, so the queue grows. More workers would help.` : `The rest is done within ${kMs(M.lag)}, and nobody waits for it.`}`;
    },
    goals:[
      {text:'Take **every** order while the mail service is **slow**.', test:(c, M)=> c.mail==='slow' && !M.stuck && M.bad < .001 && c.way==='queue', win:'The mail is late. The bread is not.'},
      {text:'Turn mail **off** and lose no order.', test:(c, M)=> c.mail==='down' && !M.stuck && M.bad < .001, win:'A queue does not mind waiting.'},
      {text:'With slow mail, keep the queue from **growing**.', test:(c, M)=> c.way==='queue' && c.mail==='slow' && !M.pile, win:'Each mail holds a worker for 2 seconds, so you need many of them.'},
      {text:'Say **yes** to people whose card is refused.', test:(c, M)=> c.way==='queue' && c.later===1, win:'What the answer depends on has to come before the answer.'}],
  },
};
}
