/* 14-transport.js: the live chapter "TCP, UDP, QUIC". Four harbour cameras send small packets over one line. Every request
   of the run is one packet; it is delivered when the rules of the line allow it. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kCurve, kDiff, kDots, kGate, kKeep, kMs, kN, kOpen, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 80, CAMS = 4, WIDTH = 400, BUF = 24, LATE = 100;
/* how: tcp (one numbered line for all), quic (a numbered line for each camera), udp (no numbers); loss; rps packets a
   second from all cameras; live: sound older than 100 ms is useless; pace: the sender listens and slows down */
const base = {rps:200, how:'tcp', loss:0, live:0, pace:0};
function run(c, n, seed, keep = true){
  let link, now = c.rps, cut = -1e9, L; const P = [];
  const q = kPlay({n, rate:()=> now, seed, keep, even:1, setup(s){ link = s.st('wire', 1); L = Array.from({length:c.how==='quic' ? CAMS : 1}, ()=> ({sent:0, next:0, here:new Map()}));
      if(c.pace){ now = WIDTH*.7; const up = ()=>{ if(!s.on()) return; now += 12; P.push([s.t, now]); s.at(s.t + RTT, up); }; up(); } },
    *make(r, s){
      const cam = r.i % CAMS, a = 'c' + cam, line = L[c.how==='quic' ? cam : 0], id = line.sent++; r.cam = cam;
      const less = ()=>{ if(c.pace && s.t - cut > RTT*2){ cut = s.t; now *= .6; P.push([s.t, now]); } };
      for(let t = 0; ; t++){
        yield ['go', a, 'wire', RTT/4, t ? 'up' : 'req']; const full = link.q.length >= BUF;
        if(!full) yield ['in', link, 1000/WIDTH, a];
        if(!full && s.R() >= c.loss) break; less();
        if(c.how==='udp'){ r.bad = 1; r.gone = 1; yield ['go', 'wire', 'port', RTT/8, 'fail']; return; }
        if(t > 25){ r.bad = 1; return; } yield RTT*3/4;   /* the numbers after it arrive, and the other side asks for it */
      }
      yield ['go', 'wire', 'port', RTT/4, 'req'];
      if(c.how!=='udp'){
        const t = s.t; if(id > line.next){ const G = kGate(s, 'port'); line.here.set(id, G); yield ['take', G, 'wire']; }
        r.held = s.t - t > 1 ? 1 : 0; line.next = id + 1; const G = line.here.get(id + 1); if(G){ line.here.delete(id + 1); kOpen(s, G); }
      }
      if(c.live && s.t - r.t0 > LATE){ r.bad = 1; r.late = 1; }
    }});
  q.pace = P; return q;
}
const solve = kKeep(c=>{ const q = run(c, 24000, 7, false), b = q.slice(q.length*.15 | 0), m = f=> b.reduce((a, r)=> a + (f(r) || 0), 0)/b.length, rate = b.length/(b[b.length - 1].t0 - b[0].t0)*1000;
  return Object.assign(kStats(b, rate), {held:m(r=> r.held), late:m(r=> r.late), gone:m(r=> r.gone), rate, busy:rate/WIDTH, pace:q.pace.filter(p=> p[0] > 4000 && p[0] < 14000)}); });
function scene(c, tight){
  const N = [], E = []; for(let i = 0; i < CAMS; i++) N.push(kPart('c' + i, 'client', `${tight ? '' : 'Camera '}${i + 1}`, (i - 1.5)*(tight ? 0 : .5), (i - 1.5)*2, {small:1})); if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('wire', 'gateway', 'The line', 4.2, 0, {tag:M.busy > 1.02 ? 'too much' : kPct(Math.min(1, M.busy)) + ' full', state:M.busy > 1.02 ? 'over' : M.busy > .9 ? 'warm' : 'ok'}));
  N.push(kPart('port', 'monitor', tight ? 'Harbour' : 'Harbour office', 7.6, 0, {tag:M.bad > .3 ? 'mostly noise' : M.bad > .005 ? kPct(M.bad) + ' useless' : '', state:M.bad > .3 ? 'over' : M.bad > .1 ? 'hot' : 'ok'})); for(let i = 0; i < CAMS; i++) E.push(['c' + i, 'wire']); E.push(['wire', 'port']); return {nodes:N, edges:E};
}
const NAME = {tcp:'TCP', quic:'QUIC', udp:'UDP'}, by = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  rules:(c, M)=> [NAME[c.how] + ' in four lines', kRow('Numbered', c.how==='udp' ? 'no' : c.how==='quic' ? 'per camera' : 'all together') + kRow('Lost ones', c.how==='udp' ? 'stay lost' : 'sent again') + kRow('In order', c.how==='udp' ? 'as they come' : 'always') + kRow('Slows down', c.pace ? 'when it must' : 'never', c.pace ? 'good' : '')],
  held:(c, M)=> ['Packets held up by another', kBars([['One line', 'tcp'], ['A line each', 'quic']].map(([t, how])=>{ const X = by(c, {how}); return [t, X.held, kPct(X.held), how==='tcp' ? 'bad' : 'good', how===c.how]; })) + kRow('Lost on the way', kPct(c.loss)) + kRow('A repeat takes', RTT + ' ms')],
  loss:(c, M)=> ['Held up, by how much is lost', kBars([.005, .01, .02, .05].map(l=>{ const X = by(c, {loss:l}); return [kPct(l) + ' lost', X.held, kPct(X.held), '', l===c.loss]; }))],
  live:(c, M)=> ['Sound for people who are talking', kBars([['TCP', 'tcp'], ['QUIC', 'quic'], ['UDP', 'udp']].map(([t, how])=>{ const X = by(c, {how, live:1}); return [t, X.bad, kPct(X.bad) + ' useless', how===c.how ? '' : '', how===c.how]; })) + kRow('Too late after', LATE + ' ms') + kRow('Slowest 1% arrive after', kMs(M.p99), M.p99 > LATE ? 'bad' : 'good')],
  pace:(c, M)=>{ if(!c.pace) return ['Nobody slows down', kRow('Sent', kN(M.rate) + '/s') + kRow('The line carries', WIDTH + '/s') + kRow('Thrown away', kPct(M.bad), M.bad > .01 ? 'bad' : 'good')]; return ['The sender feels its way', kCurve(M.pace, null, 'time', '10 s later') + kRow('Sent, on average', kN(M.rate) + '/s') + kRow('The line carries', WIDTH + '/s') + kRow('Thrown away', kPct(M.bad), M.bad > .03 ? 'bad' : 'good')]; },
  sum:(c, M)=> ['Which one, when?', kRow('Pages, files, orders', 'TCP or QUIC') + kRow('Many things at once', 'QUIC') + kRow('Voice, games', 'UDP') + kRow('Here: useless', kPct(M.bad), 'good') + kRow('Slowest 1% after', kMs(M.p99))],
};
SD_LIVE.transport = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:14, legend:[['up', 'sent again'], ['fail', 'lost']], warm:c=> c.pace ? 6000 : 700,
  cards:(c, M)=> [{k:'p50', t:'Half arrive after', v:M.p50, fmt:kMs, tone:''}, {k:'p99', t:'Slowest 1% over', v:M.p99, fmt:kMs, tone:M.p99 > LATE ? 'warm' : ''}, {k:'held', t:'Held up', v:M.held, fmt:kPct, tone:M.held > .15 ? 'bad' : M.held > .02 ? 'warm' : 'good'}, {k:'bad', t:c.live ? 'Useless or lost' : 'Lost for good', v:M.bad, fmt:kPct, tone:M.bad > .1 ? 'bad' : M.bad > .001 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['how', 'Rules', v=> NAME[v]], ['rps', 'Packets', v=> kN(v) + '/s'], ['loss', 'Lost on the way', kPct], ['live', 'Old sound is', v=> v ? 'useless' : 'fine'], ['pace', 'The sender', v=> v ? 'slows down' : 'does not listen']], [['Held up', M=> M.held, kPct, true], ['Slowest 1%', M=> M.p99, kMs, true], ['Useless or lost', M=> M.bad, kPct, true]]),
  operate:{
    start:{loss:.02}, rps:[40, 1200], rate:'Packets', counts:[], segs:[{k:'how', t:'Rules of the line', o:[['tcp', 'TCP'], ['quic', 'QUIC'], ['udp', 'UDP']]}, {k:'loss', t:'Lost on the way', o:[[0, 'None'], [.01, '1%'], [.02, '2%'], [.05, '5%']]}, {k:'live', t:'What is sent', o:[[0, 'Pictures'], [1, 'Live sound']]}, {k:'pace', t:'The sender', o:[[0, 'Does not listen'], [1, 'Slows down']]}],
    panels:[['held', 'Held up'], ['live', 'Live'], ['pace', 'Speed'], ['rules', 'Rules']],
    why(c, M){
      if(!c.pace && c.rps > WIDTH) return `${kN(c.rps)} packets a second enter a line that carries ${WIDTH}. The rest is thrown away.${c.how==='udp' ? ` **${kPct(M.bad)}** never arrive, and the senders do not notice.` : ' They are sent again, which makes it even fuller.'}`;
      if(c.pace) return `The sender speeds up until something is lost, then slows down, again and again. It finds about **${kN(M.rate)}** a second by itself, on a line that carries ${WIDTH}.`;
      if(c.how==='udp') return `${c.loss ? `**${kPct(M.bad)}** are lost and nobody asks for them.` : 'Nothing is lost today.'} Nothing ever waits for something else, so nearly all arrive after ${kMs(M.p50)}.${c.live ? ' For live sound that is the better deal.' : ' For a picture, a gap would not be fine.'}`;
      if(!c.loss) return 'Nothing is lost, so all three kinds of rules behave the same. Lose some packets to see the difference.';
      return `A lost packet comes ${RTT} ms late, and ${c.how==='tcp' ? 'every later packet, of all cameras, has to wait for it' : 'only the later ones of the same camera wait for it'}. **${kPct(M.held)}** are held up.${c.live ? ` For live sound, **${kPct(M.bad)}** come too late.` : ''}`;
    },
    goals:[
      {text:'Lose 2% and hold up **fewer than 10%** of the packets, without losing any for good.', test:(c, M)=> c.loss >= .02 && M.held < .1 && M.bad < .001 && c.how!=='udp', win:'A line for each camera: one loss stops one camera, not four.'},
      {text:'Send **live sound** with 2% lost, and make fewer than **3%** useless.', test:(c, M)=> c.live===1 && c.loss >= .02 && M.bad < .03, win:'For live sound a gap is better than a pause.'},
      {text:'Offer the line **more than it carries**: over 40% thrown away.', test:(c, M)=> !c.pace && c.rps > WIDTH && M.bad > .4 && c.how==='udp', win:'UDP itself never slows down. A polite program has to do that.'},
      {text:'Send pictures over TCP or QUIC on a line that loses **nothing**, and let the sender find its own speed: over **300** a second and under **5%** lost.', test:(c, M)=> c.pace===1 && M.rate > 300 && M.bad < .05 && c.how!=='udp', win:'A little loss is the signal. TCP and QUIC do this for you.'}],
  },
};
}
