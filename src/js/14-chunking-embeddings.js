/* 14-chunking-embeddings.js: the live chapter "Chunking and the embedding pipeline". A travel policy is really cut here (aiChunk), and you see
   whether its answer stays in one piece. How long the encoder needs comes from aiEmbed. */
import { SD_LIVE } from './13s-story.js';
import { kaiGb, kaiLanes, kaiSec, kaiUsd } from './13u-live-ai.js';
import { AI_DOC, AI_DOC_ANS, aiChunk, aiTok } from './13u-live-find.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRow } from './13u-live-kit.js';
import { AI_ENCODERS, aiEmbed, aiVector } from './70-aisd-1-retrieval.js';
{
const TOKENS = 3000, LIB = 200000, WHOLE = 8000, SENT = 5;   /* tokens of a document, documents in the library, "not cut at all", pieces that go into a prompt */
/* rps documents a second; size: tokens of a piece; ov: how much of a piece is said again in the next; model: how large the encoder is; n: its GPUs; ask: people ask questions; mix: the questions go through another encoder */
const base = {rps:.4, size:WHOLE, ov:0, model:'base', n:1, ask:0, mix:0};
/* the sample is a quarter of a page like those in the library, so its pieces are a quarter of the size, too */
const cut = kKeep(c=>{
  const all = AI_DOC.length, a = AI_DOC.indexOf(AI_DOC_ANS), b = a + AI_DOC_ANS.length, L = c.size >= WHOLE ? [AI_DOC] : aiChunk(AI_DOC, c.size/4, Math.round(c.size/4*c.ov));
  const P = L.map(t=>{ const s = AI_DOC.indexOf(t), e = s + t.length, x = Math.max(a, s), y = Math.min(b, e); return {s:s/all, e:e/all, x:x/all, y:y/all, part:Math.max(0, y - x)/(b - a), full:x===a && y===b, len:t.length}; });
  const best = P.slice().sort((p, q)=> q.part - p.part || p.len - q.len)[0]; return {P, whole:best.full, part:best.part, focus:best.part*(b - a)/best.len};
});
const solve = kKeep(c=>{
  const D = cut({size:c.size, ov:c.ov}), E = aiEmbed({model:c.model, chunk:Math.min(c.size, TOKENS)}), fresh = c.size*(1 - c.ov), per = c.size >= WHOLE ? 1 : Math.ceil(TOKENS/fresh), sec = per*Math.min(c.size, TOKENS)/E.tokS, use = c.rps*sec/c.n;
  const chunks = c.size >= WHOLE ? LIB : Math.ceil(LIB*TOKENS/fresh), hours = LIB*sec/c.n/3600, V = aiVector({n:chunks, dims:E.E.dims});
  const o = {whole:D.whole, part:D.part, focus:c.mix ? 0 : D.focus, cut:D.P.length, per, E, sec, use, busy:use, chunks, hours, usd:hours*c.n*E.usdHour, V, prompt:SENT*Math.min(c.size, TOKENS), cap:c.n/sec, bad:0};
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:o.cap}) : o;
});
const thin = c=> Math.max(1, Math.round(c.rps/.6));
/* a document on the board: cut into the pieces of the sample, each through the encoder and into the store. A question goes the other way. */
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, H = 500; let S = null, K = null;
  return kPlay({n, rate:c.rps/z, seed, keep, even:c.rps < 1, setup(s){ S = s.st('em', 1); K = s.st('cut', 4);
    if(keep && c.ask) for(let i = 1; i < 400; i++) s.at(i*1700, ()=> s.side(function*(){ yield ['go', 'u', 'app', H, 'req']; const q = c.mix ? 'em2' : 'em'; yield ['go', 'app', q, H, 'up']; yield 200; yield ['back', 'app', q, H, 'res']; yield ['go', 'app', 'v', H, 'up']; yield ['back', 'app', 'v', H, c.mix ? 'fail' : 'res']; yield ['back', 'u', 'app', H, c.mix ? 'fail' : 'res']; })); },
    *make(r, s){
      yield ['go', 'docs', 'cut', H, 'req']; yield ['in', K, 400, 'docs', 'req'];
      yield ['all', Array.from({length:M.cut}, (_, i)=> (function*(){ yield i*170; yield ['go', 'cut', 'em', H, 'up']; yield ['in', S, Math.max(30, M.sec*1000/M.cut*z), 'cut', 'up']; yield ['go', 'em', 'v', H, 'res']; })())];
    }});
}
function scene(c, tight){
  const N = [kPart('docs', 'blob', 'Documents', ...kAt(0, -.6), {tag:'200,000'})], G = []; if(c.off) return {nodes:N, edges:G}; const M = solve(c), a = c.ask;
  N.push(kPart('cut', 'worker', 'Cutter', ...kAt(2.6, -.6), {tag:c.size >= WHOLE ? 'cuts nothing' : `${M.per} pieces each`}), kPart('em', 'embed', c.n > 1 ? c.n + ' encoders' : 'Encoder', ...kAt(5.2, -.6), Object.assign({n:Math.min(4, c.n)}, kLoad(M.use))), kPart('v', 'vector', 'Store', ...kAt(7.9, -.6), {tag:c.size >= WHOLE ? '' : kN(M.chunks) + ' lists'})); G.push(['docs', 'cut'], ['cut', 'em'], ['em', 'v']);
  if(a){ N.push(kPart('u', 'client', 'Ann', ...kAt(1.4, 2.5), {small:1}), kPart('app', 'app', 'Questions', ...kAt(4.2, 2.5), {low:1})); G.push(['u', 'app'], ['app', 'v'], c.mix ? ['app', 'em2'] : ['app', 'em']); if(c.mix) N.push(kPart('em2', 'embed', 'Another one', ...kAt(7, 3.6), {low:1, small:1, state:'over', tag:'other numbers'})); }
  return {nodes:N, edges:G};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), size = s=> s >= WHOLE ? 'whole' : kN(s);
/* the document as a line for each piece. Green: the answer, whole. Red: a part of it. */
const strip = c=> kaiLanes(cut({size:c.size, ov:c.ov}).P.map(p=> [[p.s, p.e, 's'], ...(p.part > .02 ? [[p.x, p.y, p.full ? 'k' : 'r']] : [])]), 1, [['s', 'a piece'], cut({size:c.size, ov:c.ov}).whole ? ['k', 'the answer'] : ['r', 'a part of it']]);
const PANELS = {
  whole:(c, M)=> ['A document in one piece', strip(c) + kRow('“£180 in London”', 'one sentence') + kRow('Of the piece, that is', kPct(M.focus), 'bad') + kRow('The rest', 'flights, taxis, food') + kRow('The list means', 'a bit of all', 'bad') + kRow('To read', 'the whole document', 'warm')],
  cut:(c, M)=> ['The travel rules, cut up', strip(c) + kRow('Pieces', String(M.cut)) + kRow('The answer is', M.whole ? 'in one piece' : 'cut in two', M.whole ? 'good' : 'bad') + kRow('The best piece has', kPct(M.part) + ' of it', M.whole ? 'good' : 'bad') + kRow('Of that piece, it is', kPct(M.focus), M.focus > .3 ? 'good' : 'warm')],
  size:(c, M)=> ['How large a piece?', kBars([200, 400, 800, WHOLE].map(s=>{ const x = like(c, {size:s, ov:s >= WHOLE ? 0 : .25}); return [s >= WHOLE ? 'Not cut' : kN(s) + ' tokens', x.focus, kPct(x.focus), x.focus > .3 ? 'good' : x.focus < .15 ? 'bad' : '', s===c.size]; })) + kRow('Shown', 'share that answers') + kRow('Five pieces are', kN(M.prompt) + ' tokens', M.prompt > 3000 ? 'bad' : '') + kRow('Too small', 'cuts the fact', 'warm') + kRow('Too large', 'hides it', 'warm')],
  list:(c, M)=> ['A piece becomes a list', kRow('“Hotel stays in London…”', '') + kRow('becomes', '0.12, −0.80, 0.33 …') + kRow('How many numbers', kN(M.E.E.dims)) + kRow('It takes up', kN(M.V.vecBytes) + ' bytes') + kRow('Near in sense', 'near in numbers', 'good') + kRow('An encoder does', kN(M.E.chunkS) + ' a second', 'good')],
  lib:(c, M)=> ['The whole library', kRow('Documents', kN(LIB)) + kRow('Pieces', kN(M.chunks)) + kBars([1, 4, 16].map(n=>{ const x = like(c, {n}); return [n + (n > 1 ? ' encoders' : ' encoder'), x.hours, kaiSec(x.hours*3600), '', n===c.n]; })) + kRow('It costs', kaiUsd(M.usd), 'good') + kRow('The store needs', kaiGb(M.V.bytes))],
  model:(c)=> ['How large an encoder?', kBars(['small', 'base', 'large'].map(m=>{ const x = like(c, {model:m}); return [`${kN(AI_ENCODERS[m].dims)} numbers`, x.usd, kaiUsd(x.usd), m==='large' ? 'bad' : '', c.model===m]; })) + kRow('Shown', 'the whole library') + kRow('More numbers', 'finer meaning', 'good') + kRow('And', 'a larger store', 'warm') + kRow('A test with', 'your own questions')],
  mix:(c, M)=> ['Two encoders, two languages', kRow('Documents', 'the base encoder') + kRow('Questions', c.mix ? 'another one' : 'the base encoder', c.mix ? 'bad' : 'good') + kRow('Number 1 means', c.mix ? 'two things' : 'the same', c.mix ? 'bad' : 'good') + kRow('The nearest is', c.mix ? 'any page at all' : 'the right one', c.mix ? 'bad' : 'good') + kRow('An error', 'is not shown', c.mix ? 'bad' : '')],
  card:(c)=> ['On each piece', kRow('The text', 'Hotel stays in…') + kRow('From', 'Travel rules') + kRow('Part', '5, Hotels') + kRow('Link', 'to the page', 'good') + kRow('May be read by', 'all staff') + kRow('Cut at', 'ends of sentences', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Pieces of', kN(c.size) + ' tokens') + kRow('Said again', kPct(c.ov)) + kRow('The answer', M.whole ? 'in one piece' : 'cut in two', 'good') + kRow('Pieces', kN(M.chunks)) + kRow('Ready after', kaiSec(M.hours*3600), 'good') + kRow('For', kaiUsd(M.usd), 'good') + kRow('One encoder', c.mix ? 'no' : 'for both', 'good')],
};
SD_LIVE['chunking-embeddings'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'a piece']], warm:()=> 9000,
  cards:(c, M)=> [{k:'part', t:'The answer is', v:M.part, fmt:v=> v > .999 ? 'whole' : 'cut in two', tone:M.whole ? 'good' : 'bad'}, {k:'focus', t:'Share of its piece', v:M.focus, fmt:v=> v ? kPct(v) : 'lost', tone:M.focus > .3 ? 'good' : M.focus > .2 ? 'warm' : 'bad'}, {k:'prompt', t:'Five pieces', v:M.prompt, fmt:v=> kN(v) + ' tok.', tone:M.prompt > 3000 ? 'bad' : ''}, {k:'hours', t:'The library', v:M.hours, fmt:v=> kaiSec(v*3600), tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['size', 'Tokens in a piece', size], ['ov', 'Said again in the next', kPct], ['rps', 'Documents a second', v=> v < 1 ? v.toFixed(1) : kN(v)], ['model', 'The encoder is', v=> v==='base' ? 'middle-sized' : v], ['n', 'Encoders', kN], ['ask', 'People', v=> v ? 'ask questions' : 'do not ask yet'], ['mix', 'Questions use', v=> v ? 'another encoder' : 'the same encoder']], [['Of its piece, the answer is', M=> M.focus, v=> v ? kPct(v) : 'lost', false], ['Five pieces', M=> M.prompt, v=> kN(v) + ' tokens', true], ['Encoders', M=> M.use, v=> kPct(v) + ' busy', true]]),
  operate:{
    start:{rps:10, size:200, ask:1}, rps:[1, 300], rate:'New documents', panels:[['cut', 'The pieces'], ['size', 'The size'], ['lib', 'The library'], ['model', 'The encoder']],
    counts:[{k:'n', t:'Encoders', most:16}],
    segs:[{k:'size', t:'Tokens in a piece', o:[[200, '200'], [400, '400'], [800, '800'], [WHOLE, 'Not cut']]}, {k:'ov', t:'Said again', when:S=> S.size < WHOLE, o:[[0, 'Nothing'], [.25, 'A quarter']]}, {k:'model', t:'The encoder', o:[['small', 'Small'], ['base', 'Middle'], ['large', 'Large']]}, {k:'mix', t:'Questions use', o:[[0, 'The same one'], [1, 'Another one']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} documents a second are ${kN(c.rps*M.per)} pieces, and ${c.n > 1 ? c.n + ' encoders manage' : 'the encoder manages'} ${kN(M.cap*M.per)}. **The line grows**, and new pages cannot be found yet.`;
      if(c.mix) return `The pages and the questions are turned into numbers by **two encoders**. The numbers do not mean the same, so what lies near is there by chance.`;
      if(!M.whole) return `Your answer is **cut in two**. The best piece has ${kPct(M.part)} of it, so either the city is missing or the price.`;
      return `The answer is in one piece, and it is **${kPct(M.focus)}** of it. Five such pieces are ${kN(M.prompt)} tokens. The library makes ${kN(M.chunks)} pieces and is ready after ${kaiSec(M.hours*3600)}.`;
    },
    goals:[
      {text:'Get the answer **into one piece**, and at least **a third** of it.', test:(c, M)=> M.whole && M.focus > .33 && !M.stuck && !c.mix, win:'What one piece cuts off, the next one says again.'},
      {text:'Keep up with **100 new documents** a second.', test:(c, M)=> c.rps >= 98 && M.whole && !M.stuck && !c.mix, win:'Every piece stands alone, so more encoders simply share them.'},
      {text:'Read the **whole library** in under **10 minutes**.', test:(c, M)=> M.hours < 1/6 && M.whole && !M.stuck && !c.mix, win:'More encoders, or a smaller one. The bill is the same or less.'},
    ],
  },
};
}
