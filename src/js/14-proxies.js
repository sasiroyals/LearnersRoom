/* 14-proxies.js: the live chapter "Forward and reverse proxies". A museum's server does everything itself, and slow
   phones hold its places. A front door takes over encryption, waiting, files and the way to a second service. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kDiff, kDots, kFail, kFailCard, kGrow, kKeep, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, PLACES = 16, TLS = 3, PAGE = 10, SEND = 120, FILES = 4, FILE = 1, FSEND = 40, HOP = 1, DOOR = 8000, TICKET = .3, SHARE = .3;
/* door: a proxy in front, which does the encryption; buf: it takes the answer at once and does the slow sending; files: it hands
   out the files itself; two: tickets are a service of their own, 30% of pages; doors, down: how many proxies, how many broken */
const base = {rps:10, door:0, buf:0, files:0, two:0, doors:1, down:0};
/* how long one page and its files keep a place of the museum server busy */
const hold = c=> (c.door ? 0 : TLS) + PAGE + (c.buf ? HOP : SEND) + (c.files ? 0 : FILES*(FILE + (c.buf ? HOP : FSEND)));
function run(c, n, seed, keep = true){
  let A = {}, T = {}, W = {};
  return kPlay({n, rate:c.rps, seed, keep, look:4, setup(s){ A = s.st('app', PLACES); T = s.st('tick', PLACES); W = s.st('door', 1e6); },
    *make(r, s){
      const f = c.door ? 'door' : 'u', tick = c.two && s.R() < SHARE, id = tick ? 'tick' : 'app', S = tick ? T : A;
      yield ['go', 'u', c.door ? 'door' : 'app', RTT/2]; if(c.door && c.down >= c.doors){ r.bad = 1; yield ['back', 'u', 'door', RTT/2, 'fail']; return; }
      if(c.door){ yield ['in', W, TLS, 'u']; yield ['go', 'door', id, HOP/2]; }
      /* one answer: worked out, then sent. Without a buffer the place is kept until the phone has all of it */
      const answer = function*(P, pid, ms, send, cls){
        yield ['take', P, f]; const t = s.t; yield ms; if(!c.buf){ yield ['back', f, pid, send, cls]; s.free(P); if(c.door) yield ['back', 'u', 'door', RTT/2, cls]; }
        else { yield ['back', 'door', pid, HOP, cls]; s.free(P); yield ['back', 'u', 'door', send + RTT/2, cls]; } P.work += s.t - t; };
      yield* answer(S, id, (c.door ? 0 : TLS) + s.exp(PAGE), SEND, 'res'); r.page = s.t - r.t0;
      yield ['all', Array.from({length:FILES}, function*(){ yield ['go', 'u', c.door ? 'door' : 'app', RTT/2, 'row']; if(c.files){ yield ['in', W, .2, 'u', 'row']; yield ['back', 'u', 'door', FSEND + RTT/2, 'up']; return; } if(c.door) yield ['go', 'door', 'app', HOP/2, 'row']; yield* answer(A, 'app', FILE, FSEND, 'up'); })];
    }});
}
const solve = kKeep(c=>{
  const page = (c.door ? 0 : TLS) + PAGE + (c.buf ? HOP : SEND), files = hold(c) - page, one = page*(c.two ? 1 - SHARE : 1) + files, dead = c.door && c.down >= c.doors, cap = PLACES*1000/one, busy = dead ? 0 : c.rps/cap, o = {cap, busy, hold:hold(c), tick:c.two ? c.rps*SHARE*page/PLACES/1000 : 0, doorBusy:c.door && !dead ? c.rps*(1 + FILES)/(DOOR*(c.doors - c.down)) : 0, dead};
  if(busy >= 1) return Object.assign(o, {stuck:true, out:cap, bad:0}); return Object.assign(kStats(run(c, 14000, 7, false), c.rps), o);
});
const look = b=> ({state:b >= 1 ? 'over' : b >= .9 ? 'hot' : b >= .7 ? 'warm' : 'ok', tag:b >= 1 ? 'All places taken' : Math.round(b*100) + '% taken'});
function scene(c, tight){
  const N = [kPart('u', 'client', 'Visitors', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), x = c.door ? 6.4 : 4;
  if(c.door){ N.push(kPart('door', 'gateway', tight ? 'Proxy' : c.doors > 1 ? 'Reverse proxies ×' + c.doors : 'Reverse proxy', 3, 0, {n:c.doors, down:c.down, state:M.dead ? 'dead' : 'ok', tag:M.dead ? 'Down' : tight ? '' : c.files ? 'keeps the files' : c.buf ? 'does the sending' : 'opens the letters'})); E.push(['u', 'door'], ['door', 'app']); } else E.push(['u', 'app']);
  N.push(kPart('app', 'app', tight ? 'Museum' : 'Museum server', x + (c.two ? .5 : 0), c.two ? -2.3 : 0, look(M.busy))); if(c.two){ N.push(kPart('tick', 'app', tight ? 'Tickets' : 'Ticket server', x + .9, 1.9, look(M.tick))); E.push(['door', 'tick']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> Object.assign({}, c, o);
const PANELS = {
  time:(c)=> ['What keeps a place busy', kBars([['Encryption', c.door ? 0 : TLS], ['Building it', PAGE], ['Sending it', c.buf ? HOP : SEND], ['Four files', c.files ? 0 : FILES*(FILE + (c.buf ? HOP : FSEND))]].map(([t, v])=> [t, v, v ? kMs(v) : 'the door', v > 50 ? 'bad' : v ? '' : 'good'])) + kRow('One visitor', kMs(hold(c)))],
  room:(c, M)=> ['How many fit?', kRow('Places', PLACES) + kRow('One visitor holds one for', kMs(M.hold)) + (M.stuck ? kGrow(c.rps, M.out) : kRow('So it can serve', kN(M.cap) + '/s', 'good') + kRow('Places taken', kPct(M.busy)))],
  jobs:(c)=>{ const S = [['On its own', {door:0, buf:0, files:0, two:0}], ['+ encryption', {door:1, buf:0, files:0, two:0}], ['+ sending', {door:1, buf:1, files:0, two:0}], ['+ files', {door:1, buf:1, files:1, two:0}], ['+ tickets apart', {door:1, buf:1, files:1, two:1}]]; return ['The museum server can serve', kBars(S.map(([t, o])=>{ const v = solve(like(c, Object.assign({down:0, rps:10}, o))).cap; return [t, v, kN(v) + '/s', '', Object.keys(o).every(k=> c[k]===o[k])]; }))]; },
  path:(c, M)=> ['One address, by its path', kRow('/', 'museum server') + kRow('/tickets', c.two ? 'ticket server' : 'museum server') + kRow('/images', c.files ? 'the door itself' : 'museum server') + kRow('Seen from outside', 'one address', 'good') + kRow('Museum · tickets', kPct(M.busy) + ' · ' + kPct(M.tick))],
  who:()=> ['Whom does it stand for?', kRow('Reverse proxy', 'the servers') + kRow('Forward proxy', 'the people') + kRow('The server sees', 'the door, 10.0.0.5', 'bad') + kRow('Real visitor', 'X-Forwarded-For', 'good')],
  broke:(c, M)=> ['When a door breaks', kRow('Doors that work', `${c.doors - c.down} of ${c.doors}`, M.dead ? 'bad' : '') + kRow('Museum server', 'works', 'good') + kRow('Visitors who see an error', kPct(M.bad), M.bad ? 'bad' : 'good') + kRow('Each door is busy', M.dead ? '–' : kPct(M.doorBusy))],
  sum:(c, M)=> ['The whole design', kRow('Doors', c.doors) + kRow('Encryption, sending, files', 'the door') + kRow('Museum server can serve', kN(M.cap) + '/s', 'good') + kRow('It is busy', kPct(M.busy)) + kRow('Half are served in', kMs(M.p50))],
};
SD_LIVE.proxies = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'a file'], ['fail', 'failed']], slow:14,
  cards:(c, M)=> [{k:'p50', t:'Page and files after', v:M.stuck || M.bad > .5 ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : '–', tone:M.stuck ? 'bad' : ''}, {k:'hold', t:'A place is held for', v:M.hold, fmt:kMs, tone:M.hold > 100 ? 'warm' : 'good'}, {k:'busy', t:'Places taken', v:M.busy, fmt:kPct, tone:M.busy >= .9 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}, kFailCard(M.bad)],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Visitors', v=> kN(v) + '/s'], ['door', 'A door in front', v=> v ? 'yes' : 'no'], ['buf', 'Slow sending', v=> v ? 'the door' : 'the server'], ['files', 'Files', v=> v ? 'the door' : 'the server'], ['two', 'Tickets', v=> v ? 'own server' : 'same server'], [c=> c.door ? c.doors - c.down : null, 'Doors that work']], [['The server can serve', M=> M.cap, v=> kN(v) + '/s'], ['A place is held for', M=> M.hold, kMs, true], ['Places taken', M=> M.busy, kPct, true], kP99, kFail]),
  operate:{
    start:{rps:45}, rps:[10, 1200], rate:'Visitors', counts:[{k:'doors', t:'Doors', unit:'door', most:3, down:'down', when:S=> S.door}], panels:[['jobs', 'Step by step'], ['time', 'One place'], ['broke', 'Breaking']],
    segs:[{k:'door', t:'A proxy in front', o:[[0, 'No'], [1, 'Yes']]}, {k:'buf', t:'The slow sending', when:S=> S.door, o:[[0, 'The server'], [1, 'The door']]}, {k:'files', t:'The files', when:S=> S.door, o:[[0, 'The server'], [1, 'The door']]}, {k:'two', t:'Tickets', when:S=> S.door, o:[[0, 'Same server'], [1, 'Own server']]}],
    why(c, M){
      if(M.dead) return 'The museum server works and has nothing to do. Every visitor comes through the door, and **no door works**.';
      const slow = !c.buf ? ` Of the ${kMs(M.hold)} a place is held, only ${PAGE} are for building the page. The rest is mostly waiting for a phone to take its data.` : '';
      if(M.stuck) return `${PLACES} places, each held for ${kMs(M.hold)}, are enough for **${kN(M.cap)}** visitors a second. ${kN(c.rps)} arrive.${slow}`;
      return `The museum server can serve **${kN(M.cap)}** visitors a second and is **${kPct(M.busy)}** taken.${slow}${c.buf ? ' The door keeps the answer and waits for the phone. Waiting costs it almost nothing.' : ''}`;
    },
    goals:[
      {text:'Serve **45** a second with a door that does the sending.', test:(c, M)=> c.rps >= 45 && c.buf===1 && !M.stuck, win:'The same server, the same places. Only the waiting has moved.'},
      {text:'Get to **1,000** a second.', test:(c, M)=> c.rps >= 1000 && !M.stuck && M.bad < .001, win:'The server now does only what nobody else can do.'},
      {text:'Break the **only** door.', test:(c, M)=> !!M.dead, win:'What everybody passes through can stop everybody.'},
      {text:'Break a door and lose **nobody**.', test:(c, M)=> c.door===1 && c.down > 0 && !M.stuck && M.bad < .001, win:'Two doors, and nobody notices when one is gone.'}],
  },
};
}
