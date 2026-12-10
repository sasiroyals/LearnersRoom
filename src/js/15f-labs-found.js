/* 15f-labs-found.js: labs for the foundation concepts (servers, networks, protocols, capacity).
   Every number on screen comes from the small model written in each lab's `model`, with its assumptions in the lab's
   `note`. They are teaching models with stated, typical figures, never benchmarks. */
import { esc } from './00-core.js';
import { sdFmt } from './12-design.js';
import { LABS, labMs, labSeg } from './15-labs.js';
import { labBars, labBig, labBytes, labRange, labSheet, labTiles } from './15a-labs-web.js';
export const labNote = t=> `<p class="lx-note">${sdFmt(t)}</p>`;
export const labPct = v=> (v >= 10 || v === 0 ? Math.round(v) : Math.round(v*10)/10) + '%';
/* Erlang C: the chance a request has to wait in a queue served by c identical servers at offered load a = λ·S.
   Used by the capacity and connection pool labs (M/M/c queue). */
export function labErlangC(c, a){
  if(a >= c) return 1;
  let sum = 0, term = 1;
  for(let k = 0; k < c; k++){ if(k) term *= a/k; sum += term; }
  const top = term * a/c * c/(c - a);              /* a^c / c! × c/(c-a) */
  return top / (sum + top);
}
/* mean wait in queue (same unit as S) and the p95 of the total time, for an M/M/c queue */
export function labMMc(lambda, S, c){
  const a = lambda*S, rho = a/c;
  if(rho >= 1) return {rho, pw:1, wq:Infinity, w:Infinity, p95:Infinity, L:Infinity};
  const pw = labErlangC(c, a), mu = 1/S, wq = pw/(c*mu - lambda);
  /* P(wait > t) = pw · e^{-(cμ-λ)t}; total time = wait + service (exponential). p95 by bisection on the mix */
  const tail = t=>{ const r = c*mu - lambda; if(Math.abs(r - mu) < 1e-9) return Math.exp(-mu*t)*(1 + pw*mu*t);
    return (1 - pw)*Math.exp(-mu*t) + pw*(r*Math.exp(-mu*t) - mu*Math.exp(-r*t))/(r - mu); };
  let lo = 0, hi = S; while(tail(hi) > .05) hi *= 2;
  for(let i=0;i<60;i++){ const m = (lo+hi)/2; if(tail(m) > .05) lo = m; else hi = m; }
  return {rho, pw, wq, w:wq + S, p95:hi, L:lambda*(wq + S)};
}

Object.assign(LABS, {
/* ---------- Clients, servers and tiers ---------- */
tiers: {
  intro: 'A shop gets a mix of requests: static files and product pages. Choose how the servers are laid out and who sends the files, then raise the traffic. Each bar is one tier\'s CPU; the first to pass 100% is the bottleneck.',
  note: 'Model: CPU time per request (assumed, typical): a static file costs the web server 0.1 ms; sent through application code it costs 1.5 ms of app CPU. A product page costs 0.2 ms on the web server, 8 ms in the app and 2 ms in the database. A tier\'s capacity is its cores × 1,000 ms ÷ its average CPU per request. On one machine every tier shares the same 4 cores.',
  init: ()=>({layout:'one', files:'app', apps:1, rps:200, stat:60}),
  fmt: {rps: v=> v.toLocaleString('en')+' requests/s', stat: v=> v+'% static files'},
  controls: S=> labSeg('layout','Layout',[['one','Everything on one 4-core machine'],['split','Separate tiers']],S.layout)
    + labSeg('files','Who sends static files',[['app','The app code'],['web','The web server']],S.files)
    + (S.layout==='split' ? labSeg('apps','App servers (4 cores each)',[[1,'1'],[2,'2'],[4,'4'],[8,'8'],[16,'16']],S.apps) : '')
    + labRange('rps','Traffic', 100, 20000, 100, S.rps, (S.rps).toLocaleString('en')+' requests/s')
    + labRange('stat','Mix', 0, 90, 10, S.stat, S.stat+'% static files'),
  model(S){
    const st = S.stat/100, dy = 1 - st;
    const web = st*0.1 + dy*0.2, app = (S.files==='app' ? st*1.5 : 0) + dy*8, db = dy*2;     /* ms of CPU per average request */
    const T = S.layout==='one'
      ? [{k:'Web', ms:web}, {k:'App', ms:app}, {k:'Database', ms:db}].map(t=> Object.assign(t, {cores:4, shared:true}))
      : [{k:'Web', ms:web, cores:2}, {k:'App', ms:app, cores:4*S.apps}, {k:'Database', ms:db, cores:8}];
    let cap;
    if(S.layout==='one'){ const tot = web + app + db; cap = 4000/tot; T.forEach(t=>{ t.util = S.rps*tot/4000; t.part = t.ms/tot; t.cap = cap; }); }
    else { T.forEach(t=>{ t.cap = t.ms ? t.cores*1000/t.ms : Infinity; t.util = t.ms ? S.rps/t.cap : 0; }); cap = Math.min(...T.map(t=>t.cap)); }
    const worst = T.reduce((a,t)=> t.util > a.util ? t : a, T[0]);
    const served = Math.min(S.rps, cap), err = S.rps > cap ? 1 - cap/S.rps : 0;
    const cost = S.layout==='one' ? 140 : 60 + 70*S.apps + 380;
    return {T, cap, worst, served, err, cost};
  },
  view(S, M){
    const rows = M.T.map(t=>[t.k + (S.layout==='one' ? ' (shares the box)' : ` (${t.cores} cores)`), Math.min(t.util,1.2), 1.2, t.util>1?'bad':t.util>.8?'wf-dc':'good', labPct(t.util*100), `${t.ms.toFixed(2)} ms CPU per request`]);
    return labBars(rows, S.layout==='one' ? 'CPU of the one machine' : 'CPU of each tier') + labNote(this.note);
  },
  nums: (S, M)=>[['Most it can serve', labBig(M.cap)+' /s'], ['Bottleneck', M.worst.k + (S.layout==='one' ? ' (one box)' : '')], ['Requests failing', labPct(M.err*100), M.err>0?'bad':'good'], ['Servers per month', '$'+M.cost.toLocaleString('en')+' (estimate)']],
  say(S, M){
    if(M.err > 0) return `Traffic is above what the **${S.layout==='one' ? 'machine' : M.worst.k.toLowerCase()+' tier'}** can do (${labBig(M.cap)} a second), so **${labPct(M.err*100)}** of requests fail.`;
    if(S.files==='app' && S.stat >= 30) return `Every static file runs through application code at 1.5 ms of CPU each. Let the web server send them and watch the app's bar drop.`;
    return `The busiest tier is **${M.worst.k}** at ${labPct(M.worst.util*100)}. Scale that one first.`;
  },
  goals: [
    {text:'On **one machine**, push traffic until requests fail.', test:(S,M)=> S.layout==='one' && M.err>0, win:'Every role shares the same four cores, so they run out together.'},
    {text:'At **90%** static files, let the **web server** send them and more than double what one machine can serve.', test:(S,M)=> S.layout==='one' && S.files==='web' && S.stat===90 && M.cap > 3000, win:'Files no longer touch application code at all.'},
    {text:'With separate tiers, serve **4,000** requests a second with no errors and every tier under **80%**.', test:(S,M)=> S.layout==='split' && S.rps>=4000 && M.err===0 && M.T.every(t=>t.util<.8), win:'You scaled the tier that needed it, the app tier, and left the others alone.'},
    {text:'Make the **database** the busiest tier, then see that more app servers no longer help.', test:(S,M)=> S.layout==='split' && M.worst.k==='Database' && S.apps>=8, win:'Past this point the fix is in the data tier: indexes, caching, replicas.'},
  ],
},

/* ---------- Inside a server: cores, threads and the event loop ---------- */
threads: {
  intro: 'One 4-core server with 8 GB of memory. Each request needs some **CPU** time and spends some time **waiting** on the network or disk (a database call, a file). Pick how the server runs requests at once, and find the most it can serve.',
  note: 'Model: a request uses *c* ms of CPU and waits *w* ms for I/O. A thread pool of *T* threads can finish at most T ÷ (c + w) requests per ms, and the cores at most 4 ÷ c. Each thread reserves about 1 MB of memory for its stack (a common default), and the rest of the 8 GB is the app\'s own. An event loop runs on one core per process and never waits on I/O, unless the code blocks it, in which case it waits like a single thread.',
  init: ()=>({model:'pool', T:10, cpu:2, io:50, procs:1, block:false}),
  fmt: {T: v=> v+' threads'},
  controls: S=> labSeg('model','How requests run',[['pool','A pool of threads'],['loop','An event loop']],S.model)
    + (S.model==='pool' ? labSeg('T','Threads in the pool',[[1,'1'],[10,'10'],[50,'50'],[200,'200'],[1000,'1,000'],[8000,'8,000']],S.T)
       : labSeg('procs','Event-loop processes',[[1,'1'],[2,'2'],[4,'4']],S.procs) + labSeg('block','The code waits on I/O by',[[false,'Awaiting (non-blocking)'],[true,'Blocking the loop']],S.block))
    + labSeg('cpu','CPU per request',[[1,'1 ms'],[2,'2 ms'],[20,'20 ms (heavy maths)']],S.cpu)
    + labSeg('io','Waiting per request',[[0,'0 ms'],[50,'50 ms (a database call)'],[300,'300 ms (a slow outside API)']],S.io),
  model(S){
    const c = S.cpu, w = S.io;
    let lim = [], mem = 0, cores;
    if(S.model==='pool'){
      lim.push(['threads', S.T/(c + w)*1000]); lim.push(['cores', 4/c*1000]); mem = S.T; cores = 4;
    } else {
      const per = S.block ? 1000/(c + w) : 1000/c; cores = Math.min(4, S.procs);
      lim.push([S.block ? 'one blocked loop per process' : 'one core per process', per*S.procs]); lim.push(['cores', 4/c*1000]); mem = 64*S.procs;
    }
    const memOk = mem <= 6000;
    const best = lim.reduce((a,b)=> b[1] <= a[1] ? b : a);     /* on a tie the cores are the real limit */
    const cap = memOk ? best[1] : 0;
    const inflight = cap*(c + w)/1000;                         /* Little's law: in progress = rate × time */
    const cpuUse = cap*c/1000/4;
    return {lim, best, cap, mem, memOk, inflight, cpuUse};
  },
  view(S, M){
    const top = Math.max(...M.lim.map(l=>l[1]), 1);
    const rows = M.lim.map(([k, v])=>[`Limit from ${k}`, v, top, M.best[0]===k ? 'bad' : 'ref', labBig(v)+' /s']);
    rows.push(['Memory for threads', Math.min(M.mem, 8000), 8000, M.memOk ? 'good' : 'bad', M.mem >= 1000 ? (M.mem/1000).toFixed(1)+' GB' : M.mem+' MB', 'of 8 GB, about 6 GB free for this']);
    rows.push(['CPU busy', M.cpuUse, 1, M.cpuUse > .9 ? 'wf-dc' : 'good', labPct(M.cpuUse*100), 'all 4 cores together']);
    return labBars(rows, 'What stops this server') + labNote(this.note);
  },
  nums: (S, M)=>[['Most it can serve', M.memOk ? labBig(M.cap)+' /s' : 'crashes: out of memory', M.memOk ? '' : 'bad'], ['Held back by', M.memOk ? M.best[0] : 'memory'], ['Requests in progress', M.memOk ? labBig(M.inflight) : '-'], ['CPU busy', labPct(M.cpuUse*100), M.cpuUse<.5?'':'good']],
  say(S, M){
    if(!M.memOk) return `${S.T.toLocaleString('en')} threads need about ${(M.mem/1000).toFixed(1)} GB just for their stacks. The server runs out of memory before it runs out of CPU.`;
    if(M.best[0]==='threads') return `Threads spend most of their time **waiting**, so the cores sit at ${labPct(M.cpuUse*100)}. More threads (or an event loop) would let the same cores do more.`;
    if(M.best[0].startsWith('one blocked')) return 'The code blocks the event loop while it waits, so the loop does one request at a time. Use the non-blocking (await) version of the call.';
    if(M.best[0]==='one core per process') return `One event-loop process uses one core. Run one process per core to use all ${4}.`;
    return `The **cores** are the limit now: ${labBig(M.cap)} requests a second at ${S.cpu} ms of CPU each. Only less CPU work per request, or more cores, helps.`;
  },
  goals: [
    {text:'With **10 threads** and a **50 ms** database call, see that the cores sit mostly idle.', test:(S,M)=> S.model==='pool' && S.T===10 && S.io===50 && M.cpuUse<.2, win:'Waiting, not working, is the limit for most web apps.'},
    {text:'Reach **2,000** requests a second with a thread pool (2 ms CPU, 50 ms waiting).', test:(S,M)=> S.model==='pool' && S.cpu===2 && S.io===50 && M.cap>=1999, win:'Enough threads to cover the waiting, and now the cores are the limit.'},
    {text:'Try **8,000** threads and run out of memory.', test:(S,M)=> !M.memOk, win:'Threads are not free: each one reserves memory for its stack.'},
    {text:'Reach **2,000** a second with **event loops** and a 300 ms outside API.', test:(S,M)=> S.model==='loop' && S.io===300 && S.cpu===2 && M.cap>=1999, win:'One loop per core, never blocking, waits on thousands of calls with almost no memory.'},
    {text:'With **20 ms** of CPU per request, find that no setting gets past **200** a second.', test:(S,M)=> S.cpu===20 && M.memOk && M.best[0]==='cores' && M.cap<=200, win:'CPU-heavy work is bounded by cores. Make it cheaper, cache it, or add machines.'},
  ],
},

/* ---------- Networking: packets, headers and ports ---------- */
packets: {
  intro: 'Send a message across the internet. It is cut into **packets** that each carry headers (who it is for, which port, which piece it is). Change the message size and the network\'s loss, then see how many ports one machine can use to reach one server.',
  note: 'Model: each packet carries at most 1,460 bytes of data (a 1,500-byte MTU minus 20 bytes of IPv4 header and 20 of TCP header), plus 18 bytes of Ethernet framing on the wire. A lost packet is sent again, so the expected number of sends per packet is 1 ÷ (1 − loss). Linux picks outgoing ports from 32,768 to 60,999 by default: 28,232 ports.',
  init: ()=>({size:1400, loss:0.01, conns:1000, ips:1, reuse:false}),
  controls: S=> labSeg('size','Message size',[[200,'200 B (a tiny API call)'],[1400,'1.4 KB (a small reply)'],[50000,'50 KB (a page)'],[5e6,'5 MB (a photo)']],S.size)
    + labSeg('loss','Packets lost',[[0,'0%'],[0.01,'1% (good Wi-Fi)'],[0.05,'5% (poor mobile)']],S.loss)
    + labSeg('conns','Open connections from one proxy to one database',[[1000,'1,000'],[20000,'20,000'],[40000,'40,000']],S.conns)
    + labSeg('ips','Proxy IP addresses',[[1,'1'],[2,'2']],S.ips)
    + labSeg('reuse','Connections',[[false,'A new one per request'],[true,'Reused (a pool)']],S.reuse),
  model(S){
    const mss = 1460, n = Math.max(1, Math.ceil(S.size/mss)), hdr = n*(40 + 18), wire = S.size + hdr;
    const sends = n/(1 - S.loss), resent = sends - n;
    const ports = 28232*S.ips, need = S.reuse ? Math.min(S.conns, 200) : S.conns;
    return {n, hdr, wire, over: hdr/wire, sends, resent, ports, need, out: need > ports};
  },
  view(S, M){
    const show = Math.min(M.n, 24), lostEvery = S.loss ? Math.round(1/S.loss) : 0;
    const pk = Array.from({length:show}, (_,i)=> `<i class="${lostEvery && (i+1)%lostEvery===0 ? 'lost' : ''}"><b>${i+1}</b></i>`).join('');
    return `<div class="lx-pk"><div class="lx-h">Packets on the wire${M.n > show ? ` (first ${show} of ${M.n.toLocaleString('en')})` : ''}</div><div class="lx-pkrow">${pk}</div>
      <div class="lx-pkhd"><span class="h">IP 20 B: from 203.0.113.7 to 198.51.100.4</span><span class="h">TCP 20 B: port 51,234 → 5432, piece n</span><span class="d">data up to 1,460 B</span></div></div>`
      + labBars([['Ports this proxy needs', Math.min(M.need, M.ports*1.5), M.ports*1.5, M.out?'bad':'good', M.need.toLocaleString('en'), `${M.ports.toLocaleString('en')} available to one server address`]], 'Sockets: (proxy IP, port) → (database IP, 5432)')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Packets', M.n.toLocaleString('en')], ['Header overhead', labPct(M.over*100), M.over>.1?'bad':'good'], ['Packets sent again', labBig(M.resent)], ['Ports', M.out ? 'run out: connect fails' : 'enough', M.out?'bad':'good']],
  say(S, M){
    if(M.out) return `Every connection to the same database needs its own local port, and one IP has only **28,232** of them. New connections fail with "cannot assign requested address". Reuse connections or add IPs.`;
    if(M.over > .1) return `A ${S.size} byte message still pays ${M.hdr} bytes of headers: **${labPct(M.over*100)}** of what is sent is envelope. Many tiny calls waste the network.`;
    if(S.loss >= .05) return `At 5% loss, about **${labBig(M.resent)}** packets must be sent again. Each resend waits for the sender to notice, so lossy links feel slow, not just thin.`;
    return `${M.n.toLocaleString('en')} packets carry the message, with ${labPct(M.over*100)} overhead.`;
  },
  goals: [
    {text:'Find a message where headers are more than **20%** of what is sent.', test:(S,M)=> M.over>.2, win:'Tiny requests are mostly envelope. Batching helps.'},
    {text:'Send a **5 MB** photo over **poor mobile** and see how many packets are resent.', test:(S,M)=> S.size===5e6 && S.loss===.05, win:'Lost packets cost a resend and a wait, which is why mobile uploads stall.'},
    {text:'Open **40,000** connections from one proxy IP to one database and run out of ports.', test:(S,M)=> M.out && S.conns===40000, win:'A socket is (source IP, source port, destination IP, destination port). One source IP has a fixed set of ports.'},
    {text:'Fix it without adding an IP.', test:(S,M)=> S.conns===40000 && S.ips===1 && !M.out, win:'A pool reuses a few hundred connections for all those requests.'},
  ],
},
});

Object.assign(LABS, {
/* ---------- TCP, UDP, QUIC and TLS: setup cost and what a lost packet does ---------- */
transport: {
  intro: 'Two jobs share one network: loading an **API reply** and a **voice call**. Pick the transport and the encryption, set the distance and the loss, and see how long the first byte takes and how many voice packets arrive too late to play.',
  note: 'Model: TCP needs 1 round trip to connect; TLS 1.2 adds 2 more and TLS 1.3 adds 1; QUIC combines both into 1, or 0 when it resumes a recent session; UDP has none. The request itself takes one more round trip. Voice sends 50 packets a second with a 150 ms play-out buffer. On a reliable transport (TCP, or a QUIC stream) a lost packet is resent and arrives about one round trip late, and the packets behind it in the same stream wait too (head-of-line blocking): when the round trip is longer than the buffer, about loss × (1 + packets per round trip) of packets arrive too late. Over UDP a lost packet is just gone (the codec hides a little loss); real-time media uses UDP-based protocols such as RTP for this reason.',
  init: ()=>({proto:'tcp12', rtt:80, loss:0.01}),
  controls: S=> labSeg('proto','Transport and encryption',[['tcp12','TCP + TLS 1.2'],['tcp13','TCP + TLS 1.3'],['quic','QUIC (HTTP/3)'],['quic0','QUIC, resumed (0-RTT)'],['udp','Plain UDP']],S.proto)
    + labSeg('rtt','Round trip',[[20,'20 ms (same country)'],[80,'80 ms (another continent)'],[250,'250 ms (far side of the world)']],S.rtt)
    + labSeg('loss','Packets lost',[[0,'0%'],[0.01,'1%'],[0.03,'3%']],S.loss),
  model(S){
    const setup = {tcp12:3, tcp13:2, quic:1, quic0:0, udp:0}[S.proto], ttfb = (setup + 1)*S.rtt + 5;
    /* a resent packet arrives about one round trip later than planned; the 150 ms buffer hides that unless the round
       trip is longer. Voice is one ordered stream, so on any reliable transport the packets behind a loss wait too. */
    const reliable = S.proto!=='udp', perRtt = 50*S.rtt/1000;
    const late = reliable && S.rtt > 150 ? Math.min(1, S.loss*(1 + perRtt)) : 0;
    const lost = reliable ? 0 : S.loss;
    const encrypted = S.proto!=='udp';
    return {setup, ttfb, late, lost, encrypted, reliable, glitch: late + lost};
  },
  view(S, M){
    const steps = [];
    if(S.proto==='tcp12'||S.proto==='tcp13') steps.push(['TCP handshake (SYN, SYN-ACK, ACK)', S.rtt]);
    if(S.proto==='tcp12') steps.push(['TLS 1.2 handshake', 2*S.rtt]);
    if(S.proto==='tcp13') steps.push(['TLS 1.3 handshake', S.rtt]);
    if(S.proto==='quic') steps.push(['QUIC handshake, TLS 1.3 inside', S.rtt]);
    if(S.proto==='quic0') steps.push(['0-RTT: the request rides in the first packet', 0]);
    if(S.proto==='udp') steps.push(['No handshake, no encryption', 0]);
    steps.push(['Request and first byte back', S.rtt + 5]);
    let t = 0; const max = Math.max(M.ttfb, 300);
    const g = steps.map(([n, ms])=>{ const r = `<div class="lg-row${ms?'':' skip'}"><span class="lg-name">${esc(n)}</span><span class="lg-track"><i class="wf-net" style="left:${t/max*100}%;width:${Math.max(ms/max*100, ms?0.6:0)}%"></i><b style="left:${Math.min((t+ms)/max*100, 80)}%">${ms ? labMs(ms) : '0 ms'}</b></span></div>`; t += ms; return r; }).join('');
    return `<div class="lx-h">First byte of an API reply</div><div class="lab-gantt">${g}</div>`
      + labBars([['Voice packets too late to play', M.late, .3, M.late>.03?'bad':'good', labPct(M.late*100), M.reliable ? 'resends hold up the packets behind them' : 'none wait for resends'],
                 ['Voice packets simply lost', M.lost, .3, M.lost>.02?'bad':'mute', labPct(M.lost*100), M.reliable ? 'reliable: never lost, maybe late' : 'the codec can hide a few']], 'A voice call over this transport')
      + labNote(this.note);
  },
  nums: (S, M)=>[['First byte after', labMs(M.ttfb), M.ttfb<200?'good':M.ttfb>500?'bad':''], ['Round trips to set up', String(M.setup)], ['Voice glitches', labPct(M.glitch*100), M.glitch>.03?'bad':'good'], ['Encrypted', M.encrypted ? 'yes' : 'no', M.encrypted?'good':'bad']],
  say(S, M){
    if(S.proto==='udp') return 'UDP sends and forgets: no setup, no resends, no order and **no encryption** unless you add it (DTLS, or QUIC on top). Good for live media, risky for anything that must arrive.';
    if(S.proto==='tcp12') return `TCP and TLS 1.2 spend **3 round trips** (${labMs(3*S.rtt)}) before the request can even leave. TLS 1.3 saves one; QUIC saves two.`;
    if(M.late > .03) return `With ${labPct(S.loss*100)} loss, every lost voice packet is resent a round trip later and holds up the ones behind it, so **${labPct(M.late*100)}** arrive too late to play.`;
    return `Setup takes ${M.setup} round trip${M.setup===1?'':'s'}; the first byte arrives after ${labMs(M.ttfb)}.`;
  },
  goals: [
    {text:'Get the first byte from **another continent** in under **200 ms**, encrypted.', test:(S,M)=> S.rtt===80 && M.encrypted && M.ttfb<200, win:'Fewer round trips to set up is the biggest win on long links.'},
    {text:'Over a **3%** lossy link 250 ms away, see TCP make more than **10%** of voice packets late.', test:(S,M)=> S.loss===.03 && S.rtt===250 && M.reliable && M.late>.1, win:'Reliability means waiting. For live audio a late packet is as bad as a lost one.'},
    {text:'Find the transport that sets up **fastest** and is still encrypted.', test:(S,M)=> S.proto==='quic0', win:'QUIC can resume a recent session with zero setup round trips. 0-RTT data can be replayed, so only safe, idempotent requests should use it.'},
  ],
},

/* ---------- HTTP/1.1, HTTP/2, HTTP/3: many files over one link ---------- */
httpver: {
  intro: 'A page needs many small files. Load it over **HTTP/1.1**, **HTTP/2** and **HTTP/3**, on a good line and on a lossy phone, and see which one wins and why.',
  note: 'Model: each file is 20 KB. HTTP/1.1 opens up to 6 TCP+TLS 1.3 connections (2 round trips each) and sends one request at a time on each, so N files take about N ÷ 6 round trips. HTTP/2 multiplexes every file on one TCP connection; HTTP/3 on one QUIC connection (1 round trip to set up). Download time is total bytes ÷ bandwidth. Each lost packet costs one round trip of stall: on HTTP/2 it stalls every file (they share one TCP stream of bytes); on HTTP/1.1 it stalls one of the 6 connections; on HTTP/3 only the file it belongs to.',
  init: ()=>({files:60, rtt:50, loss:0, bw:20}),
  controls: S=> labSeg('files','Files on the page',[[10,'10'],[60,'60'],[150,'150']],S.files)
    + labSeg('rtt','Round trip',[[10,'10 ms'],[50,'50 ms'],[150,'150 ms (mobile)']],S.rtt)
    + labSeg('loss','Packets lost',[[0,'0%'],[0.01,'1%'],[0.02,'2%']],S.loss)
    + labSeg('bw','Bandwidth',[[5,'5 Mbit/s'],[20,'20 Mbit/s'],[100,'100 Mbit/s']],S.bw),
  model(S){
    const bytes = S.files*20000, xfer = bytes*8/(S.bw*1e6)*1000, pkts = Math.ceil(bytes/1460), losses = pkts*S.loss;
    const v1 = 2*S.rtt + Math.ceil(S.files/6)*S.rtt + xfer + losses*S.rtt/6;
    const v2 = 2*S.rtt + S.rtt + xfer + losses*S.rtt;
    const v3 = 1*S.rtt + S.rtt + xfer + losses*S.rtt/Math.max(1, Math.min(S.files, 20));
    const R = [['HTTP/1.1', v1, '6 connections, one file at a time on each'], ['HTTP/2', v2, 'one TCP connection, all files at once'], ['HTTP/3', v3, 'one QUIC connection, files independent']];
    const best = R.reduce((a,b)=> b[1] < a[1] ? b : a);
    return {R, best, xfer, losses, v1, v2, v3};
  },
  view(S, M){
    const max = Math.max(...M.R.map(r=>r[1]));
    return labBars(M.R.map(([k, v, n])=>[k, v, max, k===M.best[0] ? 'good' : 'ref', labMs(v), n]), `Page load: ${S.files} files, ${labBytes(S.files*20000)}`) + labNote(this.note);
  },
  nums: (S, M)=>[['Fastest', M.best[0]], ['HTTP/2 vs HTTP/1.1', (M.v2 < M.v1 ? '−' : '+') + labMs(Math.abs(M.v1 - M.v2)), M.v2 < M.v1 ? 'good' : 'bad'], ['Packets lost', labBig(M.losses)], ['Pure download time', labMs(M.xfer)]],
  say(S, M){
    if(S.loss > 0 && M.v2 > M.v1) return `On a lossy line **HTTP/2 is slower than HTTP/1.1**: every lost packet stalls all ${S.files} files, because they share one TCP stream. HTTP/3 stalls only the file that lost it.`;
    if(M.best[0]==='HTTP/1.1') return 'With few files and fast links the versions are close; the download itself dominates.';
    return `${M.best[0]} wins: one connection carries all ${S.files} requests at once instead of six at a time.`;
  },
  goals: [
    {text:'On a **150 ms** link with **150** files, make HTTP/2 beat HTTP/1.1 by more than **1 second**.', test:(S,M)=> S.rtt===150 && S.files===150 && M.v1 - M.v2 > 1000, win:'Multiplexing removes the waiting in line for one of six connections.'},
    {text:'Find a lossy setting where **HTTP/2 loses** to HTTP/1.1.', test:(S,M)=> S.loss>0 && M.v2 > M.v1, win:'TCP head-of-line blocking: one lost packet stops every stream on the connection.'},
    {text:'On **2%** loss at **150 ms**, see HTTP/3 come out fastest.', test:(S,M)=> S.loss===.02 && S.rtt===150 && M.best[0]==='HTTP/3', win:'QUIC recovers each stream separately, so one loss does not stall the rest.'},
  ],
},

/* ---------- Forward and reverse proxies ---------- */
proxy: {
  intro: 'An application server has **50 worker threads**. Phones on slow connections take seconds to download each reply. Put a **reverse proxy** in front and turn on what it does, then see how many requests the same app server can take.',
  note: 'Model: the app needs 20 ms of work per request. Without buffering, a worker stays busy until the slow client has received the whole reply (the download time). A buffering proxy reads the reply at data-centre speed in about 1 ms and sends it to the client itself, holding the slow connection cheaply in an event loop. A cache in the proxy answers a share of requests without the app. TLS termination moves about 1 ms of crypto per request from the app to the proxy. Capacity = 50 workers ÷ time each request holds a worker.',
  init: ()=>({slow:2000, buffer:false, cache:0, tls:false, mode:'reverse'}),
  controls: S=> labSeg('mode','Which kind of proxy',[['reverse','Reverse proxy (in front of our servers)'],['forward','Forward proxy (in front of our users)']],S.mode)
    + (S.mode==='reverse' ? labSeg('slow','Time for a client to download a reply',[[10,'10 ms (office fibre)'],[500,'0.5 s'],[2000,'2 s (slow mobile)']],S.slow)
      + labSeg('buffer','Buffer replies for slow clients',[[false,'Off'],[true,'On']],S.buffer)
      + labSeg('tls','Terminate HTTPS at the proxy',[[false,'Off'],[true,'On']],S.tls)
      + labSeg('cache','Cache in the proxy',[[0,'Off'],[0.5,'50% of requests'],[0.9,'90%']],S.cache) : ''),
  model(S){
    if(S.mode==='forward') return {forward:true};
    const work = 20 + (S.tls ? 0 : 1), hold = work + (S.buffer ? 1 : S.slow);
    const appCap = 50/hold*1000, cap = appCap/(1 - S.cache);
    return {hold, appCap, cap, work};
  },
  view(S, M){
    if(M.forward) return `<div class="lx-hops"><span>Staff laptop</span><i>→</i><span>Forward proxy (company edge)</span><i>→</i><span>the internet</span><em>sites see the proxy's address</em></div>
      ${labSheet([['Who it acts for','the clients (our users)','users'],['What it hides','who inside is browsing','the users'],['Typical jobs','allow lists, logging, caching downloads','egress control'],['Reverse proxy, by contrast','acts for the servers','hides the servers']], 'A forward proxy')}`;
    const fill = Math.min(1, M.hold/(M.hold + 30));
    return labTiles(Array.from({length:10}, (_,i)=>[`Worker ${i*5+1}–${i*5+5}`, M.hold > 100 ? 'waiting on a slow client' : 'working', fill, M.hold>100?'hot':'good', labMs(M.hold)+' each']), 5)
      + labBars([['Requests the app can take', M.cap, 25000, M.cap<500?'bad':'good', labBig(M.cap)+' /s', `${labBig(M.appCap)}/s reach the app; ${labPct(S.cache*100)} answered by the proxy`]])
      + labNote(this.note);
  },
  nums: (S, M)=> M.forward ? [['Acts for','clients'],['Hides','the clients'],['Used for','egress control']] : [['Each request holds a worker', labMs(M.hold), M.hold>100?'bad':'good'], ['Most requests a second', labBig(M.cap), M.cap>5000?'good':''], ['App CPU on TLS', S.tls ? '0 ms' : '1 ms each']],
  say(S, M){
    if(M.forward) return 'A **forward proxy** stands in front of clients: the company\'s laptops reach the internet through it, so it can block, log and cache. A **reverse proxy** stands in front of servers: users reach it, and it decides which server answers.';
    if(!S.buffer && S.slow >= 500) return `Each worker spends ${labMs(S.slow)} trickling bytes to a slow phone and only 20 ms working. The app can take just **${labBig(M.cap)}** requests a second. Turn on buffering.`;
    if(S.cache===0) return `Buffering freed the workers. Now a cache in the proxy can answer repeat requests without the app at all.`;
    return `The proxy absorbs slow clients, decrypts HTTPS and answers ${labPct(S.cache*100)} from its cache: the same 50 workers now take **${labBig(M.cap)}** requests a second.`;
  },
  goals: [
    {text:'With **2 s** mobile clients and no proxy features, see the app cap out under **50** requests a second.', test:(S,M)=> !M.forward && S.slow===2000 && !S.buffer && M.cap<50, win:'Slow clients tie up expensive workers doing nothing.'},
    {text:'Same clients: reach **2,000** requests a second with the same 50 workers.', test:(S,M)=> !M.forward && S.slow===2000 && M.cap>=2000, win:'That is why NGINX or Envoy sits in front of app servers.'},
    {text:'Open the **forward proxy** and compare who it works for.', test:(S,M)=> !!M.forward, win:'Same machinery, opposite side: forward proxies serve clients, reverse proxies serve servers.'},
  ],
},
});

/* ---------- REST, GraphQL and gRPC: the same screen, three ways ---------- */
/* The sample data is fixed, so the byte counts below are measured from real encodings: JSON.stringify for REST and
   GraphQL replies, and a protocol buffers encoder (varints and length-delimited fields, as the protobuf wire format
   defines them) for gRPC. */
export const API_DATA = (()=>{
  const st = ['delivered', 'shipped', 'processing'];
  const products = Array.from({length:10}, (_,i)=>({id:301+i, title:['Desk lamp','Notebook set','Water bottle','Wool socks','Phone stand','Tea sampler','Plant pot','Headphones','Backpack','Reading light'][i],
    price_cents:[2400,899,1550,1200,1999,1400,950,5900,4500,2100][i], currency:'USD', image_url:`https://img.shop.example/p/${301+i}/main.jpg`,
    description:'A sturdy, well-reviewed everyday item that ships in recyclable packaging and comes with a two-year guarantee.', stock:7+i*3, rating:4.1+i%5/10, category_id:12+i%4}));
  const user = {id:7, name:'Asha Rao', email:'asha@mail.example', avatar_url:'https://img.shop.example/u/7/avatar.jpg', bio:'Collects desk lamps and good notebooks.', joined:'2023-04-11T09:12:00Z', followers:132, plan:'standard', address:{line1:'12 Lake Road', city:'Pune', zip:'411001', country:'IN'}};
  const orders = products.map((p,i)=>({id:9001+i, user_id:7, product_id:p.id, status:st[i%3], total_cents:p.price_cents + 499, currency:'USD', created_at:`2026-11-${String(10+i).padStart(2,'0')}T08:30:00Z`, shipping_address_id:55, payment_id:`pay_${77100+i}`}));
  return {user, orders, products};
})();
export function pbVarint(n){ let b = 0; do { b++; n = Math.floor(n/128); } while(n > 0); return b; }
export function pbStr(field, s){ const len = new TextEncoder().encode(s).length; return pbVarint(field<<3) + pbVarint(len) + len; }
export function pbInt(field, n){ return pbVarint(field<<3) + pbVarint(n); }
export function pbMsg(field, inner){ return pbVarint(field<<3) + pbVarint(inner) + inner; }
export const jsonBytes = o=> new TextEncoder().encode(JSON.stringify(o)).length;
export function apiScreen(){
  const D = API_DATA;
  return {user:{name:D.user.name, avatar_url:D.user.avatar_url}, orders:D.orders.map(o=>{ const p = D.products.find(x=>x.id===o.product_id); return {id:o.id, status:o.status, total_cents:o.total_cents, title:p.title, image_url:p.image_url}; })};
}
export function apiProto(s){
  const user = pbStr(1, s.user.name) + pbStr(2, s.user.avatar_url);
  let n = pbMsg(1, user);
  s.orders.forEach(o=>{ const row = pbInt(1, o.id) + pbStr(2, o.status) + pbInt(3, o.total_cents) + pbStr(4, o.title) + pbStr(5, o.image_url); n += pbMsg(2, row); });
  return n;
}
Object.assign(LABS, {
apistyle: {
  intro: 'A phone shows **My orders**: your name and photo, and 10 orders with each product\'s title and picture. Fetch the same screen with **REST**, **GraphQL** and **gRPC**. Byte counts are measured by encoding the real sample data.',
  note: 'Model: one round trip on the phone network costs the chosen time; requests that do not depend on each other go out together (HTTP/2). Each database query costs 2 ms and the server runs a request\'s queries one after another. Download time is bytes ÷ 5 Mbit/s. REST resources return whole objects; GraphQL, the screen endpoint and gRPC return only the fields the screen shows. gRPC bytes are protocol buffers, the rest JSON (uncompressed).',
  init: ()=>({way:'rest', rtt:100, loader:false}),
  controls: S=> labSeg('way','How the app asks',[['rest','REST resources'],['bff','REST screen endpoint'],['gql','GraphQL'],['grpc','gRPC']],S.way)
    + (S.way==='gql' ? labSeg('loader','GraphQL resolvers',[[false,'One query per order (naive)'],[true,'Batched (DataLoader)']],S.loader) : '')
    + labSeg('rtt','Phone network round trip',[[30,'30 ms (Wi-Fi)'],[100,'100 ms (4G)'],[300,'300 ms (weak signal)']],S.rtt),
  model(S){
    const D = API_DATA, scr = apiScreen();
    let calls, trips, bytes, queries, enc = 'JSON';
    if(S.way==='rest'){ calls = 12; trips = 3; bytes = jsonBytes(D.user) + jsonBytes(D.orders) + D.products.reduce((a,p)=>a + jsonBytes(p), 0); queries = 12; }
    else if(S.way==='bff'){ calls = 1; trips = 1; bytes = jsonBytes(scr); queries = 3; }
    else if(S.way==='gql'){ calls = 1; trips = 1; bytes = jsonBytes({data:{me:scr}}); queries = S.loader ? 3 : 12; }
    else { calls = 1; trips = 1; bytes = apiProto(scr); queries = 3; enc = 'protobuf'; }
    const need = jsonBytes(scr), net = trips*S.rtt, server = queries*2, dl = bytes*8/5e6*1000;
    return {calls, trips, bytes, queries, enc, need, waste: Math.max(0, bytes - need)/bytes, total: net + server + dl, net, server, dl};
  },
  view(S, M){
    const flow = S.way==='rest' ? ['GET /users/7', 'then GET /users/7/orders', 'then 10 × GET /products/{id}'] : S.way==='bff' ? ['GET /screens/my-orders'] : S.way==='gql' ? ['POST /graphql { me { name avatar_url orders { id status total_cents product { title image_url } } } }'] : ['rpc OrdersScreen.Get(UserId) over HTTP/2'];
    return `<div class="lx-hops">${flow.map(f=>`<span>${esc(f)}</span>`).join('<i>→</i>')}<em>${M.calls} call${M.calls>1?'s':''}, ${M.trips} round trip${M.trips>1?'s':''}</em></div>`
      + labBars([['Round trips on the phone network', M.net, 1000, 'wf-net', labMs(M.net)], ['Database work on the server', M.server, 1000, 'wf-disk', labMs(M.server), `${M.queries} queries`], ['Download', M.dl, 1000, 'wf-net', labMs(M.dl), `${labBytes(M.bytes)} of ${M.enc}`]], 'Where the time goes')
      + labBars([['Bytes sent', M.bytes, 20000, M.waste>.5?'bad':'good', labBytes(M.bytes)], ['Bytes the screen uses', M.need, 20000, 'ref', labBytes(M.need), 'the same fields as JSON']], 'Over-fetching')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Screen ready in', labMs(M.total), M.total<300?'good':M.total>800?'bad':''], ['Round trips', String(M.trips), M.trips>1?'bad':'good'], ['Database queries', String(M.queries), M.queries>3?'bad':'good'], ['Unused bytes', labPct(M.waste*100), M.waste>.5?'bad':'']],
  say(S, M){
    if(S.way==='rest') return `Three rounds of requests, the last one ten at once, and **${labPct(M.waste*100)}** of the bytes are fields the screen never shows (emails, descriptions, addresses). Fine for a public API, slow for one screen on a phone.`;
    if(S.way==='gql' && !S.loader) return 'One round trip, exactly the fields asked for, but the resolvers ran **one query per order**: the N+1 problem has moved to the server. Batch them.';
    if(S.way==='grpc') return `The same fields in protocol buffers take **${labBytes(M.bytes)}** instead of ${labBytes(M.need)} of JSON: names are field numbers and numbers are varints. gRPC shines between services; browsers need a proxy (gRPC-Web).`;
    return `One request, the screen\'s fields only, three batched queries: **${labMs(M.total)}** on this network.`;
  },
  goals: [
    {text:'Load the screen with **REST resources** on 4G and count the round trips.', test:(S,M)=> S.way==='rest' && S.rtt===100, win:'Dependent requests cannot go out together: each round costs a full trip.'},
    {text:'Get the screen under **250 ms** on **4G** with at most **3** database queries.', test:(S,M)=> S.rtt===100 && M.total<250 && M.queries<=3, win:'One request shaped for the screen, with batched queries behind it.'},
    {text:'Make **GraphQL** fire more than **10** database queries for one screen, then fix it.', test:(S,M)=> S.way==='gql' && S.loader && S.seenN1, win:'Batching resolvers (DataLoader) turns N+1 queries back into a few.'},
    {text:'Find the smallest reply on the wire.', test:(S,M)=> S.way==='grpc', win:'Binary encoding with field numbers is compact; JSON repeats every field name.'},
  ],
  changed(S){ if(S.way==='gql' && !S.loader) S.seenN1 = true; },
},

/* ---------- Synchronous and asynchronous calls ---------- */
syncasync: {
  intro: 'Checkout calls four services. Choose, for each, whether checkout **waits** for it (synchronous) or hands it to a **queue** and replies at once (asynchronous). Then break the email service and see who notices.',
  deps: {pay:{name:'Payment', ms:300, up:.999}, stock:{name:'Stock', ms:40, up:.999}, email:{name:'Email', ms:800, up:.99}, stats:{name:'Analytics', ms:100, up:.995}},
  note: 'Model: a synchronous call adds its time to the reply and its availability multiplies into checkout\'s (all must be up). An asynchronous call costs a 5 ms queue write instead; the work happens later. Waiting calls run one after another (or in parallel when chosen: the slowest one counts). Checkout itself takes 20 ms and is up 99.95% of the time. "Correct" means the user is never told an order is paid unless the payment really went through.',
  init: ()=>({m:{pay:'sync', stock:'sync', email:'sync', stats:'sync'}, par:false, emailDown:false}),
  controls(S){ return Object.entries(this.deps).map(([k,d])=> labSeg('m_'+k, `${d.name} (${d.ms} ms, up ${labPct(d.up*100)})`, [['sync','Wait for it'],['async','Queue it']], S.m[k])).join('')
    + labSeg('par','Calls that wait',[[false,'One after another'],[true,'In parallel']],S.par)
    + labSeg('emailDown','Email service',[[false,'Working'],[true,'Down']],S.emailDown); },
  changed(S, key){ if(key.startsWith('m_')) S.m[key.slice(2)] = S[key]; },
  model(S){
    const D = this.deps, sync = Object.keys(D).filter(k=>S.m[k]==='sync'), asy = Object.keys(D).filter(k=>S.m[k]==='async');
    const waits = sync.map(k=>D[k].ms), reply = 20 + (S.par ? Math.max(0, ...waits) : waits.reduce((a,b)=>a+b, 0)) + asy.length*5;
    let up = .9995; sync.forEach(k=>{ up *= (k==='email' && S.emailDown) ? 0 : D[k].up; });
    const correct = S.m.pay==='sync';
    const queued = S.emailDown && S.m.email==='async';
    return {sync, asy, reply, up, correct, queued};
  },
  view(S, M){
    const D = this.deps;
    return labBars(Object.entries(D).map(([k,d])=>[d.name, S.m[k]==='sync' ? d.ms : 5, 1300, S.m[k]==='sync' ? 'wf-net' : 'good', S.m[k]==='sync' ? `waits ${d.ms} ms` : 'queued: 5 ms', k==='email' && S.emailDown ? (S.m[k]==='sync' ? 'DOWN: checkout fails' : 'down: emails wait in the queue') : '']), 'What checkout waits for')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Checkout replies in', labMs(M.reply), M.reply<400?'good':M.reply>1000?'bad':''], ['Checkout works', labPct(M.up*100), M.up>=.998?'good':M.up<.99?'bad':''], ['Honest about payment', M.correct ? 'yes' : 'no', M.correct?'good':'bad'], ['Emails waiting', M.queued ? 'yes, sent when it recovers' : 'none']],
  say(S, M){
    if(!M.correct) return 'Payment is queued, so checkout says "done" before anyone knows if the card works. Some customers will be told they paid when they did not. Calls whose answer the user needs must stay synchronous (or the UI must say "pending").';
    if(S.emailDown && S.m.email==='sync') return 'The email service is down and checkout waits for it, so **nobody can buy anything**. A non-essential step became a single point of failure.';
    if(M.reply > 1000) return `Checkout waits ${labMs(M.reply)}: every synchronous call adds its time. Ask which steps the user actually needs an answer from.`;
    return `Checkout replies in **${labMs(M.reply)}** and is up **${labPct(M.up*100)}** of the time. Queued work happens a moment later.`;
  },
  goals: [
    {text:'Break **email** while checkout waits for it, and see checkout fail.', test:(S,M)=> S.emailDown && S.m.email==='sync', win:'Every synchronous dependency\'s outage becomes your outage.'},
    {text:'With email still down, keep checkout working, replying in under **400 ms**, and **honest** about payment.', test:(S,M)=> S.emailDown && M.up>.99 && M.reply<400 && M.correct, win:'Queue what the user does not need to wait for; keep what they do.'},
    {text:'Queue **payment** and see why that is wrong.', test:(S,M)=> !M.correct, win:'Asynchronous is not always better: some answers must come back before you reply.'},
  ],
},
});

Object.assign(LABS, {
/* ---------- Throughput, concurrency and utilisation (Little's law and queueing) ---------- */
little: {
  intro: 'A service answers requests that each take **50 ms** of work on one of its workers. Set the arrival rate and the number of workers. Watch utilisation, the queue and the slow tail. The numbers come from the standard queueing formula, not a guess.',
  note: 'Model: an M/M/c queue (random arrivals, random work times averaging S, c identical workers), solved exactly with the Erlang C formula. Utilisation = arrival rate × S ÷ c. Little\'s law: requests in the system = arrival rate × time each spends there. Real systems are burstier than this model, so real queues grow sooner.',
  init: ()=>({rate:100, c:8, S:50, hist:[]}),
  fmt: {rate: v=> v.toLocaleString('en')+' requests/s'},
  controls: S=> labRange('rate','Arrivals', 10, 400, 10, S.rate, S.rate.toLocaleString('en')+' requests/s')
    + labSeg('c','Workers',[[4,'4'],[8,'8'],[12,'12'],[16,'16'],[20,'20'],[24,'24']],S.c)
    + labSeg('S','Work per request',[[20,'20 ms'],[50,'50 ms'],[100,'100 ms']],S.S),
  model(S){
    const q = labMMc(S.rate, S.S/1000, S.c);
    const curve = [.1,.2,.3,.4,.5,.6,.7,.75,.8,.85,.9,.93,.95,.97].map(u=>{ const r = labMMc(u*S.c/(S.S/1000), S.S/1000, S.c); return [u, r.p95*1000]; });
    return Object.assign({}, q, {curve, cap: S.c/(S.S/1000)});
  },
  view(S, M){
    const W = 460, H = 150, maxY = Math.max(S.S*12, 400);
    const pt = ([u, y])=> `${(u*W).toFixed(1)},${(H - Math.min(1, y/maxY)*H).toFixed(1)}`;
    const here = M.rho < 1 ? pt([M.rho, M.p95*1000]) : null;
    return `<div class="lx-h">p95 time as the workers fill up</div><svg class="lx-curve" viewBox="-64 -10 ${W+84} ${H+30}" role="img" aria-label="p95 latency against utilisation">
      <path d="M0 ${H}H${W}M0 0V${H}" class="ax"/><text x="${W}" y="${H+18}" text-anchor="end">100% busy</text><text x="0" y="${H+18}">0%</text><text x="-6" y="8" text-anchor="end">${labMs(maxY)}</text>
      <polyline points="${M.curve.map(pt).join(' ')}" class="ln"/>${here ? `<circle cx="${here.split(',')[0]}" cy="${here.split(',')[1]}" r="6" class="me"/>` : ''}
      <path d="M${.8*W} 0V${H}" class="knee"/><text x="${.8*W+4}" y="12">80%</text></svg>`
      + labTiles(Array.from({length:S.c}, (_,i)=>[`W${i+1}`, i < Math.round(Math.min(1, M.rho)*S.c) ? 'busy' : 'free', i < Math.round(Math.min(1, M.rho)*S.c) ? 1 : 0, M.rho>.9 ? 'hot' : 'good']), Math.min(S.c, 12))
      + labNote(this.note);
  },
  nums: (S, M)=>[['Utilisation', M.rho>=1 ? 'over 100%' : labPct(M.rho*100), M.rho>.85?'bad':M.rho<.7?'good':''], ['p95 time', M.rho>=1 ? 'grows for ever' : labMs(M.p95*1000), M.rho>=1||M.p95*1000>4*S.S?'bad':'good'], ['In the system (Little)', M.rho>=1 ? 'growing' : (Math.round(M.L*10)/10).toLocaleString('en')], ['Most it can serve', labBig(M.cap)+' /s']],
  say(S, M){
    if(M.rho >= 1) return `${S.rate} requests a second need ${labBig(S.rate*S.S/1000)} workers' worth of work but only ${S.c} exist. The queue grows without limit: this is **saturation**.`;
    if(M.rho > .85) return `At **${labPct(M.rho*100)}** busy, a request often finds every worker taken: ${labPct(M.pw*100)} of them queue, and the p95 is ${labMs(M.p95*1000)}, ${Math.round(M.p95*1000/S.S)}× the work itself.`;
    return `Little\'s law: ${S.rate} a second × ${labMs(M.w*1000)} each = about **${(Math.round(M.L*10)/10)}** requests in progress at any moment. That is the concurrency you must provision for.`;
  },
  goals: [
    {text:'Push past **100%** utilisation and see the queue grow without limit.', test:(S,M)=> M.rho>=1, win:'Throughput stops rising at capacity; only waiting time keeps growing.'},
    {text:'Find a setting where utilisation is above **90%** and the p95 is more than **5 times** the work.', test:(S,M)=> M.rho>.9 && M.rho<1 && M.p95*1000 > 5*S.S, win:'The knee of the curve: the last 10% of utilisation costs most of the latency.'},
    {text:'Serve **300** requests a second of 50 ms work with p95 under **160 ms**, using no more than **20** workers.', test:(S,M)=> S.rate>=300 && S.S===50 && M.rho<1 && M.p95*1000<160 && S.c<=20, win:'Headroom is what buys a short tail. Capacity planning is choosing that headroom on purpose.'},
  ],
},

/* ---------- Connection pooling ---------- */
pool: {
  intro: 'App servers run database queries. Opening a connection is expensive, and PostgreSQL allows only **100** at once by default. Choose how connections are handled, how many app servers run, and how big each pool is.',
  note: 'Model: each request runs one 5 ms query. Opening a new connection costs 10 ms (TCP, TLS, login, and PostgreSQL starting a backend process). Without a pool every request opens and closes its own, so connections in use ≈ rate × 15 ms (Little\'s law). With a pool, each app server keeps P open and requests wait for a free one (an M/M/P queue). PgBouncer in transaction mode lets thousands of app connections share 40 real ones. The database has 16 cores, so beyond about 32 busy connections queries only wait inside it; each connection costs it about 10 MB of memory.',
  init: ()=>({mode:'none', apps:4, P:10, rate:1500}),
  fmt: {rate: v=> v.toLocaleString('en')+' requests/s'},
  controls: S=> labSeg('mode','Connections',[['none','New one per request'],['pool','A pool in each app server'],['bouncer','Pools + PgBouncer']],S.mode)
    + labSeg('apps','App servers',[[2,'2'],[4,'4'],[10,'10'],[20,'20']],S.apps)
    + (S.mode!=='none' ? labSeg('P','Pool size per app server',[[2,'2'],[5,'5'],[10,'10'],[25,'25']],S.P) : '')
    + labRange('rate','Traffic', 100, 8000, 100, S.rate, S.rate.toLocaleString('en')+' requests/s'),
  model(S){
    const q = 5, setup = 10, MAX = 100;
    let conns, p95, err = 0, why = '';
    if(S.mode==='none'){
      conns = Math.round(S.rate*(q + setup)/1000); p95 = q + setup;   /* Little's law: average connections open at once */
      if(conns > MAX){ err = 1 - MAX/conns; why = 'too many clients'; }
    } else if(S.mode==='pool'){
      conns = S.apps*S.P;
      const usable = Math.min(conns, MAX), perApp = Math.max(1, Math.floor(usable/S.apps));
      if(conns > MAX) why = 'pools ask for more than 100';
      const r = labMMc(S.rate/S.apps, q/1000, perApp); p95 = r.p95*1000;
      if(r.rho >= 1){ err = 1 - perApp*S.apps/(S.rate*q/1000); why = why || 'pool exhausted'; }
      /* the pools were sized past the limit: a request that finds every connection it holds busy tries to open another,
         and PostgreSQL refuses it, so that share (Erlang C: the chance all are busy) fails instead of waiting */
      if(conns > MAX && !err) err = r.pw;
    } else {
      conns = 40; const r = labMMc(S.rate, q/1000, 40); p95 = r.p95*1000 + .3;
      if(r.rho >= 1){ err = 1 - 40/(S.rate*q/1000); why = 'database at its limit'; }
    }
    const busy = Math.min(conns, S.rate*q/1000 + (S.mode==='none' ? S.rate*setup/1000 : 0));
    return {conns, p95, err: Math.max(0, Math.min(1, err)), why, mem: Math.min(conns, MAX)*10, busy};
  },
  view(S, M){
    const tiles = [];
    for(let i=0;i<Math.min(S.apps, 10);i++) tiles.push([`App ${i+1}`, S.mode==='none' ? 'opens one per request' : `${S.P} connections`, S.mode==='none' ? .2 : Math.min(1, S.rate/S.apps*0.005/Math.max(1,S.P)), M.err ? 'hot' : 'good']);
    return labTiles(tiles, 5)
      + labBars([['Connections to PostgreSQL', Math.min(M.conns, 220), 220, M.conns>100?'bad':'good', labBig(M.conns), 'limit: 100 (max_connections)'], ['Database memory for connections', Math.min(M.mem, 1000), 1000, 'ref', M.mem+' MB']], S.mode==='bouncer' ? 'PgBouncer → 40 real connections' : 'The database side')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Query p95', labMs(M.p95), M.p95<20?'good':M.p95>50?'bad':''], ['Requests failing', labPct(M.err*100), M.err?'bad':'good'], ['Why', M.why || 'nothing is failing'], ['Connections', labBig(M.conns)+' of 100', M.conns>100?'bad':'']],
  say(S, M){
    if(S.mode==='none' && M.err) return `Opening a connection per request needs about **${labBig(M.conns)}** at once, past PostgreSQL's 100: the rest get "sorry, too many clients already". And every request pays 10 ms just to connect.`;
    if(S.mode==='none') return 'Every request pays 10 ms to open a connection before a 5 ms query. A pool removes that.';
    if(S.mode==='pool' && M.conns > 100) return `${S.apps} app servers × ${S.P} = **${M.conns}** connections, but the database allows 100. Autoscaling the app tier just broke the database. Shrink pools or put PgBouncer in between.`;
    if(M.why==='pool exhausted') return `Each pool has ${S.P} connections and they are all busy: requests queue for a connection and some time out. Bigger pools, more app servers, or faster queries.`;
    return `Queries wait **${labMs(M.p95)}** at p95 with ${labBig(M.conns)} connections. Connections are reused, so nobody pays the 10 ms setup.`;
  },
  goals: [
    {text:'Without a pool, push traffic until PostgreSQL refuses connections.', test:(S,M)=> S.mode==='none' && M.err>0, win:'Connections are a limited, expensive resource on the database.'},
    {text:'With pools on **4** app servers, serve **2,000** requests a second with query p95 under **15 ms** and no errors.', test:(S,M)=> S.mode==='pool' && S.apps===4 && S.rate>=2000 && M.err===0 && M.p95<15, win:'Reused connections, and enough of them for the concurrency (Little\'s law: 2,000 × 5 ms = 10 busy at a time).'},
    {text:'Scale to **20** app servers with pools of **10** and break the database.', test:(S,M)=> S.mode==='pool' && S.apps===20 && S.P===10 && M.conns>100, win:'Total connections = app servers × pool size. It grows when you scale out.'},
    {text:'Keep **20** app servers and **4,000** requests a second with no errors.', test:(S,M)=> S.apps===20 && S.rate>=4000 && M.err===0, win:'Either pools small enough that their total stays under the limit, or PgBouncer multiplexing many client connections onto a few real ones.'},
  ],
},
});
