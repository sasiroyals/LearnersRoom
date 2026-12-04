/* 27-dsa.js: the DSA section (#/dsa). Three tabs: All Algorithms (the curriculum and its lessons), Important 150
   (interview practice) and Algorithm Playground (28-dsa-play.js).
   A lesson is data (content/dsa/lessons/*.toml, as DSA_LESSONS). Its page keeps the live simulation in the centre,
   stepping on its own from the moment the lesson opens (code in three languages, state, counters and predictions
   beside it), while a guide column on the left follows the brief's teaching journey: Problem (the task, the natural
   approach, its limit) · Idea · Cost (counted operations as n grows, and the derivation) · Check (quiz) · Summary
   (cheat sheet). The simulation player below is shared with the playground.

   Progress lives in localStorage (lr.dsa.<lesson id>) like the rest of the site: chapters seen, whether the simulation
   was watched to the end, predictions and quiz answers. Watching is recorded apart from answering correctly: a lesson
   counts as complete only when both happened. */
const DS_LES = {}; DSA_LESSONS.forEach(L=> DS_LES[L.id] = L);
const DS_ORDER = []; DSA_CURRICULUM.forEach(m=> m.topic.forEach(t=>{ if(t.lesson && !DS_ORDER.includes(t.lesson)) DS_ORDER.push(t.lesson); }));
const dsModOf = id => DSA_CURRICULUM.find(m=> m.topic.some(t=> t.lesson===id));
const DS_LANGS = [['py', 'Python'], ['java', 'Java'], ['pseudo', 'Pseudocode']];
/* On phones and small tablets the lesson stacks: the simulation first, then the guide. */
function dsNarrow(){ return typeof matchMedia==='function' && matchMedia('(max-width:980px)').matches; }
const ds = { tab:'learn', id:null, ch:'problem', lang: store.get('lr.dsa.lang') || 'py', nav:false, q:'', open:{}, sim:null, player:null, mini:null, quizAt:0 };

const dsP = id => { try{ return JSON.parse(store.get('lr.dsa.' + id) || 'null') || {}; }catch(e){ return {}; } };
const dsSave = (id, f)=>{ const p = dsP(id); f(p); p.at = Date.now(); store.set('lr.dsa.' + id, JSON.stringify(p)); };
const dsDone = id => { const p = dsP(id); return !!(p.watched && p.quiz && p.quiz.done); };
const dsStarted = id => { const p = dsP(id); return !!(p.ch && Object.keys(p.ch).length); };
function dsStatus(id){ return !id ? 'later' : dsDone(id) ? 'done' : dsStarted(id) ? 'started' : 'new'; }
const DS_ICON = {
  back:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  prev:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  first:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M18 6l-8 6 8 6z"/></svg>',
  last:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M6 6l8 6-8 6z"/></svg>',
  close:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z"/></svg>',
  pause:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
  full:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  side:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9 4.5v15"/></svg>',
  dice:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r=".8" fill="currentColor"/><circle cx="15" cy="15" r=".8" fill="currentColor"/><circle cx="15" cy="9" r=".8" fill="currentColor"/><circle cx="9" cy="15" r=".8" fill="currentColor"/></svg>',
  edit:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
  check:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  search:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  learn:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="14" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M10 7.2h4.5a2.5 2.5 0 0 1 2.5 2.5v3.8"/></svg>',
  code:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>',
  flask:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 3.5h5M10 3.5v6L4.8 18.2A1.5 1.5 0 0 0 6.1 20.5h11.8a1.5 1.5 0 0 0 1.3-2.3L14 9.5v-6M7.5 14.5h9"/></svg>',
};

/* ---------- code: Python, Java and pseudocode with the running line marked ---------- */
const DS_JKW = /\b(public|private|static|class|void|int|long|boolean|char|new|return|for|while|if|else|import|true|false|null|break|continue|String|final|var)\b/;
function dsHl(t, lang){
  if(lang==='py') return hl(t);
  if(lang==='pseudo') return esc(t).replace(/\b(function|for|each|to|down|from|while|if|else|return|and|or|not|print|of|in)\b/g, '<span class="tok-kw">$1</span>').replace(/(\(nums is sorted\))/, '<span class="tok-com">$1</span>');
  const re = new RegExp('(//.*$)|("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)\')|' + DS_JKW.source + '|\\b(\\d+)\\b', 'g');
  let out = '', last = 0, m;
  while((m = re.exec(t))){ out += esc(t.slice(last, m.index)); out += `<span class="${m[1] ? 'tok-com' : m[2] ? 'tok-str' : m[3] ? 'tok-kw' : 'tok-num'}">${esc(m[0])}</span>`; last = re.lastIndex; }
  return out + esc(t.slice(last));
}
function dsCodeLines(A, I, lang){
  if(lang==='java') return alJava(A, I).replace(/\n$/, '').split('\n');
  if(lang==='pseudo') return A.P.lines;
  return alProgram(A, I).replace(/\n$/, '').split('\n');
}
const dsTagLine = (A, lang, tag)=> (lang==='java' ? A.J : lang==='pseudo' ? A.P : A).L[tag];

/* Motion between two pictures, so every step visibly moves:
   - values with an identity (data-k) glide to their new place (FLIP), so a swap reads as a swap;
   - pointer labels (i, lo, hi, best, …) glide from the cell they left to the cell they point at now;
   - a cell whose value changed in place pops, and pieces that were not there before arrive;
   - graph and tree edges in use carry a moving dash (CSS), and node colours fade (CSS transitions).
   With reduced motion the picture simply changes. */
const dsReduce = ()=> window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const DS_EASE = 'cubic-bezier(.22,1,.36,1)';
function dsMorph(el, html){
  if(dsReduce()){ el.innerHTML = html; return; }
  const old = {}, ptr = {}, val = [], first = !el.firstElementChild;
  el.querySelectorAll('[data-k]').forEach(n=>{ old[n.dataset.k] = n.getBoundingClientRect(); });
  el.querySelectorAll('.al-p i').forEach(n=>{ const k = n.textContent; if(!ptr[k]) ptr[k] = n.getBoundingClientRect(); });
  el.querySelectorAll('.al-cells').forEach((row, r)=>{ val[r] = [...row.querySelectorAll('.al-v')].map(v=> v.textContent); });
  el.innerHTML = html;
  if(first) return;
  const glide = (n, r0, ms)=>{ const r1 = n.getBoundingClientRect(), dx = r0.left - r1.left, dy = r0.top - r1.top;
    if(Math.abs(dx) < 1 && Math.abs(dy) < 1) return false;
    n.animate([{transform:`translate(${dx}px, ${dy}px)`}, {transform:'none'}], {duration:ms, easing:DS_EASE}); return true; };
  el.querySelectorAll('[data-k]').forEach(n=>{
    const r0 = old[n.dataset.k];
    if(r0) glide(n, r0, 360);
    else n.animate([{opacity:0, transform:'translateY(10px) scale(.92)'}, {opacity:1, transform:'none'}], {duration:300, easing:DS_EASE});
  });
  const seen = {};
  el.querySelectorAll('.al-p i').forEach(n=>{ const k = n.textContent; if(seen[k]) return; seen[k] = 1;
    if(ptr[k]) glide(n, ptr[k], 320); else n.animate([{opacity:0, transform:'translateY(6px)'}, {opacity:1, transform:'none'}], {duration:260, easing:DS_EASE}); });
  el.querySelectorAll('.al-cells').forEach((row, r)=>{ const was = val[r]; if(!was) return;
    row.querySelectorAll('.al-v').forEach((v, i)=>{ if(was[i]!==undefined && was[i]!==v.textContent) v.animate([{transform:'scale(1.35)', color:'var(--ref)'}, {transform:'none'}], {duration:420, easing:DS_EASE}); }); });
}

/* ---------- the simulation player (lesson Watch chapter, Problem chapter and playground) ---------- */
function dsPlayer(host, o){
  const A = alFind(o.sim), L = o.lesson || null;
  const P = { A, L, raw:{}, I:null, run:null, i:0, play:false, speed:o.speed || 1, timer:0, err:'', asked:{}, ask:null, host, o, lang:ds.lang, alive:true };
  const saved = (()=>{ try{ return JSON.parse(store.get('lr.algo.' + A.id) || 'null'); }catch(e){ return null; } })();
  P.load = raw=>{ const R = alParse(A, raw || {}); if(R.err) return R.err; P.raw = raw || {}; P.I = R.I; P.run = alTrace(A, R.I); P.i = 0; P.asked = {}; P.ask = null; return ''; };
  if(P.load(o.raw || (saved && saved.raw))) P.load({});
  P.stop = ()=>{ clearTimeout(P.timer); P.play = false; };
  P.kill = ()=>{ P.stop(); P.alive = false; };
  const q = s => host.querySelector(s);
  const keys = ()=> { const all = Object.keys(P.run.c), ord = [A.opk, ...all.filter(k=> k!==A.opk)]; return ord.filter(k=> AL_OPS[k]); };
  P.render = ()=>{
    const compact = !!o.compact, fields = A.inputs.map(f=> `<label class="al-f al-f-${f.type}"><span>${esc(f.label)}</span><input name="${f.k}" value="${esc(P.raw[f.k]!=null ? P.raw[f.k] : f.def)}" autocomplete="off" spellcheck="false"></label>`).join('');
    host.innerHTML = `<div class="ds-ws${compact ? ' compact' : ''}">
      <section class="ds-stage" aria-label="${esc(A.title)} simulation">
        <div class="ds-stage-top"><span class="ds-inp">${esc(dsInputSay(A, P.I))}</span><span class="spacer"></span>${compact ? '' : `<span class="ds-chip" title="Counted as the code runs"><span>${esc(AL_OPS[A.opk])}</span><b class="tnum" data-c="${A.opk}">0</b></span>`}
          ${compact ? '' : `<button type="button" class="ds-tb" data-a="edit" aria-expanded="false">${DS_ICON.edit}<span>Your input</span></button><button type="button" class="ds-tb" data-a="rand" title="Random input">${DS_ICON.dice}<span>Random</span></button><button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button>`}</div>
        ${compact ? '' : `<form class="al-form ds-form" hidden>${fields}<div class="al-fbtn"><button type="submit" class="btn-ink sm">Run</button><button type="button" class="btn sm" data-a="example">Example</button></div></form><p class="al-err ds-err" role="alert" hidden></p>`}
        <div class="al-canvas ds-canvas"></div>
        <div class="ds-say"><div aria-live="polite" class="ds-said"><p class="ds-what"></p><p class="ds-why" hidden></p><p class="ds-ev" aria-label="Operations in this step"></p></div>${compact ? '' : '<button type="button" class="btn-ink ds-next" data-a="next"></button>'}</div>
        <div class="ds-ask" hidden></div>
        <div class="ds-ctl" role="group" aria-label="Playback">
          <button type="button" class="al-b" data-a="first" aria-label="First step" title="First step (Home)">${DS_ICON.first}</button>
          <button type="button" class="al-b" data-a="back" aria-label="Step back" title="Step back (←)">${DS_ICON.prev}</button>
          <button type="button" class="al-b al-play" data-a="play" aria-label="Play" title="Play or pause (Space)"></button>
          <button type="button" class="al-b" data-a="fwd" aria-label="Step forward" title="Step forward (→)">${DS_ICON.next}</button>
          <button type="button" class="al-b" data-a="last" aria-label="Last step" title="Last step (End)">${DS_ICON.last}</button>
          <input type="range" class="al-scrub" min="0" value="0" aria-label="Jump to step">
          <span class="al-count tnum"></span>
          ${compact ? '' : `<div class="al-speed" role="radiogroup" aria-label="Speed">${[.5, 1, 2, 4].map(x=> `<button type="button" role="radio" data-sp="${x}" aria-checked="${P.speed===x}">${x}×</button>`).join('')}</div>`}
        </div>
      </section>
      ${compact ? `<p class="ds-mini-c"><span>${esc(AL_OPS[A.opk])}</span> <b class="tnum" data-c="${A.opk}">0</b></p>` : `<aside class="ds-side">
        <section class="al-panel ds-codep" aria-label="Code"><div class="ds-ltabs" role="tablist" aria-label="Language">${DS_LANGS.map(([k, t])=> `<button type="button" role="tab" data-lang="${k}" aria-selected="${P.lang===k}">${t}</button>`).join('')}<span class="spacer"></span>${P.lang==='py' && !o.noEditor ? `<button type="button" class="link-btn inline ds-run" data-a="editor">Run it</button>` : ''}</div><pre class="al-code ds-code"></pre></section>
        <section class="al-panel" aria-label="State"><div class="al-ph"><span>Variables</span></div><dl class="al-vars ds-vars"></dl>
          <div class="al-ph ds-cph"><span>Operations counted</span><span class="ds-cx" title="Theoretical complexity">${esc(A.time)}</span></div><dl class="ds-ctr">${keys().map(k=> `<div data-ck="${k}"><dt>${esc(AL_OPS[k])}</dt><dd class="tnum" data-c="${k}">0</dd></div>`).join('')}</dl></section>
      </aside>`}
    </div>`;
    host.querySelectorAll('[data-a]').forEach(b=> b.onclick = ()=> P.act(b.dataset.a));
    host.querySelectorAll('[data-sp]').forEach(b=> b.onclick = ()=>{ P.speed = +b.dataset.sp; host.querySelectorAll('[data-sp]').forEach(x=> x.setAttribute('aria-checked', x===b)); });
    host.querySelectorAll('[data-lang]').forEach(b=> b.onclick = ()=>{ P.lang = ds.lang = b.dataset.lang; store.set('lr.dsa.lang', ds.lang); P.render(); });
    const sc = q('.al-scrub'); sc.oninput = e=>{ P.stop(); P.go(+e.target.value, true); };
    const f = q('.ds-form'); if(f) f.onsubmit = e=>{ e.preventDefault(); P.apply(); };
    P.code(); P.go(P.i, true);
  };
  P.code = ()=>{ const pre = q('.ds-code'); if(!pre) return;
    pre.innerHTML = dsCodeLines(A, P.I, P.lang).map((t, j)=> `<div class="ln" data-ln="${j + 1}"><span class="n">${j + 1}</span><span>${dsHl(t, P.lang) || ' '}</span></div>`).join(''); };
  P.apply = ()=>{ const raw = {}; host.querySelectorAll('.ds-form input').forEach(x=> raw[x.name] = x.value);
    const e = P.load(raw), box = q('.ds-err');
    if(e){ box.textContent = e; box.hidden = false; return; }
    box.hidden = true; store.set('lr.algo.' + A.id, JSON.stringify({raw})); P.stop(); P.render(); };
  P.act = a=>{
    if(a==='first'){ P.stop(); P.go(0, true); }
    else if(a==='back'){ P.stop(); P.go(P.i - 1, true); }
    else if(a==='fwd'){ P.stop(); P.next(); }
    else if(a==='next'){ P.stop(); if(P.i >= P.run.steps.length - 1) P.go(0, true); else P.next(); }
    else if(a==='last'){ P.stop(); P.go(P.run.steps.length - 1, true); }
    else if(a==='play'){ P.play ? (P.stop(), P.sync()) : P.start(); }
    else if(a==='rand'){ const r = A.rand(); P.load(r); store.set('lr.algo.' + A.id, JSON.stringify({raw:r})); P.stop(); P.render(); }
    else if(a==='example'){ P.load({}); P.stop(); P.render(); }
    else if(a==='edit'){ const f = q('.ds-form'), b = q('[data-a="edit"]'); f.hidden = !f.hidden; b.setAttribute('aria-expanded', !f.hidden); if(!f.hidden) f.querySelector('input').focus(); }
    else if(a==='full'){ const el = q('.ds-stage'); if(document.fullscreenElement) document.exitFullscreen(); else if(el.requestFullscreen) el.requestFullscreen().catch(()=>{}); }
    else if(a==='editor'){ P.stop(); if(lang!=='py') setLang('py'); prOpenCode(alProgram(A, P.I), 'Simulation: ' + A.title, {kind:'example', id:'algo-' + A.id}); }
  };
  /* the prediction due before moving on from step i, if any */
  P.due = ()=>{
    if(!L || !L.predict || o.compact) return null;
    const S = P.run.steps, cur = S[P.i], nx = S[P.i + 1]; if(!nx) return null;
    for(let k = 0; k < L.predict.length; k++){
      const p = L.predict[k]; if(!p.at || p.at!==cur.tag || !A.L[p.at]) continue;
      if((P.asked[k] || 0) >= 2 || P.asked['i' + P.i]) continue;
      if(p.var){ if(p.only && !p.only.includes(nx.tag)) continue; const v = nx.vars[p.var]; if(typeof v!=='number') continue;
        const opts = [v]; [cur.vars[p.var], v + 1, v - 1, v * 2, v + 2].forEach(x=>{ if(typeof x==='number' && !opts.includes(x) && opts.length < 3) opts.push(x); });
        const sh = opts.map((x, j)=> [x, (x*7 + P.i*13 + j) % 5]).sort((a, b)=> a[1] - b[1]).map(x=> x[0]);
        return {k, p, opts: sh.map(x=> ({label:String(x), ok:x===v}))}; }
      if(p.opts && p.opts.some(x=> x.tags.includes(nx.tag))) return {k, p, opts: p.opts.map(x=> ({label:x.label, ok:x.tags.includes(nx.tag)}))};
    }
    return null;
  };
  P.next = ()=>{
    if(P.ask) return false;
    const d = P.due();
    if(d){ P.stop(); P.sync(); P.asked[d.k] = (P.asked[d.k] || 0) + 1; P.asked['i' + P.i] = 1; P.showAsk(d); return false; }
    P.go(P.i + 1); return true;
  };
  P.showAsk = d=>{
    P.ask = d; const box = q('.ds-ask');
    box.innerHTML = `<p class="ds-ask-q"><b>Predict.</b> ${esc(d.p.q)}</p><div class="ds-ask-o">${d.opts.map((x, j)=> `<button type="button" class="btn" data-o="${j}">${esc(x.label)}</button>`).join('')}</div><p class="ds-ask-r" hidden></p>`;
    box.hidden = false;
    q('.ds-ctl').classList.add('held'); const nb0 = q('.ds-next'); if(nb0) nb0.disabled = true;
    box.querySelectorAll('[data-o]').forEach(b=> b.onclick = ()=>{
      const x = d.opts[+b.dataset.o];
      box.querySelectorAll('[data-o]').forEach(y=>{ y.disabled = true; if(d.opts[+y.dataset.o].ok) y.classList.add('ok'); });
      if(!x.ok) b.classList.add('no');
      const r = box.querySelector('.ds-ask-r'); r.hidden = false;
      r.innerHTML = `<span class="${x.ok ? 'good' : 'bad'}">${x.ok ? 'Right.' : 'Not this time.'}</span> ${esc(d.p.why)} <button type="button" class="btn-ink sm" data-a2="go">See it happen</button>`;
      if(L) dsSave(L.id, p=>{ p.pred = p.pred || {right:0, of:0}; p.pred.of++; if(x.ok) p.pred.right++; });
      r.querySelector('[data-a2="go"]').onclick = ()=>{ P.ask = null; box.hidden = true; q('.ds-ctl').classList.remove('held'); P.go(P.i + 1); };
      r.querySelector('[data-a2="go"]').focus();
    });
    box.querySelector('[data-o]').focus();
  };
  P.go = (i, jump)=>{
    if(!P.alive) return;
    const S = P.run.steps; if(!S.length) return;
    if(jump && P.ask){ P.ask = null; const b = q('.ds-ask'); if(b) b.hidden = true; q('.ds-ctl').classList.remove('held'); }
    P.i = Math.max(0, Math.min(S.length - 1, i));
    const st = S[P.i], prev = S[P.i - 1], last = P.i===S.length - 1;
    dsMorph(q('.ds-canvas'), A.view(st.view));
    q('.ds-what').innerHTML = st.note + (last ? ` <span class="al-out">Prints <code>${esc(P.run.out)}</code></span>` : '');
    const why = L && L.why && L.why[st.tag], pit = L && L.pitfall && L.pitfall[st.tag], wy = q('.ds-why');
    if(wy){ wy.hidden = !(why || pit); wy.innerHTML = (why ? `<span><b>Why</b> ${esc(why)}</span>` : '') + (pit ? `<span class="ds-pit"><b>Common mistake</b> ${esc(pit)}</span>` : ''); }
    q('.ds-ev').innerHTML = st.ev.length ? [...new Set(st.ev)].map(e=> `<code>${esc(AL_EV[e] || e)}${st.ev.filter(x=> x===e).length > 1 ? ' ×' + st.ev.filter(x=> x===e).length : ''}</code>`).join('') : '';
    const pre = q('.ds-code');
    if(pre){ const ln = dsTagLine(A, P.lang, st.tag);
      pre.querySelectorAll('.ln').forEach(l=>{ const on = +l.dataset.ln===ln; l.classList.toggle('active', on); if(on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
      const a = pre.querySelector('.ln.active'); if(a){ const t = a.offsetTop - pre.offsetTop; if(t < pre.scrollTop || t > pre.scrollTop + pre.clientHeight - 24) pre.scrollTop = t - 40; } }
    const vv = q('.ds-vars');
    if(vv){ const pv = prev ? prev.vars : {}, ks = Object.keys(st.vars);
      vv.innerHTML = ks.length ? ks.map(k=> `<div class="${prev && JSON.stringify(pv[k])!==JSON.stringify(st.vars[k]) ? 'chg' : ''}"><dt>${esc(k)}</dt><dd>${esc(String(st.vars[k]))}</dd></div>`).join('') : '<p class="al-none-v">No variables yet.</p>'; }
    host.querySelectorAll('[data-c]').forEach(d=>{ const k = d.dataset.c, v = st.c[k] || 0, was = prev ? prev.c[k] || 0 : 0, before = d.textContent; d.textContent = v.toLocaleString('en-US'); const row = d.closest('[data-ck]'); if(row) row.classList.toggle('chg', v!==was);
      if(d.closest('.ds-chip') && before!==d.textContent && before!=='' && !dsReduce()) d.animate([{transform:'translateY(-6px)', color:'var(--ref)'}, {transform:'none'}], {duration:360, easing:DS_EASE}); });
    const nb = q('.ds-next');
    if(nb){ const nx = S[P.i + 1], ln = nx && dsTagLine(A, P.lang, nx.tag), code = ln ? dsCodeLines(A, P.I, P.lang)[ln - 1].trim() : '';
      const guess = !last && !P.ask && P.due();
      nb.innerHTML = last ? `${DS_ICON.first}<span>Watch it again</span>` : guess ? `<span>Next: predict what happens</span>${DS_ICON.next}` : `<span>Next${code ? ':' : ' step'}</span>${code ? `<code>${esc(code.length > 46 ? code.slice(0, 44) + '…' : code)}</code>` : ''}${DS_ICON.next}`;
      nb.disabled = !!P.ask; nb.title = P.ask ? 'Answer the question first' : last ? 'Back to the first step' : 'Run the next line (→)'; }
    const sc = q('.al-scrub'); sc.max = S.length - 1; sc.value = P.i;
    q('.al-count').textContent = `${P.i + 1} / ${S.length}`;
    q('[data-a="first"]').disabled = q('[data-a="back"]').disabled = P.i===0;
    q('[data-a="fwd"]').disabled = q('[data-a="last"]').disabled = last;
    if(last && o.onEnd) o.onEnd(P);
    P.sync();
  };
  P.sync = ()=>{ const b = q('[data-a="play"]'); if(!b) return; b.innerHTML = P.play ? DS_ICON.pause : DS_ICON.play; b.setAttribute('aria-label', P.play ? 'Pause' : 'Play'); };
  P.start = ()=>{
    if(P.i >= P.run.steps.length - 1) P.go(0, true);
    P.play = true; P.sync();
    const tick = ()=>{ if(!P.play || !P.alive || !host.isConnected) return; if(P.i >= P.run.steps.length - 1){ P.stop(); P.sync(); return; } if(!P.next()) return; P.timer = setTimeout(tick, 900/P.speed); };
    P.timer = setTimeout(tick, 900/P.speed);
  };
  P.render();
  return P;
}
function dsInputSay(A, I){
  return A.inputs.map(f=>{ const v = I[f.k]; const s = f.type==='ints' ? v.join(', ') : f.type==='edges' ? v.map(e=> e.join('–')).join(', ') : f.type==='pairs' ? v.map(e=> e.join('–')).join(', ') : String(v); return `${f.label}: ${s}`; }).join('   ·   ');
}
/* arrow keys and space drive whichever player is on screen */
document.addEventListener('keydown', e=>{
  if(mode!=='dsa' || e.metaKey || e.ctrlKey || e.altKey || (typeof sx!=='undefined' && sx.open)) return;
  const P = ds.player && ds.player.alive && ds.player.host.isConnected ? ds.player : null; if(!P) return;
  if(e.target.closest && e.target.closest('input, textarea, select, button[role="radio"], [role="tab"]')) return;
  if(e.key==='ArrowRight'){ e.preventDefault(); P.act('fwd'); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); P.act('back'); }
  else if(e.key===' ' && !(e.target.closest && e.target.closest('button'))){ e.preventDefault(); P.act('play'); }
  else if(e.key==='Home'){ e.preventDefault(); P.act('first'); }
  else if(e.key==='End'){ e.preventDefault(); P.act('last'); }
});

/* ---------- the page ---------- */
function dsStop(){ [ds.player, ds.mini, ...(ds.race || [])].forEach(P=>{ if(P && P.kill) P.kill(); }); ds.player = ds.mini = null; }
function dsTabs(){
  return `<nav class="ds-tabs" role="tablist" aria-label="DSA sections">${[['learn', 'All Algorithms', DS_ICON.learn], ['150', 'Important 150', DS_ICON.code], ['play', 'Algorithm Playground', DS_ICON.flask]].map(([k, t, i])=>
    `<button type="button" role="tab" class="ds-tab" data-tab="${k}" aria-selected="${ds.tab===k}">${i}<span>${t}</span></button>`).join('')}</nav>`;
}
function renderDsa(){
  const box = $('#dsa'); if(!box) return;
  dsStop();
  if(ds.tab==='learn' && ds.id && DS_LES[ds.id]) return dsRenderLesson();
  if(ds.tab==='150' && typeof iv!=='undefined' && iv.id && I150_BY[iv.id]) return ivRenderProblem();
  let body = '';
  if(ds.tab==='learn') body = dsIndex();
  else if(ds.tab==='150') body = typeof ivRender==='function' ? ivRender() : dsSoon150();
  else body = '<div id="dsp-root"></div>';
  box.innerHTML = `<div class="ds-in"><header class="ds-head"><h1>Data structures and algorithms</h1>
    <p class="ds-lede">Watch each algorithm work on real input, line by line, in Python and Java. Change the input, predict the next step, count the work, then practise.</p></header>${dsTabs()}<div class="ds-body">${body}</div></div>`;
  box.querySelectorAll('[data-tab]').forEach(b=> b.onclick = ()=> dsGo(b.dataset.tab));
  dsTabKeys(box);
  if(ds.tab==='learn') dsWireIndex(box);
  else if(ds.tab==='150' && typeof ivWire==='function') ivWire(box);
  else if(ds.tab==='play' && typeof dspRender==='function') dspRender($('#dsp-root'));
}
function dsTabKeys(box){
  const tabs = [...box.querySelectorAll('.ds-tab')];
  tabs.forEach((t, i)=>{ t.tabIndex = t.getAttribute('aria-selected')==='true' ? 0 : -1;
    t.onkeydown = e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click(); }; });
}
function dsGo(tab, id){
  ds.tab = tab; if(tab==='learn') ds.id = id || null;
  if(mode!=='dsa') setMode('dsa'); else { renderDsa(); routeSync(); }
  scrollTo(0, 0); const m = $('#dsa'); if(m) m.scrollTop = 0;
}
function dsOpen(id, ch){
  if(!DS_LES[id]) return;
  lrMark('dsa', id);
  ds.tab = 'learn'; ds.id = id; ds.ch = ch==='watch' ? 'problem' : ch || (dsP(id).last || 'problem'); ds.sim = null; ds.quizAt = 0;
  if(mode!=='dsa') setMode('dsa'); else { renderDsa(); routeSync(); }
  scrollTo(0, 0);
}
function dsSoon150(){
  const rows = [['Arrays and Strings', 22], ['Two Pointers', 8], ['Sliding Window', 7], ['Hashing', 9], ['Matrix', 5], ['Intervals', 5], ['Stacks and Queues', 8], ['Linked Lists', 11], ['Binary Trees and BST', 18], ['Graphs', 13], ['Tries', 3], ['Backtracking', 8], ['Binary Search', 8], ['Heaps', 5], ['Greedy Algorithms', 5], ['Dynamic Programming', 11], ['Bit Manipulation and Mathematics', 4]];
  return `<section class="ds-soon"><h2>Important 150 is being written</h2><p>150 original interview problems, each with Python and Java starters, real in-browser Python test runs, progressive hints, and a solution walkthrough that reuses the simulations in All Algorithms. It arrives in the next update; until then the <button type="button" class="link-btn inline" data-go="practice">Practice problems</button> run real Python tests.</p>
    <table class="bo-tab ds-dist"><thead><tr><th>Topic</th><th>Problems</th></tr></thead><tbody>${rows.map(([t, n])=> `<tr><th scope="row">${t}</th><td class="tnum">${n}</td></tr>`).join('')}<tr class="tot"><th scope="row">Total</th><td class="tnum">150</td></tr></tbody></table></section>`;
}

/* ---------- All Algorithms: the curriculum ---------- */
function dsLessonCount(){ const ids = DS_ORDER; return {all:ids.length, done:ids.filter(dsDone).length, topics:DSA_CURRICULUM.reduce((n, m)=> n + m.topic.length, 0), live:DSA_CURRICULUM.reduce((n, m)=> n + m.topic.filter(t=> t.lesson).length, 0)}; }
function dsNextLesson(){
  const last = Object.keys(DS_LES).map(id=> [id, dsP(id).at || 0]).filter(x=> x[1]).sort((a, b)=> b[1] - a[1])[0];
  if(last && !dsDone(last[0])) return {id:last[0], why:'Continue where you left off'};
  const id = DS_ORDER.find(x=> !dsDone(x));
  return id ? {id, why: last ? 'Next lesson' : 'Start here'} : null;
}
function dsTopicRows(m, cur){
  const qq = ds.q.trim().toLowerCase();
  return m.topic.filter(t=> !qq || t.name.toLowerCase().includes(qq) || (t.lesson && DS_LES[t.lesson].title.toLowerCase().includes(qq))).map(t=>{
    const st = dsStatus(t.lesson), L = t.lesson && DS_LES[t.lesson];
    const ico = st==='done' ? `<span class="ds-st done" aria-label="Complete">${DS_ICON.check}</span>` : st==='started' ? '<span class="ds-st started" aria-label="Started"></span>' : st==='later' ? '<span class="ds-st later" aria-label="In a later update"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
    if(!L) return `<li class="ds-t later">${ico}<span class="ds-tn">${esc(t.name)}</span><span class="ds-tl">later update</span></li>`;
    const shared = L.title.toLowerCase()!==t.name.toLowerCase();
    return `<li class="ds-t${cur===t.lesson ? ' cur' : ''}"><button type="button" data-les="${t.lesson}" ${cur===t.lesson ? 'aria-current="page"' : ''}>${ico}<span class="ds-tn">${esc(t.name)}${shared ? `<small>in “${esc(L.title)}”</small>` : ''}</span><span class="ds-tl">${esc(L.level)}</span></button></li>`;
  }).join('');
}
function dsIndex(){
  const c = dsLessonCount(), nx = dsNextLesson();
  return `<div class="ds-learn">
    <div class="ds-prog"><div class="ds-prog-t"><b class="tnum">${c.done}</b> of ${c.all} lessons complete<span>· ${c.live} of ${c.topics} topics have a lesson so far; the rest arrive in later updates</span></div><div class="ds-bar"><i style="width:${Math.round(100*c.done/Math.max(1, c.all))}%"></i></div>
      ${nx ? `<button type="button" class="btn-ink ds-cont" data-les="${nx.id}">${esc(nx.why)}: ${esc(DS_LES[nx.id].title)} ${DS_ICON.next}</button>` : ''}</div>
    <label class="ds-search">${DS_ICON.search}<input type="search" id="ds-q" placeholder="Find a topic, like binary search" value="${esc(ds.q)}" autocomplete="off"></label>
    <ol class="ds-mods">${DSA_CURRICULUM.map(m=>{
      const rows = dsTopicRows(m), les = [...new Set(m.topic.map(t=> t.lesson).filter(Boolean))], done = les.filter(dsDone).length;
      if(ds.q && !rows) return '';
      const open = ds.q || ds.open[m.id];
      return `<li class="ds-mod${open ? ' open' : ''}"><button type="button" class="ds-mh" data-mod="${m.id}" aria-expanded="${!!open}"><span class="ds-mn tnum">${String(m.n).padStart(2, '0')}</span><span class="ds-mt"><b>${esc(m.title)}</b><span>${esc(m.blurb)}</span>${m.needs.length ? `<small>Builds on ${m.needs.map(x=> esc(DSA_CURRICULUM.find(y=> y.id===x).title)).join(', ')}</small>` : ''}</span>
        <span class="ds-mc">${les.length ? `<span class="tnum">${done}/${les.length}</span> lessons` : 'later update'}</span><svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="ds-topics" ${open ? '' : 'hidden'}>${rows}</ul></li>`; }).join('')}</ol></div>`;
}
function dsWireIndex(box){
  box.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=> dsOpen(b.dataset.les));
  box.querySelectorAll('[data-mod]').forEach(b=> b.onclick = ()=>{ ds.open[b.dataset.mod] = !ds.open[b.dataset.mod]; const li = b.parentElement, ul = li.querySelector('.ds-topics'); ul.hidden = !ds.open[b.dataset.mod]; li.classList.toggle('open', !ul.hidden); b.setAttribute('aria-expanded', !ul.hidden); });
  const qi = box.querySelector('#ds-q'); if(qi) qi.oninput = ()=>{ ds.q = qi.value; const pos = qi.selectionStart; renderDsa(); const n = $('#ds-q'); n.focus(); n.setSelectionRange(pos, pos); };
  box.querySelectorAll('[data-go="practice"]').forEach(b=> b.onclick = ()=>{ pr.view = 'list'; setMode('practice'); });
}

/* ---------- one lesson ----------
   The live simulation always sits in the centre and keeps stepping; the problem, the idea, the cost, the quiz and
   the cheat sheet sit in a guide column on the left, so a learner reads and watches at once. The curriculum opens
   as a drawer over the page. */
const DS_GUIDE = [['problem', 'Problem'], ['idea', 'Idea'], ['cost', 'Cost'], ['check', 'Check'], ['summary', 'Summary']];
function dsNav(cur){
  const c = dsLessonCount();
  return `<aside class="ds-nav" id="ds-nav" ${ds.nav ? '' : 'hidden'} aria-label="Curriculum"><div class="ds-nav-h"><div class="ds-nav-t"><span><span class="tnum">${c.done}/${c.all}</span> complete</span><button type="button" class="ds-x" id="ds-navx" aria-label="Close the curriculum">${DS_ICON.close}</button></div><div class="ds-bar"><i style="width:${Math.round(100*c.done/Math.max(1, c.all))}%"></i></div></div>
    <label class="ds-search sm">${DS_ICON.search}<input type="search" id="ds-nq" placeholder="Find a topic" value="${esc(ds.q)}" autocomplete="off"></label>
    <ol class="ds-nmods">${DSA_CURRICULUM.map(m=>{ const rows = dsTopicRows(m, cur); if(!rows) return ''; const here = m.topic.some(t=> t.lesson===cur), open = ds.q || here || ds.open[m.id];
      return `<li class="${here ? 'here' : ''}"><button type="button" class="ds-nm" data-mod="${m.id}" aria-expanded="${!!open}"><span class="tnum">${m.n}</span>${esc(m.title)}<svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><ul class="ds-topics" ${open ? '' : 'hidden'}>${rows}</ul></li>`; }).join('')}</ol></aside>`;
}
/* the simulations a lesson can show in the centre: its own, then the natural approach it improves on */
function dsSimList(L){ return [...L.sims, ...(L.naive && !L.sims.includes(L.naive) ? [L.naive] : [])]; }
function dsRenderLesson(){
  const L = DS_LES[ds.id], m = dsModOf(L.id), k = DS_ORDER.indexOf(L.id), box = $('#dsa');
  if(!DS_GUIDE.some(c=> c[0]===ds.ch)) ds.ch = 'problem';
  box.innerHTML = `<div class="ds-lesson">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="ds-back">${DS_ICON.back}All algorithms</button>
      <button type="button" class="ds-tb ds-navbtn" id="ds-navt" aria-expanded="${ds.nav}" aria-controls="ds-nav" title="Show the curriculum">${DS_ICON.side}<span>Curriculum</span></button><span class="lr-crumb">Module ${m.n} · ${esc(m.title)}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="ds-pl" ${k > 0 ? '' : 'disabled'}>${DS_ICON.prev}<span>Previous lesson</span></button><button type="button" class="lr-pn-b" id="ds-nl" ${k < DS_ORDER.length - 1 ? '' : 'disabled'}><span>Next lesson</span>${DS_ICON.next}</button></div></div>
    ${dsNav(L.id)}<div class="ds-scrim" id="ds-scrim" ${ds.nav ? '' : 'hidden'}></div>
    <div class="ds-desk">
      <div class="ds-guide" id="ds-guide">
        <header class="ds-lh"><p class="ds-lv">${esc(L.level)}${L.needs.length ? ` · after ${L.needs.map(x=> `<button type="button" class="link-btn inline" data-les="${x}">${esc(DS_LES[x].title)}</button>`).join(', ')}` : ''}</p><h1>${esc(L.title)}</h1></header>
        <div class="ds-gpart">
          <div class="ds-gtabs" role="tablist" aria-label="Lesson guide"></div>
          <div class="ds-chbody" id="ds-chbody" role="tabpanel"></div>
          <div class="ds-chnav" id="ds-chnav"></div>
        </div>
      </div>
      <main class="ds-centre" id="ds-main" aria-label="Live simulation"><div id="ds-sw"></div><div id="ds-player"></div><div class="ds-labq" id="ds-labq"></div></main>
    </div></div>`;
  const on = (s, f)=>{ const b = box.querySelector(s); if(b) b.onclick = f; };
  on('#ds-back', ()=> dsGo('learn'));
  on('#ds-pl', ()=> dsOpen(DS_ORDER[k - 1], 'problem'));
  on('#ds-nl', ()=> dsOpen(DS_ORDER[k + 1], 'problem'));
  const nav = open=>{ ds.nav = open; const n = box.querySelector('#ds-nav'); n.hidden = !open; box.querySelector('#ds-scrim').hidden = !open; box.querySelector('#ds-navt').setAttribute('aria-expanded', open);
    if(open){ const c = n.querySelector('[aria-current="page"]') || n.querySelector('input'); if(c) c.focus({preventScroll:true}); if(c && c.scrollIntoView) c.scrollIntoView({block:'center'}); } else box.querySelector('#ds-navt').focus(); };
  on('#ds-navt', ()=> nav(!ds.nav)); on('#ds-navx', ()=> nav(false)); on('#ds-scrim', ()=> nav(false));
  box.querySelector('#ds-nav').onkeydown = e=>{ if(e.key==='Escape'){ e.stopPropagation(); nav(false); } };
  const wireNav = ()=>{
    box.querySelectorAll('.ds-nav [data-les]').forEach(b=> b.onclick = ()=>{ ds.nav = false; dsOpen(b.dataset.les, 'problem'); });
    box.querySelectorAll('.ds-nav [data-mod]').forEach(b=> b.onclick = ()=>{ ds.open[b.dataset.mod] = !ds.open[b.dataset.mod]; const ul = b.parentElement.querySelector('.ds-topics'); ul.hidden = !ul.hidden; b.setAttribute('aria-expanded', !ul.hidden); });
    const nq = box.querySelector('#ds-nq'); if(nq) nq.oninput = ()=>{ ds.q = nq.value; const list = box.querySelector('.ds-nmods'), tmp = document.createElement('div'); tmp.innerHTML = dsNav(L.id); list.replaceWith(tmp.querySelector('.ds-nmods')); wireNav(); };
    on('#ds-navx', ()=> nav(false));
  };
  wireNav();
  box.querySelectorAll('.ds-lh [data-les]').forEach(b=> b.onclick = ()=> dsOpen(b.dataset.les, 'problem'));
  dsGuide(L);
  dsCentre(L, true);
}
/* the left column: one part of the guide at a time, so the simulation never moves */
function dsGuide(L){
  const box = $('#dsa'), k = DS_ORDER.indexOf(L.id), ci = DS_GUIDE.findIndex(c=> c[0]===ds.ch);
  dsSave(L.id, p=>{ p.ch = p.ch || {}; p.ch[ds.ch] = 1; p.last = ds.ch; });
  const seen = dsP(L.id).ch || {};
  const tabs = box.querySelector('.ds-gtabs');
  tabs.innerHTML = DS_GUIDE.map(([c, t], i)=> `<button type="button" role="tab" id="ds-gt-${c}" class="ds-gtab${seen[c] ? ' seen' : ''}" data-ch="${c}" aria-selected="${c===ds.ch}" aria-controls="ds-chbody" tabindex="${c===ds.ch ? 0 : -1}">${t}</button>`).join('');
  box.querySelector('#ds-chbody').setAttribute('aria-labelledby', 'ds-gt-' + ds.ch);
  box.querySelector('#ds-chnav').innerHTML = `${ci > 0 ? `<button type="button" class="btn sm" data-ch="${DS_GUIDE[ci - 1][0]}">${DS_ICON.prev}${DS_GUIDE[ci - 1][1]}</button>` : '<span></span>'}
    ${ci < DS_GUIDE.length - 1 ? `<button type="button" class="btn-ink sm" data-ch="${DS_GUIDE[ci + 1][0]}">Next: ${DS_GUIDE[ci + 1][1]} ${DS_ICON.next}</button>` : k < DS_ORDER.length - 1 ? `<button type="button" class="btn-ink sm" id="ds-nl2">Next lesson ${DS_ICON.next}</button>` : ''}`;
  const go = c=>{ ds.ch = c; dsGuide(L); routeSync(); const g = box.querySelector('#ds-guide'); if(g && !dsNarrow()) g.scrollTop = 0; else { const t = box.querySelector('.ds-gtabs'); if(t && t.getBoundingClientRect().top < 48) t.scrollIntoView({block:'start'}); } };
  box.querySelectorAll('.ds-gpart [data-ch]').forEach(b=> b.onclick = ()=>{ go(b.dataset.ch); if(b.getAttribute('role')==='tab') box.querySelector('#ds-gt-' + ds.ch).focus(); });
  const nl = box.querySelector('#ds-nl2'); if(nl) nl.onclick = ()=> dsOpen(DS_ORDER[k + 1], 'problem');
  const T = [...tabs.querySelectorAll('[role="tab"]')];
  T.forEach((t, i)=> t.onkeydown = e=>{ const d = e.key==='ArrowRight' || e.key==='ArrowDown' ? 1 : e.key==='ArrowLeft' || e.key==='ArrowUp' ? -1 : 0; if(!d) return; e.preventDefault(); e.stopPropagation(); go(T[(i + d + T.length) % T.length].dataset.ch); box.querySelector('#ds-gt-' + ds.ch).focus(); });
  DS_CHAPTER[ds.ch](L, box.querySelector('#ds-chbody'));
}
/* the centre: the live simulation, started straight away unless the reader asked for less motion */
function dsCentre(L, autoplay){
  const box = $('#dsa'), sims = dsSimList(L), lab = DS_LABS[L.sims[0]];
  const sw = box.querySelector('#ds-sw'), host = box.querySelector('#ds-player'), q = box.querySelector('#ds-labq');
  if(ds.player){ ds.player.kill(); ds.player = null; }
  if(lab){ sw.innerHTML = ''; lab.mount(host, {}); dsSave(L.id, p=>{ p.watched = 1; }); dsStaticAsk(L, q); return; }
  q.innerHTML = '';
  const cur = sims.includes(ds.sim) ? ds.sim : sims[0];
  sw.innerHTML = sims.length > 1 ? `<div class="seg ds-simsw" role="radiogroup" aria-label="Which algorithm to watch">${sims.map(s=> `<button type="button" role="radio" data-si="${s}" aria-checked="${cur===s}">${s===L.naive && !L.sims.includes(s) ? 'Natural approach: ' : ''}${esc(alFind(s).title)}</button>`).join('')}</div>` : '';
  sw.querySelectorAll('[data-si]').forEach(b=> b.onclick = ()=>{ ds.sim = b.dataset.si; dsCentre(L, true); });
  const main = cur!==L.naive || L.sims.includes(cur);
  ds.player = dsPlayer(host, {sim:cur, lesson: main ? L : null, onEnd:()=>{ if(main && !dsP(L.id).watched) dsSave(L.id, p=>{ p.watched = 1; }); }});
  const calm = typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(autoplay && !calm) ds.player.start();
}
/* "watch it" buttons in the guide switch what the centre shows */
function dsShow(L, sim){ ds.sim = sim; dsCentre(L, true); const c = $('#ds-main'); if(c && c.getBoundingClientRect().top < 0 || dsNarrow()) c.scrollIntoView({block:'start', behavior:'smooth'}); }
const dsP2 = s => `<p>${esc(s)}</p>`;
const DS_CHAPTER = {
  problem(L, el){
    const lab = DS_LABS[L.sims[0]];
    el.innerHTML = `<div class="ds-read"><section class="ds-card ds-q1"><span class="ds-kick">The problem</span><p class="ds-lead">${esc(L.problem)}</p></section>
      <section class="ds-card"><span class="ds-kick">The natural approach</span>${dsP2(L.natural)}${L.naive && !lab ? `<button type="button" class="link-btn inline ds-watch" data-show="${L.naive}">${DS_ICON.play}Watch the natural approach in the simulation</button>` : ''}</section>
      <section class="ds-card ds-limit"><span class="ds-kick">Where it breaks</span>${dsP2(L.limit)}${L.naive ? '<div id="ds-grow"></div>' : ''}</section>
      <section class="ds-card"><span class="ds-kick">You will learn to</span><ul class="ds-goals">${L.goals.map(g=> `<li>${esc(g)}</li>`).join('')}</ul>${!lab ? `<button type="button" class="link-btn inline ds-watch" data-show="${L.sims[0]}">${DS_ICON.play}Watch ${esc(alFind(L.sims[0]).title)}</button>` : ''}</section></div>`;
    if(L.naive) dsGrowth(el.querySelector('#ds-grow'), [L.naive, L.sims[0]]);
    el.querySelectorAll('[data-show]').forEach(b=> b.onclick = ()=> dsShow(L, b.dataset.show));
  },
  idea(L, el){
    el.innerHTML = `<div class="ds-read"><section class="ds-card ds-q1"><span class="ds-kick">The idea</span><p class="ds-lead">${esc(L.idea)}</p></section>
      ${L.why ? `<section class="ds-card"><span class="ds-kick">The moves to watch for</span><p class="ds-note">Each one is explained in the simulation the moment it happens.</p><dl class="ds-moves">${Object.entries(L.why).map(([t, w])=> `<div><dt><code>${esc(dsMoveName(L, t))}</code></dt><dd>${esc(w)}</dd></div>`).join('')}</dl></section>` : ''}</div>`;
  },
  cost(L, el){
    const lab = DS_LABS[L.sims[0]];
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Where the complexity comes from</span><ol class="ds-derive">${L.cost.derive.map(d=> `<li>${esc(d)}</li>`).join('')}</ol>
      <p class="ds-space"><b>Space.</b> ${esc(L.cost.space)}</p></section>${lab ? '' : `<section class="ds-card"><span class="ds-kick">Counted, as n grows</span><div id="ds-grow"></div></section>`}</div>`;
    if(!lab) dsGrowth(el.querySelector('#ds-grow'), L.naive ? [L.naive, L.sims[0]] : L.sims.slice(0, 1), true);
  },
  check(L, el){ dsQuiz(L, el); },
  summary(L, el){
    const C = L.cheat, rel = (L.needs || []).filter(x=> DS_LES[x]);
    const after = DS_ORDER.filter(x=> (DS_LES[x].needs || []).includes(L.id));
    el.innerHTML = `<div class="ds-read"><section class="ds-card ds-cheat"><span class="ds-kick">Cheat sheet · ${esc(L.title)}</span><dl>
      <div><dt>Use it when</dt><dd>${esc(C.use)}</dd></div><div><dt>Spot the pattern</dt><dd>${esc(C.spot)}</dd></div>
      <div><dt>Time</dt><dd><code>${esc(C.time)}</code></dd></div><div><dt>Space</dt><dd><code>${esc(C.space)}</code></dd></div>
      <div><dt>Common mistakes</dt><dd><ul>${C.mistakes.map(x=> `<li>${esc(x)}</li>`).join('')}</ul></dd></div>
      <div><dt>Interview problems that use it</dt><dd><ul>${C.related.map(x=> `<li>${esc(x)}</li>`).join('')}</ul></dd></div></dl></section>
      <section class="ds-card"><span class="ds-kick">Your progress on this lesson</span>${dsProgressSay(L)}
        <div class="ds-links">${!DS_LABS[L.sims[0]] ? `<button type="button" class="btn sm" id="ds-toplay">${DS_ICON.flask}Experiment in the playground</button>` : ''}${rel.map(x=> `<button type="button" class="btn sm" data-les="${x}">Review: ${esc(DS_LES[x].title)}</button>`).join('')}${after.slice(0, 2).map(x=> `<button type="button" class="btn sm" data-les="${x}">Builds on this: ${esc(DS_LES[x].title)}</button>`).join('')}</div></section></div>`;
    el.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=> dsOpen(b.dataset.les, 'problem'));
    const tp = el.querySelector('#ds-toplay'); if(tp) tp.onclick = ()=>{ ds.tab = 'play'; if(typeof dsp!=='undefined'){ dsp.sim = L.sims[0]; dsp.mode = 'one'; } ds.id = null; renderDsa(); routeSync(); scrollTo(0, 0); };
  },
};
function dsMoveName(L, tag){ const A = alFind(L.sims[0]); const n = A && A.L[tag]; return n ? A.lines[n - 1].trim() : tag; }
function dsProgressSay(L){
  const p = dsP(L.id), bits = [];
  bits.push(p.watched ? 'You watched the simulation to the end.' : 'You have not watched the simulation to the end yet.');
  if(p.pred && p.pred.of) bits.push(`Predictions: ${p.pred.right} of ${p.pred.of} right.`);
  bits.push(p.quiz && p.quiz.done ? `Quiz: ${p.quiz.right} of ${p.quiz.of} right on your first try.` : 'Quiz not finished.');
  bits.push(dsDone(L.id) ? '<b>Lesson complete.</b> Completing a lesson means you have seen and checked it; solving problems with it is what builds mastery.' : 'The lesson counts as complete once you have watched it and finished the quiz.');
  return `<p class="ds-ps">${bits.join(' ')}</p>`;
}
/* the static prediction of a lab lesson (no trace to read the answer from) */
function dsStaticAsk(L, el){
  const p = L.predict.find(x=> x.choice); if(!p){ el.innerHTML = ''; return; }
  el.innerHTML = `<div class="ds-ask static"><p class="ds-ask-q"><b>Predict.</b> ${esc(p.q)}</p><div class="ds-ask-o">${p.choice.map((c, j)=> `<button type="button" class="btn" data-o="${j}">${esc(c)}</button>`).join('')}</div><p class="ds-ask-r" hidden></p></div>`;
  el.querySelectorAll('[data-o]').forEach(b=> b.onclick = ()=>{ const ok = +b.dataset.o===p.answer;
    el.querySelectorAll('[data-o]').forEach(y=>{ y.disabled = true; if(+y.dataset.o===p.answer) y.classList.add('ok'); }); if(!ok) b.classList.add('no');
    const r = el.querySelector('.ds-ask-r'); r.hidden = false; r.innerHTML = `<span class="${ok ? 'good' : 'bad'}">${ok ? 'Right.' : 'Not quite.'}</span> ${esc(p.why)} Move the n slider above to see it.`;
    dsSave(L.id, s=>{ s.pred = s.pred || {right:0, of:0}; s.pred.of++; if(ok) s.pred.right++; }); });
}
function dsQuiz(L, el){
  const Q = L.quiz, p = dsP(L.id), st = ds.quizState && ds.quizState.id===L.id ? ds.quizState : (ds.quizState = {id:L.id, ans:{}});
  el.innerHTML = `<div class="ds-read"><ol class="ds-quiz">${Q.map((x, i)=>{ const a = st.ans[i];
    return `<li class="ds-card"><p class="ds-qq">${esc(x.q)}</p><div class="ds-qo" role="group" aria-label="Answers">${x.opts.map((o, j)=> `<button type="button" class="ds-qb${a!=null && j===x.a ? ' ok' : ''}${a===j && j!==x.a ? ' no' : ''}" data-q="${i}" data-o="${j}" ${a!=null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
      ${a!=null ? `<p class="ds-qr"><span class="${a===x.a ? 'good' : 'bad'}">${a===x.a ? 'Right.' : 'Not quite.'}</span> ${esc(x.why)}</p>` : ''}</li>`; }).join('')}</ol>
    ${Object.keys(st.ans).length===Q.length ? `<p class="ds-qsum">${Q.filter((x, i)=> st.ans[i]===x.a).length} of ${Q.length} right. <button type="button" class="link-btn inline" id="ds-qagain">Try again</button></p>` : ''}
    ${p.quiz && p.quiz.done ? `<p class="ds-note">First try on record: ${p.quiz.right} of ${p.quiz.of}.</p>` : ''}</div>`;
  el.querySelectorAll('[data-q]').forEach(b=> b.onclick = ()=>{ st.ans[+b.dataset.q] = +b.dataset.o;
    if(Object.keys(st.ans).length===Q.length && !(dsP(L.id).quiz && dsP(L.id).quiz.done)) dsSave(L.id, s=>{ s.quiz = {done:1, right:Q.filter((x, i)=> st.ans[i]===x.a).length, of:Q.length}; });
    dsQuiz(L, el); const n = el.querySelector(`[data-q="${b.dataset.q}"]`); if(n) n.closest('li').querySelector('.ds-qr').focus && n.closest('li').scrollIntoView({block:'nearest'}); });
  const ag = el.querySelector('#ds-qagain'); if(ag) ag.onclick = ()=>{ st.ans = {}; dsQuiz(L, el); };
}

/* ---------- counted operations as n grows ---------- */
const DS_SIZES = [10, 100, 1000, 10000];
function dsGrowth(el, ids, full){
  const sims = ids.map(alFind).filter(A=> A && A.count && A.gen);
  if(!el || !sims.length) return;
  const kinds = ['random', 'best', 'worst'];
  const S = ds.grow || (ds.grow = {kind:'worst'});
  const draw = ()=>{
    const rows = DS_SIZES.map(n=>{ const cells = sims.map(A=>{ const m = dsCap(A, n); const c = A.count(A.gen(m, S.kind)); return {m, v:c[A.opk] || 0, A}; }); return {n, cells}; });
    const max = Math.max(1, ...rows.flatMap(r=> r.cells.map(c=> c.v)));
    el.innerHTML = `<div class="ds-grow">${full ? `<div class="seg" role="radiogroup" aria-label="Input">${kinds.map(k=> `<button type="button" role="radio" data-k2="${k}" aria-checked="${S.kind===k}">${k==='random' ? 'Random input' : k==='best' ? 'Best case' : 'Worst case'}</button>`).join('')}</div>` : ''}
      <table class="bo-tab ds-gt"><thead><tr><th>n</th>${sims.map(A=> `<th>${esc(A.title)}<small>${esc(AL_OPS[A.opk])} · ${esc(A.time)}</small></th>`).join('')}</tr></thead><tbody>${rows.map(r=> `<tr><th scope="row" class="tnum">${r.n.toLocaleString('en-US')}</th>${r.cells.map((c, j)=> `<td><span class="ds-gbar ${j ? 'b' : 'a'}"><i style="width:${Math.max(1, Math.round(100*Math.log10(1 + c.v)/Math.log10(1 + max)))}%"></i></span><span class="tnum">${c.v.toLocaleString('en-US')}</span>${c.m < r.n ? `<small>at n = ${c.m}</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <p class="ds-note">Counted by running ${sims.length > 1 ? 'both algorithms' : 'the algorithm'} on generated ${S.kind==='random' ? 'random' : S.kind==='best' ? 'best-case' : 'worst-case'} input of each size (where an algorithm has no separate best or worst input, the same input is used). Bars use a log scale. These are operation counts, not times, and they illustrate the complexity rather than prove it.</p></div>`;
    el.querySelectorAll('[data-k2]').forEach(b=> b.onclick = ()=>{ S.kind = b.dataset.k2; draw(); });
  };
  draw();
}
/* inputs that would take too long to count are capped, and the table says so */
function dsCap(A, n){ return A.maxN ? Math.min(n, A.maxN) : A.time==='O(n²)' || A.id==='pair-brute' ? Math.min(n, 10000) : n; }

/* ---------- the page registration ---------- */
PAGES.dsa = {
  el:'#dsa',
  render: renderDsa,
  stop: dsStop,
  home(){ dsStop(); ds.id = null; ds.tab = 'learn'; renderDsa(); routeSync(); },
  route: ()=> ds.tab==='learn' ? (ds.id ? '/learn/' + ds.id + (ds.ch!=='problem' ? '/' + ds.ch : '') : '') : ds.tab==='150' ? '/150' + (typeof iv!=='undefined' && iv.id ? '/' + iv.id : '') : '/play' + (typeof dsp!=='undefined' && dsp.route ? dsp.route() : ''),
  open(rest){
    const p = (rest || '').split('/');
    if(p[0]==='learn' && DS_LES[p[1]]){ const ch = DS_GUIDE.some(c=> c[0]===p[2]) ? p[2] : 'problem';
      if(ds.tab==='learn' && ds.id===p[1] && $('#ds-guide')){ if(ds.ch!==ch){ ds.ch = ch; dsGuide(DS_LES[p[1]]); } }
      else { ds.tab = 'learn'; ds.id = p[1]; ds.ch = ch; ds.sim = null; renderDsa(); } }
    else if(p[0]==='150'){ ds.tab = '150'; if(typeof iv!=='undefined') iv.id = p[1] || null; renderDsa(); }
    else if(p[0]==='play'){ ds.tab = 'play'; if(typeof dspOpen==='function') dspOpen(p.slice(1)); renderDsa(); }
    else { ds.tab = 'learn'; ds.id = null; renderDsa(); }
  },
  search(add){
    add('Data structures and algorithms', 'DSA · the curriculum', ()=> dsGo('learn'));
    add('Algorithm Playground', 'DSA · experiment and race', ()=> dsGo('play'));
    DSA_LESSONS.forEach(L=> add(L.title, 'DSA lesson · ' + dsModOf(L.id).title, ()=> dsOpen(L.id, 'problem')));
  },
};
/* older addresses and buttons that opened the visualizers now open the matching DSA lesson */
const DS_SIM_LESSON = {}; DSA_LESSONS.forEach(L=> L.sims.forEach(s=>{ if(!DS_SIM_LESSON[s]) DS_SIM_LESSON[s] = L.id; }));
function alOpen(id){ if(DS_SIM_LESSON[id]) dsOpen(DS_SIM_LESSON[id], 'watch'); else dsGo('play'); }
PAGES.algorithms = { el:'#algo', tab:'dsa', render(){ const id = location.hash.split('/')[2]; setTimeout(()=>{ if(id && alFind(id)) alOpen(id); else dsGo('learn'); }); }, open(){}, };
window.LR_DSA = { lessons: DSA_LESSONS, curriculum: DSA_CURRICULUM, labs: DS_LABS, state: ds, open: dsOpen };
