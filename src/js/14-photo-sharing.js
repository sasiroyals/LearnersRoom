/* 14-photo-sharing.js: the live design "Photo sharing". Every photo is bytes on a line of a certain width: the time to see it and what
   the servers must carry follow from its size, the distance and who sends it. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kPopular, kRow, kStats } from './13u-live-kit.js';
{
const LINE = 20e6, CARD = 1.25e9, FULL = 3e6, SIZES = {full:FULL, screen:200e3}, NEAR = 20, FAR = 140, PICS = 200000, pop = kPopular(PICS, .8), HOT = .023, COLD = .004, YEAR = 100e15, APP = 5000, UP = .002;
/* rps photos seen; n servers; where: disk (on the servers) or blob (object storage); own: photos go through our servers, or straight;
   size: what a phone gets; cdn: copies near the people, keep: share of the photos seen today that fit there; dbdown; wait: posts are put aside
   while the table is down; cold: old photos on the cheap shelf */
const base = {rps:300, n:4, where:'disk', own:1, size:'full', cdn:0, keep:.1, dbdown:0, wait:0, cold:0};
const cover = kKeep(({k})=>{ let s = 0; for(let i = 0; i < PICS*k; i++) s += pop.p(i); return s; });
const load = c=>{ const b = SIZES[c.size], hit = c.cdn ? cover({k:c.keep}) : 0, all = c.rps*b, up = c.rps*UP*FULL, mine = c.own ? all*(1 - hit) + up : 0; return {bytes:b, hit, all, mine, net:mine/(c.n*CARD), app:c.rps/20/(c.n*APP), far:(1 - hit)*all, gets:c.rps*(1 - hit)}; };
/* how long a phone waits for one photo: the way, then the bytes (a far server is also slower to open up) */
const time = (c, hit)=>{ const w = c.cdn && hit ? NEAR : FAR; return 2*w + SIZES[c.size]*8/LINE*1000; };
const thin = c=> Math.max(1, Math.round(c.rps/400));
function run(c, n, seed, keep = true){
  const L = load(c), z = keep ? thin(c) : 1, b = SIZES[c.size]; let net;
  return kPlay({n, rate:c.rps/z, seed, keep, look:20,
    setup(s){ net = s.st('app', 8); const go = ()=>{ if(!s.on()) return; const big = c.own; s.side(function*(){
        if(c.dbdown){ yield ['go', 'a', 'app', 70, 'up']; yield c.wait ? ['go', 'app', 'q', 20, 'up'] : ['back', 'a', 'app', 70, 'fail']; return; }
        yield ['go', 'a', 'app', 70, 'up']; if(!big){ yield ['back', 'a', 'app', 70, 'ask']; for(let i = 0; i < 4; i++) s.side(function*(){ yield i*60; yield ['go', 'a', 'blob', 200, 'up']; }); yield 440; yield ['go', 'blob', 'mk', 30, 'up']; if(c.size!=='full') yield ['back', 'blob', 'mk', 30, 'cdc']; } else if(c.where==='blob') yield ['go', 'app', 'blob', 40, 'up']; yield ['go', 'app', 'db', 10, 'up']; }); s.at(s.t + 250 + s.exp(350), go); }; go(); },
    *make(r, s){
      const hit = s.R() < L.hit, bytes = b*8/LINE*1000;
      if(c.cdn){ yield ['go', 'u', 'cdn', NEAR, 'req']; if(!hit){ yield ['go', 'cdn', c.own ? 'app' : 'blob', FAR/2, 'ask']; yield ['back', 'cdn', c.own ? 'app' : 'blob', FAR/2 + 20, 'cdc']; } yield ['back', 'u', 'cdn', NEAR + bytes, 'cdc']; return; }
      if(c.own){ yield ['go', 'u', 'app', FAR, 'req']; yield ['in', net, s.exp(8*b/(c.n*CARD)*1000)*(keep ? z : 1), 'u', 'req']; if(c.where==='blob'){ yield ['go', 'app', 'blob', 4, 'ask']; yield ['back', 'app', 'blob', 4, 'cdc']; } yield ['back', 'u', 'app', FAR + bytes, 'cdc']; return; }
      yield ['go', 'u', 'blob', FAR, 'req']; yield 15; yield ['back', 'u', 'blob', FAR + bytes, 'cdc'];
    }});
}
const solve = kKeep(c=>{
  const L = load(c), busy = Math.max(L.net, L.app), store = YEAR/1e9*(c.cold ? .1*HOT + .9*COLD : HOT), o = Object.assign(L, {busy, store, fail:c.dbdown && !c.wait ? 1 : 0});
  if(busy >= 1) return Object.assign(o, {stuck:true, come:L.mine/SIZES[c.size], out:c.n*CARD/SIZES[c.size], bad:0});
  return Object.assign(kStats(run(c, 16000, 7, false), c.rps), o);
});
const gb = v=> v*8 >= 1e12 ? (v*8/1e12).toFixed(1) + ' Tbit/s' : v*8 >= 1e9 ? (v*8/1e9).toFixed(v*8 < 1e10 ? 1 : 0) + ' Gbit/s' : Math.round(v*8/1e6) + ' Mbit/s', kb = v=> v >= 1e6 ? v/1e6 + ' MB' : v/1e3 + ' KB', usd = v=> v >= 1e6 ? '$' + (v/1e6).toFixed(1) + ' million' : '$' + kN(v);
function scene(c, tight){
  const N = [kPart('u', 'client', 'Viewers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), blob = c.where==='blob';
  N.push(kPart('app', 'app', c.own ? `Servers ×${c.n}` : `App ×${c.n}`, ...(c.own ? kAt(4.2, 0) : kAt(3.8, 2.4)), Object.assign({n:Math.min(5, c.n), low:c.own ? 0 : 1, small:c.own ? 0 : 1}, c.own ? kLoad(M.busy) : {tag:''})));
  N.push(kPart('a', 'client', 'A poster', ...kAt(.6, 2.5), {small:1, low:1, tag:M.fail && !tight ? 'Cannot post' : '', state:M.fail ? 'over' : ''})); E.push(['a', 'app']);
  if(c.cdn){ N.push(kPart('cdn', 'cdn', 'CDN, close by', ...kAt(3, -1.4), {tag:kPct(M.hit) + ' found', state:'ok'})); E.push(['u', 'cdn'], ['cdn', c.own ? 'app' : 'blob']); } else E.push(['u', c.own ? 'app' : 'blob']);
  if(blob){ N.push(kPart('blob', 'blob', 'Photo storage', ...(c.own ? kAt(7.6, -.6) : kAt(6.6, 0)), {tag:''})); if(c.own) E.push(['app', 'blob']); else E.push(['a', 'blob']); }
  if(!c.own && c.size!=='full'){ N.push(kPart('mk', 'worker', tight ? 'Sizes' : 'Makes sizes', ...kAt(9.4, -.8), {small:1, tag:''})); E.push(['blob', 'mk']); } else if(!c.own){ N.push(kPart('mk', 'worker', 'Checks', ...kAt(9.4, -.8), {small:1, tag:''})); E.push(['blob', 'mk']); }
  N.push(kPart('db', 'sql', 'Who posted what', ...(c.own ? kAt(6.8, 2.3) : kAt(6.8, 2.6)), Object.assign({small:1, low:1, tag:''}, c.dbdown ? {state:'dead', tag:'Down', down:1} : {}))); E.push(['app', 'db']);
  if(c.dbdown && c.wait){ N.push(kPart('q', 'queue', 'Put aside', ...kAt(2, 4.2), {small:1, low:1, tag:''})); E.push(['app', 'q']); }
  return {nodes:N, edges:E};
}
const PANELS = {
  one:(c, M)=> ['One photo on the way', kRow('It weighs', kb(M.bytes)) + kRow('The phone’s line', '20 Mbit/s') + kRow('So the bytes take', kMs(M.bytes*8/LINE*1000), M.bytes > 1e6 ? 'bad' : 'good') + kRow('There and back', kMs(2*(c.cdn ? NEAR : FAR))) + kRow('Seen after', kMs(time(c, true)), time(c, true) > 1000 ? 'bad' : 'good')],
  grow:(c, M)=> ['The lines of the servers', kRow('Photos seen', kN(c.rps) + '/s') + kRow('Each weighs', kb(M.bytes)) + kRow('To carry', gb(M.mine), 'bad') + kRow(`${c.n} servers can carry`, gb(c.n*CARD)) + kRow('Missing', gb(M.mine - c.n*CARD), 'bad')],
  way:(c, M)=> ['What passes our servers', kBars([['Through us', c.rps*M.bytes, gb(c.rps*M.bytes + c.rps*UP*FULL), 'bad', !!c.own], ['Straight', c.rps*M.bytes*.001, 'only words', 'good', !c.own]]) + kRow('We give', 'a signed link') + kRow('Good for', '1 photo, 10 min') + kRow('Servers busy', kPct(M.busy), 'good')],
  size:(c, M)=> ['The same photo, three sizes', kBars([['As taken', FULL, 'full'], ['For a screen', 200e3, 'screen'], ['In a grid', 20e3, '']].map(([t, b, k])=> [t, b, kb(b) + ', ' + kMs(b*8/LINE*1000), b > 1e6 ? 'bad' : 'good', c.size===k])) + kRow('Sent in all', gb(M.all), c.size==='full' ? 'bad' : 'good') + kRow('Extra to store', '7%')],
  near:(c, M)=> ['Where a photo comes from', kBars([['Close by', M.hit, kPct(M.hit), 'good'], ['From storage', 1 - M.hit, kPct(1 - M.hit)]]) + kRow('From close by', kMs(2*NEAR + M.bytes*8/LINE*1000), 'good') + kRow('From storage', kMs(c.cdn ? 2*NEAR + FAR + 20 + M.bytes*8/LINE*1000 : time(c, false))) + kRow('Storage asked', kN(M.gets) + '/s') + kRow('It changes', 'never', 'good')],
  keep:c=> ['How many photos to keep close', kBars([.01, .1, .3].map(k=> [kPct(k) + ' of them', cover({k}), kPct(cover({k})) + ' found', '', k===c.keep])) + kRow('Asked from storage', kN(c.rps*(1 - cover({k:c.keep}))) + '/s')],
  down:(c, M)=> ['The table is down', kRow('Photos seen', 'as before', 'good') + kRow('Come from', 'CDN and storage') + kRow('New photos', c.wait ? 'put aside' : 'refused', c.wait ? 'good' : 'bad') + kRow('Shown', c.wait ? 'when it is back' : 'never', c.wait ? 'warm' : 'bad') + kRow('Lost', c.wait ? 'nothing' : 'every new post', c.wait ? 'good' : 'bad')],
  shelf:(c, M)=> ['A year of photos: 100 PB', kBars([['All at hand', YEAR/1e9*HOT, usd(YEAR/1e9*HOT), 'bad', !c.cold], ['Old ones apart', YEAR/1e9*(.1*HOT + .9*COLD), usd(YEAR/1e9*(.1*HOT + .9*COLD)), 'good', !!c.cold]]) + kRow('Price', 'a month, from the list') + kRow('Seen after a month', 'few photos') + kRow('Far shelf', 'at once, for a fee', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('Photos seen', kN(c.rps) + '/s', 'good') + kRow('Half seen after', kMs(M.p50), 'good') + kRow('From close by', kPct(M.hit)) + kRow('Through our servers', 'only words') + kRow('Storage a month', usd(M.store)) + kRow('May break', 'the table', 'good')],
};
SD_LIVE['photo-sharing'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:5, thin, legend:[['up', 'a new photo'], ['cdc', 'a photo, coming'], ['ask', 'asks for it']], warm:()=> 900,
  cards:(c, M)=> [{k:'p50', t:'Half see it after', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck || M.p50 > 1000 ? 'bad' : M.p50 < 300 ? 'good' : ''}, {k:'rps', t:'Photos seen', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'all', t:'Sent', v:M.all, fmt:gb, tone:''}, {k:'busy', t:'Our lines busy', v:M.busy, fmt:kPct, tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Photos seen', v=> kN(v) + '/s'], ['where', 'Photos are kept', v=> v==='disk' ? 'on the servers' : 'in object storage'], ['own', 'Photos go', v=> v ? 'through our servers' : 'straight'], ['size', 'A phone gets', v=> kb(SIZES[v])], ['cdn', 'Copies close by', v=> v ? 'yes' : 'no'], [c=> c.cdn ? c.keep : null, 'Kept close', kPct], ['dbdown', 'The table', v=> v ? 'down' : 'works'], ['wait', 'New posts then', v=> v ? 'are put aside' : 'are refused'], ['cold', 'Old photos', v=> v ? 'on the far shelf' : 'to hand']], [['Through our servers', M=> M.mine, gb, true], ['Sent in all', M=> M.all, gb, true], ['Half see it after', M=> M.stuck ? Infinity : M.p50, v=> v===Infinity ? 'no limit' : kMs(v), true], ['Storage asked', M=> M.gets, v=> kN(v) + '/s', true], ['Storage a month', M=> M.store, usd, true]]),
  operate:{
    start:{rps:20000, where:'blob', n:10}, rps:[100, 600000], rate:'Photos seen', counts:[{k:'n', t:'Servers', most:12}], panels:[['way', 'Through us'], ['size', 'Size'], ['near', 'Close by'], ['keep', 'How many'], ['shelf', 'Storage']],
    segs:[{k:'own', t:'Photos go', o:[[1, 'Through our servers'], [0, 'Straight to and from storage']]}, {k:'size', t:'A phone gets', o:[['full', 'The photo as taken'], ['screen', 'One made for its screen']]}, {k:'cdn', t:'Copies close by', o:[[0, 'No'], [1, 'Yes']]}, {k:'keep', t:'Kept close', when:S=> S.cdn, o:[[.01, '1%'], [.1, '10%'], [.3, '30%']]}, {k:'dbdown', t:'The table', o:[[0, 'Works'], [1, 'Is down']]}, {k:'wait', t:'New posts then', when:S=> S.dbdown, o:[[0, 'Are refused'], [1, 'Are put aside']]}, {k:'cold', t:'Old photos', o:[[0, 'To hand'], [1, 'Far shelf']]}],
    why(c, M){
      if(M.stuck) return `The servers must carry **${gb(M.mine)}** and their lines can carry **${gb(c.n*CARD)}**. They only pass bytes on. Let the phones fetch them from storage.`;
      if(M.fail) return 'People see photos as before, because those come from storage. But nobody can post: the table does not answer, and the new photo is refused.';
      return `A photo weighs **${kb(M.bytes)}**, which takes ${kMs(M.bytes*8/LINE*1000)} on a phone's line, and the way takes the rest. Half of the people see it after **${kMs(M.p50)}**. ${c.cdn ? `**${kPct(M.hit)}** come from close by.` : 'All of them come from far away.'}`;
    },
    goals:[
      {text:'Show **20,000** photos a second without overloading your servers.', test:(c, M)=> c.rps >= 19500 && !M.stuck && !c.own, win:'A server that only passes bytes on is a server you do not need.'},
      {text:'Let half of the people see a photo in **under 200 ms**.', test:(c, M)=> c.rps >= 19500 && !M.stuck && M.p50 < 200, win:'Fewer bytes and a shorter way. Both were needed.'},
      {text:'Break the table and **lose no new post**.', test:(c, M)=> c.dbdown && c.wait && !M.stuck && c.rps >= 19500, win:'The photo is safe in storage, and the note about it waits its turn.'}],
  },
};
}
