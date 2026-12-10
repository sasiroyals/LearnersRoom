"use strict";
const SD_GLOSSARY = [{"term":"Eventual consistency","means":"Different parts of the system may disagree for a moment, but they catch up within seconds.","match":["eventual consistency","eventually consistent"]},{"term":"Change data capture","means":"Watching a database for changes and sending each change somewhere else, such as a search index.","match":["change data capture","change stream"]},{"term":"Server-sent events","means":"A connection that stays open so the server can keep pushing updates to the browser. One way only: server to browser.","match":["server-sent events","SSE"]},{"term":"HTTP status codes","means":"Three-digit answers a server gives: 200 OK, 201 Created, 302 Go here instead, 404 Not found, 409 Conflict, 429 Too many requests.","match":["201","302","301","404","409","429","201 Created","302 Found"]},{"term":"Dead-letter queue","means":"Where jobs go after failing too many times, so they stop blocking the main queue and someone can look at them.","match":["dead-letter queue","dead-letter"]},{"term":"Push notification","means":"A message Apple or Google delivers to a phone even when the app is closed.","match":["push notification","push notifications","push service"]},{"term":"Cache hit / miss","means":"A hit means the answer was already in the cache (fast). A miss means it was not, so we had to go to the database (slower).","match":["cache hit","cache miss","hit","miss"]},{"term":"Multipart upload","means":"Uploading a big file as many smaller parts, so a failure only costs one part, not the whole file.","match":["multipart","multipart upload","chunks","chunked"]},{"term":"Stream processor","means":"A program (such as Flink) that reads events from a stream continuously and computes results, like counts per minute, as they arrive.","match":["stream processor","Flink","aggregator"]},{"term":"Idempotency key","means":"A unique ID sent with a request so that, if it is retried, the server knows it is the same request and does not do it twice.","match":["idempotency key","idempotency","idempotent"]},{"term":"Circuit breaker","means":"If something keeps failing, stop calling it for a short while instead of waiting on it every time.","match":["circuit breaker"]},{"term":"Race condition","means":"A bug where two things happen at almost the same moment and the result depends on which one wins, like two people grabbing the last cookie.","match":["race","race condition"]},{"term":"Object storage","means":"Cheap, huge storage for files of any size (for example Amazon S3). You store and fetch whole files by name.","match":["object storage","S3","blob storage"]},{"term":"Inverted index","means":"A list from each word to the documents containing it, like a book's index. It is how search engines find matches fast.","match":["inverted index","Elasticsearch"]},{"term":"Load balancer","means":"Spreads incoming requests across many copies of a server, so no single copy gets overwhelmed.","match":["load balancer"]},{"term":"Presigned URL","means":"A temporary link that lets one device upload or download one specific file directly, without giving it a password.","match":["presigned URL","presigned URLs","presigned"]},{"term":"OLAP database","means":"A database built for big summary questions, like `total clicks per hour for a month`, rather than one-row lookups.","match":["OLAP","column store","ClickHouse","Pinot"]},{"term":"POST and GET","means":"The two most common kinds of web request. GET asks for something; POST sends something new to be created.","match":["POST","GET"]},{"term":"Token bucket","means":"A rate limit idea: each user has a bucket of tokens that refills slowly. Each request uses a token; an empty bucket means wait.","match":["token bucket","bucket","tokens"]},{"term":"API gateway","means":"The front door of the system. Every request comes in here first and is sent on to the right service, like a receptionist directing visitors.","match":["API gateway","gateway"]},{"term":"Primary key","means":"The column that uniquely names each row. The database refuses to store two rows with the same key.","match":["primary key","unique key"]},{"term":"Transaction","means":"A group of database changes that either all happen or none do.","match":["transaction","transactions"]},{"term":"Lua script","means":"A small program that Redis runs in one go, so all its steps happen atomically.","match":["Lua script","Lua","EVAL"]},{"term":"Robots.txt","means":"A file every website can publish that says which pages crawlers may visit and how often.","match":["robots.txt","robots"]},{"term":"Rate limit","means":"A cap on how many requests someone may make in a period of time.","match":["rate limit","rate limits","rate-limits","rate limiter"]},{"term":"Stateless","means":"Keeps no memory between requests. Any copy can handle any request, so you can add copies freely."},{"term":"Partition","means":"One section of a stream or table. Everything with the same key goes to the same partition, so it stays in order.","match":["partition","partitions","partitioned"]},{"term":"WebSocket","means":"A connection that stays open so the server and the app can send messages to each other at any time, instead of asking again and again.","match":["WebSocket","WebSockets"]},{"term":"Long poll","means":"The app asks `anything new?` and the server waits to answer until there is something, instead of replying `no` straight away.","match":["long poll","long-poll","long-polls","long polling"]},{"term":"Transcode","means":"Convert a video into another size or format, such as turning 4K into 720p for phones.","match":["transcode","transcoded","transcoding","transcodes"]},{"term":"Database","means":"Where data is kept safely on disk, so it survives restarts. Slower than memory, but it does not forget.","match":["database","databases"]},{"term":"Redirect","means":"A reply that says `what you want is over there`, with a new address. The browser goes there automatically.","match":["redirect","redirects"]},{"term":"Back-off","means":"Waiting longer before each retry (30 seconds, then 2 minutes, then 10), so a struggling server gets room to recover.","match":["back-off","backoff","exponential"]},{"term":"Manifest","means":"A small file that lists all the pieces of a video, so the player knows what to download.","match":["manifest","manifests","m3u8"]},{"term":"Service","means":"A program running on servers that does one job, such as creating links or sending messages.","match":["write service","redirect service","service"]},{"term":"Base 62","means":"Writing numbers with 62 symbols (0-9, a-z, A-Z) instead of 10. Big numbers become short strings: 1,000,042 becomes `4c92`.","match":["base 62","base-62","base62"]},{"term":"Replica","means":"An extra copy of a database or cache that can take over if the main one fails.","match":["replica","replicas","replicate","failover"]},{"term":"Pub/sub","means":"Publish and subscribe. Senders publish to a named channel; everyone subscribed to that channel gets a copy, without the sender knowing who they are.","match":["pub/sub","publish","subscribe","subscribed","PUBLISH","SUBSCRIBE"]},{"term":"Fan-out","means":"Sending one thing to many places, for example copying a new post into every follower's feed.","match":["fan-out","fan out","fans out"]},{"term":"Latency","means":"How long one request takes, from asking to getting the answer."},{"term":"Geohash","means":"A short string that stands for an area on the map. Nearby places have similar strings, which makes `find things near me` fast.","match":["geohash","geohashes","GEOADD","GEOSEARCH","geo index"]},{"term":"Timeout","means":"The longest you will wait for an answer before giving up.","match":["timeout","timeouts","times out"]},{"term":"Atomic","means":"Happens all at once or not at all. Nothing else can sneak in halfway through, so two people can never get the same result by accident.","match":["atomic","atomically"]},{"term":"Stream","means":"A log of events kept in order (for example Kafka). Many readers can process it, and it can be replayed from any point.","match":["stream","Kafka"]},{"term":"Cursor","means":"A bookmark that says where the last page ended, so the next request continues from there.","match":["cursor"]},{"term":"Index","means":"Like the index at the back of a book: it lets the database jump straight to a row instead of reading every row.","match":["index","indexed"]},{"term":"Cache","means":"A small, very fast memory that keeps copies of popular answers, so you do not have to fetch them from the slow database every time. Like keeping your most-used books on your desk instead of in the library.","match":["cache","cached","caching"]},{"term":"Redis","match":["Redis","INCR"],"means":"A popular in-memory data store. Extremely fast because everything lives in RAM. Often used as a cache, counter or lock."},{"term":"Shard","means":"One slice of the data when it is too big for one machine. Each shard holds part of it, chosen by its key.","match":["shard","shards","sharding"]},{"term":"Queue","means":"A waiting line for work. Producers add jobs at the back, workers take them from the front at their own pace.","match":["queue","queued","enqueue"]},{"term":"Hash","means":"A fingerprint of some data: a short code calculated from it. The same input always gives the same hash.","match":["hash","hashes","fingerprint","SHA-256"]},{"term":"Lock","means":"A marker that says `this is mine for now`. Others must wait or pick something else until it is released or expires.","match":["lock","locks","hold","holds"]},{"term":"Heap","means":"A structure that always keeps the smallest (or largest) item on top, which makes keeping a top-K list cheap.","match":["heap","min-heap","sorted set","sorted sets"]},{"term":"TTL","means":"Time to live: how long a saved item is kept before it is thrown away automatically.","match":["TTL","time to live","expire","expires","expiry"]},{"term":"LRU","means":"Least recently used. When memory is full, throw away whatever nobody has asked for in the longest time.","match":["LRU","least-recently-used"]},{"term":"CDN","means":"Content delivery network: servers in many cities that keep copies of files close to users, so downloads are fast."},{"term":"Ack","means":"Short for acknowledgement: a reply that says `got it`. Without it, the sender assumes the message was lost and tries again.","match":["ack","acks","acknowledge","acknowledgement","acknowledged"]}];

/* 20k-kit.js: what several tracks share: the DSA lesson icons, the motion helper that morphs one picture into the next,
   tab keys, and the interview rating store each track's Interview tab writes. Bundle "kit" (build.py). */
/* On phones and small tablets the lesson stacks: the simulation first, then the guide. */
function dsNarrow(){ return typeof matchMedia==='function' && matchMedia('(max-width:980px)').matches; }
const DS_ICON = {
  back:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  prev:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  first:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M18 6l-8 6 8 6z"/></svg>',
  last:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M6 6l8 6-8 6z"/></svg>',
  close:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z"/></svg>',
  pause:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
  full:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  side:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9 4.5v15"/></svg>',
  dice:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r=".8" fill="currentColor"/><circle cx="15" cy="15" r=".8" fill="currentColor"/><circle cx="15" cy="9" r=".8" fill="currentColor"/><circle cx="9" cy="15" r=".8" fill="currentColor"/></svg>',
  edit:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
  check:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  search:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  learn:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="14" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M10 7.2h4.5a2.5 2.5 0 0 1 2.5 2.5v3.8"/></svg>',
  code:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>',
  restart:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4"/></svg>',
  focus:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M3.5 8V3.5H8M16 3.5h4.5V8M3.5 16v4.5H8M16 20.5h4.5V16"/></svg>',
  flask:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 3.5h5M10 3.5v6L4.8 18.2A1.5 1.5 0 0 0 6.1 20.5h11.8a1.5 1.5 0 0 0 1.3-2.3L14 9.5v-6M7.5 14.5h9"/></svg>',
};
const dsReduce = ()=> window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const DS_EASE = 'cubic-bezier(.22,1,.36,1)';
function dsMorph(el, html, ms){ const r = dsMorphNow(el, html, ms); lrEmit('morph', el); return r; }
function dsMorphNow(el, html, ms){
  /* ms: how long items glide (default 620); a fast caller such as the sorting race passes a shorter time */
  ms = ms || 620;
  if(dsReduce()){ el.innerHTML = html; scWatch(el); return; }
  const old = {}, ptr = {}, val = [], first = !el.firstElementChild;
  el.querySelectorAll('[data-k]').forEach(n=>{ old[n.dataset.k] = n.getBoundingClientRect(); });
  el.querySelectorAll('.al-p i').forEach(n=>{ const k = n.textContent; if(!ptr[k]) ptr[k] = n.getBoundingClientRect(); });
  el.querySelectorAll('.al-cells').forEach((row, r)=>{ val[r] = [...row.querySelectorAll('.al-v')].map(v=> v.textContent); });
  el.innerHTML = html;
  scWatch(el);
  if(first) return;
  /* an item that moves sideways hops over its neighbours (up when it moves right, down when it moves left), so two
     values that swap visibly pass each other instead of sliding through one another */
  const glide = (n, r0, ms, hop)=>{ const r1 = n.getBoundingClientRect(), dx = r0.left - r1.left, dy = r0.top - r1.top;
    if(Math.abs(dx) < 1 && Math.abs(dy) < 1) return false;
    const h = hop && Math.abs(dx) > r1.width*.6 && Math.abs(dy) < r1.height*.5 ? Math.min(46, r1.height*.7) * (dx < 0 ? -1 : 1) : 0;
    n.animate(h ? [{transform:`translate(${dx}px, ${dy}px)`}, {transform:`translate(${dx/2}px, ${dy/2 + h}px)`, offset:.5}, {transform:'none'}]
      : [{transform:`translate(${dx}px, ${dy}px)`}, {transform:'none'}], {duration:ms, easing:h ? 'cubic-bezier(.45,0,.25,1)' : DS_EASE}); return true; };
  el.querySelectorAll('[data-k]').forEach(n=>{
    const r0 = old[n.dataset.k];
    if(r0) glide(n, r0, ms, true);
    else n.animate([{opacity:0, transform:'translateY(10px) scale(.92)'}, {opacity:1, transform:'none'}], {duration:300, easing:DS_EASE});
  });
  const seen = {};
  el.querySelectorAll('.al-p i').forEach(n=>{ const k = n.textContent; if(seen[k]) return; seen[k] = 1;
    if(ptr[k]) glide(n, ptr[k], 320); else n.animate([{opacity:0, transform:'translateY(6px)'}, {opacity:1, transform:'none'}], {duration:260, easing:DS_EASE}); });
  scFlyAll(el, old);
  el.querySelectorAll('.al-cells').forEach((row, r)=>{ const was = val[r]; if(!was) return;
    row.querySelectorAll('.al-v').forEach((v, i)=>{ if(was[i]!==undefined && was[i]!==v.textContent) v.animate([{transform:'scale(1.35)', color:'var(--ref)'}, {transform:'none'}], {duration:420, easing:DS_EASE}); }); });
}
const dsCodeHidden = ()=> store.get('lr.dsa.code')==='hide';
function dsTabKeys(box){
  const tabs = [...box.querySelectorAll('.ds-tab')];
  tabs.forEach((t, i)=>{ t.tabIndex = t.getAttribute('aria-selected')==='true' ? 0 : -1;
    t.onkeydown = e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click(); }; });
}
const IQ_RATES = [['good', 'I had it'], ['part', 'Partly'], ['miss', 'Missed it']];
const IQ_RATE = 'lr.iq.rate', IQ_ANS = 'lr.iq.ans';
const iqJ = (k)=>{ try{ return JSON.parse(store.get(k) || '{}') || {}; }catch(e){ return {}; } };
function iqSet(k, id, fn){ const all = iqJ(k), cur = all[id] || {}; all[id] = fn(cur) || cur; store.set(k, JSON.stringify(all)); if(typeof Auth!=='undefined' && Auth.save) Auth.save(); }
/* keyword ranking (BM25) and reciprocal rank fusion: the NoSQL vector lessons and the AI System Design retrieval lab */
const nqWords = s => String(s).toLowerCase().match(/[a-z0-9]+/g) || [];
function nqBm25(docs, query, k1, b){
  k1 = k1 ?? 1.2; b = b ?? .75;
  const toks = docs.map(d=> nqWords(d)), avg = toks.reduce((s, t)=> s + t.length, 0) / Math.max(1, toks.length), N = docs.length;
  const q = [...new Set(nqWords(query))];
  const df = w => toks.filter(t=> t.includes(w)).length;
  return toks.map((t, i)=>{ let s = 0; const parts = {};
    q.forEach(w=>{ const f = t.filter(x=> x===w).length; if(!f) return; const n = df(w), idf = Math.log(1 + (N - n + .5) / (n + .5)); const v = idf * f*(k1 + 1) / (f + k1*(1 - b + b*t.length/avg)); parts[w] = v; s += v; });
    return {i, s, parts}; });
}
function nqRrf(lists, k){ k = k || 60; const sc = new Map(); lists.forEach(L=> L.forEach((id, r)=> sc.set(id, (sc.get(id) || 0) + 1/(k + r + 1)))); return [...sc.entries()].map(([id, s])=> ({id, s})).sort((a, b)=> b.s - a.s || (a.id < b.id ? -1 : 1)); }
if(typeof module!=='undefined') module.exports = Object.assign(module.exports || {}, {nqWords, nqBm25, nqRrf});   /* tests/nosql/vector.test.cjs */

/* 20k-scenes.js (bundle "kit"): scene pieces shared by the DSA simulations and the morph helper. Each is a small renderer that takes plain data
   and returns HTML for a stage, like alCells. Keys (data-k) let dsMorph glide items from one step to the next.

   scArcs(arcs)          ink arcs between two items of the same scene, drawn after layout (scLayout)
   scQueue(items, o)     a queue tray: front on the left, back on the right
   scStack(frames, o)    a call stack: the running call on top, the waiting ones under it
   scHeap(a, o)          a binary heap as a tree and as the array that stores it, the same items in both
   scBits(n, o)          a number as a row of bits with their place values
   scChip(key, label, v) a named value, such as "best so far", that tokens can fly into
   scWrap(html, arcs)    wraps a scene so arcs can be drawn over it
   scFly(list)           tokens that fly from one item to another as the step appears: a key into its bucket, a
                         value into a running total. list: [{from, to, text, cls}], from and to are data-k keys; from
                         may be an item of the previous step that has gone. Drawn by scFlyAll (called by dsMorph). */

/* ---------- arcs ----------
   arcs: [{from, to, label, cls}] where from and to are data-k keys inside the same scWrap. The SVG is filled in by
   scLayout once the browser has placed the items, and again when the stage changes size. */
function scArcs(arcs){
  return arcs && arcs.length ? `<svg class="sc-arcs" aria-hidden="true" data-arcs="${esc(JSON.stringify(arcs))}"></svg>` : '';
}
function scWrap(html, arcs){ return `<div class="sc-wrap">${html}${scArcs(arcs)}</div>`; }
function scLayout(root){
  if(!root) return;
  root.querySelectorAll('.sc-arcs').forEach(svg=>{
    const wrap = svg.parentElement, box = wrap.getBoundingClientRect();
    if(!box.width) return;
    let arcs; try{ arcs = JSON.parse(svg.dataset.arcs); }catch(e){ return; }
    svg.setAttribute('viewBox', `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
    svg.setAttribute('width', box.width.toFixed(1)); svg.setAttribute('height', box.height.toFixed(1));
    svg.innerHTML = arcs.map(a=>{
      const A = wrap.querySelector(`[data-k="${CSS.escape(a.from)}"]`), B = wrap.querySelector(`[data-k="${CSS.escape(a.to)}"]`);
      if(!A || !B) return '';
      const ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect();
      const x1 = ra.left + ra.width/2 - box.left, x2 = rb.left + rb.width/2 - box.left;
      const top = Math.min(ra.top, rb.top) - box.top;
      const lift = Math.min(70, 22 + Math.abs(x2 - x1)*.28), y = top - 4, cy = y - lift;
      const hx = x2, hy = y;
      return `<g class="sc-arc ${esc(a.cls || '')}"><path d="M${x1.toFixed(1)} ${y.toFixed(1)} C ${x1.toFixed(1)} ${cy.toFixed(1)}, ${x2.toFixed(1)} ${cy.toFixed(1)}, ${x2.toFixed(1)} ${y.toFixed(1)}"/>` +
        `<path class="hd" d="M${(hx - 5).toFixed(1)} ${(hy - 8).toFixed(1)} L${hx.toFixed(1)} ${hy.toFixed(1)} L${(hx + 5).toFixed(1)} ${(hy - 8).toFixed(1)}"/>` +
        (a.label ? `<text x="${((x1 + x2)/2).toFixed(1)}" y="${(cy + lift*.25 - 2).toFixed(1)}">${esc(a.label)}</text>` : '') + `</g>`;
    }).join('');
  });
}
/* arcs depend on where things landed: redraw when a stage changes size */
const scRO = typeof ResizeObserver==='function' ? new ResizeObserver(es=> es.forEach(e=> scLayout(e.target))) : null;
function scWatch(canvas){ if(scRO && canvas && !canvas.dataset.scw){ canvas.dataset.scw = '1'; scRO.observe(canvas); } scLayout(canvas); }

/* ---------- a queue ---------- */
function scQueue(items, o={}){
  const key = o.key || (x=> String(x)), fmt = o.fmt || String;
  return `<div class="sc-q" role="img" aria-label="${esc((o.label || 'queue') + ': ' + (items.length ? items.map(fmt).join(', ') : 'empty'))}">
    <span class="sc-ql">${esc(o.label || 'queue')}</span>
    <div class="sc-qt">${items.length ? items.map((x, i)=> `<b data-k="q-${esc(key(x))}" class="${o.cls && o.cls(x, i) || ''}">${esc(fmt(x))}${i===0 ? '<i>front</i>' : i===items.length - 1 ? '<i>back</i>' : ''}</b>`).join('') : '<em>empty</em>'}</div></div>`;
}

/* ---------- a call stack ----------
   frames: outermost first, [{name, note, cls}]; drawn with the running call on top */
function scStack(frames, o={}){
  return `<div class="sc-st" role="img" aria-label="${esc('Call stack: ' + frames.map(f=> f.name).join(' then '))}">
    <span class="sc-ql">${esc(o.label || 'call stack')}</span>
    ${frames.length ? frames.slice().reverse().map((f, i)=> `<div class="sc-fr ${i===0 ? 'top' : ''} ${f.cls || ''}" data-k="fr-${esc(f.key || f.name)}"><code>${esc(f.name)}</code><span>${esc(f.note || (i===0 ? 'running' : 'waiting'))}</span></div>`).join('') : '<em>empty</em>'}
  </div>`;
}

/* ---------- a binary heap: tree and array, the same items ----------
   a: the array; o.cls[i]: classes for item i (e.g. 'cur', 'cmp', 'found'); o.ptr[i]: labels under array slots */
function scHeap(a, o={}){
  const n = a.length, depth = n ? Math.floor(Math.log2(n)) + 1 : 1, dy = 64, W = Math.max(1, 2 ** (depth - 1)) * 54 + 20, H = depth*dy + 10;
  const nodes = a.map((v, i)=>{ const d = Math.floor(Math.log2(i + 1)), first = 2 ** d - 1, slots = 2 ** d;
    return {id:i, x:10 + (W - 20)*((i - first) + .5)/slots, y:28 + d*dy, t:String(v), sub:'[' + i + ']'}; });
  const edges = []; for(let i = 1; i < n; i++) edges.push([Math.floor((i - 1)/2), i, o.edge && o.edge(i) || '']);
  const st = {}; a.forEach((_, i)=> st[i] = (o.cls && o.cls[i]) || 'idle');
  const keys = o.keys || a.map((_, i)=> 'h' + i);
  return `<div class="sc-heap">${n ? alTreeSvg(nodes, edges, st, {w:W, h:H, r:17, label:o.label || 'Heap as a tree', max:Math.max(280, W*1.1)}) : '<p class="iw-empty">empty heap</p>'}
    <p class="al-cap">the same heap, stored as an array: the children of index i are at 2i + 1 and 2i + 2</p>
    ${n ? alCells(a, {cls:Object.fromEntries(Object.entries(o.cls || {}).map(([k, c])=> [k, c==='active' ? 'cur' : c==='done' ? 'found' : c==='wait' ? 'from' : c])), ptr:o.ptr || {}, keys, label:'Heap array'}) : ''}</div>`;
}

/* ---------- a number as bits ---------- */
function scBits(n, o={}){
  const w = o.width || Math.max(4, (n >>> 0).toString(2).length), bits = [];
  for(let k = w - 1; k >= 0; k--) bits.push({k, b:(n >>> k) & 1});
  const hl = o.hl || {};
  return `<div class="sc-bits" role="img" aria-label="${esc((o.name || 'n') + ' = ' + n + ' = ' + bits.map(x=> x.b).join('') + ' in binary')}">
    ${o.name ? `<span class="sc-bn">${esc(o.name)}</span>` : ''}
    <div class="sc-br">${bits.map(x=> `<span class="sc-bit ${x.b ? 'one' : ''} ${hl[x.k] || ''}" data-k="${esc((o.key || 'b') + x.k)}"><b>${x.b}</b><i>${2 ** x.k}</i></span>`).join('')}</div>
    <span class="sc-bv">= <b>${n}</b></span></div>`;
}

/* ---------- a named value, such as "best so far" or "window sum" ---------- */
function scChip(key, label, value, cls){
  return `<div class="sc-chip ${cls || ''}" data-k="${esc(key)}"><span>${esc(label)}</span><b>${esc(String(value))}</b></div>`;
}

/* ---------- flying tokens ---------- */
function scFly(list){ return list && list.length ? `<template class="sc-fx" data-fly="${esc(JSON.stringify(list))}"></template>` : ''; }
function scFlyAll(el, old){
  if(typeof dsReduce==='function' && dsReduce()) return;
  const box = el.getBoundingClientRect();
  el.querySelectorAll('template.sc-fx').forEach(t=>{
    let list; try{ list = JSON.parse(t.dataset.fly); }catch(e){ return; }
    list.forEach((f, i)=>{
      const find = k=> el.querySelector(`[data-k="${CSS.escape(k)}"], [data-fx="${CSS.escape(k)}"]`);
      const B = find(f.to); if(!B) return;
      const A = find(f.from);
      const r0 = old && old[f.from] || (A && A.getBoundingClientRect()); if(!r0) return;
      const r1 = B.getBoundingClientRect();
      const tok = document.createElement('span'); tok.className = 'sc-token ' + (f.cls || ''); tok.textContent = f.text; tok.setAttribute('aria-hidden', 'true');
      el.appendChild(tok);
      const w = tok.offsetWidth, h = tok.offsetHeight;
      const x0 = r0.left + r0.width/2 - box.left - w/2, y0 = r0.top + r0.height/2 - box.top - h/2;
      const x1 = r1.left + r1.width/2 - box.left - w/2, y1 = r1.top + r1.height/2 - box.top - h/2;
      const lift = Math.min(90, 30 + Math.hypot(x1 - x0, y1 - y0)*.25);
      tok.style.left = tok.style.top = '0px';
      const a = tok.animate([
        {transform:`translate(${x0}px, ${y0}px) scale(.7)`, opacity:0},
        {transform:`translate(${x0}px, ${y0}px) scale(1.1)`, opacity:1, offset:.12},
        {transform:`translate(${(x0 + x1)/2}px, ${Math.min(y0, y1) - lift}px) scale(1.15)`, opacity:1, offset:.55},
        {transform:`translate(${x1}px, ${y1}px) scale(1)`, opacity:1, offset:.92},
        {transform:`translate(${x1}px, ${y1}px) scale(.6)`, opacity:0}], {duration:900, delay:i*140, easing:'cubic-bezier(.45,0,.25,1)', fill:'both'});
      a.onfinish = ()=>{ tok.remove(); if(B.isConnected && !(B instanceof SVGElement)) B.animate([{transform:'scale(1)'}, {transform:'scale(1.12)'}, {transform:'scale(1)'}], {duration:320, easing:DS_EASE}); };
    });
  });
}

window.LR_SCENES = { fly:scFly, arcs:scArcs, wrap:scWrap, layout:scLayout, queue:scQueue, chip:scChip, stack:scStack, heap:scHeap, bits:scBits };

/* ---------- pictures: a row of cells, a tree (from 21-algo.js) ---------- */
function alCells(a, o={}){
  const cls = Object.assign({}, o.cls || {}), ptr = o.ptr || {}, f = o.fmt || String;
  /* a run of window cells gets a start and an end, so the stage can draw one frame around the whole window */
  const inWin = i => /(^| )win( |$)/.test(cls[i] || '');
  a.forEach((_, i)=>{ if(inWin(i)){ if(!inWin(i - 1)) alAdd(cls, i, 'ws'); if(!inWin(i + 1)) alAdd(cls, i, 'we'); } });
  return `<div class="al-cells${o.small ? ' sm' : ''}" style="--n:${a.length}" role="img" aria-label="${esc(o.label || 'List: ' + a.map(f).join(', '))}">` + a.map((v, i)=>
    `<div class="al-cell ${cls[i] || ''}"${o.keys ? ` data-k="${o.keys[i]}"` : ''}><span class="al-v">${esc(f(v))}</span><span class="al-i">${o.noIdx ? '' : i}</span><span class="al-p">${(ptr[i] || []).map(p=>`<i>${esc(p)}</i>`).join('')}</span></div>`).join('') + `</div>`;
}
const alAdd = (o, i, c)=>{ o[i] = o[i] ? o[i] + ' ' + c : c; };
const alPtr = (o, i, p)=>{ (o[i] = o[i] || []).push(p); };
function alTreeSvg(nodes, edges, st, o={}){
  /* nodes: [{id, x, y, t, sub}], edges: [[a, b, cls]], st: {id: class} */
  const W = o.w, H = o.h, by = {}; nodes.forEach(n=> by[n.id] = n);
  return `<svg class="al-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || '')}" style="max-width:${o.max || W}px">` +
    edges.map(([a, b, c])=> `<line class="al-e ${c || ''}" x1="${by[a].x}" y1="${by[a].y}" x2="${by[b].x}" y2="${by[b].y}"/>`).join('') +
    nodes.map(n=> `<g class="al-n ${st[n.id] || ''}" transform="translate(${n.x} ${n.y})"${o.fx ? ` data-fx="${esc(o.fx + n.id)}"` : ''}><circle class="al-nd" cy="3" r="${o.r || 17}"/><circle r="${o.r || 17}"/><text dy="4">${esc(n.t)}</text>${n.sub!=null && n.sub!=='' ? `<text class="al-sub" dy="${(o.r || 17) + 15}">${esc(n.sub)}</text>` : ''}</g>`).join('') + `</svg>`;
}


/* 20k-text.js (bundle "kit"): words, stems and synonyms, shared by Tony's search, the interviewer and the Interview
   section's answer checks, so the same answer is judged the same way on every page. */
const TK_STOP = new Set('a an the and or of to in on for is are was were be been it its this that these those with as at by from how what why when which who do does did i you we they my your our me us can could should would will just about into than then so if not no yes there their them over under more most less very also only use used using get make like'.split(' '));
function tkStem(w){
  let r = w;
  if(r.length > 5 && r.endsWith('ies')) return r.slice(0, -3) + 'y';
  if(r.length > 5 && /(ing|ers)$/.test(r)) r = r.slice(0, -3);
  else if(r.length > 4 && /(ed|es)$/.test(r) && !/(ss|us)es$/.test(r)) r = r.slice(0, -2);
  else if(r.length > 3 && r.endsWith('s') && !/(ss|us|is)$/.test(r)) r = r.slice(0, -1);
  if(r.length > 4 && r.endsWith('e')) r = r.slice(0, -1);   /* reverse / reversing, cache / caching meet */
  return r;
}
function tkTokens(s){
  const t = String(s).toLowerCase()
    .replace(/o\(\s*([^)]{1,12})\s*\)/g, (m, x)=> ' bigo_' + x.replace(/\s+/g, '') + ' ')
    .replace(/\bbig[\s-]?o\b/g, ' bigo ')
    .replace(/[’']/g, '').split(/[^a-z0-9_+#]+/);
  const out = [];
  for(const w of t){ if(!w || w.length < 2 && !/\d/.test(w) || TK_STOP.has(w)) continue; out.push(tkStem(w)); }
  return out;
}
/* our own synonym table: each row is one idea; any phrase in a row also searches for the row's other phrases */
const TK_SYN = [
  ['hash map', 'hashmap', 'hash table', 'dictionary', 'dict', 'hashing'], ['big o', 'complexity', 'time complexity', 'running time', 'asymptotic'],
  ['binary search', 'bisect', 'halving'], ['linked list', 'node pointer'], ['stack', 'lifo'], ['queue', 'fifo'], ['heap', 'priority queue'],
  ['tree', 'binary tree'], ['bst', 'binary search tree'], ['graph', 'vertex', 'edge'], ['bfs', 'breadth first'], ['dfs', 'depth first'],
  ['dp', 'dynamic programming', 'memoization', 'tabulation'], ['recursion', 'recursive', 'call stack'], ['sorting', 'sort'],
  ['two pointer', 'two pointers'], ['sliding window', 'window'], ['prefix sum', 'running total', 'cumulative'],
  ['oop', 'object oriented', 'class', 'object'], ['inheritance', 'subclass', 'extends', 'super'], ['interface', 'abstract class', 'implements'],
  ['polymorphism', 'override', 'overriding'], ['encapsulation', 'private', 'getter', 'setter'], ['exception', 'error', 'try', 'catch', 'raise', 'throw'],
  ['list comprehension', 'comprehension'], ['generator', 'yield', 'iterator'], ['decorator', 'wrapper'], ['closure', 'nonlocal', 'enclosing scope'],
  ['string', 'str', 'text'], ['tuple', 'immutable'], ['set', 'unique'], ['loop', 'for', 'while', 'iteration'],
  ['cache', 'caching', 'redis', 'memcached'], ['cdn', 'content delivery network', 'edge'], ['load balancer', 'load balancing', 'lb'],
  ['database', 'db', 'sql', 'postgres', 'mysql'], ['nosql', 'key value', 'document store', 'dynamodb', 'cassandra', 'mongodb'],
  ['shard', 'sharding', 'partition', 'partitioning'], ['replica', 'replication', 'read replica', 'follower', 'leader'],
  ['index', 'indexing', 'b tree'], ['queue', 'message queue', 'kafka', 'sqs', 'rabbitmq', 'backlog'], ['pub sub', 'pubsub', 'fan out', 'fanout'],
  ['rate limit', 'rate limiter', 'throttle', 'throttling', 'token bucket'], ['consistent hashing', 'hash ring'], ['cap', 'consistency', 'availability', 'partition tolerance'],
  ['dns', 'domain name'], ['http', 'rest', 'api'], ['latency', 'p95', 'p99', 'response time'], ['throughput', 'rps', 'qps', 'requests per second'],
  ['microservice', 'microservices', 'service'], ['idempotency', 'idempotent', 'retry', 'retries', 'exactly once'], ['failover', 'fault tolerance', 'outage', 'redundancy'],
  ['websocket', 'realtime', 'real time', 'push'], ['object storage', 's3', 'blob'], ['search', 'inverted index', 'elasticsearch'],
  /* machine learning: British and American spellings meet, and common short names */
  ['optimiser', 'optimizer', 'optimisers', 'optimizers'], ['regularisation', 'regularization', 'regularise', 'regularize'], ['normalisation', 'normalization', 'batch norm'],
  ['initialisation', 'initialization'], ['standardise', 'standardize', 'standardisation', 'standardization'], ['neighbours', 'neighbors', 'knn'],
  ['svm', 'support vector machine'], ['pca', 'principal component'], ['cnn', 'convolutional', 'convolution'], ['rnn', 'recurrent'],
  ['url shortener', 'bitly', 'tinyurl', 'short link'], ['request lifecycle', 'type a url', 'press enter', 'what happens when'], ['jwt', 'token', 'session', 'cookie', 'authentication', 'login'],
];
const TK_SYN_BY = (()=>{ const m = new Map(); TK_SYN.forEach(row=> row.forEach(p=> m.set(p, row))); return m; })();
function tkExpand(q){
  const low = ' ' + String(q).toLowerCase().replace(/[^a-z0-9+#]+/g, ' ') + ' ', extra = [];
  TK_SYN_BY.forEach((row, p)=>{ if(low.includes(' ' + p + ' ')) row.forEach(o=>{ if(o!==p) extra.push(o); }); });
  if(typeof SD_GLOSSARY!=='undefined') SD_GLOSSARY.forEach(g=> (g.match || []).forEach(m=>{ if(low.includes(' ' + m.toLowerCase() + ' ')) extra.push(g.term); }));
  return extra;
}
/* ---------- matching what the candidate said ---------- */
const ivToks = s => { const t = new Set(tkTokens(String(s || ''))); tkExpand(s).forEach(x=> tkTokens(x).forEach(w=> t.add(w))); return t; };
const ivKey = s => [...new Set(tkTokens(String(s || '')).filter(w=> w.length > 3 && !/^\d+$/.test(w)))];
/* a point counts as covered when enough of its key terms appear */
function ivCovers(T, point, raw){
  const k = ivKey(point);
  if(!k.length){
    /* a point that is mostly code, like "@d is f = d(f)": its code pieces must all appear in what was said */
    const bits = String(point).toLowerCase().split(/\s+/).filter(w=> w.length > 1 && /[^a-z]/.test(w));
    const r = String(raw || '').toLowerCase();
    if(!r) return false;
    return bits.length ? bits.every(b=> r.includes(b)) : r.replace(/\s+/g, '').includes(String(point).toLowerCase().replace(/\s+/g, ''));
  }
  const need = Math.min(3, Math.max(1, Math.ceil(k.length * 0.4)));
  return k.filter(w=> T.has(w)).length >= need;
}
const ivWords = s => (String(s || '').match(/[A-Za-z0-9']+/g) || []).length;

lrBundleDone("kit");
