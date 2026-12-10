/* 15z-ops-found.js: Operate it scenarios for the foundation chapters (servers, networks, protocols).
   Each runs on the chapter's own lab (15f-labs-found.js) through 15y-oplab.js. Goals read the lab's model. */
import { OPLAB } from './15y-oplab.js';

/* ---------- DNS ---------- */
OPLAB.dns = {
  lab: 'dns', scene: 'Saturday: moving shop.example.com to a new data centre',
  start(S){ S.ttl = 86400; },
  beats: {
    problem: {h: 'The lease ends at 18:00', body: [
      'The shop\'s old data centre closes on Saturday at 18:00. The plan on the wall says: point **shop.example.com** at the new server at 09:00, switch the old one off at 10:00.',
      'Nobody has looked at the DNS record in years. Its TTL is **1 day**. Before anyone flips a switch, find out what that TTL does to the plan.']},
    observe: {h: 'Change the record and watch', body: [
      'Press **Change the record now** with the TTL as it is. Watch the dots: each one is a group of users, and the clock shows time since the change.'],
      goalText: 'Start the move with the 1-day TTL and see most users still sent to the old server.',
      goal: (S, M)=> S.phase==='moving' && S.ttl===86400 && M.old > 0.5, won: 'Resolvers cached the old address for a day, so the change reaches them only as their copies expire.'},
    experiment: {h: 'Try a shorter TTL', body: [
      'Pick a **5 minute** TTL and run the move again. Compare how long it takes until every user is on the new server.',
      'Notice the cost on the numbers: with a short TTL more lookups miss the cache, so the average lookup and the queries to our DNS go up.'],
      goalText: 'Finish a whole move with a TTL of 5 minutes or less.',
      goal: S=> S.phase==='done' && S.ttl <= 300, won: 'Everyone followed within one TTL.'},
    concept: {h: 'TTL: how long others may trust the answer', body: [
      'A TTL tells every resolver how long it may reuse the answer without asking again. A change only reaches a user once their cached copy expires.'],
      list: ['A change takes up to **one TTL** to reach everyone.', 'Lowering the TTL only helps once the **old** TTL has run out, so lower it a day ahead.', 'Keep the old server answering for **one full TTL** after the change.', 'Raise the TTL again afterwards: long TTLs make lookups fast and cheap.']},
    why: {h: 'Why the old server must stay up', body: [
      'Until a resolver\'s copy expires it keeps sending users to the old address. Switching that server off early turns those users\' requests into errors, not into visits to the new server.'],
      live: (S, M)=> `<p>Right now: TTL <b>${S.ttl>=3600 ? Math.round(S.ttl/3600)+' h' : Math.round(S.ttl/60)+' min'}</b>, <b>${Math.round(M.old*100)}%</b> of users still on the old address, average lookup <b>${M.avg.toFixed(1)} ms</b>.</p>`},
    challenge: {h: 'Run Saturday safely', body: [
      'Do the real move: a TTL of **10 minutes or less**, change the record, wait until everyone has followed, then switch the old server off. Not one request may fail.'],
      goalText: 'Finish the move, switch the old server off, zero failed requests, TTL at most 10 minutes.',
      goal: S=> S.phase==='done' && !S.oldOn && S.failed===0 && S.ttl <= 600, won: 'Moved with no errors.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'The record\'s TTL is 1 day. You lower it to 5 minutes at 09:00 and change the address at 09:05. When can you be sure everyone follows?', o: ['By 09:10', 'Only after the old 1-day copies expire, around 09:00 the next day', 'Immediately'], a: 1},
      {q: 'Why not keep a 30 second TTL forever?', o: ['Browsers ignore short TTLs', 'Most lookups miss the cache: slower for users and more load on our DNS', 'It breaks HTTPS'], a: 1},
      {q: 'When is it safe to switch the old server off?', o: ['Right after changing the record', 'One full TTL after the change', 'When the new server is warm'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Plan DNS moves around the TTL: lower it a full TTL ahead, change, wait a TTL, then switch off and raise it again.'],
      say: 'Before a planned move I lower the TTL at least one old TTL ahead, change the record, keep the old server up for one TTL, and raise the TTL again afterwards.'},
  },
  via: {observe: [['act', 'move']], experiment: [['seg', 'ttl', 300], ['act', 'move'], ['wait', 8000]], challenge: [['seg', 'ttl', 300], ['act', 'move'], ['wait', 8000], ['act', 'off']]},
};
