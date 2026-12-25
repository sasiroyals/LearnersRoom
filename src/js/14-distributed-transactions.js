/* 14-distributed-transactions.js: the live chapter "Distributed transactions". An order changes two databases. The order service
   dies at a random moment, and the sim counts orders that are only half done and the time a product stays locked. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kMs, kN, kPart, kPct, kPlay, kPopular, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, WORK = 6, NEAR = 2, FAR = 60, DIES = 1/200, PATIENCE = 5000, THINGS = 20, POP = kPopular(THINGS, 1), SOLDOUT = .05;
/* how: 'each' writes one after the other, '2pc' asks both first and then tells both, 'one' keeps both in the same database;
   die: the order service dies now and then; rec: after so many ms somebody finishes what it began; far: the money is far away */
const base = {rps:40, how:'each', die:0, rec:30000, far:0};
const way = c=> c.far ? FAR : NEAR;
/* how long a product stays locked for one order: from the first answer "yes" until "do it" arrives */
const held = c=> c.how==='2pc' ? WORK + NEAR + Math.max(0, 2*way(c) + WORK - (2*NEAR + WORK)) + NEAR + WORK/2 : c.how==='one' ? 2*WORK : WORK;
const hot = c=> c.rps*POP.p(0);
function run(c, n, seed, keep = true){
  let L = [];
  return kPlay({n, rate:c.rps, seed, keep, look:16, setup(s){ L = Array.from({length:THINGS}, ()=> s.st('stock', 1)); },
    *make(r, s){
      const S = L[POP.pick(s.R())], w = way(c), dead = c.die && s.R() < DIES, none = s.R() < SOLDOUT; yield ['go', 'u', 'app', RTT/2];
      const lock = function*(){ let got = 0; s.at(s.t + PATIENCE, ()=>{ if(!got) S.q.forEach(x=>{ if(x.r===r) x.gone = 1; }); }); yield ['take', S, 'app']; got = 1; };
      if(c.how==='each'){
        yield ['go', 'app', 'stock', NEAR, 'up']; yield* lock(); yield WORK; s.free(S); yield ['back', 'app', 'stock', NEAR];
        if(none){ r.no = 1; yield ['back', 'u', 'app', RTT/2]; return; }
        if(dead){ r.half = 1; r.bad = 1; yield ['back', 'u', 'app', RTT/2, 'fail']; return; }
        yield ['go', 'app', 'money', w, 'up']; yield WORK; yield ['back', 'app', 'money', w]; yield ['back', 'u', 'app', RTT/2]; return;
      }
      if(c.how==='one'){ yield ['go', 'app', 'stock', NEAR, 'up']; yield* lock(); const t = s.t; yield 2*WORK; s.free(S); r.held = s.t - t; if(dead) r.bad = 1; yield ['back', 'app', 'stock', NEAR, dead ? 'fail' : 'res']; yield ['back', 'u', 'app', RTT/2, dead ? 'fail' : 'res']; return; }
      let t = 0;
      yield ['all', [(function*(){ yield ['go', 'app', 'stock', NEAR, 'ask']; yield* lock(); t = s.t; yield WORK; yield ['back', 'app', 'stock', NEAR, none ? 'fail' : 'ask']; })(), (function*(){ yield ['go', 'app', 'money', w, 'ask']; yield WORK; yield ['back', 'app', 'money', w, 'ask']; })()]];
      if(dead){ r.bad = 1; s.at(s.t + c.rec, ()=>{ s.free(S); }); r.held = s.t + c.rec - t; yield ['back', 'u', 'app', RTT/2, 'fail']; return; }
      yield ['all', [(function*(){ yield ['go', 'app', 'stock', NEAR, none ? 'fail' : 'up']; yield WORK/2; s.free(S); r.held = s.t - t; yield ['back', 'app', 'stock', NEAR]; })(), (function*(){ yield ['go', 'app', 'money', w, none ? 'fail' : 'up']; yield WORK/2; yield ['back', 'app', 'money', w]; })()]];
      if(none) r.no = 1; yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const busy = hot(c)*held(c)/1000, cap = c.rps/busy, X = {busy, cap, held:held(c), half:0}; if(busy >= 1) return Object.assign(X, {stuck:true, out:cap, bad:0});
  const q = run(c, 20000, 7, false).filter(r=> !r.bg); return Object.assign(kStats(q, c.rps), X, {half:q.filter(r=> r.half).length/q.length, gave:q.filter(r=> !isFinite(r.t3)).length/q.length});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('app', 'app', tight ? 'Orders' : 'Order service', 3, 0, c.die ? {state:'warm', tag:tight ? '' : 'Dies now and then'} : {})); E.push(['u', 'app']);
  N.push(kPart('stock', 'sql', c.how==='one' ? tight ? 'Both' : 'Stock and money' : 'Stock', ...kAt(6.4, c.how==='one' ? -2.6 : -4), M.stuck ? {state:'over', tag:'Overloaded'} : c.how==='2pc' && c.die && c.rec > 5000 ? {state:'warm', tag:tight ? '' : 'Locked'} : {})); E.push(['app', 'stock']);
  if(c.how!=='one'){ N.push(kPart('money', c.far ? 'geo' : 'sql', c.far && !tight ? 'Money, far away' : 'Money', ...kAt(6.6, .2), {low:1})); E.push(['app', 'money']); } return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pc = v=> v > 0 && v < .1 ? (v*100).toFixed(v < .001 ? 2 : 1) + '%' : kPct(v);
const PANELS = {
  order:(c, M)=> ['One order, two databases', kRow('Stock', 'one lamp less') + kRow('Money', '$40 taken') + kRow('In between', c.die ? 'it may die' : 'nothing happens', c.die ? 'bad' : '') + kRow('Only half done', pc(M.half), M.half ? 'bad' : 'good') + kRow('In a day', kN(M.half*c.rps*86400), M.half ? 'bad' : 'good')],
  ask:(c, M)=> ['First ask, then do', kRow('Can you?', 'stock: yes, locked') + kRow('Can you?', 'money: yes, locked') + kRow('All said yes', 'do it') + kRow('One said no', 'forget it') + kRow('Only half done', pc(M.half), M.half ? 'bad' : 'good') + kRow('Locked for', kMs(M.held))],
  dies:(c, M)=> ['It dies after “yes”', kRow('Stock has said', 'yes, and waits') + kRow('May it undo?', 'no, it promised') + kRow('Lamp stays locked', kMs(c.rec), c.rec > 5000 ? 'bad' : 'good') + kRow('Others give up after', kMs(PATIENCE)) + kRow('Orders that fail', pc(M.bad), M.bad > .01 ? 'bad' : 'good')],
  hot:(c)=> ['The most wanted lamp', kBars([['Both near', {far:0, how:'2pc'}], ['Money far away', {far:1, how:'2pc'}], ['One database', {far:0, how:'one'}]].map(([t, o])=>{ const X = Object.assign({}, c, o), v = held(X); return [t, v, kMs(v) + ' locked', hot(X)*v >= 1000 ? 'bad' : 'good', c.how===o.how && (c.how==='one' || c.far===o.far)]; })) + kRow('Wanted', hot(c).toFixed(0) + ' times a second') + kRow('Possible', (1000/held(c)).toFixed(0) + ' times a second', hot(c)*held(c) >= 1000 ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('Stock and money', c.how==='one' ? 'one database' : 'two databases', 'good') + kRow('Only half done', pc(M.half), 'good') + kRow('Locked for', kMs(M.held), 'good') + kRow('Must be two', 'ask both first') + kRow('Far apart', 'a saga')],
};
SD_LIVE['distributed-transactions'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'can you?'], ['up', 'do it'], ['fail', 'failed, or forget it']], slow:5,
  cards:(c, M)=> [{k:'half', t:'Only half done', v:M.half, fmt:pc, tone:M.half ? 'bad' : 'good'}, Object.assign(kFailCard(M.bad), {fmt:pc, tone:M.bad > .01 ? 'bad' : 'good'}), {k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'busy', t:'Top product locked', v:M.busy, fmt:kPct, tone:M.busy >= .9 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Orders', v=> kN(v) + '/s'], ['how', 'The order service', v=> ({each:'writes one after the other', '2pc':'asks both first', one:'needs only one database'})[v]], ['die', 'It', v=> v ? 'dies now and then' : 'never dies'], [c=> c.how==='2pc' ? c.rec : null, 'Somebody finishes it after', kMs], [c=> c.how==='one' ? null : c.far, 'The money is', v=> v ? 'far away' : 'near']], [['Only half done', M=> M.half, pc, true], kFail, ['Locked for', M=> M.held, kMs, true], ['Slowest 1%', M=> M.stuck ? Infinity : M.p99, v=> v===Infinity ? 'no limit' : kMs(v), true]]),
  operate:{
    start:{die:1}, rps:[5, 150], rate:'Orders', panels:[['order', 'One order'], ['dies', 'It dies'], ['hot', 'The top product']],
    segs:[{k:'how', t:'The order service', o:[['each', 'Writes one by one'], ['2pc', 'Asks both first'], ['one', 'One database']]}, {k:'die', t:'It dies', o:[[0, 'Never'], [1, '1 order in 200']]}, {k:'rec', t:'Somebody finishes after', when:S=> S.how==='2pc', o:[[30000, '30 s'], [500, '0.5 s']]}, {k:'far', t:'The money is', when:S=> S.how!=='one', o:[[0, 'Near'], [1, 'Far away']]}],
    fix(c){ if(c.how==='one') c.far = 0; return c; },
    why(c, M){
      if(M.stuck) return `Each order locks its product for ${kMs(M.held)}. The most wanted one can be sold ${(1000/M.held).toFixed(0)} times a second, but **${hot(c).toFixed(0)}** want it.`;
      if(c.how==='each') return c.die ? `The lamp is gone from the stock, then the service dies, and nobody has paid. **${kN(M.half*c.rps*86400)}** such orders a day.` : 'One after the other works, as long as nothing happens in between.';
      if(c.how==='one') return 'Both changes are in the same database, so they happen **together or not at all**. That is an ordinary transaction.';
      return c.die && M.bad > .01 ? `Nothing is half done. But when the service dies after “yes”, the product stays locked for ${kMs(c.rec)}, and **${pc(M.bad)}** of orders give up.` : `Both have promised before anything is done. Nothing is half done, and a product is locked for ${kMs(M.held)}.`;
    },
    goals:[
      {text:'The service dies. Leave **nothing** half done.', test:(c, M)=> c.die===1 && !M.stuck && M.half===0, win:'Everybody promises first.'},
      {text:'And keep failures **under 1%**, with two databases.', test:(c, M)=> c.die===1 && c.how==='2pc' && !M.stuck && M.half===0 && M.bad < .01, win:'A promise must not depend on one machine.'},
      {text:'Sell **100** orders a second.', test:(c, M)=> c.rps >= 100 && !M.stuck && M.half===0, win:'Short locks sell more lamps.'}],
  },
};
}
