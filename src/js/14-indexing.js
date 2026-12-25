/* 14-indexing.js: the live chapter "Database indexes". A library's catalogue of books grows, and what a query costs is
   counted in pages read: all of them, or a few down a tree. Then every index has to be kept up to date. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kCards, kCurve, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 20, W = 8, PER = 100, FAN = 300, SEQ = .01, RAND = .1, NOTE = .1, SAME = 20;   /* rows on a page, entries on an index page, ms for the next page in a row, for a page anywhere */
/* rows; ix: 0 none, title, or who (author, then title); q: what readers look for: title, who, lent; extra: indexes nobody uses;
   w: changes a second; cover: the index also holds what the answer needs */
const base = {rps:120, rows:1e4, ix:0, q:'title', extra:0, w:0, cover:0};
const depth = rows=> Math.max(2, Math.ceil(Math.log(rows)/Math.log(FAN)));
const helps = c=> c.ix && (c.ix==='title' && c.q==='title' || c.ix==='who' && c.q==='who');
const pages = c=> helps(c) ? depth(c.rows) + (c.q==='who' ? c.cover ? 0 : SAME : c.cover ? 0 : 1) : c.rows/PER;
const cost = c=> helps(c) ? pages(c)*RAND : pages(c)*SEQ;
const many = c=> (c.ix ? 1 : 0) + c.extra;
const change = c=> 2*NOTE + many(c)*(RAND + NOTE);
function run(c, n, seed, keep = true){
  let D = {};
  return kPlay({n, rate:c.rps, seed, keep, look:4, setup(s){ D = s.st('db', W); if(c.w){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'desk', 'db', 4, 'up']; yield ['in', D, change(c), 'desk', 'up']; if(many(c)) yield ['go', 'db', 'ix', 3, 'up']; }); s.at(s.t + s.exp(1000/c.w), go); }; go(); } },
    *make(r, s){
      yield ['go', 'u', 'db', RTT/2]; const h = helps(c), t = cost(c); if(h) yield ['go', 'db', 'ix', .01, 'ask', 4]; yield ['in', D, t*(.7 + .6*s.R()), 'u', h ? 'req' : 'slow']; if(h) yield ['back', 'db', 'ix', .01, 'res', 4]; yield ['back', 'u', 'db', RTT/2];
    }});
}
const solve = kKeep(c=>{
  const q = c.rps*cost(c)/1000/W, w = c.w*change(c)/1000/W, o = {busy:q + w, qBusy:q, wBusy:w, pages:pages(c), cost:cost(c), change:change(c), many:many(c)}; o.cap = q ? c.rps*Math.max(0, 1 - w)/q : 0;
  if(o.busy >= 1) return Object.assign(o, {stuck:true, out:Math.max(1, o.cap), bad:0}); return Object.assign(kStats(run(c, Math.max(1200, Math.min(9000, Math.round(60000*c.rps/(c.w + c.rps)))), 7, false), c.rps), o);
});
const big = v=> v >= 1e6 ? v/1e6 + ' million' : kN(v);
function scene(c, tight){
  const N = [kPart('u', 'client', 'Readers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('db', 'sql', c.rows >= 1e6 ? (tight ? 'Books' : big(c.rows) + ' books') : tight ? 'Books' : kN(c.rows) + ' books', 3.8, 0, kLoad(M.busy))); E.push(['u', 'db']);
  if(M.many) { N.push(kPart('ix', 'registry', tight ? 'Index' : M.many > 1 ? 'Indexes ×' + M.many : c.ix==='who' ? 'Index: author, title' : 'Index: title', 6.8, -1.3, {n:Math.min(6, M.many), tag:tight || !c.ix ? '' : helps(c) ? 'used' : 'no help', state:'ok'})); E.push(['db', 'ix']); }
  if(c.w){ N.push(kPart('desk', 'worker', tight ? 'Desk' : 'Lending desk', 1.9, 3.5, {small:1})); E.push(['desk', 'db']); } return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), ASK = {title:'a title', who:'an author', lent:'what is not lent'}, IX = {0:'none', title:'title', who:'author, then title'};
const PANELS = {
  read:(c, M)=> ['To find a book', kRow('Books', big(c.rows)) + kRow('Pages in the table', kN(c.rows/PER)) + kRow('Pages it reads', kN(M.pages), M.pages > 1000 ? 'bad' : 'good') + kRow('That takes', kMs(M.cost), M.cost > 20 ? 'bad' : 'good') + (M.stuck ? kGrow(c.rps, M.out).split('</div>').slice(2).join('</div>') : '')],
  tree:(c, M)=>{ let n = c.rows/FAN; const L = []; while(n > 1){ L.unshift(Math.ceil(n)); n /= FAN; } return ['Down the tree', kRow('Top', '1 page') + L.map((v, i)=> kRow(i===L.length - 1 ? 'Bottom, sorted' : 'In between', kN(v) + ' page' + (v > 1 ? 's' : ''))).join('') + kRow('Then the book itself', c.cover ? 'not needed' : '1 page') + kRow('Read in all', kN(M.pages), 'good')]; },
  grow:c=>{ const R = [1e4, 1e5, 1e6, 1e7, 1e8]; return ['Pages read, as books are added', R.map(r=> kRow(big(r) + ' books', `${kN(r/PER)} → ${depth(r) + 1}`, r===c.rows ? 'me' : '')).join('')]; },
  order:(c)=> ['Index: author, then title', kBars([['By author', 'who'], ['By title', 'title']].map(([t, q])=>{ const X = like(c, {q, ix:'who'}); return [t, X.pages, kN(X.pages) + ' pages', X.pages > 1000 ? 'bad' : 'good', q===c.q]; })) + kRow('Sorted like', 'a phone book') + kRow('By last name', 'quick', 'good') + kRow('By first name', 'read it all', 'bad')],
  write:(c, M)=> ['One book is lent', kBars([0, 1, 4, 8].map(k=>{ const v = change(Object.assign({}, c, {ix:0, extra:k})); return [k ? `${k} index${k > 1 ? 'es' : ''}` : 'No index', v, kMs(v), '', k===M.many]; })) + kRow('Changes', kN(c.w) + '/s') + kRow('They keep it busy', kPct(M.wBusy), M.wBusy > .5 ? 'bad' : 'good')],
  few:(c, M)=> ['Which books are not lent?', kRow('Different values', 'yes, no') + kRow('Books that fit', 'about half') + kRow('By index, pages', kN(c.rows/2), 'bad') + kRow('Reading it all, pages', kN(c.rows/PER)) + kRow('The database', 'ignores the index')],
  sum:(c, M)=> ['The whole design', kRow('Books', big(c.rows)) + kRow('Indexes', M.many) + kRow('Pages for one query', kN(M.pages), 'good') + kRow('One change costs', kMs(M.change)) + kRow('Database busy', kPct(M.busy), 'good')],
};
SD_LIVE.indexing = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'looks in the index'], ['up', 'a change']], slow:14,
  cards:(c, M)=> kCards(M, [{k:'pages', t:'Pages for a query', v:M.pages, fmt:kN, tone:M.pages > 1000 ? 'bad' : M.pages > 90 ? 'warm' : 'good'}, kBusyCard(M.busy, 'Database busy')]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rows', 'Books', big], ['ix', 'Index', v=> IX[v]], ['q', 'Readers look for', v=> ASK[v]], ['extra', 'Other indexes'], ['w', 'Changes', v=> v ? kN(v) + '/s' : 'none'], ['cover', 'The index holds', v=> v ? 'the answer too' : 'where the book is']], [['Pages for a query', M=> M.pages, kN, true], ['Database busy', M=> M.busy, kPct, true], kP99]),
  operate:{
    start:{rows:1e6, rps:60, w:500}, rps:[10, 5000], rate:'Queries', panels:[['read', 'Reading'], ['write', 'Writing'], ['order', 'The order']],
    segs:[{k:'ix', t:'Index on', o:[[0, 'None'], ['title', 'Title'], ['who', 'Author, title']]}, {k:'q', t:'Readers look for', o:[['title', 'A title'], ['who', 'An author'], ['lent', 'Not lent']]}, {k:'rows', t:'Books', o:[[1e4, '10,000'], [1e6, '1 million'], [1e8, '100 million']]}, {k:'extra', t:'Other indexes', o:[[0, 'None'], [3, '3'], [7, '7']]}, {k:'w', t:'Changes', o:[[0, 'None'], [500, '500/s'], [5000, '5,000/s']]}],
    why(c, M){
      const h = helps(c); if(M.stuck && M.wBusy > M.qBusy) return `Each change touches the table and **${M.many}** indexes. ${kN(c.w)} changes a second alone keep the database **${kPct(M.wBusy)}** busy.`;
      const first = h ? `The query reads **${kN(M.pages)}** pages: down the tree, then the books.` : c.ix ? c.q==='lent' ? 'Half of the books fit, so the index would not save anything. It reads the whole table.' : 'The index is sorted by something else first, so it cannot be used. It reads the whole table.' : `Without an index it reads all **${kN(M.pages)}** pages of the table.`;
      return M.stuck ? first + ` That takes ${kMs(M.cost)}, and ${kN(c.rps)} such queries a second do not fit.` : first + ` The database is **${kPct(M.busy)}** busy, ${kPct(M.wBusy)} of it with changes.`;
    },
    goals:[
      {text:'Find a title in **1 million** books and stay under **10%** busy.', test:(c, M)=> c.rows >= 1e6 && c.q==='title' && M.busy < .1, win:'10,000 pages became four.'},
      {text:'Serve **2,000** queries a second.', test:(c, M)=> c.rps >= 2000 && c.rows >= 1e6 && !M.stuck, win:'Same machine. It just stopped reading books nobody asked for.'},
      {text:'Have an index that is **no help**.', test:(c, M)=> !!c.ix && !helps(c), win:'An index helps only the questions it is sorted for.'},
      {text:'**Overload** it with changes.', test:(c, M)=> !!M.stuck && M.wBusy > M.qBusy && M.wBusy > .5, win:'Each index is a promise to keep one more list in order.'}],
  },
};
}
