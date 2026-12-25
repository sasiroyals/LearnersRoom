/* 14-semantic-search.js: the live design "Semantic product search". Words and meaning, what is in stock, and 3,000 searches a second in the evening.
   How many good products are found is counted over the example catalog (aiHybridAll); times and machines come from aiVector, aiEmbed and aiRerank. */
import { SD_LIVE } from './13s-story.js';
import { kaiSec, kaiStops, kaiUsd } from './13u-live-ai.js';
import { aiHybridAll } from './13u-live-find.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { aiEmbed, aiRerank, aiVector } from './70-aisd-1-retrieval.js';
{
const GOODS = 1e7, NET = .02, WORDS = .008, FIT = .2, SAME = .5, STOCK = 2e6, TEXT = 2e4, HIT = .001;   /* products; s on the way, s in the word index; one in five is in stock in her size (assumed); half of all searches were made a moment ago (assumed); changes of price or stock, and of texts, in a day (assumed) */
const V = aiVector({n:GOODS}), E = aiEmbed({}), R = aiRerank({model:'small', top:20, chunk:100}), R50 = aiRerank({model:'small', top:50, chunk:100}), FOUND = {word:aiHybridAll('keyword'), mean:aiHybridAll('vector'), both:aiHybridAll('hybrid')};
/* rps searches a second; how: 'word', 'mean' or 'both'; top: how many a close reader looks at, 0: none; stock: she wants what can be bought: 0 no, 'after' or 'in' the search; cache: answers are kept for some minutes; rs: close readers */
const base = {rps:2, how:'word', top:0, stock:0, cache:0, rs:1};
const solve = kKeep(c=>{
  const far = c.rps*(c.cache ? 1 - SAME : 1), K = c.top===50 ? R50 : R, ur = c.top ? far/K.qps/c.rs : 0, vec = c.how!=='word', em = Math.max(1, Math.ceil(far/E.queryS/.8)), line = ur < 1 ? ur/(1 - ur)/2/K.qps/c.rs : Infinity;
  const search = Math.max(c.how!=='mean' ? WORDS : 0, vec ? (E.queryMs + V.ms)/1000 : 0), rank = c.top ? K.ms/1000 + line : 0, work = NET + search + rank, left = !c.stock ? 20 : c.stock==='in' ? 20 : Math.round(20*FIT);
  const o = {far, ur, em, search, rank, left, found:FOUND[c.how], use:ur, busy:ur, month:(c.top ? c.rs*R.usdHour*730 : 0) + (vec ? em*E.usdHour*730 + V.usdMonth*2 : 0), need:c.top ? Math.ceil(far/K.qps/.8) : 0, first:c.top ? 1 : 0, bad:0};
  return ur >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:K.qps*c.rs/(c.cache ? 1 - SAME : 1), took:NaN}) : Object.assign(o, {took:work});
});
const thin = c=> Math.max(1, Math.round(c.rps/5));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1; return kaiStops({n, rate:c.rps/z, seed, keep, front:['u', 'app'], look:260, seats:{rr:M.stuck ? 2 : 1e6}, stops:(s, r)=>{
    const old = c.cache && s.R() < SAME, a = c.how!=='mean' ? [['w', WORDS, 0]] : [], b = c.how!=='word' ? [['v', M.search, 0]] : []; if(c.stock==='after' && s.R() > .4) r.end = 'wait';
    return [...(c.cache ? [['ca', HIT, 0]] : []), ...(old ? [] : [...(a.length && b.length ? [[...a, ...b]] : [...a, ...b]), ...(c.top ? [['rr', M.stuck ? 2*z/(R.qps*c.rs) : R.ms/1000, 0]] : [])])]; }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', c.rps < 10 ? 'Lena' : 'Shoppers', ...kAt(0, .2))], X = []; if(c.off) return {nodes:N, edges:X}; const M = solve(c);
  N.push(kPart('app', 'app', 'Search', ...kAt(3.1, .2), {tag:c.stock==='after' ? 'throws out sold ones' : ''})); X.push(['u', 'app']);
  if(c.how!=='mean'){ N.push(kPart('w', 'search', 'Words', ...kAt(3.7, -2.5), {tag:c.stock==='in' ? 'in stock only' : ''})); X.push(['app', 'w']); }
  if(c.how!=='word'){ N.push(kPart('v', 'vector', 'Meaning', ...kAt(6.8, -1.9), {tag:c.stock==='in' ? 'in stock only' : ''})); X.push(['app', 'v']); }
  if(c.top){ N.push(kPart('rr', 'embed', c.rs > 1 ? c.rs + ' readers' : 'Close reader', ...kAt(6.9, .9), Object.assign({n:Math.min(3, c.rs)}, kLoad(M.ur)))); X.push(['app', 'rr']); }
  if(c.cache){ N.push(kPart('ca', 'cache', tight ? 'Kept' : 'Kept answers', ...kAt(3.5, 2.9), {low:1, tag:'knows half'})); X.push(['app', 'ca']); }
  return {nodes:N, edges:X};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), in10 = kPct;
const PANELS = {
  word:(c, M)=> ['“Something warm for rain”', kRow('Words in the text', '“rain”, “warm”') + kRow('The jacket', '“waterproof, lined”') + kRow('Is it found?', c.how==='word' ? 'no' : 'yes', c.how==='word' ? 'bad' : 'good') + kRow('What is found', '“Rain”, a novel', 'warm') + kRow('Good ones found', in10(M.found), M.found < .7 ? 'bad' : 'good')],
  mean:(c, M)=> ['Close in meaning', kRow('Her words', 'become 768 numbers') + kRow('In', kaiSec(E.queryMs/1000)) + kRow('Nearest of 10M', `in ${V.ms.toFixed(1)} ms`, 'good') + kRow('“warm for rain”', 'finds the jacket', 'good') + kRow('“XR-4417”', 'finds any charger', 'bad') + kRow('Good ones found', in10(M.found), M.found < .8 ? 'warm' : 'good')],
  both:(c)=> ['Good ones found', kBars([['By words', FOUND.word, kPct(FOUND.word), '', c.how==='word'], ['By meaning', FOUND.mean, kPct(FOUND.mean), '', c.how==='mean'], ['By both', FOUND.both, kPct(FOUND.both), 'good', c.how==='both']]) + kRow('Counted over', 'our example shop') + kRow('Both at once', 'no slower', 'good') + kRow('High on both lists', 'comes first')],
  rank:(c, M)=> ['The best 20, read closely', kRow('Before', 'each thing alone') + kRow('Now', 'with her question', 'good') + kRow('It reads', '20 texts') + kRow('In', kaiSec(R.ms/1000), 'good') + kRow('Lined, waterproof', '4th → 1st', 'good') + kRow('An answer in', M.stuck ? 'no time' : kaiSec(M.took))],
  stock:(c, M)=> ['What Lena can buy', kRow('Found', '20') + kRow('In stock, in her size', '1 in 5') + kBars([['Sort out after', 20*FIT, String(Math.round(20*FIT)), 'bad', c.stock==='after'], ['Only look there', 20, '20', 'good', c.stock==='in']]) + kRow('Her page shows', `${M.left} of 20`, M.left < 10 ? 'bad' : 'good') + kRow('More would have', 'been there', 'warm')],
  load:(c, M)=> ['The evening', kRow('Searches', kN(c.rps) + '/s') + kRow('Reach the reader', kN(M.far) + '/s') + kRow('One reader does', kN(R.qps) + '/s') + kRow('There are', String(c.rs), M.ur >= 1 ? 'bad' : 'good') + kRow('It would take', String(M.need), M.need > c.rs ? 'bad' : 'good') + kRow('One vector store', kN(V.qps) + '/s', 'good')],
  cache:(c)=>{ const a = like(c, {cache:0}), b = like(c, {cache:1}); return ['Asked a moment ago', kRow('“winter jacket”', '40 times a minute') + kRow('Known already', '1 in 2', 'good') + kBars([['Without', a.need, a.need + ' readers', 'bad', !c.cache], ['With', b.need, b.need + ' readers', 'good', !!c.cache]]) + kRow('Kept for', '5 minutes') + kRow('A known one takes', '1 ms', 'good') + kRow('Price and stock', 'are read anew', 'good')]; },
  change:()=> ['What changes in a day', kBars([['Price, stock', STOCK, kN(STOCK), 'good'], ['Texts', TEXT, kN(TEXT), 'warm']]) + kRow('A new price', 'one field, no GPU', 'good') + kRow('A new text', 'new numbers') + kRow('One GPU does', kN(E.chunkS) + ' texts/s') + kRow('All of today’s', kaiSec(TEXT/E.chunkS), 'good')],
  wide:(c)=>{ const a = like(c, {top:20}), b = like(c, {top:50}); return ['Read 20 or 50?', kBars([['Readers for 20', a.need, String(a.need), 'good', c.top===20], ['Readers for 50', b.need, String(b.need), 'bad', c.top===50]]) + kRow('Time for 20', kaiSec(R.ms/1000)) + kRow('Time for 50', kaiSec(R50.ms/1000)) + kRow('People look at', 'the first five') + kRow('So here', '20 is enough', 'good')]; },
  sum:(c, M)=> ['The whole design', kRow('Searches', kN(c.rps) + '/s') + kRow('An answer in', M.stuck ? 'no time' : kaiSec(M.took), 'good') + kRow('Good ones found', in10(M.found), 'good') + kRow('She can buy', `${M.left} of 20`, 'good') + kRow('Close readers', String(c.rs)) + kRow('A month', kaiUsd(M.month))],
};
SD_LIVE['semantic-search'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'asks a part'], ['wait', 'a half-empty page']], warm:()=> 3000,
  cards:(c, M)=> [{k:'found', t:'Good ones found', v:M.found, fmt:kPct, tone:M.found > .85 ? 'good' : M.found > .65 ? 'warm' : 'bad'}, {k:'took', t:'Answered in', v:M.took, fmt:v=> isFinite(v) ? kaiSec(v) : 'no end', tone:!isFinite(M.took) ? 'bad' : M.took > .3 ? 'warm' : 'good'}, {k:'left', t:'She can buy', v:M.left, fmt:v=> c.stock ? Math.round(v) + ' of 20' : 'who knows', tone:!c.stock ? '' : M.left < 10 ? 'bad' : 'good'}, {k:'month', t:'GPUs, stores', v:M.month, fmt:v=> v ? kaiUsd(v) : 'none', tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Searches', v=> kN(v) + '/s'], ['how', 'It looks for', v=> ({word:'the words', mean:'the meaning', both:'words and meaning'})[v]], ['top', 'Read closely', v=> v ? 'the best ' + v : 'nothing'], ['stock', 'Sold out', v=> ({0:'nobody minds', after:'is thrown out at the end', in:'is never looked at'})[v]], ['cache', 'Answers', v=> v ? 'are kept 5 minutes' : 'are made anew'], ['rs', 'Close readers', kN]], [['Good ones found', M=> M.found, kPct, false], ['Answered in', M=> M.stuck ? null : M.took, kaiSec, true], ['A month', M=> M.month || null, kaiUsd, true]]),
  operate:{
    start:{rps:100, top:20, stock:'after'}, rps:[10, 5000], rate:'Searches', panels:[['both', 'What is found'], ['stock', 'What is left'], ['load', 'The machines'], ['cache', 'Asked before']],
    counts:[{k:'rs', t:'Close readers', most:24, when:S=> !!S.top}],
    segs:[{k:'how', t:'Look for', o:[['word', 'Words'], ['mean', 'Meaning'], ['both', 'Both']]}, {k:'top', t:'Read closely', o:[[0, 'Nothing'], [20, 'Best 20'], [50, 'Best 50']]}, {k:'stock', t:'Sold-out things', o:[['after', 'Out at the end'], ['in', 'Never looked at']]}, {k:'cache', t:'Answers', o:[[0, 'Made anew'], [1, 'Kept 5 min']]}],
    why(c, M){
      if(M.stuck) return `${kN(M.far)} searches a second reach the close readers. One does ${kN((c.top===50 ? R50 : R).qps)}, and there ${c.rs > 1 ? 'are' : 'is'} **${c.rs}**. It would take ${M.need}.`;
      if(M.left < 10) return `20 things are found, and then those she cannot buy are thrown out. **${M.left} are left**, though the shop has many more.`;
      if(c.how!=='both') return `Looking for the ${c.how==='word' ? 'words finds only what is written the same way' : 'meaning misses exact names and numbers'}: **${kPct(M.found)}** of the good ones.`;
      return `${kPct(M.found)} of the good ones are found, all of them can be bought, and it takes **${kaiSec(M.took)}**. That costs ${kaiUsd(M.month)} a month.${c.top ? '' : ' But the best may stand in fourth place.'}`;
    },
    goals:[
      {text:'Find at least **9 in 10** good ones, and show only what **can be bought**.', test:(c, M)=> M.found >= .9 && M.left===20 && !M.stuck, win:'Two ways of looking, and both only where it is in stock.'},
      {text:'The evening comes: **3,000 searches** a second, still read closely.', test:(c, M)=> c.rps >= 2940 && M.found >= .9 && M.left===20 && c.top && !M.stuck, win:'Do not work out twice what half of them ask.'},
      {text:'The same for under **$9,000** a month.', test:(c, M)=> c.rps >= 2940 && M.found >= .9 && M.left===20 && c.top && !M.stuck && M.month < 9000, win:'The dearest part should see as little as it can.'},
    ],
  },
};
}
