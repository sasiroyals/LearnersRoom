/* 12c-journey.js: the Learners Room way of working through a System Design problem. Ten steps that follow how an
   engineer actually builds a system, with the live simulation at the centre of every step:
     1 understand the problem       2 what it must do          3 estimate the workload
     4 build the first design       5 watch requests flow      6 push the traffic until it strains
     7 improve the design           8 break it and recover     9 weigh performance, reliability and cost
     10 build and defend the final design
   Every step is drawn from the problem's own data (content/design/<id>.toml): nothing here is generic filler. */
import { $, RM, esc, store } from './00-core.js';
import { sd, sdChoose, sdFmt, sdLabel, sdList, sdProb, sdRenderProb, sdRenderWalk, sdStop, sdTrades, sdWatch } from './12-design.js';
import { arOpen } from './12a-arch.js';
export const SD_JOURNEY = [
  ['problem', 'Problem',      'Understand the problem'],
  ['goals',   'Must do',      'What the system must do'],
  ['load',    'Workload',     'Estimate the workload'],
  ['first',   'First design', 'Build the first design'],
  ['flow',    'Watch',        'Watch requests flow'],
  ['push',    'Push',         'Push the traffic'],
  ['improve', 'Improve',      'Improve the design'],
  ['fail',    'Break it',     'Break it and recover'],
  ['weigh',   'Weigh it',     'Weigh speed, reliability and cost'],
  ['defend',  'Defend',       'Build and defend the final design'],
];
export const sdJKey = id=> 'lr.sd.defend.' + id;
export function sdJDefended(id){ try{ return JSON.parse(store.get(sdJKey(id)) || '{}'); }catch(e){ return {}; } }
/* The playground goals for one step: traffic and latency goals in step 6, failure goals in step 8, cost in step 9. */
export function sdJGoals(P, pick){
  const G = ((P.play || {}).goal || []).map((g,i)=>({g, i})).filter(({g})=> pick(g));
  if(!G.length) return '';
  return `<ol class="sd-jgoals">${G.map(({g})=>`<li>${sdFmt(g.text)}${g.win ? `<span class="sd-mini">${sdFmt(g.win)}</span>` : ''}</li>`).join('')}</ol>`
    + `<button type="button" class="btn sd-jrun" data-jrun="1">${P.sim.some(s=> s.live) ? 'Open it in Operate It' : 'Open Run it yourself'}</button>`;
}
/* scenarios whose steps break something (a part goes down or a link is cut) */
export function sdJFailSims(P){ return P.sim.map((s,j)=>({s, j})).filter(({s})=> (s.down || []).length || (s.cut || []).length || s.step.some(st=> (st.down || []).length || (st.cut || []).length)); }
export function sdJourney(P, W, key){
  const A = P.arch || {}, R = W.req || {};
  let h = '';
  if(key==='problem'){
    h += `<p class="sd-lead">${sdFmt(P.summary)}</p>`;
    if(P.analogy) h += `<div class="sd-analogy"><b>In everyday terms</b><p>${sdFmt(P.analogy)}</p></div>`;
    if(R.intro) h += `<h3 class="desc-h">Where the difficulty is</h3><p>${sdFmt(R.intro)}</p>`;
    if(R.questions) h += `<h3 class="desc-h">Questions to settle before building</h3><p class="sd-mini">An engineer asks these before drawing anything. Guess the answer, then open each one to see what we assume.</p><div class="sd-qs">` +
      R.questions.map(x=>`<details><summary><span class="sd-who">Ask</span>${sdFmt(x.q)}</summary><p><span class="sd-who them">We assume</span>${sdFmt(x.a)}</p></details>`).join('') + `</div>`;
  } else if(key==='goals'){
    h += `<p class="sd-lead">Write down what the system must do, then put a number on every quality it needs. Each later decision should point back to one of these lines.</p>`;
    h += `<h3 class="desc-h">What people can do with it</h3>${sdList(R.functional)}`;
    h += `<h3 class="desc-h">The qualities it needs, with numbers</h3><p class="sd-mini">Each target forces something in the design. The right column says what.</p>` + (R.nfr
      ? `<div class="sd-tbl-wrap"><table class="sd-tbl sd-nfr"><thead><tr><th>Quality</th><th>Target</th><th>What it forces in the design</th></tr></thead><tbody>${R.nfr.map(r=>`<tr><th scope="row">${esc(r.need)}</th><td class="sd-num">${sdFmt(r.target)}</td><td>${sdFmt(r.drives)}</td></tr>`).join('')}</tbody></table></div>`
      : sdList(R.nonfunctional));
    if(R.out) h += `<h3 class="desc-h">Left out on purpose</h3><p class="sd-mini">Naming what you are not building keeps the design focused.</p>${sdList(R.out,'muted')}`;
  } else if(key==='load'){
    h += `<p class="sd-lead">Turn the requirements into numbers: requests a second, bytes stored, servers needed. The numbers decide which parts the design needs, and which it does not.</p>`;
    if(R.capacity) h += `<div class="sd-calcs">` + R.capacity.map((c,i)=>`<details class="sd-calc"><summary><span class="sd-n">${i+1}</span>${sdFmt(c.q)}</summary><pre class="sd-code">${esc(c.calc)}</pre><p class="sd-calc-r"><b>So:</b> ${sdFmt(c.result)}</p></details>`).join('') + `</div><p class="sd-mini">Work each one out on paper first, then open it to check.</p>`;
    if(R.numbers) h += `<h3 class="desc-h">What the numbers tell us</h3>${sdList(R.numbers,'nums')}`;
  } else if(key==='first'){
    h += `<p class="sd-lead">Start with the nouns of the system and the calls people make, then add one part per requirement. Press Watch it on any step to see that part of the design carry a real request.</p>`;
    h += `<h3 class="desc-h">The data it keeps</h3><div class="sd-ents">` +
      W.entities.map(e=>`<div class="sd-ent"><b>${esc(e.name)}</b>${e.why?`<p>${sdFmt(e.why)}</p>`:''}<div class="sd-tbl-wrap"><table class="sd-tbl sd-fields"><tbody>${(e.field||[]).map(f=>`<tr><td><code>${esc(f.name)}</code></td><td class="sd-type">${esc(f.type)}</td><td>${sdFmt(f.note||'')}</td></tr>`).join('')}</tbody></table></div></div>`).join('') + `</div>`;
    if(W.store) h += `<h3 class="desc-h">Where the data lives</h3><div class="sd-store"><p><b>${sdFmt(W.store.pick)}</b></p><p>${sdFmt(W.store.why)}</p>${W.store.code?`<pre class="sd-code">${esc(W.store.code)}</pre>`:''}</div>`;
    h += `<h3 class="desc-h">The calls it answers</h3>` +
      W.api.map(a=>`<div class="sd-api"><div class="sd-ep"><span class="sd-verb v-${a.method.toLowerCase()}">${esc(a.method)}</span><code>${esc(a.path)}</code></div>${a.note?`<p>${sdFmt(a.note)}</p>`:''}${a.auth?`<div class="sd-ret"><b>Who can call it:</b> ${sdFmt(a.auth)}</div>`:''}${a.body?`${a.response?'<div class="sd-io">Request</div>':''}<pre class="sd-code">${esc(a.body)}</pre>`:''}${a.returns?`<div class="sd-ret">Returns <code>${esc(a.returns)}</code></div>`:''}${a.response?`<pre class="sd-code sd-resp">${esc(a.response)}</pre>`:''}${a.errors?`<div class="sd-io">Errors</div><table class="sd-tbl sd-errs"><tbody>${a.errors.map(x=>`<tr><td><code>${esc(x.code)}</code></td><td>${sdFmt(x.when)}</td></tr>`).join('')}</tbody></table>`:''}</div>`).join('');
    h += `<h3 class="desc-h">Build it one requirement at a time</h3>` + W.hld.map((s,i)=>`<div class="sd-hld"><div class="sd-hld-h"><span class="sd-n">${i+1}</span><h3>${esc(s.title)}</h3></div>${(s.text||[]).map(p=>`<p>${sdFmt(p)}</p>`).join('')}${s.sim?sdWatch(s.sim):''}</div>`).join('');
  } else if(key==='flow'){
    h += `<p class="sd-lead">Now send real requests through the design, one hop at a time. Each scenario is a different path; guess what happens before each step, then watch the parts light up.</p><ol class="sd-jsims">` +
      P.sim.map((s,j)=>`<li><div><b>${esc(s.title)}</b><p>${sdFmt(s.intro||'')}</p><span class="sd-mini">${s.step.length} steps${s.step.some(st=>st.ask) ? ` · ${s.step.filter(st=>st.ask).length} guesses` : ''}</span></div><button type="button" class="sd-watch" data-watch="${j}">Watch it</button></li>`).join('') + `</ol>`;
    h += `<p class="sd-mini">When you have seen every path, open <button type="button" class="link-btn inline" data-jarch="1">the whole architecture</button> to replay them together.</p>`;
  } else if(key==='push'){
    h += `<p class="sd-lead">A design that works for one request can still fall over at peak. Drag the traffic up in the live model, find the part that turns red first, and fix it.</p>`;
    if((P.play||{}).intro) h += `<p>${sdFmt(P.play.intro)}</p>`;
    h += `<h3 class="desc-h">Goals to reach in the live model</h3>` + (sdJGoals(P, g=> ('rps' in g || 'overload' in g || 'p95' in g) && !g.killed && !('cost' in g)) || '<p class="sd-mini">Open Run it yourself and push the traffic slider.</p>');
    const B = (A.risk||[]).filter(r=> r.kind==='bottleneck');
    if(B.length) h += `<h3 class="desc-h">Where it strains first</h3><div class="sd-jrisks">${B.map(r=>`<div class="sd-jrisk"><b>${esc(sdLabel(r.node))}</b><p>${sdFmt(r.what)}</p></div>`).join('')}</div><p class="sd-mini">Try to find each one in the live model before you read the fix in the next step.</p>`;
  } else if(key==='improve'){
    h += `<p class="sd-lead">Each hard question has more than one answer. Pick the one you would build before you read how each is graded, and watch the scenario that shows it.</p>`;
    h += sdChoose(W.deep);
    const B = (A.risk||[]).filter(r=> r.kind==='bottleneck');
    if(B.length) h += `<h3 class="desc-h">How the strain points were fixed</h3><div class="sd-jrisks">${B.map(r=>`<div class="sd-jrisk"><b>${esc(sdLabel(r.node))}</b><p>${sdFmt(r.then)}</p></div>`).join('')}</div>`;
  } else if(key==='fail'){
    h += `<p class="sd-lead">Every part fails sometimes. Decide what users should feel when it does, then break it on purpose and check.</p>`;
    const F = (A.risk||[]).filter(r=> r.kind==='failure');
    if(F.length) h += `<h3 class="desc-h">What breaks, and how the design recovers</h3><div class="sd-jrisks">${F.map(r=>`<div class="sd-jrisk fail"><b>Failure: ${esc(sdLabel(r.node))}</b><p>${sdFmt(r.what)}</p><p class="sd-jthen"><span>Recovery</span>${sdFmt(r.then)}</p></div>`).join('')}</div>`;
    const S = sdJFailSims(P);
    if(S.length) h += `<h3 class="desc-h">Watch a failure happen</h3><div class="sd-rel">${S.map(({s,j})=>`<button type="button" class="sd-watch" data-watch="${j}">Watch it: ${esc(s.title)}</button>`).join('')}</div>`;
    const K = sdJGoals(P, g=> g.killed || g.cache===false);
    if(K) h += `<h3 class="desc-h">Break it in the live model</h3>${K}`;
  } else if(key==='weigh'){
    h += `<p class="sd-lead">A finished design is a set of choices. Check each one against the targets from step 2, and say what it costs.</p>`;
    if(R.nfr) h += `<h3 class="desc-h">The targets it must meet</h3>${sdList(R.nfr.map(r=>`**${r.need}:** ${r.target}`))}`;
    h += sdTrades(W.tradeoffs);
    const C = sdJGoals(P, g=> 'cost' in g);
    if(C) h += `<h3 class="desc-h">Make it cheaper without breaking it</h3>${C}`;
  } else if(key==='defend'){
    h += `<p class="sd-lead">Put the whole design on one board, replay every flow end to end, and explain it. A strong explanation names a number or a reason for every part.</p>`;
    h += `<button type="button" class="btn primary sd-jrun" data-jarch="1">Open the whole architecture</button>`;
    if(A.solves) h += `<div class="ar-problem"><b>The design in one breath</b><p>${sdFmt(A.solves)}</p></div>`;
    if(R.nfr){ const D = sdJDefended(sd.id);
      h += `<h3 class="desc-h">Can you defend it?</h3><p class="sd-mini">Tick each target once you can explain, out loud and with numbers, how your design meets it.</p><ul class="sd-jcheck">${R.nfr.map((r,i)=>`<li><label><input type="checkbox" data-jdef="${i}" ${D[i]?'checked':''}> <span><b>${esc(r.need)}</b> · ${sdFmt(r.target)}</span></label></li>`).join('')}</ul><p class="sd-mini" id="sd-jdef-n">${Object.values(D).filter(Boolean).length} of ${R.nfr.length} ready.</p>`; }
    if(A.takeaways) h += `<h3 class="desc-h">Points worth making</h3>${sdList(A.takeaways)}`;
    if(W.say && W.say.lines) h += `<h3 class="desc-h">Lines worth saying</h3>${W.say.lines.map(l=>`<blockquote class="sd-jline">${sdFmt(l)}</blockquote>`).join('')}`;
    if(W.say && W.say.strong) h += `<h3 class="desc-h">Say it with a reason</h3><p class="sd-mini">Same idea, two ways to say it. The strong one has a number or a reason.</p><div class="sd-strong">` +
      W.say.strong.map(x=>`<div class="sd-pair"><p class="weak"><span>Weak</span>${sdFmt(x.weak)}</p><p class="strong"><span>Strong</span>${sdFmt(x.strong)}</p></div>`).join('') + `</div>`;
    if(W.say && W.say.follow) h += `<h3 class="desc-h">Questions you will be asked</h3><div class="sd-qa">` + W.say.follow.map(f=>`<details><summary>${sdFmt(f.q)}</summary><p>${sdFmt(f.a)}</p></details>`).join('') + `</div>`;
    if(W.say && W.say.traps) h += `<h3 class="desc-h">Common mistakes</h3>${sdList(W.say.traps,'traps')}`;
  }
  const j = SD_JOURNEY.findIndex(x=> x[0]===key);
  if(j < SD_JOURNEY.length - 1) h += `<div class="sd-jnext"><button type="button" class="btn primary" data-jnext="${j+1}">Next: ${esc(SD_JOURNEY[j+1][2])}</button></div>`;
  return h;
}
/* wire the journey's own buttons (called after the walkthrough is drawn) */
export function sdJourneyBind(body){
  body.querySelectorAll('[data-jnext]').forEach(b=> b.onclick = ()=>{ sd.sec = +b.dataset.jnext; sdRenderWalk(); });
  body.querySelectorAll('[data-jrun]').forEach(b=> b.onclick = ()=>{ if(sdProb().sim.some(s=> s.live)){ sd.mode = 'op'; sd.guide = 2; } else sd.mode = 'play'; sd.run = 'live'; sdStop(); sdRenderProb(); const p = $('#sd-playground'); if(p) p.scrollIntoView({block:'nearest', behavior:RM?'auto':'smooth'}); });
  body.querySelectorAll('[data-jarch]').forEach(b=> b.onclick = ()=>{ if(sd.mode!=='watch'){ sd.mode = 'watch'; sdStop(); sdRenderProb(); } arOpen(); });
  body.querySelectorAll('[data-jdef]').forEach(b=> b.onchange = ()=>{ const D = sdJDefended(sd.id); D[b.dataset.jdef] = b.checked; store.set(sdJKey(sd.id), JSON.stringify(D)); const n = $('#sd-jdef-n'); if(n) n.textContent = `${Object.values(D).filter(Boolean).length} of ${(sdProb().walk.req.nfr||[]).length} ready.`; });
}
