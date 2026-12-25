/* 14-network-security.js: the live chapter "Network security". A shop is hit by a flood of useless requests. Each layer in front of it
   sees every single one and stops what it can; what gets through takes up the same servers the buyers need. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, REAL = 100, W = 20, WORK = 40, CAP = W*1000/WORK, PER = 5, WRONG = .03, PATIENCE = 1000, MACHINES = 12;
/* flood: useless requests a second; from: how many addresses they come from; lim: at most 5 a second from one address; edge: a
   filter far out knows what useless requests look like, 'mild' or 'strict'; priv: the database has no public address; seg: each
   machine only talks to those it needs; in_: somebody is inside one server */
const base = {rps:REAL, flood:0, from:50, lim:0, edge:'', priv:0, seg:0, in_:0};
const CATCH = {'':0, mild:.97, strict:.999}, HONEST = {'':0, mild:.001, strict:WRONG};
/* what is left of the flood after each layer */
function sift(c){ const e = c.flood*(1 - CATCH[c.edge]), l = c.lim ? Math.min(e, c.from*PER) : e; return {edge:c.flood - e, lim:e - l, left:l}; }
function run(c, n, seed, keep = true){
  let A; const all = c.rps + c.flood, F = sift(c), pass = c.flood ? (c.lim ? F.left/Math.max(1e-9, c.flood*(1 - CATCH[c.edge])) : 1) : 1;
  return kPlay({n, rate:all, seed, keep, look:8, setup(s){ A = s.st('app', W); },
    *make(r, s){
      const junk = s.R() >= c.rps/all, who = junk ? 'bots' : 'u'; if(junk) r.bg = 1; const fly = junk ? 'fail' : 'req'; let from = who;
      if(c.edge){ yield ['go', who, 'edge', RTT/4, fly]; from = 'edge'; if(s.R() < (junk ? CATCH : HONEST)[c.edge]){ r.t3 = s.t; if(!junk){ r.bad = 1; r.wrong = 1; yield ['back', who, 'edge', RTT/4, 'wait']; } return; } }
      yield ['go', from, 'lb', RTT/4, fly]; if(c.lim && junk && s.R() >= pass) return;
      yield ['go', 'lb', 'app', RTT/4, fly]; let on = 0; s.at(s.t + PATIENCE, ()=>{ if(!on) A.q.forEach(x=>{ if(x.r===r) x.gone = 1; }); });
      if(A.q.length > 400){ r.bad = 1; yield ['back', 'lb', 'app', RTT/4, 'fail']; return; }   /* the line is full */
      yield ['take', A, 'lb']; on = 1; yield s.exp(WORK); s.free(A); if(junk) return;
      yield ['back', 'lb', 'app', RTT/4]; yield ['back', from, 'lb', RTT/4]; if(c.edge) yield ['back', 'u', 'edge', RTT/4];
    }});
}
const reach = c=> c.seg ? c.priv ? 2 : 3 : MACHINES;
const solve = kKeep(c=>{ const F = sift(c), busy = (c.rps*(1 - HONEST[c.edge]) + F.left)/CAP, q = run(c, Math.min(26000, Math.round((c.rps + c.flood)*12)), 7, false).filter(r=> r.bg!==1); return Object.assign(kStats(q, c.rps), {busy, sift:F, wrong:HONEST[c.edge], reach:reach(c), tries:c.priv ? 0 : 1, cap:CAP}); });
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), L = kLoad(M.busy);
  if(c.flood) N.push(kPart('bots', 'client', tight ? 'Flood' : `Flood, ${kN(c.from)} addresses`, ...kAt(0, 3.6), {state:'over', low:1, tag:kN(c.flood) + '/s'}));
  const x = c.edge ? 6 : 4.2; if(c.edge){ N.push(kPart('edge', 'firewall', tight ? 'Filter' : 'Filter', ...kAt(3, .9), {tag:tight ? '' : c.edge==='strict' ? 'Strict' : ''})); E.push(['u', 'edge']); if(c.flood) E.push(['bots', 'edge']); }
  N.push(kPart('lb', c.lim ? 'ratelimit' : 'lb', c.lim ? tight ? 'Limit' : '5/s each' : tight ? 'LB' : 'Load balancer', ...kAt(x, -.2))); if(c.edge) E.push(['edge', 'lb']); else { E.push(['u', 'lb']); if(c.flood) E.push(['bots', 'lb']); }
  N.push(kPart('app', 'app', 'Shop', ...kAt(x + 2.6, -1.2), c.in_ ? {state:'over', tag:tight ? 'Inside' : 'Somebody is inside'} : tight && M.busy < 1 ? {} : L), kPart('db', 'sql', tight ? 'Orders' : 'Orders', ...kAt(x + (c.edge ? 2.9 : 3.6), 2), {low:1, small:1, state:c.priv ? 'ok' : 'warm', tag:tight ? '' : c.priv ? 'Only for the shop' : 'Open to all'})); E.push(['lb', 'app'], ['app', 'db']);
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pc = v=> v > 0 && v < .1 ? (v*100).toFixed(1) + '%' : kPct(v);
const PANELS = {
  doors:(c)=> ['Who can be reached from outside?', kRow('Load balancer', 'everybody') + kRow('Shop', c.priv ? 'load balancer only' : 'everybody', c.priv ? 'good' : 'bad') + kRow('Orders', c.priv ? 'shop only' : 'everybody', c.priv ? 'good' : 'bad') + kRow('Strangers can try', c.priv ? '1 door' : '3 doors', c.priv ? 'good' : 'bad') + kRow('4 billion addresses', 'scanned in an hour')],
  flood:(c, M)=> ['Who gets the servers?', kBars([['Buyers', c.rps*(1 - M.wrong)], ['Flood', M.sift.left]].map(([t, v], i)=> [t, v, kN(v) + '/s', i && v > CAP ? 'bad' : 'good'])) + kRow('The shop can do', kN(CAP) + '/s') + kRow('Shop is', kPct(M.busy) + ' busy', M.busy >= 1 ? 'bad' : 'good') + kRow('Buyers that fail', pc(M.bad), M.bad > .01 ? 'bad' : 'good')],
  sift:(c, M)=> ['Where the flood stops', kBars([['Arrives', c.flood, ''], ['After the filter', c.flood - M.sift.edge, ''], ['After the limit', M.sift.left, M.sift.left > CAP ? 'bad' : 'good']].map(([t, v, tone])=> [t, v, kN(v) + '/s', tone])) + kRow('Addresses', kN(c.from)) + kRow('Each one sends', (c.flood/c.from).toFixed(1) + '/s') + kRow('Limit for each', c.lim ? PER + '/s' : 'none')],
  strict:(c)=> ['How strict?', ['mild', 'strict'].map(e=>{ const X = like(c, {edge:e}); return kRow(e==='mild' ? 'Mild: flood left' : 'Strict: flood left', kN(X.sift.left) + '/s', X.sift.left > CAP ? 'bad' : 'good') + kRow(e==='mild' ? 'Mild: buyers stopped' : 'Strict: buyers stopped', pc(X.wrong), X.wrong > .01 ? 'bad' : 'good'); }).join('') + kRow('Now', c.edge || 'no filter')],
  inside:(c, M)=> ['Somebody is in the shop server', kBars([['All may talk to all', 0], ['Only who must', 1]].map(([t, seg])=> [t, reach(Object.assign({}, c, {seg})), reach(Object.assign({}, c, {seg})) + ' machines', seg ? 'good' : 'bad', c.seg===seg])) + kRow('Machines in all', MACHINES) + kRow('Pay and staff data', c.seg ? 'not reachable' : 'reachable', c.seg ? 'good' : 'bad')],
  sum:(c, M)=> ['The whole design', kRow('Far out', 'filter the flood') + kRow('At the door', 'limit per address') + kRow('Shop, orders', 'no public address') + kRow('Inside', 'talk only if you must') + kRow('Buyers that fail', pc(M.bad), 'good')],
};
SD_LIVE['network-security'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['fail', 'flood']], slow:c=> c.flood ? 20 : 8,
  cards:(c, M)=> [Object.assign(kFailCard(M.bad), {t:'Buyers that fail', fmt:pc, tone:M.bad > .01 ? 'bad' : 'good'}), {k:'p99', t:'Slowest 1% over', v:M.p99, fmt:v=> isFinite(v) ? kMs(v) : '–', tone:M.p99 > 500 ? 'bad' : ''}, {k:'busy', t:'Shop busy', v:M.busy, fmt:kPct, tone:M.busy >= .9 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}, {k:'reach', t:'A break-in reaches', v:M.reach, fmt:v=> Math.round(v) + ' machines', tone:c.seg ? 'good' : c.in_ ? 'bad' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Buyers', v=> kN(v) + '/s'], ['flood', 'Useless requests', v=> v ? kN(v) + '/s' : 'none'], [c=> c.flood ? c.from : null, 'They come from', v=> kN(v) + ' addresses'], ['lim', 'A limit for each address', v=> v ? PER + '/s' : 'none'], ['edge', 'A filter far out', v=> v || 'none'], ['priv', 'Shop and orders', v=> v ? 'cannot be reached from outside' : 'are open to all'], ['seg', 'Machines inside', v=> v ? 'talk only if they must' : 'may all talk'], ['in_', 'An intruder', v=> v ? 'is in the shop server' : 'is not inside']], [kFail, ['Shop busy', M=> M.busy, kPct, true], ['A break-in reaches', M=> M.reach, v=> v + ' machines', true]]),
  operate:{
    start:{flood:2000}, rps:[20, 300], rate:'Buyers', panels:[['flood', 'The servers'], ['sift', 'Layer by layer'], ['strict', 'How strict'], ['inside', 'A break-in'], ['doors', 'The doors']],
    segs:[{k:'flood', t:'Useless requests', o:[[0, 'None'], [2000, '2,000/s'], [6000, '6,000/s']]}, {k:'from', t:'They come from', when:S=> S.flood, o:[[50, '50 addresses'], [5000, '5,000 addresses']]}, {k:'lim', t:'A limit for each address', o:[[0, 'None'], [1, '5/s']]}, {k:'edge', t:'A filter far out', o:[['', 'None'], ['mild', 'Mild'], ['strict', 'Strict']]}, {k:'priv', t:'Shop and orders', o:[[0, 'Open to all'], [1, 'Not public']]}, {k:'seg', t:'Machines inside', o:[[0, 'All may talk'], [1, 'Only who must']]}],
    why(c, M){
      if(M.busy >= 1) return c.lim ? `${kN(c.from)} addresses, and each sends only ${(c.flood/c.from).toFixed(1)} a second. **The limit sees nothing wrong**, and ${kN(M.sift.left)} useless requests a second reach the shop.` : `The shop can do ${kN(CAP)} a second. ${kN(M.sift.left)} useless requests take nearly all of that, and **${kPct(M.bad)}** of buyers get nothing.`;
      if(M.wrong > .01) return `The flood is gone, but the strict filter also stops **${pc(M.wrong)}** of real buyers. They see a wall and leave.`;
      if(!c.flood) return c.priv ? 'Only the load balancer has a public address. Everything else can be reached only by the one in front of it.' : 'All is well today. But every machine has a public address, and strangers knock on all of them.';
      return `${kN(c.flood - M.sift.left)} of ${kN(c.flood)} useless requests stop before the shop. It is **${kPct(M.busy)}** busy, and buyers notice nothing.`;
    },
    goals:[
      {text:'Stop the flood from **50 addresses** at the door.', test:(c, M)=> c.flood >= 2000 && c.lim===1 && !c.edge && M.bad < .01, win:'Who asks too often has to wait.'},
      {text:'Now it comes from **5,000 addresses**. Stop it without losing buyers.', test:(c, M)=> c.flood >= 2000 && c.from >= 5000 && M.bad < .01, win:'It has to be stopped far away from your door.'},
      {text:'Let a break-in reach **as few machines** as possible.', test:(c, M)=> M.reach <= 2, win:'One lost machine is bad. Twelve are the end.'}],
  },
};
}
