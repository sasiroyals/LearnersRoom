/* 14-request-journeys.js: the live chapter "Request journeys". One order crosses every part of a shop. Each stop takes its own time
   and can fail; the time bill beside the board is the average of the orders that ran here. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats, kWater } from './13u-live-kit.js';
{
const RTT = 60, RPS = 60, FAILS = .002, HANG = 3000, LIMIT = 800;
const STOPS = {gate:['Gateway', 4], who:['Who are you?', 18], price:['Prices', 26], stock:['Stock', 22], pay:['Payment', 220], save:['Save it', 12], mail:['Mail', 140]};
/* mail: sent before the answer (0) or by a queue (1); par: who, prices and stock are asked at the same time; cache: who and prices come
   from memory; hang: one payment in fifty hangs for 3 s; limit: give up after 0.8 s and take the second payment company; fail: each
   stop fails 2 times in 1,000 */
const base = {rps:RPS, mail:0, par:0, cache:0, hang:0, limit:0, fail:0};
const ms = (c, k)=> c.cache && (k==='who' || k==='price') ? 2 : STOPS[k][1];
function run(c, n, seed, keep = true){
  return kPlay({n, rate:c.rps, seed, keep, look:12, *make(r, s){
    r.part = {}; const stop = (k, from)=> function*(){ const t = s.t; yield ['go', from, k, 1, 'ask']; let d = ms(c, k)*(.7 + .6*s.R()); if(k==='pay' && c.hang && s.R() < .02){ r.hung = 1; if(c.limit){ yield LIMIT; yield ['back', from, k, 1, 'fail']; yield ['go', from, 'pay2', 1, 'up']; yield STOPS.pay[1]*(.7 + .6*s.R()); yield ['back', from, 'pay2', 1]; r.part[k] = s.t - t; return; } d = HANG; } yield d; if(c.fail && s.R() < FAILS && k!=='gate'){ r.bad = 1; yield ['back', from, k, 1, 'fail']; } else yield ['back', from, k, 1]; r.part[k] = s.t - t; };
    yield ['go', 'u', 'gate', RTT/2]; const t = s.t; yield ms(c, 'gate')*(.7 + .6*s.R()); r.part.gate = s.t - t; yield ['go', 'gate', 'order', 1, 'req'];
    if(c.par) yield ['all', ['who', 'price', 'stock'].map(k=> stop(k, 'order')())]; else for(const k of ['who', 'price', 'stock']){ yield* stop(k, 'order')(); if(r.bad) break; }
    if(!r.bad) yield* stop('pay', 'order')(); if(!r.bad) yield* stop('save', 'order')(); if(!r.bad){ if(c.mail) s.side(function*(){ yield ['go', 'order', 'mail', 1, 'cdc']; }); else yield* stop('mail', 'order')(); }
    yield ['back', 'gate', 'order', 1, r.bad ? 'fail' : 'res']; yield ['back', 'u', 'gate', RTT/2, r.bad ? 'fail' : 'res'];
  }});
}
const solve = kKeep(c=>{
  const q = run(c, 9000, 7, false).filter(r=> !r.bg), T = {}; Object.keys(STOPS).forEach(k=>{ const v = q.map(r=> r.part[k]).filter(x=> x!=null); T[k] = v.length ? v.reduce((a, b)=> a + b, 0)/v.length : 0; });
  const S = kStats(q, c.rps), first = c.par ? Math.max(T.who, T.price, T.stock) : T.who + T.price + T.stock, sum = {net:RTT, gate:T.gate, first, pay:T.pay, save:T.save, mail:c.mail ? 0 : T.mail}; const top = Object.entries(sum).sort((a, b)=> b[1] - a[1])[0][0];
  return Object.assign(S, {T, sum, top, stops:Object.keys(STOPS).length - 1 - (c.mail ? 1 : 0), slowest:q.filter(r=> isFinite(r.t3)).sort((a, b)=> (b.t3 - b.t0) - (a.t3 - a.t0))[0]});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyer', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), at = (X, Y)=> kAt(X, Y), nm = (k, short)=> tight ? short : STOPS[k][0];
  N.push(kPart('gate', 'gateway', tight ? 'Gate' : 'Gateway', ...at(2.3, -.7), {small:1}), kPart('order', 'app', tight ? 'Order' : 'Order service', ...at(4.7, -1.4)),
    kPart('who', c.cache ? 'cache' : 'auth', nm('who', 'Who'), ...at(2.7, -3.9), {small:1}), kPart('price', c.cache ? 'cache' : 'nosql', nm('price', 'Prices'), ...at(5.5, -4.4), {small:1}), kPart('stock', 'sql', nm('stock', 'Stock'), ...at(7.8, -3.9), {small:1}),
    kPart('pay', 'ext', nm('pay', 'Pay'), ...at(8.4, -1.6), Object.assign({small:1}, c.hang ? {state:'hot', tag:tight ? '' : '1 in 50 hangs', low:1} : {})), kPart('save', 'sql', tight ? 'Save' : 'Orders', ...at(4.9, 1.3), {small:1}), kPart('mail', c.mail ? 'queue' : 'ext', c.mail ? tight ? 'Queue' : 'Mail queue' : 'Mail', ...at(2.5, 1.6), {small:1}));
  E.push(['u', 'gate'], ['gate', 'order']); ['who', 'price', 'stock', 'pay', 'save', 'mail'].forEach(k=> E.push(c.mail && k==='mail' ? ['order', k, 'dash'] : ['order', k])); if(c.limit && c.hang){ N.push(kPart('pay2', 'ext', tight ? 'Pay 2' : 'Second one', ...at(7.2, 1.3), {small:1})); E.push(['order', 'pay2', 'dash']); } return {nodes:N, edges:E};
}
const NAMES = {net:'Way there and back', gate:'Gateway', first:'who, prices and stock', pay:'the payment', save:'saving it', mail:'the mail'}, like = (c, o)=> solve(Object.assign({}, c, o));
const bill = (c, M)=>{ const T = M.T, R = [['The way', RTT, 'wait'], ['Gateway', T.gate], ['Who', T.who], ['Prices', T.price], ['Stock', T.stock], ['Payment', T.pay], ['Save', T.save]]; if(!c.mail) R.push(['Mail', T.mail]); return R; };
/* the time bill, with stops that run side by side drawn side by side */
function water(c, M){ if(!c.par) return kWater(bill(c, M)); const T = M.T, first = M.sum.first, end = RTT + T.gate + first + T.pay + T.save + (c.mail ? 0 : T.mail); let at = 0; const row = ([t, v, tone], hold)=>{ const h = `<div class="${tone || ''}"><span>${t}</span><i><u style="margin-left:${(100*at/end).toFixed(1)}%;width:${Math.max(1.5, 100*v/end).toFixed(1)}%"></u></i><b>${kMs(v)}</b></div>`; if(!hold) at += v; return h; }, R = bill(c, M); let h = row(R[0]) + row(R[1]) + row(R[2], 1) + row(R[3], 1) + row(R[4], 1); at += first; return `<div class="st-water">${h}${R.slice(5).map(r=> row(r)).join('')}</div>`; }
const PANELS = {
  bill:(c, M)=> ['Where the time goes', water(c, M) + kRow('Half answered in', kMs(M.p50))],
  steps:(c)=> ['What would help most?', kBars([['Now', {}], ['Prices twice as fast', null], ['Mail in a queue', {mail:1}], ['Ask at the same time', {par:1}]].map(([t, o])=>{ const X = o ? like(c, o) : null, v = X ? X.p50 : solve(c).p50 - STOPS.price[1]/2; return [t, v, kMs(v), '', t==='Now']; })) + kRow('The longest piece', NAMES[solve(c).top])],
  tail:(c, M)=> ['Most orders, and the unlucky ones', kBars([['Half', M.p50], ['Slowest 5%', M.p95], ['Slowest 1%', M.p99]].map(([t, v])=> [t + ' over', v, kMs(v), v > 1500 ? 'bad' : ''])) + kRow('One payment in 50', c.limit ? 'gets a second try' : 'hangs for 3 s', c.limit ? 'good' : 'bad') + kRow('The shop waits', c.limit ? kMs(LIMIT) + ' at most' : 'as long as it takes', c.limit ? 'good' : 'bad')],
  chain:(c, M)=> ['All of them have to work', kRow('Each stop works', '99.8%') + kRow('Stops an order needs', M.stops) + kRow('All of them work', (100*Math.pow(1 - FAILS, M.stops)).toFixed(1) + '%', 'bad') + kRow('Orders that fail', (M.bad*100).toFixed(1) + '%', M.bad ? 'bad' : 'good') + kRow('With 20 stops', (100*Math.pow(1 - FAILS, 20)).toFixed(1) + '%', 'bad')],
  trace:(c, M)=> ['Order 7f3a, the slowest here', kRow('Everything', kMs(M.slowest.t3 - M.slowest.t0)) + Object.entries(M.slowest.part).sort((a, b)=> b[1] - a[1]).slice(0, 4).map(([k, v], i)=> kRow(STOPS[k][0], kMs(v), i ? '' : 'bad')).join('') + kRow('Its number', 'goes with every call', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Half answered in', kMs(M.p50), 'good') + kRow('Slowest 1% over', kMs(M.p99), 'good') + kRow('Stops in the way', M.stops) + kRow('The longest', NAMES[M.top]) + kRow('Mail', c.mail ? 'after the answer' : 'before the answer')],
};
SD_LIVE['request-journeys'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'asks a service'], ['cdc', 'left for later'], ['fail', 'failed, or given up']], slow:5,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.p50, fmt:kMs, tone:M.p50 > 400 ? 'warm' : 'good'}, {k:'p99', t:'Slowest 1% over', v:M.p99, fmt:kMs, tone:M.p99 > 1500 ? 'bad' : ''}, Object.assign(kFailCard(M.bad), {fmt:v=> (v*100).toFixed(1) + '%'}), {k:'stops', t:'Stops in the way', v:M.stops, fmt:v=> String(Math.round(v)), tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['mail', 'The mail', v=> v ? 'goes into a queue' : 'before the answer'], ['par', 'Who, prices, stock', v=> v ? 'at the same time' : 'one by one'], ['cache', 'Who and prices', v=> v ? 'from memory' : 'asked each time'], ['hang', 'Payments', v=> v ? '1 in 50 hangs' : 'answer'], ['limit', 'The shop waits', v=> v ? kMs(LIMIT) + ' at most' : 'as long as it takes'], ['fail', 'Each stop', v=> v ? 'fails 2 times in 1,000' : 'works']], [['Half answered in', M=> M.p50, kMs, true], ['Stops in the way', M=> M.stops, String, true], kFail, kP99]),
  operate:{
    start:{hang:1, fail:1}, panels:[['bill', 'Time bill'], ['tail', 'The unlucky'], ['chain', 'The chain']],
    segs:[{k:'mail', t:'The mail', o:[[0, 'Before the answer'], [1, 'Into a queue']]}, {k:'par', t:'Who, prices, stock', o:[[0, 'One by one'], [1, 'At the same time']]}, {k:'cache', t:'Who and prices', o:[[0, 'Ask each time'], [1, 'From memory']]}, {k:'hang', t:'Payments', o:[[0, 'Answer'], [1, '1 in 50 hangs']]}, {k:'limit', t:'The shop waits', when:S=> S.hang, o:[[0, 'As long as it takes'], [1, '0.8 s, then another']]}],
    why(c, M){
      if(c.hang && !c.limit) return `Half of the orders take ${kMs(M.p50)}. But one payment in fifty hangs, and those buyers wait over **${kMs(M.p99)}**. The shop waits with them.`;
      return `The longest piece is **${NAMES[M.top]}**, ${kMs(M.sum[M.top])} of ${kMs(M.avg)}. ${M.top==='pay' ? 'You cannot make another company faster, but you can do everything else beside it or later.' : 'Start there. Everything else saves less.'}`;
    },
    goals:[
      {text:'Get the slowest 1% **under 1.5 seconds**.', test:(c, M)=> c.hang===1 && M.p99 < 1500, win:'A limit, and somebody else to ask.'},
      {text:'Get half of the orders done in **under 400 ms**.', test:(c, M)=> M.p50 < 400, win:'You took the biggest piece first.'},
      {text:'Under **330 ms**, with the payment as it is.', test:(c, M)=> M.p50 < 330, win:'Only the payment and the way are left.'}],
  },
};
}
