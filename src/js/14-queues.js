/* 14-queues.js: the live chapter "Message queues". A print shop: taking an order takes 10 ms, preparing the print 400.
   Without a queue the shopper waits for both. With one, workers prepare prints at their own pace, and a job is only gone
   when a worker says that it is done. */
import { SD_LIVE } from './13s-story.js';
import { kBusyCard, kCards, kCurve, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, WEB = 12, TAKE = 10, JOB = 400, BACK = 2000, SPIKE = 600;
/* rps orders a second, w workers, q: a queue in between, ack: a job stays until it is reported done, crash: share of jobs
   whose worker dies on the way, once: a finished print is remembered by its order number, poison: share of files that can
   never be printed, dlq: after five tries a job is set aside, base: the everyday rate a rush goes back to */
const base = {rps:10, q:0, w:6, ack:0, crash:0, once:0, poison:0, dlq:0};
function run(c, n, seed, keep = true){
  let web, job; const J = {made:0, lost:0, twice:0, work:0, aside:0, tries:0, waits:[]};
  const q = kPlay({n, rate:c.rps, seed, keep, setup(s){ web = s.st('web', WEB); job = s.st('w', c.w); },
    *make(r, s){
      const from = 'q', bad = s.R() < c.poison;
      yield ['go', 'u', 'web', RTT/2];
      if(!c.q){ yield ['in', web, TAKE + s.exp(JOB), 'u']; yield ['back', 'u', 'web', RTT/2]; return; }
      yield ['in', web, TAKE, 'u']; yield ['go', 'web', 'q', 4, 'ask', 15];
      const t0 = s.t; let printed = 0;
      /* one try at the job; it comes back when its worker went silent */
      const tryJob = k=> s.side(function*(x){
        yield ['take', job, from]; if(k===1) J.waits.push([t0, s.t - t0]); J.tries++;
        yield ['go', from, 'w', 1, 'up', 40];
        const dies = s.R() < c.crash, half = dies && s.R() < .5, ms = c.once && printed ? 5 : s.exp(JOB);
        yield half ? ms*.5 : ms; J.work += half ? ms*.5 : ms; s.free(job);
        if(!half && !bad && !(c.once && printed)){ if(printed) J.twice++; else J.made++; printed = 1; }
        if(!dies && !bad){ if(c.ack) yield ['back', from, 'w', 1, 'res', 40]; return; }
        if(!c.ack){ if(!printed) J.lost++; return; }
        if(bad) yield ['back', from, 'w', 1, 'fail', 40];
        if(bad && c.dlq && k >= 5){ J.aside++; yield ['go', 'q', 'dlq', 40, 'fail']; return; }
        yield bad ? BACK/2 : BACK; if(s.on()) tryJob(k + 1);
      });
      tryJob(1);
      yield ['back', 'web', 'q', 4]; yield ['back', 'u', 'web', RTT/2];
    }});
  q.J = J; return q;
}
const solve = kKeep(c=>{
  const each = TAKE + (c.q ? 0 : JOB), webCap = WEB*1000/each, jobCap = c.w*1000/JOB, o = {webBusy:c.rps/webCap, jobCap, webCap, grow:0, lost:0, twice:0, aside:0, left:0};
  if(!c.q) return c.rps >= webCap ? Object.assign(o, {stuck:true, out:webCap, bad:0, busy:o.webBusy, cap:webCap}) : Object.assign(kStats(run(c, 12000, 7, false), c.rps), o, {busy:o.webBusy});
  const q = run(c, 9000, 7, false), J = q.J, T = q.filter(r=> !r.bg), sec = T[T.length - 1].t0/1000, late = J.waits.filter(x=> x[0] > sec*600), n = T.length;
  /* files that never print and are never set aside come back for ever: the work they make has no end */
  const again = c.poison && c.ack && !c.dlq, per = (1 - c.poison)*(1/(1 - (c.ack ? c.crash : 0))) + c.poison*(c.ack ? 5 : 1), busy = again ? Infinity : c.rps*per/jobCap;
  return Object.assign(kStats(T, c.rps), o, {busy, grow:Math.max(0, busy===Infinity ? c.rps - jobCap*.5 : c.rps - jobCap/per), never:!!again, lost:J.lost/n, twice:J.twice/n, aside:J.aside/n, jobWait:late.length && busy < 1 ? late.reduce((a, x)=> a + x[1], 0)/late.length : Infinity, tries:J.tries/n});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Shoppers', 0, tight && c.q && !c.off ? -1.15 : 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), low = tight && c.q ? 1.15 : 0;   /* on a phone the four stand in a zigzag */
  N.push(kPart('web', 'app', tight && c.q ? 'Web' : 'Web server', c.q ? 2.9 : 4, low, Object.assign(kLoad(M.webBusy), low ? {tag:''} : {}))); E.push(['u', 'web']); if(!c.q) return {nodes:N, edges:E};
  N.push(kPart('q', 'queue', tight ? 'Queue' : 'Print queue', 5.7, -low, {tag:M.grow ? `+${kN(M.grow)} a second` : 'keeps up', state:M.never ? 'over' : M.grow ? 'hot' : 'ok'})); E.push(['web', 'q']);
  N.push(kPart('w', 'worker', `Workers ×${c.w}`, 8.6, low, {n:Math.min(6, c.w), tag:M.busy >= 1 ? 'all busy' : kPct(M.busy) + ' busy', state:M.busy >= 1 ? 'hot' : kLoad(M.busy).state})); E.push(['q', 'w']);
  if(c.dlq){ N.push(kPart('dlq', 'queue', tight ? 'Set aside' : 'Set aside to look at', 5.9, 2.7 + low, {low:1, tag:kPct(M.aside) + ' of jobs'})); E.push(['q', 'dlq']); }
  return {nodes:N, edges:E};
}
/* a rush of ten minutes: jobs waiting during it and after, when orders are back to ten a second */
const rush = (c, M)=>{ const calm = 10, peak = Math.max(0, c.rps - M.jobCap)*SPIKE, rest = M.jobCap - calm; return {peak, drain:peak ? rest > 0 ? peak/rest : Infinity : 0}; };
const PANELS = {
  time:(c, M)=> ['What the shopper waits for', kRow('The way there and back', RTT + ' ms') + kRow('Take the order', TAKE + ' ms') + kRow('Prepare the print', c.q ? 'later' : JOB + ' ms', c.q ? 'good' : 'bad') + kRow('Web server can take', kN(M.webCap) + '/s', M.webBusy >= 1 ? 'bad' : 'good')],
  rush:(c, M)=>{ const R = rush(c, M), end = SPIKE + (isFinite(R.drain) ? R.drain : 0), span = Math.max(1200, end*1.05), P = [[0, 0], [SPIKE, R.peak], [end, isFinite(R.drain) ? 0 : R.peak], [span, isFinite(R.drain) ? 0 : R.peak]];
    return ['Jobs waiting: a 10-minute rush', (R.peak ? kCurve(P.map(([a, b])=> [a, b || .001]), null, 'start', Math.round(span/60) + ' min') : '') + kRow('Most in line', kN(R.peak)) + kRow('Empty again after', R.peak ? isFinite(R.drain) ? Math.round(end/60) + ' min' : 'never' : 'no line', isFinite(R.drain) ? 'good' : 'bad') + kRow('Orders refused', '0', 'good')]; },
  safe:(c, M)=> ['Of 1,000 orders', kRow('Never printed', kN(M.lost*1000), M.lost > .001 ? 'bad' : 'good') + kRow('Printed twice', kN(M.twice*1000), M.twice > .001 ? 'bad' : 'good') + kRow('Workers that died', kN(c.crash*1000)) + (c.dlq ? kRow('Set aside', kN(M.aside*1000)) : '')],
  poison:(c, M)=> ['Files that can never print', kRow('Of 1,000 orders', kN(c.poison*1000)) + kRow('Tries for each', c.dlq ? '5, then aside' : 'no end', c.dlq ? 'good' : 'bad') + kRow('Workers needed', M.never ? 'more every minute' : (M.busy*c.w).toFixed(1), M.never ? 'bad' : 'good') + kRow('Workers there', c.w)],
  sum:(c, M)=> ['The whole design', kRow('Orders', kN(c.rps) + '/s') + kRow('Shoppers wait', kMs(M.p50), 'good') + kRow('A print starts after', kMs(M.jobWait)) + kRow('Lost or doubled', kN((M.lost + M.twice)*1000) + ' of 1,000', M.lost + M.twice > .001 ? 'bad' : 'good')],
};
SD_LIVE.queues = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:12, legend:[['up', 'a job'], ['fail', 'failed']], warm:()=> 2500,
  cards:(c, M)=> kCards(M, c.q ? [{k:'busy', t:'Workers busy', v:Math.min(1, M.busy), fmt:kPct, tone:M.busy >= 1 ? 'bad' : M.busy >= .8 ? 'warm' : 'good'}, {k:'lost', t:'Prints lost', v:M.lost, fmt:kPct, tone:M.lost > .001 ? 'bad' : 'good'}] : [kBusyCard(M.busy, 'Web server busy'), {k:'lost', t:'Prints lost', v:0, fmt:kPct, tone:'good'}]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Orders', v=> kN(v) + '/s'], ['q', 'Prints are prepared', v=> v ? 'later, by workers' : 'while they wait'], [c=> c.q ? c.w : null, 'Workers'], ['ack', 'A job is gone when', v=> v ? 'reported done' : 'handed out'], ['once', 'Order numbers', v=> v ? 'remembered' : 'not checked'], ['crash', 'Workers that die', kPct], ['poison', 'Broken files', kPct], ['dlq', 'After five tries', v=> v ? 'set aside' : 'try again']], [['Half answered in', M=> M.stuck ? Infinity : M.p50, v=> v===Infinity ? 'no limit' : kMs(v), true], ['Prints lost', M=> M.lost, kPct, true], ['Printed twice', M=> M.twice, kPct, true], ['Line grows by', M=> M.grow, v=> kN(v) + '/s', true]]),
  operate:{
    start:{rps:10, crash:.05}, rps:[2, 100], rate:'Orders', counts:[{k:'w', t:'Workers', unit:'worker', most:48, when:S=> S.q}],
    segs:[{k:'q', t:'Prints are prepared', o:[[0, 'While they wait'], [1, 'Later']]}, {k:'ack', t:'A job is gone when', when:S=> S.q, o:[[0, 'Handed out'], [1, 'Reported done']]}, {k:'once', t:'Remember finished orders', when:S=> S.q && S.ack, o:[[0, 'No'], [1, 'Yes']]}, {k:'crash', t:'Workers that die on a job', when:S=> S.q, o:[[0, 'None'], [.05, '5%'], [.2, '20%']]}, {k:'poison', t:'Files that never print', when:S=> S.q, o:[[0, 'None'], [.02, '2%']]}, {k:'dlq', t:'After five tries', when:S=> S.q && S.ack, o:[[0, 'Try again'], [1, 'Set aside']]}],
    panels:[['time', 'Waiting'], ['rush', 'A rush'], ['safe', 'Lost, twice']],
    why(c, M){
      if(!c.q) return M.stuck ? `Each order keeps the web server busy for ${TAKE + JOB} ms, so it can take **${kN(M.webCap)}** a second. ${kN(c.rps)} arrive, and shoppers stand in line for a print they do not even need yet.` : `Shoppers wait for the print to be prepared: most of their **${kMs(M.p50)}** is that. The web server can take only ${kN(M.webCap)} orders a second.`;
      if(M.never) return 'Broken files fail, come back, and fail again, for ever. There are more of them every minute, until workers do nothing else.';
      const s = `Shoppers wait **${kMs(M.p50)}**, whatever the workers do. `;
      if(M.grow) return s + `But ${c.w} workers finish **${kN(M.jobCap)}** jobs a second and more arrive. The line grows by ${kN(M.grow)} a second: fine for a rush, not for ever.`;
      if(M.lost > .001) return s + `A job is taken off the queue the moment it is handed out, so when its worker dies, nobody knows about it. **${kPct(M.lost)}** of prints are never made.`;
      if(M.twice > .001) return s + `A worker that dies after printing cannot report it, so the job comes back. **${kPct(M.twice)}** are printed twice.`;
      return s + `The workers are ${kPct(M.busy)} busy and a print starts after ${kMs(M.jobWait)}. Nothing is lost and nothing is printed twice.`;
    },
    goals:[
      {text:'Take **50** orders a second and answer half of the shoppers in under **100 ms**.', test:(c, M)=> c.rps >= 50 && !M.stuck && M.p50 < 100, win:'The shopper waits for the order. The print can wait for a worker.'},
      {text:'Still at 50 or more: stop the line from **growing**.', test:(c, M)=> c.rps >= 50 && c.q===1 && M.busy < 1, win:'A queue hides a lack of workers for a while. Not for ever.'},
      {text:'Workers die on **5%** of jobs or more. Lose **no** print.', test:(c, M)=> c.q===1 && c.crash >= .05 && M.lost < .001 && !M.never && c.rps >= 10, win:'Gone only when done. That means some jobs are done twice.'},
      {text:'And print **nothing twice**.', test:(c, M)=> c.q===1 && c.crash >= .05 && M.lost < .001 && M.twice < .001 && M.busy < 1, win:'At least once, plus a memory of what is done, is as good as exactly once.'}],
  },
};
}
