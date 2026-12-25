/* 14-kv-paging.js: the live chapter "Paged KV cache". Each chat keeps a notebook in the memory of the GPU. Whole books that are kept free,
   or loose pages that are handed out one by one, and a first page that everyone shares. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiGb, kaiLoad, kaiMap, kaiMb, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_MEM_USE, AI_STATIC_CTX, aiServe } from './70-aisd-0-model.js';
{
const P = 1000, O = 250, SAME = 500, KINDS = 40, DOTS = 8;   /* tokens in and out; tokens at the start that all chats of one customer share; customers, each with a start of its own; seats that are drawn */
/* rps chats a second; page: loose pages; share: the same start is kept once; kinds: customers with a start of their own; n: servers; send: to whom a chat goes: whoever, or where its start is; size: tokens on a page */
const base = {rps:.4, page:0, share:0, kinds:1, n:1, send:'any', size:16};
const solve = kKeep(c=>{
  const tok = aiServe({gpu:'l4'}).kvTok, here = c.kinds===1 ? 1 : c.send==='same' ? c.kinds/c.n : c.kinds, sh = c.page && c.share ? SAME : 0, waste = c.page && c.size > 16 ? c.size/2 : 0;
  const o = {gpu:'l4', prompt:P, output:O, paged:!!c.page, shared:sh, extra:sh ? (here - 1)*sh*tok : 0}, probe = aiServe(o); if(waste) o.extra += probe.batch*waste*tok;
  const L = kaiLoad(Object.assign(o, {rps:c.rps, n:c.n})), S = L.S, real = tok*(P - sh + O/2), all = S.mem;
  const r = {S, tok, here, use:L.use, busy:L.use, seats:S.batch, can:S.rps, top:S.rps*c.n, each:kaiEach(S), one:c.page ? real : S.kvSeq, real, starts:sh*here*tok, left:all - S.weights, all, words:L.words, gen:L.gen, B:Math.min(L.B, S.batch), waste, bad:0, filled:c.page ? 1 - (waste*tok)/(real + waste*tok) : real/S.kvSeq};
  return L.stuck ? Object.assign(r, {stuck:true, come:c.rps, out:r.top}) : r;
});
const zoom = c=> Math.max(1, solve(c).seats*c.n/DOTS), thin = c=> Math.max(1, Math.round(zoom(c)));
function run(c, n, seed, keep = true){ const M = solve(c), z = keep ? zoom(c) : 1; return kaiTalk({n, rate:c.rps/z, seed, keep, path:['u', 'rt', 'gpu'], seats:Math.max(1, Math.round(M.seats*c.n/z)), read:M.S.prefill, write:M.gen - M.S.prefill, say:14}); }
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('rt', 'gateway', 'Router', ...kAt(3.7, 0), {tag:c.send==='same' ? 'knows the starts' : ''}), kPart('gpu', 'gpu', c.n > 1 ? c.n + ' GPUs' : 'One GPU', ...kAt(7.4, 0), Object.assign({n:Math.min(4, c.n), pips:DOTS}, kLoad(M.use)))); E.push(['u', 'rt'], ['rt', 'gpu']);
  if(c.page){ N.push(kPart('mem', 'cache', tight ? 'Page list' : 'List of pages', ...kAt(7.3, 2.7), {low:1, small:1, tag:kN(M.seats) + ' chats'})); E.push(['gpu', 'mem']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const map = (c, M)=>{ const full = M.stuck ? M.seats : Math.max(1, M.B), w = M.S.weights/M.all, k = full*M.real/M.all, s = M.starts/M.all, r = c.page ? full*M.waste*M.tok/M.all : full*(M.one - M.real)/M.all; return kaiMap([['w', w, 'the model'], ['s', s, s ? 'shared' : ''], ['k', k, 'written on'], ['r', r, r > .004 ? 'empty' : ''], ['f', Math.max(0, 1 - w - k - s - r), '']]); };
const PANELS = {
  grow:(c, M)=> ['A notebook that grows', kBars([[' At the start', P, kN(P) + ' tokens'], ['Half way', P + O/2, kN(P + O/2) + ' tokens'], ['At the end', P + O, kN(P + O) + ' tokens']]) + kRow('Each token', Math.round(M.tok/1024) + ' KB') + kRow('How long?', 'nobody knows', 'warm') + kRow('The longest allowed', kN(AI_STATIC_CTX) + ' tokens')],
  kept:(c, M)=> [c.page ? 'Loose pages' : 'A whole book for each', map(c, M) + kRow(c.page ? 'One chat takes' : 'Kept for each chat', kaiMb(M.one), c.page ? 'good' : 'bad') + kRow('Really written on', kaiMb(M.real)) + kRow('Empty', kPct(1 - M.filled), M.filled < .5 ? 'bad' : 'good') + kRow('Room for', M.seats + ' chats', M.seats < 20 ? 'bad' : 'good') + kRow('It can do', M.can.toFixed(2) + ' a second', M.stuck ? 'bad' : 'good')],
  list:(c, M)=> ['The list of pages', kRow('Page 1 of Ann', 'is at 812') + kRow('Page 2 of Ann', 'is at 17') + kRow('Page 1 of Ben', 'is at 813') + kRow('A page holds', c.size + ' tokens, ' + kaiMb(c.size*M.tok)) + kRow('Ann is done', 'her pages are free', 'good') + kRow('Side by side?', 'does not matter', 'good')],
  share:(c, M)=>{ const a = like(c, {share:0}), b = like(c, {share:1}); return ['The same first page', map(c, M) + kRow('“You are a helpful …”', SAME + ' tokens') + kRow('Is kept', c.share ? 'once for all' : 'once for each', c.share ? 'good' : 'bad') + kBars([['Each their own', a.seats, a.seats + ' chats', '', !c.share], ['Shared', b.seats, b.seats + ' chats', 'good', !!c.share]]) + kRow('And read', c.share ? 'only once' : 'each time', c.share ? 'good' : '')]; },
  send:(c, M)=>{ const a = like(c, {send:'any'}), b = like(c, {send:'same'}); return ['Where does it go?', kRow('Customers, own rules', c.kinds) + kRow('Kept on each GPU', Math.round(M.here) + ' starts', M.here > 20 ? 'bad' : 'good') + kRow('They take', kaiMb(M.starts)) + kBars([['Anywhere', a.top, a.top.toFixed(1) + '/s', 'bad', c.send==='any'], ['To its start', b.top, b.top.toFixed(1) + '/s', 'good', c.send==='same']]) + kRow('If it is full', 'go elsewhere', 'warm')]; },
  size:(c, M)=> ['How large is a page?', kBars([16, 128, 512].map(s=>{ const X = like(c, {size:s}); return [s + ' tokens', X.seats, X.seats + ' chats', s===512 ? 'bad' : '', c.size===s]; })) + kRow('The last page', 'is half empty') + kRow('Pages for a chat', Math.ceil((P + O)/c.size)) + kRow('Small pages', 'a longer list') + kRow('Large pages', 'more empty space')],
  sum:(c, M)=>{ const a = solve(Object.assign({}, base, {rps:c.rps, n:c.n})); return ['The whole design', map(c, M) + kBars([['Whole books', a.top, a.top.toFixed(1) + '/s', 'bad'], ['Shared pages', M.top, M.top.toFixed(1) + '/s', 'good']]) + kRow('Chats on each', `${M.seats} instead of ${a.seats}`, 'good') + kRow('An answer costs', kaiUsd(M.each), 'good') + kRow('Before', kaiUsd(a.each), 'bad')]; },
};
SD_LIVE['kv-paging'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'to the GPU']], warm:c=> Math.min(26000, 3000 + solve(c).gen*1100),
  cards:(c, M)=> [{k:'rps', t:'Chats', v:c.rps, fmt:v=> v.toFixed(1) + '/s', tone:''}, {k:'fill', t:'Of the kept memory is used', v:M.filled, fmt:kPct, tone:M.filled < .5 ? 'bad' : M.filled < .9 ? 'warm' : 'good'}, {k:'seats', t:'Room on each GPU', v:M.seats, fmt:v=> kN(v) + ' chats', tone:M.seats < 20 ? 'bad' : 'good'}, {k:'top', t:'It can do', v:M.top, fmt:v=> v.toFixed(1) + '/s', tone:M.stuck ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Chats', v=> v.toFixed(1) + '/s'], ['page', 'Memory is given out', v=> v ? 'page by page' : 'as a whole book'], ['share', 'The same start', v=> v ? 'is kept once' : 'is kept by each'], ['kinds', 'Customers with own rules', kN], ['n', 'GPUs', kN], ['send', 'A chat goes', v=> v==='any' ? 'anywhere' : 'where its start is'], ['size', 'Tokens on a page', kN]], [['Room on each GPU', M=> M.seats, v=> kN(v) + ' chats', false], ['It can do', M=> M.top, v=> v.toFixed(1) + '/s', false], ['An answer costs', M=> M.each, kaiUsd, true]]),
  operate:{
    start:{rps:1.2, kinds:40, n:1}, rps:[.2, 10], rate:'Chats', panels:[['kept', 'The memory'], ['share', 'The start'], ['send', 'The router'], ['size', 'The page']],
    counts:[{k:'n', t:'GPUs', most:4}],
    segs:[{k:'page', t:'Memory is given out', o:[[0, 'As whole books'], [1, 'Page by page']]}, {k:'share', t:'The same start', when:S=> !!S.page, o:[[0, 'Kept by each'], [1, 'Kept once']]}, {k:'send', t:'A chat goes', when:S=> !!S.page && !!S.share, o:[['any', 'Anywhere'], ['same', 'To its start']]}, {k:'size', t:'Tokens on a page', when:S=> !!S.page, o:[[16, '16'], [128, '128'], [512, '512']]}],
    why(c, M){
      const e = `${c.n > 1 ? c.n + ' GPUs' : 'One GPU'} can do **${M.top.toFixed(1)} a second**, and ${c.rps.toFixed(1)} come.`;
      if(!c.page) return `For each chat **${kaiMb(M.one)}** are kept, in case it gets very long. It uses ${kaiMb(M.real)} of them. So after ${M.seats} chats the memory is full of nothing. ${e}`;
      if(!c.share) return `Pages are handed out when they are needed, so ${M.seats} chats fit. But the same ${SAME} tokens are kept **${M.seats} times**. ${e}`;
      if(c.send==='any' && c.n > 1) return `Each GPU keeps the starts of **all ${c.kinds} customers**, ${kaiMb(M.starts)}, because any chat can come to it. ${e}`;
      return `Each GPU keeps ${Math.round(M.here)} starts, once each, and has room for **${M.seats} chats**. ${e}`;
    },
    goals:[
      {text:'Get **1.2 chats** a second through one GPU.', test:(c, M)=> c.n===1 && c.rps >= 1.17 && !M.stuck, win:'Nothing was added. The memory was there all the time, kept free for nobody.'},
      {text:'Give each GPU room for **more than 50** chats, with all 40 customers.', test:(c, M)=> M.seats > 50 && c.kinds===40, win:'One copy of a start, and only where its customers go.'},
      {text:'Answer **8 a second** with at most 4 GPUs.', test:(c, M)=> c.n <= 4 && c.rps >= 7.8 && !M.stuck, win:'Fourteen times as many as with whole books on one GPU.'},
    ],
  },
};
}
