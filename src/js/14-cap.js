/* 14-cap.js: the live chapter "Consistency and CAP". Two data centres sell seats for the same shows. The sim keeps what each of
   them knows, so a seat that is sold twice is really sold twice. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const NEAR = 20, SEA = 40, COAST = 10, OVER = 50, WORK = 4, SEATS = 500, SHOW = 5000, PATIENCE = 100;
/* split: the line between the two is cut; how: wait for the other one, or sell at once; vote: a small third site near New York;
   alt: Europeans are sent to New York when London may not sell; what: seats, or likes, which can simply be added up */
const base = {rps:40, split:0, how:'wait', vote:0, alt:0, what:'seat'};
function run(c, n, seed, keep = true){
  let known = {}, sold = {};
  const free = (set, R)=>{ for(let k = 0; k < 40; k++){ const x = Math.floor(R()*SEATS); if(!set.has(x)) return x; } for(let x = 0; x < SEATS; x++) if(!set.has(x)) return x; return -1; };
  const of = (o, k)=> o[k] || (o[k] = new Set());
  return kPlay({n, rate:c.rps, seed, keep, look:4,
    *make(r, s){
      const eu = s.R() < .5, me = eu ? 'eu' : 'us', home = eu ? 'lon' : 'nyc', other = eu ? 'nyc' : 'lon', cut = c.split && c.how==='wait' && eu && c.vote, at = cut && c.alt ? 'nyc' : home, way = at===home ? NEAR : OVER; r.eu = eu ? 1 : 0;
      yield ['go', me, at, way]; const show = Math.floor(s.t/SHOW);
      if(c.how==='wait'){
        /* more than half of the sites must agree: both of two, or two of three */
        const near = c.vote && at==='nyc', ok = near || !c.split, ask = near ? 'vote' : at==='nyc' ? 'lon' : 'nyc', d = near ? COAST : SEA;
        const W = [ask, at].sort().join()===['lon', 'nyc'].join() ? ['lon', 'nyc'] : ['nyc', 'vote'], on = at===W[0];
        yield [on ? 'go' : 'back', W[0], W[1], d, ok ? 'up' : 'fail'];
        if(!ok){ yield PATIENCE - d; r.bad = 1; yield ['back', me, at, way, 'fail']; return; }
        yield WORK; if(c.what==='seat'){ const S = of(sold, show), x = free(S, s.R); S.add(x); } yield [on ? 'back' : 'go', W[0], W[1], d, 'up'];
      } else {
        yield WORK; if(c.what==='seat'){ const K = of(known, at + show), x = free(K, s.R), S = of(sold, show); if(S.has(x)){ r.twice = 1; r.seat = x; } S.add(x); K.add(x); if(!c.split) s.at(s.t + SEA, ()=> of(known, other + show).add(x)); }
        if(!c.split) s.side(function*(){ yield [at==='lon' ? 'go' : 'back', 'lon', 'nyc', SEA, 'cdc']; });
      }
      yield ['back', me, at, way];
    }});
}
const med = a=> a.length ? a.sort((x, y)=> x - y)[a.length >> 1] : NaN;
const solve = kKeep(c=>{ const q = run(c, 8000, 7, false).filter(r=> !r.bg), ok = q.filter(r=> !r.bad), t = r=> r.t3 - r.t0, X = q.find(r=> r.twice); return Object.assign(kStats(q, c.rps), {twice:q.filter(r=> r.twice).length/q.length, eu:med(ok.filter(r=> r.eu).map(t)), us:med(ok.filter(r=> !r.eu).map(t)), seat:X ? X.seat + 1 : 0}); });
function scene(c, tight){
  const N = [kPart('eu', 'client', tight ? 'Europe' : 'Buyers in Europe', 0, 0), kPart('us', 'client', tight ? 'America' : 'Buyers in America', ...kAt(0, 3.6))], E = []; if(c.off) return {nodes:N, edges:E}; const no = c.split && c.how==='wait';
  N.push(kPart('lon', 'sql', 'London', ...kAt(3.8, -1), no ? {state:'over', tag:'Sells nothing'} : {}), kPart('nyc', 'sql', tight ? 'N. York' : 'New York', ...kAt(3.8, 2.6), Object.assign({low:1}, no && !c.vote ? {state:'over', tag:'Sells nothing'} : {})));
  E.push(['eu', 'lon'], ['us', 'nyc'], ...(c.split && (c.vote || c.how==='go') ? [] : [['lon', 'nyc']]));
  if(c.vote){ N.push(kPart('vote', 'registry', tight ? 'Third' : 'Third site', ...kAt(6.6, 1.2), {small:1})); E.push(['nyc', 'vote']); } if(c.alt && no && c.vote) E.push(['eu', 'nyc', 'dash']);
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pc = v=> v > 0 && v < .1 ? (v*100).toFixed(1) + '%' : kPct(v);
const PANELS = {
  agree:(c, M)=> ['May I sell this seat?', kRow('Sites', c.vote ? 3 : 2) + kRow('Must agree', '2') + kRow('Line to London', c.split ? 'cut' : 'works', c.split ? 'bad' : 'good') + kRow('New York can sell', c.split && !c.vote ? 'no' : 'yes', c.split && !c.vote ? 'bad' : 'good') + kRow('London can sell', c.split ? 'no' : 'yes', c.split ? 'bad' : 'good')],
  twice:(c, M)=> ['Both sell on', kRow('London knows', 'its own sales') + kRow('New York knows', 'its own sales') + kRow('Of 1,000 sales', `${Math.round(M.twice*1000)} seats twice`, M.twice > .005 ? 'bad' : 'good') + (M.seat ? kRow(`Seat ${M.seat}`, 'two owners', 'bad') : '') + kRow('Cannot buy', kPct(M.bad), M.bad ? 'bad' : 'good')],
  who:(c, M)=> ['How long does it take?', kBars([['Europe', M.eu], ['America', M.us]].map(([t, v])=> [t, isFinite(v) ? v : 0, isFinite(v) ? kMs(v) : 'refused', isFinite(v) ? '' : 'bad'])) + kRow('London sells', c.split ? 'nothing' : 'yes', c.split ? 'bad' : 'good') + kRow('Europeans go to', c.split && c.alt ? 'New York' : 'London') + kRow('Seats sold twice', pc(M.twice), 'good')],
  price:(c)=> ['On a normal day', kBars([['Ask first', 'wait'], ['Sell at once', 'go']].map(([t, how])=>{ const X = like(c, {how, split:0}); return [t, X.eu, kMs(X.eu), '', c.how===how]; })) + [['Ask first', 'wait'], ['Sell at once', 'go']].map(([t, how])=>{ const v = like(c, {how, split:0}).twice; return kRow(t + ', twice', pc(v), v ? 'bad' : 'good'); }).join('')],
  likes:(c, M)=> ['Seats, or likes?', kRow('London counts', '+3 likes') + kRow('New York counts', '+5 likes') + kRow('Line is back', '+8, no quarrel', 'good') + kRow('Cannot like', kPct(M.bad), M.bad ? 'bad' : 'good') + kRow('A like takes', kMs(M.p50), 'good')],
  sum:()=> ['The whole design', kRow('Seats, money', 'ask first') + kRow('Likes, views', 'answer at once') + kRow('Cut', 'the bigger half sells') + kRow('The others', 'are sent there') + kRow('Sold twice', 'never', 'good')],
};
SD_LIVE.cap = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'asks the other site'], ['cdc', 'tells it later'], ['fail', 'refused']], slow:8,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.p50, fmt:kMs, tone:''}, Object.assign(kFailCard(M.bad), {t:c.what==='like' ? 'Cannot like' : 'Cannot buy'}), {k:'twice', t:'Seats sold twice', v:M.twice, fmt:pc, tone:M.twice > .005 ? 'bad' : M.twice ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Sales', v=> kN(v) + '/s'], ['split', 'The line between them', v=> v ? 'is cut' : 'works'], ['how', 'Before selling', v=> v==='wait' ? 'more than half must agree' : 'nobody is asked'], ['vote', 'A third site', v=> v ? 'has a vote' : 'none'], ['alt', 'Europeans', v=> v ? 'are sent to New York' : 'stay in London'], ['what', 'It is about', v=> v==='seat' ? 'seats' : 'likes']], [['Cannot buy', M=> M.bad, kPct, true], ['Sold twice', M=> M.twice, pc, true], ['Half answered in', M=> isFinite(M.p50) ? M.p50 : null, kMs, true]]),
  operate:{
    start:{split:1}, rps:[10, 80], rate:'Sales', panels:[['agree', 'Who may sell'], ['twice', 'Sold twice'], ['price', 'A normal day']],
    segs:[{k:'split', t:'The line', o:[[0, 'Works'], [1, 'Is cut']]}, {k:'how', t:'Before selling', o:[['wait', 'Ask the others'], ['go', 'Ask nobody']]}, {k:'vote', t:'Third site', o:[[0, 'None'], [1, 'Has a vote']]}, {k:'alt', t:'When London may not sell', when:S=> S.vote && S.how==='wait', o:[[0, 'Say sorry'], [1, 'Send to New York']]}, {k:'what', t:'It is about', o:[['seat', 'Seats'], ['like', 'Likes']]}],
    why(c, M){
      if(c.how==='go') return c.what==='like' ? 'Both count for themselves and add it up later. Likes cannot collide, so **answering at once costs nothing**.' : c.split ? `Everybody can buy, and **${Math.round(M.twice*1000)} of 1,000** sales are for a seat the other city has sold already.` : `Quick, and nearly right. For ${kMs(SEA)} the other city does not know about a sale, and now and then that is enough.`;
      if(c.split && !c.vote) return 'Two sites, and neither can ask the other. New York cannot know if London is dead or still selling, so **both have to stop**.';
      if(c.split) return c.alt ? `London may not sell, so Europeans buy in New York. It takes ${kMs(M.eu)}, and it works.` : 'New York and the third site are two of three, so they may go on. London is alone and **has to refuse**.';
      return `Every sale asks another site first. Nothing is sold twice, and a European waits **${kMs(M.eu)}**.`;
    },
    goals:[
      {text:'The line is cut. Let **half** of the people buy, and sell nothing twice.', test:(c, M)=> c.split===1 && c.what==='seat' && M.bad < .6 && M.twice===0, win:'With three votes there is always a bigger half.'},
      {text:'Let **everybody** buy, and sell nothing twice.', test:(c, M)=> c.split===1 && c.what==='seat' && M.bad < .001 && M.twice===0, win:'London is still closed. Its buyers are not.'},
      {text:'Find something where **asking nobody** does no harm.', test:(c, M)=> c.split===1 && c.how==='go' && M.twice===0 && M.bad < .001, win:'The choice belongs to the data, not to the company.'}],
  },
};
}
