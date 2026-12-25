/* 14-doc-indexing.js: the live design "Document indexing at billions scale". Two billion pieces of text as numbers: how much room they need, how the new ones
   get in, and how you change the model that makes them. Sizes and speeds come from aiVector and aiEmbed. */
import { SD_LIVE } from './13s-story.js';
import { kaiSec, kaiStops, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { aiEmbed, aiVector } from './70-aisd-1-retrieval.js';
{
const E = aiEmbed({model:'small'}), CHANGED = .02, UPLOAD = 5e8, MOVE = 100;   /* 2% of all pieces change in a day; one customer brings half a billion; small GPUs that are rented to move to a new model. Old and new numbers in one index: about half is found (assumed) */
const SIZES = {full:{dims:768, bits:32, got:.97, t:'768 × 32 bit'}, half:{dims:768, bits:8, got:.96, t:'768 × 8 bit'}, small:{dims:384, bits:8, got:.93, t:'384 × 8 bit'}};   /* how often the right one is among those found (assumed: measure it with your own questions) */
/* rps searches a second; m: millions of pieces; size; how: each night 'all' of it is read anew, or only the 'new' ones; load: a customer brings half a billion pieces; line: 'one' for all, or 'own'; model: '' as it is, 'mix' the new one is put in piece by piece, 'two' a second index is built beside it; n: small GPUs */
const base = {rps:20, m:1, size:'full', how:'all', load:0, line:'one', model:'', n:2};
const solve = kKeep(c=>{
  const n = c.m*1e6, z = SIZES[c.size], V = aiVector({n, dims:z.dims, bits:z.bits}), all = n/(c.n*E.chunkS), flow = n*CHANGED/86400, spare = c.n*E.chunkS - flow, up = c.load ? spare > 0 ? UPLOAD/spare : Infinity : 0;
  const fresh = c.how==='all' ? Math.max(86400, all) : c.load && c.line==='one' ? up : spare > 0 ? 60 : Infinity, got = c.model==='mix' ? z.got*.55 : z.got, two = c.model==='two' ? 2 : 1;
  return {V, n, all, flow, up, fresh, got, two, machines:V.shards*two, month:V.usdMonth*two, gpu:c.n*E.usdHour*730, day:n*CHANGED/E.chunkS/3600*E.usdHour, move:n/E.chunkS/3600, took:.02 + (E.queryMs + V.ms)/1000, use:flow/E.chunkS/c.n, busy:.5, bad:0};
});
const thin = c=> Math.max(1, Math.round(c.rps/5));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, q = kaiStops({n, rate:c.rps/z, seed, keep, look:280, front:['u', 'app'], stops:(s, r)=>{ if(s.R() > M.got) r.end = 'wait'; return [['v', M.V.ms/1000, 0]]; }});
  if(!keep) return q; const G = kRandom(seed), put = (t, L)=>{ let at = t; const leg = L.map(([a, b, cls])=>{ const l = [0, a, b, at, at + 420, cls, false]; at += 460; return l; }); q.push({t0:t, t3:at, show:at, bg:1, leg}); };
  for(let t = 200; t < 40000; t += c.how==='all' ? 260 : 900) put(t, [['doc', 'cut', 'cdc'], ['cut', 'em', 'cdc'], ['em', c.model==='two' ? 'v2' : 'v', 'cdc']]);
  if(c.load) for(let t = 100; t < 40000; t += 200) put(t, c.line==='own' ? [['big', 'cut2', 'wait'], ...(G() < .5 ? [['cut2', 'em', 'wait'], ['em', 'v', 'wait']] : [])] : [['big', 'cut', 'wait'], ...(G() < .5 ? [['cut', 'em', 'wait'], ['em', 'v', 'wait']] : [])]);
  return q.sort((a, b)=> a.t0 - b.t0);
}
const kRandom = seed=>{ let x = seed || 1; return ()=> (x = (x*16807) % 2147483647)/2147483647; };
const time = s=> !isFinite(s) ? 'never' : s <= 60 ? 'a minute' : s < 5400 ? Math.round(s/60) + ' min' : s < 172800 ? Math.round(s/3600) + ' hours' : Math.round(s/86400) + ' days';
function scene(c, tight){
  const N = [kPart('u', 'client', 'Searches', ...kAt(0, -1.3))], X = []; if(c.off) return {nodes:N, edges:X}; const M = solve(c);
  N.push(kPart('app', 'app', 'Search', ...kAt(3, -1.3)), kPart('v', 'vector', c.model==='two' ? 'Old index' : 'The index', ...kAt(6.6, -1.3), {n:Math.min(5, M.V.shards), tag:kN(M.V.shards) + (M.V.shards===1 ? ' machine' : ' machines'), state:c.model==='mix' ? 'over' : M.V.shards > 100 ? 'warm' : 'ok'}), kPart('doc', 'blob', tight ? 'Papers' : 'New papers', ...kAt(0, 1.2), {small:1}), kPart('cut', 'queue', c.line==='own' && c.load ? 'For all' : 'The line', ...kAt(2.5, 1.2), {small:1, tag:c.load && c.line==='one' ? 'long' : '', state:c.load && c.line==='one' ? 'over' : 'ok'}), kPart('em', 'embed', c.n + ' encoders', ...kAt(5, 1.2), {small:1, n:Math.min(3, c.n)})); X.push(['u', 'app'], ['app', 'v'], ['doc', 'cut'], ['cut', 'em']); if(c.model!=='two') X.push(['em', 'v']);
  if(c.load){ N.push(kPart('big', 'blob', tight ? 'Big one' : 'A big customer', ...kAt(.2, 3.2), {small:1, low:1})); if(c.line==='own'){ N.push(kPart('cut2', 'queue', 'Its own', ...kAt(2.8, 3.2), {small:1, low:1})); X.push(['big', 'cut2'], ['cut2', 'em']); } else X.push(['big', 'cut']); }
  if(c.model==='two'){ N.push(kPart('v2', 'vector', 'New index', ...kAt(7.6, 1.2), {small:1})); X.push(['em', 'v2']); }
  return {nodes:N, edges:X};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), big = v=> v >= 1e9 ? (v/1e9).toFixed(v % 1e9 ? 1 : 0) + ' billion' : v >= 1e6 ? Math.round(v/1e6) + ' million' : kN(v), tb = b=> b >= 1e12 ? (b/1e12).toFixed(1) + ' TB' : (b/1e9).toFixed(1) + ' GB';
const PANELS = {
  one:(c, M)=> ['One company', kRow('Pieces of text', big(M.n)) + kRow('Each becomes', '768 numbers') + kRow('Room for one', kN(M.V.perVec) + ' bytes') + kRow('For all', tb(M.V.bytes), 'good') + kRow('Machines', String(M.V.shards), 'good') + kRow('A search takes', kaiSec(M.took), 'good')],
  many:(c, M)=> ['Thousands of companies', kRow('Pieces of text', big(M.n)) + kRow('Room for all', tb(M.V.bytes), M.V.bytes > 3e12 ? 'bad' : 'good') + kRow('It must be', 'in memory') + kRow('One machine holds', tb(M.V.usable)) + kRow('Machines', kN(M.V.shards), M.V.shards > 100 ? 'bad' : 'good') + kRow('A month', kaiUsd(M.month), M.V.shards > 100 ? 'bad' : 'good')],
  size:(c)=> ['Smaller numbers', kBars(Object.entries(SIZES).map(([k, z])=>{ const m = like(c, {size:k, model:''}); return [z.t, m.V.shards, m.V.shards + ' machines', k==='full' ? 'bad' : k==='small' ? 'good' : '', k===c.size]; })) + kRow('Finds the right one', '') + kRow('97%, 96% or', '93% of the time', 'warm') + kRow('A month', Object.keys(SIZES).map(k=> '$' + Math.round(like(c, {size:k, model:''}).month/1000) + 'k').join(', '))],
  night:(c, M)=> ['All of it, each night', kRow('To be read', big(M.n)) + kRow('One small GPU does', kN(E.chunkS) + '/s') + kRow('There are', String(c.n)) + kRow('One night takes', time(M.all), 'bad') + kRow('Changed since', kPct(CHANGED), 'good') + kRow('Read for nothing', kPct(1 - CHANGED), 'bad')],
  fresh:(c, M)=> ['Only what is new', kRow('Each piece gets', 'a fingerprint') + kRow('The same as before?', 'leave it', 'good') + kBars([['All', M.n, big(M.n), 'bad', c.how==='all'], ['Only the new', M.n*CHANGED, big(M.n*CHANGED), 'good', c.how==='new']]) + kRow('For a day', kaiUsd(M.day), 'good') + kRow('Found after', time(M.fresh), 'good')],
  line:(c, M)=> ['Half a billion at once', kRow('A big customer', 'brings all it has') + kRow('That takes', time(M.up)) + kRow('Lines', c.line==='one' ? 'one, for all' : 'one for each', c.line==='one' ? 'bad' : 'good') + kRow('The big one waits', time(M.up)) + kRow('A small one waits', time(M.fresh), M.fresh > 3600 ? 'bad' : 'good') + kRow('They take', c.line==='one' ? 'who came first' : 'turns', c.line==='one' ? 'bad' : 'good')],
  model:(c, M)=> ['A better encoder', kRow('Old: “boat” is', '0.2, 0.9, …') + kRow('New: “boat” is', '0.7, 0.1, …', 'warm') + kRow('Compared with', 'each other', 'warm') + kRow('That says', c.model==='mix' ? 'nothing at all' : 'nothing, so never', c.model==='mix' ? 'bad' : 'good') + kRow('Finds the right one', kPct(M.got), M.got < .8 ? 'bad' : 'good') + kRow('Until', c.model==='mix' ? 'the last one is done' : 'the switch', c.model==='mix' ? 'bad' : 'good')],
  move:(c, M)=> ['A second index', kRow('To be read anew', big(M.n)) + kRow('Work for a GPU', kN(M.move) + ' hours') + kRow(`On ${MOVE}, rented`, time(M.move*3600/MOVE), 'good') + kRow('That costs', kaiUsd(M.move*E.usdHour), 'good') + kRow('Twice the machines', 'for some days', 'warm') + kRow('Not good?', 'switch back', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Pieces of text', big(M.n)) + kRow('Machines', kN(M.machines), 'good') + kRow('A month', kaiUsd(M.month)) + kRow('A search takes', kaiSec(M.took), 'good') + kRow('New ones, found in', time(M.fresh), 'good') + kRow('Finds the right one', kPct(M.got), 'good')],
};
SD_LIVE['doc-indexing'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['cdc', 'a new piece'], ['wait', 'the big one, or a miss']], warm:()=> 2500,
  cards:(c, M)=> [{k:'machines', t:'Machines', v:M.machines, fmt:kN, tone:M.machines > 100 ? 'bad' : 'good'}, {k:'month', t:'A month', v:M.month, fmt:kaiUsd, tone:M.month > 3e4 ? 'bad' : ''}, {k:'got', t:'Finds the right one', v:M.got, fmt:kPct, tone:M.got < .8 ? 'bad' : 'good'}, {k:'fresh', t:'New ones, found in', v:M.fresh, fmt:time, tone:M.fresh > 86400 ? 'bad' : M.fresh > 3600 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Searches', v=> kN(v) + '/s'], ['m', 'Pieces of text', v=> big(v*1e6)], ['size', 'One of them', v=> SIZES[v].t], ['how', 'Read anew', v=> v==='all' ? 'all, each night' : 'only what is new'], ['load', 'A big customer', v=> v ? 'brings half a billion' : 'is done'], ['line', 'Lines', v=> v==='one' ? 'one for all' : 'one for each'], ['model', 'The new encoder', v=> ({'':'is not there', mix:'is put in bit by bit', two:'gets its own index'})[v]], ['n', 'Encoders', kN]], [['Machines', M=> M.machines, kN, true], ['Finds the right one', M=> M.got, kPct, false], ['New ones, found in', M=> M.fresh, time, true]]),
  operate:{
    start:{rps:2000, m:2000}, rps:[100, 10000], rate:'Searches', panels:[['size', 'The room'], ['fresh', 'New papers'], ['line', 'The big one'], ['move', 'A new encoder']],
    counts:[{k:'n', t:'Encoders', most:12}],
    segs:[{k:'size', t:'One of them', o:[['full', '768 × 32 bit'], ['half', '768 × 8 bit'], ['small', '384 × 8 bit']]}, {k:'how', t:'Read anew', o:[['all', 'All, each night'], ['new', 'Only what is new']]}, {k:'load', t:'A big customer', o:[[0, 'Is quiet'], [1, 'Brings half a billion']]}, {k:'line', t:'Lines', when:S=> !!S.load, o:[['one', 'One for all'], ['own', 'One for each']]}, {k:'model', t:'A new encoder', o:[['', 'Not now'], ['mix', 'Bit by bit'], ['two', 'A second index']]}],
    why(c, M){
      if(c.model==='mix') return `Old and new numbers lie in the same index, and they cannot be compared. The right one is found only **${kPct(M.got)}** of the time.`;
      if(c.how==='all') return `Each night all ${big(M.n)} pieces are read anew. With ${c.n} ${c.n > 1 ? 'encoders' : 'encoder'} that takes **${time(M.all)}**, though only ${kPct(CHANGED)} have changed.`;
      if(c.load && c.line==='one') return `Half a billion pieces stand in the same line. A small customer who changes one word waits **${time(M.fresh)}** behind them.`;
      return `${kN(M.machines)} machines hold ${big(M.n)} pieces${c.model==='two' ? ', twice for now' : ''}, for ${kaiUsd(M.month)} a month. A new one is found after **${time(M.fresh)}**.${c.load ? ` The big customer is through after ${time(M.up)}.` : ''}`;
    },
    goals:[
      {text:'New papers are found **within a minute**, for **under $20,000** a month.', test:(c, M)=> M.fresh <= 60 && M.month < 2e4 && c.model!=='mix', win:'Smaller numbers, and only what is new.'},
      {text:'A big customer brings **half a billion**. Be through in **a day**, and let nobody else wait.', test:(c, M)=> c.load && M.up <= 86400 && M.fresh <= 60, win:'Two lines, and enough hands.'},
      {text:'Change to a **new encoder**, and find as well as ever.', test:(c, M)=> c.model==='two' && M.got > .9 && M.fresh <= 60, win:'Build the new house, then move.'},
    ],
  },
};
}
