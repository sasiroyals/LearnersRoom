/* 14-kubernetes.js: the live chapter "Kubernetes". You say how many copies you want, and a loop compares that with what runs.
   A machine dies, a bad version comes, and there is no room: each time you look at the loop at one moment. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats, kWater } from './13u-live-kit.js';
{
const RTT = 40, WORK = 20, ONE = 100, W = 2, ROOM = 2, SEEN = 40, GIVEUP = 300, START = 10, PULL = 20;
/* want: copies asked for; m: machines, each with room for two copies; dead: machine 2 stops; when: 0 the first seconds, 1 it has been
   noticed, 2 new copies run elsewhere; ver: a new version that does not work is rolled out; probe: a copy gets requests only when it
   says it is ready; loop: somebody compares wanted and running */
const base = {rps:240, want:4, m:3, dead:0, when:0, ver:0, probe:1, loop:1};
/* where the copies are: spread over the machines, one after the other */
function copies(c){
  const L = [], load = new Array(c.m).fill(0), put = (o, skip)=>{ let k = -1; for(let i = 0; i < c.m; i++) if(i!==skip && load[i] < ROOM && (k < 0 || load[i] < load[k])) k = i; if(k < 0){ L.push(Object.assign({m:-1, up:0, gets:0}, o)); return; } load[k]++; L.push(Object.assign({m:k, up:1, gets:1}, o)); };
  for(let i = 0; i < c.want; i++) put({});
  if(c.dead){ L.forEach(p=>{ if(p.m===1){ p.up = 0; p.gets = c.when===0 ? 1 : 0; p.lost = 1; } }); if(c.when===2 && c.loop){ const n = L.filter(p=> p.lost).length; for(let i = 0; i < n; i++) put({fresh:1}, 1); } }
  /* one new copy at a time: an old one goes only when the new one counts as ready */
  if(c.ver && !c.dead){ if(!c.probe) L.forEach(p=>{ if(p.up) p.wrong = 1; }); else { put({fresh:1, wrong:1}); const x = L[L.length - 1]; x.gets = 0; } }
  return L;
}
function run(c, n, seed, keep = true){
  const L = copies(c), T = L.filter(p=> p.gets); let S = [];
  return kPlay({n, rate:c.rps, seed, keep, look:9, setup(s){ S = T.map(p=> s.st('m' + p.m, W)); },
    *make(r, s){
      yield ['go', 'u', 'svc', RTT/2 - 2]; if(!T.length){ r.bad = 1; yield ['back', 'u', 'svc', RTT/2 - 2, 'fail']; return; }
      const ok = i=> T[i].up && !T[i].wrong; let k = Math.floor(s.R()*T.length); const j = Math.floor(s.R()*T.length); if(ok(k) && ok(j) && S[j].busy + S[j].q.length < S[k].busy + S[k].q.length) k = j;
      const id = 'm' + T[k].m; yield ['go', 'svc', id, 2]; if(!ok(k)){ r.bad = 1; yield ['back', 'svc', id, 2, 'fail']; yield ['back', 'u', 'svc', RTT/2 - 2, 'fail']; return; }
      yield ['in', S[k], s.exp(WORK), 'svc']; yield ['back', 'svc', id, 2, 'res']; yield ['back', 'u', 'svc', RTT/2 - 2, 'res'];
    }});
}
const solve = kKeep(c=>{
  const L = copies(c), T = L.filter(p=> p.gets), ok = T.filter(p=> p.up && !p.wrong).length, good = T.length ? ok/T.length : 0, X = {runs:L.filter(p=> p.up && !p.wrong).length, wait:L.filter(p=> p.m < 0).length, bad:1 - good, busy:ok ? c.rps*good/(ok*ONE) : 0};
  return X.busy >= 1 ? Object.assign(X, {stuck:true, out:ok*ONE}) : Object.assign(kStats(run(c, 12000, 7, false), c.rps), X);
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), L = copies(c);
  N.push(kPart('svc', 'lb', tight ? 'LB' : 'Address', 3.2, 0)); E.push(['u', 'svc']);
  const four = c.m > 3; let said = 0;
  for(let i = 0; i < c.m; i++){
    const all = L.filter(p=> p.m===i), n = all.filter(p=> p.up).length, wrong = all.some(p=> p.wrong), dead = c.dead && i===1, note = dead ? 'Dead' : wrong && !said++ && !(four && i < 3) ? c.probe ? 'Not ready' : 'Broken version' : '';
    N.push(kPart('m' + i, 'app', tight ? 'M' + (i + 1) : `Machine ${i + 1}${dead ? '' : ` ×${n}`}`, ...(four ? kAt(6.6 + (i % 2)*3.4, -3.4 + i*1.9) : kAt(6.8 + (i===1 ? 2.6 : 0), -2.8 + i*2.6)), Object.assign({n:Math.max(1, dead ? 1 : n), small:1, low:1, tag:tight ? '' : note}, dead ? {state:'dead'} : wrong ? {state:c.probe ? 'warm' : 'over'} : M.busy >= 1 && n ? {state:'over'} : {}))); E.push(['svc', 'm' + i]);
  }
  if(c.loop){ N.push(kPart('ctl', 'monitor', tight ? 'Loop' : 'Control loop', ...kAt(2, 4.4), {small:1, low:1, state:M.runs < c.want ? 'warm' : 'ok', tag:tight ? `${M.runs} of ${c.want}` : `Wanted ${c.want}, running ${M.runs}`})); for(let i = 0; i < c.m; i++) E.push(['ctl', 'm' + i, 'dash']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), sec = v=> v >= 120 ? (v/60).toFixed(v % 60 ? 1 : 0) + ' min' : v + ' s';
const PANELS = {
  want:(c, M)=> ['Wanted and running', kRow('You write', `${c.want} copies, please`) + kRow('It runs', M.runs + ' copies', M.runs < c.want ? 'bad' : 'good') + kRow('Missing', c.want - M.runs, M.runs < c.want ? 'bad' : 'good') + (M.wait ? kRow('No room for', M.wait, 'bad') : '') + kRow('Copies are busy', kPct(M.busy), M.busy >= 1 ? 'bad' : '') + kRow('Requests that fail', kPct(M.bad), M.bad > .001 ? 'bad' : 'good')],
  time:(c)=> ['A machine died', kWater([['Nobody knows', SEEN*1000, 'wait'], ['Waits for it', GIVEUP*1000, 'wait'], ['New copies start', (PULL + START)*1000]]) + kRow('Requests go around it', `after ${SEEN} s`, c.when > 0 ? 'good' : 'bad') + kRow('All copies are back', 'after ' + sec(SEEN + GIVEUP + PULL + START), c.when===2 ? 'good' : '') + kRow('You had to', 'do nothing', 'good')],
  hand:()=> ['A machine dies at 3 a.m.', kRow('Who sees it?', 'the buyers', 'bad') + kRow('Who mends it?', 'you, when you wake', 'bad') + kRow('With a loop', '', '') + kRow('Who sees it?', 'the loop', 'good') + kRow('Who mends it?', 'the loop', 'good')],
  roll:(c, M)=> ['A new version', kRow('Start one new copy', 'done') + kRow('Is it ready?', c.probe ? 'it says no' : 'nobody asked', c.probe ? 'good' : 'bad') + kRow('So', c.probe ? 'stop here' : 'replace all of them', c.probe ? 'good' : 'bad') + kRow('Old copies left', c.probe ? c.want : 0, c.probe ? 'good' : 'bad') + kRow('Requests that fail', kPct(M.bad), M.bad > .001 ? 'bad' : 'good')],
  room:(c)=> ['One machine less', kBars([3, 4].map(m=>{ const M = like(c, {m, dead:1, when:2}); return [`Of ${m} machines`, M.runs, `${M.runs} of ${c.want} run`, M.runs < c.want ? 'bad' : 'good', c.m===m]; })) + kRow('Room on each', ROOM + ' copies') + kRow('One copy can do', ONE + '/s') + kRow('Wanted', kN(c.rps) + '/s') + kRow('Copies needed', Math.ceil(c.rps/ONE + 1e-9))],
  cost:()=> ['What it takes', kRow('To run it well', 'people who know it', 'warm') + kRow('Own machines', '3, or rented') + kRow('Two programs', 'you do not need it') + kRow('Fifty programs', 'you will want it', 'good')],
  sum:(c, M)=> ['The whole design', kRow('You say', 'what you want') + kRow('The loop', 'makes it so') + kRow('Requests', 'to those ready') + kRow('Machines', 'one more than needed') + kRow('Running', `${M.runs} of ${c.want}`, 'good')],
};
SD_LIVE.kubernetes = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:8,
  cards:(c, M)=> [{k:'runs', t:'Copies running', v:M.runs, fmt:v=> `${Math.round(v)} of ${c.want}`, tone:M.runs < c.want ? 'bad' : 'good'}, {k:'bad', t:'Requests that fail', v:M.bad, fmt:kPct, tone:M.bad > .001 ? 'bad' : 'good'}, {k:'busy', t:'Copies busy', v:M.busy, fmt:kPct, tone:M.busy >= 1 ? 'bad' : M.busy >= .85 ? 'warm' : 'good'}, {k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : '–', tone:M.stuck ? 'bad' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['want', 'Copies wanted'], ['m', 'Machines'], ['dead', 'Machine 2', v=> v ? 'is dead' : 'works'], [c=> c.dead ? c.when : null, 'Since then', v=> ['a few seconds', '40 seconds', '6 minutes'][v]], ['ver', 'New version', v=> v ? 'does not work' : 'none'], ['probe', '“Are you ready?”', v=> v ? 'is asked' : 'is not asked'], ['loop', 'The control loop', v=> v ? 'runs' : 'is missing']], [['Copies running', M=> M.runs, String, false], kFail, ['Copies busy', M=> M.busy, kPct, true]]),
  operate:{
    start:{rps:400, want:6, dead:1, when:0}, rps:[50, 800], rate:'Requests', counts:[{k:'want', t:'Copies wanted', most:10}, {k:'m', t:'Machines', least:2, most:5}], panels:[['want', 'Wanted'], ['time', 'Healing'], ['room', 'Room'], ['roll', 'New version']],
    segs:[{k:'dead', t:'Machine 2', o:[[0, 'Works'], [1, 'Is dead']]}, {k:'when', t:'Look at it', when:S=> S.dead, o:[[0, 'At once'], [1, 'After 40 s'], [2, 'After 6 min']]}, {k:'ver', t:'New version', when:S=> !S.dead, o:[[0, 'None'], [1, 'A broken one']]}, {k:'probe', t:'“Are you ready?”', when:S=> !S.dead, o:[[0, 'Not asked'], [1, 'Asked']]}],
    fix(c){ if(c.dead) c.ver = 0; else c.when = 0; return c; },
    why(c, M){
      if(c.ver && !c.dead) return c.probe ? 'One new copy was started. It never says it is ready, so it gets **no requests**, and the old ones stay.' : 'Nobody asked the new copies if they are ready, so they replaced all old ones. **Every request** fails.';
      if(M.stuck) return `${M.runs} copies run and can do ${kN(M.out)} a second, but **${kN(c.rps)}** come. ${M.wait ? `There is no room for ${M.wait} more.` : c.dead && c.when===1 ? 'New ones come only after some minutes.' : 'Ask for more copies.'}`;
      if(c.dead && c.when===0) return `Machine 2 is dead, but nobody has noticed yet. **${kPct(M.bad)}** of requests still go there and fail.`;
      return `${M.runs} of ${c.want} copies run and are **${kPct(M.busy)}** busy.${c.dead ? c.when===1 ? ' Requests go around the dead machine.' : ' The lost copies run on other machines now.' : ''}${M.wait ? ` There is no room for ${M.wait}.` : ''}`;
    },
    goals:[
      {text:'Wait until **no request** fails, though the machine is dead.', test:(c, M)=> c.dead===1 && M.bad < .001, win:'Requests go only to copies that answer.'},
      {text:'Get **all 6 copies** running again.', test:(c, M)=> c.dead===1 && c.want >= 6 && M.runs >= c.want, win:'It heals itself, if there is room to heal.'},
      {text:'Roll out the **broken version** and harm nobody.', test:(c, M)=> c.ver===1 && !c.dead && c.probe===1 && M.bad < .001, win:'It stopped at the first copy, and nobody was woken.'}],
  },
};
}
