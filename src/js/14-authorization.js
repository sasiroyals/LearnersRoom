/* 14-authorization.js: the live chapter "Authorization". People ask for invoices, and a few change the number in the address. The sim
   knows whose invoice it is and what the check looks at, so every wrong look is one that really got through. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kFail, kKeep, kMs, kN, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const RTT = 40, WORK = 10, DB = 5, CURIOUS = .02, STAFF = .05, LEFT = .01, ASK = 4, APPS = [['web', 'Website', .5], ['app', 'Phone app', .4], ['part', 'For partners', .1]], TOTAL = 200000, NEED = 40;
/* check: 'in' only asks if you are logged in, 'role' what kind of person you are, 'own' if this invoice is yours; one: one place
   decides for all; three: there are three programs that show invoices; part: the third one forgot the check; stale: seconds until a
   changed right is known; keys: 'wide' every service may read everything */
const base = {rps:100, three:0, check:'in', one:0, forgot:0, stale:0, wide:1, broke:0};
function run(c, n, seed, keep = true){
  let S = {}, G, D; return kPlay({n, rate:c.rps, seed, keep, look:10, setup(s){ APPS.forEach(([k])=>{ S[k] = s.st(k, 20); }); G = s.st('guard', 20); D = s.st('db', 20); },
    *make(r, s){
      const x = s.R(), k = !c.three ? 'web' : x < .5 ? 'web' : x < .9 ? 'app' : 'part', staff = s.R() < STAFF, curious = !staff && s.R() < CURIOUS, left = staff && s.R() < LEFT*Math.min(1, c.stale/60); r.nosy = curious ? 1 : 0;
      yield ['go', 'u', k, RTT/2]; yield ['in', S[k], s.exp(WORK), 'u']; const forgot = c.forgot && !c.one && k==='part', how = forgot ? 'in' : c.check;
      if(c.one && !c.stale){ yield ['go', k, 'guard', 1, 'ask']; yield ['in', G, s.exp(ASK - 2), k, 'ask']; yield ['back', k, 'guard', 1]; }
      yield ['go', k, 'db', 1, 'up']; yield ['in', D, s.exp(DB), k, 'up']; yield ['back', k, 'db', 1];
      const foreign = curious || left, stop = curious && how==='own'; if(stop){ r.no = 1; yield ['back', 'u', k, RTT/2, 'wait']; return; } if(foreign){ r.leak = 1; yield ['back', 'u', k, RTT/2, 'fail']; return; } yield ['back', 'u', k, RTT/2];
    }});
}
const solve = kKeep(c=>{ const q = run(c, 24000, 7, false), f = g=> q.filter(g).length/q.length; return Object.assign(kStats(q, c.rps), {bad:0, leak:f(r=> r.leak), no:f(r=> r.no), nosy:f(r=> r.nosy), reach:c.wide ? TOTAL : NEED}); });
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const A = c.three ? APPS : APPS.slice(0, 1);
  A.forEach(([k, t], i)=>{ const miss = c.forgot && !c.one && k==='part'; N.push(kPart(k, 'app', tight ? ['Web', 'App', 'Partner'][i] : t, ...kAt(3.3, A.length===1 ? -1.3 : -3.8 + i*2.6), Object.assign({small:A.length > 1 ? 1 : 0, low:i===2 ? 1 : 0}, miss ? {state:'over', tag:tight ? '' : 'Forgot to check'} : {}))); E.push(['u', k]); });
  N.push(kPart('db', 'sql', 'Invoices', ...kAt(7.2, -1.4), c.broke && c.wide ? {state:'over', tag:tight ? '' : 'All can be read'} : {})); A.forEach(([k])=> E.push([k, 'db']));
  if(c.one){ N.push(kPart('guard', 'guard', tight ? 'Rules' : 'One set of rules', ...kAt(7.2, -5), {small:1})); A.forEach(([k])=> E.push([k, 'guard', c.stale ? 'dash' : ''])); }
  if(c.broke){ N.push(kPart('mail', 'worker', tight ? 'Mails' : 'Mail service', ...kAt(6.4, 2.3), {small:1, low:1, state:'over', tag:tight ? 'Broken into' : 'Broken into'})); E.push(['mail', 'db']); } return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pc = v=> v > 0 && v < .1 ? (v*100).toFixed(v < .01 ? 2 : 1) + '%' : kPct(v), day = (c, v)=> kN(v*c.rps*86400), yes = (b, a = 'yes', n = 'no')=> b ? a : n;
const PANELS = {
  who:(c, M)=> ['May Ben see invoice 512?', kRow('Is he logged in?', 'yes') + kRow('Is he a customer?', c.check==='in' ? 'not asked' : 'yes', c.check==='in' ? 'bad' : '') + kRow('Is it his invoice?', c.check==='own' ? 'no, it is Ada’s' : 'not asked', c.check==='own' ? 'good' : 'bad') + kRow('So he sees', c.check==='own' ? 'nothing' : 'Ada’s invoice', c.check==='own' ? 'good' : 'bad') + kRow('In a day', day(c, M.leak), M.leak > 0 ? 'bad' : 'good')],
  roles:(c)=> ['Who may do what?', kRow('Customer', 'read invoices') + kRow('Shop staff', 'read, change') + kRow('Boss', 'read, change, delete') + kRow('Ben deletes one', c.check==='in' ? 'works' : 'refused', c.check==='in' ? 'bad' : 'good') + kRow('Ben reads Ada’s', c.check==='own' ? 'refused' : 'works', c.check==='own' ? 'good' : 'bad')],
  places:(c, M)=> ['Who checks?', kRow('Website', 'checks', 'good') + kRow('Phone app', 'checks', 'good') + kRow('For partners', c.one ? 'checks' : c.forgot ? 'forgot it' : 'checks', c.one || !c.forgot ? 'good' : 'bad') + kRow('The rule is written', c.one ? 'once' : '3 times', c.one ? 'good' : 'bad') + kRow('Not theirs, in a day', day(c, M.leak), M.leak > 0 ? 'bad' : 'good')],
  cost:(c, M)=> ['Ask each time, or remember?', kBars([['Ask each time', 0], ['Remember 1 min', 60]].map(([t, stale])=>{ const X = like(c, {one:1, stale}); return [t, X.avg, kMs(X.avg), '', c.stale===stale]; })) + kRow('Right removed', c.stale ? 'known within a minute' : 'known at once', c.stale ? '' : 'good') + kRow('Rules are down', c.stale ? 'goes on for a minute' : 'nobody gets in', c.stale ? '' : 'bad')],
  keys:(c, M)=> ['The mail service is broken into', kBars([['Key to everything', 1], ['Only today’s mails', 0]].map(([t, w])=> [t, w ? 1 : NEED/TOTAL, kN(w ? TOTAL : NEED), w ? 'bad' : 'good', c.wide===w])) + kRow('Invoices it can read', kN(M.reach), c.wide ? 'bad' : 'good') + kRow('Invoices it needs', kN(NEED)) + kRow('May it delete?', yes(c.wide), c.wide ? 'bad' : 'good')],
  sum:(c, M)=> ['The whole design', kRow('Logged in', 'who are you?') + kRow('Role', 'what may you do?') + kRow('Is it yours?', 'to which one?') + kRow('The rule', 'in one place') + kRow('Each service', 'only what it needs') + kRow('Saw what is not theirs', pc(M.leak), M.leak > 0 ? 'bad' : 'good')],
};
SD_LIVE.authorization = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['ask', 'may they?'], ['up', 'reads an invoice'], ['fail', 'saw what is not theirs']], slow:8,
  cards:(c, M)=> [{k:'leak', t:'Saw what is not theirs', v:M.leak, fmt:pc, tone:M.leak > 0 ? 'bad' : 'good'}, {k:'no', t:'Refused', v:M.no, fmt:pc, tone:''}, {k:'p50', t:'Half answered in', v:M.p50, fmt:kMs, tone:''}, {k:'reach', t:'A break-in reaches', v:M.reach, fmt:v=> kN(v) + ' invoices', tone:c.wide ? c.broke ? 'bad' : '' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Requests', v=> kN(v) + '/s'], ['check', 'It checks', v=> ({in:'if you are logged in', role:'what kind of person you are', own:'if it is yours'})[v]], ['three', 'Programs that show invoices', v=> v ? 3 : 1], ['forgot', 'The new one', v=> v ? 'forgot the check' : 'checks'], ['one', 'The rule is', v=> v ? 'in one place' : 'in each program'], [c=> c.one ? c.stale : null, 'An answer is remembered for', v=> v ? '1 min' : 'no time'], ['wide', 'The mail service may read', v=> v ? 'everything' : 'only what it needs'], ['broke', 'The mail service', v=> v ? 'is broken into' : 'is safe']], [['Saw what is not theirs', M=> M.leak, pc, true], ['Half answered in', M=> M.p50, kMs, true], ['A break-in reaches', M=> M.reach, kN, true]]),
  operate:{
    start:{three:1, forgot:1}, rps:[20, 300], rate:'Requests', panels:[['who', 'May Ben?'], ['places', 'Who checks'], ['cost', 'What it costs'], ['keys', 'A break-in']],
    segs:[{k:'check', t:'It checks', o:[['in', 'Logged in?'], ['role', 'What kind of person?'], ['own', 'Is it yours?']]}, {k:'one', t:'The rule is', o:[[0, 'In each program'], [1, 'In one place']]}, {k:'stale', t:'An answer is remembered', when:S=> S.one, o:[[0, 'Not at all'], [60, 'For 1 min']]}, {k:'wide', t:'The mail service may read', o:[[1, 'Everything'], [0, 'What it needs']]}, {k:'broke', t:'Somebody breaks into it', o:[[0, 'No'], [1, 'Yes']]}],
    why(c, M){
      if(c.broke && c.wide) return `The mail service only sends mails, but its key opens everything. Whoever breaks into it reads **${kN(TOTAL)}** invoices.`;
      if(c.check==='in') return `Everybody who is logged in may see every invoice. They only have to change the number in the address: **${day(c, M.leak)}** times a day.`;
      if(c.check==='role') return 'Ben is a customer, and customers may read invoices. Nobody asks **whose** invoice it is.';
      if(M.leak > 0 && c.forgot && !c.one) return `Two programs check, the third forgot. **${day(c, M.leak)}** wrong looks a day come through that one door.`;
      if(M.leak > 0) return `A right that was taken away is still remembered for a while. **${pc(M.leak)}** of looks should not have worked.`;
      return `Every request is asked three things: who, what, and whose. ${c.one ? 'All programs use the same rule.' : ''} **${pc(M.no)}** are refused.`;
    },
    goals:[
      {text:'Bring wrong looks **under 0.5%**.', test:(c, M)=> M.leak < .005, win:'The question is not only who, but whose.'},
      {text:'Bring them to **zero**, in all three programs.', test:(c, M)=> c.three===1 && M.leak===0, win:'A rule in one place cannot be forgotten in another.'},
      {text:'Somebody **breaks into** the mail service. Keep the invoices safe.', test:(c, M)=> c.broke===1 && !c.wide, win:'It can only lose what it was given.'}],
  },
};
}
