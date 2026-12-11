/* 12b-focus.js: a focused workspace for one System Design topic.
   Only the current concept or problem is on screen. Other topics live in a collapsible "Topics" panel (search,
   the full list, previous and next). The walkthrough or lesson beside the simulation can be hidden so the
   simulation takes the whole width, and Focus also hides the site header and the summary. Both choices are kept. */
import { $, esc, lrOn, store } from './00-core.js';
import { mode } from './00d-modes.js';
import { sd, sdD, sdGo, sdOpen, sdProb } from './12-design.js';
import { ar, arDraw, arSeq } from './12a-arch.js';
import { SD_PROBLEMS } from './gen/design.SD_PROBLEMS.js';
import { SD_CONCEPTS } from './gen/design.SD_CONCEPTS.js';
export const sdUI = { panel: store.get('lr.sd.panel')!=='0', focus: store.get('lr.sd.focus')==='1', drawer:false, drCat:null, q:'' };

export function sdDrawerHtml(ri, ready, isC){
  return `<div class="sd-scrim" id="sd-scrim" hidden></div>
  <aside class="sd-drawer" id="sd-drawer" aria-label="Switch topic" hidden>
    <div class="sd-dr-top"><b>Switch topic</b><button type="button" class="ghost ws-btn" id="sd-dr-x" aria-label="Close the topic list">Close</button></div>
    <div class="seg-tabs sd-dr-cats" role="tablist" aria-label="Topic type"><button role="tab" data-drcat="concepts">Concepts</button><button role="tab" data-drcat="problems">Design problems</button></div>
    <input type="search" class="sd-dr-q" id="sd-dr-q" placeholder="Find a topic" aria-label="Find a topic" autocomplete="off">
    <nav class="sd-dr-list" id="sd-dr-list" aria-label="Topics"></nav>
    <div class="sd-dr-foot lr-pn">
      <button type="button" class="lr-pn-b" id="sd-prev" ${ri>0?'':'disabled'} title="${ri>0?esc(ready[ri-1].title):''}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Previous ${isC?'concept':'problem'}</span></button>
      <button type="button" class="lr-pn-b" id="sd-next" ${ri<ready.length-1?'':'disabled'} title="${ri<ready.length-1?esc(ready[ri+1].title):''}"><span>Next ${isC?'concept':'problem'}</span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
    </div>
  </aside>`;
}
export function sdDrawerList(){
  const cat = sdUI.drCat || sd.cat, q = sdUI.q.trim().toLowerCase(), C = cat==='concepts';
  const D = sdD(), cats = C ? D.cc : D.pc, store_ = C ? SD_CONCEPTS : SD_PROBLEMS;
  const groups = (C ? D.st : D.ps).map(s=>[s.title, cats.filter(c=>c.stage===s.id)]);
  const match = c=> !q || (c.title + ' ' + (c.focus||'')).toLowerCase().includes(q);
  const h = groups.map(([t, cs])=>{ cs = cs.filter(match); if(!cs.length) return '';
    return `<h3>${esc(t)}</h3><ul>` + cs.map(c=>{ const on = c.id===sd.id, ok = !!store_[c.id];
      return `<li><button type="button" class="sd-dr-item${on?' on':''}" data-drgo="${c.id}" ${ok?'':'disabled'} ${on?'aria-current="page"':''}><span class="sd-i">${cats.indexOf(c)+1}</span><span class="sd-dr-t">${esc(c.title)}</span>${on ? '<span class="sd-dr-here">here</span>' : ok ? '' : '<span class="sd-dr-here">soon</span>'}</button></li>`; }).join('') + `</ul>`; }).join('');
  const box = $('#sd-dr-list'); if(!box) return;
  box.innerHTML = h || `<p class="sd-dr-none">No topic matches “${esc(sdUI.q)}”.</p>`;
  document.querySelectorAll('#sd-drawer [data-drcat]').forEach(b=> b.setAttribute('aria-selected', b.dataset.drcat===cat));
  box.querySelectorAll('[data-drgo]:not([disabled])').forEach(b=> b.onclick = ()=> sdOpen(b.dataset.drgo, 0, cat));
}
/* open or close the topic list */
export function sdTopics(open){
  const d = $('#sd-drawer'), s = $('#sd-scrim'), b = $('#sd-topics');
  sdUI.drawer = !!open && !!d;
  if(!d) return;
  d.hidden = !sdUI.drawer; s.hidden = !sdUI.drawer; b.setAttribute('aria-expanded', sdUI.drawer);
  if(sdUI.drawer){
    const sub = $('.sd-sub'); d.style.top = s.style.top = (sub ? Math.max(0, sub.getBoundingClientRect().bottom) : 0) + 'px';
    sdUI.drCat = sd.cat; sdUI.q = ''; $('#sd-dr-q').value = ''; sdDrawerList();
    const on = d.querySelector('.sd-dr-item.on'); if(on) on.scrollIntoView({block:'center'});
    $('#sd-dr-q').focus({preventScroll:true});
  } else if(document.activeElement && d.contains(document.activeElement)) b.focus();
}
export function sdApplyUI(){
  const root = $('#sd'), inProb = mode==='design' && sd.view==='prob';
  $('#app').classList.toggle('sd-focus', inProb && sdUI.focus);
  if(!root) return;
  root.classList.toggle('sd-nopanel', inProb && !sdUI.panel);
  const p = $('#sd-panel-t'), f = $('#sd-focus-t');
  if(p) p.setAttribute('aria-pressed', sdUI.panel);
  if(f){ f.setAttribute('aria-pressed', sdUI.focus); f.querySelector('span').textContent = sdUI.focus ? 'Exit focus' : 'Focus'; }
}
export function sdSetPanel(on){ sdUI.panel = !!on; store.set('lr.sd.panel', on ? '1' : '0'); sdApplyUI(); sdRefit(); }
/* Focus hides the header, the summary and the walkthrough; leaving it brings the walkthrough back as it was */
export function sdSetFocus(on){
  on = !!on; if(on===sdUI.focus) return;
  sdUI.focus = on; store.set('lr.sd.focus', on ? '1' : '0');
  if(on){ sdUI.panelBefore = sdUI.panel; sdUI.panel = false; } else if(sdUI.panelBefore!==undefined) sdUI.panel = sdUI.panelBefore;
  store.set('lr.sd.panel', sdUI.panel ? '1' : '0');
  sdApplyUI(); sdRefit();
}
/* the diagram is sized to its column: redraw it once the column changes width */
export function sdRefit(){ requestAnimationFrame(()=>{ if(ar.on && $('#ar-canvas')) arDraw(ar.k ? arSeq(sdProb())[ar.k-1] : null, false); else if(!sd.pending && $('#sd-canvas') && sd.mode!=='op' && !(sd.mode==='play' && (sdProb().play || sdProb().lab))) sdGo(sd.k, false); }); }
export function sdWireFocus(){
  $('#sd-topics').onclick = ()=> sdTopics(!sdUI.drawer);
  $('#sd-dr-x').onclick = ()=> sdTopics(false);
  $('#sd-scrim').onclick = ()=> sdTopics(false);
  $('#sd-dr-q').oninput = e=>{ sdUI.q = e.target.value; sdDrawerList(); };
  $('#sd-dr-q').onkeydown = e=>{ if(e.key==='Enter'){ const b = $('#sd-dr-list [data-drgo]:not([disabled])'); if(b) b.click(); } };
  document.querySelectorAll('#sd-drawer [data-drcat]').forEach(b=> b.onclick = ()=>{ sdUI.drCat = b.dataset.drcat; sdDrawerList(); });
  $('#sd-panel-t').onclick = ()=> sdSetPanel(!sdUI.panel);
  $('#sd-focus-t').onclick = ()=> sdSetFocus(!sdUI.focus);
  sdUI.drawer = false;
  sdApplyUI();
}
/* T: topics, W: walkthrough, F: focus, Esc: close the topic list or leave focus */
document.addEventListener('keydown', e=>{
  if(mode!=='design' || sd.view!=='prob' || e.altKey || e.ctrlKey || e.metaKey) return;
  if(e.key==='Escape'){ if(sdUI.drawer){ e.preventDefault(); sdTopics(false); } else if(sdUI.focus && !document.querySelector('#ws-keysbox')){ sdSetFocus(false); } return; }
  if(e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
  const k = e.key.toLowerCase();
  if(k==='t'){ e.preventDefault(); sdTopics(!sdUI.drawer); }
  else if(k==='w' && !sdUI.drawer){ e.preventDefault(); sdSetPanel(!sdUI.panel); }
  else if(k==='f' && !sdUI.drawer){ e.preventDefault(); sdSetFocus(!sdUI.focus); }
});
/* the list page and other pages never keep the focus layout */
lrOn('render:design', ()=> sdApplyUI());
lrOn('mode', ()=> sdApplyUI());
