/* 14-index-freshness.js: the live chapter "Keeping the index fresh". Pages change, and answers have to follow. How long the encoders need comes
   from aiEmbed; how long a change waits follows from how busy they are. */
import { SD_LIVE } from './13s-story.js';
import { kaiGb, kaiStops, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_ENCODERS, aiEmbed, aiVector } from './70-aisd-1-retrieval.js';
{
const DOCS = 5e6, TOKENS = 3000, CHUNK = 400, FRESH = 350, FIX = 2, BULK = 1e6, NIGHT = 86400;   /* pages; tokens of a page, of a piece, new ones in it; s to notice a change, queue it and store it (assumed); pages of one large import; a night's run covers a day */
const PIECES = Math.ceil(TOKENS/FRESH), ALL = DOCS*TOKENS/FRESH;
/* rps pages that change in a second; how: once a night, or as it happens; bulk: a million pages come at once; lane: small changes have a way of their own; n: encoders; gone: a page was deleted; hide: deleted pages are left out at once; model: none, 'swap' (the new encoder reads the old store) or 'beside' (a second store is built) */
const base = {rps:1.2, how:'night', bulk:0, lane:0, n:1, gone:0, hide:0, model:'none'};
const B = aiEmbed({chunk:CHUNK}), L = aiEmbed({model:'large', chunk:CHUNK});
const solve = kKeep(c=>{
  const one = B.chunkS/PIECES, cap = c.n*one, use = c.rps/cap, night = c.how==='night', svc = 1/one, free = Math.max(0, cap - c.rps);
  const bulkS = c.bulk ? free > 0 ? BULK/free : Infinity : 0, lag = night ? NIGHT/2 : FIX + svc + svc/c.n*use/Math.max(1e-9, 1 - use)/2, wait = !night && c.bulk && !c.lane ? lag + bulkS/2 : lag;
  const o = {cap, one, use, wait, bulkS, busy:c.bulk && !night ? .999 : use, pieces:c.rps*PIECES, bad:0, wrong:Math.round(c.rps*wait), V:aiVector({n:ALL}), V2:aiVector({n:ALL, dims:AI_ENCODERS.large.dims}), gpuH:ALL*CHUNK/L.tokS/3600, ghost:c.gone && !c.hide ? wait : 0, lost:c.model==='swap' ? 1 : 0, month:B.usdHour*730*c.n, nightH:c.rps*86400/cap/3600};
  return use >= 1 && !night ? Object.assign(o, {stuck:true, come:c.rps, out:cap, wait:Infinity}) : o;
});
const age = s=> !isFinite(s) ? 'ever longer' : s < 90 ? s.toFixed(s < 10 ? 1 : 0) + ' s' : s < 5400 ? Math.round(s/60) + ' min' : (s/3600).toFixed(s < 36000 ? 1 : 0).replace(/\.0$/, '') + ' hours';
const thin = c=> Math.max(1, Math.round(c.rps/1.2));
/* the questions are what people send; the changes go on beside them */
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, H = 420, night = c.how==='night'; if(!keep) return kaiStops({n, rate:1, seed, front:['u', 'app'], stops:[['v', .001, 0]]});
  const q = kaiStops({n, rate:1, seed, keep, look:H, even:1, front:['u', 'app'], stops:(s, r)=>{ r.end = M.lost ? 'fail' : (night || c.bulk && !c.lane || M.stuck || c.gone && !c.hide) ? 'wait' : 'res'; return [['v', .15, 0]]; }});
  /* changes: a page, its pieces through the encoder, into the store (and into the second one) */
  const add = (t0, leg)=> q.push({t0, t3:leg[leg.length - 1][4], show:leg[leg.length - 1][4], bg:1, leg}), end = n*1000 + 4000;
  if(!night) for(let t = 200, i = 0; t < end; t += 1150, i++){ const go = (a, b, k, cls)=> [0, a, b, t + k*H, t + k*H + H, cls, false], leg = [go('db', 'line', 0, 'cdc'), go('line', 'em', 1.3, 'cdc'), go('em', 'v', 2.8, 'res')]; if(c.model==='beside') leg.push(go('em', 'v2', 2.8, 'res')); add(t, leg); }
  if(c.bulk && !night) for(let t = 0; t < end; t += 130) add(t, [[0, 'db', c.lane ? 'slow' : 'line', t, t + H, 'req', false], [0, c.lane ? 'slow' : 'line', 'em', t + H*1.4, t + H*2.4, 'req', false], [0, 'em', 'v', t + H*2.8, t + H*3.8, 'res', false]]);
  if(c.model==='beside') for(let t = 60; t < end; t += 210) add(t, [[0, 'db', 'em2', t, t + H*1.6, 'up', false], [0, 'em2', 'v2', t + H*1.9, t + H*2.9, 'up', false]]);
  return q.sort((a, b)=> a.t0 - b.t0);
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'Ann', ...kAt(0, 2.4))], G = []; if(c.off) return {nodes:N, edges:G}; const M = solve(c), night = c.how==='night', two = c.model==='beside';
  N.push(kPart('app', 'app', tight ? 'Answers' : 'Answers questions', ...kAt(3.4, 2.4), {tag:c.gone && c.hide ? 'skips deleted ones' : ''}), kPart('v', 'vector', 'Store', ...kAt(7.6, two ? 1.8 : 1.4), {tag:M.lost ? 'old numbers' : night ? 'from last night' : '', state:M.lost ? 'over' : night ? 'warm' : 'ok'}), kPart('db', 'sql', 'Pages', ...kAt(0, -.9), {tag:kN(DOCS)})); G.push(['u', 'app'], ['app', 'v']);
  N.push(kPart('em', 'embed', c.n > 1 ? c.n + ' encoders' : 'Encoder', ...kAt(5.4, -.9), Object.assign({n:Math.min(3, c.n)}, night ? {tag:'works at night'} : c.bulk ? {tag:'100% busy', state:c.lane ? 'warm' : 'hot'} : kLoad(M.use)))); G.push(['em', 'v']);
  if(night) G.push(['db', 'em']); else { N.push(kPart('line', 'queue', 'Changes', ...kAt(2.7, -.9), c.bulk && !c.lane ? {tag:'1M are waiting', state:'over'} : {tag:''})); G.push(['db', 'line'], ['line', 'em']); }
  if(c.bulk && c.lane && !night){ N.push(kPart('slow', 'queue', 'Can wait', ...kAt(2.5, -3.5), {small:1, tag:'1M'})); G.push(['db', 'slow'], ['slow', 'em']); }
  if(two){ N.push(kPart('em2', 'embed', 'New encoder', ...kAt(3.6, -3.4), {small:1, n:3, tag:'16 GPUs'}), kPart('v2', 'vector', 'New store', ...kAt(8.6, -1.9), {tag:'is being built', state:'warm'})); G.push(['db', 'em2'], ['em2', 'v2'], ['em', 'v2']); }
  return {nodes:N, edges:G};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  old:(c, M)=> ['A price has changed', kRow('10:00', '£180 becomes £200') + kRow('11:00', 'Ann asks') + kRow('The page says', '£200', 'good') + kRow('The store says', c.how==='night' ? '£180' : '£200', c.how==='night' ? 'bad' : 'good') + kRow('It is built', c.how==='night' ? 'once a night' : 'as things change') + kRow('Old for', age(M.wait), M.wait > 600 ? 'bad' : 'good')],
  wrong:(c, M)=> ['How many are old?', kRow('Pages', kN(DOCS)) + kRow('Change in a day', kN(c.rps*86400)) + kRow('Old at any moment', kN(M.wrong), M.wrong > 1000 ? 'bad' : 'good') + kRow('Of all pages', kPct(M.wrong/DOCS)) + kRow('People ask', 'about what is new', 'warm')],
  live:(c, M)=>{ const a = like(c, {how:'night'}); return ['As it happens', kRow('One page', PIECES + ' pieces') + kRow('Pieces a second', kN(M.pieces)) + kRow('An encoder does', kN(B.chunkS), 'good') + kRow('It is', kPct(M.use) + ' busy', 'good') + kBars([['Once a night', a.wait, age(a.wait), 'bad'], ['As it happens', M.wait, age(M.wait), 'good', true]])]; },
  page:()=> ['A page is replaced', kRow('Old pieces of it', '9') + kRow('New ones', '9, cut elsewhere', 'warm') + kRow('First', 'the new ones go in') + kRow('Then', 'all old ones go out', 'good') + kRow('By', 'the number of the page') + kRow('Sent twice?', 'nothing happens', 'good')],
  bulk:(c, M)=> ['A million at once', kRow('They bring', kN(BULK) + ' pages') + kRow('An encoder does', kN(M.one) + ' a second') + kRow('That takes', age(M.bulkS), 'bad') + kBars([['One line', like(c, {lane:0}).wait, age(like(c, {lane:0}).wait), 'bad', !c.lane], ['Two lines', like(c, {lane:1}).wait, age(like(c, {lane:1}).wait), 'good', !!c.lane]]) + kRow('Shown', 'a small change waits')],
  gone:(c, M)=> ['A page is deleted', kRow('Ben’s pay', 'there by mistake') + kRow('The page', 'is gone') + kRow('Its pieces', c.hide ? 'are skipped at once' : 'can still be found', c.hide ? 'good' : 'bad') + kRow('For', c.hide ? 'not a moment' : age(M.ghost) + ', if all goes well', c.hide ? 'good' : 'bad') + kRow('Really removed', 'later, in peace') + kRow('Do not forget', 'caches and copies', 'warm')],
  model:(c, M)=> ['A better encoder', kRow('The old one', '768 numbers') + kRow('The new one', kN(AI_ENCODERS.large.dims) + ' numbers') + kRow('Do they fit?', 'not at all', 'bad') + kRow('Pieces to do again', kN(ALL), 'bad') + kRow('On one GPU', age(M.gpuH*3600), 'bad') + kRow('Ann gets', M.lost ? 'nothing useful' : 'the usual', M.lost ? 'bad' : 'good')],
  beside:(c, M)=> ['Build it beside the old', kBars([1, 4, 16].map(n=> [n + (n > 1 ? ' GPUs' : ' GPU'), M.gpuH/n, age(M.gpuH*3600/n), '', n===16])) + kRow('It costs', kaiUsd(M.gpuH*L.usdHour), 'good') + kRow('Two stores', `${kaiGb(M.V.bytes)} + ${kaiGb(M.V2.bytes)}`, 'warm') + kRow('New changes go', 'into both') + kRow('Then', 'try, and switch over', 'good') + kRow('If it is worse', 'switch back', 'good')],
  need:(c, M)=> ['How fresh does it have to be?', kRow('A price, a rule', 'seconds') + kRow('A handbook', 'a night is fine') + kRow('A deleted page', 'at once', 'bad') + kRow('An encoder costs', kaiUsd(B.usdHour*730) + ' a month') + kRow('At night it works', age(M.nightH*3600)) + kRow('So it saves', 'less than you think', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('A change is found', 'after ' + age(M.wait), 'good') + kRow('A deleted page', c.hide ? 'is gone at once' : 'lingers', c.hide ? 'good' : 'bad') + kRow('Imports', c.lane ? 'have their own line' : 'block the line', c.lane ? 'good' : 'bad') + kRow('New encoder', 'gets a new store') + kRow('In a month', kaiUsd(M.month))],
};
SD_LIVE['index-freshness'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['cdc', 'a changed page'], ['wait', 'an old answer']], warm:()=> 6000,
  cards:(c, M)=> [{k:'wait', t:'A change is found after', v:M.wait, fmt:age, tone:M.wait > 600 ? 'bad' : M.wait > 60 ? 'warm' : 'good'}, {k:'wrong', t:'Pages that are old now', v:M.wrong, fmt:v=> isFinite(v) ? kN(v) : 'more and more', tone:M.wrong > 1000 ? 'bad' : 'good'}, {k:'busy', t:'Encoders', v:M.busy, fmt:v=> kPct(v > .99 && v < 1 ? 1 : v) + ' busy', tone:M.busy > .9 ? 'bad' : 'good'}, {k:'ghost', t:'Deleted pages', v:M.ghost, fmt:v=> v ? 'found' : c.gone ? 'gone' : 'none', tone:M.ghost ? 'bad' : c.gone ? 'good' : ''}],
  diff:(a, A, b, B2)=> kDiff(a, A, b, B2, [['rps', 'Pages that change', v=> kN(v*86400) + ' a day'], ['how', 'The store is renewed', v=> v==='night' ? 'once a night' : 'as things change'], ['bulk', 'A million pages', v=> v ? 'come at once' : 'are done'], ['lane', 'Small changes', v=> v ? 'have their own line' : 'stand in the same line'], ['n', 'Encoders', kN], ['gone', 'A page', v=> v ? 'was deleted' : 'stays'], ['hide', 'Deleted pages', v=> v ? 'are skipped at once' : 'wait their turn'], ['model', 'A new encoder', v=> ({none:'is not needed', swap:'reads the old store', beside:'gets its own store'})[v]]], [['A change is found after', M=> M.stuck ? null : M.wait, age, true], ['Pages that are old', M=> M.stuck ? null : M.wrong, kN, true], ['Encoders', M=> M.busy, v=> kPct(v > .99 && v < 1 ? 1 : v) + ' busy', true]]),
  operate:{
    start:{rps:10}, rps:[1, 200], rate:'Changed pages', panels:[['old', 'One change'], ['live', 'The work'], ['bulk', 'A large import'], ['beside', 'A new encoder']],
    counts:[{k:'n', t:'Encoders', most:12}],
    segs:[{k:'how', t:'The store is renewed', o:[['night', 'Once a night'], ['live', 'As it happens']]}, {k:'bulk', t:'A large import', o:[[0, 'None'], [1, 'A million pages']]}, {k:'lane', t:'Small changes', when:S=> S.how==='live', o:[[0, 'In the same line'], [1, 'Their own line']]}, {k:'gone', t:'A page', o:[[0, 'Stays'], [1, 'Is deleted']]}, {k:'hide', t:'Deleted pages', o:[[0, 'Wait their turn'], [1, 'Skipped at once']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} pages change in a second, and ${c.n > 1 ? c.n + ' encoders manage' : 'the encoder manages'} ${kN(M.cap)}. The line gets longer all day, and answers get **older and older**.`;
      if(M.ghost) return `The page is deleted, but its pieces are still in the store. For ${age(M.ghost)} people can **still find it**.`;
      if(c.how==='night') return `The store is as old as last night. On average a change waits **${age(M.wait)}**, and at any moment ${kN(M.wrong)} pages are old.`;
      if(c.bulk && !c.lane) return `A million pages stand in the line, and that takes ${age(M.bulkS)}. A small change behind them waits **${age(M.wait)}** on average.`;
      return `A changed page is ${PIECES} pieces. They are found after **${age(M.wait)}**${c.bulk ? ', though a million others are waiting in the slow line' : ''}. The encoders do ${kN(M.pieces)} pieces a second for it.`;
    },
    goals:[
      {text:'Let a change be found in **under 5 seconds**.', test:(c, M)=> !M.stuck && M.wait < 5, win:'It is hardly more work than once a night. It is only done at another time.'},
      {text:'Keep that up while **a million pages** come at once.', test:(c, M)=> !M.stuck && c.bulk && M.wait < 5, win:'What can wait must not stand in front of what cannot.'},
      {text:'Now **100 changes** a second, and a **deleted page** is gone at once.', test:(c, M)=> c.rps >= 98 && !M.stuck && M.wait < 5 && c.gone && !M.ghost, win:'Skip it when you search. Clean up when you have time.'},
    ],
  },
};
}
