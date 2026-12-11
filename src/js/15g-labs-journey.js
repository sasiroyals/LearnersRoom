/* 15g-labs-journey.js: the lab for "Five request journeys". One request at a time, both directions, timed hop by hop.
   Every figure comes from the model in each journey's `note`; the assumptions are stated there, never random. */

/* one row of the timeline: [direction, what, start ms, length ms, colour, off the reply path?] */
import { esc } from './00-core.js';
import { LABS, labMs, labSeg } from './15-labs.js';
import { labBig, labMsF } from './15a-labs-web.js';
import { labNote, labPct } from './15f-labs-found.js';
export function jrGantt(rows, title){
  const end = Math.max(1, ...rows.map(r=> r[2] + r[3]));
  return `<div class="lx-h">${title}</div><div class="lab-gantt">${rows.map(([dir, name, t, ms, c, off])=>
    `<div class="lg-row${off ? ' skip' : ''}"><span class="lg-name">${dir === 'out' ? '→ ' : dir === 'back' ? '← ' : ''}${esc(name)}${off ? '<small>after the reply: not on the user\'s path</small>' : ''}</span><span class="lg-track"><i class="${c}" style="left:${t/end*100}%;width:${Math.max(ms/end*100, ms ? .8 : 0)}%"></i><b style="left:${Math.min((t+ms)/end*100, 78)}%">${labMsF(ms)}</b></span></div>`).join('')}</div>`
    + `<p class="lx-note"><b>→</b> request on its way in · <b>←</b> response on its way back</p>`;
}
/* lay rows end to end; rows marked `par` start with the previous one */
export function jrChain(list){
  let t = 0, last = 0;
  return list.map(([dir, name, ms, c, off, par])=>{ const s = par ? last : t; last = s; if(!off) t = s + ms; return [dir, name, s, ms, c, off]; });
}

Object.assign(LABS, {
journey: {
  intro: 'Pick a journey and follow one request in and its response back out, hop by hop. Change the settings each journey depends on and watch what the user waits for, what the servers do, and what can go wrong.',
  notes: {
    read: 'Model: the phone is one round trip from our region; a CDN edge is assumed 20 ms away (or the full round trip when the CDN is off). Load balancer 0.5 ms each way, API work 2 ms, cache read 0.5 ms, database query 4 ms. A miss also writes the answer to the cache after replying. Database reads = 10,000 page views a second × miss rate.',
    write: 'Model: the API writes the order and, with an outbox, an outbox row in the same transaction (commit 4 ms). A dual write publishes to the queue after the commit (2 ms). Assumption, stated: 1 in 10,000 requests dies between the commit and the publish (a crash, a deploy, a broker timeout), at 1,000,000 orders a day. The outbox relay polls every 1 s or 100 ms (event waits half the interval on average); log-based change data capture is taken as 50 ms.',
    async: 'Model: the export takes 3 minutes of worker time; the load balancer closes idle requests after 60 s. With 202 Accepted the request takes the round trip plus 5 ms to store and queue the job. Polling every 5 s finds the result 2.5 s late on average; a push arrives half a round trip after the job ends. Status checks a second = 1,000 jobs running ÷ poll interval.',
    realtime: 'Model: 100,000 people online, each receiving a message about once a minute. Polling every 5 s finds a message 2.5 s late on average and costs 100,000 ÷ 5 = 20,000 requests a second, nearly all empty. Long polling and WebSockets deliver in half a round trip plus 5 ms of server work; long polling then re-opens a request (one per message), a WebSocket holds one connection per person.',
    failed: 'Model: the payment provider answers in 300 ms. When it is slow, a call hangs with a chance of 20%, independently each try; when down, every call fails after the timeout. Without our own timeout the phone gives up at 30 s. Retries back off 100 ms, then 200 ms. Assumption, stated: half of the calls that time out were in fact charged, so a retry without an idempotency key charges twice. The breaker opens after 5 failures in a row and then fails in 1 ms.',
  },
  init: ()=>({j:'read', rtt:80, cdn:true, hit:.8, pub:'dual', relay:'poll1s', mode:'wait', notify:'poll', rt:'poll', prov:'slow', to:0, retry:0, key:false, breaker:false}),
  controls(S){
    let h = labSeg('j','Journey',[['read','Read: open a product'],['write','Write: place an order'],['async','Async: export my data'],['realtime','Real-time: a chat message'],['failed','Failed: the payment provider struggles']],S.j)
      + labSeg('rtt','Round trip to the user',[[20,'20 ms (near)'],[80,'80 ms'],[200,'200 ms (far, mobile)']],S.rtt);
    if(S.j==='read') h += labSeg('cdn','CDN for the page files',[[true,'On'],[false,'Off']],S.cdn) + labSeg('hit','Cache hit rate',[[0,'No cache'],[.8,'80%'],[.95,'95%']],S.hit);
    if(S.j==='write') h += labSeg('pub','Publishing the OrderPlaced event',[['dual','After the commit (dual write)'],['outbox','Transactional outbox']],S.pub)
      + (S.pub==='outbox' ? labSeg('relay','Outbox relay',[['poll1s','Polls every 1 s'],['poll100','Polls every 100 ms'],['cdc','Reads the commit log (CDC)']],S.relay) : '');
    if(S.j==='async') h += labSeg('mode','How the request is answered',[['wait','Hold it open until done'],['accept','202 Accepted + job ID']],S.mode)
      + (S.mode==='accept' ? labSeg('notify','How the user learns it is done',[['poll','Polls every 5 s'],['push','A push or WebSocket message']],S.notify) : '');
    if(S.j==='realtime') h += labSeg('rt','How messages reach the phone',[['poll','Poll every 5 s'],['long','Long polling'],['ws','WebSocket']],S.rt);
    if(S.j==='failed') h += labSeg('prov','Payment provider',[['ok','Healthy'],['slow','Slow: 20% of calls hang'],['down','Down']],S.prov)
      + labSeg('to','Our timeout',[[0,'None'],[2000,'2 s'],[1000,'1 s']],S.to)
      + labSeg('retry','Retries',[[0,'0'],[1,'1'],[2,'2']],S.retry)
      + labSeg('key','Idempotency key',[[false,'Off'],[true,'On']],S.key)
      + labSeg('breaker','Circuit breaker',[[false,'Off'],[true,'On']],S.breaker);
    return h;
  },
  model(S){
    const half = S.rtt/2, M = {rows:[]};
    if(S.j==='read'){
      const edge = S.cdn ? Math.min(20, S.rtt) : S.rtt, miss = 1 - S.hit;
      const files = [['out','Page files from the ' + (S.cdn ? 'CDN edge' : 'origin'), edge/2, 'wf-net'], ['back','Files back to the phone', edge/2, 'wf-net']];
      const api = (hit)=> [['out','Phone to load balancer', half, 'wf-net'], ['out','Load balancer to API', .5, 'wf-dc'], ['', 'API checks the request', 2, 'wf-dc'],
        ['out','API asks the cache', .25, 'wf-mem'], ['back', hit ? 'Cache hit: the product' : 'Cache miss', .25, 'wf-mem'],
        ...(hit ? [] : [['out','Query the database', 2, 'wf-disk'], ['back','Rows come back', 2, 'wf-disk']]),
        ['back','API reply to load balancer', .5, 'wf-dc'], ['back','Load balancer to the phone', half, 'wf-net'],
        ...(hit ? [] : [['out','Write the answer to the cache', .5, 'wf-mem', true]])];
      const sum = r=> r.filter(x=>!x[4]).reduce((a, x)=> a + x[2], 0);
      M.hitT = sum(api(true)); M.missT = sum(api(false)); M.avg = S.hit ? S.hit*M.hitT + miss*M.missT : M.missT;
      M.files = edge; M.dbReads = 10000*miss;
      M.rows = jrChain(api(S.hit < .5 ? false : true)); M.fileRows = jrChain(files);
      M.title = S.hit < .5 ? 'One page view, cache miss' : 'One page view, cache hit (a miss adds the database)';
    }
    if(S.j==='write'){
      const dual = S.pub==='dual', relay = {poll1s:500, poll100:50, cdc:50}[S.relay];
      M.rows = jrChain([['out','Phone to load balancer', half, 'wf-net'], ['out','Load balancer to API', .5, 'wf-dc'], ['', 'API validates the order', 2, 'wf-dc'],
        ['out', dual ? 'BEGIN; INSERT order; COMMIT' : 'BEGIN; INSERT order; INSERT outbox row; COMMIT', 4, 'wf-disk'], ['back','Committed', .2, 'wf-disk'],
        ...(dual ? [['out','Publish OrderPlaced to the queue', 2, 'wf-mem']] : []),
        ['back','201 Created to load balancer', .5, 'wf-dc'], ['back','Load balancer to the phone', half, 'wf-net'],
        ...(dual ? [] : [['out', S.relay==='cdc' ? 'CDC reads the commit and publishes' : 'Relay finds the row and publishes', relay, 'wf-mem', true]])]);
      M.reply = M.rows.filter(r=>!r[5]).reduce((a, r)=> Math.max(a, r[2] + r[3]), 0);
      M.lost = dual ? 1e6/1e4 : 0; M.lag = dual ? 0 : relay; M.dupes = !dual;
      M.title = 'Place an order';
    }
    if(S.j==='async'){
      const job = 180000;
      if(S.mode==='wait'){ M.fail = true; M.reply = 60000; M.known = Infinity; M.held = 60000;
        M.rows = jrChain([['out','Phone to load balancer', half, 'wf-net'], ['', 'API builds the export (blocking)', 60000, 'wf-dc'], ['back','Load balancer closes the request at 60 s: 504', half, 'wf-net']]); }
      else { const late = S.notify==='poll' ? 2500 : half; M.fail = false; M.reply = S.rtt + 5; M.known = job + late; M.held = 5; M.polls = S.notify==='poll' ? 1000/5 : 0;
        M.rows = jrChain([['out','Phone to load balancer', half, 'wf-net'], ['out','API stores the job and queues it', 5, 'wf-dc'], ['back','202 Accepted, job 77', half, 'wf-net'],
          ['', 'A worker exports (3 minutes)', job, 'wf-dc', true], ['back', S.notify==='poll' ? 'The next status poll sees "done"' : 'Push: your export is ready', late, 'wf-net', true]]); }
      M.title = 'Export my data';
    }
    if(S.j==='realtime'){
      const users = 1e5;
      if(S.rt==='poll'){ M.lat = 2500 + S.rtt; M.reqs = users/5; M.conns = 0; }
      else if(S.rt==='long'){ M.lat = half + 5; M.reqs = users/60; M.conns = users; }
      else { M.lat = half + 5; M.reqs = 0; M.conns = users; }
      M.rows = jrChain([['out','Asha sends "on my way"', half, 'wf-net'], ['', S.rt==='poll' ? 'Server stores it for Ben' : 'Server stores it and finds Ben\'s connection', 5, 'wf-dc'],
        ...(S.rt==='poll' ? [['', 'Waits for Ben\'s next poll (2.5 s on average)', 2500, 'wf-dev'], ['out','Ben\'s phone polls', half, 'wf-net']] : []),
        ['back', S.rt==='ws' ? 'Pushed down Ben\'s open WebSocket' : S.rt==='long' ? 'Answers Ben\'s waiting request' : 'Poll reply with the message', half, 'wf-net']]);
      M.title = 'Asha to Ben, one message';
    }
    if(S.j==='failed'){
      const hang = S.prov==='slow' ? .2 : S.prov==='down' ? 1 : 0, T = S.to || 30000, tries = S.to ? S.retry + 1 : 1;
      const backoff = [0, 100, 300][tries - 1];
      M.open = S.breaker && S.prov==='down';
      M.ok = M.open ? 0 : 1 - Math.pow(hang, tries);
      M.worst = M.open ? 1 + S.rtt : hang ? (S.to ? tries*T + backoff : T) + S.rtt : 300 + S.rtt;
      /* expected extra charges per 1,000 payments: each retry that follows a timed-out (but charged) try */
      let dup = 0; for(let i = 1; i < tries; i++) dup += Math.pow(hang, i)*.5;
      M.dupes = S.key ? 0 : 1000*dup;
      const rows = [['out','Phone to load balancer', half, 'wf-net'], ['out','API calls the payment provider', .5, 'wf-dc']];
      if(M.open) rows.push(['', 'Breaker open: fail at once', 1, 'wf-dc']);
      else if(!hang) rows.push(['', 'Provider answers', 300, 'wf-dc']);
      else { for(let i = 0; i < tries; i++){ if(i) rows.push(['', `Back off ${[0,100,200][i]} ms`, [0,100,200][i], 'wf-dev']); rows.push(['', S.to ? `Try ${i+1}: no answer, timeout` : 'No answer: the phone gives up at 30 s', T, 'wf-dev']); } }
      rows.push(['back', M.open || (hang===1 && S.to) ? 'Clear error: "payment unavailable, try again shortly"' : hang && !S.to ? 'Nothing comes back; the phone shows an error' : 'Result to the phone', half, 'wf-net']);
      M.rows = jrChain(rows);
      M.title = hang ? 'One payment, worst case' : 'One payment';
    }
    return M;
  },
  view(S, M){
    let h = '';
    if(S.j==='read') h += jrGantt(M.fileRows, 'Page files (CSS, scripts, images)');
    h += jrGantt(M.rows, M.title);
    return h + labNote(this.notes[S.j]);
  },
  nums(S, M){
    if(S.j==='read') return [['API reply, average', labMsF(M.avg)], ['On a cache miss', labMsF(M.missT)], ['Database reads at 10,000 views/s', labBig(M.dbReads)+' /s', M.dbReads>1000?'bad':'good'], ['Page files', labMs(M.files), S.cdn?'good':'bad']];
    if(S.j==='write') return [['User waits', labMsF(M.reply)], ['Orders a day with no event', labBig(M.lost), M.lost?'bad':'good'], ['Event delay after commit', M.lag ? labMs(M.lag) : 'none (sent in the request)'], ['Delivery', M.dupes ? 'at least once' : 'events can be lost', M.dupes?'good':'bad']];
    if(S.j==='async') return [['Request', M.fail ? 'cut at 60 s: fails' : labMs(M.reply), M.fail?'bad':'good'], ['User learns it is done', M.fail ? 'never' : labMs(M.known)], ['Server thread held', labMs(M.held), M.held>1000?'bad':'good'], ['Status checks a second', M.fail ? '-' : labBig(M.polls||0)]];
    if(S.j==='realtime') return [['Message arrives after', labMs(M.lat), M.lat<200?'good':'bad'], ['Requests a second', labBig(M.reqs), M.reqs>5000?'bad':''], ['Connections held open', labBig(M.conns)], ['Empty replies', S.rt==='poll' ? 'about 92%' : 'none']];
    return [['Payments that succeed', labPct(M.ok*100), M.ok>.99?'good':'bad'], ['Worst wait for the user', labMs(M.worst), M.worst<5000?'good':'bad'], ['Double charges per 1,000', labBig(M.dupes), M.dupes?'bad':'good'], ['Breaker', M.open ? 'open: failing fast' : S.breaker ? 'closed' : 'off']];
  },
  say(S, M){
    if(S.j==='read') return S.hit < .5 ? `Every view reaches the database: **${labBig(M.dbReads)}** reads a second. A cache in front answers most of them in under a millisecond.` : `A hit skips the database. At ${labPct(S.hit*100)} hits the database sees **${labBig(M.dbReads)}** reads a second instead of 10,000. Most of the user's wait is the network: ${labMs(S.rtt)} of ${labMsF(M.avg)}.`;
    if(S.j==='write') return S.pub==='dual' ? `The order commits, then a separate publish runs. If the process dies in between, the order exists but no one hears about it: about **${labBig(M.lost)}** orders a day with no email, no stock update.` : `The order and its event commit together, or neither does. A relay publishes the event about ${labMs(M.lag)} later, at least once, so consumers must ignore duplicates.`;
    if(S.j==='async') return S.mode==='wait' ? 'The export takes 3 minutes but the load balancer cuts idle requests at 60 seconds. The user gets an error and the work was wasted.' : S.notify==='poll' ? `The request returns in ${labMs(M.reply)}. Polling every 5 s costs **${labBig(M.polls)}** status checks a second for 1,000 running jobs and finds the result ${labMs(2500)} late on average.` : `The request returns in ${labMs(M.reply)}, and the user hears the moment the job ends.`;
    if(S.j==='realtime') return S.rt==='poll' ? `Polling every 5 seconds costs **${labBig(M.reqs)}** requests a second for 100,000 people, nearly all answering "nothing new", and messages arrive about 2.5 s late.` : S.rt==='long' ? 'Long polling answers a waiting request as soon as a message exists, then the phone opens a new one. Fast, but every message costs a fresh HTTP request.' : 'One open WebSocket per person: messages go down it in half a round trip, with no request per message. The cost is holding 100,000 connections.';
    if(M.open) return 'The breaker has seen the provider fail and now fails at once: users get a clear answer in milliseconds and our threads are not tied up waiting.';
    if(S.prov!=='ok' && !S.to) return 'Without a timeout, a hung call holds the user (and a server thread) until the phone gives up at 30 seconds.';
    if(M.dupes) return `Retries rescue most payments, but some timed-out calls had already charged the card: about **${labBig(M.dupes)}** double charges per 1,000 payments. Send an idempotency key so the provider charges once.`;
    return `${labPct(M.ok*100)} of payments succeed and the worst wait is ${labMs(M.worst)}.`;
  },
  goals: [
    {text:'**Read:** at 10,000 views a second, keep database reads under **1,000** a second.', test:(S,M)=> S.j==='read' && M.dbReads < 1000, win:'A 95% hit rate cuts database reads twentyfold.'},
    {text:'**Write:** with a dual write, see how many orders a day lose their event.', test:(S,M)=> S.j==='write' && M.lost > 0, win:'Two separate writes cannot be atomic: a crash between them loses one.'},
    {text:'**Write:** lose no events and deliver them within **100 ms** of the commit.', test:(S,M)=> S.j==='write' && M.lost===0 && M.lag <= 100, win:'The outbox makes the event part of the transaction; CDC or a fast relay sends it quickly.'},
    {text:'**Async:** get the export to the user without the request failing, and tell them within **1 s** of it finishing.', test:(S,M)=> S.j==='async' && !M.fail && M.known - 180000 < 1000, win:'Accept the job, return at once, and push the result.'},
    {text:'**Real-time:** deliver a message in under **100 ms** at an 80 ms round trip, with no request per message.', test:(S,M)=> S.j==='realtime' && S.rtt===80 && M.lat < 100 && M.reqs===0, win:'A WebSocket keeps the line open, so the server can speak first.'},
    {text:'**Failed:** with the provider slow, get **99%** of payments through, a worst wait under **5 s**, and no double charges.', test:(S,M)=> S.j==='failed' && S.prov==='slow' && M.ok>.99 && M.worst<5000 && M.dupes===0, win:'Short timeouts, a couple of retries with backoff, and an idempotency key.'},
    {text:'**Failed:** with the provider down, answer users in under **300 ms**.', test:(S,M)=> S.j==='failed' && S.prov==='down' && M.worst<300, win:'A circuit breaker turns a slow failure into a fast one.'},
  ],
},
});
