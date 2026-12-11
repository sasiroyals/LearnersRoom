/* 07e-refs.js: links to site content in text (Tony's replies, interview questions' "see" lists, the interviewer's
   notes) and the small, safe Markdown they are written in. Titles come from LR_META (07d-meta.js), so a reference
   shows before the track it opens has loaded; following it fetches that track (00f-late.js). */
import { LR_META } from './gen/meta.js';
import { esc, store } from './00-core.js';
import { lrMaybe, lrMod, lrWith } from './00c-loader.js';
import { lang, setMode } from './00d-modes.js';
import { dsHl } from './00e-ui.js';
import { chOpen, coOpen, dsOpen, iqOpen, ivOpen, lmOpen, mlChOpen, mlOpen, nqOpen, nqOpenProblem, openProblem, sdOpen, sqGo } from './00f-late.js';
import { CATALOG, lrOpenTrack } from './07a-catalog.js';
import { metaLesson, metaSd } from './07d-meta.js';
import { setLang } from './11-boot.js';
import { lrGo } from './16-router.js';
export const cxJ = (k, d)=>{ try{ const v = JSON.parse(store.get(k) || 'null'); return v==null ? d : v; }catch(e){ return d; } };
export function cxRef(kind, id){
  const M = LR_META, T = M.titles;
  if(kind==='i150' && M.i150[id]) return {t:M.i150[id], go: ()=> ivOpen(id)};
  if(kind==='dsa' && M.dsa[id]) return {t:M.dsa[id], go: ()=> dsOpen(id)};
  if(kind==='sd' && id==='evolution') return {t:'From one server to millions of users', go: ()=> lrGo('#/system-design/evolution')};
  if(kind==='sd'){ const it = metaSd(id); if(it) return {t:it.title, go: ()=> sdOpen(id)}; }
  if(kind==='lesson'){ const f = metaLesson(id); if(f) return {t:f.name || f.title, go: ()=>{ if(lang!==f.lg) setLang(f.lg); coOpen(id); }}; }
  if(kind==='problem'){ const p = M.pyprob.find(x=> x[0]===id); if(p) return {t:p[1], go: ()=> openProblem(id)}; }
  if(kind==='build' && T.build[id]) return {t:T.build[id], go: ()=> chOpen(id)};
  if(kind==='sql' && T.sql[id]) return {t:T.sql[id], go: ()=> sqGo('learn', id)};
  if(kind==='sqlp' && T.sqlp[id]) return {t:T.sqlp[id], go: ()=> lrWith('sql', ()=>{ lrMod('sql').sqlPracticeOpen(id); sqGo('practice'); })};
  if(kind==='nosql' && T.nosql[id]) return {t:T.nosql[id], go: ()=> nqOpen(id)};
  if(kind==='nqp' && T.nqp[id]) return {t:T.nqp[id], go: ()=> nqOpenProblem(id)};
  if(kind==='llm' && T.llm[id]) return {t:T.llm[id], go: ()=> lmOpen(id)};
  if(kind==='ml' && T.ml[id]) return {t:T.ml[id], go: ()=> mlOpen(id)};
  if(kind==='mlx' && T.mlx[id]) return {t:T.mlx[id], go: ()=> mlChOpen(id)};
  /* interview questions: shown where the Interview section is loaded (its pages, the mock interview, Tony) */
  if(kind==='iq' && typeof lrMaybe('interview').IQ_BY!=='undefined' && lrMod('interview').IQ_BY[id]) return {t:lrMod('interview').IQ_BY[id].q.replace(/`/g, ''), go: ()=> lrWith('interview', ()=>{ lrMod('interview').iq.topic = lrMod('interview').IQ_BY[id].topic; setMode('interview'); iqOpen(id); })};
  /* catalog modules: Tony's passage title when Tony is loaded (33-tony-kb.js), else the track */
  if(kind==='track' && typeof lrMaybe('tony').tkOpen==='function') return lrMod('tony').tkOpen(kind + '/' + id);
  if(kind==='track'){ const t = CATALOG.find(x=> x.id===id.split(':')[0]); if(t) return {t:t.title, go: ()=> lrOpenTrack(t.id)}; }
  return null;
}
/* ---------- small, safe Markdown for replies: escape first, then a few constructs ---------- */
export function cxInline(t){
  return esc(t)
    .replace(/`([^`\n]+)`/g, (m, c)=> `<code>${c}</code>`)
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>')
    .replace(/\[([^\]\n]+)\]\(lr:([a-z0-9]+)\/([^)\s]+)\)/g, (m, label, k, id)=>{ const r = cxRef(k, id); return r ? `<button type="button" class="cx-ref" data-ref="${esc(k)}/${esc(id)}">${label}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : label; })
    .replace(/\[([^\]\n]+)\]\((https:\/\/[^)\s"]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}
export function cxMd(src){
  const lines = String(src).replace(/\r/g, '').split('\n'), out = [];
  let i = 0;
  while(i < lines.length){
    const l = lines[i];
    const fence = l.match(/^\s*```\s*([\w+#-]*)/);
    if(fence){
      const lg = /^(py|python)$/i.test(fence[1]) ? 'py' : /^java$/i.test(fence[1]) ? 'java' : '', body = [];
      i++; while(i < lines.length && !/^\s*```/.test(lines[i])) body.push(lines[i++]); i++;
      out.push(`<div class="cx-code"><div class="cx-code-h"><span>${esc(fence[1] || 'code')}</span><button type="button" class="cx-copy">Copy</button></div><pre>${body.map(t=> lg ? dsHl(t, lg) : esc(t)).join('\n')}</pre></div>`);
      continue;
    }
    if(/^\s*$/.test(l)){ i++; continue; }
    const h = l.match(/^(#{1,4})\s+(.*)$/);
    if(h){ out.push(`<h4>${cxInline(h[2])}</h4>`); i++; continue; }
    if(/^\s*([-*]|\d+[.)])\s+/.test(l)){
      const ordered = /^\s*\d/.test(l), items = [];
      while(i < lines.length && /^\s*([-*]|\d+[.)])\s+/.test(lines[i])){ let it = lines[i].replace(/^\s*([-*]|\d+[.)])\s+/, ''); i++; while(i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+[.)])\s+/.test(lines[i])) it += ' ' + lines[i++].trim(); items.push(`<li>${cxInline(it)}</li>`); }
      out.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`); continue;
    }
    if(/^\s*\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])){
      const row = s=> s.trim().replace(/^\||\|$/g, '').split('|').map(c=> c.trim());
      const head = row(l); i += 2; const rows = [];
      while(i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(row(lines[i++]));
      out.push(`<div class="cx-tbl"><table><thead><tr>${head.map(c=> `<th>${cxInline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=> `<tr>${r.map(c=> `<td>${cxInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue;
    }
    if(/^>\s?/.test(l)){ const q = []; while(i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${cxInline(q.join(' '))}</blockquote>`); continue; }
    const para = [l]; i++;
    while(i < lines.length && !/^\s*$/.test(lines[i]) && !/^\s*(```|#{1,4}\s|[-*]\s|\d+[.)]\s|>|\|)/.test(lines[i])) para.push(lines[i++]);
    out.push(`<p>${cxInline(para.join('\n')).replace(/\n/g, '<br>')}</p>`);
  }
  return out.join('');
}
export function cxWireMd(el){
  el.querySelectorAll('.cx-ref').forEach(b=> b.onclick = ()=>{ const [k, ...rest] = b.dataset.ref.split('/'), r = cxRef(k, rest.join('/')); if(r) r.go(); });
  el.querySelectorAll('.cx-copy').forEach(b=> b.onclick = ()=>{ const t = b.closest('.cx-code').querySelector('pre').textContent;
    const done = ()=>{ b.textContent = 'Copied'; setTimeout(()=>{ b.textContent = 'Copy'; }, 1500); };
    if(navigator.clipboard) navigator.clipboard.writeText(t).then(done, ()=>{ b.textContent = 'Select and copy'; }); });
}

export const CX_ICON = {
  send:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  stop:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>',
  plus:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  gear:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  x:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  back:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  clock:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2.5"/></svg>',
};
