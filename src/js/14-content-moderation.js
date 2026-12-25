/* 14-content-moderation.js: the live design "Content moderation pipeline". Fifty million posts a day, and each is looked at before others see it. Times and
   machines come from aiGuard and aiServe; how often each of them is wrong is an assumption that is written down here. */
import { SD_LIVE } from './13s-story.js';
import { kaiSec, kaiStops, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { aiServe } from './70-aisd-0-model.js';
import { aiGuard } from './70-aisd-2-traffic.js';
{
const G = aiGuard({tokens:200}), L = aiServe({prompt:900, output:30}), LOOK = 30, SHIFT = 8*3600, PEAK = 2.5, ON = .1, OUT = 600, EVIL = .01;   /* s a person needs; s of a shift; the evening is 2.5 times the average; the model passes one in ten on; s that the classifier is gone; one post in a hundred does harm (assumed) */
const WRONG = {cls:{.01:.45, .02:.35, .05:.2}, llm:{.01:.08, .02:.06, .05:.03}, man:.02}, SURE = {.01:.004, .02:.001, .05:.0004};   /* how often each is wrong about an unclear post, and the classifier about one it is sure of, by how many count as unclear: the more there are, the easier they get (assumed) */
/* rps posts a second; who looks: 'man' people, 'cls' the classifier, 'two' it and people, 'three' with the model between them, 'llm' the model at all; band: how many count as unclear; dead: the classifier is gone; then: 'open', 'shut' or 'me' (only the writer sees it) */
const base = {rps:.5, who:'man', band:.02, dead:0, then:'open'};
const solve = kKeep(c=>{
  const day = c.rps < 5 ? c.rps*86400 : c.rps/PEAK*86400, un = c.band*day, sure = c.who==='man' || c.who==='llm' ? 0 : SURE[c.band]*day*(1 - c.band);
  const men = c.who==='man' ? day : c.who==='two' ? un : c.who==='three' ? un*ON : c.who==='llm' ? day*c.band*ON : 0, people = men*LOOK/SHIFT, llm = c.who==='llm' ? c.rps : c.who==='three' ? c.rps*c.band : 0, gpu = Math.ceil(llm/L.rps/.8), small = c.who==='man' || c.who==='llm' ? 0 : Math.ceil(c.rps/G.qps/.8) + (c.rps > 100 ? 1 : 0);
  const wrong = c.who==='man' ? day*WRONG.man*.05 : c.who==='cls' ? sure + un*WRONG.cls[c.band] : c.who==='two' ? sure + un*WRONG.man : un*(1 - ON)*WRONG.llm[c.band] + un*ON*WRONG.man + sure;
  const fast = c.who==='man' ? NaN : c.who==='llm' ? L.gen : G.ms/1000, slip = c.dead && c.then==='open' ? c.rps*OUT*EVIL : 0, lost = c.dead && c.then==='shut' ? c.rps*OUT : 0;
  const o = {day, un, men, people, llm, gpu, small, wrong, fast, slip, lost, late:c.dead && c.then==='me' ? c.rps*OUT : 0, month:(gpu*L.usdHour + small*G.usdHour)*730, busy:.5, use:.5, bad:0};
  return o;
});
const thin = c=> Math.max(1, Math.round(c.rps/6));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1; return kaiStops({n, rate:Math.max(.6, c.rps/z), seed, keep, front:['u', 'app'], look:300, no:c.dead && c.then==='shut' ? ()=> true : undefined, stops:(s, r)=>{
    const odd = s.R() < .2, on = s.R() < .35; if(c.dead){ r.end = c.then==='me' ? 'wait' : s.R() < .12 ? 'fail' : 'res'; return c.then==='me' ? [['q', .6, 0]] : []; }
    if(c.who==='man') return [['man', 1.2, 0]]; if(c.who==='llm') return [['llm', L.gen, 0], ...(odd && on ? [['man', 1.2, 0]] : [])];
    if(c.who==='cls') r.end = odd && on ? 'fail' : 'res'; return [['cls', G.ms/1000, 0], ...(odd ? c.who==='two' ? [['man', 1.2, 0]] : c.who==='three' ? [['llm', L.gen, 0], ...(on ? [['man', 1.2, 0]] : [])] : [] : [])]; }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'People post', ...kAt(0, 0))], X = []; if(c.off) return {nodes:N, edges:X}; const M = solve(c), cls = c.who==='cls' || c.who==='two' || c.who==='three', llm = c.who==='three' || c.who==='llm', man = c.who!=='cls';
  N.push(kPart('app', 'app', 'The app', ...kAt(3, 0), {tag:c.dead ? ({open:'shows everything', shut:'takes no posts', me:''})[c.then] : '', state:c.dead ? c.then==='me' ? 'warm' : 'over' : 'ok'})); X.push(['u', 'app']);
  if(cls){ N.push(kPart('cls', 'guard', tight ? 'Sorter' : 'Quick sorter', ...kAt(3.8, -2.6), c.dead ? {state:'dead', down:1, n:1, tag:'Gone'} : {tag:kaiSec(G.ms/1000)})); X.push(['app', 'cls']); }
  if(c.dead && c.then==='me'){ N.push(kPart('q', 'queue', tight ? 'Waits' : 'Waiting posts', ...kAt(3.2, 2.7), {small:1, low:1, tag:'only you see yours'})); X.push(['app', 'q']); }
  if(llm){ N.push(kPart('llm', 'gpu', tight ? 'Rules' : 'Reads the rules', ...kAt(6.8, -1.2), {n:Math.min(3, M.gpu), tag:M.gpu + (M.gpu===1 ? ' GPU' : ' GPUs')})); X.push(['app', 'llm']); }
  if(man){ N.push(kPart('man', 'client', tight ? 'Team' : 'Your team', ...kAt(6.6, 1.7), {tag:kN(M.people) + ' people', state:M.people > 5000 ? 'over' : M.people > 500 ? 'warm' : 'ok'})); X.push(['app', 'man']); }
  return {nodes:N, edges:X};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), many = v=> v >= 1e6 ? (v/1e6).toFixed(v < 1e7 ? 1 : 0) + 'M' : kN(v);
const PANELS = {
  hand:(c, M)=> ['Each one by hand', kRow('Posts a day', many(M.day)) + kRow('A person needs', LOOK + ' s for one') + kRow('In a shift', kN(SHIFT/LOOK) + ' posts') + kRow('It takes', kN(M.people) + ' people', M.people > 1000 ? 'bad' : 'good') + kRow('Seen by others', 'after a while', 'warm')],
  quick:(c, M)=> ['A quick look at all', kRow('A small model', 'one number, 0 to 1') + kRow('It takes', kaiSec(G.ms/1000), 'good') + kRow('One small GPU', kN(G.qps) + ' a second', 'good') + kRow('Clear', kPct(1 - c.band), 'good') + kRow('Unclear', `${kPct(c.band)}, ${many(M.un)} a day`, 'warm') + kRow('Wrong in a day', many(M.wrong), M.wrong > 2e5 ? 'bad' : 'good')],
  kill:(c)=> ['“We’ll kill them on Saturday”', kRow('It is about', 'football') + kRow('The sorter says', '0.55', 'warm') + kRow('Harm, or not?', c.who==='cls' ? 'a coin decides' : 'somebody looks', c.who==='cls' ? 'bad' : 'good') + kRow('Unclear in a day', many(c.band*like(c, {}).day)) + kRow('Of these, wrong', kPct(c.who==='cls' ? WRONG.cls[c.band] : WRONG.man), c.who==='cls' ? 'bad' : 'good')],
  men:(c)=>{ const a = like(c, {who:'two'}), b = like(c, {who:'three'}); return ['Who reads the unclear ones?', kBars([['People, all', a.people, kN(a.people) + ' people', 'bad', c.who==='two'], ['The model first', b.people, kN(b.people) + ' people', 'good', c.who==='three']]) + kRow('It gets', 'post and written rules') + kRow('It decides', '9 in 10', 'good') + kRow('It says', 'why', 'good') + kRow('For that it takes', b.gpu + (b.gpu > 1 ? ' GPUs' : ' GPU'), 'good')]; },
  all:(c)=>{ const a = like(c, {who:'llm'}), b = like(c, {who:'three'}); return ['Why not the model for all?', kBars([['For all', a.month, kaiUsd(a.month), 'bad'], ['Only unclear ones', b.month, kaiUsd(b.month), 'good']]) + kRow('In', 'a month') + kRow('GPUs', `${a.gpu} or ${b.gpu}`) + kRow('A post waits', `${kaiSec(L.gen)} or ${kaiSec(G.ms/1000)}`) + kRow('“Happy birthday”', 'needs no judge', 'good')]; },
  band:(c)=>{ const x = [.01, .02, .05].map(b=> [b, like(c, {band:b})]); return ['What is unclear?', kBars(x.map(([b, m])=> [kPct(b) + ' unclear', m.people, kN(m.people) + ' people', '', b===c.band])) + kBars(x.map(([b, m])=> [kPct(b) + ' unclear', m.wrong, many(m.wrong) + ' wrong', b===.01 ? 'bad' : '', b===c.band]))]; },
  dead:(c)=> ['Ten minutes without it', kBars([['Show all', like(c, {dead:1, then:'open'}).slip, kN(like(c, {dead:1, then:'open'}).slip) + ' bad ones', 'bad', c.then==='open'], ['Take none', like(c, {dead:1, then:'shut'}).lost, many(like(c, {dead:1, then:'shut'}).lost) + ' refused', 'bad', c.then==='shut']]) + kRow('Only you see it', c.then==='me' ? 'nothing lost' : 'a third way', c.then==='me' ? 'good' : '') + kRow('Others see it', 'when it is checked') + kRow('Who notices?', c.then==='me' ? 'hardly anybody' : 'everybody', c.then==='me' ? 'good' : 'bad')],
  learn:()=> ['It was wrong', kRow('The writer says', '“look again”') + kRow('Then looks', 'another person', 'good') + kRow('If it was wrong', 'the post is back', 'good') + kRow('And it becomes', 'an example', 'good') + kRow('For', 'the next sorter') + kRow('And for', 'its test', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Posts', kN(c.rps) + '/s') + kRow('Most are out in', kaiSec(M.fast), 'good') + kRow('Unclear', kPct(c.band)) + kRow('People', kN(M.people), 'good') + kRow('GPUs, a month', kaiUsd(M.month)) + kRow('Wrong', `${(M.wrong/M.day*100).toFixed(2)}%`, 'good')],
};
SD_LIVE['content-moderation'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'is looked at'], ['fail', 'wrong, or refused']], warm:()=> 4000,
  cards:(c, M)=> [{k:'people', t:'People needed', v:M.people, fmt:v=> v ? kN(v) : 'none', tone:M.people > 5000 ? 'bad' : M.people > 500 ? 'warm' : 'good'}, {k:'fast', t:'Most are out after', v:M.fast, fmt:v=> isFinite(v) ? kaiSec(v) : 'minutes', tone:!isFinite(M.fast) ? 'warm' : 'good'}, {k:'wrong', t:'Wrong in a day', v:M.wrong, fmt:many, tone:M.wrong/M.day > .004 ? 'bad' : M.wrong/M.day > .0028 ? 'warm' : 'good'}, {k:'month', t:'GPUs, a month', v:M.month, fmt:v=> v ? kaiUsd(v) : 'none', tone:M.month > 1e5 ? 'bad' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Posts', v=> v < 1 ? '1 in 2 s' : kN(v) + '/s'], ['who', 'Who looks', v=> ({man:'people', cls:'a quick sorter', two:'the sorter, then people', three:'sorter, model, people', llm:'the model, at all'})[v]], ['band', 'Unclear are', kPct], ['dead', 'The sorter', v=> v ? 'is gone' : 'is back'], ['then', 'Without it', v=> ({open:'all is shown', shut:'nothing is taken', me:'only you see your post'})[v]]], [['People needed', M=> M.people, kN, true], ['Wrong in a day', M=> M.wrong, many, true], ['GPUs, a month', M=> M.month || null, kaiUsd, true]]),
  operate:{
    start:{rps:600, who:'cls'}, rps:[10, 3000], rate:'Posts', panels:[['men', 'The people'], ['band', 'What is unclear'], ['all', 'The bill'], ['dead', 'Without it']],
    segs:[{k:'who', t:'Who looks', o:[['man', 'People'], ['cls', 'Sorter'], ['two', 'Sorter, people'], ['three', 'Sorter, model, people'], ['llm', 'Model at all']]}, {k:'band', t:'Unclear are', o:[[.01, '1%'], [.02, '2%'], [.05, '5%']]}, {k:'dead', t:'The sorter', when:S=> S.who!=='man' && S.who!=='llm', o:[[0, 'Works'], [1, 'Is gone']]}, {k:'then', t:'Without it', when:S=> !!S.dead, o:[['open', 'Show all'], ['shut', 'Take none'], ['me', 'Only you see it']]}],
    why(c, M){
      if(c.dead) return c.then==='open' ? `Nothing is looked at for ten minutes, and **${kN(M.slip)}** harmful posts are seen by everybody.` : c.then==='shut' ? `Nothing gets out unchecked, but **${many(M.lost)}** posts are refused in ten minutes.` : `Each writer sees their own post at once. The others see it when the sorter is back. **Nothing is lost** and nothing slips through.`;
      if(c.who==='cls') return `The sorter is quick. But of ${many(M.un)} unclear posts a day it gets ${kPct(WRONG.cls[c.band])} wrong, so **${many(M.wrong)}** posts a day are judged wrongly.`;
      if(c.who==='llm') return `The model reads the rules for each post. That takes **${M.gpu} GPUs**, though ${kPct(1 - c.band)} of the posts are clear at a glance.`;
      return `**${kN(M.people)} people** have to look, ${kN(SHIFT/LOOK)} posts each in a shift, and ${many(M.wrong)} posts a day are judged wrongly.${c.who==='three' ? ` The model decides nine in ten of the unclear ones, on ${M.gpu} ${M.gpu > 1 ? 'GPUs' : 'GPU'}.` : ''}`;
    },
    goals:[
      {text:'Fewer than **3 in 1,000** wrong, with **under 100 people**.', test:(c, M)=> M.wrong/M.day < .003 && M.people < 100 && !c.dead && c.rps >= 500 && M.month < 1e5, win:'Each looks at what the one before could not decide.'},
      {text:'Now the evening, **1,500 posts** a second. Fewer than **2 in 1,000** wrong.', test:(c, M)=> c.rps >= 1470 && M.wrong/M.day < .002 && M.month < 1e5 && !c.dead, win:'Fewer mistakes cost people. You decide how many.'},
      {text:'The **sorter is gone**. Let nothing slip through, and refuse nobody.', test:(c, M)=> c.dead && !M.slip && !M.lost, win:'Between yes and no there is: in a moment.'},
    ],
  },
};
}
