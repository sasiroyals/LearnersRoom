/* 14-email-delivery.js: the live design "Bulk email delivery". The mail servers of others decide how fast you may send. Their limits,
   what makes them trust a sender, and how long a newsletter takes under them are worked out here; the board shows that pace. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kN, kPart, kPct, kPlay, kRand, kRow } from './13u-live-kit.js';
{
/* three receivers: share of the people, and how many mails a second each takes from a sender it trusts */
const TO = [['Mailbird', .5, 500], ['Postly', .3, 400], ['All others', .2, 1000]], SENDER = 250, BAD = .08, LIMIT = .02;
/* rps mails in the newsletter; pace: blind (one line, as fast as we can) or each (a line and a pace for each receiver); day: how long we
   have been sending; list: addresses that failed are never used again; own: receipts have a line and an address of their own; wk senders;
   die: a sender dies in the middle; safe: a mail is only taken off the line when it is sent */
const base = {rps:1000, pace:'blind', day:30, list:1, own:0, wk:8, die:0, safe:1};
const trustOf = day=> Math.min(1, .02*Math.pow(2, day - 1));
const model = kKeep(c=>{
  const bad = c.list ? .003 : BAD, trust = trustOf(c.day)*(bad > LIMIT ? .1 : 1), can = c.wk*SENDER, big = c.rps > 5000;
  const each = TO.map(([name, share, lim])=>{ const n = c.rps*share, ok = lim*trust, push = can*share; let v = Math.min(ok, push), no = 0; if(c.pace==='blind' && push > ok && big){ no = 1 - ok/push; v = ok*.2; } return {name, n, ok, v, no, time:n/v}; });
  const slow = Math.max(...each.map(e=> e.time)), sum = each.reduce((s, e)=> s + e.v, 0), over = Math.max(1, sum/can), time = slow*over;
  const mine = c.own ? 1 : !big ? Math.min(2, time) : c.pace==='blind' ? time : each.reduce((s, e, i)=> s + e.time*TO[i][1], 0)/2;
  const held = c.die ? 100 : 0;
  return {each, time, late:mine, no:each.reduce((s, e, i)=> s + e.no*TO[i][1], 0), bad, trust, can, busy:Math.min(1, sum/can), lost:c.die && !c.safe ? held : 0, twice:c.die && c.safe ? 3 : 0};
});
const solve = c=> Object.assign({}, model(c));
const dur = v=> v < 2 ? 'a second' : v < 90 ? Math.round(v) + ' s' : v < 5400 ? Math.round(v/60) + ' min' : v < 1.7e5 ? (v/3600).toFixed(v < 36000 ? 1 : 0) + ' h' : Math.round(v/86400) + ' days', big = v=> v >= 1e6 ? (v/1e6).toFixed(v % 1e6 ? 1 : 0) + ' million' : kN(v);
function run(c, n, seed, keep = true){
  const M = model(c), news = c.rps > 5000;
  return kPlay({n:Math.min(n, 900), rate:9, seed, keep, look:75, even:1,
    setup(s){ const R = kRand(seed + 1), mta = s.st('mta', 40); if(!news) return; let i = 0; const go = ()=>{ if(!s.on()) return; const k = R() < .5 ? 0 : R() < .6 ? 1 : 2, E = M.each[k], no = R() < E.no; i++;
        s.side(function*(){ if(i % 2){ yield ['go', 'news', 'api', 70, 'up']; if(!c.list || R() > .08){ yield ['go', 'api', 'q', 60, 'up']; } } else yield 60; yield ['in', mta, 40, 'q', 'up']; const fly = 80 + 160*(1 - Math.min(1, E.v/TO[k][2])); yield ['go', 'mta', 'r' + k, fly, no ? 'fail' : 'up']; if(no || !c.list && R() < .16) yield ['back', 'mta', 'r' + k, 90, 'fail']; });
        s.at(s.t + (M.trust < .2 ? 190 : 34), go); }; go(); },
    *make(r, s){
      yield ['go', 'u', 'api', 45]; yield 3; s.side(function*(){ yield ['go', 'api', c.own ? 'q2' : 'q', 70, 'cdc']; if(M.late > 30) yield 900; yield ['go', c.own ? 'q2' : 'q', 'mta', 60, 'cdc']; yield ['go', 'mta', 'r' + (s.R() < .5 ? 0 : s.R() < .6 ? 1 : 2), 80, 'cdc']; });
      yield ['back', 'u', 'api', 45];
    }});
}
function scene(c, tight){
  const N = [kPart('u', 'app', 'A shop', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = model(c), news = c.rps > 5000, late = M.late > 30;
  N.push(kPart('api', 'web', 'Mail service', ...kAt(3.2, 0), {tag:''})); E.push(['u', 'api']);
  if(news){ N.push(kPart('news', 'client', 'Newsletter', ...kAt(.1, 2.6), {low:1, small:1, tag:tight ? '' : big(c.rps), state:'warm'})); E.push(['news', 'api']); }
  if(c.list && news){ N.push(kPart('no', 'cache', 'Never again', ...kAt(3.4, 2.6), {low:1, small:1, tag:''})); E.push(['api', 'no']); }
  N.push(kPart('q', 'queue', c.pace==='each' ? tight ? 'Lines' : 'A line for each' : 'One line', ...kAt(6.1, 0), {small:1, n:c.pace==='each' ? 3 : 1, tag:'', state:late ? 'over' : 'ok'}));
  if(c.own){ N.push(kPart('q2', 'queue', 'Receipts', ...kAt(6.1, -2.5), {small:1, tag:''})); E.push(['api', 'q2'], ['q2', 'mta']); }
  N.push(kPart('mta', 'worker', 'Senders', ...kAt(8.7, 0), {n:Math.min(6, c.wk), down:c.die ? 1 : 0, tag:c.die ? 'One died' : '', state:'ok'})); E.push(['api', 'q'], ['q', 'mta']);
  if(tight){ N.push(kPart('r0', 'ext', 'Receivers', ...kAt(11, 0), {n:3, tag:''})); E.push(['mta', 'r0']); }   /* a phone has no room for three */
  else M.each.forEach((e, i)=>{ const no = e.no > .01; N.push(kPart('r' + i, 'ext', e.name, ...kAt(11.6, (i - 1)*2.9), {low:i===2 ? 1 : 0, tag:!news ? '' : no ? 'Too fast' : kN(e.v) + '/s', state:no ? 'over' : M.trust < .2 ? 'warm' : 'ok'})); E.push(['mta', 'r' + i]); });
  return {nodes:N, edges:E};
}
const like = (c, o)=> model(Object.assign({}, c, o));
const PANELS = {
  one:(c, M)=> ['A receipt on its way', kRow('1 The shop asks', 'answered now') + kRow('2 Wait in line', 'a moment') + kRow('3 We knock', 'at the receiver') + kRow('One sender can do', kN(SENDER) + '/s') + kRow('Receipts wait', dur(M.late), 'good')],
  who:(c, M)=> ['What the receivers take', M.each.map(e=> kRow(e.name, `${kN(Math.min(e.ok, 1e6))}/s`, '')).join('') + kRow('We knock with', kN(M.can) + '/s') + kRow('Sent back', kPct(M.no), M.no > .01 ? 'bad' : 'good') + kRow('Newsletter is out', 'after ' + dur(M.time), M.time > 7200 ? 'bad' : 'good')],
  pace:(c, M)=> ['The newsletter, receiver by receiver', kBars(M.each.map(e=> [e.name, e.time, dur(e.time), e.time > 7200 ? 'bad' : 'good'])) + kRow('In one line', dur(like(c, {pace:'blind'}).time), 'bad') + kRow('A line for each', dur(like(c, {pace:'each'}).time), 'good')],
  day:(c, M)=> ['A new sender, day by day', kBars([1, 3, 5, 7].map(d=>{ const x = like(c, {day:d}); return ['Day ' + d, x.each.reduce((s, e)=> s + e.v, 0), dur(x.time), d < 3 ? 'bad' : d < 7 ? 'warm' : 'good', d===c.day]; })) + kRow('Bar', 'how fast you may') + kRow('Time', 'for the newsletter')],
  bad:(c, M)=> ['Addresses that do not exist', kRow('In an old list', '8 in 100', 'bad') + kRow('Receivers accept', 'about 2 in 100') + kRow('You send to', c.list ? '3 in 1,000' : '8 in 100', c.list ? 'good' : 'bad') + kRow('So you may send', kPct(M.trust) + ' of normal', M.trust < .5 ? 'bad' : 'good') + kRow('Newsletter is out', 'after ' + dur(M.time))],
  own:(c, M)=> ['A receipt during the newsletter', kBars([['Same line', like(c, {own:0}).late, dur(like(c, {own:0}).late), 'bad', !c.own], ['Its own line', 1, 'a second', 'good', !!c.own]]) + kRow('Own address', 'its own good name', 'good') + kRow('Newsletter is out', 'after ' + dur(M.time))],
  die:(c, M)=> ['A sender dies with 100 mails', kRow('Taken off the line', c.safe ? 'when sent' : 'when picked up') + kRow('Lost', kN(M.lost) + ' mails', M.lost ? 'bad' : 'good') + kRow('Sent twice', `about ${M.twice}`, 'warm') + kRow('Because', 'sent, not yet noted') + kRow('Others pick it up', 'after a minute', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Newsletter', big(c.rps) + ' mails') + kRow('Is out after', dur(M.time), 'good') + kRow('A receipt waits', dur(M.late), 'good') + kRow('Sent back', kPct(M.no), 'good') + kRow('Senders busy', kPct(M.busy)) + kRow('May break', 'any sender', 'good')],
};
SD_LIVE['email-delivery'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:3, legend:[['cdc', 'a receipt'], ['up', 'newsletter'], ['fail', 'sent back']], warm:()=> 900,
  cards:(c, M)=> [{k:'time', t:'Newsletter is out after', v:M.time, fmt:dur, tone:M.time > 7200 ? 'bad' : 'good'}, {k:'late', t:'A receipt waits', v:M.late, fmt:dur, tone:M.late > 30 ? 'bad' : 'good'}, {k:'no', t:'Sent back', v:M.no, fmt:v=> v < .001 ? 'none' : kPct(v), tone:M.no > .01 ? 'bad' : 'good'}, {k:'trust', t:'They trust you', v:M.trust, fmt:kPct, tone:M.trust < .2 ? 'bad' : M.trust < .9 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Newsletter', v=> big(v) + ' mails'], ['pace', 'You send', v=> v==='each' ? 'at the pace of each receiver' : 'as fast as you can'], ['day', 'Sending since', v=> v + (v > 1 ? ' days' : ' day')], ['list', 'Dead addresses', v=> v ? 'left out' : 'tried again'], ['own', 'Receipts', v=> v ? 'have their own line' : 'share the line'], ['wk', 'Senders'], ['die', 'Senders that died', v=> v || 'none'], ['safe', 'Off the line', v=> v ? 'when sent' : 'when picked up']], [['Newsletter is out after', M=> M.time, dur, true], ['A receipt waits', M=> M.late, dur, true], ['Sent back', M=> M.no, kPct, true], ['They trust you', M=> M.trust, kPct], ['Mails lost', M=> M.lost, kN, true]]),
  operate:{
    start:{rps:1e6, pace:'blind', day:3, list:0}, rps:[10000, 20000000], rate:'Newsletter', per:[1, 'mails'], panels:[['pace', 'Receivers'], ['day', 'Trust'], ['bad', 'Dead addresses'], ['own', 'Receipts']],
    counts:[{k:'wk', t:'Senders', kind:'worker', min:1, max:60, all:1}],
    segs:[{k:'pace', t:'You send', o:[['blind', 'As fast as you can'], ['each', 'At their pace']]}, {k:'list', t:'Dead addresses', o:[[0, 'Try again'], [1, 'Never again']]}, {k:'day', t:'You have been sending', o:[[1, '1 day'], [3, '3 days'], [7, '7 days'], [30, 'A month']]}, {k:'own', t:'Receipts', o:[[0, 'In the same line'], [1, 'Own line']]}],
    why(c, M){
      if(M.no > .01) return `You knock ${kN(M.can)} times a second, and the receivers take less from you. They send back **${kPct(M.no)}** and slow you down further. The newsletter takes **${dur(M.time)}**.`;
      if(M.bad > LIMIT) return `8 in 100 addresses do not exist. To a receiver that looks like somebody who bought a list, so it takes only a tenth: **${dur(M.time)}**.`;
      if(M.trust < .9) return `Nobody knows you yet. After ${c.day} days they take **${kPct(M.trust)}** of what an old sender may send. It doubles every day, if people do not complain.`;
      if(M.late > 30) return `The newsletter is out after ${dur(M.time)}, but a receipt stands in the same line and waits **${dur(M.late)}**.`;
      return `The newsletter is out after **${dur(M.time)}** and a receipt after a second. ${M.busy < .5 ? 'More senders would not help: the receivers set the pace.' : 'Your senders are well used.'}`;
    },
    goals:[
      {text:'Get a newsletter out with **nothing sent back** for being too fast.', test:(c, M)=> c.rps >= 1e6 && M.no < .001, win:'They set the pace. You follow it, one line for each.'},
      {text:'Earn enough trust to have a million mails out **within half an hour**.', test:(c, M)=> c.rps >= 1e6 && M.time < 1800, win:'A clean list and a month of good behaviour.'},
      {text:'Let a **receipt** arrive at once, all the same.', test:(c, M)=> c.rps >= 1e6 && M.late < 5 && M.time < 1800, win:'Its own line, and its own address with its own good name.'},
    ],
  },
};
}
