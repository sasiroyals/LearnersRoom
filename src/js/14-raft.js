/* 14-raft.js: the live chapter "Consensus and leader election". Five servers keep one list. An entry counts when more than half have
   it. When the leader dies, the others wait a while and vote; the votes are played out, not assumed. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kMs, kN, kP99, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 20, SAVE = 1, BEAT = 100, LEAST = 300, HOP = 5, WAYS = [0, 2, 3, 6, 10, 12, 14];   /* from server 1 to the others, one way */
/* n servers, down of them dead (the last ones); dead: the leader died; vote: the others elect a new one; rand: they wait
   differently long; cut: servers 1 and 2 are cut off from the rest */
const base = {rps:100, n:5, down:0, dead:0, vote:0, rand:0, cut:0};
const need = c=> Math.floor(c.n/2) + 1, alive = c=> c.n - c.down - (c.dead ? 1 : 0), side = c=> c.cut ? alive(c) - (c.dead ? 1 : 2) : alive(c);   /* side: the servers that can still talk to each other and vote */
/* one election among the servers `ids`: each waits, the first to lose patience asks the others for their vote */
function elect(c, R){
  const ids = Array.from({length:c.n}, (_, i)=> i).filter(i=> i < c.n - c.down && !(c.dead && !i) && !(c.cut && i < 2)); let t = 0, rounds = 0, first = null;
  if(ids.length < need(c)) return {ms:Infinity, rounds:0, win:-1, votes:0, wait:ids.map(i=> [i, LEAST])};
  for(;;){
    rounds++; const T = ids.map(i=> [i, LEAST + (c.rand ? R()*LEAST : R()*8)]).sort((a, b)=> a[1] - b[1]); if(!first) first = T;
    const asks = T.filter(x=> x[1] < T[0][1] + HOP), votes = 1 + ids.length - asks.length; t += T[0][1];
    if(votes >= need(c)) return {ms:t + 2*HOP, rounds, win:T[0][0], votes, wait:T, first};
    if(rounds > 40) return {ms:t, rounds, win:-1, votes, wait:T, first};
  }
}
const lead = c=> c.dead || c.cut ? c.vote ? elect(c, kRand(11)).win : -1 : side(c) >= need(c) ? 0 : -2;   /* -2: a leader, but too few followers */
function run(c, n, seed, keep = true){
  const L = lead(c), far = (a, b)=> Math.abs(WAYS[a] - WAYS[b]) || 2, on = Array.from({length:c.n - c.down}, (_, i)=> i).filter(i=> !(c.dead && !i)), with_ = l=> on.filter(i=> i!==l && !(c.cut && (i < 2) !== (l < 2)));
  let lines = {};
  return kPlay({n, rate:c.rps, seed, keep, look:12, setup(s){ on.forEach(i=>{ lines[i] = s.st('s' + i, 4); }); if(keep && (L >= 0 || L===-2 || c.cut)) for(const l of new Set([L===-2 ? 0 : L, c.cut ? 0 : L])) if(l >= 0) for(let t = 0; t < n*1000/c.rps; t += BEAT) s.at(t, ()=> with_(l).forEach(i=> s.side(function*(){ yield l < i ? ['go', 's' + l, 's' + i, far(l, i), 'ask', 40] : ['back', 's' + i, 's' + l, far(l, i), 'ask', 40]; }))); },
    *make(r, s){
      const old = c.cut && s.R() < .4, l = old ? 0 : L===-2 ? 0 : L; yield ['go', 'u', 's' + Math.max(0, l), RTT/2, l < 0 ? 'fail' : 'req'];
      if(l < 0){ r.bad = 1; yield ['back', 'u', 's0', RTT/2, 'fail']; return; }
      const F = with_(l), G = need(c) - 1; yield ['in', lines[l], SAVE, 'u']; const t0 = s.t, D = F.map(i=> ({i, d:far(l, i)*(.8 + .4*s.R())}));
      D.forEach(({i, d})=> s.side(function*(){ yield l < i ? ['go', 's' + l, 's' + i, d, 'up'] : ['back', 's' + i, 's' + l, d, 'up']; yield ['in', lines[i], SAVE, 's' + l, 'up']; yield l < i ? ['back', 's' + l, 's' + i, d, 'res'] : ['go', 's' + i, 's' + l, d, 'res']; }));
      if(F.length < G){ r.bad = 1; yield 100; yield ['back', 'u', 's' + l, RTT/2, 'fail']; return; }
      /* it counts as soon as enough have answered; the slow ones may come later */
      const T = D.map(x=> 2*x.d + SAVE).sort((a, b)=> a - b); yield T[G - 1]; yield ['back', 'u', 's' + l, RTT/2];
    }});
}
const stats = kKeep(c=>{ const R = kRand(11), A = Array.from({length:1500}, ()=> elect(c, R)); return {gone:A.reduce((s, e)=> s + e.ms, 0)/A.length, rounds:A.reduce((s, e)=> s + e.rounds, 0)/A.length, split:A.filter(e=> e.rounds > 1).length/A.length}; });
const solve = kKeep(c=>{
  const q = run(c, 4000, 7, false), L = lead(c), E = stats({n:c.n, down:c.down, dead:1, cut:0, rand:c.rand, vote:1, rps:0}), spare = Math.max(0, side(c) - need(c));
  return Object.assign(kStats(q, c.rps), {L, need:need(c), alive:alive(c), spare:L < 0 ? 0 : spare, gone:L===-1 && !c.vote ? Infinity : E.gone, rounds:E.rounds, split:E.split, one:elect(Object.assign({}, c), kRand(11))});
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Shops' : 'Services', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), L = M.L, seen = new Set();
  const P = c.n===3 ? [[3.2, -.6], [6, -2.6], [6, 1.6]] : c.n===5 ? [[2.9, -.7], [5.3, -3.4], [5.3, 2.3], [8.2, -2.3], [8.2, 1.2]] : [[2.9, -.7], [4.4, -4.3], [4.4, 3.2], [7.4, -4.6], [7.4, 3.6], [9.6, -2], [9.6, 1.4]];
  P.forEach(([x, y], i)=>{ const dead = i >= c.n - c.down || c.dead && !i, me = i===L || L===-2 && !i, old = c.cut && !i && L!==0;
    N.push(kPart('s' + i, 'sql', (tight ? 'S' : 'Server ') + (i + 1), ...kAt(x, y), Object.assign({small:1, low:y > -1 ? 1 : 0}, dead ? {state:'dead', tag:tight ? '' : 'Dead'} : old ? {state:'over', tag:tight ? 'Old' : 'Old leader'} : me ? {state:L===-2 ? 'over' : 'ok', tag:'Leader'} : {}))); });
  const link = (a, b, k)=>{ const [x, y] = a < b ? [a, b] : [b, a], id = x + '-' + y; if(!seen.has(id)){ seen.add(id); E.push(k ? ['s' + x, 's' + y, k] : ['s' + x, 's' + y]); } };
  const to = L >= 0 ? L : 0; E.push(['u', 's' + to]); if(c.cut && to) E.push(['u', 's0']);
  for(const l of new Set([to, c.cut ? 0 : to])) for(let i = 0; i < c.n; i++) if(i!==l && !(c.cut && (i < 2) !== (l < 2))) link(l, i, i >= c.n - c.down || c.dead && !i || c.dead && !l ? 'dash' : '');
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  half:(c, M)=> ['When does it count?', kRow('Servers', c.n) + kRow('More than half', M.need) + kRow('Alive', M.alive, M.alive < M.need ? 'bad' : 'good') + kRow('It waits for', `the fastest ${M.need - 1}`) + kRow('Saved after', isFinite(M.p50) ? kMs(M.p50) : 'never', isFinite(M.p50) ? '' : 'bad')],
  vote:(c, M)=>{ const e = M.one, W = (e.first || e.wait).slice().sort((a, b)=> a[0] - b[0]); return ['Who loses patience first?', kBars(W.map(([i, t])=> ['Server ' + (i + 1), t, kMs(t), i===e.win && e.rounds===1 ? 'good' : '', i===e.win && e.rounds===1])) + kRow('First vote', e.rounds > 1 ? 'nobody has enough' : `${e.votes} of ${c.n} votes`, e.rounds > 1 ? 'bad' : 'good') + kRow('Rounds, on average', M.rounds.toFixed(1)) + kRow('Without a leader', kMs(M.gone), M.gone > 1000 ? 'bad' : 'good')]; },
  cut:(c, M)=> ['Two leaders?', kRow('Old one can reach', '2 servers') + kRow('It may save', 'nothing', 'good') + kRow('New one can reach', `${side(c)} servers`) + kRow('It may save', M.L > 0 ? 'everything' : 'nothing', M.L > 0 ? 'good' : 'bad') + kRow('More than half', `there is only one`)],
  size:(c)=> ['How many servers?', kBars([3, 5, 7].map(n=>{ const X = like({rps:c.rps, dead:0, vote:0, rand:1, cut:0, down:0}, {n}); return [`${n} servers`, X.spare, X.spare + ' may die', 'good', n===c.n]; })) + [3, 5, 7].map(n=> kRow(`Saved after, with ${n}`, kMs(like({rps:c.rps, dead:0, vote:0, rand:1, cut:0, down:0}, {n}).p50))).join('') + kRow('4 servers', 'only 1, like 3')],
  sum:(c, M)=> ['The whole design', kRow('It counts', `when ${M.need} of ${c.n} have it`) + kRow('Saved after', kMs(M.p50), 'good') + kRow('Leader dies', `new one in ${kMs(M.gone)}`, 'good') + kRow('Two leaders', 'one can save nothing') + kRow('May die', Math.floor((c.n - 1)/2) + ' servers')],
};
SD_LIVE.raft = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'copy of an entry'], ['ask', '“I am still here”'], ['fail', 'not saved']], slow:8,
  cards:(c, M)=> [{k:'p50', t:'Saved after', v:M.p50, fmt:kMs, tone:''}, Object.assign(kFailCard(M.bad), {t:'Cannot save'}), {k:'gone', t:'Leader dies: new one in', v:M.gone, fmt:v=> isFinite(v) ? kMs(v) : 'never', tone:!isFinite(M.gone) ? 'bad' : M.gone > 1000 ? 'warm' : 'good'}, {k:'spare', t:'More may die', v:M.spare, fmt:v=> String(Math.round(v)), tone:M.spare ? 'good' : 'bad'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Changes', v=> kN(v) + '/s'], ['n', 'Servers'], ['down', 'Dead followers'], ['dead', 'The leader', v=> v ? 'is dead' : 'works'], ['vote', 'The others', v=> v ? 'vote' : 'wait for it'], ['rand', 'They wait', v=> v ? 'differently long' : 'equally long'], ['cut', 'Servers 1 and 2', v=> v ? 'are cut off' : 'are connected']], [kFail, ['Leader dies: new one in', M=> M.gone, v=> isFinite(v) ? kMs(v) : 'never', true], ['More may die', M=> M.spare, v=> v], kP99]),
  operate:{
    start:{vote:1}, rps:[20, 400], rate:'Changes', panels:[['half', 'More than half'], ['vote', 'The vote'], ['size', 'How many']],
    segs:[{k:'n', t:'Servers', o:[[3, '3'], [5, '5'], [7, '7']]}, {k:'down', t:'Dead followers', o:[[0, '0'], [1, '1'], [2, '2'], [3, '3']]}, {k:'dead', t:'The leader', o:[[0, 'Works'], [1, 'Is dead']]}, {k:'rand', t:'Followers wait', o:[[0, 'Equally long'], [1, 'Differently long']]}, {k:'cut', t:'Servers 1 and 2', o:[[0, 'Connected'], [1, 'Cut off']]}],
    fix(c){ c.vote = 1; if(c.n===3){ c.cut = 0; c.down = Math.min(c.down, 2); } if(c.cut) c.dead = 0; return c; },
    why(c, M){
      if(M.L < 0) return `Only ${side(c)} of ${c.n} servers can talk to each other, and it takes ${M.need}. **Nothing is saved**, and nothing wrong is saved either. That is on purpose.`;
      if(c.cut) return `Server 1 still thinks it leads, but it reaches only two servers and can save nothing. The other side has ${side(c)} and elected **server ${M.L + 1}**.`;
      if(c.dead) return `Server ${M.L + 1} got the votes. ${c.rand ? `Because all wait differently long, one is nearly always first: a new leader after **${kMs(M.gone)}**.` : `All lose patience at the same moment and vote for themselves. It takes **${M.rounds.toFixed(1)}** votes on average, ${kMs(M.gone)}.`}`;
      return `An entry counts once ${M.need} of ${c.n} have it. The leader waits for the ${M.need - 1} fastest, so slow and dead ones **do not hold it up**. ${M.spare} more may die.`;
    },
    goals:[
      {text:'Let the leader die, and have a new one in **under half a second**.', test:(c, M)=> c.dead===1 && M.L > 0 && M.gone < 500, win:'Different patience, and one is always first.'},
      {text:'Lose **three** servers and still save.', test:(c, M)=> c.down + (c.dead ? 1 : 0) >= 3 && M.bad < .001, win:'Four of seven are still more than half.'},
      {text:'Cut servers 1 and 2 off. Only **one** side may save.', test:(c, M)=> c.cut===1 && M.L > 1 && M.bad > .01, win:'Two leaders, and only one has more than half.'}],
  },
};
}
