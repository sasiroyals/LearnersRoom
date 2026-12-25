/* 14-quantization.js: the live chapter "Quantization". Fewer digits for each number of the model: it gets smaller, needs fewer GPUs, and is a
   little wrong. How wrong is not guessed: random weights are really rounded, and the error decides how often an answer tips over. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiGb, kaiLoad, kaiMap, kaiMonth, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRand, kRow } from './13u-live-kit.js';
import { AI_GPUS, aiServe } from './70-aisd-0-model.js';
{
const P = 1000, O = 250, DOTS = 8, FULL = .8, GROUP = 32, EASY = 2, HARD = .3;   /* tokens in and out; seats drawn; how full servers may get; numbers that share one scale; how far, at most, the best word is ahead of the second one: in a chat, and in a sum */
/* rps questions a second; bits for each number; what: the large model on large GPUs, or the small one on small ones; math: questions with sums are looked at */
const base = {rps:2, bits:16, what:'big'};
const HW = {big:{gpu:'h100', model:'70b', name:'70 billion', sizes:[1, 2, 4, 8]}, mid:{gpu:'h100', model:'8b', name:'8 billion', sizes:[1]}, small:{gpu:'l4', model:'8b', name:'8 billion', sizes:[1]}};
/* 32 numbers share one scale: the largest of them gets the highest level, all others are rounded to the next one */
const rounded = (xs, bits)=>{ const top = Math.pow(2, bits - 1) - 1, m = Math.max(...xs.map(Math.abs)), step = m/top; return xs.map(x=> Math.round(x/step)*step); };
const error = kKeep(({bits})=>{ if(bits >= 16) return 0; const R = kRand(11), g = ()=> Math.sqrt(-2*Math.log(1 - R()))*Math.cos(2*Math.PI*R()); let e = 0, a = 0; for(let k = 0; k < 400; k++){ const x = Array.from({length:GROUP}, g), y = rounded(x, bits); x.forEach((v, i)=>{ e += (v - y[i])**2; a += v*v; }); } return Math.sqrt(e/a); });
/* the sum behind a word is off by about this much; the answer changes when the second best was closer than that */
const tips = (bits, lead)=> error({bits})*Math.sqrt(2/Math.PI)/2/lead;
const fit = (what, bits)=>{ const h = HW[what], o = tp=> ({gpu:h.gpu, model:h.model, tp, bits, prompt:P, output:O}), tp = h.sizes.find(t=> aiServe(o(t)).batch >= 32) || h.sizes[h.sizes.length - 1]; return Object.assign(o(tp), {tp}); };
const solve = kKeep(c=>{
  const o = fit(c.what, c.bits), S = aiServe(o), n = Math.max(1, Math.ceil(c.rps/S.rps/FULL)), L = kaiLoad(Object.assign({rps:c.rps, n}, o));
  return {S, n, tp:o.tp, gpus:n*o.tp, size:S.weights, use:L.use, busy:L.use, month:kaiMonth(S, n), each:kaiEach(S), words:L.words, gen:L.gen, B:L.B, seats:S.batch, can:S.rps, err:error({bits:c.bits}), chat:tips(c.bits, EASY), sums:tips(c.bits, HARD), bad:0};
});
const zoom = c=> Math.max(1, c.rps/2.5), thin = c=> Math.max(1, Math.round(zoom(c)));
function run(c, n, seed, keep = true){ const M = solve(c), z = keep ? zoom(c) : 1; return kaiTalk({n, rate:c.rps/z, seed, keep, path:['u', 'rt', 'gpu'], read:M.S.prefill, write:M.gen - M.S.prefill, say:8}); }
const name = c=> HW[c.what].name;
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), w = c.what==='small' ? 'small GPU' : 'GPU';
  N.push(kPart('rt', 'gateway', 'Router', ...kAt(3.7, 0), {tag:''}), kPart('gpu', 'gpu', M.gpus > 1 ? M.gpus + ' ' + w + 's' : 'One ' + w, ...kAt(7.4, 0), Object.assign({n:Math.min(8, M.gpus)}, kLoad(M.use)))); E.push(['u', 'rt'], ['rt', 'gpu']);
  N.push(kPart('w', 'blob', tight ? 'The model' : 'The model, ' + c.bits + ' bits', ...kAt(7.3, 2.7), {low:1, small:1, tag:kaiGb(M.size), state:c.bits===4 ? 'warm' : 'ok'})); E.push(['w', 'gpu']);
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), BITS = [16, 8, 4], pct = v=> v < .0005 ? 'none' : (v*100).toFixed(1) + '%';
const SOME = [.7312, -.2045, .0587, -1], say = v=> (v < 0 ? '–' : '') + Math.abs(v).toFixed(4);
const PANELS = {
  size:(c, M)=> ['Bytes for a number', kBars(BITS.map(b=>{ const s = aiServe(fit(c.what, b)).weights; return [b + ' bits', s, kaiGb(s), b===16 ? 'bad' : '', c.bits===b]; })) + kRow('Numbers in the model', name(c)) + kRow('Bytes for each', c.bits/8) + kRow('GPUs for a copy', M.tp, M.tp > 2 ? 'bad' : 'good') + kRow('In a month', kaiUsd(M.month))],
  round:(c, M)=>{ const a = rounded(SOME, 8), b = rounded(SOME, 4); return ['Fewer digits', SOME.slice(0, 3).map((v, i)=> kRow(say(v), `${say(a[i])} · ${say(b[i])}`)).join('') + kRow('Steps there are', '255 · 15') + kRow('Off by, on average', `${pct(error({bits:8}))} · ${pct(error({bits:4}))}`, 'warm') + kRow('', '8 bits · 4 bits')]; },
  mem:(c, M)=>{ const all = M.tp*AI_GPUS[HW[c.what].gpu].mem, w = M.size/all, k = Math.min(M.B, M.seats)*M.S.kvSeq/all; return [M.tp > 1 ? M.tp + ' GPUs, together' : 'The memory of a GPU', kaiMap([['w', w, 'the model'], ['k', k, 'chats'], ['r', Math.min(.1, 1 - w - k), 'kept back'], ['f', Math.max(0, .9 - w - k), '']]) + kRow('Room for', kN(M.seats) + ' chats', 'good') + kBars(BITS.map(b=>{ const X = like(c, {bits:b}); return [b + ' bits', X.month, kaiUsd(X.month), b===16 ? 'bad' : '', c.bits===b]; })) + kRow('GPUs', M.gpus)]; },
  test:(c, M)=> ['Tested on your own questions', kBars(BITS.slice(1).flatMap(b=> [[`Chat, ${b} bits`, tips(b, EASY), pct(tips(b, EASY)), 'good', c.bits===b], [`Sums, ${b} bits`, tips(b, HARD), pct(tips(b, HARD)), tips(b, HARD) > .05 ? 'bad' : 'good', c.bits===b]])) + kRow('It shows how many', 'answers changed') + kRow('In a sum', 'the best wins just', 'warm')],
  same:(c, M)=> ['An answer costs', kBars(BITS.map(b=>{ const X = like(c, {bits:b}); return [b + ' bits', X.each, kaiUsd(X.each), '', c.bits===b]; })) + kRow('Room for chats', BITS.map(b=> like(c, {bits:b}).seats).join(' · ')) + kRow('Held up by', M.S.memBound ? 'its memory' : 'its arithmetic', M.S.memBound ? 'bad' : '') + kRow('Fewer bits', like(c, {bits:8}).each < like(c, {bits:16}).each*.95 ? 'pay here' : 'change nothing here', like(c, {bits:8}).each < like(c, {bits:16}).each*.95 ? 'good' : 'bad')],
  pick:(c, M)=> ['Which one?', BITS.map(b=>{ const X = like(c, {bits:b}); return kRow(b + ' bits', `${X.gpus} GPU${X.gpus > 1 ? 's' : ''}, ${pct(X.sums)} of sums`, b===c.bits ? 'good' : ''); }).join('') + kRow('Begin with', '8 bits', 'good') + kRow('4 bits only if', 'your test says so', 'warm') + kRow('Or for sums', 'a copy with 16')],
  sum:(c, M)=>{ const a = like(c, {bits:16}); return ['The whole design', kRow('The model', kaiGb(M.size), 'good') + kRow('It was', kaiGb(a.size), 'bad') + kRow('GPUs', `${M.gpus} instead of ${a.gpus}`, 'good') + kRow('In a month', kaiUsd(M.month), 'good') + kRow('Before', kaiUsd(a.month), 'bad') + kRow('Other answers in a chat', pct(M.chat), 'good') + kRow('And in sums', pct(M.sums), 'good')]; },
};
SD_LIVE.quantization = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'to the GPU']], warm:c=> Math.min(26000, 3000 + solve(c).gen*1100),
  cards:(c, M)=> [{k:'size', t:'The model', v:M.size, fmt:kaiGb, tone:''}, {k:'gpus', t:'GPUs', v:M.gpus, fmt:kN, tone:''}, {k:'month', t:'In a month', v:M.month, fmt:kaiUsd, tone:''}, {k:'sums', t:'Sums that change', v:M.sums, fmt:pct, tone:M.sums > .05 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', v=> v + '/s'], ['bits', 'Bits for a number', kN], ['what', 'Model and GPU', v=> ({big:'70 billion, 80 GB', mid:'8 billion, 80 GB', small:'8 billion, 24 GB'})[v]]], [['The model', M=> M.size, kaiGb, true], ['GPUs', M=> M.gpus, kN, true], ['In a month', M=> M.month, kaiUsd, true], ['Sums that change', M=> M.sums, pct, true]]),
  operate:{
    start:{rps:2}, rps:[1, 40], rate:'Questions', panels:[['mem', 'The memory'], ['test', 'The test'], ['same', 'The price'], ['round', 'The digits']],
    segs:[{k:'bits', t:'Bits for a number', o:[[16, '16'], [8, '8'], [4, '4']]}, {k:'what', t:'Model and GPU', o:[['big', '70 billion, 80 GB'], ['mid', '8 billion, 80 GB'], ['small', '8 billion, 24 GB']]}],
    why(c, M){
      const s = `**${kaiGb(M.size)}** of model on ${M.gpus} GPU${M.gpus > 1 ? 's' : ''}, ${kaiUsd(M.month)} a month.`;
      if(c.bits===16) return `Every number has all its digits. ${s}`;
      return `${s} The rounding changes ${pct(M.chat)} of the answers in a chat, and **${pct(M.sums)}** of the sums${M.sums > .05 ? ', where the right digit wins only just' : ''}.`;
    },
    goals:[
      {text:'Run the **70 billion** model for under **$6,000** a month.', test:(c, M)=> c.what==='big' && M.month < 6000, win:'One GPU instead of four. Now look at the sums.'},
      {text:'Now with **under 2%** of the sums changed, and under $11,000.', test:(c, M)=> c.what==='big' && M.sums < .02 && M.month < 11000, win:'Half the digits cost you next to nothing.'},
      {text:'Take the small GPUs, 10 a second, for **under $3,000** a month.', test:(c, M)=> c.what==='small' && c.rps >= 9.8 && M.month < 3000, win:'Where memory is short, fewer bits are more answers.'},
    ],
  },
};
}
