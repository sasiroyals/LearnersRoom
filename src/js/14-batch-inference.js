/* 14-batch-inference.js: the live chapter "Batch versus online inference". A million documents are to be summed up, on GPUs that people are using,
   too. Speeds come from aiServe, with small batches for people and full ones for work that nobody is watching. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiSec, kaiUsd } from './13u-live-ai.js';
import { AI_DAY } from './13u-live-find.js';
import { kAt, kBars, kDiff, kDots, kGate, kKeep, kLoad, kN, kOpen, kPart, kPct, kPlay, kRow } from './13u-live-kit.js';
import { AI_GPUS, aiServe } from './70-aisd-0-model.js';
{
const P = 2000, O = 200, PEAK = 400, FRONT = 250, SPARE = .1, JOB = 1e6;   /* tokens of a document, of a summary; questions a second in the busiest hour; how many documents a second somebody sends through the front door; what is kept free for people; documents */
const LIVE = aiServe({prompt:P, output:O, batch:16}), FULL = aiServe({prompt:P, output:O}), N = Math.ceil(PEAK/LIVE.rps/.7), CAP = N*LIVE.rps;
/* rps what people ask in a second; job: none, 'front' (like any question), 'line' (from a line, when there is room); clock: the time on the board; give: workers step back when people come; dead: a machine dies; rent: extra GPUs only for the job */
const base = {rps:380, job:'none', clock:'10:00', give:1, dead:0, rent:0};
/* what is left for the job on the machines that are there anyway */
const free = (rps, give)=> Math.max(0, 1 - rps/CAP - (give ? SPARE : 0));
const solve = kKeep(c=>{
  const quiet = c.rps <= PEAK/2, on = c.job==='line' && (quiet || !c.give), fr = on && !c.rent ? c.give ? free(c.rps, 1) : .7 : 0, doc = c.job==='front' ? FRONT : c.rent ? c.rent*FULL.rps : fr*N*FULL.rps;
  const people = c.rps/CAP, use = people + (c.job==='front' ? FRONT/CAP : fr), stuck = use >= 1, S = LIVE, wait = stuck ? NaN : S.prefill + S.step;
  /* a night: all hours in which people ask at most half of what they do in the busiest one */
  const night = AI_DAY.reduce((s, f)=> s + (f <= .5 ? free(PEAK*f, 1)*N*FULL.rps*3600 : 0), 0), hours = c.job==='none' ? 0 : doc ? JOB/doc/3600 : Infinity;
  const o = {people, use, busy:use, doc, hours, wait, night, free:fr, quiet, usd:c.job==='none' ? 0 : c.job==='front' ? JOB*kaiEach(LIVE) : c.rent ? JOB*kaiEach(FULL) : 0, bad:0};
  return stuck ? Object.assign(o, {stuck:true, come:c.rps + (c.job==='front' ? FRONT : 0), out:CAP*Math.min(1, (c.rps + 0)/CAP + .001)}) : o;
});
const thin = c=> Math.max(1, Math.round(c.rps/7)), Z = 40;
/* people come in at the front; documents through the front door, too, or out of the line. On the board one document stands for forty. */
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, H = 260, gen = LIVE.gen*1000, seats = M.stuck ? Math.max(3, Math.round(16*N/z*.72)) : 1e6; let G = null, W = null;
  return kPlay({n, rate:c.rps/z, seed, keep, setup(s){ G = s.st('gpu', seats); W = s.st('gw', 1e6); if(!keep || c.job==='none') return;
      const each = Z*1000/Math.max(1, M.doc), front = c.job==='front', own = c.rent ? 'own' : 'gpu', K = s.st(own, 1e6);
      if(M.doc) for(let i = 1; i*each < n*1000*z/c.rps + 9000; i++) s.at(i*each, ()=> s.side(function*(){
        if(front){ yield ['go', 'jobs', 'app', H, 'up']; yield ['go', 'app', 'gpu', H, 'up']; yield ['take', G, 'app']; yield gen; s.free(G); yield ['back', 'app', 'gpu', H, 'res']; yield ['back', 'jobs', 'app', H, 'res']; }
        else { yield ['go', 'line', 'wk', H, 'up']; yield ['go', 'wk', own, H, 'up']; yield ['in', K, 700, 'wk', 'up']; yield ['go', own, 'out', H, 'res']; } })); },
    *make(r, s){ yield ['go', 'u', 'app', H, 'req']; yield ['go', 'app', 'gpu', H, 'req']; yield ['take', G, 'app']; yield gen; s.free(G); yield ['back', 'app', 'gpu', H, 'res']; yield ['back', 'u', 'app', H, 'res']; }});
}
function scene(c, tight){
  const N0 = [kPart('u', 'client', 'People', ...kAt(0, -.6), {tag:c.clock})], E = []; if(c.off) return {nodes:N0, edges:E}; const M = solve(c), line = c.job==='line';
  N0.push(kPart('app', 'app', 'The service', ...kAt(3.1, -.6)), kPart('gpu', 'gpu', `${N} GPUs`, ...kAt(6.6, -.6), Object.assign({n:4}, kLoad(M.use), c.dead ? {tag:'one has died'} : {}))); E.push(['u', 'app'], ['app', 'gpu']);
  if(c.job==='front'){ N0.push(kPart('jobs', 'app', 'A big job', ...kAt(1.1, 2.4), {small:1, state:'warm', tag:FRONT + '/s'})); E.push(['jobs', 'app']); }
  if(line){ N0.push(kPart('line', 'queue', tight ? 'Line' : 'Documents', ...kAt(.8, 2.4), {tag:'1M'}), kPart('wk', 'worker', 'Workers', ...kAt(3.9, 2.4), {low:1, tag:M.doc ? Math.round(M.doc) + '/s' : 'waiting for night', state:M.doc ? 'ok' : 'warm'}), kPart('out', 'blob', 'Summaries', ...kAt(8.6, c.rent ? 1 : 1.9), {small:1})); E.push(['line', 'wk']);
    if(c.rent){ N0.push(kPart('own', 'gpu', `${c.rent} rented`, ...kAt(6.4, 3.4), {low:1, small:1, n:Math.min(3, c.rent), tag:'full batches'})); E.push(['wk', 'own'], ['own', 'out']); } else E.push(['wk', 'gpu'], ['gpu', 'out']); }
  return {nodes:N0, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), hours = h=> !isFinite(h) ? 'not yet' : h < 1 ? Math.round(h*60) + ' min' : h.toFixed(1).replace(/\.0$/, '') + ' h';
const day = h=> [['Midnight', AI_DAY[0]], ['4:00', AI_DAY[4]], ['8:00', AI_DAY[8]], ['Noon', AI_DAY[12]], ['20:00', AI_DAY[20]], ['23:00', AI_DAY[23]]].map(([t, f])=> [t, f, Math.round(PEAK*f) + '/s', f <= .5 ? 'good' : '']);
const PANELS = {
  live:(c, M)=> ['For people', kRow('Questions', kN(c.rps) + '/s') + kRow('GPUs', String(N)) + kRow('They are', kPct(M.people) + ' busy') + kRow('Side by side', LIVE.batch + ' answers') + kRow('Each gets', Math.round(LIVE.perUser) + ' tokens a second', 'good') + kRow('First token', kaiSec(M.wait), 'good')],
  front:(c, M)=> ['Through the front door', kBars([['People', c.rps, kN(c.rps) + '/s', 'good'], ['The job', FRONT, FRONT + '/s', 'bad'], ['They can do', CAP, Math.round(CAP) + '/s']]) + kRow('Together', M.stuck ? 'too much' : 'it fits', M.stuck ? 'bad' : 'good') + kRow('People', M.stuck ? 'wait in line with it' : 'notice nothing', M.stuck ? 'bad' : 'good') + kRow('It would cost', kaiUsd(JOB*kaiEach(LIVE)), 'warm')],
  day:()=> ['A day on these GPUs', kBars(day()) + kRow('Paid for', 'all 24 hours', 'warm') + kRow('Watching a summary', 'nobody', 'good')],
  line:(c, M)=> ['It waits its turn', kRow('Documents in the line', kN(JOB)) + kRow('Accepted', 'at once', 'good') + kRow('Now it is', c.clock) + kRow('The job does', M.doc ? Math.round(M.doc) + '/s' : 'nothing', M.doc ? 'good' : '') + kRow('GPUs', kPct(M.use) + ' busy') + kRow('People', M.stuck ? 'wait' : 'notice nothing', M.stuck ? 'bad' : 'good')],
  full:(c, M)=> ['Nobody is watching', kBars([['For people', LIVE.rps, LIVE.rps.toFixed(1) + '/s'], ['For the job', FULL.rps, FULL.rps.toFixed(1) + '/s', 'good']]) + kRow('Side by side', `${LIVE.batch} or ${FULL.batch}`) + kRow('Each gets', `${Math.round(LIVE.perUser)} or ${Math.round(FULL.perUser)} tokens/s`, 'warm') + kRow('A summary takes', kaiSec(FULL.gen)) + kRow('That matters to', 'nobody', 'good')],
  night:(c, M)=> ['One night', kRow('The job does', Math.round(M.doc) + '/s', 'good') + kRow('A million take', hours(M.hours), 'good') + kRow('A night has room for', kN(M.night), 'good') + kRow('More GPUs', 'none', 'good') + kRow('It costs more', '$0', 'good')],
  give:(c, M)=> ['People come early', kRow('They ask', kN(c.rps) + '/s') + kBars([['People', M.people, kPct(M.people), 'good'], ['The job', M.free, kPct(M.free), M.free ? 'bad' : '']]) + kRow('The job', c.give ? 'steps back' : 'does not stop', c.give ? 'good' : 'bad') + kRow('First token', M.stuck ? 'later and later' : kaiSec(M.wait), M.stuck ? 'bad' : 'good') + kRow('The rest', 'the next night')],
  dead:(c)=> ['A machine dies', kRow('Done so far', 'is in the store', 'good') + kRow('Lost', 'what it had in hand') + kRow('That is', 'about ' + FULL.batch + ' summaries') + kRow('They go', 'back into the line', 'good') + kRow('Twice?', 'the same file again', 'good') + kRow('One bad document', 'is set aside', 'warm')],
  price:(c, M)=> ['A million summaries', kBars([['Front door', JOB*kaiEach(LIVE), kaiUsd(JOB*kaiEach(LIVE)), 'bad', c.job==='front'], ['Rented GPUs', JOB*kaiEach(FULL), kaiUsd(JOB*kaiEach(FULL)), '', !!c.rent], ['Quiet hours', 0, '$0', 'good', c.job==='line' && !c.rent]]) + kRow('Rented, 3 GPUs', hours(JOB/3/FULL.rps/3600)) + kRow('At night', 'by the morning', 'good') + kRow('Needed in an hour?', 'then rent', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('People', 'always first', 'good') + kRow('First token', kaiSec(M.wait), 'good') + kRow('The job does', Math.round(M.doc) + '/s') + kRow('A million take', hours(M.hours), 'good') + kRow('GPUs', kPct(M.use) + ' busy', 'good') + kRow('It costs more', '$0', 'good')],
};
SD_LIVE['batch-inference'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'a document']], warm:()=> 6000,
  cards:(c, M)=> [{k:'wait', t:'People’s first token', v:M.wait, fmt:v=> isFinite(v) ? kaiSec(v) : 'never', tone:isFinite(M.wait) ? 'good' : 'bad'}, {k:'busy', t:'GPUs', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : ''}, {k:'doc', t:'Documents', v:M.doc, fmt:v=> v ? Math.round(v) + '/s' : 'none', tone:M.doc ? 'good' : ''}, {k:'hours', t:'A million take', v:M.hours, fmt:v=> v===0 ? '–' : hours(v), tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['clock', 'It is'], ['rps', 'People ask', v=> kN(v) + '/s'], ['job', 'The job', v=> ({none:'is not there yet', front:'uses the front door', line:'waits in a line'})[v]], ['give', 'When people come', v=> v ? 'the job steps back' : 'the job goes on'], ['dead', 'One machine', v=> v ? 'dies' : 'is replaced'], ['rent', 'Rented GPUs', kN]], [['GPUs', M=> M.use, v=> kPct(v) + ' busy', true], ['Documents', M=> M.doc, v=> v ? Math.round(v) + '/s' : 'none', false], ['People’s first token', M=> M.stuck ? null : M.wait, kaiSec, true]]),
  operate:{
    start:{job:'front', rps:300, clock:'your hour'}, rps:[20, 500], rate:'People ask', panels:[['front', 'The load'], ['full', 'The batches'], ['give', 'Who goes first'], ['price', 'The price']],
    counts:[{k:'rent', t:'Rented GPUs', least:0, most:12, when:S=> S.job==='line'}],
    segs:[{k:'job', t:'The job', o:[['none', 'Not there'], ['front', 'Front door'], ['line', 'In a line']]}, {k:'give', t:'When people come', when:S=> S.job==='line', o:[[1, 'It steps back'], [0, 'It goes on']]}],
    why(c, M){
      if(M.stuck) return `People need ${kPct(M.people)} of the GPUs, and the job takes the rest and more. **People wait** in a line behind documents that nobody is looking at.`;
      if(c.job==='none') return `People use **${kPct(M.people)}** of ${N} GPUs. The rest stands there and is paid for.`;
      if(c.job==='front') return `It fits just now, with the GPUs ${kPct(M.use)} busy. But the job runs in **small batches**, as if somebody were watching, and costs ${kaiUsd(M.usd)}.`;
      if(c.rent) return `${c.rent} rented GPUs do nothing else, with full batches. A million documents take **${hours(M.hours)}** and cost ${kaiUsd(M.usd)}, and people notice nothing.`;
      return M.doc ? `People use ${kPct(M.people)}, and the job takes **${kPct(M.free)}** that would stand idle. A million documents take ${hours(M.hours)} and cost nothing more.` : `People ask more than half of what they do in the busiest hour. So the job **waits** until it is quiet.`;
    },
    goals:[
      {text:'Run the job, and let **nobody wait**.', test:(c, M)=> c.job!=='none' && !M.stuck && M.doc > 0 && c.job!=='front', win:'It takes what is left, or gets its own.'},
      {text:'Do the million in **under half an hour**, for **no extra money**.', test:(c, M)=> M.hours < .5 && !c.rent && c.job==='line' && c.give && !M.stuck, win:'At night the GPUs are there anyway.'},
      {text:'It is the busy hour: **400 questions** a second, and the job must be done **in 3 hours**.', test:(c, M)=> c.rps >= 392 && M.hours < 3 && !M.stuck, win:'When it cannot wait, it needs machines of its own.'},
    ],
  },
};
}
