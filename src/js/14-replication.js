/* 14-replication.js: the live chapter "Replication". One leader takes every write and sends it to its followers, a
   little later. The sim keeps which writes each follower has, so a missing comment and a lost one are counted. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kDiff, kDots, kFail, kFailCard, kGrow, kKeep, kLoad, kMs, kN, kP99, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, W = 8, READ = 10, WRITE = 10, APPLY = 5, NET = 5, OWN = .1;
/* n followers; w: share of writes; lag: how late a follower is, in ms; own: people read their own comments from the leader;
   dead: the leader is gone; up: a follower took over; sync: a write waits until one follower has it */
const base = {rps:500, n:0, w:.1, lag:50, own:0, dead:0, up:0, sync:0};
const alive = c=> c.dead ? c.up ? 1 : 0 : 1;
/* who serves: the leader and the followers that are left */
const follow = c=> c.dead && c.up ? c.n - 1 : c.n;
function loads(c){
  const f = follow(c), a = alive(c), w = c.rps*c.w, own = c.own && f ? OWN*w : 0, reads = c.rps*(1 - c.w) + 0, spread = f + (a ? f ? .5 : 1 : 0);   /* with followers, the leader gets half of a follower's reads */
  const each = spread ? reads/spread : 0, lead = a ? (each*(f ? .5 : 1)*READ + w*WRITE + own*READ)/1000/W : 0, fol = f ? (each*READ + (a ? w*APPLY : 0))/1000/W : 0;
  return {lead, fol, busy:Math.max(lead, fol)};
}
function run(c, n, seed, keep = true){
  let L = {}, F = [], f = follow(c), a = alive(c), off = c.dead && c.up ? 1 : 0;
  const lid = off ? 'f0' : 'lead';
  return kPlay({n, rate:c.rps, seed, keep, look:4, setup(s){ L = s.st(lid, W); F = Array.from({length:f}, (_, i)=> s.st('f' + (i + off), W)); },
    *make(r, s){
      const pick = me=>{ if(!F.length || me && c.own) return a ? L : null; const k = F.length + (a ? .5 : 0), x = Math.floor(s.R()*k*2); if(a && x >= F.length*2) return L; let y = F[x >> 1], z = F[Math.floor(s.R()*F.length)]; return z.busy + z.q.length < y.busy + y.q.length ? z : y; };
      const read = function*(){ const S = pick(0); if(!S){ r.bad = 1; return; } yield ['go', 'app', S.id, .5, 'ask']; yield ['in', S, s.exp(READ), 'app', 'ask']; yield ['back', 'app', S.id, .5]; return S; };
      yield ['go', 'u', 'app', RTT/2];
      if(s.R() < c.w){
        r.w = 1; if(!a){ r.bad = 1; yield ['go', 'app', 'lead', .5, 'fail']; yield ['back', 'u', 'app', RTT/2, 'fail']; return; }
        yield ['go', 'app', lid, .5, 'up']; yield ['in', L, s.exp(WRITE), 'app', 'up']; const at = s.t, seen = F.map(()=> c.lag*(.4 + 1.2*s.R()));
        const send = function*(S, i){ yield ['go', lid, S.id, c.sync && !i ? NET : seen[i], 'up', c.sync && !i ? 12 : Math.min(60, Math.max(12, seen[i]))]; yield ['in', S, APPLY, lid, 'up']; };
        F.forEach((S, i)=>{ if(!(c.sync && !i)) s.side(()=> send(S, i)); }); if(c.sync && F.length){ yield* send(F[0], 0); yield ['back', lid, F[0].id, NET, 'res', 12]; }
        yield ['back', 'app', lid, .5]; r.wt = s.t - r.t0 + RTT/2;
        /* one in ten looks at the page again at once */
        if(s.R() < OWN && F.length) s.side(function*(b){ yield 300; b.look = 1; yield ['go', 'u', 'app', RTT/2, 'ask']; const S = pick(1); yield ['go', 'app', S.id, .5, 'ask']; yield ['in', S, s.exp(READ), 'app', 'ask']; yield ['back', 'app', S.id, .5]; b.miss = S && S!==L && (c.sync && S===F[0] ? 0 : s.t - at < seen[F.indexOf(S)]) ? 1 : 0; yield ['back', 'u', 'app', RTT/2, b.miss ? 'fail' : 'res']; });
        yield ['back', 'u', 'app', RTT/2]; return;
      }
      yield* read(); yield ['back', 'u', 'app', RTT/2, r.bad ? 'fail' : 'res'];
    }});
}
const solve = kKeep(c=>{
  const o = loads(c), one = 1000*W; o.wr = c.rps*c.w; o.cap = c.rps/Math.max(o.busy, 1e-9); o.lost = c.dead ? c.sync ? 0 : Math.round(o.wr*c.lag/1000) : 0; o.most = one/WRITE; o.at = o.lead >= o.fol ? 'leader' : 'followers';
  if(o.busy >= 1) return Object.assign(o, {stuck:true, out:o.cap, bad:alive(c) ? 0 : c.w, miss:0});
  const q = run(c, 24000, 7, false), b = q.filter(r=> !r.bg), L = q.filter(r=> r.look), wt = b.filter(r=> r.w && r.wt); return Object.assign(kStats(q, c.rps), o, {miss:L.length ? L.reduce((s, r)=> s + r.miss, 0)/L.length : 0, wt:wt.reduce((s, r)=> s + r.wt, 0)/(wt.length || 1)});
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Readers' : 'Readers', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), a = alive(c), up = c.dead && c.up;
  N.push(kPart('app', 'app', 'Forum', 2.9, 0)); E.push(['u', 'app']);
  N.push(kPart('lead', 'sql', up ? tight ? 'Old' : 'Old leader' : c.n ? 'Leader' : 'Database', c.n ? 3.7 : 6.4, c.n ? 3.7 : 0, Object.assign({low:c.n ? 1 : 0}, c.dead ? {state:'dead', tag:'Down'} : kLoad(M.lead)))); E.push(['app', 'lead']);
  for(let i = 0; i < c.n; i++){ const lead = up && !i, y = (i - (c.n - 1)/2)*2.5; N.push(kPart('f' + i, 'sql', lead ? 'New leader' : tight ? 'Copy ' + (i + 1) : 'Follower ' + (i + 1), 7 + y*.35, y - 1.2, Object.assign({small:1}, kLoad(lead ? M.lead : M.fol), tight && M.busy < 1 ? {tag:''} : {}))); E.push(['app', 'f' + i]); if(!c.dead) E.push(['lead', 'f' + i]); else if(up && i) E.push(['f0', 'f' + i]); }
  return {nodes:N, edges:E};
}
const PANELS = {
  copy:(c, M)=> ['Who does what?', kRow('Writes', 'only the leader') + kRow('Reads', c.n ? `leader and ${c.n} followers` : 'one database') + kRow('Leader busy', kPct(M.lead), M.lead >= .9 ? 'bad' : '') + (c.n ? kRow('Each follower busy', kPct(M.fol)) : '') + (M.stuck ? kGrow(c.rps, M.out).split('</div>').slice(2).join('</div>') : kRow('Could serve', kN(M.cap) + '/s', 'good'))],
  late:(c, M)=> ['Where is my comment?', kRow('A follower is behind', kMs(c.lag), c.lag > 500 ? 'bad' : '') + kRow('Look at once', '1 writer in 10') + kRow('Own comments from', c.own ? 'the leader' : 'anybody', c.own ? 'good' : '') + kRow('Do not see it', kPct(M.miss), M.miss > .01 ? 'bad' : 'good')],
  dies:(c, M)=> ['The leader is gone', kRow('Reading', 'works', 'good') + kRow('Writing', c.up ? 'works again' : 'fails', c.up ? 'good' : 'bad') + kRow('Requests that fail', kPct(M.bad), M.bad > .001 ? 'bad' : 'good') + kRow('It did not send', `the last ${kMs(c.lag)}`) + kRow('Comments lost', c.up ? kN(M.lost) : 'not known yet', M.lost ? 'bad' : 'good')],
  sync:(c, M)=> ['When is a comment saved?', kRow('At the leader', c.sync ? 'not enough' : 'yes') + kRow('And at one follower', c.sync ? 'yes' : 'not waited for', c.sync ? 'good' : '') + kRow('A write takes', kMs(M.wt)) + kRow('If it dies now', c.sync ? 'nothing is lost' : `${kN(M.wr*c.lag/1000)} are lost`, c.sync ? 'good' : 'bad')],
  half:(c, M)=> ['Copies help reading only', kBars([.1, .3, .5].map(w=>{ const v = c.rps/loads(Object.assign({}, c, {w})).busy; return [kPct(w) + ' writes', v, kN(v) + '/s', '', w===c.w]; })) + kRow('All writes go to', '1 leader') + kRow('It can write at most', kN(M.most) + '/s')],
  sum:(c, M)=> ['The whole design', kRow('Leader, followers', `1, ${c.n}`) + kRow('Could serve', kN(M.cap) + '/s', 'good') + kRow('Own comments', 'from the leader') + kRow('Lost if it dies', c.sync ? 'nothing' : kN(M.wr*c.lag/1000), c.sync ? 'good' : 'bad') + kRow('A write takes', kMs(M.wt))],
};
SD_LIVE.replication = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'reads'], ['up', 'a write, copied'], ['fail', 'failed']], slow:16,
  cards:(c, M)=> [{k:'p99', t:'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''}, kBusyCard(M.busy, 'Busiest database'), {k:'miss', t:'Own comment missing', v:M.miss, fmt:kPct, tone:M.miss > .01 ? 'bad' : 'good'}, kFailCard(M.bad)],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['n', 'Followers'], ['w', 'Share of writes', kPct], ['lag', 'Followers are behind', kMs], ['own', 'Own comments are read from', v=> v ? 'the leader' : 'anybody'], ['dead', 'The leader', v=> v ? 'is gone' : 'works'], [c=> c.dead ? c.up : null, 'A follower took over', v=> v ? 'yes' : 'no'], ['sync', 'A write waits for', v=> v ? 'one follower' : 'nobody']], [['Could serve', M=> M.cap, v=> kN(v) + '/s'], ['Own comment missing', M=> M.miss, kPct, true], ['Comments lost', M=> M.lost, kN, true], kFail, kP99]),
  operate:{
    start:{rps:1100, n:2, lag:2000}, rps:[100, 4000], rate:'Requests', counts:[{k:'n', t:'Followers', unit:'follower', most:4, least:0}], panels:[['copy', 'Who does what'], ['late', 'Behind'], ['half', 'Writes']],
    segs:[{k:'lag', t:'Followers are behind by', o:[[50, '50 ms'], [2000, '2 s']]}, {k:'own', t:'Own comments come from', o:[[0, 'Anybody'], [1, 'The leader']]}, {k:'w', t:'Share of writes', o:[[.1, '10%'], [.3, '30%'], [.5, '50%']]}, {k:'dead', t:'The leader', o:[[0, 'Works'], [1, 'Is gone']]}, {k:'up', t:'A follower takes over', when:S=> S.dead && S.n, o:[[0, 'No'], [1, 'Yes']]}, {k:'sync', t:'A write waits for', when:S=> S.n, o:[[0, 'Nobody'], [1, 'One follower']]}],
    why(c, M){
      if(c.dead && !c.up) return `The followers still answer, but nobody may take a comment: **${kPct(M.bad)}** of requests fail. One of them has to become the leader.`;
      if(M.stuck) return M.at==='leader' && c.w > .2 ? `Every write goes to the one leader, and ${kN(M.wr)} arrive each second. **More followers do not help here.** Their only job is reading.` : `There is more to read than ${c.n + alive(c)} database${c.n + alive(c) > 1 ? 's' : ''} can answer. ${c.n < 4 ? 'Another follower would take a share.' : ''}`;
      if(M.miss > .01) return `**${kPct(M.miss)}** of people who look at once do not find their own comment. It is safe at the leader, but the follower they asked is ${kMs(c.lag)} behind.`;
      if(c.dead) return M.lost ? `A follower took over. The last ${kMs(c.lag)} had not reached it: **${kN(M.lost)}** comments are gone for good.` : 'A follower took over. It had every comment, because each write had waited for it.';
      return `${c.n ? `The leader takes ${kN(M.wr)} writes a second, and ${c.n} follower${c.n > 1 ? 's' : ''} share the reading.` : 'One database does everything.'} Together they could serve **${kN(M.cap)}** a second.`;
    },
    goals:[
      {text:'Let everybody find their **own** comment at once.', test:(c, M)=> c.n > 0 && !M.stuck && M.miss < .001 && c.lag > 500, win:'Only the writer needs the newest version. All others can be a little behind.'},
      {text:'Serve **3,000** requests a second.', test:(c, M)=> c.rps >= 3000 && !M.stuck && M.bad < .001, win:'Reading grows with every copy.'},
      {text:'Lose the leader and **no** comment.', test:(c, M)=> c.dead && c.up && !M.lost && !M.stuck, win:'What is in two places survives the loss of one.'},
      {text:'Find what followers **cannot** fix.', test:(c, M)=> !!M.stuck && c.n >= 3 && c.w >= .3 && M.at==='leader', win:'Writes. For those you have to split the data: that is sharding.'}],
  },
};
}
