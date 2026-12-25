// Live chapters (13s-story.js): the board is a running model, not a drawing.
//   - the numbers measured on simulated requests agree with the exact queueing formulas (M/M/c, Little's law),
//   - every step: no part under the numbers, the picture or another part's name; what the caption promises is true of the model,
//   - Next, Back, Replay, Pause; two modes only; every goal of Operate It can be reached with its own controls, and none is met at the start.
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');
const CHAPTERS = require('./lib/live-chapters.cjs');
const bad = [], want = (ok, m) => { if (!ok) bad.push(m); };
const near = (a, b, tol) => Math.abs(a - b) <= tol * b;

/* Erlang C: the exact mean wait, and the share of answers slower than t, for random arrivals and exponential work */
function mmc(rate, S, c) { const a = rate * S, rho = a / c; let t = 1, sum = 1; for (let k = 1; k < c; k++) { t *= a / k; sum += t; } const top = t * a / c / (1 - rho), pw = top / (sum + top), mu = 1 / S, r = c * mu - rate;
  const tail = x => (1 - pw) * Math.exp(-mu * x) + pw * (r * Math.exp(-mu * x) - mu * Math.exp(-r * x)) / (r - mu); const at = p => { let lo = 0, hi = 100 * S; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (tail(m) > 1 - p) lo = m; else hi = m; } return hi; };
  return { wait: pw / r, p50: at(.5), p99: at(.99) }; }

/* runs in the page: what is wrong with the board as it stands */
function layout() {
  const o = [], R = e => e.getBoundingClientRect(), box = document.querySelector('#st-stage'); if (!box) return ['no board'];
  const s = R(box), hit = (a, b, d) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > d && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > d;
  const names = [...document.querySelectorAll('.st-node:not(.st-gone)')].flatMap(g => [...g.querySelectorAll('.sd-lbl,.st-tag text')].filter(t => t.textContent && t.getClientRects().length).map(t => ({ id: g.dataset.node, t: t.textContent, r: R(t) })));
  if (!names.length) o.push('no parts');
  names.forEach((a, i) => { if (a.r.left < s.left - 1 || a.r.right > s.right + 1 || a.r.top < s.top - 1 || a.r.bottom > s.bottom + 1) o.push(`"${a.t}" leaves the board`);
    names.slice(i + 1).forEach(b => { if (a.id !== b.id && hit(a.r, b.r, 3)) o.push(`"${a.t}" (${a.id}) on "${b.t}" (${b.id})`); });
    document.querySelectorAll('.st-cards:not([hidden])>div,.st-tools button,.st-stage #st-panel:not([hidden])').forEach(e => { if (hit(a.r, R(e), 2)) o.push(`"${a.t}" under ${e.className || e.id || 'the numbers'}`); }); });
  const said = [...document.querySelectorAll('#st-cards, #st-panel, .st-diff, .st-tag text')].map(e => e.textContent).join(' '); if (/NaN|undefined|Infinity|\[object/.test(said)) o.push('says ' + said.match(/.{0,20}(NaN|undefined|Infinity|\[object).{0,12}/)[0]);
  if (document.documentElement.scrollWidth > innerWidth + 1) o.push('the page scrolls sideways');
  return o;
}

(async () => {
  const site = await serve(), browser = await chromium.launch();
  const open = async (w, h, o) => { const c = await context(browser, Object.assign({ viewport: { width: w, height: h } }, o)), p = await c.newPage(); p.on('pageerror', e => bad.push(w + ': ' + e.message)); await p.goto(site.base + '/#/' + ((o && o.deck) || 'system-design') + '/' + ((o && o.id) || 'latency')); await p.waitForSelector('#st-stage'); return p; };
  const model = async () => {
    const p = await open(1288, 800);
    for (const [rps, n, S] of [[80, 1, 20], [140, 1, 20], [170, 1, 20], [240, 3, 20], [500, 3, 20], [300, 4, 40]]) {
      const M = await p.evaluate(([rps, n, S]) => window.LR_LIVE.solve('latency', { rps, n, down: 0, S, rtt: 0, fan: 0, db: 0, rows: 1, hold: 0, place: 'London' }), [rps, n, S]), X = mmc(rps, S / 1000, n * 4);
      want(near(M.p50, X.p50 * 1000, .05) && near(M.p99, X.p99 * 1000, .1), `model ${rps}/s on ${n}: p50 ${M.p50.toFixed(1)} and p99 ${M.p99.toFixed(1)}, exact ${(X.p50 * 1000).toFixed(1)} and ${(X.p99 * 1000).toFixed(1)}`);
      want(near(M.flight, rps * (X.wait + S / 1000), .06), `model ${rps}/s on ${n}: in flight ${M.flight}`);
    }
    /* overload: the line really grows by what cannot leave; Little's law on the run itself */
    const g = await p.evaluate(() => { const c = { rps: 240, n: 1, down: 0, S: 20, rtt: 0, fan: 0, db: 0, rows: 1, hold: 0 }, q = window.LR_LIVE.run('latency', c, 24000, 5), last = q[q.length - 1], M = window.LR_LIVE.solve('latency', Object.assign({ place: 'London' }, c)); return { wait: last.ts - last.t1, said: M.grow * last.t0 }; });
    want(near(g.wait, g.said, .08), `overload: the wait after 100 s is ${g.wait}, the board says ${g.said}`);
    await p.context().close();
  };
  const watch = async (w, h) => {
    const p = await open(w, h), n = await p.evaluate(() => window.LR_SD.prob().sim[0].step.length);
    want((await p.$$eval('.sd-mode [data-mode]', b => b.map(x => x.textContent.trim()).join())) === 'Watch It,Operate It', 'two modes, Watch It first');
    want((await p.evaluate(() => window.LR_LIVE.state().nodes.join())) === 'u', 'the board starts with the users alone');
    let at = null;
    for (let k = 1; k <= n; k++) {
      await p.click('#sd-fw'); await p.waitForTimeout(1500);
      const out = await p.evaluate(w => { const o = [], s = document.querySelector('#st-stage').getBoundingClientRect(), R = e => e.getBoundingClientRect(), hit = (a, b, d) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > d && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > d;
        const names = [...document.querySelectorAll('.st-node')].flatMap(g => [...g.querySelectorAll('.sd-lbl,.st-tag text')].filter(t => t.textContent && t.getClientRects().length).map(t => ({ id: g.dataset.node, t: t.textContent, r: R(t) })));
        names.forEach(a => { if (a.r.left < s.left || a.r.right > s.right || a.r.top < s.top || a.r.bottom > s.bottom) o.push(`"${a.t}" leaves the board`);
          names.forEach(b => { if (a.t < b.t && a.id !== b.id && hit(a.r, b.r, 2)) o.push(`"${a.t}" on "${b.t}"`); });
          document.querySelectorAll('.st-cards>div,.st-tools button,#st-panel:not([hidden])').forEach(e => { if (hit(a.r, R(e), 1)) o.push(`"${a.t}" under ${e.className || e.id || 'the numbers'}`); }); });
        const st = window.LR_LIVE.state(); if (!st.seen || !st.seen.now) o.push('no traffic'); if (!document.querySelector('.st-t')) o.push('no words'); return o; }, w);
      out.forEach(m => bad.push(`${w}x${h} step ${k}: ${m}`));
      /* Next stays under the finger: on screen, and in the same place on every step */
      const fw = await p.$eval('#sd-fw', e => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), seen: r.top >= 0 && r.bottom <= innerHeight, wide: document.documentElement.scrollWidth - innerWidth }; });
      if (w <= 980) { want(at === null || Math.abs(fw.top - at) <= 1, `${w}x${h} step ${k}: Next moved ${at} -> ${fw.top}`); at = fw.top; }
      want(fw.seen, `${w}x${h} step ${k}: Next is off the screen`); want(fw.wide <= 1, `${w}x${h} step ${k}: the page scrolls sideways`);
    }
    if (w > 1000) {
      const S = await p.evaluate(() => { const s = window.LR_SD.prob().sim[0]; return s.step.map((x, i) => window.LR_LIVE.solve('latency', window.LR_LIVE.cfg(s, i + 1))); });
      want(S[4].stuck && S[4].at === 'app' && S[10].stuck && S[10].at === 'db' && S.every((m, i) => i === 4 || i === 10 || !m.stuck), 'steps 5 and 11, and only those, cannot keep up');
      want(S[3].p99 > 2 * S[2].p99, 'step 4 says the slowest got far slower'); want(S[6].p99 < S[5].p99 * .75, 'step 7 removes the waiting');
      want(Math.abs(S[1].p50 - S[0].p50) < 4, 'step 2 says latency hardly moved');
      await p.evaluate(() => window.LR_SD.go(9)); await p.waitForTimeout(700); const c = []; for (let i = 0; i < 12; i++) { c.push(await p.evaluate(() => window.LR_LIVE.state().seen.now)); await p.waitForTimeout(400); }
      const avg = c.reduce((a, b) => a + b) / c.length; want(near(avg, S[8].flight, .35), `Little's law on the board: counted ${avg.toFixed(0)}, worked out ${S[8].flight.toFixed(0)}`);
      await p.click('#st-pause'); const t0 = await p.evaluate(() => window.LR_LIVE.state().t); await p.waitForTimeout(300); want(t0 === await p.evaluate(() => window.LR_LIVE.state().t), 'Pause stops the traffic');
      await p.click('#st-replay'); await p.waitForTimeout(900); want(!(await p.evaluate(() => window.LR_LIVE.state().paused)), 'Replay runs again');
      await p.click('#sd-bk'); want((await p.evaluate(() => window.LR_SD.state().k)) === 8, 'Previous step');
    }
    await p.context().close();
  };
  const operate = async () => {
    const p = await open(1288, 800); await p.click('[data-mode=op]'); await p.waitForSelector('#st-rps');
    const count = () => p.$eval('.st-goals h3 span', e => parseInt(e.textContent)), rps = v => p.$eval('#st-rps', (e, v) => { e.value = Math.round(1000 * Math.log(v / 10) / Math.log(120)); e.dispatchEvent(new Event('input')); }, v), seg = (k, v) => p.click(`[data-k="${k}"][data-v='${JSON.stringify(v)}']`), act = a => p.click(`[data-act="${a}"]`), done = async (n, t) => { await p.waitForTimeout(250); const c = await count(); want(c === n, `${t}: ${c} goals done, expected ${n}`); };
    await done(0, 'at the start'); await rps(300); await done(1, 'overload');
    for (let i = 0; i < 3; i++) await act('more'); await rps(505); await done(2, 'four servers'); await act('kill'); await done(3, 'one killed'); await act('heal');
    await seg('place', 'Sydney'); await p.waitForTimeout(200); await done(3, 'Sydney from London'); await seg('near', 1); await done(4, 'near the users');
    await seg('save', 'one'); await p.waitForTimeout(200); await done(4, 'one by one'); await seg('save', 'batch'); await done(5, 'batches');
    await act('reset'); want((await p.evaluate(() => window.LR_LIVE.state().c.n)) === 1, 'Start again');
    await p.click('[data-guide="1"]'); await p.waitForSelector('#op-ctl'); await p.click('[data-guide="0"]'); await p.waitForSelector('#st-rps');
    await p.context().close();
  };
  /* every other live chapter: tests/e2e/lib/live-chapters.cjs says what its story claims, what its model must agree with
     exactly and how each goal is reached; the layout is checked with every part at rest, at every step and size */
  const chapter = async (id, T) => {
    const p = await open(1288, 800, { deck: T.deck, id }), say = m => bad.push(`${id}: ${m}`);
    const S = await p.evaluate(id => { const s = window.LR_SD.prob().sim[0]; return s.step.map((x, i) => { const c = window.LR_LIVE.cfg(s, i + 1), t = performance.now(), M = window.LR_LIVE.solve(id, c); return Object.assign({}, M, { c, ms: performance.now() - t }); }); }, id);
    (T.claims || []).forEach(([m, f]) => { let ok = false; try { ok = f(S, k => S[k - 1]); } catch (e) { m += ' (' + e.message + ')'; } if (!ok) say('the story says: ' + m); });
    if (T.exact) await T.exact((c, base) => p.evaluate(([id, c, base]) => { const s = window.LR_SD.prob().sim[0]; return window.LR_LIVE.solve(id, Object.assign(base ? window.LR_LIVE.cfg(s, base) : window.LR_LIVE.cfg(s, 1), c)); }, [id, c, base]), (ok, m) => { if (!ok) say(m); }, near, mmc);
    want((await p.$$eval('.sd-mode [data-mode]', b => b.map(x => x.dataset.mode).join())) === 'watch,op', `${id}: two modes`);
    for (const [w, h] of [[1288, 800], [1920, 1080], [768, 1024], [390, 844], [320, 568]]) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(([d, id]) => { window.LR_SD.open(id); }, [T.deck, id]); await p.waitForTimeout(150);
      const n = S.length;
      for (let k = 1; k <= n; k++) { (await p.evaluate(k => { window.LR_SD.go(k); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))); }, k)); (await p.evaluate(layout)).forEach(m => say(`${w}x${h} step ${k}: ${m}`)); }
    }
    await p.setViewportSize({ width: 1288, height: 800 }); await p.evaluate(id => window.LR_SD.open(id), id); await p.waitForTimeout(100);
    await p.click('[data-mode=op]'); await p.waitForSelector('.st-goals h3 span'); await p.waitForTimeout(150);
    const count = () => p.$eval('.st-goals h3 span', e => parseInt(e.textContent)); let got = await count(); want(got === 0, `${id}: ${got} goals done before anything was touched`);
    const total = await p.$eval('.st-goals h3 span', e => +e.textContent.match(/of (\d+)/)[1]); want(total >= 3 && total === T.goals.length, `${id}: ${total} goals, ${T.goals.length} ways to reach them`);
    for (const [i, way] of T.goals.entries()) {
      for (const [kind, a, b] of way) {
        if (kind === 'rps') await p.$eval('#st-rps', (e, [v, lo, hi]) => { e.value = Math.round(1000 * Math.log(v / lo) / Math.log(hi / lo)); e.dispatchEvent(new Event('input')); }, [a, ...await p.evaluate(id => window.LR_LIVE.range(id), id)]);
        else if (kind === 'seg') await p.click(`[data-k="${a}"][data-v='${JSON.stringify(b)}']`, { timeout: 4000 }).catch(() => say(`goal ${i + 1}: no control ${a} = ${b}`));
        else await p.click(`[data-act="${kind}"]${a ? `[data-of="${a}"]` : ''}`, { timeout: 4000 }).catch(() => say(`goal ${i + 1}: no button ${kind}`));
        await p.waitForTimeout(kind === 'rps' ? 260 : 130);
      }
      const g = await count(); if (g < i + 1) say(`goal ${i + 1} is not reached by its own controls (${g} done)`);
      (await p.evaluate(layout)).forEach(m => say(`Operate, goal ${i + 1}: ${m}`));
    }
    const why = await p.$eval('#st-why', e => e.innerText); want(why.length > 60 && !/NaN|undefined|Infinity|\[object/.test(why), `${id}: the explanation reads "${why.slice(0, 80)}"`);
    await p.context().close();
  };
  const only = process.env.LIVE_ONLY ? process.env.LIVE_ONLY.split(',') : null, jobs = [];
  if (!only || only.includes('latency')) jobs.push(model, () => watch(1288, 800), () => watch(1920, 1080), () => watch(390, 844), () => watch(320, 568), () => watch(768, 1024), operate);
  Object.entries(CHAPTERS).forEach(([id, T]) => { if (!only || only.includes(id)) jobs.push(() => chapter(id, T).catch(e => bad.push(`${id}: ${e.message.split('\n')[0]}`))); });
  if (!only) { const have = require('fs').readdirSync(require('path').join(__dirname, '../../src/js')).filter(f => /^14-/.test(f)).map(f => f.slice(3, -3)).filter(id => id !== 'latency'); want(have.sort().join() === Object.keys(CHAPTERS).sort().join(), `every live chapter is in lib/live-chapters.cjs (${have.filter(x => !CHAPTERS[x])})`); }
  await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (jobs.length) await jobs.shift()(); }));
  await browser.close(); site.close();
  bad.forEach(b => console.log('FAIL ' + b)); console.log(bad.length ? `check_sd_live: ${bad.length} problems` : `check_sd_live: ok (${Object.keys(CHAPTERS).length + 1} chapters)`); process.exit(bad.length ? 1 : 0);
})();
