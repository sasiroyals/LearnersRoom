// Checks every DSA simulation against real Python and real Java:
//   1. for the example input and random inputs, the Python program (python3) and the Java program (javac + java)
//      both print exactly what the simulation says it prints,
//   2. Python, Java and pseudocode carry the same line tags, and every step points at a tagged line,
//   3. count(I), the counters-only run used for big inputs, agrees with the step-by-step trace,
//   4. every lesson in content/dsa names a simulation that exists, and every simulation draws every step.
// Needs python3, javac and java on the PATH.
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route('https://cdn.jsdelivr.net/**', r => r.abort());
  await page.setContent(html, { waitUntil: 'domcontentloaded' });
  const R = await page.evaluate(() => {
    const X = window.LR_ALGO, bad = [], cases = [];
    const same = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); return [...k].every(x => (a[x] || 0) === (b[x] || 0)); };
    for (const A of X.ALGOS) {
      if (!A.J || !A.P) { bad.push(`${A.id}: missing Java or pseudocode`); continue; }
      const tags = o => Object.keys(o.L).sort().join(',');
      if (tags(A) !== tags(A.J)) bad.push(`${A.id}: Python tags ${tags(A)} but Java tags ${tags(A.J)}`);
      if (tags(A) !== tags(A.P)) bad.push(`${A.id}: Python tags ${tags(A)} but pseudocode tags ${tags(A.P)}`);
      const ins = [{}];
      for (let k = 0; k < 6; k++) ins.push(A.rand());
      ins.forEach((raw, k) => {
        const P = X.parse(A, raw);
        if (P.err) { bad.push(`${A.id}: input ${JSON.stringify(raw)} rejected: ${P.err}`); return; }
        const T = X.trace(A, P.I);
        T.steps.forEach((s, i) => {
          if (!A.J.L[s.tag] || !A.P.L[s.tag]) bad.push(`${A.id}: step ${i} tag ${s.tag} has no Java or pseudocode line`);
          try { A.view(s.view); } catch (e) { bad.push(`${A.id}: step ${i} does not draw: ${e.message}`); }
        });
        if (A.count) { const c = A.count(P.I); if (!same(c, T.c)) bad.push(`${A.id}: count ${JSON.stringify(c)} but trace ${JSON.stringify(T.c)} for ${JSON.stringify(raw)}`); }
        else bad.push(`${A.id}: no count()`);
        cases.push({ id: A.id, k, raw, out: T.out, py: X.program(A, P.I), java: X.java(A, P.I) });
      });
      /* the sizes the growth tables and the race use; a size above maxN is labelled on the page, never silently shrunk */
      if (A.gen && A.count) for (const size of [1, 2, 3, 50, 1000, 10000]) {
        const n = A.maxN ? Math.min(size, A.maxN) : size;
        for (const kind of ['random', 'best', 'worst']) { try { const I = A.gen(n, kind); A.count(I);
          const len = I.nums ? I.nums.length : I.vals ? I.vals.length : I.n != null ? I.n : null;
          if (len != null && len !== n) bad.push(`${A.id}: gen(${n}, ${kind}) made an input of size ${len}`);
        } catch (e) { bad.push(`${A.id}: gen/count(${n}, ${kind}) failed: ${e.message}`); } }
      }
    }
    const lessons = window.LR_DSA ? window.LR_DSA.lessons : [];
    lessons.forEach(L => {
      [...L.sims, L.naive].filter(Boolean).forEach(id => { if (!X.ALGOS.find(a => a.id === id) && !(window.LR_DSA.labs || {})[id]) bad.push(`lesson ${L.id}: no simulation ${id}`); });
      const sims = L.sims.map(id => X.ALGOS.find(a => a.id === id)).filter(Boolean);
      if (!sims.length) return;
      const has = t => sims.some(a => a.L && a.L[t]);
      const tags = [...Object.keys(L.why || {}), ...Object.keys(L.pitfall || {})];
      (L.predict || []).forEach(p => { if (p.at) tags.push(p.at); (p.opts || []).forEach(o => tags.push(...o.tags)); (p.only || []).forEach(t => tags.push(t)); });
      tags.forEach(t => { if (!has(t)) bad.push(`lesson ${L.id}: no line tagged ${t}`); });
    });
    return { bad, cases, n: X.ALGOS.length, lessons: lessons.length };
  });
  await browser.close();
  const bad = R.bad.slice();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsa-'));

  // Python: one process per program, as a student would run it
  for (const c of R.cases) {
    const f = path.join(dir, `p_${c.id.replace(/\W/g, '_')}_${c.k}.py`);
    fs.writeFileSync(f, c.py);
    let out;
    try { out = execFileSync('python3', [f], { timeout: 20000 }).toString().trim(); }
    catch (e) { bad.push(`${c.id}: Python failed on ${JSON.stringify(c.raw)}: ${String(e.stderr || e.message).trim().split('\n').pop()}`); continue; }
    if (out !== c.out) bad.push(`${c.id}: ${JSON.stringify(c.raw)} Python printed ${JSON.stringify(out)}, the simulation says ${JSON.stringify(c.out)}`);
  }

  // Java: every program renamed to its own class, compiled together, run in one JVM by a small runner
  const jdir = path.join(dir, 'java'); fs.mkdirSync(jdir);
  const names = R.cases.map((c, i) => {
    const name = `Case${i}`;
    fs.writeFileSync(path.join(jdir, name + '.java'), c.java.replace('public class Main', 'public class ' + name));
    return name;
  });
  fs.writeFileSync(path.join(jdir, 'Runner.java'), `
import java.io.*;
public class Runner {
  public static void main(String[] a) throws Exception {
    PrintStream real = System.out;
    for (String n : a) {
      ByteArrayOutputStream b = new ByteArrayOutputStream();
      System.setOut(new PrintStream(b, true, "UTF-8"));
      String r;
      try { Class.forName(n).getMethod("main", String[].class).invoke(null, (Object) new String[0]); r = b.toString("UTF-8"); }
      catch (Throwable t) { r = "!ERROR " + (t.getCause() != null ? t.getCause() : t); }
      System.setOut(real);
      real.println(n + "\\u0001" + r.trim().replace("\\n", "\\u0002"));
    }
  }
}`);
  try {
    execFileSync('javac', ['-d', jdir, ...names.map(n => path.join(jdir, n + '.java')), path.join(jdir, 'Runner.java')], { stdio: 'pipe', timeout: 300000 });
    const lines = execFileSync('java', ['-cp', jdir, 'Runner', ...names], { timeout: 300000, maxBuffer: 1 << 26 }).toString().split('\n').filter(Boolean);
    const got = {}; lines.forEach(l => { const [n, o] = l.split('\u0001'); got[n] = (o || '').replace(/\u0002/g, '\n'); });
    R.cases.forEach((c, i) => {
      const o = got[names[i]];
      if (o == null) bad.push(`${c.id}: Java printed nothing`);
      else if (o.startsWith('!ERROR')) bad.push(`${c.id}: Java failed on ${JSON.stringify(c.raw)}: ${o}`);
      else if (o !== c.out) bad.push(`${c.id}: ${JSON.stringify(c.raw)} Java printed ${JSON.stringify(o)}, the simulation says ${JSON.stringify(c.out)}`);
    });
  } catch (e) {
    bad.push('Java did not compile: ' + String(e.stderr || e.message).slice(0, 3000));
  }
  fs.rmSync(dir, { recursive: true, force: true });
  errors.forEach(e => bad.push('page error: ' + e));
  if (bad.length) { console.log(bad.join('\n')); console.log(`\n${bad.length} problem(s)`); process.exit(1); }
  console.log(`${R.n} simulations, ${R.cases.length} inputs: Python and Java both print what every simulation shows. ${R.lessons} lessons point at real simulations.`);
})();
