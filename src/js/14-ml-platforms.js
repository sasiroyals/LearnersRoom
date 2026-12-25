/* 14-ml-platforms.js: the live chapter "ML platforms". Is this payment a fraud? A small model decides in a few milliseconds, if somebody has done the sums
   before. Times and counts come from aiMl. */
import { SD_LIVE } from './13s-story.js';
import { kaiStops } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_ML, aiMl } from './13u-live-safe.js';
{
const FRAUD = .001, OLD = .45, SEES = .8, SKEW = .3;   /* one payment in a thousand is a fraud; of those, how many are caught with last night's sums, with fresh ones, and by a model that gets wrong numbers (assumed) */
/* rps payments a second; src: the sums come from the database ('db'), from last night ('nightly') or as payments happen ('stream'); v2: the new model is 'none', 'all', 'shadow' or 'some'; skew: it was taught in pounds and gets pence */
const base = {rps:400, src:'db', v2:'none', skew:0};
const solve = kKeep(c=>{
  const roll = c.v2==='all' ? 'all' : c.v2==='some' ? 'canary' : 'shadow', A = aiMl(c.src, roll, c.v2==='shadow' || c.v2==='some' ? 'dist' : 'labels', c.rps), use = A.dbLoad/AI_ML.dbCap, share = c.v2==='all' ? 1 : c.v2==='some' ? .05 : 0;
  const one = c.src==='nightly' ? OLD : SEES, caught = one*(1 - share) + share*(c.skew ? SKEW : c.src==='nightly' ? OLD : .88), wrong = c.skew ? A.bad*(c.v2==='none' ? 0 : 1) : 0;
  const o = {A, use, busy:use, caught, share, wrong, seen:c.v2!=='none' && c.skew ? A.catchH : 0, time:A.p99/(1 - Math.min(.9, use*use*.5)), missed:c.rps*86400*FRAUD*(1 - caught), bad:0};
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:AI_ML.dbCap/AI_ML.agg, time:Infinity}) : o;
});
const thin = c=> Math.max(1, Math.round(c.rps/(c.src==='db' ? 100 : 200)));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, src = c.src==='db' ? 'db' : 'fs', fetch = c.src==='db' ? AI_ML.dbq : AI_ML.store; let end = 0;
  const q = kaiStops({n, rate:c.rps/z, seed, keep, look:12, front:['u', 'app'], seats:{db:M.stuck ? Math.max(3, Math.round(AI_ML.dbCap/AI_ML.agg/z*AI_ML.dbq/1000)) : 1e6}, stops:(s, r)=>{ const two = s.R() < M.share; r.end = c.skew && two ? 'fail' : 'res'; return [[src, fetch/1000, 0], ...(c.v2==='shadow' ? [[['m1', AI_ML.model/1000, 0], ['m2', AI_ML.model/1000, 0]]] : [[two ? 'm2' : 'm1', AI_ML.model/1000, 0]])]; }});
  /* every payment is an event as well, and the sums are kept up to date from those */
  if(keep && c.src==='stream') q.slice().forEach(r=>{ if(r.bg || !isFinite(r.t3)) return; const t = r.t0, L = [['u', 'ev'], ['ev', 'sum'], ['sum', 'fs']].map(([a, b], i)=> [0, a, b, t + i*13, t + i*13 + 13, 'cdc', false]); end = t + 40; q.push({t0:t, t3:end, show:end, bg:1, leg:L}); });
  return q.sort((a, b)=> a.t0 - b.t0);
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'Card payments', ...kAt(0, 0))], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), v2 = c.v2!=='none';
  N.push(kPart('app', 'app', tight ? 'Checks' : 'Fraud check', ...kAt(3.1, 0), {tag:M.stuck ? 'too late' : ''}), kPart('m1', 'gpu', v2 ? 'Model 1' : 'The model', ...kAt(6.9, 0), {small:1, tag:c.v2==='all' ? 'retired' : v2 ? 'decides' : ''})); E.push(['u', 'app'], ['app', 'm1']);
  if(c.src==='db'){ N.push(kPart('db', 'sql', 'Database', ...kAt(3.7, -2.7), kLoad(M.use))); E.push(['app', 'db']); }
  else { N.push(kPart('fs', 'cache', tight ? 'Sums' : 'Ready sums', ...kAt(4.2, -2.7), {tag:c.src==='nightly' ? 'from last night' : 'seconds old', state:c.src==='nightly' ? 'warm' : 'ok'})); E.push(['app', 'fs']); }
  if(c.src==='stream'){ N.push(kPart('ev', 'queue', 'Events', ...kAt(-.5, -2.7), {small:1}), kPart('sum', 'stream', tight ? 'Adds' : 'Adds up', ...kAt(1.8, -2.7), {small:1})); E.push(['u', 'ev'], ['ev', 'sum'], ['sum', 'fs']); }
  if(v2){ N.push(kPart('m2', 'gpu', 'Model 2', ...kAt(6.9, 2.5), {small:1, low:1, tag:c.v2==='shadow' ? 'only watches' : c.v2==='all' ? 'decides all' : 'decides 5%', state:c.skew ? c.v2==='shadow' ? 'warm' : 'over' : 'ok'})); E.push(['app', 'm2']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), long = h=> h >= 24 ? Math.round(h/24) + ' days' : h + (h===1 ? ' hour' : ' hours'), big = v=> v >= 1e9 ? (v/1e9).toFixed(1) + ' billion' : v >= 1e6 ? Math.round(v/1e6) + ' million' : kN(v);
const PANELS = {
  sums:(c, M)=> ['What the model wants to know', kRow('This payment', '£80 in Leeds') + kRow('In the last hour', '3 payments, £120') + kRow('In the last month', '£900') + kRow('And', '27 numbers more') + kRow('It decides in', AI_ML.model + ' ms', 'good') + kRow('To add up the rest', AI_ML.dbq + ' ms', 'warm') + kRow('It may take', AI_ML.budget + ' ms')],
  load:(c, M)=> ['Added up each time', kRow('Payments', kN(c.rps) + '/s') + kRow('Sums for each', String(AI_ML.agg)) + kBars([['Asked for', M.A.dbLoad, kN(M.A.dbLoad) + '/s', M.use >= 1 ? 'bad' : ''], ['It can do', AI_ML.dbCap, kN(AI_ML.dbCap) + '/s', 'good']]) + kRow('An answer', M.stuck ? 'comes too late' : 'in ' + kMs(M.time), M.stuck ? 'bad' : 'good') + kRow('A payment', M.stuck ? 'goes through unseen' : 'is checked', M.stuck ? 'bad' : 'good')],
  night:(c, M)=> ['Sums from last night', kRow('To look them up', AI_ML.store + ' ms', 'good') + kRow('Stolen today', 'at 2 o’clock') + kRow('Used since then', '40 times', 'bad') + kRow('The sum says', c.src==='nightly' ? '“a quiet card”' : '“40 in an hour”', c.src==='nightly' ? 'bad' : 'good') + kRow('Frauds caught', kPct(M.caught), M.caught < .6 ? 'bad' : 'good')],
  live:(c, M)=> ['Added up as it happens', kBars([['Each time anew', 40, '40 ms', 'bad', c.src==='db'], ['Ready made', 3, '3 ms', 'good', c.src==='stream']]) + kRow('One payment is', 'added once') + kRow('And read', 'as often as you like') + kRow('How old?', 'some seconds', 'good') + kRow('Frauds caught', kPct(M.caught), 'good') + kRow('All in all', kMs(M.time), 'good')],
  skew:(c, M)=> ['The same number?', kRow('When it was taught', '412 pounds') + kRow('Now it gets', c.skew ? '41,200 pence' : '412 pounds', c.skew ? 'bad' : 'good') + kRow('So it thinks', c.skew ? 'everybody is rich' : 'what it learned', c.skew ? 'bad' : 'good') + kRow('Its old tests', 'all fine', 'warm') + kRow('Errors', 'none', 'warm') + kRow('Frauds caught', kPct(M.caught), M.caught < .6 ? 'bad' : 'good')],
  late:(c, M)=> ['When do you find out?', kRow('Somebody sees a', 'strange payment') + kRow('Calls the bank', 'after weeks') + kRow('You know it', 'after 30 days', 'bad') + kRow('Until then, decided', '') + kRow('by the wrong model', big(AI_ML.labels*86400*c.rps), 'bad') + kRow('Waiting for it', 'is no plan', 'warm')],
  shadow:(c, M)=> ['It only watches', kRow('Both get', 'the same payment') + kRow('Model 1', 'decides', 'good') + kRow('Model 2', 'is written down') + kBars([['Model 1', SEES, kN(c.rps*3600*FRAUD*SEES), 'good'], ['Model 2', c.skew ? SKEW : .88, kN(c.rps*3600*FRAUD*(c.skew ? SKEW : .88)), c.skew ? 'bad' : 'good']]) + kRow('Shown', 'said no in an hour') + kRow('Decided wrongly', M.wrong ? big(M.wrong) : 'none', M.wrong ? 'bad' : 'good')],
  one:(c, M)=> ['One recipe for both', kRow('“Spent in an hour”', 'written once', 'good') + kRow('For teaching', 'the same recipe') + kRow('For deciding', 'the same recipe') + kRow('Pounds or pence?', 'cannot differ', 'good') + kRow('Model 2 gets', '5% first') + kRow('Frauds caught', kPct(M.caught), 'good')],
  need:()=> ['Do you need all this?', kRow('One model, once a day', 'a table is enough', 'good') + kRow('Must be fresh?', 'then as it happens') + kRow('Five teams, ten models', 'one place for sums', 'good') + kRow('It costs', 'people to look after it', 'warm') + kRow('Start with', 'the shadow, always', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Payments', kN(c.rps) + '/s') + kRow('Checked in', kMs(M.time), 'good') + kRow('Sums', 'some seconds old', 'good') + kRow('Frauds caught', kPct(M.caught), 'good') + kRow('A new model', 'watches first', 'good') + kRow('Wrong ones seen', 'in an hour', 'good')],
};
SD_LIVE['ml-platforms'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:20, thin, legend:[['up', 'asks a part'], ['cdc', 'an event']], warm:()=> 300,
  cards:(c, M)=> [{k:'time', t:'Checked in', v:M.time, fmt:v=> isFinite(v) ? kMs(v) : 'too late', tone:!isFinite(M.time) || M.time > 100 ? 'bad' : 'good'}, {k:'caught', t:'Frauds caught', v:M.stuck ? 0 : M.caught, fmt:v=> v ? kPct(v) : 'none', tone:M.stuck || M.caught < .6 ? 'bad' : M.caught < .75 ? 'warm' : 'good'}, {k:'busy', t:'Database', v:M.use, fmt:v=> v ? kPct(v) + ' busy' : 'is not asked', tone:M.use >= 1 ? 'bad' : 'good'}, {k:'wrong', t:'Wrongly decided', v:M.wrong, fmt:v=> v ? big(v) : 'none', tone:M.wrong ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Payments', v=> kN(v) + '/s'], ['src', 'The sums', v=> ({db:'are added up each time', nightly:'are from last night', stream:'are kept up to date'})[v]], ['v2', 'Model 2', v=> ({none:'is not there', all:'decides everything', shadow:'only watches', some:'decides 5 in 100'})[v]], ['skew', 'It gets', v=> v ? 'pence for pounds' : 'what it was taught with']], [['Checked in', M=> M.stuck ? null : M.time, kMs, true], ['Frauds caught', M=> M.stuck ? 0 : M.caught, kPct, false], ['Wrongly decided', M=> M.wrong, v=> v ? big(v) : 'none', true]]),
  operate:{
    start:{rps:1000}, rps:[100, 5000], rate:'Payments', panels:[['load', 'The database'], ['live', 'The sums'], ['skew', 'The new model'], ['late', 'The proof']],
    segs:[{k:'src', t:'The sums', o:[['db', 'Added up each time'], ['nightly', 'From last night'], ['stream', 'Kept up to date']]}, {k:'v2', t:'Model 2', o:[['none', 'Not there'], ['shadow', 'Only watches'], ['some', 'Decides 5%'], ['all', 'Decides all']]}, {k:'skew', t:'It gets', when:S=> S.v2!=='none', o:[[0, 'The right numbers'], [1, 'Pence for pounds']]}],
    why(c, M){
      if(M.stuck) return `Each payment needs ${AI_ML.agg} sums, so the database is asked **${kN(M.A.dbLoad)} times a second**. It can do ${kN(AI_ML.dbCap)}. The answers come too late to stop anything.`;
      if(M.wrong) return `Model 2 gets pence and thinks they are pounds. ${c.v2==='all' ? 'It decides everything, and the proof comes after 30 days' : 'It decides 5 in 100, and its marks look odd after an hour'}. By then **${big(M.wrong)}** payments were decided wrongly.`;
      if(c.skew) return `Model 2 is wrong, but it **only watches**. After an hour its scores look odd beside those of model 1, and no payment was touched.`;
      if(c.src==='nightly') return `The check is quick. But the sums are from last night, so a card that was stolen today **looks quiet**. Only ${kPct(M.caught)} of the frauds are caught.`;
      return `The check takes **${kMs(M.time)}**, with ${c.src==='db' ? `the database ${kPct(M.use)} busy` : 'sums that are seconds old'}. ${kPct(M.caught)} of the frauds are caught.`;
    },
    goals:[
      {text:'Check **2,000 payments** a second, and catch at least **3 in 4** frauds.', test:(c, M)=> c.rps >= 1960 && !M.stuck && M.caught >= .75, win:'Add it up once, when it happens, and read it as often as you like.'},
      {text:'Model 2 gets **the wrong numbers**. Find out **without harm**.', test:(c, M)=> c.skew && c.v2==='shadow' && !M.stuck && !M.wrong && M.caught >= .75, win:'It may say what it likes, as long as nobody acts on it.'},
      {text:'Repair it, and let **model 2 decide**.', test:(c, M)=> !c.skew && c.v2==='all' && !M.stuck && M.caught >= .85, win:'Now it has earned it.'},
    ],
  },
};
}
