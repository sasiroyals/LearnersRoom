/* 14-networking.js: the live chapter "Networks". A picture is cut into twelve packets. Each finds its own way through the
   routers, some get lost, and the other side puts them back in order. Every packet on the board is one of the run. */
import { SD_LIVE } from './13s-story.js';
import { kDiff, kDots, kKeep, kMs, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const PACK = 1500, A = 18, B = 27, LEG = 6, WEB = 8;
/* cut: packets per picture; two: a second way is open; num: packets carry numbers; loss; again: the missing ones are sent
   once more; dead: the router on the short way is broken; round: the first router knows and goes round it; wide: megabits */
const base = {rps:60, cut:1, two:0, num:0, loss:0, again:0, dead:0, round:0, wide:10};
const each = c=> PACK*8/(c.wide*1000);
function run(c, n, seed, keep = true){
  return kPlay({n:Math.min(n, keep ? 500 : n), rate:c.rps, seed, keep, even:1,
    *make(r, s){
      const got = new Array(c.cut).fill(0), order = []; r.sent = 0; r.lost = 0;
      function* pack(k){
        yield k*each(c);
        for(let t = 0; t < (c.again ? 12 : 1); t++){
          r.sent++; yield ['go', 'u', 'in', LEG/2, 'req'];
          const short = c.round ? 0 : c.two ? s.R() < .5 : 1, way = short ? 'ra' : 'rb', ms = short ? A : B, gone = short && c.dead || s.R() < c.loss;
          yield ['go', 'in', way, ms/2, gone ? 'fail' : 'req']; if(!gone){ yield ['go', way, 'web', ms/2, 'req']; got[k] = 1; order.push(k); return; }
          r.lost++; if(!c.again) return; yield ms/2 + (short ? A : B) + LEG;   /* the other side says which one is missing */
        }
      }
      yield ['all', got.map((_, k)=> pack(k))];
      r.mixed = order.some((k, i)=> i && k < order[i - 1]) ? 1 : 0; r.gap = got.some(v=> !v) ? 1 : 0; if(r.gap || r.mixed && !c.num) r.bad = 1; r.arrive = s.t - r.t0;
    }});
}
const solve = kKeep(c=>{ const q = run(c, 6000, 7, false), m = f=> q.reduce((a, r)=> a + f(r), 0)/q.length, sent = m(r=> r.sent);
  return Object.assign(kStats(q, c.rps), {sent, lost:m(r=> r.lost)/sent, mixed:m(r=> r.mixed), gap:m(r=> r.gap), arrive:m(r=> r.arrive), way:LEG/2 + (c.round ? B : A), push:c.cut*each(c)}); });
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Phone' : 'Traveller’s phone', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), alt = c.two || c.round;
  N.push(kPart('in', 'gateway', tight ? 'Router' : 'First router', 2.5, 0)); N.push(kPart('ra', 'gateway', tight ? 'Short' : 'Short way', 5, alt ? -1.7 : 0, c.dead ? {state:'dead', tag:'Down'} : {})); E.push(['u', 'in'], ['in', 'ra'], ['ra', 'web']);
  if(alt){ N.push(kPart('rb', 'gateway', tight ? 'Long' : 'Long way', 5, 1.7)); E.push(['in', 'rb'], ['rb', 'web']); }
  N.push(kPart('web', 'app', tight ? 'Album' : 'Photo album', WEB, 0, {tag:M.bad > .005 ? kPct(M.bad) + ' unreadable' : 'port 443', state:M.bad > .4 ? 'over' : M.bad > .005 ? 'hot' : 'ok'})); return {nodes:N, edges:E};
}
const PANELS = {
  letter:(c, M)=> ['What is written on a packet', kRow('To', '203.0.113.7') + kRow('Which program', 'port 443') + kRow('From', '198.51.100.4') + kRow('Number', c.num ? '1 to ' + c.cut : 'none', c.num ? 'good' : c.cut > 1 && c.two ? 'bad' : '') + kRow('Room for', PACK.toLocaleString('en') + ' bytes')],
  order:(c, M)=> ['Do they arrive in order?', kRow('Short way', A + LEG/2 + ' ms') + kRow('Long way', c.two || c.round ? B + LEG/2 + ' ms' : 'closed') + kRow('Pictures mixed up', kPct(M.mixed), M.mixed && !c.num ? 'bad' : '') + kRow('Unreadable', kPct(M.bad), M.bad > .005 ? 'bad' : 'good')],
  loss:(c, M)=> ['Lost on the way', kRow('Each packet is lost', kPct(M.lost), M.lost ? 'bad' : '') + kRow('Packets in a picture', c.cut) + kRow('Pictures with a gap', kPct(M.gap), M.gap ? 'bad' : 'good') + kRow('Packets sent for each', M.sent.toFixed(1))],
  size:(c, M)=>{ const f = (mb, w)=> M.way + mb*8000/w; return ['Far away, or a thin cable?', [['Picture, 18 kB', .018], ['Film, 60 MB', 60]].map(([t, mb])=> `<p class="st-sum">${t}</p>` + kRow('10 megabits', kMs(f(mb, 10))) + kRow('100 megabits', kMs(f(mb, 100)), f(mb, 100) < f(mb, 10)*.5 ? 'good' : '')).join('')]; },
  sum:(c, M)=> ['The whole way', kRow('Packets in a picture', c.cut) + kRow('Arrives complete', kPct(1 - M.bad), 'good') + kRow('Complete after', kMs(M.arrive)) + kRow('Sent twice or more', kPct(M.lost))],
};
SD_LIVE.networking = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:12, legend:[['fail', 'lost']], warm:()=> 500,
  cards:(c, M)=> [{k:'arr', t:'Picture is there after', v:M.arrive, fmt:kMs, tone:''}, {k:'bad', t:'Unreadable pictures', v:M.bad, fmt:kPct, tone:M.bad > .005 ? 'bad' : 'good'}, {k:'lost', t:'Packets lost', v:M.lost, fmt:kPct, tone:M.lost > .005 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['cut', 'Packets', String], ['two', 'Ways through', v=> v ? 'two' : 'one'], ['num', 'Packets are', v=> v ? 'numbered' : 'not numbered'], ['loss', 'Lost on the way', kPct], ['again', 'A missing one is', v=> v ? 'sent again' : 'gone'], ['dead', 'Router on the short way', v=> v ? 'down' : 'works'], ['round', 'First router', v=> v ? 'goes round it' : 'does not know']], [['Unreadable pictures', M=> M.bad, kPct, true], ['Picture is there after', M=> M.arrive, kMs, true]]),
  operate:{
    start:{rps:40, cut:12, two:1, loss:.05}, counts:[], segs:[{k:'cut', t:'Size of the picture', o:[[1, '1 packet'], [12, '12 packets'], [48, '48 packets']]}, {k:'two', t:'Ways through', o:[[0, 'One'], [1, 'Two']]}, {k:'num', t:'Packets are', o:[[0, 'Not numbered'], [1, 'Numbered']]}, {k:'loss', t:'Lost on the way', o:[[0, 'None'], [.01, '1%'], [.05, '5%'], [.2, '20%']]}, {k:'again', t:'A missing packet', o:[[0, 'Is gone'], [1, 'Is sent again']]}, {k:'wide', t:'The cable', o:[[2, '2 megabits'], [10, '10'], [100, '100']]}, {k:'dead', t:'Router on the short way', o:[[0, 'Works'], [1, 'Is down']]}, {k:'round', t:'First router', when:S=> S.dead, o:[[0, 'Does not know'], [1, 'Goes round it']]}],
    panels:[['loss', 'Lost'], ['order', 'Order'], ['letter', 'A packet'], ['size', 'Cable']],
    why(c, M){
      if(c.dead && !c.round) return `The first router still sends ${c.two ? 'half of the' : 'all'} packets to a router that is down. ${c.again ? 'They are sent again and again, and the picture takes **' + kMs(M.arrive) + '**.' : '**' + kPct(M.bad) + '** of pictures have a gap.'}`;
      if(M.gap > .001) return `One packet in ${Math.round(1/M.lost)} is lost, and a picture needs all ${c.cut}. So **${kPct(M.gap)}** of pictures have a gap. Small losses add up over many packets.`;
      if(M.bad > .001) return `Nothing is lost, but the two ways are not equally long. In **${kPct(M.mixed)}** of pictures a later packet overtakes an earlier one, and without numbers nobody can tell.`;
      return `Every picture arrives complete, after **${kMs(M.arrive)}** on average. ${c.loss ? `${kPct(M.lost)} of packets had to be sent again, and only those.` : ''} Pushing it into the cable takes ${kMs(M.push)}, the way itself ${kMs(M.way)}.`;
    },
    goals:[
      {text:'Lose only **1%** of packets and still spoil more than a **third** of the pictures.', test:(c, M)=> c.loss===.01 && M.gap > .33, win:'A picture needs every packet. Many small chances make a large one.'},
      {text:'Make **every** picture readable, with 5% loss or more and both ways open.', test:(c, M)=> c.loss >= .05 && c.two===1 && M.bad < .001, win:'Numbers put them in order. Sending again fills the gaps.'},
      {text:'Break the **short way** and keep the picture under **60 ms**.', test:(c, M)=> c.dead===1 && c.cut >= 12 && M.bad < .001 && M.arrive < 60, win:'The network found another way. Your program did not have to.'}],
  },
};
}
