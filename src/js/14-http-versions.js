/* 14-http-versions.js: the live chapter "HTTP versions". One page is 24 files over the same cable. The schedule of every
   file (when it may start, when its packets get through, what a lost packet stops) is worked out packet by packet. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 80, SERVE = 10, LANES = 6, PACKS = 6, MEM = 60;
/* v: 1 (six lines, one file at a time on each), 2 (one line, files share it), 3 (one line, each file on its own);
   files; loss of a packet; each: ms one packet needs on the cable; first: the style file goes before the pictures */
const base = {rps:12, v:1, files:6, loss:0, first:0}, EACH = 1.2;
/* the files of one page: [start of the question, start of the answer, end of the answer, was it held up] */
function page(c, R){
  const F = Array.from({length:c.files}, (_, k)=> ({k, t0:0, a:0, z:0, left:PACKS, held:0})); let cable = 0;
  if(c.v===1){ /* six lines; a line takes its next file when the last one is complete */
    const L = new Array(LANES).fill(0), stop = new Array(LANES).fill(0);
    /* packets of the six lines share the cable in the order in which they are ready */
    const on = []; for(let l = 0, k = 0; l < LANES && k < c.files; l++, k++) on.push({l, f:F[k]}); let next = on.length; on.forEach(o=>{ o.f.t0 = 0; o.ready = RTT + SERVE; o.f.a = o.ready; });
    while(on.length){ on.sort((x, y)=> x.ready - y.ready || y.f.left - x.f.left || x.l - y.l); const o = on[0], t = Math.max(cable, o.ready); cable = t + EACH;
      if(R() < c.loss){ o.ready = cable + RTT; o.f.held = 1; continue; } o.ready = cable; if(!--o.f.left){ o.f.z = cable; on.shift(); if(next < c.files){ const f = F[next++]; f.t0 = cable; on.push({l:o.l, f, ready:cable + RTT + SERVE}); f.a = cable + RTT + SERVE; } } }
  } else { /* all questions at once; packets take turns. HTTP/2: a lost packet stops the line for everyone, HTTP/3: only its file */
    F.forEach(f=> f.a = RTT + SERVE); let line = RTT + SERVE; const ready = F.map(()=> RTT + SERVE); let left = c.files*PACKS, i = 0, guard = 0;
    while(left && guard++ < 5000){ let f = null, t = Infinity; const from = c.first && F[0].left ? 0 : i; for(let j = 0; j < c.files; j++){ const g = F[(from + j) % c.files]; if(g.left && ready[g.k] < t - .001){ f = g; t = ready[g.k]; if(t <= cable || c.first && g.k===0) break; } }
      t = Math.max(t, cable); cable = t + EACH; i = (f.k + 1) % c.files;
      if(R() < c.loss){ if(c.v===2) line = Math.max(line, cable + RTT); f.held = 1; ready[f.k] = cable + RTT; continue; }
      /* HTTP/2: what arrives behind a hole is kept back until the hole is filled */
      if(c.v===2 && line > cable) F.forEach(g=>{ if(g.left) g.held = 1; }); if(!--f.left) f.z = c.v===2 ? Math.max(cable, line) : cable; left--; }
  }
  return F;
}
function run(c, n, seed, keep = true){
  return kPlay({n:Math.min(n, keep ? 300 : n), rate:c.rps, seed, keep, even:1, look:3,
    *make(r, s){ const F = r.F = page(c, s.R); r.held = F.reduce((a, f)=> a + f.held, 0); r.style = F[0].z; r.sum = F.reduce((a, f)=> a + f.z, 0)/F.length;
      yield ['all', F.map(f=> (function*(){ const w = c.v===1 ? 'l' + (f.k % 3) : c.v===2 ? 'l0' : 'l' + (f.k % 3); if(f.t0) yield f.t0; yield ['go', 'u', w, RTT/4]; yield ['go', w, 'app', RTT/4]; yield SERVE; const dur = Math.max(1, f.z - f.t0 - RTT - SERVE); yield ['back', w, 'app', RTT/4 + dur*.5, f.held ? 'wait' : 'res']; yield ['back', 'u', w, RTT/4 + dur*.5, f.held ? 'wait' : 'res']; })())];
    }});
}
const solve = kKeep(c=>{ const q = run(c, 3000, 7, false), m = f=> q.reduce((a, r)=> a + f(r), 0)/q.length; return Object.assign(kStats(q, c.rps), {held:m(r=> r.held)/c.files, style:m(r=> r.style), sum:m(r=> r.sum), conns:c.v===1 ? Math.min(LANES, c.files) : 1, one:page(Object.assign({}, c, {loss:0}), ()=> .5)}); });
const NAME = {1:'HTTP/1.1', 2:'HTTP/2', 3:'HTTP/3'};
function scene(c, tight){
  const N = [kPart('u', 'client', 'Browser', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), n = c.v===2 ? 1 : 3;
  for(let i = 0; i < n; i++){ const y = n===1 ? 0 : (i - 1)*2.3; N.push(kPart('l' + i, 'gateway', c.v===1 ? `Lines ${2*i + 1}, ${2*i + 2}` : c.v===2 ? 'One line' : tight ? `Group ${i + 1}` : `File group ${i + 1}`, 3.7 + y*.35, y, {small:1, tag:tight ? '' : c.v===1 && !i && c.files > LANES ? 'one file at a time' : c.v===2 && c.loss ? 'one loss stops all' : ''})); E.push(['u', 'l' + i], ['l' + i, 'app']); }
  N.push(kPart('app', 'web', tight ? 'Shop' : 'Poster shop', 7.4, 0)); return {nodes:N, edges:E};
}
const by = (c, o)=> solve(Object.assign({}, c, o));
/* the 24 files as bars over time: asked and waiting (dim), arriving (bright) */
const plan = (c, M)=>{ const end = Math.max(420, ...M.one.map(f=> f.z)), h = 84/M.one.length, W = 210, x = v=> (4 + v/end*(W - 8)).toFixed(1); return `<svg viewBox="0 0 ${W} 100" class="st-plot"><path class="ax" d="M4 2V88H${W - 4}"/>${M.one.map((f, i)=> `<rect class="soft" x="${x(f.t0)}" y="${(3 + i*h).toFixed(1)}" width="${(x(f.a) - x(f.t0)).toFixed(1)}" height="${(h*.7).toFixed(1)}"/><rect x="${x(f.a)}" y="${(3 + i*h).toFixed(1)}" width="${Math.max(1, x(f.z) - x(f.a)).toFixed(1)}" height="${(h*.7).toFixed(1)}"/>`).join('')}<text x="4" y="99">0</text><text x="${W - 4}" y="99" text-anchor="end">${Math.round(end)} ms</text></svg>`; };
const PANELS = {
  plan:(c, M)=> ['The files of one page', plan(c, M) + kRow('Without any loss', kMs(Math.max(...M.one.map(f=> f.z)))) + kRow('Files at the same time', c.v===1 ? LANES : c.files)],
  loss:(c, M)=> ['A file is there after: HTTP/2 · HTTP/3', [0, .01, .03].map(l=> kRow(`${l ? kPct(l) + ' lost' : 'None lost'}`, `${kMs(by(c, {v:2, loss:l}).sum)} · ${kMs(by(c, {v:3, loss:l}).sum)}`, l===c.loss ? 'me' : '')).join('') + kRow('Files held up', kPct(M.held), M.held > .3 ? 'bad' : '')],
  three:c=> ['The same page', kBars([1, 2, 3].map(v=>{ const X = by(c, {v}); return [NAME[v], X.avg, kMs(X.avg), '', v===c.v]; })) + kRow('Files', c.files) + kRow('Packets lost', kPct(c.loss))],
  lines:(c, M)=> ['What the server keeps open', kRow('Lines for each visitor', M.conns) + kRow('For 20,000 visitors', kN(M.conns*20000), M.conns > 1 ? 'bad' : 'good') + kRow('Memory for them', (M.conns*20000*MEM/1e6).toFixed(1) + ' GB')],
  style:(c, M)=> ['What comes first?', kRow('The style file is there after', kMs(M.style), c.first ? 'good' : 'bad') + kRow('The whole page after', kMs(M.avg)) + kRow('Order', c.first ? 'style first' : 'all take turns')],
  sum:(c, M)=> ['The whole design', kBars([1, 2, 3].map(v=>{ const X = by(c, {v}); return [NAME[v], X.avg, kMs(X.avg), '', v===c.v]; })) + kRow('Style is there after', kMs(M.style), 'good') + kRow('Lines per visitor', M.conns)],
};
SD_LIVE['http-versions'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:14, legend:[], warm:()=> 700,
  cards:(c, M)=> [{k:'avg', t:'Page is complete after', v:M.avg, fmt:kMs, tone:M.avg > 420 ? 'bad' : M.avg < 280 ? 'good' : ''}, {k:'sum', t:'A file, on average', v:M.sum, fmt:kMs, tone:''}, {k:'held', t:'Files held up', v:M.held, fmt:kPct, tone:M.held > .3 ? 'bad' : M.held > .1 ? 'warm' : 'good'}, {k:'lines', t:'Lines per visitor', v:M.conns, fmt:v=> String(Math.round(v)), tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['files', 'Files on the page', String], ['v', 'Version', v=> NAME[v]], ['loss', 'Packets lost', kPct], ['first', 'The style file', v=> v ? 'goes first' : 'waits its turn']], [['Page is complete after', M=> M.avg, kMs, true], ['A file, on average', M=> M.sum, kMs, true], ['Style is there after', M=> M.style, kMs, true], ['Files held up', M=> M.held, kPct, true], ['Lines per visitor', M=> M.conns, String, true]]),
  operate:{
    start:{files:24}, counts:[], segs:[{k:'v', t:'Version', o:[[1, 'HTTP/1.1'], [2, 'HTTP/2'], [3, 'HTTP/3']]}, {k:'files', t:'Files on the page', o:[[6, '6'], [24, '24'], [60, '60']]}, {k:'loss', t:'Packets lost', o:[[0, 'None'], [.01, '1%'], [.03, '3%']]}, {k:'first', t:'The style file', when:S=> S.v > 1, o:[[0, 'Waits its turn'], [1, 'Goes first']]}],
    panels:[['plan', 'The files'], ['three', 'Compare'], ['loss', 'Loss'], ['lines', 'Lines']],
    why(c, M){
      const lane = `${LANES} lines with one file each. ${c.files > LANES ? `${c.files} files are ${Math.ceil(c.files/LANES)} rounds, and every round costs a trip.` : 'With so few files nobody waits.'}`;
      if(c.v===1) return `HTTP/1.1 uses ${lane} The page is complete after **${kMs(M.avg)}**.${c.loss ? ' A lost packet stops one line only.' : ''}`;
      if(c.v===2) return `All ${c.files} files are asked for at once over one line and share the cable. ${c.loss ? `But TCP keeps back everything behind a lost packet, so **${kPct(M.held)}** of the files are held up.` : `The page is complete after **${kMs(M.avg)}**.`}`;
      return `All ${c.files} files at once, and each has its own numbers. ${c.loss ? `A lost packet stops only its own file: **${kPct(M.held)}** are held up, and a file is there after ${kMs(M.sum)} on average.` : `Without any loss this is as fast as HTTP/2: **${kMs(M.avg)}**.`}`;
    },
    goals:[
      {text:'Get the 24 files in under **280 ms**.', test:(c, M)=> c.files >= 24 && M.avg < 280, win:'Ask for everything at once, and the trips fall away.'},
      {text:'Hold up more than **80%** of the files on HTTP/2.', test:(c, M)=> c.v===2 && c.files===24 && M.held > .8, win:'One line for all: one lost packet stops them all.'},
      {text:'Keep that loss and hold up fewer than **25%** of the files.', test:(c, M)=> c.files===24 && c.loss===.03 && c.v===3 && M.held < .25, win:'Each file waits only for its own packets.'},
      {text:'Have the **style file** there in under **110 ms**.', test:(c, M)=> c.files >= 24 && M.style < 110, win:'What the page needs first should travel first.'}],
  },
};
}
