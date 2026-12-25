/* 14-meeting-transcription.js: the live design "Meeting transcription and summaries". Words that must be there at once, and a summary that may take a minute. The
   summary comes from aiServe; how well and how many a speech server hears is an assumption that is written down here. */
import { SD_LIVE } from './13s-story.js';
import { kaiSec, kaiStops, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_GPUS, aiServe } from './70-aisd-0-model.js';
{
const S = aiServe({prompt:7000, output:400}), SEATS = 50, WORK = .3, NET = .1, SENTENCE = 6, ENDS = .125, L4 = AI_GPUS.l4.usd;   /* meetings that one small GPU listens to, s it works on a piece, s on the way, s of a sentence; an eighth as many meetings as are listened to end on the hour (all assumed) */
const MISS = {6:.06, 1:.18}, LOST = .3;   /* words it gets wrong: with a whole sentence, with one second, and if it has not heard what came before (assumed) */
/* rps meetings with captions; cut: s of sound in a piece; two: the sentence is heard once more when it is over; stick: a meeting stays on its server; end: it is three o'clock and many are over; sum: the summaries are made 'now' or wait in a 'line'; n: speech servers; g: GPUs for summaries */
const base = {rps:1, cut:6, two:0, stick:0, end:0, sum:'now', n:1, g:1};
const solve = kKeep(c=>{
  const alone = !c.stick && c.n > 1 && c.cut < SENTENCE, wrong = alone ? LOST : c.cut >= SENTENCE ? MISS[6] : c.two ? MISS[6] : MISS[1], first = alone ? LOST : c.cut >= SENTENCE ? MISS[6] : MISS[1], load = c.rps*(c.two ? 1.15 : 1)/SEATS/c.n, late = c.cut + WORK + NET;
  const over = c.end ? Math.round(c.rps*ENDS) : 0, room = S.batch*c.g, lost = c.sum==='now' ? Math.max(0, over - room) : 0, done = !c.end ? S.gen : c.sum==='now' ? S.gen : S.gen + Math.max(0, over - room)/(S.rps*c.g);
  const o = {wrong, first, use:load, busy:load, late, over, room, lost, done, speech:c.n*L4, sums:c.g*S.usdHour, hour:c.n*L4 + c.g*S.usdHour, need:Math.ceil(c.rps*(c.two ? 1.15 : 1)/SEATS/.8), bad:0};
  return load >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:SEATS*c.n, late:Infinity}) : o;
});
const thin = c=> Math.max(1, Math.round(c.rps/c.cut/5));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, two = c.n > 1; return kaiStops({n, rate:Math.max(.5, c.rps/c.cut/z), seed, keep, even:1, look:320, front:['u', 'gw'], seats:M.stuck ? {a:1, b:1} : undefined, stops:(s, r)=>{ r.k = two ? s.R() < .5 ? 'a' : 'b' : 'a'; r.end = s.R() < M.wrong*1.5 ? 'wait' : 'res'; return [[r.k, M.stuck ? 1.6 : WORK, 0], ...(s.R() < .4 ? [['t', .02, 0]] : [])]; },
    }).concat(!keep || !c.end ? [] : side(c, M)).sort((a, b)=> a.t0 - b.t0);
}
/* the meetings that are over: each a dot from the store of texts to the model, now or out of the line */
function side(c, M){
  const L = []; for(let i = 0; i < 160; i++){ const now = c.sum==='now', t = now ? 200 + (i % 40)*18 + Math.floor(i/40)*5200 : 200 + i*260, no = now && i % 40 >= 40*(1 - M.lost/Math.max(1, M.over)), leg = now ? [[0, 't', 'llm', t, t + 420, 'cdc', false]] : [[0, 't', 'q', t, t + 380, 'cdc', false], [0, 'q', 'llm', t + 700, t + 1080, 'cdc', false]], e = now ? t + 420 : t + 1080; leg.push([0, 't', 'llm', e + 300, e + 720, no ? 'fail' : 'res', true]); if(!now) leg.pop(); L.push({t0:t, t3:e + 720, show:e + 720, bg:1, leg}); } return L;
}
function scene(c, tight){
  const N = [kPart('u', 'client', c.rps < 5 ? 'Ravi speaks' : 'Meetings', ...kAt(0, 0))], X = []; if(c.off) return {nodes:N, edges:X}; const M = solve(c), two = c.n > 1;
  N.push(kPart('gw', 'ws', tight ? 'Line' : 'Open line', ...kAt(3, 0), {tag:two && c.stick ? 'same one' : ''})); X.push(['u', 'gw']);
  if(two){ N.push(kPart('a', 'gpu', 'Hears 1', ...kAt(6, -1.8), Object.assign({n:3}, kLoad(M.use))), kPart('b', 'gpu', 'Hears ' + kN(c.n), ...kAt(6.6, .4), Object.assign({n:3}, kLoad(M.use)))); X.push(['gw', 'a'], ['gw', 'b']); } else { N.push(kPart('a', 'gpu', 'Hears', ...kAt(6.2, 0), kLoad(M.use))); X.push(['gw', 'a']); }
  N.push(kPart('t', 'nosql', 'Texts', ...kAt(2.9, 2.6), {small:1, low:1})); X.push(['gw', 't']);
  if(c.end){ N.push(kPart('llm', 'gpu', c.g > 1 ? c.g + ' that sum up' : 'Sums up', ...kAt(c.sum==='line' ? 7.4 : 6, 2.7), {small:1, low:1, tag:M.lost ? kN(M.lost) + ' refused' : 'all done', state:M.lost ? 'over' : 'ok'})); if(c.sum==='line'){ N.push(kPart('q', 'queue', 'A line', ...kAt(5.1, 2.6), {small:1, low:1})); X.push(['t', 'q'], ['q', 'llm']); } else X.push(['t', 'llm']); }
  return {nodes:N, edges:X};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), usd = v=> '$' + kN(v);
const PANELS = {
  late:(c)=>{ const a = like(c, {cut:6}), b = like(c, {cut:1}); return ['After he has said it', kBars([['Whole sentence', a.late, kaiSec(a.late), 'bad', c.cut===6], ['Each second', b.late, kaiSec(b.late), 'good', c.cut===1]]) + kRow('To hear it takes', kaiSec(WORK)) + kRow('The rest is', 'waiting for him', 'warm') + kRow('Words wrong', c.cut===6 ? kPct(a.wrong) : kPct(solve(c).first)) + kRow('The others are', c.cut===6 ? 'long past it' : 'with him', c.cut===6 ? 'bad' : 'good')]; },
  lunch:(c, M)=> ['“Let’s move the lunch”', kRow('After one second', '“the lun…”') + kRow('It writes', '“the lunch”', 'bad') + kRow('He meant', '“the launch”') + kBars([['At first', M.first, kPct(M.first) + ' wrong', M.first > .1 ? 'bad' : ''], ['In the end', M.wrong, kPct(M.wrong) + ' wrong', M.wrong > .1 ? 'bad' : 'good']]) + kRow('Heard again?', c.two ? 'when the sentence ends' : 'no', c.two ? 'good' : 'bad')],
  hear:(c, M)=> ['Twenty thousand meetings', kRow('One small GPU hears', SEATS + ' at once') + kRow('There are', kN(c.n)) + kRow('The next second', c.stick ? 'to the same one' : 'to any of them', c.stick ? 'good' : 'bad') + kRow('It knows', c.stick ? 'the last minute' : 'nothing before that', c.stick ? 'good' : 'bad') + kRow('Words wrong', kPct(M.wrong), M.wrong > .1 ? 'bad' : 'good')],
  dies:(c)=> ['One of them dies', kRow('It was hearing', '40 meetings') + kRow('Of 20,000 that is', '1 in 500', 'good') + kRow('The line keeps', 'the last 10 seconds', 'good') + kRow('Another one gets', 'these ten first', 'good') + kRow('Captions stop for', 'some 2 seconds', 'warm') + kRow('Words lost', 'none', 'good')],
  end:(c, M)=> ['Three o’clock', kRow('Meetings end', kN(M.over) + ' at once') + kRow('One text has', '7,000 tokens') + kRow('A summary takes', kaiSec(S.gen)) + kRow('Seats for that', kN(M.room)) + kRow('Refused', M.lost ? kN(M.lost) : 'none', M.lost ? 'bad' : 'good') + kRow('The last one has it', M.lost ? 'never' : 'after ' + kaiSec(M.done), M.lost ? 'bad' : 'good')],
  g:(c)=> ['How many for the summaries?', kBars([3, 7, 20].map(g=>{ const x = like(c, {g, sum:'line', end:1}); return [g + ' GPUs', x.done, kaiSec(x.done), g===3 ? 'bad' : '', g===c.g]; })) + kRow('Shown', 'until the last has it') + kRow('At five past', 'they do nothing') + kRow('Who waits?', 'nobody sits there', 'good') + kRow('So', 'a minute is fine', 'good')],
  cost:(c, M)=> ['What it costs', kBars([['To hear', M.speech, usd(M.speech) + '/h', 'bad'], ['To sum up', M.sums, usd(M.sums) + '/h', 'good']]) + kRow('Hear', 'at once, all the time') + kRow('Sum up', 'later, all together') + kRow('A meeting, an hour', kaiUsd(M.speech/c.rps), 'good') + kRow('At night', 'all but a few off', 'good')],
  who:()=> ['Who may read it?', kRow('“Is this recorded?”', 'all can see that', 'good') + kRow('Who was there', 'may read it', 'good') + kRow('The boss’s boss', 'was not there', 'bad') + kRow('Who has read it', 'is written down', 'good') + kRow('After 90 days', 'it is deleted', 'good') + kRow('Its summary', 'as well', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Meetings', kN(c.rps)) + kRow('Captions after', M.stuck ? 'no end' : kaiSec(M.late), 'good') + kRow('Words wrong', kPct(M.wrong), 'good') + kRow('Speech servers', kN(c.n)) + kRow('Summary, at the latest', 'after ' + kaiSec(like(c, {end:1}).done), 'good') + kRow('An hour', usd(M.hour))],
};
SD_LIVE['meeting-transcription'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['cdc', 'a finished text'], ['wait', 'a wrong word']], warm:()=> 3000,
  cards:(c, M)=> [{k:'late', t:'Captions after', v:M.late, fmt:v=> isFinite(v) ? kaiSec(v) : 'no end', tone:M.late > 3 ? 'bad' : 'good'}, {k:'wrong', t:'Words wrong', v:M.wrong, fmt:kPct, tone:M.wrong > .25 ? 'bad' : M.wrong > .1 ? 'warm' : 'good'}, {k:'done', t:'Last summary after', v:M.done, fmt:v=> M.lost ? 'never' : kaiSec(v), tone:M.lost ? 'bad' : M.done > 90 ? 'warm' : ''}, {k:'hour', t:'An hour costs', v:M.hour, fmt:v=> v < 100 ? '$' + v.toFixed(2) : usd(v), tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Meetings', kN], ['cut', 'It hears', v=> v===1 ? 'each second' : 'whole sentences'], ['two', 'A sentence', v=> v ? 'is heard once more' : 'is heard once'], ['stick', 'A meeting', v=> v ? 'stays on its server' : 'goes to any server'], ['end', 'Meetings', v=> v ? 'end, many at once' : 'go on'], ['sum', 'Summaries', v=> v==='now' ? 'are made at once' : 'wait in a line'], ['n', 'Speech servers', kN], ['g', 'GPUs that sum up', kN]], [['Captions after', M=> isFinite(M.late) ? M.late : null, kaiSec, true], ['Words wrong', M=> M.wrong, kPct, true], ['Refused', M=> M.lost, v=> v ? kN(v) : 'none', true]]),
  operate:{
    start:{rps:5000, cut:1, two:0, end:1, n:150, g:2}, rps:[100, 20000], rate:'Meetings', panels:[['lunch', 'The words'], ['hear', 'Who hears?'], ['end', 'Three o’clock'], ['cost', 'The bill']],
    counts:[{k:'g', t:'GPUs that sum up', most:20}],
    segs:[{k:'cut', t:'It hears', o:[[1, 'Each second'], [6, 'Whole sentences']]}, {k:'two', t:'A sentence is heard', when:S=> S.cut===1, o:[[0, 'Once'], [1, 'Twice']]}, {k:'stick', t:'A meeting goes', o:[[0, 'To any server'], [1, 'To the same one']]}, {k:'n', t:'Speech servers', o:[[150, '150'], [300, '300'], [600, '600']]}, {k:'sum', t:'Summaries', o:[['now', 'At once'], ['line', 'In a line']]}],
    why(c, M){
      if(M.stuck) return `One speech server hears ${SEATS} meetings at once. ${kN(c.rps)} meetings need **${kN(M.need)}** servers, and there are ${c.n}. The captions fall further and further behind.`;
      if(M.wrong >= LOST) return `Each second goes to another server, and that one has not heard **what came before**. So it guesses, and ${kPct(M.wrong)} of the words are wrong.`;
      if(M.lost) return `${kN(M.over)} meetings end at once, and there is room for ${kN(M.room)} summaries. **${kN(M.lost)}** are refused, though nobody would mind waiting a minute.`;
      return `Captions come ${kaiSec(M.late)} after the word, and ${kPct(M.wrong)} of the words are wrong${c.two ? ' in the end' : ''}. The last summary is there after **${kaiSec(M.done)}**.`;
    },
    goals:[
      {text:'Captions **within 2 seconds**, and fewer than **1 word in 10** wrong.', test:(c, M)=> M.late <= 2 && M.wrong < .1 && !M.stuck, win:'Write quickly, and put it right a moment later.'},
      {text:'It is three o’clock. **Refuse no summary.**', test:(c, M)=> c.end && !M.lost && M.over > 500, win:'A line costs nothing if nobody is standing in it.'},
      {text:'**20,000 meetings**, and the last summary **within 90 seconds**.', test:(c, M)=> c.rps >= 19600 && !M.stuck && M.wrong < .1 && !M.lost && M.done <= 90, win:'Two jobs, two fleets, each as large as it has to be.'},
    ],
  },
};
}
