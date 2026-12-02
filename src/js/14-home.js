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
$('#feat-lessons').onclick = ()=>{ if(lang!=='py') setLang('py'); goLesson(firstLesson('py')); };
$('#feat-practice').onclick = ()=>{ if(lang!=='py') setLang('py'); setMode('practice'); };
$('#feat-design').onclick = ()=> setMode('design');
document.querySelectorAll('#map-lang [data-lang]').forEach(b=> b.onclick = ()=> setLang(b.dataset.lang));

/* ---------------- hero stage: names wired to objects ---------------- */
/* Each program lists its lines, the drawing (each part appears at step `at`, and is marked as just changed at step `hot`)
   and one step per line with the sentence the lesson player would say and the part the running line points at. */
const DEMOS = [
  { file:'aliasing.py', lines:['a = [1, 2]','b = a','b.append(3)'],
    parts:[
      {k:'name', id:'a', x:16, y:56, t:'a', at:1},
      {k:'cells', id:'L', x:196, y:104, vals:[['1',1],['2',1],['3',3]], at:1},
      {k:'wire', d:'M88,76 C140,76 150,118 192,122', at:1},
      {k:'name', id:'b', x:16, y:168, t:'b', at:2, hot:2},
      {k:'wire', d:'M88,188 C140,188 150,142 192,138', at:2, hot:2}],
    steps:[{line:[1], to:'a', say:'Python builds a list holding 1 and 2, and the name a points at it.'},
           {line:[2], to:'b', say:'b now points at the same list as a. No copy is made.'},
           {line:[3], to:'b', say:'Python follows b to the list and adds 3. a sees it too, because it is the same list.'}] },
  { file:'copying.py', lines:['a = [1, 2]','b = a.copy()','b.append(3)'],
    parts:[
      {k:'name', id:'a', x:16, y:44, t:'a', at:1},
      {k:'cells', id:'A', x:196, y:42, vals:[['1',1],['2',1]], at:1},
      {k:'wire', d:'M88,64 C130,64 150,64 192,64', at:1},
      {k:'name', id:'b', x:16, y:172, t:'b', at:2, hot:2},
      {k:'cells', id:'B', x:196, y:170, vals:[['1',2],['2',2],['3',3]], at:2},
      {k:'wire', d:'M88,192 C130,192 150,192 192,192', at:2, hot:2}],
    steps:[{line:[1], to:'a', say:'Python builds a list holding 1 and 2, and a points at it.'},
           {line:[2], to:'b', say:'copy() builds a second list with the same values. b points at the new one.'},
           {line:[3], to:'b', say:'Only b\'s list grows. a still shows [1, 2], because they are separate lists now.'}] },
  { file:'counter.py', lines:['class Counter:','    count = 0','c = Counter()','c.count += 1'],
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
           {line:[4], to:'c', say:'c.count += 1 reads 0 from the class, then stores 1 on the object itself. Counter.count is still 0.'}] }
];
/* The first tab shows real screenshots of the System Design simulation (assets/home, day and dark versions, taken from the live player). */
const SHOTS = [
  {img:'sim', alt:'URL shortener simulation: the URL database answers the redirect service with the long URL', say:'Watch a request: Sam opens short.ly/4c92, the cache misses, and the URL database answers the redirect service. 49 ms so far.'},
  {img:'play', alt:'Run it yourself playground: servers per box, how busy each one is, and requests moving between them', say:'Run it yourself: drag the traffic up, add servers, turn the cache off or kill a server, and watch which box gets busy first.'},
  {img:'deep', alt:'Interview walkthrough: deep dive questions where you pick an approach before the answers open', say:'Rehearse the interview: for each deep dive you pick an approach first, then see whether it is weak, good or strong.'}];
const SHOT_LABEL = ['Watch a request','Run it yourself','Interview walkthrough'];
const demo = { d:-1, k:1, auto:null, seen:false };
function shotHtml(i){ const s = SHOTS[i];
  return ['light','dark'].map(t=>`<img class="hm-shot-img t-${t}" src="assets/home/sd-${s.img}-${t}.webp" width="1570" height="872" alt="${esc(s.alt)}" loading="lazy" decoding="async">`).join(''); }
function demoSvg(D){
  let s = `<defs><marker id="hm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="hm-ah"/></marker></defs>`;
  s += `<text class="hm-zone" x="16" y="18">Names</text><text class="hm-zone" x="196" y="18">Objects</text>`;
  D.parts.forEach((p,i)=>{
    const a = `data-at="${p.at}" data-hot="${p.hot||0}" id="dp-${p.id||i}"`;
    if(p.k==='name'){ const w = p.w||72; s += `<g class="p-name" ${a}><rect x="${p.x}" y="${p.y}" width="${w}" height="40" rx="8"/><text x="${p.x+w/2}" y="${p.y+25}">${esc(p.t)}</text></g>`; }
    else if(p.k==='cells'){ s += `<g class="p-obj" ${a}>` + p.vals.map(([v,at],j)=>`<g class="p-cell" data-at="${at}" data-hot="${at>p.at?at:0}"><rect x="${p.x+j*52}" y="${p.y+0}" width="48" height="44" rx="8"/><text x="${p.x+j*52+24}" y="${p.y+28}">${esc(v)}</text><text class="p-idx" x="${p.x+j*52+24}" y="${p.y+62}">${j}</text></g>`).join('') + `</g>`; }
    else if(p.k==='box'){ const h = 32 + p.rows.length*32; s += `<g class="p-box" ${a}><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${h}" rx="10"/><text class="p-title" x="${p.x+12}" y="${p.y+21}">${esc(p.title)}</text><path class="p-rule" d="M${p.x},${p.y+32}h${p.w}"/>` +
      p.rows.map(([n,v,at],j)=>`<g class="p-row" data-at="${at}" data-hot="${at>p.at?at:0}"><text class="p-key" x="${p.x+12}" y="${p.y+53+j*32}">${esc(n)}</text><rect class="p-val" x="${p.x+p.w-60}" y="${p.y+38+j*32}" width="48" height="22" rx="5"/><text x="${p.x+p.w-36}" y="${p.y+53+j*32}">${esc(v)}</text></g>`).join('') + `</g>`; }
    else if(p.k==='wire'){ s += `<g class="p-wire${p.dash?' dash':''}" ${a}><path d="${p.d}" pathLength="1" marker-end="url(#hm-arrow)"/>${p.tag?`<text class="p-tag" x="${p.tx}" y="${p.ty}">${esc(p.tag)}</text>`:''}</g>`; }
  });
  return s;
}
function demoRender(){
  const tabs = [['System Design',-1], ...DEMOS.map((x,i)=>[x.file,i])];
  $('#demo-files').innerHTML = tabs.map(([t,i])=>`<button role="tab" type="button" aria-selected="${i===demo.d}" tabindex="${i===demo.d?0:-1}" data-d="${i}"${i<0?' class="is-sd"':''}>${esc(t)}</button>`).join('');
  $('#demo').classList.toggle('is-shot', demo.d < 0);
  $('#demo-tag').textContent = demo.d < 0 ? 'Screenshots from the URL shortener problem' : 'Demo of the lesson player';
  $('#demo-files').querySelectorAll('[data-d]').forEach(b=> b.onclick = ()=>{ demoStop(); demo.d = +b.dataset.d; demoRender(); demoShow(1); });
  $('#demo-files').onkeydown = e=>{ if(e.key!=='ArrowRight' && e.key!=='ArrowLeft') return; e.preventDefault(); demoStop();
    demo.d = ((demo.d + 1 + (e.key==='ArrowRight'?1:-1) + DEMOS.length + 1) % (DEMOS.length + 1)) - 1; demoRender(); demoShow(1); $('#demo-files [aria-selected="true"]').focus(); };
  if(demo.d < 0){ $('#demo-link path').setAttribute('d',''); return; }
  const D = DEMOS[demo.d];
  $('#demo-code').innerHTML = D.lines.map((l,i)=>`<div class="hm-line" data-l="${i+1}"><span class="n">${i+1}</span><code>${pyHi(l)}</code></div>`).join('');
  const svg = $('#demo-svg'); svg.innerHTML = demoSvg(D);
  svg.setAttribute('aria-label', 'Memory diagram for '+D.file);
}
function pyHi(l){ return esc(l).replace(/\b(class|def|return|for|in|if)\b/g,'<span class="k">$1</span>').replace(/\b(\d+)\b/g,'<span class="v">$1</span>').replace(/(\.\w+)(\()/g,'<span class="f">$1</span>$2'); }
function demoShow(k){
  if(demo.d < 0){
    const n = SHOTS.length; demo.k = Math.max(1, Math.min(n, k));
    $('#demo-shot').innerHTML = shotHtml(demo.k-1);
    $('#demo-say').textContent = SHOTS[demo.k-1].say;
    $('#demo-count').textContent = `${demo.k} of ${n}`;
    $('#demo-back').disabled = demo.k===1;
    $('#demo-next').textContent = demo.k<n ? 'Next: '+SHOT_LABEL[demo.k] : 'Open the URL shortener';
    return;
  }
  const D = DEMOS[demo.d], n = D.steps.length; demo.k = Math.max(1, Math.min(n, k));
  const st = D.steps[demo.k-1];
  $('#demo').dataset.step = demo.k;
  document.querySelectorAll('#demo-svg [data-at]').forEach(g=>{ g.classList.toggle('on', +g.dataset.at <= demo.k); g.classList.toggle('hot', +g.dataset.hot === demo.k); });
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
  const body = $('#demo .hm-stage-body'), D = DEMOS[demo.d], st = D.steps[demo.k-1];
  const line = $('#demo-code .hm-line.cur'), target = $('#dp-'+st.to);
  if(!line || !target || innerWidth < 900){ path.setAttribute('d',''); return; }
  const B = body.getBoundingClientRect(), C = $('#demo-code').getBoundingClientRect(), Lr = line.getBoundingClientRect(), T = target.getBoundingClientRect();
  link.setAttribute('viewBox', `0 0 ${B.width} ${B.height}`);
  const x1 = C.right - B.left - 12, y1 = Lr.top - B.top + Lr.height/2, x2 = T.left - B.left - 4, y2 = T.top - B.top + Math.min(T.height/2, 22);
  const mx = (x1 + x2)/2;
  path.setAttribute('d', `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
  path.classList.remove('draw'); void path.getBBox(); path.classList.add('draw');
}
function demoStop(){ if(demo.auto){ clearInterval(demo.auto); demo.auto = null; } }
$('#demo-next').onclick = ()=>{ demoStop();
  if(demo.d < 0){ if(demo.k < SHOTS.length) return demoShow(demo.k+1); setMode('design'); sdOpen('url-shortener', 1); return; }
  const n = DEMOS[demo.d].steps.length; demoShow(demo.k<n ? demo.k+1 : 1); };
$('#demo-back').onclick = ()=>{ demoStop(); demoShow(demo.k-1); };

/* ---------------- workflow canvas ---------------- */
/* Boxes sit on a grid (c = column, r = row) on wide screens and in one column (by order) on phones.
   `hops` is the story: the token travels from box to box with a caption, and each box can be clicked for details. */
function sdTimeFor(id, st){ const keep = sd.id; sd.id = id; try{ return sdTime(st); } finally { sd.id = keep; } }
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
  {q:'I have never written a line of code', topics:['00','01','02','03','04'], how:'Start at the very first topic. Each lesson is a few lines you watch run, then one question.', go:['Start at topic 00', ()=>{ if(lang!=='py') setLang('py'); goLesson(firstLesson('py')); }]},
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
}
function homeInit(){
  document.querySelectorAll('#home .hm-head, #home .hm-feat, #home .hm-steps, #home .hm-uses, #home .levels, #home .stats, #home .books, #flow, #home .hm-final-in').forEach(e=> e.classList.add('reveal'));
  demoRender(); demoShow(1);
  if(!RM && 'IntersectionObserver' in window){
    const io = new IntersectionObserver(es=>{ if(!es.some(e=>e.isIntersecting) || demo.seen) return; demo.seen = true; io.disconnect();
      setTimeout(()=>{ if(demo.k!==1 || demo.d!==0) return; demo.auto = setInterval(()=>{ if(demo.k >= DEMOS[demo.d].steps.length) return demoStop(); demoShow(demo.k+1); }, 2200); }, 900); });
    io.observe($('#demo'));
  }
  flowRender(); judgeCode(); judgeRun(false); sdListRender(); homeReveal();
  let rt = 0; window.addEventListener('resize', ()=>{ clearTimeout(rt); rt = setTimeout(()=>{ if(mode!=='home') return; flowLayout(); demoLink(); if(innerWidth >= 820) closeMenu(); }, 120); });
  if('fonts' in document) document.fonts.ready.then(()=>{ if(mode==='home'){ flowLayout(); demoLink(); } });
}
homeReady = true;
homeInit();
if(mode==='home') homeRefresh();
