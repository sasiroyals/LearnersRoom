/* 14-event-sourcing.js: the live chapter "Event sourcing". A bank account is first one number, then the list of everything that
   happened to it. Adding that list up is the work, and a snapshot saves most of it. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kBusyCard, kBusyOut, kDiff, kDots, kKeep, kLoad, kMs, kN, kP99, kPart, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, CORES = 8, ROW = 2, EACH = .02, ACCOUNTS = 100000, BYTES = 200, CHANGES = .5;
/* log: every change is kept, else only the balance; len: changes on one account; snap: a snapshot after so many changes (0: none);
   view: a list of what was spent where, built from the changes; wrong: a wrong booking is put right */
const base = {rps:100, log:0, len:100, snap:0, view:0, wrong:0};
/* how many changes are added up for one balance: all, or on average half of what came after the last snapshot */
const adds = c=> !c.log ? 0 : c.snap ? Math.min(c.len, (c.snap - 1)/2) : c.len, work = c=> ROW + adds(c)*EACH;
function run(c, n, seed, keep = true){
  let D; return kPlay({n, rate:c.rps, seed, keep, look:10, setup(s){ D = s.st('db', CORES); },
    *make(r, s){
      const w = r.w = s.R() < CHANGES, k = !c.log ? 0 : c.snap ? Math.floor(s.R()*Math.min(c.snap, c.len)) : c.len; yield ['go', 'u', 'api', RTT/2];
      if(c.log && c.snap){ yield ['go', 'api', 'snap', 1, 'ask']; yield ['back', 'api', 'snap', 1, 'res']; }
      yield ['go', 'api', 'db', 1, w ? 'up' : 'req']; yield ['in', D, ROW + k*EACH, 'api', w ? 'up' : 'req']; yield ['back', 'api', 'db', 1, 'res'];
      if(w && c.view) s.side(function*(){ yield ['go', 'db', 'view', 2, 'cdc']; });
      yield ['back', 'u', 'api', RTT/2, 'res'];
    }});
}
const solve = kKeep(c=>{ const busy = c.rps*work(c)/1000/CORES, X = {busy, adds:adds(c), day:c.log ? c.rps*CHANGES*86400*BYTES : 0, work:work(c)}; return busy >= 1 ? Object.assign(X, {stuck:true, out:CORES*1000/work(c), bad:0}) : Object.assign(kStats(run(c, 12000, 7, false), c.rps), X); });
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'People' : 'Customers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), L = kLoad(M.busy);
  N.push(kPart('api', 'app', 'Bank', 3, 0), kPart('db', 'sql', c.log ? 'All changes' : 'Balances', ...(c.view || c.snap ? kAt(6, -.4) : [6.4, 0]), tight && M.busy < 1 ? {} : L)); E.push(['u', 'api'], ['api', 'db']);
  if(c.log && c.snap){ N.push(kPart('snap', 'blob', 'Snapshots', ...kAt(4.4, 3.4), {small:1, low:1, tag:tight ? '' : `Every ${c.snap} changes`})); E.push(['api', 'snap'], ['db', 'snap', 'dash']); }
  if(c.view){ N.push(kPart('view', 'cache', tight ? 'Spent' : 'Spent on what?', ...kAt(8.6, .4), {small:1})); E.push(['db', 'view', 'dash']); }
  return {nodes:N, edges:E};
}
/* one account, a few changes: the panels add them up */
const LIST = [['Mon', 'Opened', 100], ['Tue', 'Coffee', -4], ['Wed', 'Wages', 60], ['Thu', 'Shoes', -80], ['Fri', 'Coffee', -6]], FIX = [['Sat', 'Shoes, put right', 8]], cash = v=> (v < 0 ? '−' : '+') + '$' + Math.abs(v), sum = a=> a.reduce((s, x)=> s + x[2], 0), list = c=> c.wrong ? LIST.concat(FIX) : LIST;
const like = (c, o)=> solve(Object.assign({}, c, o)), gb = v=> v >= 1e12 ? (v/1e12).toFixed(1) + ' TB' : v >= 1e9 ? (v/1e9).toFixed(v < 1e10 ? 1 : 0) + ' GB' : kN(v/1e6) + ' MB';
const PANELS = {
  bal:()=> ['Ada’s account', kRow('Balance', '$' + sum(LIST)) + kRow('Why $' + sum(LIST) + '?', 'nobody knows', 'bad') + kRow('And on Wednesday?', 'nobody knows', 'bad') + kRow('Was it always right?', 'nobody knows', 'bad') + kRow('The old number', 'is written over', 'bad')],
  list:(c)=> ['Ada’s account', list(c).map(([d, t, v])=> kRow(`${d} · ${t}`, cash(v), v < 0 ? '' : 'good')).join('') + kRow('Added up', '$' + sum(list(c)), 'good')],
  adds:(c, M)=> ['One balance', kBars([['Read it all', {snap:0}], ['Snapshot, 1,000', {snap:1000}], ['Snapshot, 100', {snap:100}]].map(([t, o])=>{ const v = work(Object.assign({}, c, o)); return [t, v, kMs(v), v > 50 ? 'bad' : 'good', c.snap===o.snap]; })) + kRow('Changes on it', kN(c.len)) + kRow('Added up now', c.snap ? `${kN(M.adds)} on average` : kN(M.adds), M.adds > 1000 ? 'bad' : 'good') + kRow('One change', '0.02 ms') + kRow('Balances a second', kN(CORES*1000/M.work))],
  past:(c)=> ['Any day you like', LIST.map(([d], i)=> kRow(`At the end of ${d}`, '$' + sum(LIST.slice(0, i + 1)), i===2 ? 'good' : '')).join('') + kRow('How?', 'stop adding there')],
  view:(c)=>{ const all = ACCOUNTS*c.len, s = all*EACH/1000/CORES; return ['A question nobody had', kRow('Coffee', '$' + -sum(LIST.filter(x=> x[1]==='Coffee'))) + kRow('Shoes', '$' + -sum(LIST.filter(x=> x[1]==='Shoes'))) + kRow('Accounts', kN(ACCOUNTS)) + kRow('Changes to read', all >= 1e9 ? (all/1e9).toFixed(0) + ' billion' : kN(all)) + kRow('Reading them all', s >= 3600 ? (s/3600).toFixed(1) + ' hours' : s >= 60 ? Math.round(s/60) + ' min' : Math.round(s) + ' s') + kRow('Works for', 'the past, too', 'good')]; },
  cost:(c, M)=> ['It only grows', kRow('Changes a day', kN(c.rps*CHANGES*86400)) + kRow('One change', BYTES + ' bytes') + kRow('In a day', gb(M.day)) + kRow('In a year', gb(M.day*365), 'warm') + kRow('Names', 'kept elsewhere', 'warm') + kRow('Old changes', 'read for ever', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('Kept', 'every change') + kRow('Never', 'changed or deleted') + kRow('Balance', 'snapshot + the rest') + kRow('New questions', 'read it all again') + kRow('Added up', kN(M.adds) + ' on average', 'good')],
};
SD_LIVE['event-sourcing'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'a change'], ['ask', 'the snapshot'], ['cdc', 'a copy']], slow:8,
  cards:(c, M)=> [{k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, kBusyCard(M.busy, 'Database busy'), {k:'adds', t:'Changes added up', v:M.adds, fmt:kN, tone:M.adds > 1000 ? 'bad' : ''}, {k:'why', t:'You can explain it', v:c.log, fmt:v=> v > .5 ? 'yes' : 'no', tone:c.log ? 'good' : 'bad'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['log', 'Kept is', v=> v ? 'every change' : 'only the balance'], [c=> c.log ? c.len : null, 'Changes on an account', kN], [c=> c.log ? c.snap : null, 'A snapshot', v=> v ? `every ${kN(v)} changes` : 'never'], ['view', 'What was it spent on?', v=> v ? 'a list knows' : 'nobody knows'], ['wrong', 'The wrong booking', v=> v ? 'has a second one against it' : 'stands']], [['Changes added up', M=> M.adds, kN, true], ['Database busy', kBusyOut[1], kBusyOut[2], true], kP99]),
  operate:{
    start:{log:1, len:10000}, rps:[20, 1000], rate:'Requests', panels:[['adds', 'One balance'], ['list', 'The list'], ['past', 'The past'], ['cost', 'The price']],
    segs:[{k:'log', t:'The bank keeps', o:[[0, 'The balance'], [1, 'Every change']]}, {k:'len', t:'Changes on an account', when:S=> S.log, o:[[100, '100'], [1000, '1,000'], [10000, '10,000']]}, {k:'snap', t:'A snapshot', when:S=> S.log, o:[[0, 'Never'], [1000, 'Every 1,000'], [100, 'Every 100']]}],
    fix(c){ if(!c.log){ c.snap = 0; c.view = 0; } return c; },
    why(c, M){
      if(!c.log) return `One row is read or written over, and the database is **${kN(M.busy*100)}%** busy. But if somebody asks **why** the balance is what it is, there is no answer.`;
      if(M.stuck) return `Every balance adds up **${kN(M.adds)}** changes. That takes ${kMs(M.work)}, so the database can do ${kN(M.out)} a second, and ${kN(c.rps)} are wanted.`;
      return `${c.snap ? `The balance starts at the last snapshot and adds up **${kN(M.adds)}** changes on average.` : `Every balance adds up all **${kN(M.adds)}** changes.`} The database works ${kMs(M.work)} for it.`;
    },
    goals:[
      {text:'Get the bank **working** and still keep every change of the 10,000.', test:(c, M)=> c.log===1 && c.len===10000 && !M.stuck && c.rps >= 100, win:'You start from the last snapshot, not from the first day.'},
      {text:'Serve **900** a second.', test:(c, M)=> c.log===1 && c.len===10000 && !M.stuck && c.rps >= 900 && M.busy < .9, win:'The closer the snapshot, the less is left to add up.'},
      {text:'Look at an account with **100** changes. Does it need snapshots? Work without them.', test:(c, M)=> c.log===1 && c.len===100 && !c.snap && !M.stuck, win:'Short lists add up in no time. Begin without snapshots.'}],
  },
};
}
