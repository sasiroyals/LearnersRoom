/* 14-containers.js: the live chapter "Containers". Six programs of a shop: first a machine each, then together, where they
   get in each other's way, then in containers. A small packer decides which program runs where. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, CORES = 8, GB = 32, PRICE = 150, OS = 2, OSCPU = .25, ROOM = .7;
/* name, its part of the requests, ms of work for one, GB of memory */
const APPS = [['Shop', .4, 30, 4], ['Search', .2, 50, 8], ['Cart', .2, 20, 2], ['Photos', .1, 100, 6], ['Mails', .08, 20, 2], ['Reports', .02, 200, 8]];
/* how: a machine each ('own'), all together as they are ('bare'), each in a virtual machine ('vm') or in a container ('box');
   leak: Reports eats all the memory it can get; lim: no program gets more than it asked for; wide: everybody asks for three
   times what they need, to be safe */
const base = {rps:200, how:'own', leak:0, lim:0, wide:0};
const need = (c, a)=> c.rps*a[1]*a[2]/1000;
/* what runs where: a program that needs more than half a machine runs in several copies. The biggest are placed first, each on the
   first machine with room */
const place = kKeep(c=>{
  const L = []; APPS.forEach((a, i)=>{ const cpu = need(c, a), ask = cpu/ROOM*(c.wide ? 3 : 1), k = Math.max(1, Math.ceil(ask/(CORES/2))), vm = c.how==='vm'; for(let j = 0; j < k; j++) L.push({i, cpu:cpu/k, ask:ask/k + (vm ? OSCPU : 0), gb:a[3] + (vm ? OS : 0)}); });
  if(c.how==='own'){ const M = []; L.forEach(p=> M.push({in:[p], ask:p.ask, gb:p.gb, cpu:p.cpu})); return M; }
  const M = []; L.sort((a, b)=> b.ask - a.ask || a.i - b.i).forEach(p=>{ let m = M.find(m=> m.ask + p.ask <= CORES + 1e-9 && m.gb + p.gb <= GB); if(!m) M.push(m = {in:[], ask:0, gb:0, cpu:0}); m.in.push(p); m.ask += p.ask; m.gb += p.gb; m.cpu += p.cpu; }); return M;
});
/* which programs do not work: Photos needs an old library the others have replaced; a leak without a limit takes its machine down */
const broken = c=>{ const out = new Set(); if(c.how==='bare') out.add('3'); if(c.leak){ if(c.how==='own' || c.lim || c.how==='vm') out.add('5'); else place(c).forEach((m, k)=>{ if(m.in.some(p=> p.i===5)) m.in.forEach(p=> out.add(p.i + '@' + k)); }); } return out; };
const isBroken = (B, i, k)=> B.has(String(i)) || B.has(i + '@' + k);
const shown = 4, spot = (M, k)=> M.length > shown + 2 ? 'm' + Math.min(k, shown) : 'm' + k;
function run(c, n, seed, keep = true){
  const M = place(c), B = broken(c), where = APPS.map((a, i)=> M.flatMap((m, k)=> m.in.filter(p=> p.i===i).map(()=> k))); let S = [];
  return kPlay({n, rate:c.rps, seed, keep, look:10, setup(s){ S = M.map((m, k)=> s.st(spot(M, k), CORES)); },
    *make(r, s){
      let u = s.R(), i = 0; while(i < APPS.length - 1 && u >= APPS[i][1]){ u -= APPS[i][1]; i++; } const k = where[i][Math.floor(s.R()*where[i].length)], id = spot(M, k); r.i = i;
      yield ['go', 'u', id, RTT/2]; if(isBroken(B, i, k)){ r.bad = 1; yield ['back', 'u', id, RTT/2, 'fail']; return; } yield ['in', S[k], s.exp(APPS[i][2]), 'u']; yield ['back', 'u', id, RTT/2, 'res'];
    }});
}
const solve = kKeep(c=>{
  const M = place(c), B = broken(c); let bad = 0; APPS.forEach((a, i)=>{ const w = M.flatMap((m, k)=> m.in.filter(p=> p.i===i).map(()=> k)); bad += a[1]*w.filter(k=> isBroken(B, i, k)).length/w.length; });
  return Object.assign(kStats(run(c, 9000, 7, false), c.rps), {n:M.length, price:M.length*PRICE, busy:M.reduce((s, m)=> s + m.cpu, 0)/(M.length*CORES), asked:M.reduce((s, m)=> s + m.ask, 0)/(M.length*CORES), bad});
});
const names = m=>{ const T = {}; m.in.forEach(p=> T[p.i] = (T[p.i] || 0) + 1); return Object.entries(T).map(([i, k])=> APPS[i][0] + (k > 1 ? ' ×' + k : '')); };
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = place(c), B = broken(c), many = M.length > shown + 2, L = many ? shown + 1 : M.length;
  for(let k = 0; k < L; k++){
    const rest = many && k===shown, m = M[k], hurt = m.in.filter(p=> isBroken(B, p.i, k)).length, all = hurt===m.in.length, two = L > 3, own = m.in.length===1;
    N.push(kPart('m' + k, 'app', rest ? `${M.length - shown} more` : own ? APPS[m.in[0].i][0] : (tight ? '' : 'Machine ') + (k + 1), ...(two ? kAt(3.9 + (k % 2)*3, -2.4 + (L > 5 ? 1.15 : 1.4)*k) : kAt(4.8, L===1 ? 0 : -1.8 + k*(L===2 ? 3.4 : 2.7))),
      Object.assign({small:L > 2 ? 1 : 0, low:k===L - 1 && L > 1 ? 1 : 0, tag:tight || rest || two && k < L - 1 || own && k < L - 1 && !hurt ? '' : hurt ? all ? 'Down' : `${APPS[m.in.find(p=> isBroken(B, p.i, k)).i][0]} fails` : own ? kPct(m.cpu/CORES) + ' busy' : `${m.in.length} programs`}, hurt ? {state:all ? 'dead' : 'over'} : {}))); E.push(['u', 'm' + k]); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), usd = v=> '$' + kN(v);
const PANELS = {
  full:(c, M)=>{ const P = place(c); return ['How busy is each?', kBars(P.slice(0, 6).map((m, k)=> [m.in.length===1 ? APPS[m.in[0].i][0] : 'Machine ' + (k + 1), m.cpu/CORES, kPct(m.cpu/CORES), '']).concat([['Could be', 1, '100%', 'good']])) + kRow('A month', usd(M.price), c.how==='own' ? 'bad' : 'good')]; },
  map:(c, M)=> ['Which runs where?', place(c).slice(0, 5).map((m, k)=> kRow('Machine ' + (k + 1), names(m).slice(0, 3).join(', ') + (names(m).length > 3 ? ' +' + (names(m).length - 3) : ''))).join('') + kRow('Busy', kPct(M.busy)) + kRow('Requests that fail', kPct(M.bad), M.bad > .001 ? 'bad' : 'good')],
  lib:(c)=> ['One library, two versions', kRow('Shop needs', 'version 2') + kRow('Photos needs', 'version 1') + kRow('Installed', c.how==='box' ? 'both, each in its box' : 'only version 2', c.how==='box' ? 'good' : 'bad') + kRow('Photos', c.how==='box' ? 'works' : 'does not start', c.how==='box' ? 'good' : 'bad') + kRow('Your own computer', c.how==='box' ? 'runs the same box' : 'is different again', c.how==='box' ? 'good' : 'bad')],
  fit:(c)=>{ const vm = Math.floor(GB/(1 + OS)), box = Math.floor(GB/1.05); return ['Small programs on one machine', kBars([['Virtual machines', vm, vm + '', '', c.how==='vm'], ['Containers', box, box + '', 'good', c.how==='box']]) + kRow('Each one brings', c.how==='vm' ? 'a whole system' : 'only its files') + kRow('Extra memory, VM', OS + ' GB each') + kRow('Starts: VM', 'in about a minute') + kRow('Starts: container', 'in about a second', 'good')]; },
  mem:(c, M)=> ['Reports eats memory', kRow('It asked for', APPS[5][3] + ' GB') + kRow('It takes', c.lim ? APPS[5][3] + ' GB, then stops' : 'all it can get', c.lim ? 'good' : 'bad') + kRow('Its neighbours', c.lim ? 'notice nothing' : 'crash, too', c.lim ? 'good' : 'bad') + kRow('Requests that fail', kPct(M.bad), M.bad > .05 ? 'bad' : 'good')],
  ask:(c)=> ['How much to ask for?', kBars([['3 times too much', 1], ['What it needs', 0]].map(([t, w])=>{ const M = like(c, {wide:w}); return [t, M.n, M.n + ' machines', w ? 'bad' : 'good', c.wide===w]; })) + kRow('Machines look', kPct(solve(c).asked) + ' full') + kRow('Really busy', kPct(solve(c).busy), c.wide ? 'bad' : 'good') + kRow('A month', usd(solve(c).price))],
  wall:()=> ['How thick is the wall?', kRow('A machine each', 'thickest') + kRow('Virtual machines', 'own system each') + kRow('Containers', 'share the system', 'warm') + kRow('A hole in it', 'reaches all of them', 'warm') + kRow('Strangers', 'virtual machines') + kRow('Your own programs', 'containers', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Each program', 'in its own box') + kRow('Built once', 'runs anywhere') + kRow('Has a limit', 'for memory and time') + kRow('Machines', M.n) + kRow('A month', usd(M.price), 'good')],
};
SD_LIVE.containers = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:8,
  cards:(c, M)=> [{k:'n', t:'Machines', v:M.n, fmt:v=> String(Math.round(v)), tone:''}, {k:'price', t:'A month', v:M.price, fmt:usd, tone:''}, {k:'busy', t:'Really busy', v:M.busy, fmt:kPct, tone:M.busy < .25 ? 'warm' : 'good'}, {k:'bad', t:'Requests that fail', v:M.bad, fmt:kPct, tone:M.bad > .001 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['how', 'The programs run', v=> ({own:'on a machine each', bare:'together, as they are', vm:'in virtual machines', box:'in containers'})[v]], ['leak', 'Reports', v=> v ? 'eats memory' : 'works'], ['lim', 'A limit for each', v=> v ? 'yes' : 'no'], ['wide', 'They ask for', v=> v ? '3 times too much' : 'what they need']], [['Machines', M=> M.n, String, true], ['A month', M=> M.price, usd, true], ['Fail', M=> M.bad, kPct, true]]),
  operate:{
    start:{how:'bare', leak:1, wide:1}, rps:[50, 600], rate:'Requests', panels:[['map', 'Where'], ['ask', 'Asked for'], ['mem', 'Memory'], ['fit', 'How many fit']],
    segs:[{k:'how', t:'The programs run', o:[['own', 'A machine each'], ['bare', 'Together'], ['vm', 'Virtual machines'], ['box', 'Containers']]}, {k:'lim', t:'A limit for each', when:S=> S.how==='box', o:[[0, 'No'], [1, 'Yes']]}, {k:'wide', t:'They ask for', o:[[1, '3 times too much'], [0, 'What they need']]}, {k:'leak', t:'Reports', o:[[0, 'Works'], [1, 'Eats memory']]}],
    fix(c){ if(c.how!=='box') c.lim = 0; return c; },
    why(c, M){
      const end = ` ${M.n} machines cost **${usd(M.price)}** a month and are **${kPct(M.busy)}** busy.`;
      if(c.how==='bare') return `Photos needs an old library that the others have replaced, so it does not start.${c.leak ? ' And Reports takes its neighbours down with it.' : ''} **${kPct(M.bad)}** of requests fail.`;
      if(c.leak && c.how==='box' && !c.lim) return `Every program has its own files now, but they still share the memory. Reports takes it all, and **${kPct(M.bad)}** of requests fail.`;
      return `${c.how==='own' ? 'Nobody disturbs anybody.' : c.how==='vm' ? 'Each program has a whole system of its own.' : 'Each program is in its own box.'}${c.leak ? ` Only Reports itself fails: ${kPct(M.bad)} of requests.` : ''}${end}${c.wide ? ' The programs ask for much more than they use.' : ''}`;
    },
    goals:[
      {text:'Get **Photos** running next to the others.', test:(c, M)=> c.how==='box' || c.how==='vm', win:'Each brings its own files, so they cannot quarrel.'},
      {text:'Reports eats memory. Keep failures **under 3%**.', test:(c, M)=> c.leak===1 && c.how!=='own' && M.bad < .03, win:'The one with the mistake is stopped, and only that one.'},
      {text:'Do it with **2 machines** or fewer, at 200 requests a second or more.', test:(c, M)=> c.rps >= 200 && c.leak===1 && M.bad < .03 && M.n <= 2, win:'Ask for what you need, and the packer can do its work.'}],
  },
};
}
