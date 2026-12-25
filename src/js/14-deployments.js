/* 14-deployments.js: the live chapter "Deployment strategies". Ten servers get a new version, and the new one has a mistake: three in
   ten of its answers are errors. How many people meet it depends on how it is brought in, how soon it is seen and how it goes back. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kKeep, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, WORK = 20, N10 = 10, W = 2, RESTART = 30, SEE = 600, AUTO = 60, SWITCH = 5, FLAG = 1, PART = .05, ERR = .3, STEP = 60;
/* how: 'all' at once, 'roll' two servers at a time, 'blue' a second set and a switch, 'can' first 5% of people; bug: the new version
   has the mistake; auto: numbers are watched and it goes back by itself; at: how far it is: 0 not begun, .4 in the middle, 1 done,
   -1 servers restarting; db: a column is renamed: 'cut' at once, or 'both' names for a while; flag: the new part can be switched off */
const base = {rps:300, how:'all', bug:0, auto:0, at:0, db:'', flag:0};
/* the share of people on the new version while it is looked at */
const share = c=> c.at < 0 ? 0 : c.how==='can' ? c.at ? PART : 0 : c.at, off = c=> c.bug && c.flag==='off';
const seen = c=> c.auto ? AUTO : SEE, back = c=> c.flag ? FLAG : c.how==='blue' ? SWITCH : c.how==='can' ? SWITCH : c.how==='roll' ? N10/2*STEP : RESTART;
/* all answers with an error until the old version is back. A rolling change gets in over five minutes and out over as many */
const harmed = c=>{
  if(!c.bug) return 0; const slow = N10/2*STEP, t = seen(c), top = c.how==='can' ? PART : 1, roll = c.how==='roll', level = roll ? Math.min(1, t/slow) : 1, inn = !roll ? t : t < slow ? t*level/2 : t - slow/2;
  const out = c.flag ? FLAG*level : roll ? slow*level*level/2 : c.how==='all' ? 0 : back(c); return c.rps*ERR*top*(inn + out);
};
const closed = c=> c.how==='all' ? RESTART*(c.bug && !c.flag ? 2 : 1) : 0;
/* renaming a column: the version that knows only the other name fails */
const dbFails = c=> c.db==='cut' ? 1 - share(c) : 0;
const failing = c=> c.at < 0 ? 1 : share(c)*(c.bug && c.flag!=='off' ? ERR : 0) + dbFails(c);
const setsOf = c=> c.how==='blue' || c.how==='can' ? ['old', 'new'] : ['s0', 's1', 's2', 's3', 's4'];
const isNew = (c, i)=> c.how==='can' || c.how==='blue' ? i===1 : (i + 1)/5 <= share(c) + 1e-9;
function run(c, n, seed, keep = true){
  let S = []; const T = setsOf(c); return kPlay({n, rate:c.rps, seed, keep, look:9, setup(s){ S = T.map((t, i)=> s.st(t, T.length===5 ? 2*W : i && c.how==='can' ? W : N10*W)); },
    *make(r, s){
      yield ['go', 'u', 'lb', RTT/2 - 2]; let i; if(T.length===5) i = Math.floor(s.R()*5); else i = s.R() < share(c) ? 1 : 0; const w = isNew(c, i), id = T[i]; r.fresh = w ? 1 : 0; yield ['go', 'lb', id, 2];
      if(c.at < 0){ r.bad = 1; } else { yield ['in', S[i], s.exp(WORK), 'lb']; if(w && c.bug && c.flag!=='off' && s.R() < ERR) r.bad = 1; if(!w && c.db==='cut') r.bad = 1; }
      const k = r.bad ? 'fail' : w ? 'cdc' : 'res'; yield ['back', 'lb', id, 2, k]; yield ['back', 'u', 'lb', RTT/2 - 2, k];
    }});
}
const solve = kKeep(c=> Object.assign(kStats(run(c, 9000, 7, false), c.rps), {bad:failing(c), fresh:share(c), hurt:harmed(c), closed:closed(c), n:c.how==='blue' ? 2*N10 : c.how==='can' ? N10 + 1 : N10}));
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0), kPart('lb', 'lb', tight ? 'LB' : 'Load balancer', 2.7, 0)], E = [['u', 'lb']], T = setsOf(c); if(c.off) return {nodes:N.slice(0, 1), edges:[]};
  if(T.length===2){ const b = c.bug && share(c) && c.flag!=='off'; N.push(kPart('old', 'app', tight ? 'Old' : `Old version ×${N10}`, ...kAt(6, -1.6), {n:5, tag:tight ? '' : kPct(1 - share(c)) + ' of people'}), kPart('new', 'app', tight ? 'New' : `New version ×${c.how==='can' ? 1 : N10}`, ...kAt(6, 2.4), {n:c.how==='can' ? 1 : 5, low:1, state:b ? 'over' : 'ok', tag:tight ? '' : kPct(share(c)) + ' of people'})); }
  else T.forEach((id, i)=>{ const w = isNew(c, i), bad = w && c.bug && c.flag!=='off'; N.push(kPart(id, 'app', (tight ? ['1–2', '3–4', '5–6', '7–8', '9–10'][i] : 'Servers ' + ['1, 2', '3, 4', '5, 6', '7, 8', '9, 10'][i]), ...kAt(7 + (i % 2)*2.8, -3 + i*1.45), Object.assign({small:1, low:i===4 ? 1 : 0, tag:tight ? '' : c.at < 0 ? i===4 ? 'Restarting' : '' : i===4 || i===0 ? w ? 'New' : 'Old' : ''}, c.at < 0 ? {state:'dead'} : bad ? {state:'over'} : w && c.how==='roll' && share(c) < 1 ? {state:'warm'} : {}))); });
  T.forEach(id=> E.push(['lb', id])); if(c.db){ N.push(kPart('db', 'sql', 'Database', ...kAt(T.length===2 ? 9.6 : 11, .2), {small:1, state:c.db==='cut' ? 'over' : 'ok', tag:tight ? '' : c.db==='cut' ? 'Name changed' : 'Both names'})); T.forEach(id=> E.push([id, 'db', 'dash'])); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), sec = v=> !v ? 'never' : v >= 120 ? (v/60).toFixed(v % 60 ? 1 : 0) + ' min' : v + ' s', ways = [['At once', 'all'], ['Two by two', 'roll'], ['A second set', 'blue'], ['5% first', 'can']];
const PANELS = {
  how:(c)=> ['Bringing it in', kRow('Servers', N10) + kRow('Shop is closed', sec(closed(Object.assign({}, c, {bug:0}))), c.how==='all' ? 'bad' : 'good') + kRow('It takes', c.how==='roll' ? sec(N10/2*STEP) : c.how==='all' ? sec(RESTART) : c.how==='blue' ? 'one switch' : 'step by step') + kRow('Old and new together', c.how==='all' || c.how==='blue' ? 'no' : 'yes, for a while') + kRow('Going back takes', sec(back(c)), back(c) > 60 ? 'bad' : 'good')],
  hurt:(c)=> ['Errors until it is gone', kBars(ways.map(([t, h])=>{ const v = harmed(Object.assign({}, c, {how:h, bug:1})); return [t, v, kN(v), v > 10000 ? 'bad' : 'good', c.how===h]; })) + kRow('New version fails', '3 in 10') + kRow('Seen after', c.auto ? sec(AUTO) + ', by itself' : sec(SEE) + ', by people', c.auto ? 'good' : 'bad') + kRow('Going back takes', sec(back(c)), back(c) > 60 ? 'bad' : 'good')],
  watch:(c, M)=> ['Old against new', kBars([['Old version', .001, 'none fail', 'good'], ['New version', c.bug ? ERR : .001, c.bug ? '30% fail' : 'none fail', c.bug ? 'bad' : 'good']]) + kRow('Answers a minute, new', kN(c.rps*share(c)*60)) + kRow('Errors a minute, new', kN(c.rps*share(c)*60*(c.bug ? ERR : 0)), c.bug ? 'bad' : 'good') + kRow('Goes back after', sec(seen(c)), c.auto ? 'good' : 'bad') + kRow('Errors in all', kN(harmed(c)), harmed(c) > 1000 ? 'bad' : 'good')],
  db:(c, M)=> ['“name” becomes “full name”', kRow('Old version writes', '“name”') + kRow('New version writes', '“full name”') + kRow('Database has', c.db==='cut' ? 'only “full name”' : c.db==='both' ? 'both' : 'only “name”', c.db==='cut' ? 'bad' : 'good') + kRow('Old version', c.db==='cut' ? 'fails' : 'works', c.db==='cut' ? 'bad' : 'good') + kRow('Going back', c.db==='cut' ? 'not possible' : 'possible', c.db==='cut' ? 'bad' : 'good') + kRow('Remove “name”', 'a week later')],
  flag:(c)=> ['Switch it off', kBars([['Bring old one back', N10/2*STEP, sec(N10/2*STEP), 'bad', !c.flag], ['Turn the switch', FLAG, sec(FLAG), 'good', !!c.flag]]) + kRow('New part is', c.flag==='off' ? 'off' : 'on', c.flag==='off' ? 'good' : '') + kRow('New version', 'stays in place') + kRow('Requests that fail', kPct(failing(c)), failing(c) > .001 ? 'bad' : 'good')],
  sum:(c)=> ['The whole design', kRow('First', '5% of people') + kRow('Watch', 'old against new') + kRow('Worse?', 'back by itself') + kRow('Database', 'must fit both') + kRow('Risky parts', 'have a switch') + kRow('Errors, at worst', kN(harmed(Object.assign({}, c, {bug:1, how:'can', auto:1, flag:0}))), 'good')],
};
SD_LIVE.deployments = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['cdc', 'answer of the new version'], ['fail', 'an error']], slow:8,
  cards:(c, M)=> [{k:'fresh', t:'On the new version', v:M.fresh, fmt:kPct, tone:''}, {k:'bad', t:'Requests that fail', v:M.bad, fmt:kPct, tone:M.bad > .001 ? 'bad' : 'good'}, {k:'hurt', t:'Errors in all', v:M.hurt, fmt:v=> v < 1 ? 'none' : kN(v), tone:M.hurt > 1000 ? 'bad' : 'good'}, {k:'n', t:'Servers', v:M.n, fmt:v=> String(Math.round(v)), tone:M.n > 12 ? 'warm' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['how', 'It comes in', v=> ({all:'all at once', roll:'two servers at a time', blue:'by a switch to a second set', can:'to 5% of people first'})[v]], ['at', 'So far', v=> v < 0 ? 'servers restart' : v===0 ? 'not begun' : v < 1 ? 'in the middle' : 'done'], ['bug', 'New version', v=> v ? 'has a mistake' : 'works'], ['auto', 'It is watched', v=> v ? 'by the system' : 'by people'], ['db', 'The column', v=> ({'':'has its old name', cut:'was renamed', both:'has both names'})[v]], ['flag', 'A switch', v=> v==='off' ? 'is off' : v ? 'is on' : 'is missing']], [kFail, ['Errors in all', M=> M.hurt, kN, true], ['Servers', M=> M.n, String, true]]),
  operate:{
    start:{how:'roll', bug:1, at:1}, rps:[50, 500], rate:'Requests', panels:[['hurt', 'Who is hurt'], ['watch', 'Old and new'], ['how', 'Way in'], ['db', 'Database']],
    segs:[{k:'how', t:'It comes in', o:[['all', 'All at once'], ['roll', 'Two by two'], ['blue', 'A second set'], ['can', '5% first']]}, {k:'auto', t:'It is watched', o:[[0, 'By people'], [1, 'By the system']]}, {k:'bug', t:'New version', o:[[1, 'Has a mistake'], [0, 'Works']]}, {k:'db', t:'A column', o:[['', 'Stays'], ['cut', 'Is renamed'], ['both', 'Has both names']]}],
    fix(c){ c.at = c.how==='roll' && c.db==='cut' ? .4 : 1; c.flag = 0; return c; },
    why(c, M){
      if(c.db==='cut' && M.bad > .3) return `The column has its new name, but **${kPct(1 - M.fresh)}** of requests still meet the old version. It looks for the old name and fails.`;
      if(!c.bug) return `The new version works. ${c.how==='all' ? `But the shop was closed for ${sec(RESTART)}.` : 'Nobody noticed anything.'}`;
      return `**${kPct(M.fresh)}** of people are on the new version, and three in ten of its answers are errors. It is seen after ${sec(seen(c))} and gone ${sec(back(c))} later. Until then **${kN(M.hurt)}** requests fail.`;
    },
    goals:[
      {text:'The new version is bad. Keep it **under 10,000** failed requests, at 300 a second or more.', test:(c, M)=> c.bug===1 && c.rps >= 300 && M.hurt < 10000, win:'Few people see it, or it does not stay long.'},
      {text:'Now **under 500**.', test:(c, M)=> c.bug===1 && c.rps >= 300 && M.hurt < 500, win:'Few people, and not for long.'},
      {text:'**Rename a column** on the way and let nobody fail because of it.', test:(c, M)=> c.db==='both', win:'First add, then move, then remove.'}],
  },
};
}
