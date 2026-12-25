/* 14-backpressure.js: the live chapter "Backpressure and load shedding". People give up after one second, but the server
   does not know that and finishes the work anyway. Useful answers are the ones that arrive in time. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow } from './13u-live-kit.js';
{
const RTT = 40, W = 4, MS = 20, CAP = W*1000/MS, WAIT = 1000, LOW = .4;
/* q: how many may stand in line (0: no limit), again: how often a person tries once more, prio: suggestions are refused
   first, imp: the nightly import that shares the server: none, push (sends 300 a second), pull (one at a time) */
const base = {rps:140, q:0, again:0, prio:0, imp:''};
function run(c, n, seed, keep = true){
  let S, G; const work = {late:0, all:0, imp:0, sent:0};
  const q = kPlay({n, rate:c.rps, seed, keep, setup(s){
      S = s.st('app', W); G = work;
      if(c.imp==='push'){ const more = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'imp', 'app', 2, 'up']; if(c.q && S.q.length >= c.q) return; yield ['in', S, s.exp(MS), 'imp', 'up']; G.imp++; }); s.at(s.t + s.exp(1000/300), more); }; s.at(0, more); }
      if(c.imp==='pull') s.side(function*(){ while(s.on()){ yield ['go', 'imp', 'app', 2, 'up']; yield ['in', S, s.exp(MS), 'imp', 'up']; G.imp++; yield ['back', 'imp', 'app', 2]; } });
    },
    *make(r, s){
      r.low = s.R() < LOW; let tries = 0;
      /* one try: refused at the door, or done, in time or not */
      function* once(x){
        G.sent++; const t0 = s.t; let quit = false, asked = false; tries++; const again = wait=>{ if(!r.ok && tries <= c.again && s.on()) s.at(s.t + wait, ()=> s.side(once)); };
        s.at(t0 + WAIT, ()=>{ if(!r.ok && !asked){ quit = true; again(0); } });
        yield ['go', 'u', 'app', RTT/2, r.low ? 'ask' : 'req'];
        const room = c.q ? c.prio && r.low ? Math.floor(c.q/4) : c.q : Infinity;
        if(S.busy >= W && S.q.length >= room){ asked = true; x.no = 1; yield ['back', 'u', 'app', RTT/2, 'fail']; again(200 + s.R()*200); return; }
        yield ['in', S, s.exp(MS), 'u', r.low ? 'ask' : 'req']; G.all++; if(s.t + RTT/2 - t0 > WAIT) G.late++;
        yield ['back', 'u', 'app', RTT/2, quit ? 'fail' : 'res']; if(!quit && !r.ok){ r.ok = 1; r.took = s.t - r.t0; }
      }
      yield* once(r); if(!r.ok) r.bad = 1;
    }});
  q.work = work; return q;
}
const measure = kKeep(c=>{
  const N = Math.round(Math.min(30000, c.rps*(c.q ? 120 : 45))), q = run(c, N, 7, false), T = q[q.length - 1].t0, a = q.filter(r=> !r.bg), b = a.slice(Math.floor(a.length*.3)), ok = b.filter(r=> r.ok), rate = b.length/(b[b.length - 1].t0 - b[0].t0)*1000, share = f=>{ const z = b.filter(f); return z.length ? z.filter(r=> !r.ok).length/z.length : 0; };
  const took = Float64Array.from(ok, r=> r.took).sort(), at = p=> took.length ? took[Math.floor(p*took.length)] : NaN;
  /* useful answers in each of the first 20 seconds */
  const sec = new Array(20).fill(0); a.forEach(r=>{ const k = Math.floor(r.t0/1000); if(k < 20 && r.ok) sec[k]++; });
  return {p50:at(.5), p99:at(.99), bad:share(()=> true), buys:share(r=> !r.low), sugg:share(r=> r.low), good:ok.length/b.length*c.rps, late:q.work.all ? q.work.late/q.work.all : 0, imp:q.work.imp/T*1000, sent:q.work.sent/T*1000, sec};
});
const solve = c=>{ const M = measure(c), load = M.sent + (c.imp==='push' ? 300 : M.imp); return Object.assign({}, M, {load, busy:c.imp==='pull' ? (c.rps + M.imp)/CAP : load/CAP, cap:CAP, dead:M.good < .1*c.rps}); };
function scene(c, tight){
  const N = [kPart('u', 'client', 'Shoppers', 0, c.imp ? -1.5 : 0)], E = []; if(c.off) return {nodes:N, edges:E};
  const M = solve(c), x = 4.8, drowned = M.dead || M.late > .3;
  if(c.imp){ N.push(kPart('imp', 'worker', tight ? 'Import' : 'Nightly import', 0, 1.7, {tag:kN(M.imp) + '/s'})); E.push(['imp', 'app']); }
  N.push(kPart('app', 'app', 'Shop server', x, 0, {pips:1, tag:drowned ? 'Too late' : c.q ? `${c.q} may wait` : kLoad(Math.min(1, M.busy)).tag, state:drowned ? 'over' : M.busy >= 1 ? 'hot' : kLoad(M.busy).state})); E.unshift(['u', 'app']); return {nodes:N, edges:E};
}
const PANELS = {
  useful:(c, M)=>{ const top = CAP*1.1, W2 = 210, H = 84; return ['Useful answers, first 20 seconds', `<svg viewBox="0 0 ${W2} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W2 - 4}"/>${M.sec.map((v, i)=>{ const h = Math.min(1, v/top)*(H - 12); return `<rect class="${v < c.rps*.5 ? 'bad' : ''}" x="${(6 + i*10).toFixed(1)}" y="${(H - 4 - h).toFixed(1)}" width="8" height="${h.toFixed(1)}"/>`; }).join('')}<text x="4" y="${H + 11}">0 s</text><text x="${W2 - 4}" y="${H + 11}" text-anchor="end">20 s</text></svg>` + kRow('After that', kN(M.good) + ' a second', M.good < c.rps*.5 ? 'bad' : 'good')]; },
  waste:(c, M)=> ['Where the work goes', kRow('Tries arriving', kN(M.sent) + '/s') + kRow('It can finish', CAP + '/s') + kRow('Finished too late', kPct(M.late), M.late > .02 ? 'bad' : 'good') + kRow('Useful answers', kN(M.good) + '/s', M.good < c.rps*.5 ? 'bad' : 'good')],
  line:c=> ['How long may the line be?', kBars([1, 5, 20, 100, 400].map(q=>{ const M = measure(Object.assign({}, c, {q})); return [q + ' may wait', M.good, kN(M.good) + '/s', M.good < c.rps*.5 ? 'bad' : '', q===c.q]; })) + kRow('Longest wait', kMs(c.q/CAP*1000), c.q/CAP*1000 > WAIT*.9 ? 'bad' : 'good')],
  who:(c, M)=> ['Who is refused', kRow('Paying shoppers', kPct(M.buys), M.buys > .01 ? 'bad' : 'good') + kRow('“You may also like”', kPct(M.sugg), '') + (c.imp ? kRow('Import gets', kN(M.imp) + '/s') : '')],
  sum:(c, M)=> ['The whole design', kRow('Shoppers', kN(c.rps) + '/s') + kRow('Paying ones refused', kPct(M.buys), M.buys > .01 ? 'bad' : 'good') + kRow('99% answered in', kMs(M.p99)) + kRow('Import gets', kN(M.imp) + '/s')],
};
SD_LIVE.backpressure = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'a suggestion'], ['up', 'from the import'], ['fail', 'refused or too late']], warm:c=> c.q ? 1500 : 100,
  cards:(c, M)=> [{k:'good', t:'Useful answers', v:M.good, fmt:v=> kN(v) + '/s', tone:M.good < c.rps*.5 ? 'bad' : M.bad < .01 ? 'good' : ''}, {k:'bad', t:'Get no answer', v:M.bad, fmt:kPct, tone:M.bad > .001 ? 'bad' : 'good'}, {k:'p99', t:'Slowest 1% over', v:M.p99, fmt:kMs, tone:M.p99 > 600 ? 'bad' : ''}, {k:'load', t:'Asked of the server', v:M.busy, fmt:kPct, tone:M.busy > 1 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Shoppers', v=> kN(v) + '/s'], ['q', 'May wait in line', v=> v || 'everyone'], ['again', 'Tries again', v=> v ? `up to ${v} times` : 'never'], ['prio', 'Refused first', v=> v ? 'suggestions' : 'anyone'], ['imp', 'The import', v=> ({push:'sends all it can', pull:'one at a time'})[v] || 'not running']], [['Useful answers', M=> M.good, v=> kN(v) + '/s'], ['Get no answer', M=> M.bad, kPct, true], ['Paying ones refused', M=> M.buys, kPct, true], ['Slowest 1%', M=> M.p99, kMs, true]]),
  operate:{
    start:{rps:140, again:2}, rps:[20, 800], rate:'Shoppers', counts:[],
    segs:[{k:'q', t:'How many may wait', o:[[0, 'No limit'], [1, '1'], [20, '20'], [100, '100'], [400, '400']]}, {k:'prio', t:'Refuse first', when:S=> S.q, o:[[0, 'Anyone'], [1, 'Suggestions']]}, {k:'again', t:'Shoppers try again', o:[[0, 'Never'], [2, 'Twice']]}, {k:'imp', t:'Nightly import', o:[['', 'Off'], ['push', 'Sends all it can'], ['pull', 'One at a time']]}],
    panels:[['useful', 'Useful'], ['waste', 'Wasted'], ['line', 'Line'], ['who', 'Who']],
    why(c, M){
      if(M.dead) return `The server works all the time and **${kPct(M.late)}** of its answers come after people have left. ${c.q ? `A line of ${c.q} takes ${kMs(c.q/CAP*1000)} to get through, and people leave after ${kMs(WAIT)}.` : 'The line has no limit, so everyone in it waits longer than they are willing to.'}${c.again ? ' Those who left ask again, which makes the line longer still.' : ''}`;
      if(M.busy > 1 && c.q) return `More arrives than ${CAP} a second. The rest is refused at once, which costs almost nothing, so **${kN(M.good)}** a second get a useful answer and the slowest 1% take **${kMs(M.p99)}**.${c.prio ? ` Suggestions go first: **${kPct(M.buys)}** of paying shoppers are refused.` : ''}`;
      if(M.bad > .02) return `The server has room on average, but a line of ${c.q} is too short for an ordinary busy moment. **${kPct(M.bad)}** get no answer although a very short wait would do.`;
      return `Asked of the server: **${kPct(M.busy)}** of what it can do. Lines are short, nearly everyone gets an answer, and the slowest 1% take ${kMs(M.p99)}.${c.imp==='pull' ? ` The import takes only what is free: ${kN(M.imp)} a second.` : ''}`;
    },
    goals:[
      {text:'Make the server work hard for **almost nothing**: useful answers under 10%.', test:(c, M)=> M.dead, win:'It looks busy and healthy on a graph. No shopper would agree.'},
      {text:'At **260** shoppers a second or more, get at least **180** useful answers a second.', test:(c, M)=> c.rps >= 260 && M.good >= 180, win:'Saying no to some is what makes the yes worth something.'},
      {text:'Refuse **under 1%** of paying shoppers, still at 260 or more.', test:(c, M)=> c.rps >= 260 && M.buys < .01 && M.good >= 150, win:'Decide before the rush what you can live without.'},
      {text:'Run the **import** too, and still refuse under 1% of paying shoppers.', test:(c, M)=> c.rps >= 260 && c.imp!=='' && M.buys < .01 && M.good >= 150, win:'It takes what is free, and waits when nothing is.'}],
  },
};
}
