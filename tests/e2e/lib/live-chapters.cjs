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
};
