/* behaviour checks for the distributed models; run by check_dist.py */
const assert = require('assert');
const D = require('../lib/esm.cjs').load(['40-nosql-3-dist.js'], { keep: /^40-nosql-[23]-d/ });
let n = 0;
/* quorum: with R + W > N every read sees the latest write; with R + W <= N some reads are stale */
for(const [W, R, mustBeFresh] of [[2, 2, true], [3, 1, true], [1, 3, true], [1, 1, false]]){
  let stale = 0;
  for(let seed=1; seed<=40; seed++){
    const lat = {n1:2, n2:30, n3:60, n4:10, n5:45};
    const script = []; for(let i=0;i<6;i++){ script.push({at:i*200, op:'write', key:'k', val:'v' + i}); script.push({at:i*200 + 1, op:'read', key:'k'}); }
    /* make the slowest replicas miss writes for a while by taking one down and up */
    script.push({at:250, op:'down', node:'n2'}); script.push({at:650, op:'up', node:'n2'});
    const r = D.nqQuorumSim({nodes:['n1', 'n2', 'n3', 'n4', 'n5'], N:3, W, R, lat, seed, jitter:40, readRepair:false, hinted:false}, script);
    stale += r.results.filter(x=> x.op==='read' && x.ok && !x.fresh).length;
  }
  if(mustBeFresh) assert.strictEqual(stale, 0, `W=${W} R=${R} must never read stale`); else assert.ok(stale > 0, `W=${W} R=${R} should read stale sometimes`);
  n++;
}
/* read repair fixes the stale replica it saw */
{
  const r = D.nqQuorumSim({nodes:['a', 'b', 'c'], N:3, W:1, R:3, lat:{a:1, b:2, c:3}, jitter:0, hinted:false}, [{at:0, op:'down', node:'c'}, {at:1, op:'write', key:'x', val:'new'}, {at:2, op:'up', node:'c'}, {at:10, op:'read', key:'x'}]);
  const last = r.frames[r.frames.length - 1];
  assert.ok(last.note.startsWith('Read repair'));
  assert.ok(last.nodes.every(nd=> nd.data.x && nd.data.x.v==='new')); n++;
}
/* hinted handoff replays missed writes */
{
  const r = D.nqQuorumSim({nodes:['a', 'b', 'c', 'd'], N:3, W:2, R:1, jitter:0}, [{at:0, op:'down', node:'b'}, {at:1, op:'write', key:'x', val:'1'}, {at:5, op:'up', node:'b'}]);
  const reps = r.ring.owners('x', 3);
  if(reps.includes('b')){ const last = r.frames[r.frames.length - 1]; assert.strictEqual(last.nodes.find(z=> z.id==='b').data.x.v, '1'); }
  n++;
}
/* leader: w:1 write lost on failover and rolled back; majority write survives */
{
  const s = [{at:0, op:'write', key:'a', val:'1'}, {at:500, op:'write', key:'b', val:'2'}, {at:510, op:'kill', node:'p'}, {at:3000, op:'revive', node:'p'}];
  const one = D.nqLeaderSim({nodes:['p', 's1', 's2'], lag:{s1:100, s2:200}, w:1}, s);
  const back = one.frames[one.frames.length - 1].nodes.find(x=> x.id==='p');
  assert.deepStrictEqual(back.rolled, ['b=2']);
  const maj = D.nqLeaderSim({nodes:['p', 's1', 's2'], lag:{s1:100, s2:200}, w:'majority'}, s);
  const f = maj.frames[maj.frames.length - 1];
  assert.deepStrictEqual(f.nodes.find(x=> x.id==='p').rolled, []);
  assert.strictEqual(f.nodes.find(x=> x.role==='primary').data.b, '2'); n++;
  /* stale read from a lagging secondary */
  const lag = D.nqLeaderSim({nodes:['p', 's1'], lag:{s1:300}, readFrom:'secondary'}, [{at:0, op:'write', key:'a', val:'1'}, {at:10, op:'read', key:'a'}, {at:400, op:'read', key:'a'}]);
  assert.deepStrictEqual(lag.results.filter(x=> x.op==='read').map(x=> x.fresh), [false, true]); n++;
}
/* LSM: newest version wins, tombstones hide, Bloom filters skip tables, compaction drops overwritten rows */
{
  const L = new D.NqLsm({memtable:3});
  ['a', 'b', 'c'].forEach((k, i)=> L.put(k, 'v' + i));
  L.put('a', 'A2'); L.put('d', 'd'); L.del('b');
  assert.strictEqual(L.tables.length, 2);
  assert.strictEqual(L.get('a').v, 'A2'); assert.strictEqual(L.get('b').found, false); assert.strictEqual(L.get('c').v, 'v2');
  const before = L.tables.reduce((s, t)=> s + t.rows.length, 0);
  const c = L.compact(); assert.ok(c.wrote < before); assert.strictEqual(L.get('a').v, 'A2'); assert.strictEqual(L.get('b').found, false);
  n++;
}
/* ring: adding a node moves about 1/(N+1) of keys, hash mod N moves most */
{
  const keys = Array.from({length:2000}, (_, i)=> 'user' + i);
  const r = D.nqRebalance(keys, ['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'd', 'e'], {vnodes:64});
  assert.ok(r.ringMoved.length / keys.length < .35, 'ring moved ' + r.ringMoved.length);
  assert.ok(r.modMoved.length / keys.length > .7, 'mod moved ' + r.modMoved.length); n++;
}
console.log(`distributed models: ${n} behaviour checks pass`);
