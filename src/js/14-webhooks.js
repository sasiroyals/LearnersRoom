/* 14-webhooks.js: the live design "Webhook delivery". We call the servers of others, and one of them is slow. Every call holds an open
   line until it is answered; the lines, the calls that wait and what gets lost are played out. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const OPEN = 10000, FAST = .12, SLOW = 10, PART = .05, OWN = 200;
/* rps events a second; log: written down first; again: '' never, now, wait; slow: one customer answers after ten seconds; down: it does not
   answer for an hour; cap: at most 200 open lines to one customer; key: every event has a number; sign: signed */
const base = {rps:500, log:0, again:'', slow:0, down:0, cap:0, key:0};
const load = c=>{
  const hard = c.slow || c.down, theirs = hard ? c.rps*PART : 0, hold = hard ? SLOW : FAST, mine = c.rps - theirs, need = mine*FAST + (hard && c.cap ? Math.min(OWN, theirs*hold) : theirs*hold);
  const pile = c.down ? theirs*3600 : 0, knock = !c.again ? 0 : c.again==='now' ? pile : pile/1800;
  const park = hard && c.cap && !c.down ? Math.max(0, theirs - OWN/hold) : 0;
  return {need, use:need/OPEN, theirs, pile, knock, park, lost:c.log && c.again ? 0 : (hard && c.down ? PART : 0) + .004, twice:c.again && !c.key ? .006 : 0};
};
const thin = c=> Math.max(1, Math.round(c.rps/110));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1, hard = c.slow || c.down, slots = Math.max(4, Math.round(OPEN*(keep ? 1/z : 1))); let S, own;
  return kPlay({n, rate:c.rps/z, seed, keep, look:80,
    setup(s){ S = s.st('d', slots); own = s.st('d2', Math.max(1, Math.round(OWN/z))); if(keep && c.down && c.again){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'd', 'x', 80, 'fail']; yield ['back', 'd', 'x', 80, 'fail']; }); s.at(s.t + (c.again==='now' ? 26 : 420), go); }; go(); } },
    *make(r, s){
      const theirs = hard && s.R() < PART, to = theirs ? 'x' : 'a'; yield ['go', 'u', c.log ? 'log' : 'd', c.log ? 2 : 1, 'req']; if(c.log) yield ['go', 'log', 'd', 1, 'req'];
      if(theirs && c.cap){ r.bg = 1; if(keep) yield ['go', 'd', 'park', 90, 'wait']; yield ['in', own, SLOW*1000, 'park', 'wait']; return; }
      const from = c.log ? 'log' : 'u'; yield ['take', S, from]; yield ['go', 'd', to, 20, 'cdc']; yield theirs ? SLOW*1000 - 40 : s.exp(FAST*1000 - 40); yield ['back', 'd', to, 20, theirs && c.down ? 'fail' : 'res']; s.free(S); if(theirs) r.bg = 1;
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use});
  if(L.use >= 1) return Object.assign(o, {stuck:true, come:c.rps, out:c.rps/L.use, bad:0}); const q = kStats(run(c, 5000, 7, false), c.rps); return Object.assign(o, {p50:q.p50, p99:q.p99, bad:0}); });
const big = v=> v >= 1e6 ? (v/1e6).toFixed(1) + ' million' : kN(v), ms = v=> v >= 1000 ? (v/1000).toFixed(1) + ' s' : Math.round(v) + ' ms', pct = v=> v < 5e-5 ? 'none' : kPct(v);
function scene(c, tight){
  const N = [kPart('u', 'app', 'Your platform', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), hard = c.slow || c.down;
  if(c.log){ N.push(kPart('log', 'kafka', tight ? 'Written' : 'Written down', ...kAt(3, 0), {small:1, tag:''})); E.push(['u', 'log'], ['log', 'd']); } else E.push(['u', 'd']);
  const X = c.log ? 6 : 3.6; N.push(kPart('d', 'worker', 'Callers', ...kAt(X, 0), {n:4, tag:`${kPct(Math.min(1, M.use))} of lines`, state:M.use >= 1 ? 'over' : M.use > .8 ? 'warm' : 'ok'}));
  N.push(kPart('a', 'ext', tight ? 'Customers' : '1,000 customers', ...kAt(X + 4, hard ? -1.4 : 0), {tag:M.stuck && !tight ? 'Wait as well' : '', state:M.stuck ? 'warm' : 'ok'})); E.push(['d', 'a']);
  if(hard){ N.push(kPart('x', 'ext', tight ? 'Slowcoach' : 'Slowcoach Ltd', ...kAt(X + 4, 1.6), c.down ? {low:1, tag:'Down', state:'dead', n:1, down:1} : {low:1, tag:tight ? '' : 'Answers in 10 s', state:'warm'})); E.push(['d', 'x']);
    if(c.cap){ N.push(kPart('park', 'queue', tight ? 'Waits' : 'Its own line', ...kAt(X + .4, 2.6), {low:1, small:1, tag:tight ? '' : c.down ? big(M.pile) + ' wait' : `+${kN(M.park)}/s`, state:'warm'})); E.push(['d', 'park'], ['park', 'x']); } }
  return {nodes:N, edges:E};
}
const like = (c, o)=> load(Object.assign({}, c, o));
const PANELS = {
  call:(c, M)=> ['Telling a customer', kRow('News', 'an order is paid') + kRow('We call', 'their address') + kRow('They answer', 'after ≈ 120 ms') + kRow('Events', kN(c.rps) + '/s') + kRow('Lines open', kN(M.need) + ' of ' + kN(OPEN), 'good')],
  lost:(c, M)=> ['Their server is down for an hour', kRow('Events for them', kN(M.theirs) + '/s') + kRow('In that hour', kN(M.pile)) + kRow('Written down', c.log ? 'yes, first' : 'no', c.log ? 'good' : 'bad') + kRow('Called again', c.again ? 'yes' : 'never', c.again ? 'good' : 'bad') + kRow('Lost', c.log && c.again ? 'none' : kN(M.pile), c.log && c.again ? 'good' : 'bad')],
  lines:(c, M)=> ['Who holds the open lines?', kBars([['The other 999', c.rps*(1 - PART)*FAST, kN(c.rps*(1 - PART)*FAST), 'good'], ['The slow one', c.cap ? Math.min(OWN, M.theirs*SLOW) : M.theirs*SLOW, kN(c.cap ? Math.min(OWN, M.theirs*SLOW) : M.theirs*SLOW), c.cap ? 'good' : 'bad']]) + kRow('We have', kN(OPEN)) + kRow('It gets', '5 in 100 events') + kRow('It answers after', '10 s', 'bad') + kRow('Others wait', M.stuck ? 'longer and longer' : 'not at all', M.stuck ? 'bad' : 'good')],
  back:(c, M)=> ['It is back after an hour', kBars([['All at once', M.pile, kN(M.pile) + '/s', 'bad', c.again==='now'], ['Spread out', M.pile/1800, kN(M.pile/1800) + '/s', 'good', c.again==='wait']]) + kRow('Waiting for it', big(M.pile)) + kRow('Try again after', '1 min, 2, 4, 8 …') + kRow('Plus', 'a bit of chance') + kRow('Give up after', '3 days', 'warm')],
  key:(c, M)=> ['Did they get it?', kRow('They got it', 'the answer is lost') + kRow('So we call again', 'to be safe') + kRow('Arrives twice', pct(like(c, {key:0}).twice), 'warm') + kRow('With a number', 'they skip it', 'good') + kRow('Signed', 'nobody can fake it', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Events', kN(c.rps) + '/s') + kRow('Half arrive after', M.stuck ? 'no limit' : ms(M.p50), M.stuck ? 'bad' : 'good') + kRow('Lines open', kPct(M.use), M.use >= 1 ? 'bad' : 'good') + kRow('Lost', pct(M.lost), 'good') + kRow('A slow one', 'hurts nobody', 'good') + kRow('May break', 'any caller', 'good')],
};
SD_LIVE.webhooks = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:6, thin, legend:[['cdc', 'a call'], ['wait', 'set aside'], ['fail', 'no answer']], warm:c=> c.slow || c.down ? 9000 : 500,
  cards:(c, M)=> [{k:'p50', t:'Half arrive after', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? ms(v) : 'no limit', tone:M.stuck ? 'bad' : 'good'}, {k:'rps', t:'Events', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'use', t:'Open lines used', v:M.use, fmt:kPct, tone:M.use >= 1 ? 'bad' : M.use > .8 ? 'warm' : 'good'}, {k:'lost', t:'Lost', v:M.lost, fmt:pct, tone:M.lost > .001 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Events', v=> kN(v) + '/s'], ['log', 'Written down first', v=> v ? 'yes' : 'no'], ['again', 'No answer', v=> ({'':'forget it', now:'call again at once', wait:'wait longer each time'})[v]], ['slow', 'Slowcoach answers after', v=> v ? '10 s' : '120 ms'], ['down', 'Slowcoach', v=> v ? 'is down' : 'works'], ['cap', 'Lines for one customer', v=> v ? 'at most 200' : 'as many as it takes'], ['key', 'Each event', v=> v ? 'has a number' : 'has none']], [['Half arrive after', M=> M.stuck ? null : M.p50, ms, true], ['Open lines used', M=> M.use, kPct, true], ['Lost', M=> M.lost, pct, true], ['Wait for Slowcoach', M=> M.pile || null, big, true], ['Knock when it is back', M=> M.knock || null, v=> kN(v) + '/s', true], ['Arrive twice', M=> M.twice, pct, true]]),
  operate:{
    start:{rps:25000, slow:1, log:1}, rps:[100, 60000], rate:'Events', panels:[['lines', 'Open lines'], ['lost', 'An hour down'], ['back', 'It comes back'], ['key', 'Twice?']],
    segs:[{k:'slow', t:'Slowcoach answers', o:[[0, 'Quickly'], [1, 'After 10 s']]}, {k:'cap', t:'Lines for one customer', o:[[0, 'No limit'], [1, 'At most 200']]}, {k:'log', t:'Written down first', o:[[0, 'No'], [1, 'Yes']]}, {k:'again', t:'No answer', o:[['', 'Forget it'], ['now', 'Again at once'], ['wait', 'Wait longer']]}, {k:'down', t:'Slowcoach', o:[[0, 'Works'], [1, 'Is down']]}, {k:'key', t:'Each event', o:[[0, 'No number'], [1, 'Has a number']]}],
    why(c, M){
      if(M.stuck) return (c.slow || c.down) && !c.cap ? `Slowcoach gets 5 in 100 events and holds each line for ten seconds. That is **${kN(M.theirs*SLOW)} lines** of ${kN(OPEN)}, and ${kN(999)} good customers wait for one bad one.` : `${kN(c.rps)} events a second hold ${kN(M.need)} lines, and there are ${kN(OPEN)}. Now it is really too much: add callers.`;
      if(M.lost > .001) return c.down ? `Slowcoach is down, and nobody ${c.log ? 'calls again' : 'writes its events down'}: **${kN(M.pile)}** are lost in an hour.` : `About 4 calls in 1,000 get no answer, and nobody calls again: **${kPct(M.lost)}** are lost.`;
      if(c.down && c.again==='now') return `Nothing is lost. But when Slowcoach is back, **${big(M.pile)}** calls arrive in one second and it is down again.`;
      return `Half of the events arrive within **${ms(M.p50)}**, with ${kPct(M.use)} of the lines in use. ${c.slow || c.down ? 'Slowcoach waits in its own line and hurts nobody.' : 'Everybody answers quickly.'}`;
    },
    goals:[
      {text:'Keep the **999 others** quick while Slowcoach takes ten seconds.', test:(c, M)=> (c.slow || c.down) && c.rps >= 20000 && !M.stuck && M.p50 < 1000, win:'A limit for each customer. Nobody can take what belongs to all.'},
      {text:'Lose **no event**, even when a customer is down.', test:(c, M)=> c.down && !M.stuck && M.lost < 1e-4, win:'Written down first, and called again until it works.'},
      {text:'Let Slowcoach come back **gently**, and nothing count **twice**.', test:(c, M)=> c.down && c.again==='wait' && !M.stuck && M.twice < 1e-4 && M.lost < 1e-4, win:'Wait longer each time, and give every event a number.'},
    ],
  },
};
}
