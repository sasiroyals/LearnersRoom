/* 14-id-generator.js: the live design "ID generator". Every ID is really made here, from the time, the server's number and a count
   within the millisecond, so doubles are found by comparing the numbers. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const HOP = 1, ROW = 5000, CALLS = 40000, W = 8, JUMP = 50;
/* rps IDs a second; how: row (one row in a database counts), rand (128 random bits), time (ID servers); n: servers in each of `z`
   zones; dead: zone B is gone; reg: a registry gives each server its own number, otherwise two share one by mistake; clock: the clock
   of one server jumps back 50 ms; guard: it notices; batch: IDs handed over in one call */
const base = {rps:2000, how:'row', n:4, z:1, dead:0, reg:0, clock:0, guard:0, batch:1};
const up = c=> c.n*(c.dead ? c.z - 1 : c.z), use = c=> Math.max(0, up(c) - (c.clock && c.guard ? 1 : 0)), calls = c=> c.rps/c.batch, cap = c=> c.how==='row' ? ROW : c.how==='rand' ? Infinity : use(c)*CALLS;
/* 100 ms of IDs of all servers: how many are given twice */
const make = kKeep(c=>{
  if(c.how!=='time' || !use(c)) return {twice:0, some:[]}; const R = kRand(9), seen = new Map(), S = Array.from({length:up(c)}, (_, i)=> ({num:!c.reg && i===1 ? 0 : i, ms:-1, q:0})); let t = 0, twice = 0, all = 0, turn = 0; const some = [];
  while(t < 100){ t += -Math.log(1 - R())*1000/Math.min(c.rps, cap(c)); let i = turn++ % S.length; if(i===S.length - 1 && c.clock && c.guard && t > 40){ i = turn++ % (S.length - 1); }
    const s = S[i], back = c.clock && !c.guard && i===S.length - 1 && t > 40 ? JUMP : 0, ms = Math.floor(t + 1000 - back); if(ms!==s.ms){ s.ms = ms; s.q = 0; } const id = ms*1048576 + s.num*4096 + s.q++;
    if(some.length < 4 && t > 20) some.push([ms, s.num, s.q - 1]); all++; if(seen.has(id)) twice++; else seen.set(id, 1); }
  return {twice:twice/all, some};
});
const thin = c=> Math.max(1, Math.round(calls(c)/2500));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1; let A, B, row;
  return kPlay({n, rate:calls(c)/z, seed, keep, look:9,
    setup(s){ A = s.st('A', W*Math.max(1, c.n - (c.z===1 && c.clock && c.guard ? 1 : 0))); B = s.st('B', W*Math.max(1, c.n - (c.clock && c.guard ? 1 : 0))); row = s.st('row', 8);
      if(c.reg && c.how==='time') for(let t = 5; t < 4000; t += 37) s.at(t, ()=> s.side(function*(){ const id = c.z > 1 && !c.dead && s.R() < .5 ? 'B' : 'A'; yield ['go', id, 'reg', 1, 'ask']; yield ['back', id, 'reg', 1, 'ask']; })); },
    *make(r, s){
      if(c.how==='rand'){ yield .02; yield ['go', 'u', 'db', HOP, 'up']; yield ['back', 'u', 'db', HOP]; return; }
      if(c.how==='row'){ yield ['go', 'u', 'row', HOP]; yield ['in', row, s.exp(8000/ROW)*z, 'u']; yield ['back', 'u', 'row', HOP]; return; }
      const S = c.z > 1 && !c.dead && s.R() < .5 ? B : A; yield ['go', 'u', S.id, HOP]; yield ['in', S, s.exp(W*1000/CALLS)*z, 'u']; yield ['back', 'u', S.id, HOP];
    }});
}
const solve = kKeep(c=>{
  const D = make({rps:c.rps, how:c.how, n:c.n, z:c.z, dead:c.dead, reg:c.reg, clock:c.clock, guard:c.guard}), busy = calls(c)/cap(c), bits = c.how==='rand' ? 128 : 64, o = {busy, calls:calls(c), cap:cap(c), twice:D.twice, some:D.some, bits, lost:c.batch > 1 ? c.batch/2 : 0};
  if(busy >= 1) return Object.assign(o, {stuck:true, out:cap(c), bad:0});
  return Object.assign(kStats(run(c, 24000, 7, false), c.rps), o);
});
function scene(c, tight){
  const N = [kPart('u', 'app', tight ? 'Services' : 'Order services', 0, 0, {n:4})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), L = kLoad(M.busy);
  if(c.how==='row'){ N.push(kPart('row', 'sql', 'The counter row', ...kAt(4.4, 0), L)); E.push(['u', 'row']); return {nodes:N, edges:E}; }
  if(c.how==='rand'){ N.push(kPart('db', 'sql', 'Orders table', ...kAt(4.4, 0), {state:'warm', tag:'Out of order'})); E.push(['u', 'db']); return {nodes:N, edges:E}; }
  const z = (id, y, name, dead)=>{ N.push(kPart(id, 'app', name, ...kAt(4, y), dead ? {n:Math.min(6, c.n), down:Math.min(6, c.n), state:'dead', tag:'Dark'} : Object.assign({n:Math.min(6, c.n), down:id===(c.z > 1 ? 'B' : 'A') && c.clock && c.guard ? 1 : 0}, L))); E.push(['u', id]); };
  if(c.z===1) z('A', 0, `ID servers ×${c.n}`); else { z('A', -1.3, `Zone A ×${c.n}`); z('B', 1.5, `Zone B ×${c.n}`, c.dead); }
  if(c.reg){ N.push(kPart('reg', 'sql', 'Registry', ...kAt(7.4, 0), {small:1, tag:''})); E.push(['A', 'reg']); if(c.z > 1) E.push(['B', 'reg']); }
  if(c.clock) N.push(kPart('clk', 'monitor', 'Clock', ...kAt(c.z > 1 ? 1.1 : 1.6, 2.5), {small:1, low:1, tag:'50 ms back', state:c.guard ? 'warm' : 'over'})), E.push([c.z > 1 ? 'B' : 'A', 'clk']);
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), part = v=> v > .001 ? kPct(v) : 'none';
const PANELS = {
  one:(c, M)=> ['One row that counts', kRow('Now', '1,000,041') + kRow('Add one', 'and tell the result') + kRow('One at a time', 'so never twice', 'good') + kRow('It can do', kN(ROW) + '/s') + kRow('Asked for', kN(c.rps) + '/s', M.busy >= 1 ? 'bad' : 'good')],
  grow:(c, M)=> [c.how==='row' ? 'The row, if it stays like this' : 'The servers, if it stays like this', kGrow(M.calls, M.out)],
  size:()=> ['Random against ordered, 1 billion orders', kBars([['Random, 128 bits', 16, '16 GB', 'bad'], ['Ordered, 64 bits', 8, '8 GB', 'good']]) + kRow('In every index', 'the same again') + kRow('Random row goes', 'anywhere', 'bad') + kRow('Ordered row goes', 'to the end', 'good') + kRow('Chance of a double', 'almost none', 'good')],
  bits:(c, M)=> ['What is in the 64 bits', kRow('Time, 41 bits', '69 years of ms') + kRow('Server, 10 bits', '1,024 servers') + kRow('Count, 12 bits', '4,096 in each ms') + M.some.slice(0, 3).map(([a, b, d])=> kRow(`ms …${a}`, `server ${b}, no. ${d}`)).join('') + kRow('Sorted by', 'time, nearly', 'good')],
  twice:(c, M)=> ['Compare what was made', kBars([['Given once', 1 - M.twice, kPct(1 - M.twice), 'good'], ['Given twice', M.twice, part(M.twice), M.twice > .001 ? 'bad' : '']]) + (c.reg && c.clock ? kRow('From this one jump', c.guard ? '0 doubles' : kN(JUMP/1000*Math.min(c.rps, M.cap)/up(c)) + ' doubles', c.guard ? 'good' : 'bad') : kRow('In one second', kN(M.twice*Math.min(c.rps, M.cap)) + ' doubles', M.twice > .001 ? 'bad' : 'good')) + kRow('Numbers given by', c.reg ? 'the registry' : 'a file, by hand', c.reg ? 'good' : 'bad') + (c.clock ? kRow('Clock went back', JUMP + ' ms', 'warm') + kRow('The server', c.guard ? 'steps aside' : 'does not notice', c.guard ? 'good' : 'bad') : '')],
  zone:(c, M)=> ['Room for a dark zone', kBars([4, 6].map(n=> [`${n} in each zone`, c.rps/(n*CALLS), kPct(c.rps/(n*CALLS)) + ' busy', c.rps/(n*CALLS) >= .95 ? 'bad' : 'good', n===c.n])) + kRow('Needed', kN(M.calls) + '/s') + kRow('What is left can do', kN(M.cap) + '/s', M.busy >= 1 ? 'bad' : 'good')],
  batch:(c, M)=> ['How many in one call', kBars([1, 10, 100].map(b=> [`${b} at a time`, c.rps/b, kN(c.rps/b) + '/s', b===1 ? 'bad' : 'good', b===c.batch])) + kRow('Servers needed', Math.max(1, Math.ceil(c.rps/c.batch/CALLS/.7)) + ' a zone') + kRow('A service restarts', c.batch > 1 ? `≈ ${c.batch/2} never used` : 'none lost', c.batch > 1 ? 'warm' : '') + kRow('Order', c.batch > 1 ? 'a little looser' : 'nearly by time')],
  sum:(c, M)=> ['The whole design', kRow('IDs', kN(c.rps) + '/s', 'good') + kRow('Given twice', part(M.twice), 'good') + kRow('Calls', kN(M.calls) + '/s') + kRow('Servers busy', kPct(M.busy)) + kRow('Half answered in', kMs(M.p50)) + kRow('May go dark', 'one zone', 'good')],
};
SD_LIVE['id-generator'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:150, thin, legend:[['ask', 'renews its number']], warm:()=> 25,
  cards:(c, M)=> [{k:'p99', t:M.stuck ? 'A new call waits' : 'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : '–', tone:M.stuck ? 'bad' : ''}, {k:'rps', t:'IDs needed', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'busy', t:'Makers busy', v:M.busy, fmt:kPct, tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}, {k:'twice', t:'Given twice', v:M.twice, fmt:part, tone:M.twice > .001 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'IDs needed', v=> kN(v) + '/s'], ['how', 'Made by', v=> ({row:'one row', rand:'chance', time:'time, server, count'})[v]], [c=> c.how==='time' ? c.n*c.z : null, 'ID servers'], [c=> c.how==='time' ? c.z : null, 'Zones'], [c=> c.how==='time' ? c.reg : null, 'Server numbers come from', v=> v ? 'the registry' : 'a file'], ['clock', 'One clock', v=> v ? 'jumped back' : 'is right'], [c=> c.clock ? c.guard : null, 'That server', v=> v ? 'steps aside' : 'does not notice'], ['dead', 'Zone B', v=> v ? 'dark' : 'works'], ['batch', 'IDs in one call']],
    [['Makers busy', M=> M.busy || null, kPct, true], ['Given twice', M=> M.twice, part, true], ['Bits', M=> M.bits, String, true], kP99]),
  operate:{
    start:{rps:120000, how:'time', n:4, reg:0, z:1}, rps:[1000, 300000], rate:'IDs needed', counts:[{k:'n', t:'Servers in a zone', most:10, least:2, when:S=> S.how==='time'}], panels:[['twice', 'Doubles'], ['bits', 'The 64 bits'], ['size', 'Size'], ['batch', 'In one call']],
    segs:[{k:'how', t:'IDs are made by', o:[['row', 'One row'], ['rand', 'Chance'], ['time', 'ID servers']]}, {k:'reg', t:'Server numbers', when:S=> S.how==='time', o:[[0, 'From a file'], [1, 'From a registry']]}, {k:'z', t:'Zones', when:S=> S.how==='time', o:[[1, '1'], [2, '2']]}, {k:'dead', t:'Zone B', when:S=> S.how==='time' && S.z > 1, o:[[0, 'Works'], [1, 'Is dark']]}, {k:'clock', t:'One clock', when:S=> S.how==='time', o:[[0, 'Is right'], [1, 'Jumps back']]}, {k:'guard', t:'That server', when:S=> S.how==='time' && S.clock, o:[[0, 'Does not notice'], [1, 'Steps aside']]}, {k:'batch', t:'IDs in one call', when:S=> S.how==='time', o:[[1, '1'], [10, '10'], [100, '100']]}],
    fix(S){ if(S.z===1) S.dead = 0; if(S.how!=='time') S.batch = 1; return S; },
    why(c, M){
      if(M.stuck) return c.how==='row' ? `One row can count to **${kN(ROW)}** in a second, and **${kN(c.rps)}** are needed. It must do them one after the other: that is what makes it right, and slow.` : `${use(c)} servers answer **${kN(M.cap)}** calls a second and **${kN(M.calls)}** come. Add servers, or hand over more IDs in one call.`;
      if(c.how==='rand') return 'Nobody has to be asked, and doubles are practically impossible. But an ID is twice as long and in no order, so new rows land all over the table and its indexes.';
      if(M.twice > .001) return `**${kPct(M.twice)}** of the IDs exist twice. ${!c.reg ? 'Two servers believe they have the same number, so in the same millisecond they count through the same values. ' : ''}${c.clock && !c.guard ? 'A clock went back 50 ms, and its server makes the IDs of those 50 ms once more.' : ''}`;
      return `Each ID holds the time, the server and a count, so two can never be equal, and nobody has to ask anybody. The servers are ${kPct(M.busy)} busy${c.batch > 1 ? `, because each call brings ${c.batch} IDs` : ''}.`;
    },
    goals:[
      {text:'Make **120,000** IDs a second with **no doubles**.', test:(c, M)=> c.how==='time' && c.rps >= 118000 && !M.stuck && M.twice < .0001, win:'A number of its own for each server, and it never has to ask the others.'},
      {text:'Let a clock **jump back** and still have no doubles.', test:(c, M)=> c.how==='time' && c.clock && c.rps >= 118000 && !M.stuck && M.twice < .0001, win:'The server remembers the last millisecond it used. If the clock shows less, it steps aside.'},
      {text:'Lose a whole **zone** with the rest under **70%** busy.', test:(c, M)=> c.dead && c.rps >= 118000 && !M.stuck && M.busy < .7 && M.twice < .0001, win:'More servers would do it. So would handing over ten IDs in each call.'}],
  },
};
}
