// Exports every DSA "why" reason that Phase 1 rewrote or reviewed (LR2-EDU-001), for the owner to read:
// lesson, simulation, step tag, the Python line it explains, the branch (the step that follows), old text, new text.
//   rewritten: reasons that are now a table, one text per outcome, or whose single text was reworded;
//   shared:    reasons still shown for every outcome, reviewed as true for each (tests/dsa/why_reviewed.json).
// Old texts come from the lesson files before the change (git show <base>:content/dsa/lessons/*.toml).
// Usage: node tools/export_dsa_reasons.cjs [base=0a853af^] > reasons.csv   (needs a built index.html)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { serve, context, loadAll } = require('../tests/e2e/lib/site.cjs');

const ROOT = path.join(__dirname, '..');
const BASE = process.argv[2] || '0a853af^';
const oldWhy = JSON.parse(execFileSync('python3', ['-c', `
import json, subprocess, sys, tomllib
base = sys.argv[1]
files = subprocess.run(['git', 'ls-tree', '--name-only', base, 'content/dsa/lessons/'], capture_output=True, text=True, check=True).stdout.split()
out = {}
for f in files:
    if f.endswith('.toml'):
        for L in tomllib.loads(subprocess.run(['git', 'show', base + ':' + f], capture_output=True, text=True, check=True).stdout).get('lesson', []):
            out[L['id']] = L.get('why') or {}
print(json.dumps(out))`, BASE], { cwd: ROOT, encoding: 'utf8' }));
const REVIEWED = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'dsa', 'why_reviewed.json'), 'utf8'));

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const page = await (await context(browser)).newPage();
  await page.goto(site.base + '/#/dsa/learn/binary-search');
  await page.waitForFunction(() => typeof window.lrNeed === 'function');
  await loadAll(page);   // the split build: every bundle, including each DSA lesson's own (its reasons)
  await page.waitForFunction(() => window.LR_DSA && window.LR_ALGO);
  const rows = await page.evaluate(({ oldWhy, REVIEWED }) => {
    const out = [];
    for (const L of window.LR_DSA.lessons) {
      const was = oldWhy[L.id] || {};
      for (const sid of L.sims || []) {
        const A = window.LR_ALGO.ALGOS.find(a => a.id === sid); if (!A) continue;
        const line = tag => A.L && A.L[tag] ? `${A.L[tag]}: ${A.lines[A.L[tag] - 1].trim()}` : '';
        for (const [tag, now] of Object.entries(L.why || {})) {
          if (!(tag in A.L)) continue;   // a reason for a line this simulation does not have
          const key = `${L.id}/${sid}/${tag}`;
          if (now && typeof now === 'object') for (const [branch, text] of Object.entries(now))
            out.push({ kind: REVIEWED[key] === text ? 'rewritten (one reason per outcome); this text covers several outcomes and was reviewed' : 'rewritten (one reason per outcome)', lesson: L.id, sim: sid, tag, line: line(tag), branch: branch === '*' ? 'any other outcome' : 'next step: ' + branch, old: was[tag] || '', now: text });
          else if (key in REVIEWED) out.push({ kind: was[tag] === now ? 'shared (reviewed as true for every outcome)' : 'shared (reviewed as true for every outcome), reworded', lesson: L.id, sim: sid, tag, line: line(tag), branch: 'every outcome', old: was[tag] || '', now });
          else if (typeof was[tag] === 'string' && was[tag] !== now) out.push({ kind: 'rewritten (one reason, reworded)', lesson: L.id, sim: sid, tag, line: line(tag), branch: 'every outcome', old: was[tag], now });
        }
      }
    }
    return out;
  }, { oldWhy, REVIEWED });
  await browser.close(); site.close();
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const cols = ['kind', 'lesson', 'sim', 'tag', 'line', 'branch', 'old', 'now'];
  process.stdout.write(['kind,lesson,simulation,step tag,Python line,branch,old text,new text', ...rows.map(r => cols.map(c => q(r[c])).join(','))].join('\n') + '\n');
  const pts = f => new Set(rows.filter(f).map(r => `${r.lesson}/${r.sim}/${r.tag}`)).size;
  console.error(`decision points with one reason per outcome: ${pts(r => r.kind.startsWith('rewritten (one reason per'))} (${rows.filter(r => r.kind.startsWith('rewritten (one reason per')).length} texts, ${rows.filter(r => /reviewed$/.test(r.kind)).length} of them reviewed because they cover several outcomes); ` +
    `single reasons reworded: ${pts(r => r.kind === 'rewritten (one reason, reworded)')}; shared reasons: ${pts(r => r.kind.startsWith('shared'))} (${pts(r => /reworded$/.test(r.kind))} reworded); reviewed entries in why_reviewed.json: ${Object.keys(REVIEWED).length}`);
})().catch(e => { console.error(e); process.exit(1); });
