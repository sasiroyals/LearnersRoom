/* 14-regions-zones.js: the live chapter "Regions and availability zones". The same shop in one building, in two, in three. A zone goes
   dark, and the question is always whether the others can carry its part. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kKeep, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats, kWater } from './13u-live-kit.js';
{
const RTT = 40, WORK = 40, W = 4, ONE = 100, DBW = 32, DBMS = 5, NEAR = .5, FAR = 1.5, ASKS = 10, PRICE = 70, KB = 20, GB = .01*2, MONTH = 30*86400, TAKEOVER = 30;
/* z: zones; n: servers in each; dead: zone A goes dark; copy: a second database in zone B, ready to take over; up: it has taken over;
   chat: a page asks ten small questions; home: they are asked in the same zone (a copy of the data there) */
const base = {rps:300, z:1, n:6, dead:0, copy:0, up:0, chat:0, home:0};
const live = c=> c.z - (c.dead ? 1 : 0), cap = c=> live(c)*c.n*ONE;
/* the database that writes is in zone A, or in B once B has taken over */
const dbZone = c=> !c.dead ? 0 : c.copy && c.up && c.z > 1 ? 1 : -1;
/* one trip to the database, there and back */
const trip = (a, b)=> a===b ? NEAR : FAR, asks = c=> c.chat ? ASKS : 1;
const cross = c=>{ if(c.z < 2 || c.home) return 0; const l = live(c); return (l - 1)/l; };
function run(c, n, seed, keep = true){
  const L = []; for(let i = c.dead ? 1 : 0; i < c.z; i++) L.push(i); const at = dbZone(c); let S = [], D;
  return kPlay({n, rate:c.rps, seed, keep, look:9, setup(s){ S = L.map(i=> s.st('z' + i, c.n*W)); D = s.st('db', DBW); },
    *make(r, s){
      const k = Math.floor(s.R()*L.length), id = 'z' + L[k]; if(!L.length){ yield ['go', 'u', 'z0', RTT/2]; r.bad = 1; yield ['back', 'u', 'z0', RTT/2, 'fail']; return; }
      yield ['go', 'u', id, RTT/2]; yield ['in', S[k], s.exp(WORK), 'u']; if(at < 0){ r.bad = 1; yield ['back', 'u', id, RTT/2, 'fail']; return; }
      const db = c.home ? 'd' + L[k] : 'd' + at, t = c.home ? NEAR : trip(L[k], at); yield ['go', id, db, t/2, 'up', 40]; yield asks(c)*DBMS + (asks(c) - 1)*t; yield ['back', id, db, t/2, 'res', 40]; yield ['back', 'u', id, RTT/2, 'res'];
    }});
}
/* what crosses from one zone to another is paid for by the gigabyte, on both sides */
const moved = c=> c.rps*asks(c)*KB*cross(c)*MONTH/1e6;
const solve = kKeep(c=>{
  const k = cap(c), X = {busy:k ? c.rps/k : Infinity, left:live(c), servers:c.z*c.n, gb:moved(c), price:c.z*c.n*PRICE + moved(c)*GB}, down = !k || dbZone(c) < 0; if(down) return Object.assign(X, {p50:NaN, p99:NaN, avg:NaN, bad:1, out:0});
  return X.busy >= 1 ? Object.assign(X, {stuck:true, out:k, bad:0}) : Object.assign(kStats(run(c, 12000, 7, false), c.rps), X);
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), hot = M.busy, at = dbZone(c), ys = c.z===1 ? [0] : c.z===2 ? [-2.4, 2.2] : [-3.4, 0, 3.4];
  for(let i = 0; i < c.z; i++){
    const dead = c.dead && i===0, main = i===at || at < 0 && i===0, has = main || i===0 || c.copy && i===1 || c.home;
    N.push(kPart('z' + i, 'app', `Zone ${'ABC'[i]} ×${c.n}`, ...kAt(4.4, ys[i]), Object.assign({n:Math.min(6, c.n), low:i ? 1 : 0, small:c.z > 2 ? 1 : 0, tag:tight ? '' : dead ? 'Dark' : hot >= 1 ? 'Overloaded' : kPct(hot) + ' busy'}, dead ? {state:'dead'} : {state:hot >= 1 ? 'over' : hot >= .8 ? 'warm' : 'ok'}))); E.push(['u', 'z' + i]);
    if(has) N.push(kPart('d' + i, 'sql', main ? 'Database' : 'Copy', ...kAt(9, ys[i]), Object.assign({small:1}, dead ? {state:'dead'} : {})));
  }
  for(let i = 0; i < c.z; i++) if(c.home) E.push(['z' + i, 'd' + i]); else if(at >= 0) E.push(['z' + i, 'd' + at]); else E.push(['z' + i, 'd0']);
  if(c.copy && c.z > 1) E.push(['d0', 'd1', 'dash']); if(c.home && c.z > 2) E.push(['d1', 'd2', 'dash']); return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), usd = v=> '$' + kN(v);
/* servers you must buy so that the zones left can still carry everything (at most 80% busy) */
const must = (c, z)=>{ const need = Math.ceil(c.rps/ONE/.8 - 1e-9), each = z > 1 ? Math.ceil(need/(z - 1)) : need; return {each, all:each*z, need}; };
const PANELS = {
  where:(c)=> ['Where is it?', kRow('Region', 'one part of a country') + kRow('Zone', 'one or more buildings') + kRow('Its own', 'power, cooling, net') + kRow('Zones here', c.z) + kRow('One building fails', c.z > 1 ? 'the shop goes on' : 'the shop is gone', c.z > 1 ? 'good' : 'bad')],
  load:(c, M)=> ['Can the rest carry it?', kBars([['Asked for', c.rps, kN(c.rps) + '/s', ''], ['All zones can do', c.z*c.n*ONE, kN(c.z*c.n*ONE) + '/s', 'good'], [c.dead ? 'What is left' : 'With one dark', (c.z - 1)*c.n*ONE, kN((c.z - 1)*c.n*ONE) + '/s', (c.z - 1)*c.n*ONE <= c.rps ? 'bad' : 'good', true]]) + kRow('Servers now', `${live(c)*c.n} of ${c.z*c.n}`) + kRow('They are busy', isFinite(M.busy) ? kPct(M.busy) : '–', M.busy >= 1 ? 'bad' : 'good') + kRow('Requests that fail', M.stuck ? 'more and more' : kPct(M.bad), M.stuck || M.bad > .001 ? 'bad' : 'good')],
  spare:(c)=> ['To survive one dark zone', kBars([2, 3, 4].map(z=>{ const m = must(c, z); return [`${z} zones`, m.all, m.all + ' servers', z===2 ? 'bad' : 'good', c.z===z]; })) + kRow('Needed for the work', must(c, 1).need) + kRow('Spare with 2', must(c, 2).all - must(c, 2).need, 'bad') + kRow('Spare with 3', must(c, 3).all - must(c, 3).need, 'good')],
  db:(c, M)=> ['The database', kRow('It was in', 'zone A') + kRow('Zone A', c.dead ? 'is dark' : 'works', c.dead ? 'bad' : 'good') + kRow('A copy in zone B', c.copy ? 'always the same' : 'no', c.copy ? 'good' : 'bad') + kRow('Takes over after', c.copy ? 'about ' + TAKEOVER + ' s' : 'never', c.copy ? 'good' : 'bad') + kRow('Orders lost', c.copy ? 'none' : c.dead ? 'nobody knows' : 'none', c.copy || !c.dead ? 'good' : 'bad') + kRow('Requests that fail', kPct(M.bad), M.bad > .001 ? 'bad' : 'good')],
  way:(c, M)=> ['The way to the data', kWater([['Same zone', NEAR], ['Next zone', FAR], ['Another region', 70, 'wait']]) + kRow('Questions for a page', asks(c)) + kRow('On the way', kMs(asks(c)*(c.home || c.z < 2 ? NEAR : cross(c)*FAR + (1 - cross(c))*NEAR))) + kRow('Crosses zones', kPct(cross(c)), cross(c) ? 'warm' : 'good') + kRow('Paid for that', usd(M.gb*GB) + ' a month', M.gb*GB > 500 ? 'bad' : 'good')],
  region:()=> ['What if all of it fails?', kRow('A zone fails', 'others carry it', 'good') + kRow('A region fails', 'all of it stops', 'bad') + kRow('Another region is', '70 ms away') + kRow('A copy there', 'is a little behind', 'warm') + kRow('Most shops', 'zones and backups')],
  sum:(c, M)=> ['The whole design', kRow('Zones', c.z) + kRow('If one goes dark', `${(c.z - 1)*c.n} servers left`, 'good') + kRow('Database', 'copy next door') + kRow('Many questions', 'stay in the zone') + kRow('A month', usd(M.price))],
};
SD_LIVE['regions-zones'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'asks the database']], slow:8,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : '–', tone:M.stuck ? 'bad' : ''}, {k:'bad', t:'Requests that fail', v:M.bad, fmt:kPct, tone:M.bad > .001 ? 'bad' : 'good'}, {k:'busy', t:'Servers busy', v:M.busy, fmt:v=> isFinite(v) ? kPct(v) : 'none left', tone:M.busy >= 1 ? 'bad' : M.busy >= .85 ? 'warm' : 'good'}, {k:'price', t:'Servers and traffic', v:M.price, fmt:usd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['z', 'Zones'], ['n', 'Servers in each'], ['dead', 'Zone A', v=> v ? 'is dark' : 'works'], ['copy', 'A second database', v=> v ? 'in zone B' : 'none'], ['up', 'It has', v=> v ? 'taken over' : 'waited'], ['chat', 'A page asks', v=> v ? `${ASKS} questions` : '1 question'], ['home', 'The data', v=> v ? 'is read in the same zone' : 'is read where the main one is']], [kFail, ['Servers busy', M=> M.busy, v=> isFinite(v) ? kPct(v) : 'none left', true], kP99, ['A month', M=> M.price, usd, true]]),
  operate:{
    start:{z:2, n:2, dead:1}, rps:[50, 800], rate:'Requests', counts:[{k:'n', t:'Servers in each zone', most:12}], panels:[['load', 'The rest'], ['spare', 'Spare'], ['db', 'Database'], ['way', 'The way']],
    segs:[{k:'z', t:'Zones', o:[[1, '1'], [2, '2'], [3, '3']]}, {k:'dead', t:'Zone A', o:[[0, 'Works'], [1, 'Goes dark']]}, {k:'copy', t:'A second database', when:S=> S.z > 1, o:[[0, 'None'], [1, 'In zone B']]}, {k:'chat', t:'A page asks', o:[[0, '1 question'], [1, '10 questions']]}, {k:'home', t:'Data is read', when:S=> S.z > 1 && S.copy, o:[[0, 'From the main one'], [1, 'In the same zone']]}],
    fix(c){ if(c.z < 2) c.copy = 0; if(!c.copy) c.home = 0; c.up = c.dead && c.copy ? 1 : 0; return c; },
    why(c, M){
      if(!live(c)) return 'There was only this one zone. **Everything** is dark.';
      if(dbZone(c) < 0) return `The servers in the other zone${c.z > 2 ? 's' : ''} are fine, but the only database was in zone A. **Every request** fails.`;
      if(M.stuck) return `**${live(c)*c.n}** servers are left. They can do ${kN(cap(c))} a second, and ${kN(c.rps)} are asked for.`;
      return `${c.dead ? `Zone A is dark, and the other ${live(c)*c.n} servers carry it all.` : `${c.z*c.n} servers in ${c.z} zone${c.z > 1 ? 's' : ''} share the work.`} They are **${kPct(M.busy)}** busy. A month costs **${usd(M.price)}**${M.gb*GB > 300 ? `, and **${usd(M.gb*GB)}** of that is for data going from zone to zone` : ''}.`;
    },
    goals:[
      {text:'Zone A is dark. Make requests **work** again, even if they are slow.', test:(c, M)=> c.dead===1 && M.bad < .001, win:'The data was in two places. That is the first step.'},
      {text:'Carry **300 a second** or more without zone A.', test:(c, M)=> c.dead===1 && c.rps >= 300 && M.bad < .001 && M.busy < .9, win:'The rest must be able to do all of it.'},
      {text:'Do that with **6 servers** in all.', test:(c, M)=> c.dead===1 && c.rps >= 300 && M.bad < .001 && M.busy < .9 && c.z*c.n <= 6, win:'With three zones you need less spare than with two.'}],
  },
};
}
