/* 14-api-metering.js: the live design "API metering". Counting every call for the bill without slowing any of them down, and stopping a
   customer at the limit although forty gates count at the same time. The counting is really done, second by second. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, TABLE = 5000, QUOTA = 100000, FEE = .002, ONE = 1500;
/* rps calls; g gates; how: row (one more in the table before the answer) or note (the gate writes a note and answers); sum: notes are added up
   per customer and hour; key: a note has a number; stop: none, table (ask the table each time) or near (each gate counts, and they compare); sync: seconds
   between two comparisons; die: a gate dies; disk: notes are on its disk first; late: notes come two hours late */
const base = {rps:200, g:1, how:'row', sum:0, key:0, stop:'none', sync:1, die:0, disk:0, late:0};
/* one customer with a plan of 100,000 calls sends 20,000 a second through all gates: how far over does it get? */
const over = kKeep(({g, stop, sync})=>{ if(stop==='none') return 99; if(stop==='table') return 0; const R = kRand(8), seen = new Array(g).fill(0); let all = 0, known = 0, t = 0; while(t < 60){ for(let i = 0; i < g; i++){ const calls = 20000/g*.1*(.7 + .6*R()); if(known + seen[i] < QUOTA){ all += calls; seen[i] += calls; } } t += .1; if(Math.round(t*10) % Math.max(1, Math.round(sync*10))===0){ known = all; seen.fill(0); } if(known >= QUOTA) break; } return Math.max(0, all/QUOTA - 1); });
const load = c=>{
  const rows = c.how==='row' ? c.rps : c.sum ? Math.min(c.rps, 14) + c.rps*.0002 : c.rps/20, ask = c.stop==='table' ? c.rps : c.stop==='near' ? c.g/c.sync*20 : 0;
  const table = (rows + (c.stop==='table' ? c.rps*.5 : 0))/TABLE, gate = c.rps/(c.g*ONE*(c.how==='row' ? 1 : 3)), lost = c.die && !c.disk && c.how==='note' ? c.rps/c.g*2 : 0;
  const O = over({g:c.g, stop:c.stop, sync:c.sync});
  return {rows, ask, table, gate, lost, twice:c.how==='row' || c.key ? 0 : .004, over:O, busy:Math.max(table, gate), at:table >= gate ? 'table' : 'gate', money:c.rps*86400*FEE};
};
const thin = c=> Math.max(1, Math.round(c.rps/80));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1; let T, G;
  return kPlay({n, rate:c.rps/z, seed, keep, look:80,
    setup(s){ T = s.st('db', 20); G = s.st('g', Math.max(2, Math.round(c.g*ONE*.01*(c.how==='row' ? 1 : 3)/Math.min(z, 12)))); if(!keep) return; if(c.how==='note'){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'g', 'log', 120, 'up']; yield ['go', 'log', 'add', 120, 'up']; }); s.at(s.t + 70, go); }; go(); const g2 = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'add', 'db', 150, 'cdc']; }); s.at(s.t + (c.sum ? 800 : 160), g2); }; g2(); }
      if(c.stop==='near'){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'g', 'lim', 130, 'ask']; yield ['back', 'g', 'lim', 130, 'ask']; }); s.at(s.t + 420*Math.sqrt(c.sync), go); }; go(); } },
    *make(r, s){
      yield ['go', 'u', 'g', RTT/2]; if(c.stop!=='none' && s.R() < .08){ yield ['back', 'u', 'g', RTT/2, 'fail']; r.bg = 1; return; }
      if(c.how==='row'){ yield ['go', 'g', 'db', .5, 'up']; yield ['in', T, s.exp(20/TABLE*1000)*(keep ? z : 1), 'g', 'up']; yield ['back', 'g', 'db', .5]; }
      else if(c.stop==='table'){ yield ['go', 'g', 'db', .5, 'ask']; yield ['in', T, s.exp(10/TABLE*1000)*(keep ? z : 1), 'g', 'ask']; yield ['back', 'g', 'db', .5, 'ask']; }
      yield .3; yield ['go', 'g', 'api', 1]; yield 10 + s.exp(8); yield ['back', 'g', 'api', 1]; yield ['back', 'u', 'g', RTT/2];
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {}); if(L.busy >= 1) return Object.assign(o, {stuck:true, come:c.rps, out:c.rps/L.busy, bad:0}); const q = kStats(run(c, 5000, 7, false), c.rps); return Object.assign(o, {p50:q.p50, p99:q.p99, bad:0}); });
const eur = v=> v >= 1e6 ? '$' + (v/1e6).toFixed(1) + ' million' : '$' + kN(v), of = v=> v < 5e-5 ? 'none' : v >= 1 ? 'no end' : v < .01 ? Math.round(v*1000) + ' in 1,000' : kPct(v), over1 = v=> v >= 99 ? 'without end' : v < .0005 ? 'not at all' : 'by ' + kPct(v);
function scene(c, tight){
  const N = [kPart('u', 'client', 'Customers', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), note = c.how==='note';
  N.push(kPart('g', 'gateway', c.g > 1 ? `Gates ×${c.g}` : 'Gate', ...kAt(3.2, 0), Object.assign({n:Math.min(6, c.g), down:c.die ? 1 : 0}, c.die ? {tag:'One died', state:c.disk ? 'warm' : 'over'} : kLoad(M.gate))), kPart('api', 'app', tight ? 'API' : 'Your API', ...kAt(6.8, -1.3), {n:3, tag:''})); E.push(['u', 'g'], ['g', 'api']);
  if(note){ N.push(kPart('log', 'kafka', 'Notes', ...kAt(4.5, 2.5), {low:1, small:1, tag:''}), kPart('add', 'stream', 'Adds up', ...kAt(7.3, 2.5), {low:1, small:1, tag:''})); E.push(['g', 'log'], ['log', 'add'], ['add', 'db']); }
  N.push(kPart('db', 'sql', 'Bill', ...(note ? kAt(10, 1.7) : kAt(6.6, 1.7)), Object.assign({low:1}, note && M.table < .5 ? {tag:''} : kLoad(M.table)))); if(!note || c.stop==='table') E.push(['g', 'db']);
  if(c.stop==='near'){ N.push(kPart('lim', 'ratelimit', tight ? 'Limits' : 'Compares limits', ...kAt(2.9, -2.7), {small:1, tag:''})); E.push(['g', 'lim']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  row:(c, M)=> ['One call, one more on the bill', kRow('1 A call arrives', 'customer 58') + kRow('2 The bill', '9,112 becomes 9,113') + kRow('3 The answer', 'only now') + kRow('A call costs', '$' + FEE) + kRow('Calls', kN(c.rps) + '/s') + kRow('A day', eur(M.money))],
  grow:(c, M)=> ['The table with the bills', kGrow(M.come || c.rps, M.out || c.rps)],
  note:(c, M)=> ['A note instead of a sum', kBars([['Add first', 45, 'a wait', 'bad', c.how==='row'], ['Write a note', 40, 'no wait', 'good', c.how==='note']]) + kRow('Calls', kN(c.rps) + '/s') + kRow('Rows into the table', kN(M.rows) + '/s') + kRow('Half answered in', M.stuck ? 'no limit' : kMs(M.p50), 'good')],
  sum:(c, M)=> ['Before it reaches the bill', kBars([['A row a call', c.rps, kN(c.rps) + '/s', 'bad', !c.sum], ['A row an hour', 60, kN(load(Object.assign({}, c, {sum:1})).rows) + '/s', 'good', !!c.sum]]) + kRow('One row', '58, 14 h, 41,220') + kRow('Notes a day', big(c.rps*86400)) + kRow('Rows a day', '≈ 1 million', 'good')],
  twice:(c, M)=> ['The same note, twice', kRow('Sent again', '4 in 1,000') + kRow('Counted twice', of(M.twice), M.twice ? 'bad' : 'good') + kRow('Too much on bills', eur(M.money*M.twice) + ' a day', M.twice ? 'bad' : 'good') + kRow('Numbers kept', 'for 2 hours') + kRow('They weigh', Math.round(c.rps*7200*16/1e9*10)/10 + ' GB')],
  die:(c, M)=> ['A gate dies with notes in its head', kRow('Not yet sent on', kN(c.rps/c.g*2) + ' notes') + kRow('They were', c.disk ? 'on its disk' : 'in memory', c.disk ? 'good' : 'bad') + kRow('Lost', M.lost ? kN(M.lost) + ' calls' : 'nothing', M.lost ? 'bad' : 'good') + kRow('Worth', eur(M.lost*FEE)) + kRow('Sent again?', 'the number helps', 'good')],
  stop:(c, M)=> ['The plan ends at 100,000 calls', kBars([['Nobody stops', 1.5, 'without end', 'bad', c.stop==='none'], ['Every 10 s', over({g:c.g, stop:'near', sync:10}), over1(over({g:c.g, stop:'near', sync:10})), 'bad', c.stop==='near' && c.sync===10], ['Each second', over({g:c.g, stop:'near', sync:1}), over1(over({g:c.g, stop:'near', sync:1})), 'warm', c.stop==='near' && c.sync===1], ['Each time', .003, 'not at all', 'good', c.stop==='table']]) + kRow('Shown', 'how far over') + kRow('It sends', '20,000/s') + kRow('Gates', c.g)],
  ask:(c, M)=> ['What does being exact cost?', kRow('Ask the table', kN(c.rps) + '/s', 'bad') + kRow('Table busy', kPct(M.table), M.table >= 1 ? 'bad' : 'good') + kRow('Compare each second', kN(c.g*20) + '/s', 'good') + kRow('Too many let through', kN(Math.max(0, over({g:c.g, stop:'near', sync:1}))*QUOTA)) + kRow('They cost you', eur(Math.max(0, over({g:c.g, stop:'near', sync:1}))*QUOTA*FEE), 'good')],
  late:(c, M)=> ['A note comes two hours late', kRow('It happened at', '13:58') + kRow('It arrived at', '16:02', 'warm') + kRow('Belongs to', 'the hour 13 to 14', 'good') + kRow('Bills close', 'three days later') + kRow('After that', 'on the next bill') + kRow('Live page', '“a minute ago”')],
  total:(c, M)=> ['The whole design', kRow('Calls', kN(c.rps) + '/s') + kRow('Half answered in', M.stuck ? 'no limit' : kMs(M.p50), 'good') + kRow('Rows into the table', kN(M.rows) + '/s', 'good') + kRow('Counted twice', of(M.twice), 'good') + kRow('Over the limit', over1(M.over), 'good') + kRow('May break', 'any gate', 'good')],
};
function big(v){ return v >= 1e9 ? (v/1e9).toFixed(1) + ' billion' : v >= 1e6 ? (v/1e6).toFixed(0) + ' million' : kN(v); }
SD_LIVE['api-metering'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:9, thin, legend:[['up', 'a note'], ['cdc', 'a sum'], ['ask', 'how many so far?'], ['fail', 'plan used up']], warm:()=> 500,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : 'good'}, {k:'rps', t:'Calls', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'wrong', t:'Wrong on the bill', v:M.lost ? .02 : M.twice, fmt:v=> M.lost ? kN(M.lost) + ' lost' : of(v), tone:M.lost || M.twice ? 'bad' : 'good'}, {k:'busy', t:'Busiest part', v:M.busy, fmt:v=> `${M.at==='table' ? 'Table' : 'Gates'} ${kPct(v)}`, tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Calls', v=> kN(v) + '/s'], ['g', 'Gates'], ['how', 'A call', v=> v==='row' ? 'is added to the bill first' : 'leaves a note'], ['sum', 'Notes', v=> v ? 'are added up for an hour' : 'go in as they come'], ['key', 'A note', v=> v ? 'has a number' : 'has none'], ['die', 'Gates that died', v=> v || 'none'], ['disk', 'Notes wait', v=> v ? 'on disk' : 'in memory'], ['stop', 'The limit', v=> ({none:'nobody looks', table:'is asked at each call', near:'is counted at the gates'})[v]], ['sync', 'Gates compare', v=> v===1 ? 'each second' : `every ${v} s`], ['late', 'A note', v=> v ? 'comes hours late' : 'comes at once']], [['Half answered in', M=> M.stuck ? null : M.p50, kMs, true], ['Rows into the table', M=> M.rows, v=> kN(v) + '/s', true], ['Busiest part', M=> M.busy, kPct, true], ['Counted twice', M=> M.twice, of, true], ['Lost', M=> M.lost, v=> v ? kN(v) + ' calls' : 'nothing', true], ['Over the limit', M=> M.over, over1, true]]),
  operate:{
    start:{rps:20000, g:10, how:'row'}, rps:[100, 120000], rate:'Calls', panels:[['note', 'The answer'], ['sum', 'The rows'], ['twice', 'Twice?'], ['stop', 'The limit']],
    counts:[{k:'g', t:'Gates', kind:'gateway', min:1, max:40, all:1}],
    segs:[{k:'how', t:'A call', o:[['row', 'Is added to the bill first'], ['note', 'Leaves a note']]}, {k:'sum', t:'Notes', when:S=> S.how==='note', o:[[0, 'Go in as they come'], [1, 'Added up for an hour']]}, {k:'key', t:'A note', when:S=> S.how==='note', o:[[0, 'No number'], [1, 'Has a number']]}, {k:'stop', t:'The limit', o:[['none', 'Nobody looks'], ['table', 'Ask at each call'], ['near', 'Counted at the gates']]}, {k:'sync', t:'Gates compare', when:S=> S.stop==='near', o:[[1, 'Each second'], [10, 'Every 10 s']]}],
    why(c, M){
      if(M.stuck) return M.at==='gate' ? `${c.g} gates can take ${kN(c.rps/M.gate)} calls a second, and ${kN(c.rps)} come. Add gates.` : c.how==='row' ? `Every call waits until the bill has gone up by one. **${kN(c.rps)} a second**, and the table can do ${kN(TABLE)}. Your customers pay you to be slow.` : `The table is asked at each call whether the plan is used up. That is too much for it, and ${c.stop==='table' ? 'only to be exact to the last call' : 'notes should be added up first'}.`;
      if(M.over >= 99) return `Quick, but a customer with a plan of ${kN(QUOTA)} calls can send **as many as they like**.`;
      if(M.twice) return `Notes are sent again when no "got it" comes: 4 in 1,000 calls are paid twice. That is **${eur(M.money*M.twice)} a day** too much.`;
      return `Half answered in **${kMs(M.p50)}**, ${kN(M.rows)} rows a second for ${kN(c.rps)} calls, and a customer gets over the limit ${over1(M.over)}.`;
    },
    goals:[
      {text:'Count **20,000 calls** a second without slowing them down.', test:(c, M)=> c.rps >= 19600 && !M.stuck && M.p50 < 80, win:'A note takes no time. Adding can happen later.'},
      {text:'Write a **bill** without a single call twice.', test:(c, M)=> c.rps >= 19600 && !M.stuck && !M.twice && !M.lost, win:'A number for each note. The same number counts once.'},
      {text:'Stop a customer **within one in a hundred** of the plan, at 60,000 calls a second.', test:(c, M)=> c.rps >= 58000 && !M.stuck && M.over < .01, win:'Each gate counts its own and compares with the others now and then.'},
    ],
  },
};
}
