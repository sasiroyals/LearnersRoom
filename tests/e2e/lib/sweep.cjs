// The visibility sweep (audit findings LR2-VIS-001..004): walks lessons step by step and, with the page at its
// opening scroll position, measures with real bounding rectangles whether the essentials of each step are fully
// inside the visible area: the Next control, the step's explanation, the picture and (where the lesson has code)
// the active line. Fixed headers and bottom tab bars are taken off the visible area, and so is anything clipped by
// a scrolling ancestor.
//
// SWEEP=full walks every lesson; otherwise one lesson in SWEEP_EVERY (default 8) per module, always including the
// first. SWEEP_ONLY=dsa,course limits the modules. SWEEP_OUT=file.json saves the per-step results.
const fs = require('fs');
const { loadAll } = require('./site.cjs');

const KIT = (name, scope, list, route) => ({ name, scope, list, route, kind: 'kit' });
const MODULES = [
  { name: 'course', kind: 'course', scope: '#course' },
  KIT('dsa', '#dsa', () => window.LR_DSA.lessons.map(L => L.id), id => '#/dsa/learn/' + id),
  KIT('sql', '#sql', () => window.LR_SQL_DATA.order, id => '#/sql/learn/' + id),
  KIT('nosql', '#nosql', () => window.LR_NOSQL.data.lessons.map(L => L.id), id => '#/nosql/' + id),
  KIT('ml', '#learnml', () => window.LR_ML.data.lessons.map(L => L.id), id => '#/learnml/' + id),
  KIT('llm', '#llms', () => window.LR_LLM.data.lessons.map(L => L.id), id => '#/llms/' + id),
  // System Design: the first scenario of every concept and design problem (as the audit measured it), in "Watch it"
  { name: 'sd', kind: 'sd', scope: '#sd' },
];

/* Runs in the page: the essentials of the step on screen. */
function insets() {
  const vw = innerWidth, vh = innerHeight;
  // fixed or sticky bars along the top and bottom edges cover part of the screen
  let top = 0, bottom = vh;
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if ((cs.position !== 'fixed' && cs.position !== 'sticky') || cs.visibility === 'hidden' || cs.display === 'none') continue;
    const r = el.getBoundingClientRect();
    if (r.width < vw * 0.6 || r.height < 20 || r.height > vh * 0.3) continue;
    if (r.top <= 2 && r.bottom > top) top = r.bottom;
    else if (r.bottom >= vh - 2 && r.top < bottom) bottom = r.top;
  }
  return { top, bottom };
}

function measure(o) {
  const vw = innerWidth, vh = innerHeight, top = o.ins.top, bottom = o.ins.bottom;
  const box = el => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return { exists: true, full: false, any: false, y: null };
    let L = 0, T = top, R = vw, B = bottom;
    for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (/(auto|scroll|hidden|clip)/.test(cs.overflowY + cs.overflowX)) {
        const q = a.getBoundingClientRect();
        L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom);
      }
    }
    // a picture that scrolls inside its own box (the fitted lesson stage) only counts when nothing in it is cut off
    const ov = getComputedStyle(el), scrolls = /(auto|scroll|hidden|clip)/.test(ov.overflowY + ov.overflowX);
    // ... and when no part of the picture spills out of its own box onto its neighbours (a flex item squeezed shorter
    // than what it draws)
    const spill = scrolls && [...el.children].some(c => c.clientHeight > 0 && getComputedStyle(c).position !== 'absolute' && c.scrollHeight > c.clientHeight + Math.max(24, c.clientHeight * .06));
    const cut = scrolls && (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) || spill;
    const full = !cut && r.left >= L - 1 && r.right <= R + 1 && r.top >= T - 1 && r.bottom <= B + 1;
    const any = r.right > L && r.left < R && r.bottom > T && r.top < B;
    return { exists: true, full, any, y: Math.round(r.top + scrollY) };
  };
  const root = document.querySelector(o.scope);
  let next, exp, pic, line;
  if (o.kind === 'course') {
    next = document.querySelector('#co-fw');
    exp = document.querySelector('#co-cap');
    pic = document.querySelector('#co-stage');
    line = document.querySelector('#co-code .is-ran, #co-code .is-call, #co-code .is-err') || document.querySelector('#co-code .is-next');
  } else {
    const bar = [...root.querySelectorAll('.lr-steps')].find(e => e.offsetParent);
    const stage = bar && bar.parentElement;
    next = bar && bar.querySelector('[data-s="next"]');
    exp = stage && stage.querySelector('.ds-say');
    pic = stage && stage.querySelector('.ds-canvas');
    const code = root.querySelector('.ds-code');
    line = code && code.offsetParent ? code.querySelector('.ln.active') : null;
  }
  if (o.kind === 'sd') {
    next = document.querySelector('#sd-ctl [data-s="next"]');
    exp = document.querySelector('#sd-cap');
    pic = document.querySelector('#sd-canvas .sd-svg');
    line = null;
  }
  const gate = o.kind === 'course' ? !!document.querySelector('#co-cap .sd-ask') : o.kind === 'sd' ? !!document.querySelector('#sd-cap .sd-ask') : !!document.querySelector(o.scope + ' .lr-guess');
  return { next: box(next), exp: box(exp), pic: box(pic), line: line ? box(line) : null, gate, vw, vh, top, bottom };
}

function toTop(scope) {
  scrollTo(0, 0);
  for (let e = document.querySelector(scope); e; e = e.parentElement) if (e.scrollTop) e.scrollTop = 0;
}

async function stepKit(page, M, id) {
  await page.evaluate(h => { location.hash = h; }, M.route(id));
  const ready = await page.waitForFunction(sc => {
    const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent);
    return bar && +bar.dataset.n > 0;
  }, M.scope, { timeout: 15000 }).then(() => true, () => false);
  if (!ready) return null;    // a lab without a step player
  const ctl = (s, sc) => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent); return bar && bar.querySelector(`[data-s="${s}"]`); };
  await page.evaluate(([ctlSrc, sc]) => {
    const ctl = eval(ctlSrc), play = ctl('play', sc);
    if (play && play.textContent.trim() === 'Pause') play.click();
    const r = ctl('restart', sc); if (r && !r.disabled) r.click();
  }, [ctl.toString(), M.scope]);
  await page.waitForTimeout(150);
  await page.evaluate(toTop, M.scope);
  const ins = await page.evaluate(insets);
  const out = [];
  for (let guard = 0; guard < 400; guard++) {
    await page.evaluate(toTop, M.scope);
    const m = await page.evaluate(measure, { kind: M.kind, scope: M.scope, ins });
    const k = await page.evaluate(sc => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent); return +bar.dataset.k; }, M.scope);
    out.push({ k, ...m });
    const moved = await page.evaluate(([ctlSrc, sc]) => {
      const ctl = eval(ctlSrc), nx = ctl('next', sc);
      if (!nx || nx.disabled) return false;
      nx.click(); return true;
    }, [ctl.toString(), M.scope]);
    if (!moved) break;
    await page.waitForFunction(([sc, k]) => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent); return (bar && +bar.dataset.k !== k) || !!document.querySelector(sc + ' .lr-guess'); }, [M.scope, k], { timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(60);
    // LR2-EDU-008: the lesson's one guess holds the step; it is measured as a gate, then skipped
    if (await page.evaluate(sc => !!document.querySelector(sc + ' .lr-guess'), M.scope)) {
      await page.evaluate(toTop, M.scope);
      out.push({ k, ...(await page.evaluate(measure, { kind: M.kind, scope: M.scope, ins })), gate: true });
      await page.evaluate(sc => document.querySelector(sc + ' .lr-guess [data-gx="skip"]').click(), M.scope);
      await page.waitForTimeout(60);
    }
  }
  return out;
}

async function stepCourse(page, lg, id) {
  await page.evaluate(([lg, id]) => { LR_COURSE.map(lg); LR_COURSE.open(id); }, [lg, id]);
  await page.waitForSelector('#co-fw');
  await page.evaluate(toTop, '#course');
  const ins = await page.evaluate(insets);
  const out = [];
  for (let guard = 0; guard < 600; guard++) {
    await page.evaluate(toTop, '#course');
    const m = await page.evaluate(measure, { kind: 'course', scope: '#course', ins });
    const k = await page.evaluate(() => LR_COURSE.state().k);
    out.push({ k, ...m });
    if (m.gate) { await page.evaluate(() => document.querySelector('#co-cap [data-a="0"]').click()); await page.waitForTimeout(40); continue; }
    const moved = await page.evaluate(() => { const b = document.querySelector('#co-fw'); if (!b || b.disabled) return false; b.click(); return true; });
    if (!moved) break;
    await page.waitForFunction(k => LR_COURSE.state().k !== k || !!document.querySelector('#co-cap .sd-ask'), k, { timeout: 4000 }).catch(() => {});
  }
  return out;
}

/* System Design, first scenario: each step at the opening scroll position (a guess-first question is answered, then
   the step is measured at rest). `shown` repeats the measure where the page puts itself after the step changes (on
   phones and tablets it scrolls the board into view), which the audit did not measure. */
async function stepSD(page, M, id) {
  const n = await page.evaluate(id => {
    window.LR_SD.open(id);
    if (window.LR_SD.state().mode !== 'watch') window.LR_SD.mode('watch');
    if (!document.querySelector('#sd-canvas .sd-svg')) return 0;
    window.LR_SD.scen(0);
    return window.LR_SD.prob().sim[0].step.length;
  }, id);
  if (!n) return null;
  await page.waitForTimeout(120);
  await page.evaluate(toTop, M.scope);
  const ins = await page.evaluate(insets);
  const out = [];
  for (let k = 1; k <= n; k++) {
    const gate = await page.evaluate(k => { window.LR_SD.go(k); return window.LR_SD.state().k !== k; }, k);
    if (gate) {
      await page.evaluate(toTop, M.scope);
      out.push({ k, ...(await page.evaluate(measure, { kind: 'sd', scope: M.scope, ins })), gate: true });
      await page.evaluate(k => { const a = document.querySelector('#sd-cap [data-a]'); if (a) a.click(); window.LR_SD.go(k); }, k);
    }
    await page.waitForTimeout(40);
    const shown = await page.evaluate(measure, { kind: 'sd', scope: M.scope, ins });
    await page.evaluate(toTop, M.scope);
    const m = await page.evaluate(measure, { kind: 'sd', scope: M.scope, ins });
    out.push({ k, ...m, gate: false, shown: { next: shown.next, exp: shown.exp, pic: shown.pic } });
  }
  return out;
}

const full = b => !!(b && b.full);

/* Walks one module at one screen size. Returns a summary and the per-step rows. */
async function sweepModule(page, base, M, opts = {}) {
  await page.goto(base + '/');
  await page.waitForTimeout(400);
  await loadAll(page);   // the split build loads tracks on first use; the walk below calls their code directly
  const every = opts.full ? 1 : opts.every || 8;
  let lessons;
  if (M.kind === 'course') {
    lessons = [];
    for (const lg of ['py', 'java']) {
      await page.evaluate(lg => LR_COURSE.map(lg), lg);
      const ids = await page.$$eval('#course [data-lesson]', bs => bs.map(b => b.dataset.lesson));
      lessons.push(...ids.map(id => [lg, id]));
    }
  } else if (M.kind === 'sd') {
    await page.goto(base + '/#/system-design/url-shortener'); await page.waitForSelector('#sd-canvas .sd-svg');
    lessons = (await page.evaluate(() => [...window.LR_SD.concepts(), ...window.LR_SD.problems()])).map(id => [null, id]);
  } else lessons = (await page.evaluate(`(${M.list})()`)).map(id => [null, id]);
  lessons = lessons.filter((x, i) => i % every === 0);
  const rows = [], perLesson = [];
  for (const [lg, id] of lessons) {
    const steps = M.kind === 'course' ? await stepCourse(page, lg, id) : M.kind === 'sd' ? await stepSD(page, M, id) : await stepKit(page, M, id);
    if (!steps) continue;
    steps.forEach(s => rows.push({ lesson: id, ...s }));
    const ys = steps.filter(s => !s.gate && s.next && s.next.y != null).map(s => s.next.y);
    let moves = 0, travel = 0;
    for (let i = 1; i < ys.length; i++) if (Math.abs(ys[i] - ys[i - 1]) > 2) { moves++; travel = Math.max(travel, Math.abs(ys[i] - ys[i - 1])); }
    perLesson.push({ id, steps: steps.length, nextNever: steps.every(s => !full(s.next)), moves, travel });
  }
  const n = rows.length;
  const count = f => rows.filter(f).length;
  const all = r => full(r.next) && full(r.exp) && full(r.pic) && (r.line == null || full(r.line));
  const summary = {
    module: M.name, lessons: perLesson.length, states: n,
    allVisible: count(all), next: count(r => full(r.next)), explanation: count(r => full(r.exp)),
    picture: count(r => full(r.pic)), lineSteps: count(r => r.line != null), line: count(r => r.line != null && full(r.line)),
    gates: count(r => r.gate), gatesVisible: count(r => r.gate && full(r.exp)),
    lessonsNextNever: perLesson.filter(l => l.nextNever).length,
    nextMoves: perLesson.reduce((s, l) => s + l.moves, 0), lessonsNextMoves: perLesson.filter(l => l.moves).length,
  };
  summary.pctAll = n ? +(100 * summary.allVisible / n).toFixed(1) : 0;
  const shown = rows.filter(r => r.shown);
  if (shown.length) { summary.shownStates = shown.length; summary.shownAll = shown.filter(r => full(r.shown.next) && full(r.shown.exp) && full(r.shown.pic)).length; summary.pctShown = +(100 * summary.shownAll / shown.length).toFixed(1); }
  return { summary, rows, perLesson };
}

async function sweep(browser, base, viewport, context) {
  const only = process.env.SWEEP_ONLY ? process.env.SWEEP_ONLY.split(',') : null;
  const opts = { full: process.env.SWEEP === 'full', every: +process.env.SWEEP_EVERY || 8 };
  const results = [];
  for (const M of MODULES.filter(m => !only || only.includes(m.name))) {
    const ctx = await context(browser, viewport);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    const r = await sweepModule(page, base, M, opts);
    r.summary.errors = errors.length;
    results.push(r);
    await ctx.close();
  }
  if (process.env.SWEEP_OUT) fs.writeFileSync(process.env.SWEEP_OUT.replace(/(\.json)?$/, `-${viewport.viewport.width}x${viewport.viewport.height}.json`),
    JSON.stringify(results.map(r => ({ summary: r.summary, perLesson: r.perLesson, rows: r.rows })), null, 1));
  return results;
}

function table(results, label) {
  const lines = [`${label}`, 'module   lessons  states  all-visible   next  explanation  picture  line       Next-never  Next-moves'];
  for (const { summary: s } of results) lines.push(
    `${s.module.padEnd(8)} ${String(s.lessons).padStart(7)} ${String(s.states).padStart(7)}  ${(s.allVisible + ` (${s.pctAll}%)`).padStart(13)} ${String(s.next).padStart(6)} ${String(s.explanation).padStart(12)} ${String(s.picture).padStart(8)}  ${(s.line + '/' + s.lineSteps).padStart(9)} ${String(s.lessonsNextNever).padStart(11)} ${String(s.nextMoves).padStart(11)}`);
  return lines.join('\n');
}

module.exports = { MODULES, sweep, table };
