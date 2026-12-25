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
};
