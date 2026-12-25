/* 14-feature-flags.js: the live design "Feature flags". A list of switches that every server has to know. Where the list lies decides how long a
   question takes, how much is sent, and how many people a bad change hurts before the last server has heard "off". */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const SERVERS = 2000, FLAGS = 3000, MB = 3, PER = 20, WAY = 2, ANSWERS = 20000, WIRE = 10, RELAYS = 10, RTT = 40, WORK = 8;   /* app servers; switches, and the MB of the whole list; questions on one page; ms there and back; questions the service answers in a second; Gb/s it can send; ms a page is worked on */
/* rps questions "is this on?" in a second; way: ask (each time) | poll (fetch the list every so many seconds) | push (a change is sent on); poll; relay: helpers send it on;
   roll: per cent of the people who get the new thing; same: the same people each time; down: the service is gone; snap: the last list also lies in a safe place */
const base = {rps:500, way:'ask', poll:60, relay:0, roll:100, same:0, down:0, snap:0};
const hash = s=>{ let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; return h >>> 0; };
const inside = (who, roll)=> hash('new-checkout:' + who)%100 < roll;
const counted = kKeep(({roll})=>{ let n = 0; for(let i = 0; i < 10000; i++) if(inside('person' + i, roll)) n++; return n; });
const load = c=>{ const ask = c.way==='ask' ? c.rps : c.way==='poll' ? SERVERS/c.poll : 0, gb = c.way==='poll' ? SERVERS/c.poll*MB*8/1000 : 0, use = Math.max(ask/ANSWERS, gb/WIRE), lines = c.way==='push' ? c.relay ? RELAYS : SERVERS : 0;
  const reach = c.way==='ask' ? 0 : c.way==='poll' ? c.poll : c.relay ? .2 : .5, pages = c.rps/PER, hurt = pages*(c.roll/100)*(c.way==='poll' ? c.poll/2 : reach), again = (c.relay ? RELAYS : SERVERS)*MB*8/1000/WIRE;
  return {ask, gb, use:c.down ? 0 : use, lines, reach, pages, hurt, again, page:WORK + (c.way==='ask' ? PER*WAY : 0), blind:c.down && c.way==='ask' ? 1 : 0}; };
const thin = c=> Math.max(1, Math.round(c.rps/60));
function run(c, n, seed, keep = true){
  const z = keep ? thin(c) : 1; let S;
  return kPlay({n, rate:c.rps/z, seed, keep, look:80,
    setup(s){ S = s.st('flg', 8); if(!keep || c.way==='ask' || c.down) return; const gap = c.way==='push' ? 700 : c.poll < 5 ? 60 : 900, g = ()=>{ if(!s.on()) return; s.side(function*(){ if(c.way==='poll'){ yield ['go', 'app', 'flg', 120, 'ask']; yield ['back', 'app', 'flg', 160, 'cdc']; } else if(c.relay){ yield ['go', 'flg', 'rel', 110, 'cdc']; yield ['go', 'rel', 'app', 110, 'cdc']; } else yield ['go', 'flg', 'app', 180, 'cdc']; }); s.at(s.t + gap, g); }; g(); },
    *make(r, s){
      yield ['go', 'u', 'app', RTT/2]; yield s.exp(WORK/4) + WORK*.75;
      if(c.way==='ask') for(let i = 0; i < (keep ? 3 : PER); i++){ yield ['go', 'app', 'flg', WAY/2, c.down ? 'fail' : 'ask']; if(c.down){ r.bad = 1; break; } if(i===0) yield ['in', S, s.exp(8/ANSWERS*1000)*z, 'app', 'ask']; yield ['back', 'app', 'flg', WAY/2, 'ask']; }
      yield ['back', 'u', 'app', RTT/2, r.bad ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{ const L = load(c), o = Object.assign(L, {busy:L.use, bad:L.blind}); if(L.use >= 1) return Object.assign(o, {stuck:true, come:L.ask, out:c.way==='poll' ? WIRE*1000/(MB*8) : ANSWERS}); if(L.blind) return Object.assign(o, {p50:NaN, p99:NaN}); const q = kStats(run(c, 5000, 7, false), c.rps); return Object.assign(o, {p50:q.p50, p99:q.p99}); });
const secs = v=> v===0 ? 'at once' : v < 1 ? kMs(v*1000) : v < 60 ? Math.round(v) + ' s' : Math.round(v/60) + ' min';
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), far = c.relay ? 9.2 : 7.4;
  N.push(kPart('app', 'app', 'App servers', ...kAt(3.5, 0), {n:4, tag:c.way==='ask' ? '' : 'know the list'})); E.push(['u', 'app']);
  if(c.relay){ N.push(kPart('rel', 'stream', tight ? 'Pass on' : 'Pass it on', ...kAt(6.5, 0), {n:3, tag:''})); E.push(['flg', 'rel'], ['rel', 'app']); } else E.push(['app', 'flg']);
  N.push(kPart('flg', 'registry', tight ? 'Switches' : 'The switches', ...kAt(far, 0), c.down ? {down:1, state:'dead', tag:'Gone'} : c.way==='push' ? {tag:''} : kLoad(M.use)));
  if(c.snap){ N.push(kPart('snap', 'cdn', tight ? 'Last list' : 'The last list', ...kAt(c.relay ? 6.3 : 5.4, 2.6), {low:1, small:1, tag:''})); E.push(['snap', 'app']); }
  return {nodes:N, edges:E};
}
const NAMES = ['Ann', 'Ben', 'Cleo', 'Dan'];
const PANELS = {
  one:(c, M)=> ['A switch in the code', kRow('if (is on)', 'show the new checkout') + kRow('else', 'show the old one') + kRow('Questions', kN(c.rps) + '/s') + kRow('One takes', WAY + ' ms') + kRow('On one page', PER + ' questions') + kRow('Service', kPct(M.use) + ' busy', M.use >= 1 ? 'bad' : 'good')],
  ask:(c, M)=> ['Asked each time', kBars([['The page', WORK, WORK + ' ms'], [PER + ' questions', PER*WAY, PER*WAY + ' ms', 'bad', c.way==='ask'], ['From memory', .02, 'nothing', 'good', c.way!=='ask']]) + kRow('Questions', kN(c.rps) + '/s') + kRow('Service gets', c.way==='ask' ? kN(M.ask) + '/s' : c.way==='poll' ? `${M.ask.toFixed(0)} lists/s` : 'nothing', M.use >= 1 ? 'bad' : 'good') + kRow('It can answer', kN(ANSWERS) + '/s')],
  list:(c, M)=> ['The list', kRow('Switches', kN(FLAGS)) + kRow('Together', MB + ' MB') + kRow('App servers', kN(SERVERS)) + kRow('Fetched', c.way==='poll' ? `every ${c.poll} s` : 'never', '') + kRow('That is', M.gb.toFixed(1) + ' Gb/s', M.use >= 1 ? 'bad' : 'good') + kRow('A question', 'a look in memory', 'good')],
  hurt:(c, M)=> ['The new checkout is broken', kRow('Somebody presses', '“off”') + kRow('Last server knows', secs(M.reach), M.reach > 10 ? 'bad' : 'good') + kRow('Pages meanwhile', kN(M.pages) + '/s') + kRow('See the new one', c.roll + '%') + kRow('Broken pages', M.hurt < 1 ? 'none' : kN(M.hurt), M.hurt > 1e5 ? 'bad' : M.hurt > 2000 ? 'warm' : 'good')],
  how:(c, M)=> ['How does news travel?', kBars([['Every 60 s', 60, 'up to 1 min', '', c.way==='poll' && c.poll===60], ['Every second', 1, load({...c, way:'poll', poll:1}).gb.toFixed(0) + ' Gb/s', 'bad', c.way==='poll' && c.poll===1], ['Sent on', .5, 'half a second', 'good', c.way==='push']]) + kRow('Service can send', WIRE + ' Gb/s') + kRow('It sends', c.way==='push' ? 'only what is new' : M.gb.toFixed(1) + ' Gb/s', M.use >= 1 ? 'bad' : 'good')],
  relay:(c, M)=> ['After a restart', kRow('Want the list', c.relay ? RELAYS + ' helpers' : kN(SERVERS) + ' servers', c.relay ? 'good' : 'bad') + kRow('Each', MB + ' MB') + kRow('The service needs', M.again < 1 ? kMs(M.again*1000) : M.again.toFixed(1) + ' s', M.again > 1 ? 'bad' : 'good') + kRow('Open lines', kN(M.lines)) + kRow('A change arrives', 'in ' + secs(M.reach), 'good')],
  roll:(c, M)=> ['One in ten, but who?', NAMES.map(n=>{ const h = hash('new-checkout:' + n)%100; return kRow(`${n} is number ${h}`, h < c.roll ? 'new' : 'old', h < c.roll ? 'warm' : ''); }).join('') + kRow('New is below', c.roll) + kRow('Of 10,000 people', kN(counted({roll:c.roll})) + ' see it', 'good')],
  step:(c, M)=> ['A little at a time', kBars([1, 10, 50, 100].map(r=>{ const L = load({...c, roll:r}); return [r + '%', L.pages*r/100*60, kN(L.pages*r/100*60) + ' pages', r===100 ? 'bad' : '', c.roll===r]; })) + kRow('If broken for', 'a minute') + kRow('With 10%', 'nine in ten see nothing', 'good')],
  down:(c, M)=> ['The service is gone', kRow('App servers', c.way==='ask' ? 'get no answer' : 'keep the list', c.way==='ask' ? 'bad' : 'good') + kRow('Pages', c.way==='ask' ? 'all broken' : 'as before', c.way==='ask' ? 'bad' : 'good') + kRow('A new server', c.snap ? 'reads the last list' : 'knows nothing', c.snap ? 'good' : 'bad') + kRow('Press “off”', 'not now', 'warm')],
  old:(c, M)=> ['Switches nobody removes', kBars([[1, 2], [5, 32], [10, 1024]].map(([n, w])=> [n + (n===1 ? ' switch' : ' switches'), Math.log2(w), kN(w) + ' ways', n===10 ? 'bad' : ''])) + kRow('Each is a fork', 'in the code') + kRow('Tested', 'surely not all', 'warm') + kRow('In use for good?', 'take it out', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Questions', kN(c.rps) + '/s') + kRow('Service gets', 'none of them', 'good') + kRow('“Off” is everywhere', 'in ' + secs(M.reach), 'good') + kRow('Broken pages', M.hurt < 1 ? 'none' : kN(M.hurt), 'good') + kRow('Service gone', 'nobody notices', 'good') + kRow('A page takes', kMs(M.p50))],
};
SD_LIVE['feature-flags'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:7, thin, legend:[['ask', 'is it on?'], ['cdc', 'the list, or a change'], ['fail', 'no answer']], warm:()=> 400,
  cards:(c, M)=> [{k:'rps', t:'Questions', v:c.rps, fmt:v=> kN(v) + '/s', tone:''}, {k:'page', t:'A page takes', v:M.stuck || M.blind ? NaN : M.p50, fmt:v=> isNaN(v) ? 'no answer' : kMs(v), tone:M.stuck || M.blind ? 'bad' : M.p50 > 70 ? 'warm' : 'good'}, {k:'reach', t:'“Off” is everywhere', v:M.reach, fmt:v=> c.down ? 'not now' : v < .01 ? 'at once' : v < 1 ? 'in ' + kMs(v*1000) : 'in ' + Math.round(v) + ' s', tone:M.reach > 10 ? 'bad' : c.down ? 'warm' : 'good'}, {k:'hurt', t:'Broken pages', v:M.hurt, fmt:v=> v < 1 ? 'none' : kN(v), tone:M.hurt > 1e5 ? 'bad' : M.hurt > 2000 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', v=> kN(v) + '/s'], ['way', 'The list', v=> ({ask:'is asked each time', poll:'is fetched', push:'is sent on'})[v]], ['poll', 'Fetched every', v=> v + ' s'], ['relay', 'Helpers', v=> v ? RELAYS : 'none'], ['roll', 'See the new one', v=> v + '%'], ['same', 'Who sees it', v=> v ? 'always the same' : 'by chance'], ['down', 'The service', v=> v ? 'is gone' : 'works'], ['snap', 'The last list', v=> v ? 'lies safe' : 'nowhere']], [['A page takes', M=> M.stuck || M.blind ? null : M.p50, kMs, true], ['Service gets', M=> M.ask, v=> v < 1 ? 'nothing' : kN(v) + '/s', true], ['It sends', M=> M.gb, v=> v.toFixed(1) + ' Gb/s', true], ['“Off” is everywhere', M=> M.reach, secs, true], ['Broken pages', M=> M.hurt, v=> v < 1 ? 'none' : kN(v), true]]),
  operate:{
    start:{rps:500}, rps:[500, 500000], rate:'Questions', panels:[['ask', 'Each time'], ['hurt', '“Off”'], ['how', 'The news'], ['down', 'Service gone']],
    segs:[{k:'way', t:'The list is', o:[['ask', 'Asked'], ['poll', 'Fetched'], ['push', 'Sent on']]}, {k:'poll', t:'Fetched every', when:S=> S.way==='poll', o:[[1, '1 s'], [10, '10 s'], [60, '60 s']]}, {k:'roll', t:'See the new one', o:[[1, '1%'], [10, '10%'], [50, '50%'], [100, 'All']]}, {k:'down', t:'The service', o:[[0, 'Works'], [1, 'Is gone']]}],
    why(c, M){
      if(M.stuck) return c.way==='ask' ? `The service gets **${kN(M.ask)} questions a second** and can answer ${kN(ANSWERS)}. Every page waits for it.` : `${kN(SERVERS)} servers fetch ${MB} MB every second. That is **${M.gb.toFixed(0)} Gb/s**, nearly all of it what they had before.`;
      if(M.blind) return `The service is gone, and every page **waits for its answer**. A small helper has taken the whole site with it.`;
      if(c.way==='ask') return `Each page asks **${PER} questions**, ${WAY} ms each. That is ${PER*WAY} ms before anybody sees anything.`;
      if(M.reach > 5) return `If the new thing is broken, the last server hears "off" after **${M.reach} s**. Until then ${kN(M.hurt)} pages are broken.`;
      return `Questions are answered from memory. "Off" is everywhere **${M.reach < 1 ? 'in ' + kMs(M.reach*1000) : 'after ' + M.reach + ' s'}**, and at most ${M.hurt < 1 ? 'one page is' : kN(M.hurt) + ' pages are'} broken until then.${c.down ? ' The service is gone, but only new changes have to wait.' : ''}`;
    },
    goals:[
      {text:'Answer **500,000 questions** a second.', test:(c, M)=> c.rps >= 490000 && !M.stuck && !M.blind, win:'The list is on every server. Nobody has to be asked.'},
      {text:'Something is broken: have it **off in a second**, everywhere.', test:(c, M)=> c.rps >= 490000 && !M.stuck && !M.blind && M.reach <= 1 && c.way!=='ask', win:'Do not ask whether there is news. Let the news come.'},
      {text:'Keep the damage under **2,000 broken pages**, even with the service gone afterwards.', test:(c, M)=> c.rps >= 490000 && c.down && !M.blind && M.hurt < 2000, win:'Show it to a few first. And what is in memory stays there.'},
    ],
  },
};
}
