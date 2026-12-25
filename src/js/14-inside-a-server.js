/* 14-inside-a-server.js: the live chapter "Inside a server". One machine opened up: the threads that hold requests, the
   cores that compute, the memory threads need, and the database they mostly wait for. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kCards, kDiff, kDots, kFail, kFailCard, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, CORES = 4, CPU = 1, MEM = 512, OWN = 160, STACK = 1, CONN = .02, HEAVY = 200;
/* loop 0: threads (t of them); else that many event loops. db: ms a request waits for the database. heavy: share of
   requests that compute for 200 ms. away: heavy ones go to another machine */
const base = {rps:4, t:1, loop:0, db:45, heavy:0, away:0};
const need = c=> 2*CPU + (c.away ? 0 : c.heavy*HEAVY);
const flight = c=> c.rps*(c.db + need(c) + 1)/1000, mem = c=> OWN + (c.loop ? c.loop*40 + flight(c)*CONN : c.t*STACK), full = c=> mem(c) > MEM;
function run(c, n, seed, keep = true){
  let T, K, L, X; const dead = full(c);
  return kPlay({n, rate:c.rps, seed, keep, setup(s){ T = s.st('thr', c.t); K = s.st('cpu', CORES); L = Array.from({length:c.loop}, ()=> s.st('cpu', 1)); X = s.st('far', 8); },
    *make(r, s){
      yield ['go', 'u', 'thr', RTT/2]; if(dead){ r.bad = 1; yield ['back', 'u', 'thr', RTT/2, 'fail']; return; }
      const big = s.R() < c.heavy, core = c.loop ? L[Math.floor(s.R()*c.loop)] : K; r.big = big;
      if(!c.loop) yield ['take', T, 'u'];
      yield ['in', core, CPU, 'thr'];
      yield ['go', 'thr', 'db', 1, 'ask']; yield s.exp(c.db); yield ['back', 'thr', 'db', 1];
      if(big && c.away){ yield ['go', 'thr', 'far', 1, 'up']; yield ['in', X, HEAVY, null]; yield ['back', 'thr', 'far', 1]; }
      yield ['in', core, CPU + (big && !c.away ? HEAVY : 0), 'thr', big && !c.away ? 'up' : 'req'];
      if(!c.loop) s.free(T);
      yield ['back', 'u', 'thr', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const cores = c.loop ? Math.min(c.loop, CORES) : CORES, coreCap = cores*1000/need(c), hold = c.db + 2 + need(c), slotCap = c.loop ? Infinity : c.t*1000/hold, cap = Math.min(coreCap, slotCap);
  const o = {cap, coreCap, slotCap, hold, busy:Math.min(1, Math.min(c.rps, cap)*need(c)/CORES/1000), mem:mem(c), held:c.rps*hold/1000, coreBusy:c.rps/coreCap};
  if(full(c)) return Object.assign(o, {p50:NaN, p99:NaN, bad:1, busy:0, out:0, dead:true});
  if(c.rps >= cap) return Object.assign(o, {stuck:true, out:cap, bad:0, at:slotCap < coreCap ? 'thr' : 'cpu'});
  const q = run(c, 24000, 7, false), M = kStats(q, c.rps), S = kStats(q.filter(r=> !r.big), c.rps); return Object.assign(M, o, {p50:S.p50, p99:S.p99});
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Users' : 'Travellers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), who = M.stuck && M.at==='thr';
  N.push(kPart('thr', 'app', c.loop ? `Event loop${c.loop > 1 ? 's ×' + c.loop : ''}` : c.t===1 ? 'One thread' : `Threads ×${c.t}`, 3.4, 0, {tag:M.dead ? 'Out of memory' : who ? 'All taken' : c.loop ? `holds ${kN(Math.max(1, M.held))}` : `${M.held < 10 ? M.held.toFixed(1) : kN(Math.min(c.t, M.held))} in use`, state:M.dead ? 'dead' : who ? 'over' : 'ok'}));
  N.push(kPart('cpu', 'worker', `${CORES} cores`, 6, -2, Object.assign({pips:c.loop ? 0 : 1}, kLoad(M.stuck && M.at==='cpu' ? 1 : M.busy)))); N.push(kPart('db', 'sql', 'Database', 6.9, 1.2, {tag:c.db > 100 ? 'slow today' : '', state:c.db > 100 ? 'warm' : 'ok'}));
  E.push(['u', 'thr'], ['thr', 'cpu'], ['thr', 'db']); if(c.away && c.heavy){ N.push(kPart('far', 'worker', tight ? 'Reports' : 'Report machine', 4.2, 2.9, {})); E.push(['thr', 'far']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  one:(c, M)=> ['One request inside the server', `<svg viewBox="0 0 210 40" class="st-plot"><rect class="bad" x="4" y="8" width="${(202*CPU/M.hold).toFixed(1)}" height="16"/><rect class="soft" x="${(4 + 202*CPU/M.hold).toFixed(1)}" y="8" width="${(202*c.db/M.hold).toFixed(1)}" height="16"/><rect class="bad" x="${(206 - 202*CPU/M.hold).toFixed(1)}" y="8" width="${(202*CPU/M.hold).toFixed(1)}" height="16"/><text x="4" y="37">0</text><text x="206" y="37" text-anchor="end">${Math.round(M.hold)} ms</text></svg>` + kRow('A core computes', 2*CPU + ' ms', 'good') + kRow('It waits for the database', c.db + ' ms', 'bad') + kRow('Waiting', kPct(c.db/M.hold))],
  hands:(c, M)=> ['How many can it hold?', `<p class="st-sum"><b>${kN(c.rps)}</b> a second × <b>${(M.hold/1000).toFixed(3)} s</b> each</p>` + kRow('At the same time', M.held < 10 ? M.held.toFixed(1) : kN(M.held), !c.loop && M.held > c.t ? 'bad' : 'good') + kRow(c.loop ? 'It can hold' : 'Threads', c.loop ? 'thousands' : c.t, c.loop ? 'good' : '') + kRow('Cores busy', kPct(M.busy))],
  mem:(c, M)=> ['Memory', kBars([['Program', OWN, OWN + ' MB'], [c.loop ? 'Loops' : 'Threads', M.mem - OWN, Math.round(M.mem - OWN) + ' MB', M.dead ? 'bad' : '', true]]) + kRow('Together', Math.round(M.mem) + ' MB', M.dead ? 'bad' : 'good') + kRow('The machine has', MEM + ' MB')],
  cores:(c, M)=> ['What the cores do', kRow('A normal request', 2*CPU + ' ms') + kRow('A report', HEAVY + ' ms', c.heavy && !c.away ? 'bad' : '') + kRow('Reports', c.heavy*1000 + ' of 1,000') + kRow('Cores busy', kPct(M.busy)) + kRow('Slowest 1% wait', M.stuck ? 'no limit' : kMs(M.p99), M.stuck || M.p99 > 350 ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('Serving', kN(c.rps) + '/s', 'good') + kRow('Held at once', kN(M.held)) + kRow('Cores busy', kPct(M.busy)) + kRow('Memory', `${Math.round(M.mem)} of ${MEM} MB`)],
};
SD_LIVE['inside-a-server'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'a report'], ['fail', 'failed']], warm:c=> 900 + 3*c.db,
  cards:(c, M)=> kCards(M, [M.dead ? kFailCard(1) : kBusyCard(M.busy, 'Cores busy'), {k:'mem', t:'Memory used', v:Math.min(1, M.mem/MEM), fmt:kPct, tone:M.dead ? 'bad' : M.mem > MEM*.85 ? 'warm' : ''}]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], [c=> c.loop ? `${c.loop} event loop${c.loop > 1 ? 's' : ''}` : c.t===1 ? 'one thread' : c.t + ' threads', 'Handled by'], ['db', 'The database takes', kMs], ['heavy', 'Reports', v=> v*1000 + ' of 1,000'], ['away', 'Reports are made', v=> v ? 'elsewhere' : 'here']], [['Cores busy', M=> M.busy, kPct], ['Memory', M=> M.mem, v=> Math.round(v) + ' MB', true], ['Half answered in', M=> M.stuck ? Infinity : M.p50, v=> v===Infinity ? 'no limit' : kMs(v), true], kP99, kFail]),
  operate:{
    start:{rps:300, t:50}, rps:[5, 3000], rate:'Requests', counts:[],
    segs:[{k:'loop', t:'Handled by', o:[[0, 'Threads'], [1, '1 event loop'], [4, '4 loops']]}, {k:'t', t:'Threads', when:S=> !S.loop, o:[[1, '1'], [10, '10'], [50, '50'], [200, '200'], [500, '500']]}, {k:'db', t:'The database takes', o:[[5, '5 ms'], [45, '45 ms'], [300, '300 ms']]}, {k:'heavy', t:'Reports, 200 ms of computing', o:[[0, 'None'], [.002, '2 of 1,000'], [.01, '10 of 1,000']]}, {k:'away', t:'Reports are made', when:S=> S.heavy, o:[[0, 'Here'], [1, 'On another machine']]}],
    panels:[['one', 'One request'], ['hands', 'Held'], ['mem', 'Memory'], ['cores', 'Cores']],
    why(c, M){
      if(M.dead) return `${c.t} threads need ${c.t*STACK} MB for themselves, ${Math.round(M.mem)} MB with the program. The machine has ${MEM}. The system stops the program, and everything in it is gone.`;
      if(M.stuck && M.at==='thr') return `Each request keeps its thread for ${Math.round(M.hold)} ms, and ${c.db} of those are waiting. ${c.t} ${c.t===1 ? 'thread' : 'threads'} can serve **${kN(M.slotCap)}** a second, while the cores are only **${kPct(M.busy)}** busy.`;
      if(M.stuck) return `The cores are the limit: each request computes for ${need(c).toFixed(1)} ms on average, and ${c.loop && c.loop < CORES ? c.loop + ' loop uses one core' : CORES + ' cores'} can do **${kN(M.coreCap)}** a second.`;
      if(c.loop && c.heavy && !c.away) return `While a report is computed, its loop does nothing else, and everyone on that loop waits. Reports are rare, yet the slowest 1% now take **${kMs(M.p99)}**.`;
      return `${kN(Math.max(1, M.held))} requests are inside at the same time, nearly all of them waiting for the database. ${c.loop ? 'A loop holds them for almost no memory.' : `They hold ${kN(Math.max(1, M.held))} of ${c.t} threads.`} The cores are ${kPct(M.busy)} busy.`;
    },
    goals:[
      {text:'Overload the server while its cores are under **20%** busy.', test:(c, M)=> M.stuck && M.busy < .2, win:'It ran out of threads, not of power. A processor graph would show nothing.'},
      {text:'Serve **1,000** a second with threads.', test:(c, M)=> !c.loop && c.rps >= 1000 && !M.stuck && !M.dead, win:'Threads needed = requests a second × seconds each one stays.'},
      {text:'Keep 1,000 a second when the database takes **300 ms**.', test:(c, M)=> c.rps >= 1000 && c.db===300 && !M.stuck && !M.dead, win:'Waiting is cheap for an event loop and expensive for threads.'},
      {text:'Add **reports** and keep the slowest 1% under **300 ms**.', test:(c, M)=> c.rps >= 1000 && c.loop > 0 && c.heavy > 0 && !M.stuck && c.away===1 && M.p99 < 300, win:'Never compute for long on a loop. Hand it to someone else.'}],
  },
};
}
