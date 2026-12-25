/* 14-request-lifecycle.js: the live chapter "The life of a request". One click is followed through every place it has to
   visit. The time of a page is what the simulated visits add up to, never a figure written in the lesson. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kDiff, kDots, kKeep, kMs, kPart, kPct, kPlay, kRow, kStats, kWater } from './13u-live-kit.js';
{
const ASK = 60, APP = 8, FAST = 15, SLOW = 400, PICS = 12, LANES = 6, PIC = 10, EDGE = 12;
/* upto: how much of the way the story has shown (1 name, 2 line, 3 server, 4 database, 5 pictures); rtt: there and back to
   the server; name, open: the address is remembered, the line is still open; slow: a query without an index; near: the
   pictures come from a server close by */
const base = {rps:16, upto:1, rtt:90, name:0, open:0, slow:0, near:0};
const db = c=> c.slow ? SLOW : FAST, pics = c=> Math.ceil(PICS/LANES)*((c.near ? EDGE : c.rtt) + PIC);
const parts = c=> [['Address', c.name ? 0 : ASK, 'way'], ['Safe line', c.upto < 2 || c.open ? 0 : 2*c.rtt, 'way'], ['There, back', c.upto < 3 ? 0 : c.rtt, 'way'], ['Server', c.upto < 3 ? 0 : APP], ['Database', c.upto < 4 ? 0 : db(c), c.slow ? 'slow' : ''], ['Pictures', c.upto < 5 ? 0 : pics(c), 'way']].slice(0, c.upto + 1);
function run(c, n, seed, keep = true){
  return kPlay({n, rate:c.rps, seed, keep, even:1, look:3,
    *make(r){
      if(!c.name){ yield ['go', 'u', 'dns', ASK/2, 'ask']; yield ['back', 'u', 'dns', ASK/2, 'ask']; } if(c.upto < 2) return;
      if(!c.open) for(let k = 0; k < 2; k++){ yield ['go', 'u', 'app', c.rtt/2, 'up']; yield ['back', 'u', 'app', c.rtt/2, 'up']; } if(c.upto < 3) return;
      yield ['go', 'u', 'app', c.rtt/2]; yield APP; if(c.upto > 3){ yield ['go', 'app', 'db', db(c)*.1, 'ask']; yield db(c)*.8; yield ['back', 'app', 'db', db(c)*.1]; } yield ['back', 'u', 'app', c.rtt/2]; if(c.upto < 5) return;
      const from = c.near ? 'edge' : 'app', way = c.near ? EDGE : c.rtt; for(let k = 0; k < PICS/LANES; k++) yield ['all', Array.from({length:LANES}, function*(){ yield ['go', 'u', from, way/2, 'row']; yield PIC; yield ['back', 'u', from, way/2]; })];
    }});
}
const solve = kKeep(c=>{
  const M = kStats(run(c, 60, 7, false), c.rps), P = parts(c), way = P.filter(p=> p[2]==='way').reduce((s, p)=> s + p[1], 0) - (c.upto > 4 ? Math.ceil(PICS/LANES)*PIC : 0);
  const trips = (c.name ? 0 : 1) + (c.upto > 1 && !c.open ? 2 : 0) + (c.upto > 2 ? 1 : 0) + (c.upto > 4 ? Math.ceil(PICS/LANES) : 0);
  return {total:M.avg, way:way/M.avg, work:M.avg - way, trips, first:P.slice(0, 5).reduce((s, p)=> s + p[1], 0)};
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Visitor', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E};
  N.push(kPart('dns', 'dns', tight ? 'Names' : 'Name server', 2.2, -2.4, {tag:c.name ? 'not asked' : '', state:c.name ? 'dead' : 'ok'})); E.push(['u', 'dns']); if(c.upto < 2) return {nodes:N, edges:E};
  N.push(kPart('app', 'app', c.rtt > 150 ? 'Server, far away' : c.rtt < 40 ? 'Server, same city' : tight ? 'Server' : 'Museum server', 5, 0, {tag:c.open && c.upto > 2 ? 'line stays open' : ''})); E.push(['u', 'app']);
  if(c.upto > 3){ N.push(kPart('db', 'sql', 'Database', 8, 0, c.slow ? {tag:'slow query', state:'over'} : {})); E.push(['app', 'db']); }
  if(c.near){ N.push(kPart('edge', 'cdn', tight ? 'Nearby' : 'Copy nearby', 2.7, 2.5)); E.push(['u', 'edge']); }
  return {nodes:N, edges:E};
}
const water = c=> kWater(parts(c)), PANELS = {
  time:(c, M)=> ['Where the time goes', water(c) + kRow('Together', kMs(M.total))],
  way:(c, M)=> ['Travelling or working?', kBars([['On the way', M.way*M.total, kMs(M.way*M.total), '', true], ['Working', M.work, kMs(M.work), 'good']]) + kRow('Trips there and back', M.trips) + kRow('One trip takes', kMs(c.rtt))],
  sum:(c, M)=> ['First visit and next click', kBars([['First visit', solve(Object.assign({}, c, {name:0, open:0})).total, kMs(solve(Object.assign({}, c, {name:0, open:0})).total), ''], ['Next click', M.total, kMs(M.total), 'good', true]]) + water(c)],
};
SD_LIVE['request-lifecycle'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:12, legend:[['ask', 'a question'], ['up', 'opening the line']], warm:c=> 1500 + c.rtt,
  cards:(c, M)=> [{k:'total', t:'The page is ready in', v:M.total, fmt:kMs, tone:M.total < 200 ? 'good' : M.total > 700 ? 'bad' : ''}, {k:'trips', t:'Trips there and back', v:M.trips, fmt:v=> String(Math.round(v)), tone:''}, {k:'way', t:'Time on the way', v:M.way, fmt:kPct, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['name', 'The address', v=> v ? 'remembered' : 'looked up'], [c=> c.upto > 1 ? c.open : null, 'The line', v=> v ? 'still open' : 'opened first'], ['slow', 'The query', v=> v ? 'reads everything' : 'uses an index'], ['near', 'Pictures from', v=> v ? 'nearby' : 'the server'], ['rtt', 'One trip', kMs]], [['The page is ready in', M=> M.total, kMs, true], ['Trips there and back', M=> M.trips, v=> String(v), true], ['Time working', M=> M.work, kMs]]),
  operate:{
    start:{upto:5, slow:1}, counts:[], segs:[{k:'rtt', t:'The server is', o:[[10, 'In the same city'], [90, 'Across an ocean'], [250, 'On the other side']]}, {k:'name', t:'The address', o:[[0, 'Look it up'], [1, 'Remembered']]}, {k:'open', t:'The line', o:[[0, 'Open a new one'], [1, 'Still open']]}, {k:'slow', t:'The database query', o:[[1, 'Reads everything'], [0, 'Uses an index']]}, {k:'near', t:'Pictures come from', o:[[0, 'The server'], [1, 'A copy nearby']]}],
    panels:[['time', 'Time'], ['way', 'Way or work'], ['sum', 'Next click']],
    why(c, M){ const P = parts(c).slice().sort((a, b)=> b[1] - a[1])[0]; return `The page takes **${kMs(M.total)}**. The largest piece is “${P[0]}” with **${kMs(P[1])}**. ${M.way > .6 ? `Most of the time (${kPct(M.way)}) is spent on the way, in ${M.trips} trips of ${kMs(c.rtt)} or less. A faster server would hardly help.` : `The server and the database need ${kMs(M.work)} of it. Here faster work does help.`}`; },
    goals:[
      {text:'Find the largest piece and get the page under **600 ms**.', test:(c, M)=> M.total < 600, win:'Measure first. The largest piece is the one worth fixing.'},
      {text:'Move the server to the **other side** of the world. How bad is a first visit? Make it over **1.2 s**.', test:(c, M)=> c.rtt===250 && !c.name && !c.open && M.total > 1200, win:'The same work, but every trip is longer, and there are many trips.'},
      {text:'Keep it there and get under **350 ms**.', test:(c, M)=> c.rtt===250 && M.total < 350, win:'You cannot shorten the way. You can walk it less often.'}],
  },
};
}
