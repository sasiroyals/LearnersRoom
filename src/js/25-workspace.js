/* 25-workspace.js: the coding workspace around the practice editor.
   Focus mode hides the header and the problem so only the code is left. Notes are kept per problem
   (lr.notes.<id>, synced with the account like the rest of progress). Code autosaves as you type and
   says so. "?" lists every keyboard shortcut. */
import { $, lrOn, store } from './00-core.js';
import { mode, setMode } from './00d-modes.js';
import { pr } from './04-tracer.js';
import { ALL_PROBLEMS, curSel, openBlankEditor, openProblem } from './07-practice.js';
import { sx } from './19-search.js';
export const ws = { focus:false, notes: store.get('lr.notes.open')==='1' };

export function wsNoteKey(){ const s = curSel(); if(!s) return null; if(s.kind==='problem') return 'lr.notes.' + s.id; if(s.kind==='blank') return 'lr.notes.blank'; return s.id ? 'lr.notes.ex.' + s.id : null; }
export let wsSavedT = 0;
export function wsSaved(){
  const el = $('#pr-saved'); if(!el) return;
  clearTimeout(wsSavedT); el.textContent = 'Saving…';
  wsSavedT = setTimeout(()=>{ el.textContent = 'Saved'; wsSavedT = setTimeout(()=>{ el.textContent = ''; }, 1800); }, 350);
}
export function wsSync(){
  const k = wsNoteKey(), box = $('#pr-notes'), t = $('#pr-notes-t');
  $('#ws-notes').hidden = !k;
  box.hidden = !(ws.notes && k);
  $('#ws-notes').setAttribute('aria-pressed', String(!box.hidden));
  if(k){ t.value = store.get(k) || ''; t.dataset.key = k; const s = curSel(); $('#pr-notes-l').textContent = s.kind==='problem' ? 'Your notes on ' + s.title : 'Your notes'; }
  $('#ws-focus').setAttribute('aria-pressed', String(ws.focus));
  $('#ws-focus').textContent = ws.focus ? 'Exit focus' : 'Focus';
}
export function wsSetFocus(on){
  ws.focus = !!on && mode==='practice' && pr.view!=='list';
  $('#app').classList.toggle('ws-focus', ws.focus);
  wsSync();
  if(ws.focus) $('#pr-code').focus();
}
export function wsToggleNotes(){
  if(!wsNoteKey()) return;
  ws.notes = $('#pr-notes').hidden; store.set('lr.notes.open', ws.notes ? '1' : '0');
  wsSync(); if(ws.notes) $('#pr-notes-t').focus();
}
$('#pr-notes-t').addEventListener('input', e=>{ const k = e.target.dataset.key; if(!k) return; const v = e.target.value; v.trim() ? store.set(k, v) : store.set(k, ''); wsSaved(); });
$('#ws-notes').onclick = wsToggleNotes;
$('#ws-focus').onclick = ()=> wsSetFocus(!ws.focus);
$('#ws-keys').onclick = ()=> wsKeys(true);

/* the editor redraws through renderPractice; leaving the page ends focus mode */
lrOn('render:practice', ()=>{ if((pr.view==='list' || pr.view==='hub') && ws.focus) wsSetFocus(false); else wsSync(); });
lrOn('mode:leave', m=>{ if(m!=='practice' && ws.focus) wsSetFocus(false); });

export const WS_KEYS = [
  ['Everywhere', [['/', 'Search lessons, problems and labs'], ['Ctrl K', 'Search from anywhere, even while typing'], ['?', 'Show this list'], ['Esc', 'Close a dialog, or leave focus mode']]],
  ['Code editor', [['Ctrl Enter', 'Run the examples, or run your code'], ['Tab', 'Indent four spaces'], ['Alt F', 'Focus mode on or off'], ['Alt N', 'Show or hide your notes']]],
  ['Stepping through code', [['← →', 'Step back and forward']]],
  ['Lessons', [['← →', 'Previous and next step']]],
  ['Algorithm visualizers', [['Space', 'Play or pause'], ['← →', 'Step back and forward']]],
  ['Architecture playground', [['Ctrl Z', 'Undo'], ['Ctrl Shift Z', 'Redo (Ctrl Y works too)'], ['C', 'Connect the selected part: arrows choose, Enter connects'], ['Ctrl D', 'Duplicate the selected part'], ['Delete', 'Remove the selected part or wire'], ['Alt ←↑→↓', 'Move the selected part'], ['Shift F10', 'Actions for the focused part or wire'], ['Esc', 'Cancel a connection, or clear the selection']]],
];
export function wsKeys(open){
  let d = $('#ws-keysbox');
  if(!open){ if(d){ d.remove(); const b = $('#ws-keys'); if(b && b.offsetParent) b.focus(); } return; }
  if(d) return;
  d = document.createElement('div'); d.id = 'ws-keysbox'; d.className = 'ws-keys';
  d.innerHTML = `<div class="ws-keys-card" role="dialog" aria-modal="true" aria-labelledby="ws-keys-h"><div class="ws-keys-top"><h2 id="ws-keys-h">Keyboard shortcuts</h2><button type="button" class="ghost" id="ws-keys-x" aria-label="Close">✕</button></div>` +
    WS_KEYS.map(([g, L])=> `<h3>${g}</h3><dl>${L.map(([k, v])=> `<div><dt>${k.split(' ').map(x=>`<kbd>${x}</kbd>`).join(' ')}</dt><dd>${v}</dd></div>`).join('')}</dl>`).join('') +
    `<p class="ws-keys-foot">On a Mac, Ctrl can be Cmd and Alt is Option.</p></div>`;
  document.body.append(d);
  d.onclick = e=>{ if(e.target===d) wsKeys(false); };
  $('#ws-keys-x').onclick = ()=> wsKeys(false);
  $('#ws-keys-x').focus();
}
document.addEventListener('keydown', e=>{
  const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
  if(e.key==='Escape'){ if($('#ws-keysbox')){ e.preventDefault(); wsKeys(false); return; } if(ws.focus && !(typeof sx!=='undefined' && sx.open)){ wsSetFocus(false); return; } }
  if(e.key==='?' && !typing && !e.ctrlKey && !e.metaKey && mode!=='auth'){ e.preventDefault(); wsKeys(!$('#ws-keysbox')); return; }
  if(mode==='practice' && e.altKey && !e.ctrlKey && !e.metaKey && pr.view!=='list'){
    if(e.code==='KeyF'){ e.preventDefault(); wsSetFocus(!ws.focus); }
    else if(e.code==='KeyN'){ e.preventDefault(); wsToggleNotes(); }
  }
});
window.LR_WS = { ws, setFocus: wsSetFocus, toggleNotes: wsToggleNotes, keys: wsKeys, open: openProblem, blank: openBlankEditor, go: m=> setMode(m), problems: ()=> ALL_PROBLEMS.map(p=> p.id) };
