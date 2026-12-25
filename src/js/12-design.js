/* 12-design.js: System Design mode. Two lists: Concepts (the basics, taught as step-by-step chapters next to a lesson)
   and Design problems (a live step-through simulation of requests moving through the architecture, next to an
   interview walkthrough). Both are data: content/design/*.toml become SD_CATALOG and SD_PROBLEMS, and
   content/design/concepts/*.toml become SD_STAGES, SD_CONCEPT_CATALOG and SD_CONCEPTS (injected by build.py). */
import { LR_META } from './gen/meta.js';
import { $, RM, esc, lrAdv, lrEmit, lrMark, store } from './00-core.js';
import { lrSteps } from './00a-steps.js';
import { lrHas, lrMaybe, lrMod, lrWith } from './00c-loader.js';
import { mode, setMode } from './00d-modes.js';
import { drStart, labStart, lmOpen, mlOpen, nqOpen, opLabStart, sqOpen } from './00f-late.js';
import { SD_KIND, SD_RIG } from './12-parts.js';
import { ar, arDraw, arOpen, arReset, arSeq, arShow, arStop } from './12a-arch.js';
import { sdDrawerHtml, sdTopics, sdUI, sdWireFocus } from './12b-focus.js';
import { SD_JOURNEY, sdJourney, sdJourneyBind } from './12c-journey.js';
import { evOpen, evStop } from './12d-evolution.js';
import { chCtaBind, chLessonCta, chTopBtn } from './12y-sd-build-cta.js';
import { sdNextDeck } from './12z-sd-start.js';
import { plStart, plStop } from './13-play.js';
import { stOperate, stShow, stStop, stWords } from './13s-story.js';
import { RIG_GLYPH, RIG_KINDS } from './17-rig.js';
import { s3Fit, s3Grid, s3Image, s3Light, s3Picture, s3Plate, s3Road } from './17b-scene.js';
import { OPS, OP_LABS, opStart, opStop } from './20-ops.js';
import { SD_GLOSSARY } from './gen/design.SD_GLOSSARY.js';
import { SD_CATALOG } from './gen/design.SD_CATALOG.js';
import { SD_PROBLEMS } from './gen/design.SD_PROBLEMS.js';
import { SD_PSTAGES } from './gen/design.SD_PSTAGES.js';
import { SD_STAGES } from './gen/design.SD_STAGES.js';
import { SD_CONCEPT_CATALOG } from './gen/design.SD_CONCEPT_CATALOG.js';
import { SD_CONCEPTS } from './gen/design.SD_CONCEPTS.js';
import { AI_PSTAGES } from './gen/design.AI_PSTAGES.js';
import { AI_CATALOG } from './gen/design.AI_CATALOG.js';
import { AI_STAGES } from './gen/design.AI_STAGES.js';
import { AI_CONCEPT_CATALOG } from './gen/design.AI_CONCEPT_CATALOG.js';
export const sd = { deck:'sd', seen:{}, quiz:{}, cat: store.get('lr.sd.cat')==='problems' ? 'problems' : 'concepts', view:'list', id:null, sim:0, k:0, sec:0, play:null, anim:null, sel:null, pending:0, answers:{}, deepPick:{}, keepScroll:false, full:false, mode:'watch', run:'live' };
export const SD_GRADE = {Weak:0, Good:1, Strong:2};
/* Problems retired in the December 2026 rebuild, each mapped to the closest problem that replaced it, so old links,
   bookmarks, My Plan tasks, Coach history and "continue where you left off" still open something sensible. The aliases
   are non-enumerable: lookups by an old id work everywhere, but lists and counts only ever show the current problems. */
export const SD_MOVED = {'local-delivery':'inventory-hold', 'swipe-matching':'local-reviews', 'code-judge':'online-exam', 'live-comments':'chat',
  'activity-tracker':'warehouse-tracking', 'online-auction':'inventory-hold', 'ai-chat':'inference-router', 'online-chess':'chat',
  'price-tracker':'notifications', 'stock-trading':'fraud-check', 'flash-sale':'inventory-hold', 'post-search':'product-search', 'news-aggregator':'news-feed'};
for(const [old, now] of Object.entries(SD_MOVED)) if(SD_PROBLEMS[now] && !(old in SD_PROBLEMS)) Object.defineProperty(SD_PROBLEMS, old, {get: ()=> SD_PROBLEMS[now], enumerable:false});
export const sdId = id=> SD_MOVED[id] && SD_PROBLEMS[SD_MOVED[id]] ? SD_MOVED[id] : id;
(function sdMigrate(){   /* rewrite saved references once, so stored progress names the current problems */
  try{
    const last = store.get('lr.sd.last'); if(last && sdId(last)!==last) store.set('lr.sd.last', sdId(last));
    const L = JSON.parse(store.get('lr.last') || 'null'); if(L && L.k==='sd' && sdId(L.id)!==L.id){ L.id = sdId(L.id); store.set('lr.last', JSON.stringify(L)); }
    const P = JSON.parse(store.get('lr.plan') || 'null'); let ch = false;
    if(P && Array.isArray(P.tasks)) P.tasks.forEach(t=>{ if(t && t.kind==='sd' && sdId(t.ref)!==t.ref){ t.ref = sdId(t.ref); ch = true; } });
    if(ch) store.set('lr.plan', JSON.stringify(P));
  }catch(e){}
})();

export const SD_CSECTIONS = [['idea','The idea'],['how','How it works'],['choose','Choices'],['use','In interviews'],['check','Check yourself']];
export const sdIsC = ()=> sd.cat==='concepts';
export const sdSections = ()=> sdIsC() ? SD_CSECTIONS : SD_JOURNEY;   /* problems follow our ten-step journey (12c-journey.js) */
/* Two decks share this player. System Design (sd) and AI System Design (ai: content/ai-sd/, the same format). Each deck
   has its own lists; the lessons themselves all live in SD_CONCEPTS and SD_PROBLEMS, so every feature works on both. */
export const SD_DECKS = {
  sd:{title:'System design', cc:SD_CONCEPT_CATALOG, st:SD_STAGES, pc:SD_CATALOG, ps:SD_PSTAGES},
  ai:{title:'AI system design', cc:AI_CONCEPT_CATALOG, st:AI_STAGES, pc:AI_CATALOG, ps:AI_PSTAGES},
};
export const sdD = ()=> SD_DECKS[sd.deck] || SD_DECKS.sd;
/* the deck a lesson belongs to: the current one when it lists the id (a problem can be in both), else the one that does */
export function sdDeckOf(id){
  const has = k=> SD_DECKS[k].cc.some(c=> c.id===id) || SD_DECKS[k].pc.some(c=> c.id===id);
  return has(sd.deck) ? sd.deck : has('ai') ? 'ai' : 'sd';
}
/* the header tab and page area follow the deck */
export function sdDeckTab(){
  if(mode!=='design') return;
  /* the AI deck lights the shared "AI and ML" tab once it exists, else System Design */
  const tab = sd.deck==='ai' && document.querySelector('.modes .tab[data-mode="ai"]') ? 'ai' : 'design';
  document.querySelectorAll('.modes .tab').forEach(t=>{ t.setAttribute('aria-selected', t.dataset.mode===tab); t.tabIndex = t.dataset.mode===tab ? 0 : -1; });
  document.body.dataset.area = sd.deck==='ai' ? 'ai-sd' : 'system-design';
}
export const sdCatalog = ()=> sdIsC() ? sdD().cc : sdD().pc;
export const sdStore = ()=> sdIsC() ? SD_CONCEPTS : SD_PROBLEMS;
export const SD_W = 1000, SD_H = 536, NW = 160, NH = 70, SD_DEPTH = 9;
/* How a part is drawn on the board: a solid on a floor (17b-scene.js) with its name under it (SD_LBL), what it holds under
   that (SD_DATA), the note of a part that is working above it (SD_WORK) and where wires leave it (SD_HALF).
   Every board (watch, whole design, run it) calls sdUseScale(P) first. It lays the design's flat layout (kept as fx, fy) on
   a floor whose parts are as large as they can be without covering each other or a name, and puts each part's place on
   the board in x, y: wires, chips, bubbles and the phone camera all work with those. */
export let SD_SCALE = 1.25, SD_LBL = 52, SD_DATA = 64, SD_WORK = 60, SD_HALF = 53, SD_TOP = 48, SD_BOT = 62, SD_Y0 = 0, SD_VH = SD_H, SD_F = null;
export function sdFloorOf(P){
  if(P._floor) return P._floor;
  const ns = P.node || []; ns.forEach(n=>{ n.fx = n.x; n.fy = n.y; });
  const F = s3Fit(ns.map(n=> ({x:n.fx, y:n.fy, name:Math.min(176, String(n.label || '').length*8.2), foot:n.optional ? 40 : 24})), {x:10, y:0, w:SD_W - 20, h:ns.length > 6 ? 520 : 470}, {max:ns.length > 6 ? 84 : 98});
  ns.forEach(n=>{ const p = F.at(n.fx, n.fy); n.x = Math.round(p.x); n.y = Math.round(p.y); });
  return (P._floor = F);
}
export function sdUseScale(P, tagw){
  const F = SD_F = sdFloorOf(P), K = F.K; SD_SCALE = K/46; SD_TAGW = tagw || 380;
  SD_LBL = Math.round(F.foot + 16); SD_DATA = SD_LBL + 12; SD_WORK = Math.round(F.top + 8);
  SD_HALF = Math.round(F.half); SD_TOP = Math.round(F.top); SD_BOT = SD_LBL + 10;
  /* the board grows past 1000 by 536 only as far as the bigger parts and their names need */
  /* the board is as tall as its parts need, and no taller: room above the top row for a working note, below the
     bottom row for names (what a bottom-row part holds hangs over its picture instead, sdDataY) */
  const ns = P.node || [], ys = ns.map(n=>n.y);
  if(!ns.length){ SD_Y0 = 0; SD_VH = SD_H; return; }
  /* a note on a part grows upwards when it wraps: the tallest one decides the room over the top row */
  const note = {}; (P.sim || []).forEach(S=> S.step.forEach(st=>{ if(st.msg && (!st.to || st.to===st.from)) note[st.from] = Math.max(note[st.from] || 0, sdTagBox(st.msg, 0, 0).h); }));
  SD_Y0 = Math.min(...ns.map(n=> n.y - Math.max(SD_TOP, note[n.id] ? SD_WORK + note[n.id] - 13 : 0))) - 8;
  SD_VH = Math.max(...ns.map(n=> n.y + SD_LBL + (n.optional ? 26 : 12))) - SD_Y0;
  /* never flatter than 480 units: a speech bubble needs room beside the parts; the extra room goes above */
  if(SD_VH < 480){ SD_Y0 -= 480 - SD_VH; SD_VH = 480; }
}
/* a part's data tag hangs under its name, or over its picture when the board ends first */
/* What a part holds (up to three lines) in a dashed tag under its name. The text is 14 units (mono, 8.5 units a
   character), so it stays at least 10 px on every screen the board is drawn on. Its length is set, so it fits the tag
   in whatever font a machine draws it. */
export function sdDataTag(n, text, fresh){
  const lines = String(text).split('\n').slice(0,3), w = Math.min(600, Math.max(...lines.map(l=>l.length))*8.5+16), hgt = lines.length*19+8, y = sdDataY(n, hgt);
  const x = Math.max(4, Math.min(SD_W - w - 4, n.x - w/2)), cx = x + w/2;
  return {box:{x, y, w, h:hgt}, svg:`<g class="sd-data${fresh?' fresh':''}" data-of="${n.id}"><rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="6"/>${lines.map((l,i)=>`<text x="${cx}" y="${y+18+i*19}"${l ? ` textLength="${Math.min(w - 12, l.length*8.4).toFixed(1)}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(l)}</text>`).join('')}</g>`};
}
export function sdDataY(n, hgt){ const y = n.y + SD_DATA; return y + hgt > SD_Y0 + SD_VH - 4 ? n.y - SD_TOP - hgt - 6 : y; }
export function sdViewBox(){ return `0 ${SD_Y0} ${SD_W} ${SD_VH}`; }
/* the board may never be squeezed below 0.72 px a unit by the screen's height: its smallest words (14 units) stay 10 px */
export function sdMinH(){ return `--sd-minh:${Math.round(SD_MIN*SD_VH)}px`; }
export const SD_MIN = 0.72;
/* Every part is drawn as a small 3D object of its own kind (a cylinder for a database, a rack for a service,
   a phone for a client...) on a 64 by 64 frame, with its name beside it. Faces are shaded from the kind colour --k:
   .t lit top, .f front, .s shaded side, .w white, so the same drawing works in day and dark mode. */
export const sdGear = (cx, cy, r1, r2, n)=>{ let d = ''; for(let i=0;i<n*4;i++){ const a = (i/(n*4))*Math.PI*2 - Math.PI/2, r = (i%4<2) ? r2 : r1; d += (i?'L':'M') + (cx+r*Math.cos(a)).toFixed(1) + ' ' + (cy+r*Math.sin(a)).toFixed(1); } return d+'Z'; };
export const SD_ART = {
  client:`<path class="s" d="M7 8h32v27H7z"/><path class="w" d="M10 11h26v21H10z"/><path class="t n" d="M13 14h9v6h-9z"/><path class="o" d="M25 15h8M25 19h6M13 24h20M13 28h14"/><path class="t" d="M3 36h40l6 8H9z"/><path class="s" d="M9 44h40v3H9z"/><path class="o" d="M12 39h26M14 41.5h26"/>
    <rect class="s" x="42" y="20" width="17" height="32" rx="3.5"/><rect class="f" x="40" y="19" width="17" height="32" rx="3.5"/><rect class="w" x="42.5" y="23" width="12" height="22" rx="1"/><path class="y" d="M44 26.5h9v5h-5.5l-3.5 3z"/><path class="o" d="M44.5 38h7M44.5 41h5"/><circle class="w n" cx="48.5" cy="48" r="1.3"/>`,
  gateway:`<path class="s" d="M50 26l7-4v30l-7 4z"/><path class="f" d="M7 26L28.5 11 50 26v30H7z"/><path class="t" d="M5 27L28.5 10 52 27 59 22 35.5 5z"/><path class="o hl" d="M10 34h7M40 34h7M10 41h7M40 41h7M10 48h7M40 48h7"/><path class="s" d="M19 56V42a9.5 9.5 0 0 1 19 0v14z"/><path class="o w2" d="M28.5 33v23"/><circle class="y n" cx="25" cy="46" r="1.5"/><circle class="y n" cx="32" cy="46" r="1.5"/><circle class="g" cx="51" cy="11" r="7.5"/><path class="o w2" d="M47.5 11l2.5 2.5 4.5-5"/>`,
  lb:`<path class="o k" d="M32 27V18M32 18L13 9M32 18L51 9M32 18V5"/><path class="k n" d="M9 7l6-1-2 5zM55 7l-6-1 2 5zM29 6l3-4 3 4z"/><path class="t" d="M6 38l26-13 26 13-26 13z"/><path class="f" d="M6 38l26 13v8L6 46z"/><path class="s" d="M32 51l26-13v8L32 59z"/><circle class="g" cx="12" cy="44" r="1.8"/><circle class="g" cx="18" cy="47" r="1.8"/><circle class="y" cx="24" cy="50" r="1.8"/><path class="o hl" d="M38 51l14-7"/>`,
  service:`<path class="t" d="M13 13l10-7h28l-10 7z"/><path class="s" d="M41 13l10-7v44l-10 7z"/><path class="f" d="M13 13h28v44H13z"/>
    <rect class="w" x="16" y="17" width="22" height="10" rx="1.5"/><rect class="w" x="16" y="30" width="22" height="10" rx="1.5"/><rect class="w" x="16" y="43" width="22" height="10" rx="1.5"/><circle class="g" cx="20" cy="22" r="2"/><circle class="g" cx="20" cy="35" r="2"/><circle class="y" cx="20" cy="48" r="2"/><path class="o" d="M25 22h10M25 35h10M25 48h10"/><path class="o hl" d="M44 16v34M47.5 13.5v34"/>`,
  cache:`<path class="o pin" d="M14 41l-5 2.5M20 44l-5 2.5M26 47l-5 2.5M38 47l5 2.5M44 44l5 2.5M50 41l5 2.5"/><path class="s" d="M8 38l24 12 24-12v5L32 55 8 43z"/><path class="f" d="M8 38l24-12 24 12-24 12z"/><path class="t" d="M17 38l15-7.5 15 7.5-15 7.5z"/><path class="y" d="M37 3L20 26h10l-5 17 19-25H33.5z"/>`,
  db:`<path class="f" d="M11 13v38c0 4 9.4 7 21 7s21-3 21-7V13"/><path class="s n" d="M42 18.6c6.700-1.300 11-3.400 11-5.600v38c0 2.200-4.300 4.300-11 5.600z"/><path class="o" d="M11 26c0 4 9.4 7 21 7s21-3 21-7M11 39c0 4 9.4 7 21 7s21-3 21-7"/><path class="o" d="M11 13v38c0 4 9.4 7 21 7s21-3 21-7V13"/><ellipse class="t" cx="32" cy="13" rx="21" ry="7"/><ellipse class="o hl2" cx="32" cy="13" rx="12" ry="3.5"/><path class="o hl" d="M16 18v29"/><circle class="g" cx="46" cy="37" r="1.8"/><circle class="g" cx="46" cy="50" r="1.8"/><circle class="y" cx="46" cy="24" r="1.8"/>`,
  queue:`<path class="o k" d="M14 9h34"/><path class="k n" d="M47 4l8 5-8 5z"/><rect class="f" x="5" y="25" width="16" height="12" rx="1.5"/><path class="o w2" d="M5.5 25.5l7.5 6 7.5-6"/><rect class="w" x="23.5" y="25" width="16" height="12" rx="1.5"/><path class="o" d="M24 25.5l7.5 6 7.5-6"/><rect class="w" x="42" y="25" width="16" height="12" rx="1.5"/><path class="o" d="M42.5 25.5l7.5 6 7.5-6"/>
    <path class="t" d="M2 44l6-6h56l-6 6z"/><path class="f" d="M2 44h56v8H2z"/><path class="s" d="M58 44l6-6v8l-6 6z"/><circle class="w n" cx="8" cy="48" r="2"/><circle class="w n" cx="20" cy="48" r="2"/><circle class="w n" cx="32" cy="48" r="2"/><circle class="w n" cx="44" cy="48" r="2"/><circle class="w n" cx="54" cy="48" r="2"/>`,
  stream:`<path class="o rs" d="M3 22c9-9 15 9 24 0s15-9 24 0 8 4 10 3"/><path class="o rf" d="M3 36c9-9 15 9 24 0s15-9 24 0 8 4 10 3"/><path class="o rs" d="M3 50c9-9 15 9 24 0s15-9 24 0 8 4 10 3"/><circle class="w" cx="15" cy="19" r="3.5"/><circle class="y" cx="39" cy="25" r="3.5"/><circle class="y" cx="15" cy="33" r="3.5"/><circle class="w" cx="39" cy="39" r="3.5"/><circle class="w" cx="27" cy="50" r="3.5"/><path class="k n" d="M57 30l6 6-6 6z"/>`,
  store:`<path class="s" d="M9 31l12-7h36l-12 7z"/><g transform="rotate(-12 22 20)"><rect class="w" x="13" y="5" width="18" height="26" rx="1.5"/><path class="o" d="M17 11h10M17 15.5h10M17 20h7"/></g><g transform="rotate(10 38 18)"><rect class="w" x="27" y="4" width="21" height="26" rx="1.5"/><path class="f n" d="M29.5 26l6-8 4.500 5 3-3 4 6z"/><circle class="y n" cx="42.5" cy="10" r="2.6"/></g>
    <path class="f" d="M9 31h36v26H9z"/><path class="s" d="M45 31l12-7v26l-12 7z"/><path class="t" d="M7 29h40v5H7z"/><path class="o w2" d="M21 43h12"/>`,
  cdn:`<ellipse class="o k dash" cx="30" cy="36" rx="28" ry="9" transform="rotate(-14 30 36)"/><circle class="f" cx="28" cy="34" r="20"/><path class="t n" d="M18 22c4-3 9-2 10 2s-3 5-7 6-6 6-9 4 0-9 6-12zM34 36c4-1 9 2 8 6s-6 7-9 4-3-9 1-10z"/><ellipse class="o hl" cx="28" cy="34" rx="8" ry="20"/><path class="o hl" d="M8 34h40"/><path class="o w2" d="M15 24a15 15 0 0 1 7-6"/>
    <path class="y" d="M51 3a7.5 7.5 0 0 0-7.5 7.5c0 5.500 7.500 13 7.500 13s7.5-7.5 7.5-13A7.5 7.5 0 0 0 51 3z"/><circle class="w" cx="51" cy="10.5" r="2.6"/>`,
  worker:`<circle class="s" cx="26" cy="40" r="18"/><g class="sd-spin"><path class="f" d="${sdGear(26,36,13.5,18,8)}"/><circle class="t" cx="26" cy="36" r="8"/><circle class="w" cx="26" cy="36" r="3.5"/></g><circle class="s" cx="48" cy="19" r="10"/><g class="sd-spin rev"><path class="y" d="${sdGear(48,16,7,10,6)}"/><circle class="w" cx="48" cy="16" r="3"/></g>`,
  search:`<rect class="s" x="9" y="9" width="28" height="38" rx="2" transform="rotate(-8 23 28)"/><rect class="w" x="12" y="6" width="28" height="38" rx="2"/><path class="o" d="M17 13h18M17 19h18M17 25h11M17 31h9"/><path class="o hdl" d="M47 47l11 11"/><circle class="lens" cx="38" cy="38" r="12"/><path class="o w2" d="M31 35a8 8 0 0 1 5-5"/>`,
  dns:`<path class="s" d="M44 12l9-6v44l-9 6z"/><path class="w" d="M12 12l9-6h32l-9 6z"/><path class="o" d="M16 9.5h30M19 7.5h30"/><path class="f" d="M12 12h32v44H12z"/><rect class="w" x="16" y="17" width="24" height="13" rx="2"/><path class="o" d="M19.5 21.5h14M19.5 25.5h9"/>
    <rect class="y" x="8" y="17" width="5" height="7" rx="1"/><rect class="g" x="8" y="27" width="5" height="7" rx="1"/><rect class="t" x="8" y="37" width="5" height="7" rx="1"/><path class="o w2" d="M18 43h12"/><path class="w n" d="M29 38.5l7 4.5-7 4.5z"/><circle class="y" cx="38.5" cy="43" r="3"/>`,
  ext:`<path class="s" d="M18 52a11 11 0 0 1-1.7-21.9A15 15 0 0 1 45.4 26a12.5 12.5 0 0 1 .6 26z"/><path class="t" d="M16 47a11 11 0 0 1-1.7-21.9A15 15 0 0 1 43.4 21a12.5 12.5 0 0 1 .6 26z"/><path class="o k" d="M24 40l12-12M27 28h9v9"/>`,
};
/* Split a label over at most two lines of about 12 characters, so it fits beside the picture. */
export function sdWrap(t, max=12){
  if(t.length<=max) return [t];
  const w = t.split(' '); let best = null;
  for(let i=1;i<w.length;i++){ const a = w.slice(0,i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length); if(!best || m<best[2]) best = [a,b,m]; }
  return best ? [best[0], best[1]] : [t];
}
export const SD_ART_S = 66;   /* drawn size of the object, in canvas units (the old 3D art; the lesson canvases now use the rig glyphs) */
export function sdRigTint(kind){ const r = SD_RIG[kind] || 'app'; return RIG_KINDS[r].tint; }
export function sdGlyph(kind){ const r = SD_RIG[kind] || 'app';
  if(r==='queue') return RIG_GLYPH.queue.replace('<g class="slots"></g>', '<g class="slots">' + Array.from({length:7}, (_, i)=>`<rect class="${i<4?'k':'sc'}" x="${-24+i*6.4}" y="-8" width="5" height="16" rx="1.2"/>`).join('') + '</g>');
  return RIG_GLYPH[r]; }
/* a small picture of a kind of part, for lists */
export function sdIcon(kind){ return `<svg class="sd-art" viewBox="-34 -30 68 60" aria-hidden="true"><g class="rig-n" style="--k:${sdRigTint(kind)}">${sdGlyph(kind)}</g></svg>`; }
/* What sits at a node's spot: the part and its name. */
export function sdFace(n){
  const kind = SD_RIG[n.kind] || 'app', tint = RIG_KINDS[kind].tint;
  return sdShape(n)
    + `<g class="rig-n sd-rg" transform="translate(${n.x},${n.y})" style="--k:${tint}"><g class="rig-g">${s3Image(SD_F, s3Picture(kind, tint, {yaw:SD_F.yaw}), 's3-pic')}</g></g>`
    + `<text class="sd-lbl" x="${n.x}" y="${n.y+SD_LBL}" text-anchor="middle"><tspan x="${n.x}">${esc(n.label)}</tspan><title>${esc(SD_KIND[n.kind]||n.kind)}</title></text>`
    /* a part many designs leave out (a CDN, a cache): marked so learners know the path works without it */
    + (n.optional ? `<text class="sd-opt" x="${n.x}" y="${n.y+SD_LBL+17}" text-anchor="middle">optional</text>` : '');
}
/* Squeeze any line that is still wider than the space beside the object. The squeeze goes on the <text>
   (one line each): Firefox ignores textLength on a <tspan> and drew long names past the board's edge. */
export function sdFit(root){
  if(!root) return;
  const room = 176;
  root.querySelectorAll('.sd-node .sd-lbl tspan').forEach(el=>{
    try{ if(el.getComputedTextLength() > room){ const t = el.parentNode; t.setAttribute('textLength', room); t.setAttribute('lengthAdjust','spacingAndGlyphs'); } }catch(e){}
  });
}
/* glossary terms become word-boundary patterns, longest first so `API gateway` wins over `API` */
export const sdRx = (ms, fl)=> ms.length ? new RegExp('(^|[^A-Za-z0-9])(' + ms.map(m=>m.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|') + ')(?![A-Za-z0-9])', fl) : null;
/* glossary spellings: ALL-CAPS ones (GET, TTL, CDN) must match exactly, so the verb `get` is not mistaken for GET */
SD_GLOSSARY.forEach(g=>{ const ms = g.match||[g.term], up = ms.filter(m=>m===m.toUpperCase() && /[A-Z]/.test(m)), lo = ms.filter(m=>!up.includes(m));
  const a = sdRx(up, ''), b = sdRx(lo, 'i'); g.re = { test: t => !!((a && a.test(t)) || (b && b.test(t))) }; });
export let sdResizeT = 0;
window.addEventListener('resize', ()=>{ clearTimeout(sdResizeT); sdResizeT = setTimeout(()=>{ if(mode!=='design' || sd.view!=='prob') return; if(ar.on && $('#ar-canvas')) return arDraw(ar.k ? arSeq(sdProb())[ar.k-1] : null, false); if(!sd.pending) sdGo(sd.k, false); }, 150); });

/* `code` and **bold** inside content strings */
export function sdFmt(s){ return esc(s||'').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>'); }
export function sdProb(){ return sdStore()[sd.id]; }
export function sdStop(){ stStop(); if(typeof evStop==='function') evStop(); if(typeof opStop==='function') opStop(); if(typeof plStop==='function') plStop(); if(typeof lrMaybe('sdlabs').labStop==='function') lrMod('sdlabs').labStop(); if(sd.play){ clearInterval(sd.play); sd.play = null; } if(sd.anim){ cancelAnimationFrame(sd.anim); sd.anim = null; } if(typeof arStop==='function') arStop(); }

/* an open concept or problem needs its lesson content (build.py HEAVY): fetch that bundle first */
export function sdNeeds(){ const r = sd.view==='prob' && sd.id && (SD_CONCEPTS[sd.id] || SD_PROBLEMS[sd.id]); return r && r._b && !lrHas(r._b) ? r._b : null; }
export function renderDesign(){
  const b = sdNeeds(); if(b) return lrWith(b, ()=>{ if(mode==='design') renderDesign(); });
  const r = designDraw(); lrEmit('render:design'); return r;
}
export function designDraw(){
  sdStop();
  if(sd.deck==='ai' && sd.view==='evo') sd.view = 'list';   /* the evolution track belongs to System Design */
  sdDeckTab();
  const root = $('#sd');
  if(sd.view==='prob' && sdStore()[sd.id]) return sdRenderProb();
  if(sd.view==='evo') return evOpen();
  sd.view = 'list';
  root.className = 'sd view-list' + (sd.deck==='ai' ? ' sd-deck-ai' : '');
  const D = sdD(), ai = sd.deck==='ai';
  const arrow = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>', way = (id, t, s)=> `<button type="button" class="pset-algo" id="${id}"><span><b>${t}</b><span>${s}</span></span>${arrow}</button>`;
  const ways = ai ? way('sd-tosd', 'New to servers and databases?', 'Take System Design first: the load balancers, caches and queues every AI system is built on')
    : way('sd-drills', 'Quick check: Architecture challenge', 'Choose designs, estimate capacity, find the bottleneck. About 10 minutes') + (AI_CONCEPT_CATALOG.length ? way('sd-toai', 'After this: AI System Design', 'The same ideas for AI products: model calls, GPU servers, batching and cost') : '');
  root.innerHTML = `<div class="pset-in"><div class="pset-top"><div><h1>${esc(D.title.charAt(0).toUpperCase() + D.title.slice(1))}</h1>
    <p class="pset-sub">${ai ? 'How AI products run at scale. Follow the steps in order, or jump to the one you need.' : 'From what a server is to a design you can defend in an interview. Follow the steps in order, or jump to the one you need.'}</p></div></div>` + sdNextCard() + (sdIsC() ? sdConceptList() : sdProblemList()) + `<div class="pset-ways">${ways}</div></div>`;
  root.querySelectorAll('[data-cat]').forEach(b=> b.onclick = ()=>{ sd.cat = b.dataset.cat; store.set('lr.sd.cat', sd.cat); renderDesign(); });
  root.querySelectorAll('[data-sd]').forEach(b=> b.onclick = ()=> sdOpen(b.dataset.sd));
  root.querySelectorAll('.sd-st').forEach(d=> d.ontoggle = ()=>{ sdOpenSt[d.dataset.st] = d.open; });
  if($('#sd-drills')) $('#sd-drills').onclick = ()=> drStart('arch');
  if($('#sd-toai')) $('#sd-toai').onclick = ()=>{ sd.deck = 'ai'; sd.cat = 'concepts'; renderDesign(); window.scrollTo(0, 0); };
  if($('#sd-tosd')) $('#sd-tosd').onclick = ()=>{ sd.deck = 'sd'; sd.cat = 'concepts'; renderDesign(); window.scrollTo(0, 0); };
}
/* ---------- progress ----------
   lr.sd.p.<lesson> = {c:[chapters or scenarios watched to the end], n: how many it has, at}. A lesson is done once all
   of them were watched. It saves and syncs with the rest of the learner's progress (every lr.sd.* key does). */
export const sdP = id=>{ try{ const p = JSON.parse(store.get('lr.sd.p.' + id) || 'null'); return p && Array.isArray(p.c) ? p : {c:[], n:0}; }catch(e){ return {c:[], n:0}; } };
export const sdDone = id=>{ const p = sdP(id); return p.n > 0 && p.c.length >= p.n; };
export function sdWatched(id, k, n){ const p = sdP(id); if(p.c.includes(k) && p.n===n) return; store.set('lr.sd.p.' + id, JSON.stringify({c:[...new Set(p.c.concat(k))].filter(x=> x < n), n, at:Date.now()})); }
/* where to go now in the list on screen: the lesson opened last if it is unfinished, else the first one not done */
export function sdUpNext(){
  const L = sdCatalog().filter(c=> sdStore()[c.id]), last = L.find(c=> c.id===store.get('lr.sd.last')), begun = L.some(c=> sdP(c.id).c.length) || !!last;
  const c = last && !sdDone(last.id) ? last : (last ? L.slice(L.indexOf(last) + 1).concat(L.slice(0, L.indexOf(last))) : L).find(x=> !sdDone(x.id)); return c ? {c, i:L.indexOf(c), begun} : null;
}
export function sdNextCard(){
  const N = sdUpNext(), isC = sdIsC(); if(!N) return '';
  const c = N.c, C = sdStore()[c.id], p = sdP(c.id), D = sdD(), st = (isC ? D.st : D.ps).find(s=> s.id===c.stage), kind = isC ? C.icon || (C.node && C.node[1] ? C.node[1].kind : 'service') : 'service';
  return `<button type="button" class="sd-now" data-sd="${c.id}"><span class="sd-now-i" aria-hidden="true">${sdIcon(kind)}</span><span class="sd-now-t"><span class="sd-now-k">${N.begun ? p.c.length ? `Carry on: ${p.c.length} of ${p.n} watched` : 'Up next' : 'Start here'}</span><b>${esc(c.title)}</b><span class="sd-now-s">${esc(c.focus)}${st ? ` · ${esc(st.title)}` : ''}</span></span><span class="sd-now-go">${N.begun ? 'Continue' : 'Start'}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button>`;
}
/* The list is a path of stages. The stage the learner is in stands open, the others are one line each, so the whole way
   fits on a screen; any of them opens with a click and stays as it was left while the page is open. */
export const sdOpenSt = {};
export function sdStageList(stages, L, row, word){
  const N = sdUpNext(), now = N ? N.c.stage : null, one = L.length===1;
  return `<div class="sd-stages">` + stages.map((st, si)=>{
    const cs = L.filter(c=> c.stage===st.id); if(!cs.length) return '';
    const d = cs.filter(c=> sdDone(c.id)).length, key = sd.deck + sd.cat + st.id, open = key in sdOpenSt ? sdOpenSt[key] : now===st.id || one;
    return `<details class="sd-st${d===cs.length ? ' full' : ''}${now===st.id ? ' now' : ''}" data-st="${esc(key)}"${open ? ' open' : ''}><summary class="sd-stage-h"><span class="sd-stage-n">${d===cs.length ? '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : si + 1}</span><span class="sd-st-t"><h2>${esc(st.title)}</h2><span class="sd-st-b">${esc(st.blurb)}</span></span><span class="sd-st-c tnum">${d ? `${d} of ${cs.length} done` : `${cs.length} ${cs.length===1 ? word : word + 's'}`}</span><svg class="ico sd-st-v" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="pset-topic"><ul class="pset-rows">${cs.map(c=> row(c, N && N.c===c)).join('')}</ul></div></details>`;
  }).join('') + `</div>`;
}
/* the end of a row: done, how far, or how big it is */
const sdRowEnd = (id, fresh, next)=>{ const p = sdP(id); return sdDone(id) ? `<span class="lvl sd-r-done"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Done</span>` : p.c.length ? `<span class="lvl">${p.c.length} of ${p.n}</span>` : next ? `<span class="lvl sd-r-next">Next</span>` : fresh; };
export function sdProblemList(){
  const D = sdD(), L = D.pc.filter(c=> SD_PROBLEMS[c.id]);
  return sdStageList(D.ps, L, (c, next)=> `<li><button class="pset-row sd-row${next ? ' sd-next' : ''}" data-sd="${c.id}"><span class="sd-i" aria-hidden="true">${D.pc.indexOf(c) + 1}</span><span class="pt">${esc(c.title)}</span><span class="ps">${esc(c.focus)}</span>${sdRowEnd(c.id, `<span class="lvl lvl-${esc(c.level.toLowerCase())}">${esc(c.level)}</span>`, false)}</button></li>`, 'problem')
    + `<p class="sd-tm">Problems are named for what they do, not after any company's product. Where a company or product is mentioned in a lesson, its name and trademarks belong to its owner; Learners Room is an independent educational platform and is not affiliated with, sponsored by or endorsed by these companies.</p>`;
}
/* a small drawing of the part each concept is about sits at the start of its row */
export function sdConceptList(){
  const D = sdD(), L = D.cc.filter(c=> SD_CONCEPTS[c.id]);
  return sdStageList(D.st, L, (c, next)=>{ const C = SD_CONCEPTS[c.id], kind = C.icon || (C.node && C.node[1] ? C.node[1].kind : 'service');
    return `<li><button class="pset-row sd-row sd-crow${next ? ' sd-next' : ''}" data-sd="${c.id}"><span class="sd-i" aria-hidden="true">${D.cc.indexOf(c) + 1}</span><span class="sd-cico k-${esc(kind)}" aria-hidden="true">${sdIcon(kind)}</span><span class="pt">${esc(c.title)}</span><span class="ps">${esc(c.focus)}</span>${sdRowEnd(c.id, `<span class="lvl">${C.chapters < 2 ? 'Live' : C.chapters + ' chapters'}</span>`, next)}</button></li>`; }, 'concept');
}

export function sdOpen(id, sim=0, cat){ const r = sdOpenNow(id, sim, cat); lrEmit('sd:open', id); return r; }
export function sdOpenNow(id, sim=0, cat){
  id = sdId(id);
  sd.deck = sdDeckOf(id);
  sd.cat = cat || (SD_PROBLEMS[id] ? 'problems' : SD_CONCEPTS[id] ? 'concepts' : sd.cat); store.set('lr.sd.cat', sd.cat);
  sd.view = 'prob'; sd.id = id; sd.sim = sim; arReset(); sdTopics(false);
  sd.mode = 'watch'; sd.k = 0; sd.guide = 0;   /* every lesson opens on Watch it step by step: understand it, then Operate it, then Run it yourself (owner, 10 Dec) */ sd.sec = 0; sd.sel = null; sd.pending = 0; sd.answers = {};
  store.set('lr.sd.last', id); lrMark('sd', id);
  if(mode!=='design'){ sdNextDeck(sd.deck); setMode('design'); } else renderDesign();   /* opening one from anywhere shows the page */
  const s = $('#sd'); if(s) s.scrollTop = 0;
}

export function sdRenderProb(){
  const P = sdProb(), root = $('#sd'), live = (P.sim.find(s=> s.live) || {}).live, hasOp = !!live || typeof OPS!=='undefined' && (!!OPS[sd.id] || OP_LABS.has(sd.id));
  if(sd.mode==='op' && !hasOp) sd.mode = 'watch';
  root.className = 'sd view-prob' + (sd.mode==='op' ? ' sd-opmode' : '');
  const isC = sdIsC(), ready = sdCatalog().filter(c=>sdStore()[c.id]);
  const ri = ready.findIndex(c=>c.id===sd.id), num = sdCatalog().findIndex(c=>c.id===sd.id)+1;
  const stage = isC ? sdD().st.find(s=>s.id===P.stage) : null;
  const chips = isC
    ? `<ol class="sd-chapters" role="tablist" aria-label="Chapters"${P.sim.length < 2 ? ' hidden' : ''}>${P.sim.map((s,j)=>`<li><button role="tab" class="${sdP(sd.id).c.includes(j)?'done':''}" data-scen="${j}" aria-pressed="${j===sd.sim}" aria-selected="${j===sd.sim}"><span class="sd-ch-n">${j+1}</span><span class="sd-ch-t">${esc(s.title)}</span></button></li>`).join('')}</ol>`
    : `<div class="sd-scen" role="tablist" aria-label="Scenario">${P.sim.map((s,j)=>`<button role="tab" class="chip${s.live ? ' sd-live-chip' : ''}" data-scen="${j}" aria-pressed="${j===sd.sim && !ar.on}" aria-selected="${j===sd.sim && !ar.on}">${s.live ? 'The live story' : esc(s.title)}</button>`).join('')}<button role="tab" class="chip sd-arch-chip" id="sd-arch-chip" aria-pressed="${ar.on}" aria-selected="${ar.on}" title="The final step: the whole design and how every request flows through it"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="8.5" y="14" width="7" height="7" rx="1.5"/><path d="M6.5 10v2h11v-2M12 12v2"/></svg>Overall architecture &amp; flow</button></div>`;
  const crumb = (sd.deck==='ai' ? 'AI · ' : '') + (isC ? `Concept ${num} of ${sdD().cc.length} · ${esc(stage ? stage.title : '')}` : `Design problem ${num} of ${sdD().pc.length}`);
  const facts = isC ? `<span>${P.sim.length < 2 ? `A running model in ${P.sim[0].step.length} steps` : P.sim.length + ' chapters'}</span>` : `<span class="sd-lv sd-lv-${esc((P.level||'').toLowerCase())}">${esc(P.level)}</span><span>${esc(P.focus)}</span>`;
  root.innerHTML = `
  <div class="lr-subbar sd-sub">
    <button type="button" class="lr-back" id="sd-back"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg><span class="sd-wide">All ${isC?'concepts':'problems'}</span></button>
    <button type="button" class="sd-topics-b" id="sd-topics" aria-expanded="false" aria-controls="sd-drawer" title="Switch topic (T)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>Topics</button>
    <span class="lr-crumb">${crumb}</span>
    <span class="spacer"></span>
    <div class="ws-tools sd-tools">
      ${isC ? '' : chTopBtn('problem', sd.id)}
      <button type="button" class="ghost ws-btn" id="sd-panel-t" aria-pressed="${sdUI.panel}" aria-controls="sd-walkpanel" title="Show or hide the ${isC?'lesson':'ten steps'} beside the simulation (W)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16"/></svg><span>${isC?'Lesson':'Ten steps'}</span></button>
      <button type="button" class="ghost ws-btn" id="sd-focus-t" aria-pressed="${sdUI.focus}" title="Focus: hide everything but this topic (F)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>${sdUI.focus?'Exit focus':'Focus'}</span></button>
    </div>
  </div>
  ${sdDrawerHtml(ri, ready, isC)}
  <section class="sd-sim" aria-label="Simulation">
    <div class="sd-head"><h1 class="desc-title">${esc(P.title)}</h1><p class="sd-meta">${facts}</p><p class="sd-sum">${sdFmt(P.summary)}</p></div>
    ${P.play || P.lab || hasOp ? `<div class="sd-mode" role="tablist" aria-label="Mode"><button role="tab" data-mode="watch" aria-selected="${sd.mode==='watch'}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z"/></svg>${live ? 'Watch It' : 'Watch it step by step'}</button>${hasOp ? `<button role="tab" data-mode="op" aria-selected="${sd.mode==='op'}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>${live ? 'Operate It' : 'Operate it'}</button>` : ''}${live ? '' : `<button role="tab" data-mode="play" aria-selected="${sd.mode==='play'}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>Run it yourself</button>`}</div>` : ''}
    ${live && (OPS[sd.id] || OP_LABS.has(sd.id)) ? `<div class="seg-tabs sd-run" role="tablist" aria-label="Operate It" ${sd.mode==='op' ? '' : 'hidden'}><button role="tab" data-guide="0" aria-selected="${!sd.guide}">The live system</button><button role="tab" data-guide="1" aria-selected="${sd.guide===1}">${sd.id==='latency' ? 'Estimate its size' : 'Guided practice'}</button>${!isC && P.play ? `<button role="tab" data-guide="2" aria-selected="${sd.guide===2}">Every part, free to change</button>` : ''}</div>` : ''}
    ${P.play && P.lab ? `<div class="seg-tabs sd-run" role="tablist" aria-label="Run it yourself" ${sd.mode==='play' ? '' : 'hidden'}><button role="tab" data-run="live" aria-selected="${sd.run!=='lab'}"><span class="sd-live-dot" aria-hidden="true"></span>Live traffic</button><button role="tab" data-run="lab" aria-selected="${sd.run==='lab'}">Experiment</button></div>` : ''}
    <div id="sd-playground" class="sd-playground" ${(sd.mode==='play' && (P.play || P.lab)) || sd.mode==='op' ? '' : 'hidden'}></div>
    <div class="sd-watch-wrap" ${(sd.mode==='play' && (P.play || P.lab)) || sd.mode==='op' ? 'hidden' : ''}>
    ${chips}
    <div id="sd-watchbody" class="sd-watchbody">
    <div class="lr-stagecard sd-stagecard">
      <div class="sd-canvas" id="sd-canvas"></div>
      <div class="sd-ctl" id="sd-ctl"></div>
    </div>
    <div class="sd-cap" id="sd-cap" aria-live="polite"></div>
    <ol class="sd-steps" id="sd-steps"></ol>
    </div>
    ${isC ? '' : '<div id="sd-arch" class="sd-arch" hidden></div>'}
    </div>
  </section>
  <section class="panel sd-walk${isC?' sd-learn':''}" id="sd-walkpanel" aria-label="${isC?'Lesson':'Ten steps'}">
    <div class="desc-tabs${isC?'':' sd-journey'}" role="tablist" aria-label="${isC?'Lesson':'Ten steps'}">${sdSections().map(([k,t,long],j)=>`<button role="tab" data-sec="${j}" aria-selected="${j===sd.sec}"${long?` title="${j+1}. ${esc(long)}"`:''}>${isC?'':`<span class="sd-jn">${j+1}</span>`}${esc(t)}</button>`).join('')}</div>
    <div class="desc-body sd-body" id="sd-body"></div>
  </section>`;
  $('#sd-back').onclick = ()=>{ sd.view = 'list'; renderDesign(); };
  chCtaBind(root.querySelector('.sd-tools'));
  $('#sd-prev').onclick = ()=> ri>0 && sdOpen(ready[ri-1].id);
  $('#sd-next').onclick = ()=> ri<ready.length-1 && sdOpen(ready[ri+1].id);
  sdWireFocus();
  root.querySelectorAll('[data-scen]').forEach(b=> b.onclick = ()=> sdScenario(+b.dataset.scen, true));  /* picking a scenario starts it: no second click */
  if($('#sd-arch-chip')) $('#sd-arch-chip').onclick = arOpen;
  root.querySelectorAll('[data-sec]').forEach(b=> b.onclick = ()=>{ sd.sec = +b.dataset.sec; sdRenderWalk(); });
  sd.bar = lrSteps($('#sd-ctl'), { id:'sd',
    next(){ sdPause(); sdGo(sd.k+1, true); },
    back(){ sdPause(); if(sd.pending){ sd.pending = 0; return sdGo(sd.k, false); } sdGo(sd.k-1, false); },
    restart: sdRestart,
    play(){ sd.play ? sdPause() : sdPlay(); },
    jump(k){ sdPause(); sdGo(k, k===sd.k+1); },
    name(k){ const st = sdProb().sim[sd.sim].step[k-1]; return st ? String(st.msg || sdLabel(st.from)).replace(/<[^>]+>|`/g, '') : ''; }
  });
  root.querySelectorAll('[data-mode]').forEach(b=> b.onclick = ()=>{ sd.mode = b.dataset.mode; sdStop(); sdRenderProb(); });
  sdGo(sd.k, false);
  if(sd.mode==='op' && live && !sd.guide) stOperate(live);
  else if(sd.mode==='op' && live && sd.guide===2) plStart();   /* a live design keeps its big playground inside Operate It */
  else if(sd.mode==='op'){ if(OPS[sd.id]) opStart(sd.id); else opLabStart(sd.id); }
  else if(sd.mode==='play'){ if(P.lab && (!P.play || sd.run==='lab')) labStart(P.lab); else if(P.play) plStart(); }
  root.querySelectorAll('[data-guide]').forEach(b=> b.onclick = ()=>{ sd.guide = +b.dataset.guide; sdStop(); sdRenderProb(); });
  root.querySelectorAll('[data-run]').forEach(b=> b.onclick = ()=>{ sd.run = b.dataset.run; sdStop(); sdRenderProb(); });
  sdRenderWalk();
  if(ar.on) arShow();
}

export function sdScenario(j, play){
  sdStop(); sd.sim = j; sd.k = 0; sd.pending = 0;
  if(ar.on){ ar.on = false; arShow(); }
  document.querySelectorAll('#sd [data-scen]').forEach(b=>{ const on = +b.dataset.scen===j; b.setAttribute('aria-pressed', on); b.setAttribute('aria-selected', on); });
  sdGo(0, false); sdSyncPlay();
  if(play) sdPlay();
}
export function sdPlay(){
  const S = sdProb().sim[sd.sim];
  if(sd.k >= S.step.length) sdGo(0, false);
  sdGo(sd.k+1, true);
  sd.play = setInterval(()=>{ if(sd.k >= S.step.length || sd.pending) return sdPause(); sdGo(sd.k+1, true); }, S.live ? 9000 : RM ? 3200 : 3600);
  sdSyncPlay();
}
export function sdPause(){ if(sd.play){ clearInterval(sd.play); sd.play = null; } sdSyncPlay(); }
export function sdSyncPlay(){ sdBar(); }

/* The state of the diagram after k steps: which boxes exist, which edges have carried traffic, what each box holds. */
export function sdState(S, k){
  const P = sdProb();
  /* the diagram builds up: it starts with the first sender, and each step adds the boxes it touches */
  const shown = new Set(sd.full ? P.node.map(n=>n.id) : S.start || (S.step.length ? [S.step[0].from] : []));
  const stats = Object.assign({}, S.stats || {}), used = new Map(), data = Object.assign({}, S.data || {}), down = new Set(S.down || []), cut = new Set((S.cut||[]).map(([a,b])=>sdKey(a,b)));
  for(let i=0;i<k;i++){ const st = S.step[i];
    /* a step can break things (down: a box stops, cut: a link is lost) and mend them (up, heal) */
    (st.down||[]).forEach(id=>{ down.add(id); shown.add(id); }); (st.up||[]).forEach(id=>down.delete(id));
    (st.cut||[]).forEach(([a,b])=>{ cut.add(sdKey(a,b)); shown.add(a); shown.add(b); }); (st.heal||[]).forEach(([a,b])=>cut.delete(sdKey(a,b))); [st.from, st.to, st.who, ...(st.add||[]), ...Object.keys(st.data||{})].filter(Boolean).forEach(a=>shown.add(a)); if(st.to && st.from!==st.to) used.set(sdKey(st.from,st.to), st);
    Object.entries(st.data||{}).forEach(([id,v])=>{ if(v==='') delete data[id]; else data[id] = v; });
    Object.assign(stats, st.stats||{}); }
  const end = k > 0 && k === S.step.length;
  if(end) P.node.forEach(n=>shown.add(n.id));
  return {shown, used, data, end, down, cut, stats};
}
export const sdKey = (a,b)=> a<b ? a+'|'+b : b+'|'+a;

/* Rough time for one step, from the kinds of box at each end. A step can set its own `ms` and `took`, or `wait` for time spent waiting. */
export function sdTime(st){
  if(st.wait) return {wait: st.wait};
  if(st.ms !== undefined) return {ms: st.ms, why: st.took || ''};
  const N = Object.fromEntries(sdProb().node.map(n=>[n.id,n])), a = (N[st.from]||{}).kind, b = st.to ? (N[st.to]||{}).kind : a;
  if(!st.to || st.from===st.to) return a==='client' ? {ms:1, why:'work on the device'} : {ms:1, why:'a little work on the same machine'};
  if((a==='client' && b==='cdn') || (a==='cdn' && b==='client')) return {ms:15, why:'a short trip to a nearby CDN server'};
  if(a==='client' || b==='client') return {ms:40, why:'one trip over the internet'};
  if(b==='ext') return {ms:120, why:'a call to an outside service over the internet'};
  if(a==='ext') return {ms:40, why:'a message arriving from outside, over the internet'};
  const T = {cache:[1,'an in-memory lookup or write (like Redis)'], db:[5,'an indexed database read or write'], queue:[3,'adding a message to a queue'], stream:[3,'appending an event to a stream'],
    store:[30,'reading or writing object storage'], search:[20,'a search index query'], cdn:[30,'the CDN fetching a copy from our servers']};
  if(T[b]) return {ms:T[b][0], why:T[b][1]};
  return {ms:1, why:'a hop between servers in the same data centre'};
}
export function sdMsFmt(ms){ return ms >= 1000 ? (Math.round(ms/100)/10)+' s' : ms+' ms'; }
export function sdTotal(S, k){ let t = 0; for(let i=0;i<k;i++){ const x = sdTime(S.step[i]); if(!x.wait) t += x.ms; } return t; }
export function sdToolsFor(id){ const n = sdProb().node.find(n=>n.id===id); return n && n.tools ? n.tools : ''; }

/* a live chapter's words stand beside the board, on top of the lesson panel, so the board and what it means are seen
   together; every other chapter keeps them under the board */
export function sdLiveLayout(on){
  const cap = $('#sd-cap'), walk = $('#sd-walkpanel'), body = $('#sd-watchbody'), side = on && innerWidth > 980 && !sdUI.focus && sdUI.panel; if(!cap || !walk || !body) return;
  $('#sd').classList.toggle('sd-live', on);
  if(side && cap.parentElement!==walk) walk.prepend(cap); else if(!side && cap.parentElement!==body) $('#sd-steps').before(cap);
}
export const sdAkey = (k)=> sd.id+'|'+sd.sim+'|'+k;
export function sdGo(k, animate){
  const P = sdProb(), S = P.sim[sd.sim], n = S.step.length;
  k = Math.max(0, Math.min(n, k));
  if(sd.anim){ cancelAnimationFrame(sd.anim); sd.anim = null; }
  /* a question before this step: ask it first, and only move on once it is answered */
  const nx = S.step[k-1];
  if(k === sd.k+1 && nx && nx.ask && !(sdAkey(k) in sd.answers)){ sd.pending = k; sdPause(); return sdAsk(S, nx); }
  sd.pending = 0;
  if(!S.live) sdFitBoard(S);
  sd.k = k;
  const st = sd.k ? S.step[sd.k-1] : null;
  if(S.live) stShow(S, sd.k, animate && !RM); else sdDraw(S, st, animate && !RM);
  const cap = $('#sd-cap');
  /* on a phone the words scroll in their own box: a keyboard has to reach it too */
  if(innerWidth <= 640) cap.tabIndex = 0; else cap.removeAttribute('tabindex');
  if(S.live){ sdLiveLayout(true); cap.innerHTML = stWords(S, sd.k); cap.scrollTop = 0; }
  else if(st){
    const words = sdWords(S, sd.k);
    cap.innerHTML = `<div class="sd-count">Step <b>${sd.k}</b> of ${n}${st.to && st.from!==st.to ? ` · <span class="sd-hop">${esc(sdLabel(st.from))} → ${esc(sdLabel(st.to))}</span>` : ` · <span class="sd-hop">${esc(sdLabel(st.from))}</span>`}</div>`
      /* the part's words are already in its speech bubble on the board: said once, kept for screen readers */
      /* on a phone the words scroll in a box under the controls: the answer to the guess comes first there, so the
         correction is read before anything else; on bigger screens it follows what happened */
      + (sdStepView() && st.ask && sdAkey(sd.k) in sd.answers ? sdAskResult(st, sd.answers[sdAkey(sd.k)]) : '')
      + (st.talk ? `<p class="sd-talk${sdBubbled() ? ' sr-only' : ''}"><b>${esc(sdLabel(st.who||st.from))}:</b> ${sdFmt(st.talk)}</p>` : '')
      + sdHeldLine(st)
      + `<p>${sdFmt(st.say)}</p>${st.code?`<pre class="sd-code">${esc(st.code)}</pre>`:''}`
      + (!sdStepView() && st.ask && sdAkey(sd.k) in sd.answers ? sdAskResult(st, sd.answers[sdAkey(sd.k)]) : '')
      + sdFacts(S, st)
      + (words.length ? `<details class="sd-words"${sd.words ? ' open' : ''}><summary class="sd-words-h">Words to know: ${words.map(([t])=>esc(t)).join(', ')}</summary><dl>${words.map(([t,d])=>`<div><dt>${esc(t)}</dt><dd>${sdFmt(d)}</dd></div>`).join('')}</dl></details>` : '');
  } else {
    cap.innerHTML = `<div class="sd-count">${esc(S.title)} · ${n} steps${sdAsks(S) ? ` · ${sdAsks(S)} guesses along the way` : ''}</div><p>${sdFmt(S.intro || 'Press Start to send the first request.')}</p>`
      + (P.analogy && sd.sim===0 ? `<div class="sd-analogy"><b>In everyday terms</b><p>${sdFmt(P.analogy)}</p></div>` : '');
  }
  sdStatsPlace();
  const wd = cap.querySelector('details.sd-words'); if(wd) wd.ontoggle = ()=>{ sd.words = wd.open; };
  if(sd.k===n && n){
    const asks = S.step.map((s,i)=>s.ask ? sd.answers[sdAkey(i+1)] : undefined).filter(v=>v!==undefined);
    const right = S.step.filter((s,i)=>s.ask && sd.answers[sdAkey(i+1)]===s.ask.answer).length;
    sdWatched(sd.id, sd.sim, P.sim.length); const chip = document.querySelector(`#sd .sd-chapters [data-scen="${sd.sim}"]`); if(chip) chip.classList.add('done');
    if(S.live) cap.innerHTML += `<div class="sd-done"><p>${sdFmt(S.outro)}</p></div>${sdNextUp()}`;
    else cap.innerHTML += (sdIsC() ? `<p class="sd-whole-note">The diagram now shows <b>every part of this concept</b>: the lit links are the path you just followed, the faint ones are used by the other chapters.</p>` : `<p class="sd-whole-note">The diagram now shows the <b>whole architecture</b>: the lit links are the path you just followed, the faint ones are used by the other scenarios.</p>`) + `<div class="sd-done"><p>${sdFmt(S.outro || 'That is the whole path. Try another scenario above, or open the walkthrough on the right.')}</p>${asks.length ? `<p class="sd-score">You guessed <b>${right} of ${asks.length}</b> right${right===asks.length ? '. Nicely done.' : '. Press Restart to try the questions again.'}</p>` : ''}</div>` + sdNextUp() + sdBudget(S);
    const nc = $('#sd-nextc'); if(nc) nc.onclick = ()=> sdOpen(nc.dataset.go);
    const nr = cap.querySelector('[data-nextch]'); if(nr) nr.onclick = ()=> sdScenario(+nr.dataset.nextch);
    chCtaBind(cap);
    const nx = $('#sd-nextup'); if(nx) nx.onclick = ()=>{ const t = nx.dataset; if(t.modeGo) document.querySelector(`#sd .sd-mode [data-mode="${t.modeGo}"]`).click(); else if(t.arch) arOpen(); else if(t.ch) sdScenario(+t.ch); else if(t.go) sdOpen(t.go); else { sd.sec = 0; sdRenderWalk(); if(innerWidth<=980) $('.sd-walk').scrollIntoView({behavior:RM?'auto':'smooth'}); } };
  }
  if(!S.live) sdLiveLayout(false);
  sdBar();
  $('#sd-steps').innerHTML = S.step.map((s,i)=>`<li class="${i<sd.k-1?'done':i===sd.k-1?'on':''}"><button type="button" data-k="${i+1}"><span class="sd-n">${i+1}</span><span>${sdFmt(s.msg || sdLabel(s.from))}</span>${s.ask?'<span class="sd-q" title="A question to guess">?</span>':''}</button></li>`).join('');
  $('#sd-steps').querySelectorAll('[data-k]').forEach(b=> b.onclick = ()=>{ sdPause(); sdGo(+b.dataset.k, +b.dataset.k===sd.k+1); });
  sdReveal();
}
/* Concepts read like a short course: after a chapter, offer the next chapter, then the next concept. */
export function sdNextUp(){
  const P = sdProb();
  /* interview problems: on to the next scenario, and after the last one, the final step */
  if(!sdIsC() && P.sim[sd.sim].live) return `<div class="sd-nextrow"><button type="button" class="btn primary sd-nextup" id="sd-nextup" data-mode-go="op">Now operate it yourself →</button><button type="button" class="btn" data-nextch="${sd.sim+1}">Follow one request: ${esc(P.sim[sd.sim+1].title)} →</button></div>`;
  if(!sdIsC()) return sd.sim < P.sim.length-1 ? `<button type="button" class="btn sd-nextup" id="sd-nextup" data-ch="${sd.sim+1}">Next scenario: ${esc(P.sim[sd.sim+1].title)} →</button>`
    : `<button type="button" class="btn primary sd-nextup" id="sd-nextup" data-arch="1">Final step: Overall architecture &amp; flow →</button>`;
  if(sd.sim < P.sim.length-1) return `<button type="button" class="btn primary sd-nextup" id="sd-nextup" data-ch="${sd.sim+1}">Next chapter: ${esc(P.sim[sd.sim+1].title)} →</button>`;
  /* the last chapter: first do it yourself (the next mode of this lesson), then the next concept, and after the last
     concept the next step of the route */
  const ready = sdD().cc.filter(c=>SD_CONCEPTS[c.id]), nx = ready[ready.findIndex(c=>c.id===sd.id) + 1], op = document.querySelector('#sd .sd-mode [data-mode="op"]'), run = document.querySelector('#sd .sd-mode [data-mode="play"]'), on = op || run;
  return `<div class="sd-nextrow">${on ? `<button type="button" class="btn primary sd-nextup" id="sd-nextup" data-mode-go="${op ? 'op' : 'play'}">${op ? 'Now operate it yourself' : 'Now run it yourself'} →</button>` : `<button type="button" class="btn sd-nextup" id="sd-nextup" data-lesson="1">Read the lesson</button>`}`
    + (nx ? `<button type="button" class="btn${on ? '' : ' primary'}" id="sd-nextc" data-go="${nx.id}">Next concept: ${esc(nx.title)} →</button>` : `<button type="button" class="btn${on ? '' : ' primary'}" data-abgo="${sd.deck==='ai' ? '#/ai-system-design/problems' : '#/system-design/evolution'}">Next step: ${sd.deck==='ai' ? 'Design AI products' : 'Grow one system'} →</button>`) + `</div>${chLessonCta('concept', sd.id)}`;
}
/* Two facts under every step: how long it takes, and which real products do this job. */
export function sdFacts(S, st){
  const t = sdTime(st), tot = sdTotal(S, sd.k), box = st.to && st.from!==st.to ? st.to : st.from, tools = sdToolsFor(box);
  const time = t.wait ? `<div class="sd-fact"><span class="sd-fact-h">Time</span><span><b>waits ${esc(t.wait)}</b>, not counted in the total</span><span class="sd-tot">Total so far <b>${sdMsFmt(tot)}</b></span></div>`
    : `<div class="sd-fact"><span class="sd-fact-h">Time</span><span><b>about ${sdMsFmt(t.ms)}</b>${t.why?`: ${esc(t.why)}`:''}</span><span class="sd-tot">Total so far <b>${sdMsFmt(tot)}</b></span></div>`;
  const real = tools ? `<div class="sd-fact"><span class="sd-fact-h">Real tools</span><span><b>${esc(sdLabel(box))}</b>: ${esc(tools)}</span></div>` : '';
  return `<div class="sd-facts">${time}${real}</div>`;
}
/* At the end: every step's time in one list, and the total. */
export function sdBudget(S){
  const rows = S.step.map((st,i)=>{ const t = sdTime(st); return `<tr><td>${i+1}</td><td>${esc(sdLabel(st.from))}${st.to && st.to!==st.from ? ' → '+esc(sdLabel(st.to)) : ''}</td><td>${t.wait ? 'waits '+esc(t.wait) : sdMsFmt(t.ms)}</td></tr>`; }).join('');
  return `<details class="sd-budget"><summary>Time budget: about <b>${sdMsFmt(sdTotal(S, S.step.length))}</b> in total. Show every step</summary><table><thead><tr><th>#</th><th>Step</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table><p class="sd-mini">Rough numbers for a quick estimate: about 40 ms for a trip over the internet, 1 ms between servers in one data centre, 1 ms for an in-memory cache, about 5 ms for an indexed database query. Waiting time is not counted.</p></details>`;
}
/* keep the diagram and the words about it on screen together */
export function sdReveal(){
  const cap = $('#sd-cap'), cv = $('#sd-canvas'), pane = $('.sd-sim'); if(!cap || !cv || !pane || !sd.k) return;
  /* Scroll so the board's top sits at the top of the visible area (on phones the step view is exactly the screen's
     height). Always to the same spot, so Previous/Play/Next stay put from step to step. Only when the step changes,
     never on a resize. */
  const key = sd.id + '|' + sd.sim + '|' + sd.k; if(sd.shown === key) return; sd.shown = key;
  const desk = innerWidth > 980, sv = sdStepView(), card = cv.closest('.sd-stagecard') || cv;
  const port = desk ? (()=>{ const r = pane.getBoundingClientRect(); return {top:r.top, h:pane.clientHeight, el:pane}; })() : sdPort();
  /* desktops scroll only when the step's own words would be cut off (not for the summary at the end of a scenario);
     tablets and phones always line the board up with the top, from the first step on */
  const say = desk && (cap.querySelector(':scope > p:not(.sd-talk)') || cap);
  const gap = sv ? 0 : 8, top = card.getBoundingClientRect().top - port.top, bottom = (say || cap).getBoundingClientRect().bottom - port.top;
  if(desk ? top >= gap - 1 && bottom <= port.h + 1 : Math.abs(top - gap) <= 1) return;
  if(port.el) port.el.scrollTop += top - gap; else scrollBy(0, top - gap);
}
/* the live numbers keep the height of their biggest moment in the scenario (every number it ever shows, at its
   longest), so Previous/Play/Next under the board do not shift as numbers appear or grow */
export function sdStatsMost(S){
  const most = {}; [S.stats || {}, ...S.step.map(x=> x.stats || {})].forEach(o=> Object.entries(o).forEach(([k,v])=>{ if(!(k in most) || String(v).length > String(most[k]).length) most[k] = v; }));
  return Object.keys(most).length ? most : null;
}
export function sdStatsHold(c, S){
  const sts = c.querySelector('.sd-stats'), most = sdStatsMost(S); if(!sts || !most) return;
  const key = sd.id + '|' + sd.sim + '|' + c.clientWidth;
  if(!sd.statsH || sd.statsH.key !== key){
    const tmp = document.createElement('div'); tmp.innerHTML = sdStatsHtml(most, null); const m = tmp.firstElementChild;
    m.style.cssText = 'visibility:hidden;position:absolute;left:0;right:0;top:0'; c.appendChild(m); sd.statsH = {key, h:m.offsetHeight}; m.remove();
  }
  sts.style.minHeight = sd.statsH.h + 'px';
}
/* in the step view the live numbers head the step's words, so the board keeps its full height */
export function sdStatsPlace(){
  const cap = $('#sd-cap'), sts = document.querySelector('#sd-canvas .sd-stats'); if(!cap || !sdStepView()) return;
  cap.querySelectorAll(':scope > .sd-stats').forEach(e=> e.remove());
  if(sts) cap.prepend(sts.cloneNode(true));
}
export function sdBubbled(){ const b = $('#sd-bubble'); return !!(b && !b.hidden && b.getClientRects().length); }
/* the bar under the diagram: how far through this chapter you are */
export function sdBar(){
  const S = sdProb().sim[sd.sim]; if(!sd.bar || !S || !sd.bar.el.isConnected) return;
  const st = sd.k ? S.step[sd.k-1] : null;
  sd.bar.sync({k:sd.k, n:S.step.length, zero:true, playing:!!sd.play, held:!!sd.pending, title: st ? sdFmt(st.msg || sdLabel(st.from)) : ''});
}
export function sdAsks(S){ return S.step.filter(s=>s.ask).length; }
/* Guess first: the question replaces the caption, with the diagram frozen just before the step. */
export function sdAsk(S, st){
  const A = st.ask, cap = $('#sd-cap');
  cap.innerHTML = `<div class="sd-ask"><div class="sd-ask-h">Guess before you look</div><p class="sd-ask-q">${sdFmt(A.q)}</p><div class="sd-ask-opts">${A.options.map((o,i)=>`<button type="button" class="sd-opt-btn" data-a="${i}">${sdFmt(o)}</button>`).join('')}</div></div>`;
  cap.querySelectorAll('[data-a]').forEach(b=> b.onclick = ()=>{ sd.answers[sdAkey(sd.pending)] = +b.dataset.a; const k = sd.pending; sd.pending = 0; sdGo(k, true); });
  sdBar();
  const f = cap.querySelector('[data-a]'); if(f) f.focus({preventScroll:true});
  sdReveal();
}
/* What a part of the step holds, in words, when the phone's camera had to leave its tag off the board (the tag would
   not fit beside the parts at a readable size). Not repeated when the part's own words already say it. */
export function sdHeldLine(st){
  const svg = sdStepView() && document.querySelector('#sd-canvas .sd-svg'); if(!svg || sd.full) return '';
  const said = String(st.talk || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  return [...new Set([st.to || st.from, st.from])].map(id=>{
    const d = svg.querySelector(`.sd-data[data-of="${id}"]`), g = svg.querySelector(`[data-node="${id}"]`);
    if(!d || !d.classList.contains('sd-off') || (id !== (st.to || st.from) && g && g.classList.contains('sd-off'))) return '';
    const lines = [...d.querySelectorAll('text')].map(x=> x.textContent);
    if(said && said.includes(lines.join('').toLowerCase().replace(/[^a-z0-9]+/g, ''))) return '';
    return `<p class="sd-held${d.classList.contains('fresh') ? ' fresh' : ''}" data-of="${id}"><b>${esc(sdLabel(id))} holds</b>${lines.map(l=>`<span>${esc(l)}</span>`).join('')}</p>`;
  }).join('');
}
export function sdAskResult(st, pick){
  const A = st.ask, ok = pick===A.answer;
  return `<div class="sd-ask-res ${ok?'ok':'no'}"><b>${ok?'Right.':'Not quite.'}</b> ${ok?'':`You picked “${sdFmt(A.options[pick])}”. The answer is “${sdFmt(A.options[A.answer])}”. `}${sdFmt(A.why||'')}</div>`;
}
/* Glossary terms that appear in this step's text and were not already explained earlier in the scenario. */
export function sdWords(S, k){
  if(typeof SD_GLOSSARY==='undefined') return [];
  const seen = new Set(), text = st => (st.say||'')+' '+(st.talk||'')+' '+(st.msg||'');
  const find = t => SD_GLOSSARY.filter(g=> g.re.test(t));
  for(let i=0;i<k-1;i++) find(text(S.step[i])).forEach(g=>seen.add(g.term));
  return find(text(S.step[k-1])).filter(g=>!seen.has(g.term)).slice(0,3).map(g=>[g.term, g.means]);
}
export function sdLabel(id){ const n = sdProb().node.find(n=>n.id===id); return n ? n.label : id; }

/* Where the line between two box centres leaves box a. */
export function sdClip(a, b){
  const dx = b.x-a.x, dy = b.y-a.y; if(!dx && !dy) return {x:a.x, y:a.y};
  const sx = dx ? (NW/2+4)/Math.abs(dx) : Infinity, sy = dy ? (NH/2+(dy>0?SD_DEPTH+4:4))/Math.abs(dy) : Infinity, s = Math.min(sx, sy);
  return {x:a.x+dx*s, y:a.y+dy*s};
}

/* The node's spot on the floor, under the object: its light and its plate, which brightens when the node is busy,
   selected or in trouble. */
export function sdShape(n){ const tint = sdRigTint(n.kind); return `<g class="sd-spot" transform="translate(${n.x},${n.y})" style="--k:${tint}">${s3Image(SD_F, s3Light(tint), 's3-light')}<path class="sd-box" d="${s3Plate(SD_F)}"/></g>`; }
/* the floor's lines, drawn under everything on a board */
export function sdFloor(id){ return `<defs>${s3Grid(SD_F, id)}</defs><rect class="s3-floor" x="-1000" y="-1000" width="3000" height="3000" fill="url(#${id})"/>`; }
/* A soft shadow on the floor under the object, and a clear rectangle over the whole node that keeps it easy to click
   (it stays still while the object lifts or shakes). */
export function sdBlock(n){ const hw = Math.round(44*SD_SCALE + 6); return `<rect class="sd-hit" x="${n.x-hw}" y="${n.y-SD_TOP}" width="${hw*2}" height="${SD_TOP+SD_BOT}"/>`; }
/* The wire between two parts, laid along the floor. at(t) is a point along it. */
export function sdWire(A, B){
  const P = s3Road(SD_F, A, B);
  const at = t=>{ const u = 1-t, a = u*u*u, b = 3*u*u*t, c = 3*u*t*t, d = t*t*t; return {x:a*P[0][0]+b*P[1][0]+c*P[2][0]+d*P[3][0], y:a*P[0][1]+b*P[1][1]+c*P[2][1]+d*P[3][1]}; };
  return {d:`M${P[0]}C${P[1]} ${P[2]} ${P[3]}`, at};
}
export function sdDraw(S, st, animate){
  sdSizeStepView(); sdUseScale(sdProb(), sdStepView() ? (innerWidth < 360 ? 180 : 240) : 380);
  const P = sdProb(), {shown, used, data, end, down, cut, stats} = sdState(S, sd.k), before = sd.k ? sdState(S, sd.k-1) : null, prev = before ? before.shown : new Set();
  /* the design builds itself: a part is not on the board until the request needs it. Then it drops onto the floor, its
     wire is drawn to it, and only then does the message leave. The parts no step used land together at the end. */
  const come = sd.full || !animate ? [] : [st && st.from, st && st.to].filter(Boolean).concat(P.node.map(n=>n.id).filter(id=> !st || id!==st.from && id!==st.to)).filter((id, i, a)=> a.indexOf(id)===i && shown.has(id) && !prev.has(id));
  const wait = st && come.some(id=> id===st.from || id===st.to) ? 700 : 0, late = i=> Math.min(i, 9)*(wait || !st ? 110 : 90) + (end && st && !wait ? 500 : 0);
  const changed = new Set(st ? Object.keys(st.data||{}) : []);
  const N = Object.fromEntries(P.node.map(n=>[n.id,n]));
  const activeEdge = st && st.to && st.from!==st.to ? sdKey(st.from, st.to) : null;
  const hot = new Set(st ? [st.from, st.to].filter(Boolean) : []);
  let fly = null;
  let h = `<svg class="sd-svg${wait ? ' sd-wait' : ''}" viewBox="${sdViewBox()}" style="${sdMinH()}" role="img" aria-label="Architecture of ${esc(P.title)}"><defs><marker id="sd-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sd-ahd"/></marker><radialGradient id="sd-orb" cx="35%" cy="32%" r="70%"><stop offset="0" class="sd-o0"/><stop offset=".45" class="sd-o1"/><stop offset="1" class="sd-o2"/></radialGradient></defs>${sdFloor('sd-fl')}`;
  P.edge.forEach(([a,b])=>{
    const both = shown.has(a) && shown.has(b);
    if(!both) return;
    const key = sdKey(a,b), isCut = cut.has(key);
    if(!sd.full && !end && !isCut && !used.has(key) && key!==activeEdge) return;
    const w = sdWire(N[a], N[b]);
    const cls = isCut ? 'cut' : key===activeEdge ? 'on' : used.has(key) ? 'used' : '';
    /* a wire seen for the first time is drawn from the part that was there to the one that just landed */
    const grow = animate && !sd.full && (come.includes(a) || come.includes(b) || key===activeEdge && !(before && before.used.has(key)));
    const gr = grow ? ` grow" pathLength="1" style="--off:${come.includes(a) && !come.includes(b) || key===activeEdge && st.from===b ? -1 : 1};--at:${Math.max(late(come.indexOf(a)), late(come.indexOf(b)), 0) + (come.length ? 280 : 0)}ms` : '';
    h += `<path class="sd-pipe ${cls}${gr}" data-a="${a}" data-b="${b}" d="${w.d}"/><path class="sd-edge ${cls}${gr}" data-a="${a}" data-b="${b}" d="${w.d}"/>`;
    if(isCut){ const m = w.at(.5); h += `<g class="sd-break" transform="translate(${m.x},${m.y})"><circle r="13"/><path d="M-5 -5L5 5M5 -5L-5 5"/></g>`; }
  });
  P.node.forEach(n=>{
    if(!shown.has(n.id)) return;
    const nth = come.indexOf(n.id), isNew = nth >= 0;
    const cls = [hot.has(n.id)?'hot':'', down.has(n.id)?'down':'', sd.sel===n.id?'sel':'', isNew?'new':'', n.kind==='ext'?'ext':''].join(' ');
    h += `<g class="sd-node k-${n.kind} ${cls}" data-node="${n.id}"${isNew?` style="--at:${late(nth)}ms"`:''} tabindex="0" role="button" aria-label="${esc(n.label)}, ${esc(SD_KIND[n.kind]||n.kind)}${n.optional?', optional':''}${down.has(n.id)?', down':''}">${sdBlock(n)}<g class="sd-top">${isNew?`<g transform="translate(${n.x},${n.y})"><path class="sd-ring" d="${s3Plate(SD_F)}"/></g>`:''}${sdFace(n)}</g>${down.has(n.id)?`<g class="sd-downmark" transform="translate(${n.x-NW/2+SD_ART_S-4},${n.y-NH/2+2})"><circle r="11"/><path d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5"/></g>`:''}</g>`;
  });
  /* what each box is holding right now: a counter value, a row, a cache entry */
  const dataBoxes = [];
  P.node.forEach(n=>{
    if(!shown.has(n.id) || !data[n.id]) return;
    const t = sdDataTag(n, data[n.id], changed.has(n.id));
    dataBoxes.push(t.box); h += come.includes(n.id) ? t.svg.replace('class="sd-data', `style="--at:${late(come.indexOf(n.id))}ms" class="sd-data late`) : t.svg;
  });
  /* the message of the current step: a packet on the edge, or a note under a box that is working */
  if(st){
    const A = N[st.from], B = st.to ? N[st.to] : null;
    if(B && st.from!==st.to){
      const w = sdWire(A, B), p = w.at(0), vert = Math.abs(B.x-A.x) < Math.abs(B.y-A.y)*.6;
      const spot = sdChipSpot(w, st.msg || '', vert, Object.fromEntries(P.node.filter(n=> shown.has(n.id)).map(n=>[n.id, n])), null, dataBoxes), m = spot.at;
      h += `<path class="sd-flow" d="${w.d}" marker-end="url(#sd-ah)"/>`;
      h += `<g class="sd-work" id="sd-chip" data-rest="translate(${m.x},${m.y})" transform="translate(${animate?p.x:m.x},${animate?p.y:m.y})">${sdTag(st.msg, spot.dir, spot.side)}</g>`;
      if(animate) h += `<circle class="sd-dot rig-pkt" id="sd-pkt" r="6" cx="${p.x}" cy="${p.y}"/>`;
      fly = Object.assign({rest: spot.t}, w);
    } else if(st.msg){
      const half = sdTagBox(st.msg, 0).w/2 + 4, x = half*2 > SD_W ? SD_W/2 : Math.max(half, Math.min(SD_W - half, A.x));   /* never past the edge of the board */
      h += `<g class="sd-work${animate?' pop':''}" transform="translate(${x},${A.y-SD_WORK})">${sdTag(st.msg, 0)}</g>`;
    }
  }
  h += `</svg>`;
  const c = $('#sd-canvas');
  const sv = sdStepView();
  const hint = sv ? `<div class="sd-maprow"><span class="sd-map-t">${sd.full ? 'Every part' : 'Where you are'}</span><button type="button" class="link-btn" id="sd-full">${sd.full ? 'Back to this step' : 'Show all'}</button></div>`
    : `<p class="sd-hint">Each part arrives when the request needs it. Click any part to see what it does. <button type="button" class="link-btn" id="sd-full">${sd.full ? 'Build it step by step' : 'Show the whole design'}</button></p>`;
  c.innerHTML = `<div class="sd-stage">${h}<div class="sd-bubble" id="sd-bubble" hidden></div></div><div class="sd-note" id="sd-note"${sd.sel?'':' hidden'}></div><div class="sd-clock" aria-live="off">${st ? `<b>${sdMsFmt(sdTotal(S, sd.k))}</b> ${end ? 'in total' : 'so far'}` : 'Press Start'}</div>${end && !sd.full && !sdIsC() ? '<div class="sd-whole">The whole architecture</div>' : ''}${sdStatsHtml(stats, st, sdStatsMost(S))}${hint}`;
  sdFit(c); sdWfMount(S);
  if(sv){ sdStatsPlace(); sdCamera(c, S, st, fly); }
  else { sdStatsHold(c, S); sdZoom(c, end); }
  $('#sd-full').onclick = ()=>{ sd.full = !sd.full; sdDraw(S, st, false); };
  if(fly) sdFly(fly, wait);
  sdBubble(st, N, animate, wait);
  sdGlide(c, animate);
  /* on narrow screens the diagram scrolls sideways: keep the action in view */
  if(!sv && st && c.scrollWidth > c.clientWidth + 4){ const a = N[st.from], z = st.to ? N[st.to] : a, mid = (a.x + z.x)/2 / SD_W * c.scrollWidth;
    c.scrollTo({left: Math.max(0, mid - c.clientWidth/2), behavior: animate ? 'smooth' : 'auto'}); }
  c.querySelectorAll('[data-node]').forEach(g=>{ const f = ()=>{ sd.sel = sd.sel===g.dataset.node ? null : g.dataset.node; sdDraw(S, st, false); };
    g.onclick = f; g.onkeydown = e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); f(); } }; });
  if(sd.sel){ const n = N[sd.sel]; if(n) $('#sd-note').innerHTML = `<div class="sd-note-h"><b>${esc(n.label)}</b><span>${esc(SD_KIND[n.kind]||n.kind)}${n.optional?' · optional':''}</span><button type="button" class="link-btn" id="sd-note-x" aria-label="Close">Close</button></div><p>${sdFmt(n.note||'')}</p>${n.tools?`<p class="sd-note-tools"><b>Real tools:</b> ${esc(n.tools)}</p>`:''}`; const x = $('#sd-note-x'); if(x) x.onclick = ()=>{ sd.sel = null; sdDraw(S, st, false); }; }
}
/* Phones (640 px and narrower) watch in a step view: the board, Previous/Play/Next and the step's words fill the
   screen together, with no page scrolling. The whole 1000-unit board would shrink names to 5 px there, so the board
   films the step instead: a camera frames the parts the request moves between, its message and what they hold, at
   0.72 px a unit or more (no word under 10 px). Parts the camera cannot show whole are left out rather than cut off,
   and a small map in the corner shows the whole design with the camera's frame on it. */
export function sdStepView(){ return innerWidth <= 640 && sd.mode !== 'play' && sd.mode !== 'op'; }
/* the part of the screen the page can use: under a sticky header, above a fixed bottom tab bar */
export function sdPort(){
  const sc = $('#sd'), hd = document.querySelector('header.top'), nav = document.querySelector('.modes');
  if(sc && sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY)){ const r = sc.getBoundingClientRect(); return {top:r.top, h:sc.clientHeight, el:sc}; }
  const top = hd && getComputedStyle(hd).position === 'sticky' ? hd.getBoundingClientRect().bottom : 0;
  const bot = nav && getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().top : innerHeight;
  return {top, h:bot - top, el:null};
}
/* sizes the step view to the screen: the board takes a little under half of it (200 to 340 px), the words get what is left */
export function sdSizeStepView(){
  const body = $('#sd-watchbody'); if(!body) return;
  const on = sdStepView(); body.classList.toggle('sd-sv', on);
  if(!on){ body.style.removeProperty('--sd-port'); body.style.removeProperty('--sd-board'); return; }
  const h = Math.round(sdPort().h), most = Math.max(200, Math.min(340, Math.round(h * .46 - 50)));
  body.style.setProperty('--sd-port', h + 'px');
  /* no taller than the scenario's biggest frame needs (sdFitBoard), so the words below get the room the board would
     have filled with empty grid */
  const fit = sd.fit && sd.fit.key === sdFitKey() ? sd.fit.h : 0;
  body.style.setProperty('--sd-board', (fit ? Math.max(170, Math.min(most, fit)) : most) + 'px');
}
/* one board height for a whole scenario on a phone, so Previous/Play/Next do not move from step to step: draw each
   step once, unseen, at the full height and keep the tallest frame the camera needed */
export const sdFitKey = ()=> [sd.id, sd.sim, sd.full ? 1 : 0, innerWidth, innerHeight].join('|');
export function sdFitBoard(S){
  if(!sdStepView()){ sd.fit = null; return; }
  if(sd.full || (sd.fit && sd.fit.key === sdFitKey())) return;
  sd.fit = null;
  const k0 = sd.k; let need = 0;
  for(let k = 0; k <= S.step.length; k++){ sd.k = k; sd.camNeed = 0; sdDraw(S, k ? S.step[k-1] : null, false); need = Math.max(need, sd.camNeed || 9999); }
  sd.k = k0;
  if(sd.anim){ cancelAnimationFrame(sd.anim); sd.anim = null; }
  sd.fit = {key: sdFitKey(), h: Math.ceil(need) + 4};
}
/* a box in board units: an element's own box moved by its translate() */
export function sdBB(el){
  try{ const b = el.getBBox(), m = /translate\(\s*([-\d.]+)[ ,]+([-\d.]+)\s*\)/.exec(el.dataset.rest || el.getAttribute('transform') || '');
    return {x:b.x + (m ? +m[1] : 0), y:b.y + (m ? +m[2] : 0), w:b.width, h:b.height}; }catch(e){ return null; }
}
/* a part's name as painted: its glyphs plus the halo stroke round them, with a little room (getBBox leaves the stroke out; Firefox's
   own box of the text includes it, so a frame that fits only the glyphs cuts the halo there) */
export function sdLblBB(el){ const b = el && sdBB(el); if(!b) return null; const s = parseFloat(getComputedStyle(el).strokeWidth) || 0; return {x:b.x - s, y:b.y - s, w:b.w + 2*s, h:b.h + 2*s}; }
/* a part as it is seen: its solid (the picture has empty room round it) and its name */
export function sdPartBB(g){ const n = g && sdProb().node.find(x=> x.id===g.dataset.node), K = SD_F && SD_F.K; return n && sdUnion([{x:n.x - .66*K, y:n.y - SD_TOP, w:1.32*K, h:SD_TOP + SD_F.foot}, sdLblBB(g.querySelector('.sd-lbl'))]); }
export const sdUnion = bs=> { bs = bs.filter(Boolean); if(!bs.length) return null; const x = Math.min(...bs.map(b=>b.x)), y = Math.min(...bs.map(b=>b.y));
  return {x, y, w:Math.max(...bs.map(b=>b.x+b.w)) - x, h:Math.max(...bs.map(b=>b.y+b.h)) - y}; };
/* On a computer or a tablet the board shows only the parts that have arrived, so the camera starts close to the first one
   and pulls back as the design grows. It never comes closer than SD_NEAR, and it has the whole board in view at the end. */
export const SD_NEAR = 1.4;
export function sdZoom(c, end){
  const svg = c.querySelector('.sd-svg'); if(!svg || sd.full || end) return;
  const r = SD_W/SD_VH, parts = sdUnion([...svg.querySelectorAll('[data-node]')].map(sdPartBB)); if(!parts) return;
  const said = sdUnion([...svg.querySelectorAll('.sd-data, .sd-work')].map(sdBB));
  /* room round the parts for what they say; then whatever is written must be inside too */
  const T = sdUnion([{x:parts.x - 6, y:parts.y - 4, w:parts.w + 12, h:parts.h + 8}, said && {x:said.x - 6, y:said.y - 6, w:said.w + 12, h:said.h + 12}]), U = sdUnion([T, {x:parts.x - 95, y:parts.y - 55, w:parts.w + 190, h:parts.h + 80}]);
  const w = Math.max(Math.min(SD_W, Math.max(SD_W/SD_NEAR, U.w, U.h*r)), T.w, T.h*r), h = w/r;
  /* what is there stays in the middle (the floor goes on past the edge of the parts' own area), and nothing of it is cut */
  const mid = (at, size, lo, len)=> Math.max(lo + len - size, Math.min(lo, at - size/2));
  svg.setAttribute('viewBox', [mid(U.x + U.w/2, w, T.x, T.w), mid(U.y + U.h/2, h, T.y, T.h), w, h].map(v=> v.toFixed(1)).join(' '));
}
/* moves from the last frame to this one instead of jumping (everything on the board was placed for the last frame of the move) */
export function sdGlide(c, animate){
  if(sd.glide){ cancelAnimationFrame(sd.glide); sd.glide = null; }
  const svg = c.querySelector('.sd-svg'), key = [sd.id, sd.sim, innerWidth].join('|'), was = sd.cam; if(!svg) return;
  const to = svg.getAttribute('viewBox').split(' ').map(Number); sd.cam = {key, at:to};
  if(!animate || !was || was.key !== key || was.at.every((v, i)=> Math.abs(v - to[i]) < 1)) return;
  const t0 = performance.now(), D = 650, set = q=>{ const at = was.at.map((v, i)=> v + (to[i] - v)*q); sd.cam.at = at; svg.setAttribute('viewBox', at.map(v=> v.toFixed(1)).join(' ')); };
  const tick = t=>{ const k = Math.max(0, Math.min(1, (t - t0)/D)); set(k < .5 ? 4*k*k*k : 1 - Math.pow(2 - 2*k, 3)/2); sd.glide = k < 1 ? requestAnimationFrame(tick) : null; };
  set(0); sd.glide = requestAnimationFrame(tick);
}
export function sdCamera(c, S, st, fly){
  const svg = c.querySelector('.sd-svg'); if(!svg) return;
  const W = svg.clientWidth || c.clientWidth, H = svg.clientHeight; if(!W || !H) return;
  const full = {x:0, y:SD_Y0, w:SD_W, h:SD_VH};
  let cam = full;
  if(!sd.full){
    /* the step on screen, or before Start the first step's parts */
    const s0 = st || S.step[0], ids = s0 ? [...new Set([s0.from, s0.to].filter(Boolean))] : [];
    /* a part as drawn: its picture and its name (not the wider invisible area that takes clicks) */
    const part = id=> sdPartBB(svg.querySelector(`[data-node="${id}"]`));
    const held = id=> { const d = svg.querySelector(`.sd-data[data-of="${id}"]`); return d && sdBB(d); };
    const chip = st ? svg.querySelector('#sd-chip') || svg.querySelector('.sd-work') : null;
    const pad = b=> b && {x:b.x - 8, y:b.y - 8, w:b.w + 16, h:b.h + 16};
    const fits = b=> b && Math.min(W / b.w, H / b.h) >= SD_MIN;
    /* both ends with the message; else where the request lands with the message; else that part alone */
    const dest = ids[ids.length - 1];
    let T = pad(sdUnion(ids.flatMap(id=>[part(id), held(id)]).concat(chip && sdBB(chip))));
    if(!fits(T) && chip && fly && chip.id === 'sd-chip'){
      /* the two ends are too far apart for one readable frame: slide the message along its wire towards the part it
         is going to, to the first spot where the two fit together without the message covering that part's name */
      const own = chip.getBBox(), name = svg.querySelector(`[data-node="${dest}"] .sd-lbl`), nb = name && sdBB(name);
      /* what that part holds comes too when it fits; on the narrowest phones it may not */
      found: for(const withHeld of [true, false]) for(const t of [.5, .55, .6, .65, .7, .75, .8, .85, .9]){
        const at = fly.at(t), cb = {x:own.x + at.x, y:own.y + at.y, w:own.width, h:own.height};
        if(nb && sdOverlap(cb, nb) > 0) continue;
        if(cb.x < 2 || cb.x + cb.w > SD_W - 2 || cb.y < SD_Y0 + 2) continue;   /* the frame never leaves the board, so neither may the message */
        const U = pad(sdUnion([part(dest), withHeld && held(dest), cb]));
        if(fits(U)){ T = U; fly.rest = t; chip.dataset.rest = `translate(${at.x},${at.y})`; if(!svg.querySelector('#sd-pkt')) chip.setAttribute('transform', chip.dataset.rest); break found; }
      }
      /* a long name beside a wide message leaves no such spot: the message then rests right above the part */
      const b = part(dest);
      if(!fits(T) && b){ const x = Math.max(4, Math.min(SD_W - own.width - 4, b.x + b.w/2 - own.width/2)), y = Math.max(SD_Y0 + 2, b.y - own.height - 6), U = pad(sdUnion([b, {x, y, w:own.width, h:own.height}]));
        if(fits(U)){ T = U; fly.restAt = {x:x - own.x, y:y - own.y}; chip.dataset.rest = `translate(${(x - own.x).toFixed(1)},${(y - own.y).toFixed(1)})`; if(!svg.querySelector('#sd-pkt')) chip.setAttribute('transform', chip.dataset.rest); } }
    }
    if(!fits(T)) T = [pad(sdUnion([part(dest), held(dest), chip && sdBB(chip)])), pad(sdUnion([part(dest), chip && sdBB(chip)])), pad(part(dest))].find(fits) || pad(part(dest));
    if(T){
      const k = Math.max(SD_MIN, Math.min(1.15, W / T.w, H / T.h)), w = W / k, h = H / k;
      /* stay on the board where the board is bigger than the frame */
      const clampX = x=> w >= SD_W ? (SD_W - w)/2 : Math.max(0, Math.min(SD_W - w, x));
      const clampY = y=> h >= SD_VH ? SD_Y0 + (SD_VH - h)/2 : Math.max(SD_Y0, Math.min(SD_Y0 + SD_VH - h, y));
      /* the frame has room to spare round the step: slide it (keeping the step inside) to show as many other parts
         whole as it can, so the step is seen with its neighbours instead of empty grid */
      const others = [...svg.querySelectorAll('[data-node]')].map(g=> part(g.dataset.node)).filter(Boolean);
      const whole = (x, y)=> others.filter(b=> b.x >= x && b.y >= y && b.x + b.w <= x + w && b.y + b.h <= y + h).length;
      let best = null;
      for(let i = 0; i <= 8; i++) for(let j = 0; j <= 8; j++){
        const x = clampX(T.x + T.w - w + (w - T.w) * i/8), y = clampY(T.y + T.h - h + (h - T.h) * j/8);
        if(x > T.x + .5 || y > T.y + .5 || x + w < T.x + T.w - .5 || y + h < T.y + T.h - .5) continue;
        const n = whole(x, y), off = Math.abs(x + w/2 - (T.x + T.w/2)) + Math.abs(y + h/2 - (T.y + T.h/2));
        if(!best || n > best.n || n === best.n && off < best.off) best = {x, y, n, off};
      }
      cam = best ? {x:best.x, y:best.y, w, h} : {x:clampX(T.x + T.w/2 - w/2), y:clampY(T.y + T.h/2 - h/2), w, h};
      sd.camNeed = Math.min(H, T.h * k);
    }
  }
  if(cam === full) sd.camNeed = H;
  svg.setAttribute('viewBox', `${cam.x.toFixed(1)} ${cam.y.toFixed(1)} ${cam.w.toFixed(1)} ${cam.h.toFixed(1)}`);
  /* a part, or what it holds, that the frame would cut is left out; so are wires to parts that are left out */
  const inside = b=> b && b.x >= cam.x - 1 && b.y >= cam.y - 1 && b.x + b.w <= cam.x + cam.w + 1 && b.y + b.h <= cam.y + cam.h + 1;
  const off = new Set();
  svg.querySelectorAll('[data-node]').forEach(g=>{ const b = sdPartBB(g); const out = !sd.full && !inside(b); g.classList.toggle('sd-off', out); if(out) off.add(g.dataset.node); });
  svg.querySelectorAll('.sd-data').forEach(d=> d.classList.toggle('sd-off', !sd.full && (off.has(d.dataset.of) || !inside(sdBB(d)))));
  svg.querySelectorAll('[data-a]').forEach(e=> e.classList.toggle('sd-off', off.has(e.dataset.a) || off.has(e.dataset.b)));
  /* the map: every part as a dot, the parts in this step lit, the camera's frame drawn on it */
  const row = c.querySelector('.sd-maprow'); if(!row) return;
  const P = sdProb(), N = Object.fromEntries(P.node.map(n=>[n.id, n])), hot = new Set(st ? [st.from, st.to] : []);
  const map = `<svg class="sd-map" viewBox="0 ${SD_Y0} ${SD_W} ${SD_VH}" aria-hidden="true">${P.edge.map(([a,b])=>`<line x1="${N[a].x}" y1="${N[a].y}" x2="${N[b].x}" y2="${N[b].y}"/>`).join('')}${P.node.map(n=>`<circle class="${hot.has(n.id)?'hot':off.has(n.id) || !svg.querySelector(`[data-node="${n.id}"]`)?'off':''}" cx="${n.x}" cy="${n.y}" r="30"/>`).join('')}${sd.full ? '' : `<rect class="cam" x="${cam.x}" y="${cam.y}" width="${cam.w}" height="${cam.h}" rx="14"/>`}</svg>`;
  row.insertAdjacentHTML('afterbegin', map);
}
/* Concepts carry their own live numbers (round trips, hit rate, load...): a step sets them with `stats`, and they stay until changed. */
export function sdStatsHtml(stats, st, keep){
  const keys = Object.keys(stats||{}); if(!keys.length) return keep ? '<dl class="sd-stats"></dl>' : '';
  const fresh = new Set(Object.keys((st && st.stats) || {}));
  return `<dl class="sd-stats">${keys.map(k=>`<div class="${fresh.has(k)?'fresh':''}"><dt>${esc(k)}</dt><dd>${esc(stats[k])}</dd></div>`).join('')}</dl>`;
}
/* Where the time went, like a browser's network timeline: one bar per step, as wide as the time it took, coloured by
   what kind of work it was. Steps still to come are drawn faint, so students see the whole shape before they start. */
export const SD_WF = [['net','Network','over the internet'],['dc','Inside the data centre','between our servers'],['mem','Memory','cache reads and writes'],['disk','Database and storage','disk and indexes'],['dev','On the device','browser work']];
export function sdWfKind(st){
  const N = Object.fromEntries(sdProb().node.map(n=>[n.id,n])), a = (N[st.from]||{}).kind, b = st.to ? (N[st.to]||{}).kind : a;
  if(st.cat) return st.cat;
  if(!st.to || st.from===st.to) return a==='client' ? 'dev' : 'dc';
  if(a==='client' || b==='client' || a==='ext' || b==='ext' || a==='dns' || b==='dns') return 'net';
  if(b==='cache' || a==='cache') return 'mem';
  if(['db','store','search'].includes(b) || ['db','store','search'].includes(a)) return 'disk';
  return 'dc';
}
/* The waterfall is its own card just before the step caption, so it works with any layout of the stage around it. */
export function sdWfMount(S){
  let el = $('#sd-wf'); const cap = $('#sd-cap');
  if(!sdIsC()){ if(el) el.remove(); return; }
  /* under the step's words, so the words sit right under Previous/Play/Next */
  if(!el && cap){ el = document.createElement('div'); el.id = 'sd-wf'; el.className = 'sd-wf-card'; cap.after(el); }
  if(el) el.innerHTML = sdWaterfall(S);
}
export function sdWaterfall(S){
  const rows = S.step.map((st,i)=>({i, t:sdTime(st), k:sdWfKind(st), st})).filter(r=>!r.t.wait);
  const total = rows.reduce((a,r)=>a+r.t.ms,0); if(!total) return '';
  const sums = {}; rows.forEach(r=>{ if(r.i < sd.k) sums[r.k] = (sums[r.k]||0) + r.t.ms; });
  const done = sdTotal(S, sd.k);
  const bars = rows.map(r=>`<span class="wf-${r.k}${r.i<sd.k-1?' done':r.i===sd.k-1?' on':''}" style="flex:${Math.max(r.t.ms, total/120)} 0 0" title="${r.i+1}. ${esc(sdLabel(r.st.from))}${r.st.to && r.st.to!==r.st.from ? ' → '+esc(sdLabel(r.st.to)) : ''}: ${sdMsFmt(r.t.ms)}"></span>`).join('');
  const legend = SD_WF.filter(([k])=>rows.some(r=>r.k===k)).map(([k,t,d])=>`<span class="wf-key"><i class="wf-${k}"></i>${esc(t)} <b>${sdMsFmt(sums[k]||0)}</b></span>`).join('');
  return `<div class="sd-wf" aria-label="Where the time goes"><div class="sd-wf-h"><span>Where the time goes</span><span class="sd-wf-t"><b>${sdMsFmt(done)}</b> of about ${sdMsFmt(total)} for this chapter</span></div><div class="sd-wf-bar">${bars}</div><div class="sd-wf-keys">${legend}</div></div>`;
}
/* A message in a rounded box, sized by its length (mono font, 8.4 units a character). A message wider than the
   board allows (380 units; 240 in the phone step view, 180 on the narrowest phones) wraps onto up to three lines at spaces and punctuation, so its
   words never run out of the box. */
export let SD_TAGW = 380;
export function sdTagLines(t){
  const max = Math.max(8, Math.floor((SD_TAGW - 20) / 8.4)); if(t.length <= max) return [t];
  const out = []; let rest = t;
  while(rest.length > max && out.length < 2){
    let cut = -1; for(let i = max; i > max * .45; i--) if(/[\s,;{}()=&?\/]/.test(rest[i])){ cut = rest[i] === ' ' ? i : i + 1; break; }
    if(cut < 0) cut = max;
    out.push(rest.slice(0, cut).trimEnd()); rest = rest.slice(cut).trimStart();
  }
  if(rest.length > max) rest = rest.slice(0, max - 1) + '…';
  return out.concat(rest ? [rest] : []);
}
export function sdTag(msg, dir, side){
  const t = String(msg||'').replace(/[`*]/g,''); if(!t) return '';
  const {x, y, w, h, lines} = sdTagBox(t, dir, side);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>${lines.map((l,i)=>`<text x="${x+w/2}" y="${y+18+i*18}">${esc(l)}</text>`).join('')}<title>${esc(t)}</title>`;
}
/* where sdTag draws its box, relative to the point it hangs from: above (dir -1), below (1) or on it (0); beside it
   on the right (side 1) or left (side -1). A note on a part (dir 0, side 0) grows upwards from the same bottom edge. */
export function sdTagBox(t, dir, side){
  const lines = sdTagLines(String(t).replace(/[`*]/g,'')), w = Math.max(...lines.map(l=>l.length))*8.4+20, h = 8 + lines.length*18;
  return {w, h, lines, y: dir>0 ? 14 : dir<0 ? -10 - h : side ? -h/2 : 13 - h, x: side>0 ? 12 : side<0 ? -w-12 : -w/2};
}
/* What a part takes up on the board: its picture and its name (the name can be wider than the picture). */
export function sdNodeBox(n){ const lw = Math.min(176, String(n.label||'').length*8.2); const hw = Math.max(34*SD_SCALE + 8, lw/2 + 4);
  return {x:n.x - hw, y:n.y - SD_TOP, w:hw*2, h:SD_TOP + SD_LBL + 8}; }
export const sdOverlap = (a, b)=> Math.max(0, Math.min(a.x+a.w, b.x+b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y+a.h, b.y+b.h) - Math.max(a.y, b.y));
/* Where the message chip of a step rests on its wire: the spot (along the wire, above/below or beside it) that covers
   the fewest parts, names and data tags, so the chip never sits on a label. */
export function sdChipSpot(w, msg, vert, N, skip, extra){
  /* covering a part's name costs fifteen times as much as covering its picture */
  const names = Object.values(N).map(n=>{ const lw = Math.min(176, String(n.label||'').length*8.2) + 8; return {x:n.x - lw/2, y:n.y + SD_LBL - 15, w:lw, h:n.optional ? 38 : 22, k:14}; });
  const boxes = Object.values(N).map(sdNodeBox).concat(extra || [], names);
  let best = null;
  for(const t of [.5, .4, .6, .3, .7, .2, .8, .45, .55, .35, .65, .25, .75, .15, .85]){
    const m = w.at(t);
    for(const [dir, side] of vert ? [[0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1], [-1, 0], [1, 0]] : [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]]){
      const b = sdTagBox(msg, dir, side), r = {x:m.x + b.x, y:m.y + b.y, w:b.w, h:b.h};
      let cost = boxes.reduce((a, o)=> a + sdOverlap(r, o)*(o.k || 1), 0);
      if(r.x < 0 || r.x + r.w > SD_W || r.y < SD_Y0 || r.y + r.h > SD_Y0 + SD_VH) cost += 1e6;
      cost += Math.abs(t - .5) * 40;               /* prefer the middle of the wire when it is free */
      if(!best || cost < best.cost) best = {t, dir, side, cost, at:m};
    }
  }
  return best;
}
/* The box doing the work says what it is doing, in a speech bubble placed above or below it. */
export function sdBubble(st, N, animate, wait){
  const b = $('#sd-bubble'); if(!b || !st || !st.talk) return;
  const who = st.who || st.from, n = N[who], stage = b.parentElement, svg = stage.querySelector('svg'), g = stage.querySelector(`[data-node="${who}"]`);
  if(!n || !svg || !g) return;
  b.innerHTML = `<b>${esc(n.label)}</b>${sdFmt(st.talk)}`; b.hidden = false;
  /* the message chip is still at the start of its wire: measure it where it will come to rest */
  const chip = stage.querySelector('#sd-chip'), was = chip && chip.getAttribute('transform');
  if(chip && chip.dataset.rest) chip.setAttribute('transform', chip.dataset.rest);
  const sr = stage.getBoundingClientRect(), r = g.getBoundingClientRect();
  /* as narrow as its words need (a short line makes a small bubble), never wider than 250 px; a narrower, taller
     bubble is tried too (down to 120 px, which fits beside a part at the board's edge), for a crowded board */
  b.style.left = '0px'; b.style.width = ''; b.style.maxWidth = Math.min(250, sr.width - 16) + 'px';
  const bw0 = Math.max(120, Math.min(250, sr.width - 16, Math.ceil(b.getBoundingClientRect().width) + 2));
  const sizes = [bw0, 200, 160, 120].filter((w, i)=> i === 0 || w < bw0 - 20).map(w=>{ b.style.width = w + 'px'; return [w, b.offsetHeight]; });
  b.style.maxWidth = '';
  const cx = r.left - sr.left + r.width/2, cy = r.top - sr.top + r.height/2;
  /* weights per pixel covered: words matter most (the moving message, another part's name, data that just changed),
     pictures much less, and a faint part's picture least */
  const others = [];
  stage.querySelectorAll('.sd-node').forEach(e=>{ if(e===g) return;
    const k = e.classList.contains('hot') ? 1.5 : e.classList.contains('faint') ? .6 : 1, l = e.querySelector('.sd-lbl'), t = e.querySelector('.sd-top');
    if(l){ const q = l.getBoundingClientRect(); others.push({r:{left:q.left-6, right:q.right+6, top:q.top-6, bottom:q.bottom+6}, w:40*k}); } if(t) others.push({r:t.getBoundingClientRect(), w:3*k}); });
  stage.querySelectorAll('.sd-data, .sd-work').forEach(e=>{ const q = e.getBoundingClientRect(), pad = e.classList.contains('sd-work') ? 8 : 4; others.push({r:{left:q.left-pad, right:q.right+pad, top:q.top-pad, bottom:q.bottom+pad}, w:e.classList.contains('sd-work') ? 60 : e.classList.contains('fresh') ? 40 : 8}); });
  if(chip && was) chip.setAttribute('transform', was);
  const cover = (x,y,bw,bh)=> others.reduce((a,o)=>{ const ox = Math.max(0, Math.min(x+bw, o.r.right-sr.left) - Math.max(x, o.r.left-sr.left)), oy = Math.max(0, Math.min(y+bh, o.r.bottom-sr.top) - Math.max(y, o.r.top-sr.top)); return a + ox*oy*o.w; }, 0);
  /* candidate spots all round the box, near first: above and below (slid left or right in 20 px steps), beside it on
     either side (slid up or down in small steps), each a little farther out four times. Every spot stays on the board
     and keeps the tail pointing straight at the part that is talking. The spot that covers least wins; a farther,
     slid or narrower bubble pays a little for it. */
  const cands = [], T = r.top - sr.top, Bt = r.bottom - sr.top, L = r.left - sr.left, R = r.right - sr.left;
  for(const [bw, bh] of sizes) for(const d of [10, 22, 34, 48]){
    const pay = (d - 10)*40 + (bw0 - bw)*12;
    for(let dx = -(bw/2 - 16); dx <= bw/2 - 16; dx += 20){
      cands.push(['above', cx - bw/2 + dx, T - bh - d, bw, bh, pay + Math.abs(dx)*6]);
      cands.push(['below', cx - bw/2 + dx, Bt + d, bw, bh, pay + Math.abs(dx)*6]);
    }
    for(let dy = -bh/2 + 16; dy <= bh/2 - 16 + 1e-6; dy += Math.max(4, (bh - 32)/6)){
      cands.push(['right', R + d + 2, cy - bh/2 - dy, bw, bh, pay + Math.abs(dy)*6]);
      cands.push(['left', L - bw - d - 2, cy - bh/2 - dy, bw, bh, pay + Math.abs(dy)*6]);
    }
  }
  const fits = cands.filter(([, x, y, bw, bh])=> x >= 4 && x + bw <= sr.width - 4 && y >= 0 && y + bh <= sr.height);
  const [side, left, top, bw, bh] = (fits.length ? fits : [['below', Math.max(8, Math.min(sr.width - bw0 - 8, cx - bw0/2)), Bt + 10, bw0, sizes[0][1], 0]])
    .map(c=>[...c.slice(0, 5), cover(c[1], c[2], c[3], c[4]) + c[5]]).sort((a, c)=> a[5] - c[5])[0];
  b.style.width = bw + 'px';
  b.style.left = left + 'px'; b.style.top = top + 'px';
  b.style.setProperty('--tail', Math.max(14, Math.min(bw-14, cx - left)) + 'px');
  b.style.setProperty('--tail-y', Math.max(14, Math.min(bh-14, cy - top)) + 'px');
  b.dataset.side = side;
  /* no spot leaves every part's name, the moving message and fresh data clear: no bubble, the step's words carry what
     the part says instead (sdGo shows the line in the caption when the bubble is hidden) */
  const hit = others.some(o=> o.w >= 24 && Math.min(left + bw, o.r.right - sr.left) - Math.max(left, o.r.left - sr.left) >= 4 && Math.min(top + bh, o.r.bottom - sr.top) - Math.max(top, o.r.top - sr.top) >= 4);
  if(hit){ b.hidden = true; return; }
  if(animate){ b.classList.add('pop'); b.style.animationDelay = Math.max(wait, 350) + 'ms'; }
}
/* A dot travels the edge from sender to receiver, then fades out at the arrowhead. */
export function sdFly(w, wait){
  const g = $('#sd-pkt'), chip = $('#sd-chip'); if(!g) return;
  const t0 = performance.now() + (wait || 0), D = 1100;
  const tick = t=>{ const k = Math.max(0, Math.min(1,(t-t0)/D)), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2, at = w.at(e);
    g.setAttribute('cx', at.x); g.setAttribute('cy', at.y);
    if(chip){ const q = Math.min(e*2, 1), p = w.at(q*(w.rest || .5)), c = w.restAt ? {x:p.x + (w.restAt.x - p.x)*q, y:p.y + (w.restAt.y - p.y)*q} : p; chip.setAttribute('transform', `translate(${c.x},${c.y})`); }
    if(k<1) sd.anim = requestAnimationFrame(tick); else { sd.anim = null; g.classList.add('gone'); } };
  sd.anim = requestAnimationFrame(tick);
}

/* ---------- the interview walkthrough ---------- */
export function sdList(items, cls){ return items && items.length ? `<ul class="sd-ul ${cls||''}">${items.map(t=>`<li>${sdFmt(t)}</li>`).join('')}</ul>` : ''; }
export function sdWatch(simId, label){
  const P = sdProb(), j = P.sim.findIndex(s=>s.id===simId); if(j<0) return '';
  return `<button type="button" class="sd-watch" data-watch="${j}">${esc(label || 'Watch it: '+P.sim[j].title)}</button>`;
}
/* Questions with several approaches: the student picks first, then sees every option graded. */
export function sdChoose(list){
  return (list||[]).map((d,i)=>{
      const pk = sd.id+'|'+i, pick = sd.deepPick[pk], multi = d.option.length > 1;
      const head = `<div class="sd-deep"><h3>${i+1}. ${esc(d.q)}</h3>${d.why?`<p class="sd-mini">${sdFmt(d.why)}</p>`:''}`;
      if(multi && pick===undefined){
        const order = d.option.map((o,j)=>j).sort((a,b)=> ((a*7+i*3)%5) - ((b*7+i*3)%5));
        return head + `<div class="sd-pick"><span class="sd-pick-h">Which would you choose?</span>${order.map(j=>`<button type="button" class="sd-opt-btn" data-deep="${i}" data-o="${j}">${esc(d.option[j].name)}</button>`).join('')}<button type="button" class="link-btn sd-pick-skip" data-deep="${i}" data-o="-1">Just show me</button></div></div>`;
      }
      const best = d.option.reduce((b,o,j)=> SD_GRADE[o.grade] > SD_GRADE[d.option[b].grade] ? j : b, 0);
      const verdict = !multi || pick<0 ? '' : pick===best ? `<p class="sd-ask-res ok"><b>Good call.</b> That is the strongest answer here.</p>` : `<p class="sd-ask-res no"><b>Close, but there is a stronger option.</b> Read why below.</p>`;
      return head + verdict + `<div class="sd-opts">` + d.option.map((o,j)=>`<div class="sd-opt g-${o.grade.toLowerCase()}${multi && j===pick?' picked':''}"><div class="sd-opt-h"><span class="sd-grade">${esc(o.grade)}</span><b>${esc(o.name)}</b>${multi && j===pick?'<span class="sd-yours">your pick</span>':''}</div><p>${sdFmt(o.text)}</p>${o.sim?sdWatch(o.sim):''}</div>`).join('') + `</div></div>`;
    }).join('');
}
export function sdTrades(list){
  return list && list.length ? `<h3 class="desc-h">Trade-offs to say out loud</h3><p class="sd-mini">Every choice gives something up. Naming what you gave up is what makes an answer sound senior.</p><div class="sd-trades">` +
    list.map(t=>`<div class="sd-trade"><div class="sd-trade-h">${esc(t.choice)}</div><div class="sd-trade-pick"><span class="sd-grade ok">We pick</span><b>${sdFmt(t.pick)}</b><span class="sd-over">over ${sdFmt(t.over)}</span></div><p>${sdFmt(t.why)}</p></div>`).join('') + `</div>` : '';
}
/* ---------- the lesson beside a concept ---------- */
/* what to finish first (`needs`) and the Databases lessons that go deeper (`deeper`), from concepts/catalog.toml */
export function sdDeeper(ref){
  const [k, id] = ref.split('/');
  /* titles from LR_META (07d-meta.js), so the links show before those tracks have loaded; opening one fetches it */
  const t = LR_META.titles[k] && LR_META.titles[k][id];
  if(!t) return null;
  if(k==='sql') return {t, track:'SQL', go:()=> sqOpen(id)};
  if(k==='nosql') return {t, track:'NoSQL', go:()=> nqOpen(id)};
  /* `inside` (AI concepts): the LLM and ML lessons that show the mechanism inside one model */
  if(k==='llm') return {t, track:'LLMs', go:()=> lmOpen(id)};
  if(k==='ml') return {t, track:'Machine Learning', go:()=> mlOpen(id)};
  return null;
}
export function sdLinks(id){
  const c = SD_CONCEPT_CATALOG.find(x=> x.id===id) || AI_CONCEPT_CATALOG.find(x=> x.id===id); if(!c) return '';
  let h = '';
  const nd = (c.needs || []).filter(n=> SD_CONCEPTS[n]);
  if(nd.length) h += `<h3 class="desc-h">Builds on</h3><p class="sd-mini">This lesson uses ideas from these concepts. Open one first if a word here is new.</p><div class="sd-rel">${nd.map(n=>`<button type="button" class="sd-watch" data-rel="${n}">${esc(SD_CONCEPTS[n].title)}</button>`).join('')}</div>`;
  const dp = (c.deeper || []).map(r=> [r, sdDeeper(r)]).filter(x=> x[1]);
  if(dp.length) h += `<h3 class="desc-h">Go deeper in Databases</h3><p class="sd-mini">The database tracks show what happens inside the database itself, on a real engine.</p><div class="sd-rel">${dp.map(([r, d])=>`<button type="button" class="sd-watch" data-deeper="${esc(r)}">${esc(d.t)} <span>${d.track}</span></button>`).join('')}</div>`;
  const ins = (c.inside || []).map(r=> [r, sdDeeper(r)]).filter(x=> x[1]);
  if(ins.length) h += `<h3 class="desc-h">How it works inside the model</h3><p class="sd-mini">This lesson is the fleet view. These lessons show the same idea inside one model, step by step.</p><div class="sd-rel">${ins.map(([r, d])=>`<button type="button" class="sd-watch" data-deeper="${esc(r)}">${esc(d.t)} <span>${d.track}</span></button>`).join('')}</div>`;
  return h;
}
export function sdLesson(P, key){
  const L = P.learn; let h = '';
  if(key==='idea'){
    h += L.idea.map((p,i)=>`<p class="${i?'sd-para':'sd-lead'}">${sdFmt(p)}</p>`).join('');
    if(L.flow) h += `<h3 class="desc-h">${esc(L.flow_title || 'The whole idea in one line')}</h3><ol class="sd-strip">${L.flow.map((f,i)=>`<li><span class="sd-n">${i+1}</span><b>${esc(f.t)}</b><span>${sdFmt(f.d)}</span></li>`).join('')}</ol>`;
    if(P.analogy) h += `<div class="sd-analogy"><b>In everyday terms</b><p>${sdFmt(P.analogy)}</p></div>`;
    if(L.key){ // LR2-EDU-007: terms marked advanced wait behind a closed disclosure
      const kd = ks=> `<dl class="sd-keys">${ks.map(k=>`<div><dt>${esc(k.term)}</dt><dd>${sdFmt(k.means)}</dd></div>`).join('')}</dl>`;
      const core = L.key.filter(k=> !k.advanced), more = L.key.filter(k=> k.advanced);
      h += `<h3 class="desc-h">Words to know</h3>${kd(core)}` + (more.length ? lrAdv(`${more.length} more terms: ${esc(more.map(k=> k.term).join(', '))}`, kd(more)) : '');
    }
    if(L.numbers) h += `<h3 class="desc-h">Numbers worth remembering</h3>${sdList(L.numbers,'nums')}`;
    h += sdLinks(P.id);
  } else if(key==='how'){
    h += `<p class="sd-lead">${sdFmt(L.how_intro || 'The same ideas as the chapters on the left, one at a time. Press Watch it to replay the matching chapter.')}</p>`;
    h += L.how.map((s,i)=>`<div class="sd-hld"><div class="sd-hld-h"><span class="sd-n">${i+1}</span><h3>${esc(s.title)}</h3></div>${(s.text||[]).map(p=>`<p>${sdFmt(p)}</p>`).join('')}${s.code?`<pre class="sd-code">${esc(s.code)}</pre>`:''}${s.sim?sdWatch(s.sim):''}</div>`).join('');
  } else if(key==='choose'){
    h += `<p class="sd-lead">There is rarely one right answer. For each question, pick what you would do before you read the options.</p>` + sdChoose(L.choose) + sdTrades(L.tradeoffs);
  } else if(key==='use'){
    const I = L.interview;
    h += `<p class="sd-lead">${sdFmt(I.intro || 'How this concept shows up in a system design interview, and how to talk about it.')}</p>`;
    h += `<h3 class="desc-h">When to bring it up</h3>${sdList(I.when)}`;
    if(I.say) h += `<h3 class="desc-h">Say it like a strong candidate</h3><p class="sd-mini">Same idea, two ways to say it. The strong one has a number or a reason.</p><div class="sd-strong">` +
      I.say.map(x=>`<div class="sd-pair"><p class="weak"><span>Weak</span>${sdFmt(x.weak)}</p><p class="strong"><span>Strong</span>${sdFmt(x.strong)}</p></div>`).join('') + `</div>`;
    if(I.traps) h += `<h3 class="desc-h">Common mistakes</h3>${sdList(I.traps,'traps')}`;
    const rel = (L.related||[]).filter(id=>SD_PROBLEMS[id]);
    if(rel.length) h += `<h3 class="desc-h">See it in an interview problem</h3><p class="sd-mini">These problems lean on this concept. Open one to see it inside a whole design.</p><div class="sd-rel">${rel.map(id=>`<button type="button" class="sd-watch" data-rel="${id}">${esc(SD_PROBLEMS[id].title)}</button>`).join('')}</div>`;
  } else if(key==='check'){
    const Q = L.check, got = Q.map((q,i)=> sd.quiz[sd.id+'|'+i]), done = got.filter(v=>v!==undefined).length, right = Q.filter((q,i)=> got[i]===q.answer).length;
    h += `<p class="sd-lead">${Q.length} quick questions. Answer from memory, then read why.</p><div class="sd-quiz-score"><span>Answered <b>${done} of ${Q.length}</b></span><span>Right <b>${right}</b></span>${done ? '<button type="button" class="link-btn" data-qz-reset>Start again</button>' : ''}</div>`;
    h += `<ol class="sd-quiz">` + Q.map((q,i)=>{
      const pick = got[i], open = pick===undefined;
      return `<li class="${open?'':pick===q.answer?'ok':'no'}"><p class="sd-quiz-q">${sdFmt(q.q)}</p><div class="sd-quiz-opts">${q.options.map((o,j)=> open
        ? `<button type="button" class="sd-opt-btn" data-qz="${i}" data-a="${j}">${sdFmt(o)}</button>`
        : `<span class="sd-quiz-o${j===q.answer?' right':''}${j===pick && pick!==q.answer?' wrong':''}">${sdFmt(o)}</span>`).join('')}</div>${open ? '' : `<p class="sd-ask-res ${pick===q.answer?'ok':'no'}"><b>${pick===q.answer?'Right.':'Not quite.'}</b> ${sdFmt(q.why)}</p>`}</li>`;
    }).join('') + `</ol>`;
    if(done===Q.length) h += `<div class="sd-done sd-quiz-end"><p>${right===Q.length ? 'All right. You have this concept.' : `You got ${right} of ${Q.length}. Replay the chapters for the ones you missed, then try again.`}</p></div>`;
  }
  return h;
}
export function sdRenderWalk(){
  const P = sdProb(), W = P.walk, key = sdSections()[sd.sec][0];
  document.querySelectorAll('#sd [data-sec]').forEach(b=> b.setAttribute('aria-selected', +b.dataset.sec===sd.sec));
  let h = '';
  if(sdIsC()) h = sdLesson(P, key);
  else h = `<h2 class="sd-jh"><span>Step ${sd.sec+1} of ${SD_JOURNEY.length}</span>${esc(SD_JOURNEY[sd.sec][2])}</h2>` + sdJourney(P, W, key);
  const body = $('#sd-body'), keep = sd.keepScroll; body.innerHTML = h; if(!keep) body.scrollTop = 0;
  body.querySelectorAll('[data-qz]').forEach(b=> b.onclick = ()=>{ const y = body.scrollTop; sd.quiz[sd.id+'|'+b.dataset.qz] = +b.dataset.a; sd.keepScroll = true; sdRenderWalk(); sd.keepScroll = false; body.scrollTop = y; });
  body.querySelectorAll('[data-qz-reset]').forEach(b=> b.onclick = ()=>{ Object.keys(sd.quiz).forEach(k=>{ if(k.startsWith(sd.id+'|')) delete sd.quiz[k]; }); sdRenderWalk(); });
  body.querySelectorAll('[data-rel]').forEach(b=> b.onclick = ()=> sdOpen(b.dataset.rel));
  body.querySelectorAll('[data-deeper]').forEach(b=> b.onclick = ()=>{ const d = sdDeeper(b.dataset.deeper); if(d) d.go(); });
  body.querySelectorAll('[data-deep]').forEach(b=> b.onclick = ()=>{ const y = body.scrollTop; sd.deepPick[sd.id+'|'+b.dataset.deep] = +b.dataset.o; sd.keepScroll = true; sdRenderWalk(); sd.keepScroll = false; body.scrollTop = y; });
  if(!sdIsC()) sdJourneyBind(body);
  body.querySelectorAll('[data-watch]').forEach(b=> b.onclick = ()=>{ if(sd.mode!=='watch'){ sd.mode = 'watch'; sdStop(); sdRenderProb(); } sdScenario(+b.dataset.watch, true); const c = $('#sd-canvas'); if(c && innerWidth<=980) c.scrollIntoView({behavior:RM?'auto':'smooth', block:'center'}); });
}

/* Restart also clears this scenario's guesses, so the questions come back. */
export function sdRestart(){ sdPause(); Object.keys(sd.answers).forEach(k=>{ if(k.startsWith(sd.id+'|'+sd.sim+'|')) delete sd.answers[k]; }); sd.pending = 0; sdGo(0, false); }
/* keyboard: arrows step, R restarts */
export function sdKeys(e){
  if(sd.view!=='prob' || e.altKey||e.ctrlKey||e.metaKey) return;
  if(sd.mode==='op' || (sd.mode==='play' && (sdProb().play || sdProb().lab))) return;
  if(e.target.closest && e.target.closest('input, textarea, summary')) return;
  if(ar.on){ if(e.key==='ArrowRight'){ e.preventDefault(); $('#ar-fw').click(); } else if(e.key==='ArrowLeft'){ e.preventDefault(); $('#ar-bk').click(); } else if(e.key==='r'||e.key==='R') $('#ar-restart').click(); return; }
  if(e.key==='ArrowRight'){ e.preventDefault(); sdPause(); sdGo(sd.k+1, true); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); $('#sd-bk').click(); }
  else if(e.key==='r'||e.key==='R'){ sdRestart(); }
}
/* test hook: open a concept or a problem, jump to a step, switch the list */
window.LR_SD = { open: sdOpen, go: k=>{ sdPause(); sdGo(k, false); }, list: cat=>{ sd.cat = cat; sd.view = 'list'; renderDesign(); }, state: ()=>({cat:sd.cat, id:sd.id, sim:sd.sim, k:sd.k, sec:sd.sec, mode:sd.mode}), sec: k=>{ sd.sec = k; sdRenderWalk(); }, problems: ()=> Object.keys(SD_PROBLEMS), concepts: ()=> Object.keys(SD_CONCEPTS), prob: ()=> sdProb(), port: ()=>{ const p = sdPort(); return {top:p.top, h:p.h}; }, scen: j=> sdScenario(j, false), mode: m=>{ sd.mode = m; renderDesign(); } };
