/* 14-client-server.js: the live chapter "Clients, servers and tiers". A page needs five files, one piece of program work
   and one look at the data. First one machine does all three jobs, then each job gets its own machines. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kCards, kDiff, kDots, kFail, kFailCard, kGrow, kKeep, kLoad, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 4, FILES = 5, FILE = 1.5, APP = 15, DB = 5, HOP = 1;
/* split 0: one machine; 1: the database has its own; 2: the files too. app: app servers, down of them broken, dbdown */
const base = {rps:20, split:0, app:1, down:0, dbdown:0};
const jobs = c=> c.split===0 ? {one:FILES*FILE + APP + DB} : c.split===1 ? {one:FILES*FILE + APP, db:DB} : {web:FILES*FILE, app:APP, db:DB};
const cap = c=>{ const J = jobs(c), o = {}; Object.keys(J).forEach(k=> o[k] = (k==='app' ? Math.max(0, c.app - c.down) : k==='one' ? c.down ? 0 : 1 : c.dbdown ? 0 : 1)*W*1000/J[k]); if(o.web===0) o.web = W*1000/J.web; if(c.split===2) o.web = W*1000/J.web; return o; };
function run(c, n, seed, keep = true){
  let S = {}, A = [];
  return kPlay({n, rate:c.rps, seed, keep, look:3, setup(s){ S = {one:s.st('one', W), web:s.st('web', W), db:s.st('db', W)}; A = Array.from({length:Math.max(0, c.app - c.down)}, ()=> s.st('app', W)); },
    *make(r, s){
      const door = c.split < 2 ? 'one' : 'web', D = S[door], dead = c.split < 2 && c.down; const no = function*(){ r.bad = 1; yield ['back', 'u', door, RTT/2, 'fail']; };
      yield ['go', 'u', door, RTT/2]; if(dead){ yield* no(); return; }
      if(c.split===2){ if(!A.length){ yield* no(); return; } let x = A[Math.floor(s.R()*A.length)]; A.forEach(y=>{ if(y.busy + y.q.length < x.busy + x.q.length) x = y; }); yield ['go', 'web', 'app', HOP/2]; yield ['in', x, s.exp(APP), 'web']; } else yield ['in', D, s.exp(APP), 'u'];
      const from = c.split===2 ? 'app' : 'one';
      if(c.split){ yield ['go', from, 'db', HOP/2, 'ask']; if(c.dbdown){ yield* no(); return; } yield ['in', S.db, s.exp(DB), from, 'ask']; yield ['back', from, 'db', HOP/2]; } else { if(c.dbdown){ yield* no(); return; } yield ['in', D, s.exp(DB), null]; }
      if(c.split===2) yield ['back', 'web', 'app', HOP/2]; yield ['back', 'u', door, RTT/2];
      yield ['all', Array.from({length:FILES}, function*(){ yield ['go', 'u', door, RTT/2, 'row']; yield ['in', D, s.exp(FILE), 'u', 'row']; yield ['back', 'u', door, RTT/2]; })];
    }});
}
const solve = kKeep(c=>{
  const C = cap(c), all = Object.assign({}, C), busy = {}; Object.keys(C).forEach(k=> busy[k] = C[k] ? c.rps/C[k] : 0); const dead = c.dbdown || (c.split < 2 ? c.down : c.app <= c.down), o = {cap:Math.min(...Object.values(all).filter(v=> v > 0)), busy:Math.max(...Object.values(busy)), of:busy, machines:c.split===0 ? 1 : c.split===1 ? 2 : 2 + c.app};
  o.at = Object.keys(busy).sort((a, b)=> busy[b] - busy[a])[0];
  if(!dead && o.busy >= 1) return Object.assign(o, {stuck:true, out:o.cap, bad:0}); return Object.assign(kStats(run(c, 16000, 7, false), c.rps), o);
});
const NAMES = {one:'One machine', web:'Web server', app:'App servers', db:'Database'};
function scene(c, tight){
  const N = [kPart('u', 'client', 'Cooks', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), L = k=> M.of[k] >= 1 ? kLoad(1) : kLoad(M.of[k]), dead = {state:'dead', tag:'Down'};
  if(c.split < 2){ N.push(kPart('one', 'app', c.split ? tight ? 'Files, app' : 'Files and app' : 'One machine', 3.6, 0, c.down ? dead : Object.assign({pips:1}, L('one')))); E.push(['u', 'one']); }
  else { N.push(kPart('web', 'web', tight ? 'Web' : 'Web server', 2.9, 0, L('web'))); N.push(kPart('app', 'app', c.app > 1 ? `${tight ? 'App' : 'App servers'} ×${c.app}` : tight ? 'App' : 'App server', 5.7, tight ? 1.4 : 0, c.app <= c.down ? Object.assign({n:Math.min(6, c.app), down:c.down}, dead) : Object.assign({n:Math.min(6, c.app), down:c.down}, L('app')))); E.push(['u', 'web'], ['web', 'app']); }
  if(c.split){ N.push(kPart('db', 'sql', 'Database', c.split===2 ? 8.5 : 7, 0, c.dbdown ? dead : L('db'))); E.push([c.split===2 ? 'app' : 'one', 'db']); } return {nodes:N, edges:E};
}
const PANELS = {
  jobs:()=> ['The work behind one page', kBars([[`${FILES} files`, FILES*FILE, FILES*FILE + ' ms'], ['The program', APP, APP + ' ms', '', true], ['The data', DB, DB + ' ms']]) + kRow('Together', FILES*FILE + APP + DB + ' ms')],
  grow:(c, M)=> ['If it stays like this', kGrow(c.rps, M.cap)],
  tiers:(c, M)=> ['How busy is each part?', kBars(Object.keys(M.of).map(k=> [NAMES[k], Math.min(1, M.of[k]), kPct(M.of[k]), M.of[k] >= .9 ? 'bad' : '', k===M.at])) + kRow('First to fill up', NAMES[M.at], '')],
  broke:(c, M)=> ['What still works?', kRow('The files', c.split===2 || !c.down ? 'yes' : 'no', c.split===2 || !c.down ? 'good' : 'bad') + kRow('The program', (c.split===2 ? c.app > c.down : !c.down) ? 'yes' : 'no', (c.split===2 ? c.app > c.down : !c.down) ? 'good' : 'bad') + kRow('The data', c.dbdown || !c.split && c.down ? 'no' : 'yes', c.dbdown || !c.split && c.down ? 'bad' : 'good') + kRow('Pages that fail', kPct(M.bad), M.bad ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', Object.keys(M.of).map(k=> kRow(NAMES[k], kPct(M.of[k]) + ' busy')).join('') + kRow('Machines', M.machines)],
};
SD_LIVE['client-server'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'a query'], ['fail', 'failed']],
  cards:(c, M)=> kCards(M, [kBusyCard(M.busy, 'Busiest part'), kFailCard(M.bad)]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Pages', v=> kN(v) + '/s'], ['split', 'Machines for', v=> ['everything: one', 'data, and the rest', 'files, program, data'][v]], [c=> c.split===2 ? c.app - c.down : null, 'App servers working'], ['dbdown', 'The database', v=> v ? 'down' : 'works']], [['It can carry', M=> M.cap, v=> kN(v) + '/s'], ['Busiest part', M=> M.busy, kPct, true], kP99, kFail]),
  operate:{
    start:{rps:100}, rps:[10, 2000], rate:'Pages', counts:[{k:'app', t:'App servers', most:8, down:'down', when:S=> S.split===2}],
    segs:[{k:'split', t:'Its own machine for', o:[[0, 'Nothing'], [1, 'The data'], [2, 'Files, program, data']]}, {k:'dbdown', t:'The database', o:[[0, 'Works'], [1, 'Is down']]}], panels:[['tiers', 'How busy'], ['jobs', 'The work'], ['broke', 'Breaking']],
    why(c, M){
      if(c.dbdown) return `The database is down. ${c.split===2 ? 'The web server still hands out files and the app servers still run, but every page needs data, so every page fails.' : 'Every page needs data, so every page fails.'}`;
      if(M.bad > .5) return 'No app server is left, so nobody can build a page. Bring one back.';
      if(M.stuck) return `${NAMES[M.at]} can carry **${kN(M.cap)}** pages a second and ${kN(c.rps)} arrive. ${c.split===0 ? 'It does the files, the program and the data, all at once.' : M.at==='app' ? 'More app servers would help. More of anything else would not.' : M.at==='one' ? 'It still does the files and the program.' : 'It is the only one of its kind.'}`;
      return `${NAMES[M.at]} ${M.at==='app' ? 'are' : 'is'} the busiest part at **${kPct(M.busy)}**. This design can carry **${kN(M.cap)}** pages a second on ${M.machines} machine${M.machines > 1 ? 's' : ''}.`;
    },
    goals:[
      {text:'Ask more of the **one machine** than it can do.', test:(c, M)=> c.split===0 && !!M.stuck, win:'Three jobs, one set of hands.'},
      {text:'Carry **450** pages a second.', test:(c, M)=> c.rps >= 450 && !M.stuck && M.bad < .001, win:'Once the jobs are apart, you add hands only where they are missing.'},
      {text:'Keep 450 while one app server is **down**.', test:(c, M)=> c.rps >= 450 && c.down > 0 && !M.stuck && M.bad < .001, win:'The others look the same, so they can take over.'},
      {text:'Find the part you **cannot** lose.', test:(c, M)=> c.split===2 && c.dbdown===1, win:'The data exists once. Copies of it are a chapter of their own.'}],
  },
};
}
