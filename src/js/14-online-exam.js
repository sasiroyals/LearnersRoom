/* 14-online-exam.js: the live design "Online exam". The same students come three times in three ways: all at nine, steadily while they write,
   and all at ten. What arrives is worked out from how many they are; the line at the end is really played out. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const APPS = 20, SMALL = 5000, WIRE = 10, PAPER = 2, SHARDS = 8, WRITE = 8000, LINE = 500000, RTT = 40, OPEN = 10, HAND = 5, TURN = 180;
/* servers; small answers each gives in a second; Gb/s each can send; MB of a paper; machines for answers, writes each does; what the line takes; seconds in which all open the paper, in which all hand in, and between two pages a student turns */
/* rps students; when: they open, write or hand in; early: the paper is on the laptop since yesterday, locked; save: seconds between two saves (0: never);
   local: what is not sent yet is kept in the browser; queue: what is handed in goes into a line first; dead: a server is gone; clock: whose clock counts */
const base = {rps:200, when:'open', early:0, save:0, local:0, queue:0, dead:0, clock:0};
const load = c=>{ const n = APPS - (c.dead ? 1 : 0), w = c.when, rate = w==='open' ? c.rps/OPEN : w==='hand' ? c.rps/HAND : c.save ? c.rps/c.save : c.rps/TURN;
  const app = w==='open' && !c.early ? n*WIRE*1000/(PAPER*8) : n*SMALL, db = SHARDS*WRITE, uApp = rate/app, writes = w==='open' || w==='write' && !c.save ? 0 : rate, uDb = writes/db, uQ = c.queue && w==='hand' ? rate/LINE : 0;
  return {rate, app, uApp, uDb:c.queue && w==='hand' ? Math.min(.99, uDb) : uDb, raw:uDb, uQ, gbit:w==='open' ? rate*(c.early ? 32e-6 : PAPER)*8/1000 : 0, line:c.queue && w==='hand' ? Math.max(0, (rate - db)*HAND) : 0, clear:c.queue && w==='hand' ? Math.max(HAND, c.rps/db) : 0, all:c.rps*PAPER*8/1000/(n*WIRE), lost:c.save || 2400}; };
const thin = c=> Math.max(1, Math.round(load(c).rate/60));
function run(c, n, seed, keep = true){
  const M = load(c), z = keep ? Math.max(1, Math.round(M.rate/60)) : 1; let A, D;
  return kPlay({n, rate:M.rate/z, seed, keep, look:80,
    setup(s){ A = s.st('app', APPS); D = s.st('db', SHARDS*4); if(keep && c.queue && c.when==='hand'){ const g = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'q', 'db', 170, 'cdc']; }); s.at(s.t + 130, g); }; g(); } },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2, c.when==='open' ? 'ask' : 'up']; yield ['in', A, s.exp(APPS/M.app*1000)*z, 'u', 'ask'];
      if(c.when==='hand' || c.when==='write' && c.save){ if(c.queue && c.when==='hand'){ yield ['go', 'app', 'q', 1, 'up']; yield 2; yield ['back', 'app', 'q', 1, 'res']; } else { yield ['go', 'app', 'db', .5, 'up']; yield ['in', D, s.exp(4/WRITE*1000)*z, 'app', 'up']; yield ['back', 'app', 'db', .5, 'res']; } }
      yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{ const L = load(c), top = Math.max(L.uApp, L.uDb), o = Object.assign(L, {busy:top, bad:0}); if(top >= 1) return Object.assign(o, {stuck:true, come:L.rate, out:Math.min(L.app, c.when==='open' ? Infinity : SHARDS*WRITE)}); const q = kStats(run(c, 5000, 7, false), L.rate); return Object.assign(o, {p50:q.p50, p99:q.p99}); });
const secs = v=> v < 60 ? Math.round(v) + ' s' : Math.round(v/60) + ' min';
function scene(c, tight){
  const N = [kPart('u', 'client', 'Students', ...kAt(0, 0), c.local ? {tag:'keep a copy', state:''} : {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), w = c.when;
  N.push(kPart('app', 'app', 'Exam servers', ...kAt(3.7, 0), Object.assign({n:4}, c.dead ? {down:1} : {}, kLoad(M.uApp)))); E.push(['u', 'app']);
  if(w==='open') N.push(kPart('paper', c.early ? 'auth' : 'blob', c.early ? 'The key' : 'The paper', ...kAt(7.5, 0), {tag:c.early ? '32 bytes' : PAPER + ' MB'})), E.push(['app', 'paper']);
  else { N.push(kPart('db', 'sql', 'Answers', ...kAt(7.5, 0), Object.assign({n:4}, kLoad(M.uDb)))); E.push(['app', 'db']); }
  if(c.queue){ N.push(kPart('q', 'queue', tight ? 'Line' : 'Handed in', ...kAt(5.4, -2.6), w==='hand' ? {tag:M.line ? kN(M.line) + ' wait' : 'no line'} : {tag:''})); E.push(['app', 'q'], ['q', 'db']); if(w==='open') E.splice(-1); }
  if(c.early && w==='open') { N.push(kPart('cdn', 'cdn', tight ? 'Yesterday' : 'Sent yesterday', ...kAt(1.9, 2.6), {low:1, small:1, tag:''})); E.push(['cdn', 'u']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  open:(c, M)=> ['Nine o’clock', kRow('Students', kN(c.rps)) + kRow('Open the paper', kN(M.rate) + '/s') + kRow('Each gets', c.early ? '32 bytes' : PAPER + ' MB', c.early ? 'good' : '') + kRow('Together', M.gbit < 1 ? 'under 1 Gb/s' : kN(M.gbit) + ' Gb/s', M.uApp >= 1 ? 'bad' : 'good') + kRow('Servers can send', kN(APPS*WIRE) + ' Gb/s') + kRow('The last one has it', c.early ? 'at nine' : secs(Math.max(OPEN, M.all) ), M.uApp >= 1 ? 'bad' : 'good')],
  early:(c, M)=> ['Paper and key', kBars([['The paper', c.rps*PAPER, kN(c.rps*PAPER/1000) + ' GB', '', !c.early], ['The key', c.rps*32/1e6, Math.max(1, Math.round(c.rps*32/1e6)) + ' MB', 'good', !!c.early]]) + kRow('Sent at nine', c.early ? 'only the key' : 'everything', c.early ? 'good' : 'bad') + kRow('Read last night?', 'no, locked', 'good') + kRow('Exam servers', kPct(M.uApp) + ' busy', M.uApp >= 1 ? 'bad' : 'good')],
  clock:(c, M)=> ['What time is it?', kRow('Your laptop says', '9:56') + kRow('The server says', '10:00') + kRow('Your clock is', '4 min slow', 'warm') + kRow('Time left', c.clock ? 'none, for everybody' : 'four minutes more', c.clock ? 'good' : 'bad') + kRow('What counts', c.clock ? 'the server’s clock' : 'your own', c.clock ? 'good' : 'bad')],
  save:(c, M)=> ['The laptop dies at 9:40', kRow('Written so far', '40 minutes') + kRow('Saved', c.save ? `every ${c.save} s` : 'never', c.save ? 'good' : 'bad') + kRow('Lost', c.save ? 'at most ' + c.save + ' s' : 'everything', c.save ? 'good' : 'bad') + kRow('Saves', c.save ? kN(M.rate) + '/s' : 'none') + kRow('Answers', kPct(M.uDb) + ' busy', M.uDb > .8 ? 'warm' : 'good')],
  local:(c, M)=> ['Three minutes without a net', kRow('Saves', `${Math.round(180/(c.save || 10))}, in the browser`, 'good') + kRow('Back again', 'all are sent') + kRow('212 is there', '211 comes late') + kRow('What counts', 'the higher number', 'good') + kRow('Lost', 'nothing', 'good')],
  hand:(c, M)=> ['Ten o’clock', kBars([['Hand in', M.rate, kN(M.rate) + '/s', M.raw >= 1 ? 'warm' : ''], ['Can be written', SHARDS*WRITE, kN(SHARDS*WRITE) + '/s']]) + kRow('Goes first', c.queue ? 'into a line' : 'into the table') + kRow('You see', c.queue ? '“received 9:59:58”' : M.stuck ? 'a spinning wheel' : '“received”', M.stuck ? 'bad' : 'good') + kRow('In the line', c.queue ? kN(M.line) : '–') + kRow('All written after', M.stuck ? 'who knows' : secs(Math.max(HAND, M.clear)), M.stuck ? 'bad' : 'good')],
  dead:(c, M)=> ['A server dies', kRow('Servers', (APPS - c.dead) + ' of ' + APPS, c.dead ? 'warm' : '') + kRow('Were on it', kN(c.rps/APPS) + ' students') + kRow('What it knew', 'nothing', 'good') + kRow('Next save', 'to another one', 'good') + kRow('The others', kPct(M.uApp) + ' busy', 'good')],
  often:(c, M)=> ['How often to save?', kBars([1, 10, 60].map(s=>{ const L = load(Object.assign({}, c, {when:'write', save:s})); return ['Every ' + s + ' s', L.rate, kN(L.rate) + '/s', L.uDb >= 1 ? 'bad' : '', c.save===s]; })) + kRow('Can be written', kN(SHARDS*WRITE) + '/s') + kRow('Lost at most', c.save + ' s', 'good')],
  sum:(c, M)=>{ const o = k=> load(Object.assign({}, c, {when:k})); return ['The whole design', kRow('9:00, servers', kPct(o('open').uApp) + ' busy', 'good') + kRow('9:30, answers', kPct(o('write').uDb) + ' busy', 'good') + kRow('10:00, the line', kN(o('hand').line) + ' wait', 'good') + kRow('All written after', secs(o('hand').clear), 'good') + kRow('Lost at most', c.save + ' s of work', 'good') + kRow('Students', kN(c.rps))]; },
};
SD_LIVE['online-exam'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:7, thin, legend:[['ask', 'the paper, please'], ['up', 'answers'], ['res', 'got it'], ['cdc', 'from the line']], warm:()=> 500,
  cards:(c, M)=> [{k:'rps', t:'Students', v:c.rps, fmt:kN, tone:''}, {k:'rate', t:c.when==='open' ? 'Open the paper' : c.when==='hand' ? 'Hand in' : c.save ? 'Saves' : 'Pages turned', v:M.rate, fmt:v=> kN(v) + '/s', tone:''}, {k:'app', t:'Exam servers', v:M.uApp, fmt:v=> kPct(v) + ' busy', tone:M.uApp >= 1 ? 'bad' : M.uApp > .8 ? 'warm' : 'good'}, {k:'db', t:'Answers', v:M.uDb, fmt:v=> c.when==='open' ? '–' : kPct(v) + ' busy', tone:M.uDb >= 1 ? 'bad' : c.when==='open' ? '' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Students', kN], ['when', 'It is', v=> v==='open' ? '9:00' : v==='hand' ? '10:00' : '9:40'], ['early', 'The paper', v=> v ? 'is there since yesterday' : 'is sent at nine'], ['clock', 'What counts', v=> v ? 'the server’s clock' : 'your clock'], ['save', 'Saved', v=> v ? `every ${v} s` : 'never'], ['local', 'Without a net', v=> v ? 'kept in the browser' : 'lost'], ['queue', 'Handed in', v=> v ? 'into a line' : 'into the table'], ['dead', 'Exam servers', v=> APPS - v]], [['Arrives', M=> M.rate, v=> kN(v) + '/s', true], ['Exam servers', M=> M.uApp, v=> kPct(v) + ' busy', true], ['Answers', M=> M.uDb, v=> kPct(v) + ' busy', true]]),
  operate:{
    start:{rps:400000}, rps:[200, 400000], rate:'Students', per:[1, 'students'], panels:[['open', 'Nine o’clock'], ['save', 'Saving'], ['hand', 'Ten o’clock'], ['often', 'How often']],
    counts:[{k:'dead', t:'Servers that died', least:0, most:8}],
    segs:[{k:'when', t:'It is', o:[['open', '9:00'], ['write', '9:40'], ['hand', '10:00']]}, {k:'early', t:'The paper', o:[[0, 'Sent at nine'], [1, 'Sent yesterday']]}, {k:'save', t:'Saved every', o:[[0, 'Never'], [1, '1 s'], [10, '10 s'], [60, '60 s']]}, {k:'queue', t:'Handed in', o:[[0, 'Into the table'], [1, 'Into a line']]}],
    why(c, M){
      if(M.uApp >= 1) return c.when==='open' && !c.early ? `**${kN(M.rate)} papers a second**, ${PAPER} MB each, are ${kN(M.gbit)} Gb/s. The servers can send ${(APPS - c.dead)*WIRE}. The last student gets the paper after ${secs(Math.max(OPEN, M.all))}, and that is not fair.` : `The exam servers get ${kN(M.rate)} a second and can do ${kN(M.app)}.`;
      if(M.uDb >= 1) return `**${kN(M.rate)} a second** have to be written, and the tables can do ${kN(SHARDS*WRITE)}. ${c.when==='hand' ? 'Take them in first, and write them down after.' : 'Save less often.'}`;
      if(c.when==='write' && !c.save) return `All is quiet, because **nothing is saved**. If a laptop dies now, forty minutes of work are gone.`;
      if(c.when==='hand' && M.line) return `Everybody has a receipt at once. **${kN(M.line)} papers** wait in the line, and all are written after ${secs(M.clear)}.`;
      return `${c.when==='open' ? 'At nine' : c.when==='hand' ? 'At ten' : 'While they write'}, **${kN(M.rate)} a second** arrive. Servers are ${kPct(M.uApp)} busy${c.when==='open' ? '' : `, the tables ${kPct(M.uDb)}`}.`;
    },
    goals:[
      {text:'Let **400,000 students** start at nine, all in the same moment.', test:(c, M)=> c.rps >= 392000 && c.when==='open' && !M.stuck, win:'The heavy part came yesterday. At nine there is only a tiny key.'},
      {text:'It is 9:40. Lose at most **10 seconds** of work, whatever happens.', test:(c, M)=> c.rps >= 392000 && c.when==='write' && c.save && c.save <= 10 && !M.stuck, win:'Saved every ten seconds. Every second would have been too much for the tables.'},
      {text:'It is ten. Let **everybody hand in** within five seconds.', test:(c, M)=> c.rps >= 392000 && c.when==='hand' && !M.stuck, win:'Take it, say so, and write it down in peace.'},
    ],
  },
};
}
