/* 15q-labs-hand.js: the lab for "Handshakes and connection management". A shopper far from the servers opens checkout;
   the learner picks the protocol, reuse, where TLS ends, pooling and 0-RTT, and sees the round trips before the first
   byte, the handshake load on the servers and whether a replayed first flight charges a card twice.
   Every number comes from `model`, with its assumptions in `note`: a teaching model with typical figures, not a benchmark. */
import { esc } from './00-core.js';
import { LABS, labMs, labSeg } from './15-labs.js';
import { labBars, labSheet } from './15a-labs-web.js';
import { labNote } from './15f-labs-found.js';

/* fixed assumptions, also written out in the lab's note */
const HS_EDGE = 10, HS_WORK = 120, HS_RPS = 500, HS_VISITS = 100, HS_NEW = 0.4, HS_RTO = 1000;
const HS_FULL_CPU = 1.5, HS_RES_CPU = 0.2, HS_HOP_COLD = 5, HS_HOP_WARM = 0.5, HS_IDLE = 80;
const HS_NAME = {tls12: 'TCP + TLS 1.2', tls13: 'TCP + TLS 1.3', h3: 'QUIC (HTTP/3)'};

/* one visitor's first request: who is 'cold' (first visit), 'back' (returning, has a ticket if tickets are on) or
   'next' (POST /pay right after the page on the same visit) */
function hsVisit(S, who){
  const post = who==='next', reused = post && S.ka==='on';
  const resumed = !reused && who!=='cold' && S.tix==='on';
  const zeroOk = resumed && S.proto!=='tls12' && (S.zr==='all' || (S.zr==='get' && !post));
  const c = S.term==='edge' ? HS_EDGE : S.rtt;
  let tcp = 0, tls = 0, label;
  if(reused){ label = 'Kept-alive connection: no setup'; }
  else if(S.proto==='h3'){ tls = zeroOk ? 0 : 1; label = zeroOk ? 'QUIC resumed: request in the first packet (0-RTT)' : resumed ? 'QUIC resumed with a ticket' : 'QUIC + TLS 1.3 handshake'; }
  else {
    tcp = 1;
    if(S.proto==='tls12'){ tls = resumed ? 1 : 2; label = resumed ? 'TLS 1.2 resumed (1 round trip)' : 'TLS 1.2 handshake (2 round trips)'; }
    else { tls = zeroOk ? 0 : 1; label = zeroOk ? 'TLS 1.3 resumed: request rides along (0-RTT)' : resumed ? 'TLS 1.3 resumed with a ticket' : 'TLS 1.3 handshake'; }
  }
  const setup = tcp + tls;
  /* behind an edge: the request crosses the long link once; without an idle pooled connection the edge first opens one
     (TCP + TLS 1.3 = 2 round trips on the long link) */
  const need = Math.ceil(HS_RPS*(S.rtt + HS_WORK)/1000);
  const miss = S.term==='edge' ? Math.max(0, 1 - S.pool/need) : 0;
  const origin = S.term==='edge' ? S.rtt + miss*2*S.rtt : 0;
  const hops = S.hops*(S.pool > 0 ? HS_HOP_WARM : HS_HOP_COLD);
  /* a lost handshake packet waits for a retransmission timer (about 1 s before a round trip has been measured) */
  const lossMs = (2*setup + miss*4)*S.loss*HS_RTO;
  const ttfb = tcp*c + tls*c + lossMs + c + origin + hops + HS_WORK;
  return {setup, tcp, tls, label, c, miss, need, origin, hops, lossMs, ttfb, reused, resumed, zeroOk,
    rts: setup + 1 + (S.term==='edge' ? 1 + miss*2 : 0)};
}

Object.assign(LABS, {
/* ---------- Handshakes and connection management ---------- */
handshake: {
  intro: 'Shoppers in a far region open **checkout**. Choose the protocol, whether connections are kept alive and resumed, whether 0-RTT is allowed, where TLS ends and how many connections are pooled, then compare a **first visit**, a **returning visitor** and the **next request** (POST /pay). A replay test copies the shopper\'s first flight and sends it again.',
  note: `Model: TCP needs 1 round trip; TLS 1.2 adds 2 (1 when resumed), TLS 1.3 adds 1 (0 with 0-RTT early data); QUIC sets up transport and TLS 1.3 in 1 (0 with 0-RTT). The request and first byte take 1 more. 0-RTT needs a ticket (resumption on) and TLS 1.3 or QUIC. With TLS at the edge the phone is ${HS_EDGE} ms (round trip) from it, and the edge crosses the long link once per request; ${HS_RPS} requests a second need about requests × (round trip + ${HS_WORK} ms) ÷ 1,000 pooled connections, and a request that finds none idle opens one (2 long round trips). The app works ${HS_WORK} ms. Each internal mTLS hop costs ${HS_HOP_COLD} ms with a new handshake, ${HS_HOP_WARM} ms on a pooled connection. A lost handshake packet waits about 1 s for TCP's or QUIC's first retransmission timer. Server side: ${HS_VISITS} visits a second of 5 requests each, ${HS_NEW*100}% first visits; a full handshake costs about ${HS_FULL_CPU} ms of CPU, a resumed one ${HS_RES_CPU} ms; a kept-alive visit holds its connection about ${HS_IDLE} s (20 s of use and a 60 s idle timeout).`,
  init: ()=>({rtt:150, loss:0.01, proto:'tls12', ka:'off', tix:'off', zr:'off', term:'origin', pool:0, hops:4, who:'cold'}),
  controls: S=> labSeg('who','Whose request',[['cold','First visit'],['back','Returning visitor'],['next','Next request: POST /pay']],S.who)
    + labSeg('proto','Protocol',[['tls12','TCP + TLS 1.2'],['tls13','TCP + TLS 1.3'],['h3','QUIC (HTTP/3)']],S.proto)
    + labSeg('ka','Keep-alive',[['off','Off'],['on','On']],S.ka)
    + labSeg('tix','Session resumption (tickets)',[['off','Off'],['on','On']],S.tix)
    + labSeg('zr','0-RTT early data',[['off','Off'],['get','GET only'],['all','All requests']],S.zr)
    + labSeg('term','Where TLS ends',[['origin','At the origin'],['edge','At an edge near users']],S.term)
    + labSeg('pool','Pooled connections behind TLS',[[0,'None'],[20,'20'],[200,'200']],S.pool)
    + labSeg('hops','mTLS hops inside',[[0,'0'],[2,'2'],[4,'4']],S.hops)
    + labSeg('rtt','Round trip to the servers',[[10,'10 ms'],[50,'50 ms'],[150,'150 ms'],[300,'300 ms']],S.rtt)
    + labSeg('loss','Packets lost',[[0,'0%'],[0.01,'1%'],[0.03,'3%']],S.loss),
  model(S){
    const v = hsVisit(S, S.who), cold = hsVisit(S, 'cold'), back = hsVisit(S, 'back'), next = hsVisit(S, 'next');
    /* handshakes a second where TLS ends: one connection per visit with keep-alive, one per request without */
    const perVisit = S.ka==='on' ? 1 : 5, hs = HS_VISITS*perVisit;
    const full = S.tix==='on' ? HS_VISITS*HS_NEW : hs, res = hs - full;
    const cpu = (full*HS_FULL_CPU + res*HS_RES_CPU)/1000;              /* cores busy with handshakes at the TLS end */
    const originHs = S.term==='edge' ? HS_RPS*cold.miss : hs;           /* handshakes a second the origin must do */
    const originCpu = S.term==='edge' ? originHs*HS_FULL_CPU/1000 : cpu;
    const open = S.ka==='on' ? HS_VISITS*HS_IDLE : Math.round(HS_RPS*v.ttfb/1000);
    const zeroOn = S.zr!=='off' && S.tix==='on' && S.proto!=='tls12';
    const replay = S.zr==='all' && zeroOn;                              /* POST /pay may ride in early data */
    return {...v, cold: cold.ttfb, back: back.ttfb, next: next.ttfb, hs, full, cpu, originHs, originCpu, open, zeroOn, replay};
  },
  view(S, M){
    const rows = [];
    if(M.tcp) rows.push(['TCP handshake (SYN, SYN-ACK, ACK)', M.c, 'wf-net']);
    rows.push([M.label, M.tls*M.c, 'wf-net']);
    if(M.lossMs >= 1) rows.push(['Lost handshake packets (expected wait)', M.lossMs, 'wf-dev']);
    rows.push([S.term==='edge' ? 'Request to the edge and first byte back' : 'Request and first byte back', M.c, 'wf-net']);
    if(S.term==='edge'){
      if(M.miss > 0) rows.push([`Edge opens a new connection to the origin (${Math.round(M.miss*100)}% of requests)`, M.miss*2*S.rtt, 'wf-net']);
      rows.push(['Edge to origin and back, on a pooled connection', S.rtt, 'wf-net']);
    }
    if(S.hops) rows.push([`${S.hops} mTLS hops inside (${S.pool > 0 ? 'pooled' : 'new handshakes'})`, M.hops, 'wf-dc']);
    rows.push(['Checkout work in the app', HS_WORK, 'wf-mem']);
    let t = 0; const max = Math.max(M.ttfb, 300);
    const g = rows.map(([n, ms, c])=>{ const r = `<div class="lg-row${ms ? '' : ' skip'}"><span class="lg-name">${esc(n)}</span><span class="lg-track"><i class="${c}" style="left:${t/max*100}%;width:${Math.max(ms/max*100, ms ? 0.6 : 0)}%"></i><b style="left:${Math.min((t + ms)/max*100, 78)}%">${ms ? labMs(ms) : '0 ms'}</b></span></div>`; t += ms; return r; }).join('');
    const who = {cold: 'a first visit', back: 'a returning visitor', next: 'the next request (POST /pay)'}[S.who];
    /* the replay test: someone on the same Wi-Fi re-sends the shopper's first flight, which carries POST /pay */
    const rule = M.replay ? 'POST /pay rode in 0-RTT early data; the copy looks exactly like the original'
      : M.zeroOn ? 'early data only for GET; the copied POST /pay gets 425 Too Early' : 'no early data accepted; the copy fails the handshake';
    const test = labSheet([['A copied first flight with POST /pay, sent again', rule, M.replay ? 'charged twice' : 'charged once', M.replay ? 'lx-warn' : 'lx-key']], 'Replay test');
    return `<div class="lx-h">First byte for ${esc(who)}, ${esc(HS_NAME[S.proto])}</div><div class="lab-gantt">${g}</div>`
      + labBars([['Handshakes a second at the origin', M.originHs, 500, M.originHs > 100 ? 'bad' : 'good', Math.round(M.originHs).toLocaleString('en'), S.term==='edge' ? 'the edge does the rest' : 'every client handshake lands here'],
                 ['CPU on handshakes at the origin', M.originCpu, 1, M.originCpu > .3 ? 'bad' : 'good', (Math.round(M.originCpu*100)/100)+' cores', 'full ≈ 1.5 ms, resumed ≈ 0.2 ms'],
                 ['Open client connections', M.open, 10000, 'ref', M.open.toLocaleString('en'), S.ka==='on' ? 'kept alive: memory, not handshakes' : 'one per request in flight']], 'Load on the servers')
      + test + labNote(this.note);
  },
  nums: (S, M)=>[['First byte', labMs(M.ttfb), M.ttfb < 300 ? 'good' : M.ttfb > 500 ? 'bad' : ''],
    ['Set-up round trips', String(M.setup), M.setup ? '' : 'good'],
    ['First visit', labMs(M.cold), M.cold < 500 ? 'good' : 'bad'],
    ['Returning visitor', labMs(M.back), M.back < 300 ? 'good' : 'bad'],
    ['Replay test', M.replay ? 'charged twice' : 'charged once', M.replay ? 'bad' : 'good']],
  say(S, M){
    if(M.replay) return 'Fast, but **unsafe**: with 0-RTT on for every request, a copied first flight carrying POST /pay is charged again. Allow early data for **GET only**.';
    if(S.zr!=='off' && !M.zeroOn) return S.proto==='tls12' ? '0-RTT needs **TLS 1.3 or QUIC**; TLS 1.2 has no early data.' : '0-RTT needs a **session ticket** from an earlier visit: turn resumption on.';
    if(M.reused) return `The next request reuses the open connection: **no setup at all**, just ${labMs(M.c)} for the request${S.term==='edge' ? ' and the trip to the origin' : ''}.`;
    if(S.term==='edge' && M.miss > 0) return `TLS ends near users, but ${Math.round(M.miss*100)}% of requests find no idle pooled connection, so the edge shakes hands across the long link (${labMs(2*S.rtt)}). About **${M.need}** pooled connections are needed.`;
    if(S.proto==='tls12' && !M.resumed) return `TCP and TLS 1.2 spend **3 round trips** (${labMs(3*M.c)}) before the request leaves. TLS 1.3 saves one, QUIC two.`;
    return `${M.setup} set-up round trip${M.setup===1 ? '' : 's'} of ${labMs(M.c)}; the first byte arrives after ${labMs(M.ttfb)}.`;
  },
  goals: [
    {text:'Make the **next request** on the page pay **no setup at all**.', test:(S,M)=> S.who==='next' && M.reused, win:'Keep-alive: one handshake per visit, not one per request.'},
    {text:'At **150 ms** away, end TLS at the edge with **no new handshakes to the origin**.', test:(S,M)=> S.rtt===150 && S.term==='edge' && M.originHs===0, win:'The long link only carries requests on connections that are already open.'},
    {text:'At **150 ms** away, get a returning visitor under **300 ms** while the replay test charges **once**.', test:(S,M)=> S.rtt===150 && M.back < 300 && !M.replay, win:'0-RTT for GET only: the speed of early data without replayed payments.'},
  ],
},
});
