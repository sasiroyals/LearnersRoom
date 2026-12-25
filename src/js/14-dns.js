/* 14-dns.js: the live chapter "DNS". A name is looked up through a chain of servers and then remembered for a while.
   There are 200 resolvers, each with its own copy and its own time left, so an old answer dies out gradually. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kCurve, kDiff, kDots, kFailCard, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats, kWater } from './13u-live-kit.js';
{
const HOME = 10, ROOT = 30, TLD = 40, OWN = 60, SHOP = 40, MANY = 200;
/* cold: nobody remembers anything; ttl: seconds an answer is kept; moved: minutes since the shop moved (0: it did not);
   dark: the old server is switched off; ns: name servers of the shop, nsdown of them broken for ten minutes */
const base = {rps:12, cold:1, ttl:3600, moved:0, dark:0, ns:1, nsdown:0};
const OUT = 10;
function run(c, n, seed, keep = true){
  let R = [], ends = new Float64Array(MANY); const gone = c.nsdown >= c.ns;
  return kPlay({n, rate:c.rps, seed, keep, even:c.rps < 20 ? 1 : 0, look:3, setup(s){ R = Float64Array.from({length:MANY}, ()=> s.R()*c.ttl); /* seconds each copy still had when the shop moved, or when the name servers broke */ ends = R.map(v=> v*1000); },
    *make(r, s){
      const j = Math.floor(s.R()*MANY); yield ['go', 'u', 'res', HOME/2];
      let old = false;
      if(c.cold || !(c.moved || gone) && ends[j] <= s.t || c.moved && !gone && R[j] <= c.moved*60 && s.R() < 1/(1 + c.rps/MANY*c.ttl)){
        r.walk = 1; ends[j] = s.t + c.ttl*1000 + ROOT + TLD + OWN;
        yield ['go', 'res', 'root', ROOT/2, 'ask']; yield ['back', 'res', 'root', ROOT/2, 'up']; yield ['go', 'res', 'tld', TLD/2, 'ask']; yield ['back', 'res', 'tld', TLD/2, 'up']; yield ['go', 'res', 'own', OWN/2, 'ask'];
        yield ['back', 'res', 'own', OWN/2, 'up'];
      } else if(gone && R[j] <= OUT*60){ r.bad = 1; yield ['go', 'res', 'own', OWN/2, 'ask']; yield ['back', 'res', 'own', OWN/2, 'fail']; yield ['back', 'u', 'res', HOME/2, 'fail']; return; }
      else old = c.moved > 0 && R[j] > c.moved*60;
      yield ['back', 'u', 'res', HOME/2]; r.look = s.t - r.t0; r.old = old ? 1 : 0; const to = old ? 'old' : 'shop';
      yield ['go', 'u', to, SHOP/2, 'row']; if(old && c.dark){ r.bad = 1; yield ['back', 'u', to, SHOP/2, 'fail']; return; } yield ['back', 'u', to, SHOP/2];
    }});
}
const solve = kKeep(c=>{
  const q = run(c, 40000, 7, false), b = q.slice(q.length*.2 | 0), look = b.filter(r=> r.look), M = kStats(q, c.rps), per = c.rps/MANY;
  /* exact: a copy is fetched, then serves everyone for ttl seconds; so one lookup in 1 + (lookups in that time) walks */
  const walk = c.cold ? 1 : 1/(1 + per*c.ttl); return Object.assign(M, {look:look.length ? look.reduce((s, r)=> s + r.look, 0)/look.length : NaN, old:b.reduce((s, r)=> s + (r.old || 0), 0)/b.length, walk, seen:b.reduce((s, r)=> s + (r.walk || 0), 0)/b.length, asked:c.rps*walk*3600});
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Guests' : 'Coffee lovers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E};
  const gone = c.nsdown >= c.ns, M = solve(c); N.push(kPart('res', 'dns', tight ? 'Resolver' : 'Resolver nearby', 2.6, -2.2, {tag:c.cold ? 'remembers nothing' : M.walk > .5 ? '' : 'remembers', n:3})); E.push(['u', 'res']);
  if(!c.moved) N.push(kPart('root', 'dns', 'Root', 5.4, -3.6, {small:1}), kPart('tld', 'dns', '.example', 6.6, -1.5, {small:1})); N.push(kPart('own', 'dns', tight ? 'Its names' : c.ns > 1 ? `Shop’s names ×${c.ns}` : 'Shop’s names', c.moved ? 5.8 : 7, c.moved ? -1.4 : .9, {small:1, n:c.ns, down:c.nsdown, state:gone ? 'dead' : 'ok', tag:gone ? 'Down' : ''})); if(!c.moved) E.push(['res', 'root'], ['res', 'tld']); E.push(['res', 'own']);
  if(c.moved){ N.push(kPart('old', 'app', 'Old server', 2.1, 2.8, c.dark ? {state:'dead', tag:'Switched off'} : {tag:kPct(M.old) + ' come here'})); E.push(['u', 'old']); }
  N.push(kPart('shop', 'app', c.moved ? 'New server' : 'Coffee shop', c.moved ? 4.7 : 3.9, c.moved ? 2.6 : 2, {})); E.push(['u', 'shop']); return {nodes:N, edges:E};
}
const span = s=> s >= 3600 ? s/3600 + (s===3600 ? ' hour' : ' hours') : s/60 + (s===60 ? ' minute' : ' minutes');
const PANELS = {
  walk:(c, M)=> ['Finding the address', c.cold ? kWater([['Resolver', HOME, 'way'], ['Root', ROOT, 'way'], ['.example', TLD, 'way'], ['The shop’s', OWN, 'way']]) + kRow('Together', kMs(M.look)) : kWater([['Resolver', HOME, 'way']], HOME + ROOT + TLD + OWN) + kRow('On average', kMs(M.look), 'good') + kRow('Kept for', span(c.ttl))],
  keep:(c, M)=> ['How long to remember?', kBars([60, 300, 3600].map(t=>{ const X = solve(Object.assign({}, c, {ttl:t, cold:0, moved:0, nsdown:0})); return [span(t), X.asked, kN(X.asked) + ' an hour', '', t===c.ttl]; })) + kRow('Lookups', kN(c.rps*3600) + ' an hour') + kRow('Answered nearby', kPct(1 - M.walk), 'good')],
  move:(c, M)=>{ const P = Array.from({length:41}, (_, i)=> [i*1.5, Math.max(0, 1 - i*1.5*60/c.ttl)]); return ['Who still has the old address?', kCurve(P, [Math.min(60, c.moved), Math.max(0, 1 - c.moved*60/c.ttl)], 'the move', '60 min', c.dark && M.old > 0) + kRow(`After ${c.moved} minutes`, kPct(M.old), M.old > .01 ? 'bad' : 'good') + kRow('Everyone has the new one', 'after ' + span(c.ttl))]; },
  gone:(c, M)=> [`Name servers down for ${OUT} minutes`, kRow('The shop itself', 'works', 'good') + kRow('Answers kept for', span(c.ttl)) + kRow('Name servers left', Math.max(0, c.ns - c.nsdown) + ' of ' + c.ns, c.nsdown >= c.ns ? 'bad' : 'good') + kRow('Cannot find the shop', kPct(M.bad), M.bad > .001 ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('Kept for', span(c.ttl)) + kRow('Answered nearby', kPct(1 - M.walk), 'good') + kRow('Finding the address', kMs(M.look)) + kRow('Name servers', c.ns) + kRow('A move is over after', span(c.ttl))],
};
SD_LIVE.dns = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'who knows it?'], ['up', 'a hint'], ['fail', 'failed']], warm:()=> 1200, slow:14,
  cards:(c, M)=> [{k:'look', t:'Finding the address', v:M.look, fmt:kMs, tone:M.look < 20 ? 'good' : ''}, {k:'near', t:'Answered nearby', v:1 - M.walk, fmt:kPct, tone:M.walk < .1 ? 'good' : ''}, {k:'old', t:'Sent to the old server', v:M.old, fmt:kPct, tone:M.old > .01 ? 'warm' : ''}, kFailCard(M.bad)],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['cold', 'The resolver', v=> v ? 'knows nothing' : 'remembers'], ['ttl', 'Kept for', span], ['moved', 'The shop', v=> v ? `moved ${v} min ago` : 'stays'], [c=> c.moved ? c.dark : null, 'Old server', v=> v ? 'switched off' : 'still answers'], [c=> c.ns - c.nsdown, 'Name servers working']], [['Finding the address', M=> M.look, kMs, true], ['Sent to the old server', M=> M.old, kPct, true], ['Shop’s names asked', M=> M.asked, v=> kN(v) + ' an hour', true], ['Cannot reach the shop', M=> M.bad, kPct, true]]),
  operate:{
    start:{cold:0, rps:40, moved:10, dark:1}, rps:[20, 400], rate:'Lookups', counts:[{k:'ns', t:'Name servers of the shop', unit:'name server', most:4, down:'nsdown'}],
    segs:[{k:'ttl', t:'An answer is kept for', o:[[60, '1 minute'], [300, '5 minutes'], [3600, '1 hour'], [86400, '1 day']]}, {k:'moved', t:'The shop moved', o:[[0, 'No'], [1, '1 min ago'], [10, '10 min ago'], [60, '1 hour ago']]}, {k:'dark', t:'The old server', when:S=> S.moved, o:[[0, 'Still answers'], [1, 'Switched off']]}], panels:[['move', 'The move'], ['keep', 'Keeping'], ['gone', 'Outage']],
    why(c, M){
      if(c.nsdown >= c.ns) return `The shop works, but nobody can tell its address. Answers are kept for ${span(c.ttl)}, and the name servers have been gone for ${OUT} minutes, so **${kPct(M.bad)}** of visitors have already lost it.${c.ttl > 3600 ? ' Long memory helps in an outage.' : ''}`;
      if(c.moved && M.old > .001) return `**${kPct(M.old)}** still have the old address in memory, because an answer is kept for ${span(c.ttl)} and the shop moved ${c.moved} min ago. ${c.dark ? 'The old server is off, so they see an error.' : 'The old server still answers, so nobody notices.'}`;
      return `Of ${kN(c.rps*3600)} lookups an hour, **${kPct(1 - M.walk)}** are answered nearby. The shop’s own name server is asked ${kN(M.asked)} times an hour.${c.moved ? ' Everyone has the new address by now.' : ''}`;
    },
    goals:[
      {text:'The shop just moved. Let **nobody** see an error, without waiting.', test:(c, M)=> c.moved > 0 && c.moved <= 10 && c.ns===1 && M.bad < .001, win:'Keep both running, or make the old answer short-lived before you move.'},
      {text:'Switch the old server **off** after ten minutes and still lose nobody.', test:(c, M)=> c.moved===10 && c.dark===1 && M.bad < .001, win:'You lowered the time before the move, so ten minutes were enough.'},
      {text:'**Kill** the only name server and lose fewer than **5%** of visitors.', test:(c, M)=> !c.moved && c.ns===c.nsdown && M.bad < .05, win:'Remembered answers carry you through a short outage.'},
      {text:'Lose **one** name server and nobody at all.', test:(c, M)=> c.nsdown > 0 && c.ns > c.nsdown && !c.moved && M.bad < .001, win:'Every name should have at least two, in different places.'}],
  },
};
}
