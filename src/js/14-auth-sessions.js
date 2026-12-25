/* 14-auth-sessions.js: the live chapter "Authentication and sessions". Every request has to prove who it is. Checking a password is
   slow on purpose; the sim shows what that costs when it is done each time, and what the quicker proofs give up. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kBusyCard, kDiff, kDots, kFailCard, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, CORES = 16, PAGE = 10, SLOWHASH = 100, LOOK = 1, SIGN = .1, LOGIN = 1/200, CORE = 4, DAY = 86400, SHORT = 900;
/* how: 'pass' checks the password on every request, 'id' looks up a random number, 'token' checks a signature; fast: the password
   is stored with a quick method; ttl: seconds a token is good for; list: called-back tokens are looked up; dead: the store is down */
const base = {rps:120, how:'pass', fast:0, ttl:DAY, list:0, dead:0};
const hash = c=> c.fast ? .01 : SLOWHASH, asks = c=> c.how==='id' ? 1 : c.how==='token' ? c.list ? 1 : (c.ttl < DAY ? 30/c.ttl : 0) : 0;   /* a person asks for a page every 30 s, so a short token is renewed on one request in 30 */
const cpu = c=> PAGE + (c.how==='pass' ? hash(c) : c.how==='token' ? SIGN + LOGIN*hash(c) : LOGIN*hash(c));
function run(c, n, seed, keep = true){
  let A, S; return kPlay({n, rate:c.rps, seed, keep, look:14, setup(s){ A = s.st('app', CORES); S = s.st('store', 16); },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; const login = s.R() < LOGIN, look = s.R() < asks(c); let ms = s.exp(PAGE); r.login = login ? 1 : 0;
      if(look){ if(c.dead){ yield ['go', 'app', 'store', 1, 'fail']; r.bad = 1; yield ['back', 'u', 'app', RTT/2, 'fail']; return; } yield ['go', 'app', 'store', 1, 'ask']; yield ['in', S, LOOK, 'app', 'ask']; yield ['back', 'app', 'store', 1]; }
      if(c.how==='pass') ms += hash(c); else { if(c.how==='token') ms += SIGN; if(login) ms += hash(c); }
      yield ['in', A, ms, 'u']; yield ['back', 'u', 'app', RTT/2];
    }});
}
/* a stolen proof: how long it opens the door. A lost number or list entry is struck out in a moment; a token runs until it ends */
const stolen = c=> c.how==='pass' ? Infinity : c.how==='id' || c.list ? 0 : c.ttl;
const solve = kKeep(c=>{ const busy = c.rps*cpu(c)/1000/CORES, X = {busy, cap:c.rps/busy, cores:c.rps*cpu(c)/1000, stolen:stolen(c), looks:c.rps*asks(c)}; if(busy >= 1) return Object.assign(X, {stuck:true, bad:0, out:X.cap}); return Object.assign(kStats(run(c, 9000, 7, false), c.rps), X); });
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'People' : 'People', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), word = c.how==='pass' ? 'Checks the password' : c.how==='id' ? 'Looks up a number' : 'Checks a signature';
  N.push(kPart('app', 'app', 'Site', 3.4, 0, M.stuck ? kLoad(M.busy) : Object.assign(kLoad(M.busy), {tag:tight ? '' : word}))); E.push(['u', 'app']);
  if(asks(c)){ N.push(kPart('store', c.how==='id' ? 'cache' : 'cache', c.how==='id' ? tight ? 'Sessions' : 'Who is logged in' : c.list ? tight ? 'List' : 'Called back' : tight ? 'Logins' : 'Who may renew', ...kAt(7.8, -1.9), c.dead ? {state:'dead', tag:'Down'} : {})); E.push(['app', 'store']); }
  N.push(kPart('pw', 'sql', tight ? 'Passwords' : 'Stored passwords', ...kAt(4.4, 2.5), {small:1, low:1, tag:tight ? '' : c.fast ? 'Quick to check' : 'Slow to check', state:c.fast ? 'over' : 'ok'})); E.push(['app', 'pw', 'dash']); return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), WAYS = [['Password', {how:'pass', list:0}], ['Number, looked up', {how:'id', list:0}], ['Signed token', {how:'token', list:0}]];
const span = v=> !isFinite(v) ? 'until it is changed' : !v ? 'not any more' : v >= DAY ? '1 day' : Math.round(v/60) + ' min', yrs = s=> s < 90 ? Math.round(s) + ' seconds' : s < 5400 ? Math.round(s/60) + ' min' : s < 2*DAY ? Math.round(s/3600) + ' hours' : s < 700*DAY ? Math.round(s/DAY) + ' days' : kN(s/DAY/365) + ' years';
const WORDS = Math.pow(26, 8);
const PANELS = {
  work:(c, M)=> ['One request', kRow('Make the page', kMs(PAGE)) + kRow('Who is it?', c.how==='pass' ? c.fast ? '0.01 ms' : kMs(SLOWHASH) : c.how==='id' ? '3 ms, asks the store' : '0.1 ms', c.how==='pass' && !c.fast ? 'bad' : 'good') + kRow('Cores needed', M.cores.toFixed(1)) + kRow('Cores there', CORES) + kRow('Site is', kPct(M.busy) + ' busy', M.busy >= 1 ? 'bad' : 'good')],
  leak:(c)=> ['Somebody steals the list', kRow('Passwords in it', 'scrambled') + kRow('One guess takes', c.fast ? '0.01 ms' : kMs(SLOWHASH)) + kRow('8 letters', kN(WORDS/1e9) + ' billion guesses') + kRow('With 1,000 cores', yrs(WORDS*hash(c)/1000/1000), c.fast ? 'bad' : 'good') + kRow('Stored', c.fast ? 'quick to check' : 'slow to check', c.fast ? 'bad' : 'good')],
  ways:(c)=> ['The same requests, three proofs', kBars(WAYS.map(([t, o])=>{ const X = like(Object.assign({}, c, {fast:0, dead:0}), o); return [t, X.cores, X.cores.toFixed(1) + ' cores', X.busy >= 1 ? 'bad' : 'good', c.how===o.how]; })) + kRow('Store is asked', kN(solve(c).looks) + '/s') + kRow('Logging in', 'still slow, once')],
  store:(c, M)=> ['If the store is down', kRow('Site', 'fine') + kRow('Store', c.dead ? 'down' : 'works', c.dead ? 'bad' : 'good') + kRow('Who is this?', c.dead && c.how==='id' ? 'nobody knows' : 'known', c.dead && c.how==='id' ? 'bad' : 'good') + kRow('Requests that fail', kPct(M.bad), M.bad > .01 ? 'bad' : 'good') + kRow('Asked', kN(M.looks) + '/s')],
  token:(c, M)=> ['What is in the token', kRow('Name', 'Ada, number 512') + kRow('Good until', c.ttl < DAY ? '12:15 today' : '12:00 tomorrow') + kRow('Signature', 'only we can make it', 'good') + kRow('Store is asked', M.looks ? kN(M.looks) + '/s' : 'never', 'good') + kRow('Requests that fail', kPct(M.bad), M.bad > .01 ? 'bad' : 'good')],
  stolen:(c)=> ['Somebody steals it', kBars([['Good for a day', {ttl:DAY, list:0}], ['Good for 15 min', {ttl:SHORT, list:0}], ['And a list', {ttl:SHORT, list:1}]].map(([t, o])=>{ const v = stolen(Object.assign({}, c, {how:'token'}, o)); return [t, Math.sqrt(v), v ? span(v) : 'stops at once', v >= DAY ? 'bad' : 'good', c.ttl===o.ttl && c.list===o.list]; })) + kRow('Store is asked', kN(solve(c).looks) + '/s') + kRow('Log out everywhere', c.list || c.how==='id' ? 'at once' : `after ${span(c.ttl)}`)],
  sum:(c, M)=> ['The whole design', kRow('Password', 'checked once, slowly') + kRow('Then a token', 'good for 15 min') + kRow('Renewing it', 'asks the store') + kRow('A stolen one', `works ${span(M.stolen)}`) + kRow('Store is asked', kN(M.looks) + '/s', 'good')],
};
SD_LIVE['auth-sessions'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'who is this?'], ['fail', 'nobody knows']], slow:8,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : '–', tone:M.stuck ? 'bad' : ''}, kBusyCard(M.busy, 'Site busy'), kFailCard(M.bad), {k:'stolen', t:'A stolen one works', v:M.stolen, fmt:v=> isFinite(v) ? v ? span(v) : 'not any more' : 'for ever', tone:M.stolen >= DAY ? 'bad' : M.stolen ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['how', 'A request proves itself with', v=> ({pass:'the password', id:'a number we look up', token:'a signed token'})[v]], ['fast', 'Passwords are', v=> v ? 'quick to check' : 'slow to check'], [c=> c.how==='token' ? c.ttl : null, 'A token is good for', span], ['list', 'Called-back tokens', v=> v ? 'are looked up' : 'are not known'], ['dead', 'The store', v=> v ? 'is down' : 'works']], [['Site busy', M=> M.busy, kPct, true], ['Store is asked', M=> M.looks, v=> kN(v) + '/s', true], ['A stolen one works', M=> M.stolen, v=> isFinite(v) ? v ? span(v) : 'not any more' : 'for ever', true]]),
  operate:{
    start:{rps:400}, rps:[50, 1500], rate:'Requests', panels:[['ways', 'Compare'], ['stolen', 'Stolen'], ['store', 'The store'], ['leak', 'The list']],
    segs:[{k:'how', t:'A request proves itself with', o:[['pass', 'The password'], ['id', 'A number'], ['token', 'A signed token']]}, {k:'fast', t:'Passwords are', o:[[0, 'Slow to check'], [1, 'Quick to check']]}, {k:'ttl', t:'A token is good for', when:S=> S.how==='token', o:[[DAY, '1 day'], [SHORT, '15 min']]}, {k:'list', t:'Called-back tokens', when:S=> S.how==='token', o:[[0, 'Not known'], [1, 'Looked up']]}, {k:'dead', t:'The store', o:[[0, 'Works'], [1, 'Is down']]}],
    fix(c){ if(c.how!=='token') c.list = 0; return c; },
    why(c, M){
      if(M.stuck) return `Checking a password takes ${kMs(SLOWHASH)} on purpose, and now it is done for **every** request. The site needs ${M.cores.toFixed(0)} cores and has ${CORES}.`;
      if(c.fast) return `Quick for you is quick for a thief. If the list is stolen, every password of 8 letters is known after **${yrs(WORDS*hash(c)/1000/1000)}**.`;
      if(c.dead && M.bad > .5) return 'The site is fine, but the store with all the logins is down. **Nobody is logged in any more.**';
      if(c.how==='token') return `The site checks the signature itself and asks the store ${kN(M.looks)} times a second. ${M.stolen ? `But a stolen token cannot be called back: it works for **${span(M.stolen)}**.` : 'A stolen token is on the list, so it stops at once.'}`;
      if(c.how==='id') return `The number means nothing by itself, so the store is asked **${kN(M.looks)}** times a second. Strike it out, and that login is over.`;
      return 'The password goes over the line with every request, and each time it has to be checked.';
    },
    goals:[
      {text:'Serve 400 requests a second, with passwords that are **slow** to check.', test:(c, M)=> !c.fast && c.rps >= 380 && !M.stuck && M.bad < .01, win:'Check the password once, then remember it.'},
      {text:'The store is **down**. Keep people logged in.', test:(c, M)=> c.dead===1 && !c.fast && !M.stuck && M.bad < .05, win:'A signature can be checked without asking anybody.'},
      {text:'Let a stolen token work for **15 minutes at most**.', test:(c, M)=> c.how==='token' && M.stolen <= SHORT && !M.stuck, win:'Short tokens, or a list. You choose what to pay with.'}],
  },
};
}
