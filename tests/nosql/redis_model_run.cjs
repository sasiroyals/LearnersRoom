/* helper for redis.test.py: runs command lists through the Redis model and prints the replies as JSON */
const {NqRedis, NqRedisError} = require('../lib/esm.cjs').load(['40-nosql-1-redis.js']);
const cases = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const out = cases.map(cmds=>{ const r = new NqRedis(); return cmds.map(c=>{ try{ const v = r.exec(c); return {v: v && v.status ? v.status : v}; }catch(e){ if(e instanceof NqRedisError) return {err: e.message}; throw e; } }); });
process.stdout.write(JSON.stringify(out));
