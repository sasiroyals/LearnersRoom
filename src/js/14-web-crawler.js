/* 14-web-crawler.js: the live design "Web crawler". Ten billion pages, one second each, on machines of others that must not be hurt. The
   speed follows from the open lines, the politeness and the pages that turn out to be known. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kN, kPart, kPct, kPlay, kRow } from './13u-live-kit.js';
{
const WEB = 1e10, TAKES = 1, SITES = 2e6, SHOP = 300;   /* pages; seconds a page takes; sites with work at any moment; what a small site can answer in a second */
/* rps open lines on one machine; m machines; kind: a line for each site; seen: known addresses are skipped; dns: addresses of machines are
   remembered; trap: a calendar without end, met or fenced; same: copies are noticed; die: one machine dies; save: the list is on disk */
const base = {rps:1, m:1, kind:0, seen:0, dns:1, trap:0, fence:0, same:0, die:0, save:1};
const load = c=>{
  const lines = c.rps*c.m, takes = TAKES + (c.dns ? 0 : .5), raw = lines/takes, one = c.kind ? 1 : raw*.3, shut = one > SHOP ? 1 - SHOP/one : 0;
  const got = raw*(1 - .3*shut), known = c.seen ? 0 : .6, dup = c.same ? 0 : .15, lost = c.trap && !c.fence ? .5 : 0, fresh = got*(1 - known)*(1 - lost)*(1 - dup);
  return {lines, got, one, shut, known, dup, lost, fresh, days:WEB/fresh/86400, hurt:one > SHOP ? 1 : 0, bits:got*.1*8/1000};
};
const solve = c=>{ const L = load(c); return Object.assign({busy:Math.min(1, L.one/SHOP)}, L); };
function run(c, n, seed, keep = true){
  const L = load(c), few = c.rps*c.m < 5, rate = few ? 1 : 16;
  return kPlay({n:Math.min(n, few ? 90 : 700), rate, seed, keep, look:few ? 200 : 130, even:1,
    *make(r, s){
      const i = r.i, last = c.trap ? 'b' : 'c', to = c.kind || few ? ['a', 'b', last][i % 3] : i % 5 < 3 ? 'a' : i % 5===3 ? 'b' : last, no = !c.kind && L.hurt && to==='a' && s.R() < L.shut;
      yield ['go', 'list', 'f', 150]; if(!c.dns){ yield ['go', 'f', 'dns', 110, 'ask']; yield 150; yield ['back', 'f', 'dns', 110, 'ask']; }
      const trap = c.trap && s.R() < (c.fence ? .03 : .5), at = trap ? 'trap' : to; yield ['go', 'f', at, 160]; yield few ? 500 : 260; yield ['back', 'f', at, 160, no ? 'fail' : 'res']; if(no) return;
      const dup = c.same && s.R() < .15; if(!trap && !dup) s.side(function*(){ yield ['go', 'f', 'pages', 170, 'cdc']; });
      for(let k = 0; k < 2; k++) s.side(function*(){ yield 70*k; if(c.seen){ yield ['go', 'f', 'seen', 130, 'up']; if(s.R() < .6) return; yield ['go', 'seen', 'list', 130, 'up']; } else yield ['back', 'list', 'f', 150, 'up']; });
    }});
}
const time = d=> d > 700 ? kN(Math.round(d/365)) + ' years' : d >= 60 ? Math.round(d/30) + ' months' : d >= 2 ? Math.round(d) + ' days' : Math.round(d*24) + ' h', rate = v=> (v < 10 ? +v.toFixed(1) : kN(v)) + '/s';
function scene(c, tight){
  const N = [kPart('list', 'queue', c.kind ? tight ? 'To visit' : 'A line for each site' : 'To visit', ...kAt(0, 0), {n:c.kind ? 3 : 1, tag:''}), kPart('f', 'worker', c.m > 1 ? `Fetchers ×${c.m}` : 'Fetcher', ...kAt(3.7, 0), {n:Math.min(6, c.m), down:c.die ? 1 : 0, tag:c.die ? 'One died' : '', state:'ok'})], E = [['list', 'f']]; if(c.off) return {nodes:[N[0]], edges:[]}; const M = load(c);
  N.push(kPart('a', 'web', tight ? 'Shop' : 'A small shop', ...kAt(7.6, -2.1), M.hurt ? {tag:tight ? '' : 'Shuts you out', state:'over'} : {tag:''}), kPart('b', 'web', 'A paper', ...kAt(8.6, .1), {tag:''})); E.push(['f', 'a'], ['f', 'b']); if(!c.trap){ N.push(kPart('c', 'web', 'A blog', ...kAt(7.2, 2.2), {low:1, tag:''})); E.push(['f', 'c']); }
  N.push(kPart('pages', 'blob', 'Pages', ...kAt(3.9, 2.8), {low:1, tag:''})); E.push(['f', 'pages']);
  if(c.seen){ N.push(kPart('seen', 'cache', tight ? 'Seen' : 'Seen before?', ...kAt(.9, 2.6), {low:1, small:1, tag:''})); E.push(['f', 'seen'], ['seen', 'list']); }
  if(!c.dns){ N.push(kPart('dns', 'dns', tight ? 'DNS' : 'Where is it?', ...kAt(3.2, -2.6), {small:1, tag:''})); E.push(['f', 'dns']); }
  if(c.trap){ N.push(kPart('trap', 'web', 'A calendar', ...kAt(7.2, 2.2), c.fence ? {low:1, tag:tight ? '' : 'At most 1,000', state:'ok'} : {low:1, tag:tight ? '' : 'Never ends', state:'over'})); E.push(['f', 'trap']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> load(Object.assign({}, c, o));
const PANELS = {
  one:(c, M)=> ['One page after the other', kRow('Pages in the web', '10 billion') + kRow('One takes', '1 second') + kRow('Open lines', kN(M.lines)) + kRow('Fetched', rate(M.got)) + kRow('Finished in', time(M.days), M.days > 365 ? 'bad' : 'good')],
  hurt:(c, M)=> ['What one small shop feels', kRow('You ask it', rate(M.one), M.hurt ? 'bad' : 'good') + kRow('It can answer', rate(SHOP)) + kRow('Its own buyers', M.hurt ? 'get nothing' : 'notice nothing', M.hurt ? 'bad' : 'good') + kRow('So it', M.hurt ? 'shuts you out' : 'lets you in', M.hurt ? 'bad' : 'good') + kRow('Sites at a time', c.kind ? kN(M.lines) : 'a few', c.kind ? 'good' : 'bad')],
  seen:(c, M)=> ['Have I been here?', kRow('Links on a page', '≈ 40') + kRow('Lead to known pages', '6 in 10', c.seen ? 'good' : 'bad') + kBars([['Write all down', 1000, '1,000 GB', 'bad'], ['Ten bits each', 12.5, '12.5 GB', 'good', !!c.seen]]) + kRow('Wrong “seen it”', '1 in 100', 'warm') + kRow('Finished in', time(M.days))],
  dns:(c, M)=> ['Where does this site live?', kBars([['Ask each time', 1.5, '1.5 s a page', 'bad', !c.dns], ['Remember it', 1, '1 s a page', 'good', !!c.dns]]) + kRow('One question', '500 ms on a bad day') + kRow('Remembered for', 'a day') + kRow('Fetched', rate(M.got))],
  trap:(c, M)=> ['A calendar without end', kRow('Next month', 'has a link, always') + kRow('Year 2026 …', '… year 9999', 'bad') + kRow('Lines caught in it', c.fence ? 'a few' : 'half', c.fence ? 'good' : 'bad') + kRow('Fence', c.fence ? '1,000 pages a site' : 'none', c.fence ? 'good' : 'bad') + kRow('Useful pages', rate(M.fresh))],
  same:(c, M)=> ['The same page, other names', kRow('/shoes', 'fingerprint a41f…') + kRow('/shoes?from=mail', 'a41f…', 'warm') + kRow('/SHOES/', 'a41f…', 'warm') + kRow('Copies in the web', '≈ 15 in 100') + kRow('Kept', c.same ? 'once' : 'every time', c.same ? 'good' : 'bad')],
  die:(c, M)=> ['A fetcher dies', kRow('Who visits it', 'its number says so') + kRow('Its sites go to', `${c.m - 1} others`, 'good') + kRow('The list', 'is on disk', 'good') + kRow('Pages again', kN(c.rps)) + kRow('Lost', 'nothing', 'good')],
  again:(c, M)=> ['When to come back?', kBars([['A newspaper', 24, 'every hour'], ['A shop', 1, 'every day'], ['An old blog', 1/30, 'every month']]) + kRow('Changed last time', 'come sooner') + kRow('Same as before', 'wait longer') + kRow('Not changed', 'costs very little', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Open lines', kN(M.lines)) + kRow('Fetched', rate(M.got)) + kRow('New and useful', rate(M.fresh), 'good') + kRow('The web is done in', time(M.days), 'good') + kRow('One site feels', rate(M.one), 'good') + kRow('May break', 'any fetcher', 'good')],
};
SD_LIVE['web-crawler'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, legend:[['up', 'links found'], ['cdc', 'a page to keep'], ['fail', 'go away']], warm:()=> 1200,
  cards:(c, M)=> [{k:'days', t:'The web is done in', v:M.days, fmt:time, tone:M.days > 365 ? 'bad' : M.days < 45 ? 'good' : ''}, {k:'got', t:'Fetched', v:M.got, fmt:rate, tone:''}, {k:'fresh', t:'New and useful', v:M.fresh, fmt:rate, tone:M.fresh/M.got < .5 ? 'bad' : 'good'}, {k:'one', t:'One site feels', v:M.one, fmt:rate, tone:M.hurt ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['m', 'Fetchers'], ['rps', 'Open lines on each', v=> kN(v)], ['kind', 'Each site', v=> v ? 'has its own line, 1 a second' : 'is asked as fast as you can'], ['seen', 'Known addresses', v=> v ? 'are skipped' : 'are fetched again'], ['dns', 'Where a site lives', v=> v ? 'is remembered' : 'is asked each time'], ['trap', 'A calendar without end', v=> v ? 'is met' : 'is not met'], ['fence', 'Pages for one site', v=> v ? 'at most 1,000' : 'no limit'], ['same', 'Copies of a page', v=> v ? 'are noticed' : 'are kept'], ['die', 'Fetchers that died', v=> v || 'none']], [['Fetched', M=> M.got, rate], ['New and useful', M=> M.fresh, rate], ['The web is done in', M=> M.days, time, true], ['One site feels', M=> M.one, rate, true]]),
  operate:{
    start:{rps:1000, m:4, dns:0, trap:1}, rps:[1, 5000], rate:'Open lines on each', per:[1, 'lines'], panels:[['hurt', 'One site'], ['seen', 'Seen before'], ['trap', 'The trap'], ['one', 'The whole web']],
    counts:[{k:'m', t:'Fetchers', kind:'worker', min:1, max:40, all:1}],
    segs:[{k:'kind', t:'Each site', o:[[0, 'As fast as you can'], [1, 'Once a second']]}, {k:'seen', t:'Known addresses', o:[[0, 'Fetched again'], [1, 'Skipped']]}, {k:'dns', t:'Where a site lives', o:[[0, 'Asked each time'], [1, 'Remembered']]}, {k:'fence', t:'Pages for one site', o:[[0, 'No limit'], [1, 'At most 1,000']]}, {k:'same', t:'Copies of a page', o:[[0, 'Kept'], [1, 'Noticed']]}],
    why(c, M){
      if(M.hurt) return `You ask one small shop **${rate(M.one)}**, and it can answer ${rate(SHOP)}. Its own buyers get nothing. It will shut you out, and it is right.`;
      if(M.lost) return `Half of your lines are inside a calendar that has a next month forever. Of ${rate(M.got)} only **${rate(M.fresh)}** are of any use.`;
      if(M.known) return `6 in 10 links lead to pages you already have. You fetch ${rate(M.got)} and only **${rate(M.fresh)}** are new.`;
      return `${kN(M.lines)} open lines fetch ${rate(M.got)}, and **${rate(M.fresh)}** of them are new. The whole web takes **${time(M.days)}**.`;
    },
    goals:[
      {text:'Let no site feel more than **one question a second**.', test:(c, M)=> M.one <= 1 && M.lines >= 1000, win:'You are a guest. A guest knocks once.'},
      {text:'Make **8 in 10** fetched pages new and useful.', test:(c, M)=> M.fresh/M.got > .8 && M.lines >= 1000, win:'Skip what you know, notice copies, and put a fence round each site.'},
      {text:'Be through the web in **a month**.', test:(c, M)=> M.days <= 31 && !M.hurt, win:'Politeness did not slow you down. There are millions of others to ask meanwhile.'},
    ],
  },
};
}
