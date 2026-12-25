/* 14-bloom-filters.js: the live chapter "Bloom filters". Discount codes are checked, most of them guessed by bots. A real
   filter of 20,000 codes is built here; its false alarms are counted, not computed. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kBusyCard, kDiff, kDots, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, DW = 8, DMS = 8, SET = 20000, REAL = 1e6, SCALE = REAL/SET;
/* good: codes asked for that exist; b: bits for each code when the filter was built (0: no filter); codes: codes now, against
   when it was built; gone: share of the codes that were deleted since, whose marks are still there */
const base = {rps:500, good:.9, b:0, codes:1, gone:0};
const mix = x=>{ x = Math.imul(x ^ x >>> 16, 0x45d9f3b); x = Math.imul(x ^ x >>> 16, 0x45d9f3b); return (x ^ x >>> 16) >>> 0; };
const spots = (x, m, k)=>{ const a = mix(x*2 + 1), b = mix(x + 0x9e3779b9) | 1, S = []; for(let i = 0; i < k; i++) S.push((a + Math.imul(i, b) >>> 0) % m); return S; };
/* the best number of marks for so many bits; more than eight would only cost time */
const marks = b=> Math.min(8, Math.max(1, Math.round(b*Math.LN2)));
/* a real filter: SET codes when it was built, more later; then 40,000 codes nobody ever made are asked for */
const filter = kKeep(({b, codes})=>{
  const m = SET*b, k = marks(b), F = new Uint8Array(m); for(let i = 0; i < SET*codes; i++) spots(i + 1, m, k).forEach(p=>{ F[p] = 1; });
  let on = 0, yes = 0; F.forEach(v=>{ on += v; }); for(let i = 0; i < 40000; i++) if(spots(5e6 + i, m, k).every(p=> F[p])) yes++; return {full:on/m, wrong:yes/40000, k};
});
const facts = c=> c.b ? filter({b:c.b, codes:c.codes}) : {full:0, wrong:1, k:0};
/* which questions reach the disk: real codes, false alarms, and codes that were deleted but still have their marks */
const reach = c=>{ const g = c.good*(1 - c.gone), old = c.good*c.gone; return {g, old:old, wrong:(1 - c.good)*facts(c).wrong}; };
function run(c, n, seed, keep = true){
  let D; const f = facts(c), p = reach(c); return kPlay({n, rate:c.rps, seed, keep, look:3.5, setup(s){ D = s.st('db', DW); },
    *make(r, s){
      const u = s.R(), real = u < p.g, look = real || u < p.g + p.old || s.R() < f.wrong; yield ['go', 'u', 'app', RTT/2, 'req'];
      if(c.b){ yield ['go', 'app', 'bf', .01, 'ask']; yield ['back', 'app', 'bf', .01, look ? 'res' : 'fail']; }
      if(look){ yield ['go', 'app', 'db', .5, real ? 'ask' : 'up']; yield ['in', D, s.exp(DMS), 'app', real ? 'ask' : 'up']; yield ['back', 'app', 'db', .5, real ? 'res' : 'fail']; } yield ['back', 'u', 'app', RTT/2, real ? 'res' : 'fail'];
    }});
}
const solve = kKeep(c=>{
  const f = facts(c), p = reach(c), disk = c.rps*(p.g + p.old + p.wrong), busy = disk*DMS/1000/DW, o = {busy, disk, wrong:c.b ? f.wrong : NaN, full:f.full, k:f.k, use:p.g/(p.g + p.old + p.wrong), mb:c.b*REAL/8/1e6, saved:1 - disk/c.rps, cap:c.rps/busy, bad:0};
  if(busy >= 1) return Object.assign(o, {stuck:true, out:o.cap}); return Object.assign(kStats(run(c, 14000, 7, false), c.rps), o);
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Buyers' : c.good < .5 ? 'Buyers and bots' : 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('app', 'app', tight ? 'Shop' : 'Shop server', 3.4, 0), kPart('db', 'sql', tight ? 'Codes' : 'Codes on disk', 7.2, .6, kLoad(M.busy))); E.push(['u', 'app'], ['app', 'db']);
  if(c.b){ N.push(kPart('bf', 'guard', tight ? 'Filter' : 'Bloom filter', ...kAt(4.1, -3.3), {small:1, state:M.full > .75 ? 'warm' : 'ok', tag:kPct(M.full) + ' marked'})); E.push(['app', 'bf']); } return {nodes:N, edges:E};
}
/* a small real filter to look at: 192 bits, as full as the big one, and the marks of one code */
function grid(c, ask){
  const m = 192, k = facts(c).k, F = new Uint8Array(m), n = Math.round(m/c.b*c.codes); for(let i = 0; i < n; i++) spots(i + 1, m, k).forEach(p=>{ F[p] = 1; }); const S = ask==null ? [] : spots(ask, m, k); let h = '';
  for(let i = 0; i < m; i++){ const x = (i % 24)*8.75, y = Math.floor(i/24)*9.5, me = S.includes(i); h += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="7" height="7" rx="1.5" class="${me ? F[i] ? 'warm' : 'bad' : F[i] ? '' : 'soft'}"/>`; }
  return {h:`<svg viewBox="0 0 210 76" class="st-plot">${h}</svg>`, hit:S.filter(p=> F[p]).length, k};
}
/* a code nobody made, for the picture: most of its places are marked by others, not all */
const MISS = (()=>{ for(let a = 7000000;; a++) if(grid({b:10, codes:1}, a).hit===5) return a; })(), few = v=> v > 0 && v < .001 ? 'under 0.1%' : kPct(v);
const PANELS = {
  disk:(c, M)=> ['Looks on the disk', kRow('Codes to check', kN(c.rps) + '/s') + kRow('They exist', kPct(c.good*(1 - c.gone))) + kRow('Looks on the disk', kN(M.disk) + '/s') + kRow('The disk can', kN(DW*1000/DMS) + '/s') + kRow('Looks for nothing', kPct(1 - M.use), M.use < .5 ? 'bad' : '')],
  how:(c)=>{ const G = grid(c, 1); return ['Code “MAY-10” is added', G.h + kRow('Scrambled', G.k + ' ways') + kRow('That gives', G.k + ' places') + kRow('Marked there', G.k + ' bits') + kRow('The code itself', 'is not kept')]; },
  ask:(c, M)=>{ if(!c.b) return PANELS.disk(c, M); const G = grid(c, MISS); return ['A bot asks for “XQ-77”', G.h + kRow('Places marked', `${G.hit} of ${G.k}`) + (G.hit < G.k ? kRow('So it was', 'never added', 'good') + kRow('Look on the disk?', 'no need', 'good') : kRow('So it was', 'maybe added', 'bad') + kRow('Look on the disk?', 'yes', 'bad'))]; },
  size:(c)=> ['False alarms', kBars([4, 6, 8, 10, 16].map(b=>{ const f = filter({b, codes:1}); return [`${b} bits a code`, f.wrong, few(f.wrong), f.wrong > .05 ? 'bad' : 'good', b===c.b]; })) + kRow('Memory for a million', (c.b*REAL/8/1e6).toFixed(1) + ' MB') + kRow('The codes themselves', '12 MB')],
  fill:(c, M)=>{ if(!c.b) return PANELS.disk(c, M); const G = grid(c, null); return [c.codes > 1 ? 'Four times the codes planned' : 'As many codes as planned', G.h + kRow('Bits marked', kPct(M.full), M.full > .7 ? 'bad' : '') + kRow('False alarms', kPct(M.wrong), M.wrong > .05 ? 'bad' : 'good') + kRow('Looks on the disk', kN(M.disk) + '/s')]; },
  gone:(c, M)=> ['Codes that ran out', kRow('Deleted', kPct(c.gone) + ' of all') + kRow('Their marks', 'are still there', 'bad') + kRow('Others use them too', 'so they stay') + kRow('Looks for nothing', kPct(1 - M.use), M.use < .6 ? 'bad' : '') + kRow('What helps', 'build it new')],
  sum:(c, M)=> ['The whole design', kRow('Bits for a code', c.b) + kRow('Memory', M.mb.toFixed(1) + ' MB') + kRow('False alarms', kPct(M.wrong)) + kRow('“Never added” wrong', 'never', 'good') + kRow('Never reach the disk', kPct(M.saved), 'good')],
};
SD_LIVE['bloom-filters'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'a real code'], ['up', 'looks for nothing'], ['fail', 'no such code']], slow:14,
  cards:(c, M)=> [{k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, kBusyCard(M.busy, 'Disk busy'), {k:'saved', t:'Never reach the disk', v:M.saved, fmt:kPct, tone:M.saved > .5 ? 'good' : ''}, {k:'wrong', t:'False alarms', v:M.wrong, fmt:v=> isFinite(v) ? kPct(v) : '–', tone:M.wrong > .05 ? 'bad' : c.b ? 'good' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Codes to check', v=> kN(v) + '/s'], ['good', 'Real codes', kPct], ['b', 'Bits for a code', v=> v || 'no filter'], ['codes', 'Codes', v=> kN(v*REAL)], ['gone', 'Codes that ran out', kPct]], [['Disk looks', M=> M.disk, v=> kN(v) + '/s', true], ['False alarms', M=> M.wrong, kPct, true], ['Disk busy', M=> M.busy, kPct, true], kP99]),
  operate:{
    start:{rps:4000, good:.1}, rps:[200, 20000], rate:'Codes to check', panels:[['ask', 'One question'], ['size', 'How many bits'], ['fill', 'How full']],
    segs:[{k:'good', t:'Codes that exist', o:[[.02, '2%'], [.1, '10%'], [.9, '90%']]}, {k:'b', t:'Bits for each code', o:[[0, 'No filter'], [4, '4'], [10, '10'], [40, '40']]}, {k:'codes', t:'Codes since it was built', o:[[1, 'As planned'], [4, '4 times']]}, {k:'gone', t:'Codes that ran out', o:[[0, 'None'], [.5, 'Half']]}],
    why(c, M){
      if(!c.b) return `Every code is looked up on the disk, also the ${kPct(1 - c.good)} that do not exist. That is **${kN(M.disk)}** looks a second, and the disk can do ${kN(DW*1000/DMS)}.`;
      if(c.good > .5) return `Most codes exist, so the filter says “maybe” nearly every time, and the disk is asked anyway. A filter saves work only when **most answers are no**.`;
      if(M.wrong > .1) return `${kPct(M.full)} of the bits are marked. Then a code that nobody made finds all its places marked in **${kPct(M.wrong)}** of the cases, and the disk is asked for nothing.${c.codes > 1 ? ' The filter was built for a quarter of these codes.' : ''}`;
      return `The filter needs ${M.mb.toFixed(1)} MB of memory and keeps **${kPct(M.saved)}** of the questions away from the disk. One in ${kN(1/Math.max(M.wrong, 1e-5))} wrong codes slips through${c.gone ? ', and codes that ran out are still looked up' : ''}.`;
    },
    goals:[
      {text:'Bring the disk **below 60%** with bots at work.', test:(c, M)=> c.rps >= 4000 && c.good <= .1 && M.busy < .6, win:'Most of the wrong codes never got past the filter.'},
      {text:'Get **four times** the codes, and see the false alarms rise above 30%.', test:(c, M)=> c.codes===4 && M.wrong > .3, win:'A full filter says “maybe” to everybody.'},
      {text:'With four times the codes, stay **below 10%** false alarms.', test:(c, M)=> c.codes===4 && c.b > 0 && M.wrong < .1, win:'More bits to start with. You have to plan for the growth.'},
      {text:'Find a case where the filter saves **almost nothing**.', test:(c, M)=> c.b > 0 && M.saved < .15, win:'When most answers are yes, the filter is just one more step.'}],
  },
};
}
