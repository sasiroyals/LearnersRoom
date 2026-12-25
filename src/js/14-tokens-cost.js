/* 14-tokens-cost.js: the live chapter "Tokens". The same number of questions, and a bill that grows with every turn of a chat, because the
   model remembers nothing and has to read it all again. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiLoad, kaiMonth, kaiPer, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
{
const RULES = 500, ASK = 50, KEEP = 3, NOTE = 150, FULL = .8;   /* tokens of the instructions in front of each chat, and of a question; turns that are kept word for word; tokens of the summary of all older ones; how full servers may get */
/* rps questions a second; doc: tokens of a paper that is sent along; turn: which turn of the chat; trim: old turns are summed up; reuse: the instructions are worked out once; out: tokens of an answer; model */
const base = {rps:10, doc:0, turn:1, trim:0, reuse:0, out:200, model:'8b'};
const sent = c=>{ const old = c.turn - 1, kept = c.trim ? Math.min(KEEP, old) : old, note = c.trim && old > KEEP ? NOTE : 0; return RULES + c.doc + note + kept*(ASK + c.out) + ASK; };
const load = c=>{ const P = sent(c), L = kaiLoad({rps:.001, prompt:P, output:c.out, shared:c.reuse ? RULES : 0, model:c.model, tp:c.model==='70b' ? 4 : 1}), S = L.S, n = Math.max(1, Math.ceil(c.rps/S.rps/FULL)), R = kaiLoad({rps:c.rps, n, prompt:P, output:c.out, shared:c.reuse ? RULES : 0, model:c.model, tp:S.tp}); return {S, P, n, R}; };
const solve = kKeep(c=>{ const {S, P, n, R} = load(c); return {P, n, use:R.use, busy:R.use, each:kaiEach(S)/FULL, month:kaiMonth(S, n), can:S.rps, tokens:c.rps*(P + c.out), read:S.prefill, gen:R.gen, bad:0, gpus:n*S.tp}; });
const thin = c=> Math.max(1, Math.round(c.rps/6));
function run(c, n, seed, keep = true){ const M = solve(c); return kaiTalk({n, rate:c.rps/(keep ? thin(c) : 1), seed, keep, path:['u', 'gw', 'gpu'], read:M.read, write:M.gen - M.read, say:Math.max(2, Math.min(8, Math.round(c.out/50)))}); }
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('gw', 'gateway', tight ? 'Counts' : 'Counts tokens', ...kAt(3.7, 0), {tag:kN(M.P) + ' in', state:M.P > 4000 ? 'over' : M.P > 2000 ? 'warm' : 'ok'}), kPart('gpu', 'gpu', M.gpus > 1 ? M.gpus + ' GPUs' : 'One GPU', ...kAt(7.4, 0), Object.assign({n:Math.min(6, M.gpus)}, kLoad(M.use)))); E.push(['u', 'gw'], ['gw', 'gpu']);
  if(c.trim){ N.push(kPart('note', 'worker', tight ? 'Sums up' : 'Sums up the old', ...kAt(3.8, 2.7), {low:1, small:1, tag:''})); E.push(['gw', 'note']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  cut:(c, M)=> ['“How tall is the Eiffel Tower?”', kRow('Cut into', 'How · tall · is …') + kRow('Your question', 'about ' + ASK + ' tokens') + kRow('Rules in front', RULES + ' tokens') + kRow('The answer', c.out + ' tokens') + kRow('Costs', kaiUsd(M.each), 'good') + kRow('GPUs', M.gpus)],
  doc:(c, M)=>{ const a = like(c, {doc:0}), b = like(c, {doc:7450}); return ['The same question', kBars([['Alone', a.P, kN(a.P) + ' tokens', '', !c.doc], ['With 15 pages', b.P, kN(b.P) + ' tokens', 'bad', !!c.doc]]) + kRow('Costs alone', kaiUsd(a.each)) + kRow('With 15 pages', kaiUsd(b.each), 'bad') + kRow('One GPU can do', kaiPer(M.can), M.can < 8 ? 'bad' : 'good') + kRow('Still counts as', 'one question', 'warm')]; },
  chat:(c, M)=> [`Turn ${c.turn} of a chat`, kBars([1, 5, 10, 20].map(t=>{ const p = sent(Object.assign({}, c, {turn:t})); return ['Turn ' + t, p, kN(p) + ' in', p > 3000 ? 'bad' : '', t===c.turn]; })) + kRow('Your new words', ASK + ' tokens') + kRow('Read again', kN(M.P - ASK) + ' tokens', M.P > 3000 ? 'bad' : '')],
  sum20:(c, M)=>{ const a = like(c, {trim:0, turn:20}), b = like(c, {trim:1, turn:20}); return ['Turn 20', kRow('Word for word', c.trim ? 'the last ' + KEEP + ' turns' : 'all 19 turns', c.trim ? 'good' : 'bad') + kRow('Older ones', c.trim ? `a ${NOTE} token note` : '–') + kBars([['All of it', a.each, kaiUsd(a.each), 'bad', !c.trim], ['Last ' + KEEP + ' + note', b.each, kaiUsd(b.each), 'good', !!c.trim]]) + kRow('GPUs', M.gpus) + kRow('Forgets', c.trim ? 'a detail of turn 2' : 'nothing', c.trim ? 'warm' : '')]; },
  reuse:(c, M)=> ['The rules in front', kRow('“You are a helpful …”', RULES + ' tokens') + kRow('The same for', 'everybody') + kRow('Worked out', c.reuse ? 'once, then kept' : 'for each question', c.reuse ? 'good' : 'bad') + kRow('Read anew', kN(M.P - (c.reuse ? RULES : 0)) + ' tokens') + kRow('Costs', kaiUsd(M.each), 'good')],
  out:(c, M)=> ['Long answers', kBars([100, 200, 800].map(o=>{ const X = like(c, {out:o, turn:1}); return [o + ' tokens', X.each, kaiUsd(X.each), o===800 ? 'bad' : '', c.out===o]; })) + kRow('It takes', M.gen.toFixed(1) + ' s') + kRow('“Keep it short”', 'is a saving', 'good')],
  model:(c, M)=>{ const a = like(c, {model:'8b'}), b = like(c, {model:'70b'}); return ['Small or large model', kBars([['8 billion', a.each, kaiUsd(a.each), 'good', c.model==='8b'], ['70 billion', b.each, kaiUsd(b.each), 'bad', c.model==='70b']]) + kRow('GPUs for a copy', c.model==='70b' ? 4 : 1) + kRow('In a month', kaiUsd(M.month)) + kRow('Better at', 'hard questions')]; },
  sum:(c, M)=>{ const a = solve(Object.assign({}, base, {rps:c.rps, turn:20})); return ['The whole design', kRow('Questions', kaiPer(c.rps)) + kRow('Tokens', kN(M.tokens) + ' a second') + kRow('Costs', kaiUsd(M.each) + ' each', 'good') + kRow('Before', kaiUsd(a.each), 'bad') + kRow('GPUs', `${M.gpus} instead of ${a.gpus}`, 'good') + kRow('In a month', kaiUsd(M.month))]; },
};
SD_LIVE['tokens-cost'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'tokens to read']], warm:()=> 8000,
  cards:(c, M)=> [{k:'rps', t:'Questions', v:c.rps, fmt:kaiPer, tone:''}, {k:'in', t:'Tokens in each', v:M.P, fmt:kN, tone:M.P > 4000 ? 'bad' : M.P > 2000 ? 'warm' : 'good'}, {k:'each', t:'An answer costs', v:M.each, fmt:kaiUsd, tone:M.each > 3e-4 ? 'bad' : 'good'}, {k:'month', t:'In a month', v:M.month, fmt:kaiUsd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['doc', 'A paper with it', v=> v ? '15 pages' : 'none'], ['turn', 'Turn of the chat', kN], ['trim', 'Old turns', v=> v ? 'are summed up' : 'are sent again'], ['reuse', 'The rules in front', v=> v ? 'are kept ready' : 'are read each time'], ['out', 'Tokens of an answer', kN], ['model', 'The model', v=> v==='8b' ? '8 billion' : '70 billion']], [['Tokens in each', M=> M.P, kN, true], ['An answer costs', M=> M.each, kaiUsd, true], ['GPUs', M=> M.gpus, kN, true], ['In a month', M=> M.month, kaiUsd, true]]),
  operate:{
    start:{rps:40, turn:20, out:200}, rps:[5, 200], rate:'Questions', panels:[['chat', 'The chat'], ['sum20', 'Old turns'], ['out', 'The answer'], ['model', 'The model']],
    segs:[{k:'turn', t:'Turn of the chat', o:[[1, '1'], [5, '5'], [10, '10'], [20, '20']]}, {k:'trim', t:'Old turns', o:[[0, 'Sent again'], [1, 'Summed up']]}, {k:'reuse', t:'The rules in front', o:[[0, 'Read each time'], [1, 'Kept ready']]}, {k:'out', t:'Tokens of an answer', o:[[100, '100'], [200, '200'], [800, '800']]}, {k:'model', t:'The model', o:[['8b', '8 billion'], ['70b', '70 billion']]}],
    why(c, M){
      const p = `At ${kaiPer(c.rps)}, that is **${M.gpus} GPU${M.gpus > 1 ? 's' : ''}** and ${kaiUsd(M.month)} a month.`;
      if(c.model==='70b') return `The large model has nearly nine times as many numbers to go through for each token. ${p}`;
      if(M.P > 4000) return `You type ${ASK} new tokens, and the model reads **${kN(M.P)}**, because it remembers nothing from before. ${p}`;
      if(c.out > 400) return `The answer is **${c.out} tokens** long, and each of them is a step through the whole model. ${p}`;
      return `Each question brings ${kN(M.P)} tokens and gets ${c.out} back. It costs **${kaiUsd(M.each)}**. ${p}`;
    },
    goals:[
      {text:'It is turn 20. Send **fewer than 1,600 tokens** with each question.', test:(c, M)=> c.turn===20 && M.P < 1600, win:'The last few turns word for word, and a short note for the rest.'},
      {text:'Get an answer **under 0.01 ¢**, still at turn 20.', test:(c, M)=> c.turn===20 && c.model==='8b' && M.each < 1e-4, win:'Read less, and do not read the same thing twice.'},
      {text:'Answer **120 a second** with at most **5 GPUs**.', test:(c, M)=> c.turn===20 && c.rps >= 117 && M.gpus <= 5, win:'The number of questions is the same. The number of tokens is not.'},
    ],
  },
};
}
