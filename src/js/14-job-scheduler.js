/* 14-job-scheduler.js: the live design "Job scheduler". Thousands of small jobs, each due at its own second. How often one runs twice, how long
   one waits when its worker dies, and how the full hour hits are all played out or worked out from the same few numbers. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRand, kRow } from './13u-live-kit.js';
{
const JOB = 2, HANDS = 50, CLAIM = .02, LOOK = 1, NIGHT = 8, DIES = 1/150;   /* seconds a job takes; jobs a worker does at once; seconds between seeing a job and taking it; seconds between two looks at the table; hours nobody is there at night; the share of workers that die in a day */
/* rps jobs due in a second; look: how many clocks look; one: a job is taken only if it is still free; workers; line: a line between clock and workers; dead: the clock (or a worker) is gone;
   lease: seconds without a sign of life until a job is given to another (0: never); once: doing it twice does no harm; hour: most are due at the full hour; spread: seconds they are spread over */
const base = {rps:20, look:1, one:0, workers:20, line:0, dead:0, wdead:0, lease:0, once:0, hour:0, spread:0};
/* two clocks look every second, and drift apart and together. A job is taken twice if the second looks while the first is still writing */
const twice = kKeep(({look, one})=>{ if(one || look < 2) return 0; const R = kRand(4); let n = 0; const N = 40000; for(let i = 0; i < N; i++){ const seen = Array.from({length:look}, ()=> R()*LOOK).sort((a, b)=> a - b); if(seen[1] - seen[0] < CLAIM) n++; } return n/N; });
/* a worker is silent for a while now and then, though it is well: half a second on average, sometimes far longer */
const quiet = lease=> Math.exp(-Math.pow(lease/.5, .55));
const load = c=>{ const need = c.rps*JOB, has = (c.workers - (c.wdead ? 1 : 0))*HANDS, use = need/has, hung = Math.min(HANDS, HANDS*Math.min(1, use)), dup = twice({look:c.look - (c.dead ? 1 : 0), one:c.one});
  const top = c.hour ? c.rps*60*.5 : 0, over = c.spread || 1, peak = c.hour ? top/over + c.rps*.5 : c.rps, spare = has/JOB, late = peak <= spare ? 0 : (peak - spare)*over/Math.max(1, spare - c.rps*.5);
  return {need, has, use, hung, dup, dups:c.rps*86400*dup, missed:c.dead && c.look < 2 ? c.rps*3600*NIGHT : 0, lost:c.lease ? 0 : DIES*c.workers*hung, peak, late, top, falses:c.lease ? c.workers*86400/10*quiet(c.lease)*.001 : 0}; };
const thin = c=> Math.max(1, Math.round(c.rps/50));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1, off = c.dead && c.look < 2; let S;
  return kPlay({n, rate:c.rps/z, seed, keep, look:80, even:1,
    setup(s){ S = s.st('wrk', Math.max(1, Math.round((c.workers - (c.wdead ? 1 : 0))*HANDS/(keep ? z : 1)))); if(!keep) return; const g = ()=>{ if(!s.on()) return; if(!off) s.side(function*(){ yield ['go', 'clk', 'tab', 130, 'ask']; yield ['back', 'clk', 'tab', 130, 'ask']; }); s.at(s.t + 700, g); }; g(); if(c.lease){ const h = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'wrk', c.line ? 'q' : 'clk', 140, 'cdc']; }); s.at(s.t + 480, h); }; h(); } },
    *make(r, s){
      yield ['go', 'u', 'tab', 60]; if(off){ yield 5; r.bad = 1; return; } yield s.exp(40); yield ['go', 'tab', 'clk', 60, 'up'];
      if(c.line){ yield ['go', 'clk', 'q', 60, 'up']; yield ['go', 'q', 'wrk', 60, 'up']; } else yield ['go', 'clk', 'wrk', 70, 'up'];
      yield ['in', S, JOB*1000*(keep ? .12 : 1), c.line ? 'q' : 'clk', 'up']; const gone = keep && c.wdead && s.R() < .1; if(gone && !c.lease){ r.bad = 1; return; }
      yield ['back', c.line ? 'q' : 'clk', 'wrk', 60, 'res']; if(c.line) yield ['back', 'clk', 'q', 60, 'res']; yield ['back', 'tab', 'clk', 60, 'res'];
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use, bad:L.missed ? 1 : 0}); if(L.use >= 1) return Object.assign(o, {stuck:true, come:c.rps, out:L.has/JOB}); return o; });
const secs = v=> v < 1 ? 'at once' : v < 90 ? Math.round(v) + ' s' : Math.round(v/60) + ' min', few = v=> v < .5 ? 'none' : kN(Math.round(v));
function scene(c, tight){
  const N = [kPart('u', 'client', 'Orders', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), x = c.line ? 9.6 : 8;
  N.push(kPart('tab', 'sql', tight ? 'Due' : 'Due when?', ...kAt(2.6, 0), {tag:''}), kPart('clk', 'cron', c.look > 1 ? tight ? 'Clocks' : c.look + ' clocks' : 'The clock', ...kAt(5.2, 0), Object.assign({n:c.look, tag:''}, c.dead ? c.look > 1 ? {down:1, tag:'One gone', state:'warm'} : {down:1, tag:'Gone', state:'dead'} : {})));
  N.push(kPart('wrk', 'worker', tight ? 'Workers' : kN(c.workers) + ' workers', ...kAt(x, 0), Object.assign({n:c.workers > 100 ? 4 : 3}, c.wdead ? {down:1} : {}, kLoad(M.use)))); E.push(['u', 'tab'], ['tab', 'clk']);
  if(c.line){ N.push(kPart('q', 'queue', 'The line', ...kAt(7.4, -.1), {tag:c.hour && M.late > 5 ? secs(M.late) + ' behind' : '', state:c.hour && M.late > 5 ? 'warm' : ''})); E.push(['clk', 'q'], ['q', 'wrk']); } else E.push(['clk', 'wrk']);
  return {nodes:N, edges:E};
}
const PANELS = {
  one:(c, M)=> ['A list and a clock', kRow('9:00:00', 'send the bill') + kRow('9:00:04', 'remind Ann') + kRow('9:00:04', 'close the shop') + kRow('The clock looks', 'every second') + kRow('Due', kN(c.rps) + '/s') + kRow('Each takes', JOB + ' s')],
  night:(c, M)=> ['The clock stops at midnight', kRow('Clocks', c.look) + kRow('Seen', c.look > 1 ? 'the other goes on' : 'at eight, by you', c.look > 1 ? 'good' : 'bad') + kRow('Not done', few(M.missed), M.missed ? 'bad' : 'good') + kRow('The list', 'is in a table, safe', 'good') + kRow('Late ones', 'are still in it', 'good')],
  twice:(c, M)=> ['Two clocks, one job', kRow('Clock 1 sees it', '9:00:04.000') + kRow('Clock 2 sees it', '9:00:04.010') + kRow('Clock 1 writes', '“mine”, at .020') + kRow('Run twice', M.dup ? kPct(M.dup) + ' of them' : 'none', M.dup ? 'bad' : 'good') + kRow('In a day', few(M.dups), M.dup ? 'bad' : 'good')],
  hands:(c, M)=> ['How many workers?', kRow('Due', kN(c.rps) + '/s') + kRow('Each takes', JOB + ' s') + kRow('Running at once', kN(M.need)) + kBars([['They have', M.has, kN(M.has) + ' hands', M.use >= 1 ? 'bad' : 'good'], ['Are needed', M.need, kN(M.need)]]) + kRow('Workers', kN(c.workers)) + kRow('Busy', kPct(M.use), M.use >= 1 ? 'bad' : 'good')],
  hang:(c, M)=> ['A worker dies', kRow('It had', Math.round(M.hung) + ' jobs') + kRow('The table says', '“running”') + kRow('Sign of life', c.lease ? 'every few seconds' : 'nobody asks', c.lease ? 'good' : 'bad') + kRow('Given to another', c.lease ? `after ${c.lease} s` : 'never', c.lease ? 'good' : 'bad') + kRow('Never done', M.lost ? kN(M.lost) + ' a day' : 'none', M.lost ? 'bad' : 'good')],
  once:(c, M)=> ['Ann is charged', kRow('Money is moved', 'done') + kRow('Worker dies', 'before it says so', 'warm') + kRow('Another one', 'does it again') + kRow('The bank hears', c.once ? 'job 812, again' : 'a new order', c.once ? 'good' : 'bad') + kRow('Ann pays', c.once ? 'once' : 'twice', c.once ? 'good' : 'bad')],
  hour:(c, M)=> ['The full hour', kBars([['Usual', c.rps, kN(c.rps) + '/s'], ['At 0:00:00', M.peak, kN(M.peak) + '/s', M.late > 5 ? 'bad' : 'good', true]]) + kRow('Workers can do', kN(M.has/JOB) + '/s') + kRow('Spread over', c.spread ? c.spread + ' s' : 'nothing') + kRow('The last one is late', M.late < 1 ? 'no' : secs(M.late), M.late > 5 ? 'bad' : 'good')],
  lease:(c, M)=> ['When is a worker dead?', kBars([5, 30, 300].map(l=> [`After ${l} s`, l, l===300 ? 'jobs wait 5 min' : `${few(load({...c, lease:l}).falses)} wrong a day`, l===30 ? 'good' : 'bad', c.lease===l])) + kRow('Quiet, but well', 'happens') + kRow('Then it runs', 'twice', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('Due', kN(c.rps) + '/s') + kRow('Run twice by clocks', M.dup ? kPct(M.dup) : 'none', M.dup ? 'bad' : 'good') + kRow('Never done', few(M.lost + M.missed), M.lost ? 'bad' : 'good') + kRow('Worker dies', `again after ${c.lease} s`, 'good') + kRow('Workers', kPct(M.use) + ' busy', 'good') + kRow('Twice does harm', c.once ? 'no' : 'yes', c.once ? 'good' : 'bad')],
};
SD_LIVE['job-scheduler'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:7, thin, legend:[['ask', 'what is due?'], ['up', 'a job'], ['cdc', 'I am alive']], warm:()=> 900,
  cards:(c, M)=> [{k:'rps', t:'Jobs due', v:M.peak, fmt:v=> kN(v) + '/s', tone:''}, {k:'miss', t:'Never done', v:M.lost + M.missed, fmt:v=> v < .5 ? 'none' : kN(v) + ' a day', tone:M.lost + M.missed > .5 ? 'bad' : 'good'}, {k:'dup', t:'Taken twice', v:M.dups, fmt:v=> v < .5 ? 'none' : kN(v) + ' a day', tone:M.dups ? 'bad' : 'good'}, {k:'busy', t:'Workers', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : M.use > .85 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Jobs due', v=> kN(v) + '/s'], ['look', 'Clocks', kN], ['one', 'A job is taken', v=> v ? 'only if it is free' : 'by who sees it'], ['line', 'Between them', v=> v ? 'a line' : 'nothing'], ['workers', 'Workers', kN], ['dead', 'One clock', v=> v ? 'is gone' : 'works'], ['wdead', 'One worker', v=> v ? 'is dead' : 'works'], ['lease', 'Silent for', v=> v ? v + ' s: job goes on' : 'ever: nothing'], ['once', 'Done twice', v=> v ? 'does no harm' : 'does harm'], ['hour', 'Most are due', v=> v ? 'at the full hour' : 'any time'], ['spread', 'Spread over', v=> v ? v + ' s' : 'nothing']], [['Never done', M=> M.lost + M.missed, v=> v < .5 ? 'none' : kN(v) + ' a day', true], ['Taken twice', M=> M.dups, v=> v < .5 ? 'none' : kN(v) + ' a day', true], ['Workers', M=> M.use, v=> kPct(v) + ' busy', true], ['The last one is late', M=> M.late, v=> v < 1 ? 'no' : secs(v), true]]),
  operate:{
    start:{rps:20, line:1}, rps:[10, 10000], rate:'Jobs due', panels:[['hands', 'Workers'], ['twice', 'Two clocks'], ['hang', 'A worker dies'], ['hour', 'The full hour']],
    segs:[{k:'workers', t:'Workers', o:[[20, '20'], [200, '200'], [600, '600']]}, {k:'look', t:'Clocks', o:[[1, '1'], [2, '2']]}, {k:'one', t:'A job is taken', o:[[0, 'By who sees it'], [1, 'If still free']]}, {k:'lease', t:'Silent for', o:[[0, 'Nobody asks'], [5, '5 s'], [30, '30 s'], [300, '5 min']]}, {k:'hour', t:'Most are due', o:[[0, 'Any time'], [1, 'At 0:00']]}, {k:'spread', t:'Spread over', when:S=> !!S.hour, o:[[0, 'Nothing'], [60, 'A minute'], [300, '5 min']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} jobs a second, ${JOB} s each: **${kN(M.need)} run at the same time**. ${kN(c.workers)} workers with ${HANDS} hands each have only ${kN(M.has)}.`;
      if(M.dups) return `Both clocks look at the same list. If the second looks in the ${CLAIM*1000} ms before the first has written "mine", it takes the job too. **${kPct(M.dup)}** run twice.`;
      if(M.lost > .5) return `When a worker dies, its jobs stay "running" for ever. That is **${kN(M.lost)} a day** that nobody does and nobody misses.`;
      if(c.look < 2) return `All is done, as long as the **one clock** ticks. If it stops at night, ${kN(c.rps*3600*NIGHT)} jobs are not done by the morning.`;
      if(M.late > 5) return `At the full hour **${kN(M.peak)} jobs** are due in the same second. The last one is done ${secs(M.late)} late.`;
      return `Every job is done, none is taken twice, and the workers are ${kPct(M.use)} busy.`;
    },
    goals:[
      {text:'Do **10,000 jobs** a second.', test:(c, M)=> c.rps >= 9800 && !M.stuck, win:'Jobs in a second, times how long each takes: that many hands you need.'},
      {text:'Use two clocks, with **no job taken twice** and none left behind by a dead worker.', test:(c, M)=> c.rps >= 9800 && !M.stuck && c.look > 1 && !M.dups && c.lease > 0, win:'"Mine, if still free", and a sign of life every few seconds.'},
      {text:'It is midnight. Let the last job be **less than 5 seconds** late.', test:(c, M)=> c.rps >= 9800 && !M.stuck && c.look > 1 && !M.dups && M.lost < .5 && c.hour && M.late < 5, win:'Hardly anybody needs it at exactly midnight.'},
    ],
  },
};
}
