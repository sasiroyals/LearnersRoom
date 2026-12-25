/* 14-audit-log.js: the live design "Audit log". Who did what, and when: a line that is never lost and never changed. The fingerprints on the
   board are really worked out from the lines, so a changed letter really breaks the chain. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRow } from './13u-live-kit.js';
{
const SERVERS = 100, CRASH = 2, HELD = 1, TABLE = 8000, PACK = 1000, PACKS = 200, BYTES = 500, DAY = 86400, HOT = 90, YEARS = 7, SMALL = 10, RTT = 20;
/* app servers; how many of them die in a day; seconds of lines one holds before it writes them; single lines a searchable table takes in a second; lines in a pack, packs in a second; bytes of a line; days one can search quickly; years to keep; how much smaller a packed line is */
const DEAR = .1, CHEAP = .004;   /* dollars for a GB in a month: searchable, and put away */
/* rps lines a second; tight: the line is written together with what it tells; pack: a stream, and many lines at once; chain: each line holds the fingerprint of the one before; lock: put where nobody can change it;
   tier: old lines are put away; down: the store is gone; halt: then nobody may work */
const base = {rps:200, tight:0, pack:0, chain:0, lock:0, tier:0, down:0, halt:0};
const mark = s=>{ let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; return (h >>> 0).toString(16).padStart(8, '0').slice(0, 4); };
const LINES = ['9:01 Eva opened file 12', '9:02 Tom changed file 12', '9:04 Eva printed file 12'], FALSE = '9:02 Eva changed file 12';
const chain = lines=>{ let p = '0000'; return lines.map(l=> p = mark(p + l)); };
const load = c=>{ const top = c.pack ? PACK*PACKS : TABLE, gbDay = c.rps*BYTES*DAY/1e9, all = gbDay*365*YEARS, hot = gbDay*HOT, cost = c.tier ? hot*DEAR + all/SMALL*CHEAP : all*DEAR;
  return {top, use:c.down ? 0 : c.rps/top, lost:c.tight ? 0 : c.rps/SERVERS*HELD*CRASH, gbDay, all, hot, cold:all/SMALL, cost, pile:c.down && !c.halt ? c.rps*600 : 0}; };
const thin = c=> Math.max(1, Math.round(c.rps/60));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1; let S;
  return kPlay({n, rate:c.rps/z, seed, keep, look:80,
    setup(s){ S = s.st('tab', 8); if(!keep) return; if(c.pack && !c.down){ const g = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'str', 'tab', 160, 'cdc']; }); s.at(s.t + 260, g); }; g(); } if(c.lock && !c.down){ const g = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'tab', 'arc', 180, 'cdc']; }); s.at(s.t + 700, g); }; g(); } },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield 2; if(c.down && c.halt){ yield ['back', 'u', 'app', RTT/2, 'fail']; r.bad = 1; return; }
      yield ['go', 'app', 'db', .5]; yield s.exp(3) + 1; yield ['back', 'app', 'db', .5]; yield ['back', 'u', 'app', RTT/2]; if(!keep && !c.pack){ yield ['in', S, s.exp(8/TABLE*1000), 'app', 'up']; return; }
      yield ['go', c.tight ? 'db' : 'app', c.pack ? 'str' : 'tab', c.tight ? 60 : 3, 'up']; if(!c.pack) yield ['in', S, s.exp(8/TABLE*1000)*z, c.tight ? 'db' : 'app', 'up'];
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use, bad:c.down && c.halt ? 1 : 0}); if(L.use >= 1) return Object.assign(o, {stuck:true, come:c.rps, out:L.top}); return o; });
const size = gb=> gb < 1 ? Math.round(gb*1000) + ' MB' : gb < 1000 ? Math.round(gb) + ' GB' : gb < 1e6 ? Math.round(gb/1000) + ' TB' : (gb/1e6).toFixed(1) + ' PB', usd = v=> '$' + kN(Math.round(v)), safe = c=> c.lock ? 'nobody' : c.chain ? 'seen at once' : 'an admin';
function scene(c, tight){
  const N = [kPart('u', 'client', 'Staff', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), x = c.pack ? 9 : 7.4;
  N.push(kPart('app', 'app', 'The hospital', ...kAt(3.1, 0), {n:3, tag:c.down && c.halt ? 'Closed' : '', state:c.down && c.halt ? 'over' : ''}), kPart('db', 'sql', 'Patient files', ...kAt(3.3, 2.7), {low:1, tag:c.tight ? '+ a line each' : ''}));
  N.push(kPart('tab', c.pack ? 'search' : 'sql', 'The log', ...kAt(x, 0), c.down ? {down:1, state:'dead', tag:'Gone'} : kLoad(M.use))); E.push(['u', 'app'], ['app', 'db']); const from = c.tight ? 'db' : 'app';
  if(c.pack){ N.push(kPart('str', 'stream', tight ? 'Lines' : 'New lines', ...kAt(6.2, 0), c.down && !c.halt ? {tag:kN(M.pile) + ' wait', state:'warm'} : {tag:''})); E.push([from, 'str'], ['str', 'tab']); } else E.push([from, 'tab']);
  if(c.lock){ N.push(kPart('arc', 'blob', tight ? 'Put away' : 'Locked away', ...kAt(x - .7, 2.7), {low:1, tag:''})); E.push(['tab', 'arc']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  one:(c, M)=> ['One line for each deed', kRow('When', '9:01:07') + kRow('Who', 'Eva, ward 3') + kRow('Did', 'opened') + kRow('What', 'the file of patient 12') + kRow('From', 'room 114') + kRow('Lines', kN(c.rps) + '/s')],
  lost:(c, M)=> ['A server dies', kRow('First', c.tight ? 'both, as one' : 'the deed', c.tight ? 'good' : '') + kRow('Then', c.tight ? '–' : 'the line, 1 s later', c.tight ? '' : 'warm') + kRow('In its memory', c.tight ? 'nothing' : kN(c.rps/SERVERS) + ' lines', c.tight ? 'good' : 'bad') + kRow('Die in a day', CRASH + ' of ' + SERVERS) + kRow('Lines lost', M.lost ? kN(M.lost) + ' a day' : 'none', M.lost ? 'bad' : 'good')],
  pack:(c, M)=> ['One by one, or in packs', kBars([['One by one', TABLE, kN(TABLE) + '/s', '', !c.pack], ['Packs of ' + kN(PACK), PACK*PACKS, kN(PACK*PACKS) + '/s', 'good', !!c.pack]]) + kRow('Lines', kN(c.rps) + '/s', M.use >= 1 ? 'bad' : '') + kRow('The log', kPct(M.use) + ' busy', M.use >= 1 ? 'bad' : 'good') + kRow('To be found after', c.pack ? 'a few seconds' : 'at once')],
  lie:(c, M)=> ['Tom changes a line', LINES.map((l, i)=> kRow(i===1 ? FALSE : l, i===1 ? '!' : '', i===1 ? 'bad' : '')).join('') + kRow('It said', 'Tom, not Eva') + kRow('Seen?', c.chain ? 'yes' : 'no', c.chain ? 'good' : 'bad')],
  chain:(c, M)=>{ const a = chain(LINES), b = chain([LINES[0], FALSE, LINES[2]]); return ['Fingerprints in a chain', kRow('Made of', 'line + the one before') + ['9:01', '9:02', '9:04'].map((t, i)=> kRow(`${t} written ${a[i]}`, `now ${b[i]}`, a[i]===b[i] ? 'good' : 'bad')).join('') + kRow('Tom changed one', `${a.filter((v, i)=> v!==b[i]).length} are wrong`, 'bad') + kRow('Anybody can check', 'yes', 'good')]; },
  lock:(c, M)=> ['Could Tom redo the chain?', kRow('He may write', c.lock ? 'new lines only' : 'everything', c.lock ? 'good' : 'bad') + kRow('Change old ones', c.lock ? 'nobody can' : 'he can', c.lock ? 'good' : 'bad') + kRow('Not even', 'the boss') + kRow(`Before ${YEARS} years`, 'no deleting either', 'good') + kRow('Last fingerprint', 'lies elsewhere', 'good')],
  cost:(c, M)=> ['Seven years', kBars([['All searchable', load({...c, tier:0}).cost, usd(load({...c, tier:0}).cost), 'bad', !c.tier], ['Old put away', load({...c, tier:1}).cost, usd(load({...c, tier:1}).cost), 'good', !!c.tier]]) + kRow('A day is', size(M.gbDay)) + kRow(`${YEARS} years are`, size(M.all)) + kRow(`${HOT} days, quick`, size(M.hot)) + kRow('All, packed small', size(M.cold))],
  who:(c, M)=> ['“Who has seen my file?”', kRow('Look for', 'patient 12') + kRow(`Last ${HOT} days`, 'a second', 'good') + kRow('Three years ago', c.tier ? 'some hours' : 'a second', c.tier ? 'warm' : 'good') + kRow('Eva, Tom, Eva', '3 lines') + kRow('Your question', 'is line 4', 'good')],
  down:(c, M)=> ['The log is gone', kBars([['Go on', 1, 'lines wait', '', !c.halt], ['Stop work', 1, 'no file opens', 'bad', !!c.halt]]) + kRow('After ten minutes', M.pile ? kN(M.pile) + ' wait' : 'nobody worked', M.pile ? 'warm' : 'bad') + kRow('They lie', M.pile ? 'in the stream, safe' : '–', 'good') + kRow('Lost', 'none', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Lines', kN(c.rps) + '/s') + kRow('Lost', M.lost ? kN(M.lost) + ' a day' : 'none', M.lost ? 'bad' : 'good') + kRow('Can change one', safe(c), 'good') + kRow('The log', kPct(M.use) + ' busy', 'good') + kRow('Kept', YEARS + ' years, ' + size(M.cold)) + kRow('In a month', usd(M.cost), 'good')],
};
SD_LIVE['audit-log'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:7, thin, legend:[['up', 'a line for the log'], ['cdc', 'a pack of lines'], ['fail', 'may not work']], warm:()=> 400,
  cards:(c, M)=> [{k:'rps', t:'Lines', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'lost', t:'Lines lost', v:M.lost, fmt:v=> v < .5 ? 'none' : kN(v) + ' a day', tone:M.lost ? 'bad' : 'good'}, {k:'safe', t:'Can change one', v:0, fmt:()=> safe(c), tone:c.lock || c.chain ? 'good' : 'bad'}, {k:'cost', t:'In a month', v:M.cost, fmt:usd, tone:M.cost > 50000 ? 'bad' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Lines', v=> kN(v) + '/s'], ['tight', 'Deed and line', v=> v ? 'are written as one' : 'one after the other'], ['pack', 'Written', v=> v ? 'in packs' : 'one by one'], ['chain', 'Fingerprints', v=> v ? 'in a chain' : 'none'], ['lock', 'Old lines', v=> v ? 'are locked' : 'can be changed'], ['tier', 'Older than ' + HOT + ' days', v=> v ? 'put away' : 'searchable'], ['down', 'The log', v=> v ? 'is gone' : 'works'], ['halt', 'Without the log', v=> v ? 'nobody works' : 'work goes on']], [['Lines lost', M=> M.lost, v=> v ? kN(v) + ' a day' : 'none', true], ['The log', M=> M.use, v=> kPct(v) + ' busy', true], ['In a month', M=> M.cost, usd, true], ['Lines that wait', M=> M.pile, v=> v ? kN(v) : 'none', true]]),
  operate:{
    start:{rps:200}, rps:[100, 20000], rate:'Lines', panels:[['lost', 'Lost lines'], ['pack', 'Packs'], ['chain', 'The chain'], ['cost', 'Seven years']],
    segs:[{k:'tight', t:'Deed and line', o:[[0, 'One after the other'], [1, 'As one']]}, {k:'pack', t:'Written', o:[[0, 'One by one'], [1, 'In packs']]}, {k:'chain', t:'Fingerprints', o:[[0, 'None'], [1, 'In a chain']]}, {k:'lock', t:'Old lines', o:[[0, 'Open'], [1, 'Locked']]}, {k:'tier', t:'Older than 90 days', o:[[0, 'Searchable'], [1, 'Put away']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} lines a second come, and one by one the log takes **${kN(TABLE)}**. ${PACK} at once would cost hardly more than one.`;
      if(M.lost) return `The line is written a moment after the deed. When a server dies in between, the deed is done and nobody knows by whom. That is **${kN(M.lost)} lines a day**.`;
      if(!c.chain) return `No line is lost. But whoever has the keys to the log can **change a line**, and nobody will see it.`;
      if(!c.lock) return `A changed line shows, because the chain no longer fits. But whoever has the keys can work out **the whole chain anew**.`;
      return `No line is lost, and none can be changed. ${YEARS} years of it cost **${usd(M.cost)}** a month.`;
    },
    goals:[
      {text:'Write **20,000 lines** a second, and **lose none**.', test:(c, M)=> c.rps >= 19600 && !M.stuck && !M.lost, win:'Deed and line are one, and the log takes them in packs.'},
      {text:'Make sure that **nobody can change** a line, unseen or at all.', test:(c, M)=> c.rps >= 19600 && !M.stuck && !M.lost && c.chain && c.lock, win:'The chain shows a lie, and the lock does not allow it.'},
      {text:'Keep seven years for under **$10,000** a month.', test:(c, M)=> c.rps >= 19600 && !M.stuck && !M.lost && c.chain && c.lock && M.cost < 10000, win:'Quick for ninety days, and packed small for the rest.'},
    ],
  },
};
}
