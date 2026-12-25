/* 14-realtime.js: the live chapter "Realtime". Fans follow a match. They ask again and again, or keep a line open. One dot is many
   fans; the numbers are for all of them. Then a server with open lines falls, and everybody calls back at once. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kFailCard, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const W = 16, ASKMS = 8, JOINMS = 25, PUSH = .08, LINES = 50000, NEWS = 30, BACK = 5;   /* one goal, card or shot every 30 s */
/* fans; how: ask (every `every` seconds), wait (the answer is held back until there is news), line (open connections); n servers;
   down: one server has just died; calm: fans call back spread over 30 s; bus: servers tell each other the news; gap: fans say what they saw last */
const base = {fans:20000, how:'ask', every:10, n:2, down:0, calm:0, bus:1, gap:0};
const per = c=> c.how==='ask' ? c.fans/c.every : c.how==='wait' ? c.fans/NEWS : 0;
const left = c=> Math.max(1, c.n - c.down), calls = c=> c.down && c.how==='line' ? c.fans/c.n/(c.calm ? 30 : BACK) : 0;
function facts(c){
  const ask = per(c)*ASKMS/1000/W/left(c), push = c.how==='line' ? c.fans/NEWS*PUSH/1000/W/left(c) : 0, join = calls(c)*JOINMS/1000/W/left(c), lines = c.how==='ask' ? 0 : c.fans/left(c)/LINES;
  return {rps:per(c), ask, push, join, cpu:ask + push + join, lines, busy:Math.max(ask + push + join, lines), waste:c.how==='ask' ? 1 - Math.min(1, c.every/NEWS) : 0, late:c.how==='ask' ? c.every*500 + 40 : c.how==='wait' ? 60 : 45, miss:c.how==='line' && !c.bus && c.n > 1 ? 1 - 1/c.n : 0};
}
/* dots: a sample of what goes over the wires, at a pace the eye can follow */
const SHOW = 26;
function run(c, n, seed, keep = true){
  const f = facts(c), over = f.cpu >= 1; let S = [], up = 0; return kPlay({n, rate:SHOW, seed, keep, look:60, setup(s){ S = Array.from({length:c.n}, (_, i)=> s.st('s' + i, over ? 2 : 8)); },
    *make(r, s){
      const live = left(c), i = Math.floor(s.R()*live), sv = 's' + i, joins = c.how==='line' && c.down && s.R() < .7;
      if(c.how==='line' && !joins){ const all = c.bus ? live : 1; if(r.i % (4*all)===0) yield ['go', 'src', 's' + (Math.floor(r.i/4) % live), 60, 'cdc']; else yield 60; yield ['back', 'u', c.bus ? sv : 's0', 90, 'res']; return; }
      yield ['go', 'u', sv, 60, joins ? 'fail' : 'req']; if(c.how==='wait'){ yield ['take', S[i], 'u']; yield 500; s.free(S[i]); } else yield ['in', S[i], over ? 2000*live/SHOW*Math.min(2, f.cpu) : 30, 'u']; const hit = c.how!=='ask' || s.R() > f.waste; yield ['back', 'u', sv, 60, hit ? 'res' : 'ask'];
    }});
}
const solve = kKeep(c=>{ const f = facts(c); return Object.assign({p50:f.late, p99:f.late*2, bad:f.miss, out:per(c), cap:c.fans/f.busy}, f, f.cpu >= 1 ? {stuck:true} : {}); });
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Fans' : kN(c.fans) + ' fans', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), line = c.how==='line';
  for(let i = 0; i < c.n; i++){ const dead = i >= c.n - c.down, b = kLoad(M.cpu); N.push(kPart('s' + i, line ? 'ws' : 'app', tight ? 'S' + (i + 1) : 'Server ' + (i + 1), ...(c.n > 3 ? kAt(3.6 + (i % 2)*2.3, -1.2 + (i - (c.n - 1)/2)*1.4) : kAt(4.2, -1.2 + (i - (c.n - 1)/2)*2.5)), Object.assign(c.n > 1 ? {small:1} : {}, dead ? {state:'dead', tag:i===c.n - 1 ? 'Down' : '', low:1} : M.cpu >= 1 ? b : M.lines >= 1 ? {state:'over', tag:'No lines left'} : line || c.how==='wait' ? {state:'ok', tag:tight ? '' : kN(c.fans/left(c)) + ' lines'} : tight ? {state:b.state, tag:''} : b, (tight || c.n > 2) && i && !dead ? {tag:''} : {}))); E.push(['u', 's' + i]); }
  if(line){ N.push(kPart('src', 'kafka', 'News', ...kAt(c.n > 3 ? 8.6 : 7.6, -1.2))); for(let i = 0; i < c.n; i++) if(c.bus || i===0) if(i < c.n - c.down) E.push(['src', 's' + i]); } return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  ask:(c, M)=> ['Asking for news', kRow('Fans', kN(c.fans)) + kRow('Each asks', c.how==='ask' ? `every ${c.every} s` : 'once, and waits') + kRow('Questions', kN(M.rps) + '/s', M.cpu >= 1 ? 'bad' : '') + kRow('“Nothing new”', kPct(M.waste), M.waste > .5 ? 'bad' : 'good') + kRow('News comes after', kMs(M.late), M.late > 1000 ? 'bad' : 'good')],
  ways:(c)=> ['Requests a second', kBars([['Ask every 10 s', {how:'ask', every:10}], ['Ask every 2 s', {how:'ask', every:2}], ['Wait for news', {how:'wait'}], ['Open line', {how:'line'}]].map(([t, o])=>{ const X = like(c, Object.assign({down:0}, o)); return [t, X.rps, kN(X.rps), X.cpu >= 1 ? 'bad' : 'good', c.how===o.how && (c.how!=='ask' || c.every===o.every)]; })) + kRow('News after', kMs(M0(c)))],
  lines:(c, M)=> ['Open lines', kRow('Fans', kN(c.fans)) + kRow('Lines on a server', kN(c.fans/left(c)), M.lines >= 1 ? 'bad' : 'good') + kRow('It can hold', kN(LINES)) + kRow('Memory for one', '10 KB') + kRow('Memory in all', kN(c.fans*10/1000) + ' MB') + kRow('Work with them', kPct(M.cpu), 'good')],
  bus:(c, M)=> ['Goal! Who hears of it?', kRow('Told to', c.bus ? 'all servers' : 'server 1', c.bus ? 'good' : 'bad') + kRow('Fans on it', c.bus ? 'all' : kPct(1/c.n)) + kRow('They hear nothing', kPct(M.miss), M.miss ? 'bad' : 'good') + kRow('Each server tells', 'its own fans')],
  back:(c, M)=> ['Everybody calls back', kRow('Lines lost', kN(c.fans/c.n)) + kRow('They call back', c.calm ? 'spread over 30 s' : 'within 5 s') + kRow('New lines', kN(calls(c)) + '/s') + kRow('One needs', kMs(JOINMS)) + kRow('The others are', kPct(M.cpu) + ' busy', M.cpu >= 1 ? 'bad' : 'good')],
  gap:(c)=> ['Away for 20 seconds', kRow('Fan', 'last saw number 41') + kRow('Calls back', c.gap ? '“after 41, please”' : '“hello”', c.gap ? 'good' : 'bad') + kRow('Gets', c.gap ? '42, 43, then live' : 'only what comes now', c.gap ? 'good' : 'bad') + kRow('Missed', c.gap ? 'nothing' : 'a goal', c.gap ? 'good' : 'bad')],
  sum:(c, M)=> ['The whole design', kRow('Fans', kN(c.fans)) + kRow('Open lines', kN(c.fans/left(c)) + ' a server') + kRow('News after', kMs(M.late), 'good') + kRow('Servers busy', kPct(M.cpu), 'good') + kRow('One dies', 'come back slowly')],
};
const M0 = c=> solve(c).late;
SD_LIVE.realtime = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'nothing new'], ['cdc', 'news'], ['fail', 'calls back']], slow:5,
  cards:(c, M)=> [{k:'late', t:'News comes after', v:M.stuck ? NaN : M.late, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck || M.late > 3000 ? 'bad' : M.late > 500 ? 'warm' : 'good'}, {k:'rps', t:'Requests', v:M.rps + calls(c), fmt:v=> kN(v) + '/s', tone:''}, {k:'cpu', t:'Servers busy', v:M.cpu, fmt:kPct, tone:M.cpu >= .9 ? 'bad' : M.cpu >= .7 ? 'warm' : 'good'}, M.miss ? {k:'bad', t:'Hear nothing', v:M.miss, fmt:kPct, tone:'bad'} : {k:'lines', t:'Lines in use', v:M.lines, fmt:kPct, tone:M.lines >= 1 ? 'bad' : M.lines > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['fans', 'Fans', kN], ['how', 'They', v=> ({ask:'ask again and again', wait:'ask, and the answer waits', line:'keep a line open'})[v]], [c=> c.how==='ask' ? c.every : null, 'Each asks every', v=> v + ' s'], ['n', 'Servers'], ['down', 'Servers down'], ['calm', 'They call back', v=> v ? 'over 30 s' : 'at once'], ['bus', 'News goes to', v=> v ? 'all servers' : 'one server'], ['gap', 'After a break', v=> v ? 'they say what they saw last' : 'they start anew']], [['Requests', M=> M.rps, v=> kN(v) + '/s', true], ['News comes after', M=> M.late, kMs, true], ['Servers busy', M=> M.cpu, kPct, true], ['Hear nothing', M=> M.miss, kPct, true]]),
  operate:{
    start:{fans:60000, n:3}, counts:[{k:'n', t:'Servers', unit:'server', most:5, down:'down'}], panels:[['ways', 'Compare'], ['lines', 'Open lines'], ['back', 'Calling back']],
    segs:[{k:'fans', t:'Fans', o:[[20000, '20,000'], [60000, '60,000'], [200000, '200,000']]}, {k:'how', t:'They', o:[['ask', 'Keep asking'], ['wait', 'Wait for news'], ['line', 'Keep a line open']]}, {k:'every', t:'Each asks every', when:S=> S.how==='ask', o:[[10, '10 s'], [2, '2 s'], [1, '1 s']]}, {k:'calm', t:'After a break they call back', when:S=> S.how==='line', o:[[0, 'At once'], [1, 'Over 30 s']]}, {k:'bus', t:'News goes to', when:S=> S.how==='line', o:[[0, 'One server'], [1, 'All servers']]}],
    fix(c){ if(c.how!=='line'){ c.bus = 1; } return c; },
    why(c, M){
      if(M.join > .5 && M.cpu >= 1) return `${kN(c.fans/c.n*c.down)} fans lost their line and all call back within five seconds. That is **${kN(calls(c))}** new lines a second, and each is work. The other servers may fall next.`;
      if(M.cpu >= 1) return `${kN(M.rps)} questions a second, and **${kPct(M.waste)}** of the answers are “nothing new”.`;
      if(M.lines >= 1) return `Open lines cost little work, but each needs memory. One server can hold ${kN(LINES)}, and here it would need **${kN(c.fans/left(c))}**.`;
      if(M.miss) return `The news reaches one server. Fans on the others keep their line open and **hear nothing**.`;
      return c.how==='ask' ? `Each fan asks every ${c.every} s, so news is **${kMs(M.late)}** old on average, and ${kPct(M.waste)} of the questions are for nothing.` : `News arrives after **${kMs(M.late)}**. The servers are ${kPct(M.cpu)} busy and hold ${kN(c.fans/left(c))} lines each.`;
    },
    goals:[
      {text:'Bring news to 60,000 fans in **under 100 ms**.', test:(c, M)=> c.fans >= 60000 && !M.stuck && M.late < 100 && M.lines < 1 && !M.miss, win:'Nobody asks. They are told.'},
      {text:'Do it for **200,000** fans.', test:(c, M)=> c.fans===200000 && !M.stuck && M.late < 100 && M.lines < 1 && !M.miss, win:'Lines need memory, so they need more servers.'},
      {text:'Let one server **die**, and keep the others standing.', test:(c, M)=> c.how==='line' && c.down >= 1 && !M.stuck && M.lines < 1.01 && !M.miss, win:'They come back a little at a time.'}],
  },
};
}
