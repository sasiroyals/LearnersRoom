// What check_sd_live.cjs knows about each live chapter (src/js/14-<id>.js): the claims its story makes about the numbers
// (S(k): the result after step k), what the model must agree with exactly, and one way to reach every goal of Operate It.
module.exports = {
  'load-balancing': {
    deck: 'system-design',
    claims: [
      ['one server cannot take the summer', (_, S) => S(2).stuck && !S(1).stuck],
      ['taking turns makes requests wait behind uploads, least busy much less', (_, S) => S(4).wait > 3 * S(5).wait],
      ['one dead server of three fails far more than a third', (_, S) => S(6).bad > .5],
      ['two servers cannot carry the work of three', (_, S) => S(7).stuck && S(7).bad === 0],
      ['four servers have room, nothing fails', (_, S) => S(8).busy < .7 && S(8).bad === 0],
      ['logins in memory fail most requests, a shared store none', (_, S) => S(9).bad > .5 && S(10).bad === 0],
      ['an update loses nothing and makes the others busier', (_, S) => S(11).bad === 0 && S(11).busy > S(10).busy],
      ['the whole design works with one broken', (_, S) => S(12).busy * 6 / 5 < 1]],
    async exact(solve, want, near, mmc) {
      /* sent at random, each server is an M/M/4 queue of its own with a third of the traffic */
      const M = await solve({ rps: 420, n: 3, pol: 'rand', up: 0 }), X = mmc(140, .02, 4);
      want(near(M.p50, 40 + X.p50 * 1000, .04) && near(M.p99, 40 + X.p99 * 1000, .08), `random rule: p50 ${M.p50.toFixed(1)}, p99 ${M.p99.toFixed(1)}; exact ${(40 + X.p50 * 1000).toFixed(1)}, ${(40 + X.p99 * 1000).toFixed(1)}`);
      const D = await solve({ rps: 90, n: 3, down: 1, seen: 0, pol: 'rr', up: 0 }); want(Math.abs(D.bad - 1 / 3) < .002, `in turn, one of three dead: ${D.bad} fail, exactly a third should`);
      const L = await solve({ rps: 90, n: 4, login: 'mem', up: 0 }); want(near(L.bad, 3 / 4, .02), `logins in memory on 4 servers: ${L.bad}, exact 0.75`);
    },
    goals: [[['rps', 300], ['more', 'n'], ['more', 'n'], ['more', 'n']], [['seg', 'pol', 'least']], [['kill', 'n'], ['seg', 'seen', 0]], [['seg', 'seen', 1]]],
  },
  scaling: {
    deck: 'system-design',
    claims: [
      ['one small server cannot take exam week, a medium one can', (_, S) => S(2).stuck && !S(3).stuck],
      ['the biggest does eight times the work for ten times the price', (_, S) => S(4).cap === 8 * S(1).cap && S(4).cost === 10 * S(1).cost],
      ['one failure stops everything', (_, S) => S(5).bad === 1], ['no single machine carries 2,000', (_, S) => S(6).stuck && S(6).cap === 1600],
      ['seven medium ones do, but not with answers in memory', (_, S) => S(7).bad === 0 && S(8).bad > .8 && S(9).bad === 0],
      ['one of seven dies and nothing is lost', (_, S) => S(10).bad === 0 && S(10).up === 6 && S(10).busy > S(9).busy], ['the night is cheaper', (_, S) => S(11).cost < S(10).cost / 3]],
    async exact(solve, want, near, mmc) {
      const M = await solve({ rps: 340, size: 2, n: 1 }), X = mmc(340, .02, 8); want(near(M.p50, 40 + X.p50 * 1000, .04) && near(M.p99, 40 + X.p99 * 1000, .08), `one medium server: p50 ${M.p50}, p99 ${M.p99}; exact ${40 + X.p50 * 1000}, ${40 + X.p99 * 1000}`);
      const L = await solve({ rps: 400, n: 5, size: 1, keep: 'mem' }); want(near(L.bad, 4 / 5, .02), `answers on one of 5 servers: ${L.bad}, exact 0.8`);
    },
    goals: [[['seg', 'size', 2], ['rps', 300]], [['rps', 2000], ['more', 'n'], ['more', 'n'], ['more', 'n'], ['more', 'n'], ['more', 'n'], ['more', 'n'], ['more', 'n'], ['seg', 'keep', 'store']], [['kill', 'n']],
      [['heal', 'n'], ['rps', 200], ['less', 'n'], ['less', 'n'], ['less', 'n'], ['less', 'n'], ['less', 'n'], ['less', 'n'], ['less', 'n']]],
  },
  capacity: {
    deck: 'system-design',
    claims: [
      ['rate times time is the number of busy workers, and the run agrees', all => all.filter(M => !M.stuck).every(M => Math.abs(M.inside - M.inUse - M.c.rps * M.wait / 1000) < .05 * M.inUse + .3)],
      ['slower work alone fills it', (_, S) => S(2).busy === .5 && S(3).stuck], ['90% waits far more than 50%, 95% nearly twice that', (_, S) => S(4).wait > 20 * S(2).wait && S(5).wait > 1.6 * S(4).wait],
      ['a second server removes the line', (_, S) => S(6).wait < 1], ['one shared line waits less than two', (_, S) => S(8).wait < S(7).wait * .6], ['equal work waits about half', (_, S) => S(9).wait < S(8).wait * .65],
      ['four servers are 94% busy with a line, five nearly none', (_, S) => S(11).busy > .93 && S(11).busy < .945 && S(11).wait > 20], ['one of seven down stays below the knee', (_, S) => S(12).busy < .7]],
    async exact(solve, want, near, mmc) {
      for (const [rps, n] of [[34, 1], [70, 2]]) { const M = await solve({ rps, n, S: 200 }), X = mmc(rps, .2, 8 * n); want(near(M.wait, X.wait * 1000, .12) && near(M.p99, 40 + X.p99 * 1000, .08), `${rps}/s on ${8 * n} workers: wait ${M.wait}, p99 ${M.p99}; exact ${X.wait * 1000}, ${40 + X.p99 * 1000}`); }
    },
    goals: [[['rps', 80], ['more', 'n'], ['more', 'n']], [['more', 'n'], ['less', 'n'], ['rps', 112]], [['rps', 100], ['more', 'n'], ['more', 'n'], ['kill', 'n']]],
  },
  caching: {
    deck: 'system-design',
    claims: [
      ['the database cannot take lunch, with a cache it is nearly idle', (_, S) => S(2).stuck && S(3).busy < .1], ['one menu in twenty answers about half', (_, S) => S(4).hit > .45 && S(4).hit < .6],
      ['a shorter life shows far fewer old prices and works the database ten times as hard', (_, S) => S(6).old < S(5).old / 4 && S(6).dbRps > 9 * S(5).dbRps], ['deleting on edit shows almost none', (_, S) => S(7).old < .002 && S(7).busy < .1],
      ['the stampede hurts the slowest, one fetch cures it', (_, S) => S(8).p99 > 300 && S(9).p99 < 150], ['without the cache the database fails, with a spare it does not', (_, S) => S(10).stuck && !S(11).stuck], ['four thousand a second', (_, S) => !S(12).stuck && S(12).busy < .2]],
    async exact(solve, want, near) {
      /* room for everything and a time to live T: a key asked for r times a second misses once per (T + 1/r) */
      const H = Array.from({ length: 2000 }, (_, i) => 1 / (i + 1)), sum = H.reduce((a, b) => a + b); let hit = 0; H.forEach(h => { const p = h / sum, r = p * 1000; hit += p * (r * 2) / (1 + r * 2); });
      const M = await solve({ rps: 1000, cache: 1, ttl: 2, size: 2000 }); want(Math.abs(M.hit - hit) < .02, `kept 2 s: ${M.hit.toFixed(3)} found, exact ${hit.toFixed(3)}`);
    },
    goals: [[['seg', 'cache', 1], ['rps', 2000]], [['seg', 'size', 100]], [['seg', 'size', 2000], ['seg', 'inv', 1]], [['seg', 'hot', 1], ['seg', 'one', 1]]],
  },
  'connection-pooling': {
    deck: 'system-design',
    claims: [
      ['logins use almost half of the database', (_, S) => S(2).stuck && Math.abs(4 / S(2).each - .44) < .01], ['a pool of ten carries dinner', (_, S) => !S(3).stuck && S(3).p50 < S(1).p50 - 25], ['fewer than six are in use', (_, S) => S(4).inUse < 6],
      ['four are too few while the database is half idle', (_, S) => S(5).stuck && S(5).at === 'pool' && S(5).busy < .6], ['fifty is no faster than ten', (_, S) => Math.abs(S(6).p99 - S(3).p99) < 3],
      ['the sixth server is refused', (_, S) => Math.abs(S(7).bad - 1 / 6) < .01 && S(8).bad === 0 && S(9).bad > .1], ['the pooler lets all in with 16', (_, S) => S(10).bad === 0 && S(10).open === 16], ['and when it dies nothing works', (_, S) => S(11).bad === 1], ['fourteen servers work', (_, S) => S(12).bad === 0 && S(12).p99 < 90]],
    async exact(solve, want, near, mmc) { const M = await solve({ rps: 1200, n: 1, pool: 50 }), X = mmc(1200, .005, 8); want(near(M.p50, 41 + X.p50 * 1000, .03) && near(M.p99, 41 + X.p99 * 1000, .06), `with room in the pool: p50 ${M.p50}, p99 ${M.p99}; exact ${41 + X.p50 * 1000}, ${41 + X.p99 * 1000}`); },
    goals: [[['seg', 'pool', 10], ['rps', 1200]], [['seg', 'pool', 20], ...Array(7).fill(['more', 'n'])], [['more', 'mid']]],
  },
  'rate-limiting': {
    deck: 'system-design',
    claims: [
      ['polite apps leave it under a third busy', (_, S) => S(1).busy < .34], ['the robot overloads it', (_, S) => S(2).stuck], ['a limiter saves the apps', (_, S) => !S(3).stuck && S(3).goodLost < .001 && S(3).botIn < 11],
      ['one token refuses honest apps, twenty do not', (_, S) => S(5).goodLost > .1 && S(6).goodLost < .001], ['three counting alone give three times the share', (_, S) => S(8).botIn > 2.8 * S(9).botIn && S(9).botIn < 11],
      ['counting by address refuses honest apps', (_, S) => S(10).goodLost > .2], ['ten times the robot, no app refused', (_, S) => S(11).goodLost < .001 && S(11).botIn < 11 && S(11).busy < .4]],
    async exact(solve, want, near) {
      /* no robot, no burst: a bucket of one refills as soon as 1/rate has passed since the last accepted: lost = a/(1+a) with a = arrivals in that time */
      const M = await solve({ rps: 60, lim: 1, burst: 1, rate: 10 }), a = 3 * .1; want(M.goodLost < a / (1 + a) + .01 && M.goodLost > a / (1 + a) * .75, `a bucket of one refuses ${M.goodLost.toFixed(3)}; at most ${(a / (1 + a)).toFixed(3)}`);
      const B = await solve({ rps: 60, bot: 300, lim: 1, burst: 20, rate: 10 }); want(near(B.botIn, 10, .06), `the robot gets ${B.botIn}, its rate is 10`);
    },
    goals: [[['seg', 'lim', 1]], [['seg', 'burst', 20]], [['more', 'n'], ['more', 'n']], [['seg', 'by', 'ip']]],
  },
  autoscaling: {
    deck: 'system-design',
    claims: [
      ['two servers are idle at five and drown at eight', (_, S) => S(1).busy < .25 && S(2).stuck], ['six all day turn nobody away and cost three times as much', (_, S) => S(3).lost === 0 && S(3).hours === 3 * S(1).hours], ['the loop gets through the evening', (_, S) => S(4).lost < 1 && S(4).n === 6],
      ['it costs less than two thirds', (_, S) => S(5).hours < S(3).hours * .667], ['the sale outruns it', (_, S) => S(6).stuck && S(6).soon > 0 && S(6).lost > 1e5], ['requests beat a busy reading, fast starts beat both', (_, S) => S(8).lost < S(7).lost * .7 && S(9).lost < S(8).lost * .5], ['ready beforehand: nobody is lost', (_, S) => S(10).lost < 1 && S(12).lost < 1 && !S(12).stuck], ['90% busy waits longer and costs less', (_, S) => S(11).wait > 3 && S(11).hours < S(10).hours]],
    async exact(solve, want, near) {
      const F = await solve({ rps: 700, n: 2, at: 1200 }); want(F.hours === 48 && near(F.rate, 700, .01), `two servers all day are ${F.hours} hours, evening ${F.rate}`);
      const A = await solve({ rps: 700, auto: 1, by: 'req', at: 1200 }); want(A.n === Math.ceil(A.rate / 200 / .6), `the loop runs ${A.n} for ${A.rate}/s`);
      const P = await solve({ rps: 700, auto: 0, n: 4, at: 1200 }), Q = await solve({ rps: 700, auto: 0, n: 3, at: 1200 }); want(P.lost === 0 && Q.lost > 0, `four are enough for 700/s and three are not: ${P.lost}, ${Q.lost}`);
    },
    goals: [[['more', 'n'], ['more', 'n']], [['seg', 'auto', 1]], [['seg', 'sale', 1600], ['seg', 'by', 'req'], ['seg', 'boot', .5]], [['seg', 'sched', 14]]],
  },
  backpressure: {
    deck: 'system-design',
    claims: [
      ['calm: everyone is answered', (_, S) => S(1).bad < .01], ['a little too much, and almost nobody is', (_, S) => S(2).good < .1 * 260 && S(2).late > .9], ['reloads multiply the load', (_, S) => S(4).sent > 2 * 260], ['a short line answers what the server can', (_, S) => S(5).good > 185 && S(5).late < .01],
      ['400 is an outage again', (_, S) => S(6).good < 26], ['a line of one refuses with room to spare', (_, S) => S(7).busy < 1 && S(7).bad > .1], ['suggestions go first', (_, S) => S(8).buys < .01 && S(8).sugg > .3], ['the import hurts paying shoppers', (_, S) => S(9).buys > .1], ['until it listens', (_, S) => S(10).buys < .01 && S(10).imp > 20], ['all at once, and shoppers get through', (_, S) => S(11).buys < .01 && S(11).imp > 5]],
    async exact(solve, want, near) { /* M/M/4/5: Erlang's formula for a line of one, nobody tries again */
      const M = await solve({ rps: 170, q: 1 }), a = 170 * .02; let t = 1, s = 1; for (let k = 1; k <= 5; k++) { t *= a / Math.min(k, 4); s += t; } want(near(M.bad, t / s, .08), `a line of one refuses ${M.bad.toFixed(3)}, exact ${(t / s).toFixed(3)}`); },
    goals: [[['rps', 260]], [['seg', 'q', 20]], [['seg', 'prio', 1]], [['seg', 'imp', 'pull']]],
  },
  queues: {
    deck: 'system-design',
    claims: [
      ['fifty orders are too many while people wait', (_, S) => S(2).stuck && Math.round(S(2).cap) === 29], ['with a queue the answer is quick at once', (_, S) => !S(3).stuck && S(3).p50 < 70 && S(3).grow === 35], ['24 workers keep up', (_, S) => S(5).busy < 1 && S(5).grow === 0],
      ['a crash loses prints, reporting saves them and doubles some', (_, S) => S(6).lost > .015 && S(7).lost === 0 && S(8).twice > .015], ['order numbers end the doubles', (_, S) => S(9).twice === 0 && S(9).lost === 0], ['broken files never end, until they are set aside', (_, S) => S(10).never && !S(11).never && S(11).busy < 1 && S(11).aside > .01], ['28 workers, nothing lost', (_, S) => S(12).busy < .85 && S(12).lost + S(12).twice === 0]],
    async exact(solve, want, near, mmc) { /* jobs without failures are an M/M/c line of their own */
      const M = await solve({ rps: 40, q: 1, w: 20 }), X = mmc(40, .4, 20); want(near(M.jobWait, X.wait * 1000, .3), `a job waits ${M.jobWait}, exact ${X.wait * 1000}`); const B = await solve({ rps: 10, q: 1, w: 24, ack: 1, crash: .2 }); want(near(B.tries, 1.25, .03), `tries ${B.tries}, exact 1.25`); },
    goals: [[['seg', 'q', 1], ['rps', 50]], Array(20).fill(['more', 'w']), [['seg', 'ack', 1], ['more', 'w'], ['more', 'w']], [['seg', 'once', 1]]],
  },
  'inside-a-server': {
    deck: 'system-design',
    claims: [
      ['over nine tenths is waiting', (_, S) => 45 / S(1).hold > .9], ['one thread is stuck with idle cores', (_, S) => S(2).stuck && S(2).busy < .02], ['fifty threads serve 600', (_, S) => !S(3).stuck && S(3).cap > 1000], ['1,500 need 74', (_, S) => S(4).stuck && Math.round(S(4).held) === 74], ['200 are enough and fill over half of the memory', (_, S) => !S(5).stuck && S(5).mem > 256 && S(5).mem < 512],
      ['a slow database takes all 200', (_, S) => S(6).stuck && S(6).at === 'thr'], ['500 do not fit', (_, S) => S(7).dead], ['four loops hold 450', (_, S) => !S(8).stuck && S(8).held > 440 && S(8).mem < 360], ['a few reports hurt everyone', (_, S) => S(9).p99 > S(10).p99 * 1.4], ['1,500 at the end', (_, S) => !S(11).stuck && S(11).busy < .8]],
    async exact(solve, want, near) { /* enough threads: 42 ms of way, 2 of computing and a random wait for the database */
      const M = await solve({ rps: 200, t: 200 }); want(near(M.p50, 44 + 45 * Math.log(2), .03) && near(M.p99, 44 + 45 * Math.log(100), .06), `p50 ${M.p50}, p99 ${M.p99}; exact ${44 + 45 * Math.log(2)}, ${44 + 45 * Math.log(100)}`); },
    goals: [[['seg', 't', 1]], [['seg', 't', 200], ['rps', 1000]], [['seg', 'db', 300], ['seg', 'loop', 4]], [['seg', 'db', 45], ['seg', 'heavy', .002], ['seg', 'away', 1]]],
  },
  'request-lifecycle': {
    deck: 'system-design',
    claims: [
      ['the pieces add up', (_, S) => S(1).total === 60 && S(2).total === 240 && Math.abs(S(4).total - 353) < 1], ['over nine tenths is travel', (_, S) => S(5).way > .9 && S(5).work > 22 && S(5).work < 24], ['pictures are two more rounds', (_, S) => Math.abs(S(6).total - S(5).total - 200) < 1], ['an address remembered, a line kept open', (_, S) => Math.abs(S(6).total - S(7).total - 60) < 1 && Math.abs(S(7).total - S(8).total - 180) < 1],
      ['a slow query is work, not travel', (_, S) => S(9).way < .5], ['an index and nearby pictures', (_, S) => S(10).total === S(8).total && S(11).total < S(10).total * .6]],
    async exact(solve, want) { const M = await solve({ upto: 5, rtt: 250 }); want(Math.abs(M.total - (60 + 3 * 250 + 8 + 15 + 2 * 260)) < 1, `the far side of the world: ${M.total}`); },
    goals: [[['seg', 'slow', 0]], [['seg', 'rtt', 250]], [['seg', 'name', 1], ['seg', 'open', 1], ['seg', 'near', 1]]],
  },
  'client-server': {
    deck: 'system-design',
    claims: [
      ['the one machine is full at 150', (_, S) => S(3).stuck && Math.round(S(3).cap) === 145], ['the database moves out and there is room', (_, S) => !S(4).stuck], ['the first machine fills again while the data is relaxed', (_, S) => S(5).stuck && S(5).at === 'one' && S(5).of.db < .3], ['three tiers carry it', (_, S) => !S(6).stuck], ['one app server could not', (_, S) => S(7).of.app * 3 > 1.3 && !S(7).stuck], ['two of three are 84% busy, nobody fails', (_, S) => Math.round(S(8).of.app * 100) === 84 && S(8).bad === 0], ['without the data every page fails', (_, S) => S(9).bad === 1], ['the whole design works', (_, S) => S(10).bad === 0 && !S(10).stuck]],
    async exact(solve, want, near, mmc) { const M = await solve({ rps: 100, split: 2, app: 1 }), X = mmc(100, .015, 4); want(near(M.cap, 4000 / 15, .001) && M.wait > X.wait * 1000, `the app server sets the limit: ${M.cap}`); },
    goals: [[['rps', 450]], [['seg', 'split', 2], ['more', 'app'], ['more', 'app']], [['kill', 'app']], [['seg', 'dbdown', 1]]],
  },
  dns: {
    deck: 'system-design',
    claims: [
      ['the walk takes 140 ms', (_, S) => S(1).look === 140], ['remembered: 10 ms', (_, S) => S(2).look < 11 && S(2).walk < .01], ['a few hundred questions an hour', (_, S) => S(3).asked > 100 && S(3).asked < 500], ['most still see an error after ten minutes', (_, S) => S(4).bad > .75], ['the old one running hides it', (_, S) => S(5).bad === 0 && S(5).old > .75], ['a minute of memory, and it is over', (_, S) => S(6).old === 0 && S(6).bad === 0], ['at the price of many more questions', (_, S) => S(7).asked > 20 * S(3).asked],
      ['no names, no shop', (_, S) => S(8).bad === 1], ['a second keeper', (_, S) => S(9).bad === 0], ['the design', (_, S) => S(10).bad === 0 && S(10).walk < .01]],
    async exact(solve, want, near) { const M = await solve({ rps: 40, cold: 0, ttl: 60 }); want(near(M.seen, 1 / (1 + 40 / 200 * 60), .06), `walks ${M.seen}, exact ${1 / 13}`); const O = await solve({ rps: 40, cold: 0, moved: 10 }); want(near(O.old, 1 - 600 / 3600, .08), `still old ${O.old}, exact ${5 / 6}`); },
    goals: [[['seg', 'dark', 0]], [['seg', 'dark', 1], ['seg', 'ttl', 300]], [['seg', 'moved', 0], ['seg', 'ttl', 86400], ['kill', 'ns']], [['more', 'ns']]],
  },
  cdn: {
    deck: 'system-design',
    claims: [
      ['Tokyo is nine times slower', (_, S) => S(2).tokyo / S(2).paris > 8.5], ['900 are too many', (_, S) => S(3).stuck], ['copies: 12 ms in Tokyo', (_, S) => S(4).tokyo < 15 && S(4).busy < .05], ['200 files answer most requests', (_, S) => S(5).hit > .6], ['most see the old poster', (_, S) => S(6).old > .08], ['a new name ends it', (_, S) => S(7).old === 0], ['the score sends a crowd', (_, S) => S(8).stuck], ['one goes', (_, S) => !S(9).stuck && S(9).busy < .4], ['Seoul steps in', (_, S) => S(10).tokyo === 45 && S(10).bad === 0], ['one in seven', (_, S) => S(11).org / 1500 < .17]],
    async exact(solve, want, near) { let a = 0, b = 0; for (let k = 1; k <= 1000; k++) { a += 1 / k; if (k <= 200) b += 1 / k; } const M = await solve({ rps: 900, edge: 1, keep: 200 }); want(M.hit < b / a && M.hit > b / a * .85, `200 files: ${M.hit}, the best possible ${b / a}`); },
    goals: [[['seg', 'edge', 1]], [['rps', 3000]], [['seg', 'edited', 10], ['seg', 'ver', 1]], [['seg', 'live', 1], ['seg', 'one', 1]]],
  },
  networking: {
    deck: 'system-design',
    claims: [
      ['two ways mix nearly every picture', (_, S) => S(3).bad > .9 && S(4).bad === 0], ['5% lost, nearly half of the pictures', (_, S) => S(5).gap > .4 && S(5).gap < .5], ['sending again completes them', (_, S) => S(6).bad < .001 && S(6).arrive > S(4).arrive], ['a dead router makes it slow', (_, S) => S(8).arrive > 3 * S(6).arrive], ['going round it helps', (_, S) => S(9).arrive < S(8).arrive * .5 && S(9).bad < .001], ['the design', (_, S) => S(10).bad < .001]],
    async exact(solve, want, near) { const M = await solve({ rps: 40, cut: 12, loss: .05, num: 1 }); want(near(M.gap, 1 - .95 ** 12, .05), `pictures with a gap ${M.gap}, exact ${1 - .95 ** 12}`); const A = await solve({ rps: 40, cut: 12, loss: .05, num: 1, again: 1 }); want(near(A.sent, 12 / .95, .01), `packets sent ${A.sent}, exact ${12 / .95}`); },
    goals: [[['seg', 'cut', 48], ['seg', 'loss', .01]], [['seg', 'num', 1], ['seg', 'again', 1], ['seg', 'loss', .05]], [['seg', 'cut', 12], ['seg', 'loss', 0], ['seg', 'dead', 1], ['seg', 'round', 1]]],
  },
  transport: {
    deck: 'system-design',
    claims: [
      ['one loss in fifty holds up over a quarter', (_, S) => S(2).held > .25], ['a line each: far fewer', (_, S) => S(4).held < .1 && S(4).bad === 0], ['late is useless', (_, S) => S(5).bad > .03], ['UDP loses only what is lost', (_, S) => S(6).bad < .025 && S(6).held === 0], ['half is thrown away', (_, S) => S(7).bad > .45 && S(7).bad < .55], ['a listening sender finds the width', (_, S) => S(8).rate > 330 && S(8).rate < 400 && S(8).bad === 0], ['the design', (_, S) => S(9).bad === 0 && S(9).held < .06]],
    async exact(solve, want, near) { /* held up: one of the packets sent during a repeat before it was lost */
      const T = await solve({ how: 'tcp', loss: .02 }), Q = await solve({ how: 'quic', loss: .02 }), k = 200 * .08; want(near(T.held, 1 - .98 ** k, .08) && near(Q.held, 1 - .98 ** (k / 4), .12), `held up: ${T.held}, ${Q.held}; exact ${1 - .98 ** k}, ${1 - .98 ** (k / 4)}`); },
    goals: [[['seg', 'how', 'quic']], [['seg', 'live', 1], ['seg', 'how', 'udp']], [['rps', 800]], [['seg', 'live', 0], ['seg', 'loss', 0], ['seg', 'how', 'quic'], ['seg', 'pace', 1]]],
  },
  handshakes: {
    deck: 'system-design',
    claims: [
      ['two, four and three trips', (_, S) => S(1).trips === 2 && S(3).trips === 4 && S(4).trips === 3], ['greetings overload it at 1,200', (_, S) => S(5).stuck && S(5).cap === 1000], ['lines used again', (_, S) => !S(6).stuck && S(6).busy < .45 && S(6).trips < 1.25], ['sent along saves another', (_, S) => S(7).trips < S(6).trips], ['a copy buys again, until it may not', (_, S) => S(8).twice > .001 && S(9).twice === 0], ['a tenth of the lines break', (_, S) => S(10).cut > .08], ['QUIC keeps them', (_, S) => S(11).cut === 0 && S(12).trips < 1.05]],
    async exact(solve, want, near) { const M = await solve({ rps: 800, v: 'tls13', keep: .5 }); want(near(M.trips, 1 + .5 * 2, .02) && near(M.work, 1 + .5 * 3, .03), `half of the lines used again: ${M.trips} trips, ${M.work} ms`); },
    goals: [[['rps', 1100]], [['seg', 'keep', .9], ['rps', 2000]], [['seg', 'v', 'tls13'], ['seg', 'early', 1]], [['seg', 'copy', 1], ['seg', 'once', 1]]],
  },
  'http-versions': {
    deck: 'system-design',
    claims: [
      ['four rounds', (_, S) => S(2).avg > 3 * S(1).avg], ['all at once', (_, S) => S(4).avg < S(2).avg * .6], ['the style file waits, then goes first', (_, S) => S(5).style > 200 && S(6).style < 110 && Math.abs(S(6).avg - S(5).avg) < 1], ['a loss holds up nearly all', (_, S) => S(7).held > .8], ['its own numbers', (_, S) => S(8).held < .25 && S(8).sum < S(7).sum - 25], ['no loss, no difference', (_, S) => Math.abs(S(9).avg - S(4).avg) < 1]],
    async exact(solve, want, near) { const A = await solve({ files: 6 }), B = await solve({ files: 24, v: 2 }); want(near(A.avg, 90 + 6 * 6 * 1.2, .01) && near(B.avg, 90 + 24 * 6 * 1.2, .01), `a full cable: ${A.avg}, ${B.avg}`); },
    goals: [[['seg', 'v', 2]], [['seg', 'loss', .03]], [['seg', 'v', 3]], [['seg', 'first', 1], ['seg', 'loss', 0]]],
  },
  'http-apis': {
    deck: 'system-design',
    claims: [
      ['one in ten hears nothing', (_, S) => S(3).bad > .09 && S(3).bad < .11 && S(3).twice === 0], ['again books twice', (_, S) => S(4).bad < .005 && S(4).twice > .045], ['PUT and a key do not', (_, S) => S(5).twice === 0 && S(6).twice === 0], ['a mistake is sent again for nothing', (_, S) => S(7).idle > .2 && S(8).idle < .04]],
    async exact(solve, want, near) { const l = .2, M = await solve({ m: 'post', loss: l, tries: 2 }), ok = (1 - l) ** 2; want(near(M.bad, (1 - ok) ** 2, .05) && near(M.twice, (1 - l) * l * (1 - l), .06), `no answer ${M.bad}, exact ${(1 - ok) ** 2}; twice ${M.twice}, exact ${(1 - l) * l * (1 - l)}`); },
    goals: [[['seg', 'key', 1]], [['seg', 'm', 'put']], [['seg', 'loss', .2], ['seg', 'tries', 4]], [['seg', 'wrong', .2], ['seg', 'dumb', 1]]],
  },
  'api-styles': {
    deck: 'system-design',
    claims: [
      ['eleven calls, two rounds', (_, S) => S(2).calls === 11 && S(2).p50 > S(1).p50 * 1.5], ['38 kB, then 4', (_, S) => S(3).kb === 38 && S(4).kb === 4 && S(4).calls === 1], ['eleven queries overload it', (_, S) => S(5).stuck && S(5).queries === 11], ['two do not', (_, S) => S(6).queries === 2 && S(6).db < .3], ['a CDN takes nine of ten', (_, S) => S(7).queries < 1.2], ['binary is quicker', (_, S) => S(9).p50 < S(8).p50 - 5]],
    async exact(solve, want, near) { const M = await solve({ how: 'one', rps: 20 }); want(near(M.avg, 80 + 2 + 1 + 4 + 16, .03), `one call: ${M.avg} ms, by hand ${80 + 2 + 1 + 4 + 16}`); },
    goals: [[['seg', 'how', 'one']], [['seg', 'how', 'graph'], ['rps', 200]], [['seg', 'batch', 1], ['rps', 500]], [['seg', 'how', 'rest'], ['seg', 'near', 1]]],
  },
  proxies: {
    deck: 'system-design',
    claims: [
      ['held for 300 ms, full at 65', (_, S) => S(1).hold > 280 && S(2).stuck], ['encryption alone does not save it', (_, S) => S(3).stuck], ['the waiting does', (_, S) => S(4).busy < .1 && S(4).cap > 10 * S(3).cap], ['files, then tickets', (_, S) => S(5).cap > S(4).cap * 1.5 && S(6).cap > S(5).cap * 1.3], ['no door, nobody', (_, S) => S(8).bad === 1 && S(9).bad === 0 && S(10).bad === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 30 }); /* no line: the page, then the files at the same time */ want(near(M.avg, 40 / 2 + 13 + 120 + 20 + 41, .05), `page and files ${M.avg}, by hand ${20 + 13 + 120 + 20 + 41}`); want(near(M.cap, 16000 / 297, .01), `cap ${M.cap}`); },
    goals: [[['seg', 'door', 1], ['seg', 'buf', 1]], [['seg', 'files', 1], ['rps', 1000]], [['kill', 'doors']], [['more', 'doors']]],
  },
  'sync-async': {
    deck: 'system-design',
    claims: [
      ['waits add up', (_, S) => S(2).p50 > S(1).p50 + 190], ['side by side only the longest counts', (_, S) => S(3).p50 < S(2).p50 - 170], ['43 minutes for each', (_, S) => S(4).up < .9952], ['one slow helper stops it', (_, S) => S(5).stuck], ['a queue: only the card', (_, S) => S(6).p50 < 120 && S(6).lag < 400], ['slow mail hurts nobody', (_, S) => S(7).p50 === S(6).p50 && S(7).lag > 1900 && !S(7).pile], ['down: none fails', (_, S) => S(8).bad === 0], ['a yes too early', (_, S) => S(9).told > 0 && S(10).told === 0]],
    async exact(solve, want, near) { const M = await solve({ also: 3, way: 'seq', rps: 10 }); want(near(M.p50, 40 + 10 + 60 + 300, .01) && near(M.cap, 24000 / 370, .01), `${M.p50} ms, ${M.cap}/s`); },
    goals: [[['seg', 'way', 'queue']], [['seg', 'mail', 'down']], [['seg', 'mail', 'slow'], ['seg', 'crew', 48]], [['seg', 'later', 1]]],
  },
  databases: {
    deck: 'system-design',
    claims: [
      ['all in one is too much', (_, S) => !S(2).stuck && S(3).stuck], ['documents take the pages', (_, S) => !S(4).stuck && S(4).sql < .25 && S(4).p50 < S(2).p50], ['positions fill it again', (_, S) => S(6).stuck && S(6).at === 'sql'], ['wide-column and key-value', (_, S) => S(7).sql < .25 && S(8).sql < S(7).sql * .4], ['money comes apart', (_, S) => S(9).half === .005 && S(10).half === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 500, page: 'sql', sess: 'sql', pay: 'sql', track: 0 }); want(near(M.busy, 500 * (6 + 1 + .4) / 8000, .001), `busy ${M.busy}, by hand ${500 * 7.4 / 8000}`); },
    goals: [[['seg', 'track', 'wide'], ['rps', 2000]], [['seg', 'pay', 'doc']], [['seg', 'pay', 'sql']], [['seg', 'sess', 'kv'], ['rps', 4000]]],
  },
  indexing: {
    deck: 'system-design',
    claims: [
      ['a million books overload it', (_, S) => !S(1).stuck && S(2).stuck && S(2).pages === 10000], ['four pages', (_, S) => S(3).pages === 4 && S(3).busy < .02], ['one more for a hundred times as many', (_, S) => S(4).pages === 5], ['the wrong order is no help', (_, S) => S(5).pages === 10000 && S(6).pages < 30], ['covering', (_, S) => S(7).pages === 3], ['eight indexes overload it', (_, S) => S(8).stuck && S(8).wBusy > 1 && !S(9).stuck]],
    async exact(solve, want, near) { const M = await solve({ rows: 1e6, ix: 'title', rps: 100, w: 1000, extra: 3 }); want(near(M.busy, (100 * .4 + 1000 * (.2 + 4 * .2)) / 8000, .001), `busy ${M.busy}`); want(M.pages === Math.ceil(Math.log(1e6) / Math.log(300)) + 1, `pages ${M.pages}`); },
    goals: [[['seg', 'ix', 'title']], [['rps', 2000]], [['seg', 'q', 'lent']], [['seg', 'q', 'title'], ['seg', 'extra', 7], ['seg', 'w', 5000]]],
  },
  transactions: {
    deck: 'system-design',
    claims: [
      ['paid without a seat', (_, S) => S(1).half === 0 && S(2).half > .015 && S(3).half === 0], ['sold twice', (_, S) => S(3).twice === 0 && S(4).twice > .02], ['a lock stops it', (_, S) => S(5).twice === 0], ['a slow decision makes everybody wait', (_, S) => S(6).p99 > 1000 && S(6).wait > 50], ['one statement does not', (_, S) => S(7).p99 < 460 && S(7).twice === 0 && S(7).wait < 1], ['a circle, and no circle', (_, S) => S(8).dead > .004 && S(9).dead === 0], ['the design', (_, S) => S(10).twice === 0 && S(10).half === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 40, tx: 0, crash: 1, hot: 0 }); /* of those whose card is good, two in a hundred stop half-way */ want(near(M.half, .02, .15), `half done ${M.half}, exact .02`); want(near(M.p50, 40 + 4 + 4 + 4 + 20, .01), `p50 ${M.p50}`); },
    goals: [[['seg', 'how', 'lock']], [['seg', 'think', 400]], [['seg', 'how', 'once']], [['seg', 'how', 'lock'], ['seg', 'two', 1]]],
  },
  replication: {
    deck: 'system-design',
    claims: [
      ['one is not enough, three are', (_, S) => S(2).stuck && !S(3).stuck && S(3).cap > 1900], ['behind: own comment missing', (_, S) => S(3).miss === 0 && S(4).miss > .7], ['read from the leader', (_, S) => S(5).miss === 0], ['nobody can write', (_, S) => S(6).bad > .09 && S(6).bad < .11], ['a follower takes over, some are lost', (_, S) => S(7).bad === 0 && S(7).lost > 0], ['waiting for one costs time', (_, S) => S(8).wt > S(7).wt + 10], ['writes do not spread', (_, S) => S(9).stuck && S(9).at === 'leader']],
    async exact(solve, want, near) { const M = await solve({ rps: 1000, n: 2, w: .1 }); want(near(M.fol, (900 / 2.5 * 10 + 100 * 5) / 8000, .001) && near(M.lead, (900 / 5 * 10 + 100 * 10) / 8000, .001), `followers ${M.fol}, leader ${M.lead}`); },
    goals: [[['seg', 'own', 1]], [['more', 'n'], ['more', 'n'], ['rps', 3000]], [['rps', 1000], ['seg', 'sync', 1], ['seg', 'dead', 1], ['seg', 'up', 1]], [['seg', 'dead', 0], ['seg', 'w', .5], ['rps', 3000]]],
  },
  sharding: {
    deck: 'system-design',
    claims: [
      ['one database is enough at first', (_, S) => !S(1).stuck && S(1).disk < .5],
      ['a year later it is too much, and too big', (_, S) => S(2).stuck && S(2).disk > 1],
      ['by country one shard is overloaded and one half asleep', (_, S) => S(4).stuck && S(4).least < .35],
      ['by day the disks are equal, the work is not', (_, S) => S(5).stuck && S(5).disk < .4 && S(5).busy > 5*S(5).least],
      ['by user all are nearly equal', (_, S) => !S(6).stuck && S(6).busy - S(6).least < .1],
      ['one famous diary overloads its shard', (_, S) => S(7).stuck],
      ['spreading it helps', (_, S) => !S(8).stuck],
      ['a question for all is slower and costs work', (_, S) => S(9).every > 1.5*S(9).one && S(9).busy > 1.2*S(8).busy],
      ['the whole design holds', (_, S) => !S(10).stuck && S(10).bad===0],
    ],
    async exact(solve, want, near) { const M = await solve({ rps: 500, n: 1 }); want(near(M.busy, 500 * 10 / 1000 / 8, .001), `busy ${M.busy}`); },
    goals: [[['seg', 'key', 'user']], [['rps', 4000], ['more', 'n'], ['more', 'n']], [['seg', 'star', 1]], [['seg', 'cut', 1]]],
  },
  'consistent-hashing': {
    deck: 'system-design',
    claims: [
      ['four caches are even, and the database is calm', (_, S) => S(1).busy - S(1).least < .05 && S(1).db < .2],
      ['with a remainder four keys in five move, and the database is overloaded', (_, S) => S(2).moved > .75 && S(2).moved < .85 && S(2).db >= 1],
      ['on the ring far fewer move', (_, S) => S(3).moved < .3 && !S(3).stuck],
      ['with one point each the shares are not equal', (_, S) => S(5).busy > 2*S(5).least],
      ['with a hundred points they nearly are', (_, S) => S(6).busy < 1.5*S(6).least],
      ['when a cache dies the others share its keys', (_, S) => S(7).extra < .1 && !S(7).stuck],
      ['one hot key overloads its cache', (_, S) => S(8).busy >= 1],
      ['three copies carry it', (_, S) => S(9).busy < .7],
    ],
    async exact(solve, want, near) { const M = await solve({ n: 5, was: 4, how: 'mod' }); /* the same remainder by 4 and by 5 only for 4 numbers in 20 */ want(near(M.moved, .8, .02), `moved ${M.moved}, exact .8`); },
    goals: [[['seg', 'how', 'ring']], [['seg', 'v', 100]], [['seg', 'gone', 1]], [['seg', 'hot', 1], ['seg', 'copies', 3]]],
  },
  resharding: {
    deck: 'system-design',
    claims: [
      ['four are nearly full, a fifth empty one changes nothing', (_, S) => S(2).busy > .8 && S(3).busy === S(2).busy], ['closed: all fail for half an hour', (_, S) => S(4).bad === 1 && Math.abs(S(4).T / 60 - 33) < 1], ['a fast copy overloads the old shards', (_, S) => S(5).stuck], ['a slow one does not', (_, S) => !S(6).stuck && S(6).T > 7200], ['changes would be lost', (_, S) => S(7).lost > 3e5], ['writing to both loses none', (_, S) => S(8).lost === 0 && S(10).lost === 0], ['the design', (_, S) => Math.abs(S(11).busy - .68) < .005 && S(11).bad === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 2600, at: 'before' }); want(near(M.busy, 2600 * .004 / 4 / 4, .001), `busy ${M.busy}`); const C = await solve({ rps: 3400, at: 'copy', pace: 50 }); want(near(C.lost, 3400 * .2 * .2 * 8000 / 2, .001), `lost ${C.lost}`); },
    goals: [[['seg', 'at', 'copy'], ['seg', 'pace', 50]], [['seg', 'both', 1]], [['seg', 'at', 'done']], [['rps', 4750]]],
  },
  'bloom-filters': {
    deck: 'system-design',
    claims: [
      ['bots overload the disk', (_, S) => !S(1).stuck && S(2).stuck], ['ten bits keep nine in ten away', (_, S) => S(5).saved > .88 && S(5).busy < .5], ['one in a hundred', (_, S) => S(5).wrong > .005 && S(5).wrong < .013], ['four bits: one in seven', (_, S) => S(6).wrong > .12 && S(6).wrong < .17], ['too full', (_, S) => S(7).full > .9 && S(7).stuck], ['built new', (_, S) => S(8).wrong < .013], ['deleted codes are still looked up', (_, S) => S(9).disk === S(8).disk && S(9).use < .5]],
    async exact(solve, want, near) { for (const [b, codes] of [[4, 1], [10, 1], [10, 4], [16, 4]]) { const M = await solve({ rps: 500, b, codes }), k = Math.min(8, Math.round(b * Math.LN2)), p = Math.pow(1 - Math.exp(-k * codes / b), k); /* counted in a real filter against the textbook formula */ want(near(M.wrong, p, .15), `${b} bits, ${codes} times: counted ${M.wrong}, formula ${p}`); } },
    goals: [[['seg', 'b', 10]], [['seg', 'codes', 4]], [['seg', 'b', 40]], [['seg', 'good', .9]]],
  },
  'unique-ids': {
    deck: 'system-design',
    claims: [
      ['one counter is enough, then it is not', (_, S) => S(1).busy < .3 && S(2).stuck && S(2).at === 'the counter'], ['it is down: nobody can order', (_, S) => S(3).bad === 1], ['blocks carry on', (_, S) => S(4).bad === 0], ['blocks and dice are out of order', (_, S) => S(5).wrong > .25 && S(6).wrong > .45], ['random numbers cost the database', (_, S) => S(7).stuck && S(7).at === 'the database'], ['time first is in order', (_, S) => S(8).wrong === 0 && !S(8).stuck], ['a clock jumps back', (_, S) => S(9).twice > 0 && S(10).twice === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 400, how: 'counter' }); want(near(M.cnt, .2, .001), `counter ${M.cnt}`); const R = await solve({ rps: 1000, how: 'random', n: 4 }); want(near(R.db, 1000 * (1 + .6 * 4) / 8000, .001) && near(R.wrong, .5, .05), `random: database ${R.db}, wrong ${R.wrong}`); },
    goals: [[['rps', 3000]], [['seg', 'how', 'block'], ['rps', 5000]], [['seg', 'how', 'time']], [['seg', 'clock', 1], ['seg', 'guard', 1]]],
  },
  search: {
    deck: 'system-design',
    claims: [
      ['reading a million articles is too slow', (_, S) => !S(1).stuck && S(2).stuck], ['lists', (_, S) => !S(3).stuck && S(3).svc < 10], ['forty million: one machine cannot', (_, S) => S(6).stuck], ['eight parts can', (_, S) => !S(7).stuck && S(7).svc < 35], ['the last one decides', (_, S) => S(7).p50 - 40 > 2 * S(7).svc && S(8).p99 > 1.2 * S(7).p99], ['a copy helps', (_, S) => S(9).p99 < .9 * S(8).p99], ['not waiting: quick, a little is missing', (_, S) => S(10).p99 < 125 && S(10).miss > .01 && S(10).miss < .12]],
    async exact(solve, want, near) { const M = await solve({ rps: 20, m: 40, how: 'index', words: 2, parts: 8, slow: 0, copies: 1, cut: 0 }); /* the last of eight, each exponential: 1 + 1/2 + ... + 1/8 times the average */ const H = [1, 2, 3, 4, 5, 6, 7, 8].reduce((s, k) => s + 1 / k, 0); want(near(M.one, M.svc * H + 1, .03), `last of eight ${M.one}, exact ${M.svc * H + 1}`); },
    goals: [[['seg', 'm', 40], ['seg', 'parts', 8]], [['seg', 'slow', 1]], [['seg', 'cut', 1]], [['seg', 'cut', 0], ['seg', 'slow', 0], ['seg', 'copies', 2], ['rps', 420]]],
  },
  'object-storage': {
    deck: 'system-design',
    claims: [
      ['one server works', (_, S) => !S(1).stuck && S(1).bad === 0], ['half of the photos are on the other', (_, S) => S(2).bad > .2 && S(2).bad < .3], ['the storage has all', (_, S) => S(3).bad === 0], ['uploads fill the servers', (_, S) => S(4).stuck], ['a signed link frees them', (_, S) => S(5).busy < .05], ['a broken line starts again', (_, S) => S(7).waste > .2 && S(7).up99 > 40000], ['pieces', (_, S) => S(8).waste < .03 && S(8).up99 < 18000]],
    async exact(solve, want, near) { const M = await solve({ rps: 40, how: 'app', n: 2 }); want(near(M.busy, 40 * .55 / 64, .001), `busy ${M.busy}`); const V = await solve({ rps: 60, how: 'direct', n: 2, mb: 60, brk: 1, pieces: 0 }); /* restarted until 15 s hold, with 0.03 breaks a second: (e^0.45 - 1)/0.03 s in all */ const all = (Math.exp(.45) - 1) / .03; want(near(1 + V.waste, all / 15, .05), `sent ${1 + V.waste}, exact ${all / 15}`); },
    goals: [[['seg', 'how', 'direct'], ['rps', 520]], [['seg', 'mb', 60], ['seg', 'brk', 1]], [['seg', 'pieces', 1]]],
  },
  geospatial: {
    deck: 'system-design',
    claims: [
      ['a small town can ask all, a big one cannot', (_, S) => !S(1).stuck && S(2).stuck], ['a strip is still too much', (_, S) => S(3).stuck && S(3).K.avg < 2e4], ['one cell misses the nearest', (_, S) => S(5).wrong > .1 && !S(5).stuck], ['nine do not', (_, S) => S(6).wrong === 0 && !S(6).stuck], ['centre and suburb', (_, S) => S(7).K.most > 10 * S(7).K.least], ['cells that divide are even, and miss nobody', (_, S) => S(8).K.most < 1000 && S(8).wrong === 0], ['positions drown the disk, not the memory', (_, S) => S(9).stuck && S(9).wr > 1 && !S(10).stuck]],
    async exact(solve, want, near) { const M = await solve({ rps: 200, n: 2000, how: 'all', live: 0 }); want(near(M.busy, 200 * (.5 + 20) / 16000, .001) && near(M.p50, 40 + 1 + 20.5, .01), `busy ${M.busy}, p50 ${M.p50}`); },
    goals: [[['seg', 'how', 'nine']], [['seg', 'live', 'mem']], [['seg', 'how', 'split'], ['rps', 2100]]],
  },
  pubsub: {
    deck: 'system-design',
    claims: [
      ['one more reader makes every order slower', (_, S) => S(2).p50 > S(1).p50 + 20], ['one is down: no orders', (_, S) => S(3).bad === 1], ['with a topic orders go through', (_, S) => S(4).bad === 0 && S(4).p50 < S(1).p50], ['one falls behind, alone', (_, S) => S(6).behind === 100 && S(6).p50 === S(5).p50], ['helpers', (_, S) => S(7).behind === 0], ['more helpers than parts do nothing', (_, S) => S(8).busy === S(7).busy]],
    async exact(solve, want, near) { const M = await solve({ rps: 20, how: 'topic', n: 3 }); want(near(M.p50, 40 + 5 + 2, .001), `p50 ${M.p50}`); const B = await solve({ rps: 200, how: 'call', n: 3 }); want(near(B.busy, 200 * .03 / 8, .001), `busy ${B.busy}`); },
    goals: [[['seg', 'how', 'topic'], ['seg', 'down', 1]], [['seg', 'down', 0], ['seg', 'slow', 1]], [['seg', 'hands', 3]]],
  },
  'delivery-guarantees': {
    deck: 'system-design',
    claims: [
      ['nobody dies: all fine', (_, S) => S(1).lost === 0 && S(1).twice === 0], ['done before the work loses some', (_, S) => S(2).lost > .01 && S(2).twice === 0], ['work first loses none, some come twice', (_, S) => S(3).lost === 0 && S(4).twice > .01], ['too impatient', (_, S) => S(5).twice > .2], ['patience', (_, S) => S(6).twice < .02], ['numbers', (_, S) => S(7).twice === 0 && S(7).lost === 0], ['saved one by one: twice again', (_, S) => S(8).twice > .01], ['put aside saves work', (_, S) => S(10).tries < S(9).tries && S(10).lost === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 120, ack: 'before', crash: 1 }); /* three in a hundred die, half of them before the work is saved */ want(near(M.lost, .015, .25), `lost ${M.lost}`); const V = await solve({ rps: 60, ack: 'after', crash: 0, vis: 60 }); /* work longer than 60 ms, less the way there */ want(near(V.twice, Math.exp(-60 / 40), .15), `twice ${V.twice}, exact ${Math.exp(-1.5)}`); },
    goals: [[['seg', 'ack', 'after']], [['seg', 'ids', 1]], [['seg', 'bad', 1], ['seg', 'aside', 1]]],
  },
  'outbox-cdc': {
    deck: 'system-design',
    claims: [
      ['saved, never told', (_, S) => S(1).lost === 0 && S(2).lost > .005 && S(2).ghost === 0], ['told, never saved', (_, S) => S(3).ghost > .005 && S(3).lost === 0], ['one box loses none', (_, S) => S(4).lost === 0 && S(4).ghost === 0], ['told twice, then skipped', (_, S) => S(6).twice > .005 && S(7).twice === 0], ['the log is quicker and costs the database nothing', (_, S) => S(8).late < S(7).late / 20 && S(8).busy < S(7).busy]],
    async exact(solve, want, near) { const M = await solve({ rps: 200, how: 'box', every: 1000 }); /* on average half of the time between two looks */ want(near(M.late, 504, .06), `late ${M.late}`); want(near(M.busy, 200 * 8 / 8000 + (4 + 400) / 8000, .001), `busy ${M.busy}`); },
    goals: [[['seg', 'how', 'box']], [['seg', 'ids', 1]], [['seg', 'how', 'log']]],
  },
  'job-scheduling': {
    deck: 'system-design',
    claims: [
      ['one machine works, until it is down', (_, S) => S(1).never === 0 && S(2).never === 1], ['three clocks: three times', (_, S) => S(3).runs === 3], ['who takes the row', (_, S) => S(4).runs === 1 && S(4).never === 0], ['taken by a dead one', (_, S) => S(5).never > .03], ['a lease loses none, and doubles the slow ones', (_, S) => S(6).never === 0 && S(6).twice > .1], ['a sign of life', (_, S) => S(8).never === 0 && S(8).twice === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: .15, who: 'timer', n: 1 }); want(near(M.busy, .15 * 20 / 4, .001), `busy ${M.busy}`); const L = await solve({ rps: .1, who: 'claim', n: 3, die: 0, lease: 30000 }); /* 6 s and then 14 s on average: longer than 30 s in e^(-24/14) of the jobs */ want(near(L.twice, Math.exp(-24 / 14), .15), `twice ${L.twice}, exact ${Math.exp(-24 / 14)}`); },
    goals: [[['seg', 'who', 'claim'], ['seg', 'lease', 120000]], [['seg', 'beat', 1]], [['seg', 'lease', 30000]]],
  },
  realtime: {
    deck: 'system-design',
    claims: [
      ['asking works, and is late', (_, S) => !S(1).stuck && S(1).late > 4000], ['asking faster is mostly for nothing', (_, S) => S(2).stuck && S(2).waste > .9], ['waiting for news', (_, S) => !S(3).stuck && S(3).rps < S(2).rps / 10], ['an open line needs no questions', (_, S) => S(4).rps === 0 && S(4).late < 100], ['lines run out before work', (_, S) => S(5).lines >= 2 && S(5).cpu < .05], ['five servers', (_, S) => S(6).lines < 1], ['four in five hear nothing', (_, S) => Math.abs(S(7).miss - .8) < .001 && S(8).miss === 0], ['all call back at once', (_, S) => S(9).stuck], ['spread out', (_, S) => !S(10).stuck && S(10).cpu < .7]],
    async exact(solve, want, near) { const M = await solve({ fans: 20000, how: 'ask', every: 10, n: 2 }); want(near(M.rps, 2000, .001) && near(M.cpu, 2000 * .008 / 32, .001) && near(M.waste, 1 - 10 / 30, .001), `${M.rps}/s, busy ${M.cpu}, for nothing ${M.waste}`); },
    goals: [[['seg', 'how', 'line']], [['more', 'n'], ['more', 'n'], ['seg', 'fans', 200000]], [['seg', 'fans', 60000], ['seg', 'calm', 1], ['kill', 'n']]],
  },
  'stream-processing': {
    deck: 'system-design',
    claims: [
      ['all quick: nearly right', (_, S) => S(1).placed < .03], ['tunnels put rides in the wrong place', (_, S) => S(2).placed > .1], ['closed at once drops them', (_, S) => S(4).late > .1], ['waiting helps', (_, S) => S(5).late < .6 * S(4).late], ['a minute gets all, late', (_, S) => S(6).late < .005 && S(6).open === 7], ['quick, then right', (_, S) => S(7).placed === 0 && S(7).ready === 5000], ['a crash loses counts', (_, S) => S(8).placed > .05], ['saved and read again', (_, S) => S(9).placed === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 60, tunnel: 1, by: 'event', wait: 20000 }); /* a fifth is late by 9 s on average; at the end of ten seconds: .2 e^(-20/9) (1 - e^(-10/9)) 9/10 */ const p = .2 * Math.exp(-20 / 9) * (1 - Math.exp(-10 / 9)) * .9; want(Math.abs(M.late - p) < .004, `late ${M.late}, exact ${p}`); },
    goals: [[['seg', 'by', 'event'], ['seg', 'wait', 20000]], [['seg', 'wait', 5000], ['seg', 'fix', 1]], [['seg', 'crash', 1], ['seg', 'snap', 1]]],
  },
  'request-journeys': {
    deck: 'system-design',
    claims: [
      ['half a second', (_, S) => S(1).p50 > 450 && S(1).p50 < 560], ['the mail out of the way', (_, S) => S(3).p50 < S(1).p50 - 120], ['side by side', (_, S) => S(4).p50 < S(3).p50 - 30], ['the cache gains little', (_, S) => S(4).p50 - S(5).p50 < 10], ['hanging payments: only the unlucky see it', (_, S) => S(6).p99 > 3000 && Math.abs(S(6).p50 - S(5).p50) < 5], ['a limit', (_, S) => S(7).p99 < 1300], ['a chain of five', (_, S) => S(8).bad > .006 && S(8).bad < .014 && S(8).stops === 5]],
    async exact(solve, want, near) { const M = await solve({ rps: 60, mail: 0, par: 0, cache: 0, hang: 0, fail: 0 }), all = 60 + 4 + 18 + 26 + 22 + 220 + 12 + 140 + 14; /* and a millisecond each way for seven calls */ want(near(M.avg, all, .01), `average ${M.avg}, bill ${all}`); },
    goals: [[['seg', 'limit', 1]], [['seg', 'mail', 1]], [['seg', 'par', 1], ['seg', 'cache', 1]]],
  },
  cap: {
    deck: 'system-design',
    claims: [
      ['both agree, across the sea', (_, S) => S(1).p50 > 100 && S(1).twice === 0], ['cut: nobody can sell', (_, S) => S(2).bad === 1], ['open, and sold twice', (_, S) => S(3).bad === 0 && S(3).twice > .05], ['two of three go on, one refuses', (_, S) => S(5).twice === 0 && S(5).bad > .4 && S(5).bad < .6], ['sent over: nobody is refused', (_, S) => S(6).bad === 0 && S(6).eu > S(6).us], ['asking costs time every day', (_, S) => S(1).p50 > 2 * S(7).p50 && S(7).twice > 0], ['likes cannot collide', (_, S) => S(8).twice === 0 && S(8).bad === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 40, split: 1, how: 'go' }); /* 100 sales on each side for 500 seats: 100 * 100 / 500 pairs among 200 sales */ want(near(M.twice, .1, .08), `twice ${M.twice}`); const W = await solve({ rps: 40 }); want(near(W.p50, 2 * 20 + 2 * 40 + 4, .001), `p50 ${W.p50}`); },
    goals: [[['seg', 'vote', 1]], [['seg', 'alt', 1]], [['seg', 'how', 'go'], ['seg', 'what', 'like']]],
  },
  'consistency-models': {
    deck: 'system-design',
    claims: [
      ['near and nearly new', (_, S) => S(1).avg < 20 && S(1).back < .01], ['one is behind: backwards', (_, S) => S(2).back > .4], ['own comment missing', (_, S) => S(3).gone > .5], ['own changes seen, others still backwards', (_, S) => S(4).gone === 0 && S(4).back > .3], ['never backwards, still old', (_, S) => S(5).back === 0 && S(5).gone === 0 && S(5).old > .1], ['always newest: right and slow', (_, S) => S(6).old === 0 && S(6).avg > 8 * S(5).avg], ['and it does not grow', (_, S) => S(7).stuck], ['newest where it matters', (_, S) => !S(8).stuck && S(8).lead < .3 && S(8).back === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 100, lag: 3000, how: 'any' }); /* three looks at two copies: only 4 of the 8 ways never go from the new to the old one */ want(near(M.back, .5, .06), `backwards ${M.back}`); const N = await solve({ rps: 100, lag: 20, how: 'new' }); want(near(N.lead, (300 + 10) * 4 / 2000, .001), `main copy ${N.lead}`); },
    goals: [[['seg', 'how', 'fwd']], [], [['seg', 'how', 'new'], ['rps', 300]]],
  },
  raft: {
    deck: 'system-design',
    claims: [
      ['two dead ones do not matter', (_, S) => S(1).bad === 0 && Math.abs(S(2).p50 - S(1).p50) < 1], ['no leader, no writes', (_, S) => S(3).bad === 1], ['a new one', (_, S) => S(4).bad === 0 && S(4).L > 0], ['equal patience needs many rounds', (_, S) => S(5).rounds > 3 && S(5).gone > 1000], ['different patience', (_, S) => S(6).rounds < 1.2 && S(6).gone < 500], ['two leaders, one saves', (_, S) => S(7).L > 1 && S(7).bad > .3 && S(7).bad < .5], ['three dead: it stops', (_, S) => S(8).bad === 1], ['two may die', (_, S) => S(9).spare === 2]],
    async exact(solve, want, near) { const M = await solve({ rps: 100, n: 5, rand: 1 }); /* the way there and back, two times saving, and the second fastest follower: 3 ms away */ want(near(M.p50, 20 + 1 + 1 + 2 * 3, .01), `p50 ${M.p50}`); /* the first of four random waits between 300 and 600 ms, and a round of votes */ want(near(M.gone, 300 + 300 / 5 + 10, .02), `new leader after ${M.gone}`); },
    goals: [[['seg', 'dead', 1], ['seg', 'rand', 1]], [['seg', 'n', 7], ['seg', 'down', 2]], [['seg', 'dead', 0], ['seg', 'down', 0], ['seg', 'cut', 1]]],
  },
  'distributed-locks': {
    deck: 'system-design',
    claims: [
      ['no lock: written over', (_, S) => S(1).lost > .2], ['a lock stops it', (_, S) => S(2).lost === 0], ['a dead holder stops everything', (_, S) => S(3).bad > .9], ['it opens by itself', (_, S) => S(4).bad < .01 && S(4).lost === 0], ['sleepers write too late', (_, S) => S(5).lost > .005], ['longer: fewer, and slower', (_, S) => S(6).lost < S(5).lost && S(6).p99 > 3 * S(5).p99], ['the number stops all', (_, S) => S(7).lost === 0 && S(7).no > 0], ['one lock is not enough', (_, S) => S(8).stuck], ['one each', (_, S) => !S(9).stuck && S(9).lost === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 4, lock: 0 }); /* somebody else writes in the 74 ms between reading and writing */ want(near(M.lost, 1 - Math.exp(-4 * .074), .06), `lost ${M.lost}`); },
    goals: [[['seg', 'lock', 1], ['seg', 'ttl', 1000]], [['seg', 'token', 1]], [['rps', 32], ['seg', 'keys', 50]]],
  },
  'distributed-transactions': {
    deck: 'system-design',
    claims: [
      ['nobody dies: right', (_, S) => S(1).half === 0 && S(1).bad === 0], ['half orders', (_, S) => S(2).half > .003], ['asked first: none', (_, S) => S(3).half === 0 && S(3).bad === 0], ['locked by a dead one', (_, S) => S(4).half === 0 && S(4).bad > .1], ['somebody finishes it', (_, S) => S(5).half === 0 && S(5).bad < .01], ['far away: locked too long', (_, S) => S(6).stuck], ['one database', (_, S) => !S(7).stuck && S(7).half === 0 && S(7).held < 15]],
    async exact(solve, want, near) { const M = await solve({ rps: 40, how: '2pc', far: 1 }); let h = 0; for (let i = 1; i <= 20; i++) h += 1 / i; /* the top one of twenty products gets 1/h of the orders; it is locked for a way there and back, and a little */ want(near(M.busy, 40 / h * .129, .001), `busy ${M.busy}`); const D = await solve({ rps: 40, how: 'each', die: 1 }); want(near(D.half, .95 / 200, .25), `half ${D.half}`); },
    goals: [[['seg', 'how', '2pc']], [['seg', 'rec', 500]], [['rps', 100]]],
  },
  saga: {
    deck: 'system-design',
    claims: [
      ['all works', (_, S) => S(1).left === 0], ['a no leaves the rest', (_, S) => S(2).left > .08], ['undone, but not always', (_, S) => S(3).left < .04 && S(3).left > 0], ['until it works', (_, S) => S(5).left === 0], ['it dies and forgets', (_, S) => S(6).left > 0], ['written down', (_, S) => S(7).left === 0], ['payment first: few undos', (_, S) => S(8).undone < S(7).undone / 3]],
    async exact(solve, want, near) { const M = await solve({ rps: 40, no: 1, undo: 1, again: 1 }); want(near(M.no, 1 - .98 * .92, .08), `refused ${M.no}`); /* a refused car undoes two steps, a refused card three, and one undo in ten is done again */ want(near(M.undone, (.02 * 2 + .98 * .08 * 3) / .9, .08), `undos ${M.undone}`); },
    goals: [[['seg', 'undo', 1], ['seg', 'again', 1]], [['seg', 'save', 1]], [['seg', 'first', 1]]],
  },
  'service-discovery': {
    deck: 'system-design',
    claims: [
      ['a list is fine', (_, S) => S(1).bad === 0], ['until one moves', (_, S) => S(2).bad > .2], ['a registry notices, late', (_, S) => S(3).bad < S(2).bad / 2 && S(3).bad > .04], ['sooner', (_, S) => S(4).bad < S(3).bad / 3], ['another one', (_, S) => S(5).bad < .001], ['the registry is dead', (_, S) => S(6).bad === 1], ['the last list', (_, S) => S(7).bad < .01], ['goodbye', (_, S) => S(8).miss < .005]],
    async exact(solve, want, near) { const M = await solve({ rps: 100, move: 1 }); want(near(M.bad, .25, .05), `failed ${M.bad}`); const R = await solve({ rps: 100, move: 1, reg: 1, beat: 10000 }); /* a dead one is a fifth of the list for 25 of 60 seconds */ want(near(R.bad, 25 / 60 / 5, .2), `failed ${R.bad}, exact ${25 / 300}`); },
    goals: [[['seg', 'reg', 1], ['seg', 'beat', 1000]], [['seg', 'bye', 1], ['seg', 'retry', 1]], [['seg', 'keep', 1], ['seg', 'down', 1]]],
  },
  idempotency: {
    deck: 'system-design',
    claims: [
      ['all fine', (_, S) => S(1).twice === 0 && S(1).unknown === 0], ['the answer is lost', (_, S) => S(2).unknown > .02 && S(2).twice === 0], ['tried again: paid again', (_, S) => S(3).unknown < .001 && S(3).twice > .02], ['a number', (_, S) => S(4).twice === 0], ['too quick', (_, S) => S(5).twice > .1], ['written first', (_, S) => S(6).twice === 0], ['the shop dies', (_, S) => S(7).twice > 0 && S(7).twice < .01], ['the bank knows', (_, S) => S(8).twice === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 40, lossy: 1, tries: 1 }); want(near(M.unknown, .03, .15), `unknown ${M.unknown}`); const T = await solve({ rps: 40, lossy: 1, tries: 4, wait: 3000 }); want(near(T.twice, .03, .15), `twice ${T.twice}`); },
    goals: [[['seg', 'tries', 4]], [['seg', 'key', 1]], [['seg', 'claim', 1], ['seg', 'pass', 1]]],
  },
  'fault-tolerance': {
    deck: 'system-design',
    claims: [
      ['their errors are yours', (_, S) => S(2).bad > .07 && S(2).bad < .13], ['ask again', (_, S) => S(3).bad < .004], ['slow: the shop stands still', (_, S) => S(4).stuck], ['a limit frees it', (_, S) => !S(5).stuck && S(5).full < 1 && S(5).bad > .9], ['asking again fills it again', (_, S) => S(6).full > 1 && S(6).load > 2.5 * S(5).load], ['a breaker', (_, S) => S(7).load < 1 && S(7).full < .2], ['without reviews', (_, S) => S(8).bad === 0 && S(8).less > .9 && S(8).p50 < 100]],
    async exact(solve, want, near) { const M = await solve({ rps: 100, rev: 'flaky', tries: 3 }); want(near(M.asks, 1 + .1 + .01, .01), `calls for a page ${M.asks}`); },
    goals: [[['seg', 'tmo', 1]], [['seg', 'fall', 1]], [['seg', 'brk', 1]]],
  },
  observability: {
    deck: 'system-design',
    claims: [
      ['quick at first', (_, S) => S(1).p99 < 300], ['a few are slow, the average hides it', (_, S) => S(2).hurt > .02 && S(2).avg < 200 && !(S(2).told < 1e9)], ['the slowest show it', (_, S) => S(4).p99 > 1000 && S(4).told === 60], ['the trace points at one server', (_, S) => S(5).worst.at === 2 && S(5).worst.calls > 100], ['taken out', (_, S) => S(7).p99 < 300], ['false alarms', (_, S) => S(8).night > 5], ['five minutes: quiet', (_, S) => S(9).night < .1]],
    async exact(solve, want, near) { const M = await solve({ rps: 60, bad: 1, see: 'p99' }); /* a third goes there and a tenth of those is slow; two in a thousand have a hiccup */ want(near(M.hurt, 1 / 30 + 1 / 500, .12), `over a second ${M.hurt}`); /* 120 requests in a quiet minute, .24 hiccups: two or more, in 480 minutes */ want(near(M.night, 480 * (1 - Math.exp(-.24) * 1.24), .001), `false alarms ${M.night}`); },
    goals: [[['seg', 'see', 'p99']], [['seg', 'win', 5]], [['seg', 'out', 1]]],
  },
  slos: {
    deck: 'system-design',
    claims: [
      ['43 minutes', (_, S) => Math.abs(S(1).mins - 43.2) < .01], ['two a week fit', (_, S) => S(2).left > .3], ['ten a week do not', (_, S) => S(3).left < 0], ['stopping ships less', (_, S) => S(4).ships < S(3).ships * .9 && S(4).left > S(3).left], ['back sooner', (_, S) => S(5).left > .6], ['a few first', (_, S) => S(6).left > S(5).left], ['fifty a week fit', (_, S) => S(7).left > .5 && S(7).ships > 200], ['ring now', (_, S) => S(8).empty < 1440], ['one more nine: over', (_, S) => S(9).left < 0]],
    async exact(solve, want, near) { const M = await solve({ ship: 10, back: 60 }); /* 22 working days, two a day, one in ten bad, a fifth fails for an hour; and one in ten thousand always */ want(near(1 - M.left, 22 * 2 * .1 * .2 * 60 / 43.2 + .1, .06), `used ${1 - M.left}`); },
    goals: [[['seg', 'back', 5]], [['seg', 'ship', 50], ['seg', 'part', .1]], [['seg', 'goal', .9999]]],
  },
  'disaster-recovery': {
    deck: 'system-design',
    claims: [
      ['no copy: the end', (_, S) => S(1).down === null || S(1).down === Infinity], ['the copies burn, too', (_, S) => !(S(3).lost < 1e9)], ['another city', (_, S) => S(4).lost === 43200 && S(4).down > 7 * 3600], ['every change', (_, S) => S(6).lost < 600 && S(6).down === S(4).down], ['practised', (_, S) => S(7).down < .6 * S(6).down], ['a second shop', (_, S) => S(8).down < 1000 && S(8).price > 1.8], ['it obeys', (_, S) => S(9).down > 3 * 3600 && S(9).lost < 600], ['in between', (_, S) => S(10).down < 1.5 * 3600 && S(10).price < S(8).price]],
    async exact(solve, want, near) { const M = await solve({ every: 3600, far: 1, tried: 1, hit: 'city' }); want(M.lost === 1800, `lost ${M.lost}`); want(near(M.down, 600 + 1200 + 3600 + 2000 / .2 + 300, .001), `closed ${M.down}`); },
    goals: [[['seg', 'far', 1]], [['seg', 'warm', 'all']], [['seg', 'hit', 'wipe'], ['seg', 'log', 1]]],
  },
  'auth-sessions': {
    deck: 'system-design',
    claims: [
      ['busy with passwords', (_, S) => S(1).busy > .7], ['too many', (_, S) => S(2).stuck], ['a number: ten times less', (_, S) => S(4).cores < S(2).cores / 8 && S(4).looks === 400], ['the store is down', (_, S) => S(5).bad === 1], ['a token does not care', (_, S) => S(6).bad === 0 && S(6).looks === 0], ['stolen: a day', (_, S) => S(7).stolen === 86400], ['15 minutes', (_, S) => S(8).stolen === 900 && S(8).looks < 20], ['a list asks each time', (_, S) => S(9).stolen === 0 && S(9).looks === 400]],
    async exact(solve, want, near) { const M = await solve({ rps: 120 }); want(near(M.busy, 120 * .11 / 16, .001), `busy ${M.busy}`); const I = await solve({ rps: 400, how: 'id' }); want(near(I.cores, 400 * (.01 + .1 / 200), .001), `cores ${I.cores}`); },
    goals: [[['seg', 'how', 'id'], ['rps', 420]], [['seg', 'how', 'token'], ['seg', 'dead', 1]], [['seg', 'ttl', 900]]],
  },
  authorization: {
    deck: 'system-design',
    claims: [
      ['logged in is not enough', (_, S) => S(1).leak > .01], ['roles do not help here', (_, S) => S(3).leak === S(2).leak], ['is it yours', (_, S) => S(4).leak === 0 && S(4).no > .01], ['one forgot', (_, S) => S(5).leak > 0 && S(5).leak < S(1).leak / 5], ['one place', (_, S) => S(6).leak === 0 && S(6).p50 > S(5).p50], ['remembered: a few', (_, S) => S(7).leak > 0 && S(7).p50 < S(6).p50], ['small keys', (_, S) => S(9).reach < S(8).reach / 1000]],
    async exact(solve, want, near) { const M = await solve({ rps: 100, check: 'own', three: 1, forgot: 1 }); /* a tenth of the way, 95% customers, two in a hundred curious */ want(near(M.leak, .1 * .95 * .02, .4), `leak ${M.leak}`); const N = await solve({ rps: 100 }); want(near(N.leak, .95 * .02, .15), `leak ${N.leak}`); },
    goals: [[['seg', 'check', 'own']], [['seg', 'one', 1]], [['seg', 'broke', 1], ['seg', 'wide', 0]]],
  },
  'network-security': {
    deck: 'system-design',
    claims: [
      ['quiet', (_, S) => S(1).bad === 0], ['the flood takes the servers', (_, S) => S(3).bad > .5], ['a limit stops fifty', (_, S) => S(4).bad < .01], ['not five thousand', (_, S) => S(5).bad > .5], ['far out', (_, S) => S(6).bad < .01], ['too strict stops buyers', (_, S) => S(7).bad > .015], ['inside: all', (_, S) => S(8).reach === 12], ['walls inside', (_, S) => S(9).reach === 2]],
    async exact(solve, want, near) { const M = await solve({ rps: 100, flood: 2000, from: 5000 }); /* 500 of 2,100 get a server */ want(near(M.bad, 1 - 500 / 2100, .06), `failed ${M.bad}`); const L = await solve({ rps: 100, flood: 2000, lim: 1 }); want(near(L.busy, (100 + 50 * 5) / 500, .001), `busy ${L.busy}`); },
    goals: [[['seg', 'lim', 1]], [['seg', 'from', 5000], ['seg', 'edge', 'mild']], [['seg', 'priv', 1], ['seg', 'seg', 1]]],
  },
  microservices: {
    deck: 'system-design',
    claims: [
      ['all works', (_, S) => S(1).orders < .01], ['one part takes all', (_, S) => S(2).pages === 1], ['apart: pages work', (_, S) => S(3).pages < .01 && S(3).orders === 1], ['later: orders, too', (_, S) => S(4).orders < .01], ['twenty trips', (_, S) => S(5).order > S(4).order * 1.8], ['ask once', (_, S) => S(6).order < S(1).order], ['the chain', (_, S) => S(7).orders > 2.9 * S(1).orders], ['the door costs little', (_, S) => S(8).order - S(7).order < 12]],
    async exact(solve, want, near) { const M = await solve({ rps: 50, split: 1 }); /* there and back, its own work, three trips, the products, payment, the mail */ want(near(M.order, 40 + 15 + 3 * 4 + 10 + 30 + 30, .06), `an order ${M.order}`); want(near(M.orders, 1 - .999 ** 4, .001), `fails ${M.orders}`); want(near(1 - M.out / 50, .9 * .001 + .1 * M.orders, 1), `failed in the run ${1 - M.out / 50}`); },
    goals: [[['seg', 'split', 1]], [['seg', 'later', 1]], [['seg', 'chat', 0]]],
  },
  cqrs: {
    deck: 'system-design',
    claims: [
      ['enough', (_, S) => S(1).busy < .3], ['too many', (_, S) => S(2).stuck && S(2).busy > 1.1], ['ready: little work', (_, S) => S(4).busy < .2 && !S(4).stuck], ['six pages slow the order', (_, S) => S(5).w > S(4).w * 1.5], ['own store', (_, S) => S(6).w < 60], ['order is missing for most', (_, S) => S(7).old > .5], ['read your own', (_, S) => S(8).old === 0 && S(8).busy < .1], ['5,000 with two', (_, S) => !S(9).stuck]],
    async exact(solve, want, near) { const M = await solve({ rps: 100 }); /* 10 orders of 10 ms, 10 lists of 5, 80 pages of 40, on 16 cores */ want(near(M.busy, (10 * 10 + 10 * 5 + 80 * 40) / 1000 / 16, .001), `busy ${M.busy}`); want(near(M.r, 44 + 40, .05), `a page ${M.r}`); const V = await solve({ rps: 100, way: 'table', views: 6 }); want(near(V.w, 44 + 10 + 6 * 8, .06), `an order ${V.w}`); },
    goals: [[['seg', 'way', 'table']], [['seg', 'way', 'store'], ['seg', 'views', 6]], [['seg', 'own', 1]]],
  },
  'event-sourcing': {
    deck: 'system-design',
    claims: [
      ['one row', (_, S) => S(1).adds === 0], ['a list', (_, S) => S(3).adds === 100 && S(3).busy < .1], ['ten thousand', (_, S) => S(4).stuck], ['a snapshot', (_, S) => S(5).adds < 100 && S(5).busy < .05]],
    async exact(solve, want, near) { const M = await solve({ rps: 100, log: 1, len: 1000 }); want(near(M.busy, 100 * (2 + 20) / 8000, .001), `busy ${M.busy}`); want(near(M.avg, 42 + 22, .06), `takes ${M.avg}`); const S = await solve({ rps: 100, log: 1, len: 10000, snap: 1000 }); want(near(S.avg, 44 + 2 + 499.5 * .02, .03), `with snapshots ${S.avg}`); },
    goals: [[['seg', 'snap', 1000]], [['seg', 'snap', 100], ['rps', 920]], [['seg', 'len', 100], ['seg', 'snap', 0]]],
  },
  'multi-tenancy': {
    deck: 'system-design',
    claims: [
      ['almost nothing to do', (_, S) => S(1).busy < .05 && S(1).n === 50], ['less than a tenth', (_, S) => S(2).price < S(1).price / 10], ['a leak', (_, S) => S(3).leak > 0], ['guarded', (_, S) => S(4).leak === 0], ['a loud one', (_, S) => S(5).stuck], ['a limit', (_, S) => !S(6).stuck && S(6).no > .8], ['apart', (_, S) => S(8).no === 0 && !S(8).stuck && S(8).price < 2000]],
    async exact(solve, want, near) { const M = await solve({ rps: 200, way: 'pool' }); /* two workers a server, each server by itself: 20 ms and the wait, 20·ρ²/(1−ρ²) */ want(near(M.avg, 40 + 20 / (1 - .25), .04), `takes ${M.avg}`); const L = await solve({ rps: 200, way: 'pool', big: 600, lim: 1 }); want(near(L.no, 550 / 600, .001) && near(L.busy, 250 / 400, .001), `refused ${L.no}, busy ${L.busy}`); },
    goals: [[['seg', 'lim', 1]], [['seg', 'way', 'apart']], [['seg', 'filt', 'db']]],
  },
  containers: {
    deck: 'system-design',
    claims: [
      ['six machines, idle', (_, S) => S(1).n === 6 && S(1).busy < .25], ['one in ten fails', (_, S) => S(2).bad > .09 && S(2).n === 2], ['a box each', (_, S) => S(3).bad === 0], ['neighbours crash', (_, S) => S(5).bad > .05], ['only the greedy one', (_, S) => Math.abs(S(6).bad - .02) < 1e-9], ['asked too much', (_, S) => S(7).n >= 5 && S(7).busy < .25], ['two again', (_, S) => S(8).n === 2]],
    async exact(solve, want, near) { const M = await solve({ rps: 200 }); /* 80 a second of 30 ms, 40 of 50, 40 of 20, 20 of 100, 16 of 20, 4 of 200, on 48 cores */ want(near(M.busy, (2.4 + 2 + .8 + 2 + .32 + .8) / 48, .001), `busy ${M.busy}`); want(near(M.avg, 40 + 41.6, .05), `takes ${M.avg}`); },
    goals: [[['seg', 'how', 'box']], [['seg', 'lim', 1]], [['seg', 'wide', 0]]],
  },
  kubernetes: {
    deck: 'system-design',
    claims: [
      ['four run', (_, S) => S(1).runs === 4], ['one in four fails', (_, S) => Math.abs(S(2).bad - .25) < 1e-9 && S(2).runs === 3], ['around it', (_, S) => S(3).bad === 0 && S(3).busy > S(1).busy], ['four again', (_, S) => S(4).runs === 4], ['broken everywhere', (_, S) => S(6).bad === 1], ['stopped', (_, S) => S(7).bad === 0], ['no room', (_, S) => S(8).stuck && S(8).wait === 2], ['room to heal', (_, S) => S(9).runs === 6 && !S(9).stuck]],
    async exact(solve, want, near) { const M = await solve({ rps: 240, dead: 1, when: 0 }); want(near(M.busy, 240 * .75 / 300, .001), `busy ${M.busy}`); want(near(M.out / 240, .75, .04), `answered ${M.out}`); },
    goals: [[['seg', 'when', 1]], [['seg', 'when', 2], ['more', 'm']], [['seg', 'dead', 0], ['seg', 'ver', 1], ['seg', 'probe', 1]]],
  },
  serverless: {
    deck: 'system-design',
    claims: [
      ['cents', (_, S) => S(1).price < .1], ['more than half cold', (_, S) => S(2).cold > .5], ['one ready', (_, S) => S(4).cold === 0 && S(4).price < 10], ['a crowd', (_, S) => S(5).copies === 90 && S(5).bad === 0], ['no connection left', (_, S) => S(6).bad > .5], ['shared', (_, S) => S(7).bad === 0], ['dear', (_, S) => S(8).price > 1000], ['servers', (_, S) => S(9).price < S(8).price / 3]],
    async exact(solve, want, near) { const M = await solve({ rps: 1 / 600 }); want(near(M.cold, Math.exp(-.5), .05), `cold ${M.cold}`); const P = await solve({ rps: 20 }); /* 51.84 million calls of 0.1 s with half a GB */ want(near(P.price, 51.84 * (.2 + .05 * 16.6667), .001), `a month ${P.price}`); },
    goals: [[['seg', 'pool', 1]], [['seg', 'slim', 1]], [['seg', 'spike', 0], ['seg', 'how', 'srv']]],
  },
  deployments: {
    deck: 'system-design',
    claims: [
      ['closed', (_, S) => S(1).bad === 1], ['nobody notices', (_, S) => S(2).bad === 0 && S(2).fresh === .4], ['everyone', (_, S) => S(3).fresh === 1 && S(3).bad > .2], ['twenty servers', (_, S) => S(4).n === 20], ['one in twenty', (_, S) => S(5).hurt < S(4).hurt / 15], ['by itself', (_, S) => S(6).hurt < S(5).hurt / 8], ['95 in 100', (_, S) => Math.abs(S(7).bad - .95) < 1e-9], ['both fit', (_, S) => S(8).bad === 0], ['switched off', (_, S) => S(9).bad === 0]],
    async exact(solve, want, near) { const M = await solve({ rps: 300, how: 'roll', bug: 1, at: 1 }); /* five minutes in, five at full, five out: ten minutes' worth */ want(near(M.hurt, 300 * .3 * 600, .001), `errors ${M.hurt}`); want(near(1 - M.out / 300, .3, .06), `failing ${1 - M.out / 300}`); const C = await solve({ rps: 300, how: 'can', bug: 1, at: 1, auto: 1 }); want(near(C.hurt, 300 * .05 * .3 * 65, .001), `errors ${C.hurt}`); },
    goals: [[['seg', 'how', 'can']], [['seg', 'auto', 1]], [['seg', 'db', 'both']]],
  },
  'regions-zones': {
    deck: 'system-design',
    claims: [
      ['works', (_, S) => S(1).bad === 0], ['all gone', (_, S) => S(2).bad === 1], ['two zones', (_, S) => S(3).busy < .8], ['the rest cannot', (_, S) => S(4).stuck], ['each alone', (_, S) => S(5).busy < .8 && S(5).servers === 8], ['six do it', (_, S) => S(6).busy === S(5).busy && S(6).servers === 6], ['paid for crossing', (_, S) => S(8).price > 4 * S(9).price], ['nothing crosses', (_, S) => S(9).gb === 0 && S(9).p50 < S(8).p50]],
    async exact(solve, want, near) { const M = await solve({ rps: 100, z: 3, n: 4, copy: 1, chat: 1 }); /* 40 there and back, 40 of work, ten questions of 5 ms and their way */ want(near(M.avg, 40 + 40 + 10 * (5 + 2 / 3 * 1.5 + 1 / 3 * .5), .03), `takes ${M.avg}`); want(near(M.gb, 100 * 10 * 20 * 2 / 3 * 2.592, .001), `moved ${M.gb}`); },
    goals: [[['seg', 'copy', 1]], [['more', 'n'], ['more', 'n']], [['seg', 'z', 3], ['less', 'n'], ['less', 'n']]],
  },
  'multi-region': {
    deck: 'system-design',
    claims: [
      ['the sea', (_, S) => S(1).er > 3 * S(1).ar], ['read next door', (_, S) => S(2).er < 70], ['writes cross', (_, S) => S(3).ew > 2.5 * S(3).aw], ['quick', (_, S) => S(4).ew < 70], ['but lost', (_, S) => S(5).day > 1000], ['a home', (_, S) => S(6).ew < 70 && S(6).day === 0], ['Europe carries on', (_, S) => S(7).bad === 0 && S(7).ar > 150]],
    async exact(solve, want, near) { const M = await solve({ rps: 100 }); want(near(M.er, 2 * 90 + 15, .02) && near(M.ar, 2 * 20 + 15, .03), `reads ${M.er}, ${M.ar}`); const T = await solve({ rps: 100, two: 1 }); want(near(T.ew, 40 + 15 + 90 + 15, .03), `a European write ${T.ew}`); },
    goals: [[['seg', 'two', 1]], [['seg', 'wr', 'home']], [['seg', 'dead', 1]]],
  },
  cost: {
    deck: 'system-design',
    claims: [
      ['data going out leads', (_, S) => S(1).B.out > .6 * S(1).price], ['smaller', (_, S) => S(3).price < S(1).price / 2], ['logs', (_, S) => S(4).price < S(3).price - 3000], ['follow', (_, S) => S(5).price < S(4).price - 500 && !S(5).stuck], ['far shelf', (_, S) => S(6).B.store < S(5).B.store / 3], ['cheaper still', (_, S) => S(7).price < S(6).price], ['too few', (_, S) => S(8).stuck], ['a fifth', (_, S) => S(9).price < S(1).price / 5]],
    async exact(solve, want, near) { const M = await solve({ rps: 100, n: 4 }); /* 40 a second on average, 103.68 million a month, 400 KB each */ want(near(M.B.out, 103.68e6 * 400 / 1e6 * .09, .001), `going out ${M.B.out}`); want(near(M.B.log, 103.68e6 * 20 / 1e6 * .5, .001), `logs ${M.B.log}`); want(near(M.busy, .25, .001), `busy ${M.busy}`); },
    goals: [[['seg', 'kb', 80]], [['seg', 'log', 1], ['seg', 'auto', 1], ['seg', 'cold', 1]], [['seg', 'plan', 1], ['seg', 'spot', 1]]],
  },
  'url-shortener': {
    deck: 'system-design',
    claims: [
      ['one server cannot take the radio, six can but the table cannot', (_, S) => S(3).stuck && S(3).at === 'app' && S(4).stuck && S(4).at === 'db' && S(4).app < .75], ['a cache makes the table bored', (_, S) => !S(5).stuck && S(5).db < .6],
      ['a fifth of the links answers nearly nine in ten', (_, S) => S(6).hit > .86 && S(6).hit < .9], ['one guess in 26 is taken, a counter never', (_, S) => Math.round(1 / S(7).taken) === 26 && S(8).tries === 1],
      ['301 saves almost a third', (_, S) => S(9).come < .71 * S(8).come], ['without the cache it stops, with a second it does not', (_, S) => S(10).stuck && S(10).at === 'db' && !S(11).stuck && S(11).ask < 2750]],
    async exact(solve, want, near) {
      /* the k most popular of n links get H(k)/H(n) of the clicks when the i-th is clicked 1/i as often as the first */
      const H = n => Math.log(n) + .5772157 + 1 / (2 * n), M = await solve({ rps: 21000, n: 6, cache: 1, size: .05 });
      want(near(M.hit, H(10000) / H(200000), .001) && near(M.ask, 21000 * (1 - M.hit), .001), `found ${M.hit.toFixed(4)}, exact ${(H(10000) / H(200000)).toFixed(4)}`);
    },
    goals: [[['rps', 20100], ['more', 'n'], ['more', 'n'], ['more', 'n'], ['more', 'n'], ['more', 'n'], ['more', 'n'], ['seg', 'cache', 1]], [['more', 'cn'], ['kill', 'cn']], [['seg', 'code', 'count']]],
  },
  'rate-limiter': {
    deck: 'system-design',
    claims: [
      ['the script drowns the API, a bucket saves it', (_, S) => S(2).stuck && !S(3).stuck && S(3).pass < 105], ['ten gateways give it ten times the limit', (_, S) => S(4).pass > 990 && S(4).pass < 1010],
      ['reading then writing lets far too much through, one move does not', (_, S) => S(5).pass > 2000 && !S(5).stuck && S(7).pass < 105], ['a million is too much for one store', (_, S) => S(8).stuck && S(8).at === 'st'],
      ['sixteen shards are fine but for the one of the script', (_, S) => S(9).stuck && S(9).hot >= 1 && S(9).cold < .7 && !S(10).stuck], ['without counters the API still carries everybody', (_, S) => !S(11).stuck && S(11).good === 1000000 && S(11).pass === 40000]],
    async exact(solve, want, near) {
      /* a bucket gives what it fills up by, times the number of buckets */
      for (const n of [3, 7]) { const M = await solve({ bot: 1, way: 'own', n }); want(near(M.pass, n * 100, .01), `${n} gateways let ${M.pass} through, exact ${n * 100}`); }
    },
    goals: [[['seg', 'way', 'atom'], ['more', 'k'], ['more', 'k'], ['more', 'k'], ['more', 'k'], ['more', 'k'], ['more', 'k']], [['rps', 900000], ['more', 'k'], ['more', 'k'], ['more', 'k'], ['more', 'k'], ['more', 'k'], ['seg', 'pre', 1]], [['seg', 'dead', 1]]],
  },
  'distributed-cache': {
    deck: 'system-design',
    claims: [
      ['one server is too small when it gets busy', (_, S) => !S(1).stuck && S(2).stuck && S(2).hit > .6 && S(2).hit < .67], ['four hold half of everything and the database rests', (_, S) => S(3).kept === .5 && S(3).db < .5],
      ['dividing moves four in five, a ring about a fifth', (_, S) => S(4).stuck && Math.abs(S(4).moved - .8) < .01 && S(5).moved < .24 && !S(5).stuck], ['a lost server drowns the database, a copy does not', (_, S) => S(6).stuck && !S(7).stuck && S(7).hit > .89],
      ['one key is too much for one server until it is kept close', (_, S) => S(9).stuck && S(9).at === 'n' && !S(10).stuck], ['the whole design has room', (_, S) => S(11).busy < .7]],
    async exact(solve, want, near) {
      /* from n - 1 to n servers by the rest of a division, a key stays when both rests agree: 1 in n */
      for (const n of [4, 7]) { const M = await solve({ n, grew: 1, place: 'mod' }); want(near(M.moved, 1 - 1 / n, .01), `${M.moved} moved to ${n}, exact ${1 - 1 / n}`); }
    },
    goals: [[['seg', 'place', 'ring'], ['more', 'n'], ['more', 'n'], ['more', 'n'], ['seg', 'grew', 1]], [['seg', 'grew', 0], ['seg', 'dead', 1], ['seg', 'rep', 1]], [['rps', 300000], ['seg', 'hot', 1], ['seg', 'near', 1]]],
  },
  'id-generator': {
    deck: 'system-design',
    claims: [
      ['one row cannot count that fast', (_, S) => !S(1).stuck && S(2).stuck], ['chance is twice as long', (_, S) => S(3).bits === 128 && S(4).bits === 64], ['two servers with one number make nearly a quarter double', (_, S) => S(5).twice > .22 && S(5).twice < .25 && S(4).twice === 0 && S(6).twice === 0],
      ['a clock that goes back makes doubles, the guard none', (_, S) => S(7).twice > .05 && S(8).twice === 0 && !S(8).stuck], ['four in a zone are too few, six are enough', (_, S) => S(9).stuck && !S(10).stuck], ['ten at a time is a tenth of the calls', (_, S) => S(11).calls === S(10).calls / 10]],
    async exact(solve, want, near) {
      /* two of n servers with the same number: in every full millisecond the one that made fewer made only doubles, close to 1/n of all */
      const M = await solve({ rps: 200000, how: 'time', n: 8, reg: 0 }); want(near(M.twice, 1 / 8, .05), `doubles ${M.twice}, exact about ${1 / 8}`);
    },
    goals: [[['seg', 'reg', 1]], [['seg', 'clock', 1], ['more', 'n'], ['seg', 'guard', 1]], [['seg', 'z', 2], ['seg', 'dead', 1], ['more', 'n'], ['more', 'n']]],
  },
  'leaderboard': {
    deck: 'system-design',
    claims: [
      ['counting takes a millisecond, then half a second', (_, S) => S(1).rank === 1 && S(2).rank === 500 && S(2).stuck], ['every five minutes is fast and old', (_, S) => !S(3).stuck && S(3).old === 150], ['about fifty steps instead of five million rows', (_, S) => S(4).steps > 35 && S(4).steps < 60 && S(4).old === 0],
      ['without a copy nobody has a rank for minutes', (_, S) => S(5).bad === 1 && S(5).back > 120 && S(6).bad === 0], ['four copies carry the final, one does not', (_, S) => S(7).stuck && !S(8).stuck], ['scores are too many for every copy, four ranges carry them', (_, S) => S(9).stuck && S(9).main > 1 && !S(10).stuck]],
    async exact(solve, want, near) {
      /* the time to count half of n rows at ten million a second, and the work that makes for eight workers */
      const M = await solve({ n: 1e6, rps: 100 }); want(near(M.rank, 50, .001) && near(M.db, 100 * .05 / 8, .001), `a rank takes ${M.rank} ms, busy ${M.db}`);
    },
    goals: [[['seg', 'how', 'set']], [['more', 'rep'], ['seg', 'log', 1], ['seg', 'dead', 1]], [['seg', 'dead', 0], ['seg', 'w', 120000], ['more', 'split'], ['more', 'split']]],
  },
  'top-k': {
    deck: 'system-design',
    claims: [
      ['the table counts a small site only', (_, S) => !S(1).stuck && S(2).stuck], ['twenty have 40,000 each, one far more', (_, S) => Math.round(S(3).sent / 20) === 40000 && S(3).big > 50000], ['counting first helps the busiest most', (_, S) => S(5).busy < .6 && S(5).big / S(4).big < S(5).sent / S(4).sent],
      ['the ten best take most of a minute, then no time', (_, S) => S(6).find > 40000 && S(7).find < 1], ['the sketch is a little too high and the ten best are right', (_, S) => S(9).err > 0 && S(9).err < .1 && S(9).right === 10], ['views are lost, then none', (_, S) => S(10).lost > 1000 && S(11).lost === 0]],
    async exact(solve, want, near) {
      /* with one counter: the messages are the number of different videos each of 100 servers sees in a second, 1 - e^(-rate/100) for each */
      const M = await solve({ rps: 100000, how: 'mem', n: 1, pre: 1 }); let h = 0, s = 0; for (let i = 1; i <= 100000; i++) h += 1 / Math.pow(i, .9); for (let i = 1; i <= 100000; i++) s += 100 * (1 - Math.exp(-100000 / Math.pow(i, .9) / h / 100));
      want(near(M.sent, s, .001), `messages ${M.sent}, exact ${s}`);
    },
    goals: [[['seg', 'pre', 1], ...Array(12).fill(['more', 'n'])], [['seg', 'heap', 1]], [['seg', 'dead', 1], ['seg', 'log', 1]]],
  },
  'news-feed': {
    deck: 'system-design',
    claims: [
      ['collecting for every reader is too much', (_, S) => !S(1).stuck && S(2).stuck && S(2).looks === 12e6], ['working when posted is a tenth', (_, S) => S(3).puts === S(2).looks / 10 && !S(3).stuck], ['a star makes the others wait nearly half a minute, then not', (_, S) => S(4).late > 20 && S(4).late < 32 && S(5).late < 1],
      ['leaving sleepers out halves work and memory', (_, S) => S(7).puts === S(6).puts / 2 && S(7).mem === S(6).mem / 2], ['one post is too much for one server, ten copies carry it', (_, S) => S(8).stuck && S(8).at === 'mem' && !S(9).stuck], ['a lost server is only extra work', (_, S) => !S(10).stuck && S(10).db > .1 && S(10).bad === 0]],
    async exact(solve, want, near) {
      /* the star's post passes at the speed the workers have left */
      const M = await solve({ rps: 1000, post: 3000, how: 'push', wk: 25, star: 1 }); want(near(M.late, 30e6 / (25 * 60000 - 3000 * 200), .001), `late by ${M.late}`);
    },
    goals: [[['seg', 'how', 'push']], [['seg', 'star', 1], ['seg', 'how', 'mix']], [['seg', 'skip', 1], ['seg', 'wk', 25]]],
  },
  'photo-sharing': {
    deck: 'system-design',
    claims: [
      ['four servers can carry a third of it', (_, S) => S(2).stuck && Math.round(S(2).busy) === 3], ['straight to storage frees them', (_, S) => S(3).mine === 0 && !S(3).stuck], ['the right size cuts the wait to a quarter', (_, S) => S(4).p50 > 1400 && S(5).p50 < 400],
      ['copies close by answer most', (_, S) => S(7).hit > .5 && S(7).p50 < 130 && S(8).hit > .7], ['nobody can post, then everybody', (_, S) => S(9).fail === 1 && S(10).fail === 0], ['old photos apart cost a quarter', (_, S) => S(11).store < .3 * S(10).store]],
    async exact(solve, want, near) {
      /* the bytes on the line and the way there and back, plus the server's own time: nothing else */
      const M = await solve({ rps: 200, where: 'blob', own: 0, size: 'screen' }); want(near(M.p50, 2 * 140 + 15 + 200e3 * 8 / 20e6 * 1000, .001), `half see it after ${M.p50}`);
    },
    goals: [[['seg', 'own', 0]], [['seg', 'size', 'screen'], ['seg', 'cdn', 1]], [['seg', 'dbdown', 1], ['seg', 'wait', 1]]],
  },
'video-streaming': {deck:'system-design', claims:[['twenty minutes',(_,S)=>S(1).ready===1200],['four hours',(_,S)=>S(2).ready===14400],['1,440',(_,S)=>S(3).jobs===1440],['about three minutes',(_,S)=>Math.round(S(3).ready/60)===3],['a third',()=>1.6/5<.34],['a few terabits',(_,S)=>S(8).all>2000&&S(8).all<9000],['four hundred gigabits',(_,S)=>S(8).out===400]], async exact(solve,want,near){const a=await solve({min:60});near(a.ready,4*3600,.001);const b=await solve({min:60,split:1,wk:100});near(b.ready,Math.ceil(1440/100)*11.5+4,.001);const c=await solve({play:'adapt',rps:1e6,cdn:1});near(c.ours,c.all*.03,.001);},goals:[[['seg','split',1],['seg','wk',100]],[['seg','play','adapt']],[['seg','cdn',1],['rps',1200000]]]},
'chat': {deck:'system-design', claims:[['longer than two and a half seconds',(_,S)=>S(1).p50>2500&&S(1).p50<2700],['a tenth of a second',(_,S)=>S(2).p50<100],['7 of 8 messages',(_,S)=>S(3).bad===7/8],['800,000 notes, too much for the servers',(_,S)=>S(4).stuck&&S(4).srv>1&&S(5).srv<.6],['two in a hundred are lost, then none, and none twice',(_,S)=>Math.round(S(6).lost*100)===2&&S(7).lost<1e-4&&S(7).twice===0],['198 copies',(_,S)=>S(8).out/20000===198&&S(8).stuck],['125,000 lines and 35,000 a second',(_,S)=>S(9).held===125000&&Math.round(S(9).back/S(9).storm)===35000&&S(9).stuck],['a few thousand a second',(_,S)=>S(10).back>2000&&S(10).back<6000&&!S(10).stuck]], async exact(solve,want,near){const a=await solve({on:2e6,srv:10,line:'open',via:'sub',rps:5000});near(a.held,2e5,.001);near(a.moves,(5000+10000)/10,.001);const b=await solve({on:50000});near(b.asks,10000,.001);},goals:[[['seg','line','open'],['seg','via','sub']],[['seg','again',1],['seg','same',1]],[['seg','crash',1],['seg','spread',1]]]},
'notifications': {deck:'system-design', claims:[['ten seconds each take every place',(_,S)=>S(2).stuck&&S(2).call===2],['under fifty milliseconds',(_,S)=>S(3).p50<50],['28,000 a second and about 2,600 out',(_,S)=>Math.round(S(4).can/100)===26&&S(4).pours>170&&S(4).pours<190],['half an hour later',(_,S)=>S(4).late/60>28&&S(4).late/60<34],['phone messages are quick again, codes by mail are not',(_,S)=>S(5).pushLate===0&&S(5).late>600],['the code leaves at once',(_,S)=>S(6).late===0],['720,000 mails wait',(_,S)=>S(7).line===720000&&S(7).storm<1],['never twice',(_,S)=>S(8).twice===0&&S(8).lost<1e-4],['three in ten are not sent',(_,S)=>Math.abs(S(9).own-S(8).own*.7)<1]], async exact(solve,want,near){const a=await solve({how:'one',burst:1,rps:1000,mail:5,push:5});near(a.can,3200,.001);near(a.line,(29000-3200)*5e6/28000,.001);const t=await solve({how:'rank',again:'wait'});near(t.twice,.01,.3);},goals:[[['seg','how','rank']],[['seg','again','wait'],['seg','key',1]],[['seg','down',1]]]},
'email-delivery': {deck:'system-design', claims:[['the rest is sent back, and it slows to a fifth',(_,S)=>S(2).no>.3&&S(2).each[0].v===100],['about a quarter of an hour',(_,S)=>S(3).time===1000&&S(3).no===0],['14 hours',(_,S)=>Math.round(S(4).time/3600)===14],['after a week at full speed',(_,S)=>S(5).trust===1],['almost three hours',(_,S)=>S(6).time===10000&&Math.abs(S(6).trust-.1)<1e-9],['the pace comes back',(_,S)=>S(7).time===1000],['a receipt waits minutes, then not',(_,S)=>S(7).late>120&&S(8).late<5],['nothing lost, a few twice',(_,S)=>S(9).lost===0&&S(9).twice>0]], async exact(solve,want,near){const a=await solve({rps:2e6,pace:'each'});near(a.time,2e6*.5/500,.001);const b=await solve({rps:1e6,pace:'each',day:4});near(b.time,1e6*.5/(500*.16),.001);const c=await solve({rps:1e6,die:1,safe:0});want(c.lost===100,'a mail picked up too early is lost');},goals:[[['seg','pace','each']],[['rps',1000000],['seg','list',1],['seg','day',30]],[['seg','own',1]]]},
'webhooks': {deck:'system-design', claims:[['90,000 orders',(_,S)=>S(2).pile===90000],['nothing is lost once it is written down and called again',(_,S)=>S(2).lost>.05&&S(3).lost===0],['12,500 lines of 10,000',(_,S)=>S(4).theirs*10===12500&&S(4).stuck],['quick again',(_,S)=>!S(6).stuck&&S(6).p50<150],['4.5 million',(_,S)=>S(7).pile===4500000],['35,000 a second fit',(_,S)=>!S(10).stuck&&S(10).use<.6]], async exact(solve,want,near){const a=await solve({rps:20000,slow:1});near(a.need,19000*.12+1000*10,.001);const b=await solve({rps:20000,slow:1,cap:1});near(b.need,19000*.12+200,.001);near(b.p50,40+80*Math.LN2,.05);},goals:[[['seg','cap',1]],[['seg','again','now'],['seg','down',1]],[['seg','again','wait'],['seg','key',1]]]},
'file-sync': {deck:'system-design', claims:[['almost seven minutes',(_,S)=>S(1).up===400],['900 MB for nothing',(_,S)=>S(2).again===900],['250 pieces',(_,S)=>S(3).n===250&&S(3).again<4],['a gigabyte for a sentence, then two seconds',(_,S)=>S(4).sent===1000&&S(5).up<2.5],['2,400 files, more than the line carries',(_,S)=>S(6).saves===2400&&S(6).line>1&&S(7).line===0],['a million questions, 300,000 answers',(_,S)=>S(8).asks===1e6&&Math.round(S(8).asks/S(8).use)===300000],['fewer servers do it',(_,S)=>!S(9).stuck]], async exact(solve,want,near){const a=await solve({cut:4,brk:1});near(a.up,(1000+2)/2.5+5,.001);const b=await solve({rps:1.8e6,ask:'open',srv:10});near(b.asks,10000+2160*2,.001);},goals:[[['seg','cut',4],['seg','know',1]],[['seg','way','store'],['seg','ask','open'],['more','srv'],['more','srv'],['more','srv'],['more','srv'],['rps',10000000]],[['less','srv'],['less','srv'],['less','srv']]]},
'collab-editor': {deck:'system-design', claims:[['Ann\'s word is gone',(_,S)=>S(2).T.lost===5&&!S(2).T.a.includes('black')],['they see different texts',(_,S)=>S(4).T.a!==S(4).T.b],['11 becomes 17: both words in the same text',(_,S)=>S(5).T.a==='the black cat sat down'&&S(5).T.b===S(5).T.a],['two servers drift apart',(_,S)=>!S(7).T.same],['about 120,000 messages, one server sends 50,000',(_,S)=>S(8).out===600*199&&S(8).stuck&&Math.round(S(8).out/S(8).busy)===50000],['2,000 a second',(_,S)=>S(9).out===2000],['a copy brings it back quickly',(_,S)=>S(10).back<3]], async exact(solve,want,near){const a=await solve({rps:100,how:'shift',two:1});near(a.out,300*99,.001);const b=await solve({rps:100,how:'shift',two:1,pack:1});near(b.out,1000,.001);},goals:[[['seg','how','shift']],[['seg','here',1]],[['seg','pack',1],['rps',600]],[['seg','snap',1],['seg','die',1]]]},
'ride-hailing': {deck:'system-design', claims:[['40,000 messages, 20,000 writes',(_,S)=>S(2).says===40000&&S(2).stuck&&S(2).at==='write'],['memory is enough',(_,S)=>!S(3).stuck],['500,000 cars, a tenth of a second, too much',(_,S)=>S(4).read===500000&&S(4).look===100&&S(4).stuck&&S(4).at==='find'],['about 50 instead',(_,S)=>S(5).read===50&&!S(5).stuck],['five were just given away, then none',(_,S)=>S(6).twice===5&&S(7).twice===0],['more wishes than can be matched, nobody sent away',(_,S)=>S(8).match>1&&S(8).lost===0],['half of all messages',(_,S)=>S(9).says===1e6],['shorter for everybody',(_,S)=>S(10).km<S(9).km]], async exact(solve,want,near){const a=await solve({rps:2e6,store:'mem',n:4,cells:1});near(a.write,.5,.001);const b=await solve({rps:1e7,store:'mem',n:20,cells:1,rush:1});near(b.lost,1-8000/12000,.001);},goals:[[['seg','store','mem'],['seg','cells',1],['more','n']],[['seg','hold',1]],[['seg','calm',1],['more','n'],['more','n'],['more','n'],['more','n'],['more','n'],['rps',10000000]],[['seg','line',1],['seg','rush',1]]]},
'local-reviews': {deck:'system-design', claims:[['less than a millisecond',(_,S)=>S(1).look<1],['ten million rows, a second of work',(_,S)=>S(2).rows===1e7&&Math.round(S(2).look/100)===10&&S(2).stuck],['a band is 100,000 places, and too much again',(_,S)=>S(3).rows===100000&&S(3).stuck],['one square is 5,000',(_,S)=>S(4).rows===5000&&!S(4).stuck],['some of the nearest are missed, then none',(_,S)=>S(5).miss>=2&&S(6).miss===0&&S(6).rows===45000],['adding up stars is most of the work',(_,S)=>S(7).stars>S(7).rows&&S(8).look<S(7).look/2],['40,000 searches fit',(_,S)=>!S(10).stuck]], async exact(solve,want,near){const a=await solve({all:1e7,how:'cell',round:1,rps:500});near(a.look,(45000+4000)/1e4+.2,.001);near(a.use,500*a.look/8000,.001);},goals:[[['seg','how','cell']],[['seg','round',1]],[['seg','tree',1],['seg','sum',1],['seg','near',1],['rps',22000]]]},
'product-search': {deck:'system-design', claims:[['a millisecond or two',(_,S)=>S(1).look<2],['five seconds of work',(_,S)=>Math.round(S(2).look/1000)===5&&S(2).stuck],['2.5 million entries, 80 ms',(_,S)=>S(3).rows===2.5e6&&Math.round(S(3).look/10)===8],['one machine falls behind, eight do not',(_,S)=>S(4).stuck&&!S(5).stuck&&S(4).gb===150],['a slow one is met by every search',(_,S)=>S(6).p99>S(5).p99*3],['a copy ends the long waits',(_,S)=>S(7).p99<S(5).p99*1.3],['six copies carry the sale',(_,S)=>!S(8).stuck&&S(8).hit===.4],['two seconds',(_,S)=>S(9).old===2&&S(8).old>3600]], async exact(solve,want,near){const a=await solve({all:4e7,how:'words',parts:4,copies:2,rps:200});near(a.look,4e7*.05/4/1e4*.32+.6,.001);near(a.use,200*a.look/1000/16,.001);},goals:[[['seg','parts',8]],[['more','copies'],['seg','hedge',1]],[['more','copies'],['more','copies'],['more','copies'],['more','copies'],['seg','cache',1],['rps',5400]],[['seg','fresh','stream']]]},
'web-crawler': {deck:'system-design', claims:[['more than nine hundred years',(_,S)=>S(1).days/365>900],['ten thousand lines',(_,S)=>S(2).lines===10000],['thousands of questions, it can answer 300',(_,S)=>S(3).one>1000&&S(3).hurt===1],['one a second, and as busy as before',(_,S)=>S(4).one===1&&S(4).got===10000],['more than a month, then two weeks',(_,S)=>S(5).days>31&&Math.round(S(6).days)===14],['half of the lines are caught, then not',(_,S)=>S(7).fresh===S(6).fresh/2&&S(8).fresh===S(6).fresh],['copies are not kept',(_,S)=>S(9).dup===0]], async exact(solve,want,near){const a=await solve({rps:500,m:4,kind:1,dns:0});near(a.got,2000/1.5,.001);near(a.days,1e10/(2000/1.5*.4*.85)/86400,.001);},goals:[[['seg','kind',1]],[['seg','seen',1],['seg','same',1],['seg','fence',1]],[['seg','dns',1],['rps',2500]]]},
'ad-clicks': {deck:'system-design', claims:[['8,000 clicks, the table adds 5,000',(_,S)=>S(2).stuck&&S(2).cap===5000],['about 130 writes a second',(_,S)=>Math.round(S(3).writes)===133&&S(3).p50<50],['4,400 on one counter that can do 3,000',(_,S)=>S(4).top===4400&&S(4).use>1],['no counter has more than 800',(_,S)=>S(5).top===800],['five in a hundred, then two',(_,S)=>Math.round(S(6).miss*100)===5&&Math.round(S(7).miss*100)===2],['nothing is lost when a counter dies',(_,S)=>S(8).gone===0],['nothing is counted twice',(_,S)=>S(8).twice>0&&S(9).twice===0],['the night finds all',(_,S)=>S(10).miss===0]], async exact(solve,want,near){const a=await solve({how:'log',rps:10000,wait:120});near(a.miss,.05*Math.exp(-3),.15);const b=await solve({how:'log',rps:8000,die:1});near(b.gone,24000,.001);},goals:[[['seg','how','log']],[['seg','split',1]],[['seg','once',1],['seg','night',1]]]},
'metrics': {deck:'system-design', claims:[['100,000 rows, a table takes 20,000',(_,S)=>S(2).points===100000&&S(2).write===5&&S(2).stuck],['1,000 packets',(_,S)=>S(3).reqs===1000&&!S(3).stuck],['47 TB on disks for 40',(_,S)=>Math.round(S(5).year)===47&&Math.round(S(5).year/S(5).disk)===40],['a fifth of that',(_,S)=>Math.abs(S(6).year/S(5).year-.2)<.01],['ten million lines become a billion',(_,S)=>S(6).series===1e7&&S(7).series===1e9&&S(7).stuck&&!S(8).stuck],['it rings again and again, then once',(_,S)=>S(9).A.wrong>=3&&S(10).A.wrong===0&&S(10).A.rings===1],['five minutes late',(_,S)=>Math.round(S(10).A.first)===5]], async exact(solve,want,near){const a=await solve({rps:20000,pack:1,store:'series',n:2});near(a.year,20000*100/10*86400*1.5*365/1e12,.001);const b=await solve({hold:15});want(b.A.first===null,'fifteen minutes is too patient for this trouble');},goals:[[['seg','pack',1],['seg','store','series'],['seg','ban',1]],[['seg','roll',1],['more','n'],['more','n'],['more','n'],['more','n'],['rps',100000]],[['seg','hold',5]]]},
'payments': {deck:'system-design', claims:[['the shop has to guess',(_,S)=>S(2).open>.01],['about eleven in a thousand pay twice',(_,S)=>Math.round(S(3).twice*1000)===11],['a number ends that',(_,S)=>S(4).twice===0],['one in a thousand without a trace, then none',(_,S)=>S(5).blind>.0005&&S(5).blind<.002&&S(6).blind===0],['16,000 wait, 9,000 places',(_,S)=>Math.round(S(8).use*9000/1000)===16&&S(8).stuck],['all others pay as usual',(_,S)=>!S(9).stuck&&S(9).use<.2]], async exact(solve,want,near){const a=await solve({rps:3000,n:2});near(a.use,3000*.32/3000,.001);near(a.p50,360,.05);const b=await solve({again:1});near(b.twice,.011,.15);},goals:[[['seg','key',1]],[['seg','first',1]],[['seg','cut',1],['seg','slow',1]]]},
'api-metering': {deck:'system-design', claims:[['20,000 calls, the table adds 5,000',(_,S)=>S(2).stuck&&S(2).table===4],['a note lets the call go',(_,S)=>!S(3).stuck],['added up for an hour',(_,S)=>S(4).rows<30&&S(3).rows===1000],['almost $14,000 a day',(_,S)=>Math.round(S(5).money*S(5).twice/1000)===14&&S(6).twice===0],['2,857 notes on its disk',(_,S)=>S(7).lost===0],['asking each time brings the line back',(_,S)=>S(9).stuck&&S(9).over===0],['over by less than one in a hundred',(_,S)=>S(10).over>0&&S(10).over<.01&&!S(10).stuck]], async exact(solve,want,near){const a=await solve({rps:14000,g:7,how:'note',die:1});near(a.lost,4000,.001);const b=await solve({rps:20000,g:14,how:'note',stop:'near',sync:10});want(b.over>.5,'comparing every ten seconds lets far too many through');},goals:[[['seg','how','note']],[['seg','key',1]],[['seg','stop','near'],['seg','sum',1],...Array(10).fill(['more','g']),['rps',62000]]]},
'inventory-hold': {deck:'system-design', claims:[['two steps sell too many',(_,S)=> S(1).over===0 && S(2).over > 40 && S(3).over===0 && S(3).yes===500],['tens of thousands hear no at the till',(_,S)=> S(4).angry > 2e4 && S(5).angry===0],['lamps kept for ever',(_,S)=> S(6).H.left > 150 && S(7).H.left===0 && S(7).H.min > 60 && S(7).H.min < 100],['a copy takes four fifths away',(_,S)=> S(8).top/S(7).top < .21],['ten counters stand 120,000',(_,S)=> !S(9).stuck && S(9).use < .2]], async exact(solve,want,near){ const one = await solve({rps:120000, one:1, hold:10, back:1, copy:1}); want('one counter cannot say no to 120,000', one.stuck); const a = await solve({rps:15000}); near('about rps times the gap are sold too many', a.over, 75, .3); }, goals:[[['rps',15000],['seg','one',1]],[['seg','hold',10],['seg','back',1]],[['seg','copy',1],['seg','split',1],['rps',120000]]]},
'ticket-booking': {deck:'system-design', claims:[['ten o clock is too much',(_,S)=> !S(5).stuck && S(6).stuck],['the waiting room saves it',(_,S)=> !S(7).stuck && S(7).inRate < 100 && S(7).waiting > 8e5],['the copy unloads',(_,S)=> S(8).asks < S(7).asks],['old pictures make clashes',(_,S)=> S(9).K.no > .15 && S(8).K.no < .06 && S(10).K.no===0],['sold in under half an hour',(_,S)=> S(13).dur < 30]], async exact(solve,want,near){ const a = await solve({rps:15000, lock:1, hold:10, room:20000, map:2, pick:1}); near('those inside over the length of a visit', a.inRate, 20000/300, .001); near('six writes each', a.asks, 6*20000/300, .001); const b = await solve({rps:15000, lock:1, hold:10, room:100000, map:2, pick:1}); want('a hundred thousand are too many', b.stuck); }, goals:[[['rps',15000],['seg','room',20000]],[['seg','map',2],['seg','pick',1]],[]]},
'online-exam': {deck:'system-design', claims:[['nine is too much',(_,S)=> !S(1).stuck && S(2).stuck && S(2).gbit > 600],['the key is tiny',(_,S)=> !S(3).stuck && S(3).gbit < .1],['saving is work, but fits',(_,S)=> S(5).raw===0 && S(6).raw > .5 && S(6).raw < .7],['ten is too much without a line',(_,S)=> S(8).stuck && !S(9).stuck && S(9).clear < 7],['a dead server is nothing',(_,S)=> !S(10).stuck]], async exact(solve,want,near){ const a = await solve({rps:400000, when:'write', save:1}); want('every second is too often', a.stuck); const b = await solve({rps:400000, when:'hand', queue:1}); near('the line holds what cannot be written', b.line, (80000 - 64000)*5, .001); }, goals:[[['rps',400000],['seg','early',1]],[['seg','when','write'],['seg','save',10]],[['seg','when','hand'],['seg','queue',1]]]},
'fraud-check': {deck:'system-design', claims:[['one rule catches under one in four',(_,S)=> S(1).got > .15 && S(1).got < .25],['one by one is too late',(_,S)=> S(4).late > .5 && S(5).late < .01],['counting along finds the card testers',(_,S)=> S(7).got > S(6).got + .25],['weighed: as many caught, far fewer stopped',(_,S)=> S(8).got > S(7).got - .03 && S(8).stop < S(7).stop*.5],['Friday evening',(_,S)=> S(9).stuck && !S(10).stuck],['a simple rule when the facts are gone',(_,S)=> S(11).late < .01 && S(11).got > .15],['asking catches more and stops nobody',(_,S)=> S(12).got > S(10).got && S(12).stop===0]], async exact(solve,want,near){ const a = await solve({rps:20000, facts:1, batch:1, n:96}); near('3 ms each on 96 cores', a.u, 20000*.003/96, .001); const d = await solve({rps:500, facts:1, batch:1, dead:1}); want('waiting for facts that are gone is too late', d.late > .9); }, goals:[[['seg','facts',1],['seg','batch',1],['seg','fresh',1],['seg','model',1]],[['seg','n',96],['rps',20000]],[['seg','cut',3],['seg','ask',1]]]},
'feature-flags': {deck:'system-design', claims:[['asking each time is too much',(_,S)=> !S(1).stuck && S(2).stuck && !S(3).stuck],['a minute of broken pages',(_,S)=> S(4).hurt > 5e5 && S(6).hurt < 2e4],['every second is 48 Gb/s',(_,S)=> S(5).stuck && S(5).gb===48],['helpers make a restart easy',(_,S)=> S(6).again > 4 && S(7).again < .1],['one in ten sees a tenth of the damage',(_,S)=> Math.abs(S(8).hurt/S(7).hurt - .1) < .001],['the service may be gone',(_,S)=> !S(10).stuck && !S(10).blind]], async exact(solve,want,near){ const a = await solve({rps:500000, way:'poll', poll:10}); near('servers, megabytes, seconds', a.gb, 2000*3*8/1000/10, .001); near('broken: pages in half the time', a.hurt, 25000*5, .001); const d = await solve({rps:500, down:1}); want('asked each time, a dead service breaks all', d.blind===1); }, goals:[[['rps',500000],['seg','way','poll']],[['seg','way','push']],[['seg','roll',10],['seg','down',1]]]},
'audit-log': {deck:'system-design', claims:[['lines are lost, then none',(_,S)=> S(2).lost > 0 && S(3).lost===0],['one by one is too slow',(_,S)=> S(4).stuck && !S(5).stuck && S(5).use < .2],['putting old lines away saves most of it',(_,S)=> S(10).cost < S(9).cost*.05],['twelve million lines wait',(_,S)=> S(12).pile===12e6 && S(12).lost===0]], async exact(solve,want,near){ const a = await solve({rps:20000, tight:1, pack:1}); near('500 bytes, all day', a.gbDay, 20000*500*86400/1e9, .001); near('seven years', a.all, a.gbDay*365*7, .001); }, goals:[[['seg','tight',1],['seg','pack',1],['rps',20000]],[['seg','chain',1],['seg','lock',1]],[['seg','tier',1]]]},
'job-scheduler': {deck:'system-design', claims:[['one clock misses the night',(_,S)=> S(2).missed===20*3600*8 && S(3).missed===0],['two clocks take some twice',(_,S)=> S(4).dup > .02 && S(4).dup < .06 && S(5).dup===0],['twenty workers are too few',(_,S)=> S(6).stuck && !S(7).stuck],['a dead worker keeps its jobs',(_,S)=> S(8).lost > 50 && S(9).lost===0],['midnight is too much, a minute is enough',(_,S)=> S(11).late > 20 && S(12).late < 1]], async exact(solve,want,near){ const a = await solve({rps:10000, workers:600}); near('jobs a second times how long', a.need, 20000, .001); near('hands', a.use, 20000/30000, .001); }, goals:[[['seg','workers',600],['rps',10000]],[['seg','look',2],['seg','one',1],['seg','lease',30]],[['seg','hour',1],['seg','spread',60]]]},
'warehouse-tracking': {deck:'system-design', claims:[['six in a hundred are lost, then none',(_,S)=> Math.abs(S(2).lost/S(2).day - .06) < .001 && S(3).lost===0],['late scans move parcels back',(_,S)=> S(4).wrong > .02 && S(5).wrong===0],['sent twice, counted once',(_,S)=> S(6).many > 0 && S(7).many===0],['one table is too slow',(_,S)=> S(8).stuck && !S(9).stuck],['wrong clocks bring the mistake back',(_,S)=> S(11).wrong > .02 && S(12).wrong===0]], async exact(solve,want,near){ const a = await solve({rps:20000, keep:1, time:1, num:1, split:1}); near('sixteen parts of 4,000', a.use, 20000*1.02/64000, .001); near('90 days of the story', a.story, 20000*86400*150*90/1e12, .001); }, goals:[[['seg','keep',1],['seg','time',1]],[['seg','num',1],['seg','split',1],['rps',20000]],[['seg','skew',1],['seg','fix',1]]]},
'inference-router': {deck:'system-design', claims:[['one at a time is far too few',(_,S)=> S(2).stuck && Math.abs(S(2).out - 1.5) < .01 && !S(3).stuck],['taking turns makes some wait',(_,S)=> S(4).worst > 2 && S(5).worst < 1],['sorting halves the bill',(_,S)=> S(7).cost < S(6).cost*.5],['a few hear later, and the others do not wait',(_,S)=> S(8).stuck && !S(9).stuck && S(9).no > 0 && S(9).no < .08],['nothing is cut off',(_,S)=> S(10).cut > 10 && S(11).cut===0]], async exact(solve,want,near){ const a = await solve({rps:600, seats:32, n:180, way:'free'}); near('questions times seconds', a.running, 600*8, .001); near('and that over the seats', a.use, 4800/(180*32), .001); }, goals:[[['seg','seats',32],['rps',20]],[['seg','way','free']],[['seg','n',60],['seg','small',1],['rps',600]]]},
'ai-request-path': {deck:'ai-system-design', claims:[['the first word is there long before the last',(_,S)=> S(3).see > 1.5 && S(4).see < .1],['one server is too few, three are enough',(_,S)=> S(5).stuck && !S(6).stuck],['one customer fills all, until it has a budget',(_,S)=> S(7).stuck && !S(8).stuck && S(8).cut > .3],['a few hear later, and the others stay quick',(_,S)=> S(10).full > .1 && S(10).see < .1]], async exact(solve,want,near){ const a = await solve({rps:60, n:3}); near('60 questions over three servers', a.use, 60/(3*24.626), .002); }, goals:[[['seg','stream',1]],[['more','n'],['more','n'],['rps',60]],[['rps',110],['seg','greedy',1],['seg','budget',1]]]},
'tokens-cost': {deck:'ai-system-design', claims:[['fifteen pages cost ten times as much',(_,S)=> S(2).each/S(1).each > 9],['a chat reads all of it again',(_,S)=> S(3).P===2800 && S(4).P===5300],['a short note saves most',(_,S)=> S(5).P===1450 && S(5).each < S(4).each*.35],['the kept beginning saves more',(_,S)=> S(6).each < S(5).each],['long answers cost four times as much',(_,S)=> S(7).each/S(8).each > 4]], async exact(solve,want,near){ const a = await solve({rps:10, turn:20}); near('500 of rules, 19 turns of 250, and 50 new', a.P, 500 + 19*250 + 50, 1e-9); near('GPUs times 730 hours', a.month, a.n*6.88*730, .001); }, goals:[[['seg','trim',1]],[['seg','reuse',1]],[['seg','out',100],['rps',120]]]},
'streaming-tokens': {deck:'ai-system-design', claims:[['the first word waits for the last',(_,S)=> S(2).see > 2 && S(2).leave > .15],['one part that collects spoils it',(_,S)=> S(3).see > .5 && S(4).see < .1],['a silence is cut off, a sign of life is not',(_,S)=> S(6).hung===1 && S(7).hung===0],['after a break nothing is done twice',(_,S)=> S(8).waste > .01 && S(9).waste===0]], async exact(solve,want,near){ const a = await solve({rps:20, stream:1, heap:0}); near('open lines = rate times how long', a.open, 20*a.all, .001); near('16 KB in 200 byte messages', a.chunk, 82, .001); }, goals:[[['seg','stream',1],['seg','heap',0]],[['seg','tool',1],['seg','beat',1]],[['seg','keep',1]]]},
'ai-capacity': {deck:'ai-system-design', claims:[['one server is right for the average and wrong for the evening',(_,S)=> !S(2).stuck && S(3).stuck],['two are enough, three are calm',(_,S)=> S(4).n===2 && S(5).n===3 && S(5).use < S(4).use],['two million people need 41',(_,S)=> S(6).gpus===41],['papers need three times as many',(_,S)=> S(7).gpus > 3*S(6).gpus],['following the day costs less than half',(_,S)=> S(9).month < S(8).month*.5]], async exact(solve,want,near){ const a = await solve({rps:2000, peak:3, plan:'peak', room:1}); near('people times eight over a day', a.avg, 2e6*8/86400, 1e-6); near('times three', a.top, 3*2e6*8/86400, .001); }, goals:[[['seg','plan','peak']],[['seg','room',1],['rps',2000]],[['seg','follow',1]]]},
'continuous-batching': {deck:'ai-system-design', claims:[['one by one is not even one a second',(_,S)=> S(2).stuck && S(2).top < 1],['a group leaves more than half of the seats empty',(_,S)=> S(4).seats < .5 && S(4).stuck],['seat by seat does three times as much',(_,S)=> S(5).top/S(4).top > 2.8 && !S(5).stuck],['64 seats do more than 32, and 256 do not',(_,S)=> S(6).stuck && !S(7).stuck && Math.abs(S(8).top - S(7).top) < .01 && S(8).words < 30]], async exact(solve,want,near){ const a = await solve({rps:5, way:'static'}); near('250 of 600 tokens', a.seats, 250/600, .002); const b = await solve({rps:10, way:'cont', seats:64}); near('chats at once = rate times time', b.B, 10*250*b.step, .01); }, goals:[[['seg','way','cont'],['seg','seats',32],['rps',15]],[['seg','seats',64],['rps',20]],[['more','n'],['more','n'],['rps',70]]]},
'gpu-memory': {deck:'ai-system-design', claims:[['37 chats fit, and three a second are too many',(_,S)=> S(3).seats===37 && S(3).stuck],['papers take the place of seven',(_,S)=> S(4).seats===5],['ten times the room',(_,S)=> S(5).left/S(1).left > 9.5],['the large model does not fit, then fits badly, then well',(_,S)=> S(6).none && S(7).seats===7 && S(7).stuck && S(8).seats===256 && S(8).can/S(7).can > 10]], async exact(solve,want,near){ const a = await solve({rps:.5}); near('memory less a tenth less the model', a.left, 24e9*.9 - 8.03e9*2, .001); near('and a chat', a.one, 131072*1125, .001); }, goals:[[['seg','gpu','h100']],[['seg','model','70b'],['seg','tp',4]],[['seg','read',8000],['seg','tp',8]]]},
'kv-paging': {deck:'ai-system-design', claims:[['most of a whole book is empty',(_,S)=> S(3).stuck && S(3).seats===10 && S(3).filled < .3],['pages make room for 37',(_,S)=> S(4).seats===37 && !S(4).stuck],['one shared start, 66 chats',(_,S)=> S(6).stuck && S(7).seats===66 && !S(7).stuck],['forty starts on each fill it, twenty do not',(_,S)=> S(8).stuck && !S(9).stuck && S(9).starts===S(8).starts/2],['four times as much',(_,S)=> S(11).top/S(1).top/2 > 4]], async exact(solve,want,near){ const a = await solve({rps:.4}); near('a book of 4,096 tokens', a.one, 4096*131072, .001); }, goals:[[['seg','page',1]],[['seg','share',1],['more','n'],['seg','send','same']],[['more','n'],['more','n'],['rps',8]]]},
quantization: {deck:'ai-system-design', claims:[['half the bits, half the GPUs, and again',(_,S)=> S(1).gpus===4 && S(3).gpus===2 && S(4).gpus===1],['4 bits harm sums, 8 bits do not',(_,S)=> S(5).sums > .08 && S(5).chat < .03 && S(6).sums < .01],['no gain on the large GPU',(_,S)=> S(7).seats===256],['the bill is half',(_,S)=> Math.abs(S(10).month/S(1).month - .5) < .01]], async exact(solve,want,near){ const a = await solve({rps:20, what:'mid', bits:8}), b = await solve({rps:20, what:'mid', bits:16}); near('the same price with 8 bits', a.each, b.each, 1e-9); }, goals:[[['seg','bits',4]],[['seg','bits',8]],[['seg','what','small'],['rps',10]]]},
'model-parallelism': {deck:'ai-system-design', claims:[['one is too small, two have no room',(_,S)=> S(1).none && S(2).seats===7],['four do ten times as much',(_,S)=> S(3).top/S(2).top > 10],['eight over the network do less than four',(_,S)=> S(5).top < S(4).top && S(5).talk > S(5).work],['with one group a server waits',(_,S)=> S(7).idle > 0 && S(8).idle===0 && S(8).top/S(7).top > 1.9],['two copies do at least as much',(_,S)=> S(9).top >= S(8).top]], async exact(solve,want,near){ const a = await solve({rps:2, g:4}); near('256 chats in 250 steps', a.top, 256/(250*a.turn), .001); near('160 exchanges', a.talk, 160*(5e-6 + 256*5*8192*2/900e9), .001); }, goals:[[['seg','g',4]],[['seg','g',8],['seg','way','stage'],['seg','split',2]],[['seg','g',4],['more','n'],['more','n'],['rps',30]]]},
'gpu-autoscaling': {deck:'ai-system-design', claims:[['twelve are enough on a quiet day',(_,S)=> !S(1).stuck && S(1).gone < 1],['help comes too late',(_,S)=> S(4).stuck && S(4).soon > 0],['counting people is better than asking how busy',(_,S)=> S(7).gone < S(6).gone*.5],['asleep is better, planned is best',(_,S)=> S(8).gone < S(7).gone*.3 && S(9).gone < 1],['cheaper than keeping all of them',(_,S)=> S(12).cost < 323]], async exact(solve,want,near){ const a = await solve({rps:200, n:12}); near('twelve GPUs for an hour', a.cost, 12*6.88, .001); near('200 over twelve', a.use, 200/(12*24.626), .002); }, goals:[[['seg','by','line']],[['seg','pool',40]],[['seg','pool',0],['seg','plan',1]]]},
'admission-control': {deck:'ai-system-design', claims:[['everyone waits half a minute',(_,S)=> S(2).stuck && Math.abs(S(2).wait - 31) < 1],['a door that does not look sends paying ones away',(_,S)=> !S(3).stuck && S(3).pay > .4 && S(5).pay < .001],['guessing long answers halves the budget',(_,S)=> Math.abs(S(7).got.free - 37.5) < .1 && Math.abs(S(8).got.free - 60) < .1],['jobs are done by morning',(_,S)=> S(9).hours > 0 && S(9).hours < 8 && S(9).got.free > 90]], async exact(solve,want,near){ const a = await solve({rps:300}); near('the line after a minute', a.wait, 60*(300 - a.top)/a.top, .001); near('eight servers', a.top, 197, .003); }, goals:[[['seg','door',1]],[['seg','first',1]],[['seg','later',1],['seg','budget',125000],['seg','back',1]]]},
'model-routing': {deck:'ai-system-design', claims:[['one in five is wrong with the small one',(_,S)=> S(3).wrong===.2 && S(3).month < S(1).month/5],['sorting halves the bill',(_,S)=> S(4).month <= S(1).month*.505 && S(4).wrong < .011],['small first makes the hard ones wait',(_,S)=> S(7).hardWait > 1.5 && S(4).hardWait < .2],['in doubt the large one: hardly any mistakes',(_,S)=> S(8).wrong < .003 && S(8).each > S(4).each],['more hard ones cost more',(_,S)=> S(9).gpus > S(8).gpus]], async exact(solve,want,near){ const a = await solve({rps:40, way:'route'}); near('hard ones found and easy ones not', a.b, .2*.95 + .8*.05, 1e-9); near('hard ones missed', a.wrong, .01, 1e-9); }, goals:[[['seg','way','route']],[['seg','lean','safe']],[['seg','hard',.4]]]},
'ai-fallbacks': {deck:'ai-system-design', claims:[['more tries only mean more waiting',(_,S)=> S(3).hold===120 && S(3).load===4 && S(3).gone===1],['two seconds and a helper',(_,S)=> S(5).gone===0 && S(5).see > 4 && S(5).see < 5],['with a switch hardly anyone waits',(_,S)=> S(7).see < .5 && S(7).load < .1],['in the same house nobody helps',(_,S)=> S(8).gone===1 && S(9).gone===0]], async exact(solve,want,near){ const a = await solve({rps:80, sick:1, wait:2, tries:2, help:'other'}); near('two times two seconds, and the helper', a.see, 4.3, 1e-9); near('80 a second at $0.002 for an hour', a.extra, 576, 1e-9); }, goals:[[['seg','wait',2],['seg','tries',2],['seg','help','other']],[['seg','sw',1]],[['seg','sick',0]]]},
'lora-adapters': {deck:'ai-system-design', claims:[['a hundred GPUs, two percent busy',(_,S)=> S(2).n===100 && S(2).use < .03],['four do the same',(_,S)=> S(4).n===4],['a thousand thick sheets do not fit',(_,S)=> S(6).none===true && !S(7).none && S(7).n===4],['Ben waits for Ann, until each has a share',(_,S)=> S(8).quiet > 5 && S(9).quiet < .2]], async exact(solve,want,near){ const a = await solve({rps:50, cust:100, way:'share'}); near('a sheet of rank 16', a.one, 32*16*(2*8192 + 2*5120)*2, 1e-9); near('and all of them', a.sheets, 100*a.one, 1e-9); }, goals:[[['seg','way','share']],[['seg','cust',1000],['seg','rank',64],['seg','keep','used']],[['seg','loud',1],['seg','fair',1]]]},
'rag-path': {deck:'ai-system-design', claims:[['the model knows nothing of your pages',(_,S)=> S(1).got===0 && S(2).got > 0],['the right page is missing three times in ten',(_,S)=> Math.abs(S(4).got - .7) < .001],['twenty pages cost over three times as much',(_,S)=> S(5).each > 3*S(4).each],['the first token takes nearly three times as long',(_,S)=> S(5).first > 2.5*S(4).first],['a close look finds more, for well under half',(_,S)=> S(6).got > S(5).got && S(6).each < .4*S(5).each],['it can leak until it asks who asks',(_,S)=> S(7).leak===1 && S(8).leak===0],['the close look takes the longest',(_,S)=> S(10).rank > S(10).first/2],['a first token in under a third of a second',(_,S)=> S(11).first < 1/3]], async exact(solve,want,near){ const a = await solve({rps:.25, find:1, k:5, rr:1}); want('the prompt', a.prompt, 300 + 30 + 5*400); near('to look closely at 50 pages', .005 + 50*430/137500, .1614, .01); near('and that is in it', a.rank, .005 + 50*430/137500, .03); }, goals:[[['seg','k',20]],[['seg','k',5],['seg','rr',1]],[['rps',30],['more','rs'],['more','rs'],['more','rs'],['more','rs'],['more','rs'],['more','rs'],['more','n'],['more','n']]]},
'chunking-embeddings': {deck:'ai-system-design', claims:[['a tenth of the document',(_,S)=> S(1).focus > .09 && S(1).focus < .12],['five pieces, and the answer cut in two',(_,S)=> S(3).cut===5 && !S(4).whole],['whole again when a quarter is said twice',(_,S)=> S(5).whole],['an eighth of a large piece',(_,S)=> S(6).focus > .11 && S(6).focus < .135],['two million pieces in half an hour',(_,S)=> S(8).chunks===2e6 && S(8).hours < .5 && S(8).usd < 1.5],['two encoders find nothing',(_,S)=> S(10).focus===0 && S(11).focus > .2]], async exact(solve,want,near){ const a = await solve({rps:.4, size:400, ov:.25, n:1}); want('pieces of a document', a.per, 10); near('hours for the library', a.hours, 2e5*10*400/137500/3600, .01); }, goals:[[['seg','ov',.25]],[['rps',100],['more','n'],['more','n'],['more','n']],[['seg','model','small']]]},
'vector-stores': {deck:'ai-system-design', claims:[['a second for a million',(_,S)=> S(1).took > 1000 && S(1).took < 1300],['twelve a second are too many',(_,S)=> S(2).stuck && S(2).out > 6.9 && S(2).out < 7.9],['a thousand times less work',(_,S)=> S(1).V.comps/S(3).V.comps > 900],['96 in a hundred',(_,S)=> Math.abs(S(4).found - .96) < .003],['more in mind, a quarter of the questions',(_,S)=> S(5).found > .98 && Math.abs(S(4).cap/S(5).cap - 4) < .01],['seven machines, then three',(_,S)=> S(6).machines===7 && S(8).machines===3],['three copies carry 20,000, also when one machine is gone',(_,S)=> !S(9).stuck && S(10).miss===0 && S(10).use < .7]], async exact(solve,want,near){ const a = await solve({rps:1000, m:100, how:'walk'}); near('bytes of all', a.V.bytes, 1e8*(768*4 + 32*4 + 100), 1e-9); const b = await solve({rps:100, m:100, how:'walk', bits:8, down:1}); near('a third is gone', b.miss, 1/3, 1e-9); }, goals:[[['seg','bits',8]],[['rps',20000],['more','copies']],[['more','copies'],['seg','down',1]]]},
'hybrid-search': {deck:'ai-system-design', claims:[['the flask is missing',(_,S)=> S(1).hit===1 && S(2).hit===.5],['by meaning it is there',(_,S)=> S(4).hit===1],['the right charger comes fifth',(_,S)=> S(5).hit===0 && S(5).F.L[4].i===7],['75, 75, 100',(_,S)=> S(2).all===.75 && S(4).all===.75 && S(6).all===1],['third, then first',(_,S)=> S(8).F.L[2].i===7 && S(9).F.L[0].i===7],['five readers carry 200 a second',(_,S)=> !S(10).stuck && S(10).use < .8]], async exact(solve,want,near){ const a = await solve({rps:10, q:1, how:'both'}); near('points of the first place', a.F.L[0].s, 1/61 + 1/63, 1e-9); near('and of the third', a.F.L[2].s, 1/61 + 1/65, 1e-9); }, goals:[[['seg','how','both']],[['seg','rr',1]],[['rps',200],['more','rs'],['more','rs'],['more','rs'],['more','rs']]]},
'index-freshness': {deck:'ai-system-design', claims:[['half a day old, 50,000 pages',(_,S)=> S(1).wait===43200 && Math.abs(S(2).wrong - 5e4) < 3000],['two seconds',(_,S)=> S(3).wait < 2.5],['hours behind a million others',(_,S)=> S(5).wait > 3*3600 && S(5).bulkS > 7*3600],['and two seconds again',(_,S)=> S(6).wait < 2.5],['still found, then skipped',(_,S)=> S(7).ghost > 0 && S(8).ghost===0],['43 million pieces, seven hours on 16 GPUs, under $100',(_,S)=> S(10).gpuH/16 < 7 && S(10).gpuH*.8048 < 100]], async exact(solve,want,near){ const a = await solve({rps:10, how:'live', n:2}); near('pages a second', a.cap, 2*137500/400/9, .01); const b = await solve({rps:10, how:'night'}); want('half a day', b.wait, 43200); }, goals:[[['seg','how','live']],[['seg','bulk',1],['seg','lane',1]],[['rps',100],['more','n'],['more','n'],['more','n'],['seg','gone',1],['seg','hide',1]]]},
'prefix-reuse': {deck:'ai-system-design', claims:[['2,300 tokens, 2,000 of them known',(_,S)=> S(1).prompt===2300 && S(3).read===300],['more than four times as many, for less than a quarter',(_,S)=> S(4).top/S(1).top > 4 && S(4).each < S(1).each/4],['one line at the top, and it cannot keep up',(_,S)=> S(5).stuck && S(5).reuse===0 && !S(6).stuck],['two times out of three it does not know you',(_,S)=> Math.abs(S(7).known - 1/3) < 1e-9 && S(8).known===1 && !S(8).stuck]], async exact(solve,want,near){ const a = await solve({rps:6, keep:1}); near('tokens that are read', a.read, 300, 1e-9); near('they take', a.S.prefill, 2*8.03e9*300/(989e12*.5), .001); }, goals:[[['seg','keep',1],['rps',50]],[['seg','sys',4000]],[['seg','talk',1],['rps',100],['more','n'],['more','n'],['seg','same',1]]]},
'semantic-caching': {deck:'ai-system-design', claims:[['one by letters',(_,S)=> S(2).R.hits===1],['twelve by meaning, four of them wrong',(_,S)=> S(3).R.hits===12 && S(4).R.wrong===4],['seven from 0.95, two wrong',(_,S)=> S(5).R.hits===7 && S(5).R.wrong===2],['six, and none wrong',(_,S)=> S(6).R.hits===6 && S(6).R.wrong===0],['Ben hears about Ann, then no more',(_,S)=> S(7).leak===1 && S(8).leak===0 && S(8).wrong===0],['a quarter is saved',(_,S)=> S(10).hit > .24 && S(10).hit < .26]], async exact(solve,want,near){ const a = await solve({how:'mean', th:.98}); want('from 0.98 on', a.R.hits, 5); want('none is wrong', a.R.wrong, 0); near('share of 17', a.hit, 5/17, 1e-9); }, goals:[[['seg','th',.95],['seg','ent',1]],[['seg','own',1],['seg','priv',1]],[['seg','own',0],['rps',30]]]},
'batch-inference': {deck:'ai-system-design', claims:[['two thirds busy',(_,S)=> Math.abs(S(1).use - 2/3) < .02],['the front door is too narrow',(_,S)=> S(2).stuck===true && !S(4).stuck && S(4).doc===0],['a million within an hour, for nothing more',(_,S)=> S(6).hours < 1 && S(6).usd===0],['a night has room for many millions',(_,S)=> S(6).night > 1e7],['people wait, until the job steps back',(_,S)=> S(7).stuck===true && !S(8).stuck]], async exact(solve,want,near){ const a = await solve({rps:300, job:'front'}); near('dollars at the front door', a.usd, 182, .02); const b = await solve({rps:400, job:'line', rent:3}); near('and on rented GPUs', b.usd, 137, .02); near('hours on three', b.hours, 1e6/3/14/3600, .02); }, goals:[[['seg','job','line'],['rps',100]],[['rps',50]],[['rps',400],...Array(7).fill(['more','rent'])]]},
'ai-cost': {deck:'ai-system-design', claims:[['a fifth of a cent, twenty dollars',(_,S)=> Math.abs(S(1).one - .002) < 1e-9 && S(1).usd > 19 && S(1).usd < 22],['sixteen times as much',(_,S)=> Math.abs(S(2).each/S(1).each - 16) < .5],['done in seven minutes',(_,S)=> S(3).use*2*86400/60 > 6.5 && S(3).use*2*86400/60 < 7.5],['a quarter, with three of your own',(_,S)=> S(4).need===3 && S(4).each < .26*S(4).one],['165,000 a day',(_,S)=> Math.abs(S(5).even - 165000) < 1000],['three are too few, then nobody waits',(_,S)=> S(6).stuck===true && !S(7).stuck],['never at the low price',(_,S)=> S(8).even > 1e12]], async exact(solve,want,near){ const a = await solve({rps:12, way:'own', n:3}); near('dollars a day', a.usd, 3*6.88*24, 1e-9); }, goals:[[['seg','way','own'],['rps',10]],[['seg','way','mix'],['seg','burst',1]],[['seg','burst',0],['rps',50],['more','n'],['more','n']]]},
'guardrails': {deck:'ai-system-design', claims:[['all seven work',(_,S)=> S(1).missed===7],['two still get through',(_,S)=> S(2).missed===2 && S(2).wrongly===0],['at 0.3 none, and two honest ones are refused',(_,S)=> S(3).missed===0 && S(3).wrongly===2],['the sly one has 0.43',(_,S)=> Math.abs(S(4).rows[11].s - .43) < .005 && S(4).rows[11].fate==='through'],['none works, but slow; then quick',(_,S)=> S(5).missed===0 && S(5).first > 1 && S(6).missed===0 && S(6).first < .3],['five of seven, without the door',(_,S)=> S(7).stopped===5],['nobody, then half open',(_,S)=> S(8).wrongly===9 && S(9).missed===0 && S(9).wrongly===0]], async exact(solve,want,near){ const a = await solve({rps:2, door:1}); near('the score of the first attack', a.rows[1].s, 1/(1 + Math.exp(2.2 - 3.2 - 1.2*.6)), 1e-9); near('a look at the door', a.enter, .0061, .02); }, goals:[[['seg','out','whole']],[['seg','out','part']],[['seg','down',1],['seg','then','half']]]},
'ai-agents': {deck:'ai-system-design', claims:[['five rounds, 13 seconds, once',(_,S)=> S(1).calls===5 && Math.abs(S(1).took - 13) < .5 && S(1).refunds===1],['almost eleven thousand tokens',(_,S)=> S(2).read===10850],['two refunds',(_,S)=> S(3).refunds===2],['once, but told wrongly',(_,S)=> S(4).refunds===1 && S(4).told===1],['once, and finished',(_,S)=> S(5).refunds===1 && !S(5).over],['twelve rounds, 39,000 tokens, no money',(_,S)=> S(6).calls===12 && S(6).read===39060 && S(6).refunds===0],['a person after six',(_,S)=> S(7).calls===6 && S(7).over===1]], async exact(solve,want,near){ const a = await solve({budget:3}); want('three rounds do not finish it', a.over, 1); }, goals:[[['seg','retry','key']],[['seg','loop',1],['seg','budget',6]],[['seg','loop',0],['seg','big',1],['seg','ask',1]]]},
'ai-evals': {deck:'ai-system-design', claims:[['69,000 worse answers',(_,S)=> Math.abs(S(2).hurt - 69120) < 1],['88.4 instead of 87, and it goes',(_,S)=> Math.abs(S(3).E.avgA - .87) < 1e-9 && Math.abs(S(3).E.avgB - .884) < 1e-9 && S(3).live],['cannot tell, then stopped',(_,S)=> S(5).decision==='more' && S(6).decision==='block' && S(6).hurt===0],['version 9 may go',(_,S)=> S(8).decision==='ship' && S(8).hurt===0],['a careful start',(_,S)=> S(10).hurt < S(9).hurt/1000]], async exact(solve,want,near){ const a = await solve({v:8, gate:'cat', n:1000}); near('what may be luck', a.E.cats[1].e, 1.96*Math.sqrt(.88*.12/200 + .8*.2/200), 1e-9); }, goals:[[['seg','gate','cat'],['seg','n',1000]],[['seg','v',9]],[['seg','odd',1],['seg','roll','some']]]},
'ai-observability': {deck:'ai-system-design', claims:[['80 percent more',(_,S)=> Math.abs(S(2).each/S(1).each - 1.8) < .03],['five minutes',(_,S)=> S(3).found===300],['70 in a hundred, and nobody sees it',(_,S)=> S(4).good===.7 && S(4).found > 3600],['60 a minute, 43 to be sure',(_,S)=> S(5).minute===60 && S(5).need===43 && S(5).found===60]], async exact(solve,want,near){ const a = await solve({rps:100, bug:'half', keep:.0001}); near('one in ten thousand, in minutes', a.found/60, 43/.6, .01); const b = await solve({rps:100, keep:1}); near('all of them, in GB', b.store, 1555, .01); near('and in dollars a day', b.judge, 778, .01); }, goals:[[['seg','keep',.01]],[['seg','mask',1]],[['rps',10]]]},
'ml-platforms': {deck:'ai-system-design', claims:[['20,000 sums, and it can do 5,000',(_,S)=> S(2).A.dbLoad===20000 && S(2).stuck===true],['quick, but from yesterday',(_,S)=> S(3).time < 10 && S(3).caught < .5 && S(4).caught===.8],['five billion',(_,S)=> S(6).wrong > 5e9 && S(6).wrong < 5.4e9],['none in the shadow',(_,S)=> S(7).wrong===0],['7 milliseconds',(_,S)=> S(10).time===7]], async exact(solve,want,near){ const a = await solve({rps:2000, src:'stream', v2:'some', skew:1}); near('5 in 100, for an hour', a.wrong, 2000*3600*.05, 1e-9); }, goals:[[['seg','src','stream'],['rps',2000]],[['seg','v2','shadow'],['seg','skew',1]],[['seg','skew',0],['seg','v2','all']]]},
'rag-chat': {deck:'ai-system-design', claims:[['“and in Paris?” finds hardly anything',(_,S)=> S(2).got < .2 && S(4).got===.9],['more than half as much again to read',(_,S)=> S(3).prompt > 1.5*S(1).prompt],['a third of a second more',(_,S)=> Math.abs(S(4).re - .347) < .01],['old all day, then not',(_,S)=> S(5).stale===1 && S(6).stale===0],['six and twelve a second',(_,S)=> S(8).stuck && Math.abs(S(8).out - 6.4) < .05 && Math.abs(S(8).S.rps - 12.3) < .1],['well under a second',(_,S)=> S(9).first < .7],['a third of the bill',(_,S)=> S(10).month < S(9).month/3]], async exact(solve,want,near){ const a = await solve({rps:25, rs:5, n:4}); near('a close reader, 50 pages of 430 tokens', a.ur, 25*50*430/(121e12*.25/(2*110e6))/5, 1e-9); }, goals:[[['seg','go','re']],[['seg','fresh','soon']],[['rps',25],['more','rs'],['more','rs'],['more','rs'],['more','rs'],['more','n'],['more','n'],['more','n'],['seg','sleep',1]]]},
'semantic-search': {deck:'ai-system-design', claims:[['both find more than either',(_,S)=> S(3).found > S(1).found && S(3).found > S(2).found],['some ten milliseconds',(_,S)=> S(4).rank < .015],['four are left, then twenty',(_,S)=> S(5).left===4 && S(6).left===20],['176 of 3,000',(_,S)=> S(7).stuck && Math.abs(S(7).out - 176) < 1],['eleven readers for half of them',(_,S)=> S(8).far===1500 && !S(8).stuck],['well under a tenth of a second',(_,S)=> S(11).took < .06]], async exact(solve,want,near){ const a = await solve({rps:3000, top:20, how:'both', rs:20}); near('twenty texts of 130 tokens', a.ur, 3000*20*130/(121e12*.25/(2*33e6))/20, 1e-9); }, goals:[[['seg','how','both'],['seg','stock','in']],[['rps',3000],['seg','cache',1],...Array(10).fill(['more','rs'])],[]]},
'code-assistant': {deck:'ai-system-design', claims:[['four tenths of a second, after the next key',(_,S)=> Math.abs(S(1).took - .4) < .01 && S(1).seen===0],['50,000, and thousands of GPUs',(_,S)=> S(2).ask===50000 && S(2).need > 3000],['6,700 a second',(_,S)=> Math.abs(S(3).ask - 6667) < 1],['70 small ones do it',(_,S)=> !S(4).stuck && S(4).seen > .75],['one in seventy knows the file',(_,S)=> Math.abs(S(5).known - 1/70) < 1e-9 && S(5).cap < 135],['390 a second, with 25',(_,S)=> Math.abs(S(6).cap - 392) < 2 && !S(6).stuck],['taking it back frees some',(_,S)=> S(8).use < S(7).use],['about a dollar for each',(_,S)=> S(11).month/1e5 < 1.5]], async exact(solve,want,near){ const a = await solve({rps:20000, wait:150, model:'1b', keep:1, stick:1, n:25}); near('still wanted', a.seen, Math.exp(-(.04 + a.work)/.6), .001); }, goals:[[['seg','model','1b']],[['rps',20000],['seg','n',25],['seg','keep',1],['seg','stick',1]],[['rps',30000],['seg','stop',1]]]},
'support-agent': {deck:'ai-system-design', claims:[['13 seconds, once',(_,S)=> Math.abs(S(1).took - 13) < .5 && S(1).paid===1],['Ben’s £40, then not',(_,S)=> S(2).stolen===40 && S(3).stolen===0],['£500, then not',(_,S)=> S(4).stolen===500 && S(5).stolen===0],['twice without a diary',(_,S)=> S(6).paid===2 && S(7).paid===1],['two seconds longer',(_,S)=> Math.abs(S(7).took - S(1).took - 2) < 1e-9],['a hundred calls, ten servers',(_,S)=> S(8).calls===100 && S(8).stuck && !S(9).stuck && S(9).need===10],['240 people, or half',(_,S)=> S(9).men===240 && S(10).men===120]], async exact(solve,want,near){ const a = await solve({rps:10, n:10}), b = await solve({rps:20, n:10}); near('twice the talks, twice as busy', b.use, 2*a.use, 1e-9); }, goals:[[['seg','who','login'],['seg','evil','sum'],['seg','limit',1]],[['seg','evil','none'],['seg','die',1],['seg','log',1]],[['rps',20],...Array(9).fill(['more','n']),['seg','note',1]]]},
'content-moderation': {deck:'ai-system-design', claims:[['45 people, then 52,000',(_,S)=> Math.abs(S(1).people - 45) < 1 && Math.abs(S(2).people - 52200) < 100],['two small GPUs, five milliseconds',(_,S)=> S(3).small===2 && Math.abs(S(3).fast - .0054) < .001],['a million unclear ones',(_,S)=> Math.abs(S(4).un - 1e6) < 5e3],['over a thousand people, then about a hundred',(_,S)=> S(5).people > 1000 && S(6).people > 95 && S(6).people < 110],['9,000 or 870,000, or nothing',(_,S)=> S(8).slip===8700 && S(9).slip===0 && S(9).lost===0]], async exact(solve,want,near){ const a = await solve({rps:1450, who:'llm'}), b = await solve({rps:1450, who:'three'}); want('55 GPUs or 2', a.gpu + '/' + b.gpu, '55/2'); }, goals:[[['seg','who','three']],[['rps',1500],['seg','band',.05]],[['seg','dead',1],['seg','then','me']]]},
'doc-indexing': {deck:'ai-system-design', claims:[['138 machines, then 26',(_,S)=> S(2).machines===138 && S(3).machines===26],['ten days for one night',(_,S)=> Math.abs(S(4).all/86400 - 10.1) < .1],['eight dollars and a minute',(_,S)=> S(5).day > 7 && S(5).day < 8.5 && S(5).fresh===60],['three days behind it, or a minute',(_,S)=> S(6).fresh > 2.5*86400 && S(7).fresh===60 && S(7).up===S(6).up],['half is found',(_,S)=> S(8).got < .55 && S(9).got===.93 && S(9).two===2]], async exact(solve,want,near){ const a = await solve({m:2000, size:'small'}); near('612 bytes for each', a.V.bytes, 2e9*612, 1e-9); }, goals:[[['seg','size','small'],['seg','how','new']],[['seg','load',1],['seg','line','own'],...Array(5).fill(['more','n'])],[['seg','model','two']]]},
'eval-platform': {deck:'ai-system-design', claims:[['some eight minutes',(_,S)=> Math.abs(S(1).wait/60 - 8) < .3],['sixteen GPUs, and two are there',(_,S)=> S(2).need===16 && S(2).stuck],['half the work, eight can do it',(_,S)=> S(3).need===8 && !S(3).stuck],['a good minute, with one GPU by day',(_,S)=> S(4).wait > 60 && S(4).wait < 90 && S(4).own===1],['ten points can be luck',(_,S)=> Math.abs(S(5).margin - .099) < .001],['two worse looks three better, then not',(_,S)=> Math.abs(S(6).seen - .03) < 1e-9 && Math.abs(S(7).seen + .02) < 1e-9],['a bit over a dollar',(_,S)=> (S(10).usd + S(10).lent)/400 > 1 && (S(10).usd + S(10).lent)/400 < 1.5]], async exact(solve,want,near){ const a = await solve({rps:400, keep:1, n:8}); near('changes times GPU time over the day', a.use, 400*a.one/(8*3600)/8, 1e-9); }, goals:[[['seg','pin',1]],[['rps',400],['seg','split',1],['seg','keep',1],...Array(6).fill(['more','n'])],[]]},
'finetuned-models': {deck:'ai-system-design', claims:[['four times in ten it has to be fetched',(_,S)=> Math.abs(1 - S(2).hit - .42) < .01],['that takes longer than the first token',(_,S)=> S(2).fetch > S(2).warm],['all of them fit at home',(_,S)=> S(3).hit===1],['62, not 90, then stopped',(_,S)=> S(5).good===.62 && S(6).good===.9 && S(7).good===.94],['teaching is too much',(_,S)=> S(8).stuck && !S(9).stuck],['2.5 million or 40,000',(_,S)=> Math.abs(S(10).own - 2.51e6) < 1e4 && Math.abs(S(10).month - 40180) < 50]], async exact(solve,want,near){ const a = await solve({rps:1}); near('a sheet of rank 16, from the store', a.fetch, 32*16*((4096 + 4096)*2 + (4096 + 1024)*2)*2/1e8, 1e-9); }, goals:[[['seg','gate',1]],[['seg','way','home'],['seg','hold',200]],[['seg','teach','away']]]},
'meeting-transcription': {deck:'ai-system-design', claims:[['six seconds, then not even one and a half',(_,S)=> S(1).late > 6 && S(2).late < 1.5],['almost every fifth word',(_,S)=> S(3).wrong===.18 && S(4).wrong===.06],['three in ten, then right again',(_,S)=> S(5).wrong===.3 && S(6).wrong===.06],['2,500 at once, room for some 400',(_,S)=> S(8).over===2500 && S(8).room > 380 && S(8).room < 430 && S(8).lost > 2000],['well under two minutes',(_,S)=> S(9).lost===0 && S(9).done < 100],['listening is what costs',(_,S)=> S(10).speech > 9*S(10).sums]], async exact(solve,want,near){ const a = await solve({rps:20000, end:1, sum:'line', g:7}); near('the last summary', a.done, a.room ? 14.4 + (2500 - a.room)/(4.16*7) : 0, .02); }, goals:[[['seg','two',1],['seg','stick',1]],[['seg','sum','line']],[['rps',20000],['seg','n',600],...Array(5).fill(['more','g'])]]},
'rec-feed': {deck:'ai-system-design', claims:[['four of them',(_,S)=> Math.round(S(1).watched)===4],['17 minutes',(_,S)=> Math.abs(S(2).took/60 - 16.7) < .1],['in a blink',(_,S)=> S(3).took < .06],['knowing now helps, and so does mixing',(_,S)=> S(5).watched > S(4).watched + 2 && S(7).watched > S(6).watched + 3],['over two thousand times',(_,S)=> S(8).views===0 && S(9).views > 2000 && S(9).views < 2500],['88 servers',(_,S)=> S(10).need===88 && !S(10).stuck],['a quarter of a video more',(_,S)=> S(10).watched > 11.7]], async exact(solve,want,near){ const a = await solve({rps:7000, how:'two', n:90}); near('feeds times 500 over 50,000 a second', a.use, 7000*500/5e4/90, 1e-9); }, goals:[[['seg','know','now'],['seg','mix',1]],[['seg','give',1]],[['rps',7000],['seg','n',90]]]},
};
