/* 14-semantic-caching.js: the live chapter "Semantic caching". Seventeen questions come one after another, and some have been asked before in
   other words. Which are found again is really worked out (aiSemCache, with vectors made by hand); times and costs come from aiEmbed and aiServe. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiLoad, kaiPer, kaiSec, kaiStops, kaiUsd } from './13u-live-ai.js';
import { AI_SC_Q, aiCos, aiSemCache } from './13u-live-find.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { aiEmbed } from './70-aisd-1-retrieval.js';
{
const P = 1000, O = 250, E = aiEmbed({model:'small'}), LOOK = .002, NET = .02, OWN = .3;   /* tokens in and out; s to look into the store and on the way (assumed); how many questions are about one's own order, when they are there */
/* rps questions a second; how: no memory, 'exact' (the same letters), 'mean' (the same meaning); th: how near is near enough; ent: the things that are named must be the same; own: people ask about their own order, too; priv: those answers are never kept; n: GPU servers */
const base = {rps:2, how:'none', th:.8, ent:0, own:0, priv:0, n:1};
const play = kKeep(c=> c.how==='none' ? {rows:AI_SC_Q.map(Q=> ({Q, hit:false})), hits:0, wrong:0, n:AI_SC_Q.length} : aiSemCache(c.how==='exact' ? 'exact' : 'semantic', c.th, !!c.ent));
const solve = kKeep(c=>{
  const R = play({how:c.how, th:c.th, ent:c.ent}), mine = c.own ? OWN : 0, on = c.how!=='none', hit = R.hits/R.n*(1 - mine) + (on && !c.priv ? mine : 0), bad = R.wrong/R.n*(1 - mine) + (on && !c.priv ? mine : 0);
  const L = kaiLoad({rps:c.rps*(1 - hit), n:c.n, prompt:P, output:O}), ask = c.how==='mean' ? E.queryMs/1000 + LOOK : on ? LOOK : 0, each = kaiEach(L.S);
  const o = {R, hit, wrong:bad, leak:on && c.own && !c.priv ? 1 : 0, S:L.S, use:L.use, busy:L.use, gen:L.gen, first:L.first, ask, fast:NET + ask, slow:NET + ask + L.gen, mean:NET + ask + (1 - hit)*L.gen, each:each*(1 - hit), full:each, bad:0};
  return L.stuck ? Object.assign(o, {stuck:true, come:c.rps, out:L.S.rps*c.n/(1 - hit), mean:NaN, slow:NaN}) : o;
});
const thin = c=> Math.max(1, Math.round(c.rps/3));
/* the seventeen, over and over; red is an answer to another question */
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, on = c.how!=='none'; let i = 0; return kaiStops({n, rate:c.rps/z, seed, keep, look:260, front:['u', 'app'], seats:{gpu:M.stuck ? Math.max(4, Math.round(M.S.batch*c.n/z)) : 1e6}, stops:(s, r)=>{
    const mine = c.own && s.R() < OWN, row = mine ? null : M.R.rows[i++ % M.R.n], hit = mine ? on && !c.priv : row.hit, bad = mine ? hit : hit && row.wrong, skip = mine && c.priv; if(bad) r.end = 'fail';
    return [...(on && !skip ? [...(c.how==='mean' ? [['em', E.queryMs/1000, 0]] : []), ['mem', LOOK, 0]] : []), ...(hit ? [] : [['gpu', M.gen, 4]])]; }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'Customers', ...kAt(0, .2))], G = []; if(c.off) return {nodes:N, edges:G}; const M = solve(c), on = c.how!=='none';
  N.push(kPart('app', 'app', tight ? 'Support' : 'Support service', ...kAt(3.2, .2), {tag:''}), kPart('gpu', 'gpu', c.n > 1 ? c.n + ' GPUs' : 'The model', ...kAt(on ? 6.4 : 6.6, on ? 2.2 : .2), Object.assign({n:Math.min(4, c.n)}, kLoad(M.use)))); G.push(['u', 'app'], ['app', 'gpu']);
  if(on){ N.push(kPart('mem', c.how==='mean' ? 'semcache' : 'cache', tight ? 'Memory' : 'Old answers', ...kAt(7, -.9), {tag:kPct(M.hit) + ' found', state:M.wrong ? 'over' : 'ok'})); G.push(['app', 'mem']); }
  if(c.how==='mean'){ N.push(kPart('em', 'embed', 'Encoder', ...kAt(3.8, -2.5), {small:1})); G.push(['app', 'em']); }
  return {nodes:N, edges:G};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), num = (c, o)=>{ const R = play(Object.assign({how:'mean', th:c.th, ent:c.ent}, o)); return R; }, sim = (a, b)=> aiCos(AI_SC_Q[a].v, AI_SC_Q[b].v);
const PANELS = {
  asked:(c, M)=> ['What do people ask?', kRow('“How long does', '') + kRow('delivery take?”', 'asked at 9:00') + kRow('“How long is', '') + kRow('delivery?”', 'asked at 9:04') + kRow('The same answer', 'written twice', 'bad') + kRow('That takes', kaiSec(M.gen)) + kRow('Each costs', kaiUsd(M.full))],
  exact:(c, M)=>{ const x = num(c, {how:'exact'}); return ['The same letters?', kRow('Questions', String(x.n)) + kRow('Found again', String(x.hits), 'bad') + kRow('“Do you ship to', '') + kRow('Canada?”', 'asked twice', 'good') + kRow('“How long is', '') + kRow('delivery?”', 'is another text', 'bad')]; },
  mean:(c, M)=> ['The same meaning?', kBars([['delivery take?', sim(15, 3), sim(15, 3).toFixed(2), 'good'], ['refund policy?', sim(15, 0), sim(15, 0).toFixed(2)], ['to Canada?', sim(15, 1), sim(15, 1).toFixed(2)]]) + kRow('Near enough is', 'from ' + c.th.toFixed(2)) + kRow('Found again', `${M.R.hits} of ${M.R.n}`, 'good') + kRow('It answers after', kaiSec(M.ask), 'good')],
  wrong:(c, M)=> ['Near is not the same', kRow('“Do you ship to', '') + kRow('Mexico?”', 'is asked') + kRow('Near is', '“… to Canada?”') + kRow('How near?', sim(5, 1).toFixed(2), 'warm') + kRow('It says', '“Yes, in 5 days”', 'bad') + kRow('Right would be', '“Not to Mexico”') + kRow('Wrong like that', `${M.R.wrong} of ${M.R.n}`, M.R.wrong ? 'bad' : 'good')],
  line:(c, M)=> ['Where is the line?', kBars([.8, .9, .95, .98].flatMap(t=>{ const x = num(c, {th:t}); return [[`From ${t.toFixed(2)}`, x.hits - x.wrong, `${x.hits - x.wrong} right`, 'good', t===c.th], ['', x.wrong, `${x.wrong} wrong`, x.wrong ? 'bad' : '', false]]; })) + kRow('A line alone', 'is not enough', 'warm')],
  name:(c, M)=> ['The same things named?', kRow('Asked about', 'Mexico') + kRow('Kept answer', 'Canada') + kRow('So', c.ent ? 'not used' : 'used anyway', c.ent ? 'good' : 'bad') + kRow('Right', String(M.R.hits - M.R.wrong), 'good') + kRow('Wrong', String(M.R.wrong), M.R.wrong ? 'bad' : 'good') + kRow('Also compare', 'product, plan')],
  own:(c, M)=> ['“Where is my order?”', kRow('Ann asks', 'it is in Leeds') + kRow('Ben asks', 'the same words') + kRow('Ben hears', c.priv ? 'about his own' : 'Ann’s order', c.priv ? 'good' : 'bad') + kRow('Such questions', kPct(OWN)) + kRow('They are', c.priv ? 'never kept' : 'kept like all', c.priv ? 'good' : 'bad') + kRow('Found again', kPct(M.hit))],
  old:()=> ['When the rules change', kRow('Yesterday', '“30 days to return”') + kRow('Since today', '14 days') + kRow('The memory says', '30 days', 'bad') + kRow('So', 'delete what used it', 'good') + kRow('And', 'forget all after hours') + kRow('Each answer knows', 'its pages')],
  worth:(c, M)=> ['Is it worth it?', kBars([['Without', M.full, kaiUsd(M.full), 'bad'], ['With', M.each, kaiUsd(M.each), 'good']]) + kRow('Without the model', kPct(M.hit), 'good') + kRow('One saves', kaiUsd(M.full)) + kRow('A wrong one', 'can lose a customer', 'warm') + kRow('Chats on code', 'are rarely the same')],
  sum:(c, M)=> ['The whole design', kRow('Found again', kPct(M.hit), 'good') + kRow('Wrong ones', M.wrong ? kPct(M.wrong) : 'none', M.wrong ? 'bad' : 'good') + kRow('Then it takes', kaiSec(M.fast), 'good') + kRow('Else', kaiSec(M.slow)) + kRow('An answer costs', kaiUsd(M.each)) + kRow('Private things', c.priv ? 'are never kept' : 'can leak', c.priv ? 'good' : 'bad')],
};
SD_LIVE['semantic-caching'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'asks a part'], ['fail', 'a wrong answer']], warm:()=> 6000,
  cards:(c, M)=> [{k:'hit', t:'Found again', v:M.hit, fmt:kPct, tone:M.hit > .25 ? 'good' : ''}, {k:'wrong', t:'Wrong answers', v:M.wrong, fmt:v=> v ? kPct(v) : 'none', tone:M.wrong ? 'bad' : 'good'}, {k:'mean', t:'Done after, on average', v:M.mean, fmt:v=> isFinite(v) ? kaiSec(v) : 'never', tone:isFinite(M.mean) ? '' : 'bad'}, {k:'each', t:'An answer costs', v:M.each, fmt:kaiUsd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['how', 'Old answers', v=> ({none:'are forgotten', exact:'found by letters', mean:'found by meaning'})[v]], ['th', 'Near enough is', v=> 'from ' + v.toFixed(2)], ['ent', 'Named things', v=> v ? 'must be the same' : 'do not matter'], ['own', 'People', v=> v ? 'ask about their orders' : 'ask in general'], ['priv', 'Private answers', v=> v ? 'are never kept' : 'are kept'], ['n', 'GPU servers', kN]], [['Found again', M=> M.hit, kPct, false], ['Wrong answers', M=> M.wrong, v=> v ? kPct(v) : 'none', true], ['An answer costs', M=> M.each, kaiUsd, true]]),
  operate:{
    start:{rps:10, how:'mean'}, rps:[1, 100], rate:'Questions', panels:[['line', 'The line'], ['wrong', 'A wrong one'], ['name', 'The names'], ['worth', 'The price']],
    counts:[{k:'n', t:'GPU servers', most:4}],
    segs:[{k:'how', t:'Old answers', o:[['none', 'Forgotten'], ['exact', 'Same letters'], ['mean', 'Same meaning']]}, {k:'th', t:'Near enough is', when:S=> S.how==='mean', o:[[.8, '0.80'], [.9, '0.90'], [.95, '0.95'], [.98, '0.98']]}, {k:'ent', t:'Named things', when:S=> S.how==='mean', o:[[0, 'Do not matter'], [1, 'Must be the same']]}, {k:'own', t:'“Where is my order?”', o:[[0, 'Nobody asks'], [1, 'Many ask']]}, {k:'priv', t:'Private answers', o:[[0, 'Kept'], [1, 'Never kept']]}],
    why(c, M){
      if(M.leak) return `Three in ten ask about **their own order**, in the same words. The answer to the first one is kept, and all the others get it.`;
      if(M.stuck) return `${kaiPer(c.rps*(1 - M.hit))} still have to go to the model, and ${c.n > 1 ? c.n + ' servers do' : 'one server does'} ${kaiPer(M.S.rps*c.n)}. **The line grows.**`;
      if(c.how==='none') return `Every question goes to the model, also the ones it has **answered before**. Each takes ${kaiSec(M.gen)} and costs ${kaiUsd(M.full)}.`;
      return `Of 17 questions, **${M.R.hits}** are found again${M.R.wrong ? `, but **${M.R.wrong}** of them get the answer to another question` : ', and none gets a wrong answer'}. ${c.how==='mean' ? `That takes ${kaiSec(M.ask)} and no GPU for the model.` : 'People hardly ever write the same letters twice.'}`;
    },
    goals:[
      {text:'Find **6 of 17** again, and answer **none wrongly**.', test:(c, M)=> M.R.hits >= 6 && !M.R.wrong && !M.wrong && !M.stuck, win:'A line for the meaning, and a look at the names.'},
      {text:'Many ask **“where is my order?”**. Let nobody hear about another’s.', test:(c, M)=> c.own && !M.leak && !M.wrong && c.how!=='none' && !M.stuck, win:'What depends on who asks is never kept for all.'},
      {text:'**30 questions** a second on **one server**, and none wrong.', test:(c, M)=> c.rps >= 29.4 && c.n===1 && !M.stuck && !M.wrong, win:'What the memory answers, the model need not.'},
    ],
  },
};
}
