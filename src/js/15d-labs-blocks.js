/* 15d-labs-blocks.js: labs for "Staying up" and "Building blocks": rate limits, idempotency, circuit breakers,
   uploads to object storage, search indexes and unique IDs. */
import { esc } from './00-core.js';
import { LABS, labMs, labSeg, sdClockFmt } from './15-labs.js';
import { labBig, labBtn, labBtns, labBytes } from './15a-labs-web.js';
import { labHash } from './15b-labs-data.js';
export function labCols(hist, max, H){   /* stacked columns per second: [good, bad] */
  const W = 300, n = Math.max(1, hist.length), w = W/30;
  return `<svg viewBox="0 0 ${W} ${H||70}" class="lx-cols-svg" preserveAspectRatio="none" aria-hidden="true">${hist.map(([g,b],i)=>{ const x = W - (n-i)*w, hg = Math.min(1, g/max)*(H||70), hb = Math.min(1, b/max)*(H||70);
    return `<rect x="${x+1}" y="${(H||70)-hg}" width="${w-2}" height="${hg}" class="lx-cg"/><rect x="${x+1}" y="${(H||70)-hg-hb}" width="${w-2}" height="${Math.max(0, Math.min(hb, (H||70)-hg))}" class="lx-cb"/>`; }).join('')}</svg>`;
}

Object.assign(LABS, {
/* ---------- Rate limiting: a token bucket ---------- */
rate: {
  intro: 'Our API can serve **100 requests a second** in total. Pick who is calling and how they are limited. With a **token bucket**, each request spends a token; tokens refill at a steady rate and the bucket holds a burst. One tick is one second.',
  init: ()=>({algo:'none', size:20, refill:10, who:'bot', tokens:20, t:0, hist:[], over:false, botBlocked:false, burstOk:false, userHit:false}),
  controls: S=> labSeg('who','Who is calling',[['steady','A normal user: 5 a second'],['burst','An app that syncs: 30 at once, every 10 s'],['bot','A scraper bot: 200 a second']],S.who)
    + labSeg('algo','Limit',[['none','No limit'],['fixed','10 per second, fixed window'],['bucket','Token bucket']],S.algo)
    + (S.algo==='bucket' ? labSeg('size','Bucket size (burst)',[[1,'1'],[20,'20'],[100,'100']],S.size) + labSeg('refill','Refill',[[2,'2 a second'],[10,'10 a second'],[50,'50 a second']],S.refill) : ''),
  changed(S){ S.tokens = S.size; S.hist = []; },
  dt: 350,
  arrivals(S){ return S.who==='steady' ? 5 : S.who==='bot' ? 200 : (S.t % 10 === 1 ? 30 : 0); },
  tick(S){
    S.t++; const a = this.arrivals(S); let ok;
    if(S.algo==='none') ok = a;
    else if(S.algo==='fixed') ok = Math.min(a, 10);
    else { S.tokens = Math.min(S.size, S.tokens + S.refill); ok = Math.min(a, Math.floor(S.tokens)); S.tokens -= ok; }
    const no = a - ok; S.hist.push([ok, no]); if(S.hist.length > 30) S.hist.shift();
    if(ok > 100) S.over = true;
    if(S.who==='bot' && S.algo!=='none' && ok <= 50 && no/a > .7) S.botBlocked = true;
    if(S.who==='burst' && a===30) S.lastBurst = no===0;
    if(S.who==='burst' && a===30 && no===0 && S.algo==='bucket' && S.refill<=10) S.burstOk = true;
    if(S.who==='steady' && no>0) S.userHit = true;
  },
  model(S){ const H = S.hist.slice(-10), ok = H.reduce((a,h)=>a+h[0],0), no = H.reduce((a,h)=>a+h[1],0), n = Math.max(1, H.length);
    const last = S.hist[S.hist.length-1] || [0,0];
    return {okRate:ok/n, noRate:no/n, share:(ok+no) ? no/(ok+no) : 0, overNow:last[0] > 100}; },
  view(S, M){
    const lvl = S.algo==='bucket' ? S.tokens/S.size : S.algo==='fixed' ? 1 : 1;
    return `<div class="lx-rate"><div class="lx-bucket${S.algo==='bucket'?'':' off'}"><div class="lx-bk"><i style="height:${Math.round(lvl*100)}%"></i></div><b>${S.algo==='bucket' ? `${Math.floor(S.tokens)} of ${S.size} tokens` : S.algo==='fixed' ? '10 per second' : 'no limit'}</b><span>${S.algo==='bucket' ? `+${S.refill} every second` : ''}</span></div>
      <div><div class="lx-h">Each second: <span class="lx-k g">let through</span> <span class="lx-k b">429 Too Many Requests</span></div>${labCols(S.hist, Math.max(40, ...S.hist.map(h=>h[0]+h[1])))}
      <p class="sd-mini">The API can serve 100 a second in total. ${M.overNow ? '<b class="lx-bad">Right now it is overloaded: every user is slowed down.</b>' : ''}</p></div></div>`;
  },
  nums: (S, M)=>[['Let through', labBig(M.okRate)+' / s', M.okRate>100?'bad':''], ['Rejected (429)', labBig(M.noRate)+' / s', M.noRate&&S.who!=='bot'?'bad':''], ['Share rejected', Math.round(M.share*100)+'%'], ['API load', Math.round(M.okRate)+'%', M.okRate>100?'bad':M.okRate<80?'good':'']],
  say(S, M){
    if(S.algo==='none' && S.who==='bot') return 'With no limit, one scraper sends **200** requests a second, twice what the whole API can serve. Every other user is slowed down or gets errors.';
    if(S.who==='bot') return `The bot gets ${labBig(M.okRate)} a second through and **429** for the rest. Normal users are protected.`;
    if(S.who==='burst' && S.algo==='fixed') return 'A fixed 10 per second rejects most of the sync burst, even though the app is harmless on average (3 a second).';
    if(S.who==='burst' && S.algo==='bucket') return S.size>=30 ? 'The bucket saved up tokens while the app was quiet, so the burst of 30 goes straight through. Average use is still capped by the refill rate.' : `The bucket only holds ${S.size} tokens, so part of each burst is rejected. A bigger bucket allows bursts without raising the average.`;
    if(S.who==='steady' && M.noRate) return 'The limit is tighter than what a normal user needs, so real users see errors. Limits must sit above normal use.';
    return 'A normal user stays well inside the limit.';
  },
  goals: [
    {text:'With **no limit**, let the scraper overload the API.', test:S=> S.over, win:'One noisy client can take the whole service down for everyone.'},
    {text:'Stop the scraper: let at most 50 a second through and reject the rest.', test:S=> S.botBlocked, win:'Rejected requests get 429 with a Retry-After header, which costs almost nothing to send.'},
    {text:'Let the syncing app\'s whole **burst of 30** through, while the refill stays at **10** a second or less.', test:S=> S.burstOk, win:'Token buckets allow short bursts but cap the average. That is why most APIs use them.'},
    {text:'Set a limit so tight that even a **normal user** gets 429s.', test:S=> S.userHit, win:'Set limits from real usage, with room above it.'},
  ],
},

/* ---------- Retries and idempotency: pay once, even if the reply is lost ---------- */
idem: {
  intro: 'A shopper pays $40. The network between the app and our payment API is not perfect: sometimes the request is lost on the way, sometimes the **reply** is lost on the way back. The app retries when it hears nothing. Watch how many times the card is charged.',
  init: ()=>({lose:'reply', retry:'on', key:'off', runs:[], charges:0, presses:0, double:false, safe:false, unknown:false, dbl:false}),
  controls: S=> labSeg('lose','What the network loses',[['none','Nothing'],['req','The request'],['reply','The reply']],S.lose)
    + labSeg('retry','App retries after a timeout',[['on','Yes, up to 3 tries'],['off','No']],S.retry)
    + labSeg('key','Idempotency-Key header',[['off','Not sent'],['on','Sent, one key per order']],S.key)
    + labBtns('Pay', labBtn('pay','Pay $40', true, true) + labBtn('double','Double-click Pay') + labBtn('clear','Clear', S.runs.length>0)),
  act: {
    pay(S){ LABS.idem.run(S, false); },
    double(S){ LABS.idem.run(S, true); },
    clear(S){ S.runs = []; S.charges = 0; },
  },
  run(S, dbl){
    const key = 'ord-' + (881 + S.presses), seen = {}, steps = []; let charged = 0, ok = false;
    S.presses++;
    const send = (n, lose)=>{
      if(lose==='req'){ steps.push([n, 'request lost on the way', 'never saw it', 'lost']); return false; }
      if(S.key==='on' && seen[key]){ steps.push([n, 'request arrives', `key ${key} seen before: returns the saved result, no new charge`, 'ok']); return lose!=='reply'; }
      charged++; seen[key] = 1; steps.push([n, 'request arrives', `charges the card $40${S.key==='on' ? `, saves the result under ${key}` : ''}`, 'charge']);
      if(lose==='reply'){ steps.push([n, 'reply lost on the way back', 'the app hears nothing', 'lost']); return false; }
      return true;
    };
    const tries = S.retry==='on' ? 3 : 1;
    for(let i=1;i<=tries && !ok;i++){ ok = send(i, i===1 ? S.lose : 'none'); if(!ok && i<tries) steps.push([i, 'timeout after 2 s', 'the app retries', 'wait']); }
    if(dbl){ steps.push(['2nd click', 'a second request for the same order', '', 'wait']); send('2nd click', 'none'); }
    S.runs.unshift({steps, charged, ok, dbl}); if(S.runs.length>2) S.runs.pop(); S.charges += charged;
    if(charged>1) S.double = true;
    if(S.lose==='reply' && S.retry==='on' && S.key==='on' && charged===1 && ok) S.safe = true;
    if(!ok && charged===1 && S.retry==='off') S.unknown = true;
    if(dbl && S.key==='on' && charged===1) S.dbl = true;
  },
  model: S=>({R:S.runs[0]}),
  view(S, M){
    if(!M.R) return '<div class="lx-race"><p class="sd-mini">Press <b>Pay $40</b> to send the payment.</p></div>';
    const R = M.R;
    return `<div class="lx-race"><div class="lx-h">What happened</div><ol class="lx-tl">${R.steps.map(([n, what, srv, c])=>`<li class="${c==='charge'?'b':'a'} lx-s-${c}"><span class="lx-t">${typeof n==='number' ? 'try '+n : esc(n)}</span><b>${esc(what)}</b><em>${esc(srv)}</em></li>`).join('')}</ol>
      <div class="lx-verdict ${R.charged>1?'bad':R.ok?'good':'bad'}">${R.charged>1 ? `The card was charged ${R.charged} times for one order: $${R.charged*40}.` : R.ok ? 'Charged exactly once, and the app knows it worked.' : R.charged ? 'The card was charged, but the app shows an error. The shopper does not know if they paid.' : 'Nothing was charged and the app shows an error.'}</div></div>`;
  },
  nums: (S, M)=> M.R ? [['Charges for this order', String(M.R.charged), M.R.charged>1?'bad':M.R.charged===1?'good':''], ['App shows', M.R.ok ? 'paid' : 'error', M.R.ok?'good':'bad'], ['Tries sent', String(M.R.steps.filter(s=>s[1]==='request arrives' || s[1]==='request lost on the way').length)], ['Total charged so far', '$'+S.charges*40]] : [['Charges for this order','-'],['App shows','-'],['Tries sent','-'],['Total charged so far','$0']],
  say(S, M){
    if(!M.R) return 'Retries make a flaky network look reliable. But a retry of a payment is only safe if the server can tell it is a repeat.';
    if(M.R.charged>1) return 'The first request **did** charge the card; only the reply was lost. The app could not tell, so it retried, and the server charged again. Retrying a non-idempotent request is dangerous.';
    if(!M.R.ok && M.R.charged) return 'Without retries, a lost reply leaves the shopper unsure: they were charged but see an error, and may pay again by hand.';
    if(S.key==='on') return 'Every retry carries the same **Idempotency-Key**. The server stores the first result under that key and replays it for repeats, so retries are safe.';
    return 'This time nothing went wrong, so the retry question never came up.';
  },
  goals: [
    {text:'Lose the **reply**, with retries and no key, and charge the card **twice**.', test:S=> S.double, win:'A timeout does not mean the request failed. It means you do not know.'},
    {text:'Turn retries **off** and lose the reply: the shopper is charged but sees an error.', test:S=> S.unknown, win:'Not retrying is not safe either; it just moves the problem to the user.'},
    {text:'Lose the reply, with retries **and** an Idempotency-Key, and charge exactly **once**.', test:S=> S.safe, win:'Same key, same result. Retries become safe.'},
    {text:'With the key on, **double-click** Pay and still charge once.', test:S=> S.dbl, win:'The key also protects against impatient users, not just networks.'},
  ],
},

/* ---------- Failover and circuit breakers ---------- */
breaker: {
  intro: 'The product page calls a **recommendations** service. Our web servers have **200 threads** and get **100 page views a second**; each view holds a thread until the page is done. Break the recommendations service and see whether it takes the whole site down with it. One tick is one second.',
  init: ()=>({health:'ok', timeout:30000, retries:0, breaker:'off', fallback:'off', open:false, failFor:0, sinceProbe:0, t:0, dead:false, stayed:false, saved:false, quiet:false, storm:false, hist:[]}),
  controls: S=> labSeg('health','Recommendations service',[['ok','Healthy (50 ms)'],['slow','Slow (5 s)'],['hang','Hangs (never answers)']],S.health)
    + labSeg('timeout','Timeout on the call',[[30000,'None (30 s default)'],[2000,'2 s'],[200,'200 ms']],S.timeout)
    + labSeg('retries','Retries',[[0,'0'],[3,'3']],S.retries)
    + labSeg('breaker','Circuit breaker',[['off','Off'],['on','On']],S.breaker)
    + labSeg('fallback','If recommendations fail',[['off','Show an error page'],['on','Show popular products instead']],S.fallback),
  changed(S, k){ if(k==='breaker' && S.breaker==='off') S.open = false; },
  dt: 400,
  call(S){   /* one call's time and whether it failed */
    if(S.open) return {ms:0, fail:true, calls:0};
    const dep = S.health==='ok' ? 50 : S.health==='slow' ? 5000 : Infinity, tries = 1 + S.retries;
    if(dep <= S.timeout) return {ms:dep, fail:false, calls:1};
    return {ms:S.timeout*tries, fail:true, calls:tries};
  },
  model(S){
    const C = this.call(S), rps = 100, pageMs = 30 + C.ms, threads = rps*pageMs/1000;
    const full = threads > 200, err = full ? 1 - 200/threads : (C.fail && S.fallback==='off' ? 1 : 0);
    return {C, pageMs, threads, full, err, calls:rps*C.calls};
  },
  tick(S){
    S.t++; const M = this.model(S);
    if(S.breaker==='on'){
      if(!S.open){ S.failFor = M.C.fail ? S.failFor+1 : 0; if(S.failFor >= 3){ S.open = true; S.sinceProbe = 0; } }
      else { S.sinceProbe++; if(S.sinceProbe >= 5){ S.sinceProbe = 0; if(S.health==='ok'){ S.open = false; S.failFor = 0; } } }
    }
    const N = this.model(S);
    if(N.full) S.dead = true;
    if(S.health==='hang' && !N.full) S.stayed = true;
    if(S.health!=='ok' && N.err===0) S.saved = true;
    if(S.health!=='ok' && S.open && N.calls<=1) S.quiet = true;
    if(N.calls >= 400) S.storm = true;
    S.hist.push([Math.round((1-N.err)*100), Math.round(N.err*100)]); if(S.hist.length>30) S.hist.shift();
  },
  view(S, M){
    const st = S.breaker==='off' ? 'no breaker' : S.open ? 'OPEN: calls skipped' : 'closed: calls go through';
    return `<div class="lx-brk"><div class="lx-brk-row">
      <div class="lx-q-box"><b>Web servers</b><div class="lx-bk lx-bk-w"><i style="width:${Math.min(100, M.threads/2)}%" class="${M.full?'hot':''}"></i></div><span>${Math.round(Math.min(M.threads, 999)).toLocaleString('en')}${M.threads>999?'+':''} of 200 threads busy</span></div>
      <div class="lx-breaker ${S.breaker==='off'?'none':S.open?'open':'closed'}"><i></i><span>${st}</span></div>
      <div class="lx-q-box ${S.health==='ok'?'':'bad'}"><b>Recommendations</b><span>${S.health==='ok' ? 'healthy' : S.health==='slow' ? 'slow: 5 s per call' : 'hanging'}</span><em>${labBig(M.calls)} calls a second</em></div></div>
      <div class="lx-h">Page views each second: <span class="lx-k g">worked</span> <span class="lx-k b">failed</span></div>${labCols(S.hist, 100, 50)}</div>`;
  },
  nums: (S, M)=>[['Page load', labMs(M.pageMs), M.pageMs>1000?'bad':M.pageMs<200?'good':''], ['Failed page views', Math.round(M.err*100)+'%', M.err?'bad':'good'], ['Threads busy', Math.round(M.threads)>999 ? '999+' : String(Math.round(M.threads)), M.full?'bad':''], ['Calls to recommendations', labBig(M.calls)+' / s', M.calls>100?'bad':'']],
  say(S, M){
    if(M.full) return `Each page waits ${labMs(M.pageMs)} for recommendations, so 100 views a second need **${labBig(M.threads)}** threads. There are 200. The whole site stops, even pages that do not need recommendations. Add a **timeout**.`;
    if(M.calls>=400) return '**Retries** turned 100 calls a second into 400 at a service that is already struggling. That is a retry storm; it keeps the service down.';
    if(S.open) return 'The breaker is **open**: we stop calling a service we know is failing, answer instantly with the fallback, and try one call every 5 seconds to see if it is back.';
    if(M.C.fail && S.fallback==='off') return 'The timeout protects our threads, but the page still fails. Recommendations are not essential: show something simpler instead.';
    if(M.C.fail) return `Pages work, using popular products instead. Each page still waits ${labMs(M.C.ms)} for a call that will fail. A circuit breaker skips it.`;
    return 'Everything is healthy. Now make the recommendations service slow, or make it hang.';
  },
  goals: [
    {text:'Make recommendations **hang** with no timeout, and watch the whole site run out of threads.', test:S=> S.dead, win:'One slow dependency without a timeout can take down everything that calls it.'},
    {text:'Keep the site up (threads under 200) while recommendations hang.', test:S=> S.stayed, win:'A timeout caps how long any call can hold a thread.'},
    {text:'Keep **every** page view working while recommendations are broken.', test:S=> S.saved, win:'Graceful degradation: a worse page beats an error page.'},
    {text:'Let a **circuit breaker** open and stop calling the broken service.', test:S=> S.quiet, win:'An open breaker fails fast and gives the service room to recover.'},
    {text:'Turn on **3 retries** against a struggling service and see 400 calls a second.', test:S=> S.storm, win:'Retry with backoff and a budget, or retries become an attack.'},
  ],
},

/* ---------- Object storage: upload straight to storage ---------- */
upload: {
  intro: 'Users upload files from their phones at about **10 MB/s**. Send the bytes **through our API servers**, or give the phone a **presigned URL** so it uploads **straight to object storage**. Then make the network flaky and try big files.',
  init: ()=>({how:'api', size:200e6, users:1000, net:'good', multi:'off'}),
  controls: S=> labSeg('how','Where the bytes go',[['api','Through our API servers'],['direct','Straight to storage (presigned URL)']],S.how)
    + labSeg('size','File size',[[2e6,'2 MB photo'],[200e6,'200 MB video'],[5e9,'5 GB video'],[50e9,'50 GB raw footage']],S.size)
    + labSeg('users','Uploading at the same time',[[10,'10'],[1000,'1,000']],S.users)
    + labSeg('net','Network',[['good','Good'],['flaky','Flaky: drops about once per 3 GB']],S.net)
    + labSeg('multi','Multipart upload (100 MB parts)',[['off','Off: one big request'],['on','On']],S.multi),
  model(S){
    const speed = 10e6, ideal = S.size/speed, tooBig = S.multi==='off' && S.size > 5e9;
    const pGB = S.net==='flaky' ? 1/3 : 0, ok = gb=> Math.exp(-pGB*gb);
    const parts = S.multi==='on' ? Math.ceil(S.size/100e6) : 1, partGB = S.size/1e9/parts;
    const tries = 1/ok(partGB), time = ideal*tries;
    const through = S.how==='api' ? S.users*speed : 0, servers = S.how==='api' ? Math.max(1, Math.ceil(through/125e6 * 1.3)) : 1;
    const held = S.how==='api' ? S.users : 0;
    return {ideal, time, tries, parts, tooBig, through, servers, held};
  },
  view(S, M){
    const thick = (v)=> Math.max(2, Math.min(14, Math.log10(v+1)-4));
    const via = S.how==='api';
    const blocks = S.multi==='on' ? Math.min(50, M.parts) : 0;
    return `<div class="lx-up"><div class="lx-up-row">
      <div class="lx-q-box"><b>${S.users.toLocaleString('en')} phones</b><span>${labBytes(S.size)} each</span></div>
      <div class="lx-pipe"><i style="height:${thick(S.users*10e6)}px"></i><span>${via ? 'bytes go to our servers' : '1. ask for a URL (tiny)'}</span></div>
      <div class="lx-q-box ${via && M.servers>5?'bad':''}"><b>API servers</b><span>${via ? `${labBytes(M.through)}/s passing through` : 'only signs URLs'}</span><em>${via ? `${M.servers} servers just for uploads` : '1 server is plenty'}</em></div>
      <div class="lx-pipe"><i style="height:${thick(S.users*10e6)}px"></i><span>${via ? 'forwarded again' : '2. phone uploads straight here'}</span></div>
      <div class="lx-q-box good"><b>Object storage</b><span>S3, GCS</span><em>scales without limit</em></div></div>
      ${blocks ? `<div class="lx-parts"><span class="sd-mini">${M.parts.toLocaleString('en')} parts, uploaded in parallel; a failed part is retried alone</span><div>${Array.from({length:blocks},(_,i)=>`<i class="${S.net==='flaky' && i%29===7 ? 'retry' : ''}"></i>`).join('')}</div></div>` : ''}</div>`;
  },
  nums: (S, M)=>[['Upload time', M.tooBig ? 'refused' : sdClockFmt(M.time), M.tooBig || M.time>M.ideal*2 ? 'bad' : 'good'], ['Through our servers', labBytes(M.through)+'/s', M.through?'bad':'good'], ['Servers for uploads', String(M.servers), M.servers>5?'bad':''], ['Attempts per piece', M.tooBig ? '-' : M.tries.toFixed(1), M.tries>2?'bad':'']],
  say(S, M){
    if(M.tooBig) return 'A single upload request is limited to **5 GB** in S3. Bigger files must use **multipart upload**.';
    if(S.net==='flaky' && S.multi==='off' && M.tries>1.5) return `On a flaky network, a drop anywhere restarts the whole file. A ${labBytes(S.size)} upload needs about **${M.tries.toFixed(1)}** attempts. Multipart retries only the failed 100 MB part.`;
    if(S.how==='api') return `Every byte crosses our servers twice: in from the phone and out to storage. ${S.users.toLocaleString('en')} uploads at 10 MB/s is **${labBytes(M.through)}/s** and **${M.servers}** servers doing nothing but copying.`;
    return 'Our API only checks the user and signs a short-lived URL. The phone uploads directly to storage, which is built for exactly this.';
  },
  goals: [
    {text:'Send **1,000** video uploads through the API and see how many servers it takes.', test:(S,M)=> S.how==='api' && S.users===1000 && S.size>=200e6 && M.servers>50, win:'API servers make expensive pipes.'},
    {text:'Handle the same uploads with **nothing** passing through our servers.', test:(S,M)=> S.how==='direct' && S.users===1000 && S.size>=200e6, win:'Presigned URLs let clients upload straight to storage, safely and for a limited time.'},
    {text:'Upload **5 GB** on a **flaky** network in under twice the ideal time.', test:(S,M)=> S.size===5e9 && S.net==='flaky' && !M.tooBig && M.time < 2*M.ideal, win:'Multipart: parallel parts, and a failure costs one part, not the whole file.'},
    {text:'Upload **50 GB** of raw footage.', test:(S,M)=> S.size===50e9 && !M.tooBig, win:'Large files must be split into parts; S3 allows up to 10,000 parts.'},
  ],
},

/* ---------- Search: scan vs inverted index ---------- */
search: {
  intro: 'Eight posts, and a search box. Search by **scanning** every post for the text, or with an **inverted index** that maps each word to the posts that contain it. Turn on stemming and ranking, then imagine a billion posts.',
  docs: ['Red running shoes, barely worn', 'Blue shoes for kids', 'I run every morning in my red shoes. Red shoes are the best', 'Shoelace knots explained', 'She runs a shoe shop in Leeds', 'Red dress for a wedding', 'Trail running tips for beginners', 'New shoes! Red, light and fast running shoes'],
  init: ()=>({q:'red shoes', how:'scan', stem:'off', rank:'off', n:8}),
  controls: S=> labSeg('q','Search for',[['red shoes','red shoes'],['running','running'],['shoe','shoe']],S.q)
    + labSeg('how','How',[['scan',"Scan every post (LIKE '%…%')"],['index','Inverted index']],S.how)
    + (S.how==='index' ? labSeg('stem','Stemming (runs, running → run)',[['off','Off'],['on','On']],S.stem) + labSeg('rank','Order results',[['off','By date'],['on','By relevance']],S.rank) : '')
    + labSeg('n','Posts in the database',[[8,'these 8'],[1e6,'1 million'],[1e9,'1 billion']],S.n),
  words: (t, stem)=> t.toLowerCase().match(/[a-z]+/g).map(w=> !stem ? w : w.endsWith('ning') ? w.slice(0,-4) : w.endsWith('ing') ? w.slice(0,-3) : (w.endsWith('s') && !w.endsWith('ss') && w.length>3) ? w.slice(0,-1) : w),
  model(S){
    const stem = S.how==='index' && S.stem==='on', terms = this.words(S.q, stem);
    let hits;
    if(S.how==='scan'){ hits = this.docs.map((d,i)=> d.toLowerCase().includes(S.q) ? {i, score:1} : null).filter(Boolean); }
    else {
      const idx = {}; this.docs.forEach((d,i)=> this.words(d, stem).forEach(w=>{ (idx[w] = idx[w] || {})[i] = (idx[w][i]||0) + 1; }));
      this.idx = idx;
      const lists = terms.map(t=> idx[t] || {});
      hits = this.docs.map((d,i)=> lists.every(l=> l[i]) ? {i, score:lists.reduce((a,l)=> a + l[i]*Math.log(1 + 8/Object.keys(l).length), 0)} : null).filter(Boolean);
      if(S.rank==='on') hits.sort((a,b)=> b.score - a.score);
    }
    const ms = S.how==='scan' ? 0.2 + S.n/10000 : 1 + Math.log10(S.n)*1.5;
    return {terms, hits, ms};
  },
  view(S, M){
    const mark = d=> { let h = esc(d); const ws = S.how==='scan' ? [S.q] : M.terms; if(S.how==='scan') return h.replace(new RegExp(S.q.replace(/[^a-z ]/g,''), 'gi'), m=>`<mark>${m}</mark>`);
      return h.replace(/[A-Za-z]+/g, w=> ws.includes(this.words(w, S.stem==='on')[0]) ? `<mark>${w}</mark>` : w); };
    const idx = S.how==='index' ? `<div class="lx-h">The index, for these words</div><div class="lx-idx">${M.terms.map(t=>`<div><code>${esc(t)}</code><span>${Object.keys((this.idx||{})[t]||{}).map(i=>`<i>post ${+i+1}</i>`).join('') || '<em>no posts</em>'}</span></div>`).join('')}</div>` : `<p class="sd-mini">A scan reads every post and checks whether the exact text <code>${esc(S.q)}</code> appears inside it.</p>`;
    return `<div class="lx-cols"><div>${idx}</div><div><div class="lx-h">${M.hits.length} result${M.hits.length===1?'':'s'}</div><ol class="lx-res">${M.hits.map(h=>`<li><span>post ${h.i+1}</span>${mark(this.docs[h.i])}</li>`).join('') || '<li><em>nothing found</em></li>'}</ol></div></div>`;
  },
  nums: (S, M)=>[['Search time', labMs(M.ms), M.ms>1000?'bad':M.ms<50?'good':''], ['Posts read', S.how==='scan' ? labBig(S.n) : 'only the matches', S.how==='scan' && S.n>1e6?'bad':'good'], ['Results', String(M.hits.length)], ['Top result', M.hits.length ? 'post '+(M.hits[0].i+1) : '-']],
  say(S, M){
    if(S.how==='scan' && S.n>=1e9) return `Scanning **1 billion** posts for a phrase takes about ${labMs(M.ms)}. And it only finds the exact text: \`red shoes\` misses \`Red, light and fast running shoes\`.`;
    if(S.how==='scan') return `A scan finds only the exact characters \`${S.q}\`, so it misses posts where the words are apart, and \`shoe\` even matches \`Shoelace\`.`;
    if(S.stem==='off' && S.q!=='red shoes') return 'The index matches whole words exactly, so `running` misses `run` and `runs`. Turn on **stemming** so they share one entry.';
    if(S.rank==='off' && M.hits.length>1) return 'Results come back in date order. Turn on **ranking**: posts that use rare query words more often score higher.';
    return `The index looks up each word's list of posts and intersects them: about ${labMs(M.ms)} even for ${labBig(S.n)} posts.`;
  },
  goals: [
    {text:'Scan **1 billion** posts and wait more than a minute.', test:(S,M)=> S.how==='scan' && S.n===1e9, win:'`LIKE \'%word%\'` cannot use a normal index: it reads everything.'},
    {text:'Find **red shoes** in 1 billion posts in under **50 ms**.', test:(S,M)=> S.how==='index' && S.n===1e9 && S.q==='red shoes' && M.ms<50, win:'An inverted index jumps straight to the posts for each word.'},
    {text:'Make **running** also find posts that say **run** and **runs**.', test:(S,M)=> S.how==='index' && S.q==='running' && S.stem==='on' && M.hits.length>=4, win:'Stemming maps word forms to one root at index and query time.'},
    {text:'Put the most relevant **red shoes** post first.', test:(S,M)=> S.how==='index' && S.q==='red shoes' && S.rank==='on' && M.hits[0] && M.hits[0].i===2, win:'Relevance scores (like BM25) weigh how often and how rare each word is.'},
  ],
},

/* ---------- Unique ID generation ---------- */
ids: {
  intro: 'Every new post needs an ID that is **unique** across all our servers. Pick a scheme, how many servers create posts, and how many posts a second, and see which properties you get.',
  init: ()=>({how:'auto', servers:4, rate:1e5}),
  controls: S=> labSeg('how','How IDs are made',[['auto','One database counter'],['local','A counter on each server'],['uuid','Random UUID'],['snow','Time + server + sequence (Snowflake)']],S.how)
    + labSeg('servers','Servers creating posts',[[1,'1'],[4,'4'],[64,'64']],S.servers)
    + labSeg('rate','Posts a second',[[1e3,'1,000'],[1e5,'100,000'],[1e6,'1 million']],S.rate),
  sample(S){
    const out = [], t0 = 1733140000000;
    for(let k=0;k<6;k++){ const srv = k % Math.min(2, S.servers), t = t0 + Math.floor(k/2)*3, seq = Math.floor(k/2);
      let id;
      if(S.how==='auto') id = String(10481 + k);
      else if(S.how==='local') id = String(10481 + Math.floor(k/2));
      else if(S.how==='uuid'){ const h = labHash('u'+k+S.servers).toString(16).padStart(8,'0'), h2 = labHash('v'+k).toString(16).padStart(8,'0'); id = `${h}-${h2.slice(0,4)}-4${h2.slice(4,7)}-a${h.slice(1,4)}-${h2}${h.slice(0,4)}`; }
      else id = String((BigInt(t - 1288834974657) << 22n) | (BigInt(srv+1) << 12n) | BigInt(seq));
      out.push({srv:'server '+'ABCD'[srv], id, t:k}); }
    return out;
  },
  model(S){
    const P = {
      auto:  {unique:true, sorted:true, bytes:8, max:20000, coord:'every ID is a database write'},
      local: {unique:S.servers===1, sorted:false, bytes:8, max:Infinity, coord:'none'},
      uuid:  {unique:true, sorted:false, bytes:16, max:Infinity, coord:'none'},
      snow:  {unique:true, sorted:true, bytes:8, max:4096000*S.servers, coord:'only a unique number per server'},
    }[S.how];
    const keeps = S.rate <= P.max, ids = this.sample(S), dup = ids.length - new Set(ids.map(x=>x.id)).size;
    return {...P, keeps, ids, dup};
  },
  view(S, M){
    const snow = S.how==='snow' ? `<div class="lx-bits"><span style="flex:41"><b>41 bits</b> milliseconds since 2010</span><span style="flex:10"><b>10</b> server</span><span style="flex:12"><b>12</b> sequence</span></div>` : '';
    return `<div class="lx-ids">${snow}<div class="lx-h">IDs made in the last few milliseconds</div><ol class="lx-res lx-idl">${M.ids.map(x=>`<li class="${M.ids.filter(y=>y.id===x.id).length>1?'dup':''}"><span>${esc(x.srv)}</span><code>${esc(x.id)}</code></li>`).join('')}</ol>
      <div class="lx-pills"><span class="lx-pill ${M.unique?'good':'bad'}">${M.unique ? 'unique' : 'duplicates!'}</span><span class="lx-pill ${M.sorted?'good':''}">${M.sorted ? 'sorts by time' : 'random order'}</span><span class="lx-pill">${M.bytes} bytes</span><span class="lx-pill ${M.keeps?'good':'bad'}">${M.keeps ? 'keeps up' : 'cannot keep up'}</span></div></div>`;
  },
  nums: (S, M)=>[['Unique', M.unique ? 'yes' : 'no', M.unique?'good':'bad'], ['Sortable by time', M.sorted ? 'yes' : 'no', M.sorted?'good':''], ['Size', M.bytes+' bytes', M.bytes>8?'bad':''], ['Can make', M.max===Infinity ? 'no limit' : labBig(M.max)+' / s', M.keeps?'good':'bad']],
  say(S, M){
    if(!M.unique) return 'Each server counts from the same start, so two servers hand out the **same** ID. Uniqueness needs coordination, randomness, or a server number inside the ID.';
    if(!M.keeps) return `A single database counter is simple and ordered, but every ID is a write to one machine, which tops out around ${labBig(M.max)} a second, and is a single point of failure.`;
    if(S.how==='uuid') return '128 random bits: unique without asking anyone. But they are 16 bytes and random, so new rows land all over the index instead of at the end, which slows inserts.';
    if(S.how==='snow') return 'Time first, then the server, then a counter: unique without coordination, 8 bytes, and roughly sorted by time, so the newest posts are next to each other in the index.';
    return 'With one database and modest traffic, a counter is the simplest correct choice.';
  },
  goals: [
    {text:'Give each of **4+** servers its own counter and get **duplicate** IDs.', test:(S,M)=> S.how==='local' && S.servers>=4, win:'Counters only work when one place hands them out.'},
    {text:'Ask one database counter for **1 million** IDs a second.', test:(S,M)=> S.how==='auto' && S.rate===1e6, win:'A single counter is a bottleneck and a single point of failure.'},
    {text:'Make unique IDs on 64 servers with **no coordination** at all.', test:(S,M)=> S.how==='uuid' && S.servers===64, win:'Random UUIDs: no coordination, at the cost of size and order.'},
    {text:'Get IDs that are unique, **8 bytes**, sorted by time, at **1 million** a second on 64 servers.', test:(S,M)=> S.how==='snow' && S.rate===1e6 && S.servers===64, win:'Snowflake-style IDs are what Twitter, Discord and Instagram use.'},
  ],
},
});
