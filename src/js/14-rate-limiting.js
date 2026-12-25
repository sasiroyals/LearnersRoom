/* 14-rate-limiting.js: the live chapter "Rate limiting". Twenty apps ask politely, one robot does not. Every client has
   its own bucket (or window) and the limiter decides request by request; what gets through is counted. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kBusyOut, kCards, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 4, MS = 20, APPS = 20, CAP = W*1000/MS;
/* rps from all the apps together, bot requests a second from the robot, lim: limiter on, algo bucket or win (a fixed
   one-second window), rate a second and burst for each client, n limiters, share: they count together, by: who counts as
   one client (key: each app; ip: ten of the apps sit behind one office address) */
const base = {rps:60, bot:0, lim:0, algo:'bucket', rate:10, burst:20, n:1, share:1, by:'key'};
function limiter(c){
  const T = new Map();
  return (who, i, t)=>{ const k = who + (c.share ? '' : '|' + i); let b = T.get(k); if(!b) T.set(k, b = {n:c.burst, at:t, w:-1, used:0});
    if(c.algo==='win'){ const w = Math.floor(t/1000); if(b.w!==w){ b.w = w; b.used = 0; } return b.used < c.rate ? (b.used++, true) : false; }
    b.n = Math.min(c.burst, b.n + (t - b.at)/1000*c.rate); b.at = t; return b.n >= 1 ? (b.n--, true) : false; };
}
function run(c, n, seed, keep = true, open = false){
  let S, mem, ok; const all = c.rps + c.bot;
  return kPlay({n, rate:all, seed, keep, look:3, setup(s){ S = s.st('app', open ? 1e6 : W); mem = s.st('mem', 64); ok = limiter(c); },
    *make(r, s){ const robot = s.R() < c.bot/all, a = robot ? -1 : Math.floor(s.R()*APPS), u = robot ? 'bot' : 'u', i = Math.floor(s.R()*c.n), g = 'g' + i, who = robot ? 'bot' : c.by==='ip' && a < 10 ? 'office' : a, cls = robot ? 'up' : 'req';
      r.robot = robot; r.arr = s.t;
      if(!c.lim){ yield ['go', u, 'app', RTT/2, cls]; yield ['in', S, s.exp(MS), u, cls]; yield ['back', u, 'app', RTT/2]; return; }
      yield ['go', u, g, RTT/2, cls]; if(c.n > 1 && c.share){ yield ['go', g, 'mem', .4, 'ask']; yield ['back', g, 'mem', .4, 'ask']; }
      if(!ok(who, i, s.t)){ r.bad = 1; yield ['back', u, g, RTT/2, 'fail']; return; }
      r.in = s.t; yield ['go', g, 'app', .5, cls]; yield ['in', S, s.exp(MS), g, cls]; yield ['back', g, 'app', .5]; yield ['back', u, g, RTT/2]; }});
}
const part = (q, robot)=> q.filter(r=> !!r.robot===robot);
const solve = kKeep(c=>{
  const all = c.rps + c.bot, free = run(c, 24000, 7, false, true).slice(2400), good = part(free, false), bot = part(free, true), lost = a=> a.length ? a.filter(r=> r.bad).length/a.length : 0;
  const o = {goodLost:lost(good), botIn:c.bot*(1 - lost(bot)), botLost:lost(bot)}; o.load = c.rps*(1 - o.goodLost) + o.botIn; o.busy = o.load/CAP; o.cap = CAP;
  if(o.busy >= 1) return Object.assign(o, {stuck:true, out:CAP, bad:o.goodLost, all});
  const q = run(c, 24000, 7, false); return Object.assign(kStats(part(q, false), c.rps), o, {bad:o.goodLost, all});
});
/* the most a client can push through in any one second when it sends twenty a tenth of a second and picks its moment */
const worst = kKeep(c=>{ const ok = limiter(Object.assign({}, c, {share:1})), T = []; for(let i = 0; i < 2000; i++){ const t = 3500 + i*5; if(ok('x', 0, t)) T.push(t); } let m = 0; for(let i = 0, j = 0; i < T.length; i++){ while(T[i] - T[j] >= 1000) j++; m = Math.max(m, i - j + 1); } return m; });
function scene(c, tight){
  const N = [kPart('u', 'client', `${tight ? 'Apps' : 'Travel apps'} ×${APPS}`, 0, c.bot ? -1.5 : 0)], E = []; if(c.off) return {nodes:N, edges:E};
  const M = solve(c), x = c.lim ? 6.8 : 4.6; if(c.bot) N.push(kPart('bot', 'ext', tight ? 'Robot' : 'A runaway robot', 0, 1.7));
  if(!c.lim) (c.bot ? ['u', 'bot'] : ['u']).forEach(a=> E.push([a, 'app']));
  else for(let i = 0; i < c.n; i++){ const y = (i - (c.n - 1)/2)*2.4; N.push(kPart('g' + i, 'ratelimit', c.n===1 ? 'Rate limiter' : 'Limiter ' + (i + 1), 3.5 + y*.2, y, i ? {} : {tag:`${c.rate}/s each`})); (c.bot ? ['u', 'bot'] : ['u']).forEach(a=> E.push([a, 'g' + i])); E.push(['g' + i, 'app']); if(c.n > 1 && c.share) E.push(['g' + i, 'mem']); }
  if(c.lim && c.n > 1 && c.share) N.push(kPart('mem', 'cache', tight ? 'Counters' : 'Shared counters', 6.9, 2.6));
  N.push(kPart('app', 'app', 'Flight service', x, c.lim && c.n > 1 && c.share ? -.9 : 0, Object.assign({pips:1}, kLoad(M.busy)))); return {nodes:N, edges:E};
}
const PANELS = {
  who:(c, M)=> ['Who gets answers', kRow('Apps ask for', kN(c.rps) + '/s') + kRow('and are refused', kPct(M.goodLost), M.goodLost > .001 ? 'bad' : 'good') + kRow('The robot asks for', kN(c.bot) + '/s') + kRow('and gets', kN(M.botIn) + '/s', M.botIn > c.bot*.5 ? 'bad' : 'good')],
  grow:(c, M)=> ['If it stays like this', kGrow(M.load, CAP)],
  bucket:c=>{ /* one app: quiet, then eight at once, then steady */ const L = [], W2 = 210, H = 60; let b = c.burst, no = 0; for(let i = 0; i <= 60; i++){ b = Math.min(c.burst, b + c.rate*.05); const ask = i===12 ? 8 : i > 24 && i % 3===0 ? 1 : 0; for(let k = 0; k < ask; k++) if(b >= 1) b--; else no++; L.push(b); }
    return ['One app’s bucket over 3 seconds', `<svg viewBox="0 0 ${W2} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W2 - 4}"/><path class="ln" d="M${L.map((v, i)=> (4 + i/60*(W2 - 8)).toFixed(1) + ' ' + (H - 4 - v/Math.max(c.burst, 1)*(H - 12)).toFixed(1)).join('L')}"/><text x="${4 + .2*(W2 - 8)}" y="${H + 11}" text-anchor="middle">8 at once</text></svg>` + kRow('Holds', c.burst + (c.burst > 1 ? ' tokens' : ' token')) + kRow('Fills by', c.rate + ' a second') + kRow('Refused here', no, no ? 'bad' : 'good')]; },
  edge:c=> [`Most let through in any one second`, kBars([['bucket', 'Bucket of 1', 1], ['bucket', `Bucket of ${Math.max(c.burst, 2)}`, Math.max(c.burst, 2)], ['win', 'Fixed window', c.burst]].map(([algo, t, burst])=>{ const v = worst({algo, rate:c.rate, burst}); return [t, v, String(v), '', algo===c.algo && (algo==='win' || burst===c.burst)]; })) + kRow('The rule says', c.rate + ' a second')],
  many:(c, M)=> ['Limiters that count alone', kRow('Limiters', c.n) + kRow('Each allows', c.rate + '/s') + kRow('So one client can get', (c.share ? c.rate : c.n*c.rate) + '/s', c.share ? 'good' : 'bad') + kRow('The robot gets', kN(M.botIn) + '/s', c.share ? 'good' : 'bad')],
  sum:(c, M)=> ['The whole design', kRow('Apps refused', kPct(M.goodLost), 'good') + kRow('Robot refused', kPct(M.botLost), 'good') + kRow('Service busy', kPct(M.busy)) + kRow('99% of apps answered in', kMs(M.p99))],
};
SD_LIVE['rate-limiting'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'from the robot'], ['fail', 'refused: 429']],
  cards:(c, M)=> kCards(M, [{k:'bad', t:'Apps refused', v:M.goodLost, fmt:kPct, tone:M.goodLost > .001 ? 'bad' : 'good'}, kBusyCard(M.busy, 'Service busy')]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'The apps ask', v=> kN(v) + '/s'], ['bot', 'The robot asks', v=> kN(v) + '/s'], [c=> c.lim ? c.n : 0, 'Limiters'], [c=> c.lim ? c.algo : null, 'Counts with', v=> v==='win' ? 'a fixed window' : 'a bucket'], [c=> c.lim && c.algo!=='win' ? c.burst : null, 'Bucket holds'], ['share', 'Counters', v=> v ? 'shared' : 'each its own'], ['by', 'One client is', v=> v==='ip' ? 'an address' : 'an app key']], [kBusyOut, ['Apps refused', M=> M.goodLost, kPct, true], ['The robot gets', M=> M.botIn, v=> kN(v) + '/s', true], kP99]),
  operate:{
    start:{rps:60, bot:300, lim:0, burst:1}, rps:[10, 180], rate:'The apps ask', counts:[{k:'n', t:'Limiters', unit:'limiter', most:3, when:S=> S.lim}],
    segs:[{k:'bot', t:'The robot asks', o:[[0, 'Nothing'], [300, '300/s'], [3000, '3,000/s']]}, {k:'lim', t:'Rate limiter', o:[[0, 'Off'], [1, 'On']]}, {k:'rate', t:'Each client may ask', when:S=> S.lim, o:[[5, '5/s'], [10, '10/s'], [50, '50/s']]}, {k:'burst', t:'Burst allowed', when:S=> S.lim && S.algo!=='win', o:[[1, 'None'], [5, '5'], [20, '20']]},
      {k:'algo', t:'Count with', when:S=> S.lim, o:[['bucket', 'Token bucket'], ['win', 'Fixed window']]}, {k:'share', t:'The limiters count', when:S=> S.lim && S.n > 1, o:[[1, 'Together'], [0, 'Alone']]}, {k:'by', t:'One client is', when:S=> S.lim, o:[['key', 'An app key'], ['ip', 'An address']]}],
    panels:[['who', 'Who gets in'], ['bucket', 'Bucket'], ['edge', 'Edges']],
    why(c, M){
      if(M.stuck) return `The service can answer **${CAP}** a second and **${kN(M.load)}** reach it, ${kN(M.botIn)} of them from the robot. The polite apps wait in the same line.${c.lim ? ' The limit is too generous.' : ''}`;
      if(!c.lim) return c.bot ? 'The robot gets everything it asks for. Nothing stops it from asking for more.' : 'Everyone is polite, so nothing needs a limit. Until someone writes a loop with a bug.';
      if(c.by==='ip' && M.goodLost > .001) return `Ten apps work behind one office address, so they share one allowance of ${c.rate} a second. **${kPct(M.goodLost)}** of polite requests are refused.`;
      if(M.goodLost > .01) return `**${kPct(M.goodLost)}** of polite requests are refused. Apps ask in small bursts, and ${c.algo==='win' ? 'the window is full' : c.burst > 1 ? 'the bucket runs dry' : 'a bucket of one token allows none'}.`;
      return `Each client gets ${c.n > 1 && !c.share ? `${c.n} × ${c.rate}` : c.rate} a second. The robot asks for ${kN(c.bot)} and gets **${kN(M.botIn)}**; refusing the rest costs almost nothing. The service is ${kPct(M.busy)} busy.`;
    },
    goals:[
      {text:'Get the service under **70%** busy while the robot runs.', test:(c, M)=> c.bot > 0 && !M.stuck && M.busy < .7, win:'A cheap “no” at the door protects the expensive work inside.'},
      {text:'Now refuse **no polite app** while the robot still gets 12 a second or less.', test:(c, M)=> c.bot > 0 && !M.stuck && M.goodLost < .002 && M.botIn <= 12, win:'A bucket forgives a burst and still holds the average.'},
      {text:'Use **three limiters** and keep the robot at 12 a second or less.', test:(c, M)=> c.n===3 && c.lim===1 && c.bot > 0 && M.botIn <= 12 && M.goodLost < .002, win:'They must count together, or every limiter you add raises the limit.'},
      {text:'Refuse polite apps **by mistake**, without touching the limit or the burst.', test:(c, M)=> c.lim===1 && c.burst===20 && c.rate===10 && c.algo==='bucket' && M.goodLost > .02, win:'Many people can share one address. Limit what identifies a client.'}],
  },
};
}
