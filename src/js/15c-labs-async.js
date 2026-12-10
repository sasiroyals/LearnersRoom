/* 15c-labs-async.js: labs for "Moving work around": queues, event streams and real-time updates. */
import { esc } from './00-core.js';
import { LABS, labMs, labSeg, sdClockFmt } from './15-labs.js';
import { labBig, labBtn, labBtns, labRange } from './15a-labs-web.js';
export function labSpark(vals, max, cls){
  const W = 300, H = 50, mx = max || Math.max(1, ...vals), n = Math.max(2, vals.length);
  const pts = vals.map((v,i)=> `${(i/(n-1)*W).toFixed(1)},${(H - Math.min(1, v/mx)*(H-4) - 2).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="pl-spark lx-spark ${cls||''}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
}

Object.assign(LABS, {
/* ---------- Message queues: absorb a spike ---------- */
queue: {
  intro: 'Every order needs a receipt email and a PDF invoice, about **100 ms** of work each. Do that work inside the web request, or put a job on a queue for workers. Each worker does **10 jobs a second**. Press **Sale starts!** for a 10-second spike of five times the traffic. One tick here is one second.',
  init: ()=>({mode:'sync', rate:100, workers:12, spike:0, t:0, depth:0, lost:0, done:0, hist:[], sawBig:false, drained:false, spikeLost:-1, rodeOut:false, lostSync:0}),
  fmt: {rate: v=> v+' orders a second'},
  controls(S){ return labSeg('mode','Where the slow work happens',[['sync','Inside the web request'],['queue','On a queue, by workers']],S.mode)
    + labRange('rate','Orders a second', 10, 400, 10, S.rate, this.fmt.rate(S.rate))
    + labBtns(S.mode==='sync' ? 'Web server threads (10 orders a second each)' : 'Workers (10 jobs a second each)', labBtn('minus','Remove one', S.workers>1) + `<span class="lab-count"><b>${S.workers}</b></span>` + labBtn('plus','Add one', S.workers<60) + labBtn('plus5','Add 5', S.workers<56))
    + labBtns('Traffic', labBtn('spike', S.spike ? `Sale on: ${S.spike} s left` : 'Sale starts! (5× for 10 s)', !S.spike, true)); },
  changed(S){ S.spikeLost = -1; },
  act: {
    plus(S){ S.workers = Math.min(60, S.workers+1); }, plus5(S){ S.workers = Math.min(60, S.workers+5); }, minus(S){ S.workers = Math.max(1, S.workers-1); },
    spike(S){ S.spike = 10; S.spikeLost = S.mode==='queue' ? S.lost : -1; },
  },
  dt: 400,
  tick(S){
    S.t++; const inRate = S.rate * (S.spike ? 5 : 1), cap = S.workers*10;
    if(S.mode==='sync'){ const drop = Math.max(0, inRate - cap); S.lost += drop; S.lostSync += drop; S.done += inRate - drop; S.depth = 0; }
    else { S.depth += inRate; const did = Math.min(S.depth, cap); S.depth -= did; S.done += did; if(S.depth > 100000){ S.lost += S.depth - 100000; S.depth = 100000; } }
    if(S.depth >= 1000) S.sawBig = true;
    if(S.sawBig && S.depth===0 && S.mode==='queue') S.drained = true;
    if(S.spike){ S.spike--; if(!S.spike && S.mode==='queue' && S.spikeLost>=0 && S.lost===S.spikeLost) S.rodeOut = true; }
    S.hist.push(S.depth); if(S.hist.length > 60) S.hist.shift();
  },
  model(S){
    const inRate = S.rate * (S.spike ? 5 : 1), cap = S.workers*10;
    const wait = S.mode==='queue' ? S.depth / cap : 0, resp = S.mode==='queue' ? 15 : inRate > cap ? 30000 : 120;
    return {inRate, cap, wait, resp, busy:Math.min(1, inRate/cap)};
  },
  view(S, M){
    const blocks = Math.min(48, Math.ceil(Math.log10(S.depth+1)*12));
    const w = Array.from({length:Math.min(S.workers, 30)}, (_,i)=> `<i class="${i < Math.round(M.busy*Math.min(S.workers,30)) ? 'on' : ''}"></i>`).join('');
    return `<div class="lx-q"><div class="lx-q-row">
      <div class="lx-q-box"><b>Web servers</b><span>${labBig(M.inRate)} orders/s in</span><em>${S.mode==='queue' ? 'reply in 15 ms' : M.inRate>M.cap ? 'overloaded: timeouts' : 'reply in about 120 ms'}</em></div>
      ${S.mode==='queue' ? `<div class="lx-q-tube"><div>${Array.from({length:blocks},()=>'<i></i>').join('')}</div><span>${labBig(S.depth)} jobs waiting</span></div>` : `<div class="lx-q-tube none"><span>no queue: the user waits while the work is done</span></div>`}
      <div class="lx-q-box"><b>${S.mode==='queue' ? 'Workers' : 'Threads'} × ${S.workers}</b><div class="lx-q-w">${w}</div><em>${labBig(M.cap)} a second</em></div></div>
      <div class="lx-h">Jobs waiting, last 60 seconds</div>${labSpark(S.hist, Math.max(100, ...S.hist), S.depth>1000 ? 'warn' : 'good')}</div>`;
  },
  nums: (S, M)=>[['Order page replies in', labMs(M.resp), M.resp>1000?'bad':M.resp<100?'good':''], ['Oldest job waits', S.mode==='queue' ? sdClockFmt(M.wait) : '-', M.wait>10?'bad':''], ['Orders lost', labBig(S.lost), S.lost?'bad':'good'], ['Jobs done', labBig(S.done)]],
  say(S, M){
    if(S.mode==='sync' && M.inRate > M.cap) return `**${labBig(M.inRate - M.cap)}** orders a second arrive with no thread free to do their 100 ms of work. Those users get timeouts and the orders are lost.`;
    if(S.mode==='sync') return 'Each buyer waits while their email and PDF are made. It works until traffic passes what the threads can do. Try the sale.';
    if(S.depth > 0 && M.inRate > M.cap) return `The queue is soaking up the spike: buyers still get a reply in 15 ms, and **${labBig(S.depth)}** jobs wait their turn. Nothing is lost.`;
    if(S.depth > 0) return `Workers are draining the backlog at ${labBig(M.cap - M.inRate)} jobs a second beyond new arrivals: about **${sdClockFmt(S.depth/Math.max(1, M.cap - M.inRate))}** to empty.`;
    return 'Workers keep up. Buyers get an instant reply and the email arrives a moment later.';
  },
  goals: [
    {text:'Without a queue, start the sale and lose orders.', test:S=> S.lostSync>0, win:'Slow work inside the request means a spike turns straight into errors.'},
    {text:'With a queue, ride out a whole sale with **zero** lost orders.', test:S=> S.rodeOut, win:'The queue is a buffer: it takes the spike and workers catch up after.'},
    {text:'Let **1,000+** jobs pile up, then drain the queue back to zero.', test:S=> S.drained, win:'Backlogs are fine if workers can catch up before users notice.'},
    {text:'At **200** orders a second, keep the wait under **2 s** with at most **25** workers.', test:(S,M)=> S.mode==='queue' && S.rate>=200 && !S.spike && S.workers<=25 && M.wait<2 && S.workers*10>=S.rate, win:'Size workers for the average plus headroom; the queue covers the peaks.'},
  ],
},

/* ---------- Pub/sub and event streams: partitions, groups, lag ---------- */
stream: {
  intro: 'An **orders** topic gets a stream of events. Several services each read every event, as their own **consumer group**. Inside a group, each partition is read by one consumer. Watch each group\'s **lag** (events not yet read) as you change partitions, consumers and traffic. One tick is one second.',
  groups: {email:{name:'Email', per:1000}, analytics:{name:'Analytics', per:300}, stock:{name:'Stock', per:800}, fraud:{name:'Fraud check', per:600}},
  init: ()=>({parts:4, rate:3000, c:{email:2, analytics:4, stock:4, fraud:6}, lag:{email:0, analytics:0, stock:0, fraud:0}, fraud:false, replayed:false, caught:false, t:0, behind:false}),
  fmt: {rate: v=> v.toLocaleString('en')+' orders a second'},
  controls(S){ const opts = [[1,'1'],[2,'2'],[4,'4'],[8,'8'],[12,'12'],[16,'16']];
    return labSeg('parts','Partitions in the topic',opts,S.parts) + labRange('rate','Events in', 500, 6000, 500, S.rate, this.fmt.rate(S.rate))
      + Object.entries(this.groups).filter(([k])=> k!=='fraud' || S.fraud).map(([k,g])=> labSeg('c_'+k, `${g.name} consumers (${g.per.toLocaleString('en')}/s each)`, opts, S.c[k])).join('')
      + labBtns('Change', labBtn('fraud','Add a fraud-check service', !S.fraud) + labBtn('replay','Replay analytics: last minute again', true)); },
  changed(S, key){ if(key.startsWith('c_')){ S.c[key.slice(2)] = S[key]; } },
  act: {
    fraud(S){ S.fraud = true; },
    replay(S){ S.lag.analytics += S.rate*60; S.replayed = true; S.caught = false; },
  },
  dt: 300,
  live(S){ return Object.keys(this.groups).filter(k=> k!=='fraud' || S.fraud); },
  tick(S){ S.t++; this.live(S).forEach(k=>{ const cap = Math.min(S.c[k], S.parts)*this.groups[k].per; S.lag[k] = Math.max(0, S.lag[k] + S.rate - cap); });
    if(S.lag.analytics > 10000) S.behind = true;
    if(S.replayed && S.lag.analytics===0) S.caught = true; },
  model(S){
    const G = this.live(S).map(k=>{ const g = this.groups[k], active = Math.min(S.c[k], S.parts), cap = active*g.per; return {k, name:g.name, n:S.c[k], active, idle:S.c[k]-active, cap, lag:S.lag[k], ok:cap>=S.rate}; });
    const worst = G.reduce((a,g)=> g.lag > a.lag ? g : a, G[0]);
    return {G, worst, idle:G.reduce((a,g)=>a+g.idle, 0), allOk:G.every(g=>g.ok && g.lag===0)};
  },
  view(S, M){
    const parts = Array.from({length:S.parts}, (_,i)=>`<span>P${i}</span>`).join('');
    return `<div class="lx-stream"><div class="lx-topic"><b>orders topic</b><div>${parts}</div><em>${S.rate.toLocaleString('en')} events a second, kept for 7 days</em></div>
      <div class="lx-groups">${M.G.map(g=>`<div class="lx-grp${g.lag>0?' behind':''}"><b>${esc(g.name)}</b><div class="lx-cons">${Array.from({length:g.n},(_,i)=>`<i class="${i<g.active?'on':'idle'}" title="${i<g.active?'reading':'idle: no partition left'}"></i>`).join('')}</div>
        <span>${g.active} reading${g.idle ? `, <b>${g.idle} idle</b>` : ''} · ${g.cap.toLocaleString('en')}/s</span><em>lag ${labBig(g.lag)}</em></div>`).join('')}</div></div>`;
  },
  nums: (S, M)=>[['Events in', S.rate.toLocaleString('en')+' / s'], ['Worst lag', `${labBig(M.worst.lag)} (${M.worst.name})`, M.worst.lag>0?'bad':'good'], ['Idle consumers', String(M.idle), M.idle?'bad':''], ['Listeners', String(M.G.length)]],
  say(S, M){
    const slow = M.G.find(g=>!g.ok);
    if(M.idle) return `A group has more consumers than partitions, so **${M.idle}** sit idle. Within a group, one partition is read by only one consumer: partitions cap your parallelism.`;
    if(slow) return `**${slow.name}** reads ${slow.cap.toLocaleString('en')} a second but ${S.rate.toLocaleString('en')} arrive, so its lag grows. Add consumers${slow.active>=S.parts ? ', and since every partition is taken, add partitions first' : ''}.`;
    if(M.worst.lag>0) return `${M.worst.name} is catching up on ${labBig(M.worst.lag)} events. The log keeps them, so nothing is lost while it is behind.`;
    return 'Every group keeps up. Each one gets every event, at its own pace, without the producer knowing who listens.';
  },
  goals: [
    {text:'Add a **new listener** without touching the producer.', test:S=> S.fraud, win:'Producers publish once; any number of groups subscribe.'},
    {text:'Let **analytics** fall more than **10,000** events behind.', test:S=> S.behind, win:'A slow consumer only delays itself. Email and stock carry on.'},
    {text:'Give a group more consumers than partitions and see one sit **idle**.', test:(S,M)=> M.idle>0, win:'Partitions are the unit of parallelism in a consumer group.'},
    {text:'At **3,000** events a second, get every group to keep up with **zero** lag.', test:(S,M)=> S.rate>=3000 && M.allOk, win:'Analytics needs 10 consumers, so the topic needs at least 10 partitions.'},
    {text:'**Replay** the last minute for analytics and catch up again.', test:S=> S.caught, win:'Unlike a queue, a log keeps events after they are read, so you can reprocess them.'},
  ],
},

/* ---------- Real-time updates: polling, long polling, SSE, WebSockets ---------- */
realtime: {
  intro: 'Users need to see new data quickly: a score changes, a message arrives. Pick how the browser finds out, how many users, and how often data changes. The timeline shows 10 seconds for one user: when data appeared on the server, and when the user saw it.',
  init: ()=>({how:'poll', every:5, users:1e5, msgs:2, app:'scores'}),
  controls: S=> labSeg('app','What it is for',[['scores','Live scores (server to user)'],['chat','Chat (both ways)']],S.app)
    + labSeg('how','How the browser finds out',[['poll','Polling'],['long','Long polling'],['sse','Server-sent events'],['ws','WebSocket']],S.how)
    + (S.how==='poll' ? labSeg('every','Ask every',[[1,'1 s'],[5,'5 s'],[30,'30 s']],S.every) : '')
    + labSeg('users','Users online',[[1e3,'1,000'],[1e5,'100,000'],[1e6,'1 million']],S.users)
    + labSeg('msgs','New data per user',[[0.1,'1 every 10 min'],[2,'2 a minute'],[30,'1 every 2 s']],S.msgs),
  model(S){
    const perSec = S.msgs/60, U = S.users;
    let req, delay, conns, useful;
    if(S.how==='poll'){ req = U/S.every; delay = S.every/2*1000; conns = 0; useful = Math.min(1, perSec*S.every); }
    else if(S.how==='long'){ req = U*(perSec + 1/30); delay = 60; conns = U; useful = perSec/(perSec + 1/30); }
    else { req = U/3600; delay = 30; conns = U; useful = 1; }
    const pushes = S.how==='sse' || S.how==='ws' ? U*perSec : 0;
    const servers = Math.max(1, Math.ceil(Math.max(req/10000, conns/50000, pushes/50000)));
    const bytes = S.how==='poll' || S.how==='long' ? req*800 : pushes*60;
    const twoWay = S.how==='ws' || S.how==='poll' || S.how==='long';
    return {req, delay, conns, useful, servers, bytes, twoWay};
  },
  view(S, M){
    const W = 600, x = t=> 20 + t/10*(W-40), ev = S.msgs>=30 ? [.7,2.7,4.7,6.7,8.7] : [3.2];
    const got = t=> S.how==='poll' ? Math.ceil(t/S.every+1e-9)*S.every : t + M.delay/1000;
    let g = `<line x1="20" y1="34" x2="${W-20}" y2="34" class="lx-lane"/><line x1="20" y1="104" x2="${W-20}" y2="104" class="lx-lane"/>`;
    g += `<text x="20" y="20" class="lx-tt">On the server: new data</text><text x="20" y="132" class="lx-tt">In the browser</text>`;
    if(S.how==='poll') for(let t=S.every; t<=10; t+=S.every){ const full = ev.some(e=> e<=t && e>t-S.every); g += `<line x1="${x(t)}" y1="104" x2="${x(t)}" y2="44" class="lx-req${full?'':' empty'}"/><circle cx="${x(t)}" cy="104" r="4" class="lx-ask${full?'':' empty'}"/>`; }
    else g += `<rect x="20" y="62" width="${W-40}" height="12" rx="6" class="lx-conn${S.how==='long'?' long':''}"/><text x="${W/2}" y="57" text-anchor="middle" class="lx-tt">${S.how==='long' ? 'a request held open, re-sent after each answer' : S.how==='ws' ? 'one open WebSocket, both directions' : 'one open HTTP response, server to browser'}</text>`;
    ev.forEach(e=>{ const r = got(e); g += `<circle cx="${x(e)}" cy="34" r="6" class="lx-ev-dot"/>`; if(r<=10) g += `<line x1="${x(e)}" y1="40" x2="${x(r)}" y2="98" class="lx-deliver"/><circle cx="${x(r)}" cy="104" r="6" class="lx-got"/>`; });
    for(let t=0;t<=10;t+=2) g += `<text x="${x(t)}" y="150" text-anchor="middle" class="lx-tt">${t} s</text>`;
    return `<div class="lx-rt"><svg viewBox="0 0 ${W} 160" role="img" aria-label="Ten seconds of one user's updates">${g}</svg>
      <div class="lx-pills"><span class="lx-pill">${M.twoWay ? (S.how==='ws' ? 'two-way on one connection' : 'browser sends with normal requests') : 'server to browser only'}</span><span class="lx-pill">${S.how==='ws' ? 'needs a WebSocket-aware load balancer' : 'plain HTTP'}</span>${S.how==='poll' ? `<span class="lx-pill ${M.useful<.5?'bad':''}">${Math.round((1-M.useful)*100)}% of replies are empty</span>` : ''}</div></div>`;
  },
  nums: (S, M)=>[['Delay before the user sees it', labMs(M.delay), M.delay<=100?'good':M.delay>1000?'bad':''], ['Requests to our servers', labBig(M.req)+' / s', M.req>100000?'bad':''], ['Connections held open', labBig(M.conns)], ['Servers needed', labBig(M.servers)]],
  say(S, M){
    if(S.how==='poll' && M.useful<.5) return `Every user asks every ${S.every} s, but new data is rare, so **${Math.round((1-M.useful)*100)}%** of the ${labBig(M.req)} requests a second come back empty. And the user waits ${labMs(M.delay)} on average.`;
    if(S.how==='poll') return 'Polling is simple and works through any proxy. It trades delay for requests: ask more often to see data sooner.';
    if(S.how==='long') return 'Each request waits on the server until there is news, then the browser asks again. Fast delivery with plain HTTP, but every message costs a new request.';
    if(S.how==='sse') return `One open response streams events to the browser: about ${labMs(M.delay)} delay, almost no wasted requests. One-way: the browser still sends with normal requests.`;
    return `One open connection carries messages both ways in a few bytes each. ${labBig(M.conns)} open connections need about ${labBig(M.servers)} servers, and something to tell each server which users it holds.`;
  },
  goals: [
    {text:'Poll every **1 s** with **1 million** users and see over **500,000** requests a second.', test:(S,M)=> S.how==='poll' && S.every===1 && S.users===1e6 && M.req>500000, win:'Polling cost grows with users × how often they ask, even when nothing changes.'},
    {text:'Send **live scores** to **1 million** users within **100 ms**, using plain HTTP.', test:(S,M)=> S.app==='scores' && S.users===1e6 && (S.how==='sse' || S.how==='long') && M.delay<=100, win:'Server-sent events are the simplest fit for one-way pushes.'},
    {text:'For **chat**, deliver both ways within **100 ms** on one connection.', test:(S,M)=> S.app==='chat' && S.how==='ws' && M.delay<=100, win:'WebSockets suit two-way, chatty traffic.'},
    {text:'For **1,000** users with data **once every 10 minutes**, find a setup under **100** requests a second with nothing held open.', test:(S,M)=> S.users===1e3 && S.msgs===0.1 && M.req<100 && M.conns===0, win:'When updates are rare and a delay is fine, plain polling is the cheapest choice.'},
  ],
},
});
