/* Every Machine Learning simulation (src/js/52-ml-[0-8]*.js), run in Node without a browser:
     1. every option of every input runs, every step draws, and no step shows NaN, undefined or Infinity,
     2. the same inputs replay exactly the same steps (all randomness is seeded),
     3. every "Try it" in content/ml/lessons sets only inputs its simulation has, to values those inputs offer,
     4. every number a "What you should see" line promises appears in what the simulation shows for that try.
   Run: node tests/ml/sims.test.cjs */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..'), JS = path.join(ROOT, 'src', 'js');
const files = fs.readdirSync(JS).filter(f => /^52-ml-[0-8]/.test(f)).sort();
const ctx = { console, esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), dsReduce: () => true };
vm.createContext(ctx);
vm.runInContext(files.map(f => fs.readFileSync(path.join(JS, f), 'utf8')).join('\n') + '\nthis.ML_SIMS = ML_SIMS;', ctx);
const SIMS = ctx.ML_SIMS;

/* a tiny TOML reader is not needed: build.py already turned the lessons into JSON inside the site's files (index.html and the ml bundle in b/) */
const html = require('../e2e/lib/site.cjs').siteText();
const m = html.match(/const ML_DATA = (\{.*?\});\n/s);
if (!m) { console.log('FAIL ML_DATA not found in index.html or b/ (run python build.py)'); process.exit(1); }
const DATA = JSON.parse(m[1]);

let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log('FAIL ' + msg); } };
const defaults = S => Object.fromEntries(S.controls.map(c => [c.k, c.def]));
const values = c => c.type === 'range' ? (() => { const out = []; for (let v = c.min; v <= c.max + 1e-9; v += c.step || 1) out.push(+v.toFixed(6)); return out; })() : c.opts.map(o => typeof c.def === 'number' ? +o[0] : o[0]);
const text = r => r.steps.map(s => [s.note, s.why || '', (s.calc || []).join(' '), JSON.stringify(s.metrics || []), s.deep || ''].join(' ')).join(' ');
const plain = s => String(s).replace(/<[^>]+>/g, '').replace(/[−–]/g, '-').replace(/(\d),(\d{3})/g, '$1$2');

for (const [id, S] of Object.entries(SIMS)) {
  ok(S.title && S.engine && Array.isArray(S.controls), `${id}: title, engine and controls`);
  /* 1: each option of each input, one input at a time (ranges: every step of the slider) */
  const combos = [{}];
  S.controls.forEach(c => values(c).forEach(v => combos.push({ [c.k]: v })));
  for (const over of combos) {
    const p = Object.assign(defaults(S), over);
    let r;
    try { r = S.run(p); } catch (e) { ok(false, `${id} ${JSON.stringify(over)} threw ${e.message}`); continue; }
    ok(r.steps.length > 0, `${id} ${JSON.stringify(over)}: no steps`);
    r.steps.forEach((st, i) => {
      let h = '';
      try { h = S.draw(st.view, p); } catch (e) { ok(false, `${id} ${JSON.stringify(over)} step ${i + 1} draw threw ${e.message}`); return; }
      const bad = /NaN|undefined|Infinity/.exec(h + st.note + (st.calc || []).join('') + JSON.stringify(st.metrics || []));
      ok(!bad, `${id} ${JSON.stringify(over)} step ${i + 1} shows ${bad && bad[0]}`);
    });
  }
  /* 2 */
  const a = JSON.stringify(S.run(defaults(S)).steps), b = JSON.stringify(S.run(defaults(S)).steps);
  ok(a === b, `${id}: the same inputs replay differently`);
}

for (const L of DATA.lessons) {
  const S = SIMS[L.sim];
  ok(!!S, `${L.id}: simulation ${L.sim} exists`);
  if (!S) continue;
  L.tries.forEach((t, i) => {
    /* 3 */
    for (const [k, v] of Object.entries(t.set)) {
      const c = S.controls.find(x => x.k === k);
      ok(!!c, `${L.id} try ${i + 1}: ${L.sim} has no input ${k}`);
      if (c) ok(values(c).some(x => String(x) === String(v)), `${L.id} try ${i + 1}: ${k} = ${v} is not one of its values`);
    }
    /* 4: every number in the "see" line, as written, appears in the run */
    const r = S.run(Object.assign(defaults(S), t.set)), shown = plain(text(r));
    const nums = plain(t.see).match(/-?\d+(?:\.\d+)?%?/g) || [];
    nums.forEach(n => ok(shown.includes(n), `${L.id} try ${i + 1}: "${n}" from its see line is not in the simulation's output`));
  });
}
console.log(`${checks} checks, ${fails} failed`);
process.exit(fails ? 1 : 0);
