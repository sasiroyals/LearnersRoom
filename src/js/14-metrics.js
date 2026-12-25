/* 14-metrics.js: the live design "Metrics". A firehose of tiny numbers: how fast they come, what they weigh, how many lines there are to
   keep apart, and when to wake somebody. The alarm runs over a real, noisy hour. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRand, kRow } from './13u-live-kit.js';
{
const PER = 100, ROWS = 20000, REQ = 5000, SERIES = 2.5e6, DISK = 8;   /* numbers per server; rows a table takes; packets one store takes a second; lines it can hold in memory; TB of disk */
/* rps servers watched; every: seconds between two readings; pack: one packet for all numbers; store: rows or series; n stores; roll: old
   ones are made coarser; tag: somebody adds the user's number as a label; ban: labels with too many values are refused; hold: minutes of
   trouble before the alarm; out: the stores are away for ten minutes; keep: senders keep what they could not send */
const base = {rps:10, every:10, pack:0, store:'rows', n:1, roll:0, tag:0, ban:0, hold:0, out:0, keep:0};
/* an hour of processor load, a number every ten seconds: noise with short spikes, and real trouble from minute 40 on */
const HOUR = (()=>{ const R = kRand(21), a = []; for(let i = 0; i < 360; i++){ let v = 48 + 14*(R() + R() - 1); if(R() < .025) v = 93 + 5*R(); if(i >= 240 && i < 312) v = 92 + 6*R(); a.push(v); } return a; })();
const alarm = kKeep(hold=>{ const need = Math.max(1, hold*6); let k = 0, rings = 0, on = false, first = null; HOUR.forEach((v, i)=>{ if(v > 90){ k++; if(k >= need && !on){ on = true; rings++; if(i >= 240 && first==null) first = (i - 240)/6; } } else { k = 0; on = false; } }); return {rings, wrong:Math.max(0, rings - 1), first}; });
const load = c=>{
  const points = c.rps*PER/c.every, reqs = c.pack ? c.rps/c.every : points, series = c.rps*PER*(c.tag && !c.ban ? 100 : 1), rows = c.store==='rows';
  const write = rows ? points/ROWS/c.n : reqs/REQ/c.n, mem = rows ? 0 : series/SERIES/c.n, day = points*86400*(rows ? 60 : 1.5)/1e12, year = c.roll ? day*15 + day/6*350 : day*365;
  const at = write >= mem ? 'write' : 'mem', busy = Math.max(write, mem), lost = c.out && !c.keep ? points*600 : 0;
  return {points, reqs, series, write, mem, day, year, at, busy, lost, disk:year/(DISK*c.n), A:alarm(c.hold)};
};
const solve = c=>{ const L = load(c); return L.busy >= 1 ? Object.assign({stuck:true, out2:1}, L) : Object.assign({}, L); };
function run(c, n, seed, keep = true){
  const L = load(c), many = c.pack ? 9 : L.points > 1000 ? 34 : 14;
  return kPlay({n:Math.min(n, 1000), rate:many, seed, keep, look:130, even:1,
    setup(s){ let i = 0; const go = ()=>{ if(!s.on()) return; const k = i++; s.side(function*(){ yield ['go', 'you', 'ask', 150, 'ask']; yield ['go', 'ask', 'db', 130, 'ask']; yield 20; yield ['back', 'ask', 'db', 130, 'cdc']; yield ['back', 'you', 'ask', 150, 'cdc']; if(c.hold!==0 || k % 3===0) yield 0; }); s.at(s.t + 1300, go); }; go(); },
    *make(r, s){ const no = L.busy >= 1 && s.R() < .5 || c.out && !c.keep, a = c.pack ? 'up' : 'req'; if(c.out && c.keep && r.i % 2) return; yield ['go', 'u', 'db', 260, no ? 'fail' : a]; }});
}
const tb = v=> v >= 1 ? (v >= 100 ? kN(v) : +v.toFixed(1)) + ' TB' : v >= .001 ? kN(v*1000) + ' GB' : 'under 1 GB', big = v=> v >= 1e9 ? (v/1e9).toFixed(1) + ' billion' : v >= 1e6 ? (v/1e6).toFixed(v % 1e6 ? 1 : 0) + ' million' : kN(v);
function scene(c, tight){
  const N = [kPart('u', 'app', `${big(c.rps)} servers`, ...kAt(0, 0), {n:Math.min(6, Math.ceil(c.rps/2)), tag:c.out ? c.keep ? 'Keep it for now' : 'Nobody listens' : '', state:c.out ? 'warm' : 'ok'})], E = []; if(c.off) return {nodes:N, edges:E}; const M = load(c), rows = c.store==='rows';
  N.push(kPart('db', rows ? 'sql' : 'dwh', rows ? 'A table' : c.n > 1 ? `Stores ×${c.n}` : 'Store for series', ...kAt(4.6, 0), Object.assign({n:Math.min(4, c.n)}, c.out ? {tag:'Away, 10 min', state:'dead', down:Math.min(4, c.n)} : kLoad(M.busy)))); E.push(['u', 'db']);
  if(c.roll){ N.push(kPart('old', 'blob', 'Older, coarser', ...kAt(4.9, 2.7), {low:1, small:1, tag:''})); E.push(['db', 'old']); }
  N.push(kPart('ask', 'monitor', tight ? 'Watch' : 'Charts, alarms', ...kAt(8.4, 0), {tag:''}), kPart('you', 'client', 'You, asleep', ...kAt(8.6, 2.6), {low:1, small:1, tag:M.A.wrong && !tight ? `Woken ${M.A.wrong} × for nothing` : '', state:M.A.wrong ? 'warm' : 'ok'})); E.push(['ask', 'db'], ['you', 'ask']);
  return {nodes:N, edges:E};
}
const hour = c=>{ const W = 210, H = 62, x = i=> 4 + i/360*(W - 8), y = v=> H - 4 - (v - 25)/75*(H - 10); let d = ''; HOUR.forEach((v, i)=>{ d += (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }); const A = alarm(c.hold); return `<svg viewBox="0 0 ${W} ${H + 12}" class="st-plot"><path class="mk bad" d="M4 ${y(90).toFixed(1)}H${W - 4}"/><path class="ln" style="stroke-width:1.1" d="${d}"/>${A.first==null ? '' : `<circle class="me" r="3.6" cx="${x(240 + A.first*6).toFixed(1)}" cy="${y(90).toFixed(1)}"/>`}<text x="4" y="${H + 9}">0</text><text x="${W - 4}" y="${H + 9}" text-anchor="end">60 min</text></svg>`; };
const like = (c, o)=> load(Object.assign({}, c, o));
const PANELS = {
  one:(c, M)=> ['What a server says', kRow('Processor', '41%') + kRow('Memory', '6.2 GB') + kRow('Requests', '812/s') + kRow('… and more', `${PER} numbers`) + kRow('Every', c.every + ' s') + kRow('All together', big(M.points) + '/s')],
  write:(c, M)=> ['Each number, one row?', kBars([['One by one', M.points, big(M.points) + '/s', 'bad', !c.pack], ['In a packet', M.points/PER, big(M.points/PER) + '/s', 'good', !!c.pack]]) + kRow(c.store==='rows' ? 'A table takes' : 'A store takes', kN((c.store==='rows' ? ROWS : REQ)*c.n) + '/s') + kRow('Busy', kPct(M.write), M.write >= 1 ? 'bad' : 'good')],
  size:(c, M)=> ['What a number weighs', kBars([['A row', 60, '60 bytes', 'bad', c.store==='rows'], ['In a series', 1.5, '1.5 bytes', 'good', c.store!=='rows']]) + kRow('Time', '10 s later, again') + kRow('Value', 'nearly the same') + kRow('So write', 'only the difference', 'good') + kRow('A day', tb(M.day))],
  year:(c, M)=> ['A year on the disk', kBars([['Every 10 s', M.day*365, tb(M.day*365), 'bad', !c.roll], ['Then a minute', M.day*15 + M.day/6*350, tb(M.day*15 + M.day/6*350), 'good', !!c.roll]]) + kRow('Fine ones', c.roll ? 'for 15 days' : 'for ever') + kRow('After that', c.roll ? 'low, high, mean' : 'the same') + kRow('Disks hold', tb(DISK*c.n), M.disk > 1 ? 'bad' : 'good')],
  tag:(c, M)=> ['One label too many', kRow('requests, server 7', '1 line') + kRow('…, and user 4711', '1 line for each', 'bad') + kBars([['Before', like(c, {tag:0}).series, big(like(c, {tag:0}).series), 'good', !c.tag || !!c.ban], ['With the user', like(c, {tag:1, ban:0}).series, big(like(c, {tag:1, ban:0}).series), 'bad', !!c.tag && !c.ban]]) + kRow('Memory holds', big(SERIES*c.n)) + kRow('That label is', c.ban ? 'refused' : 'taken', c.ban ? 'good' : 'bad')],
  alarm:(c, M)=> ['When do you wake somebody?', hour(c) + kRow('Alarm above 90%', c.hold ? `for ${c.hold} min` : 'at once') + kRow('Woken for nothing', M.A.wrong ? M.A.wrong + ' times' : 'never', M.A.wrong ? 'bad' : 'good') + kRow('Real trouble seen', M.A.first==null ? 'not at all' : M.A.first < .1 ? 'at once' : `after ${Math.round(M.A.first)} min`, M.A.first==null ? 'bad' : '')],
  out:(c, M)=> ['The watcher is away', kRow('For', '10 minutes') + kRow('Numbers meanwhile', big(M.points*600)) + kRow('Senders', c.keep ? 'keep them, an hour' : 'throw them away', c.keep ? 'good' : 'bad') + kRow('Lost', M.lost ? big(M.lost) : 'nothing', M.lost ? 'bad' : 'good') + kRow('It is watched by', 'a small one', 'good')],
  every:(c, M)=> ['How often?', kBars([1, 10, 60].map(e=>{ const L = like(c, {every:e}); return [`Every ${e} s`, L.points, tb(L.year) + ' a year', e===1 ? 'bad' : '', e===c.every]; })) + kRow('A spike of 5 s', c.every > 5 ? 'may be missed' : 'is seen', c.every > 5 ? 'warm' : 'good') + kRow('The bar', 'numbers a second')],
  sum:(c, M)=> ['The whole design', kRow('Servers watched', big(c.rps)) + kRow('Numbers', big(M.points) + '/s') + kRow('A year weighs', tb(M.year), 'good') + kRow('Stores busy', kPct(M.busy), M.busy >= 1 ? 'bad' : 'good') + kRow('Woken for nothing', M.A.wrong || 'never', 'good') + kRow('May break', 'stores, for an hour', 'good')],
};
SD_LIVE.metrics = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, legend:[['up', 'a packet of 100'], ['ask', 'a chart asks'], ['cdc', 'its numbers']], warm:()=> 900,
  cards:(c, M)=> [{k:'points', t:'Numbers', v:M.points, fmt:v=> big(v) + '/s', tone:''}, {k:'year', t:'A year weighs', v:M.year, fmt:tb, tone:M.disk > 1 ? 'bad' : 'good'}, {k:'series', t:'Lines to keep apart', v:M.series, fmt:big, tone:M.mem >= 1 ? 'bad' : ''}, {k:'busy', t:'Busiest part', v:M.busy, fmt:v=> `${M.at==='write' ? 'Writing' : 'Memory'} ${kPct(v)}`, tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Servers watched', big], ['every', 'A reading', v=> `every ${v} s`], ['pack', 'Numbers are sent', v=> v ? 'in one packet' : 'one by one'], ['store', 'They are kept', v=> v==='rows' ? 'as rows' : 'as series'], ['n', 'Stores'], ['roll', 'After 15 days', v=> v ? 'one for each minute' : 'nothing changes'], ['tag', 'The user as a label', v=> v ? 'somebody adds it' : 'no'], ['ban', 'Labels with many values', v=> v ? 'are refused' : 'are taken'], ['hold', 'The alarm rings', v=> v ? `after ${v} min of trouble` : 'at once'], ['out', 'The stores', v=> v ? 'are away' : 'work'], ['keep', 'Senders', v=> v ? 'keep what they could not send' : 'throw it away']], [['Numbers', M=> M.points, v=> big(v) + '/s'], ['Writing', M=> M.write, kPct, true], ['A year weighs', M=> M.year, tb, true], ['Lines to keep apart', M=> M.series, big, true], ['Woken for nothing', M=> M.A.wrong, v=> v || 'never', true], ['Lost', M=> M.lost, v=> v ? big(v) : 'nothing', true]]),
  operate:{
    start:{rps:10000, tag:1}, rps:[10, 200000], rate:'Servers watched', per:[1, 'servers'], panels:[['write', 'Writing'], ['tag', 'Labels'], ['year', 'A year'], ['alarm', 'The alarm']],
    counts:[{k:'n', t:'Stores', kind:'dwh', min:1, max:20, all:1}],
    segs:[{k:'pack', t:'Numbers are sent', o:[[0, 'One by one'], [1, 'In one packet']]}, {k:'store', t:'They are kept', o:[['rows', 'As rows'], ['series', 'As series']]}, {k:'ban', t:'The user as a label', o:[[0, 'Is taken'], [1, 'Is refused']]}, {k:'roll', t:'After 15 days', o:[[0, 'All stays'], [1, 'One a minute']]}, {k:'hold', t:'The alarm rings', o:[[0, 'At once'], [1, 'After 1 min'], [5, 'After 5 min'], [15, 'After 15 min']]}],
    why(c, M){
      if(M.stuck) return M.at==='write' ? `${big(c.rps)} servers send **${big(M.points)} numbers a second**. ${c.store==='rows' ? `A table takes ${kN(ROWS*c.n)} rows.` : `${kN(M.reqs)} arrive one by one, and ${c.n > 1 ? c.n + ' stores take' : 'one store takes'} ${kN(REQ*c.n)}.`}` : `The user's number is a label now, so there are **${big(M.series)} lines** to keep apart. Memory holds ${big(SERIES*c.n)}.`;
      if(M.disk > 1) return `A year weighs **${tb(M.year)}** and the disks hold ${tb(DISK*c.n)}. Nobody will ever look at second 40 of a night last March.`;
      if(M.A.wrong) return `Everything is kept. But the alarm woke somebody **${M.A.wrong} times for nothing** in one hour. After a week they will switch it off.`;
      return `${big(M.points)} numbers a second, ${tb(M.year)} for a year, and ${M.A.first==null ? '**the real trouble went by without an alarm**' : `the alarm rings once, ${Math.round(M.A.first)} minutes into real trouble`}.`;
    },
    goals:[
      {text:'Take the numbers of **10,000 servers**.', test:(c, M)=> c.rps >= 9800 && !M.stuck, win:'A packet for each server, and no label without an end.'},
      {text:'Watch **100,000 servers** and keep a year of it.', test:(c, M)=> c.rps >= 98000 && !M.stuck && M.disk <= 1, win:'Only differences are written, and old ones get coarser.'},
      {text:'Ring **once**, for the real trouble, within ten minutes.', test:(c, M)=> M.A.wrong===0 && M.A.first!=null && M.A.first <= 10 && !M.stuck, win:'Trouble that lasts is trouble. A spike is weather.'},
    ],
  },
};
}
