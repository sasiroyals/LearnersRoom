/* 14-microservices.js: the live chapter "Microservices and API gateways". A shop is one program, then four. Nine in ten requests look at
   a product, one in ten is an order, and an order needs all four parts. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats, kWater } from './13u-live-kit.js';
{
const RTT = 40, HOP = 2, ORDERS = .1, WORK = {cat:20, ord:15, pay:30, mail:30}, ITEMS = 20, LOOK = 2, ALL = 10, WORKERS = {cat:16, ord:8, pay:8, mail:4}, FAILS = .001, CHECK = 3;
/* split: four services instead of one program; bug: the mail part eats all memory and dies; later: mails wait in a line, the order does
   not wait for them; chat: the order asks for its 20 products one by one; gw: one front door */
const base = {rps:200, split:0, bug:0, later:0, chat:0, gw:0};
/* how many parts an order needs at that moment, and how often it fails: each of them fails one time in a thousand */
const needs = c=> !c.split ? 1 : c.later ? 3 : 4, stops = c=> c.bug && !(c.split && c.later);
const orderFails = c=> stops(c) ? 1 : 1 - Math.pow(1 - FAILS, needs(c)), pageFails = c=> c.bug && !c.split ? 1 : FAILS;
function run(c, n, seed, keep = true){
  let S = {}; return kPlay({n, rate:c.rps, seed, keep, look:9, setup(s){ if(c.split) Object.keys(WORK).forEach(k=> S[k] = s.st(k, WORKERS[k])); else S.app = s.st('app', 32); },
    *make(r, s){
      const door = c.split && c.gw, order = r.order = s.R() < ORDERS ? 1 : 0, first = !c.split ? 'app' : order ? 'ord' : 'cat', from = door ? 'gw' : 'u', way = door ? RTT/2 - HOP : RTT/2;
      const home = function*(){ const k = r.bad ? 'fail' : 'res'; if(door){ yield ['back', 'gw', first, HOP, k]; yield ['back', 'u', 'gw', way, k]; } else yield ['back', 'u', first, way, k]; };
      if(door){ yield ['go', 'u', 'gw', way]; yield CHECK; yield ['go', 'gw', first, HOP]; } else yield ['go', 'u', first, way];
      if(!c.split){ if(c.bug){ r.bad = 1; yield* home(); return; } yield ['in', S.app, order ? s.exp(WORK.ord) + ALL + s.exp(WORK.pay) + s.exp(WORK.mail) : s.exp(WORK.cat), from]; if(s.R() < FAILS) r.bad = 1; yield* home(); return; }
      yield ['in', S[first], s.exp(WORK[first]), from]; if(s.R() < FAILS) r.bad = 1;
      if(order && !r.bad){
        const ask = function*(k, ms){ yield ['go', 'ord', k, HOP, 'up']; yield ['in', S[k], ms, 'ord', 'up']; if(s.R() < FAILS/(k==='cat' && c.chat ? ITEMS : 1)) r.bad = 1; yield ['back', 'ord', k, HOP, r.bad ? 'fail' : 'res']; };
        const t = s.t; for(let i = 0; i < (c.chat ? ITEMS : 1); i++) yield* ask('cat', c.chat ? LOOK : ALL); r.look = s.t - t;
        if(!r.bad) yield* ask('pay', s.exp(WORK.pay));
        if(!r.bad && c.later) s.side(function*(){ yield ['go', 'ord', 'line', HOP, 'ask']; if(c.bug) return; yield ['go', 'line', 'mail', HOP, 'ask']; yield ['in', S.mail, s.exp(WORK.mail), 'line', 'ask']; });
        else if(!r.bad){ if(c.bug){ yield ['go', 'ord', 'mail', HOP, 'up']; r.bad = 1; yield ['back', 'ord', 'mail', HOP, 'fail']; } else yield* ask('mail', s.exp(WORK.mail)); }
      }
      yield* home();
    }});
}
const solve = kKeep(c=>{ const q = run(c, 14000, 7, false).filter(r=> !r.bg).slice(1400), avg = a=> a.reduce((s, r)=> s + r.t3 - r.t0, 0)/a.length, ok = q.filter(r=> !r.bad), O = ok.filter(r=> r.order), P = ok.filter(r=> !r.order), all = {pages:pageFails(c), orders:orderFails(c)};
  return Object.assign(kStats(q, c.rps), {bad:0, order:O.length ? avg(O) : NaN, page:P.length ? avg(P) : NaN, look:O.length && c.split ? O.reduce((s, r)=> s + r.look, 0)/O.length : ALL}, all); });
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E};
  if(!c.split){ N.push(kPart('app', 'app', tight ? 'Shop' : 'The whole shop', 4.2, 0, c.bug ? {state:'dead', tag:'Crashed'} : {tag:tight ? '' : 'One program'})); E.push(['u', 'app']); return {nodes:N, edges:E}; }
  const x = c.gw ? 2.4 : 0, f = c.gw ? 'gw' : 'u'; if(c.gw){ N.push(kPart('gw', 'gateway', tight ? 'Door' : 'Front door', 2.8, 0)); E.push(['u', 'gw']); }
  N.push(kPart('cat', 'app', 'Catalog', ...kAt(x + 4, -2.2), {small:1}), kPart('ord', 'app', 'Orders', ...kAt(x + 3.4, 1.5), {small:1}), kPart('pay', 'app', 'Payments', ...kAt(x + 6.6, .3), {small:1}));
  E.push([f, 'cat'], [f, 'ord'], ['ord', 'cat'], ['ord', 'pay']);
  if(c.later){ N.push(kPart('line', 'queue', tight ? 'Later' : 'Mails to send', ...kAt(x + 3.6, 4.4), {small:1})); E.push(['ord', 'line', 'dash'], ['line', 'mail', 'dash']); }
  N.push(kPart('mail', 'worker', 'Mails', ...kAt(x + 6.4, c.later ? 3.9 : 3.4), Object.assign({small:1, low:1}, c.bug ? {state:'dead', tag:'Crashed'} : {}))); if(!c.later) E.push(['ord', 'mail']);
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pc = v=> v >= 1 ? 'all' : v < .0095 ? (v*100).toFixed(1) + '%' : kPct(v);
const PANELS = {
  one:(c, M)=> ['One program', kRow('Looks at a product', '9 in 10') + kRow('Orders', '1 in 10') + kRow('A page takes', kMs(M.page)) + kRow('An order takes', kMs(M.order)) + kRow('One part crashes', 'all of it stops', c.bug ? 'bad' : '')],
  crash:(c, M)=> ['The mail part crashed', kRow('Catalog', M.pages < 1 ? 'works' : 'down', M.pages < 1 ? 'good' : 'bad') + kRow('Orders', M.orders < 1 ? 'work' : 'fail', M.orders < 1 ? 'good' : 'bad') + kRow('Mails', c.split && c.later ? 'wait in line' : 'fail', c.later ? 'warm' : 'bad') + kRow('Pages that fail', pc(M.pages), M.pages > .01 ? 'bad' : 'good') + kRow('Orders that fail', pc(M.orders), M.orders > .01 ? 'bad' : 'good')],
  way:(c)=> ['One order', kBars([['One program', {split:0, bug:0}], ['Split, ask 20 times', {split:1, chat:1, bug:0}], ['Split, ask once', {split:1, chat:0, bug:0}]].map(([t, o])=>{ const v = like(c, o).order; return [t, v, kMs(v), o.chat ? 'bad' : 'good', c.split===o.split && (!c.split || c.chat===o.chat)]; })) + kRow('There and back', kMs(2*HOP)) + kRow('20 products, one by one', kMs(ITEMS*(2*HOP + LOOK)), c.chat ? 'bad' : '') + kRow('All in one question', kMs(2*HOP + ALL))],
  chain:(c)=>{ const p = k=> 1 - Math.pow(1 - FAILS, k); return ['Each fails 1 time in 1,000', kBars([1, 3, 4, 20].map(k=> [k===1 ? 'Needs 1' : `Needs ${k}`, p(k), pc(p(k)), k > 4 ? 'bad' : 'good', k===needs(c)])) + `<p class="st-sum">1 − <b>0.999</b><sup>${needs(c)}</sup> = <b>${pc(p(needs(c)))}</b></p>` + kRow('Orders that fail', kN(p(needs(c))*c.rps*ORDERS*86400) + ' a day')]; },
  door:(c)=> ['Who does what?', kRow('Who are you?', c.gw ? 'front door' : 'each service', c.gw ? 'good' : 'bad') + kRow('Too many requests', c.gw ? 'front door' : 'each service', c.gw ? 'good' : 'bad') + kRow('Phone app knows', c.gw ? '1 address' : '4 addresses', c.gw ? 'good' : 'bad') + kRow('It costs', c.gw ? kMs(CHECK + HOP*2) : 'nothing') + kRow('If the door is down', c.gw ? 'all is down' : '–', c.gw ? 'warm' : '')],
  grow:(c)=>{ const pages = 5, one = 4, own = 1; return ['Five times as many lookers', kBars([['One program', one*pages, pages*one + ' servers', 'bad', !c.split], ['Only the catalog', pages*own + 3, pages*own + 3 + ' servers', 'good', !!c.split]]) + kRow('Before', one + ' servers') + kRow('One program', 'copy everything') + kRow('Services', 'copy the catalog')]; },
  sum:(c, M)=> ['The whole design', kRow('Each service', 'one job, own data') + kRow('One front door', 'checks and sends on') + kRow('What can wait', 'waits in a line') + kRow('An order takes', kMs(M.order)) + kRow('Small team?', 'one program is fine', 'good')],
};
const failCard = (k, t, v)=> ({k, t, v, fmt:pc, tone:v > .01 ? 'bad' : v > .0035 ? 'warm' : 'good'});
SD_LIVE.microservices = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'between services'], ['ask', 'later'], ['fail', 'failed']], slow:8,
  cards:(c, M)=> [{k:'page', t:'A page takes', v:M.page, fmt:kMs, tone:''}, {k:'order', t:'An order takes', v:M.order, fmt:kMs, tone:M.order > 220 ? 'bad' : ''}, failCard('pages', 'Pages that fail', M.pages), failCard('orders', 'Orders that fail', M.orders)],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['split', 'The shop is', v=> v ? 'four services' : 'one program'], ['bug', 'The mail part', v=> v ? 'crashes' : 'works'], [c=> c.split ? c.later : null, 'An order', v=> v ? 'does not wait for the mail' : 'waits for the mail'], [c=> c.split ? c.chat : null, 'Products are asked for', v=> v ? 'one by one' : 'all at once'], ['gw', 'A front door', v=> v ? 'yes' : 'no']], [['An order takes', M=> M.order, kMs, true], ['Pages that fail', M=> M.pages, pc, true], ['Orders that fail', M=> M.orders, pc, true]]),
  operate:{
    start:{bug:1, chat:1}, rps:[50, 500], rate:'Requests', panels:[['crash', 'The crash'], ['way', 'The way'], ['chain', 'The chain'], ['door', 'The door']],
    segs:[{k:'split', t:'The shop is', o:[[0, 'One program'], [1, 'Four services']]}, {k:'later', t:'Mails', when:S=> S.split, o:[[0, 'Order waits'], [1, 'Sent later']]}, {k:'chat', t:'20 products', when:S=> S.split, o:[[1, 'One by one'], [0, 'All at once']]}, {k:'gw', t:'Front door', when:S=> S.split, o:[[0, 'No'], [1, 'Yes']]}, {k:'bug', t:'The mail part', o:[[0, 'Works'], [1, 'Crashes']]}],
    why(c, M){
      if(c.bug && !c.split) return 'The mail part ate all the memory. It shares one program with everything else, so **the whole shop** is down.';
      if(c.bug && !c.later) return 'Buyers can look at products again. But an order waits for its mail, and that never comes, so **every order** fails.';
      if(!c.split) return `One program does it all. An order takes **${kMs(M.order)}**, and no question crosses a wire.`;
      return `${c.bug ? 'Mails wait in line until the mail part is back. Nobody notices. ' : ''}An order takes **${kMs(M.order)}**${c.chat ? `, and **${kMs(M.look)}** of that is asking for 20 products one by one` : ''}. It needs ${needs(c)} services, so ${pc(M.orders)} of orders fail on a normal day.`;
    },
    goals:[
      {text:'Let buyers **look at products** while the mail part is down.', test:(c, M)=> c.bug===1 && M.pages < .01, win:'What is apart does not fall together.'},
      {text:'Let them **order**, too.', test:(c, M)=> c.bug===1 && M.orders < .01, win:'A mail can come a little later. An order cannot.'},
      {text:'Bring an order **under 150 ms**.', test:(c, M)=> c.split===1 && M.orders < .01 && M.order < 150, win:'Every question costs a trip. So ask once.'}],
  },
};
}
