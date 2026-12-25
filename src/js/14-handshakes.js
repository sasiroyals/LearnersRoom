/* 14-handshakes.js: the live chapter "Handshakes". Before the first useful byte, both sides have to greet each other and
   agree on a secret. Each trip there and back is a round trip of the run, and each secret costs the server real work. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kCards, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats, kWater } from './13u-live-kit.js';
{
const RTT = 80, W = 4, WORK = 1, KEY = 3;
/* v: plain (no secret), tls12, tls13, quic; keep: share of requests that find the line still open; early: a returning
   phone sends its question along with the first word; copy: somebody records that word and sends it again; once: the server
   refuses early questions that change something; move: phones leave the wifi while they wait */
const base = {rps:30, v:'plain', keep:0, early:0, copy:0, once:0, move:0};
const TRIPS = {plain:1, tls12:3, tls13:2, quic:1}, NAME = {plain:'TCP alone', tls12:'TCP + TLS 1.2', tls13:'TCP + TLS 1.3', quic:'QUIC'};
const early = c=> c.early && (c.v==='tls13' || c.v==='quic'), greet = c=> early(c) ? c.v==='quic' ? 0 : 1 : TRIPS[c.v], key = c=> c.v==='plain' ? 0 : early(c) ? KEY*.2 : KEY;
function run(c, n, seed, keep = true, free = false){
  let S; const twice = {n:0};
  const q = kPlay({n, rate:c.rps, seed, keep, look:3, setup(s){ S = s.st('app', free ? 1e6 : W); },
    *make(r, s){
      const buy = r.buy = s.R() < .3, open = s.R() < c.keep; r.open = open ? 1 : 0; r.trips = 1; r.work = WORK;
      function* hello(){ const g = greet(c); for(let k = 0; k < g; k++){ r.trips++; yield ['go', 'u', 'app', RTT/2, 'up']; if(k===g - 1 && key(c)){ yield ['in', S, key(c), 'u', 'up']; r.work += key(c); } yield ['back', 'u', 'app', RTT/2, 'up']; } }
      if(!open) yield* hello();
      if(c.move && s.R() < c.move){ /* the wifi is gone in the middle of the question */
        yield ['go', 'u', 'app', RTT/2]; if(c.v!=='quic'){ r.cut = 1; yield RTT*3; yield* hello(); yield ['go', 'u', 'app', RTT/2]; }
      } else yield ['go', 'u', 'app', RTT/2];
      const first = !open && early(c); if(first && buy && c.once){ r.trips++; yield ['back', 'u', 'app', RTT/2, 'ask']; yield ['go', 'u', 'app', RTT/2]; }
      const extra = first && greet(c)===0 ? key(c) : 0; r.work += extra; yield ['in', S, s.exp(WORK) + extra, 'u'];
      if(c.copy && first && s.R() < .1) s.side(function*(){ yield 25; yield ['go', 'spy', 'app', RTT/2, 'fail']; if(buy && !c.once) twice.n++; });
      yield ['back', 'u', 'app', RTT/2]; r.done = 1;
    }});
  q.twice = twice.n; return q;
}
const solve = kKeep(c=>{
  const count = q=>{ const a = q.filter(r=> !r.bg), m = f=> a.reduce((s, r)=> s + (f(r) || 0), 0)/a.length; return {trips:m(r=> r.trips), work:m(r=> r.work), cut:m(r=> r.cut), twice:q.twice/a.length}; };
  const o = count(run(c, 16000, 7, false, true)); o.cap = W*1000/o.work; o.busy = c.rps/o.cap; o.first = (greet(c) + 1)*RTT + key(c) + WORK;
  if(o.busy >= 1) return Object.assign(o, {stuck:true, out:o.cap, bad:0}); return Object.assign(kStats(run(c, 16000, 7, false), c.rps), o);
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Phones' : 'Passengers’ phones', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('app', 'app', 'Ticket server', 5, 0, Object.assign({pips:1}, kLoad(M.busy)))); E.push(['u', 'app']);
  if(c.copy && early(c)){ N.push(kPart('spy', 'ext', tight ? 'Listener' : 'Somebody listening', 2.2, 2.5, {low:1, tag:c.once ? 'gets nothing' : 'sends it again', state:c.once ? 'ok' : 'hot'})); E.push(['spy', 'app']); }
  return {nodes:N, edges:E};
}
const by = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  trips:(c, M)=>{ const g = c.keep===1 ? 0 : greet(c), rows = []; if(g){ if(c.v==='quic') rows.push(['Hello + secret', RTT, 'way']); else { rows.push(['Hello', RTT, 'way']); for(let k = 1; k < g; k++) rows.push([k===1 && g===2 ? 'Secret' : 'Secret, ' + k, RTT, 'way']); } } rows.push(['The question', RTT]); return ['Until the first answer', kWater(rows, 4*RTT) + kRow('Together', kMs(rows.length*RTT), rows.length > 2 ? 'bad' : 'good') + kRow('Readable by others', c.v==='plain' ? 'yes' : 'no', c.v==='plain' ? 'bad' : 'good')]; },
  kinds:c=> ['First answer after', kBars(Object.keys(TRIPS).map(v=>{ const t = (TRIPS[v] + 1)*RTT; return [NAME[v], t, kMs(t), v==='plain' ? 'bad' : '', v===c.v]; }))],
  work:(c, M)=> ['What the server does', kRow('Answer a question', WORK + ' ms') + kRow('Agree on a secret', key(c) + ' ms', c.keep ? '' : 'bad') + kRow('Lines used again', kPct(c.keep), c.keep ? 'good' : 'bad') + kRow('Work for each request', M.work.toFixed(1) + ' ms') + kRow('It can answer', kN(M.cap) + '/s', M.stuck ? 'bad' : 'good')],
  copy:(c, M)=> ['The first word, sent twice', kRow('Looking at the timetable', 'harmless', 'good') + kRow('Buying a ticket', c.once ? 'not accepted early' : 'bought again', c.once ? 'good' : 'bad') + kRow('Bought twice', kN(M.twice*10000) + ' of 10,000', M.twice > .0001 ? 'bad' : 'good')],
  move:(c, M)=> ['From wifi to mobile', kRow('A line is known by', c.v==='quic' ? 'a number of its own' : 'the address', c.v==='quic' ? 'good' : 'bad') + kRow('Phones that move', kPct(c.move)) + kRow('Lines that break', kPct(M.cut), M.cut > .001 ? 'bad' : 'good') + kRow('Slowest 1%', kMs(M.p99), M.p99 > 300 ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('A new phone waits', kMs((TRIPS[c.v] + 1)*RTT)) + kRow('Half are answered in', kMs(M.p50), 'good') + kRow('Lines used again', kPct(c.keep)) + kRow('Server busy', kPct(M.busy)) + kRow('Bought twice', M.twice > .0001 ? 'some' : 'none', 'good')],
};
SD_LIVE.handshakes = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:18, legend:[['up', 'greeting'], ['fail', 'a copy']], warm:()=> 900,
  cards:(c, M)=> kCards(M, [{k:'trips', t:'Round trips each', v:M.trips, fmt:v=> v.toFixed(1), tone:M.trips > 2.5 ? 'warm' : 'good'}, kBusyCard(M.busy, 'Server busy')]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['v', 'The greeting', v=> NAME[v]], ['rps', 'Requests', v=> kN(v) + '/s'], ['keep', 'Lines used again', kPct], ['early', 'Question sent along', v=> v ? 'yes' : 'no'], ['once', 'Buying early', v=> v ? 'refused' : 'allowed'], ['move', 'Phones that move', kPct]], [['Round trips each', M=> M.trips, v=> v.toFixed(1), true], ['Half answered in', M=> M.stuck ? Infinity : M.p50, v=> v===Infinity ? 'no limit' : kMs(v), true], ['Server busy', M=> M.busy, kPct, true], ['Lines that break', M=> M.cut, kPct, true]]),
  operate:{
    start:{rps:600, v:'tls12'}, rps:[20, 3600], counts:[], segs:[{k:'v', t:'The greeting', o:[['plain', 'TCP alone'], ['tls12', 'TLS 1.2'], ['tls13', 'TLS 1.3'], ['quic', 'QUIC']]}, {k:'keep', t:'Lines used again', o:[[0, 'None'], [.5, '50%'], [.9, '90%']]}, {k:'early', t:'Send the question along', when:S=> S.v==='tls13' || S.v==='quic', o:[[0, 'No'], [1, 'Yes']]}, {k:'copy', t:'Somebody listens', when:S=> S.early, o:[[0, 'No'], [1, 'And sends it again']]}, {k:'once', t:'Buying in the first word', when:S=> S.early, o:[[0, 'Allowed'], [1, 'Refused']]}, {k:'move', t:'Phones change network', o:[[0, 'None'], [.1, '10%']]}],
    panels:[['trips', 'Trips'], ['kinds', 'Compare'], ['work', 'Work'], ['copy', 'Copies'], ['move', 'Moving']],
    why(c, M){
      if(M.stuck) return `Every new line costs the server ${key(c).toFixed(1)} ms to agree on a secret and only ${WORK} ms to answer. It can do **${kN(M.cap)}** a second and ${kN(c.rps)} arrive. Use lines again.`;
      if(c.v==='plain') return `Only one trip for the greeting, but anybody on the way can **read and change** what is sent. Fast, and not acceptable.`;
      if(M.twice > .0001) return `The question travels in the first word, before the server has seen this phone today. Somebody records it and sends it again, and a ticket is **bought twice**. Reading twice does no harm. Buying does.`;
      if(M.cut > .001) return `TCP knows a line by its address. When a phone changes from wifi to mobile, its address changes and the line is dead. **${kPct(M.cut)}** have to notice that and greet again.`;
      return `A new phone makes **${greet(c)}** trip${greet(c)===1 ? '' : 's'} before its question, and ${kPct(c.keep)} of requests find a line that is still open. On average a request takes ${M.trips.toFixed(1)} trips, and the server is ${kPct(M.busy)} busy.`;
    },
    goals:[
      {text:'Overload the server with **greetings**: under 1,200 requests a second.', test:(c, M)=> !!M.stuck && c.rps < 1200 && c.v!=='plain', win:'Most of its work was agreeing on secrets, not answering.'},
      {text:'Serve **2,000** a second, encrypted.', test:(c, M)=> c.rps >= 2000 && !M.stuck && c.v!=='plain', win:'A line that is used again has already paid for its greeting.'},
      {text:'Get the average under **1.2** round trips, encrypted.', test:(c, M)=> c.v!=='plain' && M.trips < 1.2, win:'Nearly every trip now carries something useful.'},
      {text:'Send questions along, let somebody **copy** them, and sell nothing twice.', test:(c, M)=> !!early(c) && c.copy===1 && M.twice===0 && !M.stuck, win:'Only what is safe to repeat may travel in the first word.'}],
  },
};
}
