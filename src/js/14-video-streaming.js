/* 14-video-streaming.js: the live design "Video streaming". Getting a film ready is a pile of small jobs that machines work off; watching
   it is a player with a buffer on a line that changes. Both are played out second by second. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRow } from './13u-live-kit.js';
{
const Q = [.4, 1, 2.5, 5], LINE = 400, SPEED = 1, JOB = 1.5, BIG = .97;
/* min: length of the film in minutes; split: cut into pieces; wk: machines; crash: one dies on the way; play: '' nobody watches yet, one
   (one file, best quality) or adapt; seg: seconds in a piece; train: the line gets bad; rps: people watching; cdn: pieces are kept close; */
const base = {min:5, split:0, wk:1, crash:0, play:'', seg:6, train:0, rps:0, cdn:0};
/* working off the jobs: four qualities of the film, whole or in pieces of ten seconds */
const ready = kKeep(({min, split, wk, crash})=>{
  const sec = min*60, jobs = split ? Math.ceil(sec/10)*4 : 4, each = split ? 10*SPEED + JOB : sec*SPEED, W = new Float64Array(wk); let end = 0, lost = 0;
  for(let j = 0; j < jobs; j++){ let k = 0; for(let i = 1; i < wk; i++) if(W[i] < W[k]) k = i; let t = W[k] + each; if(crash && j===(split ? Math.floor(jobs/2) : jobs - 1)){ t += each*.8 + 5; lost = each*.8; } W[k] = t; end = Math.max(end, t); }
  return {ready:end + (split ? 4 : 0), jobs, each, lost};
});
/* two minutes of watching: what the line gives each second, what the player asks for, how full its buffer is */
const line = (t, train)=> train && t >= 40 && t < 85 ? 1.6 : 9;
const watch = kKeep(({play, seg, train})=>{
  if(!play) return {stall:0, start:0, sharp:0, log:[], gaps:[]}; const L = play==='one' ? 2 : seg, log = [], gaps = []; let t = 0, buf = 0, on = false, stall = 0, start = 0, sum = 0, n = 0, seen = 4, first = true, q = play==='one' ? 3 : 1;
  while(t < 120){
    if(buf > 24){ t += buf - 24; buf = 24; continue; }
    if(play==='adapt') { q = 0; Q.forEach((v, i)=>{ if(v < seen*.75) q = i; }); if(buf < seg && q > 0 && !first) q--; if(first) q = 1; }
    let need = Q[q]*L, took = .1; t += .1; while(need > 0){ const v = line(t, train); const d = Math.min(.1, need/v); need -= v*d; took += d; t += d; if(took > 60) break; }
    if(on){ const s = Math.max(0, took - buf); stall += s; if(s > .05) gaps.push([Math.min(120, t - s), Math.min(120, t)]); buf = Math.max(0, buf - took); } buf += L; if(!on){ on = true; start = t; } seen = Q[q]*L/Math.max(.05, took - .1)*.6 + seen*.4; first = false; sum += Q[q]*L; n += L; log.push([Math.min(t, 120), q, buf]);
  }
  return {stall, start, sharp:sum/n, log, gaps};
});
const load = c=>{ const w = watch({play:c.play, seg:c.seg, train:c.train}), all = c.rps*(w.sharp || 0)/1000, ours = all*(c.cdn ? 1 - BIG : 1); return {all, ours, net:ours/LINE}; };
const thin = c=> Math.max(1, Math.round(c.rps/c.seg/90));
function run(c, n, seed, keep = true){
  const on = c.play && c.rps, rate = on ? Math.max(20, Math.min(90, c.rps/c.seg)) : 1, R = ready({min:c.min, split:c.split, wk:c.wk, crash:c.crash}), L = load(c);
  return kPlay({n:on ? Math.min(n, 1200) : 14, rate, seed, keep, look:60,
    setup(s){ const work = s.st('wk', Math.min(6, c.wk)), m = c.split ? 260 : 4; let k = 0; const more = ()=>{ if(k++ >= m) return; s.side(function*(){ if(k < 60 || k % 2) yield ['go', 'a', 'raw', 260, 'up']; yield ['go', 'raw', 'q', 80, 'up']; const bad = c.crash && k===(c.split ? 20 : 3); yield ['in', work, c.split ? 500 : 5000, 'q', bad ? 'fail' : 'up']; if(bad) yield ['in', work, c.split ? 500 : 5000, 'q', 'up']; yield ['go', 'wk', 'out', 120, 'cdc']; }); s.at(s.t + (c.split ? 45 : 300), more); }; more(); },
    *make(r, s){ if(!on){ yield 10; return; } const by = c.cdn ? 'cdn' : 'out', far = s.R() > BIG; yield ['go', 'u', by, 80, 'req']; if(c.cdn && far){ yield ['go', 'cdn', 'out', 120, 'ask']; yield ['back', 'cdn', 'out', 120, 'cdc']; } yield Math.min(400, 20 + L.net*60); yield ['back', 'u', by, 140, 'cdc']; }});
}
const solve = kKeep(c=>{ const o = Object.assign({}, ready({min:c.min, split:c.split, wk:c.wk, crash:c.crash}), watch({play:c.play, seg:c.seg, train:c.train}), load(c), {bad:0}); o.busy = o.net; return o.net >= 1 ? Object.assign(o, {stuck:true, out:LINE}) : o; });
const long = v=> v >= 5400 ? (v/3600).toFixed(1) + ' h' : v >= 120 ? Math.round(v/60) + ' min' : v >= 10 ? Math.round(v) + ' s' : v.toFixed(1) + ' s', gbit = v=> v >= 1000 ? (v/1000).toFixed(1) + ' Tbit/s' : (v < 10 ? v.toFixed(1) : Math.round(v)) + ' Gbit/s', sharp = v=> v ? v.toFixed(1) + ' Mbit/s' : 'nobody yet';
function scene(c, tight){
  const N = [kPart('a', 'client', 'Lea', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), w = c.play && c.rps;
  N.push(kPart('raw', 'blob', 'Upload', ...kAt(2.6, 0), {tag:'', small:1}), kPart('q', 'queue', c.split ? 'Pieces to do' : 'To do', ...kAt(4.8, 0), {tag:'', small:1}), kPart('wk', 'worker', c.wk > 1 ? `Machines ×${c.wk}` : 'One machine', ...kAt(7.2, 0), {n:Math.min(6, c.wk), down:c.crash ? 1 : 0, tag:c.crash ? 'One died' : 'Ready in ' + long(M.ready), state:M.ready > 3600 ? 'over' : 'ok'}), kPart('out', 'blob', 'Film, 4 qualities', ...kAt(w ? 7.2 : 9.8, w ? 2.6 : 0), Object.assign({low:w ? 1 : 0}, w && !c.cdn ? kLoad(M.net) : {tag:''})));
  E.push(['a', 'raw'], ['raw', 'q'], ['q', 'wk'], ['wk', 'out']);
  if(w){ const bad = M.stall > 1; N.push(kPart('u', 'client', c.rps > 1 ? 'Viewers' : 'A viewer', ...kAt(.2, 2.6), {low:1, tag:M.stuck ? '' : bad ? 'Picture stands still' : c.train ? 'On a train' : '', state:bad ? 'over' : 'ok'})); if(c.cdn){ N.push(kPart('cdn', 'cdn', 'CDN', ...kAt(3.7, 2.6), {low:1, tag:tight ? '' : kPct(BIG) + ' found', state:'ok'})); E.push(['u', 'cdn'], ['cdn', 'out']); } else E.push(['u', 'out']); }
  return {nodes:N, edges:E};
}
const strip = M=> { const W = 210, H = 62, x = t=> 4 + t/120*(W - 8); let d = ''; M.log.forEach(([t, q], i)=>{ const a = i ? M.log[i - 1][0] : 0; d += `<rect x="${x(a).toFixed(1)}" y="${(H - 6 - (q + 1)*12).toFixed(1)}" width="${Math.max(1, x(t) - x(a) - .6).toFixed(1)}" height="${(q + 1)*12}" class="${q >= 2 ? '' : q ? 'soft' : 'warm'}"/>`; }); M.gaps.forEach(([a, b])=>{ d += `<rect x="${x(a).toFixed(1)}" y="4" width="${Math.max(2, x(b) - x(a)).toFixed(1)}" height="${H - 10}" class="bad"/>`; }); return `<svg viewBox="0 0 ${W} ${H + 12}" class="st-plot st-strip"><path class="ax" d="M4 4V${H - 6}H${W - 4}"/>${d}<text x="4" y="${H + 9}">0 s</text><text x="${W - 4}" y="${H + 9}" text-anchor="end">2 minutes</text></svg>`; };
const PANELS = {
  one:(c, M)=> ['Getting it ready', kRow('The film', long(c.min*60)) + kRow('Qualities to make', '4') + kRow('One hour takes', '≈ 1 hour each') + kRow('Machines', c.wk) + kRow('Ready after', long(M.ready), M.ready > 3600 ? 'bad' : 'good')],
  cut:(c, M)=> ['The same film, cut into pieces', kBars([['Whole, one', ready({min:c.min, split:0, wk:1, crash:0}).ready], ['Whole, 100', ready({min:c.min, split:0, wk:100, crash:0}).ready], ['Pieces, 100', ready({min:c.min, split:1, wk:100, crash:0}).ready]].map(([t, v], i)=> [t, v, long(v), v > 3000 ? 'bad' : 'good', i===2 && !!c.split])) + kRow('Pieces of 10 s', kN(M.jobs)) + kRow('Put together again', '4 s')],
  crash:(c, M)=> ['A machine dies while working', kRow('A piece takes', long(M.each)) + kRow('Work lost', long(M.lost), M.lost > 100 ? 'bad' : 'good') + kRow('Done again by', 'the next free one') + kRow('Ready after', long(M.ready), 'good') + kRow('With whole films', long(ready({min:c.min, split:0, wk:100, crash:1}).lost) + ' lost', 'bad')],
  play:(c, M)=> ['What the player shows', strip(M) + kRow('Higher', 'a sharper picture') + (M.gaps.length ? kRow('Red', 'the picture stands still', 'bad') : '') + kRow('Starts after', long(M.start)) + kRow('Stands still', M.stall > .05 ? long(M.stall) : 'never', M.stall > .5 ? 'bad' : 'good') + kRow('On average', sharp(M.sharp))],
  seg:(c, M)=> ['How long is a piece?', kBars([2, 6, 20].map(s=>{ const w = watch({play:'adapt', seg:s, train:c.train}); return [`${s} seconds`, w.start + w.stall, `${w.start.toFixed(1)} s, ${w.stall > .05 ? long(w.stall) + ' still' : 'no stop'}`, w.stall > .5 ? 'bad' : '', s===c.seg]; })) + kRow('Shown', 'start, and stops') + kRow('Questions per viewer', `1 every ${c.seg} s`)],
  net:(c, M)=> ['Everybody watches', kRow('Watching', kN(c.rps)) + kRow('Each needs', sharp(M.sharp)) + kRow('Together', gbit(M.all)) + kRow('From our storage', gbit(M.ours), M.net >= 1 ? 'bad' : 'good') + kRow('Our line', gbit(LINE)) + (c.cdn ? kRow('Found close by', kPct(BIG), 'good') : '')],
  wave:(c, M)=> ['Eight o’clock, a new episode', kRow('Ask for piece 1', kN(c.rps) + ' at once') + kRow('Cities with a CDN', '200') + kRow('Each asks', 'once, others wait', 'good') + kRow('So storage sends it', '200 times', 'good') + kRow('Without waiting', kN(c.rps) + ' times', 'bad')],
  sum:(c, M)=> ['The whole design', kRow('A film of an hour', 'ready in ' + long(ready({min:60, split:1, wk:c.wk, crash:0}).ready), 'good') + kRow('Starts after', long(M.start), 'good') + kRow('Stands still', M.stall > .05 ? long(M.stall) : 'never', 'good') + kRow('Watching', kN(c.rps)) + kRow('From our storage', gbit(M.ours)) + kRow('May break', 'any machine', 'good')],
};
SD_LIVE['video-streaming'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'the film as it was'], ['cdc', 'a piece, ready'], ['ask', 'asks storage']], warm:()=> 1500,
  cards:(c, M)=> [{k:'ready', t:'Film is ready after', v:M.ready, fmt:long, tone:M.ready > 3600 ? 'bad' : 'good'}, {k:'start', t:'Starts after', v:M.start || NaN, fmt:v=> isFinite(v) ? long(v) : '–', tone:''}, {k:'stall', t:'Stands still', v:c.play ? M.stall : NaN, fmt:v=> !isFinite(v) ? '–' : v > .05 ? long(v) : 'never', tone:!c.play ? '' : M.stall > .5 ? 'bad' : 'good'}, {k:'net', t:'Our line', v:c.rps ? M.net : NaN, fmt:v=> isFinite(v) ? kPct(v) + ' full' : '–', tone:!c.rps ? '' : M.net >= 1 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['min', 'The film lasts', v=> long(v*60)], ['split', 'The film is', v=> v ? 'cut into pieces' : 'one file'], ['wk', 'Machines'], ['crash', 'Machines that died', v=> v || 'none'], ['play', 'The player gets', v=> ({'':'nothing yet', one:'one file, best quality', adapt:'pieces that fit its line'})[v]], [c=> c.play==='adapt' ? c.seg : null, 'A piece lasts', v=> v + ' s'], ['train', 'The viewer sits', v=> v ? 'on a train' : 'at home'], ['rps', 'Watching', v=> kN(v)], ['cdn', 'Pieces close by', v=> v ? 'yes' : 'no']], [['Film is ready after', M=> M.ready, long, true], ['Picture stands still', M=> M.sharp ? M.stall : null, v=> v > .05 ? long(v) : 'never', true], ['Average picture', M=> M.sharp || null, sharp], ['From our storage', M=> M.ours || null, gbit, true]]),
  operate:{
    start:{min:60, wk:1, play:'one', train:1, rps:20000}, rps:[100, 2000000], rate:'Watching', per:'', panels:[['play', 'The player'], ['cut', 'Getting ready'], ['net', 'Our line'], ['seg', 'Pieces']],
    segs:[{k:'split', t:'The film is', o:[[0, 'One file'], [1, 'Cut into pieces']]}, {k:'wk', t:'Machines', o:[[1, '1'], [20, '20'], [100, '100']]}, {k:'play', t:'The player gets', o:[['one', 'One file, best quality'], ['adapt', 'Pieces that fit']]}, {k:'seg', t:'A piece lasts', when:S=> S.play==='adapt', o:[[2, '2 s'], [6, '6 s'], [20, '20 s']]}, {k:'train', t:'The viewer sits', o:[[0, 'At home'], [1, 'On a train']]}, {k:'cdn', t:'Pieces close by', o:[[0, 'No'], [1, 'Yes']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} people need **${gbit(M.ours)}** from your storage, and its line carries **${gbit(LINE)}**. They mostly watch the same films, so keep the pieces close to them.`;
      if(M.stall > .5) return `On the train the line gives 1.6 Mbit/s and the player keeps asking for ${c.play==='one' ? '5' : 'more'}. Its buffer runs empty and the picture stands still for **${long(M.stall)}**.`;
      return `The film is ready after **${long(M.ready)}**. ${c.train ? 'When the line gets bad, the player takes smaller pieces and goes on.' : 'At home the line is good enough for the best picture.'} Your line is ${kPct(M.net)} full.`;
    },
    goals:[
      {text:'Get a film of an hour ready in **under 5 minutes**.', test:(c, M)=> c.min===60 && M.ready < 300, win:'Hundreds of small jobs can be shared. One large one cannot.'},
      {text:'Watch it **on a train** without the picture standing still.', test:(c, M)=> c.train && c.play && M.stall < .5, win:'A softer picture is better than a frozen one.'},
      {text:'Let **a million** people watch.', test:(c, M)=> c.rps >= 980000 && !M.stuck && M.stall < .5, win:'They all watch the same pieces. Those wait in every city.'}],
  },
};
}
