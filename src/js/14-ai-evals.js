/* 14-ai-evals.js: the live chapter "Evaluation pipelines and release gates". A new version is better on average and worse at refunds. The comparison is
   worked out by aiEval; how often each version is right is an assumption that is written down there (and here for the version after it). */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_EV_CAT, AI_EV_SHARE, aiEval } from './13u-live-safe.js';
import { aiServe } from './70-aisd-0-model.js';
{
const GRADE = aiServe({prompt:1400, output:50}), CANARY = .05, STOP = 600;   /* a second model gives the marks: what it reads and writes; the share that a careful start gets; s until its signals are clear enough to go back (assumed) */
const NEXT = AI_EV_CAT.map(([n, a, b])=> n==='Refunds' ? [n, a, .92] : [n, a, b]);   /* version 9: refunds are repaired */
/* rps conversations a second; v: which version is new: 0 none, 8 or 9; gate: nobody looks, 'avg' the average, 'cat' each kind for itself; n: how many old conversations it is tried on; roll: 'all' at once or 'some' first; odd: people ask things that no test has */
const base = {rps:50, v:0, gate:'none', n:250, roll:'all', odd:0};
const solve = kKeep(c=>{
  const list = c.v===9 ? NEXT : AI_EV_CAT, E = aiEval(c.n, c.gate==='avg' ? 'avg' : 'cat', list), decision = !c.v ? 'none' : c.gate==='none' ? 'ship' : E.decision, live = decision==='ship', first = live && c.roll==='some' ? CANARY : live ? 1 : 0;
  /* what goes wrong on the first day: worse answers on refunds, and on the odd questions, if there are any */
  const drop = Math.max(0, list[1][1] - list[1][2]), odd = c.odd && live ? .06 : 0, hurt = c.rps*(AI_EV_SHARE*drop + odd)*first, seen = c.roll==='some' && odd ? STOP : 86400, back = c.roll==='some' && odd ? 1 : 0;
  const ref = !c.v ? list[1][1] : list[1][1] + (list[1][2] - list[1][1])*first, avg = E.avgA + (E.avgB - E.avgA)*first;
  return {E, list, decision, live, share:back ? 0 : first, first, back, hurt:hurt*seen, ref, avg, odd, use:.5, busy:.5, bad:0, cost:c.n*2*kaiEach(GRADE)};
});
const thin = c=> Math.max(1, Math.round(c.rps/6));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1; return kaiTalk({n, rate:c.rps/z, seed, keep, stream:0, hop:80, look:320, path:(s, r)=>{ r.new = M.live && s.R() < (M.back ? CANARY : M.share); r.kind = Math.floor(s.R()*5); return ['u', 'rt', r.new ? 'b' : 'a']; }, read:.05, write:1.2,
    cls:(s, r)=> r.kind===1 ? 'cdc' : 'req', also:s=>{ if(c.v && c.gate!=='none') for(let i = 1; i < 260; i++) s.at(i*330, ()=> s.side(function*(){ yield ['go', 'set', 'gate', 420, 'ask']; if(i % 2) yield ['go', 'b', 'gate', 420, M.decision==='block' && i % 5===0 ? 'fail' : 'up']; })); }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'Customers', ...kAt(0, -.4))], G = []; if(c.off) return {nodes:N, edges:G}; const M = solve(c);
  N.push(kPart('rt', 'gateway', 'Splitter', ...kAt(3.2, -.4), {tag:c.v ? 'new: ' + kPct(M.back ? 0 : M.share) : ''}), kPart('a', 'gpu', 'Version 7', ...kAt(6, c.v ? -1.7 : -.4), {tag:'refunds ' + kPct(M.list[1][1])})); G.push(['u', 'rt'], ['rt', 'a']);
  if(c.v){ N.push(kPart('b', 'gpu', 'Version ' + c.v, ...kAt(6.8, .9), {tag:'refunds ' + kPct(M.list[1][2]), state:M.list[1][2] < M.list[1][1] ? M.live ? 'over' : 'warm' : 'ok'})); if(M.live) G.push(['rt', 'b']); }
  if(c.v && c.gate!=='none'){ N.push(kPart('gate', 'monitor', tight ? 'Gate' : 'The gate', ...kAt(4.6, 2.5), {low:1, tag:({ship:'may go', block:'stopped', more:'cannot tell yet'})[M.decision], state:M.decision==='ship' ? 'ok' : M.decision==='block' ? 'over' : 'warm'}), kPart('set', 'blob', tight ? 'Tests' : 'Old questions', ...kAt(1.2, 2.3), {small:1, low:1, tag:kN(c.n)})); G.push(['set', 'gate'], ['b', 'gate']); }
  return {nodes:N, edges:G};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pt = v=>{ const p = Math.round(v*1000)/10; return (p > 0 ? '+' : p < 0 ? '−' : '') + String(Math.abs(p)); }, cap = c=> c.v || 8;
const PANELS = {
  now:(c, M)=> ['How good is version 7?', kBars(M.list.map(([n, a])=> [n, a, kPct(a), n==='Refunds' ? 'good' : ''])) + kRow('On average', (M.E.avgA*100).toFixed(1) + '%') + kRow('Conversations', kN(c.rps) + '/s') + kRow('About refunds', '1 in 5')],
  ship:(c, M)=> ['The first day', kRow('Tried by', 'the one who built it') + kRow('On', 'five questions', 'warm') + kRow('Refunds a day', kN(c.rps*86400*AI_EV_SHARE)) + kRow('Right before', kPct(M.list[1][1])) + kRow('Right now', kPct(M.list[1][2]), 'bad') + kRow('Worse answers', kN(M.hurt), 'bad') + kRow('Errors in the log', 'none', 'warm')],
  avg:(c, M)=> ['Only the average', kBars([['Version 7', M.E.avgA, (M.E.avgA*100).toFixed(1) + '%'], ['Version ' + cap(c), M.E.avgB, (M.E.avgB*100).toFixed(1) + '%', 'good']]) + kRow('The gate says', M.decision==='ship' ? 'may go' : 'no', M.decision==='ship' ? 'bad' : 'good') + kRow('Refunds', `${kPct(M.list[1][1])} → ${kPct(M.list[1][2])}`, 'bad') + kRow('Worse answers', kN(M.hurt) + ' a day', 'bad')],
  cat:(c, M)=> ['Each kind for itself', M.E.cats.map(k=> kRow(k.name, `${pt(k.d)} ± ${(k.e*100).toFixed(0)}`, k.verdict==='worse' ? 'bad' : k.verdict==='better' ? 'good' : '')).join('') + kRow('Tried on', `${Math.round(M.E.m)} of each kind`) + kRow('The gate says', ({ship:'may go', block:'stop', more:'I cannot tell yet'})[M.E.decision], M.E.decision==='ship' ? 'good' : M.E.decision==='block' ? 'bad' : 'warm')],
  size:(c)=> ['How sure can it be?', kBars([250, 1000, 5000].map(n=>{ const e = like(c, {n}).E.cats[1].e; return [kN(n) + ' tests', e, '± ' + (e*100).toFixed(0), '', n===c.n]; })) + kRow('Shown', 'what may be chance') + kRow('Refunds fell by', pt(like(c, {v:8}).E.cats[1].d).replace('−', '') + ' points') + kRow('Seen with 250?', 'no', 'warm') + kRow('With 1,000?', 'yes', 'good')],
  mark:(c, M)=> ['Who gives the marks?', kRow('There is one answer', 'compare the text', 'good') + kRow('Else', 'a second model') + kRow('It gets', 'question, answer, rule') + kRow(kN(c.n*2) + ' marks cost', kaiUsd(M.cost), 'good') + kRow('People mark 100', 'and compare', 'good') + kRow('Never let it mark', 'its own work', 'warm')],
  fix:(c, M)=> ['Version 9', kBars(M.list.map(([n,, b])=> [n, b, kPct(b), n==='Refunds' ? 'good' : ''])) + kRow('Refunds', `${kPct(M.list[1][1])} → ${kPct(M.list[1][2])}`, 'good') + kRow('The gate says', M.decision==='ship' ? 'may go' : 'no', M.decision==='ship' ? 'good' : 'bad')],
  roll:(c, M)=>{ const a = like(c, {odd:1, roll:'all'}), b = like(c, {odd:1, roll:'some'}); return ['A question nobody tested', kRow('“My twin bought it.', '') + kRow('Whose money is it?”', '') + kRow('Gets worse', '6 in 100', 'bad') + kBars([['All at once', a.hurt, kN(a.hurt), 'bad', c.roll==='all'], ['5 in 100 first', b.hurt, kN(b.hurt), 'good', c.roll==='some']]) + kRow('Seen after', c.roll==='some' ? '10 minutes' : 'a day', c.roll==='some' ? 'good' : 'bad') + kRow('Then', c.roll==='some' ? 'back to version 7' : 'a bad morning')]; },
  learn:()=> ['The tests grow', kRow('What went wrong', 'becomes a test', 'good') + kRow('So it cannot', 'go wrong twice', 'good') + kRow('Names and numbers', 'are taken out') + kRow('Tests nobody fails', 'may go') + kRow('Never train on them', 'then they lie', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('Tried on', kN(c.n) + ' old questions') + kRow('Looked at', 'each kind', 'good') + kRow('Version ' + cap(c), M.decision==='ship' ? 'may go' : 'is stopped', 'good') + kRow('First to', '5 in 100', 'good') + kRow('Marks cost', kaiUsd(M.cost)) + kRow('Worse answers', M.hurt ? kN(M.hurt) : 'none', M.hurt ? 'bad' : 'good')],
};
SD_LIVE['ai-evals'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['cdc', 'about a refund'], ['up', 'an answer to mark']], warm:()=> 5000,
  cards:(c, M)=> [{k:'avg', t:'Right on average', v:M.avg, fmt:v=> (v*100).toFixed(1) + '%', tone:''}, {k:'ref', t:'Right on refunds', v:M.ref, fmt:kPct, tone:M.ref < .85 ? 'bad' : 'good'}, {k:'gate', t:'The gate says', v:({none:0, ship:1, block:2, more:3})[c.gate==='none' ? 'none' : M.decision], fmt:v=> ['nothing', 'may go', 'stop', 'not yet'][Math.round(v)], tone:c.gate==='none' ? '' : M.decision==='ship' ? 'good' : 'warm'}, {k:'hurt', t:'Worse answers, day 1', v:M.hurt, fmt:v=> v ? kN(v) : 'none', tone:M.hurt ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Conversations', v=> kN(v) + '/s'], ['v', 'New is', v=> v ? 'version ' + v : 'nothing'], ['gate', 'The gate', v=> ({none:'is not there', avg:'looks at the average', cat:'looks at each kind'})[v]], ['n', 'It is tried on', v=> kN(v) + ' questions'], ['roll', 'The new one goes to', v=> v==='all' ? 'all at once' : '5 in 100 first'], ['odd', 'People', v=> v ? 'ask odd things' : 'ask the usual']], [['Right on refunds', M=> M.ref, kPct, false], ['Worse answers, day 1', M=> M.hurt, v=> v ? kN(v) : 'none', true]]),
  operate:{
    start:{v:8, gate:'avg'}, rps:[5, 500], rate:'Conversations', panels:[['cat', 'Each kind'], ['size', 'How sure?'], ['avg', 'The average'], ['roll', 'The first day']],
    segs:[{k:'v', t:'New is', o:[[8, 'Version 8'], [9, 'Version 9']]}, {k:'gate', t:'The gate looks at', o:[['none', 'Nothing'], ['avg', 'The average'], ['cat', 'Each kind']]}, {k:'n', t:'Tried on', when:S=> S.gate!=='none', o:[[250, '250'], [1000, '1,000'], [5000, '5,000']]}, {k:'roll', t:'It goes to', o:[['all', 'All at once'], ['some', '5 in 100 first']]}, {k:'odd', t:'People ask', o:[[0, 'The usual'], [1, 'Odd things, too']]}],
    why(c, M){
      if(M.decision==='block') return `Refunds fell by ${pt(-M.E.cats[1].d).replace('+', '')} points, and only ${(M.E.cats[1].e*100).toFixed(0)} could be chance. **It is stopped**, and no customer has seen it.`;
      if(M.decision==='more') return `Refunds fell by ${pt(-M.E.cats[1].d).replace('+', '')} points. But with ${Math.round(M.E.m)} tests of a kind, **${(M.E.cats[1].e*100).toFixed(0)} points** can be chance. It wants more tests.`;
      if(M.back) return `The tests did not know these questions. But only 5 in 100 got the new version, so after ten minutes it went back, with **${kN(M.hurt)}** worse answers.`;
      if(M.hurt) return `${c.gate==='avg' ? 'The average is fine, so the gate lets it go.' : c.gate==='none' ? 'Nobody looked.' : 'The tests are fine.'} On the first day **${kN(M.hurt)}** customers get a worse answer.`;
      return `Version ${c.v} is at least as good in **every kind** of question, and it may go. Refunds are right ${kPct(M.list[1][2])} of the time.`;
    },
    goals:[
      {text:'Have the gate **stop version 8**.', test:(c, M)=> c.v===8 && M.decision==='block', win:'Look at each kind, and at enough of them to be sure.'},
      {text:'Bring **version 9** to all customers, with **no worse answer**.', test:(c, M)=> c.v===9 && c.gate==='cat' && M.live && !M.hurt && M.share===1, win:'A gate is not there to say no. It is there so that you can say yes.'},
      {text:'People ask **odd things**. Keep it **under 200** worse answers.', test:(c, M)=> c.odd && M.live && M.hurt > 0 && M.hurt < 200 && c.rps >= 49, win:'Tests find what you thought of. A careful start finds the rest.'},
    ],
  },
};
}
