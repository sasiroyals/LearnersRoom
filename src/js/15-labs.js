/* 15-labs.js: "Run it yourself" labs for System Design concepts.
   A concept names its lab with `lab = "<kind>"`. Each lab is a small model the student drives with buttons and a slider:
   it shows the result as a picture, a few live numbers, one sentence on what is happening, and goals to reach. */
import { $, esc } from './00-core.js';
import { sdFmt } from './12-design.js';
export const lab = { kind:null, timer:null, st:{}, goals:{} };
export function labStop(){ if(lab.timer){ clearInterval(lab.timer); lab.timer = null; } }
export function labStart(kind){
  labStop();
  const L = LABS[kind], root = $('#sd-playground'); if(!L || !root) return;
  lab.kind = kind;
  if(!lab.st[kind]) lab.st[kind] = L.init();
  if(!lab.goals[kind]) lab.goals[kind] = {};
  root.innerHTML = `<div class="lab lab-k-${kind}"><p class="pl-intro">${sdFmt(L.intro)}</p><div class="lab-ctl" id="lab-ctl"></div>
    <div class="lab-board"><div class="lab-main" id="lab-main"></div><dl class="lab-nums" id="lab-nums"></dl></div>
    <p class="lab-say" id="lab-say" aria-live="polite"></p><div class="pl-goals" id="lab-goals"></div></div>`;
  labControls(); labRender();
  if(L.tick) lab.timer = setInterval(()=>{ if(!document.getElementById('lab-main')) return labStop(); L.tick(lab.st[kind]); labRender(); }, L.dt || 100);
}
/* a row of choices, styled like the language tabs */
export function labSeg(key, label, opts, cur){
  return `<div class="lab-grp"><span class="lab-grp-h">${esc(label)}</span><div class="seg-tabs" role="group" aria-label="${esc(label)}">${opts.map(([v,t])=>`<button type="button" data-lab="${key}" data-v="${esc(JSON.stringify(v))}" aria-pressed="${v===cur}">${esc(t)}</button>`).join('')}</div></div>`;
}
export function labControls(){
  const L = LABS[lab.kind], S = lab.st[lab.kind], el = $('#lab-ctl'); if(!el) return;
  el.innerHTML = L.controls(S);
  el.querySelectorAll('[data-lab]').forEach(b=> b.onclick = ()=>{ S[b.dataset.lab] = JSON.parse(b.dataset.v); if(L.changed) L.changed(S, b.dataset.lab); labControls(); labRender(); });
  el.querySelectorAll('[data-lab-act]').forEach(b=> b.onclick = ()=>{ L.act[b.dataset.labAct](S); labControls(); labRender(); });
  el.querySelectorAll('[data-lab-range]').forEach(r=> r.oninput = ()=>{ S[r.dataset.labRange] = +r.value; const o = el.querySelector(`[data-lab-out="${r.dataset.labRange}"]`); if(o) o.textContent = L.fmt[r.dataset.labRange](+r.value); labRender(); });
}
export function labRender(){
  const L = LABS[lab.kind], S = lab.st[lab.kind], M = L.model(S), main = $('#lab-main'); if(!main) return;
  main.innerHTML = L.view(S, M);
  $('#lab-nums').innerHTML = L.nums(S, M).map(([t,v,c])=>`<div class="${c||''}"><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('#lab-say').innerHTML = sdFmt(L.say(S, M));
  const done = lab.goals[lab.kind], G = L.goals;
  G.forEach((g,i)=>{ if(!done[i] && g.test(S, M)) done[i] = 1; });
  const n = G.filter((g,i)=>done[i]).length, last = G.findIndex((g,i)=>!done[i]);
  $('#lab-goals').innerHTML = `<div class="pl-goals-h">Goals <b>${n} of ${G.length}</b></div><ol>${G.map((g,i)=>`<li class="${done[i]?'done':i===last?'going':''}"><span class="pl-tick">${done[i]?'✓':i+1}</span><span>${sdFmt(g.text)}${done[i] && g.win ? ` <em class="lab-win">${sdFmt(g.win)}</em>` : ''}</span></li>`).join('')}</ol>`;
}
/* 120 ms, 1.40 s, 45.00 s; long spans read as minutes, hours and days (16,000 s is 4.4 hours) */
export const labMs = ms => {
  const s = ms/1000, one = v => (v >= 10 ? Math.round(v) : Math.round(v*10)/10).toLocaleString('en');
  if(s >= 172800) return one(s/86400)+' days';
  if(s >= 5400) return one(s/3600)+' hours';
  if(s >= 120) return one(s/60)+' min';
  return ms >= 1000 ? (Math.round(ms/10)/100).toFixed(2)+' s' : Math.round(ms)+' ms';
};

export const LABS = {
/* ---------- The life of a request: plan a page load ---------- */
lifecycle: {
  intro: 'Choose who is visiting and what is already warm, and watch the page load build up bar by bar. Every bar is real work from the chapters: find the address, open the line, ask, work, fetch the files, paint.',
  init: ()=>({where:'continent', region:'one', dns:'miss', conn:'new', tls:'1.2', cache:'miss', files:'origin'}),
  controls: S=> labSeg('where','Where the visitor is',[['city','Same city'],['continent','Same continent'],['world','Other side of the world']],S.where)
    + labSeg('region','Our servers',[['one','One region'],['near','A region near every user']],S.region)
    + labSeg('dns','DNS answer',[['miss','Not cached'],['hit','Cached']],S.dns)
    + labSeg('conn','Connection',[['new','New'],['reused','Reused (keep-alive)']],S.conn)
    + labSeg('tls','TLS version',[['1.2','1.2 (two round trips)'],['1.3','1.3 (one)']],S.tls)
    + labSeg('cache','Server cache',[['miss','Miss'],['hit','Hit']],S.cache)
    + labSeg('files','Images, CSS and JS',[['origin','From our servers'],['cdn','From a CDN']],S.files),
  model(S){
    const rtt = {city:10, continent:40, world:250}[S.where], srv = S.region==='near' ? Math.min(rtt, 10) : rtt, cdn = 15;
    const rows = [];
    rows.push(['DNS lookup', S.dns==='miss' ? 70 : 0, 'net', S.dns==='miss' ? 'resolver walks root, .com, our DNS' : 'answer saved on the device']);
    rows.push(['TCP handshake', S.conn==='new' ? srv : 0, 'net', S.conn==='new' ? '1 round trip' : 'connection already open']);
    rows.push(['TLS handshake', S.conn==='new' ? srv*(S.tls==='1.3'?1:2) : 0, 'net', S.conn==='new' ? (S.tls==='1.3' ? '1 round trip' : '2 round trips') : 'already encrypted']);
    rows.push(['Request and reply', srv, 'net', '1 round trip to our servers']);
    rows.push(['Load balancer and server', 3, 'dc', 'pick a server, run our code']);
    rows.push([S.cache==='hit' ? 'Cache hit' : 'Cache miss, database', S.cache==='hit' ? 1 : 7, S.cache==='hit' ? 'mem' : 'disk', S.cache==='hit' ? 'read from memory' : 'cache miss, indexed read, refill cache']);
    rows.push(['Build the HTML', 8, 'dc', 'fill the template']);
    rows.push(['Images, CSS, JS', S.files==='cdn' ? (S.conn==='new' ? 3*cdn : cdn) : srv, 'net', S.files==='cdn' ? (S.conn==='new' ? 'new line to a nearby CDN, 3 short trips' : '1 short trip to a nearby CDN') : '1 round trip to our servers']);
    rows.push(['Lay out and paint', 30, 'dev', 'on the device']);
    let t = 0; rows.forEach(r=>{ r.push(t); t += r[1]; });
    const trips = (S.dns==='miss'?1:0) + (S.conn==='new' ? (S.tls==='1.3'?2:3) : 0) + 1 + (S.files==='cdn' ? (S.conn==='new'?3:1) : 1);
    const net = rows.filter(r=>r[2]==='net').reduce((a,r)=>a+r[1],0);
    return {rows, total:t, trips, net, rtt, srv};
  },
  view(S, M){
    const max = Math.max(M.total, 100), ticks = [0, .25, .5, .75, 1].map(f=>Math.round(max*f));
    return `<div class="lab-gantt">${M.rows.map(([name,ms,k,note,start])=>`<div class="lg-row${ms?'':' skip'}"><span class="lg-name">${esc(name)}<small>${esc(note)}</small></span><span class="lg-track"><i class="wf-${k}" style="left:${start/max*100}%;width:${Math.max(ms/max*100, ms?0.6:0)}%"></i><b style="left:${Math.min((start+ms)/max*100, 80)}%">${ms ? labMs(ms) : 'skipped'}</b></span></div>`).join('')}
      <div class="lg-row lg-axis"><span></span><span class="lg-track">${ticks.map((v,i)=>`<em style="left:${i*25}%">${labMs(v)}</em>`).join('')}</span></div></div>`;
  },
  nums: (S, M)=>[['Page on screen after', labMs(M.total), M.total<100?'good':M.total<=300?'':'bad'], ['Round trips', String(M.trips)], ['Time on the network', Math.round(100*M.net/M.total)+'%'], ['How it feels', M.total<100 ? 'instant' : M.total<300 ? 'quick' : M.total<1000 ? 'a noticeable wait' : 'slow']],
  say(S, M){
    const big = M.rows.slice().sort((a,b)=>b[1]-a[1])[0];
    const tip = {"DNS lookup":'a cached DNS answer removes it', "TCP handshake":'reusing the connection removes it', "TLS handshake":'TLS 1.3, or a reused connection, cuts it', "Request and reply":'only a server closer to the user shortens it', "Images, CSS, JS":'a CDN close to the user shortens it', "Lay out and paint":'this is the device; the network is now fast', "Cache miss, database":'a cache hit removes the database read'}[big[0]] || '';
    return `One round trip is **${labMs(M.srv)}** to our servers. The biggest bar is **${big[0]}** (${labMs(big[1])})${tip ? ': '+tip : ''}.`;
  },
  goals: [
    {text:'A first visit from the **same continent** (DNS not cached, new connection, cache miss) in under **300 ms**.', test:(S,M)=> S.where==='continent' && S.dns==='miss' && S.conn==='new' && S.cache==='miss' && M.total<300, win:'TLS 1.3 saves a whole round trip on every new connection.'},
    {text:'A first visit from the **other side of the world** in under **500 ms**.', test:(S,M)=> S.where==='world' && S.dns==='miss' && S.conn==='new' && M.total<500, win:'No trick removes distance itself; big sites run servers in several regions.'},
    {text:'A returning visitor (DNS cached, connection reused, cache hit) in under **100 ms**.', test:(S,M)=> S.dns==='hit' && S.conn==='reused' && S.cache==='hit' && M.total<100, win:'Warm caches at every level is what makes a site feel instant.'},
  ],
},

/* ---------- DNS: pick a TTL, then move servers ---------- */
dns: {
  intro: 'You run the DNS for shop.example.com, which is looked up all over the world. Pick a TTL and see the trade: long TTLs make lookups fast and cheap, short TTLs let you move quickly. Then move to a new server and see who follows.',
  init: ()=>({ttl:300, phase:'idle', t:0, oldOn:true, failed:0, moved:false}),
  ttls: [[30,'30 s'],[60,'1 min'],[300,'5 min'],[600,'10 min'],[3600,'1 hour'],[86400,'1 day']],
  controls(S){ return labSeg('ttl','TTL on the record',this.ttls,S.ttl)
    + `<div class="lab-grp"><span class="lab-grp-h">Move to a new server</span><div class="pl-btns">`
    + `<button type="button" class="btn primary" data-lab-act="move" ${S.phase==='moving'?'disabled':''}>${S.phase==='idle' ? 'Change the record now' : 'Start the move again'}</button>`
    + `<button type="button" class="btn" data-lab-act="off" ${S.phase==='idle' || !S.oldOn ? 'disabled' : ''}>Switch the old server off</button></div></div>`; },
  changed(S, key){ if(key==='ttl'){ S.phase = 'idle'; S.t = 0; S.oldOn = true; S.failed = 0; } },
  act: {
    move(S){ S.phase = 'moving'; S.t = 0; S.oldOn = true; S.failed = 0; },
    off(S){ S.oldOn = false; },
  },
  dt: 100,
  tick(S){
    if(S.phase!=='moving' && !(S.phase==='done' && !S.oldOn)) return;
    const step = S.ttl/60;                       /* the whole move plays in about six seconds */
    if(S.phase==='moving'){ S.t = Math.min(S.ttl, S.t + step); }
    const old = Math.max(0, 1 - S.t/S.ttl);
    if(!S.oldOn) S.failed += Math.round(old * 1000 * step);   /* 1,000 requests a second from users */
    if(S.phase==='moving' && S.t >= S.ttl){ S.phase = 'done'; if(S.failed===0) S.moved = true; }
  },
  model(S){
    const r = 0.05, R = 20000, miss = 1/(1 + r*S.ttl), avg = 2 + miss*80, qps = R*r*miss, old = S.phase==='idle' ? 1 : Math.max(0, 1 - S.t/S.ttl);
    return {miss, avg, qps, old};
  },
  view(S, M){
    const dots = 40, nOld = S.phase==='idle' ? 0 : Math.round(M.old*dots);
    const clock = S.phase==='idle' ? 'Press "Change the record now" to start a move' : `${sdClockFmt(S.t)} since the change`;
    return `<div class="lab-dns">
      <div class="ld-card"><div class="ld-h">Every lookup of shop.example.com</div>
        <div class="ld-bar"><i class="wf-mem" style="width:${(1-M.miss)*100}%"></i><i class="wf-net" style="width:${M.miss*100}%"></i></div>
        <div class="ld-keys"><span><i class="wf-mem"></i>answered from a resolver's cache <b>${Math.round((1-M.miss)*100)}%</b>, about 2 ms</span><span><i class="wf-net"></i>asked our DNS again <b>${(M.miss*100).toFixed(1)}%</b>, about 80 ms</span></div></div>
      <div class="ld-card"><div class="ld-h">During a move <span class="ld-clock">${esc(clock)}</span></div>
        <div class="ld-move"><div class="ld-srv${S.oldOn?'':' off'}"><b>Old server</b><span>${S.oldOn ? 'still running' : 'switched off'}</span></div>
        <div class="ld-users">${Array.from({length:dots},(_,i)=>`<i class="${S.phase==='idle' ? 'o' : i<nOld ? (S.oldOn ? 'o' : 'x') : 'n'}"></i>`).join('')}</div>
        <div class="ld-srv new"><b>New server</b><span>${S.phase==='idle' ? 'waiting' : 'serving'}</span></div></div>
        <div class="ld-keys"><span><i class="ld-o"></i>users with the old address cached</span><span><i class="ld-n"></i>users on the new server</span>${S.oldOn ? '' : '<span><i class="ld-x"></i>users whose requests fail</span>'}</div></div></div>`;
  },
  nums: (S, M)=>[['Average lookup', labMs(M.avg), M.avg<5?'good':M.avg>20?'bad':''], ['Queries to our DNS', Math.round(M.qps).toLocaleString('en')+' a second', M.qps>200?'bad':''], ['Users still on the old server', S.phase==='idle' ? '-' : Math.round(M.old*100)+'%'], ['Failed requests', S.failed.toLocaleString('en'), S.failed?'bad':'']],
  say(S, M){
    if(S.phase==='moving') return S.oldOn ? `Caches all over the world still hold the old address. It takes up to one TTL (**${sdClockFmt(S.ttl)}**) for the last of them to expire.` : `The old server is off but **${Math.round(M.old*100)}%** of users still have its address cached, so their requests fail. Wait one full TTL before switching it off.`;
    if(S.phase==='done') return S.failed ? `The move finished in ${sdClockFmt(S.ttl)}, but ${S.failed.toLocaleString('en')} requests failed because the old server went off too early. Start the move again and wait.` : `Everyone is on the new server after ${sdClockFmt(S.ttl)}. ${S.oldOn ? 'It is now safe to switch the old server off.' : 'And nobody saw an error.'}`;
    return `With a TTL of **${sdClockFmt(S.ttl)}**, each resolver re-asks about once every ${sdClockFmt(S.ttl + 20)}. ${S.ttl>=3600 ? 'Lookups are fast and cheap, but a move would take a long time.' : S.ttl<=60 ? 'Moves are quick, but many lookups pay the full trip.' : 'A middle ground.'}`;
  },
  goals: [
    {text:'Make lookups fast: average under **5 ms**.', test:(S,M)=> M.avg<5, win:'Long TTLs mean almost every lookup is a cache hit.'},
    {text:'Move servers so every user is on the new one within **2 minutes**.', test:(S)=> S.phase==='done' && S.ttl<=120, win:'Short TTLs let a change reach everyone quickly. That is why you lower the TTL a day before a planned move.'},
    {text:'Finish a move and switch the old server off with **zero failed requests**.', test:(S)=> S.phase==='done' && !S.oldOn && S.failed===0, win:'Keep the old server up for one full TTL after the change.'},
    {text:'The balance most sites pick: lookups under **10 ms**, under **50** queries a second to our DNS, and moves within **10 minutes**.', test:(S,M)=> M.avg<10 && M.qps<50 && S.ttl<=600},
  ],
},

/* ---------- Load balancing: a small live simulation of servers ---------- */
lb: {
  intro: 'Live traffic is flowing into a load balancer and three servers. Each server can work on 40 requests at once; extra ones wait in its queue. Add load, change the rule, crash a server, and watch the queues and the errors.',
  init: ()=>({n:3, rule:'rr', rps:1500, slow:0, health:'on', sess:'memory', now:0, rr:0, acc:0, srv:[0,1,2].map(labSrv), log:[], crashed:false, crashAt:0}),
  fmt: {rps: v=> v.toLocaleString('en')+' requests a second'},
  controls(S){ return `<div class="lab-grp lab-wide"><span class="lab-grp-h">Traffic</span><label class="pl-rps"><input type="range" min="200" max="6000" step="100" value="${S.rps}" data-lab-range="rps" aria-label="Requests per second"><b data-lab-out="rps">${this.fmt.rps(S.rps)}</b></label></div>`
    + `<div class="lab-grp"><span class="lab-grp-h">Servers</span><div class="pl-btns"><button type="button" class="btn" data-lab-act="minus" ${S.n<=1?'disabled':''}>Remove one</button><span class="lab-count"><b>${S.n}</b></span><button type="button" class="btn" data-lab-act="plus" ${S.n>=8?'disabled':''}>Add one</button></div></div>`
    + labSeg('rule','Rule',[['rr','Round robin'],['lc','Least connections'],['rand','Random']],S.rule)
    + labSeg('slow','Slow uploads (1 s each)',[[0,'None'],[0.02,'2%'],[0.05,'5%']],S.slow)
    + labSeg('health','Health checks',[['on','On'],['off','Off']],S.health)
    + labSeg('sess','Logins kept in',[['memory','Each server\'s memory'],['shared','A shared session store']],S.sess)
    + `<div class="lab-grp"><span class="lab-grp-h">Break something</span><div class="pl-btns"><button type="button" class="btn" data-lab-act="crash" ${S.srv.slice(0,S.n).every(x=>x.dead)?'disabled':''}>Crash a server</button><button type="button" class="btn" data-lab-act="heal" ${S.srv.slice(0,S.n).some(x=>x.dead)?'':'disabled'}>Restart it</button></div></div>`; },
  act: {
    plus(S){ if(S.n<8){ S.srv[S.n] = labSrv(S.n); S.n++; } },
    minus(S){ if(S.n>1){ S.n--; S.srv.length = S.n; } },
    crash(S){ const s = S.srv.slice(0,S.n).find(x=>!x.dead); if(s){ s.dead = true; s.deadAt = S.now; s.active = []; s.queue = []; S.crashed = true; S.crashAt = S.now; } },
    heal(S){ S.srv.forEach(s=>{ if(s.dead){ s.dead = false; s.out = false; } }); },
  },
  dt: 100,
  tick(S){ for(let i=0;i<10;i++) this.step(S, 10); },
  step(S, dt){
    S.now += dt;
    const live = S.srv.slice(0, S.n);
    /* health checks notice a dead server after about 2 seconds */
    live.forEach(s=>{ if(s.dead && S.health==='on' && S.now - s.deadAt >= 2000) s.out = true; if(S.health==='off') s.out = false; });
    /* finish work, then start queued work in free slots */
    live.forEach(s=>{ s.active = s.active.filter(r=>{ if(r.end<=S.now){ S.log.push([S.now, r.lat, r.slow, 0]); s.done++; return false; } return true; });
      while(s.active.length < LAB_SLOTS && s.queue.length){ const q = s.queue.shift(); const lat = (S.now - q.at) + q.dur; s.active.push({end:S.now + q.dur, lat, slow:q.slow}); } });
    S.acc += S.rps*dt/1000; let k = Math.floor(S.acc); S.acc -= k;
    const pool = live.filter(s=>!s.out);
    while(k-- > 0){
      const slow = Math.random() < S.slow, dur = slow ? LAB_SLOW : 50;
      let s = labPick(S, pool);
      if(s && s.dead && S.health==='on'){ const alive = pool.filter(x=>!x.dead); s = alive.length ? alive[Math.floor(Math.random()*alive.length)] : null; } /* connection refused: retry on another server */
      if(!s || s.dead){ S.log.push([S.now, 0, slow, 1]); continue; }
      if(s.active.length < LAB_SLOTS) s.active.push({end:S.now + dur, lat:dur, slow});
      else if(s.queue.length < LAB_QUEUE) s.queue.push({at:S.now, dur, slow});
      else S.log.push([S.now, 0, slow, 1]);
    }
    const cut = S.now - 3000; let i = 0; while(i < S.log.length && S.log[i][0] < cut) i++; if(i) S.log.splice(0, i);
  },
  model(S){
    const live = S.srv.slice(0, S.n), win = Math.min(3, S.now/1000) || 1;
    const ok = S.log.filter(x=>!x[3]), err = S.log.length - ok.length, fast = ok.filter(x=>!x[2]).map(x=>x[1]).sort((a,b)=>a-b);
    const p95 = fast.length ? fast[Math.min(fast.length-1, Math.floor(fast.length*.95))] : 0;
    const pool = live.filter(s=>!s.dead).length;
    const lost = S.sess==='memory' ? (pool>1 ? (pool-1)/pool : 0) : 0;
    return {live, served: ok.length/win, errs: err/win, errRate: S.log.length ? err/S.log.length : 0, p95, lost, warm: S.now >= 1500};
  },
  view(S, M){
    return `<div class="lab-lb"><div class="llb-in"><b>Load balancer</b><span>${{rr:'round robin',lc:'least connections',rand:'random'}[S.rule]}</span><span class="llb-flow">${S.rps.toLocaleString('en')} / s</span></div>
      <div class="llb-srvs">${M.live.map((s,i)=>{ const u = s.active.length/LAB_SLOTS, q = s.queue.length;
        const st = s.dead ? (s.out ? 'taken out by health checks' : S.health==='on' ? 'crashed, not noticed yet' : 'crashed, still getting traffic') : q > LAB_QUEUE*.8 ? 'overloaded' : u > .85 ? 'busy' : 'ok';
        return `<div class="llb-srv${s.dead?' dead':''}${q > LAB_QUEUE*.8 ? ' hot' : ''}"><div class="llb-meter"><i style="height:${s.dead?0:Math.round(u*100)}%"></i></div><b>Server ${'ABCDEFGH'[i]}</b><span>${s.dead ? '0' : s.active.length} of ${LAB_SLOTS} busy</span><span class="llb-q">${q ? `${q} waiting` : 'no queue'}</span><span class="llb-st">${esc(st)}</span></div>`; }).join('')}</div></div>`;
  },
  nums: (S, M)=>[['Served', Math.round(M.served).toLocaleString('en')+' / s'], ['Errors', Math.round(M.errs).toLocaleString('en')+' / s', M.errs>0?'bad':'good'], ['p95, normal requests', labMs(M.p95), M.p95>300?'bad':''], ['Requests that lose the login', Math.round(M.lost*100)+'%', M.lost?'bad':'good']],
  say(S, M){
    const dead = M.live.find(s=>s.dead);
    if(dead && S.health==='off') return 'A server is dead but health checks are **off**, so the load balancer keeps sending it requests and they fail. Turn health checks on.';
    if(dead && !dead.out) return 'A server just crashed. Requests that hit it are retried on another server, and in about 2 seconds the health checks take it out of the list.';
    if(M.errs>0) return `The servers cannot keep up: queues are full and requests are dropped. Each server handles about ${Math.round(LAB_SLOTS*1000/50).toLocaleString('en')} quick requests a second. Add servers.`;
    if(S.slow && S.rule!=='lc' && M.p95>300) return 'Slow uploads hog some servers while **round robin** keeps sending them quick requests, which wait in the queue. Try **least connections**.';
    if(M.lost) return `Logins live in each server's memory, so a user who lands on a different server is logged out (about **${Math.round(M.lost*100)}%** of requests). Move logins to a shared store.`;
    return 'Every server is keeping up. Push the traffic up, crash a server, or add slow uploads.';
  },
  goals: [
    {text:'Serve **3,000** requests a second with **no errors**.', test:(S,M)=> M.warm && S.rps>=3000 && M.errs===0, win:'More servers behind the balancer means more capacity. That is scaling out.'},
    {text:'Crash a server with health checks on, and keep errors at **zero** for 3 seconds after.', test:(S,M)=> S.crashed && S.health==='on' && S.now - S.crashAt >= 3000 && M.live.some(s=>s.dead) && M.errs===0, win:'Health checks plus one spare server (N + 1) hide a crash from users.'},
    {text:'Keep every user logged in, wherever their request lands.', test:(S,M)=> S.sess==='shared' && S.n>=2, win:'Stateless servers with a shared session store can serve anyone.'},
    {text:'With **5%** slow uploads, **2,000** requests a second and at most **5** servers, keep the p95 of normal requests under **150 ms** with no errors.', test:(S,M)=> M.warm && S.slow===0.05 && S.rps>=2000 && S.n<=5 && M.p95>0 && M.p95<150 && M.errs===0, win:'Least connections steers quick requests away from servers stuck on uploads.'},
  ],
},
};
export const LAB_SLOTS = 40, LAB_QUEUE = 120, LAB_SLOW = 1000;
export function labSrv(){ return {active:[], queue:[], dead:false, out:false, deadAt:0, done:0}; }
export function labPick(S, pool){
  if(!pool.length) return null;
  if(S.rule==='rr'){ S.rr = (S.rr + 1) % pool.length; return pool[S.rr]; }
  if(S.rule==='lc') return pool.reduce((b,s)=> (s.dead ? 1e9 : s.active.length + s.queue.length) < (b.dead ? 1e9 : b.active.length + b.queue.length) ? s : b, pool[0]);
  return pool[Math.floor(Math.random()*pool.length)];
}
export function sdClockFmt(sec){ sec = Math.round(sec); if(sec < 60) return sec+' s'; if(sec < 3600) return Math.floor(sec/60)+' min'+(sec%60 ? ' '+(sec%60)+' s' : ''); if(sec < 86400) return (Math.round(sec/360)/10)+' hours'; return (Math.round(sec/8640)/10)+' days'; }
/* test hook */
window.LR_LAB = { state: ()=> lab.st[lab.kind], model: ()=> LABS[lab.kind].model(lab.st[lab.kind]), goals: ()=> ({...lab.goals[lab.kind]}), act: a=>{ LABS[lab.kind].act[a](lab.st[lab.kind]); labControls(); labRender(); }, set: (k,v)=>{ lab.st[lab.kind][k] = v; const L = LABS[lab.kind]; if(L.changed) L.changed(lab.st[lab.kind], k); labControls(); labRender(); }, tick: n=>{ for(let i=0;i<n;i++) LABS[lab.kind].tick(lab.st[lab.kind]); labRender(); } };
