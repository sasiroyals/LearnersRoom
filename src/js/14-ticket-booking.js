/* 14-ticket-booking.js: the live design "Ticket booking". Fifty thousand different seats and a million people in the same minute.
   Who wants which seat is drawn at random but fairly, and played out: that is where the clashes come from. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const SEATS = 50000, ONE = 2000, DB = 10, MAP = 10, RTT = 40, DOOR = 200000, PAY = .7, VISIT = 300, WORK = 6;   /* one database server books this often in a second; requests in a visit, mostly the map of seats; what the waiting room can take; who pays in the end; seconds a visit takes; writes for each booking: hold, order, payment, ticket, seat, map */
/* fans who come in the first minute; hold: minutes a seat is kept (0: until paid, as a lock on the row); room: only this many are let in at once (0: everybody);
   map: the map of seats is a copy, seconds old (0: always asked anew); pick: the shop picks the seat; dup: a click counts once */
const base = {rps:600, seats:0, lock:0, hold:0, room:0, map:0, pick:0, dup:0};
/* people pick a seat among those that look free; everybody likes the front. How often is it already taken? One thousand people at a time look at the same picture. */
const clash = kKeep(({n, pick})=>{ if(pick) return {tries:1, no:0}; const R = kRand(9), FREE = 5000, crowd = Math.min(5000, Math.max(1, Math.round(n))); const taken = new Uint8Array(FREE); let tries = 0, no = 0; for(let i = 0; i < crowd; i++){ for(let a = 0; a < 30; a++){ const s = Math.floor(Math.pow(R(), 2)*FREE); tries++; if(!taken[s]){ taken[s] = 1; break; } no++; } } return {tries:tries/crowd, no:no/tries}; });
const load = c=>{ const inRate = c.room ? Math.min(c.rps, c.room/VISIT) : c.rps, K = clash({n:Math.min(5000, inRate*(c.map || 1)), pick:c.pick}), books = inRate*K.tries, reads = c.map ? 0 : inRate*MAP, asks = books*WORK + reads/5, use = asks/ONE, door = c.room ? c.rps*4 : 0;
  const twice = c.lock ? 0 : 1 - Math.exp(-inRate*.02*K.no), wait = c.room && c.rps > inRate ? (c.rps*60 - c.room)/inRate/60 : 0, dur = SEATS/(inRate*PAY)/60; return {inRate, K, books, reads, asks, use, door, twice, wait, dur, waiting:Math.max(0, c.rps*60 - c.room)}; };
const thin = c=> Math.max(1, Math.round(c.rps/60));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1, M = load(c); let S;
  return kPlay({n, rate:c.rps/z, seed, keep, look:80,
    setup(s){ S = s.st('db', DB); if(!keep) return; if(c.hold){ const g = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'swp', 'db', 170, 'cdc']; }); s.at(s.t + 900, g); }; g(); } if(c.map){ const g = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'db', 'map', 200, 'cdc']; }); s.at(s.t + 600, g); }; g(); } },
    *make(r, s){
      const to = c.room ? 'room' : 'app'; yield ['go', 'u', to, RTT/2];
      if(c.room){ yield 1; if(s.R() > M.inRate/c.rps && (!keep || s.R() < .85)){ yield ['back', 'u', 'room', RTT/2, 'wait']; r.no = 1; return; } yield ['go', 'room', 'app', 2]; }
      yield 2; if(c.map && keep){ yield ['go', 'app', 'map', 1, 'ask']; yield ['back', 'app', 'map', 1, 'ask']; }
      yield ['go', 'app', 'db', .5, 'up']; yield ['in', S, s.exp(DB/ONE*1000*(M.asks/Math.max(1, M.inRate)))*(keep ? z*M.inRate/c.rps : 1), 'app', 'up']; const no = s.R() < M.K.no; yield ['back', 'app', 'db', .5, no ? 'fail' : 'res']; if(c.room) yield ['back', 'room', 'app', 1, no ? 'fail' : 'res']; yield ['back', 'u', to, RTT/2, no ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use, bad:L.K.no}); if(L.use >= 1) return Object.assign(o, {stuck:true, come:L.asks, out:ONE}); const q = kStats(run(Object.assign({}, c, {rps:L.inRate, room:0}), 5000, 7, false), L.inRate); return Object.assign(o, {p50:q.p50, p99:q.p99}); });
const mins = v=> v < 1 ? 'under 1 min' : v < 120 ? Math.round(v) + ' min' : (v/60).toFixed(0) + ' h';
function scene(c, tight){
  const N = [kPart('u', 'client', 'Fans', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), a = c.room ? 5 : 3.6, b = c.room ? 8 : 7.4;
  if(c.room){ N.push(kPart('room', 'gateway', tight ? 'Waiting' : 'Waiting room', ...kAt(2.5, 0), M.waiting ? {tag:kN(M.waiting) + ' wait', state:'warm', n:2} : {tag:'', n:2})); E.push(['u', 'room'], ['room', 'app']); } else E.push(['u', 'app']);
  N.push(kPart('app', 'app', 'Booking', ...kAt(a, 0), {n:4, tag:''}), kPart('db', 'sql', 'Seats', ...kAt(b, 0), kLoad(M.use))); E.push(['app', 'db']);
  if(c.map){ N.push(kPart('map', 'cache', tight ? 'Map' : 'Map of seats', ...kAt(a + .6, -2.5), {small:1, tag:''})); E.push(['app', 'map'], ['db', 'map']); }
  if(c.hold){ N.push(kPart('swp', 'cron', tight ? 'Clock' : 'Frees seats', ...kAt(b - .3, 2.6), {low:1, small:1, tag:''})); E.push(['swp', 'db']); }
  if(c.dup){ N.push(kPart('pay', 'ext', 'Bank', ...kAt(a - .3, 2.6), {low:1, small:1, tag:''})); E.push(['app', 'pay']); }
  return {nodes:N, edges:E};
}
const hallDots = (n, no)=> kRow('In the hall', '50,000 seats') + kRow('Click on one picture', kN(n) + ' people') + kRow('Clicks that hear no', kPct(no), no > .2 ? 'bad' : no > .05 ? 'warm' : 'good');
const PANELS = {
  one:(c, M)=> ['Booking a seat', kRow('Fans', kN(c.rps) + '/s') + kRow('One click', 'row 4, seat 12') + kRow('Bookings', kN(M.books) + '/s') + kRow('Map of seats read', kN(M.reads) + '/s') + kRow('Seats database', kPct(M.use) + ' busy', M.use > .8 ? 'bad' : 'good')],
  twice:(c, M)=> ['Row 4, seat 12', kRow('Ann looks', 'free') + kRow('Ben looks', 'free') + kRow('Ann writes', 'mine') + kRow('Ben writes', c.lock ? '“only if free”: no' : 'mine', c.lock ? 'good' : 'bad') + kRow('At the door', c.lock ? 'one of them' : 'two people', c.lock ? 'good' : 'bad')],
  hold:(c, M)=> ['While you pay', kRow('Your seat', c.hold ? 'is written as held' : 'row locked') + kRow('Lines in use', c.hold ? 'none' : kN(M.inRate*180), c.hold ? 'good' : 'bad') + kRow('The database has', '500') + kRow('Phone dies', c.hold ? 'free after ' + c.hold + ' min' : 'still locked', c.hold ? 'good' : 'bad') + kRow('Never pay', '3 in 10')],
  rush:(c, M)=> ['Ten o’clock', kBars([['Fans', c.rps, kN(c.rps) + '/s', M.use >= 1 ? 'bad' : ''], ['It can take', ONE/WORK, kN(ONE/WORK) + '/s']]) + kRow('In the first minute', kN(c.rps*60)) + kRow('Seats', kN(SEATS)) + kRow('Seats database gets', kN(M.asks) + '/s', M.use >= 1 ? 'bad' : 'good') + kRow('Go home without', kPct(Math.max(0, 1 - SEATS/(c.rps*60))))],
  room:(c, M)=> ['The waiting room', kRow('Come', kN(c.rps) + '/s') + kRow('Are let in', kN(M.inRate) + '/s', 'good') + kRow('Inside at once', c.room ? kN(c.room) : 'everybody', c.room ? 'good' : 'bad') + kRow('Wait outside', kN(M.waiting), M.waiting ? 'warm' : '') + kRow('Sold out after', mins(M.dur)) + kRow('Seats database', kPct(M.use) + ' busy', M.use >= 1 ? 'bad' : 'good')],
  map:(c, M)=> ['The map of seats', kBars([['Asked anew', M.inRate*MAP, kN(M.inRate*MAP) + '/s', '', !c.map], ['A copy', 1, c.map ? 'one every ' + c.map + ' s' : 'one a second', 'good', !!c.map]]) + kRow('Seats database', kPct(M.use) + ' busy', M.use > .8 ? 'bad' : 'good') + kRow('The picture is', c.map ? c.map + ' s old' : 'fresh') + kRow('Clicks that hear no', kPct(M.K.no), M.K.no > .2 ? 'bad' : 'warm')],
  pick:(c, M)=> ['Everybody loves the front', hallDots(Math.min(5000, M.inRate*(c.map || 1)), M.K.no) + kRow('Clicks for one seat', M.K.tries.toFixed(1), M.K.tries > 1.2 ? 'bad' : 'good') + kRow('Who picks', c.pick ? 'the shop: best free' : 'you do')],
  dup:(c, M)=> ['You press “pay” twice', kRow('First click', 'order 71, €80') + kRow('Second click', 'order 71 again') + kRow('The bank hears', c.dup ? 'once' : 'twice', c.dup ? 'good' : 'bad') + kRow('Paid too late?', c.dup ? 'money goes back' : 'seat is gone, money too', c.dup ? 'good' : 'bad')],
  fair:(c, M)=> ['How many inside?', kBars([[5000, '5,000'], [20000, '20,000'], [100000, '100,000']].map(([r, t])=>{ const L = load(Object.assign({}, c, {room:r})); return [t, L.use, L.use >= 1 ? 'too much' : 'sold in ' + mins(L.dur), L.use >= 1 ? 'bad' : '', r===c.room]; })) + kRow('Database busy', kPct(M.use), 'good') + kRow('Who goes in next', 'drawn by lot')],
  sum:(c, M)=> ['The whole design', kRow('Fans', kN(c.rps) + '/s') + kRow('Let in', kN(M.inRate) + '/s') + kRow('Same seat twice', M.twice > .001 ? 'yes' : 'never', M.twice > .001 ? 'bad' : 'good') + kRow('Seats database', kPct(M.use) + ' busy', 'good') + kRow('Sold out after', mins(M.dur), 'good') + kRow('Clicks that hear no', kPct(M.K.no), 'good')],
};
SD_LIVE['ticket-booking'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:7, thin, legend:[['wait', 'please wait'], ['up', 'wants this seat'], ['fail', 'taken'], ['cdc', 'copied, freed']], warm:()=> 500,
  cards:(c, M)=> [{k:'rps', t:'Fans', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'in', t:'Let in', v:M.inRate, fmt:v=> kN(v) + '/s', tone:M.use >= 1 ? 'bad' : 'good'}, {k:'no', t:'Seat was taken', v:M.K.no, fmt:v=> kPct(v) + ' of clicks', tone:M.K.no > .2 ? 'bad' : M.K.no > .05 ? 'warm' : 'good'}, {k:'busy', t:'Seats database', v:M.use, fmt:v=> v > 9 ? 'swamped' : kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : M.use > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Fans', v=> kN(v) + '/s'], ['lock', 'A seat is taken', v=> v ? 'only if it is free' : 'by the last to write'], ['hold', 'While you pay', v=> v ? 'held for ' + v + ' min' : 'the row is locked'], ['room', 'Inside at once', v=> v ? kN(v) : 'everybody'], ['map', 'Map of seats', v=> v ? 'a copy, ' + v + ' s old' : 'asked anew'], ['pick', 'Who picks the seat', v=> v ? 'the shop' : 'you'], ['dup', 'Two clicks on “pay”', v=> v ? 'count once' : 'count twice']], [['Let in', M=> M.inRate, v=> kN(v) + '/s', false], ['Seats database gets', M=> M.asks, v=> kN(v) + '/s', true], ['Seats database', M=> M.use, v=> kPct(v) + ' busy', true], ['Seat was taken', M=> M.K.no, kPct, true], ['Sold out after', M=> M.dur, mins, true]]),
  operate:{
    start:{rps:15000, lock:1, hold:10}, rps:[100, 40000], rate:'Fans', panels:[['rush', 'Ten o’clock'], ['room', 'Waiting room'], ['map', 'The map'], ['pick', 'The front']],
    segs:[{k:'room', t:'Inside at once', o:[[0, 'All'], [5000, '5,000'], [20000, '20,000'], [100000, '100,000']]}, {k:'map', t:'Map of seats', o:[[0, 'Asked anew'], [2, '2 s old'], [20, '20 s old']]}, {k:'pick', t:'Who picks the seat', o:[[0, 'You do'], [1, 'The shop']]}, {k:'lock', t:'A seat is taken', o:[[0, 'By the last'], [1, 'If still free']]}],
    why(c, M){
      if(!c.lock) return `Two people see the same free chair, and both write their name on it. **The last one to write wins**, and both have a ticket.`;
      if(M.stuck) return `The seats database gets **${kN(M.asks)} questions a second** and can do ${kN(ONE)}. ${c.room ? 'Let fewer in.' : 'Nobody books anything. Let people wait outside.'}`;
      if(M.K.no > .2) return `**${kPct(M.K.no)} of all clicks** hit a chair somebody else has just taken. ${kN(M.inRate*(c.map || 1))} people look at the same picture, and all of them love the front.`;
      return `**${kN(M.inRate)} fans a second** go in, ${M.waiting ? kN(M.waiting) + ' wait outside, and ' : ''}the hall is sold out after ${mins(M.dur)}. No chair is sold twice.`;
    },
    goals:[
      {text:'Stand **15,000 fans a second**, without selling a chair twice.', test:(c, M)=> c.rps >= 14700 && c.lock && !M.stuck, win:'Wait outside in peace, instead of all pushing at the counter.'},
      {text:'Let at most **1 in 20** clicks hit a taken chair.', test:(c, M)=> c.rps >= 14700 && c.lock && !M.stuck && M.K.no <= .05, win:'The shop gives you the best free chair. Nobody runs for the same one.'},
      {text:'Be **sold out within half an hour**, with the database at most 60% busy.', test:(c, M)=> c.rps >= 14700 && c.lock && !M.stuck && M.K.no <= .05 && M.dur <= 30 && M.use <= .6, win:'As many inside as the counter can serve, and no more.'},
    ],
  },
};
}
