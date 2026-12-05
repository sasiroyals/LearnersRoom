/* 12-design.js: System Design mode. Two lists: Concepts (the basics, taught as step-by-step chapters next to a lesson)
   and Interview problems (a live step-through simulation of requests moving through the architecture, next to an
   interview walkthrough). Both are data: content/design/*.toml become SD_CATALOG and SD_PROBLEMS, and
   content/design/concepts/*.toml become SD_STAGES, SD_CONCEPT_CATALOG and SD_CONCEPTS (injected by build.py). */
const sd = { seen:{}, quiz:{}, cat: store.get('lr.sd.cat')==='problems' ? 'problems' : 'concepts', view:'list', id:null, sim:0, k:0, sec:0, play:null, anim:null, sel:null, pending:0, answers:{}, deepPick:{}, keepScroll:false, full:false, mode:'watch', run:'live' };
const SD_GRADE = {Weak:0, Good:1, Strong:2};
const SD_PSECTIONS = [['req','Requirements'],['api','Entities and API'],['hld','Design'],['deep','Deep dives'],['say','Interview plan']];
const SD_CSECTIONS = [['idea','The idea'],['how','How it works'],['choose','Choices'],['use','In interviews'],['check','Check yourself']];
const sdIsC = ()=> sd.cat==='concepts';
const sdSections = ()=> sdIsC() ? SD_CSECTIONS : SD_PSECTIONS;
const sdCatalog = ()=> sdIsC() ? SD_CONCEPT_CATALOG : SD_CATALOG;
const sdStore = ()=> sdIsC() ? SD_CONCEPTS : SD_PROBLEMS;
const SD_KIND = {dns:'DNS server', client:'client', lb:'load balancer', gateway:'API gateway', service:'service', cache:'cache', db:'database', queue:'queue', store:'object storage', cdn:'CDN', worker:'worker', search:'search index', ext:'external', stream:'stream'};
const SD_W = 1000, SD_H = 536, NW = 160, NH = 70, SD_DEPTH = 9;
/* Every part is drawn as a small 3D object of its own kind (a cylinder for a database, a rack for a service,
   a phone for a client...) on a 64 by 64 frame, with its name beside it. Faces are shaded from the kind colour --k:
   .t lit top, .f front, .s shaded side, .w white, so the same drawing works in day and dark mode. */
const sdGear = (cx, cy, r1, r2, n)=>{ let d = ''; for(let i=0;i<n*4;i++){ const a = (i/(n*4))*Math.PI*2 - Math.PI/2, r = (i%4<2) ? r2 : r1; d += (i?'L':'M') + (cx+r*Math.cos(a)).toFixed(1) + ' ' + (cy+r*Math.sin(a)).toFixed(1); } return d+'Z'; };
const SD_ART = {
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
function sdWrap(t, max=12){
  if(t.length<=max) return [t];
  const w = t.split(' '); let best = null;
  for(let i=1;i<w.length;i++){ const a = w.slice(0,i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length); if(!best || m<best[2]) best = [a,b,m]; }
  return best ? [best[0], best[1]] : [t];
}
const SD_ART_S = 66;   /* drawn size of the object, in canvas units (the old 3D art; the lesson canvases now use the rig glyphs) */
/* Lesson canvases use the same flat parts as the home page's live system (17-rig.js): one rig glyph per kind,
   its name underneath. */
const SD_RIG = {client:'client', dns:'dns', lb:'lb', gateway:'gateway', service:'app', worker:'worker', cache:'cache', db:'sql', queue:'queue', stream:'kafka', store:'blob', cdn:'cdn', search:'search', ext:'ext'};
const SD_RIG_EXTRA = {
  search:{tint:'#6D4FC2', g:`<rect class="b" x="-27" y="-22" width="50" height="44" rx="5"/><path class="l" d="M-21 -12h14M-21 -4h10M-21 4h12M-21 12h8"/><circle class="k" cx="8" cy="-3" r="12"/><circle class="sc" cx="8" cy="-3" r="7"/><path class="k" d="M15 6l4-3 10 10-4 3z"/>`},
  ext:{tint:'#5B6B82', g:`<path class="b" d="M-22 16H20a11 11 0 0 0 3-21.5A15 15 0 0 0-5-12a11 11 0 0 0-17 8A10 10 0 0 0-22 16z"/><path class="k2" d="M-14 10H14a6 6 0 0 0 1-11.5A9 9 0 0 0-3-5a7 7 0 0 0-11 5A5 5 0 0 0-14 10z"/><path class="l w" d="M-6 8l10-10M-1-2h5v5"/>`},
};
function sdRigTint(kind){ const r = SD_RIG[kind] || 'app'; return SD_RIG_EXTRA[r] ? SD_RIG_EXTRA[r].tint : RIG_KINDS[r].tint; }
function sdGlyph(kind){ const r = SD_RIG[kind] || 'app';
  if(SD_RIG_EXTRA[r]) return SD_RIG_EXTRA[r].g;
  if(r==='queue') return RIG_GLYPH.queue.replace('<g class="slots"></g>', '<g class="slots">' + Array.from({length:7}, (_, i)=>`<rect class="${i<4?'k':'sc'}" x="${-24+i*6.4}" y="-8" width="5" height="16" rx="1.2"/>`).join('') + '</g>');
  return RIG_GLYPH[r]; }
/* a small picture of a kind of part, for lists */
function sdIcon(kind){ return `<svg class="sd-art" viewBox="-34 -30 68 60" aria-hidden="true"><g class="rig-n" style="--k:${sdRigTint(kind)}">${sdGlyph(kind)}</g></svg>`; }
/* What sits at a node's spot: the part and its name. */
function sdFace(n){
  return sdShape(n)
    + `<g class="rig-n sd-rg" transform="translate(${n.x},${n.y})" style="--k:${sdRigTint(n.kind)}"><g class="rig-g">${sdGlyph(n.kind)}</g></g>`
    + `<text class="sd-lbl" x="${n.x}" y="${n.y+47}" text-anchor="middle"><tspan x="${n.x}">${esc(n.label)}</tspan><title>${esc(SD_KIND[n.kind]||n.kind)}</title></text>`;
}
/* Squeeze any line that is still wider than the space beside the object. */
function sdFit(root){
  if(!root) return;
  const room = 176;
  root.querySelectorAll('.sd-node .sd-lbl tspan').forEach(el=>{
    try{ if(el.getComputedTextLength() > room){ el.setAttribute('textLength', room); el.setAttribute('lengthAdjust','spacingAndGlyphs'); } }catch(e){}
  });
}
/* glossary terms become word-boundary patterns, longest first so `API gateway` wins over `API` */
const sdRx = (ms, fl)=> ms.length ? new RegExp('(^|[^A-Za-z0-9])(' + ms.map(m=>m.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|') + ')(?![A-Za-z0-9])', fl) : null;
/* glossary spellings: ALL-CAPS ones (GET, TTL, CDN) must match exactly, so the verb `get` is not mistaken for GET */
SD_GLOSSARY.forEach(g=>{ const ms = g.match||[g.term], up = ms.filter(m=>m===m.toUpperCase() && /[A-Z]/.test(m)), lo = ms.filter(m=>!up.includes(m));
  const a = sdRx(up, ''), b = sdRx(lo, 'i'); g.re = { test: t => !!((a && a.test(t)) || (b && b.test(t))) }; });
let sdResizeT = 0;
window.addEventListener('resize', ()=>{ clearTimeout(sdResizeT); sdResizeT = setTimeout(()=>{ if(mode!=='design' || sd.view!=='prob') return; if(ar.on && $('#ar-canvas')) return arDraw(ar.k ? arSeq(sdProb())[ar.k-1] : null, false); if(!sd.pending) sdGo(sd.k, false); }, 150); });

/* `code` and **bold** inside content strings */
function sdFmt(s){ return esc(s||'').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>'); }
function sdProb(){ return sdStore()[sd.id]; }
function sdStop(){ if(typeof opStop==='function') opStop(); if(typeof plStop==='function') plStop(); if(typeof labStop==='function') labStop(); if(sd.play){ clearInterval(sd.play); sd.play = null; } if(sd.anim){ cancelAnimationFrame(sd.anim); sd.anim = null; } if(typeof arStop==='function') arStop(); }

function renderDesign(){
  sdStop();
  const root = $('#sd');
  if(sd.view==='prob' && sdStore()[sd.id]) return sdRenderProb();
  sd.view = 'list';
  root.className = 'sd view-list';
  const nC = SD_CONCEPT_CATALOG.filter(c=>SD_CONCEPTS[c.id]).length, nP = SD_CATALOG.filter(c=>SD_PROBLEMS[c.id]).length;
  const tabs = `<div class="seg-tabs sd-cats" role="tablist" aria-label="System design">`
    + `<button role="tab" data-cat="concepts" aria-selected="${sdIsC()}">Concepts <span class="sd-cat-n">${nC}</span></button>`
    + `<button role="tab" data-cat="problems" aria-selected="${!sdIsC()}">Interview problems <span class="sd-cat-n">${nP}</span></button></div>`;
  root.innerHTML = `<div class="pset-in"><div class="pset-top"><div><h1>System design</h1>
    <p class="pset-sub">${sdIsC()
      ? 'Start with the basics. Each concept is a short lesson in chapters: watch requests move through the parts one step at a time, guess what happens next, then check yourself.'
      : 'Interview problems, each with a live simulation of requests moving through the system, and a walkthrough of how to answer: requirements, entities and API, the high-level design, deep dives, and what to say at each step.'}</p></div>
    ${tabs}</div><div class="pset-ways"><button type="button" class="pset-algo" id="sd-build"><span><b>Architecture playground</b><span>Build your own system, send it traffic, run a flash sale</span></span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button><button type="button" class="pset-algo" id="sd-drills"><span><b>Architecture challenge</b><span>Choose designs, estimate capacity, find the bottleneck</span></span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>` + (sdIsC() ? sdConceptList() : sdProblemList()) + `</div>`;
  root.querySelectorAll('[data-cat]').forEach(b=> b.onclick = ()=>{ sd.cat = b.dataset.cat; store.set('lr.sd.cat', sd.cat); renderDesign(); });
  root.querySelectorAll('[data-sd]:not([disabled])').forEach(b=> b.onclick = ()=> sdOpen(b.dataset.sd));
  $('#sd-build').onclick = ()=> setMode('build');
  $('#sd-drills').onclick = ()=> drStart('arch');
}
function sdProblemList(){
  const built = SD_CATALOG.filter(c=>SD_PROBLEMS[c.id]).length;
  return `<div class="sd-how"><b>How to use it.</b> Open a problem and press <b>Next</b> to send a request through the design one hop at a time. Click any part to read what it does. Then read the walkthrough tabs in order: they follow the same order you should use in a real interview.${SD_CONCEPT_CATALOG.some(c=>SD_CONCEPTS[c.id]) ? ' New to system design? <button type="button" class="link-btn inline" data-cat="concepts">Start with the concepts</button>.' : ''}</div>
    <p class="sd-ready">${built} of ${SD_CATALOG.length} problems ready</p>`
    + ['Easy','Medium','Hard'].map(lv=>{
      const cs = SD_CATALOG.filter(c=>c.level===lv); if(!cs.length) return '';
      return `<h2 class="pset-level">${lv}</h2><div class="pset-topic"><ul class="pset-rows">` + cs.map(c=>{
        const ready = !!SD_PROBLEMS[c.id], num = SD_CATALOG.indexOf(c)+1;
        return `<li><button class="pset-row sd-row" data-sd="${c.id}" ${ready?'':'disabled'}><span class="sd-i" aria-hidden="true">${num}</span><span class="pt">${esc(c.title)}</span><span class="ps">${esc(c.focus)}</span><span class="lvl ${ready?'':'soon'}">${ready?'Open':'Soon'}</span></button></li>`;
      }).join('') + `</ul></div>`;
    }).join('') + `<p class="sd-tm">Problems are named for what they do, not after any company's product. Where a company or product is mentioned in a lesson, its name and trademarks belong to its owner; Learners Room is an independent educational platform and is not affiliated with, sponsored by or endorsed by these companies.</p>`;
}
/* Concepts are a path: stages in order, each a numbered list. A small drawing of the part each concept is about sits at the start of its row. */
function sdConceptList(){
  const built = SD_CONCEPT_CATALOG.filter(c=>SD_CONCEPTS[c.id]).length, first = SD_CONCEPT_CATALOG.find(c=>SD_CONCEPTS[c.id]);
  return `<div class="sd-how"><b>How to use it.</b> Go in order: each concept uses the ones before it. Inside a concept, press <b>Next</b> to move one step, answer the guesses, and read the lesson beside it. Every interview problem is built from these parts.${first ? ` <button type="button" class="link-btn inline" data-sd="${first.id}">Start with ${esc(first.title.toLowerCase())}</button>.` : ''}</div>
    <p class="sd-ready">${built} of ${SD_CONCEPT_CATALOG.length} concepts ready</p>`
    + SD_STAGES.map((st,si)=>{
      const cs = SD_CONCEPT_CATALOG.filter(c=>c.stage===st.id); if(!cs.length) return '';
      return `<div class="sd-stage-h"><span class="sd-stage-n">${si+1}</span><div><h2>${esc(st.title)}</h2><p>${esc(st.blurb)}</p></div></div><div class="pset-topic"><ul class="pset-rows">` + cs.map(c=>{
        const C = SD_CONCEPTS[c.id], num = SD_CONCEPT_CATALOG.indexOf(c)+1, kind = C && C.icon || (C && C.node && C.node[1] ? C.node[1].kind : 'service');
        return `<li><button class="pset-row sd-row sd-crow" data-sd="${c.id}" ${C?'':'disabled'}><span class="sd-i" aria-hidden="true">${num}</span><span class="sd-cico k-${esc(kind)}" aria-hidden="true">${C ? sdIcon(kind) : ''}</span><span class="pt">${esc(c.title)}</span><span class="ps">${esc(c.focus)}</span><span class="lvl ${C?'':'soon'}">${C ? `${C.sim.length} chapters` : 'Soon'}</span></button></li>`;
      }).join('') + `</ul></div>`;
    }).join('');
}

function sdOpen(id, sim=0, cat){
  sd.cat = cat || (SD_PROBLEMS[id] ? 'problems' : SD_CONCEPTS[id] ? 'concepts' : sd.cat); store.set('lr.sd.cat', sd.cat);
  sd.view = 'prob'; sd.id = id; sd.sim = sim; arReset(); sdTopics(false);
  if(typeof OPS!=='undefined' && OPS[id]) sd.mode = 'op'; else if(sd.mode==='op') sd.mode = 'watch'; sd.k = 0; sd.sec = 0; sd.sel = null; sd.pending = 0; sd.answers = {};
  store.set('lr.sd.last', id); lrMark('sd', id);
  renderDesign();
  const s = $('#sd'); if(s) s.scrollTop = 0;
}

function sdRenderProb(){
  const P = sdProb(), root = $('#sd'), hasOp = typeof OPS!=='undefined' && !!OPS[sd.id];
  if(sd.mode==='op' && !hasOp) sd.mode = 'watch';
  root.className = 'sd view-prob' + (sd.mode==='op' ? ' sd-opmode' : '');
  const isC = sdIsC(), ready = sdCatalog().filter(c=>sdStore()[c.id]);
  const ri = ready.findIndex(c=>c.id===sd.id), num = sdCatalog().findIndex(c=>c.id===sd.id)+1;
  const stage = isC ? SD_STAGES.find(s=>s.id===P.stage) : null;
  const chips = isC
    ? `<ol class="sd-chapters" role="tablist" aria-label="Chapters">${P.sim.map((s,j)=>`<li><button role="tab" class="${sd.seen[sd.id+'|'+j]?'done':''}" data-scen="${j}" aria-pressed="${j===sd.sim}" aria-selected="${j===sd.sim}"><span class="sd-ch-n">${j+1}</span><span class="sd-ch-t">${esc(s.title)}</span></button></li>`).join('')}</ol>`
    : `<div class="sd-scen" role="tablist" aria-label="Scenario">${P.sim.map((s,j)=>`<button role="tab" class="chip" data-scen="${j}" aria-pressed="${j===sd.sim && !ar.on}" aria-selected="${j===sd.sim && !ar.on}">${esc(s.title)}</button>`).join('')}<button role="tab" class="chip sd-arch-chip" id="sd-arch-chip" aria-pressed="${ar.on}" aria-selected="${ar.on}" title="The final step: the whole design and how every request flows through it"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="8.5" y="14" width="7" height="7" rx="1.5"/><path d="M6.5 10v2h11v-2M12 12v2"/></svg>Overall architecture &amp; flow</button></div>`;
  const crumb = isC ? `Concept ${num} of ${SD_CONCEPT_CATALOG.length} · ${esc(stage ? stage.title : '')}` : `Interview problem ${num} of ${SD_CATALOG.length}`;
  const facts = isC ? `<span>${P.sim.length} chapters</span>` : `<span class="sd-lv sd-lv-${esc((P.level||'').toLowerCase())}">${esc(P.level)}</span><span>${esc(P.focus)}</span>`;
  root.innerHTML = `
  <div class="lr-subbar sd-sub">
    <button type="button" class="lr-back" id="sd-back"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg><span class="sd-wide">All ${isC?'concepts':'problems'}</span></button>
    <button type="button" class="sd-topics-b" id="sd-topics" aria-expanded="false" aria-controls="sd-drawer" title="Switch topic (T)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>Topics</button>
    <span class="lr-crumb">${crumb}</span>
    <span class="spacer"></span>
    <div class="ws-tools sd-tools">
      <button type="button" class="ghost ws-btn" id="sd-panel-t" aria-pressed="${sdUI.panel}" aria-controls="sd-walkpanel" title="Show or hide the ${isC?'lesson':'walkthrough'} beside the simulation (W)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16"/></svg><span>${isC?'Lesson':'Walkthrough'}</span></button>
      <button type="button" class="ghost ws-btn" id="sd-focus-t" aria-pressed="${sdUI.focus}" title="Focus: hide everything but this topic (F)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>${sdUI.focus?'Exit focus':'Focus'}</span></button>
    </div>
  </div>
  ${sdDrawerHtml(ri, ready, isC)}
  <section class="sd-sim" aria-label="Simulation">
    <div class="sd-head"><h1 class="desc-title">${esc(P.title)}</h1><p class="sd-meta">${facts}</p><p class="sd-sum">${sdFmt(P.summary)}</p></div>
    ${P.play || P.lab || hasOp ? `<div class="sd-mode" role="tablist" aria-label="Mode">${hasOp ? `<button role="tab" data-mode="op" aria-selected="${sd.mode==='op'}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>Operate it</button>` : ''}<button role="tab" data-mode="watch" aria-selected="${sd.mode==='watch'}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z"/></svg>Watch it step by step</button><button role="tab" data-mode="play" aria-selected="${sd.mode==='play'}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>Run it yourself</button></div>` : ''}
    ${P.play && P.lab ? `<div class="seg-tabs sd-run" role="tablist" aria-label="Run it yourself" ${sd.mode==='play' ? '' : 'hidden'}><button role="tab" data-run="live" aria-selected="${sd.run!=='lab'}"><span class="sd-live-dot" aria-hidden="true"></span>Live traffic</button><button role="tab" data-run="lab" aria-selected="${sd.run==='lab'}">Experiment</button></div>` : ''}
    <div id="sd-playground" class="sd-playground" ${(sd.mode==='play' && (P.play || P.lab)) || sd.mode==='op' ? '' : 'hidden'}></div>
    <div class="sd-watch-wrap" ${(sd.mode==='play' && (P.play || P.lab)) || sd.mode==='op' ? 'hidden' : ''}>
    ${chips}
    <div id="sd-watchbody" class="sd-watchbody">
    <div class="lr-stagecard sd-stagecard">
      <div class="sd-canvas" id="sd-canvas"></div>
      <div class="lr-ctl sd-ctl">
        <div class="lr-prog"><span class="sd-prog-t" id="sd-prog-t"></span><span class="sd-prog" aria-hidden="true"><i id="sd-prog-i"></i></span></div>
        <button type="button" class="btn lr-icon" id="sd-restart" title="Back to the start (R)" aria-label="Restart"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>
        <button type="button" class="btn" id="sd-bk" title="Previous step (Left arrow)">Previous<span class="sd-wide"> step</span></button>
        <button type="button" class="btn" id="sd-play" title="Play every step">Play</button>
        <button type="button" class="btn primary" id="sd-fw" title="Next step (Right arrow)">Next</button>
      </div>
    </div>
    <div class="sd-cap" id="sd-cap" aria-live="polite"></div>
    <ol class="sd-steps" id="sd-steps"></ol>
    </div>
    ${isC ? '' : '<div id="sd-arch" class="sd-arch" hidden></div>'}
    </div>
  </section>
  <section class="panel sd-walk${isC?' sd-learn':''}" id="sd-walkpanel" aria-label="${isC?'Lesson':'Interview walkthrough'}">
    <div class="desc-tabs" role="tablist" aria-label="${isC?'Lesson':'Walkthrough'}">${sdSections().map(([k,t],j)=>`<button role="tab" data-sec="${j}" aria-selected="${j===sd.sec}">${esc(t)}</button>`).join('')}</div>
    <div class="desc-body sd-body" id="sd-body"></div>
  </section>`;
  $('#sd-back').onclick = ()=>{ sd.view = 'list'; renderDesign(); };
  $('#sd-prev').onclick = ()=> ri>0 && sdOpen(ready[ri-1].id);
  $('#sd-next').onclick = ()=> ri<ready.length-1 && sdOpen(ready[ri+1].id);
  sdWireFocus();
  root.querySelectorAll('[data-scen]').forEach(b=> b.onclick = ()=> sdScenario(+b.dataset.scen, true));  /* picking a scenario starts it: no second click */
  if($('#sd-arch-chip')) $('#sd-arch-chip').onclick = arOpen;
  root.querySelectorAll('[data-sec]').forEach(b=> b.onclick = ()=>{ sd.sec = +b.dataset.sec; sdRenderWalk(); });
  $('#sd-fw').onclick = ()=>{ sdPause(); sdGo(sd.k+1, true); };
  $('#sd-bk').onclick = ()=>{ sdPause(); if(sd.pending){ sd.pending = 0; return sdGo(sd.k, false); } sdGo(sd.k-1, false); };
  $('#sd-restart').onclick = sdRestart;
  $('#sd-play').onclick = ()=> sd.play ? sdPause() : sdPlay();
  root.querySelectorAll('[data-mode]').forEach(b=> b.onclick = ()=>{ sd.mode = b.dataset.mode; sdStop(); sdRenderProb(); });
  sdGo(sd.k, false);
  if(sd.mode==='op') opStart(sd.id);
  else if(sd.mode==='play'){ if(P.lab && (!P.play || sd.run==='lab')) labStart(P.lab); else if(P.play) plStart(); }
  root.querySelectorAll('[data-run]').forEach(b=> b.onclick = ()=>{ sd.run = b.dataset.run; sdStop(); sdRenderProb(); });
  sdRenderWalk();
  if(ar.on) arShow();
}

function sdScenario(j, play){
  sdStop(); sd.sim = j; sd.k = 0; sd.pending = 0;
  if(ar.on){ ar.on = false; arShow(); }
  document.querySelectorAll('#sd [data-scen]').forEach(b=>{ const on = +b.dataset.scen===j; b.setAttribute('aria-pressed', on); b.setAttribute('aria-selected', on); });
  sdGo(0, false); sdSyncPlay();
  if(play) sdPlay();
}
function sdPlay(){
  const S = sdProb().sim[sd.sim];
  if(sd.k >= S.step.length) sdGo(0, false);
  sdGo(sd.k+1, true);
  sd.play = setInterval(()=>{ if(sd.k >= S.step.length || sd.pending) return sdPause(); sdGo(sd.k+1, true); }, RM ? 3200 : 3600);
  sdSyncPlay();
}
function sdPause(){ if(sd.play){ clearInterval(sd.play); sd.play = null; } sdSyncPlay(); }
function sdSyncPlay(){ const b = $('#sd-play'); if(b) b.textContent = sd.play ? 'Pause' : 'Play'; }

/* The state of the diagram after k steps: which boxes exist, which edges have carried traffic, what each box holds. */
function sdState(S, k){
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
const sdKey = (a,b)=> a<b ? a+'|'+b : b+'|'+a;

/* Rough time for one step, from the kinds of box at each end. A step can set its own `ms` and `took`, or `wait` for time spent waiting. */
function sdTime(st){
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
function sdMsFmt(ms){ return ms >= 1000 ? (Math.round(ms/100)/10)+' s' : ms+' ms'; }
function sdTotal(S, k){ let t = 0; for(let i=0;i<k;i++){ const x = sdTime(S.step[i]); if(!x.wait) t += x.ms; } return t; }
function sdToolsFor(id){ const n = sdProb().node.find(n=>n.id===id); return n && n.tools ? n.tools : ''; }

const sdAkey = (k)=> sd.id+'|'+sd.sim+'|'+k;
function sdGo(k, animate){
  const P = sdProb(), S = P.sim[sd.sim], n = S.step.length;
  k = Math.max(0, Math.min(n, k));
  if(sd.anim){ cancelAnimationFrame(sd.anim); sd.anim = null; }
  /* a question before this step: ask it first, and only move on once it is answered */
  const nx = S.step[k-1];
  if(k === sd.k+1 && nx && nx.ask && !(sdAkey(k) in sd.answers)){ sd.pending = k; sdPause(); return sdAsk(S, nx); }
  sd.pending = 0; sd.k = k;
  const st = sd.k ? S.step[sd.k-1] : null;
  sdDraw(S, st, animate && !RM);
  const cap = $('#sd-cap');
  if(st){
    const words = sdWords(S, sd.k);
    cap.innerHTML = `<div class="sd-count">Step <b>${sd.k}</b> of ${n}${st.to && st.from!==st.to ? ` · <span class="sd-hop">${esc(sdLabel(st.from))} → ${esc(sdLabel(st.to))}</span>` : ` · <span class="sd-hop">${esc(sdLabel(st.from))}</span>`}</div>`
      + (st.ask && sdAkey(sd.k) in sd.answers ? sdAskResult(st, sd.answers[sdAkey(sd.k)]) : '')
      + (st.talk ? `<p class="sd-talk"><b>${esc(sdLabel(st.who||st.from))}:</b> ${sdFmt(st.talk)}</p>` : '')
      + `<p>${sdFmt(st.say)}</p>${st.code?`<pre class="sd-code">${esc(st.code)}</pre>`:''}`
      + sdFacts(S, st)
      + (words.length ? `<dl class="sd-words"><span class="sd-words-h">Words to know</span>${words.map(([t,d])=>`<div><dt>${esc(t)}</dt><dd>${sdFmt(d)}</dd></div>`).join('')}</dl>` : '');
  } else {
    cap.innerHTML = `<div class="sd-count">${esc(S.title)} · ${n} steps${sdAsks(S) ? ` · ${sdAsks(S)} guesses along the way` : ''}</div><p>${sdFmt(S.intro || 'Press Start to send the first request.')}</p>`
      + (P.analogy && sd.sim===0 ? `<div class="sd-analogy"><b>In everyday terms</b><p>${sdFmt(P.analogy)}</p></div>` : '');
  }
  if(sd.k===n && n){
    const asks = S.step.map((s,i)=>s.ask ? sd.answers[sdAkey(i+1)] : undefined).filter(v=>v!==undefined);
    const right = S.step.filter((s,i)=>s.ask && sd.answers[sdAkey(i+1)]===s.ask.answer).length;
    sd.seen[sd.id+'|'+sd.sim] = 1; const chip = document.querySelector(`#sd .sd-chapters [data-scen="${sd.sim}"]`); if(chip) chip.classList.add('done');
    cap.innerHTML += (sdIsC() ? `<p class="sd-whole-note">The diagram now shows <b>every part of this concept</b>: the lit links are the path you just followed, the faint ones are used by the other chapters.</p>` : `<p class="sd-whole-note">The diagram now shows the <b>whole architecture</b>: the lit links are the path you just followed, the faint ones are used by the other scenarios.</p>`) + `<div class="sd-done"><p>${sdFmt(S.outro || 'That is the whole path. Try another scenario above, or open the walkthrough on the right.')}</p>${asks.length ? `<p class="sd-score">You guessed <b>${right} of ${asks.length}</b> right${right===asks.length ? '. Nicely done.' : '. Press Restart to try the questions again.'}</p>` : ''}</div>` + sdNextUp() + sdBudget(S);
    const nc = $('#sd-nextc'); if(nc) nc.onclick = ()=> sdOpen(nc.dataset.go);
    chCtaBind(cap);
    const nx = $('#sd-nextup'); if(nx) nx.onclick = ()=>{ const t = nx.dataset; if(t.arch) arOpen(); else if(t.ch) sdScenario(+t.ch); else if(t.go) sdOpen(t.go); else { sd.sec = 0; sdRenderWalk(); if(innerWidth<=980) $('.sd-walk').scrollIntoView({behavior:RM?'auto':'smooth'}); } };
  }
  sdButtons(n); sdProgress(n);
  $('#sd-steps').innerHTML = S.step.map((s,i)=>`<li class="${i<sd.k-1?'done':i===sd.k-1?'on':''}"><button type="button" data-k="${i+1}"><span class="sd-n">${i+1}</span><span>${sdFmt(s.msg || sdLabel(s.from))}</span>${s.ask?'<span class="sd-q" title="A question to guess">?</span>':''}</button></li>`).join('');
  $('#sd-steps').querySelectorAll('[data-k]').forEach(b=> b.onclick = ()=>{ sdPause(); sdGo(+b.dataset.k, +b.dataset.k===sd.k+1); });
  sdReveal();
}
/* Concepts read like a short course: after a chapter, offer the next chapter, then the next concept. */
function sdNextUp(){
  const P = sdProb();
  /* interview problems: on to the next scenario, and after the last one, the final step */
  if(!sdIsC()) return sd.sim < P.sim.length-1 ? `<button type="button" class="btn sd-nextup" id="sd-nextup" data-ch="${sd.sim+1}">Next scenario: ${esc(P.sim[sd.sim+1].title)} →</button>`
    : `<button type="button" class="btn primary sd-nextup" id="sd-nextup" data-arch="1">Final step: Overall architecture &amp; flow →</button>`;
  if(sd.sim < P.sim.length-1) return `<button type="button" class="btn primary sd-nextup" id="sd-nextup" data-ch="${sd.sim+1}">Next chapter: ${esc(P.sim[sd.sim+1].title)} →</button>`;
  const ready = SD_CONCEPT_CATALOG.filter(c=>SD_CONCEPTS[c.id]), i = ready.findIndex(c=>c.id===sd.id), nx = ready[i+1];
  return `<div class="sd-nextrow"><button type="button" class="btn sd-nextup" id="sd-nextup" data-lesson="1">Read the lesson</button>${nx ? `<button type="button" class="btn primary" id="sd-nextc" data-go="${nx.id}">Next concept: ${esc(nx.title)} →</button>` : ''}</div>${chLessonCta('concept', sd.id)}`;
}
/* Two facts under every step: how long it takes, and which real products do this job. */
function sdFacts(S, st){
  const t = sdTime(st), tot = sdTotal(S, sd.k), box = st.to && st.from!==st.to ? st.to : st.from, tools = sdToolsFor(box);
  const time = t.wait ? `<div class="sd-fact"><span class="sd-fact-h">Time</span><span><b>waits ${esc(t.wait)}</b>, not counted in the total</span><span class="sd-tot">Total so far <b>${sdMsFmt(tot)}</b></span></div>`
    : `<div class="sd-fact"><span class="sd-fact-h">Time</span><span><b>about ${sdMsFmt(t.ms)}</b>${t.why?`: ${esc(t.why)}`:''}</span><span class="sd-tot">Total so far <b>${sdMsFmt(tot)}</b></span></div>`;
  const real = tools ? `<div class="sd-fact"><span class="sd-fact-h">Real tools</span><span><b>${esc(sdLabel(box))}</b>: ${esc(tools)}</span></div>` : '';
  return `<div class="sd-facts">${time}${real}</div>`;
}
/* At the end: every step's time in one list, and the total. */
function sdBudget(S){
  const rows = S.step.map((st,i)=>{ const t = sdTime(st); return `<tr><td>${i+1}</td><td>${esc(sdLabel(st.from))}${st.to && st.to!==st.from ? ' → '+esc(sdLabel(st.to)) : ''}</td><td>${t.wait ? 'waits '+esc(t.wait) : sdMsFmt(t.ms)}</td></tr>`; }).join('');
  return `<details class="sd-budget"><summary>Time budget: about <b>${sdMsFmt(sdTotal(S, S.step.length))}</b> in total. Show every step</summary><table><thead><tr><th>#</th><th>Step</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table><p class="sd-mini">Rough numbers for a quick estimate: about 40 ms for a trip over the internet, 1 ms between servers in one data centre, 1 ms for an in-memory cache, about 5 ms for an indexed database query. Waiting time is not counted.</p></details>`;
}
/* keep the diagram and the words about it on screen together */
function sdReveal(){
  const cap = $('#sd-cap'), cv = $('#sd-canvas'), pane = $('.sd-sim'); if(!cap || !cv || !pane || innerWidth<=980 || !sd.k) return;
  const pr = pane.getBoundingClientRect(), ctl = 0;
  const top = cv.getBoundingClientRect().top - pr.top, bottom = cap.getBoundingClientRect().bottom - pr.top;
  if(bottom > pane.clientHeight - ctl) pane.scrollTop += Math.min(top - 8, bottom - (pane.clientHeight - ctl) + 8);
}
/* the bar under the diagram: how far through this chapter you are */
function sdProgress(n){ const t = $('#sd-prog-t'), i = $('#sd-prog-i'); if(!t || !i) return; t.innerHTML = sd.k ? `Step <b>${sd.k}</b> of ${n}` : `${n} steps`; i.style.width = (n ? 100*sd.k/n : 0) + '%'; }
function sdButtons(n){
  $('#sd-bk').disabled = sd.k===0 && !sd.pending; $('#sd-restart').disabled = sd.k===0 && !sd.pending;
  $('#sd-fw').disabled = sd.k===n || !!sd.pending;
  $('#sd-fw').innerHTML = sd.k===0 ? 'Start' : 'Next<span class="sd-wide"> step</span>';
}
function sdAsks(S){ return S.step.filter(s=>s.ask).length; }
/* Guess first: the question replaces the caption, with the diagram frozen just before the step. */
function sdAsk(S, st){
  const A = st.ask, cap = $('#sd-cap');
  cap.innerHTML = `<div class="sd-ask"><div class="sd-ask-h">Guess before you look</div><p class="sd-ask-q">${sdFmt(A.q)}</p><div class="sd-ask-opts">${A.options.map((o,i)=>`<button type="button" class="sd-opt-btn" data-a="${i}">${sdFmt(o)}</button>`).join('')}</div></div>`;
  cap.querySelectorAll('[data-a]').forEach(b=> b.onclick = ()=>{ sd.answers[sdAkey(sd.pending)] = +b.dataset.a; const k = sd.pending; sd.pending = 0; sdGo(k, true); });
  sdButtons(S.step.length);
  const f = cap.querySelector('[data-a]'); if(f) f.focus({preventScroll:true});
  sdReveal();
}
function sdAskResult(st, pick){
  const A = st.ask, ok = pick===A.answer;
  return `<div class="sd-ask-res ${ok?'ok':'no'}"><b>${ok?'Right.':'Not quite.'}</b> ${ok?'':`You picked “${sdFmt(A.options[pick])}”. The answer is “${sdFmt(A.options[A.answer])}”. `}${sdFmt(A.why||'')}</div>`;
}
/* Glossary terms that appear in this step's text and were not already explained earlier in the scenario. */
function sdWords(S, k){
  if(typeof SD_GLOSSARY==='undefined') return [];
  const seen = new Set(), text = st => (st.say||'')+' '+(st.talk||'')+' '+(st.msg||'');
  const find = t => SD_GLOSSARY.filter(g=> g.re.test(t));
  for(let i=0;i<k-1;i++) find(text(S.step[i])).forEach(g=>seen.add(g.term));
  return find(text(S.step[k-1])).filter(g=>!seen.has(g.term)).slice(0,3).map(g=>[g.term, g.means]);
}
function sdLabel(id){ const n = sdProb().node.find(n=>n.id===id); return n ? n.label : id; }

/* Where the line between two box centres leaves box a. */
function sdClip(a, b){
  const dx = b.x-a.x, dy = b.y-a.y; if(!dx && !dy) return {x:a.x, y:a.y};
  const sx = dx ? (NW/2+4)/Math.abs(dx) : Infinity, sy = dy ? (NH/2+(dy>0?SD_DEPTH+4:4))/Math.abs(dy) : Infinity, s = Math.min(sx, sy);
  return {x:a.x+dx*s, y:a.y+dy*s};
}

/* The node's spot on the floor, under the object: invisible until the node is busy, selected or in trouble,
   then it lights up in the node's colour. */
function sdShape(n){ return `<ellipse class="sd-box" cx="${n.x}" cy="${n.y+6}" rx="50" ry="44"/>`; }

/* A soft shadow on the floor under the object, and a clear rectangle over the whole node that keeps it easy to click
   (it stays still while the object lifts or shakes). */
function sdBlock(n){ return `<rect class="sd-hit" x="${n.x-60}" y="${n.y-40}" width="120" height="96"/>`; }
/* The wire between two parts: the same curve as the home page's live system. at(t) is a point along it. */
function sdWire(A, B){
  const dx = B.x - A.x, dy = B.y - A.y; let P;
  if(Math.abs(dx) >= Math.abs(dy)*.6){ const s = Math.sign(dx)||1, x1 = A.x + s*42, x2 = B.x - s*42, mx = (x1+x2)/2; P = [[x1,A.y],[mx,A.y],[mx,B.y],[x2,B.y]]; }
  else { const s = Math.sign(dy)||1, y1 = A.y + (s>0 ? 60 : -34), y2 = B.y + (s>0 ? -34 : 60), my = (y1+y2)/2; P = [[A.x,y1],[A.x,my],[B.x,my],[B.x,y2]]; }
  const at = t=>{ const u = 1-t, a = u*u*u, b = 3*u*u*t, c = 3*u*t*t, d = t*t*t; return {x:a*P[0][0]+b*P[1][0]+c*P[2][0]+d*P[3][0], y:a*P[0][1]+b*P[1][1]+c*P[2][1]+d*P[3][1]}; };
  return {d:`M${P[0]}C${P[1]} ${P[2]} ${P[3]}`, at};
}
function sdDraw(S, st, animate){
  const P = sdProb(), {shown, used, data, end, down, cut, stats} = sdState(S, sd.k), ghost = !sd.full && !end,  /* every part is drawn faint from the start, so the canvas is never empty */ prev = sd.k ? sdState(S, sd.k-1).shown : shown;
  const changed = new Set(st ? Object.keys(st.data||{}) : []);
  const N = Object.fromEntries(P.node.map(n=>[n.id,n]));
  const activeEdge = st && st.to && st.from!==st.to ? sdKey(st.from, st.to) : null;
  const hot = new Set(st ? [st.from, st.to].filter(Boolean) : []);
  let fly = null;
  let h = `<svg class="sd-svg" viewBox="0 0 ${SD_W} ${SD_H}" role="img" aria-label="Architecture of ${esc(P.title)}"><defs><marker id="sd-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sd-ahd"/></marker><radialGradient id="sd-orb" cx="35%" cy="32%" r="70%"><stop offset="0" class="sd-o0"/><stop offset=".45" class="sd-o1"/><stop offset="1" class="sd-o2"/></radialGradient></defs>`;
  P.edge.forEach(([a,b])=>{
    const both = shown.has(a) && shown.has(b);
    if(!both && !ghost) return;
    const key = sdKey(a,b), isCut = cut.has(key);
    const idle = !both || !sd.full && !end && !isCut && !used.has(key) && key!==activeEdge;
    if(idle && !ghost) return;
    const w = sdWire(N[a], N[b]);
    const cls = idle || !both ? 'faint' : isCut ? 'cut' : key===activeEdge ? 'on' : used.has(key) ? 'used' : '';
    h += `<path class="sd-pipe ${cls}" d="${w.d}"/><path class="sd-edge ${cls}" d="${w.d}"/>`;
    if(isCut){ const m = w.at(.5); h += `<g class="sd-break" transform="translate(${m.x},${m.y})"><circle r="13"/><path d="M-5 -5L5 5M5 -5L-5 5"/></g>`; }
  });
  P.node.forEach(n=>{
    if(!shown.has(n.id) && !ghost) return;
    const isNew = !sd.full && st && !prev.has(n.id);
    const cls = [shown.has(n.id)?'':'faint', hot.has(n.id)?'hot':'', down.has(n.id)?'down':'', sd.sel===n.id?'sel':'', isNew && animate?'new':'', n.kind==='ext'?'ext':''].join(' ');
    h += `<g class="sd-node k-${n.kind} ${cls}" data-node="${n.id}" tabindex="0" role="button" aria-label="${esc(n.label)}, ${esc(SD_KIND[n.kind]||n.kind)}${down.has(n.id)?', down':''}">${sdBlock(n)}<g class="sd-top">${sdFace(n)}</g>${down.has(n.id)?`<g class="sd-downmark" transform="translate(${n.x-NW/2+SD_ART_S-4},${n.y-NH/2+2})"><circle r="11"/><path d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5"/></g>`:''}</g>`;
  });
  /* what each box is holding right now: a counter value, a row, a cache entry */
  P.node.forEach(n=>{
    if(!shown.has(n.id) || !data[n.id]) return;
    const lines = String(data[n.id]).split('\n').slice(0,3), w = Math.min(260, Math.max(...lines.map(l=>l.length))*7.6+16), hgt = lines.length*17+8;
    const y = n.y+56;
    h += `<g class="sd-data${changed.has(n.id)?' fresh':''}"><rect x="${n.x-w/2}" y="${y}" width="${w}" height="${hgt}" rx="6"/>${lines.map((l,i)=>`<text x="${n.x}" y="${y+17+i*17}">${esc(l)}</text>`).join('')}</g>`;
  });
  /* the message of the current step: a packet on the edge, or a note under a box that is working */
  if(st){
    const A = N[st.from], B = st.to ? N[st.to] : null;
    if(B && st.from!==st.to){
      const w = sdWire(A, B), p = w.at(0), m = w.at(.5), vert = Math.abs(B.x-A.x) < Math.abs(B.y-A.y)*.6;
      h += `<path class="sd-flow" d="${w.d}" marker-end="url(#sd-ah)"/>`;
      h += `<g class="sd-work" id="sd-chip" transform="translate(${animate?p.x:m.x},${animate?p.y:m.y})">${sdTag(st.msg, vert ? 0 : -1, vert)}</g>`;
      if(animate) h += `<circle class="sd-dot rig-pkt" id="sd-pkt" r="6" cx="${p.x}" cy="${p.y}"/>`;
      fly = w;
    } else if(st.msg){
      h += `<g class="sd-work${animate?' pop':''}" transform="translate(${A.x},${A.y-48})">${sdTag(st.msg, 0)}</g>`;
    }
  }
  h += `</svg>`;
  const c = $('#sd-canvas');
  c.innerHTML = `<div class="sd-stage">${h}<div class="sd-bubble" id="sd-bubble" hidden></div></div><div class="sd-note" id="sd-note"${sd.sel?'':' hidden'}></div><div class="sd-clock" aria-live="off">${st ? `<b>${sdMsFmt(sdTotal(S, sd.k))}</b> ${end ? 'in total' : 'so far'}` : 'Press Start'}</div>${end && !sd.full && !sdIsC() ? '<div class="sd-whole">The whole architecture</div>' : ''}${sdStatsHtml(stats, st)}<p class="sd-hint">Faint parts light up as the request reaches them. Click any part to see what it does. <button type="button" class="link-btn" id="sd-full">${sd.full ? 'Build it step by step' : 'Show the whole design'}</button></p>`;
  sdFit(c); sdWfMount(S);
  $('#sd-full').onclick = ()=>{ sd.full = !sd.full; sdDraw(S, st, false); };
  if(fly) sdFly(fly);
  sdBubble(st, N, animate);
  /* on narrow screens the diagram scrolls sideways: keep the action in view */
  if(st && c.scrollWidth > c.clientWidth + 4){ const a = N[st.from], z = st.to ? N[st.to] : a, mid = (a.x + z.x)/2 / SD_W * c.scrollWidth;
    c.scrollTo({left: Math.max(0, mid - c.clientWidth/2), behavior: animate ? 'smooth' : 'auto'}); }
  c.querySelectorAll('[data-node]').forEach(g=>{ const f = ()=>{ sd.sel = sd.sel===g.dataset.node ? null : g.dataset.node; sdDraw(S, st, false); };
    g.onclick = f; g.onkeydown = e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); f(); } }; });
  if(sd.sel){ const n = N[sd.sel]; if(n) $('#sd-note').innerHTML = `<div class="sd-note-h"><b>${esc(n.label)}</b><span>${esc(SD_KIND[n.kind]||n.kind)}</span><button type="button" class="link-btn" id="sd-note-x" aria-label="Close">Close</button></div><p>${sdFmt(n.note||'')}</p>${n.tools?`<p class="sd-note-tools"><b>Real tools:</b> ${esc(n.tools)}</p>`:''}`; const x = $('#sd-note-x'); if(x) x.onclick = ()=>{ sd.sel = null; sdDraw(S, st, false); }; }
}
/* Concepts carry their own live numbers (round trips, hit rate, load...): a step sets them with `stats`, and they stay until changed. */
function sdStatsHtml(stats, st){
  const keys = Object.keys(stats||{}); if(!keys.length) return '';
  const fresh = new Set(Object.keys((st && st.stats) || {}));
  return `<dl class="sd-stats">${keys.map(k=>`<div class="${fresh.has(k)?'fresh':''}"><dt>${esc(k)}</dt><dd>${esc(stats[k])}</dd></div>`).join('')}</dl>`;
}
/* Where the time went, like a browser's network timeline: one bar per step, as wide as the time it took, coloured by
   what kind of work it was. Steps still to come are drawn faint, so students see the whole shape before they start. */
const SD_WF = [['net','Network','over the internet'],['dc','Inside the data centre','between our servers'],['mem','Memory','cache reads and writes'],['disk','Database and storage','disk and indexes'],['dev','On the device','browser work']];
function sdWfKind(st){
  const N = Object.fromEntries(sdProb().node.map(n=>[n.id,n])), a = (N[st.from]||{}).kind, b = st.to ? (N[st.to]||{}).kind : a;
  if(st.cat) return st.cat;
  if(!st.to || st.from===st.to) return a==='client' ? 'dev' : 'dc';
  if(a==='client' || b==='client' || a==='ext' || b==='ext' || a==='dns' || b==='dns') return 'net';
  if(b==='cache' || a==='cache') return 'mem';
  if(['db','store','search'].includes(b) || ['db','store','search'].includes(a)) return 'disk';
  return 'dc';
}
/* The waterfall is its own card just before the step caption, so it works with any layout of the stage around it. */
function sdWfMount(S){
  let el = $('#sd-wf'); const cap = $('#sd-cap');
  if(!sdIsC()){ if(el) el.remove(); return; }
  if(!el && cap){ el = document.createElement('div'); el.id = 'sd-wf'; el.className = 'sd-wf-card'; cap.parentNode.insertBefore(el, cap); }
  if(el) el.innerHTML = sdWaterfall(S);
}
function sdWaterfall(S){
  const rows = S.step.map((st,i)=>({i, t:sdTime(st), k:sdWfKind(st), st})).filter(r=>!r.t.wait);
  const total = rows.reduce((a,r)=>a+r.t.ms,0); if(!total) return '';
  const sums = {}; rows.forEach(r=>{ if(r.i < sd.k) sums[r.k] = (sums[r.k]||0) + r.t.ms; });
  const done = sdTotal(S, sd.k);
  const bars = rows.map(r=>`<span class="wf-${r.k}${r.i<sd.k-1?' done':r.i===sd.k-1?' on':''}" style="flex:${Math.max(r.t.ms, total/120)} 0 0" title="${r.i+1}. ${esc(sdLabel(r.st.from))}${r.st.to && r.st.to!==r.st.from ? ' → '+esc(sdLabel(r.st.to)) : ''}: ${sdMsFmt(r.t.ms)}"></span>`).join('');
  const legend = SD_WF.filter(([k])=>rows.some(r=>r.k===k)).map(([k,t,d])=>`<span class="wf-key"><i class="wf-${k}"></i>${esc(t)} <b>${sdMsFmt(sums[k]||0)}</b></span>`).join('');
  return `<div class="sd-wf" aria-label="Where the time goes"><div class="sd-wf-h"><span>Where the time goes</span><span class="sd-wf-t"><b>${sdMsFmt(done)}</b> of about ${sdMsFmt(total)} for this chapter</span></div><div class="sd-wf-bar">${bars}</div><div class="sd-wf-keys">${legend}</div></div>`;
}
/* A text label in a rounded box, sized by its length (mono font). */
function sdTag(msg, dir, side){
  const t = String(msg||'').replace(/[`*]/g,''); if(!t) return '';
  const w = Math.min(380, t.length*8.4+20), y = dir>0 ? 14 : dir<0 ? -36 : -13, x = side ? 12 : -w/2;
  return `<rect x="${x}" y="${y}" width="${w}" height="26" rx="6"/><text x="${x+w/2}" y="${y+18}">${esc(t)}</text>`;
}
/* The box doing the work says what it is doing, in a speech bubble placed above or below it. */
function sdBubble(st, N, animate){
  const b = $('#sd-bubble'); if(!b || !st || !st.talk) return;
  const who = st.who || st.from, n = N[who], stage = b.parentElement, svg = stage.querySelector('svg'), g = stage.querySelector(`[data-node="${who}"]`);
  if(!n || !svg || !g) return;
  b.innerHTML = `<b>${esc(n.label)}</b>${sdFmt(st.talk)}`; b.hidden = false;
  const sr = stage.getBoundingClientRect(), r = g.getBoundingClientRect();
  const bw = Math.min(250, sr.width - 16); b.style.width = bw + 'px';
  const bh = b.offsetHeight, cx = r.left - sr.left + r.width/2;
  const clampX = x=> Math.max(8, Math.min(sr.width - bw - 8, x)), cy = r.top - sr.top + r.height/2;
  /* try above, below, right and left of the box; pick the spot that covers the least of the other boxes, labels and (above all) fresh data */
  const others = [...stage.querySelectorAll('.sd-node, .sd-data, .sd-work')].filter(e=>e!==g).map(e=>({r:e.getBoundingClientRect(), w:e.classList.contains('fresh')||e.classList.contains('sd-work') ? 6 : e.classList.contains('hot') ? 4 : 1}));
  const cover = (x,y)=> others.reduce((a,o)=>{ const ox = Math.max(0, Math.min(x+bw, o.r.right-sr.left) - Math.max(x, o.r.left-sr.left)), oy = Math.max(0, Math.min(y+bh, o.r.bottom-sr.top) - Math.max(y, o.r.top-sr.top)); return a + ox*oy*o.w; }, 0);
  const cands = [
    ['above', clampX(cx - bw/2), r.top - sr.top - bh - 10],
    ['below', clampX(cx - bw/2), r.bottom - sr.top + 10],
    ['right', r.right - sr.left + 12, cy - bh/2],
    ['left', r.left - sr.left - bw - 12, cy - bh/2],
  ].filter(([,x,y])=> x >= 0 && x + bw <= sr.width && y >= 0 && y + bh <= sr.height);
  const [side, left, top] = (cands.length ? cands : [['below', clampX(cx - bw/2), r.bottom - sr.top + 10]]).map(c=>[...c, cover(c[1],c[2])]).sort((a,c)=> a[3]-c[3])[0];
  b.style.left = left + 'px'; b.style.top = top + 'px';
  b.style.setProperty('--tail', Math.max(14, Math.min(bw-14, cx - left)) + 'px');
  b.style.setProperty('--tail-y', Math.max(14, Math.min(bh-14, cy - top)) + 'px');
  b.dataset.side = side;
  if(animate) b.classList.add('pop');
}
/* A dot travels the edge from sender to receiver, then fades out at the arrowhead. */
function sdFly(w){
  const g = $('#sd-pkt'), chip = $('#sd-chip'); if(!g) return;
  const t0 = performance.now(), D = 1100;
  const tick = t=>{ const k = Math.min(1,(t-t0)/D), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2, at = w.at(e);
    g.setAttribute('cx', at.x); g.setAttribute('cy', at.y);
    if(chip){ const c = w.at(Math.min(e*2, 1)*.5); chip.setAttribute('transform', `translate(${c.x},${c.y})`); }
    if(k<1) sd.anim = requestAnimationFrame(tick); else { sd.anim = null; g.classList.add('gone'); } };
  sd.anim = requestAnimationFrame(tick);
}

/* ---------- the interview walkthrough ---------- */
function sdList(items, cls){ return items && items.length ? `<ul class="sd-ul ${cls||''}">${items.map(t=>`<li>${sdFmt(t)}</li>`).join('')}</ul>` : ''; }
function sdWatch(simId, label){
  const P = sdProb(), j = P.sim.findIndex(s=>s.id===simId); if(j<0) return '';
  return `<button type="button" class="sd-watch" data-watch="${j}">${esc(label || 'Watch it: '+P.sim[j].title)}</button>`;
}
/* Questions with several approaches: the student picks first, then sees every option graded. */
function sdChoose(list){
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
function sdTrades(list){
  return list && list.length ? `<h3 class="desc-h">Trade-offs to say out loud</h3><p class="sd-mini">Every choice gives something up. Naming what you gave up is what makes an answer sound senior.</p><div class="sd-trades">` +
    list.map(t=>`<div class="sd-trade"><div class="sd-trade-h">${esc(t.choice)}</div><div class="sd-trade-pick"><span class="sd-grade ok">We pick</span><b>${sdFmt(t.pick)}</b><span class="sd-over">over ${sdFmt(t.over)}</span></div><p>${sdFmt(t.why)}</p></div>`).join('') + `</div>` : '';
}
/* ---------- the lesson beside a concept ---------- */
function sdLesson(P, key){
  const L = P.learn; let h = '';
  if(key==='idea'){
    h += L.idea.map((p,i)=>`<p class="${i?'sd-para':'sd-lead'}">${sdFmt(p)}</p>`).join('');
    if(L.flow) h += `<h3 class="desc-h">${esc(L.flow_title || 'The whole idea in one line')}</h3><ol class="sd-strip">${L.flow.map((f,i)=>`<li><span class="sd-n">${i+1}</span><b>${esc(f.t)}</b><span>${sdFmt(f.d)}</span></li>`).join('')}</ol>`;
    if(P.analogy) h += `<div class="sd-analogy"><b>In everyday terms</b><p>${sdFmt(P.analogy)}</p></div>`;
    if(L.key) h += `<h3 class="desc-h">Words to know</h3><dl class="sd-keys">${L.key.map(k=>`<div><dt>${esc(k.term)}</dt><dd>${sdFmt(k.means)}</dd></div>`).join('')}</dl>`;
    if(L.numbers) h += `<h3 class="desc-h">Numbers worth remembering</h3>${sdList(L.numbers,'nums')}`;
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
function sdRenderWalk(){
  const P = sdProb(), W = P.walk, key = sdSections()[sd.sec][0];
  document.querySelectorAll('#sd [data-sec]').forEach(b=> b.setAttribute('aria-selected', +b.dataset.sec===sd.sec));
  let h = '';
  if(sdIsC()) h = sdLesson(P, key);
  else if(key==='req'){
    h += `<p class="sd-lead">${sdFmt(W.req.intro)}</p>`;
    if(W.req.questions) h += `<h3 class="desc-h">Questions to ask first</h3><p class="sd-mini">Guess what the interviewer will say, then open each one.</p><div class="sd-qs">` +
      W.req.questions.map(x=>`<details><summary><span class="sd-who">You</span>${sdFmt(x.q)}</summary><p><span class="sd-who them">Interviewer</span>${sdFmt(x.a)}</p></details>`).join('') + `</div>`;
    h += `<h3 class="desc-h">Functional requirements</h3><p class="sd-mini">What users can do. Keep it to the core three or four.</p>${sdList(W.req.functional)}`;
    h += `<h3 class="desc-h">Non-functional requirements</h3><p class="sd-mini">The qualities that shape the design. Put a number on each one, and say what it forces in the design.</p>` + (W.req.nfr
      ? `<div class="sd-tbl-wrap"><table class="sd-tbl sd-nfr"><thead><tr><th>Quality</th><th>Target</th><th>What it forces in the design</th></tr></thead><tbody>${W.req.nfr.map(r=>`<tr><th scope="row">${esc(r.need)}</th><td class="sd-num">${sdFmt(r.target)}</td><td>${sdFmt(r.drives)}</td></tr>`).join('')}</tbody></table></div>`
      : sdList(W.req.nonfunctional));
    if(W.req.out) h += `<h3 class="desc-h">Out of scope</h3><p class="sd-mini">Say these out loud so the interviewer knows you thought of them.</p>${sdList(W.req.out,'muted')}`;
    if(W.req.capacity) h += `<h3 class="desc-h">Work out the numbers</h3><p class="sd-mini">Try each one on paper first, then open it to check your maths.</p><div class="sd-calcs">` +
      W.req.capacity.map((c,i)=>`<details class="sd-calc"><summary><span class="sd-n">${i+1}</span>${sdFmt(c.q)}</summary><pre class="sd-code">${esc(c.calc)}</pre><p class="sd-calc-r"><b>So:</b> ${sdFmt(c.result)}</p></details>`).join('') + `</div>`;
    if(W.req.numbers) h += `<h3 class="desc-h">${W.req.capacity ? 'What the numbers tell us' : 'Back of the envelope'}</h3>${sdList(W.req.numbers,'nums')}`;
  } else if(key==='api'){
    h += `<h3 class="desc-h">Core entities</h3><p class="sd-mini">The nouns of the system. Name them first; add fields as the design needs them.</p><div class="sd-ents">` +
      W.entities.map(e=>`<div class="sd-ent"><b>${esc(e.name)}</b>${e.field && e.why?`<p>${sdFmt(e.why)}</p>`:''}${e.field
        ? `<div class="sd-tbl-wrap"><table class="sd-tbl sd-fields"><tbody>${e.field.map(f=>`<tr><td><code>${esc(f.name)}</code></td><td class="sd-type">${esc(f.type)}</td><td>${sdFmt(f.note||'')}</td></tr>`).join('')}</tbody></table></div>`
        : `<code>${esc(e.fields)}</code>`}${e.why && !e.field?`<p>${sdFmt(e.why)}</p>`:''}</div>`).join('') + `</div>`;
    if(W.store) h += `<h3 class="desc-h">Where the data lives</h3><div class="sd-store"><p><b>${sdFmt(W.store.pick)}</b></p><p>${sdFmt(W.store.why)}</p>${W.store.code?`<pre class="sd-code">${esc(W.store.code)}</pre>`:''}</div>`;
    h += `<h3 class="desc-h">API</h3><p class="sd-mini">One endpoint per functional requirement is a good default.</p>` +
      W.api.map(a=>`<div class="sd-api"><div class="sd-ep"><span class="sd-verb v-${a.method.toLowerCase()}">${esc(a.method)}</span><code>${esc(a.path)}</code></div>${a.note?`<p>${sdFmt(a.note)}</p>`:''}${a.auth?`<div class="sd-ret"><b>Who can call it:</b> ${sdFmt(a.auth)}</div>`:''}${a.body?`${a.response?'<div class="sd-io">Request</div>':''}<pre class="sd-code">${esc(a.body)}</pre>`:''}${a.returns?`<div class="sd-ret">Returns <code>${esc(a.returns)}</code></div>`:''}${a.response?`<pre class="sd-code sd-resp">${esc(a.response)}</pre>`:''}${a.errors?`<div class="sd-io">Errors</div><table class="sd-tbl sd-errs"><tbody>${a.errors.map(x=>`<tr><td><code>${esc(x.code)}</code></td><td>${sdFmt(x.when)}</td></tr>`).join('')}</tbody></table>`:''}</div>`).join('');
  } else if(key==='hld'){
    h += `<p class="sd-lead">Build the design one requirement at a time. Each step below adds only what that requirement needs, and you can watch the request path in the simulation.</p>`;
    h += W.hld.map((s,i)=>`<div class="sd-hld"><div class="sd-hld-h"><span class="sd-n">${i+1}</span><h3>${esc(s.title)}</h3></div>${(s.text||[]).map(p=>`<p>${sdFmt(p)}</p>`).join('')}${s.sim?sdWatch(s.sim):''}</div>`).join('');
  } else if(key==='deep'){
    h += `<p class="sd-lead">The interviewer will push on the hardest parts. For each question, pick the approach you would choose before you read the answers.</p>`;
    h += sdChoose(W.deep);
    h += sdTrades(W.tradeoffs);
  } else if(key==='say'){
    h += `<p class="sd-lead">A typical round is 45 minutes. Here is how to spend it on this problem, and what to say at each step.</p><ol class="sd-plan">` +
      W.say.plan.map(s=>`<li><div class="sd-plan-h"><b>${esc(s.title)}</b><span>${esc(s.time)}</span></div><p>${sdFmt(s.text)}</p>${s.line?`<blockquote>${sdFmt(s.line)}</blockquote>`:''}</li>`).join('') + `</ol>`;
    if(W.say.follow) h += `<h3 class="desc-h">Follow-up questions to expect</h3><div class="sd-qa">` + W.say.follow.map(f=>`<details><summary>${sdFmt(f.q)}</summary><p>${sdFmt(f.a)}</p></details>`).join('') + `</div>`;
    if(W.say.strong) h += `<h3 class="desc-h">Say it like a strong candidate</h3><p class="sd-mini">Same idea, two ways to say it. The strong one has a number or a reason.</p><div class="sd-strong">` +
      W.say.strong.map(x=>`<div class="sd-pair"><p class="weak"><span>Weak</span>${sdFmt(x.weak)}</p><p class="strong"><span>Strong</span>${sdFmt(x.strong)}</p></div>`).join('') + `</div>`;
    if(W.say.levels) h += `<h3 class="desc-h">What each level is expected to show</h3><div class="sd-levels">` + W.say.levels.map(l=>`<div class="sd-level"><b>${esc(l.level)}</b><p>${sdFmt(l.expect)}</p></div>`).join('') + `</div>`;
    if(W.say.traps) h += `<h3 class="desc-h">Common mistakes</h3>${sdList(W.say.traps,'traps')}`;
  }
  const body = $('#sd-body'), keep = sd.keepScroll; body.innerHTML = h; if(!keep) body.scrollTop = 0;
  body.querySelectorAll('[data-qz]').forEach(b=> b.onclick = ()=>{ const y = body.scrollTop; sd.quiz[sd.id+'|'+b.dataset.qz] = +b.dataset.a; sd.keepScroll = true; sdRenderWalk(); sd.keepScroll = false; body.scrollTop = y; });
  body.querySelectorAll('[data-qz-reset]').forEach(b=> b.onclick = ()=>{ Object.keys(sd.quiz).forEach(k=>{ if(k.startsWith(sd.id+'|')) delete sd.quiz[k]; }); sdRenderWalk(); });
  body.querySelectorAll('[data-rel]').forEach(b=> b.onclick = ()=> sdOpen(b.dataset.rel));
  body.querySelectorAll('[data-deep]').forEach(b=> b.onclick = ()=>{ const y = body.scrollTop; sd.deepPick[sd.id+'|'+b.dataset.deep] = +b.dataset.o; sd.keepScroll = true; sdRenderWalk(); sd.keepScroll = false; body.scrollTop = y; });
  body.querySelectorAll('[data-watch]').forEach(b=> b.onclick = ()=>{ sdScenario(+b.dataset.watch, true); const c = $('#sd-canvas'); if(c && innerWidth<=980) c.scrollIntoView({behavior:RM?'auto':'smooth', block:'center'}); });
}

/* Restart also clears this scenario's guesses, so the questions come back. */
function sdRestart(){ sdPause(); Object.keys(sd.answers).forEach(k=>{ if(k.startsWith(sd.id+'|'+sd.sim+'|')) delete sd.answers[k]; }); sd.pending = 0; sdGo(0, false); }
/* keyboard: arrows step, R restarts */
function sdKeys(e){
  if(sd.view!=='prob' || e.altKey||e.ctrlKey||e.metaKey) return;
  if(sd.mode==='op' || (sd.mode==='play' && (sdProb().play || sdProb().lab))) return;
  if(e.target.closest && e.target.closest('input, textarea, summary')) return;
  if(ar.on){ if(e.key==='ArrowRight'){ e.preventDefault(); $('#ar-fw').click(); } else if(e.key==='ArrowLeft'){ e.preventDefault(); $('#ar-bk').click(); } else if(e.key==='r'||e.key==='R') $('#ar-restart').click(); return; }
  if(e.key==='ArrowRight'){ e.preventDefault(); sdPause(); sdGo(sd.k+1, true); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); $('#sd-bk').click(); }
  else if(e.key==='r'||e.key==='R'){ sdRestart(); }
}
/* test hook: open a concept or a problem, jump to a step, switch the list */
window.LR_SD = { open: sdOpen, go: k=>{ sdPause(); sdGo(k, false); }, list: cat=>{ sd.cat = cat; sd.view = 'list'; renderDesign(); }, state: ()=>({cat:sd.cat, id:sd.id, sim:sd.sim, k:sd.k, sec:sd.sec}), sec: k=>{ sd.sec = k; sdRenderWalk(); }, problems: ()=> Object.keys(SD_PROBLEMS), prob: ()=> sdProb() };
