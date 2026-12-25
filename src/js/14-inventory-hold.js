/* 14-inventory-hold.js: the live design "Inventory hold". Five hundred lamps and a crowd. Who gets one is really played out, click by click:
   a look and a write that are not one step sell lamps that do not exist, and buyers who never pay keep them from others. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const STOCK = 500, GAP = .005, NODE = 100000, RTT = 40, PAGES = 4, TYPES = 180;   /* seconds between look and write; steps a counter does in a second; page views for each buyer; seconds a buyer needs to pay, on average */
/* rps people who press "buy"; one: look and take are one step; hold: minutes a lamp is kept for you (0: nothing is kept); back: what is not paid for goes
   back; copy: product pages read a copy; split: the counter is cut into ten; die: the counter is gone; book: every hold is in the table as well */
const base = {rps:10, one:0, hold:0, back:0, copy:0, split:0, die:0, book:0};
/* all clicks of the first seconds, in order: how many get a yes? */
const crowd = kKeep(({rps, one})=>{ const R = kRand(3), took = []; let t = 0, k = 0, yes = 0; for(let i = 0; i < 200000 && t < 120; i++){ t += -Math.log(1 - R())/rps; if(one){ if(yes < STOCK) yes++; else break; continue; } while(k < took.length && took[k] <= t) k++; if(k < STOCK){ yes++; took.push(t + GAP); } else break; } return {yes, over:Math.max(0, yes - STOCK), gone:t}; });
/* six in ten of those who hold a lamp pay, after three minutes on average; the others never do. How long until all are paid for? */
const till = kKeep(({hold, back})=>{ const R = kRand(5), T = hold*60; let free = STOCK, t = 0, sold = 0, late = 0, five = 0; const ends = []; for(let g = 0; g < 9000 && sold < STOCK; g++){ for(let i = 0; i < free; i++){ const w = -Math.log(1 - R())*TYPES, pays = R() < .6; if(pays && w <= T) ends.push([t + w, 1]); else { if(pays) late++; ends.push([t + T, 0]); } } free = 0; ends.sort((a, b)=> a[0] - b[0]); if(!back){ sold = ends.filter(e=> e[1]).length; t = Infinity; break; } const e = ends.shift(); if(!e) break; t = e[0]; if(e[1]){ sold++; if(t <= 300) five++; } else free++; } return {min:t/60, sold, left:STOCK - sold, late, five}; });
/* a lamp counts as sold only once it is paid: when are 500 paid, and how many are still typing then? */
const typing = kKeep(({rps})=>{ const paid = t=> .6*rps*(t - TYPES*(1 - Math.exp(-t/TYPES))); let a = 0, b = 1e5; for(let i = 0; i < 60; i++){ const m = (a + b)/2; if(paid(m) < STOCK) a = m; else b = m; } return {t:b, late:.6*rps*b - STOCK}; });
const load = c=>{ const pages = c.rps*PAGES, steps = c.rps + (c.copy ? 0 : pages), top = steps/(c.split ? 10 : 1), C = crowd({rps:c.rps, one:c.one}), H = c.hold ? till({hold:c.hold, back:c.back}) : null; return {pages, top, use:top/NODE, over:C.over, yes:C.yes, gone:C.gone, H, angry:c.hold ? 0 : typing({rps:c.rps}).late}; };
const thin = c=> Math.max(1, Math.round(c.rps/60));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1, M = load(c); let S, got = 0;
  return kPlay({n, rate:c.rps/z, seed, keep, look:80,
    setup(s){ S = s.st('cnt', 8); if(!keep) return; let i = 0; const go = ()=>{ if(!s.on()) return; const a = i++; s.side(function*(){ yield ['go', 'u', 'app', 110, 'ask']; const to = c.copy ? 'copy' : 'cnt'; yield ['go', 'app', to, 80, 'ask']; yield ['back', 'app', to, 80, 'ask']; yield ['back', 'u', 'app', 110, 'ask']; if(a < 0) yield 0; }); s.at(s.t + (c.rps > 1000 ? 55 : 260), go); }; go(); if(c.back){ const g = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'swp', 'cnt', 160, 'cdc']; }); s.at(s.t + 900, g); }; g(); } },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield 2; yield ['go', 'app', 'cnt', .5, 'up']; yield ['in', S, s.exp(8/NODE*1000)*(keep ? z : 1), 'app', 'up']; if(!c.one){ yield ['back', 'app', 'cnt', .5, 'up']; yield GAP*1000; yield ['go', 'app', 'cnt', .5, 'up']; } const yes = !keep || s.R() < Math.min(.85, Math.max(.08, 60/c.rps*3)); yield ['back', 'app', 'cnt', .5, yes ? 'res' : 'fail'];
      if(yes && c.book && got++ < 1e9){ yield ['go', 'app', 'db', .5, 'up']; yield 4; } yield ['back', 'u', 'app', RTT/2, yes ? 'res' : 'fail'];
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use}); if(L.use >= 1) return Object.assign(o, {stuck:true, come:L.top, out:NODE, bad:0}); const q = kStats(run(c, 5000, 7, false), c.rps); return Object.assign(o, {p50:q.p50, p99:q.p99, bad:0}); });
const min = v=> !isFinite(v) ? 'never' : v < 1 ? 'under 1 min' : Math.round(v) + ' min';
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('app', 'app', 'The shop', ...kAt(3.5, 0), {n:4, tag:''}), kPart('cnt', 'cache', c.split ? 'Ten counters' : tight ? 'Lamps' : 'Lamps left', ...kAt(7.4, 0), c.die ? {n:c.split ? 4 : 1, tag:c.book ? 'Counted anew' : 'Gone', state:c.book ? 'warm' : 'over'} : Object.assign({n:c.split ? 4 : 1}, kLoad(M.use)))); E.push(['u', 'app'], ['app', 'cnt']);
  if(c.copy){ N.push(kPart('copy', 'cdn', tight ? 'Copy' : 'Copy for pages', ...kAt(3.8, -2.5), {small:1, tag:''})); E.push(['app', 'copy']); }
  if(c.book){ N.push(kPart('db', 'sql', 'Holds, orders', ...kAt(3.9, 2.7), {low:1, tag:''})); E.push(['app', 'db']); }
  if(c.back){ N.push(kPart('swp', 'cron', tight ? 'Clock' : 'Gives back', ...kAt(7.6, 2.6), {low:1, small:1, tag:''})); E.push(['swp', 'cnt']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  one:(c, M)=> ['Buying a lamp', kRow('1 Look', 'how many are left? 500') + kRow('2 More than none?', 'yes') + kRow('3 Write', '499') + kRow('Between 1 and 3', GAP*1000 + ' ms', c.one ? '' : 'warm') + kRow('Press “buy”', kN(c.rps) + '/s') + kRow('Sold too many', M.over || 'none', M.over ? 'bad' : 'good')],
  over:(c, M)=> ['Five hundred lamps', kBars([['There are', STOCK, '500'], ['Look, then write', crowd({rps:c.rps, one:0}).yes, kN(crowd({rps:c.rps, one:0}).yes) + ' sold', 'bad', !c.one], ['In one step', crowd({rps:c.rps, one:1}).yes, kN(crowd({rps:c.rps, one:1}).yes) + ' sold', 'good', !!c.one]]) + kRow('Press “buy”', kN(c.rps) + '/s') + kRow('All gone after', (M.gone < 1 ? kMs(M.gone*1000) : Math.round(M.gone) + ' s')) + kRow('Letters of regret', M.over || 'none', M.over ? 'bad' : 'good')],
  hold:(c, M)=> ['You type your card number', kRow('That takes', '≈ 3 minutes') + kRow('Your lamp', c.hold ? `is kept for ${c.hold} min` : 'may be gone by then', c.hold ? 'good' : 'bad') + kRow('Told so at the till', c.hold ? 'nobody' : kN(M.angry) + ' people', c.hold ? 'good' : 'bad') + kRow('500 paid after', kMs(typing({rps:c.rps}).t*1000)) + kRow('Sent to the till', c.hold ? 'only 500' : 'everybody', c.hold ? 'good' : 'bad')],
  back:(c, M)=> ['Four in ten never pay', kRow('Hold a lamp', kN(STOCK)) + kRow('Close the page', '≈ 200', 'warm') + kRow('Their lamps', c.back ? 'back in ' + c.hold + ' min' : 'are kept for ever', c.back ? 'good' : 'bad') + kRow('Sold in the end', M.H ? kN(M.H.sold) + ' of 500' : '–', M.H && M.H.left ? 'bad' : 'good') + kRow('All sold after', M.H ? min(M.H.min) : '–')],
  pages:(c, M)=> ['Who asks for the number?', kBars([['Pages', M.pages, kN(M.pages) + '/s', c.copy ? '' : 'bad'], ['Buyers', c.rps, kN(c.rps) + '/s']]) + kRow('Pages read', c.copy ? 'a copy, 1 s old' : 'the counter itself', c.copy ? 'good' : 'bad') + kRow('The counter gets', kN(M.top) + '/s') + kRow('It can do', kN(NODE) + '/s') + kRow('Busy', kPct(M.use), M.use >= 1 ? 'bad' : 'good')],
  split:(c, M)=> ['Ten counters of fifty', kRow('Press “buy”', kN(c.rps) + '/s') + kRow('One counter gets', kN(M.top) + '/s') + kRow('It can do', kN(NODE) + '/s') + kRow('Busy', kPct(M.use), M.use >= 1 ? 'bad' : 'good') + kRow('Yours empty?', 'ask the next one', 'warm') + kRow('How many are left?', 'add up ten', 'warm')],
  die:(c, M)=> { const five = M.H ? M.H.five : 0; return ['The counter is gone', kRow('It was in memory', 'so it is empty') + kRow('After 5 min', kN(five) + ' paid, ' + (STOCK - five) + ' held') + kRow('Written down?', c.book ? 'yes, in the table' : 'no', c.book ? 'good' : 'bad') + kRow('Starts with', c.book ? `500 − ${five} − ${STOCK - five} = 0` : '500', c.book ? 'good' : 'bad') + kRow('Would sell twice', c.book ? 'none' : '500', c.book ? 'good' : 'bad')]; },
  long:(c, M)=> ['All lamps sold, if kept for', kBars([5, 10, 30].map(h=>{ const H = till({hold:h, back:1}); return [h + ' min', H.min, 'in ' + min(H.min), h > 20 ? 'bad' : '', h===c.hold]; })) + kRow('Too slow in 5 min', kPct(Math.exp(-300/TYPES))) + kRow('Too slow in 10 min', kPct(Math.exp(-600/TYPES)), 'good')],
  sum:(c, M)=> ['The whole design', kRow('Press “buy”', kN(c.rps) + '/s') + kRow('Sold', kN(M.yes) + ' of 500', 'good') + kRow('Sold too many', M.over || 'none', M.over ? 'bad' : 'good') + kRow('Counter busy', kPct(M.use)) + kRow('All paid for after', M.H ? min(M.H.min) : '–', 'good') + kRow('May break', 'the counter', 'good')],
};
SD_LIVE['inventory-hold'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:7, thin, legend:[['ask', 'just looking'], ['up', 'wants one'], ['fail', 'sold out'], ['cdc', 'given back']], warm:()=> 500,
  cards:(c, M)=> [{k:'over', t:'Sold too many', v:M.over, fmt:v=> v < .5 ? 'none' : kN(v), tone:M.over ? 'bad' : 'good'}, {k:'rps', t:'Press “buy”', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'min', t:'All paid for after', v:M.H ? M.H.min : NaN, fmt:v=> isNaN(v) ? '–' : min(v), tone:!M.H ? '' : M.H.left ? 'bad' : 'good'}, {k:'busy', t:'Counter', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : M.use > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Press “buy”', v=> kN(v) + '/s'], ['one', 'Look and take', v=> v ? 'are one step' : 'are two steps'], ['hold', 'A lamp is kept for you', v=> v ? v + ' min' : 'not at all'], ['back', 'Not paid for', v=> v ? 'goes back' : 'stays kept'], ['copy', 'Pages read', v=> v ? 'a copy' : 'the counter'], ['split', 'Counters', v=> v ? 10 : 1], ['die', 'The counter', v=> v ? 'is gone' : 'works'], ['book', 'Holds are', v=> v ? 'in the table as well' : 'only in memory']], [['Sold too many', M=> M.over, v=> v || 'none', true], ['The counter gets', M=> M.top, v=> kN(v) + '/s', true], ['Counter busy', M=> M.use, kPct, true], ['Never sold', M=> M.H ? M.H.left : null, v=> v || 'none', true], ['All paid for after', M=> M.H ? M.H.min : null, min, true]]),
  operate:{
    start:{rps:15000}, rps:[10, 150000], rate:'Press “buy”', panels:[['over', 'The lamps'], ['back', 'Not paid'], ['pages', 'The pages'], ['long', 'How long']],
    segs:[{k:'one', t:'Look and take', o:[[0, 'Two steps'], [1, 'One step']]}, {k:'hold', t:'A lamp is kept for you', o:[[0, 'No'], [5, '5 min'], [10, '10 min'], [30, '30 min']]}, {k:'back', t:'Not paid for', when:S=> !!S.hold, o:[[0, 'Stays kept'], [1, 'Goes back']]}, {k:'copy', t:'Pages read', o:[[0, 'The counter'], [1, 'A copy']]}, {k:'split', t:'Counters', o:[[0, '1'], [1, '10']]}],
    why(c, M){
      if(M.stuck) return `The counter is asked **${kN(M.top)} times a second** and can do ${kN(NODE)}. ${c.copy ? 'Those are all buyers now. Cut it into ten.' : `${kN(M.pages)} of them only want to see the page.`}`;
      if(M.over) return `Between looking and writing lie ${GAP*1000} ms. In that time ${kN(c.rps*GAP)} others look as well, and all of them see a lamp. You sold **${M.over} lamps** that do not exist.`;
      if(!c.hold) return `No lamp is sold twice. But it is yours only once it is paid. **${kN(M.angry)} people** type their card number and hear at the till that it is gone.`;
      if(M.H.left) return `**${M.H.left} lamps** are kept for people who closed the page. They will never be sold, and the shop says "sold out".`;
      return `Exactly 500 are sold, none twice, and all are paid for after **${min(M.H.min)}**.`;
    },
    goals:[
      {text:'Sell **exactly 500**, with 15,000 people pressing at once.', test:(c, M)=> c.rps >= 14700 && !M.over && !M.stuck, win:'Looking and taking are one step. There is nothing in between.'},
      {text:'Keep a lamp for whoever is **paying**, and sell all of them in the end.', test:(c, M)=> !M.over && !M.stuck && M.H && !M.H.left, win:'Kept for a while, not for ever.'},
      {text:'Stand **120,000 people** a second.', test:(c, M)=> c.rps >= 117000 && !M.over && !M.stuck, win:'Those who look read a copy, and those who buy are spread over ten counters.'},
    ],
  },
};
}
