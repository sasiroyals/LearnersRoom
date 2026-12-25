/* 14-hybrid-search.js: the live chapter "Hybrid search and reranking". Four people look for something in a shop with 14 things. The lists beside the
   board are really worked out: words with BM25, meaning with the angle between lists of numbers, both together by their places (aiHybrid). */
import { SD_LIVE } from './13s-story.js';
import { kaiPer, kaiStops, kaiUsd } from './13u-live-ai.js';
import { AI_PRODUCTS, AI_QUERIES, aiHybrid } from './13u-live-find.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { aiEmbed, aiRerank, aiVector } from './70-aisd-1-retrieval.js';
{
const NAME = ['Travel mug', 'Thermos flask', 'Coffee grinder', 'Hot water bottle', 'Glass teapot', 'Tea infuser', 'Tea towels', 'TX-4471 charger', 'Phone charger', 'Charging pad', 'Car charger', 'Power bank', 'Rain jacket', 'Hiking boots'];
const SHORT = {0:'mug', 1:'flask', 4:'teapot', 5:'infuser'};
const NET = 20, WORDS = 8, TOP = 20, LONG = 100, SHOP = 1e6;   /* ms on the way and back; ms to look words up (assumed); how many the close reader gets, and how long each is; things in a real shop */
/* q: which of the four asks; how: by words, by meaning, or both; rr: a close reader puts the best first; rs: how many of those */
const base = {rps:10, q:2, how:'word', rr:0, rs:1};
const E = aiEmbed({}), V = aiVector({n:SHOP}), R = aiRerank({top:TOP, chunk:LONG});
/* a close reader cannot run here. For its order, meaning and rare words are added up for each pair: that is not how it works inside, but it looks at the same two things */
const find = kKeep(({q, how, rr})=>{
  const H = aiHybrid(q), top = H.kw[0].s, word = new Map(H.kw.map(r=> [r.i, r.s])), mean = new Map(H.vec.map(r=> [r.i, r.s])), L = how==='word' ? H.kw : how==='mean' ? H.vec : H.fused;
  const S = rr ? L.slice(0, 5).map(r=> ({i:r.i, s:mean.get(r.i) + (word.get(r.i) || 0)/top})).sort((a, b)=> b.s - a.s) : L, rel = H.Q.rel;
  return {H, L:S.slice(0, 5), hit:rel.filter(x=> S.slice(0, 3).some(r=> r.i===x)).length/rel.length, first:rel.includes(S[0].i) ? 1 : 0};
});
const solve = kKeep(c=>{
  const F = find({q:c.q, how:c.how, rr:c.rr}), A = AI_QUERIES.map((_, q)=> find({q, how:c.how, rr:c.rr})), sum = k=> A.reduce((s, x)=> s + x[k], 0)/A.length, use = c.rr ? c.rps/R.qps/c.rs : 0;
  const w = c.how==='mean' ? 0 : WORDS, m = c.how==='word' ? 0 : E.queryMs + V.ms, line = use < 1 ? use/(1 - use)/2*1000/R.qps/c.rs : Infinity;
  const o = {F, hit:F.hit, first:F.first, all:sum('hit'), firsts:sum('first'), use, busy:use, w, m, look:c.rr ? R.ms + line : 0, bad:0, machines:Math.ceil(c.rps/R.qps/.7), month:R.usdHour*730*c.rs*(c.rr ? 1 : 0)};
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:R.qps*c.rs, took:NaN}) : Object.assign(o, {took:NET + Math.max(w, m) + o.look});
});
const thin = c=> Math.max(1, Math.round(c.rps/20));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, w = ['kw', WORDS/1000, 0], m = ['v', E.queryMs/1000 + V.ms/1000, 0];
  return kaiStops({n, rate:c.rps/z, seed, keep, look:22, front:['u', 'app'], seats:{rr:c.rs}, stops:(s, r)=>{ r.end = M.hit < 1 ? 'wait' : 'res'; return [...(c.how==='both' ? [[w, m]] : c.how==='word' ? [w] : [m]), ...(c.rr ? [['rr', z/R.qps, 0]] : [])]; }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'Shoppers', ...kAt(0, .2))], G = []; if(c.off) return {nodes:N, edges:G}; const M = solve(c), two = c.how==='both';
  N.push(kPart('app', 'app', 'Search', ...kAt(3, .2), {tag:two ? 'joins two lists' : ''})); G.push(['u', 'app']);
  if(c.how!=='mean'){ N.push(kPart('kw', 'search', tight ? 'Words' : 'By words', ...kAt(6.3, two ? -2 : .2))); G.push(['app', 'kw']); }
  if(c.how!=='word'){ N.push(kPart('v', 'vector', tight ? 'Meaning' : 'By meaning', ...kAt(two ? 7.2 : 6.3, .2 + (two ? .3 : 0)))); G.push(['app', 'v']); }
  if(c.rr){ N.push(kPart('rr', 'embed', c.rs > 1 ? c.rs + ' readers' : 'Close reader', ...kAt(5, 2.9), Object.assign({low:1, n:Math.min(3, c.rs)}, kLoad(M.use)))); G.push(['app', 'rr']); }
  return {nodes:N, edges:G};
}
/* the first places of a list; green ones are what the shopper wants */
const top = (L, rel, n = 3, f = r=> r.s.toFixed(2))=> L.slice(0, n).map((r, i)=> kRow(`${i + 1}. ${NAME[r.i]}`, f(r), rel.includes(r.i) ? 'good' : '')).join('');
const like = (c, o)=> solve(Object.assign({}, c, o)), quote = c=> `“${AI_QUERIES[c.q].q}”`;
const PANELS = {
  word:(c, M)=>{ const F = find({q:c.q, how:'word', rr:0}), Q = AI_QUERIES[c.q]; return [quote(c), kRow('By words', 'points') + top(F.L, Q.rel) + kRow('Wanted', Q.rel.map(i=> SHORT[i] || NAME[i]).join(' and ')) + kRow('In the first three', `${Q.rel.filter(x=> F.L.slice(0, 3).some(r=> r.i===x)).length} of ${Q.rel.length}`, F.hit < 1 ? 'bad' : 'good')]; },
  flask:()=> ['Why is the flask missing?', kRow('Asked', 'coffee, hot, commute') + kRow('The mug', 'hot, commute', 'good') + kRow('The flask', 'hot or cold drinks', 'bad') + kRow('“coffee” is in', 'the grinder') + kRow('It counts', 'letters, not sense', 'warm')],
  mean:(c, M)=>{ const F = find({q:c.q, how:'mean', rr:0}), Q = AI_QUERIES[c.q]; return [quote(c), kRow('By meaning', 'how near') + top(F.L, Q.rel, 4) + kRow('Wanted', Q.rel.map(i=> SHORT[i] || NAME[i]).join(' and ')) + kRow('In the first three', `${Q.rel.filter(x=> F.L.slice(0, 3).some(r=> r.i===x)).length} of ${Q.rel.length}`, F.hit < 1 ? 'bad' : 'good')]; },
  code:(c)=>{ const F = find({q:1, how:'mean', rr:0}); return ['“TX-4471 charger”', kRow('By meaning', 'how near') + top(F.L, AI_QUERIES[1].rel, 5) + kRow('It understands', 'a charger', 'good') + kRow('Not', 'which one', 'bad')]; },
  both:(c)=>{ const H = aiHybrid(c.q), rel = H.Q.rel, pl = (L, i)=>{ const k = L.slice(0, 5).findIndex(r=> r.i===i); return k < 0 ? '–' : String(k + 1); }; return ['Join them by their places', kRow('', 'words · meaning') + H.fused.slice(0, 4).map(r=> kRow(NAME[r.i], `${pl(H.kw, r.i)} · ${pl(H.vec, r.i)}`, rel.includes(r.i) ? 'good' : '')).join('') + kRow('Points', '1 ÷ (60 + place)') + kRow('High in both', 'comes first', 'good')]; },
  all:(c)=> ['All four questions', kBars([['word', 'Words'], ['mean', 'Meaning'], ['both', 'Both']].map(([k, t])=>{ const x = like(c, {how:k, rr:0}); return [t, x.all, kPct(x.all), x.all > .99 ? 'good' : 'bad', c.how===k]; })) + kRow('Shown', 'wanted, in first 3') + kRow('Words miss', 'other words') + kRow('Meaning misses', 'part numbers') + kRow('Together', 'none is missed', 'good')],
  rank:(c, M)=>{ const F = find({q:c.q, how:'both', rr:1}), Q = AI_QUERIES[c.q]; return ['Read the best closely', top(F.L, Q.rel, 3) + kRow('It reads', TOP + ' things') + kRow('Each together with', 'the question') + kRow('That takes', kMs(R.ms), 'warm') + kRow('Wanted comes first', `${Math.round(like(c, {rr:0}).firsts*4)} → ${Math.round(like(c, {rr:1}).firsts*4)} of 4`, 'good')]; },
  time:(c, M)=> ['How long does it take?', kBars([['Words', WORDS, kMs(WORDS)], ['Meaning', E.queryMs + V.ms, kMs(E.queryMs + V.ms)], ['Close reader', M.look, kMs(M.look), 'bad']]) + kRow('The first two', 'at the same time', 'good') + kRow('One reader does', Math.round(R.qps) + '/s') + kRow('Questions', kaiPer(c.rps)) + kRow('Readers', String(c.rs), M.stuck ? 'bad' : 'good')],
  need:(c, M)=> ['Which do you need?', kRow('Names and codes', 'by words') + kRow('Descriptions', 'by meaning') + kRow('Real people', 'both', 'good') + kRow('Order matters', 'a close reader') + kRow('It costs', kaiUsd(R.usdHour*730) + ' a month each', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('Found', kPct(M.all) + ' of what they want', 'good') + kRow('Wanted comes first', `${Math.round(M.firsts*4)} of 4`, 'good') + kRow('It takes', kMs(M.took), 'good') + kRow('Lists joined by', 'their places') + kRow('Close readers', String(c.rs)) + kRow('In a month', kaiUsd(M.month))],
};
SD_LIVE['hybrid-search'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:10, thin, legend:[['up', 'asks a part'], ['wait', 'something is missing']], warm:()=> 400,
  cards:(c, M)=> [{k:'hit', t:'Wanted, in the first 3', v:M.hit, fmt:v=> v===1 ? 'all of it' : v ? 'half of it' : 'nothing', tone:M.hit===1 ? 'good' : M.hit ? 'warm' : 'bad'}, {k:'all', t:'Over all four questions', v:M.all, fmt:kPct, tone:M.all > .99 ? 'good' : 'warm'}, {k:'first', t:'Wanted comes first', v:M.firsts, fmt:v=> Math.round(v*4) + ' of 4', tone:M.firsts===1 ? 'good' : ''}, {k:'took', t:'It takes', v:M.took, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:!isFinite(M.took) || M.took > 150 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['q', 'Somebody looks for', v=> `“${AI_QUERIES[v].q}”`], ['how', 'It searches', v=> ({word:'by words', mean:'by meaning', both:'in both ways'})[v]], ['rr', 'A close reader', v=> v ? 'puts the best first' : 'is not there'], ['rps', 'Questions', kaiPer], ['rs', 'Close readers', kN]], [['Wanted, in the first 3', M=> M.hit, kPct, false], ['Over all four', M=> M.all, kPct, false], ['It takes', M=> M.stuck ? null : M.took, kMs, true]]),
  operate:{
    start:{rps:20, q:0}, rps:[10, 500], rate:'Questions', panels:[['word', 'By words'], ['mean', 'By meaning'], ['both', 'Joined'], ['all', 'All four']],
    counts:[{k:'rs', t:'Close readers', most:12, when:S=> !!S.rr}],
    segs:[{k:'q', t:'Somebody looks for', o:[[0, 'Hot coffee'], [1, 'TX-4471'], [2, 'A rain jacket'], [3, 'A tea gift']]}, {k:'how', t:'It searches', o:[['word', 'By words'], ['mean', 'By meaning'], ['both', 'Both ways']]}, {k:'rr', t:'A close reader', o:[[0, 'No'], [1, 'Puts the best first']]}],
    why(c, M){
      if(M.stuck) return `A close reader does ${Math.round(R.qps)} questions a second, and ${kaiPer(c.rps)} come. **A line grows** in front of ${c.rs > 1 ? `the ${c.rs} of them` : 'it'}.`;
      const f = NAME[M.F.L[0].i], miss = AI_QUERIES[c.q].rel.filter(x=> !M.F.L.slice(0, 3).some(r=> r.i===x)).map(i=> NAME[i]);
      return miss.length ? `First comes “${f}”. But **${miss.join(' and ')}** ${miss.length > 1 ? 'are' : 'is'} not among the first three. ${c.how==='word' ? 'It does not share the words of the question.' : 'By meaning, other things lie just as near.'}` : `What the shopper wants is among the first three, and first comes **${f}**. Over all four questions, ${kPct(M.all)} of what they want is there.`;
    },
    goals:[
      {text:'Find **all** that is wanted, for **all four** questions.', test:(c, M)=> M.all > .99 && !M.stuck, win:'One counts letters, the other understands. You need both.'},
      {text:'Put something they want **in first place**, all four times.', test:(c, M)=> M.firsts===1 && M.all > .99 && !M.stuck, win:'Finding is one job. Putting in order is another.'},
      {text:'Do that for **200 questions** a second.', test:(c, M)=> c.rps >= 196 && M.firsts===1 && M.all > .99 && !M.stuck, win:'Only the close reader needs more machines. The searches hardly notice.'},
    ],
  },
};
}
