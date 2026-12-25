/* 14-ai-agents.js: the live chapter "Agents and tool calls". A bot that does things: it looks up an order, reads the rules, pays money back and writes a
   mail. Each step is worked out by aiAgent, with the 8B model at batches of 32. */
import { SD_LIVE } from './13s-story.js';
import { kaiPer, kaiSec, kaiStops, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_AG, aiAgent } from './13u-live-safe.js';
{
const ASK = 90, NONE = 12;   /* s until a person has looked at a large refund (assumed); "no limit" stops here, so that the page does not run forever */
/* rps customers a second; pay: how the payment service does: 'ok' or 'slow'; T: s the bot waits for it; retry: 'none', 'retry' or 'key'; loop: the model reads the same thing again and again; budget: how many times it may ask the model; big: a large sum; ask: a person has to say yes; n: GPU servers */
const base = {rps:.05, pay:'ok', T:10, retry:'retry', loop:0, budget:NONE, big:0, ask:0, n:1};
const solve = kKeep(c=>{
  const A = aiAgent(c.pay, c.T, c.retry, c.budget, !!c.loop), write = A.steps.filter(s=> /^model|^answer/.test(s[0])).reduce((s, x)=> s + x[1], 0), wait = c.big && c.ask && A.refunds ? ASK : 0, use = c.rps*write/AI_AG.batch/c.n;
  const o = {A, refunds:A.refunds, calls:A.calls, read:A.inTok, took:A.t + wait, wait, write, usd:A.usd, use, busy:use, over:A.outcome==='done' ? 0 : 1, told:/told the customer/.test(A.note) ? 1 : 0, bad:0};
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:c.rps/use}) : o;
});
const thin = c=> Math.max(1, Math.round(c.rps/.2));
/* where each step goes on the board */
const place = w=> /^model|^answer/.test(w) ? 'gpu' : /refund|retry/.test(w) ? 'pay' : /email/.test(w) ? 'mail' : 'shop';
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1; return kaiStops({n, rate:c.rps/z, seed, keep, even:1, look:300, front:['u', 'app'], stops:(s, r)=>{ r.end = M.refunds===1 && !M.over ? 'res' : M.refunds > 1 || M.told ? 'fail' : 'wait';
    return [...M.A.steps.flatMap(([w, t])=> place(w)==='pay' && c.big && c.ask ? [['man', 4, 0], ['pay', t, 0]] : [[place(w), t, 0]]), ...(M.over ? [['man', 1.5, 0]] : [])]; }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', c.rps < .2 ? 'Ann' : 'Customers', ...kAt(0, .2))], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), man = M.over || c.big;
  N.push(kPart('app', 'app', 'The agent', ...kAt(3, .2), {tag:c.budget < NONE ? `at most ${c.budget} rounds` : ''}), kPart('gpu', 'gpu', c.n > 1 ? c.n + ' GPUs' : 'The model', ...kAt(3.6, -2.5), Object.assign({n:Math.min(3, c.n)}, M.use > .3 ? kLoad(M.use) : {tag:`asked ${M.calls} times`, state:M.calls > 6 ? 'over' : 'ok'})), kPart('shop', 'sql', tight ? 'Orders' : 'Orders, rules', ...kAt(6.7, -1.8), {small:1}), kPart('pay', 'ext', tight ? 'Pays' : 'Payments', ...kAt(7.4, .5), {tag:c.pay==='slow' ? 'needs 12 s' : M.refunds + ' paid back', state:M.refunds > 1 ? 'over' : c.pay==='slow' ? 'warm' : 'ok'}), kPart('mail', 'queue', 'Mail', ...kAt(6.6, 2.7), {small:1, low:1})); E.push(['u', 'app'], ['app', 'gpu'], ['app', 'shop'], ['app', 'pay'], ['app', 'mail']);
  if(man){ N.push(kPart('man', 'client', 'Your team', ...kAt(3.4, 3), {small:1, low:1, tag:M.over ? 'takes over' : c.ask ? 'says yes or no' : '', state:M.over ? 'warm' : 'ok'})); E.push(['app', 'man']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const SAY = {get_order:'the order', get_policy:'the rules', issue_refund:'pay back', send_email:'a mail'};
/* what the model has read after each round */
const rounds = M=>{ let t = AI_AG.sys + AI_AG.user; const L = []; M.A.steps.forEach(([w])=>{ if(/^model|^answer/.test(w)){ L.push(t); t += AI_AG.call; } else if(!/^retry/.test(w)) t += AI_AG.result; }); return L; };
const PANELS = {
  loop:(c, M)=> ['It goes round and round', M.A.steps.filter(s=> /^model|^answer/.test(s[0])).slice(0, 5).map(([w, t], i)=> kRow(`${i + 1}. ${/^answer/.test(w) ? 'answers Ann' : SAY[w.split(' ')[2]] || w}`, kaiSec(t))).join('') + kRow('Asked the model', M.calls + ' times') + kRow('All of it took', kaiSec(M.took)) + kRow('Paid back', M.refunds + ' time', 'good')],
  read:(c, M)=>{ const L = rounds(M); return ['It reads all of it again', kBars(L.slice(0, 5).map((t, i)=> [`Round ${i + 1}`, t, kN(t), i===Math.min(4, L.length - 1) ? 'bad' : ''])) + kRow('Together', kN(M.read) + ' tokens', M.read > 2e4 ? 'bad' : 'warm') + kRow('Ann wrote', AI_AG.user + ' tokens') + kRow('It costs', kaiUsd(M.usd))]; },
  slow:(c, M)=> ['Did it work or not?', kRow('The bot waits', c.T + ' s') + kRow('The payment needs', c.pay==='slow' ? '12 s' : '0.4 s') + kRow('After 10 s', 'it thinks: failed', 'bad') + kRow('After 12 s', 'the money is gone', 'warm') + kRow('So it', c.retry==='none' ? 'gives up' : c.retry==='key' ? 'asks with the number' : 'tries again', c.retry==='key' ? 'good' : 'bad') + kRow('Paid back', M.refunds + (M.refunds===1 ? ' time' : ' times'), M.refunds > 1 ? 'bad' : 'good')],
  give:(c, M)=> ['Just give up?', kRow('Paid back', M.refunds + ' time', 'good') + kRow('The bot tells Ann', '“it did not work”', 'bad') + kRow('Ann’s bank says', 'it did') + kRow('A person', 'has to find out', 'warm') + kRow('Too late is', 'not the same as no')],
  key:(c, M)=> ['A number for each refund', kRow('First try', 'order 4417, step 3') + kRow('Second try', 'order 4417, step 3', 'good') + kRow('The payment service', 'knows it already', 'good') + kRow('And says', '“done, one refund”', 'good') + kRow('Paid back', M.refunds + ' time', M.refunds > 1 ? 'bad' : 'good') + kRow('The number is made by', 'the program')],
  stuck:(c, M)=>{ const L = rounds(M); return ['It does not get on', kRow('Round 3', '“read the rules”') + kRow('Round 4', '“read the rules”', 'bad') + kRow('Round 5', '“read the rules”', 'bad') + kRow('Rounds', String(M.calls), M.calls > 6 ? 'bad' : 'good') + kRow('Tokens read', kN(M.read), M.read > 2e4 ? 'bad' : 'warm') + kRow('Paid back', M.refunds ? M.refunds + ' time' : 'nothing', M.refunds ? 'good' : 'bad') + kRow('In the end', c.budget < NONE ? 'a person takes over' : 'nobody stops it', c.budget < NONE ? 'good' : 'bad')]; },
  limit:(c)=> ['How many rounds?', kBars([3, 6, 12].map(b=>{ const x = like(c, {budget:b, loop:1}); return [`At most ${b}`, x.read, kN(x.read), b===12 ? 'bad' : '', b===c.budget]; })) + kRow('Shown', 'tokens, when it loops') + kRow('A normal case needs', '5 rounds') + kRow('With 3', 'nothing gets done', 'bad') + kRow('With 6', 'a little room', 'good')],
  ask:(c, M)=> ['£900 at once', kRow('Usual refund', '£40') + kRow('This one', '£900', 'warm') + kRow('Who decides?', c.ask ? 'a person' : 'the model', c.ask ? 'good' : 'bad') + kRow('They see', 'all it has read') + kRow('Ann waits', c.ask ? 'about ' + kaiSec(M.wait) : 'not at all', c.ask ? 'warm' : '') + kRow('Reading, looking up', 'needs no yes', 'good')],
  need:()=> ['Does it have to be an agent?', kRow('Always the same steps', 'a program', 'good') + kRow('One question, one text', 'ask the model once', 'good') + kRow('Steps that depend', 'an agent') + kRow('It costs', 'time, and surprises', 'warm') + kRow('First let it', 'only look, not touch', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Paid back', M.refunds + ' time', 'good') + kRow('Even if it is slow', 'only once', 'good') + kRow('Rounds', `${M.calls}, at most ${c.budget}`, 'good') + kRow('Large sums', 'a person says yes', 'good') + kRow('It took', kaiSec(M.took)) + kRow('It costs', kaiUsd(M.usd))],
};
SD_LIVE['ai-agents'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'one step'], ['fail', 'something went wrong']], warm:c=> 21500,
  cards:(c, M)=> [{k:'refunds', t:'Paid back', v:M.refunds, fmt:v=> v===1 ? 'once' : v ? 'twice' : 'nothing', tone:M.refunds===1 && !M.told ? 'good' : 'bad'}, {k:'calls', t:'Asked the model', v:M.calls, fmt:v=> v + ' times', tone:M.calls > 6 ? 'bad' : ''}, {k:'took', t:'Done after', v:M.took, fmt:kaiSec, tone:M.took > 60 ? 'warm' : ''}, {k:'read', t:'Tokens it has read', v:M.read, fmt:kN, tone:M.read > 2e4 ? 'bad' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Customers', kaiPer], ['pay', 'Payments', v=> v==='ok' ? 'are quick' : 'need 12 s'], ['T', 'The bot waits', v=> v + ' s'], ['retry', 'When it takes too long', v=> ({none:'it gives up', retry:'it tries again', key:'it asks again with the same number'})[v]], ['loop', 'The model', v=> v ? 'goes round in circles' : 'follows its plan'], ['budget', 'Rounds', v=> v < NONE ? 'at most ' + v : 'no limit'], ['big', 'The sum', v=> v ? 'is large' : 'is small'], ['ask', 'A person', v=> v ? 'has to say yes' : 'is not asked'], ['n', 'GPU servers', kN]], [['Paid back', M=> M.refunds, v=> v + (v===1 ? ' time' : ' times'), true], ['Done after', M=> M.took, kaiSec, true], ['Tokens it has read', M=> M.read, kN, true]]),
  operate:{
    start:{pay:'slow', rps:.1}, rps:[.05, 5], rate:'Customers', panels:[['slow', 'A slow payment'], ['read', 'What it reads'], ['limit', 'The rounds'], ['ask', 'A large sum']],
    counts:[{k:'n', t:'GPU servers', most:4}],
    segs:[{k:'pay', t:'Payments', o:[['ok', 'Quick'], ['slow', 'Need 12 s']]}, {k:'retry', t:'When it takes too long', o:[['none', 'Give up'], ['retry', 'Try again'], ['key', 'Same number']]}, {k:'loop', t:'The model', o:[[0, 'Follows its plan'], [1, 'Goes in circles']]}, {k:'budget', t:'Rounds at most', o:[[3, '3'], [6, '6'], [NONE, 'No limit']]}, {k:'big', t:'The sum', o:[[0, '£40'], [1, '£900']]}, {k:'ask', t:'A person says yes', when:S=> !!S.big, o:[[0, 'No'], [1, 'Yes']]}],
    why(c, M){
      if(M.stuck) return `Each customer keeps a seat busy for ${kaiSec(M.write)}, and there are ${AI_AG.batch*c.n}. ${c.rps.toFixed(1)} a second are **too many**.`;
      if(M.refunds > 1) return `The first refund needed 12 s, and the bot waited only ${c.T}. It tried again, and that was **a second refund**. Both went through.`;
      if(M.told) return `The bot gave up after ${c.T} s and told Ann that it had failed. Two seconds later **the money was on its way**.`;
      if(c.loop) return `The model keeps reading the rules. ${c.budget < NONE ? `After **${M.calls} rounds** the program stops it, and a person goes on.` : `Nobody stops it: **${M.calls} rounds** and ${kN(M.read)} tokens, and nothing is paid back.`}`;
      if(M.over) return `A normal case needs five rounds, and it may only do **${c.budget}**. So a person has to finish it each time.`;
      return `${M.calls} rounds, ${kaiSec(M.took)}, and the money is paid back **once**.${c.big && !c.ask ? ' But nobody has looked at £900.' : ''}`;
    },
    goals:[
      {text:'Payments **need 12 s**. Pay the money back **exactly once**, and finish.', test:(c, M)=> c.pay==='slow' && M.refunds===1 && !M.over && !M.stuck, win:'It may ask as often as it likes. The number makes it one refund.'},
      {text:'The model goes **in circles**. Stop it before **20,000 tokens**.', test:(c, M)=> c.loop && M.read < 2e4 && c.budget >= 5, win:'The limit is in the program, where no text can change it.'},
      {text:'**£900**, the same slow payments, and all goes well.', test:(c, M)=> c.big && c.ask && c.pay==='slow' && !c.loop && M.refunds===1 && !M.over && c.budget < NONE, win:'The more it can break, the more somebody should look.'},
    ],
  },
};
}
