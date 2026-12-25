/* 14-product-search.js: the live design "Product search". A word list instead of reading everything, cut into parts that are asked at the
   same time, so the slowest part decides. Every search is played through all its parts. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const ROWS = 1e7, W = 8, RTT = 40, SELL = 500;
/* rps searches; all: products; how: read (every name) or words (a list for each word); parts, copies; cache: common searches are kept; ill: one
   machine is slow now and then; hedge: ask another copy when it takes long; fresh: night (once a day) or stream (changes flow in); rank */
const base = {rps:20, all:10000, how:'read', parts:1, copies:1, cache:0, ill:0, hedge:0, fresh:'night', every:1};
const load = c=>{
  const list = c.all*.05, rows = c.how==='read' ? c.all : list/c.parts, look = rows/ROWS*1000*(c.how==='read' ? 1 : .32) + .6, hit = c.cache ? .4 : 0, add = c.fresh==='stream' ? 1 + .25/c.every : 1;
  const mean = look*add*(c.ill ? 1 + .03*24/c.copies*.4 : 1), use = c.rps*(1 - hit)*mean/1000/(W*c.copies);
  return {list, rows, look:look*add, hit, use, gb:c.all*3e-6, old:c.fresh==='night' ? 12*3600 : 1 + c.every, ghosts:c.fresh==='night' ? .03 : 0};
};
const thin = c=> Math.max(1, Math.round(c.rps/50));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1, P = Math.min(c.parts, 8); let S;
  return kPlay({n, rate:c.rps/z, seed, keep, look:70,
    setup(s){ S = Array.from({length:P}, (_, i)=> Array.from({length:c.copies}, ()=> s.st('p' + (P > 4 ? i % 4 : i), W))); if(keep && c.fresh==='stream'){ const go = ()=>{ if(!s.on()) return; const i = Math.floor(s.R()*Math.min(4, P)); s.side(function*(){ yield ['go', 'shop', 'log', 90, 'up']; yield 60; yield ['go', 'log', 'p' + i, 110, 'cdc']; }); s.at(s.t + 170, go); }; go(); } },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield 1; if(c.cache){ yield ['go', 'app', 'mem', .5, 'ask']; yield ['back', 'app', 'mem', .5]; if(s.R() < L.hit){ yield ['back', 'u', 'app', RTT/2]; return; } }
      const one = i=> function*(){ const A = S[i], id = A[0].id, pick = Math.floor(s.R()*c.copies), slow = c.ill && i===1 % P && pick===0 && s.R() < .03; let t = s.exp(L.look*.3) + L.look*.7; if(slow){ const other = c.hedge && c.copies > 1 ? 12 + s.exp(L.look) : Infinity; t = Math.min(t*25, other); }
        yield ['go', 'app', id, .5, 'ask']; yield ['in', A[pick], t*(keep ? z : 1), 'app', slow ? 'slow' : 'ask']; yield ['back', 'app', id, .5]; };
      yield ['all', Array.from({length:P}, (_, i)=> one(i)())]; yield 1.5; yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use}); if(L.use >= 1) return Object.assign(o, {stuck:true, come:c.rps, out:c.rps/L.use, bad:0}); return Object.assign(kStats(run(c, 14000, 7, false), c.rps), o); });
const big = v=> v >= 1e6 ? (v/1e6).toFixed(v % 1e6 ? 1 : 0) + ' million' : kN(v), old = v=> v > 3600 ? 'up to a day' : v < 2.1 ? '≈ 2 s' : '≈ ' + Math.round(v) + ' s';
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), k = Math.min(4, c.parts), words = c.how==='words';
  N.push(kPart('app', 'app', tight ? 'Search' : 'Search service', ...kAt(3.4, 0), {n:3, tag:''})); E.push(['u', 'app']);
  for(let i = 0; i < k; i++){ const y = (i - (k - 1)/2)*(k > 2 ? 1.65 : 2.4), ill = c.ill && i===1 % k; N.push(kPart('p' + i, words ? 'search' : 'sql', !words ? 'Products' : k===1 ? 'Word lists' : tight ? `${i + 1}` : c.parts > 4 ? `Parts ${2*i + 1}, ${2*i + 2}` : `Part ${i + 1}`, ...kAt(8 + (k > 2 ? (i % 2)*1.9 : 0), y), Object.assign({n:c.copies}, ill ? {tag:tight ? '' : 'Slow now and then', state:'warm'} : k > 2 && i ? {tag:'', state:kLoad(M.use).state} : kLoad(M.use)))); E.push(['app', 'p' + i]); }
  if(c.cache){ N.push(kPart('mem', 'cache', 'Just asked', ...kAt(3.9, -2.6), {tag:tight ? '' : kPct(M.hit) + ' found', state:'ok'})); E.push(['app', 'mem']); }
  if(c.fresh==='stream'){ N.push(kPart('shop', 'sql', 'The shop', ...kAt(.4, 2.6), {low:1, small:1, tag:''}), kPart('log', 'kafka', 'Changes', ...kAt(3.7, 2.8), {low:1, small:1, tag:''})); E.push(['shop', 'log']); for(let i = 0; i < k; i++) if(i===k - 1) E.push(['log', 'p' + i]); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  read:(c, M)=> ['Looking for “red shoes”', kRow('Products', big(c.all)) + kRow('Names read', big(M.rows), M.rows > 1e6 ? 'bad' : '') + kRow('One search', M.look > 900 ? (M.look/1000).toFixed(1) + ' s of work' : kMs(M.look), M.look > 100 ? 'bad' : 'good') + kRow('Finds “shoe, red”?', 'no', 'bad') + kRow('Table busy', kPct(M.use), M.use >= 1 ? 'bad' : 'good')],
  words:(c, M)=> ['A list for each word', kRow('red', '7, 12, 31, 44, 58 …') + kRow('shoes', '3, 12, 40, 44, 90 …') + kRow('In both', '12, 44 …', 'good') + kBars([['Read all', c.all, big(c.all), 'bad', c.how==='read'], ['Two lists', M.list, big(M.list), 'good', c.how==='words']]) + kRow('One search', kMs(M.look))],
  grow:(c, M)=> ['The machine with the lists', kGrow(M.come || c.rps, M.out || c.rps)],
  parts:(c, M)=> ['Cut the lists into parts', kBars([1, 4, 8].map(p=>{ const L = load(Object.assign({}, c, {parts:p})); return [p===1 ? '1 part' : p + ' parts', L.look, kMs(L.look), p===1 ? 'bad' : '', p===c.parts]; })) + kRow('Lists together', Math.round(M.gb) + ' GB') + kRow('On each machine', (M.gb/c.parts).toFixed(0) + ' GB') + kRow('Each search asks', 'all ' + c.parts)],
  slow:(c, M)=> ['The slowest part decides', kRow('Now and then slow', '1 of ' + c.parts*c.copies, 'warm') + kBars([['Wait for it', like(c, {hedge:0}).p99, kMs(like(c, {hedge:0}).p99), 'bad', !c.hedge], ['Ask a copy too', like(c, {hedge:1, copies:Math.max(2, c.copies)}).p99, kMs(like(c, {hedge:1, copies:Math.max(2, c.copies)}).p99), 'good', !!c.hedge]]) + kRow('Shown', '99 in 100 are faster') + kRow('Half answered in', kMs(M.p50))],
  busy:(c, M)=> ['Sale day', kRow('Searches', kN(c.rps) + '/s') + kRow('Just asked', c.cache ? kPct(M.hit) : 'not used', c.cache ? 'good' : '') + kRow('Times ' + c.parts + ' parts', kN(c.rps*(1 - M.hit)*c.parts) + '/s') + kRow('Machines', c.parts*c.copies) + kRow('Each is busy', kPct(M.use), M.use >= 1 ? 'bad' : 'good')],
  fresh:(c, M)=> ['Sold out, but still shown', kRow('Shop changes', kN(SELL) + '/s') + kRow('Lists are made new', c.fresh==='night' ? 'every night' : 'all the time', c.fresh==='night' ? 'bad' : 'good') + kRow('A change shows after', old(M.old), M.old > 60 ? 'bad' : 'good') + kRow('Sold out, shown', M.ghosts ? '3 in 100' : 'hardly any', M.ghosts ? 'bad' : 'good')],
  every:(c, M)=> ['How often are new ones added?', kBars([.2, 1, 30].map(e=>{ const L = load(Object.assign({}, c, {every:e})); return [e < 1 ? '5 times a s' : e===1 ? 'Every second' : 'Every 30 s', L.look, kPct(L.look/load(Object.assign({}, c, {fresh:'night'})).look - 1) + ' more', e < 1 ? 'bad' : '', e===c.every]; })) + kRow('A change shows after', old(M.old)) + kRow('Paying asks', 'the shop itself', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Products', big(c.all)) + kRow('Searches', kN(c.rps) + '/s') + kRow('Half answered in', M.stuck ? 'no limit' : kMs(M.p50), 'good') + kRow('99 in 100 within', M.stuck ? 'no limit' : kMs(M.p99), 'good') + kRow('A change shows after', old(M.old), 'good') + kRow('May break', 'one copy of each', 'good')],
};
SD_LIVE['product-search'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:14, thin, legend:[['ask', 'asks a part'], ['cdc', 'a change'], ['up', 'sold']], warm:()=> 260,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : 'good'}, {k:'tail', t:'99 in 100 within', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck || M.p99 > 200 ? 'bad' : 'good'}, {k:'rps', t:'Searches', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'busy', t:'Each machine', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : M.use > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['all', 'Products', big], ['rps', 'Searches', v=> kN(v) + '/s'], ['how', 'A search', v=> v==='read' ? 'reads every name' : 'reads two word lists'], ['parts', 'Parts'], ['copies', 'Copies of each part'], ['cache', 'A common search', v=> v ? 'is remembered' : 'is done again'], ['ill', 'One machine', v=> v ? 'is slow now and then' : 'is as fast as the others'], ['hedge', 'If a part is late', v=> v ? 'ask its copy too' : 'wait'], ['fresh', 'Changes', v=> v==='night' ? 'come at night' : 'flow in']], [['Read for one search', M=> M.rows, big, true], ['Half answered in', M=> M.stuck ? null : M.p50, kMs, true], ['99 in 100 within', M=> M.stuck ? null : M.p99, kMs, true], ['Each machine busy', M=> M.use, kPct, true], ['A change shows after', M=> M.old, old, true]]),
  operate:{
    start:{rps:300, all:5e7, how:'words', ill:1}, rps:[20, 12000], rate:'Searches', panels:[['parts', 'Parts'], ['slow', 'The slowest'], ['busy', 'The load'], ['fresh', 'Changes']],
    counts:[{k:'copies', t:'Copies of each part', kind:'search', min:1, max:8, all:1}],
    segs:[{k:'how', t:'A search', o:[['read', 'Reads every name'], ['words', 'Reads word lists']]}, {k:'parts', t:'Parts', when:S=> S.how==='words', o:[[1, '1'], [2, '2'], [4, '4'], [8, '8']]}, {k:'hedge', t:'If a part is late', when:S=> S.copies > 1, o:[[0, 'Wait'], [1, 'Ask its copy']]}, {k:'cache', t:'Common searches', o:[[0, 'Done again'], [1, 'Remembered']]}, {k:'fresh', t:'Changes', o:[['night', 'Every night'], ['stream', 'Flow in']]}],
    why(c, M){
      if(M.stuck) return `Every search reads **${big(M.rows)} ${c.how==='read' ? 'names' : 'entries'}** on each machine, ${M.look > 900 ? (M.look/1000).toFixed(1) + ' s' : kMs(M.look)} of work. ${c.parts > 1 ? `All ${c.parts} parts are asked each time, so only copies help with more buyers.` : 'Cut the lists into parts, so that several machines read at the same time.'}`;
      if(M.p99 > 200) return `Half of the searches take ${kMs(M.p50)}, but 1 in 100 takes **${kMs(M.p99)}** or more. A search is done when its slowest part is done.`;
      if(M.ghosts) return `Fast: 99 in 100 within ${kMs(M.p99)}. But the lists are from last night, and **3 in 100** products shown are already sold out.`;
      return `Half answered in **${kMs(M.p50)}**, 99 in 100 within ${kMs(M.p99)}, and a sold-out product is gone after ${old(M.old).replace('≈ ', 'about ')}.`;
    },
    goals:[
      {text:'Search **50 million products** and stand upright.', test:(c, M)=> c.all >= 5e7 && c.how==='words' && !M.stuck, win:'Parts are read at the same time.'},
      {text:'Answer 99 in 100 within **100 ms**, though one machine is slow.', test:(c, M)=> c.ill && !M.stuck && M.p99 < 100, win:'Ask its copy, and take the first answer.'},
      {text:'Get through a sale with **5,000 searches** a second.', test:(c, M)=> c.rps >= 4900 && !M.stuck, win:'More copies for more buyers, more parts for more products.'},
      {text:'Hide a **sold-out** product within seconds.', test:(c, M)=> M.old < 60 && !M.stuck, win:'The shop tells, the lists listen.'},
    ],
  },
};
}
