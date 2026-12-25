/* 14-object-storage.js: the live chapter "Object storage". People upload and look at photos, later videos. A slow phone holds a
   place in the app server for as long as its upload takes, until the files go straight to the storage. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kBusyCard, kDiff, kDots, kFail, kFailCard, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 32, SPEED = 4, VIEW = 100, SIGN = 5, PIECE = 4, BREAK = .03;
/* how: disk (each server keeps files itself), app (through the server into the storage), direct (straight there with a signed link);
   n servers; mb: size of a file; brk: the connection of a phone breaks now and then; pieces: a big file goes up in pieces */
const base = {rps:40, how:'disk', n:1, mb:4, brk:0, pieces:0};
const up = c=> c.mb/SPEED*1000, holds = c=> c.how==='direct' ? SIGN : .5*up(c) + .5*VIEW;
/* one upload on a phone: how long, and how many MB were sent for nothing. Without pieces it starts again from the beginning. */
function send(c, R){
  const one = c.pieces ? PIECE : c.mb, n = c.mb/one, need = one/SPEED*1000; let t = 0, waste = 0; if(!c.brk) return {t:up(c), waste:0, tries:1}; let tries = 0;
  for(let i = 0; i < n; i++) for(let k = 0;; k++){ tries++; const b = -Math.log(1 - R())/BREAK*1000; if(b >= need || k > 40){ t += need; break; } t += b; waste += b/1000*SPEED; } return {t, waste, tries};
}
function run(c, n, seed, keep = true){
  let A = []; return kPlay({n, rate:c.rps, seed, keep, look:c.mb > 20 ? 200 : 25, setup(s){ A = Array.from({length:c.n}, (_, i)=> s.st('s' + i, W)); },
    *make(r, s){
      const i = r.i % c.n, S = A[i], sv = 's' + i, read = s.R() < .5; r.read = read ? 1 : 0;
      if(c.how==='direct'){ yield ['go', 'u', sv, RTT/2]; yield ['in', S, SIGN, 'u']; yield ['back', 'u', sv, RTT/2]; if(read){ yield ['go', 'u', 'store', RTT/2]; yield VIEW/2; yield ['back', 'u', 'store', RTT/2 + VIEW/2, 'res']; } else { const x = send(c, s.R); r.waste = x.waste; yield ['go', 'u', 'store', x.t, x.waste ? 'fail' : 'up']; } return; }
      yield ['go', 'u', sv, RTT/2]; yield ['take', S, 'u'];
      if(read){ yield VIEW/2; if(c.how==='disk' && s.R() >= 1/c.n){ r.bad = 1; s.free(S); yield ['back', 'u', sv, RTT/2, 'fail']; return; } if(c.how==='app') yield ['go', sv, 'store', 5, 'ask']; yield VIEW/2; s.free(S); yield ['back', 'u', sv, RTT/2]; }
      else { const x = send(c, s.R); r.waste = x.waste; yield ['go', 'u', sv, x.t, x.waste ? 'fail' : 'up']; if(c.how==='app') yield ['go', sv, 'store', 5, 'up']; s.free(S); yield ['back', 'u', sv, RTT/2]; }
    }});
}
const solve = kKeep(c=>{
  const hold = c.brk && c.how!=='direct' ? NaN : holds(c), busy = c.rps*hold/1000/W/c.n, o = {busy, hold, cap:c.rps/busy, bad:0}; if(busy >= 1) return Object.assign(o, {stuck:true, out:o.cap, waste:0, upms:NaN});
  const q = run(c, 9000, 7, false), U = q.filter(r=> !r.read && isFinite(r.t3)), T = U.map(r=> r.t3 - r.t0).sort((a, b)=> a - b); return Object.assign(kStats(q, c.rps), o, {bad:q.filter(r=> r.bad).length/q.length, waste:U.reduce((s, r)=> s + (r.waste || 0), 0)/U.length/c.mb, upms:T[T.length >> 1], up99:T[Math.floor(T.length*.99)]});
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Phones' : 'People', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), two = c.n > 1;
  for(let i = 0; i < c.n; i++){ N.push(kPart('s' + i, 'app', tight ? 'App ' + (i + 1) : two ? 'App server ' + (i + 1) : 'App server', two ? 4 + i*.9 : 4.4, two ? (i - (c.n - 1)/2)*3.4 - .8 : 0, Object.assign(two ? {small:1} : {}, kLoad(M.busy)))); E.push(['u', 's' + i]); }
  if(c.how!=='disk'){ N.push(kPart('store', 'blob', tight ? 'Storage' : 'Object storage', ...(c.how==='direct' ? kAt(6.4, 1.4) : [8.2, .4]), {low:c.how==='direct' ? 1 : 0, tag:tight ? '' : c.how==='direct' ? 'Files come straight' : ''})); if(c.how==='app') for(let i = 0; i < c.n; i++) E.push(['s' + i, 'store']); else E.push(['u', 'store']); } return {nodes:N, edges:E};
}
/* chance to lose a file in a year: a disk dies with 2% a year, and it takes 6 hours to fill a new one */
const LAM = .02, HEAL = 6/8760, LOSS = [['1 copy', LAM, 1], ['3 copies', 6*LAM**3*HEAL**2, 3], ['6 pieces + 3', 9*8*7*6*LAM**4*HEAL**3, 1.5]];
const one = p=>{ const v = 1/p; return v >= 1e12 ? '1 in ' + Math.round(v/1e12).toLocaleString('en') + ' trillion' : v >= 1e9 ? '1 in ' + Math.round(v/1e9) + ' billion' : '1 in ' + kN(v); };
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  hold:(c, M)=> ['A place in the app server', kRow('One upload holds it', kMs(c.how==='direct' ? SIGN : up(c)), c.how==='direct' ? 'good' : '') + kRow('Places', `${c.n} × ${W}`) + kRow('In use', kN(Math.min(1, M.busy)*W*c.n), M.stuck ? 'bad' : 'good') + kRow('It can take', kN(M.cap) + '/s', M.stuck ? 'bad' : 'good')],
  find:(c, M)=> ['Where is the photo?', kRow('It was saved', c.how==='disk' ? 'on one server' : 'in the storage') + kRow('You ask', c.n > 1 ? 'any of the ' + c.n : 'the only one') + kRow('It is there', c.how==='disk' ? '1 time in ' + c.n : 'always', c.how==='disk' && c.n > 1 ? 'bad' : 'good') + kRow('Requests that fail', kPct(M.bad), M.bad ? 'bad' : 'good') + (c.how==='disk' ? kRow('If it breaks', 'photos are gone', 'bad') : kRow('Its address', '/photos/8f3a.jpg'))],
  link:()=> ['A signed link', kRow('The phone asks', 'may I upload?') + kRow('The app checks', 'who you are') + kRow('It signs', 'this file, 10 minutes') + kRow('The phone sends to', 'the storage', 'good') + kRow('Work for the app', kMs(SIGN), 'good')],
  retry:(c)=> [`${c.mb} MB from a phone`, kBars([[0, 'In one go'], [1, 'In pieces']].map(([p, t])=>{ const X = like(c, {how:'direct', pieces:p, brk:1}); return [t, X.waste, kPct(X.waste) + ' extra', X.waste > .1 ? 'bad' : 'good', p===c.pieces]; })) + [0, 1].map(p=> kRow(p ? 'Pieces, slowest 1%' : 'One go, slowest 1%', kMs(like(c, {how:'direct', pieces:p, brk:1}).up99), p ? 'good' : 'bad')).join('') + kRow('Without a break', kMs(up(c)))],
  safe:()=> ['Will the photo still be there?', kRow('Kept as', 'lost in a year') + LOSS.map(([t, p, x])=> kRow(t, one(p), p > .001 ? 'bad' : 'good')).join('') + kRow('Space they take', '1×, 3×, 1.5×') + kRow('Disks that die', '2% a year')],
  fit:()=> ['What it is not made for', kRow('Change a bit', 'write it all again', 'bad') + kRow('First byte', '50 ms, a disk 1 ms', 'bad') + kRow('Folders', 'only long names') + kRow('Search', 'keep a table for that') + kRow('Size', 'nearly no limit', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Files', 'in the storage') + kRow('Who and when', 'in the database') + kRow('App servers busy', kPct(M.busy), 'good') + kRow('Sent for nothing', kPct(M.waste), 'good') + kRow('Could take', kN(M.cap) + '/s', 'good')],
};
SD_LIVE['object-storage'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'a file goes up'], ['ask', 'fetches a file'], ['fail', 'not found, or sent again']], slow:c=> c.mb > 20 ? .2 : 2,
  cards:(c, M)=> [{k:'up', t:'Half uploaded in', v:M.stuck ? NaN : M.upms, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, kBusyCard(M.busy, 'App servers busy'), kFailCard(M.bad), {k:'waste', t:'Sent for nothing', v:M.waste, fmt:kPct, tone:M.waste > .1 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['n', 'App servers'], ['how', 'Files go', v=> ({disk:'on the app server', app:'through it, to the storage', direct:'straight to the storage'})[v]], ['mb', 'A file', v=> v + ' MB'], ['brk', 'Connections', v=> v ? 'break sometimes' : 'hold'], ['pieces', 'Sent', v=> v ? 'in pieces' : 'in one go']], [['App servers busy', M=> M.busy, kPct, true], ['Sent for nothing', M=> M.waste, kPct, true], kFail]),
  operate:{
    start:{rps:120, how:'app', n:2}, rps:[10, 2000], rate:'Requests', counts:[{k:'n', t:'App servers', unit:'server', most:4}], panels:[['hold', 'Places'], ['retry', 'Broken lines'], ['safe', 'Keeping it']],
    segs:[{k:'how', t:'Files go', o:[['disk', 'On the server'], ['app', 'Through it'], ['direct', 'Straight there']]}, {k:'mb', t:'A file', o:[[4, 'Photo, 4 MB'], [60, 'Video, 60 MB']]}, {k:'brk', t:'Connections', when:S=> S.how==='direct', o:[[0, 'Hold'], [1, 'Break sometimes']]}, {k:'pieces', t:'Sent', when:S=> S.how==='direct', o:[[0, 'In one go'], [1, 'In pieces']]}],
    fix(c){ if(c.how!=='direct'){ c.brk = 0; c.pieces = 0; } return c; },
    why(c, M){
      if(M.stuck) return `One upload holds a place in an app server for **${kMs(up(c))}**, and all the server does is wait for the phone. ${c.n*W} places are not enough.`;
      if(M.bad > .001) return `Each server knows only its own files. With ${c.n} servers you ask the right one **1 time in ${c.n}**.`;
      if(M.waste > .1) return `A break sends the phone back to the beginning. It sends **${kPct(M.waste)}** more than the file is big, and the unlucky ones need ${kMs(M.up99)}.`;
      return c.how==='direct' ? `The app server only checks and signs, ${kMs(SIGN)} for each request, so it is **${kPct(M.busy)}** busy. The storage takes the files.` : `The app servers are **${kPct(M.busy)}** busy, nearly all of it with waiting for uploads.`;
    },
    goals:[
      {text:'Upload **500** a second with one or two app servers.', test:(c, M)=> c.rps >= 500 && c.n <= 2 && !M.stuck && M.bad < .001, win:'The app says yes, and the storage does the carrying.'},
      {text:'Send **videos** over bad lines, and see more than 20% sent for nothing.', test:(c, M)=> c.mb===60 && c.brk===1 && M.waste > .2, win:'The bigger the file, the surer the break.'},
      {text:'Bring that **below 5%**.', test:(c, M)=> c.mb===60 && c.brk===1 && M.waste < .05, win:'Only the broken piece goes again.'}],
  },
};
}
