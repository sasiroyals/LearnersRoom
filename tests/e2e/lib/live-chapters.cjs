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
};
