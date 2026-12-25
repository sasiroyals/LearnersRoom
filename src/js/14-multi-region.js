/* 14-multi-region.js: the live chapter "Multi-region systems". Half of the people live in Europe, half in America. First all data is
   in America, then on both sides, and then two people write the same thing at the same time. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const NEAR = 20, SEA = 90, WORK = 15, WRITES = .2, LAG = 150, W = 16, SHARED = .1, EDIT = 1000, TRIPS = 2, PRICE = 2000;
/* two: a second region in Europe; wr: where is it written: 'us' only in America, 'any' in the nearest, 'home' where this person or
   thing belongs; dead: America is gone */
const base = {rps:200, two:0, wr:'us', dead:0};
/* two changes to the same list clash when the second is made before the first has crossed the sea. Lists that people share are changed
   once a second on average, half of the time from the other side */
const clash = c=> c.two && c.wr==='any' && !c.dead ? 1 - Math.exp(-LAG/EDIT*.5) : 0;
function run(c, n, seed, keep = true){
  let A, B; return kPlay({n, rate:c.rps, seed, keep, look:14, setup(s){ A = s.st('us', W); B = s.st('eu', W); },
    *make(r, s){
      const eu = r.eu = s.R() < .5 ? 1 : 0, w = r.wr = s.R() < WRITES ? 1 : 0, who = eu ? 'ue' : 'ua', mine = eu ? 'eu' : 'us', cls = w ? 'up' : 'req', share = w && s.R() < SHARED; let at = eu && c.two ? 'eu' : 'us';
      if(c.dead) at = c.two ? 'eu' : 'us'; const far = at!==mine, one = far ? SEA/2 : NEAR/2;
      if(c.dead && !c.two){ yield ['go', who, at, one, cls]; r.bad = 1; yield ['back', who, at, one, 'fail']; return; }
      /* one trip to say hello, one to ask */
      yield ['go', who, at, one, 'ask']; yield ['back', who, at, one, 'ask']; yield ['go', who, at, one, cls]; yield ['in', at==='us' ? A : B, s.exp(WORK), who, cls];
      const own = c.wr==='home' ? share ? s.R() < .5 ? 'us' : 'eu' : mine : 'us';
      if(w && c.two && !c.dead){
        if(c.wr!=='any' && own!==at){ const back = at==='us'; r.sea = 1; yield [back ? 'go' : 'back', 'us', 'eu', SEA/2, 'up']; yield WORK; yield [back ? 'back' : 'go', 'us', 'eu', SEA/2, 'res']; }
        else { if(share && s.R() < clash(c)) r.lost = 1; s.side(function*(){ yield [at==='us' ? 'go' : 'back', 'us', 'eu', LAG, r.lost ? 'fail' : 'cdc']; }); }
      }
      yield ['back', who, at, one, 'res'];
    }});
}
const solve = kKeep(c=>{
  const q = run(c, 14000, 7, false).filter(r=> !r.bg), mean = a=> a.length ? a.reduce((s, r)=> s + r.t3 - r.t0, 0)/a.length : NaN, of = (eu, w)=> mean(q.filter(r=> !r.bad && r.eu===eu && r.wr===w));
  return Object.assign(kStats(q, c.rps), {bad:c.dead && !c.two ? 1 : 0, er:of(1, 0), ew:of(1, 1), ar:of(0, 0), aw:of(0, 1), clash:clash(c), day:c.rps*WRITES*SHARED*clash(c)*86400, price:PRICE*(c.two ? 2.2 : 1), gone:c.dead && c.two ? c.rps*.5*WRITES*LAG/1000 : 0});
});
function scene(c, tight){
  const N = [kPart('ua', 'client', tight ? 'US' : 'Americans', ...kAt(0, -2.4), {small:1}), kPart('ue', 'client', tight ? 'EU' : 'Europeans', ...kAt(0, 2.6), {small:1})], E = []; if(c.off) return {nodes:N, edges:E};
  N.push(kPart('us', 'sql', 'America', ...kAt(5, -2.4), c.dead ? {state:'dead', tag:'Gone'} : {tag:tight ? '' : c.two ? c.wr==='us' ? 'Writes here' : c.wr==='home' ? 'Americans’ data' : 'Reads and writes' : 'All data'})); if(!(c.dead && c.two)) E.push(['ua', 'us']); if(!c.two) E.push(['ue', 'us']);
  if(c.two){ N.push(kPart('eu', 'sql', 'Europe', ...kAt(5, 2.6), {low:1, tag:tight ? '' : c.dead ? 'Carries it all' : c.wr==='us' ? 'Reads only' : c.wr==='home' ? 'Europeans’ data' : 'Reads and writes'})); E.push(['ue', 'eu']); if(c.dead) E.push(['ua', 'eu']); else E.push(['us', 'eu']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), usd = v=> '$' + kN(v);
const PANELS = {
  far:(c, M)=> ['The sea is wide', kBars([['American reads', M.ar, kMs(M.ar), ''], ['European reads', M.er, kMs(M.er), M.er > 150 ? 'bad' : 'good'], ['European writes', M.ew, kMs(M.ew), M.ew > 150 ? 'bad' : 'good']]) + kRow('Across the sea', kMs(SEA) + ' both ways') + kRow('Trips for a request', TRIPS) + kRow('Faster servers', 'do not help', 'bad')],
  lag:(c)=> ['The copy is behind', kRow('Written in America', 'at once') + kRow('Seen in Europe', `${kMs(LAG)} later`, 'warm') + kRow('Reads', '8 in 10 requests', 'good') + kRow('Reads cross the sea', c.two ? 'no longer' : 'yes', c.two ? 'good' : 'bad') + kRow('Writes cross the sea', c.wr==='us' ? 'yes' : 'no', c.wr==='us' ? 'warm' : 'good')],
  both:(c, M)=> ['One list, two people', `<div class="st-rows">${kRow('Ada in Boston', 'adds milk')}${kRow('Ben in Berlin', 'adds bread')}</div>` + kRow('Second one', 'wins') + kRow('On the list', c.wr==='any' ? 'only bread' : 'milk and bread', c.wr==='any' ? 'bad' : 'good') + kRow('Lists that clash', kPct(M.clash), M.clash ? 'bad' : 'good') + kRow('In a day', kN(M.day), M.day ? 'bad' : 'good')],
  home:(c, M)=> ['Everybody has a home', kRow('Ada’s own data', 'lives in America') + kRow('Ben’s own data', 'lives in Europe') + kRow('A shared list', 'has one home, too') + kRow('Writes that cross', kPct(c.wr==='home' ? SHARED/2 : .5), 'good') + kRow('A European write', kMs(M.ew), M.ew > 150 ? 'bad' : 'good') + kRow('Clashes', M.day ? kN(M.day) + ' a day' : 'none', M.day ? 'bad' : 'good')],
  dead:(c, M)=> ['America is gone', kRow('Requests that fail', kPct(M.bad), M.bad ? 'bad' : 'good') + kRow('Americans now wait', kMs(M.ar), 'warm') + kRow('Europe’s work', '×2', 'warm') + kRow('Not yet copied', `the last ${kMs(LAG)}`, 'warm') + kRow('That is about', `${kN(M.gone)} changes`, 'warm')],
  tick:()=> ['One ticket is left', kRow('Both sides may sell', 'sold twice', 'bad') + kRow('One place decides', 'sold once', 'good') + kRow('Buyers far away wait', kMs(SEA) + ' more', 'warm') + kRow('Names, lists, photos', 'near you') + kRow('Money, tickets, rooms', 'in one place')],
  cost:(c)=> ['What it costs', kBars([['One region', PRICE, usd(PRICE), 'good', !c.two], ['Two regions', PRICE*2.2, usd(PRICE*2.2), 'bad', !!c.two]]) + kRow('All servers', 'twice') + kRow('Copying', 'a tenth more') + kRow('Every new part', 'must work in both') + kRow('One country', 'you do not need it')],
  sum:(c, M)=> ['The whole design', kRow('Reads', 'near you') + kRow('Your own data', 'has a home region') + kRow('Tickets and money', 'one place decides') + kRow('A region is lost', 'the other carries on') + kRow('A European read', kMs(M.er), 'good')],
};
SD_LIVE['multi-region'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'a change'], ['ask', 'hello'], ['cdc', 'a copy']], slow:8,
  cards:(c, M)=> [{k:'er', t:'A European read', v:M.er, fmt:v=> isFinite(v) ? kMs(v) : 'fails', tone:!isFinite(M.er) || M.er > 150 ? 'bad' : 'good'}, {k:'ew', t:'A European write', v:M.ew, fmt:v=> isFinite(v) ? kMs(v) : 'fails', tone:!isFinite(M.ew) || M.ew > 150 ? 'bad' : 'good'}, {k:'day', t:'Changes lost a day', v:M.day, fmt:v=> v < 1 ? 'none' : kN(v), tone:M.day >= 1 ? 'bad' : 'good'}, {k:'price', t:'A month', v:M.price, fmt:usd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['two', 'Regions', v=> v ? 'America and Europe' : 'America'], ['wr', 'Changes are written', v=> ({us:'in America', any:'in the nearest region', home:'where the data has its home'})[v]], ['dead', 'America', v=> v ? 'is gone' : 'works']], [['A European read', M=> M.er, kMs, true], ['A European write', M=> M.ew, kMs, true], ['Changes lost a day', M=> M.day, kN, true], ['Fail', M=> M.bad, kPct, true], ['A month', M=> M.price, usd, true]]),
  operate:{
    start:{}, rps:[20, 600], rate:'Requests', panels:[['far', 'The way'], ['both', 'Clashes'], ['home', 'Homes'], ['dead', 'If one is gone']],
    segs:[{k:'two', t:'Regions', o:[[0, 'America'], [1, 'America and Europe']]}, {k:'wr', t:'Changes are written', when:S=> S.two, o:[['us', 'In America'], ['any', 'In the nearest'], ['home', 'In their home']]}, {k:'dead', t:'America', o:[[0, 'Works'], [1, 'Is gone']]}],
    fix(c){ if(!c.two) c.wr = 'us'; return c; },
    why(c, M){
      if(M.bad) return 'All data was in America. Now **nobody** gets an answer, in Europe either.';
      if(c.dead) return `Europe carries everybody. Americans wait **${kMs(M.ar)}** now, but they get their answer. About ${kN(M.gone)} changes had not been copied yet.`;
      if(!c.two) return `Every request from Europe crosses the sea twice and back. A read takes **${kMs(M.er)}**, and an American one ${kMs(M.ar)}.`;
      if(c.wr==='us') return `Europeans read next door, in **${kMs(M.er)}**. But a change still goes to America, and takes **${kMs(M.ew)}**.`;
      if(c.wr==='any') return `Everything is quick on both sides. But when two people change one list at the same time, one change is **lost**: ${kN(M.day)} a day.`;
      return `Everybody’s data has a home nearby, so a European write takes **${kMs(M.ew)}**. Each thing is changed in one place only, so nothing is lost.`;
    },
    goals:[
      {text:'Let Europeans **read** in under 100 ms.', test:(c, M)=> M.er < 100, win:'A copy next door is worth more than any fast server.'},
      {text:'Let them **write** in under 100 ms and lose **nothing**.', test:(c, M)=> M.ew < 100 && M.day < 1 && !c.dead, win:'One home for each thing, and near its owner.'},
      {text:'Now switch **America off**. Nobody may get an error.', test:(c, M)=> c.dead===1 && M.bad < .001, win:'Slower for some, but still there.'}],
  },
};
}
