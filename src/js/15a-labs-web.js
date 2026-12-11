/* 15a-labs-web.js: shared pieces for labs, and the labs for "How the web works" and "Storing data". */
/* 5,800 / 1.2 million / 3.4 billion */
import { esc } from './00-core.js';
import { sdFmt } from './12-design.js';
import { LABS, labMs, labSeg } from './15-labs.js';
export function labBig(v){
  const a = Math.abs(v);
  if(a >= 1e12) return (Math.round(v/1e11)/10).toLocaleString('en')+' trillion';
  if(a >= 1e9) return (Math.round(v/1e8)/10).toLocaleString('en')+' billion';
  if(a >= 1e6) return (Math.round(v/1e5)/10).toLocaleString('en')+' million';
  if(a >= 100) return Math.round(v).toLocaleString('en');
  if(a >= 10) return (Math.round(v*10)/10).toLocaleString('en');
  return (Math.round(v*100)/100).toLocaleString('en');
}
export function labBytes(b){
  const u = ['B','KB','MB','GB','TB','PB','EB']; let i = 0;
  while(b >= 1000 && i < u.length-1){ b /= 1000; i++; }
  return (b >= 100 ? Math.round(b) : Math.round(b*10)/10).toLocaleString('en')+' '+u[i];
}
/* horizontal bars: rows of [name, value, max, colour, label, note]; colour is ref, good, bad, mute or a wf- kind */
export function labBars(rows, title){
  return `<div class="lx-bars">${title ? `<div class="lx-h">${title}</div>` : ''}${rows.map(([name, v, max, c, label, note])=>`<div class="lx-row"><span class="lx-name">${esc(name)}${note ? `<small>${esc(note)}</small>` : ''}</span><span class="lx-track"><i class="${(c||'ref').startsWith('wf-') ? c : 'lx-'+(c||'ref')}" style="width:${max ? Math.max(v ? 1 : 0, Math.min(100, v/max*100)) : 0}%"></i><b>${esc(label)}</b></span></div>`).join('')}</div>`;
}
/* the working of an estimate: [what, the sum, the answer] */
export function labSheet(rows, title){
  return `<div class="lx-sheet">${title ? `<div class="lx-h">${title}</div>` : ''}${rows.map(([what, sum, ans, c])=>`<div class="lx-line${c ? ' '+c : ''}"><span>${esc(what)}</span><code>${esc(sum)}</code><b>${esc(ans)}</b></div>`).join('')}</div>`;
}
/* a tile per thing (server, shard, partition): [title, sub, fill 0..1, colour, foot] */
export function labTiles(tiles, cols){
  return `<div class="lx-tiles" style="--cols:${cols||'auto-fill'}">${tiles.map(([t, sub, fill, c, foot])=>`<div class="lx-tile lx-t-${c||'ok'}"><div class="lx-meter"><i style="height:${Math.round(Math.max(0, Math.min(1, fill))*100)}%"></i></div><b>${esc(t)}</b><span>${esc(sub)}</span>${foot ? `<em>${esc(foot)}</em>` : ''}</div>`).join('')}</div>`;
}
export const labMsF = ms => ms < 10 ? (Math.round(ms*10)/10)+' ms' : labMs(ms);   /* 0.6 ms, 4.2 ms, 120 ms, 1.40 s */
export const labBtn = (act, text, on = true, main = false)=> `<button type="button" class="btn${main ? ' primary' : ''}" data-lab-act="${act}" ${on ? '' : 'disabled'}>${esc(text)}</button>`;
export const labBtns = (label, html)=> `<div class="lab-grp"><span class="lab-grp-h">${esc(label)}</span><div class="pl-btns">${html}</div></div>`;
export const labRange = (key, label, min, max, step, v, out)=> `<div class="lab-grp lab-wide"><span class="lab-grp-h">${esc(label)}</span><label class="pl-rps"><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-lab-range="${key}" aria-label="${esc(label)}"><b data-lab-out="${key}">${esc(out)}</b></label></div>`;

Object.assign(LABS, {
/* ---------- HTTP and APIs: build a request, read the reply ---------- */
http: {
  intro: 'Build a request to the shop\'s products API: pick the method, the path, who you are and what you send. Press **Send** and read the status code that comes back. Each reply also says whether it can be cached and whether it is safe to send again.',
  init: ()=>({method:'GET', path:'/products/42', auth:'none', body:'valid', etag:'no', sent:[], seen:{}, posts:0, next:43}),
  controls: S=> labSeg('method','Method',[['GET','GET'],['POST','POST'],['PUT','PUT'],['DELETE','DELETE']],S.method)
    + labSeg('path','Path',[['/products','/products'],['/products/42','/products/42'],['/products/999','/products/999']],S.path)
    + labSeg('auth','Who you are',[['none','No token'],['user','Logged-in shopper'],['admin','Shop admin']],S.auth)
    + (S.method==='POST' || S.method==='PUT' ? labSeg('body','Body',[['valid','Valid JSON'],['bad','Price is missing']],S.body) : '')
    + (S.method==='GET' ? labSeg('etag','Already have a copy?',[['no','No'],['yes','Yes, send its ETag']],S.etag) : '')
    + labBtns('Send it', labBtn('send','Send', true, true)+labBtn('clear','Clear history', S.sent.length>0)),
  act: {
    send(S){ const R = LABS.http.reply(S); S.sent.unshift({line:`${S.method} ${S.path}`, code:R.code, text:R.text});
      if(S.sent.length > 5) S.sent.pop(); S.seen[R.code] = 1; if(R.code===201){ S.posts++; S.next++; } },
    clear(S){ S.sent = []; },
  },
  reply(S){
    const m = S.method, p = S.path, one = p !== '/products', write = m !== 'GET';
    const R = (code, text, why, hops)=>({code, text, why, hops});
    const allowed = one ? ['GET','PUT','DELETE'] : ['GET','POST'];
    if(!allowed.includes(m)) return R(405, 'Method Not Allowed', `${m} is not offered on ${p}. ${one ? 'You create into the collection, /products.' : 'You change or delete one product, not the whole list.'}`, ['gw']);
    if(write && S.auth==='none') return R(401, 'Unauthorized', 'Changing products needs a token. 401 means `we do not know who you are`.', ['gw','auth']);
    if(write && S.auth==='user') return R(403, 'Forbidden', 'We know who you are, but shoppers may not change products. 403 means `we know you, and the answer is no`.', ['gw','auth']);
    if(p==='/products/999') return R(404, 'Not Found', 'There is no product 999. The request was fine; the thing is not there.', write ? ['gw','auth','svc','db'] : ['gw','svc','db']);
    if((m==='POST' || m==='PUT') && S.body==='bad') return R(400, 'Bad Request', 'The body is missing the price. 4xx codes mean the caller must fix the request; sending it again unchanged will not help.', ['gw','auth','svc']);
    if(m==='GET' && one && S.etag==='yes') return R(304, 'Not Modified', 'Your copy is still current, so the reply has no body. The app uses the copy it already has.', ['gw','svc','db']);
    if(m==='GET') return R(200, 'OK', one ? 'Here is product 42 as JSON, with an ETag so you can ask `has it changed?` next time.' : 'Here is the first page of products, with a link to the next page.', ['gw','svc','db']);
    if(m==='POST') return R(201, 'Created', `A new product was made at /products/${S.next}. Send the same POST again and you get another new product.`, ['gw','auth','svc','db']);
    if(m==='PUT') return R(200, 'OK', 'Product 42 now holds exactly the body you sent. Sending the same PUT again leaves it the same.', ['gw','auth','svc','db']);
    return R(204, 'No Content', 'Product 42 is deleted. A second DELETE finds nothing to delete, but the end state is the same.', ['gw','auth','svc','db']);
  },
  model(S){
    const R = this.reply(S), ms = {gw:21, auth:3, svc:4, db:4};
    const t = R.hops.reduce((a,h)=>a+ms[h], 0) + (R.code===200 && S.path==='/products' ? 6 : R.code===200 ? 2 : 0);
    return {...R, ms:t, safe:S.method==='GET', idem:S.method!=='POST', cache:S.method==='GET' && (R.code===200 || R.code===304)};
  },
  view(S, M){
    const cls = M.code < 300 ? 'ok' : M.code < 400 ? 'mid' : 'err';
    const hdr = [S.auth!=='none' && `Authorization: Bearer ${S.auth==='admin' ? 'eyJ…admin' : 'eyJ…shopper'}`, S.method==='GET' && S.etag==='yes' && 'If-None-Match: "v7"', (S.method==='POST' || S.method==='PUT') && 'Content-Type: application/json'].filter(Boolean);
    const body = (S.method==='POST' || S.method==='PUT') ? (S.body==='valid' ? '{"name": "Lamp", "price": 2900}' : '{"name": "Lamp"}') : '';
    const rbody = {200: S.path==='/products' ? '{"items": [ …20 products ], "next": "/products?after=20"}' : '{"id": 42, "name": "Lamp", "price": 2900}', 201: `{"id": ${S.next}, "name": "Lamp", "price": 2900}`, 400: '{"error": "price is required"}', 401: '{"error": "missing token"}', 403: '{"error": "admins only"}', 404: '{"error": "no product 999"}', 405: '{"error": "method not allowed"}'}[M.code] || '';
    const rh = [M.code===201 && `Location: /products/${S.next}`, (M.code===200 || M.code===304) && S.method==='GET' && 'ETag: "v7"', M.code===200 && S.method==='GET' && 'Cache-Control: max-age=60', M.code===405 && `Allow: ${S.path==='/products' ? 'GET, POST' : 'GET, PUT, DELETE'}`].filter(Boolean);
    const names = {gw:'Gateway', auth:'Auth', svc:'Products', db:'Database'};
    return `<div class="lx-http">
      <div class="lx-wire"><div class="lx-wire-h">Request</div><pre><b>${esc(S.method)} ${esc(S.path)}</b> HTTP/1.1
Host: api.shop.example${hdr.map(h=>'\n'+esc(h)).join('')}${body ? '\n\n'+esc(body) : ''}</pre></div>
      <div class="lx-wire lx-${cls}"><div class="lx-wire-h">Reply <span>${M.code} ${esc(M.text)}</span></div><pre><b>HTTP/1.1 ${M.code} ${esc(M.text)}</b>${rh.map(h=>'\n'+esc(h)).join('')}${rbody ? '\n\n'+esc(rbody) : ''}</pre></div>
      <div class="lx-hops">Went through: ${M.hops.map(h=>`<span>${names[h]}</span>`).join('<i>→</i>')} <em>${labMs(M.ms)} inside the data centre</em></div>
      ${S.sent.length ? `<ol class="lx-log">${S.sent.map(x=>`<li><code>${esc(x.line)}</code><b class="lx-c${String(x.code)[0]}">${x.code} ${esc(x.text)}</b></li>`).join('')}</ol>` : ''}</div>`;
  },
  nums: (S, M)=>[['Status', `${M.code} ${M.text}`, M.code<300?'good':M.code>=400?'bad':''], ['Safe (reads only)', M.safe ? 'yes' : 'no'], ['Safe to send twice', M.idem ? 'yes' : 'no, makes a copy', M.idem?'':'bad'], ['Can be cached', M.cache ? 'yes' : 'no']],
  say: (S, M)=> M.why,
  goals: [
    {text:'Create a new product and get **201 Created**.', test:S=> S.seen[201], win:'POST to the collection creates; the reply\'s Location header says where the new thing lives.'},
    {text:'Ask for something that does not exist and get **404**.', test:S=> S.seen[404], win:'4xx means the caller must change something. 5xx would mean the server broke.'},
    {text:'Get turned away both ways: **401** (who are you?) and **403** (not allowed).', test:S=> S.seen[401] && S.seen[403], win:'401 is about identity, 403 is about permission.'},
    {text:'Save a download with **304 Not Modified**.', test:S=> S.seen[304], win:'ETags let a client re-check a copy for the price of a tiny reply.'},
    {text:'Send the same create twice and end up with **two** products.', test:S=> S.posts>=2, win:'POST is not idempotent. Real APIs add an Idempotency-Key header so a retry does not create a copy.'},
  ],
},

/* ---------- Latency and estimates: back-of-the-envelope maths ---------- */
estimate: {
  intro: 'Size an app before you design it. Pick how many people use it and what they do, and watch the working turn into requests a second, servers and storage. These are the sums interviewers expect you to do out loud.',
  init: ()=>({dau:10e6, acts:10, ratio:10, size:2000, peak:3}),
  fmt: {acts: v=> v+' writes per user a day'},
  controls(S){ return labSeg('dau','People a day',[[1e6,'1 million'],[10e6,'10 million'],[100e6,'100 million'],[500e6,'500 million']],S.dau)
    + labRange('acts','Writes per person a day (posts, likes, messages)', 1, 50, 1, S.acts, this.fmt.acts(S.acts))
    + labSeg('ratio','Reads for every write',[[1,'1 (chat)'],[10,'10'],[100,'100 (feeds)']],S.ratio)
    + labSeg('size','Size of one write',[[200,'200 B (a short post)'],[2000,'2 KB (a post with data)'],[200000,'200 KB (a photo)'],[5e6,'5 MB (a short video)']],S.size)
    + labSeg('peak','Busiest hour vs average',[[2,'2×'],[3,'3×'],[5,'5×']],S.peak); },
  model(S){
    const wDay = S.dau*S.acts, w = wDay/86400, r = w*S.ratio, avg = w + r, peak = avg*S.peak;
    const servers = Math.max(1, Math.ceil(peak/2000 * 1.3));            /* ~2,000 simple requests a second each, 30% headroom */
    const year = wDay*S.size*365, kept = year*3, out = r*S.peak*S.size;  /* 3 copies of everything; bytes a second at peak */
    return {wDay, w, r, avg, peak, servers, year, kept, out};
  },
  view(S, M){
    const sheet = labSheet([
      ['Writes a day', `${labBig(S.dau)} people × ${S.acts}`, labBig(M.wDay)],
      ['Writes a second', `${labBig(M.wDay)} ÷ 86,400 s`, labBig(M.w)+' / s'],
      ['Reads a second', `${labBig(M.w)} × ${S.ratio}`, labBig(M.r)+' / s'],
      ['At the busiest hour', `${labBig(M.avg)} × ${S.peak}`, labBig(M.peak)+' / s', 'lx-key'],
      ['App servers', `${labBig(M.peak)} ÷ 2,000 each, + 30% spare`, labBig(M.servers), 'lx-key'],
      ['New data a year', `${labBig(M.wDay)} × ${labBytes(S.size)} × 365`, labBytes(M.year)],
      ['Kept as 3 copies', `${labBytes(M.year)} × 3`, labBytes(M.kept), 'lx-key'],
      ['Data sent out at peak', `${labBig(M.r*S.peak)} reads × ${labBytes(S.size)}`, labBytes(M.out)+'/s'],
    ], 'The working');
    const ladder = [['Read from memory', 0.0001, 'mem', '100 ns'], ['Read from a fast SSD', 0.1, 'disk', '100 µs'], ['Redis in the same data centre', 0.5, 'mem', '0.5 ms'], ['Indexed database read', 5, 'disk', '5 ms'], ['Read from object storage', 30, 'disk', '30 ms'], ['Round trip across a continent', 40, 'net', '40 ms'], ['Round trip London to Sydney', 270, 'net', '270 ms']];
    const lg = v=> (Math.log10(v) + 4.2) / (Math.log10(300) + 4.2) * 300;   /* a log scale: each step is ten times slower */
    return `<div class="lx-est">${sheet}${labBars(ladder.map(([n, v, k, l])=>[n, lg(v), 300, 'wf-'+k, l]), 'The latency ladder (each step is about 10 times the one before)')}</div>`;
  },
  nums: (S, M)=>[['Peak requests', labBig(M.peak)+' / s', M.peak>100000?'bad':''], ['App servers', labBig(M.servers)], ['Storage a year (3 copies)', labBytes(M.kept), M.kept>1e15?'bad':''], ['Shape', S.ratio>=10 ? 'read heavy' : 'reads = writes']],
  say(S, M){
    const tips = [];
    if(S.size>=200000) tips.push('Media dominates storage: files go to **object storage** and a **CDN**, and only their links go in the database.');
    if(S.ratio>=100) tips.push('Reads outnumber writes 100 to 1, so a **cache** in front of the database does most of the work.');
    if(M.peak>100000) tips.push('Over 100,000 requests a second: one database will not take it; plan for **replicas and sharding**.');
    return `**${labBig(S.dau)}** people doing **${S.acts}** writes a day is only **${labBig(M.w)}** writes a second on average, because a day has 86,400 seconds. ${tips[0] || 'Round freely: 86,400 is about 100,000, and that is close enough for a design.'}`;
  },
  goals: [
    {text:'Show that **1 million** people doing **10** writes a day is only about **115** writes a second.', test:(S,M)=> S.dau===1e6 && S.acts===10, win:'Divide a daily count by 100,000 for a quick per-second number.'},
    {text:'Find an app that needs **more than 100** app servers at its busiest hour.', test:(S,M)=> M.servers>100, win:'Peak, not average, decides how many servers you need.'},
    {text:'Find an app that keeps more than **1 PB** a year.', test:(S,M)=> M.kept>=1e15, win:'Photos and video are why object storage exists: databases are for small rows.'},
    {text:'With **100 million** people, keep the peak under **20,000** requests a second.', test:(S,M)=> S.dau===100e6 && M.peak<20000, win:'What each user does matters as much as how many users there are.'},
  ],
},

/* ---------- SQL and NoSQL: match each kind of data to a store ---------- */
dbpick: {
  intro: 'Six kinds of data from a real app. For each one, pick a store and see how well it fits each need, from **✓✓** (built for it) to **✗** (fights you). Find a strong home for every one.',
  stores: {
    sql:   {name:'Relational', ex:'PostgreSQL', ms:'1–5 ms', can:{txn:2, join:2, flex:1, key:1, writes:0, hops:1, time:1, ttl:0, rollup:1}},
    kv:    {name:'Key-value', ex:'Redis', ms:'~1 ms', can:{txn:0, join:0, flex:1, key:2, writes:2, hops:0, time:0, ttl:2, rollup:0}},
    doc:   {name:'Document', ex:'MongoDB', ms:'1–5 ms', can:{txn:1, join:1, flex:2, key:2, writes:1, hops:0, time:1, ttl:1, rollup:1}},
    wide:  {name:'Wide-column', ex:'Cassandra', ms:'2–10 ms', can:{txn:0, join:0, flex:1, key:2, writes:2, hops:0, time:2, ttl:1, rollup:1}},
    graph: {name:'Graph', ex:'Neo4j', ms:'1–50 ms', can:{txn:1, join:1, flex:1, key:1, writes:0, hops:2, time:0, ttl:0, rollup:0}},
    ts:    {name:'Time-series', ex:'TimescaleDB', ms:'5–50 ms', can:{txn:0, join:1, flex:0, key:0, writes:2, hops:0, time:2, ttl:1, rollup:2}},
  },
  needs: {txn:'Change several rows all or nothing', join:'Join tables and ask new questions', flex:'Every item has different fields', key:'Fast reads by ID at huge scale', writes:'Huge write volume, add machines', hops:'Follow links many steps deep', time:'Read in time order', ttl:'Old data deletes itself', rollup:'Totals per minute, hour and day'},
  cases: {
    bank:     {name:'Bank transfers', d:'Move money between two accounts. It must never be lost or made up, and finance needs reports.', needs:['txn','join']},
    sessions: {name:'Login sessions', d:'50,000 checks a second, always by session ID. A session expires after 30 idle minutes.', needs:['key','ttl']},
    catalog:  {name:'Product catalog', d:'Lamps have watts, shoes have sizes, phones have storage. Each product page is read whole by its ID.', needs:['flex','key']},
    social:   {name:'Who knows whom', d:'Suggest `people you may know`: friends of friends who share a school.', needs:['hops']},
    metrics:  {name:'Server metrics', d:'CPU and memory from 100,000 servers every 10 seconds, shown as charts per hour and day.', needs:['writes','time','rollup']},
    chat:     {name:'Chat messages', d:'10 billion messages a day, read as `the latest 50 in this chat`.', needs:['writes','key','time']},
  },
  init: ()=>({sc:'bank', db:null, pick:{}}),
  controls(S){ return labSeg('sc','The data',Object.entries(this.cases).map(([k,c])=>[k, (S.pick[k] && this.fit(k, S.pick[k])===2 ? '✓ ' : '')+c.name]),S.sc)
    + labSeg('db','Store it in',Object.entries(this.stores).map(([k,s])=>[k,s.name]),S.db); },
  changed(S, key){ if(key==='db') S.pick[S.sc] = S.db; if(key==='sc') S.db = S.pick[S.sc] || null; },
  fit(sc, db){ return Math.min(...this.cases[sc].needs.map(n=> this.stores[db].can[n])); },
  model(S){
    const C = this.cases[S.sc], fit = S.db ? this.fit(S.sc, S.db) : -1;
    const strong = Object.keys(this.cases).filter(k=> S.pick[k] && this.fit(k, S.pick[k])===2).length;
    return {C, fit, strong};
  },
  view(S, M){
    const mark = v=> v===2 ? '<b class="lx-y2">✓✓</b>' : v===1 ? '<b class="lx-y1">✓</b>' : '<b class="lx-n">✗</b>';
    const cols = Object.entries(this.stores);
    return `<div class="lx-db"><div class="lx-case"><b>${esc(M.C.name)}</b><p>${sdFmt(M.C.d)}</p></div>
      <div class="lx-mx" role="table"><div class="lx-mx-r lx-mx-h" role="row"><span role="columnheader">What it needs</span>${cols.map(([k,s])=>`<span role="columnheader" class="${k===S.db?'on':''}">${esc(s.name)}<small>${esc(s.ex)}</small></span>`).join('')}</div>
      ${M.C.needs.map(n=>`<div class="lx-mx-r" role="row"><span role="rowheader">${esc(this.needs[n])}</span>${cols.map(([k,s])=>`<span role="cell" class="${k===S.db?'on':''}">${mark(s.can[n])}</span>`).join('')}</div>`).join('')}
      <div class="lx-mx-r lx-mx-f" role="row"><span role="rowheader">Fit</span>${cols.map(([k])=>`<span role="cell" class="${k===S.db?'on':''}">${k===S.db ? ['Weak','Good','Strong'][this.fit(S.sc,k)] : ''}</span>`).join('')}</div></div></div>`;
  },
  nums(S, M){ const st = S.db && this.stores[S.db];
    return [['Fit', M.fit<0 ? 'pick a store' : ['Weak','Good','Strong'][M.fit], M.fit===2?'good':M.fit===0?'bad':''], ['Strong homes found', `${M.strong} of 6`, M.strong===6?'good':''], ['Typical read', st ? st.ms : '-'], ['For example', st ? st.ex : '-']]; },
  say(S, M){
    if(!S.db) return `Pick a store for **${M.C.name.toLowerCase()}**. Look at what it needs, then find the column with the most ✓✓.`;
    const st = this.stores[S.db], weak = M.C.needs.filter(n=> st.can[n]===0).map(n=> this.needs[n].toLowerCase());
    if(M.fit===2) return `**${st.name}** is built for this. ${M.strong<6 ? 'Now pick another kind of data.' : 'Every kind of data has a strong home: one app, several stores.'}`;
    if(M.fit===1) return `**${st.name}** can do it, but is not the best at every need. Look for a column with ✓✓ on every row.`;
    return `**${st.name}** fights you here: it cannot ${weak.join(' or ')}. Try another.`;
  },
  goals: [
    {text:'Give **bank transfers** a strong home.', test:S=> S.pick.bank==='sql', win:'Money needs transactions: relational databases are built for it.'},
    {text:'Give **login sessions** a strong home.', test:S=> S.pick.sessions==='kv', win:'Lookups by one key with automatic expiry: exactly what key-value stores do.'},
    {text:'Find the store built for **who knows whom**.', test:S=> S.pick.social==='graph', win:'Graphs follow links without a join per step.'},
    {text:'Find a strong home for **all six** kinds of data.', test:(S,M)=> M.strong===6, win:'Polyglot persistence: big systems pick a store per job, and say what each one gives up.'},
  ],
},

/* ---------- Database indexes: scan or walk the tree ---------- */
index: {
  intro: 'A users table and five kinds of query. Grow the table, add or drop indexes, and compare how many rows the database must read, and how long it takes. Then see what each index costs every insert.',
  init: ()=>({rows:1e6, q:'email', limit:false, email:false, city:false, name:false}),
  qs: {
    id:     {sql:'WHERE id = 81224007', col:'id', match:1, note:'the primary key always has an index'},
    email:  {sql:"WHERE email = 'sam@example.com'", col:'email', match:1},
    city:   {sql:"WHERE city = 'Leeds'", col:'city', match:0.001},
    prefix: {sql:"WHERE name LIKE 'Sam%'", col:'name', match:0.0005},
    suffix: {sql:"WHERE name LIKE '%son'", col:'name', match:0.01, noidx:true},
  },
  controls(S){ return labSeg('rows','Rows in the table',[[1e3,'1 thousand'],[1e6,'1 million'],[1e8,'100 million'],[1e9,'1 billion']],S.rows)
    + labSeg('q','Query',[['id','by id'],['email','by email'],['city','by city'],['prefix',"name starts with 'Sam'"],['suffix',"name ends with 'son'"]],S.q)
    + labSeg('limit','Rows returned',[[false,'All matches'],[true,'LIMIT 20']],S.limit)
    + labSeg('email','Index on email',[[false,'No'],[true,'Yes']],S.email)
    + labSeg('city','Index on city',[[false,'No'],[true,'Yes']],S.city)
    + labSeg('name','Index on name',[[false,'No'],[true,'Yes']],S.name); },
  model(S){
    const Q = this.qs[S.q], has = Q.col==='id' || S[Q.col], use = has && !Q.noidx;
    const depth = Math.max(1, Math.ceil(Math.log(S.rows)/Math.log(300)));
    const all = Q.match >= 1 ? Q.match : Math.max(1, Math.round(S.rows*Q.match)), back = S.limit ? Math.min(20, all) : all;
    const read = use ? depth + back : S.rows;                       /* index: walk the tree, then fetch each match */
    const ms = use ? 0.3 + depth*0.05 + back*0.01 : 0.3 + S.rows/10000;  /* a scan reads about 10 million rows a second */
    const n = ['email','city','name'].filter(c=> S[c]).length, ins = 0.3 + 0.25*n;
    const size = S.rows*200, isize = S.rows*40*n;
    return {Q, use, has, depth, all, back, read, ms, n, ins, size, isize};
  },
  view(S, M){
    const levels = Array.from({length:M.depth}, (_,i)=> i===0 ? 'root' : i===M.depth-1 ? 'leaf' : 'branch');
    const tree = M.use ? `<div class="lx-tree">${levels.map((l,i)=>`<div class="lx-lvl"><span>${l==='root' ? 'Root' : l==='leaf' ? 'Leaves' : 'Level '+(i+1)}</span><div>${Array.from({length:Math.min(9, Math.round(Math.pow(3, i)))},(_,j)=>`<i class="${j===Math.floor(Math.min(9, Math.round(Math.pow(3, i)))/2)?'hit':''}"></i>`).join('')}</div></div>`).join('')}<p class="sd-mini">${M.depth} page reads to reach the first match, whatever the size of the table.</p></div>`
      : `<div class="lx-scan"><div>${Array.from({length:60},()=>'<i></i>').join('')}</div><p class="sd-mini">${M.has && M.Q.noidx ? 'There is an index on name, but it is sorted by the <b>start</b> of each name. A match at the end could be anywhere, so the database reads every row.' : 'No usable index: the database reads every row, from the first to the last.'}</p></div>`;
    const scan = 0.3 + S.rows/10000, lg = v=> Math.max(2, (Math.log10(v) + 1) / 7 * 100);
    return `<div class="lx-cols"><div><div class="lx-h"><code>SELECT * FROM users ${esc(M.Q.sql)}${S.limit ? ' LIMIT 20' : ''}</code></div>${tree}</div>
      <div>${labBars([['Full table scan', lg(scan), 100, 'bad', labMsF(scan)], ['This query', lg(M.ms), 100, M.ms < 100 ? 'good' : 'bad', labMsF(M.ms)]], 'Time, on a log scale')}
      ${labBars([['Insert one row', M.ins, 1.3, M.ins>1 ? 'bad' : 'ref', labMsF(M.ins), `the row + ${M.n} index${M.n===1?'':'es'}`], ['Disk', M.size + M.isize, S.rows*320, 'mute', labBytes(M.size + M.isize), `table ${labBytes(M.size)}, indexes ${labBytes(M.isize)}`]], 'What the indexes cost')}</div></div>`;
  },
  nums: (S, M)=>[['Rows read', labBig(M.read), M.read>1e6?'bad':'good'], ['Query time', labMsF(M.ms), M.ms<10?'good':M.ms>1000?'bad':''], ['Matches returned', labBig(M.back)], ['Insert time', labMsF(M.ins), M.ins>1?'bad':'']],
  say(S, M){
    if(!M.use && M.Q.noidx && M.has) return 'A B-tree is sorted by the start of the value, so `%son` cannot use it. This needs a full-text index (see Search).';
    if(!M.use) return `No index on **${M.Q.col}**, so all **${labBig(S.rows)}** rows are read. ${S.rows>=1e8 ? 'That is minutes of disk reading for one query.' : 'Add an index and compare.'}`;
    if(M.back > 10000) return `The index finds the first match fast, but **${labBig(M.back)}** rows match and each must be fetched. Return a page with **LIMIT**.`;
    return `The index walk is only **${M.depth}** steps for ${labBig(S.rows)} rows. ${M.n>=3 ? 'But three indexes make every insert slower: keep only the ones your queries use.' : 'Grow the table: the depth barely changes.'}`;
  },
  goals: [
    {text:'Watch a full scan of **1 billion** rows take over a minute.', test:(S,M)=> S.rows===1e9 && !M.use && M.ms>60000, win:'A scan grows with the table. That is why big tables need indexes.'},
    {text:'Find one user by email in **1 billion** rows in under **5 ms**.', test:(S,M)=> S.rows===1e9 && S.q==='email' && M.use && M.ms<5, win:'Four tree steps instead of a billion rows.'},
    {text:'See why `name LIKE \'%son\'` stays slow **even with** an index on name.', test:(S,M)=> S.q==='suffix' && S.name && !M.use, win:'Sorted order only helps when you know how the value starts.'},
    {text:'On **1 billion** rows, make the **city** search under **10 ms** while inserts stay under **1 ms**.', test:(S,M)=> S.rows===1e9 && S.q==='city' && M.use && M.ms<10 && M.ins<=1, win:'Index what you query, page the results, and skip indexes nothing uses.'},
  ],
},
});
