/* 14-ad-clicks.js: the live design "Ad clicks". Counting looks easy until there are ten thousand a second, one ad gets half of them, and
   some arrive late. Every click is played; what is missed or counted twice is counted from the clicks themselves. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const TABLE = 5000, PART = 3000, PARTS = 10, RTT = 40;
/* rps clicks; how: row (one more in the table, then on to the shop) or log; hot: one ad gets half of all clicks; split: a hot ad is spread
   over all counters; wait: seconds the counter waits for late clicks; die: a counter dies; mark: it notes how far it has read; once: a
   click has a number; night: all clicks are counted again */
const base = {rps:100, how:'row', hot:0, split:0, wait:0, die:0, mark:0, once:0, night:0};
/* a hundred thousand clicks: 5 in 100 come from bad lines and are late, by 40 seconds on average */
const LATE = (()=>{ const R = kRand(9), a = []; for(let i = 0; i < 100000; i++) if(R() < .05) a.push(-Math.log(1 - R())*40); return a; })();
const late = kKeep(w=> LATE.filter(v=> v > w).length/100000);
const load = c=>{
  const one = c.rps/PARTS, top = c.how==='row' ? c.rps : c.hot && !c.split ? c.rps/2 + one/2 : one, cap = c.how==='row' ? TABLE : PART;
  const miss = c.how==='row' ? 0 : late(c.wait), gone = c.die && !c.mark && c.how==='log' ? c.rps/PARTS*30 : 0, twice = c.once ? 0 : .012;
  return {top, cap, use:top/cap, miss:c.night ? 0 : miss, gone:c.night ? 0 : gone, twice, writes:c.how==='row' ? c.rps : Math.min(c.rps, 40000)/60, shows:c.how==='row' ? 0 : 60 + c.wait};
};
const thin = c=> Math.max(1, Math.round(c.rps/90));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1, L = load(c); let T;
  return kPlay({n, rate:c.rps/z, seed, keep, look:80,
    setup(s){ T = s.st('db', 20); if(!keep || c.how==='row') return; const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'cnt', 'db', 160, 'up']; }); s.at(s.t + 700, go); }; go(); if(c.night){ const g = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'raw', 'db', 240, 'cdc']; }); s.at(s.t + 900, g); }; g(); } },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield .5;
      if(c.how==='row'){ yield ['go', 'app', 'db', .5, 'up']; yield ['in', T, s.exp(20/TABLE*1000)*(keep ? z : 1), 'app', 'up']; yield ['back', 'app', 'db', .5]; yield ['back', 'u', 'app', RTT/2]; return; }
      yield 1; s.side(function*(){ if(s.R() < .05) yield 900; yield ['go', 'app', 'log', 90, 'up']; const hot = c.hot && s.R() < .5; yield ['go', 'log', 'cnt', 90, hot && !c.split && L.use >= 1 ? 'fail' : 'up']; });
      if(c.night) s.side(function*(){ yield 200; yield ['go', 'log', 'raw', 120, 'cdc']; }); yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use}); if(L.use >= 1 && c.how==='row') return Object.assign(o, {stuck:true, come:c.rps, out:TABLE, bad:0}); const q = kStats(run(c, 5000, 7, false), c.rps); return Object.assign(o, {p50:q.p50, p99:q.p99, bad:0}, L.use >= 1 ? {behind:true} : {}); });
const pct = v=> v < 5e-5 ? 'none' : kPct(v);
function scene(c, tight){
  const N = [kPart('u', 'client', 'People click', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('app', 'web', tight ? 'Clicks' : 'Click service', ...kAt(3.1, 0), {n:3, tag:''})); E.push(['u', 'app']);
  if(c.how==='row'){ N.push(kPart('db', 'sql', 'Counts', ...kAt(7, 0), kLoad(M.use))); E.push(['app', 'db']); return {nodes:N, edges:E}; }
  N.push(kPart('log', 'kafka', 'Click log', ...kAt(6, 0), {small:1, tag:''}), kPart('cnt', 'stream', 'Counters ×10', ...kAt(9, 0), Object.assign({n:4, down:c.die ? 1 : 0}, c.die ? {tag:c.mark ? 'Goes on at its mark' : 'One died', state:c.mark ? 'warm' : 'over'} : M.use >= 1 ? {tag:tight ? '' : 'One is overloaded', state:'over'} : kLoad(M.use))), kPart('db', 'sql', 'Counts', ...kAt(9.2, 2.6), {low:1, tag:''}));
  E.push(['app', 'log'], ['log', 'cnt'], ['cnt', 'db']);
  if(c.night){ N.push(kPart('raw', 'blob', 'All clicks', ...kAt(5.8, 2.6), {low:1, tag:''})); E.push(['log', 'raw'], ['raw', 'db']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> load(Object.assign({}, c, o));
const PANELS = {
  row:(c, M)=> ['One click, one more', kRow('1 Click', 'on the shoe ad') + kRow('2 Table', '41 becomes 42') + kRow('3 On to the shop', 'only now') + kRow('Clicks', kN(c.rps) + '/s') + kRow('Table can do', kN(TABLE) + '/s') + kRow('The person waits', M.stuck ? 'longer and longer' : kMs(M.p50), M.stuck ? 'bad' : 'good')],
  grow:(c, M)=> ['The table, if it stays like this', kGrow(M.come || c.rps, M.out || c.rps)],
  log:(c, M)=> ['Write it down, count it later', kBars([['A row a click', c.rps, kN(c.rps) + '/s', 'bad', c.how==='row'], ['A row a minute', c.rps/15, kN(like(c, {how:'log'}).writes) + '/s', 'good', c.how==='log']]) + kRow('A row for', 'each ad and minute') + kRow('The person waits', kMs(M.p50), 'good') + kRow('Counts show after', '1 min', 'warm')],
  hot:(c, M)=> ['Ten counters, sorted by ad', kBars([['The shoe ad’s', M.top, kN(M.top) + '/s', M.use >= 1 ? 'bad' : 'good', true], ['Any other', c.rps/PARTS*(c.hot && !c.split ? .5 : 1), kN(c.rps/PARTS*(c.hot && !c.split ? .5 : 1)) + '/s']]) + kRow('One can count', kN(PART) + '/s') + kRow('The shoe ad gets', c.hot ? 'half of all' : 'its share') + kRow('It is spread', c.split ? 'over all ten' : 'no', c.split ? 'good' : '')],
  late:(c, M)=> ['How long to wait for late clicks?', kBars([0, 30, 120].map(w=> [w ? `${w} seconds` : 'Not at all', late(w), kPct(late(w)) + ' missed', w ? w > 60 ? 'good' : 'warm' : 'bad', w===c.wait])) + kRow('Come late', '5 in 100') + kRow('Counts show after', kN(60 + c.wait) + ' s') + kRow('Later ones', 'are added at night', 'good')],
  die:(c, M)=> ['A counter dies', kRow('It had in its head', kN(c.rps/PARTS*30) + ' clicks') + kRow('Its note says', c.mark ? 'read up to 88,120' : 'nothing', c.mark ? 'good' : 'bad') + kRow('Counts so far', c.mark ? 'in that note' : 'gone', c.mark ? 'good' : 'bad') + kRow('Next one', c.mark ? 'reads on from there' : 'starts from now') + kRow('Lost', M.gone ? kN(M.gone) + ' clicks' : 'nothing', M.gone ? 'bad' : 'good')],
  once:(c, M)=> ['Who pays for that?', kRow('Phone sends it again', '1 in 100', 'warm') + kRow('5 clicks in 2 s', 'count once') + kRow('300 from one address', 'set aside', 'warm') + kRow('Counted twice', pct(M.twice), M.twice ? 'bad' : 'good') + kRow('By', 'a number for each click', 'good')],
  night:(c, M)=> ['Counted again at night', kRow('All clicks kept', kN(Math.round(c.rps*86400/1e6)) + ' GB a day') + kRow('By day', 'quick, nearly right') + kRow('On the bill', 'the night’s count', 'good') + kRow('Missed by day', pct(late(c.wait)), 'warm') + kRow('Missed on the bill', 'none', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Clicks', kN(c.rps) + '/s') + kRow('The person waits', kMs(M.p50), 'good') + kRow('Counts show after', kN(M.shows) + ' s', 'good') + kRow('Busiest counter', kPct(M.use), M.use >= 1 ? 'bad' : 'good') + kRow('Wrong on the bill', pct(M.miss + M.twice), 'good') + kRow('May break', 'any counter', 'good')],
};
SD_LIVE['ad-clicks'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:7, thin, legend:[['up', 'a click to count'], ['cdc', 'kept for the night']], warm:()=> 700,
  cards:(c, M)=> [{k:'p50', t:'The person waits', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : 'good'}, {k:'rps', t:'Clicks', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'miss', t:'Missed', v:M.gone ? Math.max(M.miss, .01) : M.miss, fmt:v=> M.gone ? kN(M.gone) + ' clicks' : pct(v), tone:M.gone || M.miss > .005 ? 'bad' : 'good'}, {k:'busy', t:c.how==='row' ? 'Table' : 'Busiest counter', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : M.use > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Clicks', v=> kN(v) + '/s'], ['how', 'A click', v=> v==='row' ? 'changes the table' : 'is written to a log'], ['hot', 'The shoe ad gets', v=> v ? 'half of all clicks' : 'its share'], ['split', 'A hot ad is counted', v=> v ? 'by all ten' : 'by one'], ['wait', 'Wait for late clicks', v=> v ? v + ' s' : 'no'], ['die', 'Counters that died', v=> v || 'none'], ['mark', 'How far it has read', v=> v ? 'is noted' : 'is in its head'], ['once', 'A click', v=> v ? 'has a number' : 'has no number'], ['night', 'At night', v=> v ? 'all is counted again' : 'nothing happens']], [['The person waits', M=> M.stuck ? null : M.p50, kMs, true], ['Busiest', M=> M.use, kPct, true], ['Missed', M=> M.miss, pct, true], ['Lost', M=> M.gone, v=> v ? kN(v) + ' clicks' : 'nothing', true], ['Counted twice', M=> M.twice, pct, true], ['Table writes', M=> M.writes, v=> kN(v) + '/s', true]]),
  operate:{
    start:{rps:8000, hot:1, how:'row'}, rps:[100, 25000], rate:'Clicks', panels:[['log', 'Counting'], ['hot', 'The hot ad'], ['late', 'Late clicks'], ['once', 'Twice?']],
    segs:[{k:'how', t:'A click', o:[['row', 'Changes the table'], ['log', 'Goes to a log']]}, {k:'split', t:'A hot ad is counted', when:S=> S.how==='log', o:[[0, 'By one'], [1, 'By all ten']]}, {k:'wait', t:'Wait for late clicks', when:S=> S.how==='log', o:[[0, 'No'], [30, '30 s'], [120, '2 min']]}, {k:'once', t:'Each click', o:[[0, 'No number'], [1, 'Has a number']]}, {k:'night', t:'At night', when:S=> S.how==='log', o:[[0, 'Nothing'], [1, 'Count again']]}, {k:'die', t:'A counter', when:S=> S.how==='log', o:[[0, 'All alive'], [1, 'One dies']]}, {k:'mark', t:'How far it has read', when:S=> S.how==='log', o:[[0, 'In its head'], [1, 'Is noted']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} people click each second and wait until the table has added one. It can add ${kN(TABLE)}. **Counting makes them wait**, and they only wanted to see shoes.`;
      if(M.use >= 1) return `Clicks are sorted by ad, so one counter gets every click on the shoes: **${kN(M.top)} a second**. It can do ${kN(PART)}, and the nine others are bored.`;
      if(M.gone) return `A counter died and took **${kN(M.gone)} clicks** with it that were only in its head.`;
      if(M.miss > .005) return `5 in 100 clicks come late from phones without a signal. You close the minute after ${c.wait || 0} s, so **${kPct(M.miss)}** are missed.`;
      return `The person waits **${kMs(M.p50)}**, the counts are there after ${kN(M.shows)} s, and ${pct(M.miss)} ${M.miss < 5e-5 ? 'is' : 'are'} missed. ${M.twice ? 'But 1 in 100 is counted twice, and somebody pays for it.' : 'None is counted twice.'}`;
    },
    goals:[
      {text:'Send people to the shop **within 50 ms**, with 8,000 clicks a second.', test:(c, M)=> c.rps >= 7900 && !M.stuck && M.p50 < 50, win:'Write it down and let them go. Counting can wait.'},
      {text:'Count the **hot ad** without a counter falling behind.', test:(c, M)=> c.hot && c.rps >= 7900 && c.how==='log' && M.use < 1, win:'Ten counters each count a tenth of it, and the tenths are added.'},
      {text:'Write a **bill** that is right to the click.', test:(c, M)=> c.how==='log' && !M.miss && !M.twice && !M.gone && M.use < 1, win:'Quick by day, exact by night.'},
    ],
  },
};
}
