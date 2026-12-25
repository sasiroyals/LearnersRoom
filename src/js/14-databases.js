/* 14-databases.js: the live chapter "SQL and NoSQL". A bike shop starts with one relational database for everything.
   One job after another moves to a store built for it, and one job shows why the first store stays. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kCards, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 8, STEP = .5, MEM = .1, PAYS = .1, CRASH = .005, SPOTS = 3000;
/* what a job costs is a count of steps (one look into an index or one row: half a millisecond), or a touch of memory */
const COST = {page:{sql:12*STEP, doc:2*STEP}, sess:{sql:2*STEP, kv:MEM}, pay:{sql:8*STEP, doc:4*STEP}, track:{sql:5*STEP, wide:MEM}};
/* where each job lives; 0: the shop does not do it yet. track: 3,000 positions a second from rented bikes */
const base = {rps:400, page:'sql', sess:0, pay:0, track:0};
const per = c=>{ const o = {}; ['page', 'sess', 'pay', 'track'].forEach(j=>{ if(c[j]) o[c[j]] = (o[c[j]] || 0) + COST[j][c[j]]*(j==='pay' ? PAYS*c.rps : j==='track' ? SPOTS : c.rps); }); Object.keys(o).forEach(k=> o[k] /= 1000*W); return o; };
function run(c, n, seed, keep = true){
  let S = {};
  return kPlay({n, rate:c.rps, seed, keep, look:3, setup(s){ ['sql', 'doc', 'kv', 'wide'].forEach(k=> S[k] = s.st(k, W));
    if(c.track){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'bikes', c.track, 20, 'up']; yield ['in', S[c.track], COST.track[c.track], 'bikes', 'up']; }); s.at(s.t + s.exp(1000/SPOTS), go); }; go(); } },
    *make(r, s){
      const ask = function*(k, ms, cls){ yield ['go', 'app', k, .5, cls || 'ask']; yield ['in', S[k], ms*(.6 + .8*s.R()), 'app', cls || 'ask']; yield ['back', 'app', k, .5]; };
      yield ['go', 'u', 'app', RTT/2]; yield 1; if(c.sess) yield* ask(c.sess, COST.sess[c.sess]); yield* ask(c.page, COST.page[c.page]);
      if(c.pay && s.R() < PAYS){ r.pay = 1; if(c.pay==='doc' && s.R() < CRASH){ r.half = 1; } yield* ask(c.pay, COST.pay[c.pay], 'row'); }
      yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const of = per(c), at = Object.keys(of).sort((a, b)=> of[b] - of[a])[0], fix = c.track==='sql' ? SPOTS*COST.track.sql/1000/W : 0, o = {of, at, busy:of[at], sql:of.sql || 0, half:c.pay==='doc' ? CRASH : 0, stores:Object.keys(of).length};
  o.cap = at==='sql' ? c.rps*Math.max(0, 1 - fix)/Math.max(1e-9, of.sql - fix) : c.rps/of[at]; if(o.busy >= 1) return Object.assign(o, {stuck:true, out:Math.max(1, o.cap), bad:0});
  return Object.assign(kStats(run(c, 9000, 7, false), c.rps), o);
});
const NAME = {sql:'Relational', doc:'Documents', kv:'Key-value', wide:'Wide-column'}, KIND = {sql:'sql', doc:'nosql', kv:'cache', wide:'nosql'}, SPOT = {kv:[2.2, 3.3], sql:[7.2, -.7], doc:[5.4, -3.7], wide:[8.9, 1.9]};
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Riders' : 'Customers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('app', 'app', tight ? 'Shop' : 'Bike shop', 3.4, 0)); E.push(['u', 'app']);
  Object.keys(M.of).forEach(k=>{ N.push(kPart(k, KIND[k], tight ? NAME[k].split('-')[0] : NAME[k], SPOT[k][0], SPOT[k][1], Object.assign({low:k==='kv' ? 1 : 0}, kLoad(M.of[k]), tight && M.of[k] < 1 ? {tag:''} : {}))); if(k!=='wide') E.push(['app', k]); });
  if(c.track){ N.push(kPart('bikes', 'geo', tight ? 'Bikes' : 'Rented bikes', c.track==='wide' ? 6.1 : 5, c.track==='wide' ? 3.7 : 3.5, {small:1})); E.push(['bikes', c.track]); } return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  page:(c, M)=> ['One product page', kRow('From tables', '6 looks, 6 rows') + kRow('It takes', kMs(COST.page.sql)) + kRow('As a document', '1 look, 1 row') + kRow('It takes', kMs(COST.page.doc), 'good') + kRow('Now', NAME[c.page])],
  work:(c, M)=>{ const J = [['Pages', 'page', c.rps], ['Who are you?', 'sess', c.rps], ['Paying', 'pay', c.rps*PAYS], ['Bikes', 'track', SPOTS]].filter(j=> c[j[1]]==='sql'); return ['Work for the relational one', kBars(J.map(([t, j, n])=> [t, n*COST[j].sql/1000/W, kPct(n*COST[j].sql/1000/W), ''])) + kRow('Together', kPct(M.sql), M.sql >= .9 ? 'bad' : 'good') + (M.stuck ? kGrow(c.rps, M.out).split('</div>').slice(2).join('</div>') : '')]; },
  copies:()=> ['The brand gets a new name', kRow('Bikes of this brand', '5,000') + kRow('In tables', '1 row to change', 'good') + kRow('In documents', '5,000 to change', 'bad') + kRow('Until then', 'old and new names')],
  money:(c)=> ['Pay: take the money, reserve the bike', kRow('Two changes, in', NAME[c.pay || 'sql']) + kRow('If it breaks between', c.pay==='doc' ? 'one is done' : 'both are undone', c.pay==='doc' ? 'bad' : 'good') + kRow('Payments in a day', kN(c.rps*PAYS*86400)) + kRow('Left half done', c.pay==='doc' ? kN(c.rps*PAYS*86400*CRASH) + ' a day' : 'none', c.pay==='doc' ? 'bad' : 'good')],
  who:()=> ['Which store for which question?', kRow('Rules over many rows', 'relational') + kRow('One thing, all of it', 'documents') + kRow('One value by its key', 'key-value') + kRow('Endless small writes', 'wide-column')],
  sum:(c, M)=> ['The whole design', Object.keys(M.of).map(k=> kRow(NAME[k], kPct(M.of[k]) + ' busy')).join('') + kRow('Could serve', kN(M.cap) + ' pages/s', 'good')],
};
const W2 = {sql:'relational', doc:'documents', kv:'key-value', wide:'wide-column', 0:'not yet'};
SD_LIVE.databases = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'a query'], ['up', 'a position']], slow:16,
  cards:(c, M)=> kCards(M, [kBusyCard(M.busy, 'Busiest store'), {k:'half', t:'Payments half done', v:M.half, fmt:kPct, tone:M.half ? 'bad' : 'good'}]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Pages', v=> kN(v) + '/s'], ['page', 'Product pages', v=> W2[v]], ['sess', 'Who are you?', v=> W2[v]], ['pay', 'Paying', v=> W2[v]], ['track', 'Bike positions', v=> W2[v]]], [['Relational one busy', M=> M.sql, kPct, true], ['Could serve', M=> M.cap, v=> kN(v) + '/s'], ['Payments half done', M=> M.half, kPct, true], kP99]),
  operate:{
    start:{rps:600, sess:'sql', pay:'sql', track:'sql', page:'doc'}, rps:[100, 5000], rate:'Pages', panels:[['work', 'The work'], ['money', 'Paying'], ['who', 'Which one?']],
    segs:[{k:'page', t:'Product pages', o:[['sql', 'Relational'], ['doc', 'Documents']]}, {k:'sess', t:'“Who are you?”', o:[['sql', 'Relational'], ['kv', 'Key-value']]}, {k:'track', t:'Bike positions', o:[['sql', 'Relational'], ['wide', 'Wide-column']]}, {k:'pay', t:'Paying', o:[['sql', 'Relational'], ['doc', 'Documents']]}],
    why(c, M){
      if(M.stuck) return `The ${NAME[M.at].toLowerCase()} store would have to be **${kPct(M.busy)}** busy. ${M.at==='sql' && c.track==='sql' ? 'Each bike position makes it change a row and three indexes, 3,000 times a second.' : M.at==='sql' && c.page==='sql' ? 'Each page is put together from six tables.' : 'More of the same work does not fit on one machine.'}`;
      if(M.half) return `Nothing here ties two documents together. When a server breaks between the two changes, the money is gone and the bike is not reserved: **${kN(c.rps*PAYS*86400*CRASH)}** times a day.`;
      return `${M.stores} kind${M.stores > 1 ? 's' : ''} of store. The busiest is ${NAME[M.at].toLowerCase()} with **${kPct(M.busy)}**. It could go on to about **${kN(M.cap)}** pages a second.${M.stores===4 ? ' The price: four systems to run and to back up.' : ''}`;
    },
    goals:[
      {text:'Serve **2,000** pages a second.', test:(c, M)=> c.rps >= 2000 && !M.stuck, win:'You moved the jobs that hurt most.'},
      {text:'Leave some payments **half done**.', test:(c, M)=> M.half > 0, win:'Two changes that belong together need a transaction.'},
      {text:'Make the payments whole again, still at 2,000 a second, with only **three** kinds of store.', test:(c, M)=> c.rps >= 2000 && !M.stuck && M.stores===3 && !M.half, win:'Each store you do not need is one you do not have to run.'},
      {text:'Serve **4,000** a second and lose no payment.', test:(c, M)=> c.rps >= 4000 && !M.stuck && !M.half, win:'Now the relational store keeps only what needs its rules.'}],
  },
};
}
