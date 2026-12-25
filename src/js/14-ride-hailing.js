/* 14-ride-hailing.js: the live design "Ride hailing". Drivers say where they are every five seconds; riders want the nearest one, now.
   The load comes from counting messages; who gets whom is really worked out on a small map, with fixed places. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const DB = 20000, MEM = 200000, LOOK = 5e6, MATCH = 8000, RTT = 60, EVERY = 5;
/* rps drivers on the road; store: db or mem; n: parts of the map, each with its own server; cells: the map is cut into squares; hold: a
   driver is held while he is asked; rush: a concert ends; line: wishes wait in a line; calm: who stands still says nothing; pool: wait two
   seconds and match together; dead: one server is gone */
const base = {rps:5000, store:'db', n:1, cells:0, hold:0, rush:0, line:0, calm:0, pool:0, dead:0};
/* a square of the city, 3 by 3 km: ten riders and twenty drivers, always the same ones */
const MAP = (()=>{ const R = kRand(11), spot = ()=> [R()*3, R()*3]; return {riders:Array.from({length:10}, ()=> [1 + R()*1.1, 1 + R()*1.1]), drivers:Array.from({length:20}, spot)}; })();
const far = (a, b)=> Math.hypot(a[0] - b[0], a[1] - b[1]);
const match = kKeep(({hold, pool})=>{
  const {riders, drivers} = MAP, got = [], used = new Set();
  riders.forEach((r, i)=>{ let k = -1; drivers.forEach((d, j)=>{ if(hold && used.has(j)) return; if(k < 0 || far(r, d) < far(r, drivers[k])) k = j; }); got[i] = k; used.add(k); });
  if(pool && hold) for(let t = 0; t < 8; t++) for(let i = 0; i < 10; i++){ for(let j = 0; j < 10; j++) if(i!==j && far(riders[i], drivers[got[j]]) + far(riders[j], drivers[got[i]]) < far(riders[i], drivers[got[i]]) + far(riders[j], drivers[got[j]]) - 1e-9){ const x = got[i]; got[i] = got[j]; got[j] = x; } drivers.forEach((d, k)=>{ if(!got.includes(k) && far(riders[i], d) < far(riders[i], drivers[got[i]]) - 1e-9) got[i] = k; }); }
  const twice = got.filter((k, i)=> got.indexOf(k)!==i).length; return {got, twice, km:got.reduce((s, k, i)=> s + far(riders[i], drivers[k]), 0)/10};
});
const load = c=>{
  const says = c.rps/EVERY*(c.calm ? .5 : 1), alive = Math.max(1, c.n - c.dead), can = c.store==='db' ? DB : MEM*alive, wish = Math.max(.5, c.rps/10000*1.2)*(c.rush ? 10 : 1);
  const read = c.cells ? 50 : c.rps/c.n, looks = wish*read, find = looks/(LOOK*(c.store==='db' ? 1 : alive)), write = says/can, m = wish/MATCH;
  return {says, can, wish, read, find, write, match:m, late:m > 1 ? (m - 1)*120 : 0, lost:m > 1 && !c.line ? 1 - 1/m : 0, look:read/LOOK*1000};
};
const thin = c=> Math.max(1, Math.round(load(c).wish/14));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1, mem = c.store==='mem'; let st;
  return kPlay({n:Math.min(n, keep ? 700 : 4000), rate:Math.max(keep ? 6 : 1, L.wish/z), seed, keep, look:110,
    setup(s){ st = s.st('geo', 8); if(!keep) return; let i = 0; const go = ()=>{ if(!s.on()) return; const w = i++; s.side(function*(){ yield ['go', 'd', 'geo', 170, 'up']; }); s.at(s.t + Math.max(26, 220/Math.sqrt(1 + L.says/1500)), go); }; go(); },
    *make(r, s){
      const u = c.line ? 'q' : 'm'; if(L.lost && s.R() < L.lost){ yield ['go', 'u', 'm', 120]; yield ['back', 'u', 'm', 120, 'fail']; r.bad = 1; return; }
      yield ['go', 'u', u, RTT/2]; if(c.line) yield ['go', 'q', 'm', 90]; yield 2; yield ['go', 'm', 'geo', 1, 'ask']; yield ['in', st, Math.max(.2, L.look), 'm', 'ask']; yield ['back', 'm', 'geo', 1, 'ask'];
      if(c.pool) yield 2000; yield ['go', 'm', 'd', RTT/2, 'cdc']; const no = s.R() < .2; if(no){ yield c.hold ? 600 : 300; yield ['back', 'm', 'd', RTT/2, 'fail']; yield ['go', 'm', 'd', RTT/2, 'cdc']; } yield 260; yield ['back', 'm', 'd', RTT/2]; yield ['back', 'u', 'm', RTT/2];
    }});
}
const solve = kKeep(c=>{ const L = load(c), M = match({hold:c.hold, pool:c.pool}), busy = Math.max(L.write, L.find), o = Object.assign(L, {twice:M.twice, km:M.km, busy, at:L.write >= L.find ? 'write' : 'find'}); return busy >= 1 ? Object.assign(o, {stuck:true, out:1}) : o; });
const big = v=> v >= 1e6 ? (v/1e6).toFixed(v % 1e6 ? 1 : 0) + ' million' : kN(v), ms = v=> v < 1 ? 'under 1 ms' : kN(v) + ' ms', mins = km=> (km*3).toFixed(1) + ' min';
function scene(c, tight){
  const N = [kPart('u', 'client', c.rush ? 'After the concert' : 'Riders', ...kAt(0, -1.3), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), mem = c.store==='mem', X = c.line ? 6 : 3.8;
  if(tight) N[0].label = 'Riders'; if(c.line){ N.push(kPart('q', 'queue', 'Wishes', ...kAt(3.2, -1.3), {small:1, tag:M.late > 1 && !tight ? 'Some wait' : '', state:M.late > 1 ? 'warm' : 'ok'})); E.push(['u', 'q'], ['q', 'm']); } else E.push(['u', 'm']);
  N.push(kPart('m', 'app', tight ? 'Matching' : 'Finds a driver', ...kAt(X, -1.3), c.rush ? kLoad(M.match) : {tag:''}), kPart('d', 'client', 'Drivers', ...kAt(.4, 1.9), {low:1, tag:tight ? '' : big(c.rps), state:'ok'}));
  N.push(kPart('geo', mem ? 'cache' : 'sql', mem ? c.n > 1 ? `Map, ${c.n} parts` : 'Map in memory' : 'Places', ...kAt(X + 1.2, 1.7), Object.assign({low:1, n:mem ? Math.min(6, c.n) : 1, down:c.dead ? 1 : 0}, c.dead ? {tag:'Back in 5 s', state:'warm'} : kLoad(M.busy)))); E.push(['d', 'geo'], ['m', 'geo'], ['m', 'd']);
  return {nodes:N, edges:E};
}
const map = M=>{ const W = 210, H = 96, x = p=> 8 + p[0]/3*(W - 16), y = p=> 6 + p[1]/3*(H - 12); let d = ''; for(let i = 1; i < 3; i++) d += `<path class="ax" d="M${8 + i*(W - 16)/3} 6V${H - 6}M8 ${6 + i*(H - 12)/3}H${W - 8}"/>`;
  const seen = {}; M.got.forEach((k, i)=>{ const two = M.got.indexOf(k)!==M.got.lastIndexOf(k); d += `<path class="${two ? 'mk bad' : 'l2'}" style="stroke-width:1.5" d="M${x(MAP.riders[i]).toFixed(1)} ${y(MAP.riders[i]).toFixed(1)}L${x(MAP.drivers[k]).toFixed(1)} ${y(MAP.drivers[k]).toFixed(1)}"/>`; });
  MAP.drivers.forEach(p=>{ d += `<rect x="${(x(p) - 2.5).toFixed(1)}" y="${(y(p) - 2.5).toFixed(1)}" width="5" height="5"/>`; }); MAP.riders.forEach(p=>{ d += `<circle class="me" r="3.4" cx="${x(p).toFixed(1)}" cy="${y(p).toFixed(1)}"/>`; }); return `<svg viewBox="0 0 ${W} ${H}" class="st-plot">${d}</svg>`; };
const PANELS = {
  says:(c, M)=> ['“I am here”', kRow('Drivers', big(c.rps)) + kRow('Each says so', c.calm ? 'when they move' : 'every 5 s') + kRow('Messages', kN(M.says) + '/s') + kRow(c.store==='db' ? 'Table writes' : 'Memory takes', kN(M.can) + '/s') + kRow('Busy', kPct(M.write), M.write >= 1 ? 'bad' : 'good') + kRow('To remember', kN(Math.max(1, c.rps*40/1e6)) + ' MB')],
  find:(c, M)=> ['Who is near?', kBars([['Look at all', c.rps/c.n, big(c.rps/c.n), 'bad', !c.cells], ['Nine squares', 50, '≈ 50', 'good', !!c.cells]]) + kRow('One search', ms(M.look), M.look > 50 ? 'bad' : 'good') + kRow('Searches', kN(M.wish) + '/s') + kRow('Busy with them', kPct(M.find), M.find >= 1 ? 'bad' : 'good')],
  who:(c, M)=> ['Ten riders, the same second', map(match({hold:c.hold, pool:c.pool})) + kRow('Asked twice', M.twice ? M.twice + ' times' : 'nobody', M.twice ? 'bad' : 'good') + kRow('On average', M.km.toFixed(2) + ' km, ' + mins(M.km))],
  pool:(c, M)=> ['Match at once, or wait 2 s?', map(match({hold:1, pool:c.pool})) + kBars([['At once', match({hold:1, pool:0}).km, mins(match({hold:1, pool:0}).km), '', !c.pool], ['Wait 2 s', match({hold:1, pool:1}).km, mins(match({hold:1, pool:1}).km), 'good', !!c.pool]])],
  rush:(c, M)=> ['The concert is over', kRow('Normally', kN(M.wish/(c.rush ? 10 : 1)) + '/s') + kRow('Now', kN(M.wish) + '/s', 'warm') + kRow('We match', kN(MATCH) + '/s') + kRow('Turned away', c.line ? 'nobody' : kPct(M.lost), M.lost ? 'bad' : 'good') + kRow('Longest wait', c.line ? kN(M.late) + ' s, after 2 min' : 'none, but an error')],
  dead:(c, M)=> ['One part of the map is gone', kRow('Drivers on it', big(c.rps/c.n)) + kRow('Written down', 'nowhere', 'warm') + kRow('But each says it', 'again in 5 s', 'good') + kRow('So the map is', 'full after 5 s', 'good') + kRow('Rides', 'in a real table', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Drivers', big(c.rps)) + kRow('Map busy', kPct(M.busy)) + kRow('One search', ms(M.look), 'good') + kRow('Asked twice', M.twice || 'nobody', 'good') + kRow('Driver is there in', mins(M.km), 'good') + kRow('May break', 'any part of the map', 'good')],
};
SD_LIVE['ride-hailing'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'I am here'], ['ask', 'who is near?'], ['cdc', 'a ride for you'], ['fail', 'no']], warm:()=> 1200,
  cards:(c, M)=> [{k:'says', t:'“I am here”', v:M.says, fmt:v=> kN(v) + '/s', tone:''}, {k:'look', t:'One search', v:M.at==='find' && M.stuck ? NaN : M.look, fmt:v=> isFinite(v) ? ms(v) : 'no limit', tone:M.look > 50 || M.stuck ? 'bad' : 'good'}, {k:'twice', t:'Asked twice', v:M.twice, fmt:v=> Math.round(v) ? Math.round(v) + ' of 10' : 'nobody', tone:M.twice ? 'bad' : 'good'}, {k:'busy', t:c.store==='db' ? 'Table' : 'Map', v:M.busy, fmt:v=> kPct(v) + ' busy', tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Drivers', big], ['store', 'Places are kept', v=> v==='db' ? 'in a table' : 'in memory'], ['n', 'Parts of the map'], ['cells', 'Search looks at', v=> v ? 'nine squares' : 'everybody'], ['hold', 'A driver who is asked', v=> v ? 'is held for 10 s' : 'may be asked again'], ['rush', 'Riders', v=> v ? 'ten times as many' : 'as usual'], ['line', 'A wish', v=> v ? 'waits in line' : 'now or never'], ['calm', 'Who stands still', v=> v ? 'says nothing' : 'says so anyway'], ['pool', 'Matching', v=> v ? 'waits two seconds' : 'at once'], ['dead', 'Map servers that died', v=> v || 'none']], [['Messages', M=> M.says, v=> kN(v) + '/s', true], ['Busy', M=> M.busy, kPct, true], ['One search', M=> M.look, ms, true], ['Asked twice', M=> M.twice, v=> v || 'nobody', true], ['Turned away', M=> M.lost, kPct, true], ['Driver is there in', M=> M.km, mins, true]]),
  operate:{
    start:{rps:1e6}, rps:[1000, 10000000], rate:'Drivers', per:[1, 'drivers'], panels:[['says', 'Places'], ['find', 'Searches'], ['who', 'Who gets whom'], ['rush', 'A concert']],
    counts:[{k:'n', t:'Parts of the map', kind:'cache', min:1, max:40, all:1}],
    segs:[{k:'store', t:'Places are kept', o:[['db', 'In a table'], ['mem', 'In memory']]}, {k:'cells', t:'A search looks at', o:[[0, 'Everybody'], [1, 'Nine squares']]}, {k:'hold', t:'A driver who is asked', o:[[0, 'Is not held'], [1, 'Is held 10 s']]}, {k:'calm', t:'Who stands still', o:[[0, 'Says so'], [1, 'Says nothing']]}, {k:'pool', t:'Matching', o:[[0, 'At once'], [1, 'Waits 2 s']]}, {k:'rush', t:'A concert', o:[[0, 'No'], [1, 'Just ended']]}, {k:'line', t:'Wishes', o:[[0, 'Now or never'], [1, 'Wait in line']]}],
    why(c, M){
      if(M.stuck) return M.at==='write' ? `${big(c.rps)} drivers say where they are, **${kN(M.says)} times a second**. ${c.store==='db' ? `The table can write ${kN(DB)}, and nobody will ever read most of it.` : `This map can take ${kN(M.can)}. Cut it into more parts.`}` : `Each search looks at **${big(M.read)} drivers** to find the one round the corner. ${kN(M.wish)} searches a second are more than the map can do.`;
      if(M.lost) return `After the concert ${kN(M.wish)} people a second want a ride, and ${kN(MATCH)} can be matched. **${kPct(M.lost)}** get an error and try again, which makes it worse.`;
      if(M.twice) return `Ten riders ask in the same second, and each gets the nearest driver. **${M.twice} times** that is somebody who has just been asked.`;
      return `A search takes **${ms(M.look)}**, nobody is asked twice, and the driver is there after **${mins(M.km)}** on average.`;
    },
    goals:[
      {text:'Know where **a million drivers** are.', test:(c, M)=> c.rps >= 1e6 && !M.stuck, win:'Memory for the last place, and squares to look in.'},
      {text:'Never ask **one driver twice**.', test:(c, M)=> !M.stuck && !M.twice, win:'Held for ten seconds. If there is no answer, the next one is asked.'},
      {text:'Do it for **ten million** drivers.', test:(c, M)=> c.rps >= 9.8e6 && !M.stuck && !M.twice, win:'The map is cut into parts, and a ride never needs more than one or two.'},
      {text:'Survive the **end of a concert** without turning anybody away.', test:(c, M)=> c.rush && !M.lost && !M.stuck, win:'Waiting a little is better than being sent away.'},
    ],
  },
};
}
