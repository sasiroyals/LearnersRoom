/* 14-collab-editor.js: the live design "Collaborative editor". Two people type into the same sentence at the same moment. Every letter is
   really sent, delayed and put in, so the two texts at the end are what this way of doing it produces. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRand, kRow } from './13u-live-kit.js';
{
const RTT = 80, KEYS = 3, CAN = 50000, BATCH = 100, SNAP = 1000;
/* two: a second person writes too; how: save (the whole text, last one wins), lock (one at a time), ops (each letter with its place) or
   shift (and places are moved along); here: your own letters show at once; rps people typing in this document; pack: letters are sent ten
   times a second; home: everybody in a document is on the same server; die: that server dies; snap: a copy of the text every 1,000 letters;
   away: Mia was on a plane */
const base = {rps:1, two:0, how:'save', here:1, pack:0, home:1, die:0, snap:0};
const START = 'the cat sat', ANN = ['black ', 4], MIA = [' down', 11];
/* both type their word at the same time, letter by letter; each letter reaches the other half a trip later */
const texts = kKeep(({how, two, home})=>{
  const put = (t, s, i)=> t.slice(0, i) + s + t.slice(i); let a = START, b = START; if(!two) return {a:put(a, ...ANN), b:put(a, ...ANN), same:true, lost:0};
  if(how==='save'){ const t = put(START, ...MIA); return {a:t, b:t, same:true, lost:ANN[0].trim().length}; }
  if(how==='lock'){ const t = put(put(START, ...MIA), ...ANN); return {a:t, b:t, same:true, lost:0}; }
  const A = [...ANN[0]].map((s, k)=> ({s, i:ANN[1] + k, at:k, w:0})), B = [...MIA[0]].map((s, k)=> ({s, i:MIA[1] + k, at:k, w:1}));
  if(how==='ops' || !home){ A.forEach(o=> a = put(a, o.s, o.i)); B.forEach(o=> b = put(b, o.s, o.i)); B.forEach(o=> a = put(a, o.s, o.i)); A.forEach(o=> b = put(b, o.s, o.i)); return {a, b, same:a===b, lost:0}; }
  /* the server puts them in one order and moves each place past what came before it */
  const move = (o, p)=> Object.assign({}, o, {i:p.i < o.i || p.i===o.i && p.w < o.w ? o.i + 1 : o.i}); let t = START; A.forEach(o=> t = put(t, o.s, o.i)); B.map(o=> A.reduce(move, o)).forEach(o=> t = put(t, o.s, o.i)); a = t;
  let u = START; B.forEach(o=> u = put(u, o.s, o.i)); A.map(o=> B.reduce(move, o)).forEach(o=> u = put(u, o.s, o.i)); return {a, b:u, same:a===u, lost:0};
});
const model = kKeep(c=>{
  const T = texts({how:c.how, two:c.two, home:c.home}), ops = c.rps*KEYS, sent = c.pack ? c.rps*1000/BATCH*Math.min(1, KEYS/10*3) : ops, out = c.how==='save' ? c.rps*.2*c.rps : (c.pack ? 1000/BATCH*c.rps : sent*Math.max(0, c.rps - 1));
  const own = c.how==='lock' ? 4000 : c.here ? 0 : RTT, back = !c.die ? 0 : c.snap ? 2 + SNAP/CAN*1000/1000 : 3 + 1e6/CAN;
  return {T, ops, out, own, back, busy:out/CAN, other:RTT + (c.pack ? BATCH/2 : 0)};
});
const solve = c=>{ const M = model(c); return M.busy >= 1 ? Object.assign({stuck:true, out2:1}, M) : Object.assign({}, M); };
function run(c, n, seed, keep = true){
  const many = c.rps > 2;
  return kPlay({n:Math.min(n, 700), rate:c.pack ? 14 : many ? 26 : c.two ? 9 : 4, seed, keep, look:90, even:1,
    *make(r, s){ const w = c.two && r.i % 2, me = w ? 'b' : 'a', you = w ? 'a' : 'b', at = c.home ? 'doc' : w ? 'doc2' : 'doc', cls = w ? 'up' : 'req';
      if(c.how==='lock' && w){ yield ['go', me, at, 90, 'ask']; yield 300; yield ['back', me, at, 90, 'fail']; return; }
      yield ['go', me, at, RTT/2, cls]; yield 2; if(c.snap || c.how==='save') s.side(function*(){ yield ['go', at, 'log', 90, cls]; });
      if(!c.home) s.side(function*(){ yield ['go', 'doc', 'doc2', 120, 'fail']; });
      if(many) for(let i = 0; i < 2; i++) s.side(function*(){ yield ['back', 'all', at, 90 + 30*i, 'cdc']; }); else if(c.two){ const g = function*(){ yield ['back', you, c.home ? at : w ? 'doc' : 'doc2', RTT/2, 'cdc']; }; s.side(g); }
      yield ['back', me, at, RTT/2]; }});
}
const ms = v=> v===0 ? 'at once' : v >= 1000 ? (v/1000).toFixed(v < 9950 ? 1 : 0) + ' s' : Math.round(v) + ' ms';
function scene(c, tight){
  const N = [kPart('a', 'client', 'Ann', ...kAt(0, c.two ? -1.3 : 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), many = c.rps > 2;
  if(c.two) N.push(kPart('b', 'client', 'Mia', ...kAt(0, 1.6), {low:1, tag:c.how==='lock' ? 'Must wait' : '', state:c.how==='lock' ? 'warm' : 'ok'}));
  const dead = c.die ? {tag:'Taking over', state:'warm'} : null, y = c.home ? 0 : -1.3;
  N.push(kPart('doc', 'app', c.home ? tight ? 'Its server' : 'Server of this text' : 'Server 1', ...kAt(4, y), dead || (many ? kLoad(M.busy) : {tag:''}))); E.push(['a', 'doc']);
  if(!c.home) N.push(kPart('doc2', 'app', 'Server 2', ...kAt(4, 1.6), {low:1, tag:'Its own order', state:'warm'}));
  if(c.two) E.push(['b', c.home ? 'doc' : 'doc2']); if(!c.home) E.push(['doc', 'doc2']);
  if(c.snap || c.how==='save'){ N.push(kPart('log', c.snap ? 'kafka' : 'sql', c.snap ? tight ? 'Letters' : 'Letters and copies' : 'The text', ...kAt(7.8, y), {tag:''})); E.push(['doc', 'log']); if(!c.home && c.snap) E.push(['doc2', 'log']); }
  if(many){ N.push(kPart('all', 'client', `${kN(c.rps - 2)} others`, ...kAt(4.4, 2.8), {low:1, tag:''})); E.push(['all', 'doc']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> model(Object.assign({}, c, o));
const PANELS = {
  one:(c, M)=> ['Ann types “black”', kRow('Before', START) + kRow('After', M.T.a) + kRow('She types', KEYS + ' letters/s') + kRow('Saved', 'the whole text') + kRow('She waits', 'not at all', 'good')],
  two:(c, M)=> ['Both start with “the cat sat”', kRow('Ann adds', 'black') + kRow('Mia adds', 'down') + kRow('Ann', M.T.a, M.T.same && !M.T.lost ? 'good' : 'bad') + kRow('Mia', M.T.b, M.T.same && !M.T.lost ? 'good' : 'bad') + kRow('The same?', M.T.same ? 'yes' : 'no', M.T.same ? 'good' : 'bad') + kRow('Lost', M.T.lost ? 'Ann’s word' : 'nothing', M.T.lost ? 'bad' : 'good')],
  own:(c, M)=> ['Your own letter shows', kBars([['Ask the server', RTT, ms(RTT), 'bad', !c.here], ['Show it here', 1, 'at once', 'good', !!c.here]]) + kRow('Others see it', 'after ' + ms(M.other)) + kRow('Places moved?', 'the server says') + kRow('Then', 'yours moves along', 'good')],
  home:(c, M)=> ['Who decides the order?', kRow('Ann’s server', 'A first, then M') + kRow('Mia’s server', c.home ? 'the same one' : 'M first, then A', c.home ? 'good' : 'bad') + kRow('Ann', M.T.a, M.T.same ? 'good' : 'bad') + kRow('Mia', M.T.b, M.T.same ? 'good' : 'bad') + kRow('All servers', '300, by document')],
  many:(c, M)=> ['Two hundred people, one text', kBars([['Each letter', like(c, {pack:0}).out, kN(like(c, {pack:0}).out) + '/s', like(c, {pack:0}).busy > 1 ? 'bad' : 'warm', !c.pack], ['Packed', like(c, {pack:1}).out, kN(like(c, {pack:1}).out) + '/s', 'good', !!c.pack]]) + kRow('Typing', kN(c.rps)) + kRow('Letters', kN(M.ops) + '/s') + kRow('Server busy', kPct(M.busy), M.busy >= 1 ? 'bad' : 'good') + kRow('Others see it', 'after ' + ms(M.other))],
  back:(c, M)=> ['The server of this text dies', kBars([['All letters', like(c, {die:1, snap:0}).back, ms(like(c, {die:1, snap:0}).back*1000), 'bad', !c.snap], ['From a copy', like(c, {die:1, snap:1}).back, ms(like(c, {die:1, snap:1}).back*1000), 'good', !!c.snap]]) + kRow('Letters so far', '1,000,000') + kRow('After the copy', 'at most ' + kN(SNAP)) + kRow('Lost', 'nothing', 'good')],
  crdt:(c, M)=> ['Two ways to keep places right', kRow('Places move', 'our way') + kRow('Needs', 'one server', 'warm') + kRow('Each letter', 'a few bytes', 'good') + kRow('Letters named', 'the other way') + kRow('Needs', 'no server', 'good') + kRow('Each letter', 'named forever', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('Your letters', 'at once', 'good') + kRow('Others see them', 'after ' + ms(M.other), 'good') + kRow('Same text for all', M.T.same ? 'yes' : 'no', 'good') + kRow('Typing here', kN(c.rps)) + kRow('Server busy', kPct(M.busy), 'good') + kRow('It dies', 'back in 2 s', 'good')],
};
SD_LIVE['collab-editor'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:2, legend:[['up', 'Mia types'], ['cdc', 'to the others']], warm:()=> 900,
  cards:(c, M)=> [{k:'own', t:'Your letter shows', v:M.own, fmt:ms, tone:M.own > 50 ? 'bad' : 'good'}, {k:'other', t:'Others see it after', v:M.stuck ? NaN : c.how==='save' ? 5000 : M.other, fmt:v=> isFinite(v) ? ms(v) : 'no limit', tone:M.stuck || c.how==='save' ? 'bad' : 'good'}, {k:'same', t:'Same text for all', v:M.T.same ? M.T.lost ? 1 : 2 : 0, fmt:v=> ['no', 'a word is lost', 'yes'][Math.round(v)], tone:M.T.same && !M.T.lost ? 'good' : 'bad'}, {k:'busy', t:'Server', v:M.busy, fmt:v=> kPct(v) + ' busy', tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'People typing', v=> kN(v)], ['how', 'What is sent', v=> ({save:'the whole text', lock:'the text, one at a time', ops:'each letter and its place', shift:'and places move along'})[v]], ['here', 'Your own letter', v=> v ? 'shows here at once' : 'waits for the server'], ['pack', 'Letters are sent', v=> v ? 'ten times a second' : 'one by one'], ['home', 'People in one text', v=> v ? 'on one server' : 'on two servers'], ['die', 'Its server', v=> v ? 'died' : 'works'], ['snap', 'A copy of the text', v=> v ? 'every 1,000 letters' : 'never']], [['Your letter shows', M=> M.own, ms, true], ['Others see it after', M=> M.stuck ? null : M.other, ms, true], ['Same text for all', M=> M.T.same ? 1 : 0, v=> v ? 'yes' : 'no'], ['Letters lost', M=> M.T.lost, kN, true], ['Messages', M=> M.out, v=> kN(v) + '/s', true], ['Back after', M=> M.back || null, v=> ms(v*1000), true]]),
  operate:{
    start:{rps:2, two:1, how:'ops', here:0}, rps:[2, 2000], rate:'People typing', per:[1, 'people'], panels:[['two', 'The two texts'], ['many', 'Many people'], ['own', 'Your letter'], ['back', 'A server dies']],
    segs:[{k:'how', t:'What is sent', o:[['save', 'The whole text'], ['lock', 'One at a time'], ['ops', 'Letters and places'], ['shift', 'Places move along']]}, {k:'here', t:'Your own letter', o:[[0, 'Asks the server'], [1, 'Shows at once']]}, {k:'pack', t:'Letters are sent', o:[[0, 'One by one'], [1, 'Ten times a second']]}, {k:'home', t:'People in one text', o:[[0, 'On two servers'], [1, 'On one server']]}, {k:'snap', t:'A copy of the text', o:[[0, 'Never'], [1, 'Every 1,000 letters']]}, {k:'die', t:'Its server', o:[[0, 'Works'], [1, 'Dies']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} people type ${kN(M.ops)} letters a second, and each goes to everybody else: **${kN(M.out)} messages a second**. One server sends ${kN(CAN)}. A text has only one server, so send less often.`;
      if(M.T.lost) return `Both had the same old text. Mia saved last, and hers does not contain Ann's word. It is **gone**.`;
      if(!M.T.same) return `Ann put six letters in front, so Mia's place 11 is now somewhere else. Ann sees "${M.T.a}", Mia sees "${M.T.b}". ${c.home ? 'Places must be moved along.' : 'Two servers put the letters in two orders.'}`;
      if(M.own > 50) return `Everybody sees the same text, but your own letter shows only after **${ms(M.own)}**. Typing feels like glue.`;
      return `Your letters show at once, the others see them after **${ms(M.other)}**, and all texts are the same: "${M.T.a}".`;
    },
    goals:[
      {text:'Make Ann and Mia see **the same text**, with both words in it.', test:(c, M)=> M.T.same && !M.T.lost && c.how==='shift', win:'A place is only right for the text it was meant for. Move it along.'},
      {text:'Show your own letters **at once**.', test:(c, M)=> M.own===0 && M.T.same && !M.T.lost && !M.stuck, win:'Believe yourself first, and let the server correct you.'},
      {text:'Let **500 people** type into one text.', test:(c, M)=> c.rps >= 490 && !M.stuck && M.T.same && !M.T.lost, win:'Nobody can tell a tenth of a second. The server can.'},
      {text:'Let the server **die** and be back within three seconds.', test:(c, M)=> c.die && M.back < 3 && M.T.same && !M.stuck, win:'A copy, and only the letters after it.'},
    ],
  },
};
}
