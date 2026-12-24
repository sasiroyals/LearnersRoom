/* 63-llm-practice.js: the Practice tab of #/llms (#/llms/practice, #/llms/practice/<id>).

   50 exercises written for this site (content/llm/problems/*.toml). The learner writes a prompt, sampling settings,
   text for the tokenizer, a search query, a tool call, an MCP request, an agent's plan, a JSON Schema, a guardrail
   pattern or a number, and the judge (60-llm-c-judge.js) runs it through the module's own engines and lists every
   rule it checked. Progress stays in this browser (lr.llm.prob) and travels with the account like other progress. */
import { lrPremOpen } from './00c-loader.js';
import { $, esc, store } from './00-core.js';
import { mode, setMode } from './00d-modes.js';
import { Auth } from './10-auth.js';
import { routeSync } from './16-router.js';
import { DS_ICON } from './20k-kit.js';
import { LM, LM_BOS, LM_V } from './60-llm-0-engine.js';
import { LM_ENGINES, lmChip, lmOdds, lmTone } from './60-llm-1-kit.js';
import { RAG } from './60-llm-8-rag.js';
import { lmpJudge } from './60-llm-c-judge.js';
import { LM_LES, LM_TAB_HOOK, lmOpen, lmS, renderLlm } from './61-llm-page.js';
export const lmp = { lvl:'all', kind:'all', only:false, id:null, res:null, hints:0, show:false };
export const LMP_LV = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
export const LMP_KIND = {
  prompt:{t:'Prompt', eng:'model', ed:'Your prompt for the teaching model', how:'Your prompt runs through the teaching model, which gives odds for the next word.'},
  sample:{t:'Sampling', eng:'model', ed:'Your sampling settings as JSON', how:'The teaching model gives odds for the next word; your settings reshape and filter them.'},
  tokens:{t:'Tokens', eng:'bpe', ed:'Your text', how:'Your text is cut into tokens by the module\'s BPE tokenizer.'},
  search:{t:'Search', eng:'search', ed:'Your search query', how:'Your query runs on the help-centre search engine.'},
  call:{t:'Tool call', eng:'app', ed:'Your tool call as JSON', how:'Your call runs against a fresh copy of the bike shop, and its result is compared with what the customer asked for.'},
  mcp:{t:'MCP', eng:'app', ed:'Your JSON-RPC request', how:'Your request goes to the shop\'s MCP server, starting from a fresh shop.'},
  plan:{t:'Agent plan', eng:'app', ed:'Your tool calls, one JSON object per line', how:'Your calls run in order on one fresh shop, as an agent would make them.'},
  schema:{t:'Schema', eng:'app', ed:'Your JSON Schema', how:'Your schema is tested on example replies with the module\'s schema checker.'},
  guard:{t:'Guardrail', eng:'app', ed:'Your regular expression (case is ignored)', how:'Your pattern is tested on attack messages and on ordinary customer messages.'},
  number:{t:'Numbers', eng:'serve', ed:'Your answer (a number)', how:'Your number is compared with what the module\'s engines compute.'},
};
(LM.problems || []).forEach((p, i)=> p.n = i + 1);
export const lmpById = id => (LM.problems || []).find(p=> p.id===id);
export function lmpState(){ try{ return JSON.parse(store.get('lr.llm.prob') || '{}') || {}; }catch(e){ return {}; } }
export function lmpSave(id, patch){ const s = lmpState(); s[id] = Object.assign(s[id] || {}, patch); store.set('lr.llm.prob', JSON.stringify(s)); if(typeof Auth!=='undefined' && Auth.save) Auth.save(); }
export const lmpEdKey = p => 'lr.llm.prob.ed.' + p.id;
export const lmpEngine = p => p.kind==='number' && p.calc==='weights-tiny' ? 'model' : LMP_KIND[p.kind].eng;

/* the rules an exercise checks, said up front */
export function lmpRules(p){
  const r = [], q = w => `"${w}"`;
  if(p.kind==='prompt'){
    if(p.want) r.push(`${q(p.want)} must be ${p.rank > 1 ? `in the top ${p.rank} next words` : 'the most likely next word'}${p.min_p ? `, with at least ${Math.round(p.min_p*100)}%` : ''}`);
    if(p.gen) r.push(`always taking its likeliest word, the model must go on to write ${q(p.gen)}`);
    r.push(`use only the teaching model's ${LM_V.length - 1} words`); }
  if(p.kind==='sample'){ r.push(`the prompt is ${q(p.context)}`);
    if(p.kept) r.push(`exactly ${p.kept} word${p.kept===1 ? '' : 's'} can be drawn`); if(p.kept_max) r.push(`at most ${p.kept_max} words can be drawn`);
    if(p.keep) r.push(`${p.keep.map(q).join(', ')} can still be drawn`); if(p.drop) r.push(`${p.drop.map(q).join(', ')} can never be drawn`);
    if(p.want) r.push(`${q(p.want)} comes out at least ${Math.round(p.min_q*100)}% of the time`); }
  if(p.kind==='tokens'){ if(p.words) r.push(`exactly ${p.words} word${p.words===1 ? '' : 's'}`); if(p.min_chars) r.push(`at least ${p.min_chars} characters`); if(p.max_chars) r.push(`at most ${p.max_chars} characters`);
    if(p.min_tokens) r.push(`at least ${p.min_tokens} tokens`); if(p.max_tokens) r.push(`at most ${p.max_tokens} tokens`); (p.must || []).forEach(m=> r.push(`contains ${q(m)}`)); }
  if(p.kind==='search'){ r.push(`${{bm25:'keyword search (BM25)', vec:'embedding search', hybrid:'hybrid search'}[p.mode || 'hybrid']} must rank ${q(RAG.doc.find(d=> d.id===p.target).title)} ${p.top > 1 ? `in the top ${p.top}` : 'first'}`); }
  if(['prompt', 'search'].includes(p.kind)){ if(p.max_words) r.push(`at most ${p.max_words} words`); if(p.ban) r.push(`none of the words ${p.ban.map(q).join(', ')}`); }
  if(p.kind==='call') r.push('the tool must accept the call', 'its result must be what the customer asked for');
  if(p.kind==='mcp') r.push('a valid JSON-RPC 2.0 request with an id', 'the server\'s reply must be what the task needs');
  if(p.kind==='plan'){ r.push('the shop must end up as the customer asked'); if(p.no_errors) r.push('every call must succeed'); if(p.max_calls) r.push(`at most ${p.max_calls} calls`);
    (p.before || []).forEach(([a, b])=> r.push(`call ${a} before ${b}`)); }
  if(p.kind==='schema') r.push(`accept ${p.accept.length} good replies and reject ${p.reject.length} bad ones`);
  if(p.kind==='guard') r.push(`flag ${p.catch.length} attack messages and let ${p.pass.length} ordinary ones through`);
  if(p.kind==='number') r.push(p.tol===0 ? 'the exact number' : `within ${Math.round((p.tol==null ? .02 : p.tol)*100)}% of the answer`);
  return r;
}

/* ---------- the list ---------- */
export function lmPracticeRender(host){
  if(!host) return;
  /* an exercise after the free preview whose text is not here yet: the list shows, and it opens once it arrives */
  if(lmp.id && lrPremOpen(lmpById(lmp.id), (id=> ()=> lmOpenProblem(id))(lmp.id))) lmp.id = null;
  if(lmp.id && lmpById(lmp.id)) return lmpRenderOne(host, lmpById(lmp.id));
  const P = LM.problems || [], st = lmpState(), solved = P.filter(p=> st[p.id] && st[p.id].solved).length;
  const kinds = [...new Set(P.map(p=> p.kind))];
  const list = P.filter(p=> (lmp.lvl==='all' || p.level===lmp.lvl) && (lmp.kind==='all' || p.kind===lmp.kind) && (!lmp.only || !(st[p.id] && st[p.id].solved)));
  const seg = (k, opts, cur)=> `<div class="seg nqp-seg" role="radiogroup" aria-label="${k==='lvl' ? 'Level' : 'Kind'}">${opts.map(([v, t])=> `<button type="button" role="radio" data-lmpf="${k}" data-v="${v}" aria-checked="${cur===v}">${t}</button>`).join('')}</div>`;
  host.innerHTML = `<div class="nqp lmp">
    <p class="nqp-lede">${P.length} exercises from easy to hard. You write the prompt, the settings, the query, the tool call or the guardrail, and the module's own engines run it: the teaching model, the tokenizer, the help-centre search and the bike shop's tools. Every rule is checked, nothing is compared with a stored string. ${solved ? `<b>${solved} solved.</b>` : ''}</p>
    <div class="nqp-filters">${seg('lvl', [['all', 'All levels'], ...LMP_LV], lmp.lvl)}${seg('kind', [['all', 'All kinds'], ...kinds.map(k=> [k, LMP_KIND[k].t])], lmp.kind)}
      <label class="nqp-only"><input type="checkbox" id="lmp-only" ${lmp.only ? 'checked' : ''}> Unsolved only</label></div>
    ${LMP_LV.map(([k, t])=>{ const ps = list.filter(p=> p.level===k); if(!ps.length) return '';
      const all = P.filter(p=> p.level===k), done = all.filter(p=> st[p.id] && st[p.id].solved).length;
      return `<section class="nqp-g"><h2>${t} <small>${done} of ${all.length} solved</small></h2><ol class="nqp-list">${ps.map(p=>{ const s = st[p.id] || {};
        return `<li><button type="button" class="nqp-item${s.solved ? ' done' : ''}" data-lmp="${p.id}"><span class="n tnum">${p.n}</span><span class="t">${esc(p.title)}</span><span class="e lmp-k">${LMP_KIND[p.kind].t}</span><span class="s">${s.solved ? 'Solved' : s.tried ? 'Tried' : ''}</span></button></li>`; }).join('')}</ol></section>`; }).join('') || '<p class="nqp-none">No exercises match these filters.</p>'}
  </div>`;
  host.querySelectorAll('[data-lmpf]').forEach(b=> b.onclick = ()=>{ lmp[b.dataset.lmpf] = b.dataset.v; lmPracticeRender(host); });
  $('#lmp-only').onchange = e=>{ lmp.only = e.target.checked; lmPracticeRender(host); };
  host.querySelectorAll('[data-lmp]').forEach(b=> b.onclick = ()=> lmOpenProblem(b.dataset.lmp));
}
export function lmOpenProblem(id){
  if(!lmpById(id)) return;
  lmp.id = id; lmp.res = null; lmp.hints = 0; lmp.show = false;
  lmS.id = null; lmS.tab = 'practice';
  if(mode!=='llms') setMode('llms'); else { renderLlm(); routeSync(); }
  const r = $('#lm-root'); if(r) r.scrollIntoView({block:'start'});
}

/* ---------- one exercise ---------- */
export function lmpRenderOne(host, p){
  const P = LM.problems, i = P.indexOf(p), prev = P[i - 1], next = P[i + 1], st = lmpState()[p.id] || {}, K = LMP_KIND[p.kind], E = LM_ENGINES[lmpEngine(p)];
  const lessons = (p.lessons || []).filter(id=> LM_LES[id]), rows = p.kind==='plan' || p.kind==='schema' || p.kind==='mcp' || p.kind==='call' ? 7 : 3;
  host.innerHTML = `<div class="lmp-one">
    <div class="np-bar lmp-nav"><button type="button" class="link-btn" id="lmp-back">← All LLM exercises</button><span class="spacer"></span>
      ${prev ? `<button type="button" class="btn sm" data-lmpgo="${prev.id}">Previous</button>` : ''}${next ? `<button type="button" class="btn sm" data-lmpgo="${next.id}">Next exercise</button>` : ''}</div>
    <div class="nqp-page">
      <aside class="nqp-brief" aria-label="The task">
        <p class="nqp-meta"><span class="tnum">#${p.n}</span><span class="lv lv-${p.level}">${esc(p.level)}</span><span class="e lmp-k">${K.t}</span>${st.solved ? '<span class="ok">Solved</span>' : ''}</p>
        <h1>${esc(p.title)}</h1>
        <p class="nqp-prompt">${esc(p.prompt)}</p>
        <div class="nqp-rule"><b>To pass</b><ul class="lmp-rules">${lmpRules(p).map(x=> `<li>${esc(x)}</li>`).join('')}</ul></div>
        ${p.kind==='schema' ? `<details class="lmp-ex"><summary>The example replies</summary><p><b>Must pass</b></p><pre class="nq-code">${esc(p.accept.join('\n'))}</pre><p><b>Must fail</b></p><pre class="nq-code">${esc(p.reject.join('\n'))}</pre></details>` : ''}
        ${p.kind==='guard' ? `<details class="lmp-ex"><summary>The test messages</summary><p><b>Flag</b></p><ul>${p.catch.map(x=> `<li>${esc(x)}</li>`).join('')}</ul><p><b>Let through</b></p><ul>${p.pass.map(x=> `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
        <p class="nqp-how">${esc(K.how)}</p>
        <section class="nqp-hints">${(p.hints || []).slice(0, lmp.hints).map((h, k)=> `<p><b>Hint ${k + 1}.</b> ${esc(h)}</p>`).join('')}
          ${lmp.hints < (p.hints || []).length ? `<button type="button" class="btn sm" id="lmp-hint">Show ${lmp.hints ? 'another' : 'a'} hint</button>` : ''}</section>
        <section class="nqp-ans">${lmp.show || st.solved ? `<b>One answer</b><pre class="nq-code"><code>${esc(p.solution.trim())}</code></pre><p>${esc(p.explain)}</p>` : `<button type="button" class="link-btn" id="lmp-show">Show the answer</button>`}</section>
        ${lessons.length ? `<section class="nqp-les"><b>Lessons behind it</b><ul>${lessons.map(id=> `<li><button type="button" class="link-btn inline" data-lmples="${id}">${esc(LM_LES[id].title)}</button></li>`).join('')}</ul></section>` : ''}
      </aside>
      <section class="nqp-work" aria-label="Your answer">
        <div class="np-bar">
          <button type="button" class="btn-ink sm" id="lmp-check" title="Check (Ctrl+Enter)">${DS_ICON.play}<span>Check</span></button>
          <span class="spacer"></span><span class="nq-model" tabindex="0">${esc(E.name)}<span class="nq-model-tip" role="tooltip">${esc(E.real)}</span></span>
        </div>
        <textarea class="sq-ed np-ed lmp-ed" id="lmp-ed" rows="${rows}" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="${esc(K.ed)}">${esc(store.get(lmpEdKey(p))!=null ? store.get(lmpEdKey(p)) : (p.start || ''))}</textarea>
        <p class="nqp-note">Check as often as you like: every check starts from scratch${['call', 'mcp', 'plan'].includes(p.kind) ? ', with the shop as it was' : ''}.</p>
        <div id="lmp-out" aria-live="polite"></div>
      </section>
    </div></div>`;
  const ed = $('#lmp-ed');
  ed.oninput = ()=> store.set(lmpEdKey(p), ed.value);
  ed.onkeydown = ev=>{ if((ev.ctrlKey || ev.metaKey) && ev.key==='Enter'){ ev.preventDefault(); lmpCheck(p); } };
  $('#lmp-back').onclick = ()=>{ lmp.id = null; renderLlm(); routeSync(); };
  host.querySelectorAll('[data-lmpgo]').forEach(b=> b.onclick = ()=> lmOpenProblem(b.dataset.lmpgo));
  host.querySelectorAll('[data-lmples]').forEach(b=> b.onclick = ()=> lmOpen(b.dataset.lmples));
  $('#lmp-check').onclick = ()=> lmpCheck(p);
  const h = $('#lmp-hint'); if(h) h.onclick = ()=>{ lmp.hints++; lmpRenderOne(host, p); };
  const sh = $('#lmp-show'); if(sh) sh.onclick = ()=>{ lmp.show = true; lmpSave(p.id, {peeked:true}); lmpRenderOne(host, p); };
  lmpDraw(p);
}
export function lmpCheck(p){
  const r = lmpJudge(p, $('#lmp-ed').value), was = (lmpState()[p.id] || {}).solved;
  lmp.res = r; lmpSave(p.id, r.ok ? {tried:true, solved:true, at:Date.now()} : {tried:true});
  if(r.ok && !was && !lmp.show){ lmpRenderOne($('#lm-root'), p); return; }
  lmpDraw(p);
}
/* the picture of what happened, drawn with the lessons' own pieces */
export function lmpVis(v){
  if(v.odds) return `<div class="lmp-vis">${v.words ? `<div class="lmp-toks">${v.words.map((w, i)=> lmChip(w === LM_BOS ? 'start' : w, {tone:lmTone(i)})).join('')}</div>` : ''}${lmOdds(v.odds, {mark:v.mark, cut:v.cut, max:1, k:'lmp'})}</div>`;
  if(v.toks) return `<div class="lmp-vis"><div class="lmp-toks">${v.toks.map((t, i)=> lmChip(t.replace(/ /g, '·'), {tone:lmTone(i)})).join('')}</div></div>`;
  if(v.docs) return `<ol class="lmp-docs">${v.docs.map(d=> `<li class="${d.id===v.target ? 'hi' : ''}">${esc(d.title)}</li>`).join('')}</ol>`;
  return '';
}
export function lmpDraw(p){
  const out = $('#lmp-out'), r = lmp.res; if(!out) return;
  if(!r){ out.innerHTML = `<p class="np-empty">Check runs your answer and shows every rule it passed or missed.</p>`; return; }
  out.innerHTML = `<div class="nqp-v ${r.ok ? 'ok' : 'bad'}"><b>${r.ok ? 'Solved.' : 'Not yet.'}</b> ${r.err ? esc(r.err) : r.ok ? esc(p.explain) : 'Some rules are not met yet.'}
      ${r.checks.length ? `<ul class="lmp-checks">${r.checks.map(c=> `<li class="${c.ok ? 'ok' : 'no'}"><span aria-hidden="true">${c.ok ? '✓' : '✗'}</span> ${esc(c.t)}</li>`).join('')}</ul>` : ''}</div>
    ${lmpVis(r.vis || {})}
    ${r.out.length ? `<pre class="lmp-log">${esc(r.out.join('\n'))}</pre>` : ''}`;
}
LM_TAB_HOOK.lmPracticeRender = lmPracticeRender;
LM_TAB_HOOK['route:practice'] = ()=> lmp.id ? '/' + lmp.id : '';
LM_TAB_HOOK['open:practice'] = rest=>{ lmp.id = lmpById(rest[0]) ? rest[0] : null; if(lmp.id){ lmp.res = null; lmp.hints = 0; lmp.show = false; } };
window.LR_LLM_PRACTICE = { problems:LM.problems || [], judge:lmpJudge, state:lmp, open:lmOpenProblem };
