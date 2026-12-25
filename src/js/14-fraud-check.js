/* 14-fraud-check.js: the live design "Fraud check". Every payment waits for a yes or no. Who is caught and who is stopped for nothing is counted
   on 20,000 made-up payments, each with what an honest buyer or a thief would do; the time is played out, question by question. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const LIMIT = 30, ASK = 4, FACTS = 8, CORES = 32, CHECK = 3, RULE = .2;   /* ms the shop waits; ms for one question to the memory; facts asked for; cores at first; ms a core works on one payment, with all the facts and with one rule */
/* facts: what is known of the card is looked up; batch: all in one go; fresh: counts of the last minutes are up to date; model: everything is weighed together (else: one rule each);
   n: cores; cut: how strict (1 lenient to 3 strict); ask: in doubt you are asked for a code; dead: the memory is gone; fall: a simple rule steps in */
const base = {rps:500, facts:0, batch:0, fresh:0, model:0, n:CORES, cut:2, ask:0, dead:0, fall:0};
/* one in a hundred is a thief. Half of them buy something dear far away, a third try stolen cards with small sums, the others behave like you */
const people = kKeep(()=>{ const R = kRand(17), nor = ()=> Math.sqrt(-2*Math.log(1 - R()))*Math.cos(6.2832*R()); return Array.from({length:40000}, ()=>{ const bad = R() < .01, k = R(), P = {bad, sum:Math.exp(3.6 + 1.1*nor()), far:R() < .06, dev:R() < .1, often:Math.floor(R()*R()*4), night:R() < .1}; if(bad){ if(k < .5){ P.sum = Math.exp(6.2 + .8*nor()); P.far = R() < .7; P.dev = R() < .85; P.night = R() < .3; } else if(k < .85){ P.sum = 1 + R()*4; P.often = 6 + Math.floor(R()*20); P.dev = R() < .8; } else { P.dev = R() < .5; P.far = R() < .2; } } return P; }); });
/* the weights are really learned, from half of the payments (logistic regression, a few Newton steps); how strict is set by how many honest buyers are doubted */
const seen = (p, fresh)=> [1, Math.max(0, Math.log(p.sum/40)), Math.max(0, Math.log(8/p.sum)), +p.far, +p.dev, +p.night, fresh ? Math.min(8, p.often) : 0];
const weights = kKeep(({fresh})=>{ const all = people({}).slice(0, 20000), X = all.map(p=> seen(p, fresh)), k = X[0].length; let w = new Array(k).fill(0);
  for(let it = 0; it < 9; it++){ const g = w.map(v=> -.01*v), H = w.map((_, i)=> w.map((__, j)=> i===j ? .01 : 0)); X.forEach((x, a)=>{ let z = 0; for(let i = 0; i < k; i++) z += w[i]*x[i]; const q = 1/(1 + Math.exp(-z)), d = (all[a].bad ? 1 : 0) - q, v = q*(1 - q); for(let i = 0; i < k; i++){ g[i] += d*x[i]; for(let j = 0; j < k; j++) H[i][j] += v*x[i]*x[j]; } });
    for(let i = 0; i < k; i++) for(let j = i + 1; j < k; j++){ const f = H[j][i]/H[i][i]; for(let l = i; l < k; l++) H[j][l] -= f*H[i][l]; g[j] -= f*g[i]; } for(let i = k - 1; i >= 0; i--){ for(let j = i + 1; j < k; j++) g[i] -= H[i][j]*g[j]; g[i] /= H[i][i]; } w = w.map((v, i)=> v + g[i]); }
  const old = all.filter(p=> !p.bad).map(p=> seen(p, fresh).reduce((t, x, i)=> t + x*w[i], 0)).sort((a, b)=> b - a); return {w, at:share=> old[Math.floor(share*old.length)]}; });
const judge = kKeep(({facts, fresh, model, cut, ask})=>{ let thief = 0, got = 0, stop = 0, good = 0, asked = 0; const lim = [0, 900, 500, 200][cut], W = model ? weights({fresh:facts ? fresh : 0}) : null, share = [0, .001, .004, .03][cut], lvl = W && W.at(share), low = W && W.at(share*5);
  people({}).slice(20000).forEach(p=>{ const o = facts && fresh ? p.often : 0; let s; if(model){ const x = seen(facts ? p : {sum:p.sum, night:p.night}, o); s = 0; for(let i = 0; i < x.length; i++) s += x[i]*W.w[i]; s = s > lvl ? 2 : ask && s > low ? 1 : 0; } else s = p.sum > lim || (facts && (p.far && p.dev || o >= 5)) ? 2 : 0; if(p.bad){ thief++; if(s) got++; } else { good++; if(s===2) { if(ask) asked++; else stop++; } else if(s===1) asked++; } });
  return {got:got/thief, stop:stop/good, asked:asked/good}; });
const use = c=> c.rps*(c.facts || c.model ? CHECK : RULE)/1000/c.n;
const thin = c=> Math.max(1, Math.round(c.rps/60));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1, look = c.facts && !(c.dead && c.fall); let S;
  return kPlay({n, rate:c.rps/z, seed, keep, look:60,
    setup(s){ S = s.st('chk', c.n); if(keep && c.fresh){ const g = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'pay', 'str', 120, 'cdc']; yield ['go', 'str', 'mem', 120, 'cdc']; }); s.at(s.t + 420, g); }; g(); } },
    *make(r, s){
      yield ['go', 'u', 'pay', 4]; yield 1; yield ['go', 'pay', 'chk', .5]; const t0 = s.t;
      if(look){ if(c.dead){ yield ['go', 'chk', 'mem', .5, 'fail']; yield 60; } else for(let i = 0; i < (c.batch ? 1 : FACTS); i++){ const w = s.exp(ASK - 1.5) + 1.5; yield ['go', 'chk', 'mem', w/2, 'ask']; yield ['back', 'chk', 'mem', w/2, 'ask']; } }
      yield ['in', S, s.exp(c.facts || c.model ? CHECK : RULE)*(keep ? z : 1), 'pay']; const late = s.t - t0 > LIMIT; if(late) r.late = 1; const no = !late && s.R() < .06;
      yield ['back', 'pay', 'chk', .5, late ? 'wait' : no ? 'fail' : 'res']; yield ['back', 'u', 'pay', 4, late ? 'wait' : no ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{ const u = use(c), J = judge({facts:c.dead ? 0 : c.facts, fresh:c.fresh, model:c.dead && c.fall ? 0 : c.model, cut:c.cut, ask:c.ask}), o = Object.assign({u, busy:u}, J); if(u >= 1) return Object.assign(o, {stuck:true, come:c.rps, out:c.n*1000/(c.facts || c.model ? CHECK : RULE), late:1, bad:1, got:0, stop:0, asked:0}); const R = run(c, 5000, 7, false), q = kStats(R, c.rps), all = R.filter(r=> !r.bg); const late = all.length ? all.filter(r=> r.late).length/all.length : 0; return Object.assign(o, {p50:q.p50 - 10, p99:q.p99 - 10, late, bad:late, got:J.got*(1 - late), stop:J.stop*(1 - late), asked:J.asked*(1 - late)}); });
const pc = v=> v < .1 && v > 0 ? (v*100).toFixed(1) + '%' : kPct(v);
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('pay', 'app', 'Payments', ...kAt(2.7, 0), {n:2, tag:''}), kPart('chk', c.model ? 'guard' : 'worker', tight ? 'Check' : 'Fraud check', ...kAt(5.6, 0), Object.assign({n:c.n > CORES ? 4 : 2}, kLoad(M.u)))); E.push(['u', 'pay'], ['pay', 'chk']);
  if(c.facts){ N.push(kPart('mem', 'cache', tight ? 'Facts' : 'About the card', ...kAt(8.4, 0), c.dead ? {down:1, tag:'Gone', state:'dead'} : {n:2, tag:''})); E.push(['chk', 'mem']); }
  if(c.fresh){ N.push(kPart('str', 'stream', tight ? 'Counts' : 'Counts along', ...kAt(5.5, 2.6), {low:1, tag:''})); E.push(['pay', 'str'], ['str', 'mem']); }
  return {nodes:N, edges:E};
}
const who = (c, M)=> kRow('Thieves caught', pc(M.got), M.got > .7 ? 'good' : M.got > .4 ? 'warm' : 'bad') + kRow('Stopped for nothing', pc(M.stop), M.stop > .02 ? 'bad' : 'good');
const PANELS = {
  rule:(c, M)=> ['One rule', kRow('Sum over', '$' + [0, 900, 500, 200][c.cut]) + kRow('Then', 'no') + who(c, M) + kRow('Takes', kMs(M.p50)) + kRow('The shop waits', LIMIT + ' ms at most')],
  sums:(c, M)=> ['What thieves buy', kBars([['Dear, far away', .5, '5 in 10'], ['Many small', .35, '3 to 4 in 10'], ['Just like you', .15, '1 to 2 in 10']]) + who(c, M)],
  facts:(c, M)=> ['Known about this card', kRow('Usually buys', 'near home') + kRow('Now', 'far away', 'warm') + kRow('This phone', 'never seen', 'warm') + kRow('Facts looked up', FACTS) + kRow('Would catch', pc(judge({facts:1, fresh:0, model:0, cut:2, ask:0}).got), 'good') + kRow('Catches in time', pc(M.got), M.got < .3 ? 'bad' : 'good')],
  time:(c, M)=> ['Thirty milliseconds', kBars([['One by one', FACTS*ASK, FACTS*ASK + ' ms', 'bad', !c.batch], ['In one go', ASK, ASK + ' ms', 'good', !!c.batch], ['The check', CHECK, CHECK + ' ms']]) + kRow('Half take', kMs(M.p50)) + kRow('Too late', pc(M.late), M.late > .01 ? 'bad' : 'good') + kRow('Thieves caught', pc(M.got), M.got > .5 ? 'good' : 'bad')],
  fresh:(c, M)=> ['Forty stolen cards, $1 each', kRow('This phone', '12 in a minute', 'warm') + kRow('Check sees', c.fresh ? '12' : 'last night’s count', c.fresh ? 'good' : 'bad') + kRow('Counted', c.fresh ? 'with each payment' : 'once a night') + who(c, M)],
  model:(c, M)=>{ const a = judge({facts:1, fresh:1, model:0, cut:2, ask:0}), b = judge({facts:1, fresh:1, model:1, cut:2, ask:0}); return ['One rule each, or all together', kBars([['Rules', a.got, pc(a.got) + ' caught', '', !c.model], ['Weighed', b.got, pc(b.got) + ' caught', 'good', !!c.model]]) + kRow('Rules stop for nothing', pc(a.stop), a.stop > b.stop ? 'bad' : '') + kRow('Weighed', pc(b.stop), 'good')]; },
  busy:(c, M)=> ['Friday evening', kRow('Payments', kN(c.rps) + '/s') + kRow('Each needs', CHECK + ' ms of a core') + kRow('So that is', Math.round(c.rps*CHECK/1000) + ' cores of work', M.u >= 1 ? 'bad' : '') + kRow('There are', c.n, M.u >= 1 ? 'bad' : 'good') + kRow('Busy', kPct(M.u), M.u >= 1 ? 'bad' : 'good') + kRow('Too late', M.stuck ? 'nearly all' : pc(M.late), M.stuck ? 'bad' : 'good')],
  dead:(c, M)=> ['The memory is gone', kRow('Waits for facts', c.fall ? 'no' : 'until it is too late', c.fall ? 'good' : 'bad') + kRow('Decides by', c.fall ? 'the sum alone' : 'nothing', c.fall ? 'warm' : 'bad') + kRow('Too late', pc(M.late), M.late > .01 ? 'bad' : 'good') + kRow('Thieves caught', pc(M.got), 'warm') + kRow('Buyers can pay', 'yes', 'good')],
  ask:(c, M)=> ['In doubt, ask', kRow('Sure it is you', 'go on') + kRow('Not sure', c.ask ? '“type the code, please”' : 'stopped', c.ask ? 'good' : 'bad') + kRow('Honest and asked', pc(M.asked), M.asked > .06 ? 'warm' : '') + kRow('Honest and stopped', pc(M.stop), M.stop > .02 ? 'bad' : 'good') + kRow('Thieves caught', pc(M.got), 'good')],
  cut:(c, M)=> ['How strict?', kBars([[1, 'Lenient'], [2, 'Middle'], [3, 'Strict']].map(([k, t])=>{ const J = judge({facts:1, fresh:1, model:1, cut:k, ask:0}); return [t, J.got, `${pc(J.got)}, ${pc(J.stop)} wrong`, J.stop > .05 ? 'bad' : '', c.cut===k]; })) + kRow('Of 10,000 honest', kN(judge({facts:1, fresh:1, model:1, cut:c.cut, ask:0}).stop*10000) + ' doubted')],
  sum:(c, M)=> ['The whole design', kRow('Payments', kN(c.rps) + '/s') + kRow('Slowest 1%', kMs(M.p99), M.p99 < LIMIT ? 'good' : 'bad') + kRow('Thieves caught', pc(M.got), 'good') + kRow('Asked for a code', pc(M.asked)) + kRow('Stopped for nothing', pc(M.stop) , 'good') + kRow('Check busy', kPct(M.u), 'good')],
};
SD_LIVE['fraud-check'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:7, thin, legend:[['ask', 'what is known?'], ['fail', 'no'], ['wait', 'too late, unchecked'], ['cdc', 'counted along']], warm:()=> 400,
  cards:(c, M)=> [{k:'rps', t:'Payments', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'tail', t:'Slowest 1%', v:M.stuck ? NaN : M.p99, fmt:v=> isNaN(v) ? 'no answer' : kMs(v), tone:M.stuck || M.p99 > LIMIT ? 'bad' : 'good'}, {k:'got', t:'Thieves caught', v:M.got, fmt:pc, tone:M.got > .7 ? 'good' : M.got > .4 ? 'warm' : 'bad'}, {k:'stop', t:'Stopped for nothing', v:M.stop, fmt:pc, tone:M.stop > .02 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Payments', v=> kN(v) + '/s'], ['facts', 'About the card', v=> v ? FACTS + ' facts' : 'nothing'], ['batch', 'Facts asked', v=> v ? 'in one go' : 'one by one'], ['fresh', 'Counted', v=> v ? 'with each payment' : 'once a night'], ['model', 'The facts are', v=> v ? 'weighed together' : 'one rule each'], ['n', 'Cores', kN], ['ask', 'In doubt', v=> v ? 'ask for a code' : 'stop'], ['cut', 'How strict', v=> ['', 'lenient', 'middle', 'strict'][v]], ['dead', 'The memory', v=> v ? 'is gone' : 'works'], ['fall', 'Without facts', v=> v ? 'the sum decides' : 'wait']], [['Thieves caught', M=> M.got, pc, false], ['Stopped for nothing', M=> M.stop, pc, true], ['Slowest 1%', M=> M.stuck ? null : M.p99, kMs, true], ['Too late', M=> M.late, pc, true], ['Check busy', M=> M.u, kPct, true]]),
  operate:{
    start:{rps:500}, rps:[100, 20000], rate:'Payments', panels:[['time', 'The time'], ['model', 'The facts'], ['cut', 'How strict'], ['busy', 'The cores']],
    segs:[{k:'n', t:'Cores', o:[[32, '32'], [64, '64'], [96, '96']]}, {k:'facts', t:'About the card', o:[[0, 'Nothing'], [1, 'Look it up']]}, {k:'batch', t:'Facts asked', when:S=> !!S.facts, o:[[0, 'One by one'], [1, 'In one go']]}, {k:'fresh', t:'Counted', when:S=> !!S.facts, o:[[0, 'Once a night'], [1, 'Each payment']]}, {k:'model', t:'The facts are', o:[[0, 'One rule each'], [1, 'Weighed']]}, {k:'cut', t:'How strict', o:[[1, 'Lenient'], [2, 'Middle'], [3, 'Strict']]}, {k:'ask', t:'In doubt', o:[[0, 'Stop'], [1, 'Ask for a code']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} payments need **${Math.round(c.rps*CHECK/1000)} cores**, and there are ${c.n}. Hardly any answer comes in time, so everything goes through unchecked.`;
      if(M.late > .05) return `The shop waits ${LIMIT} ms. **${pc(M.late)}** of the answers come later, and those payments go through unchecked. ${c.batch ? '' : `${FACTS} questions one after the other take too long.`}`;
      if(!c.facts) return `The check sees only the sum. It catches **${pc(M.got)}** of the thieves and stops ${pc(M.stop)} of the honest buyers.`;
      if(M.stop > .02) return `**${pc(M.stop)} of honest buyers** stand at the till and hear no. That is many more people than there are thieves.`;
      return `**${pc(M.got)}** of the thieves are caught, ${pc(M.stop)} of the honest are stopped, and the slowest 1% of answers take ${kMs(M.p99)}.`;
    },
    goals:[
      {text:'Catch at least **60%** of the thieves, in time.', test:(c, M)=> !M.stuck && M.late < .01 && M.got >= .6, win:'Look up what is known, and ask for all of it in one go.'},
      {text:'Do it with **20,000 payments** a second.', test:(c, M)=> c.rps >= 19600 && !M.stuck && M.late < .01 && M.got >= .6, win:'Three milliseconds each: sixty cores of work, and some to spare.'},
      {text:'Catch **80%**, and stop fewer than 1 in 200 honest buyers.', test:(c, M)=> c.rps >= 19600 && !M.stuck && M.late < .01 && M.got >= .8 && M.stop < .005, win:'Weigh everything, and when in doubt ask instead of saying no.'},
    ],
  },
};
}
