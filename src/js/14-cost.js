/* 14-cost.js: the live chapter "Cloud cost". The monthly bill of a photo site, line by line, worked out from its traffic. Each step
   looks for the largest line and does something about it. Prices are common list prices of 2026. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, WORK = 40, W = 4, ONE = 100, SERVER = 70, OUT = .09, CDN = .085, STORE = .023, COLD = .004, LOG = .5, DB = 300, MONTH = 30*86400, NIGHT = .1, AVG = .4, UP = .01, KEPT = 12, PLAN = .7, SPOT = .3, THUMBS = 6;
/* rps: requests a second in the evening; n: servers that run all day; auto: servers follow the traffic; kb: size of a picture on a page;
   log: how much is written down for each request, in KB; cold: old pictures go to a cheaper shelf; plan: promised for a year; spot: small
   pictures are made on machines that may be taken away */
const base = {rps:400, n:12, auto:0, kb:400, log:20, cold:0, plan:0, spot:0};
const peak = c=> Math.ceil(c.rps/ONE/.7 - 1e-9), mean = c=> c.rps*AVG;
/* servers over a month: all day the same, or following the day with never fewer than two */
const hours = c=> c.auto ? Math.max(2, peak(c)*AVG/.85) : c.n;
const bill = kKeep(c=>{
  const req = mean(c)*MONTH, gone = req*c.kb/1e6, run = hours(c), kept = req*UP*2000/1e6*KEPT;
  /* what always runs can be promised; what comes and goes cannot */
  const steady = c.plan ? Math.min(run, c.auto ? 2 : run) : 0;
  return {srv:(steady*PLAN + (run - steady))*SERVER, thumbs:THUMBS*SERVER*(c.spot ? SPOT : 1), out:gone*OUT, store:kept*(c.cold ? .1*STORE + .9*COLD : STORE), log:req*c.log/1e6*LOG, db:DB*(c.plan ? PLAN : 1), gone, kept, run, req};
});
const LINES = [['srv', 'Servers'], ['thumbs', 'Small pictures'], ['out', 'Data out'], ['store', 'Storage'], ['log', 'Logs'], ['db', 'Database']];
const total = B=> LINES.reduce((s, [k])=> s + B[k], 0), up = c=> c.auto ? Math.max(2, peak(c)) : c.n;
function run(c, n, seed, keep = true){
  let S; return kPlay({n, rate:c.rps, seed, keep, look:9, setup(s){ S = s.st('app', up(c)*W); },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield ['in', S, s.exp(WORK), 'u']; s.side(function*(){ yield ['go', 'app', 'log', 2, 'ask']; }); yield ['go', 'app', s.R() < .3 ? 'db' : 'pics', 2, 'up']; yield 5; yield 2 + c.kb/50; yield ['back', 'u', 'app', RTT/2, 'cdc'];
    }});
}
const solve = kKeep(c=>{ const B = bill(c), T = total(B), busy = c.rps/(up(c)*ONE), X = {busy, B, price:T, per:T/(B.req/1e6), most:LINES.reduce((a, l)=> B[l[0]] > B[a[0]] ? l : a)}; return busy >= 1 ? Object.assign(X, {stuck:true, out:up(c)*ONE, bad:0}) : Object.assign(kStats(run(c, 9000, 7, false), c.rps), X); });
const usd = v=> '$' + (v < 9.95 && v % 1 ? v.toFixed(2) : kN(v)), gb = v=> v >= 1000 ? (v/1000).toFixed(v >= 1e4 ? 0 : 1) + ' TB' : kN(v) + ' GB';
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), B = M.B, st = k=> B[k] > M.price*.4 ? {state:'over'} : B[k] > M.price*.25 ? {state:'warm'} : {}, tag = k=> tight ? '' : B[k] > M.price*.2 ? usd(B[k]) : '';
  N.push(kPart('app', 'app', `Servers ×${up(c)}`, ...kAt(4, 0), Object.assign({n:Math.min(6, up(c)), tag:tag('srv')}, M.stuck ? {state:'over'} : st('srv'))), kPart('pics', 'blob', 'Pictures', ...kAt(8.4, -2), Object.assign({small:1, tag:tag('store')}, st('store'))), kPart('db', 'sql', 'Database', ...kAt(9, 1.4), {small:1, tag:tag('db')}), kPart('log', 'monitor', 'Logs', ...kAt(5.6, 3.6), Object.assign({small:1, low:1, tag:tag('log')}, st('log'))), kPart('th', 'worker', tight ? 'Small' : 'Small pictures', ...kAt(1.6, 3.6), {small:1, low:1, tag:''}));
  E.push(['u', 'app'], ['app', 'pics'], ['app', 'db'], ['app', 'log', 'dash'], ['th', 'app', 'dash']); return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  bill:(c, M)=> ['The bill of one month', kBars(LINES.slice().sort((a, b)=> M.B[b[0]] - M.B[a[0]]).map(([k, t], i)=> [t, M.B[k], usd(M.B[k]), i===0 ? 'bad' : '', i===0])) + kRow('All of it', usd(M.price)) + kRow('For 1 million requests', usd(M.per))],
  grow:(c, M)=> ['Ten times the people', kBars([[kN(c.rps/10) + '/s', like(c, {rps:c.rps/10, n:2}).price, usd(like(c, {rps:c.rps/10, n:2}).price), 'good'], [kN(c.rps) + '/s', M.price, usd(M.price), 'bad', true]]) + kRow('Data going out', gb(M.B.gone)) + kRow('It grows', 'data, logs, servers', 'bad') + kRow('Stays the same', 'the database')],
  pic:(c, M)=> ['One picture', kBars([[400, 'As it was'], [80, 'The right size']].map(([kb, t])=>{ const v = like(c, {kb}).B.out; return [t, v, usd(v), kb > 100 ? 'bad' : 'good', c.kb===kb]; })) + kRow('It weighs', c.kb + ' KB', c.kb > 100 ? 'bad' : 'good') + kRow('Sent in a month', kN(M.B.req/1e6) + ' million') + kRow('One GB going out', OUT*100 + ' ¢') + kRow('One GB coming in', 'nothing')],
  idle:(c, M)=> ['Servers over a day', kBars([['Evening', c.rps, kN(c.rps/ONE) + ' at work'], ['Average', mean(c), (mean(c)/ONE).toFixed(1) + ' at work'], ['Night', c.rps*NIGHT, (c.rps*NIGHT/ONE).toFixed(1) + ' at work']].map(r=> r.concat(['']))) + kRow('Paid for', c.auto ? M.B.run.toFixed(1) + ' on average' : c.n + ', all day', c.auto ? 'good' : 'bad') + kRow('Really busy', kPct(mean(c)/ONE/M.B.run), mean(c)/ONE/M.B.run < .3 ? 'bad' : 'good') + kRow('Servers cost', usd(M.B.srv))],
  log:(c, M)=> ['What is written down', kRow('For each request', c.log + ' KB', c.log > 5 ? 'bad' : 'good') + kRow('In a month', gb(M.B.req*c.log/1e6), c.log > 5 ? 'bad' : 'good') + kRow('One GB of logs', LOG*100 + ' ¢') + kRow('One GB of pictures', (STORE*100).toFixed(1) + ' ¢ a month') + kRow('Logs cost', usd(M.B.log), c.log > 5 ? 'bad' : 'good') + kRow('Who reads them?', c.log > 5 ? 'hardly anybody' : 'errors, all of them')],
  shelf:(c, M)=> ['Pictures on the shelf', kBars([['All at hand', like(c, {cold:0}).B.store, usd(like(c, {cold:0}).B.store), 'bad', !c.cold], ['Old ones apart', like(c, {cold:1}).B.store, usd(like(c, {cold:1}).B.store), 'good', !!c.cold]]) + kRow('Kept', gb(M.B.kept)) + kRow('Looked at again', '1 in 10') + kRow('To hand', '2.3 ¢ a GB') + kRow('Far shelf', '0.4 ¢ a GB, plus a fee', 'warm')],
  plan:(c, M)=> ['How to pay', kRow('By the hour', 'full price') + kRow('Promised for a year', '30% less', c.plan ? 'good' : '') + kRow('May be taken away', '70% less', c.spot ? 'good' : '') + kRow('Database', usd(M.B.db)) + kRow('Small pictures', usd(M.B.thumbs)) + kRow('Never promise', 'what comes and goes', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('First', 'the largest line') + kRow('Send', 'no more than is seen') + kRow('Run', 'only what is needed') + kRow('Promise', 'what always runs') + kRow('A month', usd(M.price), 'good') + kRow('For 1 million requests', usd(M.per), 'good')],
};
SD_LIVE.cost = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'fetches data'], ['cdc', 'the page, going out'], ['ask', 'a log line']], slow:8,
  cards:(c, M)=> [{k:'price', t:'A month', v:M.price, fmt:usd, tone:''}, {k:'per', t:'Per million', v:M.per, fmt:usd, tone:''}, {k:'most', t:'Largest line', v:M.B[M.most[0]]/M.price, fmt:v=> `${M.most[1]}, ${kPct(v)}`, tone:M.B[M.most[0]] > M.price*.5 ? 'bad' : ''}, {k:'busy', t:'Evening', v:M.busy, fmt:v=> kPct(v) + ' busy', tone:M.busy >= 1 ? 'bad' : M.busy > .85 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Evening requests', v=> kN(v) + '/s'], [c=> c.auto ? null : c.n, 'Servers all day'], ['auto', 'Servers', v=> v ? 'follow the traffic' : 'stay the same'], ['kb', 'A picture weighs', v=> v + ' KB'], ['log', 'Logs for a request', v=> v + ' KB'], ['cold', 'Old pictures', v=> v ? 'on the far shelf' : 'to hand'], ['plan', 'What always runs', v=> v ? 'is promised for a year' : 'is paid by the hour'], ['spot', 'Small pictures are made on', v=> v ? 'machines that may be taken away' : 'normal machines']], [['A month', M=> M.price, usd, true], ['For 1 million', M=> M.per, usd, true]]),
  operate:{
    start:{}, rps:[50, 1000], rate:'Evening requests', counts:[{k:'n', t:'Servers all day', most:16, when:S=> !S.auto}], panels:[['bill', 'The bill'], ['pic', 'Pictures'], ['idle', 'Servers'], ['shelf', 'Storage']],
    segs:[{k:'kb', t:'A picture weighs', o:[[400, '400 KB'], [80, '80 KB']]}, {k:'auto', t:'Servers', o:[[0, 'The same all day'], [1, 'Follow the traffic']]}, {k:'log', t:'Logs for a request', o:[[20, '20 KB'], [1, '1 KB']]}, {k:'cold', t:'Old pictures', o:[[0, 'To hand'], [1, 'Far shelf']]}, {k:'plan', t:'What always runs', o:[[0, 'By the hour'], [1, 'For a year']]}, {k:'spot', t:'Small pictures', o:[[0, 'Normal machines'], [1, 'May be taken away']]}],
    why(c, M){
      if(M.stuck) return `${up(c)} servers can do ${kN(up(c)*ONE)} a second, and in the evening **${kN(c.rps)}** come. That is saving at the wrong end.`;
      return `The month costs **${usd(M.price)}**. The largest line is **${M.most[1].toLowerCase()}** with ${usd(M.B[M.most[0]])}, that is ${kPct(M.B[M.most[0]]/M.price)} of it. Change something there first.`;
    },
    goals:[
      {text:'Bring the month **under $12,000** with one change, at 400 a second or more.', test:(c, M)=> c.rps >= 400 && !M.stuck && M.price < 12000, win:'The largest line first. The others hardly mattered.'},
      {text:'Now **under $5,000**.', test:(c, M)=> c.rps >= 400 && !M.stuck && M.price < 5000, win:'Each time you look again, another line is the largest.'},
      {text:'And **under $4,300**, with evenings still fine.', test:(c, M)=> c.rps >= 400 && M.busy < .85 && M.price < 4300, win:'The same site for less than a fifth, and nobody noticed.'}],
  },
};
}
