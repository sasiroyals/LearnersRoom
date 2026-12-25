/* 14-saga.js: the live chapter "Sagas". A trip is a flight, a hotel, a car and a payment, each at another company. The last step can
   fail, and the sim follows every trip to see what is left over. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 40, STEP = {flight:['Flight', 60], hotel:['Hotel', 80], car:['Car', 40], pay:['Payment', 120]}, NO = {pay:.08, car:.02}, UNDO = 40, UNFAIL = .1, DIES = 1/200, BACK = 2000;
/* no: payments and cars are refused now and then; undo: what is done is undone; again: a failed undo is tried until it works;
   first: the payment is checked first; die: the trip service dies now and then; save: it writes down every step */
const base = {rps:40, no:0, undo:0, again:0, first:0, die:0, save:0};
const order = c=> c.first ? ['pay', 'flight', 'hotel', 'car'] : ['flight', 'hotel', 'car', 'pay'];
function run(c, n, seed, keep = true){
  let S = {};
  return kPlay({n, rate:c.rps, seed, keep, look:16, setup(s){ Object.keys(STEP).forEach(k=>{ S[k] = s.st(k, W); }); },
    *make(r, s){
      const has = []; r.undone = 0; let told = 0; yield ['go', 'u', 'trip', RTT/2]; const O = order(c), at = c.die && s.R() < DIES ? 1 + Math.floor(s.R()*3) : -1;
      for(let i = 0; i < O.length; i++){
        const k = O[i], ok = !(c.no && NO[k] && s.R() < NO[k]);
        if(i===at){ r.died = 1; if(!c.save){ r.left = has.length; r.bad = 1; yield ['back', 'u', 'trip', RTT/2, 'fail']; return; } yield BACK; }
        yield ['go', 'trip', k, 4, 'up']; yield ['in', S[k], s.exp(STEP[k][1])*.5 + STEP[k][1]*.5, 'trip', 'up']; yield ['back', 'trip', k, 4, ok ? 'res' : 'fail'];
        if(ok){ has.push(k); continue; }
        r.no = 1; r.when = i;
        if(!c.undo){ r.left = has.length; break; }
        const t = s.t; for(const u of has.slice().reverse()){ for(let q = 0; q < 20; q++){ yield ['go', 'trip', u, 4, 'cdc']; yield ['in', S[u], UNDO, 'trip', 'cdc']; r.undone++; const bad = s.R() < UNFAIL; yield ['back', 'trip', u, 4, bad ? 'fail' : 'cdc']; if(!bad) break; if(!c.again){ r.left = (r.left || 0) + 1; break; } } } r.undoing = s.t - t; break;
      }
      yield ['back', 'u', 'trip', RTT/2, r.no ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{ const q = run(c, 12000, 7, false).filter(r=> !r.bg), n = q.length, f = g=> q.filter(g).length/n, no = q.filter(r=> r.no && r.undoing); return Object.assign(kStats(q.filter(r=> !r.no && !r.died || r.died), c.rps), {left:f(r=> r.left), no:f(r=> r.no), undone:q.reduce((s, r)=> s + r.undone, 0)/n, undoing:no.length ? no.reduce((s, r)=> s + r.undoing, 0)/no.length : 0, ok:f(r=> !r.no && !r.bad)}); });
function scene(c, tight){
  const N = [kPart('u', 'client', 'Travellers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const P = {flight:[5.6, -4.4], hotel:[8, -2.4], car:[8, 1], pay:[5.4, 2.6]};
  N.push(kPart('trip', 'app', tight ? 'Trips' : 'Trip service', ...kAt(3.6, -.9), c.die ? {state:c.save ? 'ok' : 'warm', tag:tight ? '' : c.save ? 'Writes it down' : 'Dies now and then'} : {})); E.push(['u', 'trip']);
  Object.entries(P).forEach(([k, [x, y]])=>{ const i = order(c).indexOf(k) + 1; N.push(kPart(k, 'ext', `${i}. ${STEP[k][0]}`, ...kAt(x, y), Object.assign({small:1, low:y > 0 ? 1 : 0}, k==='pay' && c.no ? {state:'warm', tag:tight ? '' : '8 in 100 refused'} : {}))); E.push(['trip', k]); });
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pc = v=> v > 0 && v < .1 ? (v*100).toFixed(v < .001 ? 2 : 1) + '%' : kPct(v);
const PANELS = {
  steps:(c, M)=> ['One trip, four companies', order(c).map((k, i)=> kRow(`${i + 1}. ${STEP[k][0]}`, c.no && NO[k] ? `${Math.round(NO[k]*100)} in 100 say no` : kMs(STEP[k][1]), c.no && NO[k] ? 'bad' : '')).join('') + kRow('Trip booked after', kMs(M.p50))],
  left:(c, M)=> ['Paid or not, what is left?', kRow('Payment refused', '8 in 100') + kRow('Flight, hotel, car', c.undo ? 'given back' : 'still booked', c.undo ? 'good' : 'bad') + kRow('Trips with leftovers', pc(M.left), M.left ? 'bad' : 'good') + kRow('In a day', kN(M.left*c.rps*86400), M.left ? 'bad' : 'good')],
  undo:(c, M)=> ['Backwards', kRow('Payment', 'says no', 'bad') + kRow('Car', 'given back') + kRow('Hotel', 'given back') + kRow('Flight', 'given back') + kRow('One undo in ten fails', c.again ? 'try until it works' : 'and is forgotten', c.again ? 'good' : 'bad') + kRow('Trips with leftovers', pc(M.left), M.left ? 'bad' : 'good')],
  first:(c)=> ['What goes first?', kBars([['Payment last', 0], ['Payment first', 1]].map(([t, first])=>{ const X = like(c, {first}); return [t, X.undone, Math.round(X.undone*100) + ' undos', first ? 'good' : '', c.first===first]; })) + kRow('For', '100 trips') + kRow('Who says no most?', 'the payment') + kRow('Then nothing', 'has to be undone', 'good')],
  die:(c, M)=> ['It dies in the middle', kRow('Step 1, done', c.save ? 'written down' : 'only in its head', c.save ? 'good' : 'bad') + kRow('Step 2, done', c.save ? 'written down' : 'only in its head', c.save ? 'good' : 'bad') + kRow('It dies', 'one trip in 200') + kRow('Then', c.save ? `goes on after ${kMs(BACK)}` : 'nobody knows', c.save ? 'good' : 'bad') + kRow('Trips with leftovers', pc(M.left), M.left ? 'bad' : 'good')],
  seen:(c, M)=> ['Others can look in', kRow('Your hotel room', 'is taken') + kRow('Your payment', 'says no') + kRow('Room is free again after', kMs(like(c, {first:0}).undoing)) + kRow('Somebody saw', '“no rooms left”', 'bad') + kRow('In one database', 'nobody would see it')],
  sum:(c, M)=> ['The whole design', kRow('Each step', 'has an undo') + kRow('Who often says no', 'goes first') + kRow('An undo fails', 'try until it works') + kRow('The service dies', 'read on in the notes') + kRow('Leftovers', pc(M.left), 'good')],
};
SD_LIVE.saga = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'does a step'], ['cdc', 'undoes it'], ['fail', 'no']], slow:4,
  cards:(c, M)=> [{k:'left', t:'Trips with leftovers', v:M.left, fmt:pc, tone:M.left ? 'bad' : 'good'}, {k:'no', t:'Trips refused', v:M.no, fmt:pc, tone:''}, {k:'undone', t:'Undos for 100 trips', v:M.undone*100, fmt:v=> String(Math.round(v)), tone:M.undone > .1 ? 'warm' : ''}, {k:'p50', t:'Half booked in', v:M.p50, fmt:kMs, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Trips', v=> kN(v) + '/s'], ['no', 'Payments and cars', v=> v ? 'are refused now and then' : 'always work'], ['undo', 'After a no', v=> v ? 'the rest is given back' : 'the rest stays booked'], [c=> c.undo ? c.again : null, 'An undo that fails', v=> v ? 'is tried again' : 'is forgotten'], ['first', 'The payment', v=> v ? 'goes first' : 'goes last'], ['die', 'The trip service', v=> v ? 'dies now and then' : 'never dies'], ['save', 'Its steps', v=> v ? 'are written down' : 'are in its memory']], [['Trips with leftovers', M=> M.left, pc, true], ['Undos for 100 trips', M=> M.undone*100, v=> String(Math.round(v)), true]]),
  operate:{
    start:{no:1, die:1}, rps:[5, 100], rate:'Trips', panels:[['steps', 'The steps'], ['left', 'Leftovers'], ['first', 'The order']],
    segs:[{k:'undo', t:'After a no', o:[[0, 'Leave the rest'], [1, 'Give it back']]}, {k:'again', t:'An undo that fails', when:S=> S.undo, o:[[0, 'Forget it'], [1, 'Try again']]}, {k:'first', t:'The payment goes', o:[[0, 'Last'], [1, 'First']]}, {k:'save', t:'The service', o:[[0, 'Remembers its steps'], [1, 'Writes them down']]}],
    why(c, M){
      if(!c.undo) return `When the payment says no, flight, hotel and car stay booked. **${pc(M.left)}** of the trips leave something behind.`;
      if(M.left > 0) return !c.again && !c.save ? `Two holes are left: one undo in ten fails, and the service dies in the middle of one trip in 200. **${pc(M.left)}** still leave something.` : !c.again ? `One undo in ten fails and is forgotten. **${pc(M.left)}** of trips leave something behind.` : `The service dies in the middle and forgets what it had booked. **${pc(M.left)}** of trips leave something behind.`;
      return `Every trip ends in one of two ways: all of it, or none of it. ${c.first ? `With the payment first there are only **${Math.round(M.undone*100)}** undos for 100 trips.` : `It takes **${Math.round(M.undone*100)}** undos for 100 trips.`}`;
    },
    goals:[
      {text:'Bring leftovers **under 2%**.', test:(c, M)=> M.left < .02, win:'Every step needs a way back.'},
      {text:'Leave **nothing** behind, though the service dies.', test:(c, M)=> c.die===1 && M.left===0, win:'Write it down, and try until it works.'},
      {text:'And need **fewer than 10** undos for 100 trips.', test:(c, M)=> M.left===0 && M.undone < .1, win:'Ask the one who often says no first.'}],
  },
};
}
