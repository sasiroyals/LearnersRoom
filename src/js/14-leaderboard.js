/* 14-leaderboard.js: the live design "Leaderboard". Scores come in, players ask for their rank. A rank is counted row by row in a
   table, or found in a few jumps in a sorted set, which is really built and walked here. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, DBW = 8, SCAN = 1e7, SET = 100000, SORT = 1e6, REPLAY = 100000, EVERY = 300;
/* n players; w scores a second; rps ranks asked for; how: sql (count the rows above), job (all ranks, every five minutes), set (sorted, in
   memory); rep copies of the board; log: every score is also written to a log; dead: the main board is gone; split: score ranges */
const base = {n:20000, w:60, rps:600, how:'sql', rep:0, log:0, dead:0, split:1};
/* a sorted set with express lanes: one in four stands in the next lane up. The steps to find a place are counted */
const lanes = kKeep(({n})=>{ const R = kRand(3), m = Math.min(n, 200000), lv = new Uint8Array(m); for(let i = 0; i < m; i++){ let l = 0; while(R() < .25 && l < 14) l++; lv[i] = l; } let steps = 0; const top = Math.ceil(Math.log(m)/Math.log(4));
  for(let k = 0; k < 400; k++){ const goal = Math.floor(R()*m); let at = -1, l = top; while(l >= 0){ let j = at + 1; while(j < goal && lv[j] < l) j++; if(j < goal && lv[j] >= l){ at = j; steps++; } else { l--; steps++; } } }
  return steps/400*(Math.log(n)/Math.log(m)); });
const read = c=> c.n/2/SCAN*1000;   /* ms to count the half that is above, on average */
const load = c=>{
  if(c.how==='sql') return {rank:read(c), db:(c.rps*read(c)/1000)/DBW, set:0, old:0, main:0};
  if(c.how==='job') return {rank:.2, db:c.n/SORT/EVERY, set:(c.rps + 0)/SET, old:EVERY/2, main:c.rps/SET};
  const main = (c.w + (c.rep ? 0 : c.rps))/c.split/SET, copy = c.rep ? (c.w + c.rps/(c.dead ? Math.max(1, c.rep - 1) : c.rep))/c.split/SET : 0; return {rank:lanes({n:c.n/c.split})*.0004, db:0, set:Math.max(main, copy), main, copy, old:0};
};
const lost = c=> c.how==='set' && c.dead && !c.rep, back = c=> !c.log ? c.n/SORT*20 : 2 + c.w*3/REPLAY;
const thin = c=> Math.max(1, Math.round((c.rps + c.w)/2000));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1, all = c.rps + c.w; let db, set, cp;
  return kPlay({n, rate:all/z, seed, keep, look:7,
    setup(s){ db = s.st('db', DBW); set = s.st('set', 4); cp = s.st('cp', 4*Math.max(1, c.rep)); if(c.how==='job') for(let t = 300; t < 9000; t += 900) s.at(t, ()=> s.side(function*(){ yield ['go', 'db', 'set', 200, 'up']; })); },
    *make(r, s){
      const w = s.R() < c.w/all, cls = w ? 'up' : 'req'; if(w) r.bg = 1; yield ['go', 'u', 'app', RTT/2, cls]; yield .5;
      if(w && (c.how!=='set' || c.log)) s.side(function*(){ if(c.how==='set'){ yield ['go', 'app', 'log', 1, 'up']; yield 4; yield ['go', 'log', 'db', 1, 'up']; } else yield ['go', 'app', 'db', 1, 'up']; });
      if(w && c.how!=='set'){ yield 1; yield ['back', 'u', 'app', RTT/2]; return; }
      if(lost(c)){ yield ['go', 'app', 'set', .5, cls]; yield ['back', 'app', 'set', .5, 'fail']; if(!w) r.bad = 1; yield ['back', 'u', 'app', RTT/2, 'fail']; return; }
      if(c.how==='sql'){ yield ['go', 'app', 'db', 1, 'ask']; yield ['in', db, s.exp(read(c))*z, 'app', 'ask']; yield ['back', 'app', 'db', 1]; }
      else { const S = c.rep && (!w || c.dead) ? cp : set, id = S===cp ? 'cp' : 'set'; yield ['go', 'app', id, .5, w ? 'up' : 'ask']; yield ['in', S, s.exp(4000/SET/c.split)*z, 'app', w ? 'up' : 'ask']; yield ['back', 'app', id, .5]; if(w && c.rep && !c.dead) s.side(function*(){ yield ['go', 'set', 'cp', .5, 'cdc']; }); }
      yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const L = load(c), gone = lost(c), busy = gone ? 0 : Math.max(L.db, L.set), o = Object.assign(L, {busy, at:L.db >= L.set ? 'db' : 'set', steps:c.how==='set' ? lanes({n:c.n/c.split}) : 0, back:gone ? back(c) : 0});
  if(busy >= 1) return Object.assign(o, {stuck:true, out:(o.at==='db' ? c.rps : busy*SET)/busy, come:o.at==='db' ? c.rps : busy*SET, bad:0});
  return Object.assign(kStats(run(c, 24000, 7, false), c.rps), o, {bad:gone ? 1 : 0});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Players', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c); N.push(kPart('app', 'app', tight ? 'Scores' : 'Score service', ...kAt(3.2, 0), {n:3})); E.push(['u', 'app']);
  if(c.how==='sql'){ N.push(kPart('db', 'sql', 'All scores', ...kAt(6.8, 0), kLoad(M.db))); E.push(['app', 'db']); return {nodes:N, edges:E}; }
  if(c.how==='job'){ N.push(kPart('set', 'cache', 'Ready ranks', ...kAt(6.8, -1.2), {state:'warm', tag:'Up to 5 min old'}), kPart('db', 'sql', 'All scores', ...kAt(6.4, 1.5), {tag:''})); E.push(['app', 'set'], ['app', 'db'], ['db', 'set']); return {nodes:N, edges:E}; }
  const gone = c.dead, many = c.split > 1 ? ` ×${c.split}` : ''; N.push(kPart('set', 'cache', 'Board' + many, ...kAt(6.6, c.rep ? -1.1 : 0), gone ? {state:'dead', tag:'Gone', down:c.split, n:c.split} : Object.assign({n:c.split}, kLoad(M.main)))); E.push(['app', 'set']);
  if(c.rep){ N.push(kPart('cp', 'cache', c.rep > 1 ? `Copies ×${c.rep}` : 'Copy', ...kAt(9.6, .2), Object.assign({n:Math.min(4, c.rep)}, gone ? {state:'ok', tag:'Took over'} : kLoad(M.copy)))); E.push(['app', 'cp'], ['set', 'cp']); }
  if(c.log){ N.push(kPart('log', 'kafka', 'Log', ...kAt(3.4, 2.5), {small:1, low:1, tag:''}), kPart('db', 'sql', 'History', ...kAt(.6, 2.5), {small:1, low:1, tag:''})); E.push(['app', 'log'], ['log', 'db']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), HOW = {sql:'counting rows', job:'ready every 5 minutes', set:'a sorted set'};
const long = v=> v >= 60 ? Math.round(v/60) + ' min' : v.toFixed(v < 10 ? 1 : 0) + ' s';
const PANELS = {
  count:(c, M)=> ['How to find one rank', kRow('Players', kN(c.n)) + kRow('Rows to count', '≈ ' + kN(c.n/2), c.n > 1e6 ? 'bad' : '') + kRow('Time for that', kMs(read(c)), read(c) > 50 ? 'bad' : 'good') + kRow('Asked', kN(c.rps) + '/s') + kRow('Database busy', kPct(M.db), M.db >= 1 ? 'bad' : 'good')],
  grow:(c, M)=> [M.at==='db' ? 'The table, if it stays like this' : 'The board, if it stays like this', kGrow(M.come, M.out)],
  old:(c, M)=> ['How old is a rank?', kBars([['Counted now', 0, 'right', 'good', c.how==='sql'], ['Every 5 minutes', 150, '≈ 2.5 min', 'bad', c.how==='job'], ['Sorted set', 0, 'right', 'good', c.how==='set']]) + kRow('Scores meanwhile', kN(c.w*EVERY/2), 'bad') + kRow('Rank found in', kMs(M.rank))],
  jump:(c, M)=> ['Finding one player', kBars([['Count rows', c.n/2, kN(c.n/2)], ['Jump in lanes', M.steps || lanes({n:c.n}), kN(M.steps || lanes({n:c.n})) + ' steps', 'good', true]]) + kRow('In the next lane', '1 in 4 players') + kRow('Lanes', Math.ceil(Math.log(c.n)/Math.log(4))) + kRow('Each jump', 'counts who it skips') + kRow('In memory', '≈ 100 bytes each')],
  lost:(c, M)=> ['The board was only in memory', kRow('Sort it all again', '≈ ' + long(c.n/SORT*20), c.log ? '' : 'bad') + kRow('Take the copy', '≈ 2 s', c.rep ? 'good' : '') + kRow('Copy was behind by', '≈ 1 ms') + kRow('The log knows', c.log ? 'every score' : 'there is none', c.log ? 'good' : 'bad') + kRow('Ranks shown now', M.bad ? 'none' : 'all', M.bad ? 'bad' : 'good')],
  load:(c, M)=> ['Who does the work', kBars([['Main board', M.main, kPct(M.main), M.main >= 1 ? 'bad' : ''], ['Each copy', c.rep ? M.copy : 0, c.rep ? kPct(M.copy) : 'none', M.copy >= 1 ? 'bad' : '']]) + kRow('Scores', kN(c.w) + '/s') + kRow('Ranks', kN(c.rps) + '/s') + kRow('One can do', kN(SET) + '/s')],
  split:(c, M)=> ['Split by score', kRow('Boards', c.split) + kRow('Each holds', 'a range of scores') + kRow('Your rank', 'higher boards + place') + kRow('Top 100', 'in the highest board', 'good') + kRow('Busiest', kPct(M.set), M.set >= 1 ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('Players', kN(c.n), 'good') + kRow('Scores', kN(c.w) + '/s') + kRow('Ranks', kN(c.rps) + '/s') + kRow('A rank takes', kN(M.steps) + ' steps', 'good') + kRow('How old', 'a millisecond') + kRow('May break', 'the main board', 'good')],
};
SD_LIVE.leaderboard = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:c=> c.how==='sql' ? 40 : 30, thin, legend:[['up', 'a new score'], ['ask', 'finds a rank'], ['cdc', 'to the copy']], warm:()=> 300,
  cards:(c, M)=> [{k:'p50', t:'Rank shown after', v:M.stuck || M.bad ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : M.bad ? 'nothing' : 'no limit', tone:M.stuck || M.bad ? 'bad' : ''}, {k:'n', t:'Players', v:c.n, fmt:kN, tone:''}, {k:'old', t:'Rank is old by', v:M.old, fmt:v=> v ? long(v) : 'nothing', tone:M.old ? 'bad' : 'good'}, {k:'busy', t:M.at==='db' ? 'Table busy' : 'Board busy', v:M.busy, fmt:kPct, tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['n', 'Players', kN], ['w', 'New scores', v=> kN(v) + '/s'], ['rps', 'Ranks asked', v=> kN(v) + '/s'], ['how', 'A rank comes from', v=> HOW[v]], ['rep', 'Copies of the board'], ['log', 'Scores also go to a log', v=> v ? 'yes' : 'no'], ['dead', 'Main board', v=> v ? 'gone' : 'works'], ['split', 'Score ranges']], [['Busiest part', M=> M.busy, kPct, true], ['A rank is old by', M=> M.old, v=> v ? long(v) : 'nothing', true], ['No rank shown', M=> M.bad, kPct, true], kP99]),
  operate:{
    start:{n:1e7, w:6000, rps:40000, how:'job'}, rps:[1000, 400000], rate:'Ranks asked', counts:[{k:'rep', t:'Copies', most:5, least:0, when:S=> S.how==='set'}, {k:'split', t:'Score ranges', most:6, when:S=> S.how==='set'}], panels:[['jump', 'Finding a rank'], ['load', 'Work'], ['old', 'How old'], ['lost', 'If it is lost']],
    segs:[{k:'how', t:'A rank comes from', o:[['sql', 'Counting rows'], ['job', 'A job, every 5 min'], ['set', 'A sorted set']]}, {k:'n', t:'Players', o:[[20000, '20,000'], [1e6, '1 million'], [1e7, '10 million']]}, {k:'w', t:'New scores', o:[[6000, '6,000/s'], [120000, '120,000/s']]}, {k:'log', t:'Scores also go to', when:S=> S.how==='set', o:[[0, 'Nowhere'], [1, 'A log']]}, {k:'dead', t:'Main board', when:S=> S.how==='set', o:[[0, 'Works'], [1, 'Gone']]}],
    why(c, M){
      if(M.bad) return `The only board was in memory and is gone, so nobody has a rank. ${c.log ? 'All scores are in the log, but a new board has to be filled first.' : `Sorting ${kN(c.n)} players again takes about **${long(c.n/SORT*20)}**.`} A copy would answer within seconds.`;
      if(M.stuck && c.how==='sql') return `To know one rank, the table counts everybody above: about **${kN(c.n/2)}** rows and ${kMs(read(c))}. ${kN(c.rps)} times a second that is hopeless.`;
      if(M.stuck) return `${M.main >= 1 ? `The main board gets ${kN(M.main*SET)} commands a second` : `Each copy gets ${kN(M.copy*SET)} commands a second`} and can do **${kN(SET)}**. ${c.w >= SET*.9*c.split ? 'Every copy must also store every score, so copies cannot help here. Split the scores into ranges.' : 'Let more copies answer the questions.'}`;
      if(c.how==='job') return `The answer is ready, so it is fast. But it is up to 5 minutes old, and in the meantime **${kN(c.w*EVERY)}** new scores have changed the order.`;
      if(c.how==='sql') return `With ${kN(c.n)} players, counting the ones above takes ${kMs(read(c))}. That is fine, and it will not stay fine.`;
      return `The board is always in order. A rank takes about **${kN(M.steps)}** steps instead of ${kN(c.n/2)}, and it is right to the millisecond. The busiest part is ${kPct(M.busy)} busy.`;
    },
    goals:[
      {text:'Show **right** ranks to 10 million players, not old ones.', test:(c, M)=> c.n===1e7 && !M.stuck && !M.bad && M.old===0, win:'Keep it in order all the time, and a rank is a few jumps away.'},
      {text:'Lose the main board and keep **showing ranks**, with every score safe in a log.', test:(c, M)=> c.how==='set' && c.dead && c.log && !M.bad && !M.stuck, win:'The copy answers, and the log fills the last gap.'},
      {text:'Take **120,000** scores a second without overloading anything.', test:(c, M)=> c.w===120000 && c.how==='set' && !M.stuck && !M.bad, win:'Copies share the questions. Only splitting shares the scores.'}],
  },
};
}
