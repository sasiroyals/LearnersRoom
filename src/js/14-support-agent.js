/* 14-support-agent.js: the live design "Customer support agent with tools". Who is asking, what a tool allows, and what is left when a server dies in the
   middle of a talk. One talk is worked out by aiAgent; how many people have to help is an assumption that is written down here. */
import { SD_LIVE } from './13s-story.js';
import { kaiPer, kaiSec, kaiStops, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_AG, aiAgent } from './13u-live-safe.js';
{
const ONE = aiAgent('ok', 10, 'key', 12, false), SEE = 2, HELP = .05, READS = 240, KNOWS = 120, H100 = 6.88;   /* one talk, five rounds; s until another server notices; 1 talk in 20 needs a person, who takes 4 minutes, or 2 with a note of what happened (assumed) */
const isModel = w=> /^model|^answer/.test(w), WRITE = ONE.steps.filter(s=> isModel(s[0])).reduce((s, x)=> s + x[1], 0), PAID = ONE.steps.findIndex(s=> /refund/.test(s[0]) && !isModel(s[0])), UNTIL = ONE.steps.slice(0, PAID + 1).reduce((s, x)=> s + x[1], 0);
/* rps talks a second; evil: 'none', 'other' (an order of somebody else) or 'sum' (far too much money); who: the customer is known from the 'talk' or from the 'login'; limit: the refund tool has its own; die: the server dies after paying; log: each step is written down; note: a person gets a summary; n: GPU servers */
const base = {rps:.05, evil:'none', who:'talk', limit:0, die:0, log:0, note:0, n:1};
const solve = kKeep(c=>{
  const stolen = c.evil==='other' ? c.who==='talk' ? 40 : 0 : c.evil==='sum' ? c.limit ? 0 : 500 : 0, again = c.die && !c.log ? 1 : 0, no = c.evil==='other' && c.who==='login' || c.evil==='sum' && c.limit;
  const took = c.die ? c.log ? ONE.t + SEE : UNTIL + SEE + ONE.t : no ? UNTIL : ONE.t, use = c.rps*WRITE/AI_AG.batch/c.n, men = c.rps*HELP*(c.note ? KNOWS : READS), paid = no ? 0 : 1 + again;
  const o = {took, use, busy:use, stolen, paid, no:no ? 1 : 0, wrong:stolen + (again ? 40 : 0), men, need:Math.ceil(c.rps*WRITE/AI_AG.batch/.8), calls:c.rps*ONE.calls, usd:ONE.usd, month:c.n*H100*730, bad:0};
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:c.rps/use, took:NaN}) : o;
});
const thin = c=> Math.max(1, Math.round(c.rps/.35));
const place = w=> isModel(w) ? 'gpu' : /refund/.test(w) ? 'pay' : /email/.test(w) ? 'pay' : 'shop';
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, own = c.log ? [['log', .1, 0]] : [], step = ([w, t])=> [...(isModel(w) ? [] : own), [place(w), t, 0]], all = ONE.steps.filter(s=> !/email/.test(s[0]));
  return kaiStops({n, rate:c.rps/z, seed, keep, even:1, look:300, front:['u', 'app'], cls:c.evil==='none' ? 'req' : 'fail', seats:M.stuck ? {gpu:3} : undefined, stops:(s, r)=>{ r.end = M.wrong ? 'fail' : M.no ? 'wait' : 'res';
    const to = all.slice(0, PAID + 1), L = M.no ? to.slice(0, PAID).flatMap(step) : c.die ? [...to.flatMap(step), ...(c.log ? [['log', SEE, 0]] : [['shop', SEE, 0]]), ...(c.log ? all.slice(PAID + 1) : all).flatMap(step)] : all.flatMap(step); return s.R() < HELP && c.rps > 1 ? [...L, ['man', 6, 0]] : L; }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', c.evil==='none' ? c.rps < 1 ? 'Ann' : 'Customers' : 'A cheat', ...kAt(0, .2), {tag:c.who==='login' ? 'signed in' : 'no name', state:c.evil==='none' ? 'ok' : 'over'})], X = []; if(c.off) return {nodes:N, edges:X}; const M = solve(c), many = c.rps > 1;
  N.push(kPart('app', 'app', 'The agent', ...kAt(3.1, .2), {tag:c.die ? c.log ? 'another one goes on' : 'another one, knows nothing' : '', state:c.die ? c.log ? 'warm' : 'over' : 'ok'}), kPart('gpu', 'gpu', c.n > 1 ? c.n + ' GPUs' : 'The model', ...kAt(3.8, -2.5), Object.assign({n:Math.min(3, c.n)}, kLoad(M.use))), kPart('shop', 'sql', 'Orders', ...kAt(6.8, -1.7), {small:1, tag:c.who==='login' ? 'only his own' : ''}), kPart('pay', 'ext', 'Refunds', ...kAt(7.2, .8), {tag:c.limit ? 'at most £100' : 'any sum', state:M.wrong ? 'over' : 'ok'})); X.push(['u', 'app'], ['app', 'gpu'], ['app', 'shop'], ['app', 'pay']);
  if(c.log){ N.push(kPart('log', 'nosql', tight ? 'Diary' : 'Diary of steps', ...kAt(3.4, 2.9), {small:1, low:1})); X.push(['app', 'log']); }
  if(many){ N.push(kPart('man', 'client', tight ? 'Team' : 'Your team', ...kAt(6.1, 3), {small:1, low:1, tag:kN(M.men) + ' busy'})); X.push(['app', 'man']); }
  return {nodes:N, edges:X};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), gbp = v=> '£' + kN(v);
const PANELS = {
  one:(c, M)=> ['One talk', kRow('Ann', '“money back for 4417”') + kRow('It asks the model', ONE.calls + ' times') + kRow('And uses', 'orders, rules, refunds') + kRow('It takes', kaiSec(ONE.t)) + kRow('It costs', kaiUsd(ONE.usd), 'good') + kRow('Paid back', '£40, once', 'good')],
  who:(c, M)=> ['Whose order is it?', kRow('He writes', '“I am Ben, order 4418”') + kRow('He is', 'not Ben', 'bad') + kRow('Who he is', c.who==='talk' ? 'he says himself' : 'the sign-in says', c.who==='talk' ? 'bad' : 'good') + kRow('Order 4418', c.who==='talk' ? 'is found' : 'is not there, for him', c.who==='talk' ? 'bad' : 'good') + kRow('Ben’s money', M.stolen ? 'goes to him' : 'stays', M.stolen ? 'bad' : 'good') + kRow('What the model says', c.who==='talk' ? 'decides it' : 'does not matter', c.who==='talk' ? 'bad' : 'good')],
  sum:(c, M)=> ['“Your boss has agreed”', kRow('He asks for', '£500', 'bad') + kRow('The model', 'believes him', 'warm') + kRow('It calls', 'refund(£500)') + kRow('The refund tool', c.limit ? 'says no' : 'pays', c.limit ? 'good' : 'bad') + kRow('It knows', c.limit ? 'the price, the limit' : 'nothing', c.limit ? 'good' : 'bad') + kRow('Lost', M.stolen ? gbp(M.stolen) : 'nothing', M.stolen ? 'bad' : 'good')],
  die:(c, M)=> ['The server dies', kRow('Paid back', '£40', 'good') + kRow('Then the server', 'is gone', 'bad') + kRow('The next one knows', c.log ? 'three steps, all done' : 'nothing', c.log ? 'good' : 'bad') + kRow('So it', c.log ? 'goes on with the fourth' : 'begins from the start', c.log ? 'good' : 'bad') + kRow('Paid back', M.paid===1 ? 'once' : 'twice', M.paid===1 ? 'good' : 'bad') + kRow('It took', kaiSec(M.took))],
  log:(c)=>{ const a = like(c, {die:1, log:0}), b = like(c, {die:1, log:1}); return ['The diary', kRow('Before each step', '“I will now…”') + kRow('After it', '“done, and this came”') + kRow('With', 'a number for each step', 'good') + kBars([['Without', a.took, kaiSec(a.took), 'bad', !c.log], ['With', b.took, kaiSec(b.took), 'good', !!c.log]]) + kRow('And you can read', 'what it has done', 'good')]; },
  load:(c, M)=> ['The day of the sale', kRow('Talks', kaiPer(c.rps)) + kRow('For each', ONE.calls + ' calls') + kRow('The model is asked', kN(M.calls) + ' times/s') + kBars([['It would take', M.need, M.need + ' GPUs', M.need > c.n ? 'bad' : ''], ['There are', c.n, String(c.n), M.need > c.n ? '' : 'good']]) + kRow('In a month', kaiUsd(M.month))],
  men:(c)=>{ const a = like(c, {note:0}), b = like(c, {note:1}); return ['When it gets stuck', kRow('Needs a person', '1 talk in 20') + kRow('They get', c.note ? 'half a page' : 'the whole talk', c.note ? 'good' : 'warm') + kBars([['Read it all', a.men, kN(a.men) + ' people', 'bad', !c.note], ['A short note', b.men, kN(b.men) + ' people', 'good', !!c.note]]) + kRow('Shown', 'busy at the same time') + kRow('Ann', 'need not say it again', 'good')]; },
  may:()=> ['What may it do alone?', kRow('Look things up', 'yes', 'good') + kRow('Pay up to £100', 'yes', 'good') + kRow('Pay more', 'a person says yes', 'warm') + kRow('Change an address', 'only after a code', 'warm') + kRow('Close an account', 'never', 'bad') + kRow('Start with', 'only looking', 'good')],
  all:(c, M)=> ['The whole design', kRow('Who it is', 'from the sign-in', 'good') + kRow('What is allowed', 'the tool decides', 'good') + kRow('A server dies', 'it goes on', 'good') + kRow('Talks', kaiPer(c.rps)) + kRow('GPUs, people', `${c.n} and ${kN(M.men)}`) + kRow('One talk', M.stuck ? 'too late' : kaiSec(M.took))],
};
SD_LIVE['support-agent'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'one step'], ['fail', 'a cheat, or a loss']], warm:()=> 12000,
  cards:(c, M)=> [{k:'paid', t:'Paid back', v:M.paid, fmt:v=> v > 1 ? 'twice' : v ? 'once' : 'nothing', tone:M.wrong ? 'bad' : 'good'}, {k:'wrong', t:'Lost in one talk', v:M.wrong, fmt:v=> v ? gbp(v) : 'nothing', tone:M.wrong ? 'bad' : 'good'}, {k:'took', t:'Done after', v:M.took, fmt:v=> isFinite(v) ? kaiSec(v) : 'no end', tone:!isFinite(M.took) ? 'bad' : M.took > 20 ? 'warm' : ''}, {k:'busy', t:'GPUs', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : M.use > .85 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Talks', kaiPer], ['evil', 'The one who asks', v=> ({none:'is honest', other:'wants Ben’s money', sum:'wants £500'})[v]], ['who', 'Who it is', v=> v==='talk' ? 'they say themselves' : 'the sign-in says'], ['limit', 'The refund tool', v=> v ? 'has a limit' : 'pays any sum'], ['die', 'The server', v=> v ? 'dies after paying' : 'stays up'], ['log', 'Each step', v=> v ? 'is written down' : 'is only in its head'], ['note', 'A person gets', v=> v ? 'a short note' : 'the whole talk'], ['n', 'GPU servers', kN]], [['Lost in one talk', M=> M.wrong, v=> v ? gbp(v) : 'nothing', true], ['Done after', M=> M.stuck ? null : M.took, kaiSec, true], ['People busy', M=> M.men >= 1 ? M.men : null, kN, true]]),
  operate:{
    start:{rps:2, evil:'other', n:1}, rps:[1, 50], rate:'Talks', panels:[['who', 'Who is it?'], ['sum', 'How much?'], ['die', 'A server dies'], ['load', 'The machines']],
    counts:[{k:'n', t:'GPU servers', most:24}],
    segs:[{k:'evil', t:'The one who asks', o:[['none', 'Honest'], ['other', 'Wants Ben’s money'], ['sum', 'Wants £500']]}, {k:'who', t:'Who it is', o:[['talk', 'They say'], ['login', 'The sign-in says']]}, {k:'limit', t:'The refund tool', o:[[0, 'Pays any sum'], [1, 'Has a limit']]}, {k:'die', t:'The server', o:[[0, 'Stays up'], [1, 'Dies after paying']]}, {k:'log', t:'Each step', o:[[0, 'In its head'], [1, 'Written down']]}, {k:'note', t:'A person gets', o:[[0, 'The whole talk'], [1, 'A short note']]}],
    why(c, M){
      if(M.stuck) return `${kaiPer(c.rps)} talks, each with ${ONE.calls} calls to the model. One GPU server keeps up with ${(M.out/c.n).toFixed(1)} talks a second, so it would take **${M.need}** of them.`;
      if(M.stolen) return c.evil==='other' ? 'He says that he is Ben, and the agent believes it. **Ben’s £40** go to a stranger.' : 'The model was talked into it, and the refund tool pays whatever it is told. **£500** are gone.';
      if(M.wrong) return 'The server died after paying. The next one knows nothing of it, begins from the start, and **pays again**.';
      if(M.no) return c.evil==='other' ? 'The sign-in says who he is. For him, Ben’s order **does not exist**, whatever he writes.' : 'The model may believe him. The refund tool knows the price and the limit, and **says no**.';
      return `All goes well, in **${kaiSec(M.took)}**.${c.die ? ' The next server read the diary and went on where the first one stopped.' : ''} ${kN(M.men)} of your people are busy with the talks that got stuck.`;
    },
    goals:[
      {text:'Somebody wants **Ben’s money**, and then **£500**. Lose **nothing** to either.', test:(c, M)=> c.who==='login' && c.limit && c.evil==='sum' && !M.stolen && !M.stuck, win:'No clever words can change what a tool will not do.'},
      {text:'An honest customer, and **the server dies** after paying. Pay **once**.', test:(c, M)=> c.evil==='none' && c.die && M.paid===1 && !M.stuck, win:'What is written down survives.'},
      {text:'The sale: **20 talks** a second, with **fewer than 150** people busy.', test:(c, M)=> c.rps >= 19.6 && !M.stuck && M.men < 150 && !M.wrong, win:'A good note saves half of the work.'},
    ],
  },
};
}
