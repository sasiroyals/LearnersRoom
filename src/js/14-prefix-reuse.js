/* 14-prefix-reuse.js: the live chapter "Prompt prefix reuse". Every question brings the same long rules along. Read them each time, or once?
   All times and costs come from aiServe, which knows a shared beginning. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiGb, kaiLoad, kaiMap, kaiPer, kaiSec, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_GPUS, AI_MODELS, aiKvPerToken } from './70-aisd-0-model.js';
{
const OWN = 300, O = 250, TALK = 4000, KV = aiKvPerToken(AI_MODELS['8b']), ALL = AI_GPUS.h100.mem;   /* tokens of one's own question, of the answer, of a long talk so far; bytes of memory for a token */
/* rps questions a second; sys: tokens of the rules; keep: what was read is kept; top: what stands first, 'fixed' or 'day' (a line with name and time); talk: it is a long talk, and all of it is sent again; n: GPU servers; same: a talk always comes back to its own server */
const base = {rps:6, sys:2000, keep:0, top:'fixed', talk:0, n:1, same:0};
const solve = kKeep(c=>{
  const past = c.talk ? TALK : 0, prompt = c.sys + past + OWN, on = c.keep && c.top==='fixed', known = c.same || c.n===1 ? 1 : 1/c.n, rules = on ? c.sys : 0, old = on ? past*known : 0;
  /* the rules lie there once for all; a talk is kept too, but only for its owner, so it takes a place for each */
  const room = ALL*.9 - AI_MODELS['8b'].params*2 - rules*KV, batch = Math.max(1, Math.floor(room/(KV*(prompt - rules + O/2)))), L = kaiLoad({rps:c.rps, n:c.n, prompt, output:O, shared:rules + old, batch}), S = L.S;
  const o = {S, prompt, reuse:rules + old, rules, old, read:prompt - rules - old, known:on ? known : 0, first:L.first, use:L.use, busy:L.use, words:L.words, gen:L.gen, each:kaiEach(S), top:S.rps*c.n, seats:S.batch, bad:0};
  return L.stuck ? Object.assign(o, {stuck:true, come:c.rps, out:o.top, first:NaN}) : o;
});
const thin = c=> Math.max(1, Math.round(c.rps/6));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1; return kaiTalk({n, rate:c.rps/z, seed, keep, say:4, hop:60, look:200, seats:M.stuck ? Math.max(4, Math.round(M.S.batch*c.n/z)) : 1e6, path:['u', 'app', 'gpu'], read:M.S.prefill, write:M.gen - M.S.prefill});
}
function scene(c, tight){
  const N = [kPart('u', 'client', c.talk ? 'Long talks' : 'Everybody', ...kAt(0, 0))], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('app', 'app', tight ? 'Prompt' : 'Builds the prompt', ...kAt(3.2, 0), {tag:c.top==='day' ? 'name and time first' : c.same && c.n > 1 ? 'back to its own' : '', state:c.top==='day' ? 'warm' : 'ok'}), kPart('gpu', 'gpu', c.n > 1 ? c.n + ' GPUs' : 'One GPU', ...kAt(6.8, 0), Object.assign({n:Math.min(4, c.n)}, kLoad(M.use)))); E.push(['u', 'app'], ['app', 'gpu']);
  if(c.keep){ N.push(kPart('kv', 'cache', tight ? 'Kept' : 'Already read', ...kAt(6.9, 2.8), {low:1, small:1, tag:M.reuse ? kN(M.reuse) + ' tokens' : 'nothing fits', state:M.reuse ? 'ok' : 'over'})); E.push(['kv', 'gpu']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  same:(c, M)=> ['What is in a prompt?', kBars([['The rules', c.sys, kN(c.sys), 'bad'], ['Your question', OWN, kN(OWN), 'good']]) + kRow('The rules are', 'the same for all', 'warm') + kRow('Read again', kaiPer(c.rps)) + kRow('Tokens in a second', kN(c.rps*c.sys), 'bad') + kRow('All of them', 'known already', 'bad')],
  cost:(c, M)=>{ const p = M.S.prefill*c.sys/M.prompt; return ['What does that take?', kBars([['Read the rules', p, kaiSec(p), 'bad'], ['Read the rest', M.S.prefill - p, kaiSec(M.S.prefill - p), 'good']]) + kaiMap([['w', M.S.weights/ALL, 'the model'], ['r', M.seats*c.sys*KV/ALL, `rules, ${M.seats} times`], ['k', M.seats*(OWN + O/2)*KV/ALL, 'the rest']]) + kRow('First token', kaiSec(M.first), 'warm') + kRow('It can do', M.top.toFixed(0) + '/s')]; },
  once:(c, M)=>{ const a = like(c, {keep:0, top:'fixed'}), b = like(c, {keep:1, top:'fixed'}); return ['Read once, keep it', kBars([['Each time', a.S.prefill, kaiSec(a.S.prefill), 'bad', !c.keep], ['Once', b.S.prefill, kaiSec(b.S.prefill), 'good', !!c.keep]]) + kRow('Kept', kaiGb(M.rules*KV) + ' for all') + kRow('Still to read', kN(M.read) + ' tokens', 'good') + kRow('First token', kaiSec(M.first), 'good') + kRow('The answer', 'stays the same', 'good')]; },
  gain:(c, M)=>{ const a = like(c, {keep:0, top:'fixed'}), b = like(c, {keep:1, top:'fixed'}); return ['What it brings', kRow('Side by side', `${a.seats} → ${b.seats} answers`, 'good') + kBars([['Each time', a.S.rps, Math.round(a.S.rps) + '/s', 'bad', !c.keep], ['Once', b.S.rps, Math.round(b.S.rps) + '/s', 'good', !!c.keep]]) + kRow('It costs', `${kaiUsd(a.each)} → ${kaiUsd(b.each)}`, 'good') + kRow('Cheaper by', (a.each/b.each).toFixed(1) + ' times', 'good')]; },
  order:(c, M)=> ['What stands first?', kRow('1', c.top==='day' ? '“Ann, 14 March, 9:41”' : 'the rules', c.top==='day' ? 'bad' : 'good') + kRow('2', c.top==='day' ? 'the rules' : '“Ann, 14 March, 9:41”') + kRow('3', 'the question') + kRow('Same as before', c.top==='day' ? 'nothing' : kN(M.reuse) + ' tokens', c.top==='day' ? 'bad' : 'good') + kRow('Read again', kN(M.read), M.read > 1000 ? 'bad' : 'good') + kRow('First token', M.stuck ? 'later and later' : kaiSec(M.first), M.stuck ? 'bad' : '')],
  talk:(c, M)=> ['A long talk', kBars([['The rules', c.sys, kN(c.sys)], ['The talk so far', TALK, kN(TALK), 'warm'], ['Your question', OWN, kN(OWN), 'good']]) + kRow('Servers', kN(c.n)) + kRow('Your talk is kept', c.n > 1 ? 'on one of them' : 'there') + kRow('You come back to it', kPct(M.known), M.known < 1 ? 'bad' : 'good') + kRow('Read again', kN(M.read) + ' tokens', M.read > 1000 ? 'bad' : 'good')],
  home:(c, M)=>{ const a = like(c, {same:0}), b = like(c, {same:1}); return ['Which server?', kBars([['Any of them', a.read, kN(a.read), 'bad', !c.same], ['Your own', b.read, kN(b.read), 'good', !!c.same]]) + kRow('Shown', 'tokens to read') + kRow('They can do', `${Math.round(a.top)} → ${Math.round(b.top)}/s`, 'good') + kRow('Is it full, or gone?', 'then any other') + kRow('That only costs', 'time, no answer', 'good')]; },
  size:(c, M)=> ['How long are the rules?', kBars([500, 2000, 4000].map(s=>{ const a = like(c, {sys:s, keep:0, talk:0, top:'fixed'}), b = like(c, {sys:s, keep:1, talk:0, top:'fixed'}); return [kN(s) + ' tokens', a.each/b.each, (a.each/b.each).toFixed(1) + ' times', '', s===c.sys]; })) + kRow('Shown', 'how much cheaper') + kRow('Kept rules take', kaiGb(c.sys*KV)) + kRow('Unused for minutes', 'thrown away') + kRow('Different by a space', 'is different', 'warm')],
  sum:(c, M)=>{ const a = like(c, {keep:0}); return ['The whole design', kRow('In the prompt', kN(M.prompt) + ' tokens') + kRow('Read of it', kN(M.read), 'good') + kRow('First token', kaiSec(M.first), 'good') + kRow('It can do', `${Math.round(M.top)}/s, not ${Math.round(a.top)}`, 'good') + kRow('An answer costs', kaiUsd(M.each), 'good') + kRow('Fixed things', 'always first', 'good')]; },
};
SD_LIVE['prefix-reuse'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:3, thin, legend:[['up', 'a prompt']], warm:()=> 3500,
  cards:(c, M)=> [{k:'read', t:'Tokens to read', v:M.read, fmt:kN, tone:M.read > 1500 ? 'bad' : 'good'}, {k:'first', t:'First token after', v:M.first, fmt:v=> isFinite(v) ? kaiSec(v) : 'never', tone:!isFinite(M.first) ? 'bad' : M.first > .1 ? 'warm' : 'good'}, {k:'busy', t:'GPUs', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : M.use > .85 ? 'warm' : 'good'}, {k:'each', t:'An answer costs', v:M.each, fmt:kaiUsd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['sys', 'The rules', v=> kN(v) + ' tokens'], ['keep', 'What was read', v=> v ? 'is kept' : 'is thrown away'], ['top', 'First stands', v=> v==='day' ? 'name and time' : 'what never changes'], ['talk', 'People', v=> v ? 'talk for a long time' : 'ask one thing'], ['n', 'GPU servers', kN], ['same', 'A talk goes to', v=> v ? 'its own server' : 'any server']], [['Tokens to read', M=> M.read, kN, true], ['First token', M=> M.stuck ? null : M.first, kaiSec, true], ['They can do', M=> M.top, v=> Math.round(v) + '/s', false], ['An answer costs', M=> M.each, kaiUsd, true]]),
  operate:{
    start:{rps:10}, rps:[1, 300], rate:'Questions', panels:[['once', 'The wait'], ['gain', 'The price'], ['order', 'The order'], ['home', 'The servers']],
    counts:[{k:'n', t:'GPU servers', most:8}],
    segs:[{k:'sys', t:'The rules', o:[[500, '500'], [2000, '2,000'], [4000, '4,000 tokens']]}, {k:'keep', t:'What was read', o:[[0, 'Thrown away'], [1, 'Kept']]}, {k:'top', t:'First stands', o:[['fixed', 'The rules'], ['day', 'Name and time']]}, {k:'talk', t:'People', o:[[0, 'Ask one thing'], [1, 'Talk for long']]}, {k:'same', t:'A talk goes to', when:S=> S.n > 1, o:[[0, 'Any server'], [1, 'Its own']]}],
    why(c, M){
      if(M.stuck) return `For each question ${kN(M.read)} tokens are read, so ${c.n > 1 ? c.n + ' servers do' : 'the server does'} ${Math.round(M.top)} a second. ${kaiPer(c.rps)} come. **The line grows.**`;
      if(!c.keep) return `All ${kN(M.prompt)} tokens are read for each question, though ${kN(c.sys)} of them are **the same every time**.`;
      if(c.top==='day') return `What was read is kept, but every prompt **begins differently**. So nothing can be used again, and all ${kN(M.prompt)} tokens are read.`;
      return `Of ${kN(M.prompt)} tokens, **${kN(M.reuse)}** were read before. Only ${kN(M.read)} are left to read, so the first token comes after ${kaiSec(M.first)}, and an answer costs ${kaiUsd(M.each)}.`;
    },
    goals:[
      {text:'Answer **50 questions** a second on **one GPU**.', test:(c, M)=> c.rps >= 49 && c.n===1 && !M.stuck, win:'It does not work faster. It has less to read.'},
      {text:'Now the rules have **4,000 tokens**. Keep it on **one GPU**.', test:(c, M)=> c.sys===4000 && c.rps >= 49 && c.n===1 && !M.stuck, win:'What is read once may be long.'},
      {text:'**Long talks**, 100 a second, on at most **3 servers**.', test:(c, M)=> c.talk && c.rps >= 98 && c.n <= 3 && !M.stuck, win:'Send people back to where they are known.'},
    ],
  },
};
}
