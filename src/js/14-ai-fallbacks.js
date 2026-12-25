/* 14-ai-fallbacks.js: the live chapter "Fallbacks". Model servers seldom say that they are broken. They take your question and say nothing. How
   long you wait, how often you ask again, and whom you ask then. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiLoad, kaiPer, kaiSec, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRow } from './13u-live-kit.js';
{
const P = 1000, O = 250, N = 5, TRY = .02, LATE = .25, AWAY = 6, PRICE = .002;   /* tokens in and out; own GPUs; how many still try a sick one while the switch is off; s: the first token of a healthy server is late by this much on average now and then; s after which people leave; what the other provider takes for an answer */
/* rps; sick: the own servers take questions and stay silent; wait: s until the first token has to be there; tries; switch: after a few silent ones nobody asks there any more; help: who answers instead; near: the helper stands in the same house, and is sick too */
const base = {rps:80, sick:0, wait:30, tries:1, sw:0, help:'no', near:0};
/* a healthy first token: quick, but one in ten is late by a random while (a long question in front of it) */
const slow = w=> .1*Math.exp(-w/LATE);
const solve = kKeep(c=>{
  const own = kaiLoad({rps:c.rps, n:N, prompt:P, output:O}), first = own.first, silent = c.sick ? 1 : slow(Math.max(0, c.wait - first)), deaf = c.help!=='no' && c.near && c.sick;
  /* asks: how often the own servers are asked for one question. Without the switch, each try is waited for */
  let asks = 0, left = 1; for(let i = 0; i < c.tries; i++){ asks += left; left *= silent; } const off = c.sick && c.sw, hold = off ? TRY*asks*c.wait : c.sick ? c.tries*c.wait : left*c.tries*c.wait;
  const tiny = v=> v < 5e-4 ? 0 : v, helped = c.help!=='no' && !deaf ? 1 : 0, over = off ? 1 : left, fail = over*(1 - helped), at = c.help==='small' ? .04 : .3;
  const see = c.sick ? (helped ? hold + at : NaN) : first + (1 - left)*.1*LATE, load = off ? TRY*asks : asks, use = c.sick ? 1 : own.use*load, toHelp = tiny(over*helped);
  const gone = c.sick ? (helped ? (hold > AWAY ? 1 : 0) : 1) : tiny(fail);
  return {first, silent, asks, load, hold, over, toHelp, fail, see, use, busy:use, words:own.words, gen:own.gen, S:own.S, each:kaiEach(own.S), gone, bad:gone, wrong:c.help==='small' ? toHelp*.2 : 0, extra:toHelp*c.rps*3600*(c.help==='other' ? PRICE : 0)};
});
const thin = c=> Math.max(1, Math.round(c.rps/5));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, write = M.gen*1000;
  return kPlay({n, rate:c.rps/z, seed, keep, look:550, *make(r, s){
    const words = function*(from){ const back = function*(){ yield ['back', 'rt', from, 20, 'res']; yield ['back', 'u', 'rt', 20, 'res']; }; if(keep) for(let i = 1; i < 4; i++) s.at(s.t + write*i/4, ()=> s.side(back)); yield write; yield* back(); };
    yield ['go', 'u', 'rt', 20, 'req']; const ask = !c.sick || !c.sw || s.R() < TRY*3;
    if(ask){ yield ['go', 'rt', 'own', 20, 'up']; if(!c.sick){ yield M.S.prefill*1000; yield* words('own'); return; } for(let i = 0; i < c.tries; i++){ yield c.wait*1000; if(i < c.tries - 1) yield ['go', 'rt', 'own', 20, 'up']; } }
    if(!M.toHelp){ r.bad = 1; yield ['back', 'u', 'rt', 20, 'fail']; return; }
    yield ['go', 'rt', 'help', 20, 'up']; yield 300; yield* words('help');
  }});
}
function scene(c, tight){
  const N1 = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N1, edges:E}; const M = solve(c), two = c.help!=='no';
  N1.push(kPart('rt', 'gateway', 'Router', ...kAt(3.4, 0), {tag:c.sw ? c.sick ? 'switched off' : 'watches' : '', state:c.sw && c.sick ? 'warm' : 'ok'}), kPart('own', 'gpu', tight ? 'Our GPUs' : N + ' of our GPUs', ...kAt(6.7, two ? -1.3 : 0), Object.assign({n:4}, c.sick ? {tag:'Says nothing', state:'over'} : kLoad(M.use)))); E.push(['u', 'rt'], ['rt', 'own']);
  if(two){ N1.push(kPart('help', c.help==='small' ? 'gpu' : 'ext', c.help==='small' ? (tight ? 'Small one' : 'A small model') : tight ? 'Another' : 'Another provider', ...kAt(7, 1.6), c.near && c.sick ? {tag:'Says nothing', state:'over'} : {tag:M.toHelp > .5 ? 'answers' : 'ready'})); E.push(['rt', 'help']); }
  return {nodes:N1, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), sec = v=> isFinite(v) ? kaiSec(v) : 'never', part = v=> v < .0005 ? 'none' : v > .9995 ? 'all of them' : v < .1 ? (v*100).toFixed(1) + '%' : kPct(v);
const PANELS = {
  well:(c, M)=> ['When all is well', kRow('Questions', kaiPer(c.rps)) + kRow('First token', kaiSec(M.first), 'good') + kRow('Now and then', 'half a second') + kRow('GPUs', kPct(M.use) + ' busy', 'good') + kRow('If not', 'nobody else is there', 'warm')],
  silent:(c, M)=> ['How does it break?', kRow('You ask', '“Hello?”') + kRow('It takes the question', 'yes', 'good') + kRow('It says “I am broken”', 'no', 'bad') + kRow('It says', 'nothing at all', 'bad') + kRow('We wait for', kaiSec(c.wait), 'bad') + kRow('People leave after', AWAY + ' s') + kRow('Get an answer', kPct(1 - M.gone), M.gone > .5 ? 'bad' : 'good')],
  tries:(c, M)=> ['Once more, please', kBars([1, 2, 4].map(t=>{ const X = like(c, {tries:t}); return [t===1 ? 'One try' : t + ' tries', X.hold, kaiSec(X.hold), t > 2 ? 'bad' : '', c.tries===t]; })) + kRow('Until we give up', kaiSec(M.hold), M.hold > AWAY ? 'bad' : 'good') + kRow('Questions sent there', kN(c.rps*M.load) + '/s', M.load > 2 ? 'bad' : '') + kRow('Instead of', c.rps + '/s')],
  wait:(c, M)=> ['How long is too long?', kBars([.3, 2, 30].map(w=>{ const X = like(c, {wait:w, sick:1, sw:0}); return [kaiSec(w), X.hold, kaiSec(X.hold), w===30 ? 'bad' : '', c.wait===w]; })) + kRow('A healthy one begins', 'after ' + kaiSec(M.first), 'good') + kRow('Healthy, cut', [.3, 2, 30].map(w=> part(slow(w - M.first))).join(' · ')) + kRow('We wait', 'for the first token', 'good')],
  help:(c, M)=> ['Somebody else', kRow('Our GPUs', c.sick ? 'say nothing' : 'answer', c.sick ? 'bad' : 'good') + kRow('First we wait', kaiSec(M.hold), M.hold > 1 ? 'warm' : 'good') + kRow('Then they answer', c.near && c.sick ? 'nothing' : 'after ' + kaiSec(M.see), c.near && c.sick ? 'bad' : 'good') + kRow('They get', kaiPer(c.rps*Math.max(M.toHelp, .001))) + kRow('Costs in an hour', c.help==='other' ? kaiUsd(M.extra) : 'our own GPU', 'warm') + kRow('Give up', kPct(M.gone), M.gone > .5 ? 'bad' : 'good')],
  sw:(c, M)=> ['The switch', kRow('Five are silent', 'switch off', 'good') + kRow('After that', 'go straight to help') + kBars([['Each waits', like(c, {sw:0}).hold, kaiSec(like(c, {sw:0}).hold), 'bad', !c.sw], ['With a switch', like(c, {sw:1}).hold, kaiSec(like(c, {sw:1}).hold), 'good', !!c.sw]]) + kRow('A few still try', kPct(TRY)) + kRow('One hears back', 'switch on', 'good') + kRow('Sent to the sick ones', kaiPer(c.rps*M.load))],
  near:(c, M)=> ['Do they break together?', kRow('We are down', '0.5% of the time') + kRow('They are down', '0.1%') + kRow('In another house', '0.5% × 0.1%', 'good') + kRow('Both, in a month', '0.2 minutes', 'good') + kRow('In the same house', 'both at once', 'bad') + kRow('That would be', '3.6 hours', 'bad') + kRow('Now', c.near ? 'the same house' : 'another house', c.near ? 'bad' : 'good')],
  small:(c, M)=> ['Whom do you ask?', kRow('The other one', 'as good as ours', 'good') + kRow('It costs', kaiUsd(like(c, {help:'other', near:0, sick:1}).extra) + ' an hour', 'warm') + kRow('It sees', 'what people write', 'warm') + kRow('The small one', 'ours, elsewhere', 'good') + kRow('Of these', 'one in five is poor', 'warm') + kRow('Now helps', c.help==='small' ? 'the small one' : 'the other one')],
  sum:(c, M)=> ['The whole design', kRow('Our GPUs', c.sick ? 'say nothing' : 'answer', c.sick ? 'bad' : 'good') + kRow('First token', sec(M.see), 'good') + kRow('Wait at most', `${kaiSec(c.wait)}, ${c.tries} tries`) + kRow('After five', 'go straight on', 'good') + kRow('Help comes from', 'another house', 'good') + kRow('Give up', kPct(M.gone), 'good')],
};
SD_LIVE['ai-fallbacks'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'to a model'], ['fail', 'no answer']], warm:()=> 9000,
  cards:(c, M)=> [{k:'see', t:'First token after', v:M.see, fmt:sec, tone:!isFinite(M.see) || M.see > AWAY ? 'bad' : M.see > 1 ? 'warm' : 'good'}, {k:'gone', t:'Give up', v:M.gone, fmt:kPct, tone:M.gone > .05 ? 'bad' : 'good'}, {k:'load', t:'Our GPUs are asked', v:c.rps*M.load, fmt:kaiPer, tone:M.load > 1.5 ? 'bad' : ''}, {k:'help', t:'Answered by somebody else', v:M.toHelp, fmt:kPct, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['sick', 'Our GPUs', v=> v ? 'say nothing' : 'are well'], ['wait', 'We wait for', kaiSec], ['tries', 'Tries', kN], ['help', 'Help comes from', v=> ({no:'nobody', other:'another provider', small:'our small model'})[v]], ['sw', 'After a few silent ones', v=> v ? 'we go straight on' : 'we try each time'], ['near', 'The helper is in', v=> v ? 'the same house' : 'another house']], [['First token after', M=> M.see, sec, true], ['Give up', M=> M.gone, kPct, true], ['Questions sent to our GPUs', M=> M.load, v=> v < .1 ? 'hardly any' : v.toFixed(1) + ' for each', true]]),
  operate:{
    start:{rps:80, sick:1, tries:4}, rps:[10, 100], rate:'Questions', panels:[['wait', 'The wait'], ['tries', 'Tries'], ['sw', 'The switch'], ['help', 'The helper']],
    segs:[{k:'sick', t:'Our GPUs', o:[[0, 'Are well'], [1, 'Say nothing']]}, {k:'wait', t:'We wait for', o:[[.3, '0.3 s'], [2, '2 s'], [30, '30 s']]}, {k:'tries', t:'Tries', o:[[1, '1'], [2, '2'], [4, '4']]}, {k:'help', t:'Help comes from', o:[['no', 'Nobody'], ['other', 'Another provider'], ['small', 'A small model']]}, {k:'near', t:'The helper is in', when:S=> S.help!=='no', o:[[1, 'The same house'], [0, 'Another house']]}, {k:'sw', t:'After five silent ones', o:[[0, 'Try each time'], [1, 'Go straight on']]}],
    why(c, M){
      if(!c.sick) return M.silent > .01 ? `All is well, but you wait only ${kaiSec(c.wait)}, and **${part(M.silent)}** of the healthy answers begin later than that. You ask twice for nothing.` : `All is well. The first token is there after **${kaiSec(M.first)}**.`;
      if(c.help==='no') return `Our GPUs take each question and say nothing. We wait ${kaiSec(c.wait)}, ${c.tries} times, and then we have **nothing to show**. They are asked ${kN(c.rps*M.load)} times a second.`;
      if(c.near) return `The helper stands **in the same house**, and what made our GPUs sick has made it sick as well.`;
      return `${c.sw ? 'Hardly anyone asks our GPUs any more.' : `Everyone first waits **${kaiSec(M.hold)}** for our GPUs.`} Then ${c.help==='small' ? 'the small model' : 'the other provider'} answers. The first token is there after **${kaiSec(M.see)}**${M.gone ? `, and by then people have left` : ''}.`;
    },
    goals:[
      {text:'Our GPUs say nothing. Get people an answer **before they leave** (6 seconds).', test:(c, M)=> c.sick && M.gone < .01, win:'Wait less, and have somebody else to ask.'},
      {text:'Now show the first token in **under half a second**, though they still say nothing.', test:(c, M)=> c.sick && M.see < .5, win:'Once you know that nobody is in, you need not ring.'},
      {text:'They are well again. Do not cut off more than **0.1%** of the healthy answers, and keep the rest as it is.', test:(c, M)=> !c.sick && M.silent < .001 && c.sw && c.help!=='no' && !c.near && c.wait <= 2, win:'Quick to notice, and not nervous.'},
    ],
  },
};
}
