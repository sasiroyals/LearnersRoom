/* 14-api-styles.js: the live chapter "REST, GraphQL and gRPC". One screen of a recipe app needs ten recipes and the
   name of the cook of each. It is fetched with many calls, with one exact question, and the servers talk in binary. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 80, NEAR = 10, KB = 1/.25, W = 16, CPU = 2, Q = 4, QW = 8, ITEMS = 10, HIT = .9;   /* KB: ms for one kB at 2 megabits a second */
const LIST = 18, COOK = 2, NEED = 4, TASTE = {json:{kb:60, ms:.12}, bin:{kb:18, ms:.02}};      /* ms: to write and read one kB */
/* how: rest (a call for each thing), one (an address made for this screen), graph; names: the screen shows the cooks;
   batch: the server fetches all cooks with one query; near: a CDN keeps REST answers; taste: what the taste service speaks (0: not asked) */
const base = {rps:20, how:'rest', names:0, batch:0, near:0, taste:0};
const calls = c=> c.how==='rest' ? c.names ? 1 + ITEMS : 1 : 1;
const queries = c=> !c.names ? 1 : c.how==='rest' ? 1 + ITEMS : c.batch ? 2 : 1 + ITEMS;
const size = c=> c.how==='rest' ? LIST + (c.names ? ITEMS*COOK : 0) : NEED;
const near = c=> c.near && c.how==='rest' ? HIT : 0;
function run(c, n, seed, keep = true){
  let A = {}, D = {}, T = {};
  return kPlay({n, rate:c.rps, seed, keep, look:3, setup(s){ A = s.st('api', W); D = s.st('db', QW); T = s.st('taste', W); },
    *make(r, s){
      const query = function*(cls){ yield ['go', 'api', 'db', .5, 'ask']; yield ['in', D, s.exp(Q), 'api', 'ask']; yield ['back', 'api', 'db', .5, cls]; };
      const taste = function*(){ if(!c.taste) return; const t = TASTE[c.taste], w = t.kb*t.ms; yield ['go', 'api', 'taste', 1, 'ask']; yield ['in', T, 3 + w, 'api', 'ask']; yield ['back', 'api', 'taste', 1]; yield ['in', A, w, null]; };
      const door = c.near && c.how==='rest';
      const call = function*(kb, first){
        const a = door ? 'cdn' : 'api', ms = door ? NEAR : RTT; yield ['go', 'u', a, ms/2, first ? 'req' : 'row'];
        if(!(door && s.R() < HIT)){ if(door) yield ['go', 'cdn', 'api', (RTT - NEAR)/2, 'ask']; yield ['in', A, s.exp(CPU), a, 'req']; yield* query('res'); if(first) yield* taste(); if(door) yield ['back', 'cdn', 'api', (RTT - NEAR)/2]; }
        yield ['back', 'u', a, ms/2 + kb*KB];
      };
      if(c.how==='rest'){
        yield* call(LIST, 1); r.first = s.t - r.t0;
        if(c.names) yield ['all', Array.from({length:ITEMS}, ()=> call(COOK, 0))];
      } else {
        yield ['go', 'u', 'api', RTT/2]; yield ['in', A, s.exp(CPU), 'u']; yield* query('res'); if(c.names){ if(c.batch) yield* query('res'); else yield ['all', Array.from({length:ITEMS}, ()=> query('res'))]; }
        yield* taste(); yield ['back', 'u', 'api', RTT/2 + NEED*KB];
      }
    }});
}
const solve = kKeep(c=>{
  const miss = 1 - near(c), dbCap = QW*1000/(Q*queries(c)*miss), db = c.rps/dbCap, o = {db, dbCap, calls:calls(c), queries:queries(c)*miss, kb:size(c), cap:dbCap};
  if(db >= 1) return Object.assign(o, {stuck:true, out:dbCap, bad:0}); return Object.assign(kStats(run(c, 12000, 7, false), c.rps), o);
});
const HOW = {rest:'REST', one:'REST, one address', graph:'GraphQL'};
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Phones' : 'Hungry people', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), door = c.near && c.how==='rest';
  if(door){ N.push(kPart('cdn', 'cdn', tight ? 'CDN' : 'CDN nearby', 1.9, -1.7, {tag:tight ? '' : 'keeps answers'})); E.push(['u', 'cdn'], ['cdn', 'api']); } else E.push(['u', 'api']);
  N.push(kPart('api', 'app', tight ? 'Server' : c.how==='graph' ? 'GraphQL server' : 'Recipe server', 4, 0, {tag:tight ? '' : M.calls===1 ? '1 call' : M.calls + ' calls'}), kPart('db', 'sql', tight ? 'Data' : 'Recipes, cooks', 7, -1.3, Object.assign({pips:QW <= 8 ? 1 : 0}, kLoad(M.db)))); E.push(['api', 'db']);
  if(c.taste){ N.push(kPart('taste', 'worker', tight ? 'Taste' : 'Taste service', 5.3, 2.9, {tag:tight ? '' : c.taste==='bin' ? 'binary' : 'JSON'})); E.push(['api', 'taste']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), ready = M=> M.stuck ? Infinity : M.p50, say = M=> M.stuck ? 'too much' : kMs(M.p50);
const PANELS = {
  calls:(c, M)=> ['One screen', kRow('Calls from the phone', M.calls, M.calls > 1 ? 'bad' : 'good') + kRow('One after another', c.how==='rest' && c.names ? '2 rounds' : '1 round') + kRow('Queries for them', c.how==='rest' ? M.calls : queries(c)) + kRow('Screen is ready after', say(M), M.p50 > 300 ? 'bad' : 'good')],
  size:(c, M)=> ['What the phone downloads', kBars([['REST', 'rest'], ['Made for it', 'one'], ['GraphQL', 'graph']].map(([t, how])=>{ const k = size(Object.assign({}, c, {how})); return [t, k, k + ' kB', '', how===c.how]; })) + kRow('Shown on the screen', NEED + ' kB') + kRow('Thrown away', (M.kb - NEED) + ' kB', M.kb > NEED ? 'bad' : 'good')],
  db:(c, M)=> ['Work for the database', kRow('Queries for one screen', M.queries < 1.95 && M.queries % 1 ? M.queries.toFixed(1) : Math.round(M.queries*10)/10, M.queries > 5 ? 'bad' : 'good') + kRow('Screens a second', kN(c.rps)) + kRow('Queries a second', kN(M.queries*c.rps)) + kRow('It can do', kN(QW*1000/Q)) + (M.stuck ? kGrow(c.rps, M.out).replace(/^.*?<\/div>.*?<\/div>/, '') : kRow('Database busy', kPct(M.db), M.db > .7 ? 'bad' : 'good'))],
  wire:(c)=> ['500 recipes, server to server', kBars([['JSON', 'json'], ['Binary', 'bin']].map(([t, k])=> [t, TASTE[k].kb, TASTE[k].kb + ' kB', '', k===c.taste])) + kRow('To write and read it, JSON', kMs(2*TASTE.json.kb*TASTE.json.ms)) + kRow('Binary', kMs(2*TASTE.bin.kb*TASTE.bin.ms), 'good')],
  table:(c)=> ['The same screen', kBars([['REST', {how:'rest', near:0}], ['REST + CDN', {how:'rest', near:1}], ['Made for it', {how:'one', near:0}], ['GraphQL', {how:'graph', near:0}]].map(([t, o])=>{ const X = like(c, o), me = Object.keys(o).every(k=> c[k]===o[k]); return [t, ready(X), say(X), X.stuck ? 'bad' : '', me]; }))],
  sum:(c, M)=> ['The whole design', kRow('Phone to server', HOW[c.how]) + kRow('Server to server', c.taste==='bin' ? 'gRPC' : 'JSON') + kRow('Calls', M.calls) + kRow('Queries', Math.round(M.queries*10)/10) + kRow('Screen is ready after', say(M), 'good')],
};
SD_LIVE['api-styles'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'inside']], slow:14,
  cards:(c, M)=> [{k:'p50', t:'Screen is ready after', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck || M.p50 > 300 ? 'bad' : 'good'}, {k:'calls', t:'Calls', v:M.calls, fmt:kN, tone:M.calls > 1 ? 'warm' : 'good'}, {k:'kb', t:'Downloaded', v:M.kb, fmt:v=> v + ' kB', tone:''}, {k:'db', t:'Database busy', v:M.db, fmt:kPct, tone:M.db >= .9 ? 'bad' : M.db >= .7 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Screens', v=> kN(v) + '/s'], ['how', 'The phone asks with', v=> HOW[v]], ['names', 'The screen shows', v=> v ? 'recipes and cooks' : 'recipes'], [c=> c.how==='rest' ? null : c.batch, 'Cooks are fetched', v=> v ? 'together' : 'one by one'], ['near', 'A CDN', v=> v ? 'keeps answers' : 'no'], ['taste', 'Taste service', v=> v ? v==='bin' ? 'speaks binary' : 'speaks JSON' : 'not asked']], [['Screen is ready after', M=> M.stuck ? Infinity : M.p50, v=> v===Infinity ? 'no limit' : kMs(v), true], ['Calls', M=> M.calls, kN, true], ['Downloaded', M=> M.kb, v=> v + ' kB', true], ['Database busy', M=> M.db, kPct, true], kP99]),
  operate:{
    start:{names:1, rps:60}, rps:[10, 600], rate:'Screens', panels:[['table', 'Compared'], ['size', 'Size'], ['db', 'Database']],
    segs:[{k:'how', t:'The phone asks with', o:[['rest', 'REST'], ['one', 'REST, one address'], ['graph', 'GraphQL']]}, {k:'near', t:'A CDN keeps answers', when:S=> S.how==='rest', o:[[0, 'No'], [1, 'Yes']]}, {k:'batch', t:'The server fetches cooks', when:S=> S.how!=='rest', o:[[0, 'One by one'], [1, 'Together']]}, {k:'taste', t:'Ask the taste service', o:[[0, 'No'], ['json', 'In JSON'], ['bin', 'In binary']]}],
    why(c, M){
      if(M.stuck) return `One screen costs the database **${Math.round(M.queries)}** queries, so ${kN(c.rps)} screens a second are ${kN(c.rps*M.queries)}. It can do ${kN(QW*1000/Q)}. ${c.how==='rest' ? 'Ten of the eleven ask for one cook each.' : 'The phone asked once, but the server asks for the cooks one by one.'}`;
      if(c.how==='rest') return `The phone needs the list before it knows which cooks to ask for: **${M.calls}** calls in two rounds, ${M.kb} kB.${c.near ? ` The CDN has 9 of 10 answers, because every call has an address of its own.` : ''} The screen is ready after **${kMs(M.p50)}**.`;
      return `One call brings exactly ${NEED} kB, and the screen is ready after **${kMs(M.p50)}**. Behind it, the server makes ${Math.round(M.queries)} queries.${c.how==='one' ? ' This address fits this screen only. The next screen needs another.' : ''}`;
    },
    goals:[
      {text:'Show the screen in under **200 ms**.', test:(c, M)=> !M.stuck && M.p50 < 200, win:'One round trip, and only what is shown.'},
      {text:'Let GraphQL **overload** the database.', test:(c, M)=> c.how==='graph' && !!M.stuck, win:'One small question from the phone was eleven queries inside.'},
      {text:'Serve **500** screens a second with GraphQL.', test:(c, M)=> c.how==='graph' && c.rps >= 500 && !M.stuck, win:'Two queries instead of eleven.'},
      {text:'Serve **500** a second with plain **REST**.', test:(c, M)=> c.how==='rest' && c.rps >= 500 && !M.stuck, win:'Every REST answer has its own address, so a CDN can keep it. That is its strength.'}],
  },
};
}
