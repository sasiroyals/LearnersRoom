/* 14-service-discovery.js: the live chapter "Service discovery". Servers of the price service come and go. The sim keeps which
   addresses are alive and which ones the shop believes in, so a call to a dead address is really one. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFailCard, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, N0 = 4, LIFE = 60000, WORK = 10, DEAD = 200, MISS = 3, LOOK = 3, FRESH = 1000;
/* move: a server is replaced by a new one every minute; reg: the shop asks a registry; beat: servers report every so many ms, and
   after three missed reports the registry strikes them out; retry: a failed call is tried at another address; down: the registry
   is dead; keep: the shop keeps the last list; bye: a server that is shut down says so */
const base = {rps:100, move:0, reg:0, beat:10000, retry:0, down:0, keep:0, bye:0};
/* server number j lives in seat j % 4; every minute the oldest one goes and a new one comes */
const believed = (c, t, from)=>{
  const out = []; if(!c.reg) return Array.from({length:N0}, (_, i)=> i);
  for(let j = Math.max(0, from - 4*N0); j < from + N0; j++){ const dies = c.move ? (j + 1)*LIFE + .5 : Infinity, last = Math.floor((dies - (j*7919 % 1000)/1000*c.beat)/c.beat)*c.beat + (j*7919 % 1000)/1000*c.beat; if(dies > t || !c.bye && last + MISS*c.beat > t) out.push(j); }
  return out;
};
function run(c, n, seed, keep = true){
  /* long before the start servers have come and gone already, so the start is nothing special */
  const T0 = 40*LIFE; let S, A, list = null, asked = -1e9;
  return kPlay({n, rate:c.rps, seed, keep, look:10, setup(s){ S = Array.from({length:N0}, (_, i)=> s.st('s' + i, 8)); A = s.st('reg', 8);
      if(keep && c.reg && !c.down) for(let i = 0; i < N0; i++) for(let t = i*c.beat/N0; t < n*1000/c.rps; t += c.beat) s.at(t, ()=> s.side(function*(){ yield ['back', 'reg', 's' + i, 2, 'cdc', 90]; })); },
    *make(r, s){
      yield ['go', 'u', 'shop', RTT/2]; const t = ()=> s.t + T0, first = ()=> c.move ? Math.floor(t()/LIFE) : 0;
      if(c.reg){
        if(!c.keep || t() - asked > FRESH){ if(!c.down){ yield ['go', 'shop', 'reg', 2, 'ask']; yield LOOK; yield ['back', 'shop', 'reg', 2, 'ask']; r.asks = 1; list = believed(c, t(), first()); asked = t(); } else if(!c.keep){ yield ['go', 'shop', 'reg', 2, 'fail']; r.bad = 1; yield ['back', 'u', 'shop', RTT/2, 'fail']; return; } else if(!list) list = believed(c, t(), first()); }
      } else list = believed(c, t(), first());
      let L = list.slice();
      for(let k = 0; k <= c.retry; k++){
        if(!L.length) break; const j = L.splice(Math.floor(s.R()*L.length), 1)[0], live = c.move && !c.reg ? j!==0 : j >= first(), i = j % N0;
        yield ['go', 'shop', 's' + i, 2, live ? 'up' : 'fail'];
        if(live){ yield ['in', S[i], s.exp(WORK), 'shop', 'up']; yield ['back', 'shop', 's' + i, 2]; yield ['back', 'u', 'shop', RTT/2]; return; }
        r.miss = (r.miss || 0) + 1; yield DEAD;
      }
      r.bad = 1; yield ['back', 'u', 'shop', RTT/2, 'fail'];
    }});
}
/* how long the registry still believes in a server that is gone, on average */
const late = c=> !c.reg ? Infinity : c.bye ? 0 : (MISS - .5)*c.beat;
const solve = kKeep(c=>{ const n = Math.min(40000, Math.round(c.rps*(c.down ? 45 : 240))), q = run(c, n, 7, false).filter(r=> !r.bg); return Object.assign(kStats(q, c.rps), {late:c.move ? late(c) : NaN, miss:q.reduce((s, r)=> s + (r.miss || 0), 0)/q.length, load:c.reg && !c.down ? N0*1000/c.beat + c.rps*q.reduce((s, r)=> s + (r.asks || 0), 0)/q.length : 0}); });
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E};
  N.push(kPart('shop', 'app', 'Shop', 3, 0)); E.push(['u', 'shop']);
  if(c.reg){ N.push(kPart('reg', 'registry', 'Registry', ...kAt(4.6, -4), c.down ? {state:'dead', tag:'Down'} : {})); E.push(['shop', 'reg']); }
  for(let i = 0; i < N0; i++){ const y = -1.4 + (i - 1.5)*1.55, gone = c.move && !c.reg && !i; N.push(kPart('s' + i, 'app', (tight ? 'P' : 'Prices ') + (i + 1), ...kAt(6 + (i % 2)*2.1, y + 1.1), Object.assign({small:1}, gone ? {state:'dead', tag:tight ? '' : 'Moved away'} : {}))); E.push(['shop', 's' + i]); if(c.reg && !c.down) E.push(['reg', 's' + i, 'dash']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pc = v=> v > 0 && v < .1 ? (v*100).toFixed(v < .001 ? 2 : 1) + '%' : kPct(v);
const PANELS = {
  list:(c, M)=> ['The list in the shop', [0, 1, 2, 3].map(i=> kRow('10.0.0.' + (11 + i), c.move && !i ? 'nobody there' : 'answers', c.move && !i ? 'bad' : 'good')).join('') + kRow('Who changes it?', 'a person') + kRow('Calls that fail', pc(M.bad), M.bad ? 'bad' : 'good')],
  reg:(c, M)=> ['The registry knows', kRow('Servers report', 'every ' + kMs(c.beat)) + kRow('Struck out', `after ${MISS} missed`) + kRow('A dead one is believed', kMs(M.late), M.late > 5000 ? 'bad' : '') + kRow('Calls to dead ones', pc(M.miss), M.miss > .05 ? 'bad' : '') + kRow('Calls that fail', pc(M.bad), M.bad > .01 ? 'bad' : 'good')],
  beat:(c)=> ['How often to report?', kBars([10000, 5000, 1000].map(b=>{ const X = like(c, {beat:b, retry:0, down:0, bye:0}); return [kMs(b), X.bad, pc(X.bad) + ' fail', X.bad > .05 ? 'bad' : 'good', c.beat===b]; })) + kRow('Reports, now', kN(N0*1000/c.beat*60) + ' a minute') + kRow('With 5,000 servers', kN(5000*1000/c.beat) + ' a second')],
  down:(c, M)=> ['The registry is dead', kRow('Price servers', 'all fine', 'good') + kRow('The shop', c.keep ? 'uses its last list' : 'does not know where', c.keep ? 'good' : 'bad') + kRow('Calls that fail', pc(M.bad), M.bad > .01 ? 'bad' : 'good') + kRow('Asked before', c.keep ? 'once a second' : 'for every call') + kRow('A minute later', c.keep ? 'one address is old' : 'still nothing', c.keep ? '' : 'bad')],
  bye:(c, M)=> ['Shutting a server down', kRow('1.', 'tell the registry') + kRow('2.', 'finish open calls') + kRow('3.', 'then stop') + kRow('Calls to dead ones', pc(M.miss), M.miss > .01 ? 'bad' : 'good') + kRow('If it just dies', `believed for ${kMs((MISS - .5)*c.beat)}`)],
  sum:(c, M)=> ['The whole design', kRow('Servers report', 'every ' + kMs(c.beat)) + kRow('Leaving', 'they say goodbye') + kRow('The shop', 'keeps the last list') + kRow('A call fails', 'try another one') + kRow('Calls that fail', pc(M.bad), 'good')],
};
SD_LIVE['service-discovery'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'where are you?'], ['cdc', '“I am here”'], ['up', 'asks for a price'], ['fail', 'nobody there']], slow:10,
  cards:(c, M)=> [Object.assign(kFailCard(M.bad), {fmt:pc, tone:M.bad > .01 ? 'bad' : 'good'}), {k:'late', t:'Dead one is believed', v:M.late, fmt:v=> !isFinite(v) ? c.move ? 'for ever' : '–' : v ? kMs(v) : 'not at all', tone:M.late > 5000 ? 'bad' : 'good'}, {k:'p99', t:'Slowest 1% over', v:M.p99, fmt:v=> isFinite(v) ? kMs(v) : '–', tone:M.p99 > 200 ? 'warm' : ''}, {k:'load', t:'Registry is asked', v:M.load, fmt:v=> v ? (v < 9.95 ? v.toFixed(1) : kN(v)) + '/s' : '–', tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Calls', v=> kN(v) + '/s'], ['move', 'Servers', v=> v ? 'are replaced, one a minute' : 'stay where they are'], ['reg', 'Addresses come from', v=> v ? 'a registry' : 'a fixed list'], [c=> c.reg ? c.beat : null, 'Servers report every', kMs], ['retry', 'After a failed call', v=> v ? 'try another server' : 'give up'], ['down', 'The registry', v=> v ? 'is dead' : 'works'], ['keep', 'The shop', v=> v ? 'keeps the last list' : 'asks each time'], ['bye', 'Leaving servers', v=> v ? 'say goodbye' : 'just stop']], [['Failed', M=> M.bad, pc, true], ['Dead one is believed', M=> Number.isNaN(M.late) ? null : M.late, v=> v===Infinity ? 'for ever' : kMs(v), true], ['Registry is asked', M=> M.load || null, v=> kN(v) + '/s', true]]),
  operate:{
    start:{move:1}, rps:[20, 400], rate:'Calls', panels:[['reg', 'The registry'], ['beat', 'How often'], ['down', 'If it dies']],
    segs:[{k:'reg', t:'Addresses come from', o:[[0, 'A fixed list'], [1, 'A registry']]}, {k:'beat', t:'Servers report every', when:S=> S.reg, o:[[10000, '10 s'], [1000, '1 s']]}, {k:'bye', t:'Leaving servers', when:S=> S.reg, o:[[0, 'Just stop'], [1, 'Say goodbye']]}, {k:'retry', t:'After a failed call', o:[[0, 'Give up'], [1, 'Try another']]}, {k:'keep', t:'The shop', when:S=> S.reg, o:[[0, 'Asks each time'], [1, 'Keeps the list']]}, {k:'down', t:'The registry', when:S=> S.reg, o:[[0, 'Works'], [1, 'Is dead']]}],
    fix(c){ if(!c.reg){ c.down = 0; c.keep = 0; c.bye = 0; } return c; },
    why(c, M){
      if(c.down && !c.keep) return 'All four price servers are fine. But the shop asks the dead registry where they are, before every call. **Nothing works because of a phone book.**';
      if(!c.reg) return `One server has moved, and the list still has the old address. **${pc(M.miss)}** of the calls go to nobody.${c.retry ? ' A second try hides it, slowly.' : ''}`;
      if(c.bye) return `Servers tell the registry before they leave, so nobody calls a dead address.${c.down ? ' The registry is dead now, and the shop lives from its last list.' : ''}`;
      return `A dead server is believed for ${kMs(M.late)}, until it has missed ${MISS} reports. **${pc(M.miss)}** of calls go to dead ones${c.retry ? ', and a second try saves most of them' : ''}.`;
    },
    goals:[
      {text:'Servers move all the time. Bring failures **under 5%**.', test:(c, M)=> c.move===1 && M.bad < .05 && c.reg===1, win:'The list writes itself now.'},
      {text:'Bring them **under 0.1%**.', test:(c, M)=> c.move===1 && c.reg===1 && !c.down && M.bad < .001, win:'Say goodbye, or try another one. Best do both.'},
      {text:'Kill the **registry**, and keep selling.', test:(c, M)=> c.down===1 && M.bad < .01, win:'An old list is better than none.'}],
  },
};
}
