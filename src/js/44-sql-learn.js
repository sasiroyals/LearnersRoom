/* 44-sql-learn.js: one SQL lesson (#/sql/learn/<id>), on the DSA lesson desk: the guide on the left, the live
   simulation in the centre, the SQL and what the database did on the right.

   A simulation is a list of steps built by one of the builders in 45-sql-sims.js. The builders run the lesson's SQL
   on the real PostgreSQL engine (41-sql-db.js) and turn what came back into pictures: which rows a WHERE kept, the
   order ORDER BY produced, which statement PostgreSQL rejected and why. The learner can change the SQL and press
   Run; the steps are built again from the new run. Lessons marked engine = "model" (the two-session concurrency
   lessons) say so on the stage: they are a teaching model, not PostgreSQL.

   Rows carry data-k (their key), so dsMorph (27-dsa.js) glides a row from the source table into the result, into
   its sorted place, or out of the table when it is deleted.

   A lesson opens on a recorded run: the steps its builder made from the real engine when tools/record_sql_runs.cjs
   ran it (content/sql/runs, one bundle per level, sql-r<n>). The engine (4.8 MB, about 190 MB of memory) is fetched
   when the learner opens "Your SQL", started when they type, and every Run after that is live. A lesson whose saved
   SQL is the learner's own, or that has no recorded run, runs live from the start. */
import { $, esc, lrMark, store } from './00-core.js';
import { lrFitOn, lrSteps } from './00a-steps.js';
import { lrHas, lrNeed, lrWith } from './00c-loader.js';
import { sqInline } from './00e-ui.js';
import { DS_EASE, DS_ICON, dsCodeHidden, dsReduce, kitGuessGate, kitQuizGuess } from './20k-kit.js';
import { dbMorph } from './39-db-fx.js';
import { sqlFmt, sqlLabDb, sqlLib } from './41-sql-db.js';
import { SQL_ORDER, sq, sqDone, sqGo, sqLevelOf, sqOpen, sqP, sqSave } from './42-sql-page.js';
import { SQL_SIMS, sqObserve } from './45-sql-sims.js';
import { SQL_CONCEPTS } from './gen/sql.SQL_CONCEPTS.js';
import { SQL_DATASETS } from './gen/sql.SQL_DATASETS.js';
import { SQL_RUN_AT } from './gen/sql.SQL_RUN_AT.js';
export const SQL_RUNS = {};   /* recorded runs by lesson id, filled by the sql-r<n> bundles */
export function lrSqlRuns(R){ Object.assign(SQL_RUNS, R); }
/* the lesson's recorded run, or null when it has none (or a test asks for live runs: window.LR_SQL_LIVE) */
export function sqRecorded(C){
  const n = SQL_RUN_AT[C.id];
  if(n==null || window.LR_SQL_LIVE) return Promise.resolve(null);
  return lrNeed('sql-r' + n).then(()=> SQL_RUNS[C.id] || null, e=>{ console.warn('The recorded run could not be fetched, so the lesson runs live:', e && e.message); return null; });
}
export const SQ_GUIDE = [['takeaways', 'Takeaways'], ['test', 'Test yourself'], ['try', 'Try it']];
export const sqx = { player:null, ch:'takeaways', focus:false };
export function sqlLessonStop(){ if(sqx.player){ sqx.player.kill(); sqx.player = null; } }
export function sqlRenderLesson(){
  const C0 = SQL_CONCEPTS[sq.id], n = SQL_RUN_AT[C0.id];
  /* the lesson's own text (build.py heavy_split, sql-l-<n>) and the recorded run's bundle come first, so the lesson is drawn once, with its stage: drawing a loading line that
     the stage then pushes down moved the caption and controls (layout shift 0.26 on a phone, B12) */
  const need = [C0._b, n!=null && !window.LR_SQL_LIVE && !store.get('lr.sql.q.' + C0.id) ? 'sql-r' + n : null].filter(b=> b && !lrHas(b));
  if(need.length)
    return lrWith(need, ()=>{ if(sq.tab==='learn' && sq.id===C0.id) sqlRenderLesson(); });
  const C = C0, lv = sqLevelOf(C.id), k = SQL_ORDER.indexOf(C.id), box = $('#sql');
  sqSave(C.id, ()=>{});
  lrMark('sql', C.id);
  box.innerHTML = `<div class="ds-lesson sq-lesson${sqx.focus ? ' focus' : ''}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="sq-back">${DS_ICON.back}All SQL lessons</button><span class="lr-crumb">Level ${lv.n} · ${esc(lv.title)}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="sq-pl" ${k > 0 ? '' : 'disabled'}>${DS_ICON.prev}<span>Previous lesson</span></button><button type="button" class="lr-pn-b" id="sq-nl" ${k < SQL_ORDER.length - 1 ? '' : 'disabled'}><span>Next lesson</span>${DS_ICON.next}</button></div></div>
    <div class="ds-desk">
      <div class="ds-guide" id="sq-guide" aria-label="Understand the concept">
        <header class="ds-lh"><p class="ds-lv">${esc(lv.title)} · <span class="sq-eng ${C.engine==='model' ? 'model' : ''}">${C.engine==='model' ? 'Teaching model' : 'Runs on real PostgreSQL'}</span></p><h1>${esc(C.title)}</h1></header>
        <div class="ds-basics">
          <section><h2>What is it?</h2><p>${sqInline(C.what)}</p></section>
          <section><h2>Why do we need it?</h2><p>${sqInline(C.need)}</p></section>
          <section><h2>A real-world example</h2><p>${sqInline(C.analogy)}</p></section>
          <section><h2>How it works</h2><ol class="ds-how">${C.how.map(h=> `<li><span>${sqInline(h)}</span></li>`).join('')}</ol></section>
        </div>
        <section class="ds-now" id="sq-now" aria-label="Why this step" aria-live="polite"></section>
        <div class="ds-gpart"><div class="ds-gtabs" role="tablist" aria-label="Lesson guide"></div><div class="ds-chbody" id="sq-chbody" role="tabpanel"></div></div>
      </div>
      <main class="ds-centre" id="sq-main" aria-label="Live simulation"><div class="ds-ctop"><div></div><button type="button" class="ds-tb ds-unfocus" id="sq-unfocus" ${sqx.focus ? '' : 'hidden'}>${DS_ICON.side}<span>Show the guide</span></button></div><div id="sq-player"></div></main>
    </div></div>`;
  const on = (s, f)=>{ const b = box.querySelector(s); if(b) b.onclick = f; };
  on('#sq-back', ()=> sqGo('learn'));
  on('#sq-pl', ()=> sqOpen(SQL_ORDER[k - 1]));
  on('#sq-nl', ()=> sqOpen(SQL_ORDER[k + 1]));
  on('#sq-unfocus', ()=> sqFocus(false));
  sqGuide(C);
  sqx.player = sqPlayer($('#sq-player'), C);
  kitGuessGate(sqx.player, $('#sq-player'), P=> P.run.steps.length > 2 ? kitQuizGuess(C.quiz, Math.max(1, Math.floor((P.run.steps.length - 1)/2))) : null);
}
/* `code` in lesson text becomes code; everything else is escaped */
export function sqFocus(on){ sqx.focus = on; const l = $('#sql .ds-lesson'); if(l) l.classList.toggle('focus', on); const u = $('#sq-unfocus'); if(u) u.hidden = !on; const b = $('#sq-player [data-a="focus"]'); if(b) b.setAttribute('aria-pressed', on); }
export function sqGuide(C){
  const box = $('#sql'), tabs = box.querySelector('.ds-gtabs'), body = box.querySelector('#sq-chbody');
  const parts = SQ_GUIDE.filter(([c])=> c!=='test' || (C.quiz && C.quiz.length));
  if(!parts.some(p=> p[0]===sqx.ch)) sqx.ch = 'takeaways';
  tabs.innerHTML = parts.map(([c, t])=> `<button type="button" role="tab" id="sq-gt-${c}" class="ds-gtab" data-ch="${c}" aria-selected="${c===sqx.ch}" aria-controls="sq-chbody" tabindex="${c===sqx.ch ? 0 : -1}">${t}</button>`).join('');
  body.setAttribute('aria-labelledby', 'sq-gt-' + sqx.ch);
  if(sqx.ch==='takeaways') body.innerHTML = `<ul class="sq-take">${C.takeaways.map(t=> `<li>${sqInline(t)}</li>`).join('')}</ul>${C.mistake ? `<div class="sq-mis"><b>A common mistake</b><p>${sqInline(C.mistake)}</p></div>` : ''}`;
  else if(sqx.ch==='test') sqQuiz(C, body);
  else body.innerHTML = `<p class="sq-try">${sqInline(C.try_say || 'Open this lesson\'s SQL in the Playground, on a full practice database, and change it.')}</p>
    <pre class="sq-try-sql">${esc(C.play || sqx.player && sqx.player.sql || '')}</pre><button type="button" class="btn-ink sm" id="sq-try">Open in the Playground ${DS_ICON.next}</button>
    <p class="sq-muted">The Playground runs on the <b>${esc(SQL_DATASETS.find(d=> d.id===(C.play_ds || 'shop')).title.toLowerCase())}</b> practice database.</p>`;
  const T = [...tabs.querySelectorAll('[role="tab"]')];
  T.forEach((t, i)=>{ t.onclick = ()=>{ sqx.ch = t.dataset.ch; sqGuide(C); box.querySelector('#sq-gt-' + sqx.ch).focus(); };
    t.onkeydown = e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; e.preventDefault(); const n = T[(i + d + T.length) % T.length]; sqx.ch = n.dataset.ch; sqGuide(C); box.querySelector('#sq-gt-' + sqx.ch).focus(); }; });
  const tr = body.querySelector('#sq-try'); if(tr) tr.onclick = ()=>{ const ds = C.play_ds || 'shop'; sq.ds = ds; store.set('lr.sql.ds', ds); store.set('lr.sql.ed.' + ds, C.play || sqx.player.sql); sqGo('play'); };
}
export function sqQuiz(C, el){
  const saved = sqP(C.id).quiz || {};
  el.innerHTML = `<ol class="sq-quiz">${C.quiz.map((q, i)=> `<li><p>${sqInline(q.q)}</p><div class="sq-qo" role="group">${q.opts.map((o, j)=> `<button type="button" class="sq-qb${saved[i]!=null ? (j===q.a ? ' ok' : j===saved[i] ? ' no' : '') : ''}" data-q="${i}" data-o="${j}" ${saved[i]!=null ? 'disabled' : ''}>${sqInline(o)}</button>`).join('')}</div>
    <p class="sq-qwhy" ${saved[i]!=null ? '' : 'hidden'}>${saved[i]===q.a ? '<b>Right.</b> ' : saved[i]!=null ? '<b>Not quite.</b> ' : ''}${sqInline(q.why)}</p></li>`).join('')}</ol>`;
  el.querySelectorAll('[data-q]').forEach(b=> b.onclick = ()=>{ const i = +b.dataset.q, j = +b.dataset.o; sqSave(C.id, p=>{ p.quiz = p.quiz || {}; p.quiz[i] = j; }); sqQuiz(C, el); });
}

/* ---------- scene pieces ---------- */
/* a table card. t: {name, cap, cols:[name], keys:{col:'pk'|'fk'}, rows:[{k, v:[...], cls, cc:{i:cls}, tag}], cls, empty} */
export function sqTbl(t){
  const cols = t.cols.length;
  return `<div class="sq-t ${t.cls || ''}" ${t.fx ? `data-fx="${esc(t.fx)}"` : ''}><p class="sq-t-h"><span>${esc(t.name)}</span>${t.cap ? `<small>${esc(t.cap)}</small>` : ''}</p>
    <div class="sq-t-g" style="--n:${cols}" role="table" aria-label="${esc(t.name)}">
      <div class="sq-t-r hd" role="row">${t.cols.map(c=> `<span role="columnheader">${t.keys && t.keys[c] ? `<i class="sq-k ${t.keys[c]}">${t.keys[c].toUpperCase()}</i>` : ''}${esc(c)}</span>`).join('')}</div>
      ${t.rows.length ? t.rows.map(r=> `<div class="sq-t-r ${r.cls || ''}" role="row" data-k="${esc(r.k)}">${r.v.map((v, i)=>{ const s = sqlFmt(v); return `<span role="cell" class="${s===null ? 'null' : ''} ${r.cc && r.cc[i] || ''}">${s===null ? 'NULL' : esc(s)}</span>`; }).join('')}${r.tag ? `<em class="sq-tag ${r.tagc || ''}">${esc(r.tag)}</em>` : ''}</div>`).join('')
        : `<div class="sq-t-r none"><span>${esc(t.empty || 'no rows')}</span></div>`}
    </div></div>`;
}
export const sqArrow = (label)=> `<div class="sq-arw" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg>${label ? `<span>${esc(label)}</span>` : ''}</div>`;
export function sqStage(items, o={}){ return `<div class="sq-stage ${o.cls || ''}">${o.top || ''}<div class="sq-row">${items.join('')}</div>${o.under || ''}</div>`; }
/* the statement being run, and what PostgreSQL answered */
export function sqStmtCard(sql, st){
  return `<div class="sq-stc ${st ? st.kind : ''}" data-k="stmt"><pre>${esc(sql)}</pre>${st ? `<p class="sq-stc-r">${st.kind==='bad' ? '<b>Rejected</b> ' : st.kind==='ok' ? '<b>Done</b> ' : ''}${esc(st.msg)}</p>` : ''}</div>`;
}
/* the order PostgreSQL works through a SELECT, which is not the order it is written in */
export const SQ_ORDER = [['from', 'FROM'], ['where', 'WHERE'], ['group', 'GROUP BY'], ['having', 'HAVING'], ['select', 'SELECT'], ['distinct', 'DISTINCT'], ['order', 'ORDER BY'], ['limit', 'LIMIT']];

/* ---------- the player ---------- */
export function sqPlayer(host, C){
  const P = { C, sql:store.get('lr.sql.q.' + C.id) || C.sql, run:null, i:0, play:false, timer:0, alive:true, busy:false, err:'', recorded:false };
  const canRecord = ()=> SQL_RUN_AT[C.id]!=null && !window.LR_SQL_LIVE;
  const q = s => host.querySelector(s);
  P.stop = ()=>{ clearTimeout(P.timer); P.play = false; };
  P.kill = ()=>{ P.stop(); P.alive = false; };
  P.shell = ()=>{
    const model = C.engine==='model';
    host.innerHTML = `<div class="ds-ws sq-ws${dsCodeHidden() ? ' noside' : ''}">
      <section class="ds-stage" aria-label="${esc(C.title)} simulation">
        <div class="ds-stage-top"><span class="sq-badge ${model ? 'model' : ''}"></span><span class="spacer"></span>
          <button type="button" class="ds-tb" data-a="edit" aria-expanded="false">${DS_ICON.edit}<span>Your SQL</span></button>
          <button type="button" class="ds-tb" data-a="focus" aria-pressed="${sqx.focus}" title="Hide everything but the simulation (F)">${DS_ICON.focus}<span>Focus</span></button>
          <button type="button" class="ds-tb" data-a="code" aria-pressed="${!dsCodeHidden()}" title="Show or hide the SQL panel (C)">${DS_ICON.code}<span>SQL</span></button>
          <button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button></div>
        <form class="sq-form" hidden><label><span>${esc(C.edit_say || 'Change the SQL, then run it. The simulation is built again from what PostgreSQL does.')}</span><textarea class="sq-ed sm" spellcheck="false" autocomplete="off" autocapitalize="off" rows="${Math.min(12, P.sql.split('\n').length + 1)}">${esc(P.sql)}</textarea></label>
          <div class="al-fbtn"><button type="submit" class="btn-ink sm">Run</button><button type="button" class="btn sm" data-a="example">Back to the lesson's SQL</button></div></form>
        <p class="al-err ds-err" role="alert" hidden></p>
        <div class="al-canvas ds-canvas sq-canvas"><p class="sq-boot"><i class="sq-spin" aria-hidden="true"></i>${model ? 'Preparing the model…' : P.sql===C.sql && canRecord() ? 'Loading the lesson…' : 'Starting PostgreSQL in your browser…'}</p></div>
        <div class="ds-say"><div aria-live="polite" class="ds-said"><p class="ds-what"></p><p class="ds-why" hidden></p></div></div>
        <div class="ds-ctl"></div>
      </section>
      <aside class="ds-side" aria-label="SQL and what the database did">
        <section class="al-panel ds-codep" aria-label="SQL"><div class="ds-ltabs"><span class="sq-pt-h">The SQL</span><span class="spacer"></span><button type="button" class="ds-x" data-a="code" aria-label="Hide the SQL panel" title="Hide the SQL panel (C)">${DS_ICON.close}</button></div><pre class="al-code ds-code sq-code"></pre></section>
        <section class="al-panel" aria-label="What the database did"><div class="al-ph"><span id="sq-sideh">What the database did</span></div><dl class="ds-ctr sq-ctr"></dl><div class="sq-side-x"></div></section>
      </aside></div>`;
    P.badge();
    sqObserve(q('.sq-canvas'));
    host.querySelectorAll('[data-a]').forEach(b=> b.onclick = ()=> P.act(b.dataset.a));
    P.bar = lrSteps(q('.ds-ctl'), { restart:()=> P.act('first'), back:()=> P.act('back'), next:()=> P.act('fwd'), play:()=> P.act('play'), jump:k=>{ if(!P.run) return; P.stop(); P.go(k - 1); },
      name:k=>{ const st = P.run && P.run.steps[k - 1]; return st && st.label || ''; } });
    q('.sq-form').onsubmit = e=>{ e.preventDefault(); P.load(q('.sq-form textarea').value, true); };
    q('.sq-form textarea').addEventListener('input', ()=> P.warm(true));
    q('.sq-form textarea').onkeydown = e=>{ if((e.ctrlKey || e.metaKey) && e.key==='Enter'){ e.preventDefault(); P.load(e.target.value, true); } };
  };
  /* what the badge says: a teaching model, a recorded run of PostgreSQL, or PostgreSQL running now */
  P.badge = ()=>{
    const b = q('.sq-badge'); if(!b) return;
    const model = C.engine==='model';
    b.classList.toggle('rec', P.recorded);
    b.title = P.recorded ? (model ? 'Recorded from this lesson\'s teaching model of two sessions on PostgreSQL in the browser. Change the SQL and press Run to run it yourself.'
        : 'Every row, error and number here was recorded from PostgreSQL running in a browser. Change the SQL and press Run to run it live in yours.')
      : model ? 'PostgreSQL in the browser has one connection, so this lesson uses a teaching model of two sessions. Its rules follow PostgreSQL\'s documented behaviour.'
      : 'Every row, error and number on this stage came back from PostgreSQL running in your browser';
    b.innerHTML = model ? (P.recorded ? 'Teaching model · recorded run' : 'Teaching model') : P.recorded ? '<i></i>Recorded on real PostgreSQL' : '<i></i>Real PostgreSQL';
  };
  /* the engine: fetched when the learner opens "Your SQL", started when they type */
  P.warm = start=>{ (start ? sqlLabDb() : sqlLib()).catch(e=> console.warn('The database engine could not be prepared yet:', e && e.message)); };
  P.load = async (sql, user)=>{
    if(P.busy) return; P.busy = true; P.stop();
    const err = q('.ds-err'); err.hidden = true;
    try{
      const rec = !user && sql===C.sql && canRecord() ? await sqRecorded(C) : null;
      const run = rec || await SQL_SIMS[C.sim].build(C, sql);
      if(!P.alive) return;
      P.run = run; P.sql = sql; P.i = 0; P.recorded = !!rec; P.badge(); P.fit();
      if(user){ if(sql===C.sql) store.set('lr.sql.q.' + C.id, ''); else store.set('lr.sql.q.' + C.id, sql); }
      P.code(); P.counters(); P.go(0);
      if(user){ P.started = true; P.start(); }   /* LR2-EDU-008: the lesson's own run waits for Play */
    }catch(e){
      if(!P.alive) return;
      err.textContent = e && e.message || String(e); err.hidden = false;
      if(!P.run){ q('.sq-canvas').innerHTML = `<p class="sq-boot bad">${esc(e && e.message || e)}</p>`; if(!user && sql!==C.sql){ store.set('lr.sql.q.' + C.id, ''); P.busy = false; return P.load(C.sql); } }
    } finally { P.busy = false; }
  };
  /* the stage keeps the height of its tallest step, measured before the first one is drawn, so the caption and the
     controls under it stay put while the steps play (each step's tables are a different height) */
  P.fit = ()=>{
    const cv = q('.sq-canvas'); if(!cv || !P.run || !cv.clientWidth) return;
    if(lrFitOn(cv)){ cv.style.minHeight = ''; P.fitW = cv.clientWidth; return; }   /* the fitted stage keeps Next still (LR2-VIS-004) */
    const probe = document.createElement('div');
    probe.className = cv.className; probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;min-height:0;width:${cv.clientWidth}px`;
    cv.parentNode.appendChild(probe);
    let h = 0;
    P.run.steps.forEach(st=>{ probe.innerHTML = st.view; h = Math.max(h, probe.offsetHeight); });
    probe.remove();
    cv.style.minHeight = Math.ceil(h) + 'px'; P.fitW = cv.clientWidth;
  };
  P.code = ()=>{ q('.sq-code').innerHTML = P.sql.split('\n').map((t, j)=> `<div class="ln" data-ln="${j + 1}"><span class="n">${j + 1}</span><span>${sqHl(t) || ' '}</span></div>`).join(''); };
  P.counters = ()=>{ const head = $('#sq-sideh'); if(head) head.textContent = P.run.sideTitle || 'What the database did';
    q('.sq-ctr').innerHTML = P.run.counters.map(([k, t])=> `<div data-ck="${k}"><dt>${esc(t)}</dt><dd class="tnum" data-c="${k}">0</dd></div>`).join(''); };
  P.go = i=>{
    if(!P.alive || !P.run) return;
    const S = P.run.steps; P.i = Math.max(0, Math.min(S.length - 1, i));
    { const cv = q('.sq-canvas'); if(cv && cv.clientWidth && cv.clientWidth!==P.fitW) P.fit(); }
    const st = S[P.i], prev = S[P.i - 1], last = P.i===S.length - 1;
    dbMorph(q('.sq-canvas'), st.view);
    q('.ds-what').innerHTML = st.note;
    const wy = q('.ds-why'); wy.hidden = !st.why; wy.innerHTML = st.why ? `<span><b>Why</b> ${sqInline(st.why)}</span>` : '';
    q('.sq-code').querySelectorAll('.ln').forEach(l=> l.classList.toggle('active', (st.lines || []).includes(+l.dataset.ln)));
    host.querySelectorAll('[data-c]').forEach(d=>{ const k = d.dataset.c, v = st.c && st.c[k]!=null ? st.c[k] : 0, was = prev && prev.c ? prev.c[k] || 0 : 0, before = d.textContent;
      d.textContent = typeof v==='number' ? v.toLocaleString('en-US') : v; const row = d.closest('[data-ck]'); if(row) row.classList.toggle('chg', v!==was);
      if(before!==d.textContent && before!=='' && !dsReduce()) d.animate([{transform:'translateY(-5px)', color:'var(--ref)'}, {transform:'none'}], {duration:340, easing:DS_EASE}); });
    q('.sq-side-x').innerHTML = st.side || P.run.side || '';
    const now = $('#sq-now'); if(now) now.innerHTML = `<p class="ds-now-h"><span>Why this step</span><span class="tnum">${P.i + 1} of ${S.length}</span></p><p class="ds-now-w">${st.note}</p>`;
    if(last && !sqDone(C.id)) sqSave(C.id, p=>{ p.watched = 1; });
    P.sync();
  };
  P.sync = ()=>{ if(!P.bar || !P.run) return; const S = P.run.steps, st = S[P.i];
    P.bar.sync({k:P.i + 1, n:S.length, playing:P.play, title: st && st.label ? `<code>${esc(st.label.length > 48 ? st.label.slice(0, 46) + '…' : st.label)}</code>` : ''}); };
  P.start = ()=>{
    if(!P.run) return;
    if(P.i >= P.run.steps.length - 1) P.go(0);
    P.play = true; P.sync();
    const dwell = ()=> Math.max(1300, Math.min(3200, 900 + String(P.run.steps[P.i].note || '').replace(/<[^>]+>/g, '').length * 22));
    const tick = ()=>{ if(!P.play || !P.alive || !host.isConnected) return; if(P.i >= P.run.steps.length - 1){ P.stop(); P.sync(); return; } P.go(P.i + 1); P.timer = setTimeout(tick, dwell()); };
    P.timer = setTimeout(tick, dwell());
  };
  P.act = a=>{
    if(!P.run && !['edit', 'code', 'focus', 'full', 'example'].includes(a)) return;
    if(a==='first'){ P.stop(); P.go(0); }
    else if(a==='back'){ P.stop(); P.go(P.i - 1); }
    else if(a==='fwd'){ P.stop(); P.go(P.i + 1); }
    else if(a==='next'){ P.stop(); P.go(P.i >= P.run.steps.length - 1 ? 0 : P.i + 1); }
    else if(a==='last'){ P.stop(); P.go(P.run.steps.length - 1); }
    else if(a==='restart'){ P.stop(); P.go(0); P.start(); }
    else if(a==='play'){ if(P.play){ P.stop(); P.sync(); } else P.start(); }
    else if(a==='edit'){ const f = q('.sq-form'), b = q('[data-a="edit"]'); f.hidden = !f.hidden; b.setAttribute('aria-expanded', !f.hidden); if(!f.hidden){ f.querySelector('textarea').focus(); P.warm(false); } }
    else if(a==='example'){ q('.sq-form textarea').value = C.sql; P.load(C.sql, true); }
    else if(a==='focus') sqFocus(!sqx.focus);
    else if(a==='code'){ const hide = !dsCodeHidden(); store.set('lr.dsa.code', hide ? 'hide' : 'show'); q('.ds-ws').classList.toggle('noside', hide); q('.ds-stage-top [data-a="code"]').setAttribute('aria-pressed', !hide); if(P.run) P.go(P.i); }
    else if(a==='full'){ const el = q('.ds-stage'); if(document.fullscreenElement) document.exitFullscreen(); else if(el.requestFullscreen) el.requestFullscreen().catch(e=> console.warn('Full screen was refused:', e && e.message)); }
  };
  host.onkeydown = e=>{
    if(e.target.closest('textarea, input')) return;
    const k = {ArrowRight:'fwd', ArrowLeft:'back', Home:'first', End:'last', ' ':'play', f:'focus', F:'focus', c:'code', C:'code'}[e.key];
    if(k){ e.preventDefault(); P.act(k); }
  };
  host.tabIndex = -1;
  P.shell();
  P.load(P.sql);
  return P;
}
/* light SQL highlighting for the side panel */
export const SQ_KW = /\b(SELECT|FROM|WHERE|AND|OR|NOT|IN|IS|NULL|AS|ON|JOIN|LEFT|RIGHT|FULL|OUTER|INNER|CROSS|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|DISTINCT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|PRIMARY|KEY|REFERENCES|FOREIGN|UNIQUE|CHECK|DEFAULT|CONSTRAINT|INDEX|DROP|ALTER|ADD|COLUMN|BEGIN|COMMIT|ROLLBACK|WITH|RECURSIVE|UNION|ALL|EXISTS|CASE|WHEN|THEN|ELSE|END|OVER|PARTITION|ASC|DESC|NULLS|FIRST|LAST|BETWEEN|LIKE|ILIKE|COALESCE|SCHEMA|RETURNING|TRUE|FALSE|EXPLAIN|ANALYZE|USING|CASCADE|ROWS|PRECEDING|FOLLOWING|CURRENT|ROW|UNBOUNDED|INTERSECT|EXCEPT|LATERAL|INTEGER|TEXT|NUMERIC|DATE|BOOLEAN|SERIAL|VARCHAR|TIMESTAMP|SMALLINT|BIGINT|CHAR)\b/gi;
export function sqHl(t){
  const parts = []; let rest = t;
  const cm = rest.indexOf('--'); let tail = '';
  if(cm >= 0 && (rest.slice(0, cm).split("'").length % 2===1)){ tail = `<span class="c">${esc(rest.slice(cm))}</span>`; rest = rest.slice(0, cm); }
  rest.split(/('(?:[^']|'')*')/).forEach((seg, i)=>{ if(i % 2) parts.push(`<span class="s">${esc(seg)}</span>`); else parts.push(esc(seg).replace(SQ_KW, m=> `<span class="k">${m}</span>`).replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="m">$1</span>')); });
  return parts.join('') + tail;
}
