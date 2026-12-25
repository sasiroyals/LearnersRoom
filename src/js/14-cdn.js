/* 14-cdn.js: the live chapter "CDN". A film school in Paris sends pictures and clips to Paris and to Tokyo. Servers near
   the viewers keep copies: 1,000 files asked for unequally, a real store of limited size, and a time to live. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kDiff, kDots, kGate, kKeep, kLoad, kMs, kN, kOpen, kPart, kPct, kPlay, kPopular, kRow, kStats } from './13u-live-kit.js';
{
const FILES = 1000, NEAR = 20, FAR = 240, EDGE = 12, SEOUL = 45, W = 8, MS = 10, LIVE = .5, LIVE_MS = 100, LIVE_TTL = 2000, pop = kPopular(FILES);
/* edge: copies near the viewers; keep: how many files a place can store; ttl: seconds a copy is used; edited: minutes since
   the poster (the most wanted file) was changed; ver: a changed file gets a new name; live: the score page of a contest,
   kept two seconds; one: only one request fetches a missing copy; down: the place in Tokyo is dark */
const base = {rps:200, edge:0, keep:1000, ttl:3600, edited:0, ver:0, live:0, one:0, down:0};
function run(c, n, seed, keep = true, free = false){
  let org; const S = {pa:new Map(), to:new Map()}, wait = new Map();
  return kPlay({n, rate:c.rps, seed, keep, look:3, setup(s){ org = s.st('org', free ? 1e6 : W);
      if(c.edge) ['pa', 'to'].forEach(e=>{ for(let k = Math.min(c.keep, FILES) - 1; k >= 0; k--) S[e].set(k, s.R()*c.ttl*1000); if(c.live) S[e].set(FILES, s.R()*LIVE_TTL); }); },
    *make(r, s){
      const me = s.R() < .5 ? 'pa' : 'to', k = c.live && s.R() < LIVE ? FILES : pop.pick(s.R()), u = me==='pa' ? 'up' : 'ut', far = me==='pa' ? NEAR : FAR, ms = k===FILES ? LIVE_MS : MS; r.at = me;
      if(!c.edge){ yield ['go', u, 'org', far/2]; r.work = ms; yield ['in', org, k===FILES ? ms : s.exp(ms), u]; yield ['back', u, 'org', far/2]; return; }
      const e = me==='pa' ? 'epa' : c.down ? 'ese' : 'eto', way = e==='ese' ? SEOUL : EDGE, M = S[me]; yield ['go', u, e, way/2];
      const end = M.get(k); if(end!==undefined && end > s.t){ M.delete(k); M.set(k, end); r.hit = 1; r.old = k===0 && c.edited && !c.ver && s.R() < Math.max(0, 1 - c.edited*60/c.ttl) ? 1 : 0; yield ['back', u, e, way/2]; return; }
      const id = me + k; if(c.one && wait.has(id)){ r.near = 1; yield ['take', wait.get(id), u]; yield ['back', u, e, way/2]; return; }
      const G = c.one ? kGate(s, e) : null; if(G) wait.set(id, G);
      r.work = ms; yield ['go', e, 'org', far/2, 'ask']; yield ['in', org, k===FILES ? ms : s.exp(ms), e, 'ask']; yield ['back', e, 'org', far/2]; M.set(k, s.t + (k===FILES ? LIVE_TTL : c.ttl*1000)); while(M.size > c.keep + (c.live ? 1 : 0)) M.delete(M.keys().next().value);
      if(G){ wait.delete(id); kOpen(s, G); } yield ['back', u, e, way/2];
    }});
}
const count = (q, c)=>{ const b = q.slice(q.length*.1 | 0), s = f=> b.reduce((a, r)=> a + (f(r) || 0), 0)/b.length; return {hit:s(r=> r.hit), work:s(r=> r.work), org:c.rps*s(r=> r.work ? 1 : 0), old:s(r=> r.old)}; };
const solve = kKeep(c=>{
  const o = count(run(c, 24000, 7, false, true), c); o.busy = c.rps*o.work/1000/W; o.cap = c.rps/Math.max(1e-9, o.busy); if(o.busy >= 1) return Object.assign(o, {stuck:true, out:o.cap, bad:0, tokyo:Infinity, paris:Infinity});
  const q = run(c, 24000, 7, false), mid = w=>{ const T = q.filter(r=> r.at===w).map(r=> r.t3 - r.t0).sort((a, b)=> a - b); return T[T.length >> 1]; }; return Object.assign(kStats(q, c.rps), o, count(q, c), {paris:mid('pa'), tokyo:mid('to')});
});
function scene(c, tight){
  if(c.off) return {nodes:[kPart('up', 'client', tight ? 'Paris' : 'Viewers in Paris', 0, -1.7), kPart('ut', 'client', tight ? 'Tokyo' : 'Viewers in Tokyo', 0, 1.7)], edges:[]};
  const M = solve(c), N = [kPart('up', 'client', tight ? 'Paris' : 'Viewers in Paris', 0, c.edge ? -2.3 : -1.7), kPart('ut', 'client', tight ? 'Tokyo' : 'Viewers in Tokyo', 0, c.edge ? 2.1 : 1.7)], E = []; const org = kPart('org', 'blob', tight ? 'School' : 'Film school, Paris', c.edge ? 7 : 5, c.edge ? -.4 : 0, kLoad(M.busy));
  if(!c.edge){ N.push(org); return {nodes:N, edges:[['up', 'org'], ['ut', 'org']]}; }
  const tag = {tag:kPct(M.hit) + ' found'}; N.push(kPart('epa', 'cdn', tight ? 'Copies' : 'Copies in Paris', 3, -2.3, tag)); N.push(kPart('eto', 'cdn', tight ? 'Copies' : 'Copies in Tokyo', 3, c.down ? 1.1 : 2.1, c.down ? {state:'dead', tag:tight ? '' : 'Down'} : Object.assign({low:tight ? 1 : 0}, tag))); E.push(['up', 'epa'], ['epa', 'org']);
  if(c.down){ N.push(kPart('ese', 'cdn', tight ? 'Seoul' : 'Copies in Seoul', 3.6, 3.9, tight ? {} : tag)); E.push(['ut', 'ese'], ['ese', 'org']); } else E.push(['ut', 'eto'], ['eto', 'org']); N.push(org); return {nodes:N, edges:E};
}
const PANELS = {
  far:(c, M)=> ['Half of the viewers get it in', kBars([['In Paris', M.paris, M.stuck ? 'no limit' : kMs(M.paris), M.stuck ? 'bad' : 'good'], ['In Tokyo', M.tokyo, M.stuck ? 'no limit' : kMs(M.tokyo), M.stuck ? 'bad' : '', true]]) + kRow('Tokyo to Paris and back', FAR + ' ms') + (c.edge ? kRow('Tokyo to its copies', EDGE + ' ms', 'good') : '')],
  hit:(c, M)=> ['How many files to keep nearby', kBars([10, 50, 200, 1000].map(k=>{ const X = solve(Object.assign({}, c, {keep:k})); return [`${k} files`, X.hit, kPct(X.hit) + ' found', '', k===c.keep]; })) + kRow('The school is asked', kN(M.org) + '/s')],
  old:(c, M)=> ['The poster was changed', kRow('How long ago', c.edited + ' min') + kRow('A copy is used for', c.ttl >= 3600 ? '1 hour' : c.ttl + ' s') + kRow('Its name', c.ver ? 'new: poster.v2' : 'the same', c.ver ? 'good' : 'bad') + kRow('Old posters shown', kPct(M.old/pop.p(0)), M.old ? 'bad' : 'good')],
  herd:(c, M)=> ['The score is kept for 2 s', kRow('Making it takes', LIVE_MS + ' ms') + kRow('Asked for meanwhile', '≈ ' + kN(c.rps*.5*(c.live ? LIVE : 0)*(LIVE_MS + (NEAR + FAR)/2)/1000) + ' times') + kRow('That go to the school', c.one ? '1' : 'all of them', c.one ? 'good' : 'bad') + kRow('School busy', kPct(M.busy), M.busy > .7 ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('Serving', kN(c.rps) + '/s', 'good') + kRow('Answered nearby', kPct(M.hit), 'good') + kRow('The school is asked', kN(M.org) + '/s') + kRow('Tokyo gets it in', kMs(M.tokyo)) + kRow('Old files shown', kPct(M.old), 'good')],
};
SD_LIVE.cdn = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'fetching a copy']], warm:()=> 1400,
  cards:(c, M)=> [{k:'pa', t:'Paris, half in', v:M.stuck ? NaN : M.paris, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'p99', t:M.stuck ? 'A new request waits' : 'Tokyo, half in', v:M.stuck ? NaN : M.tokyo, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : M.tokyo > 100 ? 'warm' : 'good'}, {k:'hit', t:'Answered nearby', v:M.hit, fmt:kPct, tone:M.hit > .8 ? 'good' : ''}, kBusyCard(M.busy, 'School busy')],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Traffic', v=> kN(v) + '/s'], ['edge', 'Copies near the viewers', v=> v ? 'yes' : 'no'], [c=> c.edge ? c.keep : null, 'Files kept nearby', kN], [c=> c.edge ? c.ttl : null, 'A copy is used for', v=> v >= 3600 ? '1 hour' : v + ' s'], ['edited', 'The poster', v=> v ? 'changed' : 'the same'], ['ver', 'A changed file', v=> v ? 'gets a new name' : 'keeps its name'], ['live', 'Live score', v=> v ? 'on' : 'off'], ['one', 'A missing copy is fetched by', v=> v ? 'one' : 'everyone'], ['down', 'Copies in Tokyo', v=> v ? 'down' : 'working']], [['Tokyo gets it in', M=> M.tokyo, v=> isFinite(v) ? kMs(v) : 'no limit', true], ['The school is asked', M=> M.org, v=> kN(v) + '/s', true], ['Old files shown', M=> M.old, kPct, true]]),
  operate:{
    start:{rps:600}, rps:[50, 5000], counts:[],
    segs:[{k:'edge', t:'Copies near the viewers', o:[[0, 'No'], [1, 'Yes']]}, {k:'keep', t:'Files a place can keep', when:S=> S.edge, o:[[10, '10'], [50, '50'], [200, '200'], [1000, 'All 1,000']]}, {k:'edited', t:'The poster changed', o:[[0, 'No'], [10, '10 min ago']]}, {k:'ttl', t:'A copy is used for', when:S=> S.edge, o:[[60, '1 minute'], [3600, '1 hour']]}, {k:'ver', t:'A changed file', when:S=> S.edge, o:[[0, 'Keeps its name'], [1, 'Gets a new name']]}, {k:'live', t:'Live score page', o:[[0, 'Off'], [1, 'On']]}, {k:'one', t:'A missing copy is fetched by', when:S=> S.edge, o:[[0, 'Everyone'], [1, 'One']]}, {k:'down', t:'The place in Tokyo', when:S=> S.edge, o:[[0, 'Works'], [1, 'Is down']]}],
    panels:[['far', 'Distance'], ['hit', 'Files kept'], ['old', 'Old files'], ['herd', 'Live score']],
    why(c, M){
      if(M.stuck) return `**${kN(M.org)}** requests a second reach the school in Paris, more work than it can do. ${c.edge ? c.live && !c.one ? 'Each time the score runs out, a crowd fetches it at once.' : 'Too few files are kept nearby.' : 'Every viewer in the world asks the same place.'}`;
      if(!c.edge) return `Every file comes from Paris. Viewers in Tokyo wait **${kMs(M.tokyo)}**, and ${FAR} ms of that is distance. A faster server would not help them.`;
      if(M.old > .0001) return `A copy is used for ${c.ttl/3600} hour, whatever happens in Paris. The poster changed ${c.edited} min ago, and **${kPct(M.old/pop.p(0))}** of those who ask for it still get the old one.`;
      if(c.down) return `The place in Tokyo is dark, so its viewers are sent to the next one, in Seoul. They wait **${kMs(M.tokyo)}** instead of ${EDGE} ms. Nobody had to do anything.`;
      return `**${kPct(M.hit)}** of requests end at a copy nearby. Tokyo gets half of its files in **${kMs(M.tokyo)}**, and the school is asked only ${kN(M.org)} times a second.`;
    },
    goals:[
      {text:'Bring Tokyo under **20 ms**.', test:(c, M)=> !M.stuck && M.tokyo < 20, win:'You cannot make the distance shorter. You can store the answer on this side of it.'},
      {text:'Serve **3,000** a second or more with the school under **50%** busy.', test:(c, M)=> c.rps >= 3000 && !M.stuck && M.busy < .5, win:'Copies carry the load as well as the distance.'},
      {text:'The poster **changed**. Show no old one and keep copies for an **hour**.', test:(c, M)=> !!c.edge && c.edited > 0 && c.ttl===3600 && M.old===0, win:'A new name is a new file. Nobody has an old copy of it.'},
      {text:'Turn on the **live score** at 3,000 a second and keep the school under **50%** busy.', test:(c, M)=> !!c.live && c.rps >= 3000 && !M.stuck && M.busy < .5, win:'One fetches the score, the rest wait a moment for it.'}],
  },
};
}
