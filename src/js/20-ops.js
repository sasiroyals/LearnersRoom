/* 20-ops.js: "Operate it", guided labs where the student runs the infrastructure.
   Each lab is a model with a clock, drawn with the Rig (17-rig.js), and an eight-beat lesson beside it:
   problem, observe, experiment, concept, why it works, challenge, test, takeaway.
   Controls appear as the lesson needs them (traffic first, the rest once you start experimenting).
   Every number comes from the lab's model, which is written out in "How this model works". */
import { $, RM, esc, store } from './00-core.js';
import { toast } from './00e-ui.js';
import { opKey, opSaved } from './07d-meta.js';
import { Auth } from './10-auth.js';
import { sdD, sdFmt, sdOpen } from './12-design.js';
import { Rig, rigFmt, rigRand } from './17-rig.js';
import { SD_CONCEPTS } from './gen/design.SD_CONCEPTS.js';
import { SD_PROBLEMS } from './gen/design.SD_PROBLEMS.js';

export const OP_BEATS = [['problem','The problem'],['observe','Observe'],['experiment','Experiment'],['concept','The concept'],['why','Why it works'],['challenge','Challenge'],['test','Test yourself'],['takeaway','Takeaway']];
export const OPS = {};
/* chapters whose Operate it runs on their own Run it yourself lab: the guided scenario is in the labs bundle (15y-oplab.js
   OPLAB, loaded when the tab opens), so this list lets the page show the tab before that. tests/test_sd_modes.py keeps
   it equal to OPLAB's keys. */
export const OP_LABS = new Set(['dns', 'client-server', 'inside-a-server', 'networking', 'request-lifecycle', 'transport',
  'handshakes', 'api-styles', 'http-apis', 'http-versions', 'proxies', 'sync-async', 'capacity', 'connection-pooling', 'latency',
  'rate-limiting', 'bloom-filters', 'consistent-hashing', 'databases', 'geospatial', 'indexing', 'object-storage', 'resharding', 'search', 'transactions', 'unique-ids',
  'cap', 'consistency-models', 'distributed-locks', 'distributed-transactions', 'raft', 'saga', 'service-discovery',
  'backpressure', 'delivery-guarantees', 'job-scheduling', 'outbox-cdc', 'pubsub', 'realtime', 'request-journeys', 'stream-processing',
  'cqrs', 'event-sourcing', 'multi-tenancy', 'auth-sessions', 'authorization', 'disaster-recovery', 'fault-tolerance', 'idempotency', 'network-security', 'observability', 'slos',
  'autoscaling', 'containers', 'cost', 'deployments', 'kubernetes', 'multi-region', 'regions-zones', 'serverless',
  'ai-capacity', 'streaming-tokens', 'tokens-cost', 'admission-control', 'ai-fallbacks', 'lora-adapters', 'model-routing', 'ai-agents', 'ai-evals', 'ai-observability', 'guardrails', 'ml-platforms', 'ai-cost',
  'batch-inference', 'prefix-reuse', 'semantic-caching', 'chunking-embeddings', 'hybrid-search', 'index-freshness', 'rag-path', 'vector-stores', 'continuous-batching', 'gpu-autoscaling', 'gpu-memory', 'kv-paging', 'quantization',
  /* live traffic chapters (15z-live-*.js) */
  'cdn', 'scaling', 'microservices', 'ai-request-path', 'model-parallelism',
  'url-shortener', 'ad-clicks', 'api-metering', 'audit-log', 'chat', 'collab-editor', 'distributed-cache',
  'email-delivery', 'feature-flags', 'file-sync', 'fraud-check', 'id-generator', 'inference-router', 'inventory-hold',
  'job-scheduler', 'leaderboard', 'local-reviews', 'metrics', 'news-feed', 'notifications', 'online-exam',
  'payments', 'photo-sharing', 'product-search', 'rate-limiter', 'ride-hailing', 'ticket-booking', 'top-k',
  'video-streaming', 'warehouse-tracking', 'web-crawler', 'webhooks',
  'code-assistant', 'content-moderation', 'doc-indexing', 'eval-platform', 'finetuned-models', 'meeting-transcription', 'rag-chat', 'rec-feed', 'semantic-search', 'support-agent']);
export const op = { id:null, L:null, S:null, beat:0, timer:0, R:null, hist:[], held:0, quiz:{}, layoutKey:'' };
export function opSave(patch){ const s = Object.assign(opSaved(op.id), patch); store.set(opKey(op.id), JSON.stringify(s)); if(typeof Auth!=='undefined' && Auth.save) Auth.save(); }
export function opStop(){ if(op.timer){ clearInterval(op.timer); op.timer = 0; } if(op.R){ Rig.stop(op.R); op.R = null; } }
export function opHas(id){ return !!OPS[id]; }
/* p95 of a mix of exponential waits: solve sum(w_i * exp(-t / m_i)) = 0.05 by bisection */
export function opMixQ(parts, q){
  const tot = parts.reduce((s,p)=>s+p[0], 0); if(tot<=0) return 0;
  const tail = t=> parts.reduce((s,[w,m])=> s + (m>0 ? w*Math.exp(-t/m) : 0), 0)/tot;
  let lo = 0, hi = 1; while(tail(hi) > 1-q && hi < 1e6) hi *= 2;
  for(let i=0;i<50;i++){ const mid = (lo+hi)/2; if(tail(mid) > 1-q) lo = mid; else hi = mid; }
  return hi;
}
export const opFmtS = s=> s < 1 ? Math.round(s*1000)+' ms' : s < 90 ? s.toFixed(s<10?1:0)+' s' : Math.round(s/60)+' min';

export function opStart(id){
  opStop();
  const L = OPS[id], root = $('#sd-playground'); if(!L || !root) return;
  op.id = id; op.L = L; op.S = L.init(); op.hist = []; op.held = 0; op.layoutKey = '';
  const saved = opSaved(id);
  op.beat = Math.min(saved.beat || 0, OP_BEATS.length-1); op.quiz = saved.quiz || {};
  root.innerHTML = `<div class="oplab" id="op">
    <div class="op-main">
      <div class="op-card" id="op-card">
        <div class="op-card-h"><span class="op-card-t"><span class="live" aria-hidden="true"></span>${esc(L.scene)}</span><span class="op-clock" id="op-clock"></span></div>
        ${L.paint ? `<div class="lab lab-k-${esc(L.lab)} op-lab"><div class="lab-board"><div class="lab-main" id="op-rig"></div></div></div>` : '<div class="op-rig" id="op-rig"></div>'}
        <div class="op-ctl" id="op-ctl"></div>
        <dl class="op-nums" id="op-nums"></dl>
        <div class="op-extra" id="op-extra"></div>
        <p class="op-say" id="op-say" aria-live="polite"></p>
      </div>
      <details class="op-model"><summary>How this model works</summary>${L.model.map(p=>`<p>${sdFmt(p)}</p>`).join('')}<p class="op-model-note">An educational simulation: it shows how these systems behave and why, with assumed numbers. Real systems differ, so never quote these figures as benchmarks.</p></details>
    </div>
    <aside class="op-guide" aria-label="Guided lab">
      <ol class="op-track" id="op-track" aria-label="Lesson steps"></ol>
      <div class="op-beat" id="op-beat"></div>
    </aside>
  </div>`;
  opBeat(op.beat, true);
  op.timer = setInterval(opTick, 250);
}
/* the layout can change (servers added, shards added), so the rig is rebuilt when its shape changes */
export function opDraw(){
  if(op.L.paint) return;   /* a chapter whose Operate it runs on its own lab draws the lab's picture (15y-oplab.js) */
  const lay = op.L.layout(op.S), key = lay.nodes.map(n=>n.id+':'+n.x+':'+n.y+':'+Math.min(3,n.n||1)).join('|');
  if(op.R && key===op.layoutKey){ op.R.o.nodes = lay.nodes; op.R.o.edges = lay.edges; return; }
  op.layoutKey = key;
  if(op.R) Rig.stop(op.R);
  op.R = Rig.mount($('#op-rig'), {id:'op', solid:true, w:lay.w, h:lay.h, label: op.L.scene, nodes:lay.nodes, edges:lay.edges, fullEl:$('#op'), compact:true,
    onNode: id=>{ if(op.L.onNode && opUnlocked('experiment')){ op.L.onNode(op.S, id); opControls(); opUpdate(); } }});
}
export function opUnlocked(k){ const i = OP_BEATS.findIndex(b=>b[0]===k); const sv = opSaved(op.id); return op.beat >= i || (sv.done && true); }
export function opControls(){
  const L = op.L, S = op.S, el = $('#op-ctl'); if(!el) return;
  if(L.ctl) return L.ctl(el, S, ()=>{ opControls(); opUpdate(); }, ()=> opUpdate());
  const vis = L.controls.filter(c=> opUnlocked(c.at || 'problem'));
  el.innerHTML = vis.map(c=>{
    if(c.type==='range'){ const v = c.get ? c.get(S) : S[c.key];
      const pos = c.log ? Math.round(100*Math.log(v/c.min)/Math.log(c.max/c.min)) : v;
      return `<label class="op-c op-range"><span class="op-c-h">${esc(c.label)} <output data-out="${c.key}">${esc(c.fmt(v))}</output></span><input type="range" data-range="${c.key}" min="${c.log?0:c.min}" max="${c.log?100:c.max}" step="${c.log?1:(c.step||1)}" value="${pos}" aria-label="${esc(c.label)}"></label>`; }
    if(c.type==='seg') return `<div class="op-c op-seg"><span class="op-c-h">${esc(c.label)}</span><div class="seg-tabs" role="group" aria-label="${esc(c.label)}">${c.opts.map(([v,t])=>`<button type="button" data-seg="${c.key}" data-v="${esc(JSON.stringify(v))}" aria-pressed="${S[c.key]===v}" aria-selected="${S[c.key]===v}">${esc(t)}</button>`).join('')}</div></div>`;
    if(c.type==='toggle') return `<div class="op-c op-tog"><button type="button" class="tog" data-tog="${c.key}" aria-pressed="${!!S[c.key]}"><span class="tog-k" aria-hidden="true"></span>${esc(c.label)}</button></div>`;
    if(c.type==='act') return `<div class="op-c op-act"><button type="button" class="btn" data-act="${c.id}">${esc(typeof c.label==='function' ? c.label(S) : c.label)}</button></div>`;
    return '';
  }).join('');
  const hidden = L.controls.length - vis.length;
  if(hidden) el.insertAdjacentHTML('beforeend', `<p class="op-more">${hidden} more control${hidden>1?'s':''} unlock in Experiment</p>`);
  el.querySelectorAll('[data-range]').forEach(r=> r.oninput = ()=>{ const c = L.controls.find(c=>c.key===r.dataset.range); const v = c.log ? Math.round(c.min*Math.pow(c.max/c.min, +r.value/100) / (c.round||1))*(c.round||1) : +r.value;
    if(c.set) c.set(S, v); else S[c.key] = v; el.querySelector(`[data-out="${c.key}"]`).textContent = c.fmt(v); opUpdate(); });
  el.querySelectorAll('[data-seg]').forEach(b=> b.onclick = ()=>{ S[b.dataset.seg] = JSON.parse(b.dataset.v); if(L.changed) L.changed(S, b.dataset.seg); opControls(); opUpdate(); });
  el.querySelectorAll('[data-tog]').forEach(b=> b.onclick = ()=>{ S[b.dataset.tog] = !S[b.dataset.tog]; if(L.changed) L.changed(S, b.dataset.tog); opControls(); opUpdate(); });
  el.querySelectorAll('[data-act]').forEach(b=> b.onclick = ()=>{ L.controls.find(c=>c.id===b.dataset.act).run(S); opControls(); opUpdate(); });
}
export function opTick(){
  if(!document.getElementById('op')) return opStop();
  if(document.hidden) return;
  const S = op.S;
  if(!op.L.paint) S.t = (S.t||0) + .25;   /* a lab keeps its own clock in its state (the DNS lab's S.t is time since the change) */
  if(op.L.tick) op.L.tick(S, .25);
  opUpdate(true);
}
export function opUpdate(fromTick){
  const L = op.L, S = op.S; if(!L || !$('#op-rig')) return;
  opDraw();
  const M = L.solve(S);
  op.M = M;
  if(L.paint) L.paint(S, M, $('#op-rig')); else Rig.paint(op.R, M.rig);
  $('#op-clock').textContent = L.paint ? '' : 't = ' + Math.floor(S.t||0) + ' s';
  $('#op-nums').innerHTML = M.nums.map(([t,v,c])=>`<div class="${c||''}"><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`).join('');
  if(fromTick){ op.hist.push(M.series); if(op.hist.length > 160) op.hist.shift(); }
  $('#op-extra').innerHTML = (M.extra || '') + opChart(L.chart, op.hist);
  $('#op-say').innerHTML = M.say;
  /* goals of the current beat */
  const B = L.beats[OP_BEATS[op.beat][0]];
  if(B && B.goal && fromTick){
    const ok = B.goal(S, M);
    op.held = ok ? op.held + .25 : 0;
    const need = B.hold || 0;
    const g = $('#op-goal');
    if(g && !g.classList.contains('done')){
      if(op.held >= need && ok){ const sk = $('#op-skip'); if(sk) sk.parentNode.remove(); g.classList.add('done'); g.querySelector('.op-goal-s').textContent = B.won || 'Done'; opMark(OP_BEATS[op.beat][0]); opCelebrate(g); const n = $('#op-next'); if(n) n.disabled = false; }
      else g.querySelector('.op-goal-s').textContent = ok && need ? `Holding… ${Math.min(need, op.held).toFixed(1)} of ${need} s` : (B.need ? B.need(S, M) : 'Not yet');
    }
  }
  if(op.beat===OP_BEATS.findIndex(b=>b[0]==='why')) opBeatLive();
}
export function opMark(k){ const sv = opSaved(op.id), got = sv.goals || {}; got[k] = 1; opSave({goals:got}); opTrack(); }
export function opCelebrate(el){ if(RM) return; el.animate([{transform:'scale(1)'},{transform:'scale(1.015)'},{transform:'scale(1)'}], {duration:360, easing:'cubic-bezier(.22,1,.36,1)'}); }
export function opChart(C, hist){
  if(!C || hist.length < 2) return C ? `<div class="op-chart"><div class="op-chart-h"><span>${esc(C.label)}</span><span>last 40 s</span></div><svg viewBox="0 0 400 80" class="op-chart-svg" aria-hidden="true"></svg></div>` : '';
  const W = 400, H = 80, n = 160, max = Math.max(C.max || 0, ...hist.map(v=>v||0)) || 1;
  const xy = (v, i)=> [(W * (i + n - hist.length)/(n-1)).toFixed(1), (H - 4 - (H-8) * Math.min(1, (v||0)/max)).toFixed(1)];
  const pts = hist.map((v,i)=> xy(v,i).join(',')).join(' ');
  const capY = C.cap ? (H - 4 - (H-8) * Math.min(1, C.cap/max)).toFixed(1) : null;
  const last = hist[hist.length-1];
  return `<div class="op-chart"><div class="op-chart-h"><span>${esc(C.label)}</span><span class="op-chart-v">${esc(C.fmt(last||0))}</span></div>
    <svg viewBox="0 0 ${W} ${H}" class="op-chart-svg" preserveAspectRatio="none" role="img" aria-label="${esc(C.label)} over the last 40 seconds">
      <path d="M0 ${H-4}H${W}" class="op-chart-base"/>
      ${capY ? `<path d="M0 ${capY}H${W}" class="op-chart-cap"/><text x="${W-4}" y="${+capY-4}" text-anchor="end" class="op-chart-capt">${esc(C.capLabel||'limit')}</text>` : ''}
      <polyline points="${pts}" class="op-chart-line" vector-effect="non-scaling-stroke"/>
    </svg></div>`;
}
export function opTrack(){
  const sv = opSaved(op.id), el = $('#op-track'); if(!el) return;
  const reached = Math.max(sv.beat || 0, op.beat);
  el.innerHTML = OP_BEATS.map(([k,t],i)=>`<li><button type="button" data-beat="${i}" aria-current="${i===op.beat ? 'step' : 'false'}" class="${i<reached || (sv.goals||{})[k] ? 'seen' : ''}" ${i>reached && !sv.done ? 'disabled' : ''}><span class="op-tn">${String(i+1).padStart(2,'0')}</span><span class="op-tt">${esc(t)}</span></button></li>`).join('');
  el.querySelectorAll('[data-beat]').forEach(b=> b.onclick = ()=> opBeat(+b.dataset.beat));
}
export function opBeat(i, first){
  op.beat = i; op.held = 0;
  const sv = opSaved(op.id); if(i > (sv.beat||0)) opSave({beat:i});
  const [k, title] = OP_BEATS[i], B = op.L.beats[k] || {}, el = $('#op-beat');
  const goalDone = (opSaved(op.id).goals||{})[k];
  let h = `<p class="op-kicker">${String(i+1).padStart(2,'0')} · ${esc(title)}</p><h2 class="op-h">${esc(B.h || title)}</h2>`;
  h += (B.body || []).map(p=> p.startsWith('<') ? p : `<p>${sdFmt(p)}</p>`).join('');
  if(B.list) h += `<ul class="op-list">${B.list.map(x=>`<li>${sdFmt(x)}</li>`).join('')}</ul>`;
  if(B.table) h += `<div class="op-tbl">${B.table.map(([a,b])=>`<div><b>${sdFmt(a)}</b><span>${sdFmt(b)}</span></div>`).join('')}</div>`;
  if(k==='why') h += `<div class="op-live" id="op-live"></div>`;
  if(B.goal) h += `<div class="op-goal${goalDone ? ' done' : ''}" id="op-goal"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path class="ck" d="M8 12.5l2.7 2.7L16 9.5"/></svg><div><b>${sdFmt(B.goalText)}</b><span class="op-goal-s">${goalDone ? (B.won || 'Done') : 'Not yet'}</span></div></div>`;
  if(B.quiz) h += `<div class="op-quiz">${B.quiz.map((q, qi)=>{ const pick = op.quiz[qi]; const done = pick!=null;
      return `<div class="op-q"><p class="op-qq"><span>${qi+1}</span>${sdFmt(q.q)}</p><div class="op-qo">${q.o.map((o, oi)=>`<button type="button" data-q="${qi}" data-o="${oi}" class="${done && oi===q.a ? 'right' : ''}${done && oi===pick && pick!==q.a ? ' wrong' : ''}" ${done ? 'disabled' : ''}>${sdFmt(o)}</button>`).join('')}</div>${done ? `<p class="op-qw ${pick===q.a ? 'ok' : 'no'}"><b>${pick===q.a ? 'Right.' : 'Not quite.'}</b> ${sdFmt(q.why)}</p>` : ''}</div>`; }).join('')}
      ${Object.keys(op.quiz).length===B.quiz.length ? `<p class="op-score">${B.quiz.filter((q,qi)=>op.quiz[qi]===q.a).length} of ${B.quiz.length} right · <button type="button" class="link-btn inline" id="op-retry">Try again</button></p>` : ''}</div>`;
  if(B.say) h += `<blockquote class="op-sayit"><span>Say it in an interview</span>${sdFmt(B.say)}</blockquote>`;
  const last = i===OP_BEATS.length-1;
  const nextOk = !B.goal || goalDone || B.optional;
  h += `<div class="op-nav"><button type="button" class="btn" id="op-prev" ${i?'':'disabled'}>Back</button>${last
    ? (opNextConcept() ? `<button type="button" class="btn-ink" id="op-done">Next ${opNextConcept().kind}: ${esc(opNextConcept().title)}</button>` : '')
    : `<button type="button" class="btn-ink" id="op-next" ${nextOk ? '' : 'disabled'}>${esc(i===0 ? 'Start' : 'Next: ' + OP_BEATS[i+1][1])}</button>`}</div>`;
  if(B.goal && !goalDone && !B.optional) h += `<p class="op-skip"><button type="button" class="link-btn inline" id="op-skip">Skip this step</button></p>`;
  el.innerHTML = h;
  if(!first) el.scrollTop = 0;
  if(last){ opSave({done:1}); }
  $('#op-prev').onclick = ()=> opBeat(i-1);
  const n = $('#op-next'); if(n) n.onclick = ()=> opBeat(i+1);
  const sk = $('#op-skip'); if(sk) sk.onclick = ()=> opBeat(i+1);
  const d = $('#op-done'); if(d) d.onclick = ()=> sdOpen(opNextConcept().id);
  el.querySelectorAll('[data-q]').forEach(b=> b.onclick = ()=>{ op.quiz[+b.dataset.q] = +b.dataset.o; opSave({quiz:op.quiz}); opBeat(i); });
  const rt = $('#op-retry'); if(rt) rt.onclick = ()=>{ op.quiz = {}; opSave({quiz:{}}); opBeat(i); };
  if(B.enter) B.enter(op.S);
  opTrack(); opControls(); opUpdate();
}
export function opBeatLive(){ const el = $('#op-live'), B = op.L.beats.why; if(el && B.live && op.M) el.innerHTML = B.live(op.S, op.M); }
/* the lesson after this one in its own list (System Design or AI System Design, concepts or problems) */
export function opNextConcept(){ const P = !!SD_PROBLEMS[op.id], L = P ? sdD().pc : sdD().cc, S = P ? SD_PROBLEMS : SD_CONCEPTS, i = L.findIndex(c=> c.id===op.id), nx = i < 0 ? null : L.slice(i + 1).find(c=> S[c.id]); return nx ? {id:nx.id, title:nx.title, kind:P ? 'problem' : 'concept'} : null; }

/* ================= Load balancing ================= */
OPS['load-balancing'] = {
  scene: 'A shop on Monday morning',
  model: [
    'Each server answers a fixed number of requests a second: 2,000 for A, B and C, 1,000 for the older D. Traffic above that fails at that server.',
    'Round robin and random give every server in the pool the same share (random adds the natural wobble of picking at random each request). Least connections is modelled as sending traffic in proportion to capacity, because a faster server finishes sooner and so has fewer open connections. IP hash spreads users evenly, except one office behind a single address that sends 30% of all traffic, which always lands on the same server.',
    'Health checks run every *interval* seconds and two failures mark a server down, so a dead server keeps receiving its share for up to two intervals. A server that comes back joins after two good checks.',
    'A server with utilisation *u* adds a wait of 8 ms / (1 − u) (12 ms for D). The p95 is computed from that mix of waits, plus 35 ms of network.',
  ],
  init: ()=>({ rps:2400, algo:'rr', hc:5, servers:[{id:'A',cap:2000,alive:true},{id:'B',cap:2000,alive:true},{id:'C',cap:2000,alive:true},{id:'D',cap:1000,alive:true,old:true}], t:0, seen:{} }),
  layout(S){
    const n = S.servers.length, gap = Math.min(96, 340/Math.max(1,n-1)), top = 200 - gap*(n-1)/2;
    return { w:640, h:400, nodes:[
      {id:'users', kind:'client', x:70, y:200, label:'Shoppers'},
      {id:'lb', kind:'lb', x:240, y:200, label:'Load balancer', tools:'AWS ALB, NGINX, HAProxy, Envoy'},
      ...S.servers.map((s,i)=>({id:'s'+s.id, kind:'app', x:470, y:Math.round(top+gap*i), label:'Server '+s.id+(s.old ? ' (old)' : ''), cap:s.cap, down: s.alive ? 0 : 1, help: s.old ? 'An older machine with half the CPU of the others. It can serve 1,000 requests a second.' : 'Serves 2,000 requests a second. Click it to make it crash, click again to bring it back.'}))],
      edges:[['users','lb'], ...S.servers.map(s=>['lb','s'+s.id])] };
  },
  onNode(S, id){ const s = S.servers.find(x=>'s'+x.id===id); if(!s) return; opLbToggle(S, s); },
  controls: [
    {type:'range', key:'rps', label:'Traffic', min:500, max:14000, log:true, round:100, fmt:v=>rigFmt.rps(v)+' requests/s', at:'problem'},
    {type:'seg', key:'algo', label:'Algorithm', opts:[['rr','Round robin'],['least','Least connections'],['random','Random'],['hash','IP hash']], at:'experiment'},
    {type:'seg', key:'hc', label:'Health check every', opts:[[1,'1 s'],[5,'5 s'],[15,'15 s']], at:'experiment'},
    {type:'act', id:'add', label:'Add a server', run:S=>{ if(S.servers.length>=6) return toast('Six servers is the most this lab draws.'); const ids='ABCDEFGH'; const id = ids.split('').find(c=>!S.servers.some(s=>s.id===c)); S.servers.push({id, cap:2000, alive:true, upAt:S.t + S.hc*2}); }, at:'experiment'},
    {type:'act', id:'rm', label:'Remove a server', run:S=>{ if(S.servers.length<=1) return; S.servers.pop(); }, at:'experiment'},
    {type:'act', id:'killb', label:S=> S.servers.find(s=>s.id==='B' && !s.alive) ? 'Bring server B back' : 'Crash server B', run:S=>{ const b = S.servers.find(s=>s.id==='B'); if(b) opLbToggle(S, b); }, at:'experiment'},
  ],
  tick(S){ S.servers.forEach(s=>{ if(!s.alive && S.t >= s.deadAt + 2*S.hc) S.seen.detected = 1; }); },
  solve(S){
    const inPool = s=> s.alive ? (s.upAt==null || S.t >= s.upAt) : (S.t < s.deadAt + 2*S.hc);
    const pool = S.servers.filter(inPool);
    let w = S.servers.map(s=> inPool(s) ? 1 : 0);
    if(S.algo==='least') w = S.servers.map(s=> !inPool(s) ? 0 : (s.alive ? s.cap : 2*S.servers.reduce((a,x)=>a+x.cap,0)/S.servers.length));
    if(S.algo==='random'){ const n = Math.max(1, S.rps*.25), k = pool.length; w = S.servers.map((s,i)=>{ if(!inPool(s)) return 0; const p = 1/k, sd = Math.sqrt(n*p*(1-p)); return Math.max(0, n*p + sd*opGauss(S.t*31+i))/n; }); }
    const tw = w.reduce((a,b)=>a+b,0) || 1; w = w.map(x=>x/tw);
    if(S.algo==='hash' && pool.length){ const hot = pool.find(s=>s.id==='B') || pool[0]; w = S.servers.map((s,i)=> w[i]*.7 + (s===hot ? .3 : 0)); }
    const rows = S.servers.map((s,i)=>{ const load = S.rps*w[i]; const fail = !s.alive ? load : Math.max(0, load - s.cap); const u = s.alive ? load/s.cap : 0; const ms = s.old ? 12 : 8; return {s, load, fail, u, wait: ms/(1-Math.min(u,.97)), ok: load - fail}; });
    const failed = rows.reduce((a,r)=>a+r.fail, 0), ok = S.rps - failed;
    const p95 = 35 + opMixQ(rows.filter(r=>r.ok>0).map(r=>[r.ok, r.wait]), .95);
    const errPct = 100*failed/S.rps, busiest = rows.filter(r=>r.s.alive).sort((a,b)=>b.u-a.u)[0];
    const node = {users:{offered:S.rps, util:0}, lb:{offered:S.rps, served:S.rps, util:S.rps/60000, wait:.5}}, edge = {'users>lb':{rate:S.rps, fail:0}};
    rows.forEach(r=>{ node['s'+r.s.id] = {offered:r.load, served:r.ok, failed:r.fail, util:r.u, wait:r.wait}; edge['lb>s'+r.s.id] = {rate:r.load, fail:r.fail}; });
    if(busiest && busiest.u > 1) S.seen.over = 1;
    const undetected = rows.find(r=>!r.s.alive && r.load > 0);
    let say;
    if(!pool.length) say = `<b>No servers in the pool.</b> Every request fails. Add a server or bring one back.`;
    else if(undetected) say = `<b>Server ${undetected.s.id} is down, but the load balancer has not noticed yet.</b> Checks run every ${S.hc} s and two must fail, so for up to ${2*S.hc} s it keeps sending ${rigFmt.rps(undetected.load)} requests a second into a dead machine.${S.algo==='least' ? ' With least connections it gets even more: a server that fails instantly looks idle.' : ''}`;
    else if(busiest && busiest.u > 1) say = S.algo==='rr' || S.algo==='random' ? `<b>${S.algo==='rr' ? 'Round robin' : 'Random'} gives every server the same share</b>, ${rigFmt.rps(busiest.load)} a second each. Server ${busiest.s.id} can only take ${rigFmt.rps(busiest.s.cap)}, so ${rigFmt.rps(busiest.fail)} a second fail there while others have room.`
      : S.algo==='hash' ? `<b>IP hash pins one big office to server ${busiest.s.id}.</b> It gets ${Math.round(100*busiest.load/S.rps)}% of all traffic and overflows, however many servers you add.`
      : `<b>Every server is full.</b> ${rigFmt.rps(S.rps)} requests a second against ${rigFmt.rps(S.servers.filter(s=>s.alive).reduce((a,s)=>a+s.cap,0))} of capacity. Add servers.`;
    else if(busiest && busiest.u > .85) say = `Server ${busiest.s.id} is at ${Math.round(busiest.u*100)}%. Requests queue there, which is what pushes p95 to ${Math.round(p95)} ms.`;
    else say = `All servers have room. The busiest, ${busiest ? 'server '+busiest.s.id : '—'}, is at ${busiest ? Math.round(busiest.u*100) : 0}%.`;
    const extra = `<div class="op-bars" aria-label="Share of traffic per server">${rows.map(r=>`<div class="op-bar${!r.s.alive ? ' dead' : r.u>1 ? ' over' : r.u>.85 ? ' hot' : ''}"><span class="op-bar-l">${r.s.id}</span><span class="op-bar-t"><i style="width:${Math.min(100, 100*r.load/(r.s.cap*1.5))}%"></i><em style="left:${100/1.5}%"></em></span><span class="op-bar-v">${r.s.alive ? rigFmt.rps(r.load)+'/s · '+Math.round(r.u*100)+'%' : (r.load>0 ? rigFmt.rps(r.load)+'/s lost' : 'out of pool')}</span></div>`).join('')}</div>`;
    return { rig:{node, edge}, failed, errPct, p95, busiest,
      nums:[['Answered', rigFmt.rps(ok)+'/s'], ['Failed', rigFmt.pct(errPct), errPct>=1?'bad':errPct>0?'warn':''], ['p95 latency', rigFmt.ms(p95), p95>150?'warn':''], ['Busiest server', busiest ? busiest.s.id+' · '+Math.round(busiest.u*100)+'%' : '—', busiest && busiest.u>1?'bad':'']],
      say, extra, series: errPct };
  },
  chart: {label:'Failed requests', fmt:v=>rigFmt.pct(v), max:5, cap:1, capLabel:'1%'},
  beats: {
    problem: {h:'Monday, 9:00. The shop is slowing down', body:[
      'Last week one server ran the whole shop. Today traffic is climbing toward 5,000 requests a second, so you bought help: four servers behind a **load balancer**, one address in front of them all.',
      'Three servers are new. Server D is an older machine with half the CPU. Shoppers never see any of this: they only ever talk to the load balancer.',
      'Your job this morning: keep every request answered, quickly, even when a server dies.']},
    observe: {h:'Push the traffic up', body:['The load balancer starts with **round robin**: server A, then B, then C, then D, then A again. Drag the traffic toward 5,000 requests a second and watch the bars under the diagram.'],
      goalText:'Make one server overload', goal:(S,M)=> M.busiest && M.busiest.u > 1, won:'Server D went red first. Even shares overload the smallest machine.'},
    experiment: {h:'Change how traffic is split', body:['More controls are open now. Try each one and read the line under the numbers: it explains what the model is doing.'],
      list:['Switch to **Least connections**. D gets a smaller share because it finishes requests more slowly.','Click **Server B** to crash it. Count how many seconds requests keep failing, then try a 1 s health check.','Try **IP hash**. One office behind a single address sends 30% of traffic to the same server.','Add servers until nothing is red at 8,000 requests a second.'],
      goalText:'Crash a server and wait until the load balancer notices', goal:S=> !!S.seen.detected, won:'Detected. The failures stop once the health checks remove it.'},
    concept: {h:'Load balancing', body:['A **load balancer** is one address that hands each request to one of many identical servers, and stops using any server that fails its **health checks**. How it picks is the **algorithm**:'],
      table:[['Round robin','Each server in turn. Fair when servers are identical.'],['Least connections','The server with the fewest requests in progress. Adapts to slow or uneven servers.'],['Random','Pick any. Close to even at high traffic, lumpy at low traffic.'],['IP hash','The same user always goes to the same server. Useful for stickiness, risky when one address sends a lot.']],
      say:'I would put the servers behind a load balancer with least-connections routing and fast health checks, and keep the servers stateless so any one can answer any request.'},
    why: {h:'Why it works, in numbers', body:['Two numbers explain almost everything you saw. These update as you change the lab.'], live:(S,M)=>{
      const pool = S.servers.filter(s=>s.alive), cap = pool.reduce((a,s)=>a+s.cap,0);
      return `<div class="op-tbl"><div><b>Utilisation</b><span>traffic ÷ capacity = ${rigFmt.rps(S.rps)} ÷ ${rigFmt.rps(cap)} = <code>${Math.round(100*S.rps/Math.max(1,cap))}%</code> overall. Waiting time grows like 1 / (1 − u): at 50% a request waits 2× its work, at 90% 10×. That is why p95 explodes near the limit.</span></div>
        <div><b>Detection window</b><span>check interval × failures needed = ${S.hc} s × 2 = <code>${2*S.hc} s</code>. During that window a dead server still gets about ${rigFmt.rps(S.rps/Math.max(1,S.servers.length))} requests a second, so roughly <code>${rigFmt.rps(S.rps/Math.max(1,S.servers.length)*2*S.hc)}</code> requests fail before it is removed.</span></div>
        <div><b>Even is not fair</b><span>Round robin gives D the same ${rigFmt.rps(S.rps/Math.max(1,S.servers.length))}/s as A, but D has half the capacity, so D hits 100% at ${rigFmt.rps(1000*S.servers.length)} requests a second, long before the others.</span></div></div>`; }},
    challenge: {h:'Flash sale with a broken server', body:['Marketing just sent the email. Hold **6,000 requests a second** while **server B is dead**, with **under 0.5% failed** and **p95 under 150 ms**. You may use at most **6 servers**.'],
      goalText:'Hold it for 5 seconds', hold:5, goal:(S,M)=>{ const b = S.servers.find(s=>s.id==='B'); return S.rps >= 6000 && b && !b.alive && S.t >= b.deadAt + 2*S.hc && M.errPct < .5 && M.p95 < 150 && S.servers.length <= 6; },
      need:(S,M)=>{ const b = S.servers.find(s=>s.id==='B'); if(S.rps < 6000) return 'Traffic needs to be at least 6,000/s'; if(!b || b.alive) return 'Server B must be crashed'; if(S.t < b.deadAt + 2*S.hc) return 'Waiting for health checks to notice B'; if(M.errPct >= .5) return `Failed is ${rigFmt.pct(M.errPct)}, needs under 0.5%`; if(M.p95 >= 150) return `p95 is ${Math.round(M.p95)} ms, needs under 150`; return 'Too many servers'; },
      won:'Held. Capacity-aware routing and spare servers kept the sale alive.'},
    test: {h:'Check your understanding', quiz:[
      {q:'Round robin, four servers, one has half the capacity. Traffic rises. Which server fails first?', o:['The half-capacity one','All of them at once','The first in the list','None: round robin balances it'], a:0, why:'Each server gets the same share, so the smallest one reaches 100% first while the others still have room.'},
      {q:'Health checks every 10 s, three failures to mark a server down. How long can a dead server keep receiving traffic?', o:['10 s','About 30 s','3 s','It is removed at once'], a:1, why:'Interval × failures needed: 10 s × 3 = up to 30 s of requests sent into a dead machine.'},
      {q:'With least connections, a server starts failing every request instantly. What happens?', o:['It is removed immediately','It looks idle, so it receives more traffic','Nothing changes','Traffic is split evenly'], a:1, why:'Instant failures mean zero open connections, so it looks like the least busy server. Health checks, not the algorithm, must catch it.'}]},
    takeaway: {h:'What to remember', body:['Split traffic by **capacity**, not evenly. Detect failure **fast**, because every second of a dead server in the pool is lost requests. Keep servers **stateless** so any one of them can answer.'],
      say:'Behind the load balancer every app server is stateless and identical. I would route by least connections, health-check every couple of seconds, and keep about 30% headroom so losing one server does not overload the rest.'},
  },
};
export function opLbToggle(S, s){ if(s.alive){ s.alive = false; s.deadAt = S.t; } else { s.alive = true; s.upAt = S.t + 2*S.hc; } }
/* a smooth, repeatable wobble for the random algorithm */
export function opGauss(seed){ const r = rigRand(Math.floor(seed*1000)+1); let u = 0, v = 0; while(!u) u = r(); while(!v) v = r(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }

/* ================= Caching ================= */
export const OP_K = 10000, OP_ZIPF = (()=>{ const s = .9, w = Array.from({length:OP_K}, (_, k)=> 1/Math.pow(k+1, s)); const t = w.reduce((a,b)=>a+b,0); return w.map(x=>x/t); })();
OPS['caching'] = {
  scene: 'Product pages at lunchtime',
  model: [
    'The shop has 10,000 products. Views follow a Zipf curve: the most popular product gets about 1 view in 9, the 100th about 1 in 600, which is what real catalogues look like.',
    'A product stays in Redis for *TTL* seconds after it is read from the database. A product viewed *r* times a second therefore hits the cache with probability r·T / (1 + r·T): one miss per expiry. Only the most popular products fit in the cache memory you choose.',
    'Postgres serves 4,000 cheap queries a second. The best-seller query on the hottest product costs 400 ms. When that entry expires, every view of it misses until one query refills it, unless a stampede guard lets one request refill while the others wait.',
    'Staleness: prices change for 5 random products a second. With TTL-only invalidation a changed product keeps its old price until it expires; deleting the entry on write removes that window.',
  ],
  init: ()=>({ rps:6000, on:false, ttl:60, mem:2000, inval:'ttl', guard:false, t:0, flushAt:null, seen:{}, spike:0 }),
  layout(S){ return { w:600, h:300, nodes:[
    {id:'users', kind:'client', x:62, y:150, label:'Shoppers'},
    {id:'app', kind:'app', x:210, y:150, label:'App servers', n:8, cap:4000},
    ...(S.on ? [{id:'cache', kind:'cache', x:380, y:62, label:'Redis', tools:'Redis, Memcached, Valkey'}] : []),
    {id:'db', kind:'sql', x:500, y:190, label:'Postgres', tools:'PostgreSQL, MySQL'}],
    edges: S.on ? [['users','app'],['app','cache'],['cache','db'],['app','db']] : [['users','app'],['app','db']] }; },
  controls: [
    {type:'range', key:'rps', label:'Product views', min:500, max:40000, log:true, round:100, fmt:v=>rigFmt.rps(v)+'/s', at:'problem'},
    {type:'toggle', key:'on', label:'Redis cache', at:'observe'},
    {type:'range', key:'ttl', label:'TTL', min:1, max:3600, log:true, round:1, fmt:v=> v<60 ? v+' s' : v<3600 ? Math.round(v/60)+' min' : '1 h', at:'experiment'},
    {type:'range', key:'mem', label:'Cache holds', min:50, max:10000, log:true, round:50, fmt:v=>rigFmt.rps(v)+' products', at:'experiment'},
    {type:'seg', key:'inval', label:'On price change', opts:[['ttl','Wait for TTL'],['del','Delete the entry']], at:'experiment'},
    {type:'toggle', key:'guard', label:'Stampede guard', at:'experiment'},
    {type:'act', id:'flush', label:'Flush the cache', run:S=>{ S.flushAt = S.t; }, at:'experiment'},
  ],
  changed(S, k){ if(k==='on' && S.on) S.flushAt = S.t; },
  solve(S){
    const reads = S.rps, T = S.ttl, warmFor = S.flushAt==null ? 1e9 : S.t - S.flushAt;
    let H = 0, stale = 0;
    if(S.on){
      const lim = Math.min(OP_K, S.mem), u = 5/OP_K;
      for(let k=0;k<lim;k++){ const p = OP_ZIPF[k], r = reads*p, hk = (r*T/(1+r*T)) * (1 - Math.exp(-r*Math.max(0,warmFor)));
        H += p*hk; if(S.inval==='ttl') stale += p*hk*Math.min(1, u*T/2); }
    }
    /* stampede: the hottest product's entry expires every TTL seconds */
    const dbBase = reads*(1-H) + reads*.02;
    const uBase = dbBase/4000, refill = .4/(1-Math.min(.95, uBase));
    let spike = 0;
    if(S.on && OP_K && Math.min(OP_K, S.mem) > 0){
      const r0 = reads*OP_ZIPF[0], phase = (S.t % T);
      if(phase < Math.max(.25, refill)) spike = S.guard ? 1 : r0*refill;
    }
    S.spike = spike;
    if(spike > 50) S.seen.stampede = 1;
    /* 100 database connections: each heavy refill query holds one for its whole duration */
    const connUse = uBase + (spike/100);
    const dbUtil = Math.max(uBase, connUse);
    const dbFail = dbUtil > 1 ? dbBase*(1 - 1/dbUtil) : 0;
    const appCap = 8*4000, appFail = Math.max(0, reads - appCap);
    const errPct = 100*(appFail + dbFail)/reads;
    const wDb = 6/(1-Math.min(.97, dbUtil)), wApp = 8/(1-Math.min(.97, reads/appCap));
    const p95 = 35 + opMixQ([[H, wApp + 1], [1-H, wApp + wDb]], .95);
    const node = {users:{offered:reads}, app:{offered:reads, served:reads-appFail, failed:appFail, util:reads/appCap, wait:wApp}, db:{offered:dbBase, failed:dbFail, util:dbUtil, wait:wDb}};
    const edge = {'users>app':{rate:reads, fail:appFail}, 'app>db':{rate: S.on ? reads*.02 : dbBase, fail: dbFail*(S.on ? .02 : 1)}};
    if(S.on){ node.cache = {offered:reads, util:reads/100000, wait:1, hits:reads*H}; edge['app>cache'] = {rate:reads, fail:0}; edge['cache>db'] = {rate:reads*(1-H) + (spike>1?spike:0), fail:dbFail}; }
    if(!S.on && dbUtil > 1) S.seen.dbOver = 1;
    let say;
    if(!S.on && dbUtil > 1) say = `<b>Postgres is drowning.</b> Every view runs the product query: ${rigFmt.rps(dbBase)} a second against a limit of 4,000. Turn on the Redis cache.`;
    else if(!S.on) say = `Every view goes to Postgres, which is ${Math.round(dbUtil*100)}% busy. It works now, but each extra shopper adds a database query.`;
    else if(spike > 50 && !S.guard) say = `<b>Stampede.</b> The best-seller's cache entry just expired, and ${Math.round(spike)} views missed at the same moment, each starting the same 400 ms query. That is ${Math.round(spike)} of 100 database connections.`;
    else if(warmFor < 10 && H < .8) say = `The cache is cold. Each product misses once before it is stored, so Postgres takes the full load for a few seconds while the hit ratio climbs (${Math.round(H*100)}% now).`;
    else if(H < .7) say = `Only ${Math.round(H*100)}% of views hit the cache. ${S.mem < 1000 ? 'The cache is too small: most products do not fit.' : S.ttl < 10 ? 'The TTL is so short that entries expire before they are reused.' : ''}`;
    else say = `Redis answers ${Math.round(H*100)}% of views in about a millisecond, so Postgres sees ${rigFmt.rps(dbBase)} queries a second instead of ${rigFmt.rps(reads*1.02)}.${stale > .005 ? ` But ${rigFmt.pct(stale*100)} of views show an old price.` : ''}`;
    return { rig:{node, edge}, H, stale, dbUtil, errPct, p95,
      nums:[['Hit ratio', S.on ? rigFmt.pct(H*100) : 'cache off'], ['Postgres busy', (dbUtil > 9.99 ? 'over 999%' : rigFmt.pct(dbUtil*100)), dbUtil>1?'bad':dbUtil>.7?'warn':''], ['p95 latency', rigFmt.ms(p95), p95>100?'warn':''], ['Stale prices', S.on ? rigFmt.pct(stale*100) : '0%', stale>.01?'warn':'']],
      say, series: dbUtil*100 };
  },
  chart: {label:'Postgres busy', fmt:v=>Math.round(v)+'%', max:120, cap:100, capLabel:'100%'},
  beats: {
    problem: {h:'Lunchtime, and product pages take a second', body:['Every product view runs the same query: fetch the product, its price, its stock and its reviews. A product changes a few times a week, but it is read thousands of times an hour.','Right now there is no cache. Every one of those reads goes to Postgres.']},
    observe: {h:'Find the limit', body:['Push product views past 5,000 a second with the cache off and watch Postgres.'], goalText:'Overload Postgres with the cache off', goal:(S,M)=> !S.on && M.dbUtil > 1, won:'Postgres hit its limit: every view is a query.'},
    experiment: {h:'Turn the cache on, then break it', body:['With Redis on, the app looks in the cache first and only asks Postgres on a miss, then stores the answer. Try these:'],
      list:['Turn **Redis** on and watch the hit ratio climb as the cache warms.','Shrink **Cache holds** to 100 products. Popular products still fit, so the hit ratio falls less than you expect.','Drop the **TTL** to 5 s and watch Postgres spike every 5 s: a **stampede** on the best-seller.','Turn on the **stampede guard**, then try **Flush the cache**.'],
      goalText:'Get the hit ratio above 90%', goal:(S,M)=> S.on && M.H > .9, won:'Above 90%: most reads never touch the database.'},
    concept: {h:'Caching', body:['A **cache** keeps a copy of hot data in memory, close to the code that needs it. The usual pattern is **cache-aside**: read the cache, on a miss read the database and store the result with a **TTL**.'],
      table:[['Hit ratio','Share of reads the cache answers. Most of the benefit comes from the most popular items.'],['TTL','How long an entry lives. Longer means more hits but older data.'],['Eviction','When memory is full, drop the least recently used entries.'],['Invalidation','On a write, delete the entry so the next read fetches the new value.'],['Stampede','A hot entry expires and many requests rebuild it at once.']]},
    why: {h:'Why it works, in numbers', body:['The hit ratio of one product depends on how often it is read (r) and how long it lives (T).'], live:(S,M)=>{
      const r0 = S.rps*OP_ZIPF[0], r100 = S.rps*OP_ZIPF[99], r5k = S.rps*OP_ZIPF[4999], h = r=> r*S.ttl/(1+r*S.ttl);
      return `<div class="op-tbl"><div><b>Best-seller</b><span>${rigFmt.rps(r0)} views/s × ${S.ttl} s → r·T/(1+r·T) = <code>${rigFmt.pct(100*h(r0))}</code></span></div>
        <div><b>100th product</b><span>${r100.toFixed(1)} views/s → <code>${rigFmt.pct(100*h(r100))}</code></span></div>
        <div><b>5,000th product</b><span>${r5k.toFixed(2)} views/s → <code>${rigFmt.pct(100*h(r5k))}</code> ${S.mem < 5000 ? '(and it does not fit in the cache)' : ''}</span></div>
        <div><b>Stampede size</b><span>views of the best-seller during one 400 ms refill: ${rigFmt.rps(r0)} × 0.4 s ≈ <code>${Math.round(r0*.4)}</code> identical queries, unless one request refills and the rest wait.</span></div></div>`; }},
    challenge: {h:'Black Friday', body:['Serve **20,000 product views a second** with **Postgres under 70% busy**, **p95 under 120 ms** and **under 1% stale prices**. It must hold for 10 seconds, which is longer than a short TTL.'],
      goalText:'Hold it for 10 seconds', hold:10, goal:(S,M)=> S.rps >= 20000 && M.dbUtil < .7 && M.p95 < 120 && M.stale < .01 && M.errPct < .1,
      need:(S,M)=> S.rps < 20000 ? 'Views need to be at least 20,000/s' : M.dbUtil >= .7 ? `Postgres is ${Math.round(M.dbUtil*100)}% busy` : M.p95 >= 120 ? `p95 is ${Math.round(M.p95)} ms` : `Stale prices at ${rigFmt.pct(M.stale*100)}`,
      won:'Held through the peak. A big cache, a guarded hot key and delete-on-write did it.'},
    test: {h:'Check your understanding', quiz:[
      {q:'A product is read 10 times a second. Its TTL goes from 30 s to 60 s. What happens to its hit ratio?', o:['It doubles','It barely changes: 99.7% to 99.8%','It halves','It drops to zero'], a:1, why:'r·T/(1+r·T): 300/301 versus 600/601. Popular items are already near 100%; TTL matters for the long tail.'},
      {q:'Which change stops a stampede on one hot key?', o:['A longer TTL on every key','Letting one request refill while others wait','More database replicas','A smaller cache'], a:1, why:'Single-flight (or a lock, or refreshing early) turns hundreds of identical queries into one. Longer TTLs only make stampedes rarer.'},
      {q:'You delete the cache entry when a price changes. How can an old price still appear?', o:['It cannot','A slow read can store the old value after the delete','Redis ignores deletes','The TTL overrides the delete'], a:1, why:'Read old value → write happens → delete → slow read stores its old value. Short TTLs or versioned keys bound that race.'}]},
    takeaway: {h:'What to remember', body:['Cache what is read far more often than it changes. Popularity is skewed, so a small cache catches most reads. Delete on write, put a TTL on everything, and guard hot keys against stampedes.'],
      say:'Product reads go through Redis with cache-aside and a TTL of a few minutes. On writes I delete the key. For the hottest keys I add request coalescing so an expiry triggers one database query, not hundreds.'},
  },
};

/* ================= Databases: replication and sharding ================= */
export function opDbInit(){ return { rps:3000, reads:.9, replicas:0, shards:1, sync:false, primaryUp:true, failAt:null, hot:false, salt:false, t:0, lag:.02, lost:0, seen:{} }; }
export const OP_DB_MODEL = [
  'A primary takes every write: 1,500 writes a second, or 4,000 reads a second, or a mix of the two. A read replica serves 4,000 reads a second and spends a little of its time applying the primary\'s writes (it can apply 8,000 a second).',
  'With replicas, reads go to the replicas and writes to the primary. With shards, keys are split evenly by hash, so each shard gets 1/n of the traffic. A hot seller produces 10% of all writes, all on one shard, unless its key is split ("salted") over four shards.',
  'Asynchronous replication: a write is confirmed before replicas have it, so replicas run behind by the replication lag (20 ms when they keep up; growing when they cannot). A user who saves and reads again 300 ms later, from a replica, sees old data with probability lag ÷ 300 ms. Synchronous replication waits for a replica, adding 3 ms to every write, but nothing confirmed is ever lost.',
  'When the primary dies, writes to it fail. With a replica, failover takes 10 s to detect and 5 s to promote. With async replication, the writes inside the lag window at that moment are lost.',
];
export function opDbLayout(S){
  const nodes = [{id:'app', kind:'app', x:80, y:170, label:'App servers', n:4}, {id:'prim', kind:'sql', x:300, y:170, label: S.shards>1 ? `Primaries` : 'Primary', n:S.shards, help:'Takes every write for its shard.', down: S.primaryUp ? 0 : 1}];
  const edges = [['app','prim']];
  if(S.replicas){ nodes.push({id:'rep', kind:'sql', x:500, y:170, label:'Read replicas', n:S.replicas*S.shards, help:'Serves reads and applies a copy of every write.'}); edges.push(['prim','rep'], ['app','rep']); }
  return {w:600, h:320, nodes, edges};
}
export function opDbSolve(S){
  const W = S.rps*(1-S.reads), R = S.rps*S.reads, n = S.shards;
  const hotShare = S.hot ? .10 : 0, hotPer = S.salt ? Math.min(n, 4) : 1;
  const wShard = i=> W*(1-hotShare)/n + (i < hotPer ? W*hotShare/hotPer : 0);
  const wMax = wShard(0), rPer = R/n;
  const failing = !S.primaryUp;
  /* primary: writes plus (if there are no replicas) reads */
  const primReads = S.replicas ? 0 : rPer;
  const uPrim = wMax/1500 + primReads/4000;
  const uRep = S.replicas ? (rPer/S.replicas)/4000 + wMax/8000 : 0;
  /* replication lag */
  if(S.replicas && !S.sync){ if(uRep > 1) S.lag += .25*(uRep-1)*2; else S.lag = Math.max(.02, S.lag - .25*.5); } else S.lag = S.replicas ? 0 : 0;
  const writeFail = failing ? W*(1/n) : (uPrim > 1 ? Math.min(W, (uPrim-1)/uPrim * (wMax + primReads)) : 0);
  const readFail = failing && !S.replicas ? R/n : (uRep > 1 ? R*(1-1/uRep) : 0);
  const failed = writeFail + readFail, errPct = 100*failed/S.rps;
  const wPrim = 6/(1-Math.min(.97, uPrim)) + (S.sync && S.replicas ? 3 : 0), wRep = 4/(1-Math.min(.97, uRep));
  const p95 = 35 + 8 + opMixQ([[W, wPrim], [R, S.replicas ? wRep : wPrim]], .95);
  const stale = S.replicas && !S.sync ? Math.min(1, S.lag/.3) : 0;
  const node = {app:{offered:S.rps, util:S.rps/(4*2000), wait:8}, prim:{offered:W + primReads*n, util: failing ? 0 : uPrim, failed:writeFail, wait:wPrim}};
  const edge = {'app>prim':{rate:W + primReads*n, fail:writeFail}};
  if(S.replicas){ node.rep = {offered:R, util:uRep, failed:readFail, wait:wRep}; edge['app>rep'] = {rate:R, fail:readFail}; edge['prim>rep'] = {rate:W, fail:0}; }
  if(uPrim > 1) S.seen.primOver = 1;
  return {W, R, uPrim, uRep, wMax, errPct, p95, stale, failing, node, edge};
}
export function opDbTick(S){
  if(!S.primaryUp && S.replicas && S.failAt!=null && S.t >= S.failAt + 15){ S.primaryUp = true; S.replicas -= 1; S.failAt = null; S.seen.failover = 1; toast('Failover done: a replica is the new primary.'); }
}
export function opDbKill(S){ if(!S.primaryUp) return; S.primaryUp = false; S.failAt = S.t; S.lost = S.sync || !S.replicas ? 0 : Math.round(S.rps*(1-S.reads)/S.shards * S.lag); S.seen.killed = 1; }
export const OP_DB_NUMS = (S, D)=> [['Failed', rigFmt.pct(D.errPct), D.errPct>=1?'bad':D.errPct>0?'warn':''], ['p95 latency', rigFmt.ms(D.p95), D.p95>150?'warn':''], ['Busiest primary', S.primaryUp ? rigFmt.pct(Math.min(999,D.uPrim*100)) : 'down', D.uPrim>1 || !S.primaryUp ? 'bad' : D.uPrim>.85 ? 'warn':''], S.replicas ? ['Replication lag', S.sync ? '0 (sync)' : opFmtS(S.lag), S.lag>.3?'warn':''] : ['Read replicas', 'none']];
export const OP_DB_CTL = (more)=> [
  {type:'range', key:'rps', label:'Traffic', min:500, max:40000, log:true, round:100, fmt:v=>rigFmt.rps(v)+' requests/s', at:'problem'},
  {type:'seg', key:'reads', label:'Workload', opts:[[.5,'Write-heavy 50%'],[.9,'90% reads'],[.99,'99% reads']], at:'observe'},
  {type:'range', key:'replicas', label:'Read replicas per shard', min:0, max:6, fmt:v=>String(v), at:'experiment'},
  {type:'seg', key:'sync', label:'Replication', opts:[[false,'Async'],[true,'Sync']], at:'experiment'},
  {type:'range', key:'shards', label:'Shards', min:1, max:8, fmt:v=>String(v), at:'experiment'},
  ...more,
  {type:'act', id:'kill', label:S=> S.primaryUp ? 'Crash the primary' : (S.replicas ? 'Failing over…' : 'Restore the primary'), run:S=>{ if(S.primaryUp) opDbKill(S); else if(!S.replicas){ S.primaryUp = true; S.failAt = null; } }, at:'experiment'},
];
export function opDbSay(S, D){
  if(!S.primaryUp) return S.replicas ? `<b>The primary is down.</b> Writes fail while the system detects it and promotes a replica (${Math.max(0, Math.ceil(S.failAt + 15 - S.t))} s left).${S.lost ? ` <b>${S.lost.toLocaleString('en-US')} confirmed writes were lost</b>: they were in the ${opFmtS(S.lag)} the replicas were behind.` : ' Nothing confirmed was lost.'}` : `<b>The only copy is down.</b> With no replica there is nothing to fail over to: writes and reads fail until someone restores it.`;
  if(D.uPrim > 1) return S.reads >= .9 && !S.replicas ? `<b>The primary is overloaded by reads.</b> ${rigFmt.rps(D.R)} reads a second all land on one machine. Add read replicas.` : `<b>The primary is overloaded by writes.</b> ${rigFmt.rps(D.wMax)} writes a second land on ${S.shards>1 ? 'the busiest shard' : 'one primary'}, which takes 1,500. Replicas cannot help: every replica must apply every write too.${S.hot && !S.salt ? ' The hot seller puts 10% of all writes on one shard.' : ''}`;
  if(D.uRep > 1) return `<b>The replicas cannot keep up</b>, so replication lag grows: ${opFmtS(S.lag)} and climbing. Users start to see old data.`;
  if(D.stale > .02) return `Replicas are ${opFmtS(S.lag)} behind, so ${rigFmt.pct(D.stale*100)} of users who save and immediately reload see their old data.`;
  return `Healthy. The busiest primary is at ${Math.round(D.uPrim*100)}%${S.replicas ? `, replicas at ${Math.round(D.uRep*100)}%` : ''}.`;
}
OPS['replication'] = {
  scene: 'A social app\'s profile service',
  model: OP_DB_MODEL, init: opDbInit, layout: opDbLayout, tick: opDbTick,
  controls: OP_DB_CTL([]),
  solve(S){ const D = opDbSolve(S); return { rig:{node:D.node, edge:D.edge}, ...D, nums: OP_DB_NUMS(S, D).concat([['Stale reads', rigFmt.pct(D.stale*100), D.stale>.01?'warn':'']]), say: opDbSay(S, D), series: S.replicas && !S.sync ? S.lag*1000 : 0 }; },
  chart: {label:'Replication lag (ms)', fmt:v=>Math.round(v)+' ms', max:400, cap:300, capLabel:'300 ms'},
  beats: {
    problem: {h:'One database, and it is at 95%', body:['The profile service is 90% reads: people look at profiles far more than they edit them. Everything runs on one Postgres server, and it is close to its limit.']},
    observe: {h:'Find the limit', body:['Push traffic to 6,000 requests a second and watch the primary.'], goalText:'Overload the primary', goal:(S,D)=> D.uPrim > 1, won:'One machine cannot serve every read and every write.'},
    experiment: {h:'Copy the data', body:['A **read replica** is a copy of the primary that serves reads. Try:'], list:['Add **replicas** and watch the reads move off the primary.','Switch to **Write-heavy**: replicas stop helping, because each one applies every write too.','**Crash the primary**, with async and then with sync replication, and compare what is lost.'],
      goalText:'Crash the primary and let it fail over', goal:S=> !!S.seen.failover, won:'A replica took over. Check whether anything was lost.'},
    concept: {h:'Replication', body:['The **primary** takes writes and streams them to **replicas** that serve reads.'], table:[['Asynchronous','Confirm the write, then copy it. Fast, but replicas lag and a crash can lose the last writes.'],['Synchronous','Wait for a replica before confirming. No loss, slower writes.'],['Replication lag','How far behind a replica is. Causes "I saved it but it is gone" bugs.'],['Failover','Promote a replica when the primary dies. Takes seconds and needs a clear leader.']]},
    why: {h:'Why it works, in numbers', body:['Reads divide across copies; writes do not.'], live:(S,D)=> `<div class="op-tbl"><div><b>Reads</b><span>${rigFmt.rps(D.R)}/s ÷ ${Math.max(1,S.replicas)} replica${S.replicas===1?'':'s'} per shard = <code>${rigFmt.rps(D.R/Math.max(1,S.replicas)/S.shards)}/s each</code></span></div><div><b>Writes</b><span>every copy applies all ${rigFmt.rps(D.W)}/s, so replicas add no write capacity</span></div><div><b>Stale reads</b><span>lag ÷ 300 ms re-read time = ${S.sync?'0 (sync)':opFmtS(S.lag)+' ÷ 300 ms'} = <code>${rigFmt.pct(D.stale*100)}</code></span></div><div><b>Loss on crash</b><span>writes/s × lag = ${rigFmt.rps(D.W/S.shards)} × ${S.sync?'0':opFmtS(S.lag)} ≈ <code>${S.sync || !S.replicas ? 0 : Math.round(D.W/S.shards*S.lag)}</code> writes</span></div></div>`},
    challenge: {h:'Launch day', body:['Serve **12,000 requests a second at 90% reads** with **under 1% failed**, **under 1% stale reads**, and a setup that **loses no confirmed writes** if the primary dies.'],
      goalText:'Hold it for 5 seconds', hold:5, goal:(S,D)=> S.rps >= 12000 && S.reads===.9 && D.errPct < 1 && D.stale < .01 && S.replicas > 0 && S.sync && S.primaryUp,
      need:(S,D)=> S.rps < 12000 ? 'Traffic must be at least 12,000/s' : S.reads!==.9 ? 'Workload must be 90% reads' : !S.replicas ? 'You need replicas to survive a crash' : !S.sync ? 'Async replication can lose confirmed writes' : D.errPct >= 1 ? `Failed is ${rigFmt.pct(D.errPct)}` : 'Stale reads too high',
      won:'Enough replicas for the reads, and sync replication so a crash loses nothing.'},
    test: {h:'Check your understanding', quiz:[
      {q:'Adding read replicas increases which capacity?', o:['Writes','Reads','Both equally','Neither'], a:1, why:'Each replica serves reads but must also apply every write, so write capacity stays the primary\'s.'},
      {q:'Async replicas are 200 ms behind, writes run at 2,000 a second, and the primary dies. How many confirmed writes can be lost?', o:['None','About 400','About 2,000','All of them'], a:1, why:'2,000 writes/s × 0.2 s ≈ 400 writes that the primary confirmed but no replica had.'},
      {q:'A user saves their bio, reloads, and sees the old one. Most likely cause?', o:['The write failed','The reload read from a lagging replica','The cache is too big','DNS'], a:1, why:'Route a user\'s reads to the primary for a few seconds after they write ("read your writes"), or wait for the replica to catch up.'}]},
    takeaway: {h:'What to remember', body:['Replicas scale reads and give you a standby, but every replica pays for every write. Async is fast and can lose the last writes; sync is safe and slower. Plan for lag in the product, not just the database.'],
      say:'Reads go to replicas, writes to the primary. I would use semi-synchronous replication so at least one replica has every confirmed write, and route a user\'s own reads to the primary right after they write.'},
  },
};
OPS['sharding'] = {
  scene: 'An orders database at peak',
  model: OP_DB_MODEL, layout: opDbLayout, tick: opDbTick,
  init: ()=> Object.assign(opDbInit(), {reads:.5, rps:2000}),
  controls: OP_DB_CTL([{type:'toggle', key:'hot', label:'Hot seller', at:'experiment'}, {type:'toggle', key:'salt', label:'Split the hot key', at:'experiment'}]),
  solve(S){ const D = opDbSolve(S); return { rig:{node:D.node, edge:D.edge}, ...D, nums: OP_DB_NUMS(S, D), say: opDbSay(S, D), series: Math.min(200, D.uPrim*100) }; },
  chart: {label:'Busiest primary', fmt:v=>Math.round(v)+'%', max:150, cap:100, capLabel:'100%'},
  beats: {
    problem: {h:'Too many writes for one machine', body:['Orders are half reads and half writes. One primary can take 1,500 writes a second. A sale is coming that will bring 8,000.']},
    observe: {h:'Find the write limit', body:['With the write-heavy workload, push traffic to 4,000 requests a second.'], goalText:'Overload the primary with writes', goal:(S,D)=> D.uPrim > 1 && S.reads <= .5, won:'2,000 writes a second, one machine that takes 1,500.'},
    experiment: {h:'Split the data', body:['**Sharding** splits the rows across several primaries by key, so each one takes only part of the writes.'], list:['Add **replicas** first. They do not help writes.','Add **shards** and watch the busiest primary drop.','Turn on the **hot seller**: 10% of all writes share one key, so one shard is always busiest.','Turn on **Split the hot key** to spread that seller over four shards.'],
      goalText:'Get under 70% with 4 or more shards', goal:(S,D)=> S.shards >= 4 && D.uPrim < .7 && S.rps >= 4000 && S.reads<=.5, won:'Each shard takes a quarter of the writes.'},
    concept: {h:'Sharding', body:['Pick a **shard key**, like the order\'s user id. A hash of the key decides the shard, so each shard holds a slice of the data and takes a slice of the writes.'], table:[['Hash sharding','Even spread. Range queries hit every shard.'],['Range sharding','Good for ranges. New keys pile onto the last shard.'],['Hot key','One key with outsized traffic overloads its shard. Split it or cache it.'],['Resharding','Moving data when you add shards. Consistent hashing keeps it small.']]},
    why: {h:'Why it works, in numbers', body:['Per-shard load is total load divided by the number of shards, plus whatever the hot key adds.'], live:(S,D)=> `<div class="op-tbl"><div><b>Even share</b><span>${rigFmt.rps(D.W)} writes/s × ${S.hot?'90%':'100%'} ÷ ${S.shards} shards = <code>${rigFmt.rps(D.W*(S.hot?.9:1)/S.shards)}/s</code></span></div><div><b>Hot seller</b><span>${S.hot ? `10% of writes = ${rigFmt.rps(D.W*.1)}/s, ${S.salt ? 'split over '+Math.min(S.shards,4)+' shards' : 'all on one shard'}` : 'off'}</span></div><div><b>Busiest shard</b><span><code>${rigFmt.rps(D.wMax)}/s</code> of 1,500 = ${Math.round(D.wMax/15)}%</span></div></div>`},
    challenge: {h:'The big sale', body:['Take **16,000 requests a second at 50% writes** with the **hot seller on**, under **1% failed**, and **p95 under 100 ms**.'],
      goalText:'Hold it for 5 seconds', hold:5, goal:(S,D)=> S.rps >= 16000 && S.reads<=.5 && S.hot && D.errPct < 1 && D.p95 < 100 && S.primaryUp,
      need:(S,D)=> S.rps < 16000 ? 'Traffic must be at least 16,000/s' : S.reads > .5 ? 'Use the write-heavy workload' : !S.hot ? 'Turn the hot seller on' : D.errPct >= 1 ? `Failed is ${rigFmt.pct(D.errPct)}` : (!S.replicas && D.uPrim > .85) ? `p95 is ${Math.round(D.p95)} ms. Each primary is also serving reads` : `p95 is ${Math.round(D.p95)} ms`,
      won:'Enough shards for the writes, and the hot key split so no shard takes it alone.'},
    test: {h:'Check your understanding', quiz:[
      {q:'Why don\'t read replicas fix a write bottleneck?', o:['They are slower','Every replica must apply every write','They only store indexes','They do, with enough of them'], a:1, why:'Replication copies all writes everywhere. Only splitting the data reduces writes per machine.'},
      {q:'8 shards, 8,000 writes a second, one key takes 10% of writes. Roughly how many writes hit the busiest shard?', o:['1,000/s','1,700/s','800/s','8,000/s'], a:1, why:'7,200 ÷ 8 = 900 for everyone, plus all 800 of the hot key on one shard: about 1,700.'},
      {q:'You shard orders by user_id. Which query gets expensive?', o:['A user\'s own orders','All orders for one product','One order by id and user','Inserting an order'], a:1, why:'Orders for one product are spread over every shard, so the query must ask all of them and merge (scatter-gather).'}]},
    takeaway: {h:'What to remember', body:['Shard when writes or data outgrow one machine. The shard key decides everything: it should spread load evenly and keep the common queries on one shard. Watch for hot keys.'],
      say:'I would shard orders by user_id with consistent hashing, so a user\'s orders live on one shard. Very hot sellers get their keys salted across shards, and product-wide queries go to a separate search index.'},
  },
};

/* ================= Queues ================= */
OPS['queues'] = {
  scene: 'Checkout and the payment workers',
  model: [
    'Checkouts add one job a second each to the queue. Each worker processes 60 jobs a second. A job fails with the probability you set and is retried up to the limit; after that it goes to the dead-letter queue (DLQ), if there is one.',
    'Poison messages are 1% of jobs that fail every time (a malformed order). With unlimited retries and no DLQ they are retried forever and keep taking worker time.',
    'Each tick: waiting jobs grow by new jobs plus retries, and shrink by what the workers finish. The age of the oldest job is waiting jobs ÷ jobs finished per second (Little\'s law).',
  ],
  init: ()=>({ rate:200, workers:4, fail:2, retries:3, dlq:true, poison:false, depth:0, dlqN:0, stuck:0, t:0, burstUntil:0, burstMax:0, seen:{} }),
  layout(S){ return {w:640, h:300, nodes:[
    {id:'checkout', kind:'app', x:70, y:130, label:'Checkout', n:3},
    {id:'q', kind:'queue', x:230, y:130, label:'Orders queue', tools:'SQS, RabbitMQ, Kafka', depth:S.depth},
    {id:'w', kind:'worker', x:390, y:130, label:'Payment workers', n:S.workers},
    {id:'db', kind:'sql', x:550, y:130, label:'Payments DB'},
    ...(S.dlq ? [{id:'dlq', kind:'queue', x:390, y:250, label:'Dead letters', depth:S.dlqN, help:'Jobs that failed every retry wait here for a person to look at them.'}] : [])],
    edges: [['checkout','q'],['q','w'],['w','db'], ...(S.dlq ? [['w','dlq']] : [])] }; },
  controls: [
    {type:'range', key:'rate', label:'Checkouts', min:20, max:2000, log:true, round:10, fmt:v=>rigFmt.rps(v)+'/s', at:'problem'},
    {type:'act', id:'burst', label:'Flash sale burst (5× for 20 s)', run:S=>{ S.burstUntil = S.t + 20; S.burstMax = 0; S.seen.burst = 1; }, at:'observe'},
    {type:'range', key:'workers', label:'Workers', min:1, max:40, fmt:v=>String(v), at:'experiment'},
    {type:'range', key:'fail', label:'Job failure rate', min:0, max:50, fmt:v=>v+'%', at:'experiment'},
    {type:'seg', key:'retries', label:'Retries', opts:[[0,'0'],[1,'1'],[3,'3'],[5,'5'],[99,'Forever']], at:'experiment'},
    {type:'toggle', key:'dlq', label:'Dead-letter queue', at:'experiment'},
    {type:'toggle', key:'poison', label:'Poison messages', at:'experiment'},
  ],
  changed(S, k){ if(k==='dlq' && !S.dlq && S.retries!==99){ /* without a DLQ, a job that runs out of retries is dropped */ } },
  tick(S, dt){
    const burst = S.t < S.burstUntil, rate = S.rate*(burst ? 5 : 1), f = S.fail/100, r = S.retries===99 || !S.dlq && S.retries===99 ? Infinity : S.retries;
    const inJobs = rate*dt, poisonIn = S.poison ? inJobs*.01 : 0, normalIn = inJobs - poisonIn;
    const attempts = r===Infinity ? (f<1 ? 1/(1-f) : 50) : (f===1 ? r+1 : (1 - Math.pow(f, r+1))/(1-f));
    const work = normalIn*attempts;
    const cap = S.workers*60*dt;
    /* poison: with unlimited retries they stay forever and keep consuming attempts */
    if(r===Infinity) S.stuck += poisonIn; else S.dlqOut = (S.dlqOut||0);
    const poisonWork = r===Infinity ? Math.min(cap*.9, S.stuck*.5) : poisonIn*(r+1);
    const avail = Math.max(0, cap - poisonWork);
    S.depth = Math.max(0, S.depth + work - avail);
    const done = Math.min(work + Math.max(0, S.depth), avail);
    S.thru = done/dt; S.cap = cap/dt;
    const toDlq = (r===Infinity ? 0 : normalIn*Math.pow(f, r+1) + poisonIn);
    if(S.dlq) S.dlqN += toDlq; else S.dropped = (S.dropped||0) + toDlq;
    S.lagS = S.thru > 0 ? S.depth/(Math.min(S.thru, avail/dt) || 1) : (S.depth > 0 ? 999 : 0);
    if(burst) S.burstMax = Math.max(S.burstMax, S.lagS);
    if(!burst && S.burstUntil && S.t >= S.burstUntil && S.t < S.burstUntil + .3){ S.seen.burstDone = 1; S.lastBurstMax = S.burstMax; }
    if(S.depth > 1000) S.seen.backlog = 1;
    if(S.stuck > 0) S.seen.stuck = 1;
  },
  solve(S){
    const burst = S.t < S.burstUntil, rate = S.rate*(burst?5:1);
    const node = {checkout:{offered:rate, util:rate/6000, wait:5}, q:{offered:rate, util:Math.min(1.2, S.depth/20000), wait:1},
      w:{offered:S.thru||0, util: S.cap ? Math.min(1.5, ((S.thru||0) + (S.depth>1?S.cap:0)*.0)/S.cap + (S.depth > 50 ? 1 : 0)*.0 + (S.thru||0)/S.cap*0) : 0, wait:16}, db:{offered:S.thru||0, util:(S.thru||0)/4000, wait:6}};
    node.w.util = S.cap ? (S.depth > 50 ? 1.02 : (S.thru||0)/S.cap) : 0;
    const edge = {'checkout>q':{rate, fail:0}, 'q>w':{rate:S.thru||0, fail:0}, 'w>db':{rate:(S.thru||0)*(1-S.fail/100), fail:0}};
    if(S.dlq){ node.dlq = {offered:0, util:0, wait:0}; edge['w>dlq'] = {rate: rate*(S.poison ? .01 : 0) + rate*Math.pow(S.fail/100, (S.retries===99?50:S.retries)+1), fail:0}; }
    const lag = S.lagS || 0;
    let say;
    if(S.stuck > 1 && S.retries===99) say = `<b>Poison messages are stuck.</b> ${Math.round(S.stuck)} jobs that can never succeed are retried forever and eat ${Math.round(100*Math.min(.9, S.stuck*.5/((S.cap||1)*.25)))}% of worker time. Cap the retries and add a dead-letter queue.`;
    else if(S.depth > 1 && lag > 5) say = `<b>The queue is growing.</b> ${rigFmt.rps(rate)} jobs a second arrive${S.fail ? ` (plus ${S.fail}% retries)` : ''}, the workers finish ${rigFmt.rps(S.thru||0)}. The oldest order has waited ${opFmtS(lag)}. Checkout still answers instantly: the queue absorbs the burst.`;
    else if(S.depth > 1) say = `Draining: ${Math.round(S.depth).toLocaleString('en-US')} jobs waiting, oldest ${opFmtS(lag)}.`;
    else say = `Workers keep up: ${rigFmt.rps(S.thru||0)} jobs a second, ${Math.round(100*(S.thru||0)/(S.cap||1))}% of their capacity.${S.dlqN >= 1 ? ` ${Math.round(S.dlqN).toLocaleString('en-US')} jobs in the dead-letter queue for a person to check.` : ''}`;
    return { rig:{node, edge}, lag,
      nums:[['Waiting jobs', Math.round(S.depth).toLocaleString('en-US'), S.depth>5000?'bad':S.depth>500?'warn':''], ['Oldest job', opFmtS(lag), lag>30?'bad':lag>5?'warn':''], ['Finished', rigFmt.rps(S.thru||0)+'/s'], [S.dlq ? 'Dead letters' : 'Stuck forever', Math.round(S.dlq ? S.dlqN : S.stuck).toLocaleString('en-US'), (!S.dlq && S.stuck>0) ? 'bad' : '']],
      say, series: S.depth };
  },
  chart: {label:'Waiting jobs', fmt:v=>Math.round(v).toLocaleString('en-US'), max:1000},
  beats: {
    problem: {h:'The payment provider is slow today', body:['Checkout used to call the payment provider directly. When the provider slowed down, every checkout waited with it, and at peak, checkouts timed out.','Now checkout drops a job on a **queue** and answers the shopper at once. Payment workers take jobs from the queue at their own pace.']},
    observe: {h:'Send a burst', body:['Press **Flash sale burst**: five times the checkouts for 20 seconds. Watch the queue fill, then drain.'], goalText:'Build a backlog of 1,000 jobs', goal:S=> !!S.seen.backlog, won:'The queue absorbed the burst. Nobody\'s checkout failed.'},
    experiment: {h:'Workers, failures and poison', body:['Try:'], list:['Add **workers** until the backlog drains in seconds.','Raise the **failure rate** to 20%: retries multiply the work.','Turn on **poison messages**, set retries to **Forever** and turn the **dead-letter queue** off. Watch them clog the workers.','Now cap retries at 3 and turn the dead-letter queue back on.'],
      goalText:'Get poison messages stuck, then free the workers', goal:S=> !!S.seen.stuck && S.retries!==99 && S.dlq, won:'Bad jobs now go to the dead-letter queue instead of looping forever.'},
    concept: {h:'Message queues', body:['A **queue** sits between a producer and its consumers so each can run at its own speed. Delivery is usually **at least once**, so consumers must be safe to run twice.'], table:[['Backlog','Jobs waiting. Fine if it drains; a problem if it only grows.'],['Retries with backoff','Try again later, waiting longer each time.'],['Dead-letter queue','Where jobs go after the last retry, for a person to inspect.'],['Idempotency','Processing the same job twice has the same effect as once.']]},
    why: {h:'Why it works, in numbers', body:['Two formulas describe every queue.'], live:(S,M)=>{ const f = S.fail/100, r = S.retries===99 ? Infinity : S.retries, a = r===Infinity ? 1/(1-Math.min(.99,f)) : (1-Math.pow(f,r+1))/(1-Math.min(.999,f));
      return `<div class="op-tbl"><div><b>Little's law</b><span>wait = waiting jobs ÷ jobs per second = ${Math.round(S.depth).toLocaleString('en-US')} ÷ ${rigFmt.rps(S.thru||1)} = <code>${opFmtS(M.lag)}</code></span></div><div><b>Work per job</b><span>with ${S.fail}% failures and ${S.retries===99?'unlimited':S.retries} retries, each job takes <code>${a.toFixed(2)}</code> attempts on average</span></div><div><b>Capacity needed</b><span>${rigFmt.rps(S.rate)}/s × ${a.toFixed(2)} = ${rigFmt.rps(S.rate*a)} attempts/s ÷ 60 per worker = <code>${Math.ceil(S.rate*a/60)} workers</code> just to keep up</span></div></div>`; }},
    challenge: {h:'Survive the flash sale', body:['At **300 checkouts a second** with **5% failures** and **poison messages on**, run a **flash sale burst** and keep the **oldest job under 30 s**, with **nothing stuck**.'],
      goalText:'Finish a burst within the limits', goal:S=> S.rate >= 300 && S.fail >= 5 && S.poison && S.dlq && S.retries!==99 && S.seen.burstDone && S.lastBurstMax < 30 && S.t < S.burstUntil + 30,
      need:S=> S.rate < 300 ? 'Checkouts must be at least 300/s' : S.fail < 5 ? 'Failure rate must be at least 5%' : !S.poison ? 'Turn poison messages on' : (!S.dlq || S.retries===99) ? 'Poison messages need finite retries and a DLQ' : !S.seen.burstDone ? 'Run a burst and let it finish' : `Oldest job reached ${opFmtS(S.lastBurstMax||0)} in the last burst`,
      won:'The burst came and went. Orders waited a little, none were lost, none got stuck.'},
    test: {h:'Check your understanding', quiz:[
      {q:'6,000 jobs are waiting and workers finish 200 a second. How long has the newest job to wait?', o:['3 s','30 s','200 s','6,000 s'], a:1, why:'Little\'s law: 6,000 ÷ 200 = 30 seconds.'},
      {q:'What is a dead-letter queue for?', o:['Making jobs faster','Holding jobs that failed every retry','Deleting old jobs','Storing successful jobs'], a:1, why:'It stops a bad job from being retried forever and keeps it for a person or a fix to handle.'},
      {q:'A worker charges a card, then crashes before acknowledging the job. What protects the customer?', o:['Nothing, they are charged twice','An idempotency key on the charge','A bigger queue','More workers'], a:1, why:'The job is delivered again. With an idempotency key the payment provider recognises the repeat and does not charge twice.'}]},
    takeaway: {h:'What to remember', body:['Queues turn a burst into a delay instead of an outage. Size workers for arrival rate × attempts, cap retries with backoff, send the rest to a dead-letter queue, and make every consumer idempotent.'],
      say:'Checkout writes the order and enqueues a payment job, then returns. Workers process with at-least-once delivery, retries with exponential backoff, a DLQ after five attempts, and an idempotency key per order so a retry can never double-charge.'},
  },
};
window.LR_OPS = { OPS, state: ()=> op, beat: i=> opBeat(i), set:(k,v)=>{ op.S[k] = v; opControls(); opUpdate(); }, tick: n=>{ for(let i=0;i<n;i++){ op.S.t += .25; if(op.L.tick) op.L.tick(op.S, .25); opUpdate(true); } } };
