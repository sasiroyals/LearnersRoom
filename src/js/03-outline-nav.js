/* 03-outline-nav.js: Course outline, trophies, step dots and lesson navigation. */
/* ---------------- outline ---------------- */
import { $, esc, store } from './00-core.js';
import { lang, paused, running, setPaused, stopAnims } from './00d-modes.js';
import { toast } from './00e-ui.js';
import { L, LESSON_ID, STEPS } from './01-alias-content.js';
import { ICON, canAdvance, pick, playScene, renderCode, renderExplain, renderScene, setStep, step } from './02-alias-lesson.js';
import { BUILT, lessonId, openTL, setLessonId, topicOf } from './08-trace-lessons.js';
import { Auth } from './10-auth.js';
import { goHome } from './11-boot.js';
import { CURRICULUM, TL_LESSONS } from './gen/data.js';
export function trophyKey(lg, id){ return 'cs.trophy.'+lg+'.'+((id && id!=='alias') ? id : LESSON_ID); }
export function hasTrophy(lg, id){ return store.get(trophyKey(lg, id))==='1'; }
/* Topic keys like "10" are integer-like, so plain object order would put them before "01": always sort. */
export function inTopicOrder(o){ return Object.keys(o).sort().map(k=>o[k]); }
export const ALL_LESSONS = { get py(){ return [].concat(...inTopicOrder(BUILT.py)); }, get java(){ return [].concat(...inTopicOrder(BUILT.java)); } };
export function lessonTitle(id){ return id==='alias' ? 'Why did both lists change?' : TL_LESSONS[id].title; }
export const openTopics = {py:new Set(), java:new Set()};
export function renderOutline(){
  const C = CURRICULUM[lang], B = BUILT[lang], curT = topicOf(lang, lessonId);
  if(curT) openTopics[lang].add(curT);
  let h = `<h3>${esc(L[lang].name)} course</h3>`, lvl = null;

  C.forEach(t=>{
    if(t.level!==lvl){ lvl = t.level; const nT = C.filter(x=>x.level===lvl); const nb = nT.reduce((c,x)=>c+(B[x.n]||[]).length,0);
      h += `<div class="level"><span>${esc(lvl.replace(/^Level \d+: /,''))}</span><span class="lvl-n">${nb ? nb+(nb===1?' lesson':' lessons') : 'coming soon'}</span></div>`; }
    const built = (B[t.n]||[]).map(id=>({lesson:id, title:lessonTitle(id)}));
    const subs = built.concat(t.subs.slice(built.length));
    const total = subs.length, done = built.filter(s=>hasTrophy(lang, s.lesson)).length;
    const open = openTopics[lang].has(t.n);
    h += `<div class="topic${built.length?'':' later'}"><button class="topic-btn" aria-expanded="${open}" data-topic="${t.n}"><span class="tnum">${t.n}</span><span>${esc(t.t)}</span><span class="tcount" title="${done} of ${total} complete${built.length?'':', not built yet'}">${built.length ? done+'/'+total : '·'}</span></button>`;
    h += `<ul class="subs"${open?'':' hidden'}>` + subs.map(s=> s.lesson
      ? `<li><button class="sub${s.lesson===lessonId?' active':''}${hasTrophy(lang, s.lesson)?' done':''}"${s.lesson===lessonId?' aria-current="page"':''} data-lesson="${s.lesson}">${esc(s.title)}</button></li>`
      : `<li><button class="sub" disabled>${esc(s)}<span class="soon">coming soon</span></button></li>`).join('') + `</ul></div>`;
  });
  $('#outline').innerHTML = h;
  $('#outline').querySelectorAll('.topic-btn').forEach(b=> b.onclick = ()=>{ const ul=b.nextElementSibling; ul.hidden=!ul.hidden; b.setAttribute('aria-expanded', !ul.hidden); openTopics[lang][ul.hidden?'delete':'add'](b.dataset.topic); });
  $('#outline').querySelectorAll('[data-lesson]').forEach(ls=> ls.onclick = ()=>{ openLesson(ls.dataset.lesson); if(innerWidth<=980) setOutline(false); });
  const ct = C.find(t=>t.n===curT);
  $('#crumbs').textContent = `${L[lang].name} › ${ct ? ct.n+' '+ct.t : ''}`;
  /* lesson completions are counted on the home page and in My Plan; the header no longer shows trophies */
}
/* The lesson list is always shown on wide screens. On narrow screens it slides out:
   tapping the Lessons tab again opens and closes it. */
export function setOutline(open){ $('#main').classList.toggle('no-outline', !open); }
$('#scrim').onclick = ()=> setOutline(false);
if(innerWidth<=980) setOutline(false);
addEventListener('resize', ()=>{ if(innerWidth>980) setOutline(true); });

/* ---------------- dots ---------------- */
export function renderDots(){
  $('#dots').innerHTML = STEPS.map((s,i)=>`<button class="dot${i<step?' seen':''}${i===step?' now':''}${i>0&&STEPS[i-1].phase!==s.phase?' gap':''}" aria-label="Step ${i+1}: ${esc(pick(s.title))}" ${i>maxSeen?'disabled':''} data-i="${i}"></button>`).join('');
  $('#dots').querySelectorAll('.dot').forEach(d=> d.onclick = ()=> go(+d.dataset.i));
}
export let maxSeen = 0;

/* ---------------- navigation ---------------- */
export function render(animate){
  const s = renderScene();
  renderExplain(); renderCode(); renderDots();
  if(animate) playScene(s); else stopAnims();
}
export function go(i, animate=true){ setStep(Math.max(0, Math.min(STEPS.length-1, i))); maxSeen = Math.max(maxSeen, step); render(animate); }
export function next(){
  if(!canAdvance()) return;
  if(step === STEPS.length-1){ finish(); return; }
  go(step+1, true);
}
export function back(){ if(step>0) go(step-1, false); }
export function replay(){ if(paused) togglePause(); render(true); }
export function togglePause(){
  setPaused(!paused);
  running.forEach(a=>{ try{ paused ? a.pause() : a.play(); }catch(e){} });
  $('#canvas').classList.toggle('paused', paused);
  const b = $('#b-pause'); if(b){ b.innerHTML = paused?ICON.play:ICON.pause; b.setAttribute('aria-label', (paused?'Resume':'Pause')+' animation'); }
}
export function finish(){ finishLesson('alias'); }
export function finishLesson(id){
  const had = hasTrophy(lang, id);
  if(!had){ store.set(trophyKey(lang, id),'1'); if(typeof Auth!=='undefined') Auth.save(); }
  const all = ALL_LESSONS[lang], nxt = all[all.indexOf(id)+1];
  const stop = t => /[?!.]$/.test(t) ? t : t + '.';
  toast((had ? 'Lesson complete.' : 'Trophy earned: ' + stop(lessonTitle(id))) + (nxt ? ' Next: ' + lessonTitle(nxt) : ' You finished the whole course!'));
  if(nxt) return openLesson(nxt);
  renderOutline(); goHome();
}
/* The label for the last button of a lesson: say where it goes. */
export function finishLabel(id){ const all = ALL_LESSONS[lang]; return all[all.indexOf(id)+1] ? 'Next lesson' : 'Finish the course'; }
export let lessonOpened = false;
export function openLesson(id){
  lessonOpened = true;
  if(!ALL_LESSONS[lang].includes(id)) id = 'alias';
  store.set('cs.last.'+lang, id);
  if(id==='alias'){ setLessonId('alias'); $('#tl').hidden = true; $('#canvas').hidden = false; $('.lesson-title').textContent = lessonTitle('alias'); renderOutline(); go(0); }
  else { stopAnims(); renderOutline(); return openTL(id).then(renderOutline); }
}
