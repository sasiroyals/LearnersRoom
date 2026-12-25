/* 14-resharding.js: the live chapter "Resharding". A fifth shard joins four full ones. A fifth of the rows has to move
   while people keep writing: the copy costs disk time, takes hours, and changes made meanwhile must not get lost. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 4, MS = 4, CHUNK = 20, DATA = 2000, MOVE = .2, WRITE = .2, OLD = 4;
/* at: before, empty (the new shard has nothing), stop (closed while copying), copy, done; pace: MB copied a second;
   both: changes go to the old and the new place; check: the two are compared before the switch */
const base = {rps:2600, at:'before', pace:200, both:0, check:0};
const more = c=> c.at!=='before', LETTER = ['A', 'B', 'C', 'D', 'E'];
const takes = c=> DATA*MOVE*1000/c.pace;   /* seconds: 400 GB */
function loads(c){
  const a = c.rps*MS/1000/W, copy = c.at==='copy' ? c.pace/OLD*CHUNK/1000/W : 0; if(c.at==='stop') return [0, 0, 0, 0, 0];
  if(c.at==='done') return [0, 1, 2, 3, 4].map(()=> a/5); const L = [0, 1, 2, 3].map(()=> a/OLD + copy); if(more(c)) L.push(c.at==='copy' && c.both ? a*WRITE*MOVE : 0); return L;
}
function run(c, n, seed, keep = true){
  let D = []; return kPlay({n, rate:c.rps, seed, keep, look:3, setup(s){ D = LETTER.map((_, i)=> s.st('d' + i, W)); },
    *make(r, s){
      if(c.at==='copy' && s.R() < c.pace/c.rps){ const i = Math.floor(s.R()*OLD); s.side(function*(){ yield ['in', D[i], CHUNK, 'd' + i, 'up']; yield ['go', 'd' + i, 'd4', 1, 'up', 9]; }); }
      yield ['go', 'u', 'router', RTT/2]; if(c.at==='stop'){ r.bad = 1; yield ['back', 'u', 'router', RTT/2, 'fail']; return; }
      const i = Math.floor(s.R()*(c.at==='done' ? 5 : OLD)), one = function*(j, cls){ yield ['go', 'router', 'd' + j, .5, cls]; yield ['in', D[j], s.exp(MS), 'router', cls]; yield ['back', 'router', 'd' + j, .5]; };
      if(c.at==='copy' && c.both && s.R() < WRITE*MOVE) yield ['all', [one(i, 'ask'), one(4, 'cdc')]]; else yield* one(i, 'ask'); yield ['back', 'u', 'router', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const L = loads(c), T = takes(c), busy = Math.max(...L), o = {L, busy, T, closed:c.at==='stop' ? T : 0};
  /* rows that are changed after they were copied: on average half of the changes made during the copy */
  o.late = c.rps*WRITE*MOVE*T/2; o.lost = (c.at==='copy' || c.at==='done') && !c.both ? o.late : 0; o.cap = busy ? c.rps/busy : 0;
  if(busy >= 1) return Object.assign(o, {stuck:true, out:c.rps*(1 - (busy - 1)), bad:0}); return Object.assign(kStats(run(c, 14000, 7, false), c.rps), o);
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Users' : 'Chat users', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('router', 'gateway', tight ? 'Router' : 'Shard router', 3, 0, c.at==='stop' ? {state:'hot', tag:'Closed'} : {})); E.push(['u', 'router']);
  LETTER.slice(0, more(c) ? 5 : 4).forEach((l, i)=>{ const low = i > 1 && i < 4 ? 1 : 0, p = i===4 ? kAt(tight ? 12.4 : 11.8, -1.7) : kAt(5.8 + i % 2*(tight ? 3.4 : 2.9), -1.7 + (low - .5)*2.9);
    N.push(kPart('d' + i, 'sql', tight ? l : i===4 ? 'New shard E' : 'Shard ' + l, ...p, Object.assign({small:1, low}, c.at==='stop' ? {tag:i===4 ? '' : 'Copying'} : i===4 && c.at==='empty' ? {tag:'Empty'} : kLoad(M.L[i]), tight ? {tag:''} : {})));
    if(i < 4 || c.at==='done' || c.both) E.push(['router', 'd' + i]); if(i < 4 && (c.at==='copy' || c.at==='stop')) E.push(['d' + i, 'd4', 'dash']); });
  return {nodes:N, edges:E};
}
const time = s=> s >= 5400 ? (s/3600).toFixed(1) + ' hours' : Math.round(s/60) + ' min', PLAN = [['before', 'Four shards'], ['copy', 'Copy, and write to both'], ['check', 'Compare old and new'], ['done', 'Switch, slot by slot']];
const PANELS = {
  each:(c, M)=> ['How busy is each shard?', kBars(M.L.map((v, i)=> ['Shard ' + LETTER[i], v, kPct(v), v >= 1 ? 'bad' : ''])) + kRow('Together they can', kN(M.cap) + '/s')],
  move:(c, M)=> ['What has to move', kRow('Data', kN(DATA) + ' GB') + kRow('The new shard takes', '1 slot in 5') + kRow('To copy', kN(DATA*MOVE) + ' GB') + kRow('Copied', c.pace + ' MB a second') + kRow('That takes', time(M.T), M.T > 3600 ? 'bad' : '') + (c.at==='stop' ? kRow('Closed for', time(M.T), 'bad') : '')],
  pace:(c)=> ['How fast should it copy?', kBars([50, 100, 200, 400].map(p=>{ const X = solve(Object.assign({}, c, {at:'copy', pace:p})); return [`${p} MB/s`, X.busy, kPct(X.busy), X.stuck ? 'bad' : 'good', p===c.pace]; })) + kRow('Busy without the copy', kPct(c.rps*MS/1000/W/OLD)) + kRow('The copy takes', time(takes(c)))],
  late:(c, M)=> ['Changed after it was copied', kRow('Changes to these rows', kN(c.rps*WRITE*MOVE) + '/s') + kRow('The copy takes', time(M.T)) + kRow('Changed too late', kN(M.late)) + kRow('Written to', c.both ? 'old and new' : 'the old shard', c.both ? 'good' : 'bad') + kRow('Lost at the switch', M.lost ? kN(M.lost) : 'none', M.lost ? 'bad' : 'good')],
  check:(c, M)=> ['Is the copy right?', kRow('Rows to compare', '400 GB') + kRow('Compared by', 'checksums') + kRow('If one is wrong', 'copy those again') + kRow('Reads come from', 'the old shard', 'good') + kRow('Way back', 'just stop', 'good')],
  plan:(c)=> ['The order', PLAN.map(([k, t], i)=> kRow(`${i + 1}. ${t}`, k===c.at || (k==='check' && c.check && c.at==='copy') ? 'now' : i===0 || c.at==='done' ? 'done' : '', c.at==='done' ? 'good' : '')).join('')],
  sum:(c, M)=> ['The whole design', kRow('Shards', M.L.length) + kRow('Busiest', kPct(M.busy)) + kRow('Could serve', kN(M.cap) + '/s', 'good') + kRow('Closed for', M.closed ? time(M.closed) : '0 seconds', 'good') + kRow('Changes lost', M.lost ? kN(M.lost) : 'none', M.lost ? 'bad' : 'good')],
};
SD_LIVE.resharding = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'a query'], ['up', 'rows being moved'], ['cdc', 'written twice']], slow:14,
  cards:(c, M)=> [{k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : c.at==='stop' ? '–' : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'busy', t:'Busiest shard', v:M.busy, fmt:kPct, tone:M.busy >= .95 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}, kFailCard(M.bad), {k:'lost', t:'Changes lost', v:M.lost, fmt:v=> v ? kN(v) : 'none', tone:M.lost ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['at', 'Now', v=> ({before:'four shards', empty:'a fifth, still empty', stop:'closed, copying', copy:'open, copying', done:'five shards'})[v]], [c=> c.at==='copy' || c.at==='stop' ? c.pace : null, 'Copied each second', v=> v + ' MB'], ['both', 'Changes are written to', v=> v ? 'old and new' : 'the old shard'], ['check', 'Old and new compared', v=> v ? 'yes' : 'no']], [['Busiest shard', M=> M.busy, kPct, true], ['Changes lost', M=> M.lost, v=> v ? kN(v) : 'none', true], kFail, kP99]),
  operate:{
    start:{rps:3400, at:'before'}, rps:[500, 8000], rate:'Requests', panels:[['pace', 'How fast'], ['late', 'Late changes'], ['each', 'Each shard']],
    segs:[{k:'at', t:'What happens now', o:[['before', 'Nothing'], ['stop', 'Close, copy'], ['copy', 'Copy, stay open'], ['done', 'Switched']]}, {k:'pace', t:'Copied each second', when:S=> S.at!=='before', o:[[50, '50 MB'], [100, '100 MB'], [200, '200 MB'], [400, '400 MB']]}, {k:'both', t:'Changes are written to', when:S=> S.at==='copy' || S.at==='done', o:[[0, 'Old shard'], [1, 'Old and new']]}],
    why(c, M){
      if(c.at==='stop') return `Nothing can get lost, because nobody can write. But nobody can do anything else either, for **${time(M.T)}**.`;
      if(M.stuck) return c.at==='copy' ? `Reading the rows for the copy is work for the four old shards, on top of their normal work. Together that is **${kPct(M.busy)}**. Copy slower.` : `${M.L.length} shards can answer ${kN(M.cap)} a second. ${c.at==='before' ? 'A fifth would help, but its rows have to get there first.' : 'It is time for more.'}`;
      if(M.lost) return `The copy took ${time(M.T)}. In that time about **${kN(M.lost)}** changes hit rows that were already copied. The new shard does not have them.`;
      if(c.at==='copy') return `The copy takes ${time(M.T)}, and the old shards are ${kPct(M.busy)} busy. Changes go to both places, so the new shard is **never behind**.`;
      return `The busiest shard is at **${kPct(M.busy)}**. Together they could answer ${kN(M.cap)} a second.`;
    },
    goals:[
      {text:'Copy without closing, and keep every shard **below 95%**.', test:(c, M)=> c.at==='copy' && M.busy < .95 && c.rps >= 3400, win:'Slow is fine. Nobody waits for the copy.'},
      {text:'Make sure **no change** gets lost.', test:(c, M)=> c.at==='copy' && c.both===1 && !M.stuck, win:'Each change goes to the old and the new place.'},
      {text:'**Switch**, with nothing lost.', test:(c, M)=> c.at==='done' && !M.lost && !M.stuck, win:'Five shards, and nobody noticed.'},
      {text:'Now serve **4,600** a second.', test:(c, M)=> c.at==='done' && c.rps >= 4600 && !M.stuck && !M.lost, win:'Four shards could not have done that.'}],
  },
};
}
