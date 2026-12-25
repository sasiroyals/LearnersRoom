/* 14-outbox-cdc.js: the live chapter "Outbox and change data capture". An order is saved in the database and told to others. The
   service dies between two steps now and then; each order is followed, so lost and invented ones are counted. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 8, SAVE = 8, SENDMS = 3, CRASH = .01, ASK = 4;
/* how: two (save, then send), first (send, then save), box (the event is saved with the order, a sender picks it up), log (the
   database's own log is read); crash; every: ms between two looks into the box; ids: readers skip what they know */
const base = {rps:200, how:'two', crash:0, every:1000, ids:0};
function run(c, n, seed, keep = true){
  let D; const wait = {box:c.every, log:0}[c.how]; return kPlay({n, rate:c.rps, seed, keep, look:4, setup(s){ D = s.st('db', W); },
    *make(r, s){
      const dies = c.crash && s.R() < CRASH; r.saved = 0; r.told = 0; yield ['go', 'u', 'app', RTT/2]; const save = ['in', D, s.exp(SAVE), 'app', 'ask'], send = ['go', 'app', 'topic', SENDMS, 'cdc'];
      if(c.how==='two'){ yield ['go', 'app', 'db', .5, 'ask']; yield save; r.saved = 1; r.at = s.t; if(dies){ yield ['back', 'u', 'app', RTT/2, 'fail']; return; } yield ['back', 'app', 'db', .5]; yield send; r.told = 1; r.late = s.t - r.at; }
      else if(c.how==='first'){ yield send; r.told = 1; r.late = 0; if(dies){ yield ['back', 'u', 'app', RTT/2, 'fail']; return; } yield ['go', 'app', 'db', .5, 'ask']; yield save; r.saved = 1; yield ['back', 'app', 'db', .5]; }
      else { yield ['go', 'app', 'db', .5, 'ask']; yield save; r.saved = 1; const at = s.t; yield ['back', 'app', 'db', .5];
        s.side(function*(){ yield c.how==='box' ? wait - at % wait : 5; if(c.how==='box'){ yield ['back', 'relay', 'db', 1, 'cdc', 40]; } else yield ['go', 'db', 'relay', 1, 'cdc', 40]; yield ['go', 'relay', 'topic', SENDMS, 'cdc']; r.told++; r.late = s.t - at; if(c.crash && s.R() < CRASH){ yield 50; yield ['go', 'relay', 'topic', SENDMS, 'fail']; r.told++; } }); }
      yield ['back', 'u', 'app', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const extra = c.how==='box' ? ASK*1000/c.every + c.rps*2 : 0, busy = c.rps*SAVE/1000/W + extra/1000/W, o = {busy, extra, cap:c.rps/busy, bad:0}; if(busy >= 1) return Object.assign(o, {stuck:true, out:o.cap, lost:NaN, ghost:NaN, twice:NaN, late:NaN});
  const q = run(c, 9000, 7, false).filter(r=> !r.bg), n = q.length, L = q.filter(r=> r.late!=null).map(r=> r.late).sort((a, b)=> a - b); return Object.assign(kStats(q, c.rps), o, {lost:q.filter(r=> r.saved && !r.told).length/n, ghost:q.filter(r=> !r.saved && r.told).length/n, twice:c.ids ? 0 : q.filter(r=> r.told > 1).length/n, late:L[L.length >> 1]});
});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), via = c.how==='box' || c.how==='log';
  N.push(kPart('app', 'app', tight ? 'Orders' : 'Order service', 3.2, 0), kPart('db', 'sql', 'Database', ...kAt(5.4, -2.6), kLoad(M.busy)), kPart('topic', 'kafka', tight ? 'Topic' : 'Topic “orders”', ...kAt(via ? 8 : 6, via ? -.3 : .4), {low:1, tag:tight ? '' : 'Mails, stock'})); E.push(['u', 'app'], ['app', 'db']); if(!via) E.push(['app', 'topic']);
  if(via){ N.push(kPart('relay', c.how==='log' ? 'cdc' : 'worker', c.how==='log' ? tight ? 'Log' : 'Log reader' : 'Sender', ...kAt(8.2, -3.4), {small:1})); E.push(c.how==='log' ? ['db', 'relay'] : ['relay', 'db'], ['relay', 'topic']); } return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), day = (c, v)=> v ? kN(v*c.rps*86400) : 'none', fine = v=> v > 0 && v < .1 ? (v*100).toFixed(1) + '%' : kPct(v);
const PANELS = {
  steps:(c)=> ['One order', ({two:[['1.', 'save the order'], ['2.', 'tell the topic']], first:[['1.', 'tell the topic'], ['2.', 'save the order']], box:[['1.', 'save order and event'], ['', 'in one transaction'], ['2.', 'the sender tells it']], log:[['1.', 'save the order'], ['2.', 'the log is read'], ['3.', 'and told']]})[c.how].map(([a, b])=> kRow(a, b)).join('') + kRow('Dies in between', ({two:'saved, never told', first:'told, never saved', box:'told a bit later', log:'told a bit later'})[c.how], c.how==='two' || c.how==='first' ? 'bad' : 'good')],
  day:(c, M)=> ['In one day', kRow('Orders', kN(c.rps*86400)) + kRow('Saved, never told', day(c, M.lost), M.lost ? 'bad' : 'good') + kRow('Told, never saved', day(c, M.ghost), M.ghost ? 'bad' : 'good') + kRow('Told twice', day(c, M.twice), M.twice ? 'bad' : 'good')],
  box:()=> ['Saved in one step', kRow('orders', 'id 512, lamp, $40') + kRow('outbox', 'order 512 placed') + kRow('Both or none', 'one transaction', 'good') + kRow('Told', 'cross it off')],
  every:(c)=> ['How often to look?', kBars([5000, 1000, 100, 10].map(v=>{ const X = like(c, {how:'box', every:v}); return ['Every ' + kMs(v), X.late, 'late ' + kMs(X.late), '', c.how==='box' && v===c.every]; })) + kRow('Looks into the box', kN(1000/c.every) + '/s') + kRow('Database busy', kPct(like(c, {how:'box'}).busy))],
  log:(c, M)=> ['Out of the box, or out of the log', kBars([['Box, late', like(c, {how:'box'}).late], ['Log, late', like(c, {how:'log'}).late]].map(([t, v], i)=> [t, v, kMs(v), i ? 'good' : ''])) + kRow('Extra work, box', kN(like(c, {how:'box'}).extra) + ' queries/s') + kRow('Extra work, log', 'none', 'good') + kRow('The log also has', 'changes by hand')],
  full:(c)=> ['If the log reader is down', kRow('The database keeps', 'all it has not read') + kRow('Written a day', kN(c.rps*86400*.6/1e6) + ' GB') + kRow('A free disk of', '100 GB') + kRow('Full after', (100/(c.rps*86400*.6/1e6)).toFixed(1) + ' days', 'bad') + kRow('So', 'watch how far behind')],
  sum:(c, M)=> ['The whole design', kRow('Never told', day(c, M.lost), 'good') + kRow('Never saved', day(c, M.ghost), 'good') + kRow('Told twice', c.ids ? 'skipped' : day(c, M.twice), 'good') + kRow('Told after', kMs(M.late), 'good') + kRow('Order service writes', 'to one place')],
};
SD_LIVE['outbox-cdc'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'saves the order'], ['cdc', 'tells the others'], ['fail', 'dies, or tells twice']], slow:14,
  cards:(c, M)=> [{k:'lost', t:'Never told', v:M.lost, fmt:fine, tone:M.lost ? 'bad' : 'good'}, {k:'ghost', t:'Never saved', v:M.ghost, fmt:fine, tone:M.ghost ? 'bad' : 'good'}, {k:'twice', t:'Told twice', v:M.twice, fmt:fine, tone:M.twice ? 'warm' : 'good'}, {k:'late', t:'Others know after', v:M.late, fmt:kMs, tone:M.late > 400 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Orders', v=> kN(v) + '/s'], ['how', 'Order and event', v=> ({two:'save, then tell', first:'tell, then save', box:'saved together', log:'read from the log'})[v]], ['crash', 'The service', v=> v ? 'dies now and then' : 'never dies'], [c=> c.how==='box' ? c.every : null, 'It looks every', kMs], ['ids', 'Readers', v=> v ? 'skip what they know' : 'take everything']], [['Never told', M=> M.lost, fine, true], ['Never saved', M=> M.ghost, fine, true], ['Told twice', M=> M.twice, fine, true], ['Others know after', M=> M.late, kMs, true], ['Database busy', M=> M.busy, kPct, true]]),
  operate:{
    start:{crash:1}, rps:[20, 900], rate:'Orders', panels:[['day', 'In a day'], ['every', 'How often'], ['log', 'Box or log']],
    segs:[{k:'how', t:'Order and event', o:[['two', 'Save, tell'], ['first', 'Tell, save'], ['box', 'Together'], ['log', 'From the log']]}, {k:'every', t:'The sender looks every', when:S=> S.how==='box', o:[[5000, '5 s'], [1000, '1 s'], [100, '0.1 s'], [10, '10 ms']]}, {k:'ids', t:'Readers', o:[[0, 'Take everything'], [1, 'Skip known ones']]}],
    why(c, M){
      if(M.stuck) return `The database would be **${kPct(M.busy)}** busy.${c.how==='box' ? ' Every event is written, read and crossed off again.' : ''}`;
      if(M.lost) return `The order is saved, then the service dies before it tells anybody. **${day(c, M.lost)}** orders a day that no mail and no stock ever hear of.`;
      if(M.ghost) return `The topic is told, then the service dies before it saves. **${day(c, M.ghost)}** mails a day for orders that do not exist.`;
      if(M.twice) return `Nothing gets lost any more. But the sender can die after telling and before crossing it off, so **${fine(M.twice)}** are told twice.`;
      return `Order and event live or die together. The others know after **${kMs(M.late)}**, and the database is ${kPct(M.busy)} busy.`;
    },
    goals:[
      {text:'Make sure every saved order is **told**, and none is invented.', test:(c, M)=> !M.stuck && !M.lost && !M.ghost, win:'One write that carries both.'},
      {text:'Nothing counted **twice** either.', test:(c, M)=> !M.stuck && !M.lost && !M.ghost && !M.twice, win:'The readers know what they have seen.'},
      {text:'Tell the others in **under 50 ms**, and keep the database below 30%.', test:(c, M)=> !M.stuck && !M.lost && !M.ghost && M.late < 50 && M.busy < .3, win:'The log is written anyway. You only read it.'}],
  },
};
}
