/* 14-streaming-tokens.js: the live chapter "Streaming answers". The GPU writes at the same speed all the time. What changes is when you
   see it: held back by a part on the way, cut off by a clock, or lost in a tunnel. */
import { SD_LIVE } from './13s-story.js';
import { kaiLoad, kaiPer, kaiSec, kaiTalk } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
{
const P = 1000, O = 250, NET = .04, EVENT = 200, HEAP = 16384, READS = 5, TOOL = 75, IDLE = 60, BEAT = 15, CUT = .03, AT = .5, LEFT = .1;   /* bytes of one small message with a token in it; bytes a part on the way collects before it sends on; tokens a person reads in a second; s a tool needs; s of silence after which the balancer hangs up; s between two signs of life; connections that break, in the middle; people who leave for each second they see nothing */
/* rps answers a second; stream; heap: the balancer collects before it sends; tool: the model looks something up in the middle; beat: a sign of life; cut: some connections break; keep: the router keeps what it sent, with numbers */
const base = {rps:5, stream:0, heap:1, tool:0, beat:0, cut:0, keep:0, n:1};
const solve = kKeep(c=>{
  const L = kaiLoad({rps:c.rps, n:c.n, prompt:P, output:O}), first = L.first + NET, all = L.gen + NET + (c.tool ? TOOL : 0), chunk = Math.min(O, Math.round(HEAP/EVENT)), held = c.stream && c.heap, see = !c.stream ? all : held ? L.S.prefill + chunk*L.step + NET : first;
  const hung = c.tool && !(c.stream && c.beat) ? 1 : 0, lost = c.cut && !(c.stream && c.keep) ? CUT : 0, waste = lost*AT;
  return {see, first, all, words:L.words, step:L.step, B:L.B, use:L.use, busy:L.use, chunk, hung, lost, waste, open:c.rps*all, read:L.S.prefill, gen:L.gen, leave:1 - Math.exp(-LEFT*Math.max(0, see - .5)), bad:Math.max(hung, lost), stuck:L.stuck, come:c.rps, out:L.out};
});
const thin = c=> Math.max(1, Math.round(c.rps/5));
function run(c, n, seed, keep = true){
  const M = solve(c), heap = c.stream && c.heap, say = !c.stream ? 1 : heap ? Math.ceil(O/M.chunk) : 8;
  return kaiTalk({n, rate:c.rps/(keep ? thin(c) : 1), seed, keep, path:['u', 'lb', 'rt', 'gpu'], read:M.read, write:(M.gen - M.read)*1.02, stream:c.stream, say, no:(s, r)=> c.cut && !(c.stream && c.keep) && s.R() < CUT*2,
    also(s){ if(!c.beat) return; const g = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['back', 'lb', 'rt', 300, 'cdc']; yield ['back', 'u', 'lb', 300, 'cdc']; }); s.at(s.t + 1500, g); }; g(); }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('lb', 'lb', tight ? 'Balancer' : 'Load balancer', ...kAt(2.9, 0), M.hung ? {tag:'Hangs up', state:'over'} : c.stream && c.heap ? {tag:'Collects', state:'warm'} : {tag:''}), kPart('rt', 'gateway', 'Router', ...kAt(5.7, 0), {tag:c.keep ? 'keeps a copy' : ''}), kPart('gpu', 'gpu', 'GPU', ...kAt(8.5, 0), kLoad(M.use)));
  E.push(['u', 'lb'], ['lb', 'rt'], ['rt', 'gpu']); if(c.tool){ N.push(kPart('tool', 'ext', tight ? 'Tool' : 'A slow tool', ...kAt(5.6, 2.7), {low:1, small:1, tag:TOOL + ' s'})); E.push(['rt', 'tool']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  end:(c, M)=> ['A letter, sent when it is done', kRow('Read the question', kaiSec(M.read)) + kRow('Write ' + O + ' tokens', kaiSec(M.gen - M.read)) + kRow('You see something', 'after ' + kaiSec(M.see), M.see > 1 ? 'bad' : 'good') + kRow('It was ready to show', 'after ' + kaiSec(M.first), 'good') + kRow('GPU', kPct(M.use) + ' busy')],
  leave:(c, M)=> ['How long does one wait?', kBars([[5, '5/s'], [15, '15/s'], [23, '23/s']].map(([r, t])=>{ const X = like(c, {rps:r, stream:0}); return ['At ' + t, X.see, kaiSec(X.see), r===23 ? 'bad' : '', c.rps===r]; })) + kRow('Leave before it comes', kPct(M.leave), M.leave > .1 ? 'bad' : 'good') + kRow('The GPU', 'writes on for them', M.leave > .1 ? 'bad' : '')],
  sse:(c, M)=> ['One line that stays open', kRow('data:', '{"token": "The"}') + kRow('data:', '{"token": " sky"}') + kRow('data:', '{"token": " is"}') + kRow('Balancer', c.heap ? `collects ${HEAP/1024} KB first` : 'sends on at once', c.heap ? 'bad' : 'good') + kRow('That is', c.heap ? M.chunk + ' tokens in one heap' : 'token by token', c.heap ? 'bad' : 'good') + kRow('You see something', 'after ' + kaiSec(M.see), M.see > .5 ? 'bad' : 'good')],
  read:(c, M)=> ['Written, and read', kBars([['It writes', M.words, Math.round(M.words) + ' tokens/s', 'good'], ['You read', READS, READS + ' tokens/s']]) + kRow('Ready after', kaiSec(M.gen)) + kRow('Read after', kaiSec(O/READS)) + kRow('Time to first token', kaiSec(M.first), 'good') + kRow('Time per token', kaiSec(M.step), 'good')],
  tool:(c, M)=> ['A long silence', kRow('The tool needs', TOOL + ' s') + kRow('The balancer waits', IDLE + ' s') + kRow('It hears', c.beat ? '“still here”' : 'nothing', c.beat ? 'good' : 'bad') + kRow('So it', M.hung ? 'hangs up' : 'keeps the line', M.hung ? 'bad' : 'good') + kRow('You see', M.hung ? 'half a sentence' : 'the whole answer', M.hung ? 'bad' : 'good')],
  cut:(c, M)=> ['Into a tunnel', kRow('Lines that break', kPct(CUT) + ' of all') + kRow('You have read', 'up to token 120') + kRow('You say', c.keep ? '“I have 120”' : '“once more, please”', c.keep ? 'good' : 'bad') + kRow('Then comes', c.keep ? 'token 121' : 'token 1 again', c.keep ? 'good' : 'bad') + kRow('GPU work twice', M.waste ? (M.waste*100).toFixed(1) + '%' : 'none', M.waste ? 'warm' : 'good')],
  open:(c, M)=> ['Open lines', kBars([['A web page', c.rps*.1, kN(Math.max(1, c.rps*.1)) + ' open'], ['Streams', M.open, kN(M.open) + ' open', 'warm']]) + kRow('Each is open for', kaiSec(M.all)) + kRow('New version', 'let them finish', 'warm') + kRow('“Stop” is pressed', 'free the GPU', 'good')],
  sum:(c, M)=> ['The whole design', kRow('First word', kaiSec(M.see), 'good') + kRow('Then', Math.round(M.words) + ' tokens a second', 'good') + kRow('Long silence', c.beat ? 'a sign of life' : 'hangs up', c.beat ? 'good' : 'bad') + kRow('Line breaks', c.keep ? 'goes on at 121' : 'starts anew', c.keep ? 'good' : 'bad') + kRow('GPU work twice', M.waste ? 'some' : 'none', 'good') + kRow('Give up', kPct(M.leave), 'good')],
};
SD_LIVE['streaming-tokens'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['cdc', '“still here”'], ['fail', 'line broke']], warm:()=> 9000,
  cards:(c, M)=> [{k:'see', t:'You see something after', v:M.see, fmt:kaiSec, tone:M.see > 2 ? 'bad' : M.see > .5 ? 'warm' : 'good'}, {k:'words', t:'It writes', v:M.words, fmt:v=> Math.round(v) + ' tokens/s', tone:''}, {k:'bad', t:'Answers cut off', v:M.bad, fmt:v=> v > .001 ? kPct(v) : 'none', tone:M.bad > .001 ? 'bad' : 'good'}, {k:'leave', t:'Give up waiting', v:M.leave, fmt:kPct, tone:M.leave > .1 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Answers', kaiPer], ['stream', 'Words are sent', v=> v ? 'as they come' : 'at the end'], ['heap', 'The balancer', v=> v ? 'collects them' : 'sends them on'], ['tool', 'In the middle', v=> v ? 'a slow tool' : 'no break'], ['beat', 'In a silence', v=> v ? '“still here”' : 'nothing'], ['cut', 'Lines', v=> v ? 'break sometimes' : 'hold'], ['keep', 'After a break', v=> v ? 'it goes on' : 'it starts anew']], [['You see something after', M=> M.see, kaiSec, true], ['Answers cut off', M=> M.bad, v=> v > .001 ? kPct(v) : 'none', true], ['GPU work twice', M=> M.waste, v=> (v*100).toFixed(1) + '%', true], ['Give up waiting', M=> M.leave, kPct, true]]),
  operate:{
    start:{rps:20, cut:1, tool:0}, rps:[1, 24], rate:'Answers', panels:[['sse', 'The line'], ['read', 'The speed'], ['tool', 'A silence'], ['cut', 'A break']],
    segs:[{k:'stream', t:'Words are sent', o:[[0, 'At the end'], [1, 'As they come']]}, {k:'heap', t:'The balancer', when:S=> !!S.stream, o:[[1, 'Collects them'], [0, 'Sends them on']]}, {k:'tool', t:'In the middle', o:[[0, 'No break'], [1, 'A slow tool']]}, {k:'beat', t:'In a silence', when:S=> !!S.stream, o:[[0, 'Nothing'], [1, '“Still here”']]}, {k:'keep', t:'After a break', when:S=> !!S.stream, o:[[0, 'It starts anew'], [1, 'It goes on']]}],
    why(c, M){
      if(M.hung) return `The tool needs ${TOOL} s, and for all that time not a letter moves. After **${IDLE} s of silence** the balancer thinks nobody is there, and hangs up.`;
      if(!c.stream) return `The first word was ready after ${kaiSec(M.first)}. You see it after **${kaiSec(M.see)}**, together with the last one.`;
      if(c.heap) return `The GPU sends word by word, but the balancer waits until it has ${HEAP/1024} KB. That is **${M.chunk} tokens**, so you see nothing for ${kaiSec(M.see)}, and then a heap.`;
      if(M.lost) return `**${kPct(M.lost)}** of the lines break, and the answer is written again from the beginning, in other words.`;
      return `The first word is there after **${kaiSec(M.see)}**, and then ${Math.round(M.words)} tokens a second. You read ${READS}.`;
    },
    goals:[
      {text:'Show the first word in **under 0.3 seconds**.', test:(c, M)=> M.see < .3 && c.rps >= 15, win:'Every part on the way has to send on what it gets, at once.'},
      {text:'Turn on the **slow tool**, and let no answer be cut off by the silence.', test:(c, M)=> c.tool && !M.hung && M.see < .3, win:'A few letters every fifteen seconds are enough to say: I am here.'},
      {text:'Some lines **break**. Do no work twice.', test:(c, M)=> c.cut && !M.lost && !M.hung && M.see < .3, win:'Number the words, and keep them for a minute.'},
    ],
  },
};
}
