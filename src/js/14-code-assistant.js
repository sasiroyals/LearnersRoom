/* 14-code-assistant.js: the live design "Code completion assistant". A suggestion that comes after the next key is worth nothing. Times and machines
   come from aiServe; how people type and how often they take a suggestion are assumptions that are written down here. */
import { SD_LIVE } from './13s-story.js';
import { kaiLoad, kaiMonth, kaiSec, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
{
const P = 1500, SAME = 1100, O = 40, BATCH = 16, NET = .04, GAP = .2, STOP = .6;   /* tokens around the cursor, how many of them were in the last request too, tokens written; answers at once; s on the way; s between two keys; once somebody has stopped, how long that lasts on average (assumed) */
const TAKE = {'8b':.35, '1b':.3}, ASKS = {0:1/GAP*.5, 150:1/3, 400:1/6}, SITS = 5;   /* how often a suggestion that is seen is taken; requests a second of one who types, by how long the editor waits (assumed) */
/* rps people who are typing; wait: ms without a key before the editor asks; model; keep: the file is not read anew, if the server still has it; stick: the same person always gets the same server; stop: an overtaken request is taken back; n: GPUs */
const base = {rps:1, wait:0, model:'8b', keep:0, stick:0, stop:0, n:1};
const solve = kKeep(c=>{
  const ask = c.rps*ASKS[c.wait], known = c.keep ? c.stick ? 1 : 1/c.n : 0, o = {model:c.model, prompt:P, output:O, batch:BATCH, shared:0}, late = t=> c.wait ? 1 - Math.exp(-t/STOP) : t > GAP ? 1 : .5;
  /* what the server has already does not have to be read again: the prompt is as short as what is new. An overtaken one leaves halfway */
  const S = Object.assign({}, kaiLoad(Object.assign({}, o, {rps:1e-9, n:1})).S), one = known ? kaiLoad(Object.assign({}, o, {shared:SAME, rps:1e-9, n:1})).S : S, cap = 1/((1 - known)/S.rps + known/one.rps);
  let gone = late(NET + S.gen), use = 0, work = 0; for(let i = 0; i < 12; i++){ use = ask*(1 - (c.stop ? gone/2 : 0))/cap/c.n; const f = Math.min(1, use); const alone = t=> t.prefill + O*t.stepAt(1), full = t=> t.gen; work = (1 - known)*(alone(S) + (full(S) - alone(S))*f) + known*(alone(one) + (full(one) - alone(one))*f); gone = late(NET + work); }
  const o2 = {ask, known, cap, use, busy:use, work, gone, seen:1 - gone, month:kaiMonth(S, c.n), need:Math.ceil(ask*(1 - (c.stop ? gone/2 : 0))/cap/.8), take:TAKE[c.model], bad:0};
  return use >= 1 ? Object.assign(o2, {stuck:true, come:ask, out:cap*c.n, seen:0, took:NaN}) : Object.assign(o2, {took:c.wait/1000 + NET + work});
});
const thin = c=> Math.max(1, Math.round(c.rps*ASKS[c.wait]/(c.wait ? 5 : 3)));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, rate = M.ask/z; return kaiTalk({n, rate:Math.max(rate, .5), seed, keep, even:c.rps < 5, stream:0, hop:60, look:240, seats:M.stuck ? {gpu:4} : undefined, path:['u', 'gw', 'gpu'], read:0, write:M.stuck ? 6/rate : M.work, cls:'req', also:s=>{
    if(c.stop) for(let i = 1; i < 120; i++) s.at(i*900 + 300, ()=> s.side(function*(){ yield ['go', 'u', 'gw', 200, 'ask']; yield ['go', 'gw', 'gpu', 200, 'ask']; })); }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', c.rps < 5 ? 'Sam types' : 'Developers', ...kAt(0, 0), {tag:c.wait ? `asks after ${c.wait} ms` : 'asks at each key'})], X = []; if(c.off) return {nodes:N, edges:X}; const M = solve(c);
  N.push(kPart('gw', 'gateway', tight ? 'Gate' : 'Gateway', ...kAt(3.2, 0), {tag:c.stick ? 'same server again' : ''}), kPart('gpu', 'gpu', c.n > 1 ? kN(c.n) + ' GPUs' : c.model==='8b' ? 'Large model' : 'Small model', ...kAt(6.5, 0), Object.assign({n:Math.min(5, c.n)}, kLoad(M.use)))); X.push(['u', 'gw'], ['gw', 'gpu']);
  return {nodes:N, edges:X};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), big = {model:'8b'}, small = {model:'1b'};
const PANELS = {
  key:(c, M)=> ['Between two keys', kBars([['The next key', GAP, kaiSec(GAP), 'good'], ['The answer', isFinite(M.took) ? M.took : 1, kaiSec(M.took), 'bad']]) + kRow('Sam types', '5 keys a second') + kRow('Around the cursor', kN(P) + ' tokens') + kRow('It writes', O + ' tokens') + kRow('In time', M.gone >= 1 ? 'never' : kPct(M.seen), 'bad')],
  many:(c, M)=> ['Each key is a request', kRow('Typing now', kN(c.rps)) + kRow('Requests', kN(M.ask) + '/s', c.wait ? '' : 'bad') + kRow('One GPU does', kN(M.cap) + '/s') + kRow('It would take', kN(M.need) + ' GPUs', M.need > 100 ? 'bad' : 'good') + kRow('In a month', kaiUsd(M.need*6.88*730), M.need > 100 ? 'bad' : 'good') + kRow('Seen by anybody', kPct(M.seen), M.seen < .5 ? 'bad' : 'good')],
  pause:(c)=> ['How long does it wait?', kBars([0, 150, 400].map(w=>{ const x = like(c, {wait:w}); return [w ? w + ' ms' : 'Not at all', x.ask, kN(x.ask) + '/s', w ? 'good' : 'bad', w===c.wait]; })) + kRow('At 150 ms', 'a real stop') + kRow('At 400 ms', 'feels slow', 'warm') + kRow('Waiting costs', 'nothing', 'good')],
  size:(c)=>{ const n = Math.max(c.n, 1), w = m=> kaiLoad({model:m, prompt:P, output:O, batch:BATCH, rps:1e-9, n:1}).S; const a = w('8b'), b = w('1b'); return ['Large or small?', kBars([['Large writes in', a.gen, kaiSec(a.gen), 'bad', c.model==='8b'], ['Small writes in', b.gen, kaiSec(b.gen), 'good', c.model==='1b']]) + kRow('Shown', 'on a full GPU') + kRow('Large does', kN(a.rps) + '/s') + kRow('Small does', kN(b.rps) + '/s', 'good') + kRow('Taken, if seen', `${kPct(TAKE['8b'])} or ${kPct(TAKE['1b'])}`)]; },
  keep:(c, M)=> ['The same file again', kBars([['Around the cursor', P, kN(P)], ['New since then', P - SAME, kN(P - SAME), 'good']]) + kRow('The server has it', M.known >= 1 ? 'always' : M.known ? `1 time in ${c.n}` : 'never', M.known >= 1 ? 'good' : 'bad') + kRow('One GPU does', kN(M.cap) + '/s', M.cap > 250 ? 'good' : '') + kRow('It would take', M.need + ' GPUs', M.need < 40 ? 'good' : 'warm')],
  stop:(c, M)=>{ const a = like(c, {stop:0}), b = like(c, {stop:1}); return ['Sam has typed on', kRow('Overtaken', kPct(M.gone) + ' of them') + kRow('They write on', c.stop ? 'no' : 'for nobody', c.stop ? 'good' : 'bad') + kBars([['Write to the end', a.use, kPct(a.use) + ' busy', 'bad', !c.stop], ['Take it back', b.use, kPct(b.use) + ' busy', 'good', !!c.stop]]) + kRow('And never shown', 'to the wrong text', 'good')]; },
  time:(c, M)=> ['From the last key', kBars([['The editor waits', c.wait/1000, c.wait + ' ms', 'warm'], ['On the way', NET, kaiSec(NET)], ['The model', M.work, kaiSec(M.work)]]) + kRow('On the screen', kaiSec(M.took), M.took < .4 ? 'good' : 'bad') + kRow('Still wanted', kPct(M.seen), 'good') + kRow('Taken', `${Math.round(M.seen*M.take*100)} in 100`)],
  more:()=> ['What it gets to see', kRow('Around the cursor', '1,500 tokens') + kRow('Also other files?', 'better, and slower', 'warm') + kRow('10,000 tokens', 'read in ' + kaiSec(kaiLoad({model:'1b', prompt:10000, output:O, rps:1e-9, n:1}).S.prefill)) + kRow('So take', 'three short pieces', 'good') + kRow('Passwords', 'stay in the editor', 'good') + kRow('A real question', 'to the large one', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Typing now', kN(c.rps)) + kRow('On the screen in', kaiSec(M.took), 'good') + kRow('Still wanted', kPct(M.seen), 'good') + kRow('GPUs', String(c.n)) + kRow('A month', kaiUsd(M.month)) + kRow('For each of 100,000', kaiUsd(M.month/1e5), 'good')],
};
SD_LIVE['code-assistant'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'to a GPU'], ['ask', 'take it back']], warm:()=> 2500,
  cards:(c, M)=> [{k:'took', t:'On the screen after', v:M.took, fmt:v=> isFinite(v) ? kaiSec(v) : 'no end', tone:!isFinite(M.took) || M.took > .5 ? 'bad' : M.took > .35 ? 'warm' : 'good'}, {k:'seen', t:'Comes in time', v:M.seen, fmt:v=> v ? kPct(v) : 'never', tone:M.seen > .8 ? 'good' : M.seen > .6 ? 'warm' : 'bad'}, {k:'busy', t:'GPUs', v:M.use, fmt:v=> v > 9.99 ? kN(v) + '× too much' : kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : M.use > .85 ? 'warm' : 'good'}, {k:'month', t:'A month', v:M.month, fmt:kaiUsd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Typing now', kN], ['wait', 'The editor asks', v=> v ? `after ${v} ms` : 'at each key'], ['model', 'The model', v=> v==='8b' ? 'is large' : 'is small'], ['keep', 'The file', v=> v ? 'is kept' : 'is read anew'], ['stick', 'Sam gets', v=> v ? 'the same server' : 'any server'], ['stop', 'Overtaken ones', v=> v ? 'are taken back' : 'write to the end'], ['n', 'GPUs', kN]], [['On the screen after', M=> M.stuck ? null : M.took, kaiSec, true], ['Comes in time', M=> M.seen, v=> v ? kPct(v) : 'never', false], ['A month', M=> M.month, kaiUsd, true]]),
  operate:{
    start:{rps:1000, wait:150, model:'8b', n:10}, rps:[100, 50000], rate:'Typing now', panels:[['time', 'The time'], ['many', 'The machines'], ['size', 'The model'], ['keep', 'The file']],
    segs:[{k:'n', t:'GPUs', o:[[10, '10'], [25, '25'], [70, '70'], [400, '400']]}, {k:'wait', t:'The editor asks', o:[[0, 'At each key'], [150, 'After 150 ms'], [400, 'After 400 ms']]}, {k:'model', t:'The model', o:[['8b', 'Large'], ['1b', 'Small']]}, {k:'keep', t:'The file', o:[[0, 'Read anew'], [1, 'Kept']]}, {k:'stick', t:'Sam gets', when:S=> !!S.keep, o:[[0, 'Any server'], [1, 'The same one']]}, {k:'stop', t:'Overtaken ones', o:[[0, 'Write on'], [1, 'Taken back']]}],
    why(c, M){
      if(M.stuck) return `${kN(M.ask)} requests a second come, and one GPU does ${kN(M.cap)}. You have ${c.n}, and it would take **${kN(M.need)}**.${c.wait ? '' : ' Most of them are out of date before they are read.'}`;
      if(!c.wait) return `The editor asks at each key, and the next key comes after ${kaiSec(GAP)}. The answer needs ${kaiSec(M.took)}. So **${M.gone >= 1 ? 'none' : 'half at best'}** comes in time.`;
      return `A suggestion is on the screen **${kaiSec(M.took)}** after the last key, and ${kPct(M.seen)} of them are still wanted.${c.keep && !c.stick ? ' The file is kept, but the next request goes to **another server**, which does not have it.' : ''}`;
    },
    goals:[
      {text:'At least **3 in 4** suggestions come in time.', test:(c, M)=> !M.stuck && M.seen >= .75, win:'A small model that is there beats a large one that is late.'},
      {text:'Now **20,000** are typing. Do it with **25 GPUs**.', test:(c, M)=> c.rps >= 19600 && !M.stuck && M.seen >= .75 && c.n <= 25, win:'Most of the file was there a moment ago.'},
      {text:'**30,000** type at once. Still **25 GPUs**.', test:(c, M)=> c.rps >= 29400 && !M.stuck && M.seen >= .75 && c.n <= 25, win:'Stop working on what nobody will read.'},
    ],
  },
};
}
