/* 14-payments.js: the live design "Payments". A line that breaks after the money has moved, and a shop that asks again. Ten thousand
   payments over a line that loses one message in a hundred are really tried, and the wrong ones are counted. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 60, BANK = 300, PLACES = 1500, LOSS = .01, PRICE = 40;
/* rps payments; again: the shop asks again when it hears nothing; key: each payment has a number; first: we write down what we are about to
   do before we do it; both: every sum is written twice, where it comes from and where it goes; tell: the shop is told later (webhook); check:
   every night our book is held against the bank's; n servers; slow: the bank is slow; cut: when the bank does not answer, stop asking */
const base = {rps:50, again:0, key:0, first:0, both:0, tell:0, check:0, n:1, slow:0, cut:0};
/* what goes wrong: the way there is lost, the way back is lost, or our server dies between the bank and our book */
const wrong = kKeep(({again, key, first, check})=>{
  const R = kRand(17), n = 20000; let twice = 0, open = 0, blind = 0;
  for(let i = 0; i < n; i++){ let moved = 0, sure = false, noted = false; for(let k = 0; k < (again ? 5 : 1) && !sure; k++){ if(R() < LOSS) continue; const did = key && moved; if(!did) moved++; const dies = R() < .002; if(!dies) noted = true; if(!dies && R() >= LOSS) sure = true; if(dies && R() < .5) break; /* the buyer has gone, nobody asks again */ } if(moved > 1) twice++; if(moved && !sure && !again) open++; if(moved && !noted && !first && !check) blind++; if(!moved) open++; }
  return {twice:twice/n, open:open/n, blind:blind/n};
});
const load = c=>{ const hold = (c.slow ? c.cut ? .3 : 8 : BANK/1000) + .02, use = c.rps*hold/(PLACES*c.n), X = wrong({again:c.again, key:c.key, first:c.first, check:c.check}); return Object.assign({hold, use, money:X.twice*c.rps*86400*PRICE}, X); };
const thin = c=> Math.max(1, Math.round(c.rps/30));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1; let S;
  return kPlay({n, rate:c.rps/z, seed, keep, look:90,
    setup(s){ S = s.st('app', Math.max(2, Math.round(PLACES*c.n/z))); if(keep && c.check){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'chk', 'book', 170, 'ask']; yield ['back', 'chk', 'book', 170, 'ask']; }); s.at(s.t + 1100, go); }; go(); } },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield ['take', S, 'u']; if(c.key){ yield ['go', 'app', 'key', 1, 'ask']; yield ['back', 'app', 'key', 1, 'ask']; } if(c.first){ yield ['go', 'app', 'book', 1, 'up']; yield 6; }
      const fail = c.slow && c.cut; if(!fail){ yield ['go', 'app', 'bank', 20, 'cdc']; yield c.slow ? 8000 : BANK - 60 + s.exp(20); yield ['back', 'app', 'bank', 20, 'cdc']; } else yield 2;
      yield ['go', 'app', 'book', 1, 'up']; yield 6; s.free(S); const lost = keep && s.R() < .06; yield ['back', 'u', 'app', RTT/2, lost ? 'fail' : 'res'];
      if(lost && c.again) s.side(function*(){ yield 260; yield ['go', 'u', 'app', 120, 'wait']; if(c.key){ yield ['go', 'app', 'key', 100, 'ask']; yield ['back', 'app', 'key', 100, 'ask']; } else { yield ['go', 'app', 'bank', 120, 'fail']; yield ['back', 'app', 'bank', 120, 'fail']; } yield ['back', 'u', 'app', 120]; });
      if(c.tell) s.side(function*(){ yield 200; yield ['go', 'book', 'tell', 130, 'up']; yield ['back', 'u', 'tell', 200, 'up']; });
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use}); if(L.use >= 1) return Object.assign(o, {stuck:true, come:c.rps, out:PLACES*c.n/L.hold, bad:0}); const q = kStats(run(c, 4000, 7, false), c.rps); return Object.assign(o, {p50:q.p50, p99:q.p99, bad:0}); });
const eur = v=> v >= 1e6 ? '$' + (v/1e6).toFixed(1) + ' million' : '$' + kN(v), of = v=> v < 5e-5 ? 'none' : v < .001 ? Math.round(v*1e4) + ' in 10,000' : Math.round(v*1000) + ' in 1,000';
function scene(c, tight){
  const N = [kPart('u', 'app', 'A shop', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('app', 'web', 'Payments', ...kAt(3.7, 0), Object.assign({n:Math.min(4, c.n)}, c.slow || M.use > .5 ? kLoad(M.use) : {tag:''})), kPart('bank', 'ext', 'The bank', ...kAt(8, -.4), c.slow ? {tag:tight ? '' : 'Answers in 8 s', state:'warm'} : {tag:''}), kPart('book', 'sql', c.both ? tight ? 'Book' : 'Book, two sides' : 'Our book', ...kAt(6.8, 2.3), {low:1, tag:''})); E.push(['u', 'app'], ['app', 'bank'], ['app', 'book']);
  if(c.key && !(tight && c.slow)){ N.push(kPart('key', 'cache', tight ? 'Numbers' : 'Known numbers', ...kAt(4, -2.6), {small:1, tag:''})); E.push(['app', 'key']); }
  if(c.tell){ N.push(kPart('tell', 'queue', tight ? 'News' : 'News for shops', ...kAt(2, 2.7), {low:1, small:1, tag:''})); E.push(['book', 'tell'], ['u', 'tell']); }
  if(c.check){ N.push(kPart('chk', 'cron', 'Night check', ...kAt(10.2, 1.8), {low:1, small:1, tag:''})); E.push(['chk', 'book']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> wrong(Object.assign({again:c.again, key:c.key, first:c.first, check:c.check}, o));
const PANELS = {
  one:(c, M)=> ['A lamp for $40', kRow('1 The shop asks', '$40, this card') + kRow('2 The bank moves it', '≈ 300 ms') + kRow('3 Our book', '“paid”') + kRow('4 The shop hears', 'after ' + kMs(M.p50)) + kRow('Payments', kN(c.rps) + '/s')],
  open:(c, M)=> ['The answer got lost', kRow('The bank', 'has moved $40', 'warm') + kRow('Our book', 'says “paid”') + kRow('The shop', 'has heard nothing', 'bad') + kRow('So it', c.again ? 'asks again' : 'does not know', c.again ? 'warm' : 'bad') + kRow('Happens to', '1 in 100') + kRow('Unclear for ever', of(M.open), M.open > .001 ? 'bad' : 'good')],
  twice:(c, M)=> ['Asking again', kBars([['No number', like(c, {again:1, key:0}).twice, of(like(c, {again:1, key:0}).twice), 'bad', !c.key], ['A number', like(c, {again:1, key:1}).twice, 'none', 'good', !!c.key]]) + kRow('Paid twice', c.key ? 'nobody' : eur(M.money) + ' a day', c.key ? 'good' : 'bad') + kRow('Number', '7781, from the shop') + kRow('Seen before?', c.key ? 'old answer again' : 'nobody looks', c.key ? 'good' : 'bad')],
  first:(c, M)=> ['We die right after the bank', kRow('Bank', 'has moved $40') + kRow('Our book', c.first ? '“about to ask”' : 'empty', c.first ? 'warm' : 'bad') + kRow('We come back', c.first ? 'see it is open' : 'know nothing', c.first ? 'good' : 'bad') + kRow('Then we ask', c.first ? '“what of 7781?”' : 'nobody', c.first ? 'good' : 'bad') + kRow('Money nobody knows', of(M.blind), M.blind ? 'bad' : 'good')],
  both:(c, M)=> ['Every sum stands twice', kRow('Buyer’s card', '− 40.00') + kRow('The shop', '+ 38.80') + kRow('Our fee', '+ 1.20') + kRow('Together', '0.00', 'good') + kRow('Changed', 'never, only added to', 'good') + kRow('A refund is', 'three new lines')],
  slow:(c, M)=> ['The bank is slow', kRow('It answers after', '8 s', 'bad') + kRow('Payments', kN(c.rps) + '/s') + kRow('Places held', kN(Math.min(PLACES*c.n, c.rps*M.hold)) + ' of ' + kN(PLACES*c.n), M.use >= 1 ? 'bad' : 'good') + kRow('So we', c.cut ? 'say “try later”' : 'wait with it', c.cut ? 'good' : 'bad') + kRow('Others', M.use >= 1 ? 'stand still as well' : 'go through', M.use >= 1 ? 'bad' : 'good')],
  tell:(c, M)=> ['How does the shop hear of it?', kRow('It waits for us', 'may break off', 'warm') + kRow('We tell it', 'until it says yes', 'good') + kRow('Written with', 'the payment itself', 'good') + kRow('Twice?', 'same number, skipped') + kRow('Unclear for ever', 'none', 'good')],
  check:(c, M)=> ['Our book against the bank’s', kRow('In both', kN(Math.round(c.rps*86400*.99997/1e3)*1e3), 'good') + kRow('Only at the bank', kN(c.rps*86400*.00002), 'warm') + kRow('Only with us', kN(c.rps*86400*.00001), 'warm') + kRow('Sums differ', '0', 'good') + kRow('Each is', 'looked at by a person')],
  sum:(c, M)=> ['The whole design', kRow('Payments', kN(c.rps) + '/s') + kRow('Half done in', M.stuck ? 'no limit' : kMs(M.p50), 'good') + kRow('Paid twice', of(M.twice), 'good') + kRow('Unclear for ever', of(M.open), 'good') + kRow('Money nobody knows', of(M.blind), 'good') + kRow('May break', 'any server or line', 'good')],
};
SD_LIVE.payments = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:4, thin, legend:[['cdc', 'the bank'], ['up', 'into our book'], ['fail', 'lost, or twice'], ['ask', 'seen before?']], warm:c=> c.slow && !c.cut ? 7000 : 700,
  cards:(c, M)=> [{k:'p50', t:'Half done in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck || M.p50 > 2000 ? 'bad' : ''}, {k:'twice', t:'Paid twice', v:M.twice, fmt:of, tone:M.twice > 5e-5 ? 'bad' : 'good'}, {k:'open', t:'Nobody knows', v:c.tell ? 0 : Math.max(M.open, M.blind), fmt:of, tone:!c.tell && Math.max(M.open, M.blind) > 5e-5 ? 'bad' : 'good'}, {k:'busy', t:'Places taken', v:M.use, fmt:kPct, tone:M.use >= 1 ? 'bad' : M.use > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Payments', v=> kN(v) + '/s'], ['again', 'The shop hears nothing', v=> v ? 'and asks again' : 'and gives up'], ['key', 'Each payment', v=> v ? 'has a number' : 'has none'], ['first', 'Before asking the bank', v=> v ? 'we write it down' : 'we do nothing'], ['both', 'A sum is written', v=> v ? 'twice, from and to' : 'once'], ['n', 'Servers'], ['slow', 'The bank answers after', v=> v ? '8 s' : '0.3 s'], ['cut', 'A bank that hangs', v=> v ? 'is left alone for a while' : 'is waited for'], ['tell', 'The shop', v=> v ? 'is told until it says yes' : 'hears it once'], ['check', 'At night', v=> v ? 'both books are compared' : 'nothing']], [['Half done in', M=> M.stuck ? null : M.p50, kMs, true], ['Places taken', M=> M.use, kPct, true], ['Paid twice', M=> M.twice, of, true], ['Unclear for ever', M=> M.open, of, true], ['Money nobody knows', M=> M.blind, of, true]]),
  operate:{
    start:{rps:2000, n:1, again:1, slow:0}, rps:[10, 10000], rate:'Payments', panels:[['twice', 'Paid twice'], ['first', 'A crash'], ['slow', 'A slow bank'], ['tell', 'The shop']],
    counts:[{k:'n', t:'Servers', kind:'web', min:1, max:12, all:1}],
    segs:[{k:'again', t:'The shop hears nothing', o:[[0, 'Gives up'], [1, 'Asks again']]}, {k:'key', t:'Each payment', o:[[0, 'No number'], [1, 'Has a number']]}, {k:'first', t:'Before asking the bank', o:[[0, 'Nothing'], [1, 'Write it down']]}, {k:'slow', t:'The bank', o:[[0, 'Works'], [1, 'Takes 8 s']]}, {k:'cut', t:'A bank that hangs', o:[[0, 'Wait for it'], [1, 'Leave it alone']]}],
    why(c, M){
      if(M.stuck) return c.slow ? `Each payment waits **eight seconds** for the bank and holds a place. ${kN(c.rps)} a second need ${kN(c.rps*M.hold)} places, and there are ${kN(PLACES*c.n)}. Now other banks cannot be reached either.` : `${kN(c.rps)} payments a second hold ${kN(c.rps*M.hold)} places. There are ${kN(PLACES*c.n)}, so add servers.`;
      if(M.twice > 5e-5) return `When the answer is lost, the shop asks again, and you pay again: **${of(M.twice)}**. That is ${eur(M.money)} a day taken from people who bought one lamp.`;
      if(M.open > .001) return `The shop hears nothing in 1 of 100 cases and gives up. Did the buyer pay? **Nobody can say.**`;
      if(M.blind) return `Now and then a server dies after the bank has paid and before you wrote it down: **${of(M.blind)}**. Money moved, and your book is empty.`;
      return `Half of the payments are done in **${kMs(M.p50)}**. Nobody pays twice, and every cent stands in the book${c.slow ? ', though this bank gets a "try later"' : ''}.`;
    },
    goals:[
      {text:'Let the shop **ask again** without anybody paying twice.', test:(c, M)=> c.again && M.twice < 5e-5 && !M.stuck, win:'The number makes two questions one payment.'},
      {text:'Know about **every cent**, even when a server dies in the middle.', test:(c, M)=> c.again && M.twice < 5e-5 && !M.blind && !M.stuck, win:'What you wrote down before, you can finish afterwards.'},
      {text:'The bank takes **eight seconds**. Keep the others going.', test:(c, M)=> c.slow && c.rps >= 1900 && !M.stuck, win:'A quick "try later" is better than standing still together.'},
    ],
  },
};
}
