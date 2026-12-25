/* 14-delivery-guarantees.js: the live chapter "Delivery guarantees". Messages say "add 10 points". Workers die at a random moment
   of their work. Every message is followed, so lost and doubled ones are counted. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const W = 16, WORK = 40, CRASH = .03, TRIES = 5, BADONE = .01;
/* ack: the worker says "done" before or after the work; crash: workers die now and then; vis: after so many ms without "done" the
   queue gives the message to somebody else; ids: numbers already seen are skipped; tx: the number is saved together with the points;
   bad: one message in a hundred can never be done; aside: after five tries it is put aside */
const base = {rps:120, ack:'before', crash:0, vis:1000, ids:0, tx:1, bad:0, aside:0};
function run(c, n, seed, keep = true){
  let S, B; const out = kPlay({n, rate:c.rps, seed, keep, look:4, setup(s){ S = s.st('w', W); B = s.st('aside', 1e6); },
    *make(r, s){
      r.did = 0; r.known = 0; r.done = 0; const poison = c.bad && s.R() < BADONE; r.poison = poison ? 1 : 0; yield ['go', 'u', 'q', 5];
      const go = function*(k){
        if(k > (poison ? 12 : 30)) return; r.tries = k + 1; if(poison && c.aside && k >= TRIES){ r.aside = 1; yield ['go', 'w', 'aside', 3, 'fail']; return; }
        yield ['go', 'q', 'w', 3, k ? 'cdc' : 'up']; yield ['take', S, 'q']; if(c.ack==='before') r.done = 1; const again = c.ack==='after' ? s.t + c.vis : Infinity;
        /* the queue does not know why it hears nothing: when the time is up it gives the message out again, work going on or not */
        let told = 0; if(c.ack==='after') s.at(again, ()=>{ if(!told) s.side(()=> go(k + 1)); });
        const skip = c.ids && r.known, ms = skip ? 2 : s.exp(WORK), dies = c.crash && s.R() < CRASH, when = s.R();
        if(poison){ yield ms; s.free(S); r.t3x = s.t; yield ['back', 'q', 'w', 3, 'fail']; return; }
        if(dies && when < .5){ yield ms*when*2; s.free(S); return; }   /* in the middle of the work: nothing is saved */
        yield ms; if(!(c.ids && r.known)){ r.did++; if(c.ids && (c.tx || !dies)) r.known = 1; } if(!r.first) r.first = s.t; s.free(S);
        if(dies) return;   /* saved, but nobody heard "done" */
        if(c.ack==='after'){ yield ['back', 'q', 'w', 3]; told = 1; r.done = 1; }
      }; s.side(()=> go(0)); while(!r.done && !r.aside && !r.poison) yield 25;
    }});
  return out;
}
const solve = kKeep(c=>{
  const q = run(c, 6000, 7, false).filter(r=> !r.bg), n = q.length, lost = q.filter(r=> !r.poison && !r.did).length/n, twice = q.filter(r=> r.did > 1).length/n, tries = q.reduce((s, r)=> s + (r.tries || 0), 0)/n;
  const T = q.filter(r=> r.first).map(r=> r.first - r.t0).sort((a, b)=> a - b), busy = c.rps*WORK*tries/1000/W; return Object.assign(kStats(q, c.rps), {lost, twice, tries, busy, bad:0, p50:T[T.length >> 1], p99:T[Math.floor(T.length*.99)], wrong:lost + twice});
});
function scene(c, tight){
  const N = [kPart('u', 'app', 'Shop', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('q', 'queue', 'Queue', 3, 0), kPart('w', 'worker', tight ? 'Workers' : 'Workers', 6.2, 0, Object.assign({n:4}, kLoad(M.busy))), kPart('db', 'sql', 'Points', 9, .3, {tag:c.ids && !tight ? 'Knows the numbers' : ''})); E.push(['u', 'q'], ['q', 'w'], ['w', 'db', 'dash']);
  if(c.aside){ N.push(kPart('aside', 'queue', tight ? 'Aside' : 'Put aside', 5.6, 3.8, {small:1, low:1, tag:tight ? '' : 'For a person'})); E.push(['w', 'aside']); } return {nodes:N, edges:E};
}
const fine = v=> v > 0 && v < .1 ? (v*100).toFixed(1) + '%' : kPct(v), like = (c, o)=> solve(Object.assign({}, c, o)), day = (c, v)=> kN(v*c.rps*86400);
const PANELS = {
  one:(c)=> ['One message', kRow('It says', '+10 points for Ada') + kRow('1.', 'take it from the queue') + kRow('2.', c.ack==='before' ? 'say “done”' : 'add the points') + kRow('3.', c.ack==='before' ? 'add the points' : 'say “done”') + kRow('The queue forgets it', 'at “done”')],
  count:(c, M)=> ['Out of all messages', kBars([['Lost', M.lost], ['Done twice', M.twice]].map(([t, v])=> [t, v, fine(v), v > .001 ? 'bad' : 'good'])) + kRow('In a day, lost', day(c, M.lost), M.lost ? 'bad' : 'good') + kRow('In a day, twice', day(c, M.twice), M.twice > .0005 ? 'bad' : 'good') + kRow('A worker dies', c.crash ? 'in 3 of 100' : 'never')],
  vis:(c)=> ['No “done”? Give it out again after', kBars([60, 200, 1000].map(v=>{ const X = like(c, {vis:v}); return [kMs(v), X.twice, kPct(X.twice) + ' twice', X.twice > .03 ? 'bad' : 'good', v===c.vis]; })) + kRow('The work takes', kMs(WORK)) + kRow('A tenth take over', kMs(WORK*Math.log(10)))],
  ids:(c, M)=> ['Seen this number before?', kRow('Message', 'm-7731, +10 points') + kRow('The points table', 'keeps m-7731') + kRow('It comes again', 'skip, say “done”', 'good') + kRow('Done twice', kPct(M.twice), M.twice > .0005 ? 'bad' : 'good') + kRow('Points and number', c.tx ? 'saved together' : 'saved one by one', c.tx ? 'good' : 'bad')],
  poison:(c, M)=> ['A message nobody can do', kRow('It says', '+10 points for “”') + kRow('Tried', c.aside ? TRIES + ' times' : 'again and again', c.aside ? 'good' : 'bad') + kRow('Then', c.aside ? 'put aside' : 'tried again', c.aside ? 'good' : 'bad') + kRow('Going round after 1 hour', c.aside ? 'none' : kN(c.rps*BADONE*3600), c.aside ? 'good' : 'bad') + kRow('Workers busy by then', kPct(c.aside ? M.busy : c.rps*WORK/1000/W*(1 + BADONE*3600*1000/c.vis)), c.aside ? 'good' : 'bad')],
  sum:(c, M)=> ['The whole design', kRow('“Done” comes', 'after the work', 'good') + kRow('Lost', kPct(M.lost), 'good') + kRow('Delivered twice', 'sometimes') + kRow('Counted twice', kPct(M.twice), 'good') + kRow('Cannot be done', 'put aside')],
};
SD_LIVE['delivery-guarantees'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'given to a worker'], ['cdc', 'given out again'], ['fail', 'cannot be done']], slow:10,
  cards:(c, M)=> [{k:'lost', t:'Lost', v:M.lost, fmt:fine, tone:M.lost > .0005 ? 'bad' : 'good'}, {k:'twice', t:'Done twice', v:M.twice, fmt:fine, tone:M.twice > .0005 ? 'bad' : 'good'}, {k:'p99', t:'Slowest 1% after', v:M.p99, fmt:kMs, tone:''}, {k:'busy', t:'Workers busy', v:M.busy, fmt:kPct, tone:M.busy >= .9 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Messages', v=> kN(v) + '/s'], ['ack', '“Done” is said', v=> v==='before' ? 'before the work' : 'after the work'], ['crash', 'Workers', v=> v ? 'die now and then' : 'never die'], [c=> c.ack==='after' ? c.vis : null, 'Given out again after', kMs], ['ids', 'Numbers seen before', v=> v ? 'are skipped' : 'nobody looks'], [c=> c.ids ? c.tx : null, 'Points and number', v=> v ? 'saved together' : 'one by one'], ['bad', 'Messages nobody can do', v=> v ? '1 in 100' : 'none'], ['aside', 'After five tries', v=> v ? 'put aside' : 'tried again']], [['Lost', M=> M.lost, fine, true], ['Done twice', M=> M.twice, fine, true], ['Workers busy', M=> M.busy, kPct, true]]),
  operate:{
    start:{crash:1}, rps:[20, 300], rate:'Messages', panels:[['count', 'Lost, twice'], ['vis', 'How long to wait'], ['poison', 'Cannot be done']],
    segs:[{k:'ack', t:'“Done” is said', o:[['before', 'Before the work'], ['after', 'After the work']]}, {k:'vis', t:'Given out again after', when:S=> S.ack==='after', o:[[60, '60 ms'], [200, '200 ms'], [1000, '1 s']]}, {k:'ids', t:'Numbers seen before', o:[[0, 'Nobody looks'], [1, 'Are skipped']]}, {k:'tx', t:'Points and number', when:S=> S.ids, o:[[0, 'One by one'], [1, 'Saved together']]}, {k:'bad', t:'Messages nobody can do', o:[[0, 'None'], [1, '1 in 100']]}, {k:'aside', t:'After five tries', when:S=> S.bad && S.ack==='after', o:[[0, 'Try again'], [1, 'Put aside']]}],
    why(c, M){
      if(M.lost > .0005) return `“Done” is said before the work. If the worker dies after that, the queue has already forgotten the message. **${fine(M.lost)}** of them are never done.`;
      if(M.twice > .03) return `The queue waits only ${kMs(c.vis)} for “done”. Slow work is still going on when it gives the message to somebody else, so **${fine(M.twice)}** are done twice.`;
      if(M.twice > .0005) return c.ids ? 'The points are saved, then the worker dies before the number is. When the message comes again, nobody knows it. **Save both in one step.**' : `A worker that dies after the work cannot say “done” any more. The message comes again, and **${fine(M.twice)}** are done twice.`;
      if(c.bad && !c.aside && c.ack==='after') return `A message that cannot be done comes back every ${kMs(c.vis)}, for ever. After an hour **${kN(c.rps*BADONE*3600)}** of them go round, and the workers do nothing else.`;
      return c.ids ? 'Messages still arrive twice sometimes. But the number is known, so they are **counted once**.' : 'Nothing is lost and nothing is doubled, as long as nobody dies.';
    },
    goals:[
      {text:'Workers die. Lose **nothing**.', test:(c, M)=> c.crash===1 && M.lost < .0002, win:'First the work, then “done”.'},
      {text:'Lose nothing, and count nothing **twice**.', test:(c, M)=> c.crash===1 && M.lost < .0002 && M.twice < .0002, win:'It may come twice. It counts once.'},
      {text:'Handle messages that **nobody can do**, too.', test:(c, M)=> c.bad===1 && c.aside===1 && M.lost < .0002 && M.twice < .0002, win:'A person looks at them, and the others go on.'}],
  },
};
}
