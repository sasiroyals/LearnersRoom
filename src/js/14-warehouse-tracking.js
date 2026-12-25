/* 14-warehouse-tracking.js: the live design "Warehouse tracking". Every parcel is scanned six times on its way, and some scans arrive an hour late.
   What the board says about wrong places is counted on 20,000 parcels whose scans are really mixed up on the way. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRand, kRow } from './13u-live-kit.js';
{
const DEAF = .06, LATE = 60, GAP = 90, STOPS = 6, TWICE = .02, TABLE = 6000, PART = 4000, PARTS = 16, LIVE = 50e6, NOW = 100, LINE = 150, DAY = 86400, ID = 36, RTT = 60;
/* scans made where there is no signal; minutes until such a one is sent, and minutes between two scans, on average; scans of a parcel; scans sent twice; scans one table takes in a second, and one of the parts; parcels on their way; bytes for "where is it now", for a line of its story, and for a scan's number */
/* rps scans a second; keep: the scanner keeps what it cannot send; time: the time of the scan counts (else: the last to arrive); num: each scan has a number; split: a stream in parts, and the place in memory;
   skew: scanners' clocks are wrong; fix: the wrong clock is worked out; ask: people ask for their parcel */
const base = {rps:20, keep:0, time:0, num:0, split:0, skew:0, fix:0, ask:0};
const mixed = kKeep(({time, skew, fix})=>{ const R = kRand(8), nor = ()=> Math.sqrt(-2*Math.log(1 - R()))*Math.cos(6.2832*R()), N = 20000; let bad = 0;
  for(let i = 0; i < N; i++){ let t = 0, best = -1, top = -1e9; for(let k = 0; k < STOPS; k++){ t += 3 - Math.log(1 - R())*GAP; const late = R() < DEAF ? -Math.log(1 - R())*LATE : 0, off = nor()*15, says = t + (skew && !fix ? off : 0), key = time ? says : t + late; if(key > top){ top = key; best = k; } } if(best!==STOPS - 1) bad++; } return bad/N; });
const load = c=>{ const come = c.rps*(c.keep ? 1 : 1 - DEAF), top = c.split ? PART*PARTS : TABLE, wrong = mixed({time:c.time, skew:c.skew, fix:c.fix}), day = c.rps*DAY;
  return {come, top, use:come*(c.keep ? 1 + TWICE : 1)/top, lost:c.keep ? 0 : day*DEAF, wrong:c.keep ? wrong : 0, many:c.keep && !c.num ? day*TWICE : 0, day, reads:c.ask ? 30000 : 0, story:day*LINE*90/1e12}; };
const thin = c=> Math.max(1, Math.round(c.rps/50));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1; let S;
  return kPlay({n, rate:c.rps/z, seed, keep, look:80,
    setup(s){ S = s.st('tab', 8); if(!keep) return; if(c.ask){ const g = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'who', 'now', 120, 'ask']; yield ['back', 'who', 'now', 120, 'ask']; }); s.at(s.t + 160, g); }; g(); } if(c.split){ const h = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'str', 'now', 140, 'cdc']; }); s.at(s.t + 280, h); }; h(); } },
    *make(r, s){
      const deaf = keep && s.R() < DEAF*2; yield s.exp(3); if(deaf){ if(!c.keep){ yield ['go', 'u', 'in', RTT/2, 'fail']; r.bad = 1; return; } yield 260; }
      yield ['go', 'u', 'in', RTT/2, deaf ? 'wait' : 'req']; yield 1; const to = c.split ? 'str' : 'tab'; yield ['go', 'in', to, 2, deaf ? 'wait' : 'up']; if(!c.split) yield ['in', S, s.exp(8/TABLE*1000)*z, 'in', 'up']; else yield 2; yield ['back', 'in', to, 2, 'res']; yield ['back', 'u', 'in', RTT/2];
      if(c.split && keep){ yield ['go', 'str', 'tab', 100, 'cdc']; }
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use, bad:c.keep ? 0 : DEAF}); return L.use >= 1 ? Object.assign(o, {stuck:true, come:L.come, out:L.top}) : o; });
const few = v=> v < .5 ? 'none' : kN(Math.round(v));
function scene(c, tight){
  const N = [kPart('u', 'client', 'Scanners', ...kAt(0, 0), c.keep ? {tag:'keep a list', state:''} : {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), x = c.split ? 8.8 : 6.4;
  N.push(kPart('in', 'gateway', tight ? 'Take in' : 'Taking in', ...kAt(3.1, 0), {n:2, tag:''})); E.push(['u', 'in']);
  if(c.split){ N.push(kPart('str', 'stream', tight ? 'Parts' : PARTS + ' parts', ...kAt(6, 0), kLoad(M.use))); E.push(['in', 'str'], ['str', 'tab']); } else E.push(['in', 'tab']);
  N.push(kPart('tab', c.split ? 'nosql' : 'sql', c.split ? tight ? 'Story' : 'The whole story' : 'Parcels', ...kAt(x, 0), c.split ? {n:3, tag:''} : kLoad(M.use)));
  if(c.split){ N.push(kPart('now', 'cache', tight ? 'Now' : 'Where is it now?', ...kAt(6.1, 2.7), {low:1, tag:''})); E.push(['str', 'now']); }
  if(c.ask){ N.push(kPart('who', 'client', tight ? 'You' : 'You, at home', ...kAt(3, 2.8), {low:1, small:1, tag:''})); E.push(['who', 'now']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  one:(c, M)=> ['A parcel on its way', kRow('8:10', 'hall 3, shelf 40') + kRow('9:55', 'hall 3, door 5') + kRow('10:02', 'truck 71', 'good') + kRow('Scans', kN(c.rps) + '/s') + kRow('Parcels table', kPct(M.use) + ' busy', M.use >= 1 ? 'bad' : 'good')],
  deaf:(c, M)=> ['Between the shelves', kRow('No signal at', kPct(DEAF) + ' of scans') + kRow('The scanner', c.keep ? 'keeps it' : 'gives up', c.keep ? 'good' : 'bad') + kRow('Is sent after', c.keep ? 'an hour or so' : 'never', c.keep ? 'warm' : 'bad') + kRow('Scans lost', M.lost ? kN(M.lost) + ' a day' : 'none', M.lost ? 'bad' : 'good') + kRow('Ben can go on', c.keep ? 'yes' : 'he scans again', c.keep ? 'good' : 'bad')],
  order:(c, M)=> ['An old scan comes late', kRow('10:02', 'truck 71, at once') + kRow('9:55', 'door 5, 45 min late', 'warm') + kRow('What counts', c.time ? 'time of the scan' : 'what came last', c.time ? 'good' : 'bad') + kRow('So it is', c.time ? 'in truck 71' : 'at door 5', c.time ? 'good' : 'bad') + kRow('In the wrong place', M.wrong > .0001 ? pc(M.wrong) + ' of parcels' : 'none', M.wrong > .001 ? 'bad' : 'good')],
  many:(c, M)=> ['“Did you get it?”', kRow('Scan 4711', 'sent, and stored') + kRow('The answer', 'gets lost', 'warm') + kRow('Scan 4711', 'sent again') + kRow('Counted', c.num ? 'once' : 'twice', c.num ? 'good' : 'bad') + kRow('Too many', M.many ? kN(M.many) + ' a day' : 'none', M.many ? 'bad' : 'good') + kRow('Numbers of a day', c.num ? (M.day*ID/1e9 < 1 ? Math.round(M.day*ID/1e6) + ' MB' : Math.round(M.day*ID/1e9) + ' GB') : '–')],
  split:(c, M)=> ['All halls of the country', kBars([['Scans', M.come, kN(M.come) + '/s', M.use >= 1 ? 'bad' : ''], [c.split ? PARTS + ' parts' : 'One table', M.top, kN(M.top) + '/s', c.split ? 'good' : '']]) + kRow('Busy', kPct(M.use), M.use >= 1 ? 'bad' : 'good') + kRow('One parcel', c.split ? 'always the same part' : 'in the one table', 'good') + kRow('So its scans', 'stay in line', 'good') + kRow('In a day', kN(M.day))],
  ask:(c, M)=> ['“Where is my parcel?”', kRow('Ask', kN(30000) + '/s') + kRow('In memory', 'only the last place', 'good') + kRow('Parcels', kN(LIVE) + ' × ' + NOW + ' bytes') + kRow('Together', LIVE*NOW/1e9 + ' GB', 'good') + kRow('The whole story', M.story < 1 ? Math.round(M.story*1000) + ' GB' : Math.round(M.story) + ' TB in 90 days') + kRow('An answer takes', 'a millisecond', 'good')],
  clock:(c, M)=> ['This scanner is 15 min fast', kRow('It says', '10:17') + kRow('It is sent', '10:18, its time') + kRow('It arrives', '10:03, our time') + kRow('So take off', c.fix ? '15 minutes' : '?', c.fix ? 'good' : 'bad') + kRow('It was', c.fix ? '10:02' : '10:17', c.fix ? 'good' : 'bad') + kRow('In the wrong place', M.wrong > .0001 ? pc(M.wrong) + ' of parcels' : 'none', M.wrong > .001 ? 'bad' : 'good')],
  miss:(c, M)=> ['The parcel nobody scans', kRow('Last seen', 'yesterday, door 5', 'warm') + kRow('Should be', 'in Lyon by now') + kRow('A scan for that?', 'no', 'bad') + kRow('So a clock asks', 'who was quiet?', 'good') + kRow('Answer', 'a list, each morning', 'good')],
  keep:(c, M)=> ['How long to keep the story?', kBars([7, 90, 730].map(d=> [d===730 ? '2 years' : d + ' days', M.day*LINE*d/1e12, Math.round(M.day*LINE*d/1e12) + ' TB', d===730 ? 'bad' : '', d===90])) + kRow('Most questions', 'in the first week') + kRow('“It never came”', 'within 90 days') + kRow('The place now', LIVE*NOW/1e9 + ' GB, always', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Scans', kN(c.rps) + '/s') + kRow('Lost', few(M.lost), M.lost ? 'bad' : 'good') + kRow('Counted twice', few(M.many), M.many ? 'bad' : 'good') + kRow('In the wrong place', M.wrong > .0001 ? pc(M.wrong) : 'none', M.wrong > .001 ? 'bad' : 'good') + kRow('The parts', kPct(M.use) + ' busy', 'good') + kRow('Questions', kN(30000) + '/s, from memory', 'good')],
};
const pc = v=> v < .1 ? (v*100).toFixed(1) + '%' : kPct(v);
SD_LIVE['warehouse-tracking'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:7, thin, legend:[['wait', 'sent much later'], ['fail', 'no signal'], ['cdc', 'passed on'], ['ask', 'where is it?']], warm:()=> 600,
  cards:(c, M)=> [{k:'rps', t:'Scans', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'lost', t:'Scans lost', v:M.lost, fmt:v=> v < .5 ? 'none' : kN(v) + ' a day', tone:M.lost ? 'bad' : 'good'}, {k:'wrong', t:'In the wrong place', v:M.wrong, fmt:v=> v < .0001 ? 'none' : pc(v), tone:M.wrong > .001 ? 'bad' : 'good'}, {k:'busy', t:c.split ? 'The parts' : 'Parcels table', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Scans', v=> kN(v) + '/s'], ['keep', 'Without a signal', v=> v ? 'kept and sent later' : 'lost'], ['time', 'What counts', v=> v ? 'when it was scanned' : 'what came last'], ['num', 'Sent twice', v=> v ? 'counts once' : 'counts twice'], ['split', 'Scans go', v=> v ? 'into ' + PARTS + ' parts' : 'into one table'], ['ask', 'You ask', v=> v ? 'the memory' : 'nobody'], ['skew', 'Scanners’ clocks', v=> v ? 'are wrong' : 'are right'], ['fix', 'The mistake', v=> v ? 'is worked out' : 'stays']], [['Scans lost', M=> M.lost, v=> v < .5 ? 'none' : kN(v) + ' a day', true], ['In the wrong place', M=> M.wrong, v=> v < .0001 ? 'none' : pc(v), true], ['Counted twice', M=> M.many, v=> v < .5 ? 'none' : kN(v) + ' a day', true], ['Busy', M=> M.use, kPct, true]]),
  operate:{
    start:{rps:20}, rps:[10, 20000], rate:'Scans', panels:[['deaf', 'No signal'], ['order', 'Late scans'], ['many', 'Twice'], ['split', 'Parts']],
    segs:[{k:'keep', t:'Without a signal', o:[[0, 'Lost'], [1, 'Kept, sent later']]}, {k:'time', t:'What counts', o:[[0, 'What came last'], [1, 'When it was scanned']]}, {k:'num', t:'Sent twice', o:[[0, 'Counts twice'], [1, 'Counts once']]}, {k:'split', t:'Scans go into', o:[[0, 'One table'], [1, '16 parts']]}, {k:'skew', t:'Scanners’ clocks', o:[[0, 'Right'], [1, 'Wrong']]}, {k:'fix', t:'The mistake', when:S=> !!S.skew, o:[[0, 'Stays'], [1, 'Worked out']]}],
    why(c, M){
      if(M.stuck) return `**${kN(M.come)} scans a second** come, and one table takes ${kN(TABLE)}. The scanners wait, and so do the people who hold them.`;
      if(M.lost) return `Between the shelves there is no signal. ${kPct(DEAF)} of the scans, **${kN(M.lost)} a day**, never arrive.`;
      if(M.wrong > .001) return `**${pc(M.wrong)} of the parcels** are shown in a place where they are no longer. ${c.time ? 'Each scan says when it was made, but by a clock that is wrong.' : 'An old scan came late, and what comes last wins.'}`;
      if(M.many) return `Every parcel is where it should be. But a scan that is sent again counts twice: **${kN(M.many)} a day** too many.`;
      return `No scan is lost, none counts twice, and every parcel is in the right place. ${c.split ? 'The parts are' : 'The table is'} ${kPct(M.use)} busy.`;
    },
    goals:[
      {text:'Lose **no scan**, and show every parcel in the **right place**.', test:(c, M)=> !M.stuck && !M.lost && M.wrong < .001, win:'Kept in the scanner, and put in order by the time of the scan.'},
      {text:'Take **20,000 scans** a second, and count each one once.', test:(c, M)=> c.rps >= 19600 && !M.stuck && !M.lost && M.wrong < .001 && !M.many, win:'Split by parcel, so that the scans of one stay in line.'},
      {text:'The scanners’ **clocks are wrong**. Get every parcel right all the same.', test:(c, M)=> c.rps >= 19600 && c.skew && !M.stuck && !M.lost && M.wrong < .001 && !M.many, win:'The scanner says what time it thinks it is. The difference is its mistake.'},
    ],
  },
};
}
