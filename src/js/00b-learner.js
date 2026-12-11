/* 00b-learner.js: whose work is in this browser.
   Several learners can share one browser, each with a profile on this device (or their Google account, when the
   site has Google sign-in). Everything a learner makes is kept under a key that starts with lr. or cs.; the few
   keys in LR_KEYS.device belong to the browser itself. The plain keys always hold the work of whoever is signed
   in now (or of the guest, when nobody is). Switching learner parks those keys in that learner's box
   (lr.acct.<id>, the guest's is lr.acct.~guest) and brings back the next learner's box, so nobody sees another
   learner's progress, notes, submissions, interviews or Tony conversations.
   A switch is written to a journal (lr.switch) before it starts and finished on the next page load if the tab
   was closed half way, so a learner's work is never lost or left showing to the next person.
   A new module needs no change here: its keys belong to the learner unless they are listed as device keys.
   tests/e2e/check_two_learners.cjs and tests/test_learner_keys.py check this. */
import { mem, store } from './00-core.js';
export const LR_KEYS = {
  /* the browser's own keys: who is signed in, the boxes, the theme, Google sign-in; never parked or sent anywhere */
  device: ['lr.users', 'lr.session', 'lr.acct', 'lr.switch', 'lr.theme', 'lr.cloud', 'lr.flash', 'lr.moved', 'lr.ai', 'lr.bak', 'lr.schema'],
  /* a learner's work that also follows their Google account to other devices; the account API accepts exactly
     these (SYNC in infra/cdk/lambda/api/handler.py) */
  sync: ['cs.trophy', 'cs.last', 'cs.solved', 'cs.draft', 'lr.course', 'lr.sd', 'lr.op', 'lr.algo', 'lr.drill', 'lr.daily',
         'lr.plan', 'lr.notes', 'lr.dsa', 'lr.i150', 'lr.build', 'lr.coach', 'lr.iq', 'lr.last',
         'lr.sql', 'lr.nosql', 'lr.ml', 'lr.llm', 'lr.aisd'],
  /* a learner's own that stays in this browser: Tony's conversations never leave it, nor does an interview in progress */
  local: ['lr.tony', 'lr.cx', 'cs.lang']
};
export const lrKeyRe = list => new RegExp('^(' + list.map(p=> p.replace(/\./g, '\\.')).join('|') + ')(\\.|$)');
export const LR_DEVICE = lrKeyRe(LR_KEYS.device), LR_SYNC = lrKeyRe(LR_KEYS.sync);
/* true for every key that belongs to the learner signed in now */
export const lrMine = k => /^(lr|cs)\./.test(k) && !LR_DEVICE.test(k);
export const LR_BOX = id => 'lr.acct.' + (id || '~guest');
export const LR_SESSION = 'lr.session', LR_SWITCH = 'lr.switch';

/* writes that skip the other-tab guard below, used only while this page moves learners in and out */
export const lrRaw = k => { try{ const v = localStorage.getItem(k); if(v!==null) return v; }catch(e){} return k in mem ? mem[k] : null; };
export const lrJSON = k => { try{ return JSON.parse(lrRaw(k) || 'null'); }catch(e){ return null; } };
export const lrDrop = k => { delete mem[k]; try{ localStorage.removeItem(k); }catch(e){} };
export function lrStorageErr(){
  const e = new Error('storage full'); e.friendly = 'This browser’s storage is full, so switching learner now could lose work. Nothing was moved. Use “Save progress to a file” first, then try again.'; return e;
}
/* a write that must land: if the browser refuses it (storage full), say so instead of carrying on without it */
export function lrPut(k, v){
  mem[k] = v;
  let ok = false; try{ localStorage.setItem(k, v); ok = localStorage.getItem(k)===v; }catch(e){}
  if(!ok && lrHasStorage()) throw lrStorageErr();
}
export function lrHasStorage(){ try{ const t = '__lr_probe'; localStorage.setItem(t, '1'); localStorage.removeItem(t); return true; }catch(e){ return false; } }
/* every key of the learner signed in now, with its value */
export function lrMineKeys(){
  const out = {};
  try{ for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if(k && lrMine(k)) out[k] = localStorage.getItem(k); } }catch(e){}
  Object.keys(mem).forEach(k=>{ if(lrMine(k) && !(k in out)) out[k] = mem[k]; });
  return out;
}
export function lrClearMine(only){
  const keys = Object.keys(lrMineKeys()).filter(k=> !only || only(k));
  keys.forEach(lrDrop);
}
/* the plain keys go into this learner's box, then leave the plain keys; a box that is already there (a switch that
   was cut off) keeps anything the plain keys no longer have. only(k) limits what is parked. */
export function lrPark(id, only){
  const box = Object.fromEntries(Object.entries(lrMineKeys()).filter(([k])=> !only || only(k)));
  const old = lrJSON(LR_BOX(id));
  if(old) Object.entries(old).forEach(([k, v])=>{ if(!(k in box) && typeof v==='string') box[k] = v; });
  if(Object.keys(box).length) lrPut(LR_BOX(id), JSON.stringify(box));
  lrClearMine(only);
}
/* the learner's box comes back into the plain keys; the box is removed only once every key is back.
   merge(boxValue, plainValue): for a key that is in the plain keys too (Google sign-in joining a box with the work
   done here as a guest); without it the box's value wins */
export function lrRestore(id, merge){
  const box = lrJSON(LR_BOX(id));
  if(!box) return false;
  Object.entries(box).forEach(([k, v])=>{
    if(!lrMine(k) || typeof v!=='string') return;
    const here = lrRaw(k);
    lrPut(k, merge && here!==null && here!==v ? merge(v, here) : v);
  });
  lrDrop(LR_BOX(id));
  return true;
}
/* move from whoever is signed in to `to` (a profile id, or '' for the guest). keep: the next learner takes over the
   work now in the plain keys instead of parking it (a guest who adds a profile keeps what they did as a guest). */
export function lrSwitch(to, keep){
  const from = lrRaw(LR_SESSION) || '';
  if(from===to && !lrRaw(LR_SWITCH)) return;
  lrPut(LR_SWITCH, JSON.stringify({from, to, keep: !!keep, at: Date.now()}));
  lrFinishSwitch();
}
export function lrFinishSwitch(){
  const j = lrJSON(LR_SWITCH); if(!j) return false;
  if(typeof j.from!=='string' || typeof j.to!=='string'){ lrDrop(LR_SWITCH); return false; }
  if((lrRaw(LR_SESSION) || '')!==j.to){
    if(!j.keep) lrPark(j.from);
    lrPut(LR_SESSION, j.to);
  }
  if(!j.keep) lrRestore(j.to);
  lrDrop(LR_SWITCH);
  return true;
}
/* a switch cut off by a closed tab finishes before any page reads a learner's keys */
try{ if(lrFinishSwitch()) console.info('Finished switching learner after an interrupted switch'); }
catch(e){ console.warn('Could not finish an interrupted switch of learner; it will be tried again on the next load', e); }

/* Another tab may switch learner while this one is open. From then on this page's writes would land in the next
   learner's keys, so they stay in this page's memory only, and the page reloads to show who is signed in now. */
export let lrWho = lrRaw(LR_SESSION) || '';
export const lrStale = ()=>{ try{ return (localStorage.getItem(LR_SESSION) || '')!==lrWho || localStorage.getItem(LR_SWITCH)!==null; }catch(e){ return false; } };
{
  const plain = store.set;
  store.set = (k, v)=>{ if(lrMine(k) && lrStale()){ mem[k] = v; return; } plain.call(store, k, v); };
}
window.addEventListener('storage', e=>{
  if(e.key!==LR_SESSION && e.key!=='lr.cloud.who' && e.key!==null) return;
  if(e.key===LR_SESSION && (e.newValue || '')===lrWho) return;
  try{ sessionStorage.setItem('lr.flash', 'Learners Room was switched to another learner in a different tab, so this tab now shows that learner.'); }catch(err){}
  location.reload();
});
/* this page itself changes who is signed in without a reload (Google sign-in finishing): its own writes stay live */
export function lrSetSession(id){ lrPut(LR_SESSION, id); lrWho = id; }
