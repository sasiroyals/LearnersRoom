/* 07d-meta.js: what the shell knows about the tracks before their bundles arrive (Phase 2, B2). LR_META is written
   by build.py from the same content the bundles carry: course chapters and lesson titles, System Design, DSA and
   Important 150 titles, every practice problem id and the free previews. Home, search and the Practice hub read it,
   so their counts and titles are right without fetching a track. The progress keys below are the ones the tracks
   themselves write, kept here so both sides read the same thing. */
import { LR_META } from './gen/meta.js';
import { store } from './00-core.js';
export const coLangName = lg => lg==='java' ? 'Java' : 'Python';
export function coDone(id){ return store.get('lr.course.done.'+id)==='1'; }
export const solvedKey = id => 'cs.solved.py.' + id;
export const isSolved = id => store.get(solvedKey(id)) === '1';
/* course lessons from LR_META: [{id, title, name, c: chapter, lg}] */
export function metaLessons(lg){ return [].concat(...LR_META.course[lg].map(c=> c.lessons.map(([id, title, name])=> ({id, title, name, c, lg})))); }
export function metaLesson(id){ for(const lg of ['py','java']){ const l = metaLessons(lg).find(x=> x.id===id); if(l) return l; } return null; }
export function metaSd(id){ return LR_META.sd.concepts[id] ? {title: LR_META.sd.concepts[id], kind:'concept'} : LR_META.sd.problems[id] ? {title: LR_META.sd.problems[id], kind:'problem'} : null; }
/* each track's own progress records, read here so My Plan, Home and search can tell what is done without the track's
   code: DSA lessons (27-dsa.js), Important 150 (29-i150.js), System Design labs (20-ops.js), Playground challenges
   and the daily fix (24d-challenges.js, 24e-challenge-modes.js) */
export const dsP = id => { try{ return JSON.parse(store.get('lr.dsa.' + id) || 'null') || {}; }catch(e){ return {}; } };
export const dsDone = id => !!dsP(id).watched;  /* questions are optional: watching to the end completes a lesson */
export const ivP = id => { try{ return JSON.parse(store.get('lr.i150.' + id) || 'null') || {}; }catch(e){ return {}; } };
export const ivSolved = id => !!ivP(id).solved;
export const chKey = (id, k)=> 'lr.build.ch.' + id + '.' + k;
export function chP(id){ try{ return JSON.parse(store.get(chKey(id, 'p')) || 'null') || {}; }catch(e){ return {}; } }
export const CH_LEVELS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
export function chLevelName(l){ return (CH_LEVELS.find(x=> x[0]===l) || [l, l])[1]; }
export const opKey = id=> 'lr.op.' + id;
export function opSaved(id){ try{ return JSON.parse(store.get(opKey(id)) || '{}'); }catch(e){ return {}; } }
export const chJSON = (k, d)=>{ try{ const v = JSON.parse(store.get(k) || 'null'); return v==null ? d : v; }catch(e){ return d; } };
export function chDailyLog(){ const L = chJSON(CH_DAILY_KEY, {}); return L && typeof L==='object' && !Array.isArray(L) ? L : {}; }
export const CH_DAILY_KEY = 'lr.build.daily', CH_DAILY_D = 'lr.build.daily.d', CH_IVLOG = 'lr.build.ivlog';
