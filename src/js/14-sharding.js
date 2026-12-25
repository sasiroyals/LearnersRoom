/* 14-sharding.js: the live chapter "Sharding". A diary app outgrows one database and is split. What each shard gets
   follows from the key: by country, by day, or by a scrambled user number; then one user is famous. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kBusyCard, kDiff, kDots, kFail, kFailCard, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 8, MS = 10, DISK = 2000, LAND = [.42, .21, .13, .09, .06, .04, .03, .02], FAME = .25, SPREAD = 4;
/* n shards; key: land, day or user; gb: data; star: one user makes a quarter of all requests; cut: that user's diary is spread
   over several shards; all: share of questions that need every shard; down: shards that are broken */
const base = {rps:500, n:1, key:'user', gb:900, star:0, cut:0, all:0, down:0};
/* the share of requests, and of the data, for each shard */
function shares(c){
  const n = c.n, S = new Array(n).fill(0), D = new Array(n).fill(0), rest = 1 - (c.star ? FAME : 0);
  if(n===1) return {S:[1], D:[1]};
  if(c.key==='land') LAND.forEach((v, i)=>{ S[i % n] += v*rest; D[i % n] += v; });
  else if(c.key==='day'){ for(let i = 0; i < n; i++){ S[i] = rest*(i===n - 1 ? .8 : .2/(n - 1)); D[i] = 1/n; } }
  else for(let i = 0; i < n; i++){ const v = 1 + (i % 2 ? .04 : -.04); S[i] = rest*v/n; D[i] = v/n; }
  if(c.star){ const m = c.cut ? Math.min(SPREAD, n) : 1; for(let i = 0; i < m; i++) S[c.key==='day' ? n - 1 : (1 + i) % n] += FAME/m; }
  const t = S.reduce((a, b)=> a + b, 0), d = D.reduce((a, b)=> a + b, 0); return {S:S.map(v=> v/t), D:D.map(v=> v/d)};
}
const loads = c=>{ const {S} = shares(c); return S.map(v=> c.rps*((1 - c.all)*v + c.all)*MS/1000/W); };
function run(c, n, seed, keep = true){
  let D = []; const {S} = shares(c), up = c.n - c.down;
  return kPlay({n, rate:c.rps, seed, keep, look:3.5, setup(s){ D = S.map((_, i)=> s.st('d' + i, W)); },
    *make(r, s){
      const last = c.n > 1 ? 'router' : 'd0'; yield ['go', 'u', last, RTT/2];
      const ask = function*(i){ if(last==='router') yield ['go', last, 'd' + i, .5, 'ask']; if(i >= up){ r.bad = 1; if(last==='router') yield ['back', last, 'd' + i, .5, 'fail']; return; } yield ['in', D[i], s.exp(MS), last, 'ask']; if(last==='router') yield ['back', last, 'd' + i, .5]; };
      if(c.all && s.R() < c.all){ r.all = 1; const t = s.t; yield ['all', D.map((_, i)=> ask(i))]; r.took = s.t - t; } else { let u = s.R(), i = 0; while(i < S.length - 1 && u >= S[i]) u -= S[i++]; const t = s.t; yield* ask(i); r.took = s.t - t; }
      yield ['back', 'u', last, RTT/2, r.bad ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{
  const L = loads(c), D = shares(c).D, o = {L, busy:Math.max(...L), least:Math.min(...L), disk:Math.max(...D)*c.gb/DISK, D}; o.cap = c.rps/o.busy; o.at = L.indexOf(o.busy);
  const dead = c.down ? shares(c).S.slice(c.n - c.down).reduce((a, b)=> a + b, 0) : 0; if(o.busy >= 1) return Object.assign(o, {stuck:true, out:o.cap, bad:dead});
  const q = run(c, 14000, 7, false), avg = f=>{ const b = q.filter(f); return b.length ? b.reduce((s, r)=> s + r.took, 0)/b.length : NaN; }; return Object.assign(kStats(q, c.rps), o, {one:avg(r=> !r.all && !r.bad), every:avg(r=> r.all && !r.bad)});
});
const LETTER = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Writers' : 'Diary writers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), n = c.n;
  if(n===1){ N.push(kPart('d0', 'sql', 'Database', 4, 0, kLoad(M.busy))); E.push(['u', 'd0']); return {nodes:N, edges:E}; }
  N.push(kPart('router', 'gateway', tight ? 'Router' : 'Shard router', 2.9, 0)); E.push(['u', 'router']);
  for(let i = 0; i < n; i++){ const wide = Math.ceil(n/2), at = kAt(5.6 + i % wide*2.7, -1.7 + (Math.floor(i/wide) - .5)*2.9), dead = i >= n - c.down; N.push(kPart('d' + i, 'sql', tight ? LETTER[i] : 'Shard ' + LETTER[i], ...at, Object.assign({small:1, low:i >= wide ? 1 : 0}, dead ? {state:'dead', tag:'Down'} : kLoad(M.L[i]), tight && !dead && M.L[i] < 1 ? {tag:''} : {}))); E.push(['router', 'd' + i]); }
  return {nodes:N, edges:E};
}
const KEY = {land:'country', day:'day', user:'user'}, like = (c, o)=> solve(Object.assign({}, c, o));
const each = (c, M)=> kBars(M.L.map((v, i)=> ['Shard ' + LETTER[i], v, kPct(v), v >= 1 ? 'bad' : '', i===M.at && v >= 1]));
const PANELS = {
  full:(c, M)=> ['Will it hold?', kRow('Requests', kN(c.rps) + '/s') + kRow('It can answer', kN(M.cap) + '/s', M.stuck ? 'bad' : 'good') + kRow('Data', kN(c.gb) + ' GB') + kRow('Its disk', kN(DISK) + ' GB') + kRow('Disk full', kPct(M.disk), M.disk > .9 ? 'bad' : 'good') + (M.stuck ? kRow('Wait after 1 minute', kMs(60000*(c.rps - M.out)/M.out), 'bad') : '')],
  each:(c, M)=> [`Split by ${KEY[c.key]}`, each(c, M) + kRow('Together they can', kN(M.cap) + '/s', M.stuck ? 'bad' : 'good')],
  keys:(c)=> ['Which key?', kBars(['land', 'day', 'user'].map(k=>{ const X = like(c, {key:k, star:0, all:0, down:0}); return ['By ' + KEY[k], X.cap, kN(X.cap) + '/s', X.cap < c.rps ? 'bad' : 'good', k===c.key]; })) + kRow('If all were equal', kN(c.n*W*1000/MS) + '/s')],
  star:(c, M)=> ['One famous writer', kRow('Readers of this diary', kPct(FAME) + ' of all') + kRow('It is on', c.cut ? Math.min(SPREAD, c.n) + ' shards' : '1 shard', c.cut ? 'good' : 'bad') + kRow('Busiest shard', kPct(M.busy), M.stuck ? 'bad' : 'good') + kRow('Least busy', kPct(M.least)) + kRow('Together they can', kN(M.cap) + '/s')],
  all:(c, M)=> ['One shard, or every shard', kBars([['My diary', M.one], [`Search all ${c.n}`, M.every]].filter(r=> isFinite(r[1])).map(([t, v])=> [t, v, kMs(v), ''])) + kRow('A search waits for', 'the slowest') + kRow('Work for one search', `${c.n} queries`, 'bad') + kRow('Busiest shard', kPct(M.busy))],
  broke:(c, M)=> ['One shard is gone', kRow('Shards that work', `${c.n - c.down} of ${c.n}`) + kRow('Requests that fail', kPct(M.bad), M.bad ? 'bad' : 'good') + kRow('The others', 'notice nothing', 'good') + kRow('What helps', 'a copy of each')],
  sum:(c, M)=> ['The whole design', kRow('Shards', c.n) + kRow('Key', 'user, scrambled') + kRow('Could serve', kN(M.cap) + '/s', 'good') + kRow('Fullest disk', kPct(M.disk)) + kRow('Famous ones', 'on several shards')],
};
SD_LIVE.sharding = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'a query'], ['fail', 'failed']], slow:16,
  cards:(c, M)=> [{k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, kBusyCard(M.busy, c.n > 1 ? 'Busiest shard' : 'Database busy'), {k:'disk', t:'Fullest disk', v:M.disk, fmt:kPct, tone:M.disk > .9 ? 'bad' : M.disk > .7 ? 'warm' : 'good'}, kFailCard(M.bad)],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['gb', 'Data', v=> kN(v) + ' GB'], ['n', 'Shards'], [c=> c.n > 1 ? c.key : null, 'Split by', v=> KEY[v]], ['star', 'A famous writer', v=> v ? 'yes' : 'no'], [c=> c.star ? c.cut : null, 'The famous diary is on', v=> v ? 'several shards' : 'one shard'], ['all', 'Questions for all shards', kPct], ['down', 'Shards down']], [['Could serve', M=> M.cap, v=> kN(v) + '/s'], ['Busiest shard', M=> M.busy, kPct, true], ['Fullest disk', M=> M.disk, kPct, true], kFail, kP99]),
  operate:{
    start:{rps:1400, gb:3000, n:4, key:'land'}, rps:[100, 5000], rate:'Requests', counts:[{k:'n', t:'Shards', unit:'shard', most:8, down:'down'}], panels:[['each', 'Each shard'], ['keys', 'Which key'], ['all', 'One or all']],
    segs:[{k:'key', t:'Split by', o:[['land', 'Country'], ['day', 'Day'], ['user', 'User']]}, {k:'star', t:'A famous writer', o:[[0, 'No'], [1, 'Yes']]}, {k:'cut', t:'The famous diary is on', when:S=> S.star, o:[[0, 'One shard'], [1, 'Several']]}, {k:'all', t:'Questions for all shards', o:[[0, 'None'], [.1, '10%'], [.3, '30%']]}],
    why(c, M){
      const b = 'Shard ' + LETTER[M.at]; if(M.bad > .001) return `The data of a broken shard is nowhere else, so **${kPct(M.bad)}** of requests fail. The others go on. Each shard needs a copy of its own.`;
      if(M.stuck && c.star && !c.cut) return `One diary is a quarter of all requests, and it lives on ${b}. More shards do not help: **one key always stays on one shard**.`;
      if(M.stuck && c.key==='land' && c.n > 1) return `Countries are not equal. ${b} holds the biggest one and would be **${kPct(M.busy)}** busy, while another is at ${kPct(M.least)}.`;
      if(M.stuck && c.key==='day' && c.n > 1) return `Everybody writes and reads **today**, and today is on ${b}. The others hold old days and rest.`;
      if(M.stuck) return `${c.n} shard${c.n > 1 ? 's' : ''} can answer ${kN(M.cap)} a second. ${c.all ? 'Each question for all shards is work for every one of them, so more shards help less and less.' : 'More shards would help.'}`;
      return `The busiest shard is at **${kPct(M.busy)}**, the least busy at ${kPct(M.least)}. Together they could answer **${kN(M.cap)}** a second.${c.all ? ` A question for all shards waits for the slowest: ${kMs(M.every)} instead of ${kMs(M.one)}.` : ''}`;
    },
    goals:[
      {text:'Spread **1,400** a second evenly over four shards.', test:(c, M)=> c.rps >= 1400 && c.n===4 && !M.stuck && M.busy - M.least < .1, win:'A scrambled user number knows no big countries and no busy days.'},
      {text:'Serve **4,000** a second.', test:(c, M)=> c.rps >= 4000 && !M.stuck && M.bad < .001, win:'Reading and writing both grow with the number of shards.'},
      {text:'Let one **famous writer** overload a shard.', test:(c, M)=> c.star===1 && !!M.stuck, win:'Even the best key cannot split one key.'},
      {text:'Serve 4,000 **with** the famous writer.', test:(c, M)=> c.star===1 && c.rps >= 4000 && !M.stuck, win:'You treated the one special case specially.'}],
  },
};
}
