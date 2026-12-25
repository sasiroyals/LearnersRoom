/* 14-rec-feed.js: the live design "Recommendation feed". Thirty videos out of fifty million, in a blink. The search comes from aiVector; how quickly a video is
   weighed up and how many are watched are assumptions that are written down here. */
import { SD_LIVE } from './13s-story.js';
import { kaiSec, kaiStops } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { aiVector } from './70-aisd-1-retrieval.js';
{
const ALL = 5e7, V = aiVector({n:ALL, dims:128}), SPEED = 5e4, PAGE = 30, ASK = .025, NET = .04, KNOW = .004, SLOTS = 2, NEWS = 5e5, SERVER = 400;   /* videos; how many a server weighs up in a second; on a page; s for 500 of them; s on the way, s to read what is known of Lee; places for new ones; new videos in a day; dollars for a server in a month (assumed) */
const LIKE = {fresh:.12, all:.42, two:.4}, OLD = .72, SAME = .7, NEWCOST = .985;   /* of 30 videos, how many are watched: the newest, the best of all, the best of 500; with what was known last night; if they are all alike; with two places for new ones (assumed) */
/* rps feeds a second; how: 'fresh' the newest, 'all' weigh up every video, 'two' first find, then weigh up; from: how many are found; know: what Lee likes is from last 'night' or from 'now'; mix: at most three from one channel; give: places for new videos; n: servers that weigh up */
const base = {rps:1, how:'fresh', from:500, know:'night', mix:0, give:0, n:1};
const solve = kKeep(c=>{
  const each = c.how==='fresh' ? 0 : c.how==='all' ? ALL : c.from, work = each/SPEED, use = c.rps*work/c.n, gain = c.how!=='two' ? 1 : c.from===2000 ? 1.02 : c.from===100 ? .85 : 1, line = use < 1 ? use/(1 - use)/2*work/c.n : Infinity;
  const like = LIKE[c.how]*gain*(c.how==='fresh' ? 1 : (c.know==='night' ? OLD : 1)*(c.mix ? 1 : SAME))*(c.give ? NEWCOST : 1), took = NET + (c.how==='fresh' ? .002 : KNOW + (c.how==='two' ? V.ms/1000 : 0) + work/(c.how==='all' ? c.n : 1) + line);
  const o = {each, work, use, busy:use, like, watched:PAGE*like, need:Math.max(1, Math.ceil(c.rps*work/.8)), views:c.give ? c.rps*SLOTS*86400/NEWS : 0, month:c.n*SERVER, bad:0};
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:c.n/work, took:c.how==='all' ? NET + KNOW + work/c.n : NaN}) : Object.assign(o, {took});
});
const thin = c=> Math.max(1, Math.round(c.rps/5));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, q = kaiStops({n, rate:c.rps/z, seed, keep, look:280, front:['u', 'app'], seats:M.stuck ? {rk:2} : undefined, stops:(s, r)=>{ r.end = s.R() < M.like*2 ? 'res' : 'wait'; return c.how==='fresh' ? [['v', .002, 0]] : [['kn', KNOW, 0], ...(c.how==='two' ? [['v', V.ms/1000, 0]] : []), ['rk', M.stuck ? 3 : Math.max(.03, M.work), 0]]; }});
  if(!keep || c.how==='fresh') return q; const put = (t, L)=>{ let at = t; const leg = L.map(([a, b, cls])=>{ const l = [0, a, b, at, at + 380, cls, false]; at += 420; return l; }); q.push({t0:t, t3:at, show:at, bg:1, leg}); };
  if(c.know==='now') for(let t = 300; t < 40000; t += 520) put(t, [['u', 'ev', 'cdc'], ['ev', 'kn', 'cdc']]);
  if(c.give) for(let t = 200; t < 40000; t += 1300) put(t, [['mia', 'v', 'up']]);
  return q.sort((a, b)=> a.t0 - b.t0);
}
function scene(c, tight){
  const N = [kPart('u', 'client', c.rps < 5 ? 'Lee' : 'Everybody', ...kAt(0, .2))], X = []; if(c.off) return {nodes:N, edges:X}; const M = solve(c), rank = c.how!=='fresh';
  N.push(kPart('app', 'app', tight ? 'Feed' : 'The feed', ...kAt(3.1, .2), {tag:c.mix ? '3 from a channel' : ''}), kPart('v', 'vector', tight ? 'Videos' : '50M videos', ...kAt(6.3, -1.9), {tag:c.how==='two' ? `finds ${kN(c.from)}` : ''})); X.push(['u', 'app']); if(c.how!=='all') X.push(['app', 'v']);
  if(rank){ N.push(kPart('kn', 'cache', tight ? 'Tastes' : 'What Lee likes', ...kAt(3.4, -2.5), {small:1, tag:c.know==='now' ? 'seconds old' : 'from last night', state:c.know==='now' ? 'ok' : 'warm'}), kPart('rk', 'gpu', c.n > 1 ? c.n + ' that weigh up' : 'Weighs up', ...kAt(6.8, 1), Object.assign({n:Math.min(4, c.n)}, kLoad(M.use)))); X.push(['app', 'kn'], ['app', 'rk']); if(c.how==='all') X.push(['v', 'rk']); }
  if(rank && c.know==='now'){ N.push(kPart('ev', 'stream', tight ? 'Seen' : 'What was seen', ...kAt(.4, -2.3), {small:1})); X.push(['u', 'ev'], ['ev', 'kn']); }
  if(c.give){ N.push(kPart('mia', 'client', 'Mia', ...kAt(9.2, -2.4), {small:1, tag:'new'})); X.push(['mia', 'v']); }
  return {nodes:N, edges:X};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), of30 = v=> `${Math.round(v)} of 30`, time = s=> s >= 100 ? Math.round(s/60) + ' min' : kaiSec(s);
const PANELS = {
  fresh:(c, M)=> ['The newest thirty', kRow('Cat in Lima', 'watched', 'good') + kRow('Lorry, reversing', 'swiped away', 'bad') + kRow('A birthday, 4 h', 'swiped away', 'bad') + kRow('Football, 1974', 'swiped away', 'bad') + kRow('Lee watches', of30(M.watched), 'bad') + kRow('New in a day', kN(NEWS)) + kRow('It takes', kaiSec(M.took), 'good')],
  all:(c, M)=> ['Weigh up every one', kRow('A model asks', 'will Lee watch this?') + kRow('For one', '20 millionths of a s', 'good') + kRow('Videos', '50 million', 'bad') + kRow('For one feed', time(ALL/SPEED), 'bad') + kRow('The thirty are', 'very good') + kRow('Lee is', 'gone', 'bad')],
  two:(c, M)=> ['First find, then weigh up', kBars([['All videos', 500, '50M', 'bad'], ['Found', Math.max(6, c.from/100), kN(c.from)], ['On the page', 1, '30', 'good']]) + kRow('Find, by nearness', `${V.ms.toFixed(1)} ms`, 'good') + kRow('Weigh up', kaiSec(c.from/SPEED), 'good') + kRow('Not looked at', kN(ALL - c.from)) + kRow('Lee watches', of30(M.watched), M.watched > 7 ? 'good' : 'warm')],
  now:(c, M)=> ['Lee has started to cook', kRow('Just now', 'three times pasta') + kRow('What is known', c.know==='now' ? 'likes cooking, now' : 'likes football', c.know==='now' ? 'good' : 'bad') + kRow('It is', c.know==='now' ? 'some seconds old' : 'from last night', c.know==='now' ? 'good' : 'bad') + kRow('The model itself', 'is taught at night') + kRow('Lee watches', of30(M.watched), c.know==='now' ? 'good' : 'bad')],
  mix:(c, M)=> ['Thirty times pasta', kRow('Best for Lee', 'pasta, 0.91') + kRow('Next best', 'pasta, 0.90', c.mix ? '' : 'bad') + kRow('And then', 'pasta, 0.90', c.mix ? '' : 'bad') + kRow('From one channel', c.mix ? 'three at most' : 'as many as there are', c.mix ? 'good' : 'bad') + kRow('So number 4 is', c.mix ? 'a dog on a boat' : 'pasta', c.mix ? 'good' : 'bad') + kRow('Lee watches', of30(M.watched), c.mix ? 'good' : 'bad')],
  mia:(c, M)=> ['Mia’s first video', kRow('Seen by', c.give ? `some ${kN(M.views)}, today` : 'nobody', c.give ? 'good' : 'bad') + kRow('So the model', c.give ? 'gets to know it' : 'knows nothing of it', c.give ? 'good' : 'bad') + kRow('So it is shown', c.give ? 'if people like it' : 'to nobody', c.give ? 'good' : 'bad') + kRow('Places for new ones', c.give ? '2 of 30' : 'none') + kRow('That costs Lee', 'a fifth of a video', 'warm') + kRow('It brings', 'the next Mia', 'good')],
  load:(c, M)=> ['Eight in the evening', kRow('Feeds', kN(c.rps) + '/s') + kRow('To weigh up', kN(c.rps*c.from/1e6) + 'M videos/s') + kBars([['It would take', M.need, M.need + ' servers', M.need > c.n ? 'bad' : ''], ['There are', c.n, String(c.n), M.need > c.n ? '' : 'good']]) + kRow('The search', `one does ${kN(V.qps)}/s`, 'good') + kRow('An answer in', M.stuck ? 'no time' : kaiSec(M.took), M.stuck ? 'bad' : 'good')],
  from:(c)=> ['How many are weighed up?', kBars([100, 500, 2000].map(k=>{ const x = like(c, {from:k}); return [kN(k), x.need, x.need + ' servers', k===2000 ? 'bad' : '', k===c.from]; })) + [100, 500, 2000].map(k=> kRow(`With ${kN(k)}, Lee watches`, like(c, {from:k}).watched.toFixed(1), k===500 ? 'good' : '')).join('') + kRow('More brings', 'hardly any more', 'warm')],
  goal:()=> ['What are you aiming at?', kRow('Longest watched', 'rows and rubbish', 'bad') + kRow('Most liked', 'cats') + kRow('Comes back tomorrow', 'better', 'good') + kRow('“Not for me”', 'must count, too', 'good') + kRow('Some things', 'are never shown', 'good') + kRow('The model does', 'just what you ask', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('Feeds', kN(c.rps) + '/s') + kRow('Out of', '50 million') + kRow('In', M.stuck ? 'no time' : kaiSec(M.took), 'good') + kRow('Lee watches', of30(M.watched), 'good') + kRow('What Lee likes', 'is seconds old', 'good') + kRow('New ones', 'get their chance', 'good')],
};
SD_LIVE['rec-feed'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['wait', 'swiped away'], ['cdc', 'what was seen']], warm:()=> 2500,
  cards:(c, M)=> [{k:'watched', t:'Lee watches', v:M.watched, fmt:of30, tone:M.watched > 11 ? 'good' : M.watched > 7 ? 'warm' : 'bad'}, {k:'took', t:'The page is there in', v:M.took, fmt:v=> isFinite(v) ? time(v) : 'no end', tone:!isFinite(M.took) || M.took > .5 ? 'bad' : 'good'}, {k:'busy', t:'Servers', v:M.use, fmt:v=> v ? v > 9.9 ? kN(v) + '× too few' : kPct(v) + ' busy' : 'not needed', tone:M.use >= 1 ? 'bad' : M.use > .85 ? 'warm' : 'good'}, {k:'views', t:'New ones are seen', v:M.views, fmt:v=> v ? kN(v) + ' times' : c.how==='fresh' ? 'for a moment' : 'never', tone:c.how==='fresh' ? '' : M.views ? 'good' : 'warm'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Feeds', v=> kN(v) + '/s'], ['how', 'It shows', v=> ({fresh:'the newest', all:'the best of all', two:'the best of those it finds'})[v]], ['from', 'It weighs up', kN], ['know', 'What Lee likes', v=> v==='now' ? 'is seconds old' : 'is from last night'], ['mix', 'From one channel', v=> v ? 'three at most' : 'any number'], ['give', 'New videos', v=> v ? 'get 2 of 30 places' : 'get no place'], ['n', 'Servers', kN]], [['Lee watches', M=> M.watched, of30, false], ['The page is there in', M=> isFinite(M.took) ? M.took : null, time, true]]),
  operate:{
    start:{rps:1000, how:'two', n:30}, rps:[100, 10000], rate:'Feeds', panels:[['now', 'What Lee likes'], ['mix', 'The mix'], ['load', 'The machines'], ['mia', 'New videos']],
    segs:[{k:'know', t:'What Lee likes', o:[['night', 'From last night'], ['now', 'From just now']]}, {k:'mix', t:'From one channel', o:[[0, 'Any number'], [1, 'Three at most']]}, {k:'give', t:'New videos', o:[[0, 'No place'], [1, '2 of 30']]}, {k:'from', t:'It weighs up', o:[[100, '100'], [500, '500'], [2000, '2,000']]}, {k:'n', t:'Servers', o:[[30, '30'], [90, '90'], [350, '350']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} feeds a second with ${kN(c.from)} videos each. One server weighs up ${kN(SPEED)} a second, so it takes **${M.need}**, and there are ${c.n}.`;
      const no = [c.know==='night' && 'it only knows what Lee liked **yesterday**', !c.mix && 'all thirty may come from **one channel**'].filter(Boolean); if(no.length) return `Lee watches ${of30(M.watched)}, because ${no.join(', and ')}.`;
      return `Lee watches **${of30(M.watched)}**, and the page is there in ${kaiSec(M.took)}.${c.give ? ` A new video is seen some ${kN(M.views)} times on its first day.` : ' But a new video is never shown to anybody.'}`;
    },
    goals:[
      {text:'Have Lee watch at least **11 of 30**.', test:(c, M)=> M.watched >= 11 && !M.stuck, win:'Know what they like now, and do not overdo it.'},
      {text:'Give **new videos** a chance, and still have 11 watched.', test:(c, M)=> c.give && M.watched >= 11 && !M.stuck, win:'It costs a little today. It pays tomorrow.'},
      {text:'The evening: **7,000 feeds** a second, with **90 servers**.', test:(c, M)=> c.rps >= 6860 && c.n===90 && !M.stuck && M.watched >= 11 && c.give, win:'Weigh up few, but the right ones.'},
    ],
  },
};
}
