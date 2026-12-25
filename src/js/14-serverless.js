/* 14-serverless.js: the live chapter "Serverless". A program that runs only when somebody calls. A copy that did nothing for five
   minutes is thrown away, so after a pause the first call has to wait for a new one. Prices are those of a common offer (x86, 2026):
   $0.20 for a million calls and $0.0000166667 for each GB and second. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kCurve, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, WORK = 100, COLD = 800, SLIM = 200, KEEP = 300, GBS = .5, CALL = .2e-6, GBSEC = 1.66667e-5, WARM = 4.1667e-6, SERVER = 70, PER = 200, MONTH = 30*86400, CONN = 100, RUSH = 10/1440;
/* rps: calls a second; how: 'fn' a function, 'srv' servers that always run; warm: copies kept ready; slim: a small program that starts
   quicker; spike: all calls come out of nothing, for ten minutes a day; pool: a few connections to the database are shared. Without
   it every copy opens one when it starts, and keeps it */
const base = {rps:1/600, how:'fn', warm:0, slim:0, spike:0, pool:0};
const start = c=> c.slim ? SLIM : COLD, servers = c=> Math.max(2, Math.ceil(c.rps/PER/.7));
/* copies at work at the same time, and how often a call finds none ready: at low traffic nobody came for five minutes; in a spike
   every copy is new, and until the first are done each call needs another one */
const atOnce = c=> c.how==='srv' ? servers(c) : Math.max(1, Math.ceil(c.rps*WORK/1000)), quiet = c=> Math.exp(-c.rps*KEEP);
/* the board cannot show ten minutes of nothing: calls come at least twice a second there, and the pauses are left out */
const drawn = c=> Math.max(2, c.rps);
function run(c, n, seed, keep = true){
  let ready = 0, open = 0; const p = c.warm ? 0 : quiet(c);
  return kPlay({n, rate:drawn(c), seed, keep, look:10, even:c.rps < 1, setup(s){ ready = c.how==='srv' ? 1e9 : c.spike ? c.warm : c.rps < 1 ? 0 : atOnce(c)*2 + 4; open = c.rps < 1 || c.spike ? 0 : ready; if(!c.pool && c.how==='fn' && c.rps >= 1) ready = open = Math.min(CONN, ready); },
    *make(r, s){
      yield ['go', 'u', 'fn', RTT/2]; let cold = 0;
      if(c.how==='fn'){ if(c.rps < 1) cold = s.R() < p ? 1 : 0; else if(ready > 0) ready--; else cold = 1; }
      r.cold = cold; if(cold) yield start(c);
      if(cold && c.rps >= 1){ if(!c.pool && open >= CONN){ r.bad = 1; yield ['go', 'fn', 'db', 2, 'fail']; yield ['back', 'u', 'fn', RTT/2, 'fail']; return; } open++; }
      yield ['go', 'fn', 'db', 2, 'up']; yield WORK - 4; yield ['back', 'fn', 'db', 2, 'res']; if(c.rps >= 1) ready++; yield ['back', 'u', 'fn', RTT/2, 'res'];
    }});
}
/* one month */
const fnPrice = (rps, warm)=> rps*MONTH*(CALL + WORK/1000*GBS*GBSEC) + warm*GBS*WARM*MONTH, srvPrice = rps=> SERVER*servers({rps});
const price = c=> c.how==='srv' ? srvPrice(c.rps) : fnPrice(c.rps, 0)*(c.spike ? RUSH : 1) + fnPrice(0, c.warm);
const solve = kKeep(c=>{
  const n = c.spike ? Math.max(200, Math.round(c.rps*3)) : 4000, q = run(c, n, 7, false), o = kStats(q, c.rps), a = c.spike ? q.filter(r=> r.t0 < start(c) + WORK) : q; 
  return Object.assign(o, {cold:a.filter(r=> r.cold).length/a.length, copies:c.how==='srv' ? servers(c) : c.spike ? Math.round(c.rps*(start(c) + WORK)/1000) : c.rps < 1 ? 1 : atOnce(c), price:price(c), bad:a.filter(r=> r.bad).length/a.length});
});
const each = v=> v >= 1 ? kN(v) + ' a second' : v*60 >= 1 ? kN(v*60) + ' a minute' : `1 in ${Math.round(1/v/60)} min`, usd = v=> v < .1 ? 'under 10 ¢' : v < 10 ? '$' + v.toFixed(2) : '$' + kN(v);
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), fn = c.how==='fn';
  N.push(kPart('fn', fn ? 'worker' : 'app', fn ? c.rps >= 1 ? `Function ×${kN(M.copies)}` : 'Function' : `Servers ×${M.copies}`, 3.6, 0, {n:Math.min(6, M.copies), tag:tight ? '' : fn ? c.spike ? 'All new' : c.warm ? `${c.warm} kept ready` : c.rps < 1 ? 'Gone after 5 min' : 'Ready' : 'Always on', state:c.spike && !c.warm ? 'warm' : 'ok'}));
  N.push(kPart('db', 'sql', 'Database', 7.2, 0, M.bad > .001 ? {state:'over', tag:tight ? 'Full' : 'No free connection'} : {tag:tight ? '' : c.pool ? 'Shared connections' : ''})); E.push(['u', 'fn'], ['fn', 'db']); return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), RATES = [1/600, 1/60, 1, 20, 100, 500], cross = ()=>{ let r = 1; while(fnPrice(r, 0) < srvPrice(r)) r += 1; return r; };
const PANELS = {
  idle:(c, M)=> ['Between two calls', kRow('Calls', each(c.rps)) + kRow('It works', kMs(WORK)) + kRow('Of an hour, it runs', kMs(Math.min(3600000, c.rps*3600*WORK))) + kRow('A month, function', usd(fnPrice(c.rps, 0)), 'good') + kRow('A month, 2 servers', usd(srvPrice(c.rps)), 'bad') + kRow('Servers to look after', 0, 'good')],
  cold:(c, M)=> ['The first call after a pause', kRow('Get a machine and code', kMs(start(c)*.5), 'bad') + kRow('Start the program', kMs(start(c)*.5), 'bad') + kRow('Do the work', kMs(WORK)) + kRow('With the way', kMs(start(c) + WORK + RTT), 'bad') + kRow('Next call', kMs(WORK + RTT), 'good') + kRow('Calls that wait', kPct(M.cold), M.cold > .1 ? 'bad' : 'good')],
  often:(c)=> ['How many calls start cold?', kBars([[1/600, '1 in 10 min'], [1/60, '1 a minute'], [1/6, '10 a minute'], [1, '1 a second']].map(([r, t])=> [t, quiet({rps:r}), kPct(quiet({rps:r})), quiet({rps:r}) > .1 ? 'bad' : 'good', Math.abs(c.rps - r) < 1e-6])) + `<p class="st-sum">nobody for 5 min: e<sup>−<b>rate</b> × <b>300 s</b></sup></p>` + kRow('Kept ready', c.warm ? c.warm + ' copy' : 'none', c.warm ? 'good' : '')],
  spike:(c, M)=> [`From 0 to ${kN(c.rps)} a second`, kRow('Copies at once', kN(M.copies)) + kRow('You did', 'nothing', 'good') + kRow('A month, 10 min a day', usd(M.price)) + kRow('Calls that start cold', kPct(M.cold), M.cold > .1 ? 'warm' : 'good') + kRow('Slowest 1%', kMs(M.p99), M.p99 > 500 ? 'bad' : '') + kRow('Calls that fail', kPct(M.bad), M.bad > .001 ? 'bad' : 'good')],
  db:(c, M)=> ['Connections to the database', kBars([['Copies want', M.copies, kN(M.copies), M.copies > CONN && !c.pool ? 'bad' : ''], ['Database allows', CONN, CONN + '', 'good']]) + kRow('Each copy has', c.pool ? 'none of its own' : 'one of its own', c.pool ? 'good' : 'bad') + (c.pool ? kRow('They share', `${CONN} at most`, 'good') : '') + kRow('Calls that fail', kPct(M.bad), M.bad > .001 ? 'bad' : 'good')],
  price:(c, M)=>{ const x = cross(), top = 200; return ['One month', kCurve(Array.from({length:41}, (_, i)=> [i*top/40, fnPrice(i*top/40, 0)]), [Math.min(top, c.rps), fnPrice(Math.min(top, c.rps), 0)], '0', top + '/s', c.rps > x) + kRow('Calls', each(c.rps)) + kRow('Function', usd(fnPrice(c.rps, 0)), fnPrice(c.rps, 0) > srvPrice(c.rps) ? 'bad' : 'good') + kRow(`${servers(c)} servers`, usd(srvPrice(c.rps)), fnPrice(c.rps, 0) > srvPrice(c.rps) ? 'good' : 'bad') + kRow('The same at', `${x} a second`)]; },
  sum:(c, M)=> ['The whole design', kRow('Seldom, or in bursts', 'a function') + kRow('All day long', 'servers') + kRow('Must be quick', 'keep one ready') + kRow('The database', 'shared connections') + kRow('A month', usd(M.price))],
};
SD_LIVE.serverless = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'asks the database']], slow:8,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.p50, fmt:kMs, tone:''}, {k:'cold', t:'Calls that start cold', v:M.cold, fmt:kPct, tone:M.cold > .1 ? 'bad' : 'good'}, {k:'bad', t:'Calls that fail', v:M.bad, fmt:kPct, tone:M.bad > .001 ? 'bad' : 'good'}, {k:'price', t:'A month', v:M.price, fmt:usd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Calls', each], ['how', 'It runs as', v=> v==='fn' ? 'a function' : 'servers, all the time'], [c=> c.how==='fn' ? c.warm : null, 'Copies kept ready'], ['slim', 'The program', v=> v ? 'is small, starts in 0.2 s' : 'starts in 0.8 s'], ['spike', 'The calls', v=> v ? 'come all of a sudden' : 'come as usual'], ['pool', 'Connections', v=> v ? 'are shared' : 'one for each copy']], [['Start cold', M=> M.cold, kPct, true], ['Fail', M=> M.bad, kPct, true], ['A month', M=> M.price, usd, true]]),
  operate:{
    start:{rps:500, spike:1}, panels:[['spike', 'The rush'], ['db', 'Database'], ['often', 'Cold starts'], ['price', 'Price']],
    segs:[{k:'rps', t:'Calls', o:[[1/600, '1 in 10 min'], [1, '1 a second'], [20, '20/s'], [500, '500/s'], [2000, '2,000/s']]}, {k:'spike', t:'They come', when:S=> S.rps >= 20 && S.how==='fn', o:[[0, 'All day'], [1, 'All of a sudden']]}, {k:'how', t:'It runs as', o:[['fn', 'A function'], ['srv', 'Servers']]}, {k:'slim', t:'The program', when:S=> S.how==='fn', o:[[0, 'Large'], [1, 'Small']]}, {k:'warm', t:'Kept ready', when:S=> S.how==='fn', o:[[0, 'None'], [1, '1 copy'], [100, '100 copies']]}, {k:'pool', t:'Connections', when:S=> S.how==='fn', o:[[0, 'One each'], [1, 'Shared']]}],
    fix(c){ if(c.rps < 20 || c.how==='srv') c.spike = 0; if(c.how==='srv'){ c.warm = 0; c.slim = 0; c.pool = 0; } return c; },
    why(c, M){
      if(c.how==='srv') return `${M.copies} servers wait for calls day and night. That is **${usd(M.price)}** a month, busy or not.`;
      const p = ` It costs **${usd(M.price)}** a month.`;
      if(M.bad > .001) return `**${kN(M.copies)}** copies are needed, and each opens its own connection. The database allows ${CONN}, so **${kPct(M.bad)}** of calls fail${c.spike ? ' in the first second' : ''}.`;
      if(c.spike) return `The platform makes **${kN(M.copies)}** copies within a second. While they start, **${kPct(M.cold)}** of calls wait for a new one.${p.replace('.', '')}, for ten minutes a day.`;
      if(M.cold > .01) return `After five quiet minutes the copy is thrown away. So **${kPct(M.cold)}** of calls wait ${kMs(start(c))} for a new one.${p}`;
      return `There is nearly always a copy ready.${p}${fnPrice(c.rps, 0) > srvPrice(c.rps) ? ` ${servers(c)} servers would cost **${usd(srvPrice(c.rps))}**.` : ''}`;
    },
    goals:[
      {text:'500 a second come out of nowhere. Let **no call** fail.', test:(c, M)=> c.spike===1 && c.rps >= 500 && M.bad < .001, win:'Copies grow by themselves. The database does not.'},
      {text:'Bring the slowest 1% **under 400 ms**.', test:(c, M)=> c.spike===1 && c.rps >= 500 && M.bad < .001 && M.p99 < 400, win:'A small program starts quickly.'},
      {text:'Now 500 a second come **all day**. Pay under **$400** a month.', test:(c, M)=> c.rps >= 500 && !c.spike && M.price < 400, win:'For steady work, servers are cheaper.'}],
  },
};
}
