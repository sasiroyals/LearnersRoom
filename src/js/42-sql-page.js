/* 42-sql-page.js: the SQL and Relational Databases track (#/sql), part of the Databases area of the catalog.

   Tabs: Learn (the four levels of concept lessons), Playground (a real PostgreSQL workspace), and Practice and
   Interview once their content exists. Addresses:
     #/sql                      the curriculum            #/sql/learn/<concept id>   one lesson
     #/sql/play                 the Playground            #/sql/play/<dataset>       the Playground on one dataset
   A tab only appears when it has real content behind it. */
import { $, esc, lrRing, store } from './00-core.js';
import { PAGES, mode, setMode } from './00d-modes.js';
import { lrAreaBack, lrTrack } from './07a-catalog.js';
import { routeSync } from './16-router.js';
import { DS_ICON } from './20k-kit.js';
import { dbHero, dbMachine } from './39-db-look.js';
import { sqlFmt, sqlSetupOf } from './41-sql-db.js';
import { sqlPlayground } from './43-sql-play.js';
import { sqlLessonStop, sqlRenderLesson } from './44-sql-learn.js';
import { sqlPracticeList, sqlPracticeOpen, sqlPracticeRoute, sqlPracticeWire } from './49-sql-practice.js';
import { sqlInterviewList, sqlInterviewWire } from './50-sql-interview.js';
import { SQL_INTERVIEW } from './gen/interview.SQL_INTERVIEW.js';
import { SQL_CONCEPTS } from './gen/sql.SQL_CONCEPTS.js';
import { SQL_DATASETS } from './gen/sql.SQL_DATASETS.js';
import { SQL_LEVELS } from './gen/sql.SQL_LEVELS.js';
import { SQL_PROBLEMS } from './gen/sql.SQL_PROBLEMS.js';
export const sq = { tab:'learn', id:null, q:'', open:{1:true}, ds:store.get('lr.sql.ds') || 'shop' };
export const SQL_ORDER = SQL_LEVELS.flatMap(l=> l.concepts.filter(id=> SQL_CONCEPTS[id]));
export function sqP(id){ try{ return JSON.parse(store.get('lr.sql.p.' + id) || '{}'); }catch(e){ return {}; } }
export function sqSave(id, f){ const p = sqP(id); f(p); p.at = Date.now(); store.set('lr.sql.p.' + id, JSON.stringify(p)); }
export const sqDone = id => !!sqP(id).watched;
export function sqLevelOf(id){ return SQL_LEVELS.find(l=> l.concepts.includes(id)); }
export function sqTabs(){
  const T = [['learn', 'Learn', DS_ICON.learn], ['play', 'Playground', DS_ICON.flask]];
  if(SQL_PROBLEMS.length) T.push(['practice', 'Practice', DS_ICON.code]);
  if(SQL_INTERVIEW.length) T.push(['interview', 'Interview', DS_ICON.learn]);
  return `<nav class="ds-tabs" role="tablist" aria-label="SQL sections">${T.map(([k, t, i])=>
    `<button type="button" role="tab" class="ds-tab" data-sqtab="${k}" aria-selected="${sq.tab===k}">${i}<span>${t}</span></button>`).join('')}</nav>`;
}
export function sqStop(){ if(typeof sqlLessonStop==='function') sqlLessonStop(); }
export function renderSql(){
  const box = $('#sql'); if(!box) return;
  sqStop();
  if(sq.tab==='learn' && sq.id && SQL_CONCEPTS[sq.id]) return sqlRenderLesson();
  if(sq.tab==='play'){ box.innerHTML = `<div class="sq-pg-wrap"><div class="lr-subbar sq-sub">${lrAreaBack('databases')}<span class="lr-crumb">SQL and Relational Databases</span><span class="spacer"></span>${sqTabs()}</div><div id="sq-play"></div></div>`; sqWireTabs(box); sqlPlayground($('#sq-play')); return; }
  let body = '';
  if(sq.tab==='learn') body = sqIndex();
  else if(sq.tab==='practice' && typeof sqlPracticeList==='function') body = sqlPracticeList();
  else if(sq.tab==='interview' && typeof sqlInterviewList==='function') body = sqlInterviewList();
  const lede = 'Write real SQL against a real PostgreSQL database running in your browser, then watch what it does: rows filtered, joined and grouped, index pages searched, transactions kept apart.';
  const head = sq.tab==='learn' ? sqHero(lede) : `<header class="ds-head"><h1>SQL and Relational Databases</h1><p class="ds-lede">${esc(lede)}</p></header>`;
  box.innerHTML = `<div class="ds-in db-mod"><div class="sq-crumbs">${lrAreaBack('databases')}</div>${head}${sqTabs()}<div class="ds-body">${body}</div></div>`;
  sqWireTabs(box);
  if(sq.tab==='learn'){ sqWireIndex(box); dbMachine($('#sq-mach'), 'sql', {live:true, title:'Live: an app on PostgreSQL'}); }
  else if(sq.tab==='practice' && typeof sqlPracticeWire==='function') sqlPracticeWire(box);
  else if(sq.tab==='interview' && typeof sqlInterviewWire==='function') sqlInterviewWire(box);
}
export function sqWireTabs(box){
  const tabs = [...box.querySelectorAll('[data-sqtab]')];
  tabs.forEach((b, i)=>{ b.onclick = ()=> sqGo(b.dataset.sqtab); b.tabIndex = b.getAttribute('aria-selected')==='true' ? 0 : -1;
    b.onkeydown = e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click(); }; });
}
export function sqGo(tab, id){ sq.tab = tab; sq.id = id || null; if(mode!=='sql') setMode('sql'); else { renderSql(); routeSync(); } window.scrollTo(0, 0); }
export function sqOpen(id){ sqGo('learn', id); }
export function sqNext(){
  const last = SQL_ORDER.map(id=> [id, sqP(id).at || 0]).filter(x=> x[1]).sort((a, b)=> b[1] - a[1])[0];
  if(last && !sqDone(last[0])) return {id:last[0], why:'Continue where you left off'};
  const id = SQL_ORDER.find(x=> !sqDone(x));
  return id ? {id, why: last ? 'Next lesson' : 'Start here'} : null;
}
export function sqRows(l, cur){
  const qq = sq.q.trim().toLowerCase();
  return l.concepts.filter(id=> SQL_CONCEPTS[id]).filter(id=> !qq || SQL_CONCEPTS[id].title.toLowerCase().includes(qq) || (SQL_CONCEPTS[id].keywords || []).some(k=> k.toLowerCase().includes(qq))).map(id=>{
    const C = SQL_CONCEPTS[id], p = sqP(id), st = p.watched ? 'done' : p.at ? 'started' : '';
    const ico = st==='done' ? `<span class="ds-st done" aria-label="Complete">${DS_ICON.check}</span>` : st==='started' ? '<span class="ds-st started" aria-label="Started"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
    return `<li class="ds-t${cur===id ? ' cur' : ''}"><button type="button" data-sqles="${id}" ${cur===id ? 'aria-current="page"' : ''}>${ico}<span class="ds-tn">${esc(C.title)}</span>${C.engine==='model' ? '<span class="ds-tl db-model-t" title="This lesson runs on a labelled teaching model, not on PostgreSQL">teaching model</span>' : ''}</button></li>`;
  }).join('');
}
export function sqHero(lede){
  const nx = sqNext();
  return dbHero({id:'sq-mach', kick:'Course 1 · Databases', title:'SQL and Relational Databases', lede,
    facts:[[SQL_ORDER.length, 'lessons'], [SQL_LEVELS.length, 'levels'], [SQL_DATASETS.length, 'practice databases']].concat(SQL_PROBLEMS.length ? [[SQL_PROBLEMS.length, 'problems']] : []),
    done:SQL_ORDER.filter(sqDone).length, all:SQL_ORDER.length,
    next: nx ? {attr:`data-sqles="${nx.id}"`, text:`${nx.why}: ${SQL_CONCEPTS[nx.id].title}`} : null});
}
export function sqIndex(){
  return `<div class="ds-learn db-learn">
    <label class="ds-search">${DS_ICON.search}<input type="search" id="sq-q" placeholder="Find a topic, like LEFT JOIN" value="${esc(sq.q)}" autocomplete="off"></label>
    <ol class="ds-mods">${SQL_LEVELS.map(l=>{
      const ids = l.concepts.filter(id=> SQL_CONCEPTS[id]); if(!ids.length) return '';
      const rows = sqRows(l); if(sq.q && !rows) return '';
      const open = sq.q || sq.open[l.n], d = ids.filter(sqDone).length;
      return `<li class="ds-mod${open ? ' open' : ''}"><button type="button" class="ds-mh" data-sqlv="${l.n}" aria-expanded="${!!open}">${lrRing('ds-mn', String(l.n).padStart(2, '0'), d, ids.length)}<span class="ds-mt"><b>${esc(l.title)}</b><span>${esc(l.blurb)}</span></span>
        <span class="ds-mc"><span class="tnum">${d}/${ids.length}</span> lessons<span class="db-mbar" aria-hidden="true"><i style="width:${Math.round(100*d/ids.length)}%"></i></span></span><svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="ds-topics" ${open ? '' : 'hidden'}>${rows}</ul></li>`; }).join('')}</ol></div>`;
}
export function sqWireIndex(box){
  box.querySelectorAll('[data-sqles]').forEach(b=> b.onclick = ()=> sqOpen(b.dataset.sqles));
  box.querySelectorAll('[data-sqlv]').forEach(b=> b.onclick = ()=>{ const n = b.dataset.sqlv; sq.open[n] = !sq.open[n]; const li = b.parentElement, ul = li.querySelector('.ds-topics'); ul.hidden = !sq.open[n]; li.classList.toggle('open', !ul.hidden); b.setAttribute('aria-expanded', !ul.hidden); });
  const qi = box.querySelector('#sq-q'); if(qi) qi.oninput = ()=>{ sq.q = qi.value; const pos = qi.selectionStart; renderSql(); const n = $('#sq-q'); n.focus(); n.setSelectionRange(pos, pos); };
}
PAGES.sql = {
  el:'#sql', tab:'databases',
  render: renderSql,
  stop: sqStop,
  home(){ sqStop(); sq.id = null; sq.tab = 'learn'; renderSql(); routeSync(); },
  route: ()=> sq.tab==='learn' ? (sq.id ? '/learn/' + sq.id : '') : sq.tab==='play' ? '/play/' + sq.ds : '/' + sq.tab + (sq.tab==='practice' && typeof sqlPracticeRoute==='function' ? sqlPracticeRoute() : ''),
  open(rest){
    const p = (rest || '').split('/');
    if(p[0]==='learn' && SQL_CONCEPTS[p[1]]){ if(!(sq.tab==='learn' && sq.id===p[1] && $('#sq-guide'))){ sq.tab = 'learn'; sq.id = p[1]; renderSql(); } }
    else if(p[0]==='play'){ if(p[1] && SQL_DATASETS.some(d=> d.id===p[1])){ sq.ds = p[1]; store.set('lr.sql.ds', sq.ds); } if(!(sq.tab==='play' && $('#sq-play'))){ sq.tab = 'play'; renderSql(); } }
    else if(p[0]==='practice' && SQL_PROBLEMS.length){ sq.tab = 'practice'; if(typeof sqlPracticeOpen==='function') sqlPracticeOpen(p[1]); renderSql(); }
    else if(p[0]==='interview' && SQL_INTERVIEW.length){ sq.tab = 'interview'; renderSql(); }
    else { sq.tab = 'learn'; sq.id = null; renderSql(); }
  },
  search(add){
    add('SQL and Relational Databases', 'Databases · lessons, Playground and practice', ()=> sqGo('learn'));
    add('SQL Playground', 'Databases · a real PostgreSQL database in your browser', ()=> sqGo('play'));
    SQL_ORDER.forEach(id=> add(SQL_CONCEPTS[id].title, 'SQL lesson · ' + sqLevelOf(id).title, ()=> sqOpen(id)));
  },
};
/* the live parts of the catalog entry (07a-catalog.js LR_TRACKS has its title, words and place) */
if(SQL_ORDER.length) lrTrack({ id:'sql',
  stats:()=> [[SQL_ORDER.length, 'lessons'], [SQL_DATASETS.length, 'practice databases']].concat(SQL_PROBLEMS.length ? [[SQL_PROBLEMS.length, 'problems']] : []),
  progress:()=>{ const d = SQL_ORDER.filter(sqDone).length; return d ? `${d} of ${SQL_ORDER.length} done` : ''; },
  pct:()=> SQL_ORDER.filter(sqDone).length / Math.max(1, SQL_ORDER.length),
  next:()=>{ const n = sqNext(); return n ? `${n.why==='Start here' ? 'Start' : 'Continue'}: ${SQL_CONCEPTS[n.id].title}` : ''; },
  visual:el=> dbMachine(el, 'sql', {title:'Live: queries flowing into PostgreSQL'}),
  kb:sqlKb });
/* Tony's passages for this module (33-tony-kb.js): each lesson's idea, steps and takeaways, and each practice problem
   (its solution marked as a spoiler). The interview questions are indexed through the Interview section's SQL topic. */
export function sqlKb(){
  const out = [], plain = t=> String(t || '').replace(/\*\*/g, ''), lvOf = {};
  SQL_LEVELS.forEach(L=> L.concepts.forEach(id=> lvOf[id] = 'Level ' + L.n + ': ' + L.title));
  SQL_ORDER.forEach(id=>{
    const C = SQL_CONCEPTS[id], open = ()=> sqGo('learn', id), base = {title:C.title, level:lvOf[id] || '', open};
    out.push(Object.assign({id:id + ':idea', sec:'idea', text:plain([C.what, 'Why it matters: ' + C.need, 'Analogy: ' + C.analogy].concat(C.how || []).join(' ')), code:C.sql || ''}, base));
    const say = [...(C.steps || []).map(s=> [s.say, s.why].filter(Boolean).join(' ')), ...Object.values(C.say || {})].filter(Boolean);
    if(say.length) out.push(Object.assign({id:id + ':steps', sec:'steps', text:plain('What the simulation shows: ' + say.join(' '))}, base));
    out.push(Object.assign({id:id + ':recap', sec:'recap', text:plain(['Takeaways: ' + (C.takeaways || []).join(' '), C.mistake ? 'Common mistake: ' + C.mistake : '', ...(C.quiz || []).map(q=> 'Check yourself: ' + q.q + ' ' + (q.why || ''))].join(' '))}, base));
  });
  SQL_PROBLEMS.forEach(P=>{
    const open = ()=>{ sqlPracticeOpen(P.id); sqGo('practice'); }, base = {title:P.title, level:P.level[0].toUpperCase() + P.level.slice(1), open};
    out.push(Object.assign({id:'p:' + P.id, sec:'problem', text:plain('SQL practice problem on the ' + P.dataset + ' database (' + P.tables.join(', ') + '): ' + P.prompt)}, base));
    out.push(Object.assign({id:'p:' + P.id + ':solution', sec:'approach', spoiler:true, text:plain(P.explain + ' Hints: ' + P.hints.join(' ')), code:P.solution}, base));
  });
  return out;
}
window.LR_SQL_DATA = { order: SQL_ORDER, concept: id=> SQL_CONCEPTS[id], setup: x=> sqlSetupOf(x), fmt: v=> sqlFmt(v), datasets: SQL_DATASETS.map(d=> ({id:d.id, tables:d.tables})) };
