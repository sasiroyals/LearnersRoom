/* 14-fault-tolerance.js: the live chapter "Fault tolerance". A shop page asks a small service for the reviews. First that service
   fails now and then, then it gets slow, and the shop goes down with it, until it learns to give up. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, SHOP = 60, OWN = 10, REV = 10, WORK = 50, SLOW = 500, FLAKY = .1, LIMIT = 300, OPEN = 1000, LOOKBACK = 20;
/* rev: the review service is 'ok', 'flaky' (one call in ten fails) or 'slow'; tmo: the shop waits 300 ms at most; tries: how often
   it asks; brk: a breaker stops asking when most calls fail; fall: the page is shown without reviews */
const base = {rps:100, rev:'ok', tmo:0, tries:1, brk:0, fall:0};
const work = c=> c.rev==='slow' ? SLOW : WORK, cap = c=> REV*1000/work(c);
function run(c, n, seed, keep = true){
  let A, V, open = 0, trial = 0, last = [], on = 1; const told = (s, ok)=>{ if(!c.brk) return; trial = 0; if(!on){ if(ok){ on = 1; last = []; } else open = s.t + OPEN; return; } last.push(ok ? 1 : 0); if(last.length > LOOKBACK) last.shift(); if(last.length===LOOKBACK && last.reduce((a, b)=> a + b, 0) < LOOKBACK/2){ on = 0; open = s.t + OPEN; } };
  return kPlay({n, rate:c.rps, seed, keep, look:8, setup(s){ A = s.st('app', SHOP); V = s.st('rev', REV); if(c.brk && c.rev==='slow'){ on = 0; open = OPEN/4; } /* it has been slow for a while */ },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield ['take', A, 'u']; const in0 = s.t; yield OWN; let got = 0; r.asks = 0;
      for(let k = 0; k < c.tries && !got; k++){
        if(c.brk && !on && (s.t < open || trial)){ r.skip = 1; break; }
        if(!on) trial = 1;
        r.asks++; let done = 0; const fails = c.rev==='flaky' && s.R() < FLAKY, end = c.tmo ? s.t + LIMIT : Infinity;
        s.side(function*(){ yield ['go', 'app', 'rev', 2, 'up']; yield ['in', V, s.exp(work(c)), 'app', 'up']; const late = s.t + 2 > end; yield ['back', 'app', 'rev', 2, fails || late ? 'fail' : 'res']; done = fails ? -1 : 1; });
        while(!done && s.t < end) yield 5; got = done > 0 ? 1 : 0; told(s, got);
      }
      r.hold = s.t - in0; s.free(A); if(!got){ if(c.fall) r.less = 1; else r.bad = 1; } yield ['back', 'u', 'app', RTT/2, r.bad ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{
  const busy = c.rps*(c.rev==='flaky' ? (1 - Math.pow(FLAKY, c.tries))/(1 - FLAKY) : 1)/cap(c), X = {busy, cap:cap(c)};
  if(!c.tmo && busy >= 1) return Object.assign(X, {stuck:true, out:cap(c), bad:0, less:0, full:9, asks:1, load:busy});
  const q = run(c, 7000, 7, false).filter(r=> !r.bg), b = q.slice(700), asks = b.reduce((s, r)=> s + r.asks, 0)/b.length; return Object.assign(kStats(q, c.rps), X, {full:c.rps*b.reduce((s, r)=> s + (r.hold || 0), 0)/b.length/1000/SHOP, asks, load:asks*c.rps/cap(c), less:b.filter(r=> r.less).length/b.length});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), L = kLoad(M.load);
  N.push(kPart('app', 'app', tight ? 'Shop' : 'Shop pages', 3, 0, M.full >= 1 ? {state:'over', tag:tight ? 'Stuck' : 'All busy waiting'} : {})); E.push(['u', 'app']);
  if(c.brk){ N.push(kPart('brk', 'breaker', 'Breaker', 5.6, 0, {small:1, tag:tight ? '' : c.rev==='slow' ? 'Open: do not ask' : 'Closed'})); }
  N.push(kPart('rev', 'app', 'Reviews', c.brk ? tight ? 9 : 8.4 : 6.6, 0, c.rev==='slow' ? {state:'over', tag:tight ? 'Slow' : 'Ten times slower'} : c.rev==='flaky' ? {state:'warm', tag:tight ? '1 in 10' : '1 in 10 fails'} : Object.assign(L, tight ? {tag:''} : {}))); if(!c.brk) E.push(['app', 'rev']); else E.push(['app', 'rev']);
  if(c.fall){ N.push(kPart('plain', 'web', tight ? 'Without' : 'Page without reviews', ...kAt(4.2, 3.4), {small:1})); E.push(['app', 'plain', 'dash']); } return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pc = v=> v > 0 && v < .1 ? (v*100).toFixed(v < .01 ? 2 : 1) + '%' : kPct(v);
/* a slow minute is over: how long until the line of old calls is worked off? The breaker let hardly any in. */
const after = (c, tries, brk)=>{ const inn = c.rps*tries, slow = REV*1000/SLOW, back = Math.max(0, (brk ? 1000/OPEN : inn) - slow)*60, out = REV*1000/WORK - inn; return back ? out > 0 ? back/out : Infinity : OPEN/1000; };
const PANELS = {
  call:(c, M)=> ['One page', kRow('Its own work', kMs(OWN)) + kRow('Asks for the reviews', kMs(work(c)), c.rev==='slow' ? 'bad' : '') + kRow('Reviews can do', kN(M.cap) + '/s', M.load >= 1 ? 'bad' : '') + kRow('They are asked', kN(c.rps*M.asks) + '/s', M.load >= 1 ? 'bad' : '') + kRow('Pages that fail', pc(M.bad), M.bad > .01 ? 'bad' : 'good')],
  tries:(c)=> ['Ask again?', kBars([1, 2, 3].map(k=>{ const X = like(c, {tries:k, rev:'flaky'}); return [k===1 ? 'Once' : `Up to ${k} times`, X.bad, pc(X.bad) + ' fail', X.bad > .02 ? 'bad' : 'good', c.tries===k]; })) + kRow('Calls for 100 pages', Math.round(like(c, {rev:'flaky'}).asks*100)) + kRow('A call fails', '1 in 10')],
  wait:(c, M)=> ['The shop waits', kRow('Pages at the same time', SHOP) + kRow('One call takes', c.tmo ? 'at most ' + kMs(LIMIT) : 'as long as it takes', c.tmo ? 'good' : 'bad') + kRow('Reviews can do', kN(M.cap) + '/s') + kRow('Pages wanted', kN(c.rps) + '/s') + kRow('Shop is', M.full >= 1 ? 'full, stuck' : `${kPct(M.full)} full`, M.full >= 1 ? 'bad' : 'good') + kRow('Pages that fail', M.stuck ? 'all, soon' : pc(M.bad), M.stuck || M.bad > .01 ? 'bad' : 'good')],
  storm:(c)=> ['Calls to the slow service', kBars([['Ask once', {tries:1, brk:0}], ['Ask 3 times', {tries:3, brk:0}], ['With a breaker', {tries:3, brk:1}]].map(([t, o])=>{ const X = like(c, Object.assign({tmo:1, rev:'slow'}, o)), v = X.asks*c.rps; return [t, v, kN(v) + '/s', v > cap(c)*1.2 ? 'bad' : 'good', c.tries===o.tries && c.brk===o.brk]; })) + kRow('It can do', kN(REV*1000/SLOW) + '/s') + kRow('Asking more often', 'does not help', 'bad')],
  after:(c)=> ['The slow minute is over', kBars([['Asked once', 1, 0], ['Asked 3 times', 3, 0], ['With a breaker', 3, 1]].map(([t, k, b])=>{ const v = after(c, k, b); return [t, isFinite(v) ? v : 200, isFinite(v) ? v > 90 ? Math.round(v/60) + ' min' : Math.round(v) + ' s' : 'never', v > 10 ? 'bad' : 'good', c.tries===k && c.brk===b]; })) + kRow('It can do again', kN(REV*1000/WORK) + '/s') + kRow('Three tries need', kN(c.rps*3) + '/s', c.rps*3 > REV*1000/WORK ? 'bad' : '')],
  sum:(c, M)=> ['The whole design', kRow('Every call', `has a limit, ${kMs(LIMIT)}`) + kRow('It failed', `ask up to ${c.tries} times`) + kRow('Most of them fail', 'stop asking') + kRow('No reviews', 'show the page anyway') + kRow('Pages that fail', pc(M.bad), 'good')],
};
SD_LIVE['fault-tolerance'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'asks for reviews'], ['fail', 'failed, or too late']], slow:8,
  cards:(c, M)=> [{k:'p50', t:'Half see the page in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : '–', tone:M.stuck ? 'bad' : ''}, Object.assign(kFailCard(M.bad), {fmt:pc, tone:M.bad > .01 ? 'bad' : 'good'}), {k:'less', t:'Without reviews', v:M.less, fmt:kPct, tone:M.less > .01 ? 'warm' : 'good'}, {k:'load', t:'Reviews busy', v:M.load, fmt:kPct, tone:M.load >= 1 ? 'bad' : M.load >= .7 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Pages', v=> kN(v) + '/s'], ['rev', 'The review service', v=> ({ok:'works', flaky:'fails now and then', slow:'is ten times slower'})[v]], ['tmo', 'The shop waits', v=> v ? 'at most ' + kMs(LIMIT) : 'as long as it takes'], ['tries', 'It asks', v=> v > 1 ? `up to ${v} times` : 'once'], ['brk', 'When most calls fail', v=> v ? 'it stops asking' : 'it asks on'], ['fall', 'Without an answer', v=> v ? 'the page has no reviews' : 'the page fails']], [kFail, ['Reviews busy', M=> M.load, kPct, true], ['Half see the page in', M=> M.stuck ? Infinity : isFinite(M.p50) ? M.p50 : null, v=> isFinite(v) ? kMs(v) : 'no limit', true]]),
  operate:{
    start:{rev:'slow'}, rps:[20, 300], rate:'Pages', panels:[['wait', 'The shop'], ['tries', 'Ask again'], ['storm', 'Calls'], ['after', 'Afterwards']],
    segs:[{k:'rev', t:'The review service', o:[['ok', 'Works'], ['flaky', '1 in 10 fails'], ['slow', 'Is slow']]}, {k:'tmo', t:'The shop waits', o:[[0, 'As long as it takes'], [1, '300 ms at most']]}, {k:'tries', t:'It asks', o:[[1, 'Once'], [2, 'Twice'], [3, '3 times']]}, {k:'brk', t:'When most calls fail', when:S=> S.tmo, o:[[0, 'Ask on'], [1, 'Stop asking']]}, {k:'fall', t:'Without an answer', o:[[0, 'The page fails'], [1, 'No reviews shown']]}],
    fix(c){ if(!c.tmo) c.brk = 0; return c; },
    why(c, M){
      if(M.stuck) return `The review service can do ${kN(M.cap)} calls a second, and ${kN(c.rps)} pages want one. All ${SHOP} places in the shop are taken by pages that **only wait**, so nobody gets in.`;
      if(c.brk && c.rev==='slow') return `Most calls failed, so the shop stopped asking and tries one call a second. ${c.fall ? 'Buyers see the page **without reviews**, and quickly.' : `The pages still fail, **${pc(M.bad)}** of them, but at once.`}`;
      if(M.load >= 1) return `${c.fall ? 'Pages come without reviews, each after a long wait.' : M.full >= 1 ? `Each page waits up to ${c.tries} times ${kMs(LIMIT)}, so the shop is full again, and **${pc(M.bad)}** of pages fail.` : `The shop is free again, but **${pc(M.bad)}** of pages fail.`} It sends ${kN(c.rps*M.asks)} calls a second to a service that can do ${kN(M.cap)}.`;
      if(c.rev==='flaky') return `One call in ten fails. ${c.tries > 1 ? `Asked up to ${c.tries} times, only **${pc(M.bad)}** of pages do.` : 'Asked once, so one page in ten does too.'}`;
      return 'The review service answers. All the safety costs nothing now.';
    },
    goals:[
      {text:'Reviews are slow. Get the shop **unstuck**.', test:(c, M)=> c.rev==='slow' && M.full < 1, win:'Now pages fail instead of hanging. That is a step.'},
      {text:'Let **no** page fail.', test:(c, M)=> c.rev==='slow' && !M.stuck && M.bad < .001, win:'A page without reviews still sells.'},
      {text:'And see the page in **under 100 ms**.', test:(c, M)=> c.rev==='slow' && !M.stuck && M.bad < .001 && M.p50 < 100, win:'Do not wait for an answer you know will not come.'}],
  },
};
}
