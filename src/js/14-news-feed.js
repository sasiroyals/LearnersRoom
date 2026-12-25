/* 14-news-feed.js: the live design "News feed". Building a feed when it is opened, or when somebody posts: the work of both is counted,
   and one post of a star is really put into the line of all the others. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, LOOK = 2e6, FOLLOW = 200, FANS = 200, STAR = 30e6, PUT = 60000, NODE = 100000, SLEEP = .5;
/* rps feeds opened; post: posts a second; how: pull (collect when opened), push (put into every follower's feed), mix (stars are
   collected); wk workers; k cache servers; star: a star posts; skip: sleeping people get no feed; hot: one post everybody reads;
   spread: hot posts are copied; dead: a cache server is gone */
const base = {rps:500, post:50, how:'pull', wk:10, k:40, star:0, skip:0, hot:0, spread:0, dead:0};
const load = c=>{
  const puts = c.how==='pull' ? 0 : c.post*FANS*(c.skip ? 1 - SLEEP : 1), can = c.wk*PUT;
  const looks = c.how==='pull' ? c.rps*FOLLOW : c.dead ? c.rps/c.k*FOLLOW : 0, stars = c.how==='mix' ? 3 : 0;
  const alive = Math.max(1, c.k - c.dead), cmds = c.how==='pull' ? 0 : (c.rps*(1 + stars*.1) + puts/20)/alive, one = c.hot ? c.rps*.5/(c.spread ? 10 : 1) : 0;
  const free = Math.max(1, can - puts), late = c.star && c.how==='push' ? STAR*(c.skip ? 1 - SLEEP : 1)/free : puts ? .05/(1 - Math.min(.99, puts/can)) : 0;
  return {db:looks/LOOK, looks, puts, can, work:puts/can, node:(cmds + one)/NODE, late, stars, mem:c.how==='pull' ? 0 : 500e6*(c.skip ? 1 - SLEEP : 1)*800*8/1e12};
};
const thin = c=> Math.max(1, Math.round(c.rps/1200));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1; let db, wk, mem;
  return kPlay({n, rate:c.rps/z, seed, keep, look:7,
    setup(s){ db = s.st('db', 40); wk = s.st('wk', 6); mem = s.st('mem', 64);
      const post = star=> s.side(function*(){ yield ['go', 'a', 'app', RTT/2, 'up']; yield ['go', 'app', 'db', 2, 'up']; if(c.how==='pull' || star && c.how==='mix') return; yield ['go', 'app', 'q', 2, star ? 'fail' : 'up']; const many = star ? 60 : 3; for(let i = 0; i < many; i++) s.side(function*(){ yield ['in', wk, star ? 40 : Math.max(2, 6*L.work*14), 'q', star ? 'fail' : 'up']; yield ['go', 'wk', 'mem', 8, star ? 'fail' : 'cdc']; }); });
      const go = ()=>{ if(!s.on()) return; post(0); s.at(s.t + 25 + s.exp(35), go); }; go(); if(c.star) for(let t = 200; t < 9000; t += 1400) s.at(t, ()=> post(1)); },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield 1;
      if(c.how==='pull' || c.dead && s.R() < 1/c.k){ yield ['go', 'app', 'db', 1, 'ask']; yield ['in', db, s.exp(FOLLOW*40/LOOK*1000)*(keep ? z : 1), 'app', 'ask']; yield ['back', 'app', 'db', 1]; }
      else { yield ['go', 'app', 'mem', .5, 'ask']; yield .1 + L.node*.3; if(c.how==='mix') yield .3; yield ['back', 'app', 'mem', .5]; }
      yield 2; yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const L = load(c), busy = Math.max(L.db, L.node, L.work), at = L.db >= 1 ? 'db' : L.node >= 1 ? 'mem' : 'wk', o = Object.assign(L, {busy, at});
  if(busy >= 1) return Object.assign(o, {stuck:true, come:at==='db' ? L.looks : at==='mem' ? L.node*NODE : L.puts, out:at==='db' ? LOOK : at==='mem' ? NODE : L.can, bad:0});
  return Object.assign(kStats(run(c, 24000, 7, false), c.rps), o);
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Readers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), push = c.how!=='pull';
  N.push(kPart('app', 'app', tight ? 'Feeds' : 'Feed service', ...kAt(3.4, 0), {n:4})); E.push(['u', 'app']);
  N.push(kPart('a', 'client', c.star ? 'A star' : 'Writers', ...kAt(.6, 2.4), {small:1, low:1, tag:c.star && !tight ? '30 million fans' : '', state:c.star ? 'warm' : ''})); E.push(['a', 'app']);
  if(push){ N.push(kPart('mem', 'cache', tight ? 'Ready' : 'Ready feeds', ...kAt(7.4, -1.3), Object.assign({n:4, down:c.dead ? 1 : 0}, kLoad(M.node))));
    N.push(kPart('q', 'queue', 'New posts', ...kAt(4.4, 2.5), {low:1, small:1, tag:M.late > 5 && !tight ? kMs(M.late*1000) + ' behind' : '', state:M.late > 5 ? 'over' : ''}), kPart('wk', 'worker', 'Workers', ...kAt(7.2, 1.4), Object.assign({n:3}, kLoad(M.work)))); E.push(['app', 'mem'], ['app', 'q'], ['q', 'wk'], ['wk', 'mem']); }
  N.push(kPart('db', 'sql', 'All posts', ...(push ? kAt(3.7, -2.6) : kAt(7, 0)), push && !c.dead ? {tag:'', small:1} : kLoad(M.db))); E.push(['app', 'db']);
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), HOW = {pull:'when it is opened', push:'when somebody posts', mix:'when posted, stars when opened'}, sec = v=> v < 1 ? 'under a second' : v < 90 ? Math.round(v) + ' s' : Math.round(v/60) + ' min';
const PANELS = {
  pull:(c, M)=> ['Opening one feed', kRow('People you follow', FOLLOW) + kRow('Look at each', FOLLOW + ' look-ups') + kRow('Feeds opened', kN(c.rps) + '/s') + kRow('Together', kN(c.rps*FOLLOW) + '/s', M.db >= 1 ? 'bad' : '') + kRow('The table can do', kN(LOOK) + '/s')],
  grow:(c, M)=> [{db:'The table', mem:'One cache server', wk:'The workers'}[M.at] + ', if it stays like this', kGrow(M.come, M.out)],
  both:(c, M)=> ['When to do the work', kBars([['When opened', c.rps*FOLLOW, kN(c.rps*FOLLOW) + '/s', 'bad', c.how==='pull'], ['When posted', c.post*FANS, kN(c.post*FANS) + '/s', 'good', c.how!=='pull']]) + kRow('Feeds opened', kN(c.rps) + '/s') + kRow('Posts', kN(c.post) + '/s') + kRow('Opening now takes', '1 look-up', 'good')],
  star:(c, M)=> ['One post, how many feeds?', kBars([['A friend', FANS, kN(FANS)], ['A star', STAR, '30 million', c.how==='push' ? 'bad' : '']]) + kRow('Workers can do', kN(M.can) + '/s') + kRow('Busy with others', kN(M.puts) + '/s') + kRow('A new post shows after', sec(M.late), M.late > 5 ? 'bad' : 'good')],
  line:(c, M)=> ['Where to draw the line', kBars([[1e4, '10,000'], [1e5, '100,000'], [1e6, '1 million'], [STAR, '30 million']].map(([f, t])=> [t + ' fans', f/(M.can - M.puts), kMs(1000*f/(M.can - M.puts)), f/(M.can - M.puts) > 5 ? 'bad' : 'good'])) + kRow('Stars you follow', '≈ 3') + kRow('Added when opened', '3 look-ups', 'good')],
  sleep:(c, M)=> ['Feeds nobody opens', kBars([['For everybody', 1, kN(c.post*FANS) + '/s', 'bad', !c.skip], ['Who came this month', 1 - SLEEP, kN(c.post*FANS*(1 - SLEEP)) + '/s', 'good', !!c.skip]]) + kRow('Memory for feeds', M.mem.toFixed(1) + ' TB', c.skip ? 'good' : 'bad') + kRow('Back after months', 'collected once', 'warm')],
  hot:(c, M)=> ['One post everybody reads', kRow('Asked for', kN(c.rps*.5) + '/s') + kRow('One server can do', kN(NODE) + '/s') + kRow('Copies of it', c.spread ? '10' : '1', c.spread ? 'good' : 'bad') + kRow('Busiest server', kPct(M.node), M.node >= 1 ? 'bad' : 'good')],
  lost:(c, M)=> ['A cache server is gone', kRow('Feeds on it', `1 in ${c.k}`) + kRow('Collected again', kN(c.rps/c.k) + '/s') + kRow('Look-ups for that', kN(M.looks) + '/s') + kRow('Table busy', kPct(M.db), M.db >= 1 ? 'bad' : 'good') + kRow('Lost for good', 'nothing', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Feeds opened', kN(c.rps) + '/s', 'good') + kRow('Half shown in', kMs(M.p50)) + kRow('A post shows after', sec(M.late), 'good') + kRow('Workers busy', kPct(M.work)) + kRow('Stars', 'added when opened') + kRow('May break', 'any cache server', 'good')],
};
SD_LIVE['news-feed'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:20, thin, legend:[['up', 'a new post'], ['cdc', 'put into a feed'], ['ask', 'looks up']], warm:()=> 260,
  cards:(c, M)=> [{k:'p50', t:'Half shown in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'rps', t:'Feeds opened', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'late', t:'A post shows after', v:M.late, fmt:sec, tone:M.late > 5 ? 'bad' : 'good'}, {k:'busy', t:'Busiest part', v:M.busy, fmt:v=> `${{db:'Table', mem:'Cache', wk:'Workers'}[M.busy===M.db ? 'db' : M.busy===M.node ? 'mem' : 'wk']} ${kPct(v)}`, tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Feeds opened', v=> kN(v) + '/s'], ['post', 'Posts', v=> kN(v) + '/s'], ['how', 'A feed is built', v=> HOW[v]], [c=> c.how==='pull' ? null : c.wk, 'Workers'], ['star', 'A star', v=> v ? 'posts' : 'is quiet'], ['skip', 'Feeds are kept for', v=> v ? 'who came this month' : 'everybody'], ['hot', 'One post everybody reads', v=> v ? 'yes' : 'no'], ['spread', 'Hot posts', v=> v ? 'have ten copies' : 'have one place'], ['dead', 'Cache servers gone']], [['Look-ups in the table', M=> M.looks, v=> kN(v) + '/s', true], ['A post shows after', M=> M.late, sec, true], ['Workers busy', M=> M.work, kPct, true], ['Busiest cache', M=> M.node, kPct, true], kP99]),
  operate:{
    start:{rps:60000, post:6000, how:'pull', wk:40}, rps:[500, 200000], rate:'Feeds opened', panels:[['both', 'When to work'], ['star', 'Stars'], ['sleep', 'Sleepers'], ['hot', 'A hot post']],
    segs:[{k:'how', t:'A feed is built', o:[['pull', 'When opened'], ['push', 'When posted'], ['mix', 'Both: stars when opened']]}, {k:'wk', t:'Workers', when:S=> S.how!=='pull', o:[[10, '10'], [25, '25'], [40, '40']]}, {k:'star', t:'A star', o:[[0, 'Is quiet'], [1, 'Posts']]}, {k:'skip', t:'Feeds are kept for', when:S=> S.how!=='pull', o:[[0, 'Everybody'], [1, 'Who came this month']]}, {k:'hot', t:'One post everybody reads', o:[[0, 'No'], [1, 'Yes']]}, {k:'spread', t:'Hot posts have', when:S=> S.hot, o:[[0, 'One place'], [1, 'Ten copies']]}, {k:'dead', t:'One cache server', when:S=> S.how!=='pull', o:[[0, 'Works'], [1, 'Is gone']]}],
    why(c, M){
      if(M.stuck && M.at==='db') return `Each feed is collected from ${FOLLOW} people, so ${kN(c.rps)} feeds need **${kN(M.looks)}** look-ups a second. The table can do **${kN(LOOK)}**. Do the work once, when somebody posts.`;
      if(M.stuck && M.at==='mem') return `One post lives on one cache server, and half of all readers want it: **${kN(c.rps*.5)}** a second. Give it copies.`;
      if(M.stuck) return `Each post goes into about ${FANS} feeds: **${kN(M.puts)}** a second. The workers can do **${kN(M.can)}**.${c.skip ? '' : ' Half of those feeds nobody will open.'}`;
      if(M.late > 5) return `The star's post must be put into **30 million** feeds. All other posts wait behind it, so a new post shows after **${sec(M.late)}**. Collect the posts of stars when a feed is opened.`;
      return `${c.how==='pull' ? `Each feed is collected when it is opened, from ${FOLLOW} people.` : `A feed is ready before it is opened: one look-up${c.how==='mix' ? ' and three more for the stars' : ''}. The workers put posts into **${kN(M.puts)}** feeds a second and are ${kPct(M.work)} busy.`}`;
    },
    goals:[
      {text:'Open **60,000** feeds a second without overloading anything.', test:(c, M)=> c.rps >= 58000 && !M.stuck, win:'People read far more than they write. So do the work when they write.'},
      {text:'Let a **star** post, and show everybody else’s posts within a second.', test:(c, M)=> c.star && c.rps >= 58000 && !M.stuck && M.late < 1, win:'Few stars, many fans: the one case where collecting is cheaper.'},
      {text:'Do it with only **25** workers.', test:(c, M)=> c.star && c.wk===25 && c.rps >= 58000 && !M.stuck && M.late < 1, win:'Half of the feeds were never opened. The cheapest work is the work you leave out.'}],
  },
};
}
