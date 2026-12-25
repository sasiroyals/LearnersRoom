/* 14-pubsub.js: the live chapter "Publish and subscribe". An order has to be told to others: called one after the other, or
   written once into a topic from which each reads at its own pace. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 8, KAFKA = 2, SAVE = 5, PARTS = 3, WEEK = 7*86400;
const WHO = [['mail', 'Mails', 20], ['stock', 'Stock', 10], ['stat', 'Statistics', 30], ['fraud', 'Fraud', 12]], SLOWMS = 80;
/* n readers; how: call (the shop calls each, one after the other) or topic; down: Statistics is down; slow: it needs 80 ms for one;
   hands: how many copies of Statistics read; fresh: the newest reader starts from the beginning */
const base = {rps:200, how:'call', n:2, down:0, slow:0, hands:1, fresh:0};
const ms = (c, i)=> i===2 && c.slow ? SLOWMS : WHO[i][2], able = (c, i)=> i===2 ? Math.min(c.hands, PARTS) : 1;
const loads = c=> WHO.slice(0, c.n).map((_, i)=> i===2 && c.down ? 0 : c.rps*ms(c, i)/1000/W/able(c, i));
function run(c, n, seed, keep = true){
  let R = []; return kPlay({n, rate:c.rps, seed, keep, look:4, setup(s){ R = WHO.slice(0, c.n).map((w, i)=> Array.from({length:able(c, i)}, ()=> s.st(w[0], W))); },
    *make(r, s){
      yield ['go', 'u', 'shop', RTT/2]; yield SAVE; const work = (i, from)=> function*(){ yield ['go', from, WHO[i][0], .5, 'up']; if(i===2 && c.down){ yield ['back', from, WHO[i][0], .5, 'fail']; return; } yield ['in', R[i][r.i % R[i].length], s.exp(ms(c, i)), from, 'up']; if(from==='shop') yield ['back', from, WHO[i][0], .5]; };
      if(c.how==='call'){ for(let i = 0; i < c.n; i++){ yield* work(i, 'shop')(); if(i===2 && c.down){ r.bad = 1; break; } } }
      else { yield ['go', 'shop', 'topic', KAFKA, 'cdc']; for(let i = 0; i < c.n; i++) if(!(i===2 && c.down)) s.side(work(i, 'topic')); }
      yield ['back', 'u', 'shop', RTT/2, r.bad ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{
  const L = loads(c), busy = Math.max(...L), at = L.indexOf(busy), o = {L, busy, at, cap:c.rps/busy, lag:0}; o.behind = c.down && c.how==='topic' ? c.rps : busy >= 1 ? c.rps - o.cap : 0;   /* events a second it falls behind */
  if(busy >= 1 && c.how==='call') return Object.assign(o, {stuck:true, out:o.cap, bad:0});
  /* with a topic the shop never waits for a reader, so its own numbers stay honest while a reader falls behind */
  return Object.assign(kStats(run(busy >= 1 ? Object.assign({}, c, {slow:0, hands:3}) : c, 8000, 7, false).filter(r=> !r.bg), c.rps), o);
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), T = c.how==='topic', x = T ? 8.4 : 6.2;
  N.push(kPart('shop', 'app', 'Shop', 3, 0)); E.push(['u', 'shop']); if(T){ N.push(kPart('topic', 'kafka', 'Topic', 6, 0)); E.push(['shop', 'topic']); }
  for(let i = 0; i < c.n; i++){ const row = c.n > 3 && i > 1 ? 5 - i : i, y = (row - (c.n - 1)/2)*2.3 - (T ? 2.3 : 1.7), three = i===2 && c.hands > 1, dead = i===2 && c.down; N.push(kPart(WHO[i][0], 'worker', tight ? WHO[i][1].split(' ')[0].slice(0, 5) : WHO[i][1] + (three ? ' ×' + c.hands : ''), ...kAt(x, y), Object.assign({small:1}, three ? {n:c.hands} : {}, dead ? {state:'dead', tag:'Down'} : M.L[i] >= 1 && T ? {state:'over', tag:tight ? 'Behind' : 'Falls behind'} : kLoad(M.L[i]), (tight || c.n > 2) && M.L[i] < 1 && !dead ? {tag:''} : {}, i===2 ? {low:1} : {}))); E.push([T ? 'topic' : 'shop', WHO[i][0]]); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), ago = s=> s >= 172800 ? Math.round(s/86400) + ' days' : s >= 5400 ? (s/3600).toFixed(1) + ' hours' : s >= 90 ? Math.round(s/60) + ' min' : Math.round(s) + ' s';
const PANELS = {
  call:(c, M)=> ['One order waits for', kBars([['Saving it', SAVE], ...WHO.slice(0, c.n).map((w, i)=> [w[1], c.how==='call' ? ms(c, i) + 1 : 0]), ...(c.how==='topic' ? [['Topic', KAFKA]] : [])].map(([t, v])=> [t, v, v ? kMs(v) : 'nothing', ''])) + kRow('Together', kMs(SAVE + (c.how==='topic' ? KAFKA : WHO.slice(0, c.n).reduce((s, w, i)=> s + ms(c, i) + 1, 0))), c.how==='topic' ? 'good' : '') + kRow('The shop has to know', c.how==='topic' ? 'only the topic' : 'all ' + c.n, c.how==='topic' ? 'good' : '')],
  down:(c, M)=> ['Statistics is down', kRow('Orders that fail', kPct(M.bad), M.bad ? 'bad' : 'good') + kRow('Mails and stock', c.how==='call' ? 'done, but no order' : 'go on', c.how==='call' ? 'bad' : 'good') + kRow('Its events', c.how==='call' ? 'are lost' : 'wait in the topic', c.how==='call' ? 'bad' : 'good') + (c.how==='topic' ? kRow('They pile up', kN(c.rps) + '/s') + kRow('It may be away', 'up to a week') : '')],
  place:(c, M)=> ['Each reader has its own place', WHO.slice(0, c.n).map((w, i)=> kRow(w[1], M.L[i] >= 1 || (i===2 && c.down) ? `${kN(i===2 && c.down ? c.rps : c.rps - c.rps/M.L[i])}/s behind` : 'up to date', M.L[i] >= 1 || (i===2 && c.down) ? 'bad' : 'good')).join('') + kRow('Reading an event', 'does not remove it') + kRow('Behind after 1 hour', M.behind ? ago(3600*M.behind/c.rps) : '0 s', M.behind ? 'bad' : 'good')],
  hands:(c, M)=> ['Statistics, with helpers', kBars([1, 2, 3, 6].map(h=>{ const X = like(c, {hands:h, down:0}); return [`${h} cop${h > 1 ? 'ies' : 'y'}`, X.L[2], kPct(X.L[2]), X.L[2] >= 1 ? 'bad' : 'good', h===c.hands]; })) + kRow('Parts of the topic', PARTS) + kRow('One part is read by', 'one copy') + kRow('Copies with nothing to do', Math.max(0, c.hands - PARTS), c.hands > PARTS ? 'bad' : 'good')],
  fresh:(c, M)=>{ const cap = W*1000/WHO[3][2]; return ['A new reader, from the start', kRow('Events in the topic', kN(c.rps*WEEK)) + kRow('It can read', kN(cap) + '/s') + kRow('New ones come', kN(c.rps) + '/s') + kRow('Caught up after', ago(c.rps*WEEK/(cap - c.rps)), '') + kRow('Changes in the shop', 'none', 'good')]; },
  sum:(c, M)=> ['The whole design', kRow('The shop knows', 'one topic', 'good') + kRow('Readers', c.n) + kRow('Order answered in', kMs(M.p50), 'good') + kRow('Same customer', 'same part, in order') + kRow('Mail goes out', 'a moment later')],
};
SD_LIVE.pubsub = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['cdc', 'the order is told once'], ['up', 'a reader works'], ['fail', 'failed']], slow:14,
  cards:(c, M)=> [{k:'p50', t:'Half ordered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : '–', tone:M.stuck ? 'bad' : ''}, kFailCard(M.bad), {k:'busy', t:'Busiest reader', v:M.busy, fmt:kPct, tone:M.busy >= 1 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}, {k:'lag', t:'One falls behind', v:M.stuck ? 0 : M.behind, fmt:v=> v ? kN(v) + '/s' : 'no', tone:M.behind ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Orders', v=> kN(v) + '/s'], ['how', 'The shop', v=> v==='call' ? 'calls each reader' : 'writes to a topic'], ['n', 'Readers'], ['down', 'Statistics', v=> v ? 'is down' : 'works'], ['slow', 'Statistics needs', v=> v ? SLOWMS + ' ms' : '30 ms'], ['hands', 'Copies of Statistics']], [['Half ordered in', M=> M.stuck ? Infinity : M.p50, v=> isFinite(v) ? kMs(v) : 'no limit', true], ['Busiest reader', M=> M.busy, kPct, true], kFail, kP99]),
  operate:{
    start:{n:3}, rps:[20, 1500], rate:'Orders', panels:[['call', 'One order'], ['place', 'Places'], ['hands', 'Helpers']],
    segs:[{k:'how', t:'The shop', o:[['call', 'Calls each'], ['topic', 'Writes to a topic']]}, {k:'n', t:'Readers', o:[[2, '2'], [3, '3'], [4, '4']]}, {k:'down', t:'Statistics', when:S=> S.n > 2, o:[[0, 'Works'], [1, 'Is down']]}, {k:'slow', t:'Statistics needs', when:S=> S.n > 2, o:[[0, '30 ms'], [1, '80 ms']]}, {k:'hands', t:'Copies of Statistics', when:S=> S.n > 2 && S.how==='topic', o:[[1, '1'], [2, '2'], [3, '3'], [6, '6']]}],
    fix(c){ if(c.how==='call') c.hands = 1; if(c.n < 3){ c.down = 0; c.slow = 0; c.hands = 1; } return c; },
    why(c, M){
      if(c.how==='call') return M.bad > .01 ? 'The shop calls Statistics before it answers. Statistics is down, so **no order goes through**, though nobody needs statistics to buy something.' : M.stuck ? `Every order waits for ${WHO[M.at][1]}, which can do ${kN(M.cap)} a second. It would be **${kPct(M.busy)}** busy, and holds up the whole shop.` : `Each order waits for all ${c.n} readers, one after the other: **${kMs(M.p50)}** for half of them.`;
      if(c.down) return `Orders go through as if nothing happened. The events for Statistics wait in the topic, ${kN(c.rps)} more each second, and it reads them when it is back.`;
      if(M.behind) return `${WHO[M.at][1]} can read ${kN(M.cap)} a second and falls **${kN(M.behind)}** behind every second. The buyers and the other readers notice nothing.${M.at===2 && c.hands < 3 ? ' More copies of it would help.' : ''}`;
      return `The shop writes the order once and answers in ${kMs(M.p50)}. The busiest reader is at **${kPct(M.busy)}**.${c.hands > PARTS ? ` ${c.hands - PARTS} copies of Statistics do nothing: the topic has only ${PARTS} parts.` : ''}`;
    },
    goals:[
      {text:'Let Statistics **break**, and keep taking orders.', test:(c, M)=> c.down===1 && c.how==='topic' && M.bad < .001, win:'The shop no longer knows who reads.'},
      {text:'Make Statistics **slow**, and let it fall behind alone.', test:(c, M)=> c.slow===1 && c.how==='topic' && !c.down && M.behind > 0, win:'Everybody reads at their own pace.'},
      {text:'Let it **catch up**, still slow.', test:(c, M)=> c.slow===1 && !c.down && c.how==='topic' && !M.behind, win:'Several copies share the parts of the topic.'}],
  },
};
}
