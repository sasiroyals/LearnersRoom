/* 14-job-scheduling.js: the live chapter "Job scheduling". Reports have to run once, on time, though machines die. Every job is
   followed: not run, run twice, run late. A second on the board is a second of real life or more. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const SHOTS = 4, WORK = 20000, SPREAD = 600;
/* who: timer (one machine with a clock), each (every machine has the clock), claim (jobs are rows, a machine takes one); n machines;
   die: a machine dies in 5 of 100 jobs, or, with a timer, is simply down; lease: ms after which a job of a silent machine is free
   again (0: never); beat: the machine says every 5 s that it is still working; peak: all jobs are due at the same minute; mix: spread */
const base = {rps:.15, who:'timer', n:1, die:0, lease:0, beat:0, peak:0};
const long = R=> -Math.log(1 - R())*WORK*.7 + WORK*.3;   /* 6 s at least, 20 s on average, some over a minute */
function run(c, n, seed, keep = true){
  let S; const out = kPlay({n, rate:c.rps, seed, keep, look:300, even:1, setup(s){ S = Array.from({length:c.n}, (_, i)=> s.st('w' + i, SHOTS)); },
    *make(r, s){
      r.runs = 0; r.ok = 0; yield ['go', 'clock', 'jobs', 300, 'ask'];
      if(c.who==='timer'){ if(c.die){ return; } yield ['go', 'jobs', 'w0', 300, 'up']; yield ['in', S[0], long(s.R), 'jobs', 'up']; r.runs = 1; r.ok = 1; return; }
      if(c.who==='each'){ yield ['all', S.map((Q, i)=> function*(){ yield ['go', 'jobs', 'w' + i, 300, 'up']; yield ['in', Q, long(s.R), 'jobs', 'up']; r.runs++; r.ok = 1; }())]; return; }
      const take = function*(k){
        if(k > 20) return; const i = S.map((Q, j)=> [Q.busy + Q.q.length, j]).sort((a, b)=> a[0] - b[0])[0][1], Q = S[i], ms = long(s.R), dies = c.die && s.R() < .05; yield ['go', 'jobs', 'w' + i, 300, k ? 'fail' : 'up']; yield ['take', Q, 'jobs'];
        const start = s.t; let over = 0; if(c.lease) s.at(start + c.lease, function look(){ if(over===1) return; if(over===0 && c.beat && !dies){ s.at(s.t + c.lease, look); return; } if(!r.ok || over===0) s.side(()=> take(k + 1)); });
        if(dies){ yield ms*s.R(); over = 2; s.free(Q); return; } yield ms; over = 1; s.free(Q); r.runs++; if(!r.ok){ r.ok = 1; r.end = s.t; } yield ['back', 'jobs', 'w' + i, 300];
      }; s.side(()=> take(0)); for(let k = 0; k < 40 && !r.ok; k++) yield 5000;
    }}); return out;
}
const solve = kKeep(c=>{
  const machines = c.who==='timer' ? 1 : c.n, busy = (c.who==='timer' && c.die ? 0 : c.rps*(c.who==='each' ? c.n : 1)*WORK/1000/SHOTS/machines); const q = run(Object.assign({}, c), 3000, 7, false).filter(r=> !r.bg), n = q.length;
  const o = Object.assign(kStats(q, c.rps), {busy, bad:0, never:q.filter(r=> !r.ok).length/n, twice:q.filter(r=> r.runs > 1).length/n, runs:q.reduce((s, r)=> s + r.runs, 0)/n});
  /* a night with everything due at midnight: the last one is done when all the work is through */
  const jobs = 1200; o.night = jobs*WORK/1000/SHOTS/machines; const T = q.filter(r=> r.end).map(r=> r.end - r.t0).sort((a, b)=> a - b); o.slow = T.length ? T[Math.floor(T.length*.99)] : NaN; return o;
});
function scene(c, tight){
  const N = [kPart('clock', 'cron', tight ? 'Clock' : 'The clock', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), row = c.who==='claim';
  N.push(kPart('jobs', row ? 'sql' : 'queue', row ? tight ? 'Jobs' : 'Table of jobs' : tight ? 'Reports' : 'Reports to make', 3.4, 0, row && c.lease ? {tag:tight ? '' : `Lease ${kMs(c.lease)}`} : {})); E.push(['clock', 'jobs']);
  const m = c.who==='timer' ? 1 : c.n; for(let i = 0; i < m; i++){ const dead = c.who==='timer' && c.die; N.push(kPart('w' + i, 'worker', tight ? 'M' + (i + 1) : 'Machine ' + (i + 1), ...kAt(6.4 + (i % 2)*.0, -1.6 + (i - (m - 1)/2)*2.5), Object.assign(m > 1 ? {small:1} : {}, dead ? {state:'dead', tag:'Down'} : {tag:tight || i < m - 1 ? '' : kPct(M.busy) + ' busy', low:m > 1 ? 1 : 0, state:M.busy > .9 ? 'hot' : 'ok'}))); E.push(['jobs', 'w' + i]); } return {nodes:N, edges:E};
}
const fine = v=> v > 0 && v < .1 ? (v*100).toFixed(1) + '%' : kPct(v), like = (c, o)=> solve(Object.assign({}, c, o)), min = s=> s >= 5400 ? (s/3600).toFixed(1) + ' hours' : s >= 60 ? Math.round(s/60) + ' min' : Math.round(s) + ' s';
/* how many jobs are waiting while 1,200 are worked off: all at midnight, or spread over ten minutes of start times */
function hill(c){ const m = c.n*SHOTS*1000/WORK, R = kRand(3), A = c.peak===2 ? Array.from({length:1200}, ()=> R()*3*3600) : new Array(1200).fill(0), pts = [], W0 = 210, H = 70, top = 1200, end = 3*3600; let left = 0, k = 0; A.sort((a, b)=> a - b); for(let t = 0; t <= end; t += 60){ while(k < A.length && A[k] <= t){ left++; k++; } pts.push([t, left]); left = Math.max(0, left - m*60); }
  return {most:Math.max(...pts.map(p=> p[1])), svg:`<svg viewBox="0 0 ${W0} ${H + 14}" class="st-plot"><path class="ax" d="M0 ${H}H${W0}"/><path class="ln" d="M${pts.map(([t, v])=> (t/end*W0).toFixed(1) + ' ' + (H - v/top*(H - 6)).toFixed(1)).join('L')}"/><text x="0" y="${H + 12}">midnight</text><text x="${W0}" y="${H + 12}" text-anchor="end">3:00</text></svg>`}; }
const PANELS = {
  fate:(c, M)=> ['Out of all reports', kBars([['Never made', M.never], ['Made twice', M.twice]].map(([t, v])=> [t, v, fine(v), v > .001 ? 'bad' : 'good'])) + kRow('Machines with the clock', c.who==='claim' ? 'does not matter' : c.who==='each' ? c.n : 1) + kRow('Somebody notices', M.never > .5 ? 'the customer' : 'nothing to notice', M.never > .5 ? 'bad' : 'good')],
  claim:()=> ['One row for each job', kRow('job', '512, report for Ada') + kRow('due', '00:00') + kRow('taken by', 'machine 2', 'good') + kRow('Two want it', 'only one changes it') + kRow('The other', 'takes the next one')],
  lease:(c)=> ['Free again after', kBars([30000, 60000, 120000].map(v=>{ const X = like(c, {lease:v, die:1}); return [kMs(v), X.twice, fine(X.twice) + ' twice', X.twice > .01 ? 'bad' : 'good', v===c.lease]; })) + kRow('A report takes', '20 s, some a minute') + kRow('If a machine dies', c.lease ? `another waits ${kMs(c.lease)}` : 'the job is lost', c.lease ? 'good' : 'bad')],
  beat:(c, M)=> ['Still working', kRow('Every 5 seconds', '“I am still here”') + kRow('The lease', 'starts again') + kRow('Silent for ' + kMs(c.lease || 30000), 'free for others') + kRow('Never made', fine(M.never), M.never ? 'bad' : 'good') + kRow('Made twice', fine(M.twice), M.twice > .001 ? 'bad' : 'good')],
  night:(c, M)=> [c.peak===2 ? '1,200 reports, spread over the night' : '1,200 reports, all at midnight', hill(c).svg + kRow('At once', c.n*SHOTS) + kRow(c.peak===2 ? 'Waiting at most' : 'The last is done after', c.peak===2 ? hill(c).most : min(M.night), c.peak===2 ? 'good' : 'bad')],
  sum:(c, M)=> ['The whole design', kRow('Jobs', 'rows in a table') + kRow('Never made', fine(M.never), 'good') + kRow('Made twice', fine(M.twice), 'good') + kRow('A machine dies', `30 s, then another`) + kRow('Machines', c.n)],
};
SD_LIVE['job-scheduling'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'it is time'], ['up', 'a machine takes it'], ['fail', 'taken again']], slow:.1,
  cards:(c, M)=> [{k:'never', t:'Never made', v:M.never, fmt:fine, tone:M.never > .0005 ? 'bad' : 'good'}, {k:'twice', t:'Made twice', v:M.twice, fmt:fine, tone:M.twice > .001 ? 'bad' : 'good'}, {k:'busy', t:'Machines busy', v:M.busy, fmt:kPct, tone:M.busy > .9 ? 'bad' : 'good'}, {k:'runs', t:'Work for 100 reports', v:M.runs, fmt:v=> Math.round(v*100) + ' runs', tone:M.runs > 1.05 ? 'warm' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Reports', v=> Math.round(v*60) + ' a minute'], ['who', 'Who starts a job', v=> ({timer:'one machine with a clock', each:'every machine', claim:'who takes the row'})[v]], ['n', 'Machines'], ['die', 'Machines', v=> v ? 'die now and then' : 'never die'], [c=> c.who==='claim' ? c.lease : null, 'Free again after', v=> v ? kMs(v) : 'never'], ['beat', '“Still working”', v=> v ? 'every 5 s' : 'no'], ['peak', 'Reports are due', v=> v===2 ? 'spread over the night' : v ? 'all at midnight' : 'all day']], [['Never made', M=> M.never, fine, true], ['Made twice', M=> M.twice, fine, true], ['Machines busy', M=> M.busy, kPct, true]]),
  operate:{
    start:{die:1, n:3}, rps:[.05, .6], rate:'Reports', per:[60, 'a minute'], panels:[['fate', 'What happens'], ['lease', 'The lease'], ['night', 'Midnight']],
    segs:[{k:'who', t:'Who starts a job', o:[['timer', 'One clock'], ['each', 'Every machine'], ['claim', 'Who takes it']]}, {k:'n', t:'Machines', o:[[2, '2'], [3, '3'], [4, '4']]}, {k:'die', t:'Machines', o:[[0, 'Never die'], [1, 'Die sometimes']]}, {k:'lease', t:'Free again after', when:S=> S.who==='claim', o:[[0, 'Never'], [30000, '30 s'], [120000, '2 min']]}, {k:'beat', t:'“Still working”', when:S=> S.who==='claim' && S.lease, o:[[0, 'Not said'], [1, 'Every 5 s']]}],
    why(c, M){
      if(c.who==='timer') return c.die ? 'The one machine with the clock is down. No report starts, and **no error is written**, because nobody is there to write one.' : 'One machine, one clock. It works until the machine does not.';
      if(c.who==='each') return `All ${c.n} machines have the same clock, so each report is made **${c.n} times**. Ada gets ${c.n} mails.`;
      if(M.never > .0005) return `A machine took the job and died. The row still says “taken”, so nobody else touches it. **${fine(M.never)}** are never made.`;
      if(M.twice > .001) return `Some reports take longer than the lease of ${kMs(c.lease)}. The job becomes free while it is still being worked on, and **${fine(M.twice)}** are made twice.`;
      return `Each job is one row, and one machine takes it.${c.die ? ` If that machine goes silent, the job is free again after ${kMs(c.lease)}.` : ''} Machines are **${kPct(M.busy)}** busy.`;
    },
    goals:[
      {text:'Machines die. Make **every** report.', test:(c, M)=> c.die===1 && M.never < .0005, win:'Somebody else takes over.'},
      {text:'Every report, and **none twice**.', test:(c, M)=> c.die===1 && M.never < .0005 && M.twice < .001, win:'The lease knows the dead from the slow.'},
      {text:'The same with a lease of **30 seconds**.', test:(c, M)=> c.die===1 && c.lease===30000 && M.never < .0005 && M.twice < .001, win:'Who still says something keeps the job.'}],
  },
};
}
