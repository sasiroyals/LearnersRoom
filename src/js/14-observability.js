/* 14-observability.js: the live chapter "Monitoring and alerts". One price server is slow for a few requests. The sim carries it
   out, and the same run is then looked at in different ways: averages, percentiles, one trace, and alerts. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats, kWater } from './13u-live-kit.js';
{
const RTT = 40, SHOP = 15, CART = 20, PRICE = 15, DB = 10, PRICES = 3, HIT = .1, EXTRA = 1500, HICCUP = 1/500, HICMS = 2000, NIGHT = 480, NIGHTRPS = 2, LIMIT = 1000;
/* bad: server Prices 3 asks the database one row at a time for big carts; see: what you look at; win: the alert looks at the last
   so many minutes; keep: which traces are kept; out: the slow server is taken out */
const base = {rps:60, bad:0, see:'none', win:1, keep:'all', out:0};
function run(c, n, seed, keep = true){
  let S = {}; const n3 = c.out ? 2 : 3;
  return kPlay({n, rate:c.rps, seed, keep, look:10, setup(s){ S = {shop:s.st('shop', 40), cart:s.st('cart', 20), db:s.st('db', 40)}; for(let i = 0; i < PRICES; i++) S['p' + i] = s.st('p' + i, 20); },
    *make(r, s){
      const T = r.trace = {}, piece = function*(k, st, from, ms){ const t = s.t; yield ['in', S[st], ms, from, 'up']; T[k] = (T[k] || 0) + s.t - t; };
      yield ['go', 'u', 'shop', RTT/2]; yield* piece('Shop', 'shop', 'u', s.exp(SHOP)); if(s.R() < HICCUP){ yield HICMS; T.Network = HICMS; r.hic = 1; }
      yield ['go', 'shop', 'cart', 2, 'up']; yield* piece('Cart', 'cart', 'shop', s.exp(CART)); yield ['back', 'shop', 'cart', 2];
      const i = Math.floor(s.R()*n3), p = 'p' + i, slow = c.bad && i===2 && s.R() < HIT; r.at = i; r.slow = slow ? 1 : 0; yield ['go', 'shop', p, 2, 'up']; yield* piece('Prices', p, 'shop', s.exp(PRICE)); yield ['go', p, 'db', 1, slow ? 'fail' : 'up'];
      const t = s.t; if(slow) yield EXTRA; yield* piece('Database', 'db', p, s.exp(DB)); T.Database = s.t - t; r.calls = slow ? 151 : 1;
      yield ['back', p, 'db', 1, slow ? 'fail' : 'res']; yield ['back', 'shop', p, 2, slow ? 'fail' : 'res']; yield ['back', 'u', 'shop', RTT/2, slow ? 'fail' : 'res'];
    }});
}
/* how often a quiet night wakes somebody: a window is over the limit when more than 1% of its requests had a hiccup */
function nights(win){ const n = NIGHTRPS*60*win, m = n*HICCUP, over = Math.floor(n*.01) + 1; let p = Math.exp(-m), s = 0; for(let k = 0; k < over; k++){ s += p; p *= m/(k + 1); } return Math.max(0, 1 - s)*NIGHT/win; }
const solve = kKeep(c=>{ const q = run(c, 12000, 7, false).filter(r=> !r.bg), T = kStats(q, c.rps), slow = c.bad && !c.out; let W = null; q.forEach(r=>{ if(r.slow && (!W || r.t3 - r.t0 > W.t3 - W.t0)) W = r; });
  return Object.assign(T, {bad:0, hurt:q.filter(r=> r.t3 - r.t0 > LIMIT).length/q.length, worst:W || q.reduce((a, b)=> b.t3 - b.t0 > a.t3 - a.t0 ? b : a), told:!slow ? NaN : c.see==='p99' || c.see==='trace' ? c.win*60 : Infinity, night:c.see==='cpu' || c.see==='none' ? 0 : nights(c.win)}); });
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const known = c.see==='trace' && c.bad && !c.out;
  N.push(kPart('shop', 'app', 'Shop', 2.6, 0), kPart('cart', 'app', 'Cart', ...kAt(4, -4.2), {small:1})); E.push(['u', 'shop'], ['shop', 'cart']);
  for(let i = 0; i < PRICES; i++){ const off = c.out && i===2; N.push(kPart('p' + i, 'app', (tight ? 'P' : 'Prices ') + (i + 1), ...kAt(5.4, -2 + i*2.6), Object.assign({small:1, low:i===2 ? 1 : 0}, off ? {state:'dead', tag:'Taken out'} : known && i===2 ? {state:'over', tag:tight ? 'Here' : 'It is here'} : c.see==='cpu' && !tight && i===2 ? {tag:'40% busy'} : {}))); if(!off) E.push(['shop', 'p' + i]); }
  N.push(kPart('db', 'sql', 'Database', ...kAt(9, -.6))); for(let i = 0; i < PRICES; i++) if(!(c.out && i===2)) E.push(['p' + i, 'db']);
  if(c.see!=='none'){ N.push(kPart('eye', 'monitor', 'Monitoring', ...kAt(-.2, 3.6), {small:1, low:1, tag:tight ? '' : c.see==='cpu' ? 'All green' : 'Watches the slowest'})); E.push(['shop', 'eye', 'dash']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), nf = v=> v < .05 ? 'none' : v < 9.95 ? v.toFixed(1) : kN(v), T1 = (r, k)=> (r.trace && r.trace[k]) || 0;
const PANELS = {
  green:(c, M)=> ['What the screens show', kRow('Processors', '40% busy', 'good') + kRow('Memory', '55% full', 'good') + kRow('Errors', 'none', 'good') + kRow('Average', kMs(M.avg), 'good') + kRow('Wait over 1 second', kPct(M.hurt), M.hurt > .005 ? 'bad' : 'good')],
  times:(c, M)=> ['The same requests, three ways', kBars([['Average', M.avg], ['Half', M.p50], ['Slowest 5%', M.p95], ['Slowest 1%', M.p99]].map(([t, v])=> [t, v, kMs(v), v > LIMIT ? 'bad' : ''])) + kRow('Wait over 1 second', kPct(M.hurt), M.hurt > .005 ? 'bad' : 'good') + kRow('That is, in an hour', kN(M.hurt*c.rps*3600) + ' people')],
  trace:(c, M)=>{ const r = M.worst; return ['One slow request, piece by piece', kWater([['The way', RTT, 'wait'], ['Shop', T1(r, 'Shop')], ['Cart', T1(r, 'Cart')], ['Prices', T1(r, 'Prices')], ['Database', T1(r, 'Database')]]) + kRow('It went to', r.at===2 ? 'Prices 3' : 'Prices ' + (r.at + 1), r.at===2 ? 'bad' : '') + kRow('Asked the database', r.calls + ' times', r.calls > 1 ? 'bad' : 'good')]; },
  log:(c, M)=>{ const r = M.worst; return ['What it wrote down', kRow('Request', '7f3a') + kRow('Server', 'Prices ' + (r.at + 1)) + kRow('Version', r.at===2 ? '4.2, since 14:05' : '4.1', r.at===2 ? 'bad' : '') + kRow('Cart', '150 things') + kRow('Rows asked for', 'one by one', 'bad')]; },
  alert:(c)=> ['When should it ring?', kBars([1, 5, 15].map(w=> [`${w} min over`, nights(w), nf(nights(w)) + ' a night', nights(w) > 1 ? 'bad' : 'good', c.win===w])) + kRow('False alarms in', 'one quiet night') + kRow('Told about a real one', `after ${c.win} min`) + kRow('Rings when', 'slowest 1% over 1 s')],
  keep:(c, M)=>{ const day = c.rps*86400, one = 2; return ['Traces for one day', kBars([['Keep all', 1, 'all'], ['1 in 100', .01, 'some'], ['1 in 100, all slow', .01 + M.hurt, 'slow']].map(([t, f, k])=> [t, f, day*f*one >= 1e6 ? kN(day*f*one/1e6) + ' GB' : kN(day*f*one/1e3) + ' MB', f===1 ? 'bad' : 'good', c.keep===k])) + kRow('One trace', one + ' KB') + kRow('Slow ones kept', c.keep==='some' ? '1 in 100' : 'all', c.keep==='some' ? 'bad' : 'good')]; },
  sum:(c, M)=> ['The whole design', kRow('Numbers', 'something is wrong') + kRow('A trace', 'where') + kRow('A log line', 'why') + kRow('Rings when', 'people wait too long') + kRow('Slowest 1%', kMs(M.p99), M.p99 < LIMIT ? 'good' : 'bad')],
};
SD_LIVE.observability = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'asks a service'], ['fail', 'a slow one']], slow:8,
  cards:(c, M)=> [{k:'avg', t:'Average', v:M.avg, fmt:kMs, tone:'good'}, {k:'p99', t:'Slowest 1% over', v:c.see==='none' || c.see==='cpu' ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : 'not looked at', tone:c.see==='none' || c.see==='cpu' ? '' : M.p99 > LIMIT ? 'bad' : 'good'}, {k:'told', t:'You are told', v:M.told, fmt:v=> isFinite(v) ? `after ${Math.round(v/60)} min` : c.bad && !c.out ? 'by angry buyers' : '–', tone:c.bad && !c.out && !isFinite(M.told) ? 'bad' : ''}, {k:'night', t:'False alarms a night', v:M.night, fmt:nf, tone:M.night > 1 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['bad', 'Prices 3', v=> v ? 'is slow for big carts' : 'works'], ['see', 'You look at', v=> ({none:'nothing', cpu:'processors and memory', p99:'the slowest 1%', trace:'single requests'})[v]], [c=> c.see==='p99' || c.see==='trace' ? c.win : null, 'It rings after', v=> v + ' min'], ['keep', 'Traces kept', v=> ({all:'all', some:'1 in 100', slow:'1 in 100, and all slow ones'})[v]], ['out', 'Prices 3', v=> v ? 'is taken out' : 'is in use']], [['Slowest 1%', M=> M.p99, kMs, true], ['False alarms a night', M=> M.night, nf, true]]),
  operate:{
    start:{bad:1, see:'cpu'}, rps:[20, 200], rate:'Requests', panels:[['green', 'The screens'], ['times', 'Percentiles'], ['trace', 'One trace'], ['alert', 'The alarm']],
    segs:[{k:'see', t:'You look at', o:[['cpu', 'Processors'], ['p99', 'The slowest 1%'], ['trace', 'Single requests']]}, {k:'win', t:'It rings after', when:S=> S.see!=='cpu', o:[[1, '1 min'], [5, '5 min'], [15, '15 min']]}, {k:'out', t:'Prices 3', o:[[0, 'In use'], [1, 'Taken out']]}, {k:'bad', t:'The mistake', o:[[0, 'None'], [1, 'Prices 3 is slow']]}],
    why(c, M){
      if(!c.bad || c.out) return `Everything is quick: the slowest 1% take ${kMs(M.p99)}.${c.see!=='cpu' && M.night > 1 ? ` But your alarm still rings **${nf(M.night)}** times a night for nothing.` : ''}`;
      if(c.see==='cpu') return `**${kPct(M.hurt)}** of people wait more than a second, and every screen is green. The processors are not busy. They are waiting.`;
      if(c.see==='p99') return `The slowest 1% take ${kMs(M.p99)}, so something is wrong. But **where**? The number does not say.`;
      return `This request spent ${kMs(T1(M.worst, 'Database'))} on the database, and it came from **Prices 3**. Take that server out.`;
    },
    goals:[
      {text:'Be **told** that something is wrong.', test:(c, M)=> c.bad===1 && isFinite(M.told), win:'Watch what people feel, not what machines do.'},
      {text:'Bring false alarms **under one** a night.', test:(c, M)=> c.see!=='cpu' && M.night < 1, win:'Who is woken for nothing stops listening.'},
      {text:'Find it and **stop** it.', test:(c, M)=> c.bad===1 && c.out===1 && M.p99 < 1000, win:'First stop the pain, then repair.'}],
  },
};
}
