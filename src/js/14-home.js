/* 14-home.js: the interactive parts of the home page.
   Loaded last, so every data constant (lessons, problems, System Design) is ready.
   - the floating navigation and its phone menu
   - the hero stage: three small programs that wire names to objects line by line
   - the workflow canvas: Lessons, Practice and System Design as connected boxes a token travels through
   - the predict card, the practice judge replay, the System Design list and the use cases
   Everything here is a demo of the real player: it never runs code, saves progress or calls a server. */
var homeReady = false;
const SVGNS = 'http://www.w3.org/2000/svg';
const HI = {
  file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  play:'<path d="M7 4v16l13-8z"/>',
  mem:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><path d="M10 6.5h4a3 3 0 0 1 3 3V14"/>',
  ask:'<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  say:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  code:'<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
  tests:'<path d="m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8"/>',
  ok:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  step:'<path d="M6 4v16M10 4l10 8-10 8z"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  gate:'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
  server:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  db:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  cache:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>'
};
const hIco = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${HI[k]||HI.server}</svg>`;
const homeEl = ()=> $('#home');
function homeScrollTo(sel){
  if(mode!=='home') setMode('home');
  const t = $(sel), h = homeEl(); if(!t || !h) return;
  const beh = RM ? 'auto' : 'smooth';
  /* on wide screens the home page scrolls inside #home; on phones the window scrolls */
  if(h.scrollHeight > h.clientHeight + 1) h.scrollTo({top: t.getBoundingClientRect().top - h.getBoundingClientRect().top + h.scrollTop - 88, behavior: beh});
  else window.scrollTo({top: t.getBoundingClientRect().top + scrollY - 80, behavior: beh});
}

/* ---------------- navigation ---------------- */
function navGo(where){
  closeMenu();
  if(where==='map') return homeScrollTo('#map');
  if(where==='lesson') return goLesson(pickLesson(lang));
  setMode(where);
}
function closeMenu(){ const b = $('#hnav-menu'); if(b) b.setAttribute('aria-expanded','false'); document.body.classList.remove('menu-open'); }
$('#hnav').addEventListener('click', e=>{ if(e.target.closest('[data-go]')) closeMenu(); });
document.querySelectorAll('#hnav [data-nav]').forEach(b=> b.onclick = ()=> navGo(b.dataset.nav));
$('#hnav-menu').onclick = ()=>{ const open = $('#hnav-menu').getAttribute('aria-expanded')!=='true';
  $('#hnav-menu').setAttribute('aria-expanded', open); document.body.classList.toggle('menu-open', open);
  if(open){ const f = $('#hnav button'); if(f) f.focus(); } };
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && document.body.classList.contains('menu-open')){ closeMenu(); $('#hnav-menu').focus(); } });
document.addEventListener('click', e=>{ if(document.body.classList.contains('menu-open') && !e.target.closest('#hnav, #hnav-menu')) closeMenu(); });
const navShade = ()=> document.body.classList.toggle('home-scrolled', Math.max(homeEl().scrollTop, scrollY) > 8);
homeEl().addEventListener('scroll', navShade, {passive:true}); window.addEventListener('scroll', navShade, {passive:true});
$('#feat-lessons').onclick = ()=> courseStart(lang);
$('#feat-practice').onclick = ()=>{ if(lang!=='py') setLang('py'); setMode('practice'); };
$('#feat-design').onclick = ()=> setMode('design');
document.querySelectorAll('#map-lang [data-lang]').forEach(b=> b.onclick = ()=> setLang(b.dataset.lang));

/* ---------------- hero doors: one tiny live counter per language ---------------- */
const DOORS = { py:'count += 1', java:'count++;' };
const doors = { n:{py:0, java:0}, timer:0 };
function doorArt(){
  document.querySelectorAll('[data-door-art]').forEach(svg=>{
    const lg = svg.dataset.doorArt;
    svg.innerHTML = `<defs><marker id="da-ah-${lg}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="hm-ah"/></marker></defs>
      <text class="da-code" x="2" y="33">${hlCode(DOORS[lg], lg).replace(/<span /g,'<tspan ').replace(/<\/span>/g,'</tspan>')}</text>
      <g class="p-name"><rect x="150" y="8" width="72" height="40" rx="8"/><text x="186" y="33">count</text></g>
      <path class="da-wire" d="M222,28 C232,28 236,28 244,28" marker-end="url(#da-ah-${lg})"/>
      <g class="p-cell da-cell"><rect x="248" y="6" width="48" height="44" rx="8"/><text x="272" y="34" class="da-n">${doors.n[lg]}</text></g>`;
  });
}
function doorTick(lg){
  const svg = $(`[data-door-art="${lg}"]`); if(!svg || mode!=='home' || document.hidden) return;
  doors.n[lg] = (doors.n[lg] + 1) % 100;
  const code = svg.querySelector('.da-code'), cell = svg.querySelector('.da-cell');
  code.classList.add('run'); cell.classList.add('hot'); svg.querySelector('.da-n').textContent = doors.n[lg];
  setTimeout(()=>{ code.classList.remove('run'); cell.classList.remove('hot'); }, 650);
}
function doorsStart(){
  doorArt(); if(RM || doors.timer) return;
  let flip = false;
  doors.timer = setInterval(()=>{ flip = !flip; doorTick(flip ? 'py' : 'java'); }, 900);
}

/* ---------------- final section: both languages light up in turn ---------------- */
function finalArt(){
  const svg = $('#final-art'); if(!svg || RM) return;
  ['fa-w1','fa-w2'].forEach((w,i)=>{ const d = $('#'+w).getAttribute('d');
    const c = document.createElementNS(SVGNS,'circle'); c.setAttribute('r', 4); c.setAttribute('class','fa-dot');
    c.innerHTML = `<animateMotion dur="2.4s" begin="${i*1.2}s" repeatCount="indefinite" path="${d}" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".4 0 .2 1"/>`;
    svg.appendChild(c); });
}

/* ---------------- hero stage ---------------- */
/* Each program comes in Python and Java. `parts` is the drawing: each part appears at step `at` and is marked as just changed at step `hot`.
   A box row's value can be a list of [value, step] states, for a value that changes. Steps give the lines that run, the part the
   running line points at, and the sentence the lesson player would say. */
const DEMOS = [
  { parts:[
      {k:'name', id:'a', x:16, y:56, t:'a', at:1},
      {k:'cells', id:'L', x:196, y:104, vals:[['1',1],['2',1],['3',3]], at:1},
      {k:'wire', d:'M88,76 C140,76 150,118 192,122', at:1},
      {k:'name', id:'b', x:16, y:168, t:'b', at:2, hot:2},
      {k:'wire', d:'M88,188 C140,188 150,142 192,138', at:2, hot:2}],
    py:{ file:'aliasing.py', lines:['a = [1, 2]','b = a','b.append(3)'],
      steps:[{line:[1], to:'a', say:'Python builds a list holding 1 and 2, and the name a points at it.'},
             {line:[2], to:'b', say:'b now points at the same list as a. No copy is made.'},
             {line:[3], to:'b', say:'Python follows b to the list and adds 3. a sees it too, because it is the same list.'}] },
    java:{ file:'Aliasing.java', lines:['var a = new ArrayList<>(List.of(1, 2));','var b = a;','b.add(3);'],
      steps:[{line:[1], to:'a', say:'Java builds a list holding 1 and 2 on the heap, and the variable a holds a reference to it.'},
             {line:[2], to:'b', say:'b = a copies the reference, not the list. Both variables now point at the same object.'},
             {line:[3], to:'b', say:'Java follows b to the list and adds 3. a sees it too, because it is the same object.'}] } },
  { parts:[
      {k:'name', id:'a', x:16, y:44, t:'a', at:1},
      {k:'cells', id:'A', x:196, y:42, vals:[['1',1],['2',1]], at:1},
      {k:'wire', d:'M88,64 C130,64 150,64 192,64', at:1},
      {k:'name', id:'b', x:16, y:172, t:'b', at:2, hot:2},
      {k:'cells', id:'B', x:196, y:170, vals:[['1',2],['2',2],['3',3]], at:2},
      {k:'wire', d:'M88,192 C130,192 150,192 192,192', at:2, hot:2}],
    py:{ file:'copying.py', lines:['a = [1, 2]','b = a.copy()','b.append(3)'],
      steps:[{line:[1], to:'a', say:'Python builds a list holding 1 and 2, and a points at it.'},
             {line:[2], to:'b', say:'copy() builds a second list with the same values. b points at the new one.'},
             {line:[3], to:'b', say:'Only b\'s list grows. a still shows [1, 2], because they are separate lists now.'}] },
    java:{ file:'Copying.java', lines:['var a = new ArrayList<>(List.of(1, 2));','var b = new ArrayList<>(a);','b.add(3);'],
      steps:[{line:[1], to:'a', say:'Java builds a list holding 1 and 2, and a holds a reference to it.'},
             {line:[2], to:'b', say:'new ArrayList<>(a) builds a second list with the same values. b points at the new one.'},
             {line:[3], to:'b', say:'Only b\'s list grows. a still holds [1, 2], because they are separate objects now.'}] } },
  { py:{ file:'counter.py', lines:['class Counter:','    count = 0','c = Counter()','c.count += 1'],
      parts:[
        {k:'name', id:'N', x:16, y:40, t:'Counter', w:104, at:1},
        {k:'box', id:'K', x:196, y:24, w:200, title:'class Counter', rows:[['count','0',1]], at:1},
        {k:'wire', d:'M120,60 C150,60 160,56 192,56', at:1},
        {k:'name', id:'c', x:16, y:176, t:'c', at:2, hot:2},
        {k:'box', id:'O', x:196, y:160, w:200, title:'Counter object', rows:[['count','1',3]], at:2},
        {k:'wire', d:'M88,196 C130,196 150,192 192,192', at:2, hot:2},
        {k:'wire', d:'M296,160 C296,140 296,124 296,104', at:2, dash:true, tag:'its class', tx:304, ty:136}],
      steps:[{line:[1,2], to:'N', say:'Python creates the class Counter with one class attribute, count = 0.'},
             {line:[3], to:'c', say:'Counter() makes a new object with nothing of its own yet. The dashed line shows its class.'},
             {line:[4], to:'c', say:'c.count += 1 reads 0 from the class, then stores 1 on the object itself. Counter.count is still 0.'}] },
    java:{ file:'Counter.java', lines:['class Counter {','    int count;','}','var c = new Counter();','c.count += 1;'],
      parts:[
        {k:'box', id:'K', x:196, y:24, w:200, title:'class Counter', rows:[['count','int',1]], at:1},
        {k:'name', id:'c', x:16, y:176, t:'c', at:2, hot:2},
        {k:'box', id:'O', x:196, y:160, w:200, title:'Counter object', rows:[['count',[['0',2],['1',3]]]], at:2},
        {k:'wire', d:'M88,196 C130,196 150,192 192,192', at:2, hot:2},
        {k:'wire', d:'M296,160 C296,140 296,124 296,104', at:2, dash:true, tag:'its class', tx:304, ty:136}],
      steps:[{line:[1,2,3], to:'K', say:'Java reads the class Counter: every Counter object will get its own int field called count.'},
             {line:[4], to:'c', say:'new Counter() makes an object on the heap. Its count starts at 0, and c holds a reference to it.'},
             {line:[5], to:'c', say:'c.count += 1 follows c to the object and changes its own count from 0 to 1.'}] } }
];
const demo = { d:-1, l:'py', k:1, tour:true, held:false, rest:0, visible:false };
const demoSrc = ()=>{ const D = DEMOS[demo.d]; return Object.assign({parts:D.parts}, D[demo.l]); };
function demoSvg(D){
  let s = `<defs><marker id="hm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="hm-ah"/></marker></defs>`;
  s += `<text class="hm-zone" x="16" y="18">${demo.l==='java' ? 'Variables' : 'Names'}</text><text class="hm-zone" x="196" y="18">Objects</text>`;
  D.parts.forEach((p,i)=>{
    const a = `data-at="${p.at}" data-hot="${p.hot||0}" id="dp-${p.id||i}"`;
    if(p.k==='name'){ const w = p.w||72; s += `<g class="p-name" ${a}><rect x="${p.x}" y="${p.y}" width="${w}" height="40" rx="8"/><text x="${p.x+w/2}" y="${p.y+25}">${esc(p.t)}</text></g>`; }
    else if(p.k==='cells'){ s += `<g class="p-obj" ${a}>` + p.vals.map(([v,at],j)=>`<g class="p-cell" data-at="${at}" data-hot="${at>p.at?at:0}"><rect x="${p.x+j*52}" y="${p.y+0}" width="48" height="44" rx="8"/><text x="${p.x+j*52+24}" y="${p.y+28}">${esc(v)}</text><text class="p-idx" x="${p.x+j*52+24}" y="${p.y+62}">${j}</text></g>`).join('') + `</g>`; }
    else if(p.k==='box'){ const h = 32 + p.rows.length*32; s += `<g class="p-box" ${a}><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${h}" rx="10"/><text class="p-title" x="${p.x+12}" y="${p.y+21}">${esc(p.title)}</text><path class="p-rule" d="M${p.x},${p.y+32}h${p.w}"/>` +
      p.rows.map(([n,v,at],j)=>{
        const states = Array.isArray(v) ? v : [[v, at]], first = states[0][1], last = states[states.length-1][1], y = p.y+53+j*32;
        const vals = states.map(([val,from],q)=>`<text data-at="${from}" data-until="${q+1<states.length ? states[q+1][1] : 0}" x="${p.x+p.w-36}" y="${y}">${esc(val)}</text>`).join('');
        return `<g class="p-row" data-at="${first}" data-hot="${last>p.at?last:0}"><text class="p-key" x="${p.x+12}" y="${y}">${esc(n)}</text><rect class="p-val" x="${p.x+p.w-60}" y="${p.y+38+j*32}" width="48" height="22" rx="5"/>${vals}</g>`; }).join('') + `</g>`; }
    else if(p.k==='wire'){ s += `<g class="p-wire${p.dash?' dash':''}" ${a}><path d="${p.d}" pathLength="1" marker-end="url(#hm-arrow)"/>${p.tag?`<text class="p-tag" x="${p.tx}" y="${p.ty}">${esc(p.tag)}</text>`:''}</g>`; }
  });
  return s;
}
function demoRender(){
  const tabs = [['System Design',-1], ...DEMOS.map((x,i)=>[x[demo.l].file,i])];
  $('#demo-files').innerHTML = tabs.map(([t,i])=>`<button role="tab" type="button" aria-selected="${i===demo.d}" tabindex="${i===demo.d?0:-1}" data-d="${i}"${i<0?' class="is-sd"':''}>${esc(t)}</button>`).join('');
  $('#demo').classList.toggle('is-sd', demo.d < 0);
  $('#demo').dataset.l = demo.l;
  document.querySelectorAll('#demo-lang [data-l]').forEach(b=>{ const on = b.dataset.l===demo.l; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  $('#demo-tag').textContent = demo.d < 0 ? 'Live demo of the URL shortener problem' : `Demo of the ${coLangName(demo.l)} lesson player`;
  $('#demo-files').querySelectorAll('[data-d]').forEach(b=> b.onclick = ()=> demoPick(+b.dataset.d, demo.l, true));
  $('#demo-files').onkeydown = e=>{ if(e.key!=='ArrowRight' && e.key!=='ArrowLeft') return; e.preventDefault();
    demoPick(((demo.d + 1 + (e.key==='ArrowRight'?1:-1) + DEMOS.length + 1) % (DEMOS.length + 1)) - 1, demo.l, true); $('#demo-files [aria-selected="true"]').focus(); };
  if(demo.d < 0){ $('#demo-link path').setAttribute('d',''); return; }
  hsdStop();
  const D = demoSrc();
  $('#demo-code').innerHTML = D.lines.map((l,i)=>`<div class="hm-line" data-l="${i+1}"><span class="n">${i+1}</span><code>${hlCode(l, demo.l)}</code></div>`).join('');
  const svg = $('#demo-svg'); svg.innerHTML = demoSvg(D);
  svg.setAttribute('aria-label', 'Memory diagram for '+D.file);
}
/* user: a person chose this (the guided tour stops); otherwise the tour moved on by itself */
function demoPick(d, l, user){
  if(user) demo.tour = false;
  demo.d = d; demo.l = l; demo.held = false; demo.rest = 0;
  demoRender(); demoShow(1);
}
document.querySelectorAll('#demo-lang [data-l]').forEach(b=> b.onclick = ()=> demoPick(demo.d < 0 ? 0 : demo.d, b.dataset.l, true));
$('#demo-lang').onkeydown = e=>{ if(e.key!=='ArrowRight' && e.key!=='ArrowLeft') return; e.preventDefault(); demoPick(demo.d < 0 ? 0 : demo.d, demo.l==='py' ? 'java' : 'py', true); $('#demo-lang [aria-selected="true"]').focus(); };
const CODE_KW = { py:/\b(class|def|return|for|in|if)\b/g, java:/\b(class|int|var|new|static|public|void|return)\b/g };
function hlCode(l, lg){ return esc(l).replace(CODE_KW[lg==='java'?'java':'py'],'<span class="k">$1</span>').replace(/\b(\d+)\b/g,'<span class="v">$1</span>').replace(/(\.\w+)(\()/g,'<span class="f">$1</span>$2'); }
function pyHi(l){ return hlCode(l, 'py'); }
function demoShow(k){
  if(demo.d < 0){
    demo.k = Math.max(1, Math.min(2, k));
    $('#demo-count').textContent = `${demo.k} of 2`;
    $('#demo-back').disabled = demo.k===1;
    $('#demo-next').textContent = demo.k===1 ? 'Next: Run it yourself' : 'Open the URL shortener';
    hsdScene(demo.k);
    return;
  }
  const D = demoSrc(), n = D.steps.length; demo.k = Math.max(1, Math.min(n, k));
  const st = D.steps[demo.k-1];
  $('#demo').dataset.step = demo.k;
  document.querySelectorAll('#demo-svg [data-at]').forEach(g=>{ const u = +(g.dataset.until||0);
    g.classList.toggle('on', +g.dataset.at <= demo.k && !(u && demo.k >= u)); g.classList.toggle('hot', +g.dataset.hot === demo.k); });
  document.querySelectorAll('#demo-code .hm-line').forEach(l=> l.classList.toggle('cur', st.line.includes(+l.dataset.l)));
  $('#demo-say').textContent = st.say;
  $('#demo-count').textContent = `Step ${demo.k} of ${n}`;
  $('#demo-back').disabled = demo.k===1;
  const nextLine = demo.k<n ? D.steps[demo.k].line[0] : 0;
  $('#demo-next').textContent = demo.k<n ? 'Run line '+nextLine : 'Start over';
  demoLink();
}
/* the signature ink wire: from the running line to the part of memory it touched (wide screens only) */
function demoLink(){
  const link = $('#demo-link'), path = link && link.querySelector('path'); if(!path) return;
  if(demo.d < 0){ path.setAttribute('d',''); return; }
  const body = $('#demo .hm-stage-body'), st = demoSrc().steps[demo.k-1];
  const line = $('#demo-code .hm-line.cur'), target = $('#dp-'+st.to);
  if(!line || !target || innerWidth < 900){ path.setAttribute('d',''); return; }
  const B = body.getBoundingClientRect(), C = $('#demo-code').getBoundingClientRect(), Lr = line.getBoundingClientRect(), T = target.getBoundingClientRect();
  link.setAttribute('viewBox', `0 0 ${B.width} ${B.height}`);
  const x1 = C.right - B.left - 12, y1 = Lr.top - B.top + Lr.height/2, x2 = T.left - B.left - 4, y2 = T.top - B.top + Math.min(T.height/2, 22);
  const mx = (x1 + x2)/2;
  path.setAttribute('d', `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
  path.classList.remove('draw'); void path.getBBox(); path.classList.add('draw');
}
/* the guided tour: System Design, then each program in Python and then in Java, round and round until someone takes over */
function demoTourNext(){
  if(demo.d < 0) return demoPick(0, 'py');
  if(demo.l==='py') return demoPick(demo.d, 'java');
  demoPick(demo.d + 1 < DEMOS.length ? demo.d + 1 : -1, 'py');
}
const demoLive = ()=> demo.visible && mode==='home' && !document.hidden && !RM;
function demoTick(){
  if(!demoLive() || demo.d < 0 || demo.held) return;
  const n = demoSrc().steps.length;
  if(demo.k < n) return demoShow(demo.k+1);
  if(demo.rest++ < 1) return;
  demo.rest = 0;
  if(demo.tour) return demoTourNext();
  demoShow(1);
}
$('#demo-next').onclick = ()=>{ demo.tour = false; demo.held = true;
  if(demo.d < 0){ if(demo.k < 2) return demoShow(demo.k+1); setMode('design'); sdOpen('url-shortener', 1); return; }
  const n = demoSrc().steps.length; demoShow(demo.k<n ? demo.k+1 : 1); };
$('#demo-back').onclick = ()=>{ demo.tour = false; demo.held = true; demoShow(demo.k-1); };

/* ---------------- the live System Design demo ----------------
   Scene 1 replays two real scenarios from the URL shortener problem (a cache miss, then a cache hit), hop by hop, with the
   time each hop takes. Scene 2 is a small, simulated playground: requests stream in, and you change the traffic, switch the
   cache off or turn a server off and watch the busy bars, the response time and the failures change. */
const HSD_N = {
  client:{x:20, y:132, w:150, h:64, label:'Browser', sub:'client', icon:'globe'},
  gw:{x:232, y:132, w:150, h:64, label:'API gateway', sub:'gateway', icon:'gate'},
  read:{x:444, y:116, w:184, h:96, label:'Redirect service', sub:'3 servers', icon:'server'},
  cache:{x:752, y:24, w:180, h:64, label:'URL cache', sub:'cache', icon:'cache'},
  db:{x:752, y:240, w:180, h:64, label:'URL database', sub:'database', icon:'db'}};
/* phones stack the same parts top to bottom */
const HSD_NN = {
  client:{x:100, y:0, w:160, h:64}, gw:{x:100, y:116, w:160, h:64}, read:{x:88, y:232, w:184, h:96},
  cache:{x:0, y:420, w:172, h:64}, db:{x:188, y:420, w:172, h:64}};
const HSD_E = ['client|gw','gw|read','read|cache','read|db'];
const hsdNarrow = ()=> innerWidth < 720;
const hsdN = id=> hsd.narrow ? Object.assign({}, HSD_N[id], HSD_NN[id]) : HSD_N[id];
const HSD_RATE = [2.5, 6, 14], HSD_DOTS = [1.4, 3, 6], HSD_CAP_SERVER = 6, HSD_CAP_DB = 5, HSD_HIT = .9;
const hsd = { narrow:false, scene:0, raf:0, last:0, drawn:false, story:null, pk:[], spawn:0, rr:0, traffic:1, cache:true, off:false, statT:0, sayKey:'' };
function hsdEdge(k){
  const [a,b] = k.split('|'), A = hsdN(a), B = hsdN(b);
  if(hsd.narrow){ const x1 = b==='cache' ? A.x+48 : b==='db' ? A.x+A.w-48 : A.x+A.w/2, y1 = A.y+A.h, x2 = B.x+B.w/2, y2 = B.y, m = (y2-y1)/2;
    return `M${x1},${y1} C${x1},${y1+m} ${x2},${y2-m} ${x2},${y2}`; }
  const y1 = b==='cache' ? A.y + 28 : b==='db' ? A.y + A.h - 28 : A.y + A.h/2, x1 = A.x + A.w, x2 = B.x, y2 = B.y + B.h/2, m = (x2 - x1)/2;
  return `M${x1},${y1} C${x1+m},${y1} ${x2-m},${y2} ${x2},${y2}`;
}
function hsdDraw(){
  if(hsd.drawn) return; hsd.drawn = true;
  hsd.narrow = hsdNarrow(); $('#hsd-svg').setAttribute('viewBox', hsd.narrow ? '0 0 360 490' : '0 0 960 330');
  let s = HSD_E.map(k=>`<path class="hw" data-e="${k}" d="${hsdEdge(k)}"/>`).join('');
  s += Object.keys(HSD_N).map(id=>{ const n = hsdN(id);
    let g = `<g class="hn" data-n="${id}"><rect class="hn-box" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="12"/>` +
      `<svg class="hn-ico" x="${n.x+14}" y="${n.y+16}" width="22" height="22" viewBox="0 0 24 24">${HI[n.icon]}</svg>` +
      `<text class="hn-t" x="${n.x+46}" y="${n.y+30}">${esc(n.label)}</text><text class="hn-s" x="${n.x+46}" y="${n.y+48}" data-sub="${id}">${esc(n.sub)}</text>`;
    if(id==='read') g += [0,1,2].map(i=>`<g class="hslot" data-s="${i}"><rect class="hb-bg" x="${n.x+14+i*54}" y="${n.y+66}" width="48" height="14" rx="4"/><rect class="hb" x="${n.x+14+i*54}" y="${n.y+66}" width="0" height="14" rx="4"/><path class="hx" d="M${n.x+30+i*54},${n.y+68}l16,10M${n.x+46+i*54},${n.y+68}l-16,10"/></g>`).join('');
    if(id==='db' || id==='cache') g += `<rect class="hb-bg" x="${n.x+n.w-58}" y="${n.y+42}" width="44" height="8" rx="4"/><rect class="hb" data-bar="${id}" x="${n.x+n.w-58}" y="${n.y+42}" width="0" height="8" rx="4"/>`;
    return g + `</g>`; }).join('');
  s += `<g id="hsd-pk"></g><g class="hchip" id="hsd-chip" opacity="0"><rect rx="6" height="24"/><text y="16"></text></g>`;
  $('#hsd-svg').innerHTML = s;
}
const hsdPath = k=> $(`#hsd-svg [data-e="${k}"]`);
const hsdLen = (a, b)=>{ const p = hsdPath(HSD_E.includes(a+'|'+b) ? a+'|'+b : b+'|'+a); return p ? p.getTotalLength() : 100; };
/* where a packet is on the hop a → b, e from 0 to 1 */
function hsdAt(a, b, e){
  const fw = HSD_E.includes(a+'|'+b), p = hsdPath(fw ? a+'|'+b : b+'|'+a); if(!p) return {x:0, y:0};
  const L = p.getTotalLength(); return p.getPointAtLength(L * (fw ? e : 1-e));
}
function hsdModel(){
  const r = HSD_RATE[hsd.traffic], servers = hsd.off ? 2 : 3;
  const uS = r / (servers*HSD_CAP_SERVER), miss = hsd.cache ? 1-HSD_HIT : 1, uD = r*miss / HSD_CAP_DB;
  const wait = (u, base)=> base * Math.min(u,.95)/(1-Math.min(u,.95));
  const failS = uS > 1 ? 1 - 1/uS : 0, failD = uD > 1 ? 1 - 1/uD : 0;
  const ms = Math.round(84 + wait(uS, 3) + miss*(10 + wait(uD, 5)));
  const fail = 1 - (1-failS)*(1-failD*miss);
  return {r, servers, uS, uD, miss, ms, fail, failS, failD};
}
function hsdBars(M){
  const col = u=> u >= 1 ? 'bad' : u >= .75 ? 'warn' : '';
  document.querySelectorAll('#hsd-svg .hslot').forEach(g=>{ const i = +g.dataset.s, dead = hsd.off && i===2;
    const u = dead || hsd.scene!==2 ? 0 : M.uS, b = g.querySelector('.hb');
    g.classList.toggle('off', dead); b.setAttribute('width', 48*Math.min(1,u)); b.setAttribute('class', 'hb '+col(u)); });
  const dbU = hsd.scene===2 ? M.uD : 0, caU = hsd.scene===2 && hsd.cache ? Math.min(1, M.r/30) : 0;
  const db = $('#hsd-svg [data-bar="db"]'), ca = $('#hsd-svg [data-bar="cache"]');
  db.setAttribute('width', 44*Math.min(1,dbU)); db.setAttribute('class','hb '+col(dbU)); ca.setAttribute('width', 44*caU);
  $('#hsd-svg [data-n="db"]').classList.toggle('over', dbU >= 1);
  $('#hsd-svg [data-n="read"]').classList.toggle('over', hsd.scene===2 && M.uS >= 1);
  $('#hsd-svg [data-n="cache"]').classList.toggle('off', hsd.scene===2 && !hsd.cache);
  $('#hsd-svg [data-sub="read"]').textContent = hsd.scene===2 && hsd.off ? '2 of 3 servers on' : '3 servers';
  $('#hsd-svg [data-sub="cache"]').textContent = hsd.scene===2 && !hsd.cache ? 'switched off' : 'cache';
}
function hsdLit(keys){ document.querySelectorAll('#hsd-svg .hw').forEach(p=> p.classList.toggle('lit', keys.includes(p.dataset.e))); }
function hsdAct(ids){ document.querySelectorAll('#hsd-svg .hn').forEach(g=> g.classList.toggle('act', ids.includes(g.dataset.n))); }
function hsdClear(){ $('#hsd-pk').innerHTML = ''; hsd.pk = []; $('#hsd-chip').setAttribute('opacity', 0); }
const fmtN = n=> n.toLocaleString('en-US');
function hsdStats(items){ $('#hsd-stats').innerHTML = items.map(([t,v,c])=>`<div${c?` class="${c}"`:''}><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`).join(''); }

/* scene 1: the story, built from the problem's own "miss" and "hit" scenarios */
function hsdStory(){
  const P = SD_PROBLEMS['url-shortener']; if(!P) return [];
  return ['miss','hit'].map(id=>{ const S = P.sim.find(s=>s.id===id);
    const steps = S.step.filter(st=> HSD_N[st.from] && HSD_N[st.to]).map(st=>({from:st.from, to:st.to, msg:st.msg, talk:st.talk, ms: sdTimeFor('url-shortener', st).ms || 0}));
    return {id, title:S.title, steps}; });
}
function hsdStoryStart(){
  const runs = hsdStory(); hsd.story = {runs, r:0, i:0, phase:'gap', t:0, ms:0, lit:[]};
  hsdClear(); hsdLit([]); hsdAct([]); hsdStoryHead();
  if(RM){ const R = runs[0]; hsd.story.i = R.steps.length; hsd.story.ms = R.steps.reduce((s,x)=>s+x.ms,0);
    hsdLit(HSD_E); $('#demo-say').textContent = 'Press Next: Run it yourself to change the traffic, switch the cache off or turn a server off.'; hsdStoryHead(); }
}
function hsdStoryHead(){
  const S = hsd.story, R = S.runs[S.r]; if(!R) return;
  $('#hsd-title').textContent = R.id==='miss' ? 'Sam opens short.ly/4c92 for the first time, so it is not in the cache yet' : 'A minute later, Alex opens the same link';
  const dbReads = R.steps.slice(0, S.i).filter(x=>x.to==='db').length;
  hsdStats([['Scenario', R.title], ['Time so far', S.ms+' ms'], ['Hop', `${Math.min(S.i+ (S.phase==='move'?1:0), R.steps.length)} of ${R.steps.length}`], ['Database reads', String(dbReads)]]);
}
function hsdStoryFrame(dt){
  const S = hsd.story; if(!S || !S.runs.length) return;
  const R = S.runs[S.r]; S.t += dt;
  if(S.phase==='gap'){
    if(S.t < 700) return;
    if(S.i >= R.steps.length){ /* this run is over */
      if(S.r === 0){ S.r = 1; S.i = 0; S.ms = 0; S.t = 0; S.lit = []; hsdLit([]); hsdAct([]); hsdStoryHead(); $('#demo-say').textContent = 'The link is in the cache now. Watch the next click.'; S.phase = 'pause'; return; }
      S.phase = 'done'; S.t = 0;
      const a = S.runs[0].steps.reduce((s,x)=>s+x.ms,0), b = S.runs[1].steps.reduce((s,x)=>s+x.ms,0);
      $('#demo-say').textContent = `No database this time: the second click took ${b} ms instead of ${a} ms. That is why a read-heavy system puts a cache in front.`;
      return;
    }
    const st = R.steps[S.i]; S.phase = 'move'; S.t = 0; hsdAct([st.from]);
    $('#demo-say').innerHTML = `<span><b>${esc(HSD_N[st.from].label)}:</b> ${esc(st.talk)}</span>`;
    const chip = $('#hsd-chip'), w = Math.round(st.msg.length*7.6 + 20);
    chip.querySelector('rect').setAttribute('width', w); chip.querySelector('rect').setAttribute('x', -w/2);
    chip.querySelector('text').textContent = st.msg; chip.setAttribute('opacity', 1);
    if(!S.dot){ S.dot = document.createElementNS(SVGNS,'circle'); S.dot.setAttribute('r', 7); S.dot.setAttribute('class','pk'); }
    $('#hsd-pk').appendChild(S.dot); hsdStoryHead();
    return;
  }
  if(S.phase==='move'){
    const st = R.steps[S.i], D = 1100, k = Math.min(1, S.t/D), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2;
    const p = hsdAt(st.from, st.to, e);
    S.dot.setAttribute('cx', p.x); S.dot.setAttribute('cy', p.y);
    S.dot.setAttribute('class', 'pk' + (st.to==='read' && (st.from==='cache' || st.from==='db') ? ' val' : ''));
    $('#hsd-chip').setAttribute('transform', `translate(${p.x},${p.y-34})`);
    if(k < 1) return;
    S.ms += st.ms; S.i++; S.phase = 'hold'; S.t = 0;
    const key = HSD_E.includes(st.from+'|'+st.to) ? st.from+'|'+st.to : st.to+'|'+st.from;
    if(!S.lit.includes(key)) S.lit.push(key); hsdLit(S.lit); hsdAct([st.to]); hsdStoryHead();
    return;
  }
  if(S.phase==='hold'){ if(S.t > 1000){ S.phase = 'gap'; S.t = 0; $('#hsd-chip').setAttribute('opacity', 0); } return; }
  if(S.phase==='pause'){ if(S.t > 1600){ S.phase = 'gap'; S.t = 0; } return; }
  if(S.phase==='done' && S.t > 3200){
    if(demo.tour) return demoTourNext();
    hsdStoryStart();
  }
}

/* scene 2: the playground */
function hsdRoute(M){
  const hit = hsd.cache && Math.random() < HSD_HIT;
  const r = [['client','gw'],['gw','read']];
  if(hsd.cache) r.push(['read','cache'],['cache','read']);
  if(!hit) r.push(['read','db'],['db','read']);
  r.push(['read','gw'],['gw','client']);
  /* overloaded parts drop some requests: they turn red and stop there */
  let failAt = -1;
  if(Math.random() < M.failS) failAt = 1;
  else if(!hit && Math.random() < M.failD) failAt = r.findIndex(h=>h[1]==='db');
  return {hops: failAt >= 0 ? r.slice(0, failAt+1) : r, fail: failAt >= 0, hit};
}
function hsdLiveFrame(dt){
  const M = hsdModel();
  hsd.spawn += dt/1000 * HSD_DOTS[hsd.traffic];
  while(hsd.spawn >= 1){ hsd.spawn--;
    if(hsd.pk.length > 60) continue;
    const R = hsdRoute(M), c = document.createElementNS(SVGNS,'circle'); c.setAttribute('r', 5); c.setAttribute('class','pk');
    $('#hsd-pk').appendChild(c); hsd.pk.push(Object.assign(R, {el:c, i:0, t:0, dead:0})); }
  const slow = id=> id==='read' ? 1 + Math.min(M.uS,.95)*1.4 : id==='db' ? 1 + Math.min(M.uD,.95)*1.8 : 1;
  hsd.pk = hsd.pk.filter(p=>{
    if(p.dead){ p.dead += dt; p.el.setAttribute('opacity', Math.max(0, 1 - p.dead/600)); if(p.dead > 600){ p.el.remove(); return false; } return true; }
    const [a,b] = p.hops[p.i], D = (120 + hsdLen(a, b)*2.2) * slow(b);
    p.t += dt; const k = Math.min(1, p.t/D), pt = hsdAt(a, b, k);
    p.el.setAttribute('cx', pt.x); p.el.setAttribute('cy', pt.y);
    if(a==='cache' && p.hit) p.el.setAttribute('class','pk val');
    if(a==='db') p.el.setAttribute('class','pk val');
    if(k < 1) return true;
    p.i++; p.t = 0;
    if(p.i < p.hops.length) return true;
    if(p.fail){ p.el.setAttribute('class','pk bad'); p.dead = 1; return true; }
    p.el.remove(); return false;
  });
  hsd.statT += dt; if(hsd.statT > 500){ hsd.statT = 0; hsdLiveStats(M); }
}
function hsdLiveStats(M){
  M = M || hsdModel(); hsdBars(M);
  const pct = x=> Math.round(x*100)+'%';
  hsdStats([['Requests a second', fmtN(M.r*100)], ['Answered from the cache', hsd.cache ? pct(HSD_HIT) : '0%'], ['Average response', M.ms+' ms', M.ms > 200 ? 'warn' : ''], ['Failing', pct(M.fail), M.fail > 0 ? 'bad' : '']]);
  let say;
  if(M.failD > 0) say = `With the cache off, every click reads the database, and it can't keep up: ${pct(M.fail)} of requests fail. Switch the cache back on.`;
  else if(M.failS > 0) say = `Only ${M.servers} servers are left for this much traffic, so requests queue up and ${pct(M.fail)} fail. Turn the server back on or lower the traffic.`;
  else if(M.uD >= .75) say = `The database is ${pct(M.uD)} busy, so each redirect waits longer: ${M.ms} ms on average.`;
  else if(M.uS >= .75) say = `The redirect servers are ${pct(M.uS)} busy. Still fine, but turning one off now would hurt.`;
  else if(!hsd.cache) say = `The cache is off, so every click goes to the database (${pct(M.uD)} busy). Try Rush hour.`;
  else say = `About 9 in 10 clicks are answered from the cache in memory, so a redirect takes ${M.ms} ms. Try Rush hour, then turn a server off.`;
  if(say !== hsd.sayKey){ hsd.sayKey = say; $('#demo-say').textContent = say; }
}
function hsdControls(){
  document.querySelectorAll('#hsd-traffic [data-t]').forEach(b=> b.setAttribute('aria-pressed', +b.dataset.t===hsd.traffic));
  const c = $('#hsd-cache'), k = $('#hsd-kill');
  c.setAttribute('aria-pressed', hsd.cache); c.textContent = hsd.cache ? 'Cache on' : 'Cache off';
  k.setAttribute('aria-pressed', hsd.off); k.textContent = hsd.off ? 'Turn the server back on' : 'Turn off a server';
  hsdLiveStats();
}
document.querySelectorAll('#hsd-traffic [data-t]').forEach(b=> b.onclick = ()=>{ demo.tour = false; hsd.traffic = +b.dataset.t; hsdControls(); });
$('#hsd-cache').onclick = ()=>{ demo.tour = false; hsd.cache = !hsd.cache; hsdControls(); };
$('#hsd-kill').onclick = ()=>{ demo.tour = false; hsd.off = !hsd.off; hsdControls(); };

function hsdScene(k){
  hsdDraw(); hsd.scene = k; hsdClear(); hsd.sayKey = '';
  $('#hsd').dataset.scene = k; $('#hsd-ctl').hidden = k!==2; $('#hsd-title').hidden = k===2;
  if(k===1){ hsdBars(hsdModel()); hsdStoryStart(); }
  else { hsd.story = null; hsdLit(HSD_E); hsdAct([]); hsdControls(); }
  hsdKick();
}
function hsdFrame(t){
  hsd.raf = 0;
  if(!demoLive() || demo.d >= 0) return;
  const dt = hsd.last ? Math.min(50, t - hsd.last) : 16; hsd.last = t;
  if(hsd.scene===1) hsdStoryFrame(dt); else if(hsd.scene===2) hsdLiveFrame(dt);
  hsd.raf = requestAnimationFrame(hsdFrame);
}
function hsdKick(){ if(!hsd.raf && demoLive() && demo.d < 0){ hsd.last = 0; hsd.raf = requestAnimationFrame(hsdFrame); } }
function hsdStop(){ if(hsd.raf){ cancelAnimationFrame(hsd.raf); hsd.raf = 0; } hsdClear(); }
document.addEventListener('visibilitychange', ()=> hsdKick());

/* ---------------- workflow canvas ---------------- */
/* Boxes sit on a grid (c = column, r = row) on wide screens and in one column (by order) on phones.
   `hops` is the story: the token travels from box to box with a caption, and each box can be clicked for details. */
function sdTimeFor(id, st){ const keep = sd.id, cat = sd.cat; sd.id = id; sd.cat = SD_PROBLEMS[id] ? 'problems' : 'concepts'; try{ return sdTime(st); } finally { sd.id = keep; sd.cat = cat; } }
function flowDefs(){
  const P = SD_PROBLEMS['url-shortener'], S = P && P.sim.find(s=>s.id==='miss');
  const kindIcon = {client:'globe', ext:'globe', gateway:'gate', lb:'gate', service:'server', cache:'cache', db:'db'};
  const nProb = Object.values(PROBLEMS).reduce((c,ps)=>c+ps.length,0);
  const F = {
    lesson: { cols:5, rows:3, nodes:[
        {id:'prog', c:0, r:1, label:'Your program', sub:'aliasing.py', icon:'file', stage:'in', text:'Every lesson starts from a short, real Python program. You never type it first: you watch it.', go:['Open the lesson', ()=> goLesson('alias')]},
        {id:'run', c:1, r:1, label:'Run one line', sub:'in your browser', icon:'play', text:'The tracer runs the program in your browser and keeps a snapshot after every line, so you can step back as well as forward.'},
        {id:'mem', c:2, r:0, label:'Draw memory', sub:'names → objects', icon:'mem', text:'The memory view draws each name on the left and each object on the right, with an arrow for every reference. Changed parts are highlighted.'},
        {id:'say', c:2, r:2, label:'Explain it', sub:'plain English', icon:'say', text:'Two snapshots side by side become a sentence: which names changed, which objects were made or changed, and which way each condition went.'},
        {id:'ask', c:3, r:1, label:'You predict', sub:'guess first', icon:'ask', text:'Before the line that matters, the lesson stops and asks you what will happen. You see at once whether you were right, and why.'},
        {id:'win', c:4, r:1, label:'Trophy', sub:'lesson done', icon:'trophy', stage:'out', text:'Finish the recap and the final check to earn the lesson\'s trophy. The course map shows your progress by topic.', go:['See the course map', ()=> homeScrollTo('#map')]}],
      hops:[['prog','run','a = [1, 2]'],['run','mem','snapshot of line 1'],['run','say','what changed'],['mem','ask','b = a'],['say','ask','b = a'],['ask','win','You guessed right']] },
    practice: { cols:4, rows:3, nodes:[
        {id:'prob', c:0, r:1, label:'Problem', sub:'Two sum · Medium', icon:'file', stage:'in', text:`One of ${nProb} original problems, one for every lesson sub-topic, each with a story, hints and a full solution.`, go:['Open Two sum', ()=>{ if(lang!=='py') setLang('py'); openProblem('two_sum'); }]},
        {id:'code', c:1, r:1, label:'Your code', sub:'in the editor', icon:'code', text:'Write your answer in the editor next to the description. Hints open one at a time when you want them.'},
        {id:'run', c:2, r:0, label:'Run', sub:'2 examples', icon:'tests', text:'Run checks the two examples shown in the description and puts the expected value next to yours.'},
        {id:'dbg', c:3, r:0, label:'Step through', sub:'find the bug', icon:'step', text:'Step through replays example 1 in the debugger, line by line, with every name and object drawn. You can do the same with the solution.'},
        {id:'sub', c:2, r:2, label:'Submit', sub:'hidden tests too', icon:'tests', text:'Submit checks every test, including ones you cannot see, so an answer that only fits the examples does not pass.'},
        {id:'ok', c:3, r:2, label:'Accepted', sub:'3 of 3 passed', icon:'ok', stage:'out', text:'A solved problem is ticked on the problem list and on the course map, next to its topic.', go:['Browse the problems', ()=>{ if(lang!=='py') setLang('py'); setMode('practice'); }]}],
      arcs:['code|dbg'], hops:[['prob','code','def two_sum(nums, target)'],['code','run','Run'],['run','dbg','Example 1 failed'],['dbg','code','fix the loop'],['code','sub','Submit'],['sub','ok','3 of 3 tests passed']] }
  };
  if(S){
    const used = []; S.step.forEach(st=>{ [st.from, st.to].forEach(id=>{ if(id && !used.includes(id)) used.push(id); }); });
    const N = Object.fromEntries(P.node.map(n=>[n.id,n]));
    const at = {client:[0,1], gw:[1,1], read:[2,1], cache:[3,0], db:[3,2], site:[0,2]};
    F.design = { cols:4, rows:3, nodes: used.map((id,i)=>{ const n = N[id], g = at[id] || [Math.min(3,i),1];
        return {id, c:g[0], r:g[1], label:n.label, sub:SD_KIND[n.kind]||n.kind, icon:kindIcon[n.kind]||'server', stage: n.kind==='client' ? 'in' : (n.kind==='ext' ? 'out' : ''),
          text:n.note || '', tools:n.tools || '', go:['Open the URL shortener', ()=>{ setMode('design'); sdOpen('url-shortener', P.sim.indexOf(S)); }]}; }),
      hops: S.step.map(st=>[st.from, st.to || st.from, st.msg, sdTimeFor('url-shortener', st).ms || 0, st.say]),
      title: S.title };
  }
  return F;
}
const flow = { key:'lesson', defs:null, i:0, run:0, played:false };
function flowNarrow(){ return innerWidth < 820; }
function flowLayout(){
  const D = flow.defs[flow.key], cv = $('#flow-canvas'), narrow = flowNarrow();
  const nodes = [...cv.querySelectorAll('.hm-node')];
  const W = cv.clientWidth;
  if(narrow){
    cv.style.height = (D.nodes.length*84 + 24) + 'px';
    nodes.forEach((el,i)=>{ el.style.left = '50%'; el.style.top = (40 + i*84) + 'px'; });
  } else {
    const H = 380; cv.style.height = H + 'px';
    nodes.forEach((el,i)=>{ const n = D.nodes[i];
      const fx = 0.04 + (n.c + 0.5)/D.cols*0.92, fy = 0.2 + (n.r/(D.rows-1))*0.68;
      el.style.left = Math.round(fx*W) + 'px'; el.style.top = Math.round(fy*H) + 'px'; });
  }
  /* stage labels over the first and last columns */
  const st = $('#flow-stages'); st.hidden = narrow || flow.key==='design';
  if(!st.hidden){ const sp = st.children; sp[0].style.left = (4 + 0.5/D.cols*92)+'%'; sp[2].style.left = (4 + (D.cols-0.5)/D.cols*92)+'%'; sp[1].style.left = '50%'; }
  flowWires();
}
function nodeBox(id){ const el = $('#flow-nodes [data-id="'+id+'"]'); if(!el) return null; return {x:el.offsetLeft, y:el.offsetTop, w:el.offsetWidth, h:el.offsetHeight}; }
function curve(a, b, arc){
  if(!a || !b) return '';
  if(arc && !flowNarrow()){ const top = Math.min(a.y-a.h/2, b.y-b.h/2) - 32; return `M${a.x},${a.y-a.h/2} C${a.x},${top} ${b.x},${top} ${b.x},${b.y-b.h/2}`; }
  const dx = b.x - a.x, dy = b.y - a.y;
  if(Math.abs(dx) > Math.abs(dy)*0.6){ const s = Math.sign(dx)||1, x1 = a.x + s*a.w/2, x2 = b.x - s*b.w/2, m = (x2-x1)/2;
    return `M${x1},${a.y} C${x1+m},${a.y} ${x2-m},${b.y} ${x2},${b.y}`; }
  const s = Math.sign(dy)||1, y1 = a.y + s*a.h/2, y2 = b.y - s*b.h/2;
  if(Math.abs(dx) < 4 && flowNarrow() && Math.abs(dy) > 100){ const bx = a.x + a.w/2 + 24; return `M${a.x+a.w/2},${a.y} C${bx},${a.y} ${bx},${b.y} ${b.x+b.w/2},${b.y}`; }
  const m = (y2-y1)/2; return `M${a.x},${y1} C${a.x},${y1+m} ${b.x},${y2-m} ${b.x},${y2}`;
}
/* one path per pair of boxes, always drawn from the box further left (or higher), so a token going back reuses the same wire */
function edgePath(a, b){
  const D = flow.defs[flow.key], A = nodeBox(a), B = nodeBox(b); if(!A || !B) return {d:'', rev:false};
  const rev = flowNarrow() ? A.y > B.y : (A.x > B.x + 1 || (Math.abs(A.x-B.x) <= 1 && A.y > B.y));
  const arc = (D.arcs||[]).includes(a<b ? a+'|'+b : b+'|'+a);
  return rev ? {d:curve(B, A, arc), rev:true} : {d:curve(A, B, arc), rev:false};
}
function flowWires(){
  const svg = $('#flow-wires'), cv = $('#flow-canvas'), D = flow.defs[flow.key];
  svg.setAttribute('viewBox', `0 0 ${cv.clientWidth} ${cv.clientHeight}`);
  const seen = new Set(), pairs = [];
  D.hops.forEach(([a,b])=>{ if(a===b) return; const k = a<b ? a+'|'+b : b+'|'+a; if(seen.has(k)) return; seen.add(k); pairs.push([a,b,k]); });
  svg.innerHTML = pairs.map(([a,b,k])=>`<path class="fw" data-k="${k}" d="${edgePath(a,b).d}"/>`).join('') + `<circle class="ftok" r="5" cx="-20" cy="-20"/>`;
  for(let j=0;j<flow.i;j++){ const [a,b] = D.hops[j]; const p = svg.querySelector(`[data-k="${a<b?a+'|'+b:b+'|'+a}"]`); if(p) p.classList.add('lit'); }
}
function flowRender(){
  flow.defs = flow.defs || flowDefs();
  if(!flow.defs[flow.key]) flow.key = 'lesson';
  const D = flow.defs[flow.key];
  document.querySelectorAll('#flow-tabs [data-flow]').forEach(b=>{ const on = b.dataset.flow===flow.key; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  $('#flow-nodes').innerHTML = D.nodes.map(n=>`<button type="button" class="hm-node${n.stage?' st-'+n.stage:''}" data-id="${n.id}" aria-label="${esc(n.label)}: ${esc(n.sub)}"><span class="hm-node-ico">${hIco(n.icon)}</span><span class="hm-node-t"><b>${esc(n.label)}</b><small>${esc(n.sub)}</small></span></button>`).join('');
  $('#flow-nodes').querySelectorAll('.hm-node').forEach(b=> b.onclick = ()=> flowInfo(b.dataset.id, true));
  flow.i = 0; flowLayout(); flowInfo(D.nodes[0].id); flowCaption();
}
function flowInfo(id, user){
  const D = flow.defs[flow.key], n = D.nodes.find(x=>x.id===id); if(!n) return;
  document.querySelectorAll('#flow-nodes .hm-node').forEach(b=> b.classList.toggle('sel', b.dataset.id===id));
  const stage = n.stage==='in' ? 'Input' : n.stage==='out' ? 'Output' : 'Step';
  $('#flow-info').innerHTML = `<span class="hm-info-k">${stage}</span><h3>${esc(n.label)}</h3><p>${esc(n.text)}</p>` + (n.tools ? `<p class="hm-info-tools"><span>Real tools</span>${esc(n.tools)}</p>` : '') +
    (n.go ? `<button type="button" class="link-arrow" id="flow-go">${esc(n.go[0])}${hIco('arrow')}</button>` : '');
  if(n.go) $('#flow-go').onclick = n.go[1];
  if(user) flowStop();
}
function flowCaption(){
  const D = flow.defs[flow.key], n = D.hops.length, clock = $('#flow-clock');
  if(flow.key==='design'){ const t = D.hops.slice(0, flow.i).reduce((s,h)=>s+(h[3]||0),0); clock.textContent = flow.i ? `${t} ms so far` : ''; }
  else clock.textContent = '';
  const h = D.hops[flow.i-1];
  const lab = id=> (D.nodes.find(x=>x.id===id)||{}).label || id;
  $('#flow-cap').innerHTML = flow.i===0 ? (flow.key==='design' ? `Demo: replays "${esc(D.title)}" from the URL shortener problem. Press Replay or click a box.` : 'Demo of how the parts connect. Press Replay or click a box.')
    : `<span class="mono">${flow.i} of ${n}</span> ${esc(lab(h[0]))}${h[0]!==h[1] ? ' → '+esc(lab(h[1])) : ''} <span class="hm-msg">${esc(h[2])}</span>`;
}
function flowStop(){ flow.run++; const t = $('#flow-wires .ftok'); if(t) t.classList.remove('on'); }
function flowPlay(){
  const D = flow.defs[flow.key], my = ++flow.run;
  flow.i = 0; flowWires(); document.querySelectorAll('#flow-nodes .hm-node').forEach(b=> b.classList.remove('done','act'));
  if(RM){ flow.i = D.hops.length; flowWires(); document.querySelectorAll('#flow-nodes .hm-node').forEach(b=> b.classList.add('done')); flowCaption(); flowInfo(D.hops[D.hops.length-1][1]); return; }
  const tok = $('#flow-wires .ftok');
  const markNode = id=>{ document.querySelectorAll('#flow-nodes .hm-node').forEach(b=> b.classList.toggle('act', b.dataset.id===id)); const b = $(`#flow-nodes [data-id="${id}"]`); if(b) b.classList.add('done'); };
  markNode(D.hops[0][0]);
  const hop = ()=>{
    if(my!==flow.run) return;
    if(flow.i >= D.hops.length){ tok.classList.remove('on'); markNode(D.hops[D.hops.length-1][1]); flowInfo(D.hops[D.hops.length-1][1]); return; }
    const [a,b] = D.hops[flow.i];
    const ep = a===b ? {d:'', rev:false} : edgePath(a,b);
    const path = document.createElementNS(SVGNS,'path'); path.setAttribute('d', ep.d);
    const len = a===b ? 0 : path.getTotalLength(), t0 = performance.now(), dur = a===b ? 500 : Math.max(520, Math.min(900, len*2.2));
    tok.classList.add('on');
    const tick = t=>{
      if(my!==flow.run) return;
      const k = Math.min(1, (t-t0)/dur), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2;
      if(len){ const p = path.getPointAtLength(len*(ep.rev ? 1-e : e)); tok.setAttribute('cx', p.x); tok.setAttribute('cy', p.y); }
      else { const B = nodeBox(a); tok.setAttribute('cx', B.x); tok.setAttribute('cy', B.y - B.h/2 - 6); }
      if(k<1) return requestAnimationFrame(tick);
      flow.i++; const w = $(`#flow-wires [data-k="${a<b?a+'|'+b:b+'|'+a}"]`); if(w) w.classList.add('lit');
      markNode(b); flowCaption(); setTimeout(hop, 260);
    };
    requestAnimationFrame(tick);
  };
  hop();
}
document.querySelectorAll('#flow-tabs [data-flow]').forEach(b=> b.onclick = ()=>{ flowStop(); flow.key = b.dataset.flow; flowRender(); flowPlay(); });
$('#flow-tabs').onkeydown = e=>{ if(e.key!=='ArrowRight' && e.key!=='ArrowLeft') return; e.preventDefault();
  const ks = [...document.querySelectorAll('#flow-tabs [data-flow]')].map(b=>b.dataset.flow), i = ks.indexOf(flow.key);
  flowStop(); flow.key = ks[(i + (e.key==='ArrowRight'?1:-1) + ks.length) % ks.length]; flowRender(); flowPlay(); $('#flow-tabs [aria-selected="true"]').focus(); };
$('#flow-play').onclick = ()=> flowPlay();

/* ---------------- predict card ---------------- */
document.querySelectorAll('#predict [data-a]').forEach(b=> b.onclick = ()=>{
  const right = b.dataset.a==='1';
  document.querySelectorAll('#predict [data-a]').forEach(x=>{ x.classList.remove('right','wrong'); x.setAttribute('aria-pressed', x===b); });
  b.classList.add(right ? 'right' : 'wrong'); if(!right) $('#predict [data-a="1"]').classList.add('right');
  $('#predict-why').textContent = right ? 'Right. trip = basket copies the arrow, not the list, so both names see "milk".'
    : 'Not quite. It prints [\'tea\', \'milk\']: trip = basket copies the arrow, not the list, so both names see "milk".';
});

/* ---------------- practice judge replay ---------------- */
const JUDGE = { mine:false };
function judgeCode(){
  const p = (PROBLEMS['25']||[]).find(x=>x.id==='two_sum');
  const src = p ? (JUDGE.mine ? p.solution : p.starter) : '';
  $('#judge-code').innerHTML = src.trimEnd().split('\n').map((l,i)=>`<span class="ln">${i+1}</span>${pyHi(l)}`).join('\n');
  $('#judge-swap').textContent = JUDGE.mine ? 'Back to the starter' : 'Use the solution';
}
function judgeRun(all){
  const p = (PROBLEMS['25']||[]).find(x=>x.id==='two_sum'); if(!p) return;
  const tests = all ? p.tests : p.tests.slice(0,2), ok = JUDGE.mine;
  const shown = tests.map((t,i)=> i<2 ? `<li class="${ok?'pass':'fail'}"><span class="hm-res">${ok?'Passed':'Failed'}</span><code>${esc(t.call)}</code><span class="hm-exp">expected ${esc(t.expect)}${ok?'':', yours None'}</span></li>` : '').join('');
  const hidden = tests.length - Math.min(2, tests.length);
  const n = ok ? tests.length : (all ? tests.filter(t=>t.expect==='None').length : 0);
  const head = ok && all ? `<p class="hm-verdict good">Accepted <span>${n} of ${tests.length} tests passed, including ${hidden} hidden</span></p>`
    : ok ? `<p class="hm-verdict good">Examples pass <span>${n} of ${tests.length}. Submit to run the hidden test too</span></p>`
    : `<p class="hm-verdict bad">Not right yet <span>${n} of ${tests.length} ${all?'tests':'examples'} passed. The body is still pass, so it gives back None</span></p>`;
  $('#judge-res').innerHTML = head + `<ul>${shown}</ul>`;
  $('#judge').dataset.state = ok ? 'pass' : 'fail';
}
$('#judge-swap').onclick = ()=>{ JUDGE.mine = !JUDGE.mine; judgeCode(); $('#judge-res').innerHTML = ''; $('#judge').dataset.state = 'idle'; };
$('#judge-run').onclick = ()=> judgeRun(false);
$('#judge-submit').onclick = ()=> judgeRun(true);

/* ---------------- System Design list and use cases ---------------- */
function sdListRender(){
  const ready = SD_CATALOG.filter(p=>SD_PROBLEMS[p.id]);
  $('#sd-count').textContent = ready.length + ' problems';
  $('#sd-list').innerHTML = ready.slice(0,7).map(p=>`<li><button type="button" data-sdh="${esc(p.id)}"><span class="t">${esc(p.title)}</span><span class="like">like ${esc(p.like||'')}</span><span class="lvl lv-${esc((p.level||'').toLowerCase())}">${esc(p.level||'')}</span></button></li>`).join('')
    + `<li class="more"><button type="button" data-sdh="">${ready.length-7} more, from chat to ride hailing${hIco('arrow')}</button></li>`;
  $('#sd-list').querySelectorAll('[data-sdh]').forEach(b=> b.onclick = ()=>{ setMode('design'); if(b.dataset.sdh) sdOpen(b.dataset.sdh); });
}
const USES = [
  {q:'I have never written a line of code', topics:['00','01','02','03','04'], how:'Start at the very first topic. Each lesson is a few lines you watch run, then one question.', go:['Start Python lesson 1', ()=> courseStart('py')]},
  {q:'My list changed and I don\'t know why', topics:['05','10'], how:'This is the lesson the hero shows. You see b = a draw a second arrow to the same list, then learn when and how to copy.', go:['Open "Why did both lists change?"', ()=>{ if(lang!=='py') setLang('py'); goLesson('alias'); }]},
  {q:'Classes and objects haven\'t clicked yet', topics:['12','13','14','15','16'], how:'The OOP core draws every object, its class and the methods it inherits, so self and inheritance become boxes and arrows you can step through.', go:['Open Classes and objects', ()=>{ if(lang!=='py') setLang('py'); goLesson(BUILT.py['12'][0]); }]},
  {q:'I have a coding interview coming up', topics:['25','26','27','28'], how:'The Senior level covers searching, sorting, data structures and dynamic programming, and each one has problems checked against hidden tests.', go:['Try Two sum', ()=>{ if(lang!=='py') setLang('py'); openProblem('two_sum'); }]},
  {q:'I have a system design interview', sd:true, how:'Watch requests move through each architecture, run it yourself under load, then rehearse the interview with requirements, API, deep dives and a time plan.', go:['Start with the URL shortener', ()=>{ setMode('design'); sdOpen('url-shortener'); }]}
];
const use = { i:0 };
function useRender(){
  const C = Object.fromEntries(CURRICULUM.py.map(t=>[t.n,t]));
  $('#use-tabs').innerHTML = USES.map((u,i)=>`<button role="tab" type="button" aria-selected="${i===use.i}" tabindex="${i===use.i?0:-1}" data-u="${i}" id="use-${i}" aria-controls="use-panel">${esc(u.q)}</button>`).join('');
  $('#use-tabs').querySelectorAll('[data-u]').forEach(b=> b.onclick = ()=>{ use.i = +b.dataset.u; useRender(); });
  $('#use-tabs').onkeydown = e=>{ const d = {ArrowDown:1, ArrowRight:1, ArrowUp:-1, ArrowLeft:-1}[e.key]; if(!d) return; e.preventDefault(); use.i = (use.i + d + USES.length) % USES.length; useRender(); $('#use-'+use.i).focus(); };
  const u = USES[use.i]; $('#use-panel').setAttribute('aria-labelledby', 'use-'+use.i);
  let route, outcome;
  if(u.sd){
    const ready = SD_CATALOG.filter(p=>SD_PROBLEMS[p.id]);
    route = ready.slice(0,4).map(p=>`<li><span class="mono">${esc(p.level)}</span>${esc(p.title)}</li>`).join('');
    outcome = `${ready.length} problems, each with a step-through simulation, a playground and an interview walkthrough.`;
  } else {
    const ids = u.topics.flatMap(n=>BUILT.py[n]||[]), np = u.topics.reduce((c,n)=>c+problemCount(n),0);
    route = u.topics.map(n=>`<li><span class="mono">${n}</span>${esc(C[n] ? C[n].t : '')}</li>`).join('');
    outcome = `${ids.length} lessons and ${np} checked problems on this route.`;
  }
  $('#use-panel').innerHTML = `<p class="hm-use-how">${esc(u.how)}</p><ol class="hm-route">${route}</ol><p class="hm-use-out">${esc(outcome)}</p><button type="button" class="btn-primary" id="use-go">${esc(u.go[0])}${hIco('arrow')}</button>`;
  $('#use-go').onclick = u.go[1];
}

/* ---------------- stats (counted from the content) ---------------- */
function statsRender(){
  const nLessons = ALL_LESSONS[lang].length, nTopics = CURRICULUM[lang].filter(t=>(BUILT[lang][t.n]||[]).length).length;
  const nProb = Object.values(PROBLEMS).reduce((c,ps)=>c+ps.length,0);
  const nSd = SD_CATALOG.filter(p=>SD_PROBLEMS[p.id]).length;
  const nPred = 3 + Object.values(TL_LESSONS).reduce((n,l)=>n + (l.predict ? 1 : 0) + (l.variants||[]).length + (l.check ? 1 : 0), 0);
  const nSolved = Object.values(PROBLEMS).flat().filter(p=>isSolved(p.id)).length, won = ALL_LESSONS[lang].filter(id=>hasTrophy(lang,id)).length;
  const stats = Auth.user ? [[won,'trophies earned'],[nSolved,'problems solved'],[nLessons, L[lang].name+' lessons'],[nSd,'System Design problems']]
    : [[ALL_LESSONS.py.length,'Python lessons in '+CURRICULUM.py.filter(t=>(BUILT.py[t.n]||[]).length).length+' topics'],[nProb,'practice problems with tests'],[nPred,'predictions to make'],[nSd,'System Design problems']];
  void nTopics;
  $('#home-stats').innerHTML = stats.map(([n,t])=>`<div class="stat"><b data-n="${n}">${n}</b><span>${esc(t)}</span></div>`).join('');
  $('#home-stats').querySelectorAll('b[data-n]').forEach(b=> countUp(b, +b.dataset.n));
}

/* ---------------- reveal on scroll: one short rise per block, once ---------------- */
function homeReveal(){
  const els = document.querySelectorAll('#home .reveal:not(.in)');
  if(RM || !('IntersectionObserver' in window)){ els.forEach(e=>e.classList.add('in')); return; }
  const io = new IntersectionObserver(es=> es.forEach(e=>{ if(!e.isIntersecting) return; e.target.classList.add('in'); io.unobserve(e.target);
    if(e.target.id==='flow' && !flow.played){ flow.played = true; flowPlay(); } }), {rootMargin:'0px 0px -12% 0px'});
  els.forEach(e=> io.observe(e));
}

function homeRefresh(){
  if(!homeReady) return;
  statsRender(); useRender();
  requestAnimationFrame(()=>{ flowLayout(); demoLink(); });
  hsdKick();
}
function homeInit(){
  document.querySelectorAll('#home .hm-head, #home .hm-feat, #home .hm-steps, #home .hm-uses, #home .levels, #home .stats, #home .books, #flow, #home .hm-final-in').forEach(e=> e.classList.add('reveal'));
  doorsStart(); finalArt();
  demoRender(); demoShow(1);
  if('IntersectionObserver' in window){
    const io = new IntersectionObserver(es=>{ demo.visible = es.some(e=>e.isIntersecting); hsdKick(); }, {threshold:.25});
    io.observe($('#demo'));
  } else demo.visible = true;
  setInterval(demoTick, 2400);
  flowRender(); judgeCode(); judgeRun(false); sdListRender(); homeReveal();
  let rt = 0; window.addEventListener('resize', ()=>{ clearTimeout(rt); rt = setTimeout(()=>{ if(mode!=='home') return; flowLayout(); demoLink(); if(innerWidth >= 820) closeMenu(); if(hsd.drawn && hsd.narrow !== hsdNarrow()){ hsd.drawn = false; if(demo.d < 0) hsdScene(hsd.scene || 1); } }, 120); });
  if('fonts' in document) document.fonts.ready.then(()=>{ if(mode==='home'){ flowLayout(); demoLink(); } });
}
homeReady = true;
homeInit();
if(mode==='home') homeRefresh();
