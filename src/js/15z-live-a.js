/* 15z-live-a.js: Operate it scenarios for design problems whose Run it yourself is live traffic (13-play.js), first
   group: the classic web-scale problems. Each scenario operates that chapter's own architecture and live model
   (15y-oplab.js opFromLive); goals read the traffic state S and the live model's result M. `via` is the test's clicks:
   ['rps', n] traffic slider, ['servers', part, n] servers of a part, ['cache', on], ['kill']. */
import { OPLAB, opAt, opLiveMs as ms, opN0 as n0 } from './15y-oplab.js';

OPLAB['url-shortener'] = {
  live: true, scene: 'lr.example on the day a link goes viral',
  start(S){ S.rps = 2000; },
  beats: {
    problem: {h: 'One link, forty million followers', body: [
      'A creator with forty million followers posts an **lr.example** short link. Within minutes redirects climb from **2,000** to about **15,000** a second.',
      'Ninety-nine of every hundred requests are redirects: read a short code, look up the long URL, answer with a 301. One in a hundred creates a new link. The redirect service has two servers; the URL cache sits in front of the database and answers about nine lookups in ten.',
      'Your job tonight: keep every redirect fast while the link spreads, and know what happens if the cache goes away.']},
    observe: {h: 'Find the first part to break', body: ['Drag the traffic to about **15,000** a second and watch which part turns red first. It is not the database.'],
      goalText: 'Traffic at 15,000 a second and the redirect service past 100%.',
      goal: (S, M)=> opAt(S, 15000) && M.util.read > 1, won: 'Two redirect servers take about 10,000 a second. The cache and database barely notice, because the cache answers 9 in 10 lookups.'},
    experiment: {h: 'Scale the busy box', body: ['Click the **Redirect service** and add servers until the redirects at 15,000 a second have under **1%** errors and a p95 under **80 ms**. Watch the cost too.'],
      goalText: '15,000 a second, under 1% errors, p95 under 80 ms.',
      goal: (S, M)=> opAt(S, 15000) && M.err < .01 && M.p95 < 80, won: 'Four redirect servers at about 75% busy: the stateless tier scales by adding copies.'},
    concept: {h: 'Read path and write path', body: [
      'A shortener is a **read-heavy** system: about 100 redirects for every link created. So the two paths are built separately and scaled separately.'],
      list: ['**Redirect path:** stateless servers, a cache-aside lookup (cache first, database on a miss), then a 301 or 302.',
        '**Write path:** a small service that takes the next ID from a counter, turns it into a short code and stores it once.',
        '**Hit rate decides the database size:** at 90% hits, the database sees only one lookup in ten. At 0% it sees them all.'] },
    why: {h: 'Why the cache carries the database', body: ['Each redirect that hits the cache never reaches the database. The database load is the traffic times the miss rate, so a cache with a high hit rate turns a huge read load into a small one.'],
      live: (S, M)=> `<p>Now: ${n0(S.rps)} requests a second, cache <b>${S.cache ? 'on' : 'off'}</b>. The database gets <b>${n0(M.load.db || 0)}</b> lookups a second on ${S.n.db} server${S.n.db===1 ? '' : 's'} (${Math.round((M.util.db || 0)*100)}% busy). p95 ${ms(M.p95)}.</p>`},
    challenge: {h: 'The cache cluster restarts', body: ['A bad deploy restarts the URL cache and it comes back empty. Turn the **cache off** to see it, then keep 15,000 redirects a second under **1%** errors **without** the cache, by adding database read replicas.'],
      goalText: 'Cache off, 15,000 a second, under 1% errors.',
      goal: (S, M)=> !S.cache && opAt(S, 15000) && M.err < .01, won: 'Four database servers do what one did behind the cache: a cold or missing cache multiplies the database load.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Redirects grow 10 times. Which part needs the most new servers?', o: ['The write service', 'The redirect service', 'The ID counter'], a: 1, why: 'Redirects are 99% of the traffic and the redirect service is stateless, so it grows with them. The write path barely changes.'},
      {q: 'The cache answers 90% of lookups. Roughly what share of redirects reach the database?', o: ['90%', '10%', '1%'], a: 1, why: 'Only the misses reach the database: one in ten.'},
      {q: 'Why does an empty cache after a restart hurt even if the cache servers are healthy?', o: ['Every lookup misses until it fills, so the database suddenly sees all the traffic', 'Cache servers are slower right after a restart', 'Redirects need the cache to create IDs'], a: 0, why: 'A cold cache has a 0% hit rate, so the database gets every lookup until popular codes are loaded again.'},
    ]},
    takeaway: {h: 'Takeaway', body: ['Split the read path from the write path, scale the stateless redirect tier by adding servers, and size the database for the cache\'s miss rate, plus a plan for when the cache is cold.'],
      say: 'Redirects outnumber writes about a hundred to one, so I scale the stateless redirect tier horizontally and put a cache-aside lookup in front of the database. At a 90% hit rate the database sees a tenth of the reads, but I size for a cold cache too, with read replicas or by warming the cache before traffic hits it.'},
  },
  via: {observe: [['rps', 15000]], experiment: [['servers', 'read', 4]], challenge: [['cache', false], ['servers', 'db', 4]]},
};
