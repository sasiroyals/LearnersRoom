/* 14-top-k.js: the live design "Top K". A hundred thousand videos watched unequally, given to counters by a real rule; the sketch is
   really filled, and its mistakes are compared with the true counts. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kN, kPart, kPct, kPlay, kPopular, kRand, kRow } from './13u-live-kit.js';
{
const VIDS = 100000, DB = 5000, ONE = 50000, SERVERS = 100, SAVE = 10, LOOK = 2e6, pop = kPopular(VIDS, .9);
/* rps views a second; how: row (one row for each video), mem (counted in memory); n counters; pre: servers count for a second before
   they send; heap: each counter keeps its own top list; win: all or hour; sk: a sketch instead of exact counts; dead: a counter is
   gone; log: views are kept, so they can be counted again */
const base = {rps:2000, how:'row', n:1, pre:0, heap:0, win:'all', sk:0, dead:0, log:0};
const mix = v=> { v = Math.imul(v ^ v >>> 16, 0x45d9f3b); v = Math.imul(v ^ v >>> 16, 0x45d9f3b); return (v ^ v >>> 16) >>> 0; };
/* what reaches each counter: every view, or one message for each video a server has seen in that second */
const share = kKeep(c=>{ const S = new Float64Array(c.n); for(let i = 0; i < VIDS; i++){ const v = c.rps*pop.p(i); S[mix(i + 1) % c.n] += c.pre ? SERVERS*(1 - Math.exp(-v/SERVERS)) : v; } return {each:[...S], sent:S.reduce((a, b)=> a + b, 0)}; });
/* four rows of small counters, filled with an hour of views (scaled); how wrong is it for the ten most watched? */
const sketch = kKeep(({w})=>{ const T = Array.from({length:4}, ()=> new Float64Array(w)), v = i=> 1e6*pop.p(i); for(let i = 0; i < VIDS; i++) for(let k = 0; k < 4; k++) T[k][mix(i*4 + k + 9) % w] += v(i);
  const est = i=> Math.min(...T.map((t, k)=> t[mix(i*4 + k + 9) % w])); let e = 0, worst = 0; for(let i = 0; i < 10; i++) e += (est(i) - v(i))/v(i)/10; const list = Array.from({length:VIDS}, (_, i)=> [est(i), i]).sort((a, b)=> b[0] - a[0]).slice(0, 10).filter(x=> x[1] < 10).length; return {err:e, right:list}; });
const load = c=>{ if(c.how==='row') return {each:[c.rps], sent:c.rps, big:c.rps, busy:c.rps/DB, cap:DB}; const S = share({rps:c.rps, n:c.n, pre:c.pre}), big = Math.max(...S.each); return Object.assign({}, S, {big, busy:big/ONE, cap:ONE}); };
const find = c=> c.heap ? c.n*10/LOOK*1000 : 1e8/LOOK*1000;   /* ms to look through all of them, 100 million videos in real life */
const thin = c=> Math.max(1, Math.round(c.rps/900));
function run(c, n, seed, keep = true){
  const L = load(c), z = thin(c); let S, turn = 0; const sum = L.each.reduce((a, b)=> a + b, 0);
  return kPlay({n:Math.min(n, 4000), rate:c.rps/z, seed, keep, look:9,
    setup(s){ S = Array.from({length:c.n}, (_, i)=> s.st('n' + (c.n > 2 ? 0 : i), 4)); if(c.how==='row') S = [s.st('db', 4)];
      const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'who', 'top', 12, 'req']; yield ['back', 'who', 'top', 12]; }); s.at(s.t + 40 + s.exp(60), go); }; if(c.heap || c.how==='row') go();
      if(c.how==='mem') for(let t = 100; t < 6000; t += 200) s.at(t, ()=> S.forEach((q, i)=> (c.n <= 2 || i===0) && s.side(function*(){ yield ['go', q.id, 'top', 40, 'cdc']; }))); },
    *make(r, s){
      const gap = c.pre ? L.sent/c.rps : 1; yield ['go', 'u', c.how==='row' ? 'app' : 'app', 12]; if(s.R() > gap) return;
      let i = 0, u = s.R()*sum; while(i < S.length - 1 && (u -= L.each[i]) > 0) i++; const q = S[i], ms = s.exp(4000/L.cap)*z, dead = c.dead && i===S.length - 1;
      if(c.how==='mem'){ yield ['go', 'app', 'log', 6, 'up']; yield 6; yield ['go', 'log', q.id, 6, dead ? 'fail' : 'up']; if(dead) return; yield ['in', q, ms*(c.pre ? 1 : 1), 'log', 'up']; }
      else { yield ['go', 'app', 'db', 4, 'up']; yield ['in', q, ms, 'app', 'up']; }
    }});
}
const solve = kKeep(c=>{
  const L = load(c), sk = c.sk ? sketch({w:2000}) : null, o = Object.assign({}, L, {find:find(c), err:sk ? sk.err : 0, right:sk ? sk.right : 10, mem:c.sk ? 4*2000*8 : VIDS*50, lost:c.dead ? c.log ? 0 : L.each[L.each.length - 1]*(c.pre ? c.rps/L.sent : 1)*SAVE : 0, again:c.dead && c.log ? L.each[L.each.length - 1]*SAVE/(ONE - L.each[L.each.length - 1]) : 0});
  return o.busy >= 1 ? Object.assign(o, {stuck:true, out:L.cap, come:L.big, bad:0}) : Object.assign(o, {bad:0, out:c.rps});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Viewers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('app', 'app', tight ? 'Servers' : 'App servers', ...kAt(2.8, 0), {n:4})); E.push(['u', 'app']);
  if(c.how==='row'){ N.push(kPart('db', 'sql', 'View counts', ...kAt(6.2, 0), kLoad(M.busy)), kPart('who', 'client', 'Top page', ...kAt(6.4, -2.4), {small:1, tag:''})); E.push(['app', 'db'], ['who', 'db']); N[N.length - 2].id = 'db'; return {nodes:N, edges:E}; }
  N.push(kPart('log', 'kafka', 'View stream', ...kAt(5.4, 0), {tag:c.log ? 'Kept for a day' : ''})); E.push(['app', 'log']);
  const many = c.n > 2, k = many ? 1 : c.n; for(let i = 0; i < k; i++){ const y = (i - (k - 1)/2)*1.45, gone = c.dead && i===k - 1, v = M.each[many ? M.each.indexOf(M.big) : i]/ONE; N.push(kPart('n' + i, 'worker', many ? `Counters ×${c.n}` : c.n===1 ? 'Counter' : 'Counter ' + (i + 1), ...kAt(8.2 - Math.abs(y)*.1, y), Object.assign({n:many ? Math.min(6, c.n) : 1, down:many && c.dead && !c.log ? 1 : 0, small:0}, gone && !many ? {state:c.log ? 'warm' : 'dead', down:c.log ? 0 : 1, tag:c.log ? 'Counts again' : 'Gone'} : Object.assign(kLoad(v), k > 2 && v < .9 ? {tag:''} : {})))); E.push(['log', 'n' + i], ['n' + i, 'top']); }
  N.push(kPart('top', 'cache', c.heap ? 'Top 10' : 'All counts', ...kAt(11.2, -.4), c.heap ? {state:'ok', tag:'Ready'} : {tag:''}), kPart('who', 'client', 'Top page', ...kAt(11.4, -2.9), {small:1, tag:''})); E.push(['who', 'top']);
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), t3 = v=> v >= 1000 ? (v/1000).toFixed(v >= 1e4 ? 0 : 1) + ' s' : v < 1 ? 'under 1 ms' : Math.round(v) + ' ms', size = b=> b >= 1e9 ? (b/1e9).toFixed(1) + ' GB' : b >= 1e6 ? Math.round(b/1e6) + ' MB' : Math.round(b/1e3) + ' KB';
/* one small video, counted in pieces of five minutes: twelve make the last hour, the thirteenth is new */
const HOUR = (R=> Array.from({length:13}, ()=> { let k = 0; for(let i = 0; i < 1000; i++) if(R() < .052) k++; return k; }))(kRand(21));
const PANELS = {
  row:(c, M)=> ['The table of counts', kBars([0, 1, 2, 3].map(i=> [`Video ${i + 1}`, pop.p(i), kN(c.rps*pop.p(i)) + '/s'])) + kRow('One row changes', 'one at a time') + kRow('The table can do', kN(DB) + '/s', M.busy >= 1 ? 'bad' : 'good')],
  grow:(c, M)=> [c.how==='row' ? 'The table, if it stays like this' : 'The busiest counter, if it stays like this', kGrow(M.come, M.out)],
  share:(c, M)=> ['Views at each counter', kBars((c.n > 6 ? [['Busiest', M.big], ['Average', M.sent/c.n], ['Quietest', Math.min(...M.each)]] : M.each.map((v, i)=> ['Counter ' + (i + 1), v])).map(([t, v])=> [t, v, kN(v) + '/s', v >= ONE ? 'bad' : ''])) + kRow('One can do', kN(ONE) + '/s') + kRow('Most watched video', kPct(pop.p(0)) + ' of views')],
  pre:(c, M)=> ['Count a second, then send', kBars([['Every view', c.rps, kN(c.rps) + '/s', 'bad', !c.pre], ['Counted first', share({rps:c.rps, n:c.n, pre:1}).sent, kN(share({rps:c.rps, n:c.n, pre:1}).sent) + '/s', 'good', !!c.pre]]) + kRow('A message says', 'video 7: +83') + kRow('Busiest counter', kPct(M.busy), M.busy >= 1 ? 'bad' : 'good') + kRow('Later by', 'a second')],
  find:(c, M)=> ['Who are the top ten?', kBars([['Look at all', 1e8, '100 million', 'bad', !c.heap], [`${c.n} short lists`, c.n*10, c.n*10 + ' videos', 'good', !!c.heap]]) + kRow('Takes', t3(M.find), M.find > 1000 ? 'bad' : 'good') + kRow('A counter keeps', 'its own ten') + kRow('Missed', 'nobody', 'good')],
  hour:()=>{ const s = HOUR.slice(0, 12).reduce((a, b)=> a + b, 0); return ['One small video, in pieces of 5 minutes', kBars([['Oldest piece', HOUR[0], '−' + HOUR[0], 'bad'], ['11 between', s - HOUR[0], s - HOUR[0] + ' stay'], ['Newest piece', HOUR[12], '+' + HOUR[12], 'good']]) + kRow('Last hour was', s + ' views') + kRow('Last hour is', s - HOUR[0] + HOUR[12] + ' views', 'good') + kRow('Numbers touched', '2, not ' + s)]; },
  sk:(c, M)=> ['Exact, or nearly', kBars([['All numbers', 78, size(VIDS*50), 'bad', !c.sk], ['A sketch', 1, size(4*2000*8), 'good', !!c.sk]]) + kRow('The sketch has', '4 rows of 2,000') + kRow('Counts too high by', kPct(sketch({w:2000}).err), c.sk ? 'warm' : '') + kRow('Top ten right', `${sketch({w:2000}).right} of 10`, 'good') + kRow('Videos in this model', kN(VIDS))],
  lost:(c, M)=> ['A counter is gone', kRow('It saved', `every ${SAVE} seconds`) + kRow('Views it had since', kN(M.each[M.each.length - 1]*(c.pre ? c.rps/M.sent : 1)*SAVE)) + kRow('Kept in the stream', c.log ? 'a whole day' : 'no', c.log ? 'good' : 'bad') + kRow('Lost', M.lost ? kN(M.lost) + ' views' : 'nothing', M.lost ? 'bad' : 'good') + kRow('Caught up after', c.log ? '≈ ' + Math.max(1, M.again).toFixed(0) + ' s' : 'never', c.log ? 'good' : 'bad')],
  sum:(c, M)=> ['The whole design', kRow('Views', kN(c.rps) + '/s', 'good') + kRow('Messages', kN(M.sent) + '/s') + kRow('Busiest counter', kPct(M.busy)) + kRow('Top ten in', t3(M.find), 'good') + kRow('Old by', 'a few seconds') + kRow('May break', 'any counter', 'good')],
};
SD_LIVE['top-k'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:15, thin, legend:[['up', 'a view to count'], ['cdc', 'saved counts']], warm:()=> 250,
  cards:(c, M)=> [{k:'rps', t:'Views', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'busy', t:c.how==='row' ? 'Table busy' : 'Busiest counter', v:M.busy, fmt:kPct, tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}, {k:'find', t:'Top ten takes', v:M.find, fmt:t3, tone:M.find > 1000 ? 'bad' : 'good'}, {k:'lost', t:'Views lost', v:M.lost, fmt:v=> v ? kN(v) : 'none', tone:M.lost ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Views', v=> kN(v) + '/s'], ['how', 'Counted in', v=> v==='row' ? 'a table' : 'memory'], [c=> c.how==='mem' ? c.n : null, 'Counters'], ['pre', 'Servers send', v=> v ? 'counts' : 'every view'], ['heap', 'Top ten from', v=> v ? 'short lists' : 'all counts'], ['sk', 'Counts are', v=> v ? 'nearly right' : 'exact'], ['dead', 'Counters gone'], ['log', 'Views are kept', v=> v ? 'a day' : 'no']], [['Messages', M=> M.sent, v=> kN(v) + '/s', true], ['Busiest', M=> M.busy, kPct, true], ['Top ten takes', M=> M.find, t3, true], ['Views lost', M=> M.lost, v=> v ? kN(v) : 'none', true], ['Memory', M=> M.mem, size, true]]),
  operate:{
    start:{rps:800000, how:'mem', n:4}, rps:[1000, 2000000], rate:'Views', counts:[{k:'n', t:'Counters', most:24, unit:'counter', when:S=> S.how==='mem'}], panels:[['share', 'Counters'], ['pre', 'Messages'], ['find', 'Top ten'], ['sk', 'Exact?'], ['lost', 'If one is lost']],
    segs:[{k:'how', t:'Counted in', o:[['row', 'A table'], ['mem', 'Memory']]}, {k:'pre', t:'Servers send', when:S=> S.how==='mem', o:[[0, 'Every view'], [1, 'Counts, each second']]}, {k:'heap', t:'Top ten from', when:S=> S.how==='mem', o:[[0, 'All counts'], [1, 'Short lists']]}, {k:'sk', t:'Counts are', when:S=> S.how==='mem', o:[[0, 'Exact'], [1, 'A sketch']]}, {k:'dead', t:'One counter', when:S=> S.how==='mem', o:[[0, 'Works'], [1, 'Is gone']]}, {k:'log', t:'Views are kept', when:S=> S.how==='mem', o:[[0, 'No'], [1, 'For a day']]}],
    fix(S){ if(S.how==='row') Object.assign(S, {pre:0, heap:0, sk:0, dead:0, log:0}); return S; },
    why(c, M){
      if(M.stuck && c.how==='row') return `Every view changes a row, and the table can do **${kN(DB)}** changes a second, not **${kN(c.rps)}**. All views of one video even want the same row.`;
      if(M.stuck) return `The busiest of ${c.n} counters gets **${kN(M.big)}** a second and can do **${kN(ONE)}**. ${M.sent/c.n < ONE*.9 ? 'It has a very popular video, and one video cannot be split. Send counts instead of views.' : 'Add counters, or send counts instead of views.'}`;
      if(M.lost) return `A counter died and took about **${kN(M.lost)}** views with it, because it had not saved them yet. If the stream keeps the views, a new one can count them again.`;
      return `${kN(c.rps)} views a second become **${kN(M.sent)}** messages, and the busiest counter is ${kPct(M.busy)} busy. ${c.heap ? `The top ten comes from ${c.n} short lists in no time.` : `But to find the top ten, somebody has to look at all counts: **${t3(M.find)}**.`}`;
    },
    goals:[
      {text:'Count **800,000** views a second with every counter under **80%** busy.', test:(c, M)=> c.rps >= 790000 && !M.stuck && M.busy < .8, win:'Counting first turns many views of one video into one message.'},
      {text:'Show the top ten in **under a millisecond**.', test:(c, M)=> c.rps >= 790000 && !M.stuck && M.find < 1, win:'Each video has one counter, so the ten best are surely in the short lists.'},
      {text:'Lose a counter and **no view**.', test:(c, M)=> c.dead && c.log && !M.stuck && M.lost===0 && c.rps >= 790000, win:'The stream remembered them. A counter is only memory you can fill again.'}],
  },
};
}
