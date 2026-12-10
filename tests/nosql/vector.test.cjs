/* Vector, graph and time-series models (src/js/40-nosql-4-vector.js): exact search is exact, HNSW and IVF reach high
   recall with far fewer distance computations, BM25 matches hand-computed values, traversals are right.
   Run: node tests/nosql/vector.test.cjs */
const assert = require('assert');
global.nqRand = require('../../src/js/40-nosql-3-dist.js').nqRand;
/* BM25 and rank fusion moved to the shared kit in Phase 2 (B2), because AI System Design's retrieval lab uses them too */
const V = Object.assign({}, require('../../src/js/40-nosql-4-vector.js'), require('../../src/js/20k-kit.js'));
let n = 0;
assert.ok(Math.abs(V.nqCos([1, 0], [0, 1])) < 1e-12); assert.ok(Math.abs(V.nqCos([1, 2], [2, 4]) - 1) < 1e-12); assert.strictEqual(V.nqEuc([0, 0], [3, 4]), 5); n++;
const pts = V.nqCloud(1500, 2, 9, 6);
const H = new V.NqHnsw({M:8, efC:40, seed:4}); pts.forEach(p=> H.add(p.v));
const ivf = V.nqIvf(pts, 24, 5);
let rH = 0, rI = 0, cH = 0, cI = 0;
const qs = V.nqCloud(40, 2, 123, 6);
for(const q of qs){
  const ex = V.nqKnn(pts, q.v, 10).hits;
  const h = H.search(q.v, 10, 50); rH += V.nqRecall(ex, h.hits); cH += h.comps;
  const iv = ivf.search(q.v, 10, 4); rI += V.nqRecall(ex, iv.hits); cI += iv.comps;
}
rH /= qs.length; rI /= qs.length; cH /= qs.length; cI /= qs.length;
assert.ok(rH > .95, 'HNSW recall ' + rH); assert.ok(cH < 1500/3, 'HNSW comparisons ' + cH);
assert.ok(rI > .85, 'IVF recall ' + rI); assert.ok(cI < 1500/2, 'IVF comparisons ' + cI); n++;
/* more ef, more recall (on average) */
{ let lo = 0, hi = 0; for(const q of qs){ const ex = V.nqKnn(pts, q.v, 10).hits; lo += V.nqRecall(ex, H.search(q.v, 10, 10).hits); hi += V.nqRecall(ex, H.search(q.v, 10, 100).hits); } assert.ok(hi >= lo); n++; }
/* BM25 by hand for one term: N=3, df=1, idf=ln(1+(3-1+.5)/(1+.5)); doc len 2, avg 2 */
{ const s = V.nqBm25(['red apple', 'green pear', 'yellow lemon'], 'apple'); const idf = Math.log(1 + 2.5/1.5); const want = idf * 1*2.2 / (1 + 1.2); assert.ok(Math.abs(s[0].s - want) < 1e-12); assert.strictEqual(s[1].s, 0); n++; }
/* RRF: an item ranked well in both lists wins */
{ const r = V.nqRrf([['a', 'b', 'c'], ['b', 'c', 'a']]); assert.strictEqual(r[0].id, 'b'); n++; }
/* graph */
{ const g = new V.NqGraph(); ['ana', 'ben', 'cy', 'dee', 'eli'].forEach(x=> g.addNode(x, 'Person'));
  g.addEdge('ana', 'FRIEND', 'ben').addEdge('ben', 'FRIEND', 'cy').addEdge('ana', 'FRIEND', 'dee').addEdge('dee', 'FRIEND', 'cy').addEdge('cy', 'FRIEND', 'eli');
  assert.deepStrictEqual(g.path('ana', 'eli', 'FRIEND'), ['ana', 'ben', 'cy', 'eli']);
  assert.deepStrictEqual(g.suggest('ana', 'FRIEND')[0], {n:'cy', via:['ben', 'dee'], mutual:2}); n++; }
/* time series */
{ const s = V.nqSeries(120, 1, 60); const b = V.nqBucket(s, 3600); assert.strictEqual(b.length, 2); assert.strictEqual(b[0].n, 60);
  assert.deepStrictEqual(V.nqDeltaOfDelta([0, 60, 120, 180, 241]), [0, 60, 0, 0, 1]); n++; }
console.log(`vector, graph, time series: ${n} checks pass (HNSW recall ${rH.toFixed(3)} with ${Math.round(cH)} of 1500 comparisons; IVF recall ${rI.toFixed(3)} with ${Math.round(cI)})`);
