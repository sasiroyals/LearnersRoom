/* 14-model-parallelism.js: the live chapter "Models bigger than one GPU". One model on several GPUs: each takes a slice of every layer and they
   talk after each one, or each group takes some of the layers and passes the work on. */
import { SD_LIVE } from './13s-story.js';
import { kaiGb, kaiMap, kaiMonth, kaiPer, kaiSec, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRow } from './13u-live-kit.js';
import { AI_GPUS, AI_MEM_USE, AI_MODELS, aiServe } from './70-aisd-0-model.js';
{
const P = 1000, O = 250, BOX = 4, DOTS = 8;   /* tokens in and out; GPUs in one server that are wired to each other; seats that are drawn */
const WIRE = {nv:{bw:900e9, lat:5e-6, name:'the short wire'}, net:{bw:50e9, lat:40e-6, name:'the network'}};   /* bytes a second, and s until the first byte: NVLink of an H100, and a 400 Gbit network */
const M70 = AI_MODELS['70b'];
/* rps questions a second; g: GPUs for one copy; way: slice (every layer is cut), or stage (each server has some of the layers); split: groups of chats that take turns in the stages; n: copies */
const base = {rps:2, g:1, way:'slice', split:1, n:1};
/* one step: the arithmetic and reading (aiServe), and the talking. A slice has to be put together again twice in each layer, for every token of the step (and the prompt pieces in it) */
const step = (c, S, B)=>{
  const many = B*(1 + (B > 1 ? P/O : 0))*M70.hidden*2, boxes = Math.ceil(c.g/BOX), w = c.way==='slice' && boxes > 1 ? WIRE.net : WIRE.nv, talk = c.g===1 ? 0 : 2*M70.layers*(w.lat + many/w.bw);
  if(c.way==='slice' || boxes===1) return {work:S.stepAt(B), talk, idle:0, turn:S.stepAt(B) + talk};
  /* stages: a group of B/split chats goes through all of them. With fewer groups than stages, some stage has nothing to do */
  const b = B/c.split, one = S.stepAt(b) + (2*M70.layers/boxes)*(WIRE.nv.lat + many/c.split/WIRE.nv.bw) + WIRE.net.lat + many/c.split/WIRE.net.bw, turns = Math.max(c.split, boxes);
  return {work:S.stepAt(b)*c.split, talk:(one - S.stepAt(b))*c.split, idle:(turns - c.split)*one, turn:turns*one};
};
const solve = kKeep(c=>{
  const S = aiServe({model:'70b', tp:c.g, prompt:P, output:O}), all = c.g*AI_GPUS.h100.mem, boxes = Math.ceil(c.g/BOX), o = {S, all, boxes, gpus:c.g*c.n, left:S.kvFree, seats:S.batch, none:!S.batch, bad:0, month:S.usdHour*730*c.n};
  if(o.none) return Object.assign(o, {use:Infinity, busy:Infinity, can:0, top:0, each:Infinity, words:0, gen:0, B:0, talk:0, work:0, idle:0, turn:0, stuck:true, come:c.rps, out:0});
  const full = step(c, S, S.batch), can = S.batch/(O*full.turn), top = can*c.n, r = c.rps/c.n; let a = 0, b = S.batch; for(let i = 0; i < 40; i++){ const m = (a + b)/2; if(r*O*step(c, S, Math.max(1, m)).turn > m) a = m; else b = m; }
  const now = step(c, S, Math.max(1, b)), use = c.rps/top; Object.assign(o, {use, busy:use, can, top, B:b, each:S.usdHour/(can*3600), words:1/now.turn, gen:S.prefill + O*now.turn, talk:full.talk, work:full.work, idle:full.idle, turn:full.turn});
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:top}) : o;
});
const zoom = c=> Math.max(1, c.rps/2.5), thin = c=> Math.max(1, Math.round(zoom(c)));
/* the GPUs on the board: up to four parts. More than four are drawn as pairs, more than one copy as groups */
const cards = c=> c.n > 1 ? Array.from({length:Math.min(3, c.n)}, (_, i)=> [`c${i}`, 'Copy ' + (i + 1), c.g]) : c.g > BOX ? Array.from({length:c.g/BOX}, (_, i)=> [`c${i}`, 'Server ' + (i + 1), BOX]) : Array.from({length:c.g}, (_, i)=> [`c${i}`, c.g===1 ? 'One GPU' : 'GPU ' + (i + 1), 1]);
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? zoom(c) : 1, ids = cards(c).map(x=> x[0]), talkers = c.n > 1 ? 0 : ids.length, stages = c.way==='stage' && c.g > BOX && c.n===1; let G, turn = 0;
  return kPlay({n, rate:c.rps/z, seed, keep, look:550, setup(s){
    G = s.st('c0', M.none ? .5 : Math.max(1, Math.round(M.seats*c.n/z)));
    /* the GPUs talk all the time while they work: one exchange is drawn now and then, thousands happen */
    if(keep && talkers > 1 && !M.none){ const g = ()=>{ if(!s.on()) return; if(stages) s.side(function*(){ yield ['go', 'c0', 'c1', 1, 'cdc']; }); else ids.forEach((a, i)=> s.side(function*(){ yield ['go', a, ids[(i + 1) % ids.length], 1, 'cdc']; })); s.at(s.t + (stages && c.split < 2 ? 1500 : 700), g); }; g(); }
  }, *make(r, s){
      yield ['go', 'u', 'rt', 20, 'req']; if(M.none){ r.bad = 1; yield ['back', 'u', 'rt', 20, 'fail']; return; }
      const to = c.n > 1 ? ids[turn++ % ids.length] : ids[0], from = c.n > 1 || !stages ? to : ids[ids.length - 1], word = function*(){ yield ['back', 'rt', from, 20, 'res']; yield ['back', 'u', 'rt', 20, 'res']; };
      yield ['take', G, 'rt', 'up']; yield ['go', 'rt', to, 20, 'up']; yield M.S.prefill*1000; const T = (M.gen - M.S.prefill)*1000; for(let i = 0; i < 6; i++){ yield T/6; if(i < 5) s.side(word); } s.free(G); yield* word();
    }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), cs = cards(c), wide = cs.length > 2;
  N.push(kPart('rt', 'gateway', 'Router', ...kAt(3, 0), {tag:''})); E.push(['u', 'rt']);
  const at = cs.length===1 ? [[6.2, 0]] : cs.length===2 ? [[5.9, -1.1], [6.6, 1.3]] : cs.length===3 ? [[5.8, -1.9], [6.7, 0], [6.5, 2]] : [[5.6, -1.1], [8.4, -1.1], [8.6, 1.3], [5.8, 1.3]];
  cs.forEach(([id, t, k], i)=> N.push(kPart(id, 'gpu', tight && wide ? t.replace('Server ', 'S').replace('Copy ', 'C').replace('GPU ', 'G') : t, ...kAt(...at[i]), Object.assign({n:Math.min(4, k), small:wide ? 1 : 0}, i ? {tag:''} : M.none ? {tag:'Does not fit', state:'over'} : kLoad(M.use)))));
  if(c.n > 1) cs.forEach(x=> E.push(['rt', x[0]])); else { E.push(['rt', 'c0']); if(cs.length===2){ E.push(['c0', 'c1']); if(c.way==='stage') E.push(['rt', 'c1']); } if(cs.length > 2) cs.forEach((x, i)=> E.push([x[0], cs[(i + 1) % cs.length][0]])); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), rate = v=> v < 10 ? v.toFixed(1) + '/s' : Math.round(v) + '/s';
const PANELS = {
  fit:(c, M)=>{ const w = Math.min(1, M.S.weights/M.all), k = M.none ? 0 : Math.min(M.B, M.seats)*M.S.kvSeq/M.all; return [c.g > 1 ? c.g + ' GPUs hold it together' : 'Too large for one', kaiMap([['w', w, 'the model'], ['k', k, 'chats'], ['r', Math.min(1 - AI_MEM_USE, 1 - w - k), 'kept back'], ['f', Math.max(0, AI_MEM_USE - w - k), '']]) + kRow('The model', kaiGb(M.S.weights), M.none ? 'bad' : '') + kRow('They can hold', kaiGb(M.all*AI_MEM_USE), M.none ? 'bad' : 'good') + kRow('Room for', M.none ? 'nobody' : kN(M.seats) + ' chats', M.seats < 20 ? 'bad' : 'good') + kRow('It can do', M.none ? 'nothing' : rate(M.top), M.stuck ? 'bad' : 'good')]; },
  cut:(c, M)=> ['A slice of every layer', kRow('Layers', M70.layers) + kRow('A GPU has', '1/' + c.g + ' of each') + kRow('After each layer', 'they add up', 'warm') + kRow('In one step', kN(2*M70.layers) + ' times') + kBars([['Work', M.work, kaiSec(M.work), 'good'], ['Talk', M.talk, kaiSec(M.talk), M.talk > M.work*.3 ? 'bad' : '']]) + kRow('An answer costs', kaiUsd(M.each))],
  wire:(c, M)=> ['How far apart are they?', kRow('In one server', '900 GB/s', 'good') + kRow('Between two', '50 GB/s', 'bad') + kBars([['Work', M.work, kaiSec(M.work), 'good'], ['Talk', M.talk, kaiSec(M.talk), M.talk > M.work*.3 ? 'bad' : ''], ['Wait', M.idle, kaiSec(M.idle), M.idle > 0 ? 'bad' : '']]) + kRow('8 GPUs do', rate(M.top)) + kRow('4 GPUs do', rate(like(c, {g:4, way:'slice', split:1}).top))],
  stage:(c, M)=> ['Some layers each', kRow('Server 1', 'layers 1 to 40') + kRow('Server 2', 'layers 41 to 80') + kRow('They talk', 'once for each token', 'good') + kRow('Groups on the way', c.split, c.split < 2 ? 'bad' : 'good') + kBars([['Work', M.work, kaiSec(M.work), 'good'], ['Talk', M.talk, kaiSec(M.talk)], ['Wait', M.idle, kaiSec(M.idle), M.idle > 0 ? 'bad' : '']]) + kRow('It can do', rate(M.top), M.idle ? 'bad' : 'good')],
  copy:(c, M)=>{ const a = like(c, {g:8, n:1, way:'stage', split:2}), b = like(c, {g:4, n:2, way:'slice'}); return ['Eight GPUs, two ways', kBars([['One large', a.top, rate(a.top), '', c.n===1], ['Two copies', b.top, rate(b.top), 'good', c.n > 1]]) + kRow('One breaks', c.n > 1 ? 'leaves another' : 'leaves nothing', c.n > 1 ? 'good' : 'bad') + kRow('They talk', c.n > 1 ? 'not at all' : 'for each token', c.n > 1 ? 'good' : '') + kRow('One more later', c.n > 1 ? 'just add it' : 'rebuild it all', c.n > 1 ? 'good' : 'bad')]; },
  many:(c, M)=> ['How many for one copy?', kBars([2, 4, 8].map(g=>{ const X = like(c, {g, n:1, way:'slice', split:1}); return [g + ' GPUs', X.each, kaiUsd(X.each), g===4 ? 'good' : 'bad', c.g===g]; })) + kRow('Two', 'no room for chats') + kRow('Four', 'full, and near', 'good') + kRow('Eight, over the net', 'much talk') + kRow('In a month', kaiUsd(M.month))],
  sum:(c, M)=> ['The whole design', kRow('The model', kaiGb(M.S.weights)) + kRow('One copy', c.g + ' GPUs, one server', 'good') + kRow('Talk in a step', kPct(M.talk/M.turn), 'good') + kRow('Copies', c.n) + kRow('Together', rate(M.top), 'good') + kRow('An answer costs', kaiUsd(M.each), 'good')],
};
SD_LIVE['model-parallelism'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'to the GPUs'], ['cdc', 'GPUs talk']], warm:c=> Math.min(20000, 3000 + solve(c).gen*1100),
  cards:(c, M)=> [{k:'rps', t:'Questions', v:c.rps, fmt:kaiPer, tone:''}, {k:'gpus', t:'GPUs', v:M.gpus, fmt:kN, tone:''}, {k:'top', t:'They can do', v:M.top, fmt:rate, tone:M.stuck ? 'bad' : 'good'}, {k:'each', t:'An answer costs', v:M.each, fmt:v=> isFinite(v) ? kaiUsd(v) : 'nothing works', tone:M.each > 1e-3 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['g', 'GPUs for one copy', kN], ['way', 'Each server has', v=> v==='slice' ? 'a slice of all layers' : 'some of the layers'], ['split', 'Groups on the way', kN], ['n', 'Copies', kN]], [['They can do', M=> M.top, rate, false], ['Talk in a step', M=> M.talk, v=> v ? kaiSec(v) : 'none', true], ['An answer costs', M=> M.each, v=> isFinite(v) ? kaiUsd(v) : 'nothing works', true]]),
  operate:{
    start:{rps:5}, rps:[1, 40], rate:'Questions', panels:[['fit', 'The memory'], ['wire', 'The wires'], ['copy', 'Copies'], ['many', 'How many']],
    counts:[{k:'n', t:'Copies', most:5}],
    segs:[{k:'g', t:'GPUs for one copy', o:[[1, '1'], [2, '2'], [4, '4'], [8, '8']]}, {k:'way', t:'Two servers share', when:S=> S.g > BOX, o:[['slice', 'Every layer'], ['stage', 'Half the layers each']]}, {k:'split', t:'Groups on the way', when:S=> S.g > BOX && S.way==='stage', o:[[1, '1'], [2, '2']]}],
    why(c, M){
      if(M.none) return `The model has ${kaiGb(M.S.weights)}, and one GPU can hold ${kaiGb(AI_GPUS.h100.mem*AI_MEM_USE)}. **Nobody gets an answer.**`;
      const e = `${M.gpus} GPUs can do **${rate(M.top)}**, and ${kaiPer(c.rps)} come.`;
      if(M.seats < 20) return `It fits, but only ${kaiGb(M.left)} are left, enough for **${M.seats} chats**. ${e}`;
      if(M.boxes > 1 && c.way==='slice') return `The GPUs put their slices together ${2*M70.layers} times in each step, **over the network**. That is ${kaiSec(M.talk)} of talk for ${kaiSec(M.work)} of work. ${e}`;
      if(M.idle) return `While one server works on the group, **the other one waits** for it. ${e}`;
      return `In each step they work for ${kaiSec(M.work)} and talk for **${kaiSec(M.talk)}**. ${e}`;
    },
    goals:[
      {text:'Answer **5 a second**.', test:(c, M)=> c.rps >= 4.9 && !M.stuck, win:'It has to fit, and leave room for the chats.'},
      {text:'Use **8 GPUs** in one copy, and get at least **20 a second** out of them.', test:(c, M)=> c.g===8 && c.n===1 && M.top >= 20, win:'What has to talk a lot belongs together. What talks little may be far apart.'},
      {text:'Answer **30 a second**, with each copy inside one server.', test:(c, M)=> c.rps >= 29.4 && !M.stuck && c.g===4, win:'Once a copy is good, you only make more of them.'},
    ],
  },
};
}
