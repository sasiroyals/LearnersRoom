/* 14-unique-ids.js: the live chapter "Unique IDs". Orders get their numbers from one counter, from blocks, at random, or from
   time and machine. The IDs are really made here, so wrong order and doubles are counted. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, CMS = .5, DW = 8, DMS = 1, COLD = 4, COLDS = .6, BLOCK = 100000, BACK = 20;
/* n machines; how: counter, block, random, time; dead: the counter is broken; clock: the clock of machine 1 jumps back 20 ms;
   guard: a machine waits when its clock runs backwards */
const base = {rps:400, n:1, how:'counter', dead:0, clock:0, guard:1};
/* two seconds of orders and their IDs, made by the rule itself */
const make = kKeep(c=>{
  const R = kRand(11), T = [], last = {}, next = {}; let t = 0, k = 0, waits = 0; const free = {}; let blocks = 0; const span = Math.max(800, 20000/c.rps*20);
  while(t < span && T.length < 9000){ t += -Math.log(1 - R())*1000/c.rps; const m = Math.floor(R()*c.n); let id;
    if(c.how==='counter') id = ++k;
    else if(c.how==='block'){ if(free[m]==null) free[m] = blocks++*BLOCK + Math.floor(R()*BLOCK*.9); id = free[m]++; }   /* each is somewhere in its own block */
    else if(c.how==='random') id = R();
    else { let w = Math.floor(t) - (c.clock && m===0 && t > span/2 ? BACK : 0); if(c.guard && last[m]!=null && w < last[m]){ waits = Math.max(waits, last[m] - w); w = last[m]; } if(w!==last[m]) next[m] = 0; last[m] = w; id = (w*1024 + m)*4096 + next[m]++; }
    T.push([t, id]); }
  const seen = new Set(); let twice = 0; T.forEach(([, id])=>{ if(seen.has(id)) twice++; seen.add(id); });
  let bad = 0, pairs = 0; for(let i = 0; i < 20000; i++){ const a = T[Math.floor(R()*T.length)], b = T[Math.floor(R()*T.length)]; if(b[0] - a[0] < 10) continue; pairs++; if(b[1] < a[1]) bad++; } return {T, twice, wrong:pairs ? bad/pairs : 0, waits};
});
const insert = c=> DMS + (c.how==='random' ? COLDS*COLD : 0), asks = c=> c.how==='counter' ? c.rps : c.how==='block' ? c.rps/BLOCK : 0;
function run(c, n, seed, keep = true){
  let C, D; return kPlay({n, rate:c.rps, seed, keep, look:3.5, setup(s){ C = s.st('cnt', 1); D = s.st('db', DW); },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; if(c.how==='counter'){ yield ['go', 'app', 'cnt', .5, 'up']; if(c.dead){ r.bad = 1; yield ['back', 'app', 'cnt', .5, 'fail']; yield ['back', 'u', 'app', RTT/2, 'fail']; return; } yield ['in', C, CMS, 'app', 'up']; yield ['back', 'app', 'cnt', .5]; }
      yield ['go', 'app', 'db', .5, 'ask']; yield ['in', D, s.exp(DMS) + (c.how==='random' && s.R() < COLDS ? COLD : 0), 'app', 'ask']; yield ['back', 'app', 'db', .5]; yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const I = make({rps:c.rps, n:c.n, how:c.how, clock:c.how==='time' ? c.clock : 0, guard:c.guard}), cnt = asks(c)*CMS/1000, ok = c.how==='counter' && c.dead ? 0 : 1, db = ok*c.rps*insert(c)/1000/DW, o = {cnt, db, twice:I.twice, wrong:I.wrong, waits:I.waits, busy:Math.max(cnt, db), at:cnt > db ? 'the counter' : 'the database', cap:Math.min(c.how==='counter' ? 1000/CMS : Infinity, DW*1000/insert(c))};
  if(o.busy >= 1 && ok) return Object.assign(o, {stuck:true, out:o.cap, bad:0}); return Object.assign(kStats(run(c, 14000, 7, false), c.rps), o);
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), cnt = c.how==='counter' || c.how==='block';
  N.push(kPart('app', 'app', c.n > 1 ? `${tight ? 'Shops' : 'Shop servers'} ×${c.n}` : tight ? 'Shop' : 'Shop server', 3.4, 0, Object.assign({n:Math.min(6, c.n)}, c.how==='time' && c.clock ? {state:c.guard ? 'ok' : 'hot', tag:tight ? '' : 'Clock jumped back'} : c.how==='time' ? {tag:'Makes its own'} : c.how==='random' ? {tag:'Rolls the dice'} : {})), kPart('db', 'sql', 'Orders', 7.2, .8, kLoad(M.db))); E.push(['u', 'app'], ['app', 'db']);
  if(cnt){ N.push(kPart('cnt', 'registry', 'Counter', ...kAt(4.1, -3.3), Object.assign({small:1}, c.dead ? {state:'dead', tag:'Down'} : kLoad(M.cnt), c.how==='block' && !c.dead ? {tag:'Hardly asked'} : {}))); E.push(c.how==='block' ? ['app', 'cnt', 'dash'] : ['app', 'cnt']); } return {nodes:N, edges:E};
}
const NAME = {counter:'One counter', block:'Blocks', random:'Random', time:'Time and machine'}, like = (c, o)=> solve(Object.assign({}, c, {dead:0, clock:0, guard:1}, o));
const few = c=> make({rps:c.rps, n:c.n, how:c.how, clock:0, guard:1}).T.slice(0, 5);
const word = (c, id)=> c.how==='random' ? Math.floor(id*0xffffffff).toString(16).padStart(8, '0') + '…' : c.how==='time' ? `${Math.floor(id/4096/1024)} · ${Math.floor(id/4096) % 1024 + 1} · ${id % 4096}` : kN(id).length > 8 ? Math.round(id).toLocaleString('en') : String(id);
const PANELS = {
  next:(c, M)=> ['The next five orders', few(c).map(([, id], i)=> kRow(`Order ${i + 1}`, c.how==='counter' || c.how==='block' ? Math.round(id).toLocaleString('en') : word(c, id))).join('') + kRow(c.how==='time' ? 'That is' : 'In order', c.how==='time' ? 'ms · machine · which' : M.wrong > .01 ? 'no' : 'yes', c.how==='time' ? '' : M.wrong > .01 ? 'bad' : 'good')],
  cnt:(c, M)=> ['Everybody asks the counter', kRow('Orders', kN(c.rps) + '/s') + kRow('One number takes', kMs(CMS)) + kRow('It can give', kN(1000/CMS) + '/s', M.cnt >= 1 ? 'bad' : 'good') + kRow('It is busy', kPct(M.cnt), M.cnt >= 1 ? 'bad' : '') + (M.stuck ? kRow('Wait after 1 minute', kMs(60000*(c.rps - M.out)/M.out), 'bad') : '')],
  dead:(c, M)=> ['The counter is down', kRow('Orders taken', kPct(1 - M.bad), M.bad ? 'bad' : 'good') + kRow('Orders that fail', kN(c.rps*M.bad) + '/s', M.bad ? 'bad' : 'good') + (c.how==='block' ? kRow('A block lasts', kMs(BLOCK/(c.rps/c.n)*1000), 'good') : '') + kRow('Everything else', 'works')],
  order:(c)=> ['Newer order, smaller number', kBars(['counter', 'block', 'random', 'time'].map(h=>{ const X = like(c, {how:h, rps:Math.min(c.rps, 1500)}); return [NAME[h], X.wrong, kPct(X.wrong), X.wrong > .01 ? 'bad' : 'good', h===c.how]; })) + kRow('“Newest first” works', like(c, {rps:1500}).wrong > .01 ? 'no' : 'yes')],
  write:(c)=> ['One order into the table', kBars(['block', 'random', 'time'].map(h=> [NAME[h], insert({how:h}), kMs(insert({how:h})), h==='random' ? 'bad' : 'good', h===c.how])) + kRow('Random ones go', 'all over the index') + kRow('The database can', kN(DW*1000/insert(c)) + '/s')],
  bits:()=> ['One number, 64 bits', kBars([['Milliseconds', 41, '41 bits'], ['Machine', 10, '10 bits'], ['Which one', 12, '12 bits']].map(r=> [...r, ''])) + kRow('Lasts', '69 years') + kRow('Machines', '1,024') + kRow('Each can make', '4,096 a ms')],
  clock:(c, M)=> ['A clock jumps back 20 ms', kRow('Lives through again', '20 ms') + kRow('Numbers used twice', M.twice || 'none', M.twice ? 'bad' : 'good') + kRow('The machine', c.guard ? 'waits 20 ms' : 'goes on', c.guard ? 'good' : 'bad')],
  sum:(c, M)=> ['The whole design', kRow('Made by', 'each machine') + kRow('Asks anybody', 'no', 'good') + kRow('In order', 'to the millisecond') + kRow('Length', '64 bits') + kRow('Could take', kN(M.cap) + ' orders/s', 'good')],
};
SD_LIVE['unique-ids'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'asks for a number'], ['ask', 'saves the order'], ['fail', 'failed']], slow:14,
  cards:(c, M)=> [{k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : M.bad===1 ? '–' : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'busy', t:'Busiest part', v:M.busy, fmt:kPct, tone:M.busy >= .9 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}, {k:'wrong', t:'In the wrong order', v:M.wrong, fmt:kPct, tone:M.wrong > .01 ? 'warm' : 'good'}, M.twice ? {k:'twice', t:'Numbers used twice', v:M.twice, fmt:v=> kN(v), tone:'bad'} : kFailCard(M.bad)],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Orders', v=> kN(v) + '/s'], ['n', 'Shop servers'], ['how', 'Numbers come from', v=> ({counter:'one counter', block:'blocks', random:'dice', time:'time and machine'})[v]], ['dead', 'The counter', v=> v ? 'is down' : 'works'], [c=> c.how==='time' ? c.clock : null, 'Clock of one machine', v=> v ? 'jumped back' : 'fine'], [c=> c.how==='time' && c.clock ? c.guard : null, 'The machine then', v=> v ? 'waits' : 'goes on']], [['Could take', M=> M.cap, v=> kN(v) + '/s'], ['In the wrong order', M=> M.wrong, kPct, true], ['Numbers used twice', M=> M.twice, v=> kN(v), true], kFail, kP99]),
  operate:{
    start:{rps:1500, n:4}, rps:[100, 8000], rate:'Orders', panels:[['next', 'Five numbers'], ['order', 'Order'], ['write', 'Writing']],
    segs:[{k:'how', t:'Numbers come from', o:[['counter', 'Counter'], ['block', 'Blocks'], ['random', 'Dice'], ['time', 'Time']]}, {k:'dead', t:'The counter', when:S=> S.how==='counter' || S.how==='block', o:[[0, 'Works'], [1, 'Is down']]}, {k:'clock', t:'Clock of one machine', when:S=> S.how==='time', o:[[0, 'Fine'], [1, 'Jumps back']]}, {k:'guard', t:'The machine then', when:S=> S.how==='time' && S.clock, o:[[0, 'Goes on'], [1, 'Waits']]}],
    why(c, M){
      if(M.bad===1) return 'Every order needs a number, and the only part that can give one is down. **No number, no order.**';
      if(M.twice) return `The machine lived through 20 ms twice and made the same numbers again. **${M.twice}** orders now share a number with another one.`;
      if(M.stuck) return M.cnt >= 1 ? `The counter gives one number at a time, ${kN(1000/CMS)} a second at most. More shop servers only make its queue longer.` : `The database can take **${kN(M.cap)}** orders a second. ${c.how==='random' ? 'Random numbers land all over the index, and most of those pages have to be fetched from disk first.' : 'It is time for shards.'}`;
      return ({counter:`One counter, perfect order, and it is **${kPct(M.cnt)}** busy.`, block:`Each machine has ${kN(BLOCK)} numbers of its own and asks for new ones every ${kMs(BLOCK/(c.rps/c.n)*1000)}. But a newer order often has a **smaller** number: ${kPct(M.wrong)} of pairs.`, random:`Nobody asks anybody. But the numbers say nothing about time, and each order costs the database **${kMs(insert(c))}** instead of ${kMs(DMS)}.`, time:`Each number starts with the time, so they are in order to the millisecond, and nobody has to be asked.${c.clock ? ' The machine whose clock jumped **waited** until its time was new again.' : ''}`})[c.how];
    },
    goals:[
      {text:'Overload the **counter**.', test:(c, M)=> c.how==='counter' && M.cnt >= 1, win:'One part that everybody needs is always the limit.'},
      {text:'Take **5,000** orders a second, in any order.', test:(c, M)=> c.rps >= 5000 && !M.stuck && M.bad < .01, win:'Nobody waits for a number any more.'},
      {text:'Now with numbers **in the order of time**.', test:(c, M)=> c.rps >= 5000 && !M.stuck && M.wrong < .01 && M.bad < .01, win:'The time is the front part of the number.'},
      {text:'Let a clock **jump back**, and use no number twice.', test:(c, M)=> c.how==='time' && c.clock===1 && !M.twice, win:'Better 20 ms late than twice.'}],
  },
};
}
