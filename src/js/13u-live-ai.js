/* 13u-live-ai.js: what the live chapters of AI System Design share. The numbers of a model server come from aiServe (70-aisd-0-model.js);
   here is what happens when it is not full, and how an answer is drawn: a question goes in, and words come back one after another. */
import { kPlay } from './13u-live-kit.js';
import { aiServe } from './70-aisd-0-model.js';
/* n equal copies get rps questions a second between them. How many answers does each write at once, and how quickly does each go? The more there are,
   the longer a step takes, and the longer each stays: the two are brought together by halving. */
export function kaiLoad(o){
  const S = aiServe(o), r = o.rps/(o.n || 1), gen = B=> S.prefill + S.O*S.stepAt(Math.max(1, B)), use = S.rps ? r/S.rps : Infinity;
  if(!(use < 1)) return {S, use, stuck:true, B:S.batch, step:S.step, words:S.perUser, gen:S.gen, first:NaN, out:S.rps*(o.n || 1)};
  let a = 0, b = S.batch; for(let i = 0; i < 40; i++){ const m = (a + b)/2; if(r*gen(m) > m) a = m; else b = m; }
  const step = S.stepAt(Math.max(1, b)); return {S, use, B:b, step, words:1/step, gen:S.prefill + S.O*step, first:S.prefill + step, out:o.rps};
}
/* an answer on the board: path is the way of the question ('u' first), the last part writes. read and write are seconds, say is how many times words are
   drawn on their way back; stream 0: all of it at the end. no(s): refused at part 1. also(s): what else goes on. */
export function kaiTalk({n, rate, seed, keep, path, seats, read, write, stream = 1, say = 6, hop = 40, look = 550, no, also, cls = 'req', even}){
  let G; const last = path[path.length - 1], up = path.slice(0, -1).map((p, i)=> [p, path[i + 1]]), down = up.slice().reverse();
  return kPlay({n, rate, seed, keep, look, even, setup(s){ G = s.st(last, seats || 1e6); if(keep && also) also(s); },
    *make(r, s){
      const back = function*(c){ for(const [a, b] of down) yield ['back', a, b, hop/2, c]; };
      for(const [i, [a, b]] of up.entries()){ yield ['go', a, b, hop/2, i ? 'up' : cls]; if(!i && no && no(s, r)){ r.bad = 1; yield ['back', a, b, hop/2, 'fail']; return; } }
      yield ['take', G, up[up.length - 1][0], 'up']; yield (typeof read==='function' ? read(s, r) : read)*1000; const T = (typeof write==='function' ? write(s, r) : write)*1000, k = keep && stream ? say : 1;
      for(let i = 0; i < k; i++){ yield T/k; if(i < k - 1) s.side(()=> back('res')); } s.free(G); yield* back('res');
    }});
}
/* money for one answer, and for a month of n copies */
export const kaiEach = S=> S.usdHour/(S.rps*3600), kaiMonth = (S, n)=> S.usdHour*730*n;
export const kaiUsd = v=> !isFinite(v) ? '–' : v >= 100 ? '$' + Math.round(v).toLocaleString('en') : v >= 1 ? '$' + v.toFixed(2) : v >= .01 ? (v*100).toFixed(1) + ' ¢' : (v*100).toFixed(v < .0001 ? 4 : 3) + ' ¢';
export const kaiSec = s=> !isFinite(s) ? '–' : s < 1 ? Math.round(s*1000) + ' ms' : s < 100 ? s.toFixed(s < 10 ? 1 : 0) + ' s' : Math.round(s/60) + ' min';
export const kaiPer = v=> v < 1 ? `1 in ${Math.round(1/v)} s` : Math.round(v).toLocaleString('en') + '/s';
