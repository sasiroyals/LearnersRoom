/* 14-cqrs.js: the live chapter "CQRS". A page needs four tables, an order writes a few rows. First both meet in one database, then
   the page has a table of its own, then a store of its own that is a little behind. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, WRITES = .1, DBW = 16, VIEWW = 8, JOIN = 40, READ = 2, MINE = 5, ONE = 10, UP = 8, EVERY = 500, AFTER = 200, APPLY = 5;
/* way: 'one' set of tables for all, a ready 'table' in the same database, or an own 'store'; views: how many ready pages there are;
   own: a buyer who just ordered reads from the orders themselves; copies: read stores */
const base = {rps:100, way:'one', views:1, own:0, copies:1};
const readMs = c=> c.way==='one' ? JOIN : READ, writeMs = c=> ONE + (c.way==='table' ? c.views*UP : 0);
/* who has just ordered looks at the list of orders: that is one page for every order, part of the reads */
const dbBusy = c=> c.rps*(WRITES*writeMs(c) + (c.way==='store' ? c.own ? WRITES*MINE : 0 : WRITES*MINE + (1 - 2*WRITES)*readMs(c)))/1000/DBW;
const viewBusy = c=> c.way==='store' ? c.rps*(1 - WRITES*(c.own ? 2 : 1))*READ/1000/VIEWW/c.copies : 0;
function run(c, n, seed, keep = true){
  let D, V = [], wait = [];
  return kPlay({n, rate:c.rps, seed, keep, look:10, setup(s){ D = s.st('db', DBW); for(let i = 0; i < c.copies; i++) V.push(s.st('v' + i, VIEWW));
      if(c.way==='store'){ const tick = ()=>{ const w = wait; wait = []; if(w.length) s.side(function*(){ yield ['go', 'db', 'relay', 2, 'cdc']; yield ['all', V.map(v=> (function*(){ yield ['go', 'relay', v.id, 2, 'cdc']; yield APPLY; })())]; w.forEach(o=>{ o.seen = s.t; }); }); if(s.on()) s.at(s.t + EVERY, tick); }; s.at(EVERY*.5, tick); } },
    *make(r, s){
      /* nine reads for one write; one of the nine is the buyer looking at their own orders, a short list from one table */
      const u = s.R(), kind = r.kind = u < WRITES ? 'w' : u < 2*WRITES ? 'own' : 'r'; yield ['go', 'u', 'api', RTT/2]; let at = 'db', S = D, ms = JOIN;
      if(kind==='w') ms = writeMs(c); else if(kind==='own') ms = MINE; else if(c.way==='table') ms = READ; if(c.way==='store' && kind!=='w' && !(kind==='own' && c.own)){ S = V[Math.floor(s.R()*V.length)]; at = S.id; ms = READ; }
      yield ['go', 'api', at, 2, kind==='w' ? 'up' : 'req']; yield ['in', S, s.exp(ms), 'api', kind==='w' ? 'up' : 'req'];
      if(kind==='w' && c.way==='store'){ wait.push(r); r.seen = Infinity; r.done = s.t; }
      yield ['back', 'api', at, 2, 'res']; yield ['back', 'u', 'api', RTT/2, 'res'];
    }});
}
const solve = kKeep(c=>{
  const busy = dbBusy(c), X = {busy, view:viewBusy(c), lag:c.way==='store' ? EVERY/2 : 0}; /* a change waits for the next copy; 200 ms later the buyer looks */
  X.old = c.way==='store' && !c.own ? Math.max(0, 1 - (AFTER - 4 - APPLY)/EVERY) : 0;
  if(busy >= 1 || X.view >= 1) return Object.assign(X, {stuck:true, out:c.rps/Math.max(busy, X.view), bad:0, r:NaN, w:busy >= 1 ? NaN : ONE + 44});
  const q = run(c, 12000, 7, false).filter(r=> !r.bg).slice(1200), mean = a=> a.reduce((s, r)=> s + r.t3 - r.t0, 0)/a.length; return Object.assign(kStats(q, c.rps), X, {r:mean(q.filter(r=> r.kind==='r')), w:mean(q.filter(r=> r.kind==='w'))});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), b = M.busy, st = b >= 1 ? 'over' : b >= .7 ? 'warm' : 'ok';
  N.push(kPart('api', 'app', 'Shop', 3, 0)); E.push(['u', 'api'], ['api', 'db']);
  if(c.way!=='store'){ N.push(kPart('db', 'sql', c.way==='table' ? tight ? 'Database' : 'Database, with ready pages' : 'Database', 6.6, 0, {state:st, tag:b >= 1 ? 'Overloaded' : kPct(b) + ' busy'})); return {nodes:N, edges:E}; }
  N.push(kPart('db', 'sql', 'Orders', ...kAt(5.4, -1.9), {tag:tight ? '' : kPct(b) + ' busy', state:st}), kPart('relay', 'worker', 'Copier', ...kAt(8.4, tight ? .2 : -.4), {small:1})); E.push(['db', 'relay', 'dash']);
  for(let i = 0; i < c.copies; i++){ N.push(kPart('v' + i, 'cache', c.copies > 1 ? (tight ? '' : 'Pages ') + (i + 1) : tight ? 'Pages' : 'Ready pages', ...(c.copies > 1 ? kAt(3.6 + i*3.4, 2.6 + (i ? .5 : 0)) : kAt(5.6, 2.2)), {small:c.copies > 1 ? 1 : 0, low:1, tag:tight || c.copies > 1 ? '' : 'Half a second behind'})); E.push(['api', 'v' + i], ['relay', 'v' + i, 'dash']); }
  return {nodes:N, edges:E};
}
const cap = c=> c.rps/Math.max(dbBusy(c), viewBusy(c)), of = (c, o)=> Object.assign({}, c, o);
const PANELS = {
  join:(c, M)=> ['One page', kRow('Product', 'table 1') + kRow('Price', 'table 2') + kRow('Stock', 'table 3') + kRow('Stars', 'table 4') + kRow(c.way==='one' ? 'Put together in' : 'Ready, read in', kMs(readMs(c)), c.way==='one' ? 'bad' : 'good') + kRow('Database is', kPct(M.busy) + ' busy', M.busy >= 1 ? 'bad' : '')],
  who:(c)=>{ const w = WRITES*writeMs(c), r = (1 - 2*WRITES)*readMs(c), a = c.rps/1000; return ['Who keeps it busy?', kBars([['Pages', r*a, (r*a).toFixed(1) + ' cores', r*a > 8 ? 'bad' : ''], ['Orders', w*a, (w*a).toFixed(1) + ' cores', '']]) + kRow('Cores there', DBW) + kRow('Pages', 'wait in line', 'bad') + kRow('Orders', 'in the same line', 'bad')]; },
  write:(c, M)=> ['One order', kRow('Write the order', kMs(ONE)) + kRow('Change ready pages', c.way==='table' ? `${c.views} × ${kMs(UP)}` : 'later, by the copier', c.way==='table' && c.views > 2 ? 'bad' : '') + kRow('Database works', kMs(writeMs(c)), c.way==='table' && c.views > 2 ? 'bad' : 'good') + kRow('Database busy', kPct(M.busy)) + kRow('An order takes', kMs(M.w))],
  most:(c)=> ['How many a second?', kBars([['One set of tables', {way:'one'}], ['Ready table', {way:'table'}], ['Own store', {way:'store', copies:1}], ['Two stores', {way:'store', copies:2}]].map(([t, o])=>{ const x = of(c, o), v = cap(x); return [t, v, kN(v), v < c.rps ? 'bad' : 'good', c.way===o.way && (c.way!=='store' || c.copies===o.copies)]; })) + kRow('Asked for', kN(c.rps) + '/s')],
  old:(c, M)=> ['“Where is my order?”', kRow('Copied every', kMs(EVERY)) + kRow('The buyer looks after', kMs(AFTER)) + kRow('Reads from', c.own ? 'the orders' : 'the ready page') + kRow('Order is missing', kPct(M.old), M.old > .01 ? 'bad' : 'good') + kRow('Others see it', 'half a second later')],
  cost:()=> ['What it costs you', kRow('Two stores', 'to run and to pay') + kRow('The copier', 'must not stop') + kRow('Pages', 'a little behind', 'warm') + kRow('A new page', 'built from orders', 'good') + kRow('Small site', 'do not do it')],
  sum:(c, M)=> ['The whole design', kRow('Orders go to', 'tidy tables') + kRow('Pages come from', 'ready pages') + kRow('Your own order', 'from the orders') + kRow('A page takes', kMs(M.r), 'good') + kRow('An order takes', kMs(M.w), 'good')],
};
const ms = v=> isFinite(v) ? kMs(v) : 'no limit';
SD_LIVE.cqrs = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'an order'], ['cdc', 'a copy']], slow:8,
  cards:(c, M)=> [{k:'r', t:'A page takes', v:M.r, fmt:ms, tone:isFinite(M.r) ? '' : 'bad'}, {k:'w', t:'An order takes', v:M.w, fmt:ms, tone:isFinite(M.w) ? M.w > 90 ? 'warm' : '' : 'bad'}, {k:'busy', t:'Database busy', v:M.busy, fmt:kPct, tone:M.busy >= 1 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}, {k:'old', t:'Miss their new order', v:M.old, fmt:kPct, tone:M.old > .01 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['way', 'Pages come from', v=> ({one:'four tables', table:'a ready table', store:'a store of their own'})[v]], [c=> c.way==='one' ? null : c.views, 'Kinds of ready pages'], [c=> c.way==='store' ? c.own : null, 'Your own order comes from', v=> v ? 'the orders' : 'the ready page'], [c=> c.way==='store' ? c.copies : null, 'Read stores']], [['Database busy', M=> M.busy, kPct, true], ['A page takes', M=> isFinite(M.r) ? M.r : Infinity, ms, true], ['An order takes', M=> isFinite(M.w) ? M.w : Infinity, ms, true], ['Miss their order', M=> M.old, kPct, true]]),
  operate:{
    start:{rps:600}, rps:[50, 6000], rate:'Requests', panels:[['who', 'Who works'], ['write', 'One order'], ['most', 'How many'], ['old', 'My order']],
    segs:[{k:'way', t:'Pages come from', o:[['one', 'Four tables'], ['table', 'A ready table'], ['store', 'Own store']]}, {k:'views', t:'Kinds of pages', when:S=> S.way!=='one', o:[[1, '1'], [6, '6']]}, {k:'own', t:'Your own order', when:S=> S.way==='store', o:[[0, 'From the page'], [1, 'From the orders']]}, {k:'copies', t:'Read stores', when:S=> S.way==='store', o:[[1, '1'], [2, '2']]}],
    fix(c){ if(c.way!=='store'){ c.own = 0; c.copies = 1; } return c; },
    why(c, M){
      if(M.stuck) return M.busy >= 1 ? `The database needs **${(M.busy*DBW).toFixed(0)} cores** and has ${DBW}. ${c.way==='one' ? 'Nearly all of it is putting pages together, and orders stand in the same line.' : c.way==='table' ? `Every order also changes ${c.views} ready pages.` : 'It is the orders alone now.'}` : `The ready pages are asked **${kN(c.rps)}** times a second. One store cannot do that.`;
      if(c.way==='one') return `Every page is put together from four tables. The database is **${kPct(M.busy)}** busy.`;
      if(c.way==='table') return `Pages lie ready, so they need ${kMs(READ)} of work. But an order changes them too, and keeps the database busy for **${kMs(writeMs(c))}** instead of ${kMs(ONE)}.`;
      return `Orders and pages no longer meet. The database is **${kPct(M.busy)}** busy. ${c.own ? 'Who just ordered reads from the orders, and sees it.' : `But **${kPct(M.old)}** of buyers do not find what they just ordered.`}`;
    },
    goals:[
      {text:'Serve **600** a second or more.', test:(c, M)=> c.rps >= 600 && !M.stuck, win:'The work is done once per order, not once per page.'},
      {text:'Have **6 kinds** of pages and an order under **70 ms**.', test:(c, M)=> c.rps >= 600 && c.views===6 && !M.stuck && M.w < 70, win:'The order no longer waits for the pages.'},
      {text:'Now let every buyer **find** their new order.', test:(c, M)=> c.way==='store' && !M.stuck && M.old < .01, win:'Others can wait half a second. The buyer cannot.'}],
  },
};
}
