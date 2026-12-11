/* 64-llm-play.js: the Playground tab of #/llms (#/llms/play/<model|tokens|search|tools>).

   Four consoles on the module's own engines, with no goal and no grading, to try anything the lessons show:
   - Teaching model: type a prompt, see its tokens, the next-word odds, how temperature, top-k and top-p reshape them,
     what each attention head looks at, and let the model write on, one sampled word at a time (seeded, so a run can
     be repeated). It is the module's tiny transformer: 59 words, 7,764 weights, not a chatbot.
   - Tokenizer: the BPE tokenizer cutting any text, with a slider for how many of its merges to use.
   - Help-centre search: BM25, embeddings or hybrid over the bike shop's help centre, with the extractive answer and
     its source, or a refusal when no passage is close enough.
   - Tool server: JSON-RPC requests to the shop's MCP server; the shop (calendar and bookings) keeps its state until
     reset, so a booking really takes a bike off the calendar. */
import { $, esc } from './00-core.js';
import { routeSync } from './16-router.js';
import { DS_ICON } from './20k-kit.js';
import { LM_BOS, LM_CTX, LM_V, lmBpe, lmBpeDecode, lmBpeEncode, lmDraw, lmFilter, lmForward, lmNext, lmPrompt, lmRng } from './60-llm-0-engine.js';
import { LM_ENGINES, lmChip, lmHeat, lmOdds, lmTone } from './60-llm-1-kit.js';
import { RAG_MIN, ragAnswer, ragIndex, ragSearch, ragTerms } from './60-llm-8-rag.js';
import { APP_BIKES, APP_PROTO, appMcp, appParse, appShop } from './60-llm-a-app.js';
import { LM_TAB_HOOK } from './61-llm-page.js';
export const lpl = { c:'model', text:'the dog found its', T:1, k:0, p:1, seed:7, head:0, gen:null, tok:'The bakers baked bread before sunrise. Unkindness is expensive!', merges:null,
  q:'Can I bring my dog on the bike?', mode:'hybrid', req:null, shop:null, log:[] };
export const LPL_C = [['model', 'Teaching model', 'model'], ['tokens', 'Tokenizer', 'bpe'], ['search', 'Help-centre search', 'search'], ['tools', 'Tool server', 'app']];
export const LPL_REQ = [
  ['List the tools', {jsonrpc:'2.0', id:1, method:'tools/list'}],
  ['Quote a price', {jsonrpc:'2.0', id:2, method:'tools/call', params:{name:'price_quote', arguments:{bike:'electric', hours:3, count:2, member:true}}}],
  ['Free bikes', {jsonrpc:'2.0', id:3, method:'tools/call', params:{name:'check_availability', arguments:{bike:'city', date:'2027-05-01'}}}],
  ['Book', {jsonrpc:'2.0', id:4, method:'tools/call', params:{name:'book_bike', arguments:{bike:'city', count:2, date:'2027-05-01', time:'10:00'}}}],
  ['Cancel', {jsonrpc:'2.0', id:5, method:'tools/call', params:{name:'cancel_booking', arguments:{booking_id:'B-1001', hours_before:10}}}],
  ['Ask the help centre', {jsonrpc:'2.0', id:6, method:'tools/call', params:{name:'search_help', arguments:{query:'How far does an electric bike go?'}}}],
];
export let lplTimer = null;
export function lmPlayStop(){ if(lplTimer){ clearTimeout(lplTimer); lplTimer = null; } if(lpl.gen) lpl.gen.on = false; }
export const lplEsc = s => esc(String(s));

export function lmPlayRender(host){
  if(!host) return;
  lmPlayStop();
  const C = LPL_C.find(x=> x[0]===lpl.c) || LPL_C[0], E = LM_ENGINES[C[2]];
  host.innerHTML = `<div class="np lpl">
    <p class="nqp-lede">Try anything the lessons show, on the same engines. Nothing here is graded, and nothing leaves your browser.</p>
    <div class="np-bar"><div class="seg nqp-seg" role="radiogroup" aria-label="Console">${LPL_C.map(([k, t])=> `<button type="button" role="radio" data-lplc="${k}" aria-checked="${lpl.c===k}">${t}</button>`).join('')}</div>
      <span class="spacer"></span><span class="nq-model" tabindex="0">${lplEsc(E.name)}<span class="nq-model-tip" role="tooltip">${lplEsc(E.real)}</span></span></div>
    <div id="lpl-body"></div></div>`;
  host.querySelectorAll('[data-lplc]').forEach(b=> b.onclick = ()=>{ lpl.c = b.dataset.lplc; lmPlayRender(host); routeSync(); });
  ({model:lplModel, tokens:lplTokens, search:lplSearch, tools:lplTools})[C[0]]($('#lpl-body'));
}

/* ---------- the teaching model ---------- */
export function lplModel(box){
  box.innerHTML = `<div class="np-grid">
    <div class="np-main">
      <label class="lpl-l" for="lpl-text">Prompt</label>
      <input class="lpl-in" id="lpl-text" value="${lplEsc(lpl.text)}" spellcheck="false" autocomplete="off">
      <div class="lpl-ctl">
        <label>Temperature <b class="tnum" id="lpl-Tv">${lpl.T.toFixed(1)}</b><input type="range" id="lpl-T" min="0.1" max="2" step="0.1" value="${lpl.T}"></label>
        <label>Top-k <b class="tnum" id="lpl-kv">${lpl.k || 'off'}</b><input type="range" id="lpl-k" min="0" max="20" step="1" value="${lpl.k}"></label>
        <label>Top-p <b class="tnum" id="lpl-pv">${lpl.p.toFixed(2)}</b><input type="range" id="lpl-p" min="0.05" max="1" step="0.05" value="${lpl.p}"></label>
        <label>Seed <input type="number" class="lpl-seed" id="lpl-seed" min="1" max="9999" value="${lpl.seed}"></label>
      </div>
      <div class="np-bar"><button type="button" class="btn-ink sm" id="lpl-gen">${DS_ICON.play}<span>Write on</span></button>
        <button type="button" class="btn sm" id="lpl-greedy">Likeliest word only</button><span class="spacer"></span><span class="np-help" id="lpl-genst"></span></div>
      <div id="lpl-words"></div>
      <div class="lpl-vocab"><p class="np-help">The model knows only these words. Click one to add it.</p><div class="lpl-vw">${LM_V.filter(w=> w!==LM_BOS).map(w=> `<button type="button" class="lpl-w" data-lplw="${lplEsc(w)}">${lplEsc(w)}</button>`).join('')}</div></div>
    </div>
    <section class="np-side lpl-side"><header><b>Next word</b><small id="lpl-oddsh"></small></header><div class="np-state" id="lpl-odds"></div>
      <header><b>What each word looks at</b><div class="seg nqp-seg lpl-heads" role="radiogroup" aria-label="Attention head">${[0, 1].map(h=> `<button type="button" role="radio" data-lplh="${h}" aria-checked="${lpl.head===h}">Head ${h + 1}</button>`).join('')}</div></header><div class="np-state" id="lpl-att"></div></section>
  </div>`;
  const inp = $('#lpl-text');
  inp.oninput = ()=>{ lmPlayStop(); lpl.gen = null; lpl.text = inp.value; $('#lpl-genst').textContent = ''; lplModelDraw(); };
  [['T', 'lpl-T'], ['k', 'lpl-k'], ['p', 'lpl-p']].forEach(([key, id])=> $('#' + id).oninput = e=>{ lpl[key] = +e.target.value; lplModelDraw(); });
  $('#lpl-seed').onchange = e=>{ lpl.seed = Math.max(1, Math.min(9999, Math.round(+e.target.value) || 1)); };
  box.querySelectorAll('[data-lplw]').forEach(b=> b.onclick = ()=>{ lmPlayStop(); lpl.gen = null; $('#lpl-genst').textContent = ''; lpl.text = (lpl.text.trim() + ' ' + b.dataset.lplw).trim(); inp.value = lpl.text; lplModelDraw(); });
  box.querySelectorAll('[data-lplh]').forEach(b=> b.onclick = ()=>{ lpl.head = +b.dataset.lplh; box.querySelectorAll('[data-lplh]').forEach(x=> x.setAttribute('aria-checked', String(x===b))); lplModelDraw(); });
  $('#lpl-gen').onclick = ()=> lplWrite(false);
  $('#lpl-greedy').onclick = ()=> lplWrite(true);
  lplModelDraw();
}
export function lplModelDraw(){
  const odds = $('#lpl-odds'), att = $('#lpl-att'), words = $('#lpl-words'); if(!odds) return;
  $('#lpl-Tv').textContent = lpl.T.toFixed(1); $('#lpl-kv').textContent = lpl.k || 'off'; $('#lpl-pv').textContent = lpl.p.toFixed(2);
  const pr = lmPrompt(lpl.text), extra = lpl.gen ? lpl.gen.ids.slice(pr.ids.length) : [], ids = [...pr.ids, ...extra].slice(-LM_CTX);
  const chips = ids.map((id, i)=> lmChip(LM_V[id]===LM_BOS ? 'start' : LM_V[id], {tone:lmTone(i), id, cls:i >= ids.length - extra.length && extra.length ? 'lpl-new' : ''})).join('');
  words.innerHTML = `<div class="lpl-toks">${chips}</div>
    ${pr.unknown.length ? `<p class="lpl-warn">The model does not know: <b>${pr.unknown.map(lplEsc).join(', ')}</b>. It reads only its ${LM_V.length - 1} words, so those were left out.</p>` : ''}
    ${pr.dropped.length ? `<p class="lpl-warn">The model reads ${LM_CTX - 1} words at most; it dropped: ${pr.dropped.map(lplEsc).join(' ')}.</p>` : ''}`;
  if(ids.length >= LM_CTX){ odds.innerHTML = `<p class="np-empty">The context is full (${LM_CTX} tokens with the start marker). Shorten the prompt to see the next word.</p>`; att.innerHTML = ''; return; }
  const list = lmNext(ids, lpl.T), kept = lmFilter(list, {k:lpl.k || null, p:lpl.p < 1 ? lpl.p : null}), names = new Set(kept.map(x=> x.w));
  const top = list.slice(0, 10).map(x=>{ const k = kept.find(y=> y.w===x.w); return {...x, show:k ? k.q : 0}; });
  $('#lpl-oddsh').textContent = `${kept.length} of ${list.length} tokens can be drawn`;
  odds.innerHTML = lmOdds(top, {cut:top.filter(x=> !names.has(x.w)).map(x=> x.w), max:1, k:'lpl'}) + `<p class="np-help">Bars show the odds after temperature, top-k and top-p, shared out again over the words kept. Greyed words can never be drawn.</p>`;
  const F = lmForward(ids), lab = F.words.map(w=> w===LM_BOS ? 'start' : w);
  att.innerHTML = lmHeat(lab, lab, F.heads[lpl.head].att.map((r, i)=> r.map((x, j)=> j > i ? null : x)), {rowHi:lab.length - 1, max:1, nums:lab.length <= 7, label:`head ${lpl.head + 1} weights`}) +
    `<p class="np-help">Each row is a word; the darker a cell, the more that word draws from the one in its column. The last row decides the next word.</p>`;
}
/* let the model write: one draw from the kept words every step, until a full stop or the context is full */
export function lplWrite(greedy){
  lmPlayStop();
  const pr = lmPrompt(lpl.text), rnd = lmRng(lpl.seed), st = $('#lpl-genst');
  if(pr.ids.length >= LM_CTX){ st.textContent = 'The context is already full.'; return; }
  const g = lpl.gen = {ids:pr.ids.slice(), on:true};
  const step = ()=>{
    if(!g.on || !$('#lpl-odds')) return;
    const kept = greedy ? lmFilter(lmNext(g.ids, 1), {k:1}) : lmFilter(lmNext(g.ids, lpl.T), {k:lpl.k || null, p:lpl.p < 1 ? lpl.p : null});
    const pick = lmDraw(kept, rnd()); g.ids.push(pick.id); lplModelDraw();
    const n = g.ids.length - pr.ids.length;
    st.textContent = `${n} word${n===1 ? '' : 's'} written${greedy ? ' (always the likeliest)' : `, seed ${lpl.seed}`}`;
    if(pick.w==='.' || g.ids.length >= LM_CTX){ g.on = false; st.textContent += pick.w==='.' ? ': it wrote a full stop.' : ': the context is full.'; return; }
    lplTimer = setTimeout(step, 480);
  };
  step();
}

/* ---------- the tokenizer ---------- */
export function lplTokens(box){
  const B = lmBpe(), max = B.merges.length; if(lpl.merges==null) lpl.merges = max;
  box.innerHTML = `<div class="np-main">
    <label class="lpl-l" for="lpl-tok">Text</label>
    <textarea class="sq-ed lpl-ta" id="lpl-tok" rows="3" spellcheck="false">${lplEsc(lpl.tok)}</textarea>
    <div class="np-ex">${['The baker baked bread before sunrise.', 'the baker baked bread before sunrise.', 'THE BAKER BAKED BREAD', 'Larkfield Bike Hire, 4 Mill Lane', 'naïve café 🙂', '288 rolls before 9 o\'clock'].map(t=> `<button type="button" class="btn sm" data-lplt="${lplEsc(t)}">${lplEsc(t)}</button>`).join('')}</div>
    <div class="lpl-ctl"><label>Merges used <b class="tnum" id="lpl-mv">${lpl.merges} of ${max}</b><input type="range" id="lpl-m" min="0" max="${max}" step="1" value="${lpl.merges}"></label></div>
    <div id="lpl-tokout"></div></div>`;
  const ta = $('#lpl-tok');
  ta.oninput = ()=>{ lpl.tok = ta.value; lplTokDraw(); };
  box.querySelectorAll('[data-lplt]').forEach(b=> b.onclick = ()=>{ lpl.tok = b.dataset.lplt; ta.value = lpl.tok; lplTokDraw(); });
  $('#lpl-m').oninput = e=>{ lpl.merges = +e.target.value; $('#lpl-mv').textContent = `${lpl.merges} of ${max}`; lplTokDraw(); };
  lplTokDraw();
}
export function lplTokDraw(){
  const out = $('#lpl-tokout'); if(!out) return;
  const B = lmBpe(), toks = lmBpeEncode(B, lpl.tok, lpl.merges), bytes = new TextEncoder().encode(lpl.tok).length, words = (lpl.tok.match(/\S+/g) || []).length;
  out.innerHTML = `<p class="np-met">${[['characters', [...lpl.tok].length], ['UTF-8 bytes', bytes], ['words', words], ['tokens', toks.length], ['bytes per token', toks.length ? (bytes/toks.length).toFixed(2) : '0']].map(([k, v])=> `<span><i>${k}</i>${v}</span>`).join('')}</p>
    <div class="lpl-vis"><div class="lpl-toks">${toks.map((t, i)=> lmChip(lmBpeDecode(B, [t.id]).replace(/ /g, '·').replace(/\n/g, '↵') || '·', {tone:lmTone(i), id:t.id, title:t.id < 256 ? 'a single byte' : 'merge ' + (t.id - 255)})).join('')}</div></div>
    <p class="np-help">A · is a space: most tokens carry the space before a word. Ids under 256 are single bytes; higher ids are merges the tokenizer learned from its short story about a bakery. Slide the merges down to see the text fall back to bytes.</p>`;
}

/* ---------- help-centre search ---------- */
export function lplSearch(box){
  box.innerHTML = `<div class="np-grid">
    <div class="np-main">
      <label class="lpl-l" for="lpl-q">Question</label>
      <input class="lpl-in" id="lpl-q" value="${lplEsc(lpl.q)}" spellcheck="false" autocomplete="off">
      <div class="np-bar"><div class="seg nqp-seg" role="radiogroup" aria-label="Search method">${[['bm25', 'Keywords (BM25)'], ['vec', 'Embeddings'], ['hybrid', 'Hybrid']].map(([k, t])=> `<button type="button" role="radio" data-lplm="${k}" aria-checked="${lpl.mode===k}">${t}</button>`).join('')}</div></div>
      <div class="np-ex">${['How late can I bring the bike back?', 'flat tyre', 'Is there a discount for members?', 'What does E42 mean?', 'Can I pay with cash?', 'Who won the football?'].map(t=> `<button type="button" class="btn sm" data-lplq="${lplEsc(t)}">${lplEsc(t)}</button>`).join('')}</div>
      <div id="lpl-ans"></div>
    </div>
    <section class="np-side"><header><b>Top passages</b><small id="lpl-sh"></small></header><div class="np-state" id="lpl-hits"></div></section></div>`;
  const q = $('#lpl-q');
  q.oninput = ()=>{ lpl.q = q.value; lplSearchDraw(); };
  box.querySelectorAll('[data-lplm]').forEach(b=> b.onclick = ()=>{ lpl.mode = b.dataset.lplm; box.querySelectorAll('[data-lplm]').forEach(x=> x.setAttribute('aria-checked', String(x===b))); lplSearchDraw(); });
  box.querySelectorAll('[data-lplq]').forEach(b=> b.onclick = ()=>{ lpl.q = b.dataset.lplq; q.value = lpl.q; lplSearchDraw(); });
  lplSearchDraw();
}
export function lplSearchDraw(){
  const hits = $('#lpl-hits'), ans = $('#lpl-ans'); if(!hits) return;
  if(!ragTerms(lpl.q).length){ hits.innerHTML = '<p class="np-empty">Type a question with at least one word that is not a common word like "the" or "can".</p>'; ans.innerHTML = ''; $('#lpl-sh').textContent = ''; return; }
  const I = ragIndex({}), ranked = ragSearch(I, lpl.q, lpl.mode), top = ranked.slice(0, 5), max = Math.max(1e-9, top[0].score);
  $('#lpl-sh').textContent = `${ranked.length} passages ranked`;
  hits.innerHTML = top.map((x, i)=> `<article class="lpl-hit"><header><b>${i + 1}. ${lplEsc(x.c.title)}</b><small class="tnum">${lpl.mode==='hybrid' ? 'RRF ' + x.score.toFixed(4) : (lpl.mode==='vec' ? 'cosine ' : 'BM25 ') + x.score.toFixed(3)}</small></header>
    <span class="lpl-bar"><i style="width:${Math.max(0, 100*x.score/max).toFixed(1)}%"></i></span><p>${lplEsc(x.c.text.length > 220 ? x.c.text.slice(0, 220) + '…' : x.c.text)}</p></article>`).join('');
  const A = ragAnswer(I, lpl.q, ranked.slice(0, 3));
  ans.innerHTML = A.ok ? `<div class="nqp-v ok lpl-a"><b>Answer from the help centre</b><p>${lplEsc(A.best.s)}</p><small>Source: ${lplEsc(A.best.c.title)} · match ${A.best.score.toFixed(2)} (needs ${RAG_MIN})</small></div>`
    : `<div class="nqp-v bad lpl-a"><b>No answer</b><p>No sentence in the top passages matches the question well enough (best ${A.best ? A.best.score.toFixed(2) : '0'}, needs ${RAG_MIN}), so it says it cannot answer rather than guess.</p></div>`;
  ans.innerHTML += `<p class="np-help">The answer is the best-matching sentence from the top three passages, quoted with its source. No language model writes it.</p>`;
}

/* ---------- the MCP tool server ---------- */
export function lplTools(box){
  if(!lpl.shop) lpl.shop = appShop();
  if(lpl.req==null) lpl.req = JSON.stringify(LPL_REQ[1][1], null, 2);
  box.innerHTML = `<div class="np-grid">
    <div class="np-main">
      <div class="np-ex">${LPL_REQ.map(([t], i)=> `<button type="button" class="btn sm" data-lplr="${i}">${lplEsc(t)}</button>`).join('')}</div>
      <textarea class="sq-ed np-ed" id="lpl-req" spellcheck="false" aria-label="JSON-RPC request">${lplEsc(lpl.req)}</textarea>
      <div class="np-bar"><button type="button" class="btn-ink sm" id="lpl-send" title="Send (Ctrl+Enter)">${DS_ICON.play}<span>Send</span></button>
        <button type="button" class="btn sm" id="lpl-reset">Reset the shop</button><span class="spacer"></span><span class="np-help">Protocol version ${APP_PROTO}</span></div>
      <div class="np-out" id="lpl-log"></div>
    </div>
    <section class="np-side"><header><b>The shop</b><small>changes as you call tools</small></header><div class="np-state" id="lpl-shop"></div></section></div>`;
  const ta = $('#lpl-req');
  ta.oninput = ()=> lpl.req = ta.value;
  ta.onkeydown = ev=>{ if((ev.ctrlKey || ev.metaKey) && ev.key==='Enter'){ ev.preventDefault(); lplSend(); } };
  box.querySelectorAll('[data-lplr]').forEach(b=> b.onclick = ()=>{ lpl.req = JSON.stringify(LPL_REQ[+b.dataset.lplr][1], null, 2); ta.value = lpl.req; });
  $('#lpl-send').onclick = lplSend;
  $('#lpl-reset').onclick = ()=>{ lpl.shop = appShop(); lpl.log = []; lplToolsDraw(); };
  lplToolsDraw();
}
export function lplSend(){
  const r = appParse(lpl.req), res = r.ok ? appMcp(lpl.shop, r.v) : {jsonrpc:'2.0', id:null, error:{code:-32700, message:'Parse error: ' + r.err}};
  lpl.log.unshift({req:lpl.req.trim(), res}); lpl.log = lpl.log.slice(0, 8); lplToolsDraw(true);
}
export function lplToolsDraw(anim){
  const log = $('#lpl-log'), shop = $('#lpl-shop'); if(!log) return;
  log.innerHTML = lpl.log.length ? lpl.log.map(x=>{ const bad = x.res.error || (x.res.result && x.res.result.isError);
    const say = x.res.error ? `Protocol error ${x.res.error.code}: ${x.res.error.message}` : x.res.result.content ? x.res.result.content.map(c=> c.text).join(' ') : `${x.res.result.tools.length} tools listed`;
    return `<div class="np-res${bad ? ' bad' : ''}"><pre class="np-cmd"><span>→ </span>${lplEsc(x.req.replace(/\s*\n\s*/g, ' '))}</pre><p class="np-say">${lplEsc(say)}</p><pre class="np-reply">${lplEsc(JSON.stringify(x.res, null, 2))}</pre></div>`; }).join('')
    : `<p class="np-empty">Pick an example or write a request, then Send. Replies appear here, newest first.</p>`;
  const S = lpl.shop;
  const html = `<table class="lpl-cal"><thead><tr><th>Date</th>${Object.keys(APP_BIKES).map(b=> `<th>${b==='city' ? 'City' : 'Electric'} bikes free</th>`).join('')}</tr></thead><tbody>${Object.keys(S.booked).map(d=> `<tr><td class="tnum">${d}</td>${Object.keys(APP_BIKES).map(b=> `<td class="tnum" data-k="${d}-${b}">${APP_BIKES[b].fleet - S.booked[d][b]} of ${APP_BIKES[b].fleet}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="np-help"><b>Bookings</b></p><ul class="lpl-bk">${Object.entries(S.bookings).map(([id, b])=> `<li data-k="${id}"><b>${id}</b> ${b.count} ${b.bike} on ${b.date} at ${b.time} · ${b.price} pounds</li>`).join('') || '<li>None</li>'}</ul>
    <p class="np-help">Tool calls so far: ${S.calls}. Booking and cancelling change this shop until you reset it.</p>`;
  const before = anim ? Object.fromEntries([...shop.querySelectorAll('[data-k]')].map(e=> [e.dataset.k, e.textContent])) : {};
  shop.innerHTML = html;
  if(anim) shop.querySelectorAll('[data-k]').forEach(e=>{ if(before[e.dataset.k]!==e.textContent) e.classList.add('lpl-chg'); });
}

LM_TAB_HOOK.lmPlayRender = lmPlayRender;
LM_TAB_HOOK.lmPlayStop = lmPlayStop;
LM_TAB_HOOK['route:play'] = ()=> '/' + lpl.c;
LM_TAB_HOOK['open:play'] = rest=>{ if(LPL_C.some(c=> c[0]===rest[0])) lpl.c = rest[0]; };
window.LR_LLM_PLAY = { state:lpl, stop:lmPlayStop };
