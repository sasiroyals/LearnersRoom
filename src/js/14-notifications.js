/* 14-notifications.js: the live design "Notification system". Bursts, lines of waiting work, a provider that is down and answers that get
   lost: the lines are worked out from what comes in and what goes out, minute by minute. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, SEND = 250, PER = 80, EACH = PER*1000/SEND, APP = 2000, DROP = .01;
/* rps notifications a second; how: call (sent while the shop waits), one (one line for all), ways (a line for each way), rank (and what
   matters has its own); burst: a campaign of five million; mail, push: senders; down: the mail provider is out; again: how often it is
   tried ('' never, now, wait); key: one number for each; pref: asks what the person wants */
const base = {rps:200, how:'call', burst:0, mail:4, push:4, down:0, again:'', key:0, pref:0};
const CAMP = 5e6, POUR = 28000, OUTAGE = 1200, TAKES = 15000;   /* what the provider can take in a second, from us */
const load = c=>{
  const q = c.how!=='call', mix = c.how==='one' ? c.mail + c.push : c.mail, can = mix*EACH, share = q && c.how!=='one' ? .5 : 1, own = c.rps*share*(c.pref ? .7 : 1);
  const camp = c.burst ? POUR*(c.pref ? .7 : 1) : 0, all = own + camp, dead = c.down ? 1 : 0, wait = c.down ? 10 : SEND/1000;
  const call = c.rps*wait/APP, grow = Math.max(0, all - (dead && c.how!=='one' ? 0 : dead ? can*.03 : can)), line = c.burst ? grow*CAMP/POUR : dead ? own*OUTAGE : 0;
  const back = Math.max(1, can - own), late = !q ? 0 : c.how==='rank' && !dead ? 0 : line/(dead ? back : can), knock = c.down && c.again==='now' ? line/1 : c.down && c.again==='wait' ? line/600 : 0;
  const pushLate = c.how==='one' ? late : 0;
  return {call, can, own, all, line, late, pushLate, flow:own/can, knock, storm:knock/TAKES, pours:c.burst ? CAMP/POUR : 0, clear:line/Math.max(1, can - own)};
};
/* ten thousand notifications: a provider that answers "later" once in twenty, and answers that get lost once in a hundred */
const trust = kKeep(({again, key})=>{ const R = kRand(3), n = 20000; let lost = 0, twice = 0; for(let i = 0; i < n; i++){ let got = 0, sure = false; for(let k = 0; k < (again ? 6 : 1) && !sure; k++){ if(R() < .05) continue; got++; if(R() >= DROP) sure = true; } if(!got) lost++; else if(got > 1 && !key) twice++; } return {lost:lost/n, twice:twice/n}; });
const thin = c=> Math.max(1, Math.round(c.rps/60));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1, q = c.how!=='call'; let mail, push, ph;
  return kPlay({n, rate:c.rps/z, seed, keep, look:60,
    setup(s){ ph = s.st('api', APP); const k = keep ? 1/z : 1; mail = s.st('mail', Math.max(1, Math.round((c.how==='one' ? c.mail + c.push : c.mail)*PER*k))); push = s.st('push', Math.max(1, Math.round(c.push*PER*k))); s.pile = 0;
      if(keep && c.burst && q){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'camp', 'api', 70, 'up']; yield ['go', 'api', c.how==='rank' ? 'qlow' : 'qm', 70, 'up']; yield ['in', mail, SEND, c.how==='rank' ? 'qlow' : 'qm', 'up']; if(!c.down) yield ['go', 'mail', 'pm', 70, 'up']; }); s.at(s.t + 24, go); }; go(); }
      if(keep && c.down && c.again && q){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'mail', 'pm', 70, 'fail']; yield ['back', 'mail', 'pm', 70, 'fail']; }); s.at(s.t + (c.again==='now' ? 30 : 380), go); }; go(); } },
    *make(r, s){
      yield ['go', 'u', 'api', RTT/2]; yield s.exp(2);
      if(!q){ yield ['take', ph, 'u']; yield ['go', 'api', 'pm', 20]; yield c.down ? 10000 : SEND - 40; yield ['back', 'api', 'pm', 20, c.down ? 'fail' : 'res']; s.free(ph); if(c.down) r.bad = 1; yield ['back', 'u', 'api', RTT/2, c.down ? 'fail' : 'res']; return; }
      const by = s.R() < .5; if(c.pref && s.R() < .3){ yield ['back', 'u', 'api', RTT/2]; return; }
      s.side(function*(){ const one = c.how==='one', to = by && !one ? 'push' : 'mail', way = by && !one ? 'qp' : 'qm', p = by ? 'pp' : 'pm'; yield ['go', 'api', way, 70, 'cdc']; yield ['in', to==='push' ? push : mail, c.down && p==='pm' ? 2500 : SEND, way, 'cdc']; if(!(c.down && p==='pm')) yield ['go', to, p, 70, 'cdc']; else yield ['go', to, p, 70, 'fail']; });
      yield 1; yield ['back', 'u', 'api', RTT/2];
    }});
}
const solve = kKeep(c=>{ const L = load(c), T = trust({again:c.again, key:c.key}), busy = c.how==='call' ? L.call : Math.max(L.flow, L.storm), o = Object.assign(L, T, {busy});
  if(c.how==='call' && L.call >= 1) return Object.assign(o, {stuck:true, come:c.rps, out:APP/(c.down ? 10 : SEND/1000), bad:c.down ? 1 : 0}); const q = kStats(run(Object.assign({}, c, {down:c.how==='call' ? c.down : 0}), 6000, 7, false), c.rps); return Object.assign(o, {p50:q.p50, p99:q.p99, bad:q.bad}); });
const dur = v=> v < 1 ? 'at once' : v < 90 ? Math.round(v) + ' s' : v < 5400 ? Math.round(v/60) + ' min' : (v/3600).toFixed(1) + ' h', pct = v=> v < 5e-5 ? 'none' : kPct(v);
function scene(c, tight){
  const N = [kPart('u', 'app', c.how==='call' ? 'The shop' : 'The services', 0, 0, {tag:c.how==='call' && c.down ? 'Stands still' : '', state:c.how==='call' && c.down ? 'over' : 'ok'})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('api', 'web', tight ? 'Notify' : 'Notifications', ...kAt(3.1, 0), c.how==='call' ? kLoad(M.call) : {tag:''})); E.push(['u', 'api']);
  const gone = {tag:'Down', state:'dead', n:1, down:1};
  if(c.how==='call'){ N.push(kPart('pm', 'ext', 'Mail provider', ...kAt(7, 0), c.down ? gone : {tag:''})); E.push(['api', 'pm']); return {nodes:N, edges:E}; }
  /* rows from top to bottom: campaigns, mail, phone messages; from left to right: a line, its senders, the other company */
  const long = M.line > 1000, w = c.how==='one', rank = c.how==='rank', X = tight ? [5.6, 8.2, 10.4] : [6.4, 9.6, 12.8], my = w ? 0 : rank ? -.3 : -1.1;
  if(c.burst){ N.push(kPart('camp', 'client', tight ? 'Campaign' : 'A campaign', ...kAt(.1, rank ? -2.8 : 2.6), {low:1, small:1, tag:'', state:'warm'})); E.push(['camp', 'api']); }
  N.push(kPart('qm', 'queue', w ? 'One line' : rank ? 'Codes' : 'Mail line', ...kAt(X[0], my), Object.assign({small:1}, long && !(rank && !c.down) ? {tag:kN(M.line) + ' wait', state:'over'} : {tag:''})), kPart('mail', 'worker', w ? 'Senders' : 'Mail senders', ...kAt(X[1], my), Object.assign({n:Math.min(6, w ? c.mail + c.push : c.mail)}, long ? {tag:c.down ? 'Wait' : 'All busy', state:c.down ? 'warm' : 'hot'} : kLoad(M.flow))));
  E.push(['api', 'qm'], ['qm', 'mail']);
  if(rank && c.burst){ N.push(kPart('qlow', 'queue', 'Campaigns', ...kAt(X[0], -2.9), Object.assign({small:1}, long && !c.down ? {tag:kN(M.line) + ' wait', state:'warm'} : {tag:''}))); E.push(['api', 'qlow'], ['qlow', 'mail']); }
  if(!tight || w){ N.push(kPart('pm', 'ext', 'Mail provider', ...kAt(X[2], w ? -1.3 : my), c.down ? gone : {tag:''}), kPart('pp', 'ext', 'Phone makers', ...kAt(X[2], w ? 1.5 : 2.4), {low:1, tag:''})); E.push(['mail', 'pm']); if(w) E.push(['mail', 'pp']); }
  if(!w){ N.push(kPart('qp', 'queue', 'Push line', ...kAt(X[0], 2.4), {low:1, small:1, tag:''}), kPart('push', 'worker', 'Push senders', ...kAt(X[1], 2.4), {low:1, n:Math.min(6, c.push), tag:''})); E.push(['api', 'qp'], ['qp', 'push']); if(!tight) E.push(['push', 'pp']); }
  if(c.pref){ N.push(kPart('pref', 'sql', tight ? 'Wishes' : 'What they want', ...kAt(3.2, 2.6), {low:1, small:1, tag:''})); E.push(['api', 'pref']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  call:(c, M)=> ['The shop waits for the mail', kRow('Provider takes', c.down ? '10 s, then fails' : kMs(SEND), c.down ? 'bad' : '') + kRow('Orders', kN(c.rps) + '/s') + kRow('Waiting places', kN(Math.min(APP, c.rps*(c.down ? 10 : .25))) + ' of ' + kN(APP), M.call >= 1 ? 'bad' : '') + kRow('An order takes', M.stuck ? 'no limit' : kMs(M.p50), M.stuck ? 'bad' : '')],
  line:(c, M)=> ['Take it, then send it', kBars([['Waiting for it', 295, '≈ 300 ms', 'bad', c.how==='call'], ['Put in line', c.how==='call' ? 45 : M.p50, kMs(c.how==='call' ? 45 : M.p50), 'good', c.how!=='call']]) + kRow('One sender does', kN(EACH) + '/s') + kRow('Provider is down', 'the line grows', 'warm') + kRow('The shop', 'does not notice', 'good')],
  burst:(c, M)=> ['The line during the campaign', kBars([['Comes in', M.all, kN(M.all) + '/s', 'bad'], ['Goes out', M.can, kN(M.can) + '/s', 'good']]) + kRow('Lasts', dur(M.pours)) + kRow('Then in line', kN(M.line), M.line > 1000 ? 'bad' : 'good') + kRow('Empty again after', dur(M.clear + M.pours)) + kRow('A code comes after', dur(M.late), M.late > 30 ? 'bad' : 'good')],
  ways:(c, M)=> ['A login code during the campaign', kBars([['One line', 'one'], ['Line each way', 'ways'], ['Urgent first', 'rank']].map(([t, h])=>{ const x = load(Object.assign({}, c, {how:h})); return [t, x.late, dur(x.late), x.late > 30 ? 'bad' : 'good', h===c.how]; })) + kRow('On the phone', c.how==='one' ? 'waits as well' : 'at once', c.how==='one' ? 'bad' : 'good') + kRow('Campaign out', 'after ' + dur(M.clear + M.pours))],
  down:(c, M)=> ['The mail provider is down, 20 minutes', kRow('Mails wait', kN(M.line), 'warm') + kRow('Push', 'goes on', 'good') + kRow('When it is back', kN(M.knock) + '/s knock', M.storm >= 1 ? 'bad' : 'good') + kBars([['All at once', M.line, kN(M.line) + '/s', 'bad', c.again==='now'], ['Wait longer', M.line/600, kN(M.line/600) + '/s', 'good', c.again==='wait']])],
  trust:(c, M)=> ['Was it sent?', kBars([['Never again', trust({again:'', key:0}).lost, 'lost', 'bad', !c.again], ['Send again', trust({again:'wait', key:0}).twice, 'twice', 'warm', !!c.again && !c.key], ['With a number', 1e-4, 'right', 'good', !!c.key]].map(([a, v, w, t, m])=> [a, v, w==='right' ? 'all right' : kPct(v) + ' ' + w, t, m])) + kRow('Provider says “later”', '5 in 100') + kRow('Its answer is lost', '1 in 100')],
  pref:(c, M)=> ['What does this person want?', kRow('Sent without asking', kN(c.rps) + '/s') + kRow('Not wanted', '3 in 10', 'warm') + kRow('Really sent', kN(c.rps*(c.pref ? .7 : 1)) + '/s', 'good') + kRow('At night', 'waits for morning') + kRow('Login codes', 'always go', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Notifications', kN(c.rps) + '/s') + kRow('The shop waits', kMs(M.p50), 'good') + kRow('A code comes after', dur(M.late), 'good') + kRow('Campaign is out', 'after ' + dur(M.clear + M.pours)) + kRow('Lost, or twice', pct(M.lost + M.twice), 'good') + kRow('May break', 'any provider', 'good')],
};
SD_LIVE.notifications = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:8, thin, legend:[['cdc', 'to one person'], ['up', 'a campaign'], ['fail', 'did not work']], warm:()=> 900,
  cards:(c, M)=> [{k:'p50', t:'The shop waits', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, {k:'late', t:'Waits in line', v:c.how==='call' ? 0 : M.late, fmt:v=> v < 1 ? 'hardly' : dur(v), tone:M.late > 30 ? 'bad' : 'good'}, {k:'lost', t:'Lost', v:M.lost, fmt:pct, tone:M.lost > .001 ? 'bad' : 'good'}, {k:'twice', t:'Came twice', v:M.twice, fmt:pct, tone:M.twice > .001 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Notifications', v=> kN(v) + '/s'], ['how', 'They are sent', v=> ({call:'while the shop waits', one:'from one line', ways:'from a line for each way', rank:'what matters first'})[v]], ['burst', 'A campaign', v=> v ? '5 million mails' : 'no'], ['mail', 'Mail senders'], ['push', 'Push senders'], ['down', 'Mail provider', v=> v ? 'down' : 'works'], ['again', 'When it fails', v=> ({'':'give up', now:'try again at once', wait:'wait longer each time'})[v]], ['key', 'Each has a number', v=> v ? 'yes' : 'no'], ['pref', 'Asks what is wanted', v=> v ? 'yes' : 'no']], [['The shop waits', M=> M.stuck ? null : M.p50, kMs, true], ['Waits in line', M=> M.late, dur, true], ['Mails in line', M=> M.line, kN, true], ['Knock at the provider', M=> M.knock || null, v=> kN(v) + '/s', true], ['Lost', M=> M.lost, pct, true], ['Came twice', M=> M.twice, pct, true]]),
  operate:{
    start:{rps:1200, burst:1, how:'one', mail:4, push:4}, rps:[50, 6000], rate:'Notifications', panels:[['ways', 'The lines'], ['burst', 'The campaign'], ['trust', 'Sent or not'], ['down', 'Provider down']],
    counts:[{k:'mail', t:'Mail senders', kind:'worker', min:1, max:60, all:1}, {k:'push', t:'Push senders', kind:'worker', min:1, max:30, all:1}],
    segs:[{k:'how', t:'They are sent', o:[['call', 'While the shop waits'], ['one', 'One line'], ['ways', 'A line each way'], ['rank', 'What matters first']]}, {k:'burst', t:'A campaign', o:[[0, 'No'], [1, '5 million']]}, {k:'down', t:'Mail provider', o:[[0, 'Works'], [1, 'Down']]}, {k:'again', t:'When it fails', o:[['', 'Give up'], ['now', 'At once again'], ['wait', 'Wait longer']]}, {k:'key', t:'Each has a number', o:[[0, 'No'], [1, 'Yes']]}],
    why(c, M){
      if(M.stuck) return `Every order waits for the mail provider, and it answers after ${c.down ? 'ten seconds' : kMs(SEND)}. All ${kN(APP)} places are taken, so **the shop stands still** because of a mail.`;
      if(M.storm >= 1) return `**${kN(M.line)} mails** wait and all try again in the same second when the provider comes back. That takes it down again.`;
      if(M.late > 30) return `${c.down ? 'The provider is down' : 'The campaign pours in faster than it goes out'}, and a login code stands in the same line. It comes after **${dur(M.late)}**.`;
      if(M.lost > .001) return `The provider says "later" to 5 in 100, and nobody tries again: **${kPct(M.lost)}** are gone.`;
      return `The shop waits **${kMs(M.p50)}** and a login code leaves at once. ${M.twice > .001 ? `But ${kPct(M.twice)} come twice.` : c.burst ? `The campaign is out after ${dur(M.clear + M.pours)}.` : 'Nothing is lost.'}`;
    },
    goals:[
      {text:'Send a **login code at once** while a campaign of five million goes out.', test:(c, M)=> c.burst && !c.down && !M.stuck && c.how!=='call' && M.late < 1, win:'It never stood behind the campaign, because it has its own line.'},
      {text:'Lose **nothing** and send **nothing twice**.', test:(c, M)=> M.lost < 1e-4 && M.twice < 1e-4 && !M.stuck, win:'Try until it works, with a number that tells the provider it is the same one.'},
      {text:'The mail provider goes **down**. Let it come back **without a stampede**.', test:(c, M)=> c.down && !M.stuck && c.how!=='call' && c.again==='wait' && M.storm < 1, win:'Wait longer after every try, and add a bit of chance.'},
    ],
  },
};
}
