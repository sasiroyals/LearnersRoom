/* 14-autoscaling.js: the live chapter "Autoscaling". One day of a ticket shop is played through a control loop, ten
   seconds at a time: measure, decide, start servers, wait until they are ready. The board shows one moment of that day. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kBusyOut, kCards, kDiff, kDots, kFleet, kKeep, kLoad, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const DT = 10, DAY = 86400, ONE = 200, SALE = 12*3600, PRICE = .1;
/* n: servers while auto is off. auto: the loop decides; target: how busy it wants them; by: what it looks at; boot: minutes
   until a new server helps; sale: extra buyers a second at noon; sched: servers asked for from 11:45 to 12:45; at: minute */
const base = {rps:700, n:2, auto:0, target:.6, by:'cpu', boot:3, sale:0, sched:0, at:300};
/* quiet at 5:00, busiest at 20:00; a sale fills within a minute and fades over half an hour */
const shape = s=>{ const h = (s/3600 + 19) % 24, p = h < 15 ? h/15 : (24 - h)/9; return .12 + .88*Math.pow(.5 - .5*Math.cos(Math.PI*p), 1.3); };
const arriving = (c, s)=> c.rps*shape(s) + (c.sale && s >= SALE && s < SALE + 5400 ? c.sale*Math.min(1, (s - SALE)/60)*Math.exp(-Math.max(0, s - SALE - 900)/900) : 0);
const day = kKeep(c=>{
  const N = DAY/DT, rate = new Float64Array(N), up = new Int16Array(N), soon = new Int16Array(N); let run = c.auto ? Math.max(2, Math.ceil(arriving(c, 0)/ONE/c.target)) : c.n, boot = [], hist = [], lost = 0, sec = 0, sum = 0;
  for(let i = 0; i < N; i++){
    const s = i*DT, r = rate[i] = arriving(c, s); boot = boot.filter(t=>{ if(t > s) return true; run++; return false; });
    lost += Math.max(0, r - run*ONE)*DT; up[i] = run; soon[i] = boot.length; sec += (run + boot.length)*DT; sum += r;
    /* once a minute: the average of the last minute. A busy reading cannot say more than 100% */
    if(c.auto && s % 60===0 && s){
      const seen = sum/6; let need = Math.ceil((c.by==='cpu' ? Math.min(1, seen/(run*ONE))*run : seen/ONE)/c.target - 1e-9); if(c.sched && s >= SALE - 900 && s < SALE + 2700) need = Math.max(need, c.sched);
      need = Math.max(2, need); hist.push(need); if(hist.length > 10) hist.shift(); const have = run + boot.length;
      if(need > have) for(let k = have; k < need; k++) boot.push(s + c.boot*60);
      else if(!boot.length) run = Math.min(run, Math.max(...hist));   /* it lets servers go only when ten minutes in a row need fewer */
    }
    if(s % 60===0) sum = 0;
  }
  return {rate, up, soon, lost, hours:sec/3600};
});
const past = c=> Object.assign({}, c, {at:0}), now = c=>{ const D = day(past(c)), i = Math.min(DAY/DT - 1, c.at*60/DT); return {D, i, rate:D.rate[i], n:D.up[i], soon:D.soon[i]}; };
const fleet = (n, tight)=> kFleet({n, down:0}, {max:2, lb:true, user:'Ticket buyers', tightUser:'Buyers'});
function run(c, n, seed, keep = true){ const w = now(c), F = fleet(w.n); return kPlay({n, rate:w.rate, seed, keep, setup:F.setup, make:(r, s)=> F.via(r, s, function*(x, from){ yield ['in', x, s.exp(20), from]; })}); }
const solve = kKeep(c=>{
  const w = now(c), busy = w.rate/(w.n*ONE), o = {busy, n:w.n, soon:w.soon, rate:w.rate, lost:w.D.lost, hours:w.D.hours, cap:w.n*ONE};
  return busy >= 1 ? Object.assign(o, {stuck:true, out:o.cap, bad:0}) : Object.assign(kStats(run(c, 16000, 7, false), w.rate), o);
});
function scene(c, tight){
  if(c.off) return {nodes:[kPart('u', 'client', tight ? 'Buyers' : 'Ticket buyers', 0, 0)], edges:[]};
  const M = solve(c), F = fleet(M.n), [N, E, ids, x] = F.parts(tight, kLoad(M.busy));
  if(c.auto){ N.push(kPart('as', 'worker', 'Autoscaler', 2.6, 2.9, {low:1, tag:M.soon ? `starting ${M.soon}` : tight ? '' : 'watching', state:M.soon ? 'warm' : 'ok'})); ids.forEach(id=> E.push(['as', id])); }
  if(M.soon) N.push(kPart('new', 'app', `Starting ×${M.soon}`, x - .1, F.many ? 1.6 : 2.4, {n:Math.min(6, M.soon), state:'dead'}));
  return {nodes:N, edges:E};
}
const clock = m=> `${Math.floor(m/60)}:${String(m % 60).padStart(2, '0')}`;
/* buyers (line) and what the servers could answer (steps) from minute a to minute b, with the board's moment marked */
function plot(c, a, b, words){
  const D = day(past(c)), W = 210, H = 84, i0 = a*60/DT, i1 = Math.min(DAY/DT - 1, b*60/DT), step = Math.max(1, Math.round((i1 - i0)/140)), R = [], U = []; let top = 0; for(let i = i0; i <= i1; i += step){ R.push([i, D.rate[i]]); U.push([i, D.up[i]*ONE]); top = Math.max(top, D.rate[i], D.up[i]*ONE); }
  const x = i=> (4 + (i - i0)/(i1 - i0)*(W - 8)).toFixed(1), y = v=> (H - 4 - v/top/1.04*(H - 10)).toFixed(1), at = x(Math.max(i0, Math.min(i1, c.at*60/DT)));
  return `<svg viewBox="0 0 ${W} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W - 4}"/><path class="l2" d="M${U.map(([i, v], k)=> (k ? `H${x(i)}V` : x(i) + ' ') + y(v)).join('')}"/><path class="ln" d="M${R.map(([i, v])=> x(i) + ' ' + y(v)).join('L')}"/><path class="mk" d="M${at} 4V${H - 4}"/><text x="4" y="${H + 11}">${clock(a)}</text><text x="${W - 4}" y="${H + 11}" text-anchor="end">${clock(b)}</text></svg><p class="st-key"><i class="ln"></i>${words || 'buyers'} <i class="l2"></i>servers can answer</p>`;
}
const enough = c=>{ const D = day(past(c)); let i = SALE/DT; const a = D.up[i]; let first = 0, all = 0; for(let k = i; k < i + 540; k++){ if(!first && D.up[k] > a) first = (k - i)*DT; if(D.rate[k] > D.up[k]*ONE) all = (k - i + 1)*DT; } return {first, all}; };
const mins = s=> s ? (s/60).toFixed(1) + ' min' : 'at once';
const PANELS = {
  day:(c, M)=> ['One day', plot(c, 0, 1440) + kRow('Turned away today', kN(M.lost), M.lost > 1 ? 'bad' : 'good')],
  hour:(c, M)=> ['Around noon', plot(c, 705, 750) + kRow('Turned away today', kN(M.lost), M.lost > 1 ? 'bad' : 'good')],
  bill:(c, M)=>{ const rows = [['Two all day', {auto:0, n:2}], ['For the peak', {auto:0, n:6}], ['Autoscaling', {auto:1}]].map(([t, o])=>{ const D = day(past(Object.assign({}, c, o))); return [t, D.hours, '$' + (D.hours*PRICE).toFixed(0), D.lost > 1 ? 'bad' : 'good', c.auto ? !!o.auto : c.n===o.n]; }); return ['Price of one day', kBars(rows) + kRow('Turned away today', kN(M.lost), M.lost > 1 ? 'bad' : 'good')]; },
  loop:(c, M)=> ['How it decides, every minute', kRow('Buyers a second', kN(M.rate)) + kRow('One server answers', ONE + '/s') + kRow('It wants them', kPct(c.target) + ' busy') + `<p class="st-sum"><b>${kN(M.rate)}</b> ÷ (<b>${ONE}</b> × <b>${c.target}</b>) = <b>${(M.rate/ONE/c.target).toFixed(1)}</b></p>` + kRow('So it runs', M.n, 'good')],
  lag:(c, M)=>{ const e = enough(c); return ['Why help comes late', kRow('It looks', 'once a minute') + kRow('A server starts in', c.boot < 1 ? c.boot*60 + ' s' : c.boot + ' min', c.boot > 1 ? 'bad' : 'good') + kRow('First help after', mins(e.first), e.first > 120 ? 'bad' : '') + kRow('Enough after', mins(e.all), e.all > 60 ? 'bad' : 'good') + kRow('Turned away', kN(M.lost), M.lost > 1 ? 'bad' : 'good')]; },
  sum:(c, M)=> ['The whole design', plot(c, 0, 1440) + kRow('Turned away today', kN(M.lost), M.lost > 1 ? 'bad' : 'good') + kRow('Price of the day', '$' + (M.hours*PRICE).toFixed(0))],
};
SD_LIVE.autoscaling = {
  base, solve, run, scene, dots:kDots, panels:PANELS,
  cards:(c, M)=> kCards(M, [{k:'n', t:'Servers at ' + clock(c.at), v:M.n, fmt:v=> String(Math.round(v)), tone:''}, kBusyCard(M.busy)]),
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['at', 'The time', clock], [c=> kN(now(c).rate), 'Buyers a second'], ['auto', 'Servers are set', v=> v ? 'by the autoscaler' : 'by hand'], [c=> now(c).n, 'Servers now'], [c=> c.auto ? c.by : null, 'It looks at', v=> v==='cpu' ? 'how busy they are' : 'requests per server'], [c=> c.auto ? c.boot : null, 'A server starts in', v=> v < 1 ? v*60 + ' s' : v + ' min'], [c=> c.auto ? c.target : null, 'Kept at', kPct]], [['Turned away today', M=> M.lost, kN, true], kBusyOut, kP99]),
  operate:{
    start:{rps:700, n:2, at:1200}, rps:[100, 3000], rate:'Evening peak', counts:[{k:'n', t:'Servers all day', most:16, when:S=> !S.auto}],
    segs:[{k:'at', t:'Look at', o:[[300, '5:00'], [719, '11:59'], [723, '12:03'], [1200, '20:00']]}, {k:'sale', t:'Big sale at noon', o:[[0, 'No'], [1600, 'Yes']]}, {k:'auto', t:'Autoscaler', o:[[0, 'Off'], [1, 'On']]}, {k:'target', t:'Keep servers', when:S=> S.auto, o:[[.4, '40% busy'], [.6, '60%'], [.9, '90%']]}, {k:'by', t:'It looks at', when:S=> S.auto, o:[['cpu', 'How busy'], ['req', 'Requests']]}, {k:'boot', t:'A server starts in', when:S=> S.auto, o:[[.5, '30 s'], [3, '3 min'], [8, '8 min']]}, {k:'sched', t:'Ready before the sale', when:S=> S.auto, o:[[0, 'No'], [14, '14 servers']]}],
    panels:[['day', 'The day'], ['hour', 'Noon'], ['loop', 'Rule'], ['lag', 'Lag']],
    why(c, M){
      const lost = M.lost > 1 ? ` Over the day **${kN(M.lost)}** requests are turned away.` : ' Nobody is turned away today.';
      if(M.stuck) return `At ${clock(c.at)} **${kN(M.rate)}** buyers a second meet ${M.n} servers that can answer **${kN(M.cap)}**. ${c.auto ? M.soon ? `${M.soon} more are starting, but a starting server helps nobody yet.` : 'The autoscaler has not seen it yet.' : 'Nobody is there to add one.'}${lost}`;
      if(!c.auto) return `${c.n} servers run all day, whether they are needed or not. At ${clock(c.at)} they are **${kPct(M.busy)}** busy. The day costs **$${(M.hours*PRICE).toFixed(0)}**.${lost}`;
      return `At ${clock(c.at)} there are ${kN(M.rate)} buyers a second. To keep servers near ${kPct(c.target)} busy it runs **${M.n}**. The day costs **$${(M.hours*PRICE).toFixed(0)}**.${lost}`;
    },
    goals:[
      {text:'With the autoscaler **off**, turn **nobody** away on a normal day (evening peak 700 or more).', test:(c, M)=> !c.auto && c.rps >= 700 && !c.sale && M.lost < 1, win:'It works, and you pay for the evening all night long.'},
      {text:'Do the same for **under $9** a day.', test:(c, M)=> c.rps >= 700 && !c.sale && M.lost < 1 && M.hours*PRICE < 9, win:'The servers now follow the buyers.'},
      {text:'Open the **sale** and let the autoscaler face it alone: under **70,000** turned away.', test:(c, M)=> c.sale > 0 && c.auto===1 && !c.sched && M.lost < 70000, win:'A true measure and fast starts shorten the lag. They do not remove it.'},
      {text:'Get through the sale and turn **nobody** away.', test:(c, M)=> c.sale > 0 && c.auto===1 && M.lost < 1, win:'You knew when it would start. The autoscaler did not, until you told it.'}],
  },
};
}
