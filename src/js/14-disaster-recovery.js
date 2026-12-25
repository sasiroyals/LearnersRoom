/* 14-disaster-recovery.js: the live chapter "Disaster recovery". A shop loses its data centre, or its data. Which orders are gone
   and how long it is closed follows from when the last copy was made and how long it takes to put it back. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kN, kPart, kPct, kPlay, kRow, kStats, kWater } from './13u-live-kit.js';
{
const MIN = 60, HOUR = 3600, DAY = 86400, NOTICE = 10*MIN, DECIDE = 20*MIN, BUILD = 2*HOUR, SIZE = 2000, READ = .2, SWITCH = 5*MIN, LAG = 5, RTT = 40, WORK = 20;
/* every: seconds between two backups (0: none); far: the backups are kept in another city; warm: a second place is 'none', 'data'
   (its database follows, no servers) or 'all' (servers run, too); log: every change is kept as well; tried: putting it back is practised;
   hit: what happened: '' nothing, 'city' the data centre is gone, 'wipe' somebody deleted the orders; back: it is over */
const base = {rps:40, every:0, far:0, warm:'none', log:0, tried:0, hit:'', back:0};
/* what a disaster costs with these settings: seconds of orders that are gone, and the steps until the shop is open again */
function fate(c, hit){
  const T = [['Notice it', NOTICE]], old = c.every ? c.every/2 : Infinity, load = SIZE/READ, end = (lost, rest)=> ({lost, steps:T.concat(rest)});
  if(hit==='city'){
    if(c.warm==='all') return end(LAG, [['Switch over', SWITCH]]);
    if(c.warm==='data') return end(LAG, [['Decide', DECIDE], ['Start servers', BUILD/4], ['Switch over', SWITCH]]);
    if(!c.every || !c.far) return {lost:Infinity, steps:null};
    return end(c.log ? 5*MIN : old, [['Decide', c.tried ? DECIDE : 3*DECIDE], ['Start servers', c.tried ? BUILD/2 : BUILD*2], ['Read it back', load], ['Switch over', SWITCH]]);
  }
  /* deleted: a second place has deleted it, too */
  if(!c.every) return {lost:Infinity, steps:null}; return end(c.log ? 1*MIN : old, [['Decide', c.tried ? DECIDE : 3*DECIDE], ['Read it back', load]]);
}
function run(c, n, seed, keep = true){
  let A, B; const up = !c.hit || c.back, two = c.back && c.hit==='city';
  return kPlay({n, rate:c.rps, seed, keep, look:10, setup(s){ A = s.st('shop', 40); B = s.st('shop2', 40); const e = keep ? n*1000/c.rps : 0; if(c.every && up && !two) for(let t = 200; t < e; t += c.log ? 120 : 1600) s.at(t, ()=> s.side(function*(){ yield ['go', 'shop', 'store', 30, 'cdc', 90]; })); if(c.warm!=='none' && up && !two) for(let t = 90; t < e; t += 90) s.at(t, ()=> s.side(function*(){ yield ['go', 'shop', 'shop2', 30, 'up', 90]; })); },
    *make(r, s){ const to = two ? 'shop2' : 'shop'; yield ['go', 'u', to, RTT/2, up ? 'req' : 'fail']; if(!up){ r.bad = 1; yield ['back', 'u', to, RTT/2, 'fail']; return; } yield ['in', two ? B : A, s.exp(WORK), 'u']; yield ['back', 'u', to, RTT/2]; }});
}
const price = c=> 1 + (c.every ? .05 + .1*Math.min(1, HOUR/c.every)*.5 : 0) + (c.log ? .05 : 0) + (c.warm==='data' ? .35 : c.warm==='all' ? .9 : 0);
const solve = kKeep(c=>{ const hit = c.hit || 'city', F = fate(c, hit), down = F.steps ? F.steps.reduce((s, x)=> s + x[1], 0) : Infinity; return Object.assign(kStats(run(c, 3000, 7, false), c.rps), {lost:F.lost, down, steps:F.steps, price:price(c), orders:F.lost*c.rps*.05}); });
const span = v=> !isFinite(v) ? 'for ever' : v >= 1.5*DAY ? (v/DAY).toFixed(1) + ' days' : v >= HOUR ? +(v/HOUR).toFixed(1) + (v===HOUR ? ' hour' : ' hours') : v >= MIN ? Math.round(v/MIN) + ' min' : Math.round(v) + ' s', gone = v=> isFinite(v) ? 'last ' + span(v) : 'all';
function scene(c, tight){
  const N = [kPart('u', 'client', 'Buyers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const city = c.hit==='city', wiped = c.hit==='wipe' && !c.back;
  N.push(kPart('shop', 'sql', tight ? 'Shop' : 'Shop, city 1', ...kAt(4, -1.4), city ? {state:'dead', tag:'Gone'} : wiped ? {state:'over', tag:tight ? 'Empty' : 'Orders deleted'} : {})); E.push(['u', 'shop']);
  if(c.warm!=='none'){ N.push(kPart('shop2', 'sql', tight ? 'Shop 2' : 'Shop, city 2', ...kAt(4, 2.6), wiped ? {low:1, state:'over', tag:tight ? 'Empty' : 'Deleted, too'} : {low:1, tag:tight ? '' : c.back && city ? 'Open' : c.warm==='all' ? 'Ready' : 'Data only'})); E.push(city ? null : ['shop', 'shop2', 'dash'], ['u', 'shop2']); }
  else if(city && c.back){ N.push(kPart('shop2', 'sql', tight ? 'Shop 2' : 'Shop, city 2', ...kAt(4, 2.6), {low:1, tag:tight ? '' : 'Built again'})); E.push(['u', 'shop2']); }
  if(c.every){ const lost = city && !c.far; N.push(kPart('store', 'blob', tight ? 'Backup' : c.far ? 'Backups, city 2' : 'Backups, city 1', ...kAt(7.2, -.4), lost ? {state:'dead', tag:'Gone, too'} : {tag:tight ? '' : c.log ? 'And every change' : c.every >= DAY ? 'Every night' : 'Every hour'})); if(!lost) E.push(['shop', 'store', 'dash']); }
  return {nodes:N, edges:E.filter(Boolean)};
}
const PANELS = {
  cost:(c, M)=> ['If it happened now', kRow('City 1 burns', '') + kRow('Orders gone', gone(fate(c, 'city').lost), isFinite(fate(c, 'city').lost) ? '' : 'bad') + kRow('Closed for', ever(D(c, 'city')), isFinite(D(c, 'city')) ? '' : 'bad') + kRow('Somebody deletes', '') + kRow('Orders gone', gone(fate(c, 'wipe').lost), isFinite(fate(c, 'wipe').lost) ? '' : 'bad') + kRow('Closed for', ever(D(c, 'wipe')), isFinite(D(c, 'wipe')) ? '' : 'bad')],
  time:(c, M)=> M.steps ? ['Until the shop is open again', kWaterS(M.steps) + kRow('Closed for', span(M.down), M.down > 2*HOUR ? 'bad' : 'good') + kRow('Orders gone', gone(M.lost), M.lost > HOUR ? 'bad' : 'good')] : ['Until the shop is open again', kRow('Copies left', 'none', 'bad') + kRow('Orders', 'gone', 'bad') + kRow('Customers', 'gone', 'bad') + kRow('Closed for', 'ever', 'bad')],
  every:(c)=> ['How old is the last copy?', kBars([[DAY, 0, 'Every night'], [HOUR, 0, 'Every hour'], [HOUR, 1, 'And every change']].map(([e, l, t])=>{ const v = fate(Object.assign({}, c, {every:e, log:l, warm:'none', far:1}), 'wipe').lost; return [t, Math.sqrt(v), span(v), v > 6*HOUR ? 'bad' : 'good', c.every===e && c.log===l]; })) + kRow('Orders gone', 'from half that time')],
  ways:(c)=> ['What does it cost?', [['Backups', {warm:'none'}], ['Data waits', {warm:'data'}], ['All of it waits', {warm:'all'}]].map(([t, o])=>{ const X = Object.assign({}, c, o); return kRow(`${t}: closed`, span(D(X, 'city')), c.warm===o.warm ? 'good' : ''); }).join('') + [['Backups', {warm:'none'}], ['Data waits', {warm:'data'}], ['All of it waits', {warm:'all'}]].map(([t, o])=> kRow(`${t}: bill`, '×' + price(Object.assign({}, c, o)).toFixed(1))).join('')],
  tried:(c, M)=> ['Have you ever tried it?', kRow('Backups that do not work', c.tried ? 'you would know' : 'nobody knows', c.tried ? 'good' : 'bad') + kRow('Who knows how?', c.tried ? 'it is written down' : 'one person, on holiday', c.tried ? 'good' : 'bad') + kRow('Closed for', span(M.down), c.tried ? 'good' : 'bad')],
  sum:(c, M)=> ['The whole design', kRow('Orders gone', gone(fate(c, 'city').lost)) + kRow('Closed for', ever(D(c, 'city'))) + kRow('After a deletion', gone(fate(c, 'wipe').lost)) + kRow('Bill', '×' + M.price.toFixed(1)) + kRow('Practised', c.tried ? 'twice a year' : 'never', c.tried ? 'good' : 'bad')],
};
const ever = v=> isFinite(v) ? span(v) : 'ever', D = (c, h)=>{ const s = fate(c, h).steps; return s ? s.reduce((a, x)=> a + x[1], 0) : Infinity; };
/* the steps after a disaster, one after the other, in minutes and hours */
function kWaterS(S){ let at = 0; const all = S.reduce((s, x)=> s + x[1], 0); return `<div class="st-water">${S.map(([t, v])=>{ const a = at; at += v; return `<div><span>${t}</span><i><u style="margin-left:${(100*a/all).toFixed(1)}%;width:${Math.max(1.5, 100*v/all).toFixed(1)}%"></u></i><b>${span(v)}</b></div>`; }).join('')}</div>`; }
SD_LIVE['disaster-recovery'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['cdc', 'a backup'], ['up', 'a copy of each order'], ['fail', 'nobody answers']], slow:8,
  cards:(c, M)=> [{k:'lost', t:'Orders gone', v:M.lost, fmt:gone, tone:M.lost > HOUR ? 'bad' : M.lost > 10*MIN ? 'warm' : 'good'}, {k:'down', t:'Closed for', v:M.down, fmt:v=> isFinite(v) ? span(v) : 'ever', tone:M.down > 8*HOUR ? 'bad' : M.down > HOUR ? 'warm' : 'good'}, {k:'price', t:'Bill', v:M.price, fmt:v=> '×' + v.toFixed(1), tone:M.price > 1.5 ? 'warm' : ''}, {k:'bad', t:'Right now', v:M.bad > .5 ? 1 : 0, fmt:v=> v > .5 ? 'closed' : 'open', tone:M.bad > .5 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['every', 'Backups', v=> v ? v >= DAY ? 'every night' : 'every hour' : 'none'], [c=> c.every ? c.far : null, 'They are kept', v=> v ? 'in another city' : 'in the same city'], ['log', 'Every change', v=> v ? 'is kept, too' : 'is not kept'], ['warm', 'A second place', v=> ({none:'none', data:'has the data', all:'is ready to go'})[v]], ['tried', 'Putting it back', v=> v ? 'is practised' : 'was never tried'], ['hit', 'City 1', v=> ({'':'is fine', city:'is gone', wipe:'has lost its orders'})[v]], ['back', 'The shop', v=> v ? 'is open again' : 'is closed']], [['Orders gone', M=> M.lost, gone, true], ['Closed for', M=> M.down, v=> isFinite(v) ? span(v) : 'ever', true], ['Bill', M=> M.price, v=> '×' + v.toFixed(1), true]]),
  operate:{
    start:{every:DAY, hit:'city'}, rps:[10, 100], rate:'Requests', panels:[['time', 'Until it is open'], ['every', 'How often'], ['ways', 'What it costs']],
    segs:[{k:'every', t:'Backups', o:[[0, 'None'], [DAY, 'Every night'], [HOUR, 'Every hour']]}, {k:'far', t:'They are kept', when:S=> S.every, o:[[0, 'In city 1'], [1, 'In city 2']]}, {k:'log', t:'Every change', when:S=> S.every, o:[[0, 'Not kept'], [1, 'Kept, too']]}, {k:'warm', t:'A second place', o:[['none', 'None'], ['data', 'Has the data'], ['all', 'Is ready']]}, {k:'tried', t:'Putting it back', o:[[0, 'Never tried'], [1, 'Practised']]}, {k:'hit', t:'What happens', o:[['city', 'City 1 is gone'], ['wipe', 'Orders deleted']]}],
    why(c, M){
      if(!isFinite(M.lost)) return c.hit==='wipe' ? 'Somebody deleted the orders. The second place did what it is told and deleted them, too. **A copy that follows is not a backup.**' : c.every ? 'The backups were in the same building. They are gone, too.' : 'There is no copy anywhere. That is the end of the shop.';
      return `The orders of the last **${span(M.lost)}** are gone, and the shop is closed for **${span(M.down)}**. ${M.down > 4*HOUR ? `Most of that is reading ${SIZE/1000} TB back.` : c.warm==='all' && c.hit==='city' ? 'The second place only had to take over.' : ''}`;
    },
    goals:[
      {text:'Lose city 1, and **survive** it.', test:(c, M)=> c.hit==='city' && isFinite(M.down), win:'A copy in another city is the smallest thing that helps.'},
      {text:'Be open again **within 15 minutes**.', test:(c, M)=> c.hit==='city' && M.down <= 15*MIN, win:'That is what the double bill buys.'},
      {text:'Now somebody **deletes** the orders. Lose less than 5 minutes of them.', test:(c, M)=> c.hit==='wipe' && M.lost < 5*MIN, win:'Only what was kept can be read back.'}],
  },
};
}
