/* 14-http-apis.js: the live chapter "HTTP and APIs". An order whose answer gets lost is sent again. Whether the shop
   books it twice depends on the method, or on a key; whether sending again helps at all depends on the status code. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kDiff, kDots, kFail, kKeep, kMs, kPart, kPct, kPlay, kRow, kStats } from './13u-live-kit.js';
{
const WAY = 20, WORK = 10, WRITE = 5, LOOK = 1, PATIENCE = 300;
/* m: GET reads, PUT writes order 42, POST makes a new order. loss: a message disappears on its way; tries: how often the
   phone asks in all; key: every order carries a number of its own; wrong: orders with a mistake; dumb: also sent again after a 4xx */
const base = {rps:20, m:'get', loss:0, tries:1, key:0, wrong:0, dumb:0};
function run(c, n, seed, keep = true){
  let A = {}, D = {};
  return kPlay({n, rate:c.rps, seed, keep, even:1, look:6, setup(s){ A = s.st('api', 64); D = s.st('db', 64); },
    *make(r, s){
      const no = s.R() < c.wrong; r.no = no ? 1 : 0; r.sent = 0; r.made = 0; r.told = 0; let kept = false;
      for(let k = 0; k < c.tries; k++){
        r.sent++; const t = s.t, lostGo = s.R() < c.loss, lostBack = s.R() < c.loss, cls = k ? 'up' : 'req';
        yield ['go', 'u', 'api', WAY, lostGo ? 'fail' : cls];
        if(!lostGo){
          yield ['in', A, WORK, 'u', cls];
          if(!no){
            if(c.key && c.m==='post'){ yield ['go', 'api', 'keys', LOOK, 'ask']; yield ['back', 'api', 'keys', LOOK, 'res']; }
            if(!(c.key && kept)){ yield ['go', 'api', 'db', 1, 'ask']; yield ['in', D, WRITE, 'api', 'ask']; yield ['back', 'api', 'db', 1]; if(c.m!=='get') r.made = c.m==='put' ? 1 : r.made + 1; kept = true; }
          }
          yield ['back', 'u', 'api', WAY, lostBack || no ? 'fail' : 'res'];
          if(!lostBack){ if(!no || !c.dumb || k===c.tries - 1){ r.told = 1; if(no) r.wrongAt = s.t - r.t0; return; } yield 40; continue; }
        }
        yield Math.max(0, PATIENCE - (s.t - t));
      }
      if(!r.told) r.bad = 1;
    }});
}
const solve = kKeep(c=>{
  const q = run(c, 40000, 7, false), b = q.filter(r=> !r.bg), n = b.length, share = f=> b.reduce((s, r)=> s + f(r), 0)/n;
  return Object.assign(kStats(q, c.rps), {sent:share(r=> r.sent), twice:share(r=> r.made > 1 ? 1 : 0), ghost:share(r=> r.bad && r.made ? 1 : 0), idle:share(r=> r.no ? r.sent - 1 : 0)/share(r=> r.sent), flight:c.rps*(share(r=> r.t3 - r.t0))/1000});
});
const M3 = {get:'GET', put:'PUT', post:'POST'}, LINE = {get:'GET /orders/42', put:'PUT /orders/42', post:'POST /orders'};
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Phones' : 'Customers’ phones', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('api', 'app', tight ? 'The shop' : 'Flower shop’s API', 4, 0, {tag:tight ? '' : LINE[c.m]}), kPart('db', 'sql', 'Orders', 6.6, -1.5, M.twice > 0 ? {state:'over', tag:kPct(M.twice) + ' twice'} : {})); E.push(['u', 'api'], ['api', 'db']);
  if(c.key){ N.push(kPart('keys', 'cache', tight ? 'Keys' : 'Keys seen', 5.2, 2.7, {small:1})); E.push(['api', 'keys']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  msg:(c)=> ['What travels', kRow('Question', LINE[c.m]) + kRow('Carries', c.m==='get' ? 'nothing' : '12 tulips, Friday') + kRow('Answer', c.m==='post' ? '201 Created' : '200 OK', 'good') + kRow('Carries', c.m==='post' ? 'order 42 is yours' : 'order 42')],
  lost:(c, M)=> ['The phone hears nothing', kRow('Messages that get lost', kPct(c.loss)) + kRow('The phone waits', kMs(PATIENCE)) + kRow('Never hears an answer', kPct(M.bad), M.bad > .01 ? 'bad' : 'good') + kRow('… and it was booked', c.m==='get' ? '–' : kPct(M.ghost), M.ghost > .01 && c.m!=='get' ? 'bad' : '')],
  method:(c)=> ['Booked twice, by method', kBars([['GET', 'get', 0], ['PUT', 'put', 0], ['POST', 'post', 0], ['POST + key', 'post', 1]].map(([t, m, key])=>{ const X = like(c, {m, key}); return [t, X.twice, X.twice ? kPct(X.twice) : 'never', X.twice ? 'bad' : 'good', m===c.m && key===c.key]; })) + kRow('Messages lost', kPct(c.loss)) + kRow('Tries', 'up to ' + c.tries)],
  codes:(c, M)=> ['What the code tells the phone', kRow('200, 201', 'done') + kRow('400, 404', 'your mistake: fix it', c.dumb ? 'bad' : 'good') + kRow('500, 503', 'our mistake: try later') + kRow('Nothing', 'try again') + kRow('Sent for nothing', kPct(M.idle), M.idle > .01 ? 'bad' : 'good')],
  tries:(c)=> ['Never hears, by tries', kBars([1, 2, 3, 4].map(k=>{ const X = like(c, {tries:k}); return [k===1 ? 'once' : k + ' times', X.bad, (X.bad > 0 && X.bad < .0005 ? 'under 0.1%' : kPct(X.bad)) + '', X.bad > .01 ? 'bad' : 'good', k===c.tries]; })) + kRow('Longest wait', kMs(PATIENCE*c.tries))],
  sum:(c, M)=> ['The whole design', kRow('Read', 'GET') + kRow('Replace', 'PUT') + kRow('Create', 'POST + key') + kRow('Booked twice', M.twice ? kPct(M.twice) : 'never', M.twice ? 'bad' : 'good') + kRow('Never hears', kPct(M.bad), M.bad > .01 ? 'bad' : 'good')],
};
SD_LIVE['http-apis'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'sent again'], ['ask', 'a query'], ['fail', 'lost, or refused']], warm:()=> 1200, slow:12,
  cards:(c, M)=> [{k:'p50', t:'Half answered in', v:M.p50, fmt:kMs}, {k:'twice', t:'Booked twice', v:M.twice, fmt:kPct, tone:M.twice > 0 ? 'bad' : 'good'}, {k:'bad', t:'Never hears', v:M.bad, fmt:kPct, tone:M.bad > .01 ? 'bad' : M.bad ? 'warm' : 'good'}, {k:'sent', t:'Sent per request', v:M.sent, fmt:v=> v.toFixed(2), tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['m', 'Method', v=> M3[v]], ['loss', 'Messages lost', kPct], ['tries', 'Tries', v=> v===1 ? 'one' : 'up to ' + v], ['key', 'A key for each order', v=> v ? 'yes' : 'no'], ['wrong', 'Orders with a mistake', kPct], [c=> c.wrong ? c.dumb : null, 'After a 400', v=> v ? 'sends again' : 'stops']], [['Booked twice', M=> M.twice, kPct, true], ['Never hears', M=> M.bad, kPct, true], ['Sent per request', M=> M.sent, v=> v.toFixed(2), true]]),
  operate:{
    start:{m:'post', loss:.05, tries:3}, rps:[10, 200], rate:'Requests', panels:[['method', 'By method'], ['tries', 'How often'], ['codes', 'Codes']],
    segs:[{k:'m', t:'Method', o:[['get', 'GET'], ['put', 'PUT'], ['post', 'POST']]}, {k:'key', t:'A key for each order', when:S=> S.m==='post', o:[[0, 'No'], [1, 'Yes']]}, {k:'loss', t:'Messages lost', o:[[0, 'None'], [.05, '5%'], [.2, '20%']]}, {k:'tries', t:'Tries at most', o:[[1, '1'], [2, '2'], [3, '3'], [4, '4']]}, {k:'wrong', t:'Orders with a mistake', o:[[0, 'None'], [.2, '20%']]}, {k:'dumb', t:'After a 400', when:S=> S.wrong, o:[[0, 'Stop'], [1, 'Send again']]}],
    why(c, M){
      if(M.twice > 0) return `**${kPct(M.twice)}** of orders are booked twice. The first one was booked, its answer got lost, and the phone sent it again. To the shop, two POSTs are two orders.`;
      if(c.dumb && c.wrong && c.tries > 1) return `**${kPct(M.idle)}** of what is sent is pointless: an order with a mistake is still wrong the next time. A 400 means: change it, then ask.`;
      if(c.loss && c.tries===1) return `Nobody asks again, so **${kPct(M.bad)}** never hear an answer.${c.m==='get' ? '' : ` For ${kPct(M.ghost)} the order was booked all the same.`}`;
      if(c.loss) return `${c.m==='get' ? 'Reading changes nothing, so it can be asked again safely.' : c.m==='put' ? 'PUT says what order 42 should look like. Said twice, it still looks like that.' : 'The shop knows the key already, so it gives the first answer again and books nothing.'} **${kPct(M.bad)}** still hear nothing after ${c.tries} tries.`;
      return `Nothing gets lost, so every request is sent once and answered in **${kMs(M.p50)}**. The method makes no difference yet.`;
    },
    goals:[
      {text:'Stop the double orders and keep **POST** and three tries.', test:(c, M)=> c.m==='post' && c.tries >= 3 && c.loss > 0 && !M.twice, win:'The key turns “again” into “the same one”.'},
      {text:'Do it **without** a key.', test:(c, M)=> !(c.m==='post' && c.key) && c.m==='put' && c.tries > 1 && c.loss > 0 && !M.twice, win:'PUT names the order itself, so a repeat replaces it with the same thing.'},
      {text:'Lose **20%** of messages and let fewer than **3%** hear nothing.', test:(c, M)=> c.loss===.2 && M.bad < .03, win:'Each try works 64% of the time. Four tries in a row rarely all fail.'},
      {text:'Waste over **20%** of what is sent.', test:(c, M)=> M.idle > .2, win:'That is what happens when nobody reads the status code.'}],
  },
};
}
