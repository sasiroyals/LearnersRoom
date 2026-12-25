/* 14-search.js: the live chapter "Search". From reading every article to lists of words, then to eight parts that are all
   asked at once. The small lists beside the board come from four real headlines. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kBusyCard, kDiff, kDots, kGate, kKeep, kLoad, kMs, kN, kOpen, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 8, READ = 1000, LIST = 3, SLOW = 2, LIMIT = 80;
/* m: million articles; how: scan or index; words in the question; parts the index is split into; slow: one machine is half as fast;
   copies of each part; cut: answer after 80 ms with what is there */
const base = {rps:100, m:.01, how:'scan', words:1, parts:1, slow:0, copies:1, cut:0};
const svc = c=> c.how==='scan' ? c.m*READ : 1 + c.m*LIST*c.words/c.parts;
const loads = c=> Array.from({length:c.parts}, (_, i)=> c.rps*svc(c)/1000/W*(c.slow && i===0 ? c.copies > 1 ? 2/(1 + 1/SLOW)/2 : SLOW : 1/c.copies));
function run(c, n, seed, keep = true){
  let P = []; const ms = svc(c); return kPlay({n, rate:c.rps, seed, keep, look:3.5, setup(s){ P = Array.from({length:c.parts}, (_, i)=> Array.from({length:c.copies}, (_, j)=> s.st('p' + i, W, {copy:j}))); },
    *make(r, s){
      const G = kGate(s, 'g'); let open = c.parts; r.parts = 0; yield ['go', 'u', 'api', RTT/2]; const t0 = s.t;
      for(let i = 0; i < c.parts; i++) s.side(function*(){ const pace = S=> c.slow && i===0 && S.copy ? SLOW : 1, S = P[i].slice().sort((a, b)=> (a.busy + a.q.length + 1)*pace(a) - (b.busy + b.q.length + 1)*pace(b))[0]; yield ['go', 'api', 'p' + i, .5, 'ask']; yield ['in', S, s.exp(ms)*(c.slow && i===0 && (S.copy || c.copies===1) ? SLOW : 1), 'api', 'ask']; yield ['back', 'api', 'p' + i, .5, 'res']; r.parts++; if(!--open) kOpen(s, G); });
      if(c.cut) s.at(s.t + LIMIT, ()=> kOpen(s, G)); yield ['take', G, 'api']; r.took = s.t - t0; r.got = r.parts; yield ['back', 'u', 'api', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const L = loads(c), busy = Math.max(...L), o = {L, busy, svc:svc(c), cap:c.rps/busy, bad:0, miss:0}; if(busy >= 1) return Object.assign(o, {stuck:true, out:o.cap});
  const q = run(c, 9000, 7, false).filter(r=> !r.bg); return Object.assign(kStats(q, c.rps), o, {miss:1 - q.reduce((s, r)=> s + (r.got || 0), 0)/q.length/c.parts, one:q.reduce((s, r)=> s + r.took, 0)/q.length});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Readers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), scan = c.how==='scan';
  N.push(kPart('api', 'app', tight ? 'Search' : 'Search server', 3.2, 0)); E.push(['u', 'api']);
  if(c.parts===1) N.push(kPart('p0', scan ? 'sql' : 'search', scan ? 'Articles' : tight ? 'Lists' : 'Lists of words', 7, 0, kLoad(M.busy)));
  else for(let i = 0; i < c.parts; i++){ const w = c.parts/2, low = i >= w ? 1 : 0; N.push(kPart('p' + i, 'search', tight ? String(i + 1) : 'Part ' + (i + 1), ...kAt(5.6 + i % w*(tight ? 1.7 : 2.3), -1.8 + (low - .5)*2.7), Object.assign({small:1, low}, kLoad(M.L[i]), M.L[i] < .7 || tight && M.L[i] < 1 ? {tag:''} : {}, c.copies > 1 ? {n:c.copies} : {}))); }
  for(let i = 0; i < c.parts; i++) E.push(['api', 'p' + i]); return {nodes:N, edges:E};
}
/* four headlines, their lists, and what a question finds */
const DOC = ['Red bike for sale', 'How to paint a bike', 'Red paint that lasts', 'A city for every bike'], NAME = ['A', 'B', 'C', 'D'], WORDS = DOC.map(d=> d.toLowerCase().split(' '));
const list = w=> WORDS.map((d, i)=> d.includes(w) ? i : -1).filter(i=> i >= 0), rare = w=> Math.log(1 + DOC.length/list(w).length);
const names = L=> L.map(i=> NAME[i]).join(' ') || 'none', score = (i, Q)=> Q.reduce((s, w)=> s + (WORDS[i].includes(w) ? rare(w) : 0), 0), like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  scan:(c, M)=> ['Looking for “bike”', kRow('Articles', kN(c.m*1e6)) + kRow('It reads', c.how==='scan' ? 'all of them' : 'one list', c.how==='scan' && c.m > .1 ? 'bad' : '') + kRow('That takes', kMs(M.svc), M.svc > 200 ? 'bad' : 'good') + kRow('Questions', kN(c.rps) + '/s') + kRow('It can answer', kN(M.cap) + '/s', M.stuck ? 'bad' : 'good')],
  lists:()=> ['The lists of four headlines', DOC.map((d, i)=> kRow(NAME[i], d)).join('') + kRow('bike', names(list('bike')), 'good') + kRow('red', names(list('red')), 'good') + kRow('paint', names(list('paint')), 'good')],
  both:()=> ['“red bike”', kRow('red', names(list('red'))) + kRow('bike', names(list('bike'))) + kRow('In both lists', names(list('red').filter(i=> list('bike').includes(i))), 'good') + kRow('Lists are sorted', 'one walk is enough')],
  rank:()=>{ const Q = ['red', 'bike'], R = DOC.map((d, i)=> [d, score(i, Q), i]).sort((a, b)=> b[1] - a[1]); return ['Points for “red bike”', kBars(R.map(([d, v, i])=> [`${NAME[i]}: ${d.split(' ').slice(0, 3).join(' ')}`, v, v.toFixed(1), ''])) + kRow('“red” is in', list('red').length + ' of 4') + kRow('“bike” is in', list('bike').length + ' of 4') + kRow('Worth more', 'the rarer word')]; },
  parts:(c)=> ['Split into how many parts?', kBars([1, 2, 4, 8].map(p=>{ const X = like(c, {parts:p, slow:0, cut:0}); return [`${p} part${p > 1 ? 's' : ''}`, X.svc, kMs(X.svc), X.stuck ? 'bad' : 'good', p===c.parts]; })) + kRow('Each part has', kN(c.m*1e6/c.parts) + ' articles') + kRow('Work for one question', c.parts + ' searches')],
  slow:(c, M)=>{ const A = like(c, {slow:0, copies:1, cut:0}), B = like(c, {slow:1, copies:1, cut:0}), C = like(c, {slow:1, copies:2, cut:0}); return ['The slowest part decides', kBars([['One part alone', M.svc, 0], ['All eight', A.p50 - RTT, 0], ['One is slow', B.p50 - RTT, c.slow && c.copies===1], ['Slow, but two copies', C.p50 - RTT, c.copies > 1]].map(([t, v, me])=> [t, v, kMs(v), '', me])) + kRow('Shown', 'half take longer')]; },
  cut:(c, M)=> ['Wait for all?', kRow('Answer after', c.cut ? kMs(LIMIT) + ' at most' : 'the last part') + kRow('Slowest 1% over', kMs(M.p99), 'good') + kRow('Results missing', kPct(M.miss), M.miss > .05 ? 'bad' : '') + kRow('Good for', 'searching articles') + kRow('Not for', 'counting money')],
  fresh:()=> ['A new article', kRow('Its words', 'in a new list') + kRow('Found after', '1 second') + kRow('Small lists', 'are joined later') + kRow('The article', 'in the database') + kRow('Lists lost?', 'build them again', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Articles', kN(c.m*1e6)) + kRow('Parts, copies', `${c.parts}, ${c.copies}`) + kRow('Half answered in', kMs(M.p50), 'good') + kRow('Slowest 1% over', kMs(M.p99)) + kRow('Could answer', kN(M.cap) + '/s', 'good')],
};
SD_LIVE.search = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'asks a part']], slow:12,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, kBusyCard(M.busy, c.parts > 1 ? 'Busiest part' : 'Busy'), {k:'miss', t:'Results missing', v:M.miss, fmt:kPct, tone:M.miss > .05 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', v=> kN(v) + '/s'], ['m', 'Articles', v=> kN(v*1e6)], ['how', 'It reads', v=> v==='scan' ? 'every article' : 'lists of words'], ['words', 'Words in a question'], ['parts', 'Parts'], ['slow', 'One machine', v=> v ? 'is slow' : 'like the others'], ['copies', 'Copies of each part'], ['cut', 'It waits', v=> v ? `${LIMIT} ms at most` : 'for all parts']], [['One search takes', M=> M.svc, kMs, true], ['Busiest', M=> M.busy, kPct, true], ['Results missing', M=> M.miss, kPct, true], kP99]),
  operate:{
    start:{m:10, how:'index', words:2}, rps:[10, 1500], rate:'Questions', panels:[['parts', 'Parts'], ['slow', 'The slowest'], ['cut', 'Waiting']],
    segs:[{k:'how', t:'It reads', o:[['scan', 'Every article'], ['index', 'Lists of words']]}, {k:'m', t:'Articles', o:[[1, '1 million'], [10, '10 million'], [40, '40 million']]}, {k:'parts', t:'Parts', o:[[1, '1'], [2, '2'], [4, '4'], [8, '8']]}, {k:'copies', t:'Copies of each part', o:[[1, '1'], [2, '2']]}, {k:'slow', t:'One machine', o:[[0, 'Like the others'], [1, 'Is slow']]}, {k:'cut', t:'It waits', o:[[0, 'For all parts'], [1, '80 ms at most']]}],
    why(c, M){
      if(c.how==='scan') return `For each question it reads all ${kN(c.m*1e6)} articles. That takes **${kMs(M.svc)}**, whatever you ask for.`;
      if(M.stuck) return `One search in ${c.parts > 1 ? 'one part' : 'the lists'} takes ${kMs(M.svc)}, and the busiest machine would be **${kPct(M.busy)}** busy. ${c.slow && c.copies===1 ? 'The slow machine holds everybody up, because every question needs it.' : 'Smaller parts are searched faster, and more copies share the work.'}`;
      if(c.cut && M.miss > .001) return `After ${LIMIT} ms it answers with what is there. **${kPct(M.miss)}** of the results are missing, and nobody waits longer.`;
      return c.parts > 1 ? `Each part needs ${kMs(M.svc)} on average, but the answer needs **all ${c.parts}**. So half of the questions take longer than ${kMs(M.p50 - RTT)} in there.${c.slow ? c.copies > 1 ? ' Most questions now go to the faster copy.' : ' The slow one makes every question slow.' : ''}` : `The list for a word is found at once. Reading it and giving points takes **${kMs(M.svc)}**.`;
    },
    goals:[
      {text:'Search **40 million** articles, 100 times a second.', test:(c, M)=> c.m===40 && c.rps >= 100 && !M.stuck, win:'Every machine searches its own small part.'},
      {text:'Make one machine **slow**, and get the slowest 1% over 300 ms.', test:(c, M)=> c.slow===1 && c.m===40 && !M.stuck && M.p99 > 300, win:'One slow machine in eight makes every question slow.'},
      {text:'Keep it slow, and get the slowest 1% **under 130 ms**.', test:(c, M)=> c.slow===1 && c.m===40 && !M.stuck && M.p99 < 130, win:'You stopped waiting for the last one.'},
      {text:'Answer **400** a second with less than 2% missing.', test:(c, M)=> c.m===40 && c.rps >= 400 && !M.stuck && M.miss < .02, win:'Parts make one search fast. Copies make many searches possible.'}],
  },
};
}
