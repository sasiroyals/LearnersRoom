/* 14-consistency-models.js: the live chapter "Consistency models". A visit looks at a page three times. Every copy shows what it
   knew a moment ago, so old, missing and backwards answers are counted, not assumed. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const LOOKS = 3, PAUSE = 400, NEAR = 5, FAR = 60, READ = 4, WL = 2, WC = 4, NEWS = 1500, WROTE = .1, SURE = .1;
/* lag: how far the second copy is behind; how: the promise. any: whatever a copy says; own: who wrote reads from the main copy;
   fwd: never older than what this phone has seen; new: always from the main copy; mix: only one look in ten needs the newest */
const base = {rps:100, lag:20, how:'any'};
const share = c=> c.how==='new' ? 1 : c.how==='mix' ? SURE : c.how==='own' ? WROTE : 0;
function run(c, n, seed, keep = true){
  let L, C; const lag = [20, c.lag];
  return kPlay({n, rate:c.rps, seed, keep, look:10, setup(s){ L = s.st('lead', WL); C = [s.st('c0', WC), s.st('c1', WC)]; },
    *make(r, s){
      const wrote = s.R() < WROTE; let seen = -1, own = -1; r.wrote = wrote ? 1 : 0; r.T = [];
      if(wrote){ yield ['go', 'u', 'lead', FAR, 'up']; own = s.t; yield ['back', 'u', 'lead', FAR]; yield PAUSE/4; }
      for(let k = 0; k < LOOKS; k++){
        if(k) yield PAUSE; const t0 = s.t, sees = i=> s.t + NEAR - lag[i]*(.9 + .2*s.R());
        let i = s.R() < .5 ? 0 : 1; const need = c.how==='new' || c.how==='own' && wrote || c.how==='mix' && s.R() < SURE;
        if(!need && (c.how==='fwd' || c.how==='mix')){ const ok = j=> Math.floor((s.t + NEAR - lag[j]*1.1)/NEWS) >= seen && s.t + NEAR - lag[j]*1.1 >= own; if(!ok(i)) i = 1 - i; if(!ok(i)) i = 2; }
        const main = need || i===2, S = main ? L : C[i], id = S.id, d = main ? FAR : NEAR, till = main ? Infinity : sees(i);
        yield ['go', 'u', id, d, 'ask']; const v = Math.floor((main ? s.t : till)/NEWS), now = Math.floor(s.t/NEWS); yield ['in', S, READ, 'u', 'ask'];
        const old = v < now, back = v < seen, gone = wrote && !main && till < own; if(old) r.old = (r.old || 0) + 1; if(back) r.back = 1; if(gone) r.gone = 1; seen = Math.max(seen, v);
        yield ['back', 'u', id, d, back || gone ? 'fail' : old ? 'wait' : 'res']; r.T.push(s.t - t0);
      }
    }});
}
const solve = kKeep(c=>{
  const load = c.rps*LOOKS, lead = (load*share(c) + c.rps*WROTE)*READ/1000/WL, cap = c.rps/lead, X = {lead, copy:load*(1 - share(c))*READ/1000/WC/2, cap};
  if(lead >= 1) return Object.assign(X, {stuck:true, old:0, back:0, gone:0, bad:0, out:cap, p50:Infinity});
  const q = run(c, 6000, 7, false).filter(r=> !r.bg && r.t0 > 6000), T = q.flatMap(r=> r.T).sort((a, b)=> a - b), w = q.filter(r=> r.wrote), S = (a, f)=> a.reduce((s, r)=> s + (f(r) || 0), 0)/(a.length || 1);
  return Object.assign(kStats(q, c.rps), X, {avg:T.reduce((s, v)=> s + v, 0)/T.length, p50:T[T.length >> 1], p99:T[Math.floor(T.length*.99)], old:S(q, r=> r.old)/LOOKS, back:S(q, r=> r.back), gone:S(w, r=> r.gone)});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Phones', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('c0', 'sql', 'Copy 1', ...kAt(3.2, -2.2), {small:1}), kPart('c1', 'sql', 'Copy 2', ...kAt(3.6, 1.6), Object.assign({small:1, low:1}, c.lag > 100 ? {state:'warm', tag:tight ? 'Behind' : kMs(c.lag) + ' behind'} : {})), kPart('lead', 'sql', tight ? 'Main' : 'Main copy', ...kAt(7, -.9), M.lead > .02 ? Object.assign(kLoad(M.lead), tight && M.lead < 1 ? {tag:''} : {}) : {}));
  E.push(['u', 'c0'], ['u', 'c1'], ['u', 'lead'], ['lead', 'c0', 'dash'], ['lead', 'c1', 'dash']); return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), WAYS = [['Anything', 'any'], ['Own changes', 'own'], ['Never backwards', 'fwd'], ['Always newest', 'new']];
const PANELS = {
  copies:(c)=> ['Who knows what?', kRow('Main copy', 'everything') + kRow('Copy 1', '20 ms ago') + kRow('Copy 2', kMs(c.lag) + ' ago', c.lag > 100 ? 'bad' : '') + kRow('To a copy', kMs(2*NEAR)) + kRow('To the main copy', kMs(2*FAR))],
  back:(c, M)=> ['Three looks in a row', kRow('Copy 1 says', '2 : 1') + kRow('Copy 2 says', c.lag > 100 ? '1 : 1' : '2 : 1', c.lag > 100 ? 'bad' : 'good') + kRow('Then the phone', c.how==='any' || c.how==='own' ? 'shows it' : 'asks another', c.how==='any' || c.how==='own' ? c.lag > 100 ? 'bad' : '' : 'good') + kRow('Visits that go backwards', kPct(M.back), M.back > .01 ? 'bad' : 'good') + kRow('Looks that are old', kPct(M.old), M.old > .1 ? 'bad' : '')],
  own:(c, M)=> ['I wrote something', kRow('One visit in ten', 'writes first') + kRow('They look again at', c.how==='any' ? 'any copy' : c.how==='fwd' || c.how==='mix' ? 'a copy that has it' : 'the main copy') + kRow('Do not see it', kPct(M.gone), M.gone > .01 ? 'bad' : 'good') + kRow('Others go backwards', kPct(M.back), M.back > .01 ? 'bad' : 'good')],
  ways:(c)=> ['The same visits, four promises', kBars(WAYS.map(([t, how])=>{ const X = like(c, {how}); return [t, X.stuck ? 400 : X.avg, X.stuck ? 'overload' : kMs(X.avg), X.stuck ? 'bad' : '', c.how===how]; })) + kRow('Now: old answers', kPct(solve(c).old))],
  load:(c, M)=> ['The main copy', kBars([['Anything', 'any'], ['Newest, if needed', 'mix'], ['Always newest', 'new']].map(([t, how])=>{ const v = like(c, {how}).lead; return [t, v, kPct(v), v >= 1 ? 'bad' : '', c.how===how]; })) + kRow('Looks', kN(c.rps*LOOKS) + '/s') + kRow('It can answer', kN(1000*WL/READ) + '/s')],
  sum:(c, M)=> ['The whole design', kRow('Paying, last seat', 'newest') + kRow('My own changes', 'I see them') + kRow('Scores, comments', 'never backwards') + kRow('Number of views', 'anything') + kRow('A look takes', kMs(M.avg), 'good')],
};
SD_LIVE['consistency-models'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'looks'], ['up', 'writes'], ['fail', 'older than before']], slow:7,
  cards:(c, M)=> [{k:'avg', t:'A look takes', v:M.stuck ? NaN : M.avg, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : M.avg > 100 ? 'warm' : 'good'}, {k:'old', t:'Old answers', v:M.old, fmt:kPct, tone:M.old > .1 ? 'warm' : 'good'}, {k:'back', t:'Go backwards', v:M.back, fmt:kPct, tone:M.back > .01 ? 'bad' : 'good'}, {k:'gone', t:'Own change missing', v:M.gone, fmt:kPct, tone:M.gone > .01 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Visits', v=> kN(v) + '/s'], ['lag', 'Copy 2 is behind', kMs], ['how', 'The promise', v=> ({any:'none', own:'you see your own changes', fwd:'never backwards', new:'always the newest', mix:'newest where it matters'})[v]]], [['A look takes', M=> M.stuck ? Infinity : M.avg, v=> isFinite(v) ? kMs(v) : 'no limit', true], ['Go backwards', M=> M.stuck ? null : M.back, kPct, true], ['Own change missing', M=> M.stuck ? null : M.gone, kPct, true], ['Old answers', M=> M.stuck ? null : M.old, kPct, true], ['Main copy busy', M=> M.lead, kPct, true]]),
  operate:{
    start:{lag:3000}, rps:[20, 400], rate:'Visits', panels:[['ways', 'Compare'], ['back', 'Backwards'], ['load', 'Main copy']],
    segs:[{k:'lag', t:'Copy 2 is behind', o:[[20, '20 ms'], [3000, '3 s']]}, {k:'how', t:'The promise', o:[['any', 'None'], ['own', 'Own changes'], ['fwd', 'Never backwards'], ['new', 'Always newest'], ['mix', 'Newest if needed']]}],
    why(c, M){
      if(M.stuck) return `All ${kN(c.rps*LOOKS)} looks a second go to the main copy. It can answer ${kN(1000*WL/READ)}. The two copies beside it **have nothing to do**.`;
      if(c.how==='any') return c.lag > 100 ? `Every look goes to any copy. **${kPct(M.back)}** of the visits see the score go backwards, and ${kPct(M.gone)} of those who wrote do not find it.` : 'Both copies are nearly up to date, so hardly anybody notices that nothing is promised.';
      if(c.how==='own') return `Who wrote something sees it. All others still get any copy, and **${kPct(M.back)}** of visits go backwards.`;
      if(c.how==='fwd') return `The phone says what it has seen, and a copy that is further behind is left out. **${kPct(M.old)}** of answers are still old, but never older than the last one.`;
      if(c.how==='new') return `Every answer is the newest. Each look goes the long way and takes **${kMs(M.avg)}**.`;
      return `One look in ten really needs the newest and goes to the main copy. The others stay near: **${kMs(M.avg)}** on average.`;
    },
    goals:[
      {text:'Copy 2 is behind. Let nobody go **backwards**.', test:(c, M)=> c.lag > 100 && !M.stuck && M.back < .001, win:'A promise about one phone is enough for that.'},
      {text:'The same, and a look takes **under 15 ms**.', test:(c, M)=> c.lag > 100 && M.back < .001 && M.gone < .001 && M.avg < 15, win:'Old answers are fine when they never contradict each other.'},
      {text:'Overload the main copy with **always newest**.', test:(c, M)=> c.how==='new' && !!M.stuck, win:'The strongest promise is the most expensive one.'}],
  },
};
}
