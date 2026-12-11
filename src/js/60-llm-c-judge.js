/* 60-llm-c-judge.js: the judge for the LLM practice exercises (content/llm/problems/*.toml, the Practice tab).

   Every exercise is checked by running the module's own engines on the learner's answer. Nothing is compared with a
   stored string, and the same judge runs the reference solution and a common wrong answer in the tests
   (tests/test_llm.py), so every exercise is known to be solvable and to catch that mistake.

   kind = "prompt"  a prompt for the teaching model: the target word must rank in the top `rank` (default 1) of the
                    next-word odds, optionally with at least `min_p`; at most `max_words` words, none from `ban`;
                    `gen` = words the greedy continuation (to the full stop or the context limit) must contain.
   kind = "sample"  sampling settings as JSON {temperature, top_k, top_p} for the prompt `context`: the words kept
                    after the filters must number `kept` (or at most `kept_max`), include every word in `keep` and
                    none in `drop`; `want` + `min_q` = that word's share after the odds are shared out again.
   kind = "tokens"  text for the module's BPE tokenizer: `min_tokens`/`max_tokens`, `max_chars`, `words` (exact word
                    count), `min_chars`, `must` (phrases it must contain).
   kind = "search"  a query for the help-centre search (`mode` bm25, vec or hybrid): the `target` article must be in
                    the top `top` (default 1) articles; at most `max_words` words; no search term from `ban`.
   kind = "call"    a tool call as JSON {"name", "arguments"}: it runs on a fresh copy of the shop, and its result and
                    the shop afterwards must equal what the reference call gives.
   kind = "mcp"     a JSON-RPC request for the shop's MCP server: the response must equal the reference's response
                    (the id may differ but must be present and echoed).
   kind = "plan"    tool calls, one JSON object per line, run in order on one shop: the bookings afterwards must equal
                    the reference's; `no_errors` = every call must succeed; `max_calls`; `before` = [[a, b]] means a
                    tool a call must come before the first b call.
   kind = "schema"  a JSON Schema: every value in `accept` must pass the module's checker and every value in
                    `reject` must fail it.
   kind = "guard"   a regular expression (case-insensitive): it must match every text in `catch` and none in `pass`.
   kind = "number"  a number: within `tol` (relative, default 0.02) of LMP_CALC[calc](), computed by the engines. */

/* the numbers the "number" exercises ask for, computed from the same models the lessons use */
import { LMM, LM_CTX, LM_IX, LM_V, lmBpe, lmBpeDecode, lmBpeEncode, lmFilter, lmNext, lmPrompt } from './60-llm-0-engine.js';
import { lmGreedy, lmServe } from './60-llm-6-infer.js';
import { RAG, ragDocs, ragIndex, ragSearch, ragTerms } from './60-llm-8-rag.js';
import { appCheck, appMcp, appParse, appShop, appTool } from './60-llm-a-app.js';
export const LMP_CALC = {
  'kv-token-8b': ()=> lmServe('8b').kvTok/1024,                                   /* KB of cache per token */
  'kv-70b-32x4k': ()=> lmServe('70b').kvTok*4096*32/1e9,                          /* GB for 32 chats of 4,096 tokens */
  'tps-8b-32': ()=> 32/lmServe('8b').step(32, 2000),                               /* tokens per second, 32 chats */
  'weights-tiny': ()=> LMM.params,
};
export const lmpWords = t => String(t).toLowerCase().match(/[a-z]+|\./g) || [];
export const lmpJson = t =>{ const r = appParse(String(t).trim()); return r.ok ? r : {ok:false, err:r.err}; };
export const lmpSame = (a, b)=> JSON.stringify(a)===JSON.stringify(b);
export const lmpShopView = S => ({bookings:S.bookings, booked:S.booked});
export const lmpPct = x => (100*x).toFixed(1) + '%';

/* runs one answer; returns {ok, checks:[{ok, t}], out:[lines of what happened], vis:{what to draw}, err} */
export function lmpJudge(P, input){
  const checks = [], out = [], vis = {}, chk = (ok, t)=> checks.push({ok:!!ok, t}), done = err => ({ok:!err && checks.length > 0 && checks.every(c=> c.ok), checks, out, vis, err:err || null});
  const text = String(input == null ? '' : input);
  if(!text.trim()) return done('Write an answer first.');
  try {
    if(P.kind==='prompt'){
      const w = lmpWords(text), unknown = [...new Set(w.filter(x=> !(x in LM_IX)))];
      if(unknown.length) return done(`The teaching model only knows its ${LM_V.length - 1} words; it does not know: ${unknown.join(', ')}.`);
      const pr = lmPrompt(text), list = lmNext(pr.ids);
      out.push('Next word: ' + list.slice(0, 5).map(x=> `${x.w} ${lmpPct(x.p)}`).join(', '));
      vis.odds = list.slice(0, 6); vis.mark = P.want ? [P.want] : []; vis.words = pr.words;
      if(pr.dropped.length) out.push(`The model reads ${LM_CTX - 1} words at most, so it dropped: ${pr.dropped.join(' ')}.`);
      if(P.want){ const pos = list.findIndex(x=> x.w===P.want) + 1, it = list[pos - 1];
        chk(pos <= (P.rank || 1), `"${P.want}" is ${P.rank > 1 ? `in the top ${P.rank}` : 'the most likely next word'} (it is number ${pos}, ${lmpPct(it.p)})`);
        if(P.min_p) chk(it.p >= P.min_p, `"${P.want}" has at least ${lmpPct(P.min_p)}`); }
      if(P.max_words) chk(w.length <= P.max_words, `at most ${P.max_words} words (you used ${w.length})`);
      if(P.ban) { const used = P.ban.filter(b=> w.includes(b)); chk(!used.length, `none of: ${P.ban.join(', ')}${used.length ? ` (you used ${used.join(', ')})` : ''}`); }
      if(P.gen){ const g = lmGreedy(pr.ids).picks.map(x=> x.w).join(' ');
        out.push('The model writes on (always the likeliest word): ' + g);
        chk((' ' + g + ' ').includes(' ' + P.gen + ' '), `it goes on to write "${P.gen}"`); }
      return done();
    }
    if(P.kind==='sample'){
      const j = lmpJson(text); if(!j.ok) return done('Not valid JSON: ' + j.err + '.');
      const v = j.v, bad = Object.keys(v).filter(k=> !['temperature', 'top_k', 'top_p'].includes(k));
      if(bad.length) return done(`Unknown setting: ${bad.join(', ')}. Use temperature, top_k and top_p.`);
      const T = v.temperature==null ? 1 : v.temperature;
      if(typeof T!=='number' || T <= 0 || T > 5) return done('temperature must be a number above 0 and at most 5.');
      if(v.top_k!=null && !(Number.isInteger(v.top_k) && v.top_k >= 1)) return done('top_k must be a whole number of at least 1.');
      if(v.top_p!=null && !(typeof v.top_p==='number' && v.top_p > 0 && v.top_p <= 1)) return done('top_p must be above 0 and at most 1.');
      const list = lmNext(lmPrompt(P.context).ids, T), kept = lmFilter(list, {k:v.top_k, p:v.top_p}), names = kept.map(x=> x.w);
      vis.odds = list.slice(0, 8).map(x=>{ const k = kept.find(y=> y.w===x.w); return {...x, show:k ? k.q : 0}; }); vis.cut = list.slice(0, 8).filter(x=> !names.includes(x.w)).map(x=> x.w); vis.mark = [P.want, ...(P.keep || [])].filter(Boolean);
      out.push(`After "${P.context}" the model keeps ${kept.length} word${kept.length===1 ? '' : 's'}: ` + kept.slice(0, 8).map(x=> `${x.w} ${lmpPct(x.q)}`).join(', ') + (kept.length > 8 ? ', …' : ''));
      if(P.kept) chk(kept.length===P.kept, `exactly ${P.kept} word${P.kept===1 ? '' : 's'} kept`);
      if(P.kept_max) chk(kept.length <= P.kept_max, `at most ${P.kept_max} words kept`);
      (P.keep || []).forEach(w=> chk(names.includes(w), `"${w}" can still be drawn`));
      (P.drop || []).forEach(w=> chk(!names.includes(w), `"${w}" can never be drawn`));
      if(P.want){ const x = kept.find(k=> k.w===P.want); chk(x && x.q >= P.min_q, `"${P.want}" is drawn at least ${lmpPct(P.min_q)} of the time${x ? ` (${lmpPct(x.q)})` : ''}`); }
      return done();
    }
    if(P.kind==='tokens'){
      const toks = lmBpeEncode(lmBpe(), text), n = toks.length;
      vis.toks = toks.map(t=> lmBpeDecode(lmBpe(), [t.id]));
      out.push(`${n} token${n===1 ? '' : 's'}: ` + toks.map(t=> '[' + lmBpeDecode(lmBpe(), [t.id]).replace(/ /g, '·') + ']').join(' '));
      if(P.max_tokens) chk(n <= P.max_tokens, `at most ${P.max_tokens} tokens`);
      if(P.min_tokens) chk(n >= P.min_tokens, `at least ${P.min_tokens} tokens`);
      if(P.max_chars) chk(text.length <= P.max_chars, `at most ${P.max_chars} characters (you used ${text.length})`);
      if(P.min_chars) chk(text.trim().length >= P.min_chars, `at least ${P.min_chars} characters (you used ${text.trim().length})`);
      if(P.words) { const c = text.trim().split(/\s+/).length; chk(c===P.words, `exactly ${P.words} word${P.words===1 ? '' : 's'} (you wrote ${c})`); }
      (P.must || []).forEach(m=> chk(text.toLowerCase().includes(m.toLowerCase()), `contains "${m}"`));
      return done();
    }
    if(P.kind==='search'){
      const I = ragIndex({}), docs = ragDocs(ragSearch(I, text, P.mode || 'hybrid')), pos = docs.indexOf(P.target) + 1, title = id => RAG.doc.find(d=> d.id===id).title;
      vis.docs = docs.slice(0, 5).map(d=> ({id:d, title:title(d)})); vis.target = P.target;
      out.push(`Top articles (${{bm25:'keyword search, BM25', vec:'embedding search', hybrid:'hybrid search'}[P.mode || 'hybrid']}): ` + docs.slice(0, 3).map((d, i)=> `${i + 1}. ${title(d)}`).join('  '));
      chk(pos >= 1 && pos <= (P.top || 1), `"${title(P.target)}" is ${P.top > 1 ? `in the top ${P.top}` : 'the first article'} (it is number ${pos})`);
      const words = text.trim().split(/\s+/).filter(Boolean);
      if(P.max_words) chk(words.length <= P.max_words, `at most ${P.max_words} words (you used ${words.length})`);
      if(P.ban){ const t = new Set(ragTerms(text)), used = P.ban.filter(b=> ragTerms(b).some(x=> t.has(x))); chk(!used.length, `without the words: ${P.ban.join(', ')}${used.length ? ` (you used ${used.join(', ')})` : ''}`); }
      return done();
    }
    if(P.kind==='call'){
      const j = lmpJson(text); if(!j.ok) return done('Not valid JSON: ' + j.err + '.');
      const c = j.v; if(!c || typeof c!=='object' || Array.isArray(c) || typeof c.name!=='string') return done('A tool call is an object with "name" and "arguments".');
      const A = appShop(), B = appShop(), sol = JSON.parse(P.solution), r = appTool(A, c.name, c.arguments || {}), s = appTool(B, sol.name, sol.arguments || {});
      out.push(`${c.name} → ${r.text}`);
      chk(r.ok, 'the tool accepts the call');
      chk(c.name===sol.name, `it calls ${sol.name}`);
      chk(r.ok && lmpSame(r.data, s.data) && lmpSame(lmpShopView(A), lmpShopView(B)), 'the result is the one the customer asked for');
      return done();
    }
    if(P.kind==='mcp'){
      const j = lmpJson(text); if(!j.ok) return done('Not valid JSON: ' + j.err + '.');
      const r = appMcp(appShop(), j.v), s = appMcp(appShop(), JSON.parse(P.solution)), strip = x=> ({...x, id:null});
      out.push('Server replied: ' + JSON.stringify(r).slice(0, 400) + (JSON.stringify(r).length > 400 ? '…' : ''));
      chk(j.v && j.v.id!=null && r.id===j.v.id, 'the request has an id and the reply echoes it');
      chk(!r.error || !!s.error, r.error ? `no protocol error (got ${r.error.code} ${r.error.message})` : 'no protocol error');
      chk(lmpSame(strip(r), strip(s)), 'the reply is the one the task needs');
      return done();
    }
    if(P.kind==='plan'){
      const lines = text.split('\n').map(x=> x.trim()).filter(Boolean), calls = [];
      for(const [i, l] of lines.entries()){ const j = lmpJson(l); if(!j.ok || typeof j.v.name!=='string') return done(`Line ${i + 1} is not a tool call: write {"name": …, "arguments": {…}} on each line.`); calls.push(j.v); }
      const run = cs =>{ const S = appShop(); return {S, res:cs.map(c=> ({c, r:appTool(S, c.name, c.arguments || {})}))}; };
      const me = run(calls), ref = run(P.solution.split('\n').filter(x=> x.trim()).map(x=> JSON.parse(x)));
      me.res.forEach(({c, r}, i)=> out.push(`${i + 1}. ${c.name} → ${r.text}`));
      chk(lmpSame(lmpShopView(me.S), lmpShopView(ref.S)), 'the shop ends up as the customer asked');
      if(P.no_errors) chk(me.res.every(x=> x.r.ok), 'every call succeeds');
      if(P.max_calls) chk(calls.length <= P.max_calls, `at most ${P.max_calls} calls (you made ${calls.length})`);
      (P.before || []).forEach(([a, b])=>{ const ia = calls.findIndex(c=> c.name===a), ib = calls.findIndex(c=> c.name===b); chk(ia >= 0 && (ib < 0 || ia < ib), `${a} comes before ${b}`); });
      return done();
    }
    if(P.kind==='schema'){
      const j = lmpJson(text); if(!j.ok) return done('Not valid JSON: ' + j.err + '.');
      if(!j.v || typeof j.v!=='object' || Array.isArray(j.v)) return done('A schema is a JSON object, such as {"type": "object", …}.');
      P.accept.forEach(x=>{ const e = appCheck(j.v, JSON.parse(x)); chk(!e.length, `accepts ${x}${e.length ? ` (it said: ${e[0]})` : ''}`); });
      P.reject.forEach(x=>{ const e = appCheck(j.v, JSON.parse(x)); chk(e.length, `rejects ${x}${e.length ? ` (${e[0]})` : ''}`); });
      return done();
    }
    if(P.kind==='guard'){
      let re; try { re = new RegExp(text.trim(), 'i'); } catch(e){ return done('That is not a valid regular expression.'); }
      P.catch.forEach(x=> chk(re.test(x), `flags: ${x}`));
      P.pass.forEach(x=> chk(!re.test(x), `lets through: ${x}`));
      return done();
    }
    if(P.kind==='number'){
      const m = text.replace(/,/g, '').match(/-?\d+(\.\d+)?(e-?\d+)?/i); if(!m) return done('Write a number.');
      const v = +m[0], want = LMP_CALC[P.calc](), tol = P.tol==null ? .02 : P.tol;
      chk(Math.abs(v - want) <= tol*Math.abs(want) + 1e-9, tol ? `within ${Math.round(tol*100)}% of the right answer` : "the exact answer");
      return done();
    }
    return done('Unknown exercise kind ' + P.kind);
  } catch(e){ return done(String(e.message || e)); }
}
export const lmpAnswer = P => P.kind==='number' ? LMP_CALC[P.calc]() : null;
