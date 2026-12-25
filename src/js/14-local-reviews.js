/* 14-local-reviews.js: the live design "Local reviews". Finding places near a point among ten million, by looking at rows. What a search has
   to look at comes from a small town and a big one with real points in it; the time follows from the rows. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const ROWS = 1e7, W = 8, RTT = 40, REV = 4000;
/* rps searches; all: places in the world; how: scan, band (sorted from north to south) or cell (squares); round: the eight squares round
   yours as well; tree: full squares are cut again; sum: stars are kept added up; once: one review for each person; copies of the table;
   near: searches of the same square are remembered */
const base = {rps:40, all:2000, how:'scan', round:0, tree:0, sum:0, once:0, copies:1, near:0};
/* a town of 3 by 3 squares, 300 places: who are the five nearest to you, and are they in your square? */
const TOWN = (()=>{ const R = kRand(4), g = ()=> (R() + R() + R())/3*3; return {me:[1.03, 1.95], at:Array.from({length:300}, ()=> [g(), g()])}; })();
const far = (a, b)=> Math.hypot(a[0] - b[0], a[1] - b[1]), best = (()=> TOWN.at.map((p, i)=> i).sort((a, b)=> far(TOWN.at[a], TOWN.me) - far(TOWN.at[b], TOWN.me)).slice(0, 5))(), sq = p=> Math.floor(p[0]) + 3*Math.floor(p[1]);
const missed = best.filter(i=> sq(TOWN.at[i])!==sq(TOWN.me)).length;
const load = c=>{
  const own = c.tree ? 100 : 5000*Math.min(1, c.all/1e7), rows = c.how==='scan' ? c.all : c.how==='band' ? c.all*.01 : own*(c.round ? 9 : 1), stars = c.sum ? 20 : 20*REV*.05, hit = c.near ? .8 : 0;
  const look = rows/ROWS*1000 + stars/ROWS*1000 + .2, use = c.rps*(1 - hit)*look/1000/(W*c.copies);
  return {rows, stars, look, use, hit, miss:c.how==='cell' && !c.round ? missed : 0, fake:c.once ? 0 : 1};
};
const thin = c=> Math.max(1, Math.round(c.rps/80));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1; let S;
  return kPlay({n, rate:c.rps/z, seed, keep, look:60,
    setup(s){ S = s.st('db', W*c.copies); if(keep){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'w', 'app', 80, 'up']; yield 3; yield ['go', 'app', 'main', 60, 'up']; if(c.copies > 1) yield ['go', 'main', 'db', 80, 'cdc']; }); s.at(s.t + 520, go); }; go(); } },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield 1; if(c.near){ yield ['go', 'app', 'mem', .5, 'ask']; yield .3; yield ['back', 'app', 'mem', .5]; if(s.R() < L.hit){ yield ['back', 'u', 'app', RTT/2]; return; } }
      const db = c.copies > 1 ? 'db' : 'main'; S.id = db; yield ['go', 'app', db, .5, 'ask']; yield ['in', S, s.exp(L.look)*(keep ? z : 1), 'app', 'ask']; yield ['back', 'app', db, .5]; yield 1; yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use}); if(L.use >= 1) return Object.assign(o, {stuck:true, come:c.rps, out:c.rps/L.use, bad:0}); return Object.assign(kStats(run(c, 9000, 7, false), c.rps), o); });
const big = v=> v >= 1e6 ? (v/1e6).toFixed(v % 1e6 ? 1 : 0) + ' million' : kN(v);
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Hungry' : 'Hungry people', ...kAt(0, -.6), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), many = c.copies > 1;
  N.push(kPart('app', 'app', tight ? 'Search' : 'Search service', ...kAt(3.6, 0), {n:3, tag:''}), kPart('w', 'client', 'A review', ...kAt(.3, 2.3), {small:1, low:1, tag:''})); E.push(['u', 'app'], ['w', 'app']);
  N.push(kPart('main', 'sql', many ? 'Main table' : 'Places', ...(many ? kAt(5, 2.7) : kAt(7.4, 0)), Object.assign({low:many ? 1 : 0}, many ? {tag:'', small:1} : kLoad(M.use)))); E.push(['app', 'main']);
  if(many){ N.push(kPart('db', 'sql', `Copies ×${c.copies}`, ...kAt(8, .6), Object.assign({n:Math.min(6, c.copies)}, kLoad(M.use)))); E.push(['app', 'db'], ['main', 'db']); }
  if(c.near){ N.push(kPart('mem', 'cache', 'Just asked', ...kAt(6.2, -2.3), {tag:tight ? '' : kPct(M.hit) + ' found', state:'ok'})); E.push(['app', 'mem']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> load(Object.assign({}, c, o));
const town = c=>{ const S = 62, X = p=> (74 + p[0]*S/1.5).toFixed(1), Y = p=> (6 + p[1]*31).toFixed(1), me = TOWN.me, inn = p=> c.how==='scan' ? true : c.how==='band' ? Math.floor(p[1])===Math.floor(me[1]) : c.round || sq(p)===sq(me); let d = '';
  const box = c.how==='band' ? [0, 1, 3, 1] : c.how==='cell' && !c.round ? [1, 1, 1, 1] : [0, 0, 3, 3]; d += `<rect class="soft" x="${X([box[0], 0])}" y="${Y([0, box[1]])}" width="${box[2]*S/1.5}" height="${box[3]*31}"/>`; for(let i = 0; i <= 3; i++) d += `<path class="ax" d="M${X([i, 0])} 6V99M${X([0, 0])} ${Y([0, i])}H${X([3, 0])}"/>`;
  TOWN.at.forEach((p, i)=>{ const top = best.includes(i); d += `<circle cx="${X(p)}" cy="${Y(p)}" r="${top ? 2.8 : 1.2}" class="${top ? inn(p) ? 'dot-g' : 'dot-b' : 'dot'}"/>`; }); d += `<circle class="me" r="3.6" cx="${X(me)}" cy="${Y(me)}"/>`; return `<svg viewBox="40 0 190 104" class="st-plot st-town">${d}</svg>`; };
const PANELS = {
  scan:(c, M)=> ['Which places are near you?', town(c) + kRow('Places', big(c.all)) + kRow('Rows looked at', big(M.rows), M.rows > 1e5 ? 'bad' : '') + kRow('One search', M.look > 500 ? (M.look/1000).toFixed(1) + ' s of work' : kMs(M.look), M.look > 100 ? 'bad' : 'good') + kRow('Table busy', kPct(M.use), M.use >= 1 ? 'bad' : 'good')],
  ways:(c, M)=> ['What a search looks at', town(c) + kBars([['All', c.all, big(c.all), 'bad', c.how==='scan'], ['A band', c.all*.01, kN(c.all*.01), 'warm', c.how==='band'], ['Your square', 5000, '5,000', 'good', c.how==='cell' && !c.round]]) + kRow('One search', M.look >= 100 ? kMs(M.look) : M.look.toFixed(1) + ' ms', M.look > 20 ? 'bad' : 'good')],
  edge:(c, M)=> ['The five nearest', town(c) + kRow('In your square', `${5 - missed} of 5`, 'bad') + kRow('And next door', '5 of 5', 'good') + kRow('You find', `${5 - M.miss} of 5`, M.miss ? 'bad' : 'good') + kRow('Rows looked at', kN(M.rows))],
  tree:(c, M)=> ['A square is not a square', kBars([['Big city', 5000, '5,000', 'bad'], ['Small town', 60, '60'], ['Desert', 1, '0']]) + kRow('Full above', c.tree ? '100 places' : 'never') + kRow('Then', c.tree ? 'cut into four' : 'grows on', c.tree ? 'good' : 'bad') + kRow('Rows looked at', kN(M.rows)) + kRow('One search', M.look.toFixed(1) + ' ms', M.look > 4 ? 'warm' : 'good')],
  sum:(c, M)=> ['The stars of one place', kRow('Reviews', kN(REV)) + kBars([['Add them up', REV, kN(REV) + ' rows', 'bad', !c.sum], ['Keep a sum', 40, '1 row', 'good', !!c.sum]]) + kRow('Kept', '16,840 and 4,000') + kRow('One more 5', '16,845 and 4,001', 'good') + kRow('Shown', (16845/4001).toFixed(1) + ' stars')],
  once:(c, M)=> ['The owner’s friend', kRow('Reviews', '10 real ones') + kRow('Real average', '3.2 stars') + kRow('One friend, 20 times', ((32 + 100)/30).toFixed(1) + ' stars', 'bad') + kRow('One each', ((32 + 5)/11).toFixed(1) + ' stars', 'good') + kRow('Checked by', 'the table itself', 'good')],
  busy:(c, M)=> ['Seven in the evening', kRow('Searches', kN(c.rps) + '/s') + kRow('Just asked', c.near ? kPct(M.hit) : 'not used', c.near ? 'good' : '') + kRow('Reach a table', kN(c.rps*(1 - M.hit)) + '/s') + kRow('Copies', c.copies) + kRow('Each is busy', kPct(M.use), M.use >= 1 ? 'bad' : 'good')],
  late:(c, M)=> ['How fresh must it be?', kRow('A new review', 'shows after 1 s') + kRow('In remembered lists', 'after 60 s', 'warm') + kRow('A place has closed', 'after 60 s', 'warm') + kRow('Your own review', 'to you at once', 'good') + kRow('Saves', kPct(M.hit) + ' of searches', 'good')],
  whole:(c, M)=> ['The whole design', kRow('Places', big(c.all)) + kRow('Searches', kN(c.rps) + '/s') + kRow('Half answered in', M.stuck ? 'no limit' : kMs(M.p50), 'good') + kRow('Rows for one', kN(M.rows), 'good') + kRow('Tables busy', kPct(M.use)) + kRow('May break', 'any copy', 'good')],
};
SD_LIVE['local-reviews'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:12, thin, legend:[['ask', 'looks up'], ['up', 'a review'], ['cdc', 'copied']], warm:()=> 300,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : 'good'}, {k:'rps', t:'Searches', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'rows', t:'Rows for one', v:M.rows, fmt:kN, tone:M.rows > 50000 ? 'bad' : 'good'}, {k:'busy', t:'Table', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : M.use > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['all', 'Places', big], ['rps', 'Searches', v=> kN(v) + '/s'], ['how', 'A search looks at', v=> ({scan:'all places', band:'a band across the world', cell:'your square'})[v]], ['round', 'The eight round it', v=> v ? 'as well' : 'not'], ['tree', 'A full square', v=> v ? 'is cut into four' : 'stays as it is'], ['sum', 'Stars', v=> v ? 'are kept added up' : 'are added up each time'], ['once', 'One person', v=> v ? 'one review' : 'as many as they like'], ['copies', 'Tables'], ['near', 'The same search again', v=> v ? 'is remembered' : 'is done again']], [['Rows for one', M=> M.rows, kN, true], ['Half answered in', M=> M.stuck ? null : M.p50, kMs, true], ['Each table busy', M=> M.use, kPct, true], ['Of the five nearest, missed', M=> M.miss, v=> v || 'none', true]]),
  operate:{
    start:{rps:600, all:1e7, how:'band'}, rps:[20, 60000], rate:'Searches', panels:[['ways', 'What it looks at'], ['edge', 'The nearest'], ['sum', 'Stars'], ['busy', 'The evening']],
    counts:[{k:'copies', t:'Tables', kind:'sql', min:1, max:12, all:1}],
    segs:[{k:'how', t:'A search looks at', o:[['scan', 'All places'], ['band', 'A band'], ['cell', 'Your square']]}, {k:'round', t:'The eight round it', when:S=> S.how==='cell', o:[[0, 'No'], [1, 'As well']]}, {k:'tree', t:'A full square', when:S=> S.how==='cell', o:[[0, 'Stays'], [1, 'Is cut into four']]}, {k:'sum', t:'Stars', o:[[0, 'Added up each time'], [1, 'Kept added up']]}, {k:'near', t:'The same search', o:[[0, 'Done again'], [1, 'Remembered']]}],
    why(c, M){
      if(M.stuck) return `Each search looks at **${big(M.rows + M.stars)} rows**, which is ${M.look > 500 ? (M.look/1000).toFixed(1) + ' s' : kMs(M.look)} of work. ${kN(c.rps)} of them a second are more than ${c.copies > 1 ? c.copies + ' tables' : 'one table'} can do.`;
      if(M.miss) return `Quick, but wrong: you stand near the edge of your square, and **${M.miss} of the five** nearest places are just across it.`;
      return `A search looks at **${kN(M.rows)} places** out of ${big(c.all)} and is answered in ${kMs(M.p50)}. Each table is ${kPct(M.use)} busy.`;
    },
    goals:[
      {text:'Answer **600 searches** a second among ten million places.', test:(c, M)=> c.all >= 1e7 && c.rps >= 590 && !M.stuck && c.how==='cell', win:'Places that are near each other are kept near each other.'},
      {text:'Find **all five** of the nearest places, all the same.', test:(c, M)=> c.how==='cell' && !M.miss && !M.stuck, win:'Near does not end at the edge of a square.'},
      {text:'Answer **20,000 searches** a second on **no more than two tables**.', test:(c, M)=> c.rps >= 19600 && c.copies <= 2 && !M.stuck && !M.miss, win:'Small squares where it is full, sums that are kept, and answers that are remembered.'},
    ],
  },
};
}
