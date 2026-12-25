/* 14-finetuned-models.js: the live design "Many fine-tuned models on shared GPUs". One model, 500 thin sheets on top. Where is a customer's sheet, how does a
   new one get in, and what if it is worse? Sizes and speeds come from aiServe and aiLora. */
import { SD_LIVE } from './13s-story.js';
import { kaiLoad, kaiMb, kaiMonth, kaiSec, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPopular, kRow } from './13u-live-kit.js';
import { AI_SHAPE } from './13u-live-safe.js';
import { aiLora } from './70-aisd-2-traffic.js';
{
const ONE = aiLora({rank:16, n:1}).bytes, SLOW = .1, STORE = 1e8, HOMES = 2, OLD = .9, BAD = .62, NEW = .94, TRAIN = .5;   /* bytes of a sheet; mixing sheets costs a tenth; bytes a second from the store (assumed); servers a customer lives on; good answers of Acme's version 7, of a bad 8 and a mended 8 (assumed); what teaching takes from the GPUs, if it is done on them (assumed) */
/* rps of all customers; cust; way: to 'any' server or 'home', where the sheet is; hold: sheets in a GPU; ver: Acme's version 7, 'bad' or 'good' 8; gate: it is tried first; teach: 'no', 'here' on the same GPUs or 'away'; n: GPU servers */
const base = {rps:1, cust:1, way:'any', hold:50, ver:'7', gate:0, teach:'no', n:1};
const solve = kKeep(c=>{
  const L = kaiLoad({rps:c.rps*(1 + SLOW)/(c.teach==='here' ? 1 - TRAIN : 1), n:c.n, prompt:AI_SHAPE.prompt, output:AI_SHAPE.output, extra:ONE*Math.min(c.hold, c.cust)}), pop = kPopular(c.cust, .9);
  /* a server sees all customers, or only those who live there: as many of them as it can hold are ready, the most asked for first */
  const share = c.way==='home' ? Math.min(1, HOMES/c.n) : 1, reach = Math.min(c.cust, c.hold/share); let hit = 0; for(let i = 0; i < reach; i++) hit += pop.p(i);
  const fetch = ONE/STORE, stopped = c.ver==='bad' && c.gate ? 1 : 0, good = c.ver==='bad' ? stopped ? OLD : BAD : c.ver==='good' ? NEW : OLD, o = {S:L.S, hit:hit > .9999 ? 1 : hit, fetch, good, stopped, use:L.use, busy:L.use, gen:L.gen, month:kaiMonth(L.S, c.n), own:kaiMonth(L.S, c.cust), bad:0};
  return L.use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:c.rps/L.use, first:NaN, cold:NaN}) : Object.assign(o, {first:L.first + (1 - o.hit)*fetch, warm:L.first, cold:L.first + fetch});
});
const thin = c=> Math.max(1, Math.round(c.rps/6));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, many = c.cust > 1, id = r=> many ? c.way==='home' ? r.k==='a' ? 'g0' : 'g1' : 'g' + r.g : 'g0';
  return kaiTalk({n, rate:c.rps/z, seed, keep, say:4, hop:60, look:380, seats:M.stuck ? 5 : undefined, path:(s, r)=>{ r.k = many ? s.R() < .45 ? 'a' : 'b' : 'a'; r.g = s.R() < .5 ? 0 : 1; r.cold = s.R() > M.hit; return [r.k, 'gw', id(r)]; }, cls:(s, r)=> r.k==='a' ? 'req' : 'cdc', read:(s, r)=> r.cold ? .5 : .1, write:M.gen, also:s=>{
    if(many && M.hit < .97) for(let i = 1; i < 60; i++) if(s.R() < Math.min(1, (1 - M.hit)*2)) s.at(i*600, ()=> s.side(function*(){ yield ['go', 'st', s.R() < .5 ? 'g0' : 'g1', 500, 'wait']; }));
    if(c.teach!=='no') for(let i = 1; i < 30; i++) s.at(i*1100, ()=> s.side(function*(){ yield ['go', c.teach==='here' ? 'g1' : 'tr', 'st', 500, 'ask']; })); }});
}
function scene(c, tight){
  const N = [kPart('a', 'client', 'Acme', ...kAt(0, c.cust > 1 ? -1 : 0), {tag:c.ver==='7' ? '' : kPct(solve(c).good) + ' good', state:solve(c).good < .8 ? 'over' : 'ok'})], X = []; if(c.off) return {nodes:N, edges:X}; const M = solve(c), many = c.cust > 1;
  N.push(kPart('gw', 'gateway', tight ? 'Gate' : 'Gateway', ...kAt(3, 0), {tag:c.way==='home' ? 'knows where' : ''}), kPart('g0', 'gpu', many ? 'GPUs 1 to ' + c.n/2 : 'One GPU', ...kAt(6.1, many ? -1.1 : 0), Object.assign({n:Math.min(3, Math.max(1, c.n/2))}, kLoad(M.use)))); X.push(['a', 'gw'], ['gw', 'g0']);
  if(many) { N.push(kPart('b', 'client', c.cust - 1 + ' others', ...kAt(0, 1.4)), kPart('g1', 'gpu', `GPUs ${c.n/2 + 1} to ${c.n}`, ...kAt(6.1, 1.3), Object.assign({n:Math.min(3, c.n/2)}, kLoad(M.use))), kPart('st', 'blob', tight ? 'Sheets' : 'All sheets', ...kAt(9, .2), {small:1, tag:kN(c.cust)})); X.push(['b', 'gw'], ['gw', 'g1'], ['st', 'g0'], ['st', 'g1']); }
  if(c.teach==='away'){ N.push(kPart('tr', 'gpu', tight ? 'School' : 'Teaches', ...kAt(9.3, 2.4), {small:1, low:1})); X.push(['tr', 'st']); }
  return {nodes:N, edges:X};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), VER = {'7':'7', bad:'8', good:'8, mended'};
const PANELS = {
  sheet:(c, M)=> ['A thin sheet on top', kRow('The model', '16 GB, for all') + kRow('Acme’s own', kaiMb(ONE), 'good') + kRow('Taught with', '3,000 of its answers') + kRow('It sounds like', 'Acme', 'good') + kRow('First token', kaiSec(M.first), 'good') + kRow('Good answers', kPct(M.good), 'good')],
  many:(c, M)=> ['Whose sheet is there?', kRow('Customers', kN(c.cust)) + kRow('A GPU holds', kN(c.hold) + ' sheets') + kBars([['It is there', M.hit, kPct(M.hit), 'good'], ['Has to be fetched', 1 - M.hit, kPct(1 - M.hit), 'bad']]) + kRow('To fetch one', kaiSec(M.fetch), 'warm') + kRow('First token', kaiSec(M.first), M.first > .13 ? 'bad' : 'good')],
  home:(c)=>{ const r = o=> like(c, o); return ['Where to?', kBars([['Any, holds 50', 1 - r({way:'any', hold:50}).hit, kPct(1 - r({way:'any', hold:50}).hit) + ' fetched', 'bad', c.way==='any' && c.hold===50], ['Home, holds 50', 1 - r({way:'home', hold:50}).hit, kPct(1 - r({way:'home', hold:50}).hit) + ' fetched', '', c.way==='home' && c.hold===50], ['Home, holds 200', 1 - r({way:'home', hold:200}).hit, kPct(1 - r({way:'home', hold:200}).hit) + ' fetched', 'good', c.way==='home' && c.hold===200]]) + kRow('Each customer has', 'two homes', 'good') + kRow('200 sheets need', kaiMb(200*ONE)) + kRow('First token', kaiSec(r({}).first), 'good')]; },
  key:()=> ['Whose is it?', kRow('The request says', '“Acme’s model”') + kRow('The key says', 'Bistro', 'warm') + kRow('Which one counts?', 'only the key', 'good') + kRow('In one batch', 'many customers') + kRow('Each word', 'with its own sheet', 'good') + kRow('A mix-up', 'would be the end', 'bad')],
  ver:(c, M)=> ['Version 8', kRow('Taught with', 'last year’s prices', 'bad') + kBars([['Version 7', OLD, kPct(OLD), 'good', M.good===OLD], ['Version 8', BAD, kPct(BAD), 'bad', M.good===BAD]]) + kRow('Tried first?', c.gate ? 'on 500 of Acme’s' : 'no', c.gate ? 'good' : 'bad') + kRow('Acme’s customers', M.good < .8 ? 'get wrong prices' : 'notice nothing', M.good < .8 ? 'bad' : 'good')],
  live:(c, M)=> ['A pointer is moved', kRow('Version 8', 'taught again') + kRow('On Acme’s test', `${kPct(OLD)} → ${kPct(NEW)}`, 'good') + kRow('The list says', 'Acme: 8', 'good') + kRow('Seen by all after', 'a minute') + kRow('Version 7', 'is still there', 'good') + kRow('Way back', 'one minute, too', 'good')],
  teach:(c)=>{ const a = like(c, {teach:'here'}), b = like(c, {teach:'away'}); return ['Teaching and answering', kRow('Acme teaches', 'for an hour') + kBars([['Same GPUs', a.use, kPct(a.use) + ' busy', 'bad', c.teach==='here'], ['Other GPUs', b.use, kPct(b.use) + ' busy', 'good', c.teach==='away']]) + kRow('Everybody waits', c.teach==='here' ? 'yes' : 'no', c.teach==='here' ? 'bad' : 'good') + kRow('Teaching can wait', 'an answer cannot', 'good')]; },
  own:(c, M)=> ['One GPU for each?', kBars([['A GPU for each', M.own, '$' + (M.own/1e6).toFixed(1) + 'M', 'bad'], ['All share', M.month, kaiUsd(M.month), 'good']]) + kRow('In', 'a month') + kRow('Most customers', 'ask now and then') + kRow('One asks all day?', 'may have its own', 'good') + kRow('And one must not', 'use it all up', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('Customers', kN(c.cust)) + kRow('GPUs', String(c.n), 'good') + kRow('Sheet is there', kPct(M.hit), 'good') + kRow('First token', kaiSec(M.first), 'good') + kRow('A new version', 'is tried first', 'good') + kRow('For each', kaiUsd(M.month/c.cust) + ' a month', 'good')],
};
SD_LIVE['finetuned-models'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['cdc', 'the others'], ['wait', 'a sheet is fetched']], warm:()=> 6000,
  cards:(c, M)=> [{k:'hit', t:'The sheet is there', v:M.hit, fmt:kPct, tone:M.hit > .95 ? 'good' : M.hit > .8 ? 'warm' : 'bad'}, {k:'first', t:'First token after', v:M.first, fmt:v=> isFinite(v) ? kaiSec(v) : 'no end', tone:!isFinite(M.first) ? 'bad' : M.first > .13 ? 'warm' : 'good'}, {k:'good', t:'Acme: good answers', v:M.good, fmt:kPct, tone:M.good < .8 ? 'bad' : 'good'}, {k:'month', t:'GPUs, a month', v:M.month, fmt:kaiUsd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['cust', 'Customers', kN], ['way', 'A request goes', v=> v==='any' ? 'to any server' : 'to where its sheet is'], ['hold', 'Sheets in a GPU', kN], ['ver', 'Acme’s version', v=> VER[v]], ['gate', 'A new version', v=> v ? 'is tried first' : 'goes live at once'], ['teach', 'Teaching', v=> ({no:'is not going on', here:'on the same GPUs', away:'on other GPUs'})[v]], ['n', 'GPU servers', kN]], [['The sheet is there', M=> M.hit, kPct, false], ['First token', M=> M.stuck ? null : M.first, kaiSec, true], ['Acme: good answers', M=> M.good, kPct, false]]),
  operate:{
    start:{rps:100, cust:500, n:8, ver:'bad'}, rps:[10, 200], rate:'Requests', panels:[['home', 'The sheets'], ['ver', 'Version 8'], ['teach', 'Teaching'], ['own', 'The bill']],
    segs:[{k:'way', t:'A request goes', o:[['any', 'To any server'], ['home', 'To its home']]}, {k:'hold', t:'Sheets in a GPU', o:[[50, '50'], [200, '200']]}, {k:'gate', t:'A new version', o:[[0, 'Live at once'], [1, 'Tried first']]}, {k:'ver', t:'Acme’s version', o:[['7', '7'], ['bad', 'A bad 8'], ['good', 'A good 8']]}, {k:'teach', t:'Teaching', o:[['no', 'Not now'], ['here', 'Same GPUs'], ['away', 'Other GPUs']]}, {k:'n', t:'GPU servers', o:[[4, '4'], [8, '8'], [16, '16']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} requests a second are too many for ${c.n} servers${c.teach==='here' ? ', because **teaching takes half** of them' : ''}. The line grows for all ${c.cust} customers.`;
      if(M.good < .8) return `Acme’s version 8 learned last year’s prices, and nobody tried it first. Only **${kPct(M.good)}** of the answers are good now.`;
      if(M.hit < .95) return `${kPct(1 - M.hit)} of the time the sheet has to be fetched first, and that takes ${kaiSec(M.fetch)}. ${c.way==='any' ? 'Each server gets **all 500 customers**.' : `A server has ${Math.round(c.cust*HOMES/c.n)} customers now, and room for **${c.hold}**.`}`;
      return `The sheet is there **${kPct(M.hit)}** of the time, and the first token comes after ${kaiSec(M.first)}.${M.stopped ? ' The bad version 8 was stopped, and Acme still has its 7.' : ''}`;
    },
    goals:[
      {text:'Acme’s **version 8 is bad**. Let no customer of theirs see it.', test:(c, M)=> c.ver==='bad' && M.good > .85 && !M.stuck, win:'Try it on their own questions, before they do.'},
      {text:'Have the sheet there **at least 19 times in 20**.', test:(c, M)=> M.hit >= .95 && !M.stuck, win:'Send them to where their things are.'},
      {text:'Acme is **teaching** a new one. Nobody else may wait.', test:(c, M)=> c.teach!=='no' && !M.stuck && M.hit >= .95 && M.first < .15 && c.n <= 8, win:'Learning can wait. An answer cannot.'},
    ],
  },
};
}
