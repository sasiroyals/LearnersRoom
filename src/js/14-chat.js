/* 14-chat.js: the live design "Chat messaging". Every phone keeps one line open to one server; a message has to find the server that
   holds the friend's line. Open lines, deliveries and copies are counted, and messages are played through the servers. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRand, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 60, ASK = 5000, ASK_CAN = 20000, HOLD = 250000, MOVE = 20000, NODE = 100000, DEVICES = 2, BACK_CAN = 5000;
/* rps messages a second; on: people online; line: ask (every five seconds) or open (a kept line); srv: servers; via: self, all (told to
   every server) or sub (one channel for each person); off friend: away; save: stored before "sent"; again: sends again when unsure;
   same: the friend throws away what he already has; group: people in the chat; crash: a server dies; spread: phones wait a random time */
const base = {rps:20, on:50000, line:'ask', srv:1, via:'self', away:0, save:1, again:0, same:0, group:2, crash:0, spread:0};
const load = c=>{
  const push = c.line==='open', asks = push ? 0 : c.on/(ASK/1000), to = (c.group - 1)*DEVICES, out = c.rps*to, moves = push ? (c.via==='all' ? c.rps*c.srv + out : c.rps + out)/c.srv : 0;
  const hold = push ? c.on/c.srv/HOLD : 0, srv = push ? Math.max(hold, moves/MOVE) : (asks + c.rps)/c.srv/ASK_CAN, bus = !push || c.srv < 2 ? 0 : (c.via==='all' ? c.rps*c.srv : out)/(NODE*Math.max(1, Math.ceil(c.srv/4)));
  const found = push && (c.srv < 2 || c.via!=='self') ? 1 : push ? 1/c.srv : 1, held = push ? c.on/c.srv : 0, back = c.crash ? c.spread ? held/30 : held : 0;
  return {asks, out, moves, hold, srv, bus, found, held, back, storm:back/BACK_CAN/Math.max(1, c.srv - 1)};
};
/* ten thousand messages over a line that loses one in fifty in each direction */
const trust = kKeep(({save, again, same, away})=>{ const R = kRand(5), n = 10000; let lost = 0, twice = 0; for(let i = 0; i < n; i++){ let got = 0, sure = false; for(let k = 0; k < (again ? 6 : 1) && !sure; k++){ if(R() < .02) continue; if(away && !save) break; got++; if(R() >= .02) sure = true; } if(!got) lost++; else if(got > 1 && !same) twice++; } return {lost:lost/n, twice:twice/n}; });
const thin = c=> Math.max(1, Math.round(c.rps/90));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1, push = c.line==='open', two = c.srv > 1;
  return kPlay({n, rate:c.rps/z, seed, keep, look:70,
    setup(s){ if(!push){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'b', 's1', RTT/2, 'ask']; yield 2; yield ['back', 'b', 's1', RTT/2, 'ask']; }); s.at(s.t + (keep ? 130 : 5000), go); }; if(keep) go(); }
      if(c.crash && keep){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'b', 's1', 60, 'fail']; yield ['back', 'b', 's1', 60, 'fail']; }); s.at(s.t + (c.spread ? 420 : 45), go); }; go(); } },
    *make(r, s){
      yield ['go', 'a', 's1', RTT/2]; yield s.exp(1 + 2*Math.min(.95, L.srv));
      if(c.save){ yield ['go', 's1', 'db', 1, 'up']; yield 4 + s.exp(2); yield ['back', 's1', 'db', 1, 'up']; }
      s.side(function*(){ yield ['back', 'a', 's1', RTT/2, 'res']; });
      if(!push){ yield s.R()*ASK; yield ['back', 'b', 's1', RTT/2, 'cdc']; return; }
      if(c.away){ yield ['go', 's1', 'push', 20, 'ask']; yield 300 + s.exp(200); yield ['go', 'push', 'b', RTT/2, 'cdc']; return; }
      let at = 's1'; if(two){ const local = s.R() < 1/c.srv; if(c.via==='self'){ if(!local){ r.bad = 1; yield ['back', 'b', 's1', 0, 'fail']; return; } } else { yield ['go', 's1', 'bus', 1, 'cdc']; yield .5 + s.exp(1/(1 - Math.min(.95, L.bus)));
        if(c.via==='all') s.side(function*(){ yield ['go', 'bus', 's3', 60, 'ask']; }); yield ['go', 'bus', 's2', 1, 'cdc']; yield s.exp(1 + 2*Math.min(.95, L.srv)); at = 's2'; } }
      if(c.group > 2) for(let i = 0; i < 2; i++) s.side(function*(){ yield ['back', 'b', at, RTT/2, 'cdc']; });
      yield ['back', 'b', at, RTT/2, 'cdc'];
    }});
}
const solve = kKeep(c=>{ const L = load(c), T = trust({save:c.save, again:c.again, same:c.same, away:c.away}), busy = Math.max(L.srv, L.bus, L.storm), o = Object.assign(L, T, {busy}); o.at = L.storm===busy && c.crash ? 'back' : L.bus===busy ? 'bus' : 's1';
  if(busy >= 1) return Object.assign(o, {stuck:true, bad:1 - L.found, out2:0}); const q = kStats(run(c, 12000, 7, false), c.rps); return Object.assign(o, {p50:q.p50, p99:q.p99, bad:1 - L.found}); });
const big = v=> v >= 1e6 ? (v/1e6).toFixed(v >= 1e7 ? 0 : 1) + ' million' : kN(v), pct = v=> v < 5e-5 ? 'none' : kPct(v);
function scene(c, tight){
  const N = [kPart('a', 'client', 'Alice', ...kAt(0, -1.3))], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), two = c.srv > 1, push = c.line==='open';
  N.push(kPart('b', 'client', c.group > 2 ? tight ? 'Group' : `The group, ${kN(c.group)}` : 'Bob', ...kAt(0, two ? 2 : 1.4), {low:1, tag:c.away ? 'Offline' : '', state:c.away ? 'warm' : ''}));
  N.push(kPart('s1', 'ws', two ? c.crash ? 'His new server' : tight ? 'Hers' : 'Her server' : 'Chat server', ...kAt(3.6, two ? -1.3 : 0), kLoad(Math.max(M.srv, c.crash ? M.storm : 0)))); E.push(['a', 's1']);
  if(two){ const split = c.via==='self'; N.push(kPart('s2', 'ws', c.crash ? 'Dead server' : tight ? 'His' : 'His server', ...kAt(3.6, 2), Object.assign({low:1}, c.crash ? {n:1, down:1, state:'dead', tag:'Down'} : split ? {tag:'Hears nothing', state:'warm'} : kLoad(M.srv)))); E.push(c.crash ? ['b', 's1'] : ['b', 's2']);
    if(!split){ N.push(kPart('bus', 'stream', c.via==='all' ? 'Tells all' : 'Channels', ...kAt(7, .35), kLoad(M.bus))); E.push(['s1', 'bus'], ['bus', 's2']); if(c.via==='all'){ N.push(kPart('s3', 'ws', `${c.srv - 2} others`, ...kAt(7, 3), Object.assign({n:3, low:1, small:1}, kLoad(M.srv)))); E.push(['bus', 's3']); } } }
  else E.push(['b', 's1']);
  if(c.save){ N.push(kPart('db', 'nosql', 'Messages', ...(two ? kAt(6.9, -2.1) : kAt(7, 0)), {tag:''})); E.push(['s1', 'db']); }
  if(c.away){ N.push(kPart('push', 'ext', 'Phone maker', ...kAt(7, 2.4), {low:1, tag:''})); E.push(['s1', 'push'], ['push', 'b']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  ask:(c, M)=> ['Bob’s phone asks “anything new?”', kRow('Asks', 'every 5 s') + kRow('People online', kN(c.on)) + kRow('Questions', kN(M.asks) + '/s', M.srv > .7 ? 'bad' : '') + kRow('Messages', kN(c.rps) + '/s') + kRow('Asked for nothing', kPct(1 - Math.min(1, c.rps/M.asks)), 'bad') + kRow('Bob waits, half', kMs(M.p50), 'bad')],
  open:(c, M)=> ['A line that stays open', kBars([['Asking', 2560, '≈ 2.6 s', 'bad', c.line==='ask'], ['Open line', M.p50, kMs(M.p50), 'good', c.line==='open']]) + kRow('Lines held', kN(M.held)) + kRow('One server holds', kN(HOLD))],
  find:(c, M)=> ['Is his line on her server?', kRow('People online', big(c.on)) + kRow('Servers', c.srv) + kRow('On the same server', `1 in ${c.srv}`) + kRow('Message arrives', kPct(M.found), M.found < 1 ? 'bad' : 'good') + kRow('Sits there unseen', kPct(1 - M.found), M.found < 1 ? 'bad' : 'good')],
  route:(c, M)=> ['How to find his server', kBars([['Tell all servers', c.rps*c.srv, kN(c.rps*c.srv) + '/s', 'bad', c.via==='all'], ['His channel', M.out, kN(M.out) + '/s', 'good', c.via==='sub']]) + kRow('Messages', kN(c.rps) + '/s') + kRow('Servers', c.srv) + kRow('One server busy', kPct(M.srv), M.srv >= 1 ? 'bad' : 'good')],
  away:(c, M)=> ['Bob’s phone is off', kRow('1 Written down', 'first', 'good') + kRow('2 “Sent” to Alice', 'after that') + kRow('3 Open line?', 'none', 'warm') + kRow('4 Phone maker', 'rings his phone') + kRow('5 App opens', 'asks what is new') + kRow('Lost', 'nothing', 'good')],
  trust:(c, M)=> ['10,000 messages on a bad line', kBars([['Sent once', trust({save:1, again:0, same:0, away:0}).lost, 'lost', 'bad', !c.again], ['Sent again', trust({save:1, again:1, same:0, away:0}).twice, 'twice', 'warm', !!c.again && !c.same], ['With a number', .0001, 'right', 'good', !!c.same]].map(([a, v, w, t, m])=> [a, v, w==='right' ? 'all right' : kPct(v) + ' ' + w, t, m])) + kRow('Lost on the way', '2 in 100') + kRow('And of answers', '2 in 100')],
  group:(c, M)=> ['One message, how many copies?', kRow('People in the group', kN(c.group)) + kRow('Screens each', DEVICES) + kRow('Copies of one', kN((c.group - 1)*DEVICES)) + kRow('Copies', kN(M.out) + '/s', M.srv >= 1 ? 'bad' : '') + kRow('One server busy', kPct(M.srv), M.srv >= 1 ? 'bad' : 'good')],
  back:(c, M)=> ['A server dies, its phones come back', kRow('Lines it held', kN(M.held)) + kRow('Knock at the door', kN(M.back) + '/s', M.storm >= 1 ? 'bad' : 'good') + kRow('The others let in', kN(BACK_CAN*(c.srv - 1)) + '/s') + kBars([['All at once', M.held, kN(M.held) + '/s', 'bad', !c.spread], ['In 30 seconds', M.held/30, kN(M.held/30) + '/s', 'good', !!c.spread]])],
  sum:(c, M)=> ['The whole design', kRow('People online', big(c.on)) + kRow('Messages', kN(c.rps) + '/s') + kRow('Bob sees it after', kMs(M.p50), 'good') + kRow('Lost', pct(M.lost), 'good') + kRow('Seen twice', pct(M.twice), 'good') + kRow('Servers', c.srv) + kRow('May break', 'any chat server', 'good')],
};
SD_LIVE.chat = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:7, thin, legend:[['up', 'written down'], ['cdc', 'to Bob'], ['ask', 'asks, tells']], warm:()=> 700,
  cards:(c, M)=> [{k:'p50', t:'Bob sees it after', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck || M.p50 > 1000 ? 'bad' : 'good'}, {k:'rps', t:'Messages', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'bad', t:'Never seen', v:Math.max(M.bad, M.lost), fmt:pct, tone:M.bad > .001 || M.lost > .001 ? 'bad' : 'good'}, {k:'busy', t:'Busiest part', v:M.busy, fmt:v=> `${{back:'Coming back', bus:'Channels', s1:'Servers'}[M.at]} ${kPct(v)}`, tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['on', 'People online', big], ['rps', 'Messages', v=> kN(v) + '/s'], ['line', 'Bob’s phone', v=> v==='ask' ? 'asks every 5 s' : 'keeps a line open'], ['srv', 'Servers'], ['via', 'Finds his server by', v=> ({self:'luck', all:'telling all', sub:'his channel'})[v]], ['away', 'Bob is', v=> v ? 'offline' : 'online'], ['again', 'Unsure if it arrived', v=> v ? 'send again' : 'leave it'], ['same', 'Got it already', v=> v ? 'throw away' : 'show again'], ['group', 'People in the chat', v=> kN(v)], ['crash', 'Servers that died', v=> v || 'none'], ['spread', 'Phones come back', v=> v ? 'over 30 s' : 'at once']], [['Bob sees it after', M=> M.stuck ? null : M.p50, kMs, true], ['Never arrives', M=> M.bad, pct, true], ['Lost', M=> M.lost, pct, true], ['Seen twice', M=> M.twice, pct, true], ['One server busy', M=> M.srv, kPct, true], ['Knock at the door', M=> M.back || null, v=> kN(v) + '/s', true]]),
  operate:{
    start:{rps:2000, on:1e6, line:'ask', srv:8, via:'self'}, rps:[20, 20000], rate:'Messages', panels:[['find', 'Finding him'], ['route', 'Passing it on'], ['trust', 'Bad lines'], ['back', 'A server dies']],
    counts:[{k:'srv', t:'Chat servers', kind:'ws', min:1, max:40, all:1}],
    segs:[{k:'line', t:'Bob’s phone', o:[['ask', 'Asks every 5 s'], ['open', 'Keeps a line open']]}, {k:'via', t:'His server is found by', when:S=> S.line==='open' && S.srv > 1, o:[['self', 'Luck'], ['all', 'Telling all'], ['sub', 'His channel']]}, {k:'again', t:'Unsure if it arrived', o:[[0, 'Leave it'], [1, 'Send again']]}, {k:'same', t:'Bob got it already', when:S=> !!S.again, o:[[0, 'Show again'], [1, 'Throw away']]}, {k:'group', t:'People in the chat', o:[[2, '2'], [10, '10'], [100, '100']]}, {k:'crash', t:'A server', when:S=> S.srv > 1 && S.line==='open', o:[[0, 'All alive'], [1, 'One dies']]}, {k:'spread', t:'Its phones come back', when:S=> !!S.crash && S.srv > 1 && S.line==='open', o:[[0, 'At once'], [1, 'Over 30 s']]}],
    why(c, M){
      if(M.stuck) return M.at==='back' ? `**${kN(M.held)} phones** lost their line and all knock again in the same second. The other servers can let in ${kN(BACK_CAN*(c.srv - 1))} a second.` : M.at==='bus' ? `Passing on ${kN(c.rps)} messages a second is more than the channels can carry. Do not tell servers that do not need to know.` : c.line==='ask' ? `**${kN(M.asks)} questions a second**, and nearly all are answered with "nothing new".` : `Each server passes on ${kN(M.moves)} copies a second and can do ${kN(MOVE)}. Add servers, or make fewer copies.`;
      if(M.bad > .001) return `Bob's line hangs on one of ${c.srv} servers. Alice's server only knows its own lines, so **${kPct(M.bad)}** of messages do not reach him.`;
      if(M.lost > .001) return `Lines lose about 2 in 100 messages, and nobody sends them again: **${kPct(M.lost)}** are gone.`;
      return `Bob sees half of the messages within **${kMs(M.p50)}**. ${M.twice > .001 ? `But ${kPct(M.twice)} of them he sees twice.` : 'None is lost and none is shown twice.'}`;
    },
    goals:[
      {text:'Let Bob see a message in **under a quarter of a second**, with a million people online.', test:(c, M)=> c.on >= 1e6 && !M.stuck && M.p50 < 250 && M.bad < .001, win:'An open line, and a way to find the server that holds it.'},
      {text:'Lose **nothing**, and show **nothing twice**.', test:(c, M)=> !M.stuck && M.bad < .001 && M.lost < 1e-4 && M.twice < 1e-4, win:'Send until you are sure, and know what you already have.'},
      {text:'Let a server **die** and keep the others standing.', test:(c, M)=> c.crash && !M.stuck && M.bad < .001, win:'A random wait of up to half a minute saves the servers that are left.'},
    ],
  },
};
}
