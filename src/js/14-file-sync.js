/* 14-file-sync.js: the live design "File sync". One file, cut into pieces, over a home line that breaks; then ten million devices that
   want to know if anything is new. Times come from sizes and speeds, piece by piece. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRow } from './13u-live-kit.js';
{
const GB = 1000, UP = 2.5, DOWN = 10, OUR = 5000, PAGE = 5000, ACTIVE = 100;   /* MB, MB a second at home, our line (40 Gbit/s), questions one server answers */
/* cut: pieces of so many MB (0: the whole file); brk: the line breaks at 90 of 100; edit: one sentence was changed; know: pieces that are
   there already are not sent; way: ours (through our servers) or store (straight into storage); ask: poll, open; rps devices online;
   srv: servers that answer them; both: two people changed it */
const base = {rps:1000, cut:0, brk:0, edit:0, know:0, way:'ours', ask:'poll', srv:12, both:0};
const model = kKeep(c=>{
  const piece = c.cut || GB, n = Math.ceil(GB/piece), sent = c.edit ? (c.know ? piece : GB) : GB, again = c.brk ? c.cut ? piece/2 : GB*.9 : 0, talk = c.cut ? sent/piece*.02 : 0;
  const up = (sent + again)/UP + talk, saves = c.rps/10000*12, bytes = saves*4*(c.know ? .5 : 1), line = c.way==='ours' ? bytes*2/OUR : 0;
  const asks = c.ask==='poll' ? c.rps/10 : c.rps/180 + saves*2, use = asks/(c.srv*PAGE), wait = c.ask==='poll' ? 5 : .2;
  return {n, sent, again, up, saves, bytes, line, asks, use, wait, seen:up + wait + (c.edit && c.know ? piece : sent)/DOWN, busy:Math.max(line, use)};
});
const solve = c=>{ const M = model(c); return M.busy >= 1 ? Object.assign({stuck:true, out:1}, M) : Object.assign({}, M); };
function run(c, n, seed, keep = true){
  const M = model(c), few = c.edit && c.know, many = c.rps > 5000;
  return kPlay({n:c.edit && c.know ? 60 : 260, rate:few ? 1.1 : c.cut ? 9 : 7, seed, keep, look:140, even:1,
    setup(s){ if(many){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'all', 'api', 130, 'ask']; yield 4; yield ['back', 'all', 'api', 130, 'ask']; }); s.at(s.t + (c.ask==='poll' ? 40 : 420), go); }; go(); } if(c.both){ const go = ()=>{ if(!s.on()) return; s.side(function*(){ yield ['go', 'b', 'api', 150, 'up']; yield 40; yield ['back', 'b', 'api', 150, 'fail']; }); s.at(s.t + 900, go); }; go(); } },
    *make(r, s){
      const cls = c.edit ? 'up' : 'req', bad = c.brk && r.i % 14===9;
      if(c.way==='store'){ if(r.i % 4===0) s.side(function*(){ yield ['go', 'a', 'api', 120, 'ask']; yield ['back', 'a', 'api', 120, 'ask']; }); yield ['go', 'a', 'blob', 260, bad ? 'fail' : cls]; if(bad) yield ['go', 'a', 'blob', 260, cls]; }
      else { yield ['go', 'a', 'api', 260, bad ? 'fail' : cls]; if(bad) yield ['go', 'a', 'api', 260, cls]; yield 5; yield ['go', 'api', 'blob', 120, cls]; }
      yield 60; if(c.way==='store') yield ['go', 'blob', 'b', 260, 'cdc']; else { yield ['back', 'api', 'blob', 120, 'cdc']; yield ['back', 'b', 'api', 260, 'cdc']; }
    }});
}
const dur = v=> v < 1 ? 'under 1 s' : v < 90 ? (v < 10 ? v.toFixed(1) : Math.round(v)) + ' s' : v < 5400 ? (v/60).toFixed(v < 600 ? 1 : 0) + ' min' : (v/3600).toFixed(1) + ' h', size = v=> v >= 1e6 ? (v/1e6).toFixed(1) + ' TB' : v >= 1000 ? (v/1000).toFixed(1) + ' GB' : (v < 10 ? +v.toFixed(1) : Math.round(v)) + ' MB', big = v=> v >= 1e6 ? (v/1e6).toFixed(v % 1e6 ? 1 : 0) + ' million' : kN(v);
function scene(c, tight){
  const N = [kPart('a', 'client', c.both ? 'Your laptop' : 'Laptop', ...kAt(0, -1.2), {tag:c.brk ? 'Line breaks' : '', state:c.brk ? 'warm' : 'ok'})], E = []; if(c.off) return {nodes:N, edges:E}; const M = model(c), many = c.rps > 5000, st = c.way==='store';
  N.push(kPart('b', 'client', c.both ? tight ? 'Mia’s' : 'Mia’s laptop' : 'Office PC', ...kAt(0, 1.7), {low:1, tag:c.both ? 'Changed it too' : '', state:c.both ? 'warm' : 'ok'}));
  N.push(kPart('api', 'app', st ? tight ? 'List' : 'List of pieces' : 'Our servers', ...kAt(3.9, st ? -1.2 : 0), Object.assign({n:4}, many ? kLoad(M.busy) : {tag:''})), kPart('blob', 'blob', 'Storage', ...(st ? kAt(4.2, 1.7) : kAt(7.4, many ? -1 : 0)), {low:st ? 1 : 0, tag:''}));
  E.push(['a', 'api']); if(st){ E.push(['a', 'blob'], ['blob', 'b'], ['b', 'api']); } else E.push(['b', 'api'], ['api', 'blob']);
  if(many){ N.push(kPart('all', 'client', tight ? 'Devices' : 'All devices', ...kAt(st ? 7.4 : 7, st ? -1.2 : 2.7), {low:st ? 0 : 1, tag:tight ? '' : big(c.rps), state:M.use >= 1 ? 'over' : 'ok'})); E.push(['all', 'api']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> model(Object.assign({}, c, o));
const PANELS = {
  one:(c, M)=> ['One file, all at once', kRow('The film', size(GB)) + kRow('Your line up', UP + ' MB/s') + kRow('Upload', dur(M.up)) + kRow('The office gets it', 'after ' + dur(M.seen))],
  brk:(c, M)=> ['The line breaks at 90%', kBars([['The whole file', like(c, {cut:0, brk:1, edit:0}).again, size(like(c, {cut:0, brk:1, edit:0}).again), 'bad', !c.cut], ['Pieces of 4 MB', like(c, {cut:4, brk:1, edit:0}).again, size(2), 'good', !!c.cut]]) + kRow('The bar', 'sent once more') + kRow('Pieces', kN(M.n)) + kRow('Upload', dur(M.up), M.up > 600 ? 'bad' : 'good')],
  edit:(c, M)=> ['You change one sentence', kBars([['The whole file', GB, size(GB), 'bad', !c.know], ['The new piece', c.cut || 4, size(c.cut || 4), 'good', !!c.know]]) + kRow('Pieces the same', kN(M.n - 1) + ' of ' + kN(M.n)) + kRow('Upload', dur(M.up), M.up > 60 ? 'bad' : 'good') + kRow('We know by', 'fingerprints')],
  way:(c, M)=> ['Who carries the bytes?', kRow('Devices online', big(c.rps)) + kRow('Files saved', kN(M.saves) + '/s') + kRow('New bytes', size(M.bytes) + '/s') + kRow('Through our line', c.way==='ours' ? kPct(M.line) + ' full' : 'none of it', M.line >= 1 ? 'bad' : 'good') + kRow('We hand out', c.way==='ours' ? 'every byte, twice' : 'a pass for 10 min')],
  ask:(c, M)=> ['Is anything new?', kBars([['Every 10 s', c.rps/10, kN(c.rps/10) + '/s', 'bad', c.ask==='poll'], ['Line held', like(c, {ask:'open'}).asks, kN(like(c, {ask:'open'}).asks) + '/s', 'good', c.ask==='open']]) + kRow('Servers', c.srv) + kRow('They can answer', kN(c.srv*PAGE) + '/s') + kRow('Busy', kPct(M.use), M.use >= 1 ? 'bad' : 'good') + kRow('News after', M.wait < 1 ? 'a moment' : '5 s, half of them')],
  both:(c, M)=> ['Two people, one file', kRow('You both had', 'version 7') + kRow('Mia saves', 'version 8') + kRow('You save', '“made from 7”', 'warm') + kRow('The list says', 'there is an 8', 'bad') + kRow('So we keep', 'both files', 'good') + kRow('Lost', 'nothing', 'good')],
  size:(c, M)=> ['How large is a piece?', kBars([[.5, '0.5 MB'], [4, '4 MB'], [64, '64 MB']].map(([v, t])=>{ const x = like(c, {cut:v, edit:0, know:0}); return [t, GB/v, `${kN(x.n)} in the list`, v < 1 ? 'bad' : '', v===c.cut]; })) + kRow('Sent for a comma', size(c.cut)) + kRow('Small pieces', 'a longer list') + kRow('Lost on a break', 'half a piece')],
  sum:(c, M)=> ['The whole design', kRow('Devices online', big(c.rps)) + kRow('One sentence', dur(M.up) + ' to send', 'good') + kRow('Others see it', 'after ' + dur(M.seen), 'good') + kRow('Line breaks', 'one piece again', 'good') + kRow('Our servers', kPct(M.use) + ' busy') + kRow('Bytes we carry', 'none', 'good')],
};
SD_LIVE['file-sync'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, legend:[['up', 'changed'], ['cdc', 'to the other one'], ['ask', 'the list'], ['fail', 'broken off']], warm:()=> 2500,
  cards:(c, M)=> [{k:'up', t:'Upload takes', v:M.up, fmt:dur, tone:M.up > 600 ? 'bad' : M.up < 60 ? 'good' : ''}, {k:'sent', t:'Bytes sent', v:M.sent + M.again, fmt:size, tone:M.again > 100 ? 'bad' : ''}, {k:'asks', t:'Anything new?', v:M.asks, fmt:v=> kN(v) + '/s', tone:''}, {k:'busy', t:'Busiest part', v:M.busy, fmt:v=> `${M.line > M.use ? 'Our line' : 'Servers'} ${kPct(v)}`, tone:M.busy >= 1 ? 'bad' : M.busy > .8 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['cut', 'The file is sent', v=> v ? `in pieces of ${v} MB` : 'in one go'], ['brk', 'The line', v=> v ? 'breaks at 90%' : 'holds'], ['edit', 'You', v=> v ? 'changed one sentence' : 'added the file'], ['know', 'Pieces that are there', v=> v ? 'are not sent' : 'are sent again'], ['way', 'Bytes go', v=> v==='ours' ? 'through our servers' : 'straight to storage'], ['rps', 'Devices online', big], ['ask', 'Anything new?', v=> v==='poll' ? 'asked every 10 s' : 'we hold the line'], ['srv', 'Servers'], ['both', 'Mia', v=> v ? 'changed it as well' : 'did not touch it']], [['Upload takes', M=> M.up, dur, true], ['Bytes sent', M=> M.sent + M.again, size, true], ['Our line', M=> M.line, kPct, true], ['Questions', M=> M.asks, v=> kN(v) + '/s', true], ['Others see it after', M=> M.seen, dur, true]]),
  operate:{
    start:{rps:2e6, edit:1, brk:1, srv:12}, rps:[1000, 20000000], rate:'Devices online', per:[1, 'devices'], panels:[['edit', 'One sentence'], ['way', 'The bytes'], ['ask', 'Anything new?'], ['size', 'Pieces']],
    counts:[{k:'srv', t:'Servers', kind:'app', min:1, max:200, all:1}],
    segs:[{k:'cut', t:'The file is sent', o:[[0, 'In one go'], [.5, '0.5 MB pieces'], [4, '4 MB'], [64, '64 MB']]}, {k:'know', t:'Pieces that are there', when:S=> !!S.cut, o:[[0, 'Sent again'], [1, 'Not sent']]}, {k:'way', t:'Bytes go', o:[['ours', 'Through our servers'], ['store', 'Straight to storage']]}, {k:'ask', t:'Anything new?', o:[['poll', 'Every 10 s'], ['open', 'Line held']]}],
    why(c, M){
      if(M.line >= 1) return `${kN(M.saves)} files are saved each second. In and out, that is **${size(M.bytes*2)} a second** through your servers, which carry ${size(OUR)}. They do nothing with those bytes but pass them on.`;
      if(M.use >= 1) return `**${kN(M.asks)} times a second** a device asks if anything is new, and nearly always the answer is no. ${c.srv} servers answer ${kN(c.srv*PAGE)}.`;
      if(M.up > 60) return `You changed one sentence, and **${size(M.sent + M.again)}** go over your line, because ${c.cut ? 'nobody checks which pieces are there already' : 'the file is sent as one thing'}.`;
      return `One changed sentence costs **${size(M.sent + M.again)}** and ${dur(M.up)}. ${c.ask==='open' ? 'The others hear of it in a moment.' : 'The others find out when they ask next.'}`;
    },
    goals:[
      {text:'Send one changed sentence in **under ten seconds**, over a line that breaks.', test:(c, M)=> c.edit && c.brk && M.up < 10, win:'Small pieces, and only the one that changed.'},
      {text:'Serve **ten million devices**.', test:(c, M)=> c.rps >= 9.8e6 && !M.stuck, win:'The bytes go around you, and nobody asks for nothing.'},
      {text:'Do it with **no more than twenty servers**.', test:(c, M)=> c.rps >= 9.8e6 && !M.stuck && c.srv <= 20 && M.up < 10, win:'Your servers only keep the list. That is a small job.'},
    ],
  },
};
}
