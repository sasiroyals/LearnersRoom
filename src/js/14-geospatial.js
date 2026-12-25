/* 14-geospatial.js: the live chapter "Geospatial indexes". 100,000 drivers stand in a town of 20 by 20 km, half of them near
   the centre. How many of them a search has to read, and whether it finds the nearest five, is counted on these points. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kBusyCard, kDiff, kDots, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 16, SIDE = 20, EACH = .01, BASE = .5, EVERY = 4, DISKW = .7, MEMW = .02, FULL = 60, ASK = 240;
/* n drivers; how: all, strip (sorted by latitude), cell (one cell), nine, split (cells that divide when full); live: positions
   arrive every 4 s and are kept nowhere (0), on disk or in memory */
const base = {rps:200, n:2000, how:'all', live:0};
const PT = (()=>{ const R = kRand(5), g = ()=> Math.sqrt(-2*Math.log(1 - R()))*Math.cos(2*Math.PI*R()), P = new Float32Array(200000 + ASK*2), clip = v=> Math.max(0, Math.min(SIDE - .001, v));
  for(let i = 0; i < P.length; i += 2){ const c = R() < .5; P[i] = c ? clip(10 + 2.5*g()) : R()*SIDE; P[i + 1] = c ? clip(10 + 2.5*g()) : R()*SIDE; } return P; })();
const rider = i=> [PT[200000 + i*2], PT[200001 + i*2]];
const cells = kKeep(({n})=>{ const C = Array.from({length:SIDE*SIDE}, ()=> []); for(let i = 0; i < n; i++) C[Math.floor(PT[2*i + 1])*SIDE + Math.floor(PT[2*i])].push(i); return C; });
/* a square that divides into four as long as more than FULL drivers are in it */
const tree = kKeep(({n})=>{ const cut = (x, y, s, I)=>{ if(I.length <= FULL || s < .02) return {x, y, s, I}; const h = s/2, K = [[], [], [], []]; I.forEach(i=> K[(PT[2*i] >= x + h ? 1 : 0) + (PT[2*i + 1] >= y + h ? 2 : 0)].push(i)); return {x, y, s, kids:K.map((k, j)=> cut(x + (j % 2)*h, y + (j > 1 ? h : 0), h, k))}; }; return cut(0, 0, SIDE, Array.from({length:n}, (_, i)=> i)); });
const leaf = (T, x, y)=>{ while(T.kids) T = T.kids[(x >= T.x + T.s/2 ? 1 : 0) + (y >= T.y + T.s/2 ? 2 : 0)]; return T; };
const touch = (T, a, b, c, d, out)=>{ if(T.x > c || T.y > d || T.x + T.s < a || T.y + T.s < b) return out; if(T.kids) T.kids.forEach(k=> touch(k, a, b, c, d, out)); else out.push(T); return out; };
function reads(c, x, y){
  if(c.how==='all') return null; if(c.how==='strip'){ const I = []; for(let i = 0; i < c.n; i++) if(Math.abs(PT[2*i + 1] - y) < 1) I.push(i); return I; }
  if(c.how==='split'){ const T = tree({n:c.n}), L = leaf(T, x, y); return touch(T, L.x - L.s*.6, L.y - L.s*.6, L.x + L.s*1.6, L.y + L.s*1.6, []).flatMap(t=> t.I); }
  const C = cells({n:c.n}), a = Math.floor(x), b = Math.floor(y), r = c.how==='nine' ? 1 : 0, I = []; for(let j = b - r; j <= b + r; j++) for(let i = a - r; i <= a + r; i++) if(i >= 0 && j >= 0 && i < SIDE && j < SIDE) I.push(...C[j*SIDE + i]); return I;
}
const five = (I, x, y)=>{ const B = [], V = []; for(const i of I){ const d = (PT[2*i] - x)**2 + (PT[2*i + 1] - y)**2; if(V.length===5 && d >= V[4]) continue; let k = V.length; while(k && V[k - 1] > d) k--; V.splice(k, 0, d); B.splice(k, 0, i); if(V.length > 5){ V.pop(); B.pop(); } } return B; };
/* what each of 240 riders makes it read, and whether the five nearest are among them */
const count = kKeep(({n, how})=>{ const c = {n, how}, N = []; let wrong = 0, ask = 0; for(let i = 0; i < ASK; i++){ const [x, y] = rider(i), I = reads(c, x, y); N.push(I ? I.length : n); if(how==='cell' || how==='split'){ ask++; const T = five(reads({n, how:'nine'}, x, y), x, y), G = five(I, x, y); if(T.some((v, j)=> v!==G[j])) wrong++; } }
  return {N, avg:N.reduce((a, b)=> a + b, 0)/ASK, most:Math.max(...N), least:Math.min(...N), wrong:ask ? wrong/ask : 0}; });
const writes = c=> c.live ? c.n/EVERY : 0, wms = c=> c.live==='mem' ? MEMW : DISKW;
function run(c, n, seed, keep = true){
  let D; const Q = count({n:c.n, how:c.how}).N, extra = c.live ? 6 : 0; return kPlay({n, rate:c.rps, seed, keep, look:3.5, setup(s){ D = s.st('geo', W); },
    *make(r, s){
      /* one dot of a driver stands for many positions */
      if(extra) for(let i = 0; i < 2; i++) s.side(function*(){ yield s.R()*8; yield ['go', 'dr', 'geo', 2, 'up', 9]; yield ['in', D, writes(c)*wms(c)/c.rps/2, 'dr', 'up']; });
      yield ['go', 'u', 'app', RTT/2]; yield ['go', 'app', 'geo', .5, 'ask']; yield ['in', D, BASE + Q[Math.floor(s.R()*ASK)]*EACH, 'app', 'ask']; yield ['back', 'app', 'geo', .5]; yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const K = count({n:c.n, how:c.how}), ms = BASE + K.avg*EACH, ask = c.rps*ms/1000/W, wr = writes(c)*wms(c)/1000/W, busy = ask + wr, o = {K, ms, ask, wr, busy, wrong:K.wrong, cap:(1 - wr)/(ms/1000/W), bad:0}; if(busy >= 1) return Object.assign(o, {stuck:true, out:c.rps/busy});
  return Object.assign(kStats(run(c, 9000, 7, false).filter(r=> !r.bg), c.rps), o);
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Riders', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), mem = c.live==='mem';
  N.push(kPart('app', 'app', tight ? 'Taxi' : 'Taxi app', 3.2, 0), kPart('geo', mem ? 'cache' : 'sql', tight ? 'Drivers' : `${kN(c.n)} positions`, 6.9, 0, kLoad(M.busy))); E.push(['u', 'app'], ['app', 'geo']);
  if(c.live){ N.push(kPart('dr', 'client', tight ? 'Cars' : 'Drivers', ...kAt(4.2, 1.7), {small:1, low:1, tag:tight ? '' : kN(writes(c)) + '/s'})); E.push(['dr', 'geo']); } return {nodes:N, edges:E};
}
/* the map: a part of the town, some of the drivers, what one search reads, and the rider */
function map(c, far){
  const w = 210, h = 112, X0 = 3, Y0 = 6.2, k = w/14, [x, y] = far ? [4.4, 7.5] : [9.55, 9.72], n = c.n, step = Math.max(1, Math.floor(n/1400)), px = v=> ((v - X0)*k).toFixed(1), py = v=> ((v - Y0)*k).toFixed(1), I = new Set(reads(c, x, y) || []); let s = '', b = '';
  const box = (a, d, e, f)=> `<rect class="area" x="${px(a)}" y="${py(d)}" width="${(e*k).toFixed(1)}" height="${(f*k).toFixed(1)}"/>`;
  if(c.how==='strip') b = box(X0, y - 1, 14, 2); else if(c.how==='cell') b = box(Math.floor(x), Math.floor(y), 1, 1); else if(c.how==='nine') b = box(Math.floor(x) - 1, Math.floor(y) - 1, 3, 3); else if(c.how==='all') b = box(X0, Y0, 14, h/k);
  if(c.how==='cell' || c.how==='nine'){ for(let i = X0; i <= X0 + 14; i++) s += `<path class="ax" d="M${px(i)} 0V${h}"/>`; for(let j = 7; j < Y0 + h/k; j++) s += `<path class="ax" d="M0 ${py(j)}H${w}"/>`; }
  if(c.how==='split'){ const T = tree({n}), L = leaf(T, x, y); touch(T, X0, Y0, X0 + 14, Y0 + h/k, []).forEach(t=>{ if(t.s >= .3) s += `<rect class="cell" x="${px(t.x)}" y="${py(t.y)}" width="${(t.s*k).toFixed(1)}" height="${(t.s*k).toFixed(1)}"/>`; }); b = box(L.x - L.s*.6, L.y - L.s*.6, L.s*2.2, L.s*2.2); }
  for(let i = 0; i < n; i += step){ const a = PT[2*i], d = PT[2*i + 1]; if(a > X0 && a < X0 + 14 && d > Y0 && d < Y0 + h/k) s += `<circle class="${c.how==='all' || I.has(i) ? 'in' : 'dot'}" cx="${px(a)}" cy="${py(d)}" r="1.1"/>`; }
  return `<svg viewBox="0 0 ${w} ${h}" class="st-plot st-map">${b}${s}<circle class="me" cx="${px(x)}" cy="${py(y)}" r="4"/></svg>`;
}
const WAY = {all:'Everybody', strip:'A strip', cell:'One cell', nine:'Nine cells', split:'Cells that divide'}, like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  map:(c, M)=> [c.how==='all' ? 'It reads everybody' : c.how==='strip' ? 'Everybody between two latitudes' : c.how==='cell' ? 'Only your cell' : c.how==='nine' ? 'Your cell and the eight around it' : 'Small cells where many are', map(c) + kRow('Drivers read', kN(M.K.avg), M.stuck ? 'bad' : 'good') + kRow('One search', kMs(M.ms), M.stuck ? 'bad' : 'good')],
  ways:(c)=> ['Drivers read for one search', kBars(['all', 'strip', 'nine', 'split'].map(h=>{ const X = like(c, {how:h, live:0}); return [WAY[h], X.K.avg, kN(X.K.avg), X.stuck ? 'bad' : 'good', h===c.how]; })) + kRow('One takes', '0.01 ms')],
  edge:(c, M)=> ['The five nearest', map(c) + kRow('Not all in your cell', kPct(count({n:c.n, how:'cell'}).wrong), c.how==='cell' ? 'bad' : '') + kRow('Wrong answers now', kPct(M.wrong), M.wrong > .01 ? 'bad' : 'good')],
  dense:(c, M)=> ['Centre and suburb', kBars([['Most', M.K.most], ['On average', M.K.avg], ['Fewest', M.K.least]].map(([t, v])=> [t, v, kN(v), v > 6000 ? 'bad' : ''])) + kRow('Slowest search', kMs(BASE + M.K.most*EACH), M.K.most > 6000 ? 'bad' : 'good') + kRow('Slowest 1% over', kMs(M.p99))],
  live:(c, M)=> ['Every driver, every 4 seconds', kRow('New positions', kN(writes(c)) + '/s') + kRow('Searches', kN(c.rps) + '/s') + kRow('One position', wms(c) + ' ms', c.live==='mem' ? 'good' : 'bad') + kRow('Busy with positions', kPct(M.wr), M.wr > .5 ? 'bad' : 'good') + kRow('Busy with searches', kPct(M.ask))],
  sum:(c, M)=> ['The whole design', kRow('Drivers', kN(c.n)) + kRow('Read for one search', kN(M.K.avg), 'good') + kRow('Positions', c.live==='mem' ? 'in memory' : 'on disk') + kRow('Busy', kPct(M.busy)) + kRow('Could answer', kN(M.cap) + '/s', 'good')],
};
SD_LIVE.geospatial = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'who is near?'], ['up', 'new positions']], slow:14,
  cards:(c, M)=> [{k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'read', t:'Drivers read', v:M.K.avg, fmt:kN, tone:M.stuck && !c.live ? 'bad' : ''}, kBusyCard(M.busy, 'Database busy'), {k:'wrong', t:'Nearest not found', v:M.wrong, fmt:kPct, tone:M.wrong > .01 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Searches', v=> kN(v) + '/s'], ['n', 'Drivers', v=> kN(v)], ['how', 'It reads', v=> WAY[v].toLowerCase()], ['live', 'New positions go', v=> v===0 ? 'nowhere yet' : v==='mem' ? 'into memory' : 'to the disk']], [['Drivers read', M=> M.K.avg, kN, true], ['Busy', M=> M.busy, kPct, true], ['Nearest not found', M=> M.wrong, kPct, true], kP99]),
  operate:{
    start:{n:100000}, rps:[50, 5000], rate:'Searches', panels:[['map', 'The map'], ['dense', 'Centre, suburb'], ['ways', 'Compare']],
    segs:[{k:'n', t:'Drivers', o:[[2000, '2,000'], [20000, '20,000'], [100000, '100,000']]}, {k:'how', t:'It reads', o:[['all', 'All'], ['strip', 'A strip'], ['cell', 'One cell'], ['nine', 'Nine'], ['split', 'Dividing']]}, {k:'live', t:'New positions go', o:[[0, 'Nowhere'], ['disk', 'To the disk'], ['mem', 'Into memory']]}],
    why(c, M){
      if(M.wr >= .5) return `${kN(writes(c))} positions a second are written to disk, ${kMs(wms(c))} each. That alone keeps the database **${kPct(M.wr)}** busy. A position is old after four seconds: it does not have to survive a crash.`;
      if(M.stuck) return `One search reads **${kN(M.K.avg)}** drivers on average, and that takes ${kMs(M.ms)}. ${c.how==='strip' ? 'A strip is narrow, but it goes across the whole town.' : c.how==='all' ? 'Nearly all of them are far away.' : 'In the centre the cells are full.'}`;
      if(M.wrong > .01) return `Riders near the edge of a cell have near drivers **just across the line**. ${kPct(M.wrong)} of searches do not get the true five nearest.`;
      return `One search reads **${kN(M.K.avg)}** drivers, ${kN(M.K.most)} at most, and the database is ${kPct(M.busy)} busy.`;
    },
    goals:[
      {text:'Serve 200 searches among 100,000 drivers, and always find the **nearest**.', test:(c, M)=> c.n===100000 && c.rps >= 200 && !M.stuck && M.wrong < .001, win:'Nine cells instead of the whole town.'},
      {text:'Now let every driver send a **position every 4 seconds**.', test:(c, M)=> c.n===100000 && c.live!==0 && !M.stuck && M.busy < .8, win:'Memory takes what would drown a disk.'},
      {text:'Serve **2,000** searches a second on top.', test:(c, M)=> c.n===100000 && c.live!==0 && c.rps >= 2000 && !M.stuck, win:'Cells that divide keep every search small.'}],
  },
};
}
