/* 14-gpu-memory.js: the live chapter "What fits on a GPU". The memory holds the model and, for each chat, all it has said so far. What is left
   after the model decides how many can talk at once. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiGb, kaiLoad, kaiMap, kaiMb, kaiPer, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_GPUS, AI_MEM_USE, aiServe } from './70-aisd-0-model.js';
{
const O = 250, DOTS = 8;   /* tokens of an answer; seats that are drawn */
/* rps chats a second; gpu; model; tp: GPUs that hold one model together; read: tokens somebody sends */
const base = {rps:.5, gpu:'l4', model:'8b', tp:1, read:1000};
const of = c=> ({gpu:c.gpu, model:c.model, tp:c.tp, prompt:c.read, output:O});
const solve = kKeep(c=>{
  const S = aiServe(of(c)), all = c.tp*AI_GPUS[c.gpu].mem, o = {S, all, model:S.weights, left:S.kvFree, one:S.kvSeq, seats:S.batch, mem:S.memBatch, can:S.rps, bad:0, usd:S.usdHour, each:S.batch ? kaiEach(S) : Infinity, none:!S.batch};
  if(!S.batch) return Object.assign(o, {use:Infinity, busy:Infinity, B:0, words:0, gen:0, stuck:true, come:c.rps, out:0});
  const L = kaiLoad(Object.assign(of(c), {rps:c.rps})); Object.assign(o, {use:L.use, busy:L.use, B:L.B, words:L.words, gen:L.gen}); return L.stuck ? Object.assign(o, {stuck:true, come:c.rps, out:S.rps}) : o;
});
const zoom = c=> Math.max(1, Math.min(solve(c).seats/DOTS, c.rps/2.5)), lit = c=> zoom(c) > 1 && zoom(c)===solve(c).seats/DOTS || solve(c).seats <= DOTS, thin = c=> Math.max(1, Math.round(zoom(c)));
function run(c, n, seed, keep = true){ const M = solve(c), z = keep ? zoom(c) : 1; return kaiTalk({n, rate:c.rps/z, seed, keep, path:['u', 'rt', 'gpu'], seats:M.none ? .5 : Math.max(1, Math.round(M.seats/z)), read:M.none ? 1 : M.S.prefill, write:M.none ? 1 : M.gen - M.S.prefill, say:14, no:M.none ? ()=> true : undefined}); }
const card = c=> c.gpu==='l4' ? 'small GPU' : 'large GPU';
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('rt', 'gateway', 'Router', ...kAt(3.7, 0), {tag:''}), kPart('gpu', 'gpu', c.tp > 1 ? c.tp + ' ' + card(c) + 's' : 'One ' + card(c), ...kAt(7.4, 0), Object.assign({n:Math.min(8, c.tp), pips:M.none || !lit(c) ? undefined : Math.min(DOTS, M.seats)}, M.none ? {tag:'Does not fit', state:'over'} : kLoad(M.use)))); E.push(['u', 'rt'], ['rt', 'gpu']);
  return {nodes:N, edges:E};
}
const map = (c, M)=>{ const over = 1 - AI_MEM_USE, w = Math.min(M.model/M.all, 1), k = M.none ? 0 : Math.min(M.B, M.seats)*M.one/M.all; return kaiMap([['w', w, 'the model'], ['k', k, 'chats'], ['r', Math.min(over, 1 - w - k), 'kept back'], ['f', Math.max(0, 1 - w - k - over), '']]); };
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  model:(c, M)=> ['The memory of the GPU', map(c, M) + kRow('It has', kaiGb(M.all)) + kRow('The model', kaiGb(M.model), 'warm') + kRow('8 billion numbers', '2 bytes each') + kRow('Left for chats', kaiGb(M.left), 'good')],
  chat:(c, M)=> ['The notebook of a chat', map(c, M) + kRow('For each token', Math.round(M.S.kvTok/1024) + ' KB') + kRow('Holds on average', kN(c.read + O/2) + ' tokens') + kRow('One chat', kaiMb(M.one), M.one > 5e8 ? 'bad' : '') + kRow('Left for chats', kaiGb(M.left)) + kRow('Room for', kN(M.seats) + ' chats', M.seats < 20 ? 'bad' : 'good')],
  full:(c, M)=> ['No room left', map(c, M) + kRow('Room for', kN(M.seats) + ' chats', M.stuck ? 'bad' : 'good') + kRow('One takes', Math.round(M.gen) + ' s') + kRow('So it can do', M.can.toFixed(1) + ' a second', M.stuck ? 'bad' : 'good') + kRow('There come', c.rps.toFixed(1) + ' a second')],
  papers:(c, M)=>{ const a = like(c, {read:1000}), b = like(c, {read:8000}); return ['A chat and a paper', kBars([['A chat', a.one, kaiMb(a.one), '', c.read===1000], ['A paper', b.one, kaiMb(b.one), 'bad', c.read===8000]]) + kRow('Room for chats', kN(a.seats), 'good') + kRow('Room for papers', kN(b.seats), 'bad') + kRow('It can do', (M.can < 1 ? M.can.toFixed(2) : M.can.toFixed(1)) + ' a second', M.stuck ? 'bad' : 'good')]; },
  gpu:(c, M)=>{ const a = like(c, {gpu:'l4', tp:1}), b = like(c, {gpu:'h100', tp:1}); return ['A small one, a large one', kBars([['24 GB', a.seats, kN(a.seats) + ' chats', '', c.gpu==='l4'], ['80 GB', b.seats, kN(b.seats) + ' chats', 'good', c.gpu==='h100']]) + kRow('Reads', '300 or 3,350 GB/s') + kRow('An hour', `${kaiUsd(a.usd)} or ${kaiUsd(b.usd)}`) + kRow('An answer', `${kaiUsd(a.each)} or ${kaiUsd(b.each)}`, 'good')]; },
  split:(c, M)=> [c.tp > 1 ? c.tp + ' GPUs hold it together' : 'Too large', map(c, M) + kRow('The model', kaiGb(M.model), M.none ? 'bad' : 'warm') + kRow('They have', kaiGb(M.all*AI_MEM_USE) + ' to use', M.none ? 'bad' : '') + kRow('Left for chats', M.none ? 'nothing' : kaiGb(M.left), M.seats < 20 ? 'bad' : 'good') + kRow('Room for', M.none ? 'nobody' : kN(M.seats) + ' chats', M.seats < 20 ? 'bad' : 'good') + kRow('An answer costs', kaiUsd(M.each), M.each > 1e-3 ? 'bad' : 'good')],
  sum:(c, M)=> ['The sum that comes first', kRow('The memory', kaiGb(M.all)) + kRow('Keep back a tenth', '– ' + kaiGb(M.all*(1 - AI_MEM_USE))) + kRow('The model', '– ' + kaiGb(M.model)) + kRow('Left', kaiGb(M.left), 'good') + kRow('÷ one chat', kaiMb(M.one)) + kRow('Room for', kN(M.mem) + ' chats', 'good') + kRow('It uses', M.mem > 256 ? '256 at most' : 'all of them')],
};
SD_LIVE['gpu-memory'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'to the GPU']], warm:c=> Math.min(26000, 3000 + solve(c).gen*1100),
  cards:(c, M)=> [{k:'rps', t:'Chats', v:c.rps, fmt:v=> v < 10 ? v.toFixed(1) + '/s' : Math.round(v) + '/s', tone:''}, {k:'left', t:'Left after the model', v:M.left, fmt:kaiGb, tone:M.left < 4e9 ? 'bad' : M.left < 1e10 ? 'warm' : 'good'}, {k:'seats', t:'Room for', v:M.seats, fmt:v=> kN(v) + ' chats', tone:M.seats < 10 ? 'bad' : M.seats < 40 ? 'warm' : 'good'}, {k:'can', t:'It can do', v:M.can, fmt:v=> v < 1 && v > 0 ? v.toFixed(2) + '/s' : v.toFixed(1) + '/s', tone:M.stuck ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Chats', kaiPer], ['read', 'Tokens somebody sends', kN], ['gpu', 'The GPU has', v=> v==='l4' ? '24 GB' : '80 GB'], ['model', 'The model', v=> v==='8b' ? '8 billion' : '70 billion'], ['tp', 'GPUs for one model', kN]], [['Left after the model', M=> M.left, kaiGb, false], ['Room for chats', M=> M.seats, kN, false], ['It can do', M=> M.can, v=> v.toFixed(1) + '/s', false], ['An answer costs', M=> M.each, v=> isFinite(v) ? kaiUsd(v) : 'nothing works', true]]),
  operate:{
    start:{rps:2}, rps:[1, 24], rate:'Chats', panels:[['full', 'The memory'], ['papers', 'Papers'], ['gpu', 'The GPU'], ['sum', 'The sum']],
    segs:[{k:'gpu', t:'The GPU has', o:[['l4', '24 GB'], ['h100', '80 GB']]}, {k:'model', t:'The model', o:[['8b', '8 billion'], ['70b', '70 billion']]}, {k:'tp', t:'GPUs for one model', o:[[1, '1'], [2, '2'], [4, '4'], [8, '8']]}, {k:'read', t:'Tokens somebody sends', o:[[1000, '1,000'], [4000, '4,000'], [8000, '8,000']]}],
    why(c, M){
      if(M.none) return `The model needs **${kaiGb(M.model)}**, and ${c.tp > 1 ? 'these GPUs have' : 'this GPU has'} ${kaiGb(M.all*AI_MEM_USE)} to use. ${M.model > M.all*AI_MEM_USE ? 'It cannot even be loaded.' : 'Nothing is left for a single chat.'}`;
      return `After the model, **${kaiGb(M.left)}** are left. One chat needs ${kaiMb(M.one)}, so ${kN(M.seats)}${M.mem > 256 ? ' (the most a server takes)' : ''} can talk at once. That makes **${M.can.toFixed(M.can < 1 ? 2 : 1)} a second**, and ${kaiPer(c.rps)} come.`;
    },
    goals:[
      {text:'Get **2 chats** a second through.', test:(c, M)=> !M.stuck && c.rps >= 1.96 && c.model==='8b', win:'More memory is more seats, and more seats are more answers.'},
      {text:'Load the **70 billion** model, for 2 a second.', test:(c, M)=> !M.stuck && c.rps >= 1.96 && c.model==='70b', win:'That it fits is not enough. The chats have to fit as well.'},
      {text:'Now let them send **8,000 tokens** each, still 2 a second with the large model.', test:(c, M)=> !M.stuck && c.rps >= 1.96 && c.model==='70b' && c.read===8000, win:'Long papers need memory and sums. The sum told you so.'},
    ],
  },
};
}
