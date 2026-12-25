/* 14-rate-limiter.js: the live design "Rate limiter". A million customers and one script gone wild, counted at the door by many
   gateways at once. What the script gets through is played out request by request against the same bucket. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, GATE = 100000, STORE = 100000, API = 50000, LIMIT = 100, BURST = 100, HOP = .5, BOT = 40000;
/* rps from everybody; bot: the script runs; way: '' no limit, own (each gateway counts for itself), read (shared, read then write),
   atom (shared, in one move); n gateways, k shards of the counter store, api: servers behind; pre: a gateway remembers who is
   blocked; dead: the store is gone; open: what happens then */
const base = {rps:30000, bot:0, way:'', n:1, k:1, api:1, pre:0, dead:0, open:1};
/* a second of the script against a bucket of 100 that gains 100 a second: how many get through */
const through = kKeep(c=>{
  if(!c.way) return BOT; const R = kRand(5), one = ()=> ({n:BURST, at:0}), B = Array.from({length:c.way==='own' ? c.n : 1}, one), late = []; let t = 0, got = 0;
  const now = (b, t)=> Math.min(BURST, b.n + (t - b.at)*LIMIT);
  while(t < 5){ t += -Math.log(1 - R())/BOT; const b = B[Math.floor(R()*B.length)];
    if(c.way==='read'){ while(late.length && late[0][0] <= t){ const [, v] = late.shift(); b.n = v; b.at = t; } const v = now(b, t); if(v >= 1){ got += t > 1 ? 1 : 0; late.push([t + 2*HOP/1000, v - 1]); } }
    else { const v = now(b, t); if(v >= 1){ got += t > 1 ? 1 : 0; b.n = v - 1; b.at = t; } } }
  return got/4;
});
const shared = c=> c.way==='read' || c.way==='atom';
const load = c=>{
  const all = c.rps + (c.bot ? BOT : 0), blind = shared(c) && c.dead, pass = !c.bot ? 0 : blind ? (c.open ? BOT : 0) : through({way:c.way, n:c.n});
  const know = c.pre && c.bot ? Math.min(BOT, LIMIT*4) : c.bot ? BOT : 0, hot = shared(c) && !c.dead ? (c.rps/c.k + know)/STORE : 0, cold = shared(c) && !c.dead ? c.rps/c.k/STORE : 0;
  const good = blind && !c.open ? 0 : c.rps;
  return {all, pass, hot, cold, api:(good + pass)/(c.api*API), gate:all/(c.n*GATE), good, shut:blind && !c.open ? 1 : 0, stop:c.bot ? 1 - pass/BOT : 0};
};
const thin = c=> Math.max(1, Math.round((c.rps + (c.bot ? BOT : 0))/1500));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1, W = 8, wait = (S, ms)=> ms*z; let gw, st, hot, api, tok = 0, seen = 0;
  return kPlay({n, rate:L.all/z, seed, keep, look:7,
    setup(s){ gw = s.st('gw', W); st = s.st('st', W); hot = s.st(c.k > 1 ? 'hot' : 'st', W); api = s.st('api', W); if(c.k===1) hot = st; },
    *make(r, s){
      const bot = c.bot && s.R() < BOT/L.all, u = bot ? 'bot' : 'u', cls = bot ? 'up' : 'req'; r.bg = bot ? 1 : undefined;
      yield ['go', u, 'gw', RTT/2, cls]; yield ['in', gw, wait(gw, s.exp(W*1000/(c.n*GATE))), u, cls];
      const ok = !bot ? !L.shut : s.R() < L.pass/BOT;
      if(shared(c) && !(bot && c.pre && !ok && s.R() > .01)){
        if(c.dead){ yield 2; } else { const S = bot && c.k > 1 ? hot : st; for(let i = 0; i < (c.way==='read' ? 2 : 1); i++){ yield ['go', 'gw', S.id, HOP, bot ? 'up' : 'ask']; yield ['in', S, wait(S, s.exp(W*1000/(S===hot || c.k===1 ? STORE : STORE*(c.k - 1))/(c.way==='read' ? 2 : 1))), 'gw', bot ? 'up' : 'ask']; yield ['back', 'gw', S.id, HOP]; } }
      }
      if(!ok){ if(!bot) r.bad = 1; yield ['back', u, 'gw', RTT/2, 'fail']; return; }
      yield ['go', 'gw', 'api', 1, cls]; yield ['in', api, wait(api, s.exp(W*1000/(c.api*API))), 'gw', cls]; yield 8; yield ['back', 'gw', 'api', 1]; yield ['back', u, 'gw', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const L = load(c), busy = Math.max(L.gate, L.hot, L.api), at = L.gate >= 1 ? 'gate' : L.hot >= 1 ? 'st' : 'api', o = Object.assign(L, {busy, at});
  if(busy >= 1) return Object.assign(o, {stuck:true, out:(at==='gate' ? L.all : at==='st' ? L.hot*STORE : (L.good + L.pass))/busy, come:at==='st' ? L.hot*STORE : at==='gate' ? L.all : L.good + L.pass, bad:0});
  const S = kStats(run(c, 24000, 7, false), L.all); return Object.assign(S, o);
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Customers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), quiet = (v, l)=> Object.assign(kLoad(v), v < .7 || tight && v < .9 ? {tag:''} : {}, l);
  N.push(kPart('gw', 'gateway', c.n > 1 ? `Gateway ×${c.n}` : 'Gateway', ...kAt(3.4, 0), Object.assign({n:Math.min(5, c.n)}, quiet(M.gate)))); E.push(['u', 'gw']);
  if(c.bot){ N.push(kPart('bot', 'client', 'The script', ...kAt(.4, 2.5), {low:1, small:1, tag:tight ? '' : kN(BOT) + '/s'})); E.push(['bot', 'gw']); }
  N.push(kPart('api', 'app', c.api > 1 ? `API ×${c.api}` : 'API servers', ...kAt(7, 0), Object.assign({n:Math.min(6, c.api + 1)}, kLoad(M.api)))); E.push(['gw', 'api']);
  if(shared(c)){ const dead = c.dead ? {state:'dead', tag:'Down', down:3} : null, two = c.k > 1;
    N.push(kPart('st', 'cache', two ? `Counters ×${c.k - 1}` : 'Counters', ...kAt(two ? 5 : 5.2, -2.3), dead || (two ? quiet(M.cold, {n:4}) : quiet(M.hot)))); E.push(['gw', 'st']);
    if(two){ N.push(kPart('hot', 'cache', 'Script’s shard', ...kAt(3.6, 2.6), Object.assign({low:1, small:1}, c.dead ? {state:'dead', tag:'Down'} : kLoad(M.hot)))); E.push(['gw', 'hot']); } }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), WAY = {'':'nobody', own:'each gateway alone', read:'together: read, write', atom:'together, in one move'};
const PANELS = {
  who:(c, M)=> ['Who is asking', kBars([['Everybody else', c.rps, kN(c.rps) + '/s'], ['One script', c.bot ? BOT : 0, c.bot ? kN(BOT) + '/s' : 'quiet', 'bad']]) + kRow('The API can do', kN(c.api*API) + '/s') + kRow('It is asked', kN(M.good + M.pass) + '/s', M.api >= 1 ? 'bad' : 'good')],
  grow:(c, M)=> [M.at==='st' ? 'The counters, if it stays like this' : 'The API, if it stays like this', kGrow(M.come, M.out)],
  bucket:(c, M)=> ['A bucket for each customer', kRow('Holds', BURST + ' tokens') + kRow('Fills up by', LIMIT + ' a second') + kRow('A request takes', '1 token') + kRow('No token left', '429, try later') + kRow('The script gets', kN(M.pass) + '/s', M.pass < LIMIT*1.2 ? 'good' : 'bad') + kRow('Turned away', M.stop > .97 && M.stop < 1 ? (M.stop*100).toFixed(2) + '%' : kPct(M.stop))],
  ways:(c, M)=> ['What the script gets, for a limit of 100', kBars([['Each alone', 'own'], ['Read, write', 'read'], ['In one move', 'atom']].map(([t, w])=>{ const v = through({way:w, n:c.n}); return [t, v, kN(v) + '/s', v < LIMIT*1.2 ? 'good' : 'bad', c.way===w]; })) + kRow('Gateways', c.n)],
  shard:(c, M)=> ['The counter store', kRow('One shard can count', kN(STORE) + '/s') + kRow('Shards', c.k) + kRow('Script’s shard', kPct(M.hot) + ' busy', M.hot >= 1 ? 'bad' : 'good') + kRow('The others', c.k > 1 ? kPct(M.cold) + ' busy' : 'none') + kRow('A customer always', 'the same shard')],
  pre:(c, M)=> ['Remember who is blocked', kBars([['Ask every time', BOT, kN(BOT) + '/s', 'bad', !c.pre], ['Remember it', LIMIT*4, kN(LIMIT*4) + '/s', 'good', !!c.pre]]) + kRow('Script’s shard', kPct(M.hot) + ' busy', M.hot >= 1 ? 'bad' : 'good') + kRow('Kept for', 'a few milliseconds')],
  down:(c, M)=> ['Nobody can count now', kRow('Wait for an answer', '2 ms at most') + kRow('Let all through', c.open ? 'chosen' : 'no', c.open ? 'good' : '') + kRow('Turn all away', c.open ? 'no' : 'chosen', c.open ? '' : 'bad') + kRow('Customers served', kPct(M.good/c.rps), M.good ? 'good' : 'bad') + kRow('The script gets', kN(M.pass) + '/s', M.pass > 1000 ? 'bad' : 'good') + kRow('API busy', M.stuck ? 'too much' : kPct(M.api), M.api >= 1 ? 'bad' : '')],
  sum:(c, M)=> ['The whole design', kRow('Requests', kN(M.all) + '/s', 'good') + kRow('The script gets', kN(M.pass) + '/s', 'good') + kRow('Counted', WAY[c.way]) + kRow('Counter shards', c.k) + kRow('Added to a request', '≈ 1 ms') + kRow('Store down', c.open ? 'let through' : 'turn away')],
};
SD_LIVE['rate-limiter'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:30, thin, legend:[['up', 'from the script'], ['fail', 'turned away'], ['ask', 'counts one']], warm:()=> 90,
  cards:(c, M)=> [{k:'p99', t:M.stuck ? 'Customers wait' : 'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : '–', tone:M.stuck ? 'bad' : ''}, {k:'all', t:'At the door', v:M.all, fmt:v=> kN(v) + '/s', tone:''}, {k:'pass', t:'Script gets', v:M.pass, fmt:v=> kN(v) + '/s', tone:!c.bot ? '' : M.pass < LIMIT*1.2 ? 'good' : 'bad'}, {k:'api', t:'API busy', v:M.api, fmt:kPct, tone:M.api >= 1 ? 'bad' : M.api > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Customers ask', v=> kN(v) + '/s'], ['bot', 'The script', v=> v ? 'running wild' : 'quiet'], ['way', 'Who counts', v=> WAY[v]], ['n', 'Gateways'], ['api', 'API servers', v=> '×' + v], [c=> shared(c) ? c.k : null, 'Counter shards'], [c=> shared(c) ? c.pre : null, 'Blocked customers', v=> v ? 'are remembered' : 'are counted'], [c=> shared(c) ? c.dead : null, 'Counter store', v=> v ? 'down' : 'works'], [c=> c.dead ? c.open : null, 'Without counters', v=> v ? 'let all in' : 'turn all away']],
    [['The script gets', M=> M.pass, v=> kN(v) + '/s', true], ['API busy', M=> M.api, kPct, true], ['Busiest counter', M=> M.hot || null, kPct, true], kP99]),
  operate:{
    start:{bot:1, way:'own', n:10, api:30, rps:300000}, rps:[10000, 1000000], rate:'Customers ask', counts:[{k:'k', t:'Counter shards', most:16, when:S=> S.way==='read' || S.way==='atom'}], panels:[['ways', 'Who counts'], ['shard', 'Counters'], ['bucket', 'The bucket'], ['down', 'Store down']],
    segs:[{k:'bot', t:'The script', o:[[0, 'Quiet'], [1, 'Running wild']]}, {k:'way', t:'Counted by', o:[['', 'Nobody'], ['own', 'Each gateway'], ['read', 'Store: read, write'], ['atom', 'Store: one move']]}, {k:'pre', t:'Blocked customers', when:S=> shared(S), o:[[0, 'Counted each time'], [1, 'Remembered']]}, {k:'dead', t:'Counter store', when:S=> shared(S), o:[[0, 'Works'], [1, 'Down']]}, {k:'open', t:'Without it', when:S=> shared(S) && S.dead, o:[[1, 'Let all in'], [0, 'Turn all away']]}],
    why(c, M){
      if(c.dead && shared(c)) return c.open ? `Nobody can count, so everything is let through, the script's **${kN(BOT)}** a second as well. Customers notice nothing${M.stuck ? ', until the API gives in' : ', because the API has room for it'}.` : 'Nobody can count, so everybody is turned away. The limiter that should protect the shop has closed it.';
      if(M.at==='st' && M.stuck) return `One shard of the store has to count **${kN(M.come)}** a second and manages **${kN(STORE)}**. ${c.bot && c.k > 1 && c.rps/c.k < STORE ? 'It is the one the script belongs to. Other shards cannot help, so ask it less.' : 'Share the customers over more shards.'}`;
      if(M.stuck) return `The API is asked **${kN(M.come)}** times a second and can do **${kN(M.out)}**.`;
      if(c.way==='own') return `Each of the ${c.n} gateways gives the script its own bucket, so it gets **${kN(M.pass)}** a second instead of ${LIMIT}. They must count together.`;
      if(c.way==='read') return `Between reading a count and writing it back a millisecond passes. In that time the script asks ${Math.round(BOT*2*HOP/1000)} more times, and all of them see the same old number. It gets **${kN(M.pass)}** a second.`;
      if(!c.way) return `Nobody counts. ${c.bot ? `The script takes **${kPct(BOT/M.all)}** of all requests.` : 'As long as everybody behaves, that is fine.'}`;
      return `${c.bot ? `The script asks ${kN(BOT)} times a second and gets **${kN(M.pass)}**. ` : ''}The busiest counter is ${kPct(M.hot)} busy, and each request pays about a millisecond to be counted.`;
    },
    goals:[
      {text:'Hold the script to its limit of **100** a second.', test:(c, M)=> c.bot && !M.stuck && M.pass < LIMIT*1.2, win:'One shared bucket, and counting in one move, so nobody can slip in between.'},
      {text:'Do the same with **900,000** customer requests a second.', test:(c, M)=> c.bot && c.rps >= 880000 && !M.stuck && M.pass < LIMIT*1.2, win:'Shards carry the crowd. The script’s own shard only survives because gateways stop asking about it.'},
      {text:'Take the counter store **down** and still serve **every** customer.', test:(c, M)=> shared(c) && c.dead && c.open && !M.stuck && c.rps >= 880000, win:'A limiter is a guard, not the shop. If the guard is ill, the shop stays open.'}],
  },
};
}
