/* 14-idempotency.js: the live chapter "Idempotency". A phone pays, and sometimes the answer is lost on the way back. Every payment is
   followed until the phone knows how it ended, and the sim counts how often the card was really charged. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const WAY = 30, HOP = 4, BANK = 150, SAVE = 4, LOST = .03, DIES = 1/300;
/* lossy: three answers in a hundred are lost; tries: how often the phone tries; wait: after so many ms without an answer it tries
   again; key: every payment has a number and the shop remembers it; claim: the number is written down before the bank is asked, not
   after; die: the shop dies now and then right after the bank; pass: the bank gets the number too */
const base = {rps:40, lossy:0, tries:1, wait:3000, key:0, claim:0, die:0, pass:0};
function run(c, n, seed, keep = true){
  let W, B; const book = new Map(), bank = new Map();
  return kPlay({n, rate:c.rps, seed, keep, look:10, setup(s){ W = s.st('shop', 200); B = s.st('bank', 200); },
    *make(r, s){
      const k = r.i; r.paid = 0; r.tries = 0; let done = 0;
      const one = function*(no){
        yield ['go', 'u', 'shop', WAY, no ? 'cdc' : 'req'];
        if(c.key){ yield SAVE; for(;;){ const b = book.get(k); if(b==='done'){ r.known = 1; yield* answer(); return; } if(b==='open'){ yield 50; continue; } break; } if(c.claim) book.set(k, 'open'); }
        const dies = c.die && !no && s.R() < DIES;
        yield ['go', 'shop', 'bank', HOP, 'up']; yield ['in', B, s.exp(BANK*.6) + BANK*.4, 'shop', 'up'];
        if(c.pass && bank.has(k)) r.second = 1; else { r.paid++; bank.set(k, 1); }
        yield ['back', 'shop', 'bank', HOP, 'res'];
        /* it dies before it can write anything down; when it is back, an open number counts as free again */
        if(dies){ r.died = 1; if(c.key && c.claim) s.at(s.t + 500, ()=>{ if(book.get(k)==='open') book.delete(k); }); return; }
        if(c.key){ yield SAVE; book.set(k, 'done'); } yield* answer();
      };
      const answer = function*(){ const gone = c.lossy && s.R() < LOST; yield ['back', 'u', 'shop', WAY, gone ? 'fail' : 'res']; if(!gone) done = 1; };
      for(let no = 0; no < c.tries && !done; no++){ r.tries++; s.side(()=> one(no)); const end = s.t + c.wait; while(!done && s.t < end) yield 10; }
      if(!done) r.bad = 1;
    }});
}
const solve = kKeep(c=>{ const q = run(c, 16000, 7, false).filter(r=> !r.bg), n = q.length, f = g=> q.filter(g).length/n; return Object.assign(kStats(q, c.rps), {twice:f(r=> r.paid > 1), unknown:f(r=> r.bad), asks:q.reduce((s, r)=> s + r.tries, 0)/n, known:f(r=> r.known), second:f(r=> r.second)}); });
function scene(c, tight){
  const N = [kPart('u', 'client', 'Phones', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E};
  N.push(kPart('shop', 'app', 'Shop', 3.6, 0, c.die ? {state:'warm', tag:tight ? '' : 'Dies now and then'} : {}), kPart('bank', 'ext', 'Bank', 7.4, 0, c.pass ? {tag:tight ? '' : 'Knows the numbers'} : {})); E.push(['u', 'shop'], ['shop', 'bank']);
  if(c.key){ N.push(kPart('book', 'sql', tight ? 'Numbers' : 'Numbers seen', 2.7, 3.7, {small:1, low:1, tag:tight ? '' : c.claim ? 'Written before' : 'Written after'})); E.push(['shop', 'book']); } return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pc = v=> v > 0 && v < .1 ? (v*100).toFixed(v < .001 ? 2 : 1) + '%' : kPct(v), day = (c, v)=> kN(v*c.rps*86400);
const PANELS = {
  pay:(c, M)=> ['One payment', kRow('Phone', '$40, please') + kRow('Shop asks the bank', kMs(BANK)) + kRow('Answer lost', c.lossy ? '3 in 100' : 'never', c.lossy ? 'bad' : 'good') + kRow('Phone does not know', pc(M.unknown), M.unknown > .001 ? 'bad' : 'good') + kRow('Paid twice', pc(M.twice), M.twice ? 'bad' : 'good')],
  twice:(c, M)=> ['Tried again, paid again?', kRow('Phone tries', `up to ${c.tries} times`) + kRow('Does not know', pc(M.unknown), M.unknown > .001 ? 'bad' : 'good') + kRow('Paid twice', pc(M.twice), M.twice ? 'bad' : 'good') + kRow('In a day', day(c, M.twice), M.twice ? 'bad' : 'good') + kRow('Shop recognises it', c.key ? pc(M.known) : 'cannot', c.key ? 'good' : 'bad')],
  key:(c, M)=> ['The same number again', kRow('Payment', 'p-5512, $40') + kRow('Seen before?', 'yes, it worked') + kRow('The shop says', 'the same again', 'good') + kRow('Asks the bank', 'no') + kRow('Paid twice', pc(M.twice), M.twice ? 'bad' : 'good')],
  race:(c, M)=> ['Two at the same moment', kRow('First one', 'at the bank') + kRow('Second one sees', c.claim ? 'p-5512 is open' : 'p-5512 not there', c.claim ? 'good' : 'bad') + kRow('So it', c.claim ? 'waits' : 'asks the bank, too', c.claim ? 'good' : 'bad') + kRow('Tries again after', kMs(c.wait)) + kRow('Paid twice', pc(M.twice), M.twice ? 'bad' : 'good')],
  bank:(c, M)=> ['The shop dies', kRow('Bank', 'has the money') + kRow('Shop', 'dead, nothing written', 'bad') + kRow('Phone', 'tries again') + kRow('Bank sees', c.pass ? 'p-5512 again' : 'a new payment', c.pass ? 'good' : 'bad') + kRow('Paid twice', pc(M.twice), M.twice ? 'bad' : 'good') + kRow('In a day', day(c, M.twice), M.twice ? 'bad' : 'good')],
  kinds:()=> ['Harmless to do twice?', kRow('Look at an order', 'yes', 'good') + kRow('Set the price to $40', 'yes', 'good') + kRow('Delete order 512', 'yes', 'good') + kRow('Add $40', 'no', 'bad') + kRow('Send a mail', 'no', 'bad')],
  sum:(c, M)=> ['The whole design', kRow('Phone', 'one number each time') + kRow('Shop', 'writes it down first') + kRow('Bank', 'gets it, too') + kRow('Paid twice', pc(M.twice), 'good') + kRow('Does not know', pc(M.unknown), 'good')],
};
SD_LIVE.idempotency = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['cdc', 'tries again'], ['up', 'takes the money'], ['fail', 'answer is lost']], slow:5,
  cards:(c, M)=> [{k:'twice', t:'Paid twice', v:M.twice, fmt:pc, tone:M.twice ? 'bad' : 'good'}, {k:'unknown', t:'Does not know', v:M.unknown, fmt:pc, tone:M.unknown > .001 ? 'bad' : 'good'}, {k:'p50', t:'Half paid in', v:M.p50, fmt:kMs, tone:''}, {k:'asks', t:'Tries for 100', v:M.asks*100, fmt:v=> String(Math.round(v)), tone:M.asks > 1.2 ? 'warm' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Payments', v=> kN(v) + '/s'], ['lossy', 'Answers', v=> v ? 'get lost, 3 in 100' : 'always arrive'], ['tries', 'The phone tries', v=> v > 1 ? `up to ${v} times` : 'once'], [c=> c.tries > 1 ? c.wait : null, 'It tries again after', kMs], ['key', 'A payment', v=> v ? 'has a number' : 'has no number'], [c=> c.key ? c.claim : null, 'The number is written down', v=> v ? 'before the bank' : 'after the bank'], ['die', 'The shop', v=> v ? 'dies now and then' : 'never dies'], ['pass', 'The bank', v=> v ? 'gets the number, too' : 'knows no number']], [['Paid twice', M=> M.twice, pc, true], ['Does not know', M=> M.unknown, pc, true]]),
  operate:{
    start:{lossy:1, die:1}, rps:[5, 100], rate:'Payments', panels:[['twice', 'Paid twice'], ['race', 'Same moment'], ['bank', 'The shop dies'], ['kinds', 'What is harmless']],
    segs:[{k:'tries', t:'The phone tries', o:[[1, 'Once'], [4, 'Up to 4 times']]}, {k:'wait', t:'It tries again after', when:S=> S.tries > 1, o:[[200, '0.2 s'], [3000, '3 s']]}, {k:'key', t:'A payment', o:[[0, 'Has no number'], [1, 'Has a number']]}, {k:'claim', t:'The number is written', when:S=> S.key, o:[[0, 'After the bank'], [1, 'Before the bank']]}, {k:'pass', t:'The bank', when:S=> S.key, o:[[0, 'Knows no number'], [1, 'Gets it, too']]}],
    fix(c){ if(!c.key){ c.claim = 0; c.pass = 0; } return c; },
    why(c, M){
      if(c.tries===1) return `The money is taken, but the answer is lost. **${pc(M.unknown)}** of people do not know if they have paid. Many will press the button again.`;
      if(!c.key) return `The phone tries again, and for the shop that is a new payment. **${day(c, M.twice)}** people a day pay twice.`;
      if(M.twice > .01) return `The phone tries again after ${kMs(c.wait)}, while the first try is still at the bank. The number is not written down yet, so the shop asks the bank a second time. **${pc(M.twice)}** pay twice.`;
      if(M.twice > 0) return `The shop dies right after the bank took the money, before it can write that down. The next try looks new. **${pc(M.twice)}** pay twice.`;
      return `Tries are repeated, ${Math.round(M.asks*100)} for 100 payments. Every payment is taken **once**.`;
    },
    goals:[
      {text:'Let everybody **know** if they have paid.', test:(c, M)=> c.lossy===1 && M.unknown < .001, win:'Try until there is an answer. But what does that cost?'},
      {text:'Bring double payments **under 1%**.', test:(c, M)=> c.lossy===1 && M.unknown < .001 && M.twice < .01, win:'The shop recognises the second try.'},
      {text:'Let **nobody** pay twice, even when the shop dies.', test:(c, M)=> c.die===1 && M.unknown < .001 && M.twice===0, win:'The number goes all the way to the one who takes the money.'}],
  },
};
}
