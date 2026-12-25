/* 14-rag-path.js: the live chapter "The RAG request path". A model that has never read your papers gets the right page put in front of it.
   Times come from aiEmbed, aiVector, aiRerank and aiServe; how often the right page is found is a curve that is written down here. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiLoad, kaiPer, kaiSec, kaiStops, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_QUERY_TOKENS, aiEmbed, aiRerank, aiVector } from './70-aisd-1-retrieval.js';
{
const TOP = 50, CHUNK = 400, RULES = 300, O = 250, NET = .02, PAGES = 1.7e6;   /* pages that are looked at more closely; tokens of a page, of the rules, of an answer; s on the way; pages in the store */
/* how often the right page is among the nearest r (assumed: 70% for 5, 90% for 20, 95% for 50), and how often a closer look puts it into the best five when it is there */
const near = r=> 1 - .3*Math.pow(5/r, .8), PICK = .97, ASKED = .1;   /* ASKED: questions that no page answers */
/* rps questions a second; find: pages are looked up; k: pages in the prompt; rr: a second model looks more closely; may: only pages this person may read; cite: say where it is from, or that it is not there; rs, n: rerankers and GPU servers */
const base = {rps:.25, find:0, k:5, rr:0, may:0, cite:0, rs:1, n:1};
const E = aiEmbed({}), V = aiVector({n:PAGES}), R = aiRerank({top:TOP, chunk:CHUNK});
const solve = kKeep(c=>{
  const prompt = RULES + AI_QUERY_TOKENS + (c.find ? c.k*CHUNK : 0), L = kaiLoad({rps:c.rps, n:c.n, prompt, output:O}), ur = c.find && c.rr ? c.rps/R.qps/c.rs : 0;
  const line = ur < 1 ? ur/(1 - ur)/2/R.qps/c.rs : Infinity, embed = c.find ? E.queryMs/1000 : 0, search = c.find ? V.ms/1000 : 0, rank = c.find && c.rr ? R.ms/1000 + line : 0;
  const got = !c.find ? 0 : c.rr ? near(TOP)*PICK : near(c.k), each = kaiEach(L.S) + (c.find && c.rr ? R.usdHour/3600/R.qps : 0), use = Math.max(L.use, ur);
  const o = {S:L.S, prompt, embed, search, rank, read:L.first, ur, ug:L.use, use, busy:use, got, each, words:L.words, gen:L.gen, bad:0, leak:c.find && !c.may ? 1 : 0};
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:Math.min(L.S.rps*c.n, c.find && c.rr ? R.qps*c.rs : Infinity), first:NaN}) : Object.assign(o, {first:NET + embed + search + rank + L.first});
});
const thin = c=> Math.max(1, Math.round(c.rps/4));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1; return kaiStops({n, rate:c.rps/z, seed, keep, even:c.rps < 1, front:['u', 'app'], seats:{rr:c.rs, gpu:M.ug >= 1 ? Math.max(3, Math.round(M.S.batch*c.n/z)) : 1e6},
    stops:(s, r)=>{ const miss = c.find && s.R() > M.got; if(miss && !c.cite) r.end = 'wait'; return [...(c.find ? [['em', M.embed], ['v', M.search]] : []), ...(c.find && c.rr ? [['rr', R.ms/1000*z]] : []), ['gpu', M.gen, miss ? 0 : 5]]; }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', c.rps < 1 ? 'Ann' : 'Everybody', ...kAt(0, .2))], E1 = []; if(c.off) return {nodes:N, edges:E1}; const M = solve(c);
  N.push(kPart('app', 'app', tight ? 'Service' : 'Question service', ...kAt(3.1, .2), {tag:c.may && c.find ? 'knows who asks' : ''}), kPart('gpu', 'gpu', c.n > 1 ? c.n + ' GPUs' : 'The model', ...kAt(c.find ? 5.2 : 6.4, c.find ? 2.9 : .2), Object.assign({n:Math.min(3, c.n)}, kLoad(M.ug)))); E1.push(['u', 'app'], ['app', 'gpu']);
  if(c.find){ N.push(kPart('em', 'embed', 'Encoder', ...kAt(3.5, -2.5), {small:1}), kPart('v', 'vector', tight ? 'Pages' : 'Your pages', ...kAt(6.6, -2.1), {tag:c.may ? 'only hers' : '1.7M pages'})); E1.push(['app', 'em'], ['app', 'v']); }
  if(c.find && c.rr){ N.push(kPart('rr', 'embed', c.rs > 1 ? c.rs + ' readers' : 'Close reader', ...kAt(7.6, .7), Object.assign({n:Math.min(3, c.rs)}, kLoad(M.ur)))); E1.push(['app', 'rr']); }
  return {nodes:N, edges:E1};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  know:(c, M)=> ['What the model knows', kRow('Has read', 'much of the internet') + kRow('Your travel rules', 'never', 'bad') + kRow('It says', '“about £250 a night”', 'bad') + kRow('Right would be', '£180') + kRow('It sounds', 'just as sure', 'warm')],
  open:(c, M)=> ['What the model gets', kBars([['Rules', RULES, kN(RULES)], ['The question', AI_QUERY_TOKENS, String(AI_QUERY_TOKENS)], [`${c.k} pages`, c.k*CHUNK, kN(c.k*CHUNK), 'good']]) + kRow('All tokens', kN(M.prompt)) + kRow('It answers from', 'the pages', 'good') + kRow('The model itself', 'stays as it is')],
  find:(c, M)=> ['How is a page found?', kRow('Question', 'becomes 768 numbers') + kRow('That takes', kaiSec(M.embed)) + kRow('Pages in the store', kN(PAGES)) + kRow('The nearest ' + c.k, 'in ' + kaiSec(M.search), 'good') + kRow('First token', kaiSec(M.first), 'good')],
  miss:(c, M)=> ['Is the right page there?', kBars([[`Nearest 5`, near(5), kPct(near(5)), 'bad', c.k===5 && !c.rr], ['Nearest 20', near(20), kPct(near(20)), '', c.k===20 && !c.rr], ['Nearest 50', near(50), kPct(near(50)), 'good']]) + kRow('Near is', 'not always right', 'warm') + kRow('Page is missing', kPct(1 - M.got) + ' of the time', M.got < .8 ? 'bad' : '')],
  more:(c, M)=>{ const a = like(c, {k:5, rr:0}), b = like(c, {k:20, rr:0}); return ['More pages', kRow('Prompt', `${kN(a.prompt)} → ${kN(b.prompt)}`) + kBars([['Read 5', a.read, kaiSec(a.read), 'good'], ['Read 20', b.read, kaiSec(b.read), 'bad']]) + kBars([['5 cost', a.each, kaiUsd(a.each), 'good'], ['20 cost', b.each, kaiUsd(b.each), 'bad']])]; },
  rank:(c, M)=>{ const b = like(c, {k:20, rr:0}); return ['Look closely, send few', kRow('It reads', '50 pages') + kRow('Each together with', 'the question') + kRow('In', kaiSec(R.ms/1000)) + kRow('Right page is there', `${kPct(b.got)} → ${kPct(M.got)}`, 'good') + kBars([['20 pages', b.each, kaiUsd(b.each), 'bad', !c.rr], ['Best 5 of 50', M.each, kaiUsd(M.each), 'good', !!c.rr]])]; },
  may:(c)=> ['Who may read what?', kRow('“What does Ben earn?”', '') + kRow('Asked by', 'Ann') + kRow('The nearest page', 'Ben’s pay slip', c.may ? '' : 'bad') + kRow('It is found', c.may ? 'no' : 'yes', c.may ? 'good' : 'bad') + kRow('The model is told', c.may ? 'nothing of it' : 'all of it', c.may ? 'good' : 'bad') + kRow('A filter after that', 'is too late', 'warm')],
  cite:(c, M)=> ['The answer', kRow('“Up to £180 a night', '') + kRow('with breakfast [1]”', '') + kRow('[1]', 'Travel rules, page 5', 'good') + kRow('No page has it', kPct(ASKED + (1 - ASKED)*(1 - M.got))) + kRow('Then it says', c.cite ? '“not found”' : 'something', c.cite ? 'good' : 'bad') + kRow('You can', 'look it up', 'good')],
  time:(c, M)=> ['Until the first token', kBars([['On the way', NET, kaiSec(NET)], ['Numbers', M.embed, kaiSec(M.embed)], ['Search', M.search, kaiSec(M.search)], ['Look closely', M.rank, kaiSec(M.rank), 'bad'], ['Read it all', M.read, kaiSec(M.read), 'warm']]) + kRow('Together', kaiSec(M.first), 'good')],
  busy:(c, M)=> ['How many can ask?', kRow('Questions', kaiPer(c.rps)) + kRow('One close reader', R.qps.toFixed(1) + '/s') + kRow('There are', String(c.rs), M.ur >= 1 ? 'bad' : '') + kRow('One GPU server', M.S.rps.toFixed(1) + '/s') + kRow('There are', String(c.n), M.ug >= 1 ? 'bad' : '') + kRow('An answer costs', kaiUsd(M.each))],
  sum:(c, M)=> ['The whole design', kRow('First token', kaiSec(M.first), 'good') + kRow('Right page is there', kPct(M.got), 'good') + kRow('Pages in the prompt', String(c.k)) + kRow('An answer costs', kaiUsd(M.each), 'good') + kRow('Others’ pages', c.may ? 'never found' : 'can leak', c.may ? 'good' : 'bad') + kRow('Not there?', c.cite ? 'It says so' : 'It invents', c.cite ? 'good' : 'bad')],
};
SD_LIVE['rag-path'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'asks a part'], ['wait', 'without the right page']], warm:()=> 9000,
  cards:(c, M)=> [{k:'got', t:'The right page is there', v:M.got, fmt:v=> v ? kPct(v) : 'never', tone:M.got > .9 ? 'good' : M.got > .8 ? 'warm' : 'bad'}, {k:'first', t:'First token after', v:M.first, fmt:v=> isFinite(v) ? kaiSec(v) : 'never', tone:!isFinite(M.first) || M.first > .6 ? 'bad' : M.first > .45 ? 'warm' : 'good'}, {k:'prompt', t:'Tokens to read', v:M.prompt, fmt:kN, tone:M.prompt > 5000 ? 'warm' : ''}, {k:'each', t:'An answer costs', v:M.each, fmt:kaiUsd, tone:M.each > .0004 ? 'bad' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['find', 'Your pages', v=> v ? 'are looked up' : 'are not used'], ['k', 'Pages in the prompt', kN], ['rr', 'A close reader', v=> v ? 'picks the best' : 'is not there'], ['may', 'It finds', v=> v ? 'only what you may read' : 'everything'], ['cite', 'An answer', v=> v ? 'names its page' : 'stands alone'], ['rs', 'Close readers', kN], ['n', 'GPU servers', kN]], [['The right page is there', M=> M.got, v=> v ? kPct(v) : 'never', false], ['First token', M=> M.stuck ? null : M.first, kaiSec, true], ['An answer costs', M=> M.each, kaiUsd, true]]),
  operate:{
    start:{rps:3, find:1, may:1, cite:1}, rps:[1, 50], rate:'Questions', panels:[['miss', 'The right page'], ['time', 'The time'], ['more', 'The price'], ['busy', 'The machines']],
    counts:[{k:'rs', t:'Close readers', most:10, when:S=> !!S.rr}, {k:'n', t:'GPU servers', most:8}],
    segs:[{k:'find', t:'Your pages', o:[[0, 'Not used'], [1, 'Looked up']]}, {k:'k', t:'Pages in the prompt', when:S=> !!S.find, o:[[5, '5'], [10, '10'], [20, '20']]}, {k:'rr', t:'A close reader', when:S=> !!S.find, o:[[0, 'No'], [1, 'Picks the best']]}, {k:'may', t:'It finds', when:S=> !!S.find, o:[[0, 'Everything'], [1, 'What you may read']]}],
    why(c, M){
      if(!c.find) return `The model reads ${kN(M.prompt)} tokens and **none of your pages**. It is quick and cheap, and it does not know your rules.`;
      if(M.stuck) return M.ur >= 1 ? `A close reader manages ${R.qps.toFixed(1)} questions a second, because it reads ${kN(R.tokens)} tokens for each. ${kaiPer(c.rps)} come, so **a line grows** in front of ${c.rs > 1 ? 'them' : 'it'}.` : `With ${c.k} pages in the prompt, a GPU server manages ${M.S.rps.toFixed(1)} questions a second. ${kaiPer(c.rps)} come, and **${c.n}** ${c.n > 1 ? 'are' : 'is'} not enough.`;
      if(!c.may) return `It finds the right page ${kPct(M.got)} of the time. But it also finds pages that this person **must not read**.`;
      return `${c.rr ? `50 pages are found, a closer look picks the best ${c.k}` : `The nearest ${c.k} pages go into the prompt`}. The right one is there **${kPct(M.got)}** of the time, the first token comes after ${kaiSec(M.first)}, and an answer costs ${kaiUsd(M.each)}.`;
    },
    goals:[
      {text:'Have the **right page** there at least **9 times out of 10**.', test:(c, M)=> M.got >= .895 && c.may && !M.stuck, win:'Send more pages, or choose them better.'},
      {text:'The same, but an answer costs **under 0.03 ¢**.', test:(c, M)=> M.got >= .895 && M.each < .0003 && c.may && !M.stuck, win:'Reading closely is a small job for a small model.'},
      {text:'Now **30 questions** a second, first token in **half a second**.', test:(c, M)=> c.rps >= 29.4 && c.may && !M.stuck && M.got >= .895 && M.first < .5, win:'Each part needs its own number of machines.'},
    ],
  },
};
}
