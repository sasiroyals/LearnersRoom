/* 42b-nosql-practice.js: NoSQL practice problems (#/nosql/practice, #/nosql/practice/<id>).

   Each problem is written for one console of the Playground (MongoDB, Redis or DynamoDB) and judged on the same
   models: the learner's commands and the reference solution both run from the starting data, then again on a changed
   copy of it (other values, a few more records; see npMongo/npRedis/npDdb in 42a-nosql-play.js). Both runs must agree,
   so an answer that copies values it saw can't pass.

   judge = "result": the last read (find, aggregate, GET, query…) must return the same thing. Order counts only when
                     the solution's last read fixes an order (a sort, a sorted set, a query on a sort key).
   judge = "state":  everything stored afterwards must match: documents and index keys, Redis keys with their values
                     and expiry, DynamoDB items.
   limits:           rules about how the answer reads, checked on the learner's last read: stage = "IXSCAN" (an index
                     must be used), max_docs (documents examined), no_sort (no in-memory sort), op = "query" (no scan), max_scanned (items read). */
import { $, esc, store } from './00-core.js';
import { mode, setMode } from './00d-modes.js';
import { routeSync } from './16-router.js';
import { DS_ICON } from './20k-kit.js';
import { dbMorph } from './39-db-fx.js';
import { nqCanon } from './40-nosql-0-doc.js';
import { NQ_ENGINES } from './41-nosql-0-kit.js';
import { NQ_LES, nq, nqOpen, renderNosql } from './42-nosql-page.js';
import { NP_FRESH, NP_VIEW, npExec, npOutHtml, npPlain } from './42a-nosql-play.js';
import { NOSQL_DATA as NQ } from './gen/nosql.NOSQL_DATA.js';
export const nqp = { lvl:'all', eng:'all', only:false, out:null, verdict:null, hints:0, show:false, hl:null, db:null };
export const NQP_LV = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
export const NQP_ENG = {mongo:'MongoDB', redis:'Redis', ddb:'DynamoDB'};
export const NQP_TWEAK = {mongo:'other prices, stock and statuses, one more product and one more order', redis:'other values, one more user, set member and leaderboard score', ddb:'three more orders and one changed order'};
(NQ.problems || []).forEach((p, i)=> p.n = i + 1);
export const nqpById = id => (NQ.problems || []).find(p=> p.id===id);
export function nqpState(){ try{ return JSON.parse(store.get('lr.nosql.prob') || '{}'); }catch(e){ return {}; } }
export function nqpSave(id, patch){ const s = nqpState(); s[id] = Object.assign(s[id] || {}, patch); store.set('lr.nosql.prob', JSON.stringify(s)); }

/* ---------- judging ---------- */
export const nqpCanon = v => JSON.stringify(nqCanon(npPlain(v)));
export function nqpDump(e, db){
  if(e==='mongo') return [...db.colls.entries()].sort((a, b)=> a[0] < b[0] ? -1 : 1).map(([n, c])=> [n, c.docs.map(d=> nqpCanon(d)).sort(), c.indexes.map(ix=> JSON.stringify([ix.key, !!ix.unique])).sort()]);
  if(e==='redis'){ const r = db.r; return [...r.db.keys()].filter(k=> !r.expired(r.db.get(k))).sort().map(k=>{ const x = r.db.get(k);
    const v = x.type==='set' ? [...x.v].sort() : x.type==='hash' ? [...x.v].sort((a, b)=> a[0] < b[0] ? -1 : 1) : x.type==='zset' ? [...x.v].sort((a, b)=> a[0] < b[0] ? -1 : 1) : x.v;
    return [k, x.type, v, x.exp ? Math.ceil((x.exp - r.now)/1000) : -1]; }); }
  return [...db.t.items.values()].map(it=> nqpCanon(it)).sort();
}
export const nqpLastRead = outs => [...outs].reverse().find(r=> r.stats && r.stats.read && !r.err);
export function nqpRun(p, src, tw){
  const db = NP_FRESH[p.engine](tw); if(p.setup) npExec(p.engine, db, p.setup);
  const outs = npExec(p.engine, db, src); return {db, outs};
}
export function nqpSame(p, a, b){
  if(p.judge==='state') return JSON.stringify(nqpDump(p.engine, a.db))===JSON.stringify(nqpDump(p.engine, b.db));
  const x = nqpLastRead(a.outs), y = nqpLastRead(b.outs); if(!x || !y) return false;
  const ord = y.stats.ordered || p.ordered;
  const norm = v => Array.isArray(v) && !ord ? v.map(nqpCanon).sort().join('\n') : nqpCanon(v);
  return norm(x.val)===norm(y.val);
}
/* check one answer; returns {ok, why, at:'visible'|'changed'|'limits'|'error', mine, want} */
export function nqpJudge(p, src){
  const res = [];
  for(const tw of [false, true]){
    const mine = nqpRun(p, src, tw), want = nqpRun(p, p.solution, tw);
    if(!tw) res.push(mine, want);
    const bad = mine.outs.find(r=> r.err);
    if(bad) return {ok:false, at:'error', why:`Line "${bad.st.slice(0, 60)}" gave an error, so the answer stops there.`, mine:mine.outs, want:want.outs};
    if(!mine.outs.length) return {ok:false, at:'error', why:'There is nothing to run yet.', mine:[], want:want.outs};
    if(p.judge!=='state' && !nqpLastRead(mine.outs)) return {ok:false, at:'error', why:'Your commands never read anything back. End with the read that answers the question.', mine:mine.outs, want:want.outs};
    if(!nqpSame(p, mine, want)) return tw
      ? {ok:false, at:'changed', why:`Right on the data you see, but wrong on a changed copy (${NQP_TWEAK[p.engine]}). Your commands probably depend on exact values you saw; express the rule instead.`, mine:res[0].outs, want:res[1].outs}
      : {ok:false, at:'visible', why: p.judge==='state' ? 'What is stored afterwards is not what the task asks for.' : 'Your last read does not return what the task asks for.', mine:mine.outs, want:want.outs, db:mine.db, wdb:want.db};
  }
  const L = p.limits;
  if(L){ const r = nqpLastRead(res[0].outs), s = r && r.stats || {}, why = [];
    if(L.stage && s.stage!==L.stage) why.push(L.stage==='IXSCAN' ? `the query must use an index, and it ran as ${s.stage || 'something else'}` : `the plan must be ${L.stage}`);
    if(L.max_docs!=null && s.docs > L.max_docs) why.push(`it examined ${s.docs} documents; at most ${L.max_docs} are allowed`);
    if(L.no_sort && s.sort) why.push('the results were sorted in memory afterwards; the index should hand them over already in order');
    if(L.op && s.op!==L.op) why.push(`it must be a ${L.op}, not a ${s.op || 'different call'}`);
    if(L.max_scanned!=null && s.scanned > L.max_scanned) why.push(`it read ${s.scanned} items; at most ${L.max_scanned} are allowed`);
    if(why.length) return {ok:false, at:'limits', why:'The answer is right, but ' + why.join('; ') + '.', mine:res[0].outs, want:res[1].outs};
  }
  return {ok:true, why:`Correct on the data you see and on a changed copy (${NQP_TWEAK[p.engine]}).`, mine:res[0].outs, want:res[1].outs};
}

/* ---------- the list ---------- */
export function nqPracticeRender(host){
  const P = NQ.problems || [], st = nqpState(), solved = P.filter(p=> st[p.id] && st[p.id].solved).length;
  const list = P.filter(p=> (nqp.lvl==='all' || p.level===nqp.lvl) && (nqp.eng==='all' || p.engine===nqp.eng) && (!nqp.only || !(st[p.id] && st[p.id].solved)));
  const seg = (k, opts, cur)=> `<div class="seg nqp-seg" role="radiogroup" aria-label="${k}">${opts.map(([v, t])=> `<button type="button" role="radio" data-f="${k}" data-v="${v}" aria-checked="${cur===v}" aria-selected="${cur===v}">${t}</button>`).join('')}</div>`;
  host.innerHTML = `<div class="nqp">
    <p class="nqp-lede">${P.length} problems on the Playground's shop data. Your commands run on the same models, from the starting data, and are checked twice: on the data you see and on a changed copy. ${solved ? `<b>${solved} solved.</b>` : ''}</p>
    <div class="nqp-filters">${seg('lvl', [['all', 'All levels'], ...NQP_LV], nqp.lvl)}${seg('eng', [['all', 'All'], ...Object.entries(NQP_ENG)], nqp.eng)}
      <label class="nqp-only"><input type="checkbox" id="nqp-only" ${nqp.only ? 'checked' : ''}> Unsolved only</label></div>
    ${NQP_LV.map(([k, t])=>{ const ps = list.filter(p=> p.level===k); if(!ps.length) return '';
      const all = P.filter(p=> p.level===k), done = all.filter(p=> st[p.id] && st[p.id].solved).length;
      return `<section class="nqp-g"><h2>${t} <small>${done} of ${all.length} solved</small></h2><ol class="nqp-list">${ps.map(p=>{ const s = st[p.id] || {};
        return `<li><button type="button" class="nqp-item${s.solved ? ' done' : ''}" data-nqp="${p.id}"><span class="n tnum">${p.n}</span><span class="t">${esc(p.title)}</span><span class="e e-${p.engine}">${NQP_ENG[p.engine]}</span><span class="s">${s.solved ? 'Solved' : s.tried ? 'Tried' : ''}</span></button></li>`; }).join('')}</ol></section>`; }).join('') || '<p class="nqp-none">No problems match these filters.</p>'}
  </div>`;
  host.querySelectorAll('[data-f]').forEach(b=> b.onclick = ()=>{ nqp[b.dataset.f] = b.dataset.v; nqPracticeRender(host); });
  $('#nqp-only').onchange = e=>{ nqp.only = e.target.checked; nqPracticeRender(host); };
  host.querySelectorAll('[data-nqp]').forEach(b=> b.onclick = ()=> nqOpenProblem(b.dataset.nqp));
}
export function nqOpenProblem(id){ if(!nqpById(id)) return; nq.tab = 'practice'; nq.prob = id; nq.id = null; nqp.out = null; nqp.verdict = null; nqp.hints = 0; nqp.show = false; nqp.hl = null; nqp.db = null;
  if(mode!=='nosql') setMode('nosql'); else { renderNosql(); routeSync(); } scrollTo(0, 0); }

/* ---------- one problem ---------- */
export const nqpEdKey = p => 'lr.nosql.prob.ed.' + p.id;
export function nqRenderProblem(){
  const box = $('#nosql'), p = nqpById(nq.prob); if(!box) return;
  if(!p){ nq.prob = null; return renderNosql(); }
  const P = NQ.problems, i = P.indexOf(p), prev = P[i - 1], next = P[i + 1], st = nqpState()[p.id] || {};
  const lessons = (p.lessons || []).filter(id=> NQ_LES[id]);
  box.innerHTML = `<div class="lr-subbar nq-hubbar"><button type="button" class="link-btn" id="nqp-back">← All NoSQL problems</button><span class="spacer"></span>
      ${prev ? `<button type="button" class="btn sm" data-go="${prev.id}">Previous</button>` : ''}${next ? `<button type="button" class="btn sm" data-go="${next.id}">Next problem</button>` : ''}</div>
    <div class="ds-in nqp-page">
      <aside class="nqp-brief" aria-label="The task">
        <p class="nqp-meta"><span class="tnum">#${p.n}</span><span class="lv lv-${p.level}">${esc(p.level)}</span><span class="e e-${p.engine}">${NQP_ENG[p.engine]}</span>${st.solved ? '<span class="ok">Solved</span>' : ''}</p>
        <h1>${esc(p.title)}</h1>
        <p class="nqp-prompt">${esc(p.prompt)}</p>
        ${p.limits ? `<p class="nqp-rule"><b>Rule:</b> ${esc(nqpRule(p.limits))}</p>` : ''}
        <p class="nqp-how">${p.judge==='state' ? 'Checked by comparing everything stored after your commands with the expected result.' : 'Checked by comparing what your last read returns with the expected result.'} ${p.setup ? 'Before your commands, this runs: <code>' + esc(p.setup) + '</code>' : ''}</p>
        <section class="nqp-hints">${(p.hints || []).slice(0, nqp.hints).map((h, k)=> `<p><b>Hint ${k + 1}.</b> ${esc(h)}</p>`).join('')}
          ${nqp.hints < (p.hints || []).length ? `<button type="button" class="btn sm" id="nqp-hint">Show ${nqp.hints ? 'another' : 'a'} hint</button>` : ''}</section>
        <section class="nqp-ans">${nqp.show || st.solved ? `<b>One answer</b><pre class="nq-code"><code>${esc(p.solution.trim())}</code></pre><p>${esc(p.explain)}</p>` : `<button type="button" class="link-btn" id="nqp-show">Show the answer</button>`}</section>
        ${lessons.length ? `<section class="nqp-les"><b>Lessons behind it</b><ul>${lessons.map(id=> `<li><button type="button" class="link-btn inline" data-les="${id}">${esc(NQ_LES[id].title)}</button></li>`).join('')}</ul></section>` : ''}
      </aside>
      <section class="nqp-work" aria-label="Your answer">
        <div class="np-bar">
          <button type="button" class="btn sm" id="nqp-run" title="Run from the starting data (Ctrl+Enter)">${DS_ICON.play}<span>Run</span></button>
          <button type="button" class="btn-ink sm" id="nqp-sub" title="Check on the data you see and on a changed copy (Ctrl+Shift+Enter)">Submit</button>
          <span class="spacer"></span><span class="nq-model" tabindex="0">${esc(NQ_ENGINES[{mongo:'doc', redis:'redis', ddb:'ddb'}[p.engine]].name)}<span class="nq-model-tip" role="tooltip">${esc(NQ_ENGINES[{mongo:'doc', redis:'redis', ddb:'ddb'}[p.engine]].real)}</span></span>
        </div>
        <textarea class="sq-ed np-ed" id="nqp-ed" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your ${NQP_ENG[p.engine]} commands">${esc(store.get(nqpEdKey(p)) || p.starter || '')}</textarea>
        <p class="nqp-note">Every run starts from the starting data, so you can run as often as you like.</p>
        <div id="nqp-verdict" aria-live="polite"></div>
        <div class="nqp-split"><div class="np-out" id="nqp-out"></div>
          <section class="np-side nqp-side"><header><b>What's stored after your run</b></header><div class="np-state" id="nqp-state"></div></section></div>
      </section>
    </div>`;
  const ed = $('#nqp-ed');
  ed.oninput = ()=> store.set(nqpEdKey(p), ed.value);
  ed.onkeydown = ev=>{ if((ev.ctrlKey || ev.metaKey) && ev.key==='Enter'){ ev.preventDefault(); ev.shiftKey ? nqpSubmit(p) : nqpRunIt(p); }
    else if(ev.key==='Tab' && !ev.shiftKey){ ev.preventDefault(); const s = ed.selectionStart; ed.setRangeText('  ', s, ed.selectionEnd, 'end'); ed.dispatchEvent(new Event('input')); } };
  $('#nqp-back').onclick = ()=>{ nq.prob = null; renderNosql(); routeSync(); };
  box.querySelectorAll('[data-go]').forEach(b=> b.onclick = ()=> nqOpenProblem(b.dataset.go));
  box.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=> nqOpen(b.dataset.les));
  $('#nqp-run').onclick = ()=> nqpRunIt(p);
  $('#nqp-sub').onclick = ()=> nqpSubmit(p);
  const h = $('#nqp-hint'); if(h) h.onclick = ()=>{ nqp.hints++; nqRenderProblem(); };
  const sh = $('#nqp-show'); if(sh) sh.onclick = ()=>{ nqp.show = true; nqpSave(p.id, {peeked:true}); nqRenderProblem(); };
  nqpDraw(p);
}
export function nqpRule(L){ const r = [];
  if(L.stage==='IXSCAN') r.push('the final query must use an index (IXSCAN)'); if(L.max_docs!=null) r.push(`examine at most ${L.max_docs} document${L.max_docs===1 ? '' : 's'}`); if(L.no_sort) r.push('no sorting in memory afterwards');
  if(L.op) r.push(`use ${L.op}, not scan`); if(L.max_scanned!=null) r.push(`read at most ${L.max_scanned} item${L.max_scanned===1 ? '' : 's'}`);
  return r.join('; ') + '.'; }
export function nqpRunIt(p){
  const src = $('#nqp-ed').value, r = nqpRun(p, src, false);
  nqp.out = r.outs; nqp.db = r.db; nqp.hl = null; r.outs.forEach(o=>{ if(o.H) nqp.hl = o.H; });
  if(!r.outs.length) nqp.out = [{st:'', reply:'', say:'Nothing to run yet: type your commands above.', err:true}];
  nqp.verdict = null; nqpSave(p.id, {tried:true}); nqpDraw(p, true);
}
export function nqpSubmit(p){
  const v = nqpJudge(p, $('#nqp-ed').value);
  nqp.verdict = v; nqp.out = v.mine; const r = nqpRun(p, $('#nqp-ed').value, false); nqp.db = r.db; nqp.hl = null; r.outs.forEach(o=>{ if(o.H) nqp.hl = o.H; });
  nqpSave(p.id, v.ok ? {tried:true, solved:true, at:Date.now()} : {tried:true});
  if(v.ok && !nqp.show){ nqRenderProblem(); return; }
  nqpDraw(p, true);
}
export function nqpDraw(p, anim){
  const out = $('#nqp-out'), vd = $('#nqp-verdict'), stEl = $('#nqp-state'); if(!out) return;
  const v = nqp.verdict;
  vd.innerHTML = v ? `<div class="nqp-v ${v.ok ? 'ok' : 'bad'}"><b>${v.ok ? 'Solved.' : v.at==='limits' ? 'Almost.' : 'Not yet.'}</b> ${esc(v.why)}
      ${!v.ok && v.at==='visible' && p.judge!=='state' ? `<details><summary>Compare with the expected result</summary><div class="nqp-cmp"><div><b>Expected</b><pre>${esc((nqpLastRead(v.want) || {}).reply || '')}</pre></div><div><b>Yours</b><pre>${esc((nqpLastRead(v.mine) || {}).reply || '(no read)')}</pre></div></div></details>` : ''}
      ${!v.ok && v.at==='visible' && p.judge==='state' && v.wdb ? `<details><summary>Show what should be stored</summary><div class="np-state">${NP_VIEW[p.engine](v.wdb, null)}</div></details>` : ''}</div>` : '';
  out.innerHTML = nqp.out ? npOutHtml(nqp.out, p.engine) : `<p class="np-empty">Run shows what your commands return. Submit checks them.</p>`;
  const db = nqp.db || (()=>{ const d = NP_FRESH[p.engine](false); if(p.setup) npExec(p.engine, d, p.setup); return d; })();
  const html = NP_VIEW[p.engine](db, nqp.hl);
  if(anim && typeof dbMorph==='function') dbMorph(stEl, html); else stEl.innerHTML = html;
}
window.LR_NOSQL_PRACTICE = { problems:NQ.problems || [], judge:nqpJudge, run:nqpRun, dump:nqpDump };
