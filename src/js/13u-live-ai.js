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
  const G = {}, of = (v, s, r)=> typeof v==='function' ? v(s, r) : v;   /* what is a function is asked anew for each question: its way, its times, its colour */
  return kPlay({n, rate, seed, keep, look, even, setup(s){ if(keep && also) also(s); },
    *make(r, s){
      const way = of(path, s, r), last = way[way.length - 1], g = G[last] || (G[last] = {seat:s.st(last, seats && seats[last] || (typeof seats==='number' ? seats : 1e6)), work:s.st(last, 1e9)}), up = way.slice(0, -1).map((p, i)=> [p, way[i + 1]]), down = up.slice().reverse(), dot = of(cls, s, r);
      const back = function*(c){ for(const [a, b] of down) yield ['back', a, b, hop/2, c]; };
      for(const [i, [a, b]] of up.entries()){ yield ['go', a, b, hop/2, i ? 'up' : dot]; if(!i && no && no(s, r)){ r.bad = 1; yield ['back', a, b, hop/2, 'fail']; return; } }
      yield ['take', g.seat, up[up.length - 1][0], 'up']; const A = of(read, s, r)*1000, T = of(write, s, r)*1000, k = keep && stream ? of(say, s, r) : 1;
      if(keep) for(let i = 1; i < k; i++) s.at(s.t + A + T*i/k, ()=> s.side(()=> back('res')));
      yield ['in', g.work, A + T, null, 'up']; s.free(g.seat); yield* back('res');
    }});
}
/* a question that has to be looked up: the last part of front asks the others, one after another. stops: [part, seconds, words] in their order, or a list of
   them that are asked together; words: how often some of the answer is already on its way back.
   'say' in the list: some of the answer goes back now. Hops inside a data centre take half a millisecond; on the
   board they are drawn for as long as look, so that the order can be seen. */
export function kaiStops({n, rate, seed, keep, front, stops, seats = {}, look = 300, cls = 'req', no, even}){
  const G = {}, H = keep ? look : .5, of = (v, s, r)=> typeof v==='function' ? v(s, r) : v, me = front[front.length - 1], up = front.slice(0, -1).map((p, i)=> [p, front[i + 1]]), down = up.slice().reverse();
  return kPlay({n, rate, seed, keep, even, *make(r, s){
    const dot = of(cls, s, r), back = function*(c){ for(const [a, b] of down) yield ['back', a, b, H, c]; };
    const ask = function*([id, sec, words]){
      const S = G[id] || (G[id] = s.st(id, seats[id] || 1e6)); yield ['go', me, id, H, 'up'];
      if(keep && words) for(let i = 1; i < words; i++) s.at(s.t + sec*1000*i/words, ()=> s.side(function*(){ yield ['back', me, id, H, 'res']; yield* back('res'); }));
      yield ['in', S, sec*1000, me, 'up']; yield ['back', me, id, H, 'res'];
    };
    for(const [a, b] of up) yield ['go', a, b, H, dot];
    if(no && no(s, r)){ r.bad = 1; yield* back('fail'); return; }
    for(const x of of(stops, s, r)){ if(x==='say') s.side(()=> back('res')); else if(Array.isArray(x[0])) yield ['all', x.map(ask)]; else yield* ask(x); }
    yield* back(r.end || 'res');
  }});
}
/* money for one answer, and for a month of n copies */
export const kaiEach = S=> S.usdHour/(S.rps*3600), kaiMonth = (S, n)=> S.usdHour*730*n;
export const kaiUsd = v=> !isFinite(v) ? '–' : v >= 100 ? '$' + Math.round(v).toLocaleString('en') : v >= 1 ? '$' + v.toFixed(2) : v >= .01 ? (v*100).toFixed(1) + ' ¢' : (v*100).toFixed(v < .0001 ? 4 : 3) + ' ¢';
export const kaiSec = s=> !isFinite(s) ? '–' : s < 1 ? Math.round(s*1000) + ' ms' : s < 100 ? s.toFixed(s < 10 ? 1 : 0) + ' s' : Math.round(s/60) + ' min';
export const kaiPer = v=> v < 1 ? `1 in ${Math.round(1/v)} s` : Math.round(v).toLocaleString('en') + '/s';
/* the memory of a server as 60 little squares: [[look, share, name]]. w: the model, k: chats, s: shared by many, r: kept for nobody, f: free */
const key = p=> `<p class="st-key">${p.filter(r=> r[2]).map(([t,, w])=> `<i class="${t}"></i>${w}`).join(' ')}</p>`;
export function kaiMap(parts){
  const n = 60, out = []; let sum = 0; for(const [t, v] of parts){ sum += v; const to = Math.min(n, Math.round(sum*n)); if(v > 0 && out.length===to && to < n) out.push(t); while(out.length < to) out.push(t); }
  while(out.length < n) out.push('f'); return `<div class="ai-map">${out.map(t=> `<i class="${t}"></i>`).join('')}</div>${key(parts)}`;
}
/* the seats of a server over time, one lane for each: rows of [from, to, look] */
export const kaiLanes = (rows, end, names)=> `<div class="ai-lanes">${rows.map(r=> `<div>${r.map(([a, b, t])=> `<u class="${t}" style="left:${(100*a/end).toFixed(1)}%;width:${(100*(Math.min(end, b) - a)/end - .6).toFixed(1)}%"></u>`).join('')}</div>`).join('')}</div>${key(names.map(([t, w])=> [t, 0, w]))}`;
export const kaiGb = b=> (b/1e9 >= 100 ? Math.round(b/1e9) : (b/1e9).toFixed(1).replace(/\.0$/, '')) + ' GB', kaiMb = b=> b >= 1e9 ? kaiGb(b) : Math.round(b/1e6) + ' MB';
