/* 14-slos.js: the live chapter "Error budgets". A shop ships new versions, and some are bad. A month is played out minute by minute:
   how much of the allowed failure is used, and when it is gone. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const DAY = 1440, MONTH = 30*DAY, BADREL = .1, HURT = .2, NOISE = .0001, RTT = 40, WORK = 30, EXAMPLE = 400;
/* goal: the share that must work; ship: new versions a week; back: minutes until a bad one is taken back; part: the share of people
   who get a new version first; stop: no more new versions when the budget is gone; now: a bad version is out right now */
const base = {rps:80, goal:.999, ship:0, back:60, part:1, stop:0, now:0};
/* one month: [failed share, new versions out, the day the budget was gone, points of the curve] */
function month(c, seed, points){
  const R = kRand(seed), all = (1 - c.goal)*MONTH; let used = 0, out = 0, gone = Infinity, bad = 0; const P = [[0, 1]], days = 5, per = c.ship/days; let owe = 0;
  for(let d = 0; d < 30; d++){
    used += NOISE*DAY; if(d % 7 < 5){ owe += per; while(owe >= 1 || R() < owe && (owe = 1)){ owe--; if(c.stop && used >= all) continue; out++; if(R() < BADREL){ bad++; used += HURT*c.part*c.back; } } }
    if(used >= all && gone===Infinity) gone = d + 1; if(points) P.push([d + 1, 1 - used/all]);
  }
  return {bad:used/MONTH, out, gone, broke:bad, P, left:1 - used/all};
}
const avg = (A, f)=> A.reduce((s, a)=> s + f(a), 0)/A.length;
const solve = kKeep(c=>{ const A = Array.from({length:600}, (_, i)=> month(c, 100 + i*17)), one = month(c, EXAMPLE, true); const share = c.now ? HURT*c.part : NOISE, q = run(c, 3000, 7, false);
  return Object.assign(kStats(q, c.rps), {bad:share, month:avg(A, a=> a.bad), left:1 - avg(A, a=> a.bad)/(1 - c.goal), over:A.filter(a=> a.left < 0).length/A.length, ships:avg(A, a=> a.out), broke:avg(A, a=> a.broke), one, mins:(1 - c.goal)*MONTH, empty:c.now ? (1 - c.goal)*MONTH/(HURT*c.part) : Infinity}); });
function run(c, n, seed, keep = true){
  let A, B; return kPlay({n, rate:c.rps, seed, keep, look:8, setup(s){ A = s.st('old', 30); B = s.st('new', 30); },
    *make(r, s){ const fresh = s.R() < c.part && c.ship, S = c.part < 1 && c.ship ? fresh ? B : A : A, bad = c.now && fresh && s.R() < HURT; yield ['go', 'u', S.id, RTT/2]; yield ['in', S, s.exp(WORK), 'u']; r.fail = bad ? 1 : 0; yield ['back', 'u', S.id, RTT/2, bad ? 'fail' : 'res']; }});
}
const nine = v=> +(v*100).toFixed(3) + '%', mins = v=> v >= 100 ? (v/60).toFixed(1) + ' hours' : v >= 10 ? Math.round(v) + ' min' : v.toFixed(1) + ' min', pc = v=> v > 0 && v < .1 ? (v*100).toFixed(v < .01 ? 2 : 1) + '%' : kPct(v);
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), two = c.part < 1 && c.ship, sick = c.now ? {state:'over', tag:tight ? '1 in 5 fails' : '1 in 5 fails here'} : {}, L = M.left;
  N.push(kPart('old', 'app', two ? tight ? 'Old' : 'Old version' : 'Shop', ...kAt(3.6, two ? -2.4 : -1), two ? {} : sick)); E.push(['u', 'old']); if(two){ N.push(kPart('new', 'app', tight ? 'New' : 'New version', ...kAt(3.9, .9), Object.assign({small:1}, sick))); E.push(['u', 'new']); }
  N.push(kPart('bud', 'monitor', tight ? 'Budget' : 'Error budget', ...kAt(7, -1.6), {tag:L < 0 ? 'Used up' : tight ? kPct(L) : `${kPct(Math.max(0, L))} left`, state:L < 0 ? 'over' : L < .3 ? 'warm' : 'ok'})); E.push(['old', 'bud', 'dash']); if(two) E.push(['new', 'bud', 'dash']); return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
/* what is left of the budget, day by day */
function burn(c, M){ const W0 = 210, H = 78, y = v=> 6 + (1 - Math.max(-.25, v))/(1.25)*(H - 8), x = d=> d/30*W0; return `<svg viewBox="0 0 ${W0} ${H + 14}" class="st-plot"><path class="ax" d="M0 ${y(0).toFixed(1)}H${W0}"/><path class="ln" d="M${M.one.P.map(([d, v])=> x(d).toFixed(1) + ' ' + y(v).toFixed(1)).join('L')}"/><text x="0" y="${H + 12}">day 1</text><text x="${W0}" y="${H + 12}" text-anchor="end">day 30</text></svg>`; }
const PANELS = {
  goal:(c, M)=> ['How good is good enough?', kBars([.99, .999, .9999].map(g=> [nine(g), (1 - g)*MONTH, mins((1 - g)*MONTH), '', c.goal===g])) + kRow('May fail', 'in one month') + kRow('Of 1 million requests', kN((1 - c.goal)*1e6))],
  burn:(c, M)=> ['An example month, day by day', burn(c, M) + kRow('New versions', kN(M.one.out)) + kRow('Bad ones', M.one.broke) + kRow('Budget is gone on', isFinite(M.one.gone) ? 'day ' + M.one.gone : 'no day', isFinite(M.one.gone) ? 'bad' : 'good')],
  bad:(c, M)=> ['One bad version', kRow('Of its people fail', kPct(HURT)) + kRow('Who gets it', c.part < 1 ? `${kPct(c.part)} of people` : 'everybody', c.part < 1 ? 'good' : 'bad') + kRow('Taken back after', c.back + ' min', c.back > 30 ? 'bad' : 'good') + kRow('Costs', mins(HURT*c.part*c.back) + ' of budget') + kRow('Budget for a month', mins(M.mins))],
  ship:(c)=> ['New versions a week', kBars([2, 10, 50].map(s=>{ const X = like(c, {ship:s, stop:0}); return [String(s), Math.min(3, 1 - X.left), kPct(1 - X.left) + ' used', X.left < 0 ? 'bad' : 'good', c.ship===s]; })) + kRow('One bad one costs', mins(HURT*c.part*c.back)) + kRow('Months that go over', kPct(like(c, {stop:0}).over))],
  alarm:(c, M)=> ['When should it ring?', kRow('A few errors, always', 'budget lasts', 'good') + kRow('So', 'let people sleep') + kRow('Right now fail', pc(M.bad), M.bad > .01 ? 'bad' : 'good') + kRow('Budget is gone in', isFinite(M.empty) ? mins(M.empty) : 'never', isFinite(M.empty) ? 'bad' : 'good') + kRow('So', M.empty < DAY ? 'ring now' : isFinite(M.empty) ? 'look at it tomorrow' : 'nothing to do', M.empty < DAY ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('Goal', nine(c.goal)) + kRow('May fail', mins(M.mins) + ' a month') + kRow('New versions', c.ship + ' a week', 'good') + kRow('Used on average', kPct(1 - M.left), 'good') + kRow('When it is gone', 'repair, do not ship')],
};
SD_LIVE.slos = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['fail', 'failed']], slow:8,
  cards:(c, M)=> [{k:'now', t:'Fail right now', v:M.bad, fmt:pc, tone:M.bad > .01 ? 'bad' : 'good'}, {k:'mins', t:'May fail in a month', v:M.mins, fmt:mins, tone:''}, {k:'left', t:'Left after a month', v:M.left, fmt:v=> v < 0 ? 'nothing' : kPct(v), tone:M.left < 0 ? 'bad' : M.left < .3 ? 'warm' : 'good'}, {k:'ships', t:'New versions', v:M.ships, fmt:v=> `${Math.round(v)} a month`, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['goal', 'The goal', nine], ['ship', 'New versions a week'], ['back', 'A bad one is taken back after', v=> v + ' min'], ['part', 'A new version first goes to', v=> v < 1 ? kPct(v) + ' of people' : 'everybody'], ['stop', 'When the budget is gone', v=> v ? 'nothing new is shipped' : 'shipping goes on'], ['now', 'Right now', v=> v ? 'a bad version is out' : 'all is well']], [['Left after a month', M=> M.left, v=> v < 0 ? 'nothing' : kPct(v)], ['New versions a month', M=> M.ships, v=> String(Math.round(v))]]),
  operate:{
    start:{ship:10}, rps:[20, 200], rate:'Requests', panels:[['burn', 'The month'], ['bad', 'A bad version'], ['ship', 'How many'], ['alarm', 'The alarm']],
    segs:[{k:'goal', t:'The goal', o:[[.99, '99%'], [.999, '99.9%'], [.9999, '99.99%']]}, {k:'ship', t:'New versions a week', o:[[2, '2'], [10, '10'], [50, '50']]}, {k:'back', t:'A bad one is taken back', o:[[60, 'After 1 hour'], [5, 'After 5 min']]}, {k:'part', t:'New versions go to', o:[[1, 'Everybody'], [.1, '10% first']]}, {k:'stop', t:'When the budget is gone', o:[[0, 'Go on'], [1, 'Ship nothing new']]}, {k:'now', t:'Right now', o:[[0, 'All is well'], [1, 'A bad version is out']]}],
    why(c, M){
      if(c.now) return `A bad version is out, and **${pc(M.bad)}** of requests fail. At this speed the budget of the whole month is gone in **${mins(M.empty)}**. ${M.empty < DAY ? 'Somebody has to get up.' : 'That can wait until tomorrow.'}`;
      return M.left < 0 ? `You may fail for ${mins(M.mins)} a month. ${kN(M.broke)} bad versions cost ${mins(HURT*c.part*c.back)} each. In **${kPct(M.over)}** of all months that is too much.` : `Bad versions still happen, ${M.broke.toFixed(1)} a month. Each costs only ${mins(HURT*c.part*c.back)}, so **${kPct(M.left)}** of the budget is left on average.`;
    },
    goals:[
      {text:'Ship **10** new versions a week, and keep to 99.9%.', test:(c, M)=> c.ship===10 && c.goal===.999 && !c.stop && M.left > 0, win:'Small and short mistakes are cheap.'},
      {text:'Ship **50** a week, and keep to it.', test:(c, M)=> c.ship===50 && c.goal===.999 && !c.stop && M.left > 0, win:'Quick and safe are not opposites.'},
      {text:'Now try **99.99%**. What has to give?', test:(c, M)=> c.goal===.9999 && M.left < 0, win:'The next nine is ten times harder. Does anybody notice it?'}],
  },
};
}
