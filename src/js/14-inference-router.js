/* 14-inference-router.js: the live design "Inference router". Costly machines and answers of very different lengths. Who waits, and how long, is
   played out request by request on a smaller copy of the same system (at most 20 servers, with the same share of work). */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRand, kRow } from './13u-live-kit.js';
{
const WORDS = 300, ALONE = 75, PRICE = 2500, EASY = .7, SMALLER = 8, FIRST = .3, DIES = 6;   /* words in an answer, on average; words a second if a server has only one to write; dollars for a server in a month; questions a small model can answer, and how many times cheaper it is; s until the first word; servers that die in a month */
/* rps questions a second; seats: answers a server writes at once; n: servers; way: turn (one after the other) | free (to the one with most room); small: easy questions go to a small model;
   limit: no more than there is room for; dead: a server dies; go: another one writes on */
const base = {rps:.2, seats:1, n:6, way:'turn', small:0, limit:0, dead:0, go:0};
/* each one gets slower the more there are, but all together get far quicker */
const pace = seats=> ALONE/(1 + (seats - 1)/31), time = seats=> WORDS/pace(seats);
const wait = kKeep(({use, seats, n, way})=>{ const R = kRand(6), T = time(seats), S = Array.from({length:n}, ()=>({busy:[], line:[]})), rate = use*n*seats/T, W = []; let t = 0;
  const flush = (s, now)=>{ s.busy.sort((a, b)=> a - b); while(s.busy.length && s.busy[0] <= now){ const e = s.busy.shift(); if(s.line.length){ const q = s.line.shift(); W.push(e - q.t); s.busy.push(e + q.d); s.busy.sort((a, b)=> a - b); } } };
  const N = Math.min(14000, Math.max(3000, 70*n*seats)); for(let i = 0; i < N; i++){ t += -Math.log(1 - R())/rate; const d = -Math.log(1 - R())*T; let s; if(way==='turn') s = S[i%n]; else { S.forEach(x=> flush(x, t)); s = S.reduce((a, b)=> b.busy.length + b.line.length < a.busy.length + a.line.length ? b : a); } flush(s, t); if(s.busy.length < seats){ s.busy.push(t + d); W.push(0); } else s.line.push({t, d}); }
  const A = W.slice(Math.floor(W.length*.2)).sort((a, b)=> a - b), at = p=> A[Math.floor(p*(A.length - 1))] || 0; return {mid:at(.5), worst:at(.99), some:A.filter(v=> v > .1).length/A.length}; });
const load = c=>{ const T = time(c.seats), big = c.rps*(c.small ? 1 - EASY : 1), n = c.n - (c.dead ? 1 : 0), need = big*T/c.seats, raw = need/n, no = c.limit && raw > .95 ? 1 - .95/raw : 0, use = raw*(1 - no), little = c.small ? Math.max(1, Math.ceil(c.rps*EASY*T/c.seats/SMALLER/.7)) : 0;
  return {T, need, raw, use, no:no*(c.small ? 1 - EASY : 1), little, cost:(c.n + little)*PRICE, running:Math.min(big*T*(1 - no), n*c.seats), pace:pace(c.seats), cut:c.dead && !c.go ? Math.min(c.seats, big*T/c.n) : 0}; };
const thin = c=> Math.max(1, Math.round(c.rps/7));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1, M = load(c); let S;
  return kPlay({n, rate:c.rps/z*6, seed, keep, look:60, even:c.rps < 100 ? 0 : 1,
    setup(s){ S = s.st('gpu', Math.max(1, Math.round(M.running/Math.max(.01, M.use)/z))); },
    *make(r, s){
      yield ['go', 'u', 'rt', 60]; yield 5; if(s.R() < M.no){ yield ['back', 'u', 'rt', 60, 'fail']; r.bad = 1; return; } if(c.small && s.R() < EASY){ yield ['go', 'rt', 'sm', 70, 'ask']; for(let i = 0; i < 3; i++){ yield 40; yield ['back', 'rt', 'sm', 70, 'res']; } yield ['back', 'u', 'rt', 60]; return; }
      yield ['go', 'rt', 'gpu', 70, 'up']; yield ['take', S, 'rt', 'up']; const k = 4; for(let i = 0; i < k; i++){ yield s.exp(M.T*1000/6/k*.55); yield ['back', 'rt', 'gpu', 60, 'res']; if(i===0 || i===k - 1) yield ['back', 'u', 'rt', 60, 'res']; } s.free(S);
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use, bad:L.no}); if(L.use >= 1) return Object.assign(o, {stuck:true, come:c.rps, out:c.rps/L.raw}); const W = wait({use:L.use, seats:c.seats, n:Math.min(20, c.n - (c.dead ? 1 : 0)), way:c.way}); return Object.assign(o, {mid:W.mid + FIRST, worst:W.worst + FIRST, some:W.some}); });
const per = v=> v < 1 ? '1 in ' + Math.round(1/v) + ' s' : kN(v) + '/s', sec = v=> v < 10 ? v.toFixed(1) + ' s' : Math.round(v) + ' s', usd = v=> '$' + kN(Math.round(v)), pc = v=> v < .1 && v > 0 ? (v*100).toFixed(1) + '%' : kPct(v);
function scene(c, tight){
  const N = [kPart('u', 'client', 'Questions', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('rt', 'lb', tight ? 'Router' : 'The router', ...kAt(3.5, 0), {n:2, tag:M.no ? pc(M.no) + ' hear no' : '', state:M.no ? 'warm' : ''}), kPart('gpu', 'gpu', c.small ? tight ? 'Large' : c.n + ' large' : tight ? c.n + '' : c.n + ' servers', ...kAt(7.4, 0), Object.assign({n:c.n > 20 ? 4 : c.n > 6 ? 3 : 2}, c.dead ? {down:1} : {}, kLoad(M.use)))); E.push(['u', 'rt'], ['rt', 'gpu']);
  if(c.small){ N.push(kPart('sm', 'gpu', tight ? 'Small' : `${M.little} small`, ...kAt(7, 2.7), {low:1, small:1, tag:''})); E.push(['rt', 'sm']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  one:(c, M)=> ['One question', kRow('It has to write', WORDS + ' words') + kRow('It writes', Math.round(M.pace) + ' words a second') + kRow('So it takes', sec(M.T)) + kRow('Meanwhile', c.seats > 1 ? 'it writes others too' : 'nobody else', c.seats > 1 ? 'good' : 'warm') + kRow('A server costs', usd(PRICE) + ' a month')],
  seats:(c, M)=> ['How many at once?', kBars([[1, '1'], [8, '8'], [32, '32']].map(([s, t])=> [t + ' at once', pace(s)*s, kN(pace(s)*s) + ' words/s', s===1 ? 'bad' : s===32 ? 'good' : '', c.seats===s])) + kRow('Each one gets', Math.round(M.pace) + ' words/s') + kRow('An answer takes', sec(M.T)) + kRow('Servers needed', kN(Math.max(1, Math.ceil(M.need/.8))), '')],
  turn:(c, M)=> ['Who gets the next one?', kRow('Short answer', '40 words') + kRow('Long answer', '1,500 words') + kRow('The router', c.way==='turn' ? 'takes turns' : 'asks who has room', c.way==='turn' ? 'bad' : 'good') + kRow('Have to wait', pc(M.some || 0), M.some > .02 ? 'bad' : 'good') + kRow('First word, slowest 1%', M.stuck ? 'never' : sec(M.worst), M.worst > 1 || M.stuck ? 'bad' : 'good') + kRow('Servers', kPct(M.use) + ' busy')],
  many:(c, M)=> ['The bill', kRow('Questions', per(c.rps)) + kRow('Being written', kN(c.rps*M.T)) + kRow('Large servers', c.n, M.stuck ? 'bad' : '') + kRow('Small ones', M.little || '–') + kRow('In a month', usd(M.cost), c.small ? 'good' : 'warm') + kRow('Busy', kPct(M.raw), M.raw >= 1 ? 'bad' : 'good')],
  small:(c, M)=>{ const a = load({...c, small:0, n:Math.ceil(c.rps*M.T/c.seats/.8)}); return ['Easy or hard?', kRow('12 inches in cm?', 'small', 'good') + kRow('Find my mistake', 'large') + kRow('Easy ones', '7 in 10') + kBars([['All large', a.cost, usd(a.cost), 'bad', !c.small], ['Sorted', M.cost, usd(M.cost), 'good', !!c.small]]) + kRow('Not good enough?', 'large, once more', 'warm')]; },
  limit:(c, M)=> ['More than there is room for', kRow('Questions', per(c.rps)) + kRow('Large servers', kPct(M.raw) + ' of their room', M.raw >= 1 ? 'bad' : 'good') + kRow('Without a limit', 'all wait', c.limit ? '' : 'bad') + kRow('“In a minute, please”', c.limit ? pc(M.no) + ' of all' : 'nobody', c.limit ? 'warm' : '') + kRow('The others', M.stuck ? 'wait as well' : 'first word in ' + sec(M.mid), M.stuck ? 'bad' : 'good')],
  dead:(c, M)=> ['In the middle of a word', kRow('It was writing', kN(Math.min(c.seats, c.rps*(c.small ? 1 - EASY : 1)*M.T/c.n)) + ' answers') + kRow('You have read', '“First take the red”') + kRow('The router kept', c.go ? 'all of it' : 'nothing', c.go ? 'good' : 'bad') + kRow('Another one', c.go ? 'writes on: “wire …”' : 'knows nothing', c.go ? 'good' : 'bad') + kRow('Answers cut off', M.cut ? kN(M.cut) : 'none', M.cut ? 'bad' : 'good')],
  more:(c, M)=> ['Even more at once?', kBars([[8, '8'], [32, '32'], [64, '64']].map(([s, t])=>{ const L = load({...c, seats:s}); return [t + ' at once', L.need, `${kN(Math.ceil(L.need/.8))} servers`, '', c.seats===s]; })) + [8, 32, 64].map(s=> kRow(`With ${s}, you read`, Math.round(pace(s)) + ' words/s', s===64 ? 'warm' : '')).join('')],
  sum:(c, M)=> ['The whole design', kRow('Questions', per(c.rps)) + kRow('First word', 'in ' + sec(M.mid), 'good') + kRow('Slowest 1%', sec(M.worst), 'good') + kRow('Large servers', kPct(M.use) + ' busy', 'good') + kRow('In a month', usd(M.cost), 'good') + kRow('Cut off', M.cut ? 'yes' : 'none', 'good')],
};
SD_LIVE['inference-router'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:6, thin, legend:[['up', 'to a large one'], ['ask', 'to a small one'], ['res', 'words'], ['fail', 'later, please']], warm:()=> 1200,
  cards:(c, M)=> [{k:'rps', t:'Questions', v:c.rps, fmt:per, tone:''}, {k:'tail', t:'First word, slowest 1%', v:M.stuck ? NaN : M.worst, fmt:v=> isNaN(v) ? 'never' : sec(v), tone:M.stuck || M.worst > 3 ? 'bad' : M.worst > 1 ? 'warm' : 'good'}, {k:'busy', t:c.small ? 'Large servers' : 'Servers', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : 'good'}, {k:'cost', t:'In a month', v:M.cost, fmt:usd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', per], ['seats', 'Answers at once', kN], ['n', 'Large servers', kN], ['way', 'The router', v=> v==='turn' ? 'takes turns' : 'asks who has room'], ['small', 'Easy questions', v=> v ? 'go to a small model' : 'go to a large one'], ['limit', 'When it is full', v=> v ? 'some hear “later”' : 'all wait'], ['dead', 'One server', v=> v ? 'is dead' : 'works'], ['go', 'A broken answer', v=> v ? 'is written on' : 'is cut off']], [['First word, slowest 1%', M=> M.stuck ? null : M.worst, sec, true], ['Servers busy', M=> M.raw, kPct, true], ['In a month', M=> M.cost, usd, true], ['Hear “later”', M=> M.no, v=> v ? pc(v) : 'nobody', true], ['Cut off', M=> M.cut, v=> v ? kN(v) : 'none', true]]),
  operate:{
    start:{rps:20}, rps:[1, 600], rate:'Questions', panels:[['seats', 'At once'], ['turn', 'Who is next'], ['many', 'The bill'], ['limit', 'Too many']],
    segs:[{k:'seats', t:'Answers at once', o:[[1, '1'], [8, '8'], [32, '32'], [64, '64']]}, {k:'n', t:'Large servers', o:[[6, '6'], [60, '60'], [180, '180']]}, {k:'way', t:'The router', o:[['turn', 'Takes turns'], ['free', 'Asks who has room']]}, {k:'small', t:'Easy questions', o:[[0, 'Large model'], [1, 'Small model']]}, {k:'limit', t:'When it is full', o:[[0, 'All wait'], [1, 'Some hear “later”']]}],
    why(c, M){
      if(M.stuck) return `**${kN(c.rps*(c.small ? 1 - EASY : 1)*M.T)} answers** would have to be written at the same time, and there is room for ${kN(c.n*c.seats)}. The line only gets longer.`;
      if(M.no) return `There is room for ${pc(1 - M.no)}. **${pc(M.no)}** are asked at once to come back later, and all the others get their answer as usual.`;
      if(M.worst > 1) return `Answers are short or long, and the router ${c.way==='turn' ? 'does not look. Some servers have a line while others have room.' : 'can only send them where there is room, and there is hardly any.'} One in a hundred waits **${sec(M.worst)}** for the first word.`;
      return `The first word comes after ${sec(M.mid)}, for nearly everybody. The servers are ${kPct(M.use)} busy and cost **${usd(M.cost)}** a month.`;
    },
    goals:[
      {text:'Answer **20 questions** a second with **6 servers**.', test:(c, M)=> c.rps >= 19.5 && c.n===6 && !M.stuck && !M.no, win:'A server that writes for many at once is worth ten that write for one.'},
      {text:'Let the slowest 1% wait **under a second** for the first word.', test:(c, M)=> c.rps >= 19.5 && !M.stuck && !M.no && M.worst < 1, win:'Ask who has room. Taking turns is only fair when all answers are the same length.'},
      {text:'Answer **600 a second** for under **$250,000** a month, and send nobody away.', test:(c, M)=> c.rps >= 588 && !M.stuck && !M.no && M.worst < 1 && M.cost < 250000, win:'Seven in ten questions do not need the large model.'},
    ],
  },
};
}
